import { listarVideosDoNivel, NOTA_TRANSPARENCIA_VIDEOS } from './catalogo-videos.mjs';
import { caixa, d, meio } from './geometria.mjs';
import { ESTILO, FOLHA, paginar, posicionar, seta, tabuleiro } from './layout.mjs';
import { box, criarPdf, janelaImpressa, pagina, traco, txt } from './pdf.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE, QUANDO_ALINHAVAR } from './maquina.mjs';
import { AVISO_DEMO_KIMONO } from './kimono.mjs';
import { desenharCroquiModeloVestido } from './v2/pedagogy/croqui-vestido-pdf.mjs';
import { desenharGuiaDeLinhas } from './v2/pedagogy/diagramas-pdf.mjs';
import { pranchaPecasKimono } from './prancha-pecas-kimono.mjs';

const FOLHA_KIMONO = { ...FOLHA, x: 11, y: 28, recorteW: 191, recorteH: 247, sobreposicao: 5, rotulosNoCabecalho: true, montagemFacilitada: true };
const VERDE = '#205b59';
const VINHO = '#a23444';
const TEXTO = '#243531';
const SUB = '#4d5f5b';
const FUNDO = '#e9f1ee';
const PAPEL = '#f5f7f6';
const CONTORNO = { cor: TEXTO, largura: 0.3 };
const TESOURA = { cor: '#283c39', largura: 0.32 };
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function cabecalho(doc, id, titulo, subtitulo, demo = false, nivelRotulo = '') {
  pagina(doc);
  const sufixoNivel = nivelRotulo ? '  /  ' + nivelRotulo.toUpperCase() : '';
  txt(doc, 'COSTUREIRA LAB  /  KIMONO DROP-SHOULDER  /  ' + id + sufixoNivel, 14, 10,
    { cor: VERDE, tamanho: 2.95, negrito: true });
  txt(doc, titulo, 14, 17.5, { tamanho: 6.1, negrito: true });
  if (demo) {
    txt(doc, AVISO_DEMO_KIMONO + '  ·  ' + subtitulo, 14, 30.5, { cor: VINHO, tamanho: 3.0, negrito: true });
  } else {
    txt(doc, subtitulo, 14, 30.5, { cor: SUB, tamanho: 3.0 });
  }
}

function rodape(doc, texto, numero, total) {
  txt(doc, texto, 14, 287, { tamanho: 2.75, cor: SUB });
  txt(doc, numero + ' / ' + total, 183, 287, { tamanho: 2.75, negrito: true });
}

function blocoCompacto(doc, x, y, w, titulo, texto, corTitulo = VERDE) {
  txt(doc, titulo, x, y, { cor: corTitulo, tamanho: 3.25, negrito: true });
  doc.fillColor(TEXTO).font('Helvetica').fontSize(2.98)
    .text(texto, x, y + 4.6, { width: w, lineGap: 0.58 });
  return doc.y;
}

function mapa(doc, grupo, x, primeira, larguraCol = 42) {
  txt(doc, grupo.nome.toUpperCase(), x, 126.5, { cor: VERDE, negrito: true, tamanho: 3.05 });
  const cols = grupo.linhasMapa[0].length;
  const lado = cols === 1 ? Math.min(30, larguraCol) : Math.min(20, larguraCol / cols);
  const nLin = grupo.linhasMapa.length;
  const gapY = nLin >= 5 ? 6.8 : (nLin === 4 ? 8.3 : 10.2);
  const boxH = nLin >= 5 ? 6.0 : (nLin === 4 ? 7.3 : 8.8);
  const paginas = new Map(grupo.paginas.map((p, i) => [p.id, i + primeira]));
  for (const [l, linha] of grupo.linhasMapa.entries()) {
    for (const [c, pid] of linha.entries()) {
      if (!pid) continue;
      const xx = x + c * lado;
      const y = 132.0 + l * gapY;
      box(doc, xx, y, lado - 1.0, boxH, FUNDO);
      txt(doc, pid, xx + 1.5, y + 0.55, { negrito: true, tamanho: cols === 1 ? 2.45 : 2.75 });
      txt(doc, 'p.' + paginas.get(pid), xx + 1.5, y + (cols === 1 ? 3.2 : 4.2), { tamanho: cols === 1 ? 2.05 : 2.25 });
    }
  }
}

