import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { inflateSync } from 'node:zlib';
import { listarVideosDoNivel } from '../src/catalogo-videos.mjs';
import { paginaDeBancadaShort, roteiroShortBancada } from '../src/guia-bancada-short.mjs';
import { diagnosticarProvaShort, gerarShort, registrarProvaShort, revisarShort } from '../src/prova-short.mjs';
import { roteiroShort } from '../src/roteiro-short-3d.mjs';
import { modelarShort } from '../src/short.mjs';
import { planoDeCorteShortSvg } from '../src/svg-short.mjs';
import { identificarPerfilTecido } from '../src/tecidos.mjs';

const exemplo = JSON.parse(await readFile(new URL('../exemplos/short.json', import.meta.url), 'utf8'));

test('Guia do cós ensina a prender e costurar o tecido antes de introduzir o elástico', () => {
  const variantes = [
    ['cos_aplicado_reto', 'iniciante', ['cos-anel', 'cos-dobra', 'cos-encaixar', 'cos-alfinetar', 'cos-vao', 'cos-pregar', 'cos-virar']],
    ['cos_integrado', 'intermediario', ['cos-dobra', 'cos-vao', 'cos-costurar-canal']],
    ['cos_embutido_vala', 'avancado', ['cos-anel', 'cos-dobra', 'cos-encaixar', 'cos-alfinetar', 'cos-pregar', 'cos-cobrir', 'cos-costurar-canal']],
  ];
  for (const [construcaoCos, nivel, passos] of variantes) {
    const modelo = modelarShort({ ...exemplo, construcaoCos, nivel, demo: true });
    const html = paginaDeBancadaShort({ id: 'guia-cos', modelo });
    const marcadores = ['cos', ...passos, 'elastico-passar', 'elastico-provar', 'elastico-fechar', 'cos-fechar-vao'];
    let anterior = -1;
    for (const passo of marcadores) {
      const atual = html.indexOf(`id="etapa-${passo}"`);
      assert.ok(atual > anterior, `${construcaoCos}: lugar da etapa ${passo}`);
      const painel = html.slice(atual, html.indexOf('</article>', atual));
      assert.match(painel, /<svg[^>]*role="img"/);
      anterior = atual;
    }
    if (construcaoCos === 'cos_aplicado_reto') {
      const encaixe = html.slice(html.indexOf('id="etapa-cos-encaixar"'), html.indexOf('id="etapa-cos-alfinetar"'));
      assert.match(encaixe, /Direito da tira/);
      assert.match(encaixe, /Shorts inteiro pelo direito/);
      assert.match(encaixe, /3 bordas juntas/);
      assert.match(encaixe, /A agulha passa nas três camadas/);
      assert.doesNotMatch(encaixe, /Passe o elástico/);
    }
    if (construcaoCos === 'cos_integrado') assert.doesNotMatch(html, /id="etapa-cos-anel"/);
  }
});

test('A virada da francesa reúne três quadros com o mesmo enquadramento', () => {
  const modelo = modelarShort({ ...exemplo, nivel: 'intermediario' });
  const virar = roteiroShortBancada(modelo).find(etapa => etapa.id === 'francesa-virar');
  const paineis = [...virar.quadro.matchAll(/<svg class="quadro-ilustrado" viewBox="([^"]+)"/g)];
  assert.equal(paineis.length, 3);
  assert.equal(new Set(paineis.map(([, vista]) => vista)).size, 1);
  assert.match(virar.quadro, /Primeira passada[\s\S]*Aparar[\s\S]*Virar e fechar/);
  assert.match(virar.quadro, /3 mm dos pontos/);
  assert.match(virar.quadro, /1 cm da dobra/);
});

