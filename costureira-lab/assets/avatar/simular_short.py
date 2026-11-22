"""Automated 3D cloth simulation of the Costureira Lab shorts on a parametric lower-body mannequin."""
import argparse
import bisect
import json
import math
from pathlib import Path
import time
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt


cli = argparse.ArgumentParser()
cli.add_argument("--dados", type=Path, required=True)
cli.add_argument("--saida", type=Path, required=True)
args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:])

data = json.loads(args.dados.read_text(encoding="utf-8"))
out = args.saida.resolve()
out.mkdir(parents=True, exist_ok=True)

m = data["medidas"]
e = data["entradas"]
P = {p["id"]: p for p in data["pecas"]}

N_RING = 64
Z_GANCHO = 0.72
ALTURA_GANCHO_SENTADA = e["alturaGanchoSentadaCm"] / 100.0
Z_CINTURA = Z_GANCHO + ALTURA_GANCHO_SENTADA
Z_QUADRIL = Z_GANCHO + ALTURA_GANCHO_SENTADA * 0.36
ENTREPERNA_M = m["entrepernaCm"] / 100.0
COXA_CIRC = e["coxaCm"] / 100.0
QUADRIL_CIRC = e["quadrilCm"] / 100.0
CINTURA_CIRC = e["cinturaCm"] / 100.0
COS_H = m["cosUtilCm"] / 100.0
ABERTURA_COS = m["aberturaAntesDoElasticoCm"] / 100.0


def clamp(v, a, b):
    return min(b, max(a, v))


