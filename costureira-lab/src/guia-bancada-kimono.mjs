import { ilustrarMangaKimono } from './ilustracoes-bancada.mjs';
import { quadroMargemFrancesa, quadroDasCamadas, quadroDeCostura, tecido, legenda } from './quadros-de-costura.mjs';
import { cm, esc, finalizarFrancesa, montarPaginaBancada, renderizarEtapas, renderizarPranchaPecas } from './guia-bancada-base.mjs';
import { pranchaPecasKimono } from './prancha-pecas-kimono.mjs';

const FONTE_FRANCESA = 'https://blog.closetcorepatterns.com/how-to-sew-a-french-seam-with-video/';

const silhueta = 'M112 24 Q130 39 148 24 L174 32 L231 60 L213 95 L177 78 L177 145 H83 V78 L47 95 L29 60 L86 32 Z';
const caminhos = {
  ombros: 'M112 24 L86 32 M148 24 L174 32',
  mangas: 'M86 32 L83 78 M174 32 L177 78',
  laterais: 'M47 95 L83 78 V145 M213 95 L177 78 V145',
  barras: 'M47 95 L29 60 M213 95 L231 60 M83 145 H177',
  faixa: 'M121 143 V37 Q130 30 139 37 V143',
};

function ilustracao(id, face) {
  if (!caminhos[id]) return '';
  return `<svg viewBox="0 0 260 165" aria-hidden="true" focusable="false">
    <path d="${silhueta}" fill="#e2ede6" stroke="#3c6254" stroke-width="2" stroke-linejoin="round"/>
    <path d="M125 38 V145 M135 38 V145" stroke="#3c6254" stroke-width="1.2" fill="none"/>
    <path d="${caminhos[id]}" stroke="#a24c2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="5 4"/>
    ${face ? legenda(250, 155, face, "end") : ""}
  </svg>`;
}

function quadroProvaKimono(ehRobe) {
  return quadroDeCostura('Confira a abertura frontal, a axila, os punhos e a barra do kimono antes de aplicar a faixa.',
    tecido('M154 28L120 33L27 68L47 110L107 85V157H168V43Z') +
    tecido('M206 28L240 33L333 68L313 110L253 85V157H192V43Z') +
    '<path d="M106 86L79 122M312 109l16 11M180 58v87m-5-4 5 4 5-4" stroke="#315648" fill="none"/>' +
    legenda(60, 138, 'Axila') + legenda(345, 136, 'Punho', 'end') +
    legenda(180, 18, ehRobe ? 'Confira o transpasse' : 'Abertura frontal', 'middle') +
    legenda(180, 182, 'Marque a altura da barra', 'middle'), 196);
}

