import { readFileSync } from 'node:fs';
import { caixa } from './geometria.mjs';
import { box, traco, txt } from './pdf.mjs';
import { uniaoDireta } from './v2/construction/uniao-direta.mjs';

const VERDE = '#24666b';
const VINHO = '#983e47';
const SUB = '#43565c';
const PAPEL = '#f1f5f3';
const DIREITO = '#cde5e1';
const AVESSO = '#f3e2c8';
const BORDA = { cor: SUB, largura: .28 };
const COSTURA = { cor: VERDE, largura: .32, traco: [1.7, 1] };
const MARCA = { cor: VINHO, largura: .4 };
const numero = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const arquivoAmostras = readFileSync(new URL('../assets/amostras-de-costura.png', import.meta.url));
const amostras = arquivoAmostras.buffer.slice(arquivoAmostras.byteOffset, arquivoAmostras.byteOffset + arquivoAmostras.byteLength);
const imagensPorPdf = new WeakMap();

function frase(doc, valor, x, y, largura = 180, tamanho = 3.65) {
  doc.fillColor(SUB).font('Helvetica').fontSize(tamanho)
    .text(valor, x, y, { width: largura, lineGap: .7 });
  return doc.y;
}

function fecho(doc, x, y) {
  traco(doc, [[x-3,y+3],[x+4,y-4]], MARCA);
  doc.circle(x+4,y-4,.8).fill(VINHO);
}

function amostra(doc, x, y, w, h, fill, legenda) {
  box(doc, x, y, w, h, fill);
  traco(doc, [[x,y],[x+w,y],[x+w,y+h],[x,y+h]], BORDA, true);
  if (legenda) txt(doc, legenda, x+3, y+2.2, { tamanho: 2.75, cor: SUB, negrito: true });
}

function painel(doc, x, titulo) {
  box(doc, x, 55, 87, 52, PAPEL);
  txt(doc, titulo, x+4, 59, { tamanho: 3.1, cor: VERDE, negrito: true });
}

function foto(doc, n, x, y, w, h) {
  if (!imagensPorPdf.has(doc)) imagensPorPdf.set(doc, doc.openImage(amostras));
  const imagem = imagensPorPdf.get(doc);
  const cw = imagem.width/2;
  const ch = imagem.height/3;
  const escala = Math.max(w/(cw-4), h/(ch-4));
  const esquerda = x + (w-cw*escala)/2 - (n%2)*cw*escala;
  const topo = y + (h-ch*escala)/2 - Math.floor(n/2)*ch*escala;
  doc.save().roundedRect(x,y,w,h,1).clip().image(imagem, esquerda, topo, { width: imagem.width*escala }).restore();
}

function silhueta(doc, peca, x, y, w, h, cor, espelho = false) {
  const { corte } = peca;
  const b = caixa(corte);
  const f = Math.min(w/(b.direita-b.x), h/(b.baixo-b.y));
  const pontos = corte.map(([px,py]) => [x+f*(espelho ? b.direita-px : px-b.x), y+f*(py-b.y)]);
  doc.save().fillColor(cor).strokeColor(SUB).lineWidth(.25).moveTo(...pontos[0]);
  for (const p of pontos.slice(1)) doc.lineTo(...p);
  doc.closePath().fillAndStroke().restore();
}

function pontos(doc) {
  painel(doc, 15, 'Ponto atrás à mão  /  zoom');
  painel(doc, 108, 'Amostra de duas camadas alfinetadas');
  amostra(doc,24,75,68,14,DIREITO);
  for (const [i,x] of [35,48,61,74].entries()) {
    doc.circle(x,82,.7).fill(VERDE);
    txt(doc, String(i+1), x-1, 91, { tamanho: 2.8, cor: VERDE });
  }
  traco(doc, [[35,82],[48,82],[61,82]], MARCA);
  traco(doc, [[61,78],[52,78],[54,76]], BORDA);
  foto(doc,0,112,66,79,37);
}

function corte(doc, modelo) {
  painel(doc, 15, 'Duas frentes espelhadas');
  painel(doc, 108, 'Meio das costas alinhado à dobra');
  const [f,c] = modelo.pecas;
  silhueta(doc,f,38,69,22,32,DIREITO);
  silhueta(doc,f,62,69,22,32,DIREITO,true);
  amostra(doc,133,68,47,34,AVESSO);
  silhueta(doc,c,134,69,22,32,DIREITO);
  traco(doc,[[134,68],[134,102]],COSTURA);
  txt(doc,'Dobra',161,88,{tamanho:3,cor:SUB});
  traco(doc,[[160,90],[135,90]],BORDA);
}

