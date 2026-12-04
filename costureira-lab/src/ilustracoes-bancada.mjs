// Ilustrações de gesto. Os caminhos são esquemáticos e independentes do traçado de corte.
const tinta = '#263a33';
const chamada = '#4c5d55';
const papel = '#fcfaf3';
const direito = '#abc7b4';
const avesso = '#f1dfc4';
const linha = '#874331';
const sombra = '#52685a';

function escapar(texto) {
  return String(texto).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
}

function rotulo(x, y, linhas, { alinhar = 'start', forte = false } = {}) {
  return '<text x="' + x + '" y="' + y + '" text-anchor="' + alinhar +
    '" fill="' + tinta + '" font-family="Segoe UI, system-ui, sans-serif" font-size="13.5" font-weight="' + (forte ? 700 : 540) + '">' +
    (Array.isArray(linhas) ? linhas : [linhas]).map((texto, i) =>
      '<tspan x="' + x + '"' + (i ? ' dy="16"' : '') + '>' + escapar(texto) + '</tspan>').join('') + '</text>';
}

const risco = (d, atributos = '') => '<path d="' + d +
  '" fill="none" stroke="' + tinta + '" stroke-linecap="round" stroke-linejoin="round" ' + atributos + '/>';
const guia = d => risco(d, 'stroke-width="1.15"');
const contorno = d => risco(d, 'stroke-width="1.7"');
const costura = d => '<path d="' + d + '" fill="none" stroke="' + linha + '" stroke-width="2.65" stroke-dasharray="5 4" stroke-linecap="round"/>';
const aparo = d => risco(d, 'stroke-width="2.35" stroke-dasharray="1 4.3"');
const vinco = d => '<path d="' + d + '" fill="none" stroke="' + sombra + '" stroke-width="1.1" opacity=".7"/>';
const ponto = (x, y) => '<circle cx="' + x + '" cy="' + y + '" r="2.1" fill="' + tinta + '"/>';
const alfinete = (x, y, giro) => '<g transform="translate(' + x + ' ' + y + ') rotate(' + giro + ')">' +
  '<path d="M0 -8V8l-1.5-3" fill="none" stroke="' + tinta + '" stroke-width="1.5"/>' +
  '<circle cy="-8" r="2.7" fill="' + papel + '" stroke="' + tinta + '" stroke-width="1.5"/></g>';
const agulha = (x, y, comprimento) => '<g transform="translate(' + x + ' ' + y + ')">' +
  '<path d="M-2 0H2V' + (comprimento - 6) + 'L0 ' + comprimento + 'L-2 ' + (comprimento - 6) +
  'Z" fill="' + tinta + '"/><ellipse cy="' + (comprimento - 9) + '" rx=".65" ry="2.6" fill="' + papel + '"/></g>';
const tesoura = (x, y) => '<g transform="translate(' + x + ' ' + y + ') rotate(90)">' +
  '<path d="M-12 8 17-5M-12-8 17 5" stroke="' + tinta + '" stroke-width="1.9" fill="none"/>' +
  '<circle cx="-15" cy="10" r="4.5" fill="' + papel + '" stroke="' + tinta + '" stroke-width="1.9"/>' +
  '<circle cx="-15" cy="-10" r="4.5" fill="' + papel + '" stroke="' + tinta + '" stroke-width="1.9"/></g>';

