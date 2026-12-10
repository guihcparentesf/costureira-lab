import { bezierCubica, distancia, validarPoligono } from '../../geometria.mjs';

const arredondar = numero => Math.round(numero * 100) / 100;
const vetor = ([x, y], [a, b]) => [a - x, b - y];

function angulo([x, y], [a, b]) {
  const produto = Math.hypot(x, y) * Math.hypot(a, b);
  if (!produto) return null;
  const cosseno = (x * a + y * b) / produto;
  return Math.acos(Math.max(-1, Math.min(1, cosseno))) * 180 / Math.PI;
}

function amostrar(curva) {
  return [curva[0], ...bezierCubica(...curva, 48)];
}

function comprimento(curvas) {
  return curvas.reduce((total, curva) => {
    const pontos = amostrar(curva);
    return total + pontos.slice(1).reduce((soma, ponto, i) => soma + distancia(pontos[i], ponto), 0);
  }, 0);
}

function medirSecao(contorno, y) {
  const intersecoes = [];
  for (const [i, [x1, y1]] of contorno.entries()) {
    const [x2, y2] = contorno[(i + 1) % contorno.length];
    if (Math.min(y1, y2) <= y && y < Math.max(y1, y2)) {
      intersecoes.push(x1 + (x2 - x1) * (y - y1) / (y2 - y1));
    }
  }
  if (intersecoes.length !== 2) throw new Error('A linha do assento deve cruzar o centro e a lateral.');
  return Math.abs(intersecoes[1] - intersecoes[0]);
}

function deltaMaximoPences(atual, base) {
  if (atual.length !== base.length) return Infinity;
  return Math.max(0, ...atual.flatMap((pence, i) => pence.map((ponto, j) => distancia(ponto, base[i][j]))));
}

function medirPeca(peca, nome) {
  const trechos = [...peca.cintura, ...peca.ladoSuperior, peca.ladoInferior, [...peca.barra].reverse()];
  const contorno = trechos.flatMap(curva => amostrar(curva)).filter(
    (ponto, i, pontos) => !i || distancia(ponto, pontos[i - 1]) > 1e-6,
  );
  validarPoligono(contorno, nome);
  const [, , ladoControle, ladoFim] = peca.ladoInferior;
  const [barraCentro, barraControleCentro, barraControleLado, barraLado] = peca.barra;
  const curvaAssento = peca.ladoSuperior.at(-1);
  const [centroTopo, centroBarra] = peca.centro;
  const fio = vetor(...peca.fio);
  const direcaoCentro = vetor(centroTopo, centroBarra);
  const ladoNoAssento = vetor(curvaAssento[2], curvaAssento[3]);
  const ladoAposAssento = vetor(peca.ladoInferior[0], peca.ladoInferior[1]);
  return {
    cinturaFechadaMm: comprimento(peca.cintura),
    larguraAssentoMm: medirSecao(contorno, curvaAssento[3][1]),
    comprimentoLateralMm: comprimento([...peca.ladoSuperior, peca.ladoInferior]),
    larguraHorizontalBarraMm: distancia(barraCentro, [barraLado[0], barraCentro[1]]),
    comprimentoBarraMm: comprimento([peca.barra]),
    alturaCentroMm: distancia(centroTopo, centroBarra),
    anguloBarraLateralGraus: angulo(vetor(ladoControle, ladoFim), vetor(barraControleLado, barraLado)),
    anguloBarraCentroGraus: angulo(direcaoCentro, vetor(barraCentro, barraControleCentro)),
    desvioFioGraus: angulo(fio, direcaoCentro),
    transicaoAssentoGraus: angulo(ladoNoAssento, ladoAposAssento),
    pences: peca.pences.map(([inicio, ponta, fim]) => ({
      aberturaMm: distancia(inicio, fim),
      diferencaPernasMm: Math.abs(distancia(inicio, ponta) - distancia(fim, ponta)),
    })),
  };
}

function arredondarMedidas({ pences, ...medidas }) {
  return {
    ...Object.fromEntries(Object.entries(medidas).map(([chave, valor]) => [chave, valor === null ? null : arredondar(valor)])),
    pences: pences.map(pence => Object.fromEntries(Object.entries(pence).map(([chave, valor]) => [chave, arredondar(valor)]))),
  };
}

/**
 * Mede as curvas entregues ao desenho. O auditor não instancia Sarah nem aplica a fórmula do evasê.
 */
export function auditarSaiaJardim(base, estudo) {
  const dados = Object.fromEntries(['frente', 'costas'].map(nome => {
    const antes = medirPeca(base[nome], `Sarah · ${nome}`);
    const depois = medirPeca(estudo[nome], `Estudo · ${nome}`);
    const cinturaPreservada = Math.abs(antes.cinturaFechadaMm - depois.cinturaFechadaMm) < 0.05;
    const assentoPreservado = Math.abs(antes.larguraAssentoMm - depois.larguraAssentoMm) < 0.05;
    const centroPreservado = Math.abs(antes.alturaCentroMm - depois.alturaCentroMm) < 0.05;
    const pencesPreservadas = deltaMaximoPences(estudo[nome].pences, base[nome].pences) < 0.05;
    const barraEsquadrejada = depois.anguloBarraCentroGraus !== null && depois.anguloBarraLateralGraus !== null
      && Math.abs(depois.anguloBarraCentroGraus - 90) < 0.5 && Math.abs(depois.anguloBarraLateralGraus - 90) < 0.5;
    const aberturaMedidaMm = depois.larguraHorizontalBarraMm - antes.larguraHorizontalBarraMm;
    const fioParalelo = depois.desvioFioGraus !== null && depois.desvioFioGraus < 0.1;
    const transicaoSuaveNoAssento = depois.transicaoAssentoGraus !== null && depois.transicaoAssentoGraus < 0.1;
    return [nome, {
      baseSarah: arredondarMedidas(antes),
      estudoEvase: arredondarMedidas(depois),
      aberturaMedidaMm: arredondar(aberturaMedidaMm),
      cinturaPreservada, assentoPreservado, centroPreservado, pencesPreservadas,
      barraEsquadrejada, fioParalelo, transicaoSuaveNoAssento,
      lateralMm: depois.comprimentoLateralMm,
    }];
  }));
  const diferenca = Math.abs(dados.frente.lateralMm - dados.costas.lateralMm);
  for (const peca of Object.values(dados)) delete peca.lateralMm;
  return {
    metodo: 'Comprimentos por amostragem das curvas, seção transversal no assento e tangentes nos encontros.',
    pecas: dados,
    diferencaLateralFrenteCostasMm: arredondar(diferenca),
    // Limite de triagem do estudo. A tolerância final depende do tecido e da montagem.
    triagemLateraisDentroDeUmMilimetro: diferenca <= 1,
    cinturaTotalEstimadaMm: arredondar(2 * (dados.frente.estudoEvase.cinturaFechadaMm + dados.costas.estudoEvase.cinturaFechadaMm)),
    assentoTotalEstimadoMm: arredondar(2 * (dados.frente.estudoEvase.larguraAssentoMm + dados.costas.estudoEvase.larguraAssentoMm)),
  };
}
