import { caixa } from './geometria.mjs';

const APRESENTACAO = {
  costas: { nome: 'Costas', quantidade: '1 na dobra', fundo: '#dce9de', tinta: '#345b48' },
  frente: { nome: 'Frente', quantidade: '2 espelhadas', fundo: '#eadfd0', tinta: '#6b4e34' },
  manga: { nome: 'Manga', quantidade: '2 espelhadas', fundo: '#efded7', tinta: '#784d3d' },
  faixa: { nome: 'Faixa frontal', quantidade: '2 metades', fundo: '#dce8ec', tinta: '#345765' },
};

export function pranchaPecasKimono(pecas, largura, altura) {
  const principais = pecas.filter(peca => Object.hasOwn(APRESENTACAO, peca.id))
    .map(peca => ({ peca, limites: caixa(peca.corte) }));
  const maiorLargura = Math.max(...principais.map(({ limites }) => limites.direita - limites.x));
  const maiorAltura = Math.max(...principais.map(({ limites }) => limites.baixo - limites.y));
  const escala = Math.min(largura * .82 / maiorLargura, altura * .9 / maiorAltura);

  return principais.map(({ peca, limites }) => {
    const esquerda = (largura - (limites.direita - limites.x) * escala) / 2;
    const topo = (altura - (limites.baixo - limites.y) * escala) / 2;
    const ajustar = ([x, y]) => [esquerda + (x - limites.x) * escala, topo + (y - limites.y) * escala];
    const dobra = peca.marcas.find(marca => marca.tipo === 'dobra');
    const pontosDobra = dobra?.id === 'dobra-centro-costas'
      ? [peca.corte[0], peca.corte.at(-1)]
      : (dobra?.pontos ?? []);

    return {
      ...APRESENTACAO[peca.id],
      sigla: peca.sigla,
      contorno: peca.corte.map(ajustar),
      corteNaDobra: dobra?.id === 'dobra-centro-costas',
      dobra: pontosDobra.map(ajustar),
    };
  });
}
