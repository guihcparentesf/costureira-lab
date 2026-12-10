import { planejarPesquisaConstrucao } from './v2/garments/family-research.mjs';
import { portoesTecnicosPendentes } from './v2/quality/evidence.mjs';
import {
  ACABAMENTOS_ATELIE, DIAGNOSTICOS_BANCADA, EIXOS_AMOSTRA, ESCOLA_ATELIE,
  FONTES_ATELIE, TECIDOS_ESTUDO, calcularMedidasAmostra,
} from './atelie-conteudo.mjs';
import { VIDEOS_ATELIE } from './videos-atelie-verificados.mjs';

export {
  ACABAMENTOS_ATELIE, DIAGNOSTICOS_BANCADA, ESCOLA_ATELIE, TECIDOS_ESTUDO,
  diagnosticarBancada, estudarAmostra,
} from './atelie-conteudo.mjs';

// Núcleo transversal de estudo: composição não é estrutura; observação não é aprovação.
export const FAMILIAS_ATELIE = Object.freeze([
  {id:'short',nome:'Shorts de tecido plano',estado:'motor_existente',ferramenta:'gerar_short',medidas:['cintura','quadril','coxa','gancho sentado'],tecnicas:['gancho','cós','barra']},
  {id:'kimono',nome:'Kimono-cardigã',estado:'motor_existente',ferramenta:'gerar_kimono',medidas:['busto','quadril','ombros','manga'],tecnicas:['manga plana','faixa','barra']},
  {id:'blusinha',nome:'Blusinha de tecido plano',estado:'motor_existente',ferramenta:'gerar_blusinha',medidas:['busto','ombro','cava','braço'],tecnicas:['revel','manga','botões']},
  {id:'vestido',nome:'Vestido midi de gola alta',estado:'motor_existente',ferramenta:'gerar_prova',medidas:['busto','quadril','cabeça','comprimento'],tecnicas:['gola','fenda','barra']},
  {id:'cafeta',nome:'Caftã',estado:'demonstracao',ferramenta:'gerar_cafeta_demonstracao',medidas:['busto','quadril','cabeça'],tecnicas:['revel','fenda','barra']},
  {id:'saia',nome:'Saia evasê ou franzida',estado:'pesquisa',medidas:['cintura','quadril','altura do quadril','comprimento'],tecnicas:['cós','pences','barra','fecho']},
  {id:'calca',nome:'Calça de tecido plano',estado:'pesquisa',medidas:['cintura','quadril','gancho sentado','coxa','joelho','entreperna'],tecnicas:['gancho','cós','fecho','barra']},
  {id:'camisa',nome:'Camisa',estado:'pesquisa',medidas:['busto','ombro','pescoço','cava','braço','punho'],tecnicas:['gola','carcela','punho','casas']},
  {id:'malha',nome:'Camiseta e roupas de malha',estado:'pesquisa',medidas:['busto','quadril','ombro','cava','elasticidade e recuperação'],tecnicas:['gola de malha','costura elástica','barra']},
  {id:'casaco',nome:'Casaco e blazer',estado:'pesquisa',medidas:['busto','ombro','braço','folga de camadas','comprimento'],tecnicas:['entretela','forro','gola','manga']},
  {id:'colete',nome:'Colete e top de tecido plano',estado:'pesquisa',medidas:['busto','cintura','ombros','cava','comprimento'],tecnicas:['revel','forro','pence','fecho']},
  {id:'macacao',nome:'Macacão',estado:'pesquisa',medidas:['busto','quadril','tronco total','gancho sentado','coxa'],tecnicas:['passagem','gancho','fecho','cós']},
  {id:'infantil',nome:'Roupa infantil',estado:'pesquisa',medidas:['altura','busto','cintura','quadril','mobilidade'],tecnicas:['passagem','fechos','acabamento confortável']},
]);
const ETAPAS_PESQUISA = ['Definir construção e tecido','Escolher método técnico e fontes verificadas','Implementar adaptador e reservas','Auditar geometria, anatomia, montagem e guia','Gerar somente protótipo após G0–G5','Registrar prova real antes de aprovação'];
export function planejarFamilia(id, construcao) {
  const familia = FAMILIAS_ATELIE.find(item => item.id === id);
  const pesquisaConstrucao = planejarPesquisaConstrucao(id, construcao);
  const podeGerarMolde = familia?.estado === 'motor_existente' &&
    (construcao === undefined || pesquisaConstrucao.variante?.implementada === true);
  return {
    ...(familia ?? { id, estado: 'pesquisa' }),
    podeGerarMolde,
    etapas: ETAPAS_PESQUISA,
    pesquisaConstrucao,
    aviso: podeGerarMolde
      ? 'Use o gerador e os portões da variante. Registre a prova física.'
      : 'Estudo de construção. O molde para corte aguarda validação.',
  };
}
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arte=(id)=>{
 const base='<rect x="15" y="10" width="170" height="95" rx="7" fill="#c3d6c7" stroke="#385b4a" stroke-width="2"/>';
 const d={preparo:'<rect x="35" y="25" width="130" height="62" rx="8" fill="#f7f1e4" stroke="#385b4a" stroke-width="2"/><path d="M45 38H100V69H63V92H45Z" fill="#d5d9d2" stroke="#385b4a"/><path d="M87 39V83" stroke="#385b4a" stroke-width="2"/><circle cx="139" cy="57" r="13" fill="none" stroke="#9e5335" stroke-width="3"/><path d="M132 57h14" stroke="#9e5335" stroke-width="2"/>',repuxo:'<path d="M25 45q15-18 30 0t30 0t30 0t30 0t30 0M25 70q15-18 30 0t30 0t30 0t30 0t30 0" stroke="#597f6d" fill="none" stroke-width="3"/><path d="M25 58H175" stroke="#9e5335" stroke-width="3" stroke-dasharray="4 3"/>',desvio:'<path d="M25 25H175" stroke="#385b4a" stroke-width="2"/><path d="M25 42Q95 100 175 44" stroke="#9e5335" stroke-width="3" fill="none" stroke-dasharray="5 4"/>',falha_ponto:'<path d="M25 60H55M62 60H78M108 60H125M132 60H175" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 3"/><path d="M80 79V70H105V79" stroke="#385b4a" fill="none" stroke-width="2"/>',reta:'<path d="M35 25V90M50 25V90" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 4"/><path d="M35 50H15M35 75H15" stroke="#385b4a"/>',curva:'<path d="M35 82Q45 23 97 26H150V82" fill="none" stroke="#9e5335" stroke-width="3" stroke-dasharray="5 4"/><circle cx="150" cy="26" r="6" fill="#9e5335"/>',francesa:'<path d="M35 80H105V39H140V80H170" fill="none" stroke="#385b4a" stroke-width="8"/><path d="M105 48H140M35 88H170" stroke="#9e5335" stroke-width="2" stroke-dasharray="4 3"/>',barra:'<path d="M25 68H165V86H35V77H165" fill="none" stroke="#385b4a" stroke-width="6"/><path d="M25 59H165" stroke="#9e5335" stroke-dasharray="5 4" stroke-width="2"/>',falhas:'<path d="M45 50q20-40 35 8t30 0t30 0M45 75q35-45 48 0t45-8" fill="none" stroke="#9e5335" stroke-width="3"/><circle cx="165" cy="28" r="12" fill="#9e5335"/><path d="M159 22l12 12m0-12-12 12" stroke="white" stroke-width="2"/>',plano:'<path d="M30 20V95M50 20V95M70 20V95M90 20V95M110 20V95M130 20V95M150 20V95M170 20V95M20 30H180M20 50H180M20 70H180M20 90H180" stroke="#6d9680" stroke-width="3"/>',malha:'<path d="M30 25q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40q-15 24 0 40t20-40" fill="none" stroke="#385b4a" stroke-width="3"/>',medir:'<path d="M25 80H175M25 72V88M175 72V88" stroke="#9e5335" stroke-width="3"/><path d="M50 74v12m25-12v12m25-12v12m25-12v12m25-12v12" stroke="#385b4a"/><text x="100" y="55" text-anchor="middle" font-size="20" fill="#385b4a">cm</text>'};
 return '<svg viewBox="0 0 200 115" role="img" aria-label="'+e(NOMES_ESQUEMA[id] || 'Retalho')+'">'+base+(ARTE_COMPLEMENTAR[id] || d[id] || d.medir)+'</svg>';
};
const ARTE_COMPLEMENTAR = {
  francesa: '<path d="M32 80H87Q91 77 91 70V58Q91 45 102 45Q113 45 113 58V70Q113 77 117 80H167" fill="none" stroke="#4c745d" stroke-width="5"/><path d="M97 75V60m10 15V60" stroke="#997152" stroke-width="3"/><path d="M84 70h36" stroke="#983e2e" stroke-width="2" stroke-dasharray="3 2"/><path d="M108 60l17-13h38" stroke="#75533e" fill="none"/><g font-size="10" fill="#263e31"><text x="31" y="35">Avesso</text><text x="123" y="41">Borda embutida</text><text x="31" y="96">Direito</text></g>',
  barra: '<path d="M28 55H161Q173 55 173 67Q173 79 161 79H66Q58 79 58 73Q58 67 66 67H133" fill="none" stroke="#4c745d" stroke-width="5" stroke-linejoin="round"/><path d="M74 48v38" stroke="#983e2e" stroke-width="2" stroke-dasharray="3 2"/><path d="M133 67l9 24h19" stroke="#75533e" fill="none"/><g font-size="10" fill="#263e31"><text x="29" y="44">Direito</text><text x="28" y="94">Avesso</text><text x="99" y="102">Borda embutida</text></g>',

  faces: '<path d="M33 34h103l32 50H64Z" fill="#4d8069"/><path d="M33 34L65 84h44L77 34Z" fill="#e0ebdf"/><path d="M65 84l49 2" stroke="#75482f" stroke-width="2"/><g font-size="11" font-weight="bold"><text x="44" y="26">Avesso</text><text x="97" y="66" fill="#fff">Direito</text></g>',
  ziguezague: '<path d="M25 58H159" stroke="#476d59" stroke-width="16"/><path d="M32 48l9 20 9-20 9 20 9-20 9 20 9-20 9 20 9-20 9 20 9-20 9 20 9-20" stroke="#9a4833" stroke-width="2" fill="none"/><text x="170" y="62" font-size="10" text-anchor="end">Borda</text>',
  hongkong: '<path d="M30 58H143" stroke="#5d836a" stroke-width="15"/><path d="M111 48h33q22 10 0 20h-46" stroke="#a4573e" stroke-width="5" fill="none"/><text x="158" y="38" font-size="11" text-anchor="middle">Viés</text>',
  revel: '<path d="M28 49h132q20 0 6 12H89" fill="none" stroke="#5d836a" stroke-width="7"/><path d="M93 75h60q22-5 20-18" fill="none" stroke="#b77e56" stroke-width="7"/><path d="M124 55v28" stroke="#983e2e" stroke-width="2" stroke-dasharray="3 2"/><g font-size="11"><text x="45" y="39">Corpo livre</text><text x="99" y="96">Revel + margens</text></g>',
  ziper: '<path d="M30 33H87V84H30ZM170 33H113V84H170Z" fill="#5d836a"/><path d="M93 35h14v47H93Z" fill="#c19170"/><path d="M93 39h14m-14 7h14m-14 7h14m-14 7h14m-14 7h14m-14 7h14" stroke="#78442d" stroke-width="2"/><path d="M99 70l-5 18h12l-5-18Z" fill="#b85e36"/>',
  ponto_regular: '<path d="M27 60H175" stroke="#385b4a" stroke-width="3" stroke-dasharray="6 5"/>',
  camadas: '<path d="M30 32H158V67H30Z" fill="#e1ebe0" stroke="#385b4a" stroke-width="2"/><path d="M30 49H172V82H30Z" fill="#769e85" stroke="#385b4a" stroke-width="2"/><path d="M158 32v50M172 36v47" stroke="#9e5335" stroke-width="3" stroke-dasharray="3 3"/>',
  quebra_linha: '<path d="M25 59H79l5 5 8-9M111 57l6 8 6-6h52M78 60l10-8M117 65l-10 5" fill="none" stroke="#9e5335" stroke-width="2"/>',
  eixos: '<rect x="44" y="21" width="112" height="74" fill="#dae7dc" stroke="#5c7c67" stroke-width="2"/><path d="M50 23v70m100-70v70" stroke="#7e9b85" stroke-width="3" stroke-dasharray="2 3"/><path d="M66 44h72m-66-5-6 5 6 5m60-10 6 5-6 5M67 56v29m-5-22 5-7 5 7m-10 15 5 7 5-7" fill="none" stroke="#355d48" stroke-width="2"/><text x="102" y="38" text-anchor="middle" font-size="11">Largura</text><text x="77" y="74" font-size="11">Comprimento</text>',
};

