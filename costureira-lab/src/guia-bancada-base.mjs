import { renderizarAtelieVisual, CSS_ATELIE_VISUAL, JS_ATELIE_VISUAL } from './atelie-visual.mjs';
import { CSS_BANCADA_EDITORIAL } from './bancada-editorial.mjs';
import { CSS_BANCADA_VISUAL, HTML_PROGRESSO_BANCADA, HTML_CONFIRMACAO_BANCADA, HTML_TREINO_VISUAL, JS_BANCADA_VISUAL } from './didatica-visual-bancada.mjs';
import { guiaDeLinhasDoMolde } from './v2/pedagogy/linhas-molde.mjs';
import { identificarPerfilTecido, descreverTecidoParaBancada } from './tecidos.mjs';
import { caixa, d as caminhoSvg } from './geometria.mjs';
import { amostraDaChapa, amostraDaSapatilhaD, demonstracaoEspacial, imagemMedida } from './visuais-bancada.mjs';
import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { LIVROS_DE_BANCADA } from './fontes-tecnicas.mjs';
import { localizarTrechoYoutube, MANUAL_SINGER_HD6805C } from './videos-atelie-verificados.mjs';

export const esc = texto => String(texto ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const cm = mm => (mm / 10).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function renderizarVideoReal(referencia) {
  const video = localizarTrechoYoutube(referencia);
  if (!video?.evidencia?.marcador) return '';
  const { url, tempo, titulo, canal, idioma, observar, escopo } = video;
  return `<section class="referencia-video">
    <h3>Vídeo real</h3>
    <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(titulo)} · ${esc(tempo)} ↗</a>
    <p>${esc(observar)}</p>
    <small>${esc(canal)} · ${esc(idioma)} · ${esc(escopo)}</small>
    <small>Trecho indicado pelo autor · requer internet.</small>
  </section>`;
}

export function calcularPranchaPecas(itens, largura = 106, altura = 118) {
  const validos = itens.filter(it => Array.isArray(it.contorno) && it.contorno.length >= 3);
  if (!validos.length) return [];
  const comLimites = validos.map(it => ({ it, limites: caixa(it.contorno) }));
  const dimensoes = it => it.larga ? [300, 38] : [largura, altura];
  const escala = Math.min(...comLimites.map(({ it, limites }) => {
    const [w, h] = dimensoes(it);
    return Math.min((w * .82) / Math.max(1, limites.direita - limites.x), (h * .9) / Math.max(1, limites.baixo - limites.y));
  }));

  return comLimites.map(({ it, limites }) => {
    const [w, h] = dimensoes(it);
    const esquerda = (w - (limites.direita - limites.x) * escala) / 2;
    const topo = (h - (limites.baixo - limites.y) * escala) / 2;
    const ajustar = ([x, y]) => [esquerda + (x - limites.x) * escala, topo + (y - limites.y) * escala];
    const dobraPts = Array.isArray(it.dobra) ? it.dobra : [];
    return {
      nome: it.nome,
      larga: it.larga,
      largura: w,
      altura: h,
      quantidade: it.quantidade,
      fundo: it.fundo,
      tinta: it.tinta,
      sigla: it.sigla ?? '',
      contorno: it.contorno.map(ajustar),
      corteNaDobra: Boolean(it.corteNaDobra),
      dobra: dobraPts.map(ajustar),
    };
  });
}

export function renderizarPranchaPecas(figuras, { largura = 106, altura = 118, colunas = null } = {}) {
  const cols = colunas ?? Math.max(2, Math.min(5, figuras.filter(peca => !peca.larga).length));
  const itens = figuras.map(peca => `<li${peca.larga ? ' class="peca-larga"' : ''}>
    <svg viewBox="0 0 ${peca.largura ?? largura} ${peca.altura ?? altura}" aria-hidden="true" focusable="false">
      <path d="${caminhoSvg(peca.contorno, true)}" fill="${peca.fundo}"/>
      <path d="${caminhoSvg(peca.contorno, !peca.corteNaDobra)}" fill="none" stroke="${peca.tinta}" stroke-width="1.1" stroke-linejoin="round"/>
      ${peca.dobra.length ? `<path d="${caminhoSvg(peca.dobra)}" fill="none" stroke="${peca.tinta}" stroke-width="1.2" stroke-dasharray="3 2"/>` : ''}
    </svg>
    <strong>${esc(peca.nome)}</strong><small>${esc(peca.quantidade)}</small>
  </li>`).join('');
  return `<figure class="prancha-pecas">
    <figcaption>Peças do molde <small>Vista reduzida com escala comum a partir dos contornos reais</small></figcaption>
    <ul style="--cols:${cols}">${itens}</ul>
  </figure>`;
}

export function renderizarComoCosturar(titulo, pontos, quadro = '') {
  if (!pontos?.length) return '';
  const itens = pontos.map(p => `<li>${esc(p)}</li>`).join('');
  return `<details class="como-costurar">
    <summary>${esc(titulo)}</summary>
    <ul>${itens}</ul>
    ${quadro ? `<div class="desenho">${quadro}</div>` : ''}
  </details>`;
}

function dicaTextil(tecido) {
  const dados = descreverTecidoParaBancada(tecido);
  const perfil = identificarPerfilTecido(tecido);
  const dica = dados.conferir || {
    viscose: 'Apoie todo o pano na mesa. Use pesos no papel e teste o giz num retalho. Se as duas faces parecerem iguais, faça um sinal no avesso dentro da margem.',
    crepe: 'Teste o ferro pelo avesso. Compare o direito com um retalho intacto. Se aparecer brilho ou se o relevo achatar, reduza o calor ou a pressão e reteste.',
    tricoline: 'Antes de vincar cós ou barra, faça a mesma dobra num retalho. Levante o ferro entre pressões e deixe esfriar. Confira a largura da dobra com a régua.',
  }[perfil.id] || 'Teste lavagem e ferro em um retalho de acordo com a etiqueta. Compare o tamanho e as duas faces antes e depois.';
  return `<details class="como-costurar"${dados.usarPerfilGenerico ? ' open' : ''}><summary>Prepare seu tecido</summary>
    <p>${esc(dica)}</p>
  </details>`;
}

export function finalizarFrancesa(prefixo, alvo, margem, quadro) {
  return [
    {
      id: prefixo + '-conferir', titulo: 'Confira a linha final antes de aparar',
      aviso: 'A primeira passada ainda tem a reserva. A tesoura retira essa sobra; confira esta união antes de aparar.',
      quadro: quadro('conferir'),
      acao: `Apoie ${alvo} na mesa. Localize no molde a linha tracejada da costura pronta. Se precisar testar a folga, prenda só esse trecho na linha final com alfinetes de segurança fechados. ${margem}`,
      confira: 'A união acompanha a linha do molde e a sobra ainda está inteira. Se a largura precisar mudar, corrija esse trecho antes da tesoura.',
    },
    {
      id: prefixo + '-aparar', titulo: 'Apare a borda da primeira passada',
      acao: 'Apoie o tecido na mesa. Com a tesoura, deixe 3 mm entre os pontos e a nova borda.',
      confira: 'Os pontos estão inteiros e a faixa aparada tem largura uniforme.',
      quadro: quadro('aparar'),
    },
    {
      id: prefixo + '-virar', titulo: 'Vire direito com direito e vinque a dobra',
      acao: 'Role a primeira costura com os dedos até ela ficar na quina. Assente a dobra com o ferro.',
      confira: 'O avesso está à vista e a borda aparada ficou dentro da dobra.',
      quadro: quadro('dobrar'),
    },
    {
      id: prefixo + '-fechar', titulo: 'Faça a segunda passada a 1 cm da dobra',
      acao: 'Ponha a dobra junto à guia de 1 cm. Costure acompanhando a dobra do começo ao fim.',
      confira: 'Abra a peça e olhe pelo avesso. A borda cortada ficou inteira guardada dentro da costura.',
      quadro: quadro('fechar'),
      maquina: { cota: '1 cm', origem: 'dobra externa', guia: 'Acompanhe a dobra vincada.' },
    },
  ];
}

export function renderizarEtapas(etapas, ilustracao, { fases, tecido = null }) {
  const fasesOrdenadas = etapas.filter(({ id }) => Object.hasOwn(fases, id));
  const atalhos = fasesOrdenadas.map(({ id }) => `<a href="#etapa-${esc(id)}" data-fase-link="${esc(id)}">${esc(fases[id])}</a>`).join('');
  const primeiraCostura = etapas.find(etapa => etapa.maquina?.cota || etapa.maquina?.guias);
  let fase = etapas[0].id;
  const lista = etapas.map((etapa, i) => {
    const { id, maquina, animacao } = etapa;
    if (Object.hasOwn(fases, id)) fase = id;
    const anterior = etapas[i - 1];
    const seguinte = etapas[i + 1];
    const video = etapa.videoGerado ? `<details class="video-gesto">
      <summary>Ver animação em vídeo · projeto</summary>
      <video controls playsinline preload="none" aria-label="${esc(etapa.titulo)}">
        <source src="./videos/${esc(id)}.mp4" type="video/mp4">
      </video>
    </details>` : '';
    const videosReais = (etapa.videosReais ?? []).map(renderizarVideoReal).join('');
    const cotas = maquina?.guias ?? (maquina?.cota ? [maquina] : []);
    const chapas = sufixo => cotas.map(({ cota, origem, trecho }, i) => amostraDaChapa({
      guia: cota, origem: esc(origem ?? 'borda do tecido'), id: `${id}-${i}${sufixo}`, trecho: esc(trecho),
    })).join('');
    const treino = etapa === primeiraCostura ? `<details class="como-costurar treino"${etapa.fotoTreino ? ' open' : ''}>
      <summary>Primeira vez na máquina? Treine no retalho</summary>
      ${etapa.fotoTreino ? `<figure class="foto-oficina"><img src="${esc(etapa.fotoTreino.src)}" alt="${esc(etapa.fotoTreino.alt)}" loading="lazy"><figcaption>${esc(etapa.fotoTreino.legenda)}</figcaption></figure>` : ''}
      ${HTML_TREINO_VISUAL}
      <ol>
        <li>Junte o mesmo número de camadas da peça. Com a máquina parada, ponha o retalho sob a sapatilha levantada. Use a borda ou dobra e a distância mostradas abaixo. Abaixe a sapatilha.</li>
        <li>Costure devagar olhando a borda passar junto à marca da chapa. Apoie o tecido sobre a mesa e deixe os dentes levarem o pano. Retire cada alfinete antes de chegar à sapatilha.</li>
        <li>Abra o retalho e compare os pontos nos dois lados. Meça da borda aos pontos no início, no meio e no fim. Se variar, ajuste a posição e tente em outro trecho. Se houver laçadas, confira a passagem das linhas e a bobina antes de mexer na tensão.</li>
      </ol>
      ${chapas('-treino')}
      <figure class="imagem-chapa">
        <svg viewBox="0 0 310 107" role="img" aria-label="Dois retalhos. No primeiro, os pontos ficam à mesma distância da borda. No segundo, a costura desvia.">
          <rect x="12" y="8" width="136" height="67" rx="5" fill="#abc6ba"/>
          <rect x="162" y="8" width="136" height="67" rx="5" fill="#abc6ba"/>
          <path d="M12 70H148M162 70H298" stroke="#315648" stroke-width="2"/>
          <path d="M23 51H137M173 52Q224 52 285 24" fill="none" stroke="#884630" stroke-width="2.5" stroke-dasharray="5 3"/>
          <path d="M33 54v14M77 54v14M121 54v14M186 54v14M230 47v21M274 32v36" stroke="#38584d" stroke-width="1.2"/>
          <text x="80" y="95" text-anchor="middle">Distância uniforme</text>
          <text x="230" y="95" text-anchor="middle">Costura desviou</text>
        </svg>
      </figure>
        <p><a href="${esc(MANUAL_SINGER_HD6805C)}#page=29" target="_blank" rel="noopener noreferrer">Manual da Singer HD6805C · ponto reto</a></p>
    </details>` : '';
    const dica = i === 0 && tecido ? dicaTextil(tecido) : '';
    const visualMaquina = maquina?.visual === 'sapatilha-d' ? amostraDaSapatilhaD() : chapas('');
    const quadro = etapa.quadro || (id !== 'corte' && ilustracao(etapa.figura ?? id, etapa.face));
    const navegacao = (passo, rotulo) => passo
      ? `<a href="#etapa-${esc(passo.id)}">${rotulo}<span>${esc(passo.titulo)}</span></a>` : '<span></span>';
    return `<li><article class="etapa" id="etapa-${esc(id)}" data-fase="${esc(fase)}" tabindex="-1" aria-labelledby="titulo-${esc(id)}">
      <p class="localizacao">${esc(fases[fase])} <span>· Passo ${i + 1} de ${etapas.length}</span></p>
      <h2 id="titulo-${esc(id)}">${esc(etapa.titulo)}</h2>
      ${etapa.aviso ? `<p class="aviso">${esc(etapa.aviso)}</p>` : ''}
      <div class="gesto${quadro ? ' com-desenho' : ''}${etapa.quadroLargo ? ' quadro-largo' : ''}">
        ${quadro && etapa.gestosVisuais?.length ? `<div class="acao acao-visual"><ol class="gestos-curtos">${etapa.gestosVisuais.map(gesto => `<li>${esc(gesto)}</li>`).join('')}</ol><details class="acao-completa"><summary>Explicação completa</summary><p>${esc(etapa.acao)}</p></details><p class="acao-impressa">${esc(etapa.acao)}</p></div>` : `<p class="acao">${esc(etapa.acao)}</p>`}
        ${quadro ? `<figure class="desenho"><figcaption>Esquema da etapa · sem escala <button type="button" class="ampliar-quadro" hidden>Ampliar desenho</button></figcaption>${quadro}</figure>` : ''}
        <p class="confira"><strong>Confira</strong> ${esc(etapa.confira)}</p>
      </div>
      ${maquina ? `<section class="maquina" aria-label="Regulagem da máquina"><dl><div><dt>Ponto · Singer HD6805C</dt><dd>${esc(maquina.ponto ?? 'Reto central · tecla 1')}</dd></div><div><dt>Sapatilha</dt><dd>${esc(maquina.sapatilha ?? 'T · uso geral')}</dd></div><div><dt>Guia na chapa</dt><dd>${esc(maquina.guia)}</dd></div></dl>
        ${visualMaquina}</section>` : ''}
      ${dica}
      ${treino}
      ${HTML_CONFIRMACAO_BANCADA}
      ${renderizarComoCosturar(etapa.comoTitulo, etapa.comoPontos, etapa.quadroExtra)}
      ${animacao ? `<details class="como-costurar"><summary>Ver o movimento</summary>${demonstracaoEspacial(animacao, id)}</details>` : ''}
      ${video}
      ${videosReais}
      ${etapa.leitura ? `<details class="leitura"><summary>Consultar no livro</summary><p>${esc(etapa.leitura.observar)}</p><cite data-obra="${esc(etapa.leitura.obra)}" data-pagina="${etapa.leitura.pdf}">${esc(LIVROS_DE_BANCADA[etapa.leitura.obra].titulo)} · PDF p. ${etapa.leitura.pdf}</cite></details>` : ''}
      <nav class="trocar-etapa" aria-label="Passos vizinhos">${navegacao(anterior, '← Anterior')}${navegacao(seguinte, 'A seguir →')}</nav>
    </article></li>`;
  }).join('\n');
  const links = etapas.map(({ id, titulo }) => `<li><a href="#etapa-${esc(id)}">${esc(titulo)}</a></li>`).join('');
  return `${HTML_PROGRESSO_BANCADA}<nav class="atalhos-etapas" aria-label="Fases da costura">${atalhos}</nav>
    <div class="consulta">
      <details class="indice"><summary>Consultar passo</summary><ol>${links}</ol></details>
      <details class="legenda-desenhos"><summary>Legenda</summary><ul>
        <li><b class="amostra direito">D</b> Direito, face externa</li>
        <li><b class="amostra avesso">A</b> Avesso, face interna</li>
        <li><span class="amostra borda"></span> Borda crua</li>
        <li><span class="amostra dobra"></span> Dobra</li>
        <li><span class="amostra alfinete"></span> Alfinete</li>
        <li><span class="amostra pontos"></span> Linha de costura</li>
        <li><span class="amostra aparo"></span> Aparo indicado</li>
      </ul></details>
    </div>
    <ol class="etapas" aria-label="Sequência de corte e montagem">${lista}</ol>`;
}

const quadrantes = {
  short: ['esquerda', 'superior', 'Short de linho soltinho com cós elástico em uma mulher em pé'],
  blusinha: ['direita', 'superior', 'Blusinha abotoada com decote redondo e mangas franzidas no punho'],
  vestido: ['esquerda', 'inferior', 'Vestido midi de gola alta e mangas inteiriças em uma mulher em pé'],
  kimono: ['direita', 'inferior', 'Kimono aberto com faixa contínua e mangas amplas sobre uma roupa clara'],
};

const pranchasEditoriais = ['colecao-bancada.png', 'colecao-bancada-costas.png'];

export async function escreverBancada(pasta, html, { colecaoVideos = 'short-francesa' } = {}) {
  const copiarPranchas = pranchasEditoriais.filter(arquivo => html.includes(`src="./${arquivo}"`)).map(arquivo =>
    copyFile(new URL(`../assets/croquis/${arquivo}`, import.meta.url), path.join(pasta, arquivo)),
  );
  const nomesVideos = new Set([...html.matchAll(/<source src="\.\/videos\/([a-z][a-z-]*\.mp4)" type="video\/mp4">/g)].map(([, nome]) => nome));
  const pastaVideos = path.join(pasta, 'videos');
  if (nomesVideos.size) await mkdir(pastaVideos, { recursive: true });
  await Promise.all([
    ...copiarPranchas,
    ...[...nomesVideos].map(nome => copyFile(new URL(`../assets/videos/${colecaoVideos}/${nome}`, import.meta.url), path.join(pastaVideos, nome))),
  ]);
  // Os guias em output/ usam a biblioteca irmã do projeto quando ela está disponível.
  // Uma cópia portátil conserva título e página mesmo sem os livros no computador.
  for (let dir = path.resolve(pasta); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const biblioteca = path.join(dir, 'referencias', 'livros');
    if (!existsSync(biblioteca)) continue;
    html = html.replace(/<cite data-obra="([a-z]+)" data-pagina="(\d+)">([^<]+)<\/cite>/g, (original, obra, pagina, titulo) => {
      const arquivo = path.join(biblioteca, LIVROS_DE_BANCADA[obra].arquivo);
      if (!existsSync(arquivo)) return original;
      const href = path.relative(pasta, arquivo).split(path.sep).map(encodeURIComponent).join('/');
      return `<cite><a href="${esc(href)}#page=${pagina}">${titulo}</a></cite>`;
    });
    break;
  }
  await writeFile(path.join(pasta, 'index.html'), html, 'utf8');
}

function croquiEditorial(tipo) {
  const [horizontal, vertical, descricao] = quadrantes[tipo];
  const vistas = ['Frente', 'Costas'];
  return `<figure class="croqui editorial">
    <div class="vistas-croqui">${pranchasEditoriais.map((arquivo, i) => `<div>
      <div class="janela-croqui ${horizontal} ${vertical}"><img src="./${arquivo}" alt="${vistas[i]} · ${esc(descricao)}"></div>
      <span>${vistas[i]}</span></div>`).join('')}
    </div><figcaption>Ilustração da silhueta. Confira a geometria e as medidas no molde desta versão.</figcaption>
  </figure>`;
}

function renderizarMedidas(tipo, medidas) {
  if (!medidas.length) return '';
  return `<section class="medidas" aria-labelledby="onde-medir"><h2 id="onde-medir">Onde medir na peça</h2>
    <dl>${medidas.map(({ nome, como, valor, etapa, linha }) => `<div><dt>${esc(nome)}${valor ? ` <strong>${esc(valor)}</strong>` : ''}</dt>
      <dd>${linha ? imagemMedida(tipo, linha) : ''}${esc(como)}${etapa ? ` <a href="#etapa-${esc(etapa)}">Ver na montagem</a>` : ''}</dd></div>`).join('')}</dl></section>`;
}

export function renderizarGuiaLinhas(lateral, { aparoFrancesa = false } = {}) {
  const { instrucoes } = guiaDeLinhasDoMolde(lateral, { aparoFrancesa });
  const itens = instrucoes.map(passo => `<li>
    <span class="amostra-linha ${esc(passo.linha)}" aria-hidden="true"></span>
    <div><strong>${esc(passo.titulo)}</strong> ${esc(passo.texto)}</div>
  </li>`).join('');
  return `<section class="guia-linhas" aria-labelledby="onde-cortar">
    <h2 id="onde-cortar">Onde cortar e onde costurar</h2>
    <ul>${itens}</ul>
    <p>A chapa é a placa de metal embaixo da agulha. Ao costurar com a agulha no centro, alinhe a borda do tecido à marca indicada na etapa. Se faltar essa marca na chapa, meça com uma régua a partir da agulha e cole uma fita nessa distância.</p>
  </section>`;
}

export const CSS_GUIA_LINHAS = `
  .guia-linhas { padding: .9rem 1rem; margin: 1.2rem 0 .4rem; border: 1px solid #c8d4ca; border-radius: .6rem; background: #fff; }
  .guia-linhas ul { list-style: none; padding: 0; margin: .55rem 0; }
  .guia-linhas li { display: grid; grid-template-columns: 2rem minmax(0, 1fr); gap: .6rem; align-items: start; margin-bottom: .45rem; }
  .guia-linhas p { font-size: .9rem; color: #344f43; }
  .amostra-linha { margin-top: .77em; border-top: 2px solid #203a31; }
  .amostra-linha.costura { border-top-style: dashed; }
  .amostra-linha.margemTecnica { border-top-style: dotted; }
  @media print { .guia-linhas { break-inside: avoid; } }
`;

export function montarPaginaBancada({
  tipo,
  tituloPagina,
  estado,
  titulo,
  subtitulo,
  aviso = '',
  aparoFrancesa = false,
  linkMolde,
  linkBriefing = '',
  textoBotaoMolde = 'Imprimir molde A4',
  croquiHtml = '',
  pranchaHtml,
  medidas = [],
  imagensMedicao = '',
  lateral,
  etapasHtml,
  rodapeTitulo = 'Briefing, portões G0–G7 e detalhes técnicos',
  rodapeHtml,
  editorial = null,
}) {
  const estadoVisivel = estado === 'DEMONSTRACAO_NAO_CORTAR'
    ? 'DEMONSTRAÇÃO · NÃO USAR PARA CORTAR'
    : estado?.replaceAll('_', ' ').replace('PROTOTIPO', 'PROTÓTIPO').replace('FISICA', 'FÍSICA');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(tituloPagina)}</title>
<style>
  :root { color-scheme: light; --papel: #f9f5ed; --tinta: #252e29; --suave: #515c54; --verde: #285649; --linha: #d9d2c4; --alerta: #783d26; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--papel); color: var(--tinta); font: 1rem/1.6 "Segoe UI", system-ui, sans-serif; }
  main, .navegacao { width: min(70rem, calc(100% - 3rem)); margin-inline: auto; }
  main { padding: 1.75rem 0 3rem; }
  a { color: var(--verde); text-underline-offset: .2em; }
  :is(a, button, summary):focus-visible { outline: 3px solid #965130; outline-offset: 3px; }
  h1, h2 { font-family: Georgia, serif; line-height: 1.14; font-weight: 500; }
  h1 { font-size: clamp(2rem, 4vw, 3.6rem); letter-spacing: -.045em; margin: 0 0 .65rem; }
  h2 { font-size: clamp(1.55rem, 2.7vw, 2.45rem); letter-spacing: -.026em; margin: 0 0 .65rem; }
  p { margin: .4rem 0; }
  summary { cursor: pointer; color: var(--verde); font-weight: 650; padding: .55rem 0; }
  .barra-guia { background: var(--papel); border-bottom: 1px solid var(--linha); position: sticky; top: 0; z-index: 1; }
  .navegacao { display: flex; gap: 1.5rem; }
  .navegacao a { padding: .75rem 0 .6rem; border-bottom: 3px solid transparent; font-weight: 650; text-decoration: none; }
  .navegacao a[aria-current="page"] { color: var(--tinta); border-bottom-color: var(--verde); }
  .abertura-com-croqui { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, .8fr); gap: 2rem; align-items: center; padding-bottom: 1.5rem; border-bottom: 1px solid var(--linha); }
  .variante { font-weight: 650; }
  .estado { color: var(--alerta); font-size: .88rem; font-weight: 650; margin-bottom: .7rem; }
  .aviso { border-left: 3px solid #975333; padding: .48rem .8rem; color: var(--alerta); margin: .85rem 0; max-width: 65ch; }
  .imprimir { display: inline-block; margin-top: .65rem; padding: .6rem 1rem; border-radius: .35rem; background: var(--verde); color: white; text-decoration: none; font-weight: 650; }
  .croqui { margin: 0; overflow: hidden; background: #fffdf7; }
  .croqui img { display: block; width: 100%; height: auto; }
  .croqui figcaption, .desenho figcaption { padding: .35rem .6rem; font-size: .82rem; color: var(--suave); }
  .vistas-croqui { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .vistas-croqui span { display: block; text-align: center; font-size: .82rem; }
  .janela-croqui { overflow: hidden; position: relative; aspect-ratio: 1199 / 1312; }
  .janela-croqui img { position: absolute; width: 200%; height: 200%; max-width: none; }
  .janela-croqui.direita img { right: 0; }
  .janela-croqui.esquerda img { left: 0; }
  .janela-croqui.superior img { top: 0; }
  .janela-croqui.inferior img { bottom: 0; }
  .croqui-duplo { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem; padding: .5rem; }
  .prancha-pecas { margin: 1.15rem 0; background: #fffdf7; border-top: 1px solid var(--linha); padding: .8rem 1rem; }
  .prancha-pecas figcaption { display: flex; gap: .3rem .75rem; flex-wrap: wrap; align-items: baseline; font-weight: 650; }
  .prancha-pecas small { display: block; color: var(--suave); font-size: .85rem; line-height: 1.35; font-weight: 400; }
  .prancha-pecas ul { display: grid; grid-template-columns: repeat(var(--cols, 4), minmax(0, 1fr)); gap: .55rem; list-style: none; padding: 0; margin: .45rem 0 0; }
  .prancha-pecas li { text-align: center; font-size: .88rem; line-height: 1.25; }
  .prancha-pecas svg { display: block; width: 100%; max-width: 106px; margin: 0 auto .3rem; }
  .prancha-pecas .peca-larga { grid-column: 1/-1; }
  .prancha-pecas .peca-larga svg { max-width: 300px; }
  .medidas { margin: 1.35rem 0; }
  .medidas dl, .maquina dl { display: grid; gap: .6rem 1.25rem; margin: 0; }
  .medidas dl { grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }
  .medidas dt, .maquina dt { font-weight: 680; }
  .medidas dd, .maquina dd { margin: 0; }
  .imagem-medida { display: block; width: 7rem; margin: .25rem auto; max-height: 105px; }
  .cabecalho-costura h1 { font-size: clamp(1.7rem, 3vw, 2.6rem); margin-bottom: .25rem; }
  .atalhos-etapas { display: flex; flex-wrap: wrap; gap: .25rem .55rem; padding: .6rem 0; }
  .atalhos-etapas a { padding: .5rem .7rem; font-weight: 650; text-decoration: none; border-radius: .3rem; }
  .atalhos-etapas a[aria-current="step"] { background: var(--verde); color: white; }
  .consulta { display: flex; flex-wrap: wrap; gap: 0 1.5rem; }
  .indice ol { margin: 0 0 .5rem; padding-left: 1.35rem; columns: 2 16rem; }
  .indice a { display: inline-block; padding: .25rem 0; }
  .legenda-desenhos ul { display: flex; flex-wrap: wrap; gap: .4rem 1rem; padding: 0; margin: 0 0 .55rem; list-style: none; font-size: .92rem; }
  .legenda-desenhos li { display: flex; gap: .4rem; align-items: center; }
  .amostra { display: inline-grid; place-items: center; width: 1.6rem; }
  .amostra.direito, .amostra.avesso { border: 1px solid; border-radius: .2rem; font-size: .8rem; }
  .amostra.direito { background: repeating-linear-gradient(0deg, #abc7b4 0 5px, #94b5a1 5px 6px); }
  .amostra.avesso { background: repeating-linear-gradient(135deg, #f1dfc4 0 4px, #917555 4px 5px); }
  .amostra.borda { border-top: 2px solid; }
  .amostra.dobra { border-top: 3px double; }
  .amostra.alfinete { border-top: 1px solid; position: relative; transform: rotate(-22deg); }
  .amostra.alfinete::before { content: ""; width: .32rem; height: .32rem; border: 1px solid; background: var(--papel); border-radius: 50%; position: absolute; top: -.225rem; }
  .amostra.pontos { border-top: 2px dashed #884630; }
  .amostra.aparo { border-top: 2px dotted; }
  .etapas { margin: .5rem 0 0; padding: 0; list-style: none; }
  .etapa { border-block: 1px solid var(--linha); padding: 1.1rem 0; scroll-margin-top: 4rem; }
  .etapa:focus { outline: none; }
  .etapa:focus-visible { outline: 2px solid #a29884; outline-offset: .35rem; }
  .localizacao { font-size: .87rem; font-weight: 650; color: var(--verde); margin: 0 0 .4rem; }
  .localizacao span { font-weight: 400; color: var(--suave); }
  .gesto { display: grid; gap: .85rem 1.75rem; max-width: 65ch; margin-top: .85rem; }
  .gesto > p { margin: 0; }
  .acao { font-size: 1.1rem; }
  .desenho { margin: 0; max-width: 37rem; border: 1px solid var(--linha); border-radius: .4rem; overflow: hidden; }
  .desenho svg { display: block; width: 100%; height: auto; }
  .quadros-ilustrados { display: grid; min-width: 0; gap: .65rem; }
  .quadros-ilustrados svg + svg { border-top: 1px solid var(--linha); }
  .desenho:has(.quadro-ilustrado) { background: #fcfaf3; }
  .gesto.quadro-largo .desenho { max-width: none; }
  @media (min-width: 700px) {
    .gesto.quadro-largo .quadros-ilustrados[data-paineis="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .quadros-ilustrados[data-paineis="2"] svg + svg { border-top: 0; border-left: 1px solid var(--linha); }
  }
  @media (min-width: 1000px) {
    .gesto.quadro-largo .quadros-ilustrados[data-paineis="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .quadros-ilustrados[data-paineis="3"] svg + svg { border-top: 0; border-left: 1px solid var(--linha); }
  }
  .confira { padding-top: .55rem; border-top: 1px solid var(--linha); }
  .confira strong { display: block; color: var(--verde); }
  .maquina { display: grid; gap: .5rem 1.25rem; align-items: start; margin: 1.05rem 0 .35rem; border-top: 1px solid var(--linha); padding-top: .75rem; font-size: .92rem; }
  .maquina dl { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .maquina dl div:last-child { grid-column: 1/-1; }
  .imagem-chapa { margin: 0; color: var(--suave); font-size: .84rem; }
  .imagem-chapa svg { display: block; width: min(100%, 310px); }
  .imagem-chapa text, .demonstracao text { font: 12px "Segoe UI", sans-serif; fill: #233d34; }
  .imagem-chapa .cota { font-weight: 700; }
  .como-costurar, .leitura { max-width: 70ch; }
  .como-costurar :is(ul, ol) { margin: 0 0 .6rem; padding-left: 1.4rem; }
  .como-costurar li { margin-bottom: .35rem; }
  .como-costurar .desenho { margin: .65rem 0; }
  .video-gesto video { width: min(100%, 37rem); display: block; aspect-ratio: 16/9; background: #252e29; }
  .demonstracao { margin: 0; max-width: 37rem; }
  .demonstracao svg { display: block; width: 100%; }
  .demonstracao .costura-gesto { fill: none; stroke: #416557; stroke-width: 1.8; stroke-dasharray: 4 4; }
  .demonstracao [data-gesto] { transform-box: fill-box; transform-origin: 50% 70%; }
  .demonstracao .fixo-esquerda { transform-origin: left center; }
  .demonstracao button { margin: .55rem 0; color: var(--verde); border: 1px solid var(--linha); background: #fffdf7; border-radius: .35rem; padding: .55rem .7rem; font: inherit; cursor: pointer; }
  .trocar-etapa { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1rem; }
  .trocar-etapa a { border-top: 1px solid var(--linha); padding: .55rem 0; font-weight: 650; }
  .trocar-etapa a:last-child { text-align: right; }
  .trocar-etapa a span { display: block; font-size: .9rem; font-weight: 400; color: var(--suave); }
  .rodape-tecnico { margin-top: 1rem; color: var(--suave); overflow-wrap: anywhere; }
  @media (min-width: 700px) {
    .gesto.com-desenho { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); align-items: start; grid-template-rows: auto 1fr; max-width: none; }
    .gesto .desenho { grid-column: 2; grid-row: 1 / span 2; }
    .gesto.quadro-largo { grid-template: none; }
    .gesto.quadro-largo .desenho { grid-area: auto; }
    .maquina { grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); }
  }
  @media (max-width: 699px) {
    main, .navegacao { width: calc(100% - 2rem); }
    main { padding: 1rem 0 2rem; }
    .abertura-com-croqui { grid-template-columns: minmax(0, 1fr); gap: 1rem; }
    .abertura-com-croqui .croqui { width: min(100%, 25rem); }
    .prancha-pecas ul { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .consulta:has(details[open]) { display: block; }
    .cabecalho-costura .variante { font-size: .875rem; }
    .atalhos-etapas { gap: .15rem .3rem; }
    .atalhos-etapas a { padding-inline: .5rem; }
    .trocar-etapa a span { font-size: .86rem; }
  }
  @media print {
    @page { margin: 13mm; }
    body { background: white; color: black; font-size: 10.5pt; }
    main { width: 100%; padding: 0; }
    h1 { font-size: 23pt; }
    h2 { font-size: 14pt; }
    .acao { font-size: inherit; }
    .abertura-com-croqui { grid-template-columns: 1fr 1fr; break-inside: avoid; }
    .abertura-com-croqui .croqui { max-width: 65mm; }
    .prancha-pecas { break-inside: avoid; }
    .cabecalho-costura { break-before: page; }
    .cabecalho-costura h1::before { content: "Como costurar · "; }
    .barra-guia, .imprimir, .atalhos-etapas, .consulta, .trocar-etapa, .video-gesto, details { display: none; }
    #croqui-molde[hidden], #como-costurar[hidden], .etapas > li[hidden] { display: block; }
    .etapa { break-inside: avoid; padding: 3mm 0; }
    .gesto.com-desenho { grid-template-columns: 1fr 1fr; grid-template-rows: auto 1fr; max-width: none; }
    .gesto .desenho { grid-column: 2; grid-row: 1 / span 2; max-width: 88mm; }
    .gesto.quadro-largo { grid-template: none; }
    .gesto.quadro-largo .desenho { grid-area: auto; }
    .quadros-ilustrados[data-paineis="2"] { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .quadros-ilustrados[data-paineis="3"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .quadros-ilustrados svg { print-color-adjust: exact; }
    .quadros-ilustrados svg + svg { border-top: 0; border-left: 1px solid var(--linha); }
    .maquina { grid-template-columns: 1fr 1fr; }
    .imagem-chapa svg { max-width: 65mm; }
    .estado, .aviso, .confira strong, .localizacao, .localizacao span, .desenho figcaption { color: black; }
  }
${CSS_GUIA_LINHAS}
${CSS_BANCADA_VISUAL}
${CSS_ATELIE_VISUAL}
${CSS_BANCADA_EDITORIAL}
</style>
</head>
<body>
<div class="barra-guia"><nav class="navegacao" aria-label="Guia da peça">
    <span class="marca-atelie">Costureira Lab</span>
    <a id="ir-croqui" href="#croqui-molde">${editorial ? 'A peça' : 'Molde'}</a>
    <a id="ir-costura" href="#como-costurar">Como costurar</a>
    <a id="ir-estudo" href="#estudo-atelie">Ateliê</a>
  </nav></div>
<main>
  <section id="croqui-molde" aria-labelledby="nome-peca">
  <header class="abertura-com-croqui${editorial ? ' abertura-editorial' : ''}">
    <div>
      <p class="estado">${esc(estadoVisivel)}</p>
      <h1 id="nome-peca" tabindex="-1">${esc(titulo)}</h1>
      <p class="variante">${esc(subtitulo)}</p>
      ${aviso ? `<p class="aviso">${esc(aviso)}</p>` : ''}
      ${linkBriefing ? `<p><a href="${esc(linkBriefing)}">Leia o briefing da peça</a></p>` : ''}
      ${linkMolde ? `<a class="imprimir" href="${esc(linkMolde)}">${esc(textoBotaoMolde)}</a>` : '<p class="estado">Sem molde liberado para corte.</p>'}
      ${editorial ? `<a class="abrir-bancada" href="#como-costurar">Abrir a bancada <span aria-hidden="true">→</span></a>` : ''}
    </div>
    ${croquiHtml || croquiEditorial(tipo)}
  </header>
  ${editorial?.sumarioHtml ?? ''}
  ${pranchaHtml}
  ${renderizarMedidas(tipo, medidas)}
  ${imagensMedicao}
  ${editorial && !linkMolde ? '' : renderizarGuiaLinhas(lateral, { aparoFrancesa })}
  </section>
  <section id="como-costurar" aria-labelledby="titulo-costura">
  <header class="cabecalho-costura">
    <p class="estado">${esc(estadoVisivel)}</p>
    <h1 id="titulo-costura">${esc(titulo)}</h1>
    <p class="variante">${esc(subtitulo)}</p>
  </header>
  ${etapasHtml}
  </section>
  <section id="estudo-atelie">${renderizarAtelieVisual(editorial?.tecido, { linkAcervo: editorial?.linkAcervo })}</section>
  <details class="rodape-tecnico">
    <summary>${esc(rodapeTitulo)}</summary>
    ${rodapeHtml}
  </details>
</main>
<script>
  const croqui = document.getElementById('croqui-molde');
  const costura = document.getElementById('como-costurar');
  const irCroqui = document.getElementById('ir-croqui');
  const irCostura = document.getElementById('ir-costura');
  const estudo = document.getElementById('estudo-atelie');
  const irEstudo = document.getElementById('ir-estudo');
  const passos = [...document.querySelectorAll('.etapa')];
  const fases = [...document.querySelectorAll('[data-fase-link]')];
  const indice = document.querySelector('.indice');
  let ultimoPasso = passos[0];

  function mostrarTela(mudouAncora = false) {
    const ancora = location.hash.slice(1);
    const passo = passos.find(etapa => etapa.id === ancora);
    const destinoEstudo = ancora && document.getElementById(ancora);
    const verCostura = Boolean(passo) || ancora === costura.id;
    if (passo) ultimoPasso = passo;
    const verEstudo = Boolean(destinoEstudo && estudo.contains(destinoEstudo));
    estudo.hidden = !verEstudo;
    croqui.hidden = verCostura || verEstudo;
    costura.hidden = !verCostura;
    irEstudo.setAttribute('aria-current', verEstudo ? 'page' : 'false');
    irCroqui.setAttribute('aria-current', verCostura || verEstudo ? 'false' : 'page');
    irCostura.setAttribute('aria-current', verCostura ? 'page' : 'false');
    irCostura.href = '#' + ultimoPasso.id;
    for (const etapa of passos) {
      etapa.parentElement.hidden = etapa !== ultimoPasso;
      if (etapa !== ultimoPasso) {
        etapa.querySelector('video')?.pause();
      }
    }
    for (const link of fases) {
      link.setAttribute('aria-current', link.dataset.faseLink === ultimoPasso.dataset.fase ? 'step' : 'false');
    }
    if (!verCostura) ultimoPasso.querySelector('video')?.pause();
    if (mudouAncora || verCostura) {
      window.scrollTo(0, 0);
      if (verEstudo) {
        const destino = destinoEstudo === estudo ? estudo.querySelector('h2') : destinoEstudo;
        if (destino.tagName === 'DETAILS') destino.open = true;
        const alvo = destino.querySelector('summary') ?? destino;
        if (alvo.tagName !== 'SUMMARY') alvo.tabIndex = -1;
        alvo.focus({ preventScroll: true });
        if (destinoEstudo !== estudo) destino.scrollIntoView({ block: 'start' });
      } else if (!verCostura && destinoEstudo && destinoEstudo !== croqui && croqui.contains(destinoEstudo)) {
        const alvo = destinoEstudo.querySelector('h2, figcaption') ?? destinoEstudo;
        alvo.tabIndex = -1;
        alvo.focus({ preventScroll: true });
        destinoEstudo.scrollIntoView({ block: 'start' });
      } else {
        (verCostura ? ultimoPasso : document.getElementById('nome-peca')).focus({ preventScroll: true });
      }
    }
  }

  indice.addEventListener('click', event => {
    if (event.target.closest('a')?.hash === location.hash) {
      ultimoPasso.focus();
      indice.open = false;
    }
  });
  for (const fonte of document.querySelectorAll('video source')) {
    fonte.addEventListener('error', () => {
      const painel = fonte.closest('details');
      if (painel.contains(document.activeElement)) painel.closest('article').focus();
      painel.hidden = true;
    });
  }
  addEventListener('hashchange', () => {
    mostrarTela(true);
    indice.open = false;
  });
  mostrarTela();
  const reduzir = matchMedia('(prefers-reduced-motion: reduce)');
  for (const botao of document.querySelectorAll('[data-reproduzir]')) {
    botao.hidden = false;
    botao.addEventListener('click', () => {
      for (const camada of botao.closest('figure').querySelectorAll('[data-gesto]')) {
        camada.getAnimations().forEach(movimento => movimento.cancel());
        const quadros = camada.dataset.gesto.split('|').map(transform => ({ transform }));
        camada.animate(quadros, { duration: reduzir.matches ? 1 : 1650, easing: 'ease-in-out', fill: 'forwards' });
      }
      botao.textContent = 'Repetir animação';
    });
  }
${JS_BANCADA_VISUAL}
${JS_ATELIE_VISUAL}
</script>
</body>
</html>
`;
}
