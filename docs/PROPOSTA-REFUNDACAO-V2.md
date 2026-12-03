# Costureira Lab 2.0 — Proposta de refundação arquitetural

2026-11-30. Documento de projeto, não implementação. Complementa e não substitui a Norma Geral de Engenharia e Validação Empírica e seu Anexo A (docs/NORMA-GERAL-ENGENHARIA-E-VALIDACAO.md). Aplicável a todas as roupas. Destinatários: agente programador Astra, Neon ou mantenedor equivalente.

## 1. Decisão de arquitetura

Reconstruir o núcleo de modelagem e validação sem descartar automaticamente infraestrutura funcional. Preservar v1 e resultados históricos em branch/tag de referência; realizar desenvolvimento em branch própria v2. Não chamar de versão estável antes dos critérios aplicáveis. Não usar V3 como molde-base correto: preservar como fixture de falha. A v2 deve admitir falha explícita, protótipo e hipótese não resolvida.  
A IA pesquisa, formula, compara e revisa; o motor determinístico calcula, valida e gera. A IA não pode introduzir coordenadas, coeficientes ou aprovações sem rastreabilidade. O humano valida confecção e vestibilidade real. Não existe garantia de caimento sem prova individual. Evitar dependência obrigatória de CLO 3D, abandonado pelo proprietário; manter Blender somente para didática quando útil. Manter execução local Windows/MCP para dados privados; pesquisa pública separada.

## 2. Inventário antes de alteração

Mapear entrypoints MCP/CLI, schemas, módulos de shorts, blusinha, vestido, funções de geometria, níveis, tecidos, máquina, fontes, prova, renderização PDF/SVG/HTML, testes, scripts build e exports. Ler arquivos e executar baseline em ambiente autorizado. Registrar falhas, cobertura, dependências e contratos atuais. Consultar a norma e anexo integralmente. Avaliar FreeSewing como biblioteca geométrica ou base de blocos, sem pressupor que dependência instalada significa uso de um método profissional nem que qualquer padrão externo é validado. Verificar licença, método e aplicabilidade. Preservar os exportadores úteis e adaptar interfaces, não reescrever por moda.

## 3. Núcleo de domínio e contratos

Estrutura sugerida (nomes podem ser adaptados com justificativa):  
- domain/: unidades, medidas anatômicas com landmarks, material, perfil de experiência, intenção estética, proveniência, incerteza e projeto.  
- methods/: biblioteca versionada de métodos/blocos construtivos, fórmulas com referência, domínio de validade e variantes por material/categoria.  
- garments/: adaptadores de categoria e construção, não motores isolados que repetem regras.  
- geometry/: primitivas, curvas, offsets, interseção, arco, seções, espelhamento e conversão de unidades.  
- solver/: resolução de restrições explícitas, alternativas, conflitos, parâmetros e ajuste local.  
- construction/: componentes, grafo de costuras, acesso, sequência de montagem, camadas, dobras e técnicas por operação.  
- tolerance/: margens técnicas, reservas do iniciante, propagação de erros e estratégias de recuperação.  
- audit/: auditor independente da geometria, anatomia, material, montagem, documentação e benchmark.  
- pedagogy/: operações elementares, explicações, máquina, diagramas, vídeo verificável, recuperação e checkpoints.  
- quality/: FMEA, gates, maturidade, evidências e regressões.  
- bench/: prova privada, hipóteses, revisão e registro histórico.  
- exporters/: PDF/SVG/HTML a partir do contrato final; Blender didático opcional.  
- interfaces/: MCP/CLI e migração compatível.

Contratos mínimos: BodyProfile, MaterialProfile, DesignIntent, MethodEvidence, PatternPiece, Edge, Seam, SeamTechnique, ReservePolicy, Operation, Risk, AuditFinding, GateResult, BenchCase, ProjectRevision. Unidades internas explícitas, preferencialmente mm; impedir ambiguidades de medidas retas/curvas. Cada dado possui origem, estado (medido, estimado, assumido), validade e versão. Usar schema com Zod ou equivalente. Persistir artefato intermediário versionado; exportadores não inventam geometria, margem nem ordem. Auditor tem algoritmo de medição independente do solver, embora ambos leiam as mesmas peças.

## 4. Modelagem baseada em métodos físicos

