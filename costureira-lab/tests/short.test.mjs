import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { listarVideosDoNivel } from '../src/catalogo-videos.mjs';
import { diagnosticarProvaShort, gerarShort, registrarProvaShort, revisarShort, validarBriefingShort } from '../src/prova-short.mjs';
import { roteiroShort } from '../src/roteiro-short-3d.mjs';
import { modelarShort } from '../src/short.mjs';
import { planoDeCorteShortSvg } from '../src/svg-short.mjs';
import { identificarPerfilTecido } from '../src/tecidos.mjs';

const exemplo = JSON.parse(await readFile(new URL('../exemplos/short.json', import.meta.url), 'utf8'));

async function gerarConfirmado(raiz, pedido) {
  const { confirmacaoBriefing } = await validarBriefingShort(raiz, { medidas: pedido.medidas });
  return gerarShort(raiz, { ...pedido, confirmacaoBriefing });
}

async function revisarConfirmado(raiz, pedido) {
  const pre = await revisarShort(raiz, pedido);
  assert.equal(pre.statusMolde, 'REVISAO_AGUARDANDO_CONFIRMACAO');
  return revisarShort(raiz, { ...pedido, confirmacaoBriefing: pre.confirmacaoBriefing });
}

function extrairTextoPdf(bufferPdf) {
  const raw = bufferPdf.toString('latin1');
  let streams = '';
  for (const m of raw.matchAll(/stream\r?\n([\s\S]*?)endstream/g)) {
    try { streams += inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1') + '\n'; } catch {}
  }
  const linhas = [];
  for (const tj of streams.matchAll(/\[([\s\S]*?)\]\s*TJ/g)) {
    const pedacos = [...tj[1].matchAll(/<([0-9a-fA-F]+)>/g)]
      .map(h => Buffer.from(h[1], 'hex').toString('latin1'));
    linhas.push(pedacos.join(''));
  }
  return linhas.join('\n');
}

test('Nível padrão é iniciante, inclui reservas obrigatórias e Modo Corpo modela sem pijama', () => {
  const padrao = modelarShort(exemplo);
  assert.equal(padrao.medidas.nivel, 'iniciante');
  assert.equal(padrao.medidas.experiencia, 'iniciante');
  assert.equal(padrao.medidas.margemTecnicaLateralCm, 1);
  assert.equal(padrao.medidas.reservaLateralCm, 1);
  assert.equal(padrao.medidas.margemLateralCm, 2);
  assert.equal(padrao.medidas.reservaComprimentoTiraCosCm, 7);
  assert.equal(padrao.qualidade.gatesTecnicosOk, true);

  assert.equal(modelarShort({ ...exemplo, acabamentoInterno: 'padrao' }).medidas.nivel, 'iniciante');
  assert.equal(modelarShort({ ...exemplo, acabamentoInterno: 'medio' }).medidas.nivel, 'intermediario');
  assert.equal(modelarShort({ ...exemplo, acabamentoInterno: 'alta_costura' }).medidas.nivel, 'avancado');

  // Modo Corpo: sem nenhuma medida de pijama!
  const modoCorpo = modelarShort({
    cinturaCm: 76,
    quadrilCm: 98,
    coxaCm: 54,
    alturaGanchoSentadaCm: 24,
    larguraElasticoCm: 3.5,
  });
  assert.equal(modoCorpo.qualidade.gatesTecnicosOk, true);
  assert.equal(modoCorpo.auditoria.pares.length, 7);
  assert.ok(modoCorpo.auditoria.pares.every(p => p.desvioMm <= modoCorpo.auditoria.toleranciaMm));
  assert.ok(modoCorpo.pecas.every(p => p.quantidade === 'Corte 2 em espelho'));
});

test('O short casa as bordas e mantém consistência ao variar o elástico e o comprimento', () => {
  const inicial = modelarShort(exemplo);
  const revisao = modelarShort({
    ...exemplo,
    larguraElasticoCm: 5,
    cinturaCm: 83,
    acrescimoLateralCm: 2.5,
    folgaAberturaCm: 8,
  });
  for (const { auditoria, pecas, qualidade } of [inicial, revisao]) {
    assert.equal(qualidade.gatesTecnicosOk, true);
    assert.equal(auditoria.pares.length, 7);
    assert.ok(auditoria.pares.every(p => p.desvioMm <= auditoria.toleranciaMm));
    assert.deepEqual(pecas[0].bordas.lateral, pecas[1].bordas.lateral);
  }
  assert.equal(inicial.medidas.lateralProntaCm, 35.5);
  assert.equal(inicial.medidas.cosUtilCm, 4.3);
  assert.equal(revisao.medidas.cosUtilCm, 5.3);
  assert.equal(revisao.medidas.lateralProntaCm, 36.5);
  assert.equal(revisao.medidas.lateralAbaixoDoCosCm, 31.2);
  assert.equal(revisao.medidas.aberturaAntesDoElasticoCm, 102);
  assert.notDeepEqual(revisao.pecas[1].corte, inicial.pecas[1].corte);
});

test('Validação de volta do cós de referência e altura mínima abaixo do gancho', () => {
  assert.throws(() => modelarShort({ ...exemplo, voltaCosPijamaAbertoCm: 65, voltaCosPijamaEmRepousoCm: 70 }), /volta em repouso/);
  assert.throws(() => modelarShort({ ...exemplo, comprimentoLateralDesejadoCm: 26, acrescimoLateralCm: 0 }), /insuficiente abaixo da linha do gancho/);
  const curto = modelarShort({ ...exemplo, comprimentoLateralDesejadoCm: 31, acrescimoLateralCm: 0 });
  assert.equal(curto.medidas.lateralProntaCm, 31);
  assert.equal(curto.qualidade.gatesTecnicosOk, true);
});

test('deltaComprimentoCm +2 alonga barra preservando gancho e cós; troca de nível preserva reservas de iniciante', async t => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'costureira-short-rev-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));

  const v1 = await gerarConfirmado(raiz, {
    id: 'base-v1',
    medidas: {
      ...exemplo,
      comprimentoLateralDesejadoCm: 35,
      acrescimoLateralCm: 0,
      demo: true,
    },
  });
  assert.equal(v1.nivel, 'iniciante');
  assert.equal(v1.demo, true);
  assert.match(v1.statusMolde, /DEMONSTRAÇÃO/);

  const v2 = await revisarConfirmado(raiz, {
    anterior: 'base-v1',
    nova: 'rev-mais2',
    ajustes: { deltaComprimentoCm: 2 },
    preservarCos: true,
    pedido: 'Mais dois centímetros no comprimento, sem mudar o cós',
  });
  assert.equal(v2.medidas.lateralProntaCm, 37);
  assert.equal(v2.medidas.entrepernaCm, Math.round((v1.medidas.entrepernaCm + 2) * 10) / 10);
  assert.equal(v2.medidas.alturaNoPapelAteGanchoCm, v1.medidas.alturaNoPapelAteGanchoCm);
  assert.equal(v2.medidas.cosUtilCm, v1.medidas.cosUtilCm);
  assert.equal(v2.medidas.aberturaAntesDoElasticoCm, v1.medidas.aberturaAntesDoElasticoCm);
  assert.equal(v2.medidas.comprimentoTiraCosCm, v1.medidas.comprimentoTiraCosCm);

  // Troca de nível via revisarShort para intermediario mantendo experiência iniciante
  const vMed = await revisarConfirmado(raiz, {
    anterior: 'base-v1',
    nova: 'rev-intermediario',
    ajustes: { nivel: 'intermediario' },
    preservarCos: true,
    pedido: 'Gerar versão com Costura Francesa nas pernas após prova',
  });
  assert.equal(vMed.medidas.nivel, 'intermediario');
  assert.equal(vMed.medidas.margemTecnicaLateralCm, 1.5);
  assert.equal(vMed.medidas.reservaLateralCm, 1);
  assert.equal(vMed.medidas.margemLateralCm, 2.5);
  assert.equal(vMed.medidas.margemGanchoCm, 1);

  // Nível avancado inclui +3 mm na tira do cós embutido + reserva de 7 cm e gera 2 tiras de viés a 45° no SVG
  const vAv = await gerarConfirmado(raiz, {
    id: 'avancado-v1',
    medidas: { ...exemplo, nivel: 'avancado', demo: false },
  });
  const cosMm = exemplo.larguraElasticoCm * 10 + 3;
  assert.equal(vAv.medidas.folgaEmbutidoCosMm, 3);
  assert.equal(vAv.medidas.larguraTiraCosCm, (2 * (cosMm + 10) + 3) / 10);
  assert.ok(vAv.medidas.viesHongKongGancho);
  assert.equal(vAv.medidas.viesHongKongGancho.quantidadeTiras, 2);

  const diag = await diagnosticarProvaShort(raiz, { id: 'base-v1', relato: 'Repuxa quando sento' });
  assert.ok(diag.diagnostico.some(d => /sentar/i.test(d.sintoma)));

  await assert.rejects(
    () => registrarProvaShort(raiz, { id: 'base-v1', data: '2026-11-20', tecido: 'Viscose', relato: 'Teste', aprovado: true }),
    /DEMONSTRAÇÃO/,
  );
});

