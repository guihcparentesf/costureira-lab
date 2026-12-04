import { ESTILO } from '../../layout.mjs';
import { box, traco, txt } from '../../pdf.mjs';
import { guiaDeLinhasDoMolde } from './linhas-molde.mjs';

function medida(doc, esquerda, direita, y, rotulo) {
  const estilo = { cor: '#303f3a', largura: 0.2 };
  traco(doc, [[esquerda, y - 1], [esquerda, y], [direita, y], [direita, y - 1]], estilo);
  doc.fillColor(estilo.cor).font('Helvetica-Bold').fontSize(2.8)
    .text(rotulo, esquerda, y + 1, { width: direita - esquerda, align: 'center' });
}

export function desenharGuiaDeLinhas(doc, { x, y, w, h, lateral, aparoFrancesa }) {
  const guia = guiaDeLinhasDoMolde(lateral, { aparoFrancesa });
  const { distanciaDaBorda, margemAposProva, instrucoes } = guia;

  box(doc, x, y, w, h, '#f5f7f5');
  txt(doc, 'Onde cortar e onde costurar', x + 4, y + 2.8, { tamanho: 3.65, negrito: true });

  const larguraDesenho = 61;
  const tecidoX = x + 4;
  const tecidoY = y + 13;
  const tecidoH = 12;
  const xCostura = tecidoX + 8;
  const xCorte = tecidoX + larguraDesenho;
  const xAparo = distanciaDaBorda
    ? xCostura + (xCorte - xCostura) * guia.margemAposProvaMm / guia.distanciaDaBordaMm
    : xCostura + (xCorte - xCostura) * 0.62;

  box(doc, tecidoX, tecidoY, larguraDesenho, tecidoH, '#e3ede8');
  if (margemAposProva || !distanciaDaBorda) {
    box(doc, xAparo, tecidoY, xCorte - xAparo, tecidoH, '#f5e8d1');
    traco(doc, [[xAparo, tecidoY], [xAparo, tecidoY + tecidoH]], ESTILO.margemTecnica);
  }
  traco(doc, [[xCostura, tecidoY], [xCostura, tecidoY + tecidoH]], ESTILO.costura);
  traco(doc, [[xCorte, tecidoY], [xCorte, tecidoY + tecidoH]], ESTILO.corte);

  if (distanciaDaBorda) {
    medida(doc, xCostura, xCorte, y + 27, `${distanciaDaBorda} ${margemAposProva && !aparoFrancesa ? 'antes de aparar' : 'da borda'}`);
    if (margemAposProva) medida(doc, xCostura, xAparo, y + 32, `${margemAposProva}${aparoFrancesa ? ' técnica' : ' depois'}`);
    txt(doc, 'Chapa = placa de metal sob a agulha.', tecidoX, y + h - 4.4, { tamanho: 2.55 });
  } else {
    txt(doc, 'Desenho de exemplo', tecidoX, y + 29, { tamanho: 2.8 });
  }

  const xAmostra = xCorte + 5;
  const xTexto = xAmostra + 10;
  for (const [i, passo] of instrucoes.entries()) {
    const linhaY = y + 6 + i * 11.2;
    traco(doc, [[xAmostra, linhaY + 1.9], [xAmostra + 7, linhaY + 1.9]], ESTILO[passo.linha]);
    txt(doc, passo.titulo, xTexto, linhaY, { tamanho: 3, negrito: true });
    doc.fillColor('#303f3a').font('Helvetica').fontSize(2.85)
      .text(passo.texto, xTexto, linhaY + 4, { width: x + w - xTexto - 4, lineGap: 0.35 });
  }
}
