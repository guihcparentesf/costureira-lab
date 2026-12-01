import { z } from 'zod';
import { FONTES_TECNICAS_SHORT } from '../fontes-tecnicas.mjs';
import { bezierCubica, caixa, comprimento, contorno, deslocar, distancia, meio, validarPoligono } from '../geometria.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE } from '../maquina.mjs';
import { NIVEIS, NIVEL_PADRAO, margensPorPapeis, normalizarNivel, obterPerfilNivel } from '../niveis.mjs';
import { identificarPerfilTecido } from '../tecidos.mjs';

const entre = (min, max) => z.number().finite().min(min).max(max);

export const AVISO_DEMO_SHORT = 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR';
export const STATUS_CONFERIDO_SHORT = 'MOLDE CONFERIDO DIGITALMENTE — PROVA FÍSICA PENDENTE';
export const ACABAMENTOS_INTERNOS_SHORT = ['padrao', 'medio', 'alta_costura'];

const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());

export const medidasShort = z.object({
  cinturaCm: entre(45, 175).describe('Volta do corpo na altura de uso do cós.'),
  quadrilCm: entre(60, 185).describe('Volta do ponto mais largo do quadril.'),
  coxaCm: entre(30, 110).describe('Volta de uma coxa na parte mais larga.'),
  alturaGanchoSentadaCm: entre(14, 45).describe('Distância vertical do topo do cós ao assento, medida no corpo sentado.'),
  larguraElasticoCm: entre(1, 8).describe('Largura da faixa elástica, medida na transversal.'),
  comprimentoLateralDesejadoCm: entre(20, 65).optional()
    .describe('Comprimento lateral pronto desejado (do topo do cós à barra) quando modelado pelas medidas do corpo.'),
  lateralPijamaCm: entre(18, 65).optional().describe('Opcional (peça de referência): lateral pronta, do topo do cós à barra.'),
  entrepernaPijamaCm: entre(4, 40).optional().describe('Opcional (peça de referência): da junção do gancho à barra, pela costura interna.'),
  ganchoFrentePijamaCm: entre(16, 65).optional().describe('Opcional (peça de referência): do topo do cós à cruz do gancho pela frente.'),
  ganchoCostasPijamaCm: entre(18, 75).optional().describe('Opcional (peça de referência): do topo do cós à cruz do gancho pelas costas.'),
  alturaCosPijamaCm: entre(1, 12).optional().describe('Altura acabada do cós da peça de referência.'),
  voltaCosPijamaEmRepousoCm: entre(35, 210).optional().describe('Volta do cós da referência com o elástico solto.'),
  voltaCosPijamaAbertoCm: entre(45, 220).optional().describe('Volta do cós da referência esticado só até o tecido ficar liso.'),
  acrescimoLateralCm: entre(-12, 15).default(0).describe('Variação de comprimento na barra (altera lateral e entreperna juntas sem mexer no gancho).'),
  folgaQuadrilCm: entre(4, 30).default(11),
  folgaAberturaCm: entre(3, 20).default(6.5).describe('Folga da abertura em tecido sobre o maior contorno entre cintura e quadril.'),
  folgaCoxaCm: entre(3, 28).default(10.7),
  folgaCanalMm: entre(2, 7).default(3).describe('Espaço livre além da largura do elástico, em milímetros.'),
  demo: z.boolean().default(false).describe('Marca a saída como DEMONSTRAÇÃO — NÃO USAR PARA CORTAR quando há dados fictícios ou pendentes.'),
  tecido: z.string().trim().min(1).max(200).default('Viscose plana sem elasticidade'),
  preLavado: z.boolean().default(false).describe('Indica se o tecido já foi pré-lavado, seco e passado antes de cortar.'),
  larguraUtilTecidoCm: entre(70, 280).optional().describe('Largura útil confirmada entre ourelas, em cm.'),
  nivel: nivelOpcionalSchema
    .describe('Nível do molde e do tutorial: iniciante (padrão — tudo 1 cm simples), intermediario (Costura Francesa 1,5 cm nas pernas) ou avancado (Francesa + Viés Hong Kong 1,5 cm + Cós Embutido).'),
  acabamentoInterno: nivelOpcionalSchema
    .describe('Alias legado opcional para nivel (padrao -> iniciante, medio -> intermediario, alta_costura -> avancado).'),
}).strict();

const PAPEIS_BORDAS_SHORT = Object.freeze({
  cintura: 'acabamento_borda',
  gancho: 'curva_fechada',
  interna: 'reta_estrutural',
  lateral: 'reta_estrutural',
  barra: 'barra',
});

const MARGEM_PADRAO = 10;
const TOLERANCIA = 0.1;
const mm = cm => 10 * cm;
const cm = valor => Math.round(valor) / 10;
const fmt = valor => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const curva = (...pontos) => [pontos[0], ...bezierCubica(...pontos)];
const juntar = (a, b) => [...a, ...b.slice(1)];

function ajustar(min, max, alvo, medir, erro) {
  if (max <= min) throw new Error(erro);
  const inferior = medir(min);
  const superior = medir(max);
  const sinal = Math.sign(superior - inferior);
  if (!sinal || (alvo - inferior) * sinal < 0 || (alvo - superior) * sinal > 0) throw new Error(erro);
  for (let i = 0; i < 28; i++) {
    const valor = (min + max) / 2;
    if ((medir(valor) - alvo) * sinal < 0) min = valor;
    else max = valor;
  }
  return (min + max) / 2;
}

function lateral(largura, altura) {
  const p = (x, y) => [x * largura, y * altura];
  return juntar(
    curva(p(0, 0), p(-0.005, 0.17), p(-0.012, 0.31), p(-0.012, 0.475)),
    curva(p(-0.012, 0.475), p(-0.012, 0.65), p(-0.009, 0.865), p(-0.008, 1)),
  );
}

function entreperna(altura, queda, afunilamento, ponta = 0) {
  const p = (x, y) => [ponta - x * afunilamento, altura - queda * (1 - y)];
  return curva(p(0, 0), p(0.15, 0.32), p(0.58, 0.70), p(1, 1));
}

function xEmAltura(pontos, y) {
  const i = pontos.findIndex(p => p[1] >= y);
  if (i <= 0) throw new Error('Nível fora da linha de costura do short.');
  const [a, b] = pontos.slice(i - 1, i + 1);
  return meio(a, b, (y - a[1]) / (b[1] - a[1]))[0];
}

function bordaSuperior(x, y, inclinacaoLateral, inclinacaoGancho) {
  return curva(
    [0, 0],
    [0.25 * x, 0.25 * x * inclinacaoLateral],
    [0.76 * x, y + 0.24 * x * inclinacaoGancho],
    [x, y],
  );
}

function bordasSuperiores({ lado, abertura, alvoGancho, topoFixo, quadril, ponta, nivelGancho, inclinacaoLateral }) {
  const frente = lado === 'Frente';
  const inclinacao = frente ? 0.02 : 0.228;
  const erro = 'A medida do gancho ' + (frente ? 'da frente' : 'das costas') +
    ' não encaixa com a lateral, a entreperna e as folgas. Confira os pontos de medição.';
  const curvas = topo => {
    const x = ajustar(0, abertura, abertura,
      largura => comprimento(bordaSuperior(largura, topo, inclinacaoLateral, inclinacao)), erro);
    const cintura = bordaSuperior(x, topo, inclinacaoLateral, inclinacao);
    const daCinturaAoQuadril = quadril[1] - topo;
    const primeiraAltura = daCinturaAoQuadril * (frente ? 0.36 : 0.255);
    const segundaAltura = daCinturaAoQuadril * 0.245;
    const primeira = curva(
      [x, topo],
      [x + inclinacao * primeiraAltura, topo + primeiraAltura],
      [quadril[0] - 0.145 * segundaAltura, quadril[1] - segundaAltura],
      quadril,
    );
    const restante = nivelGancho - quadril[1];
    const depoisQuadril = restante * (frente ? 0.65 : 0.71);
    const extensao = ponta - quadril[0];
    const segunda = curva(
      quadril,
      [quadril[0] + 0.145 * depoisQuadril, quadril[1] + depoisQuadril],
      [ponta - extensao * (frente ? 0.72 : 0.86), nivelGancho],
      [ponta, nivelGancho],
    );
    return { cintura, gancho: juntar(primeira, segunda) };
  };
  if (topoFixo !== undefined) {
    return curvas(topoFixo);
  }
  const altura = ajustar(-0.62 * abertura, quadril[1] * 0.4, alvoGancho,
    topo => comprimento(curvas(topo).gancho), erro);
  return curvas(altura);
}