Para cada família: pesquisar fontes comparáveis e autorizadas; selecionar bloco e método documentados; traduzir passo a passo em regras declarativas e testes; reproduzir exemplo publicado lícito ou caso de calibração; comparar formas e dimensões; adaptar ao corpo, material e estilo. Não escolher constantes por conveniência visual. Quando método não for acessível, documentar lacuna e limitar status a experimento. Biblioteca de métodos inclui fonte, página/minutagem verificada, fórmula, unidade, hipótese, faixa de validade, finalidade física, variante e testes. Múltiplos métodos podem ser comparados, não misturados arbitrariamente.  
No solver, medidas anatômicas e passagem funcional têm prioridade sobre correspondência a peça de referência incompatível; preferências de estilo são objetivos flexíveis. Se conflito, explicar alternativas e bloquear em vez de deformar cintura/gancho. Usar curvas como representação de construção técnica, não como substituto de método. Exemplo histórico: profundidade do gancho calculada, mas não imposta, cintura deformada para cumprir arco de referência, afunilamento fixo sem justificativa demonstrada. Redesenhar bloco de shorts com dados adicionais necessários; não preservar proporções v1 por padrão.

## 5. Montagem como modelo computacional

SeamGraph: cada aresta possui peça, face, orientação, comprimento real, piques, margem técnica, reserva, correspondência, embebimento intencional e técnica. OperationGraph: pré-condições, estados de peças, faces em contato, camadas, acesso da máquina, direção, ferramentas, ação, inspeção e recuperação. A sequência é derivada/validada antes de gerar manual. Representar abertura, desviramento, fechamento de tubos e cruzamento de costuras. Não exigir simulador físico completo para verificar precedências, mas reconhecer limites do modelo. Aplicar a preferência por costura francesa do briefing às uniões compatíveis e validar as duas passadas, a margem e a linha final. Dimensionar reservas e alinhavo conforme a necessidade concreta de cada união. Cós, punhos, golas, reveles e demais componentes dependentes de medição real têm checkpoint antes do corte ou fechamento definitivo. Mostrar operação com as próprias peças do molde.

## 6. Qualidade como serviço obrigatório e não opção

Implementar norma e anexo como gates executáveis: evidência, entradas, geometria, anatomia, confecção, didática, prova. Status explícitos com findings e ações. Auditores independentes/revisão adversarial, FMEA, orçamento de tolerâncias, recuperação, maturidade por família e registro de bancada. Testes devem falhar se dado crítico ausente, geometria incompatível, reserva do iniciante não avaliada, manual ambíguo ou etapa irreversível antes de prova exigida. Não permitir que relatório seja aprovado só porque arquivo exportou ou teste unitário passou. Não aprovar fisicamente sem registro real.

## 7. Experiência de usuário e interface MCP

Separar operações públicas: pesquisar/selecionar método, coletar medidas, validar briefing, gerar protótipo, auditar, montar guia, registrar prova, diagnosticar, revisar e comparar versões. Nomes concretos a definir após inventário. Não exigir que usuário domine CAD, Blender ou terminal para usar fluxo normal. Mostrar claramente o que está pendente e o que pode ser feito agora. Perguntas focadas apenas nas medidas necessárias, com imagens explicativas. Oferecer acabamento por região e nível de experiência separado. Todo manual deve ensinar micro-operações, com estado inicial/final, posição sob sapatilha, mãos, orientação, erros e recuperação. Toda roupa destinada a iniciante possui política de reserva explícita por região. Usar Singer HD6805C como perfil verificável, não como dependência universal.  
Ajustes de bancada são comandos semânticos (ex.: aumentar folga traseira, ajustar cintura, reduzir barra), com diagnóstico e invariantes, não edição cega de coordenadas. Mostrar antes/depois e impactos. Fotos e medidas privadas nunca entram no repositório público, logs públicos ou fixtures.

O site de cada peça abre no guia de bancada da Norma Geral, com impressão do molde e sequência contínua de corte e montagem. O roteiro principal oferece a instrução e a margem junto ao desenho da etapa.

## 8. Plano de migração incremental

P0 — baseline e reprodução: congelar v1, auditar fontes e método, reproduzir falha histórica por fixture sintética; registrar testes existentes e falhas novas.  
P1 — contratos: unidades, evidência, medidas, material, projeto, peças, costuras, operações, margens/reservas e status. Testar serialização e invariantes. Separar adaptadores e exportadores.  
P2 — método piloto: refazer shorts de tecido plano a partir de bloco documentado, reconstruir relações entre profundidade, extensão, arco, quadril/coxa e cintura. Comparar com métodos reais. Validar auditor independente e solver antes de manual.  
P3 — confecção/ensino: grafo de montagem, técnicas por região, tolerância acumulada, reserva, ilustrações e validação literal por iniciante virtual; comparar métodos de costura em U, cós reto/curvo/integrado. Gerar protótipo e não liberar para corte definitivo sem gates.  
P4 — prova de bancada: executar com usuário, registrar falhas e revisão; não fabricar resultados. Corrigir sistema, não apenas SVG/PDF.  
P5 — migrar demais famílias uma a uma, com pesquisa própria, novos testes e maturidade específica. Proibir nova categoria sem contrato e gates. Retirar integração CLO obrigatória e referências obsoletas em README, skills, regras, CLI e UI durante migração; não apagar históricos.  
P6 — release candidata: CI, revisão adversarial, build local e smoke test MCP/CLI/PDF/SVG/HTML, documentação e rollback. A aprovação física é por peça/condições, não pela versão do software.

