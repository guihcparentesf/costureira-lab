import { escreverBancada } from './guia-bancada-base.mjs';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { z } from 'zod';
import { AVISO_SHORT_FRANCESA, CONFERENCIA_SHORT_FRANCESA, PROVA_SHORT_SIMPLES, SHORT_FRANCESA_DIRETA } from './v2/construction/shorts-operations.mjs';
import { FONTES_TECNICAS_SHORT } from './fontes-tecnicas.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE, QUANDO_ALINHAVAR } from './maquina.mjs';
import { NIVEIS, normalizarNivel } from './niveis.mjs';
import { imprimirGuiaShort, imprimirMoldeShort } from './pdf-short.mjs';
import { AVISO_DEMO_SHORT, CONSTRUCOES_COS, medidasShort, modelarShort, STATUS_CONFERIDO_SHORT } from './short.mjs';
import { paginaDeBancadaShort } from './guia-bancada-short.mjs';
import { diagnosticarProvaUnificado } from './v2/pedagogy/diagnostico-diferencial.mjs';
import { benchmarkFormasReaisShortSvg,
  comparacaoShortSvg,
  desenhoTecnicoShortSvg,
  moldeVetorialShortSvg,
  ondeMedirShortSvg,
  planoDeCorteShortSvg,
} from './svg-short.mjs';
import { EXPERIENCIAS } from './v2/domain/contracts.mjs';

export const pedidoShort = z.object({
  id: idVersao,
  medidas: medidasShort.optional().describe('Quando ausente, usa as medidas salvas em privado/short.json.'),
}).strict();

const nivelAjusteSchema = z.preprocess(normalizarNivel, z.enum(NIVEIS).optional());

export const revisaoShortSchema = z.object({
  anterior: idVersao,
  nova: idVersao,
  ajustes: z.object({
    acrescimoLateralCm: z.number().finite().min(-12).max(15).optional(),
    deltaComprimentoCm: z.number().finite().min(-12).max(15).optional(),
    comprimentoLateralDesejadoCm: z.number().finite().min(20).max(65).optional(),
    entrepernaPijamaCm: z.number().finite().min(4).max(40).optional(),
    folgaQuadrilCm: z.number().finite().min(6).max(30).optional(),
    folgaCoxaCm: z.number().finite().min(6).max(30).optional(),
    folgaDinamicaSentarCm: z.number().finite().min(1.8).max(5).optional(),
    ganchoCostasPijamaCm: z.number().finite().min(18).max(75).optional(),
    ganchoFrentePijamaCm: z.number().finite().min(16).max(65).optional(),
    larguraElasticoCm: z.number().finite().min(1).max(8).optional(),
    folgaAberturaCm: z.number().finite().min(5).max(22).optional(),
    construcaoCos: z.enum(CONSTRUCOES_COS).optional(),
    experiencia: z.enum(EXPERIENCIAS).optional(),
    nivel: nivelAjusteSchema,
  }).strict(),
  preservarCos: z.boolean().default(true),
  pedido: z.string().trim().min(1).max(2000),
}).strict();

export const diagnosticoShortSchema = z.object({
  id: idVersao,
  relato: z.string().trim().min(1).max(2000),
  etapaAtual: z.string().trim().max(200).optional(),
}).strict();

export const registroProvaShortSchema = z.object({
  id: idVersao,
  data: z.string().date(),
  tecido: z.string().trim().min(1).max(300),
  relato: z.string().trim().min(1).max(2000),
  aprovado: z.boolean().default(false),
}).strict();

const execFileAsync = promisify(execFile);
const scriptPngsMedicao = fileURLToPath(new URL('../assets/avatar/gerar_pngs_medicao.py', import.meta.url));
const pythonFallback = path.join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'python', 'python.exe');

async function resolverPython() {
  if (process.env.COSTUREIRA_PYTHON && await access(process.env.COSTUREIRA_PYTHON).then(() => true, () => false)) {
    return process.env.COSTUREIRA_PYTHON;
  }
  try {
    await execFileAsync('python', ['--version'], { windowsHide: true });
    return 'python';
  } catch {}
  if (await access(pythonFallback).then(() => true, () => false)) return pythonFallback;
  return 'python';
}

async function gerarPngsMedicaoShort(pastaBriefing, id, modelo) {
  await mkdir(pastaBriefing, { recursive: true });
  const arquivoDados = path.join(pastaBriefing, '_dados-medicao.tmp.json');
  await writeFile(arquivoDados, JSON.stringify({
    id,
    nivelRotulo: modelo.medidas.nivelRotulo,
    entradas: modelo.entradas,
    medidas: modelo.medidas,
  }, null, 2), 'utf8');
  try {
    const py = await resolverPython();
    await execFileAsync(py, [scriptPngsMedicao, '--dados', arquivoDados, '--saida', pastaBriefing], { windowsHide: true });
  } finally {
    await rm(arquivoDados, { force: true }).catch(() => {});
  }
  return {
    pasta: pastaBriefing,
    emPe: path.join(pastaBriefing, '01-onde-medir-em-pe.png'),
    ganchoSentada: path.join(pastaBriefing, '02-onde-medir-gancho-sentada.png'),
  };
}

const pastaShort = (raiz, id) => path.join(raiz, 'output', 'shorts', 'v-' + idVersao.parse(id).toLowerCase());
const hash = x => createHash('sha256').update(JSON.stringify(x)).digest('hex');
const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

async function lerJson(arquivo) {
  const conteudo = await readFile(arquivo, 'utf8');
  return JSON.parse(conteudo.replace(/^\uFEFF/, ''));
}

