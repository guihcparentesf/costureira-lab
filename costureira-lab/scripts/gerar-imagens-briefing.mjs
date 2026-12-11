import { mkdir, rm, writeFile } from 'node:fs/promises';
import { Resvg } from '@resvg/resvg-js';
import { CATALOGO_FREESEWING } from '../src/v2/freesewing/catalogo.mjs';
import { gerarPreviaFreeSewing } from '../src/v2/freesewing/previa.mjs';
import { TERMOS_VISUAIS_ATELIE, visualDeTecnica } from '../src/termos-visuais-atelie.mjs';
import { visualDoModelo } from '../src/briefing-visuais.mjs';

const ativos = new URL('../assets/', import.meta.url);
const opcoes = { fitTo: { mode: 'width', value: 560 }, font: { defaultFontFamily: 'Arial' } };

async function salvar(svg, arquivo) {
  const png = new Resvg(svg, opcoes).render().asPng();
  await writeFile(new URL(arquivo, ativos), png);
}

await Promise.all(['briefing/tecnicas/', 'briefing/projetos/'].map(pasta => mkdir(new URL(pasta, ativos), { recursive: true })));
await Promise.all([
  ...TERMOS_VISUAIS_ATELIE.map(id => salvar(visualDeTecnica(id).svg, 'briefing/tecnicas/' + id + '.png')),
  ...CATALOGO_FREESEWING.filter(modelo => modelo.tipo !== 'componentes').map(modelo => {
    const arquivo = 'briefing/projetos/' + modelo.id + '.png';
    return visualDoModelo(modelo.id, modelo.descricao).tipo === 'pecas_no_papel'
      ? salvar(gerarPreviaFreeSewing({ id: modelo.id }).svg, arquivo)
      : rm(new URL(arquivo, ativos), { force: true });
  }),
]);