function corpo(doc, modelo) {
  const francesa = modelo.perfilNivel?.usaFrancesa !== false && modelo.politicasReserva.lateral.margemTecnicaMm >= 15;
  painel(doc, 15, 'Ombro  /  alinhamento das duas camadas');
  painel(doc, 108, 'Lateral  /  da axila até a barra');
  amostra(doc,26,77,64,20,francesa ? AVESSO : DIREITO);
  amostra(doc,26,74,64,18,francesa ? DIREITO : AVESSO,francesa ? '1ª passada: direito à vista' : 'Avesso da frente à vista');
  traco(doc,[[28,85],[88,85]],COSTURA);
  for (const x of [34,55,77]) fecho(doc,x,84);
  amostra(doc,124,70,56,32,francesa ? AVESSO : DIREITO);
  amostra(doc,123,69,53,31,francesa ? DIREITO : AVESSO);
  traco(doc,[[169,71],[169,99]],COSTURA);
  for (const y of [76,85,94]) fecho(doc,169,y);
  txt(doc,'Axila',143,72,{tamanho:3,cor:SUB});
  txt(doc,'Barra',143,93,{tamanho:3,cor:SUB});
}

function reveis(doc, modelo) {
  painel(doc, 15, 'As três peças do acabamento interno');
  painel(doc, 108, 'Amostra do revel e do decote');
  const rf = modelo.pecas[3];
  const rc = modelo.pecas[4];
  silhueta(doc,rf,28,68,23,32,DIREITO);
  silhueta(doc,rc,44.5,73,13,13,AVESSO,true);
  silhueta(doc,rc,57.5,73,13,13,AVESSO);
  traco(doc,[[57.5,71],[57.5,85]],COSTURA);
  silhueta(doc,rf,78,68,23,32,DIREITO,true);
  txt(doc,'Frente',23,100,{tamanho:2.65,cor:SUB});
  txt(doc,'Costas inteiras ao centro',44,100,{tamanho:2.65,cor:SUB});
  txt(doc,'Frente',81,100,{tamanho:2.65,cor:SUB});
  txt(doc,'Dobra',52,86,{tamanho:2.45,cor:SUB});
  foto(doc,1,112,66,79,37);
}

function prenderRevel(doc) {
  painel(doc, 15, 'Onde prender primeiro  /  blusa aberta');
  painel(doc, 108, 'Amostra do revel preso  /  avesso à vista');
  const borda = 'M 25 100 L 25 87 Q 25 78 38 77 L 45 73 Q 55 66 65 73 L 72 77 Q 90 78 90 87 L 90 100';
  doc.save().lineWidth(4).strokeColor(DIREITO).path(borda).stroke().restore();
  doc.save().lineWidth(.28).strokeColor(VERDE).dash(1.7,{space:1}).path(borda).stroke().restore();
  for (const [x,y] of [[43,74],[56,70],[68,74],[25,98],[90,98]]) fecho(doc,x,y);
  txt(doc,'Meio das costas',47,80,{tamanho:2.5,cor:SUB});
  txt(doc,'Ombro',31,82,{tamanho:2.5,cor:SUB});
  txt(doc,'Ombro',75,82,{tamanho:2.5,cor:SUB});
  foto(doc,2,112,66,79,37);
}

function curvasRevel(doc) {
  painel(doc, 15, 'Curva do decote  /  cortes retos na margem');
  painel(doc, 108, 'Canto da barra  /  retire pequenos V');
  const rasgo = (x,y,u,v) => traco(doc,[[x,y],[u,v]],MARCA);
  doc.save().lineWidth(.28).strokeColor(SUB).path('M 24 74 Q 58 100 92 74').stroke().restore();
  doc.save().lineWidth(.32).strokeColor(VERDE).dash(1.7,{space:1}).path('M 24 80 Q 58 106 92 80').stroke().restore();
  for (const [x,y] of [[39,82],[49,85],[58,86.7],[67,85],[77,82]]) rasgo(x,y,x,y+4);
  doc.save().lineWidth(.28).strokeColor(SUB).path('M 118 97 Q 152 69 187 97').stroke().restore();
  doc.save().lineWidth(.32).strokeColor(VERDE).dash(1.7,{space:1}).path('M 118 103 Q 152 75 187 103').stroke().restore();
  for (const [x,y] of [[135,86],[151,83.2],[167,86]]) {
    traco(doc,[[x-2,y],[x,y+3.5],[x+2,y]],MARCA);
  }
}

