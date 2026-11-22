import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { escreverAvatarObj } from './avatar-obj.mjs';
import {
  gerarBlocoPecaAama,
  gerarScriptClo6Base,
  montarArquivoDxf,
} from './clo-peca.mjs';
import { caixa, comprimento, d as svgD, distancia } from './geometria.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const esc = t => String(t)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

function desdobrarCostasInteira(costas) {
  const direita = costas.linha;
  const esquerda = direita.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  const marcasEsp = (costas.marcas ?? []).flatMap(mk => {
    if (mk.tipo === 'pique') {
      return [
        mk,
        { ...mk, pontos: mk.pontos.map(([x, y]) => [-x, y]) },
      ];
    }
    return [mk];
  });
  return {
    ...costas,
    id: 'CI',
    nome: 'Costas inteira',
    quantidade: 'Simétrica (desdobrada p/ CLO 6)',
    linha: [...direita, ...esquerda],
    marcas: marcasEsp,
  };
}

export function gerarDxfAamaBlusinha(modelo, id) {
  const [frente, costas, manga, revelFrente, revelCostas] = modelo.pecas;
  const bF = caixa(frente.corte);
  const bC = caixa(costas.corte);
  const bM = caixa(manga.corte);
  const bRF = caixa(revelFrente.corte);
  const bRC = caixa(revelCostas.corte);

  const wF = bF.direita - bF.x;
  const wC = bC.direita - bC.x;
  const wM = bM.direita - bM.x;
  const wRF = bRF.direita - bRF.x;
  const hLinha1 = Math.max(bF.baixo - bF.y, bC.baixo - bC.y);
  const hLinha2 = bM.baixo - bM.y;

  const blocos = [
    ...gerarBlocoPecaAama('FRENTE_DIR', frente, { espelho: false }),
    ...gerarBlocoPecaAama('FRENTE_ESQ', frente, { espelho: true }),
    ...gerarBlocoPecaAama('COSTAS', costas, { espelho: false }),
    ...gerarBlocoPecaAama('MANGA_DIR', manga, { espelho: false }),
    ...gerarBlocoPecaAama('MANGA_ESQ', manga, { espelho: true }),
    ...gerarBlocoPecaAama('REVEL_FRENTE_DIR', revelFrente, { espelho: false }),
    ...gerarBlocoPecaAama('REVEL_FRENTE_ESQ', revelFrente, { espelho: true }),
    ...gerarBlocoPecaAama('REVEL_COSTAS', revelCostas, { espelho: false }),
  ];

  const posicoes = [
    ['FRENTE_DIR', -bF.x, bF.y],
    ['FRENTE_ESQ', wF + 40 - (-bF.direita), bF.y],
    ['COSTAS', 2 * wF + 80 - bC.x, bC.y],
    ['MANGA_DIR', -bM.x, hLinha1 + 60 - bM.y],
    ['MANGA_ESQ', wM + 40 - (-bM.direita), hLinha1 + 60 - bM.y],
    ['REVEL_FRENTE_DIR', 2 * wM + 80 - bRF.x, hLinha1 + 60 - bRF.y],
    ['REVEL_FRENTE_ESQ', 2 * wM + wRF + 120 - (-bRF.direita), hLinha1 + 60 - bRF.y],
    ['REVEL_COSTAS', 0 - bRC.x, hLinha1 + hLinha2 + 110 - bRC.y],
  ];

  return montarArquivoDxf(blocos, posicoes);
}

