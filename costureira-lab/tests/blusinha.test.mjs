import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { modelarBlusinha } from '../src/blusinha.mjs';
import { folhasBlusinha, PAGINAS_GUIA_BLUSINHA } from '../src/pdf-blusinha.mjs';
import { gerarBlusinha } from '../src/prova-blusinha.mjs';

const exemplo = JSON.parse(await readFile(new URL('../exemplos/blusinha.json', import.meta.url), 'utf8'));

test('A blusinha recalcula a largura, o comprimento e os encaixes pelas medidas informadas', () => {
  const inicial = modelarBlusinha(exemplo);
  const variante = modelarBlusinha({
    ...exemplo, contornoNaBarraCm: 94, profundidadeCavaCm: 23.5,
    bustoCm: 98, comprimentoCm: 54, mangaDesdePescocoCm: 66, bocaMangaCm: 44,
  });
  assert.equal(inicial.medidas.bustoCm, 108);
  assert.equal(inicial.medidas.larguraOmbroAOmbroCm, 40);
  assert.equal(variante.medidas.bustoCm, 112);
  assert.equal(variante.medidas.larguraBarraCm, 51);
  assert.equal(variante.medidas.comprimentoCm, 54);
  assert.equal(variante.medidas.mangaDesdeOmbroCm, 53.5);
  assert.equal(variante.medidas.voltaMangaNaCavaCm, 40.6);
  assert.equal(variante.medidas.voltaBocaMangaCm, 44);
  assert.equal(variante.medidas.profundidadeCavaCm, 23.5);
  assert.equal(variante.estimativas.profundidadeCava, 'informada');
  assert.notDeepEqual(variante.pecas[0].corte, inicial.pecas[0].corte);
  assert.notDeepEqual(variante.pecas[2].corte, inicial.pecas[2].corte);
  for (const { encaixesMm: c } of [inicial, variante]) {
    assert.ok(Math.abs(c.mangaFrente-c.cavaFrente-4) < .1);
    assert.ok(Math.abs(c.mangaCostas-c.cavaCostas-4) < .1);
    assert.ok(Math.abs(c.sobMangaFrente-c.sobMangaCostas) < .1);
  }
  for (const { auditoria: a, pecas } of [inicial, variante]) {
    assert.equal(a.pares.length, 8);
    assert.equal(a.verificacoes.length, 7);
    assert.ok(a.maxDesvioMargemMm < .001);
    for (const p of a.pares) assert.ok(Math.abs(p.mmB-p.mmA-p.sobraMm) <= a.toleranciaMm);
    for (const v of a.verificacoes) assert.ok(Math.abs(v.medidoMm-v.esperadoMm) <= a.toleranciaMm);
    assert.deepEqual(a.piques.map(({ esperadoMm }) => esperadoMm), [60,68,72]);
    for (const p of a.piques) {
      assert.ok(Math.abs(p.corpoMm-p.esperadoMm) <= a.toleranciaMm);
      assert.ok(Math.abs(p.mangaMm-p.esperadoMm) <= a.toleranciaMm);
    }
    const [f,,,rf] = pecas;
    const marca = p => p.marcas.find(m => m.tipo === 'pique' && m.pontos[1][1] > p.linha.at(-1)[1]);
    assert.deepEqual(marca(f), marca(rf));
    assert.ok(marca(f));
  }
  assert.throws(() => modelarBlusinha({ ...exemplo, comprimentoCm: 38 }), /cava, o ombro/);
  assert.throws(() => modelarBlusinha({ ...exemplo, bracoCm: 52, profundidadeCavaCm: 15 }), /encaixam|deixam espaço/);
  assert.throws(() => modelarBlusinha({ ...exemplo, punhoCm: 25, bocaMangaCm: 27 }), /franzido/);
});