function quadro(id, descricao, altura, desenhar) {
  const tecido = (d, face = 'direito', atributos = '') => '<path d="' + d +
    '" fill="url(#' + id + '-' + face + ')" stroke="' + tinta + '" stroke-width="1.8" stroke-linejoin="round" ' + atributos + '/>';
  const seta = d => risco(d, 'stroke-width="2" marker-end="url(#' + id + '-seta)"');
  const desenho = desenhar({ tecido, seta });
  return '<svg class="quadro-ilustrado" viewBox="0 0 328 ' + altura + '" role="img" aria-label="' + escapar(descricao) + '" focusable="false">' +
    '<defs><pattern id="' + id + '-direito" width="8" height="8" patternUnits="userSpaceOnUse">' +
    '<rect width="8" height="8" fill="' + direito + '"/><path d="M1 2h2m2 4h2" stroke="#527462" opacity=".32" stroke-width=".75"/></pattern>' +
    '<pattern id="' + id + '-avesso" width="6" height="6" patternUnits="userSpaceOnUse">' +
    '<rect width="6" height="6" fill="' + avesso + '"/><path d="M-1 1l2-2M0 6l6-6m-1 7l2-2" stroke="#765a40" opacity=".62" stroke-width=".85"/></pattern>' +
    '<marker id="' + id + '-seta" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="5" markerHeight="5" orient="auto">' +
    '<path d="M0 0l8 4-8 4 1.5-4Z" fill="' + tinta + '"/></marker></defs>' +
    '<rect width="328" height="' + altura + '" fill="' + papel + '"/>' + desenho + '</svg>';
}

function quadros(ilustracoes) {
  return '<div class="quadros-ilustrados" data-paineis="' + ilustracoes.length + '">' + ilustracoes.join('') + '</div>';
}

export function ilustrarEncaixeGancho() {
  return quadros([
    quadro('encaixe-tubos', 'Introduza a barra da perna com o direito à vista na cintura da perna com o avesso à vista. O tubo de fora fica pelo avesso.', 280, ({ tecido, seta }) =>
      '<ellipse cx="208" cy="224" rx="91" ry="13" fill="#e6decd"/>' +
      // A parede de trás fica atrás da perna de dentro. A parede frontal encobre a barra.
      tecido('M126 148C120 122 240 113 264 137L270 151C236 182 147 182 126 148Z', 'avesso') +
      '<path d="M129 145C146 127 232 118 264 141C256 169 146 174 129 145Z" fill="#4a5044" stroke="' + tinta + '" stroke-width="1.7"/>' +
      tecido('M48 68C73 50 106 47 129 51C138 71 143 89 148 103Q155 122 177 135Q161 155 134 160C113 136 92 119 69 110Q51 92 48 68Z') +
      tecido('M48 68Q73 50 129 51L131 57Q84 58 51 76Z', 'avesso') +
      vinco('M67 76Q101 107 137 144M111 63Q135 107 155 131') +
      contorno('M133 154Q161 149 175 133') +
      tecido('M126 146C157 165 228 160 266 140C267 167 267 191 278 216Q214 245 154 228Q143 204 126 146Z', 'avesso') +
      vinco('M130 153C167 171 231 166 267 148M153 217Q213 232 274 209M250 168Q251 197 261 217') +
      seta('M188 78Q205 99 187 133') +
      guia('M104 40H79L77 61M248 65v24l-88 39M98 229h32l27-32') +
      ponto(77, 61) + ponto(160, 128) + ponto(157, 197) +
      rotulo(16, 21, ['Perna de dentro', 'Direito à vista'], { forte: true }) +
      rotulo(308, 53, 'Entre pela barra', { alinhar: 'end', forte: true }) +
      rotulo(13, 229, ['Perna de fora', 'Avesso à vista'], { forte: true }) +
      rotulo(164, 266, 'Direitos encostados por dentro', { alinhar: 'middle' })),
    quadro('gancho-em-u', 'Com as pernas encaixadas, costure depois da cintura da frente à cintura das costas, passando pelo encontro das entrepernas. A agulha pega só duas camadas.', 280, ({ tecido, seta }) =>
      tecido('M37 77L86 61C107 122 124 161 164 166C200 165 225 119 243 60L291 77C265 180 209 220 164 218C112 218 58 176 37 77Z', 'avesso') +
      tecido('M41 64L85 52C105 113 130 155 164 157C198 155 224 115 245 52L289 63C265 169 210 209 164 209C116 209 62 172 41 64Z', 'avesso') +
      costura('M66 59C93 143 124 180 164 181C203 180 244 132 268 59') +
      contorno('M159 158l1 42M170 158l-1 42') +
      seta('M82 109q4 12 10 22M231 125q7-13 12-25') +
      guia('M63 39v15M267 39v15M164 209v29') +
      ponto(164, 181) +
      rotulo(164, 18, 'Costure depois, só o U', { alinhar: 'middle', forte: true }) +
      rotulo(63, 34, 'Frente', { alinhar: 'middle' }) + rotulo(267, 34, 'Costas', { alinhar: 'middle' }) +
      rotulo(164, 252, ['Encontro das entrepernas', 'Outras camadas livres da agulha'], { alinhar: 'middle' })),
  ]);
}