export function gerarDxfSimulacaoBlusinha(modelo, id) {
  const [frente, costas, manga] = modelo.pecas;
  const costasInteira = desdobrarCostasInteira(costas);

  const bF = caixa(frente.linha);
  const bCI = caixa(costasInteira.linha);
  const bM = caixa(manga.linha);

  const wF = bF.direita - bF.x;
  const wCI = bCI.direita - bCI.x;
  const wM = bM.direita - bM.x;
  const hLinha1 = Math.max(bF.baixo - bF.y, bCI.baixo - bCI.y);

  const blocos = [
    ...gerarBlocoPecaAama('FRENTE_DIR', frente, { espelho: false, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('FRENTE_ESQ', frente, { espelho: true, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('COSTAS_INTEIRA', costasInteira, { espelho: false, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('MANGA_DIR', manga, { espelho: false, somenteLinhaCostura: true }),
    ...gerarBlocoPecaAama('MANGA_ESQ', manga, { espelho: true, somenteLinhaCostura: true }),
  ];

  const posicoes = [
    ['FRENTE_DIR', -bF.x, bF.y],
    ['FRENTE_ESQ', wF + 40 - (-bF.direita), bF.y],
    ['COSTAS_INTEIRA', 2 * wF + 80 - bCI.x, bCI.y],
    ['MANGA_DIR', -bM.x, hLinha1 + 60 - bM.y],
    ['MANGA_ESQ', wM + 40 - (-bM.direita), hLinha1 + 60 - bM.y],
  ];

  return montarArquivoDxf(blocos, posicoes);
}

export function construirCosturasCloBlusinha(modelo, id) {
  const m = modelo.medidas;
  const d = modelo.desenho;
  const enc = modelo.encaixesMm;

  const cmVal = valMm => Math.round(valMm) / 10;
  const ombroCm = cmVal(distancia(d.ombro, d.ponta));
  const lateralCm = cmVal(comprimento(d.lateral));
  const subMangaCm = cmVal(comprimento(d.sobFrente));
  const cavaCm = cmVal(enc.cavaFrente + enc.cavaCostas);
  const abotoamentoCm = cmVal(distancia(d.decoteFrente[0], d.inicioCurva));
  const elasticRatioPct = Math.max(40, Math.min(95, Math.round((m.punhoCorpoCm / m.voltaBocaMangaCm) * 100)));

  const pares = [
    {
      num: 1,
      cor: '#d91c5c',
      nome: 'Ombro Direito',
      pecaA: 'FRENTE_DIR',
      bordaA: 'Linha superior do ombro',
      pecaB: 'COSTAS_INTEIRA (lado direito)',
      bordaB: 'Ombro correspondente direito',
      comprimentoCm: ombroCm,
      dica: 'Clique do decote até a ponta do ombro na mesma direção em ambas.',
    },
    {
      num: 2,
      cor: '#c86836',
      nome: 'Ombro Esquerdo',
      pecaA: 'FRENTE_ESQ',
      bordaA: 'Linha superior do ombro',
      pecaB: 'COSTAS_INTEIRA (lado esquerdo)',
      bordaB: 'Ombro correspondente esquerdo',
      comprimentoCm: ombroCm,
      dica: 'Do decote até a ponta do ombro.',
    },
    {
      num: 3,
      cor: '#164c44',
      nome: 'Lateral Direita',
      pecaA: 'FRENTE_DIR',
      bordaA: 'Borda lateral externa',
      pecaB: 'COSTAS_INTEIRA (lado direito)',
      bordaB: 'Lateral direita da axila à barra',
      comprimentoCm: lateralCm,
      dica: 'Da axila até a barra em ambas as peças.',
    },
    {
      num: 4,
      cor: '#2b7a6e',
      nome: 'Lateral Esquerda',
      pecaA: 'FRENTE_ESQ',
      bordaA: 'Borda lateral externa',
      pecaB: 'COSTAS_INTEIRA (lado esquerdo)',
      bordaB: 'Lateral esquerda da axila à barra',
      comprimentoCm: lateralCm,
      dica: 'Da axila até a barra em ambas as peças.',
    },
    {
      num: 5,
      cor: '#6a3d9a',
      nome: 'Fechar Tubo Manga Direita',
      pecaA: 'MANGA_DIR (aba frente)',
      bordaA: 'Lateral inferior frente da manga',
      pecaB: 'MANGA_DIR (aba costas)',
      bordaB: 'Lateral inferior costas da manga',
      comprimentoCm: subMangaCm,
      dica: 'Une embaixo do braço para fechar o tubo da manga direita.',
    },
    {
      num: 6,
      cor: '#2d5fa1',
      nome: 'Fechar Tubo Manga Esquerda',
      pecaA: 'MANGA_ESQ (aba frente)',
      bordaA: 'Lateral inferior frente da manga',
      pecaB: 'MANGA_ESQ (aba costas)',
      bordaB: 'Lateral inferior costas da manga',
      comprimentoCm: subMangaCm,
      dica: 'Une embaixo do braço da manga esquerda.',
    },
    {
      num: 7,
      cor: '#b07d2b',
      nome: 'Encaixar Manga Direita na Cava',
      pecaA: 'MANGA_DIR (cabeça completa)',
      bordaA: 'Curva superior (topo alinhado ao ombro)',
      pecaB: 'Cava FRENTE_DIR + COSTAS_INTEIRA',
      bordaB: 'Cava frente e costas direita',
      comprimentoCm: cavaCm,
      dica: 'Use Free Sewing (M): conecte a cabeça inteira da manga sequencialmente à cava da frente + costas.',
    },
    {
      num: 8,
      cor: '#7a4612',
      nome: 'Encaixar Manga Esquerda na Cava',
      pecaA: 'MANGA_ESQ (cabeça completa)',
      bordaA: 'Curva superior (topo alinhado ao ombro)',
      pecaB: 'Cava FRENTE_ESQ + COSTAS_INTEIRA',
      bordaB: 'Cava frente e costas esquerda',
      comprimentoCm: cavaCm,
      dica: 'Mesmo procedimento em Free Sewing (M) no lado esquerdo.',
    },
    {
      num: 9,
      cor: '#9e1f3c',
      nome: 'Fechar Abotoamento Frontal (para simular vestida)',
      pecaA: 'FRENTE_DIR (centro da frente)',
      bordaA: 'Borda vertical do abotoamento',
      pecaB: 'FRENTE_ESQ (centro da frente)',
      bordaB: 'Borda vertical do abotoamento',
      comprimentoCm: abotoamentoCm,
      dica: 'Para simular a blusinha abotoada sobre o avatar, una o centro frontal de FRENTE_DIR e FRENTE_ESQ do 1º ao último botão.',
    },
  ];

  return {
    id,
    nivel: m.nivel,
    nivelRotulo: m.nivelRotulo,
    dxfParaSimulacaoClo: 'molde-blusinha-clo-simulacao.dxf',
    dxfComMargensCorte: 'molde-blusinha-aama.dxf',
    presetTecidoClo: modelo.perfilTecido?.parametroClo ?? 'Viscose_Challis',
    unidades: 'mm (DXF e OBJ em milímetros)',
    ferramentaPrincipalClo: 'Segment Sewing (N) para ombros, laterais, tubos e abotoamento (1–6 e 9) e Free Sewing (M) para as cavas (7–8)',
    elasticoClo: {
      punhoCorpoCm: m.punhoCorpoCm,
      bocaMangaCm: m.voltaBocaMangaCm,
      elasticRatioPct,
      strengthSugerido: 8,
      comoConfigurar: `Para simular os punhos franzidos no CLO 6, ative Edit Pattern (Z), selecione a borda inferior de MANGA_DIR e MANGA_ESQ, marque Elastic e defina Ratio = ${elasticRatioPct}% e Strength = 8.`,
    },
    pares,
  };
}

export function gerarMapaCosturasCloBlusinhaSvg(modelo, costurasClo, id) {
  const [frente, costas, manga] = modelo.pecas;
  const costasInteira = desdobrarCostasInteira(costas);
  const d = modelo.desenho;
  const bf = caixa(frente.linha);
  const bci = caixa(costasInteira.linha);
  const bm = caixa(manga.linha);
  const hMax = Math.max(bf.baixo - bf.y, bci.baixo - bci.y, bm.baixo - bm.y);
  const escala = Math.min(0.45, 220 / Math.max(1, hMax));

  const wSvg = 1080;
  const hSvg = 640;

  const pt = (p, cx, cy, esp = false) => [cx + (esp ? -p[0] : p[0]) * escala, cy + p[1] * escala];
  const trPts = (pts, cx, cy, esp) => pts.map(p => pt(p, cx, cy, esp));
  const midOf = (pts, cx, cy, esp) => pt(pts[Math.floor(pts.length / 2)], cx, cy, esp);

  const badge = (x, y, num, cor) => [
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="${cor}" stroke="#ffffff" stroke-width="2"/>`,
    `<text x="${x.toFixed(1)}" y="${(y + 3.8).toFixed(1)}" font-size="10.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${num}</text>`,
  ].join('\n');

  const yCorpo = 120 - Math.min(bf.y, bci.y) * escala;
  const posFD = { cx: 145, cy: yCorpo, esp: false, rot: 'FRENTE_DIR' };
  const posFE = { cx: 280, cy: yCorpo, esp: true, rot: 'FRENTE_ESQ' };
  const posCI = { cx: 525, cy: yCorpo, esp: false, rot: 'COSTAS_INTEIRA' };
  const posMD = { cx: 790, cy: 120 - bm.y * escala, esp: false, rot: 'MANGA_DIR' };
  const posME = { cx: 955, cy: 120 - bm.y * escala, esp: true, rot: 'MANGA_ESQ' };

  const desenhar = (peca, cfg) => {
    const pts = trPts(peca.linha, cfg.cx, cfg.cy, cfg.esp);
    const bx = caixa(pts);
    return [
      `<path d="${svgD(pts, true)}" fill="#eef4f2" stroke="#18242a" stroke-width="1.8"/>`,
      `<text x="${((bx.x + bx.direita) / 2).toFixed(1)}" y="${((bx.y + bx.baixo) / 2).toFixed(1)}" font-size="10.5" font-weight="bold" fill="#164c44" text-anchor="middle">${esc(cfg.rot)}</text>`,
    ].join('\n');
  };

  const ombroMid = [(d.ombro[0] + d.ponta[0]) / 2, (d.ombro[1] + d.ponta[1]) / 2];
  const latMidF = d.lateral[Math.floor(d.lateral.length / 2)];
  const latMidCI_D = latMidF;
  const latMidCI_E = [-latMidF[0], latMidF[1]];
  const cavaFMid = d.cavaFrente[Math.floor(d.cavaFrente.length / 2)];
  const capMid = d.capFrente[Math.floor(d.capFrente.length / 2)];
  const sobMid = d.sobFrente[1];
  const frontBtn = [d.decoteFrente[0][0], (d.decoteFrente[0][1] + d.inicioCurva[1]) / 2];

  const legendaY = 395;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wSvg}" height="${hSvg}" viewBox="0 0 ${wSvg} ${hSvg}" font-family="Segoe UI, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<rect width="100%" height="74" fill="#eef4f2"/>`,
    `<text x="32" y="28" font-size="12.5" font-weight="bold" fill="#164c44">COSTUREIRA LAB · MAPA DE COSTURAS CLO STANDALONE 6.0 · BLUSINHA ${esc(id.toUpperCase())}</text>`,
    `<text x="32" y="54" font-size="19.5" font-weight="bold" fill="#18242a">Conecte os números da mesma cor com Segment Sewing (N) / Free Sewing (M)</text>`,
    desenhar(frente, posFD),
    desenhar(frente, posFE),
    desenhar(costasInteira, posCI),
    desenhar(manga, posMD),
    desenhar(manga, posME),
    badge(...pt(ombroMid, posFD.cx, posFD.cy, false), 1, costurasClo.pares[0].cor),
    badge(...pt(ombroMid, posCI.cx, posCI.cy, false), 1, costurasClo.pares[0].cor),
    badge(...pt(ombroMid, posFE.cx, posFE.cy, true), 2, costurasClo.pares[1].cor),
    badge(...pt([-ombroMid[0], ombroMid[1]], posCI.cx, posCI.cy, false), 2, costurasClo.pares[1].cor),
    badge(...pt(latMidF, posFD.cx, posFD.cy, false), 3, costurasClo.pares[2].cor),
    badge(...pt(latMidCI_D, posCI.cx, posCI.cy, false), 3, costurasClo.pares[2].cor),
    badge(...pt(latMidF, posFE.cx, posFE.cy, true), 4, costurasClo.pares[3].cor),
    badge(...pt(latMidCI_E, posCI.cx, posCI.cy, false), 4, costurasClo.pares[3].cor),
    badge(...pt(sobMid, posMD.cx, posMD.cy, false), 5, costurasClo.pares[4].cor),
    badge(...pt(sobMid, posME.cx, posME.cy, true), 6, costurasClo.pares[5].cor),
    badge(...pt(cavaFMid, posFD.cx, posFD.cy, false), 7, costurasClo.pares[6].cor),
    badge(...pt(capMid, posMD.cx, posMD.cy, false), 7, costurasClo.pares[6].cor),
    badge(...pt(cavaFMid, posFE.cx, posFE.cy, true), 8, costurasClo.pares[7].cor),
    badge(...pt(capMid, posME.cx, posME.cy, true), 8, costurasClo.pares[7].cor),
    badge(...pt(frontBtn, posFD.cx, posFD.cy, false), 9, costurasClo.pares[8].cor),
    badge(...pt(frontBtn, posFE.cx, posFE.cy, true), 9, costurasClo.pares[8].cor),
    `<rect x="32" y="${legendaY - 22}" width="1016" height="236" rx="10" fill="#f8faf9" stroke="#d5e1dc" stroke-width="1.2"/>`,
    `<text x="48" y="${legendaY}" font-size="12.5" font-weight="bold" fill="#164c44">PARES DE COSTURA NO CLO 6 (BLUSINHA)</text>`,
    ...costurasClo.pares.map((par, idx) => {
      const col = idx < 5 ? 0 : 1;
      const row = idx < 5 ? idx : idx - 5;
      const xx = 48 + col * 510;
      const yy = legendaY + 26 + row * 38;
      return [
        `<circle cx="${xx + 8}" cy="${yy - 4}" r="8" fill="${par.cor}"/>`,
        `<text x="${xx + 8}" y="${yy}" font-size="9.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${par.num}</text>`,
        `<text x="${xx + 24}" y="${yy}" font-size="11.5" font-weight="bold" fill="#18242a">${esc(par.nome)} (${fmt(par.comprimentoCm)} cm)</text>`,
        `<text x="${xx + 24}" y="${yy + 14}" font-size="10.2" fill="#52656b">${esc(par.pecaA)} ↔ ${esc(par.pecaB)}</text>`,
      ].join('\n');
    }),
    '</svg>\n',
  ].join('\n');
}

export function gerarTutorialCloBlusinhaMd(id, modelo, costurasClo) {
  const m = modelo.medidas;
  const el = costurasClo.elasticoClo;
  return [
    `# Tutorial CLO Standalone 6.0 · Blusinha \`${id}\` (${m.nivelRotulo})`,
    '',
    'Guia completo para simular a **blusinha de tecido plano com decote redondo, abotoamento e mangas franzidas com elástico** sobre o **avatar sob medida** no CLO Standalone 6.0.',
    '',
    '> **Importante:** A simulação 3D no CLO ajuda a visualizar proporções e caimento, mas não substitui a prova física no tecido real.',
    '',
    '## Arquivos nesta pasta (`clo/`)',
    '- `avatar-corpo-mm.obj` — Manequim 3D fechado com as suas medidas em milímetros e normais suavizadas.',
    '- `avatar-conferencia.json` — Conferência das medidas aplicadas ao avatar.',
    '- `molde-blusinha-clo-simulacao.dxf` — **RECOMENDADO para simular no CLO 6:** apenas linhas líquidas de costura (Layer `1`, já com `COSTAS_INTEIRA` desdobrada, sem margens nem revéis).',
    '- `molde-blusinha-aama.dxf` — Molde completo de corte 1:1 no padrão AAMA (incluindo revéis e margens do nível escolhido).',
    '- `mapa-costuras-clo.svg` — Mapa colorido com os 9 pares de costura.',
    '- `costuras-clo.json` — Pares de costura e parâmetro do elástico nos punhos.',
    '- `simular_no_clo6.py` — Script Python para automação após salvar `.zpac`.',
    '',
    '## Passos principais no CLO 6',
    '1. **File → Import → OBJ** → `avatar-corpo-mm.obj` (`Load as Avatar`, `mm`).',
    '2. **File → Import → DXF (AAMA)** → **`molde-blusinha-clo-simulacao.dxf`** (`Import Type: Add`, `mm`).',
    '3. Posicione `FRENTE_DIR` / `FRENTE_ESQ` na frente do tronco, `COSTAS_INTEIRA` atrás e `MANGA_DIR` / `MANGA_ESQ` ao redor dos braços em A-pose.',
    '4. Costure os pares conforme a tabela abaixo (`N` para retas, `M` para curvas contínuas da cava):',
    '',
    '| Par | Costura | Peça A | Peça B | Comprimento | Como clicar |',
    '|---:|---|---|---|---:|---|',
    ...costurasClo.pares.map(p => `| **${p.num}** | ${p.nome} | ${p.pecaA} | ${p.pecaB} | ${fmt(p.comprimentoCm)} cm | ${p.dica} |`),
    '',
    `5. Selecione a barra inferior de \`MANGA_DIR\` e \`MANGA_ESQ\` com **Edit Pattern (\`Z\`)**, ative **Elastic** e ajuste **Ratio:** \`${el.elasticRatioPct}%\` e **Strength:** \`${el.strengthSugerido}\`.`,
    `6. Na aba **Fabric**, aplique o preset sugerido **${costurasClo.presetTecidoClo}** e aperte **Barra de Espaço** para simular!`,
    '',
  ].join('\n');
}

export async function escreverPacoteCloBlusinha(pastaClo, id, modelo, raiz = null, pastaCloFinal = pastaClo) {
  await mkdir(pastaClo, { recursive: true });
  const costurasClo = construirCosturasCloBlusinha(modelo, id);
  const mapaCosturasSvgTexto = gerarMapaCosturasCloBlusinhaSvg(modelo, costurasClo, id);

  const dxfPath = path.join(pastaClo, 'molde-blusinha-aama.dxf');
  const dxfSimulacaoPath = path.join(pastaClo, 'molde-blusinha-clo-simulacao.dxf');
  const costurasJsonPath = path.join(pastaClo, 'costuras-clo.json');
  const mapaSvgPath = path.join(pastaClo, 'mapa-costuras-clo.svg');
  const scriptPath = path.join(pastaClo, 'simular_no_clo6.py');
  const tutorialPath = path.join(pastaClo, 'TUTORIAL-CLO6.md');

  const scriptTexto = gerarScriptClo6Base({
    id,
    pastaClo: pastaCloFinal,
    prefixoArquivo: 'blusinha',
    dxfSimulacaoNome: 'molde-blusinha-clo-simulacao.dxf',
    dxfAamaNome: 'molde-blusinha-aama.dxf',
  });

  const [avatarInfo] = await Promise.all([
    escreverAvatarObj(pastaClo, modelo.entradas, raiz),
    writeFile(dxfPath, gerarDxfAamaBlusinha(modelo, id), 'utf8'),
    writeFile(dxfSimulacaoPath, gerarDxfSimulacaoBlusinha(modelo, id), 'utf8'),
    writeFile(costurasJsonPath, JSON.stringify(costurasClo, null, 2) + '\n', 'utf8'),
    writeFile(mapaSvgPath, mapaCosturasSvgTexto, 'utf8'),
    writeFile(scriptPath, scriptTexto, 'utf8'),
    writeFile(tutorialPath, gerarTutorialCloBlusinhaMd(id, modelo, costurasClo), 'utf8'),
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
