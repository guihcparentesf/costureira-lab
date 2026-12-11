import test from 'node:test';
import assert from 'node:assert/strict';
import { collection } from '@freesewing/collection';
import {
  CATALOGO_FREESEWING, FONTE_CATALOGO_FREESEWING, GRUPOS_CATALOGO_FREESEWING,
  VERSAO_FREESEWING, listarDesignsFreeSewing, obterDesignFreeSewing,
} from '../src/v2/freesewing/catalogo.mjs';

test('o acervo reproduz cada projeto da coleção FreeSewing sem perder blocos ou componentes', () => {
  const ids = CATALOGO_FREESEWING.map(projeto => projeto.id);
  assert.deepEqual(ids.toSorted(), collection.toSorted());
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 74);
  for (const projeto of CATALOGO_FREESEWING) {
    assert.equal(projeto.pacote, `@freesewing/${projeto.id}`);
    assert.equal(projeto.versao, VERSAO_FREESEWING);
    assert.equal(projeto.licenca, 'MIT');
    assert.equal(projeto.url, `${FONTE_CATALOGO_FREESEWING}${projeto.id}/`);
    assert.equal(projeto.rotuloGrupo, GRUPOS_CATALOGO_FREESEWING[projeto.grupo]);
  }
  assert.deepEqual(listarDesignsFreeSewing({ tipo: 'componentes' }).map(projeto => projeto.id), ['library']);
  assert.equal(listarDesignsFreeSewing({ tipo: 'bloco' }).length, 8);
});

test('a busca em português combina palavras, classificação e família', () => {
  assert.equal(obterDesignFreeSewing(' Sarah ').tipo, 'bloco');
  assert.equal(obterDesignFreeSewing('constructor'), null);
  assert.deepEqual(listarDesignsFreeSewing({ consulta: 'gode', familia: 'saia' }).map(projeto => projeto.id), ['sandy']);
  assert.deepEqual(listarDesignsFreeSewing({ consulta: 'saia bloco', grupo: 'blocos' }).map(projeto => projeto.id), ['sarah']);
  assert.deepEqual(listarDesignsFreeSewing({ consulta: 'Sarah', tipo: 'molde' }), []);
});
