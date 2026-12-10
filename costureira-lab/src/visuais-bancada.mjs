export function amostraDaChapa({ guia, origem = 'borda do tecido', id, trecho = '' }) {
  const medida = Number.parseFloat(guia.replace(',', '.'));
  const mm = guia.endsWith(' mm') ? medida : medida * 10;
  const agulha = 82;
  const larguraMm = Math.max(30, Math.ceil(mm / 5) * 5);
  const escala = 195 / larguraMm;
  const borda = agulha + mm * escala;
  const marcas = Array.from({ length: larguraMm / 5 }, (_, i) => {
    const valor = 5 * (i + 1);
    const x = agulha + valor * escala;
    return `<path d="M${x} 21V97" stroke="#81948b"/><text x="${x}" y="15" text-anchor="middle">${valor}</text>`;
  }).join('');
  return `<figure class="imagem-chapa">
    <svg viewBox="0 0 310 145" role="img" aria-labelledby="chapa-${id}">
      <title id="chapa-${id}">${trecho ? trecho + '. ' : ''}Guia ilustrada de ${guia} entre a agulha e a ${origem}. As marcas de referência estão em milímetros.</title>
      <rect x="3" y="3" width="304" height="138" rx="14" fill="#e5e9e3"/>
      ${marcas}
      <text x="16" y="15">mm</text>
      <path d="M16 24H${borda}V100H16Z" fill="#adc2b7" fill-opacity=".83"/>
      <path d="M${borda} 21V101" stroke="#925239" stroke-width="3"/>
      <path d="M74 30v41q0 8 8 8t8-8V30" fill="none" stroke="#48665a" stroke-width="5"/>
      <circle cx="${agulha}" cy="61" r="4" fill="#213a32"/>
      <path d="M${agulha} 78v32m0-4h${borda - agulha}m0-8v12" fill="none" stroke="#233d34" stroke-width="1.4"/>
      <text x="${Math.max(111,(agulha + borda) / 2)}" y="131" text-anchor="middle" class="cota">${guia}</text>
      <text x="13" y="73">agulha</text>
    </svg>
    <figcaption>${trecho ? `<strong>${trecho}.</strong> ` : ''}Meça da agulha à ${origem}. O traço escuro mostra onde essa borda ou dobra passa. Se a chapa da sua máquina não tiver essa marca, cole fita à distância medida, fora da área dos dentes.</figcaption>
  </figure>`;
}

export function amostraDaSapatilhaD() {
  return `<figure class="imagem-chapa">
    <svg viewBox="0 0 310 154" role="img" aria-label="Sapatilha D de cima, botão no suporte e risco alinhado ao centro da sapatilha">
      <rect x="3" y="3" width="304" height="148" rx="19" fill="#e5e9e3"/>
      <rect x="53" y="22" width="110" height="109" rx="8" fill="#adc2b7"/>
      <rect x="82" y="25" width="48" height="99" rx="9" fill="#faf7ef" stroke="#527366" stroke-width="2"/>
      <circle cx="106" cy="42" r="11" fill="#c37b59" stroke="#925239"/>
      <circle cx="102" cy="42" r="1.6" fill="#f8e8d9"/><circle cx="110" cy="42" r="1.6" fill="#f8e8d9"/>
      <rect x="96" y="66" width="20" height="35" rx="5" fill="#adc2b7" stroke="#527366"/>
      <path d="M106 72v37" stroke="#925239" stroke-width="2" stroke-dasharray="3 3"/>
      <path d="M121 42h53M111 92h63" stroke="#527366" stroke-width="1.3"/>
      <text x="179" y="46">botão no suporte</text><text x="179" y="96">risco da casa</text>
    </svg>
    <figcaption>Encaixe o botão no suporte e alinhe o risco da casa ao centro da sapatilha.</figcaption>
  </figure>`;
}

const definicoes = `<defs>
  <linearGradient id="ID-papel" x2="1" y2="1"><stop stop-color="#faf5e9"/><stop offset="1" stop-color="#e7eeea"/></linearGradient>
  <linearGradient id="ID-direito" x2="1" y2="1"><stop stop-color="#aecdbe"/><stop offset="1" stop-color="#5c917e"/></linearGradient>
  <linearGradient id="ID-avesso" x2="1" y2="1"><stop stop-color="#d2dbd2"/><stop offset="1" stop-color="#adbdb7"/></linearGradient>
  <pattern id="ID-trama" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 0h5M0 0v5" stroke="#fff" stroke-opacity=".25"/></pattern>
  <filter id="ID-sombra" x="-20%" y="-40%" width="140%" height="185%"><feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#254439" flood-opacity=".21"/></filter>
</defs>`;

