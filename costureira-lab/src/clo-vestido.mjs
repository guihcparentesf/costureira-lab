import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { escreverAvatarObj } from './avatar-obj.mjs';
import {
  gerarBlocoPecaAama,
  gerarScriptClo6Base,
  lineDxf,
  montarArquivoDxf,
  polylineDxf,
  textDxf,
} from './clo-peca.mjs';
import { caixa, d as svgD, validarPoligono } from './geometria.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const esc = t => String(t)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const normalizarPecaParaClo = p => ({
  ...p,
  linha: p.contorno,
});

function montarCorpoInteiricoVestido(modelo) {
  const corpo = modelo.pecas[0];
  const { frente, costas, fim, indiceCostas, inicioFenda, pontaFenda } = modelo.envelope;
  const metadeDir = corpo.contorno.slice(0, indiceCostas);
  const metadeEsq = metadeDir.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  const contorno = [...metadeDir, ...metadeEsq];
  validarPoligono(contorno, 'CORPO_INTEIRICO');

  const decoteDir = [...frente.slice().reverse(), ...costas.slice(1).map(([x, y]) => [x, -y])];
  const decoteEsq = decoteDir.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  const decoteCompleto = [...decoteDir, ...decoteEsq];

  const inicioOmbroX = frente.at(-1)[0];
  const fimOmbroX = fim[0];

  return {
    id: 'CI',
    nome: 'Corpo inteiro (simétrico CLO 6)',
    quantidade: '1 peça aberta p/ simulação',
    linha: contorno,
    decoteCompleto,
    fendaLinha: [inicioFenda, pontaFenda],
    ombrosLinhas: [
      [[inicioOmbroX, 0], [fimOmbroX, 0]],
      [[-inicioOmbroX, 0], [-fimOmbroX, 0]],
    ],
    marcas: [
      { tipo: 'fio', pontos: [[85, 160], [85, 340]] },
    ],
  };
}

export function gerarDxfAamaVestido(modelo, id) {
  const [corpo, gola, revel] = modelo.pecas.map(normalizarPecaParaClo);
  const bCorpo = caixa(corpo.corte);
  const bGola = caixa(gola.corte);
  const bRevel = caixa(revel.corte);

  const wCorpo = bCorpo.direita - bCorpo.x;
  const wGola = bGola.direita - bGola.x;

  const blocos = [
    ...gerarBlocoPecaAama('CORPO_METADE', corpo, { espelho: false }),
    ...gerarBlocoPecaAama('GOLA', gola, { espelho: false }),
    ...gerarBlocoPecaAama('REVEL', revel, { espelho: false }),
  ];

  const posicoes = [
    ['CORPO_METADE', -bCorpo.x, -bCorpo.y],
    ['GOLA', wCorpo + 60 - bGola.x, -bGola.y],
    ['REVEL', wCorpo + wGola + 120 - bRevel.x, -bRevel.y],
  ];

  return montarArquivoDxf(blocos, posicoes);
}

export function gerarDxfSimulacaoVestido(modelo, id) {
  const corpoInt = montarCorpoInteiricoVestido(modelo);
  const bCI = caixa(corpoInt.linha);
  const golaW = modelo.medidas.decoteCosturaMm;
  const golaH = modelo.medidas.golaAcabadaMm;

  const blocoCorpo = [
    '0', 'BLOCK', '8', '0', '2', 'CORPO_INTEIRICO', '70', '0', '10', '0.0', '20', '0.0', '30', '0.0',
    ...polylineDxf(corpoInt.linha, 1, true),
    ...polylineDxf(corpoInt.decoteCompleto, 8, true),
    ...lineDxf(corpoInt.fendaLinha[0], corpoInt.fendaLinha[1], 11),
    ...lineDxf(corpoInt.ombrosLinhas[0][0], corpoInt.ombrosLinhas[0][1], 11),
    ...lineDxf(corpoInt.ombrosLinhas[1][0], corpoInt.ombrosLinhas[1][1], 11),
    ...lineDxf(corpoInt.marcas[0].pontos[0], corpoInt.marcas[0].pontos[1], 7),
    ...textDxf(-45, 220, `CORPO_INTEIRICO_${id}`, 15, 14),
    '0', 'ENDBLK',
  ];

  const blocoGola = [
    '0', 'BLOCK', '8', '0', '2', 'GOLA', '70', '0', '10', '0.0', '20', '0.0', '30', '0.0',
    ...polylineDxf([[0, 0], [golaW, 0], [golaW, golaH], [0, golaH]], 1, true),
    ...lineDxf([20, golaH * 0.5], [Math.min(120, golaW - 20), golaH * 0.5], 7),
    ...textDxf(20, golaH * 0.65, `GOLA_LIQUIDA_${id}`, 15, 10),
    '0', 'ENDBLK',
  ];

  const posicoes = [
    ['CORPO_INTEIRICO', -bCI.x, -bCI.y],
    ['GOLA', 0, bCI.baixo - bCI.y + 80],
  ];

  return montarArquivoDxf([...blocoCorpo, ...blocoGola], posicoes);
}

