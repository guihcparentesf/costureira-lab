import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { medidasBlusinha, modelarBlusinha } from './blusinha.mjs';
import { idVersao, publicar } from './laboratorio.mjs';
import { imprimirBlusinha, PAGINAS_GUIA_BLUSINHA } from './pdf-blusinha.mjs';
import { construirProgramaSiteBlusinha, escreverSitePeca } from './site-peca.mjs';

export const pedidoBlusinha = z.object({ id: idVersao, medidas: medidasBlusinha }).strict();

export async function gerarBlusinha(raiz, pedido) {
  const { id, medidas } = pedidoBlusinha.parse(pedido);
  const modelo = modelarBlusinha(medidas);
  const destino = path.join(raiz, 'output', 'blusinhas', 'v-' + id.toLowerCase());
  const arquivo = 'molde-a4.pdf';
  return publicar(destino, async pasta => {
    const folhas = await imprimirBlusinha(path.join(pasta, arquivo), id, modelo);
    const programaSite = construirProgramaSiteBlusinha({ id, modelo, pacoteClo: null });
    await escreverSitePeca(path.join(pasta, 'site'), programaSite);
    const registro = {
      schemaVersion: '2.0.0-alpha.1',
      id,
      modelo: 'blusinha-decote-redondo',
      nivel: modelo.medidas.nivel,
      provaFisica: 'pendente',
      statusMolde: 'PROTÓTIPO PARA PROVA FÍSICA (MIGRAÇÃO V2 P5 PENDENTE)',
      maturidadeV2: {
        nivel: 'M2',
        aviso: 'Blusinha ainda no motor v1 (migração completa P5 pendente). Faça toile/prova alinhavada com reserva lateral antes de cortar definitivo.',
      },
      entradas: modelo.entradas,
      perfilTecido: modelo.perfilTecido,
      estimativas: modelo.estimativas,
      medidas: modelo.medidas,
      encaixesMm: modelo.encaixesMm,
      auditoria: modelo.auditoria,
      folhas,
      paginaMiniatura: 3,
      primeiraPaginaMolde: PAGINAS_GUIA_BLUSINHA + 1,
    };
    await writeFile(path.join(pasta, 'registro.json'), JSON.stringify(registro, null, 2) + '\n', 'utf8');
    return {
      id,
      nivel: modelo.medidas.nivel,
      nivelRotulo: modelo.medidas.nivelRotulo,
      statusMolde: registro.statusMolde,
      maturidadeV2: registro.maturidadeV2,
      perfilTecido: modelo.perfilTecido,
      pdf: path.join(destino, arquivo),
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
