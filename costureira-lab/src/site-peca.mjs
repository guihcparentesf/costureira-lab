import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { videoPorTecnica, NOTA_TRANSPARENCIA_VIDEOS } from './catalogo-videos.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE, QUANDO_ALINHAVAR } from './maquina.mjs';
import { conferir } from './modelo.mjs';
import { obterPerfilNivel } from './niveis.mjs';
import { QUADROS_POR_SEGUNDO as QUADROS_BLUSINHA, roteiroBlusinha3d, SEGUNDOS_POR_PASSO as SEGUNDOS_BLUSINHA } from './roteiro-blusinha-3d.mjs';
import { QUADROS_POR_SEGUNDO_KIMONO, roteiroKimono, SEGUNDOS_POR_PASSO_KIMONO } from './roteiro-kimono.mjs';
import { QUADROS_POR_SEGUNDO_SHORT, roteiroShort, SEGUNDOS_POR_PASSO_SHORT } from './roteiro-short-3d.mjs';

const templateUrl = new URL('../assets/tutorial/index.html', import.meta.url);
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function aulasShortDaBancada(modelo) {
  const [preparar, cortar, montar, unir, provar, acabar, cos, barra] = modelo.operationGraph;
  const borboleta = modelo.entradas.sequenciaMontagem === 'ganchos_primeiro';
  const passo = (op, diagramaId, pagina, extra = {}) => ({
    id: op.id, titulo: op.titulo, estagio: op.estagio, midia: 'diagrama',
    contexto: op.estadoInicial, ladoTecido: op.facesContato, margem: op.linhaCosturaNominal,
    passos: [op.acao, op.camadasLivres, op.alfinetes], confira: op.inspecao,
    seDerErrado: op.eSeDerErrado, maquina: op.maquinaConfig, pagina,
    diagramaId, marcoProvaShort: op.requerCheckpointProvaG7, ...extra,
  });
  return [
    { id: 'corte', titulo: '1. Prepare e corte', etapas: [passo(preparar, 'corte-pecas', 1), passo(cortar, 'corte-espelho', 2)] },
    { id: 'monte-e-prove', titulo: '2. Monte e prove', etapas: [
      { ...passo(montar, 'padrao-empilhar', 3), id: 'teste-retalho', titulo: 'Primeiro, teste a Singer em um retalho',
        margem: 'Alinhe a ponta da agulha sobre o risco, não a borda do tecido.',
        passos: [
          'Dobre um retalho do mesmo tecido em duas camadas. Risque uma linha e posicione a ponta da agulha sobre ela com a máquina parada.',
          'Abaixe a sapatilha. Faça os primeiros pontos devagar, em ponto reto longo, sem puxar o tecido nem costurar por cima de alfinetes.',
          'Vire o retalho e confira o avesso antes de passar para a peça.',
        ],
        confira: 'As duas faces têm pontos regulares, sem linha embolada?',
        seDerErrado: 'Pare e desligue a máquina. Não puxe o retalho nem acione o cortador se a agulha ou a linha estiver presa. Solte os fios acessíveis sem forçar; confira passagem da linha, bobina e agulha. Retome só depois de um teste limpo.',
      },
      passo(montar, borboleta ? 'corte-espelho' : 'padrao-empilhar', 3),
      passo(unir, borboleta ? 'corte-espelho' : 'gancho-tubos', 4),
      passo(provar, 'prova-final', 4),
    ] },
    { id: 'acabamento-pos-prova', titulo: '3. Só depois: acabamento', requerProvaShort: true, etapas: [
      passo(acabar, 'padrao-costura-perna', 5), passo(cos, 'cos-elastico', 7), passo(barra, 'barra-dupla', 8),
    ] },
  ];
}

