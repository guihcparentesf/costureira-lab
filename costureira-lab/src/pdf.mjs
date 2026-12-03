import { createWriteStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';
import PDFDocument from 'pdfkit/js/pdfkit.standalone.js';
import { d } from './geometria.mjs';
import { ESTILO, FOLHA, paginar, seta } from './layout.mjs';
import { AVISO_DEMO } from './modelo.mjs';
import { desenharCroquiModeloVestido } from './v2/pedagogy/croqui-vestido-pdf.mjs';
import { desenharGuiaDeLinhas } from './v2/pedagogy/diagramas-pdf.mjs';
import { desenharBriefingMolde, PAGINA_BRIEFING } from './briefing-molde.mjs';

export const PT = 72 / 25.4;
const INK = '#18242a';
const NAVY = '#254653';
const RED = '#a23444';
const SUB = '#52656b';
const GRAY = '#a3adb0';
const IVORY = '#f2f0e8';

export async function criarPdf(arquivo, titulo, desenhar) {
  const doc = new PDFDocument({
    autoFirstPage: false, compress: true, margin: 0,
    size: [FOLHA.w * PT, FOLHA.h * PT],
    info: { Title: titulo, Creator: 'Costureira Lab 0.1' },
    displayTitle: true,
  });
  const destino = pipeline(doc, createWriteStream(arquivo));
  try {
    desenhar(doc);
  } catch (err) {
    doc.destroy(err);
    await destino.catch(() => {});
    throw err;
  }
  doc.end();
  await destino;
}

export function pagina(doc) {
  doc.addPage().scale(PT);
}

export function txt(doc, t, x, y, { tamanho = 3.6, cor = INK, negrito = false } = {}) {
  doc.fillColor(cor).font(negrito ? 'Helvetica-Bold' : 'Helvetica').fontSize(tamanho)
    .text(t, x, y, { lineBreak: false });
}

export function paragrafo(doc, t, x, y, largura = 180) {
  doc.fillColor(INK).font('Helvetica').fontSize(3.85)
    .text(t, x, y, { width: largura, lineGap: 1.25 });
}

export function traco(doc, ps, estilo = ESTILO.corte, fechar = false) {
  doc.save().lineJoin('round').lineWidth(estilo.largura).strokeColor(estilo.cor);
  if (estilo.traco) doc.dash(estilo.traco[0], { space: estilo.traco[1] });
  doc.path(d(ps, fechar)).stroke().restore();
}

export function box(doc, x, y, w, h, cor = IVORY) {
  doc.rect(x, y, w, h).fill(cor);
}

function cabecalho(doc, pedido, titulo, nota) {
  const status = pedido.demo ? AVISO_DEMO : 'PRONTA PARA PROVA FÍSICA';
  txt(doc, 'COSTUREIRA LAB   /   ' + pedido.id, 12, 10, { tamanho: 3.1, cor: NAVY, negrito: true });
  txt(doc, titulo, 12, 17, { tamanho: 6, negrito: true });
  txt(doc, status, 12, 31, { tamanho: 3.6, cor: RED, negrito: true });
  if (nota) txt(doc, nota, 12, 37, { tamanho: 2.9, cor: SUB });
}

function rodape(doc, esquerda, direita) {
  traco(doc, [[12, 282], [198, 282]], { cor: GRAY, largura: 0.18 });
  txt(doc, esquerda, 12, 285, { tamanho: 2.8, cor: SUB });
  txt(doc, direita, 168, 285, { tamanho: 2.8, cor: SUB, negrito: true });
}

export function paginaBriefingMolde(doc, pedido, total, primeiraPaginaPecas) {
  pagina(doc);
  cabecalho(doc, pedido, 'Briefing do molde', 'Leia antes de imprimir as peças ou cortar o tecido');
  desenharBriefingMolde(doc, pedido.briefing);
  rodape(doc, `Calibração na página 1 · peças A4 a partir da página ${primeiraPaginaPecas}`, `${PAGINA_BRIEFING} / ${total}`);
}

function mapa(doc, prancha, y, margemX = 12) {
  txt(doc, prancha.nome, margemX, y, { tamanho: 4, negrito: true });
  for (const [l, linha] of prancha.linhasMapa.entries()) {
    for (const [c, id] of linha.entries()) {
      const x = margemX + c * 18;
      const cy = y + 9 + l * 9;
      box(doc, x, cy, 16, 7, id ? '#ebefed' : '#f8f8f7');
      txt(doc, id ?? '·', x + 2, cy + 1.9, { tamanho: 2.9, cor: id ? NAVY : GRAY, negrito: true });
    }
  }
  return y + 16 + prancha.linhasMapa.length * 9;
}

function calibracao(doc, pedido, pranchas, total, primeiraPaginaPecas) {
  cabecalho(doc, pedido, 'Calibração e mapa A4', pedido.resumoMolde ?? 'Prova parcial · ombros, gola, fenda, mangas inteiras e corpo até abaixo da faixa');
  box(doc, 12, 49, 186, 19);
  txt(doc, 'Imprima primeiro só esta folha, em A4 e em tamanho real (100%).', 17, 54, { tamanho: 4.05, negrito: true });
  txt(doc, 'Desative o ajuste à página. Meça de centro a centro do traço nos dois eixos.', 17, 60, { tamanho: 3.55 });
  doc.save().strokeColor(INK).lineWidth(0.35).rect(20, 80, 50, 50).stroke().restore();
  txt(doc, '5 cm', 40, 102, { tamanho: 4.2, negrito: true });
  txt(doc, '5 cm', 24, 121, { tamanho: 3.6 });
  paragrafo(doc, 'As duas medidas precisam dar 5 cm. Se uma delas divergir, ajuste a impressão e repita o controle antes de imprimir o molde.', 84, 83, 109);
  paragrafo(doc, 'Monte pela ordem do mapa. Nas folhas com vizinha à esquerda ou acima, apare a borda indicada pela linha cinza. Sobreponha até casar as cruzes e o traçado.', 84, 105, 109);
  if (pedido.resumoMolde) {
    const fimFrente = mapa(doc, pranchas[0], 138);
    const fimCostas = mapa(doc, pranchas[1], 138, 104);
    mapa(doc, pranchas[2], Math.max(fimFrente, fimCostas) + 8);
    paragrafo(doc, 'Linha contínua para cortar. Linha tracejada para costurar. Apoie o centro sobre a dobra do tecido.', 12, 264, 182);
    const dica = `Leia as páginas de referência. Peças A4 a partir da página ${primeiraPaginaPecas}.`;
    rodape(doc, dica, '1 / ' + total);
    return;
  }
  const y = mapa(doc, pranchas[0], 136);
  const yFim = mapa(doc, pranchas[1], y + 2);
  desenharCroquiModeloVestido(doc, {
    tipoPeca: 'vestido',
    x: 96,
    y: 136,
    w: 102,
    h: 78,
  });
  const yDiag = Math.max(yFim + 3, 220);
  if (yDiag + 44 <= 279) {
    desenharGuiaDeLinhas(doc, {
      x: 12,
      y: yDiag,
      w: 186,
      h: Math.min(48, 278 - yDiag),
      lateral: pedido.politicasReserva?.lateral,
    });
  }
  rodape(doc, `Folha destacável · peças A4 a partir da página ${primeiraPaginaPecas}`, '1 / ' + total);
}

function desenharPeca(doc, peca, rotularPeca) {
  traco(doc, peca.corte, ESTILO.corte, !peca.corteNaDobra);
  if (Array.isArray(peca.margemTecnica) && peca.margemTecnica.length > 2 && !peca.marcas.some(m => m.tipo === 'margemTecnica')) {
    traco(doc, peca.margemTecnica, ESTILO.margemTecnica, true);
  }
  for (const m of peca.marcas) {
    for (const seg of m.tipo === 'fio' ? seta(m.pontos) : [m.pontos]) traco(doc, seg, ESTILO[m.tipo]);
  }
  if (rotularPeca) {
    const [x, y] = peca.pos;
    txt(doc, peca.nome, x, y - 9, { negrito: true });
    txt(doc, peca.quantidade, x, y - 4.5, { tamanho: 3.1 });
  }
  for (const t of peca.texto) {
    for (const [i, s] of t.linhas.entries()) {
      txt(doc, s, t.x, t.y + i * 5, { tamanho: i ? 3 : 4.1, negrito: !i });
    }
  }
}

function cruz(doc, x, y) {
  const estilo = { cor: '#657f85', largura: 0.28 };
  traco(doc, [[x - 2.5, y], [x + 2.5, y]], estilo);
  traco(doc, [[x, y - 2.5], [x, y + 2.5]], estilo);
}

function rotuloCruz(idx) {
  return idx < 26
    ? String.fromCharCode(65 + idx)
    : String.fromCharCode(65 + (idx % 26)) + Math.floor(idx / 26);
}

function codigosCruzes(molde) {
  const mapa = new Map();
  let nextIdx = 0;
  const ordenadas = [...(molde?.paginas ?? [])].sort((a, b) => (a.l - b.l) || (a.c - b.c));
  for (const p of ordenadas) {
    if (p.dir) {
      mapa.set(`v:${p.l}:${p.c}:0`, rotuloCruz(nextIdx++));
      mapa.set(`v:${p.l}:${p.c}:1`, rotuloCruz(nextIdx++));
    }
    if (p.baixo) {
      mapa.set(`h:${p.l}:${p.c}:0`, rotuloCruz(nextIdx++));
      mapa.set(`h:${p.l}:${p.c}:1`, rotuloCruz(nextIdx++));
    }
  }
  return mapa;
}

function seloCruz(doc, cx, cy, letra, lado) {
  doc.save().lineWidth(0.28).strokeColor('#164c44').circle(cx, cy, 2.8).stroke().restore();
  const pos = lado === 'esq' ? [cx + 3.4, cy - 1.5]
    : lado === 'dir' ? [cx - 6.0, cy - 1.5]
      : lado === 'cima' ? [cx - 1.1, cy + 3.5]
        : [cx - 1.1, cy - 6.0];
  txt(doc, letra, pos[0], pos[1], { cor: '#164c44', tamanho: 2.75, negrito: true });
}

function rotuloRotacionado(doc, texto, cx, cy, angulo, cor, tamanho) {
  doc.save().translate(cx, cy).rotate(angulo)
    .fillColor(cor).font('Helvetica-Bold').fontSize(tamanho);
  const wStr = doc.widthOfString(texto);
  doc.text(texto, -wStr / 2, -tamanho * 0.42, { lineBreak: false }).restore();
}

export function janelaImpressa(doc, molde, folha, formato = FOLHA) {
  const { x, y, recorteW: w, recorteH: h, sobreposicao, montagemFacilitada } = formato;
  const passoX = w - sobreposicao;
  const passoY = h - sobreposicao;
  const m = sobreposicao / 2;
  if (montagemFacilitada) {
    doc.save().fillColor('#eaf4f1');
    if (folha.dir) doc.rect(x + passoX, y, sobreposicao, h).fill();
    if (folha.baixo) doc.rect(x, y + passoY, w, sobreposicao).fill();
    doc.restore();
  }
  doc.save().rect(x, y, w, h).clip().translate(x - folha.janela.x, y - folha.janela.y);
  for (const peca of molde.pecas) desenharPeca(doc, peca, !formato.rotulosNoCabecalho);
  doc.restore();
  const grade = { cor: '#a0aaae', largura: 0.2 };
  const aparar = montagemFacilitada
    ? { cor: '#b83a4b', largura: 0.35, traco: [2, 1.5] }
    : { cor: '#717d82', largura: 0.25, traco: [1.3, 1.2] };
  traco(doc, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], grade, true);
  if (folha.esq) traco(doc, [[x, y], [x, y + h]], aparar);
  if (folha.cima) traco(doc, [[x, y], [x + w, y]], aparar);
  const codigos = montagemFacilitada ? codigosCruzes(molde) : null;
  for (const [idx, dy] of [18, passoY - 18].entries()) {
    if (folha.esq) {
      cruz(doc, x + m, y + dy);
      const letra = codigos?.get(`v:${folha.l}:${folha.c - 1}:${idx}`);
      if (letra) seloCruz(doc, x + m, y + dy, letra, 'esq');
    }
    if (folha.dir) {
      cruz(doc, x + passoX + m, y + dy);
      const letra = codigos?.get(`v:${folha.l}:${folha.c}:${idx}`);
      if (letra) seloCruz(doc, x + passoX + m, y + dy, letra, 'dir');
    }
  }
  for (const [idx, dx] of [18, passoX - 18].entries()) {
    if (folha.cima) {
      cruz(doc, x + dx, y + m);
      const letra = codigos?.get(`h:${folha.l - 1}:${folha.c}:${idx}`);
      if (letra) seloCruz(doc, x + dx, y + m, letra, 'cima');
    }
    if (folha.baixo) {
      cruz(doc, x + dx, y + passoY + m);
      const letra = codigos?.get(`h:${folha.l}:${folha.c}:${idx}`);
      if (letra) seloCruz(doc, x + dx, y + passoY + m, letra, 'baixo');
    }
  }
  if (montagemFacilitada) {
    if (folha.dir) {
      rotuloRotacionado(doc, `COLAR ${folha.dir} AQUI (faixa 5 mm)`, x + passoX + m, y + passoY / 2, 90, '#164c44', 2.35);
    }
    if (folha.baixo) {
      const lbl = `COLAR ${folha.baixo} AQUI (faixa 5 mm)`;
      doc.save().fillColor('#164c44').font('Helvetica-Bold').fontSize(2.35);
      const wStr = doc.widthOfString(lbl);
      doc.text(lbl, x + passoX / 2 - wStr / 2, y + passoY + 1.35, { lineBreak: false }).restore();
    }
    if (folha.esq) {
      rotuloRotacionado(doc, `APARAR BORDA TRACEJADA E COLAR EM ${folha.esq}`, x - 3.0, y + passoY / 2, -90, '#b83a4b', 2.45);
    }
    if (folha.cima) {
      const lbl = `APARAR BORDA TRACEJADA E COLAR EM ${folha.cima}`;
      doc.save().fillColor('#b83a4b').font('Helvetica-Bold').fontSize(2.5);
      const wStr = doc.widthOfString(lbl);
      doc.text(lbl, x + passoX / 2 - wStr / 2, y - 3.9, { lineBreak: false }).restore();
    }
  }
}