const NOMES_ESQUEMA = {
  faces: 'Duas faces do tecido sobrepostas', preparo: 'Máquina com agulha e volante',
  reta: 'Linha da costura paralela à borda', curva: 'Curva e canto marcados no retalho',
  francesa: 'Bordas cruas embutidas na costura francesa', barra: 'Três camadas na barra dupla',
  falhas: 'Laçadas no ponto', repuxo: 'Ondas em torno da linha de costura',
  desvio: 'Linha de pontos curva diante de borda reta', falha_ponto: 'Trecho sem pontos',
  ponto_regular: 'Linha reta de pontos regulares', camadas: 'Pontas em posições diferentes',
  quebra_linha: 'Linha partida em duas pontas', eixos: 'Largura atravessa a ourela. Comprimento segue a ourela.',
  ziguezague: 'Zigue-zague junto à margem', hongkong: 'Viés em torno da borda da margem',
  revel: 'O ponto atravessa o revel e as margens e deixa o corpo livre',
  ziper: 'Fitas do zíper e espiral alinhadas às peças',
};

const CAMPOS_AMOSTRA = [
  ['antesCm', 'Antes do cuidado'],
  ['depoisCm', 'Depois do cuidado'],
  ['repousoCm', 'Em repouso'],
  ['esticadoCm', 'Ao esticar'],
  ['recuperadoCm', 'Depois de soltar'],
];

