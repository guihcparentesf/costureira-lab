"""Gera PNGs nítidos (2x supersampling Lanczos) de reconferência das medidas do corpo."""
import argparse
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

W2, H2 = 2560, 1520
W1, H1 = 1280, 760

PAPER = (245, 242, 235)
CARD = (255, 254, 251)
PANEL = (236, 230, 217)
INK = (26, 40, 37)
MUTED = (86, 104, 100)
HAIR = (212, 204, 188)
SAGE = (22, 76, 68)
SAGE_SOFT = (227, 240, 237)
TERRACOTTA = (200, 104, 54)
TERRACOTTA_SOFT = (252, 238, 229)
WINE = (158, 31, 60)
WINE_SOFT = (253, 240, 243)
BLUE = (29, 90, 138)
BLUE_SOFT = (232, 242, 250)
SKIN = (235, 226, 212)
SKIN_OUTLINE = (68, 86, 82)
CHAIR = (132, 144, 140)
WHITE = (255, 255, 255)


def load_font(size, bold=False):
    candidatos = (
        [r"C:\Windows\Fonts\segoeuib.ttf", r"C:\Windows\Fonts\arialbd.ttf"]
        if bold
        else [r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"]
    )
    for caminho in candidatos:
        if Path(caminho).is_file():
            try:
                return ImageFont.truetype(caminho, size=size)
            except OSError:
                pass
    return ImageFont.load_default()


FONT_KICKER = load_font(26, bold=True)
FONT_TITLE = load_font(44, bold=True)
FONT_CARD_H = load_font(32, bold=True)
FONT_BIG_VAL = load_font(38, bold=True)
FONT_BODY_B = load_font(28, bold=True)
FONT_BODY = load_font(26, bold=False)
FONT_SMALL = load_font(23, bold=False)
FONT_SMALL_B = load_font(24, bold=True)


def fmt_cm(val):
    num = float(val)
    if abs(num - round(num)) < 1e-6:
        return f"{int(round(num))} cm"
    return f"{num:.1f}".replace(".", ",") + " cm"


def wrap_text(draw, text, font, max_w):
    words = str(text).split()
    lines = []
    cur = ""
    for w in words:
        test = f"{cur} {w}".strip()
        if draw.textlength(test, font=font) <= max_w or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def draw_wrapped(draw, x, y, text, font, fill, max_w, line_h):
    for line in wrap_text(draw, text, font, max_w):
        draw.text((x, y), line, font=font, fill=fill)
        y += line_h
    return y


def draw_header(draw, kicker, title, pill_text):
    draw.rectangle([0, 0, W2, 148], fill=SAGE)
    draw.text((54, 24), kicker, font=FONT_KICKER, fill=(188, 224, 214))
    draw.text((54, 64), title, font=FONT_TITLE, fill=WHITE)
    if pill_text:
        tw = draw.textlength(pill_text, font=FONT_SMALL_B)
        pw = tw + 48
        px0 = W2 - 54 - pw
        draw.rounded_rectangle([px0, 44, W2 - 54, 102], radius=29, fill=(16, 56, 50), outline=(140, 198, 184), width=2)
        draw.text((px0 + 24, 58), pill_text, font=FONT_SMALL_B, fill=WHITE)


def draw_badge(draw, cx, cy, num_text, bg):
    r = 24
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=bg, outline=WHITE, width=4)
    tw = draw.textlength(num_text, font=FONT_SMALL_B)
    draw.text((cx - tw / 2, cy - 15), num_text, font=FONT_SMALL_B, fill=WHITE)


def draw_dashed_line(draw, x0, y0, x1, y1, fill, width=6, dash=18, gap=12):
    dx = x1 - x0
    dy = y1 - y0
    dist = (dx * dx + dy * dy) ** 0.5
    if dist <= 0:
        return
    ux, uy = dx / dist, dy / dist
    pos = 0.0
    while pos < dist:
        fim = min(dist, pos + dash)
        draw.line([(x0 + ux * pos, y0 + uy * pos), (x0 + ux * fim, y0 + uy * fim)], fill=fill, width=width)
        pos += dash + gap


def draw_v_arrow(draw, x, y0, y1, fill, width=7, head=18):
    draw.line([(x, y0), (x, y1)], fill=fill, width=width)
    draw.polygon([(x, y0), (x - head, y0 + head * 1.4), (x + head, y0 + head * 1.4)], fill=fill)
    draw.polygon([(x, y1), (x - head, y1 - head * 1.4), (x + head, y1 - head * 1.4)], fill=fill)


