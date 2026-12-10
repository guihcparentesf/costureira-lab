import { ilustrarEncaixeGancho, ilustrarFrancesaShort } from './ilustracoes-bancada.mjs';
import { DICAS_CALCADOR_CHULEIO } from './maquina.mjs';
import { AVISO_SHORT_FRANCESA, CONFERENCIA_SHORT_FRANCESA, PROVA_SHORT_SIMPLES, SHORT_FRANCESA_DIRETA } from './v2/construction/shorts-operations.mjs';
import { passosCosShort } from './passos-cos-short.mjs';
import { quadroCorteShort, quadroDasCamadas, quadroMargemFrancesa, quadroCosturaPerna, quadroGanchoShort, legenda, tecido, costura, quadroDeCostura } from './quadros-de-costura.mjs';
import {
  calcularPranchaPecas,
  cm,
  esc,
  montarPaginaBancada,
  renderizarEtapas,
  renderizarPranchaPecas,
} from './guia-bancada-base.mjs';

const silhuetaShort = 'M72 28 H188 L196 126 L142 132 L130 96 L118 132 L64 126 Z';
const caminhosShort = {
  acabamento: 'M72 28 L64 126 M188 28 L196 126 M118 132 L130 96 L142 132',
  barras: 'M64 126 L118 132 M142 132 L196 126',
};

function quadroProvaShort() {
  return quadroDeCostura('No shorts vestido, confira a passagem pelo quadril, o gancho ao sentar e a dobra da barra no espelho.',
    `<g transform="translate(50 11)">${tecido(silhuetaShort)}${costura('M130 28V96')}</g>` +
    '<path d="M90 54h32m112 47h43m-156 37h-30" stroke="#315648" fill="none"/>' +
    legenda(85, 58, 'Quadril', 'end') + legenda(283, 105, 'Gancho') + legenda(85, 142, 'Barra', 'end') +
    legenda(180, 165, 'Direito à vista', 'middle'), 179);
}

function ilustracaoShort(id, face = 'Direito à vista') {
  if (!caminhosShort[id]) return '';
  const corFace = face.startsWith('Avesso') ? 'avesso' : 'direito';
  return quadroDeCostura(face, tecido(silhuetaShort, corFace) + costura(caminhosShort[id]) + legenda(260, 146, face, 'end'));
}

function figurasShort(modelo) {
  const m = modelo.medidas;
  const itens = [
    {
      nome: 'Frente',
      quantidade: '2 espelhadas',
      fundo: '#dce9de',
      tinta: '#345b48',
      contorno: modelo.pecas[0].corte,
      corteNaDobra: false,
      dobra: [],
    },
    {
      nome: 'Costas',
      quantidade: '2 espelhadas',
      fundo: '#eadfd0',
      tinta: '#6b4e34',
      contorno: modelo.pecas[1].corte,
      corteNaDobra: false,
      dobra: [],
    },
  ];
  if (m.construcaoCos !== 'cos_integrado' && m.comprimentoTiraCosCm > 0) {
    const compMm = m.comprimentoTiraCosCm * 10;
    const largMm = m.larguraTiraCosCm * 10;
    itens.push({
      nome: 'Tira do cós',
      larga: true,
      quantidade: `1 tira (+${m.reservaComprimentoTiraCosCm ?? 7} cm)`,
      fundo: '#dce8ec',
      tinta: '#345765',
      contorno: [[0, 0], [compMm, 0], [compMm, largMm], [0, largMm]],
      corteNaDobra: false,
      dobra: [[0, largMm / 2], [compMm, largMm / 2]],
    });
  }
  return calcularPranchaPecas(itens, 106, 118);
}

