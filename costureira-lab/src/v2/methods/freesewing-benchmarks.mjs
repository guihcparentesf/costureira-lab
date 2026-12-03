import { Bella } from '@freesewing/bella';
import { Breanna } from '@freesewing/breanna';
import { Paco } from '@freesewing/paco';
import { Shale } from '@freesewing/shale';
import { Titan } from '@freesewing/titan';

/**
 * Benchmark independente real usando blocos MIT do FreeSewing v4.10.2 (Titan & Paco).
 * Converte medidas de entrada do Costureira Lab para o conjunto antropométrico exigido pelo Titan/Paco
 * e extrai contornos normalizados e dimensões anatômicas reais (em mm) para confronto e prancha visual.
 */

function amostrarPathParaPoligono(pathObj, passosCurva = 12) {
  if (!pathObj || !Array.isArray(pathObj.ops)) return [];
  const pts = [];
  let atual = [0, 0];
  for (const op of pathObj.ops) {
    if (op.type === 'move' && op.to) {
      atual = [op.to.x, op.to.y];
      pts.push(atual);
    } else if (op.type === 'line' && op.to) {
      atual = [op.to.x, op.to.y];
      pts.push(atual);
    } else if (op.type === 'curve' && op.cp1 && op.cp2 && op.to) {
      const a = atual;
      const b = [op.cp1.x, op.cp1.y];
      const c = [op.cp2.x, op.cp2.y];
      const d = [op.to.x, op.to.y];
      for (let i = 1; i <= passosCurva; i++) {
        const t = i / passosCurva;
        const u = 1 - t;
        pts.push([
          a[0] * u ** 3 + 3 * b[0] * u * u * t + 3 * c[0] * u * t * t + d[0] * t ** 3,
          a[1] * u ** 3 + 3 * b[1] * u * u * t + 3 * c[1] * u * t * t + d[1] * t ** 3,
        ]);
      }
      atual = d;
    }
  }
  return pts;
}

function recortarAbaixoDaAltura(pts, yMin, yMax) {
  return pts.filter(([, y]) => y >= yMin - 5 && y <= yMax + 5);
}

/**
 * Normaliza a peça do Titan/Paco para o mesmo referencial do Costureira Lab:
 * origem X=0 na lateral da cintura (orientação positiva da lateral para o centro/gancho),
 * Y=0 no topo da cintura lateral (+Y descendo até a barra).
 */
function normalizarPecaTitan(part, isBack, alturaCorteMm) {
  const p = part.points;
  const sinalX = isBack ? -1 : 1;
  const xBase = p.waistOut?.x ?? 0;
  const yBase = p.styleWaistOut?.y ?? p.waistOut?.y ?? 0;
  const norm = ([x, y]) => [sinalX * (x - xBase), y - yBase];

  const seamPts = amostrarPathParaPoligono(part.paths?.seam)
    .map(norm)
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

  const fork = p.fork ? norm([p.fork.x, p.fork.y]) : null;
  const seatCentre = isBack
    ? (p.cbSeat ? norm([p.cbSeat.x, p.cbSeat.y]) : null)
    : (p.cfSeat ? norm([p.cfSeat.x, p.cfSeat.y]) : null);
  const waistIn = p.styleWaistIn ? norm([p.styleWaistIn.x, p.styleWaistIn.y])
    : (p.waistIn ? norm([p.waistIn.x, p.waistIn.y]) : null);
  const waistOut = p.styleWaistOut ? norm([p.styleWaistOut.x, p.styleWaistOut.y])
    : (p.waistOut ? norm([p.waistOut.x, p.waistOut.y]) : [0, 0]);

  const saidaGanchoMm = fork && seatCentre
    ? Math.round((fork[0] - seatCentre[0]) * 10) / 10
    : null;
  const profundidadeGanchoMm = fork ? Math.round(fork[1] * 10) / 10 : null;
  const desnivelCinturaMm = waistIn ? Math.round((waistIn[1] - waistOut[1]) * 10) / 10 : null;

  // Para overlay limpo na altura do shorts (mantém pontos dentro da faixa do shorts + fecha barra na alturaCorteMm)
  const contornosShorts = recortarAbaixoDaAltura(seamPts, -70, alturaCorteMm);

  return {
    forkMm: fork,
    seatCentreMm: seatCentre,
    waistInMm: waistIn,
    waistOutMm: waistOut,
    saidaGanchoMm,
    profundidadeGanchoMm,
    desnivelCinturaMm,
    contornoSeamMm: seamPts,
    contornoRecortadoShortMm: contornosShorts,
  };
}