def draw_pill_label(draw, x, y, text, bg, fg=WHITE, border=None):
    tw = draw.textlength(text, font=FONT_SMALL_B)
    w = tw + 36
    h = 46
    draw.rounded_rectangle([x, y, x + w, y + h], radius=23, fill=bg, outline=border, width=3 if border else 0)
    draw.text((x + 18, y + 9), text, font=FONT_SMALL_B, fill=fg)


def gerar_png_em_pe(dados, destino):
    e = dados["entradas"]
    id_peca = dados.get("id", "short")
    nivel_rot = dados.get("nivelRotulo", "Nível 1 · Iniciante")

    img = Image.new("RGB", (W2, H2), PAPER)
    draw = ImageDraw.Draw(img)

    draw_header(
        draw,
        f"COSTUREIRA LAB · PASSO 1 DO BRIEFING · {id_peca.upper()}",
        "Reconferência das Medidas em Pé (Antes de Pré-Lavar e Cortar)",
        nivel_rot,
    )

    # Tres paineis
    p1 = (46, 176, 826, 1466)
    p2 = (860, 176, 1640, 1466)
    p3 = (1674, 176, 2514, 1466)
    for box in (p1, p2, p3):
        draw.rounded_rectangle(box, radius=24, fill=CARD, outline=HAIR, width=3)

    # PAINEL 1: VISTA DE FRENTE
    draw.text((84, 210), "1. VISTA DE FRENTE (EM PÉ)", font=FONT_CARD_H, fill=SAGE)
    draw.text((84, 254), "Pés juntos, corpo relaxado e fita nivelada", font=FONT_SMALL, fill=MUTED)

    cx = 435
    # Silhueta frontal simplificada bem proporcionada (tronco -> cintura -> quadril -> coxas/joelhos)
    front_pts = [
        (cx - 108, 340),
        (cx - 94, 460),   # cintura
        (cx - 148, 635),  # quadril
        (cx - 144, 795),  # coxa externa
        (cx - 122, 1040),
        (cx - 104, 1270), # joelho dir
        (cx - 28, 1270),
        (cx - 16, 1020),
        (cx, 785),        # virilha
        (cx + 16, 1020),
        (cx + 28, 1270),  # joelho esq
        (cx + 104, 1270),
        (cx + 122, 1040),
        (cx + 144, 795),  # coxa externa
        (cx + 148, 635),  # quadril
        (cx + 94, 460),   # cintura
        (cx + 108, 340),
    ]
    draw.polygon(front_pts, fill=SKIN, outline=SKIN_OUTLINE, width=5)

    # Faixa Cintura (1)
    y_cint = 460
    draw.rounded_rectangle([cx - 98, y_cint - 10, cx + 98, y_cint + 10], radius=10, fill=SAGE)
    draw_badge(draw, cx - 134, y_cint, "1", SAGE)
    draw_pill_label(draw, cx + 114, y_cint - 23, f"Cintura {fmt_cm(e['cinturaCm'])}", SAGE_SOFT, SAGE, SAGE)

    # Faixa Quadril (2)
    y_quad = 635
    draw.rounded_rectangle([cx - 152, y_quad - 10, cx + 152, y_quad + 10], radius=10, fill=TERRACOTTA)
    draw_badge(draw, cx - 188, y_quad, "2", TERRACOTTA)
    draw_pill_label(draw, cx + 164, y_quad - 23, f"Quadril {fmt_cm(e['quadrilCm'])}", TERRACOTTA_SOFT, TERRACOTTA, TERRACOTTA)

    # Faixa Coxa (3)
    y_coxa = 838
    draw.rounded_rectangle([cx + 4, y_coxa - 10, cx + 146, y_coxa + 10], radius=10, fill=BLUE)
    draw_badge(draw, cx - 32, y_coxa, "3", BLUE)
    draw_pill_label(draw, cx + 158, y_coxa - 23, f"Coxa {fmt_cm(e['coxaCm'])}", BLUE_SOFT, BLUE, BLUE)

    draw.rounded_rectangle([84, 1295, 788, 1442], radius=16, fill=PANEL)
    draw_wrapped(
        draw, 108, 1318,
        "Em tecido plano (sem elastano), a largura real da peça depende dessas 3 voltas sem apertar a fita.",
        FONT_SMALL, INK, 656, 34,
    )

    # PAINEL 2: VISTA DE PERFIL
    draw.text((898, 210), "2. VISTA DE PERFIL (NO ESPELHO)", font=FONT_CARD_H, fill=SAGE)
    draw.text((898, 254), "Garante que a fita não escorregue atrás", font=FONT_SMALL, fill=MUTED)

    sx = 1200
    # Perfil voltado para esquerda (frente à esquerda, bumbum/costas à direita)
    side_pts = [
        (sx - 56, 340),
        (sx - 58, 465),   # cintura frente (barriga)
        (sx - 72, 620),   # baixo ventre
        (sx - 66, 820),   # coxa frente
        (sx - 50, 1270),  # perna frente
        (sx + 48, 1270),  # perna trás
        (sx + 68, 860),   # trás da coxa
        (sx + 108, 705),  # dobra abaixo do bumbum
        (sx + 126, 635),  # PONTO MAIS SALIENTE DO BUMBUM
        (sx + 92, 535),   # transição lombar
        (sx + 60, 460),   # cintura trás
        (sx + 76, 340),
    ]
    draw.polygon(side_pts, fill=SKIN, outline=SKIN_OUTLINE, width=5)

    # Nivelamento no perfil
    draw.rounded_rectangle([sx - 64, 452, sx + 66, 472], radius=10, fill=SAGE)
    draw_badge(draw, sx - 102, 462, "1", SAGE)
    draw.text((sx + 84, 444), "Altura exata do cós", font=FONT_SMALL_B, fill=SAGE)

    draw.rounded_rectangle([sx - 78, 625, sx + 132, 645], radius=10, fill=TERRACOTTA)
    draw_badge(draw, sx - 116, 635, "2", TERRACOTTA)
    draw_wrapped(draw, sx + 148, 600, "Ponto mais alto do bumbum!", FONT_SMALL_B, TERRACOTTA, 240, 32)

    draw.rounded_rectangle([sx - 72, 830, sx + 74, 850], radius=10, fill=BLUE)
    draw_badge(draw, sx - 110, 840, "3", BLUE)
    draw_wrapped(draw, sx + 92, 816, "2 a 4 cm abaixo da dobra", FONT_SMALL_B, BLUE, 260, 32)

    draw.rounded_rectangle([898, 1295, 1602, 1442], radius=16, fill=WINE_SOFT, outline=WINE, width=2)
    draw_wrapped(
        draw, 922, 1315,
        "Erro comum #1: medir o quadril alto demais na cintura baixa. De lado, veja a fita passar na parte mais cheia do glúteo!",
        FONT_SMALL_B, WINE, 656, 34,
    )

    # PAINEL 3: CHECKLIST NUMERADO COM OS VALORES DO SHORT
    draw.text((1712, 210), "3. SUAS MEDIDAS REGISTRADAS", font=FONT_CARD_H, fill=SAGE)
    draw.text((1712, 254), "Confira na fita métrica se bate com o seu corpo", font=FONT_SMALL, fill=MUTED)

    itens = [
        (
            "1", "CINTURA (ALTURA DO CÓS)", fmt_cm(e["cinturaCm"]), SAGE, SAGE_SOFT,
            "Passe a fita nivelada na altura onde você gosta que o elástico apoie (sem encolher a barriga).",
            "Se a fita ficar justa demais, o elástico vai marcar quando sentar.",
        ),
        (
            "2", "QUADRIL (PARTE MAIS LARGA)", fmt_cm(e["quadrilCm"]), TERRACOTTA, TERRACOTTA_SOFT,
            "Contorne o bumbum na parte mais saliente com os pés juntos e fita paralela ao chão.",
            "Medida menor que a real trava o shorts na hora de vestir sem zíper!",
        ),
        (
            "3", "COXA (VOLTA DE UMA PERNA)", fmt_cm(e["coxaCm"]), BLUE, BLUE_SOFT,
            "Envolva a parte mais larga de uma coxa em pé, cerca de 2 a 4 cm abaixo da virilha, deixando 1 dedo folgado.",
            "Define a largura livre da barra para não apertar nem subir ao caminhar.",
        ),
    ]

    cy_card = 310
    for num, titulo, valor, cor, fundo_soft, onde, cuidado in itens:
        draw.rounded_rectangle([1712, cy_card, 2476, cy_card + 314], radius=18, fill=fundo_soft, outline=cor, width=3)
        draw_badge(draw, 1756, cy_card + 44, num, cor)
        draw.text((1798, cy_card + 24), titulo, font=FONT_BODY_B, fill=cor)
        tw_val = draw.textlength(valor, font=FONT_BIG_VAL)
        draw.text((2448 - tw_val, cy_card + 18), valor, font=FONT_BIG_VAL, fill=INK)

        yy = cy_card + 86
        yy = draw_wrapped(draw, 1740, yy, f"Onde medir: {onde}", FONT_SMALL, INK, 708, 32)
        yy += 10
        draw_wrapped(draw, 1740, yy, f"Atenção: {cuidado}", FONT_SMALL_B, cor, 708, 32)
        cy_card += 334

    draw.rounded_rectangle([1712, 1295, 2476, 1442], radius=16, fill=SAGE_SOFT, outline=SAGE, width=2)
    draw_wrapped(
        draw, 1738, 1318,
        "Próxima imagem (02): veja o único jeito CERTO de medir a Altura do Gancho Sentada na cadeira dura!",
        FONT_SMALL_B, SAGE, 712, 34,
    )

    out = img.resize((W1, H1), Image.Resampling.LANCZOS)
    out.save(destino, format="PNG", optimize=True)


