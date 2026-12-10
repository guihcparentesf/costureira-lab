export const FONTES_ATELIE = Object.freeze({
  singer: { nome: 'Manual Singer HD6805C · pp. 13–19 e 35–38', url: 'https://svpworldwide.widen.net/content/fx2vrqbuia/pdf/HD6800C_PT.pdf?u=cko5pg#page=13' },
  agulhas: { nome: 'Guia de agulhas Schmetz', url: 'https://www.schmetzneedles.com/blogs/blog/needle-fabric-recommendations' },
  recuperacao: { nome: 'Seamwork · Elasticidade e recuperação', url: 'https://www.seamwork.com/fabric-guides/guide-to-shopping-knits' },
  francesa: { nome: 'University of Kentucky · FCS2-304, p. 3', url: 'https://publications.mgcafe.uky.edu/sites/publications.ca.uky.edu/files/fcs2304.pdf#page=3' },
  ziguezague: { nome: 'Utah State University · Zig Zag Seam Finish', url: 'https://extension.usu.edu/sewing/files/sewing_skills.pdf#page=37' },
  hongkong: { nome: 'Seamwork · Acabamento Hong Kong', url: 'https://www.seamwork.com/sewing-tutorials/sewing-specifics-5' },
  barra: { nome: 'Scandinavian Academy of Fashion Design · Barra dupla', url: 'https://hub.safd.dk/technique/double-fold-hem/' },
  revel: { nome: 'Seamwork · Pesponto de assentamento', url: 'https://www.seamwork.com/sewing-tutorials/understitching' },
  ziper: { nome: 'Singer · Aplicação de zíper invisível', url: 'https://singerco.co.nz/howto/how-to-insert-an-invisible-zipper/' },
});

