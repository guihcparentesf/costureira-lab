import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { comprimento } from '../src/geometria.mjs';
import { modelarKimono } from '../src/kimono.mjs';
import { gerarKimono, registrarProvaKimono } from '../src/prova-kimono.mjs';
import { validarConformidadeAdaptadorV2 } from '../src/v2/garments/base-adapter.mjs';
import { diagnosticarProvaUnificado } from '../src/v2/pedagogy/diagnostico-diferencial.mjs';

const BASE_SINTETICA = {
  bustoCm: 94,
  quadrilCm: 102,
  tecido: 'viscose fluida (tecido plano)',
  larguraUtilTecidoCm: 140,
  demo: true,
};

test('Kimono v2: cardiga_aberto e robe_transpassado cumprem base-adapter, casamento <= 0,1 mm e portões G0–G5', () => {
  for (const cfg of [
    BASE_SINTETICA,
    { ...BASE_SINTETICA, estilo: 'robe_transpassado', incluirBolsos: true, incluirFaixaCintura: true, nivel: 'intermediario' },
    { ...BASE_SINTETICA, nivel: 'avancado', preLavado: true, riscoTecido: 'alto_caro_unico' },
  ]) {
    const m = modelarKimono(cfg);
    assert.equal(validarConformidadeAdaptadorV2(m).conforme, true);
    assert.equal(m.qualidade.gatesTecnicosOk, true);
    assert.equal(m.qualidade.maturidade.nivel, 'M3');
    assert.equal(m.auditoriaIndependente.aprovadoTecnicamente, true);
    assert.ok(m.auditoriaIndependente.dimensoesObservadasMm.desvioOmbroMm <= 0.1);
    assert.ok(m.auditoriaIndependente.dimensoesObservadasMm.desvioLateralMm <= 0.1);
    assert.ok(m.auditoriaIndependente.dimensoesObservadasMm.desvioCavaFrenteMm <= 0.1);
    assert.ok(m.auditoriaIndependente.dimensoesObservadasMm.desvioCavaCostasMm <= 0.1);
    assert.ok(m.auditoriaIndependente.dimensoesObservadasMm.reservaFaixaDisponivelMm >= 80);
  }
});

test('Kimono v2: metamórficos (comprimentoCm preserva decote/ombro/cava; reservas preservam linha nominal) e tecido estreito', () => {
  const curto = modelarKimono({ ...BASE_SINTETICA, comprimentoCm: 64 });
  const longo = modelarKimono({ ...BASE_SINTETICA, comprimentoCm: 96 });
  assert.equal(comprimento(curto.pecas[0].bordas.ombro), comprimento(longo.pecas[0].bordas.ombro));
  assert.equal(comprimento(curto.pecas[0].bordas.decote), comprimento(longo.pecas[0].bordas.decote));
  assert.equal(comprimento(curto.pecas[0].bordas.cava), comprimento(longo.pecas[0].bordas.cava));

  const inic = modelarKimono({ ...BASE_SINTETICA, experiencia: 'iniciante' });
  const exp = modelarKimono({ ...BASE_SINTETICA, experiencia: 'experiente' });
  assert.deepEqual(inic.pecas[0].linha, exp.pecas[0].linha);
  assert.ok(inic.politicasReserva.lateral.distanciaTotalCorteMm > exp.politicasReserva.lateral.distanciaTotalCorteMm);

  const estreito = modelarKimono({ bustoCm: 118, quadrilCm: 124, larguraUtilTecidoCm: 75, demo: true });
  assert.equal(estreito.planoCorte.tecidoEstreito, true);
  assert.ok(estreito.planoCorte.alertaTecidoEstreito.includes('NUNCA remova as reservas'));
  assert.equal(estreito.planoCorte.reservasPreservadas, true);
});

test('Kimono v2: isolamento estrito do iniciante e entrega completa c/ Briefing Visual, PDFs, SVGs e G7', async t => {
  const inic = modelarKimono(BASE_SINTETICA);
  const textoGraphInic = JSON.stringify(inic.operationGraph) + JSON.stringify(inic.planoValidacaoProgressiva);
  assert.doesNotMatch(textoGraphInic, /Costura Francesa|Hong Kong|Cós Embutido/i);

  const diag = diagnosticarProvaUnificado({ tipoPeca: 'kimono', relato: 'Os ombros ficam escorregando para trás' });
  assert.ok(diag.diagnosticoDiferencial.length >= 1);

  const raizTemp = await mkdtemp(path.join(tmpdir(), 'costureira-kimono-'));
  t.after(() => rm(raizTemp, { recursive: true, force: true }));

  const out = await gerarKimono(raizTemp, { id: 'k-teste', medidas: BASE_SINTETICA });
  for (const p of [
    out.pdfMolde,
    out.pdfGuia,
    out.briefingVisualMd,
    out.briefingImagens.croquiVestido,
    out.briefingImagens.detalhesConstrucao,
    out.svgTecnico,
    out.svgMedidas,
    out.svgCorte,
    out.benchmarkSvg,
    out.kitProvaMd,
    out.siteHtml,
    out.registro,
  ]) {
    assert.ok(p, 'Caminho obrigatório gerado');
    assert.equal((await stat(p)).isFile(), true, `Arquivo ausente: ${p}`);
  }

  const siteHtml = await readFile(out.siteHtml, 'utf8');
  assert.ok(siteHtml.includes('CROQUI') || siteHtml.includes('card-briefing-visual'));
  assert.ok(siteHtml.includes('01-croqui-kimono-vestido.png'));
  const briefingMd = await readFile(out.briefingVisualMd, 'utf8');
  assert.ok(briefingMd.includes('01-croqui-kimono-vestido.png'));

  const kitMd = await readFile(out.kitProvaMd, 'utf8');
  assert.doesNotMatch(kitMd, /Costura Francesa|Hong Kong|Cós Embutido/i);

  // Não pode aprovar versão marcada como demo
  await assert.rejects(() => registrarProvaKimono(raizTemp, {
    id: 'k-teste',
    data: '2026-12-01',
    aprovado: true,
    ombrosEstaveis: true,
    mobilidadeBracosLivre: true,
    barraAprovada: true,
    relato: 'Teste indevido em demo.',
  }), /DEMONSTRAÇÃO/);

  // Versão real pode registrar prova G7 e elevar maturidade para M5
  const realOut = await gerarKimono(raizTemp, { id: 'k-real', medidas: { ...BASE_SINTETICA, demo: false } });
  const prova = await registrarProvaKimono(raizTemp, {
    id: 'k-real',
    data: '2026-12-01',
    aprovado: true,
    ombrosEstaveis: true,
    mobilidadeBracosLivre: true,
    barraAprovada: true,
    relato: 'Vestiu leve, braços livres e barra no meio da coxa confirmada.',
  });
  assert.equal(prova.estado, 'aprovado-em-prova-fisica');
  const regAtualizado = JSON.parse(await readFile(realOut.registro, 'utf8'));
  assert.equal(regAtualizado.qualidade.maturidade.nivel, 'M5');
});