function roteiro(modelo) {
  const e = modelo.entradas ?? {};
  const m = modelo.medidas ?? {};
  const p = modelo.politicasReserva;
  const usaFrancesa = modelo.perfilNivel?.usaFrancesa !== false && p.lateral.margemTecnicaMm >= 15;
  const temReservaEstrutural = p.lateral.reservaAjusteMm > 0 || p.ombro.reservaAjusteMm > 0 || p.barra_e_punho.reservaAjusteMm > 0;
  const fendaCm = Number(e.fendaLateralCm ?? 0);
  const incluirBolsos = Boolean(e.incluirBolsos);
  const incluirFaixaCintura = Boolean(e.incluirFaixaCintura);
  const ehRobe = e.estilo === 'robe_transpassado';
  const tecido = e.tecido || 'viscose fluida (tecido plano)';

  const distanciaInicial = politica => cm(politica.distanciaTotalCorteMm - (usaFrancesa ? 10 : 0));
  const tecnicaReta = politica => usaFrancesa
    ? `Avesso com avesso, faça a primeira passada a ${distanciaInicial(politica)} cm da borda.`
    : `Direito com direito, costure a ${distanciaInicial(politica)} cm da borda. Guarde a sobra até a prova.`;
  const maquinaReta = politica => ({
    ponto: 'Reto central · tecla 1 · 2,2–2,4 mm', cota: `${distanciaInicial(politica)} cm`,
    guia: usaFrancesa ? `Primeira passada a ${distanciaInicial(politica)} cm da borda crua.` : `Costure a ${distanciaInicial(politica)} cm da borda crua.`,
  });

  const cavaCm = cm(p.cava_drop.margemTecnicaMm);
  const aparoCava = p.cava_drop.margemTecnicaMm >= 15
    ? ' Em viscose muito fina, você pode aparar o excesso para 1 cm antes de chulear as duas bordas juntas.'
    : '';
  const notaReservaCorte = temReservaEstrutural
    ? ` Esta versão inclui reservas extras (+${cm(p.lateral.reservaAjusteMm)} cm na lateral/sob-manga, +${cm(p.ombro.reservaAjusteMm)} cm no ombro e +${cm(p.barra_e_punho.reservaAjusteMm)} cm na barra). Se houver dúvida de caimento numa união francesa, prenda o trecho com alfinetes de segurança na linha final e confira antes de aparar.`
    : '';
  const notaFenda = fendaCm > 0
    ? ` Pare a costura lateral ${cm(fendaCm * 10)} cm antes da barra na marca da fenda lateral e reforce o arremate.`
    : '';
  const notaBarrasFenda = fendaCm > 0
    ? ' Faça primeiro a bainha estreita nas aberturas da fenda lateral antes de dobrar a barra inferior.'
    : '';
  const notaExtrasFaixa = [
    incluirBolsos ? 'Após aprovar a altura no espelho, dobre a boca dos bolsos (2,5 cm) e pesponte os bolsos chapados nas frentes.' : null,
    incluirFaixaCintura ? 'Monte a faixa de amarrar (emenda no centro, costura longitudinal e desviramento) e prenda os passantes nas costuras laterais.' : null,
  ].filter(Boolean).join(' ');

  return [
    {
      id: 'corte',
      leitura: { obra: 'shaeffer', pdf: 85, observar: 'Se o seu kimono for de viscose, observe o que acontece num retalho do mesmo tecido. Veja se a agulha pula algum ponto. Teste o ferro pelo avesso e confira se a temperatura deixou brilho ou marca antes de passá-lo na peça.' },
      titulo: 'Imprima e prepare o corte',
      acao: `Imprima a primeira folha em A4 a 100% e meça o quadrado de 5 × 5 cm antes de imprimir as demais. Monte as folhas pelas letras. Para cortar (${tecido}), use tecido pré-lavado, seco à sombra e passado do avesso.${notaReservaCorte}`,
      confira: `Costas na dobra, duas frentes espelhadas${ehRobe ? ' (com transpasse)' : ''}, duas mangas espelhadas e duas metades da faixa${incluirBolsos ? ', mais 2 bolsos' : ''}${incluirFaixaCintura ? ' e 2 metades do cinto' : ''}. Alinhe as setas do fio com a ourela. A linha externa já inclui as margens. Transfira os piques a giz.`,
      comoTitulo: 'Como preparar, riscar e testar no retalho (Singer HD6805C)',
      comoPontos: [
        'Mantenha a seta do fio paralela à ourela em todas as peças e posicione as costas exatamente sobre a dobra do tecido.',
        'Em tecidos fluidos como viscose, prefira pesos de corte ou alfinetes finos dentro da margem; marque os piques com giz ou caneta térmica testada no retalho (evite picotes fundos com a tesoura).',
        'Teste antes num retalho de 15 × 15 cm: Menu 1 · Tecla 1 (compr. 2,2–2,5 mm, tensão 4), Tecla 6 (Zigue-Zague 3 Pontinhos 4,0 × 1,0 mm) e temperatura do ferro pelo avesso.',
      ],
    },
    {
      id: 'ombros',
      titulo: 'Una os ombros',
      gestosVisuais: [`Sobreponha frente e costas em cada ombro. ${usaFrancesa ? 'Avesso com avesso.' : 'Direito com direito.'}`, 'Siga do decote à ponta do ombro.', tecnicaReta(p.ombro)],
      acao: `Sobreponha uma frente às costas em cada ombro. Comece no decote e siga até a ponta do ombro. ${tecnicaReta(p.ombro)}`,
      maquina: maquinaReta(p.ombro),
      confira: usaFrancesa
        ? 'As duas frentes se ligam às costas e abrem sem torcer. As bordas ainda estão à vista.'
        : 'Ombros alinhados no encontro do decote e bordas cruas planas.',
      comoTitulo: 'Como costurar os ombros · Singer HD6805C',
      comoPontos: [
        'Menu 1 · Tecla 1 (Ponto Reto Central), sapatilha T, comprimento 2,2–2,4 mm, tensão 4 e pressão do calcador aliviada levemente em viscose fina.',
        'Passe a linha superior por baixo da sapatilha T deixando 15 a 20 cm livres para trás e segure as duas pontas nos 2 primeiros pontos para a chapa não engolir o tecido; dê 2–3 pontos de retrocesso no início e no fim.',
        usaFrancesa
          ? 'Se uma frente ficar mais alta na junção do decote, acerte o encontro antes de aparar.'
          : 'Depois de provar, sele as bordas juntas com Tecla 6 (4,0 × 1,0 mm) e passe a margem para as costas.',
      ],
    },
    ...(usaFrancesa ? finalizarFrancesa('ombros', 'os ombros', 'Confira o encontro no decote e o comprimento dos dois ombros.', quadroMargemFrancesa) : []),
    {
      id: 'mangas',
      aviso: 'Antes de aparar ou chulear a cava, abra o corpo pelo direito e confira a cabeça da manga e o encontro na axila.',
      titulo: 'Aplique as mangas com o corpo aberto',
      quadro: ilustrarMangaKimono(cavaCm),
      acao: `Abra o corpo na mesa. Junte manga e cava direito com direito, alinhando o centro da manga com a costura do ombro e as pontas com a axila (1 pique Frente, 2 piques Costas). Costure a ${cavaCm} cm da borda.${aparoCava} Abra pelo direito e confira a curva antes de acabar. Se a união estiver lisa, chuleie as duas bordas juntas e passe a margem para a manga.`,
      maquina: { cota: `${cavaCm} cm`, guia: 'Alongue o encaixe sobre a mesa. Ao costurar, mantenha as duas bordas juntas na guia da cava.' },
      confira: 'A cabeça da manga ficou lisa sem preguinhas e os piques da axila casaram. Se o tecido deslizar junto à axila, alinhave só esse trecho antes de costurar.',
      comoTitulo: 'Como costurar a manga e chulear · Singer HD6805C',
      comoPontos: [
        'Trave primeiro o centro da manga na costura do ombro e as duas pontas da axila, depois preencha o meio com alfinetes perpendiculares (cabeça para fora) e retire cada alfinete 1 cm antes da agulha.',
        'Use a alavanca de velocidade mais baixa para manter a guia exata da borda na chapa e não puxe a manga (deixe os dentes da máquina conduzirem).',
        'Para chulear as duas camadas juntas na cava, use Menu 1 · Tecla 6 (Zigue-Zague 3 Pontinhos · larg. 4,0–4,5 mm · compr. 1,0 mm) — ele mantém a viscose plana sem enrolar a borda.',
      ],
    },
    {
      id: 'laterais',
      titulo: 'Feche cada lado, do punho à barra',
      acao: `Case as costuras da cava na axila.${notaFenda} Costure do punho até a barra${fendaCm > 0 ? ' ou até a marca da fenda' : ''}. ${tecnicaReta(p.lateral)}`,
      maquina: maquinaReta(p.lateral),
      confira: 'As costuras da cava se encontram na axila sem degrau, e a boca da manga continua aberta.',
      comoTitulo: 'Como atravessar a axila e fechar a lateral · Singer HD6805C',
      comoPontos: [
        'Tombe a margem da cava para o lado da manga e trave o encontro exato na axila (se o tecido escorregar, dê um alinhavo rápido à mão de 3 cm ao redor da cruz antes de ir à máquina).',
        'Ao subir na emenda da axila, ative o Botão 11 (Parada da Agulha Embaixo) se precisar ajustar o alinhamento e use o botão de trava horizontal da sapatilha T para atravessar o degrau sem empinar.',
        usaFrancesa
          ? 'Se formou uma prega no encontro, solte só esse trecho antes de aparar.'
          : 'Depois da prova, sele as bordas com a Tecla 6 e assente a axila com o ferro.',
      ],
    },
    ...(usaFrancesa ? finalizarFrancesa('laterais', 'as laterais e as axilas', 'Teste a folga do lado onde o tecido repuxa ao erguer o braço.', quadroMargemFrancesa) : []),
    {
      id: 'prova',
      quadro: quadroProvaKimono(ehRobe),
      titulo: usaFrancesa ? 'Prove com as francesas fechadas, antes de fazer as barras' : 'Prove antes de acabar as laterais e fazer as barras',
      acao: `Vista o protótipo sobre uma blusa básica e erga e cruze os braços. Confira ombros, axila, abertura frontal${ehRobe ? ' (transpasse)' : ''} e comprimento. Marque onde devem terminar a barra e os punhos.`,
      confira: usaFrancesa
        ? 'Cruze e erga os braços. Veja se a axila prende e marque a altura da barra com o corpo em pé.'
        : 'Se precisar de ajuste, desmanche apenas onde repuxou. Após conferir, chuleie as bordas simples com a tecla 6.',
      comoTitulo: 'Como provar e corrigir sem estragar o tecido',
      comoPontos: [
        'Teste em pé, abraçando os ombros, erguendo os braços e sentada; marque a altura desejada na barra e nos punhos com giz ou alfinete horizontal seguro.',
        'Se precisar desmanchar algum trecho de ponto reto ou alinhavo, puxe primeiro a linha da bobina (avesso) em trechos curtos para não puxar fios da viscose.',
      ],
    },
    {
      id: 'barras',
      titulo: 'Faça as barras',
      acao: `${notaBarrasFenda}Dobre a barra e os punhos para o avesso duas vezes, ${cm(p.barra_e_punho.margemTecnicaMm / 2)} cm por vez. Passe e pesponte perto da borda interna da dobra.`,
      confira: 'Os dois punhos ficaram na mesma altura e a barra está nivelada nas pontas da frente.',
      maquina: { cota: '2 mm', origem: 'dobra interna', guia: 'Pesponte a cerca de 2 mm da dobra interna, com a dobra à vista.' },
      comoTitulo: 'Como costurar barras e punhos · Singer HD6805C',
      comoPontos: [
        'Deslize a caixa de acessórios da máquina para fora para usar o braço livre nos punhos estreitos sem costurar o outro lado por acidente.',
        'Vinque as duas dobras de 1 cm no ferro pelo avesso antes de ir para a máquina; se a viscose escorregar na curva frontal, alinhave à mão (pontos de 6–8 mm) a 5 mm da dobra.',
        'Use Menu 1 · Tecla 1 com comprimento um pouco maior (2,5–2,8 mm) pespontando a ~2 mm da borda interna da dobra.',
      ],
    },
    {
      id: 'faixa', titulo: 'Una as duas partes da faixa',
      acao: 'Ponha as pontas do centro das costas direito com direito. Costure a ' + cm(p.faixa_frontal_comprimento.margemTecnicaMm) + ' cm da borda e abra as margens com o ferro.',
      confira: 'Você tem uma faixa contínua, com a costura de união no meio.',
      quadro: quadroDasCamadas('uma metade da faixa', 'outra metade', 'direito', true),
      maquina: { cota: cm(p.faixa_frontal_comprimento.margemTecnicaMm) + ' cm', guia: 'Use a guia a partir da borda crua das pontas.' },
    },
    {
      id: 'faixa-medir', titulo: 'Marque as pontas sobre o kimono',
      acao: 'Prenda a união da faixa no centro do decote de trás. Siga pela frente até a barra, sem esticar. Faça o mesmo do outro lado. Marque onde cada ponta encontra a barra pronta.',
      confira: 'As marcas da faixa terminam na mesma altura das barras. Guarde a sobra até conferir.',
      figura: 'faixa', face: 'Direito do kimono à vista',
    },
    {
      id: 'faixa-pontas', aviso: 'Confira as marcas das duas pontas sobre a abertura do kimono antes de tirar o excesso.', titulo: 'Feche e desvire as pontas da faixa',
      acao: 'Dobre as pontas direito com direito e costure sobre as marcas. Corte o excesso deixando 1 cm de margem. Alivie só o cantinho em diagonal e vire a ponta pelo direito.',
      confira: 'Os cantos da faixa ficam planos e as bordas longas continuam soltas.',
      quadro: quadroDasCamadas('frente da faixa', 'dobra de trás', 'direito', true),
      maquina: { guia: 'Siga o risco que marcou a altura da barra.' },
    },
    {
      id: 'faixa-pregar', titulo: 'Costure uma borda longa da faixa à abertura',
      acao: 'Alfinete a faixa sobre o kimono, com os direitos juntos. Case o centro das costas, os ombros e as pontas. Costure a ' + cm(p.decote_frente.margemTecnicaMm) + ' cm da borda alinhada.',
      confira: 'A faixa acompanha o decote sem repuxar e uma borda longa ficou livre por dentro.',
      quadro: quadroDasCamadas('faixa', 'kimono', 'direito', true),
      maquina: { cota: cm(p.decote_frente.margemTecnicaMm) + ' cm', guia: 'Use a distância a partir da borda crua do decote.' },
    },
    {
      id: 'faixa-embutir', titulo: 'Cubra a costura e pesponte pelo direito',
      acao: 'Dobre a borda livre da faixa para o avesso até cobrir a linha de união. Prenda e vire para o direito. Pesponte no sulco dessa união.' + (notaExtrasFaixa ? ' ' + notaExtrasFaixa : ''),
      confira: 'Pelo avesso, a costura prendeu a dobra inteira. As pontas da faixa ficam rentes à barra.',
      figura: 'faixa', face: 'Direito do kimono à vista', animacao: 'faixa',
      maquina: { guia: 'Siga o sulco da costura que une a faixa ao corpo.' },
    },
  ];
}

