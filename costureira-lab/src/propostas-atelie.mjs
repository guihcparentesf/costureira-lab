import { z } from 'zod';
import { ACABAMENTOS_ATELIE } from './atelie-conteudo.mjs';
import { planejarFamilia } from './atelie-visual.mjs';
import { obterDesignFreeSewing } from './v2/freesewing/catalogo.mjs';
import { imagemDaTecnica, visualDoModelo } from './briefing-visuais.mjs';

const identificador = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9_-]{0,70}$/);
export const contextoDeModelagem = z.object({
  familia: identificador,
  construcao: identificador.optional(),
  caimento: z.enum(['ajustado', 'abertura_leve', 'amplo', 'fluido', 'estruturado']).optional(),
  estrutura: z.enum(['plano', 'malha', 'desconhecida']).optional(),
  espessura: z.enum(['leve', 'media', 'pesada']).optional(),
  prioridade: z.enum(['ajuste_na_prova', 'avesso_limpo', 'mobilidade']).optional(),
  experiencia: z.enum(['iniciante', 'intermediario', 'avancado']).optional(),
  modeloEscolhido: identificador.optional().describe('Identificador da referência FreeSewing escolhida pela pessoa.'),
  acabamentoPreferido: z.enum(['francesa', 'ziguezague', 'hongkong']).optional(),
}).strict();

const propostas = {
  sarah: {
    estrutura: 'plano', efeitos: ['abertura_leve', 'estruturado'],
    construcao: 'evase_com_pences', escolha: 'Uma evasê suave com cintura definida',
    explicacao: 'O bloco tem pences na cintura. Na Saia Jardim, a abertura começa abaixo do quadril.',
    contrapartida: 'Um cós ajustado exige uma abertura para vestir. Teste o fecho no protótipo.',
    tecido: 'Linho misto de tecido plano, leve a médio, para sustentar a forma sem dar volume demais.',
  },
  sandy: {
    estrutura: 'plano', efeitos: ['amplo', 'fluido'],
    construcao: 'gode', escolha: 'Uma godê com mais movimento na barra',
    explicacao: 'A saia é traçada por uma fração de círculo. O volume se distribui em volta do corpo.',
    contrapartida: 'Confira a largura útil e assente o viés antes de acertar o comprimento da barra.',
    tecido: 'Viscose plana para movimento ou um plano leve mais estável para facilitar o manuseio.',
  },
  penelope: {
    estrutura: 'plano', efeitos: ['ajustado', 'estruturado'],
    escolha: 'Uma saia-lápis próxima ao corpo',
    explicacao: 'A silhueta acompanha o quadril com pouca abertura de barra.',
    contrapartida: 'Confira a passada e o conforto ao sentar durante a prova.',
  },
  ashley: {
    estrutura: 'plano', efeitos: ['abertura_leve', 'amplo'], escolha: 'Um shorts com mais abertura na perna',
    explicacao: 'O desenho evasê serve de referência para distribuir volume até a barra.',
    contrapartida: 'O Ashley tem braguilha. Se quiser cós elástico, confira a passagem pelo quadril em uma construção própria.',
  },
  shale: {
    efeitos: ['amplo'], escolha: 'Um shorts com cintura de elástico',
    explicacao: 'O Shale pode ser estudado em tecido plano estável ou em moletom de malha.',
    contrapartida: 'Se for iniciante e o tecido esticar muito, compare um retalho de moletom firme e confira a passagem do cós pelo quadril.',
  },
  paco: {
    efeitos: ['amplo', 'fluido'], escolha: 'Uma calça de verão mais solta',
    explicacao: 'O Paco serve de referência para uma calça com passagem pelo quadril e cós de elástico.',
    contrapartida: 'Prove a firmeza do elástico e confira o volume na cintura.',
  },
  charlie: {
    efeitos: ['ajustado', 'estruturado'], escolha: 'Uma calça chino com frente estruturada',
    explicacao: 'O desenho explora uma calça de cintura definida e fechamento próprio.',
    contrapartida: 'A prova precisa conferir sentar, caminhar e operar o fechamento.',
  },
  diana: {
    efeitos: ['fluido'], escolha: 'Uma blusa com o decote caindo em dobras',
    explicacao: 'O decote drapeado é o destaque. Confira a queda em um retalho do tecido escolhido.',
    contrapartida: 'Peso e elasticidade mudam a profundidade e o movimento das dobras.',
  },
  sophie: {
    efeitos: ['fluido'], escolha: 'Um vestido de alças com leve franzido no busto',
    explicacao: 'O desenho concentra o franzido no busto e preserva linhas mais simples abaixo.',
    contrapartida: 'Compare sustentação e transparência em luz natural.',
  },
  sasha: {
    efeitos: ['abertura_leve', 'amplo'], escolha: 'Um vestido evasê com recortes',
    explicacao: 'Os recortes estruturam o corpo e permitem distribuir a abertura em direção à barra.',
    contrapartida: 'Confira onde os recortes passam pelo busto e onde o volume começa.',
  },
  simon: {
    efeitos: ['estruturado'], escolha: 'Uma camisa abotoada com gola e punhos',
    explicacao: 'O desenho fornece referência para usar a carcela como acabamento central.',
    contrapartida: 'Prove a folga com os braços à frente e verifique os encontros de gola e punho.',
  },
  simone: {
    efeitos: ['ajustado'], escolha: 'Uma camisa abotoada com ajuste para busto',
    explicacao: 'O desenho inclui ajuste adicional para a projeção do busto.',
    contrapartida: 'Conferir a carcela fechada ao levantar os braços evita aprovar a camisa só em repouso.',
  },
  teagan: {
    estrutura: 'malha', efeitos: ['ajustado', 'fluido'], escolha: 'Uma camiseta com faixa de decote',
    explicacao: 'A abertura e a faixa do decote dependem da elasticidade e da recuperação da malha.',
    contrapartida: 'Estique e solte o retalho antes de escolher a folga.',
  },
  jaeger: {
    efeitos: ['estruturado'], escolha: 'Um paletó esporte estruturado',
    explicacao: 'O desenho é uma referência para gola e manga de alfaiataria.',
    contrapartida: 'Prove com a camada que será usada por baixo para conferir conforto.',
  },
};

