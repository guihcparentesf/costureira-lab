export function localizarTrechoYoutube(referencia) {
  if (!referencia || !/^[\w-]{11}$/.test(referencia.videoId) ||
      !Number.isSafeInteger(referencia.inicioSegundos) || referencia.inicioSegundos < 0) {
    return null;
  }
  const { videoId, inicioSegundos } = referencia;
  const segundos = String(inicioSegundos % 60).padStart(2, '0');
  const url = new URL('https://www.youtube.com/watch');
  url.searchParams.set('v', videoId);
  url.searchParams.set('t', `${inicioSegundos}s`);
  return { ...referencia, url: url.href, tempo: `${Math.floor(inicioSegundos / 60)}:${segundos}` };
}

export const MANUAL_SINGER_HD6805C =
  'https://svpworldwide.widen.net/content/fx2vrqbuia/pdf/HD6800C_PT.pdf?u=cko5pg';

const SINGER_PONTOS = {
  videoId: 'Hi2FF6B9o30',
  tituloOriginal: 'Getting Started Heavy Duty 6800C: Selecting Stitches',
  canal: 'Singer Sewing Company',
  idioma: 'Inglês',
  escopo: 'Mostra a HD6800C. A HD6805C tem o manual em comum. Use a guia indicada no exercício.',
};

const MADE_TO_SEW_FRANCESA = {
  videoId: 'fhogUaCBJOE',
  tituloOriginal: 'How to Sew a French Seam | Professional Seam Finish for Delicate Fabrics',
  canal: 'Made to Sew',
  idioma: 'Inglês',
  escopo: 'Retalho leve e máquina diferente. Use as margens da sua união e confira o ajuste antes de aparar.',
};

function trecho(aula, inicioSegundos, marcador, titulo, observar) {
  const video = localizarTrechoYoutube({ ...aula, inicioSegundos });
  return Object.freeze({
    ...video,
    titulo,
    observar,
    statusVerificacao: 'capitulo_do_autor_conferido',
    evidencia: Object.freeze({
      tipo: 'capitulo_publicado_na_descricao',
      marcador,
      url: `https://www.youtube.com/watch?v=${video.videoId}`,
      consultadoEm: '2026-12-10',
    }),
  });
}

export const VIDEOS_ATELIE = Object.freeze({
  preparo_ponto: trecho(SINGER_PONTOS, 0, 'How to Select a Stitch',
    'Selecione o ponto reto', 'Veja o visor e a seleção de ponto.'),
  reta: trecho(SINGER_PONTOS, 33, 'Sewing a Straight Stitch',
    'Costure em ponto reto', 'Observe o tecido sob a sapatilha e como as mãos acompanham o movimento.'),
  francesa_inicio: trecho(MADE_TO_SEW_FRANCESA, 138, 'Sewing the first seam',
    'Faça a primeira passada', 'Observe como as duas camadas entram na máquina com os avessos em contato.'),
  francesa_aparar: trecho(MADE_TO_SEW_FRANCESA, 210, 'Trimming the seam allowance',
    'Apare depois de conferir', 'Veja como a tesoura corta a margem ao lado da primeira costura.'),
  francesa_vincar: trecho(MADE_TO_SEW_FRANCESA, 258, 'Pressing the seam',
    'Vire e assente a dobra', 'Observe o movimento de virada e o ferro assentando a união.'),
  francesa_fechar: trecho(MADE_TO_SEW_FRANCESA, 310, 'Sewing the second seam',
    'Feche a borda por dentro', 'Veja a segunda passada com os direitos em contato.'),
  barra_vincar: trecho({
    videoId: 'ft2Vd52tsIE',
    tituloOriginal: '麻に合うブラウスの作り方【040ヨーク切り替えラグランブラウス】　～服工房の型紙で服を作る～',
    canal: 'FUKUKOBO · Oficina de costura de Yoshimi Komura',
    idioma: 'Japonês',
    escopo: 'O vídeo mostra a barra curva e os punhos de uma blusa. Use a largura que o seu molde indicar.',
  }, 96, '裾と袖口の三つ折りアイロン',
  'Vinque as duas dobras da barra', 'Veja a borda virada duas vezes para assentar a dobra com o ferro.'),
  barra_costurar: trecho({
    videoId: '5flLfgCZ89w',
    tituloOriginal: 'How to Shorten and Hem Pants with a Double Folded Hem | How to Sew a Jean Hem',
    canal: 'Notches Sewing',
    idioma: 'Inglês',
    escopo: 'O vídeo mostra uma calça de tecido mais grosso. Use a sapatilha e a largura indicadas no seu guia.',
  }, 257, 'sewing double fold pant hem',
  'Costure a barra de dobra dupla', 'Observe a linha de costura acompanhando a borda dobrada.'),
});
