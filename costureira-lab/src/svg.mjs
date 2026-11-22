import { d } from './geometria.mjs';
import { ESTILO, seta } from './layout.mjs';
import { AVISO_DEMO } from './modelo.mjs';

const esc = t => String(t).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const texto = (x, y, t, size, cor = '#18242a', peso = 'normal') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${cor}" font-weight="${peso}">${esc(t)}</text>`;
const linha = (ps, { cor, largura, traco }, fechar = false, fill = 'none', id = '') =>
  `<path ${id ? 'id="' + id + '"' : ''} d="${d(ps, fechar)}" fill="${fill}" stroke="${cor}" stroke-width="${largura}"${traco ? ' stroke-dasharray="' + traco.join(' ') + '"' : ''}/>`;
const cab = (w, h, title, unidade = '') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}${unidade}" height="${h}${unidade}" viewBox="0 0 ${w} ${h}" font-family="Arial, sans-serif" role="img"><title>${esc(title)}</title><rect width="100%" height="100%" fill="#fff"/>`;

export function moldeSvg(prancha, versao, demo) {
  const nome = prancha.nome + ' · ' + versao;
  const conteudo = [];
  for (const p of prancha.pecas) {
    conteudo.push(linha(p.corte, ESTILO.corte, true, 'none', p.id + '-corte'));
    for (const m of p.marcas) {
      const segmentos = m.tipo === 'fio' ? seta(m.pontos) : [m.pontos];
      conteudo.push(...segmentos.map((s, i) => linha(s, ESTILO[m.tipo], false, 'none', i ? '' : m.id)));
    }
    const [x, y] = p.pos;
    conteudo.push(texto(x, y - 5, p.nome + ' · ' + p.quantidade, 4, '#18242a', 'bold'));
    for (const t of p.texto) conteudo.push(...t.linhas.map((s, i) => texto(t.x, t.y + i * 5, s, 4)));
  }
  return cab(prancha.w, prancha.h + 12, nome, 'mm') +
    texto(12, 9, (demo ? AVISO_DEMO : 'PROVA PARCIAL') + '  |  ' + nome, 4.5, '#a23444', 'bold') +
    '<g transform="translate(0 12)">' + conteudo.join('\n') + '</g></svg>\n';
}

const navy = '#254653';
const vinho = '#a23450';
const acento = '#a96c41';

function comprimentoCm(n) {
  return (n / 10).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
}

export function desenhoModelo(modelo, costas = false) {
  const g = modelo.envelope;
  const neck = costas ? g.costas : g.frente;
  const comprimento = modelo.valores.perfil.referencias.barraCm * 10;
  const perfilExterno = [neck.at(-1), g.topo, ...g.sob, ...g.lateral.slice(1)];
  const esp = ([x, y]) => [-x, y];
  const metadeGola = neck.at(-1)[0];
  return {
    corpo: [...perfilExterno, ...perfilExterno.slice().reverse().map(esp)],
    barra: [g.lateral.at(-1), [g.lateral.at(-1)[0] * 1.12, comprimento],
      [-g.lateral.at(-1)[0] * 1.12, comprimento], esp(g.lateral.at(-1))],
    gola: [[-metadeGola, 1], [-metadeGola, -modelo.medidas.golaAcabadaMm * 1.25],
      [metadeGola, -modelo.medidas.golaAcabadaMm * 1.25], [metadeGola, 1],
      ...neck.slice().reverse(), ...neck.slice(1).map(esp)],
    faixa: [[-g.lateral.at(-1)[0], g.cinturaY - 14], [g.lateral.at(-1)[0], g.cinturaY - 14],
      [g.lateral.at(-1)[0], g.cinturaY + 14], [-g.lateral.at(-1)[0], g.cinturaY + 14]],
    fenda: costas ? null : [[0, -modelo.medidas.golaAcabadaMm * 1.25], g.pontaFenda],
  };
}

