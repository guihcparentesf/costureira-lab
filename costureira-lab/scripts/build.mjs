import { execFileSync } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const plugin = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(plugin, 'dist');
const raiz = path.dirname(path.normalize(plugin).replace(/[\\/]$/, ''));
const ler = async f => JSON.parse(await readFile(path.join(plugin, f), 'utf8'));
const gravar = (alvo, f, valor) => writeFile(path.join(alvo, f), JSON.stringify(valor, null, 2) + '\n', 'utf8');

const manifest = await ler('plugin.json');
const mcp = await ler('mcp.json');

const antigravityManifest = {
  name: manifest.name,
  displayName: 'Costureira Lab 2',
  version: manifest.version,
  description: manifest.description,
  suggestedPrompts: [
    manifest.extensions['com.openai'].interface.defaultPrompt,
    'Modele um kimono aberto sob medida em viscose no guia contínuo de bancada com costura francesa padrão e detalhamento na Singer HD6805C.',
    'Gere uma prévia de bancada auditável do kimono a partir de uma versão existente ou audite o molde gerado antes de cortar.',
  ],
  author: 'Projeto Costureira Lab',
};

const mcpConfigPortatil = {
  mcpServers: {
    'costureira-lab-local': {
      command: 'powershell.exe',
      args: [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        '${PLUGIN_ROOT}/scripts/Start-CostureiraLocal.ps1',
      ],
      cwd: '${PLUGIN_ROOT}',
    },
  },
};

const readmeDist = `# Costureira Lab 2 · Antigravity · ${manifest.version}

Pacote local para Windows com servidor MCP, briefing de ateliê, skills de modelagem e regras de bancada. Requer Node.js 22 ou mais recente.

## Instalar

Extraia o ZIP. Na pasta que contém o diretório extraído, execute:

\`\`\`powershell
agy plugin install .\\costureira-lab
\`\`\`

No App ou IDE, a alternativa manual é colocar a pasta inteira \`costureira-lab\` no diretório \`.agents/plugins/\` do workspace. Para uso global, o diretório é \`%USERPROFILE%\\.gemini\\config\\plugins\\\`. Mantenha \`plugin.json\` diretamente dentro da pasta \`costureira-lab\`. Se já houver uma cópia manual mais antiga no mesmo local, limpe os arquivos antigos antes de copiar esta versão para evitar misturar artefatos legados.

Abra **Customizations → Installed** para conferir **Costureira Lab 2**. No chat, use \`/briefing-de-atelie\` para roupas novas. As skills de modelagem são \`/modelar-kimono\`, \`/modelar-short\`, \`/modelar-blusinha\` e \`/modelar-vestido\`. O servidor informa sua versão e pasta de dados com \`estado_local\`.

## Dados locais e MCP

O arquivo \`local.json\` aponta para \`${raiz}\` neste computador. Se a pasta estiver em outro disco ou computador, ajuste \`raiz\` no \`local.json\` da cópia extraída antes de instalar, ou defina a variável de ambiente \`COSTUREIRA_RAIZ\`.

No MCP, \`gerar_kimono\`, \`gerar_previa_kimono\`, \`gerar_short\`, \`gerar_blusinha\` e \`gerar_prova\` entregam o guia contínuo de bancada com costura francesa padrão nas uniões compatíveis, prancha reduzida a partir dos contornos reais e detalhamento passo a passo na Singer HD6805C.

## CLI no Windows

Se o \`node\` não estiver no \`PATH\` do Windows, execute \`server\\cli.mjs\` informando o caminho completo do \`node.exe\` (por exemplo \`%ProgramFiles%\\nodejs\\node.exe\` ou o runtime usado pelo \`Start-CostureiraLocal.ps1\`):

\`\`\`powershell
node .\\costureira-lab\\server\\cli.mjs previa-kimono k1 k1-antigravity --raiz "${raiz}"
\`\`\`

A [Norma Geral](docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md) e as [regras operacionais](rules/AGENTS.md) definem o padrão para todas as peças.
`;

// Remove arquivos gerados antigos antes de reconstruir dist/
await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'scripts'), { recursive: true });
await mkdir(path.join(dist, 'docs'), { recursive: true });
await mkdir(path.join(dist, 'rules'), { recursive: true });

