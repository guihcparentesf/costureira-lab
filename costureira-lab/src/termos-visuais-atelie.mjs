import { renderizarEsquemaAtelie } from './esquemas-atelie.mjs';

const fundo = '#f5f2e9';
const tecido = '#b7cbbd';
const costura = '#325849';
const destaque = '#913f26';
const forro = '#dca787';

function desenho(alt, conteudo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" role="img" aria-label="${alt}">
    <rect width="320" height="180" rx="12" fill="${fundo}"/>
    <g fill="#203c32" font-family="system-ui, sans-serif" font-size="15">${conteudo}</g>
  </svg>`;
}

function registro(termo, rotuloEmLinguagemComum, observe, alt, figura) {
  return Object.freeze({ termo, rotuloEmLinguagemComum, observe, alt, svg: figura });
}

function esquemaExistente(termo, rotuloEmLinguagemComum, observe, alt, id) {
  return registro(termo, rotuloEmLinguagemComum, observe, alt, renderizarEsquemaAtelie(id));
}

function esquemaNovo(termo, rotuloEmLinguagemComum, observe, alt, conteudo) {
  return registro(termo, rotuloEmLinguagemComum, observe, alt, desenho(alt, conteudo));
}

const registros = new Map([
  ['francesa', esquemaExistente('Costura francesa', 'Beiradas escondidas dentro da costura',
    'Olhe o lado de dentro. As duas pontas cortadas ficam guardadas na dobra.',
    'Vista de lado do tecido mostrando as duas beiradas cortadas completamente envolvidas pela costura francesa.', 'francesa')],
  ['ziguezague', esquemaNovo('Costura simples com zigue-zague', 'Beiradas separadas, cada uma presa pelo ponto',
    'A linha central junta as partes. No avesso, cada sobra abre para um lado e recebe seus próprios pontos.',
    'Avesso de duas partes unidas por uma costura central. Cada sobra está aberta e tem zigue-zague apenas na beirada.',
    `<rect x="28" y="37" width="264" height="94" rx="4" fill="#dce7dd" stroke="${costura}" stroke-width="2"/>
     <path d="M95 37H160V131H95ZM160 37H225V131H160Z" fill="${tecido}"/>
     <path d="M95 37V131M225 37V131" stroke="${costura}" stroke-width="2"/>
     <path d="M99 42l-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6
              M221 42l6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6 6 6-6 6"
      fill="none" stroke="${destaque}" stroke-width="2"/>
     <path d="M160 40V128" stroke="${costura}" stroke-width="2" stroke-dasharray="4 4"/>
     <text x="160" y="25" text-anchor="middle">Lado de dentro</text>
     <text x="160" y="156" text-anchor="middle">Costura que junta as peças</text>
     <path d="M160 140V128" stroke="${costura}" stroke-width="1.5"/>`)],
  ['hongkong', esquemaExistente('Viés Hong Kong', 'Uma tira de pano cobre a beirada',
    'Veja a tira fina envolver a beirada de uma das sobras internas. Cada sobra é tratada à parte.',
    'Corte de lado de uma sobra de tecido com uma tira fina dobrada ao redor da beirada cortada.', 'hongkong')],
  ['costura_elastica', esquemaNovo('Ponto elástico', 'A costura acompanha a malha quando ela estica',
    'Compare a mesma linha de pontos em repouso e ao esticar a amostra de leve.',
    'Dois retalhos de malha com a mesma costura em zigue-zague. As setas do segundo mostram a amostra esticando para os lados.',
    `<rect x="24" y="45" width="114" height="78" rx="7" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <rect x="172" y="45" width="124" height="78" rx="7" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M45 85l7-9 7 9 7-9 7 9 7-9 7 9 7-9 7 9 7-9 7 9
              M189 83l9-5 9 5 9-5 9 5 9-5 9 5 9-5 9 5 9-5 9 5" fill="none" stroke="${destaque}" stroke-width="2"/>
     <path d="M209 64H181m0 0 7-5m-7 5 7 5m71-5h28m0 0-7-5m7 5-7 5" fill="none" stroke="${costura}" stroke-width="2"/>
     <text x="81" y="150" text-anchor="middle">Em repouso</text>
     <text x="234" y="150" text-anchor="middle">Ao esticar</text>`)],
  ['barra-dupla', esquemaExistente('Barra de dobra dupla', 'A beirada vira duas vezes para dentro',
    'Siga a curva do tecido de lado. As duas viradas guardam a ponta cortada.',
    'Vista de lado da parte de baixo da roupa. Duas dobras escondem a ponta cortada sob a costura da barra.', 'barra')],
  ['revel', esquemaNovo('Revel', 'Uma faixa por dentro dá forma ao decote',
    'Compare a mesma abertura pelos dois lados. A faixa acompanha o contorno e aparece só por dentro.',
    'Dois decotes iguais. Na vista de fora aparece apenas a abertura. Na de dentro uma faixa em cor diferente segue o contorno do decote.',
    `<path d="M24 125V63l35-20 15-5q11 26 24 26t24-26l15 5 16 9v73Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M167 125V52l16-9 15-5q11 26 24 26t24-26l15 5 35 20v62Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M198 38q11 26 24 26t24-26l12 4q-15 36-36 36t-36-36Z" fill="${forro}" stroke="${destaque}" stroke-width="1.4"/>
     <path d="M245 76l13 16h23" fill="none" stroke="${destaque}" stroke-width="1.4"/>
     <text x="272" y="104" text-anchor="middle" font-size="13">Faixa</text>
     <text x="88" y="154" text-anchor="middle">Por fora</text>
     <text x="238" y="154" text-anchor="middle">Por dentro</text>`)],
  ['ziper-invisivel', esquemaNovo('Zíper invisível', 'Fecho escondido na linha da roupa',
    'Quando fechado, o zíper parece uma costura. Os dentes aparecem na vista de dentro.',
    'Duas vistas do mesmo zíper invisível fechado. Na vista de fora aparece uma linha discreta e o puxador. Na de dentro aparecem as fitas e a linha de dentes.',
    `<rect x="35" y="39" width="104" height="88" rx="5" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <rect x="181" y="39" width="104" height="88" rx="5" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M87 48V127" stroke="${costura}" stroke-width="1.5"/>
     <path d="M83 49h8l-2 9h-4Z" fill="${destaque}"/>
     <path d="M219 43h28v69h-28Z" fill="${forro}" stroke="${destaque}" stroke-width="1.3"/>
     <path d="M233 47v64m-6-59h12m-12 7h12m-12 7h12m-12 7h12m-12 7h12m-12 7h12m-12 7h12m-12 7h12"
      stroke="${destaque}" stroke-width="1.6"/>
     <path d="M247 82h26" stroke="${destaque}" stroke-width="1.4"/>
     <text x="252" y="103" font-size="13">Dentes</text>
     <text x="87" y="153" text-anchor="middle">Por fora</text>
     <text x="233" y="153" text-anchor="middle">Por dentro</text>`)],
  ['pence', esquemaNovo('Pence', 'Uma dobra costurada que ajusta a roupa',
    'No papel, as duas linhas formam um V. Na roupa, o V fechado aproxima o tecido do corpo.',
    'À esquerda, as linhas em V do molde na cintura. À direita, uma pequena costura fecha o V e reduz a largura da cintura.',
    `<path d="M44 40H126l21 85H23Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M203 40H271l26 85H177Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M72 40L85 94 98 40Z" fill="${forro}" stroke="${destaque}" stroke-dasharray="4 3" stroke-width="2"/>
     <path d="M237 40V94" stroke="${destaque}" stroke-width="2.4"/>
     <text x="85" y="152" text-anchor="middle">V no molde</text>
     <text x="237" y="152" text-anchor="middle">Dobra costurada</text>`)],
  ['cos', esquemaNovo('Cós', 'A faixa que envolve a cintura',
    'Procure a faixa no alto da saia. Ela pode ser firme, ajustável ou levar elástico.',
    'Frente esquemática de uma saia. Uma faixa em cor contrastante percorre toda a largura no alto, na altura da cintura.',
    `<path d="M112 41H208l30 98H82Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M112 41H208l7 20H105Z" fill="${forro}" stroke="${destaque}" stroke-width="1.6"/>
     <path d="M214 50h42" stroke="${destaque}" stroke-width="1.6"/>
     <text x="261" y="55" font-size="14">Faixa</text>
     <text x="160" y="162" text-anchor="middle">Na altura da cintura</text>`)],
  ['barra', esquemaNovo('Barra', 'A beirada de baixo da roupa',
    'Na saia, é a linha que dá a volta embaixo. A posição dela define onde termina a peça.',
    'Frente esquemática de uma saia. A linha de baixo é marcada em destaque junto à faixa de acabamento.',
    `<path d="M116 34H204l35 96q-79 14-158 0Z" fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M86 117q74 13 148 0l5 13q-79 14-158 0Z" fill="${forro}" stroke="${destaque}" stroke-width="1.7"/>
     <path d="M161 146V132" stroke="${destaque}" stroke-width="1.5"/>
     <text x="160" y="166" text-anchor="middle">Onde a peça termina</text>`)],
  ['tecido-plano', esquemaExistente('Tecido plano', 'Fios que se cruzam em duas direções',
    'Veja os fios retos se cruzando. Em um retalho, compare o movimento de lado e no sentido do fio.',
    'Linhas horizontais e verticais cruzadas representam o tecido plano.', 'plano')],
  ['malha', esquemaExistente('Malha', 'Laçadas ligadas umas às outras',
    'Procure as voltas repetidas do fio. Estique um retalho delicadamente e observe se ele volta ao tamanho inicial.',
    'Colunas de laçadas entrelaçadas representam a estrutura da malha.', 'malha')],
  ['direito-avesso', esquemaExistente('Direito e avesso', 'A face de fora e a face de dentro',
    'Dobre uma ponta do tecido e compare as faces. Na roupa pronta, o direito geralmente fica para fora.',
    'Um retalho com uma ponta dobrada mostra as duas faces, marcadas como direito e avesso.', 'faces')],
  ['braguilha', esquemaNovo('Braguilha', 'A abertura da frente fica sob uma aba',
    'Compare a aba fechada com a vista aberta. Nessa construção, ela cobre o zíper ou a fileira de botões.',
    'Vista da frente de uma calça. À esquerda a aba fechada cobre o fecho. À direita a aba está afastada e o zíper aparece no centro.',
    `<path d="M48 39H122l18 88h-43l-12-16-12 16H30Z M198 39h74l18 88h-43l-12-16-12 16h-43Z"
      fill="${tecido}" stroke="${costura}" stroke-width="2"/>
     <path d="M46 51h78 M196 51h78 M85 51v60 M235 51v60" stroke="${costura}" stroke-width="1.4"/>
     <circle cx="85" cy="45" r="2.2" fill="${costura}"/>
     <path d="M101 52v29q0 13-16 16" fill="none" stroke="${destaque}" stroke-dasharray="4 3" stroke-width="2"/>
     <path d="M235 52l25 5-6 35-19 7Z" fill="${forro}" stroke="${destaque}" stroke-width="1.6"/>
     <path d="M232 52V100m-5-42h10m-10 7h10m-10 7h10m-10 7h10m-10 7h10m-10 7h10" stroke="${destaque}" stroke-width="1.2"/>
     <text x="85" y="154" text-anchor="middle">Aba fechada</text>
     <text x="235" y="154" text-anchor="middle">Zíper por baixo</text>`)],
]);

export const TERMOS_VISUAIS_ATELIE = Object.freeze([...registros.keys()]);

export function visualDeTecnica(id) {
  return registros.get(id) ?? null;
}
