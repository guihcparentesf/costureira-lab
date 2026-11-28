import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { listarVideosDoNivel } from '../src/catalogo-videos.mjs';
import { exportarCloShort } from '../src/clo-short.mjs';
import { diagnosticarProvaShort, gerarShort, registrarProvaShort, revisarShort } from '../src/prova-short.mjs';
import { roteiroShort } from '../src/roteiro-short-3d.mjs';
import { modelarShort } from '../src/short.mjs';
import { planoDeCorteShortSvg } from '../src/svg-short.mjs';
import { identificarPerfilTecido } from '../src/tecidos.mjs';

const exemplo = JSON.parse(await readFile(new URL('../exemplos/short.json', import.meta.url), 'utf8'));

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

test('Nível padrão é iniciante, aliases legados funcionam e Modo Corpo modela sem pijama', () => {
  const padrao = modelarShort(exemplo);
  assert.equal(padrao.medidas.nivel, 'iniciante');
  assert.equal(padrao.medidas.margemLateralCm, 1);
  assert.equal(padrao.medidas.margemGanchoCm, 1);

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
  assert.equal(modoCorpo.medidas.origemMedidas, 'corpo');
  assert.equal(modoCorpo.separacaoMedidas.referenciaRoupaCm.usada, false);
  assert.equal(modoCorpo.auditoria.pares.length, 7);
  assert.ok(modoCorpo.auditoria.pares.every(p => p.desvioMm <= modoCorpo.auditoria.toleranciaMm));
  assert.ok(modoCorpo.pecas.every(p => p.quantidade === 'Corte 2 em espelho'));
});

test('O short casa as bordas e mantém consistência ao variar o elástico', () => {
  const inicial = modelarShort(exemplo);
  const revisao = modelarShort({
    ...exemplo,
    larguraElasticoCm: 5,
    cinturaCm: 83,
    acrescimoLateralCm: 2.5,
    ganchoCostasPijamaCm: 35,
    entrepernaPijamaCm: 12,
  });
  for (const { auditoria, pecas } of [inicial, revisao]) {
    assert.equal(auditoria.pares.length, 7);
    assert.ok(auditoria.pares.every(p => p.desvioMm <= auditoria.toleranciaMm));
    assert.deepEqual(pecas[0].bordas.lateral, pecas[1].bordas.lateral);
  }
  assert.equal(inicial.medidas.lateralProntaCm, 35.5);
  assert.equal(inicial.medidas.entrepernaCm, 12.5);
  assert.equal(inicial.medidas.cosUtilCm, 4.3);
  assert.equal(revisao.medidas.cosUtilCm, 5.3);
  assert.equal(revisao.medidas.lateralProntaCm, 36.5);
  assert.equal(revisao.medidas.entrepernaCm, 14.5);
  assert.equal(revisao.medidas.lateralAbaixoDoCosCm, 31.2);
  assert.equal(revisao.medidas.aberturaAntesDoElasticoCm, 100.5);
  assert.notDeepEqual(revisao.pecas[1].corte, inicial.pecas[1].corte);
});

test('As duas voltas do cós de referência têm significado distinto e comprimentos variados são aceitos', () => {
  const modelo = modelarShort({ ...exemplo, voltaCosPijamaEmRepousoCm: 74, voltaCosPijamaAbertoCm: 98 });
  assert.equal(modelo.estimativas.diferencaAberturaDoPijamaCm, 2.5);
  assert.equal(modelo.medidas.aberturaAntesDoElasticoCm, 100.5);
  assert.throws(() => modelarShort({ ...exemplo, voltaCosPijamaAbertoCm: 65 }), /volta em repouso/);
  assert.throws(() => modelarShort({ ...exemplo, lateralPijamaCm: 25, entrepernaPijamaCm: 28 }), /lateral e a entreperna/);
  // Regra pessoal antiga de 30 cm não bloqueia mais o motor genérico
  const curto = modelarShort({ ...exemplo, lateralPijamaCm: 30, entrepernaPijamaCm: 8, acrescimoLateralCm: 0 });
  assert.equal(curto.medidas.lateralProntaCm, 30);
});

