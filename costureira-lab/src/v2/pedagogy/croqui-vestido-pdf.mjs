import fs from 'node:fs';

const BORDA = '#c7d6d1';
const FUNDO_TITULO = '#eef4f2';
const VERDE = '#205b59';
const VINHO = '#a23444';
const COR_CORPO = '#f6efe8';
const TRACO_CORPO = '#7b8c88';
const COR_PECA = '#dfece8';
const TRACO_PECA = '#1f3632';
const DETALHE_COSTURA = '#8b2f3f';

function desenharBonecaBase(doc, cx, topY, s, { modo = 'frente', bracosAbertos = false }) {
  doc.save().lineWidth(0.24).strokeColor(TRACO_CORPO).fillColor(COR_CORPO);

  // Cabeça e pescoço
  doc.circle(cx, topY + 3.2 * s, 2.3 * s).fillAndStroke();
  doc.rect(cx - 0.8 * s, topY + 5.4 * s, 1.6 * s, 1.6 * s).fillAndStroke();

  // Cabelo nas costas (para distinguir imediatamente Frente vs. Costas)
  if (modo === 'costas') {
    doc.save().fillColor('#556562').circle(cx, topY + 3.3 * s, 2.25 * s).fill().restore();
  }

  // Torso interno (blusa neutra justa / pele)
  doc.moveTo(cx - 4.2 * s, topY + 7.4 * s)
    .lineTo(cx + 4.2 * s, topY + 7.4 * s)
    .lineTo(cx + 3.3 * s, topY + 14.5 * s)
    .lineTo(cx + 4.4 * s, topY + 19.5 * s)
    .lineTo(cx - 4.4 * s, topY + 19.5 * s)
    .lineTo(cx - 3.3 * s, topY + 14.5 * s)
    .closePath()
    .fillAndStroke();

  // Pernas
  doc.moveTo(cx - 4.1 * s, topY + 19.5 * s).lineTo(cx - 1.0 * s, topY + 19.5 * s).lineTo(cx - 1.3 * s, topY + 33.5 * s).lineTo(cx - 3.3 * s, topY + 33.5 * s).closePath().fillAndStroke();
  doc.moveTo(cx + 1.0 * s, topY + 19.5 * s).lineTo(cx + 4.1 * s, topY + 19.5 * s).lineTo(cx + 3.3 * s, topY + 33.5 * s).lineTo(cx + 1.3 * s, topY + 33.5 * s).closePath().fillAndStroke();

  // Braços
  if (bracosAbertos) {
    doc.moveTo(cx - 4.2 * s, topY + 7.6 * s).lineTo(cx - 12.2 * s, topY + 9.2 * s).lineTo(cx - 12.0 * s, topY + 11.1 * s).lineTo(cx - 4.0 * s, topY + 10.2 * s).closePath().fillAndStroke();
    doc.moveTo(cx + 4.2 * s, topY + 7.6 * s).lineTo(cx + 12.2 * s, topY + 9.2 * s).lineTo(cx + 12.0 * s, topY + 11.1 * s).lineTo(cx + 4.0 * s, topY + 10.2 * s).closePath().fillAndStroke();
  } else {
    doc.moveTo(cx - 4.2 * s, topY + 7.6 * s).lineTo(cx - 6.3 * s, topY + 18.8 * s).lineTo(cx - 4.7 * s, topY + 19.0 * s).lineTo(cx - 3.6 * s, topY + 10.5 * s).closePath().fillAndStroke();
    doc.moveTo(cx + 4.2 * s, topY + 7.6 * s).lineTo(cx + 6.3 * s, topY + 18.8 * s).lineTo(cx + 4.7 * s, topY + 19.0 * s).lineTo(cx + 3.6 * s, topY + 10.5 * s).closePath().fillAndStroke();
  }
  doc.restore();
}