function mangas(doc) {
  painel(doc, 15, 'Identifique as três marcas da cabeça');
  painel(doc, 108, 'Costure com as duas bordas alinhadas');
  doc.save().lineWidth(.34).strokeColor(SUB)
    .path('M 24 96 C 40 95 43 72 58 72 C 73 72 78 95 91 96').stroke().restore();
  for (const [x,y] of [[39,86],[58,73],[75,84],[78,88]]) fecho(doc,x,y);
  txt(doc,'Frente',25,99,{tamanho:2.8,cor:SUB});
  txt(doc,'Ombro',51,99,{tamanho:2.8,cor:SUB});
  txt(doc,'Costas',78,99,{tamanho:2.8,cor:SUB});
  amostra(doc,119,76,65,22,DIREITO);
  amostra(doc,119,72,65,19,AVESSO,'Avesso do corpo visível');
  traco(doc,[[120,85],[183,85]],COSTURA);
  for (const x of [128,146,173]) fecho(doc,x,83);
  txt(doc,'Manga dentro do corpo para prender a cava',116,100,{tamanho:2.7,cor:SUB});
}

function tunel(doc) {
  painel(doc, 15, 'As duas dobras  /  zoom da borda aberta');
  painel(doc, 108, 'Amostra da passagem do elástico');
  amostra(doc,25,72,66,28,AVESSO,'Avesso da manga');
  traco(doc,[[25,81],[91,81]], COSTURA);
  traco(doc,[[25,93],[91,93]], MARCA);
  txt(doc,'2ª dobra · 2,2 cm da borda crua',28,83,{tamanho:2.7,cor:SUB});
  txt(doc,'1ª dobra · 0,5 cm da borda crua',28,94,{tamanho:2.7,cor:SUB});
  foto(doc,4,112,66,79,37);
}

function botoes(doc) {
  painel(doc, 15, 'Marque a casa na vertical sobre o centro');
  painel(doc, 108, 'Amostra de casa costurada e botão');
  amostra(doc,32,70,52,31,DIREITO);
  traco(doc,[[57,71],[57,101]],COSTURA);
  traco(doc,[[57,79],[57,91]],MARCA);
  traco(doc,[[54,85],[60,85]],MARCA);
  txt(doc,'Centro da frente',61,93,{tamanho:2.6,cor:SUB});
  foto(doc,5,112,66,79,37);
}

function instrucao(doc, { cab, rodape, id, total, modelo }, n, titulo, subtitulo, desenho, passos, confira) {
  cab(doc, id, titulo, subtitulo);
  desenho(doc, modelo);
  let y = 114;
  for (const [i, [acao, detalhe]] of passos.entries()) {
    txt(doc, (i+1) + '  ' + acao, 15, y, { tamanho: 4, cor: VERDE, negrito: true });
    y = frase(doc, detalhe, 15, y+6.4)+4.5;
  }
  if (desenho === curvasRevel) {
    const fotoY = Math.max(204, y);
    foto(doc,3,15,fotoY,79,35);
    frase(doc,'Amostra vista do avesso. Depois de virar, a faixa do revel deve assentar por dentro, acompanhando a curva.',103,fotoY+9,90,3.2);
    y = fotoY+38;
  }
  y = Math.max(245, y);
  box(doc, 15, y, 180, 25, PAPEL);
  txt(doc, 'Confira antes de avançar', 20, y+3, { tamanho: 3.4, cor: VERDE, negrito: true });
  const fim = frase(doc, confira, 20, y+9, 170, 3.3);
  if (fim > 282 || y+25 > 282) throw new Error('Instruções maiores que a página: ' + titulo);
  rodape(doc, n, total);
}

export function prepararBlusinha(doc, ctx) {
  const m = ctx.modelo.medidas;
  instrucao(doc, ctx, 2, 'Prepare o tecido e as ferramentas', 'Leve o molde, a viscose e os materiais para a mesa.', pontos, [
    ['Separe os materiais', `Tenha linha da cor do tecido, agulha fina, alfinetes finos, fita métrica, giz removível, tesoura de tecido, ferro e um alfinete de segurança. Separe ${m.botoes} botões pequenos, entretela leve e elástico de 8 a 10 mm de largura. Reserve tecido plano leve para a prova.`],
    ['Prepare a viscose', 'Lave e seque como pretende cuidar da blusa pronta. Passe sem arrastar o ferro. Experimente a temperatura, a marcação e a entretela num retalho antes de trabalhar nas peças.'],
    ['Reconheça as faces do tecido', 'O direito é o lado que ficará por fora. O avesso é o lado de dentro. Nas uniões, encoste os direitos. Iguale as bordas e prenda com alfinetes atravessados. O espaço de 1 cm entre a borda crua e a linha de costura é a margem.'],
    ['Escolha o ponto dos ombros', 'À máquina, use ponto reto de 2 a 2,5 mm e faça alguns pontos de retrocesso nas pontas. Retire cada alfinete antes de a agulha chegar. À mão, faça pontos atrás curtos seguindo a ampliação acima. Arremate pelo avesso.'],
    ['Reconheça os pontos do manual', 'Alinhavo é a costura provisória feita com pontos mais largos de entra e sai. Chuleado é o ponto que abraça a borda cortada. À máquina, você pode usar zigue-zague para acabamento.'],
  ], 'Com a viscose passada e o molde montado conforme a página 13, vá à página 4 para cortar e marcar.');
}