function recortar(poligono, eixo, limite) {
  return poligono.flatMap((b, i) => {
    const a = poligono.at(i - 1);
    const dentroA = a[eixo] <= limite;
    const dentroB = b[eixo] <= limite;
    if (dentroA === dentroB) return dentroB ? [b] : [];
    const encontro = meio(a, b, (limite - a[eixo]) / (b[eixo] - a[eixo]));
    encontro[eixo] = limite;
    return dentroB ? [encontro, b] : [encontro];
  }).filter((p, i, ps) => distancia(p, ps.at(i - 1)) > 1e-6);
}

function corteComBainha(linha, altura, ponta, lado, margensAresta, margemPonta, barraMm) {
  const margem = contorno(linha, margensAresta, lado);
  // Apara eventual ponta aguda no encontro do gancho preservando a maior margem adjacente, e rebate a dobra da barra.
  const topo = recortar(recortar(margem, 0, ponta + margemPonta), 1, altura);
  const indice = topo.findIndex((p, i) => p[1] === altura && topo[(i + 1) % topo.length][1] === altura);
  const y = altura - barraMm;
  const xs = topo.flatMap((b, i) => {
    const a = topo.at(i - 1);
    return (a[1] > y) !== (b[1] > y) ? [meio(a, b, (y - a[1]) / (b[1] - a[1]))[0]] : [];
  }).sort((a, b) => b - a);
  if (indice < 0 || xs.length !== 2) throw new Error(lado + ': a margem da barra não pôde ser rebatida.');
  topo.splice(indice + 1, 0, ...xs.map(x => [x, altura + barraMm]));
  validarPoligono(topo, lado + ' / corte');
  return topo;
}

function pique(caminho, d, sentido, comprimentoPique = 7) {
  for (const [i, a] of caminho.slice(0, -1).entries()) {
    const b = caminho[i + 1];
    const trecho = distancia(a, b);
    if (d <= trecho) {
      const p = meio(a, b, d / trecho);
      const normal = deslocar(a, b, comprimentoPique, sentido);
      return { tipo: 'pique', pontos: [p, p.map((x, j) => x + normal[j])] };
    }
    d -= trecho;
  }
  throw new Error('Pique fora da costura do short.');
}

function fazerPeca(lado, bordas, lateralPts, interna, ponta, mCfg, perfil) {
  const { cintura, gancho } = bordas;
  const altura = lateralPts.at(-1)[1];
  const barra = [interna.at(-1), lateralPts.at(-1)];
  const linha = [...juntar(juntar(cintura, gancho), interna), ...lateralPts.slice(1).reverse()];
  const margensAresta = [
    ...Array(cintura.length - 1).fill(mCfg.cintura),
    ...Array(gancho.length - 1).fill(mCfg.gancho),
    ...Array(interna.length - 1).fill(mCfg.interna),
    MARGEM_PADRAO,
    ...Array(lateralPts.length - 1).fill(mCfg.lateral),
  ];
  const margemPonta = Math.max(mCfg.gancho, mCfg.interna);
  const corte = corteComBainha(linha, altura, ponta, lado, margensAresta, margemPonta, mCfg.barra);
  const meioDaEntreperna = comprimento(interna) / 2;
  const compPique = perfil.usaFrancesa ? 3 : 6;
  const ysCorte = corte.map(p => p[1]);
  const yMin = Math.min(...ysCorte);
  const yMax = Math.max(...ysCorte);
  const hPeca = yMax - yMin;
  const xFio = Math.min(95, barra[0][0] * 0.34);
  const yTitulo = yMin + Math.min(160, hPeca * 0.33);
  const yFioIni = yMin + 262;
  const yFioFim = Math.max(yFioIni + 68, yMax - 40);
  const marcas = [
    ...[cintura, gancho, lateralPts, interna].map(pontos => ({ tipo: 'costura', pontos })),
    { tipo: 'dobra', pontos: barra },
    { tipo: 'fio', pontos: [[xFio, yFioIni], [xFio, yFioFim]] },
    pique(lateralPts, altura * 0.3, -1, compPique),
    pique(interna, meioDaEntreperna - 3, 1, compPique),
    pique(interna, meioDaEntreperna + 3, 1, compPique),
  ];
  const subtituloLinhas = perfil.id === 'avancado'
    ? ['Cortar 2 em espelho · Nível 3 Avançado', '(1,5 cm pernas/gancho · 1 cm cós · 2 cm barra)']
    : perfil.id === 'intermediario'
      ? ['Cortar 2 em espelho · Nível 2 Intermediário', '(1,5 cm pernas · 1 cm gancho/cós · 2 cm barra)']
      : ['Cortar 2 em espelho · Nível 1 Iniciante', '(1 cm costuras · 2 cm barra)'];
  return {
    id: lado[0],
    nome: lado,
    quantidade: 'Corte 2 em espelho',
    margensMm: { ...mCfg },
    linha,
    corte,
    marcas,
    bordas: { cintura, gancho, lateral: lateralPts, interna, barra },
    texto: [
      { x: 38, y: yTitulo, linhas: [lado.toUpperCase(), ...subtituloLinhas] },
      { x: xFio + 5, y: yFioIni + 16, linhas: ['SENTIDO DO FIO', 'Paralelo à ourela', '(medir 2 pontas iguais)'] },
    ],
  };
}

function tangenteInicial(pontos, minDist = 6) {
  const p0 = pontos[0];
  let alvo = pontos[1];
  for (let i = 1; i < pontos.length; i++) {
    alvo = pontos[i];
    if (distancia(p0, alvo) >= minDist) break;
  }
  const dx = alvo[0] - p0[0];
  const dy = alvo[1] - p0[1];
  const norma = Math.hypot(dx, dy) || 1;
  return [dx / norma, dy / norma];
}

function anguloBicoNoGancho(peca) {
  const vGancho = tangenteInicial([...peca.bordas.gancho].reverse());
  const vInterna = tangenteInicial(peca.bordas.interna);
  const cosAng = Math.max(-1, Math.min(1, vGancho[0] * vInterna[0] + vGancho[1] * vInterna[1]));
  return Math.round((Math.acos(cosAng) * 180 / Math.PI) * 10) / 10;
}

