import { Paco } from '@freesewing/paco';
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

  const titan = new Titan({
    measurements,
  }).draft();

  const paco = new Paco({
    measurements,
    options: {
      frontPockets: false,
      backPockets: false,
      elasticatedCuff: false,
    },
  }).draft();

  const titanFront = normalizarPecaTitan(titan.parts[0]['titan.front'], false, comprimentoAbaixoCosMm);
  const titanBack = normalizarPecaTitan(titan.parts[0]['titan.back'], true, comprimentoAbaixoCosMm);
  const pacoFront = normalizarPecaTitan(paco.parts[0]['paco.front'], false, comprimentoAbaixoCosMm);
  const pacoBack = normalizarPecaTitan(paco.parts[0]['paco.back'], true, comprimentoAbaixoCosMm);

  return {
    origem: '@freesewing/titan@4.10.2 & @freesewing/paco@4.10.2 (MIT)',
    medidasUsadasMm: measurements,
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