function legenda(doc, y, completa = false, previaBancada = false) {
  const tracos = previaBancada ? [
    [15, 'corte', 'Corte com margem incluída'],
    [98, 'dobra', 'Dobra'],
    [144, 'pique', 'Marcas a giz'],
  ] : [
    [15, 'corte', 'Corte pela linha lisa'],
    [66, 'margemTecnica', 'Apare depois da prova'],
    [110, 'costura', 'Linha da costura'],
    [152, 'dobra', 'Dobra / Pique'],
  ];
  for (const [x, tipo, titulo] of tracos) {
    const amostra = previaBancada && tipo === 'pique'
      ? [[x + 3, y - 1.35], [x + 7, y + 1.35]]
      : [[x, y], [x + 9, y]];
    traco(doc, amostra, ESTILO[tipo]);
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

function corteNaFolhaKimono(doc, grupo, folha) {
  const { x, y, recorteW: w, recorteH: h } = FOLHA_KIMONO;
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
    const inicios = peca.corteNaDobra ? ps.slice(0, -1) : ps;
    const lados = inicios.map((a, i) => {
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

function cabecalhoFolhaMolde(doc, id, folha, nomeGrupo, demo, nivelRotulo, corGrupo = VERDE) {
  pagina(doc);
  txt(doc, `${id} · ${nomeGrupo.toUpperCase()} · FOLHA ${folha.id}`, 11, 10, { cor: corGrupo, tamanho: 3.7, negrito: true });
  doc.save().fillColor(demo ? VINHO : SUB).font(demo ? 'Helvetica-Bold' : 'Helvetica').fontSize(2.75)
    .text(`${demo ? 'DEMO · ' : ''}${nivelRotulo} · 100% A4`, 108, 10.2, { width: 92, align: 'right', lineBreak: false }).restore();
  const instrucoes = [
    folha.esq && `Aparar ESQ e colar em ${folha.esq}`,
    folha.cima && `Aparar TOPO e colar em ${folha.cima}`,
    folha.dir && `Faixa verde DIR recebe ${folha.dir}`,
    folha.baixo && `Faixa verde BAIXO recebe ${folha.baixo}`,
  ].filter(Boolean).join('  |  ') || 'Folha única deste grupo.';
  txt(doc, instrucoes, 11, 16.5, { cor: SUB, tamanho: 2.65 });
}

function desenharPranchaPecas(doc, figuras) {
  txt(doc, 'Peças do molde · vista reduzida', 15, 207, { cor: VERDE, tamanho: 3.55, negrito: true });
  figuras.forEach((figura, indice) => {
    const x = 15 + 45 * indice;
    const y = 214;
    doc.save().translate(x, y).lineWidth(.35);
    doc.path(d(figura.contorno, true)).fill(figura.fundo);
    doc.path(d(figura.contorno, !figura.corteNaDobra)).stroke(figura.tinta);
    if (figura.dobra.length) traco(doc, figura.dobra, { cor: figura.tinta, largura: .34, traco: [1.4, .95] });
    doc.restore();
    doc.font('Helvetica-Bold').fontSize(3.15).fillColor(figura.tinta)
      .text(figura.nome, x, 247, { width: 45, align: 'center', lineBreak: false });
    doc.font('Helvetica').fontSize(2.7).fillColor(SUB)
      .text(figura.quantidade, x, 252, { width: 45, align: 'center', lineBreak: false });
  });
}

export function imprimirMoldeKimono(arquivo, id, modelo, opcoes = {}) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const modoBancada = opcoes.previaBancada === true || !e.incluirReservasEstruturais;
  const nivelRotulo = opcoes.previaBancada === true ? 'Prévia de bancada' : m.nivelRotulo;
  const usaFrancesa = modelo.perfilNivel?.usaFrancesa !== false && m.margemEstruturalCm >= 1.5;
  const pecas = modoBancada ? modelo.pecas.map(peca => ({
    ...peca,
    corteNaDobra: peca.id === 'costas',
    margemTecnica: undefined,
    marcas: peca.marcas.filter(marca => marca.tipo !== 'costura').map(marca =>
      marca.id === 'dobra-centro-costas'
        ? { ...marca, pontos: [peca.corte[0], peca.corte.at(-1)] }
        : marca,
    ),
  })) : modelo.pecas;
  const [costas, frente, manga, faixa, ...extras] = pecas;

  const tCostas = tabuleiro('C', 'Costas (dobra)', [posicionar(costas, 15, 22)], 15);
  const tFrente = tabuleiro('F', 'Frente (×2 esp.)', [posicionar(frente, 15, 22)], 15);
  const tManga = tabuleiro('M', 'Manga Drop (×2)', [posicionar(manga, 15, 22)], 15);
  const faixaPos = posicionar(faixa, 18, 22);
  const faixaComExtras = [faixaPos];
  let cxExtra = faixaPos.pos[0] + faixaPos.dimensao[0] + 22;
  for (const ex of extras) {
    const ep = posicionar(ex, cxExtra, 22);
    faixaComExtras.push(ep);
    cxExtra += ep.dimensao[0] + 22;
  }
  const tFaixa = tabuleiro('FX', 'Faixa Frontal (×2)', faixaComExtras, 15);

  const grupos = [tCostas, tFrente, tManga, tFaixa].map(g => paginar(g, FOLHA_KIMONO));
  const total = 1 + grupos.reduce((s, g) => s + g.paginas.length, 0);
  const figuras = modoBancada ? pranchaPecasKimono(pecas, 45, 31) : [];

  return criarPdf(arquivo, `Molde A4 do kimono / ${id}`, doc => {
    cabecalho(
      doc,
      id,
      'Molde em tamanho real · Kimono Drop-Shoulder',
      'Costas (dobra), Frente (×2), Manga Drop (×2) e Faixa (+reserva).',
      Boolean(e.demo),
      nivelRotulo,
    );

    const textoCal = '1. Imprima SÓ esta página em A4 a 100% (Tamanho real, sem "ajustar à página") e confira o quadrado 5×5 cm ao lado. 2. Monte um grupo por vez: apare bordas tracejadas vermelhas (ESQ/TOPO) e cole alinhando os círculos (A+A) sobre a faixa verde de 5 mm.';
    doc.fillColor(TEXTO).font('Helvetica').fontSize(2.9).text(textoCal, 15, 40, { width: 123, lineGap: 0.65 });

    desenharCroquiModeloVestido(doc, {
      tipoPeca: 'kimono',
      x: 15,
      y: 64,
      w: 123,
      h: 49,
      modelo,
      imagemPath: opcoes?.croquiImagemPath ?? null,
    });

    box(doc, 143, 40, 50, 50, '#ffffff');
    traco(doc, [[143, 40], [193, 40], [193, 90], [143, 90]], { cor: '#18242a', largura: 0.35 }, true);
    txt(doc, '5 × 5 cm', 156, 62, { tamanho: 5.0, negrito: true });

    box(doc, 143, 92, 50, 21, FUNDO);
    txt(doc, 'RESUMO DA PEÇA', 145.5, 94.2, { cor: VERDE, negrito: true, tamanho: 2.55 });
    txt(doc, `Comp: ${fmt(m.comprimentoCm)} cm · Manga: ${fmt(m.comprimentoMangaDoOmbroCm)} cm`, 145.5, 98.5, { tamanho: 2.35, cor: TEXTO });
    txt(doc, `Volta: ${fmt(m.voltaTotalComFaixaCm)} cm · Faixa: ${fmt(m.larguraFaixaFrontalCm)} cm`, 145.5, 102.5, { tamanho: 2.35, cor: TEXTO });
    txt(doc, `Consumo: ~${fmt(modelo.planoCorte.consumoRecomendadoM)} m (${modelo.planoCorte.larguraUtilTecidoCm} cm)`, 145.5, 106.5, { tamanho: 2.35, cor: TEXTO });

    txt(doc, 'Mapa de montagem das folhas (faixas verdes = cola · bordas vermelhas = aparar)', 15, 116,
      { cor: VERDE, negrito: true, tamanho: 3.35 });

    let cursorPag = 2;
    const colXs = [15, 59, 103, 148];
    for (const [idx, g] of grupos.entries()) {
      mapa(doc, g, colXs[idx], cursorPag, 42);
      cursorPag += g.paginas.length;
    }

    if (modoBancada) {
      txt(doc, 'Corte pela linha lisa de fora. A margem já está incluída.', 15, 171, { cor: VERDE, tamanho: 4.0, negrito: true });
      blocoCompacto(doc, 15, 181, 86, 'Ombros, sob-manga e laterais',
        usaFrancesa
          ? `Francesa com ${fmt(m.margemEstruturalCm)} cm de margem total. Primeira passada a 5 mm da borda. Após aparar e virar, segunda passada a 1 cm da dobra.`
          : `Costura simples com ${fmt(m.margemEstruturalCm)} cm de margem total (direito com direito) e acabamento em zigue-zague 3 pontinhos (Tecla 6).`);
      blocoCompacto(doc, 109, 181, 86, 'Cava, barras e faixa',
        `Cava a ${fmt(m.margemCavaCm)} cm. Barra e punho com 2 dobras de 1 cm. Faixa e decote com 1 cm de margem, mais ${fmt(m.reservaFaixaCm / 2)} cm em cada ponta inferior para medir na peça.`);
      desenharPranchaPecas(doc, figuras);
      if (e.demo) {
        box(doc, 15, 256.5, 180, 7.5, '#f8eaec');
        txt(doc, 'AVISO: DEMONSTRAÇÃO — NÃO USAR PARA CORTAR — confirme busto, quadril e pré-lavagem antes do corte.',
          19, 258.9, { cor: VINHO, tamanho: 2.55, negrito: true });
      }
    } else {
      box(doc, 15, 173, 180, 21.5, '#fdf6ec');
      traco(doc, [[15, 173], [195, 173], [195, 194.5], [15, 194.5]], { cor: '#9e5a10', largura: 0.35 }, true);
      txt(doc, 'ALERTA OBRIGATÓRIO · SENTIDO DO FIO E PROVA ANTES DE APARAR', 19, 176.2,
        { cor: '#8a4a05', tamanho: 3.05, negrito: true });
      doc.fillColor('#5d3607').font('Helvetica').fontSize(2.72).text(
        'Costas na DOBRA CENTRAL; demais peças com seta paralela à ourela. Corte na LINHA CONTÍNUA EXTERNA (c/ degrau na axila!) e confira a região antes de aparar e faça a prova antes da faixa e das barras.',
        19, 181.0, { width: 172, lineGap: 0.45 },
      );

      txt(doc,
        `${m.nivelRotulo} · Lat/Sob-manga ${fmt(m.margemLateralCorteCm)} cm (${fmt(m.margemEstruturalCm)} + ${fmt(m.reservaLateralCm)}), Ombro ${fmt(m.margemOmbroCorteCm)} cm, Cava ${fmt(m.margemCavaCm)} cm, Barra/Punho ${fmt(m.margemBarraCorteCm)} cm, Faixa +${fmt(m.reservaFaixaCm)} cm reserva.`,
        15, 197.5, { cor: TEXTO, tamanho: 2.7 });

      desenharGuiaDeLinhas(doc, {
        x: 15,
        y: 205,
        w: 180,
        h: 43,
        lateral: modelo.politicasReserva?.lateral,
      });

      if (e.demo) {
        box(doc, 15, 251, 180, 10, '#f8eaec');
        txt(doc, 'AVISO: DEMONSTRAÇÃO — NÃO USAR PARA CORTAR — confirme busto, quadril e pré-lavagem antes do corte.',
          19, 254.2, { cor: VINHO, tamanho: 2.75, negrito: true });
      }
    }

    legenda(doc, 267, true, modoBancada);
    rodape(doc, `Folha de calibração e montagem · 100% · ${nivelRotulo}`, 1, total);

    let numero = 2;
    for (const g of grupos) {
      for (const folha of g.paginas) {
        cabecalhoFolhaMolde(doc, id, folha, g.nome, Boolean(e.demo), nivelRotulo, figuras.find(figura => figura.sigla === g.id)?.tinta);
        janelaImpressa(doc, g, folha, FOLHA_KIMONO);
        corteNaFolhaKimono(doc, g, folha);
        legenda(doc, 279, false, modoBancada);
        rodape(doc, `${id} · ${g.nome} · Folha ${folha.id}`, numero++, total);
      }
    }
  });
}

export function imprimirGuiaKimono(arquivo, id, modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const total = 6;
  const videos = listarVideosDoNivel(m.nivel);

  return criarPdf(arquivo, `Guia ilustrado do kimono / ${id}`, doc => {
    // Pág 1: Ficha técnica, reservas, distância chapa HD6805C e retalho
    cabecalho(doc, id, 'Guia Ilustrado · Kimono Drop-Shoulder', `Ficha técnica, reservas v2, distância na chapa (${MAQUINA_ATELIE.nome}) e treino em retalho.`, Boolean(e.demo), m.nivelRotulo);
    let y = 41;
    box(doc, 15, y, 180, 38, FUNDO);
    y = blocoCompacto(doc, 19, y + 3, 172, '1. Resumo da Peça e Reservas de Segurança (Linha Nominal Preservada)',
      `• Estilo: ${e.estilo === 'robe_transpassado' ? 'Robe Transpassado' : 'Cardigã Aberto c/ Faixa Frontal Contínua'} · Comprimento pronto ${fmt(m.comprimentoCm)} cm · Manga Drop ${fmt(m.comprimentoMangaDoOmbroCm)} cm · Punho ${fmt(m.aberturaPunhoCm)} cm.\n` +
      `• Vestibilidade: Busto ${fmt(m.bustoCm)} cm / Quadril ${fmt(m.quadrilCm)} cm · Folga +${fmt(m.folgaCorpoCm)} cm · Volta pronta total ${fmt(m.voltaTotalComFaixaCm)} cm.\n` +
      `• Reservas de iniciante incluídas no corte: +${fmt(m.reservaLateralCm)} cm lateral/sob-manga, +${fmt(m.reservaOmbroCm)} cm ombro, +${fmt(m.reservaBarraCm)} cm barra/punho e +${fmt(m.reservaFaixaCm)} cm na Faixa Frontal.`) + 5;

    y = Math.max(y, 82);
    box(doc, 15, y, 180, 82, PAPEL);
    txt(doc, '2. Distância Real da Agulha à Borda na Chapa (HD6805C)', 19, y + 3, { cor: VERDE, tamanho: 3.3, negrito: true });
    let gy = y + 9;
    for (const g of modelo.guiaAgulhaPorRegiao) {
      txt(doc, `${g.regiao}: Prova ${fmt(g.distanciaBordaNaProvaCm)} cm -> Pós-aparo ${fmt(g.distanciaBordaPosAparoCm)} cm`, 19, gy, { negrito: true, tamanho: 2.85, cor: TEXTO });
      doc.fillColor(SUB).font('Helvetica').fontSize(2.6).text(g.notaChapa, 19, gy + 3.6, { width: 172 });
      gy = doc.y + 1.8;
    }

    y = 170;
    box(doc, 15, y, 180, 102, '#fdf6ec');
    txt(doc, '3. Treino Obrigatório em Retalho (15 × 15 cm) antes de Cortar o Kimono', 19, y + 3, { cor: '#8a4a05', tamanho: 3.3, negrito: true });
    let ry = y + 9;
    for (const item of modelo.planoValidacaoProgressiva.checklistRetalho) {
      txt(doc, `[ ] ${item.titulo}`, 19, ry, { negrito: true, tamanho: 2.85, cor: TEXTO });
      doc.fillColor(TEXTO).font('Helvetica').fontSize(2.65).text(item.comoFazer, 22, ry + 3.6, { width: 168 });
      ry = doc.y + 2.0;
    }
    rodape(doc, 'Página 1 · Ficha técnica, chapa HD6805C e retalho', 1, total);

    // Pág 2: Plano de corte e tecido
    cabecalho(doc, id, 'Etapa 1 · Pré-lavagem, Fio e Plano de Corte', `Tecido: ${e.tecido} · Consumo estimado ${modelo.planoCorte.consumoMinimoCm} cm (recom. ${fmt(modelo.planoCorte.consumoRecomendadoM)} m).`, Boolean(e.demo), m.nivelRotulo);
    let y2 = 42;
    y2 = blocoCompacto(doc, 15, y2, 180, 'Perfil Têxtil e Pré-Lavagem Obrigatória',
      `${modelo.perfilTecido.preEncolhimento} ${modelo.perfilTecido.instrucaoPreLavagem}\nAgulha: ${modelo.perfilTecido.agulha} · Ponto definitivo: ${modelo.perfilTecido.pontoMaquinaMm} · ${modelo.perfilTecido.linha}.`) + 4;
    if (modelo.planoCorte.alertaTecidoEstreito) {
      box(doc, 15, y2, 180, 22, '#f8eaec');
      y2 = blocoCompacto(doc, 19, y2 + 3, 172, 'ALERTA DE TECIDO ESTREITO (Reservas Mantidas)', modelo.planoCorte.alertaTecidoEstreito, VINHO) + 5;
    }
    box(doc, 15, y2, 180, 115, FUNDO);
    txt(doc, 'Esquema de Encaixe na Mesa (Largura útil ' + modelo.planoCorte.larguraUtilTecidoCm + ' cm)', 19, y2 + 3, { cor: VERDE, tamanho: 3.2, negrito: true });
    const pc = modelo.planoCorte;
    const sc = Math.min(165 / (pc.consumoMinimoCm * 10), 75 / (pc.larguraUtilTecidoCm * 10));
    const ox = 22;
    const oy = y2 + 12;
    traco(doc, [[ox, oy], [ox + pc.consumoMinimoCm * 10 * sc, oy], [ox + pc.consumoMinimoCm * 10 * sc, oy + pc.larguraUtilTecidoCm * 10 * sc], [ox, oy + pc.larguraUtilTecidoCm * 10 * sc]], { cor: VERDE, largura: 0.4, traco: [2, 1.5] }, true);
    for (const p of pc.pecas) {
      box(doc, ox + p.y * sc, oy + p.x * sc, p.h * sc, p.w * sc, p.cor);
      traco(doc, [[ox + p.y * sc, oy + p.x * sc], [ox + (p.y + p.h) * sc, oy + p.x * sc], [ox + (p.y + p.h) * sc, oy + (p.x + p.w) * sc], [ox + p.y * sc, oy + (p.x + p.w) * sc]], CONTORNO, true);
      txt(doc, p.rotulo, ox + p.y * sc + 1.5, oy + p.x * sc + 2.5, { tamanho: 2.2, negrito: true });
    }
    rodape(doc, 'Página 2 · Plano de corte e tecido', 2, total);

    // Pág 3: Estágio 2 - Montagem reversível
    cabecalho(doc, id, 'Etapa 2 · Montagem do corpo e das mangas', 'Costure ombros, encaixe a manga com o corpo aberto e feche do punho à barra.', Boolean(e.demo), m.nivelRotulo);
    let y3 = 42;
    for (const op of modelo.operationGraph.slice(1, 4)) {
      box(doc, 15, y3, 180, 62, PAPEL);
      blocoCompacto(doc, 19, y3 + 3, 172, op.titulo,
        `• Preparação: ${op.facesContato}\n` +
        `• Ação: ${op.acao}\n` +
        `• Máquina / Mão: ${op.maquinaConfig}\n` +
        `• Confira & Recuperação: ${op.inspecao} | Se der errado: ${op.eSeDerErrado}`, VERDE);
      y3 += 67;
    }
    rodape(doc, 'Página 3 · Montagem direta', 3, total);

    // Pág 4: Prova no corpo e leitura das linhas do molde
    cabecalho(doc, id, 'Vista o kimono e confira o caimento', 'Confira se os ombros assentam e se você consegue levantar e cruzar os braços.', Boolean(e.demo), m.nivelRotulo);
    let y4 = 42;
    box(doc, 15, y4, 180, 96, FUNDO);
    const sobraNaLateral = modelo.politicasReserva.lateral.reservaAjusteMm > 0;
    y4 = blocoCompacto(doc, 19, y4 + 3, 172, 'O que conferir no espelho',
      '1. Vista o kimono montado. Dobre as barras para conferir a altura e marque com giz.\n' +
      '2. Olhe os ombros. A gola das costas fica no lugar ou escorrega para trás?\n' +
      '3. Levante e cruze os braços à frente. O tecido repuxa embaixo do braço?' +
      (sobraNaLateral ? ' Se apertar, use a sobra na lateral ou embaixo da manga.\n' : ' Se apertar, marque onde repuxa para ajustar o molde.\n') +
      '4. Confira no espelho onde terminam a barra e o punho.\n' +
      '5. Marque no kimono o ponto exato onde as pontas da Faixa Frontal encontram a barra pronta ANTES de cortar a sobra da faixa!') + 8;

    const diagY = 148;
    desenharGuiaDeLinhas(doc, {
      x: 15,
      y: diagY,
      w: 180,
      h: 44,
      lateral: modelo.politicasReserva?.lateral,
    });
    box(doc, 15, diagY + 48, 180, 28, PAPEL);
    blocoCompacto(doc, 19, diagY + 51, 172, 'Se precisar prender um trecho para provar',
      `• Máquina (${QUANDO_ALINHAVAR.modos.maquina.regulagem.replace(/\.$/, '')}) apenas no trecho que precisa ficar preso. À mão, dê pontos largos na axila ou nas dobras que saem do lugar.`, VERDE);
    rodape(doc, 'Página 4 · Prova física e diagrama de reservas', 4, total);

    // Pág 5: Estágio 3 - Acabamento definitivo e Faixa Frontal
    cabecalho(doc, id, 'Etapa 3 · Acabamento e Faixa Frontal Contínua (Pós-G7)', 'Depois da prova, acabe as bordas e meça a faixa sobre a peça montada.', Boolean(e.demo), m.nivelRotulo);
    let y5 = 42;
    for (const op of modelo.operationGraph.slice(5)) {
      box(doc, 15, y5, 180, 82, PAPEL);
      blocoCompacto(doc, 19, y5 + 3, 172, op.titulo,
        `• Preparação: ${op.facesContato}\n` +
        `• Execução passo a passo: ${op.acao}\n` +
        `• Máquina: ${op.maquinaConfig}\n` +
        `• Inspeção: ${op.inspecao}\n` +
        `• Se der errado: ${op.eSeDerErrado}`, VERDE);
      y5 += 88;
    }
    rodape(doc, 'Página 5 · Acabamento definitivo pós-G7', 5, total);

    // Pág 6: Bibliografia auditada e vídeos
    cabecalho(doc, id, 'Fontes Técnicas, Diagnóstico Rápido e Vídeos', `Referências auditadas (Norma §3 & §14) para ${m.nivelRotulo}.`, Boolean(e.demo), m.nivelRotulo);
    let y6 = 42;
    box(doc, 15, y6, 180, 62, FUNDO);
    blocoCompacto(doc, 19, y6 + 3, 172, '1. Fundamentação Técnica Auditada (Livros Locais & FreeSewing MIT)',
      '• Winifred Aldrich — Metric Pattern Cutting (4th Ed., pp. 134–137; 6th Ed. Cap. 11): Easy Fitting Overgarment & Flat Kimono Block.\n' +
      '• Helen Joseph-Armstrong — Patternmaking for Fashion Design (3rd Ed., Cap. 15, pp. 358–379): Kimono Torso Foundation & Drop Shoulder Draft.\n' +
      '• Reader\'s Digest — Complete Guide to Sewing (2011, pp. 172–173, 219–220): Faixas frontais contínuas e reforço sob o braço.\n' +
      '• Claire Shaeffer — Fabric Sewing Guide (2nd Ed., p. 141): Ombro caído (dropped shoulder) dispensa cabeça alta de manga.\n' +
      '• FreeSewing @freesewing/breanna v4.10.2 (MIT): Confronto em 07-benchmark-kimono.svg.');

    y6 = 110;
    txt(doc, `2. Vídeos de apoio adequados ao ${m.nivelRotulo} (YouTube)`, 15, y6, { cor: VERDE, tamanho: 3.3, negrito: true });
    txt(doc, NOTA_TRANSPARENCIA_VIDEOS, 15, y6 + 4.8, { cor: SUB, tamanho: 2.4 });
    let vy = y6 + 11;
    for (const v of videos.slice(0, 5)) {
      box(doc, 15, vy, 180, 17, PAPEL);
      txt(doc, `${v.etapa} [${v.duracao} · ${v.statusVerificacao === 'minutagem_registrada' ? 'Minutagem verificada' : 'Referência complementar'}]`, 18, vy + 1.8, { cor: TEXTO, tamanho: 2.7, negrito: true });
      doc.fillColor(VERDE).font('Helvetica-Bold').fontSize(2.6).text(v.titulo + ' — ' + v.url, 18, vy + 5.6, { link: v.url, underline: true, width: 174 });
      doc.fillColor(SUB).font('Helvetica').fontSize(2.45).text('O que observar: ' + v.observar, 18, vy + 9.4, { width: 174 });
      vy += 18.2;
    }
    rodape(doc, `Página 6 · Bibliografia e vídeos (${m.nivelRotulo})`, 6, total);
  });
}