## 9. Entrega ao final de cada fase

Apresentar commit, diff, requisitos satisfeitos, fontes efetivamente consultadas, decisões e alternativas, testes executados e resultados reais, limitações, falhas abertas, status de gates e instruções de retomada. Não avançar ocultando falhas críticas. Testar propriedades: variar barra preserva gancho/cavas não relacionados; variar margem/reserva preserva linha nominal; todas as saídas concordam com contrato; trocar técnica atualiza consumo e manual; referência de tecido incompatível é detectada; operações irreversíveis exigem prova; auditor mede curvas e seções sem copiar alvo. Revisão independente de código e do manual. A decisão de substituir toda a infraestrutura, linguagem ou biblioteca exige evidência de benefício, não preferência do agente.

## 10. Resultado esperado

O sistema deve conseguir explicar a origem e a finalidade de cada forma, medir sua própria saída, detectar conflito com a vida real, oferecer alternativas construtivas, preservar material para recuperação e ensinar operações de forma reproduzível. Não há garantia de ausência absoluta de falhas; a meta é detectar e bloquear as que puder antes do corte e converter as restantes em aprendizado verificável. O Costureira Lab 2.0 será um sistema de engenharia da roupa, não apenas um desenhador de polígonos.

## 11. Acervo gratuito, métodos paramétricos existentes e política de custo zero

Requisito transversal para todas as categorias, não apenas shorts. Priorizar fontes gratuitas e código aberto, além dos livros já adquiridos pelo proprietário. Meta de R$ 0 em novas licenças de software, assinaturas de bibliotecas de moldes e APIs pagas. Não contratar, comprar ou ativar serviço pago sem autorização expressa. A meta não inclui tecido, confecção física, equipamento ou acesso à IA já contratado. Não contornar paywalls nem restrições de acesso. Não confundir acesso gratuito com licença aberta, nem uso privado como referência com autorização de redistribuição em repositório público.

### 11.1. Prioridade P0: FreeSewing

Consultar https://freesewing.eu/designs/ e https://github.com/freesewing/freesewing. O projeto atual já declara @freesewing/core 4.10.2; isso não comprova uso dos algoritmos de modelagem das peças. Inventariar quais módulos de design, blocos, medidas, opções, partes, funções de construção e testes são realmente disponíveis e compatíveis com a versão utilizada. Verificar licença de cada pacote e artefato na versão fixada; preservar avisos de autoria e licença MIT quando aplicável. Não presumir que conteúdos, fotografias ou documentação de terceiros tenham a mesma licença do código.  
Avaliar inicialmente Titan (bloco de calça), Ashley (shorts), Paco (calça de verão), Breanna (bloco de corpo), Sarah (bloco de saia) e demais designs pertinentes à categoria. Confirmar nomes, disponibilidade, finalidade e requisitos de medida no catálogo antes de adotar. São candidatos de pesquisa, não escolhas já validadas. Para cada família, comparar: (a) integrar design existente como dependência; (b) adaptar ou estender código licenciado; (c) implementar método de modelagem próprio documentado quando as alternativas existentes não se ajustarem. Preferir reaproveitamento comprovadamente adequado a reinvenção geométrica. Não misturar métodos incompatíveis, nem forçar um bloco de outro tipo de corpo, tecido ou finalidade. Criar adaptador para preservar contratos, margens, reservas de iniciante, exportadores e auditor independente. Fixar versões, registrar licença, commit, parâmetros, testes e modificações. A dependência não substitui prova física, análise de movimento ou revisão do manual.

### 11.2. Moldes gratuitos e referências independentes

