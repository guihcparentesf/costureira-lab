# Costureira Lab v2.0.0-alpha.1

Sistema local no Windows para **engenharia de moldes paramétricos sob medida** com portões *fail-closed* (`G0–G7`), auditoria geométrica independente, benchmark contra blocos reais (**Winifred Aldrich 6ª ed.**, **Palmer & Alto** e **FreeSewing `Titan`/`Paco` v4.10.2 MIT**), **reserva obrigatória de segurança para iniciantes** e manual orientado a micro-operações para a máquina **Singer Heavy Duty HD6805 / HD6805C**.

> **Documentos normativos da v2:** [`docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md`](docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md) e [`docs/PROPOSTA-REFUNDACAO-V2.md`](docs/PROPOSTA-REFUNDACAO-V2.md).

---

## O que mudou na Refundação v2 (`feature/costureira-lab-v2`)

1. **Piloto de Shorts de Tecido Plano reconstruído (`M3`)**:
   - Profundidade vertical dinâmica imposta (`alturaGanchoSentada + 2,2 cm`), nunca encurtada por peça de referência de malha/pijama.
   - Saídas horizontais do gancho (*forquilha*) baseadas em bloco pélvico real (Aldrich + benchmark FreeSewing Titan/Paco), eliminando o aperto na virilha, coxas e glúteos do Caso Histórico 001 (`v1`).
   - Cintura nivelada/suave (`<= 9°` e chegada a `~90°` nas costuras), compatível com tira reta ou **Cós Integrado** dobrado no próprio corpo.
2. **Reserva Obrigatória de Segurança do Iniciante (Norma §9 e Anexo A.4)**:
   - Linha nominal de costura preservada; linhas separadas no PDF A4 para **corte com reserva**, **margem técnica pós-prova** e **costura nominal**.
   - **Tira reta do cós com `+7,0 cm` de sobra** (medir no short já montado antes de fechar o anel e aparar o excesso), laterais `+1,0 cm` de reserva (`2,0–2,5 cm` totais) e barra `3,5 cm` para ajustar no espelho.
   - Manual em **3 estágios** com montagem reversível (ponto longo `3,8 mm`) e checkpoint de prova física (`G6 → G7`) **antes** de aparar reservas ou executar Costura Francesa.
3. **Portões `G0–G7` + Benchmark Real (`Titan`/`Paco` + `Bella`/`Breanna`)**:
   - Adaptador-base transversal (`src/v2/garments/base-adapter.mjs`): **Shorts**, **Blusinha** e **Vestido** estão todos em **maturidade `M3`** com reservas de iniciante, auditoria geométrica independente nos polígonos finais, grafo reversível em 3 estágios e Portões `G0–G7`.
   - Pranchas visuais de comparação real: `07-benchmark-formas-reais.svg` (shorts) e `07-benchmark-blusinha.svg` (blusinha).
   - Toda entrega sem prova física aprovada (`G7`) é marcada como **`PROTÓTIPO PARA PROVA FÍSICA`**.
4. **Site HTML v2 + Guia Transversal de Alinhavo (`QUANDO_ALINHAVAR`)**:
   - `site/index.html` exibe Portões `G0–G7`, Relatório de Verdade, Reservas do Iniciante, comparativo de cós, benchmark SVG embutido, badges dos 3 estágios e a tabela **Quando Alinhavar (Máquina 4,0 mm sem retrocesso vs. Mão)**.
5. **Remoção do CLO 3D obrigatório**:
   - Pacotes `clo/` e `exportar_clo_short` removidos do fluxo padrão; Blender 5.2 mantido apenas como apoio didático opcional.

---

## Uso via Terminal e Testes

```powershell
# Testes completos (regressão Caso 001 v1 vs v2, FreeSewing benchmark, propriedades metamórficas e MCP)
node --test

# Empacotamento e sincronização do plugin local
node scripts/build.mjs

# Validar briefing antes de gerar o short
node src/cli.mjs validar-short

# Gerar protótipo v2 do short
node src/cli.mjs short prototipo-v2 --nivel iniciante --tecido "Viscose plana"

# Auditoria vetorial independente do PDF A4 gerado
python scripts/auditar-short.py ../output/shorts/v-prototipo-v2
```
