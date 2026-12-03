import { z } from 'zod';
import { bezierCubica as curva, comprimento, contorno, deslocar, distancia, meio } from './geometria.mjs';
import { auditarBlusinha } from './auditar-blusinha.mjs';
import { NIVEIS, NIVEL_PADRAO, margensPorPapeis, normalizarNivel, obterPerfilNivel } from './niveis.mjs';
import { identificarPerfilTecido } from './tecidos.mjs';
import { auditarBlusinhaIndependente } from './v2/audit/independent-auditor.mjs';
import { construirGrafoOperacoesBlusinha } from './v2/construction/blusinha-operations.mjs';
import { EXPERIENCIAS, EXPERIENCIA_PADRAO, FmeaEntrySchema, resolverPerfilExperiencia } from './v2/domain/contracts.mjs';
import { avaliarPortoesPecaGenerico } from './v2/garments/base-adapter.mjs';
import { gerarBenchmarkFreeSewingBlusinha } from './v2/methods/freesewing-benchmarks.mjs';
import { auditarInicianteVirtual } from './v2/pedagogy/virtual-beginner.mjs';
import { construirPlanoValidacaoProgressiva, RISCOS_TECIDO } from './v2/pedagogy/validacao-progressiva.mjs';
import { calcularGuiaAgulhaPorRegiao, construirPoliticasReservaBlusinha } from './v2/tolerance/reserve-engine.mjs';

const entre = (min, max) => z.number().finite().min(min).max(max);
const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());
const experienciaOpcionalSchema = z.enum(EXPERIENCIAS).optional();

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
    .describe('Nível do molde e do tutorial: intermediario (padrão — Costura Francesa 1,5 cm em ombros e laterais), iniciante (tudo 1 cm simples) ou avancado (Francesa + acabamento fino 1,5 cm em cavas e cabeça da manga).'),
  acabamentoInterno: nivelOpcionalSchema
    .describe('Alias legado opcional para nivel (padrao -> iniciante, medio -> intermediario, alta_costura -> avancado).'),
  experiencia: experienciaOpcionalSchema
    .describe('Perfil de experiência: iniciante (padrão, com reservas de ajuste) ou experiente.'),
  riscoTecido: z.enum(RISCOS_TECIDO).optional().describe('Risco/custo do tecido: baixo_teste, medio ou alto_caro_unico.'),
  preLavado: z.boolean().optional().describe('Indica se o tecido plano já foi pré-lavado antes do corte.'),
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

function peca(id, nome, quantidade, linha, marcas, { dobra = false, tunel = false, texto = [], margensPersonalizadas = null, margensTecnicas = null } = {}) {
  const margens = margensPersonalizadas ? [...margensPersonalizadas] : linha.map(() => MARGEM);
  if (dobra) margens[margens.length - 1] = 0;
  if (tunel) margens[margens.length - 3] = TUNEL;
  const retorno = { id, nome, quantidade, linha, margens, corte: contorno(linha, margens, nome), marcas, texto };
  if (margensTecnicas) {
    const mt = [...margensTecnicas];
    if (dobra) mt[mt.length - 1] = 0;
    if (tunel) mt[mt.length - 3] = TUNEL;
    retorno.margemTecnica = contorno(linha, mt, nome + ' tecnica');
  }
  return retorno;
}

const nota = (x, y, ...linhas) => ({ x, y, linhas });
const cm = mm => Math.round(mm * 10) / 100;

function preencherTrecho(margens, inicio, quantidade, valor) {
  for (let i = 0; i < quantidade; i++) margens[inicio + i] = valor;
}

