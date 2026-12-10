import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { localizarTrechoYoutube, TRECHOS_YOUTUBE_KIMONO_BANCADA } from '../src/catalogo-videos.mjs';
import { comprimento } from '../src/geometria.mjs';
import { modelarKimono } from '../src/kimono.mjs';
import { pranchaPecasKimono } from '../src/prancha-pecas-kimono.mjs';
import { gerarPreviaKimono } from '../src/previa-kimono.mjs';
import { auditarPecaKimono, gerarKimono, registrarProvaKimono } from '../src/prova-kimono.mjs';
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

  const bancada = modelarKimono({ ...BASE_SINTETICA, experiencia: 'iniciante' });
  const comReservas = modelarKimono({ ...BASE_SINTETICA, experiencia: 'iniciante', incluirReservasEstruturais: true });
  assert.deepEqual(bancada.pecas[0].linha, comReservas.pecas[0].linha);
  assert.equal(bancada.medidas.nivel, 'intermediario');
  assert.equal(bancada.politicasReserva.lateral.distanciaTotalCorteMm, 15);
  assert.equal(comReservas.politicasReserva.lateral.distanciaTotalCorteMm, 25);
  assert.ok(comReservas.politicasReserva.lateral.distanciaTotalCorteMm > bancada.politicasReserva.lateral.distanciaTotalCorteMm);

  const estreito = modelarKimono({ bustoCm: 118, quadrilCm: 124, larguraUtilTecidoCm: 75, demo: true });
  assert.equal(estreito.planoCorte.tecidoEstreito, true);
  assert.ok(estreito.planoCorte.alertaTecidoEstreito.includes('NUNCA remova as reservas'));
  assert.equal(estreito.planoCorte.reservasPreservadas, true);
});

test('Kimono v2: francesa padrão no guia contínuo, respeito a nivel: iniciante e entrega completa c/ G7', async t => {
  // Padrão Norma v1.3: francesa nas uniões compatíveis mesmo com experiencia: iniciante
  const padrao = modelarKimono(BASE_SINTETICA);
  assert.equal(padrao.medidas.nivel, 'intermediario');
  assert.equal(padrao.auditoriaIndependente.dimensoesObservadasMm.margemLateralCorteMedidaMm, 15);
  assert.equal(padrao.auditoriaIndependente.dimensoesObservadasMm.margemBarraCorteMedidaMm, 20);
  assert.equal(padrao.medidas.margemCavaCm, 1.5);
  assert.match(JSON.stringify(padrao.operationGraph), /francesa/i);

  // Preferência explícita por costura simples (nivel: iniciante) é respeitada
  const simples = modelarKimono({ ...BASE_SINTETICA, nivel: 'iniciante' });
  assert.equal(simples.medidas.nivel, 'iniciante');
  assert.equal(simples.medidas.margemEstruturalCm, 1);
  assert.equal(simples.medidas.margemCavaCm, 1);
  assert.doesNotMatch(JSON.stringify(simples.operationGraph), /Costura Francesa/i);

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
  assert.match(siteHtml, /prancha-pecas/);
  assert.match(siteHtml, /como-costurar/);
  assert.match(siteHtml, /Singer HD6805C/);
  const [guiaDaPeca, atelie] = siteHtml.split('<section id="estudo-atelie">');
  assert.ok(atelie);
  assert.doesNotMatch(guiaDaPeca, /youtube\.com\/watch|<video/);
  assert.match(atelie, /youtube\.com\/watch\?v=Hi2FF6B9o30/);
  assert.match(siteHtml, /Confira ombros e laterais antes de aparar/);
  assert.ok(siteHtml.includes('01-croqui-kimono-vestido.png'));
  const briefingMd = await readFile(out.briefingVisualMd, 'utf8');
  assert.ok(briefingMd.includes('01-croqui-kimono-vestido.png'));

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

test('Prévia de bancada do kimono: herança de demo, registro auditável, G7, pranchaPecasKimono e YouTube', async t => {
  const modelo = modelarKimono({ ...BASE_SINTETICA, demo: false });
  const figuras = pranchaPecasKimono(modelo.pecas, 106, 118);
  assert.equal(figuras.length, 4);
  assert.equal(figuras.find(f => f.sigla === 'C').corteNaDobra, true);
  assert.equal(figuras.filter(f => f.corteNaDobra).length, 1);

  const linkValido = localizarTrechoYoutube(TRECHOS_YOUTUBE_KIMONO_BANCADA.ombros);
  assert.ok(linkValido);
  assert.match(linkValido.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&t=\d+s$/);
  assert.equal(localizarTrechoYoutube({ videoId: 'curto', inicioSegundos: 10 }), null);
  assert.equal(localizarTrechoYoutube({ videoId: 'fhogUaCBJOE', inicioSegundos: -1 }), null);

  const raizTemp = await mkdtemp(path.join(tmpdir(), 'costureira-previa-'));
  t.after(() => rm(raizTemp, { recursive: true, force: true }));

  await gerarKimono(raizTemp, { id: 'k-origem-real', medidas: { ...BASE_SINTETICA, demo: false } });
  const previaReal = await gerarPreviaKimono(raizTemp, 'k-origem-real', 'k-previa-real');
  assert.equal(previaReal.demo, false);
  assert.equal((await stat(previaReal.pdf)).isFile(), true);
  assert.equal((await stat(previaReal.site)).isFile(), true);
  assert.equal((await stat(previaReal.registro)).isFile(), true);

  const sitePrevia = await readFile(previaReal.site, 'utf8');
  assert.match(sitePrevia, /prancha-pecas/);
  assert.match(sitePrevia, /como-costurar/);
  assert.match(sitePrevia, /1 cm antes de chulear/);

  const aud = await auditarPecaKimono(raizTemp, { id: 'k-previa-real' });
  assert.equal(aud.qualidade.gatesTecnicosOk, true);

  const provaPrevia = await registrarProvaKimono(raizTemp, {
    id: 'k-previa-real',
    data: '2026-12-02',
    aprovado: true,
    ombrosEstaveis: true,
    mobilidadeBracosLivre: true,
    barraAprovada: true,
    relato: 'Prévia de bancada aprovada no corpo.',
  });
  assert.equal(provaPrevia.estado, 'aprovado-em-prova-fisica');
  const regPrevia = JSON.parse(await readFile(previaReal.registro, 'utf8'));
  assert.equal(regPrevia.qualidade.maturidade.nivel, 'M5');

  await gerarKimono(raizTemp, { id: 'k-origem-demo', medidas: { ...BASE_SINTETICA, demo: true } });
  const previaDemo = await gerarPreviaKimono(raizTemp, 'k-origem-demo', 'k-previa-demo');
  assert.equal(previaDemo.demo, true);
  await assert.rejects(() => registrarProvaKimono(raizTemp, {
    id: 'k-previa-demo',
    data: '2026-12-02',
    aprovado: true,
    ombrosEstaveis: true,
    mobilidadeBracosLivre: true,
    barraAprovada: true,
    relato: 'Tentativa em prévia demo.',
  }), /DEMONSTRAÇÃO/);
});