export function costurarBlusinha(doc, ctx) {
  const { modelo: { medidas: m, encaixesMm: e, politicasReserva: p, perfilNivel } } = ctx;
  const francesa = perfilNivel?.usaFrancesa !== false && p.lateral.margemTecnicaMm >= 15;
  instrucao(doc, ctx, 4, 'Corte e transfira as marcas', 'Cada margem já faz parte da linha de corte do molde.', corte, [
    ['Conte oito peças de tecido', 'Separe duas frentes, duas mangas e dois revéis da frente. Cada par é espelhado. Complete com costas inteiras e revel das costas inteiro. Se cortar numa camada, vire o molde do par para o outro lado. Espelhe no papel as peças marcadas na dobra para obter a peça inteira.'],
    ['Posicione pelo fio', 'Deixe as setas paralelas à borda comprida do tecido. Meça de cada ponta da seta até a mesma borda e iguale as distâncias. Com estampa de sentido visível, aponte todos os topos para o mesmo lado. Prenda com pesos ou alfinetes na margem e corte pela linha contínua.'],
    ['Copie as marcas pelo avesso', 'Passe os piques de frente, costas e ombro para o tecido com giz ou ponto de linha. Copie o centro das duas frentes, os centros dos botões, a dobra do punho e o traço curto na barra da frente que indica onde o revel termina. Marque esse traço também nos dois revéis da frente.'],
    ['Identifique as peças', 'Prenda um retalho escrito frente ou costas perto de cada pique da manga. Nas peças espelhadas, marque direita e esquerda pensando na pessoa que veste. Nas costas e no revel das costas, marque o meio no decote.'],
  ], 'Monte o papel pela página 13. Use a legenda ampliada da página 14 para conferir os traços e contar os pares antes de cortar.');

  instrucao(doc, ctx, 5, 'Monte o corpo e faça a prova', 'Costure os ombros primeiro, depois as laterais.', corpo, [
    ['Prenda e costure cada ombro', `Case o ponto do decote e a ponta do ombro junto à cava. ${uniaoDireta(p.ombro, francesa)}`],
    ['Costure da axila à barra', `Case a axila, os piques da cintura e a barra. ${francesa ? 'Se precisar conferir a largura, prenda na linha final e prove esse trecho antes de aparar. ' : ''}${uniaoDireta(p.lateral, francesa)}`],
    ['Vista com as frentes sobrepostas', `Junte as duas marcas do centro da frente com alfinetes de segurança para simular os botões. Confira o espaço no busto com os braços à frente e confira a barra sentada. A largura prevista da barra é de ${numero(m.larguraBarraCm)} cm de lado a lado.`],
    ['Assente as costuras depois de provar', francesa ? 'Passe as costuras e verifique se todos os fios ficaram dentro da segunda passada.' : 'Se precisar ajustar, abra só onde repuxou. Depois de conferir, abra as margens com o ferro e chuleie cada borda.'],
  ], 'No tecido de ensaio, siga as duas etapas da página 16. Prove primeiro o corpo e depois confira como a manga se move antes dos acabamentos.');

  instrucao(doc, ctx, 6, 'O que é o revel?', 'É o acabamento que vai por dentro do decote e das bordas dos botões.', reveis, [
    ['Reconheça as três partes', 'Os dois revéis da frente são compridos e curvos na ponta. O revel das costas é curto. Espalhe as três peças na mesa com o direito para cima, na mesma posição em que a blusa seria vestida.'],
    ['Reforce a frente que leva os botões', 'Aplique entretela leve no avesso dos revéis da frente, pelo menos na região dos botões e das casas. Siga a temperatura, o tempo e a pressão da embalagem. Deixe esfriar sobre a mesa.'],
    ['Una pelos ombros', 'Pegue o ombro curto de um revel da frente e o ombro correspondente do revel das costas. Encoste direito com direito e iguale as pontas. Prenda com dois alfinetes, costure a 1 cm e repita do outro lado. Abra as duas margens com o ferro.'],
    ['Acabe a borda interna', 'A borda externa tem a mesma forma do decote e continua pelas duas frentes. Deixe essa borda livre para unir à blusa. Chuleie ou faça zigue-zague na outra borda, que ficará solta por dentro depois de virar.'],
  ], 'Abra o conjunto sobre a mesa. Você deve ver um arco curto nas costas ligado a duas tiras compridas.');

  instrucao(doc, ctx, 7, 'Prenda o revel na blusa', 'As faces estampadas ficam em contato. Na mesa, você vê o avesso do revel.', prenderRevel, [
    ['Comece por três pontos', 'Abra a blusa com o direito para cima. Abaixe o revel por cima com o direito para baixo. Prenda primeiro o meio do decote das costas. Depois junte as duas costuras de ombro do revel com as duas costuras de ombro da blusa.'],
    ['Prenda as frentes e os cantos', 'Iguale as bordas do decote. Desça pelas linhas da abertura da frente. Na barra, case o traço curto do fim do revel com o traço da frente. Prenda as extremidades antes de distribuir os alfinetes pelo trajeto.'],
    ['Confira as camadas', 'Espalhe o conjunto na mesa e confira se a camada de baixo acompanha a curva. Se escapar dos alfinetes, alinhave só o trecho que sai do lugar.'],
    ['Faça a costura contínua', 'Comece no traço do fim do revel de uma frente. Siga pela curva da barra e suba pela abertura. Contorne o decote, desça pela outra frente e pare no traço da outra barra. Arremate nos dois extremos. Se usar máquina, reduza a velocidade nas curvas.'],
  ], 'Olhe os dois lados da costura. A mesma linha deve prender as duas camadas em todo o percurso.');

  instrucao(doc, ctx, 8, 'Vire o revel e faça a barra', 'O acabamento vira para o avesso e deixa a borda limpa.', curvasRevel, [
    ['Alivie somente a margem', 'No decote, dê cortes retos pequenos da borda até perto da costura. No canto arredondado da barra, retire pequenos V da margem para eliminar o excesso. Pare cerca de 2 mm antes da linha costurada.'],
    ['Assente a costura', 'Vire as margens para o lado do revel e pressione com o ferro. Onde houver acesso, costure rente à junção pelo lado do revel, pegando as margens por baixo. Esse pesponto ajuda a borda a ficar voltada para dentro.'],
    ['Vire e prenda nos ombros', 'Vire o revel inteiro para o avesso da blusa. Ajeite a curva com os dedos e passe. Prenda com alguns pontinhos à mão nas margens dos ombros. Pegue só as margens por dentro.'],
    ['Termine o trecho reto da barra', 'Entre os dois traços de fim do revel, dobre 0,5 cm para o avesso. Dobre mais 0,5 cm e passe. Nas pontas, acomode a barra dobrada junto ao revel e prenda com dois pontinhos à mão. Costure junto à dobra interna com ponto reto ou pequenos pontos à mão.'],
  ], 'Pelo direito, o decote e as curvas de baixo devem ficar lisos. As duas pontas da frente devem acabar na mesma altura.');

  instrucao(doc, ctx, 9, 'Encaixe as mangas nas cavas', 'Cava é a abertura no corpo. Cabeça é a curva superior da manga.', mangas, [
    ['Feche a manga em tubo', `Case a axila e as pontas do punho. ${uniaoDireta(p.lateral, francesa)}`],
    ['Coloque uma manga dentro do corpo', 'Deixe a blusa do avesso e a manga do direito. Introduza a manga na cava. A ponta do punho fica dentro da blusa e as bordas da cabeça ficam junto à abertura. Assim os direitos se tocam.'],
    ['Prenda na ordem das marcas', 'Junte a costura da manga à costura lateral da blusa na axila. Prenda o pique do topo na costura do ombro. Case o pique simples com a frente e o duplo com as costas. Complete os espaços entre esses pontos.'],
    ['Acomode a pequena sobra no alto', `A cabeça tem ${numero(e.embebimentoTotal)} mm a mais que a cava. Entre os piques superiores, distribua essa diferença com alfinetes pequenos ou um alinhavo de pontos curtos levemente puxado. Alise com os dedos até a curva ficar uniforme.`],
    ['Prove, costure e acabe a cava', 'Alfinete e costure a volta sobre a linha do molde. Prove com os braços dobrados e levantados. Depois, chuleie as duas margens juntas e volte a blusa ao direito.'],
  ], 'Confira o movimento antes da costura definitiva. Repita na outra manga. Com as duas pregadas e os punhos abertos, siga para a página 10.');

  instrucao(doc, ctx, 10, 'Faça o túnel do elástico', 'A dobra de 0,5 cm mais a de 1,7 cm usa os 2,2 cm do molde.', tunel, [
    ['Dobre e passe', 'Marque 0,5 cm a partir da borda crua e dobre para o avesso. Depois dobre mais 1,7 cm, até a linha marcada no molde. Passe as duas dobras e prenda em volta da manga.'],
    ['Costure junto à dobra de dentro', 'Costure a cerca de 1 mm da borda dobrada interna. Deixe uma abertura de 2 a 3 cm perto da costura sob o braço. Arremate os dois lados da abertura.'],
    ['Experimente o elástico', `Use ${numero(m.elasticosCorteCm)} cm como comprimento inicial por manga, com ${numero(m.sobreposicaoElasticoCm)} cm para sobrepor as pontas. Forme um anel provisório. Confira a pressão no punho e se o anel estica o suficiente para passar pela mão. Ajuste antes de fechar.`],
    ['Passe e feche', 'Prenda um alfinete de segurança em uma ponta do elástico e atravesse o túnel. Segure a outra ponta do lado de fora. Confira se o elástico está plano. Sobreponha as pontas e costure vários pontos firmes. Feche a abertura e espalhe o franzido.'],
  ], 'Estique e solte os punhos. Confira se o elástico corre livre e se as duas mangas franzem de forma parecida. Com os punhos prontos, vá à página 11.');

  instrucao(doc, ctx, 11, 'Faça as casas e pregue os botões', 'Comece com as duas mangas costuradas e os punhos prontos.', botoes, [
    ['Use o centro marcado no papel', `A sobreposição das bordas prontas mede ${numero(m.transpasseFrenteCm)} cm. Na blusa vestida, alinhe as duas linhas de centro. Há ${m.botoes} marcas com cerca de ${numero(m.intervaloBotoesCm)} cm entre elas. Confira se a frente fica lisa na altura do busto.`],
    ['Faça uma casa de teste', 'Marque uma casa vertical centrada no traço do meio. Use o diâmetro mais a espessura do botão como ponto de partida para o comprimento. À máquina, teste o ponto de casear no retalho com entretela. Ajuste até o botão passar com leve resistência.'],
    ['Acabe e abra as casas', 'À máquina, costure primeiro a casa e ponha um alfinete na ponta antes de usar o abridor. À mão, reforce o contorno com ponto atrás e abra no meio. Para casear, atravesse o tecido junto à fenda e passe a agulha pela laçada antes de apertar. O nó fica na beira da fenda. Reforce as pontas com pontos atravessados.'],
    ['Marque e costure os botões', 'Sobreponha as frentes pelos centros, prenda com alfinetes e marque pelo meio de cada casa na frente de baixo. Costure os botões nos pontos marcados. Com botão chato, deixe um pequeno espaço para a frente de cima passar por baixo do botão e arremate pelo avesso.'],
  ], 'Abotoe e vista. Confira se o tecido entre os botões fica plano, se o revel fica para dentro e se a barra continua confortável sentada.');
}

