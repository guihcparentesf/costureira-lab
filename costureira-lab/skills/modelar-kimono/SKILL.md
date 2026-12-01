---
name: modelar-kimono
description: Use para validar briefing, modelar, auditar (G0–G7 + FreeSewing Breanna / Aldrich / Joseph-Armstrong), revisar e orientar a prova física do kimono-cardigã drop-shoulder com faixa frontal contínua no Costureira Lab 2.0.
---

# Kimono-Cardigã Drop-Shoulder — Costureira Lab 2.0 (M3, sem CLO 3D)

Use o servidor MCP `costureira-lab-local` como fonte única da verdade (`validar_briefing_kimono`, `gerar_kimono`, `auditar_peca` com `tipoPeca: "kimono"`, `diagnosticar_prova` com `tipoPeca: "kimono"` e `registrar_prova_kimono`).

## Procedimento obrigatório
1. Nunca exponha medidas pessoais (`privado/`) em código, fixtures, testes ou commits públicos.
2. Antes da geração final/corte, apresente o **Briefing Visual com Imagens** (`briefing-visual.md`, croqui `FRENTE · COSTAS · BRAÇOS ABERTOS` e prancha 2×2 na Página 1 do molde A4 e no topo do site HTML) para alinhar estilo, comprimento e folga com a usuária.
3. Separe experiência (`iniciante` com reservas obrigatórias `+1,0 cm` lateral/sob-manga, `+0,5 cm` ombro, `+1,5 cm` barra/punho, `+8,0 cm` faixa frontal) de `nivel` (acabamento simples c/ Tecla 6 ou Costura Francesa).
4. Oriente explicitamente o degrau de 90° na axila na hora do corte e a tabela real da chapa na HD6805C (`cava 1,0 cm` vs. `lateral/sob-manga 2,0 cm` na prova).
5. Oriente alinhavo à máquina (`Menu 1 · Tecla 1`, `4,0 mm`, sem retrocesso) nos ombros, cava plana e lateral contínua, e alinhavo à mão (`5–10 mm`) na cruz da axila, dobra da faixa frontal e barras provisórias antes do checkpoint `G7`.
6. Meça a Faixa Frontal Contínua sobre a peça com barra já dobrada antes de fechar pontas e aparar a sobra (`+8,0 cm` totais).
7. Nunca declare corte definitivo nem caimento aprovado antes do registro real de prova no corpo (`registrar_prova_kimono` -> `G7`).
