import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { comparar, ficha, idVersao, piloto, provaPessoal, registrarProva, revisao, revisar } from './laboratorio.mjs';
import { modelar, VERSAO } from './modelo.mjs';
import { modelarBlusinha } from './blusinha.mjs';
import { gerarBlusinha, pedidoBlusinha } from './prova-blusinha.mjs';
import { gerarAulasBlusinha } from './aula-blusinha.mjs';
import { gerarAulasShort } from './aula-short.mjs';
import {
  auditarPecaShort,
  diagnosticarProvaShort,
  diagnosticoShortSchema,
  gerarShort,
  pedidoShort,
  registrarProvaShort,
  registroProvaShortSchema,
  revisaoShortSchema,
  revisarShort,
  validarBriefingShort,
} from './prova-short.mjs';
import { simularShortAB } from './simulacao-short.mjs';
import { diagnosticarProvaUnificado } from './v2/pedagogy/diagnostico-diferencial.mjs';
import { medidasKimono, modelarKimono } from './kimono.mjs';
import { gerarPreviaKimono } from './previa-kimono.mjs';
import {
  auditarPecaKimono,
  gerarKimono,
  pedidoKimono,
  registrarProvaKimono,
  registroProvaKimonoSchema,
  validarBriefingKimono,
} from './prova-kimono.mjs';
import { medidasShort } from './short.mjs';
import { gerarCafetaDemonstracao } from './cafeta.mjs';
import { conferirBriefingAtelie, pedidoBriefingAtelie } from './briefing-atelie.mjs';
import { ACABAMENTOS_ATELIE, FAMILIAS_ATELIE, TECIDOS_ESTUDO, ESCOLA_ATELIE, DIAGNOSTICOS_BANCADA, planejarFamilia, estudarAmostra, diagnosticarBancada } from './atelie-visual.mjs';
import { VIDEOS_ATELIE } from './videos-atelie-verificados.mjs';
import { listarDesignsFreeSewing, VERSAO_FREESEWING } from './v2/freesewing/catalogo.mjs';
import { consultarModeloFreeSewing, pedidoPreviaFreeSewing } from './v2/freesewing/previa.mjs';
import { salvarEstudoSaiaJardim, salvarPreviaFreeSewing } from './v2/freesewing/exportar-previa.mjs';
import { estudoSaiaJardimSchema } from './v2/freesewing/saia-jardim.mjs';
import { contextoDeModelagem, proporModelagemAtelie } from './propostas-atelie.mjs';
import { consultarTermoIlustrado, midiaDaTecnica, midiasDaConsultoria, visualDoModelo } from './briefing-visuais.mjs';
import manifesto from '../plugin.json' with { type: 'json' };

async function resolverRaiz() {
  const arg = process.argv[2];
  if (arg && arg.toLowerCase().endsWith('.json')) {
    const { raiz } = JSON.parse(await readFile(arg, 'utf8'));
    if (!path.isAbsolute(raiz)) throw new Error('O pacote deve indicar a pasta absoluta do projeto local.');
    return raiz;
  }
  const dir = arg || process.env.COSTUREIRA_RAIZ;
  if (!dir || !path.isAbsolute(dir)) {
    throw new Error('Informe um arquivo JSON com { "raiz": "..." } ou a pasta absoluta do projeto local.');
  }
  return dir;
}

const raiz = await resolverRaiz();
const server = new McpServer({ name: 'costureira-local', version: manifesto.version }, {
  instructions: 'Use a skill briefing-de-atelie para roupas novas. Antes de pedir uma escolha, chame propor_modelagem_de_atelie e mostre a imagem que acompanha cada opção. Aponte o detalhe visível em palavras simples antes do nome técnico. Mostre a roupa vestida quando a escolha depende do caimento e a vista de lado ou do avesso para um acabamento. Use explicar_termo_de_costura se uma palavra for nova para a pessoa. Reúna as escolhas confirmadas em conferir_briefing_de_atelie. Após o aceite, valide a variante disponível antes de gerar o molde. Identifique demonstrações com medidas fictícias.',
});

function ferramenta(nome, description, schema, readOnly, executar, ilustrar) {
  server.registerTool(nome, {
    description,
    inputSchema: z.object(schema).strict(),
    annotations: {
      readOnlyHint: readOnly, destructiveHint: false, idempotentHint: readOnly, openWorldHint: false,
    },
  }, async args => {
    try {
      const resultado = await executar(args);
      return { content: [{ type: 'text', text: JSON.stringify(resultado, null, 2) }, ...(ilustrar?.(resultado) ?? [])] };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err.message }] };
    }
  });
}

