---
name: modelar-vestido
description: Use para reconstruir o molde do vestido midi de gola alta do Costureira Lab, conferir e imprimir a prova A4, comparar mangas e corrigir a fenda a partir de observações.
---

# Costureira Lab

1. Pergunte qual o nível desejado (`iniciante` — padrão quando não informado, `intermediario` ou `avancado`) e o tecido previsto (`tecido` em `estilo.json`). No nível `iniciante`, as laterais mantêm margem de `1,2 cm`; nos níveis `intermediario` e `avancado`, laterais e curva sob o braço recebem `1,5 cm` para Costura Francesa.
2. Chame o MCP local em estado_local para localizar o projeto. Use README.md e MEDIDAS.md para os comandos, a convenção das medidas e o desenho de onde medir.
3. Registre a aparência desejada e a construção observada. Identifique os dados confirmados, estimados e ausentes. Use foto plana para localizar pontos. Só transforme um contorno em coordenadas com dimensões medidas. Em caso de manga anexada, assimetria relevante ou fenda deslocada, esclareça a construção com a pessoa antes de propor uma alteração estrutural.
4. Enquanto faltarem dados do corte, apresente a demonstração A/B e a página de medições do kit. Use o aviso DEMONSTRAÇÃO — NÃO USAR PARA CORTAR. As medidas fornecidas pelo usuário pertencem à pasta privado do projeto. Mantenha os dados e a geração localmente.
5. Para a prova pessoal, preencha o perfil, o corte e o estilo separadamente e confronte a linha de corte exportada com a peça aberta. Chame gerar_prova com identificador novo. Apresente o SVG de frente e costas, o PDF A4, o site HTML interativo (`site/index.html`), o pacote CLO 6 (`clo/` com `molde-vestido-clo-simulacao.dxf` com `CORPO_INTEIRICO` aberto e `avatar-corpo-mm.obj`) e o relatório com os pares de costura.
6. Interprete o pedido de ajuste a partir da versão e do relato. Para “mais 2 cm na fenda”, revise a profundidade a partir da borda crua com deltaCm 2. Para “mais movimento na manga”, confirme a dimensão do ajuste se ainda faltar e revise a circunferência da abertura de cada manga. Use o delta em centímetros. Mostre o SVG e a tabela comparativa, as junções verificadas e o que avaliar novamente no tecido.
7. Oriente a checagem do quadrado de 5 cm nos dois eixos antes de imprimir a sequência. Registre prova física somente a partir de relato explícito sobre a versão correspondente. Trate qualquer simulação virtual como apoio visual — nunca como prova física de caimento no corpo.
