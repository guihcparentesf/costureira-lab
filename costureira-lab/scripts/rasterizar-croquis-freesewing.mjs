import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { createContext, runInContext } from 'node:vm';
import { build } from 'esbuild';

// Usado só pelo importador do acervo. Os módulos upstream fixados rodam sem
// process, rede ou acesso ao sistema de arquivos. A saída é SVG com poucos elementos.
const [, , pasta, ...ids] = process.argv;
if (!pasta || !ids.length || ids.some(id => !/^[a-z]+$/.test(id))) throw new Error('Lista de desenhos inválida.');

const corpo = ids.map(id => {
  // O componente Skully completo no upstream está chamando um Back ausente.
  const componente = id === 'skully' ? 'SkullyFront' : id[0].toUpperCase() + id.slice(1);
  return 'export { ' + componente + ' as ' + id + ' } from ' + JSON.stringify('./' + id + '.mjs') + ';';
}).join('\n');
const viteReact = `export default {
  Fragment: 'fragment',
  createElement(tipo, props, ...children) {
    if (typeof tipo === 'function') return tipo({ ...props, children });
    return { tipo, props: props || {}, children };
  },
};`;
const arquivos = new Set(['shared.mjs', ...ids.map(id => id + '.mjs')]);
const compilado = await build({
  stdin: { resolveDir: pasta, contents: corpo, loader: 'js' },
  write: false, bundle: true, format: 'iife', globalName: 'desenhos', loader: { '.mjs': 'jsx' },
  plugins: [{
    name: 'somente-croquis',
    setup(contexto) {
      contexto.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'croquis' }));
      contexto.onLoad({ filter: /^react$/, namespace: 'croquis' }, () => ({ contents: viteReact }));
      contexto.onResolve({ filter: /.*/ }, ({ path: origem }) => {
        const nome = path.basename(origem);
        if (origem !== './' + nome || !arquivos.has(nome)) throw new Error('Importação não autorizada: ' + origem);
        return { path: path.join(pasta, nome), namespace: 'arquivos' };
      });
      contexto.onLoad({ filter: /\.mjs$/, namespace: 'arquivos' }, async ({ path: arquivo }) =>
        ({ contents: await readFile(arquivo, 'utf8'), loader: 'jsx', resolveDir: pasta }));
    },
  }],
});
const vm = createContext({}, { codeGeneration: { strings: false, wasm: false } });
runInContext(compilado.outputFiles[0].text, vm, { timeout: 3000 });

const elementos = new Set('svg defs g path circle ellipse rect line polyline polygon clipPath mask linearGradient radialGradient stop pattern symbol use title desc style text tspan'.split(' '));
const atributos = new Set('xmlns viewBox d transform fill stroke opacity fillOpacity fillRule strokeWidth strokeOpacity strokeDasharray strokeDashoffset strokeLinecap strokeLinejoin strokeMiterlimit clipRule clipPath id x y x1 x2 y1 y2 cx cy r rx ry width height points textAnchor fontSize fontWeight gradientUnits gradientTransform offset stopColor stopOpacity href xlinkHref'.split(' '));
const propSvg = new Map([
  ['fillOpacity','fill-opacity'], ['fillRule','fill-rule'], ['strokeWidth','stroke-width'],
  ['strokeOpacity','stroke-opacity'], ['strokeDasharray','stroke-dasharray'], ['strokeDashoffset','stroke-dashoffset'],
  ['strokeLinecap','stroke-linecap'], ['strokeLinejoin','stroke-linejoin'], ['strokeMiterlimit','stroke-miterlimit'],
  ['clipRule','clip-rule'], ['clipPath','clip-path'], ['textAnchor','text-anchor'], ['fontSize','font-size'],
  ['fontWeight','font-weight'], ['stopColor','stop-color'], ['stopOpacity','stop-opacity'], ['xlinkHref','href'],
]);
const esc = texto => String(texto).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);

function serializar(no) {
  if (Array.isArray(no)) return no.map(serializar).join('');
  if (typeof no === 'string' || typeof no === 'number') return esc(no);
  if (!no) return '';
  const { tipo, props, children } = no;
  const filhos = serializar(children);
  if (tipo === 'fragment') return filhos;
  if (!elementos.has(tipo)) throw new Error('Elemento de desenho inesperado: ' + tipo);
  const propriedades = Object.entries(props)
    .filter(([nome, valor]) => atributos.has(nome) && ['string', 'number'].includes(typeof valor))
    .map(([nome, valor]) => ' ' + (propSvg.get(nome) ?? nome) + '="' + esc(valor) + '"').join('');
  return '<' + tipo + propriedades + '>' + filhos + '</' + tipo + '>';
}

const resultado = {};
for (const id of ids) {
  const no = runInContext('desenhos[' + JSON.stringify(id) + ']({ className: "", stroke: 1 })', vm, { timeout: 1200 });
  resultado[id] = serializar(no);
}
process.stdout.write(JSON.stringify(resultado));