export function roteiroShortBancada(modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const p = modelo.politicasReserva;
  const ehIniciante = m.nivel === 'iniciante';
  const ehAvancado = m.nivel === 'avancado';
  const usaFrancesa = !ehIniciante;
  const borboleta = e.sequenciaMontagem === 'ganchos_primeiro';
  const cosIntegrado = m.construcaoCos === 'cos_integrado';

  const latProvaCm = cm(p.lateral.distanciaTotalCorteMm);
  const latFinalCm = cm(p.lateral.margemTecnicaMm);
  const intProvaCm = cm(p.interna.distanciaTotalCorteMm);
  const intFinalCm = cm(p.interna.margemTecnicaMm);
  const ganchoCm = cm(p.gancho.distanciaTotalCorteMm);
  const barraCorteCm = cm(p.barra.distanciaTotalCorteMm);
  const resLatCm = cm(p.lateral.reservaAjusteMm);
  const resIntCm = cm(p.interna.reservaAjusteMm);
  const resBarraCm = cm(p.barra.reservaAjusteMm);
  const latPrimeiraCm = cm(p.lateral.distanciaTotalCorteMm - 10);
  const intPrimeiraCm = cm(p.interna.distanciaTotalCorteMm - 10);

  const rosto = usaFrancesa ? 'avesso' : 'direito';
  const francesa = passo => ilustrarFrancesaShort(passo, latPrimeiraCm, intPrimeiraCm);
  const prepararPernas = {
    id: 'montagem', titulo: borboleta ? 'Sobreponha a frente e as costas já unidas' : 'Separe uma frente e umas costas para cada perna',
    acao: borboleta
      ? `${usaFrancesa ? "Encoste avesso com avesso" : "Encoste direito com direito"}. Ponha a frente aberta por cima das costas abertas. Case primeiro a cruz dos ganchos, depois as pontas da entreperna.`
      : `${usaFrancesa ? "Encoste avesso com avesso" : "Encoste direito com direito"}. Em cada par, coloque a frente sobre as costas. Case o pique simples da lateral e os dois piques da parte interna. Alfinete as pontas primeiro.`,
    confira: 'O topo e a barra permanecem livres. Você consegue localizar a lateral e a entreperna de cada lado.',
    quadro: quadroDasCamadas('frente', 'costas', rosto),
  };
  const costurasPernas = [{
    id: 'entrepernas', titulo: usaFrancesa ? 'Faça a primeira passada da entreperna' : 'Costure a entreperna',
    acao: `Posicione a borda interna sob a sapatilha. ${borboleta ? "Comece na barra de uma perna, passe pelo encontro dos ganchos e termine na outra barra." : "Comece na ponta da virilha e siga até a barra. Repita na outra perna."} Costure a ${usaFrancesa ? intPrimeiraCm : intProvaCm} cm da borda crua.`,
    confira: 'A agulha pegou as duas camadas da borda interna. Puxe de leve para conferir a junção.',
    quadro: quadroCosturaPerna('entreperna', rosto),
    maquina: { cota: `${usaFrancesa ? intPrimeiraCm : intProvaCm} cm`, guia: 'Use a guia indicada da borda crua da entreperna.' },
  }, {
    gestosVisuais: ['Coloque o topo da lateral sob a sapatilha.', `Costure do cós à barra, na guia de ${usaFrancesa ? latPrimeiraCm : latProvaCm} cm.`, 'Repita na outra lateral.'],
    id: 'laterais', titulo: usaFrancesa ? 'Faça a primeira passada das laterais' : 'Costure as duas laterais',
    acao: `Ponha o topo da lateral sob a sapatilha. Siga do cós até a barra, mantendo a borda na marca de ${usaFrancesa ? latPrimeiraCm : latProvaCm} cm. Faça igual na outra lateral.`,
    confira: 'As bordas das duas barras se encontram. O topo onde vai o cós continua aberto.',
    quadro: quadroCosturaPerna('lateral', rosto),
    maquina: { cota: `${usaFrancesa ? latPrimeiraCm : latProvaCm} cm`, guia: 'Use a guia da lateral, a partir da borda crua.' },
  }, ...(usaFrancesa ? [{
    id: 'francesa-conferir', titulo: 'Confira a união com a reserva inteira',
    aviso: 'A francesa consome reserva antes da prova no corpo. Confira esta união antes de usar a tesoura.',
    acao: CONFERENCIA_SHORT_FRANCESA,
    confira: 'Os piques coincidem e há folga na linha nominal. Se precisar de mais largura, ajuste a linha antes da tesoura.',
    quadro: quadroMargemFrancesa('conferir'),
  }, {
    id: 'francesa-aparar', titulo: 'Apare o excesso da primeira passada',
    acao: 'Só depois de conferir a união, apare deixando 3 mm junto aos pontos. Se ainda precisar da reserva para ajustar, pare antes da tesoura.',
    confira: 'Os pontos da primeira passada ficaram inteiros. Há uma faixa estreita e uniforme de tecido além deles.',
    quadro: francesa('aparo'),
  }, {
    id: 'francesa-virar', titulo: 'Vire as camadas e vinque a dobra',
    acao: 'Vire a união até que os direitos se encostem. Role a primeira costura com os dedos até ela ficar na quina. Passe a ferro pelo avesso para firmar a dobra.',
    confira: 'O avesso está à vista, e a borda aparada ficou dentro da dobra.',
    quadro: francesa('virar'), quadroLargo: true,
  }, {
    id: 'francesa-fechar', titulo: 'Feche a francesa pela dobra',
      leitura: { obra: 'digest', pdf: 94, observar: 'Compare os dois desenhos da costura francesa. No segundo, a beirada aparada já está escondida entre as camadas. O livro usa outra largura. Neste molde, siga a guia de 1 cm a partir da dobra.' },
    acao: 'Passe a segunda costura a 1 cm da dobra nas entrepernas e nas laterais. A segunda passada envolve os fios da primeira.',
    confira: 'Vire para conferir. Pelo avesso, a borda crua ficou inteira dentro da costura.',
    quadro: francesa('segunda'),
    maquina: { cota: '1 cm', origem: 'dobra externa', guia: 'Guie pela dobra vincada, acompanhando a mesma distância até o fim.' },
  }] : [])];
  const ganchoEmAberto = {
    id: 'gancho-aberto', titulo: 'Costure os ganchos com as peças abertas na mesa',
    acao: `Junte as duas frentes direito com direito. Case a curva da cintura à ponta do gancho e costure a ${ganchoCm} cm. Faça o mesmo com as duas costas.`,
    confira: 'Há uma frente unida e umas costas unidas. As laterais ainda ficam livres.',
    quadro: quadroDasCamadas('uma metade', 'outra metade', 'direito', true),
    maquina: { cota: `${ganchoCm} cm`, guia: 'Guie a borda crua da curva.' },
  };
  const ganchoEmTubos = [{
    gestosVisuais: ['Vire uma perna pelo direito; deixe a outra pelo avesso.', 'Enfie a primeira na segunda, começando pela barra.', 'Alinhe o topo das duas pernas.'],
    id: 'gancho-encaixar', titulo: 'Enfie a perna pelo direito dentro da perna pelo avesso',
    acao: 'Vire só uma perna para o lado bonito ficar por fora. Deixe a outra pelo avesso. Introduza a primeira, começando pela barra, até o topo das duas pernas coincidir.',
    confira: 'Os direitos ficaram encostados lá dentro. Pela abertura, dá para reconhecer frente com frente e costas com costas.',
    quadro: ilustrarEncaixeGancho(), quadroLargo: true,
    animacao: 'pernas',
  }, {
    gestosVisuais: ['Prenda primeiro o cruzamento das entrepernas.', 'Alfinete as pontas da frente e das costas.', 'Complete os alfinetes na curva.'],
    id: 'gancho-alfinetar', titulo: 'Prenda o encontro das entrepernas',
    acao: 'Encontre as duas costuras das entrepernas no fundo do U. Ponha o primeiro alfinete bem nesse encontro. Prenda as pontas de frente e costas. Complete com alfinetes no restante da curva.',
    confira: 'As entrepernas se encontram no mesmo ponto e não há tecido sobrando dobrado no meio. Se esse único encontro deslizar, alinhave só ali.',
    quadro: quadroGanchoShort('prender'),
  }, {
    gestosVisuais: [`Comece na frente, a ${ganchoCm} cm da borda.`, 'Passe pela cruz das entrepernas e suba até as costas.', 'Afaste as camadas soltas da agulha.'],
    id: 'costurar-gancho', titulo: 'Costure a curva do gancho em U',
    acao: `Comece no topo da frente. Costure a ${ganchoCm} cm da borda, passe pelo encontro das entrepernas e suba até o topo das costas. Afaste da agulha o resto das pernas.`,
    confira: 'A costura pegou só as duas bordas do U. Puxe a perna de dentro e confira se o encontro ficou plano.',
    quadro: quadroGanchoShort('costurar'),
    maquina: { ponto: 'Reto central · tecla 1 · 2,2–2,5 mm', cota: `${ganchoCm} cm`, guia: 'Guie pela borda crua da curva e retire cada alfinete antes da agulha.' },
  }];
  return [
    {
      id: 'corte',
      titulo: 'Imprima uma folha e teste a escala',
      acao: 'Imprima só a primeira folha em A4 a 100%. Passe a régua pelo quadrado na horizontal e na vertical. Se os dois lados medirem 5 cm, imprima o restante com a mesma configuração.',
      confira: 'O quadrado mede 5 × 5 cm e a escala se mantém nas demais folhas.',
    },
    {
      id: 'tecido', titulo: 'Prepare e corte as duas frentes e as duas costas',
      quadro: quadroCorteShort(),
      comoTitulo: 'Se preferir cortar o tecido dobrado',
      comoPontos: ['Dobre o tecido com os direitos juntos e alinhe as ourelas. Corte uma vez em volta da frente e uma vez em volta das costas. Cada corte forma um par. Corte a tira do cós uma vez, em camada única, quando seu molde incluir uma tira.'],
      quadroExtra: quadroCorteShort(true),
      acao: `Abra o tecido ${e.tecido}, já preparado, em uma camada, com o direito para cima. A ourela é a beirada de fábrica. Meça da mesma ourela até cada ponta da seta do fio. Acerte o papel até as duas distâncias coincidirem. Corte uma frente, vire o papel e corte o par. Repita com as costas.${cosIntegrado ? "" : " Recorte também a tira indicada na prancha, com a sobra no comprimento."}`,
      confira: 'Ao pôr os pares na mesa com o direito para cima, uma frente aponta para um lado e a outra para o lado oposto. Faça a mesma conferência com as costas.',
    },
    {
      id: 'piques', titulo: 'Passe as marcas para o tecido',
      acao: `Marque pelo avesso a linha de costura, a dobra da barra e os piques. A linha de costura fica a ${latProvaCm} cm da borda lateral, ${intProvaCm} cm da entreperna e ${ganchoCm} cm do gancho. Preserve a barra de corte de ${barraCorteCm} cm.`,
      confira: 'As laterais têm um pique e as bordas internas têm dois. Você consegue separar frente e costas antes de levar à máquina.',
    },
    ...(borboleta ? [ganchoEmAberto] : []),
    prepararPernas,
    ...costurasPernas,
    ...(borboleta ? [] : ganchoEmTubos),
    {
      id: 'prova',
      quadro: quadroProvaShort(),
      leitura: { obra: 'veblen', pdf: 774, observar: 'Na prova, trace a giz uma linha horizontal na altura do quadril. Veja no espelho se ela sobe ou desce nas costas. Se a cintura descer nas costas quando você se sentar, registre onde desceu antes de alterar o gancho. A foto da p. 828 do PDF mostra a correção no molde.' },
      titulo: usaFrancesa ? 'Prove no corpo com a francesa já fechada' : 'Prove no corpo antes de aparar as reservas',
      acao: 'Vista o short antes de acabar as bordas e fechar o cós. Em pé, confira se a abertura passa pelo quadril. Caminhe, sente e confira a folga no gancho e na coxa. Dobre a barra para dentro e marque o comprimento no espelho.',
      confira: `${usaFrancesa ? "As margens da francesa já foram aparadas e embutidas. Se faltar largura, marque o local para a revisão do molde." : `Se precisar soltar largura, use as reservas ainda presentes (+${resLatCm} cm lateral, +${resIntCm} cm entreperna).`} Se a costura está confortável, mantenha os pontos. Marque a barra antes de aparar a reserva de ${resBarraCm} cm.`,
      comoTitulo: 'Como localizar o ajuste na prova',
      comoPontos: [
        'Se apertar ao sentar, marque onde repuxa e verifique se o cós desce nas costas ou se a lateral prende. Abra só o trecho que precisar mudar.',
      ],
    },
    {
      id: 'acabamento', face: 'Avesso à vista',
      titulo: usaFrancesa
        ? 'Acabe a borda crua do gancho'
        : 'Apare o excesso e chuleie as bordas',
      aviso: usaFrancesa ? undefined : 'Confira o ajuste no corpo antes de cortar a sobra. Se serviu, mantenha a costura que já fez.',
      acao: usaFrancesa
        ? (ehAvancado ? 'Encape as duas bordas cruas do gancho com o viés. Trabalhe só nas abas da margem.' : 'Chuleie juntas as duas bordas cruas do gancho com a tecla 6.')
        : `Apare somente o excesso que sobrou após a prova. Deixe ${latFinalCm} cm nas laterais, ${intFinalCm} cm nas entrepernas e ${ganchoCm} cm no gancho. Depois chuleie as bordas com a tecla 6.`,

      confira: usaFrancesa
        ? 'Nenhuma borda crua exposta nas pernas e encontro da cruz do gancho assentado sem pregas.'
        : 'Costuras retas firmes (2,2–2,5 mm), reservas aparadas após a prova e bordas planas sem enrolar.',
      maquina: { ponto: ehAvancado ? 'Reto central · Tecla 1' : 'Zigue-zague de três pontos · Tecla 6', guia: 'Conduza a borda crua pelo lado externo da sapatilha e observe onde o ponto segura os fios.' },
      comoTitulo: 'Detalhe na máquina',
      comoPontos: ehAvancado ? [] : ['Use zigue-zague de três pontos, largura de 4 a 4,5 mm e comprimento de 1 mm. Teste primeiro na sobra do tecido.', ...DICAS_CALCADOR_CHULEIO],
    },
    ...passosCosShort(modelo),
    {
      id: 'barras', face: 'Avesso à vista',
      titulo: 'Vinque as duas dobras da barra',
      acao: `Com o cós pronto, vista e marque a altura da barra. Vire o shorts pelo avesso, reserve ${cm(p.barra.margemTecnicaMm)} cm abaixo da marca e apare apenas a sobra. Dobre 0,5 cm para dentro e depois mais 1,5 cm. Passe a ferro.`,
      confira: 'As duas pernas ficam na mesma altura e a borda crua fica escondida na dobra.',
    },
    {
      id: 'barra-costurar', titulo: 'Costure junto à dobra de cada perna', figura: 'barras', face: 'Avesso à vista',
      acao: 'Encaixe uma perna no braço livre da máquina. Comece na costura interna e dê a volta a 1,3 cm da dobra externa da barra. Mantenha o lado oposto da perna afastado da agulha.',
      confira: 'A barra ficou plana, e a abertura da perna continua livre.',
      maquina: { cota: '1,3 cm', origem: 'dobra externa da barra', guia: 'Guie pela dobra externa. Para usar o braço livre, retire a caixa de acessórios.' },
    },
  ];
}

