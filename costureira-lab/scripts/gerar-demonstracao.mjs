import { writeFile } from 'node:fs/promises';
import { gerarHtmlDemonstracaoVisual } from '../exemplos/saia-ficticia-visual.mjs';
import { renderizarAcervoFreeSewing } from '../src/v2/freesewing/acervo-html.mjs';

const destino = new URL('../../docs/demonstracoes/saia-ficticia-visual.html', import.meta.url);
const acervo = new URL('./acervo-freesewing.html', destino);
await Promise.all([
  writeFile(destino, gerarHtmlDemonstracaoVisual().replace(/^[ \t]+$/gm, ''), 'utf8'),
  writeFile(acervo, renderizarAcervoFreeSewing(), 'utf8'),
]);
