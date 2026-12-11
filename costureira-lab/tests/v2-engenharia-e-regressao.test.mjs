import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { modelarBlusinha } from '../src/blusinha.mjs';
import { modelarKimono } from '../src/kimono.mjs';
import { planejarPesquisaConstrucao } from '../src/v2/garments/family-research.mjs';
import { aplicarFichaFisicaAoRegistro, portoesTecnicosPendentes } from '../src/v2/quality/evidence.mjs';
import { carregar } from '../src/laboratorio.mjs';
import { modelarShort as modelarShortV1Historico } from '../src/legacy/short-v1-historico.mjs';
import { QUANDO_ALINHAVAR } from '../src/maquina.mjs';
import { modelar as modelarVestido } from '../src/modelo.mjs';
import { modelarShort as modelarShortV2 } from '../src/short.mjs';
import { construirProgramaSiteShort, escreverSitePeca } from '../src/site-peca.mjs';
import { auditarShortIndependente } from '../src/v2/audit/independent-auditor.mjs';
import { avaliarPortoesPecaGenerico, validarConformidadeAdaptadorV2 } from '../src/v2/garments/base-adapter.mjs';
import { benchmarkFormasReaisBlusinhaSvg } from '../src/v2/garments/blusinha/benchmark-svg.mjs';
import { guiaDeLinhasDoMolde } from '../src/v2/pedagogy/linhas-molde.mjs';
import { auditarInicianteVirtual } from '../src/v2/pedagogy/virtual-beginner.mjs';
import { calcularOrcamentoToleranciaCircunferencia } from '../src/v2/tolerance/reserve-engine.mjs';
import { CATALOGO_VIDEOS } from '../src/catalogo-videos.mjs';
import { diagnosticarProvaUnificado } from '../src/v2/pedagogy/diagnostico-diferencial.mjs';
import { construirPlanoValidacaoProgressiva } from '../src/v2/pedagogy/validacao-progressiva.mjs';

const fixtureCaso001 = JSON.parse(
  await readFile(new URL('./fixtures/caso-001-short-falha-v1-sintetico.json', import.meta.url), 'utf8'),
);

test('Regressão Caso Histórico 001: auditor independente REPROVA o motor v1 sobre fixture sintética', () => {
  const saidaV1 = modelarShortV1Historico(fixtureCaso001.entradas);
  const audV1 = auditarShortIndependente({
    pecas: saidaV1.pecas,
    entradas: saidaV1.entradas,
    medidas: saidaV1.medidas,
    construcaoCos: 'cos_aplicado_reto',
    experiencia: 'iniciante',
  });

  assert.equal(audV1.aprovadoTecnicamente, false, 'v1 deve ser reprovada pelo auditor independente');
  const codigos = new Set(audV1.achados.map(a => a.codigo));
  assert.ok(codigos.has('CINTURA_FRENTE_DEFORMADA'), 'v1 subiu a cintura da frente indevidamente');
  assert.ok(codigos.has('CINTURA_COSTAS_RAMPADA_EXTREMA'), 'v1 rampou a cintura das costas');
  assert.ok(codigos.has('CINTURA_INCOMPATIVEL_COS_RETO'), 'v1 gerou inclinação incompatível com cós reto');
  assert.ok(codigos.has('GANCHO_VERTICAL_CURTO_AO_SENTAR'), 'v1 deixou gancho vertical menor que sentada');
  assert.ok(codigos.has('SAIDA_GANCHO_FRENTE_FORA_ENVELOPE'), 'v1 deixou saída do gancho frente estreita demais');
  assert.ok(codigos.has('SAIDA_GANCHO_COSTAS_FORA_ENVELOPE'), 'v1 deixou saída do gancho costas estreita demais');
  assert.ok(codigos.has('RESERVA_LATERAL_INICIANTE_INSUFICIENTE'), 'v1 não previu reserva lateral para iniciante');
  assert.ok(codigos.has('RESERVA_TIRA_COS_INSUFICIENTE'), 'v1 cortou tira do cós sem reserva');
});