def smooth(t):
    t = clamp(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def volta(pts):
    return sum((a - b).length for a, b in zip(pts, pts[1:] + pts[:1]))


def raios(circ, razao):
    h = ((razao - 1.0) / (razao + 1.0)) ** 2
    b = circ / (math.pi * (razao + 1.0) * (1.0 + 3.0 * h / (10.0 + math.sqrt(4.0 - 3.0 * h))))
    a = razao * b
    comp = volta([Vector((a * math.cos(k * math.tau / N_RING), b * math.sin(k * math.tau / N_RING))) for k in range(N_RING)])
    return a * circ / comp, b * circ / comp


def criar_mesh(nome, vs, fs, mat=None, smooth_shade=True):
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    obj = bpy.data.objects.new(nome, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    if smooth_shade:
        for f in mesh.polygons:
            f.use_smooth = True
    return obj


def material(nome, rgb, roughness=0.78):
    mat = bpy.data.materials.new(nome)
    mat.diffuse_color = (*rgb, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def construir_manequim(mat_avatar):
    rx_coxa, ry_coxa = raios(COXA_CIRC, 1.03)
    rx_quad, ry_quad = raios(QUADRIL_CIRC, 1.42)
    rx_cint, ry_cint = raios(CINTURA_CIRC, 1.32)
    rx_busto, ry_busto = raios(max(CINTURA_CIRC * 1.08, QUADRIL_CIRC * 0.94), 1.35)

    # Separa as coxas mantendo um vao central limpo para a entreperna
    sep_x = rx_coxa + 0.022
    z_joelho = max(0.38, Z_GANCHO - max(0.24, ENTREPERNA_M + 0.14))

    objs = []
    for sinal, nome in ((-1.0, "Perna_Esq"), (1.0, "Perna_Dir")):
        aneis = []
        n_z = 24
        for j in range(n_z):
            t = j / (n_z - 1)
            # Sobe suavemente ate Z_GANCHO + 0.02 dentro do tronco para nao deixar degrau duro
            z = z_joelho + t * ((Z_GANCHO + 0.020) - z_joelho)
            escala = 0.78 + 0.23 * smooth(t / 0.80)
            cx = sinal * sep_x * (1.0 - 0.10 * smooth((t - 0.65) / 0.35))
            anel = [
                Vector((cx + rx_coxa * escala * math.cos(i * math.tau / N_RING),
                        ry_coxa * escala * math.sin(i * math.tau / N_RING), z))
                for i in range(N_RING)
            ]
            aneis.append(anel)
        vs = [p for a in aneis for p in a]
        fs = [(j * N_RING + i, j * N_RING + (i + 1) % N_RING, (j + 1) * N_RING + (i + 1) % N_RING, (j + 1) * N_RING + i)
              for j in range(len(aneis) - 1) for i in range(N_RING)]
        fs.extend((tuple(range(N_RING - 1, -1, -1)), tuple(range(len(vs) - N_RING, len(vs)))))
        objs.append(criar_mesh("Avatar_" + nome, vs, fs, mat_avatar))

    def projecao_gluteo(z):
        if z >= Z_CINTURA or z <= Z_GANCHO - 0.015:
            return 0.0
        if z >= Z_QUADRIL:
            t_g = 1.0 - (z - Z_QUADRIL) / max(1e-4, Z_CINTURA - Z_QUADRIL)
        else:
            t_g = (z - (Z_GANCHO - 0.015)) / max(1e-4, Z_QUADRIL - (Z_GANCHO - 0.015))
        return 0.024 * smooth(t_g)

    chaves = [
        (Z_GANCHO + 0.012, rx_quad * 0.56, ry_quad * 0.34),
        (Z_GANCHO + 0.040, rx_quad * 0.90, ry_quad * 0.80),
        (Z_QUADRIL, rx_quad, ry_quad),
        ((Z_QUADRIL + Z_CINTURA) * 0.5, (rx_quad + rx_cint) * 0.51, (ry_quad + ry_cint) * 0.51),
        (Z_CINTURA, rx_cint, ry_cint),
        (Z_CINTURA + 0.14, rx_busto, ry_busto),
    ]
    z_vals = [chaves[0][0] + i * (chaves[-1][0] - chaves[0][0]) / 28.0 for i in range(29)]
    zs_k = [c[0] for c in chaves]
    aneis_tronco = []
    for z in z_vals:
        idx = clamp(bisect.bisect_right(zs_k, z) - 1, 0, len(chaves) - 2)
        z0, rx0, ry0 = chaves[idx]
        z1, rx1, ry1 = chaves[idx + 1]
        t = smooth((z - z0) / (z1 - z0))
        rx = rx0 + (rx1 - rx0) * t
        ry = ry0 + (ry1 - ry0) * t
        base_anel = [Vector((rx * math.cos(i * math.tau / N_RING), ry * math.sin(i * math.tau / N_RING), z)) for i in range(N_RING)]
        amp_g = projecao_gluteo(z)
        if amp_g > 1e-6:
            circ_alvo = volta(base_anel)
            # Adiciona projecao anatomica do gluteo em +Y e compensa escala para preservar a circunferencia exata
            bruto = []
            for i in range(N_RING):
                th = i * math.tau / N_RING
                s_th = math.sin(th)
                y_extra = amp_g * (s_th ** 1.4) if s_th > 0.0 else 0.0
                bruto.append(Vector((rx * math.cos(th), ry * s_th + y_extra, z)))
            fator_circ = circ_alvo / max(1e-4, volta(bruto))
            anel = [Vector((p.x * fator_circ, p.y * fator_circ, z)) for p in bruto]
        else:
            anel = base_anel
        aneis_tronco.append(anel)

    vs = [p for a in aneis_tronco for p in a]
    fs = [(j * N_RING + i, j * N_RING + (i + 1) % N_RING, (j + 1) * N_RING + (i + 1) % N_RING, (j + 1) * N_RING + i)
          for j in range(len(aneis_tronco) - 1) for i in range(N_RING)]
    fs.extend((tuple(range(N_RING - 1, -1, -1)), tuple(range(len(vs) - N_RING, len(vs)))))
    objs.append(criar_mesh("Avatar_Pelve_Cintura", vs, fs, mat_avatar))

    for ob in objs:
        ob.modifiers.new("Colisao", "COLLISION")
        ob.collision.cloth_friction = 12.0
        ob.collision.thickness_outer = 0.005
        ob.collision.thickness_inner = 0.006

    perim_quadril = volta(aneis_tronco[min(range(len(z_vals)), key=lambda i: abs(z_vals[i] - Z_QUADRIL))]) * 100.0
    perim_cintura = volta(aneis_tronco[min(range(len(z_vals)), key=lambda i: abs(z_vals[i] - Z_CINTURA))]) * 100.0
    perim_coxa = volta([Vector((rx_coxa * math.cos(i * math.tau / N_RING), ry_coxa * math.sin(i * math.tau / N_RING), 0)) for i in range(N_RING)]) * 100.0
    return objs, {
        "quadrilCm": round(perim_quadril, 2),
        "cinturaCm": round(perim_cintura, 2),
        "coxaCm": round(perim_coxa, 2),
        "alturaGanchoSentadaCm": round((Z_CINTURA - Z_GANCHO) * 100.0, 2),
        "sepX_cm": round(sep_x * 100.0, 2),
        "rx_quad_m": rx_quad, "ry_quad_m": ry_quad,
        "rx_cint_m": rx_cint, "ry_cint_m": ry_cint,
        "rx_coxa_m": rx_coxa, "ry_coxa_m": ry_coxa,
    }


def poligono_malha(pts_mm, passo_m=0.016):
    pol = [Vector((x / 1000.0, y / 1000.0)) for x, y in pts_mm]
    borda_pts = []
    for a, b in zip(pol, pol[1:] + pol[:1]):
        dist = (b - a).length
        n = max(1, math.ceil(dist / passo_m))
        for k in range(n):
            borda_pts.append(a.lerp(b, k / n))

    n_borda = len(borda_pts)
    xmin, xmax = min(p.x for p in pol), max(p.x for p in pol)
    ymin, ymax = min(p.y for p in pol), max(p.y for p in pol)

    def dentro(q):
        x, y = q
        ok = False
        for a, b in zip(pol, pol[1:] + pol[:1]):
            if (a.y > y) != (b.y > y) and x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x:
                ok = not ok
        return ok

    pts = list(borda_pts)
    nx = max(1, math.ceil((xmax - xmin) / passo_m))
    ny = max(1, math.ceil((ymax - ymin) / passo_m))
    for i in range(nx):
        for j in range(ny):
            q = Vector((xmin + (i + 0.5) * (xmax - xmin) / nx, ymin + (j + 0.5) * (ymax - ymin) / ny))
            if dentro(q) and min((q - bp).length for bp in borda_pts) > passo_m * 0.42:
                pts.append(q)

    area = sum(a.x * b.y - a.y * b.x for a, b in zip(pol, pol[1:] + pol[:1]))
    face_borda = list(range(n_borda))
    if area < 0:
        face_borda.reverse()
    vv, _, ff, *_ = delaunay_2d_cdt(pts, [], [face_borda], 1, 1e-6, False)
    return vv, ff


def mapear_painel_3d(uv_pts, lado_id, sinal_x, info_av):
    """Mapeia (u, v) de cada painel de forma simetrica e continua da cintura ate a barra."""
    frente = lado_id == "F"
    y_sinal = -1.0 if frente else 1.0
    peca = P[lado_id]
    b_cint = [Vector((x / 1000.0, y / 1000.0)) for x, y in peca["bordas"]["cintura"]]
    b_lat = [Vector((x / 1000.0, y / 1000.0)) for x, y in peca["bordas"]["lateral"]]
    b_int = [Vector((x / 1000.0, y / 1000.0)) for x, y in peca["bordas"]["interna"]]
    max_v = max(p.y for p in b_lat)
    gancho_v = b_int[0].y
    max_u_topo = max(p.x for p in b_cint)
    ponta_u = b_int[0].x

    sep_x = info_av["sepX_cm"] / 100.0
    rx_q = max(info_av["rx_quad_m"] * 1.14, ABERTURA_COS / 4.4)
    ry_q = info_av["ry_quad_m"] * 1.18
    ry_glute_folga = 0.014 if not frente else 0.0
    rx_p = min(info_av["rx_coxa_m"] * 1.24, sep_x - 0.004)
    ry_p = info_av["ry_coxa_m"] * 1.24

    # Interpola v do topo inclinado da cintura ao longo de u para manter barra nivelada na horizontal
    cint_ordenado = sorted(b_cint, key=lambda p: p.x)

    def v_topo_em_u(u):
        if u <= cint_ordenado[0].x:
            return cint_ordenado[0].y
        if u >= cint_ordenado[-1].x:
            return cint_ordenado[-1].y
        for a, b in zip(cint_ordenado, cint_ordenado[1:]):
            if a.x <= u <= b.x:
                denom = max(1e-6, b.x - a.x)
                return a.y + (b.y - a.y) * ((u - a.x) / denom)
        return 0.0

    def limites_u(v):
        if v <= gancho_v:
            t = clamp(v / max(1e-4, gancho_v), 0.0, 1.0)
            u_dir = max_u_topo * (1.0 - t) + ponta_u * t
        else:
            t = clamp((v - gancho_v) / max(1e-4, max_v - gancho_v), 0.0, 1.0)
            u_dir = ponta_u + (b_int[-1].x - ponta_u) * t
        return 0.0, max(0.05, u_dir)

    coords_3d = []
    z_gancho_painel = (Z_CINTURA - COS_H) - gancho_v
    for u, v in uv_pts:
        u0, u1 = limites_u(v)
        frac_u = clamp((u - u0) / (u1 - u0), 0.0, 1.0)

        if v <= gancho_v:
            v_top = v_topo_em_u(u)
            tau = clamp((v - v_top) / max(1e-4, gancho_v - v_top), 0.0, 1.0)
            z = (Z_CINTURA - COS_H) - tau * gancho_v
            t_hook = smooth((tau - 0.45) / 0.55)
            ang_max = (math.pi * 0.5) * (1.0 + t_hook)
            ang = frac_u * ang_max
            cx = sinal_x * sep_x * t_hook
            rx = rx_q * (1.0 - t_hook) + rx_p * t_hook
            ry = ry_q * (1.0 - t_hook) + ry_p * t_hook
            x_raw = cx + sinal_x * (rx * math.cos(ang))
            x = sinal_x * max(0.003, abs(x_raw)) if (x_raw * sinal_x) < 0.003 else x_raw
            seam_pad = 0.003 + 0.012 * math.sin(ang)
            glute_extra = (ry_glute_folga * math.sin(tau * math.pi) * (max(0.0, math.sin(ang)) ** 1.2)) if not frente else 0.0
            y = y_sinal * (ry * math.sin(ang) + seam_pad + glute_extra)
        else:
            z = z_gancho_painel - (v - gancho_v)
            ang = frac_u * math.pi
            cx = sinal_x * sep_x
            x_raw = cx + sinal_x * (rx_p * math.cos(ang))
            x = sinal_x * max(0.003, abs(x_raw)) if (x_raw * sinal_x) < 0.003 else x_raw
            seam_pad = 0.003 + 0.012 * math.sin(ang)
            y = y_sinal * (ry_p * math.sin(ang) + seam_pad)
        coords_3d.append(Vector((x, y, z)))
    return coords_3d


def indice_mais_proximo(verts_uv, alvo_uv):
    return min(range(len(verts_uv)), key=lambda i: (verts_uv[i] - alvo_uv).length)


def amostrar_borda_uv(pts_mm, passo_m=0.016):
    pol = [Vector((x / 1000.0, y / 1000.0)) for x, y in pts_mm]
    res = [pol[0]]
    for a, b in zip(pol, pol[1:]):
        n = max(1, math.ceil((b - a).length / passo_m))
        for k in range(1, n + 1):
            res.append(a.lerp(b, k / n))
    return res


def construir_short_costurado(info_av, mat_tecido, mat_cos):
    paineis = [
        ("F_E", "F", -1.0),
        ("F_D", "F", 1.0),
        ("C_E", "C", -1.0),
        ("C_D", "C", 1.0),
    ]
    all_verts = []
    all_faces = []
    face_mats = []
    sew_edges = []
    cos_group_verts = []
    pin_group_verts = []
    painel_dados = {}

    for nome_p, lado_id, sinal_x in paineis:
        peca = P[lado_id]
        vv, ff = poligono_malha(peca["linha"], passo_m=0.016)
        v3d = mapear_painel_3d(vv, lado_id, sinal_x, info_av)
        base = len(all_verts)
        all_verts.extend(v3d)
        for f in ff:
            if (lado_id == "F" and sinal_x < 0) or (lado_id == "C" and sinal_x > 0):
                all_faces.append(tuple(base + idx for idx in reversed(f)))
            else:
                all_faces.append(tuple(base + idx for idx in f))
            face_mats.append(0)

        def map_edge(borda_nome):
            pts = amostrar_borda_uv(peca["bordas"][borda_nome], passo_m=0.016)
            return [base + indice_mais_proximo(vv, p) for p in pts]

        painel_dados[nome_p] = {
            "cintura": map_edge("cintura"),
            "lateral": map_edge("lateral"),
            "interna": map_edge("interna"),
            "gancho": map_edge("gancho"),
        }

    # Anel do cos em torno da cintura (na altura exata Z_CINTURA, ajustado ao elastico)
    anel_corpo_indices = (
        painel_dados["F_D"]["cintura"] +
        list(reversed(painel_dados["F_E"]["cintura"])) +
        painel_dados["C_E"]["cintura"] +
        list(reversed(painel_dados["C_D"]["cintura"]))
    )
    anel_unico = []
    for idx in anel_corpo_indices:
        if not anel_unico or anel_unico[-1] != idx:
            anel_unico.append(idx)

    n_cos = len(anel_unico)
    rx_cint = info_av["rx_cint_m"] * 1.04
    ry_cint = info_av["ry_cint_m"] * 1.04
    rx_cos_base = max(rx_cint * 1.08, (info_av["rx_cint_m"] + info_av["rx_quad_m"]) * 0.54)
    ry_cos_base = max(ry_cint * 1.10, (info_av["ry_cint_m"] + info_av["ry_quad_m"]) * 0.56)
    cos_base = []
    cos_topo = []
    for idx_corpo in anel_unico:
        p_c = all_verts[idx_corpo]
        ang = math.atan2(p_c.y, p_c.x)
        # Borda inferior do cos acompanha a transicao cintura->gluteo sem colidir; borda superior assenta na cintura
        glute_cos = 0.008 * max(0.0, math.sin(ang))
        v_b = Vector((rx_cos_base * math.cos(ang), ry_cos_base * math.sin(ang) + glute_cos, Z_CINTURA - COS_H))
        v_t = Vector((rx_cint * math.cos(ang), ry_cint * math.sin(ang), Z_CINTURA))
        ib = len(all_verts)
        all_verts.append(v_b)
        it = len(all_verts)
        all_verts.append(v_t)
        cos_base.append(ib)
        cos_topo.append(it)
        cos_group_verts.append(ib)
        pin_group_verts.append(it)
        sew_edges.append((ib, idx_corpo))

    for k in range(n_cos):
        kn = (k + 1) % n_cos
        all_faces.append((cos_base[k], cos_base[kn], cos_topo[kn], cos_topo[k]))
        face_mats.append(1)

    sew_groups = {
        "cos_cintura": [],
        "lateral_esq": [],
        "lateral_dir": [],
        "entreperna_esq": [],
        "entreperna_dir": [],
        "gancho_frente": [],
        "gancho_costas": [],
    }
    for ib, idx_corpo in list(sew_edges):
        sew_groups["cos_cintura"].append((ib, idx_corpo))

    def costurar(nome_grupo, lista_a, lista_b):
        n = min(len(lista_a), len(lista_b))
        for i in range(n):
            ia = lista_a[round(i * (len(lista_a) - 1) / max(1, n - 1))]
            ib = lista_b[round(i * (len(lista_b) - 1) / max(1, n - 1))]
            if ia != ib:
                par = (ia, ib)
                sew_edges.append(par)
                sew_groups[nome_grupo].append(par)

    costurar("lateral_esq", painel_dados["F_E"]["lateral"], painel_dados["C_E"]["lateral"])
    costurar("lateral_dir", painel_dados["F_D"]["lateral"], painel_dados["C_D"]["lateral"])
    costurar("entreperna_esq", painel_dados["F_E"]["interna"], painel_dados["C_E"]["interna"])
    costurar("entreperna_dir", painel_dados["F_D"]["interna"], painel_dados["C_D"]["interna"])
    costurar("gancho_frente", painel_dados["F_E"]["gancho"], painel_dados["F_D"]["gancho"])
    costurar("gancho_costas", painel_dados["C_E"]["gancho"], painel_dados["C_D"]["gancho"])

    mesh = bpy.data.meshes.new("Short_Simulado")
    mesh.from_pydata(all_verts, sew_edges, all_faces)
    mesh.update()
    obj = bpy.data.objects.new("Short_Simulado", mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat_tecido)
    mesh.materials.append(mat_cos)
    for poly, mi in zip(mesh.polygons, face_mats):
        poly.material_index = mi
        poly.use_smooth = True

    # Topo do cos fica preso suavemente na cintura (como elastico assentado no corpo);
    # todo o restante do short cai livremente sob gravidade e molas de costura.
    vg_pin = obj.vertex_groups.new(name="Topo_Cintura")
    vg_pin.add(list(set(pin_group_verts)), 1.0, "REPLACE")
    vg_shrink = obj.vertex_groups.new(name="Cos_Elastico")
    vg_shrink.add(list(set(cos_group_verts)), 0.7, "REPLACE")

    cloth = obj.modifiers.new("Tecido_Viscose", "CLOTH")
    s = cloth.settings
    s.quality = 10
    s.mass = 0.16
    s.air_damping = 1.4
    s.tension_stiffness = 22.0
    s.compression_stiffness = 14.0
    s.shear_stiffness = 14.0
    s.bending_stiffness = 0.22
    s.use_sewing_springs = True
    s.sewing_force_max = 35.0
    s.vertex_group_mass = "Topo_Cintura"
    s.pin_stiffness = 0.90
    s.vertex_group_shrink = "Cos_Elastico"
    s.shrink_min = 0.08

    coll = cloth.collision_settings
    coll.distance_min = 0.006
    coll.use_self_collision = True
    coll.self_distance_min = 0.003

    suav = obj.modifiers.new("Suavizar_Caimento", "CORRECTIVE_SMOOTH")
    suav.factor = 0.55
    suav.iterations = 10
    suav.use_only_smooth = True
    suav.use_pin_boundary = True

    solid = obj.modifiers.new("Espessura_Tecido", "SOLIDIFY")
    solid.thickness = 0.0014
    solid.offset = 1.0

    return obj, sew_edges, sew_groups


def configurar_cena_e_renderizar(short_obj, avatar_objs, sew_edges, sew_groups):
    s = bpy.context.scene
    s.frame_start = 1
    s.frame_end = 48
    t0 = time.time()
    for f in range(1, 49):
        s.frame_set(f)
    sim_sec = round(time.time() - t0, 2)

    mod_suav = short_obj.modifiers.get("Suavizar_Caimento")
    mod_solid = short_obj.modifiers.get("Espessura_Tecido")
    if mod_suav:
        mod_suav.show_viewport = False
        mod_suav.show_render = False
    if mod_solid:
        mod_solid.show_viewport = False
        mod_solid.show_render = False

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = short_obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()

    n_eval_verts = len(eval_mesh.vertices)
    sew_dists = [
        (eval_mesh.vertices[a].co - eval_mesh.vertices[b].co).length * 1000.0
        for a, b in sew_edges
        if a < n_eval_verts and b < n_eval_verts
    ]
    por_costura_mm = {}
    for nome_g, pares_g in sew_groups.items():
        dists_g = [
            (eval_mesh.vertices[a].co - eval_mesh.vertices[b].co).length * 1000.0
            for a, b in pares_g
            if a < n_eval_verts and b < n_eval_verts
        ]
        por_costura_mm[nome_g] = round(sum(dists_g) / max(1, len(dists_g)), 2)
    z_coords = [v.co.z for v in eval_mesh.vertices]
    media_costura_mm = round(sum(sew_dists) / max(1, len(sew_dists)), 2)
    max_costura_mm = round(max(sew_dists, default=0.0), 2)

    # Fecha os pares costurados no ponto medio exato (como pesponto real na maquina)
    coords_finais = [v.co.copy() for v in eval_mesh.vertices]
    eval_obj.to_mesh_clear()

    for _ in range(4):
        for a, b in sew_edges:
            if a < len(coords_finais) and b < len(coords_finais):
                mid = (coords_finais[a] + coords_finais[b]) * 0.5
                coords_finais[a] = mid.copy()
                coords_finais[b] = mid.copy()

    short_obj.modifiers.remove(short_obj.modifiers["Tecido_Viscose"])
    for idx_v, co in enumerate(coords_finais):
        if idx_v < len(short_obj.data.vertices):
            short_obj.data.vertices[idx_v].co = co
    short_obj.data.update()

    if mod_suav:
        mod_suav.show_viewport = True
        mod_suav.show_render = True
    if mod_solid:
        mod_solid.show_viewport = True
        mod_solid.show_render = True

    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = short_obj.evaluated_get(depsgraph)
    eval_mesh = eval_obj.to_mesh()

    with (out / "short-drapeado-mm.obj").open("w", encoding="ascii") as fh:
        fh.write("# Costureira Lab simulated shorts mesh in millimeters, Y up\n")
        for v in eval_mesh.vertices:
            x, y, z = v.co
            fh.write(f"v {1000*x:.4f} {1000*z:.4f} {-1000*y:.4f}\n")
        for poly in eval_mesh.polygons:
            fh.write("f " + " ".join(str(i + 1) for i in poly.vertices) + "\n")

    with (out / "avatar-short-mm.obj").open("w", encoding="ascii") as fh:
        fh.write("# Costureira Lab parametric lower-body mannequin in millimeters, Y up\n")
        base = 1
        for i, ob in enumerate(avatar_objs):
            fh.write(f"o Avatar_{i}\n")
            for v in ob.data.vertices:
                x, y, z = v.co
                fh.write(f"v {1000*x:.4f} {1000*z:.4f} {-1000*y:.4f}\n")
            for poly in ob.data.polygons:
                fh.write("f " + " ".join(str(base + j) for j in poly.vertices) + "\n")
            base += len(ob.data.vertices)

    eval_obj.to_mesh_clear()

    s.render.engine = "BLENDER_EEVEE"
    s.render.resolution_x = 720
    s.render.resolution_y = 920
    s.render.resolution_percentage = 100
    s.render.image_settings.file_format = "PNG"
    s.render.film_transparent = False
    s.world = bpy.data.worlds.new("Estudio")
    s.world.use_nodes = True
    s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.93, 0.94, 0.92, 1.0)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.8

    for xyz, energia, tam in [((-1.8, -2.5, 2.2), 380, 3.0), ((2.0, -1.5, 1.8), 220, 2.8), ((0.2, 2.6, 2.0), 340, 3.0)]:
        l = bpy.data.lights.new("Luz", "AREA")
        l.energy = energia
        l.shape = "DISK"
        l.size = tam
        lo = bpy.data.objects.new("Luz", l)
        bpy.context.collection.objects.link(lo)
        lo.location = xyz
        lo.rotation_euler = (Vector((0, 0, Z_QUADRIL)) - lo.location).to_track_quat("-Z", "Y").to_euler()

    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 0.72
    cam = bpy.data.objects.new("Cam", cam_data)
    bpy.context.collection.objects.link(cam)
    s.camera = cam

    alvo = Vector((0, 0, Z_QUADRIL - 0.04))
    for nome, ang in [("frente", 0), ("lado", 75), ("costas", 180)]:
        rad = math.radians(ang)
        cam.location = (2.1 * math.sin(rad), -2.1 * math.cos(rad), Z_QUADRIL)
        cam.rotation_euler = (alvo - cam.location).to_track_quat("-Z", "Y").to_euler()
        s.render.filepath = str(out / f"{nome}.png")
        bpy.ops.render.render(write_still=True)

    bpy.ops.wm.save_as_mainfile(filepath=str(out / "provador-short.blend"))
    return {
        "id": data["id"],
        "tempoSimulacaoSegundos": sim_sec,
        "frames": 48,
        "verticesShort": len(short_obj.data.vertices),
        "facesShort": len(short_obj.data.polygons),
        "arestasCostura": len(sew_edges),
        "distanciaMediaCosturaMm": media_costura_mm,
        "distanciaMaximaCosturaMm": max_costura_mm,
        "porCosturaMm": por_costura_mm,
        "alturaMinZ_cm": round(min(z_coords) * 100.0, 2),
        "alturaMaxZ_cm": round(max(z_coords) * 100.0, 2),
        "comprimentoSimuladoLateralCm": round((max(z_coords) - min(z_coords)) * 100.0, 2),
    }


bpy.ops.wm.read_factory_settings(use_empty=True)
mat_avatar = material("Manequim", (0.34, 0.44, 0.44), 0.75)
mat_tecido = material("Viscose_Short", (0.76, 0.46, 0.28), 0.85)
mat_cos = material("Cos_Elastico", (0.15, 0.38, 0.36), 0.82)

avatar_objs, info_av = construir_manequim(mat_avatar)
short_obj, sew_edges, sew_groups = construir_short_costurado(info_av, mat_tecido, mat_cos)
resumo = configurar_cena_e_renderizar(short_obj, avatar_objs, sew_edges, sew_groups)
resumo["avatarConferido"] = {k: v for k, v in info_av.items() if k.endswith("Cm")}
(out / "simulacao-resumo.json").write_text(json.dumps(resumo, ensure_ascii=False, indent=2), encoding="utf-8")
print("SIMULACAO_SHORT_OK", json.dumps(resumo))