function construirKitProvaMd(id, modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const sep = modelo.separacaoMedidas;
  const enc = modelo.encaixeTecido;
  const bp = modelo.briefingPreditivo;
  const pre = bp.preLavagem;
  const pred = bp.preditivaMatematica;
  const maq = bp.regulagemMaquina;
  const usaFrancesa = m.nivel !== 'iniciante';
  const status = e.demo
    ? `**${AVISO_DEMO_SHORT}** (há parâmetros provisórios/fictícios para demonstração)`
    : `**${STATUS_CONFERIDO_SHORT}** (ainda não aprovado em prova física)`;
  const margensResumo = m.nivel === 'avancado'
    ? '1,5 cm laterais/entrepernas (Costura Francesa) e gancho (Viés Hong Kong); 1,0 cm cintura (Cós Embutido); 2,0 cm barra dupla'
    : m.nivel === 'intermediario'
      ? '1,5 cm laterais/entrepernas (Costura Francesa); 1,0 cm gancho e cintura; 2,0 cm barra dupla'
      : '1,0 cm em todas as costuras; 2,0 cm na barra';
  const linhaVies = m.viesHongKongGancho
    ? `- **Viés Hong Kong (gancho em U)**: ${m.viesHongKongGancho.quantidadeTiras} tiras de ${fmt(m.viesHongKongGancho.larguraCorteCm)} × ${m.viesHongKongGancho.comprimentoCadaTiraCm} cm cortadas a ${m.viesHongKongGancho.orientacao}`
    : null;
  const linhaRef = sep.referenciaRoupaCm.usadaComoEstilo
    ? `- **Peça de referência (estilo apenas)**: lateral total ${fmt(sep.referenciaRoupaCm.lateralTotalCm)} cm | entreperna ref. ${fmt(sep.referenciaRoupaCm.entrepernaCm)} cm (gancho recalculado pelo bloco tecido plano v2)`
    : '- **Peça de referência**: não utilizada (bloco anatômico tecido plano v2 + benchmark FreeSewing)';

  const gatesLinhas = (modelo.qualidade?.gates ?? []).map(g =>
    `| \`${g.id}\` | **${g.status}** | ${g.resumo} |`,
  );
  const cosResumoLinha = m.construcaoCos === 'cos_integrado'
    ? 'Cós Integrado dobrado no próprio corpo (sem tira separada)'
    : `1 tira cós ${fmt(m.comprimentoTiraCosCm)} × ${fmt(m.larguraTiraCosCm)} cm (inclui +${fmt(m.reservaComprimentoTiraCosCm ?? 0)} cm de reserva!)`;

  return [
    `# Briefing & Kit de Prova · Short \`${id}\``,
    '',
    `Estado atual: ${status}`,
    `Nível: **${m.nivelRotulo}**`,
    `Tecido previsto: ${e.tecido}`,
    '',
    '## 1. Briefing — Passo 1: Reconferência das Medidas no Corpo (veja os PNGs)',
    'Antes de mexer no tecido, pegue a fita métrica e confira estes 4 pontos exatos usando as imagens desta pasta:',
    '- ![Onde medir em pé](briefing/01-onde-medir-em-pe.png)',
    '- ![Como medir a altura do gancho sentada](briefing/02-onde-medir-gancho-sentada.png)',
    '',
    '| Medida do Corpo | Valor Registrado | Onde passar a fita | Atenção anti-erro |',
    '|---|---:|---|---|',
    ...bp.reconferenciaMedidas.itens.map(
      it => `| **${it.nome}** | **${fmt(it.valorCm)} cm** | ${it.ondeMedir} | ${it.cuidado} |`,
    ),
    '',
    '## 2. Briefing — Passo 2: Pré-Lavagem Obrigatória & Preditiva de Encolhimento',
    `- **Status da pré-lavagem:** **${pre.tecidoPreLavado ? 'LIBERADO (tecido já pré-lavado)' : 'PRE-LAVAR ANTES DE CORTAR'}** · Gravidade de encolhimento: **${pre.gravidade}** (${pre.faixaEncolhimentoComprimentoPct[0]}% a ${pre.faixaEncolhimentoComprimentoPct[1]}% no comprimento)`,
    `- **Como pré-lavar agora (${maq.tecidoNome}):** ${pre.instrucao}`,
    `- **Análise preditiva de encolhimento:** ${pre.resumoPreditivo}`,
    `  - Comprimento lateral (\`${fmt(m.lateralProntaCm)} cm\`): risco de encolher **${fmt(pre.impactoSemPreLavar.perdaComprimentoLateralCm[0])} a ${fmt(pre.impactoSemPreLavar.perdaComprimentoLateralCm[1])} cm** se não pré-lavar.`,
    `  - Altura até o gancho (\`${fmt(m.alturaNoPapelAteGanchoCm)} cm\`): risco de encolher **${fmt(pre.impactoSemPreLavar.perdaAlturaGanchoCm[0])} a ${fmt(pre.impactoSemPreLavar.perdaAlturaGanchoCm[1])} cm** se não pré-lavar.`,
    `  - Largura do quadril (\`${fmt(m.quadrilMoldeCm)} cm\`): risco de estreitar **${fmt(pre.impactoSemPreLavar.perdaQuadrilCm[0])} a ${fmt(pre.impactoSemPreLavar.perdaQuadrilCm[1])} cm** se não pré-lavar.`,
    '',
    '## 3. Briefing — Passo 3: Auditoria Matemática (0,00 mm), Preditiva de Caimento & Regulagem da Máquina',
    '| Junção / Verificação | Medida A / Resultado | Medida B / Meta | Desvio / Status |',
    '|---|---:|---:|---|',
    ...pred.paresCosturas.map(
      p => `| ${p.junção} | ${fmt(Math.round(p.mmA * 10) / 10)} mm | ${fmt(Math.round(p.mmB * 10) / 10)} mm | desvio ${fmt(Math.round(p.desvioMm * 1000) / 1000)} mm |`,
    ),
    `| Encontro na Cruz do Gancho (*Truing*) | Frente ${fmt(pred.truingGancho.anguloBicoFrenteGraus)}° + Costas ${fmt(pred.truingGancho.anguloBicoCostasGraus)}° | \`${fmt(pred.truingGancho.somaNoEncontroGraus)}°\` (alvo 180°) | ${pred.truingGancho.conforme ? 'Curva contínua' : 'Revisar'} |`,
    '',
    `- **Passagem no quadril sem zíper:** abertura ${fmt(pred.vestibilidadeQuadril.aberturaTecidoCm)} cm sobre quadril de ${fmt(pred.vestibilidadeQuadril.quadrilCorpoCm)} cm (**+${fmt(pred.vestibilidadeQuadril.passagemSemZiperCm)} cm** · mínimo recomendado ${fmt(pred.vestibilidadeQuadril.minimoRecomendadoCm)} cm · **${pred.vestibilidadeQuadril.status}**).`,
    `- **Franzimento da cintura:** +${fmt(pred.franzimentoCintura.tecidoParaFranzirCm)} cm para franzir (razão **${fmt(pred.franzimentoCintura.razao)}x** / +${pred.franzimentoCintura.percentualExtra}% · limite do tecido ${fmt(pred.franzimentoCintura.limiteTecido)}x · **${pred.franzimentoCintura.status}**).`,
    `- **Reserva para sentar:** costas ${fmt(pred.reservaSentada.elevacaoTraseiraCm)} cm mais comprida no gancho que a frente (**${pred.reservaSentada.status}** — acompanha ao sentar).`,
    `- **Índice anti-subida ao caminhar:** entreperna de **${fmt(pred.antiSubidaCaminhada.entrepernaCm)} cm** com folga na coxa de **+${fmt(pred.antiSubidaCaminhada.folgaCoxaCm)} cm** (**${pred.antiSubidaCaminhada.status}**).`,
    `- **Regulagem na ${maq.modeloMaquina || 'Singer Heavy Duty HD6805 / HD6805C'} (${maq.tecidoNome}):** Agulha **${maq.agulha}** · Ponto **${maq.pontoMaquinaMm}** · Linha **${maq.linha}** · Tensão **${maq.tensao || '3–5 (começar no 4)'}** · Pressão **${maq.pressaoCalcador || '2 (aliviar leve na viscose)'}**`,
    `- **Teclas HD6805C (Menu 1 · Sapatilha T):** **Tecla 1** (Ponto Reto Central para costuras a 1 cm) · **Tecla 6** (Zigue-Zague 3 Pontinhos, larg. 4,0–4,5 mm / comp. 1,0 mm — recomendado para acabar margens da viscose sem enrolar) · **Tecla 5** (Zigue-Zague clássico e caixa+X do elástico) · **Tecla 3** (Ponto Reto Triplo opcional p/ reforço no gancho) · **Reforço:** ${maq.reforcoGancho}`,
    '- **Macetes de Alfinete & Condução:** espete alfinetes **perpendiculares** com a cabeça para fora (tire 1 cm antes da agulha); trave pontas e **piques com piques** primeiro (marcando a giz na viscose); deixe **15–20 cm de linha para trás** ao iniciar; cole **fita crepe a 1,0 cm na chapa** como guia e use o **Botão 11 (Agulha Embaixo)** nas curvas.',
    `- **Corte & Ferro:** ${maq.dicaCorte} | ${maq.dicaFerro}`,
    '',
    '### Quando Alinhavar (Máquina 4,0 mm vs. Mão)',
    `> ${QUANDO_ALINHAVAR.resumoRegraDeOuro}`,
    '',
    `- **${QUANDO_ALINHAVAR.modos.maquina.titulo}:** ${QUANDO_ALINHAVAR.modos.maquina.regulagem} (${QUANDO_ALINHAVAR.modos.maquina.comoDesmanchar})`,
    `- **${QUANDO_ALINHAVAR.modos.mao.titulo}:** ${QUANDO_ALINHAVAR.modos.mao.regulagem} (${QUANDO_ALINHAVAR.modos.mao.comoDesmanchar})`,
    '',
    '| Ocasião | Modo | Como fazer na prática | Por que evita retrabalho |',
    '|---|---|---|---|',
    ...QUANDO_ALINHAVAR.ocasioes.map(
      o => `| **${o.ocasiao}** | ${o.modo === 'maquina' ? 'Máquina (4,0 mm)' : 'À mão'} | ${o.regulagem} | ${o.porQueImporta} |`,
    ),
    '',
    '### Distância Real da Agulha à Borda na Chapa (HD6805C — Prova vs. Pós-Aparo)',
    '| Região | Prova c/ Reserva (Estágio 2) | Pós-Aparo G7 (Estágio 3) | Ponto & Orientação na Chapa |',
    '|---|---:|---:|---|',
    ...(modelo.guiaAgulhaPorRegiao ?? []).map(
      g => `| **${g.regiao}** | **${fmt(g.distanciaBordaNaProvaCm)} cm** | ${fmt(g.distanciaBordaPosAparoCm)} cm | ${g.notaChapa} |`,
    ),
    '',
    '### Validação Progressiva & Checklist de Treino em Retalho (15 × 15 cm)',
    ...(modelo.planoValidacaoProgressiva?.exigeToile ? ['- **ALERTA DE TECIDO DE RISCO ALTO:** faça primeiro uma *toile* / peça piloto em tecido barato antes de cortar o tecido definitivo!'] : []),
    ...(modelo.planoValidacaoProgressiva?.dicaAcabamentoTecidoFino ? [`- **Dica para tecido fluido:** ${modelo.planoValidacaoProgressiva.dicaAcabamentoTecidoFino}`] : []),
    ...(modelo.planoValidacaoProgressiva?.checklistRetalho ?? []).map(
      c => `- [ ] **${c.titulo}:** ${c.comoFazer} *(Critério OK: ${c.criterioOk})*`,
    ),
    '',
    '## 4. Arquivos, Separação de Medidas e Encaixe no Tecido',
    '- `briefing/01-onde-medir-em-pe.png` e `briefing/02-onde-medir-gancho-sentada.png`: imagens de conferência das medidas no corpo.',
    '- `01-molde-short-a4.pdf`: molde A4 1:1 com calibração `5 × 5 cm` na página 1 e margens do nível escolhido.',
    '- `02-guia-ilustrado-short.pdf`: manual ilustrado em 8 páginas adaptado ao nível.',
    '- `06-plano-de-corte-short.svg`: mapa de encaixe econômico sobre o tecido com ourelas, reservas de segurança e consumo estimado.',
    '- `07-benchmark-formas-reais.svg`: sobreposição visual do molde sobre FreeSewing Titan/Paco v4.10.2 (MIT) e métricas Aldrich.',
    '- `site/index.html`: bancada offline completa no navegador (`1. Briefing & Preditiva` + `2. Costura Passo a Passo`).',
    '',
    '### Portões de Liberação Fail-Closed (G0–G7) & Maturidade',
    `- **Maturidade desta construção**: **${modelo.qualidade?.maturidade?.nivel ?? 'M3'}** — ${modelo.qualidade?.maturidade?.descricao ?? ''}`,
    '',
    '| Portão | Status | Resumo |',
    '|---|---|---|',
    ...gatesLinhas,
    '',
    '### Separação de medidas (cm)',
    `- **Corpo**: cintura ${fmt(sep.corpoCm.cinturaCm)} | quadril ${fmt(sep.corpoCm.quadrilCm)} | coxa ${fmt(sep.corpoCm.coxaCm)} | gancho sentada (vertical até o assento) ${fmt(sep.corpoCm.alturaGanchoSentadaCm)}`,
    linhaRef,
    `- **Folgas aplicadas**: quadril +${fmt(sep.folgasCm.folgaQuadrilCm)} | coxa +${fmt(sep.folgasCm.folgaCoxaCm)} | passagem no quadril +${fmt(sep.folgasCm.folgaAberturaSobreQuadrilCm)} (${sep.folgasCm.passaPeloQuadril ? 'adequada' : 'REVISAR'}) | franzido cintura ${fmt(sep.folgasCm.tecidoParaFranzirNaCinturaCm)}`,
    `- **Peça pronta prevista**: lateral ${fmt(m.lateralProntaCm)} | abaixo do cós ${fmt(m.lateralAbaixoDoCosCm)} | cós útil ${fmt(m.cosUtilCm)} | abertura cós s/ elástico ${fmt(m.aberturaAntesDoElasticoCm)} | boca perna ${fmt(m.bocaPernaCm)}`,
    `- **Corte com reservas (${m.experiencia})**: 2 Frentes espelho + 2 Costas espelho (Lat ${fmt(m.margemLateralCm)} cm, Ent ${fmt(m.margemEntrepernaCm)} cm, Gancho ${fmt(m.margemGanchoCm)} cm, Barra ${fmt(m.barraCm)} cm) + ${cosResumoLinha}`,
    ...(linhaVies ? [linhaVies] : []),
    `- **Elástico (separado para prova)**: largura ${fmt(e.larguraElasticoCm)} cm; começar com ${fmt(sep.corteCm.elasticoSeparado.pontoDePartidaProvaCm)} cm provisórios e ajustar no corpo antes de cortar`,
    '',
    '### Encaixe no tecido',
    `- Largura útil considerada: **${fmt(enc.larguraUtilCm)} cm** (${enc.larguraConfirmada ? 'confirmada' : 'estimada — confirmar entre ourelas'})`,
    `- Disposição: ${enc.disposicao}`,
    `- Consumo mínimo estimado: **${enc.consumoMinimoComMargemCm} cm**`,
    '',
    '## 5. Montagem e prova no corpo',
    '1. Imprima só a página 1 de `01-molde-short-a4.pdf` em A4 (100%) e meça o quadrado de 5 × 5 cm nos dois eixos.',
    usaFrancesa
      ? '2. **Francesa nas pernas:** ' + AVISO_SHORT_FRANCESA + ' ' + CONFERENCIA_SHORT_FRANCESA + ' ' + SHORT_FRANCESA_DIRETA
      : '2. **Montagem direta:** ' + PROVA_SHORT_SIMPLES,
    '3. **Antes do cós definitivo:** vista para conferir a passagem pelo quadril. Caminhe e sente. Veja se a coxa e o gancho deixam você se mover. Dobre a barra no espelho e prenda com alfinetes de segurança fechados se precisar.',
    usaFrancesa
      ? '4. As francesas das pernas já estão fechadas. Se faltar largura, anote o trecho para revisar o molde. Acabe a borda do gancho depois de conferir o conforto.'
      : '4. Quando a prova estiver confortável, apare só o excesso e chuleie. Se a costura serviu na prova, deixe esses mesmos pontos na peça.',
    `5. **Cós e elástico:** ${cosResumoLinha}. Siga a montagem da variante no guia. Prove a fita sobreposta antes de cortar o elástico e fechar o vão. Confirme a altura da barra com o cós pronto.`,
    '',
    'Veja os desenhos e as demonstrações disponíveis no [guia de bancada](site/index.html).',
    '',
    '## 6. Referências bibliográficas verificadas (referencias/livros/)',
    ...(modelo.fontesTecnicas ?? FONTES_TECNICAS_SHORT).map(
      f => `- **${f.autor} — *${f.titulo}*** (${f.edicao}), ${f.paginasLivro} (${f.paginasPdf}): ${f.aplicacao}`,
    ),
    '',
  ].join('\n');
}

