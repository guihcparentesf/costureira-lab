import assert from 'node:assert/strict';
import path from 'node:path';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { DICAS_CALCADOR_CHULEIO } from './maquina.mjs';
import { AVISO_DEMO } from './modelo.mjs';
import { publicar } from './laboratorio.mjs';
import { bezierCubica, caixa, comprimento, contorno } from './geometria.mjs';
import { posicionar, tabuleiro } from './layout.mjs';
import { imprimirMolde } from './pdf.mjs';
import { cotaCm, PAGINA_BRIEFING } from './briefing-molde.mjs';
import { desenharMedidasCorpoCafeta, desenharMedidasTracadoCafeta } from './croqui-medidas-cafeta.mjs';
import {
  calcularPranchaPecas, finalizarFrancesa, montarPaginaBancada, renderizarEtapas,
  renderizarPranchaPecas, escreverBancada,
} from './guia-bancada-base.mjs';
import { quadroDasCamadas, quadroDeCostura, quadroMargemFrancesa, legenda, tecido, costura } from './quadros-de-costura.mjs';
import { TRECHOS_YOUTUBE_SHORT_BANCADA } from './catalogo-videos.mjs';

const origemArte = new URL('../assets/croquis/cafeta-faixa.png', import.meta.url);
const exemplo = { bustoCm: 100, quadrilCm: 108, cabecaCm: 57, comprimentoCm: 112, mangaDesdeDecoteCm: 46, decoteFrenteCm: 19 };
const folgaBaseCm = 32;
const alturaReferenciaQuadrilMm = 620;
const tecidoDaAula = 'Chambray leve de algodão sem elastano';
const marca = (tipo, pontos) => ({ tipo, pontos });
const reta = (cota, guia, origem) => ({ cota, guia, origem, ponto: 'Reto central · tecla 1 · 2,4 mm' });
const chuleado = { ponto: 'Zigue-zague de 3 pontinhos · tecla 6', sapatilha: 'T · uso geral', guia: 'Teste no retalho e acompanhe a beirada, mantendo o tecido plano.' };

