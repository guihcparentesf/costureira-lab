import { z } from 'zod';
import { uniaoDireta } from './uniao-direta.mjs';

/**
 * SeamGraph e OperationGraph do Short de Tecido Plano v2 (Norma §5, §10, §12, §13 e §15).
 * Estrutura em 3 estágios obrigatórios:
 *   Estágio 1: Preparação e Corte com Reservas de Segurança
 *   Estágio 2: Montagem direta, conferência localizada da francesa e prova no corpo
 *   Estágio 3: Ajustes pós-prova, Aparo de Reservas, Cós medido na peça real e Acabamentos Finais
 */

export const OperationSchema = z.object({
  id: z.string().trim().min(1),
  estagio: z.enum(['estagio_1_corte', 'estagio_2_prova_reversivel', 'estagio_3_acabamento_definitivo']),
  titulo: z.string().trim().min(1),
  preCondicoes: z.array(z.string()),
  pecasEnvolvidas: z.array(z.string()),
  facesContato: z.string().trim().min(1),
  camadasLivres: z.string().trim().min(1),
  linhaCosturaNominal: z.string().trim().min(1),
  estadoInicial: z.string().trim().min(1),
  acao: z.string().trim().min(1),
  direcao: z.string().trim().min(1),
  alfinetes: z.string().trim().min(1),
  maquinaConfig: z.string().trim().min(1),
  estadoFinal: z.string().trim().min(1),
  inspecao: z.string().trim().min(1),
  eSeDerErrado: z.string().trim().min(1),
  irreversivel: z.boolean(),
  conferenciaLocalAntesDoAparo: z.string().min(1).optional(),
  requerCheckpointProvaG7: z.boolean(),
}).strict();

