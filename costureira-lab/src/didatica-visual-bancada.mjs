// Camada de apresentação transversal. Não altera geometria, margens ou prova.
export const CSS_BANCADA_VISUAL = `
  .bancada-progresso { display:none; align-items:center; gap:.65rem; flex-wrap:wrap; margin:.7rem 0; font-size:.9rem; }
  .bancada-ativa .bancada-progresso { display:flex; }
  .bancada-progresso progress { flex:1; min-width:7rem; height:.7rem; accent-color:var(--verde); }
  .bancada-progresso button, .bancada-confirma button, .ampliar-quadro, .bancada-zoom button {
    font:inherit; font-weight:650; border:1px solid var(--linha); border-radius:.5rem; background:#fffdf7; color:var(--verde); padding:.65rem .85rem; cursor:pointer; min-height:44px;
  }
  .bancada-progresso button { font-size:.85rem; }
  .bancada-ativa .etapa { border:1px solid var(--linha); border-radius:.8rem; background:#fffdf7; padding:clamp(.8rem,2.3vw,1.6rem); }
  .bancada-ativa .gesto.com-desenho { display:flex; flex-direction:column; max-width:none; gap:.7rem; }
  .bancada-ativa .gesto .desenho { order:-1; width:100%; max-width:none; background:#fcfaf3; }
  .bancada-ativa .gesto .desenho svg { max-height: min(65vh, 42rem); }
  .bancada-ativa .gesto .desenho figcaption { display:flex; align-items:center; justify-content:space-between; gap:.5rem; }
  .bancada-ativa .gesto .acao { max-width:75ch; font-size:clamp(1rem,2vw,1.18rem); line-height:1.45; }
  .bancada-ativa .gesto .confira { background:#eef3ed; border:1px solid #c8d4ca; border-radius:.55rem; padding:.7rem .9rem; width:100%; }
  .bancada-ativa .maquina { background:#f2f5ef; border:1px solid #c8d4ca; padding:.8rem; border-radius:.55rem; }
  .bancada-ativa .maquina .imagem-chapa svg { width:min(100%,430px); }
  .bancada-ativa .video-gesto video { width:min(100%,54rem); }
  .bancada-ativa .demonstracao { max-width:54rem; }
  .bancada-confirma { display:none; gap:.6rem; margin:1rem 0 .2rem; padding:.8rem; border-top:1px solid var(--linha); }
  .bancada-ativa .bancada-confirma { display:grid; }
  .bancada-confirma label { display:flex; gap:.65rem; align-items:flex-start; cursor:pointer; font-weight:650; }
  .bancada-confirma input { width:1.35rem; height:1.35rem; margin:.15rem 0; flex:none; accent-color:var(--verde); }
  .bancada-confirma small { color:var(--suave); }
  .bancada-ajuda { border-left:3px solid var(--verde); padding:.6rem .85rem; background:#eef3ed; }
  .bancada-ajuda[hidden], .ampliar-quadro[hidden] { display:none; }
  .bancada-ativa .trocar-etapa a { min-height:44px; padding:.65rem .8rem; border:1px solid var(--linha); border-radius:.5rem; text-decoration:none; }
  .bancada-ativa .trocar-etapa a:last-child { background:var(--verde); color:white; }
  .bancada-ativa .trocar-etapa a:last-child span { color:inherit; }
  .bancada-zoom { width:min(96vw,90rem); max-height:94dvh; padding:1rem; border:1px solid var(--linha); border-radius:.7rem; background:#fffdf7; overflow:auto; }
  .bancada-zoom::backdrop { background:rgba(20,35,29,.74); }
  .bancada-zoom .desenho { max-width:none; width:100%; margin:.75rem 0 0; }
  .bancada-zoom .desenho svg { width:100%; max-height:none; }
  .bancada-zoom .ampliar-quadro { display:none; }
  .bancada-zoom > button { position:sticky; top:0; z-index:2; }
  @media (min-width:950px) {
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) { display:grid; grid-template-columns:minmax(0,1.6fr) minmax(0,1fr); grid-template-rows:auto 1fr; align-items:start; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .desenho { grid-column:1; grid-row:1 / span 2; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .acao { grid-column:2; grid-row:1; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .confira { grid-column:2; grid-row:2; }
  }
  @media print {
    .bancada-progresso, .bancada-confirma, .ampliar-quadro, .bancada-zoom { display:none !important; }
    .bancada-ativa .etapa { border:0; padding:3mm 0; }
    .bancada-ativa .gesto.com-desenho { display:block; }
    .bancada-ativa .gesto .desenho { max-width:88mm; }
    .bancada-ativa .gesto .desenho svg { max-height:none; }
  }
`;

export const HTML_PROGRESSO_BANCADA = `<div class="bancada-progresso" aria-label="Progresso pessoal da costura">
  <progress value="0" max="1" aria-label="Etapas conferidas"></progress>
  <span data-contagem aria-live="polite"></span>
  <button type="button" data-reiniciar>Reiniciar marcações</button>
</div>`;

