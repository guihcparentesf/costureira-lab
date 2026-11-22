import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const N_RING = 48;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const smooth = t => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

function perimetro(pts) {
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % pts.length];
    total += Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));
  }
  return total;
}

function raiosElipse(circM, razao) {
  const h = ((razao - 1) / (razao + 1)) ** 2;
  const b = circM / (Math.PI * (razao + 1) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))));
  const a = razao * b;
  const pts = Array.from({ length: N_RING }, (_, k) => {
    const ang = (k * 2 * Math.PI) / N_RING;
    return [a * Math.cos(ang), b * Math.sin(ang)];
  });
  const p = perimetro(pts);
  return [a * circM / p, b * circM / p];
}

function interpChaves(chaves, v) {
  let idx = 0;
  while (idx < chaves.length - 2 && chaves[idx + 1][0] < v) idx++;
  const [v0, rx0, ry0, yo0 = 0] = chaves[idx];
  const [v1, rx1, ry1, yo1 = 0] = chaves[idx + 1];
  const t = smooth((v - v0) / Math.max(1e-6, v1 - v0));
  return [
    rx0 + (rx1 - rx0) * t,
    ry0 + (ry1 - ry0) * t,
    yo0 + (yo1 - yo0) * t,
  ];
}

function construirLoftObj(nome, aneis, offsetVertices, fecharBase = true, fecharTopo = true) {
  const linhas = [`o ${nome}`];
  const coords = [];
  for (const anel of aneis) {
    for (const [x, y, z] of anel) {
      // Converte metros (Z-up) para milimetros com eixo Y para cima (padrao CLO Standalone 6.0, +Z frente)
      const p = [x * 1000, z * 1000, -y * 1000];
      coords.push(p);
      linhas.push(`v ${p[0].toFixed(3)} ${p[1].toFixed(3)} ${p[2].toFixed(3)}`);
    }
  }

  const normais = coords.map(() => [0, 0, 0]);
  const acumularTri = (ia, ib, ic) => {
    const a = coords[ia];
    const b = coords[ib];
    const c = coords[ic];
    const abx = b[0] - a[0];
    const aby = b[1] - a[1];
    const abz = b[2] - a[2];
    const acx = c[0] - a[0];
    const acy = c[1] - a[1];
    const acz = c[2] - a[2];
    const nx = aby * acz - abz * acy;
    const ny = abz * acx - abx * acz;
    const nz = abx * acy - aby * acx;
    for (const idx of [ia, ib, ic]) {
      normais[idx][0] += nx;
      normais[idx][1] += ny;
      normais[idx][2] += nz;
    }
  };

  const nAneis = aneis.length;
  const faces = [];
  for (let j = 0; j < nAneis - 1; j++) {
    for (let i = 0; i < N_RING; i++) {
      const ni = (i + 1) % N_RING;
      const ia = j * N_RING + i;
      const ib = j * N_RING + ni;
      const ic = (j + 1) * N_RING + ni;
      const id = (j + 1) * N_RING + i;
      acumularTri(ia, ib, ic);
      acumularTri(ia, ic, id);
      const a = offsetVertices + ia;
      const b = offsetVertices + ib;
      const c = offsetVertices + ic;
      const d = offsetVertices + id;
      faces.push(`f ${a}//${a} ${b}//${b} ${c}//${c} ${d}//${d}`);
    }
  }

  for (const n of normais) {
    const comp = Math.hypot(n[0], n[1], n[2]);
    const [nx, ny, nz] = comp > 1e-8 ? [n[0] / comp, n[1] / comp, n[2] / comp] : [0, 1, 0];
    linhas.push(`vn ${nx.toFixed(5)} ${ny.toFixed(5)} ${nz.toFixed(5)}`);
  }
  linhas.push(...faces);

  if (fecharBase) {
    const base = Array.from({ length: N_RING }, (_, i) => {
      const idx = offsetVertices + (N_RING - 1 - i);
      return `${idx}//${idx}`;
    });
    linhas.push('f ' + base.join(' '));
  }
  if (fecharTopo) {
    const topoIni = offsetVertices + (nAneis - 1) * N_RING;
    const topo = Array.from({ length: N_RING }, (_, i) => {
      const idx = topoIni + i;
      return `${idx}//${idx}`;
    });
    linhas.push('f ' + topo.join(' '));
  }
  return {
    linhas,
    totalVertices: nAneis * N_RING,
  };
}

