---
name: modelar-kimono
description: Use para validar briefing, modelar, auditar (G0–G7 + FreeSewing Breanna / Aldrich / Joseph-Armstrong), revisar e orientar a prova física do kimono-cardigã drop-shoulder com faixa frontal contínua no Costureira Lab 2.0.
---

# Kimono-Cardigã Drop-Shoulder — Costureira Lab 2.0 (M3, sem CLO 3D)

Em uma peça nova, comece com o [briefing de ateliê](../briefing-de-atelie/SKILL.md) e aplique as [regras universais](../../rules/AGENTS.md). Priorize a costura francesa nas uniões compatíveis, registre as exceções e confira o mapa efetivo de técnicas do molde.

Use o servidor MCP `costureira-lab-local` como fonte única da verdade (`validar_briefing_kimono`, `gerar_kimono`, `auditar_peca` com `tipoPeca: "kimono"`, `diagnosticar_prova` com `tipoPeca: "kimono"` e `registrar_prova_kimono`).

## Procedimento obrigatório
1. Nunca exponha medidas pessoais (`privado/`) em código, fixtures, testes ou commits públicos.
2. Antes da geração final e do corte, apresente o briefing visual com croqui de frente, costas e braços abertos para alinhar estilo, comprimento, folga, tecido e acabamento. No cardigã aberto, avalie a francesa nos ombros, na cava plana e na união contínua de sob-manga e lateral, incluindo o volume no encontro da axila.
3. Para as uniões de baixo risco, siga ombros, mangas com o corpo aberto e fechamento contínuo do punho à barra. Faça a prova antes das barras e da aplicação da faixa. Oriente alinhavo localizado quando o encontro da axila, a fluidez do tecido ou um ajuste previsto exigirem.
4. Consulte `validar_briefing_kimono` e confira as margens efetivamente geradas para o acabamento. Se o molde tiver degrau na axila, mostre onde ele fica no corte e indique a guia real em cada união e passada. Quando a API exigir `nivel`, confira o perfil que aplica a francesa e mantenha `experiencia` independente.
5. Meça a faixa frontal contínua sobre a peça com a barra já dobrada. Marque a emenda antes de fechar as pontas e aparar eventual sobra.
6. Registre o resultado real da prova no corpo com `registrar_prova_kimono`. A aprovação de caimento depende de `G7`.