test('Motor v2 APROVA G0–G5 (com G6/G7 pendentes) na mesma fixture para cos_aplicado_reto e cos_integrado', () => {
  for (const construcaoCos of ['cos_aplicado_reto', 'cos_integrado']) {
    const v2 = modelarShortV2({ ...fixtureCaso001.entradas, construcaoCos });
    assert.equal(v2.qualidade.gatesTecnicosOk, true, `${construcaoCos} deve passar em G0–G5`);
    const gMap = Object.fromEntries(v2.qualidade.gates.map(g => [g.id, g.status]));
    assert.equal(gMap.G0_EVIDENCIA_TECNICA, 'PASS');
    assert.equal(gMap.G1_ENTRADAS_VALIDAS, 'PASS');
    assert.equal(gMap.G2_GEOMETRIA_CONFERIDA, 'PASS');
    assert.equal(gMap.G3_ANATOMIA_REVISADA, 'PASS');
    assert.equal(gMap.G4_CONFECCAO_REVISADA, 'PASS');
    assert.equal(gMap.G5_DIDATICA_REVISADA, 'PASS');
    assert.equal(gMap.G6_PROVA_FISICA_PENDENTE, 'PENDENTE');
    assert.equal(gMap.G7_PROVA_FISICA_APROVADA, 'PENDENTE');
    assert.equal(v2.auditoria.independente.aprovadoTecnicamente, true);
    assert.ok(v2.auditoria.independente.dimensoesGlobaisObservadasMm.folgaVerticalSentarMm >= 18);
    assert.ok(v2.benchmarkFreeSewing.resumoComparativo.titanSaidaGanchoFrenteMm > 50);
    assert.ok(v2.benchmarkFreeSewing.resumoComparativo.titanSaidaGanchoCostasMm > 90);
    assert.ok(v2.conflitosEntrada.length >= 1, 'Conflito com referência de pijama/gancho curto deve ser sinalizado com transparência');
  }
});

test('Fail-closed: modoReferencia estrito bloqueia quando referência é incompatível com tecido plano', () => {
  assert.throws(
    () => modelarShortV2({
      ...fixtureCaso001.entradas,
      tipoTecidoReferencia: 'malha',
      modoReferencia: 'estrito',
    }),
    /incompatível com tecido plano/,
  );
});

test('Testes metamórficos (Norma §19): barra preserva gancho/cintura; reserva preserva linha nominal', () => {
  const base = modelarShortV2({ ...fixtureCaso001.entradas, acrescimoLateralCm: 0 });
  const maisCurto = modelarShortV2({ ...fixtureCaso001.entradas, acrescimoLateralCm: -3 });

  // 1. Barra alterada -> cintura, quadril e gancho preservados com 0,000 mm de diferença
  assert.deepEqual(maisCurto.pecas[0].bordas.cintura, base.pecas[0].bordas.cintura);
  assert.deepEqual(maisCurto.pecas[1].bordas.cintura, base.pecas[1].bordas.cintura);
  assert.deepEqual(maisCurto.pecas[0].bordas.gancho, base.pecas[0].bordas.gancho);
  assert.deepEqual(maisCurto.pecas[1].bordas.gancho, base.pecas[1].bordas.gancho);
  assert.equal(maisCurto.medidas.alturaNoPapelAteGanchoCm, base.medidas.alturaNoPapelAteGanchoCm);
  assert.equal(Math.round((base.medidas.lateralProntaCm - maisCurto.medidas.lateralProntaCm) * 10) / 10, 3);

  // 2. Variar reserva (iniciante vs experiente sem reserva lateral) muda corte, mas mantém linha nominal idêntica
  const semReserva = modelarShortV2({
    ...fixtureCaso001.entradas,
    acrescimoLateralCm: 0,
    experiencia: 'experiente',
    desativarReservaLateral: true,
  });
  assert.deepEqual(semReserva.pecas[0].linha, base.pecas[0].linha);
  assert.deepEqual(semReserva.pecas[1].linha, base.pecas[1].linha);
  assert.equal(semReserva.medidas.aberturaAntesDoElasticoCm, base.medidas.aberturaAntesDoElasticoCm);
  assert.notDeepEqual(semReserva.pecas[0].corte, base.pecas[0].corte);
  assert.ok(base.medidas.comprimentoTiraCosCm > semReserva.medidas.comprimentoTiraCosCm);

  // 3. Trocar cos_aplicado_reto <-> cos_integrado elimina tira separada
  const integrado = modelarShortV2({ ...fixtureCaso001.entradas, construcaoCos: 'cos_integrado' });
  assert.equal(integrado.separacaoMedidas.corteCm.tiraCos.quantidade, 0);
  assert.equal(integrado.medidas.comprimentoTiraCosCm, 0);
});

