import { listarVideosDoNivel } from './catalogo-videos.mjs';
import { FONTES_TECNICAS_SHORT } from './fontes-tecnicas.mjs';
import { caixa, meio } from './geometria.mjs';
import { ESTILO, FOLHA, paginar, posicionar, seta, tabuleiro } from './layout.mjs';
import { box, criarPdf, janelaImpressa, pagina, paragrafo, traco, txt } from './pdf.mjs';
import { AVISO_DEMO_SHORT } from './short.mjs';

const FOLHA_SHORT = { ...FOLHA, x: 11, y: 28, recorteW: 191, recorteH: 247, sobreposicao: 5, rotulosNoCabecalho: true, montagemFacilitada: true };
const VERDE = '#205b59';
const VINHO = '#a23444';
const TEXTO = '#243531';
const SUB = '#4d5f5b';
const FUNDO = '#e9f1ee';
const PAPEL = '#f5f7f6';
const CONTORNO = { cor: TEXTO, largura: 0.3 };
const DESTAQUE = { cor: VERDE, largura: 0.95 };
const TESOURA = { cor: '#283c39', largura: 0.32 };
const fmt = value => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function cabecalho(doc, id, titulo, subtitulo, demo = false, nivelRotulo = '') {
  pagina(doc);
  const sufixoNivel = nivelRotulo ? '  /  ' + nivelRotulo.toUpperCase() : '';
  txt(doc, 'COSTUREIRA LAB  /  SHORT DE TECIDO PLANO  /  ' + id + sufixoNivel, 14, 10,
    { cor: VERDE, tamanho: 2.95, negrito: true });
  txt(doc, titulo, 14, 17.5, { tamanho: 6.2, negrito: true });
  if (demo) {
    txt(doc, AVISO_DEMO_SHORT + '  ·  ' + subtitulo, 14, 30.5, { cor: VINHO, tamanho: 3.1, negrito: true });
  } else {
    txt(doc, subtitulo, 14, 30.5, { cor: SUB, tamanho: 3.1 });
  }
}

function rodape(doc, texto, numero, total) {
  txt(doc, texto, 14, 287, { tamanho: 2.75, cor: SUB });
  txt(doc, numero + ' / ' + total, 183, 287, { tamanho: 2.75, negrito: true });
}

function blocoCompacto(doc, x, y, w, titulo, texto, corTitulo = VERDE) {
  txt(doc, titulo, x, y, { cor: corTitulo, tamanho: 3.3, negrito: true });
  doc.fillColor(TEXTO).font('Helvetica').fontSize(3.05)
    .text(texto, x, y + 4.8, { width: w, lineGap: 0.65 });
  return doc.y;
}

function mapa(doc, grupo, x, primeira, larguraCol = 55) {
  txt(doc, grupo.nome.toUpperCase(), x, 128, { cor: VERDE, negrito: true, tamanho: 3.3 });
  const cols = grupo.linhasMapa[0].length;
  const lado = cols === 1 ? Math.min(34, larguraCol) : Math.min(26, larguraCol / cols);
  const gapY = grupo.linhasMapa.length > 3 ? 9.5 : 12;
  const boxH = grupo.linhasMapa.length > 3 ? 8.2 : 10;
  const paginas = new Map(grupo.paginas.map((p, i) => [p.id, i + primeira]));
  for (const [l, linha] of grupo.linhasMapa.entries()) {
    for (const [c, id] of linha.entries()) {
      if (!id) continue;
      const xx = x + c * lado;
      const y = 136 + l * gapY;
      box(doc, xx, y, lado - 1.2, boxH, FUNDO);
      txt(doc, id, xx + 2, y + 0.8, { negrito: true, tamanho: cols === 1 ? 2.85 : 3.1 });
      txt(doc, 'pág. ' + paginas.get(id), xx + 2, y + (cols === 1 ? 4.3 : 5), { tamanho: cols === 1 ? 2.35 : 2.5 });
    }
  }
}

function legenda(doc, y, completa = false) {
  for (const [x, tipo, titulo] of [[15, 'corte', 'Corte (contínua)'], [68, 'costura', 'Costura (tracejada)'], [128, 'dobra', 'Dobra / Pique']]) {
    traco(doc, [[x, y], [x + 11, y]], ESTILO[tipo]);
    txt(doc, titulo, x + 13.5, y - 1.8, { tamanho: 2.9 });
  }
  if (!completa) return;
  const y2 = y + 4.8;
  traco(doc, [[15, y2], [26, y2]], { cor: '#b83a4b', largura: 0.35, traco: [2, 1.5] });
  txt(doc, 'Aparar borda tracejada vermelha', 28.5, y2 - 1.7, { cor: '#b83a4b', tamanho: 2.7, negrito: true });
  box(doc, 98, y2 - 1.8, 11, 3.6, '#eaf4f1');
  doc.save().lineWidth(0.25).strokeColor('#164c44').circle(113, y2, 1.9).stroke().restore();
  txt(doc, 'A', 112.1, y2 - 1.15, { cor: '#164c44', tamanho: 2.2, negrito: true });
  txt(doc, 'Faixa verde 5 mm (cola) · alinhar letras iguais (A+A)', 116.5, y2 - 1.7, { cor: '#164c44', tamanho: 2.7, negrito: true });
}

function tesoura(doc, x, y, angulo = 0) {
  doc.save().translate(x, y).rotate(angulo).lineWidth(TESOURA.largura).strokeColor(TESOURA.cor);
  doc.circle(-2.7, -1.16, 0.92).stroke();
  doc.circle(-2.7, 1.16, 0.92).stroke();
  doc.moveTo(-1.86, -0.78).lineTo(0.25, 0.1).lineTo(3.85, 1.38).stroke();
  doc.moveTo(-1.86, 0.78).lineTo(0.25, -0.1).lineTo(3.85, -1.38).stroke();
  doc.restore();
}

