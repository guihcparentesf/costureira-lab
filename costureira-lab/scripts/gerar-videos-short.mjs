import { createRequire } from 'node:module';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { modelarShort } from '../src/short.mjs';
import { roteiroShortBancada } from '../src/guia-bancada-short.mjs';
import { cenasShort, desenharShort, paleta } from './cenas-videos-short.mjs';

const [bibliotecaCanvas, executavelFfmpeg, ...somente] = process.argv.slice(2);
if (!bibliotecaCanvas || !executavelFfmpeg) {
  throw new Error('Informe o diretório de @napi-rs/canvas e o executável do FFmpeg como os dois primeiros argumentos.');
}
const { createCanvas, Path2D, GlobalFonts } = createRequire(import.meta.url)(path.resolve(bibliotecaCanvas));
const fontes = path.join(process.env.WINDIR ?? 'C:/Windows', 'Fonts');
GlobalFonts.registerFromPath(path.join(fontes, 'segoeui.ttf'), 'Segoe UI');
GlobalFonts.registerFromPath(path.join(fontes, 'segoeuib.ttf'), 'Segoe UI');
GlobalFonts.registerFromPath(path.join(fontes, 'georgiab.ttf'), 'Georgia');

const LARGURA = 800;
const ALTURA = 450;
const FPS = 15;
const SEGUNDOS = 9;
const pastaVideos = fileURLToPath(new URL('../assets/videos/short-francesa/', import.meta.url));
const medidas = JSON.parse(await readFile(new URL('../exemplos/short.json', import.meta.url), 'utf8'));
const modelo = modelarShort({
  ...medidas, demo: true, nivel: 'intermediario',
  construcaoCos: 'cos_aplicado_reto', sequenciaMontagem: 'tubos_primeiro',
});
const etapas = roteiroShortBancada(modelo);
if (etapas.length !== Object.keys(cenasShort).length || etapas.some(({ id }) => !cenasShort[id])) {
  throw new Error('A sequência do shorts e o catálogo de cenas precisam ter os mesmos passos.');
}
const selecionadas = etapas.filter(({ id }) => !somente.length || somente.includes(id));
if (!selecionadas.length || (somente.length && selecionadas.length !== somente.length)) {
  throw new Error('O filtro contém um passo desconhecido ou repetido.');
}

function escrever(ctx, valor, x, y, maximo, entrelinhas) {
  let linha = '';
  for (const palavra of valor.split(' ')) {
    const proxima = linha ? linha + ' ' + palavra : palavra;
    if (linha && ctx.measureText(proxima).width > maximo) {
      ctx.fillText(linha, x, y);
      linha = palavra;
      y += entrelinhas;
    } else linha = proxima;
  }
  ctx.fillText(linha, x, y);
  return y + entrelinhas;
}

function quadro(ctx, etapa, t) {
  const [acao, cheque] = cenasShort[etapa.id];
  ctx.save();
  ctx.scale(LARGURA / 960, ALTURA / 540);
  ctx.fillStyle = paleta.papel; ctx.fillRect(0, 0, 960, 540);
  ctx.fillStyle = paleta.marca; ctx.font = '600 16px Segoe UI';
  const numero = String(etapas.indexOf(etapa) + 1).padStart(2, '0');
  ctx.fillText('COSTUREIRA LAB  /  SHORTS COM FRANCESA  /  ' + numero + ' DE ' + etapas.length, 36, 33);
  ctx.fillStyle = paleta.texto; ctx.font = 'bold 31px Georgia';
  escrever(ctx, etapa.titulo, 36, 78, 888, 36);
  ctx.fillStyle = paleta.bancada; ctx.beginPath(); ctx.roundRect(36, 134, 535, 329, 15); ctx.fill();
  ctx.save(); ctx.translate(47, 153);
  desenharShort(etapa.id, ctx, Path2D, t);
  ctx.restore();
  ctx.fillStyle = paleta.marca; ctx.font = '600 17px Segoe UI';
  ctx.fillText('FAÇA', 604, 160);
  ctx.fillStyle = paleta.texto; ctx.font = '22px Segoe UI';
  const posChecagem = Math.max(281, escrever(ctx, acao, 604, 192, 312, 30) + 19);
  ctx.fillStyle = paleta.marca; ctx.font = '600 17px Segoe UI';
  ctx.fillText('CONFIRA', 604, posChecagem);
  ctx.fillStyle = paleta.texto; ctx.font = '21px Segoe UI';
  escrever(ctx, cheque, 604, posChecagem + 31, 312, 28);
  ctx.fillStyle = '#dce7dc'; ctx.fillRect(36, 489, 888, 4);
  ctx.fillStyle = paleta.marca; ctx.fillRect(36, 489, 888 * t, 4);
  ctx.fillStyle = paleta.linha; ctx.font = '15px Segoe UI';
  ctx.fillText('Demonstração animada  ·  Use as medidas do seu guia', 36, 520);
  ctx.restore();
}

async function codificar(etapa) {
  const arquivo = path.join(pastaVideos, etapa.id + '.mp4');
  const ffmpeg = spawn(executavelFfmpeg, [
    '-y', '-hide_banner', '-loglevel', 'error', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', `${LARGURA}x${ALTURA}`, '-framerate', String(FPS), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-threads', '2', '-preset', 'fast', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', arquivo,
  ], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  const erros = [];
  ffmpeg.stderr.on('data', dados => erros.push(dados));
  const terminou = once(ffmpeg, 'close');
  const canvas = createCanvas(LARGURA, ALTURA);
  const ctx = canvas.getContext('2d');
  const n = FPS * SEGUNDOS;
  for (let i = 0; i < n; i++) {
    quadro(ctx, etapa, i / (n - 1));
    const frame = ctx.getImageData(0, 0, LARGURA, ALTURA).data;
    if (!ffmpeg.stdin.write(Buffer.from(frame.buffer, frame.byteOffset, frame.byteLength))) {
      await once(ffmpeg.stdin, 'drain');
    }
  }
  ffmpeg.stdin.end();
  const [codigo] = await terminou;
  if (codigo !== 0) throw new Error(`${etapa.id}: ${Buffer.concat(erros).toString()}`);
  console.log(etapa.id + '.mp4');
}

await mkdir(pastaVideos, { recursive: true });
for (const etapa of selecionadas) await codificar(etapa);
