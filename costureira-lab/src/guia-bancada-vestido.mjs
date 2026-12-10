import { ilustrarFendaVestido } from './ilustracoes-bancada.mjs';
import { quadroMargemFrancesa, quadroDasCamadas, legenda } from './quadros-de-costura.mjs';
import {
  calcularPranchaPecas,
  finalizarFrancesa,
  cm,
  esc,
  montarPaginaBancada,
  renderizarEtapas,
  renderizarPranchaPecas,
} from './guia-bancada-base.mjs';

const silhuetaVestido = 'M116 14 H144 L144 26 L220 42 L212 78 L168 68 L174 152 H86 L92 68 L48 78 L40 42 L116 26 Z';
const caminhosVestido = {
  montagem: 'M48 78 L83 70 Q92 67 92 76 L86 152 M212 78 L177 70 Q168 67 168 76 L174 152',
  prova: 'M116 24 Q130 32 144 24 M130 28 V62 M86 116 H174',
  acabamento: 'M48 78 L92 68 L86 152 M212 78 L168 68 L174 152',
  gola: 'M116 14 H144 V26 H116 Z',
  barras: 'M40 42 L48 78 M220 42 L212 78 M86 152 H174',
};

function ilustracaoVestido(id, face) {
  if (!caminhosVestido[id]) return '';
  return `<svg viewBox="0 0 260 165" aria-hidden="true" focusable="false">
    <path d="${silhuetaVestido}" fill="#e2ede6" stroke="#3c6254" stroke-width="2" stroke-linejoin="round"/>
    <path d="M116 26 H144 M130 26 V60" stroke="#3c6254" stroke-width="1.2" fill="none"/>
    <path d="${caminhosVestido[id]}" stroke="#a24c2e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke-dasharray="5 4"/>
    ${id === 'montagem' ? `<circle cx="168" cy="73" r="4" fill="#a24c2e"/><path d="M162 66l-15-14h-28" fill="none" stroke="#3c6254"/>${legenda(116, 56, 'Troca de guia', 'end')}` : ''}
    ${face ? legenda(250, 155, face, "end") : ""}
  </svg>`;
}

function figurasVestido(modelo) {
  const estilos = {
    corpo: { nome: 'Corpo inteiriço', quantidade: '1 peça (dobra ombro)', fundo: '#dce9de', tinta: '#345b48' },
    gola: { nome: 'Gola alta', quantidade: '1 tira (+4 cm reserva)', fundo: '#dce8ec', tinta: '#345765' },
    revel: { nome: 'Revel da fenda', quantidade: '1 peça', fundo: '#eadfd0', tinta: '#6b4e34' },
  };
  const itens = modelo.pecas.map(peca => {
    const cfg = estilos[peca.id] ?? { nome: peca.nome, quantidade: peca.quantidade, fundo: '#dce9de', tinta: '#345b48' };
    const dobraMarca = peca.marcas?.find(mr => mr.id === 'ombros' || mr.tipo === 'dobra');
    return {
      nome: cfg.nome,
      quantidade: cfg.quantidade,
      fundo: cfg.fundo,
      tinta: cfg.tinta,
      contorno: peca.corte,
      corteNaDobra: false,
      dobra: dobraMarca?.pontos ?? [],
    };
  });
  return calcularPranchaPecas(itens, 106, 118);
}