export async function gerarShort(raiz, pedido) {
  const { id, medidas } = pedidoShort.parse(pedido);
  const arquivoPrivado = path.join(raiz, 'privado', 'short.json');
  const entradas = medidas ?? await lerJson(arquivoPrivado).catch(err => {
    if (err.code === 'ENOENT') throw new Error('Preencha privado/short.json ou forneça as medidas na chamada.');
    throw err;
  });
  const modelo = modelarShort(entradas);
  if (!modelo.qualidade?.gatesTecnicosOk) {
    const falhas = (modelo.qualidade?.gates ?? [])
      .filter(g => g.status === 'FAIL')
      .flatMap(g => g.bloqueios.length ? g.bloqueios : [g.resumo]);
    throw new Error(`Geração bloqueada pelos portões de engenharia (fail-closed): ${falhas.join(' | ')}`);
  }
  const destino = pastaShort(raiz, id);
  const nomeMolde = '01-molde-short-a4.pdf';
  const nomeGuia = '02-guia-ilustrado-short.pdf';
  const nomeTecnico = '03-desenho-tecnico-short.svg';
  const nomeVetorial = '04-molde-vetorial-short.svg';
  const nomeOndeMedir = '05-onde-medir-short.svg';
  const nomePlanoCorte = '06-plano-de-corte-short.svg';
  const nomeBenchmark = '07-benchmark-formas-reais.svg';

  return publicar(destino, async pasta => {
    const [folhas, guiaInfo, pngsTemp] = await Promise.all([
      imprimirMoldeShort(path.join(pasta, nomeMolde), id, modelo),
      imprimirGuiaShort(path.join(pasta, nomeGuia), id, modelo),
      gerarPngsMedicaoShort(path.join(pasta, 'briefing'), id, modelo),
    ]);
    const pastaSite = path.join(pasta, 'site');
    await mkdir(pastaSite, { recursive: true });
    const htmlSite = paginaDeBancadaShort({
      id,
      modelo,
      briefingPngs: {
        emPe: '../briefing/01-onde-medir-em-pe.png',
        ganchoSentada: '../briefing/02-onde-medir-gancho-sentada.png',
      },
      arquivosExtras: {
        guiaPdf: '../' + nomeGuia,
        svgTecnico: '../' + nomeTecnico,
        svgCorte: '../' + nomePlanoCorte,
        svgBenchmark: '../' + nomeBenchmark,
        kitProva: '../kit-de-prova.md',
      },
    });
    await Promise.all([
      escreverBancada(pastaSite, htmlSite),
      writeFile(path.join(pasta, nomeTecnico), desenhoTecnicoShortSvg(modelo, id), 'utf8'),
      writeFile(path.join(pasta, nomeVetorial), moldeVetorialShortSvg(modelo, id), 'utf8'),
      writeFile(path.join(pasta, nomeOndeMedir), ondeMedirShortSvg(modelo), 'utf8'),
      writeFile(path.join(pasta, nomePlanoCorte), planoDeCorteShortSvg(modelo, id), 'utf8'),
      writeFile(path.join(pasta, nomeBenchmark), benchmarkFormasReaisShortSvg(modelo, id), 'utf8'),
      writeFile(path.join(pasta, 'geometria.json'), JSON.stringify({
        schemaVersion: '2.0.0',
        unidade: 'mm',
        nivel: modelo.medidas.nivel,
        experiencia: modelo.medidas.experiencia,
        construcaoCos: modelo.medidas.construcaoCos,
        perfilTecido: modelo.perfilTecido,
        pecas: modelo.pecas,
        mapaCosturas: modelo.mapaCosturas,
        operationGraph: modelo.operationGraph,
        ordemMontagem: modelo.ordemMontagem,
        acabamentos: modelo.acabamentos,
        politicasReserva: modelo.politicasReserva,
      }, null, 2) + '\n', 'utf8'),
      writeFile(path.join(pasta, 'kit-de-prova.md'), construirKitProvaMd(id, modelo), 'utf8'),
    ]);

    const totalFolhas = 1 + folhas.reduce((n, g) => n + g.paginas.length, 0);
    const registro = {
      schemaVersion: '2.0.0',
      id,
      modelo: 'short-tecido-plano-cos-elastico',
      nivel: modelo.medidas.nivel,
      experiencia: modelo.medidas.experiencia,
      construcaoCos: modelo.medidas.construcaoCos,
      demo: Boolean(modelo.entradas.demo),
      statusMolde: modelo.statusMolde,
      provaFisica: 'pendente',
      geometriaSha256: hash(modelo.pecas),
      entradas: modelo.entradas,
      perfilTecido: modelo.perfilTecido,
      medidas: modelo.medidas,
      separacaoMedidas: modelo.separacaoMedidas,
      politicasReserva: modelo.politicasReserva,
      comparativoConstrucaoCos: modelo.comparativoConstrucaoCos,
      briefingPreditivo: modelo.briefingPreditivo,
      mapaCosturas: modelo.mapaCosturas,
      operationGraph: modelo.operationGraph,
      ordemMontagem: modelo.ordemMontagem,
      acabamentos: modelo.acabamentos,
      encaixeTecido: modelo.encaixeTecido,
      estimativas: modelo.estimativas,
      auditoria: modelo.auditoria,
      auditoriaDidatica: modelo.auditoriaDidatica,
      fmea: modelo.fmea,
      qualidade: modelo.qualidade,
      conflitosEntrada: modelo.conflitosEntrada,
      benchmarkResumo: modelo.benchmarkFreeSewing?.resumoComparativo ?? null,
      folhas,
      totalPaginasGuia: guiaInfo.totalPaginasGuia,
    };
    await writeFile(path.join(pasta, 'registro.json'), JSON.stringify(registro, null, 2) + '\n', 'utf8');
    return {
      id,
      schemaVersion: '2.0.0',
      nivel: modelo.medidas.nivel,
      nivelRotulo: modelo.medidas.nivelRotulo,
      experiencia: modelo.medidas.experiencia,
      construcaoCos: modelo.medidas.construcaoCos,
      statusMolde: modelo.statusMolde,
      demo: registro.demo,
      moldeA4: path.join(destino, nomeMolde),
      guia: path.join(destino, nomeGuia),
      siteHtml: path.join(destino, 'site', 'index.html'),
      desenhoTecnicoSvg: path.join(destino, nomeTecnico),
      moldeVetorialSvg: path.join(destino, nomeVetorial),
      ondeMedirSvg: path.join(destino, nomeOndeMedir),
      planoDeCorteSvg: path.join(destino, nomePlanoCorte),
      benchmarkFormasReaisSvg: path.join(destino, nomeBenchmark),
      briefingPngs: {
        pasta: path.join(destino, 'briefing'),
        emPe: path.join(destino, 'briefing', path.basename(pngsTemp.emPe)),
        ganchoSentada: path.join(destino, 'briefing', path.basename(pngsTemp.ganchoSentada)),
      },
      geometria: path.join(destino, 'geometria.json'),
      kitDeProva: path.join(destino, 'kit-de-prova.md'),
      registro: path.join(destino, 'registro.json'),
      clo: null,
      perfilTecido: modelo.perfilTecido,
      briefingPreditivo: modelo.briefingPreditivo,
      qualidade: modelo.qualidade,
      comparativoConstrucaoCos: modelo.comparativoConstrucaoCos,
      totalFolhas,
      totalPaginasGuia: guiaInfo.totalPaginasGuia,
      paginaCalibracao: 1,
      medidas: registro.medidas,
      estimativas: registro.estimativas,
      auditoria: registro.auditoria,
      encaixeTecido: registro.encaixeTecido,
      provaFisica: registro.provaFisica,
    };
  });
}

