---
name: modelar-short
description: Use para modelar, revisar, simular, exportar para CLO 6 e ensinar a costurar o shorts soltinho de tecido plano com cós elástico nos níveis Iniciante (padrão), Intermediário e Avançado no Costureira Lab.
---

# Short soltinho de tecido plano com cós elástico

1. **Pergunte o nível antes de gerar (Nível 1 é o padrão)**:
   - Pergunte qual nível de modelagem e tutorial o usuário deseja, deixando claro que **`iniciante` (Nível 1) é o padrão**:
     - `iniciante` (Nível 1 · Padrão): margens uniformes de `1,0 cm` em todas as costuras (`2,0 cm` na barra), costura reta simples com zigue-zague/chuleado e cós dobrado direto — linguagem simples e passo a passo para quem está começando.
     - `intermediario` (Nível 2): Costura Francesa (`1,5 cm` = `0,5 + 1,0 cm`) nas laterais e entrepernas, mantendo gancho e cós práticos com `1,0 cm`.
     - `avancado` (Nível 3 · Alta Costura): Costura Francesa (`1,5 cm`) nas pernas, Viés Fino Hong Kong (`2,5 cm` a `45°`) no gancho de `1,5 cm` e Cós Embutido na vala (com `+3 mm` na dobra interna).

2. **Separe rigorosamente os conjuntos de dados**:
   - **Corpo (obrigatório)**: cintura na altura de uso do cós, quadril na parte mais larga, coxa, **gancho sentada** (`alturaGanchoSentadaCm`, distância vertical do topo do cós ao assento — nunca trate como comprimento da costura curva do gancho) e largura do elástico.
   - **Peça de referência (opcional)**: se o usuário tiver um shorts favorito, pode informar lateral, entreperna e ganchos como guia; caso contrário, o motor calcula o bloco diretamente pelas medidas do corpo (`comprimentoLateralDesejadoCm` opcional). Não copie elasticidade de malha para tecido plano sem elasticidade.
   - **Folgas, peça pronta, corte e elástico**: mantenha a abertura do cós sem elástico suficiente para passar pelo quadril sem zíper (`folgaPassagemQuadrilCm`), e trate o comprimento final do elástico como medida separada ajustada na prova física.
   - Se faltar algum dado pessoal para corte real, avance com `demo: true` marcado como **`DEMONSTRAÇÃO — NÃO USAR PARA CORTAR`**.

3. **Quatro entregas completas a partir de uma única fonte da verdade (`gerar_short`)**:
   - **Molde adequado ao nível**: `01-molde-short-a4.pdf` (página 1 com quadrado `5 × 5 cm` a 100% + folhas com margens exatas do nível), `02-guia-ilustrado-short.pdf` (8 páginas adaptadas ao nível e apenas com vídeos do nível), SVGs (`03`, `04`, `05`) e `kit-de-prova.md`.
   - **Site HTML da peça**: `site/index.html` (offline, travado no nível do molde, diagramas baseados no molde real, animações apenas nas manobras espaciais indispensáveis, zoom 5× de pontos e macetes de alfinete, ficha da máquina padrão **Singer HD6805 / HD6805C** via `src/maquina.mjs` e vídeos filtrados por técnica/nível).
   - **Pacote CLO Standalone 6.0**: pasta `clo/` com `avatar-corpo-mm.obj` (avatar paramétrico fechado em mm), `avatar-conferencia.json`, `molde-short-aama.dxf` (camadas AAMA em mm), `costuras-clo.json`, `mapa-costuras-clo.svg`, `simular_no_clo6.py` e `TUTORIAL-CLO6.md`.
   - **Tutorial de costura + CLO**: presente tanto no PDF (`02-guia-ilustrado-short.pdf`), no `site/index.html` quanto em `clo/TUTORIAL-CLO6.md`.

4. **Aulas Blender (opcional), prova física e revisões localizadas**:
   - Se o usuário pedir os vídeos 3D do Blender além do site padrão, chame `gerar_aulas_short`.
   - Para comparar caimento A/B automatizado no Blender, chame `simular_short_ab` deixando claro que simulação virtual é apenas referência visual e nunca substitui prova no tecido real.
   - Para relatos de prova (`"repuxa quando sento"`, `"parei aqui"`), chame `diagnosticar_prova_short` antes de alterar o molde.
   - Para ajustes (ex.: `"mais dois centímetros no comprimento, sem mudar o cós"`, ou `"gerar agora no nível intermediário"`), chame `revisar_short` com um novo ID, preservando a versão anterior.
   - Só marque `aprovado: true` em `registrar_prova_short` após prova física real no corpo.