export function construirCosturasCloVestido(modelo, id) {
  const m = modelo.medidas;
  const cmVal = mmVal => Math.round(mmVal) / 10;

  const pares = [
    {
      num: 1,
      cor: '#d91c5c',
      nome: 'Lateral Direita',
      pecaA: 'CORPO_INTEIRICO (frente direita)',
      bordaA: 'Lateral direita abaixo do braço',
      pecaB: 'CORPO_INTEIRICO (costas direita)',
      bordaB: 'Lateral traseira direita',
      comprimentoCm: cmVal(m.lateralMm),
      dica: 'Da axila direita até a barra de prova (costure ambas apontando para baixo).',
    },
    {
      num: 2,
      cor: '#c86836',
      nome: 'Lateral Esquerda',
      pecaA: 'CORPO_INTEIRICO (frente esquerda)',
      bordaA: 'Lateral esquerda abaixo do braço',
      pecaB: 'CORPO_INTEIRICO (costas esquerda)',
      bordaB: 'Lateral traseira esquerda',
      comprimentoCm: cmVal(m.lateralMm),
      dica: 'Da axila esquerda até a barra de prova.',
    },
    {
      num: 3,
      cor: '#164c44',
      nome: 'Sob o Braço Direito',
      pecaA: 'CORPO_INTEIRICO (manga frente D)',
      bordaA: 'Curva sob o braço direito (frente)',
      pecaB: 'CORPO_INTEIRICO (manga costas D)',
      bordaB: 'Curva sob o braço direito (costas)',
      comprimentoCm: cmVal(m.sobBracoMm),
      dica: 'Continua da boca da manga até encontrar a axila direita.',
    },
    {
      num: 4,
      cor: '#2b7a6e',
      nome: 'Sob o Braço Esquerdo',
      pecaA: 'CORPO_INTEIRICO (manga frente E)',
      bordaA: 'Curva sob o braço esquerdo (frente)',
      pecaB: 'CORPO_INTEIRICO (manga costas E)',
      bordaB: 'Curva sob o braço esquerdo (costas)',
      comprimentoCm: cmVal(m.sobBracoMm),
      dica: 'Da boca da manga esquerda até a axila.',
    },
    {
      num: 5,
      cor: '#6a3d9a',
      nome: 'Fechar Anel da Gola Alta',
      pecaA: 'GOLA (ponta esquerda)',
      bordaA: 'Borda curta da fenda',
      pecaB: 'GOLA (ponta direita)',
      bordaB: 'Borda curta da fenda (ou manter aberto na fenda)',
      comprimentoCm: cmVal(m.golaAcabadaMm),
      dica: 'Feche apenas se quiser gola fechada contínua; para gola aberta na fenda frontal, pule este par.',
    },
    {
      num: 6,
      cor: '#2d5fa1',
      nome: 'Pregar Gola ao Decote',
      pecaA: 'GOLA (borda inferior)',
      bordaA: 'Extensão inteira da gola',
      pecaB: 'CORPO_INTEIRICO (abertura do decote)',
      bordaB: 'Contorno convertido em Hole no centro',
      comprimentoCm: cmVal(m.decoteCosturaMm),
      dica: 'No CLO 6, clique com botão direito no polígono interno do decote → Convert to Hole e costure com Free Sewing (M).',
    },
  ];

  return {
    id,
    nivel: modelo.perfilNivel?.id ?? 'iniciante',
    nivelRotulo: modelo.perfilNivel?.rotuloCompleto ?? 'Nível 1 · Iniciante',
    dxfParaSimulacaoClo: 'molde-vestido-clo-simulacao.dxf',
    dxfComMargensCorte: 'molde-vestido-aama.dxf',
    presetTecidoClo: modelo.perfilTecido?.parametroClo ?? 'Cotton_Challis_Balanced',
    unidades: 'mm (DXF e OBJ em milímetros)',
    ferramentaPrincipalClo: 'Edit Pattern (Z) para converter a linha interna do decote em Hole + Segment/Free Sewing (N / M)',
    observacaoClo: `No CLO 6, após importar molde-vestido-clo-simulacao.dxf, clique com botão direito na curva fechada central do decote → "Convert to Hole" e posicione CORPO_INTEIRICO pelos ombros acima da cabeça/pescoço do avatar. Preset sugerido: ${modelo.perfilTecido?.parametroClo ?? 'Cotton_Challis_Balanced'}.`,
    pares,
  };
}