const ROTULOS_ESTRUTURA = { plano: 'Tecido plano', malha: 'Malha', confirmar: 'Confira a estrutura' };
const VIDEOS_ESCOLA = { preparo: ['preparo_ponto'], reta: ['reta'] };
const VIDEOS_ACABAMENTOS = { francesa: ['francesa_inicio', 'francesa_fechar'], 'barra-dupla': ['barra_vincar', 'barra_costurar'] };
const ESTADOS_FAMILIA = {
  motor_existente: 'Motor existente · prova necessária',
  demonstracao: 'Demonstração · não cortar',
  pesquisa: 'Em estudo · sem molde liberado',
};

function fonteHtml(fonte) {
  if (!fonte) return '';
  return '<p class="atelie-fonte"><a href="' + e(fonte.url) + '" target="_blank" rel="noopener noreferrer">'
    + e(fonte.nome) + '</a></p>';
}

function videosHtml(chaves = []) {
  const videos = chaves.map(chave => VIDEOS_ATELIE[chave]).filter(Boolean);
  if (!videos.length) return '';
  return '<ul class="atelie-videos">' + videos.map(video =>
    '<li><a href="' + e(video.url) + '" target="_blank" rel="noopener noreferrer">'
      + '▶ ' + e(video.titulo) + ' <span>' + e(video.tempo) + '</span></a>'
      + '<small>' + e(video.observar) + ' · ' + e(video.canal) + ' · ' + e(video.idioma) + '</small>'
      + '<small>' + e(video.escopo) + '</small></li>'
  ).join('') + '</ul>';
}

