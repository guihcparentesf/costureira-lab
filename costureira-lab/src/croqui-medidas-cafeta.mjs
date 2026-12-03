import { box, paragrafo, traco, txt } from './pdf.mjs';

const VERDE = '#205b50';
const VINHO = '#8b3940';
const CINZA = '#43585a';
const PAPEL = '#f5f3ec';
const fmt = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' cm';

function setaMedida(doc, a, b, cor, duasPontas = true) {
  traco(doc, [a, b], { cor: '#ffffff', largura: 1 });
  traco(doc, [a, b], { cor, largura: .48 });
  const ponteira = (p, outro) => {
    const dx = outro[0] - p[0];
    const dy = outro[1] - p[1];
    const tamanho = Math.hypot(dx, dy);
    const ux = dx / tamanho;
    const uy = dy / tamanho;
    traco(doc, [[p[0] + 2.1 * ux - uy, p[1] + 2.1 * uy + ux], p,
      [p[0] + 2.1 * ux + uy, p[1] + 2.1 * uy - ux]], { cor, largura: .56 });
  };
  ponteira(a, b);
  if (duasPontas) ponteira(b, a);
}

function etiqueta(doc, x, y, titulo, valor, cor) {
  box(doc, x, y, 34, 13.5, '#fffefa');
  txt(doc, titulo, x + 2, y + 2, { cor: CINZA, tamanho: 3.15 });
  txt(doc, valor, x + 2, y + 6.3, { cor, tamanho: 4.1, negrito: true });
}

export function desenharMedidasCorpoCafeta(doc, imagem, entradas) {
  doc.image(imagem, 12, 58, { width: 186, height: 124 });
  const pontos = [
    {
      titulo: 'Contorno da cabeça', valor: entradas.cabecaCm, caixaY: 62,
      faixa: [[52, 66.5], [57, 65.7], [65, 66.5]],
      detalhe: 'Passe a fita pela parte mais larga da cabeça. Esse é o contorno usado para conferir se o decote passa.',
    },
    {
      titulo: 'Volta do busto', valor: entradas.bustoCm, caixaY: 84,
      faixa: [[48.7, 90], [57.5, 91], [67.7, 90]],
      detalhe: 'Passe a fita pela parte mais cheia do busto, mantendo-a nivelada nas costas. Essa medida entra no cálculo da largura.',
    },
    {
      titulo: 'Volta do quadril', valor: entradas.quadrilCm, caixaY: 106,
      faixa: [[45.7, 112], [57.5, 113], [69.2, 112]],
      detalhe: 'Passe a fita na parte mais larga do quadril. O traçado usa a maior volta entre busto e quadril.',
    },
  ];
  for (const [i, item] of pontos.entries()) {
    const [inicial, , final] = item.faixa;
    traco(doc, item.faixa, { cor: '#ffffff', largura: 1.28 });
    traco(doc, item.faixa, { cor: VINHO, largura: .75 });
    traco(doc, [[46, item.caixaY + 7], inicial], { cor: VINHO, largura: .55 });
    traco(doc, [[final[0], final[1] - 1.6], [final[0], final[1] + 1.6]], { cor: VINHO, largura: .55 });
    etiqueta(doc, 13, item.caixaY, item.titulo, fmt(item.valor), VINHO);
    const y = 193 + i * 25;
    txt(doc, item.titulo + ' · ' + fmt(item.valor), 12, y, { tamanho: 4, negrito: true, cor: VINHO });
    paragrafo(doc, item.detalhe, 12, y + 6.3, 181);
  }
}