export const ACABAMENTOS_ATELIE = Object.freeze([
  {
    id: 'francesa', nome: 'Costura francesa', parte: 'Margens internas',
    escolha: 'Tecidos planos leves, uniões retas ou de curva suave.',
    limite: 'Em curva apertada, área espessa ou ajuste pendente, teste uma união simples com margens separadas. Preserve a reserva de prova.',
    gestos: ['Comece com os avessos juntos. Costure pela guia a partir da borda crua.', 'Confira a união e o ajuste aplicável. Só então apare conforme o molde.', 'Vire com os direitos juntos e costure pela guia a partir da dobra.'],
    confira: 'Abra o retalho. Toda a borda crua fica guardada dentro da costura.',
    figura: 'francesa', fonte: FONTES_ATELIE.francesa,
  },
  {
    id: 'ziguezague', nome: 'Chuleio em zigue-zague', parte: 'Margens internas',
    escolha: 'União simples, quando as margens precisam abrir ou o tecido aceita o ponto sem enrolar.',
    limite: 'Teste as margens separadamente. Se a borda enrolar, compare o zigue-zague de três pontinhos ou um acabamento envolvente.',
    gestos: ['Separe as duas margens após a união.', 'Guie uma borda crua sob a sapatilha. Teste se o ponto pega tecido e envolve a beirada.', 'Repita na outra margem se a construção pedir margens abertas.'],
    confira: 'A borda fica plana, presa pelos pontos e com a linha de união preservada.',
    figura: 'ziguezague', fonte: FONTES_ATELIE.ziguezague,
  },
  {
    id: 'hongkong', nome: 'Margem com viés Hong Kong', parte: 'Margens internas',
    escolha: 'Casacos e saias sem forro em tecidos planos quando a parte interna fica visível.',
    limite: 'Use viés leve e compare o volume no encontro com outras costuras.',
    gestos: ['Abra a união e trabalhe cada margem separada.', 'Costure o direito do viés na margem e envolva a borda com a tira.', 'Costure no sulco da primeira linha. A borda traseira do viés fica estendida, sem nova dobra.'],
    confira: 'A borda do tecido principal fica coberta. O viés fica preso no avesso da margem.',
    figura: 'hongkong', fonte: FONTES_ATELIE.hongkong,
  },
  {
    id: 'barra-dupla', nome: 'Barra de dobra dupla', parte: 'Barras',
    escolha: 'Barras retas ou pouco curvas em tecido com volume moderado.',
    limite: 'Em barra muito evasê, use as larguras do molde e teste sobra na dobra. Se houver ondulação, considere barra mais estreita ou revel.',
    gestos: ['Dobre a borda crua para o avesso e assente o vinco.', 'Dobre novamente, na largura do molde, e confira o comprimento.', 'Costure junto à dobra interna. Confira direito e avesso.'],
    confira: 'Sem borda crua, pregas ou variação de largura.',
    figura: 'barra', fonte: FONTES_ATELIE.barra,
  },
  {
    id: 'revel', nome: 'Revel assentado por dentro', parte: 'Decotes e cavas',
    escolha: 'Decotes e cavas em tecido plano quando a borda precisa manter forma sem pesponto à vista.',
    limite: 'Apare e pique somente onde a construção pedir, depois da conferência. Em cantos de acesso limitado, pesponte até onde a sapatilha alcança com controle.',
    gestos: ['Una direito com direito seguindo a linha do molde.', 'Leve as margens para o lado do revel. Costure revel e margens, com o corpo da roupa livre.', 'Vire para o avesso e assente com o ferro ensaiado no retalho.'],
    confira: 'O revel fica escondido e o pesponto aparece só por dentro.',
    figura: 'revel', fonte: FONTES_ATELIE.revel,
  },
  {
    id: 'ziper-invisivel', nome: 'Zíper invisível', parte: 'Fechos',
    escolha: 'Fecho embutido em saias e vestidos de tecido plano, quando a construção mantém acesso às margens.',
    limite: 'Use sapatilha para zíper invisível compatível. Teste a junção com o cós e preserve o acesso antes de fechar a costura abaixo do zíper.',
    gestos: ['Abra o zíper e prenda as fitas direito com direito nas bordas da abertura.', 'Passe a espiral pelos canais da sapatilha. Costure ao lado dos dentes.', 'Feche o zíper e confira o encontro. Feche a parte da costura abaixo da abertura conforme o molde.'],
    confira: 'A costura continua alinhada pelo direito e o cursor corre livre.',
    figura: 'ziper', fonte: FONTES_ATELIE.ziper,
  },
]);