export async function gerarShortDeArquivo(raiz, id, arquivo, overrides = {}) {
  const temOverrides = overrides.nivel !== undefined || overrides.tecido !== undefined;
  let medidas = arquivo ? await lerJson(arquivo) : undefined;
  if (temOverrides) {
    const base = medidas ?? await lerJson(path.join(raiz, 'privado', 'short.json')).catch(err => {
      if (err.code === 'ENOENT') throw new Error('Preencha privado/short.json ou forneça as medidas na chamada.');
      throw err;
    });
    medidas = { ...base };
    if (overrides.nivel !== undefined) {
      medidas.nivel = overrides.nivel;
      delete medidas.acabamentoInterno;
    }
    if (overrides.tecido !== undefined) {
      medidas.tecido = overrides.tecido;
    }
  }
  return gerarShort(raiz, { id, medidas });
}

export async function revisarShort(raiz, args) {
  const { anterior, nova, ajustes, preservarCos, pedido } = revisaoShortSchema.parse(args);
  const regAnterior = await lerJson(path.join(pastaShort(raiz, anterior), 'registro.json'));
  const modeloAnterior = modelarShort(regAnterior.entradas);
  const entradasNovas = { ...regAnterior.entradas };

  if (ajustes.deltaComprimentoCm !== undefined) {
    entradasNovas.acrescimoLateralCm = (entradasNovas.acrescimoLateralCm ?? 0) + ajustes.deltaComprimentoCm;
  }
  if (ajustes.nivel !== undefined) {
    entradasNovas.nivel = ajustes.nivel;
    delete entradasNovas.acabamentoInterno;
  }
  for (const campo of [
    'acrescimoLateralCm', 'comprimentoLateralDesejadoCm', 'entrepernaPijamaCm', 'folgaQuadrilCm', 'folgaCoxaCm',
    'folgaDinamicaSentarCm', 'ganchoCostasPijamaCm', 'ganchoFrentePijamaCm', 'larguraElasticoCm', 'folgaAberturaCm',
    'construcaoCos', 'experiencia',
  ]) {
    if (ajustes[campo] !== undefined) entradasNovas[campo] = ajustes[campo];
  }

  if (preservarCos) {
    for (const campoCos of ['larguraElasticoCm', 'folgaCanalMm', 'folgaAberturaCm', 'construcaoCos']) {
      if (ajustes[campoCos] !== undefined && entradasNovas[campoCos] !== regAnterior.entradas[campoCos]) {
        throw new Error(`Revisão configurada para preservar o cós, mas o campo ${campoCos} foi alterado.`);
      }
    }
  }

  const saidaNova = await gerarShort(raiz, { id: nova, medidas: entradasNovas });
  const modeloNovo = modelarShort(entradasNovas);

  if (preservarCos) {
    const cosIgual = modeloNovo.medidas.cosUtilCm === modeloAnterior.medidas.cosUtilCm &&
      modeloNovo.medidas.aberturaAntesDoElasticoCm === modeloAnterior.medidas.aberturaAntesDoElasticoCm &&
      modeloNovo.medidas.comprimentoTiraCosCm === modeloAnterior.medidas.comprimentoTiraCosCm;
    if (!cosIgual) throw new Error('A revisão alterou as dimensões do cós mesmo com preservarCos=true.');
  }

  const difs = Object.keys(modeloAnterior.medidas)
    .filter(k => typeof modeloAnterior.medidas[k] === 'number' && typeof modeloNovo.medidas[k] === 'number')
    .map(k => ({
      medida: k,
      antes: modeloAnterior.medidas[k],
      depois: modeloNovo.medidas[k],
      delta: Math.round((modeloNovo.medidas[k] - modeloAnterior.medidas[k]) * 100) / 100,
    }))
    .filter(d => d.delta !== 0);

  const comparacaoMd = [
    `# Revisão do Short: ${anterior} → ${nova}`,
    '',
    `**Pedido**: ${pedido}`,
    `**Preservar cós**: ${preservarCos ? 'Sim (cós mantido idêntico)' : 'Não'}`,
    '',
    '| Medida | ' + anterior + ' (cm) | ' + nova + ' (cm) | Diferença (cm) |',
    '|---|---:|---:|---:|',
    ...(difs.length
      ? difs.map(d => `| ${d.medida} | ${fmt(d.antes)} | ${fmt(d.depois)} | ${d.delta > 0 ? '+' : ''}${fmt(d.delta)} |`)
      : ['| Nenhuma alteração numérica | - | - | 0 |']),
    '',
    'A versão anterior `' + anterior + '` foi mantida intacta.',
    '',
  ].join('\n');

  await Promise.all([
    writeFile(path.join(saidaNova.pasta, 'comparacao.md'), comparacaoMd, 'utf8'),
    writeFile(path.join(saidaNova.pasta, 'comparacao.svg'), comparacaoShortSvg(modeloAnterior, modeloNovo, anterior, nova), 'utf8'),
  ]);

  return {
    ...saidaNova,
    anterior,
    pedido,
    preservarCos,
    diferencas: difs,
    comparacaoMd: path.join(saidaNova.pasta, 'comparacao.md'),
    comparacaoSvg: path.join(saidaNova.pasta, 'comparacao.svg'),
  };
}