export const HTML_CONFIRMACAO_BANCADA = `<div class="bancada-confirma">
  <label><input type="checkbox" data-conferido> Fiz o gesto e conferi o resultado acima.</label>
  <small>Marcação pessoal: não substitui a prova no corpo nem aprova o molde.</small>
  <button type="button" data-ajuda aria-expanded="false">Não consegui fazer</button>
  <div class="bancada-ajuda" hidden role="region">
    <strong>Pare neste passo.</strong>
    <p>Compare seu tecido com o desenho e com o item Confira. Abra a ajuda ou demonstração abaixo, se houver. Se ainda não estiver certo, não corte nem apare a sobra.</p>
    <p data-ajuda-maquina hidden>Se a máquina travar, a linha embolar ou a agulha desviar, pare sem forçar o volante ou acionar o cortador. Consulte o manual antes de retomar.</p>
    <p>Se precisar de ajuda, mostre uma foto do direito e do avesso e informe o passo e a versão do molde ao Costureira Lab.</p>
  </div>
</div>`;

// O conteúdo é serializado no HTML offline; sem dependências, rede ou telemetria.
export const JS_BANCADA_VISUAL = `
(() => {
  const artigos = [...document.querySelectorAll('.etapas .etapa')];
  const painel = document.querySelector('.bancada-progresso');
  if (!artigos.length || !painel) return;
  document.documentElement.classList.add('bancada-ativa');
  // Separar projetos e revisões, inclusive se um arquivo novo substituir o antigo.
  let assinatura = 2166136261;
  const texto = artigos.map(a => a.id + ':' + a.textContent).join('|');
  for (let i = 0; i < texto.length; i++) assinatura = Math.imul(assinatura ^ texto.charCodeAt(i), 16777619);
  const chave = 'costureira-bancada-v1:' + location.pathname + ':' + (assinatura >>> 0);
  const ids = new Set(artigos.map(a => a.id));
  let marcados = new Set();
  try {
    const salvo = JSON.parse(localStorage.getItem(chave) || '[]');
    if (Array.isArray(salvo)) marcados = new Set(salvo.filter(id => ids.has(id)));
  } catch {}
  const barra = painel.querySelector('progress');
  const contagem = painel.querySelector('[data-contagem]');
  const atualizar = () => {
    barra.max = artigos.length;
    barra.value = marcados.size;
    contagem.textContent = marcados.size + ' de ' + artigos.length + ' conferidos';
    for (const artigo of artigos) artigo.querySelector('[data-conferido]').checked = marcados.has(artigo.id);
    try { localStorage.setItem(chave, JSON.stringify([...marcados])); } catch {}
  };
  for (const artigo of artigos) {
    const check = artigo.querySelector('[data-conferido]');
    check.addEventListener('change', () => {
      if (check.checked) marcados.add(artigo.id); else marcados.delete(artigo.id);
      atualizar();
    });
    const ajuda = artigo.querySelector('[data-ajuda]');
    const caixa = artigo.querySelector('.bancada-ajuda');
    const maquina = artigo.querySelector('.maquina');
    caixa.querySelector('[data-ajuda-maquina]').hidden = !maquina;
    ajuda.addEventListener('click', () => {
      caixa.hidden = !caixa.hidden;
      ajuda.setAttribute('aria-expanded', String(!caixa.hidden));
      if (!caixa.hidden) artigo.querySelectorAll('.como-costurar, .video-gesto').forEach(d => { d.open = true; });
    });
  }
  painel.querySelector('[data-reiniciar]').addEventListener('click', () => {
    if (!window.confirm('Apagar somente as marcações de conferência deste guia?')) return;
    marcados.clear(); atualizar();
  });
  atualizar();

  // Mover o próprio SVG evita IDs duplicados em gradientes e texturas.
  const dialogo = document.createElement('dialog');
  if (typeof dialogo.showModal !== 'function') return;
  dialogo.className = 'bancada-zoom';
  dialogo.setAttribute('aria-label', 'Desenho ampliado da etapa');
  const fechar = document.createElement('button');
  fechar.type = 'button'; fechar.textContent = 'Fechar ampliação';
  dialogo.append(fechar); document.body.append(dialogo);
  let original = null, marcador = null, acionador = null;
  fechar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('close', () => {
    if (original && marcador) marcador.replaceWith(original);
    acionador?.focus();
    original = marcador = acionador = null;
  });
  for (const artigo of artigos) {
    const figura = artigo.querySelector('.gesto > .desenho');
    const botao = figura?.querySelector('.ampliar-quadro');
    if (!botao) continue;
    botao.hidden = false;
    botao.addEventListener('click', () => {
      if (dialogo.open) return;
      original = figura; acionador = botao;
      marcador = document.createComment('posição do desenho');
      figura.before(marcador); dialogo.append(figura);
      dialogo.showModal(); fechar.focus();
    });
  }
  window.addEventListener('hashchange', () => { if (dialogo.open) dialogo.close(); });
})();
`;
