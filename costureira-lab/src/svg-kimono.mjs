import { caixa, d } from './geometria.mjs';

const esc = t => String(t)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const VERDE = '#164c44';
const VINHO = '#a23444';
const TEXTO = '#18242a';
const SUB = '#52656b';

const texto = (x, y, t, size, cor = TEXTO, peso = 'normal', ancora = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${cor}" font-weight="${peso}" text-anchor="${ancora}">${esc(t)}</text>`;

const linha = (ps, { cor, largura, traco }, fechar = false, fill = 'none') =>
  `<path d="${d(ps, fechar)}" fill="${fill}" stroke="${cor}" stroke-width="${largura}"${traco ? ` stroke-dasharray="${traco.join(' ')}"` : ''}/>`;

function cota(x1, y1, x2, y2, rotulo, dx = 0, dy = 0, cor = VERDE) {
  const mx = (x1 + x2) / 2 + dx;
  const my = (y1 + y2) / 2 + dy;
  return [
    linha([[x1, y1], [x2, y2]], { cor, largura: 1.4 }),
    `<circle cx="${x1}" cy="${y1}" r="2.3" fill="${cor}"/>`,
    `<circle cx="${x2}" cy="${y2}" r="2.3" fill="${cor}"/>`,
    `<rect x="${mx - 42}" y="${my - 9}" width="84" height="15" rx="3" fill="#ffffff" fill-opacity="0.92"/>`,
    texto(mx, my + 2, rotulo, 11, cor, 'bold', 'middle'),
  ].join('\n');
}

export function desenhoTecnicoKimonoSvg(modelo, id) {
  const { medidas: m, entradas: e, statusMolde } = modelo;
  const [costas, frente, manga] = modelo.pecas;
  const boxC = caixa(costas.linha);
  const sc = Math.min(0.48, 360 / (boxC.baixo - boxC.y), 230 / (boxC.direita - boxC.x));
  const faixaPx = m.larguraFaixaFrontalCm * 10 * sc;

  const w = 1080;
  const h = 760;
  const y0 = 155;

  const trPts = (pts, ox, espelharX = false) =>
    pts.map(([x, y]) => [ox + (espelharX ? -x : x) * sc, y0 + y * sc]);

  const fEsqPts = trPts(frente.linha, 300 - faixaPx * 1.1, true);
  const fDirPts = trPts(frente.linha, 300 + faixaPx * 1.1, false);
  const cPtsEsq = trPts(costas.linha, 780, true);
  const cPtsDir = trPts(costas.linha, 780, false);

  const compPx = m.comprimentoCm * 10 * sc;
  const ombF = trPts(frente.bordas.ombro, 300 + faixaPx * 1.1, false);
  const axF = ombF[1];
  const corStatus = e.demo ? VINHO : VERDE;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="Segoe UI, Arial, sans-serif">
  <rect width="${w}" height="${h}" fill="#ffffff"/>
  <rect x="28" y="24" width="${w - 56}" height="82" rx="10" fill="#f2f6f4" stroke="#cfe0db"/>
  ${texto(48, 52, `03 · Desenho Técnico · Kimono Drop-Shoulder (${id})`, 20, VERDE, 'bold')}
  ${texto(48, 74, `Estilo: ${e.estilo === 'robe_transpassado' ? 'Robe c/ Transpasse' : 'Cardigã Aberto c/ Faixa Contínua'} · Tecido: ${e.tecido}`, 12.5, SUB)}
  ${texto(48, 92, `${statusMolde} | Reservas: +${fmt(m.reservaLateralCm)} cm lat · +${fmt(m.reservaBarraCm)} cm barra · +${fmt(m.reservaFaixaCm)} cm faixa`, 11.5, corStatus, 'bold')}

  ${texto(300, 134, 'VISTA FRONTAL (C/ FAIXA CONTÍNUA)', 14, VERDE, 'bold', 'middle')}
  ${linha(fEsqPts, { cor: TEXTO, largura: 2 }, true, '#f7faf9')}
  ${linha(fDirPts, { cor: TEXTO, largura: 2 }, true, '#f7faf9')}
  <rect x="${(300 - faixaPx * 1.08).toFixed(1)}" y="${(y0 + 18).toFixed(1)}" width="${(faixaPx * 0.96).toFixed(1)}" height="${(compPx - 18).toFixed(1)}" fill="#e5f0ed" stroke="${VERDE}" stroke-width="1.6"/>
  <rect x="${(300 + faixaPx * 0.12).toFixed(1)}" y="${(y0 + 18).toFixed(1)}" width="${(faixaPx * 0.96).toFixed(1)}" height="${(compPx - 18).toFixed(1)}" fill="#e5f0ed" stroke="${VERDE}" stroke-width="1.6"/>
  ${cota(axF[0] + 18, y0, axF[0] + 18, y0 + compPx, `Comp ${fmt(m.comprimentoCm)} cm`, 42, 0)}
  ${cota(ombF[0][0], ombF[0][1] - 24, ombF[1][0], ombF[1][1] - 24, `Drop +${fmt(m.dropOmbroAlemAcrCm)} cm`, 0, -14, VINHO)}

  ${texto(780, 134, 'VISTA TRASEIRA (COSTAS NA DOBRA)', 14, VERDE, 'bold', 'middle')}
  ${linha([...cPtsEsq.slice().reverse(), ...cPtsDir], { cor: TEXTO, largura: 2 }, true, '#f7faf9')}
  ${cota(780 - m.meiaLarguraCostasCm * 10 * sc, y0 + compPx + 24, 780 + m.meiaLarguraCostasCm * 10 * sc, y0 + compPx + 24, `Volta c/ faixa ${fmt(m.voltaTotalComFaixaCm)} cm`, 0, 16)}

  <rect x="28" y="620" width="${w - 56}" height="114" rx="10" fill="#eef5f2" stroke="#b9d6ce"/>
  ${texto(48, 648, 'Medidas Principais da Peça Pronta (Linha Nominal)', 14, VERDE, 'bold')}
  ${texto(48, 672, `Busto/Quadril base: ${fmt(m.bustoCm)} / ${fmt(m.quadrilCm)} cm · Folga aplicada: +${fmt(m.folgaCorpoCm)} cm · Volta pronta total: ${fmt(m.voltaTotalComFaixaCm)} cm`, 12.5, TEXTO)}
  ${texto(48, 694, `Manga Drop (da costura caída): ${fmt(m.comprimentoMangaDoOmbroCm)} cm · Cava total: ${fmt(m.aberturaCavaTotalCm)} cm · Punho: ${fmt(m.aberturaPunhoCm)} cm · Faixa pronta: ${fmt(m.larguraFaixaFrontalCm)} cm`, 12.5, TEXTO)}
  ${texto(48, 716, `Cabeça da manga plana (embebimento 0 mm) · Corte com +${fmt(m.reservaLateralCm)} cm lateral/sob-manga, +${fmt(m.reservaOmbroCm)} cm ombro, +${fmt(m.reservaBarraCm)} cm barra, +${fmt(m.reservaFaixaCm)} cm faixa`, 12, SUB)}
</svg>`;
}

export function ondeMedirKimonoSvg(modelo, id) {
  const { medidas: m, medidasEstimadas = [] } = modelo;
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 620" width="980" height="620" font-family="Segoe UI, Arial, sans-serif">
  <rect width="980" height="620" fill="#fbf9f4"/>
  ${texto(36, 42, `05 · Onde Medir no Corpo p/ Kimono (${id})`, 20, VERDE, 'bold')}
  ${texto(36, 65, 'Fita métrica nivelada sem apertar · Use o maior valor entre busto e quadril como base de vestibilidade', 13, SUB)}

  <!-- Silhueta didática simplificada -->
  <g transform="translate(80, 95)">
    <rect x="0" y="0" width="380" height="480" rx="12" fill="#ffffff" stroke="#d5ddd9"/>
    <ellipse cx="190" cy="60" rx="26" ry="30" fill="#f3e5d8" stroke="#52656b" stroke-width="1.5"/>
    <path d="M 164,84 L 115,108 L 80,255 L 118,262 L 138,162 L 136,410 L 244,410 L 242,162 L 262,262 L 300,255 L 265,108 L 216,84 Z" fill="#e9f1ee" stroke="#205b59" stroke-width="2"/>
    <line x1="130" y1="168" x2="250" y2="168" stroke="${VINHO}" stroke-width="2.8"/>
    ${texto(258, 172, `Busto: ${fmt(m.bustoCm)} cm`, 12.5, VINHO, 'bold')}
    <line x1="132" y1="226" x2="248" y2="226" stroke="#1f5ca8" stroke-width="2.2" stroke-dasharray="4 3"/>
    ${texto(258, 230, `Cintura: ${fmt(m.cinturaCm)} cm`, 12, '#1f5ca8', 'bold')}
    <line x1="126" y1="285" x2="254" y2="285" stroke="${VINHO}" stroke-width="2.8"/>
    ${texto(258, 289, `Quadril: ${fmt(m.quadrilCm)} cm`, 12.5, VINHO, 'bold')}
    <line x1="108" y1="112" x2="108" y2="410" stroke="#9e5a10" stroke-width="2.4" stroke-dasharray="5 3"/>
    ${texto(18, 290, `Comp: ${fmt(m.comprimentoCm)} cm`, 12, '#9e5a10', 'bold')}
    <line x1="252" y1="120" x2="288" y2="252" stroke="${VERDE}" stroke-width="2.4"/>
    ${texto(256, 200, `Manga: ${fmt(m.comprimentoMangaDoOmbroCm)} cm`, 11.5, VERDE, 'bold')}
  </g>

  <g transform="translate(490, 95)">
    <rect x="0" y="0" width="450" height="480" rx="12" fill="#ffffff" stroke="#d5ddd9"/>
    ${texto(24, 38, 'Guia Rápido das Medidas no Kimono', 16, VERDE, 'bold')}
    ${texto(24, 74, `1. Busto (${fmt(m.bustoCm)} cm) e Quadril (${fmt(m.quadrilCm)} cm):`, 13, TEXTO, 'bold')}
    ${texto(24, 94, '   Fita horizontal sem prender a respiração. O maior define a folga base.', 12, SUB)}
    ${texto(24, 132, `2. Comprimento (${fmt(m.comprimentoCm)} cm):`, 13, TEXTO, 'bold')}
    ${texto(24, 152, '   Do ponto alto do ombro (ao lado do pescoço) reto até a altura desejada.', 12, SUB)}
    ${texto(24, 190, `3. Manga Drop (${fmt(m.comprimentoMangaDoOmbroCm)} cm a partir da costura caída):`, 13, TEXTO, 'bold')}
    ${texto(24, 210, `   Como o ombro já cai +${fmt(m.dropOmbroAlemAcrCm)} cm além do osso, ${fmt(m.comprimentoMangaDoOmbroCm)} cm alcançam 7/8–longa.`, 12, SUB)}
    ${texto(24, 248, `4. Abertura do Punho (${fmt(m.aberturaPunhoCm)} cm total):`, 13, TEXTO, 'bold')}
    ${texto(24, 268, '   Volta desejada na boca da manga. Dica: meça uma blusa soltinha que goste.', 12, SUB)}
    ${texto(24, 306, 'Status das Medidas Secundárias:', 13, medidasEstimadas.length ? VINHO : VERDE, 'bold')}
    ${medidasEstimadas.slice(0, 4).map((txtEst, i) => texto(24, 330 + i * 22, `• ${txtEst}`, 11.5, TEXTO)).join('\n') || texto(24, 330, '• Todas as medidas corporais confirmadas.', 12, VERDE)}
  </g>
</svg>`;
}

export function planoDeCorteKimonoSvg(modelo, id) {
  const pc = modelo.planoCorte;
  const largMm = pc.larguraUtilTecidoCm * 10;
  const compMm = pc.consumoMinimoCm * 10;
  const wSvg = 1060;
  const hSvg = 720;
  const sc = Math.min(820 / compMm, 440 / largMm);
  const ox = 85;
  const oy = 145;
  const rectW = compMm * sc;
  const rectH = largMm * sc;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wSvg} ${hSvg}" width="${wSvg}" height="${hSvg}" font-family="Segoe UI, Arial, sans-serif">
  <rect width="${wSvg}" height="${hSvg}" fill="#ffffff"/>
  ${texto(36, 40, `06 · Plano de Corte c/ Reservas de Iniciante (${id})`, 20, VERDE, 'bold')}
  ${texto(36, 64, `Tecido: ${modelo.entradas.tecido} · Largura útil: ${pc.larguraUtilTecidoCm} cm · Consumo mínimo: ${pc.consumoMinimoCm} cm (recom. ${fmt(pc.consumoRecomendadoM)} m)`, 13, TEXTO)}
  ${texto(36, 86, pc.alertaTecidoEstreito ? `ALERTA TECIDO ESTREITO: ${pc.alertaTecidoEstreito}` : `Reservas preservadas integralmente (+${fmt(modelo.medidas.reservaLateralCm)} cm lat, +${fmt(modelo.medidas.reservaBarraCm)} cm barra, +${fmt(modelo.medidas.reservaFaixaCm)} cm faixa).`, 11.8, pc.alertaTecidoEstreito ? VINHO : VERDE, 'bold')}

  <rect x="${ox}" y="${oy}" width="${rectW.toFixed(1)}" height="${rectH.toFixed(1)}" fill="#f8faf9" stroke="${VERDE}" stroke-width="2" stroke-dasharray="6 4"/>
  ${texto(ox + rectW / 2, oy - 10, `OURELA SUPERIOR — ${pc.consumoMinimoCm} cm (sentido do fio longitudinal ->)`, 12, SUB, 'bold', 'middle')}
  ${texto(ox + rectW / 2, oy + rectH + 18, `OURELA INFERIOR — largura útil ${pc.larguraUtilTecidoCm} cm`, 12, SUB, 'bold', 'middle')}

  ${pc.pecas.map(p => {
    const px = ox + p.y * sc;
    const py = oy + p.x * sc;
    const pw = p.h * sc;
    const ph = p.w * sc;
    return [
      `<rect x="${px.toFixed(1)}" y="${py.toFixed(1)}" width="${pw.toFixed(1)}" height="${ph.toFixed(1)}" rx="3" fill="${p.cor}" stroke="${TEXTO}" stroke-width="1.3"/>`,
      texto(px + pw / 2, py + ph / 2 + 4, p.rotulo, 10, TEXTO, 'bold', 'middle'),
    ].join('\n');
  }).join('\n')}

  <rect x="36" y="${hSvg - 105}" width="${wSvg - 72}" height="74" rx="8" fill="#eef5f2" stroke="#b9d6ce"/>
  ${texto(54, hSvg - 76, 'Atenção antes de cortar no tecido:', 13, VERDE, 'bold')}
  ${texto(54, hSvg - 54, pc.nota, 11.8, TEXTO)}
</svg>`;
}

export function benchmarkFormasReaisKimonoSvg(modelo) {
  const bench = modelo.benchmarkFreeSewing;
  const c = modelo.pecas[0];
  const f = modelo.pecas[1];
  const bC = bench?.breanna?.costas?.contornoSeamMm ?? [];
  const bF = bench?.breanna?.frente?.contornoSeamMm ?? [];

  const allPts = [...c.linha, ...f.linha, ...bC, ...bF];
  const minY = Math.min(...allPts.map(p => p[1]), -20);
  const maxY = Math.max(...allPts.map(p => p[1]), 620);
  const maxW = Math.max(caixa(c.linha).direita, caixa(f.linha).direita, 320);

  const wSvg = 1080;
  const hSvg = 740;
  const sc = Math.min(370 / maxW, 470 / Math.max(120, maxY - minY));

  const toPath = (pts, cx, y0) => {
    if (!pts?.length) return '';
    return 'M ' + pts.map(([x, y]) => `${(cx + x * sc).toFixed(1)},${(y0 + (y - minY) * sc).toFixed(1)}`).join(' L ');
  };
  const comp = bench?.resumoComparativo ?? {};
  const m = modelo.medidas;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${wSvg} ${hSvg}" width="${wSvg}" height="${hSvg}" font-family="Segoe UI, Arial, sans-serif">
  <rect width="${wSvg}" height="${hSvg}" fill="#fbf9f4"/>
  ${texto(36, 38, '07 · Benchmark Real do Kimono — Lab v2 Drop-Shoulder vs FreeSewing Breanna (MIT)', 20, VERDE, 'bold')}
  ${texto(36, 61, 'Confrontando decote, largura do ombro estendido, profundidade de cava drop e largura de corpo contra bloco feminino sem pence.', 13, SUB)}

  <rect x="36" y="76" width="1008" height="40" rx="8" fill="#ffffff" stroke="#ded6c6"/>
  <line x1="56" y1="96" x2="102" y2="96" stroke="${VERDE}" stroke-width="3.2"/>
  ${texto(110, 100, 'Kimono Lab v2 (linha nominal)', 12.5, VERDE, 'bold')}
  <line x1="355" y1="96" x2="401" y2="96" stroke="#c86836" stroke-width="2" stroke-dasharray="4 3"/>
  ${texto(409, 100, 'Lab v2 (corte c/ degrau de reserva)', 12.5, '#9a451c', 'bold')}
  <line x1="680" y1="96" x2="726" y2="96" stroke="#1f5ca8" stroke-width="2.2" stroke-dasharray="6 4"/>
  ${texto(734, 100, 'FreeSewing Breanna v4.10.2 (bloco base)', 12.5, '#1f5ca8', 'bold')}

  <g>
    ${texto(95, 148, 'METADE DA FRENTE (DECOTE + OMBRO DROP)', 15, TEXTO, 'bold')}
    <path d="${toPath(f.corte, 110, 175)} Z" fill="none" stroke="#c86836" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="${toPath(f.linha, 110, 175)} Z" fill="rgba(22,76,68,0.06)" stroke="${VERDE}" stroke-width="2.8"/>
    <path d="${toPath(bF, 110, 175)}" fill="none" stroke="#1f5ca8" stroke-width="2.1" stroke-dasharray="6 4"/>
  </g>

  <g>
    ${texto(570, 148, 'METADE DAS COSTAS (DOBRA + OMBRO DROP)', 15, TEXTO, 'bold')}
    <path d="${toPath(c.corte, 570, 175)} Z" fill="none" stroke="#c86836" stroke-width="1.6" stroke-dasharray="4 3"/>
    <path d="${toPath(c.linha, 570, 175)} Z" fill="rgba(22,76,68,0.06)" stroke="${VERDE}" stroke-width="2.8"/>
    <path d="${toPath(bC, 570, 175)}" fill="none" stroke="#1f5ca8" stroke-width="2.1" stroke-dasharray="6 4"/>
  </g>

  <rect x="36" y="622" width="1008" height="92" rx="10" fill="#eef5f2" stroke="#b9d6ce"/>
  ${texto(54, 648, 'Confronto Quantitativo (Bloco Overgarment Drop-Shoulder + Reservas)', 13.5, VERDE, 'bold')}
  ${texto(54, 671, `Kimono Lab v2: Meia largura ${fmt(m.meiaLarguraCostasCm)} cm · Drop além do ombro +${fmt(m.dropOmbroAlemAcrCm)} cm · Cava ${fmt(m.alturaCavaDropCm)} cm · Queda ${fmt(m.quedaOmbroGraus)}°`, 12.5, TEXTO)}
  ${texto(54, 693, `FreeSewing Breanna v4.10.2 (corpo justo sem folga kimono): 1/4 Frente ${fmt((comp.breannaLarguraFrenteMm ?? 0) / 10)} cm · 1/4 Costas ${fmt((comp.breannaLarguraCostasMm ?? 0) / 10)} cm · Ombro ${fmt((comp.breannaOmbroFrenteMm ?? 0) / 10)} cm`, 12.5, '#1f5ca8')}
</svg>`;
}
