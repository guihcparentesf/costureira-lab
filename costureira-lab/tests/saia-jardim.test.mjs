import test from 'node:test';
import assert from 'node:assert/strict';
import { Sarah } from '@freesewing/sarah';
import { gerarEstudoSaiaJardim } from '../src/v2/freesewing/saia-jardim.mjs';

const medidas = { waist: 720, hips: 820, seat: 980, waistToHips: 110, waistToSeat: 205, waistToFloor: 1060 };

test('Saia Jardim executa o Sarah e produz somente estudo sem escala', () => {
  const estudo = gerarEstudoSaiaJardim();
  assert.equal(estudo.origem.pacote, '@freesewing/sarah');
  assert.equal(estudo.origem.versao, '4.10.2');
  assert.equal(estudo.dadosFicticios, true);
  assert.equal(estudo.podeCortar, false);
  assert.match(estudo.svg, /SEM ESCALA · NÃO CORTAR/);
  assert.doesNotMatch(estudo.svg, /\bwidth="[^"]*mm"|https?:\/\/(?!www\.w3\.org)/);
  assert.deepEqual(estudo.portoes.map(g => g.id), ['G0', 'G1', 'G2', 'G3', 'G4', 'G5', 'G6', 'G7']);
  assert.ok(estudo.portoes.every(g => g.status === 'PENDENTE'));

  // A validação cruzada usa a API de comprimento do bloco original e exclui as aberturas das pences.
  const draft = new Sarah({
    measurements: medidas, complete: true, expand: false, sa: 0,
    options: { centerBackSeam: true, waistDrop: 0, length: 710 / medidas.waistToFloor, extraWaistEase: 20 / medidas.waist },
  }).draft();
  const { 'sarah.front': frente, 'sarah.back': costas } = draft.parts[0];
  const cinturaFrente = frente.paths.frontTopNoDart.length() - frente.paths.helpers.length();
  const cinturaCostas = costas.paths.backTopNoDarts.length() - costas.paths.helpers.length();
  assert.ok(Math.abs(estudo.auditoria.pecas.frente.baseSarah.cinturaFechadaMm - cinturaFrente) < 0.05);
  assert.ok(Math.abs(estudo.auditoria.pecas.costas.baseSarah.cinturaFechadaMm - cinturaCostas) < 0.05);
});

test('Variar a abertura muda a barra e preserva cintura, assento, pences, centros e fio', () => {
  const antes = gerarEstudoSaiaJardim({ aberturaBarraMm: 25 }).auditoria;
  const depois = gerarEstudoSaiaJardim({ aberturaBarraMm: 55 }).auditoria;
  for (const nome of ['frente', 'costas']) {
    const primeira = antes.pecas[nome].estudoEvase;
    const resultado = depois.pecas[nome];
    assert.equal(resultado.aberturaMedidaMm, 55);
    assert.equal(resultado.estudoEvase.larguraHorizontalBarraMm - primeira.larguraHorizontalBarraMm, 30);
    for (const marco of ['cinturaFechadaMm', 'alturaCentroMm', 'larguraAssentoMm', 'pences']) {
      assert.deepEqual(resultado.estudoEvase[marco], primeira[marco]);
    }
    assert.equal(resultado.pencesPreservadas, true);
    assert.equal(resultado.barraEsquadrejada, true);
    assert.equal(resultado.fioParalelo, true);
    assert.equal(resultado.transicaoSuaveNoAssento, true);
  }
  assert.equal(depois.triagemLateraisDentroDeUmMilimetro, true);
});

test('O estudo rejeita medida ausente, alturas incoerentes e tentativa de passar margem de corte', () => {
  assert.throws(() => gerarEstudoSaiaJardim({ medidas: { waist: 720 } }), /Required/);
  assert.throws(() => gerarEstudoSaiaJardim({ medidas: { ...medidas, waistToHips: 210 } }), /assento abaixo/);
  assert.throws(() => gerarEstudoSaiaJardim({ medidas: { ...medidas, waistToSeat: 260 }, comprimentoMm: 360 }), /120 mm/);
  assert.throws(() => gerarEstudoSaiaJardim({ aberturaBarraMm: 80 }), /less than or equal to 60/);
  assert.throws(() => gerarEstudoSaiaJardim({ margemCorteMm: 15 }), /Unrecognized key/);
});

test('Um segundo perfil gera geometria distinta e continua como estudo em tamanho reduzido', () => {
  const padrao = gerarEstudoSaiaJardim();
  const outro = gerarEstudoSaiaJardim({
    medidas: { waist: 860, hips: 950, seat: 1080, waistToHips: 120, waistToSeat: 220, waistToFloor: 1120 },
    comprimentoMm: 500,
    aberturaBarraMm: 60,
  });
  assert.equal(outro.dadosFicticios, false);
  assert.equal(outro.podeCortar, false);
  assert.notEqual(outro.svg, padrao.svg);
  assert.equal(outro.auditoria.pecas.frente.estudoEvase.alturaCentroMm, 500);
  assert.equal(outro.auditoria.pecas.frente.barraEsquadrejada, true);
  assert.equal(outro.auditoria.pecas.costas.barraEsquadrejada, true);
  assert.match(outro.svg, /SEM ESCALA/);
});
