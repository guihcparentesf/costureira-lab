# Medições para a primeira prova pessoal

Abra a peça sobre uma mesa, com o tecido relaxado. A página 2 do [kit](output/demonstracao/kit.pdf) mostra onde apoiar as duas réguas. Os comprimentos já informados estão no perfil local. Anote as medidas que faltam em centímetros.

1. **Decote.** Na dobra dos ombros, meça a largura de uma borda à outra. Meça as duas profundidades, da dobra até a borda crua no centro da frente e das costas. Registre alguns pontos intermediários de cada curva com duas distâncias, até o centro e até a dobra.
2. **Fenda.** Meça da borda crua do decote até a ponta da abertura. Confirme em que lado fica e se coincide com o centro da peça.
3. **Manga, axila e lateral.** Diga onde começou a medida de 42 cm e quanto mede do centro até a ponta superior da manga, pela dobra. Localize a ponta inferior e a axila. Marque também onde o contorno muda de direção, debaixo da manga e na lateral até cerca de 8 cm abaixo da faixa. Para cada marca, anote a distância perpendicular até o centro e até a dobra. Se os lados ou as faces tiverem diferenças, indique quais.
4. **Tecido.** Meça entre as ourelas, na transversal. Informe as margens já previstas no corte existente. Uma foto plana com a régua sobre o tecido ajuda a localizar os pontos do registro.

## Como alimentar o motor

Os arquivos [de exemplo](costureira-lab/exemplos/) usam dimensões de um vestido fictício. Para a peça pessoal, o Codex usa `privado/perfil.json`, `privado/corte.json` e `privado/estilo.json`. Mantenha valores ausentes como `null` durante a coleta.

| Arquivo | Conteúdo |
|---|---|
| `perfil.json` | Busto, cintura, quadril, pescoço e cabeça como medidas do corpo. Larguras nominal e útil do tecido. Comprimentos com referência explícita, incluindo a origem da manga. |
| `corte.json` | Fonte das medições, construção, fenda e pontos do contorno. Use `origem: "medicao-peca-aberta"` após registrar as medições. |
| `estilo.json` | Altura **acabada** da gola em cm e acrescimentos da manga e da fenda. Comece com ambos os acréscimos em zero para preservar a referência. |

Em `*Cm` com pares de coordenadas, use `[distância até o centro, distância até a dobra dos ombros]`, sempre em cm. Use distâncias positivas nas duas faces. Os decotes vão do centro até o ombro. A manga começa na dobra. `sobBracoCm` percorre da ponta inferior da manga até a axila. `lateralCm` prossegue da mesma axila até a altura escolhida para terminar a prova.

Registre a borda crua primeiro. O motor recebe os pontos da **linha de costura** para esses contornos. Marque a linha de costura para dentro das margens nas laterais e na manga e para fora da abertura no decote. Preserve à parte as larguras cruas e compare os vetores de corte contra o registro da peça. A profundidade da fenda é a exceção, medida **da borda crua**. Se o posicionamento das margens atuais ainda estiver indefinido, confira em retalho antes de fixar a linha de costura.

O piloto usa manga inteiriça, barra da manga perpendicular à dobra dos ombros, laterais espelhadas e fenda central na frente. Se a peça pedir encaixe diferente, confirme a construção antes de redesenhar. Passagem da cabeça, conforto, exposição do avesso e caimento serão avaliados no tecido.
