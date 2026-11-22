import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { comparar, ficha, idVersao, piloto, provaPessoal, registrarProva, revisao, revisar } from './laboratorio.mjs';
import { VERSAO } from './modelo.mjs';
import { gerarBlusinha, pedidoBlusinha } from './prova-blusinha.mjs';
import { gerarAulasBlusinha } from './aula-blusinha.mjs';
import { gerarAulasShort } from './aula-short.mjs';
import { exportarCloShort } from './clo-short.mjs';
import {
  diagnosticarProvaShort,
  diagnosticoShortSchema,
  gerarShort,
  pedidoShort,
  registrarProvaShort,
  registroProvaShortSchema,
  revisaoShortSchema,
  revisarShort,
} from './prova-short.mjs';
import { simularShortAB } from './simulacao-short.mjs';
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
const server = new McpServer({ name: 'costureira-local', version: manifesto.version });

function ferramenta(nome, description, schema, readOnly, executar) {
  server.registerTool(nome, {
    description,
    inputSchema: z.object(schema).strict(),
    annotations: {
      readOnlyHint: readOnly, destructiveHint: false, idempotentHint: readOnly, openWorldHint: false,
    },
  }, async args => {
    try {
      return { content: [{ type: 'text', text: JSON.stringify(await executar(args), null, 2) }] };
    } catch (err) {
      return { isError: true, content: [{ type: 'text', text: err.message }] };
    }
  });
}

ferramenta('estado_local', 'Informa a versão e os caminhos do projeto, sem ler medidas pessoais.', {}, true, () => ({
  versao: manifesto.version,
  versaoMotorVestido: VERSAO,
  projeto: raiz,
  demonstracao: path.join(raiz, 'output', 'demonstracao'),
  shorts: path.join(raiz, 'output', 'shorts'),
  simulacaoVirtual: path.join(raiz, 'output', 'simulacao-virtual'),
  instrucoes: path.join(raiz, 'README.md'),
  medidas: path.join(raiz, 'MEDIDAS.md'),
}));
ferramenta('gerar_piloto', 'Gera a demonstração A/B fictícia uma vez, em PDF A4 1:1 e SVG. Se já existir, use comparar.', {}, false, () => piloto(raiz));
ferramenta('comparar', 'Compara dimensões em mm de duas versões exportadas da mesma origem.', {
  anterior: idVersao, nova: idVersao,
}, true, ({ anterior, nova }) => comparar(raiz, anterior, nova));
ferramenta('gerar_prova', 'Gera uma versão de prova parcial usando os três arquivos preenchidos na pasta privado do projeto.', {
  id: idVersao, pedido: z.string().trim().min(1).max(2000).optional(),
}, false, ({ id, pedido }) => provaPessoal(raiz, id, pedido));
ferramenta('gerar_blusinha', 'Gera o pacote completo da blusinha de tecido plano (decote redondo, botões, barra curva e mangas com elástico) no nível escolhido (iniciante padrão, intermediario ou avancado): molde A4 1:1 com guia ilustrado, site HTML da peça (site/index.html) e pacote CLO 3D (clo/ com avatar OBJ em mm, DXF líquido p/ simulação, DXF-AAMA de corte, mapa de costuras e tutorial).', pedidoBlusinha.shape, false, args => gerarBlusinha(raiz, args));
ferramenta('gerar_aulas_blusinha', 'Gera o simulador de costura em 3D de uma versão existente da blusinha.', { id: idVersao }, false, ({ id }) => gerarAulasBlusinha(raiz, id));
ferramenta('gerar_short', 'Gera o pacote completo do short no nível escolhido (iniciante padrão, intermediario ou avancado): molde A4 1:1, guia ilustrado em 8 páginas, SVGs, site HTML da peça (site/index.html) e pacote CLO 3D (clo/ com avatar OBJ em mm, DXF-AAMA, mapa de costuras e tutorial). Aceita modelagem direta pelas medidas do corpo ou com peça de referência. Use um ID novo.', pedidoShort.shape, false, args => gerarShort(raiz, args));
ferramenta('revisar_short', 'Cria uma nova revisão versionada do short preservando a versão anterior, aplicando ajustes localizados (ex.: +2 cm no comprimento alongando a barra sem mexer no gancho ou no cós, ou troca de nível) e gerando comparação A/B.', revisaoShortSchema.shape, false, args => revisarShort(raiz, args));
ferramenta('diagnosticar_prova_short', 'Investiga sintomas relatados na prova costurada do short (ex.: "repuxa quando sento", "cós não passa no quadril", "parei aqui") antes de alterar o molde.', diagnosticoShortSchema.shape, true, args => diagnosticarProvaShort(raiz, args));
ferramenta('registrar_prova_short', 'Registra o relato físico de uma prova costurada do short e atualiza o estado para aprovado-em-prova-fisica apenas após validação real.', registroProvaShortSchema.shape, false, args => registrarProvaShort(raiz, args));
ferramenta('gerar_aulas_short', 'Gera vídeos MP4 e quadros HD opcionais no Blender 5.2 junto com o site HTML integrado e quadros-a4.pdf para uma versão existente do short.', { id: idVersao }, false, ({ id }) => gerarAulasShort(raiz, id));
ferramenta('simular_short_ab', 'Roda a simulação física 3D automatizada A/B de duas versões do short no mesmo manequim e tecido virtual, exporta especificação GarmentCode e gera prancha comparativa.', { idA: idVersao, idB: idVersao }, false, args => simularShortAB(raiz, args));
ferramenta('exportar_clo_short', 'Regera ou exporta na pasta clo/ o avatar paramétrico (.obj em mm), DXF-AAMA 1:1, mapa de costuras, script Python e tutorial para o CLO Standalone 6.0.', { id: idVersao }, false, ({ id }) => exportarCloShort(raiz, id));
ferramenta('revisar', 'Cria uma nova versão do vestido a partir de uma versão existente e aplica um acréscimo em cm à abertura da manga ou à profundidade da fenda.', revisao.shape, false, args => revisar(raiz, args));
ferramenta('registrar_prova', 'Guarda um relato de prova do vestido fornecido pelo usuário.', ficha.shape, false, args => registrarProva(raiz, args));
await server.connect(new StdioServerTransport());
