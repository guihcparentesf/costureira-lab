import { GATE_IDS } from '../domain/contracts.mjs';
import { GARMENT_ADAPTER_SPEC } from './base-adapter.mjs';
import { listarDesignsFreeSewing, obterDesignFreeSewing } from '../freesewing/catalogo.mjs';

const acessoDocumentacao = '2026-12-10';
function freesewing(id, nome, aplicacao, limite) {
  const codigo = obterDesignFreeSewing(id);
  return {
    id, nome, url: `https://freesewing.eu/designs/${id}/`, aplicacao, limite,
    acessoDocumentacao, evidencia: 'documentacao_publica_consultada',
    licencaCodigoVerificada: codigo?.licenca === 'MIT', versaoCodigoVerificada: codigo?.versao ?? null,
    podeContarParaG0: false,
  };
}

const sarah = freesewing('sarah', 'Sarah', 'Comparar o bloco de saia e o equilíbrio entre cintura e quadril.', 'O bloco básico inspirado em Aldrich é ponto de partida para a transformação evasê. Compare com um método independente.');
const sandy = freesewing('sandy', 'Sandy', 'Comparar cintura, abertura e geometria em diferentes frações de círculo.', 'Aplicável à construção godê. Para saia franzida ou evasê por abertura de pences, busque um molde com a mesma construção.');
const titan = freesewing('titan', 'Titan', 'Comparar a geometria do gancho e o equilíbrio entre frente e costas.', 'As medidas precisam ser normalizadas. Preserve a distinção entre altura sentada e comprimento da curva.');
const paco = freesewing('paco', 'Paco', 'Comparar a passagem pelo quadril no cós de elástico.', 'Candidato para construção pull-on. Uma calça com fecho exige uma referência equivalente.');
const breanna = freesewing('breanna', 'Breanna', 'Pesquisar equilíbrio de corpo, ombro e cava.', 'É um bloco de corpo. A silhueta, a manga e os acabamentos precisam de validação própria.');
const simon = freesewing('simon', 'Simon', 'Pesquisar carcela, gola, punhos e inserção da manga.', 'Camisa ajustada com medidas específicas. A adaptação precisa conferir caimento e mobilidade.');
const simone = freesewing('simone', 'Simone', 'Comparar a camisa de carcela quando for necessário acomodar a projeção do busto.', 'Confira a tensão da carcela e a folga ao mover os braços.');
const charlie = freesewing('charlie', 'Charlie', 'Comparar uma calça chino com braguilha e bolsos.', 'O desenho muda a posição da lateral por causa do bolso. Confira se esse detalhe combina com o projeto.');
const penelope = freesewing('penelope', 'Penelope', 'Comparar o equilíbrio e a mobilidade de uma saia-lápis.', 'A prova precisa conferir a passada e o conforto ao sentar.');
const teagan = freesewing('teagan', 'Teagan', 'Pesquisar cava, barra e faixa de decote para camiseta.', 'Confirme a malha, a elasticidade em cada sentido, a recuperação e a passagem da cabeça.');
const wahid = freesewing('wahid', 'Wahid', 'Pesquisar a construção do colete e a sequência de montagem do forro.', 'Compare folgas, recortes e fechamento com o colete pretendido.');
const opal = freesewing('opal', 'Opal', 'Pesquisar integração entre calça e tronco em uma jardineira folgada.', 'Use como referência de corpo inferior e passagem pelo quadril. Macacão fechado precisa de comparação com modelo de tronco e fecho equivalentes.');
const otis = freesewing('otis', 'Otis', 'Pesquisar abertura funcional para vestir um macaquinho de bebê.', 'Confirme conforto, mobilidade, faixa etária e segurança dos fechos separadamente.');
const jaeger = freesewing('jaeger', 'Jaeger', 'Pesquisar construção de paletó, gola e manga.', 'Confirme a folga exigida pelas camadas, entretela e forro.');