export function gerarBenchmarkFreeSewingShorts({
  cinturaCm,
  quadrilCm,
  alturaGanchoSentadaCm,
  comprimentoAbaixoCosMm = 310,
  folgaQuadrilCm = 11,
  coxaCm,
  entrepernaCm,
}) {
  const cinturaMm = cinturaCm * 10;
  const quadrilMm = quadrilCm * 10;
  const ganchoSentadaMm = alturaGanchoSentadaCm * 10;
  // Em modelo pull-on sem zíper, a cintura do molde precisa passar pelo quadril; no Titan usamos waist = quadril para simular a abertura pull-on sem pence e seat = quadril.
  const measurements = {
    waist: Math.max(cinturaMm, quadrilMm * 0.92),
    waistBack: Math.max(cinturaMm, quadrilMm * 0.92) * 0.49,
    hips: quadrilMm * 0.95,
    seat: quadrilMm,
    seatBack: quadrilMm * 0.52,
    waistToSeat: Math.round(ganchoSentadaMm * 0.78),
    waistToHips: Math.round(ganchoSentadaMm * 0.48),
    waistToUpperLeg: ganchoSentadaMm,
    waistToKnee: 560,
    waistToFloor: 1020,
    knee: Math.max(380, quadrilMm * 0.42),
    crossSeam: Math.round(ganchoSentadaMm * 2.85),
    crossSeamFront: Math.round(ganchoSentadaMm * 1.28),
    crossSeamBack: Math.round(ganchoSentadaMm * 1.57),
    inseam: Math.max(680, 1020 - ganchoSentadaMm),
    ankle: 280,
  };

  const easePedido = folgaQuadrilCm / quadrilCm;
  const folgas = { pedidaCm: folgaQuadrilCm,
    titanPct: Math.min(0.10, easePedido), pacoPct: Math.min(0.15, easePedido),
    shalePct: Math.min(0.20, easePedido) };
  const titan = new Titan({
    measurements,
    options: { seatEase: folgas.titanPct },
  }).draft();

  const paco = new Paco({
    measurements,
    options: {
      seatEase: folgas.pacoPct,
      frontPockets: false,
      backPockets: false,
      elasticatedCuff: false,
    },
  }).draft();

  const titanFront = normalizarPecaTitan(titan.parts[0]['titan.front'], false, comprimentoAbaixoCosMm);
  const titanBack = normalizarPecaTitan(titan.parts[0]['titan.back'], true, comprimentoAbaixoCosMm);
  const pacoFront = normalizarPecaTitan(paco.parts[0]['paco.front'], false, comprimentoAbaixoCosMm);
  const pacoBack = normalizarPecaTitan(paco.parts[0]['paco.back'], true, comprimentoAbaixoCosMm);

  // Shale é um shorts real; não recortar, redimensionar nem endireitar sua barra.
  const medidasShale = {
    ...measurements, waist: cinturaMm, upperLeg: (coxaCm ?? quadrilCm * 0.5) * 10,
    crotchDepth: ganchoSentadaMm,
  };
  // Evita uma terceira estimativa derivada de duas medidas não aferidas.
  delete medidasShale.inseam;
  delete medidasShale.waistToFloor;
  const proporcaoEntreperna = Math.max(0.10, Math.min(0.75, (entrepernaCm ?? 12) * 10 / ganchoSentadaMm));
  function varianteShale(fitLegs) {
    const { parts: [partes] } = new Shale({ measurements: medidasShale, options: {
      pocket: 'none', splitParts: true, elasticOnlyOnBack: false, waistReduction: 0,
      stretch: 0, ease: folgas.shalePct, fitLegs, inseam: proporcaoEntreperna,
    } }).draft();
    const normalizar = (part, costas) => {
      const p = part.points;
      const { x, y } = p.styleWaistOut;
      const normalizarPath = path => amostrarPathParaPoligono(path)
        .map(([px, py]) => [(costas ? -1 : 1) * (px - x), py - y])
        .filter(([px, py]) => Number.isFinite(px) && Number.isFinite(py));
      const sufixo = costas ? 'Back' : 'Front';
      const barra = normalizarPath(part.paths['leg' + sufixo]);
      const contorno = normalizarPath(part.paths['seam' + sufixo]);
      return { contornoMm: contorno, barraMm: barra, desnívelBarraMm: p['leg' + sufixo].y - p.legOut.y };
    };
    if (!partes?.['shale.front']?.points?.styleWaistOut || !partes?.['shale.back']?.points?.styleWaistOut) return null;
    const frente = normalizar(partes['shale.front'], false);
    const costas = normalizar(partes['shale.back'], true);
    if (![frente, costas].every(p => p.contornoMm.length > 2 && p.barraMm.length > 2 && Number.isFinite(p.desnívelBarraMm))) return null;
    return { fitLegs, frente, costas };
  }
  let variantesShale = [];
  let avisoShale = null;
  try {
    variantesShale = [varianteShale(0), varianteShale(1)].filter(Boolean);
  } catch {
    avisoShale = 'As medidas/proporções não produziram um contorno comparável nesta referência.';
  }
  if (variantesShale.length !== 2) avisoShale ??= 'Comparação parcial: o Shale não gerou as duas variantes.';
  return {
    origem: '@freesewing/titan@4.10.2 & @freesewing/paco@4.10.2 (MIT)',
    medidasUsadasMm: measurements,
    folgas,
    aviso: 'Titan e Paco são referências anatômicas recortadas, não referência de barra. Folga externa limitada ao intervalo de cada método.',
    shale: { origem: '@freesewing/shale@4.10.2 (MIT)', medidasUsadasMm: medidasShale, proporcaoEntreperna,
      estimadas: ['seatBack', 'knee', 'hips', 'waistToKnee', 'waistToSeat', 'waistToHips', 'crossSeam', 'crossSeamFront',
        ...(coxaCm == null ? ['upperLeg'] : [])],
      aproximadas: ['crotchDepth', 'waistToUpperLeg'],
      variantes: variantesShale, aviso: avisoShale,
    },
    titan: {
      frente: titanFront,
      costas: titanBack,
    },
    paco: {
      frente: pacoFront,
      costas: pacoBack,
    },
    resumoComparativo: {
      titanSaidaGanchoFrenteMm: titanFront.saidaGanchoMm,
      titanSaidaGanchoCostasMm: titanBack.saidaGanchoMm,
      titanProfundidadeGanchoMm: titanFront.profundidadeGanchoMm,
      titanDesnivelCinturaFrenteMm: titanFront.desnivelCinturaMm,
      titanDesnivelCinturaCostasMm: titanBack.desnivelCinturaMm,
      pacoSaidaGanchoFrenteMm: pacoFront.saidaGanchoMm,
      pacoSaidaGanchoCostasMm: pacoBack.saidaGanchoMm,
    },
  };
}