async function lerCorpoPrivado(raiz) {
  if (!raiz) return null;
  try {
    const raw = await readFile(path.join(raiz, 'privado', 'corpo-avatar.json'), 'utf8');
    const dados = JSON.parse(raw.replace(/^\uFEFF/, ''));
    return dados.medidasConfirmadasCorpo ?? dados;
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    return null;
  }
}

function resolverMedidasCorpo(entradas, corpoPrivado) {
  const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : fallback);
  const cinturaCos = num(entradas.cinturaCm, 80);
  const quadril = num(entradas.quadrilCm, 98);
  const coxa = num(entradas.coxaCm, 54);
  const ganchoSentada = num(entradas.alturaGanchoSentadaCm, 25);

  const privado = corpoPrivado ?? {};
  const origem = {};
  const pegar = (campo, estimado, valorEntrada = null) => {
    if (typeof privado[campo] === 'number' && Number.isFinite(privado[campo]) && privado[campo] > 0) {
      origem[campo] = 'confirmada (privado/corpo-avatar.json)';
      return privado[campo];
    }
    if (typeof valorEntrada === 'number' && Number.isFinite(valorEntrada) && valorEntrada > 0) {
      origem[campo] = 'confirmada (entradas do molde)';
      return valorEntrada;
    }
    origem[campo] = 'estimada proporcionalmente para o avatar';
    return Math.round(estimado * 10) / 10;
  };

  const alturaCm = pegar('alturaCm', 164, entradas.alturaCm);
  const cinturaNaturalCm = pegar('cinturaNaturalCm', Math.max(55, cinturaCos * 0.93), entradas.bustoCm ? cinturaCos : null);
  const bustoCm = pegar('bustoCm', Math.max(70, quadril * 0.92), entradas.bustoCm);
  const ombroAteCinturaCm = pegar('ombroAteCinturaCm', alturaCm * 0.22, entradas.ombroAteCinturaCm);
  const cinturaAoQuadrilCm = pegar('cinturaAoQuadrilCm', Math.max(16, ganchoSentada * 0.92), entradas.cinturaAoQuadrilCm);
  const ombroAOmbroCostasCm = pegar('ombroAOmbroCostasCm', Math.max(36, bustoCm * 0.45), entradas.ombroAOmbroCostasCm);
  const ombroCm = pegar('ombroCm', 13, entradas.ombroCm);
  const bracoDesdeOmbroCm = pegar('bracoDesdeOmbroCm', alturaCm * 0.32,
    entradas.mangaDesdePescocoCm && entradas.ombroCm ? Math.max(20, entradas.mangaDesdePescocoCm - entradas.ombroCm) : null);
  const pescocoCm = pegar('pescocoCm', Math.max(28, bustoCm * 0.38));
  const cabecaCm = pegar('cabecaCm', 56);
  const bicepsCm = pegar('bicepsCm', Math.max(22, coxa * 0.54), entradas.bracoCm);

  origem.cinturaCosShortCm = 'confirmada (entradas do molde)';
  origem.quadrilCm = 'confirmada (entradas do molde)';
  origem.coxaCm = 'confirmada (entradas do molde)';
  origem.alturaGanchoSentadaCm = 'confirmada (entradas do molde)';

  return {
    medidasCm: {
      alturaCm,
      bustoCm,
      cinturaNaturalCm,
      cinturaCosShortCm: cinturaCos,
      quadrilCm: quadril,
      coxaCm: coxa,
      alturaGanchoSentadaCm: ganchoSentada,
      ombroAteCinturaCm,
      cinturaAoQuadrilCm,
      ombroAOmbroCostasCm,
      ombroCm,
      bracoDesdeOmbroCm,
      pescocoCm,
      cabecaCm,
      bicepsCm,
    },
    origem,
  };
}

