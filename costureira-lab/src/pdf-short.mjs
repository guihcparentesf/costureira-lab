import { listarVideosDoNivel } from './catalogo-videos.mjs';
import { FONTES_TECNICAS_SHORT } from './fontes-tecnicas.mjs';
import { caixa, meio } from './geometria.mjs';
import { ESTILO, FOLHA, paginar, posicionar, seta, tabuleiro } from './layout.mjs';
import { box, criarPdf, janelaImpressa, pagina, paragrafo, traco, txt } from './pdf.mjs';
import { QUANDO_ALINHAVAR } from './maquina.mjs';
import { desenharCroquiModeloVestido } from './v2/pedagogy/croqui-vestido-pdf.mjs';
import { desenharDiagramaReservasEAlinhavo } from './v2/pedagogy/diagramas-pdf.mjs';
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
  txt(doc, grupo.nome.toUpperCase(), x, 127, { cor: VERDE, negrito: true, tamanho: 3.3 });
  const cols = grupo.linhasMapa[0].length;
  const lado = cols === 1 ? Math.min(34, larguraCol) : Math.min(26, larguraCol / cols);
  const gapY = grupo.linhasMapa.length > 4 ? 7.8 : (grupo.linhasMapa.length > 3 ? 9.5 : 12);
  const boxH = grupo.linhasMapa.length > 4 ? 6.8 : (grupo.linhasMapa.length > 3 ? 8.2 : 10);
  const paginas = new Map(grupo.paginas.map((p, i) => [p.id, i + primeira]));
  for (const [l, linha] of grupo.linhasMapa.entries()) {
    for (const [c, id] of linha.entries()) {
      if (!id) continue;
      const xx = x + c * lado;
      const y = 133.5 + l * gapY;
      box(doc, xx, y, lado - 1.2, boxH, FUNDO);
      txt(doc, id, xx + 2, y + 0.6, { negrito: true, tamanho: cols === 1 ? 2.6 : 3.1 });
      txt(doc, 'pág. ' + paginas.get(id), xx + 2, y + (cols === 1 ? 3.55 : 5), { tamanho: cols === 1 ? 2.15 : 2.5 });
    }
  }
}