export function construirProgramaSiteShort({
  id,
  modelo,
  pacoteClo,
  briefingPngs = null,
  provador3d = null,
  temBlender = false,
  blenderPrefix = '../',
  arquivosRelativos = null,
}) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const arquivos = arquivosRelativos ?? [
    { label: 'Molde A4 (PDF)', href: '../01-molde-short-a4.pdf' },
    { label: 'Guia Ilustrado (PDF)', href: '../02-guia-ilustrado-short.pdf' },
    { label: 'Desenho Técnico (SVG)', href: '../03-desenho-tecnico-short.svg' },
    { label: 'Onde Medir (SVG)', href: '../05-onde-medir-short.svg' },
    { label: 'Plano de Corte (SVG)', href: '../06-plano-de-corte-short.svg' },
    { label: 'Benchmark anatômico (SVG)', href: '../07-benchmark-formas-reais.svg' },
    { label: 'Barra original × Shale (SVG)', href: '../08-comparacao-barra-shale.svg' },
    { label: 'Briefing & Kit de Prova (MD)', href: '../kit-de-prova.md' },
  ];

  const resumoMargens = (m.reservaLateralCm ?? 0) > 0
    ? `Corte c/ reserva: Lat ${fmt(m.margemLateralCm)} cm (${fmt(m.margemTecnicaLateralCm)} + ${fmt(m.reservaLateralCm)}) · Ent ${fmt(m.margemEntrepernaCm)} cm · Gancho ${fmt(m.margemGanchoCm)} cm · Barra ${fmt(m.barraCm)} cm`
    : `Margens: Lat/Ent ${fmt(m.margemLateralCm)} cm · Gancho ${fmt(m.margemGanchoCm)} cm · Cós ${fmt(m.margemCinturaCm)} cm · Barra ${fmt(m.barraCm)} cm`;

  return {
    id,
    schemaVersion: '2.0.0',
    tipoPeca: 'short',
    pecaNome: 'Shorts de Tecido Plano com Cós de Elástico',
    statusMolde: modelo.statusMolde,
    demo: Boolean(e.demo),
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    experiencia: modelo.experienciaPerfil?.id ?? 'iniciante',
    construcaoCos: m.construcaoCos ?? 'cos_aplicado_reto',
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    guiaAlinhavo: QUANDO_ALINHAVAR,
    notaTransparenciaVideos: NOTA_TRANSPARENCIA_VIDEOS,
    benchmarkSvg: '../07-benchmark-formas-reais.svg',
    briefingPreditivo: modelo.briefingPreditivo ?? null,
    auditoria: modelo.auditoria ?? null,
    separacaoMedidas: modelo.separacaoMedidas ?? null,
    politicasReserva: modelo.politicasReserva ?? null,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao ?? null,
    planoValidacaoProgressiva: modelo.planoValidacaoProgressiva ?? null,
    comparativoConstrucaoCos: modelo.comparativoConstrucaoCos ?? null,
    comparativoSequenciaMontagem: modelo.comparativoSequenciaMontagem ?? null,
    sequenciaMontagem: e.sequenciaMontagem ?? 'tubos_primeiro',
    qualidade: modelo.qualidade ?? null,
    briefingPngs: briefingPngs ?? {
      emPe: '../briefing/01-onde-medir-em-pe.png',
      ganchoSentada: '../briefing/02-onde-medir-gancho-sentada.png',
    },
    provador3d: provador3d ?? null,
    segundos: SEGUNDOS_POR_PASSO_SHORT,
    fps: QUADROS_POR_SEGUNDO_SHORT,
    temBlender,
    blenderPrefix,
    arquivos,
    pecas: modelo.pecas,
    medidas: m,
    entradas: e,
    aulas: !temBlender ? aulasShortDaBancada(modelo) : roteiroShort(modelo).map(cap => ({
      ...cap,
      estagio: cap.id === 'corte'
        ? 'estagio_1_corte'
        : (/prova|pernas|gancho/i.test(cap.id) ? 'estagio_2_prova_reversivel' : 'estagio_3_acabamento_definitivo'),
    })),
    clo: null,
  };
}

