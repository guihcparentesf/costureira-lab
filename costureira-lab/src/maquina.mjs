/**
 * Especificacoes canônicas da maquina padrao do atelie (Singer Heavy Duty HD6805 / HD6805C),
 * extraidas do manual oficial (HD6800C_EN.pdf), e macetes praticos de alfinete e conducao.
 */

export const DICAS_CALCADOR_CHULEIO = [
  'Se o seu calcador de chuleio tiver guia na direita e for compatível com a máquina, encoste a beirada crua nessa guia. Selecione um zigue-zague permitido pelo calcador.',
  'No retalho, abaixe a sapatilha e gire o volante devagar em sua direção antes de usar o pedal. Confira a passagem da agulha nos dois lados. O ponto pega tecido à esquerda, envolve a beirada à direita e deixa a margem plana.',
];

export const MAQUINA_ATELIE = Object.freeze({
  nome: 'Singer Heavy Duty HD6805 / HD6805C',
  menuPadrao: 'Menu 1 (selecao direta ao ligar a maquina)',
  sistemaAgulha: 'Sistema 130/705H (lado chato voltado para tras)',
  tensaoPadrao: '3 a 5 no seletor superior (comecar em 4 e testar em retalho)',
  pressaoCalcadorPadrao: 'Pre-ajustada em 2 (em tecidos leves/escorregadios como viscose, girar levemente no sentido anti-horario para aliviar)',
  sapatilhas: Object.freeze({
    T: 'Uso Geral (ja vem acoplada; tem botao de trava horizontal para subir emendas grossas sem empinar)',
    F: 'Bainha Invisivel (com guia ajustavel)',
    I: 'Ziper (encaixe esquerdo ou direito)',
    D: 'Casa de Botao em 1 passo',
    A: 'Ponto Acetinado / Decorativo',
    H: 'Pregar Botao (com dentes impelentes abaixados)',
  }),
  pontosMenu1: Object.freeze([
    Object.freeze({
      tecla: '1',
      menu: 'Menu 1',
      nome: 'Ponto Reto (Posicao Central)',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Compr. 2,0–4,0 mm (padrao 2,5 mm; agulha 3,5 centro) · Tensao 3–5',
      retrocesso: 'Segurar o botao Reverse costura continuamente para tras',
      usoRecomendado: 'Costuras principais (laterais, entrepernas, gancho, cos, ombros e barra)',
    }),
    Object.freeze({
      tecla: '2',
      menu: 'Menu 1',
      nome: 'Ponto Reto (Posicao Esquerda)',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Compr. 2,5 mm · Posicao esquerda · Tensao 3–5',
      retrocesso: 'Segurar o botao Reverse costura continuamente para tras',
      usoRecomendado: 'Pespontos rentes a borda ou costura mais proxima da guia',
    }),
    Object.freeze({
      tecla: '3',
      menu: 'Menu 1',
      nome: 'Ponto Reto Triplo Reforcado (Straight Stretch)',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Compr. 2,5 mm · Agulha 3,5 · Tensao 3–5 (avanca e volta travando 3x)',
      retrocesso: 'Segurar o botao Reverse costura continuamente para tras',
      usoRecomendado: 'Reforco de alta resistencia em curvas de esforco como o fundo do gancho (opcional a 2ª passada paralela)',
    }),
    Object.freeze({
      tecla: '5',
      menu: 'Menu 1',
      nome: 'Zigue-Zague Padrao',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Larg. 3,5 mm / Compr. 2,0 mm (acabamento) ou denso no elastico · Tensao 3–5',
      retrocesso: 'Segurar o botao Reverse costura continuamente para tras',
      usoRecomendado: 'Acabamento classico na borda crua e travamento em caixa + X na emenda do elastico',
    }),
    Object.freeze({
      tecla: '6',
      menu: 'Menu 1',
      nome: 'Zigue-Zague 3 Pontinhos (Multi-Step Zigzag)',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Larg. 3,0–5,0 mm (usar 4,0–4,5 mm na viscose) / Compr. 1,0 mm · Tensao 3–5',
      retrocesso: 'Toque em Reverse faz 3 pontos de arremate e para automaticamente',
      usoRecomendado: 'RECOMENDADO P/ VISCOSE E TECIDOS FINOS: mantem a margem plana sem embolar nem enrolar ao acabar a borda crua',
    }),
    Object.freeze({
      tecla: '8',
      menu: 'Menu 1',
      nome: 'Ponto Overloque (Overlock)',
      sapatilha: 'T (Uso Geral)',
      regulagem: 'Larg. 5,0 mm / Compr. 2,5 mm · Tensao 3–5',
      retrocesso: 'Toque em Reverse faz 3 pontos de arremate e para automaticamente',
      usoRecomendado: 'Costura + acabamento em tecidos encorpados ou com elasticidade',
    }),
    Object.freeze({
      tecla: '9',
      menu: 'Menu 1',
      nome: 'Bainha Invisivel (Tecido Plano)',
      sapatilha: 'F (Bainha Invisivel)',
      regulagem: 'Larg. 3,5 mm / Compr. 1,5–2,0 mm · Tensao 3–5',
      retrocesso: 'Toque em Reverse faz 3 pontos de arremate e para automaticamente',
      usoRecomendado: 'Bainhas quase invisiveis pelo lado direito em pecas sociais de tecido plano',
    }),
    Object.freeze({
      tecla: '0',
      menu: 'Menu 1',
      nome: 'Casa de Botao 1 Passo',
      sapatilha: 'D (Casa de Botao)',
      regulagem: 'Medir o botao no encaixe traseiro da sapatilha D · Tensao 3–5',
      retrocesso: 'Automatico pela alavanca de casa de botao',
      usoRecomendado: 'Abertura automatica de casas de botao no tamanho exato do botao (blusinha)',
    }),
  ]),
  controlesChave: Object.freeze([
    'Menu 1 + Tecla 1 ja vem ativos ao ligar a maquina; para outros pontos, use Menu 1 (direto) ou puxe a tabela inferior.',
    'Alavanca de Velocidade: deslize para a esquerda nas curvas (gancho, decote e cavas) para costurar devagar com precisao.',
    'Botao 11 (Parada da Agulha Embaixo): ative antes de girar o tecido nos cantos; a agulha fica cravada e o tecido nao sai do lugar.',
    'Botao de trava da Sapatilha T: ao chegar em emendas grossas (cruz do gancho/cintura), pare com a agulha embaixo, erga e aperte a trava horizontal antes de baixar.',
    'Braco Livre: deslize a caixa de acessorios para fora ao costurar a barra das pernas, punhos e o canal do cos em tubo.',
    'Inicio sem embolar: passe a linha superior por baixo da sapatilha T deixando 15 a 20 cm livres para tras nos 2 primeiros pontos.',
  ]),
});