function cruz(doc, x, y) {
  traco(doc, [[x-2.5,y],[x+2.5,y]], MARCA);
  traco(doc, [[x,y-2.5],[x,y+2.5]], MARCA);
}

function emendaDePapel(doc, sobreposicao) {
  painel(doc,15,'Antes de unir  /  F1.1 e F1.2');
  painel(doc,108,'Depois de unir  /  o traço continua');
  amostra(doc,22,70,31,26,'#ffffff','F1.1');
  amostra(doc,61,70,34,26,'#ffffff');
  box(doc,61,70,5,26,AVESSO);
  traco(doc,[[66,70],[66,96]], COSTURA);
  txt(doc,'F1.2',69,72.2,{ tamanho: 2.75, cor: SUB, negrito: true });
  for (const y of [80,90]) {
    cruz(doc,48,y);
    cruz(doc,71,y);
  }
  txt(doc,'Apare aqui',62,98,{ tamanho: 2.55, cor: SUB });
  amostra(doc,118,70,67,26,'#ffffff');
  box(doc,145,70,12,26,DIREITO);
  traco(doc,[[145,70],[145,96]],COSTURA);
  traco(doc,[[157,70],[157,96]],COSTURA);
  for (const y of [79,89]) cruz(doc,151,y);
  traco(doc,[[120,93],[145,85],[157,81],[183,73]],BORDA);
  txt(doc,numero(sobreposicao)+' mm de união',139,98,{ tamanho: 2.65, cor: SUB });
}

