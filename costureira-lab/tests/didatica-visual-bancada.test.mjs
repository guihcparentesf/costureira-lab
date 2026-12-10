import assert from 'node:assert/strict';
import test from 'node:test';
import { Script } from 'node:vm';
import { renderizarEtapas } from '../src/guia-bancada-base.mjs';
import { CSS_BANCADA_VISUAL, JS_BANCADA_VISUAL, HTML_TREINO_VISUAL } from '../src/didatica-visual-bancada.mjs';

const desenho = '<svg viewBox="0 0 100 100" role="img" aria-label="Teste"><rect width="100" height="100"/></svg>';
const etapas = [
  { id: 'corte', titulo: 'Preparar', acao: 'Verifique a escala.', confira: '5 cm.' },
  { id: 'lateral', titulo: 'Costure', acao: 'Alinhe as bordas e costure na guia de 2 cm.', gestosVisuais: ['Alinhe.', 'Costure a 2 cm.'], confira: 'Bordas juntas.', aviso: 'Não apare antes da prova.', quadro: desenho, maquina: { cota: '2 cm', guia: 'Borda crua.' } },
  { id: 'prova', titulo: 'Prove', acao: 'Prove antes de aparar.', confira: 'Movimento livre.' },
];

test('Bancada compartilhada: um controle de conferência por etapa, aviso e instrução integral preservados', () => {
  const html = renderizarEtapas(etapas, () => '', { fases: { corte: 'Preparação', lateral: 'Costura', prova: 'Prova' } });
  assert.equal((html.match(/data-conferido/g) || []).length, 3);
  assert.equal((html.match(/class="ampliar-quadro"/g) || []).length, 1);
  assert.match(html, /Não apare antes da prova/);
  assert.match(html, /Alinhe as bordas e costure na guia de 2 cm/);
  assert.match(html, /Costure a 2 cm/);
  assert.match(html, /Explicação completa/);
  assert.match(html, /class="acao-impressa"/);
  assert.match(html, /Não consegui fazer/);
  assert.match(html, /não substitui a prova no corpo/);
  assert.match(html, /Treino do primeiro ponto em três gestos/);
  assert.equal((html.match(/aria-label="Progresso pessoal da costura"/g) || []).length, 1);
});

test('Sem desenho não abrevia a instrução nem inventa uma imagem', () => {
  const html = renderizarEtapas([{ ...etapas[1], quadro: '', maquina: undefined }], () => '', { fases: { lateral: 'Costura' } });
  assert.match(html, /<p class="acao">Alinhe as bordas e costure na guia de 2 cm\.<\/p>/);
  assert.doesNotMatch(html, /class="gestos-curtos"|class="ampliar-quadro"/);
});

test('A interação offline tem sintaxe válida e o treino possui três quadros', () => {
  assert.doesNotThrow(() => new Script(JS_BANCADA_VISUAL));
  assert.match(JS_BANCADA_VISUAL, /localStorage/);
  assert.doesNotMatch(JS_BANCADA_VISUAL, /fetch\(|XMLHttpRequest|sendBeacon/);
  assert.equal((HTML_TREINO_VISUAL.match(/<svg /g) || []).length, 3);
  assert.match(CSS_BANCADA_VISUAL, /@media print/);
});
