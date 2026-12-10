import { CATALOGO_FREESEWING, FONTE_CATALOGO_FREESEWING, GRUPOS_CATALOGO_FREESEWING, VERSAO_FREESEWING } from './catalogo.mjs';
import { consultarModeloFreeSewing, gerarPreviaFreeSewing } from './previa.mjs';
import { CSS_BANCADA_EDITORIAL } from '../../bancada-editorial.mjs';

const escapar = valor => String(valor).replace(/[&<>"]/g, letra => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;',
})[letra]);

const nomesMedidas = {
  ankle: 'Contorno do tornozelo', biceps: 'Contorno do braço', bustFront: 'Busto pela frente',
  bustPointToUnderbust: 'Do ponto do busto à linha abaixo do busto', bustSpan: 'Distância entre os pontos do busto',
  chest: 'Contorno do tórax', crossSeam: 'Comprimento total do gancho', crossSeamFront: 'Comprimento do gancho na frente',
  crotchDepth: 'Altura do gancho', head: 'Contorno da cabeça', heel: 'Contorno pelo calcanhar', highBust: 'Contorno acima do busto',
  highBustFront: 'Medida acima do busto, pela frente', hips: 'Quadril superior', hpsToBust: 'Do ponto alto do ombro ao busto',
  hpsToWaistBack: 'Do ponto alto do ombro à cintura pelas costas', hpsToWaistFront: 'Do ponto alto do ombro à cintura pela frente',
  inseam: 'Entreperna', knee: 'Contorno do joelho', neck: 'Contorno do pescoço', seat: 'Quadril na maior projeção',
  seatBack: 'Quadril na maior projeção pelas costas', shoulderSlope: 'Inclinação do ombro', shoulderToElbow: 'Ombro ao cotovelo',
  shoulderToShoulder: 'De ombro a ombro', shoulderToWrist: 'Ombro ao punho', underbust: 'Contorno abaixo do busto',
  upperLeg: 'Contorno da coxa', waist: 'Contorno da cintura', waistBack: 'Cintura pelas costas', waistToArmpit: 'Cintura à axila',
  waistToFloor: 'Cintura ao chão', waistToHips: 'Cintura ao quadril superior', waistToKnee: 'Cintura ao joelho',
  waistToSeat: 'Cintura ao quadril na maior projeção', waistToUnderbust: 'Cintura à linha abaixo do busto',
  waistToUpperLeg: 'Cintura à parte alta da coxa', wrist: 'Contorno do punho',
};

function listaMedidas(medidas) {
  if (!medidas.length) return '<p>Sem medida corporal obrigatória.</p>';
  return '<ul class="medidas-projeto">' + medidas.map(chave =>
    '<li><a href="https://freesewing.eu/docs/measurements/' + encodeURIComponent(chave.toLowerCase()) +
    '/" target="_blank" rel="noopener noreferrer">' + escapar(nomesMedidas[chave] ?? chave) + '</a></li>').join('') + '</ul>';
}

function ficha(modelo) {
  const { id, nome, descricao, grupo, rotuloGrupo, url, permitePrevia, medidasObrigatorias, componentes } = modelo;
  let visual = '<div class="componentes"><ul>' + componentes.map(item => '<li>' + escapar(item) + '</li>').join('') + '</ul></div>';
  if (permitePrevia) {
    const previa = gerarPreviaFreeSewing({ id });
    const imagem = 'data:image/svg+xml;base64,' + Buffer.from(previa.svg).toString('base64');
    visual = '<button type="button" class="ver-prancha" aria-label="Ampliar a prévia de ' + escapar(nome) + '" data-ampliar>' +
      '<img src="' + imagem + '" loading="lazy" decoding="async" width="640" height="480" alt="Contornos de ' + escapar(nome) + '"></button>';
  }
  return '<article id="' + escapar(id) + '" data-projeto data-grupo="' + escapar(grupo) + '" data-busca="' +
    escapar([id, nome, descricao, rotuloGrupo].join(' ')) + '">' + visual +
    '<div class="ficha"><small>' + escapar(rotuloGrupo) + '</small><h2>' + escapar(nome) + '</h2><p>' + escapar(descricao) + '</p>' +
    (permitePrevia
      ? '<details><summary>Medidas exigidas</summary>' + listaMedidas(medidasObrigatorias) + '</details>'
      : '<p>Componentes para encaixar em um projeto hospedeiro.</p>') +
    '<a href="' + escapar(url) + '" target="_blank" rel="noopener noreferrer">Documentação do projeto ↗</a></div></article>';
}

