import { z } from 'zod';
import { bezierCubica as curva, comprimento, contorno, deslocar, distancia, meio } from './geometria.mjs';
import { auditarBlusinha } from './auditar-blusinha.mjs';
import { NIVEIS, NIVEL_PADRAO, margensPorPapeis, normalizarNivel, obterPerfilNivel } from './niveis.mjs';
import { identificarPerfilTecido } from './tecidos.mjs';

const entre = (min, max) => z.number().finite().min(min).max(max);
const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());

export const medidasBlusinha = z.object({
  bustoCm: entre(65, 155),
  cinturaCm: entre(50, 155),
  quadrilCm: entre(70, 170),
  contornoNaBarraCm: entre(60, 170).optional().describe('Volta do corpo na altura da barra. Se ausente, usa o quadril.'),
  ombroCm: entre(9, 17).describe('Da lateral da base do pescoço até a ponta do ombro.'),
  bracoCm: entre(20, 52).describe('Volta da parte mais larga do braço.'),
  punhoCm: entre(12, 40).describe('Volta do braço no ponto onde fica o elástico.'),
  ombroAteCinturaCm: entre(30, 52),
  comprimentoCm: entre(38, 72).describe('Do ponto alto do ombro à barra.'),
  mangaDesdePescocoCm: entre(33, 82).describe('Da base lateral do pescoço ao elástico, passando pelo ombro.'),
  profundidadeCavaCm: entre(15, 35).optional().describe('Do ponto alto do ombro até a linha da axila, na vertical.'),
  folgaBustoCm: entre(6, 28).default(14),
  folgaCinturaCm: entre(4, 32).default(21),
  folgaBarraCm: entre(4, 24).default(8),
  folgaBracoCm: entre(5, 22).default(11.6),
  bocaMangaCm: entre(25, 90).optional().describe('Volta na ponta da manga antes de franzir com o elástico.'),
  tecido: z.string().trim().min(1).max(200).default('Viscose ou tricoline leve sem elasticidade'),
  nivel: nivelOpcionalSchema
    .describe('Nível do molde e do tutorial: iniciante (padrão — tudo 1 cm simples), intermediario (Costura Francesa 1,5 cm em ombros e laterais) ou avancado (Francesa + acabamento fino 1,5 cm em cavas e cabeça da manga).'),
  acabamentoInterno: nivelOpcionalSchema
    .describe('Alias legado opcional para nivel (padrao -> iniciante, medio -> intermediario, alta_costura -> avancado).'),
}).strict();

const MARGEM = 10;
const TUNEL = 22;
const MEIA_SOBREPOSICAO = 8;
const ALTURA_CURVA = 75;
const EMBEBIMENTO = 4;