export function ilustrarCosAplicado(gesto, margem, vao) {
  const costurando = gesto === 'pregar';
  const posicao = gesto === 'encaixar';
  const marcando = gesto === 'vao';
  const id = 'cos-' + gesto;
  return quadros([
    quadro(id + '-vista', 'Shorts inteiro pelo direito. A tira dobrada fica por fora do shorts, dobra para baixo. As duas bordas da tira e a borda da cintura ficam juntas.', 266, ({ tecido }) =>
      '<ellipse cx="164" cy="221" rx="91" ry="10" fill="#e6decd"/>' +
      tecido('M103 72Q165 46 225 72L227 84Q164 96 101 84Z', 'avesso') +
      '<path d="M107 73Q166 53 221 73Q167 87 107 73Z" fill="#566255" stroke="' + tinta + '" stroke-width="1.4"/>' +
      tecido('M103 75Q164 92 225 75Q241 112 247 143L255 207Q223 223 191 222L167 159L140 222Q103 224 72 207L82 143Q88 108 103 75Z') +
      vinco('M105 111Q91 145 90 182m132-71q13 42 15 73M85 205q22 9 50 8m62 0q26 1 46-8') +
      contorno('M166 111Q165 138 167 159') +
      tecido('M102 75Q166 93 226 75L235 103Q165 121 93 103Z') +
      vinco('M94 99Q164 119 233 99M103 79Q164 97 227 79') +
      (costurando
        ? costura('M102 84Q166 102 228 84M104 73Q125 67 143 64M188 65Q204 68 223 73')
        : marcando ? contorno('M145 55l4 12M188 55l-4 12') :
          !posicao ? alfinete(103, 75, 16) + alfinete(165, 87, 0) + alfinete(225, 75, -14) + alfinete(165, 61, -10) : '') +
      guia('M141 34v9l-26 35M272 60h-20l-33 36M98 155H67l-10 17M233 103h59v29') +
      ponto(115, 78) + ponto(219, 96) + ponto(98, 155) + ponto(233, 103) +
      rotulo(13, 25, '3 bordas juntas no alto', { forte: true }) +
      rotulo(316, 44, ['Direito da tira', 'à vista'], { alinhar: 'end' }) +
      rotulo(13, 185, ['Direito', 'do short']) +
      rotulo(315, 147, ['Dobra', 'para baixo'], { alinhar: 'end' }) +
      rotulo(164, 248, costurando ? 'Costure deixando o vão atrás' :
        marcando ? 'Marque o vão de ' + vao + ' cm nas costas' :
        posicao ? 'Passe o anel por fora da cintura' : 'Prenda frente, costas e laterais',
      { alinhar: 'middle', forte: true })),
    quadro(id + '-camadas', 'Ampliação em corte. Duas camadas do cós por cima, ligadas pela dobra. Uma camada do shorts embaixo, com o direito voltado para o cós. A agulha passa nas três camadas.', 266, ({ tecido }) =>
      // A dobra conecta só as duas camadas da tira. As três bordas de corte ficam no mesmo eixo.
      tecido('M43 101H205Q234 101 234 122Q234 143 207 143H43V133H204Q224 133 224 122Q224 111 205 111H43Z') +
      vinco('M204 105Q230 106 230 122Q230 138 205 138') +
      tecido('M43 160H289Q299 166 289 172H43Z') +
      guia('M43 91v83M43 187v11m0-5h66m0-6v11M109 181v10') +
      costura('M109 96v78') + agulha(109, 71, 111) +
      ponto(109, 106) + ponto(109, 138) + ponto(109, 166) +
      guia('M43 81v9M171 65v24l-22 13M245 67v26l-16 22M287 152v-18') +
      rotulo(16, 25, 'Ampliação · as três camadas', { forte: true }) +
      rotulo(14, 51, ['Bordas', 'cruas']) +
      rotulo(109, 61, 'Agulha', { alinhar: 'middle', forte: true }) +
      rotulo(168, 52, ['2 folhas', 'da tira']) +
      rotulo(315, 68, 'Dobra da tira', { alinhar: 'end' }) +
      rotulo(315, 119, ['1 corpo', 'do short'], { alinhar: 'end' }) +
      rotulo(75, 213, margem + ' cm', { alinhar: 'middle', forte: true }) +
      rotulo(152, 194, ['Direito da tira encosta', 'no direito do short']) +
      rotulo(164, 244, costurando ? 'Tire o alfinete antes da agulha' :
        posicao ? 'A agulha entrará aqui, depois de prender' : marcando ? 'Só marque o vão neste passo' : 'Alfinete agora · costure depois',
      { alinhar: 'middle', forte: true })),
  ]);
}

