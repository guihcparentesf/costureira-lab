const cm = valor => valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
export const SEGUNDOS_POR_PASSO = 4;
export const QUADROS_POR_SEGUNDO = 12;

const etapa = (titulo, acao, confira) => ({ titulo, acao, confira });

export function roteiroBlusinha3d(modelo) {
  const { medidas, auditoria } = modelo;
  const [frente, costasA, costasB] = auditoria.piques.map(p => cm(p.mangaMm/10));
  const margem = cm(medidas.margemCm);
  const aulas = [
    {
      id: 'corte', titulo: 'Corte e marque as peças', paginas: [4,13,14], destaque: 1,
      etapas: [
        etapa('Reconheça as oito peças', 'Use duas frentes, duas mangas e dois revéis da frente, com um de cada lado em cada par. Complete com as costas e o revel das costas inteiros. A tesoura nas folhas A4 indica a linha de corte.', 'Você tem oito peças de tecido. Os dois pares longos e o par de mangas se espelham.'),
        etapa('Ache a linha de corte e o fio', `Ponha o papel sobre o tecido em uma camada. Faça a seta do fio ficar paralela à borda comprida. Prenda com pesos ou alfinetes na margem. Corte pela borda contínua. Vire o papel para cortar a segunda peça de cada par. Onde se costura, a linha fica ${margem} cm para dentro.`, 'As duas peças de cada par ficam espelhadas. Se a estampa tiver um sentido, mantenha os topos voltados para a mesma ponta do tecido.'),
        etapa('Transfira as marcas para o avesso', 'Use giz removível ou um ponto solto de linha. Passe os piques da manga e da cava, o meio das costas, os centros dos botões e os traços de fim dos revéis. Passe também a linha da dobra do punho.', 'Você encontra um pique na frente, dois nas costas e um no topo de cada manga.'),
      ],
    },
    {
      id: 'corpo', titulo: 'Una ombros e laterais', paginas: [5,16], destaque: 1,
      etapas: [
        etapa('Empilhe a frente sobre as costas', 'Estenda as costas com a estampa para cima. Baixe uma frente com a estampa para baixo. Iguale a borda do ombro, do decote até a cava. Prenda as duas pontas antes de pôr o alfinete do meio.', 'Você vê o avesso da frente por cima. As estampas do corpo se tocam.'),
        etapa('Costure os dois ombros', `Marque ${margem} cm a partir da borda crua. Faça a costura do decote à cava, pegando as duas camadas. Retire cada alfinete antes de chegar nele. À mão, use o ponto atrás mostrado na aba de ajuda. Faça dois pontos firmes para arrematar. Repita no outro ombro.`, 'Os dois ombros ficaram unidos. O decote e as cavas continuam abertos.'),
        etapa('Una as laterais da axila à barra', `Com as estampas juntas, prenda primeiro a axila, depois a cintura e a barra. Ponha mais alfinetes entre esses pontos. Costure da axila à barra a ${margem} cm da borda. Repita do outro lado. Abra as margens com o ferro e chuleie as bordas cruas.`, 'A lateral une só uma frente às costas. O outro lado da blusa está fora do caminho da agulha.'),
      ],
    },
    {
      id: 'revel', titulo: 'Instale o revel', paginas: [6,7,8], destaque: 1,
      resumo: 'Veja as peças, as duas faces do tecido e o caminho da costura.',
      etapas: [
        etapa('Reconheça e una os três revéis', `O revel é a faixa que vai esconder as bordas do decote e da abertura dos botões. Passe entretela leve no avesso dos dois revéis compridos. Una cada um ao revel curto das costas, com as estampas se tocando. Costure os ombros a ${margem} cm. Abra as margens e chuleie a borda que vai ficar solta por dentro.`,
          'O revel montado forma um caminho contínuo do fim de uma frente ao fim da outra.'),
        etapa('Encoste direito com direito', 'Deixe o lado estampado da blusa para cima. Abaixe o revel com a estampa para baixo. Observe pelo lado: as faces estampadas se tocam e o avesso do revel fica à vista.',
          'As bordas da blusa e do revel coincidem. A faixa do revel repousa sobre a peça.'),
        etapa('Prenda do meio para as pontas', 'Prenda o meio do decote das costas. Case as duas costuras dos ombros. Por fim, case as marcas de término do revel na barra. Depois complete os espaços entre os alfinetes.',
          'Os ombros e as marcas da barra coincidem nas duas camadas.'),
        etapa('Siga a linha de costura', `No mapa, siga 1, 2 e 3. Na blusa, faça uma costura contínua: comece na marca da barra, suba pela abertura, contorne o decote e desça até a outra marca. Costure a ${cm(medidas.margemCm)} cm da borda e arremate.`,
          'Vire o conjunto na mesa e veja se a costura pegou as duas camadas em todo o percurso.'),
        etapa('Picote perto da costura', 'No decote, faça cortes retos só na margem. No canto convexo da barra, retire pequenos V. Na ampliação, as marcas vermelhas terminam a cerca de 2 mm da linha verde.',
          'A linha costurada está inteira. O tecido abre e assenta quando você faz a curva.'),
        etapa('Abra e assente o revel', 'Abra a faixa como a capa de um livro. Deite as duas margens para o lado do revel. Onde houver espaço, dê uma costura bem perto da junção pelo lado do revel, pegando as margens por baixo. Na ampliação, compare as duas faces antes de virar.',
          'A costura curta de assentamento pega o revel e as margens, deixando o corpo da blusa livre.'),
        etapa('Vire a faixa para dentro', 'Segure a costura com uma mão. Leve o revel para o lado de dentro com a outra. Role a junção entre os dedos até a costura ficar na beiradinha. Passe e prenda o revel com dois ou três pontinhos nas margens dos ombros.',
          'Pelo lado de fora, você vê a estampa da blusa. A faixa fica toda do lado de dentro.'),
      ],
    },
    {
      id: 'manga', titulo: 'Encaixe a manga', paginas: [9,15], destaque: 0,
      resumo: 'Olhe a orientação da manga e a ordem dos quatro pontos de alfinetagem.',
      etapas: [
        etapa('Veja onde a manga se une à blusa', 'No manequim, a linha verde dá uma volta inteira no lugar onde a manga se junta ao corpo. A parte de cima chega ao ombro e a de baixo chega à axila. Essa abertura no corpo da blusa é a cava.', 'Localize no seu molde o topo da manga e a ponta da cava que fica debaixo do braço.'),
        etapa('Localize os piques', 'Com a manga aberta, ache o topo, o pique simples da frente e os dois piques das costas. Identifique frente e costas em ambas as mangas antes de fechar o tubo.',
          'As mangas estão espelhadas. O pique simples de cada uma vai para a frente da blusa.'),
        etapa('Dobre a manga e feche o tubo', `Dobre a manga com as estampas juntas. Case primeiro as duas pontas da axila e as duas pontas do punho. Prenda as bordas compridas entre elas e costure a ${margem} cm. Abra as margens e chuleie. Vire a manga com a estampa para fora.`,
          'O tubo tem uma costura comprida por dentro. A abertura da cava e a do punho ficaram livres.'),
        etapa('Introduza pelo punho', 'Com o corpo do avesso e a manga do direito, passe primeiro o punho pela cava. As faces estampadas ficam juntas e as bordas curvas se encontram.',
          'A costura debaixo da manga encontra a costura lateral do corpo na axila.'),
        etapa('Alfinete na ordem', `Case axila e topo do ombro. Depois case o pique simples a ${frente} cm da axila e o duplo a ${costasA} e ${costasB} cm. As medidas são sobre as linhas de costura. A vista plana mostra as mesmas marcas na cava e na manga.`,
          'Antes de completar os intervalos, confira o topo e os piques de frente e costas.'),
        etapa('Prenda a manga e confira a curva', `Distribua ${cm(modelo.encaixesMm.embebimentoTotal/2)} mm de sobra de cada lado do topo, acima dos piques. Alfinete e examine pelo direito. Se a curva deslizar, alinhave apenas ali. Costure e depois mova o braço na prova.`,
          'A cabeça está lisa e o tubo da manga acompanha o braço sem torcer.'),
        etapa('Costure em volta da cava', `Comece junto à axila. Costure a ${margem} cm da borda, passando pela frente, pelo topo e pelas costas até voltar à axila. Afaste o resto do corpo da agulha. Arremate, chuleie as duas margens juntas após conferir e vire pelo direito.`,
          'A costura fecha uma volta completa e prende só as duas bordas da cava. Repita com a manga espelhada.'),
        etapa('Confira as duas mangas já pregadas', 'Repita a montagem do outro lado e vire a blusa pelo direito. Veja no manequim como as duas mangas saem das cavas. Nesta etapa os punhos ainda estão abertos. A próxima aula fecha os punhos com elástico.', 'As duas mangas estão costuradas ao corpo e os punhos continuam abertos.'),
      ],
    },
    {
      id: 'elastico', titulo: 'Faça o túnel do elástico', paginas: [10], destaque: 2,
      resumo: 'Veja as duas dobras, a abertura e a passagem do alfinete.',
      etapas: [
        etapa('Marque as duas dobras', 'Pelo avesso, marque a primeira dobra a 0,5 cm da borda crua. A segunda dobra fica a 2,2 cm da borda crua, ou 1,7 cm depois da primeira.',
          'As duas marcas estão paralelas à borda. O tecido está plano.'),
        etapa('Deixe a abertura do túnel', 'Dobre 0,5 cm e depois 1,7 cm para o avesso. Passe. Costure perto da dobra interna e deixe 2 a 3 cm de abertura perto da costura sob o braço.',
          'O alfinete de segurança fechado passa pela abertura. O túnel tem espaço para o elástico.'),
        etapa('Conduza o elástico', 'Prenda um alfinete de segurança fechado a uma ponta. Segure a outra ponta fora do túnel. Empurre o alfinete por dentro e faça o tecido deslizar sobre o elástico.',
          'As duas pontas estão acessíveis e o elástico está plano, sem torção.'),
        etapa('Prove e feche o anel', `Experimente ${cm(medidas.elasticosCorteCm)} cm por manga como ponto de partida. Sobreponha ${cm(medidas.sobreposicaoElasticoCm)} cm, ajuste no braço e teste passar pela mão. Costure as pontas e feche a abertura.`,
          'O elástico passa pela mão e fica confortável no braço.'),
        etapa('Feche a abertura e espalhe o franzido', 'Empurre a emenda do elástico para dentro. Abaixe a borda que ficou aberta. Continue a costura do túnel de uma ponta à outra do vão, pegando só tecido. Estique e solte o punho para repartir o franzido.',
          'A emenda sumiu dentro do túnel e o elástico continua correndo livre.'),
        etapa('Veja os punhos no braço', 'Compare a boca larga da manga com o punho franzido no manequim. Dobre o braço e confira se o elástico fica no ponto que você marcou. Repita do outro lado. Com as duas mangas e os punhos prontos, siga para as casas e os botões.', 'Os dois punhos ficam no ponto escolhido e franzem de forma parecida.'),
      ],
    },
    {
      id: 'barra', titulo: 'Faça a barra', paginas: [8], destaque: 1,
      etapas: [
        etapa('Ache as duas marcas de fim do revel', 'Abra a blusa com o avesso para cima. Localize o traço onde parou a costura do revel em cada canto. A barra dobrada começa em um traço, passa pelas costas e termina no outro.', 'As curvas da frente já viraram junto com o revel. A borda crua entre os dois traços está livre.'),
        etapa('Dobre duas vezes e costure', 'Dobre 0,5 cm para dentro e passe. Dobre mais 0,5 cm e prenda. Costure bem perto da dobra interna. Em cada ponta, acomode a dobra junto ao revel e prenda com dois pontinhos pelo avesso.', 'A borda crua está escondida e os dois cantos da frente ficaram na mesma altura.'),
      ],
    },
    {
      id: 'botoes', titulo: 'Faça as casas e pregue os botões', paginas: [11], destaque: 1,
      etapas: [
        etapa('Alinhe os centros e marque as casas', `Com as duas mangas costuradas e os dois punhos prontos, estenda a blusa. Alinhe as linhas de centro das duas frentes. A borda de cima avança sobre a outra ${cm(medidas.transpasseFrenteCm)} cm. Marque as ${medidas.botoes} casas verticais centradas nos traços da frente de cima. Use o diâmetro mais a espessura do seu botão para começar.`, 'O centro de cada casa coincide com a marca do papel, e as duas frentes ficam niveladas.'),
        etapa('Reforce e abra uma casa', 'Faça o contorno da casa antes de abrir. Ponha um alfinete atravessado na extremidade e abra pelo meio do contorno até perto dele. À mão, envolva a borda da fenda com pontos de casear. Passe o botão pela primeira casa para conferir o tamanho.', 'A fenda termina dentro do contorno reforçado. O botão passa com leve resistência.'),
        etapa('Marque por dentro da casa e pregue', 'Sobreponha as frentes pelos centros. Marque a frente de baixo pelo centro de cada casa. Afaste a frente de cima. Passe a agulha pelo tecido e pelos furos do botão várias vezes, deixando espaço para a frente de cima se acomodar. Arremate no avesso.', 'Ao fechar, cada botão entra na própria casa sem repuxar a abertura.'),
        etapa('Confira a blusa pronta', 'Abotoe a blusa e estenda na mesa. Compare o comprimento das duas mangas, as curvas da frente e o franzido dos punhos. Vire para conferir o revel e recolha as pontas de linha que ficaram no avesso.', 'A frente fica lisa, o revel fica escondido e as duas mangas terminam na mesma altura.'),
      ],
    },
    {
      id: 'ponto-atras', titulo: 'Ajuda para costurar à mão', paginas: [2], destaque: 1,
      apoio: true,
      etapas: [
        etapa('Prepare quatro marcas', 'Trace uma linha num retalho duplo e faça quatro marcas numeradas, a 2 ou 3 mm uma da outra. Comece pelo avesso e traga a linha até o lado de cima pelo furo 2.',
          'O nó ficou por baixo e o fio sai no furo 2.'),
        etapa('Volte ao 1 e saia no 3', 'Introduza a agulha no furo 1. Passe por baixo do tecido e volte ao direito pelo furo 3.',
          'Do lado de cima, o primeiro ponto liga 1 a 2. O fio agora sai no 3.'),
        etapa('Volte ao 2 e saia no 4', 'Introduza a agulha no furo 2, onde termina o ponto anterior. Saia no furo 4. Repita o mesmo movimento nos próximos furos.',
          'Os pontos do lado de cima se encostam. O tecido fica liso quando você puxa o fio.'),
        etapa('Compare os dois lados', 'Olhe os pontos curtos e contínuos no direito e os retornos mais longos no avesso. Para terminar, dê dois pontos pequenos sobre o último ponto e arremate por baixo.',
          'A costura está firme quando você abre as duas camadas com os dedos.'),
      ],
    },
  ];
  const revel = aulas.find(aula => aula.id === 'revel');
  for (const [i, passo] of revel.etapas.entries()) passo.pagina = i === 0 ? 6 : (i < 4 ? 7 : 8);
  const ordem = ['corte','corpo','revel','barra','manga','elastico','botoes','ponto-atras'];
  return ordem.map(id => aulas.find(aula => aula.id === id));
}
