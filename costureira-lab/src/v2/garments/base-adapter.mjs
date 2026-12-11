import { FmeaEntrySchema, GATE_IDS, GateResultSchema, MaturityRecordSchema, ReservePolicySchema, TruthReportSchema } from '../domain/contracts.mjs';
import { avaliarFichaFisica, bloqueiosDaAuditoria, bloqueiosDaDidatica, portoesTecnicosPendentes } from '../quality/evidence.mjs';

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
  const fontes = Array.isArray(evidenciasG0)
    ? evidenciasG0.filter(fonte => typeof fonte === 'string' && fonte.trim())
    : [];
  const temFontes = fontes.length > 0 && typeof fontesG0 === 'string' && fontesG0.trim().length > 0;

  const g0 = GateResultSchema.parse({
    id: 'G0_EVIDENCIA_TECNICA',
    status: temFontes ? 'PASS' : 'FAIL',
    resumo: temFontes ? fontesG0 : 'Falta evidência técnica para o método da construção.',
    evidencias: temFontes ? fontes : [],
    bloqueios: temFontes ? [] : ['Associe fontes revisadas ao método usado no traçado.'],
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

  const bloqueiosG2 = bloqueiosDaAuditoria(auditoriaIndependente, 'G2_GEOMETRIA_CONFERIDA');
  const temG2 = bloqueiosG2.length > 0;
  const g2 = GateResultSchema.parse({
    id: 'G2_GEOMETRIA_CONFERIDA',
    status: temG2 ? 'FAIL' : 'PASS',
    resumo: temG2
      ? 'A auditoria independente não comprovou a geometria desta construção.'
      : 'Polígonos finais e junções conferidos dentro das tolerâncias da construção.',
    evidencias: temG2 ? [] : ['auditoria-independente', ...(auditoriaIndependente.comparacaoFreeSewing ? ['freesewing-benchmark'] : [])],
    bloqueios: bloqueiosG2,
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const bloqueiosG3 = bloqueiosDaAuditoria(auditoriaIndependente, 'G3_ANATOMIA_REVISADA');
  const temG3 = bloqueiosG3.length > 0;
  const g3 = GateResultSchema.parse({
    id: 'G3_ANATOMIA_REVISADA',
    status: temG3 ? 'FAIL' : 'PASS',
    resumo: temG3
      ? 'A auditoria independente não comprovou as dimensões anatômicas e funcionais.'
      : 'Folgas, dimensões e passagens da construção verificadas no contorno final.',
    evidencias: temG3 ? [] : ['auditoria-anatomica-v2'],
    bloqueios: bloqueiosG3,
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const bloqueiosG4 = bloqueiosDaAuditoria(auditoriaIndependente, 'G4_CONFECCAO_REVISADA');
  const temG4 = bloqueiosG4.length > 0;
  const bloqueiosDidaticaG4 = Array.isArray(auditoriaDidatica?.bloqueiosPrecedencia)
    ? auditoriaDidatica.bloqueiosPrecedencia
    : ['Falta verificação da precedência das operações.'];
  const g4 = GateResultSchema.parse({
    id: 'G4_CONFECCAO_REVISADA',
    status: (temG4 || bloqueiosDidaticaG4.length > 0) ? 'FAIL' : 'PASS',
    resumo: (temG4 || bloqueiosDidaticaG4.length > 0)
      ? 'Falha na política de reservas do iniciante ou precedência reversível de montagem.'
      : 'Reservas de segurança do iniciante presentes no corte e sequência reversível antes do aparo/acabamento definitivo.',
    evidencias: ['reserve-engine', 'operation-graph'],
    bloqueios: [
      ...bloqueiosG4,
      ...bloqueiosDidaticaG4,
    ],
    acoesUsuario: [],
    responsavel: 'construction/operation-graph',
  });

  const bloqueiosG5 = bloqueiosDaDidatica(auditoriaDidatica);
  const g5Fail = bloqueiosG5.length > 0;
  const g5 = GateResultSchema.parse({
    id: 'G5_DIDATICA_REVISADA',
    status: g5Fail ? 'FAIL' : 'PASS',
    resumo: g5Fail
      ? 'Iniciante virtual encontrou lacunas ou operações irreversíveis antes da prova.'
      : 'Roteiro de micro-operações aprovado na simulação de iniciante virtual (com guia de alinhavo e recuperação).',
    evidencias: g5Fail ? [] : ['virtual-beginner-audit'],
    bloqueios: bloqueiosG5,
    acoesUsuario: [],
    responsavel: 'pedagogy/virtual-beginner',
  });

  const gatesTecnicosOk = portoesTecnicosPendentes([g0, g1, g2, g3, g4, g5]).length === 0;
  const ficha = avaliarFichaFisica(provaFisicaRegistro, { demo, gatesTecnicosOk });
  const provaAprovada = ficha?.aprovado === true;
  const provaReprovada = ficha?.aprovado === false;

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
      ? `Prova física aprovada pelo usuário em ${ficha.data}.`
      : (provaReprovada
          ? 'Prova física registrou necessidade de ajuste antes do corte definitivo.'
          : 'Aguardando prova física real no corpo (nenhum cálculo ou simulação substitui G7).'),
    evidencias: ficha ? [`prova-${ficha.data}`] : [],
    bloqueios: provaReprovada ? [ficha.relato] : [],
    acoesUsuario: provaAprovada ? [] : [`Registrar prova real via ${comandoRegistrarProva} após testar caimento e movimento no corpo.`],
    responsavel: 'usuario-humano',
  });

  const gates = [g0, g1, g2, g3, g4, g5, g6, g7];
  const liberadoParaPrototipoProva = gatesTecnicosOk && !demo;
  const maturidade = MaturityRecordSchema.parse({
    categoria,
    construcao,
    nivel: !gatesTecnicosOk ? (g0.status === 'PASS' ? 'M1' : 'M0') : (provaAprovada ? 'M5' : 'M3'),
    descricao: !gatesTecnicosOk
      ? 'A construção ainda precisa comprovar todos os portões técnicos.'
      : (provaAprovada
          ? 'M5: Provas físicas reais aprovadas nas condições documentadas.'
          : 'M3: Método fundamentado, reservas de iniciante, auditoria independente e grafo reversível aprovados; aguardando prova física real (M4/M5).'),
    permiteCorteDefinitivo: provaAprovada,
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
    comprovado: gatesTecnicosOk ? itensComprovados : [],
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
    refutado: [...new Set(gates.flatMap(gate => gate.bloqueios))],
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
  const reservas = Object.values(modelo?.politicasReserva ?? {});
  if (!reservas.length || reservas.some(regiao => !ReservePolicySchema.safeParse(regiao).success)) {
    erros.push('O adaptador deve descrever políticas de margem e reserva por região.');
  }
  const grafo = modelo?.operationGraph;
  if (!Array.isArray(grafo) || !grafo.length || grafo.some(op => typeof op?.id !== 'string' || !op.id.trim())
      || new Set(grafo.map(op => op.id)).size !== grafo.length) {
    erros.push('O grafo de montagem deve conter operações com identificadores únicos.');
  }
  if (!Array.isArray(modelo?.fmea) || !modelo.fmea.length || modelo.fmea.some(falha => !FmeaEntrySchema.safeParse(falha).success)) {
    erros.push('O adaptador deve registrar riscos de confecção e formas de prevenção e recuperação.');
  }
  if (modelo?.qualidade) {
    for (const cq of GARMENT_ADAPTER_SPEC.camposQualidade) {
      if (modelo.qualidade[cq] === undefined || modelo.qualidade[cq] === null) {
        erros.push(`Campo de qualidade v2 ausente: qualidade.${cq}`);
      }
    }
    const { gates } = modelo.qualidade;
    if (!Array.isArray(gates) || gates.length !== GATE_IDS.length || !GATE_IDS.every(id => gates.some(g => g?.id === id))
        || gates.some(gate => !GateResultSchema.safeParse(gate).success)) {
      erros.push('qualidade.gates deve conter exatamente uma ocorrência de cada portão G0–G7.');
    } else if (modelo.qualidade.gatesTecnicosOk && portoesTecnicosPendentes(gates).length) {
      erros.push('A liberação técnica exige aprovação com evidência em G0–G5.');
    }
  }
  return {
    conforme: erros.length === 0,
    erros,
  };
}
