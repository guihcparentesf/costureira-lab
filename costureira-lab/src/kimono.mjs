import { z } from 'zod';
import { bezierCubica as curva, caixa, comprimento, contorno, deslocar, distancia, meio, validarPoligono } from './geometria.mjs';
import { margensPorPapeis, NIVEIS, NIVEL_PADRAO, normalizarNivel, obterPerfilNivel } from './niveis.mjs';
import { identificarPerfilTecido } from './tecidos.mjs';
import { auditarKimonoIndependente } from './v2/audit/independent-auditor.mjs';
import { construirGrafoOperacoesKimono } from './v2/construction/kimono-operations.mjs';
import { EXPERIENCIAS, EXPERIENCIA_PADRAO, FmeaEntrySchema, resolverPerfilExperiencia } from './v2/domain/contracts.mjs';
import { avaliarPortoesPecaGenerico } from './v2/garments/base-adapter.mjs';
import { CATALOGO_FONTES_V2 } from './v2/methods/catalog.mjs';
import { gerarBenchmarkFreeSewingKimono } from './v2/methods/freesewing-benchmarks.mjs';
import { auditarInicianteVirtual } from './v2/pedagogy/virtual-beginner.mjs';
import { construirPlanoValidacaoProgressiva, RISCOS_TECIDO } from './v2/pedagogy/validacao-progressiva.mjs';
import { calcularGuiaAgulhaPorRegiao, construirPoliticasReservaKimono } from './v2/tolerance/reserve-engine.mjs';

const entre = (min, max) => z.number().finite().min(min).max(max);
const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());
const experienciaOpcionalSchema = z.enum(EXPERIENCIAS).optional();

export const AVISO_DEMO_KIMONO = 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR';
export const STATUS_CONFERIDO_KIMONO = 'PROTÓTIPO PARA PROVA FÍSICA (G6) · AGUARDANDO PROVA NO CORPO (G7)';
export const ESTILOS_KIMONO = ['cardiga_aberto', 'robe_transpassado'];

export const medidasKimono = z.object({
  bustoCm: entre(65, 165).describe('Volta completa do busto medida em pé com fita horizontal.'),
  quadrilCm: entre(70, 175).describe('Volta completa na parte mais saliente do quadril.'),
  cinturaCm: entre(50, 160).optional().describe('Cintura anatômica (estimada se ausente).'),
  pescocoCm: entre(28, 52).optional().describe('Base do pescoço (estimada se ausente).'),
  ombroCm: entre(9, 18).optional().describe('Medida anatômica do ombro (estimada se ausente).'),
  bracoCm: entre(20, 56).optional().describe('Circunferência do bíceps (estimada se ausente).'),
  estilo: z.enum(ESTILOS_KIMONO).default('cardiga_aberto')
    .describe('cardiga_aberto (terceira peça moderna aberta) ou robe_transpassado (com transpasse frontal).'),
  comprimentoCm: entre(50, 125).default(78)
    .describe('Comprimento pronto do ponto alto do ombro até a barra.'),
  comprimentoMangaDoOmbroCm: entre(22, 68).default(44)
    .describe('Comprimento da manga a partir da costura caída do ombro (drop-shoulder).'),
  aberturaPunhoCm: entre(28, 60).default(38)
    .describe('Circunferência total da boca da manga pronta.'),
  larguraFaixaFrontalCm: entre(2.5, 8.0).default(4.5)
    .describe('Largura acabada da faixa frontal contínua após dobrada ao meio.'),
  folgaCorpoCm: entre(14, 42).default(26)
    .describe('Folga total de vestibilidade sobre o maior contorno entre busto e quadril.'),
  fendaLateralCm: entre(0, 30).default(0)
    .describe('Abertura opcional na barra das laterais.'),
  incluirFaixaCintura: z.boolean().default(false)
    .describe('Incluir tira longa de amarrar na cintura.'),
  incluirBolsos: z.boolean().default(false)
    .describe('Incluir par de bolsos chapados frontais.'),
  tecido: z.string().trim().min(1).max(200).default('viscose fluida (tecido plano)'),
  larguraUtilTecidoCm: entre(70, 180).default(140)
    .describe('Largura útil entre ourelas após pré-lavagem.'),
  preLavado: z.boolean().default(false),
  riscoTecido: z.enum(RISCOS_TECIDO).default('medio'),
  nivel: nivelOpcionalSchema,
  acabamentoInterno: nivelOpcionalSchema,
  experiencia: experienciaOpcionalSchema,
  incluirReservasEstruturais: z.boolean().default(false)
    .describe('Quando true, adiciona reservas estruturais de prova (+1 cm lateral/sob-manga, +0,5 cm ombro, +1,5 cm barra) com degrau na axila.'),
  provaFisicaRegistro: z.unknown().optional().transform(() => undefined)
    .describe('Campo legado. Registre a prova física com a ferramenta registrar_prova_kimono.'),
  demo: z.boolean().default(false),
}).strict();

const arred = v => Math.round(v * 10) / 10;
const mm = cm => cm * 10;
const clamp = (min, max, val) => Math.max(min, Math.min(max, val));

function intersecaoRetas(p1, v1, p2, v2) {
  const den = v1[0] * v2[1] - v1[1] * v2[0];
  if (Math.abs(den) < 1e-6) return p2;
  const dx = p2[0] - p1[0];
  const dy = p2[1] - p1[1];
  const t = (dx * v2[1] - dy * v2[0]) / den;
  return [p1[0] + v1[0] * t, p1[1] + v1[1] * t];
}

function deslocarSegmentosCurva(pts, margem, sentido = 1) {
  const res = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const n = deslocar(a, b, margem, sentido);
    res.push([[a[0] + n[0], a[1] + n[1]], [b[0] - a[0], b[1] - a[1]]]);
  }
  const out = [res[0][0]];
  for (let i = 1; i < res.length; i++) {
    out.push(intersecaoRetas(res[i - 1][0], res[i - 1][1], res[i][0], res[i][1]));
  }
  const ult = res.at(-1);
  out.push([ult[0][0] + ult[1][0], ult[0][1] + ult[1][1]]);
  return { pontos: out, retas: res };
}

/**
 * Construtor exato de offsets (margemTecnica / corte) para Costas (C) e Frente (F),
 * preservando transição limpa em degrau de 90° na axila quando mLateral > mCava.
 */