test('A blusinha publica um PDF com miniatura e não substitui uma versão existente', async t => {
  const pasta = await mkdtemp(path.join(tmpdir(), 'costureira-blusinha-'));
  t.after(() => rm(pasta, { recursive: true, force: true }));
  const pedido = { id: 'prova', medidas: exemplo };
  const resultados = await Promise.allSettled([gerarBlusinha(pasta, pedido), gerarBlusinha(pasta, pedido)]);
  const feitos = resultados.filter(r => r.status === 'fulfilled');
  assert.equal(feitos.length, 1, resultados.filter(r => r.status === 'rejected').map(r => r.reason.message).join('\n'));
  const { value: saida } = feitos[0];
  const inicial = await readFile(saida.pdf);
  assert.equal(inicial.toString('ascii', 0, 5), '%PDF-');
  assert.equal(saida.paginaMiniatura, 3);
  const paginas = folhasBlusinha(modelarBlusinha(exemplo)).flatMap(p => p.paginas);
  assert.equal(saida.folhas, paginas.length+PAGINAS_GUIA_BLUSINHA);
  assert.equal(saida.primeiraPaginaMolde, 17);
  for (const folha of paginas) {
    const vizinhaDireita = paginas.find(p => p.id === folha.dir);
    const vizinhaAbaixo = paginas.find(p => p.id === folha.baixo);
    if (vizinhaDireita) assert.equal(folha.janela.x+folha.janela.w-vizinhaDireita.janela.x, 10);
    if (vizinhaAbaixo) assert.equal(folha.janela.y+folha.janela.h-vizinhaAbaixo.janela.y, 10);
  }
  assert.equal(inicial.toString('ascii').match(/\/Type \/Page\b/g).length, saida.folhas);
  await assert.rejects(() => gerarBlusinha(pasta, { ...pedido, id: 'PROVA' }), /Versão já existe/);
  assert.deepEqual(await readFile(saida.pdf), inicial);
  assert.deepEqual(await readdir(path.dirname(saida.pasta)), ['v-prova']);
  const registro = JSON.parse(await readFile(path.join(saida.pasta, 'registro.json'), 'utf8'));
  assert.equal(registro.provaFisica, 'pendente');
  assert.equal(registro.estimativas.contornoDaBarra, 'quadril');
  assert.equal(registro.auditoria.pares.length, 8);
  const blusinhaHtml = await readFile(new URL('../assets/aulas-3d/blusinha.html', import.meta.url), 'utf8');
  assert.doesNotMatch(blusinhaHtml, /Shorts/i);

  // Verifica pacote v2 completo: nível padrão intermediario (francesa), reservas estruturais, M3, benchmark e guia contínuo sem CLO
  assert.equal(saida.nivel, 'intermediario');
  assert.equal(saida.clo, null);
  assert.equal(saida.maturidadeV2.nivel, 'M3');
  assert.equal(saida.medidas.margemEstruturalCm, 1.5);
  assert.equal(saida.medidas.reservaLateralCm, 1);
  assert.equal(saida.medidas.reservaOmbroCm, 0.5);
  const benchSvg = await readFile(saida.benchmarkSvg, 'utf8');
  assert.match(benchSvg, /FreeSewing Bella/);
  const kitMd = await readFile(saida.kitProvaMd, 'utf8');
  assert.match(kitMd, /G0_EVIDENCIA_TECNICA/);
  const siteHtml = await readFile(saida.siteHtml, 'utf8');
  assert.match(siteHtml, /prancha-pecas/);
  assert.match(siteHtml, /como-costurar/);
  assert.match(siteHtml, /Singer HD6805C/);
  assert.match(siteHtml, /Tecla 0/);
  assert.match(siteHtml, /Costura Francesa/i);
  assert.match(siteHtml, /G0_EVIDENCIA_TECNICA/);
  assert.doesNotMatch(siteHtml, /abrir o CLO/i);
});

test('Blusinha suporta os 3 níveis (iniciante, intermediario, avancado) e perfil têxtil na auditoria', () => {
  const padrao = modelarBlusinha(exemplo);
  assert.equal(padrao.medidas.nivel, 'intermediario');
  assert.equal(padrao.medidas.margemEstruturalCm, 1.5);
  assert.equal(padrao.medidas.margemCavaCm, 1);

  const ini = modelarBlusinha({ ...exemplo, nivel: 'iniciante' });
  assert.equal(ini.medidas.nivel, 'iniciante');
  assert.equal(ini.medidas.margemEstruturalCm, 1);
  assert.equal(ini.medidas.margemCavaCm, 1);

  const inter = modelarBlusinha({ ...exemplo, nivel: 'intermediario', tecido: 'Cambraia de algodão' });
  assert.equal(inter.medidas.nivel, 'intermediario');
  assert.equal(inter.medidas.margemEstruturalCm, 1.5);
  assert.equal(inter.medidas.margemCavaCm, 1);
  assert.equal(inter.perfilTecido.id, 'cambraia');
  assert.equal(inter.auditoria.pares.length, 8);

  const av = modelarBlusinha({ ...exemplo, nivel: 'avancado', tecido: 'Crepe Georgette' });
  assert.equal(av.medidas.nivel, 'avancado');
  assert.equal(av.medidas.margemEstruturalCm, 1.5);
  assert.equal(av.medidas.margemCavaCm, 1.5);
  assert.equal(av.perfilTecido.id, 'crepe');
  assert.equal(av.auditoria.pares.length, 8);
});