function marcasNoPapel(doc, modelo) {
  painel(doc,15,'Zoom dos traços no papel');
  painel(doc,108,'Pares espelhados na mesa');
  const linhas = [
    [72, BORDA, 'Contorno de corte'],
    [79, COSTURA, 'Linha de costura'],
    [86, { ...COSTURA, traco: [.6,1.2] }, 'Guia de cintura'],
    [93, MARCA, 'Pique curto'],
    [100, BORDA, 'Seta do fio'],
  ];
  for (const [y, estilo, legenda] of linhas) {
    if (legenda === 'Pique curto') traco(doc,[[31,y-2],[31,y+2]], estilo);
    else traco(doc,[[22,y],[41,y]], estilo);
    if (legenda === 'Seta do fio') traco(doc, [[38,y-2],[41,y],[38,y+2]], estilo);
    txt(doc,legenda,46,y-1.5,{ tamanho: 2.8, cor: SUB });
  }
  const f = modelo.pecas[0];
  silhueta(doc,f,127,69,22,30,DIREITO,true);
  silhueta(doc,f,164,69,22,30,DIREITO);
  txt(doc,'Frente A',123,100,{ tamanho: 2.8, cor: SUB });
  txt(doc,'Frente B',161,100,{ tamanho: 2.8, cor: SUB });
}

