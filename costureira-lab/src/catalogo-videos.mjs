import { obterPerfilNivel } from './niveis.mjs';
import { localizarTrechoYoutube, VIDEOS_ATELIE } from './videos-atelie-verificados.mjs';

export { localizarTrechoYoutube };

/**
 * Catálogo de vídeos de apoio por técnica e nível.
 * A disponibilidade do link e a conferência da minutagem são verificações distintas.
 * Em aderência à Norma §3 e §14, cada item declara com transparência seu `statusVerificacao`.
 */
export const NOTA_TRANSPARENCIA_VIDEOS =
  'Vídeos externos ilustram gestos. Use as medidas e a sequência do guia da peça. Confira o manual da Singer HD6805C para a sua máquina.';

// Inícios conferidos em 2026-12-02 nos capítulos publicados pelos próprios canais.
// Salvo indicação em fonte, o capítulo está na descrição do vídeo no YouTube.
export const VIDEO_PRIMEIRO_PONTO = {
  videoId: 'Hi2FF6B9o30', inicioSegundos: 33, titulo: 'Singer · costurar com ponto reto na HD6800C',
  observar: 'Capítulo da Singer. Veja a posição do tecido e da sapatilha. Use a guia em centímetros indicada no seu passo.',
};
const VIDEO_COSTURA_RETA = {
  videoId: 'ASKmwy7xklk', inicioSegundos: 821, titulo: 'Guiar a união sob a sapatilha',
  observar: 'Made to Sew · observe como as bordas são conduzidas. Siga a margem da sua peça.',
};
const VIDEO_ACABAR_BORDAS = {
  videoId: 'ASKmwy7xklk', inicioSegundos: 516, titulo: 'Acabar as bordas do tecido',
  observar: 'Made to Sew · observe o acabamento das bordas em outra peça. Na sua máquina, siga o ponto indicado no guia.',
};
const VIDEO_ELASTICO = {
  videoId: 'EJ_Wc1XDHp4', inicioSegundos: 1243, titulo: 'Passar o elástico pelo canal',
  observar: 'Sew Bake Make · veja como guiar o elástico e manter a outra ponta fora do túnel.',
};

export const TRECHOS_YOUTUBE_KIMONO_BANCADA = Object.freeze({
  corte: {
    videoId: 'fA6eJ_P_YV8', inicioSegundos: 282, titulo: 'Imprimir a folha de teste',
    observar: 'Meiling Mendoza · a medição do quadrado vem na sequência.',
  },
  ombros: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 138, titulo: 'Primeira passada da francesa',
    observar: 'Made to Sew · siga as larguras do seu molde nas duas passadas.',
  },
  ombros_simples: VIDEO_COSTURA_RETA,
  mangas: {
    videoId: '31xOBGkRFW8', inicioSegundos: 456, titulo: 'Encaixar a manga com o corpo aberto',
    fonte: 'https://www.sewdiy.com/blog/how-to-sew-a-cardigan-using-a-serger-video-tutorial',
    observar: 'Sew DIY · observe o encaixe. Use ponto reto e chuleado como indicado acima.',
  },
  laterais: {
    videoId: '31xOBGkRFW8', inicioSegundos: 550, titulo: 'Casar a axila e fechar manga e lateral',
    fonte: 'https://www.sewdiy.com/blog/how-to-sew-a-cardigan-using-a-serger-video-tutorial',
    observar: 'Sew DIY · observe o trajeto. No kimono, feche em francesa.',
  },
  prova: {
    videoId: 'taHstA663J8', inicioSegundos: 233, titulo: 'Provar e marcar ajustes de manga',
    observar: 'Sew Historically · prova em outra peça. Use os critérios de caimento do kimono.',
  },
  barras: {
    videoId: 'ft2Vd52tsIE', inicioSegundos: 96, titulo: 'Vincar as dobras da barra e dos punhos',
    observar: 'FUKUKOBO · use as duas dobras de 1 cm do seu molde.',
  },
  faixa: {
    videoId: '31xOBGkRFW8', inicioSegundos: 1049, titulo: 'Posicionar a faixa frontal',
    fonte: 'https://www.sewdiy.com/blog/how-to-sew-a-cardigan-using-a-serger-video-tutorial',
    observar: 'Sew DIY · observe o alfinetamento. Faça o acabamento embutido do guia.',
  },
});

