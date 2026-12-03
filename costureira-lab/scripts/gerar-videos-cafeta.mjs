import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const [biblioteca, ffmpeg] = process.argv.slice(2);
if (!biblioteca || !ffmpeg) throw new Error('Informe o @napi-rs/canvas e o FFmpeg.');
const { createCanvas, GlobalFonts } = createRequire(import.meta.url)(path.resolve(biblioteca));
const fonts = path.join(process.env.WINDIR ?? 'C:/Windows', 'Fonts');
GlobalFonts.registerFromPath(path.join(fonts, 'segoeui.ttf'), 'Segoe UI');
GlobalFonts.registerFromPath(path.join(fonts, 'segoeuib.ttf'), 'Segoe UI');
const destino = fileURLToPath(new URL('../assets/videos/cafeta-faixa/', import.meta.url));
await mkdir(destino, { recursive: true });

const largura = 800;
const altura = 450;
const fps = 15;
function caminho(ctx, pontos, cor, grossura, tracejado = []) {
  ctx.beginPath();
  pontos.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.strokeStyle = cor; ctx.lineWidth = grossura;
  ctx.setLineDash(tracejado); ctx.stroke(); ctx.setLineDash([]);
}

function desenhar(ctx, corte, t) {
  ctx.fillStyle = '#f8f6ed'; ctx.fillRect(0, 0, largura, altura);
  ctx.fillStyle = '#233e34'; ctx.font = 'bold 29px Segoe UI';
  ctx.fillText(corte ? 'Dê o pique no centro do V' : 'Costure até a ponta do V e gire', 32, 57);
  ctx.fillStyle = '#acc8ba'; ctx.fillRect(37, 85, 435, 301);
  ctx.beginPath();
  ctx.moveTo(112, 112); ctx.lineTo(251, 279); ctx.lineTo(392, 112);
  ctx.lineTo(444, 160); ctx.lineTo(251, 362); ctx.lineTo(58, 160); ctx.closePath();
  ctx.fillStyle = '#e6c8a0'; ctx.fill();
  const ponto = [251, 309];
  caminho(ctx, [[88, 135], ponto, [414, 135]], '#925038', 3, [7, 6]);
  const p = Math.min(1, t * 1.24);
  if (corte) {
    const y = 280 + p * 20;
    caminho(ctx, [[251, 279], [251, y]], '#263e37', 4);
    caminho(ctx, [[226, y - 23], [251, y], [275, y - 23]], '#4c6158', 3);
    for (const x of [220, 282]) {
      ctx.beginPath(); ctx.arc(x, y - 27, 7, 0, Math.PI * 2);
      ctx.strokeStyle = '#4c6158'; ctx.lineWidth = 3; ctx.stroke();
    }
    caminho(ctx, [[302, 299], [258, 299]], '#284a3e', 1.5);
    ctx.fillStyle = '#284a3e'; ctx.font = '17px Segoe UI'; ctx.fillText('Pare aqui', 308, 303);
  } else {
    const u = p < .46 ? p / .46 : Math.max(0, (p - .62) / .38);
    const x = (p < .46 ? 88 : 251) + 163 * u;
    const y = p < .46 ? 135 + 174 * u : 309 - 174 * u;
    if (p < .46) caminho(ctx, [[88, 135], [x, y]], '#263e37', 3);
    else caminho(ctx, [[88, 135], ponto, [x, y]], '#263e37', 3);
    ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fillStyle = '#263e37'; ctx.fill();
  }
  ctx.fillStyle = '#233e34'; ctx.font = 'bold 18px Segoe UI';
  ctx.fillText('AVESSO DA FAIXA', 74, 190);
  ctx.fillText('AVESSO DO VESTIDO', 74, 361);
  ctx.font = 'bold 19px Segoe UI'; ctx.fillText('FAÇA', 500, 132);
  ctx.font = '19px Segoe UI';
  const linhas = corte
    ? ['Comece na borda crua.', 'Corte em direção ao ponto do V.', 'Pare a 1–2 mm dos pontos.']
    : ['Desça a 1 cm da borda.', 'Pare com a agulha no tecido.', 'Gire e suba pelo outro lado.'];
  linhas.forEach((linha, i) => ctx.fillText(linha, 500, 166 + 32 * i));
  ctx.font = 'bold 19px Segoe UI'; ctx.fillText('CONFIRA', 500, 292);
  ctx.font = '19px Segoe UI'; ctx.fillText(corte ? 'Os pontos ficaram inteiros.' : 'As duas linhas se encontram no V.', 500, 324);
  ctx.font = '14px Segoe UI'; ctx.fillText('Costureira Lab · demonstração animada · cafetã', 36, 421);
}

for (const [nome, corte] of [['revel-costurar', false], ['revel-picar', true]]) {
  const processo = spawn(ffmpeg, [
    '-y', '-v', 'error', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', '800x450',
    '-framerate', String(fps), '-i', 'pipe:0', '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', path.join(destino, nome + '.mp4'),
  ], { stdio: ['pipe', 'ignore', 'inherit'], windowsHide: true });
  const terminou = once(processo, 'close');
  const ctx = createCanvas(largura, altura).getContext('2d');
  for (let i = 0; i < fps * 8; i++) {
    desenhar(ctx, corte, i / (fps * 8 - 1));
    if (!processo.stdin.write(Buffer.from(ctx.getImageData(0, 0, largura, altura).data))) await once(processo.stdin, 'drain');
  }
  processo.stdin.end();
  const [codigo] = await terminou;
  if (codigo !== 0) throw new Error('Não foi possível gravar ' + nome);
}
