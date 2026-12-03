import { escreverBancada } from './guia-bancada-base.mjs';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { NOTA_TRANSPARENCIA_VIDEOS } from './catalogo-videos.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE, QUANDO_ALINHAVAR } from './maquina.mjs';
import { imprimirGuiaKimono, imprimirMoldeKimono } from './pdf-kimono.mjs';
import { medidasKimono, modelarKimono } from './kimono.mjs';
import { paginaDeBancadaKimono } from './guia-bancada-kimono.mjs';
import { benchmarkFormasReaisKimonoSvg, desenhoTecnicoKimonoSvg, ondeMedirKimonoSvg, planoDeCorteKimonoSvg } from './svg-kimono.mjs';

const ASSETS_CROQUIS_DIR = fileURLToPath(new URL('../assets/croquis', import.meta.url));
const CROQUI_KIMONO_PADRAO = path.join(ASSETS_CROQUIS_DIR, 'kimono-croqui-vestido.png');
const BRIEFING_DETALHES_PADRAO = path.join(ASSETS_CROQUIS_DIR, 'kimono-briefing-detalhes.png');

export const pedidoKimono = z.object({
  id: idVersao,
  medidas: medidasKimono.optional().describe('Quando ausente, carrega medidas de privado/kimono.json ou privado/perfil.json com defaults de cardigã aberto.'),
  croquiImagemPath: z.string().trim().min(1).optional().describe('Opcional: caminho local de imagem editorial (Frente · Costas · Braços Abertos) compatível com esta variação.'),
  briefingDetalhesImagemPath: z.string().trim().min(1).optional().describe('Opcional: caminho local da prancha de detalhes construtivos para o briefing visual.'),
}).strict();

export const registroProvaKimonoSchema = z.object({
  id: idVersao,
  data: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/),
  aprovado: z.boolean(),
  ombrosEstaveis: z.boolean(),
  mobilidadeBracosLivre: z.boolean(),
  barraAprovada: z.boolean(),
  relato: z.string().trim().min(5).max(3000),
  ajustesExecutados: z.string().trim().max(1500).optional(),
}).strict();

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const lerJson = async p => JSON.parse((await readFile(p, 'utf8')).replace(/^\uFEFF/, ''));
const pastaKimono = (raiz, id) => path.join(raiz, 'output', 'kimonos', 'v-' + id.toLowerCase());
const pastaPreviaKimono = (raiz, id) => path.join(raiz, 'output', 'kimonos-previas', 'v-' + id.toLowerCase());
function localizarPastaKimono(raiz, id) {
  const padrao = pastaKimono(raiz, id);
  if (existsSync(path.join(padrao, 'registro.json'))) return padrao;
  const previa = pastaPreviaKimono(raiz, id);
  if (existsSync(path.join(previa, 'registro.json'))) return previa;
  return padrao;
}

async function resolverEntradasKimono(raiz, overrideMedidas) {
  if (overrideMedidas) return overrideMedidas;
  const arqKimono = path.join(raiz, 'privado', 'kimono.json');
  try {
    return await lerJson(arqKimono);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const arqPerfil = path.join(raiz, 'privado', 'perfil.json');
  try {
    const perfil = await lerJson(arqPerfil);
    const largUtil = perfil.larguraUtilCm ?? (perfil.larguraNominalCm ? Math.max(70, perfil.larguraNominalCm - 10) : 140);
    return {
      bustoCm: perfil.bustoCm,
      cinturaCm: perfil.cinturaCm,
      quadrilCm: perfil.quadrilCm,
      pescocoCm: perfil.pescocoCm,
      larguraUtilTecidoCm: largUtil,
    };
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new Error('Preencha privado/kimono.json ou privado/perfil.json, ou informe as medidas na chamada.');
    }
    throw err;
  }
}

function modeloCompativelComCroquiPadrao(modelo) {
  const e = modelo.entradas;
  return e.estilo === 'cardiga_aberto' && e.comprimentoCm >= 62 && e.comprimentoCm <= 95 && !e.incluirFaixaCintura;
}