function normalizarPecaCorpinho(part, { originPointKey = 'cfNeck', flipX = false } = {}) {
  const seamPts = amostrarPathParaPoligono(part?.paths?.seam)
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (!seamPts.length) {
    return {
      contornoSeamMm: [],
      larguraTotalMm: 0,
      alturaTotalMm: 0,
      profundidadeCavaMm: null,
      ombroMm: null,
    };
  }
  const p = part.points || {};
  const minX = Math.min(...seamPts.map(([x]) => x));
  const maxX = Math.max(...seamPts.map(([x]) => x));
  const minY = Math.min(...seamPts.map(([, y]) => y));
  const maxY = Math.max(...seamPts.map(([, y]) => y));
  const xRef = p[originPointKey] && Number.isFinite(p[originPointKey].x) ? p[originPointKey].x : (flipX ? maxX : minX);
  const norm = ([x, y]) => [flipX ? (xRef - x) : (x - xRef), y - minY];
  const normPts = seamPts.map(norm);
  const hps = p.hps ? norm([p.hps.x, p.hps.y]) : null;
  const shoulder = p.shoulder ? norm([p.shoulder.x, p.shoulder.y]) : null;
  const armhole = p.armhole ? norm([p.armhole.x, p.armhole.y]) : null;

  return {
    contornoSeamMm: normPts,
    larguraTotalMm: Math.round((maxX - minX) * 10) / 10,
    alturaTotalMm: Math.round((maxY - minY) * 10) / 10,
    profundidadeCavaMm: (hps && armhole) ? Math.round((armhole[1] - hps[1]) * 10) / 10 : null,
    ombroMm: (hps && shoulder) ? Math.round(Math.hypot(shoulder[0] - hps[0], shoulder[1] - hps[1]) * 10) / 10 : null,
  };
}

