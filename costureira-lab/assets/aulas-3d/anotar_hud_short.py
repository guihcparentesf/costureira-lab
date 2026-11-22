"""Aplica HUD didatico nos quadros 3D (passo-01..03.png) e gera overlays RGBA 1120x700 sincronizados (1 -> 2 -> 3) para o video aula.mp4."""
import argparse
import json
from pathlib import Path
import re
import textwrap
from PIL import Image, ImageDraw, ImageFont


parser = argparse.ArgumentParser()
parser.add_argument("dados", type=Path)
parser.add_argument("saida", type=Path)
parser.add_argument("--aula", default="")
ARGS = parser.parse_args()

DADOS = json.loads(ARGS.dados.read_text(encoding="utf-8"))
FPS = int(DADOS.get("fps", 12))
SEGUNDOS = int(DADOS.get("segundos", 4))
QUADROS_PASSO = FPS * SEGUNDOS
ELASTICO_CM = str(DADOS.get("entradas", {}).get("larguraElasticoCm", "")).replace(".", ",")
ELASTICO_ROTULO = f"Elástico {ELASTICO_CM} cm" if ELASTICO_CM else "Elástico"

fontes_dir = Path("C:/Windows/Fonts")
f_path_bold = str(fontes_dir / "segoeuib.ttf") if (fontes_dir / "segoeuib.ttf").is_file() else str(fontes_dir / "arialbd.ttf")
f_path_reg = str(fontes_dir / "segoeui.ttf") if (fontes_dir / "segoeui.ttf").is_file() else f_path_bold
try:
    f_cap = ImageFont.truetype(f_path_bold, 18)
    f_tit = ImageFont.truetype(f_path_bold, 29)
    f_sub = ImageFont.truetype(f_path_bold, 18)
    f_num = ImageFont.truetype(f_path_bold, 21)
    f_cal = ImageFont.truetype(f_path_bold, 19)
    f_leg = ImageFont.truetype(f_path_bold, 15)

    # Fontes para o video 1120x700
    fv_cap = ImageFont.truetype(f_path_bold, 14)
    fv_tit = ImageFont.truetype(f_path_bold, 21)
    fv_sub = ImageFont.truetype(f_path_bold, 13)
    fv_intro = ImageFont.truetype(f_path_bold, 14)
    fv_item_b = ImageFont.truetype(f_path_bold, 15)
    fv_item_r = ImageFont.truetype(f_path_reg, 15)
    fv_leg = ImageFont.truetype(f_path_bold, 13)
except Exception:
    f_cap = f_tit = f_sub = f_num = f_cal = f_leg = ImageFont.load_default()
    fv_cap = fv_tit = fv_sub = fv_intro = fv_item_b = fv_item_r = fv_leg = ImageFont.load_default()


def extrair_itens_acao(texto_acao: str):
    linhas = [l.strip() for l in str(texto_acao or "").split("\n") if l.strip()]
    intro = ""
    itens = []
    for l in linhas:
        m = re.match(r"^(\d+[\.\)]|[•\-])\s*(.+)$", l)
        if m:
            itens.append(m.group(2))
        elif not itens and not intro:
            intro = l
        else:
            itens.append(l)
    if not itens and intro:
        itens.append(intro)
        intro = ""
    return intro, itens