function construirBriefingVisualMd(id, modelo, imagens) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const pc = modelo.planoCorte;
  return [
    `# Briefing Visual c/ Imagens · Kimono \`${id}\``,
    '',
    `Estado atual: **${modelo.statusMolde}**`,
    `Modelo: **${e.estilo === 'robe_transpassado' ? 'Robe Transpassado' : 'Kimono-Cardigã Aberto'}** · Comprimento **${fmt(m.comprimentoCm)} cm** · Manga Drop **${fmt(m.comprimentoMangaDoOmbroCm)} cm** · Faixa **${fmt(m.larguraFaixaFrontalCm)} cm**`,
    '',
    '> **Nota de transparência (Norma §14 e A.9):** As figuras abaixo orientam visualmente o estilo, o caimento pretendido e a lógica de montagem na mesa. Elas **não substituem a prova física no corpo (G7)**.',
    '',
    '## 1. Visão do Modelo Vestido (Frente · Costas · Braços Abertos)',
    ...(imagens.croquiRel
      ? [`![Croqui Kimono Vestido Frente Costas Braços Abertos](${imagens.croquiRel})`, '']
      : ['_(Para esta variação específica de estilo/comprimento, consulte o croqui vetorial paramétrico impresso diretamente na Página 1 de `01-molde-kimono-a4.pdf`.)_', '']),
    '## 2. Etapas-Chave da Construção na Mesa',
    ...(imagens.detalhesRel
      ? [
          `![Prancha Construtiva Kimono Drop-Shoulder](${imagens.detalhesRel})`,
          '1. **Quadro 1:** Ombros caídos unidos primeiro em peça aberta ("T") para acoplar a manga plana na cava.',
          '2. **Quadro 2:** Costura única contínua punho → cruz da axila → barra lateral (com alinhavo à mão na cruz).',
          '3. **Quadro 3:** Faixa Frontal Contínua aplicada como sanduíche do decote costas descendo pelas frentes.',
          '4. **Quadro 4:** Referência de comprimento (versão atual destacada em ~' + fmt(m.comprimentoCm) + ' cm).',
          '',
        ]
      : []),
    '## 3. Pranchas Técnicas & Paramétricas desta Versão',
    '- **Desenho Técnico Cotado:** [`03-desenho-tecnico-kimono.svg`](./03-desenho-tecnico-kimono.svg)',
    '- **Guia Onde Medir no Corpo:** [`05-onde-medir-kimono.svg`](./05-onde-medir-kimono.svg)',
    `- **Plano de Corte (${pc.consumoMinimoCm} cm / recom. ${fmt(pc.consumoRecomendadoM)} m):** [\`06-plano-de-corte-kimono.svg\`](./06-plano-de-corte-kimono.svg)`,
    '- **Confronto Real (FreeSewing Breanna MIT):** [`07-benchmark-kimono.svg`](./07-benchmark-kimono.svg)',
    '',
    '## 4. Medidas Confirmadas vs. Estimadas (Confira Antes de Cortar)',
    `- **Base corporal:** Busto **${fmt(m.bustoCm)} cm** · Quadril **${fmt(m.quadrilCm)} cm** · Folga vestibilidade **+${fmt(m.folgaCorpoCm)} cm** · Volta pronta c/ faixa **${fmt(m.voltaTotalComFaixaCm)} cm**`,
    `- **Proporções do corte:** Ombro drop **+${fmt(m.dropOmbroAlemAcrCm)} cm** (${m.quedaOmbroGraus}°) · Cava drop **${fmt(m.alturaCavaDropCm)} cm** · Punho **${fmt(m.aberturaPunhoCm)} cm**`,
    ...(m.medidasEstimadas?.length
      ? ['- **Campos estimados nesta geração (podem ser ajustados antes do corte ou na prova G7):**', ...m.medidasEstimadas.map(x => `  - ${x}`)]
      : ['- Todas as medidas corporais secundárias foram fornecidas explicitamente.']),
    '',
    '## 5. Checklist Rápido Pré-Corte',
    `- [ ] Tecido (${e.tecido}) pré-lavado, seco à sombra e passado do avesso?`,
    '- [ ] Página 1 de [`01-molde-kimono-a4.pdf`](./01-molde-kimono-a4.pdf) impressa em **100% (Tamanho real)** e quadrado **5×5 cm** medido?',
    '- [ ] Checklist de **5 testes no retalho 15×15 cm** executado antes da peça principal?',
    `- [ ] Conferir as margens na chapa HD6805C (Cava \`${fmt(m.margemCavaCm)} cm\` vs. Lateral/Sob-manga \`${fmt(m.margemLateralCorteCm)} cm\`${modelo.politicasReserva.lateral.distanciaTotalCorteMm > modelo.politicasReserva.cava_drop.distanciaTotalCorteMm + 0.05 ? ' com o degrau de 90° na axila' : ''})?`,
    '',
  ].join('\n');
}