const fontes = Object.fromEntries(ACABAMENTOS_ATELIE.map(acabamento => [acabamento.id, acabamento]));
function normalizarModelo(modelo, referencia) {
  const visual = visualDoModelo(modelo.id, modelo.descricao);
  return {
    id: modelo.id, nome: modelo.nome, tipo: modelo.tipo, fonte: modelo.url,
    titulo: visual.tipo === 'roupa_vestida' ? visual.rotulo : propostas[modelo.id]?.escolha ?? modelo.descricao,
    efeito: propostas[modelo.id]?.explicacao ?? referencia?.aplicacao ?? modelo.descricao,
    tradeoff: propostas[modelo.id]?.contrapartida ?? referencia?.limite
      ?? 'Confira o material e a construção na documentação antes de adaptar.',
    ...(propostas[modelo.id]?.tecido ? { tecidoSugerido: propostas[modelo.id].tecido } : {}),
    ...(propostas[modelo.id]?.construcao ? { construcao: propostas[modelo.id].construcao } : {}),
    visual,
    status: 'REFERENCIA_DE_BRIEFING',
  };
}

function escolherModelos(contexto, pesquisa) {
  if (contexto.construcao && !pesquisa.variante) return { opcoes: [], impedimento: null };
  const referencias = new Map((pesquisa.variante?.candidatosFreeSewing ?? []).map(item =>
    [item.id, item]));
  const ids = contexto.construcao
    ? [...referencias.keys()]
    : [...new Set([...pesquisa.acervoFreeSewing.map(item => item.id), ...referencias.keys()])];

  const elegiveis = ids.map(obterDesignFreeSewing).filter(Boolean).filter(modelo => modelo.tipo !== 'componentes');
  const certosParaTecido = elegiveis.filter(modelo =>
    !propostas[modelo.id]?.estrutura || !contexto.estrutura || contexto.estrutura === 'desconhecida' ||
    propostas[modelo.id].estrutura === contexto.estrutura);

  const desejado = contexto.modeloEscolhido && certosParaTecido.find(modelo => modelo.id === contexto.modeloEscolhido);
  const impedimento = contexto.modeloEscolhido && !desejado
    ? 'Confira se a referência escolhida corresponde à construção e à estrutura do tecido.'
    : null;
  const pontuar = modelo => {
    const proposta = propostas[modelo.id];
    return Number(modelo.id === desejado?.id) * 100
      + Number(Boolean(proposta?.efeitos.includes(contexto.caimento))) * 10
      + Number(Boolean(proposta)) * 2
      + Number(modelo.tipo === 'molde');
  };
  certosParaTecido.sort((a, b) => pontuar(b) - pontuar(a));

  const [primeiro, segundo] = certosParaTecido;
  const alternativaSaia = primeiro?.id === 'sarah' ? 'sandy' : 'sarah';
  const complemento = contexto.familia === 'saia' && !contexto.construcao
    ? certosParaTecido.find(modelo => modelo.id === alternativaSaia)
    : null;
  const opcoes = [primeiro, complemento ?? segundo].filter(Boolean).map(modelo => normalizarModelo(modelo, referencias.get(modelo.id)));
  return { opcoes, impedimento };
}

