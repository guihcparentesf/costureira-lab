import { execFile, spawn } from 'node:child_process';
import { access, copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { blenderLocal } from './aula-short.mjs';
import { construirCosturasCloShort } from './clo-short.mjs';
import { idVersao } from './laboratorio.mjs';
import { modelarShort } from './short.mjs';
import { construirProgramaSiteShort, escreverSitePeca } from './site-peca.mjs';

const execFileAsync = promisify(execFile);
const scriptSimulacao = fileURLToPath(new URL('../assets/avatar/simular_short.py', import.meta.url));
const pythonFallback = path.join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'python', 'python.exe');

async function lerJson(arquivo) {
  return JSON.parse((await readFile(arquivo, 'utf8')).replace(/^\uFEFF/, ''));
}

async function resolverPython() {
  if (process.env.COSTUREIRA_PYTHON && await access(process.env.COSTUREIRA_PYTHON).then(() => true, () => false)) {
    return process.env.COSTUREIRA_PYTHON;
  }
  try {
    await execFileAsync('python', ['--version'], { windowsHide: true });
    return 'python';
  } catch {}
  if (await access(pythonFallback).then(() => true, () => false)) return pythonFallback;
  return 'python';
}

export function exportarGarmentCodeShort(modelo, id) {
  const [frente, costas] = modelo.pecas;
  const alturaGancho = modelo.entradas.alturaGanchoSentadaCm;
  const painel = (nome, peca, tx, ty, tz, rx, ry, rz) => ({
    name: nome,
    translation: [tx, ty, tz],
    rotation: [rx, ry, rz],
    vertices_cm: peca.linha.map(([x, y]) => [Math.round(x) / 10, Math.round(y) / 10]),
    borders_cm: Object.fromEntries(
      Object.entries(peca.bordas).map(([b, pts]) => [b, pts.map(([x, y]) => [Math.round(x) / 10, Math.round(y) / 10])]),
    ),
  });

  return {
    schema: 'costureira-lab.garmentcode-compat.v1',
    garment_id: id,
    units: 'cm',
    body_reference_cm: {
      cinturaCm: modelo.entradas.cinturaCm,
      quadrilCm: modelo.entradas.quadrilCm,
      coxaCm: modelo.entradas.coxaCm,
      alturaGanchoSentadaCm: alturaGancho,
    },
    panels: {
      Frente_Esq: painel('Frente_Esq', frente, -14, 96 - modelo.medidas.cosUtilCm, -16, 0, 15, 0),
      Frente_Dir: painel('Frente_Dir', frente, 14, 96 - modelo.medidas.cosUtilCm, -16, 0, -15, 0),
      Costas_Esq: painel('Costas_Esq', costas, -14, 96 - modelo.medidas.cosUtilCm, 16, 0, 165, 0),
      Costas_Dir: painel('Costas_Dir', costas, 14, 96 - modelo.medidas.cosUtilCm, 16, 0, -165, 0),
      Cos: {
        name: 'Cos',
        translation: [0, 96, 0],
        rotation: [90, 0, 0],
        width_cm: modelo.medidas.aberturaAntesDoElasticoCm,
        height_cm: modelo.medidas.cosUtilCm,
      },
    },
    stitches: modelo.mapaCosturas,
  };
}

