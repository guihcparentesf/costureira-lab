import { FmeaEntrySchema, GateResultSchema, MaturityRecordSchema, TruthReportSchema } from '../domain/contracts.mjs';
import { avaliarFichaFisica, bloqueiosDaAuditoria, bloqueiosDaDidatica, portoesTecnicosPendentes } from './evidence.mjs';

/**
 * FMEA, Avaliação de Portões G0–G7 (fail-closed), Maturidade M0–M5 e Relatório de Verdade (Norma §18 e Anexo A).
 */

export function construirFmeaShort(politicasReserva) {
  const entradas = [
    {
      failureId: 'FMEA-SHORT-01',
      category: 'short-tecido-plano',
      operationId: 'uniao-gancho-u',
      failureMode: 'Gancho curto na altura sentada ou na saída horizontal (forquilha)',
      causeHypotheses: ['Imposição de arcos de pijama/malha', 'Saída de gancho residual em vez de bloco pélvico'],
      effect: 'Repuxo na virilha e ao sentar, pregas diagonais e achatamento posterior',
      severity: 'CRITICA',
      occurrenceEstimate: 'Confirmada no Caso Histórico 001 (v1)',
      detectability: 'MEDIA',
      evidenceIds: ['aldrich-6ed-easy-trouser-2015', 'freesewing-titan-4.10.2'],
      prevention: 'Restrição rígida de profundidade sentada +2 cm e saída de gancho no envelope real Aldrich/FreeSewing',
      detection: 'Auditor geométrico independente (G2/G3) + prancha 07-benchmark-formas-reais.svg',
      recovery: 'Montagem provisória em ponto longo + reserva lateral/entreperna antes de reforçar ou aparar',
      irreversible: false,
      gate: 'G3_ANATOMIA_REVISADA',
      owner: 'shorts-woven-adapter',
      verificationTest: 'Caso 001 sintético deve reprovar v1 e passar v2 em G2/G3',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-SHORT-02',
      category: 'short-tecido-plano',
      operationId: 'uniao-cos-corpo',
      failureMode: 'Cintura extremamente curva incompatível com tira de cós reta ou tira curta sem sobra',
      causeHypotheses: ['Rampa em S > 45 mm para fechar arco do gancho', 'Erro acumulado 2*n*e sem reserva na tira'],
      effect: 'Ondulação, pregas na cintura, enviesamento da viscose e falta de tecido ao fechar o anel do cós',
      severity: 'CRITICA',
      occurrenceEstimate: 'Confirmada no Caso Histórico 001 (v1)',
      detectability: 'ALTA',
      evidenceIds: ['palmer-alto-pants-2ed'],
      prevention: `Cintura nivelada/suave (<= 9°), opção de cós integrado, e tira separada com reserva de +${politicasReserva.tira_cos.reservaCorteMm / 10} cm`,
      detection: 'Auditor checa ângulo ~90°, desnível máximo e orçamento 2*n*e em G2/G4',
      recovery: 'Medir tira sobre o short já provado (lap-and-snip) antes de fechar o anel e aparar sobra',
      irreversible: false,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'reserve-engine',
      verificationTest: 'Orçamento de tolerância e troca cos_aplicado_reto <-> cos_integrado',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-SHORT-03',
      category: 'short-tecido-plano',
      operationId: 'prova-corpo-antes-acabamento',
      failureMode: 'Execução de Costura Francesa, reforço de gancho ou aparo antes da prova física',
      causeHypotheses: ['Manual v1 mandava chulear e reforçar a 2 mm antes de vestir'],
      effect: 'Impossibilidade de soltar pernas/quadril na prova, desperdício de tecido',
      severity: 'ALTA',
      occurrenceEstimate: 'Alta em fluxo doméstico sem checkpoint',
      detectability: 'ALTA',
      evidenceIds: ['palmer-alto-pants-2ed'],
      prevention: 'OperationGraph exige Estágio 2 (ponto longo 3,8 mm na linha nominal) + checkpoint G6->G7 antes do Estágio 3',
      detection: 'Auditoria do iniciante virtual (G4/G5) bloqueia operações irreversíveis antes da prova',
      recovery: 'Abrir somente o trecho apertado e aproveitar a reserva lateral prevista',
      irreversible: true,
      gate: 'G4_CONFECCAO_REVISADA',
      owner: 'virtual-beginner-auditor',
      verificationTest: 'Teste adversarial rejeita manual com costura francesa/aparo antes da prova',
      status: 'MITIGADO',
    },
    {
      failureId: 'FMEA-SHORT-04',
      category: 'short-tecido-plano',
      operationId: 'corte-viscose-pre-lavagem',
      failureMode: 'Encolhimento pós-lavagem ou corte fora de escala A4',
      causeHypotheses: ['Viscose plana encolhe 5–8% sem pré-lavar', 'Impressora com ajuste "Ajustar à página"'],
      effect: 'Peça encolhe até 3 cm no comprimento e 4 cm no quadril após lavar',
      severity: 'ALTA',
      occurrenceEstimate: 'Frequente em viscose sem pré-encolhimento',
      detectability: 'ALTA',
      evidenceIds: ['shaeffer-2008-fabric-guide'],
      prevention: 'Checklist bloqueante de pré-lavagem e quadrado 5×5 cm na página 1',
      detection: 'Briefing preditivo + auditar-short.py',
      recovery: 'Pré-lavar antes de riscar; reserva lateral e de barra absorvem variação residual menor',
      irreversible: true,
      gate: 'G1_ENTRADAS_VALIDAS',
      owner: 'briefing-validator',
      verificationTest: 'auditar-short.py e flag preLavado',
      status: 'MITIGADO',
    },
  ];
  return entradas.map(e => FmeaEntrySchema.parse(e));
}