test('deltaComprimentoCm +2 alonga lateral e entreperna preservando gancho e cós; troca de nível preserva margem 15 mm e adiciona +3 mm no cós embutido', async t => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'costureira-short-rev-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));

  const v1 = await gerarShort(raiz, {
    id: 'base-v1',
    medidas: {
      ...exemplo,
      lateralPijamaCm: 35,
      entrepernaPijamaCm: 12,
      acrescimoLateralCm: 0,
      demo: true,
    },
  });
  assert.equal(v1.nivel, 'iniciante');
  assert.equal(v1.demo, true);
  assert.match(v1.statusMolde, /DEMONSTRAÇÃO/);

  const v2 = await revisarShort(raiz, {
    anterior: 'base-v1',
    nova: 'rev-mais2',
    ajustes: { deltaComprimentoCm: 2 },
    preservarCos: true,
    pedido: 'Mais dois centímetros no comprimento, sem mudar o cós',
  });
  assert.equal(v2.medidas.lateralProntaCm, 37);
  assert.equal(v2.medidas.entrepernaCm, 14);
  assert.ok(Math.round(Math.abs(v2.medidas.alturaNoPapelAteGanchoCm - v1.medidas.alturaNoPapelAteGanchoCm) * 10) / 10 <= 0.1);
  assert.equal(v2.medidas.cosUtilCm, v1.medidas.cosUtilCm);
  assert.equal(v2.medidas.aberturaAntesDoElasticoCm, v1.medidas.aberturaAntesDoElasticoCm);
  assert.equal(v2.medidas.comprimentoTiraCosCm, v1.medidas.comprimentoTiraCosCm);

  // Troca de nível via revisarShort para intermediario: não decepa os 15 mm da entreperna na ponta do gancho!
  const vMed = await revisarShort(raiz, {
    anterior: 'base-v1',
    nova: 'rev-intermediario',
    ajustes: { nivel: 'intermediario' },
    preservarCos: true,
    pedido: 'Gerar versão com Costura Francesa nas pernas',
  });
  assert.equal(vMed.medidas.nivel, 'intermediario');
  assert.equal(vMed.medidas.margemLateralCm, 1.5);
  assert.equal(vMed.medidas.margemEntrepernaCm, 1.5);
  assert.equal(vMed.medidas.margemGanchoCm, 1);

  const modMed = modelarShort({ ...exemplo, nivel: 'intermediario' });
  const pontaF = modMed.pecas[0].bordas.gancho.at(-1)[0];
  const maxXCutF = Math.max(...modMed.pecas[0].corte.map(p => p[0]));
  assert.ok(maxXCutF - pontaF >= 14.5, `Esperado >= 14.5 mm na ponta, obtido ${(maxXCutF - pontaF).toFixed(2)}`);

  // Nível avancado inclui +3 mm na tira do cós embutido e gera 2 tiras de viés a 45° no modelo e no DXF
  const vAv = await gerarShort(raiz, {
    id: 'avancado-v1',
    medidas: { ...exemplo, nivel: 'avancado', demo: false },
  });
  const cosMm = exemplo.larguraElasticoCm * 10 + 3;
  assert.equal(vAv.medidas.folgaEmbutidoCosMm, 3);
  assert.equal(vAv.medidas.larguraTiraCosCm, (2 * (cosMm + 10) + 3) / 10);
  assert.ok(vAv.medidas.viesHongKongGancho);
  assert.equal(vAv.medidas.viesHongKongGancho.quantidadeTiras, 2);
  const dxfAv = await readFile(vAv.clo.dxfAama, 'utf8');
  assert.match(dxfAv, /VIES_HONG_KONG_1/);
  assert.match(dxfAv, /VIES_HONG_KONG_2/);

  const diag = await diagnosticarProvaShort(raiz, { id: 'base-v1', relato: 'Repuxa quando sento' });
  assert.ok(diag.diagnostico.some(d => /sentar/i.test(d.sintoma)));

  await assert.rejects(
    () => registrarProvaShort(raiz, { id: 'base-v1', data: '2026-11-20', tecido: 'Viscose', relato: 'Teste', aprovado: true }),
    /DEMONSTRAÇÃO/,
  );
});