- Marlene Mukai: https://marlenemukai.com.br/ — esquemas brasileiros de modelagem; selecionar construções equivalentes e verificar quais conteúdos são gratuitos.  
- Tiana's Closet: https://tianascloset.com/ — moldes gratuitos disponíveis em PDF e instruções; comparar formas, medidas, tamanhos e montagem.  
- Mood Sewciety: https://blog.moodfabrics.com/ — pesquisar moldes e tutoriais gratuitos por categoria.  
- Commercial Pattern Archive: https://copa.apps.uri.edu/ — acervo de moldes comerciais históricos, desenhos e registros; usar conforme disponibilidade e direitos, sem presumir que todo registro contém molde imprimível ou licença livre.  
- Antique Pattern Library: https://antiquepatternlibrary.org/pub/ — literatura histórica e publicações artesanais; verificar relevância, domínio público e termos por documento.  
- YouTube: https://www.youtube.com/ — demonstrações públicas de modelistas e costureiras, priorizando traçado, corte, montagem, prova, correção e roupa concluída. Analisar trechos efetivamente acessíveis e registrar minutagem; não inferir execução apenas pelo título ou descrição. Não exigir API paga para pesquisa; usar acesso público autorizado e não automatizar downloads em desacordo com termos.  
- Acervo de livros já disponível no ambiente privado do proprietário: Aldrich, Armstrong, Palmer/Pletsch, Veblen, Shaeffer, Reader's Digest e outras obras existentes. Inventariar edições reais e acesso autorizado. Considerar, quando houver acesso legítimo sem custo adicional, métodos Müller & Sohn, ESMOD, Teresa Gilewska e outras escolas profissionais. Não presumir que essas obras estejam no acervo nem que sejam gratuitas.  
- Blender: https://www.blender.org/ — opcional para demonstrações didáticas locais de montagem; não utilizar como certificação de vestibilidade nem restabelecer dependência obrigatória de CLO 3D.

### 11.3. Processo obrigatório de pesquisa e incorporação

Para cada categoria e variante, pesquisar primeiro os blocos paramétricos disponíveis, métodos profissionais e moldes reais equivalentes. Escolher um método principal fundamentado e usar outras fontes independentes como benchmark, sem combinar fórmulas por conveniência. Exigir ficha de evidência por método: URL, autor, licença/termos, versão ou edição, página/minutagem realmente consultada, construção, medidas exigidas, tecido, domínio de validade, etapas e testes. Quando permitido, comparar contornos e dimensões em unidades normalizadas, alinhando landmarks anatômicos, linhas nominais (sem confundir margens de corte), tamanho, folga, fio, postura e estilo. Diferença significativa exige investigação, não cópia automática. Reproduzir exemplos técnicos lícitos ou fixtures sintéticas, conferir o resultado independentemente, comparar com peças realmente confeccionadas e documentar divergências. Se uma fonte não puder ser acessada ou a licença for incerta, marcar pendência; não inventar conteúdo, fórmula ou autorização.  
No piloto de shorts de tecido plano, avaliar Titan/Ashley/Paco conforme construção, confrontar com método de Aldrich e esquemas de Marlene Mukai, moldes de Tiana's Closet ou Mood e demonstrações de confecção reais; selecionar a base apropriada mediante evidência. Repetir o procedimento em blusas, vestidos, saias, calças, mangas, golas, casacos e todas as famílias futuras. Incluir provas individuais, reserva técnica por região, tolerâncias e instruções de micro-operações, mesmo quando um design externo já oferecer seu próprio manual.

### 11.4. Licenciamento, armazenamento e critérios de aceitação

Manter catálogo versionado de fontes e evidências, com campos sourceId, url, accessDate, license, licenseVerified, usageScope, attribution, version, category, construction, evidenceType, limitations e sourceReviewStatus. Separar código reutilizável sob licença compatível, referência apenas consultada e conteúdo privado do usuário. Moldes gratuitos de terceiros, livros, imagens e vídeos não devem ser republicados integralmente no GitHub apenas por estarem disponíveis sem pagamento. Armazenar referências públicas por metadados e links quando necessário; manter livros e moldes privados autorizados fora do repositório público. Não publicar medidas ou fotografias pessoais. Respeitar atribuição, copyright, termos e licenças de dependências. Para materiais incertos, não redistribuir.  
Aceitação: auditoria do uso real do FreeSewing, decisão fundamentada de reaproveitar ou não por família, catálogo de fontes e licenças, método principal documentado, benchmark independente e testes de geometria/construtibilidade, todas as proteções da Norma Geral e Anexo A, ausência de dependência paga obrigatória. CI deve verificar proveniência e documentação dos métodos; aprovação física continua condicionada à prova real. O custo zero não autoriza comprometer segurança, fundamentação ou qualidade: se a evidência gratuita for insuficiente, declarar limitação e bloquear aprovação em vez de improvisar.
