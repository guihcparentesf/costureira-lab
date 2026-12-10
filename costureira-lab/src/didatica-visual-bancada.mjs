// Camada de apresentação transversal. Não altera geometria, margens ou prova.
export const CSS_BANCADA_VISUAL = `
  .gestos-curtos { margin:0; padding:0; list-style:none; counter-reset:gestos; display:grid; gap:.55rem; }
  .gestos-curtos li { counter-increment:gestos; display:flex; gap:.6rem; align-items:baseline; }
  .gestos-curtos li::before { content:counter(gestos); font-size:.9rem; font-weight:700; flex:none; display:grid; place-items:center; width:1.6rem; height:1.6rem; border-radius:50%; background:#e2ede6; color:#285649; }
  .acao-completa { font-size:.9rem; margin-top:.5rem; }
  .acao-impressa { display:none; }
  @media print { .gestos-curtos,.acao-completa { display:none; } .acao-impressa { display:block; } }
  .bancada-treino-visual { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,145px),1fr)); gap:.6rem; list-style:none; padding:0 !important; margin:.6rem 0; }
  .bancada-treino-visual li { border:1px solid var(--linha); border-radius:.5rem; background:#fcfaf3; padding:.5rem; text-align:center; }
  .bancada-treino-visual svg { width:100%; max-height:145px; display:block; }
  .bancada-treino-visual strong { display:block; font-size:.93rem; }
  .bancada-treino-visual small { display:block; color:var(--suave); line-height:1.3; }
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
      if (!caixa.hidden) artigo.querySelectorAll('.acao-completa, .como-costurar, .video-gesto').forEach(d => { d.open = true; });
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

export const HTML_TREINO_VISUAL = `<ol class="bancada-treino-visual" aria-label="Treino do primeiro ponto em três gestos">
  <li><svg viewBox="0 0 180 126" role="img" aria-label="Duas camadas de retalho sob sapatilha, máquina parada. A borda encosta na guia.">
    <rect x="20" y="10" width="140" height="105" rx="8" fill="#dce0df" stroke="#64766c"/>
    <rect x="28" y="27" width="91" height="85" rx="2" fill="#e5cfaa" stroke="#84684a"/>
    <rect x="28" y="23" width="91" height="85" rx="2" fill="#abc7b4" stroke="#315648"/>
    <path d="M119 12V115" stroke="#a45d2c" stroke-width="3"/>
    <rect x="74" y="27" width="30" height="45" rx="5" fill="#f4f5f2" stroke="#64766c" stroke-width="2"/>
    <path d="M89 16V55" stroke="#354940" stroke-width="2.5"/>
    <circle cx="89" cy="55" r="3" fill="#354940"/>
    <path d="M89 85V70" stroke="#315648" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M145 87H125l6-5m-6 5 6 5" fill="none" stroke="#a45d2c" stroke-width="2"/>
    <text x="144" y="103" text-anchor="middle" font-size="10" fill="#783d26">guia</text>
  </svg><strong>1 · Posicione</strong><small>Máquina parada. Alinhe a borda e abaixe a sapatilha.</small></li>
  <li><svg viewBox="0 0 180 126" role="img" aria-label="Tecido apoiado na mesa e avançando para trás. Mãos esquemáticas afastadas da agulha.">
    <rect x="20" y="8" width="140" height="110" rx="8" fill="#dce0df" stroke="#64766c"/>
    <rect x="26" y="13" width="98" height="103" rx="2" fill="#abc7b4" stroke="#315648"/>
    <path d="M124 10V118" stroke="#a45d2c" stroke-width="3"/>
    <rect x="75" y="25" width="28" height="43" rx="5" fill="#f4f5f2" stroke="#64766c" stroke-width="2"/>
    <path d="M89 11V54" stroke="#354940" stroke-width="2.5"/>
    <path d="M89 54V15" stroke="#315648" stroke-dasharray="3 3"/>
    <path d="M55 93V65m-7 8 7-8 7 8" fill="none" stroke="#315648" stroke-width="3"/>
    <path d="M16 110V91q0-6 6-6h6v-14q0-4 4-4t4 4v13h5V69q0-4 4-4t4 4v18h7q5 0 5 5v18zM130 111V97q0-5 5-5h5V79q0-4 4-4t4 4v12h4V78q0-4 4-4t4 4v15h4q4 0 4 5v13z" fill="#e3bd9f" stroke="#8b634c"/>
    <circle cx="124" cy="78" r="7" fill="none" stroke="#a45d2c" stroke-width="2.5"/>
  </svg><strong>2 · Conduza</strong><small>Olhe a guia. Não puxe. Retire os alfinetes antes da agulha.</small></li>
  <li><svg viewBox="0 0 180 126" role="img" aria-label="Compare uma costura paralela à borda com uma costura que se afasta.">
    <rect x="10" y="15" width="75" height="80" rx="5" fill="#abc7b4" stroke="#315648"/>
    <rect x="95" y="15" width="75" height="80" rx="5" fill="#abc7b4" stroke="#315648"/>
    <path d="M70 20V90M154 20Q133 55 154 90" stroke="#783d26" fill="none" stroke-width="2.5" stroke-dasharray="4 3"/>
    <path d="M70 30H85M70 52H85M70 76H85" stroke="#315648" stroke-width="1.5"/>
    <path d="M28 110l7 7 13-16" fill="none" stroke="#315648" stroke-width="3"/>
    <path d="M125 102l14 14m0-14-14 14" stroke="#783d26" stroke-width="3"/>
    <text x="60" y="113" text-anchor="middle" font-size="10" fill="#315648">igual</text>
    <text x="153" y="113" text-anchor="middle" font-size="10" fill="#783d26">variou</text>
  </svg><strong>3 · Confira</strong><small>Meça a margem no início, meio e fim. Examine os dois lados.</small></li>
</ol><small>Esquemas de treino, sem escala. A distância da guia é a indicada no passo da sua roupa.</small>`;