test('Isolamento estrito de nível (iniciante sem contaminação ou medidas vazadas) e entrega completa (PDF, SVGs, site HTML, pacote CLO)', async t => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'costureira-short-pack-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));
  await assert.rejects(() => gerarShort(raiz, { id: 'prova' }), /Preencha privado/);
  await mkdir(path.join(raiz, 'privado'));
  await writeFile(path.join(raiz, 'privado', 'short.json'), JSON.stringify(exemplo));

  const resultados = await Promise.allSettled([
    gerarShort(raiz, { id: 'prova' }),
    gerarShort(raiz, { id: 'PROVA' }),
  ]);
  const feitos = resultados.filter(r => r.status === 'fulfilled');
  assert.equal(feitos.length, 1, resultados.filter(r => r.status === 'rejected').map(r => r.reason.message).join('\n'));
  const { value } = feitos[0];

  assert.equal(value.nivel, 'iniciante');
  assert.equal(value.paginaCalibracao, 1);
  assert.equal(value.totalPaginasGuia, 8);
  for (const [arquivo, paginas] of [[value.moldeA4, value.totalFolhas], [value.guia, value.totalPaginasGuia]]) {
    const pdf = await readFile(arquivo);
    assert.equal(pdf.toString('ascii', 0, 5), '%PDF-');
    assert.equal(pdf.toString('ascii').match(/\/Type \/Page\b/g).length, paginas);
  }
  const registroGerado = JSON.parse(await readFile(value.registro, 'utf8'));
  assert.equal(registroGerado.folhas.length, 3);
  assert.ok(registroGerado.folhas[0].paginas.length <= 4, 'Frente deve caber em até 4 folhas A4');
  assert.ok(registroGerado.folhas[1].paginas.length <= 4, 'Costas compactada deve caber em até 4 folhas A4');
  assert.equal(registroGerado.folhas[2].id, 'T');
  assert.ok(registroGerado.folhas[2].paginas.length >= 1, 'Tira do Cós deve ser impressa como grupo T');

  const textoMolde = extrairTextoPdf(await readFile(value.moldeA4));
  assert.match(textoMolde, /ALERTA OBRIGATÓRIO · SENTIDO DO FIO/);
  assert.match(textoMolde, /SENTIDO DO FIO/);
  assert.match(textoMolde, /TIRA DO CÓS/);
  assert.match(textoMolde, /T1\.1/);
  assert.match(textoMolde, /APARAR BORDA TRACEJADA E COLAR EM/);
  assert.match(textoMolde, /COLAR .* AQUI \(faixa 5 mm\)/);
  assert.match(textoMolde, /PIQUE 1 · Lateral/);
  assert.match(textoMolde, /PIQUE 2 · Centro Frente/);
  assert.match(textoMolde, /PIQUE 3 · Lateral/);
  assert.doesNotMatch(textoMolde, /!'/);
  assert.doesNotMatch(textoMolde, /Costura Francesa|Hong Kong|Cós Embutido/);

  // Isolamento estrito de nível no iniciante
  const modeloIni = modelarShort(exemplo);
  const roteiroIni = roteiroShort(modeloIni);
  const etapasIni = roteiroIni.flatMap(c => c.etapas);
  const animacoesIni = etapasIni.filter(et => et.midia === 'animacao');
  assert.ok(animacoesIni.length <= 3, 'Animações devem ficar restritas às manobras espaciais');
  const kitMd = await readFile(value.kitDeProva, 'utf8');
  const kitCorpo = kitMd.split('## 6. Referências')[0];
  const siteHtml = await readFile(value.siteHtml, 'utf8');
  assert.match(siteHtml, /id="stitch-zoom-box"/);
  assert.match(siteHtml, /id="stitch-zoom-title"/);
  assert.match(siteHtml, /id="svg-zoom-ponto"/);
  assert.match(siteHtml, /id="help-mao-row"/);
  assert.doesNotMatch(siteHtml, /id="stitch-zoom-tabs"/);
  assert.doesNotMatch(siteHtml, /id="stitch-zoom-modo"/);
  assert.doesNotMatch(siteHtml, /mao-chuleado/);
  assert.match(siteHtml, /function zoomConfigParaPasso/);
  assert.match(siteHtml, /function desenharZoomPonto/);
  assert.match(siteHtml, /alfinete-guia/);
  assert.match(siteHtml, /Singer Heavy Duty HD6805/);
  assert.match(siteHtml, /Zigue-Zague 3 Pontinhos/);
  assert.match(siteHtml, /macetesAlfinete/);
  const scriptsSite = [...siteHtml.matchAll(/<script(?:[^>]*)>([\s\S]*?)<\/script>/g)]
    .filter(m => !/id="programa"/.test(m[0]))
    .map(m => m[1])
    .join('\n');
  assert.ok(scriptsSite.includes('desenharZoomPonto'));
  assert.doesNotThrow(() => new Function(scriptsSite), 'Script do site/index.html deve compilar sem erros de sintaxe');
  const programaMatch = siteHtml.match(/<script id="programa" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(programaMatch, 'Programa JSON embutido em site/index.html');
  const programaSiteJson = programaMatch[1];
  const videosIni = listarVideosDoNivel('iniciante');
  for (const textoPublico of [JSON.stringify(roteiroIni), kitCorpo, programaSiteJson, JSON.stringify(videosIni)]) {
    assert.doesNotMatch(textoPublico, /Costura Francesa/i);
    assert.doesNotMatch(textoPublico, /Hong Kong/i);
    assert.doesNotMatch(textoPublico, /Cós Embutido/i);
    assert.doesNotMatch(textoPublico, /106,5|81,5|108,5/);
  }
  const idxRecon = kitMd.indexOf('## 1. Briefing — Passo 1: Reconferência');
  const idxPreWash = kitMd.indexOf('## 2. Briefing — Passo 2: Pré-Lavagem Obrigatória');
  const idxAnalise = kitMd.indexOf('Análise preditiva de encolhimento');
  const idxAuditoria = kitMd.indexOf('## 3. Briefing — Passo 3: Auditoria Matemática');
  assert.ok(idxRecon >= 0 && idxPreWash > idxRecon && idxAnalise > idxPreWash && idxAuditoria > idxAnalise,
    'Briefing deve ordenar Reconferência -> Pré-Lavagem -> Análise Preditiva -> Auditoria');
  assert.match(kitMd, /briefing\/01-onde-medir-em-pe\.png/);
  assert.match(kitMd, /briefing\/02-onde-medir-gancho-sentada\.png/);
  assert.doesNotMatch(kitMd, /TUTORIAL-CLO6\.md|CLO Standalone 6\.0|se estiver sem máquina/i);

  assert.doesNotMatch(siteHtml, /id="lvl-alta_costura"/);
  assert.match(siteHtml, /Briefing &amp; Preditiva/);
  assert.match(siteHtml, /montarAbaBriefing/);
  assert.doesNotMatch(siteHtml, /CLO 3D \(Avatar \+ Costuras\)/);
  assert.match(siteHtml, /mapa-costuras-clo|Costuras no CLO 6|CLO 3D/i);
  assert.match(siteHtml, /molde-short-clo-simulacao\.dxf/);
  const scriptHtmlMatch = siteHtml.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(scriptHtmlMatch, 'Script JS presente no site/index.html');
  assert.doesNotThrow(() => new Function(scriptHtmlMatch[1]), 'JS do site/index.html deve compilar sem erros de sintaxe');

  // Verifica PNGs reais de reconferência das medidas
  for (const imgPath of [value.briefingPngs.emPe, value.briefingPngs.ganchoSentada]) {
    const imgBuf = await readFile(imgPath);
    assert.equal(imgBuf[0], 0x89);
    assert.equal(imgBuf.toString('ascii', 1, 4), 'PNG');
    assert.ok(imgBuf.length > 10000, 'PNG de medição deve ter tamanho real (> 10 KB)');
  }

  // Plano de corte econômico 06-plano-de-corte-short.svg
  const planoCorteTxt = await readFile(value.planoDeCorteSvg, 'utf8');
  assert.match(planoCorteTxt, /OURELA ESQUERDA/);
  assert.match(planoCorteTxt, /OURELA DIREITA/);

  // Verifica pacote CLO completo
  const objTxt = await readFile(value.clo.avatarObj, 'utf8');
  assert.match(objTxt, /^o Avatar_Tronco_Pescoco/m);
  assert.match(objTxt, /^v /m);
  assert.match(objTxt, /^vn /m);
  assert.match(objTxt, /^f \d+\/\/\d+/m);
  // Verifica que os braços têm normais apontando para fora do eixo radial (nunca invertidas)
  const secaoBracoEsq = objTxt.split(/^o Avatar_Braco_Esq$/m)[1].split(/^o /m)[0];
  const vsBraco = [...secaoBracoEsq.matchAll(/^v ([^ ]+) ([^ ]+) ([^ ]+)$/gm)].map(m => m.slice(1).map(Number));
  const vnsBraco = [...secaoBracoEsq.matchAll(/^vn ([^ ]+) ([^ ]+) ([^ ]+)$/gm)].map(m => m.slice(1).map(Number));
  const anelIni = 10 * 24;
  const ringVs = vsBraco.slice(anelIni, anelIni + 24);
  const centro = [0, 1, 2].map(k => ringVs.reduce((s, p) => s + p[k], 0) / 24);
  const dotOut = ringVs.reduce((s, p, idx) => {
    const vn = vnsBraco[anelIni + idx];
    return s + (p[0] - centro[0]) * vn[0] + (p[1] - centro[1]) * vn[1] + (p[2] - centro[2]) * vn[2];
  }, 0) / 24;
  assert.ok(dotOut > 5, `Normais dos braços devem apontar para fora (dot=${dotOut})`);
  const confJson = JSON.parse(await readFile(value.clo.avatarConferenciaJson, 'utf8'));
  assert.equal(confJson.unidadeObj, 'mm');
  const dxf = await readFile(value.clo.dxfAama, 'utf8');
  assert.match(dxf, /FRENTE_DIR/);
  assert.match(dxf, /TIRA_COS/);
  const insertsAama = [...dxf.matchAll(/\n0\nINSERT\n8\n1\n2\n([^\n]+)/g)].map(m => m[1]);
  assert.deepEqual(insertsAama.slice(0, 5), ['FRENTE_DIR', 'FRENTE_ESQ', 'COSTAS_ESQ', 'COSTAS_DIR', 'TIRA_COS']);
  const dxfSim = await readFile(value.clo.dxfSimulacao, 'utf8');
  assert.match(dxfSim, /FRENTE_DIR/);
  assert.match(dxfSim, /TIRA_COS_LIQUIDO_/);
  const insertsSim = [...dxfSim.matchAll(/\n0\nINSERT\n8\n1\n2\n([^\n]+)/g)].map(m => m[1]);
  assert.deepEqual(insertsSim, ['FRENTE_DIR', 'FRENTE_ESQ', 'COSTAS_ESQ', 'COSTAS_DIR', 'TIRA_COS']);
  const blocoTira = dxfSim.split(/\n2\nTIRA_COS\n/)[1].split(/\n0\nENDBLK/)[0];
  const piquesTira = [...blocoTira.matchAll(/\n0\nLINE\n8\n4\n/g)];
  assert.equal(piquesTira.length, 3, 'TIRA_COS líquida deve ter 3 piques nos 4 quadrantes da cintura');
  assert.ok(dxfSim.length < dxf.length, 'DXF líquido de simulação omite camada extra de margem de corte');
  const costurasClo = JSON.parse(await readFile(value.clo.costurasJson, 'utf8'));
  assert.equal(costurasClo.pares.length, 8);
  assert.equal(costurasClo.dxfParaSimulacaoClo, 'molde-short-clo-simulacao.dxf');
  const mapaSvg = await readFile(value.clo.mapaCosturasSvg, 'utf8');
  assert.match(mapaSvg, /<svg/);
  const pyClo = await readFile(value.clo.scriptClo6, 'utf8');
  assert.match(pyClo, /avatar-corpo-mm\.obj/);
  assert.match(pyClo, /molde-short-clo-simulacao\.dxf/);
  assert.match(pyClo, /set_save_file_path/);
  assert.match(pyClo, /set_save_folder_path/);
  assert.match(pyClo, /set_garment_file_path/);
  assert.match(pyClo, /set_avatar_file_path/);
  assert.match(pyClo, /set_recive_function/);
  assert.match(pyClo, /mdsa\.process\(\)/);
  assert.match(pyClo, /^[ -~\r\n\t]*$/, 'simular_no_clo6.py deve ser ASCII puro');
  assert.doesNotMatch(pyClo, /\.gerando-/);
  const tutClo = await readFile(value.clo.tutorialClo, 'utf8');
  assert.match(tutClo, /Load as Avatar/);
  assert.match(tutClo, /molde-short-clo-simulacao\.dxf/);

  // Re-exportação via exportarCloShort continua funcionando
  const cloRe = await exportarCloShort(raiz, 'prova');
  assert.ok(cloRe.avatarObj.endsWith('avatar-corpo-mm.obj'));
  assert.ok(cloRe.dxfSimulacao.endsWith('molde-short-clo-simulacao.dxf'));
  assert.deepEqual(await readdir(path.dirname(value.pasta)), ['v-prova']);
});

test('short inclui fontes técnicas verificadas dos livros locais', () => {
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
  assert.ok(modelo.fontesTecnicas.some(f => f.autor.includes('Palmer')));
  assert.ok(modelo.fontesTecnicas.some(f => f.autor.includes('Veblen')));
  assert.ok(modelo.fontesTecnicas.some(f => f.autor.includes('Aldrich')));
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
  assert.ok(av.auditoria.truingGancho.anguloBicoFrenteGraus >= 45 && av.auditoria.truingGancho.anguloBicoFrenteGraus <= 135);
  assert.ok(av.auditoria.truingGancho.anguloBicoCostasGraus >= 45 && av.auditoria.truingGancho.anguloBicoCostasGraus <= 135);
  const planoAv = planoDeCorteShortSvg(av, 'avancado-teste');
  assert.match(planoAv, /ZONA DE VIÉS A 45°/);
});

test('Briefing Preditivo calcula encolhimento em cm antes da pré-lavagem e libera após preLavado', () => {
  const naoLavado = modelarShort({ ...exemplo, tecido: 'Viscose plana' });
  assert.equal(naoLavado.briefingPreditivo.preLavagem.statusPreditivo, 'PRE_LAVAR_ANTES_DE_CORTAR');
  assert.ok(naoLavado.briefingPreditivo.preLavagem.impactoSemPreLavar.perdaComprimentoLateralCm[0] > 0);
  assert.ok(naoLavado.briefingPreditivo.preLavagem.impactoSemPreLavar.perdaComprimentoLateralCm[1] >
    naoLavado.briefingPreditivo.preLavagem.impactoSemPreLavar.perdaComprimentoLateralCm[0]);
  assert.equal(naoLavado.briefingPreditivo.preditivaMatematica.costurasConformes, true);
  assert.ok(naoLavado.briefingPreditivo.preditivaMatematica.desvioMaximoCosturasMm <= 0.1);

  const preLavado = modelarShort({ ...exemplo, tecido: 'Viscose plana', preLavado: true });
  assert.equal(preLavado.briefingPreditivo.preLavagem.statusPreditivo, 'LIBERADO');
});
