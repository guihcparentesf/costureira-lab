import { caixa, meio } from './geometria.mjs';
import { FOLHA, paginar, posicionar, tabuleiro } from './layout.mjs';
import { box, criarPdf, janelaImpressa, pagina, paragrafo, traco, txt } from './pdf.mjs';
import { costurarBlusinha, detalharBlusinha, prepararBlusinha } from './didatica-blusinha.mjs';
import { desenharCroquiModeloVestido } from './v2/pedagogy/croqui-vestido-pdf.mjs';
import { desenharDiagramaReservasEAlinhavo } from './v2/pedagogy/diagramas-pdf.mjs';

export const PAGINAS_GUIA_BLUSINHA = 16;

const A4 = { ...FOLHA, x: 10, y: 12, recorteW: 190, recorteH: 274, rotulosNoCabecalho: true };
const VERDE = '#24666b';
const SUB = '#52656b';
const LINHA = { cor: '#aab4b2', largura: .2 };
const COTA = { cor: VERDE, largura: .25 };
const PROJECAO = { ...COTA, traco: [1.2, .8] };
const TESOURA = { cor: '#283c39', largura: .33 };
const cm = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function tesoura(doc, x, y, angulo = 0) {
  doc.save().translate(x,y).rotate(angulo).lineWidth(TESOURA.largura).strokeColor(TESOURA.cor);
  doc.circle(-2.7,-1.16,.92).stroke();
  doc.circle(-2.7,1.16,.92).stroke();
  doc.moveTo(-1.86,-.78).lineTo(.25,.1).lineTo(3.85,1.38).stroke();
  doc.moveTo(-1.86,.78).lineTo(.25,-.1).lineTo(3.85,-1.38).stroke();
  doc.restore();
}

function corteNaFolha(doc, grupo, folha) {
  const { x, y, recorteW: w, recorteH: h } = A4;
  const converter = ([px,py]) => [px+x-folha.janela.x,py+y-folha.janela.y];
  const cabe = ([px,py]) => px>=x+8 && px<=x+w-8 && py>=y+8 && py<=y+h-8;
  function naPeca(ps, [px,py]) {
    return ps.reduce((dentro, [a,b], i) => {
      const [c,d] = ps.at(i-1);
      return (b>py)!==(d>py) && px<(c-a)*(py-b)/(d-b)+a ? !dentro : dentro;
    }, false);
  }
  for (const peca of grupo.pecas) {
    const ps = peca.corte;
    const sentido = Math.sign(ps.reduce((s,[a,b],i) => {
      const [c,d]=ps[(i+1)%ps.length];
      return s+a*d-b*c;
    },0));
    // In the folded pieces, the marked fold edge is left free of scissors.
    const dobra = peca.id==='C' || peca.id==='RC' ? peca.marcas.find(m=>m.tipo==='dobra')?.pontos : undefined;
    const lados = ps.map((a,i) => {
      const b=ps[(i+1)%ps.length];
      return {a,b,tamanho:Math.hypot(b[0]-a[0],b[1]-a[1])};
    }).filter(({a,b,tamanho}) => tamanho>=16 && !(dobra && Math.abs(a[0]-dobra[0][0])<.05 &&
      Math.abs(b[0]-dobra[1][0])<.05)).sort((a,b)=>b.tamanho-a.tamanho);
    for (const {a,b,tamanho} of lados) {
      const nx = sentido*(b[1]-a[1])/tamanho;
      const ny = -sentido*(b[0]-a[0])/tamanho;
      const local = [.5,.29,.71,.14,.86].map(t => meio(a,b,t)).find(p => {
        const fora = [p[0]+6.6*nx,p[1]+6.6*ny];
        return cabe(converter(p)) && cabe(converter(fora)) &&
          grupo.pecas.every(q => !naPeca(q.corte,fora));
      });
      if (!local) continue;
      const [px,py] = converter(local);
      tesoura(doc,px+6.6*nx,py+6.6*ny,Math.atan2(-ny,-nx)*180/Math.PI);
      traco(doc,[[px+2.8*nx,py+2.8*ny],[px+.35*nx,py+.35*ny]],TESOURA);
      break;
    }
  }
}