export function comparacaoSvg(a, b, ida, idb) {
  const demo = a.valores.tipo === 'demonstracao';
  const w = 1000;
  const titulo = 'Vestido midi de gola alta';
  const comparando = ida !== idb;
  const mudouFenda = a.medidas.fendaMm !== b.medidas.fendaMm;
  const partes = [
    cab(w, 726, titulo), '<rect width="100%" height="96" fill="#f3f0e8"/>',
    texto(40, 34, 'COSTUREIRA LAB  /  ESTUDO DE MODELAGEM', 14, navy, 'bold'),
    texto(40, 72, titulo, 30, navy, 'bold'),
    texto(40, 126, demo ? AVISO_DEMO : 'PROVA PARCIAL · RECONSTRUÇÃO MEDIDA', 15, vinho, 'bold'),
  ];
  const escala = Math.min(0.32, 205 / Math.max(a.envelope.topo[0], b.envelope.topo[0]),
    370 / (a.valores.perfil.referencias.barraCm * 10 + a.medidas.golaAcabadaMm * 1.25));
  for (const [i, costas] of [false, true].entries()) {
    const x = 256 + 488 * i;
    const ma = desenhoModelo(a, costas);
    const mb = desenhoModelo(b, costas);
    partes.push(texto(x - 34, 172, costas ? 'COSTAS' : 'FRENTE', 15, navy, 'bold'));
    partes.push(`<g transform="translate(${x} 227) scale(${escala})">`);
    const largura = 1.6 / escala;
    partes.push(linha(ma.barra, { cor: '#87969a', largura, traco: [6 / escala, 4 / escala] }, false));
    partes.push(linha(ma.corpo, { cor: navy, largura: 0 }, true, '#f9f6ef'));
    const meio = ma.corpo.length / 2;
    partes.push(linha(ma.corpo.slice(0, meio), { cor: navy, largura }));
    partes.push(linha(ma.corpo.slice(meio), { cor: navy, largura }));
    partes.push(linha(ma.gola, { cor: navy, largura }, true, '#e7edeb'));
    partes.push(linha(ma.faixa, { cor: acento, largura }, true, '#f5e9d9'));
    if (ma.fenda) partes.push(linha(ma.fenda, { cor: navy, largura }));
    if (JSON.stringify(a.envelope.sob) !== JSON.stringify(b.envelope.sob)) {
      for (const s of [-1, 1]) {
        const ps = [b.envelope.topo, ...b.envelope.sob].map(([x, y]) => [s * x, y]);
        partes.push(linha(ps, { cor: vinho, largura: 2 / escala, traco: [6 / escala, 3 / escala] }));
      }
    }
    if (mb.fenda && JSON.stringify(ma.fenda) !== JSON.stringify(mb.fenda)) {
      partes.push(linha(mb.fenda, { cor: vinho, largura: 2 / escala, traco: [5 / escala, 3 / escala] }));
    }
    partes.push('</g>');
  }
  partes.push(
    '<rect x="40" y="614" width="920" height="78" rx="9" fill="#f3f0e8"/>',
    texto(60, 642, comparando ? ida + ' · linha contínua' : 'Versão ' + ida, 15, navy, 'bold'),
    comparando ? texto(420, 642, idb + ' · alteração tracejada', 15, vinho, 'bold') : '',
    texto(60, 674, 'Abertura de cada manga   ' + comprimentoCm(a.medidas.aberturaMangaMm) +
      (comparando && !mudouFenda ? ' → ' + comprimentoCm(b.medidas.aberturaMangaMm) : '') + ' cm', 17, navy),
    mudouFenda ? texto(540, 674, 'Fenda   ' + comprimentoCm(a.medidas.fendaMm) + ' → ' +
      comprimentoCm(b.medidas.fendaMm) + ' cm', 17, vinho) : '',
    texto(40, 714, 'Desenho esquemático. A saia tracejada é ilustrativa. Queda e movimento serão avaliados no tecido.', 13, navy),
    '</svg>\n',
  );
  return partes.join('\n');
}
