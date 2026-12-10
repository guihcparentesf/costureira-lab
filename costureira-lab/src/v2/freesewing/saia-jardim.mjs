import { Sarah, about } from '@freesewing/sarah';
import { z } from 'zod';
import { meio } from '../../geometria.mjs';
import { auditarSaiaJardim } from '../audit/saia-jardim-auditor.mjs';

const STATUS_ESTUDO = 'ESTUDO TÉCNICO — SEM ESCALA · NÃO CORTAR';
const TOLERANCIA_COORDENADA = 1e-6;
const MEDIDAS_FICTICIAS = {
  waist: 720,
  hips: 820,
  seat: 980,
  waistToHips: 110,
  waistToSeat: 205,
  waistToFloor: 1060,
};

export const estudoSaiaJardimSchema = z.object({
  medidas: z.object({
    waist: z.number().min(400).max(1800).describe('Contorno da cintura natural, em mm.'),
    hips: z.number().min(450).max(2000).describe('Contorno superior do quadril, em mm.'),
    seat: z.number().min(500).max(2200).describe('Contorno na altura de maior projeção do assento, em mm.'),
    waistToHips: z.number().min(40).max(220).describe('Distância vertical da cintura ao quadril superior, em mm.'),
    waistToSeat: z.number().min(100).max(380).describe('Distância vertical da cintura ao assento, em mm.'),
    waistToFloor: z.number().min(650).max(1450).describe('Distância vertical da cintura ao chão, em mm.'),
  }).strict().optional(),
  comprimentoMm: z.number().min(350).max(1000).optional(),
  aberturaBarraMm: z.number().min(15).max(60).optional()
    .describe('Abertura horizontal acrescentada a cada meia peça, junto à lateral, em mm.'),
  folgaCinturaMm: z.number().min(0).max(40).optional()
    .describe('Folga nominal solicitada à cintura do bloco, em toda a circunferência, em mm.'),
}).strict();

function pontosEmMm(coordenada, referencia, frente) {
  const dx = (coordenada?.x - referencia.x) * (frente ? -1 : 1);
  const dy = coordenada?.y - referencia.y;
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) throw new Error('Sarah retornou um ponto inválido.');
  return [Math.abs(dx) < TOLERANCIA_COORDENADA ? 0 : dx, Math.abs(dy) < TOLERANCIA_COORDENADA ? 0 : dy];
}

function trechoReto(a, b) {
  return [a, meio(a, b, 1 / 3), meio(a, b, 2 / 3), b];
}

function curvasDoBloco(caminho, normalizar) {
  if (!Array.isArray(caminho?.ops)) throw new Error('Sarah não retornou o contorno esperado.');
  let inicio;
  const curvas = [];
  for (const { type, to, cp1, cp2 } of caminho.ops) {
    if (type === 'curve') curvas.push([inicio, normalizar(cp1), normalizar(cp2), normalizar(to)]);
    if (to) inicio = normalizar(to);
  }
  return curvas;
}

function obterMeiaPeca(part, frente) {
  if (!part?.points || !part.paths) throw new Error('Sarah não retornou as duas meias peças.');
  const { points, paths } = part;
  const centroTopo = frente ? points.cfTop : points.cbTop;
  const normalizar = ponto => pontosEmMm(ponto, centroTopo, frente);
  const nomesPences = frente ? ['frontDart'] : ['backInsideDart', 'backOutsideDart'];
  const pences = nomesPences.map(nome => ['Left', 'Bottom', 'Right'].map(ponto => normalizar(points[nome + ponto])));
  const topo = curvasDoBloco(frente ? paths.frontTop : paths.backTop, normalizar);
  const lateral = curvasDoBloco(frente ? paths.sideFront : paths.sideBack, normalizar);
  const cintura = frente ? topo : topo.reverse().map(curva => [...curva].reverse());
  const ladoSuperior = frente ? lateral : lateral.reverse().map(curva => [...curva].reverse());
  if (cintura.length !== pences.length + 1 || ladoSuperior.length !== 2) {
    throw new Error('Sarah retornou uma divisão de cintura ou lateral inesperada para esta construção.');
  }

  const centro = [[0, 0], normalizar(frente ? points.cfBottom : points.cbBottom)];
  const assentoLateral = normalizar(points.sideSeat);
  const fimLateral = normalizar(points.sideBottom);
  const fioX = assentoLateral[0] * 0.45;
  const fio = [[fioX, assentoLateral[1] + 20], [fioX, centro[1][1] - 45]];
  return {
    centro, cintura, ladoSuperior, pences, fio,
    ladoInferior: trechoReto(assentoLateral, fimLateral),
    barra: trechoReto(centro[1], fimLateral),
  };
}

