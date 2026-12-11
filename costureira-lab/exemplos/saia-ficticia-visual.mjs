import { readFileSync } from 'node:fs';
import { esc, montarPaginaBancada, renderizarEtapas } from '../src/guia-bancada-base.mjs';
import { quadroDeCostura, tecido, costura, legenda } from '../src/quadros-de-costura.mjs';
import { VIDEOS_ATELIE } from '../src/videos-atelie-verificados.mjs';
import { gerarEstudoSaiaJardim } from '../src/v2/freesewing/saia-jardim.mjs';
import { proporModelagemAtelie } from '../src/propostas-atelie.mjs';
import { imagemDaTecnica, imagemEmDataUrl } from '../src/briefing-visuais.mjs';

const imagem = nome => 'data:image/webp;base64,' +
  readFileSync(new URL('../assets/bancada/' + nome + '.webp', import.meta.url)).toString('base64');

const saia = 'M125 40H235L284 188Q180 205 76 188Z';
const painel = (nome, corpo) => quadroDeCostura(nome, corpo, 210);
const pecas = painel('Frente, costas e tira de cós em vista esquemática',
  tecido('M55 43H124L151 145H28Z') + tecido('M233 43H302L328 145H206Z') +
  '<path d="M90 61V128m-5-62 5-5 5 5m-10 57 5 5 5-5M267 61V128m-5-62 5-5 5 5m-10 57 5 5 5-5" stroke="#315648" stroke-width="2" fill="none"/>' +
  tecido('M76 166H284V188H76Z', 'avesso') +
  legenda(90, 29, 'Frente', 'middle') + legenda(267, 29, 'Costas', 'middle') +
  legenda(180, 202, 'Tira do cós', 'middle'));

const lateral = painel('Avessos por fora, direitos em contato e trajetória do primeiro ponto',
  tecido('M56 37H276V165H56Z', 'avesso') + tecido('M70 47H276V177H70Z', 'avesso') +
  '<path d="M80 48Q70 55 70 81L128 47Z" fill="#82a493" stroke="#416557"/>' +
  '<path d="M276 47V177m-16-45h16m-16-4v8m16-8v8" stroke="#4b6759" stroke-width="2"/>' +
  costura('M260 55V169') + legenda(166, 94, 'Avesso por cima', 'middle') +
  legenda(133, 22, 'Direitos em contato', 'middle') + legenda(250, 146, '1 cm', 'end') +
  legenda(276, 196, 'Borda crua', 'end'));

const cos = painel('Corte lateral de uma tira dobrada e um retalho, com três bordas cruas',
  '<path d="M61 65H282q34 0 34 11t-34 11H61" fill="none" stroke="#bf9a77" stroke-width="10"/>' +
  '<path d="M61 98H282" stroke="#789d89" stroke-width="10"/>' +
  '<path d="M54 59H48V104h6M48 83H32M66 127L65 105M300 116l15-28" fill="none" stroke="#345b49" stroke-width="1.5"/>' +
  legenda(177, 39, 'Avesso dentro da tira', 'middle') + legenda(316, 131, 'Dobra', 'middle') +
  legenda(199, 148, 'Direito do retalho para cima', 'middle') + legenda(57, 181, 'Três bordas cruas') +
  '<path d="M59 165V137L48 110" fill="none" stroke="#345b49" stroke-width="1.5"/>');

const barra = painel('Seção da barra com duas dobras para o avesso e linha de costura',
  '<path d="M45 117H294q14 0 14-18t-14-18H213q-10 0-10 9t10 9h61" fill="none" stroke="#709783" stroke-width="9" stroke-linecap="round"/>' +
  '<circle cx="274" cy="99" r="4" fill="#78442f"/>' +
  costura('M227 60V133') + legenda(94, 92, 'Avesso', 'middle') +
  legenda(94, 143, 'Direito', 'middle') + legenda(227, 154, 'Trajeto do ponto', 'middle') +
  legenda(322, 38, 'Borda crua guardada', 'end') +
  '<path d="M274 45V68l-10 5v18" fill="none" stroke="#416557"/>');

