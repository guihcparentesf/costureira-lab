import { Path, Point } from '@freesewing/core';

export const EPS = 1e-6;
export const perto = (a, b) => Math.abs(a - b) < EPS;
export const distancia = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const igual = (a, b) => distancia(a, b) < EPS;
export const meio = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const soma = (a, b) => a.map((v, i) => v + b[i]);
const cruz = (a, b) => a[0] * b[1] - a[1] * b[0];

export function caminho(pontos, fechar = false) {
  const path = new Path().move(new Point(...pontos[0]));
  for (const ponto of pontos.slice(1)) path.line(new Point(...ponto));
  return fechar ? path.close() : path;
}

export const d = (pontos, fechar) => caminho(pontos, fechar).asRenderProps().d;
export const comprimento = pontos => caminho(pontos).length();

// A amostragem exclui o início para permitir encadear segmentos.
export function bezierCubica(a, b, c, d, passos = 24) {
  return Array.from({ length: passos }, (_, i) => {
    const t = (i + 1) / passos;
    const u = 1 - t;
    return a.map((v, j) => v*u**3 + 3*b[j]*u*u*t + 3*c[j]*u*t*t + d[j]*t**3);
  });
}

export function caixa(pontos) {
  const xs = pontos.map(([x]) => x);
  const ys = pontos.map(([, y]) => y);
  return { x: Math.min(...xs), y: Math.min(...ys), direita: Math.max(...xs), baixo: Math.max(...ys) };
}

const pares = ps => ps.map((a, i) => [a, ps[(i + 1) % ps.length]]);
const area = ps => pares(ps).reduce((acc, [a, b]) => acc + cruz(a, b), 0) / 2;

function cruzam(a, b, c, d) {
  const u = sub(b, a);
  const v = sub(d, c);
  const den = cruz(u, v);
  const w = sub(c, a);
  if (Math.abs(den) > EPS) {
    const t = cruz(w, v) / den;
    const s = cruz(w, u) / den;
    return t >= -EPS && t <= 1 + EPS && s >= -EPS && s <= 1 + EPS;
  }
  if (Math.abs(cruz(w, u)) > EPS) return false;
  const eixo = Math.abs(u[0]) > Math.abs(u[1]) ? 0 : 1;
  return Math.max(Math.min(a[eixo], b[eixo]), Math.min(c[eixo], d[eixo])) <=
    Math.min(Math.max(a[eixo], b[eixo]), Math.max(c[eixo], d[eixo])) + EPS;
}

export function validarPoligono(pontos, id) {
  if (pontos.length < 3 || pontos.some(p => p.some(n => !Number.isFinite(n))) || Math.abs(area(pontos)) < EPS) {
    throw new Error(id + ': contorno inválido.');
  }
  const lados = pares(pontos);
  for (const [i, [a, b]] of lados.entries()) {
    const c = lados[(i + 1) % lados.length][1];
    const ab = sub(b, a);
    const bc = sub(c, b);
    if (igual(a, b) || (perto(cruz(ab, bc), 0) && ab[0] * bc[0] + ab[1] * bc[1] < 0)) {
      throw new Error(id + ': aresta duplicada ou em retrocesso.');
    }
    for (let j = i + 2; j < lados.length; j++) {
      if (i === 0 && j === lados.length - 1) continue;
      if (cruzam(a, b, ...lados[j])) throw new Error(id + ': contorno com cruzamento.');
    }
  }
}

export function deslocar(a, b, margem, sentido) {
  const [dx, dy] = sub(b, a);
  const k = sentido * margem / distancia(a, b);
  return [dy * k, -dx * k];
}

export function contorno(pontos, margens, id) {
  validarPoligono(pontos, id);
  const sentido = Math.sign(area(pontos));
  const lados = pares(pontos).map(([a, b], i) => {
    const offset = deslocar(a, b, margens[i], sentido);
    return [soma(a, offset), sub(b, a)];
  });
  const corte = lados.map(([b, v], i) => {
    const [a, u] = lados.at(i - 1);
    const den = cruz(u, v);
    if (perto(den, 0)) {
      if (!perto(cruz(sub(b, a), v), 0)) throw new Error(id + ': transição de margem em reta.');
      return b;
    }
    const t = cruz(sub(b, a), v) / den;
    return soma(a, u.map(n => n * t));
  });
  validarPoligono(corte, id + ' / margem');
  for (const [i, [a, b]] of pares(corte).entries()) {
    const [origem, direcao] = lados[i];
    const projecao = sub(b, a).reduce((total, n, j) => total + n * direcao[j], 0);
    if (projecao <= EPS || !perto(cruz(sub(a, origem), direcao), 0)) {
      throw new Error(id + ': a margem inverteu uma aresta.');
    }
    if (distancia(a, pontos[i]) > 5 * Math.max(margens[i], margens.at(i - 1)) + EPS) {
      throw new Error(id + ': a margem forma uma ponta excessiva.');
    }
  }
  return corte;
}

export function alturaEmX(pontos, x) {
  const i = pontos.findIndex(([px]) => px >= x - EPS);
  if (i === 0) return pontos[0][1];
  if (i === -1) throw new Error('Ponto fora da curva do decote.');
  const [a, b] = pontos.slice(i - 1, i + 1);
  return meio(a, b, (x - a[0]) / (b[0] - a[0]))[1];
}

export function cortarInicio(pontos, x) {
  return [[x, alturaEmX(pontos, x)], ...pontos.filter(([px]) => px > x + EPS)];
}

export function rebaterBarraVertical(pontos, { indice, x, margem }) {
  const y = (a, b, px) => meio(a, b, (px - a[0]) / (b[0] - a[0]))[1];
  const f = pontos[indice - 1];
  const fb = pontos[indice];
  const cb = pontos[indice + 2];
  const c = pontos[indice + 3];
  if (f[0] >= x - margem || c[0] >= x - margem) {
    throw new Error('Manga: o último trecho sob o braço é curto para rebater a barra.');
  }
  const resultado = [...pontos.slice(0, indice),
    [x, y(f, fb, x)], [x + margem, y(f, fb, x - margem)],
    [x + margem, 0],
    [x + margem, y(c, cb, x - margem)], [x, y(c, cb, x)],
    ...pontos.slice(indice + 3)];
  if (resultado[indice + 1][1] <= 0 || resultado[indice + 3][1] >= 0) {
    throw new Error('Manga: a margem de barra fecha a abertura.');
  }
  validarPoligono(resultado, 'corpo / barra da manga');
  return resultado;
}