function construirContornoCorpoKimono({
  ehCostas,
  decoteOuFrentePts,
  ombroIni,
  ombroFim,
  xLateral,
  yAxila,
  yBarra,
  xBordaInterna,
  mDecoteFrente,
  mOmbro,
  mCava,
  mLateral,
  mBarra,
  id,
}) {
  // Orientação anti-horária (sentido = +1) ou horária? Vamos padronizar:
  // Percorrendo do centro/esquerda -> direita (decote -> ombro -> desce cava/lateral -> volta esquerda na barra)
  // Para [x+, y+]: centro->direita->baixo->esquerda->cima tem área positiva (+X*+Y), logo deslocar(a,b,m,+1) aponta PARA FORA!
  // Conferindo: deslocar([0,0],[10,0],m,+1) = [0, -m] (acima do decote, para fora!).
  // deslocar([10,0],[10,20],m,+1) = [+m, 0] (para direita da cava/lateral, para fora!).
  // deslocar([10,20],[0,20],m,+1) = [0, +m] (abaixo da barra, para fora!).
  const sent = 1;
  const { pontos: curPts, retas: curRetas } = deslocarSegmentosCurva(decoteOuFrentePts, mDecoteFrente, sent);
  const vOmbro = [ombroFim[0] - ombroIni[0], ombroFim[1] - ombroIni[1]];
  const nOmbro = deslocar(ombroIni, ombroFim, mOmbro, sent);
  const pOmbroOff = [ombroIni[0] + nOmbro[0], ombroIni[1] + nOmbro[1]];

  const ultCur = curRetas.at(-1);
  const hpsOff = intersecaoRetas(ultCur[0], ultCur[1], pOmbroOff, vOmbro);
  const xCavaOff = xLateral + mCava;
  const cavaTopoOff = intersecaoRetas(pOmbroOff, vOmbro, [xCavaOff, yAxila], [0, 1]);

  const barraOffY = yBarra + mBarra;
  const primeiroCur = curRetas[0];

  const contornoPts = [];
  if (ehCostas) {
    // Centro costas fica na dobra (x = 0 fixo, sem margem no centro costas!)
    const cbTopoOff = intersecaoRetas([0, 0], [0, 1], primeiroCur[0], primeiroCur[1]);
    contornoPts.push([0, cbTopoOff[1]]);
    for (let i = 1; i < curPts.length - 1; i++) contornoPts.push(curPts[i]);
    contornoPts.push(hpsOff, cavaTopoOff);
  } else {
    // Na Frente, a borda frontal inferior recebe margem mDecoteFrente para a esquerda (x = xBordaInterna - mDecoteFrente)
    const inicioFrenteOff = intersecaoRetas(
      [xBordaInterna - mDecoteFrente, yBarra],
      [0, -1],
      primeiroCur[0],
      primeiroCur[1],
    );
    contornoPts.push(inicioFrenteOff);
    for (let i = 1; i < curPts.length - 1; i++) contornoPts.push(curPts[i]);
    contornoPts.push(hpsOff, cavaTopoOff);
  }

  if (mLateral > mCava + 0.05) {
    // Degrau nítido em esquadro de 90° na axila: indica exatamente onde termina cava 1,0 cm e começa reserva lateral
    contornoPts.push([xCavaOff, yAxila], [xLateral + mLateral, yAxila]);
  }
  contornoPts.push([xLateral + mLateral, barraOffY]);
  contornoPts.push([ehCostas ? 0 : (xBordaInterna - mDecoteFrente), barraOffY]);

  validarPoligono(contornoPts, id);
  return contornoPts;
}

function construirCabeçaMangaDropExact(alturaCavaDropMm, yCrown = 28) {
  const halfPts = halfX => {
    const inicio = [-halfX, yCrown];
    const topo = [0, 0];
    const cp1 = [-halfX * 0.62, yCrown * 0.92];
    const cp2 = [-halfX * 0.34, 0];
    return [inicio, ...curva(inicio, cp1, cp2, topo)];
  };

  let lo = Math.max(80, alturaCavaDropMm * 0.65);
  let hi = alturaCavaDropMm + 30;
  for (let i = 0; i < 38; i++) {
    const mid = (lo + hi) / 2;
    const len = comprimento(halfPts(mid));
    if (len < alturaCavaDropMm) lo = mid;
    else hi = mid;
  }
  const halfX = Math.round(((lo + hi) / 2) * 100) / 100;
  const cabecaFrente = halfPts(halfX);
  const cabecaCostas = cabecaFrente.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  // cabecaCostas deve ir do topo [0, 0] até [+halfX, yCrown]
  const topoParaDireita = [[0, 0], ...cabecaCostas.slice(1)];
  return {
    halfX,
    yCrown,
    cabecaFrente,
    cabecaCostas: topoParaDireita,
  };
}

function fita(tipo, pontos, id, rotulo) {
  return { id, tipo, pontos, ...(rotulo ? { rotulo } : {}) };
}

function resolverFmeaKimono(medidas, politicasReserva) {
  const entradas = [
    {
      failureId: 'FMEA-KIM-001',
      category: 'kimono',
      operationId: 'op-1-corte-com-reservas-kimono',
      failureMode: 'Impressão A4 fora da escala real 1:1',
      causeHypotheses: ['Ajustar à página ativado ao imprimir molde A4'],
      effect: 'Peça corta apertada nos ombros/mangas ou longa/curta fora da medida',
      severity: 'CRITICA',
      occurrenceEstimate: 'MODERADA_SEM_CONTROLE',
      detectability: 'ALTA',
      evidenceIds: ['regua-5cm-pagina-1'],
      prevention: 'Página 1 exige impressão prévia isolada e medição do quadrado 5×5 cm',
      detection: 'Desvio > 1 mm no quadrado de calibração',
      recovery: 'Reimprimir em 100% / Tamanho Real antes de cortar tecido',
      irreversible: false,
      gate: 'G2_GEOMETRIA_CONFERIDA',
      owner: 'pedagogy/pdf-kimono',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-KIM-002',
      category: 'kimono',
      operationId: 'op-3-acoplar-manga-plana-prova',
      failureMode: 'Ponta da cava drop e reserva lateral confundidas na máquina (costurar tudo a 1 cm ou tudo a 2 cm)',
      causeHypotheses: ['Uso de fita guia única na chapa sem ler o degrau da axila'],
      effect: 'Cava fica larga ou axila cria prega/degrau',
      severity: 'ALTA',
      occurrenceEstimate: 'MODERADA_NO_INICIANTE',
      detectability: 'ALTA',
      evidenceIds: ['diagrama-3-linhas', 'degrau-axila'],
      prevention: 'Tabela de distância real na chapa (Cava 1,0 cm vs. Lateral/Sob-manga 2,0 cm) + risco nominal a giz',
      detection: 'Conferência visual da linha nominal + degrau de 90° na axila antes de alinhavar',
      recovery: 'Puxar fio da bobina do ponto longo 4,0 mm e alinhar pela linha nominal riscada',
      irreversible: false,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'pedagogy/diagramas-pdf',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-KIM-003',
      category: 'kimono',
      operationId: 'op-4-lateral-continua-e-alinhavo-faixa',
      failureMode: 'Estiramento da viscose no decote dianteiro / Faixa frontal mais curta que a peça na barra',
      causeHypotheses: ['Esticar curva do decote ao alfinetar faixa', 'Erro acumulado em emendas sem reserva'],
      effect: 'Decote ondulado ou pontas frontais da faixa não alcançam a barra',
      severity: 'CRITICA',
      occurrenceEstimate: 'ALTA_SEM_RESERVA',
      detectability: 'ALTA',
      evidenceIds: ['orcamento-tolerancia-faixa', 'piques-cb-ombro-quebra'],
      prevention: `Reserva automática de +${(politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 10).toFixed(1)} cm totais na faixa + piques CB/ombro/quebra`,
      detection: 'Medir faixa diretamente contra a borda do kimono com barra já pronta antes de aparar pontas',
      recovery: 'Aproveitar as pontas extras antes de fechar/aparar definitivamente',
      irreversible: false,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'tolerance/reserve-engine',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-KIM-004',
      category: 'kimono',
      operationId: 'op-4-lateral-continua-e-alinhavo-faixa',
      failureMode: 'Cruz da axila desalinhada formando degrau ao fechar sob-manga e lateral',
      causeHypotheses: ['Camadas de viscose escorregando sob o calcador padrão sem alinhavo prévio'],
      effect: 'Degrau desconfortável visível sob o braço',
      severity: 'MEDIA',
      occurrenceEstimate: 'MODERADA_EM_VISCOSE',
      detectability: 'ALTA',
      evidenceIds: ['guia-alinhavo-mao'],
      prevention: 'Orientação explícita de alinhavo à mão (5 mm) nos 6 cm centrados na cruz da axila',
      detection: 'Abrir a manga após o ponto 4,0 mm e verificar encontro exato em X',
      recovery: 'Desmanchar apenas 8 cm do trecho central do ponto longo e realinhar os piques',
      irreversible: false,
      gate: 'G5_DIDATICA_REVISADA',
      owner: 'construction/kimono-operations',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-KIM-005',
      category: 'kimono',
      operationId: 'op-1-corte-com-reservas-kimono',
      failureMode: 'Encolhimento pós-lavagem em viscose/linho após costura definitiva',
      causeHypotheses: ['Pular etapa obrigatória de pré-lavagem do tecido plano'],
      effect: 'Comprimento e manga encolhem 5% a 8% (até 5–6 cm no kimono inteiro)',
      severity: 'CRITICA',
      occurrenceEstimate: 'ALTA_SE_NAO_PRE_LAVADO',
      detectability: 'ALTA',
      evidenceIds: ['shaeffer-2008-fabric-guide', 'alerta-pre-lavagem'],
      prevention: 'Checklist pré-corte e aviso explícito de pré-lavagem antes do riscado no tecido',
      detection: 'Gate/aviso preLavado no relatório de verdade e briefing',
      recovery: 'Se o corte ainda tiver reserva na barra (+3,5 cm), parte do comprimento ainda é recuperável antes do acabamento',
      irreversible: true,
      gate: 'G6_PROVA_FISICA_PENDENTE',
      owner: 'tecidos/perfil',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-KIM-006',
      category: 'kimono',
      operationId: 'op-5-checkpoint-prova-kimono-g7',
      failureMode: 'Execução de costura francesa ou aparo de reservas antes de aprovar caimento no corpo (G7)',
      causeHypotheses: ['Seguir tutorial sem checkpoint explícito de prova reversível'],
      effect: 'Perda irreversível de margem caso o ombro ou busto/quadril precisem de ajuste',
      severity: 'CRITICA',
      occurrenceEstimate: 'BAIXA_COM_CHECKPOINT',
      detectability: 'ALTA',
      evidenceIds: ['operation-graph-3-estagios', 'gate-g7'],
      prevention: 'Grafo em 3 estágios trava op-6 e op-7 atrás de op-5-checkpoint-prova-kimono-g7',
      detection: 'auditarInicianteVirtual bloqueia se operação irreversível anteceder G7',
      recovery: 'Guardar a sobra onde a união for ajustável e conferir em pé erguendo os braços',
      irreversible: true,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'pedagogy/virtual-beginner',
      verificationTest: 'tests/kimono.test.mjs',
      status: 'MITIGADO',
    },
  ];
  return entradas.map(e => FmeaEntrySchema.parse(e));
}