function listaGestos(gestos) {
  return '<ol>' + gestos.map(gesto => '<li>' + e(gesto) + '</li>').join('') + '</ol>';
}

function resultadoHtml(confira) {
  return '<p class="atelie-confira"><strong>Confira</strong> ' + e(confira) + '</p>';
}

function renderizarLaboratorio() {
  const paineis = Object.entries(EIXOS_AMOSTRA).map(([id, nome]) =>
    '<fieldset data-amostra-eixo="' + id + '"><legend>' + nome + '</legend>'
      + '<div class="atelie-inputs">' + CAMPOS_AMOSTRA.map(([campo, rotulo]) =>
        '<label>' + rotulo + ' (cm)<input type="number" inputmode="decimal" min="0.1" step="any" data-amostra="' + campo + '"></label>'
      ).join('') + '</div>'
      + '<output data-amostra-resultado aria-live="polite">Preencha as medidas da sua amostra.</output></fieldset>'
  );
  return '<div class="atelie-amostra"><div class="atelie-amostra-intro">' + arte('eixos')
    + '<div><h3>Laboratório do retalho</h3>'
    + '<p>Marque dois trechos com a régua. Meça ao longo da ourela e de um lado ao outro.</p>'
    + '<p>Use o cuidado previsto na etiqueta. Para medir elasticidade, estique até a primeira resistência e solte.</p></div></div>'
    + '<div class="atelie-eixos">' + paineis.join('') + '</div>'
    + '<p class="atelie-nota">Teste também desfiamento, transparência, ferro e ponto. Leve o resultado ao briefing.</p>'
    + fonteHtml(FONTES_ATELIE.recuperacao) + '</div>';
}