export async function auditarAmbienteSimulacao() {
  const py = await resolverPython();
  const blender = await blenderLocal();
  const cloExe = 'C:\\Program Files\\CLO Standalone\\CLO_Standalone_x64.exe';
  const cloExiste = await access(cloExe).then(() => true, () => false);

  let pythonProbe = { ok: false };
  try {
    const { stdout } = await execFileAsync(py, [
      '-c',
      'import json, sys, platform\nmods = {}\n' +
      'for m in ["pygarment", "torch", "warp", "numpy", "PIL", "pypdf"]:\n' +
      '  try:\n    __import__(m)\n    mods[m] = True\n' +
      '  except Exception:\n    mods[m] = False\n' +
      'print(json.dumps({"python": sys.version.split()[0], "platform": platform.platform(), "modules": mods}))',
    ], { windowsHide: true });
    pythonProbe = { ok: true, ...JSON.parse(stdout.trim()) };
  } catch (err) {
    pythonProbe = { ok: false, error: err.message };
  }

  let gpuInfo = 'Não consultado';
  let cpuInfo = 'Não consultado';
  try {
    const { stdout } = await execFileAsync('powershell', [
      '-NoProfile', '-Command',
      '@(Get-CimInstance Win32_Processor | Select-Object -ExpandProperty Name; "---"; Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name) -join "`n"',
    ], { windowsHide: true });
    const [cpu, gpu] = stdout.split('---').map(s => s.trim());
    cpuInfo = cpu || cpuInfo;
    gpuInfo = gpu || gpuInfo;
  } catch {}

  const garCodePronto = Boolean(pythonProbe.modules?.pygarment && pythonProbe.modules?.warp);
  return {
    cpu: cpuInfo,
    gpu: gpuInfo,
    cudaDisponivel: /nvidia/i.test(gpuInfo),
    blenderPath: blender,
    clo6Path: cloExiste ? cloExe : null,
    pythonProbe,
    garmentCodeInstalado: garCodePronto,
    motorAtivoSimulacao: 'Blender 5.2 Cloth Solver (CPU + molas de costura use_sewing_springs)',
    justificativaTecnica:
      'O simulador 3D do GarmentCode (pygarment + NVIDIA warp) exige bibliotecas não instaladas neste ambiente e aceleração CUDA (NVIDIA), enquanto esta máquina possui GPU AMD Radeon RX 570 Series. O Costureira Lab exporta a especificação declarativa 2D/3D compatível com GarmentCode (.garmentcode.json) e executa a simulação física automatizada localmente no Blender 5.2 LTS sem interação manual.',
  };
}