function corteNaFolhaShort(doc, grupo, folha) {
  const { x, y, recorteW: w, recorteH: h } = FOLHA_SHORT;
  const converter = ([px, py]) => [px + x - folha.janela.x, py + y - folha.janela.y];
  const cabe = ([px, py]) => px >= x + 9 && px <= x + w - 9 && py >= y + 9 && py <= y + h - 9;
  const naPeca = (ps, [px, py]) => ps.reduce((dentro, [a, b], i) => {
    const [c, d] = ps.at(i - 1);
    return (b > py) !== (d > py) && px < (c - a) * (py - b) / (d - b) + a ? !dentro : dentro;
  }, false);

  for (const peca of grupo.pecas) {
    const ps = peca.corte;
    const sentido = Math.sign(ps.reduce((s, [a, b], i) => {
      const [c, d] = ps[(i + 1) % ps.length];
      return s + a * d - b * c;
    }, 0));
    const lados = ps.map((a, i) => {
      const b = ps[(i + 1) % ps.length];
      return { a, b, tamanho: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    }).filter(({ tamanho }) => tamanho >= 18).sort((a, b) => b.tamanho - a.tamanho);
    for (const { a, b, tamanho } of lados) {
      const nx = sentido * (b[1] - a[1]) / tamanho;
      const ny = -sentido * (b[0] - a[0]) / tamanho;
      const local = [0.5, 0.28, 0.72, 0.16, 0.84].map(t => meio(a, b, t)).find(p => {
        const fora = [p[0] + 6.4 * nx, p[1] + 6.4 * ny];
        return cabe(converter(p)) && cabe(converter(fora)) &&
          grupo.pecas.every(q => !naPeca(q.corte, fora));
      });
      if (!local) continue;
      const [px, py] = converter(local);
      tesoura(doc, px + 6.4 * nx, py + 6.4 * ny, Math.atan2(-ny, -nx) * 180 / Math.PI);
      traco(doc, [[px + 2.8 * nx, py + 2.8 * ny], [px + 0.35 * nx, py + 0.35 * ny]], TESOURA);
      break;
    }
  }
}

function cabecalhoFolhaMolde(doc, id, folha, nomeGrupo, demo, nivelRotulo) {
  pagina(doc);
  txt(doc, `${id} · ${nomeGrupo.toUpperCase()} · FOLHA ${folha.id}`, 11, 10, { cor: VERDE, tamanho: 3.9, negrito: true });
  txt(doc, `${demo ? 'DEMO · ' : ''}${nivelRotulo} · 100% A4`, 142, 10.3, { cor: demo ? VINHO : SUB, tamanho: 3.0, negrito: demo });
  const instrucoes = [
    folha.esq && `Aparar ESQ e colar em ${folha.esq}`,
    folha.cima && `Aparar TOPO e colar em ${folha.cima}`,
    folha.dir && `Faixa verde DIR recebe ${folha.dir}`,
    folha.baixo && `Faixa verde BAIXO recebe ${folha.baixo}`,
  ].filter(Boolean).join('  |  ') || 'Folha única deste grupo.';
  txt(doc, instrucoes, 11, 15.5, { cor: TEXTO, tamanho: 2.65 });
  traco(doc, [[11, 20.5], [202, 20.5]], { cor: '#d4dddf', largura: 0.22 });
}

function construirPecaCosPdf(modelo) {
  const m = modelo.medidas;
  const largMm = Math.round(m.larguraTiraCosCm * 100) / 10;
  const compMm = Math.round(m.comprimentoTiraCosCm * 100) / 10;
  const mCintMm = 10;
  const compUtil = compMm - 2 * mCintMm;
  const xFio = largMm + 8;
  const corte = [[0, 0], [largMm, 0], [largMm, compMm], [0, compMm], [0, 0]];
  const costura = [[mCintMm, mCintMm], [largMm - mCintMm, mCintMm], [largMm - mCintMm, compMm - mCintMm], [mCintMm, compMm - mCintMm], [mCintMm, mCintMm]];
  const q1 = mCintMm + compUtil * 0.25;
  const q2 = mCintMm + compUtil * 0.50;
  const q3 = mCintMm + compUtil * 0.75;
  const marcas = [
    { tipo: 'costura', pontos: costura },
    { tipo: 'dobra', pontos: [[largMm / 2, 0], [largMm / 2, compMm]] },
    { tipo: 'dobra', pontos: [[0, q1], [8, q1]] },
    { tipo: 'dobra', pontos: [[largMm - 8, q1], [largMm, q1]] },
    { tipo: 'dobra', pontos: [[0, q2], [8, q2]] },
    { tipo: 'dobra', pontos: [[largMm - 8, q2], [largMm, q2]] },
    { tipo: 'dobra', pontos: [[0, q3], [8, q3]] },
    { tipo: 'dobra', pontos: [[largMm - 8, q3], [largMm, q3]] },
  ];
  const texto = [
    { x: 14, y: 18, linhas: ['TIRA DO CÓS · Corte 1 tira', `${fmt(m.larguraTiraCosCm)} × ${fmt(m.comprimentoTiraCosCm)} cm (margem 1 cm)`, 'Dobrar ao meio no sentido comprido'] },
    { x: 14, y: 42, linhas: ['PONTA A · Centro Costas'] },
    { x: 14, y: q1 - 4, linhas: ['PIQUE 1 · Lateral'] },
    { x: 14, y: q2 - 4, linhas: ['PIQUE 2 · Centro Frente'] },
    { x: 14, y: q3 - 4, linhas: ['PIQUE 3 · Lateral'] },
    { x: 14, y: compMm - mCintMm - 10, linhas: ['PONTA B · Centro Costas (fechar anel 1 cm)'] },
  ];
  for (const yIni of [110, 335, 580, 835]) {
    if (yIni + 85 <= compMm - 10) {
      marcas.push({ tipo: 'fio', pontos: [[xFio, yIni], [xFio, yIni + 85]] });
      texto.push({ x: xFio + 4.5, y: yIni + 22, linhas: ['SENTIDO DO FIO', 'Paralelo à ourela', '(medir 2 pontas iguais)'] });
    }
  }
  return {
    id: 'T',
    nome: 'Tira do Cós',
    quantidade: 'Corte 1 tira',
    margensMm: { cintura: 10 },
    linha: [costura],
    corte,
    marcas,
    texto,
  };
}

export async function imprimirMoldeShort(arquivo, id, modelo) {
  const demo = Boolean(modelo.entradas?.demo);
  const m = modelo.medidas;
  const nivel = m.nivel;
  const pecaCos = construirPecaCosPdf(modelo);
  const grupos = [...modelo.pecas, pecaCos].map(p => paginar(
    tabuleiro(p.id, p.nome, [posicionar(p, 4, 4)], 4), FOLHA_SHORT));
  const total = 1 + grupos.reduce((n, g) => n + g.paginas.length, 0);
  await criarPdf(arquivo, 'Molde A4 do short / ' + id, doc => {
    cabecalho(doc, id, 'Molde em tamanho real', 'Frente, costas e tira do cós para corte no tecido.', demo, m.nivelRotulo);
    doc.save().lineWidth(0.32).strokeColor(TEXTO).rect(143, 51, 50, 50).stroke().restore();
    txt(doc, '5 × 5 cm', 157, 72, { tamanho: 5, negrito: true });
    paragrafo(doc, 'Imprima primeiro SÓ esta página em A4, a 100% (Tamanho real). Desative "ajustar à página". Meça os dois lados do quadrado pelo centro dos traços antes de imprimir o restante.', 15, 53, 117);
    paragrafo(doc, 'Monte um grupo de cada vez. Apare as bordas tracejadas vermelhas (ESQ/TOPO), alinhe as letras das cruzes (A+A, B+B) sobre a faixa verde de 5 mm do vizinho e cole com fita.', 15, 88, 117);
    txt(doc, 'Mapa de montagem das folhas (faixas verdes = cola · bordas vermelhas = aparar)', 15, 118, { cor: VERDE, tamanho: 3.85, negrito: true });
    mapa(doc, grupos[0], 15, 2, 56);
    mapa(doc, grupos[1], 77, 2 + grupos[0].paginas.length, 56);
    mapa(doc, grupos[2], 139, 2 + grupos[0].paginas.length + grupos[1].paginas.length, 56);

    box(doc, 15, 187, 180, 23, '#fef6e6');
    traco(doc, [[15, 187], [195, 187], [195, 210], [15, 210]], { cor: '#b85d19', largura: 0.35 }, true);
    txt(doc, 'ALERTA OBRIGATÓRIO · SENTIDO DO FIO DO TECIDO (ANTES DE CORTAR)', 19, 189.6, { cor: '#9c4409', tamanho: 3.25, negrito: true });
    doc.fillColor('#5c2d06').font('Helvetica').fontSize(3.05)
      .text('Alinhe a seta "SENTIDO DO FIO" de cada molde (Frente, Costas e Tira do Cós) exatamente paralela à ourela (borda firme de fábrica) do tecido. Meça com a fita métrica a distância da ponta superior e da ponta inferior da seta até a ourela: as duas medidas têm de ser idênticas em mm para o short não entortar após lavar.', 19, 194.6, { width: 172, lineGap: 0.9 });

    const vh = m.viesHongKongGancho;
    const textoCortePag1 = nivel === 'avancado' && vh
      ? `Recorte pela linha contínua (marcada com a tesoura) depois de montar. Margens deste molde (${m.nivelRotulo}): 1,5 cm nas laterais e entrepernas (Costura Francesa), 1,5 cm no gancho (Viés Hong Kong), 1,0 cm na cintura (Cós Embutido) e 2,0 cm na barra. A tira do cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) já está em tamanho real no grupo T; corte também ${vh.quantidadeTiras} tiras de viés a 45° (${fmt(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm).`
      : nivel === 'intermediario'
        ? `Recorte pela linha contínua (marcada com a tesoura) depois de montar. Margens deste molde (${m.nivelRotulo}): 1,5 cm nas laterais e entrepernas (Costura Francesa), 1,0 cm no gancho e na cintura, e 2,0 cm na barra. A tira do cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) já está impressa em tamanho real no grupo T (folhas T1.1–T5.1).`
        : `Recorte pela linha contínua (marcada com a tesoura) depois de montar. Margens deste molde (${m.nivelRotulo}): 1,0 cm em todas as costuras e 2,0 cm na barra. A tira retangular do cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) já está impressa em tamanho real no grupo T (folhas T1.1–T5.1).`;
    doc.fillColor(TEXTO).font('Helvetica').fontSize(3.4)
      .text(textoCortePag1, 15, 214, { width: 180, lineGap: 1.0 });
    if (demo) {
      box(doc, 15, 236, 180, 12.5, '#fbecee');
      doc.fillColor(VINHO).font('Helvetica-Bold').fontSize(2.95)
        .text('AVISO: ' + AVISO_DEMO_SHORT + ' — preencha e confirme as medidas ausentes antes de cortar o tecido.', 18, 238.5, { width: 174 });
    }
    legenda(doc, 254, true);
    rodape(doc, `Folha de calibração e montagem · 100% · ${m.nivelRotulo}`, 1, total);
    let numero = 1;
    for (const grupo of grupos) {
      for (const folha of grupo.paginas) {
        cabecalhoFolhaMolde(doc, id, folha, grupo.nome, demo, m.nivelRotulo);
        janelaImpressa(doc, grupo, folha, FOLHA_SHORT);
        corteNaFolhaShort(doc, grupo, folha);
        legenda(doc, 277.6, true);
        rodape(doc, 'A4 / 100%  ·  Consulte o mapa da página 1.', ++numero, total);
      }
    }
  });
  return grupos.map(({ id, linhasMapa, paginas }) => ({ id, linhasMapa, paginas }));
}

function silhueta(doc, peca, x, y, escala, espelho = false, costuras = false) {
  const t = pontos => pontos.map(([px, py]) => [x + (espelho ? -px : px) * escala, y + py * escala]);
  traco(doc, t(costuras ? peca.linha : peca.corte), CONTORNO, true);
  if (costuras) {
    for (const nome of ['lateral', 'interna']) traco(doc, t(peca.bordas[nome]), DESTAQUE);
  } else {
    for (const mk of peca.marcas.filter(m => m.tipo !== 'pique')) {
      const marcas = mk.tipo === 'fio' ? seta(t(mk.pontos)) : [t(mk.pontos)];
      for (const pontos of marcas) traco(doc, pontos, ESTILO[mk.tipo]);
    }
  }
}

function paginaOndeMedir(doc, id, modelo, total) {
  const e = modelo.entradas;
  const m = modelo.medidas;
  const sep = modelo.separacaoMedidas;
  const ref = sep.referenciaRoupaCm;
  cabecalho(doc, id, 'Onde medir e separação de dados', 'Corpo, referência (quando houver), folgas, peça pronta e corte — sem misturar.', Boolean(e.demo), m.nivelRotulo);

  box(doc, 15, 42, 87, 78, PAPEL);
  txt(doc, 'CORPO SENTADO (GANCHO VERTICAL)', 19, 46, { cor: VERDE, tamanho: 3.1, negrito: true });
  traco(doc, [[28, 97], [68, 97], [68, 113]], { cor: '#7d8a8e', largura: 0.8 });
  traco(doc, [[32, 97], [32, 113]], { cor: '#7d8a8e', largura: 0.8 });
  traco(doc, [[37, 56], [38, 76], [38, 95], [64, 95], [68, 113]], { cor: TEXTO, largura: 0.6 });
  traco(doc, [[49, 56], [51, 74], [73, 84], [76, 113]], { cor: TEXTO, largura: 0.6 });
  traco(doc, [[38, 69], [50, 69]], { cor: VERDE, largura: 0.6 });
  traco(doc, [[30, 69], [30, 95]], { cor: VINHO, largura: 0.6 });
  txt(doc, `${fmt(e.alturaGanchoSentadaCm)} cm`, 17, 81, { cor: VINHO, tamanho: 2.9, negrito: true });
  txt(doc, 'Topo do cós até a cadeira', 18, 102, { cor: VINHO, tamanho: 2.5 });
  txt(doc, 'NÃO é a costura curva!', 18, 108, { cor: TEXTO, tamanho: 2.6, negrito: true });
  txt(doc, `Coxa: ${fmt(e.coxaCm)} cm`, 62, 62, { cor: VERDE, tamanho: 2.7, negrito: true });
  txt(doc, `Quadril: ${fmt(e.quadrilCm)} cm`, 62, 69, { cor: SUB, tamanho: 2.6 });

  box(doc, 108, 42, 87, 78, PAPEL);
  txt(doc, ref.usada ? 'SHORTS DE REFERÊNCIA NA MESA' : 'PEÇA PRONTA PREVISTA NA MESA', 112, 46, { cor: VERDE, tamanho: 3.0, negrito: true });
  traco(doc, [[128, 56], [174, 56], [178, 92], [156, 92], [151, 79], [146, 92], [124, 92]], CONTORNO, true);
  traco(doc, [[128, 61], [174, 61]], { cor: VERDE, largura: 0.35, traco: [1.5, 1] });
  traco(doc, [[121, 56], [121, 92]], { cor: VERDE, largura: 0.5 });
  txt(doc, `${fmt(ref.usada ? ref.lateralTotalCm : m.lateralProntaCm)}`, 111, 72, { cor: VERDE, tamanho: 2.9, negrito: true });
  traco(doc, [[151, 56], [151, 79]], { cor: VINHO, largura: 0.45, traco: [1.5, 1] });
  txt(doc, 'Gancho F/C', 153, 68, { cor: VINHO, tamanho: 2.5, negrito: true });
  txt(doc, `Ent: ${fmt(ref.usada ? ref.entrepernaCm : m.entrepernaCm)}`, 156, 85, { cor: VERDE, tamanho: 2.5, negrito: true });
  txt(doc, 'Lateral = cós + corpo abaixo do cós.', 112, 101, { cor: TEXTO, tamanho: 2.55 });
  txt(doc, ref.usada ? 'Cós: meça em repouso e liso (aberto).' : 'Bloco calculado pelas medidas do corpo.', 112, 107, { cor: SUB, tamanho: 2.55 });

  let y = 127;
  y = blocoCompacto(doc, 15, y, 180, '1. Medidas do corpo (sem folga nem margem)',
    `Cintura na altura do cós: ${fmt(sep.corpoCm.cinturaCm)} cm | Quadril mais largo: ${fmt(sep.corpoCm.quadrilCm)} cm | Coxa: ${fmt(sep.corpoCm.coxaCm)} cm | Gancho sentada (vertical até o assento): ${fmt(sep.corpoCm.alturaGanchoSentadaCm)} cm.`) + 3.5;

  const textoRef = ref.usada
    ? `Lateral total: ${fmt(ref.lateralTotalCm)} cm (${fmt(ref.corpoAbaixoDoCosCm)} cm abaixo do cós + ${fmt(ref.alturaCosCm)} cm do cós) | Entreperna: ${fmt(ref.entrepernaCm)} cm | Gancho frente ${fmt(ref.ganchoFrenteComCosCm)} cm e costas ${fmt(ref.ganchoCostasComCosCm)} cm | Cós em repouso: ${ref.voltaCosEmRepousoCm != null ? fmt(ref.voltaCosEmRepousoCm) + ' cm' : 'a medir'} | Cós liso aberto: ${ref.voltaCosAbertoCm != null ? fmt(ref.voltaCosAbertoCm) + ' cm' : 'a medir'}.`
    : 'Nenhuma peça pronta usada como referência: o bloco foi traçado diretamente sobre as suas medidas corporais com folgas de conforto para tecido plano.';
  y = blocoCompacto(doc, 15, y, 180, '2. Peça de referência (opcional)', textoRef) + 3.5;

  y = blocoCompacto(doc, 15, y, 180, '3. Folgas aplicadas para tecido plano sem elasticidade (' + e.tecido + ')',
    `Folga no quadril: +${fmt(sep.folgasCm.folgaQuadrilCm)} cm | Folga na coxa: +${fmt(sep.folgasCm.folgaCoxaCm)} cm | Abertura do cós sem elástico sobre o quadril: +${fmt(sep.folgasCm.folgaAberturaSobreQuadrilCm)} cm (${sep.folgasCm.passaPeloQuadril ? 'PASSA pelo quadril sem zíper' : 'ATENÇÃO: ampliar abertura'}) | Excesso a franzir na cintura: ${fmt(sep.folgasCm.tecidoParaFranzirNaCinturaCm)} cm | Folga interna do canal: +${fmt(sep.folgasCm.folgaCanalMm)} mm.`) + 3.5;

  y = blocoCompacto(doc, 15, y, 180, '4. Medidas da peça pronta prevista (molde montado)',
    `Lateral pronta: ${fmt(m.lateralProntaCm)} cm (${fmt(m.lateralAbaixoDoCosCm)} cm abaixo do cós + ${fmt(m.cosUtilCm)} cm do canal do cós) | Entreperna: ${fmt(m.entrepernaCm)} cm | Gancho frente ${fmt(m.ganchoFrenteComCosCm)} cm / costas ${fmt(m.ganchoCostasComCosCm)} cm | Abertura do cós antes do elástico: ${fmt(m.aberturaAntesDoElasticoCm)} cm | Boca de cada perna: ${fmt(m.bocaPernaCm)} cm.`) + 3.5;

  const vh = m.viesHongKongGancho;
  const textoBloco5 = m.nivel === 'avancado' && vh
    ? `Nível 3 Avançado — Cortar 2 Frentes espelho e 2 Costas espelho (margens inclusas: 1,5 cm laterais/entrepernas/gancho, 1 cm cintura, 2 cm barra) + 1 tira cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm, já inclui +3 mm p/ cós embutido) + ${vh.quantidadeTiras} tiras de viés fino a 45° (${fmt(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm). Elástico ${fmt(e.larguraElasticoCm)} cm: comece com ${fmt(sep.corteCm.elasticoSeparado.pontoDePartidaProvaCm)} cm provisórios e ajuste no corpo.`
    : m.nivel === 'intermediario'
      ? `Nível 2 Intermediário — Cortar 2 Frentes espelho e 2 Costas espelho (margens inclusas: 1,5 cm laterais/entrepernas p/ Costura Francesa, 1,0 cm gancho e cintura, 2,0 cm barra) + 1 tira cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm). Elástico ${fmt(e.larguraElasticoCm)} cm: comece com ${fmt(sep.corteCm.elasticoSeparado.pontoDePartidaProvaCm)} cm provisórios e ajuste no corpo.`
      : `Nível 1 Iniciante — Cortar 2 Frentes espelhadas e 2 Costas espelhadas (margens já inclusas: 1 cm em todas as costuras e 2 cm na barra) + 1 tira do cós de ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm. Elástico de ${fmt(e.larguraElasticoCm)} cm: NÃO cortar antes da prova; comece com ${fmt(sep.corteCm.elasticoSeparado.pontoDePartidaProvaCm)} cm provisórios, teste no quadril (${fmt(e.quadrilCm)} cm) e ajuste na cintura.`;
  blocoCompacto(doc, 15, y, 180, '5. Medidas de corte e elástico separado (a provar no corpo)', textoBloco5);
  rodape(doc, 'Página 1 · Referência de medição e valores separados', 1, total);
}

function paginaGlossarioECorte(doc, id, modelo, total) {
  const e = modelo.entradas;
  const m = modelo.medidas;
  const enc = modelo.encaixeTecido;
  const nivel = m.nivel;
  cabecalho(doc, id, 'Glossário e corte no tecido', 'Termos essenciais na mesa + como cortar as peças em espelho.', Boolean(e.demo), m.nivelRotulo);

  const caixaPecas = modelo.pecas.map(p => caixa(p.corte));
  const maxAltura = Math.max(...caixaPecas.map(({ y, baixo }) => baixo - y));
  const maxLargura = Math.max(...caixaPecas.map(({ x, direita }) => direita - x));
  const escala = Math.min(46 / maxAltura, 52 / maxLargura);
  box(doc, 15, 42, 180, 68, PAPEL);
  for (const [i, p] of modelo.pecas.entries()) {
    const b = caixaPecas[i];
    const x = 28 + 90 * i;
    txt(doc, p.nome.toUpperCase() + ' (cortar 2 em espelho)', x, 46, { cor: VERDE, tamanho: 3.1, negrito: true });
    silhueta(doc, p, x - b.x * escala, 52.5 - b.y * escala, escala);
  }
  legenda(doc, 104.5);

  let y = 117;
  const vh = m.viesHongKongGancho;
  const textoTermos = nivel === 'avancado'
    ? '• Direito e Avesso: direito é a face externa/estampada; avesso é a interna. Na Costura Francesa você costura 1º pelo Direito (0,5 cm), apara para 3 mm e fecha pelo Avesso (1,0 cm) — consumindo 1,5 cm e escondendo 100% dos fios!\n' +
      '• Viés Hong Kong (45°): tira fina a 45° (2,5 cm) que encapa a margem aberta de 1,5 cm do gancho (Claire Shaeffer PDF p. 400).\n' +
      '• Cós Embutido na vala: dobra vincada de 1 cm no cós (com +3 mm de folga) que cobre a costura interna pelo avesso sem bordas cruas.\n' +
      '• Fio e Piques: seta do fio paralela à ourela. Piques com até 3 mm: 1 pique = lateral; 2 piques = entreperna.'
    : nivel === 'intermediario'
      ? '• Direito e Avesso: direito é o lado bonito/estampado que fica para fora; avesso é o lado interno.\n' +
        '• Costura Francesa (1,5 cm nas pernas): 1ª costura com avesso encostado no avesso (0,5 cm pelo direito), apara para 3 mm, vira direito com direito e costura a 1,0 cm pelo avesso — esconde todos os fios das pernas sem precisar de overloque.\n' +
        '• Gancho e Cós Práticos (1,0 cm): o gancho e o cós mantêm margem simples de 1,0 cm com zigue-zague/chuleado para agilizar a montagem.\n' +
        '• Fio e Piques curtos (máx. 3 mm): 1 pique = lateral; 2 piques = entreperna.'
      : '• Direito e Avesso: direito é o lado bonito/estampado que fica para fora; avesso é o lado interno. "Direito com direito" significa encostar as duas faces bonitas juntas para costurar pelo avesso.\n' +
        '• Ourela e Fio do tecido: ourela é a borda de fábrica que não desfia. A seta do fio no molde deve ficar à mesma distância da ourela nas duas pontas para o shorts não torcer na perna.\n' +
        '• Margem de costura (1 cm) e Piques: margem é a faixa entre a borda cortada e a linha tracejada onde você costura. Piques são risquinhos curtos: 1 pique = lateral; 2 piques = entreperna.\n' +
        '• Alinhavo, Ponto Atrás e Retrocesso: alinhavo é costura provisória frouxa para testar antes da costura definitiva. Ponto atrás é costura firme à mão. Retrocesso são 3 pontinhos para frente e para trás na máquina para não descosturar.';
  y = blocoCompacto(doc, 15, y, 180, 'Termos que você vai usar neste nível', textoTermos) + 4;

  const textoCorte = nivel === 'avancado' && vh
    ? `1) Lave, seque e passe o tecido (${e.tecido}) antes de cortar. 2) Estenda em camada única (vire o molde como folha de livro para espelhar) ou dobre direito com direito e corte 2 Frentes + 2 Costas. 3) Corte 1 tira do cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm) e ${vh.quantidadeTiras} tiras de viés a 45° (${fmt(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm). 4) Marque os piques (máx. 3 mm) e a barra (2 cm) com giz.`
    : `1) Lave, seque e passe a ferro o tecido (${e.tecido}) antes de cortar. 2) Estenda numa camada só com o direito para cima (ou dobre direito com direito). Se cortar em uma camada: corte uma Frente com o molde virado para cima e a segunda Frente virando o papel de cabeça para baixo como folha de livro. Repita nas Costas. 3) Corte também 1 tira retangular de ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm para o cós. 4) Transfira os piques (1 lateral, 2 entreperna) e a dobra da barra (2 cm) para o avesso com giz removível.`;
  y = blocoCompacto(doc, 15, y, 180, 'Como cortar certo (sem inverter os lados)', textoCorte) + 4;
  blocoCompacto(doc, 15, y, 180, 'Encaixe na largura útil do tecido (' + fmt(enc.larguraUtilCm) + ' cm)',
    `${enc.observacaoLargura} Disposição: ${enc.disposicao} Consumo mínimo estimado: ${enc.consumoMinimoComMargemCm} cm de comprimento.`);
  rodape(doc, 'Página 2 · Glossário e corte em espelho', 2, total);
}

function paginaPernas(doc, id, modelo, total) {
  const m = modelo.medidas;
  const usaFrancesa = m.nivel === 'intermediario' || m.nivel === 'avancado';
  cabecalho(doc, id,
    usaFrancesa ? 'Etapa 1 · Costura Francesa nas duas pernas (1,5 cm)' : 'Etapa 1 · Costure as duas pernas (1,0 cm)',
    usaFrancesa ? 'Avesso limpo nas laterais (1 pique) e entrepernas (2 piques) em duas passadas.' : 'Feche a lateral (1 pique) e a entreperna (2 piques) de cada par separadamente.',
    Boolean(modelo.entradas.demo), m.nivelRotulo);
  box(doc, 15, 42, 180, 74, FUNDO);
  const [p, q] = modelo.pecas;
  const b = caixa(q.linha);
  const escala = Math.min(46 / (b.baixo - b.y), 44 / (b.direita - b.x));
  const y0 = 56 - b.y * escala;
  for (const [i, espelho] of [false, true].entries()) {
    const x = i ? 168 : 42;
    txt(doc, 'PERNA ' + (i + 1) + (usaFrancesa ? ' (1º Avesso c/ Avesso)' : ' (Direito com direito)'), i ? 118 : 30, 47, { cor: VERDE, tamanho: 3.1, negrito: true });
    const costas = q.linha.map(([px, py]) => [x + (espelho ? -px : px) * escala, y0 + py * escala]);
    traco(doc, costas, CONTORNO, true);
    silhueta(doc, p, x, y0, escala, espelho, true);
  }
  txt(doc, 'Linhas verdes grossas = laterais (1 pique) e entrepernas (2 piques). Topo, gancho e barra ficam ABERTOS.', 22, 108, { tamanho: 2.95, negrito: true });

  let y = 122;
  if (usaFrancesa) {
    y = blocoCompacto(doc, 15, y, 180, 'Passo 1 · 1ª Costura pelo DIREITO (0,5 cm) e corte para 3 mm',
      'Encoste AVESSO com AVESSO (estampas para fora!). Alinhe 1 pique na lateral e 2 piques na entreperna. Costure a 0,5 cm (5 mm) do topo à barra nas laterais e do bico do gancho à barra nas entrepernas, mantendo o tecido firme sem esticar. Em seguida, apare a margem sobrando deixando apenas 3 mm bem rentinhos.') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Passo 2 · Virar, vincar no ferro e 2ª Costura pelo AVESSO (1,0 cm)',
      'Vire cada perna deixando DIREITO com DIREITO (estampas para dentro). Passe a ferro empurrando bem a quina da costura para fora. Costure pelo avesso a 1,0 cm (10 mm): 0,5 + 1,0 = exatos 1,5 cm da margem do molde! As bordas cruas ficam presas dentro do túnel.') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'À máquina ou à mão (Reader\'s Digest pp. 88–90)',
      '• À máquina: ponto reto de 2,2 mm com retrocesso nas pontas; não precisa passar zigue-zague nem overloque nas pernas. • À mão: ponto atrás firme de 2–3 mm nas duas passadas (0,5 cm depois 1,0 cm).') + 3.5;
    box(doc, 15, y, 180, 29, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira pelo lado direito (e erro mais provável)',
      'Conferência: olhando pelo DIREITO, nenhum fio da margem pode escapar para fora da costura (se aparecer fiapo, a 1ª margem não foi aparada a 3 mm). Erro mais provável: fechar a curva do gancho junto com a entreperna.', VINHO);
  } else {
    y = blocoCompacto(doc, 15, y, 180, 'Peças e posição na mesa',
      'Pegue 1 Frente esquerda + 1 Costas esquerda (e depois o par direito). Deixe o lado estampado das Costas para cima e coloque a Frente por cima com a estampa para baixo (direito com direito, avesso para fora). Alinhe 1 pique na borda externa (lateral) e 2 piques na borda interna curta (entreperna).') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Onde começar, parar e qual margem seguir',
      'Alfinete perpendicularmente à borda. Costure cada lateral do topo (cintura) até a borda da barra a exatos 1 cm da borda crua. Depois costure cada entreperna do bico do gancho até a borda da barra a 1 cm. Deixe topo, curvas do gancho e boca da perna ABERTOS.') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'À máquina ou à mão + acabamento contra desfiamento',
      '• À máquina: ponto reto de 2,2 a 2,5 mm com retrocesso no início e fim; tire cada alfinete antes da agulha. • À mão: ponto atrás curto (2–3 mm) firme.\n' +
      '• Acabamento simples: passe zigue-zague médio (ou chuleado à mão) nas bordas cruas da lateral e entreperna para o tecido não desfiar e abra as margens com o ferro.') + 3.5;
    box(doc, 15, y, 180, 29, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira antes de seguir (e erro mais provável)',
      'Conferência: abrindo cada tubo, Frente e Costas formam duas pernas espelhadas sem torção na barra. Erro mais provável: juntar dois lados esquerdos ou fechar a curva do gancho junto com a entreperna.', VINHO);
  }
  rodape(doc, 'Página 3 · Etapa 1: Costura das pernas', 3, total);
}

