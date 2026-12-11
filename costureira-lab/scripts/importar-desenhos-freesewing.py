"""Rasteriza as ilustrações MIT da versão FreeSewing usada pelo Costureira Lab."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
import base64
import hashlib
import json
import re
import subprocess
import tempfile
import time
import urllib.request
import xml.etree.ElementTree as ET

from PIL import Image

REVISAO = '3d290d25d0b6a65852dd31aec125c97bc8ca6e2c'
ORIGEM = 'https://codeberg.org/api/v1/repos/freesewing/freesewing/contents'
VETORES = 'artwork/linedrawings'
COMPONENTES = 'packages/react/components/LineDrawing'
RAIZ = Path(__file__).resolve().parent.parent
MODULOS = RAIZ / 'src' / 'v2' / 'freesewing'
DESTINO = RAIZ / 'assets' / 'freesewing-desenhos'
SVG = 'http://www.w3.org/2000/svg'
XLINK = 'http://www.w3.org/1999/xlink'
ELEMENTOS = frozenset(
    'svg defs g path circle ellipse rect line polyline polygon clipPath mask '
    'linearGradient radialGradient stop pattern symbol use title desc style text tspan'.split()
)

ET.register_namespace('', SVG)
ET.register_namespace('xlink', XLINK)


def ler_json(url):
    for tentativa in range(3):
        try:
            requisicao = urllib.request.Request(url, headers={'User-Agent': 'CostureiraLab-artwork-importer'})
            with urllib.request.urlopen(requisicao, timeout=25) as resposta:
                return json.load(resposta)
        except (OSError, ValueError):
            if tentativa == 2:
                raise
            time.sleep(tentativa + 1)


def somente_referencia_local(valor):
    alvos = re.findall(r'''url\(\s*['"]?([^)'"]+)''', valor, re.I)
    return not re.search(r'@import|javascript:', valor, re.I) and all(
        alvo.strip().startswith('#') for alvo in alvos
    )


def sanitizar(conteudo):
    if b'<!DOCTYPE' in conteudo.upper() or b'<!ENTITY' in conteudo.upper():
        raise ValueError('SVG com DTD ou entidade')
    raiz = ET.fromstring(conteudo)
    if raiz.tag != f'{{{SVG}}}svg':
        raise ValueError('Arquivo de origem não é SVG')

    def visitar(no):
        for filho in list(no):
            if filho.tag.removeprefix(f'{{{SVG}}}') not in ELEMENTOS:
                no.remove(filho)
            elif filho.tag == f'{{{SVG}}}style' and not somente_referencia_local(filho.text or ''):
                no.remove(filho)
            else:
                visitar(filho)
        for nome, valor in list(no.attrib.items()):
            chave = nome.split('}')[-1]
            if chave.lower().startswith('on') or (
                nome.startswith('{') and nome != f'{{{XLINK}}}href'
            ) or (chave == 'href' and not valor.strip().startswith('#')) or (
                not somente_referencia_local(valor)
            ):
                del no.attrib[nome]

    visitar(raiz)
    return ET.tostring(raiz, encoding='utf-8')


def baixar(entrada):
    metadata = ler_json(f'{ORIGEM}/{entrada["path"]}?ref={REVISAO}')
    conteudo = base64.b64decode(metadata['content'])
    sha = hashlib.sha1(f'blob {len(conteudo)}\0'.encode() + conteudo).hexdigest()
    if sha != entrada['sha']:
        raise ValueError(f'Arquivo inesperado: {entrada["path"]}')
    return conteudo


def salvar_raster(id_modelo, conteudo):
    with tempfile.TemporaryDirectory(prefix='costureira-desenho-') as temporario:
        entrada_svg = Path(temporario, 'desenho.svg')
        render_png = Path(temporario, 'desenho.png')
        entrada_svg.write_bytes(sanitizar(conteudo))
        subprocess.run(
            ['inkscape', str(entrada_svg), '--export-area-drawing', '--export-width=450',
             f'--export-filename={render_png}'],
            check=True, capture_output=True,
        )
        with Image.open(BytesIO(render_png.read_bytes())) as imagem:
            arte = imagem.convert('RGBA')
            caixa = arte.getbbox()
            if not caixa:
                raise ValueError(f'Desenho vazio para {id_modelo}')
            arte = arte.crop(caixa)
            arte.thumbnail((450, 470), Image.Resampling.LANCZOS)
            arte.save(DESTINO / f'{id_modelo}.webp', format='WEBP', quality=87, method=6)


def importar(entrada):
    salvar_raster(entrada['name'].removesuffix('.svg'), baixar(entrada))


def importar_componentes(pool, entradas, indices):
    compartilhado = indices['shared']
    with tempfile.TemporaryDirectory(prefix='costureira-croqui-') as temporario:
        fontes = [compartilhado, *entradas]
        for fonte, bytes_origem in zip(fontes, pool.map(baixar, fontes)):
            Path(temporario, fonte['name']).write_bytes(bytes_origem)
        ids = [entrada['name'].removesuffix('.mjs') for entrada in entradas]
        processo = subprocess.run(
            ['node', str(RAIZ / 'scripts' / 'rasterizar-croquis-freesewing.mjs'), temporario, *ids],
            check=False, capture_output=True,
        )
        if processo.returncode != 0:
            raise ValueError(processo.stderr.decode('utf-8', errors='replace'))
        desenhos = json.loads(processo.stdout)
        list(pool.map(lambda id_modelo: salvar_raster(id_modelo, desenhos[id_modelo].encode()), ids))


def entradas_no_diretorio(diretorio, extensao):
    return {
        arq['name'].removesuffix(extensao): arq
        for arq in ler_json(f'{ORIGEM}/{diretorio}?ref={REVISAO}')
        if arq['name'].endswith(extensao)
    }


def main():
    ids = set(re.findall(r"^\s*\['([a-z]+)',", (MODULOS / 'catalogo.mjs').read_text(encoding='utf-8'), re.M))
    vetores = entradas_no_diretorio(VETORES, '.svg')
    componentes = entradas_no_diretorio(COMPONENTES, '.mjs')
    presentes = {id_modelo: vetores.get(id_modelo) or componentes[id_modelo]
                 for id_modelo in sorted(ids & (vetores.keys() | componentes.keys()))}
    if not presentes:
        raise ValueError('Nenhum desenho do acervo encontrado')
    DESTINO.mkdir(parents=True, exist_ok=True)
    caminho_manifesto = MODULOS / 'desenhos-freesewing.json'
    anterior = json.loads(caminho_manifesto.read_text(encoding='utf-8')) if caminho_manifesto.exists() else {}
    pendentes = []
    for id_modelo, entrada in presentes.items():
        salvo = anterior.get('desenhos', {}).get(id_modelo)
        blob_salvo = salvo['blob'] if isinstance(salvo, dict) else salvo
        if (anterior.get('revisao') != REVISAO or blob_salvo != entrada['sha']
                or not (DESTINO / f'{id_modelo}.webp').is_file()):
            pendentes.append(entrada)
    with ThreadPoolExecutor(max_workers=4) as pool:
        list(pool.map(importar, (entrada for entrada in pendentes if entrada['name'].endswith('.svg'))))
        componentes_pendentes = [entrada for entrada in pendentes if entrada['name'].endswith('.mjs')]
        if componentes_pendentes:
            importar_componentes(pool, componentes_pendentes, componentes)
    desenho_por_id = {
        id_modelo: {'blob': entrada['sha'], 'origem': entrada['path']}
        for id_modelo, entrada in presentes.items()
    }
    manifesto = {'revisao': REVISAO, 'desenhos': desenho_por_id}
    caminho_manifesto.write_text(json.dumps(manifesto, indent=2, sort_keys=True) + '\n', encoding='utf-8')
    print(f'{len(desenho_por_id)} desenhos importados. Sem desenho MIT: {", ".join(sorted(ids - presentes.keys()))}')


if __name__ == '__main__':
    main()
