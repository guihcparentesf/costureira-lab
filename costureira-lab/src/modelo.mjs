import { z } from 'zod';
import {
  caixa, comprimento, contorno, cortarInicio, deslocar, distancia, alturaEmX, igual, meio,
  perto, rebaterBarraVertical, validarPoligono,
} from './geometria.mjs';
import { NIVEIS, NIVEL_PADRAO, normalizarNivel, obterPerfilNivel } from './niveis.mjs';
import { identificarPerfilTecido } from './tecidos.mjs';

export const AVISO_DEMO = 'DEMONSTRAÇÃO — NÃO USAR PARA CORTAR';
export const MODELO = 'vestido-midi-dobra-ombro';
export const VERSAO = '0.1.0';
export const margem = Object.freeze({ decote: 10, lateral: 12, manga: 20, prova: 15, gola: 10 });
const cm = z.number().finite().positive().max(350);
const nota = z.string().trim().min(1).max(250);
const ponto = z.tuple([z.number().finite().min(0).max(175), z.number().finite().min(0).max(175)]);
const curva = z.array(ponto).min(2).max(60);
const perfil = z.object({
  bustoCm: cm, cinturaCm: cm, quadrilCm: cm, pescocoCm: cm, cabecaCm: cm,
  larguraNominalCm: cm, larguraUtilCm: cm,
  referencias: z.object({
    faixaCm: cm, barraCm: cm, mangaCm: cm, origemManga: nota,
  }).strict(),
}).strict();
const corte = z.object({
  construcao: z.literal('inteirico-simetrico'),
  fendaPosicao: z.literal('centro-frente'),
  origem: z.enum(['exemplo-ficticio', 'medicao-peca-aberta']),
  fonte: nota,
  decoteFrenteCm: curva,
  decoteCostasCm: curva,
  mangaTopoCm: ponto,
  mangaFimCm: ponto,
  sobBracoCm: curva,
  lateralCm: curva,
  fendaCm: cm,
}).strict();
const nivelOpcionalSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());
const estilo = z.object({
  golaAcabadaCm: cm.max(12),
  aberturaExtraMangaCm: z.number().finite().min(0).max(30),
  acrescimoFendaCm: z.number().finite().min(-20).max(20),
  nivel: nivelOpcionalSchema,
  tecido: z.string().trim().min(1).max(200).optional(),
}).strict();
export const entrada = z.object({
  modelo: z.literal(MODELO),
  tipo: z.enum(['demonstracao', 'pessoal']),
  perfil, corte, estilo,
}).strict();

const mm = n => n * 10;
const escala = pontos => pontos.map(p => p.map(mm));
const espelhar = ([x, y]) => [x, -y];
const retangulo = (w, h) => [[0, 0], [w, 0], [w, h], [0, h]];
const adicionar = (p, v) => p.map((n, i) => n + v[i]);
const fail = mensagem => { throw new Error(mensagem); };
const fita = (tipo, pontos, id, texto) => ({ tipo, pontos, id, ...(texto ? { texto } : {}) });
const arred = n => Math.round(n * 1000) / 1000;

function decoteValido(ps, lado) {
  if (ps[0][0] !== 0 || ps.at(-1)[1] !== 0 || ps[0][1] <= margem.decote ||
    ps.slice(1).some(([x, y], i) => x <= ps[i][0] || y > ps[i][1])) {
    fail('Decote ' + lado + ': informe os pontos do centro até o ombro, com X crescente e Y decrescente.');
  }
}

function larguraNaAltura(pontos, y) {
  const i = pontos.findIndex(p => p[1] >= y);
  if (i === -1) return null;
  if (i === 0) return perto(pontos[0][1], y) ? pontos[0][0] : null;
  const [a, b] = pontos.slice(i - 1, i + 1);
  return meio(a, b, (y - a[1]) / (b[1] - a[1]))[0];
}