function paginaGancho(doc, id, modelo, total) {
  const m = modelo.medidas;
  const nivel = m.nivel;
  const couture = nivel === 'avancado';
  const vh = m.viesHongKongGancho;
  cabecalho(doc, id,
    couture ? 'Etapa 2 · Gancho em U (1,5 cm) + Viés Fino Hong Kong' : 'Etapa 2 · Una as pernas pelo gancho em U (1,0 cm)',
    'O gancho é a curva central que liga frente, fundo entrepernas e costas.',
    Boolean(modelo.entradas.demo), m.nivelRotulo);
  box(doc, 15, 42, 180, 74, FUNDO);
  txt(doc, '1. VIRE SÓ UMA PERNA PARA O DIREITO', 21, 47, { cor: VERDE, tamanho: 3, negrito: true });
  traco(doc, [[26, 61], [48, 61], [48, 72], [43, 78], [43, 94], [28, 94]], CONTORNO, true);
  traco(doc, [[76, 59], [90, 59], [91, 105], [60, 105], [60, 81], [69, 75], [73, 75]], CONTORNO, true);
  for (const pts of seta([[49, 68], [67, 81]])) traco(doc, pts, DESTAQUE);
  txt(doc, 'Direito', 27, 97, { tamanho: 2.8 });
  txt(doc, 'Avesso', 69, 108, { tamanho: 2.8 });

  txt(doc, couture ? '2. CURVA EM U (1,5 cm) + HONG KONG' : '2. COSTURE A CURVA EM U (1,0 cm)', 113, 47, { cor: VERDE, tamanho: 3, negrito: true });
  txt(doc, 'Topo Frente', 111, 61, { tamanho: 2.7 });
  txt(doc, 'Topo Costas', 165, 60, { tamanho: 2.7 });
  traco(doc, [[120, 66], [122, 79], [128, 90], [137, 96], [147, 99], [157, 95], [165, 86], [170, 75], [173, 64]], DESTAQUE);
  traco(doc, [[147, 94], [147, 103]], CONTORNO);
  txt(doc, 'Encontro exato das entrepernas', 124, 106, { tamanho: 2.7, negrito: true });

  let y = 122;
  if (couture && vh) {
    y = blocoCompacto(doc, 15, y, 180, 'Como posicionar e costurar o U a 1,5 cm (Palmer PDF pp. 40–42 & Reader\'s Digest p. 96)',
      'Deixe a Perna 1 pelo AVESSO e vista a Perna 2 (pelo DIREITO) dentro dela. Tombe uma Costura Francesa da entreperna para a esquerda e a outra para a direita formando a cruz exata. Costure a curva em U a 1,5 cm (ponto 2,0 mm) e passe uma 2ª COSTURA DE REFORÇO a 2 mm nos 12 cm do fundo. NUNCA dê piques no fundo!') + 3.2;
    y = blocoCompacto(doc, 15, y, 180, `Acabamento com Viés Fino Hong Kong (${fmt(vh.larguraCorteCm)} cm a 45° — Shaeffer PDF p. 400)`,
      'Abra as duas margens de 1,5 cm do gancho separadamente: (1) Alinhe uma tira de viés Direito c/ Direito sobre a borda de cada margem e costure a 6 mm (0,6 cm); (2) Vire o viés envolvendo a borda crua para trás (sem dobrar a ponta de trás p/ não engrossar!); (3) Costure pelo lado bonito do viés na vala da 1ª costura e apare rente atrás.') + 3.2;
    y = blocoCompacto(doc, 15, y, 180, 'Por que Hong Kong no gancho em vez de Costura Francesa?',
      'Na curva fechada em U, a Costura Francesa cria um túnel rígido que pode repuxar; o Viés Hong Kong em tecido leve acompanha a curva a 45° perfeitamente macio e preserva a resistência ao sentar.') + 3.2;
    box(doc, 15, y, 180, 29, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira puxando a perna (e erro mais provável)',
      'Desvire o short: as entrepernas formam uma cruz (+) exata e por dentro você vê duas margens encapadas pelo viés macio. Erro mais provável: costurar o viés prendendo o corpo do short junto (passe só na aba da margem de 1,5 cm!).', VINHO);
  } else {
    y = blocoCompacto(doc, 15, y, 180, 'Como posicionar (um tubo dentro do outro — Palmer PDF p. 40)',
      'Deixe a Perna 1 pelo AVESSO. Vire APENAS a Perna 2 para o lado DIREITO (estampa para fora) e enfie-a inteira por dentro da Perna 1. Assim, as estampas das duas pernas se encostam por dentro e só o avesso fica à vista por fora.') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Travar a cruz das entrepernas sem calombo (Reader\'s Digest PDF p. 100)',
      `1º Alfinete: junte as duas costuras da entreperna no fundo do U, tombando uma margem para a esquerda e a outra para a direita. 2º e 3º Alfinetes: prenda o topo da Frente (${fmt(m.ganchoFrenteComCosCm)} cm) e o topo das Costas (${fmt(m.ganchoCostasComCosCm)} cm). Alinhave a curva e costure a 1,0 cm pegando só as 2 camadas que formam o U.`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Reforço duplo no fundo do U e PROIBIÇÃO de piques (Palmer PDF p. 42)',
      'Ponto reto curto (2,0 mm) na máquina ou ponto atrás miúdo (2 mm) à mão. Passe uma 2ª COSTURA DE REFORÇO a 2 mm dentro da primeira nos 12 cm do fundo da curva. NUNCA dê piques de tesoura na curva inferior do gancho! Acabe as duas margens juntas em zigue-zague ou chuleado.') + 3.5;
    box(doc, 15, y, 180, 31, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira puxando a perna (e erro mais provável)',
      'Puxe a perna de dentro para fora e olhe pelo direito: as laterais ficam para fora e as entrepernas formam uma cruz (+) perfeita sem degrau. Erro mais provável: costurar as 4 camadas juntas (fechando a boca do short) ou dar piques no fundo da curva.', VINHO);
  }
  rodape(doc, 'Página 4 · Etapa 2: União do gancho em U', 4, total);
}