function desenharPecaNaBoneca(doc, cx, topY, s, { tipoPeca, modo, bracosAbertos, modelo }) {
  doc.save().lineWidth(0.32).strokeColor(TRACO_PECA).fillColor(COR_PECA).lineJoin('round');

  if (tipoPeca === 'kimono') {
    const compCm = modelo?.entradas?.comprimentoCm ?? 78;
    const hemY = topY + Math.min(31.5, Math.max(21.0, (compCm / 78) * 26.2)) * s;
    const robe = modelo?.entradas?.estilo === 'robe_transpassado';

    // Corpo e mangas do kimono
    if (bracosAbertos) {
      doc.moveTo(cx - 1.9 * s, topY + 6.9 * s)
        .lineTo(cx - 10.6 * s, topY + 8.9 * s)
        .lineTo(cx - 9.8 * s, topY + 14.3 * s)
        .lineTo(cx - 5.1 * s, topY + 14.3 * s)
        .lineTo(cx - 5.2 * s, hemY)
        .lineTo(cx - (robe ? -0.4 : 0.9) * s, hemY)
        .lineTo(cx - (robe ? 0.5 : 0.9) * s, topY + 11.2 * s)
        .lineTo(cx, topY + 8.1 * s)
        .lineTo(cx + (robe ? 1.3 : 0.9) * s, topY + 11.2 * s)
        .lineTo(cx + (robe ? 1.4 : 0.9) * s, hemY)
        .lineTo(cx + 5.2 * s, hemY)
        .lineTo(cx + 5.1 * s, topY + 14.3 * s)
        .lineTo(cx + 9.8 * s, topY + 14.3 * s)
        .lineTo(cx + 10.6 * s, topY + 8.9 * s)
        .lineTo(cx + 1.9 * s, topY + 6.9 * s)
        .quadraticCurveTo(cx, topY + 8.2 * s, cx - 1.9 * s, topY + 6.9 * s)
        .closePath()
        .fillAndStroke();

      // Costura drop-shoulder em destaque
      doc.save().strokeColor(DETALHE_COSTURA).lineWidth(0.32).dash(1.2, { space: 0.9 });
      doc.moveTo(cx - 6.2 * s, topY + 7.9 * s).lineTo(cx - 5.1 * s, topY + 14.3 * s).stroke();
      doc.moveTo(cx + 6.2 * s, topY + 7.9 * s).lineTo(cx + 5.1 * s, topY + 14.3 * s).stroke();
      doc.restore();
    } else if (modo === 'costas') {
      doc.moveTo(cx - 2.0 * s, topY + 6.9 * s)
        .lineTo(cx - 6.8 * s, topY + 8.4 * s)
        .lineTo(cx - 8.2 * s, topY + 17.6 * s)
        .lineTo(cx - 5.0 * s, topY + 18.0 * s)
        .lineTo(cx - 5.2 * s, hemY)
        .lineTo(cx + 5.2 * s, hemY)
        .lineTo(cx + 5.0 * s, topY + 18.0 * s)
        .lineTo(cx + 8.2 * s, topY + 17.6 * s)
        .lineTo(cx + 6.8 * s, topY + 8.4 * s)
        .lineTo(cx + 2.0 * s, topY + 6.9 * s)
        .quadraticCurveTo(cx, topY + 7.6 * s, cx - 2.0 * s, topY + 6.9 * s)
        .closePath()
        .fillAndStroke();
      // Costuras laterais/ombros drop visíveis nas costas
      doc.save().strokeColor(DETALHE_COSTURA).lineWidth(0.24).dash(1.0, { space: 0.8 });
      doc.moveTo(cx - 5.2 * s, topY + 7.9 * s).lineTo(cx - 4.9 * s, topY + 14.0 * s).stroke();
      doc.moveTo(cx + 5.2 * s, topY + 7.9 * s).lineTo(cx + 4.9 * s, topY + 14.0 * s).stroke();
      doc.restore();
    } else {
      // Frente aberta ou robe
      // Metade esquerda
      doc.moveTo(cx - 1.9 * s, topY + 6.9 * s)
        .lineTo(cx - 6.8 * s, topY + 8.4 * s)
        .lineTo(cx - 8.2 * s, topY + 17.6 * s)
        .lineTo(cx - 5.0 * s, topY + 18.0 * s)
        .lineTo(cx - 5.2 * s, hemY)
        .lineTo(cx - (robe ? -0.8 : 0.8) * s, hemY)
        .lineTo(cx - (robe ? -0.5 : 0.8) * s, topY + 13.0 * s)
        .lineTo(cx - 1.9 * s, topY + 6.9 * s)
        .closePath()
        .fillAndStroke();
      // Metade direita
      doc.moveTo(cx + 1.9 * s, topY + 6.9 * s)
        .lineTo(cx + 6.8 * s, topY + 8.4 * s)
        .lineTo(cx + 8.2 * s, topY + 17.6 * s)
        .lineTo(cx + 5.0 * s, topY + 18.0 * s)
        .lineTo(cx + 5.2 * s, hemY)
        .lineTo(cx + 0.8 * s, hemY)
        .lineTo(cx + 0.8 * s, topY + 13.0 * s)
        .lineTo(cx + 1.9 * s, topY + 6.9 * s)
        .closePath()
        .fillAndStroke();
      // Faixa frontal contínua destacada
      doc.save().strokeColor(VERDE).lineWidth(0.32);
      doc.moveTo(cx - 1.45 * s, topY + 8.5 * s).lineTo(cx - 1.2 * s, hemY).stroke();
      doc.moveTo(cx + 1.45 * s, topY + 8.5 * s).lineTo(cx + 1.2 * s, hemY).stroke();
      doc.restore();
      if (modelo?.entradas?.incluirBolsos) {
        doc.rect(cx - 4.3 * s, hemY - 5.8 * s, 2.1 * s, 2.4 * s).stroke();
        doc.rect(cx + 2.2 * s, hemY - 5.8 * s, 2.1 * s, 2.4 * s).stroke();
      }
      if (robe || modelo?.entradas?.incluirFaixaCintura) {
        doc.save().fillColor(VERDE).rect(cx - 5.2 * s, topY + 14.3 * s, 10.4 * s, 1.0 * s).fill().restore();
      }
    }
  } else if (tipoPeca === 'short') {
    const legH = 26.8 * s;
    // Blusa neutra por cima até cintura para focar no shorts
    doc.save().fillColor('#ffffff').rect(cx - 4.0 * s, topY + 7.6 * s, 8.0 * s, 7.0 * s).fillAndStroke().restore();
    // Shorts solto
    const wQuad = bracosAbertos ? 5.6 * s : 5.0 * s;
    const wBoca = bracosAbertos ? 5.9 * s : 5.3 * s;
    doc.moveTo(cx - 4.3 * s, topY + 14.3 * s)
      .lineTo(cx + 4.3 * s, topY + 14.3 * s)
      .lineTo(cx + wQuad, topY + 19.6 * s)
      .lineTo(cx + wBoca, topY + legH)
      .lineTo(cx + 0.9 * s, topY + legH)
      .lineTo(cx, topY + 21.0 * s)
      .lineTo(cx - 0.9 * s, topY + legH)
      .lineTo(cx - wBoca, topY + legH)
      .lineTo(cx - wQuad, topY + 19.6 * s)
      .closePath()
      .fillAndStroke();
    // Cós com linha de elástico
    doc.save().fillColor('#cde1db').rect(cx - 4.3 * s, topY + 13.8 * s, 8.6 * s, 1.5 * s).fillAndStroke().restore();
    if (modo === 'costas') {
      doc.save().strokeColor(DETALHE_COSTURA).lineWidth(0.28).moveTo(cx, topY + 15.3 * s).lineTo(cx, topY + 21.0 * s).stroke().restore();
    }
  } else if (tipoPeca === 'blusinha') {
    const hemY = topY + 21.6 * s;
    const sleevesY = bracosAbertos ? topY + 11.4 * s : topY + 17.5 * s;
    const sleeveEndX = bracosAbertos ? 10.2 * s : 7.0 * s;
    doc.moveTo(cx - 1.8 * s, topY + 6.9 * s)
      .lineTo(cx - 4.5 * s, topY + 7.7 * s)
      .lineTo(cx - sleeveEndX, bracosAbertos ? topY + 8.7 * s : topY + 16.5 * s)
      .lineTo(cx - (sleeveEndX - 1.2 * s), sleevesY)
      .lineTo(cx - 4.2 * s, topY + 11.2 * s)
      .lineTo(cx - 4.7 * s, hemY)
      .quadraticCurveTo(cx, hemY + 1.0 * s, cx + 4.7 * s, hemY)
      .lineTo(cx + 4.2 * s, topY + 11.2 * s)
      .lineTo(cx + (sleeveEndX - 1.2 * s), sleevesY)
      .lineTo(cx + sleeveEndX, bracosAbertos ? topY + 8.7 * s : topY + 16.5 * s)
      .lineTo(cx + 4.5 * s, topY + 7.7 * s)
      .lineTo(cx + 1.8 * s, topY + 6.9 * s)
      .quadraticCurveTo(cx, modo === 'costas' ? topY + 7.5 * s : topY + 8.9 * s, cx - 1.8 * s, topY + 6.9 * s)
      .closePath()
      .fillAndStroke();
    if (modo !== 'costas') {
      doc.save().strokeColor(VERDE).lineWidth(0.24).moveTo(cx, topY + 8.2 * s).lineTo(cx, hemY + 0.3 * s).stroke();
      for (const yB of [10.4, 13.4, 16.4, 19.4]) doc.circle(cx, topY + yB * s, 0.38 * s).fill(DETALHE_COSTURA);
      doc.restore();
    }
  } else {
    // Vestido midi gola alta + manga inteiriça + fenda
    const hemY = topY + 30.8 * s;
    const armOut = bracosAbertos ? 10.6 * s : 7.5 * s;
    doc.moveTo(cx - 1.6 * s, topY + 6.0 * s)
      .lineTo(cx - 4.6 * s, topY + 7.6 * s)
      .lineTo(cx - armOut, bracosAbertos ? topY + 8.8 * s : topY + 15.2 * s)
      .lineTo(cx - (armOut - 1.0 * s), bracosAbertos ? topY + 12.2 * s : topY + 16.4 * s)
      .quadraticCurveTo(cx - 4.3 * s, topY + 11.8 * s, cx - 4.2 * s, topY + 14.5 * s)
      .lineTo(cx - 5.4 * s, hemY)
      .lineTo(cx + 5.4 * s, hemY)
      .lineTo(cx + 4.2 * s, topY + 14.5 * s)
      .quadraticCurveTo(cx + 4.3 * s, topY + 11.8 * s, cx + (armOut - 1.0 * s), bracosAbertos ? topY + 12.2 * s : topY + 16.4 * s)
      .lineTo(cx + armOut, bracosAbertos ? topY + 8.8 * s : topY + 15.2 * s)
      .lineTo(cx + 4.6 * s, topY + 7.6 * s)
      .lineTo(cx + 1.6 * s, topY + 6.0 * s)
      .closePath()
      .fillAndStroke();
    // Gola alta e faixa na cintura
    doc.save().fillColor('#cde1db').rect(cx - 1.5 * s, topY + 5.8 * s, 3.0 * s, 1.3 * s).fillAndStroke().restore();
    doc.save().fillColor(VERDE).rect(cx - 4.3 * s, topY + 14.2 * s, 8.6 * s, 0.95 * s).fill().restore();
    if (modo !== 'costas') {
      doc.save().strokeColor(DETALHE_COSTURA).lineWidth(0.32).moveTo(cx, topY + 7.1 * s).lineTo(cx, topY + 10.6 * s).stroke().restore();
    }
  }
  doc.restore();
}

