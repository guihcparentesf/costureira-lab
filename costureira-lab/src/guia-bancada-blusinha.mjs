import { ilustrarRevelBlusinha } from './ilustracoes-bancada.mjs';
import { quadroMargemFrancesa, quadroCosShort, quadroDasCamadas, quadroDeCostura, tecido, legenda } from './quadros-de-costura.mjs';
import {
  calcularPranchaPecas,
  finalizarFrancesa,
  cm,
  esc,
  montarPaginaBancada,
  renderizarEtapas,
  renderizarPranchaPecas,
} from './guia-bancada-base.mjs';

const silhuetaBlusinha = 'M105 24 Q130 42 155 24 L182 32 L226 76 L202 98 L178 72 L182 142 Q130 152 78 142 L82 72 L58 98 L34 76 L78 32 Z';
const caminhosBlusinha = {
  montagem: 'M105 24 L78 32 M155 24 L182 32 M82 72 L78 142 M178 72 L182 142',
  acabamento: 'M105 24 L78 32 M155 24 L182 32 M82 72 L78 142 M178 72 L182 142',
  revel: 'M105 24 Q130 42 155 24 M126 36 V144',
  mangas: 'M78 32 Q84 54 82 72 M182 32 Q176 54 178 72 M34 76 L58 98 M226 76 L202 98',
  barra: 'M78 142 Q130 152 182 142',
  botoes: 'M130 46 V128',
};

function ilustracaoBlusinha(id, face) {
  if (!caminhosBlusinha[id]) return '';
  return `<svg viewBox="0 0 260 165" aria-hidden="true" focusable="false">
    <path d="${silhuetaBlusinha}" fill="#e2ede6" stroke="#3c6254" stroke-width="2" stroke-linejoin="round"/>
    <path d="M126 36 V146 M134 36 V146" stroke="#3c6254" stroke-width="1.1" fill="none"/>
    <path d="${caminhosBlusinha[id]}" stroke="#a24c2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="5 4"/>
    ${face ? legenda(250, 155, face, "end") : ""}
  </svg>`;
}

function quadroProvaDoCorpo() {
  return quadroDeCostura('Corpo da blusa com cavas livres e as frentes sobrepostas para a prova.',
    tecido('M133 26Q180 49 224 26L253 35Q236 64 260 96L268 157Q180 173 92 157L100 96Q125 64 106 35Z') +
    '<path d="M171 41V165M188 41V165" stroke="#315648" fill="none"/>' +
    [67, 99, 131].map(y => `<path d="M172 ${y}h15a2 2 0 0 1 0 4h-15a2 2 0 0 1 0-4Z" stroke="#315648" fill="white"/>`).join('') +
    legenda(19, 69, 'Cava livre') + '<path d="M79 65h33" stroke="#315648"/>' +
    legenda(340, 86, 'Alfinetes de', 'end') + legenda(340, 102, 'segurança', 'end') +
    '<path d="M191 99h60" stroke="#315648"/>' +
    legenda(180, 184, 'Frentes sobrepostas', 'middle'), 199);
}

function figurasBlusinha(modelo) {
  const estilos = {
    F: { nome: 'Frente', quantidade: '2 espelhadas', fundo: '#eadfd0', tinta: '#6b4e34', dobra: false },
    C: { nome: 'Costas', quantidade: '1 na dobra', fundo: '#dce9de', tinta: '#345b48', dobra: true },
    M: { nome: 'Manga', quantidade: '2 espelhadas', fundo: '#efded7', tinta: '#784d3d', dobra: false },
    RF: { nome: 'Revel frente', quantidade: '2 espelhadas', fundo: '#dce8ec', tinta: '#345765', dobra: false },
    RC: { nome: 'Revel costas', quantidade: '1 na dobra', fundo: '#e6e1ec', tinta: '#4d3b66', dobra: true },
  };
  const itens = modelo.pecas.map(peca => {
    const cfg = estilos[peca.id] ?? { nome: peca.nome, quantidade: peca.quantidade, fundo: '#dce9de', tinta: '#345b48', dobra: false };
    return {
      nome: cfg.nome,
      quantidade: cfg.quantidade,
      fundo: cfg.fundo,
      tinta: cfg.tinta,
      contorno: peca.corte,
      corteNaDobra: cfg.dobra,
      dobra: cfg.dobra ? [peca.corte[0], peca.corte.at(-1)] : [],
    };
  });
  return calcularPranchaPecas(itens, 106, 118);
}

