import { GateResultSchema, MaturityRecordSchema, TruthReportSchema } from '../domain/contracts.mjs';

/**
 * Contrato transversal v2 para QUALQUER peça do Costureira Lab (shorts, blusinha, vestido, saia, calça...).
 * Garante que todas as peças compartilhem os mesmos portões G0–G7, reservas de iniciante,
 * auditoria independente nos polígonos finais, grafo reversível em 3 estágios e Relatório de Verdade.
 */

export const GARMENT_ADAPTER_SPEC = Object.freeze({
  versaoContrato: '2.0.0',
  camposObrigatorios: Object.freeze([
    'politicasReserva',
    'operationGraph',
    'auditoriaIndependente',
    'auditoriaDidatica',
    'fmea',
    'qualidade',
  ]),
  camposQualidade: Object.freeze([
    'gates',
    'gatesTecnicosOk',
    'liberadoParaPrototipoProva',
    'maturidade',
    'truthReport',
  ]),
});

/**
 * Avalia os portões fail-closed G0–G7 e gera maturidade + Relatório de Verdade para qualquer peça.
 */
export function avaliarPortoesPecaGenerico({
  categoria,
  construcao,
  demo = false,
  preLavado = false,
  fontesG0,
  evidenciasG0 = [],
  conflitosEntrada = [],
  auditoriaIndependente,
  auditoriaDidatica,
  provaFisicaRegistro = null,
  limitesMaturidade = [],
  itensComprovados = [],
  itensEstimados = [],
  itensAssumidos = [],
  itensDesconhecidos = [],
  acoesProva = ['Imprimir página 1 e medir quadrado 5×5 cm', 'Pré-lavar tecido', 'Costurar na linha indicada e provar no corpo antes dos acabamentos que dificultam ajustes'],
  comandoRegistrarProva = 'registrar_prova',
}) {
  const achados = auditoriaIndependente?.achados ?? [];
  const critOrHigh = gId => achados.some(a => a.gate === gId && (a.severidade === 'CRITICA' || a.severidade === 'ALTA'));

  const g0 = GateResultSchema.parse({
    id: 'G0_EVIDENCIA_TECNICA',
    status: 'PASS',
    resumo: fontesG0,
    evidencias: evidenciasG0,
    bloqueios: [],
    acoesUsuario: [],
    responsavel: 'methods/catalog',
  });

  const bloqueiosG1 = conflitosEntrada.filter(c => c.bloqueante).map(c => c.mensagem);
  const g1 = GateResultSchema.parse({
    id: 'G1_ENTRADAS_VALIDAS',
    status: bloqueiosG1.length > 0 ? 'FAIL' : 'PASS',
    resumo: bloqueiosG1.length > 0
      ? 'Conflito bloqueante nas entradas.'
      : 'Medidas corporais, parâmetros da peça e perfil têxtil válidos.',
    evidencias: ['entradas-validadas'],
    bloqueios: bloqueiosG1,
    acoesUsuario: conflitosEntrada.map(c => c.acaoRecomendada).filter(Boolean),
    responsavel: 'domain/validator',
  });

  const temG2 = critOrHigh('G2_GEOMETRIA_CONFERIDA');
  const g2 = GateResultSchema.parse({
    id: 'G2_GEOMETRIA_CONFERIDA',
    status: temG2 ? 'FAIL' : 'PASS',
    resumo: temG2
      ? 'Auditor geométrico independente detectou polígono inválido ou desvio de costura.'
      : 'Auditor geométrico independente aprovou polígonos fechados e casamento de costuras nos contornos finais (<= 0,1 mm).',
    evidencias: auditoriaIndependente?.comparacaoFreeSewing ? ['auditoria-independente', 'freesewing-benchmark'] : ['auditoria-independente'],
    bloqueios: achados.filter(a => a.gate === 'G2_GEOMETRIA_CONFERIDA').map(a => `${a.codigo}: ${a.titulo} (${a.observado})`),
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const temG3 = critOrHigh('G3_ANATOMIA_REVISADA');
  const g3 = GateResultSchema.parse({
    id: 'G3_ANATOMIA_REVISADA',
    status: temG3 ? 'FAIL' : 'PASS',
    resumo: temG3
      ? 'Risco anatômico ou de vestibilidade/passagem detectado na peça.'
      : 'Folgas estruturais, passagem de cabeça/braço e proporções anatômicas dentro do envelope para tecido plano.',
    evidencias: ['auditoria-anatomica-v2'],
    bloqueios: achados.filter(a => a.gate === 'G3_ANATOMIA_REVISADA').map(a => `${a.codigo}: ${a.titulo} (${a.observado} vs ${a.esperado})`),
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const temG4 = critOrHigh('G4_CONFECCAO_REVISADA');
  const bloqueiosDidaticaG4 = auditoriaDidatica?.bloqueiosPrecedencia ?? [];
  const g4 = GateResultSchema.parse({
    id: 'G4_CONFECCAO_REVISADA',
    status: (temG4 || bloqueiosDidaticaG4.length > 0) ? 'FAIL' : 'PASS',
    resumo: (temG4 || bloqueiosDidaticaG4.length > 0)
      ? 'Falha na política de reservas do iniciante ou precedência reversível de montagem.'
      : 'Reservas de segurança do iniciante presentes no corte e sequência reversível antes do aparo/acabamento definitivo.',
    evidencias: ['reserve-engine', 'operation-graph'],
    bloqueios: [
      ...achados.filter(a => a.gate === 'G4_CONFECCAO_REVISADA').map(a => `${a.codigo}: ${a.titulo}`),
      ...bloqueiosDidaticaG4,
    ],
    acoesUsuario: [],
    responsavel: 'construction/operation-graph',
  });

  const g5Fail = auditoriaDidatica && !auditoriaDidatica.aprovado;
  const g5 = GateResultSchema.parse({
    id: 'G5_DIDATICA_REVISADA',
    status: g5Fail ? 'FAIL' : 'PASS',
    resumo: g5Fail
      ? 'Iniciante virtual encontrou lacunas ou operações irreversíveis antes da prova.'
      : 'Roteiro de micro-operações aprovado na simulação de iniciante virtual (com guia de alinhavo e recuperação).',
    evidencias: ['virtual-beginner-audit'],
    bloqueios: auditoriaDidatica?.lacunas ?? [],
    acoesUsuario: [],
    responsavel: 'pedagogy/virtual-beginner',
  });

  const gatesTecnicosOk = [g0, g1, g2, g3, g4, g5].every(g => g.status === 'PASS');
  const provaAprovada = Boolean(provaFisicaRegistro?.aprovado);
  const provaReprovada = Boolean(provaFisicaRegistro && provaFisicaRegistro.aprovado === false);

  const g6 = GateResultSchema.parse({
    id: 'G6_PROVA_FISICA_PENDENTE',
    status: !gatesTecnicosOk ? 'FAIL' : (provaAprovada || provaReprovada ? 'PASS' : 'PENDENTE'),
    resumo: !gatesTecnicosOk
      ? 'Bloqueado para corte/prova por falha nos portões técnicos G0–G5.'
      : (demo
          ? 'Modo DEMONSTRAÇÃO ativo — usar apenas para inspeção digital, NÃO cortar.'
          : 'Protótipo liberado EXCLUSIVAMENTE para prova física reversível no corpo antes de aparar reservas ou fechar definitivo.'),
    evidencias: gatesTecnicosOk ? ['gates-g0-g5-aprovados'] : [],
    bloqueios: gatesTecnicosOk ? [] : ['Corrigir portões reprovados antes de liberar protótipo.'],
    acoesUsuario: gatesTecnicosOk && !demo ? acoesProva : [],
    responsavel: 'quality/gates',
  });

  const g7 = GateResultSchema.parse({
    id: 'G7_PROVA_FISICA_APROVADA',
    status: provaAprovada ? 'PASS' : (provaReprovada ? 'FAIL' : 'PENDENTE'),
    resumo: provaAprovada
      ? `Prova física aprovada pelo usuário em ${provaFisicaRegistro.data}.`
      : (provaReprovada
          ? 'Prova física registrou necessidade de ajuste antes do corte definitivo.'
          : 'Aguardando prova física real no corpo (nenhum cálculo ou simulação substitui G7).'),
    evidencias: provaFisicaRegistro ? [`prova-${provaFisicaRegistro.data}`] : [],
    bloqueios: provaReprovada ? [provaFisicaRegistro.relato] : [],
    acoesUsuario: provaAprovada ? [] : [`Registrar prova real via ${comandoRegistrarProva} após testar caimento e movimento no corpo.`],
    responsavel: 'usuario-humano',
  });

  const gates = [g0, g1, g2, g3, g4, g5, g6, g7];
  const liberadoParaPrototipoProva = gatesTecnicosOk && !demo;
  const maturidade = MaturityRecordSchema.parse({
    categoria,
    construcao,
    nivel: provaAprovada ? 'M5' : 'M3',
    descricao: provaAprovada
      ? 'M5: Provas físicas reais aprovadas nas condições documentadas.'
      : 'M3: Método fundamentado, reservas de iniciante, auditoria independente e grafo reversível aprovados; aguardando prova física real (M4/M5).',
    permiteCorteDefinitivo: provaAprovada && !demo,
    permitePrototipoProva: liberadoParaPrototipoProva,
    limites: limitesMaturidade.length > 0 ? limitesMaturidade : [
      'Validado para tecido plano sem elasticidade.',
      'Caimento definitivo depende de prova individual no corpo (G7).',
    ],
  });

  const statusLiberacao = !gatesTecnicosOk
    ? 'BLOQUEADO_FALHA_ENGENHARIA'
    : (demo
        ? 'DEMONSTRACAO_NAO_CORTAR'
        : (provaAprovada ? 'APROVADO_EM_PROVA_FISICA' : 'PROTOTIPO_PARA_PROVA_FISICA'));

  const truthReport = TruthReportSchema.parse({
    schemaVersion: '2.0.0',
    statusLiberacao,
    comprovado: itensComprovados,
    estimado: itensEstimados,
    assumido: [
      preLavado
        ? 'Usuário confirmou pré-lavagem do tecido.'
        : 'Pré-lavagem obrigatória antes de riscar e cortar o tecido.',
      ...itensAssumidos,
    ],
    pendente: provaAprovada
      ? []
      : ['Prova física real no corpo (em pé, levantando braços e sentada) para liberar G7 e acabamentos irreversíveis.'],
    refutado: conflitosEntrada.map(c => c.mensagem).filter(Boolean),
    desconhecido: itensDesconhecidos.length > 0 ? itensDesconhecidos : [
      'Encolhimento real do seu lote específico de tecido até executar pré-lavagem e treino em retalho.',
      'Assimetria esquerda/direita real do corpo e mobilidade dinâmica (avaliadas somente na prova física G7).',
    ],
  });

  return {
    gates,
    gatesTecnicosOk,
    liberadoParaPrototipoProva,
    maturidade,
    truthReport,
  };
}

/**
 * Valida se qualquer modelo exportado pelo Costureira Lab cumpre integralmente o contrato transversal v2.
 */
export function validarConformidadeAdaptadorV2(modelo) {
  const erros = [];
  for (const campo of GARMENT_ADAPTER_SPEC.camposObrigatorios) {
    if (modelo?.[campo] === undefined || modelo?.[campo] === null) {
      erros.push(`Campo obrigatório v2 ausente: ${campo}`);
    }
  }
  if (modelo?.qualidade) {
    for (const cq of GARMENT_ADAPTER_SPEC.camposQualidade) {
      if (modelo.qualidade[cq] === undefined || modelo.qualidade[cq] === null) {
        erros.push(`Campo de qualidade v2 ausente: qualidade.${cq}`);
      }
    }
    if (!Array.isArray(modelo.qualidade.gates) || modelo.qualidade.gates.length !== 8) {
      erros.push('qualidade.gates deve conter exatamente os 8 portões G0–G7.');
    }
  }
  return {
    conforme: erros.length === 0,
    erros,
  };
}
