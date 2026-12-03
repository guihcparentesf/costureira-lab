# Costureira Lab v2.0.0-alpha.6

Sistema local no Windows para **engenharia de moldes paramétricos sob medida** com portões *fail-closed* (`G0–G7`), auditoria geométrica independente, benchmark contra blocos reais (**Winifred Aldrich 4ª/6ª ed.**, **Helen Joseph-Armstrong**, **Palmer & Alto**, **Reader's Digest**, **Claire Shaeffer** e **FreeSewing `Titan`/`Paco`/`Bella`/`Breanna` v4.10.2 MIT**) e guias para a máquina **Singer Heavy Duty HD6805 / HD6805C**.

O pacote `alpha.6` unifica todas as **4 categorias** (**kimono**, **short**, **blusinha** e **vestido**) nos geradores MCP principais com as telas **Croqui / Molde** e **Como costurar**, **montagem direta com alinhavo localizado quando necessário**, **prancha derivada dos contornos reais** e **visuais da chapa e das camadas**, mantendo as reservas de ajuste e os portões *fail-closed* `G0–G7`.

> **Documentos normativos da v2:** [`docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md`](docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md) e [`docs/PROPOSTA-REFUNDACAO-V2.md`](docs/PROPOSTA-REFUNDACAO-V2.md).

---

## Peças integradas em maturidade `M3` (`G0–G5` aprovados)

1. **Short de Tecido Plano** (`src/short.mjs` / `gerar_short`) — bloco pélvico real (Aldrich + FreeSewing Titan/Paco), cós aplicado reto com `+7 cm` reserva ou cós integrado, sequência tradicional ou Borboleta na mesa plana (`ganchos_primeiro`).
2. **Kimono-Cardigã Drop-Shoulder** (`src/kimono.mjs` / `gerar_kimono`) — aberto ou transpassado, manga plana calibrada para cava drop (`0 mm` de embebimento), degrau de `90°` na axila, faixa frontal contínua com `+8 cm` de reserva nas pontas e **Briefing Visual c/ Imagens** (`briefing-visual.md`).
3. **Blusinha de Viscose** (`src/blusinha.mjs` / `gerar_blusinha`) — decote redondo, abotoamento frontal, barra arredondada, mangas com elástico e benchmark FreeSewing Bella/Breanna.
4. **Vestido Midi de Gola Alta** (`src/modelo.mjs` / `gerar_prova`) — mangas inteiriças, gola com reserva `+4 cm`, fenda frontal e paginação completa A4 `1:1`.

No gerador atual, as quatro categorias incluem na primeira página do molde A4 o croqui, o quadrado de calibração `5 × 5 cm`, a legenda das três linhas do molde e os diagramas de reservas e alinhavo.

---

## Instalação no Antigravity e no Codex (Local ou via GitHub)

### No Antigravity (local no workspace)
- O comando `node scripts/build.mjs` compila o bundle MCP em `costureira-lab/server/index.mjs` e sincroniza o pacote pronto em:
  - `.agents/plugins/costureira-lab` (workspace local)
  - `%USERPROFILE%\.gemini\config\plugins\costureira-lab` (plugin global do usuário)

### No Codex (via pasta local ou backup no GitHub)
O repositório traz `.agents/plugins/marketplace.json`, `.codex-plugin/plugin.json`, `.mcp.json` e `costureira-lab/server/index.mjs` já compilados e portáteis (sem caminhos pessoais fixos):

1. **Pela pasta local:** clone/aponte a branch `feature/costureira-lab-v2` deste repositório como marketplace local no Codex (`costureira-lab-v2` em `.agents/plugins/marketplace.json`).
2. **Pelo backup no GitHub:** `https://github.com/guihcparentesf/costureira-lab.git` na branch `feature/costureira-lab-v2`.
3. **Onde ficam suas medidas privadas e PDFs gerados:**
   - Se `COSTUREIRA_RAIZ` estiver definida nas variáveis de ambiente do usuário/MCP, o servidor lê/grava nessa pasta (por exemplo, `f:\_COSTUREIRA LAB - Google`).
   - Quando rodado diretamente do clone/marketplace local, detecta automaticamente a raiz do repositório.
   - Quando instalado remotamente no cache do Codex sem `local.json` nem `COSTUREIRA_RAIZ`, grava em `%USERPROFILE%\Documents\Costureira Lab v2` (mantendo seus arquivos `privado/` e `output/` separados do plugin).

---

## Uso via Terminal e Testes

```powershell
Set-Location costureira-lab

# Compilar bundle portátil e sincronizar plugin local
node scripts/build.mjs

# Testes completos (34 testes: short, kimono, blusinha, vestido, reservas e MCP stdio)
node --test

# Validar briefing e gerar protótipos
node src/cli.mjs validar-short
node src/cli.mjs short prototipo-v2 --nivel iniciante --tecido "Viscose plana"

# Auditoria vetorial independente do PDF A4 gerado
python scripts/auditar-short.py ../output/shorts/v-prototipo-v2
```