function conferir(pecas, previstos, medidas) {
  const [f, c] = pecas.map(p => Object.fromEntries(Object.entries(p.bordas).map(([chave, pontos]) =>
    [chave, comprimento(pontos)])));
  const pares = [
    ['Laterais', f.lateral, c.lateral],
    ['Entrepernas', f.interna, c.interna],
    ['Junção do cós', 2 * (f.cintura + c.cintura), previstos.abertura],
    ['Gancho da frente com cós', f.gancho + medidas.cos, previstos.frente],
    ['Gancho das costas com cós', c.gancho + medidas.cos, previstos.costas],
    ['Lateral pronta', f.lateral + medidas.cos, previstos.lateral],
    ['Entreperna pronta', f.interna, previstos.entreperna],
  ].map(([junção, mmA, mmB]) => ({ junção, mmA, mmB, desvioMm: Math.abs(mmA - mmB) }));
  if (pares.some(p => p.desvioMm > TOLERANCIA)) throw new Error('Uma junção do short ficou fora da tolerância do traçado.');

  const anguloBicoFrenteGraus = anguloBicoNoGancho(pecas[0]);
  const anguloBicoCostasGraus = anguloBicoNoGancho(pecas[1]);
  const somaNoEncontroGraus = Math.round((anguloBicoFrenteGraus + anguloBicoCostasGraus) * 10) / 10;
  const continuidadeGanchoGraus = Math.round(Math.abs(180 - somaNoEncontroGraus) * 10) / 10;
  const truingGancho = {
    anguloBicoFrenteGraus,
    anguloBicoCostasGraus,
    somaNoEncontroGraus,
    continuidadeGanchoGraus,
    toleranciaMaximaDesvioGraus: 45,
    conforme: continuidadeGanchoGraus <= 45,
  };
  if (anguloBicoFrenteGraus < 45 || anguloBicoFrenteGraus > 135 ||
      anguloBicoCostasGraus < 45 || anguloBicoCostasGraus > 135 ||
      continuidadeGanchoGraus > 45) {
    throw new Error('O bico do encontro entre gancho e entreperna formou ângulo quebrado fora da tolerância de continuidade.');
  }

  return { toleranciaMm: TOLERANCIA, pares, truingGancho };
}

function construirSeparacaoMedidas(m, medidas, corpoLateral, larguraCorpo, temReferenciaPeca) {
  const alturaCosRef = temReferenciaPeca ? (m.alturaCosPijamaCm ?? 2) : null;
  const pontoDePartidaElasticoCm = Math.round((m.cinturaCm * 0.88 + 4) * 10) / 10;
  return {
    corpoCm: {
      cinturaCm: m.cinturaCm,
      quadrilCm: m.quadrilCm,
      coxaCm: m.coxaCm,
      alturaGanchoSentadaCm: m.alturaGanchoSentadaCm,
      definicaoGanchoSentada: 'Distância vertical medida na lateral do corpo sentado em superfície plana, da linha onde o topo do cós assenta até o assento da cadeira (não é o comprimento curvo da costura do gancho).',
    },
    referenciaRoupaCm: temReferenciaPeca
      ? {
          usada: true,
          lateralTotalCm: m.lateralPijamaCm,
          corpoAbaixoDoCosCm: Math.round((m.lateralPijamaCm - alturaCosRef) * 10) / 10,
          alturaCosCm: alturaCosRef,
          entrepernaCm: m.entrepernaPijamaCm,
          ganchoFrenteComCosCm: m.ganchoFrentePijamaCm,
          ganchoCostasComCosCm: m.ganchoCostasPijamaCm,
          voltaCosEmRepousoCm: m.voltaCosPijamaEmRepousoCm ?? null,
          voltaCosAbertoCm: m.voltaCosPijamaAbertoCm ?? null,
        }
      : {
          usada: false,
          observacao: 'Modelado diretamente pelas medidas do corpo (sem peça de referência externa).',
          lateralTotalCm: null,
          corpoAbaixoDoCosCm: null,
          alturaCosCm: null,
          entrepernaCm: null,
          ganchoFrenteComCosCm: null,
          ganchoCostasComCosCm: null,
          voltaCosEmRepousoCm: null,
          voltaCosAbertoCm: null,
        },
    folgasCm: {
      folgaQuadrilCm: m.folgaQuadrilCm,
      folgaCoxaCm: m.folgaCoxaCm,
      folgaAberturaSobreQuadrilCm: medidas.folgaPassagemQuadrilCm,
      passaPeloQuadril: medidas.folgaPassagemQuadrilCm >= 4,
      tecidoParaFranzirNaCinturaCm: medidas.tecidoParaFranzirNaCinturaCm,
      folgaCanalMm: m.folgaCanalMm,
    },
    roupaProntaCm: {
      lateralProntaCm: medidas.lateralProntaCm,
      lateralAbaixoDoCosCm: cm(corpoLateral),
      cosAcabadoCm: medidas.cosUtilCm,
      entrepernaProntaCm: medidas.entrepernaCm,
      ganchoFrenteProntoCm: medidas.ganchoFrenteComCosCm,
      ganchoCostasProntoCm: medidas.ganchoCostasComCosCm,
      aberturaCosSemElasticoCm: medidas.aberturaAntesDoElasticoCm,
      quadrilProntoCm: medidas.quadrilMoldeCm,
      coxaProntaCm: medidas.coxaMoldeCm,
      bocaPernaProntaCm: medidas.bocaPernaCm,
    },
    corteCm: {
      nivel: medidas.nivel,
      acabamentoInterno: medidas.acabamentoInterno,
      margemCosturaCm: medidas.margemLateralCm,
      margemLateralEntrepernaCm: medidas.margemLateralCm,
      margemGanchoCm: medidas.margemGanchoCm,
      margemCinturaCm: medidas.margemCinturaCm,
      margemBarraCm: medidas.barraCm,
      frente: { quantidade: 2, orientacao: 'espelho (esquerda e direita)' },
      costas: { quantidade: 2, orientacao: 'espelho (esquerda e direita)' },
      tiraCos: {
        quantidade: 1,
        larguraCorteCm: medidas.larguraTiraCosCm,
        comprimentoCorteCm: medidas.comprimentoTiraCosCm,
      },
      viesHongKong: medidas.viesHongKongGancho,
      elasticoSeparado: {
        larguraCm: m.larguraElasticoCm,
        referenciaRepousoPijamaCm: m.voltaCosPijamaEmRepousoCm ?? null,
        pontoDePartidaProvaCm: pontoDePartidaElasticoCm,
        regra: 'Não corte no chute: passe o elástico no canal, vista o shorts, teste a passagem pelo quadril (' +
          fmt(cm(larguraCorpo)) + ' cm) e ajuste o conforto na cintura antes de cortar.',
      },
    },
  };
}

