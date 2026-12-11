import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { imagemEmDataUrl, visualDoModelo } from '../src/briefing-visuais.mjs';
import { CATALOGO_FREESEWING } from '../src/v2/freesewing/catalogo.mjs';
import { renderizarAcervoFreeSewing } from '../src/v2/freesewing/acervo-html.mjs';
import { obterDesenhoFreeSewing, obterExemploAcervo } from '../src/v2/freesewing/visuais.mjs';

test('as 74 entradas têm imagem de roupa, objeto ou componente antes das peças no papel', () => {
  assert.equal(CATALOGO_FREESEWING.length, 74);
  assert.equal(CATALOGO_FREESEWING.filter(projeto => obterDesenhoFreeSewing(projeto.id)).length, 69);
  for (const projeto of CATALOGO_FREESEWING) {
    const figura = obterExemploAcervo(projeto.id) ?? visualDoModelo(projeto.id, projeto.descricao);
    assert.notEqual(figura.tipo, 'pecas_no_papel', projeto.id);
    assert.match(figura.alt, /\S/, projeto.id);
    assert.ok(imagemEmDataUrl(figura).startsWith('data:image/webp;base64,'), projeto.id);
    const desenho = obterDesenhoFreeSewing(projeto.id);
    if (desenho) {
      assert.match(desenho.fonte, /^https:\/\/codeberg\.org\/freesewing\/freesewing\/src\/commit\//);
      assert.match(desenho.credito, /MIT/);
      assert.equal(readFileSync(new URL('../assets/' + desenho.arquivo, import.meta.url)).subarray(8, 12).toString('ascii'), 'WEBP');
    }
  }
});

test('o HTML inclui as imagens e a licença offline e deixa as peças sob demanda', () => {
  const html = renderizarAcervoFreeSewing();
  assert.equal((html.match(/class="visual-projeto"/g) ?? []).length, 74);
  assert.equal((html.match(/<summary>Ver peças do molde<\/summary>/g) ?? []).length, 73);
  assert.equal((html.match(/src="data:image\/webp;base64,/g) ?? []).length, 74);
  assert.doesNotMatch(html, /<img[^>]*\bsrc="https?:/);
  assert.match(html, /<summary>Licença dos desenhos<\/summary><pre>MIT License/);
});