function planejarCorteKimono({ pecas, larguraUtilCm, politicasReserva, experiencia }) {
  const larguraUtilMm = mm(larguraUtilCm);
  const costas = pecas.find(p => p.id === 'costas');
  const frente = pecas.find(p => p.id === 'frente');
  const manga = pecas.find(p => p.id === 'manga');
  const faixa = pecas.find(p => p.id === 'faixa');

  const boxC = caixa(costas.corte);
  const boxF = caixa(frente.corte);
  const boxM = caixa(manga.corte);
  const boxFx = caixa(faixa.corte);

  const wCostasDobrada = Math.round(boxC.direita - boxC.x);
  const wCostasAberta = Math.round(wCostasDobrada * 2);
  const hCostas = Math.round(boxC.baixo - boxC.y);

  const wFrente = Math.round(boxF.direita - boxF.x);
  const hFrente = Math.round(boxF.baixo - boxF.y);

  const wManga = Math.round(boxM.direita - boxM.x);
  const hManga = Math.round(boxM.baixo - boxM.y);

  const wFaixa = Math.round(boxFx.direita - boxFx.x);
  const hFaixa = Math.round(boxFx.baixo - boxFx.y);

  const gap = 15;
  const posicionadas = [];
  const avisos = [];
  let tecidoEstreito = false;

  // 1. Costas inteira aberta (costura central na dobra do pano inteiro aberto em largura Útil, ou dobrado se couber)
  if (wCostasAberta + 2 * gap > larguraUtilMm) {
    tecidoEstreito = true;
    avisos.push(
      `Largura útil de ${larguraUtilCm} cm é estreita para cortar Costas inteira aberta de uma vez (${(wCostasAberta / 10).toFixed(1)} cm c/ reservas). ` +
      'NUNCA remova as reservas de iniciante por causa disso: dobre apenas para cortar Costas c/ emenda central nas costas (+1 cm) ou corte em pano de 140–150 cm.',
    );
  }

  let cursorY = 20;
  // Faixa 1: Costas aberta centralizada ou lado a lado se sobrar largura
  const cabemCostasAbertas = wCostasAberta + 2 * gap <= larguraUtilMm;
  posizadasFallback: {
    const xC = gap;
    posicionadas.push({
      rotulo: cabemCostasAbertas ? '01 · COSTAS ×1 (aberta no fio)' : '01 · COSTAS ×1 (emenda centro costas se < largura)',
      cor: '#dcebe6',
      x: xC,
      y: cursorY,
      w: cabemCostasAbertas ? wCostasAberta : wCostasDobrada,
      h: hCostas,
    });
    const sobraDirC = larguraUtilMm - (xC + (cabemCostasAbertas ? wCostasAberta : wCostasDobrada) + gap);
    if (sobraDirC >= 2 * wFaixa + gap) {
      posicionadas.push({
        rotulo: '04 · FAIXA ×2 (metades c/ +reserva)',
        cor: '#f3e7d6',
        x: xC + (cabemCostasAbertas ? wCostasAberta : wCostasDobrada) + gap,
        y: cursorY,
        w: wFaixa,
        h: hFaixa,
      });
      posicionadas.push({
        rotulo: '04 · FAIXA (2ª)',
        cor: '#f3e7d6',
        x: xC + (cabemCostasAbertas ? wCostasAberta : wCostasDobrada) + 2 * gap + wFaixa,
        y: cursorY,
        w: wFaixa,
        h: hFaixa,
      });
      cursorY += Math.max(hCostas, hFaixa) + 25;
    } else {
      cursorY += hCostas + 25;
    }
    break posizadasFallback;
  }

  // Faixa 2: 2 Frentes lado a lado (se couberem) + Faixas se ainda não colocadas
  const cabem2Frentes = 2 * wFrente + 3 * gap <= larguraUtilMm;
  if (cabem2Frentes) {
    posicionadas.push({ rotulo: '02 · FRENTE E (c/ reserva)', cor: '#e5f0ed', x: gap, y: cursorY, w: wFrente, h: hFrente });
    posicionadas.push({ rotulo: '02 · FRENTE D (espelho)', cor: '#e5f0ed', x: 2 * gap + wFrente, y: cursorY, w: wFrente, h: hFrente });
    const restoF = larguraUtilMm - (2 * wFrente + 3 * gap);
    if (!posicionadas.some(p => p.rotulo.includes('FAIXA')) && restoF >= 2 * wFaixa + gap) {
      posicionadas.push({ rotulo: '04 · FAIXA 1/2', cor: '#f3e7d6', x: 3 * gap + 2 * wFrente, y: cursorY, w: wFaixa, h: hFaixa });
      posicionadas.push({ rotulo: '04 · FAIXA 2/2', cor: '#f3e7d6', x: 4 * gap + 2 * wFrente + wFaixa, y: cursorY, w: wFaixa, h: hFaixa });
      cursorY += Math.max(hFrente, hFaixa) + 25;
    } else {
      cursorY += hFrente + 25;
    }
  } else {
    tecidoEstreito = true;
    avisos.push(
      `Tecido estreito (${larguraUtilCm} cm): 2 Frentes lado a lado somam ${((2 * wFrente + 3 * gap) / 10).toFixed(1)} cm — disponha uma abaixo da outra preservando todas as reservas de iniciante!`,
    );
    posicionadas.push({ rotulo: '02 · FRENTE E', cor: '#e5f0ed', x: gap, y: cursorY, w: wFrente, h: hFrente });
    cursorY += hFrente + 20;
    posicionadas.push({ rotulo: '02 · FRENTE D (espelho)', cor: '#e5f0ed', x: gap, y: cursorY, w: wFrente, h: hFrente });
    cursorY += hFrente + 25;
  }

  // Faixa 3: 2 Mangas + Faixas restantes / bolsos
  const cabem2Mangas = 2 * wManga + 3 * gap <= larguraUtilMm;
  if (cabem2Mangas) {
    posicionadas.push({ rotulo: '03 · MANGA E', cor: '#dfece8', x: gap, y: cursorY, w: wManga, h: hManga });
    posicionadas.push({ rotulo: '03 · MANGA D (espelho)', cor: '#dfece8', x: 2 * gap + wManga, y: cursorY, w: wManga, h: hManga });
    const restoM = larguraUtilMm - (2 * wManga + 3 * gap);
    if (!posicionadas.some(p => p.rotulo.includes('FAIXA')) && restoM >= 2 * wFaixa + gap) {
      posicionadas.push({ rotulo: '04 · FAIXA 1/2', cor: '#f3e7d6', x: 3 * gap + 2 * wManga, y: cursorY, w: wFaixa, h: hFaixa });
      posicionadas.push({ rotulo: '04 · FAIXA 2/2', cor: '#f3e7d6', x: 4 * gap + 2 * wManga + wFaixa, y: cursorY, w: wFaixa, h: hFaixa });
      cursorY += Math.max(hManga, hFaixa) + 25;
    } else {
      cursorY += hManga + 25;
    }
  } else {
    tecidoEstreito = true;
    avisos.push('Tecido estreito para 2 Mangas lado a lado; posicione uma Manga por faixa mantendo o fio paralelo à ourela e todas as reservas.');
    posicionadas.push({ rotulo: '03 · MANGA E', cor: '#dfece8', x: gap, y: cursorY, w: wManga, h: hManga });
    cursorY += hManga + 20;
    posicionadas.push({ rotulo: '03 · MANGA D', cor: '#dfece8', x: gap, y: cursorY, w: wManga, h: hManga });
    cursorY += hManga + 25;
  }

  if (!posicionadas.some(p => p.rotulo.includes('FAIXA'))) {
    posicionadas.push({ rotulo: '04 · FAIXA FRONTAL 1/2', cor: '#f3e7d6', x: gap, y: cursorY, w: wFaixa, h: hFaixa });
    posicionadas.push({ rotulo: '04 · FAIXA FRONTAL 2/2', cor: '#f3e7d6', x: 2 * gap + wFaixa, y: cursorY, w: wFaixa, h: hFaixa });
    cursorY += hFaixa + 25;
  }

  const consumoBaseCm = Math.ceil((cursorY + 80) / 10 / 5) * 5;
  const consumoMinimoCm = Math.max(150, consumoBaseCm);

  return {
    larguraUtilTecidoCm: larguraUtilCm,
    consumoMinimoCm,
    consumoRecomendadoM: Math.round(((consumoMinimoCm + 25) / 100) * 100) / 100,
    tecidoEstreito,
    alertaTecidoEstreito: avisos.length > 0 ? avisos.join(' ') : null,
    modoEncaixe: tecidoEstreito ? 'encaixe_escalonado_com_reservas' : 'camada_aberta_dupla_sem_remover_reservas',
    reservasPreservadas: true,
    experiencia,
    pecas: posicionadas,
    nota: `Consumo inclui reservas de iniciante (+${politicasReserva.lateral.reservaAjusteMm / 10} cm lateral, +${politicasReserva.barra_e_punho.reservaAjusteMm / 10} cm barra/punho, +${politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 10} cm faixa) e folga de pré-encolhimento (~25 cm).`,
  };
}

