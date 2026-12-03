---
name: modelar-short
description: Use para validar briefing, modelar, auditar (G0–G7 + FreeSewing/Aldrich), revisar e orientar a prova física do shorts soltinho de tecido plano no Costureira Lab 2.0.
---

# Short soltinho de tecido plano com cós elástico (v2)

1. **Norma Geral e Separação Experiência × Acabamento**:
   - Siga `docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md` e `docs/PROPOSTA-REFUNDACAO-V2.md`.
   - Pergunte a **experiência** (`iniciante` padrão, ativa modo de segurança obrigatório com reservas de ajuste e montagem reversível pré-prova), o **acabamento** (`iniciante`, `intermediario` ou `avancado`) e a **construção do cós** comparando explicitamente:
     - `cos_aplicado_reto` **(padrão)**: cintura suavizada + tira reta com **`+7,0 cm` de reserva** para medir diretamente no short montado (*lap-and-snip*) antes de fechar o anel.
     - `cos_integrado`: extensão dobrada no próprio corpo (*Cut-on Fold-over Casing*, sem tira separada).
     - `cos_embutido_vala` (nível avançado, também com reserva na tira quando iniciante).

2. **Separe rigorosamente os conjuntos de dados**:
   - **Corpo (obrigatório)**: cintura na altura de uso do cós, quadril na parte mais larga, coxa, **gancho sentada** (`alturaGanchoSentadaCm`, distância vertical reta até cadeira dura — nunca trate como curva em U) e largura do elástico.
   - **Peça de referência (estilo apenas)**: use `comprimentoLateralDesejadoCm` ou `lateralPijamaCm` como referência de altura; **nunca** imponha gancho de pijama/malha sobre o bloco de tecido plano (o motor v2 isola conflitos e calcula a saída horizontal do gancho e profundidade dinâmica sentada `+2,2 cm` pelo bloco Aldrich + benchmark FreeSewing Titan/Paco).
   - Se faltar algum dado pessoal para corte real, avance com `demo: true` (`DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`).

3. **Fluxo Fail-Closed (`validar_briefing_short` → `gerar_short` → `auditar_peca`)**:
   - Rode sempre `validar_briefing_short`. Responda às pendências sem presumir tecido. Pergunte se o comprimento é total (topo do cós à barra) ou acréscimo sobre o pijama, nunca some ambos. Mostre a ficha em linguagem simples (tecido final, cós, lateral pronta, entreperna prevista e folga na coxa/quadril). Só depois do aceite explícito da pessoa, use o código `confirmacaoBriefing` correspondente em `gerar_short`; se mudar algo, valide e confirme de novo.
   - Chame `gerar_short`: bloqueia automaticamente se qualquer portão `G0–G5` falhar ou a ficha não estiver confirmada e entrega `01-molde-short-a4.pdf` (calibração `5×5 cm` + 3 linhas: corte c/ reserva, margem pós-prova e costura nominal), `02-guia-ilustrado-short.pdf` (9 págs.; provar antes de acabar), SVGs `03` a `08` (Titan/Paco para anatomia; Shale com barra intacta, ajuste de perna a 0% e 100%, medidas estimadas), `site/index.html` e `kit-de-prova.md`.
   - Toda entrega sem `G7` é **`PROTÓTIPO PARA PROVA FÍSICA`** (sem CLO 3D; `gerar_aulas_short` no Blender 5.2 é opcional apenas para didática espacial).

4. **Montagem Reversível Pré-Prova, Guia de Alinhavo, Diagnóstico e Revisão**:
   - Oriente o Estágio 2 primeiro: costurar em ponto longo (`4,0 mm` sem retrocesso, **Tecla 1** da Singer HD6805C) na linha nominal, com alinhavo à mão (`5–10 mm`) na cruz do gancho, dobras internas e barra provisória — **sem** aparar reservas e **sem** fazer Costura Francesa antes de provar em pé, andando e sentada.
   - Para relatos de prova, chame `diagnosticar_prova_short` antes de alterar o molde; para ajustes localizados (ex.: barra preservando gancho/cós), chame `revisar_short`; só marque `aprovado: true` em `registrar_prova_short` após prova física real no corpo (`G7` / `M5`).
