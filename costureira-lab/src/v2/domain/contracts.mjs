import { z } from 'zod';

/**
 * Contratos transversais do Costureira Lab 2.0 (unidades internas sempre em mm).
 * Aplicáveis a shorts, blusinhas, vestidos, saias e categorias futuras.
 */

export const EXPERIENCIAS = ['iniciante', 'intermediario', 'experiente'];
export const EXPERIENCIA_PADRAO = 'iniciante';

export const GATE_IDS = [
  'G0_EVIDENCIA_TECNICA',
  'G1_ENTRADAS_VALIDAS',
  'G2_GEOMETRIA_CONFERIDA',
  'G3_ANATOMIA_REVISADA',
  'G4_CONFECCAO_REVISADA',
  'G5_DIDATICA_REVISADA',
  'G6_PROVA_FISICA_PENDENTE',
  'G7_PROVA_FISICA_APROVADA',
];

export const GATE_STATUS = ['PASS', 'FAIL', 'PENDENTE', 'NA_JUSTIFICADO'];
export const MATURIDADES = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5'];

export const ProvenanceSchema = z.object({
  origem: z.enum(['medido', 'estimado', 'assumido', 'referencia_peca', 'calculado']),
  estadoValidacao: z.enum(['confirmado', 'hipotese', 'conflito_bloqueado']),
  nota: z.string().trim().min(1).max(400),
}).strict();

export const ExperienceProfileSchema = z.object({
  id: z.enum(EXPERIENCIAS),
  modoSegurancaObrigatorio: z.boolean(),
  exigeProvaReversivel: z.boolean(),
  justificativa: z.string().trim().min(1),
}).strict();

export const FinishSelectionSchema = z.object({
  nivelAcabamento: z.enum(['iniciante', 'intermediario', 'avancado']),
  costurasRetas: z.enum(['simples_ziguezague', 'francesa']),
  curvasFechadas: z.enum(['simples_ziguezague', 'vies_hong_kong']),
  cinturaCos: z.enum(['cos_aplicado_reto', 'cos_integrado', 'cos_embutido_vala']),
  barra: z.enum(['dupla_dobra', 'simples_ziguezague']),
}).strict();

export const ReservePolicySchema = z.object({
  regiao: z.string().trim().min(1),
  margemTecnicaMm: z.number().finite().min(0),
  reservaAjusteMm: z.number().finite().min(0),
  reservaCorteMm: z.number().finite().min(0),
  toleranciaCosturaMm: z.number().finite().min(0),
  distanciaTotalCorteMm: z.number().finite().min(0),
  momentoDeAparar: z.enum(['apos_prova_g7', 'apos_medir_corpo_montado', 'nao_aplicavel_justificado']),
  justificativa: z.string().trim().min(1),
}).strict();

export const GateResultSchema = z.object({
  id: z.enum(GATE_IDS),
  status: z.enum(GATE_STATUS),
  resumo: z.string().trim().min(1),
  evidencias: z.array(z.string()).default([]),
  bloqueios: z.array(z.string()).default([]),
  acoesUsuario: z.array(z.string()).default([]),
  responsavel: z.string().trim().min(1),
}).strict();

export const FmeaEntrySchema = z.object({
  failureId: z.string().trim().min(1),
  category: z.string().trim().min(1),
  operationId: z.string().trim().min(1),
  failureMode: z.string().trim().min(1),
  causeHypotheses: z.array(z.string()).min(1),
  effect: z.string().trim().min(1),
  severity: z.enum(['CRITICA', 'ALTA', 'MEDIA', 'BAIXA']),
  occurrenceEstimate: z.string().trim().min(1),
  detectability: z.enum(['ALTA', 'MEDIA', 'BAIXA']),
  evidenceIds: z.array(z.string()).default([]),
  prevention: z.string().trim().min(1),
  detection: z.string().trim().min(1),
  recovery: z.string().trim().min(1),
  irreversible: z.boolean(),
  gate: z.enum(GATE_IDS),
  owner: z.string().trim().min(1),
  verificationTest: z.string().trim().min(1),
  status: z.enum(['MITIGADO', 'MONITORADO', 'ABERTO']),
}).strict();

export const MaturityRecordSchema = z.object({
  categoria: z.string().trim().min(1),
  construcao: z.string().trim().min(1),
  nivel: z.enum(MATURIDADES),
  descricao: z.string().trim().min(1),
  permiteCorteDefinitivo: z.boolean(),
  permitePrototipoProva: z.boolean(),
  limites: z.array(z.string()),
}).strict();

export const TruthReportSchema = z.object({
  schemaVersion: z.literal('2.0.0'),
  statusLiberacao: z.enum([
    'BLOQUEADO_FALHA_ENGENHARIA',
    'DEMONSTRACAO_NAO_CORTAR',
    'PROTOTIPO_PARA_PROVA_FISICA',
    'APROVADO_EM_PROVA_FISICA',
  ]),
  comprovado: z.array(z.string()),
  estimado: z.array(z.string()),
  assumido: z.array(z.string()),
  pendente: z.array(z.string()),
  refutado: z.array(z.string()),
  desconhecido: z.array(z.string()).default([]),
}).strict();

/**
 * Desacopla experiência da pessoa (iniciante -> modo segurança obrigatório)
 * do nível de sofisticação do acabamento escolhido.
 */
export function resolverPerfilExperiencia(experiencia = EXPERIENCIA_PADRAO) {
  const norm = String(experiencia || EXPERIENCIA_PADRAO).trim().toLowerCase();
  if (norm === 'iniciante' || norm === 'noob') {
    return ExperienceProfileSchema.parse({
      id: 'iniciante',
      modoSegurancaObrigatorio: true,
      exigeProvaReversivel: true,
      justificativa: 'Experiência iniciante ativa modo de segurança obrigatório em toda peça (reservas de ajuste, prova reversível antes de aparar e margem de comprimento na tira do cós).',
    });
  }
  if (norm === 'intermediario') {
    return ExperienceProfileSchema.parse({
      id: 'intermediario',
      modoSegurancaObrigatorio: true,
      exigeProvaReversivel: true,
      justificativa: 'Experiência intermediária mantém reservas moderadas de prova e prova reversível antes de acabamentos irreversíveis.',
    });
  }
  if (norm === 'experiente' || norm === 'avancado') {
    return ExperienceProfileSchema.parse({
      id: 'experiente',
      modoSegurancaObrigatorio: false,
      exigeProvaReversivel: true,
      justificativa: 'Perfil experiente permite dispensar reserva extra nas laterais se solicitado explicitamente, mantendo prova no corpo antes de aprovação física.',
    });
  }
  throw new Error(`Perfil de experiência inválido: "${experiencia}". Use iniciante, intermediario ou experiente.`);
}

export function resolverSelecaoAcabamento(nivelAcabamento, construcaoCos = null) {
  const nivel = ['iniciante', 'intermediario', 'avancado'].includes(nivelAcabamento)
    ? nivelAcabamento
    : 'iniciante';
  const cos = construcaoCos || (nivel === 'avancado' ? 'cos_embutido_vala' : 'cos_aplicado_reto');
  return FinishSelectionSchema.parse({
    nivelAcabamento: nivel,
    costurasRetas: nivel === 'iniciante' ? 'simples_ziguezague' : 'francesa',
    curvasFechadas: nivel === 'avancado' ? 'vies_hong_kong' : 'simples_ziguezague',
    cinturaCos: cos,
    barra: 'dupla_dobra',
  });
}