function etapasDeEstudo() {
  return [
    {
      id: 'corte', titulo: 'Reconheça as peças no papel', quadro: pecas,
      acao: 'Localize frente, costas e a tira do cós. As setas representam o sentido do fio. Num molde válido, confira a escala impressa e a quantidade de cada peça antes de preparar o corte.',
      gestosVisuais: ['Aponte frente, costas e cós.', 'Encontre as setas do fio.', 'Use os desenhos para observar as formas.'],
      confira: 'Você distingue as três partes.',
      aviso: 'Estudo sem molde. Não use estes contornos para cortar.',
    },
    {
      id: 'lateral', titulo: 'Faça a primeira costura', quadro: lateral,
      acao: 'Sobreponha dois retalhos, com as faces externas (direitos) encostadas. O avesso fica visível por cima. Com a máquina parada, alinhe a borda crua à guia de treino de 1 cm e abaixe a sapatilha. Costure devagar, sem puxar. Retire os alfinetes antes de chegarem à agulha.',
      gestosVisuais: ['Encoste direito com direito.', 'Alinhe a borda crua à guia de 1 cm.', 'Costure devagar. Retire os alfinetes antes da agulha.'],
      confira: 'Meça 1 cm do ponto à borda no início, no meio e no fim. Olhe o ponto dos dois lados.',
      maquina: { cota: '1 cm', origem: 'borda crua', guia: 'Borda crua do retalho · 1 cm da agulha.', ponto: 'Menu 1 · reto central · 2,5 mm no retalho', sapatilha: 'T · uso geral' },
      fotoTreino: {
        src: imagem('conducao-retalho'),
        alt: 'Mãos apoiadas longe da agulha, com um retalho verde sob a sapatilha e a chapa de metal visível à direita.',
        legenda: 'Ilustração gerada · apoie o pano nas laterais e observe a borda. Use o esquema abaixo para localizar a guia de 1 cm.',
      },
      videosReais: [VIDEOS_ATELIE.reta],
    },
    {
      id: 'prova', titulo: 'Planeje a prova da saia',
      quadro: painel('Zonas de prova na cintura, no quadril e na barra',
        tecido(saia) + costura('M125 53H235M107 101H253') +
        legenda(180, 26, 'Cintura', 'middle') + legenda(180, 91, 'Quadril', 'middle') +
        legenda(180, 178, 'Comprimento', 'middle')),
      acao: 'Em uma peça de prova, use o fecho provisório previsto no molde. Observe cintura e quadril em pé. Sente e caminhe para testar o movimento. Marque o comprimento e, se houver aperto, marque o local para ajustar a costura antes de decidir sobre as reservas.',
      gestosVisuais: ['Em pé, confira cintura e quadril.', 'Sente e caminhe para testar a folga.', 'Marque ajustes antes de aparar reservas.'],
      confira: 'Você sabe onde observar a folga antes da tesoura.',
      aviso: 'A saia é fictícia e a prova no corpo está pendente.',
    },
    {
      id: 'cos', titulo: 'Encaixe três bordas', quadro: cos,
      acao: 'Dobre uma tira de retalho ao meio, com o avesso para dentro. Ponha a tira em cima de um terceiro retalho, com o direito do retalho voltado para a tira. Alinhe as três bordas cruas, mantendo a dobra afastada da união. Aperte de leve com os dedos para sentir as três pontas. Este ensaio termina antes da costura.',
      gestosVisuais: ['Dobre a tira com o avesso para dentro.', 'Ponha a tira sobre o direito do retalho.', 'Alinhe e sinta as três bordas cruas.'],
      confira: 'As três bordas cruas ficam juntas e a dobra da tira fica livre.',
    },
    {
      id: 'barra', titulo: 'Esconda a borda na barra', quadro: barra, animacao: 'barraDupla',
      acao: 'Use um retalho com o avesso voltado para cima. Dobre a borda crua para o avesso e vinque conforme a etiqueta do tecido. Dobre novamente para esconder a borda. Costure junto à dobra interna, mantendo a largura do teste. Em uma saia real, defina a largura no molde e confirme o comprimento na prova antes de fechar a barra.',
      gestosVisuais: ['Dobre a borda para o avesso e vinque.', 'Dobre de novo para esconder a borda.', 'Pesponte junto à dobra interna.'],
      confira: 'Vire o retalho. A borda crua sumiu e a barra continua plana.',
      videosReais: [VIDEOS_ATELIE.barra_vincar, VIDEOS_ATELIE.barra_costurar],
    },
  ];
}