function girar(peca) {
  const rodar = ([x, y]) => [-y, x];
  return {
    ...peca, corte: peca.corte.map(rodar),
    ...(Array.isArray(peca.margemTecnica) ? { margemTecnica: peca.margemTecnica.map(rodar) } : {}),
    marcas: peca.marcas.map(m => ({ ...m, pontos: m.pontos.map(rodar) })),
    texto: peca.texto.map(t => {
      const [x, y] = rodar([t.x, t.y]);
      return { ...t, x, y };
    }),
  };
}

export function folhasBlusinha(modelo) {
  const [f, c, m, rf, rc] = modelo.pecas;
  const manga = caixa(m.corte);
  const orientarManga = manga.baixo-manga.y < manga.direita-manga.x ? girar(m) : m;
  const revel = posicionar(rf, 6, 3);
  const grupos = [
    tabuleiro('F', 'Frente', [posicionar(f, 6, 3)], 0),
    tabuleiro('C', 'Costas', [posicionar(c, 6, 3)], 0),
    tabuleiro('M', 'Manga', [posicionar(orientarManga, 6, 3)], 0),
    tabuleiro('R', 'Revéis', [revel, posicionar(rc, caixa(revel.corte).direita + 15, 3)], 0),
  ];
  return grupos.map(g => paginar(g, A4));
}

function cab(doc, id, titulo, descricao) {
  pagina(doc);
  txt(doc, 'COSTUREIRA LAB  /  BLUSINHA  /  ' + id, 15, 12, { tamanho: 3.1, cor: VERDE, negrito: true });
  txt(doc, titulo, 15, 23, { tamanho: 7.8, negrito: true });
  paragrafo(doc, descricao, 15, 39);
}

function rodape(doc, n, total) {
  txt(doc, 'BLUSINHA  /  MOLDE PARA PROVA NO TECIDO', 12, 288, { tamanho: 2.8, cor: SUB });
  txt(doc, n + ' / ' + total, 185, 288, { tamanho: 2.8, cor: SUB });
}

function bloco(doc, titulo, texto, y) {
  txt(doc, titulo, 15, y, { tamanho: 4.8, cor: VERDE, negrito: true });
  paragrafo(doc, texto, 15, y+8);
}