function legenda(doc, y, completa = false) {
  for (const [x, tipo, titulo] of [
    [15, 'corte', 'Corte (contínua c/ reserva)'],
    [66, 'margemTecnica', 'Margem pós-prova'],
    [110, 'costura', 'Costura nominal'],
    [152, 'dobra', 'Dobra / Pique'],
  ]) {
    traco(doc, [[x, y], [x + 9, y]], ESTILO[tipo]);
    txt(doc, titulo, x + 10.8, y - 1.7, { tamanho: 2.65 });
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
  const reservaMm = Math.round((m.reservaComprimentoTiraCosCm ?? 0) * 100) / 10;
  const mCintMm = 10;
  const compNominalComMargem = compMm - reservaMm;
  const compUtil = compNominalComMargem - 2 * mCintMm;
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
    ...(reservaMm > 0
      ? [{ tipo: 'fenda', pontos: [[0, compNominalComMargem - mCintMm], [largMm, compNominalComMargem - mCintMm]] }]
      : []),
  ];
  const texto = [
    {
      x: 14, y: 18,
      linhas: [
        'TIRA DO CÓS · Corte 1 tira',
        `${fmt(m.larguraTiraCosCm)} × ${fmt(m.comprimentoTiraCosCm)} cm`,
        reservaMm > 0 ? `(inclui +${fmt(reservaMm / 10)} cm de reserva p/ ajustar no short)` : '(margem 1 cm)',
      ],
    },
    { x: 14, y: 46, linhas: ['PONTA A · Centro Costas'] },
    { x: 14, y: q1 - 4, linhas: ['PIQUE 1 · Lateral (marcar após medir)'] },
    { x: 14, y: q2 - 4, linhas: ['PIQUE 2 · Centro Frente'] },
    { x: 14, y: q3 - 4, linhas: ['PIQUE 3 · Lateral'] },
    ...(reservaMm > 0
      ? [{ x: 14, y: compNominalComMargem - 22, linhas: ['LIMITE NOMINAL (medir no short antes de cortar sobra!)'] }]
      : []),
    { x: 14, y: compMm - mCintMm - 10, linhas: ['PONTA B · Medir no short montado e aparar sobra'] },
  ];
  for (const yIni of [110, 335, 580, 835]) {
    if (yIni + 85 <= compMm - 10) {
      marcas.push({ tipo: 'fio', pontos: [[xFio, yIni], [xFio, yIni + 85]] });
      texto.push({ x: xFio + 4.5, y: yIni + 22, linhas: ['SENTIDO DO FIO', 'Paralelo à ourela', '(medir 2 pontas iguais)'] });
    }
  }
  return {
    id: 'T',
    nome: 'Tira do Cós (c/ reserva)',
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
  const cosIntegrado = m.construcaoCos === 'cos_integrado';
  const pecasMolde = cosIntegrado ? [...modelo.pecas] : [...modelo.pecas, construirPecaCosPdf(modelo)];
  const grupos = pecasMolde.map(p => paginar(
    tabuleiro(p.id, p.nome, [posicionar(p, 4, 4)], 4), FOLHA_SHORT));
  const total = 1 + grupos.reduce((n, g) => n + g.paginas.length, 0);
  await criarPdf(arquivo, 'Molde A4 do short / ' + id, doc => {
    cabecalho(doc, id, 'Molde em tamanho real · Protótipo p/ Prova',
      cosIntegrado ? 'Frente e Costas com Cós Integrado e reservas de segurança do iniciante.' : 'Frente, Costas e Tira do Cós (+7 cm reserva) para corte seguro.',
      demo, m.nivelRotulo);
    doc.save().lineWidth(0.32).strokeColor(TEXTO).rect(143, 51, 50, 50).stroke().restore();
    txt(doc, '5 × 5 cm', 157, 72, { tamanho: 5, negrito: true });
    doc.fillColor(TEXTO).font('Helvetica').fontSize(2.95).text(
      '1. Imprima SÓ esta página em A4 a 100% (desative "ajustar à página") e meça 5×5 cm no quadrado ao lado. 2. Monte um grupo por vez: apare as bordas tracejadas vermelhas (ESQ/TOPO), alinhe os círculos (A+A) sobre a faixa verde de 5 mm e cole com fita.',
      15, 40, { width: 123, lineGap: 0.65 },
    );
    desenharCroquiModeloVestido(doc, {
      tipoPeca: 'short',
      x: 15,
      y: 66,
      w: 123,
      h: 47,
      modelo,
    });
    txt(doc, 'Mapa de montagem das folhas (faixas verdes = cola · bordas vermelhas = aparar)', 15, 118, { cor: VERDE, tamanho: 3.85, negrito: true });
    mapa(doc, grupos[0], 15, 2, 56);
    mapa(doc, grupos[1], 77, 2 + grupos[0].paginas.length, 56);
    if (grupos[2]) {
      mapa(doc, grupos[2], 139, 2 + grupos[0].paginas.length + grupos[1].paginas.length, 56);
    } else {
      txt(doc, 'CÓS INTEGRADO', 139, 128, { cor: VERDE, negrito: true, tamanho: 3.3 });
      doc.fillColor(SUB).font('Helvetica').fontSize(2.9)
        .text('Sem tira separada! A extensão do túnel já está incluída no topo das peças Frente e Costas.', 139, 136, { width: 56, lineGap: 0.7 });
    }

    box(doc, 15, 179, 180, 17, '#fef6e6');
    traco(doc, [[15, 179], [195, 179], [195, 196], [15, 196]], { cor: '#b85d19', largura: 0.35 }, true);
    txt(doc, 'ALERTA OBRIGATÓRIO · SENTIDO DO FIO E PROVA ANTES DE APARAR', 19, 181.2, { cor: '#9c4409', tamanho: 3.1, negrito: true });
    doc.fillColor('#5c2d06').font('Helvetica').fontSize(2.75)
      .text('Alinhe a seta "SENTIDO DO FIO" paralela à ourela. Corte pela LINHA CONTÍNUA EXTERNA (c/ reservas) e risque a giz a LINHA NOMINAL. Costure em alinhavo à máquina (4,0 mm sem retrocesso) e PROVE NO CORPO antes de aparar reservas!', 19, 185.6, { width: 172, lineGap: 0.55 });

    const reservaLatInfo = (m.reservaLateralCm ?? 0) > 0
      ? `Laterais ${fmt(m.margemLateralCm)} cm (${fmt(m.margemTecnicaLateralCm)} cm técnica + ${fmt(m.reservaLateralCm)} cm reserva), Entrepernas ${fmt(m.margemEntrepernaCm)} cm, Gancho ${fmt(m.margemGanchoCm)} cm e Barra ${fmt(m.barraCm)} cm.`
      : `Laterais ${fmt(m.margemLateralCm)} cm, Entrepernas ${fmt(m.margemEntrepernaCm)} cm, Gancho ${fmt(m.margemGanchoCm)} cm e Barra ${fmt(m.barraCm)} cm.`;
    const textoCortePag1 = cosIntegrado
      ? `${m.nivelRotulo} · Cós Integrado. ${reservaLatInfo} Extensão do cós já incorporada no topo.`
      : `${m.nivelRotulo} · Cós Reto Aplicado. ${reservaLatInfo} Tira cós: ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm (+${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm reserva p/ medir no short!).`;
    doc.fillColor(TEXTO).font('Helvetica').fontSize(2.85)
      .text(textoCortePag1, 15, 198.5, { width: 180, lineGap: 0.6 });

    desenharDiagramaReservasEAlinhavo(doc, {
      x: 15,
      y: 209,
      w: 180,
      h: 42,
      distanciaLateralCm: m.margemLateralCm,
      margemTecnicaCm: m.margemTecnicaLateralCm ?? 1.0,
      reservaCm: m.reservaLateralCm ?? 1.0,
      resumoRegioes: `Lat ${fmt(m.margemLateralCm)} cm | Ent ${fmt(m.margemEntrepernaCm)} cm | Gancho ${fmt(m.margemGanchoCm)} cm | Barra ${fmt(m.barraCm)} cm`,
    });

    if (demo) {
      box(doc, 15, 254, 180, 10.5, '#fbecee');
      doc.fillColor(VINHO).font('Helvetica-Bold').fontSize(2.8)
        .text('AVISO: ' + AVISO_DEMO_SHORT + ' — preencha e confirme as medidas ausentes antes de cortar o tecido.', 18, 256.4, { width: 174 });
    }
    legenda(doc, demo ? 269 : 262, true);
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
  txt(doc, ref.usadaComoEstilo ? 'REFERÊNCIA DE ESTILO (APENAS COMP.)' : 'PEÇA PRONTA PREVISTA NA MESA', 112, 46, { cor: VERDE, tamanho: 3.0, negrito: true });
  traco(doc, [[128, 56], [174, 56], [178, 92], [156, 92], [151, 79], [146, 92], [124, 92]], CONTORNO, true);
  traco(doc, [[128, 61], [174, 61]], { cor: VERDE, largura: 0.35, traco: [1.5, 1] });
  traco(doc, [[121, 56], [121, 92]], { cor: VERDE, largura: 0.5 });
  txt(doc, `${fmt(ref.usadaComoEstilo && ref.lateralTotalCm != null ? ref.lateralTotalCm : m.lateralProntaCm)}`, 111, 72, { cor: VERDE, tamanho: 2.9, negrito: true });
  traco(doc, [[151, 56], [151, 79]], { cor: VINHO, largura: 0.45, traco: [1.5, 1] });
  txt(doc, 'Gancho F/C', 153, 68, { cor: VINHO, tamanho: 2.5, negrito: true });
  txt(doc, `Ent: ${fmt(m.entrepernaCm)}`, 156, 85, { cor: VERDE, tamanho: 2.5, negrito: true });
  txt(doc, 'Lateral = cós + corpo abaixo do cós.', 112, 101, { cor: TEXTO, tamanho: 2.55 });
  txt(doc, ref.usadaComoEstilo ? 'Gancho recalculado pelo bloco tecido plano.' : 'Bloco calculado pelas medidas do corpo.', 112, 107, { cor: SUB, tamanho: 2.55 });

  let y = 127;
  y = blocoCompacto(doc, 15, y, 180, '1. Medidas do corpo (sem folga nem margem)',
    `Cintura na altura do cós: ${fmt(sep.corpoCm.cinturaCm)} cm | Quadril mais largo: ${fmt(sep.corpoCm.quadrilCm)} cm | Coxa: ${fmt(sep.corpoCm.coxaCm)} cm | Gancho sentada (vertical até o assento): ${fmt(sep.corpoCm.alturaGanchoSentadaCm)} cm.`) + 3.5;

  const textoRef = ref.usadaComoEstilo
    ? `Estilo de comprimento adotado: lateral ${fmt(ref.lateralTotalCm)} cm | Entreperna ref. ${fmt(ref.entrepernaCm)} cm (NUNCA imposta sobre o gancho de tecido plano; gancho recalculado pelo bloco anatômico Aldrich/FreeSewing).`
    : 'Nenhuma peça pronta externa utilizada: bloco calculado diretamente sobre as medidas corporais (Aldrich + benchmark FreeSewing).';
  y = blocoCompacto(doc, 15, y, 180, '2. Peça de referência (estilo apenas — sem deformar gancho)', textoRef) + 3.5;

  y = blocoCompacto(doc, 15, y, 180, '3. Folgas aplicadas para tecido plano sem elasticidade (' + e.tecido + ')',
    `Folga no quadril: +${fmt(sep.folgasCm.folgaQuadrilCm)} cm | Folga na coxa: +${fmt(sep.folgasCm.folgaCoxaCm)} cm | Folga dinâmica p/ sentar: +${fmt(sep.folgasCm.folgaDinamicaSentarCm ?? 2.2)} cm | Passagem sem zíper sobre quadril: +${fmt(sep.folgasCm.folgaAberturaSobreQuadrilCm)} cm (${sep.folgasCm.passaPeloQuadril ? 'PASSA' : 'REVISAR'}) | Franzido cintura: ${fmt(sep.folgasCm.tecidoParaFranzirNaCinturaCm)} cm.`) + 3.5;

  y = blocoCompacto(doc, 15, y, 180, '4. Medidas da peça pronta prevista (linha nominal)',
    `Lateral pronta: ${fmt(m.lateralProntaCm)} cm (${fmt(m.lateralAbaixoDoCosCm)} cm abaixo do cós + ${fmt(m.cosUtilCm)} cm do cós) | Entreperna: ${fmt(m.entrepernaCm)} cm | Gancho frente ${fmt(m.ganchoFrenteComCosCm)} cm / costas ${fmt(m.ganchoCostasComCosCm)} cm | Abertura do cós: ${fmt(m.aberturaAntesDoElasticoCm)} cm | Boca perna: ${fmt(m.bocaPernaCm)} cm.`) + 3.5;

  const cosResumoCorte = m.construcaoCos === 'cos_integrado'
    ? 'Cós Integrado dobrado no próprio corpo (sem tira separada).'
    : `1 tira de cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm — já inclui +${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm de reserva para medir no short montado antes de fechar!).`;
  const textoBloco5 = `${m.nivelRotulo} (Experiência: ${m.experiencia}) — Cortar 2 Frentes e 2 Costas espelhadas com reservas de prova (Lat ${fmt(m.margemLateralCm)} cm, Ent ${fmt(m.margemEntrepernaCm)} cm, Gancho ${fmt(m.margemGanchoCm)} cm, Barra ${fmt(m.barraCm)} cm) + ${cosResumoCorte} Elástico ${fmt(e.larguraElasticoCm)} cm: começar com ${fmt(sep.corteCm.elasticoSeparado.pontoDePartidaProvaCm)} cm e ajustar no corpo.`;
  blocoCompacto(doc, 15, y, 180, '5. Medidas de corte com reservas de segurança e elástico', textoBloco5);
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
    ? `1) Lave, seque e passe o tecido (${e.tecido}) antes de cortar. 2) Corte pela LINHA CONTÍNUA EXTERNA (já inclui reservas de prova nas laterais/barra) e risque a giz pelo avesso a LINHA NOMINAL tracejada. 3) ${m.construcaoCos === 'cos_integrado' ? 'Sem tira separada (cós integrado).' : `Corte 1 tira do cós (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm, com reserva para medir no short).`} 4) Corte ${vh.quantidadeTiras} tiras de viés a 45° (${fmt(vh.larguraCorteCm)} × ${vh.comprimentoCadaTiraCm} cm).`
    : `1) Lave, seque e passe a ferro o tecido (${e.tecido}) antes de cortar. 2) Estenda numa camada só (ou dobre direito com direito) e corte pela LINHA CONTÍNUA EXTERNA (que já inclui reservas de segurança para ajustar na prova!). 3) Transfira para o avesso a giz a LINHA NOMINAL tracejada e os piques (1 lateral, 2 entreperna). 4) ${m.construcaoCos === 'cos_integrado' ? 'Sem tira separada: o cós integrado já está no topo de Frente e Costas.' : `Corte também 1 tira do cós de ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm (já inclui +${fmt(m.reservaComprimentoTiraCosCm ?? 7)} cm de sobra!).`}`;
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
    y = blocoCompacto(doc, 15, y, 180, 'Passo 1 · PROVA REVERSÍVEL primeiro (ponto 3,8 mm na linha nominal, SEM aparar!)',
      'Antes de fazer Costura Francesa: junte Direito c/ Direito, alinhe 1 pique lateral / 2 entreperna e passe ponto reto longo (3,8 mm) EXATAMENTE na linha nominal riscada a giz. Una o gancho em U também em ponto longo e PROVE NO CORPO (em pé e sentada).') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Passo 2 · Após aprovar na prova: Costura Francesa (0,5 cm direito -> apara 3 mm -> 1,0 cm avesso)',
      'Só depois da prova aprovada: desmanche o ponto longo das pernas, apare a reserva deixando exatos 1,5 cm, costure Avesso c/ Avesso a 0,5 cm pelo direito, apare para 3 mm, vire Direito c/ Direito, vinque no ferro e feche a 1,0 cm pelo avesso.') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Regulagem HD6805C (Menu 1 · Tecla 1)',
      '• Prova: ponto 3,8–4,0 mm sem retrocesso (fácil de soltar). • Definitivo: ponto 2,2 mm com retrocesso nas pontas; não precisa zigue-zague nas pernas.') + 3.5;
    box(doc, 15, y, 180, 29, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira antes de aparar a reserva',
      'Se apertar nas coxas ou bumbum na prova, você tem +1,0 cm de reserva em cada borda lateral para soltar até +4,0 cm na volta antes de fazer a Costura Francesa!', VINHO);
  } else {
    y = blocoCompacto(doc, 15, y, 180, '1. Montagem de Prova (REVERSÍVEL): costurar na linha nominal com ponto longo (3,8 mm)',
      'Junte 1 Frente + 1 Costas Direito com Direito (alinhando 1 pique lateral e 2 piques entreperna). Passe ponto reto longo (3,8 mm) na LINHA NOMINAL riscada a giz. NÃO faça zigue-zague nem apare a sobra da reserva lateral ainda!') + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '2. Após provar o shorts no corpo: costura definitiva e acabamento',
      `Depois de unir o gancho em ponto longo e aprovar no corpo (em pé e sentada), passe a costura definitiva (2,2–2,4 mm). Só então apare o excesso da reserva deixando ${fmt(m.margemTecnicaLateralCm ?? 1)} cm e passe Tecla 6 (Zigue-Zague 3 Pontinhos 4,0×1,0 mm).`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Por que manter a reserva intacta até a prova?',
      'A reserva lateral (+1,0 cm por borda) permite soltar até +4,0 cm no quadril/coxa se você sentir qualquer aperto ao provar. Se aparar antes de vestir, perde a margem de recuperação.') + 3.5;
    box(doc, 15, y, 180, 29, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira antes de seguir (e erro mais provável)',
      'Conferência: os dois tubos de perna têm o mesmo comprimento na barra e as reservas seguem inteiras pelo avesso. Erro mais provável: aparar a borda antes de vestir a prova.', VINHO);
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
    y = blocoCompacto(doc, 15, y, 180, 'Travar a cruz e costurar o U em ponto de prova (3,8 mm) ANTES do reforço',
      `1º Alfinete: junte as duas costuras da entreperna no fundo do U, tombando uma margem para a esquerda e a outra para a direita. Prenda topo Frente e Costas. Costure a curva em U na linha nominal com ponto longo (3,8 mm), desvire e PROVE NO CORPO (em pé e sentada) ANTES de passar o reforço ou zigue-zague!`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, 'Após aprovar a prova: reforço duplo no fundo do U e PROIBIÇÃO de piques',
      'Aprovada a prova: passe a costura definitiva (2,0 mm) e uma 2ª COSTURA DE REFORÇO a 2 mm dentro da margem nos 12 cm do fundo da curva. NUNCA dê piques de tesoura na curva inferior do gancho! Acabe as duas margens juntas com Tecla 6 (Zigue-Zague 3 Pontinhos).') + 3.5;
    box(doc, 15, y, 180, 31, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Confira puxando a perna (e erro mais provável)',
      'Puxe a perna de dentro para fora e olhe pelo direito: as laterais ficam para fora e as entrepernas formam uma cruz (+) perfeita sem degrau. Erro mais provável: costurar as 4 camadas juntas (fechando a boca do short) ou dar piques no fundo da curva.', VINHO);
  }
  rodape(doc, 'Página 4 · Etapa 2: União do gancho em U', 4, total);
}