def gerar_overlays_video(pasta_aula: Path, idx_cap: int, total_caps: int, roteiro: dict):
    tmp_dir = pasta_aula / "tmp_hud"
    tmp_dir.mkdir(parents=True, exist_ok=True)
    vw, vh = 1120, 700
    total_passos = len(roteiro["etapas"])
    manifest = []

    for idx_passo, etapa in enumerate(roteiro["etapas"]):
        intro, itens = extrair_itens_acao(etapa.get("acao", ""))
        n_beats = max(1, min(3, len(itens)))
        f_passo_ini = idx_passo * QUADROS_PASSO + 1
        f_passo_fim = (idx_passo + 1) * QUADROS_PASSO

        for beat in range(n_beats):
            b_ini = f_passo_ini + (beat * QUADROS_PASSO) // n_beats
            b_fim = f_passo_fim if beat == n_beats - 1 else (f_passo_ini + ((beat + 1) * QUADROS_PASSO) // n_beats - 1)

            ov = Image.new("RGBA", (vw, vh), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)

            # 1. Faixa editorial superior (0..78 px)
            d.rectangle([0, 0, vw, 78], fill=(18, 46, 43, 238))
            badge_txt = f"CAPÍTULO {idx_cap} DE {total_caps} · PASSO {idx_passo + 1} DE {total_passos}"
            bw_badge = int(d.textlength(badge_txt, font=fv_cap)) + 26
            d.rounded_rectangle([18, 9, 18 + bw_badge, 31], radius=6, fill=(214, 118, 60, 255))
            d.text((31, 11), badge_txt, fill=(255, 255, 255, 255), font=fv_cap)
            d.text((28 + bw_badge, 11), roteiro["titulo"].upper(), fill=(192, 226, 218, 255), font=fv_cap)
            d.text((18, 33), etapa["titulo"], fill=(255, 255, 255, 255), font=fv_tit)

            lado_vis = etapa.get("ladoVisivel", "")
            margem_txt = etapa.get("margem", "")
            d.text(
                (18, 58),
                f"NA MESA: {lado_vis}   |   MARGEM: {margem_txt}",
                fill=(255, 224, 165, 255),
                font=fv_sub,
            )

            # 2. Quadro inferior de instrucoes passo a passo (1 -> 2 -> 3 sincronizado)
            linhas_preparadas = []
            for i_it, txt_it in enumerate(itens[:4]):
                quebradas = textwrap.wrap(txt_it, width=96)[:2]
                linhas_preparadas.append((i_it, quebradas))

            total_linhas = sum(len(q) for _, q in linhas_preparadas)
            h_box = 32 + total_linhas * 21 + len(linhas_preparadas) * 7 + (20 if intro else 0)
            y_box_fim = vh - 36
            y_box_ini = max(440, y_box_fim - h_box)

            d.rounded_rectangle(
                [14, y_box_ini, vw - 14, y_box_fim],
                radius=10,
                fill=(16, 36, 34, 226),
                outline=(72, 128, 118, 210),
                width=2,
            )

            cy = y_box_ini + 8
            if intro:
                intro_curta = intro if len(intro) <= 105 else intro[:102] + "..."
                d.text((28, cy), intro_curta, fill=(195, 226, 218, 255), font=fv_intro)
                cy += 21

            ativo_idx = min(len(linhas_preparadas) - 1, beat)
            for i_it, quebradas in linhas_preparadas:
                eh_ativo = i_it == ativo_idx
                h_item = len(quebradas) * 20 + 6
                if eh_ativo:
                    d.rounded_rectangle(
                        [22, cy - 2, vw - 22, cy + h_item - 2],
                        radius=7,
                        fill=(86, 52, 22, 245),
                        outline=(245, 174, 98, 255),
                        width=2,
                    )
                cor_bolinha = (224, 118, 56, 255) if eh_ativo else (48, 92, 85, 235)
                d.ellipse([28, cy + 1, 50, cy + 23], fill=cor_bolinha)
                num_s = str(i_it + 1)
                nw = int(d.textlength(num_s, font=fv_cap))
                d.text((39 - nw // 2, cy + 3), num_s, fill=(255, 255, 255, 255), font=fv_cap)

                fonte_linha = fv_item_b if eh_ativo else fv_item_r
                cor_texto = (255, 246, 205, 255) if eh_ativo else (226, 236, 234, 235)
                for idx_l, l_txt in enumerate(quebradas):
                    d.text((58, cy + idx_l * 20 + 1), l_txt, fill=cor_texto, font=fonte_linha)
                cy += h_item + 3

            # 3. Barra fina inferior de legenda de cores (y = 666..700)
            d.rectangle([0, vh - 32, vw, vh], fill=(22, 44, 42, 245))
            itens_leg = [
                ((212, 122, 66), "DIREITO (Estampa / fora)"),
                ((180, 214, 206), "AVESSO (Liso / dentro)"),
                ((222, 26, 88), "COSTURAR AGORA (Rosa)"),
                ((15, 110, 99), "Costura pronta (Verde)"),
                ((244, 241, 222), f"{ELASTICO_ROTULO} / Viés 45°"),
            ]
            lx = 18
            for rgb_c, rotulo in itens_leg:
                d.rounded_rectangle(
                    [lx, vh - 24, lx + 16, vh - 8],
                    radius=4,
                    fill=(*rgb_c, 255),
                    outline=(255, 255, 255, 255),
                    width=1,
                )
                d.text((lx + 22, vh - 24), rotulo, fill=(242, 246, 244, 255), font=fv_leg)
                lx += int(d.textlength(rotulo, font=fv_leg)) + 44

            nome_png = f"hud-p{idx_passo + 1:02d}-b{beat + 1:02d}.png"
            caminho_png = tmp_dir / nome_png
            ov.save(caminho_png)
            manifest.append({
                "name": f"HUD_P{idx_passo + 1}_B{beat + 1}",
                "path": str(caminho_png),
                "frame_start": b_ini,
                "frame_end": b_fim,
            })

    (tmp_dir / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


total_aulas = len(DADOS["aulas"])
for idx_cap, roteiro in enumerate(DADOS["aulas"], 1):
    if ARGS.aula and roteiro["id"] != ARGS.aula:
        continue
    pasta_aula = ARGS.saida / roteiro["id"]
    if not pasta_aula.is_dir():
        continue

    # Gera overlays transparentes 1120x700 para o video MP4
    gerar_overlays_video(pasta_aula, idx_cap, total_aulas, roteiro)

    # Anota quadros estaticos HD passo-01..03.png
    for idx_passo, etapa in enumerate(roteiro["etapas"]):
        png_path = pasta_aula / f"passo-{idx_passo + 1:02d}.png"
        if not png_path.is_file():
            continue
        im = Image.open(png_path).convert("RGBA")
        w, h = im.size
        overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        # 1. Faixa superior escura limpa
        draw.rectangle([0, 0, w, 120], fill=(22, 54, 52, 245))
        badge_txt = f"CAPÍTULO {idx_cap} DE {total_aulas} · PASSO {idx_passo + 1} DE {len(roteiro['etapas'])}"
        bw_b = int(draw.textlength(badge_txt, font=f_cap)) + 28
        draw.rounded_rectangle([24, 14, 24 + bw_b, 44], radius=8, fill=(212, 122, 66, 255))
        draw.text((38, 17), badge_txt, fill=(255, 255, 255, 255), font=f_cap)
        draw.text((38 + bw_b, 17), roteiro["titulo"].upper(), fill=(195, 226, 218, 255), font=f_cap)
        draw.text((26, 49), etapa["titulo"], fill=(255, 255, 255, 255), font=f_tit)

        lado_vis = etapa.get("ladoVisivel", "")
        margem_txt = etapa.get("margem", "")
        draw.text(
            (26, 89),
            f"O QUE VOCÊ VÊ: {lado_vis}   |   MARGEM: {margem_txt}",
            fill=(255, 224, 168, 255),
            font=f_sub,
        )

        # 2. Baloes explicativos numerados (Callouts 1, 2, 3)
        for c_info in etapa.get("callouts", []):
            bx, by = int(c_info["x"]), int(c_info["y"])
            ax, ay = int(c_info["ax"]), int(c_info["ay"])
            texto = c_info["texto"]
            num = str(c_info["num"])

            tw = int(draw.textlength(texto, font=f_cal))
            bw = tw + 86
            bh = 54
            bx = max(16, min(w - bw - 16, bx))
            by = max(134, min(h - bh - 72, by))

            cx_box = bx + bw // 2
            cy_box = by + bh // 2

            draw.line([(cx_box, cy_box), (ax, ay)], fill=(255, 255, 255, 235), width=7)
            draw.line([(cx_box, cy_box), (ax, ay)], fill=(222, 26, 88, 255), width=3)
            draw.ellipse(
                [ax - 11, ay - 11, ax + 11, ay + 11],
                fill=(222, 26, 88, 255),
                outline=(255, 255, 255, 255),
                width=3,
            )

            draw.rounded_rectangle(
                [bx, by, bx + bw, by + bh],
                radius=12,
                fill=(255, 253, 247, 250),
                outline=(24, 62, 58, 255),
                width=3,
            )
            draw.ellipse([bx + 10, by + 8, bx + 46, by + 44], fill=(222, 26, 88, 255))
            nw = int(draw.textlength(num, font=f_num))
            draw.text((bx + 28 - nw // 2, by + 13), num, fill=(255, 255, 255, 255), font=f_num)
            draw.text((bx + 58, by + 14), texto, fill=(22, 46, 44, 255), font=f_cal)

        # 3. Barra inferior de legenda visual
        draw.rectangle([0, h - 52, w, h], fill=(26, 48, 46, 244))
        itens_leg = [
            ((212, 122, 66), "DIREITO (Lado estampado / fora)"),
            ((180, 214, 206), "AVESSO (Lado liso / dentro)"),
            ((222, 26, 88), "COSTURAR AGORA (Linha rosa)"),
            ((15, 110, 99), "Costura já pronta (Linha verde)"),
            ((244, 241, 222), f"{ELASTICO_ROTULO} / Molde"),
        ]
        lx = 22
        for rgb_c, rotulo in itens_leg:
            draw.rounded_rectangle(
                [lx, h - 39, lx + 24, h - 15],
                radius=5,
                fill=(*rgb_c, 255),
                outline=(255, 255, 255, 255),
                width=2,
            )
            draw.text((lx + 32, h - 37), rotulo, fill=(245, 247, 245, 255), font=f_leg)
            tw_l = int(draw.textlength(rotulo, font=f_leg))
            lx += tw_l + 56

        final = Image.alpha_composite(im, overlay).convert("RGB")
        final.save(png_path, quality=95)