/**
 * Desenha o bloco visual do "Croqui do Modelo Vestido (Frente · Costas · Braços Abertos)" na Página 1 dos moldes A4.
 */
export function desenharCroquiModeloVestido(doc, {
  tipoPeca = 'kimono',
  x,
  y,
  w,
  h,
  modelo = null,
  imagemPath = null,
}) {
  doc.save();
  doc.roundedRect(x, y, w, h, 2.2).fillColor('#ffffff').fill();
  doc.roundedRect(x, y, w, h, 2.2).lineWidth(0.35).strokeColor(BORDA).stroke();
  doc.roundedRect(x + 0.4, y + 0.4, w - 0.8, 5.4, 1.6).fillColor(FUNDO_TITULO).fill();
  const titleFont = w < 100 ? 2.25 : 2.65;
  doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(titleFont)
    .text('CROQUI DO MODELO VESTIDO · FRENTE · COSTAS · BRAÇOS ABERTOS', x + 2.0, y + (w < 100 ? 2.1 : 1.9), { width: w - 4.0, lineBreak: false });

  const areaTop = y + 6.4;
  const areaH = h - 12.2;
  let usouImagem = false;

  if (imagemPath && fs.existsSync(imagemPath)) {
    try {
      const imgBuf = fs.readFileSync(imagemPath);
      const mime = (imgBuf[0] === 0xff && imgBuf[1] === 0xd8) ? 'image/jpeg' : 'image/png';
      const dataUri = `data:${mime};base64,${imgBuf.toString('base64')}`;
      doc.image(dataUri, x + 2, areaTop, {
        fit: [w - 4, areaH + 2.5],
        align: 'center',
        valign: 'center',
      });
      usouImagem = true;
    } catch {
      usouImagem = false;
    }
  }

  if (!usouImagem) {
    const s = Math.min(areaH / 36.5, (w / 3) / 26);
    const poses = [
      { rotulo: 'FRENTE', cx: x + w * 0.17, modo: 'frente', bracosAbertos: false },
      { rotulo: 'COSTAS', cx: x + w * 0.49, modo: 'costas', bracosAbertos: false },
      { rotulo: 'BRAÇOS ABERTOS', cx: x + w * 0.82, modo: 'frente', bracosAbertos: true },
    ];
    for (const pose of poses) {
      desenharBonecaBase(doc, pose.cx, areaTop + 0.4, s, pose);
      desenharPecaNaBoneca(doc, pose.cx, areaTop + 0.4, s, {
        tipoPeca,
        modo: pose.modo,
        bracosAbertos: pose.bracosAbertos,
        modelo,
      });
      doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(2.15)
        .text(pose.rotulo, pose.cx - w * 0.15, y + h - 5.1, { width: w * 0.30, align: 'center', lineBreak: false });
    }
  }

  const notaRodape = usouImagem
    ? 'Referência visual do caimento pretendido (não substitui prova física G7).'
    : 'Croqui ilustrativo P&B do modelo vestido (não substitui prova física G7).';
  doc.fillColor('#556863').font('Helvetica').fontSize(1.95)
    .text(notaRodape, x + 2, y + h - 2.3, { width: w - 4, align: 'right', lineBreak: false });
  doc.restore();
}
