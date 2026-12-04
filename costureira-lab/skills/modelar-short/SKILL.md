---
name: modelar-short
description: Use para validar briefing, modelar, auditar (G0–G7 + FreeSewing/Aldrich), revisar e orientar a prova física do shorts soltinho de tecido plano no Costureira Lab 2.0.
---

# Short soltinho de tecido plano com cós elástico (v2)

Em uma peça nova, comece com o [briefing de ateliê](../briefing-de-atelie/SKILL.md) e aplique as [regras universais](../../rules/AGENTS.md).

1. **Briefing de acabamento e cós**
   - Registre experiência, tecido, acabamento e construção do cós. Para molde novo, recomende ponto reto na linha nominal e acabamento simples após a prova, usando a versão do molde calculada para essa técnica. Ofereça a francesa em montagem direta quando o molde já tiver sido provado em tecido de comportamento parecido. Se a usuária escolher francesa em molde novo, avise antes de gerar que a conferência localizada precede o aparo, que consome a reserva antes da prova no corpo. Preserve escolhas já registradas.
   - Na construção `cos_aplicado_reto`, confira a sobra da tira para medir na peça antes de fechar o anel. Use `cos_integrado` ou `cos_embutido_vala` quando for a construção escolhida para a peça.

2. **Separe rigorosamente os conjuntos de dados**:
   - **Corpo (obrigatório)**: cintura na altura de uso do cós, quadril na parte mais larga, coxa, **gancho sentada** (`alturaGanchoSentadaCm`, distância vertical reta até cadeira dura — nunca trate como curva em U) e largura do elástico.
   - **Peça de referência (estilo apenas)**: use `comprimentoLateralDesejadoCm` ou `lateralPijamaCm` como referência de altura; **nunca** imponha gancho de pijama/malha sobre o bloco de tecido plano (o motor v2 isola conflitos e calcula a saída horizontal do gancho e profundidade dinâmica sentada `+2,2 cm` pelo bloco Aldrich + benchmark FreeSewing Titan/Paco).
   - Se faltar dado indispensável, mostre onde medir e peça só o que falta. Use `demo: true` (`DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`) para uma demonstração solicitada.

3. **Fluxo Fail-Closed (`validar_briefing_short` → `gerar_short` → `auditar_peca`)**:
   - Rode `validar_briefing_short` antes de gerar se houver dúvida sobre tecido, passagem pelo quadril ou conflito com referência.
   - Chame `gerar_short` e confira o bloqueio `G0–G5`, `01-molde-short-a4.pdf` (calibração `5×5 cm`), `02-guia-ilustrado-short.pdf`, SVGs `03` a **`07-benchmark-formas-reais.svg`** (FreeSewing Titan & Paco v4.10.2 MIT), `site/index.html` e `kit-de-prova.md`. Confira técnica, margem e sequência do molde e do guia contra o briefing.
   - Toda entrega sem `G7` é **`PROTÓTIPO PARA PROVA FÍSICA`** (sem CLO 3D; `gerar_aulas_short` no Blender 5.2 é opcional apenas para didática espacial).

4. **Prova, diagnóstico e revisão**
   - Faça a prova em pé, andando e sentada antes dos acabamentos que impeçam os ajustes previstos no gancho, no cós ou nas barras. Use alinhavo onde houver deslocamento no cruzamento ou necessidade de ajuste. Confira no corpo o conforto do elástico e a passagem pela abertura antes de fechar o cós.
   - Para relatos de prova, chame `diagnosticar_prova_short` antes de alterar o molde; para ajustes localizados (ex.: barra preservando gancho/cós), chame `revisar_short`; só marque `aprovado: true` em `registrar_prova_short` após prova física real no corpo (`G7` / `M5`).