function construirMapaCosturas(pecas, medidas, m, mCfg, perfil) {
  const [f, c] = pecas;
  const mmLat = Math.round(comprimento(f.bordas.lateral) * 10) / 10;
  const mmInt = Math.round(comprimento(f.bordas.interna) * 10) / 10;
  const mmGancho = Math.round((comprimento(f.bordas.gancho) + comprimento(c.bordas.gancho)) * 10) / 10;
  const mmCos = Math.round(medidas.aberturaAntesDoElasticoCm * 100) / 10;
  const mmPontaCos = Math.round(medidas.larguraTiraCosCm * 100) / 10;
  const faceFrancesa = perfil.usaFrancesa
    ? 'avesso-com-avesso (1ª costura 5 mm pelo direito -> aparar para 3 mm -> 2ª costura 10 mm pelo avesso = 15 mm)'
    : 'direito-com-direito';
  return [
    {
      id: 'lateral-esq',
      pecaA: 'F-E', bordaA: 'F.lateral',
      pecaB: 'C-E', bordaB: 'C.lateral',
      sentido: 'topo do cós -> barra',
      faceContato: faceFrancesa,
      pique: '1 pique na lateral',
      margemMm: mCfg.lateral,
      comprimentoMm: mmLat,
    },
    {
      id: 'lateral-dir',
      pecaA: 'F-D', bordaA: 'F.lateral',
      pecaB: 'C-D', bordaB: 'C.lateral',
      sentido: 'topo do cós -> barra',
      faceContato: faceFrancesa,
      pique: '1 pique na lateral',
      margemMm: mCfg.lateral,
      comprimentoMm: mmLat,
    },
    {
      id: 'entreperna-esq',
      pecaA: 'F-E', bordaA: 'F.interna',
      pecaB: 'C-E', bordaB: 'C.interna',
      sentido: 'encontro do gancho -> barra',
      faceContato: faceFrancesa,
      pique: '2 piques na entreperna',
      margemMm: mCfg.interna,
      comprimentoMm: mmInt,
    },
    {
      id: 'entreperna-dir',
      pecaA: 'F-D', bordaA: 'F.interna',
      pecaB: 'C-D', bordaB: 'C.interna',
      sentido: 'encontro do gancho -> barra',
      faceContato: faceFrancesa,
      pique: '2 piques na entreperna',
      margemMm: mCfg.interna,
      comprimentoMm: mmInt,
    },
    {
      id: 'gancho-continuo-em-u',
      pecaA: 'PernaEsq (F-E + C-E)', bordaA: 'F.gancho + C.gancho',
      pecaB: 'PernaDir (F-D + C-D)', bordaB: 'F.gancho + C.gancho',
      sentido: 'topo da frente -> cruz entrepernas -> topo das costas',
      faceContato: perfil.requerViesCurva
        ? 'direito-com-direito (15 mm + reforço a 2 mm no fundo + viés fino Hong Kong de 2,5 cm a 45° em cada aba)'
        : 'direito-com-direito (10 mm + 2ª costura de reforço a 2 mm no fundo da curva + zigue-zague/chuleado)',
      pique: 'Alinhar exatamente as duas costuras da entreperna no fundo da curva em U',
      margemMm: mCfg.gancho,
      comprimentoMm: mmGancho,
    },
    {
      id: 'fechamento-anel-cos',
      pecaA: 'COS', bordaA: 'COS.pontaA',
      pecaB: 'COS', bordaB: 'COS.pontaB',
      sentido: 'ponta curta A -> ponta curta B',
      faceContato: 'direito-com-direito',
      pique: 'Emenda vai para o centro das costas (com fitinha marcadora)',
      margemMm: mCfg.cintura,
      comprimentoMm: mmPontaCos,
    },
    {
      id: 'uniao-cos-corpo',
      pecaA: perfil.cosEmbutido ? 'COS (cós embutido na vala)' : 'COS (anel dobrado ao meio)',
      bordaA: perfil.cosEmbutido ? 'COS.bordaExterna -> dobra interna 1 cm na vala' : 'COS.bordaDuplaDobrada',
      pecaB: 'Corpo Unido', bordaB: '2 * (F.cintura + C.cintura)',
      sentido: 'emenda do cós no centro das costas -> volta completa',
      faceContato: perfil.cosEmbutido
        ? 'direito do cós contra direito do short a 1 cm -> dobra borda oposta 1 cm e fecha na vala'
        : 'anel dobrado envolvendo o topo pelo direito (3 camadas a 1 cm)',
      pique: 'Alinhar 4 pontos (frente, costas e laterais); deixar 8 cm abertos nas costas',
      aberturaPreservadaMm: 80,
      margemMm: mCfg.cintura,
      comprimentoMm: mmCos,
    },
  ];
}