function renderizarTecido(tecido) {
  return '<article class="atelie-tecido"><div class="atelie-textura atelie-textura--' + e(tecido.trama) + '" aria-hidden="true"></div>'
    + '<small>' + ROTULOS_ESTRUTURA[tecido.estrutura] + '</small><h3>' + e(tecido.nome) + '</h3>'
    + '<p>' + e(tecido.perfil) + '</p>'
    + '<details><summary>Teste no retalho</summary><p>' + e(tecido.ensaio) + '</p><p>' + e(tecido.cuidado) + '</p>'
    + '<p><strong>Agulha inicial</strong> ' + e(tecido.agulha) + '</p>'
    + '<p><strong>Onde explorar</strong> ' + e(tecido.usos) + '</p></details></article>';
}

function renderizarEscola(aula) {
  return '<article>' + arte(aula.icone) + '<h3>' + e(aula.nome) + '</h3>' + listaGestos(aula.gestos)
    + resultadoHtml(aula.confira) + videosHtml(VIDEOS_ESCOLA[aula.id]) + fonteHtml(aula.fonte) + '</article>';
}

function renderizarAcabamento(item) {
  return '<article>' + arte(item.figura) + '<small>' + e(item.parte) + '</small><h3>' + e(item.nome) + '</h3>'
    + '<p>' + e(item.escolha) + '</p><details><summary>Treine o acabamento</summary>' + listaGestos(item.gestos)
    + resultadoHtml(item.confira) + '<p>' + e(item.limite) + '</p>'
    + videosHtml(VIDEOS_ACABAMENTOS[item.id]) + fonteHtml(item.fonte) + '</details></article>';
}

