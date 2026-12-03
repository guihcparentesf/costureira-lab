import { escreverBancada } from './guia-bancada-base.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { medidasBlusinha, modelarBlusinha } from './blusinha.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { MACETES_ALFINETE_E_CONDUCAO, MAQUINA_ATELIE, QUANDO_ALINHAVAR } from './maquina.mjs';
import { imprimirBlusinha, PAGINAS_GUIA_BLUSINHA } from './pdf-blusinha.mjs';
import { paginaDeBancadaBlusinha } from './guia-bancada-blusinha.mjs';
import { benchmarkFormasReaisBlusinhaSvg } from './v2/garments/blusinha/benchmark-svg.mjs';

export const pedidoBlusinha = z.object({ id: idVersao, medidas: medidasBlusinha }).strict();

const fmt = v => Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

function construirKitProvaBlusinhaMd(id, modelo) {
  const m = modelo.medidas;
  const e = modelo.entradas;
  const bench = modelo.benchmarkFreeSewing?.resumoComparativo ?? {};
  const gatesLinhas = (modelo.qualidade?.gates ?? []).map(g => `| \`${g.id}\` | **${g.status}** | ${g.resumo} |`);
  const reservasLinhas = Object.values(modelo.politicasReserva ?? {}).map(
    p => `| ${p.regiao} | ${fmt(p.margemTecnicaMm / 10)} cm | +${fmt((p.reservaAjusteMm + p.reservaCorteMm) / 10)} cm | **${fmt(p.distanciaTotalCorteMm / 10)} cm** | ${p.momentoDeAparar} |`,
  );

  return [
    `# Briefing & Kit de Prova · Blusinha \`${id}\``,
    '',
    `Estado atual: **${modelo.statusMolde}**`,
    `Nível: **${m.nivelRotulo}** · Experiência: **${m.experiencia}** · Maturidade: **${modelo.qualidade?.maturidade?.nivel ?? 'M3'}**`,
    `Tecido previsto: ${e.tecido}`,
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
    '## 3. Benchmark Real (FreeSewing Bella & Breanna v4.10.2 MIT)',
    `- Prancha comparativa: \`07-benchmark-blusinha.svg\` (${modelo.benchmarkFreeSewing?.origem ?? 'FreeSewing MIT'})`,
    `- Busto acabado Lab v2: **${fmt(m.bustoCm)} cm** · Cava **${fmt(m.profundidadeCavaCm)} cm** · Embebimento manga **+${fmt(modelo.encaixesMm.embebimentoTotal / 2)} mm/face**`,
    `- FreeSewing Bella: 1/4 Frente ${fmt((bench.bellaLarguraFrenteMm ?? 0) / 10)} cm | 1/4 Costas ${fmt((bench.bellaLarguraCostasMm ?? 0) / 10)} cm | Ombro ${fmt((bench.bellaOmbroFrenteMm ?? 0) / 10)} cm`,
    '',
    '## 4. Singer HD6805C & Quando Alinhavar',
    `- **Máquina:** ${MAQUINA_ATELIE.nome} (${MAQUINA_ATELIE.menuPadrao}) · ${MAQUINA_ATELIE.tensaoPadrao}`,
    `- **Alinhavo à Máquina:** ${QUANDO_ALINHAVAR.modos.maquina.regulagem}`,
    `- **Alinhavo à Mão:** ${QUANDO_ALINHAVAR.modos.mao.regulagem}`,
    ...MACETES_ALFINETE_E_CONDUCAO.slice(0, 3).map(mc => `- **${mc.titulo}:** ${mc.regra}`),
    '',
    '### Roteiro de Prova Reversível (Estágio 2 -> Checkpoint G7)',
    '1. Pré-lave e passe o tecido; confira o quadrado 5×5 cm na página 1 de `molde-a4.pdf`.',
    '2. Costure ombros, laterais e mangas seguindo a técnica do guia. Use alfinetes para encaixar a cabeça da manga e alinhave só se um trecho deslizar. Vista antes de acabar as margens simples, cortar o elástico ou abrir as casas.',
    '3. Vista, levante os braços, confira folga no busto e comprimento antes de partir para o acabamento definitivo e casas de botão (`Tecla 0 · Sapatilha D`).',
    '',
  ].join('\n');
}

