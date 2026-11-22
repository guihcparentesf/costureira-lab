import { spawn } from 'node:child_process';
import { access, readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { modelarBlusinha } from './blusinha.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { box, criarPdf, pagina, paragrafo, txt } from './pdf.mjs';
import { imprimirBlusinha } from './pdf-blusinha.mjs';
import { roteiroBlusinha3d, SEGUNDOS_POR_PASSO, QUADROS_POR_SEGUNDO } from './roteiro-blusinha-3d.mjs';

const biblioteca = new URL('../assets/aulas-3d/', import.meta.url);
const lerJson = async arquivo => JSON.parse(await readFile(arquivo, 'utf8'));
const salvarJson = (arquivo, valor) => writeFile(arquivo, JSON.stringify(valor, null, 2)+'\n', 'utf8');
const foto = i => 'passo-' + String(i+1).padStart(2,'0') + '.png';
const registrarAula = (id, modelo) => ({
  id, segundos: SEGUNDOS_POR_PASSO, fps: QUADROS_POR_SEGUNDO, pecas: modelo.pecas, desenho: modelo.desenho,
  medidas: modelo.medidas, aulas: roteiroBlusinha3d(modelo),
});

async function blenderLocal() {
  if (process.env.COSTUREIRA_BLENDER) return process.env.COSTUREIRA_BLENDER;
  const programas = process.env.ProgramFiles;
  if (process.platform === 'win32' && programas) {
    const fundacao = path.join(programas, 'Blender Foundation');
    const dirs = await readdir(fundacao, { withFileTypes: true }).catch(e => {
      if (e.code === 'ENOENT') return [];
      throw e;
    });
    const ordenadas = dirs.filter(d => d.isDirectory() && /^Blender \d/.test(d.name))
      .map(d => d.name).sort((a,b) => b.localeCompare(a,'en',{numeric:true}));
    for (const dir of ordenadas) {
      const exe = path.join(fundacao, dir, 'blender.exe');
      if (await access(exe).then(() => true, () => false)) return exe;
    }
  }
  return 'blender';
}

async function renderizarAulas(pasta, programa) {
  const exe = await blenderLocal();
  const arquivo = path.join(pasta,'cenas.json');
  await salvarJson(arquivo, programa);
  const script = fileURLToPath(new URL('render.py', biblioteca));
  const args = ['--background','--factory-startup','-noaudio','--disable-autoexec','--python-exit-code','4',
    '--python',script,'--','--dados',arquivo,'--saida',pasta];
  await new Promise((resolve, reject) => {
    let saida = '';
    const processo = spawn(exe,args,{cwd:pasta,windowsHide:true,stdio:['ignore','pipe','pipe']});
    for (const pipe of [processo.stdout,processo.stderr]) {
      pipe.on('data', chunk => { saida = (saida+chunk.toString()).slice(-8000); });
    }
    processo.on('error', e => reject(e.code === 'ENOENT'
      ? new Error('Blender não encontrado. A configuração COSTUREIRA_BLENDER aceita o caminho completo do executável.')
      : e));
    processo.on('close', (code, signal) => code === 0
      ? resolve() : reject(new Error('A renderização no Blender terminou com erro ('+(code ?? signal)+'). '+saida)));
  });
}

async function confirmarMidia(pasta, aulas) {
  for (const a of aulas) {
    const video = await readFile(path.join(pasta,a.id,'aula.mp4'));
    if (video.length < 1000 || video.toString('ascii',4,8) !== 'ftyp') {
      throw new Error('Vídeo MP4 inválido na aula '+a.titulo+'.');
    }
    for (const i of a.etapas.keys()) {
      const imagem = await readFile(path.join(pasta,a.id,foto(i)));
      if (imagem.length < 1000 || imagem.toString('ascii',1,4) !== 'PNG') {
        throw new Error('Quadro PNG inválido na aula '+a.titulo+'.');
      }
    }
    await access(path.join(pasta,a.id,'cena.blend'));
  }
}

async function quadrosA4(pasta, id, aulas) {
  const quadros = await Promise.all(aulas.map(async a => {
    const b = await readFile(path.join(pasta,a.id,foto(a.destaque)));
    return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
  }));
  await criarPdf(path.join(pasta,'quadros-a4.pdf'),'Quadros das aulas de costura · '+id,doc => {
    for (const [i,aula] of aulas.entries()) {
      pagina(doc);
      const passo = aula.etapas[aula.destaque];
      txt(doc,'COSTUREIRA LAB  /  '+id,15,13,{tamanho:3.2,cor:'#24666b',negrito:true});
      txt(doc,aula.titulo,15,24,{tamanho:7.4,negrito:true});
      paragrafo(doc,`Veja a aula completa em index.html. Consulte ${aula.paginas.length > 1 ? 'as páginas' : 'a página'} ${aula.paginas.join(', ')} do manual.`,15,37);
      doc.image(quadros[i],15,55,{width:180});
      txt(doc,passo.titulo,15,178,{tamanho:5.8,negrito:true});
      paragrafo(doc,passo.acao,15,189);
      box(doc,15,229,180,35,'#edf3ee');
      txt(doc,'Confira antes de avançar',20,234,{tamanho:4.2,negrito:true,cor:'#24666b'});
      paragrafo(doc,passo.confira,20,244,170);
      txt(doc,'QUADRO DIDÁTICO  /  USE O MOLDE A4 PARA CORTAR',15,282,{tamanho:3,cor:'#52656b'});
    }
  });
}

async function salvarVisualizador(pasta, programa) {
  const pagina = await readFile(new URL('blusinha.html',biblioteca),'utf8');
  const { id, segundos, fps, aulas } = programa;
  const dados = JSON.stringify({ id, segundos, fps, aulas }).replace(/</g,'\\u003c');
  await writeFile(path.join(pasta,'index.html'),pagina.replace('__COSTUREIRA_PROGRAMA__',() => dados),'utf8');
}

function linksNoManual(destino, aulas) {
  const base = pathToFileURL(path.join(destino,'index.html')).href;
  const links = Object.create(null);
  for (const aula of aulas) {
    for (const p of aula.paginas) links[p] ??= base+'#'+aula.id;
  }
  return links;
}

export async function gerarAulasBlusinha(raiz, id, render = renderizarAulas) {
  const valido = idVersao.parse(id);
  const base = path.join(raiz,'output','blusinhas','v-'+valido.toLowerCase());
  const registro = await lerJson(path.join(base,'registro.json'));
  if (registro.id.toLowerCase() !== valido.toLowerCase() || registro.modelo !== 'blusinha-decote-redondo') {
    throw new Error('O registro da blusinha não corresponde à versão pedida.');
  }
  const modelo = modelarBlusinha(registro.entradas);
  const programa = registrarAula(registro.id,modelo);
  const destino = path.join(base,'aula-3d-montagem');
  return publicar(destino, async pasta => {
    await render(pasta,programa);
    await confirmarMidia(pasta, programa.aulas);
    await salvarVisualizador(pasta, programa);
    await quadrosA4(pasta, registro.id, programa.aulas);
    await imprimirBlusinha(path.join(pasta,'manual-com-aulas.pdf'),registro.id,modelo,
      { linksAulas: linksNoManual(destino,programa.aulas) });
    return {
      id: registro.id, pagina: path.join(destino,'index.html'),
      quadros: path.join(destino,'quadros-a4.pdf'),
      manual: path.join(destino,'manual-com-aulas.pdf'),
      videos: Object.fromEntries(programa.aulas.map(a => [a.id,path.join(destino,a.id,'aula.mp4')])),
      cenas: Object.fromEntries(programa.aulas.map(a => [a.id,path.join(destino,a.id,'cena.blend')])),
    };
  });
}