function calibracao(doc, id, modelo, grupos, total, temAulas) {
  cab(doc, id, 'Blusinha de viscose', 'Decote redondo, abotoamento frontal, barra arredondada e mangas com elástico.');
  doc.save().strokeColor('#18242a').lineWidth(.28).rect(15, 59, 50, 50).stroke().restore();
  txt(doc, '5 × 5 cm', 29, 80, { tamanho: 5.5, negrito: true });
  paragrafo(doc, `Imprima só esta página em A4, em tamanho real (100%). Meça 5 cm nos dois eixos pelo centro dos traços. Use essa configuração nas folhas do molde, a partir da página ${PAGINAS_GUIA_BLUSINHA+1}.`, 78, 62, 117);
  paragrafo(doc, 'A página 13 mostra como aparar o papel e alinhar duas folhas. Use o mapa abaixo para encontrar as vizinhas.', 78, 88, 117);

  txt(doc, 'Mapa das folhas', 15, 118, { tamanho: 4.6, cor: VERDE, negrito: true });
  for (const [i, grupo] of grupos.entries()) {
    const x = 15 + 46*i;
    const passo = Math.min(14, 43/grupo.linhasMapa[0].length);
    txt(doc, grupo.nome, x, 128, { negrito: true });
    for (const [l, fila] of grupo.linhasMapa.entries()) {
      for (const [c, folha] of fila.entries()) {
        const y = 136+7.5*l;
        if (!folha) continue;
        box(doc, x+passo*c, y, passo-1.4, 6.2, '#eaf3f2');
        txt(doc, folha, x+passo*c+1.1, y+1.2, { tamanho: 2.6, cor: VERDE, negrito: true });
      }
    }
  }

  const m = modelo.entradas;
  const med = modelo.medidas;
  txt(doc, 'Medidas do corpo em centímetros', 15, 166, { tamanho: 4.3, cor: VERDE, negrito: true });
  doc.fillColor('#18242a').font('Helvetica').fontSize(3.15).text(
    `Busto ${cm(m.bustoCm)}, cintura ${cm(m.cinturaCm)}, quadril ${cm(m.quadrilCm)}, ombro ${cm(m.ombroCm)}, braço ${cm(m.bracoCm)} e volta no elástico ${cm(m.punhoCm)}.`,
    15, 173, { width: 86, lineGap: 0.7 },
  );
  const base = modelo.estimativas;
  const barra = base.contornoDaBarra === 'quadril' ? 'A largura da barra usa o quadril como ref.' :
    'A largura da barra usa a volta na altura.';
  const cava = base.profundidadeCava === 'informada' ? 'Cava informada.' :
    'Cava estimada pelo braço.';
  txt(doc, 'Por onde começar', 15, 189, { tamanho: 4.3, cor: VERDE, negrito: true });
  doc.fillColor('#18242a').font('Helvetica').fontSize(3.0).text(
    `Págs 13–14 papel · Págs 2 e 4–11 montagem · Pág 3 miniatura · Pág 12 conferência · Págs 15–16 manga/prova. ${barra} ${cava}`,
    15, 196, { width: 86, lineGap: 0.65 },
  );

  desenharCroquiModeloVestido(doc, {
    tipoPeca: 'blusinha',
    x: 105,
    y: 165,
    w: 90,
    h: 52,
    modelo,
  });

  desenharDiagramaReservasEAlinhavo(doc, {
    x: 15,
    y: 222,
    w: 180,
    h: 45,
    distanciaLateralCm: med.margemLateralCorteCm ?? 2.0,
    margemTecnicaCm: med.margemEstruturalCm ?? 1.0,
    reservaCm: med.reservaLateralCm ?? 1.0,
    resumoRegioes: `Lat ${cm(med.margemLateralCorteCm ?? 2.0)} cm | Ombro ${cm((med.margemEstruturalCm ?? 1) + (med.reservaOmbroCm ?? 0.5))} cm | Cava ${cm(med.margemCavaCm ?? 1.0)} cm`,
  });

  if (temAulas) {
    txt(doc,'Vídeos, reservas e zoom em site/index.html, na mesma pasta deste manual.',15,273,
      {tamanho:3.05,cor:VERDE,negrito:true});
  }
  rodape(doc, 1, total);
}

function ilustrar(doc, desenho, { centro, topo, escala, frente }) {
  const ponto = ([x, y]) => [centro+x*escala, topo+y*escala];
  const desenhar = (ps, cor) => {
    const [a, ...b] = ps.map(ponto);
    doc.save().strokeColor('#254653').fillColor(cor).lineWidth(.29).lineJoin('round').moveTo(...a);
    for (const p of b) doc.lineTo(...p);
    doc.closePath().fillAndStroke().restore();
  };
  const { ponta, axila, altura, largura } = desenho;
  const cava = frente ? desenho.cavaFrente : desenho.cavaCostas;
  const deslocamento = (largura.busto-ponta[0])*.9;
  const yPunho = ponta[1] + altura.manga*.92;
  const externo = [axila[0]+deslocamento, yPunho];
  const interno = [Math.max(axila[0]-12, ponta[0]+22), yPunho+13];
  const manga = [ponta, [ponta[0]+deslocamento*.52, ponta[1]+25],
    [externo[0]-14, meio(ponta, externo, .53)[1]], [externo[0]+10, yPunho-47],
    [externo[0]+5, yPunho-12], externo, [meio(externo, interno)[0], yPunho+15], interno,
    [interno[0]-12, yPunho-16], [axila[0]-14, meio(axila, interno, .48)[1]],
    ...cava.toReversed()];
  const barraPunho = [[externo[0]+5, yPunho-12], [meio(externo, interno)[0], yPunho+3], [interno[0]-8, yPunho+1]];
  for (const sinal of [-1, 1]) {
    const lado = pontos => pontos.map(([x, y]) => [x*sinal, y]);
    desenhar(lado(manga), '#e6f2f0');
    traco(doc, lado(barraPunho).map(ponto), COTA);
  }

  const decote = frente ? desenho.decoteFrente : desenho.decoteCostas;
  const meia = [[0, decote[0][1]], ...decote.filter(([x]) => x > 0), ...cava, ...desenho.lateral];
  if (frente) {
    const curva = desenho.curvaBarra.map(([x, y]) => [Math.max(0, x+8*(altura.barra-y)/75), y]);
    meia.push(desenho.fimCurva, ...curva);
  } else {
    meia.push([0, altura.barra]);
  }
  desenhar([...meia, ...meia.slice(1, -1).reverse().map(([x, y]) => [-x, y])], '#f4f9f8');
  if (frente) {
    traco(doc, [[0, decote[0][1]], [0, desenho.inicioCurva[1]]].map(ponto), LINHA);
    for (const y of desenho.botoes) {
      doc.save().lineWidth(.18).circle(...ponto([0, y]), .6).fillAndStroke('#ffffff', '#254653').restore();
    }
  }
  return { ponto, externo };
}