export async function diagnosticarProvaShort(raiz, args) {
  const { id, relato, etapaAtual } = diagnosticoShortSchema.parse(args);
  const reg = await lerJson(path.join(pastaShort(raiz, id), 'registro.json'));
  const texto = relato.toLowerCase();
  const achados = [];

  if (/repuxa|puxa|prend.*sent|sentar|agach/.test(texto)) {
    const ganchoCostasAtual = reg.entradas.ganchoCostasPijamaCm;
    achados.push({
      sintoma: 'Repuxa ao sentar ou agachar',
      causasProvaveis: [
        'Gancho das costas curto para a curva do quadril ao sentar (o bumbum pede mais altura traseira ao dobrar o quadril).',
        'Entreperna alta demais ou queda do gancho menor que a altura sentada exigida no tecido plano.',
        'Folga de quadril insuficiente quando o tecido não estica.',
      ],
      investigacaoAntesDeCortar: [
        `Compare no espelho: a altura no papel até o gancho desta versão é ${fmt(reg.medidas.alturaNoPapelAteGanchoCm)} cm vs sua medida sentada de ${fmt(reg.entradas.alturaGanchoSentadaCm)} cm (diferença atual: ${fmt(reg.estimativas.diferencaAlturaGanchoSentadaCm)} cm).`,
        'Marque onde o gancho repuxa e verifique se o cós desce nas costas. Se precisar testar o ajuste, solte apenas o trecho marcado e sente novamente.',
      ],
      ajusteLocalizadoSugerido: ganchoCostasAtual !== undefined
        ? {
            ganchoCostasPijamaCm: Math.min(75, ganchoCostasAtual + 2),
            folgaQuadrilCm: Math.min(30, reg.entradas.folgaQuadrilCm + 2),
          }
        : {
            folgaQuadrilCm: Math.min(30, reg.entradas.folgaQuadrilCm + 2),
          },
    });
  }
  if (/quadril|passa|apert.*vest|vestir|cós.*não.*sobe/.test(texto)) {
    achados.push({
      sintoma: 'Dificuldade para passar o cós pelo quadril',
      causasProvaveis: [
        'Abertura do tecido antes do elástico ou comprimento máximo do elástico esticado abaixo do contorno real do quadril.',
      ],
      investigacaoAntesDeCortar: [
        `Abertura atual do tecido é ${fmt(reg.medidas.aberturaAntesDoElasticoCm)} cm para quadril de ${fmt(reg.entradas.quadrilCm)} cm (folga de passagem +${fmt(reg.medidas.folgaPassagemQuadrilCm)} cm).`,
        'Verifique se o elástico travou antes do tecido: se o tecido sobrar mas o elástico prender, aumente apenas o elástico antes de alterar o molde.',
      ],
      ajusteLocalizadoSugerido: {
        folgaAberturaCm: Math.min(20, reg.entradas.folgaAberturaCm + 3),
      },
    });
  }
  if (/compr|curto|longo|barra/.test(texto)) {
    achados.push({
      sintoma: 'Comprimento lateral ou da perna',
      causasProvaveis: [
        'Preferência visual na coxa após dobrar a barra de 2 cm no tecido plano.',
      ],
      investigacaoAntesDeCortar: [
        `Lateral pronta atual: ${fmt(reg.medidas.lateralProntaCm)} cm (${fmt(reg.medidas.lateralAbaixoDoCosCm)} cm abaixo do cós + ${fmt(reg.medidas.cosUtilCm)} cm do cós).`,
      ],
      ajusteLocalizadoSugerido: {
        deltaComprimentoCm: /curto|aument|mais/.test(texto) ? 2 : -2,
        preservarCos: true,
      },
    });
  }
  if (/parei aqui|travei|dúvida|como|foto/.test(texto) || achados.length === 0) {
    achados.push({
      sintoma: etapaAtual ? `Dúvida na etapa: ${etapaAtual}` : 'Orientação de montagem / foto enviada',
      causasProvaveis: [
        'Ao analisar foto enviada com "parei aqui", descreva apenas o que está visível (estampa para cima/baixo, piques, costura feita) e indique o passo exato seguinte.',
      ],
      investigacaoAntesDeCortar: [
        'Não altere o molde ainda: valide se os piques simples (lateral) e duplos (entreperna) coincidem e se o lado direito/avesso está na orientação da etapa.',
      ],
      ajusteLocalizadoSugerido: null,
    });
  }

  const diferencial = diagnosticarProvaUnificado({
    tipoPeca: 'short',
    relato,
    etapaAtual,
    contextoModelo: reg,
  });

  return {
    id,
    relato,
    etapaAtual: etapaAtual ?? null,
    statusAtual: reg.statusMolde,
    diagnostico: achados,
    diagnosticoDiferencial: diferencial.diagnosticoDiferencial,
    fontesConsultadas: [
      'Sarah Veblen — The Complete Photo Guide to Perfect Fitting (2012), Fitting Pants, pp. 196–211 (PDF pp. 757–835: Lowering the Crotch Curve pp. 829–830, Wedge-and-Scoop pp. 831–835, Back Waist Rise p. 828)',
      'Pati Palmer & Marta Alto — Pants for Real People, 2nd Ed., Cap. 6 pp. 28–35 (PDF pp. 30–37: Crotch Depth vs. Length) e Cap. 17 pp. 112–116 (PDF pp. 114–118: Pull-on Pants in Knits or Wovens)',
      "Winifred Aldrich — Metric Pattern Cutting for Women's Wear, 6th Ed. (2015), Cap. 11 pp. 166–170 (PDF pp. 170–174: The easy fitting trouser block & Ease in the back crotch seam)",
    ],
  };
}

