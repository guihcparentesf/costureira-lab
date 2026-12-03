const DIREITO = '#9fc6b4';
const AVESSO = '#f2dfc6';
const CONTORNO = '#315648';
const LINHA = '#884630';

export const tecido = (d, face = 'direito') =>
  `<path d="${d}" fill="${face === 'direito' ? DIREITO : AVESSO}" stroke="${CONTORNO}" stroke-width="1.6" stroke-linejoin="round"/>`;
export const costura = d =>
  `<path d="${d}" fill="none" stroke="${LINHA}" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round"/>`;
const seta = d => `<path d="${d}" fill="none" stroke="${CONTORNO}" stroke-width="1.5" stroke-linecap="round"/>`;
export const legenda = (x, y, texto, alinhamento = 'start') =>
  `<text x="${x}" y="${y}" text-anchor="${alinhamento}" fill="#203d32" font-family="Segoe UI, sans-serif" font-size="13" font-weight="600">${texto}</text>`;

export function quadroDeCostura(descricao, desenho, altura = 154) {
  return `<svg viewBox="0 0 360 ${altura}" role="img" aria-label="${descricao}" focusable="false">
    <rect width="360" height="${altura}" rx="12" fill="#edf2e8"/>
    ${desenho}
  </svg>`;
}

export function quadroFendaVestido(gesto) {
  const cortar = gesto === 'cortar';
  return quadroDeCostura(
    cortar ? 'Corte no centro do V. Pare de 1 a 2 mm antes da união dos pontos.' : 'Costure os dois lados do V. O avesso do revel fica à vista.',
    tecido('M16 38Q180 20 344 38V177H16Z') +
    tecido('M84 41Q180 28 276 41L203 155H157Z', 'avesso') +
    costura('M148 37L180 139L212 37') +
    `<path d="M180 35V132" stroke="#203d32" stroke-width="2" stroke-dasharray="2 4"/>` +
    legenda(23, 166, 'Frente · direito') + legenda(240, 56, 'Revel · avesso') +
    (cortar
      ? seta('M226 115L187 130M187 130l9 2m-9-2 6-6') + legenda(230, 115, 'Pare aqui')
      : seta('M103 81l52 6m0 0-8-5m8 5-8 3') + legenda(26, 77, 'Costure no V')),
    194,
  );
}

export function quadroCorteShort(dobrado = false) {
  const molde = 'M65 54H107L103 80Q108 91 125 93L115 139H56Z';
  if (dobrado) return quadroDeCostura(
    'Tecido dobrado em duas camadas. Um corte em volta do molde produz duas frentes espelhadas.',
    tecido('M23 37H315V146H23Z') +
    tecido('M32 28H324V137H32Z', 'avesso') +
    `<path d="${molde}" fill="#fff8e9" stroke="#315648" stroke-width="2"/>` +
    legenda(145, 64, '2 camadas alinhadas') +
    legenda(145, 91, 'Direitos por dentro') +
    legenda(145, 116, '1 recorte forma o par'),
    160,
  );
  return quadroDeCostura(
    'Uma única camada, direito para cima. Primeiro molde de frente à esquerda e molde de papel virado à direita. Duas distâncias iguais até a ourela.',
    tecido('M20 39H340V150H20Z') +
    `<path d="M20 141H340" stroke="#315648" stroke-width="3"/>
      <path d="${molde}" fill="#d5e7dc" stroke="#315648" stroke-width="2"/>
      <path d="${molde}" transform="translate(320 0) scale(-1 1)" fill="#fff8e9" stroke="#315648" stroke-width="2"/>
      <path d="M241 78v44m0-44-4 6m4-6 4 6m-4 38-4-6m4 6 4-6"
        transform="rotate(-90 241 100)" fill="none" stroke="#315648" stroke-width="2"/>
      <path d="M219 104v36m44-36v36" stroke="#925239" stroke-width="2" stroke-dasharray="3 2"/>` +
    legenda(20, 24, 'Tecido aberto · direito para cima') +
    legenda(56, 77, 'Cortada') + legenda(254, 69, 'Papel virado', 'middle') +
    legenda(233, 136, 'A') + legenda(268, 136, 'A') + legenda(22, 169, 'Ourela · beirada de fábrica'),
    180,
  );
}

