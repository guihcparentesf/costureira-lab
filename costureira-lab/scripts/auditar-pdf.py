"""Conferência independente dos operadores vetoriais do piloto, com pypdf."""

import json
import math
from pathlib import Path
import sys

from pypdf import PdfReader


MM_POR_PT = 25.4 / 72
JANELA = (12, 44, 186, 222)
PASSO = (176, 212)


def numericos(args):
    return tuple(float(n) for n in args)


def igual(a, b):
    return len(a) == len(b) and all(math.isclose(x, y, abs_tol=0.002) for x, y in zip(a, b))


def dimensao(pagina):
    assert igual([float(pagina.mediabox.width) * MM_POR_PT,
                  float(pagina.mediabox.height) * MM_POR_PT], [210, 297])
    assert int(pagina.get("/Rotate", 0)) == 0
    assert float(pagina.get("/UserUnit", 1)) == 1
    ops = pagina.get_contents().operations
    assert ops[0][1] == ops[1][1] == b"cm"
    assert igual(numericos(ops[0][0]), [1, 0, 0, -1, 0, float(pagina.mediabox.height)])
    escala_x, _, _, escala_y, _, _ = numericos(ops[1][0])
    assert igual([escala_x * MM_POR_PT, escala_y * MM_POR_PT], [1, 1])
    return ops, escala_x, escala_y


def arredores(ops, inicio):
    profundidade = 1
    for i in range(inicio, len(ops)):
        op = ops[i][1]
        profundidade += (op == b"q") - (op == b"Q")
        if profundidade == 0:
            return i
    raise AssertionError("O recorte da folha precisa restaurar a transformação.")


def segmentos(ops):
    return {
        (numericos(a), numericos(b))
        for (a, op_a), (b, op_b) in zip(ops, ops[1:])
        if op_a == b"m" and op_b == b"l"
    }


def cruz(marcas, x, y):
    return (((x - 2.5, y), (x + 2.5, y)) in marcas
            and ((x, y - 2.5), (x, y + 2.5)) in marcas)


def auditar(pasta):
    registro = json.loads((pasta / "registro.json").read_text(encoding="utf-8"))
    pdf = PdfReader(pasta / "molde-a4.pdf")
    paginas = [f for p in registro["paginas"] for f in p["paginas"]]
    assert len(pdf.pages) == 1 + len(paginas)
    ops, sx, sy = dimensao(pdf.pages[0])
    quadrado = next(i for i, (args, op) in enumerate(ops)
                    if op == b"re" and numericos(args) == (20, 80, 50, 50))
    assert ops[quadrado + 1][1] == b"S"
    dimensoes = [50 * sx * MM_POR_PT, 50 * sy * MM_POR_PT]
    assert igual(dimensoes, [50, 50])

    dados = {}
    tabuleiros = {}
    for i, (pagina, f) in enumerate(zip(pdf.pages[1:], paginas), 2):
        assert f["id"] in pagina.extract_text()
        assert f"{i} / {len(pdf.pages)}" in pagina.extract_text()
        ops, _, _ = dimensao(pagina)
        clipe = next(i for i, (_, op) in enumerate(ops) if op == b"W")
        assert ops[clipe - 2][1] == b"q" and ops[clipe - 1][1] == b"re"
        assert numericos(ops[clipe - 1][0]) == JANELA
        assert ops[clipe + 1][1] == b"n" and ops[clipe + 2][1] == b"cm"
        a, b, c, d, tx, ty = numericos(ops[clipe + 2][0])
        assert (a, b, c, d) == (1, 0, 0, 1)
        origem = (JANELA[0] - tx, JANELA[1] - ty)
        assert origem == (f["c"] * PASSO[0], f["l"] * PASSO[1])
        fim = arredores(ops, clipe + 3)
        vetores = [(numericos(args), op) for args, op in ops[clipe + 3:fim]
                   if op in (b"m", b"l", b"h", b"S")]
        assert vetores and vetores == tabuleiros.setdefault(f["id"][0], vetores)
        assert not any(op in (b"Do", b"INLINE IMAGE") for _, op in ops)
        dados[f["id"]] = (origem, segmentos(ops[fim:]))

    total_pares = 0
    x, y, w, h = JANELA
    for f in paginas:
        (ox, oy), marcas = dados[f["id"]]
        for chave, dx, dy in [("dir", PASSO[0], 0), ("baixo", 0, PASSO[1])]:
            if not f.get(chave):
                continue
            (vx, vy), marcas_viz = dados[f[chave]]
            assert (vx - ox, vy - oy) == (dx, dy)
            assert (w - dx if dx else h - dy) == 10
            if dx:
                coordenadas = [(x + dx + 5, y + v) for v in (18, PASSO[1] - 18)]
            else:
                coordenadas = [(x + v, y + dy + 5) for v in (18, PASSO[0] - 18)]
            assert all(cruz(marcas, a, b) and cruz(marcas_viz, a - dx, b - dy)
                       for a, b in coordenadas)
            total_pares += 1
    print(f"{registro['id']} | {len(pdf.pages)} páginas A4 | "
          f"quadrado {dimensoes[0]:.3f} × {dimensoes[1]:.3f} mm | "
          f"{total_pares} junções com 10 mm de sobreposição, vetores e cruzes alinhados")


if __name__ == "__main__":
    saida = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("output/demonstracao")
    sys.stdout.reconfigure(encoding="utf-8")
    for versao in ("A", "B"):
        auditar(saida / versao)