function renderizarDiagnostico(item) {
  const referencia = ['laco', 'repuxo', 'desvio', 'falha_ponto', 'quebra_linha'].includes(item.id)
    ? '<figure>' + arte('ponto_regular') + '<figcaption>Ponto regular</figcaption></figure>'
    : '';
  return '<article><div class="atelie-comparacao">' + referencia
    + '<figure>' + arte(item.icone) + '<figcaption>Sintoma</figcaption></figure></div>'
    + '<h3>' + e(item.nome) + '</h3><p>' + e(item.observe) + '</p>'
    + '<details><summary>Faça um teste</summary><p>' + e(item.teste) + '</p>'
    + resultadoHtml(item.confira) + '<p>' + e(item.limite) + '</p>'
    + '<strong>Possíveis causas</strong><ul>' + item.hipoteses.map(hipotese => '<li>' + e(hipotese) + '</li>').join('')
    + '</ul></details></article>';
}

function renderizarFamilia(familia) {
  const { variantes } = planejarPesquisaConstrucao(familia.id);
  const construcoes = variantes.length
    ? '<details><summary>Construções</summary><ul>' + variantes.map(variante =>
      '<li>' + e(variante.nome) + ' <small>' + (variante.implementada ? 'Motor existente' : 'Em estudo') + '</small></li>'
    ).join('') + '</ul></details>'
    : '';
  return '<article><h3>' + e(familia.nome) + '</h3><small>' + ESTADOS_FAMILIA[familia.estado]
    + '</small><p>' + e(familia.tecnicas.join(' · ')) + '</p>' + construcoes + '</article>';
}

export function renderizarAtelieVisual(tecido = '', { linkAcervo } = {}) {
  return '<section class="atelie-estudo" aria-labelledby="atelie-titulo">'
    + '<h2 id="atelie-titulo">Estude antes de cortar</h2>'
    + (linkAcervo ? '<p><a href="' + e(linkAcervo) + '">Explore o acervo FreeSewing →</a></p>' : '')
    + '<details open><summary>Comece aqui · Escola de costura</summary>'
    + '<div class="atelie-grid">' + ESCOLA_ATELIE.map(renderizarEscola).join('') + '</div></details>'
    + '<details><summary>Biblioteca de tecidos' + (tecido ? ' · ' + e(tecido) : '') + '</summary>'
    + renderizarLaboratorio() + '<h3>Observe a amostra</h3>'
    + '<p class="atelie-nota">As texturas são esquemáticas. Confirme a fibra na etiqueta e a estrutura na amostra.</p>'
    + '<div class="atelie-grid">' + TECIDOS_ESTUDO.map(renderizarTecido).join('') + '</div>'
    + fonteHtml(FONTES_ATELIE.agulhas) + '</details>'
    + '<details><summary>Enciclopédia de acabamentos</summary>'
    + '<div class="atelie-grid">' + ACABAMENTOS_ATELIE.map(renderizarAcabamento).join('') + '</div></details>'
    + '<details><summary>Algo deu errado? · diagnóstico visual</summary>'
    + '<div class="atelie-grid">' + DIAGNOSTICOS_BANCADA.map(renderizarDiagnostico).join('') + '</div>'
    + '<p class="atelie-nota">Examine o direito e o avesso. O resultado do teste ajuda a investigar a causa.</p>'
    + fonteHtml(FONTES_ATELIE.singer) + '</details>'
    + '<details><summary>Novas peças · catálogo de estudo</summary><div class="atelie-familias">'
    + FAMILIAS_ATELIE.map(renderizarFamilia).join('') + '</div></details></section>';
}

