import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { modelarBlusinha } from '../src/blusinha.mjs';
import { carregar } from '../src/laboratorio.mjs';
import { modelarShort as modelarShortV1Historico } from '../src/legacy/short-v1-historico.mjs';
import { QUANDO_ALINHAVAR } from '../src/maquina.mjs';
import { modelar as modelarVestido } from '../src/modelo.mjs';
import { modelarShort as modelarShortV2 } from '../src/short.mjs';
import { construirProgramaSiteShort, escreverSitePeca } from '../src/site-peca.mjs';
import { auditarShortIndependente } from '../src/v2/audit/independent-auditor.mjs';
import { validarConformidadeAdaptadorV2 } from '../src/v2/garments/base-adapter.mjs';
import { benchmarkFormasReaisBlusinhaSvg } from '../src/v2/garments/blusinha/benchmark-svg.mjs';
import { auditarInicianteVirtual } from '../src/v2/pedagogy/virtual-beginner.mjs';
import { calcularOrcamentoToleranciaCircunferencia } from '../src/v2/tolerance/reserve-engine.mjs';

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
  assert.doesNotMatch(html, /abrir o CLO/i);
});
