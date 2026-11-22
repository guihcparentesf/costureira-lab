"""Renderizador 3D didatico para iniciantes (NOOB-friendly) do Costureira Lab no Blender 5.2."""
import argparse
import json
import math
from pathlib import Path
import random
import subprocess
import sys

import bpy
from mathutils import Matrix, Vector


ARG = argparse.ArgumentParser()
ARG.add_argument("--dados", type=Path, required=True)
ARG.add_argument("--saida", type=Path, required=True)
ARG.add_argument("--aula")
ARGS = ARG.parse_args(sys.argv[sys.argv.index("--") + 1:])
DADOS = json.loads(ARGS.dados.read_text(encoding="utf-8"))
FPS = DADOS.get("fps", 12)
FRAMES = FPS * DADOS.get("segundos", 4)
PECAS = {p["id"]: p for p in DADOS["pecas"]}
MED = DADOS["medidas"]
ENT = DADOS["entradas"]


def cor(hexadecimal):
    def linear(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(linear(int(hexadecimal[i:i + 2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def material(nome, tom):
    valor = bpy.data.materials.new(nome)
    valor.diffuse_color = cor(tom)
    return valor


def materiais():
    return {
        nome: material(nome, tom)
        for nome, tom in {
            "direito": "d47a42",     # Terracota vibrante (Lado DIREITO / Estampado)
            "avesso": "b4d6ce",      # Azul-agua claro (Lado AVESSO / Liso)
            "borda": "8f755f",
            "onca": "612915",        # Motivo escuro da estampa do direito
            "miolo": "f5d4a6",       # Centro claro da estampa do direito
            "linha": "0f6e63",       # Verde-esmeralda (Costura pronta)
            "rosa": "de1a58",        # Rosa-magenta vibrante (Costurar AGORA)
            "reforco": "ff9f1c",     # Amarelo-ouro (2a costura de reforco / travas)
            "metal": "7d8c94",
            "cabeca": "e63946",      # Cabeca vermelha do alfinete
            "dourado": "e9b44c",     # Alfinete de seguranca dourado
            "elastico": "f4f1de",    # Elastico 4 cm branco-creme
            "papel": "ede9df",       # Mesa clara
            "molde": "fffdf7",       # Papel do molde A4
            "escuro": "183133",
            "claro": "ffffff",
        }.items()
    }


def ponto(p, dx=0, dy=0, espelho=False, z=0):
    return (dx + (-p[0] if espelho else p[0]), dy - p[1], z)


def lado_dentro(p, pol):
    x, y = p
    dentro = False
    for (a, b), (c, d) in zip(pol, pol[1:] + pol[:1]):
        if (b > y) != (d > y) and x < (c - a) * (y - b) / (d - b) + a:
            dentro = not dentro
    return dentro


def cm(n):
    return str(round(n, 2)).removesuffix(".0").replace(".", ",")


class Cena:
    def __init__(self, roteiro, idx_cap=1):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.m = materiais()
        self.roteiro = roteiro
        self.idx_cap = idx_cap
        self.objetos = []
        self.indice = 0
        self.inicio = 1
        self.fim = 1
        self.quadros = []
        fontes = Path("C:/Windows/Fonts")
        self.fonte = bpy.data.fonts.load(str(fontes / "segoeui.ttf")) if (fontes / "segoeui.ttf").is_file() else None
        self.negrito = bpy.data.fonts.load(str(fontes / "segoeuib.ttf")) if (fontes / "segoeuib.ttf").is_file() else self.fonte
        s = self.scene
        s.render.engine = "BLENDER_WORKBENCH"
        s.render.fps = FPS
        s.render.film_transparent = False
        s.view_settings.view_transform = "Standard"
        sh = s.display.shading
        sh.light = "STUDIO"
        sh.studio_light = "paint.sl"
        sh.color_type = "MATERIAL"
        sh.show_shadows = False
        sh.show_cavity = True
        sh.cavity_type = "BOTH"
        sh.curvature_ridge_factor = 1.25
        sh.curvature_valley_factor = 0.85
        sh.show_specular_highlight = True
        sh.background_type = "WORLD"
        s.world = bpy.data.worlds.new("Mesa clara")
        s.world.color = cor("ebe8de")[:3]
        s.display.render_aa = "8"

    def obj(self, nome, dados=None):
        obj = bpy.data.objects.new(nome, dados)
        self.scene.collection.objects.link(obj)
        if dados is None or dados.__class__.__name__ != "Camera":
            self.objetos.append(obj)
        return obj

    def grupo(self, nome):
        return self.obj(nome)

    def geometria(self, nome, vertices, faces, materiais_mesh, indices=None, pai=None):
        mesh = bpy.data.meshes.new(nome)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = self.obj(nome, mesh)
        obj.parent = pai
        for mat in materiais_mesh:
            mesh.materials.append(self.m[mat])
        if indices is not None:
            for face, indice in zip(mesh.polygons, indices):
                face.material_index = indice
        return obj

    def tecido(self, nome, xyz, frente=True, textura=True, pai=None, esp=1.8, mat_topo=None):
        pol = [(x, y) for x, y, _ in xyz]
        area = sum(a * d - b * c for (a, b), (c, d) in zip(pol, pol[1:] + pol[:1]))
        if area < 0:
            xyz = list(reversed(xyz))
            pol = list(reversed(pol))
        n = len(xyz)
        verts = xyz + [(x, y, z - esp) for x, y, z in xyz]
        faces = [list(range(n)), list(range(2 * n - 1, n - 1, -1))]
        faces.extend((i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n))
        topo = mat_topo or ("direito" if frente else "avesso")
        baixo = "avesso" if frente else "direito"
        self.geometria(nome, verts, faces, [topo, baixo, "borda"], [0, 1] + [2] * n, pai)
        if not textura:
            return
        self.manchas(pol, xyz[0][2] + 0.08 if frente else xyz[0][2] - esp - 0.08, pai)

    def manchas(self, pol, z, pai):
        x0, x1 = min(x for x, y in pol), max(x for x, y in pol)
        y0, y1 = min(y for x, y in pol), max(y for x, y in pol)
        rng = random.Random(11)
        passo = max(20, math.sqrt(max(1, (x1 - x0) * (y1 - y0)) / 380))
        vertices, faces, indices = [], [], []
        for i in range(int((x1 - x0) / passo) + 1):
            for j in range(int((y1 - y0) / passo) + 1):
                x = x0 + (i + 0.2 + rng.random() * 0.56) * passo
                y = y0 + (j + 0.2 + rng.random() * 0.56) * passo
                r = passo * (0.18 + rng.random() * 0.12)
                pontos = [
                    (
                        x + math.cos(a * math.tau / 8) * r,
                        y + math.sin(a * math.tau / 8) * r,
                    )
                    for a in range(8)
                ]
                if not all(lado_dentro(p, pol) for p in pontos):
                    continue
                for fator, altura, indice in ((1.0, z, 0), (0.50, z + (0.03 if z >= 0 else -0.03), 1)):
                    ini = len(vertices)
                    vertices.extend((x + (a - x) * fator, y + (b - y) * fator, altura) for a, b in pontos)
                    faces.append(tuple(range(ini, ini + 8)))
                    indices.append(indice)
        if faces:
            self.geometria("estampa direito", vertices, faces, ["onca", "miolo"], indices, pai)

    def plano(self, nome, ps, dx=0, dy=0, z=0, espelho=False, frente=True, pai=None, textura=True, mat_topo=None):
        self.tecido(nome, [ponto(p, dx, dy, espelho, z) for p in ps], frente, textura, pai, mat_topo=mat_topo)

    def fio(self, nome, ps, raio=2.0, tom="linha", pai=None, animar=None):
        dados = bpy.data.curves.new(nome, "CURVE")
        dados.dimensions = "3D"
        dados.bevel_depth = raio
        dados.bevel_resolution = 3
        caminho = dados.splines.new("POLY")
        caminho.points.add(len(ps) - 1)
        for alvo, xyz in zip(caminho.points, ps):
            alvo.co = (*xyz, 1)
        dados.materials.append(self.m[tom])
        obj = self.obj(nome, dados)
        obj.parent = pai
        if animar:
            dados.bevel_factor_end = 0
            dados.keyframe_insert(data_path="bevel_factor_end", frame=self.marco(animar[0]))
            dados.bevel_factor_end = 1
            dados.keyframe_insert(data_path="bevel_factor_end", frame=self.marco(animar[1]))
        return obj

    def seta_3d(self, nome, p_ini, p_fim, raio=3.0, tom="rosa", pai=None, animar=None):
        v0 = Vector(p_ini)
        v1 = Vector(p_fim)
        d = (v1 - v0).normalized()
        perp = Vector((-d.y, d.x, 0.0)).normalized()
        if perp.length < 1e-4:
            perp = Vector((1.0, 0.0, 0.0))
        self.fio(nome + "_corpo", [tuple(v0), tuple(v1)], raio, tom, pai, animar)
        asa = raio * 5.2
        p_esq = v1 - d * asa + perp * (asa * 0.65)
        p_dir = v1 - d * asa - perp * (asa * 0.65)
        self.fio(nome + "_ponta", [tuple(p_esq), tuple(v1), tuple(p_dir)], raio * 0.95, tom, pai)

    def esfera(self, nome, centro, r, tom, pai=None):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r, location=centro)
        obj = bpy.context.object
        obj.name = nome
        obj.data.materials.append(self.m[tom])
        obj.parent = pai
        self.objetos.append(obj)
        return obj

    def placa(self, nome, xyz, w, h, tom, pai=None):
        x, y, z = xyz
        return self.geometria(
            nome,
            [(x, y, z), (x + w, y, z), (x + w, y + h, z), (x, y + h, z)],
            [(0, 1, 2, 3)],
            [tom],
            pai=pai,
        )

    def pino(self, x, y, z, tamanho=22, atraso=8, horizontal=False):
        g = self.grupo("Alfinete")
        g.location = (x, y, z)
        p = (tamanho, 0, 3) if horizontal else (tamanho * 0.62, tamanho * 0.7, 3)
        self.fio("haste", [(0, 0, 0), (p[0] * 0.36, p[1] * 0.36, -0.34 * tamanho), p], tamanho * 0.06, "metal", g)
        self.esfera("cabeça do alfinete", p, tamanho * 0.20, "cabeca", g)
        self.chave(
            g,
            "location",
            [
                (0, (x - p[0] * 0.8, y - p[1] * 0.8, z + tamanho)),
                (atraso, (x - p[0] * 0.8, y - p[1] * 0.8, z + tamanho)),
                (atraso + 12, (x, y, z)),
            ],
        )
        return g

    def tubo_perna_3d(
        self,
        nome,
        cx=0.0,
        cy=0.0,
        z0=0.0,
        rx=95.0,
        ry=74.0,
        h_entreperna=130.0,
        h_frente=295.0,
        h_costas=365.0,
        direito_fora=True,
        lado_gancho=1,
        pai=None,
    ):
        """Constroi um tubo cilindrico 3D de perna com recorte em U do gancho 100% suave (sem degraus)."""
        g = self.grupo(nome)
        if pai:
            g.parent = pai
        g.location = (cx, cy, z0)

        n_theta = 48
        n_z = 20
        esp = 3.5

        verts_ext, verts_int = [], []
        faces_ext, faces_int = [], []

        for j in range(n_z):
            tz = j / (n_z - 1)
            for i in range(n_theta):
                ang = i * math.tau / n_theta
                c_gancho = math.cos(ang) * lado_gancho
                s_costas = math.sin(ang)
                h_cintura = h_frente + (h_costas - h_frente) * (0.5 + 0.5 * s_costas)
                # No lado do gancho (c_gancho > 0), a borda superior desce suavemente em curva U ate h_entreperna
                if c_gancho > 0.0:
                    recorte_u = c_gancho ** 1.45
                    h_topo_ang = h_cintura - (h_cintura - h_entreperna) * recorte_u
                else:
                    h_topo_ang = h_cintura
                z = tz * h_topo_ang
                escala_r = 0.94 + 0.10 * (z / max(1.0, h_costas))
                x = rx * escala_r * math.cos(ang)
                y = ry * escala_r * math.sin(ang)
                verts_ext.append((x, y, z))
                verts_int.append((x * (1.0 - esp / rx), y * (1.0 - esp / ry), z))

        for j in range(n_z - 1):
            for i in range(n_theta):
                ni = (i + 1) % n_theta
                a = j * n_theta + i
                b = j * n_theta + ni
                c_i = (j + 1) * n_theta + ni
                d = (j + 1) * n_theta + i
                faces_ext.append((a, b, c_i, d))
                faces_int.append((d, c_i, b, a))

        mat_ext = "direito" if direito_fora else "avesso"
        mat_int = "avesso" if direito_fora else "direito"
        self.geometria(nome + "_ext", verts_ext, faces_ext, [mat_ext], pai=g)
        self.geometria(nome + "_int", verts_int, faces_int, [mat_int], pai=g)

        v_pts = verts_ext if direito_fora else verts_int
        f_quads = faces_ext if direito_fora else faces_int
        normal_sinal = 1.0 if direito_fora else -1.0
        v_bolas, f_bolas = [], []
        for q_idx, (a, b, c_i, d) in enumerate(f_quads):
            if q_idx % 5 != 0:
                continue
            va, vb, vc, vd = (Vector(v_pts[k]) for k in (a, b, c_i, d))
            centro = (va + vb + vc + vd) * 0.25
            n_vec = Vector((centro.x, centro.y, 0.0)).normalized() * (0.9 * normal_sinal)
            t1 = (vb - va).normalized() * 6.0
            t2 = (vd - va).normalized() * 6.0
            base = len(v_bolas)
            for k in range(6):
                ak = k * math.tau / 6
                v_bolas.append(tuple(centro + n_vec + t1 * math.cos(ak) + t2 * math.sin(ak)))
            f_bolas.append(tuple(range(base, base + 6)))
        if f_bolas:
            self.geometria(nome + "_estampa", v_bolas, f_bolas, ["onca"], pai=g)

        # Borda suave da curva em U no topo do recorte
        pts_u = []
        for i in range(n_theta + 1):
            ang = (i % n_theta) * math.tau / n_theta
            if math.cos(ang) * lado_gancho >= -0.05:
                pts_u.append(verts_ext[(n_z - 1) * n_theta + (i % n_theta)])
        if len(pts_u) > 2:
            self.fio(nome + "_borda_u", pts_u, 1.8, "borda", g)

        x_lat = -lado_gancho * (rx + 2.0)
        x_ent = lado_gancho * (rx * 0.96 + 2.0)
        self.fio(nome + "_costura_lat", [(x_lat * 0.94, 0, 0), (x_lat * 1.03, 0, (h_frente + h_costas) * 0.5)], 2.4, "linha", g)
        self.fio(nome + "_costura_ent", [(x_ent * 0.95, 0, 0), (x_ent * 0.98, 0, h_entreperna)], 2.6, "linha", g)
        return g

    def short_montado_3d(self, nome, cx=0.0, cy=0.0, z0=0.0, h_cintura=295.0, pai=None):
        """Constroi o short 3D ja com as duas pernas e a pelve/gancho totalmente fechados pelo DIREITO."""
        g = self.grupo(nome)
        if pai:
            g.parent = pai
        g.location = (cx, cy, z0)
        # Duas pernas cilindricas na parte inferior (z=0 ate z=155)
        for sinal, sufixo in ((-1, "E"), (1, "D")):
            construir_anel_3d(self, f"{nome}_Perna_{sufixo}", sinal * 70, 0, 0, 76, 72, 155, "direito", "avesso", pai=g)
            self.fio(f"{nome}_Lat_{sufixo}", [(sinal * 147, 0, 0), (sinal * 148, 0, h_cintura)], 2.6, "linha", g)
            self.fio(f"{nome}_Ent_{sufixo}", [(sinal * 6, 0, 0), (sinal * 2, 0, 138)], 2.4, "linha", g)
        # Bloco pelve/quadril fechado (z=135 ate z=h_cintura)
        construir_anel_3d(self, f"{nome}_Pelve", 0, 0, 135, 146, 78, h_cintura - 135, "direito", "avesso", pai=g)
        # Costura central do gancho Frente e Costas unidas em U
        u_fechado = [(0, -79, h_cintura), (0, -79, 145), (0, 0, 132), (0, 79, 145), (0, 79, h_cintura)]
        self.fio(f"{nome}_Gancho_Unido", u_fechado, 3.2, "linha", g)
        return g

    def chave(self, obj, dado, valores):
        for desloc, valor in valores:
            setattr(obj, dado, valor)
            obj.keyframe_insert(data_path=dado, frame=self.marco(desloc))

    def marco(self, passo):
        return self.inicio + round(passo * FPS / 24)

    def quadro(self, alvo, largura, inclina=0.22, lado=0.0):
        self.inicio = self.indice * FRAMES + 1
        self.fim = self.inicio + FRAMES - 1
        self.objetos = []
        dados = bpy.data.cameras.new("Câmera ortográfica")
        dados.type = "ORTHO"
        dados.ortho_scale = largura
        dados.clip_start = 0.1
        dados.clip_end = 24000
        cam = self.obj("Vista didática", dados)
        dist = max(320, largura * 1.45)
        x, y, z = alvo
        cam.location = (x + dist * lado, y - dist * inclina, z + dist)
        normal = (cam.location - Vector(alvo)).normalized()
        horizontal = Vector((0, 1, 0)).cross(normal).normalized()
        vertical = normal.cross(horizontal)
        cam.rotation_euler = Matrix((horizontal, vertical, normal)).transposed().to_euler()
        cam["foco"] = alvo
        self.scene.timeline_markers.new("Etapa " + str(self.indice + 1), frame=self.inicio).camera = cam
        if self.indice == 0:
            self.scene.camera = cam
        self.placa("mesa", (-9000, -9000, -180), 18000, 18000, "papel")

    def fechar(self, quadro=None):
        self.quadros.append(self.fim - 2 if quadro is None else self.marco(quadro))
        for obj in self.objetos:
            for flag in ("hide_render", "hide_viewport"):
                for frame, escondido in (
                    (self.inicio - 1, True),
                    (self.inicio, False),
                    (self.fim, False),
                    (self.fim + 1, True),
                ):
                    setattr(obj, flag, escondido)
                    obj.keyframe_insert(data_path=flag, frame=frame)
            obj.hide_viewport = False
        self.indice += 1

    def anotar_png_didatico(self, png_path, idx_passo):
        """Aplica HUD didatico de alto contraste (titulos grandes, legenda de cores e baloes numerados 1-2-3)."""
        etapa = self.roteiro["etapas"][idx_passo]
        im = Image.open(png_path).convert("RGBA")
        w, h = im.size
        overlay = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        draw = ImageDraw.Draw(overlay)

        try:
            f_cap = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 19)
            f_tit = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 31)
            f_sub = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 19)
            f_num = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 22)
            f_cal = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 20)
            f_leg = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 17)
        except Exception:
            f_cap = f_tit = f_sub = f_num = f_cal = f_leg = ImageFont.load_default()

        # 1. Faixa superior escura limpa
        draw.rectangle([0, 0, w, 122], fill=(22, 54, 52, 245))
        draw.rounded_rectangle([24, 14, 290, 44], radius=8, fill=(212, 122, 66, 255))
        draw.text((38, 18), f"PASSO {self.idx_cap}.{idx_passo + 1} DE 5.{len(self.roteiro['etapas'])}", fill=(255, 255, 255, 255), font=f_cap)
        draw.text((308, 18), self.roteiro["titulo"].upper(), fill=(195, 226, 218, 255), font=f_cap)
        draw.text((26, 52), etapa["titulo"], fill=(255, 255, 255, 255), font=f_tit)

        lado_vis = etapa.get("ladoVisivel", "")
        margem_txt = etapa.get("margem", "")
        draw.text((26, 92), f"O QUE VOCÊ VÊ: {lado_vis}   |   MARGEM: {margem_txt}", fill=(255, 224, 168, 255), font=f_sub)

        # 2. Baloes explicativos numerados (Callouts 1, 2, 3) com linha apontadora e circulo no alvo
        for c_info in etapa.get("callouts", []):
            bx, by = int(c_info["x"]), int(c_info["y"])
            ax, ay = int(c_info["ax"]), int(c_info["ay"])
            texto = c_info["texto"]
            num = str(c_info["num"])

            # Mede caixa de texto
            bbox = draw.textbbox((0, 0), texto, font=f_cal)
            tw = bbox[2] - bbox[0]
            bw = min(560, tw + 74)
            bh = 56
            bx = max(18, min(w - bw - 18, bx))
            by = max(136, min(h - bh - 76, by))

            cx_box = bx + bw // 2
            cy_box = by + bh // 2

            # Linha apontadora com halo branco + traco escuro + alvo no modelo 3D
            draw.line([(cx_box, cy_box), (ax, ay)], fill=(255, 255, 255, 230), width=7)
            draw.line([(cx_box, cy_box), (ax, ay)], fill=(222, 26, 88, 255), width=3)
            draw.ellipse([ax - 11, ay - 11, ax + 11, ay + 11], fill=(222, 26, 88, 255), outline=(255, 255, 255, 255), width=3)

            # Caixa do callout
            draw.rounded_rectangle([bx, by, bx + bw, by + bh], radius=12, fill=(255, 253, 247, 248), outline=(24, 62, 58, 255), width=3)
            draw.ellipse([bx + 10, by + 9, bx + 48, by + 47], fill=(222, 26, 88, 255))
            draw.text((bx + 23, by + 15), num, fill=(255, 255, 255, 255), font=f_num)
            draw.text((bx + 58, by + 16), texto, fill=(22, 46, 44, 255), font=f_cal)

        # 3. Barra inferior de legenda visual para iniciantes
        draw.rectangle([0, h - 54, w, h], fill=(26, 48, 46, 242))
        itens_leg = [
            ((212, 122, 66), "DIREITO do tecido (Lado estampado / fora)"),
            ((180, 214, 206), "AVESSO do tecido (Lado liso / dentro)"),
            ((222, 26, 88), "COSTURAR AGORA (Linha rosa)"),
            ((15, 110, 99), "Costura já pronta (Linha verde)"),
            ((244, 241, 222), "Elástico 4 cm / Molde"),
        ]
        lx = 24
        for rgb_c, rotulo in itens_leg:
            draw.rounded_rectangle([lx, h - 41, lx + 26, h - 15], radius=5, fill=(*rgb_c, 255), outline=(255, 255, 255, 255), width=2)
            draw.text((lx + 34, h - 38), rotulo, fill=(245, 247, 245, 255), font=f_leg)
            tb = draw.textbbox((0, 0), rotulo, font=f_leg)
            lx += (tb[2] - tb[0]) + 64

        final = Image.alpha_composite(im, overlay).convert("RGB")
        final.save(png_path, quality=95)

    def render(self, destino):
        destino = destino.resolve()
        destino.mkdir(parents=True, exist_ok=True)
        s = self.scene
        assert self.indice == len(self.roteiro["etapas"])
        s.frame_start = 1
        s.frame_end = self.fim
        s.render.resolution_percentage = 100
        s.render.resolution_x = 1600
        s.render.resolution_y = 1000
        imagem = s.render.image_settings
        if hasattr(imagem, "media_type"):
            imagem.media_type = "IMAGE"
        imagem.file_format = "PNG"
        imagem.color_mode = "RGB"
        for i, frame in enumerate(self.quadros):
            s.frame_set(frame)
            p_png = destino / f"passo-{i + 1:02d}.png"
            s.render.filepath = str(p_png)
            bpy.ops.render.render(write_still=True)
        s.frame_set(self.quadros[0])
        for i, frame in enumerate(self.quadros):
            s.timeline_markers.get("Etapa " + str(i + 1)).name = f'{i + 1:02d} · {self.roteiro["etapas"][i]["titulo"]}'
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(destino / "cena.blend"), compress=True)
        s.render.resolution_x = 1120
        s.render.resolution_y = 700
        s.display.render_aa = "5"
        if hasattr(imagem, "media_type"):
            imagem.media_type = "VIDEO"
        else:
            imagem.file_format = "FFMPEG"
        s.render.ffmpeg.format = "MPEG4"
        s.render.ffmpeg.codec = "H264"
        s.render.ffmpeg.constant_rate_factor = "MEDIUM"
        prefixo = destino / "video-"
        s.frame_set(1)
        s.render.filepath = str(prefixo)
        bpy.ops.render.render(animation=True)
        arquivo = destino / f"video-0001-{self.fim:04d}.mp4"
        arquivo.replace(destino / "raw-aula.mp4")


