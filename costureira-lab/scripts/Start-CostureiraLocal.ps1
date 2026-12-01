$ErrorActionPreference = 'Stop'

$PluginRoot = Split-Path -Parent $PSScriptRoot
$ServerJs = Join-Path $PluginRoot 'server\index.mjs'
$LocalJson = Join-Path $PluginRoot 'local.json'

function Resolver-Node {
  if ($env:COSTUREIRA_NODE -and (Test-Path $env:COSTUREIRA_NODE)) {
    return $env:COSTUREIRA_NODE
  }
  $cmd = Get-Command node -ErrorAction SilentlyContinue
  if ($cmd -and $cmd.Source -and (Test-Path $cmd.Source)) {
    return $cmd.Source
  }
  $candidatos = @(
    (Join-Path $env:ProgramFiles 'nodejs\node.exe'),
    (Join-Path $env:LOCALAPPDATA 'Programs\nodejs\node.exe'),
    (Join-Path $env:USERPROFILE '.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe')
  )
  foreach ($c in $candidatos) {
    if ($c -and (Test-Path $c)) { return $c }
  }
  throw 'Node.js >= 22 nao encontrado. Instale o Node.js ou defina COSTUREIRA_NODE.'
}

function Resolver-RaizDados {
  if ($env:COSTUREIRA_RAIZ -and $env:COSTUREIRA_RAIZ.Trim().Length -gt 0) {
    $alvo = $env:COSTUREIRA_RAIZ.Trim()
    if (-not (Test-Path $alvo)) {
      New-Item -ItemType Directory -Force -Path $alvo | Out-Null
    }
    return $alvo
  }
  if (Test-Path $LocalJson) {
    return $LocalJson
  }
  $RepoPai = Split-Path -Parent $PluginRoot
  if ($RepoPai -and (Test-Path (Join-Path $RepoPai 'costureira-lab\package.json'))) {
    return $RepoPai
  }
  $PadraoPortatil = Join-Path $env:USERPROFILE 'Documents\Costureira Lab v2'
  if (-not (Test-Path $PadraoPortatil)) {
    New-Item -ItemType Directory -Force -Path $PadraoPortatil | Out-Null
  }
  return $PadraoPortatil
}

$NodeExe = Resolver-Node
$RaizArg = Resolver-RaizDados
& $NodeExe $ServerJs $RaizArg
exit $LASTEXITCODE