export const TECIDOS_ESTUDO = Object.freeze([
  {
    nome: 'Tricoline', estrutura: 'plano', perfil: 'Estável · boa para aprender',
    agulha: 'Universal 75/11–80/12 como ponto de partida',
    cuidado: 'Confirme composição e etiqueta. Compare o vinco e a transparência.',
    ensaio: 'Dobre o retalho e meça a largura da dobra após esfriar.',
    usos: 'Camisa, saia com corpo, cós e retalho de treino.', trama: 'tricoline',
  },
  {
    nome: 'Viscose plana', estrutura: 'plano', perfil: 'Fluida · pode deslocar',
    agulha: 'Universal fina ou Microtex fina se o teste pedir',
    cuidado: 'Apoie todo o pano na mesa e assente o ferro sem arrastar.',
    ensaio: 'Risque as pontas de duas camadas e confira se coincidem depois de costurar.',
    usos: 'Blusa fluida, kimono leve, saia com movimento.', trama: 'viscose',
  },
  {
    nome: 'Linho', estrutura: 'plano', perfil: 'Corpo variável · pode desfiar',
    agulha: 'Universal 80/12 como ponto de partida',
    cuidado: 'Compare misturas pelo toque, pela borda e pelo caimento.',
    ensaio: 'Esfregue de leve uma borda cortada e veja quanto ela desfia. Teste uma margem acabada.',
    usos: 'Saia evasê, calça leve, camisa ou colete conforme o peso.', trama: 'linho',
  },
  {
    nome: 'Crepe', estrutura: 'confirmar', perfil: 'Relevo · depende da fibra e da estrutura',
    agulha: 'Se for plano, comece com Universal ou Microtex fina conforme o peso',
    cuidado: 'Compare a textura do direito antes e depois do teste de ferro no avesso.',
    ensaio: 'Verifique se estica e se volta à forma. Observe se o ferro tira o relevo.',
    usos: 'Blusa ou vestido conforme estrutura, opacidade e queda.', trama: 'crepe',
  },
  {
    nome: 'Musseline', estrutura: 'confirmar', perfil: 'Leve e transparente · tende a se mover',
    agulha: 'Em tecido plano leve, Universal ou Microtex 60/8–70/10 em retalho',
    cuidado: 'Apoie o pano inteiro e confira se a agulha deixa furos visíveis.',
    ensaio: 'Segure contra a luz. Compare uma costura francesa e a borda dupla estreita.',
    usos: 'Sobrecamada, manga leve, saia com forro compatível.', trama: 'musseline',
  },
  {
    nome: 'Sarja / gabardine', estrutura: 'plano', perfil: 'Diagonal visível · pode ser encorpada',
    agulha: 'Universal ou Jeans conforme densidade',
    cuidado: 'Confirme se há elastano e mantenha o sentido das partes conforme o molde.',
    ensaio: 'Reproduza um cruzamento com o mesmo número de camadas previsto.',
    usos: 'Calça, saia estruturada, colete, casaco leve.', trama: 'sarja',
  },
  {
    nome: 'Cetim', estrutura: 'confirmar', perfil: 'Liso · pode escorregar e marcar',
    agulha: 'Em cetim plano leve, compare Microtex fina no retalho',
    cuidado: 'Confirme a fibra. Teste marcas de agulha, calor e deslocamento.',
    ensaio: 'Sobreponha duas camadas e observe se deslizam quando levanta a mão.',
    usos: 'Vestido fluido ou forro conforme peso e estrutura.', trama: 'cetim',
  },
  {
    nome: 'Jeans', estrutura: 'plano', perfil: 'Espesso · cruzamentos volumosos',
    agulha: 'Jeans conforme espessura e manual',
    cuidado: 'Teste a sapatilha em um cruzamento sem forçar a máquina.',
    ensaio: 'Compare o ponto num trecho plano e na passagem por uma emenda.',
    usos: 'Saia estruturada, casaco e calça conforme elasticidade.', trama: 'jeans',
  },
  {
    nome: 'Moletom', estrutura: 'malha', perfil: 'Volume e recuperação variáveis',
    agulha: 'Jersey ou Stretch conforme amostra',
    cuidado: 'Se tiver felpa, confira o sentido e o volume nas costuras.',
    ensaio: 'Estique em dois sentidos e compare quanto recupera após soltar.',
    usos: 'Casaco casual, calça e blusa para molde de malha.', trama: 'moletom',
  },
  {
    nome: 'Meia malha / ribana', estrutura: 'malha', perfil: 'Elástica · recuperação importa',
    agulha: 'Jersey ou Stretch conforme amostra',
    cuidado: 'Use molde feito para a elasticidade observada.',
    ensaio: 'Costure uma sobra e estique no sentido de uso. Observe ondulação e linha rompida.',
    usos: 'Camiseta, acabamento de gola ou punho conforme a recuperação.', trama: 'malha',
  },
  {
    nome: 'Organza', estrutura: 'plano', perfil: 'Transparente · leve com armação',
    agulha: 'Universal ou Microtex 60/8–70/10 em retalho',
    cuidado: 'Confira marca de ferro e furos dentro da margem.',
    ensaio: 'Compare uma margem simples e uma francesa contra a luz.',
    usos: 'Camada de volume ou detalhe, quando o molde prevê sustentação.', trama: 'organza',
  },
  {
    nome: 'Lã de alfaiataria', estrutura: 'confirmar', perfil: 'Caimento e espessura variam',
    agulha: 'Em lã plana, Universal conforme peso e linha',
    cuidado: 'Confirme composição, estrutura e cuidado antes de usar ferro ou vapor.',
    ensaio: 'Vire uma área já prensada para o direito e compare brilho com uma área intacta.',
    usos: 'Saia social, calça ou blazer conforme peso e caimento.', trama: 'la',
  },
]);