function painelFrancesa(id, passo, lateral, entreperna) {
  const primeiro = passo === 'primeira';
  const cortar = passo === 'aparo';
  const face = primeiro || cortar ? 'direito' : 'avesso';
  const legendaPassada = 'Laterais ' + lateral + ' cm · entrepernas ' + entreperna + ' cm';
  return quadro(id + '-' + passo, primeiro ? 'Primeira passada com os avessos encostados. A agulha entra nas duas camadas pelo direito.' :
    cortar ? 'Apare a margem a 3 mm da primeira passada após conferir a união. O direito de cima segue à vista.' :
    'Vire direito com direito. Do avesso, costure a um centímetro da dobra, enclausurando as bordas aparadas.', 253, ({ tecido, seta }) => {
    const topo = 'M34 91C89 71 166 86 235 76Q252 74 270 84L274 155C202 146 107 163 37 146Z';
    const base = 'M40 104C100 86 165 97 238 90Q257 89 276 98L280 170C210 164 114 178 42 160Z';
    const topoAparado = 'M34 91C93 71 158 86 237 76L246 155C183 148 96 160 37 146Z';
    const baseAparada = 'M40 104C99 86 161 97 241 90L250 168C184 165 111 175 42 160Z';
    const dobraTopo = 'M34 91C92 71 169 86 235 76Q255 74 264 86L268 147Q265 158 245 158C180 150 102 161 37 146Z';
    const dobraBaixo = 'M40 104C100 86 169 97 241 90Q261 89 268 102L272 156Q270 170 251 171C179 166 112 178 42 160Z';
    const trajeto = 'M214 81L221 152';
    return rotulo(15, 23, primeiro ? '1 · Primeira passada' : cortar ? '2 · Aparar' : '3 · Virar e fechar', { forte: true }) +
      (primeiro || cortar ? tecido(cortar ? baseAparada : base, face) + tecido(cortar ? topoAparado : topo, face) :
        tecido(dobraBaixo, face) + tecido(dobraTopo, face) + vinco('M256 82Q262 91 263 105L266 150')) +
      vinco('M55 107q54-13 131-11m-116 34q67 7 118 1') +
      (cortar ? '<path d="M236 76Q254 73 270 84L275 153Q264 157 246 155Z" fill="#e7c7a4" stroke="' + chamada + '" stroke-width="1" opacity=".55"/>' +
        aparo('M236 76L246 155') + tesoura(241, 110) : '') +
      costura(trajeto) +
      (primeiro ? agulha(217, 72, 37) :
        cortar ? guia('M220 164l2 20m24-21l2 21m-26-6h26') :
          agulha(217, 72, 37) + guia('M222 164v22m44-24v24m-44-7h44') +
          '<path d="M253 127q-2 15-16 19l2 9q15-4 20-12Z" fill="#abc7b4" stroke="' + tinta + '" stroke-width="1.1"/>' +
          seta('M291 73q21 27-9 52')) +
      guia('M100 60v18M86 173v12h-33') + ponto(100, 78) + ponto(86, 173) +
      rotulo(15, 53, face === 'direito' ? 'Direito à vista' : 'Avesso à vista') +
      rotulo(16, 202, primeiro || cortar ? 'Avessos juntos' : 'Direitos juntos', { forte: true }) +
      (primeiro ? rotulo(316, 203, 'Costure pela guia', { alinhar: 'end' }) :
        cortar ? rotulo(315, 203, '3 mm dos pontos', { alinhar: 'end', forte: true }) :
          rotulo(315, 203, '1 cm da dobra', { alinhar: 'end', forte: true })) +
      rotulo(164, 232, primeiro ? legendaPassada : cortar ? 'Confira a união antes da tesoura' : 'Borda aparada dentro da dobra',
        { alinhar: 'middle' });
  });
}