export function gerarMapaCosturasCloVestidoSvg(modelo, costurasClo, id) {
  const corpoInt = montarCorpoInteiricoVestido(modelo);
  const bCI = caixa(corpoInt.linha);
  const escala = Math.min(0.4, 380 / Math.max(1, bCI.baixo - bCI.y));
  const wSvg = 1060;
  const hSvg = 620;

  const cx = 310;
  const cy = 300;
  const pt = ([x, y]) => [cx + x * escala, cy + y * escala];
  const outerPts = corpoInt.linha.map(pt);
  const decotePts = corpoInt.decoteCompleto.map(pt);

  const badge = (x, y, num, cor) => [
    `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="10.5" fill="${cor}" stroke="#ffffff" stroke-width="2"/>`,
    `<text x="${x.toFixed(1)}" y="${(y + 3.8).toFixed(1)}" font-size="10.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${num}</text>`,
  ].join('\n');

  const { lateral, sob } = modelo.envelope;
  const latMidD = lateral[Math.floor(lateral.length / 2)];
  const latMidC = [latMidD[0], -latMidD[1]];
  const sobMidD = sob[Math.floor(sob.length / 2)];
  const sobMidC = [sobMidD[0], -sobMidD[1]];

  const gx = 610;
  const gy = 140;
  const gw = 360;
  const gh = 48;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${wSvg}" height="${hSvg}" viewBox="0 0 ${wSvg} ${hSvg}" font-family="Segoe UI, Arial, sans-serif">`,
    `<rect width="100%" height="100%" fill="#ffffff"/>`,
    `<rect width="100%" height="74" fill="#eef4f2"/>`,
    `<text x="32" y="28" font-size="12.5" font-weight="bold" fill="#164c44">COSTUREIRA LAB · MAPA DE COSTURAS CLO 6 · VESTIDO ${esc(id.toUpperCase())}</text>`,
    `<text x="32" y="54" font-size="19.5" font-weight="bold" fill="#18242a">Corpo inteiriço com dobra no ombro e gola alta destacada</text>`,
    `<path d="${svgD(outerPts, true)}" fill="#eef4f2" stroke="#18242a" stroke-width="1.8"/>`,
    `<path d="${svgD(decotePts, true)}" fill="#ffffff" stroke="#2d5fa1" stroke-width="2" stroke-dasharray="5 3"/>`,
    `<line x1="${pt(corpoInt.ombrosLinhas[0][0])[0].toFixed(1)}" y1="${cy}" x2="${pt(corpoInt.ombrosLinhas[0][1])[0].toFixed(1)}" y2="${cy}" stroke="#52656b" stroke-dasharray="4 3"/>`,
    `<line x1="${pt(corpoInt.ombrosLinhas[1][0])[0].toFixed(1)}" y1="${cy}" x2="${pt(corpoInt.ombrosLinhas[1][1])[0].toFixed(1)}" y2="${cy}" stroke="#52656b" stroke-dasharray="4 3"/>`,
    `<text x="${cx}" y="${cy + 145}" font-size="11" font-weight="bold" fill="#164c44" text-anchor="middle">FRENTE (CORPO_INTEIRICO)</text>`,
    `<text x="${cx}" y="${cy - 135}" font-size="11" font-weight="bold" fill="#164c44" text-anchor="middle">COSTAS (dobra nos ombros)</text>`,
    badge(...pt(latMidD), 1, costurasClo.pares[0].cor),
    badge(...pt(latMidC), 1, costurasClo.pares[0].cor),
    badge(...pt([-latMidD[0], latMidD[1]]), 2, costurasClo.pares[1].cor),
    badge(...pt([-latMidC[0], latMidC[1]]), 2, costurasClo.pares[1].cor),
    badge(...pt(sobMidD), 3, costurasClo.pares[2].cor),
    badge(...pt(sobMidC), 3, costurasClo.pares[2].cor),
    badge(...pt([-sobMidD[0], sobMidD[1]]), 4, costurasClo.pares[3].cor),
    badge(...pt([-sobMidC[0], sobMidC[1]]), 4, costurasClo.pares[3].cor),
    badge(cx + 26, cy, 6, costurasClo.pares[5].cor),
    `<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="#eef4f2" stroke="#18242a" stroke-width="1.8"/>`,
    `<text x="${gx + gw / 2}" y="${gy + gh / 2 + 4}" font-size="12" font-weight="bold" fill="#164c44" text-anchor="middle">GOLA (${fmt(modelo.medidas.decoteCosturaMm / 10)} × ${fmt(modelo.medidas.golaAcabadaMm / 10)} cm)</text>`,
    badge(gx, gy + gh / 2, 5, costurasClo.pares[4].cor),
    badge(gx + gw, gy + gh / 2, 5, costurasClo.pares[4].cor),
    badge(gx + gw / 2, gy + gh, 6, costurasClo.pares[5].cor),
    `<rect x="${gx}" y="220" width="415" height="350" rx="10" fill="#f8faf9" stroke="#d5e1dc" stroke-width="1.2"/>`,
    `<text x="${gx + 16}" y="248" font-size="12.5" font-weight="bold" fill="#164c44">PARES DE COSTURA NO CLO 6</text>`,
    ...costurasClo.pares.map((par, idx) => {
      const yy = 280 + idx * 50;
      return [
        `<circle cx="${gx + 24}" cy="${yy - 4}" r="8" fill="${par.cor}"/>`,
        `<text x="${gx + 24}" y="${yy}" font-size="9.5" font-weight="bold" fill="#ffffff" text-anchor="middle">${par.num}</text>`,
        `<text x="${gx + 40}" y="${yy}" font-size="11.5" font-weight="bold" fill="#18242a">${esc(par.nome)} (${fmt(par.comprimentoCm)} cm)</text>`,
        `<text x="${gx + 40}" y="${yy + 15}" font-size="10.2" fill="#52656b">${esc(par.dica.slice(0, 62))}</text>`,
      ].join('\n');
    }),
    '</svg>\n',
  ].join('\n');
}