function paginaCos(doc, id, modelo, total) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const couture = m.nivel === 'avancado';
  cabecalho(doc, id,
    couture ? 'Etapa 3 · Cós Embutido (sem fio à mostra)' : 'Etapa 3 · Monte o canal do cós',
    couture ? 'Borda interna dobrada no ferro (+3 mm de folga) e fechada na vala com vão de 8 cm.' : 'A faixa dupla protege o elástico sem torcer. Deixe 8 cm abertos para passar o elástico.',
    Boolean(e.demo), m.nivelRotulo);

  box(doc, 15, 42, 180, 48, FUNDO);
  txt(doc, `TIRA DO CÓS: ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm`, 22, 47, { cor: VERDE, tamanho: 3.1, negrito: true });
  traco(doc, [[22, 55], [82, 55], [82, 74], [22, 74]], CONTORNO, true);
  traco(doc, [[22, 64.5], [82, 64.5]], ESTILO.dobra);
  txt(doc, couture ? 'Dobre 1 borda 1 cm + meio' : 'Dobre ao meio (avesso c/ avesso)', 24, 58, { tamanho: 2.7 });
  for (const pts of seta([[88, 64.5], [103, 64.5]])) traco(doc, pts, DESTAQUE);
  txt(doc, `Canal útil: ${fmt(m.cosUtilCm)} cm (elástico ${fmt(e.larguraElasticoCm)} cm)`, 111, 47, { cor: VERDE, tamanho: 3, negrito: true });
  traco(doc, [[111, 58], [186, 58], [186, 70], [111, 70]], CONTORNO, true);
  traco(doc, [[111, 67], [150, 67]], ESTILO.costura);
  traco(doc, [[165, 67], [186, 67]], ESTILO.costura);
  txt(doc, 'Deixe 8 cm abertos aqui', 143, 74, { cor: VINHO, tamanho: 2.8, negrito: true });

  let y = 97;
  if (couture) {
    y = blocoCompacto(doc, 15, y, 180, '1. Feche o anel e vinque a borda interna de 1 cm no ferro',
      `Feche as pontas curtas da tira (${fmt(m.larguraTiraCosCm)} cm) a 1 cm, prenda uma fitinha na emenda (marca as Costas) e abra a margem a ferro. Em UMA das bordas longas do anel, dobre exatamente 1,0 cm para o avesso e vinque bem com o ferro (a tira já tem +3 mm extras para essa dobra cobrir a 1ª costura por dentro!).`) + 3.2;
    y = blocoCompacto(doc, 15, y, 180, '2. Pregue a borda NÃO dobrada Direito c/ Direito no topo do short (1 cm)',
      'Alinhe a borda não vincada do cós direito com direito contra o topo do short (1 única folha do cós contra 1 folha do short), dividindo em 4 partes iguais (Frente, Costas e Laterais). Costure toda a volta a 1,0 cm.') + 3.2;
    y = blocoCompacto(doc, 15, y, 180, '3. Dobre para dentro e pesponte na vala deixando 8 cm abertos nas costas',
      'Vire o cós para cima, empurre as margens de 1 cm para dentro do cós e dobre a borda vincada para o avesso, cobrindo 2 a 3 mm além da 1ª costura. Alinhave pelo avesso e costure pelo DIREITO exatamente no sulco entre o cós e o short — parando 4 cm antes e recomeçando 4 cm depois da emenda das costas (vão de 8 cm!).') + 3.2;
    box(doc, 15, y, 180, 30, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Conferência do Cós Embutido (e erro mais provável)',
      `Por dentro e por fora só se vê o direito do tecido — nenhuma margem crua aparece! Teste seu elástico de ${fmt(e.larguraElasticoCm)} cm no canal (${fmt(m.cosUtilCm)} cm). Erro mais provável: não cobrir os 2 mm além da 1ª costura por dentro.`, VINHO);
  } else {
    y = blocoCompacto(doc, 15, y, 180, '1. Feche a tira em anel e dobre ao meio no ferro',
      `Encoste as duas pontas curtas da tira (${fmt(m.larguraTiraCosCm)} cm) direito com direito. Costure a 1 cm, abra a margem com o ferro e vire o anel. Dobre a faixa ao meio no comprimento (${fmt(Math.round((m.larguraTiraCosCm / 2) * 10) / 10)} cm de altura) com o avesso para dentro (estampa para fora) e passe com o ferro.`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '2. Prenda o cós ao redor do topo do short',
      'Deixe o short do lado direito. Envolva o topo do short com o anel do cós por fora, com a dobra vincada voltada para baixo (para a barra) e as duas bordas cruas da tira alinhadas à borda crua do topo do short. Coloque a emenda da faixa no centro das costas e alinhe nos 4 pontos (frente, costas e laterais).') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '3. Costure as 3 camadas deixando 8 cm abertos',
      'Costure a 1 cm da borda ao redor da cintura (prendendo as 2 camadas da tira + 1 camada do short), mas PARE 4 cm antes do centro das costas e RECOMECE 4 cm depois dele, deixando um vão de 8 cm para passar o elástico. Dê retrocesso firme nas duas pontas desse vão. Depois vire o cós para cima e dê zigue-zague/chuleado na margem (fora do vão).') + 3.5;
    box(doc, 15, y, 180, 32, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Conferência antes do elástico (e erro mais provável)',
      `Teste seu elástico de ${fmt(e.larguraElasticoCm)} cm no canal de ${fmt(m.cosUtilCm)} cm — ele precisa correr liso sem dobrar. A abertura tem ${fmt(m.aberturaAntesDoElasticoCm)} cm e gera ${fmt(m.tecidoParaFranzirNaCinturaCm)} cm de franzido na cintura. Erro mais provável: costurar o vão inteiro por engano.`, VINHO);
  }
  rodape(doc, 'Página 5 · Etapa 3: Canal do cós', 5, total);
}

