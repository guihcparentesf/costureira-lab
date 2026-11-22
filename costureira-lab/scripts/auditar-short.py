"""Auditoria vetorial e visual dos PDFs A4 do short, com pypdf e pypdfium2."""

import json
import math
from pathlib import Path
import sys

from PIL import Image, ImageDraw
import pypdfium2 as pdfium
from pypdf import PdfReader


MM_POR_PT = 25.4 / 72
JANELA = (11, 28, 191, 247)
SOBREPOSICAO = 5
PASSO = (191 - SOBREPOSICAO, 247 - SOBREPOSICAO)


def numericos(args):
    return tuple(float(n) for n in args)


def igual(a, b):
    return len(a) == len(b) and all(math.isclose(x, y, abs_tol=0.003) for x, y in zip(a, b))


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


def auditar_short(pasta):
    registro = json.loads((pasta / "registro.json").read_text(encoding="utf-8"))
    pdf_path = pasta / "01-molde-short-a4.pdf"
    pdf = PdfReader(pdf_path)
    paginas = [f for p in registro["folhas"] for f in p["paginas"]]
    assert len(pdf.pages) == 1 + len(paginas), f"{len(pdf.pages)} != {1 + len(paginas)}"

    ops, sx, sy = dimensao(pdf.pages[0])
    quadrado = next(i for i, (args, op) in enumerate(ops)
                    if op == b"re" and numericos(args) == (143, 51, 50, 50))
    assert ops[quadrado + 1][1] == b"S"
    dimensoes = [50 * sx * MM_POR_PT, 50 * sy * MM_POR_PT]
    assert igual(dimensoes, [50, 50])

    if registro.get("demo"):
        assert "DEMONSTRAÇÃO" in pdf.pages[0].extract_text()

    dados = {}
    for i, (pagina, f) in enumerate(zip(pdf.pages[1:], paginas), 2):
        texto = pagina.extract_text()
        assert f["id"] in texto
        assert f"{i} / {len(pdf.pages)}" in texto
        ops, _, _ = dimensao(pagina)
        clipe = next(j for j, (_, op) in enumerate(ops) if op == b"W")
        assert ops[clipe - 2][1] == b"q" and ops[clipe - 1][1] == b"re"
        assert numericos(ops[clipe - 1][0]) == JANELA
        assert ops[clipe + 1][1] == b"n" and ops[clipe + 2][1] == b"cm"
        a, b, c, d, tx, ty = numericos(ops[clipe + 2][0])
        assert (a, b, c, d) == (1, 0, 0, 1)
        origem = (JANELA[0] - tx, JANELA[1] - ty)
        assert origem == (f["c"] * PASSO[0], f["l"] * PASSO[1])
        fim = arredores(ops, clipe + 3)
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
            assert (w - dx if dx else h - dy) == SOBREPOSICAO
            if dx:
                coordenadas = [(x + dx + SOBREPOSICAO / 2, y + v) for v in (18, PASSO[1] - 18)]
            else:
                coordenadas = [(x + v, y + dy + SOBREPOSICAO / 2) for v in (18, PASSO[0] - 18)]
            assert all(cruz(marcas, cx, cy) and cruz(marcas_viz, cx - dx, cy - dy)
                       for cx, cy in coordenadas)
            total_pares += 1

    # Checar tambem o guia
    guia_pdf = PdfReader(pasta / "02-guia-ilustrado-short.pdf")
    assert len(guia_pdf.pages) == registro.get("totalPaginasGuia", 8)

    # Renderizar inspecoes visuais com pypdfium2
    doc = pdfium.PdfDocument(str(pdf_path))
    dpi = 110
    scale = dpi / 72.0
    px_per_mm = dpi / 25.4

    def render_page(idx):
        return doc[idx].render(scale=scale).to_pil()

    inspecao_cal = render_page(0)
    inspecao_cal.save(pasta / "inspecao-calibracao.png")

    # Montar a prancha de juncao real de Frente, Costas e Tira do Cos pelas janelas A4 (191x247 mm, passo 186x242 mm)
    grupos = registro["folhas"]
    page_cursor = 1
    indices_por_folha = {}
    montagens_linha1 = []
    montagens_linha2 = []
    for g in grupos:
        n_lin = len(g["linhasMapa"])
        n_col = len(g["linhasMapa"][0])
        canvas_w = int((PASSO[0] * (n_col - 1) + JANELA[2]) * px_per_mm)
        canvas_h = int((PASSO[1] * (n_lin - 1) + JANELA[3]) * px_per_mm)
        canvas = Image.new("RGB", (canvas_w, canvas_h), (255, 255, 255))
        crop_box = (
            int(JANELA[0] * px_per_mm),
            int(JANELA[1] * px_per_mm),
            int((JANELA[0] + JANELA[2]) * px_per_mm),
            int((JANELA[1] + JANELA[3]) * px_per_mm),
        )
        for p_info in g["paginas"]:
            indices_por_folha[p_info["id"]] = page_cursor
            img = render_page(page_cursor)
            page_cursor += 1
            recorte = img.crop(crop_box)
            px = int(p_info["c"] * PASSO[0] * px_per_mm)
            py = int(p_info["l"] * PASSO[1] * px_per_mm)
            canvas.paste(recorte, (px, py))
        if canvas.height > canvas.width * 1.5:
            montagens_linha2.append((g["id"], canvas.transpose(Image.Transpose.ROTATE_90)))
        else:
            montagens_linha1.append((g["id"], canvas))

    for id_folha, nome_arq in (("F1.2", "inspecao-folha-f12.png"), ("T2.1", "inspecao-folha-t21.png")):
        if id_folha in indices_por_folha:
            render_page(indices_por_folha[id_folha]).save(pasta / nome_arq)

    gap = 40
    row1_w = sum(im.width for _, im in montagens_linha1) + gap * (len(montagens_linha1) + 1)
    row1_h = max((im.height for _, im in montagens_linha1), default=0)
    row2_w = max((im.width for _, im in montagens_linha2), default=0) + 2 * gap
    row2_h = sum(im.height + 60 for _, im in montagens_linha2)
    total_w = max(row1_w, row2_w)
    total_h = 80 + row1_h + (60 + row2_h if montagens_linha2 else 0) + gap
    prancha = Image.new("RGB", (total_w, total_h), (242, 245, 244))
    draw = ImageDraw.Draw(prancha)
    draw.text((24, 18), f"INSPECAO DE JUNCAO A4 (sobreposicao 5 mm real) - {registro['id']} - {registro['statusMolde']}", fill=(24, 36, 42))
    x_cur = gap
    for gid, im in montagens_linha1:
        draw.text((x_cur, 52), f"Grupo {gid} montado pelas cruzes", fill=(32, 91, 89))
        prancha.paste(im, (x_cur, 80))
        x_cur += im.width + gap
    y_cur = 80 + row1_h + 60
    for gid, im in montagens_linha2:
        draw.text((gap, y_cur - 28), f"Grupo {gid} montado pelas cruzes (rotacionado horizontal)", fill=(32, 91, 89))
        prancha.paste(im, (gap, y_cur))
        y_cur += im.height + 60
    prancha.save(pasta / "inspecao-juncao-a4.png")

    # Renderizar paginas 1, 2, 3, 4, 5 e 8 do guia para conferencia visual
    guia_doc = pdfium.PdfDocument(str(pasta / "02-guia-ilustrado-short.pdf"))
    for pg_num in (1, 2, 3, 4, 5, 8):
        if pg_num <= len(guia_doc):
            guia_doc[pg_num - 1].render(scale=scale).to_pil().save(pasta / f"inspecao-guia-pag{pg_num}.png")

    print(f"{registro['id']} | {len(pdf.pages)} págs molde + {len(guia_pdf.pages)} págs guia | "
          f"quadrado {dimensoes[0]:.3f} x {dimensoes[1]:.3f} mm | "
          f"{total_pares} junções com 5 mm de sobreposição e cruzes conferidas")


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    for arg in sys.argv[1:]:
        auditar_short(Path(arg))