function abrirLateral(peca, aberturaMm, alturaInclinarMm) {
  const [, , controleAssento, assento] = peca.ladoSuperior.at(-1);
  const [, , , barraOriginal] = peca.ladoInferior;
  const centroBarra = peca.centro[1];
  const novaBarra = [barraOriginal[0] + aberturaMm, centroBarra[1] - alturaInclinarMm];
  const distanciaVertical = novaBarra[1] - assento[1];
  const inclinacaoDeOrigem = (assento[0] - controleAssento[0]) / (assento[1] - controleAssento[1]);
  if (!Number.isFinite(inclinacaoDeOrigem) || inclinacaoDeOrigem < 0) {
    throw new Error('A tangente do Sarah no assento não permite a abertura simples desta construção.');
  }
  // Mantém a tangente no assento sem deixar o controle ultrapassar a abertura.
  const extensaoControle = inclinacaoDeOrigem > 0
    ? Math.min(distanciaVertical / 3, aberturaMm / (2 * inclinacaoDeOrigem))
    : distanciaVertical / 3;
  const ladoInferior = [
    assento,
    [assento[0] + extensaoControle * inclinacaoDeOrigem, assento[1] + extensaoControle],
    meio(novaBarra, assento, 1 / 3),
    novaBarra,
  ];
  const inclinacaoNaBarra = aberturaMm / distanciaVertical;
  const larguraBarra = novaBarra[0] - centroBarra[0];
  const controleBarra = Math.min(larguraBarra / 4, alturaInclinarMm / (1.25 * inclinacaoNaBarra));
  const barra = [
    centroBarra,
    [centroBarra[0] + larguraBarra / 3, centroBarra[1]],
    [novaBarra[0] - controleBarra, novaBarra[1] + controleBarra * inclinacaoNaBarra],
    novaBarra,
  ];
  return { ...peca, ladoInferior, barra };
}

const pontoSvg = coordenada => coordenada.map(n => n.toFixed(3)).join(',');
const curvaSvg = curva => 'C' + curva.slice(1).map(pontoSvg).join(' ');
const contornoSvg = ({ cintura, ladoSuperior, ladoInferior, barra }) =>
  cintura.map((curva, i) => (i ? 'L' : 'M') + pontoSvg(curva[0]) + curvaSvg(curva)).join('')
    + [...ladoSuperior, ladoInferior, [...barra].reverse()].map(curvaSvg).join('') + 'Z';