export const MACETES_ALFINETE_E_CONDUCAO = Object.freeze([
  Object.freeze({
    titulo: 'Alfinete perpendicular a borda (cabeca para fora)',
    regra: 'Espete o alfinete atravessado na borda com a cabeca colorida apontando para fora (a direita).',
    porque: 'Fica facil puxar 1 cm antes da agulha chegar sem entortar a borda e sem risco de quebrar a agulha em cima do metal.',
  }),
  Object.freeze({
    titulo: 'Travar pontas e piques primeiro (Pique com Pique)',
    regra: 'Alfinete primeiro as duas extremidades e depois alinhe exatamente pique com pique no meio (1 pique lateral, 2 piques entreperna e os 4 quadrantes do cos).',
    porque: 'Na viscose os dentes da maquina puxam a camada de baixo mais rapido; travando os piques voce distribui qualquer folguinha por igual e as barras chegam certinhas.',
  }),
  Object.freeze({
    titulo: 'Na viscose: marque piques a giz e use alfinete fino na margem',
    regra: 'Evite picote fundo com tesoura: faca risquinho de giz/caneta termica na borda e espete alfinetes finos apenas dentro da faixa de 1 cm.',
    porque: 'Tecido plano fluido abre ou desfia se levar corte na borda, e furo de alfinete grosso dentro da peca pode puxar fio.',
  }),
  Object.freeze({
    titulo: 'Deixe 15 a 20 cm de linha para tras ao comecar (Manual HD6805C)',
    regra: 'Passe a linha da agulha por baixo do vao da sapatilha T, puxe 15–20 cm para tras e segure levemente nos 2 primeiros pontos.',
    porque: 'Impede que a ponta da viscose seja engolida para dentro do furo da chapa de agulha no arranque.',
  }),
  Object.freeze({
    titulo: 'Distancia REAL da agulha na chapa + Fita crepe + Agulha Embaixo (Botao 11)',
    regra: 'Meça da agulha até a borda ou dobra indicada na etapa. Com reserva no corte, use a distância total indicada para a união simples. Na francesa, siga a guia da borda na primeira passada e a guia da dobra na segunda.',
    porque: 'Se voce guiar uma borda que tem +1,0 cm de reserva numa marca de 1,0 cm, vai costurar sobre a reserva em vez da linha nominal e perder a folga.',
  }),
]);