function cotaHorizontal(doc, esquerda, direita, texto) {
  traco(doc, [esquerda, direita], PROJECAO);
  for (const [x, y] of [esquerda, direita]) traco(doc, [[x, y-1.3], [x, y+1.3]], COTA);
  const [x, y] = meio(esquerda, direita, .71);
  box(doc, x-2.6, y-2, 10, 4.3, '#f4f9f8');
  txt(doc, texto, x-1.5, y-1.7, { tamanho: 2.9, cor: VERDE, negrito: true });
}

function miniatura(doc, id, modelo, total) {
  cab(doc, id, 'A blusinha em miniatura', 'Medidas em centímetros. Confira as larguras com a peça estendida e abotoada.');
  const { medidas: m, desenho: d } = modelo;
  const { largura: l, altura: a } = d;
  const alcance = l.busto+(l.busto-d.ponta[0])*.9+12;
  const escala = Math.min(.105, 36/Math.max(alcance, l.barra, l.cintura), 57/Math.max(a.barra, a.manga+50));
  const topo = 76;
  txt(doc, 'FRENTE', 51, 63, { tamanho: 3.1, cor: SUB, negrito: true });
  txt(doc, 'COSTAS', 143, 63, { tamanho: 3.1, cor: SUB, negrito: true });
  const { ponto: f, externo } = ilustrar(doc, d, { centro: 59, topo, escala, frente: true });
  const { ponto: c } = ilustrar(doc, d, { centro: 151, topo, escala, frente: false });
  cotaHorizontal(doc, f([-l.busto, a.cava]), f([l.busto, a.cava]), cm(m.bustoCm/2));
  cotaHorizontal(doc, f([-l.cintura, a.cintura]), f([l.cintura, a.cintura]), cm(m.cinturaCm/2));
  cotaHorizontal(doc, c([-l.barra, a.barra+44]), c([l.barra, a.barra+44]), cm(m.larguraBarraCm));
  const yBarra = f([0, a.barra])[1];
  traco(doc, [[15, topo], [15, yBarra]], COTA);
  traco(doc, [[13, topo], [19, topo]], COTA);
  traco(doc, [[13, yBarra], [19, yBarra]], COTA);
  box(doc, 11, meio([0, topo], [0, yBarra])[1]-2, 8, 4.4, '#ffffff');
  txt(doc, cm(m.comprimentoCm), 12, (topo+yBarra)/2-1.6, { tamanho: 3, cor: VERDE, negrito: true });
  const alvo = f(meio(d.ponta, externo, .45));
  traco(doc, [alvo, [98, alvo[1]-7], [104, alvo[1]-7]], COTA);
  txt(doc, cm(m.mangaDesdeOmbroCm), 105, alvo[1]-8.7, { tamanho: 3, cor: VERDE, negrito: true });

  traco(doc, [[15, 146], [195, 146]], LINHA);
  txt(doc, 'Peça pronta', 15, 153, { tamanho: 4.6, cor: VERDE, negrito: true });
  txt(doc, 'Detalhes do molde', 106, 153, { tamanho: 4.6, cor: VERDE, negrito: true });
  const esquerda = [
    ['Busto e cintura', `Busto ${cm(m.bustoCm)} e cintura ${cm(m.cinturaCm)}. São voltas completas.`],
    ['Barra', `${cm(m.larguraBarraCm)} de lateral a lateral, em linha reta sobre a abertura da frente.`],
    ['Corpo', `${cm(m.comprimentoCm)} do ombro à barra e ${cm(m.ombroAteCinturaCm)} até a cintura.`],
    ['Manga', `${cm(m.mangaDesdeOmbroCm)} do ombro ao elástico ou ${cm(m.mangaDesdePescocoCm)} desde a base do pescoço.`],
    ['Ombro e braço', `Ombro ${cm(m.ombroCm)} e ${cm(m.larguraOmbroAOmbroCm)} de ombro a ombro. Volta do braço no elástico ${cm(m.punhoCorpoCm)}.`],
  ];
  const direita = [
    ['Decote', `Largura ${cm(m.decoteLarguraCm)}. Profundidade ${cm(m.decoteFrenteCm)} na frente e ${cm(m.decoteCostasCm)} nas costas.`],
      ['Cava e boca da manga', `Cava a ${cm(m.profundidadeCavaCm)} do ombro. Manga aberta com ${cm(m.voltaMangaNaCavaCm)} na altura da cava e ${cm(m.voltaBocaMangaCm)} na boca.`],
    ['Elástico', `Comece com ${cm(m.elasticosCorteCm)} por manga, sobreponha ${cm(m.sobreposicaoElasticoCm)} e ajuste no braço.`],
    ['Fechamento e curva', `${m.botoes} botões a cada ${cm(m.intervaloBotoesCm)}. O último fica a ${cm(m.ultimoBotaoDaBarraCm)} da barra. A curva começa a ${cm(m.alturaCurvaFrenteCm)}.`],
    ['Margens incluídas', `${cm(m.margemCm)} em costuras e barra. ${cm(m.margemTunelCm)} na ponta da manga.`],
  ];
  for (const [x, coluna] of [[15, esquerda], [106, direita]]) {
    for (const [i, [rotulo, valor]] of coluna.entries()) {
      const y = 166+20*i;
      txt(doc, rotulo, x, y, { tamanho: 3.15, negrito: true });
      doc.fillColor(SUB).font('Helvetica').fontSize(3.1).text(valor, x, y+4.9, { width: 87, lineGap: .6 });
    }
  }
  txt(doc, `Desenho esquemático. As folhas em tamanho real começam na página ${PAGINAS_GUIA_BLUSINHA+1}.`, 15, 271, { tamanho: 3.2, cor: SUB });
  rodape(doc, 3, total);
}