function roteiroVestidoBancada(modelo) {
  const p = modelo.politicasReserva;
  const m = modelo.medidas;
  const nivel = modelo.perfilNivel?.id ?? 'intermediario';
  const usaFrancesa = nivel !== 'iniciante';
  const tecido = modelo.valores?.estilo?.tecido || 'tecido plano leve a médio';

  const latProvaCm = cm(p.lateral.distanciaTotalCorteMm);
  const latFinalCm = cm(p.lateral.margemTecnicaMm);
  const sobBracoProvaCm = cm(p.sob_braco.distanciaTotalCorteMm);
  const primeiraLateral = cm(p.lateral.distanciaTotalCorteMm - 10);
  const primeiraSobBraco = cm(p.sob_braco.distanciaTotalCorteMm - 10);
  const resLatCm = cm(p.lateral.reservaAjusteMm);
  const resSobCm = cm(p.sob_braco.reservaAjusteMm);
  const resGolaCm = cm(p.gola_comprimento.reservaCorteMm ?? 40);

  return [
    {
      id: 'corte',
      titulo: 'Imprima, pré-lave e corte sem abrir a fenda ainda',
      acao: `Imprima a página 1 de molde-a4.pdf a 100% e confira o quadrado 5 × 5 cm. Pré-lave e passe o tecido (${tecido}). Posicione o corpo com a linha do ombro na dobra superior do tecido (ou dobre no meio). Corte pela linha externa (lateral ${latProvaCm} cm, sob-braço ${sobBracoProvaCm} cm, barra de prova ${cm(p.barra_prova.distanciaTotalCorteMm)} cm e gola com +${resGolaCm} cm).`,
      confira: 'Corpo inteiriço simétrico sem costura de ombro, 1 Gola alta (+4 cm nas pontas) e 1 Revel da fenda. Transfira a linha da fenda e os piques a giz SEM cortar a fenda frontal ainda.',
      comoTitulo: 'Como riscar a fenda e testar no retalho (Singer HD6805C)',
      comoPontos: [
        'Mantenha o fio alinhado à ourela; transfira o V exato da fenda frontal e os piques da cintura e sob o braço com giz ou caneta térmica testada no retalho.',
        'Teste ponto reto, chuleado e temperatura do ferro num retalho do mesmo tecido.',
      ],
    },
    {
      id: 'montagem',
      titulo: usaFrancesa ? 'Faça a primeira passada do corpo até a axila' : 'Una as laterais e a curva sob o braço',
      acao: `Junte ${usaFrancesa ? 'avesso com avesso' : 'direito com direito'}. Transfira do molde a marca sob o braço. Comece pela lateral a ${usaFrancesa ? primeiraLateral : latProvaCm} cm da borda. Ao chegar à curva, reduza a velocidade e acompanhe a linha até ${usaFrancesa ? primeiraSobBraco : sobBracoProvaCm} cm sob o braço. Repita no outro lado.`,
      confira: 'As duas curvas ficam lisas e as bocas das mangas continuam abertas.',
      quadro: ilustracaoVestido('montagem', usaFrancesa ? 'Avesso encostado no avesso' : 'Direito encostado no direito'),
      maquina: {
        guia: 'Da barra à curva, veja a troca de distância. Passe pela curva devagar.',
        guias: [
          { trecho: 'Lateral', cota: `${usaFrancesa ? primeiraLateral : latProvaCm} cm` },
          { trecho: 'Sob o braço', cota: `${usaFrancesa ? primeiraSobBraco : sobBracoProvaCm} cm` },
        ],
      },
      comoTitulo: 'Se o tecido escorregar na curva',
      comoPontos: ['Pare com a agulha no tecido e acerte as camadas. Se o encontro continuar escapando, use um alinhavo curto só naquele trecho.'],
    },
    ...(usaFrancesa ? finalizarFrancesa('montagem', 'a lateral e a curva da axila', 'Veja se falta folga onde a costura vira para a manga.', quadroMargemFrancesa) : []),
    {
      id: 'prova',
      titulo: 'Prove passagem da cabeça, braços e altura antes de cortar a fenda',
      acao: `Confira a passagem da cabeça com uma fita fechada no percurso previsto do decote (${cm(m.decoteCosturaMm)} cm) e das duas bordas da fenda. Se o decote ainda fechado permitir vestir, erga os braços e confirme a folga da cintura. Repita a prova no corpo depois de abrir a fenda e antes de fechar a gola.`,
      confira: usaFrancesa ? 'Marque a altura da barra e confirme que os braços se movem sem a costura prender a axila.' : `Se precisar ajustar, desmanche só esse trecho e use a reserva na lateral (+${resLatCm} cm) ou sob o braço (+${resSobCm} cm).`,
      comoTitulo: 'Como conferir a abertura pela fita antes de cortar',
      comoPontos: [
        'Passe a fita pela parte mais larga da cabeça sem apertar. Se prender, revise a fenda e o revel antes de cortar.',
      ],
    },
    {
      id: 'acabamento',
      titulo: usaFrancesa
        ? 'Confira a francesa pelo avesso'
        : 'Apare os excessos e chuleie as bordas',
      acao: usaFrancesa
        ? 'Passe as uniões e examine pelo avesso se toda a borda ficou dentro da segunda passada.'
        : `Depois de confirmar a prova, apare a reserva deixando ${latFinalCm} cm nas laterais e ${cm(p.sob_braco.margemTecnicaMm)} cm sob o braço. Chuleie as bordas com a tecla 6.`,
      confira: 'Curva sob o braço assentada sem puxar nem formar prega interna ao vestir.',
      comoTitulo: usaFrancesa
        ? 'Como fazer a costura francesa na curva sob o braço · Singer HD6805C'
        : 'Como reforçar a curva sob o braço e chulear · Singer HD6805C',
      comoPontos: usaFrancesa
        ? [
            'Deite a curva sobre um apoio arredondado. Assente aos poucos e confira se a dobra ficou lisa.',
            'Costure com a alavanca de velocidade reduzida na axila para manter a curva contínua.',
          ]
        : [
            'Na curva sob o braço, dê pequenos picotes de alívio apenas se a margem repuxar (sem encostar na linha de costura) e sele com Tecla 6 (4,0 × 1,0 mm).',
          ],
    },
    {
      id: 'gola', titulo: 'Costure o revel ao redor da marca da fenda',
      gestosVisuais: ['Sobreponha revel e frente, direito com direito.', 'Siga o risco de um lado do V.', 'Reduza a velocidade na ponta; suba pelo outro lado.'],
      acao: 'Sobreponha o revel ao risco da frente, direito com direito. Costure um lado do V, pare perto da ponta e suba pelo outro. Use o risco como guia.',
      confira: 'O avesso do revel está à vista. As duas linhas do V ficam separadas pelo espaço que será cortado.',
      quadro: ilustrarFendaVestido(false),
      maquina: { guia: 'Siga os dois lados do V riscado. Na ponta, reduza a velocidade.' },
    },
    {
      id: 'gola-abrir', aviso: 'Antes da tesoura, confirme a passagem da cabeça com a fita no percurso marcado e confira se o V está simétrico. Afaste as costas do vestido.', titulo: 'Corte entre as duas costuras do V',
      acao: 'Apoie a frente e o revel na mesa. Afaste as costas do vestido. Corte a frente e o revel pelo risco central do V. Pare a 1–2 mm dos pontos no fundo.',
      confira: 'A ponta da tesoura parou antes da união e os pontos continuam inteiros.',
      quadro: ilustrarFendaVestido(true),
    },
    {
      id: 'gola-virar', titulo: 'Passe o revel para o avesso pela abertura',
      acao: 'Pegue o revel pelo topo e empurre-o pela abertura. Acomode a ponta com os dedos. Assente com o ferro e experimente passar a cabeça antes de pregar a gola.',
      confira: 'O revel fica guardado pelo avesso. A ponta fica lisa e a cabeça passa sem forçar.',
      animacao: 'fenda',
    },
    {
      id: 'gola-medir', titulo: 'Marque as duas pontas da gola no decote',
      acao: 'Apoie a gola aberta na linha de união do decote, começando pelo meio das costas. Contorne até cada borda da fenda sem esticar. Marque as pontas e use a sobra de ' + resGolaCm + ' cm para acertar o comprimento.',
      confira: 'Os dois riscos da gola param nas bordas da fenda. Preserve a sobra até conferir.',
      figura: 'gola', face: 'Direito do vestido à vista',
    },
    {
      id: 'gola-pontas', aviso: 'Teste a passagem da cabeça com o revel virado e confirme as marcas da gola no decote antes de aparar as pontas.', titulo: 'Costure e desvire as pontas da gola',
      acao: 'Dobre a gola nos direitos. Costure as pontas sobre as marcas. Apare o excesso guardando 1 cm de margem, desvire e passe.',
      confira: 'As duas pontas estão fechadas. As bordas longas ainda ficam livres para prender ao decote.',
      quadro: quadroDasCamadas('gola dobrada', 'outra face da gola', 'direito', true),
      maquina: { guia: 'Siga as marcas das duas pontas da gola.' },
    },
    {
      id: 'gola-pregar', titulo: 'Costure uma borda da gola ao decote',
      leitura: { obra: 'digest', pdf: 184, observar: 'Observe a aplicação da gola em pé. Identifique a borda que vai ao decote e a que fica livre para cobrir a união. No vestido do Lab, as pontas encontram a fenda.' },
      acao: 'Coloque a borda livre da gola no decote, direito com direito. Prenda o meio das costas e as pontas na fenda. Complete com alfinetes pelo contorno e costure a 1 cm da borda.',
      confira: 'As duas pontas chegam niveladas à fenda, e a borda interna da gola está solta.',
      quadro: quadroDasCamadas('gola', 'decote', 'direito', true),
      maquina: { cota: '1 cm', guia: 'Mantenha as duas bordas juntas na guia do decote.' },
    },
    {
      id: 'gola-fechar', titulo: 'Feche a borda de dentro da gola',
      acao: 'Dobre a borda interna pelo avesso, cobrindo a primeira costura. Vire para o direito e pesponte na união da gola com o vestido.',
      confira: 'Olhe pelo avesso para verificar que o pesponto pegou toda a dobra.',
      figura: 'gola', face: 'Direito do vestido à vista', animacao: 'faixa',
      maquina: { guia: 'Siga o sulco onde a gola encontra o vestido.' },
    },
    {
      id: 'barras',
      titulo: 'Finalize as aberturas das mangas e a barra',
      acao: 'Dobre as aberturas das mangas para o avesso duas vezes (1 cm + 1 cm), passe e pesponte. Na barra inferior de prova, teste o comprimento final no espelho antes de cortar ou dobrar a barra definitiva.',
      confira: 'As duas mangas têm a mesma abertura (' + cm(m.aberturaMangaMm) + ' cm) e a barra está nivelada.',
      maquina: { cota: '2 mm', origem: 'dobra interna', guia: 'Para costurar a boca da manga, siga a dobra interna a 2 mm no braço livre.' },
      comoTitulo: 'Como costurar as mangas no braço livre · Singer HD6805C',
      comoPontos: [
        'Use o braço livre da máquina (caixa de acessórios removida) para costurar as bocas das mangas em tubo sem prender o outro lado.',
        'Vinque no ferro pelo avesso e pesponte a 2 mm da dobra interna com Menu 1 · Tecla 1 (compr. 2,5–2,8 mm).',
      ],
    },
  ];
}

