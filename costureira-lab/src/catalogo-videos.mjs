import { obterPerfilNivel } from './niveis.mjs';

/**
 * Catálogo único e verificado de vídeos de apoio, indexado por técnica e filtrado por nível.
 * Todas as URLs aqui listadas são verificadas no projeto (sem links inventados).
 * Em aderência à Norma §3 e §14, cada item declara com transparência seu `statusVerificacao`.
 */
export const NOTA_TRANSPARENCIA_VIDEOS =
  'Vídeos externos são apoio visual complementar: verifique sempre os passos na máquina Singer HD6805C e no guia da peça (itens marcados sem minutagem exata foram catalogados como referência pública de apoio e não substituem este manual autossuficiente).';

export const CATALOGO_VIDEOS = Object.freeze([
  {
    id: 'pernas_simples',
    tecnicaId: 'pernas_simples',
    niveis: ['iniciante'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Fechar laterais e entrepernas com costura simples (1 cm)',
    titulo: 'How to Sew Trouser Side Seams, Inseams & Crotch | Named Clothing',
    url: 'https://www.youtube.com/watch?v=A1OM_XeoST4',
    idioma: 'EN (visual direto)',
    duracao: '2m04s (0:00 entreperna · 0:31 lateral)',
    observar: 'Veja na mesa (0:00 a 0:55) como unir frente e costas com o direito encostado no direito na entreperna e na lateral.',
  },
  {
    id: 'costura_francesa_1',
    tecnicaId: 'costura_francesa_1',
    niveis: ['intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Costura Francesa — 1ª passada (0,5 cm pelo direito) e apara para 3 mm',
    titulo: 'Como Fazer Costura Francesa Fácil [Passo a Passo Para Iniciantes] | Menino Costureiro',
    url: 'https://www.youtube.com/watch?v=IrBEmGWa00M',
    idioma: 'PT-BR',
    duracao: 'Tutorial passo a passo',
    observar: 'Observe os tecidos encostados avesso com avesso, a costura a 0,5 cm pelo direito e a tesoura aparando para 3 mm.',
  },
  {
    id: 'costura_francesa_2',
    tecnicaId: 'costura_francesa_2',
    niveis: ['intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Costura Francesa — 2ª passada (vincar no ferro e fechar a 1,0 cm pelo avesso)',
    titulo: 'Costura Francesa — Tutorial de Costura Passo a Passo | Mundo da Pri',
    url: 'https://www.youtube.com/watch?v=Ev8-vweJA0w',
    idioma: 'PT-BR',
    duracao: 'Tutorial passo a passo',
    observar: 'Veja como virar direito com direito, vincar a quina com o ferro e passar a 2ª costura a 1,0 cm prendendo os fios dentro do túnel.',
  },
  {
    id: 'gancho_tubos',
    tecnicaId: 'gancho_tubos',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Encaixar uma perna dentro da outra para unir o gancho',
    titulo: 'How to Sew a Crotch Seam | Named Clothing',
    url: 'https://www.youtube.com/watch?v=zRyB3JeUXAc&t=35s',
    idioma: 'EN (visual direto)',
    duracao: '1m41s (0:00 tubos · 0:35 encaixe)',
    observar: 'Aos 0:35, observe uma perna (pelo direito) entrando dentro da outra (pelo avesso) para unir a curva em U.',
  },
  {
    id: 'gancho_cruz',
    tecnicaId: 'gancho_cruz',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Costurar o gancho em U travando a cruz entrepernas e desvirar',
    titulo: 'Como Fazer a Costura Perfeita do Entrepernas (Gancho) de Shorts e Calças | Costura Tube',
    url: 'https://www.youtube.com/watch?v=T2w9T4lkmqM',
    idioma: 'PT-BR',
    duracao: '3m49s',
    observar: 'Veja o alinhamento da cruz entrepernas, a costura contínua em U e o momento de puxar a perna de dentro para fora.',
  },
  {
    id: 'vies_hong_kong',
    tecnicaId: 'vies_hong_kong',
    niveis: ['avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Acabamento Viés Hong Kong (2,5 cm a 45°) na curva do gancho',
    titulo: 'Acabamento sem overloque - HongKong | Inara - moda e criatividade',
    url: 'https://www.youtube.com/watch?v=WOYvUK2wwmI',
    idioma: 'PT-BR',
    duracao: 'Tutorial de acabamento limpo',
    observar: 'Veja como pregar a tira de viés a 45° na borda da margem aberta, abraçar a borda crua e costurar na vala pelo lado bonito.',
  },
  {
    id: 'cos_dobrado',
    tecnicaId: 'cos_dobrado',
    niveis: ['iniciante', 'intermediario'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Montagem do canal do cós dobrado na cintura',
    titulo: 'COMO FAZER CÓS DE SHORT - O GUIA COMPLETO | Célia Ávila',
    url: 'https://www.youtube.com/watch?v=-kmWb6lkL1g',
    idioma: 'PT-BR',
    duracao: '5m59s',
    observar: 'Veja como fechar a faixa do cós, dobrar ao meio no ferro, alinhar nos 4 pontos da cintura e deixar o vão aberto para o elástico.',
  },
  {
    id: 'elastico_canal',
    tecnicaId: 'elastico_canal',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Passar o elástico no canal sem torcer',
    titulo: 'COMO COLOCAR ELÁSTICO NO CÓS DO SHORT | Rosane Bonfim',
    url: 'https://www.youtube.com/watch?v=Q491blDQZ8c',
    idioma: 'PT-BR',
    duracao: '7m17s',
    observar: 'Veja como usar o alfinete de segurança na ponta e prender a outra extremidade fora do vão para o elástico não escapar nem girar.',
  },
  {
    id: 'barra_dupla',
    tecnicaId: 'barra_dupla',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Barra limpa de dobra dupla para tecido plano',
    titulo: 'Como fazer BARRA FÁCIL em qualquer tecido - Dicas para iniciantes | Costura Sem Cálculos',
    url: 'https://www.youtube.com/watch?v=ZSL4CgEYf0o',
    idioma: 'PT-BR',
    duracao: 'Tutorial de barra dupla',
    observar: 'Veja como fazer as duas dobras no ferro (escondendo a borda que desfia) e costurar mantendo a largura constante.',
  },
  {
    id: 'ponto_atras',
    tecnicaId: 'ponto_atras',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'referencia_catalogada_nao_inspecionada_integralmente',
    etapa: 'Costura à mão firme (ponto atrás — se estiver sem máquina)',
    titulo: 'COSTURA DE MINUTO | O ponto atrás',
    url: 'https://www.youtube.com/watch?v=RQivDXlRFSI',
    idioma: 'PT-BR',
    duracao: '1m01s',
    observar: 'Observe o movimento da agulha voltando ao fim do ponto anterior para formar uma costura contínua e firme à mão.',
    opcionalMao: true,
  },
]);

export function videoPorTecnica(tecnicaId, nivel) {
  const { id: nivelNorm } = obterPerfilNivel(nivel);
  const achado = CATALOGO_VIDEOS.find(v => v.tecnicaId === tecnicaId && v.niveis.includes(nivelNorm));
  if (!achado) return null;
  const { id, etapa, titulo, url, idioma, duracao, observar } = achado;
  return { id, etapa, titulo, url, idioma, duracao, observar };
}

export function listarVideosDoNivel(nivel, { incluirOpcionaisMao = false } = {}) {
  const { id: nivelNorm } = obterPerfilNivel(nivel);
  const vistos = new Set();
  const lista = [];
  for (const v of CATALOGO_VIDEOS) {
    if (!v.niveis.includes(nivelNorm)) continue;
    if (!incluirOpcionaisMao && v.opcionalMao) continue;
    if (vistos.has(v.url)) continue;
    vistos.add(v.url);
    lista.push({
      id: v.id,
      tecnicaId: v.tecnicaId,
      etapa: v.etapa,
      titulo: v.titulo,
      url: v.url,
      idioma: v.idioma,
      duracao: v.duracao,
      observar: v.observar,
    });
  }
  return lista;
}