export function modelarCafetaDemonstracao() {
  const largura = (Math.max(exemplo.bustoCm, exemplo.quadrilCm) + folgaBaseCm) * 2.5;
  const altura = exemplo.comprimentoCm * 10;
  const ombro = [110, 0];
  const pontaSuperior = [ombro[0] + exemplo.mangaDesdeDecoteCm * 10, 55];
  const pontaInferior = [pontaSuperior[0], 275];
  const fimOmbro = [pontaSuperior[0] - 42, pontaSuperior[1]];
  const bocaManga = [pontaSuperior, pontaInferior];
  const lado = [largura, 428];
  const curva = bezierCubica(pontaInferior, [largura + 7, 275], [largura, 340], lado, 18);
  const lateral = [...curva, [largura + 65, altura - 145], [largura + 65, altura]];
  const pescocoFrente = [[0, exemplo.decoteFrenteCm * 10], ombro];
  const pescocoCostas = bezierCubica([0, 35], [51, 35], [85, 19], ombro, 14);
  const ombroCompleto = [ombro, fimOmbro, pontaSuperior];
  const fazerPeca = (id, nome, linha, margens, marcas, x, y) => {
    const corte = contorno(linha, margens, nome);
    return { id, nome, linha, corte, quantidade: 'Cortar 1 na dobra', corteNaDobra: true,
      marcas: marcas.map(m => m.tipo === 'dobra' ? { ...m, pontos: [corte.at(-1), corte[0]] } : m),
      texto: [{ x, y, linhas: [nome, 'Cortar 1 na dobra'] }] };
  };
  const corpo = (id, nome, decote) => {
    const linha = [...decote, fimOmbro, pontaSuperior, ...lateral, [0, altura]];
    const margens = [
      ...decote.slice(1).map(() => 10), 15, 15, 20, ...lateral.slice(1).map(() => 25), 20, 0,
    ];
    return fazerPeca(id, nome, linha, margens, [
      marca('costura', decote), marca('costura', ombroCompleto),
      marca('barra', bocaManga), marca('costura', lateral),
      marca('barra', [[largura + 65, altura], [0, altura]]),
      marca('dobra', [[0, altura + 20], [0, decote[0][1] - 10]]),
      marca('fio', [[75, 435], [75, 640]]),
    ], 44, 524);
  };
  const faixa = (id, nome, decote) => {
    const encontro = [157, (157 - ombro[0]) * fimOmbro[1] / (fimOmbro[0] - ombro[0])];
    const externo = id === 'RVF' ? [[0, 258], encontro]
      : bezierCubica([0, 81], [70, 81], [121, 35], encontro, 14);
    const linha = [...decote, ...externo.toReversed()];
    return fazerPeca(id, nome, linha, [...decote.slice(1).map(() => 10), 10, ...externo.slice(1).map(() => 7), 0],
      [marca('costura', decote), marca('costura', [ombro, encontro]), marca('barra', externo),
        marca('dobra', [[0, externo[0][1]], [0, decote[0][1] - 10]])], 12, id === 'RVF' ? 224 : 43);
  };
  const pecas = [
    corpo('F', 'Frente', pescocoFrente), corpo('C', 'Costas', pescocoCostas),
    faixa('RVF', 'Faixa frente', pescocoFrente), faixa('RVC', 'Faixa costas', pescocoCostas),
  ];
  const medidas = {
    comprimentoCm: altura / 10, folgaBaseCm, alturaReferenciaQuadrilMm,
    voltaQuadrilCm: 4 * (largura + 65 * (alturaReferenciaQuadrilMm - lado[1]) / (altura - 145 - lado[1])) / 10,
    aberturaMangaCm: 2 * comprimento(bocaManga) / 10, decoteCm: 2 * (comprimento(pescocoFrente) + comprimento(pescocoCostas)) / 10,
  };
  for (const tipo of ['ombro', 'manga', 'lateral']) {
    const i = { ombro: 1, manga: 2, lateral: 3 }[tipo];
    assert.deepEqual(pecas[0].marcas[i].pontos, pecas[1].marcas[i].pontos);
  }
  for (const [i, decote] of [pescocoFrente, pescocoCostas].entries()) {
    assert.deepEqual(pecas[i].marcas[0].pontos, decote);
    assert.deepEqual(pecas[i + 2].marcas[0].pontos, decote);
  }
  assert(medidas.decoteCm > exemplo.cabecaCm && medidas.voltaQuadrilCm > exemplo.quadrilCm);
  const larguraCorte = 2 * Math.max(...pecas.slice(0, 2).map(p => caixa(p.corte).direita));
  const comprimentoPainel = Math.max(...pecas.slice(0, 2).map(p => {
    const b = caixa(p.corte);
    return b.baixo - b.y;
  }));
  assert(larguraCorte < 1400);
  const comprimentoRevel = Math.max(...pecas.slice(2).map(p => {
    const b = caixa(p.corte);
    return b.baixo - b.y;
  }));
  const consumo = {
    larguraUtilCm: 140, larguraCorteCm: Math.ceil(larguraCorte / 10),
    totalPreparadoCm: Math.ceil((2 * comprimentoPainel + comprimentoRevel) / 100) * 10,
  };
  return { pecas, medidas, consumo };
}

function quadroPeca(trecho) {
  const trajetos = {
    ombro: 'M125 38L39 52M235 38L321 52',
    lateral: 'M39 109Q113 109 116 157L95 251M321 109Q247 109 244 157L265 251',
    manga: 'M39 51V109M321 51V109',
    barra: 'M95 251H265',
  };
  return quadroDeCostura('Vista do cafetã · região da ' + trecho,
    tecido('M125 38L39 52V109Q113 109 116 157L95 251H265L244 157Q247 109 321 109V52L235 38L180 88Z') +
    costura(trajetos[trecho]) + legenda(23, 270, 'Cafetã aberto sobre a mesa'), 282);
}

function quadroDecote(gesto) {
  const acabamento = gesto === 'virar';
  const picar = gesto === 'pique';
  return quadroDeCostura(picar ? 'Pique do centro até perto do ponto do V' : 'Camadas do decote em V',
    tecido('M23 27H101L180 114L259 27H337V170H23Z', acabamento ? 'direito' : 'avesso') +
    (acabamento ? tecido('M80 32L180 139L280 32H267L180 117L93 32Z', 'avesso')
      : costura('M87 29L180 133L273 29')) +
    (picar ? '<path d="M180 112V129" stroke="#315648" stroke-width="3" stroke-dasharray="2 2"/>' : '') +
    legenda(23, 158, acabamento ? 'Faixa pelo direito da peça' : 'Avesso da faixa à vista') +
    legenda(340, 125, picar ? 'Pare antes dos pontos' : 'Centro da frente', 'end'), 178);
}

