import { z } from 'zod';
import { contextoDeModelagem, proporModelagemAtelie } from './propostas-atelie.mjs';

const texto = z.string().trim().min(1).max(1000);
const medida = z.object({
  nome: texto,
  tipo: z.enum(['corpo', 'roupa_desejada', 'peca_de_referencia', 'tecido', 'aviamento']),
  comoMedir: texto.describe('Onde vai a fita, a posição do corpo ou da peça e o trajeto da medida.'),
  valorCm: z.number().finite().positive().optional(),
  origem: z.enum(['medida_confirmada', 'escolha_confirmada', 'estimativa', 'ficticia']).optional(),
  indispensavel: z.boolean().default(true),
}).strict();

export const pedidoBriefingAtelie = z.object({
  referencia: texto.optional().describe('Foto, link, peça existente ou descrição da ideia.'),
  proposta: texto.optional().describe('Silhueta, partes que serão mantidas e adaptações explicadas à pessoa.'),
  croquiApresentado: z.boolean().default(false),
  tecido: texto.optional().describe('Escolha proposta ou verificada, com efeito no caimento e no trabalho.'),
  modelagem: contextoDeModelagem.optional().describe('Família, construção, caimento, tecido e preferências discutidos com a pessoa.'),
  medidas: z.array(medida).max(40).default([]),
  pendencias: z.array(texto).max(20).default([]).describe('Decisões ainda abertas que afetam o molde ou a prova.'),
  confirmado: z.boolean().default(false).describe('A pessoa aceitou a proposta e as escolhas que afetam o molde.'),
}).strict();

export function conferirBriefingAtelie({ referencia, proposta, croquiApresentado, tecido, modelagem, medidas, pendencias, confirmado }) {
  const consultoria = modelagem ? proporModelagemAtelie(modelagem) : null;
  const medidasPendentes = medidas.filter(m => m.indispensavel && (m.valorCm == null ||
    (m.origem !== 'medida_confirmada' && !(m.tipo === 'roupa_desejada' && m.origem === 'escolha_confirmada'))));
  const preparacaoPendente = [
    ...(!proposta ? ['Explicar a proposta e os detalhes a preservar ou adaptar.'] : []),
    ...(!croquiApresentado ? ['Mostrar o croqui vestido, com detalhe ampliado quando necessário.'] : []),
    ...(!tecido ? ['Recomendar ou conferir o tecido e explicar como ele vai se comportar.'] : []),
    ...(!medidas.length ? ['Identificar as medidas exigidas por esta roupa e reaproveitar as já confirmadas.'] : []),
    ...(consultoria?.escolhasParaGerar ?? []),
    ...pendencias,
  ];
  let etapa = 'validar_molde_da_categoria';
  if (!referencia) etapa = 'entender_a_referencia';
  else if (!proposta || !croquiApresentado || !tecido) etapa = 'apresentar_proposta_visual';
  else if (preparacaoPendente.length || medidasPendentes.length) etapa = 'completar_o_briefing';
  else if (!confirmado) etapa = 'confirmar_com_a_pessoa';
  else if (consultoria && !consultoria.podeValidarCategoria) etapa = 'briefing_confirmado_em_estudo';
  return {
    etapa, podeValidarMolde: etapa === 'validar_molde_da_categoria', preparacaoPendente, medidasPendentes,
    ...(consultoria ? { consultoria } : {}),
  };
}