const cenas = {
  barraDupla: {
    titulo: 'A borda por dentro da dobra',
    legenda: 'O retalho começa com o avesso para cima. Na primeira dobra, a borda vira para dentro. Na segunda, a dobra guarda a borda e o ponto atravessa as camadas.',
    desenho: `<g font-weight="700">
        <text x="22" y="50">Avesso para cima</text><text x="155" y="50">Primeira dobra</text><text x="291" y="50">Segunda dobra</text>
      </g>
      <path d="M25 117H119M151 117H231q11 0 11-8t-11-8h-25" fill="none" stroke="#709783" stroke-width="8" stroke-linecap="round"/>
      <path d="M285 117H381q12 0 12-15t-12-15h-45q-9 0-9 7.5t9 7.5h30" fill="none" stroke="#709783" stroke-width="8" stroke-linecap="round"/>
      <circle cx="119" cy="117" r="4" fill="#78442f"/><circle cx="206" cy="101" r="4" fill="#78442f"/><circle cx="366" cy="102" r="4" fill="#78442f"/>
      <path d="M343 74v56" class="costura-gesto"/>
      <path d="M121 80h19m-6-5 6 5-6 5M254 80h19m-6-5 6 5-6 5" fill="none" stroke="#9a4e32" stroke-width="2"/>
      <path d="M25 147H118" stroke="#78442f" stroke-width="3" stroke-linecap="round"
        data-gesto="translateX(0px)|translateX(130px)|translateX(262px)"/>
      <text x="28" y="174">Borda crua</text><text x="155" y="174">Borda virada</text><text x="296" y="174">Borda embutida</text>`,
  },
  pernas: {
    titulo: 'Por dentro do gancho',
    legenda: 'Uma perna fica no direito e entra na que está pelo avesso. A janela mostra a camada de dentro. Faça coincidir as costuras das entrepernas antes de costurar o U.',
    desenho: `<path d="M187 55Q236 21 333 37L357 140Q303 172 211 159L195 113Q170 106 174 84Z" fill="url(#ID-avesso)" stroke="#416557" filter="url(#ID-sombra)"/>
      <path d="M174 86Q193 68 210 81L234 148Q217 155 199 136Z" fill="#547267"/>
      <path d="M210 81L329 63L345 123L234 148Z" fill="#e5eee6" stroke="#527366" stroke-dasharray="4 3"/>
      <g data-gesto="translate(0px,0px)|translate(141px,-22px)">
        <path d="M42 111Q78 88 162 78L181 140Q122 173 62 171Z" fill="url(#ID-direito)" stroke="#3f6c5c" stroke-width="2" filter="url(#ID-sombra)"/>
        <path d="M49 115L151 105Q166 104 173 117M59 155Q111 162 173 131" class="costura-gesto"/>
        <path d="M43 112L162 78L181 140Q122 173 62 171Z" fill="url(#ID-trama)"/>
      </g><path d="M241 78q22-10 40-4l15 48q-24 10-41 10z" fill="none" stroke="#9a4e32" stroke-width="2" stroke-dasharray="5 4"/>
      <text x="267" y="28">perna pelo avesso</text><text x="65" y="190">perna pelo direito</text>`,
  },
  elastico: {
    titulo: 'Por dentro do túnel',
    legenda: 'Prenda uma ponta fora do vão. Empurre o alfinete pelo canal e deslize o tecido para trás. Na janela, veja o elástico passar plano.',
    desenho: `<path d="M42 63Q193 42 371 63V148Q224 167 42 145Z" fill="url(#ID-direito)" stroke="#416557" filter="url(#ID-sombra)"/>
      <path d="M44 79Q207 62 370 79M44 131Q207 148 370 131" class="costura-gesto"/>
      <rect x="77" y="90" width="277" height="31" rx="12" fill="#e6eee7" stroke="#527366" stroke-dasharray="4 3"/>
      <path d="M64 95v23" stroke="#8d4c37" stroke-width="3"/>
      <rect x="66" y="100" width="14" height="11" rx="3" fill="#d69566" data-gesto="scaleX(1)|scaleX(17)" class="fixo-esquerda"/>
      <g data-gesto="translateX(0px)|translateX(243px)"><path d="M75 106q0-10 10-10h17q11 0 11 10t-11 10H89q-5 0-5-4t5-4h20" fill="none" stroke="#37574c" stroke-width="2"/></g>
      <text x="36" y="46">ponta presa</text><text x="250" y="180">vista interna do canal</text>`,
  },
  fenda: {
    titulo: 'A fenda vista de lado',
    legenda: 'O revel começa sobre o direito. Ao passar pela abertura, ele gira junto aos pontos e termina por baixo da frente.',
    desenho: `<text x="30" y="33">Antes · direito para cima</text>
      <text x="235" y="33">Depois · revel no avesso</text>
      <path d="M30 108H183M237 108H390" stroke="#467963" stroke-width="14" stroke-linecap="round"/>
      <path d="M42 94H145" stroke="#bc835f" stroke-width="12" stroke-linecap="round"/>
      <circle cx="150" cy="104" r="5" fill="#253f35"/>
      <circle cx="284" cy="107" r="5" fill="#253f35"/>
      <path d="M284 118H355" stroke="#bc835f" stroke-width="12" stroke-linecap="round"
        style="transform-origin:284px 108px" data-gesto="rotate(-173deg)|rotate(-85deg)|rotate(0deg)"/>
      <text x="33" y="74">revel</text><text x="32" y="146">frente</text>
      <text x="238" y="151">os pontos guiam a virada</text>`,
  },
  revel: {
    titulo: 'Como o revel vira para dentro',
    legenda: 'O revel gira sobre a costura. A faixa fica pelo avesso da roupa. Visto pelo direito, o decote forma uma borda limpa.',
    desenho: `<path d="M68 103l37-31q102 75 204 0l37 31-15 75H83Z" fill="url(#ID-direito)" stroke="#416557" stroke-width="2" filter="url(#ID-sombra)"/>
      <path d="M104 73q103 74 206 0l20 26q-124 77-246 0z" fill="url(#ID-avesso)" stroke="#7f9b8c"/>
      <g data-gesto="translateY(-18px) scaleY(1)|translateY(0px) scaleY(.06)|translateY(10px) scaleY(-.72)">
        <path d="M104 73q103 74 206 0l20 26q-124 77-246 0z" fill="#d99779" stroke="#9c644b" stroke-width="1.6" filter="url(#ID-sombra)"/>
        <path d="M92 96q117 71 231 1" fill="none" stroke="#f1cfb9" stroke-width="2" stroke-dasharray="4 3"/>
      </g><path d="M104 73q103 74 206 0" class="costura-gesto"/>
      <path d="M343 71q26 12 20 43m0 0-8-9m8 9 10-7" fill="none" stroke="#9a4e32" stroke-width="2"/>
      <text x="151" y="31">revel visto em corte</text>`,
  },
  faixa: {
    titulo: 'Como a faixa cobre a borda por dentro',
    legenda: 'Na vista em corte, a borda dobrada da faixa cobre a costura pelo avesso. Antes de pespontar pelo direito, confira onde a agulha vai pegar a dobra de baixo.',
    desenho: `<path d="M42 118h236v12H42z" fill="url(#ID-direito)" stroke="#416557" stroke-width="2"/>
      <path d="M159 114h143q20-1 20 15t-20 17h-68" fill="none" stroke="#c37b59" stroke-width="13" stroke-linecap="round" filter="url(#ID-sombra)"/>
      <path d="M302 146h-61q-15 0-15 12" fill="none" stroke="#a25b40" stroke-width="13" stroke-linecap="round" data-gesto="translateX(38px) rotate(-21deg)|translateX(0px) rotate(0deg)"/>
      <path d="M250 105v53" class="costura-gesto"/>
      <circle cx="250" cy="126" r="4" fill="#233e34"/>
      <path d="M250 57v47m0-10-5-7m5 7 5-7" fill="none" stroke="#233e34" stroke-width="2"/>
      <text x="222" y="47">agulha</text><text x="43" y="107">corpo da roupa</text><text x="242" y="181">dobra interna</text>`,
  },
};