ferramenta('catalogo_atelie_visual', 'Lista exercícios, tecidos, acabamentos, referências em vídeo e famílias de roupas.', {}, true, () => ({
  familias: FAMILIAS_ATELIE, tecidos: TECIDOS_ESTUDO, escola: ESCOLA_ATELIE,
  acabamentos: ACABAMENTOS_ATELIE, diagnosticos: DIAGNOSTICOS_BANCADA, videos: VIDEOS_ATELIE,
}));
ferramenta('catalogo_freesewing', 'Busca todos os projetos FreeSewing instalados por nome, descrição, grupo, família ou tipo.', {
  consulta: z.string().trim().max(180).optional(),
  grupo: z.string().trim().max(60).optional(),
  familia: z.string().trim().max(60).optional(),
  tipo: z.enum(['molde', 'bloco', 'componentes']).optional(),
}, true, argumentos => {
  const projetos = listarDesignsFreeSewing(argumentos);
  return { versao: VERSAO_FREESEWING, total: projetos.length, projetos };
});
ferramenta('consultar_modelo_freesewing', 'Mostra a imagem, as medidas originais exigidas, a autoria e a documentação de um projeto.', {
  id: pedidoPreviaFreeSewing.shape.id,
}, true, ({ id }) => {
  const modelo = consultarModeloFreeSewing(id);
  return { ...modelo, visual: visualDoModelo(id, modelo.descricao) };
}, midiaDaTecnica);
ferramenta('gerar_previa_freesewing', 'Salva uma vista de estudo sem escala. Usa um perfil fictício ou medidas completas em milímetros, com ângulos em graus. A prévia não libera molde ou corte.',
  pedidoPreviaFreeSewing.shape, false, argumentos => salvarPreviaFreeSewing(raiz, argumentos));
ferramenta('estudar_saia_jardim', 'Compara o bloco Sarah real com o evasê Jardim nas linhas nominais e registra as pendências G0–G7. Saída sem escala para estudo.',
  estudoSaiaJardimSchema.shape, false, argumentos => salvarEstudoSaiaJardim(raiz, argumentos));
ferramenta('propor_modelagem_de_atelie', 'Use durante o briefing. Sugere referências de molde, explica o efeito do caimento, oferece acabamento por região e devolve uma pergunta para continuar a conversa.',
  contextoDeModelagem.shape, true, proporModelagemAtelie, midiasDaConsultoria);
ferramenta('explicar_termo_de_costura', 'Mostra a figura de bancada e a explicação em linguagem comum para um termo de costura.',
  { termo: z.string().trim().min(1).max(80) }, true, ({ termo }) => consultarTermoIlustrado(termo), midiaDaTecnica);
ferramenta('diagnosticar_falha_bancada', 'Mostra hipóteses, teste reversível e limites para falha de costura; nunca confirma diagnóstico automaticamente.', {id:z.string().trim().min(1).max(100)}, true, ({id})=>diagnosticarBancada(id));
ferramenta('planejar_nova_familia', 'Organiza a pesquisa por construção, com métodos candidatos e evidências exigidas. Informe o id da variante quando conhecido.', {
  id: z.string().trim().min(1).max(100),
  construcao: z.string().trim().min(1).max(100).optional(),
}, true, ({ id, construcao }) => planejarFamilia(id, construcao));
const medicaoRetalho = z.object({
  antesCm: z.number().positive().optional(),
  depoisCm: z.number().positive().optional(),
  repousoCm: z.number().positive().optional(),
  esticadoCm: z.number().positive().optional(),
  recuperadoCm: z.number().positive().optional(),
}).strict();
ferramenta('estudar_amostra_tecido', 'Calcula as medidas de um retalho no comprimento e na largura, distingue estrutura e composição e lista pendências.', {
  ...medicaoRetalho.shape,
  eixos: z.object({ comprimento: medicaoRetalho.optional(), largura: medicaoRetalho.optional() }).strict().optional(),
  estrutura: z.enum(['plano', 'malha', 'desconhecida']).optional(),
  composicao: z.string().max(200).optional(),
  larguraUtilCm: z.number().positive().optional(),
  desfia: z.enum(['pouco', 'muito', 'nao_testado']).optional(),
  ferro: z.enum(['ok', 'problema', 'nao_testado']).optional(),
  costura: z.enum(['ok', 'problema', 'nao_testado']).optional(),
}, true, estudarAmostra);

ferramenta('conferir_briefing_de_atelie',
  'Organiza a conversa sobre uma roupa nova. Com modelagem, propõe moldes, acabamentos e a próxima pergunta. Confere croqui, tecido, medidas indispensáveis e aceite.',
  pedidoBriefingAtelie.shape, true, conferirBriefingAtelie, resultado =>
    resultado.etapa === 'apresentar_proposta_visual' && resultado.consultoria
      ? midiasDaConsultoria(resultado.consultoria) : []);

