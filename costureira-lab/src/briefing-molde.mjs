export const PAGINA_BRIEFING = 2;

const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
export const cotaCm = n => `${fmt.format(n)} cm`;

export function desenharBriefingMolde(doc, briefing) {
  let y = 49;
  for (const [titulo, texto] of [
    ['Peça, caimento e acabamento visível', briefing.peca],
    ['Medidas que orientam o molde', briefing.medidas],
    ['Tecido, largura, consumo e aviamentos', briefing.materiais],
    ['Como preparar e cortar', briefing.corte],
    ['Como serão feitas as uniões', briefing.costura],
    ['O que conferir na prova', briefing.prova],
    ['O que confirmar antes de avançar', briefing.pendencias],
  ]) {
    doc.fillColor('#254653').font('Helvetica-Bold').fontSize(4.2)
      .text(titulo, 12, y, { lineBreak: false });
    const estilo = { width: 186, lineGap: 0.85 };
    doc.fillColor('#18242a').font('Helvetica').fontSize(3.85);
    const altura = doc.heightOfString(texto, estilo);
    if (y + 7 + altura > 279) throw new Error(`O briefing ultrapassa a página na seção “${titulo}”.`);
    doc.text(texto, 12, y + 7, estilo);
    y += 13 + altura;
  }
}