function construirOrdemMontagem(medidas, entradas, perfil) {
  const vh = medidas.viesHongKongGancho;
  const elStr = fmt(entradas.larguraElasticoCm);
  const tiraStr = `${fmt(medidas.comprimentoTiraCosCm)} × ${fmt(medidas.larguraTiraCosCm)} cm`;
  const alturaCosDobradoStr = fmt(Math.round((medidas.larguraTiraCosCm / 2) * 10) / 10);

  if (perfil.id === 'avancado') {
    return [
      { etapa: 1, titulo: 'Pré-lavar o tecido, conferir escala A4 e cortar espelhado (Nível 3 Avançado)', acao: `Lavar e passar (${entradas.tecido}); conferir quadrado 5×5 cm; cortar 2 Frentes e 2 Costas espelhadas (margens: 1,5 cm laterais/entrepernas/gancho, 1 cm cintura, 2 cm barra), 1 tira de cós (${tiraStr}) e ${vh.quantidadeTiras} tiras de viés a 45° (${fmt(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm).` },
      { etapa: 2, titulo: 'Transferir piques curtos (máx. 3 mm) para avesso e direito', acao: 'Marcar 1 pique na lateral (máx. 3 mm), 2 piques na entreperna e linha da barra (2 cm) com giz removível.' },
      { etapa: 3, titulo: 'Costura Francesa nas laterais (0,5 cm direito -> apara 3 mm -> 1,0 cm avesso)', acao: 'Encostar avesso com avesso, costurar pelo direito a 0,5 cm, aparar a margem para 3 mm, virar direito com direito, vincar no ferro e fechar pelo avesso a 1,0 cm (1,5 cm totais).' },
      { etapa: 4, titulo: 'Costura Francesa nas entrepernas formando 2 tubos embutidos', acao: 'Repetir a Costura Francesa (0,5 cm direito -> aparar 3 mm -> virar -> 1,0 cm avesso) do bico do gancho à barra em cada perna.' },
      { etapa: 5, titulo: 'Vestir um tubo no outro e costurar o gancho em U a 1,5 cm + reforço', acao: 'Manter Perna 1 no avesso, virar Perna 2 para o direito e encaixar dentro da Perna 1. Tombar as Costuras Francesas da cruz em direções opostas e costurar o U a 1,5 cm com 2ª costura de reforço a 2 mm no fundo (sem piques).' },
      { etapa: 6, titulo: 'Acabamento Viés Hong Kong a 45° no gancho e desvirar', acao: `Abrir as duas margens de 1,5 cm do gancho separadamente, pregar uma tira de viés (${fmt(vh.larguraCorteCm)} cm a 45°) a 6 mm pelo lado bonito, abraçar a borda crua para trás e costurar na vala, aparando a sobra rente atrás antes de desvirar.` },
      { etapa: 7, titulo: 'Preparar o anel do Cós Embutido', acao: `Fechar as pontas curtas da tira (${tiraStr}) a 1 cm com fitinha marcando as costas, abrir a margem e vincar no ferro 1,0 cm para o avesso em UMA única borda longa.` },
      { etapa: 8, titulo: 'Pregar o Cós Embutido na vala deixando 8 cm abertos nas costas', acao: 'Costurar a borda não vincada do cós direito com direito no topo do short a 1 cm (dividindo 4 quadrantes). Subir o cós e fechar a dobra interna de 1 cm pelo direito na vala (cobrindo 2 mm além da 1ª costura), deixando 8 cm abertos.' },
      { etapa: 9, titulo: `Passar elástico de ${elStr} cm, provar, fechar em quadrado com X e fazer 4 travas`, acao: 'Passar com alfinete de segurança, provar no quadril e cintura, costurar pontas sobrepostas 2,5 cm em quadrado com X, fechar o vão de 8 cm e travar verticalmente na vala das 4 costuras.' },
      { etapa: 10, titulo: 'Barra limpa de dupla dobra (0,5 + 1,5 cm) com costura guia', acao: 'Provar comprimento dobrando 2 cm; passar costura guia a 0,5 cm, dobrar 0,5 + 1,5 cm no ferro e pespontar a 1,3 cm começando pela entreperna.' },
    ];
  }

  if (perfil.id === 'intermediario') {
    return [
      { etapa: 1, titulo: 'Pré-lavar o tecido, conferir escala A4 e cortar espelhado (Nível 2 Intermediário)', acao: `Lavar e passar (${entradas.tecido}); conferir quadrado 5×5 cm; cortar 2 Frentes e 2 Costas espelhadas (margens: 1,5 cm laterais e entrepernas para Costura Francesa; 1,0 cm gancho e cintura; 2,0 cm barra) e 1 tira do cós (${tiraStr}). Sem tiras de viés!` },
      { etapa: 2, titulo: 'Marcar piques curtos (máx. 3 mm) nos dois lados', acao: 'Marcar 1 pique na lateral (máx. 3 mm), 2 piques na entreperna e linha da barra (2 cm) com giz removível.' },
      { etapa: 3, titulo: 'Costura Francesa nas laterais (0,5 cm direito -> apara 3 mm -> 1,0 cm avesso)', acao: 'Encostar avesso com avesso, costurar pelo direito a 0,5 cm, aparar a margem para 3 mm, virar direito com direito, vincar no ferro e fechar pelo avesso a 1,0 cm.' },
      { etapa: 4, titulo: 'Costura Francesa nas entrepernas formando 2 tubos limpos', acao: 'Repetir a Costura Francesa (0,5 cm direito -> aparar 3 mm -> virar -> 1,0 cm avesso) em cada entreperna.' },
      { etapa: 5, titulo: 'Vestir um tubo no outro e costurar o gancho em U a 1,0 cm + reforço', acao: 'Deixar Perna 1 no avesso, virar Perna 2 para o direito e vestir dentro da Perna 1. Tombar as Costuras Francesas em sentidos opostos na cruz e costurar o U a 1,0 cm com 2ª costura de reforço a 2 mm no fundo (sem dar piques!).' },
      { etapa: 6, titulo: 'Acabamento prático no gancho e desvirar', acao: 'Passar zigue-zague ou chuleado juntando as duas bordas de 1,0 cm do gancho e puxar a perna interna para fora.' },
      { etapa: 7, titulo: 'Fechar o anel do cós e dobrar ao meio no ferro', acao: `Fechar as pontas curtas da tira (${tiraStr}) a 1,0 cm prendendo uma fitinha para marcar as costas; abrir a costura e dobrar ao meio (${alturaCosDobradoStr} cm de altura) com a estampa para fora.` },
      { etapa: 8, titulo: 'Pregar o cós dobrado nos 4 pontos deixando 8 cm abertos', acao: 'Alinhar o anel dobrado ao topo do short em 4 pontos (frente, costas e laterais) e costurar as 3 camadas a 1,0 cm, deixando 8 cm abertos nas costas e acabando a borda interna.' },
      { etapa: 9, titulo: `Passar elástico de ${elStr} cm, provar, fechar em quadrado com X e fazer 4 travas`, acao: 'Conduzir com alfinete de segurança, provar no quadril e cintura, costurar pontas sobrepostas 2,5 cm em quadrado com X, fechar o vão de 8 cm e fazer 4 travinhas verticais sobre as costuras.' },
      { etapa: 10, titulo: 'Barra limpa de dupla dobra (0,5 + 1,5 cm)', acao: 'Provar comprimento dobrando 2 cm; dobrar 0,5 cm + 1,5 cm no ferro e costurar a 1,3 cm começando pela entreperna.' },
    ];
  }

  return [
    { etapa: 1, titulo: 'Preparar o tecido, conferir a escala A4 e cortar as 5 peças', acao: `Lave e passe o tecido (${entradas.tecido}); confira o quadrado de 5×5 cm na página 1; corte 2 Frentes espelhadas (gancho de ${fmt(medidas.ganchoFrenteComCosCm)} cm), 2 Costas espelhadas (gancho de ${fmt(medidas.ganchoCostasComCosCm)} cm) e 1 tira do cós (${tiraStr}).` },
    { etapa: 2, titulo: 'Marcar piques e linha da barra pelo avesso', acao: 'Com giz removível no avesso, marque 1 risquinho na lateral, 2 risquinhos na entreperna e uma linha a 2 cm da base para a dobra da barra.' },
    { etapa: 3, titulo: 'Fechar as laterais das duas pernas (1 cm)', acao: 'Encoste as estampas (direito com direito) de cada par, alinhe o pique único da lateral e costure a 1 cm do topo até a barra, segurando o tecido firme sem esticar.' },
    { etapa: 4, titulo: 'Fechar as entrepernas formando dois tubos separados (1 cm)', acao: 'No mesmo par, alinhe os 2 piques da entreperna e costure a 1 cm do bico do gancho até a barra. Faça zigue-zague ou chuleado nas bordas para não desfiar e passe a ferro.' },
    { etapa: 5, titulo: 'Colocar uma perna dentro da outra e costurar o gancho em U (1 cm)', acao: 'Deixe uma perna do avesso, vire a outra para o lado estampado e enfie dentro da primeira. Prenda a cruz do meio tombando as margens para lados opostos, costure o U a 1 cm e passe uma 2ª costura de reforço a 2 mm no fundo da curva (nunca dê piques na curva!).' },
    { etapa: 6, titulo: 'Desvirar o shorts e conferir a cruz entre as pernas', acao: 'Acabe as margens do gancho juntas em zigue-zague/chuleado, puxe a perna interna para fora e confira se as costuras formam uma cruz certinha.' },
    { etapa: 7, titulo: 'Fechar o anel do cós e dobrar ao meio no ferro', acao: `Junte as pontas curtas da tira (${tiraStr}) direito com direito e costure a 1 cm (prenda uma fitinha na costura para saber o que é costas). Abra a costura e dobre a faixa ao meio com a estampa para fora (${alturaCosDobradoStr} cm).` },
    { etapa: 8, titulo: 'Pregar o cós na cintura deixando 8 cm abertos nas costas', acao: 'Envolva o topo do shorts com o anel dobrado (dobra para baixo), alinhe frente, costas e laterais e costure as 3 camadas a 1 cm, deixando um vão de 8 cm aberto nas costas.' },
    { etapa: 9, titulo: `Passar o elástico de ${elStr} cm, provar e fechar sem deixar enrolar`, acao: 'Passe o elástico pelo vão com um alfinete de segurança (prendendo a outra ponta fora para não escapar). Vista e teste no quadril e na cintura antes de cortar. Sobreponha 2,5 cm, costure um quadrado com um X no meio, feche o vão de 8 cm e dê 4 costurinhas verticais nas costuras laterais, frente e costas para o elástico não dobrar.' },
    { etapa: 10, titulo: 'Dobrar a barra de 2 cm, provar no espelho e finalizar', acao: 'Alinhave 2 cm dobrados para dentro e prove no espelho. Depois faça a dobra dupla (0,5 cm + 1,5 cm) ou passe zigue-zague e dobre 2 cm, costurando a partir da entreperna.' },
  ];
}

