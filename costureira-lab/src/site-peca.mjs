import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { videoPorTecnica } from './catalogo-videos.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE } from './maquina.mjs';
import { obterPerfilNivel } from './niveis.mjs';
import { QUADROS_POR_SEGUNDO as QUADROS_BLUSINHA, roteiroBlusinha3d, SEGUNDOS_POR_PASSO as SEGUNDOS_BLUSINHA } from './roteiro-blusinha-3d.mjs';
import { QUADROS_POR_SEGUNDO_SHORT, roteiroShort, SEGUNDOS_POR_PASSO_SHORT } from './roteiro-short-3d.mjs';

const templateUrl = new URL('../assets/tutorial/index.html', import.meta.url);
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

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
    { label: 'Briefing & Kit de Prova (MD)', href: '../kit-de-prova.md' },
  ];

  const resumoMargens = `Margens: Lat/Ent ${fmt(m.margemLateralCm)} cm · Gancho ${fmt(m.margemGanchoCm)} cm · Cós ${fmt(m.margemCinturaCm)} cm · Barra ${fmt(m.barraCm)} cm`;

  return {
    id,
    tipoPeca: 'short',
    pecaNome: 'Shorts de Tecido Plano com Cós de Elástico',
    statusMolde: modelo.statusMolde,
    demo: Boolean(e.demo),
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    briefingPreditivo: modelo.briefingPreditivo ?? null,
    auditoria: modelo.auditoria ?? null,
    separacaoMedidas: modelo.separacaoMedidas ?? null,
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
    aulas: roteiroShort(modelo),
    clo: pacoteClo
      ? {
          costurasClo: pacoteClo.costurasClo,
          avatarConferencia: pacoteClo.avatarConferencia,
          mapaCosturasSvgTexto: pacoteClo.mapaCosturasSvgTexto,
          arquivos: [
            ['avatar-corpo-mm.obj', 'Avatar 3D paramétrico em mm (Load as Avatar)'],
            ['molde-short-clo-simulacao.dxf', 'RECOMENDADO: Molde líquido 1:1 sem margens para simulação fiel'],
            ['molde-short-aama.dxf', 'Molde completo AAMA 1:1 com margens do nível'],
            ['mapa-costuras-clo.svg', 'Mapa visual colorido das costuras'],
            ['costuras-clo.json', 'Lista exata dos 8 pares e parâmetro Elastic'],
            ['simular_no_clo6.py', 'Script Python p/ re-simular .zpac'],
            ['TUTORIAL-CLO6.md', 'Manual completo de CLO 6'],
          ],
          passosClo: [
            'Menu File → Import → OBJ → selecione avatar-corpo-mm.obj (Load as Avatar, Scale: mm).',
            'Menu File → Import → DXF (AAMA) → selecione molde-short-clo-simulacao.dxf (Import Type: Add, Scale: mm).',
            'Na janela 3D, use Q (Select/Move) e o Gizmo para subir todas as peças até o quadril: FRENTE_DIR/ESQ na frente, COSTAS_DIR/ESQ atrás (giradas 180° pelo anel verde) e TIRA_COS na cintura.',
            'Na janela 2D, aperte N (Segment Sewing) para costurar os pares 1 a 7 pelas cores do mapa e M (Free Sewing) para o cós (par 8).',
            `Aperte Z (Edit Pattern), clique na borda superior da TIRA_COS, ative Elastic no Property Editor (Ratio = ${pacoteClo.costurasClo?.elasticoClo?.elasticRatioPct ?? 80}%, Strength = 10).`,
            `Aperte Space (Simulate) para vestir no avatar e salve como short_${id}.zpac.`,
          ],
        }
      : null,
  };
}