export function modelar(dados) {
  const valores = entrada.parse(dados);
  const { perfil: p, corte: c, estilo: e } = valores;
  const perfilNivel = obterPerfilNivel(e.nivel ?? NIVEL_PADRAO);
  const perfilTecido = identificarPerfilTecido(e.tecido ?? 'Tecido plano leve a médio');
  const margemLateral = perfilNivel.id === 'iniciante' ? margem.lateral : 15;
  const frente = escala(c.decoteFrenteCm);
  const costas = escala(c.decoteCostasCm);
  const topo = c.mangaTopoCm.map(mm);
  const fimA = c.mangaFimCm.map(mm);
  const sobA = escala(c.sobBracoCm);
  const lateral = escala(c.lateralCm);
  const axila = lateral[0];
  const barra = lateral.at(-1);
  const cinturaY = mm(p.referencias.faixaCm);
  const meiaAberturaExtra = mm(e.aberturaExtraMangaCm) / 2;
  const fim = [fimA[0], fimA[1] + meiaAberturaExtra];
  const pespontoFenda = 2;
  decoteValido(frente, 'frente');
  decoteValido(costas, 'costas');
  if (!igual(frente.at(-1), costas.at(-1)) || frente.at(-1)[0] >= axila[0]) {
    fail('Os dois decotes precisam encontrar o mesmo ponto na dobra do ombro, antes da axila.');
  }
  if (topo[1] !== 0 || !perto(topo[0], fimA[0]) || fimA[1] <= 0 || topo[0] <= axila[0] ||
    !igual(sobA[0], fimA) || !igual(sobA.at(-1), axila) ||
    sobA.slice(1).some(([x], i) => x >= sobA[i][0])) {
    fail('Manga incompatível com a construção desta versão. Confira barra vertical, caminho sob o braço e axila.');
  }
  if (lateral.slice(1).some(([x, y], i) => x <= frente.at(-1)[0] || y <= lateral[i][1]) ||
    axila[1] <= Math.max(frente[0][1], costas[0][1]) || cinturaY <= axila[1] + 10 ||
    barra[1] < cinturaY + 60 || barra[1] >= mm(p.referencias.barraCm)) {
    fail('A lateral deve descer da axila e terminar ao menos 6 cm abaixo da faixa, antes da barra do vestido.');
  }
  if (p.larguraUtilCm > p.larguraNominalCm ||
    (valores.tipo === 'pessoal') !== (c.origem === 'medicao-peca-aberta')) {
    fail('Confirme a largura útil e descreva na fonte as medidas usadas para traçar a peça aberta.');
  }

  const sob = sobA.map(([x, y]) => [x, y + meiaAberturaExtra * (x - axila[0]) / (topo[0] - axila[0])]);
  const cf = [0, barra[1]];
  const cb = espelhar(cf);
  const frenteSaia = [...lateral.slice().reverse(), ...sob.slice(0, -1).reverse()];
  const vertices = [];
  const margens = [];
  function adicionarBorda(pontos, valor) {
    for (const ponto of pontos.slice(0, -1)) {
      vertices.push(ponto);
      margens.push(valor);
    }
  }
  adicionarBorda([cf, frenteSaia[0]], margem.prova);
  adicionarBorda(frenteSaia, margemLateral);
  const barraRebatida = { indice: vertices.length, x: topo[0], margem: margem.manga };
  adicionarBorda([fim, topo, espelhar(fim)], margem.manga);
  adicionarBorda(sob.map(espelhar), margemLateral);
  adicionarBorda([espelhar(axila), ...lateral.slice(1).map(espelhar)], margemLateral);
  adicionarBorda([espelhar(barra), cb], margem.prova);
  adicionarBorda([cb, espelhar(costas[0])], 0);
  const indiceCostas = vertices.length;
  adicionarBorda(costas.map(espelhar), margem.decote);
  const indiceOmbro = vertices.length;
  adicionarBorda(frente.slice().reverse(), margem.decote);
  const indiceCentroFrente = vertices.length;
  adicionarBorda([frente[0], cf], 0);

  const recorte = contorno(vertices, margens, 'corpo');
  const corteCorpo = rebaterBarraVertical(recorte, barraRebatida);
  if (recorte.some(([x]) => x < -1e-6)) fail('A margem do corpo ultrapassa a dobra central.');
  const larguraCorte = 2 * caixa(recorte).direita;
  if (larguraCorte > mm(p.larguraUtilCm) + 1e-6) {
    fail('O corpo aberto exige ' + (larguraCorte / 10).toFixed(1) + ' cm de largura útil.');
  }
  const decoteCorteFrente = recorte.slice(indiceOmbro, indiceCentroFrente + 1).reverse();
  if (decoteCorteFrente.some(([x], i) => i > 0 && x <= decoteCorteFrente[i - 1][0]) ||
    decoteCorteFrente.at(-1)[0] < 30 || recorte[indiceCostas][1] >= 0 || decoteCorteFrente[0][1] <= 0) {
    fail('As margens fecharam ou deformaram o decote.');
  }
  const bordasDecote = recorte.slice(indiceCostas, indiceCentroFrente + 1);
  const cruzOmbro = bordasDecote.findIndex(([, y]) => y >= 0);
  const [oa, ob] = bordasDecote.slice(cruzOmbro - 1, cruzOmbro + 1);
  const ombroCorte = [meio(oa, ob, -oa[1] / (ob[1] - oa[1]))[0], 0];
  const inicioFenda = decoteCorteFrente[0];
  const profundidade = mm(c.fendaCm + e.acrescimoFendaCm);
  const pontaFenda = [0, inicioFenda[1] + profundidade];
  if (pontaFenda[1] + 20 >= cinturaY || pontaFenda[1] <= frente[0][1] + 30) {
    fail('Fenda fora do intervalo para o revel desta prova. Confira a profundidade e a altura da faixa.');
  }
  const fendaCostura = [[pespontoFenda, alturaEmX(decoteCorteFrente, pespontoFenda)],
    [pespontoFenda, frente[0][1] + 10], pontaFenda];

  // O V começa abaixo do decote. Alterar a profundidade preserva a boca do revel.
  const frenteEfetiva = cortarInicio(frente, pespontoFenda);
  const meiaFrente = comprimento(frenteEfetiva);
  const meiaCostas = comprimento(costas);
  const compGola = 2 * (meiaFrente + meiaCostas);
  const golaH = 2 * mm(e.golaAcabadaCm);
  const marcasGola = [meiaFrente, compGola / 2, compGola - meiaFrente];
  const linhaGola = [0, ...marcasGola, compGola].map(x => [x, golaH]);
  const gola = retangulo(compGola, golaH);
  const golaCorte = contorno(gola, Array(4).fill(margem.gola), 'gola');

  const topoRevel = cortarInicio(decoteCorteFrente, 0).filter(([x]) => x < 30);
  topoRevel.push([30, alturaEmX(decoteCorteFrente, 30)]);
  const virar = ([x, y]) => [-x, y];
  const revel = [...topoRevel.slice(1).reverse().map(virar), ...topoRevel,
    [30, pontaFenda[1] + 20], [-30, pontaFenda[1] + 20]];
  validarPoligono(revel, 'revel');

  const lateralFrente = larguraNaAltura(lateral, cinturaY);
  const indiceLateral = lateral.findIndex(([, y]) => y >= cinturaY);
  const [l1, l2] = lateral.slice(indiceLateral - 1, indiceLateral + 1);
  const pontoFaixa = [lateralFrente, cinturaY];
  const picoFaixa = [pontoFaixa, adicionar(pontoFaixa, deslocar(l2, l1, margemLateral, -1))];
  const picoManga = [meio(sob[0], sob[1]), adicionar(meio(sob[0], sob[1]),
    deslocar(sob[1], sob[0], margemLateral, -1))];
  const linhasLaterais = [
    fita('costura', lateral, 'lateral-frente'), fita('costura', lateral.map(espelhar), 'lateral-costas'),
    fita('costura', sob, 'sob-braco-frente'), fita('costura', sob.map(espelhar), 'sob-braco-costas'),
  ];
  const pecas = [
    {
      id: 'corpo', nome: '01 · Corpo inteiriço', quantidade: 'Cortar 1 na dobra central',
      detalhe: `Decote 1 | laterais ${margemLateral / 10} | manga 2 | barra de prova 1,5 cm`,
      corte: corteCorpo, contorno: vertices, margens, barraRebatida,
      marcas: [
        ...linhasLaterais,
        fita('costura', frenteEfetiva, 'decote-frente'),
        fita('costura', costas.map(espelhar), 'decote-costas'),
        fita('barra', [fim, topo, espelhar(fim)], 'barra-manga'),
        fita('barra', [cf, barra], 'barra-prova-frente'),
        fita('barra', [cb, espelhar(barra)], 'barra-prova-costas'),
        fita('dobra', [ombroCorte, [caixa(recorte).direita, 0]], 'ombros', 'Ombros · sem costura'),
        fita('dobra', [[0, recorte[indiceCentroFrente][1]], [0, caixa(recorte).baixo]], 'dobra-frente'),
        fita('dobra', [[0, caixa(recorte).y], [0, recorte[indiceCostas][1]]], 'dobra-costas'),
        fita('fenda', [inicioFenda, pontaFenda], 'corte-fenda'),
        fita('costura', fendaCostura, 'costura-fenda'),
        fita('pique', [frente.at(-1), ombroCorte], 'pique-ombro-decote'),
        fita('pique', picoFaixa, 'pique-faixa-frente'),
        fita('pique', picoFaixa.map(espelhar), 'pique-faixa-costas'),
        fita('pique', picoManga, 'pique-manga-frente'),
        fita('pique', picoManga.map(espelhar), 'pique-manga-costas'),
        fita('guia', [[0, cinturaY], pontoFaixa], 'altura-faixa'),
        fita('fio', [[85, 160], [85, cinturaY - 20]], 'fio-corpo'),
      ],
      texto: [{ x: 105, y: 200, linhas: ['FRENTE', 'Centro frente na dobra', 'Fenda: transferir antes de costurar'] },
        { x: 105, y: -180, linhas: ['COSTAS', 'Centro costas na dobra'] }],
    },
    {
      id: 'gola', nome: '02 · Gola alta', quantidade: 'Cortar 1 inteira',
      detalhe: 'Margens de 1 cm incluídas | bordas longas no sentido do fio',
      corte: golaCorte, contorno: gola, margens: Array(4).fill(margem.gola),
      marcas: [
        fita('costura', [[0, 0], [0, golaH], [compGola, golaH], [compGola, 0]], 'gola-costuras'),
        fita('costura', [[0, 0], [compGola, 0]], 'gola-borda-interna'),
        fita('dobra', [[0, golaH / 2], [compGola, golaH / 2]], 'gola-dobra', 'Dobra da gola'),
        fita('fio', [[20, golaH / 2], [Math.min(85, compGola - 20), golaH / 2]], 'fio-gola'),
        ...marcasGola.flatMap((x, i) => [
          fita('pique', [[x, golaH], [x, golaH + margem.gola]], 'gola-pique-' + (i + 1)),
          fita('pique', [[x, 0], [x, -margem.gola]], 'gola-pique-interno-' + (i + 1)),
        ]),
      ],
      texto: [{ x: 6, y: golaH * 0.23, linhas: ['CF'] }, { x: compGola - 16, y: golaH * 0.23, linhas: ['CF'] }],
    },
    {
      id: 'revel', nome: '03 · Revel da fenda', quantidade: 'Cortar 1 inteiro',
      detalhe: 'Contorno já inclui a largura de acabamento',
      corte: revel, contorno: revel, margens: Array(revel.length).fill(0),
      marcas: [
        fita('fenda', [inicioFenda, pontaFenda], 'revel-corte'),
        fita('costura', fendaCostura, 'revel-costura-dir'),
        fita('costura', fendaCostura.map(virar), 'revel-costura-esq'),
        fita('fio', [[17, inicioFenda[1] + 15], [17, pontaFenda[1] - 12]], 'fio-revel'),
      ],
      texto: [],
    },
  ];
  const pares = [
    ['gola / frente E', frenteEfetiva, linhaGola.slice(0, 2)],
    ['gola / costas E', costas, linhaGola.slice(1, 3)],
    ['gola / costas D', costas.map(espelhar), linhaGola.slice(2, 4)],
    ['gola / frente D', frenteEfetiva.map(virar), linhaGola.slice(3, 5)],
    ['sob braço (cada manga)', linhasLaterais[2].pontos, linhasLaterais[3].pontos],
    ['laterais (cada lado)', linhasLaterais[0].pontos, linhasLaterais[1].pontos],
    ['revel / fenda (cada lado)', pecas[0].marcas.find(m => m.id === 'costura-fenda').pontos,
      pecas[2].marcas.find(m => m.id === 'revel-costura-dir').pontos],
  ];
  const medidas = {
    aberturaMangaMm: arred(2 * distancia(topo, fim)),
    sobBracoMm: arred(comprimento(sob)),
    lateralMm: arred(comprimento(lateral)),
    larguraAbertaCorteMm: arred(larguraCorte),
    compProvaMm: barra[1],
    folgaNaFaixaMm: arred(4 * lateralFrente - mm(p.cinturaCm)),
    decoteCosturaMm: arred(compGola),
    golaAcabadaMm: golaH / 2,
    fendaMm: profundidade,
  };
  const envelope = { frente, costas, topo, fim, axila, sob, lateral, cinturaY, inicioFenda, pontaFenda, indiceCostas };
  return {
    valores,
    pecas,
    pares,
    medidas,
    envelope,
    marcasGola,
    perfilNivel,
    perfilTecido,
    margemLateralCm: margemLateral / 10,
  };
}