function roteiroBlusinhaBancada(modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const p = modelo.politicasReserva;
  const usaFrancesa = modelo.perfilNivel?.usaFrancesa !== false && p.lateral.margemTecnicaMm >= 15;

  const latProvaCm = cm(p.lateral.distanciaTotalCorteMm);
  const latFinalCm = cm(p.lateral.margemTecnicaMm);
  const ombroProvaCm = cm(p.ombro.distanciaTotalCorteMm);
  const cavaCm = cm(p.cava.distanciaTotalCorteMm);
  const primeiraOmbro = cm(p.ombro.distanciaTotalCorteMm - 10);
  const primeiraLateral = cm(p.lateral.distanciaTotalCorteMm - 10);

  return [
    {
      id: 'corte',
      titulo: 'Imprima, pré-lave e corte com reservas estruturais',
      acao: `Imprima a página 1 de molde-a4.pdf a 100% e confira o quadrado 5 × 5 cm. Pré-lave e passe o tecido (${e.tecido}) antes de cortar. A linha externa já inclui reservas no ombro (${ombroProvaCm} cm), lateral e sob-manga (${latProvaCm} cm), cava (${cavaCm} cm) e túnel do punho (2,2 cm).`,
      confira: `1 Costas na dobra, 2 Frentes espelhadas, 2 Mangas espelhadas, 2 Revéis da frente espelhados e 1 Revel das costas na dobra. Transfira os 3 piques da cava (1 Frente / 2 Costas) e as marcas dos ${m.botoes} botões a giz.`,
      comoTitulo: 'Como cortar, marcar botões e testar no retalho (Singer HD6805C)',
      comoPontos: [
        'Mantenha o fio paralelo à ourela em todas as peças e posicione Costas e Revel das Costas exatamente na dobra.',
        'Marque as posições dos botões e casas pelo avesso com giz ou caneta térmica testada no retalho — nunca dê picotes na vista frontal.',
        'Teste o ponto reto, o chuleado e uma casa de botão sobre duas camadas do mesmo tecido.',
      ],
    },
    {
      id: 'montagem', titulo: 'Costure os dois ombros',
      gestosVisuais: [`Sobreponha frente e costas, ${usaFrancesa ? 'avesso com avesso' : 'direito com direito'}.`, `Alinhe e costure do decote à cava: ${usaFrancesa ? primeiraOmbro : ombroProvaCm} cm da borda.`, 'Repita no outro ombro.'],
      acao: `Ponha uma frente sobre as costas, ${usaFrancesa ? 'avesso com avesso' : 'direito com direito'}. Alinhe as bordas do ombro e siga do decote à cava a ${usaFrancesa ? primeiraOmbro : ombroProvaCm} cm da borda crua. Repita no outro ombro.`,
      confira: 'As duas frentes se ligam às costas e as cavas continuam livres.',
      quadro: quadroDasCamadas('frente', 'costas', usaFrancesa ? 'avesso' : 'direito', true),
      maquina: { cota: `${usaFrancesa ? primeiraOmbro : ombroProvaCm} cm`, guia: 'Encoste a borda crua do ombro na guia.' },
    },
    {
      id: 'montagem-laterais', titulo: 'Costure as laterais do corpo', figura: 'montagem',
      acao: `Encoste ${usaFrancesa ? 'avesso com avesso' : 'direito com direito'} na lateral. Comece junto à axila e siga até a barra a ${usaFrancesa ? primeiraLateral : latProvaCm} cm da borda crua. Repita no outro lado.`,
      confira: 'As cavas e a abertura da frente continuam livres.',
      maquina: { cota: `${usaFrancesa ? primeiraLateral : latProvaCm} cm`, guia: 'Encoste a borda crua da lateral na guia.' },
    },
    ...(usaFrancesa ? finalizarFrancesa('montagem', 'os ombros e as laterais', 'Confira o ombro e a largura do busto antes de aparar.', quadroMargemFrancesa) : []),
    {
      id: 'prova',
      quadro: quadroProvaDoCorpo(),
      titulo: usaFrancesa ? 'Prove o corpo com as francesas já fechadas' : 'Prove o corpo antes de aparar ombros e laterais',
      acao: 'Sobreponha as duas frentes nas marcas do centro. Feche provisoriamente com alfinetes de segurança e vista. Veja se o busto abre vãos entre as marcas dos botões. Erga os braços e observe se o ombro prende.',
      confira: usaFrancesa ? 'A frente fecha sem repuxar. Depois de montar as mangas, erga os braços de novo antes de abrir as casas.' : `Se precisar ajustar busto ou cintura, abra só o trecho em questão e aproveite a reserva na lateral (+${cm(p.lateral.reservaAjusteMm)} cm) ou no ombro (+${cm(p.ombro.reservaAjusteMm)} cm).`,
      comoTitulo: 'Como marcar onde o busto ou o ombro prendem',
      comoPontos: [
        'Feche provisoriamente a frente pelo transpasse com alfinetes de segurança. Marque com giz onde o tecido prende ou abre.',
      ],
    },
    {
      id: 'acabamento',
      titulo: usaFrancesa
        ? 'Confira o avesso das costuras francesas'
        : 'Apare a sobra e chuleie ombros e laterais',
      acao: usaFrancesa
        ? 'Passe as costuras para o lado indicado. Confira pelo avesso se a borda crua ficou inteira dentro da segunda passada.'
        : `Apare o excesso de cada união aprovada, guardando ${cm(p.ombro.margemTecnicaMm)} cm nos ombros e ${latFinalCm} cm nas laterais. Chuleie na tecla 6.`,
      maquina: usaFrancesa ? undefined : { ponto: 'Zigue-zague de três pontos · tecla 6', guia: 'Conduza a borda crua junto ao lado externo da sapatilha.' },
      confira: 'Ombros e laterais ficaram livres de fios soltos.',
      comoTitulo: usaFrancesa
        ? 'Como executar a costura francesa limpa · Singer HD6805C'
        : 'Como fechar e chulear as bordas · Singer HD6805C',
      comoPontos: usaFrancesa
        ? [
            'Abra a blusa e passe o dedo no avesso junto à costura. Fios que saem da dobra indicam um trecho que precisa de revisão.',
          ]
        : [
            'Use Tecla 1 (2,2–2,5 mm) e depois sele as duas bordas juntas com Tecla 6 (Zigue-Zague 3 Pontinhos 4,0 × 1,0 mm).',
          ],
    },
    {
      id: 'revel', titulo: 'Una as peças do revel pelos ombros',
      acao: 'O revel é a faixa que vai esconder a borda do decote por dentro. Junte a peça de trás com as duas da frente pelos ombros, direito com direito. Costure cada ombro a 1 cm e chuleie a borda que ficará solta dentro da blusa.',
      confira: 'O revel forma uma peça só, com uma ponta em cada frente.',
      quadro: quadroDasCamadas('revel da frente', 'revel das costas', 'direito', true),
      maquina: { cota: '1 cm', guia: 'Costure os ombros a partir da borda crua.' },
    },
    {
      id: 'revel-prender', titulo: 'Alfinete o revel à borda da blusa',
      gestosVisuais: ['Blusa aberta: direito para cima. Revel por cima: direito para baixo.', 'Prenda meio das costas, ombros e pontas.', 'Complete os alfinetes na curva.'],
      acao: 'Abra a blusa na mesa com o direito para cima. Ponha o revel por cima com o direito para baixo. Alfinete o meio das costas, os ombros e as pontas das frentes. Complete os espaços acompanhando a curva.',
      confira: 'O avesso do revel está à vista. As costuras dos ombros coincidem e as bordas cruas estão juntas.',
      quadro: quadroDasCamadas('revel', 'blusa', 'direito'),
    },
    {
      id: 'revel-costurar', titulo: 'Costure do fim de uma frente até a outra',
      acao: 'Comece na marca do fim do revel. Suba pela frente, contorne o decote e desça até a outra marca. Faça todo o caminho a 1 cm da borda crua.',
      confira: 'Pelo outro lado, a costura pegou a blusa e o revel ao longo de toda a abertura.',
      quadro: ilustrarRevelBlusinha(),
      maquina: { cota: '1 cm', guia: 'Mantenha as bordas de cima e de baixo na mesma guia.' },
    },
    {
      id: 'revel-picotar', aviso: 'Confira o decote pelo direito e veja se a costura prendeu as duas camadas antes de dar os piques.', titulo: 'Dê piques na sobra do decote',
      acao: 'Corte pequenos piques na margem da curva, da borda crua em direção à costura. Pare antes dos pontos e deixe a linha costurada inteira.',
      confira: 'Ao separar duas partes da margem com os dedos, a curva abre sem desmanchar.',
      figura: 'revel', face: 'Avesso do revel à vista',
    },
    {
      id: 'revel-assentar', titulo: 'Pesponte a margem pelo lado do revel',
      leitura: { obra: 'digest', pdf: 91, observar: 'Procure o desenho de understitching. Veja de que lado ficam as margens sob a agulha. Ao abrir a blusa, o pesponto aparece na peça que ficará por dentro.' },
      acao: 'Abra o revel para fora. Deite as duas margens sob ele. Costure a 2 mm da união pelo lado do revel, prendendo só ele e as margens.',
      confira: 'O pesponto aparece no revel. O corpo da blusa está livre.',
      figura: 'revel', face: 'Direito do revel à vista',
      maquina: { cota: '2 mm', origem: 'linha de união', guia: 'Acompanhe a costura de união a 2 mm pelo lado do revel.' },
    },
    {
      id: 'revel-virar', titulo: 'Vire o revel para dentro',
      acao: 'Role a costura com os dedos até a união cair na borda. Passe a ferro do lado de dentro para assentar.',
      confira: 'Pelo direito da blusa, veja a borda lisa, com todo o revel guardado por dentro.',
      figura: 'revel', face: 'Direito da blusa à vista', animacao: 'revel',
    },
    {
      id: 'mangas', titulo: usaFrancesa ? 'Faça a primeira passada para fechar a manga' : 'Feche cada manga em tubo',
      acao: usaFrancesa ? 'Encoste os avessos das duas bordas compridas e alfinete das pontas para o meio. Faça a primeira passada a ' + primeiraLateral + ' cm da borda.' : 'Dobre a manga com os direitos juntos. Alinhe as bordas compridas e costure a ' + latProvaCm + ' cm.',
      confira: 'Só a borda comprida ficou unida. A abertura da cava e a boca do punho estão livres.',
      quadro: quadroDasCamadas('uma borda da manga', 'outra borda', usaFrancesa ? 'avesso' : 'direito', true),
      maquina: { cota: `${usaFrancesa ? primeiraLateral : latProvaCm} cm`, guia: 'Acompanhe a borda crua da manga.' },
    },
    ...(usaFrancesa ? finalizarFrancesa('manga', 'a manga', 'Confira se a largura permite dobrar o cotovelo.', quadroMargemFrancesa) : []),
    {
      id: 'manga-encaixar', titulo: 'Encaixe a manga na cava',
      acao: 'Vire a blusa pelo avesso e a manga pelo direito. Passe o punho pelo buraco da cava. Prenda a axila, o pique do topo no ombro, o pique simples na frente e o duplo nas costas. Distribua a pequena sobra só no alto da curva.',
      confira: 'Os direitos se encontram lá dentro. A cabeça da manga fica lisa entre os alfinetes.',
      quadro: quadroDasCamadas('cava da blusa', 'manga pelo direito', 'direito'),
    },
    {
      id: 'manga-costurar', titulo: 'Costure a volta da cava',
      acao: 'Comece junto à axila. Costure a ' + cavaCm + ' cm da borda dando a volta inteira. Afaste o restante da blusa e da manga do caminho da agulha.',
      confira: 'A agulha pegou duas camadas. Vire pelo direito e veja se a cabeça está lisa antes de chulear.',
      figura: 'mangas', face: 'Avesso do corpo à vista',
      maquina: { cota: cavaCm + ' cm', guia: 'Mantenha as duas bordas juntas na mesma marca.' },
    },
    {
      id: 'manga-provar', titulo: 'Vista a blusinha com as mangas montadas', figura: 'mangas',
      acao: 'Com a frente presa nas marcas do centro, erga os braços para a frente e para os lados. Dobre os cotovelos e marque onde o punho deve terminar.',
      confira: 'A cava permite o movimento e as marcas dos dois punhos ficam na mesma altura.',
    },
    {
      id: 'punho-dobrar', titulo: 'Vinque o túnel do elástico',
      acao: 'Vire a manga pelo avesso. Dobre 0,5 cm da beirada para dentro e passe. Dobre mais 1,7 cm para cobrir a borda de corte. Prenda com alfinetes.',
      confira: 'A borda está escondida dentro de duas dobras e o canal fica plano.',
      figura: 'mangas', face: 'Avesso da manga à vista',
    },
    {
      id: 'punho-costurar', titulo: 'Costure o túnel e deixe um vão',
      acao: 'Costure perto da dobra interna. Perto da costura do sob-manga, deixe um vão de 3 cm entre o começo e o fim dos pontos.',
      confira: 'Um alfinete de segurança fechado entra pelo vão sem prender na costura.',
      figura: 'mangas', face: 'Avesso da manga à vista',
      maquina: { guia: 'Siga a dobra interna e mantenha o outro lado da manga longe da agulha.' },
    },
    {
      id: 'punho-elastico', titulo: 'Passe o elástico pelo túnel',
      acao: 'Ponha um alfinete de segurança fechado numa ponta do elástico e deixe a outra presa fora. Empurre o alfinete pelo túnel até ele voltar pelo vão.',
      confira: 'As pontas estão do lado de fora, e o elástico está plano dentro do punho.',
      animacao: 'elastico',
    },
    {
      id: 'punho-provar', titulo: 'Teste o elástico no braço',
      acao: 'Prenda provisoriamente as pontas com alfinete de segurança fechado. Passe a mão, mova o braço e marque onde as pontas ficam confortáveis.',
      confira: 'O elástico passa pela mão e volta à posição do punho sem apertar.',
    },
    {
      id: 'punho-fechar', titulo: 'Costure as pontas do elástico do punho',
      acao: 'Sobreponha as pontas em 1 cm na marca da prova e costure só o elástico, deixando a manga longe da agulha.',
      confira: 'A fita ficou plana e as pontas não escapam quando você puxa de leve.',
      quadro: quadroCosShort('elasticarFechar'),
      maquina: { ponto: 'Zigue-zague padrão · tecla 5', guia: 'Costure sobre a sobreposição do elástico.' },
    },
    {
      id: 'punho-vao', titulo: 'Feche a abertura do punho',
      acao: 'Empurre a emenda para dentro. Costure sobre a abertura, seguindo a linha de pontos nas duas pontas do vão.',
      confira: 'O elástico fica solto dentro do túnel.',
      figura: 'mangas', face: 'Avesso da manga à vista',
      maquina: { guia: 'Siga a linha de costura existente, afastando o elástico.' },
    },
    {
      id: 'barra',
      titulo: 'Faça a bainha curva estreita na barra (0,5 + 0,5 cm)',
      acao: 'Passe uma linha guia a 5 mm da borda na curva frontal para ajudar a dobrar sem ondular. Dobre 0,5 cm + 0,5 cm para o avesso, passe a ferro e pesponte a 2 mm da dobra interna.',
      confira: 'A curva tangencia a vista frontal dos botões com o revel embutido sem formar bicos.',
      maquina: { cota: '2 mm', origem: 'dobra interna', guia: 'Vinque primeiro. Para fechar a bainha, acompanhe a dobra interna a 2 mm.' },
      comoTitulo: 'Como dobrar barra curva sem ondular · Singer HD6805C',
      comoPontos: [
        'Faça uma costura guia (Menu 1 · Tecla 1 · compr. 3,0 mm) a 5 mm da borda crua — ela serve de vinco automático na curva côncava/convexa.',
        'Dobre exatamente sobre a linha guia, vinque no ferro pelo avesso, dê uma segunda dobra de 5 mm e pesponte pelo direito ou avesso com compr. 2,5 mm.',
      ],
    },
    {
      id: 'botoes',
      titulo: 'Costure o contorno das casas',
      acao: `Confira as ${m.botoes} marcas na frente, a ${m.intervaloBotoesCm} cm uma da outra. Faça uma casa de teste num retalho dobrado. Quando o botão passar com firmeza, costure as casas nas marcas da blusa.`,
      confira: 'Cada casa tem o contorno fechado, com pontos firmes nas duas pontas.',
      face: 'Direito da frente à vista',
      maquina: { ponto: 'Casa automática · tecla 0', sapatilha: 'D · casa de botão', guia: 'Alinhe o risco da casa com a marca central da sapatilha.', visual: 'sapatilha-d' },
      comoTitulo: 'Como preparar a sapatilha de casa',
      comoPontos: [
        'Encaixe o botão real no suporte traseiro da Sapatilha D, selecione Menu 1 · Tecla 0 (Casa de Botão 1 Passo) e abaixe a alavanca da casa de botão atrás da sapatilha; teste SEMPRE uma casa no retalho dobrado antes da peça!',
      ],
    },
    {
      id: 'botoes-abrir', aviso: 'Antes de abrir as casas, vista com as mangas montadas e com as frentes sobrepostas nas marcas. Confira o movimento dos braços e se a frente fecha sem repuxar.', titulo: 'Abra o meio de cada casa',
      acao: 'Espete um alfinete atravessado antes dos pontos da ponta. Abra pelo meio da casa com o abridor, em direção ao alfinete, e pare antes dos pontos.',
      confira: 'O botão passa pelo meio. Os pontos nas duas extremidades estão inteiros.',
      figura: 'botoes', face: 'Direito da frente à vista',
    },
    {
      id: 'botoes-pregar', titulo: 'Marque e pregue os botões na outra frente',
      acao: 'Sobreponha as duas frentes pelas marcas do centro. Passe a ponta do giz pelo meio de cada casa para marcar a frente de baixo. Afaste a frente de cima e pregue cada botão na sua marca.',
      confira: 'Cada botão fecha pela própria casa e o tecido entre os botões fica plano.',
      figura: 'botoes', face: 'Direito das frentes à vista',
    },
  ];
}