function paginaElastico(doc, id, modelo, total) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const pontoPartida = modelo.separacaoMedidas.corteCm.elasticoSeparado.pontoDePartidaProvaCm;
  cabecalho(doc, id, 'Etapa 4 · Passe o elástico e ajuste no corpo', 'Não corte o elástico definitivo no chute: prove antes no quadril e sentada.', Boolean(e.demo), m.nivelRotulo);

  box(doc, 15, 42, 180, 42, FUNDO);
  traco(doc, [[28, 52], [112, 52], [112, 60], [28, 60]], CONTORNO, true);
  traco(doc, [[95, 56], [176, 56], [176, 64], [95, 64]], CONTORNO, true);
  traco(doc, [[95, 52], [112, 52], [112, 64], [95, 64]], ESTILO.costura, true);
  txt(doc, 'Sobreponha 2,5 cm (NÃO torça o elástico dentro do canal!)', 56, 69, { cor: VERDE, tamanho: 3, negrito: true });
  txt(doc, 'Prenda a ponta solta por fora com um alfinete para ela não fugir para dentro do canal.', 28, 76, { cor: SUB, tamanho: 2.8 });

  let y = 92;
  y = blocoCompacto(doc, 15, y, 180, '1. Conduza o elástico sem torcer (Palmer PDF pp. 112 e 116)',
    `Separe o elástico de ${fmt(e.larguraElasticoCm)} cm (NÃO corte na medida final ainda; teste com ~${fmt(pontoPartida)} cm + 2,5 cm de sobreposição). Prenda um alfinete de segurança grande numa ponta e prenda a outra ponta POR FORA do vão de 8 cm com outro alfinete para ela não sumir lá dentro. Empurre o alfinete pelo túnel.`) + 3.5;
  y = blocoCompacto(doc, 15, y, 180, '2. Prove no corpo ANTES de costurar o elástico',
    `Quando o alfinete sair pelo vão, passe os dedos pela cintura para confirmar que a fita não virou. Sobreponha 2,5 cm das pontas e prenda com o alfinete de segurança. Vista o short: (a) teste se passa pelo quadril (${fmt(e.quadrilCm)} cm) sem forçar costura; (b) sente e respire para achar o ponto exato de conforto na cintura (${fmt(e.cinturaCm)} cm).`) + 3.5;
  y = blocoCompacto(doc, 15, y, 180, '3. Feche em quadrado com X + 4 costurinhas anti-giro (Palmer PDF p. 116)',
    'Corte o excesso mantendo 2,5 cm sobrepostos e costure um quadrado com um X no meio (nunca costure topo com topo!). Feche o vão de 8 cm e estique o cós para passar 4 costurinhas verticais bem sobre as 4 costuras (Frente, Costas e 2 Laterais) para o elástico nunca enrolar no corpo.') + 3.5;
  box(doc, 15, y, 180, 29, PAPEL);
  blocoCompacto(doc, 19, y + 3, 172, 'Conferência e dica para não vestir ao contrário (Palmer PDF p. 115)',
    `Prenda uma fitinha/etiqueta na costura interna das costas do cós (o gancho traseiro tem ${fmt(m.ganchoCostasComCosCm)} cm e o dianteiro ${fmt(m.ganchoFrenteComCosCm)} cm). Erro mais provável: torcer meia volta dentro do canal ou esquecer as 4 travas verticais.`, VINHO);
  rodape(doc, 'Página 6 · Etapa 4: Elástico e ajuste', 6, total);
}