function corpo(m, largura, altura) {
  const fator = m.ombroCm / 12;
  const ombro = [76*fator, 0];
  const ponta = [192*fator, 31*fator];
  const pe = [-MEIA_SOBREPOSICAO, 76*fator];
  const pc = [0, 24*fator];
  const axila = [largura.busto, altura.cava];
  const cintura = [largura.cintura, altura.cintura];
  const barra = [largura.barra, altura.barra];
  if (axila[0] - ponta[0] < 24 || axila[1] - ponta[1] < 105 ||
      cintura[1] - axila[1] < 70 || barra[1] - cintura[1] < 30) {
    throw new Error('A cava, o ombro, a cintura e o comprimento informados não deixam espaço para este molde. Confira as medidas verticais e a folga de busto.');
  }

  const decoteFrente = [pe, ...curva(pe, [35*fator, pe[1]], [58*fator, 61*fator], ombro)];
  const decoteCostas = [pc, ...curva(pc, [36*fator, pc[1]], [61*fator, 20*fator], ombro)];
  const cava = (a, b, c, d, e) => {
    const pontos = [[192, 31], ...curva([192, 31], a, b, c), ...curva(c, d, e, [260, 219])];
    return pontos.map(([x, y]) => [
      ponta[0] + (x - 192) * (axila[0] - ponta[0]) / 68,
      ponta[1] + (y - 31) * (axila[1] - ponta[1]) / 188,
    ]);
  };
  const cavaFrente = cava([183, 83], [177, 128], [197, 162], [218, 196], [241, 212]);
  const cavaCostas = cava([198, 80], [192, 125], [211, 163], [228, 194], [247, 213]);
  const alturaCintura = cintura[1] - axila[1];
  const alturaBarra = barra[1] - cintura[1];
  const lateral = curva(axila, [axila[0], axila[1]+alturaCintura*.37],
    [cintura[0], cintura[1]-alturaCintura*.35], cintura);
  lateral.push(...curva(cintura, [cintura[0], cintura[1]+alturaBarra*.35],
    meio(cintura, barra, .68), barra));

  const inicioCurva = [-MEIA_SOBREPOSICAO, altura.barra-ALTURA_CURVA];
  const fimCurva = [75*largura.barra/270, altura.barra];
  const curvaBarra = curva(fimCurva, [fimCurva[0]*.32, altura.barra],
    [inicioCurva[0], inicioCurva[1]+42], inicioCurva);
  const costas = [...decoteCostas, ...cavaCostas, ...lateral, [0, altura.barra]];

  const fimOmbroRevel = meio(ombro, ponta, 36 / 116);
  const altoRevel = ([x, y]) => [x*fator, y*fator];
  const internoFrente = curva(fimOmbroRevel, altoRevel([109, 54]), altoRevel([76, 98]), altoRevel([46, 108]));
  internoFrente.push(...curva(internoFrente.at(-1), altoRevel([32, 113]), altoRevel([30, 119]), altoRevel([30, 140])));
  const internoBaixo = [30*fator, altura.barra-81];
  const fimRevel = [fimCurva[0]+46, altura.barra];
  if (fimRevel[0] >= barra[0]) throw new Error('A barra ficou estreita para o revel da frente.');
  const frente = [...decoteFrente, ...cavaFrente, ...lateral, fimRevel, fimCurva, ...curvaBarra];
  internoFrente.push(internoBaixo, ...curva(internoBaixo, [internoBaixo[0], altura.barra-20],
    [fimRevel[0]-25, altura.barra-48], fimRevel));
  const revelFrente = [...decoteFrente, fimOmbroRevel, ...internoFrente, fimCurva, ...curvaBarra];
  const internoCostas = curva(fimOmbroRevel, altoRevel([107, 38]), altoRevel([77, 59]), altoRevel([45, 60]));
  internoCostas.push(...curva(internoCostas.at(-1), altoRevel([26, 61]), altoRevel([13, 61]), altoRevel([0, 61])));
  const revelCostas = [...decoteCostas, fimOmbroRevel, ...internoCostas];

  return { decoteFrente, decoteCostas, cavaFrente, cavaCostas, frente, costas, revelFrente, revelCostas,
    ombro, ponta, axila, lateral, fimCurva, curvaBarra, inicioCurva, fimOmbroRevel, fimRevel };
}

function cabeca(largura, altura, frente) {
  const topo = [0, 0];
  const inflexao = [largura*.56, altura*.55];
  const curvaCap = [topo, ...curva(topo, [largura*.23, 0], [largura*.35, altura*.26], inflexao),
    ...curva(inflexao, [largura*.76, altura*(frente ? .8881 : .7719)],
      [largura*.86, altura*.99], [largura, altura])];
  return frente ? curvaCap.map(([x, y]) => [-x, y]) : curvaCap;
}

function bissecao(min, max, erro) {
  if (min >= max || erro(min) > 0 || erro(max) < 0) {
    throw new Error('A largura do braço e o comprimento da manga não encaixam nesta cava. Confira as medidas ou ajuste a folga do braço.');
  }
  for (let i = 0; i < 30; i++) {
    const meio = (min + max) / 2;
    if (erro(meio) < 0) min = meio;
    else max = meio;
  }
  return (min + max) / 2;
}