test('Orçamento de tolerâncias acumuladas e auditoria adversarial do iniciante virtual', () => {
  const ok = calcularOrcamentoToleranciaCircunferencia({
    numUnioes: 4,
    erroAgulhaPorBordaMm: 2.5,
    alongamentoTecidoPct: 1.2,
    perimetroNominalMm: 1095,
    reservaDisponivelMm: 70,
  });
  assert.equal(ok.conforme, true);

  const falho = calcularOrcamentoToleranciaCircunferencia({
    numUnioes: 4,
    erroAgulhaPorBordaMm: 2.5,
    alongamentoTecidoPct: 1.2,
    perimetroNominalMm: 1095,
    reservaDisponivelMm: 0,
  });
  assert.equal(falho.conforme, false);

  // Teste adversarial: manual adulterado que manda fazer Costura Francesa antes da prova física é bloqueado!
  const modelo = modelarShortV2(fixtureCaso001.entradas);
  const opsAdulteradas = structuredClone(modelo.operationGraph);
  opsAdulteradas[2].irreversivel = true;
  opsAdulteradas[2].acao = 'Fazer Costura Francesa e aparar reserva antes de provar no corpo.';
  const audAdulterada = auditarInicianteVirtual({
    operationGraph: opsAdulteradas,
    construcaoCos: 'cos_aplicado_reto',
    experiencia: 'iniciante',
  });
  assert.equal(audAdulterada.aprovado, false);
  assert.ok(audAdulterada.bloqueiosPrecedencia.length >= 1);
});

test('Guia Transversal de Alinhavo (QUANDO_ALINHAVAR) cobre Máquina 4,0 mm e Mão sem termos proibidos no modo iniciante', () => {
  assert.equal(QUANDO_ALINHAVAR.modos.maquina.id, 'maquina');
  assert.match(QUANDO_ALINHAVAR.modos.maquina.regulagem, /4,0 mm/);
  assert.match(QUANDO_ALINHAVAR.modos.maquina.regulagem, /SEM retrocesso/i);
  assert.equal(QUANDO_ALINHAVAR.modos.mao.id, 'mao');
  assert.ok(QUANDO_ALINHAVAR.ocasioes.length >= 6);
  const texto = JSON.stringify(QUANDO_ALINHAVAR);
  assert.doesNotMatch(texto, /Costura Francesa|Hong Kong|Cós Embutido/i);
});

test('Generalização v2 (P5): Short, Blusinha e Vestido atendem contrato base-adapter e portões G0–G5 (M3)', async () => {
  const exemploBlusinha = JSON.parse(await readFile(new URL('../exemplos/blusinha.json', import.meta.url), 'utf8'));
  const exemploVestido = await carregar('demonstracao', '');

  const shortM = modelarShortV2(fixtureCaso001.entradas);
  const blusinhaM = modelarBlusinha(exemploBlusinha);
  const vestidoM = modelarVestido(exemploVestido);

  for (const [nome, mod] of [['short', shortM], ['blusinha', blusinhaM], ['vestido', vestidoM]]) {
    const conf = validarConformidadeAdaptadorV2(mod);
    assert.equal(conf.conforme, true, `${nome} falhou conformidade v2: ${conf.erros.join('; ')}`);
    assert.equal(mod.qualidade.gatesTecnicosOk, true, `${nome} deve passar G0–G5`);
    assert.equal(mod.qualidade.maturidade.nivel, 'M3', `${nome} deve estar em M3 antes da prova G7`);
  }

  // Benchmark FreeSewing Bella & Breanna na blusinha
  assert.ok(blusinhaM.benchmarkFreeSewing.resumoComparativo.bellaLarguraFrenteMm > 150);
  assert.ok(blusinhaM.benchmarkFreeSewing.resumoComparativo.breannaLarguraFrenteMm > 150);
  const svgBlus = benchmarkFormasReaisBlusinhaSvg(blusinhaM);
  assert.match(svgBlus, /FreeSewing Bella/);
  assert.match(svgBlus, /FreeSewing Breanna/);
});

