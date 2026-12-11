import { z } from 'zod';
import { GATE_IDS } from '../domain/contracts.mjs';

const texto = valor => typeof valor === 'string' && valor.trim().length > 0;
const portoesDaAuditoriaIndependente = GATE_IDS.slice(2, 5);

export function portoesTecnicosPendentes(gates) {
  const registros = Array.isArray(gates) ? gates : [];
  return GATE_IDS.slice(0, 6).filter(id => {
    const correspondentes = registros.filter(gate => gate?.id === id);
    if (correspondentes.length !== 1) return true;
    const [gate] = correspondentes;
    return gate.status !== 'PASS' || !Array.isArray(gate.evidencias) || !gate.evidencias.some(texto)
      || (gate.bloqueios !== undefined && (!Array.isArray(gate.bloqueios) || gate.bloqueios.length > 0));
  });
}

export function bloqueiosDaAuditoria(auditoria, id) {
  const { auditor, achados, aprovadoTecnicamente, dimensoesObservadasMm, dimensoesGlobaisObservadasMm } = auditoria ?? {};
  const medidas = dimensoesObservadasMm ?? dimensoesGlobaisObservadasMm ?? {};
  if (!texto(auditor) || !Array.isArray(achados) || typeof aprovadoTecnicamente !== 'boolean'
      || !Object.values(medidas).some(valor => Number.isFinite(valor) && valor > 0)) {
    return ['Falta auditoria independente dos contornos finais com dimensões observadas.'];
  }
  const criticos = achados.filter(a => ['CRITICA', 'ALTA'].includes(a?.severidade));
  if (criticos.some(a => !portoesDaAuditoriaIndependente.includes(a.gate))
      || (!aprovadoTecnicamente && criticos.length === 0)) {
    return ['A auditoria independente tem resultado técnico inconclusivo.'];
  }
  return criticos.filter(a => a.gate === id).map(a => `${a.codigo}: ${a.titulo} (${a.observado} vs ${a.esperado})`);
}

export function bloqueiosDaDidatica(auditoria) {
  if (!Array.isArray(auditoria?.lacunas) || !Array.isArray(auditoria.bloqueiosPrecedencia)) {
    return ['Falta auditoria didática das operações de montagem.'];
  }
  const bloqueios = [...auditoria.lacunas, ...auditoria.bloqueiosPrecedencia];
  if (bloqueios.length) return bloqueios;
  if (auditoria.aprovado !== true || auditoria.checkpointProvaPresente !== true || !(auditoria.totalMicroOperacoes > 0)) {
    return ['A auditoria didática não comprovou a sequência e o momento da prova física.'];
  }
  return [];
}

const fichaFisica = z.object({ data: z.string().date(), aprovado: z.boolean(), relato: z.string().trim().min(1) });

export function avaliarFichaFisica(registro, { demo, gatesTecnicosOk }) {
  if (demo || !gatesTecnicosOk || !registro) return null;
  const resultado = fichaFisica.safeParse(registro);
  return resultado.success ? resultado.data : null;
}


export function aplicarFichaFisicaAoRegistro(qualidade, registro, { demo }) {
  const gatesTecnicosOk = qualidade?.gatesTecnicosOk === true && portoesTecnicosPendentes(qualidade.gates).length === 0;
  const gates = Array.isArray(qualidade?.gates) ? qualidade.gates : [];
  const g6 = gates.find(gate => gate?.id === 'G6_PROVA_FISICA_PENDENTE');
  const g7 = gates.find(gate => gate?.id === 'G7_PROVA_FISICA_APROVADA');
  const ficha = avaliarFichaFisica(registro, { demo, gatesTecnicosOk });
  if (registro.aprovado && (!ficha || !g6 || !g7 || !qualidade.maturidade || !qualidade.truthReport)) {
    throw new Error('Aprovação física exige portões técnicos G0–G5 completos e uma ficha válida.');
  }
  if (!ficha || !g6 || !g7) return;

  g6.status = 'PASS';
  g6.resumo = 'Prova física registrada.';
  g6.evidencias = [...new Set([...(g6.evidencias ?? []), `prova-${ficha.data}`])];
  g7.status = ficha.aprovado ? 'PASS' : 'FAIL';
  g7.resumo = ficha.aprovado ? `Prova física aprovada em ${ficha.data}.` : 'A prova física registrou necessidade de ajuste.';
  g7.evidencias = [`prova-${ficha.data}`];
  g7.bloqueios = ficha.aprovado ? [] : [ficha.relato];
  g7.acoesUsuario = ficha.aprovado ? [] : ['Ajuste a região apontada e faça nova prova.'];
  if (ficha.aprovado) {
    qualidade.maturidade.nivel = 'M5';
    qualidade.maturidade.descricao = 'M5: Prova física aprovada nas condições registradas.';
    qualidade.maturidade.permiteCorteDefinitivo = true;
    qualidade.truthReport.statusLiberacao = 'APROVADO_EM_PROVA_FISICA';
    qualidade.truthReport.pendente = [];
  }
}