function paginaCos(doc, id, modelo, total) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const cosIntegrado = m.construcaoCos === 'cos_integrado';
  const couture = m.construcaoCos === 'cos_embutido_vala';
  cabecalho(doc, id,
    cosIntegrado
      ? 'Etapa 3 · Cós Integrado dobrado (após prova física)'
      : (couture ? 'Etapa 3 · Cós Embutido medido no short' : 'Etapa 3 · Cós Reto c/ Reserva (+7 cm)'),
    cosIntegrado
      ? 'O próprio topo estendido das peças dobra para o avesso formando o túnel do elástico.'
      : 'NÃO feche o anel no chute! Meça a tira ao redor do short montado, feche na marca e só então apare a sobra.',
    Boolean(e.demo), m.nivelRotulo);

  box(doc, 15, 42, 180, 48, FUNDO);
  if (cosIntegrado) {
    txt(doc, `CÓS INTEGRADO NO PRÓPRIO CORPO · Canal ${fmt(m.cosUtilCm)} cm + dobra 1,2 cm`, 22, 47, { cor: VERDE, tamanho: 3.1, negrito: true });
    traco(doc, [[22, 55], [102, 55], [102, 76], [22, 76]], CONTORNO, true);
    traco(doc, [[22, 65], [102, 65]], ESTILO.dobra);
    txt(doc, 'Dobre o topo para o avesso na linha de dobra', 24, 58, { tamanho: 2.7 });
  } else {
    txt(doc, `TIRA DO CÓS C/ RESERVA: ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm`, 22, 47, { cor: VERDE, tamanho: 3.0, negrito: true });
    traco(doc, [[22, 55], [82, 55], [82, 74], [22, 74]], CONTORNO, true);
    traco(doc, [[22, 64.5], [82, 64.5]], ESTILO.dobra);
    txt(doc, 'Meça no short -> marque -> apare sobra', 24, 58, { tamanho: 2.6 });
  }
  for (const pts of seta([[88, 64.5], [103, 64.5]])) traco(doc, pts, DESTAQUE);
  txt(doc, `Canal útil: ${fmt(m.cosUtilCm)} cm (elástico ${fmt(e.larguraElasticoCm)} cm)`, 111, 47, { cor: VERDE, tamanho: 3, negrito: true });
  traco(doc, [[111, 58], [186, 58], [186, 70], [111, 70]], CONTORNO, true);
  traco(doc, [[111, 67], [150, 67]], ESTILO.costura);
  traco(doc, [[165, 67], [186, 67]], ESTILO.costura);
  txt(doc, 'Deixe 8 cm abertos aqui', 143, 74, { cor: VINHO, tamanho: 2.8, negrito: true });

  let y = 97;
  if (cosIntegrado) {
    y = blocoCompacto(doc, 15, y, 180, '1. Prepare e dobre o topo estendido para o avesso',
      `Somente APÓS aprovar a prova física no corpo (Estágio 2): acabe a borda superior crua com Tecla 6 (Zigue-Zague 3 Pontinhos) ou dobre 1,2 cm para dentro e vinque com o ferro. Depois dobre a altura do canal (${fmt(m.cosUtilCm)} cm) para o avesso na linha marcada.`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '2. Pesponte a base do túnel deixando 8 cm abertos nas costas',
      'Alfinete o canal dobrado em volta de toda a cintura (prenda primeiro os 4 pontos: frente, costas e laterais) e costure pela borda inferior da dobra, parando 4 cm antes e recomeçando 4 cm depois da costura do centro das costas (vão de 8 cm para o elástico).') + 3.5;
    box(doc, 15, y, 180, 34, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Por que o Cós Integrado evita erros de iniciante?',
      'Como não há tira separada, é impossível faltar comprimento na emenda do anel ou formar degrau entre curva e faixa reta!', VINHO);
  } else if (couture) {
    y = blocoCompacto(doc, 15, y, 180, '1. Meça a tira no short montado antes de fechar o anel (+reserva)',
      `Envolva a tira (${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm, já com +${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm de reserva) no topo do short já aprovado na prova. Marque o encontro exato no centro das costas, feche o anel a 1 cm nessa marca e só então apare a sobra! Vinque 1,0 cm para o avesso em UMA borda longa.`) + 3.2;
    y = blocoCompacto(doc, 15, y, 180, '2. Pregue a borda NÃO dobrada Direito c/ Direito no topo do short (1 cm)',
      'Alinhe a borda não vincada do cós direito com direito contra o topo do short (dividindo 4 quadrantes) e costure toda a volta a 1,0 cm.') + 3.2;
    y = blocoCompacto(doc, 15, y, 180, '3. Feche na vala deixando 8 cm abertos nas costas',
      'Vire o cós para cima, cubra 2–3 mm além da 1ª costura com a dobra vincada e pesponte pelo direito exatamente no sulco, deixando 8 cm abertos nas costas.') + 3.2;
    box(doc, 15, y, 180, 28, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Conferência do Cós Embutido',
      `Por dentro e por fora só aparece o direito do tecido. Erro mais provável: fechar o anel antes de medir no short montado.`, VINHO);
  } else {
    y = blocoCompacto(doc, 15, y, 180, '1. Meça a tira no short montado (NUNCA feche no chute!)',
      `A tira tem ${fmt(m.comprimentoTiraCosCm)} cm já com +${fmt(m.reservaComprimentoTiraCosCm ?? 7)} cm de reserva. Contorne a cintura do short já aprovado com alfinetes nos 4 quadrantes, encontre as pontas no centro das costas, risque a linha exata, feche direito com direito a 1,0 cm NESSA marca e SÓ ENTÃO apare a sobra!`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '2. Dobre ao meio no ferro e alinhe nos 4 pontos',
      `Abra a emenda no ferro, dobre a faixa ao meio (${fmt(Math.round((m.larguraTiraCosCm / 2) * 10) / 10)} cm) com a estampa para fora e envolva o topo do short pelo direito, deixando a emenda no centro das costas.`) + 3.5;
    y = blocoCompacto(doc, 15, y, 180, '3. Costure as 3 camadas deixando 8 cm abertos',
      'Costure a 1,0 cm ao redor da cintura (parando 4 cm antes e recomeçando 4 cm depois do centro das costas — vão de 8 cm para o elástico). Vire o cós para cima e acabe a borda interna com Tecla 6 (Zigue-Zague 3 Pontinhos) fora do vão.') + 3.5;
    box(doc, 15, y, 180, 30, PAPEL);
    blocoCompacto(doc, 19, y + 3, 172, 'Conferência antes do elástico',
      `O elástico de ${fmt(e.larguraElasticoCm)} cm deve correr liso no canal de ${fmt(m.cosUtilCm)} cm. Abertura de ${fmt(m.aberturaAntesDoElasticoCm)} cm com passagem garantida pelo quadril.`, VINHO);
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
  cabecalho(doc, id, 'Etapa 5 · Barra e Kit de Prova Costurada', 'Dobre provisório, prove no corpo e confira os 4 pontos.', Boolean(modelo.entradas.demo), m.nivelRotulo);

  let y = 42;
  y = blocoCompacto(doc, 15, y, 180, `Como fazer a barra (inclui reserva até ${fmt(m.barraCm)} cm para prova)`,
    `• Para a prova: dobre provisoriamente ${fmt(m.barraCm)} cm com alinhavo à mão largo (10 mm) para testar no espelho.\n` +
    '• Após aprovar o comprimento com o elástico já no cós: apare o excesso deixando 2,0 cm, dobre 0,5 + 1,5 cm no ferro e pesponte a 1,3 cm.') + 2.5;

  const yBox = y;
  box(doc, 15, yBox, 180, 91, FUNDO);
  txt(doc, 'CHECKLIST DO KIT DE PROVA COSTURADA (TESTE NO CORPO)', 20, yBox + 4, { cor: VERDE, tamanho: 3.3, negrito: true });
  y = blocoCompacto(doc, 20, yBox + 11, 170, '1. Passagem pelo quadril e abertura do cós',
    `Vista puxando pelo quadril (${fmt(modelo.entradas.quadrilCm)} cm). O tecido (${fmt(m.aberturaAntesDoElasticoCm)} cm) e o elástico esticado devem passar sem forçar costuras.`) + 1.8;
  y = blocoCompacto(doc, 20, y, 170, '2. Conforto do elástico e posição do cós',
    `Confira na frente e atrás se o cós útil (${fmt(m.cosUtilCm)} cm) fica plano, sem enrolar nem apertar ao respirar fundo.`) + 1.8;
  y = blocoCompacto(doc, 20, y, 170, '3. Sentar, agachar e andar (gancho e entrepernas)',
    'Sente em uma cadeira plana e caminhe. Se repuxar ao sentar, informe o sintoma exato antes de aparar reservas ou alterar o molde.') + 1.8;
  blocoCompacto(doc, 20, y, 170, '4. Comprimento lateral e abertura da perna',
    `Confira no espelho a lateral pronta (${fmt(m.lateralProntaCm)} cm) e a boca da perna (${fmt(m.bocaPernaCm)} cm no total).`);

  y = yBox + 94;
  y = blocoCompacto(doc, 15, y, 180, 'Como pedir ajuda ou correção localizada depois da prova',
    '• Travou na montagem? Mande foto dizendo "parei aqui" · Ajuste localizado? Ex.: "mais 2 cm na barra sem mudar o cós" ou "repuxa quando sento".') + 3;

  desenharDiagramaReservasEAlinhavo(doc, {
    x: 15,
    y,
    w: 180,
    h: 44,
    distanciaLateralCm: m.margemLateralCm,
    margemTecnicaCm: m.margemTecnicaLateralCm ?? 1.0,
    reservaCm: m.reservaLateralCm ?? 1.0,
    resumoRegioes: `Lat ${fmt(m.margemLateralCm)} cm | Ent ${fmt(m.margemEntrepernaCm)} cm | Gancho ${fmt(m.margemGanchoCm)} cm`,
  });

  const yQ = y + 46.5;
  if (yQ + 22 <= 282) {
    box(doc, 15, yQ, 180, Math.min(26, 282 - yQ), PAPEL);
    blocoCompacto(doc, 19, yQ + 2.2, 172, 'RESUMO ALINHAVO · HD6805C',
      `• Máquina (${QUANDO_ALINHAVAR.modos.maquina.regulagem.replace(/\.$/, '')}) na prova reversível · À mão (5–10 mm): cruz do gancho, curvas fluidas, dobra do canal do cós e barra no espelho.`, VERDE);
  }
  rodape(doc, 'Página 7 · Etapa 5: Barra e Prova Costurada', 7, total);
}

