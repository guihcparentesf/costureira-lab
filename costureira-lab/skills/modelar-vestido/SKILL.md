---
name: modelar-vestido
description: Use para reconstruir o molde do vestido midi de gola alta do Costureira Lab 2.0 (maturidade M3, reservas laterais/gola, portões G0–G7 e prova reversível, sem CLO 3D), conferir a prova A4 e ajustar manga ou fenda.
---

# Vestido midi de gola alta (Costureira Lab 2.0 · M3)

Em uma peça nova, comece com o [briefing de ateliê](../briefing-de-atelie/SKILL.md) e aplique as [regras universais](../../rules/AGENTS.md).

Para uma demonstração solicitada de cafetã, use `gerar_cafeta_demonstracao`. Ela entrega um desenho próprio com manga inteiriça e decote em V com faixa externa até a nuca. Para atender a um pedido de cafetã sob medida, siga o briefing e confirme as medidas que o projeto exige, incluindo a volta do braço no ponto onde a manga termina. O gerador disponível de cafetã usa valores fictícios.

1. Registre experiência, tecido e acabamento. Priorize a costura francesa nas uniões compatíveis e avalie separadamente a manga inteiriça, a curva sob o braço, a gola e a fenda. Confira a margem efetivamente gerada para cada técnica escolhida.
2. Chame `estado_local` no MCP local para localizar o projeto; consulte `README.md` e `MEDIDAS.md`.
3. Enquanto faltarem dados indispensáveis em `privado/`, mostre onde medir e peça só o que falta. Use `gerar_piloto` para uma demonstração solicitada.
4. Para prova pessoal, preencha `privado/perfil.json`, `corte.json` e `estilo.json` e chame `gerar_prova` com identificador novo. Entrega `molde-a4.pdf`, SVGs, `checagem.md` (com Portões `G0–G7` e Guia de Alinhavo) e `site/index.html` v2 (sem CLO 3D). Use `auditar_peca` com `tipoPeca: "vestido"` para auditar.
5. Prove passagem da cabeça, mobilidade dos braços e comprimento antes de cortar a fenda, fechar a gola de forma irreversível ou aparar reservas que dependam dessa prova. Use alinhavo localizado se a gola, o revel ou outra região exigir controle ou ajuste. Para ajustes localizados de `manga` ou `fenda`, chame `revisar`. Registre relatos reais via `registrar_prova`.