export function construirProgramaSiteBlusinha({ id, modelo, pacoteClo, temBlender = false, blenderPrefix = '../', arquivosRelativos = null }) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const nivelId = perfil.id;
  const arquivos = arquivosRelativos ?? [
    { label: 'Molde A4 + Guia (PDF)', href: '../molde-a4.pdf' },
    { label: 'Benchmark Bella & Breanna (SVG)', href: '../07-benchmark-blusinha.svg' },
    { label: 'Briefing & Kit de Prova (MD)', href: '../kit-de-prova.md' },
    { label: 'Registro Técnico (JSON)', href: '../registro.json' },
  ];

  const resumoMargens = (m.reservaLateralCm ?? 0) > 0
    ? `Corte c/ reserva: Lat ${fmt(m.margemLateralCorteCm)} cm (${fmt(m.margemEstruturalCm)} + ${fmt(m.reservaLateralCm)}) · Ombro +${fmt(m.reservaOmbroCm)} cm · Cava ${fmt(m.margemCavaCm)} cm · Barra ${fmt(m.margemCm)} cm`
    : `Margens: Estruturais ${fmt(m.margemEstruturalCm)} cm · Cava ${fmt(m.margemCavaCm)} cm · Decote/barra ${fmt(m.margemCm)} cm · Túnel ${fmt(m.margemTunelCm)} cm`;

  const focoPorCap = {
    corte: ['F', 'C', 'M', 'RF', 'RC'],
    corpo: ['F', 'C'],
    revel: ['F', 'C', 'RF', 'RC'],
    barra: ['F', 'C'],
    manga: ['F', 'C', 'M'],
    elastico: ['M'],
    botoes: ['F'],
  };

  const margemCap = capId => {
    if (capId === 'corpo') {
      return nivelId === 'iniciante'
        ? `${fmt(m.margemEstruturalCm)} cm simples (direito com direito + zigue-zague/chuleado)`
        : `${fmt(m.margemEstruturalCm)} cm Costura Francesa (0,5 cm direito + 1,0 cm avesso)`;
    }
    if (capId === 'manga') return `${fmt(m.margemCavaCm)} cm na cava · ${fmt(m.margemEstruturalCm)} cm embaixo do braço`;
    if (capId === 'elastico') return `Túnel ${fmt(m.margemTunelCm)} cm (dobras de 0,5 + 1,7 cm)`;
    if (capId === 'barra') return 'Barra curva estreita (0,5 + 0,5 cm)';
    return `${fmt(m.margemCm)} cm`;
  };

  const roteiroBase = roteiroBlusinha3d(modelo).filter(cap => !cap.apoio);
  const aulasBase = roteiroBase.map(cap => ({
    id: cap.id,
    titulo: cap.titulo,
    parteDestacada: cap.id,
    estagio: cap.id === 'corte'
      ? 'estagio_1_corte'
      : (cap.id === 'corpo' ? 'estagio_2_prova_reversivel' : 'estagio_3_acabamento_definitivo'),
    etapas: cap.etapas.map((et, idx) => {
      const idPasso = `${cap.id}-${idx + 1}`;
      let midia = 'diagrama';
      let diagramaId = idPasso;
      let quadrosSequencia;
      let video = null;

      if (cap.id === 'corpo' && nivelId !== 'iniciante' && idx === 1) {
        midia = 'sequencia';
        diagramaId = 'francesa-1';
        video = videoPorTecnica('costura_francesa_1', nivelId);
        quadrosSequencia = [
          { titulo: '1. Avesso c/ Avesso', nota: 'Encostar lados internos no centro e costurar ombros/laterais a 0,5 cm pelo direito.' },
          { titulo: '2. Costura a 0,5 cm', nota: 'Passe a costura pelo lado bonito (direito).' },
          { titulo: '3. Aparar p/ 3 mm', nota: 'Apare o excesso de margem deixando 3 mm para trancar limpo.' },
        ];
      } else if (cap.id === 'corpo' && nivelId !== 'iniciante' && idx === 2) {
        midia = 'sequencia';
        diagramaId = 'francesa-2';
        video = videoPorTecnica('costura_francesa_2', nivelId);
        quadrosSequencia = [
          { titulo: '1. Virar p/ Avesso', nota: 'Vire direito com direito e vinque a borda no ferro.' },
          { titulo: '2. Fechar a 1,0 cm', nota: 'Costure pelo avesso a 1,0 cm prendendo a margem dentro.' },
          { titulo: '3. Avesso Limpo', nota: 'Total de 1,5 cm consumidos sem fios aparentes.' },
        ];
      } else if (cap.id === 'barra' && idx === 1) {
        midia = 'sequencia';
        diagramaId = 'barra-dupla';
        video = videoPorTecnica('barra_dupla', nivelId);
        quadrosSequencia = [
          { titulo: '1. Costura Guia', nota: 'Costura guia opcional a 0,5 cm ajuda a curvar a barra sem ondular.' },
          { titulo: '2. 1ª Dobra (0,5 cm)', nota: 'Vire 0,5 cm para o avesso e passe no ferro.' },
          { titulo: '3. 2ª Dobra + Pesponto', nota: 'Vire mais 0,5 cm escondendo a borda e costure rente.' },
        ];
      } else if (cap.id === 'elastico' && idx === 2) {
        video = videoPorTecnica('elastico_canal', nivelId);
      }

      return {
        id: idPasso,
        diagramaId,
        estagio: cap.id === 'corte'
          ? 'estagio_1_corte'
          : (cap.id === 'corpo' ? 'estagio_2_prova_reversivel' : 'estagio_3_acabamento_definitivo'),
        titulo: et.titulo,
        contexto: cap.resumo || et.titulo,
        ladoTecido: cap.id === 'revel' || cap.id === 'manga' ? 'Direito com direito' : 'Pelo avesso / mesa plana',
        margem: margemCap(cap.id),
        midia,
        pecasFoco: focoPorCap[cap.id] ?? ['F', 'C', 'M'],
        quadrosSequencia,
        passos: [et.acao],
        confira: et.confira,
        seDerErrado: 'Use ponto longo de prova (4,0 mm sem retrocesso) para testar encaixe de ombro, lateral e manga alinhavada à mão antes da costura definitiva.',
        video,
        detalhesTecnicos: {
          maquina: nivelId === 'avancado'
            ? 'HD6805C Menu 1 · Tecla 1 (4,0 mm na prova reversível; 2,2 mm definitivo) com Costura Francesa pós-prova nas retas (1,5 cm) e Tecla 0 (Sapatilha D) nas casas de botão.'
            : nivelId === 'intermediario'
              ? 'HD6805C Menu 1 · Tecla 1 (4,0 mm na prova reversível; 2,2–2,5 mm definitivo) com Costura Francesa pós-prova (0,5 + 1,0 cm) nos ombros/laterais e Tecla 0 nas casas.'
              : 'HD6805C Menu 1 · Tecla 1 (4,0 mm s/ retrocesso na prova reversível; 2,2–2,5 mm definitivo) + Tecla 6 (4,0–4,5 × 1,0 mm) nas bordas + Tecla 0 nas casas de botão.',
          mao: 'Alinhave a cabeça da manga à mão (5 mm) na cava antes de costurar em definitivo.',
          livro: `Páginas ${(cap.paginas || []).join(', ')} do PDF molde-a4.pdf.`,
        },
      };
    }),
  }));

  const capProvaBlusinha = {
    id: 'prova-reversivel',
    titulo: 'Prova Reversível (G7)',
    parteDestacada: 'corpo',
    estagio: 'estagio_2_prova_reversivel',
    etapas: [
      {
        id: 'prova-blusinha-1',
        diagramaId: 'corpo-1',
        estagio: 'estagio_2_prova_reversivel',
        titulo: 'Vestir em ponto longo 4,0 mm + manga alinhavada antes de aparar',
        contexto: 'Checkpoint obrigatório G6 → G7 antes de abrir casas de botão, aparar reservas ou fazer acabamento definitivo.',
        ladoTecido: 'Direito p/ fora no corpo; reservas intactas por dentro',
        margem: `Reservas ativas: Lat +${fmt(m.reservaLateralCm ?? 1)} cm · Ombro +${fmt(m.reservaOmbroCm ?? 0.5)} cm`,
        midia: 'diagrama',
        pecasFoco: ['F', 'C', 'M'],
        passos: [
          'Costure ombros e laterais na linha nominal em ponto longo 4,0 mm (sem retrocesso) e alinhe a manga na cava com alinhavo à mão (5 mm).',
          'Vista, feche o transpasse com alfinetes horizontais, erga os braços e sente para confirmar busto, cava e comprimento ANTES de aparar reservas ou abrir casas de botão.',
        ],
        confira: 'O centro frente não repuxa nos botões e o braço sobe livre sem erguer a barra inteira.',
        seDerErrado: 'Solte apenas o ponto longo 4,0 mm nas laterais/ombro e aproveite as reservas de corte.',
        video: null,
        detalhesTecnicos: {
          maquina: 'HD6805C Menu 1 · Tecla 1 · 4,0 mm sem retrocesso na montagem de prova.',
          mao: 'Alinhavo à mão (5 mm) na cabeça da manga e na curva da barra em viscose.',
          livro: 'Veja Portões G0–G7 e Reservas em kit-de-prova.md.',
        },
      },
    ],
  };
  const aulas = [...aulasBase.slice(0, 2), capProvaBlusinha, ...aulasBase.slice(2)];

  return {
    id,
    schemaVersion: '2.0.0',
    tipoPeca: 'blusinha',
    pecaNome: 'Blusinha de Tecido Plano com Decote Redondo e Botões',
    statusMolde: modelo.statusMolde ?? 'PROTÓTIPO PARA PROVA FÍSICA',
    demo: false,
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    experiencia: modelo.experienciaPerfil?.id ?? 'iniciante',
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    guiaAlinhavo: QUANDO_ALINHAVAR,
    notaTransparenciaVideos: NOTA_TRANSPARENCIA_VIDEOS,
    benchmarkSvg: '../07-benchmark-blusinha.svg',
    politicasReserva: modelo.politicasReserva ?? null,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao ?? null,
    planoValidacaoProgressiva: modelo.planoValidacaoProgressiva ?? null,
    qualidade: modelo.qualidade ?? null,
    auditoria: modelo.auditoria ?? null,
    segundos: SEGUNDOS_BLUSINHA,
    fps: QUADROS_BLUSINHA,
    temBlender,
    blenderPrefix,
    arquivos,
    pecas: modelo.pecas,
    medidas: m,
    entradas: e,
    aulas,
    clo: null,
  };
}

