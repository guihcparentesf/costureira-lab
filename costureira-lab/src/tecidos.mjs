/**
 * Perfis têxteis canônicos para tecidos planos usados no Costureira Lab.
 * Fornece recomendações práticas de agulha, ponto, pré-encolhimento, corte e ferro,
 * sem alterar o cálculo geométrico do molde (o corte sempre respeita as margens do nível).
 */

export const PERFIS_TECIDO = Object.freeze({
  viscose: {
    id: 'viscose',
    nome: 'Viscose / Challis / Liocel',
    categoria: 'plano_fluido',
    pesoTipicoGm2: '110 a 150 g/m²',
    larguraTipicaCm: 140,
    agulha: 'Microtex 70/10 ou Universal 70/10 (ponta fina para não puxar fios)',
    pontoMaquinaMm: '2,2 a 2,4 mm',
    linha: 'Poliéster comum nº 120',
    preEncolhimento: 'Obrigatório antes de cortar: a viscose costuma encolher de 5% a 8% na primeira lavagem.',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'ALTA',
    encolhimentoComprimentoPct: [5, 8],
    encolhimentoLarguraPct: [2, 4],
    razaoFranzimentoIdealMax: 1.45,
    instrucaoPreLavagem: 'Mergulhe em água fria com um pingo de sabão neutro por 15 min sem torcer, escorra na toalha, seque à sombra na horizontal/varal reto e passe do avesso em calor médio antes de riscar o molde.',
    dicaCorte: 'Evite esticar no corte e na cava/gancho. Se estiver escorregadia, corte sobre papel de seda ou alfinete apenas dentro da margem.',
    dicaFerro: 'Temperatura média (lã/seda), sempre pelo avesso ou com pano protetor úmido para evitar brilho.',
    parametroClo: 'Viscose_Challis (caimento macio e fluido; densidade leve)',
    cuidadoPrincipal: 'Não esticar curvas (gancho, decote e cava) ao costurar nem ao passar; faça pesponto de segurança (staystitch) antes.',
  },
  linho: {
    id: 'linho',
    nome: 'Linho / Misto de Linho',
    categoria: 'plano_estruturado_leve',
    pesoTipicoGm2: '140 a 210 g/m²',
    larguraTipicaCm: 140,
    agulha: 'Universal 80/12 (ou 90/14 se for linho mais encorpado)',
    pontoMaquinaMm: '2,5 a 2,8 mm',
    linha: 'Poliéster comum nº 120',
    preEncolhimento: 'Molhar/lavar e passar antes de cortar; linho puro encolhe de 4% a 7% no comprimento.',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'ALTA',
    encolhimentoComprimentoPct: [4, 7],
    encolhimentoLarguraPct: [2, 3],
    razaoFranzimentoIdealMax: 1.30,
    instrucaoPreLavagem: 'Lave em ciclo delicado (ou deixe de molho 20 min em água fria/morna), seque à sombra e passe ainda levemente úmido em calor alto com vapor para destravar as fibras antes do corte.',
    dicaCorte: 'Alinhe o fio (urdume) com precisão usando esquadro até a ourela. Desfia rápido: evite manipular demais antes do chuleio/overloque/francesa.',
    dicaFerro: 'Temperatura alta (linho/algodão) com vapor abundante ainda levemente úmido para vincar costuras bem abertas.',
    parametroClo: 'Linen_Light_Medium (corpo seco, vinco mais definido e menor fluidez que viscose)',
    cuidadoPrincipal: 'Desfia com facilidade nas margens cortadas; em Nível 1 dê preferência a zigue-zague/overloque ou costura francesa onde aplicável.',
  },
  tricoline: {
    id: 'tricoline',
    nome: 'Tricoline / Popeline de Algodão',
    categoria: 'plano_estavel',
    pesoTipicoGm2: '115 a 145 g/m²',
    larguraTipicaCm: 150,
    agulha: 'Universal 75/11 ou 80/12',
    pontoMaquinaMm: '2,4 a 2,5 mm',
    linha: 'Poliéster comum nº 120',
    preEncolhimento: 'Recomendado lavar ou passar com bastante vapor antes de cortar (encolhimento típico de 2% a 4%).',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'MEDIA',
    encolhimentoComprimentoPct: [2, 4],
    encolhimentoLarguraPct: [1, 2],
    razaoFranzimentoIdealMax: 1.30,
    instrucaoPreLavagem: 'Lave rapidamente no modo suave ou deixe de molho em água fria, seque bem esticado e passe com ferro quente e vapor para garantir estabilidade total.',
    dicaCorte: 'Tecido mais estável para quem está começando: aceita giz de alfaiate, carretilha e alfinetes comuns sem escorregar.',
    dicaFerro: 'Temperatura alta (algodão) com vapor; vinca fácil e mantém as dobras da barra e do cós no lugar.',
    parametroClo: 'Cotton_Poplin (estrutura nítida, volume levemente armado nas pregas/franzidos)',
    cuidadoPrincipal: 'Excelente controle na máquina; ótimo para treino de pesponto, costura francesa e acabamento em viés.',
  },
  crepe: {
    id: 'crepe',
    nome: 'Crepe Plano (Airflow / Bubble / Georgette)',
    categoria: 'plano_fluido',
    pesoTipicoGm2: '100 a 160 g/m²',
    larguraTipicaCm: 145,
    agulha: 'Microtex 70/10 ou Ballpoint fina 70/10 em crepes texturizados para não repuxar a trama',
    pontoMaquinaMm: '2,2 a 2,5 mm',
    linha: 'Poliéster comum nº 120',
    preEncolhimento: 'Molhar rapidamente em água fria e secar à sombra antes do corte (especialmente crepe de viscose ou texturizado).',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'ALTA',
    encolhimentoComprimentoPct: [3, 6],
    encolhimentoLarguraPct: [1.5, 3],
    razaoFranzimentoIdealMax: 1.45,
    instrucaoPreLavagem: 'Mergulhe em água fria sem centrifugar nem torcer, seque pendurado à sombra e passe só no avesso com temperatura baixa sem achatar a textura antes de riscar.',
    dicaCorte: 'Use pesos de costura no molde e tesoura bem afiada; evite levantar o tecido da mesa ao riscar.',
    dicaFerro: 'Calor baixo a médio pelo avesso. Em crepe texturizado/airflow, não achate a textura pressionando forte o ferro.',
    parametroClo: 'Crepe_de_Chine (caimento mole e granulação leve)',
    cuidadoPrincipal: 'Reduza um pouco a tensão do calcador se o transporte começar a ondular as laterais compridas.',
  },
  cambraia: {
    id: 'cambraia',
    nome: 'Cambraia / Voile / Laise Leve',
    categoria: 'plano_leve',
    pesoTipicoGm2: '75 a 110 g/m²',
    larguraTipicaCm: 140,
    agulha: 'Microtex 65/9 ou Universal 70/10 (fina para não abrir furos no fio)',
    pontoMaquinaMm: '2,0 a 2,2 mm',
    linha: 'Poliéster comum nº 120 (ou 150 se disponível)',
    preEncolhimento: 'Lavar delicadamente em saquinho antes do corte; algodão fino encolhe 3% a 5%.',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'MEDIA',
    encolhimentoComprimentoPct: [3, 5],
    encolhimentoLarguraPct: [1.5, 3],
    razaoFranzimentoIdealMax: 1.45,
    instrucaoPreLavagem: 'Lave em água fria dentro de saquinho protetor (ou à mão), seque à sombra e passe com vapor em temperatura média-alta antes de alinhar o fio.',
    dicaCorte: 'Corte sempre no fio exato; tecidos transparentes/leves revelam facilmente costuras tortas ou margens largas demais.',
    dicaFerro: 'Temperatura média-alta (algodão leve) sem arrastar o ferro para não deformar enviesados.',
    parametroClo: 'Cotton_Voile (muito leve, translúcido, ótimo para franzido delicado)',
    cuidadoPrincipal: 'Em tecidos finos ou semi-transparentes, prefira costura francesa e barras estreitas bem alinhadas.',
  },
  plano_generico: {
    id: 'plano_generico',
    nome: 'Tecido plano leve a médio',
    categoria: 'plano_padrao',
    pesoTipicoGm2: '110 a 160 g/m²',
    larguraTipicaCm: 140,
    agulha: 'Universal 75/11 ou 80/12 (trocar se ouvir "estalo" ao perfurar)',
    pontoMaquinaMm: '2,4 a 2,5 mm',
    linha: 'Poliéster comum nº 120',
    preEncolhimento: 'Lavar e secar do mesmo modo que a peça pronta será cuidada antes de cortar no tecido definitivo.',
    preLavarObrigatorio: true,
    gravidadeEncolhimento: 'MEDIA',
    encolhimentoComprimentoPct: [3, 5],
    encolhimentoLarguraPct: [1.5, 3],
    razaoFranzimentoIdealMax: 1.35,
    instrucaoPreLavagem: 'Molhe ou lave exatamente como pretende lavar o shorts pronto, seque à sombra e passe bem alinhado pelo avesso antes de cortar.',
    dicaCorte: 'Confira a distância da ourela até a flecha do sentido do fio em dois pontos extremos de cada molde.',
    dicaFerro: 'Teste a temperatura em um retalho pequeno antes de passar o molde definitivo.',
    parametroClo: 'Cotton_Challis_Balanced (comportamento neutro de tecido plano leve/médio)',
    cuidadoPrincipal: 'Faça sempre um teste de costura em dois retalhos duplos do mesmo tecido para ajustar a tensão antes da peça real.',
  },
});