function construirKitProvaKimonoMd(id, modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const pc = modelo.planoCorte;
  const gatesLinhas = (modelo.qualidade?.gates ?? []).map(g => `| \`${g.id}\` | **${g.status}** | ${g.resumo} |`);
  const reservasLinhas = Object.values(modelo.politicasReserva ?? {}).map(
    p => `| ${p.regiao} | ${fmt(p.margemTecnicaMm / 10)} cm | +${fmt((p.reservaAjusteMm + p.reservaCorteMm) / 10)} cm | **${fmt(p.distanciaTotalCorteMm / 10)} cm** | ${p.momentoDeAparar} |`,
  );

  return [
    `# Briefing & Kit de Prova · Kimono \`${id}\``,
    '',
    `Estado atual: **${modelo.statusMolde}**`,
    `Estilo: **${e.estilo}** · Nível: **${m.nivelRotulo}** · Experiência: **${m.experiencia}** · Maturidade: **${modelo.qualidade?.maturidade?.nivel ?? 'M3'}**`,
    `Tecido previsto: ${e.tecido} (largura útil ${pc.larguraUtilTecidoCm} cm · consumo mínimo ${pc.consumoMinimoCm} cm / recom. ${fmt(pc.consumoRecomendadoM)} m)`,
    ...(pc.alertaTecidoEstreito ? ['', `> **ALERTA DE TECIDO ESTREITO:** ${pc.alertaTecidoEstreito}`] : []),
    '',
    '## 1. Portões Fail-Closed (G0–G7)',
    '| Portão | Status | Resumo |',
    '|---|---|---|',
    ...gatesLinhas,
    '',
    '## 2. Reservas de Segurança do Iniciante (Linha Nominal Preservada)',
    '| Região | Margem Técnica | Reserva Extra | Corte Total | Quando Aparar |',
    '|---|---:|---:|---:|---|',
    ...reservasLinhas,
    '',
    '### Distância Real da Agulha à Borda na Chapa (HD6805C — Prova vs. Pós-Aparo)',
    '| Região | Prova c/ Reserva | Pós-Aparo G7 | Orientação na Chapa |',
    '|---|---:|---:|---|',
    ...(modelo.guiaAgulhaPorRegiao ?? []).map(
      g => `| **${g.regiao}** | **${fmt(g.distanciaBordaNaProvaCm)} cm** | ${fmt(g.distanciaBordaPosAparoCm)} cm | ${g.notaChapa} |`,
    ),
    '',
    '### Treino Obrigatório em Retalho (15 × 15 cm)',
    ...(modelo.planoValidacaoProgressiva?.dicaAcabamentoTecidoFino ? [`- **Dica de tecido fluido:** ${modelo.planoValidacaoProgressiva.dicaAcabamentoTecidoFino}`] : []),
    ...(modelo.planoValidacaoProgressiva?.checklistRetalho ?? []).map(
      c => `- [ ] **${c.titulo}:** ${c.comoFazer}`,
    ),
    '',
    '## 3. Dimensões Principais & Estimativas Explícitas',
    `- Busto ${fmt(m.bustoCm)} cm / Quadril ${fmt(m.quadrilCm)} cm · Folga aplicada +${fmt(m.folgaCorpoCm)} cm · Volta pronta com faixa: **${fmt(m.voltaTotalComFaixaCm)} cm**.`,
    `- Ombro drop além do acrômio: **+${fmt(m.dropOmbroAlemAcrCm)} cm** (${m.quedaOmbroGraus}°) · Comprimento **${fmt(m.comprimentoCm)} cm** · Manga drop **${fmt(m.comprimentoMangaDoOmbroCm)} cm** · Punho **${fmt(m.aberturaPunhoCm)} cm**.`,
    ...(m.medidasEstimadas?.length ? ['- **Valores estimados nesta versão (ajustáveis antes/na prova):**', ...m.medidasEstimadas.map(x => `  - ${x}`)] : []),
    '',
    '## 4. Singer HD6805C & Quando Alinhavar',
    `- **Máquina:** ${MAQUINA_ATELIE.nome} (${MAQUINA_ATELIE.menuPadrao}) · ${MAQUINA_ATELIE.tensaoPadrao}`,
    `- **Alinhavo à Máquina:** ${QUANDO_ALINHAVAR.modos.maquina.regulagem}`,
    `- **Alinhavo à Mão:** ${QUANDO_ALINHAVAR.modos.mao.regulagem}`,
    ...MACETES_ALFINETE_E_CONDUCAO.slice(0, 3).map(mc => `- **${mc.titulo}:** ${mc.regra}`),
    '',
    '## 5. Observação sobre Vídeos',
    NOTA_TRANSPARENCIA_VIDEOS,
    '',
  ].join('\n');
}