function construirAcabamentos(entradas, perfil) {
  if (perfil.id === 'avancado') {
    return {
      nivel: perfil.id,
      acabamentoInterno: perfil.aliasLegado,
      tecidoAlvo: entradas.tecido,
      maquina: {
        pontoPrincipal: 'Ponto reto de 2,0 a 2,2 mm (curva do gancho) e 2,2 a 2,5 mm (Costura Francesa, cós e barra).',
        acabamentoRecomendado: 'Avesso 100% embutido sem overloque/zigue-zague: Costura Francesa (0,5 + 1,0 cm) nas laterais e entrepernas + Viés fino Hong Kong (2,5 cm a 45°) nas margens de 1,5 cm do gancho + Cós Embutido na vala.',
        alternativa: 'Costura Inglesa estreita no gancho para visual esportivo; nas laterais e entrepernas mantenha a Costura Francesa para leveza.',
      },
      mao: {
        pontoPrincipal: 'Ponto atrás curto (2 mm) na 1ª e 2ª passadas da Costura Francesa e no gancho em U com reforço duplo.',
        acabamentoRecomendado: 'Viés Hong Kong à mão: prenda o viés com ponto atrás a 6 mm, envolva a borda crua e fixe por trás com ponto invisível.',
        alternativa: 'Chuleado fino escondido dentro da Costura Francesa se faltar tecido para as tiras em viés a 45°.',
      },
      recomendacao: 'Padrão Nível 3 Avançado (Claire Shaeffer PDF p. 400 e Reader\'s Digest PDF pp. 92–94): avesso limpo com Costura Francesa nas retas das pernas, Viés Hong Kong na curva do gancho e Cós Embutido na cintura.',
    };
  }
  if (perfil.id === 'intermediario') {
    return {
      nivel: perfil.id,
      acabamentoInterno: perfil.aliasLegado,
      tecidoAlvo: entradas.tecido,
      maquina: {
        pontoPrincipal: 'Ponto reto de 2,0 a 2,2 mm (curva do gancho) e 2,2 a 2,5 mm (Costura Francesa nas pernas, cós e barra).',
        acabamentoRecomendado: 'Nível 2 Intermediário: Costura Francesa (0,5 + 1,0 = 1,5 cm) nas laterais e entrepernas + Gancho em U a 1,0 cm com reforço duplo e zigue-zague/overloque conjunto + Cós dobrado em 1 passada + Barra dupla (0,5 + 1,5 cm).',
        alternativa: 'Se quiser encapar o gancho com viés Hong Kong e fazer cós embutido, gere um novo molde no nível avancado (margem de 1,5 cm no gancho).',
      },
      mao: {
        pontoPrincipal: 'Ponto atrás curto (2 mm) na Costura Francesa das pernas e no gancho em U com reforço duplo.',
        acabamentoRecomendado: 'Chuleado envolvente juntando as duas abas de 1,0 cm da curva do gancho e na borda interna do cós.',
        alternativa: 'Ponto invisível na barra dupla de 0,5 + 1,5 cm.',
      },
      recomendacao: 'Padrão Nível 2 Intermediário: entrega avesso limpo nas pernas com Costura Francesa sem precisar cortar viés a 45° nem pespontar cós na vala.',
    };
  }
  return {
    nivel: perfil.id,
    acabamentoInterno: perfil.aliasLegado,
    tecidoAlvo: entradas.tecido,
    maquina: {
      pontoPrincipal: 'Ponto reto de 2,2 a 2,5 mm com retrocesso de 3 pontos no início e no fim.',
      acabamentoRecomendado: 'Costura simples com margem de 1 cm e zigue-zague médio (largura 3,5 mm / comprimento 2 mm) ou overloque nas bordas cruas para não desfiar.',
      alternativa: 'Na prova inicial em tecido teste, você pode até pular o zigue-zague se quiser testar o caimento antes de dar o acabamento final.',
    },
    mao: {
      pontoPrincipal: 'Ponto atrás curto (2 a 3 mm) para todas as costuras que seguram a peça (laterais, entrepernas, gancho e cós).',
      acabamentoRecomendado: 'Ponto chuleado abraçando as bordas para o tecido plano não desfiar ao lavar.',
      alternativa: 'Duas carreiras paralelas de ponto atrás no fundo da curva do gancho para reforço ao sentar.',
    },
    recomendacao: 'Padrão Nível 1 Iniciante: margens uniformes de 1 cm em todas as costuras — fácil de alinhavar, provar e desmanchar se precisar ajustar alguma medida.',
  };
}

function construirBriefingPreditivo(m, medidas, perfilTecido, auditoria, separacaoMedidas, encaixeTecido) {
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  const compPct = perfilTecido.encolhimentoComprimentoPct ?? [3, 5];
  const largPct = perfilTecido.encolhimentoLarguraPct ?? [1.5, 3];
  const tecidoPreLavado = Boolean(m.preLavado);

  const perdaLateral = [r1(medidas.lateralProntaCm * compPct[0] / 100), r1(medidas.lateralProntaCm * compPct[1] / 100)];
  const perdaGancho = [r1(medidas.alturaNoPapelAteGanchoCm * compPct[0] / 100), r1(medidas.alturaNoPapelAteGanchoCm * compPct[1] / 100)];
  const perdaQuadril = [r1(medidas.quadrilMoldeCm * largPct[0] / 100), r1(medidas.quadrilMoldeCm * largPct[1] / 100)];

  const razaoFranz = r2(medidas.aberturaAntesDoElasticoCm / m.cinturaCm);
  const pctExtra = Math.round((razaoFranz - 1) * 100);
  const limiteTecido = perfilTecido.razaoFranzimentoIdealMax ?? 1.35;
  const elevacaoTraseira = r1(medidas.ganchoCostasComCosCm - medidas.ganchoFrenteComCosCm);
  const desvioMax = Math.round(Math.max(...auditoria.pares.map(p => p.desvioMm)) * 1000) / 1000;

  return {
    reconferenciaMedidas: {
      pngs: ['briefing/01-onde-medir-em-pe.png', 'briefing/02-onde-medir-gancho-sentada.png'],
      itens: [
        {
          campo: 'cinturaCm',
          nome: 'Cintura (na altura do cós)',
          valorCm: m.cinturaCm,
          ondeMedir: 'Meça com a fita nivelada em pé na altura exata onde o elástico do cós vai apoiar (passando por cima da barriga/cintura natural de uso, sem apertar).',
          cuidado: 'Se você usa o shorts um pouco abaixo do umbigo, meça exatamente nessa linha.',
        },
        {
          campo: 'quadrilCm',
          nome: 'Quadril (parte mais larga)',
          valorCm: m.quadrilCm,
          ondeMedir: 'Em pé com os pés juntos, passe a fita na horizontal contornando o ponto mais saliente do bumbum (confira de perfil no espelho!).',
          cuidado: 'Essa é a medida que trava se o shorts não passar sem zíper — nunca puxe a fita apertada.',
        },
        {
          campo: 'coxaCm',
          nome: 'Coxa (volta completa)',
          valorCm: m.coxaCm,
          ondeMedir: 'Em pé com o peso dividido nas duas pernas, envolva a parte mais cheia da coxa (cerca de 2 a 4 cm abaixo da virilha).',
          cuidado: 'Fita nivelada paralela ao chão, deixando espaço de um dedo folgado.',
        },
        {
          campo: 'alturaGanchoSentadaCm',
          nome: 'Altura do Gancho Sentada (reta vertical)',
          valorCm: m.alturaGanchoSentadaCm,
          ondeMedir: 'Sente-se reta numa cadeira DURA (sem almofada) e meça em linha RETA vertical na lateral do corpo, do topo do cós até encostar no assento.',
          cuidado: 'NUNCA passe a fita por baixo entre as pernas — a curva em U é calculada automaticamente pelo molde.',
        },
      ],
    },
    preLavagem: {
      tecidoPreLavado,
      obrigatorio: Boolean(perfilTecido.preLavarObrigatorio ?? true),
      gravidade: perfilTecido.gravidadeEncolhimento ?? 'MEDIA',
      instrucao: perfilTecido.instrucaoPreLavagem ?? perfilTecido.preEncolhimento,
      faixaEncolhimentoComprimentoPct: compPct,
      faixaEncolhimentoLarguraPct: largPct,
      impactoSemPreLavar: {
        perdaComprimentoLateralCm: perdaLateral,
        perdaAlturaGanchoCm: perdaGancho,
        perdaQuadrilCm: perdaQuadril,
      },
      statusPreditivo: tecidoPreLavado ? 'LIBERADO' : 'PRE_LAVAR_ANTES_DE_CORTAR',
      resumoPreditivo: tecidoPreLavado
        ? 'Tecido já pré-lavado: encolhimento residual previsto menor que 1% — corte liberado sobre as medidas reais do molde.'
        : `Se cortar ANTES de pré-lavar (${perfilTecido.nome}), o shorts deve encolher ${fmt(perdaLateral[0])} a ${fmt(perdaLateral[1])} cm no comprimento, ${fmt(perdaGancho[0])} a ${fmt(perdaGancho[1])} cm na altura do gancho e ${fmt(perdaQuadril[0])} a ${fmt(perdaQuadril[1])} cm no quadril na primeira lavagem.`,
    },
    preditivaMatematica: {
      desvioMaximoCosturasMm: desvioMax,
      costurasConformes: auditoria.pares.every(p => p.desvioMm <= auditoria.toleranciaMm),
      paresCosturas: auditoria.pares,
      truingGancho: auditoria.truingGancho,
      vestibilidadeQuadril: {
        aberturaTecidoCm: medidas.aberturaAntesDoElasticoCm,
        quadrilCorpoCm: m.quadrilCm,
        passagemSemZiperCm: medidas.folgaPassagemQuadrilCm,
        minimoRecomendadoCm: 5.0,
        conforme: medidas.folgaPassagemQuadrilCm >= 5.0,
        status: medidas.folgaPassagemQuadrilCm >= 5.0 ? 'OK' : 'AJUSTAR',
      },
      franzimentoCintura: {
        tecidoParaFranzirCm: medidas.tecidoParaFranzirNaCinturaCm,
        razao: razaoFranz,
        percentualExtra: pctExtra,
        limiteTecido,
        status: razaoFranz <= limiteTecido ? 'EQUILIBRADO' : 'VOLUMOSO',
      },
      reservaSentada: {
        ganchoFrenteComCosCm: medidas.ganchoFrenteComCosCm,
        ganchoCostasComCosCm: medidas.ganchoCostasComCosCm,
        elevacaoTraseiraCm: elevacaoTraseira,
        status: elevacaoTraseira >= 4.0 ? 'OK' : 'REVISAR',
      },
      antiSubidaCaminhada: {
        entrepernaCm: medidas.entrepernaCm,
        folgaCoxaCm: separacaoMedidas.folgasCm.folgaCoxaCm,
        status: (medidas.entrepernaCm >= 8 && separacaoMedidas.folgasCm.folgaCoxaCm >= 5) ? 'ESTAVEL' : 'RISCO_SUBIDA',
      },
      larguraUtilTecidoCm: encaixeTecido.larguraUtilCm,
      consumoMinimoCm: encaixeTecido.consumoMinimoComMargemCm,
    },
    regulagemMaquina: {
      modeloMaquina: MAQUINA_ATELIE.nome,
      tecidoNome: perfilTecido.nome,
      agulha: `${perfilTecido.agulha} · ${MAQUINA_ATELIE.sistemaAgulha}`,
      pontoMaquinaMm: perfilTecido.pontoMaquinaMm,
      linha: perfilTecido.linha,
      tensao: MAQUINA_ATELIE.tensaoPadrao,
      pressaoCalcador: MAQUINA_ATELIE.pressaoCalcadorPadrao,
      dicaCorte: perfilTecido.dicaCorte,
      dicaFerro: perfilTecido.dicaFerro,
      cuidadoPrincipal: perfilTecido.cuidadoPrincipal,
      reforcoGancho: 'Faça uma 2ª costura paralela a 2 mm dentro da margem apenas no fundo da curva em U do gancho (onde senta e agacha) — na HD6805C use Menu 1 · Tecla 1 (comp. 2,0 mm) + 2ª passada ou Tecla 3 (Ponto Reto Triplo).',
      pontosMenu1: MAQUINA_ATELIE.pontosMenu1,
      controlesChave: MAQUINA_ATELIE.controlesChave,
      macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    },
  };
}