function roteiro() {
  const videos = TRECHOS_YOUTUBE_SHORT_BANCADA;
  return [
    { id: 'corte', grupo: 'Preparar', titulo: 'Imprima só a folha de teste',
      acao: 'Escolha A4 e tamanho real (100%). Meça o quadrado na horizontal e na vertical. Só depois imprima as outras folhas e cole casando as cruzes com a mesma letra.',
      confira: 'Os dois lados medem 5 cm e as linhas continuam de uma folha à outra.', video: videos.corte },
    { id: 'fita-decote', titulo: 'Confira o tamanho da abertura com a fita',
      acao: 'Meça nas linhas tracejadas do decote da frente e das costas. Some as duas e multiplique por dois, porque o molde mostra só metade de cada peça. Feche a fita nessa volta e veja se passa pela parte mais larga da cabeça.',
      confira: 'A fita passa sem forçar. Se prender, revise o decote e a faixa juntos na versão sob medida.',
      quadro: quadroDecote('costurar') },
    { id: 'dobra', titulo: 'Posicione a frente e as costas na dobra',
      acao: 'Dobre o pano no sentido do fio, com os direitos juntos e as duas ourelas encostadas. Ponha a linha central do molde sobre a dobra. Corte ao redor. Repita com o molde das costas e com as duas peças da faixa do decote.',
      confira: 'Cada molde abre em uma peça simétrica. Separe a frente, que tem o V, das costas, que têm decote raso.' },
    { id: 'marcas', titulo: 'Marque o centro do V',
      acao: 'Transfira pelo avesso o ponto final do V, a linha de costura e as dobras das mangas e da barra. Teste o giz em retalho.',
      confira: 'O ponto do V coincide com a linha tracejada da costura. A margem já está incluída no molde.', quadro: quadroDecote('costurar') },
    { id: 'estabilizar', grupo: 'Montar os ombros', titulo: 'Estabilize a borda do decote',
      acao: 'Com o tecido apoiado na mesa, costure a 7 mm da borda crua do decote no corpo. Na frente, faça cada lado do ombro para o centro do V, sem puxar.',
      confira: 'A abertura conserva o tamanho do molde. Os pontos estão dentro da margem do decote.',
      maquina: reta('7 mm', 'A borda crua do decote segue a guia.') },
    { id: 'ombros', titulo: 'Faça a primeira passada dos ombros',
      acao: 'Sobreponha frente e costas com os avessos encostados. Comece junto ao decote e costure até a ponta de cada manga.',
      confira: 'O direito fica à vista e o começo do decote coincide na frente e nas costas.',
      quadro: quadroPeca('ombro'), maquina: reta('5 mm', 'Siga a borda crua do ombro.'),
      video: videos.acabamento_francesa },
    ...finalizarFrancesa('ombros', 'os ombros', 'Confira se as pontas das duas mangas ficam na mesma altura.', quadroMargemFrancesa)
      .map((etapa, i) => ({ ...etapa, video: [null, videos.francesa_aparar, videos.francesa_vincar, videos.francesa_fechar][i] })),
    { id: 'revel', grupo: 'Aplicar a faixa do decote', titulo: 'Una as duas peças da faixa pelos ombros',
      acao: 'Ponha a faixa da frente e a da nuca direito com direito. Feche as pontas curtas a 1 cm. Abra as margens com o ferro.',
      confira: 'A faixa forma um anel. O V da frente está oposto à curva da nuca.',
      quadro: quadroDasCamadas('faixa da frente', 'faixa da nuca', 'direito', true), maquina: reta('1 cm', 'Acompanhe a borda curta.') },
    { id: 'revel-vincar', titulo: 'Vinque a borda de fora da faixa',
      acao: 'Vire 7 mm para o avesso na borda mais distante da abertura da cabeça. Na ponta externa do V, distribua a dobra com os dedos e apare apenas o excesso que engrossar. Passe com o ferro.',
      confira: 'A borda de fora está vincada. A borda de dentro continua aberta e será costurada no decote.' },
    { id: 'revel-alfinetar', titulo: 'Alfinete a faixa pelo avesso do vestido',
      acao: 'Vire o vestido pelo avesso. Ponha o direito da faixa encostado no avesso do vestido. Prenda primeiro a ponta do V, depois os ombros e o meio da nuca.',
      confira: 'O avesso da faixa está à vista. As duas pontas do V estão sobrepostas e o vinco de fora continua livre.',
      quadro: quadroDeCostura('O direito da faixa encosta no avesso do vestido.',
        tecido('M24 45H315V117H24Z', 'avesso') + tecido('M49 28H337V86H49Z', 'avesso') +
        legenda(66, 60, 'Avesso · faixa à vista') + legenda(44, 109, 'Avesso · vestido') +
        legenda(25, 142, 'O direito da faixa está voltado para baixo')) },
    { id: 'revel-costurar', titulo: 'Costure até a ponta do V e gire',
      acao: 'Comece perto de um ombro e costure a 1 cm. No ponto marcado do V, pare com a agulha no tecido. Levante a sapatilha, gire o pano, abaixe e suba pelo outro lado.',
      confira: 'A troca de direção aconteceu na marca. O V costurado ficou simétrico.',
      quadro: quadroDecote('costurar'), videoGerado: true,
      maquina: reta('1 cm', 'Siga a borda crua até o ponto riscado no V.'),
      video: { videoId: 'c6hFslLTWl0', inicioSegundos: 951, titulo: 'Costurar o V na máquina', observar: 'Made to Sew · observe a direção da costura no vértice. No cafetã a faixa começa pelo avesso do vestido e vira para fora.' },
      leitura: { obra: 'digest', pdf: 143, observar: 'Veja como a peça que acaba o decote acompanha o contorno.' } },
    { id: 'revel-picar', titulo: 'Dê o pique no centro do V',
      acao: 'Confira a simetria. Corte da borda em direção ao ponto do V e pare a 1–2 mm da linha. Na curva de trás, dê piques pequenos, sem atingir os pontos, onde a margem precisar abrir.',
      confira: 'Os pontos continuam inteiros e a margem abre quando você separa os dois lados.',
      quadro: quadroDecote('pique'), videoGerado: true,
      video: { videoId: 'c6hFslLTWl0', inicioSegundos: 1225, titulo: 'Aparar e dar piques na margem', observar: 'Made to Sew · veja como aproximar a tesoura do vértice sem atingir a linha.' },
      leitura: { obra: 'digest', pdf: 91, observar: 'Veja como o pique abre a margem na curva.' } },
    { id: 'revel-virar', titulo: 'Passe a faixa para o direito',
      acao: 'Passe o anel pela abertura do decote. Alise com os dedos a união no V e espalhe a faixa sobre o direito do vestido. Assente com o ferro.',
      confira: 'A faixa contorna o V e a nuca pelo lado de fora. A borda de 7 mm já está voltada para dentro.',
      quadro: quadroDecote('virar') },
    { id: 'revel-pespontar', titulo: 'Prenda a borda de fora da faixa',
      acao: 'Apoie a faixa lisa sobre o vestido. Costure pelo direito a 2 mm do vinco externo, pegando a faixa e o corpo do vestido.',
      confira: 'A ponta do V fica lisa, com a dobra presa em toda a volta e sem beirada crua aparecendo.',
      quadro: quadroDecote('virar'), maquina: reta('2 mm', 'Acompanhe a dobra externa.', 'dobra externa') },
    { id: 'laterais', grupo: 'Fechar e provar', titulo: 'Costure da boca da manga até a barra',
      acao: 'Com os direitos juntos, alinhe a borda de baixo da manga, a curva da axila e a lateral. Costure num trajeto só de cada lado. Na curva, vá devagar. O tecido extra fica para a prova.',
      confira: 'A boca da manga continua aberta e não há prega na curva.',
      quadro: quadroPeca('lateral'), maquina: reta('2,5 cm', 'Mantenha a mesma guia na curva e na lateral.') },
    { id: 'prova', titulo: 'Vista antes de aparar e fazer a barra',
      acao: 'Vista pela cabeça. Erga e cruze os braços, ande e sente. Marque o comprimento e onde houver repuxo. Se precisar corrigir uma lateral, abra só aquele trecho.',
      confira: 'A cabeça passa, a abertura da manga deixa mover o braço e a barra permite dar um passo confortável.', quadro: quadroPeca('lateral') },
    { id: 'lateral-aparar', titulo: 'Apare a sobra das laterais aprovadas',
      acao: 'Depois de vestir e confirmar a folga, meça 1,5 cm para fora dos pontos e apare só a sobra além da marca.',
      confira: 'A faixa restante tem 1,5 cm a partir dos pontos e a costura segue inteira.' },
    { id: 'lateral-chulear', titulo: 'Chuleie as bordas na axila e na lateral',
      acao: 'Ponha as duas bordas sob a sapatilha e siga do punho à barra. Teste a curva antes num retalho se o tecido franzir.',
      confira: 'O ponto segura os fios da borda e o tecido ficou plano.', maquina: chuleado,
      comoTitulo: 'Se usar o calcador de chuleio com guia', comoPontos: DICAS_CALCADOR_CHULEIO,
      video: videos.acabamento_simples },
    { id: 'manga-dobrar', grupo: 'Fazer as bainhas', titulo: 'Vinque a dobra das mangas',
      acao: 'Com a manga pelo avesso, dobre 1 cm da beirada e depois mais 1 cm. Assente levantando o ferro de trecho em trecho.',
      confira: 'A borda crua sumiu e os dois punhos têm a mesma largura.', quadro: quadroPeca('manga') },
    { id: 'manga-costurar', titulo: 'Costure a dobra de cada manga',
      acao: 'Passe a manga pelo braço livre da máquina. Comece na costura de baixo e siga a 2 mm da dobra interna.',
      confira: 'A boca continua aberta e o pesponto prende a dobra na volta toda.', quadro: quadroPeca('manga'), maquina: reta('2 mm', 'Siga a dobra interna.', 'dobra interna') },
    { id: 'barra-dobrar', titulo: 'Marque e dobre a barra de baixo',
      acao: 'Use a altura marcada na prova. Se encurtar, guarde 2 cm abaixo da nova altura para a bainha. Dobre 1 cm e mais 1 cm para dentro.',
      confira: 'Ao apoiar a peça na mesa, as duas laterais terminam na mesma altura.', quadro: quadroPeca('barra'),
      comoTitulo: 'Se preferir usar a sapatilha de bainha fininha',
      comoPontos: [
        'Se for a sapatilha com espiral na frente, treine em retalho do vestido. Faça a dobra de início com os dedos e encaixe a borda crua na espiral. Costure devagar no ponto reto e veja se a borda sumiu dentro da dobra.',
        'No retalho, marque onde pretende que a barra termine. Meça quanto tecido a sapatilha consumiu para chegar a essa altura. Na peça, marque o comprimento na prova e só então apare, deixando abaixo da marca a sobra medida no retalho.',
        'Teste também num retalho com uma emenda igual à lateral. Se o volume prender na espiral, vinque à mão o trecho do cruzamento e passe pela emenda com a sapatilha T.',
      ] },
    { id: 'barra-costurar', titulo: 'Pesponte a barra',
      acao: 'Comece numa lateral e faça a volta a 2 mm da dobra interna. Passe e vista para conferir.',
      confira: 'A dobra está presa sem repuxar e o cafetã mantém a abertura para caminhar.',
      quadro: quadroPeca('barra'), maquina: reta('2 mm', 'Siga a dobra interna.', 'dobra interna'), video: videos.barras },
  ];
}