export const TRECHOS_YOUTUBE_SHORT_BANCADA = Object.freeze({
  corte: {
    videoId: 'fA6eJ_P_YV8', inicioSegundos: 282, titulo: 'Imprimir a folha de teste',
    observar: 'Meiling Mendoza · a medição do quadrado vem na sequência.',
  },
  montagem_pernas_simples: {
    videoId: 'A1OM_XeoST4', inicioSegundos: 0, titulo: 'Unir entrepernas e laterais (ponto reto)',
    observar: 'Named Clothing · observe o alinhamento dos piques e siga a margem da sua peça.',
  },
  montagem_laterais: {
    videoId: 'A1OM_XeoST4', inicioSegundos: 31, titulo: 'Costurar a lateral',
    observar: 'Named Clothing · veja qual borda entra na máquina e acompanhe a margem indicada no seu molde.',
  },
  montagem_gancho_tubos: {
    videoId: 'zRyB3JeUXAc', inicioSegundos: 35, titulo: 'Encaixar uma perna dentro da outra para o gancho em U',
    observar: 'Named Clothing · observe a perna pelo direito entrando na perna pelo avesso e o encontro da cruz entrepernas.',
  },
  prova: {
    videoId: 'taHstA663J8', inicioSegundos: 233, titulo: 'Provar e conferir caimento e comprimento antes de finalizar',
    observar: 'Sew Historically · prova em outra peça. No short, confira em pé, andando e sentada.',
  },
  acabamento_francesa: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 138, titulo: 'Primeira passada da francesa',
    observar: 'Made to Sew · observe as faces do tecido. Siga a largura da primeira passada do seu molde.',
  },
  francesa_aparar: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 210, titulo: 'Aparar a margem da francesa',
    observar: 'Made to Sew · observe a posição da tesoura em relação à primeira costura. Deixe os 3 mm do seu guia.',
  },
  francesa_vincar: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 258, titulo: 'Virar e vincar a dobra',
    observar: 'Made to Sew · veja como assentar a união antes de passar a segunda costura.',
  },
  francesa_fechar: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 310, titulo: 'Costurar a segunda passada da francesa',
    observar: 'Made to Sew · veja como a segunda passada guarda a borda. Siga a guia de 1 cm do seu shorts.',
  },
  acabamento_simples: VIDEO_ACABAR_BORDAS,
  pregar_cos: {
    videoId: 'vfa1OxxA9wg', inicioSegundos: 0, titulo: 'Montar uma tira separada na cintura',
    fonte: 'https://www.namedclothing.com/pages/video-sewalongs',
    observar: 'Named Clothing · aula dedicada a um cós separado. Veja a união da tira com a cintura e siga a sequência de camadas e o vão do seu molde.',
  },
  dobrar_cos_integrado: {
    videoId: 'DBcIVAO42Z4', inicioSegundos: 0, titulo: 'Formar um túnel dobrando o próprio tecido',
    fonte: 'https://tillyandthebuttons.com/blogs/sewing/sleepwear-sewing-projects',
    observar: 'Tilly and the Buttons · veja como marcar o canal. Use as dobras do seu shorts.',
  },
  cos: VIDEO_ELASTICO,
  barras: {
    videoId: 'ft2Vd52tsIE', inicioSegundos: 96, titulo: 'Vincar as dobras da barra',
    observar: 'FUKUKOBO · use as duas dobras de 1 cm do seu molde após confirmar a altura no espelho.',
  },
});

