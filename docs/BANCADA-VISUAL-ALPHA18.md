# Bancada visual · 2.0.0-alpha.18

A demonstração [Saia Jardim](demonstracoes/saia-ficticia-visual.html) abre diretamente no navegador. As imagens, os esquemas, as animações e o laboratório funcionam offline. Os links para fontes e vídeos abrem sob demanda.

## Histórico e arquitetura

A revisão leu os 25 commits de `5a634aa` a `8761cd7`. Os primeiros consolidaram o guia compartilhado, o zoom e o progresso local. A sequência acrescentou treino em retalho, comandos curtos revisados por peça e ajuda junto à ação. Os últimos incorporaram o Ateliê ao HTML e ao MCP, organizaram diagnósticos e famílias e criaram a primeira demonstração estática da saia. A entrega mantém o renderizador compartilhado, as operações por variante e os exportadores de PDF e SVG alimentados pelo motor paramétrico.

Os geradores existentes usam os contratos de `src/v2` para registrar geometria, margens, reservas, grafo de montagem e portões. A triagem de família agora parte da construção. Retorna os candidatos técnicos, os requisitos do adaptador e as evidências esperadas por portão. Os geradores continuam responsáveis por executar a auditoria geométrica, a verificação de montagem e as validações da variante. O relatório de pesquisa indica quando há apenas uma referência documental. FreeSewing Sarah e Sandy são candidatas a construções distintas de saia. [Biblioteca técnica](../referencias/BIBLIOTECA_TECNICA.md).

## O que entrou

- Bancada em linguagem visual, com instrução integral, ampliação, navegação por fase, cota na chapa e conferência observável. A Saia Jardim usa dois WebP embutidos, cinco etapas e uma animação offline para ler as camadas da barra.
- O Ateliê traz oito aulas, doze perfis de tecido, seis diagnósticos e seis acabamentos. O laboratório calcula encolhimento, extensão e deformação residual nos sentidos do comprimento e da largura. O HTML usa a mesma fórmula do MCP.
- O catálogo registra origem, idioma, minutagem e limites de aplicação dos vídeos. A reta usa um vídeo da Singer HD6800C junto ao manual compartilhado com a HD6805C. As referências de barra e costura francesa apontam gestos específicos. [Fontes dos vídeos](FONTES-VIDEO-DE-BANCADA.md).
- A auditoria dos portões detectou aprovações sem evidência na avaliação genérica. G0–G5 agora exigem registros técnicos completos, inclusive na atualização da prova de short e kimono. A aprovação no corpo atualiza G6 e G7 a partir da ficha ligada à geometria. As reservas e a opção de Blender para apoio didático continuam disponíveis.
- O build gera o bundle MCP e o ZIP portátil. A sincronização com instalações existentes exige a opção `--sincronizar-instalacao`. O pacote usa `COSTUREIRA_RAIZ` ou a configuração local para escolher a pasta de dados.

## Conferência

- Suíte completa em Node 24 no Windows. Passaram 56 testes, incluindo geometrias, reservas, portões adversariais, HTML e conexão MCP por stdio. As duas falhas da linha de base vinham de uma contagem fixa de ferramentas desatualizada e de uma busca que confundia a biblioteca de acabamentos com a sequência do shorts.
- Renderização no Chrome em 1440 × 1000, 768 × 1024, 390 × 844 e 320 × 740. Conferidos navegação, movimento reduzido, ajuste à largura, ampliação com retorno de foco, ajuda, progresso persistente e cálculo por eixo. A demonstração abriu pelo arquivo local em modo offline, sem requisições web automáticas.
- O servidor compilado respondeu pelo iniciador PowerShell e gerou guias sintéticos de shorts, blusinha e kimono. A CLI compilada gerou as versões A/B do vestido. Os quatro guias passaram pelo Chrome em desktop, tablet e celular. O ZIP foi aberto e conferido para versão, demonstração embutida e ausência de diretório privado ou configuração de dados local.

## Pendências

- Observar uma pessoa que nunca costurou nos exercícios de retalho e ajustar os gestos que ainda exigirem ajuda. A conferência de celular e tablet desta versão usou emulação.
- A Saia Jardim permanece um estudo didático. Antes de qualquer protótipo real, completar o método e a construção, o fecho, o adaptador, a auditoria independente e os portões técnicos. G7 depende de prova física da peça.
- Os trechos reais foram verificados por capítulos publicados e cotejo de técnica e escopo. A revisão quadro a quadro e a cobertura de mais gestos específicos de cada variante continuam pendentes.
- As superfícies têxteis da biblioteca são esquemáticas. A identificação de composição, a regulagem e a escolha de acabamento continuam dependentes da amostra e da etiqueta.

## Ilustrações da Saia Jardim

As duas imagens foram geradas com ImageGen e estão em [assets/bancada](../costureira-lab/assets/bancada/). Os esquemas vetoriais dão a posição das camadas e a cota de treino.

**Saia**

> Use case: photorealistic-natural. Create a premium illustrated sewing book cover photograph, portrait 4:5. Full figure from shoulders (head may be visible) to shoes of an adult woman with natural proportions standing in side window light in a softly textured warm ivory studio. The garment is a muted eucalyptus-green plain linen-cotton A-line midi skirt with clean structured straight waistband and real visible weave, fitted at natural waist and softly flaring towards mid calf. Ivory short sleeve blouse tucked in, neutral shoes, relaxed hands with plausible anatomy, simple wood workbench far off at side, quiet composition. Rich tactile editorial photograph, warm film colors, soft grain, approachable atelier. Single garment view, no visible lettering, no marks or borders. Keep garment fully visible.

**Retalho**

> Use case: scientific-educational editorial close-up photograph for a premium sewing book. Wide 3:2 landscape scene. Extremely realistic front-left oblique top-down view under the sewing head of a gray domestic computerized heavy duty sewing machine with real metal presser foot, needle centered in the opening of the foot, brushed steel seam-guide plate and an eucalyptus green lightly textured woven fabric sample sitting flat on the plate. Overlaid fabric has two adjacent layers with green face on upper surface. Two anatomically natural human hands rest flat guiding the swatch only at the remote outer left and right edges, fingertips significantly away from the needle, with the swatch edge exposed by the guide; no pins. Welcoming daylight, restrained beige and muted forest color palette, tactile fabric. Accurate simple real sewing scene, machine stopped, no apparent motion. Leave all explanatory labels for external captions, no text, no logos, no watermarks. The human action is gentle support, no tugging or manipulation.