function manga(b, m, altura) {
  const largura = 10*(m.bracoCm + m.folgaBracoCm);
  const boca = m.bocaMangaCm !== undefined ? 10*m.bocaMangaCm : Math.max(largura + 14, 10*(m.punhoCm + 12));
  if (boca < 10*(m.punhoCm + 4)) {
    throw new Error('A boca da manga precisa ter espaço para o franzido do elástico.');
  }
  const alvoFrente = comprimento(b.cavaFrente) + EMBEBIMENTO;
  const alvoCostas = comprimento(b.cavaCostas) + EMBEBIMENTO;
  const larguraDaFrente = h => bissecao(1, largura-1,
    x => comprimento(cabeca(x, h, true)) - comprimento(cabeca(largura-x, h, false)) - (alvoFrente-alvoCostas));
  // Equaliza o erro entre os lados antes de resolver a altura comum da cabeça.
  const h = bissecao(1, altura - 50, y => {
    return comprimento(cabeca(larguraDaFrente(y), y, true)) - alvoFrente;
  });
  const larguraFrente = larguraDaFrente(h);
  const capFrente = cabeca(larguraFrente, h, true);
  const capCostas = cabeca(largura-larguraFrente, h, false);
  const centro = largura/2-larguraFrente;
  const punhoEsq = centro-boca/2;
  const punhoDir = centro+boca/2;
  const antesTunel = altura - 32;
  const sobFrente = [capFrente.at(-1), [punhoEsq, antesTunel], [punhoEsq, altura]];
  const sobCostas = [capCostas.at(-1), [punhoDir, antesTunel], [punhoDir, altura]];
  const pontos = [...capFrente.slice(1).reverse(), ...capCostas, ...sobCostas.slice(1), ...sobFrente.slice(1).reverse()];
  if (h < 45 || Math.abs(comprimento(capFrente)-alvoFrente) > .1 ||
      Math.abs(comprimento(capCostas)-alvoCostas) > .1) {
    throw new Error('A cabeça da manga não casou com a cava. Confira a profundidade da cava e a folga do braço.');
  }
  return { pontos, capFrente, capCostas, largura, boca, sobFrente, sobCostas };
}

const marca = (tipo, pontos) => ({ tipo, pontos });

function piques(caminho, distanciaDaAxila, quantidade, sentido, lado) {
  const medidas = quantidade === 2 ? [distanciaDaAxila - 2, distanciaDaAxila + 2] : [distanciaDaAxila];
  return medidas.map((mm, indice) => {
    for (const [i, a] of caminho.slice(0, -1).entries()) {
      const b = caminho[i+1];
      const trecho = distancia(a, b);
      if (mm <= trecho) {
        const ini = meio(a, b, mm/trecho);
        const normal = deslocar(a, b, 8, sentido);
        return { ...marca('pique', [ini, ini.map((x, j) => x+normal[j])]), id: lado+'-'+(indice+1) };
      }
      mm -= trecho;
    }
    throw new Error('Pique fora da cava.');
  });
}

function peca(id, nome, quantidade, linha, marcas, { dobra = false, tunel = false, texto = [], margensPersonalizadas = null } = {}) {
  const margens = margensPersonalizadas ? [...margensPersonalizadas] : linha.map(() => MARGEM);
  if (dobra) margens[margens.length - 1] = 0;
  if (tunel) margens[margens.length - 3] = TUNEL;
  return { id, nome, quantidade, linha, margens, corte: contorno(linha, margens, nome), marcas, texto };
}

const nota = (x, y, ...linhas) => ({ x, y, linhas });
const cm = mm => Math.round(mm * 10) / 100;

function preencherTrecho(margens, inicio, quantidade, valor) {
  for (let i = 0; i < quantidade; i++) margens[inicio + i] = valor;
}

