import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { collection, requiredMeasurements } from '@freesewing/collection';
import { cisFemaleAdult34 } from '@freesewing/models';
import { salvarPreviaFreeSewing } from '../src/v2/freesewing/exportar-previa.mjs';
import { consultarModeloFreeSewing, gerarPreviaFreeSewing } from '../src/v2/freesewing/previa.mjs';

test('os 73 projetos com geometria geram um estudo local, sem escala de corte', async t => {
  const projetosComPrevia = collection.filter(id => id !== 'library');
  assert.equal(projetosComPrevia.length, 73);

  for (const id of projetosComPrevia) {
    await t.test(id, async () => {
      const consulta = await consultarModeloFreeSewing(id);
      assert.deepEqual(consulta.medidasObrigatorias, requiredMeasurements[id]);
      assert.ok(Array.isArray(consulta.medidasOpcionais));

      const previa = await gerarPreviaFreeSewing({ id });
      assert.equal(previa.id, id);
      assert.equal(previa.status, 'ESTUDO_GEOMETRICO');
      assert.equal(previa.podeCortar, false);
      assert.equal(previa.podeGerarMolde, false);
      assert.equal(previa.origemMedidas, id === 'otis' ? 'infantil_ficticio' : 'adulto_ficticio');
      assert.ok(previa.partes.length > 0);
      assert.match(previa.svg, /<svg\b/);
      assert.match(previa.svg, /<text\b[^>]*>[^<]*(?:NÃO (?:USAR PARA )?CORTAR|SEM ESCALA)/i);
      assert.match(previa.svg, id === 'gozer' ? /<circle\b[^>]*\br="[\d.]+"/ : /<path\b[^>]*\bd="[^"]+"/);
      assert.doesNotMatch(previa.svg, /(?<=[\s,=(])(?:NaN|-?Infinity)(?=[\s,")])/);
      assert.doesNotMatch(previa.svg, /<(?:script|image|foreignObject)\b|(?:href|src)\s*=\s*["']https?:/i);

      const segundoPerfil = await gerarPreviaFreeSewing({ id, perfil: 'adulto_2' });
      assert.equal(segundoPerfil.origemMedidas, id === 'otis' ? 'infantil_ficticio' : 'adulto_2_ficticio');
      assert.ok(segundoPerfil.partes.length > 0);
    });
  }
});

test('Library expõe componentes reutilizáveis sem oferecer prévia autônoma', async () => {
  const autoconsulta = await consultarModeloFreeSewing('library');
  assert.equal(autoconsulta.componentes.length, 8);
  assert.ok(autoconsulta.componentes.every(id => id.startsWith('library.')));
  await assert.rejects(async () => gerarPreviaFreeSewing({ id: 'library' }), /componentes|autônom[oa]/i);
});

test('medidas informadas devem ser completas, válidas e pertencentes ao projeto', async () => {
  const medidasSarah = Object.fromEntries(requiredMeasurements.sarah.map(nome => [nome, cisFemaleAdult34[nome]]));
  const propria = await gerarPreviaFreeSewing({ id: 'sarah', medidas: medidasSarah });
  assert.equal(propria.podeCortar, false);
  assert.ok(propria.partes.length > 0);

  for (const medidas of [{}, { ...medidasSarah, waist: 0 }, { ...medidasSarah, waist: -4 },
    { ...medidasSarah, waist: NaN }, { ...medidasSarah, waist: '750' }, { ...medidasSarah, cintura: 750 }]) {
    await assert.rejects(async () => gerarPreviaFreeSewing({ id: 'sarah', medidas }), /medida|waist|cintura/i);
  }

  await assert.rejects(async () => gerarPreviaFreeSewing({ id: 'constructor' }), /modelo|projeto|desconhecido|acervo/i);
});

test('exportações concorrentes produzem somente SVG de estudo e registro sem medidas de entrada', async t => {
  const raiz = await mkdtemp(path.join(tmpdir(), 'costureira-estudo-'));
  t.after(() => rm(raiz, { recursive: true, force: true }));
  const medidas = Object.fromEntries(requiredMeasurements.sarah.map(nome => [nome, cisFemaleAdult34[nome]]));

  const estudos = await Promise.all([
    salvarPreviaFreeSewing(raiz, { id: 'sarah', medidas }),
    salvarPreviaFreeSewing(raiz, { id: 'sarah', medidas }),
  ]);
  assert.notEqual(estudos[0].registro, estudos[1].registro);
  for (const estudo of estudos) {
    assert.equal(estudo.podeCortar, false);
    assert.deepEqual((await readdir(path.dirname(estudo.registro))).sort(), ['previa.svg', 'registro.json']);
    assert.match(await readFile(estudo.previaSvg, 'utf8'), /NÃO USAR PARA CORTAR/);
    const registro = JSON.parse(await readFile(estudo.registro, 'utf8'));
    assert.equal(registro.origemMedidas, 'informadas');
    assert.equal(registro.podeGerarMolde, false);
    assert.doesNotMatch(JSON.stringify(registro), /"waist"\s*:/);
    assert.ok(path.relative(raiz, estudo.registro).startsWith(path.join('output', 'freesewing')));
  }
});
