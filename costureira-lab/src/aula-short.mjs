import { spawn } from 'node:child_process';
import { access, copyFile, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escreverPacoteCloShort } from './clo-short.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { box, criarPdf, pagina, txt } from './pdf.mjs';
import { QUADROS_POR_SEGUNDO_SHORT, roteiroShort, SEGUNDOS_POR_PASSO_SHORT } from './roteiro-short-3d.mjs';
import { modelarShort } from './short.mjs';
import { construirProgramaSiteShort, escreverSitePeca } from './site-peca.mjs';

const biblioteca = new URL('../assets/aulas-3d/', import.meta.url);
const lerJson = async arquivo => JSON.parse((await readFile(arquivo, 'utf8')).replace(/^\uFEFF/, ''));
const salvarJson = (arquivo, valor) => writeFile(arquivo, JSON.stringify(valor, null, 2) + '\n', 'utf8');
const foto = i => 'passo-' + String(i + 1).padStart(2, '0') + '.png';

export async function blenderLocal() {
  if (process.env.COSTUREIRA_BLENDER) return process.env.COSTUREIRA_BLENDER;
  const programas = process.env.ProgramFiles;
  if (process.platform === 'win32' && programas) {
    const fundacao = path.join(programas, 'Blender Foundation');
    const dirs = await readdir(fundacao, { withFileTypes: true }).catch(e => {
      if (e.code === 'ENOENT') return [];
      throw e;
    });
    const ordenadas = dirs.filter(d => d.isDirectory() && /^Blender \d/.test(d.name))
      .map(d => d.name).sort((a, b) => b.localeCompare(a, 'en', { numeric: true }));
    for (const dir of ordenadas) {
      const exe = path.join(fundacao, dir, 'blender.exe');
      if (await access(exe).then(() => true, () => false)) return exe;
    }
  }
  return 'blender';
}

async function renderizarAulasShort(pasta, programa) {
  const exe = await blenderLocal();
  const arquivo = path.join(pasta, 'cenas.json');
  await salvarJson(arquivo, programa);
  const script = fileURLToPath(new URL('render_short.py', biblioteca));
  const args = [
    '--background', '--factory-startup', '-noaudio', '--disable-autoexec', '--python-exit-code', '4',
    '--python', script, '--', '--dados', arquivo, '--saida', pasta,
  ];
  await new Promise((resolve, reject) => {
    let saida = '';
    const processo = spawn(exe, args, { cwd: pasta, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const pipe of [processo.stdout, processo.stderr]) {
      pipe.on('data', chunk => { saida = (saida + chunk.toString()).slice(-8000); });
    }
    processo.on('error', e => reject(e.code === 'ENOENT'
      ? new Error('Blender não encontrado. Defina COSTUREIRA_BLENDER com o caminho completo do executável.')
      : e));
    processo.on('close', (code, signal) => code === 0
      ? resolve()
      : reject(new Error('A renderização no Blender terminou com erro (' + (code ?? signal) + '). ' + saida)));
  });
}

async function confirmarMidia(pasta, aulas) {
  for (const a of aulas) {
    const video = await readFile(path.join(pasta, a.id, 'aula.mp4'));
    if (video.length < 1000 || video.toString('ascii', 4, 8) !== 'ftyp') {
      throw new Error('Vídeo MP4 inválido na aula ' + a.titulo + '.');
    }
    for (const i of a.etapas.keys()) {
      const imagem = await readFile(path.join(pasta, a.id, foto(i)));
      if (imagem.length < 1000 || imagem.toString('ascii', 1, 4) !== 'PNG') {
        throw new Error('Quadro PNG inválido na aula ' + a.titulo + '.');
      }
    }
    await access(path.join(pasta, a.id, 'cena.blend'));
  }
}

async function quadrosA4Short(pasta, id, modelo, aulas) {
  const itens = [];
  for (const [idxCap, aula] of aulas.entries()) {
    for (const [idxPasso, passo] of aula.etapas.entries()) {
      const b = await readFile(path.join(pasta, aula.id, foto(idxPasso)));
      itens.push({
        idxCap: idxCap + 1,
        idxPasso: idxPasso + 1,
        aula,
        passo,
        buf: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength),
      });
    }
  }
  const nivelRotulo = modelo.medidas.nivelRotulo.toUpperCase();
  await criarPdf(path.join(pasta, 'quadros-a4.pdf'), 'Manual Visual 3D Passo a Passo · ' + id, doc => {
    for (const [i, item] of itens.entries()) {
      const { idxCap, idxPasso, aula, passo, buf } = item;
      pagina(doc);
      txt(doc, `COSTUREIRA LAB · ${nivelRotulo} · ${id} · PÁG. ${i + 1}/${itens.length}`, 15, 11, { tamanho: 2.9, cor: '#185c53', negrito: true });
      txt(doc, `${aula.titulo} — Passo ${idxCap}.${idxPasso}`, 15, 19, { tamanho: 5.2, negrito: true });
      doc.image(buf, 15, 27, { width: 180 });

      let y = 143;
      box(doc, 15, y, 180, 48, '#f8f6ef');
      txt(doc, '1. O que fazer na mesa (passo a passo):', 19, y + 3, { tamanho: 3.3, negrito: true, cor: '#185c53' });
      doc.fillColor('#1a2e2b').font('Helvetica').fontSize(2.85)
        .text(passo.acao, 19, y + 9, { width: 172, lineGap: 0.45 });

      y += 51;
      box(doc, 15, y, 88, 28, '#eef5f2');
      txt(doc, 'Na Máquina de Costura:', 18, y + 2.8, { tamanho: 3.0, negrito: true, cor: '#185c53' });
      doc.fillColor('#1a2e2b').font('Helvetica').fontSize(2.68)
        .text(passo.maquina || '', 18, y + 8, { width: 82, lineGap: 0.35 });

      box(doc, 107, y, 88, 28, '#eef5f2');
      txt(doc, 'À Mão (Ponto Atrás):', 110, y + 2.8, { tamanho: 3.0, negrito: true, cor: '#185c53' });
      doc.fillColor('#1a2e2b').font('Helvetica').fontSize(2.68)
        .text(passo.mao || '', 110, y + 8, { width: 82, lineGap: 0.35 });

      y += 31;
      box(doc, 15, y, 180, 22, '#e6f4ef');
      txt(doc, 'Dica dos Livros:', 19, y + 2.5, { tamanho: 2.95, negrito: true, cor: '#103f39' });
      doc.fillColor('#1a2e2b').font('Helvetica').fontSize(2.65)
        .text(passo.dicaLivro || '', 19, y + 7.5, { width: 172, lineGap: 0.3 });

      y += 24.5;
      box(doc, 15, y, 180, 19, '#fff0f3');
      txt(doc, 'Se der errado, respire:', 19, y + 2.3, { tamanho: 2.9, negrito: true, cor: '#8a1538' });
      doc.fillColor('#5c1228').font('Helvetica').fontSize(2.62)
        .text(passo.seDerErrado || passo.erroComum || '', 19, y + 7.1, { width: 172, lineGap: 0.3 });

      y += 21.5;
      box(doc, 15, y, 180, 14, '#fdf3e4');
      txt(doc, 'Você acertou se: ' + passo.confira, 19, y + 4.2, { tamanho: 2.85, negrito: true, cor: '#7a410b' });

      txt(doc, `Abra index.html para ver o guia completo · Consulte pág. ${passo.pagina ?? aula.paginas[0]} do guia técnico`, 15, 288, { tamanho: 2.65, cor: '#52656b' });
    }
  });
}