export function conferir(modelo) {
  const { pecas, pares, marcasGola } = modelo;
  for (const p of pecas) {
    validarPoligono(p.corte, p.id + ' / corte');
    const paralelo = contorno(p.contorno, p.margens, p.id);
    const esperado = p.barraRebatida ? rebaterBarraVertical(paralelo, p.barraRebatida) : paralelo;
    if (esperado.length !== p.corte.length || esperado.some((pt, i) => !igual(pt, p.corte[i]))) {
      fail(p.id + ': o corte não corresponde à linha e às margens registradas.');
    }
  }
  const marcas = id => pecas[0].marcas.find(m => m.id === id).pontos;
  for (const id of ['sob-braco', 'lateral', 'pique-faixa', 'pique-manga']) {
    const frente = marcas(id + '-frente');
    const costas = marcas(id + '-costas');
    if (frente.length !== costas.length || frente.some((pt, i) => !igual(espelhar(pt), costas[i]))) {
      fail(id + ': perda de simetria.');
    }
  }
  for (const [i, x] of marcasGola.entries()) {
    for (const prefixo of ['gola-pique-', 'gola-pique-interno-']) {
      const marca = pecas[1].marcas.find(m => m.id === prefixo + (i + 1));
      if (!marca?.pontos.every(p => perto(p[0], x))) fail('Pique deslocado na gola.');
    }
  }
  return pares.map(([id, a, b]) => {
    const mmA = comprimento(a);
    const mmB = comprimento(b);
    if (Math.abs(mmA - mmB) > 0.1) fail(id + ': bordas incompatíveis na linha de costura.');
    return { id, mmA: arred(mmA), mmB: arred(mmB), sobraIntencionalMm: 0 };
  });
}