function sugerirAcabamentos(contexto) {
  if (contexto.estrutura === 'malha') return {
    sugere: [{ id: 'costura_elastica', nome: 'União com ponto elástico', regiao: 'Uniões que se alongam',
      porque: 'O ponto acompanha o movimento da malha. Dobre um retalho, costure e confira se a união estica e volta sem romper.' }],
    observar: contexto.acabamentoPreferido ? 'Experimente o acabamento preferido em amostra elástica antes de confirmá-lo.' : null,
  };
  if (contexto.estrutura !== 'plano') return { sugere: [], observar: 'Confirme se o tecido é plano ou malha em uma amostra.' };

  const exigeAjuste = contexto.prioridade === 'ajuste_na_prova';
  const francesasCompativeis = contexto.espessura === 'leve';
  const ordem = exigeAjuste || contexto.familia === 'short' ? ['ziguezague'] : (
    francesasCompativeis ? ['francesa', 'ziguezague'] :
    contexto.prioridade === 'avesso_limpo' && contexto.espessura ? ['hongkong', 'ziguezague'] : ['ziguezague']
  );
  const preferida = contexto.acabamentoPreferido;
  const experimentarFrancesa = francesasCompativeis && !exigeAjuste;
  const admissivel = preferida && (preferida === 'ziguezague' || preferida === 'hongkong' ||
    (preferida === 'francesa' && experimentarFrancesa));
  const ids = [...new Set([...(admissivel ? [preferida] : []), ...ordem])].slice(0, 2);
  const sugere = ids.map(id => {
    const acabamento = fontes[id];
    const nome = id === 'ziguezague' ? 'Costura simples com margens chuleadas' : acabamento.nome;
    const porque = id === 'ziguezague'
      ? 'Deixe as margens abertas e preserve a sobra até provar. Chuleie cada borda após confirmar o ajuste.'
      : acabamento.escolha;
    return {
      id, nome, regiao: id === 'francesa' ? 'Laterais leves, retas ou em curva suave' : 'Margens acessíveis pelo avesso',
      porque, conferir: acabamento.limite, fonte: acabamento.fonte.url,
    };
  });
  return {
    sugere,
    observar: preferida === 'francesa' && (!admissivel || contexto.familia === 'short')
      ? 'A costura francesa pede duas passadas e aparo entre elas. Confira folga e reserva antes de decidir quando aparar.'
      : null,
  };
}

function sugerirDetalhes(contexto, modelo) {
  if (contexto.estrutura !== 'plano') return [];
  const construcao = contexto.construcao ?? modelo?.construcao;
  const ids = construcao === 'evase_com_pences' ? ['ziper-invisivel', 'barra-dupla']
    : construcao === 'decote_redondo_tecido_plano' ? ['revel'] : [];
  return ids.map(id => ({
    id, nome: fontes[id].nome, regiao: fontes[id].parte,
    porque: fontes[id].escolha, conferir: fontes[id].limite, fonte: fontes[id].fonte.url,
  }));
}