function calcularEncaixeTecido(pecas, medidas, larguraUtilInformadaCm) {
  const larguraConfirmada = larguraUtilInformadaCm !== undefined;
  const larguraUtilCm = larguraUtilInformadaCm ?? 140;
  const larguraUtilMm = mm(larguraUtilCm);
  const caixas = pecas.map(p => {
    const b = caixa(p.corte);
    return { id: p.id, nome: p.nome, wMm: b.direita - b.x, hMm: b.baixo - b.y };
  });
  const [fBox, cBox] = caixas;
  const folgaCorteMm = 15;
  const duasPernasLarguraMm = 2 * fBox.wMm + 2 * cBox.wMm + 3 * folgaCorteMm;
  const umParLarguraMm = fBox.wMm + cBox.wMm + folgaCorteMm;
  const tiraLargMm = mm(medidas.larguraTiraCosCm);
  const tiraCompMm = mm(medidas.comprimentoTiraCosCm);

  let faixasAlturaMm;
  let disposicao;
  if (duasPernasLarguraMm <= larguraUtilMm) {
    faixasAlturaMm = Math.max(fBox.hMm, cBox.hMm) + folgaCorteMm;
    disposicao = 'Todas as 4 peças (2 Frentes + 2 Costas) lado a lado na mesma faixa de largura.';
  } else if (umParLarguraMm <= larguraUtilMm) {
    faixasAlturaMm = 2 * Math.max(fBox.hMm, cBox.hMm) + 2 * folgaCorteMm;
    disposicao = 'Duas faixas de altura: um par (Frente + Costas) por faixa.';
  } else {
    throw new Error('Largura útil de ' + larguraUtilCm + ' cm não comporta uma Frente e uma Costas lado a lado (' + cm(umParLarguraMm) + ' cm).');
  }
  const cosCabeNaLargura = tiraCompMm <= larguraUtilMm;
  const alturaCosMm = cosCabeNaLargura ? tiraLargMm + folgaCorteMm : 2 * (tiraLargMm + folgaCorteMm);
  const consumoLinearCm = Math.ceil((faixasAlturaMm + alturaCosMm + 30) / 10);
  return {
    larguraUtilCm,
    larguraConfirmada,
    observacaoLargura: larguraConfirmada
      ? 'Calculado sobre a largura útil confirmada entre ourelas.'
      : 'Largura útil ainda não confirmada; estimativa provisória sobre 140 cm úteis padrão.',
    disposicao,
    cosNaLargura: cosCabeNaLargura,
    consumoMinimoComMargemCm: consumoLinearCm,
  };
}