export const TRECHOS_YOUTUBE_BLUSINHA_BANCADA = Object.freeze({
  corte: {
    videoId: 'fA6eJ_P_YV8', inicioSegundos: 282, titulo: 'Imprimir a folha de teste',
    observar: 'Meiling Mendoza · a medição do quadrado vem na sequência.',
  },
  montagem_prova: VIDEO_COSTURA_RETA,
  prova: {
    videoId: 'taHstA663J8', inicioSegundos: 233, titulo: 'Provar e marcar ajustes antes de finalizar',
    observar: 'Sew Historically · prova em outra peça. Na blusinha, confira busto, ombro e braços erguidos.',
  },
  acabamento_francesa: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 138, titulo: 'Primeira passada da francesa nos ombros e laterais',
    observar: 'Made to Sew · siga as larguras do seu molde nas duas passadas.',
  },
  acabamento_simples: VIDEO_ACABAR_BORDAS,
  revel_decote: {
    videoId: 'ASKmwy7xklk', inicioSegundos: 2101, titulo: 'Aplicar o revel na curva do decote',
    observar: 'Made to Sew · veja como casar as bordas de um decote redondo. Na blusa, continue pelas aberturas frontais.',
  },
  pesponto_revel: {
    videoId: 'c6hFslLTWl0', inicioSegundos: 1622, titulo: 'Pespontar a margem pelo lado do revel',
    observar: 'Made to Sew · veja o pesponto de apoio em outro formato de decote.',
  },
  mangas_punho: {
    videoId: 'ASKmwy7xklk', inicioSegundos: 1703, titulo: 'Encaixar a manga na cava',
    observar: 'Made to Sew · observe como a manga entra no corpo e como os pontos de referência se encontram.',
  },
  elastico_punho: { ...VIDEO_ELASTICO, observar: 'Sew Bake Make · observe a passagem no cós. Repita o gesto no túnel menor do punho.' },
  barra: {
    videoId: 'ft2Vd52tsIE', inicioSegundos: 96, titulo: 'Vincar a dobra estreita da bainha',
    observar: 'FUKUKOBO · na blusinha curva, use duas dobras estreitas de 0,5 cm com linha guia.',
  },
  botoes: {
    videoId: 'NLC4aezDjhg', inicioSegundos: 0, titulo: 'Usar a sapatilha de casa automática',
    fonte: 'https://www.singer.com/en-ca/products/singer-heavy-duty-6800c-sewing-machine',
    observar: 'Singer Sewing Company · aula dedicada da 6800C. Na 6805C, use a sapatilha D e a tecla indicadas acima.',
  },
});

export const TRECHOS_YOUTUBE_VESTIDO_BANCADA = Object.freeze({
  corte: {
    videoId: 'fA6eJ_P_YV8', inicioSegundos: 282, titulo: 'Imprimir a folha de teste',
    observar: 'Meiling Mendoza · a medição do quadrado vem na sequência.',
  },
  montagem_prova: VIDEO_COSTURA_RETA,
  prova: {
    videoId: 'taHstA663J8', inicioSegundos: 233, titulo: 'Provar passagem, braços e altura antes de cortar a fenda',
    observar: 'Sew Historically · prova em outra peça. No vestido, teste cabeça, braços e comprimento antes de finalizar.',
  },
  acabamento_francesa: {
    videoId: 'fhogUaCBJOE', inicioSegundos: 138, titulo: 'Primeira passada da francesa nas laterais e sob-braço',
    observar: 'Made to Sew · siga as larguras do seu molde nas duas passadas.',
  },
  acabamento_simples: VIDEO_ACABAR_BORDAS,
  fenda_gola: {
    videoId: 'c6hFslLTWl0', inicioSegundos: 293, titulo: 'Assentar o revel e costurar perto do vértice',
    observar: 'Made to Sew · a aula mostra um decote em V; siga as marcas da sua fenda e a sequência da gola do vestido.',
  },
  mangas_barra: {
    videoId: 'ft2Vd52tsIE', inicioSegundos: 96, titulo: 'Vincar dobras de punhos e barra',
    observar: 'FUKUKOBO · use as larguras indicadas no molde para as aberturas das mangas e barra.',
  },
});

