import { escreverBancada } from './guia-bancada-base.mjs';
import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { setTimeout as aguardar } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { z } from 'zod';
import { AVISO_DEMO, MODELO, VERSAO, conferir, modelar } from './modelo.mjs';
import { QUANDO_ALINHAVAR } from './maquina.mjs';
import { imprimirGuia } from './guia.mjs';
import { pranchas } from './layout.mjs';
import { imprimirMolde } from './pdf.mjs';
import { paginaDeBancadaVestido } from './guia-bancada-vestido.mjs';
import { comparacaoSvg, moldeSvg } from './svg.mjs';

const exemplo = new URL('../exemplos/', import.meta.url);
export const idVersao = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9-]{0,27}$/,
  'Use até 28 letras, números e hífens no nome da versão.');
const texto = z.string().trim().min(1).max(2000);
export const revisao = z.object({
  anterior: idVersao,
  nova: idVersao,
  ajuste: z.enum(['manga', 'fenda']),
  deltaCm: z.number().finite().min(-20).max(20).refine(n => n !== 0, 'Informe um ajuste diferente de zero.'),
  pedido: texto,
}).strict();
export const ficha = z.object({
  id: idVersao, data: z.string().date(), tecido: texto, relato: texto,
}).strict();
export const raizPadrao = fileURLToPath(new URL('../../', import.meta.url));
const caminhoVersao = (raiz, id) => id === 'A' || id === 'B'
  ? path.join(raiz, 'output', 'demonstracao', id)
  : path.join(raiz, 'output', 'revisoes', 'v-' + idVersao.parse(id));
const ler = async f => JSON.parse((await readFile(f, 'utf8')).replace(/^\uFEFF/, ''));
const json = x => JSON.stringify(x, null, 2) + '\n';
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const existe = f => access(f).then(() => true, e => e.code === 'ENOENT' ? false : Promise.reject(e));
const fmt = v => (v / 10).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
const status = demo => demo ? AVISO_DEMO : 'PRONTA PARA PROVA FÍSICA';

const nomes = {
  aberturaMangaMm: 'Abertura de uma manga',
  sobBracoMm: 'Costura sob o braço (cada face)',
  lateralMm: 'Costura lateral (cada face)',
  larguraAbertaCorteMm: 'Largura útil exigida pelo corpo aberto',
  compProvaMm: 'Ombro à barra de prova',
  folgaNaFaixaMm: 'Diferença entre corpo do molde na faixa e cintura',
  decoteCosturaMm: 'Decote na linha de costura após o revel',
  golaAcabadaMm: 'Altura acabada da gola',
  fendaMm: 'Fenda a partir da borda crua',
};

export async function carregar(tipo, raiz) {
  const base = tipo === 'demonstracao' ? fileURLToPath(exemplo) : path.join(raiz, 'privado');
  const [perfil, corte, estilo] = await Promise.all(['perfil', 'corte', 'estilo'].map(f => ler(path.join(base, f + '.json'))));
  return { modelo: MODELO, tipo, perfil, corte, estilo };
}

async function renameComRetry(origem, destino) {
  const esperas = [40, 80, 120, 160, 200];
  for (let i = 0; ; i++) {
    try {
      await rename(origem, destino);
      return;
    } catch (err) {
      if ((err?.code === 'EPERM' || err?.code === 'EBUSY') && i < esperas.length) {
        await aguardar(esperas[i]);
        continue;
      }
      throw err;
    }
  }
}

export async function publicar(destino, montar) {
  const pasta = path.dirname(destino);
  await mkdir(pasta, { recursive: true });
  if (await existe(destino)) throw new Error('Versão já existe. Use outro identificador. ' + destino);
  const temporaria = await mkdtemp(path.join(pasta, '.gerando-'));
  try {
    const resultado = await montar(temporaria);
    await renameComRetry(temporaria, destino);
    return { ...resultado, pasta: destino };
  } catch (err) {
    await rm(temporaria, { force: true, recursive: true });
    throw err;
  }
}