export const DIAGNOSTICOS_BANCADA = Object.freeze([
  {
    id: 'laco', nome: 'Laçadas ou ninho de linha', icone: 'falhas',
    observe: 'Confira em qual face aparece a laçada.',
    hipoteses: ['Laçadas embaixo podem vir da passagem superior.', 'Laçadas em cima podem vir da bobina ou da tensão, conforme o ponto.'],
    teste: 'Pare. Desligue a máquina e libere o retalho conforme o manual. Com a sapatilha levantada, repasse a linha de cima. Teste de novo.',
    confira: 'Os pontos ficam regulares nas duas faces.',
    limite: 'Se o mecanismo travar, mantenha desligado. Nunca force o volante ou o cortador.',
  },
  {
    id: 'repuxo', nome: 'Tecido franzido sem querer', icone: 'repuxo',
    observe: 'O retalho enruga ao longo dos pontos sem você pedir franzido.',
    hipoteses: ['Tensão, agulha, linha ou comprimento inadequados.', 'Transporte desigual ou tecido esticado.'],
    teste: 'Faça uma costura de controle. Compare outra com uma única mudança: primeiro guie com as mãos leves.',
    confira: 'O tecido relaxado fica liso e a costura continua firme.',
    limite: 'Mantenha anotada a configuração inicial para voltar a ela.',
  },
  {
    id: 'desvio', nome: 'Costura saiu da guia', icone: 'desvio',
    observe: 'A distância da linha de pontos à borda varia.',
    hipoteses: ['Borda deslocada, pressão das mãos ou velocidade excessiva.'],
    teste: 'Meça três pontos da margem. Repita devagar olhando a beirada junto à guia.',
    confira: 'Início, meio e fim medem a cota do exercício ou da operação.',
    limite: 'Na roupa, localize a linha nominal e a reserva antes de desmanchar.',
  },
  {
    id: 'falha_ponto', nome: 'Pontos pulados', icone: 'falha_ponto',
    observe: 'Um trecho da linha fica sem prender o tecido.',
    hipoteses: ['Agulha gasta, inadequada ou mal instalada.', 'Tecido elástico, passagem de linha ou problema mecânico.'],
    teste: 'Com a máquina desligada, confirme tipo, posição e instalação da agulha. Troque por uma nova equivalente e teste em retalho.',
    confira: 'Todos os pontos prendem as duas camadas.',
    limite: 'Se persistir após as verificações do manual, procure assistência.',
  },
  {
    id: 'camadas', nome: 'As pontas deixaram de coincidir', icone: 'camadas',
    observe: 'Começaram alinhadas e uma termina mais comprida.',
    hipoteses: ['Deslizamento entre as camadas ou diferença de transporte.', 'Tecido pendurado ou curva esticada pelo manuseio.'],
    teste: 'Apoie toda a amostra, marque as duas pontas e alinhave só o trecho que desliza. Compare o resultado.',
    confira: 'As marcas ainda se encontram ao terminar.',
    limite: 'Confira se o molde prevê franzido ou embebimento antes de igualar as partes.',
  },
  {
    id: 'quebra_linha', nome: 'A linha desfia ou rompe', icone: 'quebra_linha',
    observe: 'A linha fica felpuda perto da agulha ou arrebenta durante o ponto.',
    hipoteses: ['Linha presa no carretel, agulha gasta ou olho pequeno para o fio.', 'Linha de má qualidade ou percurso incorreto.'],
    teste: 'Desligue. Confira se a linha corre livre, repasse e teste o mesmo retalho com uma agulha apropriada.',
    confira: 'Os pontos seguem sem desfibrar a linha nem exigir que você puxe.',
    limite: 'Se houver rebarba ou batida da agulha, pare e procure assistência.',
  },
]);