function legenda(doc) {
  const grupos = [
    ['corte', 'Corte'], ['margemTecnica', 'Apare depois da prova'], ['costura', 'Linha da costura'], ['dobra', 'Dobra'],
    ['fenda', 'Fenda'], ['pique', 'Pique'], ['fio', 'Fio'],
  ];
  let x = 12;
  for (const [tipo, nome] of grupos) {
    traco(doc, [[x, 273], [x + 6, 273]], ESTILO[tipo]);
    txt(doc, nome, x + 7.5, 271.5, { tamanho: 2.65 });
    x += tipo === 'margemTecnica' ? 35 : 24.5;
  }
}

export async function imprimirMolde(arquivo, pranchas, pedido) {
  const moldes = pranchas.map(p => paginar(p));
  const paginasMedidas = pedido.paginasMedidas ?? [];
  const primeiraPaginaPecas = (pedido.briefing ? 3 : 2) + paginasMedidas.length;
  const total = primeiraPaginaPecas - 1 + moldes.reduce((n, m) => n + m.paginas.length, 0);
  await criarPdf(arquivo, 'Prova parcial · ' + pedido.id, doc => {
    pagina(doc);
    calibracao(doc, pedido, moldes, total, primeiraPaginaPecas);
    if (pedido.briefing) paginaBriefingMolde(doc, pedido, total, primeiraPaginaPecas);
    let numero = pedido.briefing ? PAGINA_BRIEFING : 1;
    for (const { titulo, nota, desenhar } of paginasMedidas) {
      pagina(doc);
      cabecalho(doc, pedido, titulo, nota);
      desenhar(doc);
      rodape(doc, 'Croqui de referência · veja a escala na página 1', ++numero + ' / ' + total);
    }
    for (const molde of moldes) {
      for (const folha of molde.paginas) {
        pagina(doc);
        cabecalho(doc, pedido, molde.nome + '   /   ' + folha.id,
          'A4 · 100%   |   ' + molde.pecas.map(p => p.id + ' ' + p.quantidade.toLowerCase()).join('    /    '));
        janelaImpressa(doc, molde, folha);
        legenda(doc);
        const vizinhas = [['E', folha.esq], ['D', folha.dir], ['↑', folha.cima], ['↓', folha.baixo]]
          .filter(([, id]) => id).map(([lado, id]) => lado.replace('↑', 'AC').replace('↓', 'AB') + ' ' + id);
        rodape(doc, 'Vizinhas  ' + vizinhas.join('   ·   '), ++numero + ' / ' + total);
      }
    }
  });
  return moldes.map(({ id, linhasMapa, paginas }) => ({ id, linhasMapa, paginas }));
}