export function avaliarPortoesShort({
  entradas,
  conflitosEntrada = [],
  auditoriaIndependente,
  auditoriaDidatica,
  provaFisicaRegistro = null,
}) {
  const bloqueiosG2 = bloqueiosDaAuditoria(auditoriaIndependente, 'G2_GEOMETRIA_CONFERIDA');
  const temCriticaG2 = bloqueiosG2.length > 0;
  const bloqueiosG3 = bloqueiosDaAuditoria(auditoriaIndependente, 'G3_ANATOMIA_REVISADA');
  const temCriticaG3 = bloqueiosG3.length > 0;
  const bloqueiosG4 = bloqueiosDaAuditoria(auditoriaIndependente, 'G4_CONFECCAO_REVISADA');
  const temCriticaG4 = bloqueiosG4.length > 0;

  const g0 = GateResultSchema.parse({
    id: 'G0_EVIDENCIA_TECNICA',
    status: 'PASS',
    resumo: 'Método fundamentado em Winifred Aldrich (6ª ed., pp. 166–170), Palmer & Alto (2ª ed., pp. 112–115) e benchmark MIT FreeSewing Titan/Paco v4.10.2.',
    evidencias: ['aldrich-6ed-easy-trouser-2015', 'palmer-alto-pants-2ed', 'freesewing-titan-4.10.2', 'freesewing-paco-4.10.2'],
    bloqueios: [],
    acoesUsuario: [],
    responsavel: 'methods/catalog',
  });

  const bloqueiosG1 = conflitosEntrada.filter(c => c.bloqueante).map(c => c.mensagem);
  const g1 = GateResultSchema.parse({
    id: 'G1_ENTRADAS_VALIDAS',
    status: bloqueiosG1.length > 0 ? 'FAIL' : 'PASS',
    resumo: bloqueiosG1.length > 0
      ? 'Conflito bloqueante nas entradas ou modo estrito incompatível com anatomia em tecido plano.'
      : (conflitosEntrada.length > 0
          ? 'Entradas válidas; conflitos com peça de referência de malha/pijama isolados com alerta explícito.'
          : 'Medidas corporais, tecido e configuração de máquina válidos e separados por origem.'),
    evidencias: ['medidas-corpo-validadas'],
    bloqueios: bloqueiosG1,
    acoesUsuario: conflitosEntrada.map(c => c.acaoRecomendada),
    responsavel: 'domain/validator',
  });

  const g2 = GateResultSchema.parse({
    id: 'G2_GEOMETRIA_CONFERIDA',
    status: temCriticaG2 ? 'FAIL' : 'PASS',
    resumo: temCriticaG2
      ? 'Auditor geométrico independente detectou deformação de contorno, desvio de costura ou falta de esquadro.'
      : 'Auditor geométrico independente aprovou polígonos fechados, pares <= 0,2 mm, esquadro ~90° na cintura e truing em U.',
    evidencias: temCriticaG2 ? [] : ['auditoria-independente', ...(auditoriaIndependente.comparacaoFreeSewing ? ['freesewing-benchmark'] : [])],
    bloqueios: bloqueiosG2,
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const g3 = GateResultSchema.parse({
    id: 'G3_ANATOMIA_REVISADA',
    status: temCriticaG3 ? 'FAIL' : 'PASS',
    resumo: temCriticaG3
      ? 'Risco anatômico crítico detectado (saída de gancho, altura sentada ou folga de passagem/coxa fora do envelope).'
      : 'Dimensões medidas no molde atendem profundidade dinâmica sentada, saídas de gancho F/C reais, coxa e passagem pelo quadril.',
    evidencias: ['envelope-aldrich-freesewing'],
    bloqueios: bloqueiosG3,
    acoesUsuario: [],
    responsavel: 'audit/independent-auditor',
  });

  const bloqueiosDidaticaG4 = Array.isArray(auditoriaDidatica?.bloqueiosPrecedencia)
    ? auditoriaDidatica.bloqueiosPrecedencia
    : ['Falta verificação da precedência das operações.'];
  const g4 = GateResultSchema.parse({
    id: 'G4_CONFECCAO_REVISADA',
    status: (temCriticaG4 || bloqueiosDidaticaG4.length > 0) ? 'FAIL' : 'PASS',
    resumo: (temCriticaG4 || bloqueiosDidaticaG4.length > 0)
      ? 'Falha na política de reservas do iniciante, compatibilidade do cós ou precedência reversível de montagem.'
      : 'Grafo de operações reversível antes do aparo/acabamento, orçamento de tolerâncias aprovado e reservas de iniciante garantidas.',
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
      ? 'Iniciante virtual encontrou lacunas ou instruções irreversíveis no manual.'
      : 'Manual de micro-operações aprovado na simulação literal de iniciante virtual (com máquina HD6805C e recuperação "E se der errado?").',
    evidencias: g5Fail ? [] : ['virtual-beginner-audit'],
    bloqueios: bloqueiosG5,
    acoesUsuario: [],
    responsavel: 'pedagogy/virtual-beginner',
  });

  const gatesTecnicosOk = portoesTecnicosPendentes([g0, g1, g2, g3, g4, g5]).length === 0;
  const ficha = avaliarFichaFisica(provaFisicaRegistro, { demo: entradas.demo, gatesTecnicosOk });
  const provaAprovada = ficha?.aprovado === true;
  const provaReprovada = ficha?.aprovado === false;

  const g6 = GateResultSchema.parse({
    id: 'G6_PROVA_FISICA_PENDENTE',
    status: !gatesTecnicosOk ? 'FAIL' : (provaAprovada || provaReprovada ? 'PASS' : 'PENDENTE'),
    resumo: !gatesTecnicosOk
      ? 'Bloqueado para corte/prova por falha nos portões técnicos G0–G5.'
      : (entradas.demo
          ? 'Modo DEMONSTRAÇÃO ativo — usar apenas para inspeção digital, NÃO cortar.'
          : 'Protótipo liberado EXCLUSIVAMENTE para prova física reversível no corpo (costura em ponto longo 3,8 mm antes de aparar reservas).'),
    evidencias: gatesTecnicosOk ? ['gates-g0-g5-aprovados'] : [],
    bloqueios: gatesTecnicosOk ? [] : ['Corrigir portões reprovados antes de liberar protótipo.'],
    acoesUsuario: gatesTecnicosOk && !entradas.demo
      ? ['Imprimir pág. 1 e conferir quadrado 5×5 cm', 'Pré-lavar tecido', 'Costurar as uniões e provar sentada e em pé antes de fechar o cós']
      : [],
    responsavel: 'quality/gates',
  });

  const g7 = GateResultSchema.parse({
    id: 'G7_PROVA_FISICA_APROVADA',
    status: provaAprovada ? 'PASS' : (provaReprovada ? 'FAIL' : 'PENDENTE'),
    resumo: provaAprovada
      ? `Prova física aprovada pelo usuário em ${ficha.data}.`
      : (provaReprovada
          ? 'Prova física registrou necessidade de ajuste; retornar para revisão semântica antes de novo corte.'
          : 'Aguardando prova física real no corpo (nenhum cálculo ou simulação substitui G7).'),
    evidencias: ficha ? [`prova-${ficha.data}`] : [],
    bloqueios: provaReprovada ? [ficha.relato] : [],
    acoesUsuario: provaAprovada ? [] : ['Registrar prova real via registrar_prova_short após vestir, sentar e caminhar.'],
    responsavel: 'usuario-humano',
  });

  const gates = [g0, g1, g2, g3, g4, g5, g6, g7];
  const liberadoParaPrototipoProva = gatesTecnicosOk && !entradas.demo;
  const maturidade = MaturityRecordSchema.parse({
    categoria: 'short-tecido-plano-cos-elastico',
    construcao: `${entradas.construcaoCos ?? 'cos_aplicado_reto'} / ${entradas.nivel ?? 'iniciante'}`,
    nivel: !gatesTecnicosOk ? (g0.status === 'PASS' ? 'M1' : 'M0') : (provaAprovada ? 'M5' : 'M3'),
    descricao: !gatesTecnicosOk
      ? 'A construção ainda precisa comprovar todos os portões técnicos.'
      : (provaAprovada
          ? 'M5: Provas físicas bem-sucedidas registradas nas condições documentadas.'
          : 'M3: Método fundamentado, auditoria independente e benchmark contra FreeSewing/Aldrich aprovados; aguardando nova prova física real (M4/M5).'),
    permiteCorteDefinitivo: provaAprovada,
    permitePrototipoProva: liberadoParaPrototipoProva,
    limites: [
      'Validado para tecido plano sem elasticidade (viscose, linho, tricoline, crepe).',
      'Não copiar curvatura/folga de peça de malha como restrição rígida.',
      'Caimento definitivo depende de prova individual no corpo (G7).',
    ],
  });

  const statusLiberacao = !gatesTecnicosOk
    ? 'BLOQUEADO_FALHA_ENGENHARIA'
    : (entradas.demo
        ? 'DEMONSTRACAO_NAO_CORTAR'
        : (provaAprovada ? 'APROVADO_EM_PROVA_FISICA' : 'PROTOTIPO_PARA_PROVA_FISICA'));

  const truthReport = TruthReportSchema.parse({
    schemaVersion: '2.0.0',
    statusLiberacao,
    comprovado: gatesTecnicosOk ? [
      'Geometria fechada sem autointerseções e casamentos de costura medidos nos polígonos finais (desvio <= 0,2 mm).',
      'Saída de gancho F/C e profundidade vertical confrontadas contra Aldrich (6ª ed.) e FreeSewing Titan/Paco v4.10.2.',
      `Reservas de segurança do iniciante presentes na linha de corte (${entradas.construcaoCos === 'cos_integrado' ? 'cós integrado sem tira separada' : 'tira do cós com +7,0 cm'}).`,
    ] : [],
    estimado: [
      'Encolhimento residual previsto conforme perfil têxtil até realização da pré-lavagem real.',
      'Ponto de partida provisório do elástico (ajustar obrigatoriamente no corpo antes de cortar).',
    ],
    assumido: [
      entradas.preLavado
        ? 'Usuário confirmou pré-lavagem do tecido.'
        : 'Tecido ainda NÃO pré-lavado: pré-lavar antes de riscar/cortar.',
      'Simetria direita/esquerda padrão.',
    ],
    pendente: provaAprovada
      ? []
      : ['Prova física real no corpo (em pé, caminhando e sentada em cadeira dura) para liberar G7 e acabamentos irreversíveis.'],
    refutado: conflitosEntrada.map(c => c.mensagem),
    desconhecido: [
      'Encolhimento real do seu lote específico de tecido até executar pré-lavagem e treino em retalho.',
      'Firmeza e retorno reais do elástico comprado (devem ser testados no corpo antes de cortar).',
      'Assimetria esquerda/direita real do corpo e postura dinâmica (observáveis apenas na prova G7).',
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