export function modelarBlusinha(input) {
  const mBruto = medidasBlusinha.parse(input);
  const perfil = obterPerfilNivel(mBruto.nivel ?? mBruto.acabamentoInterno ?? NIVEL_PADRAO);
  const perfilTecido = identificarPerfilTecido(mBruto.tecido);
  const m = {
    ...mBruto,
    nivel: perfil.id,
    acabamentoInterno: perfil.aliasLegado,
  };
  const mCfg = margensPorPapeis(perfil.id, {
    reta: 'reta_estrutural',
    curva: 'curva_fechada',
    borda: 'acabamento_borda',
  });

  const largura = {
    busto: 2.5*(m.bustoCm+m.folgaBustoCm),
    cintura: 2.5*(m.cinturaCm+m.folgaCinturaCm),
    barra: 2.5*((m.contornoNaBarraCm ?? m.quadrilCm)+m.folgaBarraCm),
  };
  const altura = {
    cava: m.profundidadeCavaCm ? 10*m.profundidadeCavaCm : 219*Math.sqrt(m.bracoCm/27),
    cintura: 10*m.ombroAteCinturaCm,
    barra: 10*m.comprimentoCm,
    manga: 10*(m.mangaDesdePescocoCm-m.ombroCm),
  };
  const b = corpo(m, largura, altura);
  const s = manga(b, m, altura.manga);
  const yPrimeiro = b.decoteFrente[0][1]+22;
  const yUltimo = altura.barra-107;
  const intervalos = Math.max(3, Math.round((yUltimo-yPrimeiro)/55));
  const passo = (yUltimo-yPrimeiro)/intervalos;
  if (passo < 30) throw new Error('O corpo ficou curto para o decote e o abotoamento desta blusinha.');
  const botoes = Array.from({ length: intervalos+1 }, (_, i) => yPrimeiro+i*passo);
  const eixos = botoes.flatMap(y => [
    marca('pique', [[-3, y], [3, y]]), marca('pique', [[0, y-4], [0, y+4]]),
  ]);
  const fioCorpo = marca('fio', [[b.ombro[0], altura.cava*.85], [b.ombro[0], altura.barra*.74]]);
  const piqueRevel = marca('pique', [[b.fimRevel[0], altura.barra-4], [b.fimRevel[0], altura.barra+6]]);

  const margensFrente = b.frente.map(() => mCfg.borda);
  margensFrente[b.decoteFrente.length - 1] = mCfg.reta;
  preencherTrecho(margensFrente, b.decoteFrente.length, b.cavaFrente.length - 1, mCfg.curva);
  preencherTrecho(margensFrente, b.decoteFrente.length + b.cavaFrente.length - 1, b.lateral.length, mCfg.reta);

  const margensCostas = b.costas.map(() => mCfg.borda);
  margensCostas[b.decoteCostas.length - 1] = mCfg.reta;
  preencherTrecho(margensCostas, b.decoteCostas.length, b.cavaCostas.length - 1, mCfg.curva);
  preencherTrecho(margensCostas, b.decoteCostas.length + b.cavaCostas.length - 1, b.lateral.length, mCfg.reta);

  const margensManga = s.pontos.map(() => mCfg.reta);
  const nCap = (s.capFrente.length - 1) + (s.capCostas.length - 1);
  preencherTrecho(margensManga, 0, nCap, mCfg.curva);

  const margensRevelF = b.revelFrente.map(() => mCfg.borda);
  margensRevelF[b.decoteFrente.length - 1] = mCfg.reta;

  const margensRevelC = b.revelCostas.map(() => mCfg.borda);
  margensRevelC[b.decoteCostas.length - 1] = mCfg.reta;

  const pecas = [
    peca('F', 'Frente', 'Cortar 2 em espelho', b.frente, [
      marca('costura', [...b.frente, b.frente[0]]), fioCorpo,
      marca('dobra', [[0, yPrimeiro-10], [0, b.inicioCurva[1]]]), ...eixos,
      marca('guia', [[10, altura.cintura], [largura.cintura, altura.cintura]]),
      piqueRevel,
      ...piques(b.cavaFrente.toReversed(), 60, 1, -1, 'frente'),
    ], { texto: [nota(14, altura.cava+18, 'Centro da frente')], margensPersonalizadas: margensFrente }),
    peca('C', 'Costas', 'Cortar 1 na dobra', b.costas, [
      marca('costura', b.costas), fioCorpo,
      marca('dobra', [[0, b.decoteCostas[0][1]], [0, altura.barra]]),
      marca('guia', [[0, altura.cintura], [largura.cintura, altura.cintura]]),
      ...piques(b.cavaCostas.toReversed(), 70, 2, -1, 'costas'),
    ], { dobra: true, texto: [nota(11, altura.cava+18, 'Dobra do tecido')], margensPersonalizadas: margensCostas }),
    peca('M', 'Manga', 'Cortar 2 em espelho', s.pontos, [
      marca('costura', [...s.pontos, s.pontos[0]]),
      marca('fio', [[0, 35], [0, altura.manga-38]]),
      ...piques(s.capFrente.toReversed(), 60, 1, 1, 'frente'),
      ...piques(s.capCostas.toReversed(), 70, 2, -1, 'costas'),
      { ...marca('pique', [[0, 0], [0, -8]]), id: 'topo' },
    ], { tunel: true, texto: [nota(-s.largura*.35, altura.manga-44, 'Frente'),
      nota(s.largura*.2, altura.manga-44, 'Costas')], margensPersonalizadas: margensManga }),
    peca('RF', 'Revel da frente', 'Cortar 2 em espelho', b.revelFrente, [
      marca('costura', [b.fimRevel, b.fimCurva, ...b.curvaBarra, ...b.decoteFrente, b.fimOmbroRevel]),
      piqueRevel,
      marca('fio', [[9, altura.cava], [9, altura.barra-115]]),
    ], { texto: [nota(1, altura.cava-23, 'Revel frente')], margensPersonalizadas: margensRevelF }),
    peca('RC', 'Revel das costas', 'Cortar 1 na dobra', b.revelCostas, [
      marca('costura', [...b.decoteCostas, b.fimOmbroRevel]),
      marca('dobra', [b.revelCostas[0], b.revelCostas.at(-1)]),
    ], { dobra: true, texto: [nota(5, meio(b.revelCostas[0], b.revelCostas.at(-1))[1], 'Revel costas')], margensPersonalizadas: margensRevelC }),
  ];

  return {
    pecas, entradas: m, perfilNivel: perfil, perfilTecido, desenho: { ...b, botoes, altura, largura,
      capFrente: s.capFrente, capCostas: s.capCostas, sobFrente: s.sobFrente, sobCostas: s.sobCostas },
    auditoria: auditarBlusinha(pecas, b, s, { embebimentoMm: EMBEBIMENTO, medidas: m }),
    estimativas: {
      contornoDaBarra: m.contornoNaBarraCm === undefined ? 'quadril' : 'medido na altura da barra',
      profundidadeCava: m.profundidadeCavaCm === undefined ? 'estimada pelo braço' : 'informada',
    },
    medidas: {
      nivel: perfil.id, nivelRotulo: perfil.rotuloCompleto,
      bustoCm: cm(4*largura.busto), cinturaCm: cm(4*largura.cintura), larguraBarraCm: cm(2*largura.barra),
      comprimentoCm: m.comprimentoCm, ombroAteCinturaCm: m.ombroAteCinturaCm, ombroCm: m.ombroCm,
      larguraOmbroAOmbroCm: cm(2*b.ponta[0]),
      mangaDesdeOmbroCm: cm(altura.manga), mangaDesdePescocoCm: m.mangaDesdePescocoCm, punhoCorpoCm: m.punhoCm,
      decoteLarguraCm: cm(2*b.ombro[0]), decoteFrenteCm: cm(b.decoteFrente[0][1]),
      decoteCostasCm: cm(b.decoteCostas[0][1]), profundidadeCavaCm: cm(altura.cava),
      voltaMangaNaCavaCm: cm(s.largura), voltaBocaMangaCm: cm(s.boca), elasticosCorteCm: m.punhoCm+1,
      sobreposicaoElasticoCm: 1, botoes: botoes.length, intervaloBotoesCm: cm(passo), ultimoBotaoDaBarraCm: 10.7,
      alturaCurvaFrenteCm: cm(ALTURA_CURVA), margemCm: cm(MARGEM),
      margemEstruturalCm: cm(mCfg.reta), margemCavaCm: cm(mCfg.curva), margemTunelCm: cm(TUNEL),
      transpasseFrenteCm: cm(2*MEIA_SOBREPOSICAO),
    },
    encaixesMm: {
      cavaFrente: comprimento(b.cavaFrente), mangaFrente: comprimento(s.capFrente),
      cavaCostas: comprimento(b.cavaCostas), mangaCostas: comprimento(s.capCostas),
      sobMangaFrente: comprimento(s.sobFrente), sobMangaCostas: comprimento(s.sobCostas),
      embebimentoTotal: 2*EMBEBIMENTO,
    },
  };
}