def compor_video_legendado(destino: Path, total_frames: int):
    import shutil
    raw_mp4 = destino / "raw-aula.mp4"
    manifest_path = destino / "tmp_hud" / "manifest.json"
    if not raw_mp4.is_file() or not manifest_path.is_file():
        if raw_mp4.is_file():
            raw_mp4.replace(destino / "aula.mp4")
        return

    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.resolution_percentage = 100
    s.render.resolution_x = 1120
    s.render.resolution_y = 700
    s.render.fps = FPS
    s.frame_start = 1
    s.frame_end = total_frames
    s.render.use_sequencer = True
    s.view_settings.view_transform = "Standard"

    se = s.sequence_editor_create()
    strips = se.strips if hasattr(se, "strips") else se.sequences
    strips.new_movie("RawVideo", str(raw_mp4), channel=1, frame_start=1)

    for idx_m, item in enumerate(manifest):
        png_p = Path(item["path"])
        if not png_p.is_file():
            continue
        f_ini = int(item["frame_start"])
        f_fim = int(item["frame_end"])
        st = strips.new_image(item.get("name", f"HUD_{idx_m}"), str(png_p), channel=2, frame_start=f_ini)
        dur = max(1, f_fim - f_ini + 1)
        if hasattr(st, "frame_final_duration"):
            st.frame_final_duration = dur
        else:
            st.frame_final_end = f_ini + dur
        st.blend_type = "ALPHA_OVER"

    imagem = s.render.image_settings
    if hasattr(imagem, "media_type"):
        imagem.media_type = "VIDEO"
    else:
        imagem.file_format = "FFMPEG"
    s.render.ffmpeg.format = "MPEG4"
    s.render.ffmpeg.codec = "H264"
    s.render.ffmpeg.constant_rate_factor = "MEDIUM"

    prefixo = destino / "vse-"
    s.frame_set(1)
    s.render.filepath = str(prefixo)
    bpy.ops.render.render(animation=True)
    # Libera os handles de arquivo abertos pelo Video Sequence Editor no Windows
    bpy.ops.wm.read_factory_settings(use_empty=True)
    final_vse = destino / f"vse-0001-{total_frames:04d}.mp4"
    if final_vse.is_file():
        final_vse.replace(destino / "aula.mp4")
        try:
            raw_mp4.unlink(missing_ok=True)
        except PermissionError:
            pass
    else:
        raw_mp4.replace(destino / "aula.mp4")
    shutil.rmtree(destino / "tmp_hud", ignore_errors=True)