export async function gerarBlusinha(raiz, pedido) {
  const { id, medidas } = pedidoBlusinha.parse(pedido);
  const modelo = modelarBlusinha(medidas);
  if (!modelo.qualidade?.gatesTecnicosOk) {
    const falhas = (modelo.qualidade?.gates ?? [])
      .filter(g => g.status === 'FAIL')
      .map(g => `${g.id}: ${g.bloqueios.join('; ') || g.resumo}`)
      .join(' | ');
    throw new Error(`Blusinha bloqueada pelos portões de engenharia v2: ${falhas}`);
  }
  const destino = path.join(raiz, 'output', 'blusinhas', 'v-' + id.toLowerCase());
  const arquivo = 'molde-a4.pdf';
  return publicar(destino, async pasta => {
    const folhas = await imprimirBlusinha(path.join(pasta, arquivo), id, modelo);
    const pastaSite = path.join(pasta, 'site');
    await mkdir(pastaSite, { recursive: true });
    await escreverBancada(pastaSite, paginaDeBancadaBlusinha({
      id,
      modelo,
      arquivosExtras: {
        benchmarkSvg: '../07-benchmark-blusinha.svg',
        kitProva: '../kit-de-prova.md',
      },
    }));
    await writeFile(path.join(pasta, '07-benchmark-blusinha.svg'), benchmarkFormasReaisBlusinhaSvg(modelo), 'utf8');
    await writeFile(path.join(pasta, 'kit-de-prova.md'), construirKitProvaBlusinhaMd(id, modelo), 'utf8');
    const registro = {
      schemaVersion: '2.0.0',
      id,
      modelo: 'blusinha-decote-redondo',
      nivel: modelo.medidas.nivel,
      experiencia: modelo.medidas.experiencia,
      provaFisica: 'pendente',
      statusMolde: modelo.statusMolde,
      maturidadeV2: modelo.qualidade.maturidade,
      qualidade: modelo.qualidade,
      politicasReserva: modelo.politicasReserva,
      entradas: modelo.entradas,
      perfilTecido: modelo.perfilTecido,
      estimativas: modelo.estimativas,
      medidas: modelo.medidas,
      encaixesMm: modelo.encaixesMm,
      auditoria: modelo.auditoria,
      auditoriaIndependente: modelo.auditoriaIndependente,
      auditoriaDidatica: modelo.auditoriaDidatica,
      folhas,
      paginaMiniatura: 3,
      primeiraPaginaMolde: PAGINAS_GUIA_BLUSINHA + 1,
    };
    await writeFile(path.join(pasta, 'registro.json'), JSON.stringify(registro, null, 2) + '\n', 'utf8');
    return {
      id,
      nivel: modelo.medidas.nivel,
      nivelRotulo: modelo.medidas.nivelRotulo,
      experiencia: modelo.medidas.experiencia,
      statusMolde: registro.statusMolde,
      maturidadeV2: registro.maturidadeV2,
      qualidade: modelo.qualidade,
      perfilTecido: modelo.perfilTecido,
      pdf: path.join(destino, arquivo),
      benchmarkSvg: path.join(destino, '07-benchmark-blusinha.svg'),
      kitProvaMd: path.join(destino, 'kit-de-prova.md'),
      siteHtml: path.join(destino, 'site', 'index.html'),
      registro: path.join(destino, 'registro.json'),
      clo: null,
      folhas,
      paginaMiniatura: registro.paginaMiniatura,
      primeiraPaginaMolde: registro.primeiraPaginaMolde,
      medidas: modelo.medidas,
      estimativas: modelo.estimativas,
      provaFisica: registro.provaFisica,
    };
  });
}

export async function gerarBlusinhaDeArquivo(raiz, id, arquivo, overrides = {}) {
  const conteudo = await readFile(arquivo, 'utf8');
  const medidas = JSON.parse(conteudo.replace(/^\uFEFF/, ''));
  if (overrides.nivel !== undefined) {
    medidas.nivel = overrides.nivel;
    delete medidas.acabamentoInterno;
  }
  if (overrides.tecido !== undefined) {
    medidas.tecido = overrides.tecido;
  }
  return gerarBlusinha(raiz, { id, medidas });
}