export function modelarBlusinha(input, opcoes = {}) {
  const mBruto = medidasBlusinha.parse(input);
  const perfil = obterPerfilNivel(mBruto.nivel ?? mBruto.acabamentoInterno ?? 'intermediario');
  const experienciaPerfil = resolverPerfilExperiencia(mBruto.experiencia ?? EXPERIENCIA_PADRAO);
  const perfilTecido = identificarPerfilTecido(mBruto.tecido);
  const m = {
    ...mBruto,
    nivel: perfil.id,
    acabamentoInterno: perfil.aliasLegado,
    experiencia: experienciaPerfil.id,
  };
  const mCfg = margensPorPapeis(perfil.id, {
    reta: 'reta_estrutural',
    curva: 'curva_fechada',
    borda: 'acabamento_borda',
  });
  const politicasReserva = construirPoliticasReservaBlusinha({ experienciaPerfil, mCfg });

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

  const margensFrenteTec = b.frente.map(() => mCfg.borda);
  margensFrenteTec[b.decoteFrente.length - 1] = mCfg.reta;
  preencherTrecho(margensFrenteTec, b.decoteFrente.length, b.cavaFrente.length - 1, mCfg.curva);
  preencherTrecho(margensFrenteTec, b.decoteFrente.length + b.cavaFrente.length - 1, b.lateral.length, mCfg.reta);

  const margensFrente = [...margensFrenteTec];
  margensFrente[b.decoteFrente.length - 1] = politicasReserva.ombro.distanciaTotalCorteMm;
  preencherTrecho(margensFrente, b.decoteFrente.length + b.cavaFrente.length - 1, b.lateral.length, politicasReserva.lateral.distanciaTotalCorteMm);

  const margensCostasTec = b.costas.map(() => mCfg.borda);
  margensCostasTec[b.decoteCostas.length - 1] = mCfg.reta;
  preencherTrecho(margensCostasTec, b.decoteCostas.length, b.cavaCostas.length - 1, mCfg.curva);
  preencherTrecho(margensCostasTec, b.decoteCostas.length + b.cavaCostas.length - 1, b.lateral.length, mCfg.reta);

  const margensCostas = [...margensCostasTec];
  margensCostas[b.decoteCostas.length - 1] = politicasReserva.ombro.distanciaTotalCorteMm;
  preencherTrecho(margensCostas, b.decoteCostas.length + b.cavaCostas.length - 1, b.lateral.length, politicasReserva.lateral.distanciaTotalCorteMm);

  const margensMangaTec = s.pontos.map(() => mCfg.reta);
  const nCap = (s.capFrente.length - 1) + (s.capCostas.length - 1);
  preencherTrecho(margensMangaTec, 0, nCap, mCfg.curva);
  const margensManga = [...margensMangaTec];
  const qtdSobCostas = s.sobCostas.length - 1;
  const qtdSobFrente = s.sobFrente.length - 1;
  preencherTrecho(margensManga, nCap, qtdSobCostas, politicasReserva.sob_manga.distanciaTotalCorteMm);
  preencherTrecho(margensManga, margensManga.length - qtdSobFrente, qtdSobFrente, politicasReserva.sob_manga.distanciaTotalCorteMm);

  const margensRevelF = b.revelFrente.map(() => mCfg.borda);
  margensRevelF[b.decoteFrente.length - 1] = politicasReserva.ombro.distanciaTotalCorteMm;

  const margensRevelC = b.revelCostas.map(() => mCfg.borda);
  margensRevelC[b.decoteCostas.length - 1] = politicasReserva.ombro.distanciaTotalCorteMm;

  const pecas = [
    peca('F', 'Frente', 'Cortar 2 em espelho', b.frente, [
      marca('costura', [...b.frente, b.frente[0]]), fioCorpo,
      marca('dobra', [[0, yPrimeiro-10], [0, b.inicioCurva[1]]]), ...eixos,
      marca('guia', [[10, altura.cintura], [largura.cintura, altura.cintura]]),
      piqueRevel,
      ...piques(b.cavaFrente.toReversed(), 60, 1, -1, 'frente'),
    ], { texto: [nota(14, altura.cava+18, 'Centro da frente')], margensPersonalizadas: margensFrente, margensTecnicas: margensFrenteTec }),
    peca('C', 'Costas', 'Cortar 1 na dobra', b.costas, [
      marca('costura', b.costas), fioCorpo,
      marca('dobra', [[0, b.decoteCostas[0][1]], [0, altura.barra]]),
      marca('guia', [[0, altura.cintura], [largura.cintura, altura.cintura]]),
      ...piques(b.cavaCostas.toReversed(), 70, 2, -1, 'costas'),
    ], { dobra: true, texto: [nota(11, altura.cava+18, 'Dobra do tecido')], margensPersonalizadas: margensCostas, margensTecnicas: margensCostasTec }),
    peca('M', 'Manga', 'Cortar 2 em espelho', s.pontos, [
      marca('costura', [...s.pontos, s.pontos[0]]),
      marca('fio', [[0, 35], [0, altura.manga-38]]),
      ...piques(s.capFrente.toReversed(), 60, 1, 1, 'frente'),
      ...piques(s.capCostas.toReversed(), 70, 2, -1, 'costas'),
      { ...marca('pique', [[0, 0], [0, -8]]), id: 'topo' },
    ], { tunel: true, texto: [nota(-s.largura*.35, altura.manga-44, 'Frente'),
      nota(s.largura*.2, altura.manga-44, 'Costas')], margensPersonalizadas: margensManga, margensTecnicas: margensMangaTec }),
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

  const medidas = {
    nivel: perfil.id, nivelRotulo: perfil.rotuloCompleto, experiencia: experienciaPerfil.id,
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
    reservaLateralCm: cm(politicasReserva.lateral.reservaAjusteMm),
    margemLateralCorteCm: cm(politicasReserva.lateral.distanciaTotalCorteMm),
    reservaOmbroCm: cm(politicasReserva.ombro.reservaAjusteMm),
    reservaBarraCm: cm(politicasReserva.barra.reservaAjusteMm),
    margemBarraCorteCm: cm(politicasReserva.barra.distanciaTotalCorteMm),
    transpasseFrenteCm: cm(2*MEIA_SOBREPOSICAO),
  };

  const auditoria = auditarBlusinha(pecas, b, s, { embebimentoMm: EMBEBIMENTO, medidas: m });
  const benchmarkFreeSewing = gerarBenchmarkFreeSewingBlusinha({
    bustoCm: m.bustoCm, cinturaCm: m.cinturaCm, quadrilCm: m.quadrilCm, ombroCm: m.ombroCm,
    bracoCm: m.bracoCm, punhoCm: m.punhoCm, ombroAteCinturaCm: m.ombroAteCinturaCm,
    mangaDesdePescocoCm: m.mangaDesdePescocoCm, profundidadeCavaCm: m.profundidadeCavaCm,
  });
  const auditoriaIndependente = auditarBlusinhaIndependente({
    pecas, entradas: m, medidas, auditoriaExistente: auditoria, experiencia: experienciaPerfil.id, benchmarkFreeSewing,
  });
  const grafo = construirGrafoOperacoesBlusinha({
    medidas, nivel: perfil.id, politicasReserva, experiencia: experienciaPerfil.id,
  });
  const auditoriaDidatica = auditarInicianteVirtual({
    operationGraph: grafo.operationGraph, construcaoCos: 'nao_aplicavel', experiencia: experienciaPerfil.id,
  });
  const fmea = [
    FmeaEntrySchema.parse({
      failureId: 'FMEA-BLUSINHA-01',
      category: 'blusinha-tecido-plano',
      operationId: 'op-2-unir-ombros-laterais-prova-blusinha',
      failureMode: 'Busto/ombro apertando ou abrindo entre botões sem reserva lateral para ajuste',
      causeHypotheses: ['Tecido plano sem elastano e sem reserva na lateral/ombro'],
      effect: 'Peça perdendo botões no peito ou prendendo o braço',
      severity: 'ALTA',
      occurrenceEstimate: 'Moderada sem prova reversível',
      detectability: 'ALTA',
      evidenceIds: ['freesewing-bella-4.10.2', 'freesewing-breanna-4.10.2'],
      prevention: `Reservas +${cm(politicasReserva.lateral.reservaAjusteMm)} cm lateral / +${cm(politicasReserva.ombro.reservaAjusteMm)} cm ombro preservadas até G7.`,
      detection: 'Auditoria independente G3/G4 + Checkpoint G6->G7 antes de Costura Francesa ou aparo.',
      recovery: 'Soltar ponto longo 4,0 mm e aproveitar a reserva antes do acabamento definitivo.',
      irreversible: false,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'blusinha-v2',
      verificationTest: 'tests/blusinha.test.mjs & v2-engenharia-e-regressao.test.mjs',
      status: 'MITIGADO',
    }),
  ];
  const qualidade = avaliarPortoesPecaGenerico({
    categoria: 'blusinha-decote-redondo-tecido-plano',
    construcao: `${perfil.id} / exp=${experienciaPerfil.id}`,
    demo: false,
    preLavado: Boolean(m.preLavado),
    fontesG0: 'Bloco paramétrico tecido plano c/ embebimento controlado de manga (+4 mm/face) e benchmark MIT @freesewing/bella & @freesewing/breanna v4.10.2.',
    evidenciasG0: ['freesewing-bella-4.10.2', 'freesewing-breanna-4.10.2'],
    auditoriaIndependente,
    auditoriaDidatica,
    provaFisicaRegistro: opcoes.provaFisicaRegistro ?? null,
    itensComprovados: [
      '8 junções conferidas nos polígonos finais (desvio <= 0,1 mm), incluindo embebimento +4 mm/face e 3 piques da cava.',
      `Reservas estruturais de iniciante aplicadas no corte: +${cm(politicasReserva.lateral.reservaAjusteMm)} cm lateral, +${cm(politicasReserva.ombro.reservaAjusteMm)} cm ombro e +${cm(politicasReserva.sob_manga.reservaAjusteMm)} cm sob-manga (bainha curva estreita em 1,0 cm justificada).`,
      'Contornos comparados contra FreeSewing Bella & Breanna v4.10.2 (07-benchmark-blusinha.svg).',
    ],
    itensEstimados: [
      m.profundidadeCavaCm === undefined ? 'Profundidade da cava estimada pela medida do braço.' : 'Profundidade da cava informada pelo usuário.',
      'Caimento final da cabeça da manga e folga do abotoamento no busto aguardam prova real.',
    ],
    itensAssumidos: ['Tecido plano sem elasticidade (viscose, tricoline, cambraia, linho leve).'],
    acoesProva: ['Imprimir pág. 1 e medir quadrado 5×5 cm', 'Pré-lavar tecido', 'Costurar corpo e mangas diretamente; conferir as uniões antes do acabamento e das casas de botão'],
    comandoRegistrarProva: 'gerar_blusinha (prova registrada via checkpoint G7)',
  });

  return {
    pecas, entradas: m, perfilNivel: perfil, experienciaPerfil, perfilTecido, politicasReserva,
    guiaAgulhaPorRegiao: calcularGuiaAgulhaPorRegiao(politicasReserva),
    planoValidacaoProgressiva: construirPlanoValidacaoProgressiva({
      categoria: 'blusinha',
      tecidoNome: perfilTecido.nome,
      perfilTecido,
      riscoTecido: m.riscoTecido ?? 'medio',
      experiencia: experienciaPerfil.id,
      nivel: perfil.id,
    }),
    desenho: { ...b, botoes, altura, largura, capFrente: s.capFrente, capCostas: s.capCostas, sobFrente: s.sobFrente, sobCostas: s.sobCostas },
    auditoria, auditoriaIndependente, auditoriaDidatica, operationGraph: grafo.operationGraph,
    benchmarkFreeSewing, fmea, qualidade,
    statusMolde: qualidade.truthReport.statusLiberacao,
    estimativas: {
      contornoDaBarra: m.contornoNaBarraCm === undefined ? 'quadril' : 'medido na altura da barra',
      profundidadeCava: m.profundidadeCavaCm === undefined ? 'estimada pelo braço' : 'informada',
    },
    medidas,
    encaixesMm: {
      cavaFrente: comprimento(b.cavaFrente), mangaFrente: comprimento(s.capFrente),
      cavaCostas: comprimento(b.cavaCostas), mangaCostas: comprimento(s.capCostas),
      sobMangaFrente: comprimento(s.sobFrente), sobMangaCostas: comprimento(s.sobCostas),
      embebimentoTotal: 2*EMBEBIMENTO,
    },
  };
}