function conferencia(doc, id, modelo, total) {
  cab(doc, id, 'Conferência do molde', 'As medidas abaixo foram calculadas pelas linhas de costura.');
  const { medidas: m, entradas: e, auditoria: a } = modelo;
  bloco(doc, 'Do corpo à peça pronta',
    `Busto de ${cm(e.bustoCm)} cm + ${cm(e.folgaBustoCm)} cm de folga = ${cm(m.bustoCm)} cm. Braço de ${cm(e.bracoCm)} cm + ${cm(e.folgaBracoCm)} cm = ${cm(m.voltaMangaNaCavaCm)} cm de volta na altura do bíceps. Manga de ${cm(m.mangaDesdePescocoCm)} cm desde o pescoço menos ${cm(m.ombroCm)} cm de ombro = ${cm(m.mangaDesdeOmbroCm)} cm do ombro ao punho.`, 54);
  bloco(doc, 'Do molde ao corte',
    `A geometria foi conferida em ${a.verificacoes.length} dimensões. O traçado inclui ${cm(m.margemCm)} cm nas costuras e na barra, ${cm(m.margemTunelCm)} cm no punho e zero nos meios de costas cortados na dobra. A tolerância digital é de ${cm(a.toleranciaMm)} mm. O quadrado da página 1 confere a impressão física.`, 82);

  txt(doc, 'Junção', 16, 113, { negrito: true, cor: VERDE, tamanho: 3.25 });
  txt(doc, 'A (cm)', 119, 113, { negrito: true, cor: VERDE, tamanho: 3.25 });
  txt(doc, 'B (cm)', 144, 113, { negrito: true, cor: VERDE, tamanho: 3.25 });
  txt(doc, 'Diferença (mm)', 165, 113, { negrito: true, cor: VERDE, tamanho: 3.25 });
  for (const [i, p] of a.pares.entries()) {
    const y = 121+i*8.5;
    if (i%2 === 0) box(doc, 15, y-1, 180, 8.3, '#f1f5f3');
    txt(doc, p.nome, 16, y, { tamanho: 3.2 });
    txt(doc, cm(p.mmA/10), 119, y, { tamanho: 3.2 });
    txt(doc, cm(p.mmB/10), 144, y, { tamanho: 3.2 });
    txt(doc, cm(Number((p.mmB-p.mmA).toFixed(2))), 165, y, { tamanho: 3.2 });
  }
  bloco(doc, 'O que observar na prova',
    'A diferença de 4 mm em cada metade da cabeça da manga totaliza 8 mm acima dos piques. A página 15 mostra as posições medidas dos três traços. A página 16 reúne os testes a fazer com a blusa alinhavada.', 198);
  txt(doc, 'Referências de costura', 15, 231, { tamanho: 3.5, negrito: true, cor: VERDE });
  const fontes = [
    ['Ponto atrás à mão · Utah State University Extension', 'https://digitalcommons.usu.edu/extension_curall/1534/'],
    ['Montagem de revéis · New Mexico State University', 'https://pubs.nmsu.edu/_c/C233/index.html'],
    ['Sobra na cabeça da manga · New Mexico State University', 'https://pubs.nmsu.edu/_c/C211/index.html'],
    ['Túnel do elástico · Oregon State University Extension', 'https://extension.oregonstate.edu/sites/default/files/documents/4-h320-36.pdf'],
    ['Casas de botão · New Mexico State University', 'https://pubs.nmsu.edu/_c/C231/index.html'],
  ];
  for (const [i, [rotulo, url]] of fontes.entries()) {
    const y = 238+i*6;
    txt(doc, rotulo, 15, y, { cor: VERDE, tamanho: 3.05 });
    doc.link(15, y, doc.widthOfString(rotulo), doc.currentLineHeight(), url);
  }
  rodape(doc, 12, total);
}