def gerar_png_gancho_sentada(dados, destino):
    e = dados["entradas"]
    m = dados.get("medidas", {})
    id_peca = dados.get("id", "short")
    sentada_txt = fmt_cm(e["alturaGanchoSentadaCm"])
    frente_txt = fmt_cm(m.get("ganchoFrenteComCosCm", e["alturaGanchoSentadaCm"]))
    costas_txt = fmt_cm(m.get("ganchoCostasComCosCm", e["alturaGanchoSentadaCm"]))

    img = Image.new("RGB", (W2, H2), PAPER)
    draw = ImageDraw.Draw(img)

    draw_header(
        draw,
        f"COSTUREIRA LAB · PASSO 1 DO BRIEFING · {id_peca.upper()}",
        "Regra Crítica: Como Medir a Altura do Gancho Sentada",
        f"Registrada: {sentada_txt}",
    )

    c_left = (46, 176, 1254, 1248)
    c_right = (1306, 176, 2514, 1248)
    draw.rounded_rectangle(c_left, radius=24, fill=CARD, outline=SAGE, width=4)
    draw.rounded_rectangle(c_right, radius=24, fill=CARD, outline=WINE, width=4)

    # ===== CARD ESQUERDO: JEITO CERTO =====
    draw_pill_label(draw, 84, 206, "OK · CERTO — FAÇA ASSIM (RETA VERTICAL)", SAGE, WHITE)
    draw.text((84, 270), "Sentada reta em cadeira DURA (sem almofada)", font=FONT_CARD_H, fill=INK)

    # Cadeira dura de perfil
    seat_y = 780
    draw.line([(470, 390), (470, seat_y), (850, seat_y)], fill=CHAIR, width=14)
    draw.line([(495, seat_y), (495, 1020)], fill=CHAIR, width=12)
    draw.line([(815, seat_y), (815, 1020)], fill=CHAIR, width=12)
    draw.text((545, seat_y + 22), "Assento plano e duro", font=FONT_SMALL_B, fill=MUTED)

    # Pessoa sentada (tronco ereto, coxa horizontal no assento, perna descendo a 90°)
    seated_body = [
        (515, 355),   # costas cima
        (640, 355),   # barriga cima
        (650, 505),   # linha cintura frente
        (675, 625),   # topo coxa frente
        (895, 635),   # joelho cima
        (955, 680),   # joelho frente
        (955, 995),   # canela
        (845, 995),   # panturrilha
        (845, seat_y - 6),  # atras do joelho encostado no assento
        (515, seat_y - 6),  # bumbum apoiado no assento
        (515, 505),   # linha cintura costas
    ]
    draw.polygon(seated_body, fill=SKIN, outline=SKIN_OUTLINE, width=5)
    # Linha da cintura no corpo sentado
    y_cos = 505
    draw.rounded_rectangle([512, y_cos - 8, 654, y_cos + 8], radius=8, fill=TERRACOTTA)
    draw.text((675, y_cos - 18), "Topo do cós (cintura)", font=FONT_SMALL_B, fill=TERRACOTTA)

    # Cota RETA VERTICAL do topo do cos ate o assento
    x_fita = 385
    draw_dashed_line(draw, x_fita - 10, y_cos, 512, y_cos, SAGE, width=4, dash=12, gap=10)
    draw_dashed_line(draw, x_fita - 10, seat_y, 515, seat_y, SAGE, width=4, dash=12, gap=10)
    draw_v_arrow(draw, x_fita, y_cos, seat_y, SAGE, width=8, head=18)

    draw.rounded_rectangle([88, 560, 360, 725], radius=18, fill=SAGE_SOFT, outline=SAGE, width=3)
    draw.text((112, 580), "RETA VERTICAL", font=FONT_SMALL_B, fill=SAGE)
    draw.text((112, 620), sentada_txt, font=FONT_BIG_VAL, fill=INK)
    draw.text((112, 675), "(pela lateral)", font=FONT_SMALL, fill=MUTED)

    yy = 1058
    yy = draw_wrapped(draw, 84, yy, "1. Sente-se com as costas retas em uma cadeira dura (não use sofá nem cadeira estofada fofa).", FONT_BODY, INK, 1130, 36)
    yy += 8
    draw_wrapped(draw, 84, yy, "2. Coloque a fita RETA na lateral: do topo do cós até encostar na madeira do assento.", FONT_BODY_B, SAGE, 1130, 36)

    # ===== CARD DIREITO: JEITO ERRADO =====
    draw_pill_label(draw, 1344, 206, "X · ERRADO — NUNCA FAÇA ASSIM", WINE, WHITE)
    draw.text((1344, 270), "Não contorne entre as pernas para este campo", font=FONT_CARD_H, fill=WINE)

    # Desenho ilustrativo da fita passando por baixo (contorno em U) + X vermelho
    rx_c = 1900
    torso_err = [
        (rx_c - 100, 360),
        (rx_c - 90, 505),
        (rx_c - 142, 665),
        (rx_c - 134, 930),
        (rx_c - 22, 930),
        (rx_c, 775),
        (rx_c + 22, 930),
        (rx_c + 134, 930),
        (rx_c + 142, 665),
        (rx_c + 90, 505),
        (rx_c + 100, 360),
    ]
    draw.polygon(torso_err, fill=SKIN, outline=SKIN_OUTLINE, width=5)
    # Fita passando errado no meio das pernas
    draw_dashed_line(draw, rx_c, 505, rx_c, 805, WINE, width=10, dash=20, gap=12)
    draw.ellipse([rx_c - 18, 785, rx_c + 18, 821], fill=WINE)
    # Grande X vermelho por cima
    draw.line([(rx_c - 170, 470), (rx_c + 170, 860)], fill=WINE, width=16)
    draw.line([(rx_c + 170, 470), (rx_c - 170, 860)], fill=WINE, width=16)
    draw_pill_label(draw, rx_c + 185, 620, "NÃO USE A CURVA EM U!", WINE_SOFT, WINE, WINE)

    yy_r = 1058
    yy_r = draw_wrapped(
        draw, 1344, yy_r,
        "• Passar a fita entre as pernas mede a COSTURA CURVA DO GANCHO (muito mais comprida).",
        FONT_BODY, INK, 1130, 36,
    )
    yy_r += 8
    draw_wrapped(
        draw, 1344, yy_r,
        "• Se digitar essa curva aqui, o molde achará o corpo enorme e deixará o gancho caído!",
        FONT_BODY_B, WINE, 1130, 36,
    )

    # ===== FAIXA DE RESUMO NO RODAPE =====
    draw.rounded_rectangle([46, 1276, 2514, 1468], radius=22, fill=SAGE_SOFT, outline=SAGE, width=3)
    draw.text((84, 1298), "COMO O MOTOR USA ESSA MEDIDA NO SEU MOLDE", font=FONT_BODY_B, fill=SAGE)
    draw_wrapped(
        draw, 84, 1344,
        f"Com a sua altura vertical sentada de {sentada_txt}, o Costureira Lab calcula automaticamente a folga de movimento (+1,5 cm) "
        f"e traça a costura curva completa para você: Gancho Frente = {frente_txt} e Gancho Costas = {costas_txt}.",
        FONT_BODY, INK, 2390, 38,
    )

    out = img.resize((W1, H1), Image.Resampling.LANCZOS)
    out.save(destino, format="PNG", optimize=True)


def main():
    cli = argparse.ArgumentParser()
    cli.add_argument("--dados", type=Path, required=True)
    cli.add_argument("--saida", type=Path, required=True)
    args = cli.parse_args()

    dados = json.loads(args.dados.read_text(encoding="utf-8"))
    out_dir = args.saida.resolve()
    out_dir.mkdir(parents=True, exist_ok=True)

    p1 = out_dir / "01-onde-medir-em-pe.png"
    p2 = out_dir / "02-onde-medir-gancho-sentada.png"
    gerar_png_em_pe(dados, p1)
    gerar_png_gancho_sentada(dados, p2)
    print("PNGS_MEDICAO_OK", json.dumps([str(p1), str(p2)]))


if __name__ == "__main__":
    main()