function relatorio(r) {
  const linhas = [
    '# Checagem digital · ' + r.id, '', '**' + status(r.demo) + '**', '',
    'Motor ' + VERSAO + ' · ' + r.dados.modelo, '',
    'Exportação — ' + r.exportadoEm, '',
    r.anterior ? 'Versão de origem — ' + r.anterior : 'Versão de referência.', '',
    'Pedido registrado — ' + r.pedido, '',
    'Fonte do corte — ' + r.dados.corte.fonte, '',
    'Origem da medida de manga — ' + r.dados.perfil.referencias.origemManga, '',
    'Prova física desta versão — **pendente** na exportação. Relatos posteriores ficam em `provas/`.', '',
    '## Dimensões em cm', '',
    ...Object.entries(r.medidas).map(([k, v]) => '- ' + nomes[k] + ' — ' + fmt(v)),
    '', '## Encaixes pelas linhas de costura', '',
    '| Borda | Lado 1 | Lado 2 | Sobra prevista |', '|---|---:|---:|---:|',
    ...r.bordas.map(b => '| ' + [b.id, fmt(b.mmA), fmt(b.mmB), fmt(b.sobraIntencionalMm)].join(' | ') + ' |'),
    '', 'Contornos fechados, cruzamentos, margens, simetria e piques conferidos pelo motor. Tolerância de 0,1 mm nos pares.', '',
    '## Antes de provar', '',
    ...(r.qualidade?.gates
      ? [
          '### Portões Fail-Closed (G0–G7) & Reservas v2',
          `- **Maturidade:** **${r.qualidade.maturidade?.nivel ?? 'M3'}** — ${r.qualidade.maturidade?.descricao ?? ''}`,
          '',
          '| Portão | Status | Resumo |',
          '|---|---|---|',
          ...r.qualidade.gates.map(g => `| \`${g.id}\` | **${g.status}** | ${g.resumo} |`),
          '',
          '### Quando Alinhavar (Máquina 4,0 mm vs. Mão)',
          `- **${QUANDO_ALINHAVAR.modos.maquina.titulo}:** ${QUANDO_ALINHAVAR.modos.maquina.regulagem}`,
          `- **${QUANDO_ALINHAVAR.modos.mao.titulo}:** ${QUANDO_ALINHAVAR.modos.mao.regulagem}`,
          '',
          '### Distância Real da Agulha à Borda na Chapa (HD6805C)',
          '| Região | Prova c/ Reserva | Pós-Aparo G7 | Orientação na Chapa |',
          '|---|---:|---:|---|',
          ...(r.guiaAgulhaPorRegiao ?? []).map(g => `| **${g.regiao}** | **${fmt(g.distanciaBordaNaProvaCm * 10)} cm** | ${fmt(g.distanciaBordaPosAparoCm * 10)} cm | ${g.notaChapa} |`),
          '',
          '### Treino em Retalho (15 × 15 cm)',
          ...(r.planoValidacaoProgressiva?.checklistRetalho ?? []).map(c => `- [ ] **${c.titulo}:** ${c.comoFazer}`),
          '',
        ]
      : []),
    r.demo ? 'As entradas são fictícias. O corte existente, a largura útil e a origem da manga pessoal precisam de confirmação.'
      : 'As dimensões vêm do registro fornecido. Verifique as margens contra o traçado original antes de cortar a prova.',
    'Teste a passagem da cabeça, o fechamento da gola, a abertura da fenda, o braço levantado e a exposição do avesso no tecido (costure as uniões estáveis diretamente e confira as regiões de ajuste antes do aparo ou do corte da fenda).',
    'Queda, largura da saia e barra dependem do registro do corpo inteiro e da prova em comprimento completo.', '',
    'Escala digital em A4. Imprima a página 1 separadamente e meça o quadrado em ambos os eixos.', '',
  ];
  return linhas.join('\n');
}