def contorno(c, nome, pontos, dx=0, dy=0, z=3, espelho=False, raio=2.4, tom="linha", animar=None):
    return c.fio(nome, [ponto(p, dx, dy, espelho, z) for p in pontos], raio, tom, animar=animar)


def aula_corte(c):
    f, cs = PECAS["F"], PECAS["C"]
    # Passo 1: As 5 pecas grandes e bem separadas, destacando gancho Frente (29) vs Costas (37)
    c.quadro((0, -90, 0), 1440, 0.10)
    c.plano("Frente E", f["corte"], -420, 145, 0, True, True)
    c.plano("Frente D", f["corte"], -355, 145, 0, False, True)
    c.plano("Costas E", cs["corte"], 315, 145, 0, True, True)
    c.plano("Costas D", cs["corte"], 390, 145, 0, False, True)
    # Destaca as curvas do gancho em rosa nas Frentes e em verde nas Costas
    contorno(c, "Gancho FE", f["bordas"]["gancho"], -420, 145, 4, True, 3.2, "rosa")
    contorno(c, "Gancho FD", f["bordas"]["gancho"], -355, 145, 4, False, 3.2, "rosa")
    contorno(c, "Gancho CE", cs["bordas"]["gancho"], 315, 145, 4, True, 3.6, "linha")
    contorno(c, "Gancho CD", cs["bordas"]["gancho"], 390, 145, 4, False, 3.6, "linha")
    cos_w = MED["comprimentoTiraCosCm"] * 10
    cos_h = MED["larguraTiraCosCm"] * 10
    c.tecido(
        "Tira do cós",
        [(-cos_w / 2, -255 - cos_h, 0), (cos_w / 2, -255 - cos_h, 0), (cos_w / 2, -255, 0), (-cos_w / 2, -255, 0)],
        True,
        True,
    )
    c.fechar()

    # Passo 2: Espelhamento (Folha de Livro) sobre o tecido
    c.quadro((0, -70, 0), 960, 0.16)
    c.tecido("Tecido na mesa", [(-430, -340, -3), (430, -340, -3), (430, 190, -3), (-430, 190, -3)], True, True)
    c.plano("Molde 1 (texto p/ cima)", f["corte"], -365, 150, 3.0, False, True, textura=False, mat_topo="molde")
    g = c.grupo("Molde 2 virado como folha de livro")
    c.plano("Molde 2 (virado)", f["corte"], 355, 150, 3.5, True, False, g, textura=False)
    c.chave(g, "location", [(0, (-60, 30, 35)), (15, (-60, 30, 35)), (55, (0, 0, 0))])
    fio_pts = next(m["pontos"] for m in f["marcas"] if m["tipo"] == "fio")
    contorno(c, "Fio 1", fio_pts, -365, 150, 6, False, 2.8, "linha", (15, 65))
    contorno(c, "Fio 2", fio_pts, 355, 150, 6, True, 2.8, "linha", (15, 65))
    c.seta_3d("Seta virar", (-60, 30, 22), (85, 30, 22), 3.2, "rosa")
    c.fechar()

    # Passo 3: Piques grandes e barra de 2 cm no AVESSO
    c.quadro((165, -165, 0), 540, 0.12)
    c.plano("Costas no avesso", cs["corte"], 0, 0, 0, False, False, textura=False)
    for m in cs["marcas"]:
        if m["tipo"] in ("pique", "dobra"):
            tom_m = "rosa" if m["tipo"] == "pique" else "linha"
            contorno(c, "Marca " + m["tipo"], m["pontos"], 0, 0, 4.0, False, 3.2, tom_m, (10, 65))
    c.fechar()


