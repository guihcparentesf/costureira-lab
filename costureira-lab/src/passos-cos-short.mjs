import { ilustrarCosAplicado } from './ilustracoes-bancada.mjs';
import { cm } from './guia-bancada-base.mjs';
import { quadroCosShort } from './quadros-de-costura.mjs';

const VAO_CM = 8;
const SOBREPOSICAO_CM = 2.5;
const reto = (guia, cota, origem) => ({ ponto: 'Reto central · tecla 1 · 2,4 mm', guia, cota, origem });

export function passosCosShort(modelo) {
  const { medidas, entradas, politicasReserva } = modelo;
  const integrado = medidas.construcaoCos === 'cos_integrado';
  const embutido = medidas.construcaoCos === 'cos_embutido_vala';
  const margem = cm(politicasReserva.cintura.margemTecnicaMm);
  const altura = cm(medidas.cosUtilCm * 10);
  const raizVao = `Marque ${VAO_CM / 2} cm para cada lado do centro das costas e reserve esse trecho sem costura.`;
  const modelarTira = [
    {
      id: 'cos', titulo: 'Marque o comprimento da tira no shorts montado',
      acao: `Vire o shorts pelo direito. Deixe a tira aberta. Comece no centro das costas, deixando ${margem} cm de margem numa ponta. Contorne a abertura sem esticar a tira, seguindo a linha onde o cós será costurado. Faça um risco em cada ponta no ponto em que elas se encontram.`,
      confira: 'Os riscos coincidem no centro das costas. Essa é a linha em que as pontas serão unidas. Por enquanto, guarde toda a sobra.',
      quadro: quadroCosShort('medir'),
    },
    {
      id: 'cos-anel', titulo: 'Costure as duas pontas e forme um anel',
      acao: `Sobreponha os direitos das pontas. Alinhe um risco com o outro e costure por cima deles, atravessando toda a largura da tira. Confira o anel sobre o shorts antes de aparar. Quando os comprimentos baterem, deixe ${margem} cm de tecido para fora da costura e abra as margens com o ferro.`,
      confira: 'O anel dá a volta na abertura sem esticar e sem ficar torcido.',
      quadro: quadroCosShort('anel'), maquina: reto('A agulha segue o risco da emenda, de uma borda longa à outra.'),
    },
    {
      id: 'cos-dobra', titulo: embutido ? 'Vinque só a borda que vai ficar por dentro' : 'Dobre o anel ao meio com os avessos juntos',
      acao: embutido
        ? `Com o avesso à vista, vire ${margem} cm de uma borda longa para dentro e vinque com o ferro. Deixe a outra borda longa estendida. É ela que vai ser costurada primeiro ao shorts.`
        : 'Junte as duas bordas compridas do anel e passe a dobra no ferro. A parte bonita do tecido fica visível dos dois lados do anel dobrado.',
      confira: embutido ? 'Uma borda longa tem vinco. A outra continua aberta e sem dobra.' : 'De um lado está a dobra fechada. Do outro, as duas bordas de corte estão alinhadas e soltas.',
      quadro: quadroCosShort(embutido ? 'vincar' : 'dobrar'),
    },
    {
      id: 'cos-encaixar', titulo: 'Coloque o cós pelo lado de fora do shorts',
      leitura: !embutido ? { obra: 'palmer', pdf: 116, observar: 'Veja os dois desenhos no canto inferior esquerdo. A dobra fica voltada para as pernas e as duas beiradas da tira encontram a cintura. O livro abre a emenda vertical para passar o elástico. Neste shorts, o vão fica na costura que une o cós à cintura.' } : null,
      acao: embutido
        ? 'Deixe o shorts pelo direito. Ponha o anel aberto por fora dele, direito da tira contra direito do shorts. Alinhe a borda sem vinco com a beirada da cintura. A borda vincada aponta para as pernas.'
        : 'Deixe o shorts pelo direito. Passe o anel dobrado por fora da cintura, como se fosse vestir o shorts com ele. A dobra aponta para as pernas. As duas bordas abertas do anel ficam alinhadas com a borda da cintura.',
      confira: embutido ? 'No topo há duas camadas alinhadas. A dobra interna está livre.' : 'No centro das costas, segure com o polegar e o indicador. Você sente três bordas soltas: duas da tira e uma do shorts. Se sentir a dobra no topo, retire o anel e vire a dobra para as pernas.',
      quadro: embutido ? quadroCosShort('encaixarVala') : ilustrarCosAplicado('encaixar', margem),
      quadroLargo: !embutido,
    },
    {
      id: 'cos-alfinetar', titulo: 'Alfinete os quatro pontos de encontro',
      acao: 'Alfinete a emenda da tira no centro das costas. Marque na tira onde ficam o centro da frente e as duas costuras laterais do shorts. Prenda esses pontos e distribua os demais alfinetes entre eles, mantendo as bordas juntas.',
      confira: 'O tecido fica liso entre os alfinetes e a emenda da tira bate com o meio das costas.',
      quadro: embutido ? quadroCosShort('marcarVala') : ilustrarCosAplicado('alfinetar', margem),
      quadroLargo: !embutido,
    },
    ...(embutido ? [
      {
        id: 'cos-pregar', titulo: 'Costure a borda livre da tira ao shorts',
        acao: `Com os direitos juntos, costure a volta inteira a ${margem} cm da borda crua. Retire cada alfinete antes da agulha e deixe a borda vincada afastada enquanto costura.`,
        confira: 'A costura prende a borda livre da tira e a cintura do shorts. A borda vincada ainda se move.',
        quadro: quadroCosShort('pregarVala'), maquina: reto(`Mantenha as duas bordas alinhadas na marca de ${margem} cm.`, `${margem} cm`),
      },
      {
        id: 'cos-cobrir', titulo: 'Cubra a primeira costura com a dobra interna',
        acao: 'Levante o cós. Vire o shorts pelo avesso. Puxe a borda vincada sobre a primeira costura até cobrir a linha por 2 a 3 mm. Alfinete pelo direito. Se a dobra escapar em algum trecho, dê alguns pontos à mão só ali.',
        confira: 'O vinco cobre a costura pelo avesso em toda a volta.',
        quadro: quadroCosShort('cobrir'),
      },
      {
        id: 'cos-vao', titulo: 'Deixe espaço atrás para passar o elástico',
        acao: raizVao, confira: 'Os dois riscos ficam na base do cós, de um lado e do outro da emenda das costas.',
        quadro: quadroCosShort('vala'),
      },
      {
        id: 'cos-costurar-canal', titulo: 'Costure na vala para formar o túnel',
        acao: 'Vire o shorts pelo direito. Costure exatamente no sulco onde a tira se une ao shorts. Comece num risco do vão, dê a volta e pare no outro.',
        confira: 'Pelo avesso, o pesponto pegou a dobra em toda a volta, com exceção do vão marcado.',
        quadro: quadroCosShort('vala'), maquina: reto('Siga o sulco entre o cós e o corpo. Confira pelo avesso se a dobra entrou na costura.'), animacao: 'faixa',
      },
    ] : [
      {
        id: 'cos-vao', titulo: 'Marque o vão nas costas',
        acao: raizVao, confira: 'As marcas atravessam as três camadas e separam um vão de 8 cm atrás.',
        quadro: ilustrarCosAplicado('vao', margem, VAO_CM), quadroLargo: true,
      },
      {
        id: 'cos-pregar', titulo: 'Costure o cós à cintura',
        acao: `Comece num risco do vão. Costure a ${margem} cm da borda, pegando as três camadas alinhadas. Dê a volta pela frente e pare no outro risco.`,
        confira: 'A tira está presa ao shorts com uma passada, e atrás os dedos ainda entram pelo vão.',
        quadro: ilustrarCosAplicado('pregar', margem), quadroLargo: true, maquina: reto(`Guie as três bordas cruas juntas pela marca de ${margem} cm.`, `${margem} cm`),
      },
      {
        id: 'cos-virar', titulo: 'Levante o cós',
        acao: 'Vire a tira para cima, afastando-a das pernas. Passe a mão na emenda pelo avesso e acomode a margem em direção ao corpo do shorts. Se for chulear a margem, deixe livres as bordas do vão.',
        confira: 'A dobra do cós virou a borda de cima. A costura de união ficou na base.',
        quadro: quadroCosShort('virar'),
      },
    ]),
  ];
  const modelarIntegrado = [
    {
      id: 'cos', titulo: 'Vinque a beirada do cós para o avesso',
      leitura: { obra: 'digest', pdf: 192, observar: 'Veja a cintura da própria peça virando para o avesso para formar o túnel. Use a altura da dobra marcada no seu molde.' },
      acao: 'Vire o shorts pelo avesso. Dobre 1,2 cm da beirada superior para o lado de dentro e vinque com o ferro.',
      confira: 'A primeira dobra cobre toda a borda crua.',
      quadro: quadroCosShort('integradoBorda'),
    },
    {
      id: 'cos-dobra', titulo: 'Dobre o topo para formar o túnel',
      acao: `Ainda pelo avesso, dobre o topo de novo na linha marcada no molde. A dobra forma um canal de ${altura} cm de altura. Alfinete o centro da frente, as laterais e o centro das costas, depois prenda entre eles.`,
      confira: 'A primeira dobra ficou escondida por baixo da segunda. O canal tem a mesma altura à frente e atrás.',
      quadro: quadroCosShort('integradoCanal'),
    },
    {
      id: 'cos-vao', titulo: 'Marque o vão nas costas',
      acao: raizVao, confira: 'O espaço do elástico está indicado na base da dobra.',
      quadro: quadroCosShort('integradoCostura'),
    },
    {
      id: 'cos-costurar-canal', titulo: 'Costure a base da dobra',
      acao: 'Comece numa das marcas atrás. Costure junto à dobra inferior, dando a volta pela frente, e pare na outra marca.',
      confira: 'O pesponto segura a dobra toda, com um vão de 8 cm atrás.',
      quadro: quadroCosShort('integradoCostura'), maquina: reto('Guie pela dobra inferior. Mantenha os pontos perto da beirada.'),
    },
  ];

  return [...(integrado ? modelarIntegrado : modelarTira), {
    id: 'elastico-passar', titulo: 'Passe o elástico pelo túnel',
      leitura: { obra: 'digest', pdf: 194, observar: 'No primeiro desenho, procure a ponta que ficou do lado de fora. Prendê-la ao tecido evita que ela suma enquanto você empurra o alfinete pelo túnel.' },
    acao: `Prenda um alfinete de segurança fechado numa ponta do elástico de ${cm(entradas.larguraElasticoCm * 10)} cm de largura. Prenda a outra ponta fora do vão. Empurre o alfinete pelo túnel, enrugue um pouco de tecido sobre ele e deslize esse tecido para trás. Repita até o alfinete sair pelo mesmo vão.`,
    confira: 'As duas pontas ficaram para fora. Passe os dedos ao redor do cós. Se sentir a fita torcida, puxe a ponta que acabou de sair e desfaça a volta com as pontas ainda soltas.',
    quadro: quadroCosShort('elasticar'), animacao: 'elastico',
  }, {
    id: 'elastico-provar', titulo: 'Prove o elástico antes de cortar',
    acao: `Sobreponha provisoriamente ${cm(SOBREPOSICAO_CM * 10)} cm e prenda com um alfinete de segurança fechado. Vista o shorts, teste a passagem pelo quadril e sente. Ajuste até firmar na cintura sem apertar e marque onde as pontas devem ficar.`,
    confira: 'O shorts veste sem forçar o cós. O elástico volta à altura de uso e fica confortável ao sentar.',
    quadro: quadroCosShort('elasticar'),
  }, {
    id: 'elastico-fechar', titulo: 'Costure uma ponta do elástico sobre a outra',
    acao: `Puxe as duas pontas para fora do vão. Nas marcas da prova, sobreponha ${cm(SOBREPOSICAO_CM * 10)} cm, corte só o excesso e costure em volta do retângulo da sobreposição. Faça um X no meio. Prenda só o elástico sob a sapatilha.`,
    confira: 'Ao puxar de leve pelas duas pontas, a emenda fica firme e a fita continua plana.',
    quadro: quadroCosShort('elasticarFechar'),
    maquina: { ponto: 'Zigue-zague padrão · tecla 5', guia: 'Siga as bordas da área sobreposta. Afaste o cós da agulha.' },
  }, {
    id: 'cos-fechar-vao', titulo: 'Feche o vão do túnel',
    acao: `Leve a emenda do elástico para dentro. Afaste o elástico da agulha. ${embutido ? 'Pelo direito, prolongue o pesponto na vala de um risco ao outro.' : integrado ? 'Pelo avesso, continue a linha da dobra de um risco ao outro.' : `Prenda novamente as três bordas e complete a costura a ${margem} cm, unindo as pontas da costura anterior.`} Estique e solte o cós para distribuir o franzido.`,
    confira: 'O vão fechou, e você ainda consegue mover o elástico dentro do túnel.',
    comoTitulo: 'Se o elástico virar durante o uso',
    comoPontos: ['Depois de provar, redistribua o franzido. Se a fita insistir em virar, prenda-a com uma linha vertical curta na costura de uma lateral e teste de novo. Para trocar o elástico depois, solte essa costura antes de puxar a fita.'],
    quadro: quadroCosShort(embutido ? 'vala' : integrado ? 'integradoCostura' : 'fecharVao'),
    maquina: reto('Continue no mesmo trajeto dos pontos das duas pontas do vão.'),
  }];
}