export function gerarTutorialCloVestidoMd(id, modelo, costurasClo) {
  return [
    `# Tutorial CLO Standalone 6.0 · Vestido \`${id}\` (${costurasClo.nivelRotulo})`,
    '',
    'Guia para simular a parte superior do **vestido midi inteiriço sem costura nos ombros com gola alta** sobre o avatar sob medida no CLO Standalone 6.0.',
    '',
    '> **Importante:** A simulação 3D no CLO ajuda a visualizar proporções e queda, mas não substitui a prova alinhavada no tecido real.',
    '',
    '## Arquivos nesta pasta (`clo/`)',
    '- `avatar-corpo-mm.obj` — Manequim 3D fechado em milímetros com normais suavizadas.',
    '- `avatar-conferencia.json` — Conferência das medidas do avatar.',
    '- `molde-vestido-clo-simulacao.dxf` — **RECOMENDADO para simular no CLO 6:** `CORPO_INTEIRICO` simétrico sem margens + linha interna do decote e `GOLA` na altura acabada.',
    '- `molde-vestido-aama.dxf` — Molde completo AAMA 1:1 com margens.',
    '- `mapa-costuras-clo.svg`, `costuras-clo.json`, `simular_no_clo6.py`.',
    '',
    '## Passos no CLO 6',
    '1. Importe `avatar-corpo-mm.obj` (**Load as Avatar**, `mm`) e **`molde-vestido-clo-simulacao.dxf`** (`Add`, `mm`).',
    '2. Com **Edit Pattern (`Z`)**, clique com botão direito sobre a curva interna fechada do decote dentro de `CORPO_INTEIRICO` e escolha **Convert to Hole** (e opcionalmente corte a fenda frontal com **Cut**).',
    '3. Eleve `CORPO_INTEIRICO` horizontalmente acima dos ombros do avatar (frente virada para `+Z`, costas para `-Z`).',
    '4. Costure os pares numerados:',
    '',
    '| Par | Costura | Comprimento | Orientação |',
    '|---:|---|---:|---|',
    ...costurasClo.pares.map(p => `| **${p.num}** | ${p.nome} | ${fmt(p.comprimentoCm)} cm | ${p.dica} |`),
    '',
    `5. Ajuste o tecido na aba **Fabric** para **${costurasClo.presetTecidoClo}** e pressione **Barra de Espaço** para simular!`,
    '',
  ].join('\n');
}