export async function validarBriefingKimono(raiz, args = {}) {
  const entradas = await resolverEntradasKimono(raiz, args.medidas);
  const modelo = modelarKimono(entradas);
  return {
    schemaVersion: '2.0.0',
    statusMolde: modelo.statusMolde,
    politicasReserva: modelo.politicasReserva,
    guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao,
    planoCorte: modelo.planoCorte,
    qualidade: modelo.qualidade,
    benchmarkResumo: modelo.benchmarkFreeSewing?.resumoComparativo ?? null,
    medidas: modelo.medidas,
  };
}

export async function gerarKimono(raiz, pedido) {
  const { id, medidas: medidasOverride, croquiImagemPath, briefingDetalhesImagemPath } = pedidoKimono.parse(pedido);
  const entradas = await resolverEntradasKimono(raiz, medidasOverride);
  const modelo = modelarKimono(entradas);

  if (!modelo.qualidade?.gatesTecnicosOk) {
    const falhas = (modelo.qualidade?.gates ?? [])
      .filter(g => g.status === 'FAIL')
      .map(g => `${g.id}: ${g.bloqueios.join('; ') || g.resumo}`)
      .join(' | ');
    throw new Error(`Kimono bloqueado pelos portões de engenharia v2: ${falhas}`);
  }

  const destino = pastaKimono(raiz, id);
  return publicar(destino, async pasta => {
    const srcCroqui = croquiImagemPath
      ? croquiImagemPath
      : (modeloCompativelComCroquiPadrao(modelo) && existsSync(CROQUI_KIMONO_PADRAO) ? CROQUI_KIMONO_PADRAO : null);
    const srcDetalhes = briefingDetalhesImagemPath
      ? briefingDetalhesImagemPath
      : (modeloCompativelComCroquiPadrao(modelo) && existsSync(BRIEFING_DETALHES_PADRAO) ? BRIEFING_DETALHES_PADRAO : null);

    const pastaBriefing = path.join(pasta, 'briefing');
    await mkdir(pastaBriefing, { recursive: true });
    let croquiCopiarPath = null;
    let detalhesCopiarPath = null;
    if (srcCroqui && existsSync(srcCroqui)) {
      croquiCopiarPath = path.join(pastaBriefing, '01-croqui-kimono-vestido.png');
      await copyFile(srcCroqui, croquiCopiarPath);
    }
    if (srcDetalhes && existsSync(srcDetalhes)) {
      detalhesCopiarPath = path.join(pastaBriefing, '02-briefing-construcao-kimono.png');
      await copyFile(srcDetalhes, detalhesCopiarPath);
    }

    const pdfMolde = path.join(pasta, '01-molde-kimono-a4.pdf');
    const pdfGuia = path.join(pasta, '02-guia-ilustrado-kimono.pdf');
    await imprimirMoldeKimono(pdfMolde, id, modelo, { croquiImagemPath: croquiCopiarPath });
    await imprimirGuiaKimono(pdfGuia, id, modelo);

    await writeFile(path.join(pasta, '03-desenho-tecnico-kimono.svg'), desenhoTecnicoKimonoSvg(modelo, id), 'utf8');
    await writeFile(path.join(pasta, '05-onde-medir-kimono.svg'), ondeMedirKimonoSvg(modelo, id), 'utf8');
    await writeFile(path.join(pasta, '06-plano-de-corte-kimono.svg'), planoDeCorteKimonoSvg(modelo, id), 'utf8');
    await writeFile(path.join(pasta, '07-benchmark-kimono.svg'), benchmarkFormasReaisKimonoSvg(modelo), 'utf8');
    await writeFile(path.join(pasta, 'kit-de-prova.md'), construirKitProvaKimonoMd(id, modelo), 'utf8');
    await writeFile(path.join(pasta, 'briefing-visual.md'), construirBriefingVisualMd(id, modelo, {
      croquiRel: croquiCopiarPath ? './briefing/01-croqui-kimono-vestido.png' : null,
      detalhesRel: detalhesCopiarPath ? './briefing/02-briefing-construcao-kimono.png' : null,
    }), 'utf8');

    const pastaSite = path.join(pasta, 'site');
    await mkdir(pastaSite, { recursive: true });
    await escreverBancada(pastaSite, paginaDeBancadaKimono({
      id,
      modelo,
      croquiSrc: croquiCopiarPath ? '../briefing/01-croqui-kimono-vestido.png' : null,
      linkMolde: '../01-molde-kimono-a4.pdf',
      arquivosExtras: {
        guiaPdf: '../02-guia-ilustrado-kimono.pdf',
        svgTecnico: '../03-desenho-tecnico-kimono.svg',
        svgMedidas: '../05-onde-medir-kimono.svg',
        svgCorte: '../06-plano-de-corte-kimono.svg',
        svgBenchmark: '../07-benchmark-kimono.svg',
        kitProva: '../kit-de-prova.md',
        briefingVisual: '../briefing-visual.md',
      },
    }));

    const geometriaSha256 = createHash('sha256').update(JSON.stringify(modelo.pecas)).digest('hex');
    const registro = {
      schemaVersion: '2.0.0',
      id,
      modelo: modelo.modelo,
      demo: Boolean(modelo.entradas.demo),
      nivel: modelo.medidas.nivel,
      experiencia: modelo.medidas.experiencia,
      provaFisica: 'pendente',
      statusMolde: modelo.statusMolde,
      geometriaSha256,
      maturidadeV2: modelo.qualidade.maturidade,
      qualidade: modelo.qualidade,
      politicasReserva: modelo.politicasReserva,
      guiaAgulhaPorRegiao: modelo.guiaAgulhaPorRegiao,
      planoValidacaoProgressiva: modelo.planoValidacaoProgressiva,
      planoCorte: modelo.planoCorte,
      entradas: modelo.entradas,
      perfilTecido: modelo.perfilTecido,
      medidas: modelo.medidas,
      auditoriaIndependente: modelo.auditoriaIndependente,
      auditoriaDidatica: modelo.auditoriaDidatica,
      benchmarkFreeSewing: modelo.benchmarkFreeSewing?.resumoComparativo ?? null,
      fmea: modelo.fmea,
    };
    await writeFile(path.join(pasta, 'registro.json'), JSON.stringify(registro, null, 2) + '\n', 'utf8');

    return {
      id,
      modelo: registro.modelo,
      nivel: modelo.medidas.nivel,
      nivelRotulo: modelo.medidas.nivelRotulo,
      experiencia: modelo.medidas.experiencia,
      statusMolde: registro.statusMolde,
      maturidadeV2: registro.maturidadeV2,
      qualidade: modelo.qualidade,
      planoCorte: modelo.planoCorte,
      pdfMolde: path.join(destino, '01-molde-kimono-a4.pdf'),
      pdfGuia: path.join(destino, '02-guia-ilustrado-kimono.pdf'),
      briefingVisualMd: path.join(destino, 'briefing-visual.md'),
      briefingImagens: {
        croquiVestido: croquiCopiarPath ? path.join(destino, 'briefing', '01-croqui-kimono-vestido.png') : null,
        detalhesConstrucao: detalhesCopiarPath ? path.join(destino, 'briefing', '02-briefing-construcao-kimono.png') : null,
      },
      svgTecnico: path.join(destino, '03-desenho-tecnico-kimono.svg'),
      svgMedidas: path.join(destino, '05-onde-medir-kimono.svg'),
      svgCorte: path.join(destino, '06-plano-de-corte-kimono.svg'),
      benchmarkSvg: path.join(destino, '07-benchmark-kimono.svg'),
      kitProvaMd: path.join(destino, 'kit-de-prova.md'),
      siteHtml: path.join(destino, 'site', 'index.html'),
      registro: path.join(destino, 'registro.json'),
      medidas: modelo.medidas,
    };
  });
}

