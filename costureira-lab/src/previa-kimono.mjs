import { escreverBancada } from './guia-bancada-base.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { paginaDeBancadaKimono } from './guia-bancada-kimono.mjs';
import { modelarKimono } from './kimono.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { imprimirMoldeKimono } from './pdf-kimono.mjs';

const NOME_MOLDE = '01-molde-kimono-a4.pdf';
const NOME_CROQUI = '01-croqui-kimono-vestido.png';
const ESTADO = 'Prévia de bancada · corte definitivo pendente';

export async function gerarPreviaKimono(raiz, anterior, nova) {
  anterior = idVersao.parse(anterior).toLowerCase();
  nova = idVersao.parse(nova).toLowerCase();
  const origem = path.join(raiz, 'output', 'kimonos', 'v-' + anterior);
  const registroOrigem = JSON.parse((await readFile(path.join(origem, 'registro.json'), 'utf8')).replace(/^\uFEFF/, ''));
  const e = registroOrigem.entradas;
  if (registroOrigem.modelo !== 'kimono-drop-shoulder-faixa' || e?.estilo !== 'cardiga_aberto' ||
      e.fendaLateralCm || e.incluirBolsos || e.incluirFaixaCintura || !/viscose/i.test(e.tecido)) {
    throw new Error('A prévia de bancada está disponível para kimono aberto de viscose, com faixa frontal e sem fenda, bolso ou cinto.');
  }

  const demo = Boolean(e.demo);
  const entradas = {
    ...e,
    experiencia: registroOrigem.experiencia ?? e.experiencia,
    nivel: 'intermediario',
    incluirReservasEstruturais: false,
    demo,
  };
  delete entradas.provaFisicaRegistro;

  const modelo = modelarKimono(entradas, { previaBancada: true });
  if (!modelo.qualidade?.gatesTecnicosOk) {
    const falhas = (modelo.qualidade?.gates ?? [])
      .filter(g => g.status === 'FAIL')
      .map(g => `${g.id}: ${g.bloqueios.join('; ') || g.resumo}`)
      .join(' | ');
    throw new Error(`Prévia bloqueada pelos portões de engenharia v2: ${falhas}`);
  }
  const observadas = modelo.auditoriaIndependente.dimensoesObservadasMm;
  if (observadas.margemLateralCorteMedidaMm !== 15 || observadas.margemBarraCorteMedidaMm !== 20) {
    throw new Error('A geometria da prévia falhou na conferência de encaixe ou de margens.');
  }
  if (!modelo.auditoriaIndependente.orcamentoToleranciaFaixa.conforme) {
    throw new Error('A sobra da faixa é insuficiente para esta revisão.');
  }

  const croqui = await readFile(path.join(origem, 'briefing', NOME_CROQUI)).catch(err => {
    if (err.code !== 'ENOENT') throw err;
    return null;
  });

  const destino = path.join(raiz, 'output', 'kimonos-previas', 'v-' + nova);
  return publicar(destino, async pasta => {
    const site = path.join(pasta, 'site');
    await mkdir(site);
    const croquiImagemPath = croqui ? path.join(site, NOME_CROQUI) : null;
    if (croquiImagemPath) await writeFile(croquiImagemPath, croqui);

    await imprimirMoldeKimono(path.join(pasta, NOME_MOLDE), nova, modelo, {
      previaBancada: true,
      croquiImagemPath,
    });

    const estadoRotulo = demo
      ? 'Prévia de bancada · DEMONSTRAÇÃO — NÃO USAR PARA CORTAR'
      : ESTADO;
    await escreverBancada(site, paginaDeBancadaKimono({
      id: nova,
      modelo,
      origemAnterior: anterior,
      croquiSrc: croqui ? NOME_CROQUI : null,
      linkMolde: '../' + NOME_MOLDE,
      estadoRotulo,
    }));

    const geometriaSha256 = createHash('sha256').update(JSON.stringify(modelo.pecas)).digest('hex');
    const registro = {
      schemaVersion: '2.0.0',
      id: nova,
      origemAnterior: anterior,
      previaBancada: true,
      modelo: modelo.modelo,
      demo,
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
      anterior,
      nova,
      demo,
      estado: estadoRotulo,
      statusMolde: modelo.statusMolde,
      qualidade: modelo.qualidade,
      pdf: path.join(destino, NOME_MOLDE),
      site: path.join(destino, 'site', 'index.html'),
      registro: path.join(destino, 'registro.json'),
    };
  });
}