const shortCostas = 'M77 38Q180 49 282 38L302 122L211 135L180 91L149 135L58 122Z';
const tiraAberta = 'M33 38H327V81H33Z';
const anelTopo = 'M76 38Q180 16 284 38Q180 64 76 38Z';
const faixaSobreShort = 'M77 43Q180 53 283 43L287 68Q180 82 73 68Z';
const faixaParaCima = 'M77 43Q180 53 283 43L280 17Q180 27 80 17Z';
const cruz = d => `<path d="${d}" stroke="#975238" stroke-width="2" fill="none"/>`;

const quadros = {
  medir: [
    'Short pelo direito. A fita contorna a cintura e as duas marcas se encontram no centro das costas.',
    tecido(shortCostas) + legenda(180, 109, 'Direito do short', 'middle') +
      seta('M77 41Q180 9 282 41') + costura('M78 48Q180 60 281 48') +
      cruz('M177 22v35M183 22v35') + legenda(180, 19, 'Centro das costas', 'middle'),
  ],
  anel: [
    'Duas pontas da tira direito com direito. O avesso de cima está visível e os dois riscos coincidem sob a agulha.',
    tecido('M21 60H236V111H21Z') + tecido('M112 42H340V95H112Z', 'avesso') +
      costura('M215 41V110') + legenda(225, 65, 'Avesso da tira') + legenda(31, 92, 'Direito da tira') +
      seta('M216 116v12h-20') + legenda(187, 132, 'Costure sobre as marcas', 'end'),
  ],
  dobrar: [
    'Tira aberta pelo avesso em cima. Tira dobrada com o direito para fora embaixo.',
    tecido(tiraAberta, 'avesso') + costura('M34 59H326') + legenda(44, 55, 'Avesso da tira') +
      seta('M272 84v22m-6-6 6 6 6-6') + tecido('M33 112H327V138H33Z') +
      legenda(45, 130, 'Direito à vista') + legenda(320, 130, 'Bordas juntas', 'end'),
  ],
  vincar: [
    'Tira pelo avesso com uma única borda longa vincada para dentro. A outra borda fica livre.',
    tecido(tiraAberta, 'avesso') + tecido('M33 70H327V81H33Z') +
      legenda(43, 63, 'Avesso da tira') + seta('M255 95V78m-5 5 5-5 5 5') +
      legenda(320, 117, 'Dobre esta borda para o avesso', 'end') + legenda(44, 32, 'Borda livre'),
  ],
  encaixar: [
    'Short pelo direito. Cós dobrado por fora, com a dobra apontando para as pernas. As três bordas cruas coincidem no alto.',
    tecido(shortCostas) + tecido(faixaSobreShort) + legenda(180, 62, 'Direito da tira à vista', 'middle') +
      legenda(180, 88, 'Direito do short', 'middle') + seta('M316 19v30h-30m6-5-6 5 6 5') +
      legenda(306, 23, '3 bordas juntas', 'end') + seta('M310 77h-18') + legenda(352, 93, 'Dobra', 'end') +
      legenda(180, 146, 'Avessos juntos dentro da tira dobrada', 'middle') +
      seta('M28 169H95M28 175H95M28 186H95M28 165V190') +
      legenda(108, 177, '2 bordas da tira') + legenda(108, 194, '1 borda do short'),
    204,
  ],
  encaixarVala: [
    'A borda livre da tira encosta no direito do short. A outra borda longa permanece vincada e livre.',
    tecido(shortCostas) + tecido(faixaSobreShort, 'avesso') + tecido('M73 67Q180 81 287 67L288 76Q180 90 72 76Z') +
      legenda(180, 60, 'Avesso da tira à vista', 'middle') + legenda(180, 105, 'Direito do short', 'middle') +
      legenda(180, 28, 'Borda livre alinhada no topo', 'middle') + seta('M312 88h-24v-13'),
  ],
  marcar: [
    'Vista do cós pelo alto. As marcas do centro da frente, do centro das costas e das laterais coincidem com as do shorts.',
    tecido(anelTopo, 'avesso') + tecido('M76 38Q180 65 284 38L290 68Q180 99 70 68Z') +
      cruz('M76 33v30M284 33v30M180 22v18m0 14v22') + legenda(180, 17, 'Centro das costas', 'middle') +
      legenda(180, 107, 'Centro da frente', 'middle') + legenda(14, 54, 'Lateral') +
      legenda(345, 54, 'Lateral', 'end') + legenda(180, 131, 'Direito da tira voltado para fora', 'middle'),
  ],
  marcarVala: [
    'O anel ainda aberto na largura fica por fora do shorts. O avesso da tira está à vista e os quatro pontos estão presos.',
    tecido(shortCostas) + tecido(faixaSobreShort, 'avesso') + cruz('M79 43v20M281 43v20M180 30v30') +
      legenda(180, 25, 'Centro das costas', 'middle') + legenda(180, 72, 'Avesso da tira à vista', 'middle') +
      legenda(180, 108, 'Direito do short', 'middle'),
  ],
  pregar: [
    'As três bordas estão alinhadas. O ponto atravessa as duas camadas do cós e uma do short. O vão fica atrás.',
    tecido(shortCostas) + tecido(faixaSobreShort) + costura('M80 54Q119 58 153 60M207 60Q241 58 280 54') +
      cruz('M153 50v16M207 50v16') + legenda(180, 35, 'Vão nas costas', 'middle') +
      legenda(180, 78, 'Direito da tira', 'middle') + legenda(180, 103, 'Direito do short', 'middle'),
  ],
  pregarVala: [
    'O ponto atravessa duas camadas: a borda livre da tira e o topo do short. A dobra interna está fora do caminho.',
    tecido(shortCostas) + tecido(faixaSobreShort, 'avesso') + costura('M80 54Q180 64 280 54') +
      legenda(180, 77, 'Avesso da tira', 'middle') + legenda(180, 107, 'Direito do short', 'middle') +
      legenda(180, 30, 'Costure toda a volta', 'middle'),
  ],
  virar: [
    'O lado direito do short fica à vista e o cós sobe. A costura de união fica na base do cós.',
    tecido(shortCostas) + tecido(faixaParaCima) + legenda(180, 37, 'Direito do cós', 'middle') +
      legenda(180, 92, 'Direito do short', 'middle') + seta('M309 72V23m-6 6 6-6 6 6'),
  ],
  cobrir: [
    'Short pelo avesso. A borda dobrada do cós cobre o traço da primeira costura.',
    tecido(shortCostas, 'avesso') + tecido(faixaParaCima, 'avesso') + tecido('M77 43Q180 53 283 43L282 52Q180 64 78 52Z') +
      legenda(180, 34, 'Avesso do cós', 'middle') + legenda(180, 98, 'Avesso do short', 'middle') +
      seta('M270 87v-30m-5 5 5-5 5 5') + legenda(347, 87, 'Dobra por cima', 'end'),
  ],
  vala: [
    'Short pelo direito. A linha tracejada mostra o encontro da tira com o short e deixa o vão nas costas.',
    tecido(shortCostas) + tecido(faixaParaCima) + costura('M78 43Q122 48 153 50M207 50Q238 48 282 43') +
      legenda(180, 37, 'Direito do cós', 'middle') + legenda(180, 81, 'Vão nas costas', 'middle') +
      legenda(180, 107, 'Direito do short', 'middle'),
  ],
  integradoBorda: [
    'Short pelo avesso. Apenas a beirada superior é dobrada para dentro na primeira dobra.',
    tecido(shortCostas, 'avesso') + tecido('M77 38Q180 49 282 38L284 48Q180 60 75 48Z') +
      seta('M310 20v33m-5-5 5 5 5-5') + legenda(302, 19, 'Primeira dobra', 'end') +
      legenda(180, 97, 'Avesso do short', 'middle'),
  ],
  integradoCanal: [
    'Short pelo avesso. O próprio tecido é dobrado para dentro na linha do molde para formar o túnel.',
    tecido(shortCostas, 'avesso') + tecido(faixaSobreShort) +
      legenda(180, 64, 'Direito da dobra', 'middle') + legenda(180, 100, 'Avesso do short', 'middle') +
      seta('M306 28v34m-5-5 5 5 5-5') + legenda(299, 22, 'Dobre para dentro', 'end'),
  ],
  integradoCostura: [
    'Short pelo avesso. Costure junto à dobra inferior e preserve o vão atrás.',
    tecido(shortCostas, 'avesso') + tecido(faixaSobreShort) + costura('M78 67Q112 71 153 73M207 73Q248 71 282 67') +
      legenda(180, 64, 'Direito da dobra', 'middle') + legenda(180, 92, 'Vão nas costas', 'middle') +
      legenda(180, 122, 'Avesso do short', 'middle'),
  ],
  elasticar: [
    'Short pelo avesso. As duas pontas do elástico permanecem fora do vão nas costas.',
    tecido('M36 92H324V133H36Z', 'avesso') + costura('M38 121H132M227 121H322') +
      tecido('M133 49H229V67H133Z') + tecido('M171 63H265V81H171Z') +
      cruz('M173 56v23M229 56v23') + legenda(180, 35, 'Pontas sobrepostas', 'middle') +
      legenda(55, 111, 'Avesso do cós') + legenda(180, 127, 'Vão', 'middle'),
  ],
  elasticarFechar: [
    'Sobreponha as pontas. A costura contorna a área sobreposta e cruza em X.',
    tecido('M25 56H226V105H25Z') + tecido('M135 56H335V105H135Z') +
      costura('M146 65H214V96H146Z M146 65L214 96 M214 65L146 96') +
      legenda(180, 42, 'Sobreposição do elástico', 'middle'),
  ],
  fecharVao: [
    'Avesso do short. Feche o trecho do canal entre a primeira e a última costura, com o elástico afastado da agulha.',
    tecido('M34 48H326V124H34Z', 'avesso') + costura('M38 94H133M227 94H322') +
      cruz('M134 94h92') + legenda(180, 74, 'Avesso do cós', 'middle') +
      legenda(180, 114, 'Costure só o tecido neste trecho', 'middle'),
  ],
};