export function paginaDeBancadaKimono({
  id,
  modelo,
  origemAnterior = null,
  croquiSrc = null,
  linkMolde = '../01-molde-kimono-a4.pdf',
  arquivosExtras = null,
  estadoRotulo = null,
}) {
  const e = modelo.entradas ?? {};
  const m = modelo.medidas ?? {};
  const p = modelo.politicasReserva;
  const ehRobe = e.estilo === 'robe_transpassado';
  const usaFrancesa = modelo.perfilNivel?.usaFrancesa !== false && p.lateral.margemTecnicaMm >= 15;
  const tituloPeca = ehRobe ? 'Kimono robe transpassado' : 'Kimono aberto';
  const subtituloTecnica = usaFrancesa
    ? 'Costura francesa nos ombros e do punho à barra.'
    : 'Costura simples com chuleado nos ombros e do punho à barra.';
  const estado = estadoRotulo
    || modelo.statusMolde
    || (e.demo ? 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR' : 'PROTÓTIPO PARA PROVA FÍSICA (G6) · AGUARDANDO PROVA NO CORPO (G7)');

  const etapas = roteiro(modelo);

  const gatesHtml = (modelo.qualidade?.gates ?? []).length
    ? `<p><strong>Portões G0–G7:</strong> ${(modelo.qualidade.gates).map(g => `<code>${esc(g.id)}</code>: ${esc(g.status)}`).join(' · ')}</p>`
    : '';
  const arquivosHtml = arquivosExtras
    ? `<p><strong>Arquivos técnicos:</strong> <a href="${esc(arquivosExtras.guiaPdf)}">Guia ilustrado PDF</a> · <a href="${esc(arquivosExtras.svgTecnico)}">Desenho técnico</a> · <a href="${esc(arquivosExtras.svgCorte)}">Plano de corte</a> · <a href="${esc(arquivosExtras.svgBenchmark)}">Benchmark FreeSewing</a> · <a href="${esc(arquivosExtras.kitProva)}">Kit de prova</a></p>`
    : '';

  return montarPaginaBancada({
    tipo: 'kimono',
    tituloPagina: `${tituloPeca} (${id}) · Guia de bancada`,
    titulo: tituloPeca, subtitulo: subtituloTecnica, estado, linkMolde, lateral: p.lateral, aparoFrancesa: usaFrancesa,
    aviso: usaFrancesa ? 'Confira ombros e laterais antes de aparar a francesa. Na prova seguinte, marque as alturas da barra e dos punhos.' : 'Vista com as laterais em ponto reto antes de chulear e marcar a barra.',
    croquiHtml: croquiSrc ? `<figure class="croqui"><img src="${esc(croquiSrc)}" alt="Mulher vestindo o kimono de frente, de costas e com os braços abertos."></figure>` : undefined,
    pranchaHtml: renderizarPranchaPecas(pranchaPecasKimono(modelo.pecas, 106, 118)),
    medidas: [
      { nome: 'Comprimento do kimono', valor: `${cm(m.comprimentoCm * 10)} cm`, linha: 'M53 14V106', como: 'Meça do ponto alto junto ao decote até a barra, com a peça pendurada e a faixa sem puxar.', etapa: 'prova' },
      { nome: 'Comprimento da faixa frontal', linha: 'M52 106V35Q52 12 65 12Q78 12 78 35V106', como: 'Passe a fita pela linha de união, da barra de uma frente até a outra, contornando o decote pelas costas. Marque a tira sobre a peça montada.', etapa: 'faixa' },
    ],
    etapasHtml: renderizarEtapas(etapas, ilustracao, { fases: { corte: 'Preparar e cortar', ombros: 'Montar', prova: 'Provar e ajustar', barras: 'Barras e faixa' }, tecido: e.tecido || 'viscose fluida (tecido plano)' }),
    rodapeHtml: `
    <p>${origemAnterior ? `Revisão do v-${esc(origemAnterior)} (versão <code>${esc(id)}</code>). ` : `Versão <code>${esc(id)}</code>. `}${esc(e.tecido || 'Viscose plana')}, ${ehRobe ? 'robe transpassado' : 'cardigã aberto'} com faixa frontal contínua. Ombros/laterais: ${usaFrancesa ? 'costura francesa (1,5 cm)' : 'costura simples (1,0 cm) + Tecla 6'}. Cava: ${cm(p.cava_drop.margemTecnicaMm)} cm com ponto reto e chuleado para limitar o volume na axila.</p>
    <p>As sobras ficam nas pontas da faixa, ${cm(p.faixa_frontal_comprimento.reservaCorteMm / 2)} cm por lado, para medir na peça montada. Consumo estimado: ~${esc(String(modelo.planoCorte?.consumoRecomendadoM ?? '-'))} m (${esc(String(modelo.planoCorte?.larguraUtilTecidoCm ?? 140))} cm úteis). Volta pronta c/ faixa: ${esc(String(m.voltaTotalComFaixaCm ?? '-'))} cm.</p>
    ${gatesHtml}
    ${arquivosHtml}
    <p><a href="${FONTE_FRANCESA}">Referência técnica da costura francesa</a></p>

    `,
  });
}