function cabecaComPiques(doc, modelo) {
  painel(doc,15,'Cabeça da manga  /  marcas do próprio molde');
  painel(doc,108,'Manga pronta para entrar pela cava');
  const m = modelo.pecas[2];
  const cap = m.linha.filter(([,y]) => y <= m.linha[0][1]+1e-6);
  const b = caixa(cap);
  const s = Math.min(68/(b.direita-b.x), 20/(b.baixo-b.y));
  const t = ([x,y]) => [58+s*(x-(b.x+b.direita)/2),75+s*(y-b.y)];
  traco(doc,cap.map(t),BORDA);
  for (const marca of m.marcas.filter(v => v.id)) {
    const [a, z] = marca.pontos.map(t);
    traco(doc,[[a[0]-(z[0]-a[0]),a[1]-(z[1]-a[1])],z],MARCA);
  }
  txt(doc,'Topo',53,69,{ tamanho: 2.75, cor: SUB });
  txt(doc,'Frente · 1 pique',22,101,{ tamanho: 2.65, cor: SUB });
  txt(doc,'Costas · 2 piques',69,101,{ tamanho: 2.65, cor: SUB });
  doc.save().strokeColor(SUB).fillColor(AVESSO).lineWidth(.28)
    .path('M 119 71 L 130 68 Q 139 73 148 68 L 159 71 Q 154 81 161 90 L 164 103 L 114 103 L 117 90 Q 124 81 119 71 Z')
    .fillAndStroke().restore();
  doc.save().strokeColor(SUB).fillColor(DIREITO).lineWidth(.28)
    .path('M 171 77 Q 181 75 191 79 L 191 89 Q 181 91 171 88 Z').fillAndStroke().restore();
  traco(doc,[[180,83],[158,83],[162,80]],MARCA);
  traco(doc,[[158,83],[162,86]],MARCA);
  txt(doc,'Cava',148,89,{ tamanho: 2.55, cor: SUB });
  txt(doc,'Corpo do avesso',117,98,{ tamanho: 2.65, cor: SUB });
  txt(doc,'Manga do direito',166,95,{ tamanho: 2.55, cor: SUB });
}

function provaEmDuasEtapas(doc, modelo) {
  painel(doc,15,'Primeiro  /  prove o corpo');
  painel(doc,108,'Depois  /  prove com a manga');
  const [f,,m] = modelo.pecas;
  const b = caixa(f.corte);
  const s = Math.min(27/(b.direita-b.x), 32/(b.baixo-b.y));
  const largura = (b.direita-b.x)*s;
  const transpasse = modelo.medidas.transpasseFrenteCm*5*s;
  silhueta(doc,f,58-largura+transpasse,69,27,32,DIREITO,true);
  silhueta(doc,f,58-transpasse,69,27,32,DIREITO);
  for (const y of [83,89,95]) fecho(doc,58,y);
  silhueta(doc,m,117,67,32,37,DIREITO);
  txt(doc,'Dobre o braço',151,78,{ tamanho: 2.8, cor: SUB });
  txt(doc,'Alcance à frente',150,88,{ tamanho: 2.8, cor: SUB });
  txt(doc,'Confira o punho',151,98,{ tamanho: 2.8, cor: SUB });
}