export function modelarShort(entradas) {
  const mBruto = medidasShort.parse(entradas);
  const nivelResolvido = mBruto.nivel ?? mBruto.acabamentoInterno ?? NIVEL_PADRAO;
  const perfil = obterPerfilNivel(nivelResolvido);
  const perfilTecido = identificarPerfilTecido(mBruto.tecido);
  const m = {
    ...mBruto,
    nivel: perfil.id,
    acabamentoInterno: perfil.aliasLegado,
  };

  if (m.voltaCosPijamaAbertoCm !== undefined && m.voltaCosPijamaEmRepousoCm !== undefined &&
      m.voltaCosPijamaAbertoCm < m.voltaCosPijamaEmRepousoCm) {
    throw new Error('A volta do cós aberto é menor que a volta em repouso. Confira em que estado mediu cada valor.');
  }

  const mCfg = margensPorPapeis(perfil.id, PAPEIS_BORDAS_SHORT);
  const cos = mm(m.larguraElasticoCm) + m.folgaCanalMm;
  const temReferenciaCompleta = m.lateralPijamaCm !== undefined &&
    m.entrepernaPijamaCm !== undefined &&
    m.ganchoFrentePijamaCm !== undefined &&
    m.ganchoCostasPijamaCm !== undefined;

  const lateralBaseCm = m.comprimentoLateralDesejadoCm ?? m.lateralPijamaCm ?? Math.round((m.alturaGanchoSentadaCm + 11) * 10) / 10;
  const profundidadeGanchoCorpoMm = mm(m.alturaGanchoSentadaCm + 1.5);
  const entrepernaBaseCm = m.entrepernaPijamaCm ?? Math.max(5, Math.round((lateralBaseCm - (m.alturaGanchoSentadaCm + 1.5)) * 10) / 10);
  const deltaMm = mm(m.acrescimoLateralCm);

  const lateralTotalMm = mm(lateralBaseCm) + deltaMm;
  const entrepernaTotalMm = mm(entrepernaBaseCm) + deltaMm;
  if (entrepernaTotalMm < 35) {
    throw new Error('A entreperna resultante ficou curta demais (' + cm(entrepernaTotalMm) + ' cm). Aumente o comprimento lateral ou reduza a redução.');
  }

  const corpoLateral = lateralTotalMm - cos;
  const larguraCorpo = mm(m.quadrilCm);
  const altura = ajustar(corpoLateral * 0.85, corpoLateral, corpoLateral,
    h => comprimento(lateral(larguraCorpo, h)),
    'A lateral precisa acomodar o cós e o corpo do short.');
  const lateralComum = lateral(larguraCorpo, altura);
  const coxa = mm(m.coxaCm + m.folgaCoxaCm);
  const afunilamento = coxa * 0.057;
  const queda = ajustar(10, altura - 45, entrepernaTotalMm,
    h => comprimento(entreperna(altura, h, afunilamento)),
    'A lateral e a entreperna informadas não deixam altura suficiente para a peça. Confira se a lateral inclui o cós.');
  const nivelGancho = altura - queda;
  const alturaQuadril = nivelGancho * 0.69;
  const alturaCoxa = nivelGancho + Math.min(50, queda * 0.65);
  const pontas = coxa + 2 * (xEmAltura(lateralComum, alturaCoxa) - xEmAltura(entreperna(altura, queda, afunilamento), alturaCoxa));
  const larguraQuadril = mm(m.quadrilCm + m.folgaQuadrilCm) / 2 + 2 * xEmAltura(lateralComum, alturaQuadril);
  const inclinacaoLateral = 0.005 * larguraCorpo / (0.17 * altura);
  const aberturaTotalMm = mm(Math.max(m.cinturaCm, m.quadrilCm) + m.folgaAberturaCm);

  const alvos = {
    abertura: aberturaTotalMm,
    lateral: lateralTotalMm,
    entreperna: entrepernaTotalMm,
    frente: m.ganchoFrentePijamaCm !== undefined ? mm(m.ganchoFrentePijamaCm) : null,
    costas: m.ganchoCostasPijamaCm !== undefined ? mm(m.ganchoCostasPijamaCm) : null,
  };

  const pecas = ['Frente', 'Costas'].map((lado, i) => {
    const frente = i === 0;
    const proporcao = (f, c) => (frente ? f : c);
    const ponta = pontas * proporcao(0.46, 0.54);
    const quadril = [larguraQuadril * proporcao(0.47, 0.53), alturaQuadril];
    if (ponta - quadril[0] < 8) {
      throw new Error(lado + ': a folga da coxa é pequena para a largura de quadril informada.');
    }
    const alvoRef = proporcao(alvos.frente, alvos.costas);
    const topoPadraoCorpo = frente ? 3 : -Math.min(32, Math.max(20, m.quadrilCm * 0.24));
    const bordas = bordasSuperiores({
      lado,
      abertura: alvos.abertura / 2 * proporcao(0.48, 0.52),
      quadril,
      ponta,
      nivelGancho,
      inclinacaoLateral,
      alvoGancho: alvoRef !== null ? alvoRef - cos : undefined,
      topoFixo: alvoRef === null ? topoPadraoCorpo : undefined,
    });
    return fazerPeca(lado, bordas, lateralComum, entreperna(altura, queda, afunilamento, ponta), ponta, mCfg, perfil);
  });

  const previstos = {
    ...alvos,
    frente: alvos.frente ?? (comprimento(pecas[0].bordas.gancho) + cos),
    costas: alvos.costas ?? (comprimento(pecas[1].bordas.gancho) + cos),
  };

  const auditoria = conferir(pecas, previstos, { cos });
  const alturaAoGancho = nivelGancho + cos;
  const compTiraVies = Math.ceil(cm(previstos.frente) + cm(previstos.costas) + 10);
  const viesHongKongGancho = perfil.requerViesCurva
    ? {
        larguraCorteCm: 2.5,
        quantidadeTiras: 2,
        comprimentoCadaTiraCm: compTiraVies,
        totalLinearCm: compTiraVies * 2,
        orientacao: '45° (viés verdadeiro fino em tecido leve — Claire Shaeffer PDF p. 400)',
      }
    : null;

  const larguraTiraCosMm = 2 * (cos + mCfg.cintura) + perfil.folgaEmbutidoCosMm;
  const aberturaAntesDoElasticoCm = cm(previstos.abertura);
  const elasticRatioPct = Math.max(55, Math.min(98, Math.round((m.cinturaCm / aberturaAntesDoElasticoCm) * 100)));

  const medidas = {
    nivel: perfil.id,
    nivelNumero: perfil.numero,
    nivelRotulo: perfil.rotuloCompleto,
    acabamentoInterno: perfil.aliasLegado,
    origemMedidas: temReferenciaCompleta ? 'referencia_peca' : 'corpo',
    margemLateralCm: mCfg.lateral / 10,
    margemEntrepernaCm: mCfg.interna / 10,
    margemGanchoCm: mCfg.gancho / 10,
    margemCinturaCm: mCfg.cintura / 10,
    barraCm: mCfg.barra / 10,
    folgaEmbutidoCosMm: perfil.folgaEmbutidoCosMm,
    viesHongKongGancho,
    lateralProntaCm: cm(previstos.lateral),
    lateralAbaixoDoCosCm: cm(corpoLateral),
    entrepernaCm: cm(previstos.entreperna),
    ganchoFrenteComCosCm: cm(previstos.frente),
    ganchoCostasComCosCm: cm(previstos.costas),
    alturaNoPapelAteGanchoCm: cm(alturaAoGancho),
    cosUtilCm: cos / 10,
    aberturaAntesDoElasticoCm,
    elasticRatioPct,
    larguraTiraCosCm: larguraTiraCosMm / 10,
    comprimentoTiraCosCm: cm(previstos.abertura + 2 * mCfg.cintura),
    tecidoParaFranzirNaCinturaCm: cm(previstos.abertura - mm(m.cinturaCm)),
    folgaPassagemQuadrilCm: cm(previstos.abertura - larguraCorpo),
    quadrilMoldeCm: cm(2 * (larguraQuadril - 2 * xEmAltura(lateralComum, alturaQuadril))),
    coxaMoldeCm: cm(coxa),
    alturaCoxaAbaixoDoGanchoCm: cm(alturaCoxa - nivelGancho),
    bocaPernaCm: cm(pecas.reduce((s, p) => s + comprimento(p.bordas.barra), 0)),
  };

  const separacaoMedidas = construirSeparacaoMedidas(m, medidas, corpoLateral, larguraCorpo, temReferenciaCompleta);
  const encaixeTecido = calcularEncaixeTecido(pecas, medidas, m.larguraUtilTecidoCm);
  const briefingPreditivo = construirBriefingPreditivo(
    m,
    medidas,
    perfilTecido,
    auditoria,
    separacaoMedidas,
    encaixeTecido,
  );

  return {
    statusMolde: m.demo ? AVISO_DEMO_SHORT : STATUS_CONFERIDO_SHORT,
    pecas,
    entradas: m,
    perfilNivel: perfil,
    perfilTecido,
    auditoria,
    medidas,
    separacaoMedidas,
    mapaCosturas: construirMapaCosturas(pecas, medidas, m, mCfg, perfil),
    ordemMontagem: construirOrdemMontagem(medidas, m, perfil),
    acabamentos: construirAcabamentos(m, perfil),
    encaixeTecido,
    briefingPreditivo,
    fontesTecnicas: FONTES_TECNICAS_SHORT,
    estimativas: {
      origemCalculo: temReferenciaCompleta ? 'Medidas do corpo + peça de referência' : 'Bloco calculado pelas medidas do corpo',
      profundidadeGanchoCorpoAlvoCm: cm(profundidadeGanchoCorpoMm),
      nivelQuadrilAbaixoDaEmendaCm: cm(alturaQuadril),
      diferencaAlturaGanchoSentadaCm: cm(alturaAoGancho - mm(m.alturaGanchoSentadaCm)),
      diferencaAberturaDoPijamaCm: m.voltaCosPijamaAbertoCm === undefined
        ? null : cm(previstos.abertura - mm(m.voltaCosPijamaAbertoCm)),
      comprimentoElastico: 'Ajustar no corpo e testar a passagem pelo quadril antes de cortar.',
    },
  };
}