export function gerarHtmlDemonstracaoVisual() {
  const sumarioHtml = '<nav class="sumario-editorial" aria-label="Comece por um exercício">' +
    '<a href="#estilos-jardim"><strong>Compare três saias</strong><small>Veja o que muda no corpo.</small></a>' +
    '<a href="#etapa-barra"><strong>Barra limpa</strong><small>Veja a borda desaparecer sob a dobra.</small></a>' +
    '<a href="./acervo-freesewing.html"><strong>Acervo FreeSewing</strong><small>Explore as peças de 74 projetos.</small></a></nav>';
  const comparacao = gerarEstudoSaiaJardim();
  const perfil = { familia: 'saia', estrutura: 'plano', espessura: 'leve' };
  const proposta = proporModelagemAtelie({ ...perfil, caimento: 'abertura_leve' });
  const lapis = proporModelagemAtelie({ ...perfil, caimento: 'ajustado', modeloEscolhido: 'penelope' }).opcoesDeModelo[0];
  const tresSaias = [...proposta.opcoesDeModelo, lapis];
  const briefing = '<section class="estudo-briefing" id="estilos-jardim" aria-labelledby="briefing-jardim">' +
    '<h2 id="briefing-jardim">Como você quer que a saia fique no corpo?</h2>' +
    '<figure class="comparacao-saias"><img src="' + imagemEmDataUrl({
      arquivo: 'briefing/modelos/comparacao-saias.webp', mime: 'image/webp',
    }) + '" alt="A mesma pessoa veste três saias. À esquerda, abre aos poucos abaixo do quadril. No meio, abre bastante e forma ondas. À direita, fica próxima das pernas." width="950" height="503">' +
    '<figcaption><span>Abre um pouco</span><span>Abre bastante</span><span>Fica junto ao corpo</span></figcaption></figure><div class="opcoes-de-saia">' +
    tresSaias.map(opcao =>
      '<details name="briefing-jardim"><summary>' + esc(opcao.titulo) + '</summary>' +
      '<p><strong>' + esc(opcao.visual.termo) + '</strong> · ' + esc(opcao.visual.observe) + '</p>' +
      (opcao.tecidoSugerido ? '<p>' + esc(opcao.tecidoSugerido) + '</p>' : '') +
      '<a href="./acervo-freesewing.html#' + esc(opcao.id) + '">Ver peças de ' + esc(opcao.nome) + ' →</a></details>').join('') +
    '</div><details class="ver-detalhes-jardim"><summary>Onde ficam os detalhes na roupa?</summary>' +
    '<div class="detalhes-da-saia">' + ['pence', 'cos', 'barra'].map(imagemDaTecnica).map(visual =>
      '<figure><img src="' + imagemEmDataUrl(visual) + '" alt="' + esc(visual.alt) + '" loading="lazy">' +
      '<figcaption><strong>' + esc(visual.rotulo) + '</strong><span>' + esc(visual.termo) + '</span></figcaption></figure>').join('') +
    '</div></details></section>';
  return montarPaginaBancada({
    tipo: 'saia',
    tituloPagina: 'Costureira Lab · Saia Jardim',
    estado: 'DEMONSTRACAO_NAO_CORTAR',
    titulo: 'Saia Jardim',
    subtitulo: 'Uma saia abaixo do joelho que se abre aos poucos. Compare como ela veste e pratique cinco gestos de costura.',
    linkMolde: '',
    croquiHtml: '<figure class="croqui"><img src="' + imagem('saia-jardim') +
      '" alt="Saia midi verde, com cós reto e barra evasê, vestida com blusa clara." width="920" height="1150">' +
      '<figcaption>Ilustração de estilo gerada · saia fictícia.</figcaption></figure>',
    pranchaHtml: briefing + '<figure class="prancha-pecas estudo-ilustrado"><figcaption>Como a saia se divide <small>Esquema sem escala.</small></figcaption>' + pecas + '</figure>' +
      '<figure class="prancha-pecas estudo-ilustrado" id="estudo-sarah"><figcaption>Do bloco reto à saia evasê <small>Sarah · FreeSewing 4.10.2</small></figcaption>' +
      comparacao.svg +
      '<p>Compare as linhas abaixo do quadril. A barra ganha 3,5 cm na lateral de cada meia peça. A cintura e as pences se conservam.</p></figure>',
    etapasHtml: renderizarEtapas(etapasDeEstudo(), () => '', {
      fases: { corte: 'Peças', lateral: 'Primeiro ponto', prova: 'Prova', cos: 'Cós', barra: 'Barra' },
      tecido: 'linho misto de tecido plano',
    }),
    editorial: { sumarioHtml, tecido: 'linho misto de tecido plano', linkAcervo: './acervo-freesewing.html' },
    rodapeTitulo: 'Sobre este estudo',
    rodapeHtml: '<p>A Saia Jardim reúne exercícios em retalho e uma comparação da linha nominal com o bloco Sarah. Cós, fecho, margens de corte e prova no corpo continuam pendentes.</p>',
  });
}