export const CSS_ATELIE_VISUAL = `
.atelie-estudo{margin:1.2rem 0 2rem}
.atelie-estudo details{border:1px solid var(--linha);border-radius:.65rem;background:#fffdf7;padding:.6rem 1rem;margin:.75rem 0}
.atelie-estudo summary{cursor:pointer;min-block-size:44px;align-content:center}
.atelie-grid,.atelie-familias{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16rem),1fr));gap:.8rem;margin:.65rem 0}
.atelie-grid article,.atelie-familias article{border:1px solid var(--linha);border-radius:.5rem;padding:.7rem;min-width:0}
.atelie-grid svg,.atelie-amostra svg{width:100%;max-height:140px;display:block}
.atelie-grid h3,.atelie-familias h3{font-size:1.05rem;margin:.3rem 0}
.atelie-grid p,.atelie-grid li,.atelie-familias p{font-size:.9rem;line-height:1.45}
.atelie-grid ol,.atelie-grid ul{padding-left:1.2rem}
.atelie-grid small,.atelie-familias small,.atelie-nota,.atelie-fonte{color:var(--suave);font-size:.85rem}
.atelie-confira{background:#eef3ed;padding:.4rem .6rem;border-radius:.3rem}
.atelie-confira strong{display:block}
.atelie-comparacao{display:flex;gap:.35rem}
.atelie-comparacao figure{min-width:0;flex:1;margin:0}
.atelie-comparacao figcaption{margin-top:.1rem;font-size:.75rem;text-align:center}
.atelie-amostra{border-bottom:1px solid var(--linha);padding:.6rem 0 1rem;margin-bottom:1rem}
.atelie-amostra-intro{display:grid;grid-template-columns:minmax(9rem,15rem) 1fr;gap:1rem;align-items:center}
.atelie-amostra-intro h3,.atelie-amostra-intro p{margin:.3rem 0}
.atelie-eixos,.atelie-inputs{display:grid;gap:.5rem}
.atelie-eixos{grid-template-columns:repeat(auto-fit,minmax(min(100%,21rem),1fr));margin-top:.65rem}
.atelie-eixos fieldset{min-width:0;border:1px solid var(--linha);border-radius:.55rem;padding:.55rem;margin:0}
.atelie-eixos legend{font-weight:650;padding:0 .3rem}
.atelie-inputs{grid-template-columns:repeat(auto-fit,minmax(min(100%,8rem),1fr))}
.atelie-inputs label{font-size:.85rem;display:grid;gap:.25rem}
.atelie-inputs input{width:100%;box-sizing:border-box;min-height:44px;border:1px solid #a4b2a9;border-radius:.3rem;padding:.5rem;color:inherit;background:#fff;font:inherit}
.atelie-amostra output{display:block;padding:.7rem;margin-top:.6rem;background:#eef3ed;border-radius:.3rem;font-weight:650}
.atelie-videos{list-style:none;padding-left:0!important}
.atelie-videos li{margin:.5rem 0;border-block-start:1px solid var(--linha);padding:.4rem 0}
.atelie-videos a{display:inline-block;padding:.3rem 0;font-weight:650}
.atelie-videos span,.atelie-videos small{display:inline-block;margin-inline-start:.2rem}
.atelie-textura{height:5.5rem;border-radius:.3rem;margin-bottom:.45rem;background-color:#75917f}
.atelie-textura--tricoline,.atelie-textura--linho,.atelie-textura--organza,.atelie-textura--musseline{background-image:repeating-linear-gradient(90deg,#fff3 0 1px,transparent 1px 5px),repeating-linear-gradient(0deg,#322a2a22 0 1px,transparent 1px 5px)}
.atelie-textura--linho{background-color:#c6a783;background-size:11px 17px}
.atelie-textura--organza{background-color:#cfbad0;opacity:.65}
.atelie-textura--musseline{background-color:#adc1c0;opacity:.75;background-size:4px 4px}
.atelie-textura--crepe,.atelie-textura--moletom,.atelie-textura--la{background-image:radial-gradient(ellipse at 25% 45%,#fff4 1px,#0002 2px,transparent 3px);background-size:8px 7px;background-color:#987e81}
.atelie-textura--la{background-color:#6d6863}
.atelie-textura--moletom{background-color:#929da5;background-size:5px 5px}
.atelie-textura--sarja,.atelie-textura--jeans{background-image:repeating-linear-gradient(135deg,#fff3 0 1px,transparent 1px 4px);background-color:#a38a61}
.atelie-textura--jeans{background-color:#58778f}
.atelie-textura--cetim,.atelie-textura--viscose{background-image:linear-gradient(145deg,transparent 12%,#fff6 35%,#0002 64%,#fff5 85%);background-color:#976d7c}
.atelie-textura--viscose{background-color:#8195a3;background-image:linear-gradient(155deg,transparent 12%,#fff3 35%,#0002 64%,#fff3 85%)}
.atelie-textura--malha{background-image:repeating-linear-gradient(90deg,#fff4 0 2px,#0002 4px 5px);background-color:#a46a5a}
@media(max-width:520px){.atelie-amostra-intro{grid-template-columns:1fr;gap:.25rem}.atelie-amostra-intro svg{max-height:120px}}
@media print{.atelie-estudo{display:none}}
`;