def aula_pernas(c):
    f, cs = PECAS["F"], PECAS["C"]
    # Passo 1: Sanduiche Direito com Direito (Costas embaixo estampa p/ cima + Frente descendo avesso p/ cima)
    c.quadro((175, -160, 0), 610, 0.45, -0.15)
    c.plano("Costas (DIREITO p/ cima)", cs["corte"], 0, 0, 0, False, True)
    g = c.grupo("Frente desce AVESSO p/ cima")
    c.plano("Frente (AVESSO p/ cima)", f["corte"], 0, 0, 8.0, False, False, g)
    c.chave(g, "location", [(0, (-55, 40, 75)), (16, (-55, 40, 75)), (60, (0, 0, 4))])
    c.seta_3d("Desce frente", (110, -80, 95), (155, -115, 22), 3.2, "rosa")
    c.fechar(quadro=32)

    # Passo 2: Costurar Lateral (1 pique) e Entreperna (2 piques) a 1 cm — deixando gancho ABERTO
    c.quadro((170, -170, 0), 560, 0.20)
    c.plano("Costas", cs["corte"], 0, 0, 0, False, True)
    c.plano("Frente por cima (AVESSO)", f["corte"], 0, 0, 3.0, False, False)
    lat = f["bordas"]["lateral"]
    ent = f["bordas"]["interna"]
    for idx, t in enumerate((0.15, 0.5, 0.85)):
        p = Vector(lat[0]).lerp(Vector(lat[-1]), t)
        c.pino(*ponto(p, z=6.0), 18, 5 + idx * 8)
    for idx, t in enumerate((0.25, 0.75)):
        p = Vector(ent[0]).lerp(Vector(ent[-1]), t)
        c.pino(*ponto(p, z=6.0), 18, 12 + idx * 10)
    contorno(c, "Costura lateral 1 cm", lat, 0, 0, 6.0, False, 3.4, "rosa", (12, 55))
    contorno(c, "Costura entreperna 1 cm", ent, 0, 0, 6.0, False, 3.4, "rosa", (35, 82))
    contorno(c, "Gancho aberto", f["bordas"]["gancho"], 0, 0, 5.5, False, 2.2, "reforco")
    c.fechar()

    # Passo 3: Os 2 TUBOS 3D cilindricos reais (Tubo 1 no AVESSO azul-claro e Tubo 2 virado p/ DIREITO estampado!)
    c.quadro((0, 0, 165), 680, 0.52, 0.08)
    c.tubo_perna_3d("Tubo_Perna_1_Avesso", cx=-175, cy=0, z0=0, direito_fora=False, lado_gancho=1)
    t2 = c.tubo_perna_3d("Tubo_Perna_2_Direito", cx=175, cy=0, z0=0, direito_fora=True, lado_gancho=-1)
    c.chave(t2, "rotation_euler", [(0, (0, 0, -0.4)), (65, (0, 0, 0.0))])
    c.fechar()