export function ilustrarFrancesaShort(passo, lateral, entreperna) {
  const id = 'francesa-short-' + passo;
  return passo === 'virar' ? quadros(['primeira', 'aparo', 'segunda'].map(etapa => painelFrancesa(id, etapa, lateral, entreperna))) :
    painelFrancesa(id, passo, lateral, entreperna);
}

export function ilustrarRevelBlusinha() {
  return quadro('revel-blusinha', 'O revel está sobre a blusinha aberta, com o avesso do revel visível. Faça uma passada de uma frente à outra, contornando o decote a 1 cm da borda crua.', 286, ({ tecido, seta }) =>
    tecido('M24 103Q50 92 68 64L110 49Q163 37 217 49L260 64Q281 94 304 103L279 224Q253 248 206 238L201 151Q198 96 164 94Q130 96 127 151L122 238Q75 248 49 224Z') +
    tecido('M98 228L104 144Q105 73 164 69Q222 73 224 144L231 229L206 238L201 151Q198 96 164 94Q130 96 127 151L122 238Z', 'avesso') +
    vinco('M52 124l12 83m211-83-13 83M72 81l18-13M251 81l-18-13') +
    costura('M111 225L115 150Q117 82 164 81Q209 82 213 150L218 225') +
    agulha(111, 195, 23) +
    seta('M108 166l3-23M142 81q20-6 40 0M217 143l2 23') +
    guia('M84 41l17 18 14 39M252 43l-14 16 20 42M110 225l-24 30M218 225l26 30M154 160l-30-17') +
    ponto(115, 98) + ponto(258, 101) +
    rotulo(13, 19, ['Revel por cima', 'Avesso à vista'], { forte: true }) +
    rotulo(315, 19, ['Blusa aberta', 'Direito para cima'], { alinhar: 'end', forte: true }) +
    rotulo(23, 269, 'Comece nesta frente') +
    rotulo(308, 269, 'Termine na outra', { alinhar: 'end' }) +
    rotulo(164, 176, ['1 cm da', 'borda crua'], { alinhar: 'middle', forte: true }));
}

export function ilustrarMangaKimono(cava) {
  return quadro('manga-kimono', 'Corpo aberto com o direito para cima. A manga repousa por cima com o avesso à vista, direito contra direito. O centro da manga coincide com a costura do ombro. Costure a cava entre os piques da axila.', 318, ({ tecido, seta }) =>
    // A manga está virada sobre o corpo e as duas bordas cruas coincidem.
    tecido('M27 106L72 72Q93 99 114 72L162 87L242 80Q256 149 244 221L201 245L53 237L38 191Z') +
    vinco('M70 120q13 46 12 99M69 224q72 14 143 7') +
    contorno('M100 112L130 143') +
    tecido('M144 99L244 78Q260 148 245 220L138 206Q133 153 144 99Z', 'avesso') +
    vinco('M146 107Q138 151 144 199M240 84Q254 149 240 214M165 104Q175 147 162 196') +
    costura('M229 84Q243 149 231 215') +
    seta('M219 184q4-19 3-33') +
    alfinete(231, 95, 77) + alfinete(237, 146, 95) + alfinete(232, 204, 96) +
    contorno('M246 92l4-1M247 202l4 1m-5 3l4 1') +
    guia('M78 51v18L65 112M219 51v20l-26 29M51 265h140l52-41M303 238v-93h-64') +
    ponto(65, 112) + ponto(193, 100) + ponto(243, 224) + ponto(239, 145) +
    rotulo(13, 20, ['Corpo aberto', 'Direito para cima'], { forte: true }) +
    rotulo(315, 20, ['Manga por cima', 'Avesso à vista'], { alinhar: 'end', forte: true }) +
    rotulo(316, 258, 'Centro no ombro', { alinhar: 'end' }) +
    rotulo(14, 270, 'Axila') +
    rotulo(164, 297, 'Costure a cava aberta · ' + cava + ' cm da borda', { alinhar: 'middle', forte: true }));
}

