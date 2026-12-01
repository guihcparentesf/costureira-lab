import { OperationSchema } from './shorts-operations.mjs';

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/**
 * Grafo de Operações Reversível em 3 Estágios para Kimono-Cardigã Drop-Shoulder (Norma §10, §12, §13 e §15).
 * Observa isolamento estrito de nível (iniciante sem contaminação por termos avançados).
 */
export function construirGrafoOperacoesKimono({ medidas, entradas, nivel, politicasReserva, experiencia = 'iniciante' }) {
  const usaFrancesa = nivel === 'intermediario' || nivel === 'avancado';
  const latTotalCm = fmt(politicasReserva.lateral.distanciaTotalCorteMm / 10);
  const ombTotalCm = fmt(politicasReserva.ombro.distanciaTotalCorteMm / 10);
  const cavaCm = fmt(politicasReserva.cava_drop.distanciaTotalCorteMm / 10);
  const barraTotalCm = fmt(politicasReserva.barra_e_punho.distanciaTotalCorteMm / 10);
  const faixaReservaCm = fmt(politicasReserva.faixa_frontal_comprimento.reservaCorteMm / 10);
  const incluirBolsos = Boolean(entradas?.incluirBolsos);

  const operacoes = [
    {
      id: 'op-1-corte-com-reservas-kimono',
      estagio: 'estagio_1_corte',
      titulo: 'Pré-lavar tecido e cortar peças com reservas + piques de axila, ombro e dobra da faixa',
      preCondicoes: [],
      pecasEnvolvidas: incluirBolsos ? ['C', 'F', 'M', 'FX', 'B'] : ['C', 'F', 'M', 'FX'],
      facesContato: 'Tecido plano pré-lavado dobrado paralelo à ourela (Costas na dobra central)',
      camadasLivres: `Corte pela linha externa contínua (laterais/sob-manga ${latTotalCm} cm, ombro ${ombTotalCm} cm, cava ${cavaCm} cm, barra/punho ${barraTotalCm} cm)`,
      linhaCosturaNominal: `Transferir a giz pelo avesso a linha nominal, a dobra central da faixa e os piques (axila, topo ombro, quebra do decote). Faixa inclui +${faixaReservaCm} cm de sobra nas pontas`,
      estadoInicial: 'Tecido pré-lavado, seco e passado ao ferro',
      acao: 'Cortar 1 Costas na dobra, 2 Frentes espelhadas, 2 Mangas drop-shoulder espelhadas e 2 metades da Faixa Frontal na linha contínua externa. NÃO aparar nenhuma reserva ainda.',
      direcao: 'Seta do fio paralela à ourela em todas as peças',
      alfinetes: 'Perpendiculares longe da linha de corte ou pesos de corte em viscose fluida',
      maquinaConfig: 'Tesoura bem amolada; giz de alfaiate ou caneta térmica testada no retalho',
      estadoFinal: 'Peças recortadas com o degrau de +1 cm da reserva na axila e piques transferidos',
      inspecao: 'Piques de axila, ombro, cabeça da manga (1 pique Frente / 2 Costas) e dobra central legíveis',
      eSeDerErrado: 'Se esquecer de riscar a linha nominal, use a tabela de distância real na chapa antes de alinhavar.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-2-unir-ombros-prova-kimono',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'Prova Reversível: unir os ombros caídos (drop-shoulder) em ponto longo 4,0 mm na linha nominal',
      preCondicoes: ['op-1-corte-com-reservas-kimono'],
      pecasEnvolvidas: ['C', 'F'],
      facesContato: 'Direito da Frente contra Direito das Costas ao longo dos ombros',
      camadasLivres: 'Cavas abertas para acoplar a manga plana na etapa seguinte; decote e borda frontal livres',
      linhaCosturaNominal: 'Risco nominal do ombro (a reserva externa do ombro fica intacta)',
      estadoInicial: 'Costas inteira aberta + 2 Frentes espelhadas',
      acao: `Unir os dois ombros na linha nominal usando ponto longo de prova (4,0 mm sem retrocesso), encostando a borda cortada na marca de ${ombTotalCm} cm da chapa (ou seguindo o giz). Passar a ferro abrindo a costura suavemente.`,
      direcao: 'Do decote (HPS) até a ponta caída do ombro',
      alfinetes: 'Travar início no encontro do decote (ponto HPS) e ponta externa do ombro',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 (Sapatilha T) · Ponto 4,0 mm · SEM retrocesso',
      estadoFinal: 'Corpo aberto em "T" plano na mesa com as duas cavas retas alinhadas em V aberto',
      inspecao: 'Encontro do decote frente/costas contínuo em curva suave sem degrau para a faixa',
      eSeDerErrado: 'Se o decote ficar desnivelado no encontro, puxe a linha da bobina, realinhe os piques do ombro e recosture em 4,0 mm.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-3-acoplar-manga-plana-prova',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'Acoplar a manga drop-shoulder na cava aberta em peça plana (alinhavo à mão + 4,0 mm)',
      preCondicoes: ['op-2-unir-ombros-prova-kimono'],
      pecasEnvolvidas: ['C', 'F', 'M'],
      facesContato: 'Direito da cabeça da manga contra Direito da cava aberta Frente + Costas',
      camadasLivres: 'Laterais do corpo e costura inferior da manga ainda totalmente abertas na mesa',
      linhaCosturaNominal: `Linha nominal da cava a ${cavaCm} cm (cabeça plana desenhada sob medida sem sobra de embebimento)`,
      estadoInicial: 'Ombros alinhavados em peça aberta e mangas planas',
      acao: 'Casar o pique central da cabeça da manga com a costura do ombro e as extremidades com os piques da axila (1 pique Frente, 2 Costas). Alinhavar à mão (5 mm) nas duas pontas da cava se o tecido escorregar e costurar em ponto longo 4,0 mm sem retrocesso.',
      direcao: 'Da ponta frontal da axila até a ponta traseira da axila com a peça aberta sobre a mesa',
      alfinetes: 'Travar topo do ombro e as duas pontas da axila primeiro',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 · Ponto 4,0 mm · SEM retrocesso (cava aberta 1,0 cm)',
      estadoFinal: 'Corpo + mangas abertos planos prontos para fechar a costura contínua lateral/braço',
      inspecao: 'Sem preguinhas na curva suave da cabeça da manga; ponta da manga coincide exatamente com o pique da axila',
      eSeDerErrado: 'Solte apenas o trecho desalinhado puxando a bobina e volte a casar os piques (1 Frente / 2 Costas).',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-4-lateral-continua-e-alinhavo-faixa',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'Fechar lateral + sob-manga numa passada só (4,0 mm) e alinhavar dobras provisórias',
      preCondicoes: ['op-3-alinhavar-cabeca-manga-prova', 'op-3-acoplar-manga-plana-prova'].slice(1),
      pecasEnvolvidas: ['C', 'F', 'M', 'FX'],
      facesContato: 'Direito com Direito dobrado sobre a linha do ombro alinhando punho -> axila -> barra',
      camadasLivres: 'Borda frontal/decote e barras aguardando confirmação no espelho',
      linhaCosturaNominal: `Linha nominal contínua (com reserva +1,0 cm intacta por fora; guiar pela marca de ${latTotalCm} cm ou risco a giz)`,
      estadoInicial: 'Corpo em cruz plano com mangas aplicadas',
      acao: 'Alinhavar à mão (5 mm) exatamente sobre a cruz das costuras na axila para não formar degrau. Costurar numa única linha contínua do punho até a barra em ponto 4,0 mm sem retrocesso. Unir as 2 metades da Faixa Frontal em CB, vincar ao meio e alinhavar provisoriamente (à mão 8 mm) ao redor do decote/frente + dobrar barras provisórias.',
      direcao: 'Do punho até a barra lateral (parando na eventual fenda lateral, se houver)',
      alfinetes: 'Travar a cruz da axila, boca do punho e barra',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 · Ponto 4,0 mm · SEM retrocesso + Alinhavo à mão na cruz da axila e barra',
      estadoFinal: 'Kimono completo montado reversivelmente com reservas intactas para vestir e testar',
      inspecao: 'Cruz da axila alinhada sem degrau e barras alinhavadas sem alfinetes soltos espetando',
      eSeDerErrado: 'Em viscose escorregadia, faça alinhavo à mão antes na cruz da axila e solte facilmente o ponto 4,0 mm se precisar soltar largura.',
      irreversivel: false,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-5-checkpoint-prova-kimono-g7',
      estagio: 'estagio_2_prova_reversivel',
      titulo: 'CHECKPOINT G6 → G7: Provar kimono no corpo (movimento dos braços, decote e barra) antes de aparar',
      preCondicoes: ['op-4-lateral-continua-e-alinhavo-faixa'],
      pecasEnvolvidas: ['C', 'F', 'M', 'FX'],
      facesContato: 'Kimono vestido sobre uma blusa/regata básica no corpo',
      camadasLivres: 'Todas as reservas ainda inteiras por dentro e pontas inferiores da faixa com sobra',
      linhaCosturaNominal: 'Caimento confirmado em pé, abraçando os ombros, erguendo os braços e sentada',
      estadoInicial: 'Kimono inteiro alinhavado/ponto longo',
      acao: 'Vista o kimono, erga e estique os braços à frente, sente e confira no espelho: (1) queda do ombro e estabilidade no pescoço (não escorrega para trás); (2) largura da manga e conforto na axila; (3) altura da barra e punho; (4) ponto exato onde a Faixa Frontal encontra a barra pronta. Registre ajustes ANTES de aparar qualquer reserva.',
      direcao: 'Inspeção 360° em pé e sentada',
      alfinetes: 'Marcar ajuste na barra/punho ou ponta real da faixa com giz/alfinete de segurança',
      maquinaConfig: 'Sem costura nesta etapa — checkpoint humano obrigatório G7',
      estadoFinal: 'Ajustes de largura, comprimento e faixa aprovados no corpo real',
      inspecao: 'Braços livres, ombro assentado, decote não abre demais nem puxa e comprimento confirmado',
      eSeDerErrado: 'Aproveite as reservas de prova (+1,0 cm lateral/sob-manga, +0,5 cm ombro, +1,5 cm barra/punho e +' + faixaReservaCm + ' cm na faixa) sem cortar peça nova.',
      irreversivel: false,
      requerCheckpointProvaG7: true,
    },
    {
      id: 'op-6-acabamento-corpo-mangas-pos-g7',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: usaFrancesa
        ? 'Após G7: Aplicar Costura Francesa limpa nos ombros, cavas retas e lateral/sob-manga'
        : 'Após G7: Costura definitiva (2,2–2,5 mm), aparo das reservas e chuleado Tecla 6',
      preCondicoes: ['op-5-checkpoint-prova-kimono-g7'],
      pecasEnvolvidas: ['C', 'F', 'M'],
      facesContato: usaFrancesa
        ? '1ª passada Avesso c/ Avesso (0,5 cm), aparo para 3 mm e 2ª passada Direito c/ Direito (1,0 cm) encapsulando tudo'
        : 'Direito com Direito na linha aprovada; bordas finalizadas juntas ou abertas com Tecla 6',
      camadasLivres: 'Frente/decote abertos para embutir a Faixa Frontal e barras abertas',
      linhaCosturaNominal: `Margem técnica ${fmt(medidas.margemEstruturalCm)} cm estruturais após o aparo da reserva`,
      estadoInicial: 'Prova aprovada (G7)',
      acao: usaFrancesa
        ? 'Solte o ponto longo de prova, apare as reservas deixando exatamente 1,5 cm nas retas/cava e execute a Costura Francesa em duas passadas limpas (0,5 cm pelo direito -> virar -> 1,0 cm pelo avesso).'
        : 'Costure definitivamente (2,2–2,5 mm) sobre o risco aprovado, só agora apare o excesso da reserva na linha pontilhada deixando 1,0 cm e sele as bordas com Tecla 6 (Zigue-Zague 3 Pontinhos 4,0×1,0 mm).',
      direcao: 'Ombros -> cavas planas -> costura contínua punho-axila-barra',
      alfinetes: 'Manter a cruz da axila travada ao recosturar',
      maquinaConfig: usaFrancesa
        ? 'HD6805C Menu 1 · Tecla 1 (2,0–2,2 mm) com aparo intermediário de 3 mm'
        : 'HD6805C Menu 1 · Tecla 1 (2,2–2,5 mm) + Tecla 6 (4,0–4,5 × 1,0 mm nas bordas)',
      estadoFinal: 'Corpo e mangas estruturalmente fechados com avesso limpo e resistente',
      inspecao: 'Nenhum fio solto desfiando e axila plana ao vestir',
      eSeDerErrado: 'Se alguma margem ficar repuxada na cava ao virar, solte apenas 3 cm na região da axila e passe ferro a vapor.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
    {
      id: 'op-7-faixa-embutida-e-barras-definitivas',
      estagio: 'estagio_3_acabamento_definitivo',
      titulo: 'Após G7: Dobrar barra/punhos duplos, medir e pregar Faixa Frontal Contínua sanduíche',
      preCondicoes: ['op-6-acabamento-corpo-mangas-pos-g7'],
      pecasEnvolvidas: ['C', 'F', 'M', 'FX', ...(incluirBolsos ? ['B'] : [])],
      facesContato: 'Dobra dupla da barra/punho; Faixa Frontal pregada Direito c/ Direito e dobrada como sanduíche para o avesso',
      camadasLivres: 'Kimono pronto para usar',
      linhaCosturaNominal: `Faixa pronta ${fmt(medidas.larguraFaixaFrontalCm)} cm · barras duplas dobradas conforme prova`,
      estadoInicial: 'Corpo e mangas com costuras definitivas e reservas aparadas',
      acao: `1) Dobre e pesponte definitivamente as barras da manga e inferior na altura aprovada (alinhavando à mão a dobra dupla se for viscose). 2) Meça a Faixa Frontal ao redor do kimono JÁ com a barra pronta, marque o fim exato das pontas, feche as pontas Direito c/ Direito a 1,0 cm e só então apare a sobra (+${faixaReservaCm} cm). 3) Pregue a face externa da faixa a 1,0 cm (casando piques CB e ombros), vire a dobra pré-vincada por dentro cobrindo a costura e finalize com alinhavo à mão + pesponto na vala (ou rente à borda da faixa).`,
      direcao: 'Do centro costas do decote descendo igualmente pelos dois lados frontais até a barra',
      alfinetes: 'Casar pique CB com Centro Costas e piques de ombro antes de alfinetar as frentes sem esticar o decote',
      maquinaConfig: 'HD6805C Menu 1 · Tecla 1 · Ponto 2,4–2,8 mm (pesponto na vala ou a 2 mm da borda) + vapor moderado',
      estadoFinal: 'Kimono-Cardigã finalizado com avesso limpo e faixa contínua assentada',
      inspecao: 'As duas pontas frontais têm exatamente a mesma altura na barra e o decote não ondula',
      eSeDerErrado: 'Se uma ponta ficar mais comprida na barra ao pregar a faixa, você ainda não cortou a sobra: descose os últimos 15 cm, reacomode sem esticar a frente e nivele na barra antes de aparar.',
      irreversivel: true,
      requerCheckpointProvaG7: false,
    },
  ];

  return {
    experienciaAvaliada: experiencia,
    operationGraph: operacoes.map(op => OperationSchema.parse(op)),
  };
}