export const QUANDO_ALINHAVAR = Object.freeze({
  resumoRegraDeOuro: 'Alfinete e costure diretamente as uniões estáveis. Use alinhavo só no trecho que desliza ou precisa de um ajuste provisório.',
  modos: Object.freeze({
    maquina: Object.freeze({
      id: 'maquina',
      titulo: 'Alinhavo à Máquina (HD6805C)',
      regulagem: 'Menu 1 · Tecla 1 (Ponto Reto Central) · Sapatilha T · Comprimento 4,0 mm · Tensão 3–4 · SEM retrocesso nas pontas.',
      comoDesmanchar: 'Puxe primeiro a linha da bobina (lado de baixo) em trechos curtos; ela corre inteira sem puxar fios do tecido.',
    }),
    mao: Object.freeze({
      id: 'mao',
      titulo: 'Alinhavo à Mão (Ponto Largo Temporário)',
      regulagem: 'Agulha fina de mão + fio simples em cor contrastante · Pontos retos de 5–6 mm (curvas/encontros) ou 10 mm (barra) · SEM nó apertado.',
      comoDesmanchar: 'Corte o nozinho inicial e puxe o fio contrastante inteiro com os dedos após aprovar a costura definitiva.',
    }),
  }),
  ocasioes: Object.freeze([
    Object.freeze({
      id: 'prova-reversivel',
      ocasiao: 'Trecho que precisa de ajuste provisório antes de aparar',
      modo: 'maquina',
      regulagem: 'HD6805C Menu 1 · Tecla 1 · Comprimento 4,0 mm · SEM retrocesso na linha nominal',
      pecasAplicaveis: 'União localizada em qualquer peça',
      porQueImporta: 'Mantém a região de ajuste no lugar durante a prova, com a sobra disponível.',
      quandoDispensavel: 'Se as camadas assentam com alfinetes ou se a união pode ser costurada diretamente.',
    }),
    Object.freeze({
      id: 'cruz-gancho-encontros',
      ocasiao: 'Cruz do gancho, encontro de 4 costuras ou cantos de decote/revel',
      modo: 'mao',
      regulagem: 'Alinhavo à mão (pontos de 5 mm) nos 3 cm centrais ao redor da junção',
      pecasAplicaveis: 'Shorts (cruz do gancho), blusinha (ombros/cava), vestido (ponta da fenda)',
      porQueImporta: 'Camadas espessas deslocam milímetros quando a sapatilha sobe na emenda; o alinhavo trava o encontro exato antes de ir para a máquina.',
      quandoDispensavel: 'Se o encontro continuar alinhado com alfinetes.',
    }),
    Object.freeze({
      id: 'viscose-curvas',
      ocasiao: 'Tecidos fluidos/escorregadios (viscose, crepe) em curvas fechadas ou barras curvas',
      modo: 'mao',
      regulagem: 'Alinhavo à mão (pontos de 6–8 mm) ou linha guia à máquina a 3,5 mm na dobra curva',
      pecasAplicaveis: 'Gancho, decote, cavas, barra curva da blusinha e barra do shorts',
      porQueImporta: 'Os dentes da máquina puxam a camada de baixo mais rápido e curvam no viés; alinhavar mantém frente e avesso no mesmo comprimento.',
      quandoDispensavel: 'Em tricoline ou sarja encorpada bem estruturada onde só os piques com alfinetes segurem firme.',
    }),
    Object.freeze({
      id: 'cabeca-manga',
      ocasiao: 'Embebimento e encaixe da cabeça da manga na cava',
      modo: 'maquina',
      regulagem: 'Alfinete entre os piques. Se uma curva deslizar, dê pontos largos à mão só nesse trecho.',
      pecasAplicaveis: 'Blusinha e peças com manga anatômica embutida',
      porQueImporta: 'Distribui os 4 mm extras da cabeça da manga entre os piques da cava sem formar nenhuma preguinha visível.',
      quandoDispensavel: 'Se a curva assentar lisa com os alfinetes.',
    }),
    Object.freeze({
      id: 'acabamento-vala-revel',
      ocasiao: 'Dobra interna do canal do cós, gola alta dobrada, revel de fenda ou zíper',
      modo: 'mao',
      regulagem: 'Alinhavo à mão (pontos de 5–6 mm) prendendo a dobra interna pelo avesso antes de pespontar',
      pecasAplicaveis: 'Canal do cós do shorts, gola/fenda do vestido, revel da blusinha',
      porQueImporta: 'Quando você costura pelo direito, não enxerga se a dobra de trás escapou; o alinhavo garante pegar 100% do avesso.',
      quandoDispensavel: 'Quando a borda é rebatida com largura ampla (> 1 cm) usando costura única pelo direito já alfinetada.',
    }),
    Object.freeze({
      id: 'barra-espelho',
      ocasiao: 'Marcação de barra provisória para testar comprimento no espelho',
      modo: 'mao',
      regulagem: 'Vincar no ferro na reserva de prova e alinhavar à mão (pontos largos de 10 mm)',
      pecasAplicaveis: 'Shorts, vestido midi, barra reta ou curva da blusinha',
      porQueImporta: 'Permite caminhar, sentar e olhar a altura no espelho com o caimento real da dobra sem se espetar com alfinetes.',
      quandoDispensavel: 'Se a dobra fica no lugar com o ferro e alfinetes de segurança fechados.',
    }),
  ]),
});