test('Site HTML v2 do short renderiza Portões G0–G7, Reservas, Comparativo de Cós, Alinhavo e Benchmark sem CLO', async t => {
  const dir = await mkdtemp(path.join(tmpdir(), 'costureira-site-v2-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const shortM = modelarShortV2(fixtureCaso001.entradas);
  const programa = construirProgramaSiteShort({ id: 'site-v2-check', modelo: shortM, pacoteClo: null });
  const indexHtml = await escreverSitePeca(dir, programa);
  const html = await readFile(indexHtml, 'utf8');
  const scriptMatch = html.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new Function(scriptMatch[1]));
  assert.match(html, /G0_EVIDENCIA_TECNICA/);
  assert.match(html, /Alinhavo à Máquina/);
  assert.match(html, /07-benchmark-formas-reais\.svg/);
  assert.match(html, /comparativoConstrucaoCos/);
  assert.match(html, /svg-diagrama-reservas/);
  assert.match(html, /svg-diagrama-alinhavo/);
  assert.match(html, /svg-diagrama-sequencia-cos/);
  assert.match(html, /card-validacao-progressiva/);
  assert.doesNotMatch(html, /abrir o CLO/i);
});

test('Distância real da agulha na chapa, sequência Borboleta (ganchos_primeiro), tecido estreito e validação progressiva (Norma v1.0)', async () => {
  const shortM = modelarShortV2({
    ...fixtureCaso001.entradas,
    riscoTecido: 'alto_caro_unico',
    sequenciaMontagem: 'ganchos_primeiro',
    larguraUtilTecidoCm: 75,
  });

  // 1. Guia real da agulha na chapa (fixture tem nivel: iniciante -> 2,0 -> 1,0; sem nivel explícito adota francesa -> 2,5 -> 1,5)
  const gLat = shortM.guiaAgulhaPorRegiao.find(x => x.regiao === 'lateral');
  assert.equal(gLat.distanciaBordaNaProvaCm, 2);
  assert.equal(gLat.distanciaBordaPosAparoCm, 1);
  const { nivel: _ignorado, ...semNivel } = fixtureCaso001.entradas;
  const shortPadraoFrancesa = modelarShortV2(semNivel);
  assert.equal(shortPadraoFrancesa.guiaAgulhaPorRegiao.find(x => x.regiao === 'lateral').distanciaBordaNaProvaCm, 2.5);
  assert.equal(shortPadraoFrancesa.guiaAgulhaPorRegiao.find(x => x.regiao === 'lateral').distanciaBordaPosAparoCm, 1.5);

  // 2. Blusinha e Vestido também recebem guia real (padrão francesa 2,5 cm; iniciante 2,0 cm e 2,2 cm)
  const exBlusinha = JSON.parse(
    await readFile(new URL('../exemplos/blusinha.json', import.meta.url), 'utf8'),
  );
  const blusM = modelarBlusinha(exBlusinha);
  assert.equal(blusM.guiaAgulhaPorRegiao.find(x => /lateral/.test(x.regiao)).distanciaBordaNaProvaCm, 2.5);
  assert.equal(modelarBlusinha({ ...exBlusinha, nivel: 'iniciante' }).guiaAgulhaPorRegiao.find(x => /lateral/.test(x.regiao)).distanciaBordaNaProvaCm, 2);
  const exVestido = await carregar('demonstracao', '');
  const vestM = modelarVestido(exVestido);
  assert.equal(vestM.guiaAgulhaPorRegiao.find(x => x.regiao === 'lateral_vestido').distanciaBordaNaProvaCm, 2.5);
  assert.equal(modelarVestido({ ...exVestido, estilo: { ...exVestido.estilo, nivel: 'iniciante' } }).guiaAgulhaPorRegiao.find(x => x.regiao === 'lateral_vestido').distanciaBordaNaProvaCm, 2.2);

  // 3. Sequência ganchos_primeiro passa G0-G5 e auditarInicianteVirtual
  assert.equal(shortM.qualidade.gatesTecnicosOk, true);
  assert.equal(shortM.auditoriaDidatica.aprovado, true);
  assert.match(shortM.operationGraph[3].titulo, /Borboleta/i);

  // 4. Tecido estreito (90 cm) preserva reservas em 4 faixas com alerta explícito
  assert.ok(shortM.encaixeTecido.alertaTecidoEstreito);
  assert.match(shortM.encaixeTecido.disposicao, /Quatro faixas/);
  assert.equal(shortM.medidas.reservaLateralCm, 1);

  // 5. Validação progressiva (risco alto exige toile; checklist 5 itens; zero vazamento iniciante)
  assert.equal(shortM.planoValidacaoProgressiva.exigeToile, true);
  assert.equal(shortM.planoValidacaoProgressiva.checklistRetalho.length, 5);
  assert.equal(shortM.qualidade.truthReport.desconhecido.length >= 2, true);
  const planoIni = construirPlanoValidacaoProgressiva({
    categoria: 'short', tecidoNome: 'Viscose plana', riscoTecido: 'medio', experiencia: 'iniciante', nivel: 'iniciante',
  });
  assert.doesNotMatch(JSON.stringify(planoIni), /Costura Francesa|Hong Kong|Cós Embutido/i);

  // 6. Transparência de vídeos
  assert.ok(CATALOGO_VIDEOS.every(v => v.statusVerificacao === 'minutagem_registrada' || v.statusVerificacao === 'referencia_catalogada_nao_inspecionada_integralmente'));
});

test('Biblioteca de Diagnóstico Diferencial (Anexo A.6) cobre short, blusinha, vestido e kimono', () => {
  for (const [tipoPeca, relato] of [
    ['short', 'Repuxa na virilha ao sentar'],
    ['blusinha', 'Está abrindo vãos entre os botões do busto'],
    ['vestido', 'A cabeça passa apertada na gola e fenda'],
    ['kimono', 'A faixa frontal repuxa o decote e as pontas não batem'],
  ]) {
    const diag = diagnosticarProvaUnificado({ tipoPeca, relato });
    assert.ok(diag.diagnosticoDiferencial.length >= 1, `${tipoPeca} precisa retornar diagnóstico`);
    const d = diag.diagnosticoDiferencial[0];
    assert.ok(d.causasAlternativas.length >= 1);
    assert.ok(d.testeReversivelParaConfirmar.length > 10);
    assert.ok(d.contraindicacoes.length > 10);
  }
});

test('Guia das linhas usa a medida do molde e só mostra a linha de aparar quando há sobra', () => {
  const comSobra = guiaDeLinhasDoMolde({ distanciaTotalCorteMm: 25, margemTecnicaMm: 15 });
  assert.deepEqual(comSobra.instrucoes.map(passo => passo.linha), ['corte', 'costura', 'margemTecnica']);
  assert.match(comSobra.instrucoes[1].texto, /2,5 cm da borda cortada/);
  assert.match(comSobra.instrucoes[2].texto, /sobra é de 1 cm.*deixe 1,5 cm/);

  const semSobra = guiaDeLinhasDoMolde({ distanciaTotalCorteMm: 12, margemTecnicaMm: 12 });
  assert.deepEqual(semSobra.instrucoes.map(passo => passo.linha), ['corte', 'costura']);
  assert.match(semSobra.instrucoes[1].texto, /1,2 cm da borda cortada/);

  const semMedidas = guiaDeLinhasDoMolde();
  assert.equal(semMedidas.distanciaDaBorda, null);
  assert.doesNotMatch(semMedidas.instrucoes.map(passo => passo.texto).join(' '), /[0-9]+ cm/);
});

test('Pesquisa de novas famílias distingue bloco, construção e disponibilidade de motor', () => {
  const evase = planejarPesquisaConstrucao('saia', 'evase_com_pences');
  assert.equal(evase.variante.implementada, false);
  assert.equal(evase.variante.candidatosFreeSewing[0].url, 'https://freesewing.eu/designs/sarah/');
  assert.equal(evase.variante.candidatosFreeSewing[0].podeContarParaG0, false);
  assert.equal(planejarPesquisaConstrucao('saia', 'gode').variante.candidatosFreeSewing[0].nome, 'Sandy');
  assert.equal(planejarPesquisaConstrucao('saia', 'franzida_com_cos').variante.candidatosFreeSewing.length, 0);
  assert.equal(planejarPesquisaConstrucao('short', 'cos_integrado').variante.implementada, true);
  assert.equal(planejarPesquisaConstrucao('vestido', 'vestido_com_forro').variante, null);
  assert.deepEqual(planejarPesquisaConstrucao('__proto__').variantes, []);
  assert.equal(evase.portoes.length, 8);
});

test('Portões genéricos bloqueiam evidência ausente e fichas de prova incompatíveis', () => {
  const fonte = { categoria: 'saia-sintetica', construcao: 'teste', fontesG0: 'Fonte sintética', evidenciasG0: ['fonte-teste'] };
  const ficha = { aprovado: true, data: '2026-12-10', relato: 'Ensaio sintético para o teste de portões.' };
  const auditoriaIndependente = {
    auditor: 'fixture-auditor',
    aprovadoTecnicamente: true,
    dimensoesObservadasMm: { cintura: 780 },
    achados: [],
  };
  const auditoriaDidatica = auditarInicianteVirtual({
    operationGraph: [{
      id: 'op-prova', requerCheckpointProvaG7: true, facesContato: 'verificar', linhaCosturaNominal: 'verificar',
      eSeDerErrado: 'verificar', inspecao: 'verificar', maquinaConfig: 'verificar',
    }],
  });
  const completo = { ...fonte, auditoriaIndependente, auditoriaDidatica };
  const ausente = avaliarPortoesPecaGenerico({ categoria: fonte.categoria, construcao: fonte.construcao, provaFisicaRegistro: ficha });
  assert.deepEqual(ausente.gates.map(gate => gate.status), ['FAIL', 'PASS', 'FAIL', 'FAIL', 'FAIL', 'FAIL', 'FAIL', 'PENDENTE']);
  assert.equal(ausente.gatesTecnicosOk, false);
  assert.equal(ausente.maturidade.permiteCorteDefinitivo, false);
  assert.equal(ausente.truthReport.statusLiberacao, 'BLOQUEADO_FALHA_ENGENHARIA');

  const demonstração = avaliarPortoesPecaGenerico({ ...completo, demo: true, provaFisicaRegistro: ficha });
  assert.equal(demonstração.gates[7].status, 'PENDENTE');
  assert.equal(demonstração.maturidade.permiteCorteDefinitivo, false);
  const dataInvalida = avaliarPortoesPecaGenerico({ ...completo, provaFisicaRegistro: { ...ficha, data: '2026-02-31' } });
  assert.equal(dataInvalida.gates[7].status, 'PENDENTE');
  const prova = avaliarPortoesPecaGenerico({ ...completo, provaFisicaRegistro: ficha });
  assert.equal(prova.gates[7].status, 'PASS');
  assert.equal(prova.maturidade.permiteCorteDefinitivo, true);

  const qualidade = avaliarPortoesPecaGenerico(completo);
  aplicarFichaFisicaAoRegistro(qualidade, ficha, { demo: false });
  assert.equal(qualidade.gates[6].status, 'PASS');
  assert.equal(qualidade.gates[7].status, 'PASS');
  assert.deepEqual(qualidade.gates[7].evidencias, ['prova-2026-12-10']);
  assert.throws(() => aplicarFichaFisicaAoRegistro(ausente, ficha, { demo: false }), /G0–G5/);
});

test('Auditoria de contrato rejeita portões duplicados e evidência vazia', () => {
  const short = modelarShortV2(fixtureCaso001.entradas);
  assert.equal(validarConformidadeAdaptadorV2(short).conforme, true);
  const qualidade = { ...short.qualidade, gates: structuredClone(short.qualidade.gates) };
  qualidade.gates[0].evidencias = ['   '];
  assert.deepEqual(portoesTecnicosPendentes(qualidade.gates), ['G0_EVIDENCIA_TECNICA']);
  assert.equal(validarConformidadeAdaptadorV2({ ...short, qualidade }).conforme, false);
  qualidade.gates[0] = qualidade.gates[1];
  assert.equal(validarConformidadeAdaptadorV2({ ...short, qualidade }).conforme, false);
  assert.equal(validarConformidadeAdaptadorV2({ ...short, politicasReserva: {} }).conforme, false);
});

test('O campo legado de medidas de kimono não aprova prova física no traçado', () => {
  const modelo = modelarKimono({
    bustoCm: 94, quadrilCm: 102, tecido: 'tricoline de algodão',
    provaFisicaRegistro: { aprovado: true, data: '2026-12-10', relato: 'Relato ainda sem vínculo com a versão.' },
  });
  assert.equal(modelo.qualidade.gates[7].status, 'PENDENTE');
  assert.equal(modelo.qualidade.maturidade.permiteCorteDefinitivo, false);
});
