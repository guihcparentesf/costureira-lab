---
name: modelar-blusinha
description: Use para preparar, conferir ou ajustar o molde A4 da blusinha de tecido plano do Costureira Lab 2.0 (maturidade M3, reservas estruturais, benchmark FreeSewing Bella/Breanna e portões G0–G7, sem CLO 3D).
---

# Blusinha de tecido plano (Costureira Lab 2.0 · M3)

1. Separe **experiência** (`iniciante` padrão — ativa reservas estruturais de `+1,0 cm` lateral, `+0,5 cm` ombro e `+1,0 cm` sob-manga, com bainha curva estreita `1,0 cm`) de **nível de acabamento** (`iniciante`, `intermediario` ou `avancado`).
2. Antes de cortar, oriente pré-lavagem e confira **Portões `G0–G7`**, **Benchmark FreeSewing Bella & Breanna** (`07-benchmark-blusinha.svg`) e o guia **Quando Alinhavar** (ponto longo `4,0 mm` sem retrocesso nos ombros/laterais na prova reversível + alinhavo à mão `5 mm` na cabeça da manga e curva da barra).
3. Reúna busto, cintura, quadril, ombro, volta do braço, volta no elástico do punho, ombro até cintura/barra e manga desde o pescoço (medidas do corpo em cm, sem margens).
4. Chame `gerar_blusinha` com `nivel`, `experiencia`, `tecido`, medidas e identificador novo. Entrega `molde-a4.pdf`, `07-benchmark-blusinha.svg`, `kit-de-prova.md`, `site/index.html` v2 e `registro.json` (sem CLO 3D). Use `auditar_peca` com `tipoPeca: "blusinha"` para inspecionar auditoria e FMEA.
5. Nunca execute Costura Francesa, casas de botão (`Tecla 0`) ou aparo das reservas antes da prova física reversível no corpo (`G7`). Opcionalmente, `gerar_aulas_blusinha` gera o apoio 3D no Blender 5.2 (sem substituir prova física).