export function gerarAvatarObj(entradas, corpoPrivado = null) {
  const { medidasCm: m, origem } = resolverMedidasCorpo(entradas, corpoPrivado);

  const ALTURA = m.alturaCm / 100;
  const OMBRO_CINTURA = m.ombroAteCinturaCm / 100;
  const GANCHO_SENTADA = m.alturaGanchoSentadaCm / 100;
  const OMBRO_TOTAL = m.ombroAOmbroCostasCm / 100;
  const OMBRO_UNICO = m.ombroCm / 100;
  const BRACO_COMP = m.bracoDesdeOmbroCm / 100;

  const CIRC_BUSTO = m.bustoCm / 100;
  const CIRC_CINTURA = m.cinturaNaturalCm / 100;
  const CIRC_COS = m.cinturaCosShortCm / 100;
  const CIRC_QUADRIL = m.quadrilCm / 100;
  const CIRC_COXA = m.coxaCm / 100;
  const CIRC_PESCOCO = m.pescocoCm / 100;
  const CIRC_CABECA = m.cabecaCm / 100;
  const CIRC_BICEPS = m.bicepsCm / 100;

  const BLOCO_SUP_COMP = Math.min(0.32, Math.max(0.25, ALTURA * 0.179));
  const Z_TOPO = ALTURA;
  const Z_BASE_PESCOCO = Z_TOPO - BLOCO_SUP_COMP;
  const Z_CINTURA = Z_BASE_PESCOCO - OMBRO_CINTURA;
  const Z_GANCHO = Z_CINTURA - GANCHO_SENTADA;
  const Z_COS_SHORT = Z_CINTURA - 0.040;
  const Z_QUADRIL = Z_GANCHO + 0.025;
  const Z_BUSTO = Z_BASE_PESCOCO - OMBRO_CINTURA * 0.58;
  const Z_PEITO_SUP = Z_BASE_PESCOCO - 0.070;
  const Z_QUEIXO = Z_BASE_PESCOCO + 0.075;
  const Z_CRANIO = Z_QUEIXO + (Z_TOPO - Z_QUEIXO) * 0.56;

  const [rxPesc, ryPesc] = raiosElipse(CIRC_PESCOCO, 1.05);
  const [rxBusto, ryBusto] = raiosElipse(CIRC_BUSTO, 1.36);
  const [rxCint, ryCint] = raiosElipse(CIRC_CINTURA, 1.32);
  const [rxCos, ryCos] = raiosElipse(CIRC_COS, 1.35);
  const [rxQuad, ryQuad] = raiosElipse(CIRC_QUADRIL, 1.40);
  const [rxCab, ryCab] = raiosElipse(CIRC_CABECA, 0.86);

  const dzOmbro = -0.026;
  const dxOmbro = Math.sqrt(Math.max(0.01, OMBRO_UNICO * OMBRO_UNICO - dzOmbro * dzOmbro));
  const xPontaOmbro = rxPesc + dxOmbro;
  const zPontaOmbro = Z_BASE_PESCOCO + dzOmbro;

  // 1. Tronco + Pescoco (suaviza base da pelve para encontro organico com coxas)
  const chavesTronco = [
    [Z_GANCHO - 0.014, rxQuad * 0.48, ryQuad * 0.44, 0.006],
    [Z_GANCHO - 0.002, rxQuad * 0.78, ryQuad * 0.65, 0.008],
    [Z_GANCHO + 0.024, rxQuad * 0.90, ryQuad * 0.80, 0.010],
    [Z_QUADRIL, rxQuad, ryQuad, 0.012],
    [(Z_QUADRIL + Z_COS_SHORT) * 0.5, (rxQuad + rxCos) * 0.505, (ryQuad + ryCos) * 0.505, 0.006],
    [Z_COS_SHORT, rxCos, ryCos, 0.002],
    [Z_CINTURA, rxCint, ryCint, 0.0],
    [(Z_CINTURA + Z_BUSTO) * 0.5, (rxCint + rxBusto) * 0.5, (ryCint + ryBusto) * 0.5, -0.004],
    [Z_BUSTO, rxBusto, ryBusto, -0.010],
    [Z_PEITO_SUP, xPontaOmbro * 0.88, ryBusto * 0.84, -0.002],
    [zPontaOmbro - 0.006, xPontaOmbro * 0.98, ryPesc * 1.48, 0.001],
    [zPontaOmbro + 0.010, xPontaOmbro * 0.72, ryPesc * 1.28, 0.003],
    [Z_BASE_PESCOCO, rxPesc, ryPesc, 0.006],
    [Z_QUEIXO - 0.012, rxPesc * 0.96, ryPesc * 0.96, 0.004],
  ];
  const zTronco = Array.from({ length: 36 }, (_, i) =>
    chavesTronco[0][0] + i * (chavesTronco.at(-1)[0] - chavesTronco[0][0]) / 35);
  for (const zx of [Z_QUADRIL, Z_COS_SHORT, Z_CINTURA, Z_BUSTO, Z_BASE_PESCOCO]) {
    if (Math.min(...zTronco.map(z => Math.abs(z - zx))) > 0.0008) zTronco.push(zx);
  }
  zTronco.sort((a, b) => a - b);

  const aneisTronco = zTronco.map(z => {
    const [rx, ry, yo] = interpChaves(chavesTronco, z);
    return Array.from({ length: N_RING }, (_, i) => {
      const ang = (i * 2 * Math.PI) / N_RING;
      return [rx * Math.cos(ang), yo + ry * Math.sin(ang), z];
    });
  });

  // 2. Cabeca
  const chavesCab = [
    [Z_QUEIXO - 0.010, rxPesc * 0.98, ryPesc * 1.0, 0.002],
    [Z_QUEIXO + 0.022, rxCab * 0.84, ryCab * 0.82, -0.010],
    [Z_CRANIO, rxCab, ryCab, -0.006],
    [Z_TOPO - 0.045, rxCab * 0.82, ryCab * 0.80, -0.004],
    [Z_TOPO - 0.012, rxCab * 0.44, ryCab * 0.42, -0.002],
    [Z_TOPO, 0.008, 0.008, -0.002],
  ];
  const zCab = Array.from({ length: 16 }, (_, i) =>
    chavesCab[0][0] + i * (chavesCab.at(-1)[0] - chavesCab[0][0]) / 15);
  const aneisCab = zCab.map(z => {
    const [rx, ry, yo] = interpChaves(chavesCab, z);
    return Array.from({ length: N_RING }, (_, i) => {
      const ang = (i * 2 * Math.PI) / N_RING;
      return [rx * Math.cos(ang), yo + ry * Math.sin(ang), z];
    });
  });

  // 3. Pernas (A-pose leve para o CLO separar as coxas com folga)
  const [rxCoxa, ryCoxa] = raiosElipse(CIRC_COXA, 1.03);
  const [rxJoelho, ryJoelho] = raiosElipse(Math.max(0.28, CIRC_COXA * 0.68), 1.00);
  const [rxPant, ryPant] = raiosElipse(Math.max(0.27, CIRC_COXA * 0.65), 1.02);
  const [rxTorn, ryTorn] = raiosElipse(0.215, 0.96);
  const sepX = rxCoxa + 0.014;
  const zCoxaTopo = Z_GANCHO + 0.018;
  const zCoxaTransicao = Z_GANCHO + 0.032;
  const zCoxaRef = Z_GANCHO - 0.020;
  const zJoelho = Z_GANCHO * 0.58;
  const zPant = Z_GANCHO * 0.41;
  const zTorn = 0.075;

  const chavesPerna = [
    [0.000, rxTorn * 1.05, ryTorn * 1.45, -0.032],
    [0.045, rxTorn * 1.00, ryTorn * 1.10, -0.008],
    [zTorn, rxTorn, ryTorn, 0.0],
    [zPant, rxPant, ryPant, 0.006],
    [zJoelho, rxJoelho, ryJoelho, -0.002],
    [zCoxaRef, rxCoxa, ryCoxa, 0.004],
    [zCoxaTopo, rxCoxa * 0.98, ryCoxa * 0.98, 0.004],
    [zCoxaTransicao, rxCoxa * 0.68, ryCoxa * 0.74, 0.005],
  ];
  const zPernas = Array.from({ length: 32 }, (_, i) => i * zCoxaTransicao / 31);
  for (const zAlvo of [zCoxaRef, zCoxaTopo]) {
    if (Math.min(...zPernas.map(z => Math.abs(z - zAlvo))) > 0.001) zPernas.push(zAlvo);
  }
  zPernas.sort((a, b) => a - b);

  const aneisPerna = sinal => zPernas.map(z => {
    const [rx, ry, yo] = interpChaves(chavesPerna, z);
    const cx = sinal * sepX * (1.28 - 0.28 * smooth((z - 0.08) / Math.max(0.1, Z_GANCHO - 0.08)));
    return Array.from({ length: N_RING }, (_, i) => {
      const ang = (i * 2 * Math.PI) / N_RING;
      return [cx + rx * Math.cos(ang), yo + ry * Math.sin(ang), z];
    });
  });

  // 4. Bracos em A-pose (20 graus para facilitar pontos de arranjo do CLO 6)
  const [rxBic, ryBic] = raiosElipse(CIRC_BICEPS, 1.04);
  const [rxCot, ryCot] = raiosElipse(Math.max(0.19, CIRC_BICEPS * 0.87), 1.02);
  const [rxPunho, ryPunho] = raiosElipse(0.165, 1.10);
  const angBraco = (20 * Math.PI) / 180;
  const halfOmbroTotal = OMBRO_TOTAL * 0.5;
  const zOmbroArmRef = zPontaOmbro - 0.026;

  const aneisBraco = sinal => {
    const dLen = Math.hypot(sinal * Math.sin(angBraco), 0.015, -Math.cos(angBraco));
    const dir = [sinal * Math.sin(angBraco) / dLen, 0.015 / dLen, -Math.cos(angBraco) / dLen];
    const xLen = Math.hypot(Math.cos(angBraco), 0, sinal * Math.sin(angBraco));
    const xDir = [Math.cos(angBraco) / xLen, 0, sinal * Math.sin(angBraco) / xLen];
    const yDir = [0, 1, 0];

    const rxDelt = rxBic * 1.05;
    const xCentro = halfOmbroTotal - rxDelt * Math.cos(angBraco);
    const origem = [
      sinal * xCentro - dir[0] * 0.035,
      0.002 - dir[1] * 0.035,
      zOmbroArmRef - dir[2] * 0.035,
    ];

    const chavesBr = [
      [0.000, rxBic * 0.44, ryBic * 0.56],
      [0.018, rxBic * 0.88, ryBic * 0.88],
      [0.042, rxDelt * 1.04, rxBic * 1.04],
      [0.140, rxBic, ryBic],
      [0.265, rxCot, ryCot],
      [0.410, rxPunho * 1.16, ryPunho * 1.12],
      [BRACO_COMP, rxPunho, ryPunho],
      [BRACO_COMP + 0.075, rxPunho * 1.05, ryPunho * 0.62],
      [BRACO_COMP + 0.135, rxPunho * 0.55, ryPunho * 0.38],
      [BRACO_COMP + 0.150, 0.008, 0.008],
    ];
    const sMax = chavesBr.at(-1)[0];
    // Percorre da mão até o ombro (-dir) para manter determinante positivo e normais apontando para fora nos braços.
    const sVals = Array.from({ length: 28 }, (_, i) => (27 - i) * sMax / 27);

    return sVals.map(sv => {
      const [rx, ry] = interpChaves(chavesBr, sv);
      const c = [origem[0] + dir[0] * sv, origem[1] + dir[1] * sv, origem[2] + dir[2] * sv];
      return Array.from({ length: N_RING }, (_, i) => {
        const ang = (i * 2 * Math.PI) / N_RING;
        const dx = rx * Math.cos(ang);
        const dy = ry * Math.sin(ang);
        return [
          c[0] + xDir[0] * dx + yDir[0] * dy,
          c[1] + xDir[1] * dx + yDir[1] * dy,
          c[2] + xDir[2] * dx + yDir[2] * dy,
        ];
      });
    });
  };

  const partes = [
    ['Avatar_Tronco_Pescoco', aneisTronco],
    ['Avatar_Cabeca', aneisCab],
    ['Avatar_Perna_Esq', aneisPerna(-1)],
    ['Avatar_Perna_Dir', aneisPerna(1)],
    ['Avatar_Braco_Esq', aneisBraco(-1)],
    ['Avatar_Braco_Dir', aneisBraco(1)],
  ];

  const linhasObj = [
    '# Costureira Lab - Avatar parametrico em milimetros (Y-up, frente +Z, compativel com CLO Standalone 6.0)',
  ];
  let offset = 1;
  for (const [nome, aneis] of partes) {
    const mesh = construirLoftObj(nome, aneis, offset, true, true);
    linhasObj.push(...mesh.linhas);
    offset += mesh.totalVertices;
  }

  const idxPerto = (zs, alvo) => zs.reduce((melhor, z, i) => (Math.abs(z - alvo) < Math.abs(zs[melhor] - alvo) ? i : melhor), 0);
  const pernaEsq = aneisPerna(-1);
  const pernaDir = aneisPerna(1);
  const idxCoxa = idxPerto(zPernas, zCoxaRef);

  const conferencia = {
    unidadeObj: 'mm',
    eixoVerticalObj: 'Y-up (frente +Z)',
    pose: 'A-pose (bracos 20 graus, pernas levemente afastadas)',
    medidasAplicadasCm: m,
    origemMedidas: origem,
    medidasConferidasNaMalhaCm: {
      alturaTotalCm: Math.round(Z_TOPO * 1000) / 10,
      bustoCm: Math.round(perimetro(aneisTronco[idxPerto(zTronco, Z_BUSTO)]) * 1000) / 10,
      cinturaNaturalCm: Math.round(perimetro(aneisTronco[idxPerto(zTronco, Z_CINTURA)]) * 1000) / 10,
      cinturaCosShortCm: Math.round(perimetro(aneisTronco[idxPerto(zTronco, Z_COS_SHORT)]) * 1000) / 10,
      quadrilCm: Math.round(perimetro(aneisTronco[idxPerto(zTronco, Z_QUADRIL)]) * 1000) / 10,
      coxaEsqCm: Math.round(perimetro(pernaEsq[idxCoxa]) * 1000) / 10,
      coxaDirCm: Math.round(perimetro(pernaDir[idxCoxa]) * 1000) / 10,
    },
    marcosAlturaCm: {
      topoCabeca: Math.round(Z_TOPO * 1000) / 10,
      basePescoco: Math.round(Z_BASE_PESCOCO * 1000) / 10,
      busto: Math.round(Z_BUSTO * 1000) / 10,
      cinturaNatural: Math.round(Z_CINTURA * 1000) / 10,
      cosShort: Math.round(Z_COS_SHORT * 1000) / 10,
      quadril: Math.round(Z_QUADRIL * 1000) / 10,
      gancho: Math.round(Z_GANCHO * 1000) / 10,
    },
  };

  return {
    objText: linhasObj.join('\n') + '\n',
    conferencia,
  };
}

export async function escreverAvatarObj(pastaDestino, entradas, raiz = null) {
  const corpoPrivado = await lerCorpoPrivado(raiz);
  const { objText, conferencia } = gerarAvatarObj(entradas, corpoPrivado);
  const objPath = path.join(pastaDestino, 'avatar-corpo-mm.obj');
  const confPath = path.join(pastaDestino, 'avatar-conferencia.json');
  await Promise.all([
    writeFile(objPath, objText, 'utf8'),
    writeFile(confPath, JSON.stringify(conferencia, null, 2) + '\n', 'utf8'),
  ]);
  return { objPath, confPath, conferencia };
}