export async function gerarAulasShort(raiz, id, render = renderizarAulasShort) {
  const valido = idVersao.parse(id);
  const base = path.join(raiz, 'output', 'shorts', 'v-' + valido.toLowerCase());
  const registro = await lerJson(path.join(base, 'registro.json'));
  if (registro.id.toLowerCase() !== valido.toLowerCase() || registro.modelo !== 'short-tecido-plano-cos-elastico') {
    throw new Error('O registro do short não corresponde à versão pedida.');
  }
  const modelo = modelarShort(registro.entradas);
  const aulas = roteiroShort(modelo);
  const pacoteClo = await escreverPacoteCloShort(path.join(base, 'clo'), registro.id, modelo, raiz);
  const programaRender = {
    id: registro.id,
    segundos: SEGUNDOS_POR_PASSO_SHORT,
    fps: QUADROS_POR_SEGUNDO_SHORT,
    nivel: modelo.medidas.nivel,
    acabamentoInterno: modelo.entradas.acabamentoInterno,
    pecas: modelo.pecas,
    medidas: modelo.medidas,
    entradas: modelo.entradas,
    aulas,
  };
  const programaSite = construirProgramaSiteShort({
    id: registro.id,
    modelo,
    pacoteClo,
    temBlender: true,
    blenderPrefix: '',
    arquivosRelativos: [
      { label: 'Molde A4 (PDF)', href: '../01-molde-short-a4.pdf' },
      { label: 'Manual com Aulas (PDF)', href: 'manual-com-aulas.pdf' },
      { label: 'Quadros 3D (PDF)', href: 'quadros-a4.pdf' },
    ],
  });

  const destino = path.join(base, 'aula-3d-montagem');
  return publicar(destino, async pasta => {
    await render(pasta, programaRender);
    await confirmarMidia(pasta, aulas);
    await escreverSitePeca(pasta, programaSite);
    await quadrosA4Short(pasta, registro.id, modelo, aulas);
    await copyFile(path.join(base, '02-guia-ilustrado-short.pdf'), path.join(pasta, 'manual-com-aulas.pdf'));
    return {
      id: registro.id,
      pagina: path.join(destino, 'index.html'),
      quadros: path.join(destino, 'quadros-a4.pdf'),
      manual: path.join(destino, 'manual-com-aulas.pdf'),
      videos: Object.fromEntries(aulas.map(a => [a.id, path.join(destino, a.id, 'aula.mp4')])),
      cenas: Object.fromEntries(aulas.map(a => [a.id, path.join(destino, a.id, 'cena.blend')])),
    };
  });
}