export function paginaDeBancadaShort({ id, modelo, briefingPngs = null, arquivosExtras = null }) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const ehIniciante = m.nivel === 'iniciante';
  const cos = {
    cos_aplicado_reto: 'Cós aplicado',
    cos_integrado: 'Cós integrado',
    cos_embutido_vala: 'Cós embutido na vala',
  }[m.construcaoCos];
  const acabamento = ehIniciante
    ? 'Costura simples com chuleado'
    : 'Costura francesa nas pernas' + (m.nivel === 'avancado' ? ' e gancho com viés Hong Kong' : '');
  const aviso = ehIniciante ? PROVA_SHORT_SIMPLES : AVISO_SHORT_FRANCESA + ' ' + SHORT_FRANCESA_DIRETA;
  const estado = modelo.statusMolde || (e.demo ? 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR' : 'PROTÓTIPO PARA PROVA FÍSICA');

  const figuras = figurasShort(modelo);
  const etapas = roteiroShortBancada(modelo);
  const videoFrancesa = m.nivel === 'intermediario' && m.construcaoCos === 'cos_aplicado_reto'
    && e.sequenciaMontagem !== 'ganchos_primeiro';
  // O acervo foi filmado com essa sequência. A tesoura fica no quadro estático,
  // junto da conferência anterior ao aparo. Os outros acabamentos usam os próprios quadros.
  if (videoFrancesa) {
    for (const etapa of etapas) etapa.videoGerado = !['francesa-conferir', 'francesa-aparar', 'barras', 'barra-costurar'].includes(etapa.id);
  }
  const etapasHtml = renderizarEtapas(etapas, ilustracaoShort, {
    fases: { corte: 'Preparar e cortar', [etapas.some(e => e.id === 'gancho-aberto') ? 'gancho-aberto' : 'montagem']: 'Montar', prova: 'Provar e ajustar', acabamento: 'Acabar' },
    tecido: e.tecido,
  });

  const imagensMedicao = briefingPngs
    ? `<figure class="croqui croqui-duplo">
        <img src="${esc(briefingPngs.emPe)}" alt="Ilustração mostrando onde medir cintura, quadril e coxa em pé.">
        <img src="${esc(briefingPngs.ganchoSentada)}" alt="Ilustração mostrando a altura vertical do gancho medida sentada.">
      </figure>`
    : '';

  const gatesHtml = (modelo.qualidade?.gates ?? []).length
    ? `<p><strong>Portões G0–G7:</strong> ${modelo.qualidade.gates.map(g => `<code>${esc(g.id)}</code>: ${esc(g.status)}`).join(' · ')}</p>`
    : '';
  const arquivosHtml = arquivosExtras
    ? `<p><strong>Arquivos técnicos:</strong> <a href="${esc(arquivosExtras.guiaPdf)}">Guia ilustrado PDF</a> · <a href="${esc(arquivosExtras.svgTecnico)}">Desenho técnico</a> · <a href="${esc(arquivosExtras.svgCorte)}">Plano de corte</a> · <a href="${esc(arquivosExtras.svgBenchmark)}">Benchmark FreeSewing</a> · <a href="${esc(arquivosExtras.kitProva)}">Kit de prova</a></p>`
    : '';

  const rodapeHtml = `
    <p>Versão <code>${esc(id)}</code> · ${esc(e.tecido)} · ${esc(m.nivelRotulo)} · Experiência: ${esc(m.experiencia)}.</p>
    <p>Quadril pronto: ${esc(String(m.quadrilMoldeCm))} cm · Coxa pronta: ${esc(String(m.coxaMoldeCm))} cm · Lateral pronta: ${esc(String(m.lateralProntaCm))} cm · Abertura antes do elástico: ${esc(String(m.aberturaAntesDoElasticoCm))} cm.</p>
    ${gatesHtml}
    ${arquivosHtml}
  `;

  return montarPaginaBancada({
    tipo: 'short',
    pranchaHtml: renderizarPranchaPecas(figuras),
    lateral: modelo.politicasReserva?.lateral,
    tituloPagina: `Short (${id}) · Guia de bancada`,
    estado,
    titulo: 'Short soltinho de tecido plano',
    subtitulo: `${cos} · ${acabamento}`,
    aviso,
    aparoFrancesa: !ehIniciante,
    linkMolde: '../01-molde-short-a4.pdf',
    imagensMedicao,
    medidas: [
      { nome: 'Abertura antes do elástico', valor: `${cm(m.aberturaAntesDoElasticoCm * 10)} cm`, linha: 'M33 17Q65 20 98 17', como: 'Passe a fita por toda a volta da linha de união do cós, com o tecido liso. Para o cós integrado, use a linha da dobra indicada no molde.', etapa: 'cos' },
      { nome: 'Comprimento pela lateral', valor: `${cm(m.lateralProntaCm * 10)} cm`, linha: 'M98 17L105 65', como: 'Meça pela lateral, do topo do cós pronto à dobra da barra.', etapa: 'barras' },
    ],
    etapasHtml,
    rodapeHtml,
  });
}