export function construirProgramaSiteVestido({ id, modelo, pacoteClo, arquivosRelativos = null }) {
  const m = modelo.medidas;
  const perfil = modelo.perfilNivel ?? obterPerfilNivel('iniciante');
  const nivelId = perfil.id;
  const demo = modelo.valores.tipo === 'demonstracao';
  const arquivos = arquivosRelativos ?? [
    { label: 'Molde A4 (PDF)', href: '../molde-a4.pdf' },
    { label: 'Molde Corpo (SVG)', href: '../molde-corpo.svg' },
    { label: 'Molde Detalhes (SVG)', href: '../molde-detalhes.svg' },
    { label: 'Checagem Técnica (MD)', href: '../checagem.md' },
  ];

  const resumoMargens = `Margens: Decote/Gola 1 cm · Laterais/Sob braço ${fmt(modelo.margemLateralCm ?? 1.2)} cm · Boca manga 2 cm · Prova barra 1,5 cm`;
  const pecasSite = modelo.pecas.map(p => ({
    ...p,
    linha: p.contorno,
  }));

  const aulas = [
    {
      id: 'corte',
      titulo: 'Corte na dobra e marcas',
      parteDestacada: 'corte',
      estagio: 'estagio_1_corte',
      etapas: [
        {
          id: 'corte-vestido-1',
          estagio: 'estagio_1_corte',
          titulo: 'Cortar corpo inteiriço, gola e revel',
          contexto: 'O corpo do vestido tem dobra central nos ombros (sem costura superior).',
          ladoTecido: 'Direito p/ baixo na dobra central ou mesa aberta',
          margem: resumoMargens,
          midia: 'diagrama',
          pecasFoco: ['corpo', 'gola', 'revel'],
          passos: [
            'Confira o quadrado de 5 × 5 cm na página 1 antes de imprimir as folhas do molde.',
            'Corte 1 corpo na dobra central pela linha externa com reservas intactas, 1 tira de gola (+4,0 cm de reserva) e 1 revel da fenda. NÃO corte o rasgo da fenda ainda.',
          ],
          confira: 'As linhas da dobra da frente, das costas e dos ombros permanecem sem margem extra.',
          seDerErrado: 'Não recorte a fenda vertical do decote antes de alinhavar e provar.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Marque os piques de ombro, cava, faixa e linha nominal com giz antes de tirar o papel.',
            mao: '',
            livro: 'Veja a miniatura e paginação completa em molde-a4.pdf.',
          },
        },
      ],
    },
    {
      id: 'prova-reversivel',
      titulo: 'Prova Reversível (G7)',
      parteDestacada: 'laterais',
      estagio: 'estagio_2_prova_reversivel',
      etapas: [
        {
          id: 'prova-vestido-1',
          diagramaId: 'laterais-1',
          estagio: 'estagio_2_prova_reversivel',
          titulo: 'Feche em ponto longo 4,0 mm + alinhave a gola antes de cortar a fenda',
          contexto: 'Checkpoint G6 → G7: garante passagem confortável pela cabeça e folga sob o braço/faixa antes de aparar reservas.',
          ladoTecido: 'Direito com direito na linha nominal riscada a giz',
          margem: `Corte c/ reserva lateral: ${fmt(modelo.margemLateralCorteCm ?? 2.2)} cm (técnica ${fmt(modelo.margemLateralCm ?? 1.2)} cm)`,
          midia: 'diagrama',
          pecasFoco: ['corpo', 'gola', 'revel'],
          passos: [
            'Alinhave à mão (5 mm) o revel no risco da fenda e a gola dobrada no decote; feche laterais e curva sob o braço na linha nominal com ponto longo 4,0 mm (sem retrocesso).',
            'Vista o vestido, teste passagem da cabeça com a fenda posicionada, levante os braços e marque no Centro Frente onde a gola encosta (usando os +4 cm de reserva da tira).',
          ],
          confira: 'A cabeça passa sem forçar e as laterais permitem soltar caso a cintura/busto peçam espaço.',
          seDerErrado: 'Solte apenas o ponto longo 4,0 mm e aproveite +1,0 cm de reserva por borda lateral.',
          video: null,
          detalhesTecnicos: {
            maquina: 'HD6805C Menu 1 · Tecla 1 · 4,0 mm sem retrocesso (somente prova reversível).',
            mao: 'Alinhavo à mão (5 mm) para prender gola e revel provisórios.',
            livro: 'Confira Portões G0–G7 e passagem de cabeça em checagem.md.',
          },
        },
      ],
    },
    {
      id: 'fenda-revel',
      titulo: 'Fenda frontal e revel',
      parteDestacada: 'revel',
      estagio: 'estagio_3_acabamento_definitivo',
      etapas: [
        {
          id: 'fenda-revel-1',
          estagio: 'estagio_3_acabamento_definitivo',
          titulo: 'Aplicar o revel sobre a marcação da fenda',
          contexto: `Fenda frontal com ${fmt(m.fendaMm / 10)} cm a partir da borda crua (após validar G7).`,
          ladoTecido: 'Direito do revel contra direito da frente',
          margem: 'Contorno de pesponto em U a 2 mm da abertura',
          midia: 'diagrama',
          pecasFoco: ['revel', 'corpo'],
          passos: [
            'Alinhe o centro do revel ao risco central da fenda pelo lado direito da frente (alinhave à mão em viscose escorregadia).',
            'Costure o contorno fino em V/U estreito descendo até a ponta e só então corte entre as costuras.',
          ],
          confira: 'Ao virar para o avesso e passar, o recorte fica limpo e sem franzir na ponta inferior.',
          seDerErrado: 'Se repuxar no bico, cheque se o corte chegou a cerca de 1,5 mm da ponta da costura sem cortar a linha.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Ponto curto de 1,8 a 2,0 mm ao contornar a ponta da fenda.',
            mao: 'Alinhavo à mão antes de pespontar em tecidos fluidos.',
            livro: 'Confira revel / fenda em checagem.md.',
          },
        },
      ],
    },
    {
      id: 'laterais',
      titulo: 'Fechar laterais definitivo',
      parteDestacada: 'laterais',
      estagio: 'estagio_3_acabamento_definitivo',
      etapas: [
        {
          id: 'laterais-1',
          estagio: 'estagio_3_acabamento_definitivo',
          titulo: nivelId === 'iniciante'
            ? `Após G7: fechar sob o braço e laterais definitivo (${fmt(modelo.margemLateralCm ?? 1.2)} cm)`
            : 'Após G7: Costura Francesa sob o braço e laterais (0,5 cm + 1,0 cm)',
          contexto: 'Como não há costura nos ombros, basta dobrar pelos ombros e fechar cada lateral em L contínuo após aprovar a prova.',
          ladoTecido: nivelId === 'iniciante' ? 'Direito com direito' : '1ª passada avesso c/ avesso (0,5 cm) · 2ª direito c/ direito (1,0 cm)',
          margem: `${fmt(modelo.margemLateralCm ?? 1.2)} cm`,
          midia: nivelId === 'iniciante' ? 'diagrama' : 'sequencia',
          diagramaId: nivelId === 'iniciante' ? 'laterais-1' : 'francesa-1',
          pecasFoco: ['corpo'],
          quadrosSequencia: nivelId === 'iniciante' ? undefined : [
            { titulo: '1. Avesso c/ Avesso', nota: 'Feche o contorno lateral + curva sob o braço a 0,5 cm pelo direito.' },
            { titulo: '2. Aparar 3 mm', nota: 'Apare só após G7; dê micro-piques suaves na curva sob a axila antes de virar.' },
            { titulo: '3. Fechar a 1,0 cm', nota: 'Vire direito c/ direito, vinque no ferro e feche a 1,0 cm pelo avesso.' },
          ],
          passos: [
            'Dobre o corpo inteiro pelos ombros alinhando os piques sob o braço e na linha da cintura.',
            nivelId === 'iniciante'
              ? `Passe a costura definitiva da manga até a barra (${fmt(modelo.margemLateralCm ?? 1.2)} cm), só agora apare o excesso da reserva e acabe com Tecla 6 (Zigue-Zague 3 Pontinhos).`
              : 'Execute Costura Francesa limpa após aparar reserva para 1,5 cm (0,5 cm direito -> aparar 3 mm -> virar -> 1,0 cm avesso).',
          ],
          confira: 'A transição curva da axila está macia sem pregas ao abrir os braços.',
          seDerErrado: 'Não puxe a curva da axila enquanto costura; mantenha os piques casados com alfinetes.',
          video: videoPorTecnica(nivelId === 'iniciante' ? 'pernas_simples' : 'costura_francesa_1', nivelId),
          detalhesTecnicos: {
            maquina: `Margem técnica de ${fmt(modelo.margemLateralCm ?? 1.2)} cm · HD6805C Tecla 1 + Tecla 6.`,
            mao: '',
            livro: 'Consulte o resumo de encaixes em checagem.md.',
          },
        },
      ],
    },
    {
      id: 'gola',
      titulo: 'Gola alta e acabamento',
      parteDestacada: 'gola',
      estagio: 'estagio_3_acabamento_definitivo',
      etapas: [
        {
          id: 'gola-1',
          estagio: 'estagio_3_acabamento_definitivo',
          titulo: `Pregar a gola dobrada (${fmt(m.golaAcabadaMm / 10)} cm de altura)`,
          contexto: `Decote medindo ${fmt(m.decoteCosturaMm / 10)} cm distribui os 4 quadrantes; tira inclui +4 cm de reserva de ponta para medir no decote provado.`,
          ladoTecido: 'Gola dobrada ao meio pelo avesso, pregada a 1 cm',
          margem: '1,0 cm no decote e na gola',
          midia: 'diagrama',
          pecasFoco: ['gola', 'corpo'],
          passos: [
            'Dobre a tira da gola ao meio no comprimento, meça no decote provado marcando as pontas CF, feche as pontas nessa marca e só então apare a sobra.',
            'Alinhe os 4 piques ao centro costas, ombros e início da fenda; costure a 1 cm, tombando a margem para dentro e alinhavando a dobra interna à mão antes do pesponto.',
          ],
          confira: 'A passagem da cabeça ocorre com conforto e a dobra interna está 100% presa.',
          seDerErrado: 'Teste sempre com alinhavo à mão antes do pesponto final na gola.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Ponto 2,2 mm contornando o decote sem esticar o viés natural da curva.',
            mao: 'Alinhavo à mão (5 mm) prendendo a borda interna antes do pesponto; ponto invisível se desejar.',
            livro: 'Confira gola / decote em checagem.md.',
          },
        },
      ],
    },
  ];

  return {
    id,
    schemaVersion: '2.0.0',
    tipoPeca: 'vestido',
    pecaNome: 'Vestido Midi Inteiriço de Gola Alta (Parte Superior / Prova)',
    statusMolde: modelo.statusMolde ?? (demo ? 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR' : 'PROTÓTIPO PARA PROVA FÍSICA'),
    demo,
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    experiencia: modelo.experienciaPerfil?.id ?? 'iniciante',
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    guiaAlinhavo: QUANDO_ALINHAVAR,
    notaTransparenciaVideos: NOTA_TRANSPARENCIA_VIDEOS,
    politicasReserva: modelo.politicasReserva ?? null,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao ?? null,
    planoValidacaoProgressiva: modelo.planoValidacaoProgressiva ?? null,
    qualidade: modelo.qualidade ?? null,
    bordas: conferir(modelo),
    segundos: 4,
    fps: 12,
    temBlender: false,
    arquivos,
    pecas: pecasSite,
    medidas: m,
    entradas: modelo.valores,
    aulas,
    clo: null,
  };
}