export function ilustrarFendaVestido(cortar) {
  const id = cortar ? 'vestido-fenda-cortar' : 'vestido-fenda-costurar';
  return quadro(id, cortar
    ? 'Na frente do vestido, o avesso do revel está por cima. Corte apenas a frente e o revel, no centro entre as duas costuras. Pare a 1 a 2 mm dos pontos do fundo.'
    : 'O revel está sobre a frente do vestido, com o avesso à vista. Costure os dois lados do V e deixe o risco do meio inteiro.', 282, ({ tecido, seta }) =>
    tecido('M23 78L89 58Q164 74 239 58L305 78L294 206Q163 245 34 206Z') +
    tecido('M105 64Q164 77 223 64L200 195Q164 219 128 195Z', 'avesso') +
    vinco('M54 101l17 91M273 101l-18 91') +
    costura('M138 70L164 184L190 70') +
    (cortar ? aparo('M164 71V178') + tesoura(164, 109) +
      guia('M169 178l39 51h62') + ponto(164, 178) :
      guia('M164 71v102') + seta('M145 112l4 18M174 148l4-18')) +
    guia('M75 45l36 14 17 35M259 47l-3 33-13 26') +
    ponto(128, 94) + ponto(243, 106) +
    rotulo(13, 18, ['Revel por cima', 'Avesso à vista'], { forte: true }) +
    rotulo(315, 18, ['Frente do vestido', 'Direito para cima'], { alinhar: 'end', forte: true }) +
    (cortar
      ? rotulo(164, 250, ['Corte o meio do V', 'Pare a 1–2 mm dos pontos'], { alinhar: 'middle', forte: true })
      : rotulo(164, 252, ['Costure os dois lados do V', 'Deixe o meio inteiro'], { alinhar: 'middle', forte: true })));
}

export function ilustrarFaixaCafeta(picar) {
  const id = picar ? 'cafeta-faixa-picar' : 'cafeta-faixa-costurar';
  return quadro(id, picar ? 'Com a faixa sobre o avesso do cafetã, corte do vértice da borda até perto do ponto do V. Pare a 1 a 2 mm dos pontos.' :
    'O decote em V já está aberto. A faixa fica por cima, com o avesso à vista. Costure a um centímetro da borda, gire no vértice e suba pelo outro lado.', 271, ({ tecido, seta }) =>
    tecido('M24 91L96 65L164 129L232 65L304 91L289 207Q164 246 39 207Z', 'avesso') +
    tecido('M74 73L96 65L164 129L232 65L254 73L164 169Z', 'avesso') +
    vinco('M65 111l12 82M267 113l-15 80') +
    costura('M90 69L164 153L237 69') +
    (picar ? aparo('M164 130V147') + tesoura(164, 129) :
      agulha(164, 129, 26) + seta('M112 94l18 20M195 119l17-18')) +
    guia('M83 43l18 16 15 36M257 46v30l15 41M171 156l21 66h59') +
    ponto(116, 95) + ponto(272, 117) + ponto(164, picar ? 147 : 153) +
    rotulo(13, 18, ['Faixa por cima', 'Avesso à vista'], { forte: true }) +
    rotulo(315, 18, ['Cafetã aberto', 'Avesso para cima'], { alinhar: 'end', forte: true }) +
    rotulo(164, 243, picar ? ['Corte só o pique no V', 'Pare a 1–2 mm dos pontos'] :
      ['Costure a 1 cm da borda crua', 'Gire com a agulha no vértice'], { alinhar: 'middle', forte: true }));
}