/**
 * Benchmark independente real para corpinho + manga feminina usando @freesewing/bella & @freesewing/breanna (MIT).
 */
export function gerarBenchmarkFreeSewingBlusinha({
  bustoCm,
  cinturaCm,
  quadrilCm,
  ombroCm,
  bracoCm,
  punhoCm,
  ombroAteCinturaCm,
  mangaDesdePescocoCm,
  profundidadeCavaCm,
}) {
  const chest = Math.round(bustoCm * 10);
  const highBust = Math.round(chest * 0.945);
  const waist = Math.round(cinturaCm * 10);
  const hips = Math.round(quadrilCm * 10);
  const neck = Math.max(330, Math.round(chest * 0.38));
  const ombroMm = Math.round(ombroCm * 10);
  const ombroCinturaMm = Math.round(ombroAteCinturaCm * 10);
  const cavaMm = profundidadeCavaCm ? Math.round(profundidadeCavaCm * 10) : Math.round(219 * Math.sqrt(bracoCm / 27));
  const sleeveLenMm = Math.max(450, Math.round((mangaDesdePescocoCm - ombroCm) * 10));

  const measurements = {
    chest,
    highBust,
    highBustFront: Math.round(highBust * 0.515),
    bustFront: Math.round(chest * 0.53),
    underbust: Math.max(waist + 20, Math.round(chest * 0.85)),
    bustSpan: Math.round(chest * 0.2),
    waist,
    waistBack: Math.round(waist * 0.485),
    hips,
    neck,
    shoulderToShoulder: Math.round(ombroMm * 2 + neck * 0.42),
    shoulderSlope: 13,
    hpsToBust: Math.round(ombroCinturaMm * 0.64),
    hpsToWaistBack: ombroCinturaMm,
    hpsToWaistFront: ombroCinturaMm + 20,
    waistToArmpit: Math.max(150, ombroCinturaMm - cavaMm),
    waistToHips: 200,
    biceps: Math.round(bracoCm * 10),
    shoulderToWrist: sleeveLenMm,
    wrist: Math.round(punhoCm * 10),
  };

  const bella = new Bella({ measurements }).draft();
  const breanna = new Breanna({ measurements }).draft();

  const bellaFrente = normalizarPecaCorpinho(bella.parts[0]['bella.frontSideDart'], { originPointKey: 'cfNeck', flipX: false });
  const bellaCostas = normalizarPecaCorpinho(bella.parts[0]['bella.back'], { originPointKey: 'cbNeck', flipX: false });
  const breannaFrente = normalizarPecaCorpinho(breanna.parts[0]['breanna.front'], { originPointKey: 'cfNeck', flipX: false });
  const breannaCostas = normalizarPecaCorpinho(breanna.parts[0]['breanna.back'], { originPointKey: 'cbNeck', flipX: false });

  return {
    origem: '@freesewing/bella@4.10.2 & @freesewing/breanna@4.10.2 (MIT)',
    medidasUsadasMm: measurements,
    bella: {
      frente: bellaFrente,
      costas: bellaCostas,
    },
    breanna: {
      frente: breannaFrente,
      costas: breannaCostas,
    },
    resumoComparativo: {
      bellaLarguraFrenteMm: bellaFrente.larguraTotalMm,
      bellaLarguraCostasMm: bellaCostas.larguraTotalMm,
      bellaProfundidadeCavaFrenteMm: bellaFrente.profundidadeCavaMm,
      bellaOmbroFrenteMm: bellaFrente.ombroMm,
      breannaLarguraFrenteMm: breannaFrente.larguraTotalMm,
      breannaLarguraCostasMm: breannaCostas.larguraTotalMm,
      breannaProfundidadeCavaFrenteMm: breannaFrente.profundidadeCavaMm,
      breannaOmbroFrenteMm: breannaFrente.ombroMm,
    },
  };
}

