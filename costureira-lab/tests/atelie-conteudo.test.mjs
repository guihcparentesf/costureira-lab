import test from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import {
  ACABAMENTOS_ATELIE, JS_ATELIE_VISUAL, diagnosticarBancada, estudarAmostra, planejarFamilia, renderizarAtelieVisual,
} from '../src/atelie-visual.mjs';

const medidasComprimento = { antesCm: 20, depoisCm: 19, repousoCm: 10, esticadoCm: 12, recuperadoCm: 10.5 };
const medidasLargura = { antesCm: 20, depoisCm: 21, repousoCm: 10, esticadoCm: 15, recuperadoCm: 10 };
const material = { estrutura: 'malha', composicao: 'Algodão', larguraUtilCm: 145, desfia: 'pouco', ferro: 'ok', costura: 'ok' };

test('A amostra conserva observações por eixo e exige ambos para concluir o estudo em dois eixos', () => {
  const parcial = estudarAmostra({ ...material, eixos: { comprimento: medidasComprimento } });
  assert.equal(parcial.eixos.comprimento.encolhimentoPct, 5);
  assert.equal(parcial.eixos.largura.encolhimentoPct, null);
  assert.equal(parcial.permiteEncaminharAoBriefing, false);
  assert.ok(parcial.pendencias.some(pendencia => pendencia.startsWith('Largura')));

  const completa = estudarAmostra({ ...material, eixos: { comprimento: medidasComprimento, largura: medidasLargura } });
  assert.equal(completa.eixos.comprimento.deformacaoResidualPct, 5);
  assert.equal(completa.eixos.largura.encolhimentoPct, -5);
  assert.equal(completa.eixos.largura.elasticidadePct, 50);
  assert.equal(completa.eixos.largura.deformacaoResidualPct, 0);
  assert.equal(completa.permiteEncaminharAoBriefing, true);
  assert.equal(completa.aprovaCorte, false);
});

function painel(medidas) {
  const campos = Object.entries(medidas).map(([chave, valor]) => ({ dataset: { amostra: chave }, valueAsNumber: valor }));
  const resultado = { textContent: '' };
  return {
    campos, resultado,
    querySelectorAll: () => campos,
    querySelector: () => resultado,
    addEventListener(tipo, callback) {
      assert.equal(tipo, 'input');
      this.atualizar = callback;
    },
  };
}

test('O script offline usa o cálculo do MCP, atualiza apenas o eixo editado e invalida recuperação incoerente', () => {
  const comprimento = painel(medidasComprimento);
  const largura = painel(medidasLargura);
  runInNewContext(JS_ATELIE_VISUAL, { document: { querySelectorAll: () => [comprimento, largura] } });

  assert.match(comprimento.resultado.textContent, /Encolhimento 5%.*Elasticidade 20%.*Deformação residual 5%/);
  assert.match(largura.resultado.textContent, /Encolhimento -5% \(aumento\).*Elasticidade 50%/);

  comprimento.campos.find(campo => campo.dataset.amostra === 'recuperadoCm').valueAsNumber = 13;
  comprimento.atualizar();
  assert.match(comprimento.resultado.textContent, /excede a medida esticada/);
  assert.doesNotMatch(comprimento.resultado.textContent, /Deformação residual/);
  assert.match(largura.resultado.textContent, /Elasticidade 50%/);

  const estudo = estudarAmostra({ ...medidasComprimento, recuperadoCm: 13 });
  assert.equal(estudo.deformacaoResidualPct, null);
  assert.ok(estudo.pendencias.some(pendencia => pendencia.includes('excede a medida esticada')));
});

test('O catálogo ensina acabamentos, compara sintomas e preserva vídeos como links externos opcionais', () => {
  const html = renderizarAtelieVisual();
  assert.match(html, /Enciclopédia de acabamentos/);
  for (const item of ACABAMENTOS_ATELIE) {
    assert.ok(item.escolha && item.limite && item.confira && item.fonte.url.startsWith('https:'));
    assert.ok(item.gestos.length >= 3);
    assert.ok(html.includes(item.nome));
  }
  assert.match(html, /Ponto regular/);
  assert.match(html, /data-amostra-eixo="comprimento"/);
  assert.match(html, /data-amostra-eixo="largura"/);
  assert.match(html, /href="https:\/\/www.youtube.com\/watch\?v=[\w-]+&amp;t=\d+s"/);
  assert.doesNotMatch(html, /<iframe|src="https?:/);
  assert.equal(diagnosticarBancada('camadas').diagnosticoConfirmado, false);
});

test('A construção explicitada delimita a implementação da família', () => {
  assert.equal(planejarFamilia('short').podeGerarMolde, true);
  assert.equal(planejarFamilia('short', 'cos_aplicado_reto').podeGerarMolde, true);
  assert.equal(planejarFamilia('short', 'braguilha').podeGerarMolde, false);
  const saia = planejarFamilia('saia', 'gode');
  assert.equal(saia.pesquisaConstrucao.variante.candidatosFreeSewing[0].nome, 'Sandy');
  assert.equal(saia.podeGerarMolde, false);
});