export async function registrarProvaShort(raiz, args) {
  const f = registroProvaShortSchema.parse(args);
  const pasta = pastaShort(raiz, f.id);
  const regPath = path.join(pasta, 'registro.json');
  const reg = await lerJson(regPath);
  if (reg.demo && f.aprovado) {
    throw new Error('Versão marcada como DEMONSTRAÇÃO — NÃO USAR PARA CORTAR não pode ser aprovada em prova física.');
  }
  const estado = f.aprovado ? 'aprovado-em-prova-fisica' : 'prova-registrada-aguardando-ajuste';
  const dados = {
    ...f,
    estado,
    geometriaSha256: reg.geometriaSha256,
  };
  await publicar(path.join(pasta, 'provas'), async p => {
    await writeFile(path.join(p, 'ficha.json'), JSON.stringify(dados, null, 2) + '\n', 'utf8');
    return dados;
  });
  reg.provaFisica = estado;
  if (reg.qualidade?.gates) {
    const g7 = reg.qualidade.gates.find(g => g.id === 'G7_PROVA_FISICA_APROVADA');
    if (g7) {
      g7.status = f.aprovado ? 'PASS' : 'FAIL';
      g7.resumo = f.aprovado ? `Prova física aprovada em ${f.data}.` : `Prova física pediu ajuste: ${f.relato}`;
    }
    if (f.aprovado && reg.qualidade.maturidade) {
      reg.qualidade.maturidade.nivel = 'M5';
      reg.qualidade.maturidade.permiteCorteDefinitivo = true;
      reg.qualidade.truthReport.statusLiberacao = 'APROVADO_EM_PROVA_FISICA';
    }
  }
  await writeFile(regPath, JSON.stringify(reg, null, 2) + '\n', 'utf8');
  return dados;
}

