import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { medidasBlusinha, modelarBlusinha } from './blusinha.mjs';
import { escreverPacoteCloBlusinha } from './clo-blusinha.mjs';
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
    const pacoteClo = await escreverPacoteCloBlusinha(
      path.join(pasta, 'clo'),
      id,
      modelo,
      raiz,
      path.join(destino, 'clo'),
    );
    const programaSite = construirProgramaSiteBlusinha({ id, modelo, pacoteClo });
    await escreverSitePeca(path.join(pasta, 'site'), programaSite);
    const registro = {
      id,
      modelo: 'blusinha-decote-redondo',
      nivel: modelo.medidas.nivel,
      provaFisica: 'pendente',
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
      perfilTecido: modelo.perfilTecido,
      pdf: path.join(destino, arquivo),
      siteHtml: path.join(destino, 'site', 'index.html'),
      registro: path.join(destino, 'registro.json'),
      clo: {
        pasta: path.join(destino, 'clo'),
        avatarObj: path.join(destino, 'clo', 'avatar-corpo-mm.obj'),
        avatarConferenciaJson: path.join(destino, 'clo', 'avatar-conferencia.json'),
        dxfAama: path.join(destino, 'clo', 'molde-blusinha-aama.dxf'),
        dxfSimulacao: path.join(destino, 'clo', 'molde-blusinha-clo-simulacao.dxf'),
        costurasJson: path.join(destino, 'clo', 'costuras-clo.json'),
        mapaCosturasSvg: path.join(destino, 'clo', 'mapa-costuras-clo.svg'),
        scriptClo6: path.join(destino, 'clo', 'simular_no_clo6.py'),
        tutorialClo: path.join(destino, 'clo', 'TUTORIAL-CLO6.md'),
      },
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
