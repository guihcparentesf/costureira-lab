import { CONFERENCIA_FRANCESA, uniaoDireta } from './uniao-direta.mjs';
import { OperationSchema } from './shorts-operations.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/**
 * Grafo de Operações Reversível em 3 Estágios para Vestido Midi Inteiriço de Gola Alta (Norma §12, §13 e §15).
 */
export function construirGrafoOperacoesVestido({ medidas, nivel, politicasReserva, experiencia = 'iniciante' }) {
  const usaFrancesa = nivel === 'intermediario' || nivel === 'avancado';
  const latTotalCm = fmt(politicasReserva.lateral.distanciaTotalCorteMm / 10);
  const latTecCm = fmt(politicasReserva.lateral.margemTecnicaMm / 10);
  const resGolaCm = fmt((politicasReserva.gola_comprimento.reservaCorteMm ?? 0) / 10);

  const operacoes = [
    {
      id: 'op-1-corte-dobra-vestido',
      estagio: 'estagio_1_corte',
      titulo: 'Pré-lavar tecido e cortar corpo na dobra com reservas + gola c/ folga',
      preCondicoes: [],
      pecasEnvolvidas: ['corpo', 'gola', 'revel'],
      facesContato: 'Corpo inteiro dobrado no centro/ombros sem costura superior',
      camadasLivres: `Laterais ${latTotalCm} cm (inclui reserva), barra de prova ${fmt(politicasReserva.barra_prova.distanciaTotalCorteMm / 10)} cm e gola c/ +${resGolaCm} cm`,
      linhaCosturaNominal: 'Transferir linha nominal das laterais, cintura, fenda e piques antes de remover o papel',
      estadoInicial: 'Tecido plano pré-lavado, seco e passado',
      acao: 'Corte 1 corpo na dobra central pela linha externa com reservas intactas, 1 tira da gola (já com reserva de comprimento nas pontas) e 1 revel. NÃO abra o corte vertical da fenda ainda!',
      direcao: 'Fio paralelo à dobra central',
      alfinetes: 'Prender molde na dobra sem levantar o tecido da mesa',
      maquinaConfig: 'Caneta térmica/giz para transferir riscos de fenda e linha nominal lateral',
      estadoFinal: 'Corpo, gola e revel cortados com todas as reservas intactas',
      inspecao: 'Dobra dos ombros intacta (0 mm de margem); risco da fenda visível pelo direito',
      eSeDerErrado: 'Antes de cortar a fenda ou aparar laterais, confira todas as medidas contra o mapa de checagem.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-2-fenda-e-laterais-prova-vestido',
      estagio: 'estagio_2_prova_reversivel',
      titulo: "Costure as laterais e a curva sob o braço",
      preCondicoes: ['op-1-corte-dobra-vestido'],
      pecasEnvolvidas: ['corpo', 'revel', 'gola'],
      facesContato: usaFrancesa ? 'Avesso com avesso na primeira passada; direito com direito na segunda.' : 'Direito com direito.',
      camadasLivres: "Decote, barra e pontas das mangas ficam livres.",
      linhaCosturaNominal: 'Linha nominal das laterais e curva sob o braço (sem entrar na reserva)',
      estadoInicial: 'Peças recortadas com marcas visíveis',
      acao: `${usaFrancesa ? CONFERENCIA_FRANCESA + " " : ""}Laterais. ${uniaoDireta(politicasReserva.lateral, usaFrancesa)} Sob o braço. ${uniaoDireta(politicasReserva.sob_braco, usaFrancesa)} Deixe a fenda marcada e a gola separada.`,
      direcao: 'Da boca da manga contornando a axila até a barra de prova',
      alfinetes: 'Casar piques sob o braço e na altura da faixa/cintura',
      maquinaConfig: "Singer HD6805C · Tecla 1 · ponto reto central 2,2–2,5 mm · sapatilha T",
      estadoFinal: 'Protótipo do vestido pronto para prova física no corpo',
      inspecao: "A curva sob o braço assenta sem pregas. Preserve a marca da fenda.",
      eSeDerErrado: "Marque o trecho que precisa mudar, solte só esses pontos e confira de novo.",
      irreversivel: usaFrancesa,
      conferenciaLocalAntesDoAparo: usaFrancesa ? CONFERENCIA_FRANCESA : undefined,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-3-checkpoint-prova-vestido-g7',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'CHECKPOINT G6 → G7: Testar passagem da cabeça, braços e cintura no corpo',
      preCondicoes: ['op-2-fenda-e-laterais-prova-vestido'],
      pecasEnvolvidas: ['corpo', 'gola', 'revel'],
      facesContato: 'Vestido vestido no corpo com fenda fechada provisoriamente / aberta na passagem',
      camadasLivres: 'Reservas laterais e sobras da gola intactas',
      linhaCosturaNominal: 'Abertura de cabeça e folgas validadas ao vivo',
      estadoInicial: "Corpo do vestido montado com a fenda marcada.",
      acao: "Simule a abertura com uma fita seguindo o percurso do decote e das duas bordas previstas da fenda. Teste a passagem pela cabeça. Se o decote fechado permitir vestir, confira a mobilidade dos braços e a folga na cintura.",
      direcao: 'Inspeção no corpo antes de cortar fenda e aparar reservas',
      alfinetes: 'Marcar novos riscos nas laterais e na ponta exata da gola',
      maquinaConfig: 'Nenhuma costura definitiva até aprovar os 4 pontos',
      estadoFinal: 'Prova física validada (G7) ou ajustes semânticos registrados para nova revisão',
      inspecao: 'Cabeça passa sem forçar decote e braços levantam confortáveis sem puxar laterais',
      eSeDerErrado: 'Use a reserva lateral (+1,0 cm) para ganhar até +4,0 cm no corpo ou ajuste a profundidade da fenda antes de cortar entre as costuras.',
      irreversivel: false,
      requerCheckpointProvaG7: true,
    },
    {
      id: 'op-4-fenda-laterais-gola-definitivos-vestido',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: "Abra a fenda e aplique a gola",
      preCondicoes: ['op-3-checkpoint-prova-vestido-g7'],
      pecasEnvolvidas: ['corpo', 'revel', 'gola'],
      facesContato: usaFrancesa
        ? 'Fenda: Direito c/ Direito; Laterais: Avesso c/ Avesso (0,5 cm) depois Direito c/ Direito (1,0 cm)'
        : 'Direito c/ Direito na linha aprovada; bordas laterais seladas com Tecla 6',
      camadasLivres: 'Barra final ajustada após definir o comprimento da saia',
      linhaCosturaNominal: `Margem técnica ${latTecCm} cm nas laterais · 1,0 cm no decote/gola · ponta da fenda a 2 mm`,
      estadoInicial: 'Prova aprovada no corpo (G7)',
      acao: (!usaFrancesa ? 'Depois de vestir e conferir, apare o excesso das costuras simples e chuleie. ' : '') + 'Costure o revel em V, corte entre as costuras e vire para dentro. Vista para conferir a passagem. Meça a tira na linha do decote, de uma borda da fenda à outra. Aplique e prenda a dobra pelo avesso antes de pespontar.',
      direcao: 'Fenda -> laterais/sob o braço -> gola -> barra',
      alfinetes: 'Micro-piques suaves na curva sob o braço somente se necessário após aparar margem',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 (1,8 mm fenda; 2,2–2,5 mm laterais/gola) · Tecla 6 nas bordas',
      estadoFinal: 'Parte superior e gola finalizadas',
      inspecao: 'Fenda limpa no bico sem franzir e gola fechando plana nos 4 quadrantes',
      eSeDerErrado: 'Se a ponta da fenda franzir ao virar, verifique no avesso se o corte central chegou perto da costura (1,5 mm) sem cortar a linha.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
  ];

  return {
    experienciaAvaliada: experiencia,
    operationGraph: operacoes.map(op => OperationSchema.parse(op)),
  };
}