export function detalharBlusinha(doc, ctx) {
  const { modelo, formato } = ctx;
  const { medidas: m, auditoria } = modelo;
  const faixa = numero(formato.sobreposicao);
  instrucao(doc, ctx, 13, 'Monte as folhas A4', 'Use a página 1 para calibrar a impressão e conferir a ordem das folhas.',
    d => emendaDePapel(d, formato.sobreposicao), [
      ['Imprima a calibração', 'Escolha papel A4 e tamanho real ou 100%. Meça a largura e a altura do quadrado pelo centro do traço. Se um eixo sair diferente de 5 cm, revise a escala da impressora e imprima a página 1 de novo.'],
      ['Separe por letra e posição', 'F é frente, C é costas, M é manga e R é revel. O primeiro número indica a linha no mapa e o segundo, a coluna. F1.2 vai à direita de F1.1. F2.1 vai abaixo de F1.1.'],
      ['Apare só a borda que vai por cima', 'Na folha da direita, corte o papel na linha pontilhada da esquerda. Na folha de baixo, apare o topo pela linha pontilhada. Preserve a faixa impressa que começa depois desse corte e a borda da folha que vai ficar por baixo.'],
      ['Sobreponha e cole', `Ponha a folha aparada por cima da vizinha. A faixa compartilhada mede ${faixa} mm. Alinhe as duas cruzes e veja se o contorno, a costura e o fio continuam na junção. Fixe um pedaço de fita em cada extremidade, confira de novo e termine de colar.`],
    ], 'Monte cada peça inteira antes de recortar pelo contorno externo. As cruzes servem para alinhar papel.');

  instrucao(doc, ctx, 14, 'Reconheça cada marca', 'Use papel já montado, lápis e fita métrica para marcar o tecido com calma.',
    marcasNoPapel, [
      ['Separe corte, costura e dobra', `Corte na linha contínua externa. A tracejada interna indica a costura, em geral a ${numero(m.margemCm)} cm da borda. A marca de dobra no meio das costas e no revel curto encosta na dobra do tecido ou serve de eixo para espelhar no papel.`],
      ['Faça os pares numa camada', 'Ponha o papel com as letras para cima e corte a primeira frente. Vire o papel como uma página, com as letras voltadas para o tecido. Refaça o alinhamento do fio e corte a segunda frente com o topo apontando na mesma direção. Repita para mangas e revéis compridos.'],
      ['Transfira pelo avesso', 'Marque os piques com giz ou um pontinho de linha no começo do traço curto. Nos botões, marque o encontro dos traços. O centro da frente é a linha que será alinhada ao abotoar. Na barra, o traço curto indica onde termina a costura do revel.'],
      ['Confirme as peças na mesa', 'Abra as costas e o revel curto como peças inteiras. Disponha as duas frentes com os direitos para cima. Os centros devem apontar um para o outro. Faça a mesma conferência com os revéis compridos e olhe a posição do pique simples em cada manga.'],
    ], 'Conte duas frentes, duas mangas, dois revéis da frente, costas inteiras e revel das costas inteiro. Separe os pares com seus rótulos.');

  const marcas = auditoria.piques.map(p => numero(p.corpoMm/10));
  instrucao(doc, ctx, 15, 'Alfinete a manga em ordem', 'Ampliação da cabeça da manga e roteiro para prender a curva sem torcer.',
    cabecaComPiques, [
      ['Identifique os lados antes de fechar o tubo', 'Marque o pique simples com F e o par de piques com C. Dobre direito com direito e case a ponta da axila e a boca. Depois de costurar o tubo, vire a manga para o direito.'],
      ['Prenda quatro pontos de referência', 'Com a blusa do avesso, passe o punho para dentro da cava e encoste os direitos. Ponha um alfinete na axila unindo a costura lateral à costura do tubo e outro no topo, junto à costura do ombro. Case o pique simples na frente e o duplo nas costas.'],
      ['Confira a distância pela curva costurada', `A partir da axila, o pique simples está a ${marcas[0]} cm. Os dois traços das costas estão a ${marcas[1]} e ${marcas[2]} cm. O plugin mede essas posições na cava e na cabeça da manga. Use a linha de costura como caminho para a fita.`],
      ['Prenda os intervalos e alinhave', `Divida ao meio os trechos entre as marcas. Espalhe cerca de ${numero(modelo.encaixesMm.embebimentoTotal/2)} mm de sobra de cada lado do topo, acima dos piques. Alfinete toda a volta e confira pelo direito se a cabeça ficou lisa. Siga a página 9 para a costura definitiva.`],
    ], 'O pique simples fica voltado para a frente da blusa. Com o braço abaixado, a costura do tubo deve cair pelo lado de dentro do braço.');

  instrucao(doc, ctx, 16, 'Faça a prova em duas etapas', 'Use tecido plano de caimento parecido e preserve a sobra das costuras simples até vestir.',
    provaEmDuasEtapas, [
      ['Prove o corpo seminacabado', 'Vista com ombros e laterais costurados e junte os centros da frente com alfinetes de segurança. Dobre a barra até a altura final. Veja o decote, o ombro e a folga do busto em pé e sentada. Passe à manga depois de confirmar o corpo.'],
      ['Confira a manga montada', 'Prenda como na página 15. Dobre o cotovelo, leve os braços à frente e levante-os. Confira a posição do punho com um anel provisório de elástico. Confira também se ele passa pela mão.'],
      ['Isole a causa antes de mexer no molde', 'Se a manga enrugar na cabeça, solte só o trecho acima dos piques e distribua a sobra de novo. Se sentir aperto no braço, experimente abrir um trecho curto da costura sob a manga e meça a folga que resolveu. Se a frente abrir entre os botões, reconfira o alinhamento dos centros e a folga no busto.'],
      ['Registre e repita o teste', 'Anote a versão, o local, a posição do braço e quantos centímetros precisa mudar. Ajuste no papel e faça outra prova onde houve mudança. Se mexer no decote, ajuste também o revel. Ao mexer na cava, compare de novo a linha da cabeça da manga.'],
    ], 'Depois de confirmar a prova, passe à viscose definitiva e aos acabamentos do revel, elástico e casas.');
}
