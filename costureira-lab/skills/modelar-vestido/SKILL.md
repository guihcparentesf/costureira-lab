---
name: modelar-vestido
description: Use para reconstruir o molde do vestido midi de gola alta do Costureira Lab (v2 alpha — maturidade M2, sem CLO 3D), conferir a prova A4 e ajustar manga ou fenda.
---

# Vestido midi de gola alta (Costureira Lab)

1. Informe que o vestido está em **maturidade M2** (migração completa dos contratos v2 prevista para Fase P5) e pergunte o nível (`iniciante` padrão `1,2 cm`, `intermediario` / `avancado` `1,5 cm` laterais/sob braço) e o tecido.
2. Chame `estado_local` no MCP local para localizar o projeto; consulte `README.md` e `MEDIDAS.md`.
3. Enquanto faltarem dados pessoais em `privado/`, use `gerar_piloto` (marcado como `DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`).
4. Para prova pessoal, preencha `privado/perfil.json`, `corte.json` e `estilo.json` e chame `gerar_prova` com identificador novo. Entrega `molde-a4.pdf`, SVGs, `checagem.md` e `site/index.html` (sem CLO 3D).
5. Para ajustes localizados de `manga` ou `fenda`, chame `revisar`; registre relatos reais via `registrar_prova`.
