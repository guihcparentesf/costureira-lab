# Costureira Lab v2.0.0-alpha.20

Sistema local no Windows para **engenharia de moldes paramétricos sob medida** com portões *fail-closed* (`G0–G7`), auditoria geométrica independente, benchmark contra blocos reais (**Winifred Aldrich 4ª/6ª ed.**, **Helen Joseph-Armstrong**, **Palmer & Alto**, **Reader's Digest**, **Claire Shaeffer** e **FreeSewing `Titan`/`Paco`/`Bella`/`Breanna` v4.10.2 MIT**) e guias para a máquina **Singer Heavy Duty HD6805 / HD6805C**.

Os geradores MCP de **kimono**, **short**, **blusinha** e **vestido** compartilham as telas **Croqui / Molde**, **Como costurar** e **Ateliê**. A bancada reúne o gesto ilustrado, a guia na chapa e a conferência em retalho. O Ateliê inclui aulas para a Singer HD6805C, biblioteca de tecidos, diagnóstico de falhas e enciclopédia de acabamentos.

Baixe e abra [Saia Jardim](docs/demonstracoes/saia-ficticia-visual.html) e o [Acervo FreeSewing](docs/demonstracoes/acervo-freesewing.html) na mesma pasta. A Saia Jardim compara o bloco Sarah com um evasê de pences e oferece cinco exercícios em papel ou retalho. O acervo permite pesquisar 74 projetos e ampliar as 73 pranchas de geometria. [Registro da versão](docs/ACERVO-FREESEWING-ALPHA19.md) · [Fontes dos vídeos](docs/FONTES-VIDEO-DE-BANCADA.md)

No briefing, `propor_modelagem_de_atelie` mostra imagens da construção e das alternativas, explica a diferença em linguagem comum e sugere acabamentos por região. `explicar_termo_de_costura` mostra a figura de termos como pence, cós e braguilha. Use `conferir_briefing_de_atelie` para registrar a escolha, o tecido e as medidas confirmadas. [Briefing com imagens](docs/BRIEFING-VISUAL-ALPHA20.md)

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
- Em `costureira-lab/`, execute `pnpm build` para compilar o servidor, gerar a demonstração e exportar o ZIP em `output/exportacoes/`. Para também atualizar as cópias do plugin no workspace e no perfil do Antigravity, execute `node scripts/build.mjs --sincronizar-instalacao`.

### No Codex (via pasta local ou backup no GitHub)
O repositório traz `.agents/plugins/marketplace.json`, `.codex-plugin/plugin.json`, `.mcp.json` e `costureira-lab/server/index.mjs` já compilados e portáteis (sem caminhos pessoais fixos):

1. **Pela pasta local:** aponte o Codex para o marketplace `costureira-lab-v2` em `.agents/plugins/marketplace.json`.
2. **Pelo GitHub:** use a branch [codex/didatica-visual-bancada](https://github.com/guihcparentesf/costureira-lab/tree/codex/didatica-visual-bancada).
3. **Onde ficam suas medidas privadas e PDFs gerados:**
   - Defina `COSTUREIRA_RAIZ` no ambiente do usuário ou do MCP para manter o servidor na pasta de dados existente.
   - Quando rodado diretamente do clone/marketplace local, detecta automaticamente a raiz do repositório.
   - Quando instalado remotamente no cache do Codex sem `local.json` nem `COSTUREIRA_RAIZ`, grava em `%USERPROFILE%\Documents\Costureira Lab v2` (mantendo seus arquivos `privado/` e `output/` separados do plugin).

---

## Uso via Terminal e Testes

```powershell
Set-Location costureira-lab

# Compilar o bundle e exportar o pacote portátil
pnpm build

# Suíte completa, incluindo MCP stdio
pnpm test

# Regenerar os HTMLs de demonstração e do acervo
pnpm demonstracao

# Consultar o acervo e gerar uma vista de estudo
node src/cli.mjs catalogo-freesewing saia
node src/cli.mjs previa-freesewing sandy
node src/cli.mjs saia-jardim

# Validar briefing e gerar protótipos
node src/cli.mjs validar-short
node src/cli.mjs short prototipo-v2 --nivel iniciante --tecido "Viscose plana"

# Auditoria vetorial independente do PDF A4 gerado
python scripts/auditar-short.py ../output/shorts/v-prototipo-v2
```
