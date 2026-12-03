import { caixa, d } from './geometria.mjs';
import { ESTILO, seta } from './layout.mjs';

const esc = t => String(t)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;');

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

const texto = (x, y, t, size, cor = '#18242a', peso = 'normal', ancora = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${cor}" font-weight="${peso}" text-anchor="${ancora}">${esc(t)}</text>`;

const linha = (ps, { cor, largura, traco }, fechar = false, fill = 'none', id = '') =>
  `<path ${id ? `id="${esc(id)}"` : ''} d="${d(ps, fechar)}" fill="${fill}" stroke="${cor}" stroke-width="${largura}"${traco ? ` stroke-dasharray="${traco.join(' ')}"` : ''}/>`;

const cab = (w, h, title, unidade = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}${unidade}" height="${h}${unidade}" viewBox="0 0 ${w} ${h}" font-family="Segoe UI, Arial, sans-serif" role="img"><title>${esc(title)}</title><rect width="100%" height="100%" fill="#ffffff"/>`;

const VERDE = '#205b59';
const VINHO = '#a23444';
const TEXTO = '#18242a';
const SUB = '#52656b';
const FUNDO = '#f2f6f4';

function cota(x1, y1, x2, y2, rotulo, dx = 0, dy = 0, cor = VERDE) {
  const mx = (x1 + x2) / 2 + dx;
  const my = (y1 + y2) / 2 + dy;
  return [
    linha([[x1, y1], [x2, y2]], { cor, largura: 1.4 }),
    `<circle cx="${x1}" cy="${y1}" r="2.4" fill="${cor}"/>`,
    `<circle cx="${x2}" cy="${y2}" r="2.4" fill="${cor}"/>`,
    `<rect x="${mx - 34}" y="${my - 10}" width="68" height="16" rx="3" fill="#ffffff" fill-opacity="0.92"/>`,
    texto(mx, my + 2, rotulo, 11.5, cor, 'bold', 'middle'),
  ].join('\n');
}

function resumoMargensTexto(m) {
  const base = `Lat/Ent ${fmt(m.margemLateralCm)} cm · Gancho ${fmt(m.margemGanchoCm)} cm · Cós ${fmt(m.margemCinturaCm)} cm · Barra ${fmt(m.barraCm)} cm`;
  return m.viesHongKongGancho
    ? `${base} + ${m.viesHongKongGancho.quantidadeTiras} tiras viés 45° (${fmt(m.viesHongKongGancho.larguraCorteCm)} × ${m.viesHongKongGancho.comprimentoCadaTiraCm} cm)`
    : base;
}

export function desenhoTecnicoShortSvg(modelo, id) {
  const { medidas: m, entradas: e, separacaoMedidas: sep, statusMolde } = modelo;
  const [frente, costas] = modelo.pecas;
  const boxC = caixa(costas.linha);
  const escala = Math.min(0.62, 230 / (boxC.baixo - boxC.y), 165 / (boxC.direita - boxC.x));
  const cosPx = (m.cosUtilCm * 10) * escala;

  const desenharFace = (peca, cx, topoY, rotulo) => {
    const ptsDir = peca.linha.map(([px, py]) => [cx + px * escala, topoY + cosPx + py * escala]);
    const ptsEsq = peca.linha.slice().reverse().map(([px, py]) => [cx - px * escala, topoY + cosPx + py * escala]);
    const topoCos = peca.bordas.cintura.map(([px, py]) => [cx + px * escala, topoY + py * escala]);
    const topoCosEsq = peca.bordas.cintura.slice().reverse().map(([px, py]) => [cx - px * escala, topoY + py * escala]);
    const cosPol = [...topoCosEsq, ...topoCos.map(([x, y]) => [x, y + cosPx]).reverse()];
    const lat = peca.bordas.lateral.map(([px, py]) => [cx + px * escala, topoY + cosPx + py * escala]);
    const barra = peca.bordas.barra.map(([px, py]) => [cx + px * escala, topoY + cosPx + py * escala]);
    const entre = peca.bordas.interna.map(([px, py]) => [cx + px * escala, topoY + cosPx + py * escala]);
    const ganch = peca.bordas.gancho.map(([px, py]) => [cx + px * escala, topoY + cosPx + py * escala]);

    const latTopo = lat[0];
    const latFim = lat.at(-1);
    const barInt = barra[0];
    const entTopo = entre[0];

    return [
      texto(cx, topoY - 22, rotulo, 15, VERDE, 'bold', 'middle'),
      linha([...ptsEsq, ...ptsDir], { cor: TEXTO, largura: 2 }, true, '#f7faf9'),
      linha(cosPol, { cor: TEXTO, largura: 1.8 }, true, '#dcebe6'),
      ...Array.from({ length: 7 }, (_, i) => {
        const fx = cx - 0.72 * peca.bordas.cintura.at(-1)[0] * escala + i * 0.24 * peca.bordas.cintura.at(-1)[0] * escala;
        return linha([[fx, topoY + 3], [fx, topoY + cosPx - 2]], { cor: VERDE, largura: 1, traco: [2, 2] });
      }),
      linha(ganch, { cor: SUB, largura: 1.2, traco: [4, 3] }),
      linha(
        [[barInt[0], barInt[1] - 20 * escala], [latFim[0], latFim[1] - 20 * escala]],
        { cor: SUB, largura: 1.1, traco: [3, 2] },
      ),
      cota(latTopo[0] - 28, topoY, latFim[0] - 28, latFim[1], `Lat ${fmt(m.lateralProntaCm)} cm`, -24, 0),
      cota(entTopo[0] + 18, entTopo[1], barInt[0] + 18, barInt[1], `Ent ${fmt(m.entrepernaCm)} cm`, 36, 0),
      cota(barInt[0], barInt[1] + 22, latFim[0], latFim[1] + 22, `Boca/2 ${fmt(m.bocaPernaCm / 2)} cm`, 0, 18),
      cota(
        cx,
        topoY - 8,
        latTopo[0],
        topoY - 8,
        `${rotulo === 'FRENTE' ? 'Gancho F' : 'Gancho C'} ${fmt(rotulo === 'FRENTE' ? m.ganchoFrenteComCosCm : m.ganchoCostasComCosCm)} cm`,
        0,
        -12,
        VINHO,
      ),
    ].join('\n');
  };

  const w = 1040;
  const h = 760;
  const corStatus = e.demo ? VINHO : VERDE;
  const refLinha = sep.referenciaRoupaCm.usada
    ? `Lateral ${fmt(sep.referenciaRoupaCm.lateralTotalCm)} cm (${fmt(sep.referenciaRoupaCm.corpoAbaixoDoCosCm)} + ${fmt(sep.referenciaRoupaCm.alturaCosCm)} cós) | Entreperna ${fmt(sep.referenciaRoupaCm.entrepernaCm)} cm | Acréscimo ${fmt(e.acrescimoLateralCm)} cm`
    : `Bloco calculado pelas medidas do corpo (sem peça de referência externa) | Acréscimo na barra ${fmt(e.acrescimoLateralCm)} cm`;

  const linhasTabela = [
    ['Corpo informado', `Cintura ${fmt(e.cinturaCm)} cm | Quadril ${fmt(e.quadrilCm)} cm | Coxa ${fmt(e.coxaCm)} cm | Gancho sentada ${fmt(e.alturaGanchoSentadaCm)} cm`],
    ['Origem / Ref.', refLinha],
    ['Folgas aplicadas', `Quadril +${fmt(e.folgaQuadrilCm)} cm | Coxa +${fmt(e.folgaCoxaCm)} cm | Passagem quadril +${fmt(m.folgaPassagemQuadrilCm)} cm (${sep.folgasCm.passaPeloQuadril ? 'passa sem zíper' : 'REVISAR PASSAGEM'})`],
    ['Roupa pronta', `Lateral ${fmt(m.lateralProntaCm)} cm | Cós útil ${fmt(m.cosUtilCm)} cm (elástico ${fmt(e.larguraElasticoCm)} cm) | Abertura s/ elástico ${fmt(m.aberturaAntesDoElasticoCm)} cm | Boca ${fmt(m.bocaPernaCm)} cm`],
    ['Corte e nível', `${m.nivelRotulo} · ${resumoMargensTexto(m)} · Tira cós ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm`],
  ];

  return [
    cab(w, h, `Desenho técnico — Short ${id}`),
    `<rect width="${w}" height="94" fill="${FUNDO}"/>`,
    texto(36, 32, `COSTUREIRA LAB  /  DESENHO TÉCNICO  /  ${id.toUpperCase()}  /  ${m.nivelRotulo.toUpperCase()}`, 13, VERDE, 'bold'),
    texto(36, 64, 'Shorts soltinho de tecido plano com canal para elástico', 26, TEXTO, 'bold'),
    texto(36, 84, `${statusMolde}  ·  Tecido alvo: ${e.tecido}`, 13.5, corStatus, 'bold'),
    desenharFace(frente, 280, 155, 'FRENTE'),
    desenharFace(costas, 760, 155, 'COSTAS'),
    `<rect x="36" y="492" width="${w - 72}" height="236" rx="10" fill="${FUNDO}" stroke="#d5e1dc" stroke-width="1.2"/>`,
    texto(56, 520, 'SEPARAÇÃO OBRIGATÓRIA DE MEDIDAS (CORPO × REFERÊNCIA × FOLGAS × ROUPA PRONTA × CORTE)', 13, VERDE, 'bold'),
    ...linhasTabela.flatMap(([chave, desc], idx) => [
      texto(56, 550 + idx * 34, chave + ':', 13, TEXTO, 'bold'),
      texto(195, 550 + idx * 34, desc, 12.5, SUB),
    ]),
    '</svg>\n',
  ].join('\n');
}

export function ondeMedirShortSvg(modelo) {
  const { entradas: e, medidas: m, separacaoMedidas: sep } = modelo;
  const ref = sep.referenciaRoupaCm;
  const w = 1040;
  const h = 640;

  const latMostrada = ref.usada ? ref.lateralTotalCm : m.lateralProntaCm;
  const cosMostrado = ref.usada ? ref.alturaCosCm : m.cosUtilCm;
  const corpoMostrado = ref.usada ? ref.corpoAbaixoDoCosCm : m.lateralAbaixoDoCosCm;
  const entMostrada = ref.usada ? ref.entrepernaCm : m.entrepernaCm;
  const ganchoFMostrado = ref.usada ? ref.ganchoFrenteComCosCm : m.ganchoFrenteComCosCm;
  const ganchoCMostrado = ref.usada ? ref.ganchoCostasComCosCm : m.ganchoCostasComCosCm;

  return [
    cab(w, h, 'Onde medir no corpo e no shorts'),
    `<rect width="${w}" height="82" fill="${FUNDO}"/>`,
    texto(36, 30, `COSTUREIRA LAB  /  GUIA DE MEDIÇÃO  /  ${m.nivelRotulo.toUpperCase()}`, 13, VERDE, 'bold'),
    texto(36, 62, 'Onde medir: corpo sentado (gancho vertical) vs shorts aberto na mesa', 23, TEXTO, 'bold'),

    `<rect x="36" y="106" width="468" height="498" rx="10" fill="#fbfcfb" stroke="#d5e1dc" stroke-width="1.2"/>`,
    texto(58, 136, '1. NO CORPO (GANCHO SENTADA ≠ COSTURA DO GANCHO)', 13.5, VERDE, 'bold'),
    linha([[115, 420], [320, 420], [320, 495]], { cor: '#79888c', largura: 4 }),
    linha([[130, 420], [130, 495]], { cor: '#79888c', largura: 4 }),
    texto(255, 438, 'Assento plano', 12, SUB),
    linha([[145, 210], [150, 320], [150, 416], [285, 416], [305, 495]], { cor: TEXTO, largura: 3 }),
    linha([[205, 210], [212, 315], [325, 368], [340, 495]], { cor: TEXTO, largura: 3 }),
    linha([[148, 285], [210, 285]], { cor: VERDE, largura: 3 }),
    texto(220, 289, `Cintura (altura do cós): ${fmt(e.cinturaCm)} cm`, 12.5, VERDE, 'bold'),
    linha([[148, 355], [242, 355]], { cor: VERDE, largura: 2.5, traco: [4, 3] }),
    texto(250, 358, `Quadril (parte + larga): ${fmt(e.quadrilCm)} cm`, 12.5, VERDE),
    cota(112, 285, 112, 418, `${fmt(e.alturaGanchoSentadaCm)} cm`, -44, 0, VINHO),
    texto(60, 260, 'Começa no topo do cós', 11.5, VINHO, 'bold'),
    texto(56, 442, 'Termina na cadeira', 11.5, VINHO, 'bold'),
    linha([[245, 368], [245, 418]], { cor: '#b25b28', largura: 3 }),
    texto(256, 396, `Coxa (volta): ${fmt(e.coxaCm)} cm`, 12.5, '#b25b28', 'bold'),
    texto(58, 535, `Regra crítica: gancho sentada (${fmt(e.alturaGanchoSentadaCm)} cm) é uma linha RETA vertical`, 12.5, TEXTO, 'bold'),
    texto(58, 557, 'na lateral, da cintura até o assento. A costura do gancho é CURVA', 12.5, SUB),
    texto(58, 577, 'e por isso é maior (frente + costas contornam entre as pernas).', 12.5, SUB),

    `<rect x="536" y="106" width="468" height="498" rx="10" fill="#fbfcfb" stroke="#d5e1dc" stroke-width="1.2"/>`,
    texto(558, 136, ref.usada ? '2. NO SHORTS DE REFERÊNCIA (ABERTO NA MESA)' : '2. MEDIDAS CALCULADAS DA PEÇA PRONTA', 13.5, VERDE, 'bold'),
    `<path d="M 650 205 L 890 205 L 890 226 L 915 395 L 795 395 L 770 328 L 745 395 L 625 395 L 650 226 Z" fill="#eaf2ef" stroke="${TEXTO}" stroke-width="2.2"/>`,
    linha([[650, 226], [890, 226]], { cor: VERDE, largura: 1.8, traco: [4, 3] }),
    cota(612, 205, 612, 395, `${fmt(latMostrada)} cm`, -36, 0, VERDE),
    cota(918, 205, 918, 226, `Cós ${fmt(cosMostrado)} cm`, 48, 0, VINHO),
    cota(934, 226, 934, 395, `${fmt(corpoMostrado)} cm`, 50, 0, VERDE),
    cota(770, 328, 795, 395, `Ent ${fmt(entMostrada)} cm`, 58, 6, '#b25b28'),
    linha([[770, 205], [770, 328]], { cor: VINHO, largura: 2.2, traco: [5, 3] }),
    texto(776, 272, 'Gancho (medir pelo avesso:', 11.5, VINHO, 'bold'),
    texto(776, 288, `F ${fmt(ganchoFMostrado)} / C ${fmt(ganchoCMostrado)} cm)`, 11.5, VINHO),
    cota(650, 185, 890, 185, ref.usada
      ? `Cós repouso ${ref.voltaCosEmRepousoCm ? fmt(ref.voltaCosEmRepousoCm) + ' cm' : 'a medir'}`
      : `Abertura cós ${fmt(m.aberturaAntesDoElasticoCm)} cm`, 0, -14, VERDE),
    texto(558, 452, '• Cós em repouso: elástico relaxado, sem esticar.', 12.5, SUB),
    texto(558, 474, '• Cós aberto: estique só até o tecido do canal ficar liso.', 12.5, SUB),
    texto(558, 496, '• Lateral total: do topo do cós à barra (não pare na costura do cós).', 12.5, SUB),
    texto(558, 518, '• Gancho F e C: vire do avesso e siga a curva do topo do cós à cruz.', 12.5, SUB),
    texto(558, 555, 'Atenção: malha estica no corpo; tecido plano precisa de', 12.5, TEXTO, 'bold'),
    texto(558, 577, 'abertura de tecido maior que a volta do quadril para vestir.', 12.5, TEXTO, 'bold'),
    '</svg>\n',
  ].join('\n');
}

export function moldeVetorialShortSvg(modelo, id) {
  const [frente, costas] = modelo.pecas;
  const m = modelo.medidas;
  const bF = caixa(frente.corte);
  const bC = caixa(costas.corte);
  const cosIntegrado = m.construcaoCos === 'cos_integrado';
  const cosW = cosIntegrado ? 0 : m.comprimentoTiraCosCm * 10;
  const cosH = cosIntegrado ? 0 : m.larguraTiraCosCm * 10;
  const mCinturaMm = m.margemCinturaCm * 10;
  const pad = 25;
  const dxF = pad - bF.x;
  const dyF = 45 - bF.y;
  const dxC = pad + (bF.direita - bF.x) + 35 - bC.x;
  const dyC = 45 - bC.y;
  const cosX = pad;
  const cosY = 45 + Math.max(bF.baixo - bF.y, bC.baixo - bC.y) + 35;

  const vh = m.viesHongKongGancho;
  const viesH = vh ? vh.larguraCorteCm * 10 : 0;
  const viesW = vh ? vh.comprimentoCadaTiraCm * 10 : 0;
  const extraViesH = vh ? 2 * (viesH + 18) : 0;

  const w = Math.ceil(Math.max(dxC + bC.direita + pad, cosX + cosW + pad, cosX + viesW + pad));
  const h = Math.ceil(cosY + cosH + 35 + extraViesH);

  const shift = (pts, dx, dy) => pts.map(([px, py]) => [px + dx, py + dy]);
  const renderPeca = (peca, dx, dy) => {
    const out = [linha(shift(peca.corte, dx, dy), ESTILO.corte, true, 'none', peca.id + '-corte')];
    for (const mk of peca.marcas) {
      const segs = mk.tipo === 'fio' ? seta(shift(mk.pontos, dx, dy)) : [shift(mk.pontos, dx, dy)];
      for (const s of segs) out.push(linha(s, ESTILO[mk.tipo] ?? ESTILO.costura));
    }
    for (const t of peca.texto) {
      t.linhas.forEach((l, i) => out.push(texto(t.x + dx, t.y + dy + i * 6, l, 4.5, TEXTO, i === 0 ? 'bold' : 'normal')));
    }
    return out.join('\n');
  };

  const blocosCos = [];
  if (!cosIntegrado) {
    const reservaMm = (m.reservaComprimentoTiraCosCm ?? 0) * 10;
    const cosCorte = [[cosX, cosY], [cosX + cosW, cosY], [cosX + cosW, cosY + cosH], [cosX, cosY + cosH]];
    const cosCostura = [
      [cosX + mCinturaMm, cosY + mCinturaMm],
      [cosX + cosW - mCinturaMm, cosY + mCinturaMm],
      [cosX + cosW - mCinturaMm, cosY + cosH - mCinturaMm],
      [cosX + mCinturaMm, cosY + cosH - mCinturaMm],
    ];
    const cosDobraY = m.construcaoCos === 'cos_embutido_vala'
      ? cosY + mCinturaMm + m.cosUtilCm * 10
      : cosY + cosH / 2;
    const rotuloCos = m.construcaoCos === 'cos_embutido_vala'
      ? `TIRA DO CÓS (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) — Cós embutido (+${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm reserva)`
      : `TIRA DO CÓS (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) — Inclui +${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm reserva p/ medir no short`;
    blocosCos.push(
      linha(cosCorte, ESTILO.corte, true, 'none', 'COS-corte'),
      linha(cosCostura, ESTILO.costura, true, 'none', 'COS-costura'),
      linha([[cosX + mCinturaMm, cosDobraY], [cosX + cosW - mCinturaMm, cosDobraY]], ESTILO.dobra),
      ...(reservaMm > 0 ? [linha([[cosX + cosW - reservaMm - mCinturaMm, cosY], [cosX + cosW - reservaMm - mCinturaMm, cosY + cosH]], ESTILO.fenda)] : []),
      ...seta([[cosX + 35, cosY + cosH * 0.25], [cosX + 115, cosY + cosH * 0.25]]).map(s => linha(s, ESTILO.fio)),
      texto(cosX + 14, cosY + cosH * 0.43, rotuloCos, 4.5, TEXTO, 'bold'),
    );
  } else {
    blocosCos.push(texto(cosX, cosY - 8, 'CÓS INTEGRADO: a extensão dobrada do elástico já faz parte do topo de Frente e Costas.', 4.5, VERDE, 'bold'));
  }

  const blocosVies = [];
  if (vh) {
    for (let idx = 0; idx < vh.quantidadeTiras; idx++) {
      const vy = cosY + cosH + 22 + idx * (viesH + 14);
      const vc = [[cosX, vy], [cosX + viesW, vy], [cosX + viesW, vy + viesH], [cosX, vy + viesH]];
      blocosVies.push(
        linha(vc, ESTILO.corte, true, 'none', `VIES-${idx + 1}-corte`),
        linha([[cosX, vy + 6], [cosX + viesW, vy + 6]], ESTILO.costura),
        texto(cosX + 12, vy + viesH * 0.65, `TIRA DE VIÉS HONG KONG ${idx + 1} (${fmt(vh.comprimentoCadaTiraCm)} × ${fmt(vh.larguraCorteCm)} cm a 45°)`, 4.2, TEXTO, 'bold'),
      );
    }
  }

  return [
    cab(w, h, `Molde vetorial 1:1 — Short ${id}`, 'mm'),
    texto(pad, 14, `${modelo.statusMolde}  |  Short ${id}  |  ${m.nivelRotulo}  |  Escala 1:1 (mm)`, 5.2, modelo.entradas.demo ? VINHO : VERDE, 'bold'),
    texto(pad, 22, `Linha contínua = corte c/ reserva (${resumoMargensTexto(m)})  ·  Pontilhada = margem pós-prova  ·  Tracejado = costura nominal`, 3.6, SUB),
    renderPeca(frente, dxF, dyF),
    renderPeca(costas, dxC, dyC),
    ...blocosCos,
    ...blocosVies,
    '</svg>\n',
  ].join('\n');
}

export function comparacaoShortSvg(modeloA, modeloB, idA, idB) {
  const [fA, cA] = modeloA.pecas;
  const [fB, cB] = modeloB.pecas;
  const boxA = caixa(cA.corte);
  const boxB = caixa(cB.corte);
  const maxW = Math.max(boxA.direita - boxA.x, boxB.direita - boxB.x);
  const maxH = Math.max(boxA.baixo - boxA.y, boxB.baixo - boxB.y);
  const escala = Math.min(0.8, 360 / maxH, 340 / maxW);
  const w = 1000;
  const h = 620;
  const tr = (pts, cx, cy) => pts.map(([x, y]) => [cx + x * escala, cy + y * escala]);

  return [
    cab(w, h, `Comparação ${idA} vs ${idB}`),
    `<rect width="${w}" height="82" fill="${FUNDO}"/>`,
    texto(36, 30, 'COSTUREIRA LAB  /  COMPARAÇÃO DE VERSÕES', 13, VERDE, 'bold'),
    texto(36, 62, `${idA} (${modeloA.medidas.nivelRotulo})  →  ${idB} (${modeloB.medidas.nivelRotulo})`, 20, TEXTO, 'bold'),
    texto(140, 125, 'FRENTE', 14, VERDE, 'bold'),
    linha(tr(fA.corte, 120, 150), { cor: VERDE, largura: 2 }, true),
    linha(tr(fB.corte, 120, 150), { cor: VINHO, largura: 2.2, traco: [7, 4] }, true),
    texto(600, 125, 'COSTAS', 14, VERDE, 'bold'),
    linha(tr(cA.corte, 580, 150), { cor: VERDE, largura: 2 }, true),
    linha(tr(cB.corte, 580, 150), { cor: VINHO, largura: 2.2, traco: [7, 4] }, true),
    `<rect x="36" y="512" width="${w - 72}" height="80" rx="8" fill="${FUNDO}"/>`,
    texto(56, 540, `Lateral pronta: ${fmt(modeloA.medidas.lateralProntaCm)} cm → ${fmt(modeloB.medidas.lateralProntaCm)} cm   |   Cós útil: ${fmt(modeloA.medidas.cosUtilCm)} cm → ${fmt(modeloB.medidas.cosUtilCm)} cm`, 14, TEXTO, 'bold'),
    texto(56, 566, `Entreperna: ${fmt(modeloA.medidas.entrepernaCm)} cm → ${fmt(modeloB.medidas.entrepernaCm)} cm   |   Abertura s/ elástico: ${fmt(modeloA.medidas.aberturaAntesDoElasticoCm)} cm → ${fmt(modeloB.medidas.aberturaAntesDoElasticoCm)} cm`, 13.5, SUB),
    '</svg>\n',
  ].join('\n');
}

export function planoDeCorteShortSvg(modelo, id = 'peca') {
  const [frente, costas] = modelo.pecas;
  const encaixe = modelo.encaixeTecido;
  const m = modelo.medidas;
  const bF = caixa(frente.corte);
  const bC = caixa(costas.corte);
  const wF = bF.direita - bF.x;
  const hF = bF.baixo - bF.y;
  const wC = bC.direita - bC.x;
  const hC = bC.baixo - bC.y;

  const larguraUtilMm = encaixe.larguraUtilCm * 10;
  const folgaMm = 15;
  const cabeEmLinhaUnica = 2 * wF + 2 * wC + 3 * folgaMm <= larguraUtilMm;
  const cosIntegrado = m.construcaoCos === 'cos_integrado';
  const tiraCompMm = cosIntegrado ? 0 : m.comprimentoTiraCosCm * 10;
  const tiraLargMm = cosIntegrado ? 0 : m.larguraTiraCosCm * 10;
  const vh = m.viesHongKongGancho;
  const alturaViesMm = vh ? Math.max(240, vh.comprimentoCadaTiraCm * 4.2) : 0;

  const alturaPecasMm = cabeEmLinhaUnica
    ? Math.max(hF, hC) + folgaMm
    : 2 * Math.max(hF, hC) + 2 * folgaMm;
  const cosCabemInteiro = cosIntegrado ? true : (tiraCompMm <= larguraUtilMm);
  const alturaCosAreaMm = cosIntegrado ? 0 : (cosCabemInteiro ? tiraLargMm + folgaMm : 2 * tiraLargMm + 2 * folgaMm);
  const consumoMm = Math.max(
    encaixe.consumoMinimoComMargemCm * 10,
    alturaPecasMm + alturaCosAreaMm + alturaViesMm + 40,
  );

  const wSvg = 1080;
  const padX = 95;
  const topY = 128;
  const tecidoW = wSvg - 2 * padX;
  const escala = tecidoW / larguraUtilMm;
  const tecidoH = Math.max(300, Math.round(consumoMm * escala));
  const hSvg = topY + tecidoH + 92;

  const ourelaPx = 14;
  const mx = mmX => padX + mmX * escala;
  const my = mmY => topY + mmY * escala;

  const renderPecaNoTecido = (peca, box, origMmX, origMmY, espelhar, rotulo) => {
    const pts = peca.corte.map(([px, py]) => {
      const localX = espelhar ? box.direita - px : px - box.x;
      const localY = py - box.y;
      return [mx(origMmX + localX), my(origMmY + localY)];
    });
    const costuraPts = peca.linha.map(([px, py]) => {
      const localX = espelhar ? box.direita - px : px - box.x;
      const localY = py - box.y;
      return [mx(origMmX + localX), my(origMmY + localY)];
    });
    const cx = mx(origMmX + (box.direita - box.x) * 0.48);
    const cy = my(origMmY + (box.baixo - box.y) * 0.56);
    const fioLen = Math.min(70, (box.baixo - box.y) * escala * 0.42);
    return [
      linha(pts, { cor: VERDE, largura: 1.8 }, true, '#e6f0ee'),
      linha(costuraPts, { cor: SUB, largura: 1, traco: [4, 3] }, true, 'none'),
      ...seta([[cx, cy - fioLen / 2], [cx, cy + fioLen / 2]]).map(s => linha(s, { cor: VINHO, largura: 1.4 })),
      texto(cx, cy - fioLen / 2 - 8, rotulo, 10.5, TEXTO, 'bold', 'middle'),
    ].join('\n');
  };

  const blocos = [];
  const margemLateralMm = 20;
  if (cabeEmLinhaUnica) {
    let cursorX = margemLateralMm;
    const yLinha = 22;
    blocos.push(renderPecaNoTecido(frente, bF, cursorX, yLinha, false, 'Frente E'));
    cursorX += wF + folgaMm;
    blocos.push(renderPecaNoTecido(frente, bF, cursorX, yLinha, true, 'Frente D (espelho)'));
    cursorX += wF + folgaMm;
    blocos.push(renderPecaNoTecido(costas, bC, cursorX, yLinha, false, 'Costas E'));
    cursorX += wC + folgaMm;
    blocos.push(renderPecaNoTecido(costas, bC, cursorX, yLinha, true, 'Costas D (espelho)'));
  } else {
    const y1 = 22;
    const y2 = y1 + Math.max(hF, hC) + folgaMm;
    blocos.push(renderPecaNoTecido(frente, bF, margemLateralMm, y1, false, 'Frente E'));
    blocos.push(renderPecaNoTecido(costas, bC, margemLateralMm + wF + folgaMm, y1, false, 'Costas E'));
    blocos.push(renderPecaNoTecido(frente, bF, margemLateralMm, y2, true, 'Frente D (espelho)'));
    blocos.push(renderPecaNoTecido(costas, bC, margemLateralMm + wF + folgaMm, y2, true, 'Costas D (espelho)'));
  }

  const cosYmm = 22 + alturaPecasMm + 14;
  if (cosIntegrado) {
    blocos.push(
      texto(mx(margemLateralMm), my(cosYmm), 'Cós Integrado: extensão dobrada já incluída no topo das 4 peças (sem tira separada).', 10.5, VERDE, 'bold'),
    );
  } else if (cosCabemInteiro) {
    const x1 = mx(margemLateralMm);
    const wRect = tiraCompMm * escala;
    const hRect = tiraLargMm * escala;
    const y1 = my(cosYmm);
    const reservaPx = (m.reservaComprimentoTiraCosCm ?? 0) * 10 * escala;
    blocos.push(
      `<rect x="${x1}" y="${y1}" width="${wRect}" height="${hRect}" fill="#fff7ec" stroke="${VERDE}" stroke-width="1.8"/>`,
      ...(reservaPx > 0 ? [`<rect x="${x1 + wRect - reservaPx}" y="${y1}" width="${reservaPx}" height="${hRect}" fill="#fdecee" stroke="${VINHO}" stroke-width="1.2" stroke-dasharray="4 3"/>`] : []),
      `<line x1="${x1 + 12}" y1="${y1 + hRect / 2}" x2="${x1 + wRect - 12}" y2="${y1 + hRect / 2}" stroke="${VINHO}" stroke-width="1.2" stroke-dasharray="5 3"/>`,
      texto(x1 + 10, y1 + hRect / 2 - 4, `TIRA DO CÓS (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm · inclui +${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm reserva)`, 10.5, TEXTO, 'bold'),
    );
  } else {
    const meioW = (tiraCompMm / 2 + 10) * escala;
    const hRect = tiraLargMm * escala;
    const x1 = mx(margemLateralMm);
    const y1 = my(cosYmm);
    blocos.push(
      `<rect x="${x1}" y="${y1}" width="${meioW}" height="${hRect}" fill="#fff7ec" stroke="${VERDE}" stroke-width="1.8"/>`,
      `<rect x="${x1}" y="${y1 + hRect + 8}" width="${meioW}" height="${hRect}" fill="#fff7ec" stroke="${VERDE}" stroke-width="1.8"/>`,
      texto(x1 + 8, y1 + hRect / 2 + 4, 'TIRA DO CÓS (parte 1/2 — emendar pontas)', 10, TEXTO, 'bold'),
      texto(x1 + 8, y1 + hRect + 8 + hRect / 2 + 4, 'TIRA DO CÓS (parte 2/2)', 10, TEXTO, 'bold'),
    );
  }

  if (vh) {
    const bx = mx(margemLateralMm);
    const by = my(cosYmm + alturaCosAreaMm + 10);
    const quadPx = Math.min(180, Math.max(110, Math.round(alturaViesMm * escala * 0.8)));
    blocos.push(
      `<rect x="${bx}" y="${by}" width="${quadPx}" height="${quadPx}" fill="#fdf2f4" stroke="${VINHO}" stroke-width="1.4" stroke-dasharray="5 3"/>`,
      `<line x1="${bx}" y1="${by + quadPx}" x2="${bx + quadPx}" y2="${by}" stroke="${VINHO}" stroke-width="2"/>`,
      `<line x1="${bx + 22}" y1="${by + quadPx}" x2="${bx + quadPx}" y2="${by + 22}" stroke="${VINHO}" stroke-width="1.6"/>`,
      `<line x1="${bx}" y1="${by + quadPx - 22}" x2="${bx + quadPx - 22}" y2="${by}" stroke="${VINHO}" stroke-width="1.6"/>`,
      texto(bx + quadPx + 14, by + 22, `ZONA DE VIÉS A 45° (Nível 3 — Viés Hong Kong do gancho)`, 11.5, VINHO, 'bold'),
      texto(bx + quadPx + 14, by + 40, `Cortar ${vh.quantidadeTiras} tiras em viés verdadeiro (45° da ourela): ${fmt(vh.larguraCorteCm)} × ${fmt(vh.comprimentoCadaTiraCm)} cm.`, 10.5, SUB),
    );
  }

  return [
    cab(wSvg, hSvg, `Plano de corte no tecido — Short ${id}`),
    `<rect width="${wSvg}" height="90" fill="${FUNDO}"/>`,
    texto(36, 30, `COSTUREIRA LAB  /  PLANO DE CORTE NO TECIDO (${id})`, 13, VERDE, 'bold'),
    texto(36, 56, `${m.nivelRotulo}  ·  ${modelo.perfilTecido?.nome ?? modelo.entradas.tecido}`, 20, TEXTO, 'bold'),
    texto(36, 78, `${encaixe.disposicao}  (${encaixe.observacaoLargura})`, 11.5, SUB),
    `<rect x="${padX}" y="${topY}" width="${tecidoW}" height="${tecidoH}" fill="#fbfcfd" stroke="#8aa0a7" stroke-width="1.5"/>`,
    `<rect x="${padX}" y="${topY}" width="${ourelaPx}" height="${tecidoH}" fill="#eaeff1"/>`,
    `<rect x="${padX + tecidoW - ourelaPx}" y="${topY}" width="${ourelaPx}" height="${tecidoH}" fill="#eaeff1"/>`,
    `<line x1="${padX + ourelaPx}" y1="${topY}" x2="${padX + ourelaPx}" y2="${topY + tecidoH}" stroke="#6c8289" stroke-dasharray="6 4"/>`,
    `<line x1="${padX + tecidoW - ourelaPx}" y1="${topY}" x2="${padX + tecidoW - ourelaPx}" y2="${topY + tecidoH}" stroke="#6c8289" stroke-dasharray="6 4"/>`,
    texto(padX + ourelaPx + 6, topY + 14, 'OURELA ESQUERDA (sentido do fio ↓)', 9.5, SUB, 'bold'),
    texto(padX + tecidoW - ourelaPx - 6, topY + 14, 'OURELA DIREITA (sentido do fio ↓)', 9.5, SUB, 'bold', 'end'),
    ...blocos,
    cota(padX, topY - 14, padX + tecidoW, topY - 14, `Largura útil: ${fmt(encaixe.larguraUtilCm)} cm`),
    cota(padX - 28, topY, padX - 28, topY + tecidoH, `${fmt(encaixe.consumoMinimoComMargemCm)} cm`),
    texto(padX, topY + tecidoH + 28, 'Dica prática: coloque o tecido aberto (avesso para cima) com as ourelas paralelas para cortar as peças em espelho sem risco de 2 pernas do mesmo lado.', 11.5, SUB),
    texto(padX, topY + tecidoH + 46, `Consumo mínimo estimado com margens do nível: ${fmt(encaixe.consumoMinimoComMargemCm)} cm × ${fmt(encaixe.larguraUtilCm)} cm (recomenda-se comprar ${fmt(encaixe.consumoMinimoComMargemCm + 10)} cm após pré-lavagem).`, 11.5, VERDE, 'bold'),
    '</svg>\n',
  ].join('\n');
}

/**
 * Gera prancha comparativa visual (07-benchmark-formas-reais.svg) sobrepondo o contorno nominal
 * gerado pelo Costureira Lab 2.0 ao bloco real FreeSewing Titan/Paco v4.10.2 (MIT) e métricas Aldrich.
 */
export function benchmarkFormasReaisShortSvg(modelo, id = 'peca') {
  const [frente, costas] = modelo.pecas;
  const bench = modelo.benchmarkFreeSewing;
  const ind = modelo.auditoria?.independente;
  const w = 1080;
  const h = 760;
  const escala = 0.72;

  const tr = (pts, ox, oy) => pts.map(([px, py]) => [ox + px * escala, oy + py * escala]);

  const desenharComparacaoLado = (titulo, pecaLab, benchTitan, benchPaco, ox, oy) => {
    const out = [
      texto(ox, oy - 56, titulo, 15, VERDE, 'bold'),
      linha([[ox - 10, oy], [ox + 340, oy]], { cor: '#b9c6c9', largura: 1, traco: [3, 3] }),
      linha([[ox, oy - 35], [ox, oy + 280]], { cor: '#b9c6c9', largura: 1, traco: [3, 3] }),
    ];
    if (benchTitan?.contornoRecortadoShortMm?.length > 2) {
      out.push(linha(tr(benchTitan.contornoRecortadoShortMm, ox, oy), { cor: '#1d5fa7', largura: 2.0, traco: [6, 4] }, false));
    }
    if (benchPaco?.contornoRecortadoShortMm?.length > 2) {
      out.push(linha(tr(benchPaco.contornoRecortadoShortMm, ox, oy), { cor: '#b36b00', largura: 1.8, traco: [2, 3] }, false));
    }
    out.push(linha(tr(pecaLab.linha, ox, oy), { cor: VERDE, largura: 2.4 }, true, 'rgba(32,91,89,0.06)'));
    return out.join('\n');
  };

  const gates = modelo.qualidade?.gates ?? [];
  const gatesTxt = gates.map(g => `${g.id.split('_')[0]}:${g.status}`).join(' · ');
  const r = ind?.razoesAdimensionais;
  const dg = ind?.dimensoesGlobaisObservadasMm;
  const cmp = ind?.comparacaoFreeSewing;

  return [
    cab(w, h, `Benchmark com Formas Reais — Short ${id}`),
    `<rect width="${w}" height="96" fill="${FUNDO}"/>`,
    texto(36, 30, `COSTUREIRA LAB 2.0  /  BENCHMARK CONTRA MODELOS REAIS (${id.toUpperCase()})`, 13, VERDE, 'bold'),
    texto(36, 58, 'Titan/Paco: referência anatômica recortada, não referência de barra', 20, TEXTO, 'bold'),
    texto(36, 82, `Portões: ${gatesTxt}`, 11.5, SUB, 'bold'),

    // Legenda
    linha([[36, 118], [76, 118]], { cor: VERDE, largura: 2.6 }),
    texto(84, 122, 'Costureira Lab 2.0 (linha nominal tecido plano)', 12, TEXTO, 'bold'),
    linha([[430, 118], [470, 118]], { cor: '#1d5fa7', largura: 2.2, traco: [6, 4] }),
    texto(478, 122, 'FreeSewing Titan v4.10.2 (MIT)', 12, '#1d5fa7', 'bold'),
    linha([[720, 118], [760, 118]], { cor: '#b36b00', largura: 2.0, traco: [2, 3] }),
    texto(768, 122, 'FreeSewing Paco v4.10.2 (MIT)', 12, '#b36b00', 'bold'),

    desenharComparacaoLado('FRENTE (alinhada no topo lateral)', frente, bench?.titan?.frente, bench?.paco?.frente, 90, 210),
    desenharComparacaoLado('COSTAS (alinhada no topo lateral)', costas, bench?.titan?.costas, bench?.paco?.costas, 570, 210),

    `<rect x="36" y="545" width="${w - 72}" height="184" rx="10" fill="${FUNDO}" stroke="#d5e1dc" stroke-width="1.2"/>`,
    texto(56, 573, 'CONFRONTO QUANTITATIVO DE ANATOMIA & PROPORÇÕES (MEDIDO NOS POLÍGONOS FINAIS)', 13, VERDE, 'bold'),
    texto(56, 603, `Saída do Gancho FRENTE: Lab = ${fmt((cmp?.moldeSaidaGanchoFrenteMm ?? 0) / 10)} cm (razão ${r?.saidaGanchoFrenteSobreQuadril ?? '-'})  |  FreeSewing Titan = ${fmt((cmp?.titanSaidaGanchoFrenteMm ?? 0) / 10)} cm  |  Envelope Aldrich: 4,0%–8,2% do quadril`, 12, TEXTO),
    texto(56, 629, `Saída do Gancho COSTAS: Lab = ${fmt((cmp?.moldeSaidaGanchoCostasMm ?? 0) / 10)} cm (razão ${r?.saidaGanchoCostasSobreQuadril ?? '-'})  |  FreeSewing Titan = ${fmt((cmp?.titanSaidaGanchoCostasMm ?? 0) / 10)} cm  |  Envelope Aldrich: 8,2%–14,5% do quadril`, 12, TEXTO),
    texto(56, 655, `Profundidade vertical sentada (c/ cós): ${fmt((dg?.profundidadeTotalComCosMm ?? 0) / 10)} cm (folga dinâmica +${fmt((dg?.folgaVerticalSentarMm ?? 0) / 10)} cm sobre sentada)  |  Truing cruz: ${dg?.somaBicosGanchoGraus ?? '-'}°`, 12, TEXTO),
    texto(56, 681, `Cintura F/C: desnível Frente ${fmt((ind?.pecasMedicoes?.frente?.desnivelCinturaMm ?? 0) / 10)} cm / Costas ${fmt((ind?.pecasMedicoes?.costas?.desnivelCinturaMm ?? 0) / 10)} cm  |  Reserva Tira Cós: +${fmt((dg?.reservaTiraCosMm ?? 0) / 10)} cm`, 12, TEXTO),
    texto(56, 709, `Status da Entrega: ${modelo.statusMolde}  |  Maturidade: ${modelo.qualidade?.maturidade?.nivel ?? 'M3'}`, 12.5, modelo.entradas.demo ? VINHO : VERDE, 'bold'),
    '</svg>\n',
  ].join('\n');
}

/** Compara a linha nominal, incluindo as barras originais (sem recorte). */
export function benchmarkBarraShaleSvg(modelo, id = 'peca') {
  const shale = modelo.benchmarkFreeSewing?.shale;
  const variantes = shale?.variantes ?? [];
  const w = 1080, h = 670;
  const cores = ['#205b59', '#1d5fa7', '#964100'];
  const nomes = ['Costureira Lab', 'Shale · Fit legs 0%', 'Shale · Fit legs 100%'];
  const dados = ['frente', 'costas'].map((lado, i) => {
    const lab = modelo.pecas[i];
    const [ox, oy] = lab.bordas.cintura[0];
    const normalizar = pts => pts.map(([x, y]) => [x - ox, y - oy]);
    return [{ contornoMm: normalizar(lab.linha), barraMm: normalizar(lab.bordas.barra) },
      ...variantes.map(v => v[lado])];
  });
  const pts = dados.flatMap(grupo => grupo.flatMap(p => p.contornoMm));
  const minX = Math.min(0, ...pts.map(p => p[0])), maxX = Math.max(1, ...pts.map(p => p[0]));
  const minY = Math.min(0, ...pts.map(p => p[1])), maxY = Math.max(1, ...pts.map(p => p[1]));
  const escala = Math.min(420 / (maxX - minX), 320 / (maxY - minY));
  return [
    cab(w, h, `Comparação de barra e entreperna — ${id}`),
    `<rect width="${w}" height="${h}" fill="#fff"/>`,
    texto(35, 38, 'BARRA ORIGINAL · COSTUREIRA LAB × FREESEWING SHALE', 23, TEXTO, 'bold'),
    texto(35, 65, 'Escala comum, alinhamento pelo topo lateral do corpo da peça. Linhas grossas = barras sem margem.', 14, SUB),
    ...nomes.slice(0, 1 + variantes.length).map((nome, i) => texto(35 + i * 285, 96, nome, 15, cores[i], 'bold')),
    ...dados.flatMap((grupo, i) => {
      const x0 = 50 + i * 520, y0 = 167;
      const tr = ps => ps.map(([x, y]) => [x0 + (x - minX) * escala, y0 + (y - minY) * escala]);
      return [
        texto(x0, 133, i ? 'COSTAS' : 'FRENTE', 17, VERDE, 'bold'),
        ...grupo.flatMap((p, j) => [
          linha(tr(p.contornoMm), { cor: cores[j], largura: 1.35, traco: j ? [j * 3, 4] : [] }, true),
          linha(tr(p.barraMm), { cor: cores[j], largura: 3.0, traco: j ? [j * 3, 4] : [] }, false),
        ]),
      ];
    }),
    ...variantes.map((v, i) => texto(35, 525 + i * 24,
      `Shale ${v.fitLegs * 100}%: diferença vertical do lado interno ao externo da barra · frente ${fmt(v.frente.desnívelBarraMm)} mm · costas ${fmt(v.costas.desnívelBarraMm)} mm.`,
      13, SUB)),
    texto(35, 581, `Folga de quadril solicitada: ${fmt(modelo.benchmarkFreeSewing?.folgas?.pedidaCm)} cm. Shale: ${fmt((modelo.benchmarkFreeSewing?.folgas?.shalePct ?? 0) * 100)}% sobre o quadril (limite de 20%).`, 13, SUB),
    texto(35, 605, 'A referência usa medidas estimadas de gancho e perna. Não é uma promessa de equivalência nem aprovação de caimento.', 13, SUB),
    texto(35, 633, shale?.aviso || 'Use a prova alinhavada para decidir o comprimento, o formato da barra e a mobilidade do gancho.', 13, VINHO),
    '</svg>\n',
  ].join('\n');
}
