/**
 * Auditor didático ("Iniciante Virtual", Norma Anexo A.2).
 * Percorre o OperationGraph literalmente sem preencher lacunas por experiência prévia
 * e bloqueia G4/G5 caso qualquer operação irreversível ocorra antes da prova física (G7)
 * ou caso falte instrução essencial (faces, linha nominal, máquina, recuperação).
 */

export function auditarInicianteVirtual({
  operationGraph,
  construcaoCos,
  experiencia = 'iniciante',
  montagemDireta = false,
}) {
  const bloqueiosPrecedencia = [];
  const lacunas = [];

  if (!Array.isArray(operationGraph) || operationGraph.length === 0) {
    return {
      aprovado: false,
      bloqueiosPrecedencia: ['OperationGraph vazio: nenhuma operação definida.'],
      lacunas: ['Faltam instruções de montagem.'],
    };
  }

  let indiceCheckpointProva = -1;
  const idsVistos = new Set();

  for (const [idx, op] of operationGraph.entries()) {
    // 1. Checa pré-condições já satisfeitas
    for (const pre of op.preCondicoes || []) {
      if (pre.startsWith('op-') && !idsVistos.has(pre)) {
        bloqueiosPrecedencia.push(`Operação ${op.id} referencia pré-condição não executada anteriormente: ${pre}`);
      }
    }
    idsVistos.add(op.id);

    if (op.requerCheckpointProvaG7) {
      indiceCheckpointProva = idx;
    }

    // 2. O aparo local da francesa exige conferência da união antes de cortar a sobra.
    if (!montagemDireta && op.estagio === 'estagio_2_prova_reversivel') {
      const conferenciaLocal = op.conferenciaLocalAntesDoAparo;
      const francesaComConferencia = op.irreversivel && conferenciaLocal
        && op.acao.startsWith(conferenciaLocal) && /avesso com avesso/i.test(op.acao);
      if (op.irreversivel && !francesaComConferencia) {
        bloqueiosPrecedencia.push(`Operação de prova ${op.id} marcada como irreversível antes do checkpoint G7.`);
      }
      if (!francesaComConferencia && /francesa|aparar reserva|apare a reserva|2ª costura.*refor[cç]o/i.test(op.acao) && !/N[ÃA]O faça Costura Francesa|N[ÃA]O faça zigue-zague|N[ÃA]O.*apare/i.test(op.acao)) {
        bloqueiosPrecedencia.push(`Operação de prova ${op.id} instrui acabamento ou aparo irreversível antes da prova física.`);
      }
    }

    if (op.estagio === 'estagio_3_acabamento_definitivo' && indiceCheckpointProva < 0) {
      bloqueiosPrecedencia.push(`Operação definitiva ${op.id} executada sem checkpoint obrigatório de prova física (G6 -> G7).`);
    }

    // 3. No cós aplicado com tira separada para iniciante, proíbe fechar o anel antes de medir no short montado
    if (construcaoCos !== 'cos_integrado' && op.id === 'op-7-cos-medido-no-short-e-elastico') {
      if (!/N[ÃA]O feche o anel|medir.*short|no centro das costas.*marque/i.test(op.acao)) {
        lacunas.push(`Operação ${op.id} não protege contra fechar o anel do cós sem medir no short montado.`);
      }
    }

    // 4. Completude literal para iniciante
    if (!op.facesContato || !op.linhaCosturaNominal || !op.eSeDerErrado || !op.inspecao || !op.maquinaConfig) {
      lacunas.push(`Operação ${op.id} está incompleta (faltam faces, linha nominal, máquina, inspeção ou recuperação).`);
    }
  }

  if (indiceCheckpointProva < 0) {
    bloqueiosPrecedencia.push('Falta etapa explícita de checkpoint de prova física no corpo (em pé e sentada).');
  }

  return {
    aprovado: bloqueiosPrecedencia.length === 0 && lacunas.length === 0,
    experienciaAvaliada: experiencia,
    totalMicroOperacoes: operationGraph.length,
    checkpointProvaPresente: indiceCheckpointProva >= 0,
    bloqueiosPrecedencia,
    lacunas,
  };
}