export function desenharMedidasTracadoCafeta(doc, modelo, entradas) {
  const { pecas, medidas, consumo } = modelo;
  const frente = pecas[0];
  const linha = frente.linha;
  const espelho = linha.slice(1, -1).toReversed().map(([x, y]) => [-x, y]);
  const converter = ([x, y]) => [104 + .103 * x, 72 + .103 * y];
  const contorno = [...linha, ...espelho].map(converter);
  const caminho = contorno.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ') + ' Z';
  doc.path(caminho).fillAndStroke('#e3eee6', VERDE);
  const [centroDecote, altoDoOmbro] = frente.marcas[0].pontos;
  const alturaDecoteCostas = pecas[1].marcas[0].pontos[0][1] / 10;
  const [extremo, baseDaBoca] = frente.marcas[2].pontos;
  const [xa, ya] = converter(altoDoOmbro);
  const [xm, ym] = converter(extremo);
  const [, ybaixo] = converter(baseDaBoca);
  const [, yv] = converter(centroDecote);
  const [, ybarra] = converter([0, entradas.comprimentoCm * 10]);
  const alturaQuadril = converter([0, medidas.alturaReferenciaQuadrilMm])[1];
  const meiaVoltaNaFrente = medidas.voltaQuadrilCm / 4 * 10 * .103;
  const pontoBarraX = converter(frente.marcas[4].pontos[0])[0];

  // Traceje a costura do decote sobre o contorno para mostrar onde a fita passa.
  traco(doc, [[104 - (xa - 104), ya], [104, yv], [xa, ya]], { cor: VINHO, largura: .8 });
  traco(doc, [[104, yv], [104, ybarra]], { cor: '#8da99e', largura: .35, traco: [2, 2] });

  setaMedida(doc, [xa, 61], [xm, 61], VERDE);
  traco(doc, [[xa, 62], [xa, ya]], { cor: VERDE, largura: .35 });
  traco(doc, [[xm, 62], [xm, ym]], { cor: VERDE, largura: .35 });
  etiqueta(doc, 124, 44, 'Alcance da manga', fmt(entradas.mangaDesdeDecoteCm), VERDE);

  setaMedida(doc, [91, ya], [91, ybarra], VERDE);
  etiqueta(doc, 53, 145, 'Ombro até a barra', fmt(entradas.comprimentoCm), VERDE);

  setaMedida(doc, [123, ya], [123, yv], VINHO);
  etiqueta(doc, 127, 96, 'Profundidade do V', fmt(entradas.decoteFrenteCm), VINHO);

  setaMedida(doc, [173, ym], [173, ybaixo], VERDE);
  traco(doc, [[xm, ym], [173, ym]], { cor: VERDE, largura: .33 });
  traco(doc, [[xm, ybaixo], [173, ybaixo]], { cor: VERDE, largura: .33 });
  etiqueta(doc, 164, 108, 'Volta da boca', fmt(medidas.aberturaMangaCm), VERDE);

  setaMedida(doc, [104 - meiaVoltaNaFrente, alturaQuadril], [104 + meiaVoltaNaFrente, alturaQuadril], VERDE);
  etiqueta(doc, 107, alturaQuadril + 2.2, 'Volta no quadril', fmt(medidas.voltaQuadrilCm), VERDE);
  traco(doc, [[91, ybarra], [pontoBarraX, ybarra]], { cor: VERDE, largura: .35 });

  box(doc, 12, 199, 186, 74, PAPEL);
  txt(doc, 'O que o traçado usa e o que a roupa terá', 17, 204, { tamanho: 4.25, cor: VERDE, negrito: true });
  paragrafo(doc, 'A maior volta do corpo é ' + fmt(Math.max(entradas.bustoCm, entradas.quadrilCm)) +
    '. A base do traçado soma ' + fmt(medidas.folgaBaseCm) + ' a essa volta. A lateral abre até a barra, por isso a volta prevista no quadril da peça é ' +
    fmt(medidas.voltaQuadrilCm) + '.', 17, 214, 174);
  paragrafo(doc, 'O decote mede ' + fmt(altoDoOmbro[0] * 2 / 10) + ' de um ombro ao outro, ' + fmt(alturaDecoteCostas) +
    ' de profundidade atrás e ' + fmt(medidas.decoteCm) + ' ao redor. Confira a passagem da cabeça com a fita antes de cortar.', 17, 235, 174);
  paragrafo(doc, 'O alcance da manga é horizontal, do encontro entre ombro e decote até a ponta. A boca e o quadril são voltas completas. O encaixe prevê ' +
    fmt(consumo.larguraUtilCm) + ' de largura útil de tecido.', 17, 255, 174);
}