export function quadroCosShort(nome) {
  const [descricao, desenho, altura] = quadros[nome];
  return quadroDeCostura(descricao, desenho, altura);
}

export function quadroDasCamadas(nomeCima, nomeBaixo, faceJunta, comCostura = false) {
  const faceVisivel = faceJunta === 'direito' ? 'avesso' : 'direito';
  const visivel = faceVisivel === 'avesso' ? 'Avesso' : 'Direito';
  const interna = faceJunta === 'avesso' ? 'Avesso' : 'Direito';
  return quadroDeCostura(`${visivel} de ${nomeCima} à vista; ${interna.toLowerCase()} com ${interna.toLowerCase()} no encontro das duas camadas.`,
    tecido('M24 45H312V113H24Z', faceJunta) +
    tecido('M49 28H337V87H49Z', faceVisivel) +
    legenda(66, 60, `${visivel} · ${nomeCima}`) + legenda(44, 108, `${interna} · ${nomeBaixo}`) +
    (comCostura ? costura('M293 29V87') : '') +
    legenda(180, 139, `${interna} com ${interna.toLowerCase()} no encontro`, 'middle'));
}

export function quadroMargemFrancesa(gesto) {
  const aparar = gesto === 'aparar';
  if (gesto === 'dobrar') {
    return quadroDeCostura('Vire o tecido até encostar direito com direito e assente a borda aparada dentro da dobra.',
      tecido('M28 40H303Q326 48 303 64H28Z', 'avesso') +
      tecido('M38 67H304Q327 72 304 86H38Z', 'avesso') +
      legenda(51, 58, 'Avesso à vista') + legenda(54, 113, 'Direitos encostados por dentro') +
      seta('M315 21q23 18 13 40m-4-7 4 7 7-2'));
  }
  return quadroDeCostura(aparar ? 'Apare o excesso, deixando 3 mm entre a tesoura e a primeira passada.' : 'Costure a segunda passada a 1 cm da dobra pelo avesso.',
    tecido('M28 35H322V119H28Z', aparar ? 'direito' : 'avesso') +
    costura(aparar ? 'M244 38V115' : 'M260 38V115') +
    legenda(51, 69, aparar ? 'Direito à vista' : 'Avesso à vista') +
    (aparar ? cruz('M276 38V115') + legenda(254, 139, '3 mm entre ponto e corte', 'middle') :
      seta('M302 36V118M262 93H302M263 89v8m39-8v8') + legenda(280, 88, '1 cm', 'middle') + legenda(300, 139, 'Dobra', 'end')));
}

