import { renderizarEsquemaAtelie as arte } from './esquemas-atelie.mjs';
import { visualDeTecnica } from './termos-visuais-atelie.mjs';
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
  const visual = visualDeTecnica(item.id);
  return '<article>' + visual.svg + '<h3>' + e(visual.rotuloEmLinguagemComum) + '</h3><small>' + e(item.nome) + '</small>'
    + '<p>' + e(visual.observe) + '</p><details><summary>Treine o acabamento</summary><p>' + e(item.escolha) + '</p>' + listaGestos(item.gestos)
    + resultadoHtml(item.confira) + '<p>' + e(item.limite) + '</p>'
    + videosHtml(VIDEOS_ACABAMENTOS[item.id]) + fonteHtml(item.fonte) + '</details></article>';
}

function renderizarTermo(id) {
  const { svg, termo, rotuloEmLinguagemComum, observe } = visualDeTecnica(id);
  return '<article>' + svg + '<h3>' + e(rotuloEmLinguagemComum) + '</h3><small>' + e(termo) + '</small><p>'
    + e(observe) + '</p></article>';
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
    + '<details><summary>Veja os detalhes da roupa</summary><div class="atelie-grid">'
    + ['pence', 'cos', 'barra', 'braguilha', 'costura_elastica'].map(renderizarTermo).join('') + '</div></details>'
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