function primeiraPergunta(contexto, modelos, acabamentos, impedimento) {
  if (impedimento) return 'O que você quer preservar da referência escolhida? Podemos ajustar a proposta ao tecido que você tem.';
  if (contexto.construcao && !modelos.length) return 'Qual característica precisa ser mantida nessa construção: a forma, o fechamento ou o movimento?';
  if (modelos.length === 2 && !contexto.modeloEscolhido) {
    return 'Qual resultado você prefere: ' + modelos[0].titulo.toLowerCase() + ' ou ' + modelos[1].titulo.toLowerCase() + '?';
  }
  if (!contexto.estrutura || contexto.estrutura === 'desconhecida') return 'Você já tem um tecido? Podemos conferir se ele é tecido plano ou malha.';
  if (acabamentos.observar) return 'Qual trecho você quer ajustar na prova? Vamos testar o acabamento preferido antes de fechar a união.';
  if ((contexto.construcao === 'evase_com_pences' || modelos[0]?.id === 'sarah') && modelos.length > 0) {
    return 'Você prefere a faixa da cintura bem ajustada ou um pouco mais folgada para sentar?';
  }
  return 'Ao vestir, o que você quer conferir primeiro: a folga, a maneira de fechar ou o movimento?';
}

export function proporModelagemAtelie(input) {
  const contexto = contextoDeModelagem.parse(input);
  const familia = planejarFamilia(contexto.familia, contexto.construcao);
  const { variante, variantes } = familia.pesquisaConstrucao;
  const { opcoes, impedimento } = escolherModelos(contexto, familia.pesquisaConstrucao);
  const acabamentos = sugerirAcabamentos(contexto);
  const motorExistente = familia.estado === 'motor_existente';
  const tecidoIncompativel = motorExistente && contexto.estrutura === 'malha';
  const escolhasParaGerar = [
    ...(motorExistente && !contexto.construcao ? ['Confirme a construção combinada antes de encaminhar o briefing ao gerador.'] : []),
    ...(motorExistente && !tecidoIncompativel && contexto.estrutura !== 'plano'
      ? ['Confirme a estrutura do tecido com a etiqueta ou um retalho.'] : []),
  ];
  const incompatibilidade = tecidoIncompativel
    ? 'O motor disponível nessa família é para tecido plano. Com a malha escolhida, confirme uma construção apropriada antes de traçar.'
    : impedimento;
  const pontoDeAtencao = incompatibilidade ?? escolhasParaGerar[0] ?? acabamentos.observar;
  const termos = contexto.familia === 'saia' ? ['pence', 'cos', 'barra']
    : opcoes.some(opcao => ['ashley', 'charlie'].includes(opcao.id)) ? ['braguilha', 'cos'] : [];
  const comImagem = item => {
    const visual = imagemDaTecnica(item.id);
    return { ...item, visual, emLinguagemComum: visual?.rotulo ?? item.nome };
  };
  return {
    familia: familia.id,
    estadoMotor: familia.estado,
    podeValidarCategoria: familia.podeGerarMolde && variante?.implementada === true
      && escolhasParaGerar.length === 0 && !incompatibilidade,
    construcao: variante?.id ?? null,
    construcoesDaFamilia: variantes,
    escolhasParaGerar,
    opcoesDeModelo: opcoes,
    acabamentosPorUniao: acabamentos.sugere.map(comImagem),
    alternativasPorRegiao: sugerirDetalhes(contexto, opcoes[0]).map(comImagem),
    termosIlustrados: [
      ...termos,
      ...(!contexto.estrutura || contexto.estrutura === 'desconhecida' ? ['tecido-plano', 'malha'] : []),
    ].map(imagemDaTecnica),
    pontoDeAtencao,
    proximaPergunta: tecidoIncompativel
      ? 'Você prefere manter a malha e explorar outra construção ou usar tecido plano nesta proposta?'
      : primeiraPergunta(contexto, opcoes, acabamentos, impedimento),
    ...(contexto.experiencia === 'iniciante'
      ? { modoDeEnsino: 'Mostre um gesto de cada vez e ensaie a união em retalho na Singer HD6805C.' }
      : {}),
    podeCortar: false,
  };
}
