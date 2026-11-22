# Costureira Lab v1.0.0

Plugin local no Windows para modelagem paramétrica sob medida com rigor matemático e didática graduada em **3 níveis** para **shorts com cós elástico**, **blusinha de tecido plano** e **vestido midi de gola alta**. O motor roda 100% offline no Windows (Node.js + MCP local + FreeSewing Core + PDFKit), sem envio de dados ou imagens pessoais para serviços externos.

---

## Sistema de 3 Níveis de Acabamento e Didática

Sempre que iniciar uma peça, escolha o nível desejado (o **Nível 1 · Iniciante** é o padrão quando nenhum nível é informado):

1. **`iniciante` (Nível 1 · Padrão)**:
   - Margens uniformes de `1,0 cm` (e `2,0 cm` na barra do short; `1,2 cm` nas laterais do vestido; `2,2 cm` no túnel do punho da blusinha).
   - Acabamento simples e direto: costura reta + zigue-zague ou chuleado, fácil de alinhavar, provar e desmanchar.
2. **`intermediario` (Nível 2 · Intermediário)**:
   - **Costura Francesa (`1,5 cm`)** nas retas estruturais (laterais e entrepernas do short; ombros, laterais e sob braço da blusinha e do vestido), consumindo `0,5 cm` pelo direito + `1,0 cm` pelo avesso.
   - Curvas fechadas (`gancho`, `cavas`, `decote`) mantidas em `1,0 cm` para facilidade de manobra.
3. **`avancado` (Nível 3 · Avançado / Alta Costura Doméstica)**:
   - Costura Francesa (`1,5 cm`) nas retas estruturais, além de margem de `1,5 cm` também nas curvas principais (`gancho` do short preparado para **Viés Hong Kong a 45°**, e `cavas` / cabeça da manga da blusinha) e **Cós Embutido na vala** (`+3 mm` internos automáticos no cós do short).

---

## Entregas por Peça (`output/`)

Ao gerar **shorts**, **blusinha** ou **vestido**, a versão criada entrega em `output/<peca>/v-<id>/`:

- **Molde A4 1:1 e Guia Ilustrado (PDF)**:
  - Folha 1 com quadrado de calibração **`5,0 × 5,0 cm`** a 100% (escala real).
  - Peças espelhadas, piques de alinhamento, sentido do fio e mapa de colagem com `10 mm` de sobreposição.
- **Pranchas Vetoriais (SVG)** — destaque no short para `06-plano-de-corte-short.svg` com ourelas, sentido do fio, encaixe econômico das peças, tira do cós e zona de corte em viés a 45° (quando Nível 3).
- **Site HTML Interativo Offline (`site/index.html`)**:
  - **Barra de Perfil Têxtil** (`viscose`, `linho`, `tricoline`, `crepe`, `cambraia` e plano genérico) com recomendações de agulha, ponto, pré-encolhimento e ferro.
  - **Checklist por passo persistido em `localStorage`** com barra de progresso na peça.
  - **Glossário rápido de costura** acessível a qualquer momento.
  - **Calculadora interativa de corte do elástico** no passo de inserção do elástico do short.
  - **Aba CLO 3D** integrada com o mapa de costuras colorido e passo a passo de simulação.
- **Pacote completo para CLO Standalone 6.0 (`clo/`)**:
  - `avatar-corpo-mm.obj` — manequim paramétrico fechado em milímetros (Y-up, `+Z` frente, normais de vértice `vn` suavizadas) ajustado pelas medidas da peça e por `privado/corpo-avatar.json` quando presente.
  - **`molde-<peca>-clo-simulacao.dxf`** — **recomendado para simulação no CLO 6**: linhas líquidas de costura (`Layer 1`, sem margens fantasma nem revéis/barras extras; inclui `TIRA_COS` líquida no short e `COSTAS_INTEIRA` / `CORPO_INTEIRICO` desdobrados na blusinha e no vestido).
  - `molde-<peca>-aama.dxf` — molde AAMA completo 1:1 com margens do nível escolhido para conferência.
  - `mapa-costuras-clo.svg`, `costuras-clo.json`, `simular_no_clo6.py` e `TUTORIAL-CLO6.md`.

> **Aviso de prova física:** Nenhuma simulação virtual (CLO Standalone 6.0 ou Blender 5.2) substitui a prova alinhavada/costurada no corpo e no tecido real.

---

## Instalação e Uso Rápido via Terminal

```powershell
pnpm.cmd --dir costureira-lab install --frozen-lockfile
pnpm.cmd --dir costureira-lab test
pnpm.cmd --dir costureira-lab build
```

### Comandos do CLI (`costureira-lab/src/cli.mjs`)

```powershell
# Short (lê privado/short.json quando omitido o arquivo; aceita --nivel e --tecido)
node costureira-lab/src/cli.mjs short prova-v1 --nivel iniciante --tecido "Viscose plana"

# Revisão localizada preservando cós ou trocando de nível
node costureira-lab/src/cli.mjs revisar-short prova-v1 prova-v2 2 --nivel intermediario --pedido "Mais 2 cm na barra"

# Blusinha de tecido plano (por nível)
node costureira-lab/src/cli.mjs blusinha blusa-v1 costureira-lab/exemplos/blusinha.json --nivel iniciante

# Vestido (piloto demonstrativo e prova pessoal via privado/*.json)
pnpm.cmd --dir costureira-lab piloto
node costureira-lab/src/cli.mjs pessoal vestido-01
```

### Conferência dos Vetores do PDF A4

```powershell
$pythonCodex = Join-Path $env:USERPROFILE '.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe'
& $pythonCodex costureira-lab/scripts/auditar-short.py output/shorts/v-prova-v1
```