export function construirProgramaSiteKimono({ id, modelo, arquivosRelativos = null, briefingVisual = null }) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const arquivos = arquivosRelativos ?? [
    { label: 'Briefing Visual c/ Imagens (MD)', href: '../briefing-visual.md' },
    { label: 'Molde A4 (PDF)', href: '../01-molde-kimono-a4.pdf' },
    { label: 'Guia Ilustrado (PDF)', href: '../02-guia-ilustrado-kimono.pdf' },
    { label: 'Desenho Técnico (SVG)', href: '../03-desenho-tecnico-kimono.svg' },
    { label: 'Onde Medir (SVG)', href: '../05-onde-medir-kimono.svg' },
    { label: 'Plano de Corte (SVG)', href: '../06-plano-de-corte-kimono.svg' },
    { label: 'Benchmark Formas Reais (SVG)', href: '../07-benchmark-kimono.svg' },
    { label: 'Briefing & Kit de Prova (MD)', href: '../kit-de-prova.md' },
  ];
  const resumoMargens = `Corte c/ reserva: Lat/Manga ${fmt(m.margemLateralCorteCm)} cm (${fmt(m.margemEstruturalCm)} + ${fmt(m.reservaLateralCm)}) · Ombro ${fmt(m.margemOmbroCorteCm)} cm · Cava ${fmt(m.margemCavaCm)} cm · Barra ${fmt(m.margemBarraCorteCm)} cm · Faixa +${fmt(m.reservaFaixaCm)} cm`;

  return {
    id,
    schemaVersion: '2.0.0',
    tipoPeca: 'kimono',
    pecaNome: 'Kimono-Cardigã Drop-Shoulder c/ Faixa Frontal Contínua',
    statusMolde: modelo.statusMolde,
    demo: Boolean(e.demo),
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    experiencia: modelo.experienciaPerfil?.id ?? 'iniciante',
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    guiaAlinhavo: QUANDO_ALINHAVAR,
    notaTransparenciaVideos: NOTA_TRANSPARENCIA_VIDEOS,
    briefingVisual,
    benchmarkSvg: '../07-benchmark-kimono.svg',
    politicasReserva: modelo.politicasReserva ?? null,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao ?? null,
    planoValidacaoProgressiva: modelo.planoValidacaoProgressiva ?? null,
    qualidade: modelo.qualidade ?? null,
    segundos: SEGUNDOS_POR_PASSO_KIMONO,
    fps: QUADROS_POR_SEGUNDO_KIMONO,
    temBlender: false,
    arquivos,
    pecas: modelo.pecas,
    medidas: m,
    entradas: e,
    aulas: roteiroKimono(modelo),
    clo: null,
  };
}

export async function escreverSitePeca(pastaSite, programa) {
  await mkdir(pastaSite, { recursive: true });
  const htmlTemplate = await readFile(templateUrl, 'utf8');
  const dadosSerializados = JSON.stringify(programa).replace(/</g, '\\u003c');
  const htmlFinal = htmlTemplate.replace('__COSTUREIRA_PROGRAMA__', () => dadosSerializados);
  const indexPath = path.join(pastaSite, 'index.html');
  await writeFile(indexPath, htmlFinal, 'utf8');
  return indexPath;
}