def aula_gancho(c):
    # Passo 1: Tubo 2 (no DIREITO estampado) entrando dentro do Tubo 1 (no AVESSO azul-claro)
    c.quadro((0, 0, 210), 690, 0.56, 0.12)
    c.tubo_perna_3d("Tubo_1_Avesso_Fora", cx=-135, cy=0, z0=0, rx=104, ry=82, direito_fora=False, lado_gancho=1)
    t_dentro = c.tubo_perna_3d("Tubo_2_Direito_Entrando", cx=140, cy=0, z0=140, rx=92, ry=72, direito_fora=True, lado_gancho=1)
    c.chave(
        t_dentro,
        "location",
        [
            (0, (165, 0, 175)),
            (14, (130, 0, 160)),
            (55, (-135, 0, 55)),
            (82, (-135, 0, 4)),
        ],
    )
    c.seta_3d("Seta_Encaixe", (135, -35, 290), (-115, -35, 240), 4.0, "rosa")
    c.fechar(quadro=28)

    # Passo 2: Os 2 Tubos 3D ja encaixados um dentro do outro + Zoom na Cruz das Entrepernas e Alfinetes no U
    c.quadro((0, 0, 185), 540, 0.54, 0.16)
    c.tubo_perna_3d("Tubo_Externo_Avesso", cx=0, cy=0, z0=0, rx=106, ry=84, direito_fora=False, lado_gancho=1)
    c.tubo_perna_3d("Tubo_Interno_Direito", cx=0, cy=0, z0=2, rx=98, ry=77, direito_fora=True, lado_gancho=1)
    # Curva em U destacada e alfinetes grandes no cruzamento, topo frente e topo costas
    u_pts = [
        (35, -76, 295),
        (68, -62, 210),
        (92, -32, 150),
        (102, 0, 130),     # Cruz exata das entrepernas!
        (92, 34, 155),
        (66, 64, 235),
        (32, 78, 360),
    ]
    c.fio("Curva_U_Costura", u_pts, 3.6, "rosa", animar=(10, 70))
    # Travamento das 2 margens da entreperna em sentidos opostos na cruz (102, 0, 130)
    c.esfera("Cruz_Central", (104, 0, 130), 9.0, "reforco")
    c.pino(104, 0, 132, 24, 6)
    c.pino(36, -76, 295, 22, 18)
    c.pino(33, 78, 358, 22, 28)
    c.fechar()

    # Passo 3: Costura dupla de reforco no fundo do U (Esq) -> Short 3D pronto desvirado pelo DIREITO (Dir)
    c.quadro((0, 0, 185), 720, 0.54, 0.06)
    # Esquerda: tubos encaixados com 1a costura rosa + 2a costura dourada de reforco no fundo do U
    g_esq = c.grupo("Gancho_Reforcado")
    g_esq.location = (-195, 0, 0)
    c.tubo_perna_3d("Tubo_Esq_Av", cx=0, cy=0, z0=0, rx=95, ry=74, direito_fora=False, lado_gancho=1, pai=g_esq)
    c.tubo_perna_3d("Tubo_Esq_Dir", cx=0, cy=0, z0=2, rx=88, ry=68, direito_fora=True, lado_gancho=1, pai=g_esq)
    u_esq = [(30, -68, 290), (62, -52, 200), (84, -26, 145), (92, 0, 128), (84, 28, 150), (60, 56, 230), (28, 70, 355)]
    u_ref = [(65, -48, 195), (86, -24, 142), (94, 0, 124), (86, 26, 147), (63, 52, 210)]
    c.fio("Costura_1cm", u_esq, 3.5, "rosa", g_esq)
    c.fio("Reforco_2mm_Fundo", u_ref, 3.2, "reforco", g_esq)

    # Direita: Short 3D completo ja desvirado para o DIREITO (duas pernas e pelve unidas!)
    c.short_montado_3d("Short_3D_Desvirado", cx=195, cy=0, z0=0, h_cintura=295)
    c.seta_3d("Seta_Desvirar", (-65, -40, 220), (50, -40, 220), 4.0, "rosa")
    c.fechar()


