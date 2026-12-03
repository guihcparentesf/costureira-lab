import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const plugin = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(plugin, 'dist');
const raiz = path.dirname(path.normalize(plugin).replace(/[\\/]$/, ''));
const ler = async f => JSON.parse(await readFile(path.join(plugin, f), 'utf8'));
const gravar = (alvo, f, valor) => writeFile(path.join(alvo, f), JSON.stringify(valor, null, 2) + '\n');

const manifest = await ler('plugin.json');
const mcp = await ler('mcp.json');

const gerarMcpConfig = destinoBase => ({
  mcpServers: {
    'costureira-lab-local': {
      command: 'powershell.exe',
      args: [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        path.join(destinoBase, 'scripts', 'Start-CostureiraLocal.ps1'),
      ],
    },
  },
});

// Remove arquivos gerados antigos antes de reconstruir dist/
await rm(dist, { recursive: true, force: true });
await mkdir(path.join(dist, 'scripts'), { recursive: true });
await mkdir(path.join(dist, '.codex-plugin'), { recursive: true });

await build({
  absWorkingDir: plugin,
  entryPoints: ['src/mcp.mjs'],
  outfile: 'dist/server/index.mjs',
  bundle: true,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
  legalComments: 'linked',
});

const codexManifest = {
  name: manifest.name,
  version: manifest.version,
  description: manifest.description,
  interface: manifest.extensions['com.openai'].interface,
  skills: './skills',
  mcpServers: './.mcp.json',
  requires_local_executor: true,
};

await Promise.all([
  ...['skills', 'exemplos', 'assets', 'rules', 'plugin.json'].map(f =>
    cp(path.join(plugin, f), path.join(dist, f), { recursive: true })),
  cp(path.join(plugin, 'scripts', 'Start-CostureiraLocal.ps1'), path.join(dist, 'scripts', 'Start-CostureiraLocal.ps1')),
  gravar(dist, 'mcp.json', mcp),
  gravar(dist, 'mcp_config.json', gerarMcpConfig(dist)),
  gravar(dist, 'local.json', { raiz }),
  gravar(dist, '.mcp.json', { mcpServers: mcp.mcpServers }),
  gravar(dist, '.codex-plugin/plugin.json', codexManifest),
  // Artefatos portáteis sem caminhos absolutos para instalação direta do Codex via GitHub / pasta local
  mkdir(path.join(plugin, 'server'), { recursive: true }).then(() =>
    cp(path.join(dist, 'server'), path.join(plugin, 'server'), { recursive: true })),
  mkdir(path.join(plugin, '.codex-plugin'), { recursive: true }).then(() =>
    gravar(plugin, '.codex-plugin/plugin.json', codexManifest)),
  gravar(plugin, '.mcp.json', { mcpServers: mcp.mcpServers }),
]);

// Sincroniza de forma limpa para .agents/plugins/costureira-lab e para o plugin global do usuário
const destinosSync = process.argv.includes('--no-sync') ? [] : [
  path.join(raiz, '.agents', 'plugins', 'costureira-lab'),
  path.join(os.homedir(), '.gemini', 'config', 'plugins', 'costureira-lab'),
];

const itensDist = new Set(await readdir(dist));
for (const destino of destinosSync) {
  await mkdir(destino, { recursive: true });
  for (const item of await readdir(destino)) {
    if (!itensDist.has(item)) {
      try {
        await rm(path.join(destino, item), { recursive: true, force: true });
      } catch (err) {
        if (err?.code !== 'EBUSY' && err?.code !== 'EPERM') throw err;
      }
    }
  }
  await cp(dist, destino, { recursive: true, force: true });
  await gravar(destino, 'mcp_config.json', gerarMcpConfig(destino));
}

console.log('Pacote local preparado em ' + dist + (destinosSync.length ? ' e sincronizado para ' + destinosSync.join(', ') : ' (sem modificar instalações).'));
