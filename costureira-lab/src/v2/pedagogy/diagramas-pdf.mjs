import { ESTILO } from '../../layout.mjs';
import { box, traco, txt } from '../../pdf.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/**
 * Desenha diagrama vetorial claro de 2 painéis (legível também em impressão P&B) mostrando:
 *  1) As 3 linhas do molde + guia real na chapa HD6805C (Prova c/ reserva vs Pós-aparo G7);
 *  2) Alinhavo à Máquina (4,0 mm sem retrocesso) vs Alinhavo à Mão (5–10 mm).
 */
export function desenharDiagramaReservasEAlinhavo(doc, {
  x = 15,
  y = 200,
  w = 180,
  h = 44,
  distanciaLateralCm = 2.0,
  margemTecnicaCm = 1.0,
  reservaCm = 1.0,
  resumoRegioes = 'Lat 2,0 cm | Ent 1,5 cm | Gancho 1,0 cm',
}) {
  const gap = 3.5;
  const wEsq = Math.round(w * 0.55 * 10) / 10;
  const xDir = x + wEsq + gap;
  const wDir = w - wEsq - gap;

  // Painel Esquerdo: 3 linhas do molde e distancia real na chapa
  box(doc, x, y, wEsq, h, '#f6f8f7');
  traco(doc, [[x, y], [x + wEsq, y], [x + wEsq, y + h], [x, y + h]], { cor: '#c7d3cf', largura: 0.25 }, true);
  txt(doc, '1. AS 3 LINHAS DO MOLDE & CHAPA (HD6805C)', x + 2.8, y + 2.2, { cor: '#164c44', tamanho: 2.55, negrito: true });

  const gx = x + 4;
  const gy = y + 11.2;
  const gh = Math.max(16, h - 18.8);
  const gw = 26;
  const xCorte = gx + gw;
  const xTec = gx + gw * 0.62;
  const xCost = gx + gw * 0.24;

  // Tecido nominal + faixa de reserva sombreada
  box(doc, gx, gy, xCost - gx, gh, '#e7f1ee');
  box(doc, xCost, gy, xTec - xCost, gh, '#f3f6f5');
  box(doc, xTec, gy, xCorte - xTec, gh, '#f8ebd6');

  // Três linhas bem distintas em P&B
  traco(doc, [[xCost, gy], [xCost, gy + gh]], ESTILO.costura);
  traco(doc, [[xTec, gy], [xTec, gy + gh]], ESTILO.margemTecnica);
  traco(doc, [[xCorte, gy], [xCorte, gy + gh]], ESTILO.corte);
  traco(doc, [[gx, gy], [xCorte, gy]], { cor: '#8a9996', largura: 0.2 });
  traco(doc, [[gx, gy + gh], [xCorte, gy + gh]], { cor: '#8a9996', largura: 0.2 });

  // Cota superior (prova com reserva)
  const yCota = gy - 1.3;
  traco(doc, [[xCost, yCota], [xCorte, yCota]], { cor: '#983e47', largura: 0.35 });
  txt(doc, `${fmt(distanciaLateralCm)} cm (prova)`, xCost + 1.0, gy - 4.0, { cor: '#983e47', tamanho: 2.05, negrito: true });

  // Legenda clara a direita do croqui
  const lx = xCorte + 3;
  const linhaLeg = (yy, tipo, rotulo, cor = '#243531', bold = false) => {
    traco(doc, [[lx, yy + 1.1], [lx + 7.5, yy + 1.1]], ESTILO[tipo]);
    txt(doc, rotulo, lx + 9.2, yy, { cor, tamanho: 2.25, negrito: bold });
  };
  linhaLeg(y + 9.5, 'corte', `CORTE (${fmt(distanciaLateralCm)} cm na prova)`, '#18242a', true);
  linhaLeg(y + 15.0, 'margemTecnica', `MARGEM PÓS-PROVA (${fmt(margemTecnicaCm)} cm · aparar só após G7)`, '#4d5f5b', false);
  linhaLeg(y + 20.5, 'costura', `COSTURA NOMINAL (agulha passa aqui!)`, '#164c44', true);

  box(doc, lx, y + 25.5, wEsq - (lx - x) - 2.5, 6.0, '#f8ebd6');
  txt(doc, `RESERVA +${fmt(reservaCm)} cm: NÃO encoste em fita de 1 cm na prova!`, lx + 1.2, y + 27.3, { cor: '#8c4b0e', tamanho: 2.05, negrito: true });

  txt(doc, `Por região (na prova): ${resumoRegioes}`, x + 2.8, y + h - 4.5, { cor: '#4d5f5b', tamanho: 2.1, negrito: true });

  // Painel Direito: Alinhavo a Maquina vs A Mao
  box(doc, xDir, y, wDir, h, '#f9f7f2');
  traco(doc, [[xDir, y], [xDir + wDir, y], [xDir + wDir, y + h], [xDir, y + h]], { cor: '#dcd4c4', largura: 0.25 }, true);
  txt(doc, '2. ALINHAVO: MÁQUINA 4,0 mm vs. MÃO', xDir + 2.8, y + 2.2, { cor: '#164c44', tamanho: 2.55, negrito: true });

  // Sub-bloco Máquina
  const mx = xDir + 3;
  const my = y + 8.5;
  box(doc, mx, my, wDir - 6, 13.0, '#eef5f2');
  txt(doc, 'A) MÁQUINA · Prova Reversível (Estágio 2)', mx + 1.8, my + 1.7, { cor: '#164c44', tamanho: 2.25, negrito: true });
  traco(doc, [[mx + 3, my + 6.8], [mx + wDir - 9, my + 6.8]], { cor: '#b83a4b', largura: 0.5, traco: [2.8, 1.8] });
  txt(doc, 'Tecla 1 · 4,0 mm · SEM retrocesso (puxe bobina p/ soltar)', mx + 1.8, my + 9.1, { cor: '#243531', tamanho: 2.02 });

  // Sub-bloco Mão
  const hy = y + 23.2;
  box(doc, mx, hy, wDir - 6, h - 25.5, '#fef6e6');
  txt(doc, 'B) À MÃO · Pontos 5–10 mm (linha contrastante)', mx + 1.8, hy + 1.6, { cor: '#8c4b0e', tamanho: 2.25, negrito: true });
  traco(doc, [[mx + 3, hy + 6.3], [mx + wDir - 9, hy + 6.3]], { cor: '#1f5ca8', largura: 0.45, traco: [4.2, 2.2] });
  txt(doc, 'Cruz gancho / curvas fluidas (5 mm)', mx + 1.8, hy + 8.4, { cor: '#462c0d', tamanho: 1.98 });
  txt(doc, 'Dobra interna cós/gola · Barra espelho (10 mm)', mx + 1.8, hy + 11.4, { cor: '#462c0d', tamanho: 1.98 });
}
