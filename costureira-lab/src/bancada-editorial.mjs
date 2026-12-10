export const CSS_BANCADA_EDITORIAL = `
  :root {
    --papel: #f4f0e7;
    --folha: #fffdf8;
    --tinta: #262e27;
    --suave: #4f5c51;
    --verde: #2c5543;
    --linha: #d7d1c2;
    --serif: Georgia, "Times New Roman", serif;
  }
  body { background: var(--papel); }
  main, .navegacao { width: min(74rem, calc(100% - 3rem)); }
  main { padding-top: clamp(1rem, 3vw, 2.5rem); }
  h1, h2, .marca-atelie { font-family: var(--serif); }
  .barra-guia { background: var(--folha); }
  .navegacao { min-height: 4rem; gap: clamp(.8rem, 2.7vw, 2.2rem); align-items: stretch; }
  .marca-atelie { display: flex; align-items: center; font-size: 1.42rem; letter-spacing: -.055em; margin-right: auto; color: var(--verde); white-space: nowrap; }
  .navegacao a { display: flex; align-items: center; white-space: nowrap; padding-block: .75rem; }
  .abertura-com-croqui { gap: clamp(1rem, 4vw, 4rem); }
  .abertura-com-croqui .croqui, .bancada-ativa .etapa, .atelie-estudo > details { border-radius: 1rem; }
  .abertura-editorial {
    display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, .96fr);
    align-items: center; gap: clamp(1.25rem, 5vw, 5rem);
    background: #e8ede2; border: 1px solid #d6ddcf; border-radius: 1.15rem;
    padding: clamp(1rem, 3vw, 2.6rem);
  }
  .abertura-editorial h1 { font-size: clamp(3rem, 8vw, 7.4rem); line-height: .93; letter-spacing: -.07em; margin-block: .1em .23em; }
  .abertura-editorial .estado { max-width: max-content; font-size: .76rem; letter-spacing: .065em; }
  .abertura-editorial .variante { max-width: 32ch; font-size: clamp(.97rem, 2vw, 1.18rem); font-weight: 500; }
  .abertura-editorial .aviso { margin: 1rem 0 0; font-size: .9rem; }
  .abertura-editorial .croqui { width: 100%; background: transparent; }
  .abertura-editorial .croqui img { width: 100%; aspect-ratio: 4 / 5; object-fit: cover; object-position: center 57%; border-radius: .8rem; }
  .abertura-editorial .croqui figcaption { padding: .45rem 0 0; }
  .abrir-bancada { display: inline-flex; align-items: center; gap: .8rem; min-height: 46px; padding: .55rem 1rem; margin-top: 1.15rem; background: var(--verde); color: white; border-radius: .5rem; font-weight: 650; text-decoration: none; }
  .abrir-bancada:hover { background: #1d4434; }
  .sumario-editorial { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .8rem; margin: 1.15rem 0 2.5rem; }
  .sumario-editorial a { display: flex; position: relative; flex-direction: column; justify-content: space-between; gap: .35rem; min-height: 6rem; background: var(--folha); border: 1px solid var(--linha); border-radius: .72rem; text-decoration: none; padding: .8rem 2.6rem .8rem 1rem; }
  .sumario-editorial a:hover { border-color: var(--verde); }
  .sumario-editorial a::after { content: '→'; position: absolute; right: 1rem; top: .8rem; }
  .sumario-editorial strong { font: 1.38rem / 1.2 var(--serif); }
  .sumario-editorial small { color: var(--suave); }
  .prancha-pecas.estudo-ilustrado { margin: 0; border: 1px solid var(--linha); border-radius: .8rem; padding: 1rem; scroll-margin-top: 6rem; }
  .prancha-pecas.estudo-ilustrado + .estudo-ilustrado { margin-top: 1rem; }
  .prancha-pecas.estudo-ilustrado svg { max-width: 37rem; margin: .5rem auto 0; }
  .estudo-briefing { margin: 0 0 1.2rem; }
  .estudo-briefing { scroll-margin-top: 6rem; }
  .estudo-briefing .opcoes-de-saia, .detalhes-da-saia { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .6rem; align-items: start; }
  .estudo-briefing details { background: var(--folha); border: 1px solid var(--linha); border-radius: .75rem; padding: .35rem 1rem .6rem; }
  .estudo-briefing details a { display: inline-block; padding-top: .35rem; }
  .comparacao-saias { margin: .65rem 0; border: 1px solid var(--linha); border-radius: .8rem; background: var(--folha); overflow: hidden; }
  .comparacao-saias img { display: block; width: 100%; height: auto; }
  .comparacao-saias figcaption { display: grid; grid-template-columns: 28.6fr 42.8fr 28.6fr; text-align: center; line-height: 1.25; font-weight: 650; color: var(--verde); }
  .comparacao-saias figcaption span { padding: .6rem .22rem; }
  .ver-detalhes-jardim { margin-top: .7rem; }
  .detalhes-da-saia figure { margin: 0; min-width: 0; }
  .detalhes-da-saia img { width: 100%; height: auto; display: block; }
  .detalhes-da-saia figcaption { padding: .45rem .2rem; line-height: 1.35; }
  .detalhes-da-saia figcaption span { display: block; color: var(--suave); font-size: .85rem; }
  .cabecalho-costura h1 { font-size: clamp(2.15rem, 5vw, 4rem); }
  .bancada-ativa .etapa { background: var(--folha); padding: clamp(1rem, 3vw, 1.9rem); }
  .bancada-ativa .etapa :is(.desenho, .maquina) { border-radius: .65rem; }
  .gesto .desenho svg { height: auto; }
  .bancada-ativa .gesto .desenho figcaption { background: #f0ece0; padding: .4rem .65rem; }
  .foto-oficina { margin: .7rem 0 1rem; }
  .foto-oficina img { display: block; width: 100%; max-height: 23rem; object-fit: cover; border-radius: .65rem; }
  .foto-oficina figcaption { font-size: .83rem; color: var(--suave); margin-top: .35rem; }
  .referencia-video { border-block-start: 1px solid var(--linha); margin: .75rem 0; max-width: 70ch; }
  .referencia-video h3 { margin: .25rem 0; font-size: 1.06rem; }
  .referencia-video a { display: inline-flex; align-items: center; min-height: 44px; font-weight: 650; }
  .referencia-video small { display: block; color: var(--suave); }
  .atelie-estudo > h2 { font-size: clamp(2.15rem, 5vw, 4rem); }
  .atelie-estudo > details { background: var(--folha); }
  .atelie-estudo > details > summary { min-height: 44px; padding-block: .7rem; font: 1.35rem / 1.25 var(--serif); }
  .atelie-estudo article h3 { font: 1.24rem / 1.2 var(--serif); }
  .atalhos-etapas a { display: inline-flex; align-items: center; min-height: 44px; border: 1px solid var(--linha); border-radius: .5rem; }
  @media (min-width: 760px) and (max-width: 949px) {
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) { display: grid; grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr); align-items: start; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .desenho { grid-area: 1 / 1 / span 2; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .acao { grid-area: 1 / 2; }
    .bancada-ativa .gesto.com-desenho:not(.quadro-largo) .confira { grid-area: 2 / 2; }
  }
  @media (max-width: 699px) {
    main, .navegacao { width: calc(100% - 1.5rem); }
    .navegacao { min-height: 3rem; gap: .5rem 1rem; flex-wrap: wrap; }
    .marca-atelie { flex-basis: 100%; padding-top: .35rem; margin-bottom: -.5rem; font-size: 1.18rem; }
    .navegacao a { min-height: 44px; font-size: .92rem; }
    .abertura-editorial { grid-template-columns: minmax(0, 1fr); }
    .abertura-editorial .croqui { width: 100%; }
    .sumario-editorial { grid-template-columns: minmax(0, 1fr); margin-bottom: 1rem; gap: .5rem; }
    .sumario-editorial a { min-height: 3.25rem; padding-block: .55rem; }
    .etapa, #estudo-atelie, .atelie-estudo > details { scroll-margin-top: 5.5rem; }
    .estudo-briefing .opcoes-de-saia { grid-template-columns: 1fr; }
    .comparacao-saias figcaption { font-size: .82rem; }
    .detalhes-da-saia { grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); }
  }
  @media print {
    main { width: 100%; }
    .abertura-editorial { grid-template-columns: 1fr 1fr; padding: 0; background: white; border: 0; }
    .abertura-editorial h1 { font-size: 28pt; }
    .abertura-editorial .croqui img { aspect-ratio: auto; }
    .abrir-bancada, .sumario-editorial, .foto-oficina { display: none; }
    .bancada-ativa .etapa { padding: 3mm 0; }
  }
`;
