import { z } from 'zod';
import { FONTES_TECNICAS_SHORT } from '../../../fontes-tecnicas.mjs';
import { bezierCubica, caixa, comprimento, contorno, deslocar, distancia, meio, validarPoligono } from '../../../geometria.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE } from '../../../maquina.mjs';
import { NIVEIS, NIVEL_PADRAO, margensPorPapeis, normalizarNivel, obterPerfilNivel } from '../../../niveis.mjs';
import { identificarPerfilTecido } from '../../../tecidos.mjs';
import { auditarShortIndependente } from '../../audit/independent-auditor.mjs';
import { construirGrafoMontagemShortV2 } from '../../construction/shorts-operations.mjs';
import { EXPERIENCIAS, EXPERIENCIA_PADRAO, resolverPerfilExperiencia, resolverSelecaoAcabamento } from '../../domain/contracts.mjs';
import { CATALOGO_FONTES_V2 } from '../../methods/catalog.mjs';
import { gerarBenchmarkFreeSewingShorts } from '../../methods/freesewing-benchmarks.mjs';
import { auditarInicianteVirtual } from '../../pedagogy/virtual-beginner.mjs';
import { construirPlanoValidacaoProgressiva, RISCOS_TECIDO } from '../../pedagogy/validacao-progressiva.mjs';
import { avaliarPortoesShort, construirFmeaShort } from '../../quality/gates.mjs';
import { calcularGuiaAgulhaPorRegiao, construirPoliticasReservaShort } from '../../tolerance/reserve-engine.mjs';

const entre = (min, max) => z.number().finite().min(min).max(max);

export const AVISO_DEMO_SHORT = 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR';
export const STATUS_CONFERIDO_SHORT = 'PROTÓTIPO PARA PROVA FÍSICA (G6 PENDENTE · PROVA NO CORPO OBRIGATÓRIA)';
export const STATUS_BLOQUEADO_SHORT = 'BLOQUEADO POR FALHA DE ENGENHARIA — NÃO CORTAR';
export const ACABAMENTOS_INTERNOS_SHORT = ['padrao', 'medio', 'alta_costura'];
export const CONSTRUCOES_COS = ['cos_aplicado_reto', 'cos_integrado', 'cos_embutido_vala'];

const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());
const experienciaOpcionalSchema = z.enum(EXPERIENCIAS).optional();
const construcaoCosOpcionalSchema = z.enum(CONSTRUCOES_COS).optional();

export const medidasShortV2 = z.object({
  cinturaCm: entre(45, 175).describe('Volta do corpo na altura de uso do cós.'),
  quadrilCm: entre(60, 185).describe('Volta do ponto mais largo do quadril.'),
  coxaCm: entre(30, 110).describe('Volta de uma coxa na parte mais larga.'),
  alturaGanchoSentadaCm: entre(14, 45).describe('Distância vertical do topo do cós ao assento, medida no corpo sentado em cadeira dura.'),
  larguraElasticoCm: entre(1, 8).describe('Largura da faixa elástica, medida na transversal.'),
  comprimentoLateralDesejadoCm: entre(20, 65).optional()
    .describe('Comprimento lateral pronto desejado (do topo do cós à barra pronta).'),
  lateralPijamaCm: entre(18, 65).optional().describe('Opcional (referência de estilo): lateral pronta, do topo do cós à barra.'),
  entrepernaPijamaCm: entre(4, 40).optional().describe('Opcional (referência): entreperna da peça de referência (nunca reduz a altura do gancho em tecido plano).'),
  ganchoFrentePijamaCm: entre(16, 65).optional().describe('Opcional (referência): usado apenas para diagnóstico de conflito se peça de malha.'),
  ganchoCostasPijamaCm: entre(18, 75).optional().describe('Opcional (referência): usado apenas para diagnóstico de conflito se peça de malha.'),
  alturaCosPijamaCm: entre(1, 12).optional().describe('Altura acabada do cós da peça de referência.'),
  voltaCosPijamaEmRepousoCm: entre(35, 210).optional().describe('Volta do cós da referência com o elástico solto.'),
  voltaCosPijamaAbertoCm: entre(45, 220).optional().describe('Volta do cós da referência esticado liso.'),
  acrescimoLateralCm: entre(-12, 15).default(0).describe('Variação de comprimento na barra (translada apenas a barra preservando gancho, quadril e cós).'),
  folgaQuadrilCm: entre(6, 30).default(12).describe('Folga no quadril em tecido plano sem elastano (padrão +12 cm para movimento e sentar).'),
  folgaAberturaCm: entre(5, 22).default(7.5).describe('Folga da abertura da cintura sobre o maior contorno entre cintura e quadril para vestir sem zíper.'),
  folgaCoxaCm: entre(6, 30).default(12).describe('Folga mínima na circunferência da coxa em tecido plano.'),
  folgaDinamicaSentarCm: entre(1.8, 5.0).default(2.2).describe('Folga vertical mínima somada à altura sentada para sentar em tecido plano sem repuxar na virilha.'),
  folgaCanalMm: entre(2, 7).default(3).describe('Espaço livre além da largura do elástico dentro do canal, em mm.'),
  construcaoCos: construcaoCosOpcionalSchema
    .describe('Construção do cós: cos_aplicado_reto (padrão c/ tira +7 cm de reserva), cos_integrado (canal dobrado no próprio corpo sem tira) ou cos_embutido_vala (nível avançado).'),
  experiencia: experienciaOpcionalSchema
    .describe('Experiência da costureira (iniciante padrão, intermediario ou experiente). Iniciante ativa modo de segurança obrigatório mesmo em acabamentos sofisticados.'),
  desativarReservaLateral: z.boolean().default(false).describe('Permitido apenas para perfil experiente.'),
  tipoTecidoReferencia: z.enum(['plano', 'malha', 'desconhecido']).default('desconhecido'),
  modoReferencia: z.enum(['apenas_estilo_comprimento', 'estrito']).default('apenas_estilo_comprimento'),
  demo: z.boolean().default(false).describe('Marca a saída como DEMONSTRAÇÃO — NÃO USAR PARA CORTAR.'),
  tecido: z.string().trim().min(1).max(200).default('Viscose plana sem elasticidade'),
  riscoTecido: z.enum(RISCOS_TECIDO).default('medio').describe('Risco/custo do tecido: baixo_teste, medio ou alto_caro_unico (exige toile prévio).'),
  sequenciaMontagem: z.enum(['tubos_primeiro', 'ganchos_primeiro']).default('tubos_primeiro')
    .describe('Ordem de montagem: tubos_primeiro (perna dentro da perna) ou ganchos_primeiro (borboleta na mesa plana).'),
  preLavado: z.boolean().default(false).describe('Indica se o tecido já foi pré-lavado, seco e passado antes de cortar.'),
  larguraUtilTecidoCm: entre(70, 280).optional().describe('Largura útil confirmada entre ourelas, em cm.'),
  nivel: nivelOpcionalSchema
    .describe('Sofisticação de acabamento: iniciante (simples+zigue-zague 3 pontinhos), intermediario (Francesa nas pernas) ou avancado (Francesa + Viés Hong Kong + Cós Embutido).'),
  acabamentoInterno: nivelOpcionalSchema.describe('Alias legado opcional para nivel.'),
}).strict();

const PAPEIS_BORDAS_SHORT = Object.freeze({
  cintura: 'acabamento_borda',
  gancho: 'curva_fechada',
  interna: 'reta_estrutural',
  lateral: 'reta_estrutural',
  barra: 'barra',
});

const TOLERANCIA = 0.2;
const mm = c => 10 * c;
const cm = valor => Math.round(valor) / 10;
const fmt = valor => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const curva = (...pontos) => [pontos[0], ...bezierCubica(...pontos, 24)];
const juntar = (a, b) => [...a, ...b.slice(1)];