export function renderizarAcervoFreeSewing() {
  const total = CATALOGO_FREESEWING.length;
  const opcoes = Object.entries(GRUPOS_CATALOGO_FREESEWING).map(([id, rotulo]) =>
    '<option value="' + escapar(id) + '">' + escapar(rotulo) + '</option>').join('');
  const fichas = CATALOGO_FREESEWING.map(item => ficha(consultarModeloFreeSewing(item.id))).join('\n');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Acervo FreeSewing · Costureira Lab</title>
<style>
  :root { --papel:#f4f0e7; --folha:#fffdf8; --tinta:#262e27; --suave:#4f5c51; --verde:#2c5543; --linha:#d7d1c2; }
  * { box-sizing:border-box; }
  body { margin:0; background:var(--papel); color:var(--tinta); font:1rem/1.55 "Segoe UI",system-ui,sans-serif; }
  a { color:var(--verde); text-underline-offset:.18em; }
  main { margin-inline:auto; }
  :is(a,button,summary,input,select):focus-visible { outline:3px solid #a05232; outline-offset:3px; }
  header { padding:clamp(1.1rem,4vw,2.8rem); background:#e8ede2; border:1px solid #d6ddcf; border-radius:1.15rem; }
  header h1 { margin:.12em 0 .15em; font:clamp(2.75rem,8vw,5.7rem)/.95 Georgia,serif; letter-spacing:-.065em; }
  header p { max-width:60ch; margin-block:.75rem; }
  header a { display:inline-block; padding:.45rem 0; font-weight:650; }
  .filtros { display:grid; grid-template-columns:minmax(0,1.3fr) minmax(0,1fr); gap:.8rem; margin:1.5rem 0 .6rem; max-width:48rem; }
  label { display:grid; gap:.3rem; font-weight:650; }
  input,select { color:var(--tinta); background:var(--folha); padding:.6rem; width:100%; min-height:44px; border:1px solid #a2a99d; border-radius:.45rem; font:inherit; }
  #total { min-height:1.6rem; color:var(--suave); }
  .projetos { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr)); gap:1rem; align-items:stretch; }
  article { min-width:0; border:1px solid var(--linha); border-radius:.8rem; overflow:hidden; background:var(--folha); scroll-margin-top:1rem; }
  article:target { outline:3px solid var(--verde); outline-offset:2px; }
  .ver-prancha { display:block; width:100%; padding:0; border:0; background:none; cursor:zoom-in; border-bottom:1px solid var(--linha); }
  .ver-prancha:focus-visible { outline-offset:-4px; }
  img { display:block; max-width:100%; height:auto; }
  .ver-prancha img { width:100%; }
  .ficha { padding:.8rem 1rem 1rem; }
  .ficha h2 { margin:.1em 0; font:1.7rem/1.2 Georgia,serif; }
  .ficha p { margin:.3rem 0 .8rem; }
  .ficha details { border-top:1px solid var(--linha); }
  summary, .ficha a { font-weight:650; color:var(--verde); min-height:44px; display:list-item; cursor:pointer; padding:.65rem 0; }
  .ficha a { display:inline-block; }
  .medidas-projeto { margin:0; padding-left:1.15rem; }
  .medidas-projeto a { min-height:0; padding:.25rem 0; font-weight:500; }
  .componentes { min-height:12rem; padding:.6rem 1rem; background:#e8ede2; overflow-wrap:anywhere; }
  .componentes ul { padding-left:1.2rem; columns:2; font-size:.85rem; }
  dialog { width:min(60rem,96vw); max-height:94dvh; border:1px solid var(--linha); padding:1rem; border-radius:.8rem; background:var(--folha); }
  dialog::backdrop { background:#16251ec5; }
  dialog img { width:100%; max-height:75dvh; object-fit:contain; }
  dialog button { min-height:44px; padding:0 .8rem; margin-bottom:.6rem; background:var(--verde); color:white; border:0; border-radius:.45rem; font:inherit; cursor:pointer; }
  footer { margin-top:1.4rem; color:var(--suave); }
  @media(max-width:480px) { .filtros { grid-template-columns:1fr; } }
${CSS_BANCADA_EDITORIAL}
</style>
</head>
<body>
<main>
  <header>
    <span>Costureira Lab</span>
    <h1>Acervo FreeSewing</h1>
    <p>${total} projetos da coleção ${VERSAO_FREESEWING}. Explore as peças e as medidas de cada construção.</p>
    <p>Prévias com medidas fictícias · sem escala para corte.</p>
    <a href="./saia-ficticia-visual.html#estudo-sarah">Veja o bloco Sarah aplicado à Saia Jardim →</a>
  </header>
  <form class="filtros" role="search" aria-label="Filtrar projetos">
    <label>Buscar projeto <input type="search" id="busca" placeholder="Ex.: camisa, calça ou Sarah"></label>
    <label>Grupo <select id="grupo"><option value="">Todos os grupos</option>${opcoes}</select></label>
  </form>
  <p id="total" role="status">${total} projetos</p>
  <div class="projetos">${fichas}</div>
  <footer><p>Catálogo de origem, autoria e instruções. <a href="${FONTE_CATALOGO_FREESEWING}" rel="noopener noreferrer">FreeSewing</a></p></footer>
</main>
<dialog aria-label="Prévia geométrica ampliada"><form method="dialog"><button>Fechar ampliação</button></form><img alt=""></dialog>
<script>
  const busca = document.querySelector('#busca');
  const grupo = document.querySelector('#grupo');
  const projetos = [...document.querySelectorAll('[data-projeto]')];
  const contar = document.querySelector('#total');
  const normalizar = texto => texto.normalize('NFD').replace(/\\p{M}/gu, '').toLocaleLowerCase('pt-BR');
  function filtrar() {
    const termos = normalizar(busca.value).trim().split(/\\s+/).filter(Boolean);
    let total = 0;
    for (const projeto of projetos) {
      const alvo = normalizar(projeto.dataset.busca);
      projeto.hidden = (grupo.value !== '' && grupo.value !== projeto.dataset.grupo) || !termos.every(termo => alvo.includes(termo));
      if (!projeto.hidden) total++;
    }
    contar.textContent = total === 0 ? 'Nenhum projeto encontrado.' : total + (total === 1 ? ' projeto' : ' projetos');
  }
  busca.addEventListener('input', filtrar);
  grupo.addEventListener('change', filtrar);
  busca.form.addEventListener('submit', evento => evento.preventDefault());
  const dialogo = document.querySelector('dialog');
  const ampliada = dialogo.querySelector('img');
  document.querySelector('.projetos').addEventListener('click', evento => {
    const original = evento.target.closest('[data-ampliar]')?.querySelector('img');
    if (!original || typeof dialogo.showModal !== 'function') return;
    ampliada.src = original.src;
    ampliada.alt = original.alt;
    dialogo.showModal();
  });
  filtrar();
</script>
</body>
</html>
`;
}
