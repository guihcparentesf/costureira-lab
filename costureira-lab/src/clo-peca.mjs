/**
 * Núcleo compartilhado de exportação CAD/DXF (AAMA em mm) e roteiro base para CLO Standalone 6.0.
 */
import path from 'node:path';
import { readFile } from 'node:fs/promises';
import { caixa } from './geometria.mjs';

export async function lerJsonClo(arquivo) {
  return JSON.parse((await readFile(arquivo, 'utf8')).replace(/^\uFEFF/, ''));
}

export function polylineDxf(pontos, layer, fechada = true) {
  const linhas = [
    '0', 'POLYLINE',
    '8', String(layer),
    '66', '1',
    '70', fechada ? '1' : '0',
  ];
  for (const [x, y] of pontos) {
    // Em AAMA Y sobe para cima; no molde 2D Y cresce para baixo, então invertemos Y.
    linhas.push('0', 'VERTEX', '8', String(layer), '10', x.toFixed(3), '20', (-y).toFixed(3), '30', '0.000');
  }
  linhas.push('0', 'SEQEND');
  return linhas;
}

export function lineDxf(a, b, layer) {
  return [
    '0', 'LINE',
    '8', String(layer),
    '10', a[0].toFixed(3), '20', (-a[1]).toFixed(3), '30', '0.000',
    '11', b[0].toFixed(3), '21', (-b[1]).toFixed(3), '31', '0.000',
  ];
}

export function textDxf(x, y, texto, layer = 15, altura = 12) {
  return [
    '0', 'TEXT',
    '8', String(layer),
    '10', x.toFixed(3), '20', (-y).toFixed(3), '30', '0.000',
    '40', String(altura),
    '1', texto,
  ];
}

export function gerarBlocoPecaAama(nomeBloco, peca, { espelho = false, somenteLinhaCostura = false } = {}) {
  const esp = ([x, y]) => [espelho ? -x : x, y];
  const linhas = ['0', 'BLOCK', '8', '0', '2', nomeBloco, '70', '0', '10', '0.0', '20', '0.0', '30', '0.0'];

  if (somenteLinhaCostura) {
    linhas.push(...polylineDxf(peca.linha.map(esp), 1, true));
  } else {
    linhas.push(...polylineDxf(peca.corte.map(esp), 1, true));
    linhas.push(...polylineDxf(peca.linha.map(esp), 8, true));
  }

  for (const m of peca.marcas ?? []) {
    if (m.tipo === 'pique') {
      linhas.push(...lineDxf(esp(m.pontos[0]), esp(m.pontos[1]), 4));
    } else if (m.tipo === 'fio') {
      linhas.push(...lineDxf(esp(m.pontos[0]), esp(m.pontos[1]), 7));
    } else if (m.tipo === 'dobra') {
      linhas.push(...lineDxf(esp(m.pontos[0]), esp(m.pontos[1]), 11));
    }
  }

  const caixaRef = caixa((somenteLinhaCostura ? peca.linha : peca.corte).map(esp));
  linhas.push(...textDxf((caixaRef.x + caixaRef.direita) / 2 - 25, (caixaRef.y + caixaRef.baixo) / 2, nomeBloco, 15, 14));
  linhas.push('0', 'ENDBLK');
  return linhas;
}

export function montarArquivoDxf(blocos, posicoes) {
  const inserts = posicoes.flatMap(([nome, x, y]) => [
    '0', 'INSERT', '8', '1', '2', nome,
    '10', x.toFixed(3), '20', (-y).toFixed(3), '30', '0.000',
  ]);

  return [
    '0', 'SECTION', '2', 'HEADER',
    '9', '$ACADVER', '1', 'AC1009',
    '9', '$INSUNITS', '70', '4',
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'BLOCKS',
    ...blocos,
    '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES',
    ...inserts,
    '0', 'ENDSEC',
    '0', 'EOF',
    '',
  ].join('\n');
}

