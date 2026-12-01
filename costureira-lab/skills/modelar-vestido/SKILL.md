---
name: modelar-vestido
description: Use para reconstruir o molde do vestido midi de gola alta do Costureira Lab 2.0 (maturidade M3, reservas laterais/gola, portões G0–G7 e prova reversível, sem CLO 3D), conferir a prova A4 e ajustar manga ou fenda.
---

# Vestido midi de gola alta (Costureira Lab 2.0 · M3)

1. Separe **experiência** (`iniciante` padrão — reservas `+1,0 cm` lateral, `+0,5 cm` sob braço e `+4,0 cm` na tira da gola) de **nível de acabamento** (`iniciante` `1,2 cm`, `intermediario` / `avancado` `1,5 cm` laterais/sob braço) e pergunte o tecido.
2. Chame `estado_local` no MCP local para localizar o projeto; consulte `README.md` e `MEDIDAS.md`.
3. Enquanto faltarem dados pessoais em `privado/`, use `gerar_piloto` (marcado como `DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`).
4. Para prova pessoal, preencha `privado/perfil.json`, `corte.json` e `estilo.json` e chame `gerar_prova` com identificador novo. Entrega `molde-a4.pdf`, SVGs, `checagem.md` (com Portões `G0–G7` e Guia de Alinhavo) e `site/index.html` v2 (sem CLO 3D). Use `auditar_peca` com `tipoPeca: "vestido"` para auditar.
5. Oriente montagem reversível em ponto longo (`4,0 mm` sem retrocesso nas laterais + alinhavo à mão na gola/revel) para testar passagem da cabeça e braços ANTES de cortar a fenda ou aparar reservas (`G7`). Para ajustes localizados de `manga` ou `fenda`, chame `revisar`; registre relatos reais via `registrar_prova`.