function paginaBarraEProva(doc, id, modelo, total) {
  const m = modelo.medidas;
  cabecalho(doc, id, 'Etapa 5 · Barra e Kit de Prova Costurada', 'Dobre a barra provisoriamente primeiro, prove no corpo e confira os quatro pontos.', Boolean(modelo.entradas.demo), m.nivelRotulo);

  let y = 44;
  y = blocoCompacto(doc, 15, y, 180, 'Como fazer a barra de 2 cm (prova e definitivo)',
    '• Para a prova: apenas dobre 2 cm para o avesso na linha marcada, vincando com ferro ou alinhavo largo, para poder soltar ou ajustar o comprimento depois.\n' +
    '• Para o acabamento final (após provar): dobre 0,5 cm + 1,5 cm para o avesso escondendo a borda crua e passe costura reta a 1,3 cm da dobra (começando pela entreperna), ou no Nível 1 chuleie a borda crua, dobre 2 cm uma única vez e costure.') + 4;

  box(doc, 15, y, 180, 102, FUNDO);
  txt(doc, 'CHECKLIST DO KIT DE PROVA COSTURADA (TESTE NO CORPO)', 20, y + 5, { cor: VERDE, tamanho: 3.5, negrito: true });
  y = blocoCompacto(doc, 20, y + 13, 170, '1. Passagem pelo quadril e abertura do cós',
    `Vista o shorts puxando pelo quadril (${fmt(modelo.entradas.quadrilCm)} cm). O tecido (${fmt(m.aberturaAntesDoElasticoCm)} cm) e o elástico esticado precisam passar sem estalar as costuras.`) + 3;
  y = blocoCompacto(doc, 20, y, 170, '2. Conforto do elástico e posição do cós',
    `Confira na frente e atrás se o cós útil (${fmt(m.cosUtilCm)} cm) fica plano, sem enrolar nem apertar quando você respira fundo.`) + 3;
  y = blocoCompacto(doc, 20, y, 170, '3. Sentar, agachar e andar (gancho e entrepernas)',
    'Sente em uma cadeira plana e dê alguns passos. Se repuxar no centro quando você senta, não altere só o comprimento: informe o sintoma para investigarmos se faltou gancho traseiro, profundidade ou folga no quadril.') + 3;
  y = blocoCompacto(doc, 20, y, 170, '4. Comprimento lateral e abertura da perna',
    `Confira no espelho a lateral pronta (${fmt(m.lateralProntaCm)} cm) e a boca da perna (${fmt(m.bocaPernaCm)} cm no total). Veja se a largura na coxa está confortável.`) ;

  y += 14;
  blocoCompacto(doc, 15, y, 180, 'Como pedir ajuda ou correção localizada depois da prova',
    '• Travou na montagem? Mande uma foto na mesa dizendo "parei aqui" (mostrando as peças abertas e as marcas visíveis) e eu digo o próximo passo exato.\n' +
    '• Quer ajustar algo? Peça objetivamente, por exemplo: "mais dois centímetros no comprimento, sem mudar o cós" ou "repuxa quando sento". O sistema preserva esta versão e gera uma nova revisão versionada.');
  rodape(doc, 'Página 7 · Etapa 5: Barra e Prova Costurada', 7, total);
}