export const ESCOLA_ATELIE = Object.freeze([
  {
    id: 'faces', nome: 'Direito e avesso', icone: 'faces',
    gestos: ['Compare as duas faces na luz.', 'Marque o avesso dentro da margem, depois de testar o marcador.', 'Sobreponha os direitos e confira se as marcas ficaram do lado de fora.'],
    confira: 'Você identifica os lados mesmo depois de empilhar os retalhos.',
  },
  {
    id: 'preparo', nome: 'Prepare a Singer HD6805C', icone: 'preparo',
    gestos: ['Com a máquina desligada, confira agulha e sapatilha.', 'Levante a sapatilha e siga o percurso da linha. Coloque a bobina conforme o manual.', 'Abaixe a sapatilha e teste em duas camadas.'],
    confira: 'Pontos formados nos dois lados, sem travamento.', fonte: FONTES_ATELIE.singer,
  },
  {
    id: 'reta', nome: 'Reta e início do ponto', icone: 'reta',
    gestos: ['Alinhe duas camadas. Apoie as mãos longe da agulha.', 'Abaixe a sapatilha e olhe a beirada junto à guia. Costure devagar.', 'Meça a margem no início, no meio e no fim.'],
    confira: 'Margem uniforme e ausência de laçadas.',
  },
  {
    id: 'curva', nome: 'Curva e canto', icone: 'curva',
    gestos: ['Trace uma curva e um canto no retalho.', 'Costure a curva devagar, acompanhando o risco sem puxar.', 'No canto, pare com a agulha embaixo, levante a sapatilha, gire e baixe antes de retomar.'],
    confira: 'Curva lisa e ponta do canto exatamente no risco.', fonte: FONTES_ATELIE.singer,
  },
  {
    id: 'ferro', nome: 'Vinque em um retalho', icone: 'barra',
    gestos: ['Siga a etiqueta e teste no avesso.', 'Pressione, levante e assente o ferro no trecho vizinho.', 'Espere esfriar. Compare com o retalho intacto pelo direito.'],
    confira: 'A dobra fica regular, com brilho e textura iguais à parte intacta.',
  },
  ...ACABAMENTOS_ATELIE.filter(item => ['francesa', 'barra-dupla'].includes(item.id))
    .map(({ id, nome, gestos, confira, figura, fonte }) => ({
      id: id === 'barra-dupla' ? 'barra' : id, nome, gestos, confira, icone: figura, fonte,
    })),
  {
    id: 'falhas', nome: 'Quando a máquina falha', icone: 'falhas',
    gestos: ['Pare se embolar ou travar.', 'Desligue e siga o manual para liberar o retalho sem forçar.', 'Refaça o teste no retalho depois de corrigir a passagem.'],
    confira: 'Tecido livre e pontos regulares antes de voltar à roupa.', fonte: FONTES_ATELIE.singer,
  },
]);

export const EIXOS_AMOSTRA = Object.freeze({
  comprimento: 'Comprimento',
  largura: 'Largura',
});