/**
 * Benchmark independente real para corpo feminino solto usado como base anatômica do Kimono Drop-Shoulder (@freesewing/breanna v4.10.2 MIT).
 */
export function gerarBenchmarkFreeSewingKimono({
  bustoCm,
  cinturaCm,
  quadrilCm,
  pescocoCm = 36,
  ombroCm = 12.5,
  bracoCm = 29,
  comprimentoCm = 78,
}) {
  const chest = Math.round(bustoCm * 10);
  const highBust = Math.round(chest * 0.945);
  const waist = Math.round(cinturaCm * 10);
  const hips = Math.round(quadrilCm * 10);
  const neck = Math.max(320, Math.round(pescocoCm * 10));
  const ombroMm = Math.round(ombroCm * 10);
  const comprimentoTroncoMm = Math.min(460, Math.max(380, Math.round(comprimentoCm * 5.2)));

  const measurements = {
    chest,
    highBust,
    highBustFront: Math.round(highBust * 0.515),
    bustFront: Math.round(chest * 0.53),
    underbust: Math.max(waist + 20, Math.round(chest * 0.85)),
    bustSpan: Math.round(chest * 0.2),
    waist,
    waistBack: Math.round(waist * 0.485),
    hips,
    neck,
    shoulderToShoulder: Math.round(ombroMm * 2 + neck * 0.42),
    shoulderSlope: 13,
    hpsToBust: Math.round(comprimentoTroncoMm * 0.62),
    hpsToWaistBack: comprimentoTroncoMm,
    hpsToWaistFront: comprimentoTroncoMm + 20,
    waistToArmpit: Math.max(150, Math.round(comprimentoTroncoMm * 0.46)),
    waistToHips: 200,
    biceps: Math.round(bracoCm * 10),
    shoulderToWrist: 560,
    wrist: 200,
  };

  const breanna = new Breanna({ measurements }).draft();
  const breannaFrente = normalizarPecaCorpinho(breanna.parts[0]['breanna.front'], { originPointKey: 'cfNeck', flipX: false });
  const breannaCostas = normalizarPecaCorpinho(breanna.parts[0]['breanna.back'], { originPointKey: 'cbNeck', flipX: false });

  return {
    origem: '@freesewing/breanna@4.10.2 (MIT)',
    medidasUsadasMm: measurements,
    breanna: {
      frente: breannaFrente,
      costas: breannaCostas,
    },
    resumoComparativo: {
      breannaLarguraFrenteMm: breannaFrente.larguraTotalMm,
      breannaLarguraCostasMm: breannaCostas.larguraTotalMm,
      breannaProfundidadeCavaFrenteMm: breannaFrente.profundidadeCavaMm,
      breannaOmbroFrenteMm: breannaFrente.ombroMm,
    },
  };
}