def construir_anel_3d(c, nome, cx, cy, z0, rx, ry, altura, mat_ext="direito", mat_int="avesso", pai=None):
    g = c.grupo(nome)
    if pai:
        g.parent = pai
    g.location = (cx, cy, z0)
    n_t = 48
    esp = 3.5
    v_ext, v_int = [], []
    f_ext, f_int, f_topo = [], [], []
    for j, z in enumerate((0.0, altura)):
        for i in range(n_t):
            ang = i * math.tau / n_t
            v_ext.append((rx * math.cos(ang), ry * math.sin(ang), z))
            v_int.append(((rx - esp) * math.cos(ang), (ry - esp) * math.sin(ang), z))
    for i in range(n_t):
        ni = (i + 1) % n_t
        f_ext.append((i, ni, n_t + ni, n_t + i))
        f_int.append((n_t + i, n_t + ni, ni, i))
    c.geometria(nome + "_ext", v_ext, f_ext, [mat_ext], pai=g)
    c.geometria(nome + "_int", v_int, f_int, [mat_int], pai=g)
    return g


def aula_canal_elastico(c):
    # Passo 1: Fechar a tira em Anel 3D (Esq) e dobrar ao meio no comprimento (Dir)
    c.quadro((0, 0, 60), 660, 0.52, 0.08)
    # Esquerda: Anel aberto em altura total (10,6 cm -> 106 mm) com costura nas costas e etiqueta
    anel_aberto = construir_anel_3d(c, "Anel_Aberto_106mm", -175, 0, 0, 115, 85, 106, "direito", "avesso")
    c.fio("Emenda_Costas", [(-175, 87, 0), (-175, 87, 106)], 3.5, "rosa")
    c.fio("Linha_Dobra_Meio", [(-175 + 117 * math.cos(a * math.tau / 40), 87 * math.sin(a * math.tau / 40), 53) for a in range(41)], 2.2, "reforco")

    # Direita: Anel ja dobrado ao meio (5,3 cm -> 53 mm, estampa por fora e por dentro!)
    anel_dobrado = construir_anel_3d(c, "Anel_Dobrado_53mm", 175, 0, 20, 115, 85, 53, "direito", "direito")
    c.fio("Dobra_Vincada_Ferro", [(175 + 117 * math.cos(a * math.tau / 40), 87 * math.sin(a * math.tau / 40), 73) for a in range(41)], 3.0, "linha")
    c.seta_3d("Seta_Dobrar", (-35, 0, 65), (45, 0, 65), 3.8, "rosa")
    c.fechar()

    # Passo 2: Encaixar o Anel do Cos no topo do Short pelos 4 Quadrantes e deixar 8 cm Abertos nas Costas
    c.quadro((0, 0, 210), 600, 0.55, 0.10)
    c.short_montado_3d("Corpo_Short_Fechado", cx=0, cy=0, z0=0, h_cintura=295)
    # Anel do cos no topo
    construir_anel_3d(c, "Cos_No_Topo", 0, 0, 295, 148, 80, 53, "direito", "direito")
    # 4 Alfinetes nos 4 Quadrantes (Frente, Costas, Lateral Esq, Lateral Dir)
    for px, py, atr in [(0, -80, 6), (0, 80, 14), (-150, 0, 22), (150, 0, 30)]:
        c.pino(px, py, 305, 24, atr)
    # Linha de costura na cintura com VAO DE 8 CM ABERTO nas costas
    pts_cint_1 = [(150 * math.cos(a), 80 * math.sin(a), 305) for a in [math.pi * 0.62 + k * (math.tau - 0.76) / 36 for k in range(37)]]
    pts_vao = [(150 * math.cos(a), 80 * math.sin(a), 305) for a in [math.pi * 0.38 + k * 0.24 * math.pi / 10 for k in range(11)]]
    c.fio("Costura_Cintura_3Camadas", pts_cint_1, 3.6, "linha", animar=(10, 75))
    c.fio("Vao_8cm_Aberto", pts_vao, 4.5, "rosa")
    c.fechar()

    # Passo 3: Tunel em Corte 3D com Elastico de 4 cm, Alfinete de Seguranca, Emenda Box-X e 4 Travas Verticais Anti-Giro
    c.quadro((0, 0, 50), 660, 0.50, 0.05)
    # Esquerda: Anel do cos transparente/aberto mostrando a fita do elastico de 4 cm correndo la dentro + alfinete dourado
    construir_anel_3d(c, "Canal_Externo", -165, 0, 0, 128, 86, 52, "avesso", "avesso")
    construir_anel_3d(c, "Elastico_4cm_Dentro", -165, 0, 6, 118, 78, 40, "elastico", "elastico")
    # Alfinete de seguranca dourado puxando a ponta e cauda presa fora
    c.fio("Alfinete_Seguranca", [(-165, -84, 26), (-125, -84, 34), (-125, -84, 18), (-165, -84, 26)], 3.2, "dourado")
    c.pino(-205, -82, 28, 24, 8)
    # 4 Travas Verticais Anti-Giro nas 4 costuras (Frente, Costas, Lat E, Lat D)
    for tx, ty in [(-165, -88), (-165, 88), (-295, 0), (-35, 0)]:
        c.fio("Trava_Vertical", [(tx, ty, 2), (tx, ty, 50)], 3.4, "rosa")

    # Direita: Zoom Grande da Emenda Sobreposta de 2,5 cm com Costura QUADRADO COM X (Box-X)
    c.placa("Ponta_Elastico_1", (65, -20, 15), 115, 52, "elastico")
    c.placa("Ponta_Elastico_2", (135, -20, 20), 115, 52, "elastico")
    box_x = [(140, -14, 24), (175, -14, 24), (175, 26, 24), (140, 26, 24), (140, -14, 24), (175, 26, 24), (175, -14, 24), (140, 26, 24)]
    c.fio("Costura_Quadrado_Com_X", box_x, 2.8, "rosa", animar=(15, 78))
    c.fechar()