export function gerarScriptClo6Base({ id, pastaClo, prefixoArquivo, dxfSimulacaoNome, dxfAamaNome }) {
  const pastaLimpa = String(pastaClo).replace(/[\\/]+$/, '');
  const scriptLimpo = path.join(pastaLimpa, 'simular_no_clo6.py');
  return `r"""Script compativel com o CLO Standalone 6.0.374 (MarvelousDesigner.py / Python 3.7).
Como usar no CLO Standalone 6.0:
1. Siga o arquivo TUTORIAL-CLO6.md para importar 'avatar-corpo-mm.obj' (Load as Avatar, mm)
   e '${dxfSimulacaoNome}' (mm - linhas de costura limpas sem margem de corte para simular caimento real;
   ou '${dxfAamaNome}' se quiser visualizar com margens de corte).
   Nota tecnica: a API Python do CLO 6.0 (MarvelousDesigner.py) nao cria linhas de costura 3D a partir de DXF plano sozinha;
   apos costurar os pares coloridos usando Segment Sewing (N) / Free Sewing (M) e salvar '${prefixoArquivo}_${id}.zpac'
   (ou 'shorts.zpac') nesta pasta clo/, execute este script por UM destes dois jeitos:
   - Metodo 1 (mais facil): File -> Open -> Python Script File (.py) (ou arraste simular_no_clo6.py para a janela do CLO)
     e escolha o arquivo diretamente (NAO cole exec(...) dentro da caixa de caminho de arquivo).
   - Metodo 2 (Python Console): cole e execute:
     exec(open(r"${scriptLimpo}", encoding="utf-8").read())
"""
import __main__
import os
import sys

CLO_DIR = r"C:\\Program Files\\CLO Standalone"
if os.path.isdir(CLO_DIR) and CLO_DIR not in sys.path:
    sys.path.append(CLO_DIR)

import MarvelousDesigner
from MarvelousDesigner import MarvelousDesigner as MDApp

PASTA = os.path.normpath(r"${pastaLimpa}")
AVATAR_LOCAL = os.path.join(PASTA, "avatar-corpo-mm.obj")
AVATAR_PADRAO = r"C:\\Users\\Public\\Documents\\CLO\\Assets\\Avatar\\Avatar\\Female_V2\\FV2_Feifei.avt"
PECA_ZPAC = os.path.join(PASTA, "${prefixoArquivo}_${id}.zpac")
SAIDA_ZPRJ = os.path.join(PASTA, "${prefixoArquivo}_${id}_simulado.zprj")
SAIDA_PNG = os.path.join(PASTA, "clo6_${prefixoArquivo}_${id}_captura.png")
_MDSA_ATIVO = None


def _obter_mdsa():
    global _MDSA_ATIVO
    candidato = globals().get("mdsa")
    if candidato is None:
        candidato = getattr(__main__, "mdsa", None)
    if candidato is None:
        candidato = MDApp()
    _MDSA_ATIVO = candidato
    return candidato


def _escolher_zpac(pasta, padrao):
    candidatos = []
    if os.path.isfile(padrao):
        candidatos.append((os.path.getmtime(padrao), 1, padrao))
    try:
        nomes = os.listdir(pasta)
    except OSError:
        nomes = []
    for nome in nomes:
        baixo = nome.lower()
        if not baixo.endswith(".zpac") or "_simulado" in baixo:
            continue
        caminho = os.path.join(pasta, nome)
        if os.path.isfile(caminho) and os.path.normcase(caminho) != os.path.normcase(padrao):
            candidatos.append((os.path.getmtime(caminho), 0, caminho))
    if not candidatos:
        return ""
    candidatos.sort(key=lambda item: (item[0], item[1]), reverse=True)
    return candidatos[0][2]


def executar_simulacao_clo6():
    if not os.path.isdir(PASTA):
        print("ERRO: Pasta nao encontrada:", PASTA)
        return

    mdsa = _obter_mdsa()
    mdsa.clear_console()
    mdsa.initialize()
    mdsa.set_open_option("mm", 30)
    mdsa.set_save_option("mm", 30, False)

    avatar_escolhido = ""
    if os.path.isfile(AVATAR_LOCAL):
        avatar_escolhido = AVATAR_LOCAL
    elif os.path.isfile(AVATAR_PADRAO):
        avatar_escolhido = AVATAR_PADRAO

    peca_zpac = _escolher_zpac(PASTA, PECA_ZPAC)
    if peca_zpac:
        mdsa.set_save_folder_path(PASTA + os.sep, "zprj")
        mdsa.set_capture_image_save_folder(PASTA + os.sep)
        if avatar_escolhido:
            mdsa.set_avatar_file_path(avatar_escolhido)
        mdsa.set_garment_file_path(peca_zpac)
        mdsa.set_simulation_quality(1)
        mdsa.set_simulation_options(0, 1, 5000, True)
        mdsa.set_save_file_path(SAIDA_ZPRJ)
        mdsa.set_auto_save(False)

        def _ao_finalizar():
            try:
                mdsa.front_avatar()
                mdsa.capture_screen(SAIDA_PNG)
                print("Captura salva em:", SAIDA_PNG)
            except Exception as exc:
                print("Aviso ao capturar tela:", exc)
            print("Simulacao concluida e projeto salvo em:", SAIDA_ZPRJ)

        mdsa.set_recive_function(_ao_finalizar)
        print("Avatar:", avatar_escolhido or "(nenhum)")
        print("Peca:", peca_zpac)
        print("Iniciando simulacao (5s) e salvando em:", SAIDA_ZPRJ)
        mdsa.process()
    else:
        if avatar_escolhido:
            mdsa.avatar_file_open(avatar_escolhido, 0, "mm", 30)
        print("Avatar carregado. Ainda falta montar e salvar:", PECA_ZPAC)
        print("Consulte TUTORIAL-CLO6.md e mapa-costuras-clo.svg para costurar os pares no CLO 6.")


if os.environ.get("COSTUREIRA_NO_AUTORUN") != "1":
    executar_simulacao_clo6()
`;
}
