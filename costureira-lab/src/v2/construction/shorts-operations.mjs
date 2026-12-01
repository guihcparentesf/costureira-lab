import { z } from 'zod';

/**
 * SeamGraph e OperationGraph do Short de Tecido Plano v2 (Norma §5, §10, §12, §13 e §15).
 * Estrutura em 3 estágios obrigatórios:
 *   Estágio 1: Preparação e Corte com Reservas de Segurança
 *   Estágio 2: Montagem Reversível de Prova + Checkpoint G6 -> G7 (NUNCA aparar ou fazer francesa antes!)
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
  requerCheckpointProvaG7: z.boolean(),
}).strict();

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

  const seamGraph = [
    {
      id: 'lateral-esq',
      edgeIds: ['F.lateral', 'C.lateral'],
      faceContact: 'direito-com-direito na prova; após G7: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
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
      faceContact: 'direito-com-direito na prova; após G7: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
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
      faceContact: 'direito-com-direito na prova; após G7: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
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
      faceContact: 'direito-com-direito na prova; após G7: ' + (usaFrancesa ? 'francesa (0,5 + 1,0 cm)' : 'zigue-zague 3 pontinhos'),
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
      faceContact: 'direito-com-direito na prova (ponto longo 3,8 mm); após G7: costura 2,0 mm + reforço 2 mm + ' + (usaHongKong ? 'viés Hong Kong 45°' : 'zigue-zague 3 pontinhos'),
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
      titulo: ganchosPrimeiro
        ? 'Montagem de Prova (REVERSÍVEL · Ganchos Primeiro): fechar ganchos Frente e Costas com ponto longo'
        : 'Montagem de Prova (REVERSÍVEL · Tubos): fechar laterais e entrepernas com ponto longo na linha nominal',
      preCondicoes: ['op-2-cortar-com-reservas-e-riscar-nominal'],
      pecasEnvolvidas: ganchosPrimeiro
        ? ['Frente Esq + Frente Dir', 'Costas Esq + Costas Dir']
        : ['Frente Esq + Costas Esq', 'Frente Dir + Costas Dir'],
      facesContato: usaFrancesa
        ? 'Direito com direito na prova (NÃO faça Costura Francesa nem apare a margem ainda!)'
        : 'Direito com direito na prova (NÃO passe zigue-zague nem apare a reserva ainda!)',
      camadasLivres: 'Apenas 2 camadas planas por costura',
      linhaCosturaNominal: ganchosPrimeiro
        ? `Costurar a ${ganchoTecCm} cm da borda na curva do gancho da Frente (F+F) e das Costas (C+C)`
        : `Costurar EXATAMENTE sobre o risco a giz da linha nominal (${latTotalCm} cm da borda lateral e ${entTotalCm} cm da borda entreperna)`,
      estadoInicial: '4 peças planas abertas com a linha nominal riscada a giz.',
      acao: ganchosPrimeiro
        ? 'Una Frente Esq + Frente Dir direito com direito pela curva do gancho e passe ponto reto longo de prova (3,8–4,0 mm sem retrocesso) sobre o risco nominal. Faça o mesmo com Costas Esq + Costas Dir. NÃO passe zigue-zague nem reforce ainda!'
        : 'Em cada par (Esquerdo e Direito), encoste direito com direito, alinhe os piques (1 pique lateral, 2 piques entreperna) e passe uma costura PROVISÓRIA DE PROVA com ponto reto longo (3,8 a 4,0 mm) exatamente em cima do risco nominal a giz. NÃO faça zigue-zague nem apare a reserva ainda!',
      direcao: ganchosPrimeiro
        ? 'Do topo da cintura descendo até a ponta do bico do gancho (Frente depois Costas)'
        : 'Do topo da cintura até a barra na lateral; do bico do gancho até a barra na entreperna',
      alfinetes: 'Alfinetes perpendiculares com cabeça para fora, retirando 1 cm antes da agulha',
      maquinaConfig: 'Singer HD6805C · Menu 1 · Tecla 1 (Ponto Reto Central) · Comprimento 3,8–4,0 mm (ponto largo de prova) · Sapatilha T · Tensão 4 · Pressão 2',
      estadoFinal: ganchosPrimeiro
        ? 'Peça Frente aberta e peça Costas aberta em formato plano de "borboleta" sobre a mesa.'
        : 'Dois tubos de perna separados (Esquerda e Direita) com reserva lateral/entreperna intacta pelo avesso.',
      inspecao: ganchosPrimeiro
        ? 'As duas pontas do bico do gancho coincidem na altura das entrepernas?'
        : 'Os dois tubos têm exatamente o mesmo comprimento e as bordas das barras coincidem?',
      eSeDerErrado: 'Como está em ponto longo de 4 mm sem retrocesso, basta puxar a linha da bobina para soltar facilmente.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-4-prova-encaixar-gancho-em-u',
      estagio: 'estagio_2_prova_reversivel',
      titulo: ganchosPrimeiro
        ? 'Manobra Borboleta (Prova): fechar entrepernas contínuas e laterais planas com ponto longo'
        : 'Manobra em U do Gancho (Prova): encaixar uma perna na outra e costurar o U em ponto longo',
      preCondicoes: ['op-3-prova-fechar-pernas-ponto-longo'],
      pecasEnvolvidas: ganchosPrimeiro
        ? ['Frente aberta (F+F)', 'Costas abertas (C+C)']
        : ['Tubo Perna Esquerda', 'Tubo Perna Direita'],
      facesContato: 'Direito com direito na mesa plana; reservas laterais e de entreperna intactas',
      camadasLivres: ganchosPrimeiro
        ? 'Todas as camadas visíveis abertas na mesa sem tubo fechado por dentro'
        : 'Manter a parte de trás do tubo bem afastada da agulha para NÃO costurar a perna fechada',
      linhaCosturaNominal: ganchosPrimeiro
        ? `Seguir o risco nominal a ${entTotalCm} cm na entreperna contínua e ${latTotalCm} cm nas duas laterais`
        : `Seguir o risco nominal a ${ganchoTecCm} cm da borda na curva do gancho`,
      estadoInicial: ganchosPrimeiro ? 'Frente unida e Costas unida abertas como borboleta.' : 'Duas pernas tubulares separadas.',
      acao: ganchosPrimeiro
        ? '1) Coloque Frente aberta sobre Costas abertas Direito com Direito na mesa plana. 2) Alinhe primeiro a cruz central dos ganchos (tombando uma costura para a esquerda e outra para a direita) e prenda com alinhavo à mão nos 3 cm centrais. 3) Costure a entreperna inteira de uma barra à outra passando pela cruz em ponto longo (3,8–4,0 mm). 4) Feche as duas laterais da cintura à barra em ponto longo (4,0 mm) mantendo a reserva intacta. NÃO apare reservas ainda!'
        : '1) Deixe a Perna Esquerda do AVESSO. 2) Vire a Perna Direita para o DIREITO (estampa para fora) e enfie ela INTEIRA dentro da Perna Esquerda, alinhando Frente com Frente e Costas com Costas. 3) Na cruz do meio (encontro das entrepernas), tombe uma margem de costura para a esquerda e a outra para a direita para não acumular degrau grosso e trave com 1 alfinete na cruz. 4) Alfinete do topo da frente até a cruz e da cruz até o topo das costas sem esticar o viés da curva. 5) Costure em ponto longo (3,8 mm) no risco nominal, girando suavemente com o Botão 11 (Agulha Embaixo) no fundo do U.',
      direcao: ganchosPrimeiro
        ? 'Entreperna contínua (barra esq -> cruz -> barra dir) + 2 laterais da cintura à barra'
        : 'Topo da Frente -> Cruz da Entreperna -> Topo das Costas em passada contínua',
      alfinetes: '1 alfinete/alinhavo travando a cruz central + piques simples (lateral) e duplos (entreperna)',
      maquinaConfig: 'Singer HD6805C · Menu 1 · Tecla 1 · Comprimento 3,8–4,0 mm (SEM retrocesso) · Botão 11 na cruz',
      estadoFinal: 'Short montado em peça única (sem cós definitivo e sem barra definitiva) pronto para vestir e provar.',
      inspecao: 'Olhando pelo direito entre as pernas: as 4 costuras formam uma cruz certinha sem pregas presas?',
      eSeDerErrado: 'Se capturou prega ou deu degrau na cruz, solte só os 5 cm centrais do ponto longo e realinhe os piques.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-5-checkpoint-prova-fisica-no-corpo',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'CHECKPOINT OBRIGATÓRIO (G6 -> G7): Provar o shorts no corpo antes de qualquer acabamento',
      preCondicoes: ['op-4-prova-encaixar-gancho-em-u'],
      pecasEnvolvidas: ['Short montado em ponto longo', 'Elástico provisório / alfinetes', 'Barra dobrada provisória'],
      facesContato: 'Lado direito para fora, vestido no corpo',
      camadasLivres: 'Todas as reservas laterais/entrepernas/barra intactas pelo avesso',
      linhaCosturaNominal: 'Testar sobre o ajuste atual antes de tornar definitivo',
      estadoInicial: 'Short montado com ponto longo de prova e margens inteiras.',
      acao: `1) Dobre e alfinete a cintura na altura exata do cós (${cosIntegrado ? 'dobrando a extensão do canal para dentro' : `marcando os ${fmt(medidas.cosUtilCm)} cm do cós com elástico provisório`}) e dobre provisoriamente a barra até o comprimento que mais lhe agrada no espelho. 2) VISTA o shorts e teste: passa fácil pelo quadril? Em pé cai soltinho nas coxas e bumbum? SENTE-SE numa cadeira dura e agache: o gancho acompanha sem apertar a virilha nem repuxar atrás?`,
      direcao: 'Testar em pé -> caminhando -> sentada em cadeira dura -> espelho',
      alfinetes: 'Alfinetes de segurança ou dobra alinhavada na barra para não se furar ao sentar',
      maquinaConfig: 'N/A — Etapa de prova física humana (G6 -> G7)',
      estadoFinal: 'Ajustes de largura (usando a reserva lateral de 1 cm/borda = até +4 cm!), gancho ou comprimento marcados a giz.',
      inspecao: 'Aprovado em pé, andando e sentada? Só avance para o Estágio 3 quando o conforto estiver confirmado!',
      eSeDerErrado: 'Se apertou nas coxas/bumbum: solte a costura provisória da lateral e recuse/costure mais perto da borda aproveitando os +10 mm de reserva de cada aba (ganha até +4 cm na volta!). Se o comprimento estiver longo, marque a nova altura da barra a giz antes de cortar.',
      irreversivel: false,
      requerCheckpointProvaG7: true,
    },
    {
      id: 'op-6-costura-definitiva-pernas-e-gancho',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: usaFrancesa
        ? 'APÓS APROVAR A PROVA: Costura definitiva, aparo das reservas e Costura Francesa nas pernas'
        : 'APÓS APROVAR A PROVA: Costura definitiva (2,2 mm), reforço do gancho e aparo/acabamento das margens',
      preCondicoes: ['op-5-checkpoint-prova-fisica-no-corpo'],
      pecasEnvolvidas: ['Short aprovado na prova física'],
      facesContato: usaFrancesa
        ? 'Para Costura Francesa nas pernas: desfazer prova das retas -> aparar para 1,5 cm exatos -> 1ª passada 5 mm pelo direito -> aparar para 3 mm -> 2ª passada 10 mm pelo avesso'
        : 'Costurar definitivo pelo avesso -> aparar excesso da reserva deixando margem técnica -> acabar bordas',
      camadasLivres: 'Gancho reforçado primeiro ou após pernas conforme técnica escolhida',
      linhaCosturaNominal: `Linha final validada na prova (${latTecCm} cm pernas após aparo, ${ganchoTecCm} cm gancho)`,
      estadoInicial: 'Ajustes da prova física confirmados no corpo (G7).',
      acao: usaFrancesa
        ? `1) Passe a costura definitiva no gancho em U (2,0 mm) com 2ª costura de reforço a 2 mm dentro da margem no fundo da curva${usaHongKong ? ' e aplique o Viés Hong Kong a 45° nas duas abas do gancho' : ' e acabe as bordas com Tecla 6 (Zigue-Zague 3 Pontinhos)'}. 2) Só agora apare a reserva das laterais/entrepernas para ${latTecCm} cm exatos e execute a Costura Francesa (0,5 cm direito -> aparar 3 mm -> 1,0 cm avesso).`
        : `1) Passe a costura definitiva (comprimento 2,2–2,4 mm) nas laterais, entrepernas e gancho em U (com 2ª costura paralela de reforço a 2 mm apenas no fundo da curva do gancho). 2) Só agora apare a reserva extra deixando ${latTecCm} cm uniformes e passe a Tecla 6 (Zigue-Zague 3 Pontinhos, larg. 4,0–4,5 mm / comp. 1,0 mm) nas bordas.`,
      direcao: 'Costurar firme sem esticar a viscose; fita guia na chapa a 1,0 cm',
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