test('O guia limita o MP4 à montagem da variante e à operação que ele demonstra', async () => {
  const medidas = { ...exemplo, demo: true, nivel: 'intermediario', construcaoCos: 'cos_aplicado_reto', sequenciaMontagem: 'tubos_primeiro' };
  const gerarHtml = overrides => paginaDeBancadaShort({ id: 'midia', modelo: modelarShort({ ...medidas, ...overrides }) });
  const artigos = [...gerarHtml({}).matchAll(/<article class="etapa[^"]*" id="etapa-([\w-]+)"[\s\S]*?<\/article>/g)];
  const semVideo = ['francesa-conferir', 'francesa-aparar', 'barras', 'barra-costurar'];
  assert.ok(artigos.some(([, id]) => id === 'cos-encaixar'));
  for (const [passo, id] of artigos) {
    const fontes = [...passo.matchAll(/<source src="\.\/videos\/([\w-]+)\.mp4" type="video\/mp4">/g)];
    assert.deepEqual(fontes.map(([, nome]) => nome), semVideo.includes(id) ? [] : [id], id);
    if (!fontes.length) continue;
    assert.doesNotMatch(passo, /\bautoplay\b/);
    const video = await readFile(new URL(`../assets/videos/short-francesa/${id}.mp4`, import.meta.url));
    assert.equal(video.toString('ascii', 4, 8), 'ftyp');
    assert.ok(video.indexOf('moov') > 0 && video.indexOf('moov') < video.indexOf('mdat'), id);
  }
  for (const outraVariante of [
    { construcaoCos: 'cos_integrado' },
    { construcaoCos: 'cos_embutido_vala', nivel: 'avancado' },
    { sequenciaMontagem: 'ganchos_primeiro' },
    { nivel: 'iniciante' },
  ]) {
    const [guiaDaPeca, atelie] = gerarHtml(outraVariante).split('<section id="estudo-atelie">');
    assert.ok(atelie);
    assert.doesNotMatch(guiaDaPeca, /<video|youtube\.com\/watch/);
    assert.match(atelie, /youtube\.com\/watch\?v=Hi2FF6B9o30/);
  }
});

test('A prova do shorts simples precede o aparo e a francesa distingue a conferência localizada', () => {
  for (const sequenciaMontagem of ['tubos_primeiro', 'ganchos_primeiro']) {
    const dados = { ...exemplo, construcaoCos: 'cos_aplicado_reto', sequenciaMontagem };
    const simples = modelarShort({ ...dados, nivel: 'iniciante' });
    const etapasSimples = roteiroShortBancada(simples);
    const idsSimples = etapasSimples.map(etapa => etapa.id);
    assert.ok(idsSimples.indexOf('laterais') < idsSimples.indexOf('prova'));
    assert.ok(idsSimples.indexOf('prova') < idsSimples.indexOf('acabamento'));
    const prova = etapasSimples.find(etapa => etapa.id === 'prova');
    assert.match(prova.titulo, /antes de aparar as reservas/);
    assert.match(prova.acao, /Caminhe, sente/);
    assert.match(prova.confira, /mantenha os pontos/);
    assert.doesNotMatch(JSON.stringify(prova), /alinhav/i);
    assert.ok(simples.operationGraph.findIndex(op => op.requerCheckpointProvaG7) <
      simples.operationGraph.findIndex(op => op.estagio === 'estagio_3_acabamento_definitivo'));
    assert.ok(simples.operationGraph.filter(op => op.estagio === 'estagio_2_prova_reversivel')
      .every(op => !op.irreversivel));
    const etapaGancho = etapasSimples.find(etapa => etapa.id === 'gancho-alfinetar');
    if (etapaGancho) assert.match(etapaGancho.confira, /Se esse único encontro deslizar, alinhave só ali/);

    const francesa = modelarShort({ ...dados, nivel: 'intermediario' });
    const etapasFrancesa = roteiroShortBancada(francesa);
    const ids = etapasFrancesa.map(etapa => etapa.id);
    const conferir = id => etapasFrancesa.find(etapa => etapa.id === id);
    assert.ok(ids.indexOf('francesa-conferir') < ids.indexOf('francesa-aparar'));
    assert.ok(ids.indexOf('francesa-aparar') < ids.indexOf('francesa-fechar'));
    assert.ok(ids.indexOf('francesa-fechar') < ids.indexOf('prova'));
    assert.match(conferir('francesa-conferir').aviso, /consome reserva antes da prova no corpo/);
    assert.match(conferir('francesa-conferir').acao, /prenda só esse trecho/);
    assert.match(conferir('prova').titulo, /francesa já fechada/);
    const aparo = francesa.operationGraph.find(op => op.conferenciaLocalAntesDoAparo);
    assert.ok(aparo.irreversivel);
    assert.ok(aparo.acao.startsWith(aparo.conferenciaLocalAntesDoAparo));
  }
});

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

test('Nível padrão é intermediario (francesa) c/ reservas obrigatórias de iniciante e Modo Corpo modela sem pijama', () => {
  const padrao = modelarShort(exemplo);
  assert.equal(padrao.medidas.nivel, 'intermediario');
  assert.equal(padrao.medidas.experiencia, 'iniciante');
  assert.equal(padrao.medidas.margemTecnicaLateralCm, 1.5);
  assert.equal(padrao.medidas.reservaLateralCm, 1);
  assert.equal(padrao.medidas.margemLateralCm, 2.5);
  assert.equal(padrao.medidas.reservaComprimentoTiraCosCm, 7);
  assert.equal(padrao.qualidade.gatesTecnicosOk, true);

  const simples = modelarShort({ ...exemplo, acabamentoInterno: 'padrao' });
  assert.equal(simples.medidas.nivel, 'iniciante');
  assert.equal(simples.medidas.margemTecnicaLateralCm, 1);
  assert.equal(simples.medidas.margemLateralCm, 2);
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

  const v1 = await gerarShort(raiz, {
    id: 'base-v1',
    medidas: {
      ...exemplo,
      comprimentoLateralDesejadoCm: 35,
      acrescimoLateralCm: 0,
      demo: true,
    },
  });
  assert.equal(v1.nivel, 'intermediario');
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
  assert.equal(v2.medidas.entrepernaCm, Math.round((v1.medidas.entrepernaCm + 2) * 10) / 10);
  assert.equal(v2.medidas.alturaNoPapelAteGanchoCm, v1.medidas.alturaNoPapelAteGanchoCm);
  assert.equal(v2.medidas.cosUtilCm, v1.medidas.cosUtilCm);
  assert.equal(v2.medidas.aberturaAntesDoElasticoCm, v1.medidas.aberturaAntesDoElasticoCm);
  assert.equal(v2.medidas.comprimentoTiraCosCm, v1.medidas.comprimentoTiraCosCm);

  // Troca de nível via revisarShort para iniciante (costura simples) mantendo reservas de iniciante
  const vSimples = await revisarShort(raiz, {
    anterior: 'base-v1',
    nova: 'rev-iniciante',
    ajustes: { nivel: 'iniciante' },
    preservarCos: true,
    pedido: 'Gerar versão com costura simples e chuleado mantendo reservas',
  });
  assert.equal(vSimples.medidas.nivel, 'iniciante');
  assert.equal(vSimples.medidas.margemTecnicaLateralCm, 1);
  assert.equal(vSimples.medidas.reservaLateralCm, 1);
  assert.equal(vSimples.medidas.margemLateralCm, 2);
  assert.equal(vSimples.medidas.margemGanchoCm, 1);

  // Nível avancado inclui +3 mm na tira do cós embutido + reserva de 7 cm e gera 2 tiras de viés a 45° no SVG
  const vAv = await gerarShort(raiz, {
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

  const resultados = await Promise.allSettled([
    gerarShort(raiz, { id: 'prova' }),
    gerarShort(raiz, { id: 'PROVA' }),
  ]);
  const feitos = resultados.filter(r => r.status === 'fulfilled');
  assert.equal(feitos.length, 1, resultados.filter(r => r.status === 'rejected').map(r => r.reason.message).join('\n'));
  const { value } = feitos[0];

  assert.equal(value.nivel, 'intermediario');
  assert.equal(value.clo, null);
  assert.equal(value.paginaCalibracao, 1);
  assert.equal(value.totalPaginasGuia, 8);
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
  assert.match(textoMolde, /Francesa: confira a união antes de aparar/);
  assert.match(textoMolde, /A francesa consome reserva antes da prova no corpo/);
  assert.doesNotMatch(textoMolde, /aparar reserva só após provar/);
  assert.match(textoMolde, /Onde cortar e onde costurar/);
  assert.match(textoMolde, /2,5 cm da borda/);
  assert.match(textoMolde, /TIRA DO CÓS/);
  assert.match(textoMolde, /T1\.1/);
  assert.match(textoMolde, /APARAR BORDA TRACEJADA E COLAR EM/);
  assert.match(textoMolde, /COLAR .* AQUI \(faixa 5 mm\)/);
  assert.match(textoMolde, /PIQUE 1 · Lateral/);
  assert.match(textoMolde, /PIQUE 2 · Centro Frente/);
  assert.match(textoMolde, /PIQUE 3 · Lateral/);
  assert.doesNotMatch(textoMolde, /!'/);

  const kitMd = await readFile(value.kitDeProva, 'utf8');
  const siteHtml = await readFile(value.siteHtml, 'utf8');
  assert.match(siteHtml, /prancha-pecas/);
  assert.match(siteHtml, /como-costurar/);
  assert.match(siteHtml.split('<section id="estudo-atelie"')[0], /Costura Francesa/i);
  assert.match(siteHtml, /Singer HD6805C/);
  assert.match(siteHtml, /Imprimir molde A4/);
  assert.match(siteHtml, /G0_EVIDENCIA_TECNICA/);
  assert.doesNotMatch(siteHtml, /abrir o CLO/i);

  // Isolamento estrito quando o usuário escolhe explicitamente nivel: 'iniciante' (costura simples)
  const simplesOut = await gerarShort(raiz, { id: 'simples-v1', medidas: { ...exemplo, nivel: 'iniciante' } });
  const textoMoldeIni = extrairTextoPdf(await readFile(simplesOut.moldeA4));
  assert.match(textoMoldeIni, /Costure em ponto reto na linha nominal/);
  assert.match(textoMoldeIni, /Prove em pé, andando e sentada/);
  assert.doesNotMatch(textoMoldeIni, /Costura Francesa|Hong Kong|Cós Embutido/);
  const modeloIni = modelarShort({ ...exemplo, nivel: 'iniciante' });
  const roteiroIni = roteiroShort(modeloIni);
  const etapasIni = roteiroIni.flatMap(c => c.etapas);
  const animacoesIni = etapasIni.filter(et => et.midia === 'animacao');
  assert.ok(animacoesIni.length <= 3, 'Animações devem ficar restritas às manobras espaciais');
  const kitCorpoIni = (await readFile(simplesOut.kitDeProva, 'utf8')).split('## 6. Referências')[0];
  const siteHtmlIni = await readFile(simplesOut.siteHtml, 'utf8');
  const [guiaDaPecaIni, biblioteca] = siteHtmlIni.split('<section id="estudo-atelie"');
  assert.match(biblioteca, /Costura Francesa/i, 'A biblioteca transversal continua disponível.');
  const videosIni = listarVideosDoNivel('iniciante');
  for (const textoPublico of [JSON.stringify(roteiroIni), kitCorpoIni, guiaDaPecaIni, JSON.stringify(videosIni)]) {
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
  assert.deepEqual((await readdir(path.dirname(value.pasta))).sort(), ['v-prova', 'v-simples-v1']);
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