export async function escreverPacoteCloVestido(pastaClo, id, modelo, raiz = null, pastaCloFinal = pastaClo) {
  await mkdir(pastaClo, { recursive: true });
  const costurasClo = construirCosturasCloVestido(modelo, id);
  const mapaCosturasSvgTexto = gerarMapaCosturasCloVestidoSvg(modelo, costurasClo, id);

  const p = modelo.valores.perfil;
  const entradasAvatar = {
    bustoCm: p.bustoCm,
    cinturaCm: p.cinturaCm,
    quadrilCm: p.quadrilCm,
  };

  const dxfPath = path.join(pastaClo, 'molde-vestido-aama.dxf');
  const dxfSimulacaoPath = path.join(pastaClo, 'molde-vestido-clo-simulacao.dxf');
  const costurasJsonPath = path.join(pastaClo, 'costuras-clo.json');
  const mapaSvgPath = path.join(pastaClo, 'mapa-costuras-clo.svg');
  const scriptPath = path.join(pastaClo, 'simular_no_clo6.py');
  const tutorialPath = path.join(pastaClo, 'TUTORIAL-CLO6.md');

  const scriptTexto = gerarScriptClo6Base({
    id,
    pastaClo: pastaCloFinal,
    prefixoArquivo: 'vestido',
    dxfSimulacaoNome: 'molde-vestido-clo-simulacao.dxf',
    dxfAamaNome: 'molde-vestido-aama.dxf',
  });

  const [avatarInfo] = await Promise.all([
    escreverAvatarObj(pastaClo, entradasAvatar, raiz),
    writeFile(dxfPath, gerarDxfAamaVestido(modelo, id), 'utf8'),
    writeFile(dxfSimulacaoPath, gerarDxfSimulacaoVestido(modelo, id), 'utf8'),
    writeFile(costurasJsonPath, JSON.stringify(costurasClo, null, 2) + '\n', 'utf8'),
    writeFile(mapaSvgPath, mapaCosturasSvgTexto, 'utf8'),
    writeFile(scriptPath, scriptTexto, 'utf8'),
    writeFile(tutorialPath, gerarTutorialCloVestidoMd(id, modelo, costurasClo), 'utf8'),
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
