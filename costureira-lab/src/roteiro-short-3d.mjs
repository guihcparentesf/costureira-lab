import { videoPorTecnica } from './catalogo-videos.mjs';
import { obterPerfilNivel } from './niveis.mjs';

const cm = valor => Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export const SEGUNDOS_POR_PASSO_SHORT = 4;
export const QUADROS_POR_SEGUNDO_SHORT = 12;

export function roteiroShort(modelo) {
  const { medidas: m, entradas: e } = modelo;
  const perfil = obterPerfilNivel(e.nivel ?? m.nivel);
  const nivel = perfil.id;
  const iniciante = nivel === 'iniciante';
  const intermediario = nivel === 'intermediario';
  const avancado = nivel === 'avancado';
  const usaFrancesa = perfil.usaFrancesa;
  const vh = m.viesHongKongGancho;

  const cosIntegrado = m.construcaoCos === 'cos_integrado';
  const cosEmbutido = m.construcaoCos === 'cos_embutido_vala';
  const mLatStr = `${cm(m.margemLateralCm)} cm`;
  const mTecLatStr = `${cm(m.margemTecnicaLateralCm ?? m.margemLateralCm)} cm`;
  const mGanchoStr = `${cm(m.margemGanchoCm)} cm`;
  const mCinturaStr = `${cm(m.margemCinturaCm)} cm`;
  const mBarraStr = `${cm(m.barraCm)} cm`;
  const altCosDobrado = cm(Math.round((m.larguraTiraCosCm / 2) * 10) / 10);
  const elProvaCm = cm(modelo.separacaoMedidas.corteCm.elasticoSeparado.pontoDePartidaProvaCm);
  const elLargCm = cm(e.larguraElasticoCm);
  const reservaCosCm = cm(m.reservaComprimentoTiraCosCm ?? 0);
  const difGanchoCm = cm(Math.round(Math.abs(m.ganchoCostasComCosCm - m.ganchoFrenteComCosCm) * 10) / 10);

  const passoObj = cfg => ({
    id: cfg.id,
    macroId: cfg.macroId ?? cfg.id,
    titulo: cfg.titulo,
    midia: cfg.midia, // 'diagrama' | 'sequencia' | 'animacao'
    diagramaId: cfg.diagramaId ?? cfg.macroId ?? cfg.id,
    quadrosSequencia: cfg.quadrosSequencia ?? null,
    contexto: cfg.contexto,
    contextoEtapa: cfg.contexto,
    ladoTecido: cfg.ladoTecido,
    ladoVisivel: cfg.ladoTecido,
    margem: cfg.margem,
    passos: cfg.passos,
    acao: cfg.passos.map((p, i) => `${i + 1}. ${p}`).join('\n'),
    confira: cfg.confira,
    seDerErrado: cfg.seDerErrado,
    erroComum: cfg.seDerErrado,
    detalhesTecnicos: {
      maquina: cfg.maquina,
      mao: cfg.mao,
      livro: cfg.livro,
    },
    maquina: cfg.maquina,
    mao: cfg.mao,
    dicaLivro: cfg.livro,
    pagina: cfg.pagina,
    video: cfg.video ?? null,
    subpassos: cfg.subpassos ?? [
      { label: '1. Posição inicial', t: 0.0, nota: cfg.passos[0] ?? '' },
      { label: '2. Movimento principal', t: 0.5, nota: cfg.passos[1] ?? cfg.passos[0] ?? '' },
      { label: '3. Resultado na mesa', t: 1.0, nota: cfg.confira },
    ],
  });

  return [
    {
      id: 'corte',
      titulo: '1. Corte e Marcações',
      parteDestacada: 'corte',
      paginas: [2],
      destaque: 0,
      etapas: [
        passoObj({
          id: 'corte-pecas',
          macroId: 'corte-pecas',
          titulo: avancado && vh
            ? 'Reconheça as 5 peças + 2 tiras de Viés Hong Kong'
            : 'Diferencie Frente, Costas e Cós na mesa',
          midia: 'diagrama',
          pagina: 2,
          contexto: `Vamos conhecer as peças cortadas no tecido (${e.tecido}): 2 Frentes, 2 Costas (com o gancho ${difGanchoCm} cm mais alto atrás para acomodar ao sentar) e 1 tira do cós.`,
          ladoTecido: 'Lado bonito (direito) virado para cima na mesa',
          margem: avancado
            ? `${mLatStr} laterais e entrepernas · ${mGanchoStr} gancho · ${mCinturaStr} cintura · ${mBarraStr} barra`
            : intermediario
              ? `${mLatStr} laterais e entrepernas (Francesa) · ${mGanchoStr} gancho e cintura · ${mBarraStr} barra`
              : `${mLatStr} em todas as costuras · ${mBarraStr} na barra`,
          passos: [
            `Separe 2 Frentes espelhadas: têm a curva do gancho mais baixa (${cm(m.ganchoFrenteComCosCm)} cm com o cós).`,
            `Separe 2 Costas espelhadas: têm o topo traseiro e a curva do gancho mais altos (${cm(m.ganchoCostasComCosCm)} cm com o cós).`,
            avancado && vh
              ? `Confira ${cosIntegrado ? 'o cós integrado no topo' : `a tira do cós (${cm(m.comprimentoTiraCosCm)} × ${cm(m.larguraTiraCosCm)} cm, c/ +${reservaCosCm} cm reserva)`} e as ${vh.quantidadeTiras} tiras de viés a 45° (${cm(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm).`
              : (cosIntegrado
                  ? 'Sem tira separada: a extensão do Cós Integrado já faz parte do topo de Frente e Costas.'
                  : `Confira a tira retangular do cós (${cm(m.comprimentoTiraCosCm)} × ${cm(m.larguraTiraCosCm)} cm — já inclui +${reservaCosCm} cm de reserva para medir no short montado!).`),
          ],
          confira: avancado && vh
            ? `Você identificou 2 Frentes, 2 Costas, 1 tira do cós e ${vh.quantidadeTiras} tiras de viés a 45°.`
            : 'Você identificou as 2 Frentes (mais baixas), as 2 Costas (mais altas) e a tira do cós.',
          seDerErrado: 'Se confundir Frente com Costas depois de tirar o papel, cole um pedacinho de fita crepe escrito COSTAS pelo avesso das duas peças mais altas.',
          maquina: iniciante
            ? 'Antes de costurar, você já pode passar zigue-zague leve nas bordas se o tecido estiver desfiando muito.'
            : usaFrancesa
              ? 'Não passe zigue-zague nem overloque nas laterais e entrepernas: elas terão Costura Francesa com as bordas totalmente presas por dentro.'
              : 'Mantenha o ponto reto entre 2,2 e 2,5 mm.',
          mao: '',
          livro: 'Claire Shaeffer (2nd Ed., p. 58 / PDF p. 59) & Winifred Aldrich (6th Ed., PDF pp. 170–174): pré-lave o tecido antes do corte; as Costas são sempre mais altas que a Frente.',
          video: null,
        }),
        passoObj({
          id: 'corte-espelho',
          macroId: 'corte-espelho',
          titulo: 'Espelhe as peças como folha de livro e alinhe o fio',
          midia: 'animacao',
          pagina: 2,
          contexto: 'Para vestir uma perna esquerda e uma perna direita, cada par precisa sair em espelho — virando o molde de cabeça para baixo ou dobrando o tecido direito com direito.',
          ladoTecido: 'Tecido aberto em 1 camada (ou dobrado direito com direito), paralelo à ourela',
          margem: 'Corte exatamente na linha contínua externa (marca da tesoura)',
          passos: [
            'Meça as duas pontas da seta do fio até a ourela (borda de fábrica): as duas distâncias precisam ser iguais para a perna não torcer.',
            'Corte a 1ª peça com as letras do molde para cima; depois vire o molde ao contrário (como folha de livro) para cortar a 2ª peça em espelho.',
            avancado
              ? 'Dobre um canto do tecido em diagonal exata de 45° para riscar e cortar as duas tiras de viés fino (2,5 cm).'
              : 'Se dobrar o tecido direito com direito na largura, as duas peças do par já saem espelhadas num corte só.',
          ],
          confira: 'Com as duas peças de Frente sobre a mesa (lado bonito para cima), os ganchos apontam um para o outro em lados opostos.',
          seDerErrado: 'Se cortar duas pernas para o mesmo lado sem querer, uma delas pode ser virada apenas se o tecido for liso idêntico dos dois lados; em tecido estampado, é preciso recortar só a peça repetida.',
          maquina: 'Apoie a lâmina inferior da tesoura sobre a mesa ao cortar para o tecido não escorregar.',
          mao: '',
          livro: 'Claire Shaeffer (2nd Ed., pp. 76 e 141 / PDF pp. 77 e 142): alinhar a seta do fio paralela à ourela evita que o tecido torça ao vestir.',
          video: null,
          subpassos: [
            { label: '1. Alinhar fio à ourela', t: 0.0, nota: 'As duas pontas da seta têm a mesma distância até a borda.' },
            { label: '2. Virar como folha de livro', t: 0.5, nota: 'Gira o molde 180° pelo lado comprido para gerar o par oposto.' },
            { label: '3. Par espelhado pronto', t: 1.0, nota: 'Uma perna esquerda e uma perna direita com o fio reto.' },
          ],
        }),
        passoObj({
          id: 'corte-piques',
          macroId: 'corte-piques',
          titulo: usaFrancesa ? 'Marque piques curtos (máx. 3 mm) visíveis nos dois lados' : 'Transfira os piques e a linha da barra para o avesso',
          midia: 'diagrama',
          pagina: 2,
          contexto: 'Os piques são "placas de sinalização" na borda da peça: 1 pique marca a lateral (lado de fora da coxa) e 2 piques marcam a entreperna (meio das coxas).',
          ladoTecido: usaFrancesa ? 'Bordas marcadas com giz ou alinhavo visível dos dois lados' : 'Lado interno (avesso) virado para cima com marcas em giz',
          margem: usaFrancesa ? 'Picote de tesoura no máximo até 3 mm (a 1ª costura passa a 5 mm!)' : 'Picotes curtos de até 3 a 5 mm ou risquinho de giz',
          passos: [
            'Marque 1 risquinho na borda comprida externa = LATERAL.',
            'Marque 2 risquinhos juntos na borda curta interna = ENTREPERNA.',
            `Trace uma linha paralela a ${mBarraStr} da base das pernas = DOBRA DA BARRA.`,
          ],
          confira: 'Você identifica na hora qual borda é lateral (1 pique) e qual é entreperna (2 piques) sem olhar o papel.',
          seDerErrado: usaFrancesa
            ? 'Se der um picote fundo demais, costure a 1ª passada um fiozinho além do fundo do corte (6 mm em vez de 5 mm) para o furo não aparecer pelo direito.'
            : 'Se apagar o giz durante o manuseio, reforce com um pontinho frouxo de linha colorida na borda.',
          maquina: usaFrancesa
            ? 'Evite picotar fundo com tesoura: na Costura Francesa a 1ª costura fica a apenas 5 mm da borda.'
            : 'Na viscose, marque os piques com giz removível na margem (evita cortes que desfiam) e use alfinetes finos só dentro de 1 cm.',
          mao: '',
          livro: 'Claire Shaeffer (2nd Ed., p. 280 / PDF p. 281): em tecidos planos delicados, prefira giz ou alinhavo marcador em vez de picotes profundos.',
          video: null,
        }),
      ],
    },
    {
      id: 'pernas',
      titulo: usaFrancesa ? '2. Costura Francesa nas Pernas' : '2. Fechar as 2 Pernas',
      parteDestacada: 'pernas',
      paginas: [3],
      destaque: 1,
      etapas: [
        usaFrancesa
          ? passoObj({
              id: 'francesa-1',
              macroId: 'francesa-1',
              titulo: 'Costura Francesa (Parte 1): Avesso c/ Avesso a 0,5 cm + aparar para 3 mm',
              midia: 'sequencia',
              pagina: 3,
              contexto: 'Na Costura Francesa, primeiro costuramos pelo lado bonito para depois esconder todas as bordas cruas dentro de um túnel limpo.',
              ladoTecido: 'AVESSO encostado em AVESSO (estampas/direito para fora)',
              margem: '0,5 cm (5 mm) na 1ª costura -> aparar sobrando apenas 3 mm',
              quadrosSequencia: [
                { titulo: '1. Avesso c/ Avesso', nota: 'Junte avesso com avesso (lado bonito para fora), casando 1 pique na lateral e 2 na entreperna.' },
                { titulo: '2. Costure a 0,5 cm', nota: 'Passe costura reta pelo lado direito a exatos 5 mm da borda na lateral e na entreperna (deixe o gancho aberto!).' },
                { titulo: '3. Apare para 3 mm', nota: 'Com a tesoura, apare a borda costurada deixando 3 mm certinhos para nenhum fio escapar depois.' },
              ],
              passos: [
                'PRIMEIRO: junte Direito c/ Direito, costure laterais e entrepernas em ponto longo de prova (3,8 mm) na linha nominal riscada a giz, una o gancho em U em ponto longo e PROVE NO CORPO antes de aparar reservas!',
                'APÓS APROVAR A PROVA: desmanche o ponto longo das pernas, apare a reserva para exatos 1,5 cm e encoste AVESSO com AVESSO alinhando 1 pique lateral e 2 piques entreperna.',
                'Costure pelo lado bonito a 0,5 cm (5 mm) e apare a margem dessa costura deixando exatos 3 mm bem limpos.',
              ],
              confira: 'As laterais e entrepernas das duas pernas estão costuradas pelo direito a 0,5 cm e aparadas para 3 mm; topo e curva do gancho seguem abertos.',
              seDerErrado: 'Se esquecer de aparar para 3 mm, aparecerão fiapos saindo pelo lado direito após virar. Se acontecer em um trecho, desmanche só aquele pedaço da 2ª costura e apare.',
              maquina: 'Ponto reto de 2,2 mm com retrocesso nas pontas, segurando o tecido firme sem esticar.',
              mao: '',
              livro: "Reader's Digest (Complete Guide to Sewing, pp. 88–90 / PDF pp. 92–94): costure avesso com avesso a 5 mm e apare para 3 mm antes de virar.",
              video: videoPorTecnica('costura_francesa_1', nivel),
            })
          : passoObj({
              id: 'padrao-empilhar',
              macroId: 'padrao-empilhar',
              titulo: 'Juntar Frente e Costas com o lado bonito para dentro',
              midia: 'diagrama',
              pagina: 3,
              contexto: 'Vamos montar os dois pares na mesa antes de costurar: uma Perna Esquerda (Frente + Costas) e uma Perna Direita (Frente + Costas).',
              ladoTecido: 'DIREITO com DIREITO (as estampas se tocam por dentro; o avesso fica para fora)',
              margem: `Bordas alinhadas para costura de ${mLatStr}`,
              passos: [
                'Coloque as Costas na mesa com o lado bonito (estampado) virado para cima.',
                'Coloque a Frente por cima com o lado bonito virado para baixo, encostando estampa com estampa.',
                'Trave primeiro as pontas e alinhe exatamente pique com pique (1 pique lateral, 2 piques entreperna), espetando alfinetes atravessados com a cabeça para fora.',
              ],
              confira: 'Só o avesso aparece por fora e a ponta das Costas sobe mais alta no topo do gancho — isso é normal e necessário.',
              seDerErrado: 'Se tentar igualar o topo alto das Costas com o da Frente, as pernas ficam tortas embaixo. Alinhe sempre pela lateral (1 pique), pela barra e pela entreperna (2 piques).',
              maquina: 'Tire cada alfinete 1 cm antes da agulha (nunca costure por cima!). Deixe 15–20 cm de linha para trás ao iniciar e cole fita crepe a 1,0 cm na chapa da HD6805C como guia.',
              mao: '',
              livro: "Reader's Digest (p. 85 / PDF p. 89): unir direito com direito mantém todas as costuras voltadas para o lado interno.",
              video: null,
            }),
        usaFrancesa
          ? passoObj({
              id: 'francesa-2',
              macroId: 'francesa-2',
              titulo: 'Costura Francesa (Parte 2): Virar Direito c/ Direito, vincar e fechar a 1,0 cm',
              midia: 'sequencia',
              pagina: 3,
              contexto: 'Agora viramos cada perna do avesso e fechamos a 1,0 cm: 0,5 cm + 1,0 cm somam exatamente a margem de 1,5 cm prevista no molde.',
              ladoTecido: 'DIREITO com DIREITO (costurando pelo lado AVESSO)',
              margem: '1,0 cm pelo avesso (total consumido: 0,5 + 1,0 = 1,5 cm)',
              quadrosSequencia: [
                { titulo: '1. Virar para o avesso', nota: 'Vire cada perna deixando direito com direito; a margem de 3 mm fica para dentro.' },
                { titulo: '2. Vinca bem no ferro', nota: 'Passe a ferro puxando a dobra bem na quina da 1ª costura para não formar prega funda.' },
                { titulo: '3. Costure a 1,0 cm', nota: 'Costure pelo avesso a 1,0 cm da dobra: toda a borda crua fica presa lá dentro.' },
              ],
              passos: [
                'Vire cada perna deixando DIREITO com DIREITO (avesso para fora).',
                'Passe com o ferro abrindo bem a dobra exatamente na linha da 1ª costura.',
                'Costure pelo avesso a exatos 1,0 cm da dobra na lateral e na entreperna, mantendo a curva do gancho ABERTA.',
              ],
              confira: 'Pelo direito a costura é um risco limpo sem fiapos; pelo avesso você vê um túnel liso sem nenhuma borda crua.',
              seDerErrado: 'Se o tecido fez uma dobrinha para dentro na hora de passar o ferro, abra a costura com vapor antes da 2ª passada; nunca costure sobre prega funda.',
              maquina: 'Use o guia de 1,0 cm da chapa da máquina; ponto reto de 2,2 mm com retrocesso no início e no fim.',
              mao: '',
              livro: 'Claire Shaeffer (2nd Ed., p. 399) & Reader\'s Digest (p. 90 / PDF p. 94): vincar a quina antes da 2ª passada garante que a costura francesa fique plana.',
              video: videoPorTecnica('costura_francesa_2', nivel),
            })
          : passoObj({
              id: 'padrao-costura-perna',
              macroId: 'padrao-costura-perna',
              titulo: 'Costurar Lateral (1 pique) e Entreperna (2 piques) a 1 cm',
              midia: 'diagrama',
              pagina: 3,
              contexto: 'Costurando a lateral e a entreperna de cada par, as peças planas viram dois tubos separados (um para cada coxa).',
              ladoTecido: 'DIREITO com DIREITO (costurando pelo AVESSO)',
              margem: `${mLatStr} da borda crua · deixe a curva do gancho e a cintura abertas`,
              passos: [
                `Na PROVA REVERSÍVEL: costure a lateral (1 pique) e entreperna (2 piques) na linha nominal a giz (${mLatStr} da borda c/ reserva) usando ponto longo de 3,8 mm, SEM aparar e SEM zigue-zague ainda.`,
                `APÓS PROVAR NO CORPO (em pé e sentada): passe a costura definitiva (2,2–2,4 mm), apare o excesso da reserva deixando ${mTecLatStr} uniformes e faça zigue-zague (Tecla 6) nas bordas.`,
                'Abra as margens ou tombe no ferro pelo avesso.',
              ],
              confira: 'As duas pernas viraram tubos separados com lateral e entreperna fechadas e curva do gancho aberta em cima.',
              seDerErrado: 'Se fechar sem querer a curva em U do gancho agora, desmanche só essa curva antes de avançar — ela precisa ficar aberta para unir as duas pernas na próxima etapa.',
              maquina: 'Na HD6805C: Menu 1 · Tecla 1 (Sapatilha T, comp. 2,2–2,5 mm, tensão 4, segure Reverse nas pontas) + acabamento na borda com Menu 1 · Tecla 6 (Zigue-Zague 3 Pontinhos, larg. 4,0–4,5 mm / comp. 1,0 mm — mantém a viscose plana) ou Tecla 5 (3,5 × 2,0 mm).',
              mao: '',
              livro: 'Palmer & Alto (2nd Ed., Cap. 7, p. 40 / PDF p. 42): costure segurando o tecido suavemente firme sem puxar.',
              video: videoPorTecnica('pernas_simples', nivel),
            }),
        passoObj({
          id: 'tubos-perna',
          macroId: 'tubos-perna',
          titulo: 'Deixe 1 tubo no avesso e vire SÓ O OUTRO para o lado direito',
          midia: 'diagrama',
          pagina: 3,
          contexto: 'Cada perna já é um tubo. Agora preparamos a posição certa para encaixar uma dentro da outra na próxima etapa.',
          ladoTecido: 'Tubo 1 fica no AVESSO  |  Tubo 2 vira para o DIREITO (lado bonito para fora)',
          margem: usaFrancesa ? 'Tombe as Costuras Francesas da entreperna para lados opostos' : 'Tombe ou abra as margens na boca do gancho',
          passos: [
            'Deixe a PERNA 1 no AVESSO do jeito que saiu da máquina.',
            'Enfie a mão por dentro da PERNA 2 e vire-a inteira para o lado DIREITO (estampa para fora).',
            'Na boca do gancho, dobre a costura da entreperna de uma perna para a esquerda e a da outra para a direita (lados opostos para não criar caroço depois).',
          ],
          confira: 'Na mesa você tem 1 tubo pelo avesso e 1 tubo pelo direito, ambos com a curva do gancho aberta no topo.',
          seDerErrado: 'Se virou as duas pernas para o lado bonito sem querer, basta desvirar uma delas de volta para o avesso.',
          maquina: 'Nenhuma costura neste passo — é apenas preparação para encaixar as pernas.',
          mao: '',
          livro: 'Palmer & Alto (2nd Ed., p. 38 / PDF p. 40): vire apenas uma perna para o direito antes de encaixar dentro da outra.',
          video: null,
        }),
      ],
    },
    {
      id: 'gancho',
      titulo: avancado ? '3. Gancho em U + Viés Hong Kong' : '3. Unir o Gancho em U',
      parteDestacada: 'gancho',
      paginas: [4],
      destaque: 2,
      etapas: [
        passoObj({
          id: 'gancho-tubos',
          macroId: 'gancho-tubos',
          titulo: 'Vista a Perna 2 (no direito) DENTRO da Perna 1 (no avesso)',
          midia: 'animacao',
          pagina: 4,
          contexto: 'Essa é a manobra mágica da costura de calças e shorts: enfiar a perna virada no direito dentro da perna no avesso faz os dois ganchos se encostarem direito com direito!',
          ladoTecido: 'Por fora vê-se o AVESSO da Perna 1; por dentro as estampas se tocam',
          margem: `Curva em U alinhada (margem de ${mGanchoStr})`,
          passos: [
            'Segure a Perna 1 (que está no AVESSO) com a abertura da cintura voltada para cima.',
            'Enfie a Perna 2 (que está no DIREITO) inteira por dentro da Perna 1 — barra entra primeiro até os fundos do gancho se encontrarem.',
            'Alinhe Frente com Frente (gancho menor) e Costas com Costas (gancho maior).',
          ],
          confira: 'Olhando dentro da abertura superior, você vê a estampa da Perna 2 encostada na estampa da Perna 1 ao longo de todo o U.',
          seDerErrado: 'Se alinhar Frente com Costas por engano, um lado sobra muito alto. Sempre junte a borda mais baixa com a mais baixa (Frente) e a mais alta com a mais alta (Costas).',
          maquina: 'Alinhe com calma na mesa antes de ir para a máquina, sem torcer as pernas lá dentro.',
          mao: '',
          livro: 'Palmer & Alto (2nd Ed., p. 38 / PDF p. 40) & Sarah Veblen (PDF p. 786): encaixar uma perna dentro da outra permite costurar todo o U contínuo sem entortar o fio.',
          video: videoPorTecnica('gancho_tubos', nivel),
          subpassos: [
            { label: '1. Tubos prontos na mesa', t: 0.0, nota: 'Perna 1 no avesso, Perna 2 no direito.' },
            { label: '2. Perna 2 entra na Perna 1', t: 0.5, nota: 'A barra da Perna 2 desliza por dentro até igualar o gancho em U.' },
            { label: '3. Ganchos alinhados', t: 1.0, nota: 'Frente com Frente, Costas com Costas, pronto para alfinetar.' },
          ],
        }),
        passoObj({
          id: 'gancho-cruz',
          macroId: 'gancho-cruz',
          titulo: `Trave a cruz do meio e costure o gancho em U a ${mGanchoStr} + reforço`,
          midia: 'diagrama',
          pagina: 4,
          contexto: 'Costuramos apenas a linha curva em U (da frente até as costas, passando pelo meio das pernas) e reforçamos o fundo onde há tensão ao sentar.',
          ladoTecido: 'Foco na curva em U pelo avesso externo',
          margem: `${mGanchoStr} de margem + 2ª costura de reforço a 2 mm no fundo (sem piques!)`,
          passos: [
            'Coloque o 1º alfinete exatamente no encontro das duas entrepernas (com as margens tombadas para lados opostos para não formar calombo).',
            `Alinhe Frente com Frente e Costas com Costas e costure o U na linha nominal primeiro com ponto longo (3,8 mm) para PROVAR NO CORPO (sentada e em pé)!`,
            `Somente APÓS aprovar a prova física: passe a costura definitiva (2,0 mm) a ${mGanchoStr} + 2ª costura de reforço a 2 mm no fundo da curva (sem piques!).`,
          ],
          confira: 'Passando a mão dentro do círculo da cintura, ela continua aberta e livre; apenas a curva em U uniu as duas pernas.',
          seDerErrado: 'Se costurar as 4 camadas juntas sem querer, a cintura fecha. Pare, desmanche o trecho preso errado e costure pegando só as 2 folhas da curva em U.',
          maquina: 'Na HD6805C: Menu 1 · Tecla 1 com ponto curto de 2,0 mm (+ 2ª costura paralela a 2 mm) ou Tecla 3 (Ponto Reto Triplo); ative o Botão 11 (Agulha Embaixo) na curva, reduza a velocidade e use o botão de trava da Sapatilha T ao passar pela cruz.',
          mao: '',
          livro: "Reader's Digest (p. 96 / PDF p. 100) & Palmer & Alto (p. 40 / PDF p. 42): nunca dê piques no fundo da curva do gancho; o reforço duplo garante resistência.",
          video: videoPorTecnica('gancho_cruz', nivel),
        }),
        avancado && vh
          ? passoObj({
              id: 'gancho-hongkong',
              macroId: 'gancho-hongkong',
              titulo: 'Acabamento Viés Hong Kong (2,5 cm a 45°) no gancho e desvire',
              midia: 'sequencia',
              pagina: 4,
              contexto: 'Na curva apertada do gancho, a Costura Francesa engrossaria; no Nível 3 usamos Viés Hong Kong em cada aba aberta de 1,5 cm para o avesso ficar macio e impecável.',
              ladoTecido: 'Cada aba de 1,5 cm do gancho aberta e encapada separadamente',
              margem: 'Viés pregado a 6 mm -> costura final na vala -> aparar sobra atrás',
              quadrosSequencia: [
                { titulo: '1. Abrir abas de 1,5 cm', nota: 'Separe e passe no ferro as duas margens do gancho em lados opostos.' },
                { titulo: '2. Pregar viés a 6 mm', nota: 'Coloque a tira a 45° direito com direito sobre a borda da aba e costure a 6 mm.' },
                { titulo: '3. Abraçar & costurar na vala', nota: 'Vire o viés envolvendo a borda crua, costure na vala pelo direito e apare a sobra rente atrás.' },
              ],
              passos: [
                'Abra as duas margens de 1,5 cm do gancho no ferro e costure uma tira de viés a 45° (direito com direito) a 6 mm da borda de cada aba.',
                'Vire o viés abraçando a borda crua para trás (sem dobrar a ponta traseira para não fazer volume) e costure pelo lado bonito bem na vala da 1ª costura.',
                'Apare a sobra da tira por trás bem rente à costura e puxe a perna interna para fora para desvirar o shorts.',
              ],
              confira: 'As duas abas do gancho estão encapadas e macias pelo avesso, e a cruz das entrepernas alinha perfeitamente pelo direito.',
              seDerErrado: 'Se o viés prender uma dobra do corpo do shorts por baixo, solte apenas aqueles pontos e afaste o corpo segurando só a abinha de 1,5 cm.',
              maquina: 'Deixe a borda traseira do viés sem dobra dupla: cortada a 45°, ela não desfia e mantém a curva fina.',
              mao: '',
              livro: 'Claire B. Shaeffer (2nd Ed., Cap. 24, pp. 399–400 / PDF pp. 400–401 — Hong Kong Binding).',
              video: videoPorTecnica('vies_hong_kong', nivel),
            })
          : passoObj({
              id: 'gancho-reforco-desvirar',
              macroId: 'gancho-reforco-desvirar',
              titulo: 'Acabar a margem do gancho e desvirar o shorts',
              midia: 'animacao',
              pagina: 4,
              contexto: 'Com a curva em U costurada e reforçada, agora puxamos a perna interna de volta para fora e o shorts inteiro aparece formado!',
              ladoTecido: 'Shorts desvirado com o lado bonito (direito) para fora',
              margem: `${mGanchoStr} acabado com zigue-zague (sem piques)`,
              passos: [
                'Passe zigue-zague (HD6805C Tecla 6 ou Tecla 5) juntando as duas bordas da curva do gancho e passe o ferro tombando a margem para um dos lados.',
                'Enfie a mão pela abertura da cintura e puxe a perna interna para fora até as duas pernas ficarem lado a lado.',
                'Olhe pelo lado direito o encontro em cruz (+) no centro das pernas.',
              ],
              confira: 'As duas pernas formam um shorts completo e as costuras entrepernas formam uma cruz alinhada sem degrau.',
              seDerErrado: 'Se a cruz entrepernas ficou com degrau maior que 3 mm, vale desmanchar só os 5 cm do fundo da curva e realinhar — isso deixa o caimento perfeito.',
              maquina: 'Na HD6805C: Menu 1 · Tecla 6 (Zigue-Zague 3 Pontinhos, larg. 4,0–4,5 mm / comp. 1,0 mm — ideal na viscose) ou Tecla 5 (3,5 × 2,0 mm) juntando as duas bordas do gancho.',
              mao: '',
              livro: 'Palmer & Alto (p. 40 / PDF p. 42): confira sempre o encontro das entrepernas pelo lado direito antes de pregar o cós.',
              video: null,
              subpassos: [
                { label: '1. Tubos unidos pelo U', t: 0.0, nota: 'As duas pernas já estão ligadas pela costura do gancho.' },
                { label: '2. Puxar perna para fora', t: 0.5, nota: 'Puxando pela cintura, a perna interna sai para o lado certo.' },
                { label: '3. Shorts formado!', t: 1.0, nota: 'Duas pernas lado a lado com a cruz central alinhada.' },
              ],
            }),
      ],
    },
    {
      id: 'canal-elastico',
      titulo: avancado ? `4. Cós Embutido & Elástico (${elLargCm} cm)` : `4. Canal do Cós & Elástico (${elLargCm} cm)`,
      parteDestacada: 'cos',
      paginas: [5, 6],
      destaque: 1,
      etapas: [
        passoObj({
          id: 'cos-preparo',
          macroId: 'cos-preparo',
          titulo: cosIntegrado
            ? 'Preparar e vincar a dobra do Cós Integrado no próprio topo'
            : (cosEmbutido
                ? `Medir a tira no short montado (+${reservaCosCm} cm reserva), fechar anel e vincar 1 cm`
                : `Medir a tira no short montado (+${reservaCosCm} cm reserva), fechar anel e dobrar ao meio`),
          midia: 'diagrama',
          pagina: 5,
          contexto: cosIntegrado
            ? 'Como o Cós Integrado faz parte do topo das peças, não há tira separada nem risco de erro na emenda.'
            : `NÃO feche o anel no chute! A tira (${cm(m.comprimentoTiraCosCm)} × ${cm(m.larguraTiraCosCm)} cm) tem +${reservaCosCm} cm extras para você medir no short já provado antes de fechar.`,
          ladoTecido: cosIntegrado
            ? 'Topo estendido dobrado para o avesso formando o túnel'
            : (cosEmbutido
                ? 'Anel medido no short, fechado com etiqueta nas costas e 1 borda vincada 1 cm'
                : `Anel medido no short e dobrado ao meio (${altCosDobrado} cm) com estampa para fora`),
          margem: cosIntegrado ? 'Canal dobrado para o avesso (1,2 cm dobra interna)' : `${mCinturaStr} após marcar o encontro exato no short`,
          passos: cosIntegrado
            ? [
                'Acabe a borda superior crua do topo com Tecla 6 (ou dobre 1,2 cm para o avesso e vinque no ferro).',
                `Dobre o canal (${cm(m.cosUtilCm)} cm) para o avesso na linha marcada em toda a volta.`,
                'Prenda nos 4 quadrantes (frente, costas e laterais) deixando a costura de baixo livre para pespontar com vão de 8 cm.',
              ]
            : (cosEmbutido
                ? [
                    'Contorne a cintura do short já aprovado com a tira (sem fechar ainda!), encontre as pontas no centro das costas, risque o encontro e feche o anel nessa marca a 1 cm (só então apare o excesso da reserva!).',
                    'Prenda uma fitinha na emenda das costas e abra a costurinha no ferro.',
                    'Em apenas UMA das bordas longas do anel, dobre exatamente 1,0 cm para o avesso e vinque bem com o ferro.',
                  ]
                : [
                    'NÃO feche no chute! Contorne o topo do short já provado com a tira, alfinete os 4 quadrantes, marque a giz o encontro exato no centro das costas, feche o anel a 1 cm NESSA marca e SÓ ENTÃO apare a sobra!',
                    'Prenda uma fitinha na emenda das costas e abra a margem no ferro.',
                    `Dobre o anel ao meio no sentido do comprimento com o avesso para dentro (${altCosDobrado} cm de altura) e vinque bem no ferro.`,
                  ]),
          confira: avancado
            ? 'Você tem um anel com etiqueta nas costas e UMA borda longa vincada 1 cm para o avesso.'
            : `Você tem um anel duplo bem vincado de ${altCosDobrado} cm de altura com a estampa para fora.`,
          seDerErrado: avancado
            ? 'Se dobrar as duas bordas longas no ferro, desfaça uma delas: a borda que vai ser pregada no shorts fica aberta.'
            : 'Se dobrar com a estampa para dentro sem querer, vire o anel para o lado certo antes de passar o ferro.',
          maquina: 'Ponto reto normal de 2,5 mm com retrocesso no começo e no fim das pontas curtas.',
          mao: '',
          livro: 'Pati Palmer & Marta Alto (2nd Ed., Cap. 17, p. 113 / PDF p. 115): colocar uma etiqueta na emenda traseira ajuda a nunca vestir o shorts ao contrário.',
          video: null,
        }),
        avancado
          ? passoObj({
              id: 'cos-embutido',
              macroId: 'cos-embutido',
              titulo: 'Cós Embutido: pregar por fora e fechar na vala deixando 8 cm abertos',
              midia: 'sequencia',
              pagina: 5,
              contexto: 'No Nível 3, pregamos primeiro uma folha do cós e depois dobramos a outra borda vincada cobrindo a costura por dentro — assim não aparece nenhuma borda crua nem dentro nem fora.',
              ladoTecido: '1ª costura em 2 folhas (direito do cós c/ direito do short) -> fecha na vala pelo direito',
              margem: `${mCinturaStr} na cintura · dobra interna cobre +2 a 3 mm além da 1ª costura`,
              quadrosSequencia: [
                { titulo: '1. Pregar 1 folha a 1 cm', nota: 'Costure a borda NÃO dobrada do cós direito com direito no topo do shorts por toda a volta.' },
                { titulo: '2. Subir e cobrir +2 mm', nota: 'Suba o cós e traga a borda vincada de 1 cm pelo avesso cobrindo 2 mm além da 1ª costura.' },
                { titulo: '3. Pespontar na vala (vão 8 cm)', nota: 'Costure pelo direito bem no sulco entre cós e corpo, deixando 8 cm abertos nas costas.' },
              ],
              passos: [
                'Alinhe a borda NÃO dobrada do cós (direito com direito) ao topo do shorts dividindo em 4 partes iguais (frente, costas e laterais) e costure toda a volta a 1,0 cm.',
                'Suba o cós, jogue as margens para dentro dele e dobre a borda vincada de 1 cm pelo avesso cobrindo 2 a 3 mm além da 1ª costura; alinhave para segurar.',
                'Costure pelo lado direito exatamente dentro do sulco ("na vala") entre o cós e o shorts — parando 4 cm antes e recomeçando 4 cm após a emenda das costas (vão de 8 cm para o elástico).',
              ],
              confira: 'Por fora e por dentro não há nenhuma borda crua aparente, e resta uma abertura limpa de 8 cm nas costas.',
              seDerErrado: 'Se algum pedacinho por dentro escapar da costura na vala, passe um pontinho invisível à mão nesse trecho ou repasse só ali.',
              maquina: 'Alinhavar antes garante que a dobra interna não escorregue fora da agulha.',
              mao: 'Para acabamento invisível à mão, feche toda a borda dobrada interna com ponto invisível (slipstitch).',
              livro: "Reader's Digest (p. 188 / PDF pp. 192–193) & Claire Shaeffer: cobrir a linha da 1ª costura em 2 mm antes de costurar na vala prende com segurança.",
              video: null,
            })
          : passoObj({
              id: 'cos-3camadas',
              macroId: 'cos-3camadas',
              titulo: 'Encaixar o cós nos 4 pontos da cintura deixando 8 cm abertos',
              midia: 'diagrama',
              pagina: 5,
              contexto: 'Dividindo a cintura e o cós em 4 partes iguais, o cós encaixa sem sobrar nem faltar em nenhum lado — e deixamos 8 cm abertos nas costas para passar o elástico.',
              ladoTecido: 'Shorts do lado direito; anel dobrado envolve o topo por fora com a dobra para baixo',
              margem: `${mCinturaStr} prendendo as 3 camadas (2 do cós + 1 do shorts)`,
              passos: [
                'Deixe o shorts pelo lado bonito e marque com 4 alfinetes as divisões iguais da cintura (centro frente, centro costas, lateral esquerda e lateral direita) e também no anel do cós.',
                'Vista o anel do cós por fora da cintura com a dobra vincada apontando para baixo (para a barra) e as bordas abertas alinhadas ao topo do shorts; junte os 4 pontos.',
                `Costure a ${mCinturaStr} ao redor da cintura pegando as 3 camadas, mas PARE 4 cm antes do centro das costas e RECOMECE 4 cm depois — deixando 8 cm abertos com retrocesso firme. Depois faça zigue-zague (Tecla 6 ou Tecla 5) na borda interna (fora do vão de 8 cm).`,
              ],
              confira: 'Ao puxar o cós para cima, ele forma um túnel fechado em toda a cintura, com uma abertura limpa de 8 cm nas costas.',
              seDerErrado: 'Se costurar o vão de 8 cm fechado sem querer, basta desmanchar 8 cm dessa costura nas costas com o abridor de casas.',
              maquina: 'Na HD6805C: retire a caixa de acessórios para usar o Braço Livre; use Menu 1 · Tecla 1 (comp. 2,5 mm, segure Reverse 3–4 pontos nas pontas do vão de 8 cm) + Tecla 6 ou Tecla 5 na borda interna fora do vão.',
              mao: '',
              livro: "Reader's Digest (pp. 188–191 / PDF pp. 192–195): deixar o vão traseiro facilita passar e provar o elástico antes de fechar.",
              video: videoPorTecnica('cos_dobrado', nivel),
            }),
        passoObj({
          id: 'cos-elastico',
          macroId: 'cos-elastico',
          titulo: `Passar elástico de ${elLargCm} cm, provar no corpo e travar`,
          midia: 'diagrama',
          pagina: 6,
          contexto: `O elástico dentro do túnel franze a abertura de ${cm(m.aberturaAntesDoElasticoCm)} cm até abraçar a sua cintura (${cm(e.cinturaCm)} cm) com conforto.`,
          ladoTecido: `Elástico de ${elLargCm} cm correndo dentro do canal de ${cm(m.cosUtilCm)} cm`,
          margem: '2,5 cm de sobreposição plana nas pontas do elástico',
          passos: [
            `Não corte o elástico no tamanho final ainda: comece com cerca de ${elProvaCm} cm (+ 2,5 cm para sobrepor). Prenda um alfinete de segurança numa ponta e outro alfinete prendendo a outra ponta FORA do vão de 8 cm para não escapar lá dentro.`,
            `Conduza o elástico pelo túnel sem deixar torcer. Sobreponha 2,5 cm e prenda com o alfinete; vista o shorts e teste se passa folgado pelo quadril (${cm(e.quadrilCm)} cm) e se fica confortável ao sentar.`,
            'Corte a sobra, costure as pontas sobrepostas num quadrado com um X no meio, recolha para dentro, feche os 8 cm do vão e dê 4 costurinhas verticais bem em cima das costuras (frente, costas e laterais) para o elástico nunca enrolar.',
          ],
          confira: 'O shorts sobe pelo quadril sem estalar linha, o franzido fica bem repartido e o elástico não dobra dentro do canal.',
          seDerErrado: 'Se o elástico torceu dentro do túnel antes de costurar as pontas, desfie-o devagar ou desmanche o vão de 8 cm e desenrole com os dedos antes de fechar.',
          maquina: 'Na HD6805C: para fechar o elástico, use Menu 1 · Tecla 1 curta (1,8 mm) ou Tecla 5 denso desenhando quadrado com X. Feche o vão de 8 cm com Tecla 1 e faça as 4 travas esticando o cós plano.',
          mao: '',
          livro: 'Pati Palmer & Marta Alto (2nd Ed., Cap. 17, pp. 113–116 / PDF pp. 115–118): provar o elástico no corpo e costurar sobre as costuras impede que ele enrole.',
          video: videoPorTecnica('elastico_canal', nivel),
        }),
      ],
    },
    {
      id: 'barra-prova',
      titulo: '5. Barra & Prova Final',
      parteDestacada: 'barra',
      paginas: [7],
      destaque: 1,
      etapas: [
        passoObj({
          id: 'barra-prova',
          macroId: 'barra-prova',
          titulo: `Dobrar ${mBarraStr} para provar o comprimento no espelho`,
          midia: 'diagrama',
          pagina: 7,
          contexto: `Antes da costura definitiva da barra (a boca inferior de cada perna), dobramos os ${mBarraStr} provisoriamente para conferir a altura no corpo.`,
          ladoTecido: `Dobra provisória de ${mBarraStr} para o lado AVESSO`,
          margem: `${mBarraStr} dobrados para dentro`,
          passos: [
            `Vire a boca de cada perna exatos ${mBarraStr} para o avesso na linha marcada lá no início.`,
            'Passe a ferro suavemente (sem puxar) e prenda com alinhavo frouxo largo à mão ou alfinetes.',
            `Vista o shorts e veja no espelho se a lateral pronta (${cm(m.lateralProntaCm)} cm) e a largura na coxa estão como você deseja.`,
          ],
          confira: `Lateral pronta mede ${cm(m.lateralProntaCm)} cm e entreperna ${cm(m.entrepernaCm)} cm antes da costura final.`,
          seDerErrado: 'Se quiser mais curto ou mais comprido, basta soltar o alinhavo da prova antes de fazer a costura definitiva.',
          maquina: 'Se alinhavar à máquina para prova, use o maior ponto (4 ou 5 mm) sem retrocesso para puxar e soltar fácil.',
          mao: 'Alinhavo largo (pontos de 1 cm) com linha de cor diferente para enxergar fácil.',
          livro: "Reader's Digest (pp. 254–256 / PDF pp. 258–260): sempre confira o comprimento dobrado no corpo antes de fechar a barra.",
          video: null,
        }),
        passoObj({
          id: 'barra-dupla',
          macroId: 'barra-dupla',
          titulo: 'Barra limpa de dobra dupla (0,5 + 1,5 cm) escondendo a borda',
          midia: 'sequencia',
          pagina: 7,
          contexto: 'A barra dupla (0,5 cm + 1,5 cm = 2,0 cm) esconde completamente a borda cortada dentro da dobra, evitando desfiar nas lavagens.',
          ladoTecido: 'Avesso para cima com 1ª dobra (0,5 cm) presa dentro da 2ª dobra (1,5 cm)',
          margem: '0,5 cm + 1,5 cm = 2,0 cm totais',
          quadrosSequencia: [
            { titulo: '1. Costura guia (opcional)', nota: 'Em tecidos finos, passar uma costura reta a 0,5 cm da borda ajuda a dobrar retinho sem ondular.' },
            { titulo: '2. 1ª dobra (0,5 cm)', nota: 'Dobre 0,5 cm para o avesso e vinque com o ferro.' },
            { titulo: '3. 2ª dobra (1,5 cm) + costura', nota: 'Dobre mais 1,5 cm escondendo tudo dentro e costure a 1,3 cm começando pela entreperna.' },
          ],
          passos: [
            iniciante
              ? 'Dobre a primeira viradinha de 0,5 cm para o avesso ao redor da boca da perna e passe com o ferro (ou, se preferir, passe zigue-zague na borda e dobre 2 cm uma única vez).'
              : 'Passe uma costura guia a 0,5 cm da borda para estabilizar o tecido, dobre esses 0,5 cm para o avesso e passe o ferro.',
            'Dobre mais 1,5 cm para o avesso (completando os 2,0 cm) e prenda com alfinetes — a borda cortada some por dentro.',
            'Começando pela costura da entreperna (para o arremate ficar escondido entre as pernas), costure a volta toda a cerca de 1,3 cm da base.',
          ],
          confira: 'Nenhuma borda crua fica visível e a boca da perna fica lisinha sem ondulações.',
          seDerErrado: 'Se a barra formar ondinhas, não puxe o tecido atrás do calcador; deixe os dentinhos da máquina conduzirem e passe a ferro com vapor depois.',
          maquina: 'Na HD6805C: retire a caixa de acessórios para usar o Braço Livre; use Menu 1 · Tecla 1 (Sapatilha T, comp. 2,5 mm) com Reverse discreto sobre a entreperna.',
          mao: '',
          livro: 'Claire B. Shaeffer (2nd Ed., Cap. 25, pp. 414–415 / PDF pp. 415–416): a costura guia a 0,5 cm evita que tecidos fluidos estiquem na dobra.',
          video: videoPorTecnica('barra_dupla', nivel),
        }),
        passoObj({
          id: 'prova-final',
          macroId: 'prova-final',
          titulo: 'Checklist dos 4 testes finais no corpo',
          midia: 'diagrama',
          pagina: 7,
          contexto: 'Antes de declarar o molde aprovado, teste os 4 movimentos reais vestindo a peça: passar pelo quadril, respirar, sentar e conferir o comprimento.',
          ladoTecido: 'Peça pronta pelo direito e avesso conferido',
          margem: iniciante ? 'Costuras limpas e reforçadas' : 'Avesso limpo conforme o nível escolhido',
          passos: [
            `Teste 1 — Passar pelo quadril (${cm(e.quadrilCm)} cm): o cós de ${cm(m.aberturaAntesDoElasticoCm)} cm sobe sem forçar nem estalar as costuras?`,
            `Teste 2 — Elástico de ${elLargCm} cm: fica plano, confortável ao respirar fundo e sem enrolar?`,
            'Teste 3 — Sentar e agachar: ao sentar numa cadeira plana, o gancho acompanha com folga sem repuxar?',
            `Teste 4 — Espelho e acabamento: lateral (${cm(m.lateralProntaCm)} cm), abertura da perna (${cm(m.bocaPernaCm)} cm) e avesso ficaram como você esperava?`,
          ],
          confira: 'Se todos os 4 testes passarem confortavelmente, seu molde está aprovado! Se algo repuxar ou precisar alongar/encurtar, relate aqui para gerarmos uma revisão localizada.',
          seDerErrado: 'Nunca tente compensar repuxo ao sentar apenas baixando a barra: relate o sintoma exato no chat para ajustarmos só a parte certa preservando o resto.',
          maquina: 'Finalize passando a peça inteira a ferro morno pelo avesso.',
          mao: '',
          livro: 'Sarah Veblen (2012, Fitting Pants, pp. 196–211 / PDF pp. 757–835): a prova dinâmica (sentar, andar, dobrar) valida o caimento real.',
          video: null,
        }),
      ],
    },
  ];
}

export const roteiroShort3d = roteiroShort;
