import { comprimento, distancia, igual } from './geometria.mjs';

export const TOLERANCIA_JUNCAO_MM = .1;

function trecho(p, de, ate) {
  const primeiro = p.linha.findIndex(v => igual(v, de));
  const ultimo = p.linha.findIndex(v => igual(v, ate));
  if (primeiro < 0 || ultimo < 0 || primeiro === ultimo) {
    throw new Error('Junção sem os dois pontos de referência em ' + p.nome + '.');
  }
  if (primeiro < ultimo) return p.linha.slice(primeiro, ultimo+1);
  return [...p.linha.slice(primeiro), ...p.linha.slice(0, ultimo+1)];
}

function comprimentoAtePique(peca, id, caminho) {
  const p = peca.marcas.find(m => m.id === id)?.pontos[0];
  let acumulado = 0;
  if (p) {
    for (const [i, a] of caminho.slice(0,-1).entries()) {
      const b = caminho[i+1];
      const dx = b[0]-a[0], dy = b[1]-a[1];
      const t = ((p[0]-a[0])*dx + (p[1]-a[1])*dy) / (dx*dx+dy*dy);
      if (t >= -1e-6 && t <= 1+1e-6 && igual(p, [a[0]+t*dx, a[1]+t*dy])) {
        return acumulado + distancia(a,p);
      }
      acumulado += distancia(a,b);
    }
  }
  throw new Error('Pique fora da linha de costura em ' + peca.nome + ': ' + id + '.');
}

export function auditarBlusinha(pecas, corpo, manga, { embebimentoMm, medidas }) {
  const [f, c, m, rf, rc] = pecas;
  const par = (nome, p1, a, b, p2, d, e, esperadoMm = 0) => {
    const mmA = comprimento(trecho(p1, a, b));
    const mmB = comprimento(trecho(p2, d, e));
    if (Math.abs(mmB-mmA-esperadoMm) > TOLERANCIA_JUNCAO_MM) {
      throw new Error('Junção fora da tolerância no molde: ' + nome + '.');
    }
    return { nome, mmA, mmB, sobraMm: esperadoMm };
  };
  const { ombro, ponta, axila, fimOmbroRevel, fimRevel, decoteCostas } = corpo;
  const barra = corpo.lateral.at(-1);
  const cintura = corpo.lateral.find(([, y]) => igual([0, y], [0, 10*medidas.ombroAteCinturaCm]));
  const [topo] = manga.capFrente;
  const axilaFrente = manga.capFrente.at(-1);
  const axilaCostas = manga.capCostas.at(-1);
  const pares = [
    par('Ombro do corpo', f, ombro, ponta, c, ombro, ponta),
    par('Lateral do corpo', f, axila, barra, c, axila, barra),
    par('Ombro dos revéis', rf, ombro, fimOmbroRevel, rc, ombro, fimOmbroRevel),
    par('Borda da frente e seu revel', f, fimRevel, ombro, rf, fimRevel, ombro),
    par('Meio decote das costas e seu revel', c, decoteCostas[0], ombro, rc, decoteCostas[0], ombro),
    par('Cava da frente e cabeça da manga', f, ponta, axila, m, axilaFrente, topo, embebimentoMm),
    par('Cava das costas e cabeça da manga', c, ponta, axila, m, topo, axilaCostas, embebimentoMm),
    par('Dois lados da costura sob a manga', m, manga.sobFrente.at(-1), axilaFrente,
      m, axilaCostas, manga.sobCostas.at(-1)),
  ];
  const referenciasPiques = [
    ['frente-1', f, trecho(f, ponta, axila).toReversed(), trecho(m, axilaFrente, topo), 60],
    ['costas-1', c, trecho(c, ponta, axila).toReversed(), trecho(m, topo, axilaCostas).toReversed(), 68],
    ['costas-2', c, trecho(c, ponta, axila).toReversed(), trecho(m, topo, axilaCostas).toReversed(), 72],
  ];
  const piques = referenciasPiques.map(([id, peca, cava, cap, esperadoMm]) => {
    const corpoMm = comprimentoAtePique(peca, id, cava);
    const mangaMm = comprimentoAtePique(m, id, cap);
    if (Math.max(Math.abs(corpoMm-esperadoMm), Math.abs(mangaMm-esperadoMm)) > TOLERANCIA_JUNCAO_MM) {
      throw new Error('Pique sem correspondência na manga: ' + id + '.');
    }
    return { id, corpoMm, mangaMm, esperadoMm };
  });

  let maxDesvioMargemMm = 0;
  for (const p of pecas) {
    if (p.linha.length !== p.corte.length || p.linha.length !== p.margens.length) {
      throw new Error('A linha e a margem não correspondem em ' + p.nome + '.');
    }
    for (const [i, a] of p.linha.entries()) {
      const b = p.linha[(i+1)%p.linha.length];
      const [dx, dy] = [b[0]-a[0], b[1]-a[1]];
      for (const q of [p.corte[i], p.corte[(i+1)%p.corte.length]]) {
        const offset = Math.abs((q[0]-a[0])*dy-(q[1]-a[1])*dx)/distancia(a,b);
        maxDesvioMargemMm = Math.max(maxDesvioMargemMm, Math.abs(offset-p.margens[i]));
      }
    }
  }
  if (!Number.isFinite(maxDesvioMargemMm) || maxDesvioMargemMm > TOLERANCIA_JUNCAO_MM) {
    throw new Error('A largura da margem ficou fora da tolerância do molde.');
  }

  const verificacoes = [
    ['Volta do busto', 4*axila[0], 10*(medidas.bustoCm+medidas.folgaBustoCm)],
    ['Volta na cintura', 4*cintura[0], 10*(medidas.cinturaCm+medidas.folgaCinturaCm)],
    ['Barra de lateral a lateral', 2*barra[0], 5*((medidas.contornoNaBarraCm ?? medidas.quadrilCm)+medidas.folgaBarraCm)],
    ['Comprimento do corpo', barra[1]-ombro[1], medidas.comprimentoCm*10],
    ['Comprimento da manga', manga.sobCostas.at(-1)[1]-topo[1], 10*(medidas.mangaDesdePescocoCm-medidas.ombroCm)],
    ['Volta na altura do bíceps', distancia(axilaFrente, axilaCostas), 10*(medidas.bracoCm+medidas.folgaBracoCm)],
    ['Volta da boca da manga', distancia(manga.sobFrente.at(-1), manga.sobCostas.at(-1)), manga.boca],
  ].map(([nome, medidoMm, esperadoMm]) => {
    if (Math.abs(medidoMm-esperadoMm) > TOLERANCIA_JUNCAO_MM) {
      throw new Error('Medida fora da tolerância no molde: ' + nome + '.');
    }
    return { nome, medidoMm, esperadoMm };
  });
  return { pares, piques, verificacoes, maxDesvioMargemMm, toleranciaMm: TOLERANCIA_JUNCAO_MM };
}