export async function gerarCafetaDemonstracao(raiz, id = 'demo-faixa-briefing') {
  if (!/^[a-z0-9][a-z0-9-]{0,44}$/.test(id)) throw new Error('Use um identificador curto com letras minúsculas, números e hífens.');
  const modelo = modelarCafetaDemonstracao();
  const [frente, costas, revelFrente, revelCostas] = modelo.pecas;
  const detalheFrente = posicionar(revelFrente, 14, 22);
  const pranchas = [
    tabuleiro('F', 'Frente', [posicionar(frente, 14, 22)]),
    tabuleiro('C', 'Costas', [posicionar(costas, 14, 22)]),
    tabuleiro('R', 'Faixa do decote', [detalheFrente, posicionar(revelCostas, 28 + detalheFrente.dimensao[0], 22)]),
  ];
  const destino = path.join(raiz, 'output', 'cafetas', 'v-' + id);
  return publicar(destino, async pasta => {
    const site = path.join(pasta, 'site');
    await mkdir(site);
    await copyFile(origemArte, path.join(site, 'cafeta-faixa.png'));
    const lateral = { margemTecnicaMm: 15, reservaAjusteMm: 10, distanciaTotalCorteMm: 25 };
    const molde = 'molde-cafeta-a4.pdf';
    const arte = 'data:image/png;base64,' + await readFile(origemArte, 'base64');
    const { medidas, consumo } = modelo;
    const briefing = {
      peca: 'Vestido midi soltinho, de vestir pela cabeça. A manga faz parte do corpo do vestido. Uma faixa aparente cobre a borda do decote em V na frente e contorna a nuca. A faixa pode acompanhar a cor do vestido ou ser contrastante.',
      medidas: `Corpo de demonstração: busto ${cotaCm(exemplo.bustoCm)}, quadril ${cotaCm(exemplo.quadrilCm)} e cabeça ${cotaCm(exemplo.cabecaCm)}. O traçado parte de ${cotaCm(medidas.folgaBaseCm)} de folga sobre a maior volta do corpo. Veja nas duas páginas seguintes onde medir e quanto a peça deve ter pronta.`,
      materiais: `Para este exemplo, ${tecidoDaAula.toLowerCase()}. Para mais caimento, experimente crepe plano 100% viscose liso. Peça uma foto do pano dobrado para conferir a cor do avesso. Separe aproximadamente ${cotaCm(consumo.totalPreparadoCm)} de pano já preparado com ${cotaCm(consumo.larguraUtilCm)} de largura útil, linha e tecido de peso semelhante para a faixa, se ela for contrastante.`,
      corte: 'Teste lavagem, ferro e marcação em retalho. Confira o fio e identifique direito e avesso. Corte a frente, as costas e as duas partes da faixa, cada molde uma vez na dobra. Siga a linha contínua. As margens já estão no papel.',
      costura: `Ombros em costura francesa. Una as partes da faixa, costure-as ao decote pelo avesso e vire a faixa para o direito. Feche a axila e as laterais com costura reta a ${cotaCm(lateral.distanciaTotalCorteMm / 10)} da borda. Depois da prova, apare e chuleie. Faça a bainha dupla na barra e nas mangas.`,
      prova: 'Teste a passagem da cabeça antes de costurar o decote. Vista, erga e cruze os braços, caminhe e sente. Confira a boca da manga, a ponta do V, a folga no quadril e a altura da barra antes de aparar as laterais ou concluir a bainha.',
      pendencias: 'Esta edição usa valores fictícios. Na versão sob medida, confirme as medidas do corpo, o comprimento desejado, onde a manga termina, a volta do braço nesse ponto, a profundidade do V e a largura útil do pano preparado.',
    };
    const paginasMedidas = [
      {
        titulo: 'Medidas do corpo no croqui',
        nota: 'Valores fictícios usados para elaborar este molde',
        desenhar: doc => desenharMedidasCorpoCafeta(doc, arte, exemplo),
      },
      {
        titulo: 'Medidas escolhidas e da peça pronta',
        nota: 'Vista de frente em escala reduzida · medidas em centímetros',
        desenhar: doc => desenharMedidasTracadoCafeta(doc, modelo, exemplo),
      },
    ];
    const primeiraPaginaPecas = PAGINA_BRIEFING + paginasMedidas.length + 1;
    const folhas = await imprimirMolde(path.join(pasta, molde), pranchas, {
      id: 'Cafetã · ' + id, demo: true, resumoMolde: 'Cafetã midi · frente, costas e faixa do decote',
      politicasReserva: { lateral }, briefing, paginasMedidas,
    });
    const figuras = calcularPranchaPecas(modelo.pecas.map(p => ({
      nome: p.nome, quantidade: '1 na dobra', contorno: p.corte, corteNaDobra: true,
      dobra: p.marcas.find(m => m.tipo === 'dobra').pontos, fundo: '#d7e7de', tinta: '#32584b',
    })));
    const etapas = roteiro();
    await escreverBancada(site, montarPaginaBancada({
      tipo: 'cafeta', tituloPagina: 'Cafetã midi · Guia de bancada', estado: AVISO_DEMO,
      titulo: 'Vestido cafetã soltinho', subtitulo: 'Midi com decote em V, manga inteiriça e faixa aparente até a nuca.',
      linkMolde: '../' + molde, linkBriefing: `../${molde}#page=${PAGINA_BRIEFING}`, lateral,
      imagensMedicao: `<p><a href="../${molde}#page=${PAGINA_BRIEFING + 1}">Ver no croqui as medidas usadas para traçar o molde</a></p>`,
      croquiHtml: '<figure class="croqui"><img src="./cafeta-faixa.png" alt="Cafetã midi verde-petróleo com faixa marinho aparente em uma pessoa, visto de frente e de costas."><figcaption>Croqui vestido · frente e costas</figcaption></figure>',
      pranchaHtml: renderizarPranchaPecas(figuras),
      medidas: [
        { nome: 'Comprimento', valor: medidas.comprimentoCm + ' cm', linha: 'M49 17V118', como: 'Do alto do ombro junto ao decote à barra, com a frente apoiada na mesa.', etapa: 'barra-dobrar' },
        { nome: 'Boca da manga', valor: medidas.aberturaMangaCm + ' cm', linha: 'M13 49L28 60', como: 'Passe a fita pela volta toda da abertura da manga acabada.', etapa: 'manga-costurar' },
        { nome: 'Profundidade do V', valor: exemplo.decoteFrenteCm + ' cm', linha: 'M65 15V38', como: 'Meça na vertical, da altura do encontro do decote com o ombro à ponta do V.', etapa: 'revel-costurar' },
      ],
      etapasHtml: renderizarEtapas(etapas, () => '', { tecido: tecidoDaAula }),
      rodapeTitulo: 'Tecido, consumo e prova',
      rodapeHtml: '<p>Para a versão de prova, use tecido plano leve a médio de bom caimento. A demonstração usa um chambray leve de algodão. Para mais movimento, use viscose plana de trama fechada. Use o mesmo tecido na faixa ou outro de peso e caimento próximos. Na viscose, apoie todo o tecido e teste o ferro num retalho.</p>' +
        '<p>O cálculo reserva dois painéis sobre a dobra e uma área separada para cortar as duas partes da faixa. Na amostra, são cerca de ' + consumo.totalPreparadoCm + ' cm de tecido preparado com 140 cm de largura útil. Antes de comprar, confira a largura útil e o encolhimento do tecido escolhido.</p>' +
        '<p><a href="https://uk.singer.com/products/singer-overcasting-presser-foot">Singer · calcador de chuleio com guia</a> · <a href="https://www.singer.com/products/singer-rolled-hem-presser-foot?variant=47703983980823">Singer · sapatilha de bainha estreita</a></p>' +
        '<p>Para o protótipo sob medida, meça busto, cintura, quadril, cabeça, braço no nível em que a manga termina, comprimento a partir do ombro e distância do decote à ponta da manga.</p>',
    }), { colecaoVideos: 'cafeta-faixa' });
    await writeFile(path.join(pasta, 'registro.json'), JSON.stringify({
      id, demo: true, status: AVISO_DEMO, entradas: exemplo, medidas, consumo,
      folhasA4: primeiraPaginaPecas - 1 + folhas.reduce((n, p) => n + p.paginas.length, 0),
      paginaBriefing: PAGINA_BRIEFING, briefing,
      paginasCroquiMedidas: paginasMedidas.map((_, i) => PAGINA_BRIEFING + 1 + i), primeiraPaginaPecas, etapas: etapas.length,
      conferencias: ['Contornos e margens validados', 'Ombros, laterais e bocas das mangas casam entre frente e costas',
        'Cada peça da faixa coincide com o decote correspondente', 'Prova física pendente'],
    }, null, 2) + '\n');
    return { id, status: AVISO_DEMO, molde, tutorial: 'site/index.html', etapas: etapas.length, medidas };
  });
}