/**
 * Gera todo o modelo geométrico e de engenharia v2 do Kimono-Cardigã Drop-Shoulder.
 */
export function modelarKimono(entrada = {}, { previaBancada = false } = {}) {
  const e = medidasKimono.parse(entrada);
  const perfilNivel = obterPerfilNivel(e.nivel ?? e.acabamentoInterno ?? (previaBancada ? 'intermediario' : 'intermediario'));
  const experienciaPerfil = resolverPerfilExperiencia(e.experiencia ?? EXPERIENCIA_PADRAO);
  const nivel = perfilNivel.id;
  const modoBancada = previaBancada || !e.incluirReservasEstruturais;
  const usaFrancesa = previaBancada || perfilNivel.usaFrancesa;
  const perfilTecido = identificarPerfilTecido(e.tecido);

  const bustoCm = e.bustoCm;
  const quadrilCm = e.quadrilCm;
  const medidasEstimadas = [];
  const cinturaCm = e.cinturaCm ?? (() => {
    const v = arred(bustoCm * 0.84);
    medidasEstimadas.push(`cinturaCm estimada (${v} cm) por proporção de busto`);
    return v;
  })();
  const pescocoCm = e.pescocoCm ?? (() => {
    const v = arred(clamp(32, 46, bustoCm * 0.38));
    medidasEstimadas.push(`pescocoCm estimado (${v} cm)`);
    return v;
  })();
  const ombroCm = e.ombroCm ?? (() => {
    const v = arred(clamp(10.5, 16, 11.2 + (bustoCm - 84) * 0.06));
    medidasEstimadas.push(`ombroCm anatômico estimado (${v} cm)`);
    return v;
  })();
  const bracoCm = e.bracoCm ?? (() => {
    const v = arred(clamp(25, 44, 27 + (bustoCm - 88) * 0.25));
    medidasEstimadas.push(`bracoCm (bíceps) estimado (${v} cm) — conferir na prova do braço erguido`);
    return v;
  })();

  // Configuração de margens base + reservas transversais v2
  const baseRetaMm = usaFrancesa ? 15 : 10;
  const mCfg = {
    reta: baseRetaMm,
    cava: (modoBancada && usaFrancesa) || (perfilNivel.acabamentoCurvaMm === 15 && nivel === 'avancado') ? 15 : 10,
    faixa: 10,
    barra: 20,
  };
  const politicasReserva = construirPoliticasReservaKimono({
    experienciaPerfil,
    mCfg,
    previaBancada,
    incluirReservasEstruturais: !modoBancada,
  });
  const guiaAgulhaPorRegiao = calcularGuiaAgulhaPorRegiao(politicasReserva);

  // Medidas em mm para construção do corpo drop-shoulder (Aldrich 4th Ed. p. 136–137 & Joseph-Armstrong Cap. 15)
  const bustoMm = mm(bustoCm);
  const quadrilMm = mm(quadrilCm);
  const baseCorpoMm = Math.max(bustoMm, quadrilMm);
  const folgaCorpoMm = mm(e.folgaCorpoCm);
  const larguraFaixaFrontalMm = mm(e.larguraFaixaFrontalCm);
  const comprimentoMm = mm(e.comprimentoCm);
  const comprimentoMangaMm = mm(e.comprimentoMangaDoOmbroCm);
  const aberturaPunhoMm = mm(e.aberturaPunhoCm);
  const pescocoMm = mm(pescocoCm);
  const bracoMm = mm(bracoCm);

  // Largura de meio-painel: 2*W_c + 2*W_f + 2*larguraFaixaFrontal = baseCorpoMm + folgaCorpoMm (para cardiga_aberto)
  const meiaLarguraCostasMm = arred((baseCorpoMm + folgaCorpoMm - 2 * larguraFaixaFrontalMm) / 4);
  const xCentroFrenteBarra = e.estilo === 'robe_transpassado' ? -60 : 0;
  const meiaLarguraFrenteMm = arred(meiaLarguraCostasMm - xCentroFrenteBarra);

  const largDecoteMm = arred(Math.max(pescocoMm * 0.22, 74));
  const profDecoteCostasMm = 22;
  const runOmbroMm = meiaLarguraCostasMm - largDecoteMm;
  const inclinacaoAlvoGraus = 11.5;
  const quedaOmbroMm = arred(runOmbroMm * Math.tan((inclinacaoAlvoGraus * Math.PI) / 180));

  const alturaCavaDropMm = arred(Math.max(bracoMm * 0.56 + 48, 205));
  const yAxilaMm = arred(quedaOmbroMm + alturaCavaDropMm);
  if (comprimentoMm - yAxilaMm < 180) {
    throw new Error('Comprimento total muito curto em relação à cava drop-shoulder; aumente comprimentoCm (>= 58 cm).');
  }

  const hps = [largDecoteMm, 0];
  const ombroPonta = [meiaLarguraCostasMm, quedaOmbroMm];
  const axilaPt = [meiaLarguraCostasMm, yAxilaMm];
  const barraLateralPt = [meiaLarguraCostasMm, comprimentoMm];

  // Curva do decote costas: horizontal em CB -> chega perpendicular ao ombro
  const cbDecote = [0, profDecoteCostasMm];
  const tangOmbroPerp = [-(ombroPonta[1] - hps[1]), ombroPonta[0] - hps[0]];
  const normPerp = Math.hypot(tangOmbroPerp[0], tangOmbroPerp[1]) || 1;
  const dirPerpHps = [tangOmbroPerp[0] / normPerp, tangOmbroPerp[1] / normPerp];

  const decoteCostas = [
    cbDecote,
    ...curva(
      cbDecote,
      [largDecoteMm * 0.45, profDecoteCostasMm],
      [hps[0] - 24 * (1 - dirPerpHps[0] * 0.4), hps[1] + 20],
      hps,
    ),
  ];

  const ombro = [hps, ombroPonta];
  const cava = [ombroPonta, axilaPt];
  const lateral = [axilaPt, barraLateralPt];
  const barraCostas = [barraLateralPt, [0, comprimentoMm]];
  const dobraCostas = [[0, comprimentoMm], cbDecote];

  const linhaCostas = [
    ...decoteCostas,
    ombroPonta,
    axilaPt,
    barraLateralPt,
    [0, comprimentoMm],
  ];
  validarPoligono(linhaCostas, 'costas-linha');

  // Frente: borda frontal sai reta de (xCentroFrenteBarra, comprimentoMm) até yQuebraFrente e curva até HPS perpendicular ao ombro
  const yQuebraFrenteMm = arred(Math.min(comprimentoMm * 0.44, 290));
  const cfBarraPt = [xCentroFrenteBarra, comprimentoMm];
  const quebraFrentePt = [xCentroFrenteBarra, yQuebraFrenteMm];
  const decoteFrenteCurva = curva(
    quebraFrentePt,
    [xCentroFrenteBarra, yQuebraFrenteMm - 105],
    [hps[0] + dirPerpHps[0] * 55, hps[1] + dirPerpHps[1] * 55],
    hps,
  );
  const bordaFrontalCompleta = [cfBarraPt, quebraFrentePt, ...decoteFrenteCurva];
  const decoteFrente = [quebraFrentePt, ...decoteFrenteCurva];
  const bordaFrenteReta = [cfBarraPt, quebraFrentePt];

  const linhaFrente = [
    ...bordaFrontalCompleta,
    ombroPonta,
    axilaPt,
    barraLateralPt,
  ];
  validarPoligono(linhaFrente, 'frente-linha');

  const costasMargemTec = construirContornoCorpoKimono({
    ehCostas: true,
    decoteOuFrentePts: decoteCostas,
    ombroIni: hps,
    ombroFim: ombroPonta,
    xLateral: meiaLarguraCostasMm,
    yAxila: yAxilaMm,
    yBarra: comprimentoMm,
    xBordaInterna: 0,
    mDecoteFrente: politicasReserva.decote_frente.margemTecnicaMm,
    mOmbro: politicasReserva.ombro.margemTecnicaMm,
    mCava: politicasReserva.cava_drop.margemTecnicaMm,
    mLateral: politicasReserva.lateral.margemTecnicaMm,
    mBarra: politicasReserva.barra_e_punho.margemTecnicaMm,
    id: 'costas-margemTecnica',
  });

  const costasCorte = construirContornoCorpoKimono({
    ehCostas: true,
    decoteOuFrentePts: decoteCostas,
    ombroIni: hps,
    ombroFim: ombroPonta,
    xLateral: meiaLarguraCostasMm,
    yAxila: yAxilaMm,
    yBarra: comprimentoMm,
    xBordaInterna: 0,
    mDecoteFrente: politicasReserva.decote_frente.distanciaTotalCorteMm,
    mOmbro: politicasReserva.ombro.distanciaTotalCorteMm,
    mCava: politicasReserva.cava_drop.distanciaTotalCorteMm,
    mLateral: politicasReserva.lateral.distanciaTotalCorteMm,
    mBarra: politicasReserva.barra_e_punho.distanciaTotalCorteMm,
    id: 'costas-corte',
  });

  const frenteMargemTec = construirContornoCorpoKimono({
    ehCostas: false,
    decoteOuFrentePts: bordaFrontalCompleta,
    ombroIni: hps,
    ombroFim: ombroPonta,
    xLateral: meiaLarguraCostasMm,
    yAxila: yAxilaMm,
    yBarra: comprimentoMm,
    xBordaInterna: xCentroFrenteBarra,
    mDecoteFrente: politicasReserva.decote_frente.margemTecnicaMm,
    mOmbro: politicasReserva.ombro.margemTecnicaMm,
    mCava: politicasReserva.cava_drop.margemTecnicaMm,
    mLateral: politicasReserva.lateral.margemTecnicaMm,
    mBarra: politicasReserva.barra_e_punho.margemTecnicaMm,
    id: 'frente-margemTecnica',
  });

  const frenteCorte = construirContornoCorpoKimono({
    ehCostas: false,
    decoteOuFrentePts: bordaFrontalCompleta,
    ombroIni: hps,
    ombroFim: ombroPonta,
    xLateral: meiaLarguraCostasMm,
    yAxila: yAxilaMm,
    yBarra: comprimentoMm,
    xBordaInterna: xCentroFrenteBarra,
    mDecoteFrente: politicasReserva.decote_frente.distanciaTotalCorteMm,
    mOmbro: politicasReserva.ombro.distanciaTotalCorteMm,
    mCava: politicasReserva.cava_drop.distanciaTotalCorteMm,
    mLateral: politicasReserva.lateral.distanciaTotalCorteMm,
    mBarra: politicasReserva.barra_e_punho.distanciaTotalCorteMm,
    id: 'frente-corte',
  });

  // 3. Manga Drop-Shoulder simétrica com cabeça plana calibrada exatamente para alturaCavaDropMm
  const { cabecaFrente, cabecaCostas, halfX: halfHeadMm, yCrown } = construirCabeçaMangaDropExact(alturaCavaDropMm, 28);
  const halfPunhoMm = arred(aberturaPunhoMm / 2);
  const yPunhoMm = arred(yCrown + comprimentoMangaMm);
  const cantoPunhoCostas = [halfPunhoMm, yPunhoMm];
  const cantoPunhoFrente = [-halfPunhoMm, yPunhoMm];
  const cabecaCompleta = [...cabecaFrente, ...cabecaCostas.slice(1)];
  const linhaManga = [...cabecaCompleta, cantoPunhoCostas, cantoPunhoFrente];
  validarPoligono(linhaManga, 'manga-linha');

  const nCabecaLados = cabecaCompleta.length - 1;
  const margensMangaTec = [
    ...Array(nCabecaLados).fill(politicasReserva.cava_drop.margemTecnicaMm),
    politicasReserva.sob_manga.margemTecnicaMm,
    politicasReserva.barra_e_punho.margemTecnicaMm,
    politicasReserva.sob_manga.margemTecnicaMm,
  ];
  const margensMangaCorte = [
    ...Array(nCabecaLados).fill(politicasReserva.cava_drop.distanciaTotalCorteMm),
    politicasReserva.sob_manga.distanciaTotalCorteMm,
    politicasReserva.barra_e_punho.distanciaTotalCorteMm,
    politicasReserva.sob_manga.distanciaTotalCorteMm,
  ];
  const mangaMargemTec = contorno(linhaManga, margensMangaTec, 'manga-margemTecnica');
  const mangaCorte = contorno(linhaManga, margensMangaCorte, 'manga-corte');

  // 4. Faixa Frontal Contínua (cortar 2 metades com emenda CB e dobra ao meio)
  const compDecoteCostasMm = arred(comprimento(decoteCostas));
  const compDecoteFrenteMm = arred(comprimento(decoteFrente));
  const compBordaRetaFrenteMm = arred(comprimento(bordaFrenteReta));
  const compMeiaFaixaNomMm = arred(compDecoteCostasMm + compDecoteFrenteMm + compBordaRetaFrenteMm);
  const larguraFaixaAbertaMm = arred(2 * larguraFaixaFrontalMm);
  const mFaixa = politicasReserva.faixa_frontal_comprimento.margemTecnicaMm; // 10 mm
  const sobraPorMetadeMm = arred(politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 2);

  const linhaFaixa = [
    [0, 0],
    [larguraFaixaAbertaMm, 0],
    [larguraFaixaAbertaMm, compMeiaFaixaNomMm],
    [0, compMeiaFaixaNomMm],
  ];
  validarPoligono(linhaFaixa, 'faixa-linha');

  const faixaMargemTec = [
    [-mFaixa, -mFaixa],
    [larguraFaixaAbertaMm + mFaixa, -mFaixa],
    [larguraFaixaAbertaMm + mFaixa, compMeiaFaixaNomMm + mFaixa],
    [-mFaixa, compMeiaFaixaNomMm + mFaixa],
  ];
  const faixaCorte = [
    [-mFaixa, -mFaixa],
    [larguraFaixaAbertaMm + mFaixa, -mFaixa],
    [larguraFaixaAbertaMm + mFaixa, compMeiaFaixaNomMm + mFaixa + sobraPorMetadeMm],
    [-mFaixa, compMeiaFaixaNomMm + mFaixa + sobraPorMetadeMm],
  ];
  validarPoligono(faixaMargemTec, 'faixa-margemTecnica');
  validarPoligono(faixaCorte, 'faixa-corte');

  const yPiqueOmbroFaixa = compDecoteCostasMm;
  const yPiqueQuebraFaixa = arred(compDecoteCostasMm + compDecoteFrenteMm);

  const rotuloCavaCm = (politicasReserva.cava_drop.distanciaTotalCorteMm / 10).toLocaleString('pt-BR');
  const temDegrauAxila = politicasReserva.lateral.distanciaTotalCorteMm > politicasReserva.cava_drop.distanciaTotalCorteMm + 0.05;

  const pecas = [
    {
      id: 'costas',
      sigla: 'C',
      nome: '01 · Costas (dobra central)',
      quantidade: 'Cortar 1 inteira na dobra',
      detalhe: `Decote/ombro ${(politicasReserva.ombro.distanciaTotalCorteMm / 10).toFixed(1)} cm | cava ${(politicasReserva.cava_drop.distanciaTotalCorteMm / 10).toFixed(1)} cm | lateral ${(politicasReserva.lateral.distanciaTotalCorteMm / 10).toFixed(1)} cm | barra ${(politicasReserva.barra_e_punho.distanciaTotalCorteMm / 10).toFixed(1)} cm`,
      linha: linhaCostas,
      contorno: linhaCostas,
      margemTecnica: costasMargemTec,
      corte: costasCorte,
      bordas: {
        decote: decoteCostas,
        ombro,
        cava,
        lateral,
        barra: barraCostas,
        dobra: dobraCostas,
      },
      marcas: [
        fita('costura', linhaCostas, 'costura-costas'),
        fita('dobra', [[0, profDecoteCostasMm], [0, comprimentoMm]], 'dobra-centro-costas', 'DOBRA CENTRO COSTAS (NÃO CORTAR)'),
        fita('pique', [[meiaLarguraCostasMm - 4, yAxilaMm], [meiaLarguraCostasMm + 10, yAxilaMm]], 'pique-axila-costas'),
        fita('pique', [axilaPt, [axilaPt[0] - 5, axilaPt[1]]], 'pique-2-costas'),
        fita('fio', [[Math.round(meiaLarguraCostasMm * 0.45), 110], [Math.round(meiaLarguraCostasMm * 0.45), Math.min(comprimentoMm - 90, 480)]], 'fio-costas'),
      ],
      texto: [
        { x: 42, y: 120, linhas: ['01 · COSTAS', 'Centro costas na DOBRA', `Largura aberta: ${(meiaLarguraCostasMm * 2 / 10).toFixed(1)} cm`] },
        { x: meiaLarguraCostasMm - 42, y: yAxilaMm - 18, linhas: [`Cava ${rotuloCavaCm} cm${temDegrauAxila ? ' ->' : ''}`, '2 piques (Costas)'] },
        ...(temDegrauAxila ? [{ x: meiaLarguraCostasMm - 42, y: yAxilaMm + 16, linhas: ['Degrau axila', `+${(politicasReserva.lateral.reservaAjusteMm / 10).toFixed(1)} cm reserva lat.`] }] : []),
      ],
    },
    {
      id: 'frente',
      sigla: 'F',
      nome: '02 · Frente (par espelhado)',
      quantidade: 'Cortar 2 espelhadas',
      detalhe: `Frente/decote ${(politicasReserva.decote_frente.distanciaTotalCorteMm / 10).toFixed(1)} cm | cava ${(politicasReserva.cava_drop.distanciaTotalCorteMm / 10).toFixed(1)} cm | lateral ${(politicasReserva.lateral.distanciaTotalCorteMm / 10).toFixed(1)} cm | barra ${(politicasReserva.barra_e_punho.distanciaTotalCorteMm / 10).toFixed(1)} cm`,
      linha: linhaFrente,
      contorno: linhaFrente,
      margemTecnica: frenteMargemTec,
      corte: frenteCorte,
      bordas: {
        frente: bordaFrenteReta,
        decoteFrente,
        ombro,
        cava,
        lateral,
        barra: [barraLateralPt, cfBarraPt],
      },
      marcas: [
        fita('costura', linhaFrente, 'costura-frente'),
        fita('pique', [[xCentroFrenteBarra - 6, yQuebraFrenteMm], [xCentroFrenteBarra + 8, yQuebraFrenteMm]], 'pique-quebra-frente'),
        fita('pique', [[meiaLarguraCostasMm - 4, yAxilaMm], [meiaLarguraCostasMm + 10, yAxilaMm]], 'pique-axila-frente'),
        fita('fio', [[Math.round(meiaLarguraCostasMm * 0.45), 140], [Math.round(meiaLarguraCostasMm * 0.45), Math.min(comprimentoMm - 90, 480)]], 'fio-frente'),
      ],
      texto: [
        { x: xCentroFrenteBarra + 32, y: 170, linhas: ['02 · FRENTE ×2', 'Cortar 2 em espelho', e.estilo === 'robe_transpassado' ? 'Com transpasse (+6 cm)' : 'Cardigã aberto (s/ transpasse)'] },
        { x: xCentroFrenteBarra + 12, y: yQuebraFrenteMm - 6, linhas: ['Pique quebra do decote'] },
        { x: meiaLarguraCostasMm - 42, y: yAxilaMm - 18, linhas: ['1 pique (Frente)', `Cava ${rotuloCavaCm} cm`] },
      ],
    },
    {
      id: 'manga',
      sigla: 'M',
      nome: '03 · Manga Drop-Shoulder',
      quantidade: 'Cortar 2 espelhadas',
      detalhe: `Cabeça ${(politicasReserva.cava_drop.distanciaTotalCorteMm / 10).toFixed(1)} cm | sob-manga ${(politicasReserva.sob_manga.distanciaTotalCorteMm / 10).toFixed(1)} cm | punho ${(politicasReserva.barra_e_punho.distanciaTotalCorteMm / 10).toFixed(1)} cm`,
      linha: linhaManga,
      contorno: linhaManga,
      margemTecnica: mangaMargemTec,
      corte: mangaCorte,
      bordas: {
        cabecaFrente,
        cabecaCostas,
        cabecaCompleta,
        sobMangaCostas: [[halfHeadMm, yCrown], cantoPunhoCostas],
        sobMangaFrente: [cantoPunhoFrente, [-halfHeadMm, yCrown]],
        punho: [cantoPunhoCostas, cantoPunhoFrente],
      },
      marcas: [
        fita('costura', linhaManga, 'costura-manga'),
        fita('pique', [[0, -6], [0, 8]], 'pique-topo-ombro-manga'),
        fita('pique', [[-halfHeadMm * 0.55, 6], [-halfHeadMm * 0.55, 16]], 'pique-1-frente-manga'),
        fita('pique', [[halfHeadMm * 0.55, 6], [halfHeadMm * 0.55, 16]], 'pique-2a-costas-manga'),
        fita('pique', [[halfHeadMm * 0.59, 8], [halfHeadMm * 0.59, 18]], 'pique-2b-costas-manga'),
        fita('fio', [[0, 65], [0, Math.max(180, yPunhoMm - 55)]], 'fio-manga'),
      ],
      texto: [
        { x: -38, y: 120, linhas: ['03 · MANGA DROP ×2', 'Cabeça plana (emb. 0 mm)', '1 pique F · 2 piques C'] },
        { x: -halfHeadMm + 16, y: yCrown + 24, linhas: ['FRENTE'] },
        { x: halfHeadMm - 46, y: yCrown + 24, linhas: ['COSTAS'] },
      ],
    },
    {
      id: 'faixa',
      sigla: 'FX',
      nome: '04 · Faixa Frontal Contínua',
      quantidade: 'Cortar 2 metades (emenda CB)',
      detalhe: `Margens 1 cm + reserva +${(sobraPorMetadeMm / 10).toFixed(1)} cm/ponta (+${(politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 10).toFixed(1)} cm total)`,
      linha: linhaFaixa,
      contorno: linhaFaixa,
      margemTecnica: faixaMargemTec,
      corte: faixaCorte,
      bordas: {
        cb: [[0, 0], [larguraFaixaAbertaMm, 0]],
        externa: [[larguraFaixaAbertaMm, 0], [larguraFaixaAbertaMm, compMeiaFaixaNomMm]],
        ponta: [[larguraFaixaAbertaMm, compMeiaFaixaNomMm], [0, compMeiaFaixaNomMm]],
        interna: [[0, compMeiaFaixaNomMm], [0, 0]],
      },
      marcas: [
        fita('costura', linhaFaixa, 'costura-faixa'),
        fita('dobra', [[larguraFaixaFrontalMm, 0], [larguraFaixaFrontalMm, compMeiaFaixaNomMm]], 'dobra-central-faixa', 'DOBRA AO MEIO'),
        fita('pique', [[-10, yPiqueOmbroFaixa], [6, yPiqueOmbroFaixa]], 'pique-ombro-faixa'),
        fita('pique', [[-10, yPiqueQuebraFaixa], [6, yPiqueQuebraFaixa]], 'pique-quebra-faixa'),
        fita('pique', [[larguraFaixaAbertaMm - 6, compMeiaFaixaNomMm], [larguraFaixaAbertaMm + 10, compMeiaFaixaNomMm]], 'pique-barra-nominal-faixa'),
        fita('fio', [[larguraFaixaFrontalMm * 0.5, 90], [larguraFaixaFrontalMm * 0.5, Math.max(250, compMeiaFaixaNomMm - 80)]], 'fio-faixa'),
      ],
      texto: [
        { x: 6, y: 55, linhas: ['04 · FAIXA ×2', `Acabada ${(larguraFaixaFrontalMm / 10).toFixed(1)} cm`, 'Topo = CB (emenda)'] },
        { x: 6, y: yPiqueOmbroFaixa - 4, linhas: ['Pique Ombro'] },
        { x: 6, y: yPiqueQuebraFaixa - 4, linhas: ['Pique Quebra'] },
        { x: 6, y: compMeiaFaixaNomMm - 8, linhas: ['Barra nominal (sobra abaixo p/ medir!)'] },
      ],
    },
  ];

  if (e.incluirBolsos) {
    const bw = 160;
    const bh = 180;
    const linhaBolso = [[0, 0], [bw, 0], [bw, bh], [0, bh]];
    const mBolso = [25, 15, 15, 15];
    const bolsoMargemTec = contorno(linhaBolso, mBolso, 'bolso-margem');
    const bolsoCorte = contorno(linhaBolso, mBolso, 'bolso-corte');
    pecas.push({
      id: 'bolso',
      sigla: 'B',
      nome: '05 · Bolso Chapado (opcional)',
      quantidade: 'Cortar 2',
      detalhe: 'Boca superior 2,5 cm · laterais e base 1,5 cm',
      linha: linhaBolso,
      contorno: linhaBolso,
      margemTecnica: bolsoMargemTec,
      corte: bolsoCorte,
      bordas: { topo: [[0, 0], [bw, 0]] },
      marcas: [
        fita('costura', linhaBolso, 'costura-bolso'),
        fita('fio', [[bw / 2, 35], [bw / 2, bh - 35]], 'fio-bolso'),
      ],
      texto: [{ x: 18, y: 78, linhas: ['05 · BOLSO ×2', 'Boca dupla 2,5 cm'] }],
    });
  }

  if (e.incluirFaixaCintura) {
    const larguraFita = 80; // dobrada pronta ~4 cm
    const meiaFitaComp = arred(Math.max(700, mm(cinturaCm) * 0.85));
    const linhaCinto = [[0, 0], [larguraFita, 0], [larguraFita, meiaFitaComp], [0, meiaFitaComp]];
    const cintoCorte = contorno(linhaCinto, [10, 10, 15, 10], 'cinto-corte');
    pecas.push({
      id: 'faixa-cintura',
      sigla: 'FC',
      nome: '06 · Faixa de Amarrar (opcional)',
      quantidade: 'Cortar 2 metades (emenda no centro)',
      detalhe: 'Pronta ~4 cm de largura · unir as 2 pontas centrais',
      linha: linhaCinto,
      contorno: linhaCinto,
      margemTecnica: cintoCorte,
      corte: cintoCorte,
      bordas: { centro: [[0, 0], [larguraFita, 0]] },
      marcas: [
        fita('costura', linhaCinto, 'costura-cinto'),
        fita('dobra', [[larguraFita / 2, 0], [larguraFita / 2, meiaFitaComp]], 'dobra-cinto'),
        fita('fio', [[larguraFita * 0.25, 60], [larguraFita * 0.25, meiaFitaComp - 60]], 'fio-cinto'),
      ],
      texto: [{ x: 10, y: 80, linhas: ['06 · FAIXA CINTURA ×2', `Meia tira ${(meiaFitaComp / 10).toFixed(0)} cm`] }],
    });
  }

  const dropOmbroMm = arred(meiaLarguraCostasMm - largDecoteMm - mm(ombroCm));
  const medidas = {
    estilo: e.estilo,
    nivel,
    nivelRotulo: modoBancada
      ? (usaFrancesa ? 'Francesa padrão · guia de bancada' : 'Costura simples · guia de bancada')
      : perfilNivel.rotuloCompleto,
    experiencia: experienciaPerfil.id,
    bustoCm,
    cinturaCm,
    quadrilCm,
    pescocoCm,
    ombroCm,
    bracoEstimadoCm: bracoCm,
    comprimentoCm: e.comprimentoCm,
    comprimentoMangaDoOmbroCm: e.comprimentoMangaDoOmbroCm,
    aberturaPunhoCm: e.aberturaPunhoCm,
    larguraFaixaFrontalCm: e.larguraFaixaFrontalCm,
    folgaCorpoCm: e.folgaCorpoCm,
    fendaLateralCm: e.fendaLateralCm,
    meiaLarguraCostasCm: arred(meiaLarguraCostasMm / 10),
    meiaLarguraFrenteCm: arred(meiaLarguraFrenteMm / 10),
    voltaTotalComFaixaCm: arred((2 * meiaLarguraCostasMm + 2 * meiaLarguraFrenteMm + 2 * larguraFaixaFrontalMm) / 10),
    quedaOmbroMm,
    quedaOmbroGraus: inclinacaoAlvoGraus,
    dropOmbroAlemAcrCm: arred(Math.max(0, dropOmbroMm) / 10),
    alturaCavaDropCm: arred(alturaCavaDropMm / 10),
    aberturaCavaTotalCm: arred((2 * alturaCavaDropMm) / 10),
    compMeiaFaixaNomCm: arred(compMeiaFaixaNomMm / 10),
    compFaixaTotalCorteCm: arred((2 * (compMeiaFaixaNomMm + 2 * mFaixa + sobraPorMetadeMm)) / 10),
    larguraFaixaCorteCm: arred((larguraFaixaAbertaMm + 2 * mFaixa) / 10),
    margemEstruturalCm: arred(politicasReserva.lateral.margemTecnicaMm / 10),
    margemLateralCorteCm: arred(politicasReserva.lateral.distanciaTotalCorteMm / 10),
    margemOmbroCorteCm: arred(politicasReserva.ombro.distanciaTotalCorteMm / 10),
    margemCavaCm: arred(politicasReserva.cava_drop.distanciaTotalCorteMm / 10),
    margemBarraCorteCm: arred(politicasReserva.barra_e_punho.distanciaTotalCorteMm / 10),
    reservaLateralCm: arred(politicasReserva.lateral.reservaAjusteMm / 10),
    reservaOmbroCm: arred(politicasReserva.ombro.reservaAjusteMm / 10),
    reservaBarraCm: arred(politicasReserva.barra_e_punho.reservaAjusteMm / 10),
    reservaFaixaCm: arred(politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 10),
    medidasEstimadas,
  };

  const benchmarkFreeSewing = gerarBenchmarkFreeSewingKimono({
    bustoCm,
    cinturaCm,
    quadrilCm,
    pescocoCm,
    ombroCm,
    bracoCm,
    comprimentoCm: e.comprimentoCm,
  });

  const planoCorte = planejarCorteKimono({
    pecas,
    larguraUtilCm: e.larguraUtilTecidoCm,
    politicasReserva,
    experiencia: experienciaPerfil.id,
  });

  const auditoriaIndependente = auditarKimonoIndependente({
    pecas,
    entradas: e,
    medidas,
    politicasReserva,
    benchmarkFreeSewing,
    experiencia: experienciaPerfil.id,
  });

  const grafo = construirGrafoOperacoesKimono({
    medidas,
    entradas: e,
    nivel,
    politicasReserva,
    experiencia: experienciaPerfil.id,
    montagemDireta: modoBancada,
  });

  const auditoriaDidatica = auditarInicianteVirtual({
    operationGraph: grafo.operationGraph,
    construcaoCos: 'nao_aplicavel',
    experiencia: experienciaPerfil.id,
    montagemDireta: modoBancada,
  });

  const planoValidacaoProgressiva = construirPlanoValidacaoProgressiva({
    categoria: 'kimono',
    riscoTecido: e.riscoTecido,
    perfilTecido,
    nivel,
    experiencia: experienciaPerfil.id,
  });

  const fmea = resolverFmeaKimono(medidas, politicasReserva);

  const qualidade = avaliarPortoesPecaGenerico({
    categoria: 'kimono',
    construcao: e.estilo === 'robe_transpassado' ? 'drop_shoulder_faixa_transpassada' : 'drop_shoulder_cardiga_faixa_continua',
    demo: Boolean(e.demo),
    preLavado: Boolean(e.preLavado),
    fontesG0: 'Winifred Aldrich (4th Ed. pp. 134–137 & 6th Ed. Cap. 11), Helen Joseph-Armstrong (3rd Ed. Cap. 15 pp. 358–379), Reader\'s Digest (Front Bands pp. 172–173), Claire Shaeffer (p. 141) & FreeSewing Breanna v4.10.2 (MIT)',
    evidenciasG0: CATALOGO_FONTES_V2
      .filter(f => ['aldrich-4ed-flat-overgarment-kimono', 'joseph-armstrong-3ed-cap15-drop-shoulder', 'readers-digest-front-band-kimono', 'shaeffer-2008-dropped-shoulder-plain-weave', 'shaeffer-2008-fabric-guide'].includes(f.sourceId))
      .map(f => f.sourceId),
    auditoriaIndependente,
    auditoriaDidatica,
    limitesMaturidade: [
      'Validado geometricamente para kimono drop-shoulder de tecido plano (sem elastano).',
      'Caimento dos ombros, altura da barra e equilíbrio da faixa dependem de prova física real no corpo (G7).',
      ...medidasEstimadas,
    ],
    itensComprovados: [
      `Auditor independente confirmou casamento <= 0,2 mm nos polígonos finais (ombros Δ${auditoriaIndependente.dimensoesObservadasMm.desvioOmbroMm} mm, laterais Δ${auditoriaIndependente.dimensoesObservadasMm.desvioLateralMm} mm, cava/cabeça F/C Δ${auditoriaIndependente.dimensoesObservadasMm.desvioCavaFrenteMm}/${auditoriaIndependente.dimensoesObservadasMm.desvioCavaCostasMm} mm).`,
      modoBancada
        ? `Margens incluídas no contorno externo (lateral/ombro ${medidas.margemLateralCorteCm} cm, cava ${medidas.margemCavaCm} cm, barra/punho ${medidas.margemBarraCorteCm} cm) + faixa frontal com +${medidas.reservaFaixaCm} cm para medir na peça.`
        : `Reservas estruturais presentes no corte: lateral +${medidas.reservaLateralCm} cm, ombro +${medidas.reservaOmbroCm} cm, barra/punho +${medidas.reservaBarraCm} cm e faixa frontal +${medidas.reservaFaixaCm} cm.`,
      `Orçamento de tolerância da Faixa Frontal aprovado com sobra de +${(auditoriaIndependente.dimensoesObservadasMm.reservaFaixaDisponivelMm / 10).toFixed(1)} cm.`,
    ],
    itensEstimados: [
      `Consumo estimado de tecido (${planoCorte.consumoMinimoCm} a ${Math.round(planoCorte.consumoRecomendadoM * 100)} cm em ${e.larguraUtilTecidoCm} cm) para largura útil típica.`,
      ...medidasEstimadas,
    ],
    itensAssumidos: [
      `Comprimento do kimono definido em ${e.comprimentoCm} cm e manga drop em ${e.comprimentoMangaDoOmbroCm} cm (ajustáveis antes de cortar ou na prova).`,
    ],
    itensDesconhecidos: [
      'Encolhimento exato do seu lote de tecido até pré-lavar e treinar no retalho 15×15 cm.',
      'Preferência exata de comprimento da manga e equilíbrio frente/costas em movimento até vestir na prova física G7.',
    ],
    acoesProva: [
      'Pré-lavar e passar o tecido antes de riscar (obrigatório em viscose/linho).',
      'Imprimir página 1 de 01-molde-kimono-a4.pdf e conferir quadrado 5×5 cm.',
      'Treinar ponto reto, Zigue-Zague Tecla 6 e dobra dupla no retalho 15×15 cm.',
      modoBancada
        ? 'Montar ombros, mangas na cava aberta e lateral contínua e provar no corpo (G7) antes das barras e da faixa frontal.'
        : 'Montar ombros, cava plana e lateral/sob-manga, com a técnica e margem do guia. Provar antes da faixa e das barras.',
    ],
    comandoRegistrarProva: 'registrar_prova_kimono',
  });

  return {
    schemaVersion: '2.0.0',
    modelo: 'kimono-drop-shoulder-faixa',
    statusMolde: e.demo ? AVISO_DEMO_KIMONO : STATUS_CONFERIDO_KIMONO,
    entradas: e,
    medidas,
    perfilTecido,
    perfilNivel,
    experienciaPerfil,
    politicasReserva,
    guiaAgulhaPorRegiao,
    planoValidacaoProgressiva,
    planoCorte,
    pecas,
    operationGraph: grafo.operationGraph,
    auditoriaIndependente,
    auditoriaDidatica,
    benchmarkFreeSewing,
    fmea,
    qualidade,
  };
}