function paginaVideosEAulas(doc, id, modelo, total) {
  const m = modelo.medidas;
  const videos = listarVideosDoNivel(modelo.entradas.nivel);
  cabecalho(doc, id, 'Vídeos do nível, site interativo e engenharia v2', `Seleção filtrada para ${m.nivelRotulo}, benchmark FreeSewing/Aldrich e bibliografia.`, Boolean(modelo.entradas.demo), m.nivelRotulo);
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
  txt(doc, '2. Site HTML da peça, Portões G0–G7 e Benchmark Real (offline)', 19, y + 2.8, { cor: VERDE, tamanho: 3.3, negrito: true });
  doc.fillColor(TEXTO).font('Helvetica').fontSize(2.75).text(
    '• Site da peça (site/index.html): guia interativo passo a passo com Singer HD6805C, comparação das opções de cós, portões de engenharia G0–G7 e prancha 07-benchmark-formas-reais.svg.\n' +
    '• Aviso importante: este documento é um PROTÓTIPO PARA PROVA FÍSICA (G6). Não apare reservas nem faça Costura Francesa antes de provar no corpo!\n' +
    'Medidas desta versão: lateral ' + fmt(m.lateralProntaCm) + ' cm | entreperna ' + fmt(m.entrepernaCm) +
    ' cm | gancho F/C ' + fmt(m.ganchoFrenteComCosCm) + '/' + fmt(m.ganchoCostasComCosCm) + ' cm | abertura cós ' + fmt(m.aberturaAntesDoElasticoCm) + ' cm.',
    19, y + 8.0, { width: 172, lineGap: 0.42 },
  );

  y += 36.2;
  box(doc, 15, y, 180, Math.min(77, 282 - y), PAPEL);
  txt(doc, '3. Fundamentação nos livros técnicos e FreeSewing (MIT)', 19, y + 2.8, { cor: VERDE, tamanho: 3.3, negrito: true });
  const fontes = modelo.fontesTecnicas ?? FONTES_TECNICAS_SHORT;
  const textoFontes = fontes
    .map(f => `• ${f.autor} — ${f.titulo} (${f.edicao}), ${f.paginasLivro} [${f.paginasPdf}]: ${f.aplicacao}`)
    .join('\n');
  doc.fillColor(TEXTO).font('Helvetica').fontSize(2.58)
    .text(textoFontes, 19, y + 8.0, { width: 172, lineGap: 0.32 });

  rodape(doc, `Página 8 · Vídeos (${m.nivelRotulo}), site HTML e engenharia v2`, 8, total);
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