def aula_barra_prova(c):
    # Passo 1: Tubo 3D da boca da perna dobrando 2 cm para dentro (AVESSO) com alinhavo provisorio para a prova
    c.quadro((0, 0, 85), 480, 0.52, 0.10)
    construir_anel_3d(c, "Boca_Perna_Prova", 0, 0, 20, 118, 88, 155, "direito", "avesso")
    # Dobra interna de 2 cm (20 mm) subindo pelo avesso
    construir_anel_3d(c, "Dobra_Interna_2cm", 0, 0, 22, 110, 81, 35, "avesso", "direito")
    anel_alinhavo = [(120 * math.cos(a * math.tau / 36), 90 * math.sin(a * math.tau / 36), 44) for a in range(37)]
    c.fio("Alinhavo_Prova", anel_alinhavo, 3.2, "rosa", animar=(12, 75))
    c.pino(-120, 0, 35, 22, 8)
    c.pino(120, 0, 35, 22, 18)
    c.fechar()

    # Passo 2: Corte 3D ampliado da Barra de Dupla Dobra (0,5 cm + 1,5 cm = 2,0 cm) escondendo a borda que desfia
    c.quadro((0, 0, 55), 420, 0.48, 0.14)
    # Parede principal da perna (Direito p/ baixo/fora, Avesso p/ cima/dentro)
    c.tecido("Parede_Perna", [(-125, -55, 0), (125, -55, 0), (125, 85, 0), (-125, 85, 0)], False, False, esp=4.0)
    # 2a Dobra de 1,5 cm (45 mm na escala ampliada)
    c.tecido("Segunda_Dobra_15mm", [(-125, -55, 8), (125, -55, 8), (125, 5, 8), (-125, 5, 8)], True, True, esp=3.5)
    # 1a Dobra de 0,5 cm (18 mm escondida embaixo da 2a dobra!)
    c.tecido("Primeira_Dobra_5mm_Escondida", [(-125, -14, 4), (125, -14, 4), (125, 5, 4), (-125, 5, 4)], False, False, esp=2.8)
    c.fio("Costura_Definitiva_13mm", [(-122, -2, 12), (122, -2, 12)], 3.2, "rosa", animar=(14, 80))
    c.fio("Costura_Guia_Shaeffer", [(-122, -50, 11), (122, -50, 11)], 2.0, "reforco")
    c.fechar()

    # Passo 3: Short 3D Completo Pronto para os 4 Testes de Prova no Corpo
    c.quadro((0, 0, 195), 600, 0.54, 0.10)
    c.short_montado_3d("Short_Final_Pronto", cx=0, cy=0, z0=20, h_cintura=295)
    construir_anel_3d(c, "Cos_Final_Franzido", 0, 0, 295, 148, 80, 48, "direito", "direito")
    # Travas verticais anti-giro e etiqueta das costas
    for tx, ty in [(0, -80), (0, 80), (-148, 0), (148, 0)]:
        c.fio("Trava_Cos", [(tx, ty, 295), (tx, ty, 343)], 3.0, "linha")
    c.placa("Etiqueta_Costas", (-14, 75, 325), 28, 16, "rosa")
    # Pesponto das duas barras prontas
    for cx_b in (-68, 68):
        pts_b = [(cx_b + 76 * math.cos(a * math.tau / 32), 70 * math.sin(a * math.tau / 32), 34) for a in range(33)]
        c.fio("Barra_Pronta", pts_b, 2.5, "linha")
    c.fechar()


FUNCOES = {
    "corte": aula_corte,
    "pernas": aula_pernas,
    "gancho": aula_gancho,
    "canal-elastico": aula_canal_elastico,
    "barra-prova": aula_barra_prova,
}

import os
import shutil

_py_env = os.environ.get("COSTUREIRA_PYTHON")
_py_path = shutil.which("python")
_py_fallback = Path.home() / ".cache" / "codex-runtimes" / "codex-primary-runtime" / "dependencies" / "python" / "python.exe"
py_hud = Path(_py_env) if _py_env else (Path(_py_path) if _py_path else _py_fallback)
hud_script = Path(__file__).with_name("anotar_hud_short.py")

for idx_aula, aula in enumerate(DADOS["aulas"], 1):
    chave = aula["id"]
    if ARGS.aula and chave != ARGS.aula:
        continue
    pasta_aula = ARGS.saida / chave
    cena = Cena(aula, idx_aula)
    FUNCOES[chave](cena)
    cena.render(pasta_aula)
    if py_hud.is_file() and hud_script.is_file():
        subprocess.run([str(py_hud), str(hud_script), str(ARGS.dados), str(ARGS.saida), "--aula", chave], check=True)
    compor_video_legendado(pasta_aula, cena.fim)