export async function validarBriefingShort(raiz, args = {}) {
  const arquivoPrivado = path.join(raiz, 'privado', 'short.json');
  const entradas = args.medidas ?? await lerJson(arquivoPrivado).catch(err => {
    if (err.code === 'ENOENT') throw new Error('Preencha privado/short.json ou forneça as medidas na chamada.');
    throw err;
  });
  const modelo = modelarShort(entradas);
  return {
    schemaVersion: '2.0.0',
    statusMolde: modelo.statusMolde,
    conflitosEntrada: modelo.conflitosEntrada,
    comparativoConstrucaoCos: modelo.comparativoConstrucaoCos,
    orientacaoMontagem: modelo.medidas.nivel === 'iniciante'
      ? PROVA_SHORT_SIMPLES
      : AVISO_SHORT_FRANCESA + ' ' + SHORT_FRANCESA_DIRETA,
    politicasReserva: modelo.politicasReserva,
    qualidade: modelo.qualidade,
    separacaoMedidas: modelo.separacaoMedidas,
    benchmarkResumo: modelo.benchmarkFreeSewing?.resumoComparativo ?? null,
  };
}

export async function auditarPecaShort(raiz, { id }) {
  const pasta = pastaShort(raiz, id);
  const reg = await lerJson(path.join(pasta, 'registro.json'));
  const modelo = modelarShort(reg.entradas);
  return {
    id,
    schemaVersion: '2.0.0',
    statusMolde: modelo.statusMolde,
    auditoriaIndependente: modelo.auditoria.independente,
    auditoriaDidatica: modelo.auditoriaDidatica,
    qualidade: modelo.qualidade,
    fmea: modelo.fmea,
  };
}