const REGRAS_DETECCAO = [
  ['viscose', /\b(viscose|rayon|liocel|lyocell|tencel|challis|viscolinho|misto de viscose)\b/],
  ['linho', /\b(linho|linen|ramie|cambraia de linho)\b/],
  ['tricoline', /\b(tricoline|popeline|poplin|alfaiataria algodao|sarja leve|percal|algodao plano)\b/],
  ['crepe', /\b(crepe|georgette|airflow|duna|dune|musseline|chiffon|bubble)\b/],
  ['cambraia', /\b(cambraia|voil|voile|laise|batiste|gaze dupla|double gauze|muslin)\b/],
];

function normalizarTextoTecido(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function descreverTecidoParaBancada(descricao) {
  const texto = normalizarTextoTecido(descricao);
  if (/\bmalha\b/.test(texto)) return {
    conferir: 'Você descreveu uma malha. Confirme o tecido antes de cortar. Os moldes destas aulas são para tecido plano. Algodão e viscose podem existir tanto em malha quanto em tecido plano.',
    usarPerfilGenerico: true,
  };
  if (/\bou\b|\//.test(texto)) return {
    conferir: 'Você indicou opções de tecido. Escolha a amostra que vai usar e confirme se é tecido plano, a composição e o quanto ela escorrega. Confira na etiqueta como lavar e passar.',
    usarPerfilGenerico: true,
  };
  if (/\bcrepe\b/.test(texto) && /\bviscose\b/.test(texto)) return {
    conferir: 'A composição é viscose e o tecido tem textura de crepe. Faça a preparação conforme a etiqueta. Teste o ferro pelo avesso de um retalho e compare o direito com outro intacto. Observe se aparece brilho, se o relevo achata ou se a costura franze.',
    usarPerfilGenerico: false,
  };
  return { conferir: '', usarPerfilGenerico: false };
}

/**
 * Identifica o perfil têxtil mais adequado a partir da descrição livre do tecido.
 * @param {string | undefined | null} descricao
 * @returns {object} Cópia imutável do perfil com `textoInformado`.
 */
export function identificarPerfilTecido(descricao) {
  const bruto = typeof descricao === 'string' ? descricao.trim() : '';
  const normalizado = normalizarTextoTecido(bruto);

  let perfilBase = PERFIS_TECIDO.plano_generico;
  if (normalizado && !descreverTecidoParaBancada(bruto).usarPerfilGenerico) {
    for (const [chave, padrao] of REGRAS_DETECCAO) {
      if (padrao.test(normalizado)) {
        perfilBase = PERFIS_TECIDO[chave];
        break;
      }
    }
    if (perfilBase === PERFIS_TECIDO.plano_generico && normalizado.includes('algodao')) {
      perfilBase = PERFIS_TECIDO.tricoline;
    }
  }

  return {
    ...perfilBase,
    textoInformado: bruto || perfilBase.nome,
  };
}