export function paginaDeBancadaBlusinha({ id, modelo, arquivosExtras = null }) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const usaFrancesa = modelo.perfilNivel?.usaFrancesa !== false && m.margemEstruturalCm >= 1.5;
  const subtitulo = usaFrancesa
    ? 'Costura francesa nos ombros, laterais e sob-manga, com conferência antes do aparo.'
    : 'Costura simples com chuleado (1 cm) e reservas de prova preservadas até G7.';
  const estado = modelo.statusMolde || 'PROTÓTIPO PARA PROVA FÍSICA';

  const figuras = figurasBlusinha(modelo);
  const etapas = roteiroBlusinhaBancada(modelo);
  const etapasHtml = renderizarEtapas(etapas, ilustracaoBlusinha, { fases: { corte: 'Preparar e cortar', montagem: 'Montar o corpo', prova: 'Provar e ajustar', revel: 'Revel, mangas e punhos', barra: 'Barra e botões' }, tecido: e.tecido });

  const gatesHtml = (modelo.qualidade?.gates ?? []).length
    ? `<p><strong>Portões G0–G7:</strong> ${modelo.qualidade.gates.map(g => `<code>${esc(g.id)}</code>: ${esc(g.status)}`).join(' · ')}</p>`
    : '';
  const arquivosHtml = arquivosExtras
    ? `<p><strong>Arquivos técnicos:</strong> <a href="${esc(arquivosExtras.benchmarkSvg)}">Benchmark FreeSewing Bella/Breanna</a> · <a href="${esc(arquivosExtras.kitProva)}">Kit de prova</a></p>`
    : '';

  const rodapeHtml = `
    <p>Versão <code>${esc(id)}</code> · ${esc(e.tecido)} · ${esc(m.nivelRotulo)} · Experiência: ${esc(m.experiencia)}.</p>
    <p>Busto acabado: ${esc(String(m.bustoCm))} cm · Cintura acabada: ${esc(String(m.cinturaCm))} cm · Comprimento: ${esc(String(m.comprimentoCm))} cm · Botões: ${esc(String(m.botoes))} (intervalo ${esc(String(m.intervaloBotoesCm))} cm).</p>
    ${gatesHtml}
    ${arquivosHtml}
  `;

  return montarPaginaBancada({
    tipo: 'blusinha',
    pranchaHtml: renderizarPranchaPecas(figuras),
    lateral: modelo.politicasReserva?.lateral, aparoFrancesa: usaFrancesa,
    aviso: 'Vista com as mangas montadas antes de abrir as casas de botão. Confira a sobreposição da frente e erga os braços.',
    tituloPagina: `Blusinha (${id}) · Guia de bancada`,
    estado,
    titulo: 'Blusinha de tecido plano',
    subtitulo,
    linkMolde: '../molde-a4.pdf',
    medidas: [
      { nome: 'Busto na blusinha', valor: `${cm(m.bustoCm * 10)} cm`, linha: 'M36 42H94', como: 'Sobreponha os centros da frente nos botões e passe a fita na horizontal pela parte mais cheia do busto, dando a volta na blusa.', etapa: 'prova' },
      { nome: 'Comprimento da blusa', valor: `${cm(m.comprimentoCm * 10)} cm`, linha: 'M46 16V79', como: 'Meça do ponto alto do ombro junto ao decote até a barra pronta, na vertical.', etapa: 'barra' },
    ],
    etapasHtml,
    rodapeHtml,
  });
}
