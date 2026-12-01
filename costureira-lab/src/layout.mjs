import { caixa } from './geometria.mjs';

export const FOLHA = { w: 210, h: 297, x: 12, y: 44, recorteW: 186, recorteH: 222, sobreposicao: 10 };
export const PASSO = { x: FOLHA.recorteW - FOLHA.sobreposicao, y: FOLHA.recorteH - FOLHA.sobreposicao };
export const ESTILO = {
  corte: { cor: '#18242a', largura: 0.55 },
  margemTecnica: { cor: '#5a706c', largura: 0.25, traco: [1.1, 1.8] },
  costura: { cor: '#325a65', largura: 0.32, traco: [3, 1.5] },
  barra: { cor: '#325a65', largura: 0.32, traco: [5, 1.5] },
  dobra: { cor: '#865d28', largura: 0.4, traco: [5, 1.5, 1, 1.5] },
  fenda: { cor: '#963f4c', largura: 0.45, traco: [2, 1.2] },
  guia: { cor: '#68787c', largura: 0.28, traco: [1, 1.5] },
  pique: { cor: '#18242a', largura: 0.52 },
  fio: { cor: '#325a65', largura: 0.46 },
};

export function posicionar(peca, x, y) {
  const b = caixa(peca.corte);
  const deslocar = ([px, py]) => [px + x - b.x, py + y - b.y];
  const altura = b.baixo - b.y;
  return {
    ...peca,
    pos: [x, y],
    dimensao: [b.direita - b.x, altura],
    corte: peca.corte.map(deslocar),
    ...(Array.isArray(peca.margemTecnica) ? { margemTecnica: peca.margemTecnica.map(deslocar) } : {}),
    marcas: peca.marcas.map(m => ({ ...m, pontos: m.pontos.map(deslocar) })),
    texto: peca.texto.map(t => {
      const [tx, ty] = deslocar([t.x, t.y]);
      return { ...t, x: tx, y: ty };
    }),
  };
}

export function tabuleiro(id, nome, pecas, margem = 15) {
  return {
    id, nome, pecas,
    w: Math.ceil(Math.max(...pecas.map(p => p.pos[0] + p.dimensao[0])) + margem),
    h: Math.ceil(Math.max(...pecas.map(p => p.pos[1] + p.dimensao[1])) + margem),
  };
}

export function pranchas(modelo) {
  const [corpo, gola, revel] = modelo.pecas;
  const g = posicionar(gola, 15, 30);
  const r = posicionar(revel, g.pos[0] + g.dimensao[0] + 22, 30);
  return [
    tabuleiro('C', 'Corpo · frente e costas', [posicionar(corpo, 15, 20)]),
    tabuleiro('D', 'Detalhes · gola e revel', [g, r]),
  ];
}

export function janela(l, c, folha = FOLHA) {
  const { recorteW: w, recorteH: h, sobreposicao } = folha;
  return { x: c * (w - sobreposicao), y: l * (h - sobreposicao), w, h };
}

function contem(pontos, x, y) {
  let dentro = false;
  for (const [i, [ax, ay]] of pontos.entries()) {
    const [bx, by] = pontos.at(i - 1);
    if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) dentro = !dentro;
  }
  return dentro;
}

function segmentoNaJanela([ax, ay], [bx, by], { x, y, w, h }) {
  const dx = bx - ax;
  const dy = by - ay;
  let ini = 0;
  let fim = 1;
  for (const [p, q] of [[-dx, ax - x], [dx, x + w - ax], [-dy, ay - y], [dy, y + h - ay]]) {
    if (!p && q < 0) return false;
    if (p < 0) ini = Math.max(ini, q / p);
    if (p > 0) fim = Math.min(fim, q / p);
  }
  return ini <= fim;
}

function pecaNaJanela({ corte }, v) {
  return contem(corte, v.x + v.w / 2, v.y + v.h / 2) ||
    corte.some((p, i) => segmentoNaJanela(p, corte.at(i - 1), v));
}

export function paginar(prancha, folha = FOLHA) {
  const { recorteW: w, recorteH: h, sobreposicao } = folha;
  const linhas = 1 + Math.max(0, Math.ceil((prancha.h - h) / (h - sobreposicao)));
  const colunas = 1 + Math.max(0, Math.ceil((prancha.w - w) / (w - sobreposicao)));
  const linhasMapa = Array.from({ length: linhas }, (_, l) =>
    Array.from({ length: colunas }, (_, c) => {
      const v = janela(l, c, folha);
      return prancha.pecas.some(p => pecaNaJanela(p, v)) ? prancha.id + (l + 1) + '.' + (c + 1) : null;
    }));
  const paginas = linhasMapa.flatMap((linha, l) => linha.flatMap((id, c) => id ? [{
    id, l, c, janela: janela(l, c, folha),
    esq: linha[c - 1], dir: linha[c + 1], cima: linhasMapa[l - 1]?.[c], baixo: linhasMapa[l + 1]?.[c],
  }] : []));
  return { ...prancha, linhasMapa, paginas };
}

export function seta(pontos) {
  const [a, b] = pontos;
  const angulo = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const ponta = (p, direcao) => [
    [p[0] + 3 * Math.cos(direcao + 0.45), p[1] + 3 * Math.sin(direcao + 0.45)], p,
    [p[0] + 3 * Math.cos(direcao - 0.45), p[1] + 3 * Math.sin(direcao - 0.45)],
  ];
  return [pontos, ponta(a, angulo), ponta(b, angulo + Math.PI)];
}
