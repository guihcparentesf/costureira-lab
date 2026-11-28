# Costureira Lab — Regras Operacionais

- Nunca altere `C:\Users\GCHA\Documents\ChatGPT\Costureira Lab` nem `C:\Users\GCHA\Documents\ChatGPT\Bordadeira`. Todo o trabalho fica em `f:\_COSTUREIRA LAB - Google`.
- Não publique nem exponha medidas pessoais ou fotos privadas em código, templates, testes ou documentações públicas.
- Use o motor paramétrico canônico em `costureira-lab/src/` via MCP `costureira-lab-local` como única fonte da verdade para todas as saídas (PDF A4 1:1, SVGs, site HTML da peça, pacote CLO e simulação A/B).
- Sempre pergunte qual o nível desejado pelo usuário (`iniciante`, `intermediario` ou `avancado`), usando `iniciante` (Nível 1) como padrão quando nenhum nível for informado.
- Separe explicitamente: medidas do corpo, medidas da peça de referência (quando houver), folgas, medidas da peça pronta, medidas de corte e comprimento separado do elástico (ajustado na prova física).
- Nunca trate `alturaGanchoSentadaCm` (altura vertical na lateral até o assento) como comprimento da costura curva do gancho.
- Quando faltarem medidas essenciais para cortar no tecido definitivo, gere com `demo: true` e destaque o selo `DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`.
- Nunca invente links ou minutos de vídeos externos; use somente URLs verificadas do catálogo central ou diagramas locais offline (`site/index.html`).
- Trate a simulação virtual no Blender 5.2 ou no CLO Standalone 6.0 como ferramenta visual aproximada — jamais como prova física de caimento no tecido real.
- Máquina padrão do ateliê (`costureira-lab/src/maquina.mjs`): **Singer Heavy Duty HD6805 / HD6805C**. Oriente sempre pelos códigos oficiais do **Menu 1** (`Tecla 1` Ponto Reto Central / Sapatilha `T`, `Tecla 6` Zigue-Zague 3 Pontinhos `4,0–4,5 × 1,0 mm` recomendado para margens em tecidos leves/viscose, `Tecla 5` Zigue-Zague Padrão, `Tecla 3` Ponto Reto Triplo, `Tecla 9` Bainha Invisível Sapatilha `F`, `Tecla 0` Casa de Botão Sapatilha `D`), tensão `3–5`, pressão `2` (aliviar leve em tecidos finos) e inclua os **macetes práticos de alfinete** (perpendicular com cabeça p/ fora, travar pontas e pique com pique, piques a giz na viscose, `15–20 cm` de linha p/ trás e fita guia a `1,0 cm` na chapa). A costura é feita 100% na máquina; não inclua alternativas manuais ("à mão" / chuleado manual) exceto quando estritamente necessário (ex.: alinhavo pontual de prova ou ponto invisível interno).
