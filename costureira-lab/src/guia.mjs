import { criarPdf, pagina, txt, paragrafo, traco, box } from './pdf.mjs';
import { AVISO_DEMO } from './modelo.mjs';

const NAVY = '#254653';
const SUB = '#52656b';
const RED = '#a23444';
const regra = { cor: '#aab4b2', largura: 0.25 };
const forma = { cor: NAVY, largura: 0.55 };
const marca = { cor: RED, largura: 0.4, traco: [1.5, 1.1] };

function cab(doc, titulo, descricao, numero, badge) {
  pagina(doc);
  txt(doc, 'COSTUREIRA LAB   /   VESTIDO MIDI DE GOLA ALTA', 15, 12, { tamanho: 3.25, cor: NAVY, negrito: true });
  txt(doc, titulo, 15, 23, { tamanho: 7, negrito: true });
  txt(doc, descricao, 15, 35, { tamanho: 3.6, cor: SUB });
  txt(doc, badge, 15, 44, { tamanho: 3.4, cor: RED, negrito: true });
  traco(doc, [[15, 280], [195, 280]], regra);
  txt(doc, 'Costureira Lab 0.1  ·  Prova da parte de cima', 15, 284, { tamanho: 3, cor: SUB });
  txt(doc, numero + ' / 3', 182, 284, { tamanho: 3, cor: SUB });
}

function bloco(doc, titulo, texto, x, y, largura = 180) {
  txt(doc, titulo, x, y, { tamanho: 4.4, cor: NAVY, negrito: true });
  paragrafo(doc, texto, x, y + 8, largura);
}

function esquemaRevel(doc) {
  box(doc, 15, 109, 180, 47);
  const pos = [[50, 'Costure ao redor'], [105, 'Abra pelo centro'], [160, 'Vire para o avesso']];
  for (const [i, [x, label]] of pos.entries()) {
    traco(doc, [[x - 14, 121], [x + 14, 121], [x + 14, 143], [x - 14, 143]], forma, true);
    const pesponto = [[x - 3, 121], [x - 3, 130], [x, 139], [x + 3, 130], [x + 3, 121]];
    if (i < 2) traco(doc, pesponto, marca);
    if (i > 0) traco(doc, [[x, 121], [x, 138]], forma);
    if (i === 2) traco(doc, [[x - 9, 122], [x - 9, 140], [x + 9, 140], [x + 9, 122]], marca);
    txt(doc, label, x - 13, 148, { tamanho: 3.15, cor: NAVY, negrito: true });
  }
}

function montagem(doc, badge) {
  cab(doc, 'Montagem da prova', 'Parte de cima até abaixo da faixa, com revel, gola e mangas inteiras.', 1, badge);
  bloco(doc, '1  Prepare o papel e o tecido',
    'Imprima primeiro a calibração em A4, em tamanho real (100%), e confira 5 cm nos dois eixos. Monte as folhas pelas cruzes e pelo mapa. Faça um ensaio de acabamento num retalho e observe o direito e o avesso sob a luz. Para a prova, escolha peso e caimento próximos ao tecido final.', 15, 55);
  bloco(doc, '2  Posicione o molde',
    'Alinhe o fio à ourela. Corte um corpo na dobra central, com frente e costas ligadas no ombro. Abra o tecido, espelhe piques, a linha da faixa e a fenda, e identifique a frente. Corte uma gola e um revel inteiros. A linha dos ombros serve para dobrar o corpo ao fechar as laterais.', 15, 82);
  bloco(doc, '3  Acabe a fenda',
    'Alinhe o revel ao centro da frente, direito com direito e topos rente ao decote. Costure as duas linhas até o vértice. Abra pelo centro até perto do último ponto, vire e passe. Prenda o revel à margem do decote. Se a fenda já estiver aberta, ensaie o acabamento no retalho antes de intervir na peça.', 15, 164);
  bloco(doc, '4  Monte a gola',
    'Dobre a gola no comprimento, direito com direito, e feche as pontas a 1 cm. Vire. Alinhe os centros da frente, os dois ombros e o centro das costas. Costure uma borda longa a 1 cm, rebata a margem da outra para dentro e cubra a costura. Teste um colchete provisório na frente com a gola fechada e aberta.', 15, 192);
  bloco(doc, '5  Feche sob as mangas e nas laterais',
    'Dobre pelos ombros, alinhe os piques e costure de cada abertura de manga até a barra de prova, passando pela axila. Margens incluídas: 1,2 cm nessa costura, 2 cm na manga e 1,5 cm na barra de prova. Use uma fita solta na altura assinalada para testar a faixa.', 15, 224);
  esquemaRevel(doc);
  box(doc, 15, 251, 180, 20);
  paragrafo(doc, 'Prova parcial. Reserve a avaliação da barra, da queda e das proporções da saia para uma prova em comprimento completo.', 20, 256, 169);
}

