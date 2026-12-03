/**
 * Auditor didático ("Iniciante Virtual", Norma Anexo A.2).
 * Percorre o OperationGraph literalmente sem preencher lacunas por experiência prévia
 * e bloqueia G4/G5 caso qualquer operação irreversível ocorra antes da prova física (G7)
 * ou caso falte instrução essencial (faces, linha nominal, máquina, recuperação).
 */

export function auditarInicianteVirtual({ operationGraph, construcaoCos, experiencia = 'iniciante' }) {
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
      if (op.estagio !== 'estagio_2_prova_reversivel' || op.irreversivel || indiceCheckpointProva >= 0) {
        bloqueiosPrecedencia.push(`Checkpoint ${op.id} deve ser único, reversível e estar na etapa de prova.`);
      } else {
        indiceCheckpointProva = idx;
      }
    }

    // 2. Nenhuma costura definitiva irreversível / aparo / francesa pode ocorrer antes do checkpoint de prova física
    const estagioProvaOuCorte = op.estagio === 'estagio_1_corte' || op.estagio === 'estagio_2_prova_reversivel';
    if (estagioProvaOuCorte && op.estagio === 'estagio_2_prova_reversivel') {
      if (op.irreversivel) {
        bloqueiosPrecedencia.push(`Operação de prova ${op.id} marcada como irreversível antes do checkpoint G7.`);
      }
      if (/francesa|aparar reserva|apare a reserva|2ª costura.*refor[cç]o/i.test(op.acao) && !/N[ÃA]O faça Costura Francesa|N[ÃA]O faça zigue-zague|N[ÃA]O.*apare/i.test(op.acao)) {
        bloqueiosPrecedencia.push(`Operação de prova ${op.id} instrui acabamento ou aparo irreversível antes da prova física.`);
      }
    }

    if (op.estagio === 'estagio_3_acabamento_definitivo' && (indiceCheckpointProva < 0 || indiceCheckpointProva >= idx)) {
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