await Promise.all([
  build({
    absWorkingDir: plugin,
    entryPoints: ['src/mcp.mjs'],
    outfile: 'dist/server/index.mjs',
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    legalComments: 'linked',
  }),
  build({
    absWorkingDir: plugin,
    entryPoints: ['src/cli.mjs'],
    outfile: 'dist/server/cli.mjs',
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node22',
    banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
    legalComments: 'linked',
  }),
]);

const codexManifest = {
  name: manifest.name,
  version: manifest.version,
  description: manifest.description,
  interface: manifest.extensions['com.openai'].interface,
  skills: './skills',
  mcpServers: './.mcp.json',
  requires_local_executor: true,
};

const rulesTexto = (await readFile(path.join(plugin, 'rules', 'AGENTS.md'), 'utf8'))
  .replaceAll('../../docs/', '../docs/');

await Promise.all([
  ...['skills', 'exemplos', 'assets'].map(f =>
    cp(path.join(plugin, f), path.join(dist, f), { recursive: true })),
  ...['Start-CostureiraLocal.ps1', 'auditar-pdf.py', 'auditar-short.py'].map(s =>
    copyFile(path.join(plugin, 'scripts', s), path.join(dist, 'scripts', s))),
  ...['NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md', 'PROPOSTA-REFUNDACAO-V2.md'].map(d =>
    copyFile(path.join(raiz, 'docs', d), path.join(dist, 'docs', d))),
  writeFile(path.join(dist, 'rules', 'AGENTS.md'), rulesTexto, 'utf8'),
  writeFile(path.join(dist, 'README.md'), readmeDist, 'utf8'),
  gravar(dist, 'plugin.json', antigravityManifest),
  gravar(dist, 'mcp_config.json', mcpConfigPortatil),
  gravar(dist, 'local.json', { raiz }),
  // Mantém artefatos portáteis do repo para Codex / testes locais sem contaminar dist/
  mkdir(path.join(plugin, 'server'), { recursive: true }).then(() => Promise.all([
    copyFile(path.join(dist, 'server', 'index.mjs'), path.join(plugin, 'server', 'index.mjs')),
    copyFile(path.join(dist, 'server', 'index.mjs.LEGAL.txt'), path.join(plugin, 'server', 'index.mjs.LEGAL.txt')),
  ])),
  mkdir(path.join(plugin, '.codex-plugin'), { recursive: true }).then(() =>
    gravar(plugin, '.codex-plugin/plugin.json', codexManifest)),
  gravar(plugin, '.mcp.json', { mcpServers: mcp.mcpServers }),
]);

// Sincroniza de forma limpa para .agents/plugins/costureira-lab e para o plugin global do usuário
const destinosSync = [
  path.join(raiz, '.agents', 'plugins', 'costureira-lab'),
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'costureira-lab'),
];

for (const destino of destinosSync) {
  await mkdir(destino, { recursive: true });
  for (const item of await readdir(destino)) {
    try {
      await rm(path.join(destino, item), { recursive: true, force: true });
    } catch (err) {
      if (err?.code !== 'EBUSY' && err?.code !== 'EPERM') throw err;
    }
  }
  await cp(dist, destino, { recursive: true, force: true });
}

// Exporta ZIP Antigravity limpo com pasta raiz costureira-lab/
const pastaExportacoes = path.join(raiz, 'output', 'exportacoes');
await mkdir(pastaExportacoes, { recursive: true });
const zipPath = path.join(pastaExportacoes, `${manifest.name}-${manifest.version}-antigravity.zip`);
const stageZip = await mkdtemp(path.join(os.tmpdir(), 'costureira-zip-'));
try {
  await cp(dist, path.join(stageZip, 'costureira-lab'), { recursive: true, force: true });
  await rm(zipPath, { force: true });
  execFileSync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-Command',
    `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::CreateFromDirectory('${stageZip.replace(/'/g, "''")}', '${zipPath.replace(/'/g, "''")}', [System.IO.Compression.CompressionLevel]::Optimal, $false)`,
  ], { stdio: 'inherit' });
} finally {
  await rm(stageZip, { recursive: true, force: true });
}

console.log('Pacote Antigravity preparado em ' + dist + ', ZIP em ' + zipPath + ' e sincronizado para ' + destinosSync.join(', '));