function desenharMedicao(doc) {
  const p = (x, y) => [x + 20, y + 59];
  const linha = (ps, e = forma, fechar = false) => traco(doc, ps.map(([x, y]) => p(x, y)), e, fechar);
  box(doc, 15, 56, 180, 83);
  linha([[42, 5], [42, 74]], { cor: SUB, largura: 0.3, traco: [1, 1] });
  linha([[42, 30], [149, 30]], { cor: SUB, largura: 0.3, traco: [1, 1] });
  linha([[42, 21], [48, 22], [53, 26], [55, 30], [141, 30], [141, 51], [105, 47],
    [88, 52], [85, 71], [42, 71]]);
  linha([[42, 41], [47, 40], [53, 35], [55, 30]]);
  linha([[42, 41], [42, 55]], marca);
  linha([[132, 30], [132, 50]], marca);
  linha([[80, 52], [80, 71]], marca);
  linha([[55, 18], [55, 30]], marca);
  linha([[88, 52], [95, 57], [104, 57]], marca);
  for (const [x, y, s] of [[0, 14, 'centro'], [0, 20, 'frente/costas'], [63, 8, '1  Decote F/C'],
    [61, 20, 'Dobra dos ombros'], [2, 49, '2  Fenda'], [117, 16, '3  Manga'],
    [105, 55, '4  Axila'], [24, 72, '5  Lateral até a prova']]) {
    txt(doc, s, x + 20, y + 59, { tamanho: 3.15, cor: NAVY, negrito: true });
  }
}

function medir(doc, badge) {
  cab(doc, 'Onde medir a peça aberta', 'Apoie o tecido sem esticar. Use a borda cortada como referência inicial.', 2, badge);
  desenharMedicao(doc);
  bloco(doc, '1  Decote e 2  fenda',
    'Meça a largura total do decote na dobra dos ombros e a profundidade no centro da frente e das costas, a partir da dobra. Da borda crua da abertura, meça até a ponta da fenda e informe se ela fica no centro da frente.', 15, 146);
  bloco(doc, '3  Manga, 4  axila e 5  lateral',
    'Confirme de onde saem os 42 cm. Apoie uma régua na dobra do ombro e outra perpendicular no centro. Meça do centro até a ponta superior da manga. Marque as posições da ponta inferior, da axila e de onde a lateral muda de direção. Para cada uma, anote a distância até o centro e até a dobra. Continue até cerca de 8 cm abaixo da faixa.', 15, 174);
  bloco(doc, 'Largura útil e registro do contorno',
    'Meça transversalmente entre as ourelas. Se puder, envie frente e costas planas com régua no plano do tecido, ou um traçado do decote e da manga com pontos medidos. Indique diferenças entre os lados e quais bordas já têm margem. A foto ajuda a localizar os pontos. Use as medidas para determinar o contorno.', 15, 211);
  box(doc, 15, 248, 180, 23);
  paragrafo(doc, 'O croqui indica onde apoiar a régua. A geometria do piloto pressupõe manga inteiriça, laterais espelhadas e fenda central. Com outra construção, pare para decidir como representar o corte.', 20, 253, 169);
}

function ficha(doc, badge) {
  cab(doc, 'Ficha de prova no tecido', 'Preencha uma ficha por versão e relate o que observou.', 3, badge);
  txt(doc, 'Versão ____________     Data ____________     Tecido ____________________________________', 15, 60);
  const itens = [
    ['Abertura', 'A cabeça passou sem forçar? Em qual posição estavam o fecho e a fenda?'],
    ['Gola e fenda', 'A gola assentou? A fenda abriu na altura desejada? Algum ponto repuxou?'],
    ['Braços', 'Levante e estenda os braços. Onde a manga ou a lateral puxou? Quanto?'],
    ['Direito e avesso', 'Quanto do avesso claro apareceu em repouso e ao levantar os braços?'],
    ['Ajuste pedido', 'Descreva o que mudar, em qual ponto e quanto, se conseguir medir.'],
  ];
  for (const [i, [titulo, pergunta]] of itens.entries()) {
    const y = 79 + i * 34;
    txt(doc, titulo, 15, y, { tamanho: 4.4, cor: NAVY, negrito: true });
    paragrafo(doc, pergunta, 15, y + 7);
    traco(doc, [[15, y + 21], [195, y + 21]], regra);
    traco(doc, [[15, y + 29], [195, y + 29]], regra);
  }
  box(doc, 15, 254, 180, 16);
  paragrafo(doc, 'Na prova completa, acrescente observações sobre queda, comprimento e barra.', 20, 259, 167);
}

export function imprimirGuia(arquivo, demo) {
  const badge = demo ? AVISO_DEMO : 'PROVA PARCIAL · CONFIRMAÇÃO NO TECIDO PENDENTE';
  return criarPdf(arquivo, 'Montagem, medições e ficha de prova', doc => {
    montagem(doc, badge);
    medir(doc, badge);
    ficha(doc, badge);
  });
}
