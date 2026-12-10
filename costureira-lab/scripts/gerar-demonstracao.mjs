import { writeFile } from 'node:fs/promises';
import { gerarHtmlDemonstracaoVisual } from '../exemplos/saia-ficticia-visual.mjs';

const destino = new URL('../../docs/demonstracoes/saia-ficticia-visual.html', import.meta.url);
await writeFile(destino, gerarHtmlDemonstracaoVisual().replace(/^[ \t]+$/gm, ''), 'utf8');