function desenharComparacao(base, estudo) {
  const nomes = ['frente', 'costas'];
  const todasCinturas = nomes.flatMap(nome => estudo[nome].cintura.flat().map(ponto => ponto[1]));
  const topo = Math.min(...todasCinturas);
  const altura = Math.max(...nomes.map(nome => estudo[nome].centro[1][1])) - topo;
  const largura = Math.max(...nomes.map(nome => estudo[nome].barra[3][0]));
  const escala = Math.min(330 / altura, 145 / largura);
  const yAssento = 95 + (estudo.frente.ladoInferior[0][1] - topo) * escala;
  const formas = nomes.map((nome, indice) => {
    const peca = estudo[nome];
    const titulo = nome === 'frente' ? 'Frente' : 'Costas';
    const x = 75 + indice * 210;
    const avisoFio = nome === 'frente' ? 'Centro da frente' : 'Centro das costas';
    const [fioInicio, fioFim] = peca.fio;
    return `<text x="${x + 60}" y="73" text-anchor="middle" font-size="23" font-weight="700">${titulo}</text>
      <g transform="translate(${x} ${95 - topo * escala}) scale(${escala})">
        <path d="${contornoSvg(peca)}" fill="#deebe2" stroke="#1b583e" stroke-width="2" vector-effect="non-scaling-stroke"/>
        <path d="${contornoSvg(base[nome])}" fill="none" stroke="#7c482f" stroke-width="1.5" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/>
        ${peca.pences.map(pence => `<polyline points="${pence.map(pontoSvg).join(' ')}" fill="none" stroke="#14392c" stroke-width="1.4" vector-effect="non-scaling-stroke"/>`).join('')}
        <path d="M${pontoSvg(peca.ladoInferior[0])}H0" fill="none" stroke="#4e6459" stroke-width="1" stroke-dasharray="2 3" vector-effect="non-scaling-stroke"/>
        <path d="M${pontoSvg(fioInicio)}L${pontoSvg(fioFim)} m-7 -12 7 12 7 -12 M${pontoSvg(fioInicio)} m-7 12 7 -12 7 12"
          fill="none" stroke="#14392c" stroke-width="1.4" vector-effect="non-scaling-stroke"/>
      </g>
      <text x="${x}" y="450" font-size="16">${avisoFio}</text>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 515" role="img" aria-label="Frente e costas do estudo da Saia Jardim. A linha tracejada mostra o bloco Sarah. A linha contínua mostra a abertura do evasê abaixo do assento. Estudo sem escala, não cortar.">
    <rect width="500" height="515" rx="14" fill="#faf7ee"/>
    <g font-family="system-ui, sans-serif" fill="#18362b">
      <text x="250" y="34" text-anchor="middle" font-size="18" font-weight="750" fill="#773816">SEM ESCALA · NÃO CORTAR</text>
      ${formas}
      <text x="66" y="${yAssento + 5}" text-anchor="end" font-size="14">Assento</text>
      <path d="M72 479h29" stroke="#7c482f" stroke-width="2" stroke-dasharray="4 4"/>
      <text x="110" y="485" font-size="17">Bloco Sarah</text>
      <path d="M275 479h29" stroke="#1b583e" stroke-width="2"/>
      <text x="313" y="485" font-size="17">Estudo evasê</text>
    </g>
  </svg>`;
}

const PENDENCIAS = [
  { id: 'G0', falta: 'Concluir o confronto com uma segunda construção equivalente e documentar a faixa de aplicação.' },
  { id: 'G1', falta: 'Validar briefing, tecido, medidas do corpo e abertura do fecho.' },
  { id: 'G2', falta: 'Adicionar e auditar o contorno final em escala, as folgas de montagem e as chaves de piques.' },
  { id: 'G3', falta: 'Checar mobilidade, posicionamento das pences e equilíbrio entre frente e costas.' },
  { id: 'G4', falta: 'Traçar cós e fecho. Definir margem, reserva lateral e momento de aparar por região.' },
  { id: 'G5', falta: 'Demonstrar as operações a partir da geometria final e validar o guia com uma iniciante.' },
  { id: 'G6', falta: 'Elegibilidade para protótipo após os portões G0–G5.' },
  { id: 'G7', falta: 'Prova física de caimento e movimento com a peça costurada.' },
];

export function gerarEstudoSaiaJardim(input = {}) {
  const { medidas = MEDIDAS_FICTICIAS, comprimentoMm = 710, aberturaBarraMm = 35, folgaCinturaMm = 20 } =
    estudoSaiaJardimSchema.parse(input);
  if (medidas.seat < medidas.waist + 40 || medidas.seat < medidas.hips || medidas.waistToHips >= medidas.waistToSeat) {
    throw new Error('Este estudo exige contorno do assento igual ou maior que o quadril superior e ao menos 40 mm maior que a cintura, com o assento abaixo do quadril superior.');
  }
  if (comprimentoMm > medidas.waistToFloor || comprimentoMm < medidas.waistToFloor / 4
    || comprimentoMm - medidas.waistToSeat < 120) {
    throw new Error('Escolha um comprimento dentro da faixa do Sarah, pelo menos 120 mm abaixo do assento e até o chão.');
  }

  const draft = new Sarah({
    measurements: medidas, complete: true, expand: false, sa: 0,
    options: { length: comprimentoMm / medidas.waistToFloor, extraWaistEase: folgaCinturaMm / medidas.waist,
      centerBackSeam: true, waistDrop: 0 },
  }).draft();
  const logs = draft.getLogs();
  if (logs.pattern.error.length || logs.sets[0]?.error.length) throw new Error('O bloco Sarah acusou erro ao traçar.');
  const pecas = draft.parts[0];
  const base = {
    frente: obterMeiaPeca(pecas?.['sarah.front'], true),
    costas: obterMeiaPeca(pecas?.['sarah.back'], false),
  };

  // Elevação comum para preservar o equilíbrio das laterais e misturar a barra com tangência.
  const alturaAbaixoAssento = comprimentoMm - medidas.waistToSeat;
  const maiorLargura = Math.max(base.frente.barra[3][0], base.costas.barra[3][0]) + aberturaBarraMm;
  const alturaInclinarMm = Math.min(alturaAbaixoAssento / 6, maiorLargura * aberturaBarraMm / (3 * alturaAbaixoAssento));
  const estudo = {
    frente: abrirLateral(base.frente, aberturaBarraMm, alturaInclinarMm),
    costas: abrirLateral(base.costas, aberturaBarraMm, alturaInclinarMm),
  };
  const auditoria = auditarSaiaJardim(base, estudo);

  return {
    status: STATUS_ESTUDO, podeCortar: false,
    origem: { pacote: about.pkg, versao: about.version, autor: about.design, referencia: 'https://freesewing.eu/designs/sarah/' },
    construcao: 'Evasê leve com abertura nas laterais e pences do bloco Sarah.',
    dadosFicticios: input.medidas === undefined,
    comprimentoMm, aberturaBarraMm, folgaCinturaMm,
    auditoria,
    portoes: PENDENCIAS.map(({ id, falta }) => ({ id, status: 'PENDENTE', falta })),
    svg: desenharComparacao(base, estudo),
  };
}
