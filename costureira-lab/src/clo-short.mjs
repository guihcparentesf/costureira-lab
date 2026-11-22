import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { escreverAvatarObj } from './avatar-obj.mjs';
import {
  gerarBlocoPecaAama,
  gerarScriptClo6Base,
  lerJsonClo,
  lineDxf,
  montarArquivoDxf,
  polylineDxf,
  textDxf,
} from './clo-peca.mjs';
import { caixa, comprimento, d as svgD } from './geometria.mjs';
import { idVersao } from './laboratorio.mjs';
import { modelarShort } from './short.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const esc = t => String(t)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

export function gerarDxfAamaShort(modelo, id) {
  const [frente, costas] = modelo.pecas;
  const bF = caixa(frente.corte);
  const bC = caixa(costas.corte);
  const wF = bF.direita - bF.x;
  const wC = bC.direita - bC.x;
  const hMax = Math.max(bF.baixo - bF.y, bC.baixo - bC.y);
  const cosW = modelo.medidas.comprimentoTiraCosCm * 10;
  const cosH = modelo.medidas.larguraTiraCosCm * 10;
  const mCos = (modelo.medidas.margemCinturaCm ?? 1) * 10;

  const blocos = [
    ...gerarBlocoPecaAama('FRENTE_DIR', frente, { espelho: false }),
    ...gerarBlocoPecaAama('FRENTE_ESQ', frente, { espelho: true }),
    ...gerarBlocoPecaAama('COSTAS_ESQ', costas, { espelho: false }),
    ...gerarBlocoPecaAama('COSTAS_DIR', costas, { espelho: true }),
    '0', 'BLOCK', '8', '0', '2', 'TIRA_COS', '70', '0', '10', '0.0', '20', '0.0', '30', '0.0',
    ...polylineDxf([[0, 0], [cosW, 0], [cosW, cosH], [0, cosH]], 1, true),
    ...polylineDxf([[mCos, mCos], [cosW - mCos, mCos], [cosW - mCos, cosH - mCos], [mCos, cosH - mCos]], 8, true),
    ...lineDxf([mCos, cosH / 2], [cosW - mCos, cosH / 2], 11),
    ...lineDxf([30, cosH * 0.25], [130, cosH * 0.25], 7),
    ...textDxf(20, cosH * 0.65, `TIRA_COS_${id}_${modelo.medidas.nivel.toUpperCase()}`, 15, 12),
    '0', 'ENDBLK',
  ];

  const posicoes = [
    ['FRENTE_DIR', -bF.x, bF.y],
    ['FRENTE_ESQ', wF + 40 - (-bF.direita), bF.y],
    ['COSTAS_ESQ', 2 * wF + 80 - bC.x, bC.y],
    ['COSTAS_DIR', 2 * wF + wC + 120 - (-bC.direita), bC.y],
    ['TIRA_COS', 0, hMax + 60],
  ];

  const vh = modelo.medidas.viesHongKongGancho;
  if (vh) {
    const vW = vh.comprimentoCadaTiraCm * 10;
    const vH = vh.larguraCorteCm * 10;
    for (const [idx, nomeVies] of ['VIES_HONG_KONG_1', 'VIES_HONG_KONG_2'].entries()) {
      blocos.push(
        '0', 'BLOCK', '8', '0', '2', nomeVies, '70', '0', '10', '0.0', '20', '0.0', '30', '0.0',
        ...polylineDxf([[0, 0], [vW, 0], [vW, vH], [0, vH]], 1, true),
        ...lineDxf([0, 6], [vW, 6], 8),
        ...textDxf(20, vH * 0.6, `${nomeVies}_45_GRAUS`, 15, 10),
        '0', 'ENDBLK',
      );
      posicoes.push([nomeVies, 0, hMax + cosH + 100 + idx * (vH + 25)]);
    }
  }

  return montarArquivoDxf(blocos, posicoes);
}