export function paginaDeBancadaVestido({ id, modelo, arquivosExtras = null }) {
  const m = modelo.medidas;
  const nivel = modelo.perfilNivel?.id ?? 'intermediario';
  const usaFrancesa = nivel !== 'iniciante';
  const subtitulo = usaFrancesa
    ? 'Costura francesa nas laterais e sob o braço.'
    : 'Costura simples com chuleado (1,2 cm).';
  const estado = modelo.statusMolde || (modelo.valores?.tipo === 'demonstracao' ? 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR' : 'PROTÓTIPO PARA PROVA FÍSICA');

  const figuras = figurasVestido(modelo);
  const etapas = roteiroVestidoBancada(modelo);
  const etapasHtml = renderizarEtapas(etapas, ilustracaoVestido, { fases: { corte: 'Preparar e cortar', montagem: 'Montar', prova: 'Provar e ajustar', gola: 'Fenda e gola', barras: 'Acabar' }, tecido: modelo.valores?.estilo?.tecido ?? 'tecido plano leve a médio' });

  const gatesHtml = (modelo.qualidade?.gates ?? []).length
    ? `<p><strong>Portões G0–G7:</strong> ${modelo.qualidade.gates.map(g => `<code>${esc(g.id)}</code>: ${esc(g.status)}`).join(' · ')}</p>`
    : '';
  const arquivosHtml = arquivosExtras
    ? `<p><strong>Arquivos técnicos:</strong> <a href="${esc(arquivosExtras.checagemMd)}">Checagem e medidas</a> · <a href="${esc(arquivosExtras.svgCorpo)}">Molde corpo SVG</a> · <a href="${esc(arquivosExtras.svgDetalhes)}">Molde gola/fenda SVG</a>${arquivosExtras.kitPdf ? ` · <a href="${esc(arquivosExtras.kitPdf)}">Kit PDF</a>` : ''}</p>`
    : '';

  const rodapeHtml = `
    <p>Versão <code>${esc(id)}</code> · ${esc(modelo.perfilNivel?.rotuloCompleto ?? nivel)} · Experiência: ${esc(modelo.experienciaPerfil?.id ?? 'iniciante')}.</p>
    <p>Decote: ${esc(cm(m.decoteCosturaMm))} cm · Gola acabada: ${esc(cm(m.golaAcabadaMm))} cm · Fenda: ${esc(cm(m.fendaMm))} cm · Abertura manga: ${esc(cm(m.aberturaMangaMm))} cm.</p>
    ${gatesHtml}
    ${arquivosHtml}
  `;

  return montarPaginaBancada({
    tipo: 'vestido',
    pranchaHtml: renderizarPranchaPecas(figuras),
    lateral: modelo.politicasReserva?.lateral, aparoFrancesa: usaFrancesa,
    aviso: 'Mantenha a fenda marcada a giz até conferir a passagem da cabeça com a fita. Volte a provar antes de fechar a gola.',
    tituloPagina: `Vestido (${id}) · Guia de bancada`,
    estado,
    titulo: 'Vestido midi de gola alta',
    subtitulo,
    linkMolde: '../molde-a4.pdf',
    medidas: [
      { nome: 'Fenda da frente', valor: `${cm(m.fendaMm)} cm`, linha: 'M65 16V41', como: 'Siga o centro da frente, da borda crua do decote até a ponta marcada da abertura.', etapa: 'gola' },
      { nome: 'Volta do decote', valor: `${cm(m.decoteCosturaMm)} cm`, linha: 'M54 16Q65 26 75 16', como: 'Com a peça aberta, apoie a fita sobre a linha onde a gola será costurada, seguindo a curva de um lado da fenda até o outro.', etapa: 'gola' },
    ],
    etapasHtml,
    rodapeHtml,
  });
}