export async function auditarPecaKimono(raiz, { id }) {
  const pasta = localizarPastaKimono(raiz, id);
  const reg = await lerJson(path.join(pasta, 'registro.json'));
  const modelo = modelarKimono(reg.entradas, { previaBancada: Boolean(reg.previaBancada) });
  return {
    id,
    tipoPeca: 'kimono',
    schemaVersion: '2.0.0',
    statusMolde: modelo.statusMolde,
    politicasReserva: modelo.politicasReserva,
    auditoriaIndependente: modelo.auditoriaIndependente,
    auditoriaDidatica: modelo.auditoriaDidatica,
    qualidade: modelo.qualidade,
    fmea: modelo.fmea,
  };
}

export async function registrarProvaKimono(raiz, args) {
  const f = registroProvaKimonoSchema.parse(args);
  const pasta = localizarPastaKimono(raiz, f.id);
  const regPath = path.join(pasta, 'registro.json');
  const reg = await lerJson(regPath);
  if (reg.demo && f.aprovado) {
    throw new Error('Versão marcada como DEMONSTRAÇÃO — NÃO USAR PARA CORTAR não pode ser aprovada em prova física.');
  }
  const estado = f.aprovado ? 'aprovado-em-prova-fisica' : 'prova-registrada-aguardando-ajuste';
  const dados = { ...f, estado, geometriaSha256: reg.geometriaSha256 };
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