test('Isolamento estrito de nível (iniciante sem contaminação) e entrega completa v2 sem CLO 3D', async t => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'costureira-short-pack-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));
  await assert.rejects(() => gerarShort(raiz, { id: 'prova' }), /Preencha privado/);
  await mkdir(path.join(raiz, 'privado'));
  await writeFile(path.join(raiz, 'privado', 'short.json'), JSON.stringify(exemplo));

  const { confirmacaoBriefing } = await validarBriefingShort(raiz);
  const resultados = await Promise.allSettled([
    gerarShort(raiz, { id: 'prova', confirmacaoBriefing }),
    gerarShort(raiz, { id: 'PROVA', confirmacaoBriefing }),
  ]);
  const feitos = resultados.filter(r => r.status === 'fulfilled');
  assert.equal(feitos.length, 1, resultados.filter(r => r.status === 'rejected').map(r => r.reason.message).join('\n'));
  const { value } = feitos[0];

  assert.equal(value.nivel, 'iniciante');
  assert.equal(value.clo, null);
  assert.equal(value.paginaCalibracao, 1);
  assert.equal(value.totalPaginasGuia, 9);
  const textoGuia = extrairTextoPdf(await readFile(value.guia));
  assert.match(textoGuia, /Lateral: 2 cm/);
  assert.match(textoGuia, /PARE AQUI E VISTA A PROVA/);
  assert.match(textoGuia, /Parte B · Só depois de aprovar a prova/);
  assert.doesNotMatch(textoGuia, /Costure as duas pernas \(1,0 cm\)/);
  assert.match(await readFile(value.comparacaoBarraShaleSvg, 'utf8'), /Fit legs 100%/);
  for (const [arquivo, paginas] of [[value.moldeA4, value.totalFolhas], [value.guia, value.totalPaginasGuia]]) {
    const pdf = await readFile(arquivo);
    assert.equal(pdf.toString('ascii', 0, 5), '%PDF-');
    assert.equal(pdf.toString('ascii').match(/\/Type \/Page\b/g).length, paginas);
  }
  const registroGerado = JSON.parse(await readFile(value.registro, 'utf8'));
  assert.equal(registroGerado.folhas.length, 3);
  assert.ok(registroGerado.folhas[0].paginas.length <= 6, 'Frente deve caber em até 6 folhas A4');
  assert.ok(registroGerado.folhas[1].paginas.length <= 6, 'Costas anatômica com reservas deve caber em até 6 folhas A4');
  assert.equal(registroGerado.folhas[2].id, 'T');
  assert.ok(registroGerado.folhas[2].paginas.length >= 1, 'Tira do Cós deve ser impressa como grupo T');

  const textoMolde = extrairTextoPdf(await readFile(value.moldeA4));
  assert.match(textoMolde, /ALERTA OBRIGATÓRIO · SENTIDO DO FIO/);
  assert.match(textoMolde, /TIRA DO CÓS/);
  assert.match(textoMolde, /T1\.1/);
  assert.match(textoMolde, /APARAR BORDA TRACEJADA E COLAR EM/);
  assert.match(textoMolde, /COLAR .* AQUI \(faixa 5 mm\)/);
  assert.match(textoMolde, /PIQUE 1 · Lateral/);
  assert.match(textoMolde, /PIQUE 2 · Centro Frente/);
  assert.match(textoMolde, /PIQUE 3 · Lateral/);
  assert.doesNotMatch(textoMolde, /!'/);
  assert.doesNotMatch(textoMolde, /Costura Francesa|Hong Kong|Cós Embutido/);

  const modeloIni = modelarShort(exemplo);
  const roteiroIni = roteiroShort(modeloIni);
  const etapasIni = roteiroIni.flatMap(c => c.etapas);
  const animacoesIni = etapasIni.filter(et => et.midia === 'animacao');
  assert.ok(animacoesIni.length <= 3, 'Animações devem ficar restritas às manobras espaciais');
  const kitMd = await readFile(value.kitDeProva, 'utf8');
  const kitCorpo = kitMd.split('## 6. Referências')[0];
  const siteHtml = await readFile(value.siteHtml, 'utf8');
  assert.match(siteHtml, /id="stitch-zoom-box"/);
  assert.match(siteHtml, /id="svg-zoom-ponto"/);
  assert.match(siteHtml, /Singer Heavy Duty HD6805/);
  assert.match(siteHtml, /Zigue-Zague 3 Pontinhos/);
  assert.match(siteHtml, /"clo":null/);
  const scriptsSite = [...siteHtml.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(m => !/id="programa"/.test(m[0]))
    .map(m => m[1])
    .join('\n');
  assert.doesNotThrow(() => new Function(scriptsSite), 'Script do site/index.html deve compilar sem erros de sintaxe');

  const programaMatch = siteHtml.match(/<script id="programa" type="application\/json">([\s\S]*?)<\/script>/);
  const programaSiteJson = programaMatch[1];
  const videosIni = listarVideosDoNivel('iniciante');
  for (const textoPublico of [JSON.stringify(roteiroIni), kitCorpo, programaSiteJson, JSON.stringify(videosIni)]) {
    assert.doesNotMatch(textoPublico, /Costura Francesa/i);
    assert.doesNotMatch(textoPublico, /Hong Kong/i);
    assert.doesNotMatch(textoPublico, /Cós Embutido/i);
  }
  assert.match(kitMd, /07-benchmark-formas-reais\.svg/);
  assert.doesNotMatch(kitMd, /TUTORIAL-CLO6\.md|CLO Standalone 6\.0/i);

  // PNGs de medição e SVGs (incluindo 07-benchmark-formas-reais.svg)
  for (const imgPath of [value.briefingPngs.emPe, value.briefingPngs.ganchoSentada]) {
    const imgBuf = await readFile(imgPath);
    assert.equal(imgBuf[0], 0x89);
    assert.ok(imgBuf.length > 10000);
  }
  const planoCorteTxt = await readFile(value.planoDeCorteSvg, 'utf8');
  assert.match(planoCorteTxt, /OURELA ESQUERDA/);
  assert.match(planoCorteTxt, /OURELA DIREITA/);
  const benchTxt = await readFile(value.benchmarkFormasReaisSvg, 'utf8');
  assert.match(benchTxt, /FreeSewing Titan/);
  assert.match(benchTxt, /G0:PASS/);
  assert.deepEqual(await readdir(path.dirname(value.pasta)), ['v-prova']);
});

test('short inclui fontes técnicas verificadas dos livros locais e catálogo v2', () => {
  const modelo = modelarShort({
    cinturaCm: 80,
    quadrilCm: 100,
    coxaCm: 52,
    alturaGanchoSentadaCm: 24,
    larguraElasticoCm: 4,
    nivel: 'avancado',
    demo: true,
  });
  assert.ok(Array.isArray(modelo.fontesTecnicas));
  assert.equal(modelo.fontesTecnicas.length, 6);
  assert.ok(modelo.catalogoFontesV2.some(f => f.sourceId === 'freesewing-titan-4.10.2'));
});

test('Perfis têxteis, truing do gancho e plano de corte nível avançado com viés a 45°', () => {
  assert.equal(identificarPerfilTecido('Viscose estampada').id, 'viscose');
  assert.equal(identificarPerfilTecido('Linho rústico lavado').id, 'linho');
  assert.equal(identificarPerfilTecido('Tricoline 100% algodão').id, 'tricoline');
  assert.equal(identificarPerfilTecido('Crepe airflow leve').id, 'crepe');
  assert.equal(identificarPerfilTecido('Cambraia de algodão').id, 'cambraia');
  assert.equal(identificarPerfilTecido('Tecido desconhecido xyz').id, 'plano_generico');

  const av = modelarShort({
    ...exemplo,
    tecido: 'Linho puro lavado',
    nivel: 'avancado',
  });
  assert.equal(av.perfilTecido.id, 'linho');
  assert.ok(av.auditoria.truingGancho.conforme);
  const planoAv = planoDeCorteShortSvg(av, 'avancado-teste');
  assert.match(planoAv, /ZONA DE VIÉS A 45°/);
});

test('Briefing Preditivo calcula encolhimento em cm antes da pré-lavagem e libera após preLavado', () => {
  const naoLavado = modelarShort({ ...exemplo, tecido: 'Viscose plana' });
  assert.equal(naoLavado.briefingPreditivo.preLavagem.statusPreditivo, 'PRE_LAVAR_ANTES_DE_CORTAR');
  assert.ok(naoLavado.briefingPreditivo.preLavagem.impactoSemPreLavar.perdaComprimentoLateralCm[0] > 0);
  assert.equal(naoLavado.briefingPreditivo.preditivaMatematica.costurasConformes, true);

  const preLavado = modelarShort({ ...exemplo, tecido: 'Viscose plana', preLavado: true });
  assert.equal(preLavado.briefingPreditivo.preLavagem.statusPreditivo, 'LIBERADO');
});

test('Briefing exige tecido real, resolve comprimento final e invalida código quando as escolhas mudam', async () => {
  const { tecido, ...semTecido } = exemplo;
  const falta = await validarBriefingShort('.', { medidas: semTecido });
  assert.equal(falta.confirmacaoBriefing, null);
  assert.match(falta.pendencias.join(' '), /Informe o tecido real/);
  const malha = await validarBriefingShort('.', { medidas: { ...exemplo, tecido: 'jersey de algodão' } });
  assert.match(malha.pendencias.join(' '), /tecido final é malha/);
  const duplo = await validarBriefingShort('.', { medidas: { ...exemplo, comprimentoLateralDesejadoCm: 37 } });
  assert.match(duplo.pendencias.join(' '), /Escolha só um/);
  const medidas = { ...exemplo, comprimentoLateralDesejadoCm: 37, acrescimoLateralCm: 0 };
  const valido = await validarBriefingShort('.', { medidas });
  assert.equal(valido.fichaParaConfirmar.lateralTotalCmDoTopoDoCos, 37);
  assert.ok(valido.fichaParaConfirmar.entrepernaPrevistaCm > 0);
  await assert.rejects(() => gerarShort('.', {
    id: 'nao-gerar', medidas: { ...medidas, tecido: 'tricoline plana' },
    confirmacaoBriefing: valido.confirmacaoBriefing,
  }), /Confirme a ficha atual/);
});

test('Benchmark respeita folgas declaradas e compara Shale com a barra intacta', () => {
  const a = modelarShort({ ...exemplo, folgaQuadrilCm: 6 }).benchmarkFreeSewing;
  const b = modelarShort({ ...exemplo, folgaQuadrilCm: 18 }).benchmarkFreeSewing;
  assert.notEqual(a.resumoComparativo.titanSaidaGanchoFrenteMm, b.resumoComparativo.titanSaidaGanchoFrenteMm);
  assert.notEqual(a.folgas.shalePct, b.folgas.shalePct);
  assert.equal(b.folgas.titanPct, 0.10);
  assert.deepEqual(b.shale.variantes.map(v => v.fitLegs), [0, 1]);
  assert.ok(Math.abs(b.shale.variantes[0].costas.desnívelBarraMm) < 0.01);
  assert.ok(Math.abs(b.shale.variantes[1].costas.desnívelBarraMm) > 0.01);
  assert.ok(b.shale.variantes.every(v => v.frente.barraMm.length > 2));
});