export async function imprimirBlusinha(arquivo, id, modelo, { linksAulas = {} } = {}) {
  const grupos = folhasBlusinha(modelo);
  const total = PAGINAS_GUIA_BLUSINHA + grupos.reduce((n, g) => n + g.paginas.length, 0);
  await criarPdf(arquivo, 'Blusinha de viscose · ' + id, doc => {
    const rodapeComAula = (d, n, limite) => {
      rodape(d,n,limite);
      if (!linksAulas[n]) return;
      const rotulo = 'Abrir vídeo e zoom';
      txt(d,rotulo,140,288,{tamanho:3.05,negrito:true,cor:VERDE});
      d.link(140,288,d.widthOfString(rotulo),d.currentLineHeight(),linksAulas[n]);
    };
    const contexto = { cab, rodape: rodapeComAula, id, modelo, total, formato: A4 };
    calibracao(doc, id, modelo, grupos, total, Object.keys(linksAulas).length>0);
    prepararBlusinha(doc, contexto);
    miniatura(doc, id, modelo, total);
    costurarBlusinha(doc, contexto);
    conferencia(doc, id, modelo, total);
    detalharBlusinha(doc, contexto);
    let n = PAGINAS_GUIA_BLUSINHA;
    for (const g of grupos) {
      const quantidade = g.id === 'R' ? '2 frentes em espelho e 1 costas na dobra' : g.pecas[0].quantidade;
      for (const folha of g.paginas) {
        pagina(doc);
        txt(doc, folha.id + '  /  ' + g.nome, 10, 5, { negrito: true });
        txt(doc, quantidade, 52, 5.3, { tamanho: 3, cor: SUB });
        txt(doc, 'A4  /  100%', 177, 5.3, { tamanho: 3, cor: SUB });
        janelaImpressa(doc, g, folha, A4);
        corteNaFolha(doc, g, folha);
        rodape(doc, ++n, total);
        tesoura(doc,100,289.9);
        txt(doc,'Contínua = Corte c/ reserva · Pontilhada = Pós-prova · Tracejada = Costura',107,288,{tamanho:2.45,negrito:true});
      }
    }
  });
  return total;
}