function ajustar(min, max, alvo, medir, erro) {
  if (max <= min) throw new Error(erro);
  const inferior = medir(min);
  const superior = medir(max);
  const sinal = Math.sign(superior - inferior);
  if (!sinal || (alvo - inferior) * sinal < 0 || (alvo - superior) * sinal > 0) throw new Error(erro);
  for (let i = 0; i < 30; i++) {
    const valor = (min + max) / 2;
    if ((medir(valor) - alvo) * sinal < 0) min = valor;
    else max = valor;
  }
  return (min + max) / 2;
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

/**
 * Gera polígono externo de corte ou margem técnica mantendo a linha nominal intacta,
 * aparando eventual bico agudo na ponta do gancho e rebatendo a dobra da barra.
 */
function gerarContornoExternoPeca(linha, alturaBarraY, pontaX, lado, margensAresta, margemPonta, barraTotalMm) {
  const margem = contorno(linha, margensAresta, lado);
  const topo = recortar(recortar(margem, 0, pontaX + margemPonta), 1, alturaBarraY);
  const indice = topo.findIndex((p, i) => Math.abs(p[1] - alturaBarraY) < 1e-3 && Math.abs(topo[(i + 1) % topo.length][1] - alturaBarraY) < 1e-3);
  const yRef = alturaBarraY - barraTotalMm;
  const xs = topo.flatMap((b, i) => {
    const a = topo.at(i - 1);
    return (a[1] > yRef) !== (b[1] > yRef) ? [meio(a, b, (yRef - a[1]) / (b[1] - a[1]))[0]] : [];
  }).sort((a, b) => b - a);
  if (indice < 0 || xs.length !== 2) throw new Error(`${lado}: a margem da barra não pôde ser rebatida.`);
  topo.splice(indice + 1, 0, ...xs.map(x => [x, alturaBarraY + barraTotalMm]));
  validarPoligono(topo, `${lado} / contorno externo`);
  return topo;
}

/**
 * Para Cós Integrado, substitui a borda superior (vértices 0..lenCintura-1) do polígono de corte
 * pela extensão dobrada do canal de elástico (canal + 12 mm de dobra interna acima da linha da cintura).
 */
function aplicarExtensaoCosIntegradoNoCorte(corteBase, cintura, alturaExtensaoMm) {
  const nCin = cintura.length;
  const pIni = corteBase[0];
  const pFim = corteBase[nCin - 1];
  const topoEstendido = [
    [pIni[0], cintura[0][1] - alturaExtensaoMm],
    ...cintura.slice(1, -1).map(([x, y]) => [x, y - alturaExtensaoMm]),
    [pFim[0], cintura.at(-1)[1] - alturaExtensaoMm],
  ];
  const novo = [
    ...topoEstendido,
    ...corteBase.slice(nCin),
  ];
  validarPoligono(novo, 'corte / cos_integrado');
  return novo;
}

function pique(caminho, d, sentido, comprimentoPique = 6) {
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

/**
 * Traça a borda superior (cintura) com chegada a 90° nas extremidades (tangente horizontal em x=0 e x=xCentro)
 * garantindo inclinação suave compatível com cós reto e ausência de bicos.
 */
function tracarCinturaAnatomica(larguraAlvoMm, desnivelCentroMm) {
  const x = ajustar(larguraAlvoMm * 0.85, larguraAlvoMm * 1.05, larguraAlvoMm, w => {
    const c = curva([0, 0], [0.35 * w, 0], [0.65 * w, desnivelCentroMm], [w, desnivelCentroMm]);
    return comprimento(c);
  }, 'Largura da cintura incompatível com o desnível configurado.');
  return curva([0, 0], [0.35 * x, 0], [0.65 * x, desnivelCentroMm], [x, desnivelCentroMm]);
}

/**
 * Traça o gancho em J anatômico baseado em Aldrich (6th Ed. pp. 166–169) + Palmer & Alto:
 * parte perpendicular da cintura no Centro Frente/Costas, passa pela linha do quadril e curva suavemente
 * até chegar horizontalmente na ponta da forquilha (garantindo truing ~180° na cruz da entreperna).
 */
function tracarGanchoAnatomico({
  frente,
  cinturaFim,
  wQuadrilMm,
  yQuadrilMm,
  pontaXMm,
  nivelGanchoYMm,
}) {
  const [xTopo, yTopo] = cinturaFim;
  // Linha superior do gancho (da cintura até próximo da curva):
  // Frente desce quase vertical; Costas inclina suavemente para dentro (em direção à lateral, isto é, x menor em nosso sistema onde lateral=0) para dar reserva de sentar.
  const yCurvaInicio = yQuadrilMm + (nivelGanchoYMm - yQuadrilMm) * (frente ? 0.18 : 0.12);
  const xQuadrilReal = frente ? Math.max(xTopo, wQuadrilMm) : Math.min(wQuadrilMm, xTopo);
  const segSuperior = curva(
    [xTopo, yTopo],
    [xTopo, yTopo + (yQuadrilMm - yTopo) * 0.45],
    [xQuadrilReal, yQuadrilMm - (yQuadrilMm - yTopo) * 0.30],
    [xQuadrilReal, yCurvaInicio],
  );

  const extensao = pontaXMm - xQuadrilReal;
  const alturaCurva = nivelGanchoYMm - yCurvaInicio;
  // Curva em J com tangente vertical em cima e horizontal na ponta (x -> pontaXMm, y = nivelGanchoYMm)
  const fatorCurvaX = frente ? 0.46 : 0.56;
  const fatorCurvaY = frente ? 0.68 : 0.72;
  const segCurva = curva(
    [xQuadrilReal, yCurvaInicio],
    [xQuadrilReal, yCurvaInicio + alturaCurva * fatorCurvaY],
    [xQuadrilReal + extensao * fatorCurvaX, nivelGanchoYMm],
    [pontaXMm, nivelGanchoYMm],
  );
  return juntar(segSuperior, segCurva);
}

/**
 * Traça a entreperna da ponta do gancho até a boca da perna com saída vertical suave (truing ~180° na cruz).
 */
function tracarEntreperna(pontaXMm, nivelGanchoYMm, alturaBarraYMm, bocaInternaXMm) {
  const dy = alturaBarraYMm - nivelGanchoYMm;
  const dx = pontaXMm - bocaInternaXMm;
  const p0 = [pontaXMm, nivelGanchoYMm];
  const p3 = [bocaInternaXMm, alturaBarraYMm];
  const p1 = [pontaXMm - dx * 0.08, nivelGanchoYMm + dy * 0.42];
  const p2 = [bocaInternaXMm + dx * 0.04, nivelGanchoYMm + dy * 0.78];
  return curva(p0, p1, p2, p3);
}

/**
 * Lateral vertical estável alinhada ao fio (leve modelagem no quadril de 2 mm, mantendo paralelismo à ourela).
 */
function tracarLateral(alturaBarraYMm) {
  return curva([0, 0], [0, alturaBarraYMm * 0.35], [-2, alturaBarraYMm * 0.70], [-2, alturaBarraYMm]);
}

function construirPecaShortV2({
  lado,
  cintura,
  gancho,
  lateralPts,
  interna,
  pontaX,
  politicasReserva,
  perfilNivel,
  construcaoCos,
  alturaExtensaoIntegradoMm,
}) {
  const alturaBarra = lateralPts.at(-1)[1];
  const barra = [interna.at(-1), lateralPts.at(-1)];
  const linha = [...juntar(juntar(cintura, gancho), interna), ...lateralPts.slice(1).reverse()];

  // 1. Margem Técnica (para aparar apenas após G7)
  // Usa 10 mm na barra dentro de contorno() antes de recortar e rebater a altura real da barra, evitando autointerseção em pernas curtas.
  const margensTecnicas = [
    ...Array(cintura.length - 1).fill(politicasReserva.cintura.margemTecnicaMm),
    ...Array(gancho.length - 1).fill(politicasReserva.gancho.margemTecnicaMm),
    ...Array(interna.length - 1).fill(politicasReserva.interna.margemTecnicaMm),
    10,
    ...Array(lateralPts.length - 1).fill(politicasReserva.lateral.margemTecnicaMm),
  ];
  const margemPontaTec = Math.max(politicasReserva.gancho.margemTecnicaMm, politicasReserva.interna.margemTecnicaMm);
  const margemTecnica = gerarContornoExternoPeca(
    linha, alturaBarra, pontaX, `${lado} (margem técnica)`,
    margensTecnicas, margemPontaTec, politicasReserva.barra.margemTecnicaMm,
  );

  // 2. Corte Final com Reserva de Segurança do Iniciante
  const margensCorte = [
    ...Array(cintura.length - 1).fill(politicasReserva.cintura.distanciaTotalCorteMm),
    ...Array(gancho.length - 1).fill(politicasReserva.gancho.distanciaTotalCorteMm),
    ...Array(interna.length - 1).fill(politicasReserva.interna.distanciaTotalCorteMm),
    10,
    ...Array(lateralPts.length - 1).fill(politicasReserva.lateral.distanciaTotalCorteMm),
  ];
  const margemPontaCorte = Math.max(politicasReserva.gancho.distanciaTotalCorteMm, politicasReserva.interna.distanciaTotalCorteMm);
  let corte = gerarContornoExternoPeca(
    linha, alturaBarra, pontaX, lado,
    margensCorte, margemPontaCorte, politicasReserva.barra.distanciaTotalCorteMm,
  );

  if (construcaoCos === 'cos_integrado') {
    corte = aplicarExtensaoCosIntegradoNoCorte(corte, cintura, alturaExtensaoIntegradoMm);
  }

  const meioEntreperna = comprimento(interna) / 2;
  const compPique = perfilNivel.usaFrancesa ? 3 : 5;
  const ysCorte = corte.map(p => p[1]);
  const yMin = Math.min(...ysCorte);
  const yMax = Math.max(...ysCorte);
  const hPeca = yMax - yMin;
  const xFio = Math.min(95, barra[0][0] * 0.34);
  const yTitulo = yMin + Math.min(130, hPeca * 0.32);
  const yFioIni = Math.max(yTitulo + 42, yMin + 170);
  const yFioFim = Math.max(yFioIni + 65, yMax - 55);

  const temReserva = politicasReserva.lateral.reservaAjusteMm > 0 || politicasReserva.barra.reservaAjusteMm > 0;
  const marcas = [
    ...(temReserva ? [{ tipo: 'margemTecnica', pontos: [...margemTecnica, margemTecnica[0]] }] : []),
    ...[cintura, gancho, lateralPts, interna].map(pontos => ({ tipo: 'costura', pontos })),
    { tipo: 'dobra', pontos: barra },
    ...(construcaoCos === 'cos_integrado' ? [{ tipo: 'dobra', pontos: cintura }] : []),
    { tipo: 'fio', pontos: [[xFio, yFioIni], [xFio, yFioFim]] },
    pique(lateralPts, alturaBarra * 0.32, -1, compPique),
    pique(interna, meioEntreperna - 3, 1, compPique),
    pique(interna, meioEntreperna + 3, 1, compPique),
  ];

  const temReservaLateral = politicasReserva.lateral.reservaAjusteMm > 0;
  const subtituloLinhas = [
    `Cortar 2 em espelho · ${perfilNivel.rotuloCurto}`,
    temReservaLateral
      ? `Linha externa: corte c/ reserva (Lat ${fmt(politicasReserva.lateral.distanciaTotalCorteMm / 10)} cm · Barra ${fmt(politicasReserva.barra.distanciaTotalCorteMm / 10)} cm)`
      : `Margens: Lat ${fmt(politicasReserva.lateral.margemTecnicaMm / 10)} cm · Gancho ${fmt(politicasReserva.gancho.margemTecnicaMm / 10)} cm · Barra ${fmt(politicasReserva.barra.margemTecnicaMm / 10)} cm`,
    temReservaLateral
      ? 'Linha tracejada: costura nominal de prova (aparar reserva só após provar)'
      : 'Linha tracejada: costura nominal',
  ];

  return {
    id: lado[0],
    nome: lado,
    quantidade: 'Corte 2 em espelho',
    margensMm: {
      lateral: politicasReserva.lateral.distanciaTotalCorteMm,
      interna: politicasReserva.interna.distanciaTotalCorteMm,
      gancho: politicasReserva.gancho.distanciaTotalCorteMm,
      cintura: construcaoCos === 'cos_integrado' ? alturaExtensaoIntegradoMm : politicasReserva.cintura.distanciaTotalCorteMm,
      barra: politicasReserva.barra.distanciaTotalCorteMm,
      tecnicaLateral: politicasReserva.lateral.margemTecnicaMm,
      tecnicaInterna: politicasReserva.interna.margemTecnicaMm,
      tecnicaBarra: politicasReserva.barra.margemTecnicaMm,
      reservaLateral: politicasReserva.lateral.reservaAjusteMm,
      reservaInterna: politicasReserva.interna.reservaAjusteMm,
      reservaBarra: politicasReserva.barra.reservaAjusteMm,
    },
    linha,
    margemTecnica,
    corte,
    marcas,
    bordas: { cintura, gancho, lateral: lateralPts, interna, barra },
    texto: [
      { x: 34, y: yTitulo, linhas: [lado.toUpperCase(), ...subtituloLinhas] },
      { x: xFio + 5, y: yFioIni + 14, linhas: ['SENTIDO DO FIO', 'Paralelo à ourela', '(medir 2 pontas iguais)'] },
    ],
  };
}

function detectarConflitosEntrada(m, profundidadeVerticalAlvoMm, aberturaTotalMm) {
  const conflitos = [];
  if (m.voltaCosPijamaAbertoCm !== undefined && m.voltaCosPijamaEmRepousoCm !== undefined &&
      m.voltaCosPijamaAbertoCm < m.voltaCosPijamaEmRepousoCm) {
    throw new Error('A volta do cós aberto é menor que a volta em repouso. Confira em que estado mediu cada valor.');
  }
  const refGanchoPresente = m.ganchoFrentePijamaCm !== undefined || m.ganchoCostasPijamaCm !== undefined || m.entrepernaPijamaCm !== undefined;
  if (refGanchoPresente) {
    const ganchoRefF = m.ganchoFrentePijamaCm ?? null;
    const entRef = m.entrepernaPijamaCm ?? null;
    const latRef = m.lateralPijamaCm ?? null;
    const difRef = (latRef !== null && entRef !== null) ? (latRef - entRef) : null;
    const difModelo = profundidadeVerticalAlvoMm / 10;
    const temDivergencia = (difRef !== null && difRef < m.alturaGanchoSentadaCm + 1.5) ||
      (ganchoRefF !== null && ganchoRefF < m.alturaGanchoSentadaCm + 4) ||
      m.tipoTecidoReferencia === 'malha';
    if (temDivergencia) {
      const bloqueante = m.modoReferencia === 'estrito';
      conflitos.push({
        codigo: 'REFERENCIA_INCOMPATIVEL_COM_TECIDO_PLANO',
        bloqueante,
        mensagem: `Peça de referência (${m.tipoTecidoReferencia === 'malha' ? 'malha' : 'pijama/referência'}) apresenta altura até gancho (${difRef !== null ? fmt(difRef) + ' cm' : 'N/A'}) ou arco de gancho incompatível com tecido plano sem elastano (mínimo anatômico ${fmt(difModelo)} cm para sentar).`,
        acaoRecomendada: bloqueante
          ? 'Troque modoReferencia para apenas_estilo_comprimento para modelar a anatomia em tecido plano preservando apenas o comprimento desejado.'
          : 'O motor v2 preservou apenas o comprimento lateral desejado e recalculou o gancho e a cintura pelo bloco anatômico de tecido plano.',
      });
    }
  }
  if (aberturaTotalMm < mm(m.quadrilCm) + 50) {
    conflitos.push({
      codigo: 'ABERTURA_NAO_PASSA_QUADRIL',
      bloqueante: true,
      mensagem: `Abertura do cós (${fmt(cm(aberturaTotalMm))} cm) precisa superar o quadril (${fmt(m.quadrilCm)} cm) em pelo menos 5 cm para vestir sem zíper.`,
      acaoRecomendada: 'Aumente folgaAberturaCm para >= 6 cm.',
    });
  }
  return conflitos;
}

function construirSeparacaoMedidasV2(m, medidas, corpoLateralMm, larguraCorpoMm, politicasReserva) {
  const temRef = m.lateralPijamaCm !== undefined || m.entrepernaPijamaCm !== undefined || m.ganchoFrentePijamaCm !== undefined;
  const alturaCosRef = temRef ? (m.alturaCosPijamaCm ?? 2) : null;
  const pontoDePartidaElasticoCm = Math.round((m.cinturaCm * 0.88 + 4) * 10) / 10;
  return {
    corpoCm: {
      cinturaCm: m.cinturaCm,
      quadrilCm: m.quadrilCm,
      coxaCm: m.coxaCm,
      alturaGanchoSentadaCm: m.alturaGanchoSentadaCm,
      definicaoGanchoSentada: 'Distância vertical medida na lateral do corpo sentado em cadeira dura, do topo do cós até o assento (não é o comprimento curvo do gancho).',
    },
    referenciaRoupaCm: temRef
      ? {
          usadaComoEstilo: true,
          imposicaoNoGancho: false,
          lateralTotalCm: m.lateralPijamaCm ?? null,
          corpoAbaixoDoCosCm: m.lateralPijamaCm !== undefined ? Math.round((m.lateralPijamaCm - alturaCosRef) * 10) / 10 : null,
          alturaCosCm: alturaCosRef,
          entrepernaCm: m.entrepernaPijamaCm ?? null,
          ganchoFrenteComCosCm: m.ganchoFrentePijamaCm ?? null,
          ganchoCostasComCosCm: m.ganchoCostasPijamaCm ?? null,
          voltaCosEmRepousoCm: m.voltaCosPijamaEmRepousoCm ?? null,
          voltaCosAbertoCm: m.voltaCosPijamaAbertoCm ?? null,
        }
      : {
          usadaComoEstilo: false,
          imposicaoNoGancho: false,
          observacao: 'Modelado diretamente pelas medidas do corpo (bloco Aldrich + benchmark FreeSewing).',
        },
    folgasCm: {
      folgaQuadrilCm: m.folgaQuadrilCm,
      folgaCoxaCm: m.folgaCoxaCm,
      folgaDinamicaSentarCm: m.folgaDinamicaSentarCm,
      folgaAberturaSobreQuadrilCm: medidas.folgaPassagemQuadrilCm,
      passaPeloQuadril: medidas.folgaPassagemQuadrilCm >= 5,
      tecidoParaFranzirNaCinturaCm: medidas.tecidoParaFranzirNaCinturaCm,
      folgaCanalMm: m.folgaCanalMm,
    },
    roupaProntaCm: {
      lateralProntaCm: medidas.lateralProntaCm,
      lateralAbaixoDoCosCm: cm(corpoLateralMm),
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
      experiencia: medidas.experiencia,
      construcaoCos: medidas.construcaoCos,
      margemTecnicaLateralCm: politicasReserva.lateral.margemTecnicaMm / 10,
      reservaAjusteLateralCm: politicasReserva.lateral.reservaAjusteMm / 10,
      corteTotalLateralCm: politicasReserva.lateral.distanciaTotalCorteMm / 10,
      margemLateralEntrepernaCm: politicasReserva.interna.distanciaTotalCorteMm / 10,
      margemGanchoCm: politicasReserva.gancho.distanciaTotalCorteMm / 10,
      margemCinturaCm: politicasReserva.cintura.distanciaTotalCorteMm / 10,
      margemBarraCm: politicasReserva.barra.distanciaTotalCorteMm / 10,
      frente: { quantidade: 2, orientacao: 'espelho (esquerda e direita)' },
      costas: { quantidade: 2, orientacao: 'espelho (esquerda e direita)' },
      tiraCos: medidas.construcaoCos === 'cos_integrado'
        ? {
            quantidade: 0,
            observacao: 'Cós integrado no próprio corpo (sem tira separada).',
            larguraCorteCm: 0,
            comprimentoCorteCm: 0,
            reservaComprimentoCm: 0,
          }
        : {
            quantidade: 1,
            larguraCorteCm: medidas.larguraTiraCosCm,
            comprimentoCorteCm: medidas.comprimentoTiraCosCm,
            comprimentoNominalSemReservaCm: medidas.comprimentoTiraCosNominalCm,
            reservaComprimentoCm: politicasReserva.tira_cos.reservaCorteMm / 10,
          },
      viesHongKong: medidas.viesHongKongGancho,
      elasticoSeparado: {
        larguraCm: m.larguraElasticoCm,
        referenciaRepousoPijamaCm: m.voltaCosPijamaEmRepousoCm ?? null,
        pontoDePartidaProvaCm: pontoDePartidaElasticoCm,
        regra: `Não corte no chute: passe o elástico no canal, vista o shorts, teste a passagem pelo quadril (${fmt(cm(larguraCorpoMm))} cm) e ajuste no corpo antes de cortar.`,
      },
    },
  };
}

function calcularEncaixeTecidoV2(pecas, medidas, larguraUtilInformadaCm) {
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

  let faixasAlturaMm;
  let disposicao;
  let alertaTecidoEstreito = null;
  if (duasPernasLarguraMm <= larguraUtilMm) {
    faixasAlturaMm = Math.max(fBox.hMm, cBox.hMm) + folgaCorteMm;
    disposicao = 'Todas as 4 peças (2 Frentes + 2 Costas com reservas) lado a lado na mesma faixa de largura.';
  } else if (umParLarguraMm <= larguraUtilMm) {
    faixasAlturaMm = 2 * Math.max(fBox.hMm, cBox.hMm) + 2 * folgaCorteMm;
    disposicao = 'Duas faixas de altura: um par (Frente + Costas com reservas) por faixa.';
  } else if (Math.max(fBox.wMm, cBox.wMm) <= larguraUtilMm) {
    faixasAlturaMm = 4 * Math.max(fBox.hMm, cBox.hMm) + 4 * folgaCorteMm;
    disposicao = 'Quatro faixas empilhadas (1 peça por faixa) mantendo TODAS as reservas de segurança.';
    alertaTecidoEstreito = `Tecido estreito (${larguraUtilCm} cm < ${cm(umParLarguraMm)} cm para 1 par lado a lado): as reservas de iniciante foram PRESERVADAS integralmente (nunca removidas silenciosamente). Será necessário mais comprimento linear ou tecido mais largo.`;
  } else {
    throw new Error(`Largura útil de ${larguraUtilCm} cm não comporta nem 1 peça individual com reservas (${cm(Math.max(fBox.wMm, cBox.wMm))} cm).`);
  }

  let alturaCosMm = 0;
  let cosCabeNaLargura = true;
  if (medidas.construcaoCos !== 'cos_integrado') {
    const tiraLargMm = mm(medidas.larguraTiraCosCm);
    const tiraCompMm = mm(medidas.comprimentoTiraCosCm);
    cosCabeNaLargura = tiraCompMm <= larguraUtilMm;
    alturaCosMm = cosCabeNaLargura ? tiraLargMm + folgaCorteMm : 2 * (tiraLargMm + folgaCorteMm);
  }
  const consumoLinearCm = Math.ceil((faixasAlturaMm + alturaCosMm + 30) / 10);
  return {
    larguraUtilCm,
    larguraConfirmada,
    observacaoLargura: larguraConfirmada
      ? 'Calculado sobre a largura útil confirmada entre ourelas (já incluindo reservas de segurança).'
      : 'Largura útil estimada sobre 140 cm úteis padrão (já inclui reservas de segurança e sobra da tira do cós).',
    disposicao,
    alertaTecidoEstreito,
    cosNaLargura: cosCabeNaLargura,
    consumoMinimoComMargemCm: consumoLinearCm,
  };
}

function construirAcabamentosV2(entradas, perfilNivel, finishSelection) {
  const cosDesc = finishSelection.cinturaCos === 'cos_integrado'
    ? 'Cós integrado dobrado no próprio corpo (sem tira separada para cortar ou emendar).'
    : (finishSelection.cinturaCos === 'cos_embutido_vala'
        ? 'Cós embutido na vala (+3 mm na dobra interna; medido sobre o corpo montado com reserva antes de fechar).'
        : 'Cós reto dobrado aplicado com +7,0 cm de reserva na tira (medido no short montado antes de fechar o anel).');
  return {
    nivel: perfilNivel.id,
    acabamentoInterno: perfilNivel.aliasLegado,
    tecidoAlvo: entradas.tecido,
    maquina: {
      pontoPrincipal: 'Prova reversível: Ponto reto 3,8–4,0 mm (Tecla 1) na linha nominal. Definitivo pós-prova: Ponto reto 2,0–2,4 mm.',
      acabamentoRecomendado: finishSelection.costurasRetas === 'francesa'
        ? `Costura Francesa (1,5 cm) nas pernas APÓS aprovar a prova + ${finishSelection.curvasFechadas === 'vies_hong_kong' ? 'Viés Hong Kong 45° no gancho' : 'Tecla 6 (Zigue-Zague 3 Pontinhos) no gancho'} + ${cosDesc}`
        : `Costura simples + Tecla 6 (Zigue-Zague 3 Pontinhos 4,0 × 1,0 mm) APÓS aprovar a prova e aparar reserva + ${cosDesc}`,
      alternativa: 'Na viscose fina, você pode optar por Costura Francesa nas retas das pernas mesmo sendo iniciante, após validar o ajuste na prova em ponto longo.',
    },
    mao: {
      pontoPrincipal: 'Alinhavo opcional na prova; costura definitiva feita 100% na Singer HD6805C.',
      acabamentoRecomendado: 'Sem costura manual estrutural obrigatória.',
      alternativa: 'Ponto invisível interno opcional na dobra do cós embutido.',
    },
    recomendacao: `Experiência ${entradas.experiencia ?? 'iniciante'} + acabamento ${perfilNivel.rotuloCurto}. Nenhuma margem ou reserva é aparada antes da prova física (G7).`,
  };
}

export function modelarShortV2(entradas, opcoes = {}) {
  const mBruto = medidasShortV2.parse(entradas);
  const nivelResolvido = mBruto.nivel ?? mBruto.acabamentoInterno ?? NIVEL_PADRAO;
  const perfilNivel = obterPerfilNivel(nivelResolvido);
  const experienciaPerfil = resolverPerfilExperiencia(mBruto.experiencia ?? EXPERIENCIA_PADRAO);
  const construcaoCos = mBruto.construcaoCos ?? (perfilNivel.cosEmbutido ? 'cos_embutido_vala' : 'cos_aplicado_reto');
  const finishSelection = resolverSelecaoAcabamento(perfilNivel.id, construcaoCos);
  const perfilTecido = identificarPerfilTecido(mBruto.tecido);

  const m = {
    ...mBruto,
    nivel: perfilNivel.id,
    acabamentoInterno: perfilNivel.aliasLegado,
    experiencia: experienciaPerfil.id,
    construcaoCos,
  };

  const mCfg = margensPorPapeis(perfilNivel.id, PAPEIS_BORDAS_SHORT);
  const politicasReserva = construirPoliticasReservaShort({
    experienciaPerfil,
    mCfg,
    construcaoCos,
    desativarReservaLateral: m.desativarReservaLateral,
  });

  const cosMm = mm(m.larguraElasticoCm) + m.folgaCanalMm;
  const profundidadeVerticalAlvoMm = mm(m.alturaGanchoSentadaCm + m.folgaDinamicaSentarCm);
  const aberturaTotalMm = mm(Math.max(m.cinturaCm, m.quadrilCm) + m.folgaAberturaCm);

  const conflitosEntrada = detectarConflitosEntrada(m, profundidadeVerticalAlvoMm, aberturaTotalMm);
  if (conflitosEntrada.some(c => c.bloqueante)) {
    const msg = conflitosEntrada.filter(c => c.bloqueante).map(c => c.mensagem).join(' ');
    throw new Error(msg);
  }

  // Comprimento lateral pronto desejado (desacoplado do gancho!)
  const lateralDesejadaBaseCm = m.comprimentoLateralDesejadoCm ?? m.lateralPijamaCm ?? (Math.round((m.alturaGanchoSentadaCm + m.folgaDinamicaSentarCm + 10) * 10) / 10);
  const lateralTotalMm = mm(lateralDesejadaBaseCm + m.acrescimoLateralCm);
  const corpoLateralMm = construcaoCos === 'cos_integrado' ? lateralTotalMm : (lateralTotalMm - cosMm);
  const nivelGanchoYMm = construcaoCos === 'cos_integrado' ? profundidadeVerticalAlvoMm : (profundidadeVerticalAlvoMm - cosMm);
  const quedaEntrepernaMm = corpoLateralMm - nivelGanchoYMm;
  if (quedaEntrepernaMm < 40) {
    throw new Error(`Comprimento lateral (${cm(lateralTotalMm)} cm) insuficiente abaixo da linha do gancho (${cm(profundidadeVerticalAlvoMm)} cm) para formar a perna.`);
  }

  // Dimensões anatômicas de quadril, saídas de gancho (Aldrich 6th Ed. pp. 166–169) e verificação da coxa
  const larguraCorpoMm = mm(m.quadrilCm);
  const meioQuadrilMoldeMm = mm(m.quadrilCm + m.folgaQuadrilCm) / 2;
  const wQuadFMm = meioQuadrilMoldeMm * 0.48;
  const wQuadCMm = meioQuadrilMoldeMm * 0.52;
  const yQuadrilMm = nivelGanchoYMm * 0.68;

  // Saída de gancho base Aldrich (1/16 quadril - 4 mm frente (~58-62 mm); 1.85x costas (~110-115 mm))
  let saidaFrenteMm = Math.max(46, (larguraCorpoMm / 16) - 4);
  let saidaCostasMm = saidaFrenteMm * 1.85;

  // Garante que a largura real na coxa (wQuad + saída - pequeno afunilamento até 45 mm abaixo) atenda coxa + folgaCoxa
  const coxaAlvoMm = mm(m.coxaCm + m.folgaCoxaCm);
  const larguraBrutaNoGanchoMm = (wQuadFMm + saidaFrenteMm) + (wQuadCMm + saidaCostasMm);
  if (larguraBrutaNoGanchoMm < coxaAlvoMm + 16) {
    const extra = (coxaAlvoMm + 16) - larguraBrutaNoGanchoMm;
    saidaFrenteMm += extra * 0.35;
    saidaCostasMm += extra * 0.65;
  }

  const pontaFrenteX = wQuadFMm + saidaFrenteMm;
  const pontaCostasX = wQuadCMm + saidaCostasMm;

  // Afunilamento suave proporcional à altura da perna (evita ângulos agudos em pernas curtas)
  const bocaFrenteX = Math.max(wQuadFMm + 10, pontaFrenteX - Math.min(28, saidaFrenteMm * 0.42, quedaEntrepernaMm * 0.25));
  const bocaCostasX = Math.max(wQuadCMm + 16, pontaCostasX - Math.min(40, saidaCostasMm * 0.38, quedaEntrepernaMm * 0.35));

  const lateralComum = tracarLateral(corpoLateralMm);
  const desnivelFrenteMm = 6; // Leve queda anatômica +6 mm (+Y p/ baixo)
  const desnivelCostasMm = construcaoCos === 'cos_integrado' ? -18 : -28; // Elevação traseira suave -2,8 cm (sem rampa extrema!)
  const aberturaFrenteAlvo = aberturaTotalMm / 2 * 0.485;
  const aberturaCostasAlvo = aberturaTotalMm / 2 * 0.515;

  const cinturaFrente = tracarCinturaAnatomica(aberturaFrenteAlvo, desnivelFrenteMm);
  const cinturaCostas = tracarCinturaAnatomica(aberturaCostasAlvo, desnivelCostasMm);

  const ganchoFrente = tracarGanchoAnatomico({
    frente: true,
    cinturaFim: cinturaFrente.at(-1),
    wQuadrilMm: wQuadFMm,
    yQuadrilMm,
    pontaXMm: pontaFrenteX,
    nivelGanchoYMm,
  });
  const ganchoCostas = tracarGanchoAnatomico({
    frente: false,
    cinturaFim: cinturaCostas.at(-1),
    wQuadrilMm: wQuadCMm,
    yQuadrilMm,
    pontaXMm: pontaCostasX,
    nivelGanchoYMm,
  });

  const internaFrente = tracarEntreperna(pontaFrenteX, nivelGanchoYMm, corpoLateralMm, bocaFrenteX);
  const internaCostas = tracarEntreperna(pontaCostasX, nivelGanchoYMm, corpoLateralMm, bocaCostasX);

  // Equaliza exatamente o comprimento das entrepernas (Frente = Costas dentro de 0,1 mm) ajustando levemente a curvatura da boca das Costas se necessário
  const lenIntF = comprimento(internaFrente);
  const bocaCostasAjustadaX = ajustar(bocaCostasX - 25, bocaCostasX + 25, lenIntF, x =>
    comprimento(tracarEntreperna(pontaCostasX, nivelGanchoYMm, corpoLateralMm, x)),
  'Não foi possível igualar o comprimento das entrepernas.');
  const internaCostasFinal = tracarEntreperna(pontaCostasX, nivelGanchoYMm, corpoLateralMm, bocaCostasAjustadaX);

  const alturaExtensaoIntegradoMm = cosMm + 12;

  const pecas = [
    construirPecaShortV2({
      lado: 'Frente',
      cintura: cinturaFrente,
      gancho: ganchoFrente,
      lateralPts: lateralComum,
      interna: internaFrente,
      pontaX: pontaFrenteX,
      politicasReserva,
      perfilNivel,
      construcaoCos,
      alturaExtensaoIntegradoMm,
    }),
    construirPecaShortV2({
      lado: 'Costas',
      cintura: cinturaCostas,
      gancho: ganchoCostas,
      lateralPts: lateralComum,
      interna: internaCostasFinal,
      pontaX: pontaCostasX,
      politicasReserva,
      perfilNivel,
      construcaoCos,
      alturaExtensaoIntegradoMm,
    }),
  ];

  const compGanchoF = comprimento(ganchoFrente);
  const compGanchoC = comprimento(ganchoCostas);
  const compLat = comprimento(lateralComum);
  const compInt = comprimento(internaFrente);
  const compCinTotal = 2 * (comprimento(cinturaFrente) + comprimento(cinturaCostas));

  const larguraTiraCosMm = construcaoCos === 'cos_integrado'
    ? 0
    : (2 * (cosMm + mCfg.cintura) + (construcaoCos === 'cos_embutido_vala' ? 3 : 0));
  const comprimentoNominalTiraCosMm = compCinTotal + 2 * mCfg.cintura;
  const comprimentoTiraCosComReservaMm = construcaoCos === 'cos_integrado'
    ? 0
    : (comprimentoNominalTiraCosMm + politicasReserva.tira_cos.reservaCorteMm);

  const compTiraVies = Math.ceil(cm(compGanchoF + compGanchoC + 2 * (construcaoCos === 'cos_integrado' ? 0 : cosMm)) + 10);
  const viesHongKongGancho = perfilNivel.requerViesCurva
    ? {
        larguraCorteCm: 2.5,
        quantidadeTiras: 2,
        comprimentoCadaTiraCm: compTiraVies,
        totalLinearCm: compTiraVies * 2,
        orientacao: '45° (viés verdadeiro fino em tecido leve — Claire Shaeffer PDF p. 400)',
      }
    : null;

  const aberturaAntesDoElasticoCm = cm(compCinTotal);
  const elasticRatioPct = Math.max(55, Math.min(98, Math.round((m.cinturaCm / aberturaAntesDoElasticoCm) * 100)));

  const medidas = {
    nivel: perfilNivel.id,
    nivelNumero: perfilNivel.numero,
    nivelRotulo: perfilNivel.rotuloCompleto,
    experiencia: experienciaPerfil.id,
    construcaoCos,
    acabamentoInterno: perfilNivel.aliasLegado,
    origemMedidas: 'bloco_anatomico_tecido_plano_v2',
    margemLateralCm: politicasReserva.lateral.distanciaTotalCorteMm / 10,
    margemTecnicaLateralCm: politicasReserva.lateral.margemTecnicaMm / 10,
    reservaLateralCm: politicasReserva.lateral.reservaAjusteMm / 10,
    margemEntrepernaCm: politicasReserva.interna.distanciaTotalCorteMm / 10,
    margemTecnicaEntrepernaCm: politicasReserva.interna.margemTecnicaMm / 10,
    reservaEntrepernaCm: politicasReserva.interna.reservaAjusteMm / 10,
    margemGanchoCm: politicasReserva.gancho.distanciaTotalCorteMm / 10,
    margemCinturaCm: politicasReserva.cintura.distanciaTotalCorteMm / 10,
    barraCm: politicasReserva.barra.distanciaTotalCorteMm / 10,
    barraTecnicaCm: politicasReserva.barra.margemTecnicaMm / 10,
    reservaBarraCm: politicasReserva.barra.reservaAjusteMm / 10,
    folgaEmbutidoCosMm: construcaoCos === 'cos_embutido_vala' ? 3 : 0,
    viesHongKongGancho,
    lateralProntaCm: cm(compLat + (construcaoCos === 'cos_integrado' ? 0 : cosMm)),
    lateralAbaixoDoCosCm: cm(compLat),
    entrepernaCm: cm(compInt),
    ganchoFrenteComCosCm: cm(compGanchoF + (construcaoCos === 'cos_integrado' ? 0 : cosMm)),
    ganchoCostasComCosCm: cm(compGanchoC + (construcaoCos === 'cos_integrado' ? 0 : cosMm)),
    alturaNoPapelAteGanchoCm: cm(nivelGanchoYMm),
    profundidadeVerticalComCosCm: cm(profundidadeVerticalAlvoMm),
    cosUtilCm: cosMm / 10,
    alturaExtensaoIntegradoCm: construcaoCos === 'cos_integrado' ? alturaExtensaoIntegradoMm / 10 : 0,
    aberturaAntesDoElasticoCm,
    elasticRatioPct,
    larguraTiraCosCm: larguraTiraCosMm / 10,
    comprimentoTiraCosNominalCm: cm(comprimentoNominalTiraCosMm),
    reservaComprimentoTiraCosCm: politicasReserva.tira_cos.reservaCorteMm / 10,
    comprimentoTiraCosCm: cm(comprimentoTiraCosComReservaMm),
    tecidoParaFranzirNaCinturaCm: cm(compCinTotal - mm(m.cinturaCm)),
    folgaPassagemQuadrilCm: cm(compCinTotal - larguraCorpoMm),
    quadrilMoldeCm: cm(2 * (wQuadFMm + wQuadCMm)),
    coxaMoldeCm: cm(larguraBrutaNoGanchoMm > coxaAlvoMm ? larguraBrutaNoGanchoMm - 10 : coxaAlvoMm),
    alturaCoxaAbaixoDoGanchoCm: 4.5,
    bocaPernaCm: cm(pecas.reduce((s, p) => s + comprimento(p.bordas.barra), 0)),
  };

  // Benchmark real contra FreeSewing Titan & Paco v4.10.2
  const benchmarkFreeSewing = gerarBenchmarkFreeSewingShorts({
    cinturaCm: m.cinturaCm,
    quadrilCm: m.quadrilCm,
    alturaGanchoSentadaCm: m.alturaGanchoSentadaCm,
    comprimentoAbaixoCosMm: corpoLateralMm,
    coxaCm: m.coxaCm,
    entrepernaCm: medidas.entrepernaCm,
    folgaQuadrilCm: m.folgaQuadrilCm,
  });

  // Auditor geométrico e anatômico independente
  const auditoriaIndependente = auditarShortIndependente({
    pecas,
    entradas: m,
    medidas,
    construcaoCos,
    experiencia: experienciaPerfil.id,
    benchmarkFreeSewing,
  });

  // Grafo de costuras e operações reversíveis + Auditoria do Iniciante Virtual
  const sequenciaMontagem = m.sequenciaMontagem ?? 'tubos_primeiro';
  const montagem = construirGrafoMontagemShortV2({
    entradas: m,
    medidas,
    pecas,
    politicasReserva,
    experienciaPerfil,
    finishSelection,
    sequenciaMontagem,
  });
  const guiaAgulhaPorRegiao = calcularGuiaAgulhaPorRegiao(politicasReserva);
  const planoValidacaoProgressiva = construirPlanoValidacaoProgressiva({
    categoria: 'short',
    tecidoNome: perfilTecido.nome,
    perfilTecido,
    riscoTecido: m.riscoTecido ?? 'medio',
    experiencia: experienciaPerfil.id,
    nivel: perfilNivel.id,
  });
  const comparativoSequenciaMontagem = {
    selecionada: sequenciaMontagem,
    opcoes: [
      {
        id: 'tubos_primeiro',
        titulo: 'Sequência A · Tubos Separados -> Gancho em U (Palmer)',
        resumo: 'Fecha laterais e entrepernas formando 2 pernas, enfia uma dentro da outra (direito c/ direito) e costura a curva em U contínua.',
        indicadoPara: 'Ideal quando a lateral tem acabamento duplo fechado ou quando prefere gancho em passada única sem interrupção.',
      },
      {
        id: 'ganchos_primeiro',
        titulo: 'Sequência B · Ganchos Primeiro (Borboleta na Mesa Plana)',
        resumo: 'Fecha primeiro o gancho Frente+Frente e o gancho Costas+Costas planos; abre como borboleta na mesa e fecha entreperna contínua e laterais planas.',
        indicadoPara: 'Excelente para iniciantes que se confundem ao enfiar um tubo dentro do outro (tudo fica plano na mesa!).',
      },
    ],
  };
  const auditoriaDidatica = auditarInicianteVirtual({
    operationGraph: montagem.operationGraph,
    construcaoCos,
    experiencia: experienciaPerfil.id,
  });

  const fmea = construirFmeaShort(politicasReserva);
  const qualidade = avaliarPortoesShort({
    entradas: m,
    conflitosEntrada,
    auditoriaIndependente,
    auditoriaDidatica,
    provaFisicaRegistro: opcoes.provaFisicaRegistro ?? null,
  });

  // Comparativo explícito das duas opções de cós para o usuário decidir com clareza
  const comparativoConstrucaoCos = {
    selecionada: construcaoCos,
    opcoes: [
      {
        id: 'cos_aplicado_reto',
        titulo: 'Cós Aplicado em Tira Reta c/ Reserva (+7,0 cm)',
        resumo: 'Cintura suavizada (inclinação <= 7°) + 1 tira reta cortada com +7,0 cm extras para medir no short montado (lap-and-snip) antes de fechar o anel.',
        vantagens: ['Permite trocar altura ou largura do cós sem mexer no corpo', 'Mais fácil de alinhavar elástico separado em 4 quadrantes', 'Reserva de +7 cm impede faltar tecido por erro de margem acumulada'],
        cuidados: ['Não fechar o anel da tira antes de medir o perímetro real do short provado'],
      },
      {
        id: 'cos_integrado',
        titulo: 'Cós Integrado (Canal Dobrado no Próprio Corpo)',
        resumo: `Extensão reta de ${fmt(alturaExtensaoIntegradoMm / 10)} cm acima da cintura dobrada direto para o avesso, sem tira separada.`,
        vantagens: ['Zero tira separada para cortar ou emendar', 'Impossível dar diferença de comprimento entre cós e cintura', 'Menos camadas grossas de costura na máquina'],
        cuidados: ['Topo fica levemente mais alto quando esticado; dobra deve ser bem vincada no ferro antes de pespontar'],
      },
    ],
  };

  // Auditoria compatível v1 + enriquecimento independente
  const pares = [
    ['Laterais', auditoriaIndependente.pecasMedicoes.frente.compLateralMm, auditoriaIndependente.pecasMedicoes.costas.compLateralMm],
    ['Entrepernas', auditoriaIndependente.pecasMedicoes.frente.compInternaMm, auditoriaIndependente.pecasMedicoes.costas.compInternaMm],
    ['Junção do cós', auditoriaIndependente.dimensoesGlobaisObservadasMm.aberturaCinturaMedidaMm, compCinTotal],
    ['Gancho da frente', auditoriaIndependente.pecasMedicoes.frente.compGanchoMm, compGanchoF],
    ['Gancho das costas', auditoriaIndependente.pecasMedicoes.costas.compGanchoMm, compGanchoC],
    ['Lateral pronta', compLat + (construcaoCos === 'cos_integrado' ? 0 : cosMm), lateralTotalMm],
    ['Entreperna pronta', auditoriaIndependente.pecasMedicoes.frente.compInternaMm, compInt],
  ].map(([junção, mmA, mmB]) => ({ junção, mmA, mmB, desvioMm: Math.round(Math.abs(mmA - mmB) * 1000) / 1000 }));

  const auditoria = {
    toleranciaMm: TOLERANCIA,
    pares,
    truingGancho: {
      anguloBicoFrenteGraus: auditoriaIndependente.pecasMedicoes.frente.anguloBicoGanchoGraus,
      anguloBicoCostasGraus: auditoriaIndependente.pecasMedicoes.costas.anguloBicoGanchoGraus,
      somaNoEncontroGraus: auditoriaIndependente.dimensoesGlobaisObservadasMm.somaBicosGanchoGraus,
      continuidadeGanchoGraus: auditoriaIndependente.dimensoesGlobaisObservadasMm.desvioTruingGanchoGraus,
      toleranciaMaximaDesvioGraus: 25,
      conforme: auditoriaIndependente.dimensoesGlobaisObservadasMm.desvioTruingGanchoGraus <= 25,
    },
    independente: auditoriaIndependente,
  };

  const separacaoMedidas = construirSeparacaoMedidasV2(m, medidas, corpoLateralMm, larguraCorpoMm, politicasReserva);
  const encaixeTecido = calcularEncaixeTecidoV2(pecas, medidas, m.larguraUtilTecidoCm);

  const compPct = perfilTecido.encolhimentoComprimentoPct ?? [3, 5];
  const largPct = perfilTecido.encolhimentoLarguraPct ?? [1.5, 3];
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  const perdaLateral = [r1(medidas.lateralProntaCm * compPct[0] / 100), r1(medidas.lateralProntaCm * compPct[1] / 100)];
  const perdaGancho = [r1(medidas.profundidadeVerticalComCosCm * compPct[0] / 100), r1(medidas.profundidadeVerticalComCosCm * compPct[1] / 100)];
  const perdaQuadril = [r1(medidas.quadrilMoldeCm * largPct[0] / 100), r1(medidas.quadrilMoldeCm * largPct[1] / 100)];
  const razaoFranz = r2(medidas.aberturaAntesDoElasticoCm / m.cinturaCm);
  const elevacaoTraseira = r1(medidas.ganchoCostasComCosCm - medidas.ganchoFrenteComCosCm);

  const briefingPreditivo = {
    reconferenciaMedidas: {
      pngs: ['briefing/01-onde-medir-em-pe.png', 'briefing/02-onde-medir-gancho-sentada.png'],
      itens: [
        { campo: 'cinturaCm', nome: 'Cintura (na altura do cós)', valorCm: m.cinturaCm, ondeMedir: 'Meça com a fita nivelada em pé na altura exata onde o cós vai apoiar.', cuidado: 'Não aperte a fita.' },
        { campo: 'quadrilCm', nome: 'Quadril (parte mais larga)', valorCm: m.quadrilCm, ondeMedir: 'Em pé com os pés juntos, contornando a parte mais saliente do bumbum.', cuidado: 'Medida crítica de passagem sem zíper.' },
        { campo: 'coxaCm', nome: 'Coxa (volta completa)', valorCm: m.coxaCm, ondeMedir: 'Parte mais cheia da coxa (2–4 cm abaixo da virilha).', cuidado: 'Deixar espaço de um dedo folgado.' },
        { campo: 'alturaGanchoSentadaCm', nome: 'Altura do Gancho Sentada (reta vertical)', valorCm: m.alturaGanchoSentadaCm, ondeMedir: 'Sentada reta numa cadeira DURA, do topo do cós até o assento.', cuidado: 'NUNCA passe a fita entre as pernas.' },
      ],
    },
    preLavagem: {
      tecidoPreLavado: Boolean(m.preLavado),
      obrigatorio: Boolean(perfilTecido.preLavarObrigatorio ?? true),
      gravidade: perfilTecido.gravidadeEncolhimento ?? 'MEDIA',
      instrucao: perfilTecido.instrucaoPreLavagem ?? perfilTecido.preEncolhimento,
      faixaEncolhimentoComprimentoPct: compPct,
      faixaEncolhimentoLarguraPct: largPct,
      impactoSemPreLavar: { perdaComprimentoLateralCm: perdaLateral, perdaAlturaGanchoCm: perdaGancho, perdaQuadrilCm: perdaQuadril },
      statusPreditivo: m.preLavado ? 'LIBERADO' : 'PRE_LAVAR_ANTES_DE_CORTAR',
      resumoPreditivo: m.preLavado
        ? 'Tecido pré-lavado informado.'
        : `Se cortar ANTES de pré-lavar (${perfilTecido.nome}), o shorts deve encolher ${fmt(perdaLateral[0])} a ${fmt(perdaLateral[1])} cm no comprimento e ${fmt(perdaQuadril[0])} a ${fmt(perdaQuadril[1])} cm no quadril.`,
    },
    preditivaMatematica: {
      desvioMaximoCosturasMm: Math.max(...pares.map(p => p.desvioMm)),
      costurasConformes: pares.every(p => p.desvioMm <= TOLERANCIA),
      paresCosturas: pares,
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
        percentualExtra: Math.round((razaoFranz - 1) * 100),
        limiteTecido: perfilTecido.razaoFranzimentoIdealMax ?? 1.45,
        status: razaoFranz <= (perfilTecido.razaoFranzimentoIdealMax ?? 1.45) ? 'EQUILIBRADO' : 'VOLUMOSO',
      },
      reservaSentada: {
        ganchoFrenteComCosCm: medidas.ganchoFrenteComCosCm,
        ganchoCostasComCosCm: medidas.ganchoCostasComCosCm,
        elevacaoTraseiraCm: elevacaoTraseira,
        folgaVerticalSentarCm: auditoriaIndependente.dimensoesGlobaisObservadasMm.folgaVerticalSentarMm / 10,
        status: auditoriaIndependente.dimensoesGlobaisObservadasMm.folgaVerticalSentarMm >= 18 ? 'OK' : 'REVISAR',
      },
      antiSubidaCaminhada: {
        entrepernaCm: medidas.entrepernaCm,
        folgaCoxaCm: auditoriaIndependente.dimensoesGlobaisObservadasMm.folgaCoxaMedidaMm / 10,
        status: (medidas.entrepernaCm >= 7 && auditoriaIndependente.dimensoesGlobaisObservadasMm.folgaCoxaMedidaMm >= 40) ? 'ESTAVEL' : 'RISCO_SUBIDA',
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
      reforcoGancho: 'Executar 2ª costura paralela a 2 mm dentro da margem no fundo da curva em U SOMENTE após aprovar a prova física no corpo (G7).',
      pontosMenu1: MAQUINA_ATELIE.pontosMenu1,
      controlesChave: MAQUINA_ATELIE.controlesChave,
      macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    },
  };

  const statusMolde = !qualidade.gatesTecnicosOk
    ? STATUS_BLOQUEADO_SHORT
    : (m.demo ? AVISO_DEMO_SHORT : STATUS_CONFERIDO_SHORT);

  return {
    schemaVersion: '2.0.0',
    statusMolde,
    pecas,
    entradas: m,
    perfilNivel,
    experienciaPerfil,
    finishSelection,
    politicasReserva,
    guiaAgulhaPorRegiao,
    planoValidacaoProgressiva,
    comparativoSequenciaMontagem,
    perfilTecido,
    auditoria,
    auditoriaIndependente: auditoria.independente,
    medidas,
    separacaoMedidas,
    mapaCosturas: montagem.seamGraph,
    operationGraph: montagem.operationGraph,
    ordemMontagem: montagem.ordemMontagem,
    acabamentos: construirAcabamentosV2(m, perfilNivel, finishSelection),
    encaixeTecido,
    briefingPreditivo,
    comparativoConstrucaoCos,
    benchmarkFreeSewing,
    auditoriaDidatica,
    fmea,
    qualidade,
    conflitosEntrada,
    fontesTecnicas: FONTES_TECNICAS_SHORT,
    catalogoFontesV2: CATALOGO_FONTES_V2,
    estimativas: {
      origemCalculo: 'Bloco anatômico tecido plano v2 (Aldrich 6th Ed. + Palmer & Alto) benchmarkado com FreeSewing Titan/Paco v4.10.2',
      profundidadeGanchoCorpoAlvoCm: cm(profundidadeVerticalAlvoMm),
      nivelQuadrilAbaixoDaEmendaCm: cm(yQuadrilMm),
      diferencaAlturaGanchoSentadaCm: r1(auditoriaIndependente.dimensoesGlobaisObservadasMm.folgaVerticalSentarMm / 10),
      diferencaAberturaDoPijamaCm: m.voltaCosPijamaAbertoCm === undefined ? null : cm(compCinTotal - mm(m.voltaCosPijamaAbertoCm)),
      comprimentoElastico: 'Passar no canal e provar no corpo antes de cortar.',
    },
  };
}