export function gerarDxfSimulacaoShort(modelo, id) {
  const [frente, costas] = modelo.pecas;
  const bF = caixa(frente.linha);
  const bC = caixa(costas.linha);
  const wF = bF.direita - bF.x;
  const wC = bC.direita - bC.x;
  const hMax = Math.max(bF.baixo - bF.y, bC.baixo - bC.y);

  // Para simulação fiel no CLO 6, usar apenas contorno líquido de costura (sem margens nem barras extras)
  // e tira do cós na altura acabada (cosUtilCm) com 3 piques nos 4 quadrantes (FRENTE_DIR -> FRENTE_ESQ -> COSTAS_ESQ -> COSTAS_DIR).
  const cosNetW = modelo.medidas.aberturaAntesDoElasticoCm * 10;
  const cosNetH = modelo.medidas.cosUtilCm * 10;
  const cF = comprimento(frente.bordas.cintura);
  const cC = comprimento(costas.bordas.cintura);
  const piquesCos = [cF, 2 * cF, 2 * cF + cC].flatMap(x => lineDxf([x, cosNetH], [x, Math.max(0, cosNetH - 6)], 4));

  const blocos = [
    ...gerarBlocoPecaAama('FRENTE_DIR', frente, { espelho: false, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('FRENTE_ESQ', frente, { espelho: true, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('COSTAS_ESQ', costas, { espelho: false, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('COSTAS_DIR', costas, { espelho: true, somenteLinhaCostura: true }),
    '0', 'BLOCK', '8', '0', '2', 'TIRA_COS', '70', '0', '10', '0.0', '20', '0.0', '30', '0.0',
    ...polylineDxf([[0, 0], [cosNetW, 0], [cosNetW, cosNetH], [0, cosNetH]], 1, true),
    ...piquesCos,
    ...lineDxf([30, cosNetH * 0.5], [130, cosNetH * 0.5], 7),
    ...textDxf(20, cosNetH * 0.65, `TIRA_COS_LIQUIDO_${id}`, 15, 10),
    '0', 'ENDBLK',
  ];

  const posicoes = [
    ['FRENTE_DIR', -bF.x, bF.y],
    ['FRENTE_ESQ', wF + 40 - (-bF.direita), bF.y],
    ['COSTAS_ESQ', 2 * wF + 80 - bC.x, bC.y],
    ['COSTAS_DIR', 2 * wF + wC + 120 - (-bC.direita), bC.y],
    ['TIRA_COS', 0, hMax + 60],
  ];

  return montarArquivoDxf(blocos, posicoes);
}

export function construirCosturasCloShort(modelo, id) {
  const [frente, costas] = modelo.pecas;
  const m = modelo.medidas;
  const e = modelo.entradas;
  const compLat = Math.round(comprimento(frente.bordas.lateral)) / 10;
  const compEnt = Math.round(comprimento(frente.bordas.interna)) / 10;
  const compGanchoF = Math.round(comprimento(frente.bordas.gancho)) / 10;
  const compGanchoC = Math.round(comprimento(costas.bordas.gancho)) / 10;
  const compCinturaTotal = m.aberturaAntesDoElasticoCm;

  const pares = [
    {
      num: 1,
      cor: '#d91c5c',
      nome: 'Lateral Esquerda',
      pecaA: 'Peça 2 (FRENTE_ESQ · borda direita)',
      bordaA: 'Borda externa comprida (1 pique)',
      pecaB: 'Peça 3 (COSTAS_ESQ · borda esquerda)',
      bordaB: 'Borda externa comprida (1 pique)',
      comprimentoCm: compLat,
      dica: 'Clique do topo da cintura até a barra na mesma direção nas duas peças.',
    },
    {
      num: 2,
      cor: '#c86836',
      nome: 'Lateral Direita',
      pecaA: 'Peça 1 (FRENTE_DIR · borda esquerda)',
      bordaA: 'Borda externa comprida (1 pique)',
      pecaB: 'Peça 4 (COSTAS_DIR · borda direita)',
      bordaB: 'Borda externa comprida (1 pique)',
      comprimentoCm: compLat,
      dica: 'Clique do topo até a barra, mantendo as setinhas de direção da costura para baixo.',
    },
    {
      num: 3,
      cor: '#164c44',
      nome: 'Entreperna Esquerda',
      pecaA: 'Peça 2 (FRENTE_ESQ · borda curta esquerda)',
      bordaA: 'Borda interna curta (2 piques)',
      pecaB: 'Peça 3 (COSTAS_ESQ · borda curta direita)',
      bordaB: 'Borda interna curta (2 piques)',
      comprimentoCm: compEnt,
      dica: 'Do bico do gancho até a barra.',
    },
    {
      num: 4,
      cor: '#2b7a6e',
      nome: 'Entreperna Direita',
      pecaA: 'Peça 1 (FRENTE_DIR · borda curta direita)',
      bordaA: 'Borda interna curta (2 piques)',
      pecaB: 'Peça 4 (COSTAS_DIR · borda curta esquerda)',
      bordaB: 'Borda interna curta (2 piques)',
      comprimentoCm: compEnt,
      dica: 'Do bico do gancho até a barra.',
    },
    {
      num: 5,
      cor: '#6a3d9a',
      nome: 'Gancho da Frente',
      pecaA: 'Peça 1 (FRENTE_DIR · gancho direito)',
      bordaA: 'Curva central do gancho',
      pecaB: 'Peça 2 (FRENTE_ESQ · gancho esquerdo)',
      bordaB: 'Curva central do gancho',
      comprimentoCm: compGanchoF,
      dica: 'Une as duas frentes no centro dianteiro (do cós até o encontro entre as pernas).',
    },
    {
      num: 6,
      cor: '#2d5fa1',
      nome: 'Gancho das Costas',
      pecaA: 'Peça 3 (COSTAS_ESQ · gancho direito)',
      bordaA: 'Curva central do gancho',
      pecaB: 'Peça 4 (COSTAS_DIR · gancho esquerdo)',
      bordaB: 'Curva central do gancho',
      comprimentoCm: compGanchoC,
      dica: 'Une as duas costas no centro traseiro (do cós mais alto até o encontro entre as pernas).',
    },
    {
      num: 7,
      cor: '#b07d2b',
      nome: 'Fechar Anel do Cós',
      pecaA: 'TIRA_COS (ponta curta esquerda)',
      bordaA: 'Ponta curta esquerda',
      pecaB: 'TIRA_COS (ponta curta direita)',
      bordaB: 'Ponta curta direita',
      comprimentoCm: m.larguraTiraCosCm,
      dica: 'Transforma a tira retangular em um anel contínuo ao redor da cintura.',
    },
    {
      num: 8,
      cor: '#9e1f3c',
      nome: 'Unir Cós ao Topo do Shorts',
      pecaA: 'TIRA_COS (borda inferior c/ 3 piques)',
      bordaA: 'Toda a extensão inferior da tira',
      pecaB: 'Peça 1 → Peça 2 → Peça 3 → Peça 4',
      bordaB: 'Bordas superiores da cintura na ordem 1, 2, 3, 4',
      comprimentoCm: compCinturaTotal,
      dica: 'No CLO 6, use Free Sewing (M): conecte os 4 topos da esquerda para a direita nos trechos marcados pelos 3 piques na borda inferior da TIRA_COS.',
    },
  ];

  return {
    id,
    nivel: m.nivel,
    nivelRotulo: m.nivelRotulo,
    dxfParaSimulacaoClo: 'molde-short-clo-simulacao.dxf',
    dxfComMargensCorte: 'molde-short-aama.dxf',
    presetTecidoClo: modelo.perfilTecido?.parametroClo ?? 'Cotton_Challis_Balanced',
    unidades: 'mm (DXF e OBJ em milímetros)',
    ferramentaPrincipalClo: 'Segment Sewing (tecla N) para pares 1–7 e Free Sewing (tecla M) para o cós (par 8)',
    elasticoClo: {
      cinturaCorpoCm: e.cinturaCm,
      aberturaCosCm: compCinturaTotal,
      elasticRatioPct: m.elasticRatioPct,
      strengthSugerido: 10,
      larguraElasticoCm: e.larguraElasticoCm,
      comoConfigurar: `Selecione a borda superior (ou linha interna) da peça TIRA_COS com Edit Pattern (Z), ative a opção "Elastic" no Property Editor e defina Ratio = ${m.elasticRatioPct}% e Strength = 10.`,
    },
    pares,
  };
}

export function gerarMapaCosturasCloSvg(modelo, costurasClo, id) {
  const [frente, costas] = modelo.pecas;
  const m = modelo.medidas;
  const bF = caixa(frente.linha);
  const bC = caixa(costas.linha);
  const hMax = Math.max(bF.baixo - bF.y, bC.baixo - bC.y);
  const wF = bF.direita - bF.x;
  const wC = bC.direita - bC.x;
  const escala = Math.min(0.75, 250 / hMax);

  const wSvg = 1060;
  const hSvg = 620;

  const pt = (p, cx, cy, espelho = false) => [cx + (espelho ? -p[0] : p[0]) * escala, cy + p[1] * escala];
  const shiftPts = (pts, cx, cy, espelho) => pts.map(p => pt(p, cx, cy, espelho));
  const meioBorda = (pts, cx, cy, espelho) => {
    const mid = pts[Math.floor(pts.length / 2)];
    return pt(mid, cx, cy, espelho);
  };

  const badge = (x, y, num, cor) => [
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11.5" fill="${cor}" stroke="#ffffff" stroke-width="2"/>`,
    `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" font-size="11.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${num}</text>`,
  ].join('\n');

  // Posiciona 4 pecas em ordem anatomica vista de frente:
  // FRENTE_DIR (esq do observador) | FRENTE_ESQ (dir do observador) | COSTAS_ESQ | COSTAS_DIR
  const cyPecas = 135 - Math.min(bF.y, bC.y) * escala;
  const posFDir = { cx: 225, cy: cyPecas, esp: false, rotulo: 'FRENTE_DIR' };
  const posFEsq = { cx: 255, cy: cyPecas, esp: true, rotulo: 'FRENTE_ESQ' };
  const posCEsq = { cx: 745, cy: cyPecas, esp: false, rotulo: 'COSTAS_ESQ' };
  const posCDir = { cx: 775, cy: cyPecas, esp: true, rotulo: 'COSTAS_DIR' };

  // Aplica pequeno deslocamento horizontal para separar visualmente as peças
  posFDir.cx -= 45;
  posFEsq.cx += 45;
  posCEsq.cx -= 45;
  posCDir.cx += 45;

  const desenharPeca = (peca, cfg) => {
    const contornoCorte = shiftPts(peca.corte, cfg.cx, cfg.cy, cfg.esp);
    const contornoLinha = shiftPts(peca.linha, cfg.cx, cfg.cy, cfg.esp);
    const bx = caixa(contornoCorte);
    const midX = (bx.x + bx.direita) / 2;
    const midY = (bx.y + bx.baixo) / 2;
    return [
      `<path d="${svgD(contornoCorte, true)}" fill="#f8faf9" stroke="#9eb1ab" stroke-width="1.2" stroke-dasharray="4 3"/>`,
      `<path d="${svgD(contornoLinha, true)}" fill="#eef4f2" fill-opacity="0.7" stroke="#18242a" stroke-width="2"/>`,
      `<text x="${midX.toFixed(1)}" y="${midY.toFixed(1)}" font-size="11" font-weight="bold" fill="#164c44" text-anchor="middle">${esc(cfg.rotulo)}</text>`,
    ].join('\n');
  };

  // Coordenadas dos pontos medios de cada borda para etiquetas pareadas
  const pLatFDir = meioBorda(frente.bordas.lateral, posFDir.cx, posFDir.cy, posFDir.esp);
  const pLatFEsq = meioBorda(frente.bordas.lateral, posFEsq.cx, posFEsq.cy, posFEsq.esp);
  const pLatCEsq = meioBorda(costas.bordas.lateral, posCEsq.cx, posCEsq.cy, posCEsq.esp);
  const pLatCDir = meioBorda(costas.bordas.lateral, posCDir.cx, posCDir.cy, posCDir.esp);

  const pEntFDir = meioBorda(frente.bordas.interna, posFDir.cx, posFDir.cy, posFDir.esp);
  const pEntFEsq = meioBorda(frente.bordas.interna, posFEsq.cx, posFEsq.cy, posFEsq.esp);
  const pEntCEsq = meioBorda(costas.bordas.interna, posCEsq.cx, posCEsq.cy, posCEsq.esp);
  const pEntCDir = meioBorda(costas.bordas.interna, posCDir.cx, posCDir.cy, posCDir.esp);

  const pGanFDir = meioBorda(frente.bordas.gancho, posFDir.cx, posFDir.cy, posFDir.esp);
  const pGanFEsq = meioBorda(frente.bordas.gancho, posFEsq.cx, posFEsq.cy, posFEsq.esp);
  const pGanCEsq = meioBorda(costas.bordas.gancho, posCEsq.cx, posCEsq.cy, posCEsq.esp);
  const pGanCDir = meioBorda(costas.bordas.gancho, posCDir.cx, posCDir.cy, posCDir.esp);

  const pCinFDir = meioBorda(frente.bordas.cintura, posFDir.cx, posFDir.cy, posFDir.esp);
  const pCinFEsq = meioBorda(frente.bordas.cintura, posFEsq.cx, posFEsq.cy, posFEsq.esp);
  const pCinCEsq = meioBorda(costas.bordas.cintura, posCEsq.cx, posCEsq.cy, posCEsq.esp);
  const pCinCDir = meioBorda(costas.bordas.cintura, posCDir.cx, posCDir.cy, posCDir.esp);

  // Tira do Cos embaixo
  const cosY = 415;
  const cosX = 50;
  const cosWpx = Math.min(620, m.comprimentoTiraCosCm * 6);
  const cosHpx = Math.max(42, m.larguraTiraCosCm * 5);

  const legendaX = 710;
  const legendaY = 398;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wSvg}" height="${hSvg}" viewBox="0 0 ${wSvg} ${hSvg}" font-family="Segoe UI, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<rect width="100%" height="74" fill="#eef4f2"/>`,
    `<text x="32" y="28" font-size="12.5" font-weight="bold" fill="#164c44">COSTUREIRA LAB · MAPA DE COSTURAS NO CLO STANDALONE 6.0 · ${esc(id.toUpperCase())}</text>`,
    `<text x="32" y="54" font-size="20" font-weight="bold" fill="#18242a">Conecte os números da mesma cor com Segment Sewing (N) / Free Sewing (M)</text>`,
    `<text x="240" y="96" font-size="13" font-weight="bold" fill="#566864" text-anchor="middle">PAR DA FRENTE (olhando de frente)</text>`,
    `<text x="760" y="96" font-size="13" font-weight="bold" fill="#566864" text-anchor="middle">PAR DAS COSTAS (olhando de trás)</text>`,
    desenharPeca(frente, posFDir),
    desenharPeca(frente, posFEsq),
    desenharPeca(costas, posCEsq),
    desenharPeca(costas, posCDir),
    // Badges pares 1..6 + 8
    badge(pLatFEsq[0] + 10, pLatFEsq[1], 1, costurasClo.pares[0].cor),
    badge(pLatCEsq[0] - 10, pLatCEsq[1], 1, costurasClo.pares[0].cor),
    badge(pLatFDir[0] - 10, pLatFDir[1], 2, costurasClo.pares[1].cor),
    badge(pLatCDir[0] + 10, pLatCDir[1], 2, costurasClo.pares[1].cor),
    badge(pEntFEsq[0], pEntFEsq[1] + 6, 3, costurasClo.pares[2].cor),
    badge(pEntCEsq[0], pEntCEsq[1] + 6, 3, costurasClo.pares[2].cor),
    badge(pEntFDir[0], pEntFDir[1] + 6, 4, costurasClo.pares[3].cor),
    badge(pEntCDir[0], pEntCDir[1] + 6, 4, costurasClo.pares[3].cor),
    badge(pGanFDir[0], pGanFDir[1], 5, costurasClo.pares[4].cor),
    badge(pGanFEsq[0], pGanFEsq[1], 5, costurasClo.pares[4].cor),
    badge(pGanCEsq[0], pGanCEsq[1], 6, costurasClo.pares[5].cor),
    badge(pGanCDir[0], pGanCDir[1], 6, costurasClo.pares[5].cor),
    badge(pCinFDir[0], pCinFDir[1] - 14, 8, costurasClo.pares[7].cor),
    badge(pCinFEsq[0], pCinFEsq[1] - 14, 8, costurasClo.pares[7].cor),
    badge(pCinCEsq[0], pCinCEsq[1] - 14, 8, costurasClo.pares[7].cor),
    badge(pCinCDir[0], pCinCDir[1] - 14, 8, costurasClo.pares[7].cor),
    // Tira do Cos
    `<rect x="${cosX}" y="${cosY}" width="${cosWpx}" height="${cosHpx}" fill="#eef4f2" stroke="#18242a" stroke-width="2"/>`,
    `<line x1="${cosX}" y1="${cosY + cosHpx / 2}" x2="${cosX + cosWpx}" y2="${cosY + cosHpx / 2}" stroke="#164c44" stroke-width="1.2" stroke-dasharray="5 3"/>`,
    `<text x="${cosX + cosWpx / 2}" y="${cosY + cosHpx / 2 - 5}" font-size="12" font-weight="bold" fill="#164c44" text-anchor="middle">TIRA_COS (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm)</text>`,
    `<text x="${cosX + cosWpx / 2}" y="${cosY + cosHpx / 2 + 15}" font-size="11" fill="#566864" text-anchor="middle">Ativar Elastic na borda superior: Ratio ${costurasClo.elasticoClo.elasticRatioPct}% · Strength 10</text>`,
    badge(cosX, cosY + cosHpx / 2, 7, costurasClo.pares[6].cor),
    badge(cosX + cosWpx, cosY + cosHpx / 2, 7, costurasClo.pares[6].cor),
    badge(cosX + cosWpx / 2, cosY + cosHpx + 12, 8, costurasClo.pares[7].cor),
    // Legenda lateral direita
    `<rect x="${legendaX - 14}" y="${legendaY - 22}" width="348" height="214" rx="10" fill="#f8faf9" stroke="#d5e1dc" stroke-width="1.2"/>`,
    `<text x="${legendaX}" y="${legendaY}" font-size="12.5" font-weight="bold" fill="#164c44">PARES DE COSTURA NO CLO 6</text>`,
    ...costurasClo.pares.map((par, idx) => {
      const yy = legendaY + 24 + idx * 22;
      return [
        `<circle cx="${legendaX + 8}" cy="${yy - 4}" r="7.5" fill="${par.cor}"/>`,
        `<text x="${legendaX + 8}" y="${yy}" font-size="9.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${par.num}</text>`,
        `<text x="${legendaX + 24}" y="${yy}" font-size="11.5" fill="#18242a"><tspan font-weight="bold">${esc(par.nome)}</tspan> (${fmt(par.comprimentoCm)} cm)</text>`,
      ].join('\n');
    }),
    '</svg>\n',
  ].join('\n');
}

export function gerarScriptClo6(id, pastaClo) {
  return gerarScriptClo6Base({
    id,
    pastaClo,
    prefixoArquivo: 'short',
    dxfSimulacaoNome: 'molde-short-clo-simulacao.dxf',
    dxfAamaNome: 'molde-short-aama.dxf',
  });
}

export function gerarTutorialCloMd(id, modelo, costurasClo) {
  const m = modelo.medidas;
  const el = costurasClo.elasticoClo;
  const presetTecido = costurasClo.presetTecidoClo ?? 'Cotton_Challis_Balanced';
  return [
    `# Tutorial CLO Standalone 6.0 · Short \`${id}\` (${m.nivelRotulo})`,
    '',
    'Este guia explica passo a passo como importar o **avatar sob medida**, abrir o **molde DXF líquido 1:1 para simulação**, fazer as **costuras**, configurar o **elástico da cintura** e **simular no corpo 3D** dentro do CLO Standalone 6.0.',
    '',
    '> **Importante:** A simulação 3D no CLO ajuda a visualizar proporções e volume, mas não substitui a prova física no tecido real.',
    '',
    '## Arquivos prontos nesta pasta (`clo/`)',
    '- `avatar-corpo-mm.obj` — Manequim 3D fechado com as suas medidas e normais suavizadas (em milímetros, eixo Y para cima).',
    '- `avatar-conferencia.json` — Conferência das medidas aplicadas e estimadas no avatar.',
    '- `molde-short-clo-simulacao.dxf` — **RECOMENDADO para simular no CLO 6:** linhas de costura líquidas (Layer `1`), **sem margens de costura nem barras extras** e com `TIRA_COS` na altura final do cós.',
    '- `molde-short-aama.dxf` — Molde completo de corte 1:1 no padrão AAMA (Layer `1` corte com margens do nível escolhido, Layer `8` linha de costura, Layer `4` piques).',
    '- `mapa-costuras-clo.svg` — Mapa colorido mostrando quais bordas costurar entre si.',
    '- `costuras-clo.json` — Lista estruturada dos pares de costura e parâmetros do elástico.',
    '- `simular_no_clo6.py` — Script para automatizar re-simulação e captura depois de salvar o `.zpac`.',
    '',
    '---',
    '',
    '## Passo 1 — Importar o Avatar (`avatar-corpo-mm.obj`)',
    '1. Abra o **CLO Standalone 6.0** com uma cena vazia (`Ctrl + N`).',
    '2. No menu superior, clique em **File → Import → OBJ** e escolha `avatar-corpo-mm.obj`.',
    '3. Na janela que abrir:',
    '   - **Object Type:** `Load as Avatar`',
    '   - **Scale:** `mm (Millimeter)`',
    '   - **Axis Conversion:** deixe padrão (`Y` para cima, `Z` para frente)',
    '   - Opcional: marque **Auto Convert to Avatar** (ou use **Avatar → Auto Convert to Avatar** se aparecer no menu) para habilitar pontos de arranjo automáticos.',
    '4. Clique em **OK**. Confira se o avatar aparece em pé sobre o piso na janela 3D.',
    '',
    '## Passo 2 — Importar o Molde para Simulação (`molde-short-clo-simulacao.dxf`)',
    '1. Clique em **File → Import → DXF (AAMA)** e selecione **`molde-short-clo-simulacao.dxf`** (sem margens para não sobrar folga fantasma na simulação; se preferir o molde de corte com margens, use `molde-short-aama.dxf`).',
    '2. Na janela de opções do DXF:',
    '   - **Import Type:** `Add` (para não apagar o avatar!)',
    '   - **Scale:** `mm (Millimeter)`',
    '   - **Rotate:** `0` (ou `180` se alguma versão do CLO inverter o topo)',
    '   - Deixe marcada a opção de importar linhas internas (Layer `7` fio e Layer `11` dobra).',
    '3. Clique em **OK**. Na janela **2D** (à direita), você verá da esquerda para a direita: **Peça 1 (`FRENTE_DIR`)**, **Peça 2 (`FRENTE_ESQ`)**, **Peça 3 (`COSTAS_ESQ`)**, **Peça 4 (`COSTAS_DIR`)** e embaixo a **`TIRA_COS`** com **3 piques** marcando os 4 trechos da cintura.',
    '',
    '## Passo 3 — Posicionar as Peças ao Redor do Avatar (Janela 3D)',
    '> *Observação sobre os menus do CLO 6.0 em inglês:* **`Display → 3D Garment`** serve apenas para mostrar/ocultar visualização (`Show Garment`, etc.). Para mover e girar peças no 3D, use **`Select/Move (Q)`** + Gizmo.',
    '1. Na janela **2D** (ou 3D), selecione todas as peças (**`Ctrl + A`**), aperte **`Q`** e puxe a **seta verde vertical** até o quadril.',
    '2. **Perna esquerda da tela (lado direito do corpo):** coloque **Peça 1 (`FRENTE_DIR`)** na frente e **Peça 4 (`COSTAS_DIR`)** atrás (girada `180°` pelo anel verde).',
    '3. **Perna direita da tela (lado esquerdo do corpo):** coloque **Peça 2 (`FRENTE_ESQ`)** na frente e **Peça 3 (`COSTAS_ESQ`)** atrás (girada `180°` pelo anel verde).',
    '4. *(Se algum painel ficar com face escura por fora, botão direito na janela 3D com `Q` → **`Flip Normal`**.)*',
    '5. Coloque a **`TIRA_COS`** na altura da **cintura**, 2 a 3 cm à frente do abdômen.',
    '',
    '## Passo 4 — Costurar os 8 Pares (Ferramenta `N` e `M`)',
    'Abra o arquivo `mapa-costuras-clo.svg` ao lado para ver os números coloridos. Na janela 2D, ative **Segment Sewing** (tecla **`N`**) e clique nos pares nesta ordem:',
    '',
    '| Par | Peça A | Peça B | Comprimento | Como clicar sem cruzar |',
    '|---:|---|---|---:|---|',
    ...costurasClo.pares.map(p => `| **${p.num}** | ${p.pecaA} | ${p.pecaB} | ${fmt(p.comprimentoCm)} cm | ${p.dica} |`),
    '',
    '> **Se as linhas da costura aparecerem cruzadas em X na janela 3D:** pressione `Ctrl + Z`, ou use **Edit Sewing (`B`) → botão direito na linha → Reverse Sewing** para descruzar.',
    '',
    '## Passo 5 — Configurar o Elástico e o Tecido',
    `Como este shorts tem abertura ampla no cós (${fmt(el.aberturaCosCm)} cm) para vestir sem zíper e cintura de ${fmt(el.cinturaCorpoCm)} cm:`,
    '1. Na janela 2D, ative **Edit Pattern (`Z`)** e clique na borda superior da `TIRA_COS`.',
    '2. No painel **Property Editor** (à direita), role até **Elastic** e marque a caixa.',
    `3. Preencha **Ratio:** \`${el.elasticRatioPct}%\` e **Strength:** \`${el.strengthSugerido}\`.`,
    `4. Na aba **Fabric**, aplique um perfil físico equivalente ao seu tecido alvo: **${presetTecido}**.`,
    '',
    '## Passo 6 — Simular e Salvar',
    '1. Aperte a **Barra de Espaço (`Space`)** para ligar a simulação física.',
    '2. Observe o tecido assentar sobre o quadril e franzir na cintura. Aperte **`Space`** novamente quando estabilizar.',
    `3. Salve o projeto montado como \`short_${id}.zpac\` (e/ou \`.zprj\`) dentro desta pasta \`clo/\`. Da próxima vez, rode \`simular_no_clo6.py\` por **File → Open → Python Script File (.py)** (ou arraste o arquivo para a janela do CLO, ou execute no Python Console).`,
    '',
  ].join('\n');
}

export async function escreverPacoteCloShort(pastaClo, id, modelo, raiz = null, pastaCloFinal = pastaClo) {
  await mkdir(pastaClo, { recursive: true });
  const costurasClo = construirCosturasCloShort(modelo, id);
  const mapaCosturasSvgTexto = gerarMapaCosturasCloSvg(modelo, costurasClo, id);

  const dxfPath = path.join(pastaClo, 'molde-short-aama.dxf');
  const dxfSimulacaoPath = path.join(pastaClo, 'molde-short-clo-simulacao.dxf');
  const costurasJsonPath = path.join(pastaClo, 'costuras-clo.json');
  const mapaSvgPath = path.join(pastaClo, 'mapa-costuras-clo.svg');
  const scriptPath = path.join(pastaClo, 'simular_no_clo6.py');
  const tutorialPath = path.join(pastaClo, 'TUTORIAL-CLO6.md');

  const [avatarInfo] = await Promise.all([
    escreverAvatarObj(pastaClo, modelo.entradas, raiz),
    writeFile(dxfPath, gerarDxfAamaShort(modelo, id), 'utf8'),
    writeFile(dxfSimulacaoPath, gerarDxfSimulacaoShort(modelo, id), 'utf8'),
    writeFile(costurasJsonPath, JSON.stringify(costurasClo, null, 2) + '\n', 'utf8'),
    writeFile(mapaSvgPath, mapaCosturasSvgTexto, 'utf8'),
    writeFile(scriptPath, gerarScriptClo6(id, pastaCloFinal), 'utf8'),
    writeFile(tutorialPath, gerarTutorialCloMd(id, modelo, costurasClo), 'utf8'),
  ]);

  return {
    pasta: pastaClo,
    avatarObj: avatarInfo.objPath,
    avatarConferenciaJson: avatarInfo.confPath,
    dxfAama: dxfPath,
    dxfSimulacao: dxfSimulacaoPath,
    costurasJson: costurasJsonPath,
    mapaCosturasSvg: mapaSvgPath,
    scriptClo6: scriptPath,
    tutorialClo: tutorialPath,
    costurasClo,
    avatarConferencia: avatarInfo.conferencia,
    mapaCosturasSvgTexto,
  };
}

export async function exportarCloShort(raiz, id) {
  const valido = idVersao.parse(id);
  const base = path.join(raiz, 'output', 'shorts', 'v-' + valido.toLowerCase());
  const reg = await lerJsonClo(path.join(base, 'registro.json'));
  const modelo = modelarShort(reg.entradas);
  const destino = path.join(base, 'clo');
  const pacote = await escreverPacoteCloShort(destino, reg.id, modelo, raiz);
  return {
    id: reg.id,
    pasta: pacote.pasta,
    avatarObj: pacote.avatarObj,
    avatarConferenciaJson: pacote.avatarConferenciaJson,
    dxfAama: pacote.dxfAama,
    dxfSimulacao: pacote.dxfSimulacao,
    costurasJson: pacote.costurasJson,
    mapaCosturasSvg: pacote.mapaCosturasSvg,
    scriptClo6: pacote.scriptClo6,
    tutorialClo: pacote.tutorialClo,
  };
}
