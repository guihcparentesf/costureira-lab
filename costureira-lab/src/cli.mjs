import { gerarCafetaDemonstracao } from './cafeta.mjs';
import { parseArgs } from 'node:util';
import path from 'node:path';
import manifesto from '../plugin.json' with { type: 'json' };
import { comparar, piloto, provaPessoal, raizPadrao, registrarProva, revisar } from './laboratorio.mjs';
import { gerarBlusinhaDeArquivo } from './prova-blusinha.mjs';
import { gerarAulasBlusinha } from './aula-blusinha.mjs';
import { gerarAulasShort } from './aula-short.mjs';
import {
  auditarPecaShort,
  diagnosticarProvaShort,
  gerarShortDeArquivo,
  registrarProvaShort,
  revisarShort,
  validarBriefingShort,
} from './prova-short.mjs';
import { simularShortAB } from './simulacao-short.mjs';
import { gerarPreviaKimono } from './previa-kimono.mjs';
import { listarDesignsFreeSewing } from './v2/freesewing/catalogo.mjs';
import { consultarModeloFreeSewing } from './v2/freesewing/previa.mjs';
import { salvarEstudoSaiaJardim, salvarPreviaFreeSewing } from './v2/freesewing/exportar-previa.mjs';

const ajuda = [
  `Costureira Lab · comandos no Windows (v${manifesto.version})`,
  'piloto',
  'catalogo-freesewing [BUSCA]',
  'consultar-freesewing MODELO',
  'previa-freesewing MODELO · prévia fictícia sem escala',
  'saia-jardim · comparação do bloco Sarah com o evasê',
  'cafeta [ID] · demonstração de vestido cafetã midi',
  'comparar A B',
  'pessoal v1 [--pedido "Descrição do corte registrado"]',
  'blusinha v1 ARQUIVO-DE-MEDIDAS.json [--nivel iniciante|intermediario|avancado] [--tecido "Viscose plana"]',
  'validar-short [ARQUIVO-DE-MEDIDAS.json]',
  'short v1 [ARQUIVO-DE-MEDIDAS.json] [--nivel iniciante|intermediario|avancado] [--tecido "Viscose plana"]',
  'auditar-short ID',
  'revisar-short ANTERIOR NOVA DELTA_COMPRIMENTO_CM [--nivel iniciante|intermediario|avancado] [--pedido "Mais dois centímetros sem mudar o cós"]',
  'diagnosticar-short ID --relato "Repuxa quando sento" [--etapa "prova"]',
  'prova-short ID --data AAAA-MM-DD --tecido "Viscose plana" --relato "Observação" [--aprovado]',
  'aula-3d v1',
  'aula-short v1',
  'simular-short-ab ID_A ID_B',
  'previa-kimono ANTERIOR NOVA',
  'revisar B v2 fenda 2 --pedido "A fenda precisa de mais 2 cm"',
  'prova v1 --data AAAA-MM-DD --tecido "Descrição" --relato "Observação fornecida"',
  'Use --raiz PASTA para guardar dados e saídas em outro projeto.',
].join('\n');

async function main() {
  const { values: v, positionals: [cmd, ...params] } = parseArgs({
    allowPositionals: true,
    options: {
      raiz: { type: 'string' }, pedido: { type: 'string' }, data: { type: 'string' },
      tecido: { type: 'string' }, nivel: { type: 'string' }, relato: { type: 'string' },
      etapa: { type: 'string' }, aprovado: { type: 'boolean' }, help: { type: 'boolean' },
    },
  });
  if (v.help || !cmd) {
    console.log(ajuda);
    return;
  }
  const raiz = path.resolve(v.raiz ?? raizPadrao);
  const [a, b, c, d] = params;
  let resultado;
  if (cmd === 'piloto' && params.length === 0) resultado = await piloto(raiz);
  else if (cmd === 'catalogo-freesewing' && params.length <= 1) resultado = listarDesignsFreeSewing({ consulta: a });
  else if (cmd === 'consultar-freesewing' && params.length === 1) resultado = consultarModeloFreeSewing(a);
  else if (cmd === 'previa-freesewing' && params.length === 1) resultado = await salvarPreviaFreeSewing(raiz, { id: a });
  else if (cmd === 'saia-jardim' && params.length === 0) resultado = await salvarEstudoSaiaJardim(raiz, {});
  else if (cmd === 'cafeta' && params.length <= 1) resultado = await gerarCafetaDemonstracao(raiz, a);
  else if (cmd === 'comparar' && params.length === 2) resultado = await comparar(raiz, a, b);
  else if (cmd === 'previa-kimono' && params.length === 2) resultado = await gerarPreviaKimono(raiz, a, b);
  else if (cmd === 'pessoal' && params.length === 1) resultado = await provaPessoal(raiz, a, v.pedido);
  else if (cmd === 'blusinha' && params.length === 2) {
    resultado = await gerarBlusinhaDeArquivo(raiz, a, b, { nivel: v.nivel, tecido: v.tecido });
  } else if (cmd === 'aula-3d' && params.length === 1) resultado = await gerarAulasBlusinha(raiz, a);
  else if (cmd === 'validar-short' && params.length <= 1) {
    resultado = await validarBriefingShort(raiz, {});
  } else if (cmd === 'short' && (params.length === 1 || params.length === 2)) {
    resultado = await gerarShortDeArquivo(raiz, a, b, { nivel: v.nivel, tecido: v.tecido });
  } else if (cmd === 'auditar-short' && params.length === 1) {
    resultado = await auditarPecaShort(raiz, { id: a });
  } else if (cmd === 'revisar-short' && params.length === 3) {
    resultado = await revisarShort(raiz, {
      anterior: a, nova: b,
      ajustes: {
        deltaComprimentoCm: Number(c.replace(',', '.')),
        ...(v.nivel ? { nivel: v.nivel } : {}),
      },
      preservarCos: true, pedido: v.pedido ?? `Ajuste de ${c} cm no comprimento`,
    });
  } else if (cmd === 'diagnosticar-short' && params.length === 1) {
    resultado = await diagnosticarProvaShort(raiz, { id: a, relato: v.relato ?? '', etapaAtual: v.etapa });
  } else if (cmd === 'prova-short' && params.length === 1) {
    resultado = await registrarProvaShort(raiz, { id: a, data: v.data, tecido: v.tecido, relato: v.relato, aprovado: Boolean(v.aprovado) });
  } else if (cmd === 'aula-short' && params.length === 1) resultado = await gerarAulasShort(raiz, a);
  else if (cmd === 'simular-short-ab' && params.length === 2) resultado = await simularShortAB(raiz, { idA: a, idB: b });
  else if (cmd === 'revisar' && params.length === 4) {
    resultado = await revisar(raiz, { anterior: a, nova: b, ajuste: c, deltaCm: Number(d.replace(',', '.')), pedido: v.pedido });
  } else if (cmd === 'prova' && params.length === 1) {
    resultado = await registrarProva(raiz, { id: a, data: v.data, tecido: v.tecido, relato: v.relato });
  } else {
    throw new Error(ajuda);
  }
  console.log(JSON.stringify(resultado, null, 2));
}

main().catch(err => {
  console.error(err.message);
  process.exitCode = 1;
});
