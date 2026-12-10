# Acervo FreeSewing e briefing de modelagem · 2.0.0-alpha.19

## Como usar no ateliê

A conversa começa pela roupa que a pessoa quer vestir. `propor_modelagem_de_atelie` usa família, construção, caimento e o que se sabe do tecido. A resposta mostra até duas opções de molde, explica o efeito de cada uma, aponta o que muda na montagem e sugere a próxima pergunta. O nível de experiência muda a forma de ensinar. A escolha de união considera estrutura do tecido, volume e espaço para ajuste na prova.

Por exemplo, para uma saia de tecido plano com abertura leve, o motor começa pelo **Sarah** como base de uma evasê de pences. Se a prioridade for mais movimento, propõe o **Sandy** como uma godê. Para uma lateral leve e estável, pode sugerir costura francesa. Se a prioridade for ajustar durante a prova, sugere a costura simples com margens separadas. [Saia Jardim](demonstracoes/saia-ficticia-visual.html) · [Sarah](https://freesewing.eu/designs/sarah/) · [Sandy](https://freesewing.eu/designs/sandy/)

Use `conferir_briefing_de_atelie` para reunir o que foi escolhido. Nas famílias com motor, o briefing confirmado encaminha a variante aplicável à validação da categoria. As famílias em pesquisa podem concluir o briefing e continuar em estudo.

## Cobertura

O pacote fixa `@freesewing/collection@4.10.2` e confere a paridade das 74 entradas publicadas. Os 73 projetos com geometria podem produzir um SVG de estudo pelo MCP ou pela CLI. A Library oferece oito componentes reutilizáveis e os expõe como referência para projetos hospedeiros. O [acervo HTML](demonstracoes/acervo-freesewing.html) inclui busca, categorias, ampliação e links para as medidas exigidas. As pranchas usam medidas fictícias e abrem offline. [Coleção oficial](https://freesewing.dev/reference/packages/collection/) · [Catálogo oficial](https://freesewing.eu/designs/) · [Library](https://freesewing.eu/designs/library/)

A ferramenta `gerar_previa_freesewing` grava a imagem e um registro local em `output/freesewing/`. Quando a pessoa fornece suas próprias medidas, o motor exige todas as necessárias para o projeto. O registro guarda a origem das medidas e a relação de peças, sem levar os valores informados ao JSON. A geração genérica emite apenas estudo reduzido, com a marca visível de que o material não serve para cortar.

**Saia Jardim.** O piloto executa o Sarah e adiciona abertura abaixo do assento. Preserva cintura, pences, assento e fio do bloco. O exemplo fictício acrescenta 35 mm na lateral da barra em cada meia peça e mede cerca de 0,29 mm de diferença nas laterais. [Método, medição e pendências do piloto](ESTUDO-SAIA-JARDIM-SARAH.md)

## Verificação e limites

- Suíte completa com 144 testes, incluindo paridade, traçado dos 73 projetos, componentes, medidas, exportação concorrente e decisões do briefing. A geração foi repetida com a rede bloqueada.
- Chrome offline em desktop, tablet e celular emulados. Foram conferidos busca, grupos, ampliação e navegação entre o acervo e o comparativo da saia.
- Os estudos geométricos ainda precisam dos adaptadores de confecção, das margens, das reservas, do guia e da validação da categoria antes de entregar molde A4 para prova. A aprovação para o tecido definitivo continua vinculada a G7.
- A licença do código FreeSewing está incluída no pacote. [Aviso MIT 4.10.2](../costureira-lab/assets/licenses/FreeSewing-4.10.2.txt)