const construcoesPorFamilia = new Map([
  ['short', [
    variante('cos_aplicado_reto', 'Cós reto aplicado com elástico', [titan, paco], true),
    variante('cos_integrado', 'Cós integrado com elástico', [titan, paco], true),
    variante('cos_embutido_vala', 'Cós embutido com costura na vala', [titan, paco], true),
  ]],
  ['kimono', [
    variante('cardiga_aberto', 'Cardigã de ombro caído e faixa contínua', [breanna], true),
    variante('robe_transpassado', 'Robe transpassado de ombro caído', [breanna], true),
  ]],
  ['blusinha', [variante('decote_redondo_tecido_plano', 'Tecido plano, decote redondo com revel', [breanna], true)]],
  ['vestido', [variante('inteirico_gola_alta', 'Vestido inteiriço com gola alta e fenda', [], true)]],
  ['saia', [
    variante('evase_com_pences', 'Evasê por abertura a partir de um bloco com pences', [sarah]),
    variante('gode', 'Godê por fração de círculo', [sandy]),
    variante('franzida_com_cos', 'Painéis franzidos unidos a um cós', []),
    variante('lapis_com_fecho', 'Saia-lápis ajustada, com fecho', [penelope]),
  ]],
  ['calca', [
    variante('cos_elastico_tecido_plano', 'Tecido plano com cós de elástico', [paco, titan]),
    variante('cos_com_fecho', 'Cós com braguilha ou fecho', [charlie, titan]),
  ]],
  ['camisa', [variante('camisa_com_carcela', 'Camisa de tecido plano com carcela e punhos', [simon, simone, breanna])]],
  ['malha', [variante('camiseta', 'Camiseta de malha com faixa de decote', [teagan])]],
  ['casaco', [variante('blazer_forro', 'Blazer estruturado e forrado', [jaeger])]],
  ['colete', [variante('colete_forro', 'Colete de tecido plano com forro', [wahid])]],
  ['macacao', [variante('jardineira_tecido_plano', 'Jardineira de tecido plano com abertura funcional', [opal])]],
  ['infantil', [variante('macaquinho_bebe', 'Macaquinho infantil com abertura para vestir', [otis])]],
]);

function variante(id, nome, candidatosFreeSewing, implementada = false) {
  return { id, nome, candidatosFreeSewing, implementada };
}

const entregasObrigatorias = [
  'Fixar a variante, seu tecido, medidas anatômicas e movimentos de prova.',
  'Registrar método principal e referência independente da mesma construção. Verificar versão e licença antes de integrar código.',
  'Entregar adaptador com linhas nominais, regras de folga, margens, tolerâncias e reservas localizadas.',
  'Medir contornos finais de forma independente e verificar escala, junções, anatomia e risco de montagem.',
  'Vincular grafo de operações ao guia ilustrado e conferir a sequência com as reservas intactas até a prova exigida.',
  'Comprovar G0–G5 antes do protótipo e registrar G6–G7 com prova física.',
];

export function planejarPesquisaConstrucao(id, construcao) {
  const variantes = construcoesPorFamilia.get(id) ?? [];
  const chave = typeof construcao === 'string' ? construcao.trim().toLocaleLowerCase('pt-BR') : '';
  const selecionada = variantes.find(item => item.id === chave);
  return {
    construcaoSolicitada: chave || null,
    variante: selecionada ? structuredClone(selecionada) : null,
    variantes: variantes.map(({ id, nome, implementada }) => ({ id, nome, implementada })),
    acervoFreeSewing: id ? listarDesignsFreeSewing({ familia: id }) : [],
    portoes: [...GATE_IDS],
    camposAdaptador: [...GARMENT_ADAPTER_SPEC.camposObrigatorios],
    entregasObrigatorias: [...entregasObrigatorias],
    proximoPasso: selecionada
      ? 'Conferir material e requisitos da variante antes de escolher o método e o gerador.'
      : 'Definir construção, abertura, material e tipo de acabamento. Use o identificador de uma variante ou descreva uma nova.',
  };
}