export const JS_ATELIE_VISUAL = `
(() => {
  const calcular = ${calcularMedidasAmostra.toString()};
  const formatar = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
  for (const painel of document.querySelectorAll('[data-amostra-eixo]')) {
    const campos = [...painel.querySelectorAll('[data-amostra]')];
    const resultado = painel.querySelector('[data-amostra-resultado]');
    const atualizar = () => {
      const medidas = Object.fromEntries(campos.map(campo => [campo.dataset.amostra, campo.valueAsNumber]));
      const { encolhimentoPct, elasticidadePct, deformacaoResidualPct, erros } = calcular(medidas);
      const observacoes = [
        ['Encolhimento', encolhimentoPct],
        ['Elasticidade', elasticidadePct],
        ['Deformação residual', deformacaoResidualPct],
      ].filter(([, valor]) => valor !== null).map(([rotulo, valor]) =>
        rotulo + ' ' + formatar.format(valor / 100) + (rotulo === 'Encolhimento' && valor < 0 ? ' (aumento)' : '')
      );
      resultado.textContent = [...observacoes, ...erros].join(' · ') || 'Preencha as medidas da sua amostra.';
    };
    painel.addEventListener('input', atualizar);
    atualizar();
  }
})();
`;

/** Triagem para planejar protótipos. O adaptador executa os portões na geração. */
export function avaliarProntidaoNovaFamilia({
  id, construcao, metodoVerificado = false, adaptadorImplementado = false,
  auditorIndependente = false, guiaRevisado = false, perfilTextilConfirmado = false, gates = [],
} = {}) {
  const familia = planejarFamilia(id, construcao);
  const pendencias = [];
  if (construcao !== undefined && !familia.pesquisaConstrucao.variante) {
    pendencias.push('Identifique a construção e registre seus requisitos.');
  }
  if (!metodoVerificado) pendencias.push('Método e fonte técnica aplicáveis.');
  if (!adaptadorImplementado) pendencias.push('Adaptador da construção com reservas e grafo de operações.');
  if (!auditorIndependente) pendencias.push('Auditoria independente dos contornos e da anatomia.');
  if (!guiaRevisado) pendencias.push('Guia visual revisado por operação e coerente com PDF.');
  if (!perfilTextilConfirmado) pendencias.push('Perfil têxtil confirmado por amostra.');
  pendencias.push(...portoesTecnicosPendentes(gates));
  return {
    familia: familia.id, estado: familia.estado, pendencias,
    prontoParaRevisaoDePrototipo: pendencias.length === 0,
    aprovaCorte: false, aprovacaoFisica: false,
    aviso: 'O gerador da variante ainda precisa executar e registrar os próprios portões.',
  };
}
