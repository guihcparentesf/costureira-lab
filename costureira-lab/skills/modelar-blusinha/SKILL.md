---
name: modelar-blusinha
description: Use para preparar, conferir ou ajustar o molde A4 da blusinha de tecido plano do Costureira Lab 2.0 (maturidade M3, reservas estruturais, benchmark FreeSewing Bella/Breanna e portões G0–G7, sem CLO 3D).
---

# Blusinha de tecido plano (Costureira Lab 2.0 · M3)

Em uma peça nova, comece com o [briefing de ateliê](../briefing-de-atelie/SKILL.md) e aplique as [regras universais](../../rules/AGENTS.md).

1. Registre experiência, tecido e acabamento. Priorize a costura francesa nas uniões compatíveis e avalie separadamente a curva da cava, a cabeça da manga e o acesso para fechar a segunda passada. Confira as uniões cobertas pelo `nivel` escolhido.
2. Antes de cortar, oriente pré-lavagem e confira os portões `G0–G7` e o benchmark FreeSewing Bella & Breanna (`07-benchmark-blusinha.svg`). Avalie reservas e alinhavo pelo ajuste ou deslocamento esperado em cada região.
3. Reúna busto, cintura, quadril, ombro, volta do braço, volta no elástico do punho, ombro até cintura/barra e manga desde o pescoço (medidas do corpo em cm, sem margens).
4. Chame `gerar_blusinha` com `nivel`, `experiencia`, `tecido`, medidas e identificador novo. Entrega `molde-a4.pdf`, `07-benchmark-blusinha.svg`, `kit-de-prova.md`, `site/index.html` v2 e `registro.json` (sem CLO 3D). Use `auditar_peca` com `tipoPeca: "blusinha"` para inspecionar auditoria e FMEA.
5. Prove a peça antes do aparo das reservas que dependem de ajuste e de operações definitivas que possam dificultar a correção, como abrir casas de botão. Registre a aprovação de caimento após prova real (`G7`). `gerar_aulas_blusinha` oferece apoio visual opcional no Blender 5.2.