// Esta função também é executada no guia HTML autossuficiente.
export function calcularMedidasAmostra({ antesCm, depoisCm, repousoCm, esticadoCm, recuperadoCm } = {}) {
  const positivos = (...valores) => valores.every(valor => Number.isFinite(valor) && valor > 0);
  const encolhimentoPct = positivos(antesCm, depoisCm) ? (antesCm - depoisCm) / antesCm * 100 : null;
  const extensaoMedida = positivos(repousoCm, esticadoCm);
  const recuperacaoMedida = positivos(repousoCm, recuperadoCm);
  const erros = [];
  if (extensaoMedida && esticadoCm < repousoCm) erros.push('A medida esticada ficou menor que a de repouso.');
  if (recuperacaoMedida && recuperadoCm < repousoCm) erros.push('A medida após soltar ficou menor que a de repouso.');
  if (positivos(esticadoCm, recuperadoCm) && recuperadoCm > esticadoCm) {
    erros.push('A medida após soltar excede a medida esticada.');
  }
  const elasticidadePct = extensaoMedida && esticadoCm >= repousoCm
    ? (esticadoCm - repousoCm) / repousoCm * 100 : null;
  const deformacaoResidualPct = recuperacaoMedida && erros.length === 0
    ? (recuperadoCm - repousoCm) / repousoCm * 100 : null;
  return { encolhimentoPct, elasticidadePct, deformacaoResidualPct, erros };
}

export function estudarAmostra({
  estrutura = 'desconhecida', composicao = '', larguraUtilCm, desfia = 'nao_testado',
  ferro = 'nao_testado', costura = 'nao_testado', eixos, ...medidas
} = {}) {
  const { erros, ...observacoes } = calcularMedidasAmostra(medidas);
  const resultadosEixos = eixos == null ? null : Object.fromEntries(
    Object.keys(EIXOS_AMOSTRA).map(eixo => [eixo, calcularMedidasAmostra(eixos[eixo])]),
  );
  const pendencias = [];
  if (!['plano', 'malha'].includes(estrutura)) pendencias.push('Confirmar estrutura: tecido plano ou malha.');
  if (!composicao.trim()) pendencias.push('Confirmar composição na etiqueta.');
  if (!(Number.isFinite(larguraUtilCm) && larguraUtilCm > 0)) pendencias.push('Medir largura útil sem ourelas.');
  if (resultadosEixos) {
    for (const [eixo, resultado] of Object.entries(resultadosEixos)) {
      const nome = EIXOS_AMOSTRA[eixo];
      if (resultado.encolhimentoPct === null) pendencias.push(nome + ': medir antes e depois do cuidado previsto.');
      if (resultado.elasticidadePct === null || resultado.deformacaoResidualPct === null) {
        pendencias.push(nome + ': medir extensão e recuperação.');
      }
      pendencias.push(...resultado.erros.map(erro => nome + ': ' + erro));
    }
  } else {
    if (observacoes.encolhimentoPct === null) pendencias.push('Medir a amostra antes e depois do cuidado previsto.');
    if (observacoes.elasticidadePct === null || observacoes.deformacaoResidualPct === null) {
      pendencias.push('Medir extensão e recuperação em cada sentido separadamente.');
    }
    pendencias.push(...erros);
  }
  if (desfia === 'nao_testado') pendencias.push('Testar desfiamento na borda.');
  if (ferro !== 'ok') pendencias.push('Confirme o resultado do ferro testado conforme a etiqueta.');
  if (costura !== 'ok') pendencias.push('Confirme o ponto e a agulha em retalho.');
  return {
    estrutura, composicao, larguraUtilCm, ...observacoes,
    ...(resultadosEixos ? { eixos: resultadosEixos } : {}),
    pendencias, permiteEncaminharAoBriefing: pendencias.length === 0, aprovaCorte: false,
    aviso: 'Leve as observações ao briefing. A amostra sozinha não libera o corte.',
  };
}

export function diagnosticarBancada(id) {
  const item = DIAGNOSTICOS_BANCADA.find(sintoma => sintoma.id === id);
  return item
    ? { ...item, fonte: FONTES_ATELIE.singer, diagnosticoConfirmado: false }
    : { diagnosticoConfirmado: false, aviso: 'Descreva o sintoma e a etapa. Examine direito e avesso antes de desmanchar.' };
}