export const PROVA_SHORT_SIMPLES = 'Costure em ponto reto na linha nominal e preserve as reservas. Prove em pé, andando e sentada. Se servir, mantenha os pontos. Se precisar, abra e refaça só o trecho a ajustar. Depois apare e chuleie.';
export const AVISO_SHORT_FRANCESA = 'A francesa consome reserva antes da prova no corpo. Confira apenas a união antes de aparar. Para um molde novo, prefira o acabamento simples com o molde gerado para essa técnica.';
export const CONFERENCIA_SHORT_FRANCESA = 'Apoie a peça na mesa e confira os piques, a linha final e a folga da união. Se tiver dúvida, prenda só esse trecho na linha final com alfinetes de segurança fechados. A prova completa no corpo vem depois de montar o shorts.';
export const SHORT_FRANCESA_DIRETA = 'Se já provou este molde em tecido de comportamento parecido, faça as duas passadas diretamente, conferindo a união antes de aparar.';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export function construirGrafoMontagemShortV2({
  entradas,
  medidas,
  pecas,
  politicasReserva,
  experienciaPerfil,
  finishSelection,
  sequenciaMontagem = 'tubos_primeiro',
}) {
  const usaFrancesa = finishSelection.costurasRetas === 'francesa';
  const usaHongKong = finishSelection.curvasFechadas === 'vies_hong_kong';
  const cosIntegrado = finishSelection.cinturaCos === 'cos_integrado';
  const cosEmbutido = finishSelection.cinturaCos === 'cos_embutido_vala';
  const ganchosPrimeiro = sequenciaMontagem === 'ganchos_primeiro';

  const latTotalCm = fmt(politicasReserva.lateral.distanciaTotalCorteMm / 10);
  const latTecCm = fmt(politicasReserva.lateral.margemTecnicaMm / 10);
  const entTotalCm = fmt(politicasReserva.interna.distanciaTotalCorteMm / 10);
  const entTecCm = fmt(politicasReserva.interna.margemTecnicaMm / 10);
  const barraTotalCm = fmt(politicasReserva.barra.distanciaTotalCorteMm / 10);
  const ganchoTecCm = fmt(politicasReserva.gancho.margemTecnicaMm / 10);
  const reservaCosCm = fmt(politicasReserva.tira_cos.reservaCorteMm / 10);
  const elProvaCm = fmt(Math.round((entradas.cinturaCm * 0.88 + 4) * 10) / 10);

  const conferenciaFrancesa = AVISO_SHORT_FRANCESA + ' ' + CONFERENCIA_SHORT_FRANCESA;
  const montarPernas = `${usaFrancesa ? conferenciaFrancesa + " " : ""}Lateral. ${uniaoDireta(politicasReserva.lateral, usaFrancesa)} Entreperna. ${uniaoDireta(politicasReserva.interna, usaFrancesa)}`;

  const seamGraph = [
    {
      id: 'lateral-esq',
      edgeIds: ['F.lateral', 'C.lateral'],
      faceContact: 'Montagem direta; acabamento: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
      nominalLengthMm: Math.round(pecas[0].bordas.lateral.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0) * 10) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.costurasRetas,
      technicalAllowanceMm: politicasReserva.lateral.margemTecnicaMm,
      adjustmentReserveMm: politicasReserva.lateral.reservaAjusteMm,
      cuttingReserveMm: 0,
      toleranceMm: politicasReserva.lateral.toleranciaCosturaMm,
      trimAfterGate: 'G7_PROVA_FISICA_APROVADA',
    },
    {
      id: 'lateral-dir',
      edgeIds: ['F.lateral', 'C.lateral'],
      faceContact: 'Montagem direta; acabamento: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
      nominalLengthMm: Math.round(pecas[0].bordas.lateral.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0) * 10) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.costurasRetas,
      technicalAllowanceMm: politicasReserva.lateral.margemTecnicaMm,
      adjustmentReserveMm: politicasReserva.lateral.reservaAjusteMm,
      cuttingReserveMm: 0,
      toleranceMm: politicasReserva.lateral.toleranciaCosturaMm,
      trimAfterGate: 'G7_PROVA_FISICA_APROVADA',
    },
    {
      id: 'entreperna-esq',
      edgeIds: ['F.interna', 'C.interna'],
      faceContact: 'Montagem direta; acabamento: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
      nominalLengthMm: Math.round(pecas[0].bordas.interna.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0) * 10) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.costurasRetas,
      technicalAllowanceMm: politicasReserva.interna.margemTecnicaMm,
      adjustmentReserveMm: politicasReserva.interna.reservaAjusteMm,
      cuttingReserveMm: 0,
      toleranceMm: politicasReserva.interna.toleranciaCosturaMm,
      trimAfterGate: 'G7_PROVA_FISICA_APROVADA',
    },
    {
      id: 'entreperna-dir',
      edgeIds: ['F.interna', 'C.interna'],
      faceContact: 'Montagem direta; acabamento: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
      nominalLengthMm: Math.round(pecas[0].bordas.interna.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0) * 10) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.costurasRetas,
      technicalAllowanceMm: politicasReserva.interna.margemTecnicaMm,
      adjustmentReserveMm: politicasReserva.interna.reservaAjusteMm,
      cuttingReserveMm: 0,
      toleranceMm: politicasReserva.interna.toleranciaCosturaMm,
      trimAfterGate: 'G7_PROVA_FISICA_APROVADA',
    },
    {
      id: 'gancho-continuo-em-u',
      edgeIds: ['F.gancho', 'C.gancho'],
      faceContact: 'Direito com direito em ponto reto; após a prova: ' + (usaHongKong ? 'viés Hong Kong 45°' : 'zigue-zague 3 pontinhos'),
      nominalLengthMm: Math.round((
        pecas[0].bordas.gancho.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0) +
        pecas[1].bordas.gancho.reduce((acc, p, i, a) => i === 0 ? 0 : acc + Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]), 0)
      ) * 10) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.curvasFechadas,
      technicalAllowanceMm: politicasReserva.gancho.margemTecnicaMm,
      adjustmentReserveMm: 0,
      cuttingReserveMm: 0,
      toleranceMm: politicasReserva.gancho.toleranciaCosturaMm,
      trimAfterGate: 'G7_PROVA_FISICA_APROVADA',
    },
    {
      id: 'cintura-e-cos',
      edgeIds: cosIntegrado ? ['F.cintura_dobrada', 'C.cintura_dobrada'] : ['COS', 'Corpo.cintura'],
      faceContact: cosIntegrado
        ? 'canal estendido dobrado para o avesso formando túnel no próprio corpo'
        : 'tira reta medida no short já provado (lap-and-snip) -> fechar anel -> unir direito c/ direito',
      nominalLengthMm: Math.round(medidas.aberturaAntesDoElasticoCm * 100) / 10,
      intendedEaseMm: 0,
      techniqueId: finishSelection.cinturaCos,
      technicalAllowanceMm: politicasReserva.cintura.margemTecnicaMm,
      adjustmentReserveMm: 0,
      cuttingReserveMm: politicasReserva.tira_cos.reservaCorteMm,
      toleranceMm: politicasReserva.tira_cos.toleranciaCosturaMm,
      trimAfterGate: cosIntegrado ? 'NA_JUSTIFICADO' : 'apos_medir_corpo_montado',
    },
  ];

  const operacoesBrutas = [
    {
      id: 'op-1-prelavar-e-conferir-escala',
      estagio: 'estagio_1_corte',
      titulo: 'Pré-lavar o tecido e conferir o quadrado 5×5 cm na folha 1',
      preCondicoes: ['Receber PDF A4 1:1 e tecido plano escolhido'],
      pecasEnvolvidas: ['Folha 1 A4', 'Tecido inteiro'],
      facesContato: 'N/A (preparação)',
      camadasLivres: 'Tecido aberto após lavar e secar',
      linhaCosturaNominal: 'N/A',
      estadoInicial: `Tecido (${entradas.tecido}) ainda sem pré-encolhimento ou recém-passado.`,
      acao: 'Imprima apenas a página 1 em escala 100% e meça o quadrado 5×5 cm nos dois eixos. Pré-lave e passe o tecido do avesso em temperatura média sem torcer nem esticar.',
      direcao: 'Sentido do fio (paralelo à ourela)',
      alfinetes: 'Ainda não alfinetar',
      maquinaConfig: 'Ferro temperatura média (lã/seda) com pano protetor se necessário',
      estadoFinal: 'Quadrado A4 mede exatamente 50 × 50 mm; tecido pré-encolhido e alinhado pelo fio.',
      inspecao: 'O quadrado deu 5,0 cm na horizontal E na vertical?',
      eSeDerErrado: 'Se o quadrado medir diferente de 5,0 cm, reimprima escolhendo "Tamanho real / 100%" (nunca "Ajustar à página").',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-2-cortar-com-reservas-e-riscar-nominal',
      estagio: 'estagio_1_corte',
      titulo: `Cortar na linha externa (com reservas de segurança) e riscar a linha nominal a giz`,
      preCondicoes: ['op-1-prelavar-e-conferir-escala'],
      pecasEnvolvidas: cosIntegrado ? ['Frente (2x espelho)', 'Costas (2x espelho)'] : ['Frente (2x espelho)', 'Costas (2x espelho)', `Tira Cós c/ +${reservaCosCm} cm de sobra`],
      facesContato: 'Tecido direito para cima ou dobrado direito com direito',
      camadasLivres: 'Cada peça separada sem dobras sob a tesoura',
      linhaCosturaNominal: `Riscar a giz removível no avesso a ${latTotalCm} cm da borda lateral, ${entTotalCm} cm na entreperna, ${ganchoTecCm} cm no gancho e ${barraTotalCm} cm na barra`,
      estadoInicial: 'Folhas coladas e alinhadas pelas letras/cruzes de sobreposição.',
      acao: cosIntegrado
        ? `Corte 2 Frentes e 2 Costas espelhadas pela LINHA CONTÍNUA EXTERNA (já inclui ${latTotalCm} cm laterais, ${entTotalCm} cm entrepernas e ${barraTotalCm} cm barra, mais a extensão superior do cós integrado). Transfira para o avesso a giz a LINHA TRACEJADA NOMINAL de costura e os piques (1 lateral, 2 entreperna) sem picotar fundo.`
        : `Corte 2 Frentes e 2 Costas espelhadas pela LINHA CONTÍNUA EXTERNA (inclui ${latTotalCm} cm laterais, ${entTotalCm} cm entrepernas e ${barraTotalCm} cm barra) e a tira do cós de ${fmt(medidas.comprimentoTiraCosCm)} × ${fmt(medidas.larguraTiraCosCm)} cm (que já inclui +${reservaCosCm} cm de reserva!). Transfira para o avesso a giz a linha nominal de costura e os piques sem picotar fundo.`,
      direcao: 'Alinhar a seta do fio paralela à ourela nos dois extremos',
      alfinetes: 'Alfinetar o papel apenas dentro das margens ou usar pesos',
      maquinaConfig: 'Corte com tesoura apoiada na mesa + giz de alfaiate removível',
      estadoFinal: cosIntegrado
        ? '4 peças cortadas em espelho (2 Frentes, 2 Costas) com linha nominal visível pelo avesso.'
        : '5 peças cortadas (2 Frentes, 2 Costas, 1 Tira de Cós com reserva) com linha nominal riscada pelo avesso.',
      inspecao: 'Com as duas Frentes lado a lado pelo direito, os ganchos apontam para lados opostos (espelho correto)?',
      eSeDerErrado: 'Se cortou duas peças pro mesmo lado em tecido estampado, corte apenas 1 nova peça espelhada antes de iniciar a costura.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-3-prova-fechar-pernas-ponto-longo',
      estagio: 'estagio_2_prova_reversivel',
      titulo: ganchosPrimeiro ? 'Costure os dois ganchos na mesa' : 'Monte as duas pernas',
      preCondicoes: ['op-2-cortar-com-reservas-e-riscar-nominal'],
      pecasEnvolvidas: ganchosPrimeiro
        ? ['Frente Esq + Frente Dir', 'Costas Esq + Costas Dir']
        : ['Frente Esq + Costas Esq', 'Frente Dir + Costas Dir'],
      facesContato: !ganchosPrimeiro && usaFrancesa ? 'Avesso com avesso na primeira passada; direito com direito na segunda.' : 'Direito com direito.',
      camadasLivres: 'Apenas 2 camadas planas por costura',
      linhaCosturaNominal: ganchosPrimeiro
        ? `Costurar a ${ganchoTecCm} cm da borda na curva do gancho da Frente (F+F) e das Costas (C+C)`
        : `Costurar EXATAMENTE sobre o risco a giz da linha nominal (${latTotalCm} cm da borda lateral e ${entTotalCm} cm da borda entreperna)`,
      estadoInicial: '4 peças planas abertas com a linha nominal riscada a giz.',
      acao: ganchosPrimeiro ? `Separe Frente com Frente e Costas com Costas. Alfinete e costure os ganchos a ${ganchoTecCm} cm da borda crua em ponto reto.` : montarPernas,
      direcao: ganchosPrimeiro
        ? 'Do topo da cintura descendo até a ponta do bico do gancho (Frente depois Costas)'
        : 'Do topo da cintura até a barra na lateral; do bico do gancho até a barra na entreperna',
      alfinetes: 'Alfinetes perpendiculares com cabeça para fora, retirando 1 cm antes da agulha',
      maquinaConfig: "Singer HD6805C · Tecla 1 · ponto reto central 2,2–2,5 mm · sapatilha T",
      estadoFinal: "Ganchos unidos ou pernas fechadas, conforme a sequência escolhida.",
      inspecao: ganchosPrimeiro
        ? 'As duas pontas do bico do gancho coincidem na altura das entrepernas?'
        : 'Os dois tubos têm exatamente o mesmo comprimento e as bordas das barras coincidem?',
      eSeDerErrado: "Marque o trecho que precisa mudar, solte só esses pontos e confira de novo.",
      irreversivel: !ganchosPrimeiro && usaFrancesa,
      conferenciaLocalAntesDoAparo: !ganchosPrimeiro && usaFrancesa ? conferenciaFrancesa : undefined,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-4-prova-encaixar-gancho-em-u',
      estagio: 'estagio_2_prova_reversivel',
      titulo: ganchosPrimeiro ? 'Borboleta: feche a entreperna contínua e as laterais' : 'Encaixe as pernas e costure o U do gancho',
      preCondicoes: ['op-3-prova-fechar-pernas-ponto-longo'],
      pecasEnvolvidas: ganchosPrimeiro
        ? ['Frente aberta (F+F)', 'Costas abertas (C+C)']
        : ['Tubo Perna Esquerda', 'Tubo Perna Direita'],
      facesContato: ganchosPrimeiro && usaFrancesa ? 'Avesso com avesso na primeira passada; direito com direito na segunda.' : 'Direito com direito.',
      camadasLivres: ganchosPrimeiro
        ? 'Todas as camadas visíveis abertas na mesa sem tubo fechado por dentro'
        : 'Manter a parte de trás do tubo bem afastada da agulha para NÃO costurar a perna fechada',
      linhaCosturaNominal: ganchosPrimeiro
        ? `Seguir o risco nominal a ${entTotalCm} cm na entreperna contínua e ${latTotalCm} cm nas duas laterais`
        : `Seguir o risco nominal a ${ganchoTecCm} cm da borda na curva do gancho`,
      estadoInicial: ganchosPrimeiro ? 'Frente unida e Costas unida abertas como borboleta.' : 'Duas pernas tubulares separadas.',
      acao: ganchosPrimeiro ? montarPernas + ' Case primeiro a cruz e costure a entreperna de uma barra à outra.' : `Vire uma perna pelo direito e enfie-a na outra, do avesso. Encoste frente com frente e costas com costas. Alfinete primeiro a cruz da entreperna, depois os topos. Costure o U em ponto reto a ${ganchoTecCm} cm, com o restante do tubo afastado da agulha.`,
      direcao: ganchosPrimeiro
        ? 'Entreperna contínua (barra esq -> cruz -> barra dir) + 2 laterais da cintura à barra'
        : 'Topo da Frente -> Cruz da Entreperna -> Topo das Costas em passada contínua',
      alfinetes: 'Prenda a cruz com alfinete. Se esse encontro escorregar, alinhave só ali.',
      maquinaConfig: "Singer HD6805C · Tecla 1 · ponto reto central 2,2–2,5 mm · sapatilha T",
      estadoFinal: 'Short montado em peça única (sem cós definitivo e sem barra definitiva) pronto para vestir e provar.',
      inspecao: 'Olhando pelo direito entre as pernas: as 4 costuras formam uma cruz certinha sem pregas presas?',
      eSeDerErrado: "Marque o trecho que precisa mudar, solte só esses pontos e confira de novo.",
      irreversivel: ganchosPrimeiro && usaFrancesa,
      conferenciaLocalAntesDoAparo: ganchosPrimeiro && usaFrancesa ? conferenciaFrancesa : undefined,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-5-checkpoint-prova-fisica-no-corpo',
      estagio: 'estagio_2_prova_reversivel',
      titulo: usaFrancesa ? 'Prove o shorts com a francesa já fechada, antes do cós e da barra' : 'Prove o shorts no corpo antes de aparar as reservas',
      preCondicoes: ['op-4-prova-encaixar-gancho-em-u'],
      pecasEnvolvidas: ['Short montado', 'Elástico provisório', 'Barra dobrada provisória'],
      facesContato: 'Lado direito para fora, vestido no corpo',
      camadasLivres: "Reservas das costuras simples preservadas até a prova.",
      linhaCosturaNominal: "Teste a linha de costura atual, a barra dobrada e a posição do cós.",
      estadoInicial: "Short montado por inteiro, com cós e barra por concluir.",
      acao: `1) Dobre e alfinete a cintura na altura exata do cós (${cosIntegrado ? 'dobrando a extensão do canal para dentro' : `marcando os ${fmt(medidas.cosUtilCm)} cm do cós com elástico provisório`}) e dobre provisoriamente a barra até o comprimento que mais lhe agrada no espelho. 2) VISTA o shorts e teste: passa fácil pelo quadril? Em pé cai soltinho nas coxas e bumbum? SENTE-SE numa cadeira dura e agache: o gancho acompanha sem apertar a virilha nem repuxar atrás?`,
      direcao: 'Testar em pé -> caminhando -> sentada em cadeira dura -> espelho',
      alfinetes: 'Alfinetes de segurança fechados na dobra da barra, se necessário',
      maquinaConfig: 'N/A — Etapa de prova física humana (G6 -> G7)',
      estadoFinal: usaFrancesa ? 'Ajustes de gancho ou barra marcados. Se faltar largura na francesa, anote o trecho para rever o molde.' : 'Ajustes marcados a giz. Se servir, o ponto reto que já foi feito fica na peça.',
      inspecao: 'Aprovado em pé, andando e sentada? Só avance para o Estágio 3 quando o conforto estiver confirmado!',
      eSeDerErrado: "Marque o trecho que precisa mudar, solte só esses pontos e confira de novo.",
      irreversivel: false,
      requerCheckpointProvaG7: true,
    },
    {
      id: 'op-6-costura-definitiva-pernas-e-gancho',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: "Acabe as bordas e confira o gancho",
      preCondicoes: ['op-5-checkpoint-prova-fisica-no-corpo'],
      pecasEnvolvidas: ['Short aprovado na prova física'],
      facesContato: "Trabalhe pelo avesso nas bordas cruas.",
      camadasLivres: 'Gancho reforçado primeiro ou após pernas conforme técnica escolhida',
      linhaCosturaNominal: `Linha final validada na prova (${latTecCm} cm pernas após aparo, ${ganchoTecCm} cm gancho)`,
      estadoInicial: 'Ajustes da prova física confirmados no corpo (G7).',
      acao: usaFrancesa ? (usaHongKong ? 'Acabe as abas cruas do gancho com viés Hong Kong.' : 'Chuleie as bordas cruas do gancho com a Tecla 6.') : `Depois da prova, apare o excesso preservando ${latTecCm} cm na lateral e ${entTecCm} cm na entreperna. Chuleie as bordas com a Tecla 6. Se a linha serviu na prova, mantenha os pontos.`,
      direcao: "Conduza a borda crua pelo lado externo da sapatilha.",
      alfinetes: 'Perpendiculares; retirar antes da agulha',
      maquinaConfig: 'Singer HD6805C · Menu 1 · Tecla 1 (comp. 2,2 mm) + Tecla 6 (Zigue-Zague 3 Pontinhos 4,0×1,0 mm) · Tensão 4 · Pressão 2',
      estadoFinal: 'Corpo do short definitivamente costurado, reforçado na virilha e com avesso limpo/acabado.',
      inspecao: 'Puxar suavemente as costuras: linha firme sem pontos falhos e sem fios soltos?',
      eSeDerErrado: 'Se alguma costura enrugar na viscose, alivie um ponto a pressão do calcador (para 1,5) e passe a vapor sem arrastar o ferro.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-7-cos-medido-no-short-e-elastico',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: cosIntegrado
        ? 'Dobrar e fechar o Cós Integrado + passar e provar o elástico antes de cortar'
        : `Medir a Tira do Cós (+${reservaCosCm} cm de reserva) no short montado, aparar sobra, pregar e passar elástico`,
      preCondicoes: ['op-6-costura-definitiva-pernas-e-gancho'],
      pecasEnvolvidas: cosIntegrado ? ['Topo do short estendido', `Elástico ${fmt(entradas.larguraElasticoCm)} cm`] : ['Short montado', 'Tira do cós c/ reserva', `Elástico ${fmt(entradas.larguraElasticoCm)} cm`],
      facesContato: cosIntegrado
        ? 'Borda superior dobrada 1,2 cm + altura do canal para o avesso'
        : 'Direito do anel do cós contra direito do topo do short (ou dobra dupla envolvendo a borda)',
      camadasLivres: 'Deixar abertura de 8 cm nas costas para passar o elástico',
      linhaCosturaNominal: `Margem de 1,0 cm na cintura (ou dobra exata do canal de ${fmt(medidas.cosUtilCm)} cm)`,
      estadoInicial: 'Corpo do short com cintura aberta e medida real estabilizada.',
      acao: cosIntegrado
        ? `1) Acabe a borda superior crua com Tecla 6 (ou dobre 1,2 cm para dentro e vincar no ferro). 2) Dobre o canal (${fmt(medidas.cosUtilCm)} cm) para o avesso, alfinete em volta e pesponte pela linha inferior deixando 8 cm abertos nas costas. 3) Passe o elástico com alfinete de segurança (comece com ~${elProvaCm} cm sem cortar!), prove no quadril e cintura, feche sobrepondo 2,5 cm em quadrado com X (Tecla 5), feche os 8 cm e dê 4 travas verticais sobre as 4 costuras.`
        : `1) NÃO feche o anel do cós no chute! Envolva a tira (que tem +${reservaCosCm} cm de sobra) ao redor do topo do short já fechado e alfinete os 4 quadrantes; no centro das costas, faça as duas pontas se encontrarem exatas, marque a giz a linha de emenda, feche o anel direito com direito a 1 cm NESSA marca e SÓ ENTÃO apare o excesso da reserva! 2) Dobre o anel ao meio no ferro${cosEmbutido ? ' (ou vinque 1 cm interno se embutido na vala)' : ''}, pregue na cintura a 1,0 cm deixando 8 cm abertos nas costas. 3) Passe o elástico com alfinete de segurança, PROVE no quadril e cintura antes de cortar, feche em quadrado com X (Tecla 5), feche os 8 cm e faça 4 travas verticais.`,
      direcao: 'Costurar o canal em volta preservando o vão de 8 cm nas costas',
      alfinetes: 'Travar os 4 quadrantes (frente, costas, laterais) primeiro para distribuir por igual',
      maquinaConfig: 'Singer HD6805C · Menu 1 · Tecla 1 (comp. 2,4 mm) para o canal e Tecla 5 (Zigue-Zague) para fechar o elástico em caixa+X',
      estadoFinal: 'Cós assentado sem torcer e elástico testado no corpo sem apertar nem escapar.',
      inspecao: 'O elástico passa pelo quadril sem estalar a costura e volta confortável na cintura?',
      eSeDerErrado: 'Se o cós repuxar em algum quadrante, distribua novamente os 4 piques antes de fechar o anel; se o elástico estiver folgado/apertado, ajuste antes de fechar os 8 cm.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-8-barra-final-conferida-no-espelho',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: 'Acertar comprimento da barra após a prova, aparar sobra e costurar barra dupla limpa',
      preCondicoes: ['op-7-cos-medido-no-short-e-elastico'],
      pecasEnvolvidas: ['Boca das duas pernas'],
      facesContato: 'Dobra dupla voltada para o avesso (0,5 cm + 1,5 cm)',
      camadasLivres: 'Trabalhar com o braço livre da máquina (remover caixa de acessórios)',
      linhaCosturaNominal: '2,0 cm abaixo da altura final escolhida na prova',
      estadoInicial: 'Marcação da barra definida na prova física (com reserva de 3,5 cm ainda presente).',
      acao: 'Com o elástico já no lugar (pois o cós puxa levemente o short para a posição real de uso!), confirme no espelho a altura final das pernas. Apare deixando 2,0 cm abaixo da dobra desejada, passe uma costura guia a 0,5 cm se a viscose estiver escorregadia, dobre 0,5 cm + 1,5 cm no ferro e pesponte a 1,3 cm começando pela entreperna.',
      direcao: 'Circular a partir da costura da entreperna',
      alfinetes: 'Perpendiculares ao redor de toda a barra após vincar no ferro',
      maquinaConfig: 'Singer HD6805C · Menu 1 · Tecla 1 (comp. 2,5 mm) · Sapatilha T · Tensão 4',
      estadoFinal: 'Short finalizado, simétrico e com barra limpa e nivelada.',
      inspecao: 'As duas pernas têm o mesmo comprimento medindo da cruz da entreperna até a barra?',
      eSeDerErrado: 'Se uma perna ficar maior que a outra ou torcida, descosture o pesponto da barra e nivele usando o ferro antes de pespontar novamente.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
  ];

  const operationGraph = operacoesBrutas.map(op => OperationSchema.parse(op));

  // Ordem de montagem resumida compatível com v1 + enriquecida com estágios
  const ordemMontagemCompat = operationGraph.map((op, idx) => ({
    etapa: idx + 1,
    estagio: op.estagio,
    titulo: op.titulo,
    acao: op.acao,
    irreversivel: op.irreversivel,
    requerCheckpointProvaG7: op.requerCheckpointProvaG7,
  }));

  return {
    seamGraph,
    operationGraph,
    ordemMontagem: ordemMontagemCompat,
  };
}