function paginaVideosEAulas(doc, id, modelo, total) {
  const m = modelo.medidas;
  const videos = listarVideosDoNivel(modelo.entradas.nivel);
  cabecalho(doc, id, 'Vídeos do nível, site interativo e CLO 3D', `Seleção filtrada para ${m.nivelRotulo}, site HTML da peça e bibliografia.`, Boolean(modelo.entradas.demo), m.nivelRotulo);
  let y = 43;
  txt(doc, `1. Vídeos de apoio adequados ao ${m.nivelRotulo} (YouTube)`, 15, y, { cor: VERDE, tamanho: 3.45, negrito: true });
  y += 5.5;
  for (const v of videos.slice(0, 7)) {
    box(doc, 15, y, 180, 15.6, PAPEL);
    txt(doc, `${v.etapa}  [${v.duracao} · ${v.idioma}]`, 18, y + 1.6, { cor: TEXTO, tamanho: 2.75, negrito: true });
    doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(2.65)
      .text(v.titulo + ' — ' + v.url, 18, y + 5.4, { link: v.url, underline: true, width: 174 });
    doc.fillColor(SUB).font('Helvetica').fontSize(2.55)
      .text('O que observar: ' + v.observar, 18, y + 9.1, { width: 174, lineGap: 0.25 });
    y += 16.4;
  }

  y += 1.2;
  box(doc, 15, y, 180, 34, FUNDO);
  txt(doc, '2. Site HTML da peça e pacote CLO Standalone 6.0 (offline)', 19, y + 2.8, { cor: VERDE, tamanho: 3.3, negrito: true });
  doc.fillColor(TEXTO).font('Helvetica').fontSize(2.75).text(
    '• Site da peça (site/index.html): guia interativo limpo travado no ' + m.nivelRotulo + ' com diagramas do seu molde, animação só nas manobras espaciais (espelho e tubos no gancho) e aba completa do CLO 3D.\n' +
    '• Pasta CLO 3D (clo/): avatar sob medida em mm (avatar-corpo-mm.obj), molde 1:1 (molde-short-aama.dxf), mapa de costuras (mapa-costuras-clo.svg) e tutorial passo a passo (TUTORIAL-CLO6.md).\n' +
    'Medidas desta versão: lateral ' + fmt(m.lateralProntaCm) + ' cm | entreperna ' + fmt(m.entrepernaCm) +
    ' cm | gancho F/C ' + fmt(m.ganchoFrenteComCosCm) + '/' + fmt(m.ganchoCostasComCosCm) + ' cm | abertura cós ' + fmt(m.aberturaAntesDoElasticoCm) + ' cm.',
    19, y + 8.0, { width: 172, lineGap: 0.42 },
  );

  y += 36.2;
  box(doc, 15, y, 180, Math.min(77, 282 - y), PAPEL);
  txt(doc, '3. Fundamentação nos livros técnicos locais (referencias/livros/)', 19, y + 2.8, { cor: VERDE, tamanho: 3.3, negrito: true });
  const fontes = modelo.fontesTecnicas ?? FONTES_TECNICAS_SHORT;
  const textoFontes = fontes
    .map(f => `• ${f.autor} — ${f.titulo} (${f.edicao}), ${f.paginasLivro} [${f.paginasPdf}]: ${f.aplicacao}`)
    .join('\n');
  doc.fillColor(TEXTO).font('Helvetica').fontSize(2.58)
    .text(textoFontes, 19, y + 8.0, { width: 172, lineGap: 0.32 });

  rodape(doc, `Página 8 · Vídeos (${m.nivelRotulo}), site HTML e CLO 3D`, 8, total);
}

export async function imprimirGuiaShort(arquivo, id, modelo) {
  const total = 8;
  await criarPdf(arquivo, 'Guia ilustrado e manual do short / ' + id, doc => {
    paginaOndeMedir(doc, id, modelo, total);
    paginaGlossarioECorte(doc, id, modelo, total);
    paginaPernas(doc, id, modelo, total);
    paginaGancho(doc, id, modelo, total);
    paginaCos(doc, id, modelo, total);
    paginaElastico(doc, id, modelo, total);
    paginaBarraEProva(doc, id, modelo, total);
    paginaVideosEAulas(doc, id, modelo, total);
  });
  return { totalPaginasGuia: total };
}
