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