export function quadroCosturaPerna(local, faceJunta) {
  const avessoVisivel = faceJunta === 'direito';
  const d = 'M104 24L224 18L228 53Q231 72 264 77L240 123H92Z';
  const interno = local === 'entreperna';
  const trajeto = interno ? 'M258 80L236 119' : 'M108 27L98 119';
  return quadroDeCostura(`${avessoVisivel ? 'Avesso' : 'Direito'} à vista. A linha tracejada fica na ${local}.`,
    tecido('M109 27L229 21L233 54Q236 74 269 79L245 126H97Z', avessoVisivel ? 'direito' : 'avesso') +
    tecido(d, avessoVisivel ? 'avesso' : 'direito') + costura(trajeto) +
    legenda(129, 59, avessoVisivel ? 'Avesso à vista' : 'Direito à vista') +
    legenda(interno ? 344 : 20, interno ? 107 : 70, interno ? 'Entreperna' : 'Lateral', interno ? 'end' : 'start') +
    seta(interno ? 'M271 102h-22' : 'M66 67h32'));
}

export function quadroGanchoShort(gesto) {
  if (gesto === 'encaixar') {
    return quadroDeCostura('A perna com o direito para fora entra na perna com o avesso para fora.',
      tecido('M207 44L308 31L337 139H217Z', 'avesso') +
      tecido('M207 44Q237 52 269 38L275 56Q236 75 207 60Z') +
      tecido('M23 67L128 46L153 131H37Z') +
      legenda(22, 35, 'Perna pelo direito') + legenda(205, 20, 'Perna pelo avesso') +
      seta('M151 81h50m-8-7 8 7-8 7'));
  }
  const d = 'M77 44Q90 113 180 119Q270 114 281 44';
  return quadroDeCostura('Vista da curva do gancho em U pelo avesso, com o encontro das duas costuras no fundo.',
    tecido('M57 38L97 30Q112 95 180 99Q245 95 261 30L301 38Q286 132 180 137Q71 131 57 38Z', 'avesso') +
    (gesto === 'costurar' ? costura(d) : '') +
    cruz('M173 109h14m-7-7v26') + legenda(180, 38, 'Avesso à vista', 'middle') +
    legenda(30, 26, 'Frente') + legenda(327, 26, 'Costas', 'end') +
    legenda(180, 151, 'Encontro das entrepernas', 'middle'), 165);
}