export const CATALOGO_VIDEOS = Object.freeze([
  {
    id: 'pernas_simples',
    tecnicaId: 'pernas_simples',
    niveis: ['iniciante'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Fechar laterais e entrepernas com costura simples',
    titulo: 'How to Sew Trouser Side Seams, Inseams & Crotch | Named Clothing',
    url: 'https://www.youtube.com/watch?v=A1OM_XeoST4',
    idioma: 'EN (visual direto)',
    duracao: '2m04s (0:00 entreperna · 0:31 lateral)',
    inicioSegundos: 0,
    tempo: '0:00',
    canal: 'Named Clothing',
    evidencia: { tipo: 'capitulo_publicado_na_descricao', marcador: 'How to sew the inseams of trousers', url: 'https://www.youtube.com/watch?v=A1OM_XeoST4', consultadoEm: '2026-12-10' },
    escopo: 'Outra peça de tecido plano. Siga as margens indicadas pelo seu molde.',
    observar: 'Veja na mesa (0:00 a 0:55) como unir frente e costas com o direito encostado no direito na entreperna e na lateral.',
  },
  {
    ...VIDEOS_ATELIE.francesa_inicio,
    id: 'costura_francesa_1',
    tecnicaId: 'costura_francesa_1',
    niveis: ['intermediario', 'avancado'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Costura francesa · primeira passada',
    duracao: 'Trecho a partir de ' + VIDEOS_ATELIE.francesa_inicio.tempo,
  },
  {
    ...VIDEOS_ATELIE.francesa_fechar,
    id: 'costura_francesa_2',
    tecnicaId: 'costura_francesa_2',
    niveis: ['intermediario', 'avancado'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Costura francesa · segunda passada',
    duracao: 'Trecho a partir de ' + VIDEOS_ATELIE.francesa_fechar.tempo,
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
    inicioSegundos: 35,
    tempo: '0:35',
    canal: 'Named Clothing',
    evidencia: { tipo: 'capitulo_publicado_na_descricao', marcador: 'How to sew the crotch seam', url: 'https://www.youtube.com/watch?v=zRyB3JeUXAc', consultadoEm: '2026-12-10' },
    escopo: 'O vídeo usa calça. Observe o encaixe e as faces, com os piques e as margens do seu molde.',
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
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Passar o elástico no canal sem torcer',
    titulo: 'Passar o elástico no canal · Sew Bake Make',
    url: localizarTrechoYoutube(VIDEO_ELASTICO).url,
    idioma: 'Inglês',
    duracao: 'Trecho a partir de 20:43',
    inicioSegundos: 1243,
    tempo: '20:43',
    canal: 'Sew Bake Make',
    evidencia: { tipo: 'capitulo_publicado_na_descricao', marcador: 'Elastic', url: 'https://www.youtube.com/watch?v=EJ_Wc1XDHp4', consultadoEm: '2026-12-10' },
    escopo: 'A aula usa um cós elástico de outra peça. Siga o vão, a largura e o fechamento indicados no seu guia.',
    observar: 'Veja como usar o alfinete de segurança na ponta e prender a outra extremidade fora do vão para o elástico não escapar nem girar.',
  },
  {
    ...VIDEOS_ATELIE.barra_costurar,
    id: 'barra_dupla',
    tecnicaId: 'barra_dupla',
    niveis: ['iniciante', 'intermediario', 'avancado'],
    statusVerificacao: 'minutagem_registrada',
    etapa: 'Costurar uma barra de dobra dupla',
    duracao: 'Trecho a partir de ' + VIDEOS_ATELIE.barra_costurar.tempo,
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

function dadosPublicosVideo(v) {
  const { id, etapa, titulo, url, idioma, duracao, observar, statusVerificacao, evidencia, escopo, canal, tempo } = v;
  return { id, etapa, titulo, url, idioma, duracao, observar, statusVerificacao, evidencia, escopo, canal, tempo };
}

export function videoPorTecnica(tecnicaId, nivel) {
  const { id: nivelNorm } = obterPerfilNivel(nivel);
  const achado = CATALOGO_VIDEOS.find(v => v.tecnicaId === tecnicaId && v.niveis.includes(nivelNorm));
  if (!achado) return null;
  return dadosPublicosVideo(achado);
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
    lista.push({ ...dadosPublicosVideo(v), tecnicaId: v.tecnicaId });
  }
  return lista;
}
