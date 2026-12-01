---
name: modelar-blusinha
description: Use para preparar, conferir ou ajustar o molde A4 da blusinha de tecido plano do Costureira Lab (v2 alpha — maturidade M2, sem CLO 3D).
---

# Blusinha de tecido plano (por níveis)

1. Informe ao usuário que a blusinha está em **maturidade M2** (migração completa dos contratos v2 prevista para Fase P5): gere protótipo para prova em tecido teste/alinhavo antes de cortar tecido definitivo.
2. Pergunte qual o nível desejado (`iniciante` padrão, `intermediario` ou `avancado`) e o tecido previsto antes de gerar o molde:
   - `iniciante` (padrão): costuras simples `1,0 cm` (túnel da manga `2,2 cm`).
   - `intermediario`: Costura Francesa (`1,5 cm`) nos ombros, laterais e sob a manga após prova; `1,0 cm` em decote, cavas e barra.
   - `avancado`: `1,5 cm` também nas cavas e cabeça da manga.
3. Reúna busto, cintura, quadril, ombro, volta do braço, volta no elástico do punho, ombro até cintura/barra e manga desde o pescoço (medidas do corpo em cm, sem margens).
4. Chame `gerar_blusinha` com `nivel`, `tecido`, medidas e um identificador novo. Entrega `molde-a4.pdf` (pág. 1 calibração `5×5 cm`, pág. 3 miniatura, molde a partir da pág. 17), `site/index.html` offline e `registro.json` (sem pacote CLO 3D).
5. Opcionalmente, `gerar_aulas_blusinha` gera o apoio 3D no Blender 5.2 (sem substituir prova física no corpo).