export function demonstracaoEspacial(tipo, id) {
  const cena = cenas[tipo];
  if (!cena) return '';
  const prefixo = `cena-${id}`;
  return `<figure class="demonstracao">
    <figcaption><strong>${cena.titulo}</strong><p>${cena.legenda}</p></figcaption>
    <svg viewBox="0 0 420 200" aria-hidden="true" focusable="false">
      ${definicoes.replaceAll('ID-', `${prefixo}-`)}
      <rect x="3" y="3" width="414" height="194" rx="16" fill="url(#${prefixo}-papel)"/>
      ${cena.desenho.replaceAll('ID-', `${prefixo}-`)}
    </svg>
    <button type="button" data-reproduzir hidden>Reproduzir animação</button>
  </figure>`;
}

const contornos = {
  cafeta: 'M48 15L12 23L12 49Q39 48 42 61L33 118H97L88 61Q91 48 118 49L118 23L82 15L65 37Z',
  short: 'M33 17Q65 20 98 17L105 65L72 70L65 42L59 70L26 65Z',
  blusinha: 'M50 15Q64 28 80 15L99 22L119 65L105 70L94 46V77Q65 85 36 77V46L25 70L11 65L31 22Z',
  vestido: 'M54 16V9H75V16L97 24L117 49L100 58L88 43L91 56L100 118Q65 123 29 118L38 56L41 43L29 58L12 49L33 24Z',
  kimono: 'M54 14L31 21L10 34L18 65L34 58V106H96V58L112 65L120 34L99 21L76 14L67 33H63Z',
};

export function imagemMedida(tipo, linha) {
  const altura = tipo === 'vestido' || tipo === 'kimono' || tipo === 'cafeta' ? 127 : 89;
  return `<svg class="imagem-medida" viewBox="0 0 130 ${altura}" aria-hidden="true" focusable="false">
    <path d="${contornos[tipo]}" fill="#e0ebe3" stroke="#537566" stroke-width="1.8"/>
    <path d="${linha}" stroke="#9a4e32" stroke-width="2.4" fill="none" stroke-dasharray="4 2" stroke-linecap="round"/>
  </svg>`;
}