async function exportar(pasta, modelo, id, pedido, anterior = null, provaAnterior = null, raiz = null, destinoFinal = pasta) {
  if (modelo.qualidade && !modelo.qualidade.gatesTecnicosOk) {
    const falhas = (modelo.qualidade.gates ?? []).filter(g => g.status === 'FAIL').map(g => `${g.id}: ${g.resumo}`).join(' | ');
    throw new Error(`Vestido bloqueado pelos portões de engenharia v2: ${falhas}`);
  }
  const bordas = conferir(modelo);
  const demo = modelo.valores.tipo === 'demonstracao';
  const nivel = modelo.perfilNivel?.id ?? 'iniciante';
  const experiencia = modelo.experienciaPerfil?.id ?? 'iniciante';
  const registro = {
    schemaVersion: '2.0.0',
    versaoMotor: VERSAO, id, anterior, pedido, demo, nivel, experiencia, dados: modelo.valores,
    exportadoEm: new Date().toISOString(),
    provaFisica: 'pendente', provaAnterior,
    medidas: modelo.medidas, bordas,
    qualidade: modelo.qualidade ?? null,
    politicasReserva: modelo.politicasReserva ?? null,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao ?? null,
    planoValidacaoProgressiva: modelo.planoValidacaoProgressiva ?? null,
    auditoriaIndependente: modelo.auditoriaIndependente ?? null,
    auditoriaDidatica: modelo.auditoriaDidatica ?? null,
    geometriaSha256: hash(modelo.pecas),
  };
  const pr = pranchas(modelo);
  await mkdir(pasta, { recursive: true });
  const paginas = await imprimirMolde(path.join(pasta, 'molde-a4.pdf'), pr, { id, demo, politicasReserva: modelo.politicasReserva });
  const pastaSite = path.join(pasta, 'site');
  await mkdir(pastaSite, { recursive: true });
  const htmlSite = paginaDeBancadaVestido({
    id,
    modelo,
    arquivosExtras: {
      checagemMd: '../checagem.md',
      svgCorpo: '../molde-corpo.svg',
      svgDetalhes: '../molde-detalhes.svg',
      kitPdf: '../kit.pdf',
    },
  });
  const arquivos = {
    'registro.json': json({
      ...registro,
      maturidadeV2: modelo.qualidade?.maturidade ?? { nivel: 'M3' },
      paginas,
    }),
    'geometria.json': json({ unidade: 'mm', pecas: modelo.pecas }),
    'molde-corpo.svg': moldeSvg(pr[0], id, demo),
    'molde-detalhes.svg': moldeSvg(pr[1], id, demo),
    'checagem.md': relatorio(registro),
  };
  await Promise.all([
    escreverBancada(pastaSite, htmlSite),
    ...Object.entries(arquivos).map(([f, corpo]) => writeFile(path.join(pasta, f), corpo, 'utf8')),
  ]);
  return {
    id,
    status: status(demo),
    nivel,
    medidas: modelo.medidas,
    folhas: 1 + paginas.reduce((n, m) => n + m.paginas.length, 0),
    siteHtml: path.join(destinoFinal, 'site', 'index.html'),
    clo: null,
  };
}

function analise(a, b, idA, idB) {
  const dif = Object.entries(a.medidas).map(([k, v]) => ({
    medida: nomes[k], antes: v, depois: b.medidas[k], delta: Math.round((b.medidas[k] - v) * 1000) / 1000,
  }));
  const manga = !igualJSON(a.envelope.sob, b.envelope.sob);
  const fenda = !igualJSON(a.envelope.pontaFenda, b.envelope.pontaFenda);
  return {
    status: status(a.valores.tipo === 'demonstracao' || b.valores.tipo === 'demonstracao'),
    idA, idB, medidas: dif, manga, fenda,
    golaIgual: igualJSON(a.pecas[1], b.pecas[1]),
    lateraisIguais: igualJSON(a.envelope.lateral, b.envelope.lateral),
    axilaIgual: igualJSON(a.envelope.axila, b.envelope.axila),
    decoteIgual: igualJSON(a.envelope.frente, b.envelope.frente) && igualJSON(a.envelope.costas, b.envelope.costas),
  };
}

const igualJSON = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function comparacaoMd(r) {
  const linhas = [
    '# ' + r.idA + ' → ' + r.idB, '', '**' + r.status + '**', '',
    '| Medida (cm) | ' + r.idA + ' | ' + r.idB + ' | Diferença |',
    '|---|---:|---:|---:|',
    ...r.medidas.map(m => '| ' + [m.medida, fmt(m.antes), fmt(m.depois), fmt(m.delta)].join(' | ') + ' |'),
    '',
  ];
  if (r.golaIgual && r.decoteIgual) linhas.push('O decote e a peça da gola coincidem nas duas versões.');
  if (r.lateraisIguais && r.axilaIgual) linhas.push('As laterais e o ponto da axila coincidem nas duas versões.');
  if (r.manga) {
    linhas.push('A barra da manga ganhou ou perdeu altura na ponta inferior. O traçado sob o braço foi recalculado, dos dois lados do ombro, até a axila. O pique sob a manga e a margem acompanham a nova linha.');
    linhas.push('Na próxima prova, compare a folga ao levantar os braços, a abertura da manga e quanto do avesso aparece em repouso e em movimento.');
  }
  if (r.fenda) {
    linhas.push('A ponta da fenda, a costura do revel e sua borda inferior foram recalculadas. Na próxima prova, confira passagem da cabeça, abertura da fenda e assentamento junto à gola.');
  } else {
    linhas.push('A fenda coincide nas duas versões.');
  }
  return linhas.join('\n') + '\n';
}

