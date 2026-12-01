import { caixa } from '../../../geometria.mjs';

/**
 * Gera a prancha 07-benchmark-blusinha.svg sobrepondo a Frente e Costas da Blusinha
 * do Costureira Lab contra os blocos MIT reais do FreeSewing (@freesewing/bella & @freesewing/breanna).
 */
export function benchmarkFormasReaisBlusinhaSvg(modelo) {
  const bench = modelo.benchmarkFreeSewing;
  const f = modelo.pecas[0];
  const c = modelo.pecas[1];

  const boxF = caixa(f.linha);
  const boxC = caixa(c.linha);
  const bF = bench?.bella?.frente?.contornoSeamMm ?? [];
  const bC = bench?.bella?.costas?.contornoSeamMm ?? [];
  const rF = bench?.breanna?.frente?.contornoSeamMm ?? [];
  const rC = bench?.breanna?.costas?.contornoSeamMm ?? [];

  const allPts = [...f.linha, ...c.linha, ...bF, ...bC, ...rF, ...rC];
  const minY = Math.min(...allPts.map(p => p[1]), -20);
  const maxY = Math.max(...allPts.map(p => p[1]), 620);
  const maxW = Math.max(boxF.direita - boxF.x, boxC.direita - boxC.x, 300);

  const wSvg = 1080;
  const hSvg = 740;
  const sc = Math.min(360 / maxW, 470 / Math.max(100, maxY - minY));

  const toPath = (pts, cx, y0) => {
    if (!pts || !pts.length) return '';
    return 'M ' + pts.map(([x, y]) => `${(cx + x * sc).toFixed(1)},${(y0 + (y - minY) * sc).toFixed(1)}`).join(' L ');
  };

  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const comp = bench?.resumoComparativo ?? {};
  const m = modelo.medidas;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wSvg} ${hSvg}" width="${wSvg}" height="${hSvg}">
  <rect width="${wSvg}" height="${hSvg}" fill="#fbf9f4"/>
  <text x="36" y="38" font-family="Georgia,serif" font-size="22" font-weight="bold" fill="#164c44">07 · Benchmark Real da Blusinha — Costureira Lab v2 vs FreeSewing Bella &amp; Breanna (MIT)</text>
  <text x="36" y="61" font-family="Segoe UI,sans-serif" font-size="13" fill="#566864">Sobrepondo metade da Frente e das Costas (cava, ombro, decote e largura de busto) em escala unificada.</text>

  <rect x="36" y="76" width="1008" height="40" rx="8" fill="#ffffff" stroke="#ded6c6"/>
  <line x1="56" y1="96" x2="102" y2="96" stroke="#164c44" stroke-width="3.2"/>
  <text x="110" y="100" font-family="Segoe UI,sans-serif" font-size="12.5" font-weight="bold" fill="#164c44">Costureira Lab v2 (linha nominal)</text>
  <line x1="345" y1="96" x2="391" y2="96" stroke="#c86836" stroke-width="2" stroke-dasharray="4 3"/>
  <text x="399" y="100" font-family="Segoe UI,sans-serif" font-size="12.5" font-weight="bold" fill="#9a451c">Lab v2 (corte c/ reserva +1 cm)</text>
  <line x1="635" y1="96" x2="681" y2="96" stroke="#1f5ca8" stroke-width="2.2" stroke-dasharray="7 4"/>
  <text x="689" y="100" font-family="Segoe UI,sans-serif" font-size="12.5" font-weight="bold" fill="#1f5ca8">FreeSewing Bella</text>
  <line x1="835" y1="96" x2="881" y2="96" stroke="#9e5a10" stroke-width="2.2" stroke-dasharray="2 4"/>
  <text x="889" y="100" font-family="Segoe UI,sans-serif" font-size="12.5" font-weight="bold" fill="#9e5a10">FreeSewing Breanna</text>

  <g>
    <text x="90" y="148" font-family="Georgia,serif" font-size="16" font-weight="bold" fill="#182724">METADE DA FRENTE</text>
    <path d="${toPath(f.corte, 90, 175)} Z" fill="none" stroke="#c86836" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="${toPath(f.linha, 90, 175)} Z" fill="rgba(22,76,68,0.06)" stroke="#164c44" stroke-width="2.8"/>
    <path d="${toPath(bF, 90, 175)}" fill="none" stroke="#1f5ca8" stroke-width="2.1" stroke-dasharray="7 4"/>
    <path d="${toPath(rF, 90, 175)}" fill="none" stroke="#9e5a10" stroke-width="2.1" stroke-dasharray="2 4"/>
  </g>

  <g>
    <text x="560" y="148" font-family="Georgia,serif" font-size="16" font-weight="bold" fill="#182724">METADE DAS COSTAS</text>
    <path d="${toPath(c.corte, 560, 175)} Z" fill="none" stroke="#c86836" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="${toPath(c.linha, 560, 175)} Z" fill="rgba(22,76,68,0.06)" stroke="#164c44" stroke-width="2.8"/>
    <path d="${toPath(bC, 560, 175)}" fill="none" stroke="#1f5ca8" stroke-width="2.1" stroke-dasharray="7 4"/>
    <path d="${toPath(rC, 560, 175)}" fill="none" stroke="#9e5a10" stroke-width="2.1" stroke-dasharray="2 4"/>
  </g>

  <rect x="36" y="622" width="1008" height="92" rx="10" fill="#eef5f2" stroke="#b9d6ce"/>
  <text x="54" y="647" font-family="Segoe UI,sans-serif" font-size="13.5" font-weight="bold" fill="#164c44">Confronto Quantitativo (Corpinho Plano + Reservas)</text>
  <text x="54" y="670" font-family="Segoe UI,sans-serif" font-size="12.5" fill="#182724">${esc(`Lab v2: Busto acabado ${fmt(m.bustoCm)} cm · Prof. Cava ${fmt(m.profundidadeCavaCm)} cm · Embebimento Manga +${fmt(modelo.encaixesMm.embebimentoTotal / 2)} mm/face · Reserva lateral +${fmt(m.reservaLateralCm)} cm`)}</text>
  <text x="54" y="692" font-family="Segoe UI,sans-serif" font-size="12.5" fill="#1f5ca8">${esc(`FreeSewing Bella v4.10.2: 1/4 Frente ${fmt((comp.bellaLarguraFrenteMm ?? 0) / 10)} cm · 1/4 Costas ${fmt((comp.bellaLarguraCostasMm ?? 0) / 10)} cm · Ombro ${fmt((comp.bellaOmbroFrenteMm ?? 0) / 10)} cm`)}</text>
</svg>`;
}
