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
      titulo: 'Prova Reversível: alinhavar revel na fenda e fechar laterais em ponto longo (4,0 mm)',
      preCondicoes: ['op-1-corte-dobra-vestido'],
      pecasEnvolvidas: ['corpo', 'revel', 'gola'],
      facesContato: 'Direito do revel contra direito do decote na linha da fenda; corpo dobrado nos ombros Direito c/ Direito nas laterais',
      camadasLivres: 'Reserva lateral intacta para soltar se precisar; barra apenas alinhavada à mão',
      linhaCosturaNominal: 'Linha nominal das laterais e curva sob o braço (sem entrar na reserva)',
      estadoInicial: 'Peças recortadas com marcas visíveis',
      acao: 'Alinhave à mão o revel sobre o risco da fenda para confirmar posição. Feche laterais e curva sob o braço Direito c/ Direito EXATAMENTE na linha nominal usando ponto longo de prova (4,0 mm sem retrocesso). Dobre a gola ao meio e alinhave à mão ao redor do decote (sem cortar a sobra das pontas ainda). NÃO faça Costura Francesa nem apare reservas!',
      direcao: 'Da boca da manga contornando a axila até a barra de prova',
      alfinetes: 'Casar piques sob o braço e na altura da faixa/cintura',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 · Ponto 4,0 mm sem retrocesso (laterais) + alinhavo à mão 5 mm (gola/revel)',
      estadoFinal: 'Protótipo do vestido pronto para prova física no corpo',
      inspecao: 'Gola alinhavada deixando fenda alinhada para testar a passagem da cabeça',
      eSeDerErrado: 'Solte o ponto longo 4,0 mm para soltar laterais/axila ou ajuste o alinhavo da gola no decote real.',
      irreversivel: false,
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
      estadoInicial: 'Protótipo alinhavado/ponto longo',
      acao: 'Vista o vestido testando nesta ordem: (1) passagem da cabeça pelo decote com a fenda aberta; (2) mobilidade ao erguer os braços na curva sob o braço; (3) folga na faixa/cintura e quadril; (4) marque o comprimento exato em que a barra da gola fecha no Centro Frente usando a tira com reserva.',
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
      titulo: usaFrancesa
        ? 'Após G7: Costurar fenda definitivamente, executar Costura Francesa nas laterais e fechar gola na vala'
        : 'Após G7: Costurar fenda definitivamente, fechar laterais (2,2 mm) com chuleado Tecla 6 e aplicar gola',
      preCondicoes: ['op-3-checkpoint-prova-vestido-g7'],
      pecasEnvolvidas: ['corpo', 'revel', 'gola'],
      facesContato: usaFrancesa
        ? 'Fenda: Direito c/ Direito; Laterais: Avesso c/ Avesso (0,5 cm) depois Direito c/ Direito (1,0 cm)'
        : 'Direito c/ Direito na linha aprovada; bordas laterais seladas com Tecla 6',
      camadasLivres: 'Barra final ajustada após definir o comprimento da saia',
      linhaCosturaNominal: `Margem técnica ${latTecCm} cm nas laterais · 1,0 cm no decote/gola · ponta da fenda a 2 mm`,
      estadoInicial: 'Prova aprovada no corpo (G7)',
      acao: usaFrancesa
        ? 'Costure o contorno da fenda (1,8 mm) e só então corte entre as costuras até 1,5 mm do bico. Desmanche o ponto longo das laterais, apare deixando 1,5 cm e execute a Costura Francesa. Costure a gola medida no decote provado (alinhavando a dobra interna à mão antes de pespontar na vala).'
        : 'Costure o contorno da fenda (1,8 mm) e corte entre as costuras. Passe a costura definitiva nas laterais (2,2–2,5 mm), só agora apare o excesso da reserva deixando ' + latTecCm + ' cm e acabe com Tecla 6 (4,0×1,0 mm). Pregue a gola medida no decote real (alinhavando a borda interna à mão antes do pesponto).',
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
