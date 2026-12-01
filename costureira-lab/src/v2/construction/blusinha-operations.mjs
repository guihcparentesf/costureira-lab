import { OperationSchema } from './shorts-operations.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/**
 * Grafo de Operações Reversível em 3 Estágios para Blusinha de Tecido Plano (Norma §12, §13 e §15).
 */
export function construirGrafoOperacoesBlusinha({ medidas, nivel, politicasReserva, experiencia = 'iniciante' }) {
  const usaFrancesa = nivel === 'intermediario' || nivel === 'avancado';
  const latTotalCm = fmt(politicasReserva.lateral.distanciaTotalCorteMm / 10);
  const ombTotalCm = fmt(politicasReserva.ombro.distanciaTotalCorteMm / 10);
  const barraTotalCm = fmt(politicasReserva.barra.distanciaTotalCorteMm / 10);

  const operacoes = [
    {
      id: 'op-1-corte-com-reservas-blusinha',
      estagio: 'estagio_1_corte',
      titulo: 'Pré-lavar tecido e cortar com reservas de segurança + piques na cava',
      preCondicoes: [],
      pecasEnvolvidas: ['F', 'C', 'M', 'RF', 'RC'],
      facesContato: 'Tecido plano dobrado no fio; direito para dentro',
      camadasLivres: 'Corte pela linha externa (laterais ' + latTotalCm + ' cm, ombros ' + ombTotalCm + ' cm, barra ' + barraTotalCm + ' cm)',
      linhaCosturaNominal: 'Transferir linha nominal e os piques da cava (1 frente, 2 costas, topo) a giz pelo avesso',
      estadoInicial: 'Tecido pré-lavado, seco e passado',
      acao: 'Cortar 2 Frentes, 1 Costas na dobra, 2 Mangas e revéis pela linha contínua externa preservando todas as reservas de prova. NÃO aparar reservas nem abrir casas de botão ainda.',
      direcao: 'Paralelo à ourela',
      alfinetes: 'Perpendiculares fora das linhas de marcação',
      maquinaConfig: 'Tesoura bem amolada; caneta térmica ou giz fino',
      estadoFinal: '5 conjuntos recortados com reservas intactas e piques marcados',
      inspecao: 'Piques da cava e linha nominal visíveis pelo avesso',
      eSeDerErrado: 'Se esquecer de riscar a linha nominal, meça a partir da borda com régua usando os valores da tabela de reservas antes de alinhavar.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-2-unir-ombros-laterais-prova-blusinha',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'Prova Reversível: fechar ombros e laterais em ponto longo (4,0 mm) na linha nominal',
      preCondicoes: ['op-1-corte-com-reservas-blusinha'],
      pecasEnvolvidas: ['F', 'C'],
      facesContato: 'Direito com direito nos ombros e laterais',
      camadasLivres: 'Decote, cavas e centro da frente abertos',
      linhaCosturaNominal: 'Linha nominal riscada a giz (reservas externas ficam sobrando inteiras pelo avesso)',
      estadoInicial: 'Frente e Costas soltas com reservas',
      acao: 'Unir ombros e laterais Direito com Direito usando ponto longo de prova (4,0 mm sem retrocesso) na linha nominal. Deixar o transpasse dos botões alinhavado sobre o centro frente. NÃO faça Costura Francesa nem apare a reserva ainda!',
      direcao: 'Ombros do decote para a ponta; laterais da axila para a barra',
      alfinetes: 'Travar extremos, piques de cintura e alinhavar à mão se o tecido for viscose escorregadia',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 (Sapatilha T) · Ponto 4,0 mm · SEM retrocesso',
      estadoFinal: 'Corpete montado reversivelmente para primeira prova',
      inspecao: 'Costuras firmes para vestir, fáceis de puxar e soltar se apertar no busto ou quadril',
      eSeDerErrado: 'Puxe a linha da bobina para soltar um trecho em segundos; há +' + fmt(politicasReserva.lateral.reservaAjusteMm / 10) + ' cm por borda lateral para alargar até +' + fmt((politicasReserva.lateral.reservaAjusteMm * 4) / 10) + ' cm na volta.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-3-alinhavar-cabeca-manga-prova',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'Embeber cabeça da manga e alinhavar na cava + barra provisória',
      preCondicoes: ['op-2-unir-ombros-laterais-prova-blusinha'],
      pecasEnvolvidas: ['F', 'C', 'M'],
      facesContato: 'Direito da manga contra direito da cava; linha de prova fechada sob a manga em 4,0 mm',
      camadasLivres: 'Boca da manga e revel do decote aguardam confirmação da prova',
      linhaCosturaNominal: 'Linha nominal da cava (10–15 mm) e dobra provisória da barra em alinhavo à mão (10 mm)',
      estadoInicial: 'Corpete alinhavado e mangas abertas',
      acao: 'Passar 2 carreiras de ponto longo (4,0 mm sem retrocesso) na cabeça da manga entre os piques, fechar sob a manga em ponto 4,0 mm, encaixar nos piques da cava (1 pique frente, topo no ombro, 2 piques costas) e alinhavar à mão (pontos de 5 mm) antes de vestir. Vinca a dobra provisória da barra com alinhavo à mão largo (10 mm).',
      direcao: 'Contorno completo da cava',
      alfinetes: 'Casar topo, axila e os 3 piques antes de alinhavar',
      maquinaConfig: 'Embebimento: Tecla 1 (4,0 mm sem retrocesso) · Fixação na cava: alinhavo à mão 5 mm',
      estadoFinal: 'Blusinha completa montada em prova reversível',
      inspecao: 'Cabeça da manga lisa sem preguinhas nos ombros e barra alinhavada sem alfinetes soltos',
      eSeDerErrado: 'Solte o alinhavo à mão, redistribua os 4 mm de embebimento e refaça antes de passar costura definitiva.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-4-checkpoint-prova-blusinha-g7',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'CHECKPOINT G6 → G7: Provar blusinha no corpo antes de aparar reservas',
      preCondicoes: ['op-3-alinhavar-cabeca-manga-prova'],
      pecasEnvolvidas: ['F', 'C', 'M'],
      facesContato: 'Blusinha vestida no corpo com frente transpassada por alfinetes de segurança horizontais',
      camadasLivres: 'Todas as reservas ainda presentes por dentro',
      linhaCosturaNominal: 'Posição exata confirmada no corpo em pé, braços erguidos e sentada',
      estadoInicial: 'Peça inteira alinhavada/ponto longo',
      acao: 'Vista a blusinha, feche o centro frente nos sinais de botão, levante os braços, sente e confira no espelho: folga no busto/quadril, mobilidade na cava, caimento do ombro e comprimento na barra. Registre eventuais ajustes ANTES de passar à costura definitiva.',
      direcao: 'Inspeção no corpo inteiro',
      alfinetes: 'Marcar novos riscos a giz/alfinete pelo direito se precisar soltar/apertar',
      maquinaConfig: 'Sem costura nesta etapa — apenas inspeção e registro G7',
      estadoFinal: 'Medidas e ajustes definitivos aprovados no corpo real',
      inspecao: 'Busto sem abrir entre botões, braço sobe livre sem puxar toda a barra e comprimento aprovado',
      eSeDerErrado: 'Aproveite a reserva lateral/ombro (+1,0 cm lateral / +0,5 cm ombro / +1,0 cm sob-manga) soltando apenas o ponto longo 4,0 mm.',
      irreversivel: false,
      requerCheckpointProvaG7: true,
    },
    {
      id: 'op-5-costura-definitiva-revel-manga-blusinha',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: usaFrancesa
        ? 'Após G7: Aplicar Costura Francesa (ombros/laterais), costurar revel, cavas e túnel da manga'
        : 'Após G7: Costura definitiva (2,2–2,5 mm), aparo da reserva, chuleado Tecla 6, revel e manga',
      preCondicoes: ['op-4-checkpoint-prova-blusinha-g7'],
      pecasEnvolvidas: ['F', 'C', 'M', 'RF', 'RC'],
      facesContato: usaFrancesa
        ? 'Ombros/laterais: 1ª passada Avesso c/ Avesso (0,5 cm), apara 3 mm, 2ª Direito c/ Direito (1,0 cm); revel Direito c/ Direito'
        : 'Direito com direito na linha aprovada na prova; bordas com Tecla 6',
      camadasLivres: 'Casas de botão e prega de botões na sequência seguinte',
      linhaCosturaNominal: `Margem técnica ${fmt(medidas.margemEstruturalCm)} cm estruturais · ${fmt(medidas.margemCavaCm)} cm cava`,
      estadoInicial: 'Prova aprovada no corpo (G7)',
      acao: usaFrancesa
        ? 'Desmanche o ponto longo de prova, apare a sobra externa deixando 1,5 cm nas retas e execute a Costura Francesa limpa. Costure revéis (alinhavando à mão a dobra/ponta), fixe as mangas definitivamente na cava (2,2 mm) e forme o túnel de 2,2 cm do elástico da boca.'
        : 'Passe a costura definitiva (2,2–2,5 mm) sobre o traço aprovado, só agora apare o excesso da reserva deixando 1,0 cm e sele as bordas com Tecla 6 (4,0×1,0 mm). Pregue os revéis do decote/frente (alinhavando à mão antes de pespontar), costure definitivamente as cavas e faça o túnel da manga.',
      direcao: 'Ombros -> revel -> laterais -> mangas',
      alfinetes: 'Alinhavar revel e cavas à mão em tecidos escorregadios',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 (2,2–2,5 mm) + Tecla 6 (4,0–4,5 × 1,0 mm nas bordas no nível iniciante)',
      estadoFinal: 'Corpo, revéis e mangas finalizados com avesso limpo',
      inspecao: 'Sem bordas desfiando, revel assentado após passar ferro',
      eSeDerErrado: 'Se alguma preguinha surgir na cava, solte só aquele trecho de 4 cm e realinhe nos piques.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-6-barra-e-botoes-blusinha',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: 'Após G7: Barra curva definitiva e casas de botão automáticas (Tecla 0 · Sapatilha D)',
      preCondicoes: ['op-5-costura-definitiva-revel-manga-blusinha'],
      pecasEnvolvidas: ['F', 'C'],
      facesContato: 'Barra dupla estreita (0,5 + 0,5 cm) pelo avesso + vista frontal estabilizada',
      camadasLivres: 'Peça pronta',
      linhaCosturaNominal: `Altura final aprovada · ${medidas.botoes} botões espaçados a ${fmt(medidas.intervaloBotoesCm)} cm`,
      estadoInicial: 'Blusinha montada com prova aprovada',
      acao: 'Passe uma costura guia a 0,5 cm na curva da barra, dobre 0,5 + 0,5 cm vinculando no ferro (alinhave à mão na curva em viscose fluida para não torcer) e pesponte rente (sem aparar a bainha curva de 1,0 cm). Abra as casas de botão em 1 passo com Sapatilha D (Menu 1 · Tecla 0) testando antes em retalho.',
      direcao: 'Barra contínua e casas verticais no Centro Frente',
      alfinetes: 'Usar alfinetes nas pontas das casas para o descosedor nunca rasgar além da trava',
      maquinaConfig: 'Barra: Tecla 1 (2,2–2,5 mm) · Casas: Tecla 0 (Sapatilha D) · Pregagem botões: Tecla 5 larg. 3,5 compr. 0 (Sapatilha H)',
      estadoFinal: 'Blusinha finalizada e funcional',
      inspecao: 'Botões passam pelas casas sem forçar e barra curva assenta lisa',
      eSeDerErrado: 'Se uma casa ficar curta, não force: descose a trava inferior com cuidado e refaça.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
  ];

  return {
    experienciaAvaliada: experiencia,
    operationGraph: operacoes.map(op => OperationSchema.parse(op)),
  };
}