export function construirProgramaSiteBlusinha({ id, modelo, pacoteClo, temBlender = false, blenderPrefix = '../', arquivosRelativos = null }) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const nivelId = perfil.id;
  const arquivos = arquivosRelativos ?? [
    { label: 'Molde A4 + Guia (PDF)', href: '../molde-a4.pdf' },
    { label: 'Registro Técnico (JSON)', href: '../registro.json' },
  ];

  const resumoMargens = `Margens: Estruturais (ombro/laterais/manga) ${fmt(m.margemEstruturalCm)} cm · Cava/cabeça ${fmt(m.margemCavaCm)} cm · Decote/barra ${fmt(m.margemCm)} cm · Túnel ${fmt(m.margemTunelCm)} cm`;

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
  const aulas = roteiroBase.map(cap => ({
    id: cap.id,
    titulo: cap.titulo,
    parteDestacada: cap.id,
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
        titulo: et.titulo,
        contexto: cap.resumo || et.titulo,
        ladoTecido: cap.id === 'revel' || cap.id === 'manga' ? 'Direito com direito' : 'Pelo avesso / mesa plana',
        margem: margemCap(cap.id),
        midia,
        pecasFoco: focoPorCap[cap.id] ?? ['F', 'C', 'M'],
        quadrosSequencia,
        passos: [et.acao],
        confira: et.confira,
        seDerErrado: 'Use ponto solto de alinhavo para testar encaixe de ombro, cava e decote antes da costura definitiva.',
        video,
        detalhesTecnicos: {
          maquina: nivelId === 'avancado'
            ? 'HD6805C Menu 1 · Tecla 1 (Sapatilha T, 2,2 mm) com Costura Francesa nas retas (1,5 cm) e margem reforçada nas cavas (1,5 cm); Tecla 0 (Sapatilha D) nas casas de botão.'
            : nivelId === 'intermediario'
              ? 'HD6805C Menu 1 · Tecla 1 (Sapatilha T, 2,2–2,5 mm) com Costura Francesa (0,5 + 1,0 cm) nos ombros/laterais e Tecla 0 (Sapatilha D) nas casas de botão.'
              : 'HD6805C Menu 1 · Tecla 1 (Sapatilha T, comp. 2,2–2,5 mm, tensão 4) a 1 cm + Tecla 6 (Zigue-Zague 3 Pontinhos, larg. 4,0–4,5 mm / comp. 1,0 mm) nas bordas + Tecla 0 (Sapatilha D) nas casas de botão.',
          mao: '',
          livro: `Páginas ${(cap.paginas || []).join(', ')} do PDF molde-a4.pdf.`,
        },
      };
    }),
  }));

  return {
    id,
    tipoPeca: 'blusinha',
    pecaNome: 'Blusinha de Tecido Plano com Decote Redondo e Botões',
    statusMolde: 'MOLDE CONFERIDO DIGITALMENTE — PROVA FÍSICA PENDENTE',
    demo: false,
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    segundos: SEGUNDOS_BLUSINHA,
    fps: QUADROS_BLUSINHA,
    temBlender,
    blenderPrefix,
    arquivos,
    pecas: modelo.pecas,
    medidas: m,
    entradas: e,
    aulas,
    clo: pacoteClo
      ? {
          costurasClo: pacoteClo.costurasClo,
          avatarConferencia: pacoteClo.avatarConferencia,
          mapaCosturasSvgTexto: pacoteClo.mapaCosturasSvgTexto,
          arquivos: [
            ['avatar-corpo-mm.obj', 'Avatar 3D paramétrico em mm (Load as Avatar)'],
            ['molde-blusinha-clo-simulacao.dxf', 'RECOMENDADO: Molde líquido 1:1 (COSTAS_INTEIRA desdobrada, sem margens)'],
            ['molde-blusinha-aama.dxf', 'Molde completo AAMA 1:1 com revéis e margens'],
            ['mapa-costuras-clo.svg', 'Mapa visual colorido das 9 costuras'],
            ['costuras-clo.json', 'Pares de costura e elástico dos punhos'],
            ['simular_no_clo6.py', 'Script Python p/ re-simular .zpac'],
            ['TUTORIAL-CLO6.md', 'Manual completo de CLO 6'],
          ],
          passosClo: [
            'Menu File → Import → OBJ → selecione avatar-corpo-mm.obj, marque "Load as Avatar" e escala em mm (Millimeter).',
            'Menu File → Import → DXF (AAMA) → selecione molde-blusinha-clo-simulacao.dxf (COSTAS_INTEIRA já desdobrada, sem margens), Import Type: Add e escala em mm.',
            'Posicione FRENTE_DIR / FRENTE_ESQ na frente, COSTAS_INTEIRA nas costas e MANGA_DIR / MANGA_ESQ ao redor dos braços.',
            'Conecte os pares 1–6 e 9 com N (Segment Sewing) e as cavas (7–8) com M (Free Sewing).',
            `Selecione as bocas inferiores das mangas (Z), ative Elastic com Ratio = ${pacoteClo.costurasClo?.elasticoClo?.elasticRatioPct ?? 70}% e Strength = 8.`,
            `Aperte a Barra de Espaço para simular! Salve como blusinha_${id}.zpac para rodar simular_no_clo6.py.`,
          ],
        }
      : null,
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
      etapas: [
        {
          id: 'corte-vestido-1',
          titulo: 'Cortar corpo inteiriço, gola e revel',
          contexto: 'O corpo do vestido tem dobra central nos ombros (sem costura superior).',
          ladoTecido: 'Direito p/ baixo na dobra central ou mesa aberta',
          margem: resumoMargens,
          midia: 'diagrama',
          pecasFoco: ['corpo', 'gola', 'revel'],
          passos: [
            'Confira o quadrado de 5 × 5 cm na página 1 antes de imprimir as folhas do molde.',
            'Corte 1 corpo na dobra central (ou inteiro simétrico se já aberto), 1 tira de gola e 1 revel da fenda.',
          ],
          confira: 'As linhas da dobra da frente, das costas e dos ombros permanecem sem margem extra.',
          seDerErrado: 'Não recorte a fenda vertical do decote antes de alinhavar e posicionar o revel.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Marque os piques de ombro, cava e altura da cintura com giz antes de tirar o papel.',
            mao: '',
            livro: 'Veja a miniatura e paginação completa em molde-a4.pdf.',
          },
        },
      ],
    },
    {
      id: 'fenda-revel',
      titulo: 'Fenda frontal e revel',
      parteDestacada: 'revel',
      etapas: [
        {
          id: 'fenda-revel-1',
          titulo: 'Aplicar o revel sobre a marcação da fenda',
          contexto: `Fenda frontal com ${fmt(m.fendaMm / 10)} cm a partir da borda crua.`,
          ladoTecido: 'Direito do revel contra direito da frente',
          margem: 'Contorno de pesponto em U a 2 mm da abertura',
          midia: 'diagrama',
          pecasFoco: ['revel', 'corpo'],
          passos: [
            'Alinhe o centro do revel ao risco central da fenda pelo lado direito da frente.',
            'Costure o contorno fino em V/U estreito descendo até a ponta e só então corte entre as costuras.',
          ],
          confira: 'Ao virar para o avesso e passar, o recorte fica limpo e sem franzir na ponta inferior.',
          seDerErrado: 'Se repuxar no bico, cheque se o corte chegou a cerca de 1,5 mm da ponta da costura sem cortar a linha.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Ponto curto de 1,8 a 2,0 mm ao contornar a ponta da fenda.',
            mao: '',
            livro: 'Confira revel / fenda em checagem.md.',
          },
        },
      ],
    },
    {
      id: 'laterais',
      titulo: 'Fechar laterais e sob o braço',
      parteDestacada: 'laterais',
      etapas: [
        {
          id: 'laterais-1',
          titulo: nivelId === 'iniciante'
            ? `Unir sob o braço e laterais a ${fmt(modelo.margemLateralCm ?? 1.2)} cm`
            : 'Costura Francesa sob o braço e laterais (0,5 cm + 1,0 cm)',
          contexto: 'Como não há costura nos ombros, basta dobrar pelos ombros e fechar cada lateral em L contínuo.',
          ladoTecido: nivelId === 'iniciante' ? 'Direito com direito' : '1ª passada avesso c/ avesso (0,5 cm) · 2ª direito c/ direito (1,0 cm)',
          margem: `${fmt(modelo.margemLateralCm ?? 1.2)} cm`,
          midia: nivelId === 'iniciante' ? 'diagrama' : 'sequencia',
          diagramaId: nivelId === 'iniciante' ? 'laterais-1' : 'francesa-1',
          pecasFoco: ['corpo'],
          quadrosSequencia: nivelId === 'iniciante' ? undefined : [
            { titulo: '1. Avesso c/ Avesso', nota: 'Feche o contorno lateral + curva sob o braço a 0,5 cm pelo direito.' },
            { titulo: '2. Aparar 3 mm', nota: 'Dê micro-piques suaves na curva sob a axila só depois de aparar e antes de virar.' },
            { titulo: '3. Fechar a 1,0 cm', nota: 'Vire direito c/ direito, vinque no ferro e feche a 1,0 cm pelo avesso.' },
          ],
          passos: [
            'Dobre o corpo inteiro pelos ombros alinhando os piques sob o braço e na linha da cintura.',
            nivelId === 'iniciante'
              ? `Costure da boca da manga até a barra de prova a ${fmt(modelo.margemLateralCm ?? 1.2)} cm e faça zigue-zague/chuleado.`
              : 'Execute Costura Francesa limpa (0,5 cm direito -> aparar 3 mm -> virar -> 1,0 cm avesso = 1,5 cm totais).',
          ],
          confira: 'A transição curva da axila está macia sem pregas ao abrir os braços.',
          seDerErrado: 'Não puxe a curva da axila enquanto costura; mantenha os piques casados com alfinetes.',
          video: videoPorTecnica(nivelId === 'iniciante' ? 'pernas_simples' : 'costura_francesa_1', nivelId),
          detalhesTecnicos: {
            maquina: `Margem exata de ${fmt(modelo.margemLateralCm ?? 1.2)} cm.`,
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
      etapas: [
        {
          id: 'gola-1',
          titulo: `Pregar a gola dobrada (${fmt(m.golaAcabadaMm / 10)} cm de altura)`,
          contexto: `Decote medindo ${fmt(m.decoteCosturaMm / 10)} cm distribui os 4 quadrantes dos piques da gola.`,
          ladoTecido: 'Gola dobrada ao meio pelo avesso, pregada a 1 cm',
          margem: '1,0 cm no decote e na gola',
          midia: 'diagrama',
          pecasFoco: ['gola', 'corpo'],
          passos: [
            'Dobre a tira da gola ao meio no comprimento e alinhe os 4 piques ao centro costas, ombros e início da fenda.',
            'Costure ao redor do decote a 1 cm, tombando a margem para dentro do corpo e pespontando se desejar.',
          ],
          confira: 'A passagem da cabeça ocorre com conforto antes de travar os acabamentos finais.',
          seDerErrado: 'Teste a passagem pela cabeça com alinhavo antes da costura definitiva.',
          video: null,
          detalhesTecnicos: {
            maquina: 'Ponto 2,2 mm contornando o decote sem esticar o viés natural da curva.',
            mao: 'Ponto invisível na parte interna da gola.',
            livro: 'Confira gola / decote em checagem.md.',
          },
        },
      ],
    },
  ];

  return {
    id,
    tipoPeca: 'vestido',
    pecaNome: 'Vestido Midi Inteiriço de Gola Alta (Parte Superior / Prova)',
    statusMolde: demo ? 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR' : 'PRONTA PARA PROVA FÍSICA',
    demo,
    nivel: perfil.id,
    nivelRotulo: perfil.rotuloCompleto,
    resumoMargens,
    perfilTecido: modelo.perfilTecido ?? null,
    maquinaAtelie: MAQUINA_ATELIE,
    macetesAlfinete: MACETES_ALFINETE_E_CONDUCAO,
    segundos: 4,
    fps: 12,
    temBlender: false,
    arquivos,
    pecas: pecasSite,
    medidas: m,
    entradas: modelo.valores,
    aulas,
    clo: pacoteClo
      ? {
          costurasClo: pacoteClo.costurasClo,
          avatarConferencia: pacoteClo.avatarConferencia,
          mapaCosturasSvgTexto: pacoteClo.mapaCosturasSvgTexto,
          arquivos: [
            ['avatar-corpo-mm.obj', 'Avatar 3D paramétrico em mm (Load as Avatar)'],
            ['molde-vestido-clo-simulacao.dxf', 'RECOMENDADO: CORPO_INTEIRICO aberto simétrico sem margens'],
            ['molde-vestido-aama.dxf', 'Molde completo AAMA 1:1 com margens e revel'],
            ['mapa-costuras-clo.svg', 'Mapa visual das 6 costuras'],
            ['costuras-clo.json', 'Pares de costura no CLO 6'],
            ['simular_no_clo6.py', 'Script Python p/ re-simular .zpac'],
            ['TUTORIAL-CLO6.md', 'Manual completo de CLO 6'],
          ],
          passosClo: [
            'Menu File → Import → OBJ → avatar-corpo-mm.obj (Load as Avatar, mm).',
            'Menu File → Import → DXF (AAMA) → molde-vestido-clo-simulacao.dxf (Add, mm).',
            'Em Edit Pattern (Z), clique com botão direito na curva interna do decote de CORPO_INTEIRICO → Convert to Hole.',
            'Posicione CORPO_INTEIRICO horizontalmente acima dos ombros do avatar e costure laterais/sob braço e gola conforme o mapa.',
            `Aplique o preset sugerido (${pacoteClo.costurasClo?.presetTecidoClo ?? 'Cotton_Challis_Balanced'}) e aperte Barra de Espaço para simular.`,
          ],
        }
      : null,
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