async function exportarComparacao(pasta, a, b, idA, idB) {
  const resultado = analise(a, b, idA, idB);
  await Promise.all([
    writeFile(path.join(pasta, 'comparacao.md'), comparacaoMd(resultado), 'utf8'),
    writeFile(path.join(pasta, 'comparacao.svg'), comparacaoSvg(a, b, idA, idB), 'utf8'),
  ]);
  return resultado;
}

export async function piloto(raiz) {
  const destino = path.join(raiz, 'output', 'demonstracao');
  const dados = await carregar('demonstracao', raiz);
  const a = modelar(dados);
  const b = modelar({ ...dados, estilo: { ...dados.estilo, aberturaExtraMangaCm: 8 } });
  return publicar(destino, async pasta => {
    const pa = await exportar(path.join(pasta, 'A'), a, 'A', 'Geometria de referência fictícia.', null, null, raiz, path.join(destino, 'A'));
    const pb = await exportar(path.join(pasta, 'B'), b, 'B', 'Mais 8 cm na abertura de cada manga.', 'A', null, raiz, path.join(destino, 'B'));
    await imprimirGuia(path.join(pasta, 'kit.pdf'), true);
    return { versoes: [pa, pb], comparacao: await exportarComparacao(pasta, a, b, 'A', 'B') };
  });
}

export async function provaPessoal(raiz, id, pedido = 'Reconstrução a partir das medidas do corte registrado.') {
  const destino = destinoNovo(raiz, id);
  const dados = await carregar('pessoal', raiz);
  if (dados.estilo.aberturaExtraMangaCm || dados.estilo.acrescimoFendaCm) {
    throw new Error('Registre primeiro o corte medido com ajustes em zero. Aplique os acréscimos numa revisão.');
  }
  const modelo = modelar(dados);
  return publicar(destino, async pasta => {
    await imprimirGuia(path.join(pasta, 'kit.pdf'), false);
    await writeFile(path.join(pasta, 'desenho.svg'), comparacaoSvg(modelo, modelo, id, id), 'utf8');
    return exportar(pasta, modelo, id, texto.parse(pedido), null, null, raiz, destino);
  });
}

async function registro(raiz, id) {
  const r = await ler(path.join(caminhoVersao(raiz, id), 'registro.json'));
  if (r.id !== id || r.versaoMotor !== VERSAO) throw new Error('Registro incompatível com este motor.');
  return r;
}

function reabrir(r) {
  const modelo = modelar(r.dados);
  if (hash(modelo.pecas) !== r.geometriaSha256) throw new Error('A geometria registrada mudou desde a exportação.');
  return modelo;
}

function destinoNovo(raiz, id) {
  if (['A', 'B'].includes(id.toUpperCase())) throw new Error('A e B são identificadores reservados ao piloto.');
  return caminhoVersao(raiz, id);
}

export async function comparar(raiz, idA, idB) {
  const registros = await Promise.all([registro(raiz, idA), registro(raiz, idB)]);
  if (registros[0].demo !== registros[1].demo) throw new Error('Escolha versões da mesma origem de corte.');
  return analise(...registros.map(reabrir), idA, idB);
}

export async function revisar(raiz, args) {
  const { anterior, nova, ajuste, deltaCm, pedido } = revisao.parse(args);
  const destino = destinoNovo(raiz, nova);
  const reg = await registro(raiz, anterior);
  const a = reabrir(reg);
  const campo = ajuste === 'manga' ? 'aberturaExtraMangaCm' : 'acrescimoFendaCm';
  const b = modelar({ ...reg.dados, estilo: { ...reg.dados.estilo, [campo]: reg.dados.estilo[campo] + deltaCm } });
  const provaAnterior = await ler(path.join(caminhoVersao(raiz, anterior), 'provas', 'ficha.json'))
    .catch(e => { if (e.code === 'ENOENT') return null; throw e; });
  return publicar(destino, async pasta => {
    const saida = await exportar(pasta, b, nova, pedido, anterior, provaAnterior, raiz, destino);
    await imprimirGuia(path.join(pasta, 'kit.pdf'), reg.demo);
    return { ...saida, comparacao: await exportarComparacao(pasta, a, b, anterior, nova) };
  });
}

export async function registrarProva(raiz, args) {
  const f = ficha.parse(args);
  const r = await registro(raiz, f.id);
  if (r.demo) throw new Error('A demonstração não é um molde para prova no tecido.');
  return publicar(path.join(caminhoVersao(raiz, f.id), 'provas'), async pasta => {
    const dados = { ...f, estado: 'relatada pelo usuário', geometriaSha256: r.geometriaSha256 };
    await writeFile(path.join(pasta, 'ficha.json'), json(dados), 'utf8');
    return dados;
  });
}