ferramenta('gerar_cafeta_demonstracao',
  'Gera o molde A4 e o guia de bancada de um vestido cafetã midi de medidas fictícias, para estudo.',
  { id: z.string().optional() }, false, ({ id }) => gerarCafetaDemonstracao(raiz, id));

ferramenta('estado_local', 'Informa a versão v2, maturidade por família e caminhos do projeto local, sem ler medidas pessoais.', {}, true, () => ({
  versao: manifesto.version,
  versaoMotorVestido: VERSAO,
  maturidade: {
    shortTecidoPlano: 'M3 (bloco Aldrich + benchmark FreeSewing Titan/Paco + portões G0–G7; aguarda nova prova física G7)',
    blusinhaTecidoPlano: 'M3 (contrato v2 + reservas + benchmark FreeSewing Bella/Breanna + portões G0–G7)',
    vestidoMidi: 'M3 (contrato v2 + reservas + portões G0–G7)',
    kimonoTecidoPlano: 'M3 (Aldrich + Joseph-Armstrong + Reader\'s Digest + Shaeffer + FreeSewing Breanna + portões G0–G7)',
  },
  projeto: raiz,
  demonstracao: path.join(raiz, 'output', 'demonstracao'),
  shorts: path.join(raiz, 'output', 'shorts'),
  kimonos: path.join(raiz, 'output', 'kimonos'),
  simulacaoVirtual: path.join(raiz, 'output', 'simulacao-virtual'),
  instrucoes: path.join(raiz, 'README.md'),
  medidas: path.join(raiz, 'MEDIDAS.md'),
}));
ferramenta('gerar_piloto', 'Gera a demonstração A/B fictícia do vestido em PDF A4 1:1 e SVG. Se já existir, use comparar.', {}, false, () => piloto(raiz));
ferramenta('comparar', 'Compara dimensões em mm de duas versões exportadas do vestido.', {
  anterior: idVersao, nova: idVersao,
}, true, ({ anterior, nova }) => comparar(raiz, anterior, nova));
ferramenta('gerar_prova', 'Gera uma versão de prova parcial do vestido usando os arquivos da pasta privado, com guia contínuo de bancada, costura francesa padrão e detalhamento na Singer HD6805C.', {
  id: idVersao, pedido: z.string().trim().min(1).max(2000).optional(),
}, false, ({ id, pedido }) => provaPessoal(raiz, id, pedido));
ferramenta('gerar_blusinha', 'Gera protótipo da blusinha de tecido plano (molde A4 1:1, benchmark FreeSewing Bella/Breanna e guia contínuo de bancada com francesa padrão e detalhamento na HD6805C).', pedidoBlusinha.shape, false, args => gerarBlusinha(raiz, args));
ferramenta('gerar_aulas_blusinha', 'Gera o simulador didático 3D no Blender para uma versão existente da blusinha.', { id: idVersao }, false, ({ id }) => gerarAulasBlusinha(raiz, id));
ferramenta('validar_briefing_short', 'Valida medidas, conflitos com peça de referência de malha, reservas do iniciante, portões G0–G5 e compara Cós Aplicado c/ Reserva (+7 cm) vs. Cós Integrado antes de gerar arquivos.', {
  medidas: medidasShort.optional(),
}, true, args => validarBriefingShort(raiz, args));
ferramenta('gerar_short', 'Gera o protótipo v2 completo do short de tecido plano (fail-closed pelos portões G0–G5): molde A4 1:1 com reservas de segurança, francesa padrão, guia contínuo de bancada c/ detalhamento na HD6805C, SVGs 03–07 e kit-de-prova.md.', pedidoShort.shape, false, args => gerarShort(raiz, args));
ferramenta('auditar_peca', 'Executa auditoria geométrica e anatômica independente, benchmark FreeSewing/Aldrich, FMEA e simulação de iniciante virtual sobre qualquer peça gerada (short, blusinha, vestido ou kimono).', {
  id: idVersao,
  tipoPeca: z.enum(['short', 'blusinha', 'vestido', 'kimono']).default('short'),
}, true, async ({ id, tipoPeca }) => {
  if (tipoPeca === 'short') return auditarPecaShort(raiz, { id });
  if (tipoPeca === 'kimono') return auditarPecaKimono(raiz, { id });
  if (tipoPeca === 'blusinha') {
    const reg = JSON.parse((await readFile(path.join(raiz, 'output', 'blusinhas', 'v-' + id.toLowerCase(), 'registro.json'), 'utf8')).replace(/^\uFEFF/, ''));
    const modelo = modelarBlusinha(reg.entradas);
    return {
      id,
      tipoPeca: 'blusinha',
      schemaVersion: '2.0.0',
      statusMolde: modelo.statusMolde,
      politicasReserva: modelo.politicasReserva,
      auditoriaIndependente: modelo.auditoriaIndependente,
      auditoriaDidatica: modelo.auditoriaDidatica,
      qualidade: modelo.qualidade,
      fmea: modelo.fmea,
    };
  }
  const pastaVestido = id === 'A' || id === 'B'
    ? path.join(raiz, 'output', 'demonstracao', id)
    : path.join(raiz, 'output', 'revisoes', 'v-' + id);
  const reg = JSON.parse((await readFile(path.join(pastaVestido, 'registro.json'), 'utf8')).replace(/^\uFEFF/, ''));
  const modelo = modelar(reg.dados);
  return {
    id,
    tipoPeca: 'vestido',
    schemaVersion: '2.0.0',
    statusMolde: modelo.statusMolde,
    politicasReserva: modelo.politicasReserva,
    auditoriaIndependente: modelo.auditoriaIndependente,
    auditoriaDidatica: modelo.auditoriaDidatica,
    qualidade: modelo.qualidade,
    fmea: modelo.fmea,
  };
});
ferramenta('revisar_short', 'Cria nova revisão versionada do short preservando a versão anterior, aplicando ajustes semânticos (barra preservando gancho, folga de quadril/coxa, troca de cós ou acabamento) e gerando comparação A/B.', revisaoShortSchema.shape, false, args => revisarShort(raiz, args));
ferramenta('diagnosticar_prova_short', 'Investiga sintomas relatados na prova costurada do short (ex.: "repuxa quando sento", "apertado na coxa/bumbum", "parei aqui") antes de alterar o molde.', diagnosticoShortSchema.shape, true, args => diagnosticarProvaShort(raiz, args));
ferramenta('diagnosticar_prova', 'Biblioteca de diagnóstico diferencial (Anexo A.6) para qualquer peça (short, blusinha, vestido ou kimono): lista causas alternativas, teste reversível para confirmar e contraindicações antes de cortar.', {
  tipoPeca: z.enum(['short', 'blusinha', 'vestido', 'kimono']),
  relato: z.string().trim().min(1).max(2000),
  etapaAtual: z.string().trim().max(200).optional(),
}, true, ({ tipoPeca, relato, etapaAtual }) => diagnosticarProvaUnificado({ tipoPeca, relato, etapaAtual: etapaAtual ?? null }));
ferramenta('validar_briefing_kimono', 'Valida medidas, reservas de iniciante, plano de corte, tabela da chapa HD6805C e portões G0–G5 para o Kimono Drop-Shoulder antes de gerar arquivos.', {
  medidas: medidasKimono.optional(),
}, true, args => validarBriefingKimono(raiz, args));
ferramenta('gerar_kimono', 'Gera o protótipo v2 completo do Kimono Drop-Shoulder (fail-closed G0–G5): guia contínuo de bancada com francesa padrão e detalhamento na HD6805C, prancha real das peças, molde A4 1:1 com croqui vestido, briefing visual, SVGs 03–07 e kit-de-prova.md.', pedidoKimono.shape, false, args => gerarKimono(raiz, args));
ferramenta('gerar_previa_kimono', 'Gera uma prévia de bancada contínua (PDF A4 1:1 + guia contínuo + registro auditável) a partir de uma versão existente de kimono aberto em viscose, herdando demo da origem.', {
  anterior: idVersao,
  nova: idVersao,
}, false, ({ anterior, nova }) => gerarPreviaKimono(raiz, anterior, nova));
ferramenta('registrar_prova_kimono', 'Registra a prova física real do kimono no corpo e atualiza G7 / maturidade M5.', registroProvaKimonoSchema.shape, false, args => registrarProvaKimono(raiz, args));
ferramenta('registrar_prova_short', 'Registra o relato físico real de prova do short e atualiza o portão G7 / maturidade M5 apenas após validação real no corpo.', registroProvaShortSchema.shape, false, args => registrarProvaShort(raiz, args));
ferramenta('gerar_aulas_short', 'Gera vídeos MP4 e quadros HD opcionais no Blender 5.2 para demonstrar manobras espaciais (espelhamento e encaixe em U).', { id: idVersao }, false, ({ id }) => gerarAulasShort(raiz, id));
ferramenta('simular_short_ab', 'Roda simulação visual A/B no Blender apenas como apoio didático (não certifica caimento real).', { idA: idVersao, idB: idVersao }, false, args => simularShortAB(raiz, args));
ferramenta('revisar', 'Cria nova versão do vestido a partir de uma versão existente e aplica acréscimo em cm na manga ou fenda.', revisao.shape, false, args => revisar(raiz, args));
ferramenta('registrar_prova', 'Guarda um relato de prova física do vestido fornecido pelo usuário.', ficha.shape, false, args => registrarProva(raiz, args));
await server.connect(new StdioServerTransport());