async function rodarBlenderSimulacao(pastaSaida, dadosJson) {
  const exe = await blenderLocal();
  await mkdir(pastaSaida, { recursive: true });
  const arquivoDados = path.join(pastaSaida, 'entrada-simulacao.json');
  await writeFile(arquivoDados, JSON.stringify(dadosJson, null, 2), 'utf8');

  const args = [
    '--background', '--factory-startup', '-noaudio', '--disable-autoexec', '--python-exit-code', '4',
    '--python', scriptSimulacao, '--', '--dados', arquivoDados, '--saida', pastaSaida,
  ];
  await new Promise((resolve, reject) => {
    let saida = '';
    const proc = spawn(exe, args, { cwd: pastaSaida, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const p of [proc.stdout, proc.stderr]) p.on('data', d => { saida = (saida + d.toString()).slice(-6000); });
    proc.on('error', reject);
    proc.on('close', code => (code === 0 ? resolve() : reject(new Error(`Blender simulação falhou (${code}): ${saida}`))));
  });
  return lerJson(path.join(pastaSaida, 'simulacao-resumo.json'));
}

async function gerarPranchaComparativa(pastaDestino, pastaA, pastaB, idA, idB, resumoA, resumoB, modeloA, modeloB) {
  const py = await resolverPython();
  const outImg = path.join(pastaDestino, 'comparacao-simulacao-AB.png');
  const script = [
    'from PIL import Image, ImageDraw',
    'import pathlib',
    `a_f = Image.open(r"${path.join(pastaA, 'frente.png')}")`,
    `b_f = Image.open(r"${path.join(pastaB, 'frente.png')}")`,
    `a_l = Image.open(r"${path.join(pastaA, 'lado.png')}")`,
    `b_l = Image.open(r"${path.join(pastaB, 'lado.png')}")`,
    'w, h = a_f.size',
    'canvas = Image.new("RGB", (w * 4 + 60, h + 150), (245, 247, 246))',
    'canvas.paste(a_f, (12, 90))',
    'canvas.paste(a_l, (w + 20, 90))',
    'canvas.paste(b_f, (2 * w + 36, 90))',
    'canvas.paste(b_l, (3 * w + 44, 90))',
    'draw = ImageDraw.Draw(canvas)',
    `draw.text((16, 16), "SIMULACAO VIRTUAL APROXIMADA - NAO SUBSTITUI A PROVA DE CAIMENTO NO TECIDO REAL", fill=(162, 52, 68))`,
    `draw.text((16, 40), "A: ${idA} (Lateral ${modeloA.medidas.lateralProntaCm} cm | Sim ${resumoA.comprimentoSimuladoLateralCm} cm)   vs   B: ${idB} (Lateral ${modeloB.medidas.lateralProntaCm} cm | Sim ${resumoB.comprimentoSimuladoLateralCm} cm)", fill=(24, 36, 42))`,
    `draw.text((16, 66), "A - Frente", fill=(32, 91, 89))`,
    `draw.text((w + 24, 66), "A - Lado", fill=(32, 91, 89))`,
    `draw.text((2 * w + 40, 66), "B - Frente (+2 cm)", fill=(162, 52, 68))`,
    `draw.text((3 * w + 48, 66), "B - Lado (+2 cm)", fill=(162, 52, 68))`,
    `draw.text((16, h + 106), "Mesmo manequim, mesma pose e mesmo tecido virtual (viscose plana aproximada). Cós preservado em ambas.", fill=(77, 95, 91))`,
    `canvas.save(r"${outImg}")`,
  ].join('\n');
  await execFileAsync(py, ['-c', script], { windowsHide: true });
  return outImg;
}

async function gerarPranchaIndividual(pastaVersao, id, resumo, modelo) {
  const py = await resolverPython();
  const outImg = path.join(pastaVersao, 'prancha-provador-3d.png');
  const pc = resumo.porCosturaMm ?? {};
  const sub = `Versão ${id} · Lateral molde ${modelo.medidas.lateralProntaCm} cm · Simulada ${resumo.comprimentoSimuladoLateralCm} cm · Costuras ${resumo.distanciaMediaCosturaMm} mm (Lat ${pc.lateral_esq ?? '-'} mm / Ent ${pc.entreperna_esq ?? '-'} mm / Cós ${pc.cos_cintura ?? '-'} mm)`;
  const script = [
    'from pathlib import Path',
    'from PIL import Image, ImageDraw, ImageFont',
    'def fnt(sz, bold=False):',
    '    for p in ([r"C:\\Windows\\Fonts\\segoeuib.ttf", r"C:\\Windows\\Fonts\\arialbd.ttf"] if bold else [r"C:\\Windows\\Fonts\\segoeui.ttf", r"C:\\Windows\\Fonts\\arial.ttf"]):',
    '        if Path(p).is_file():',
    '            try: return ImageFont.truetype(p, sz)',
    '            except OSError: pass',
    '    return ImageFont.load_default()',
    `im_f = Image.open(r"${path.join(pastaVersao, 'frente.png')}")`,
    `im_l = Image.open(r"${path.join(pastaVersao, 'lado.png')}")`,
    `im_c = Image.open(r"${path.join(pastaVersao, 'costas.png')}")`,
    'w, h = im_f.size',
    'cw, ch = w * 3 + 64, h + 190',
    'canvas = Image.new("RGB", (cw, ch), (245, 242, 235))',
    'draw = ImageDraw.Draw(canvas)',
    'draw.rectangle([0, 0, cw, 110], fill=(22, 76, 68))',
    'draw.text((24, 18), "PROVADOR 3D AUTOMÁTICO (BLENDER 5.2) - SIMULAÇÃO VIRTUAL APROXIMADA - NÃO SUBSTITUI A PROVA FÍSICA", font=fnt(24, True), fill=(255, 255, 255))',
    `draw.text((24, 58), ${JSON.stringify(sub)}, font=fnt(21, False), fill=(214, 235, 229))`,
    'f_lbl = fnt(26, True)',
    'for idx, (lbl, im) in enumerate([("Frente", im_f), ("Perfil (75°)", im_l), ("Costas", im_c)]):',
    '    x0 = 16 + idx * (w + 16)',
    '    draw.text((x0 + 6, 122), lbl, font=f_lbl, fill=(22, 76, 68))',
    '    draw.rectangle([x0 - 2, 162, x0 + w + 2, 162 + h + 4], outline=(212, 204, 188), width=2)',
    '    canvas.paste(im, (x0, 164))',
    `canvas.save(r"${outImg}", optimize=True)`,
  ].join('\n');
  await execFileAsync(py, ['-c', script], { windowsHide: true });
  return outImg;
}

async function publicarProvadorNoShort(raiz, id, pastaSim, resumo, modelo) {
  const pastaVersao = path.join(raiz, 'output', 'shorts', 'v-' + id.toLowerCase());
  const pastaProvador = path.join(pastaVersao, 'provador-3d');
  await mkdir(pastaProvador, { recursive: true });
  const arquivosCopiar = [
    'prancha-provador-3d.png',
    'frente.png',
    'lado.png',
    'costas.png',
    'provador-short.blend',
    'simulacao-resumo.json',
  ];
  await Promise.all(
    arquivosCopiar.map(nome => copyFile(path.join(pastaSim, nome), path.join(pastaProvador, nome))),
  );

  const temEmPe = await access(path.join(pastaVersao, 'briefing', '01-onde-medir-em-pe.png')).then(() => true, () => false);
  const temSentada = await access(path.join(pastaVersao, 'briefing', '02-onde-medir-gancho-sentada.png')).then(() => true, () => false);
  const briefingPngs = temEmPe && temSentada
    ? {
        emPe: '../briefing/01-onde-medir-em-pe.png',
        ganchoSentada: '../briefing/02-onde-medir-gancho-sentada.png',
      }
    : null;

  const provador3d = {
    pranchaPng: '../provador-3d/prancha-provador-3d.png',
    frentePng: '../provador-3d/frente.png',
    ladoPng: '../provador-3d/lado.png',
    costasPng: '../provador-3d/costas.png',
    blend: '../provador-3d/provador-short.blend',
    resumo,
  };

  const pacoteCloMinimo = {
    costurasClo: construirCosturasCloShort(modelo, id),
    avatarConferencia: null,
    mapaCosturasSvgTexto: '',
  };

  const programaSite = construirProgramaSiteShort({
    id,
    modelo,
    pacoteClo: pacoteCloMinimo,
    briefingPngs,
    provador3d,
  });
  await escreverSitePeca(path.join(pastaVersao, 'site'), programaSite);
  return {
    pastaProvador,
    pranchaPng: path.join(pastaProvador, 'prancha-provador-3d.png'),
  };
}

export async function simularShortAB(raiz, { idA, idB }) {
  const aId = idVersao.parse(idA);
  const bId = idVersao.parse(idB);
  const regA = await lerJson(path.join(raiz, 'output', 'shorts', 'v-' + aId.toLowerCase(), 'registro.json'));
  const regB = await lerJson(path.join(raiz, 'output', 'shorts', 'v-' + bId.toLowerCase(), 'registro.json'));
  const modeloA = modelarShort(regA.entradas);
  const modeloB = modelarShort(regB.entradas);

  const destino = path.join(raiz, 'output', 'simulacao-virtual', `${aId.toLowerCase()}-vs-${bId.toLowerCase()}`);
  const pastaA = path.join(destino, aId.toLowerCase());
  const pastaB = path.join(destino, bId.toLowerCase());
  await mkdir(destino, { recursive: true });

  const ambiente = await auditarAmbienteSimulacao();
  const gcA = exportarGarmentCodeShort(modeloA, aId);
  const gcB = exportarGarmentCodeShort(modeloB, bId);

  await Promise.all([
    writeFile(path.join(destino, 'relatorio-ambiente-garmentcode.json'), JSON.stringify(ambiente, null, 2) + '\n', 'utf8'),
    writeFile(path.join(destino, `short-${aId.toLowerCase()}.garmentcode.json`), JSON.stringify(gcA, null, 2) + '\n', 'utf8'),
    writeFile(path.join(destino, `short-${bId.toLowerCase()}.garmentcode.json`), JSON.stringify(gcB, null, 2) + '\n', 'utf8'),
  ]);

  const [resumoA, resumoB] = await Promise.all([
    rodarBlenderSimulacao(pastaA, { id: aId, medidas: modeloA.medidas, entradas: modeloA.entradas, pecas: modeloA.pecas, mapaCosturas: modeloA.mapaCosturas }),
    rodarBlenderSimulacao(pastaB, { id: bId, medidas: modeloB.medidas, entradas: modeloB.entradas, pecas: modeloB.pecas, mapaCosturas: modeloB.mapaCosturas }),
  ]);

  const [comparacaoPng, pranchaSimA, pranchaSimB] = await Promise.all([
    gerarPranchaComparativa(destino, pastaA, pastaB, aId, bId, resumoA, resumoB, modeloA, modeloB),
    gerarPranchaIndividual(pastaA, aId, resumoA, modeloA),
    gerarPranchaIndividual(pastaB, bId, resumoB, modeloB),
  ]);

  const [provA, provB] = await Promise.all([
    publicarProvadorNoShort(raiz, aId, pastaA, resumoA, modeloA),
    publicarProvadorNoShort(raiz, bId, pastaB, resumoB, modeloB),
  ]);

  const relatorioMd = [
    '# Relatório de Simulação Virtual e GarmentCode',
    '',
    '> **SIMULAÇÃO VIRTUAL APROXIMADA — NÃO SUBSTITUI A PROVA DE CAIMENTO NO TECIDO REAL**',
    '',
    '## 1. Diagnóstico do Ambiente e GarmentCode',
    `- **CPU**: ${ambiente.cpu}`,
    `- **GPU**: ${ambiente.gpu} (CUDA NVIDIA: ${ambiente.cudaDisponivel ? 'Sim' : 'Não'})`,
    `- **Python**: ${ambiente.pythonProbe.python || 'indisponível'}`,
    `- **Blender**: ${ambiente.blenderPath}`,
    `- **CLO Standalone 6**: ${ambiente.clo6Path || 'Não encontrado'}`,
    `- **GarmentCode (` + '`pygarment` / `warp`' + `)**: ${ambiente.garmentCodeInstalado ? 'Instalado' : 'Não instalado; e o simulador Warp depende de GPU NVIDIA CUDA'}`,
    `- **Motor usado**: ${ambiente.motorAtivoSimulacao}`,
    '',
    '## 2. Comparação Controlada A/B (mesmo manequim, pose e tecido virtual)',
    `| Versão | Lateral no molde | Comprimento simulado | Cós útil | Dist. média costura | Tempo |`,
    `|---|---:|---:|---:|---:|---:|`,
    `| ${aId} | ${modeloA.medidas.lateralProntaCm} cm | ${resumoA.comprimentoSimuladoLateralCm} cm | ${modeloA.medidas.cosUtilCm} cm | ${resumoA.distanciaMediaCosturaMm} mm | ${resumoA.tempoSimulacaoSegundos} s |`,
    `| ${bId} | ${modeloB.medidas.lateralProntaCm} cm | ${resumoB.comprimentoSimuladoLateralCm} cm | ${modeloB.medidas.cosUtilCm} cm | ${resumoB.distanciaMediaCosturaMm} mm | ${resumoB.tempoSimulacaoSegundos} s |`,
    '',
    '## 3. Arquivos gerados',
    `- Comparação visual: \`comparacao-simulacao-AB.png\``,
    `- Especificação 2D/3D GarmentCode: \`short-${aId.toLowerCase()}.garmentcode.json\` e \`short-${bId.toLowerCase()}.garmentcode.json\``,
    `- Cenas Blender e OBJs: subpastas \`${aId.toLowerCase()}/\` e \`${bId.toLowerCase()}/\``,
    '',
  ].join('\n');

  await writeFile(path.join(destino, 'relatorio-garmentcode-e-simulacao.md'), relatorioMd, 'utf8');

  return {
    pasta: destino,
    comparacaoPng,
    relatorioMd: path.join(destino, 'relatorio-garmentcode-e-simulacao.md'),
    relatorioAmbienteJson: path.join(destino, 'relatorio-ambiente-garmentcode.json'),
    garmentCodeA: path.join(destino, `short-${aId.toLowerCase()}.garmentcode.json`),
    garmentCodeB: path.join(destino, `short-${bId.toLowerCase()}.garmentcode.json`),
    versaoA: { id: aId, ...resumoA, pranchaPng: provA.pranchaPng, pranchaSimPng: pranchaSimA, frentePng: path.join(pastaA, 'frente.png'), ladoPng: path.join(pastaA, 'lado.png'), costasPng: path.join(pastaA, 'costas.png') },
    versaoB: { id: bId, ...resumoB, pranchaPng: provB.pranchaPng, pranchaSimPng: pranchaSimB, frentePng: path.join(pastaB, 'frente.png'), ladoPng: path.join(pastaB, 'lado.png'), costasPng: path.join(pastaB, 'costas.png') },
  };
}
