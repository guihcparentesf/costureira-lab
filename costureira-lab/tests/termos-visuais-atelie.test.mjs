import assert from 'node:assert/strict';
import test from 'node:test';
import { ACABAMENTOS_ATELIE } from '../src/atelie-conteudo.mjs';
import { renderizarAtelieVisual } from '../src/atelie-visual.mjs';
import { TERMOS_VISUAIS_ATELIE, visualDeTecnica } from '../src/termos-visuais-atelie.mjs';

test('os termos de briefing têm imagem autossuficiente e convite para observar o detalhe', () => {
  const tecnicas = ACABAMENTOS_ATELIE.map(({ id }) => id);
  assert.deepEqual(new Set(TERMOS_VISUAIS_ATELIE), new Set([
    ...tecnicas, 'costura_elastica', 'pence', 'cos', 'barra', 'braguilha', 'tecido-plano', 'malha', 'direito-avesso',
  ]));
  for (const id of TERMOS_VISUAIS_ATELIE) {
    const { termo, rotuloEmLinguagemComum, observe, alt, svg } = visualDeTecnica(id);
    assert.notEqual(rotuloEmLinguagemComum, termo, id);
    assert.ok(observe.length > 18, id);
    assert.ok(alt.length > 18, id);
    assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg".*viewBox=/);
    assert.doesNotMatch(svg, /<script|<image|onload=|href=/);
  }
  assert.equal(visualDeTecnica('desconhecido'), null);
});

test('o Ateliê mostra a imagem e o nome em linguagem comum junto ao termo técnico', () => {
  const pagina = renderizarAtelieVisual();
  const explicaPence = visualDeTecnica('pence');
  const explicaRevel = visualDeTecnica('revel');
  assert.ok(pagina.includes(explicaPence.svg));
  assert.ok(pagina.includes(explicaPence.rotuloEmLinguagemComum));
  assert.ok(pagina.includes(explicaRevel.svg));
  assert.ok(pagina.includes(explicaRevel.rotuloEmLinguagemComum));
});
