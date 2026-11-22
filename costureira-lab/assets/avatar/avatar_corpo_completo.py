"""Gerador parametrico do manequim 3D de corpo inteiro no Blender 5.2."""
import argparse
import bisect
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector


cli = argparse.ArgumentParser()
cli.add_argument("--medidas", type=Path, required=True)
cli.add_argument("--saida", type=Path, required=True)
args = cli.parse_args(sys.argv[sys.argv.index("--") + 1:])

raw = json.loads(args.medidas.read_text(encoding="utf-8"))
M = raw.get("medidasConfirmadasCorpo", raw)
out = args.saida.resolve()
out.mkdir(parents=True, exist_ok=True)

N_RING = 72


def clamp(v, a, b):
    return min(b, max(a, v))


def smooth(t):
    t = clamp(t, 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def perim(pts):
    return sum((a - b).length for a, b in zip(pts, pts[1:] + pts[:1]))


def raios(circ_m, razao):
    h = ((razao - 1.0) / (razao + 1.0)) ** 2
    b = circ_m / (math.pi * (razao + 1.0) * (1.0 + 3.0 * h / (10.0 + math.sqrt(4.0 - 3.0 * h))))
    a = razao * b
    pts = [Vector((a * math.cos(k * math.tau / N_RING), b * math.sin(k * math.tau / N_RING))) for k in range(N_RING)]
    comp = perim(pts)
    return a * circ_m / comp, b * circ_m / comp


def anel_circ(anel):
    return perim(anel)


def criar_mesh(nome, vs, fs, mat=None):
    mesh = bpy.data.meshes.new(nome)
    mesh.from_pydata(vs, [], fs)
    mesh.update()
    obj = bpy.data.objects.new(nome, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        mesh.materials.append(mat)
    for f in mesh.polygons:
        f.use_smooth = True
    return obj


def criar_loft(nome, aneis, mat, fechar_topo=True, fechar_base=True):
    vs = [p for a in aneis for p in a]
    fs = [
        (
            j * N_RING + i,
            j * N_RING + (i + 1) % N_RING,
            (j + 1) * N_RING + (i + 1) % N_RING,
            (j + 1) * N_RING + i,
        )
        for j in range(len(aneis) - 1)
        for i in range(N_RING)
    ]
    if fechar_base:
        fs.append(tuple(range(N_RING - 1, -1, -1)))
    if fechar_topo:
        fs.append(tuple(range(len(vs) - N_RING, len(vs))))
    return criar_mesh(nome, vs, fs, mat)


def material(nome, rgb, roughness=0.72):
    mat = bpy.data.materials.new(nome)
    mat.diffuse_color = (*rgb, 1.0)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*rgb, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


# --- Dimensoes confirmadas em metros ---
ALTURA = M["alturaCm"] / 100.0
OMBRO_CINTURA = M["ombroAteCinturaCm"] / 100.0
CINTURA_QUADRIL = M["cinturaAoQuadrilCm"] / 100.0
GANCHO_SENTADA = M["alturaGanchoSentadaCm"] / 100.0
OMBRO_TOTAL = M["ombroAOmbroCostasCm"] / 100.0
OMBRO_UNICO = M["ombroCm"] / 100.0
BRACO_COMP = M["bracoDesdeOmbroCm"] / 100.0

CIRC_BUSTO = M["bustoCm"] / 100.0
CIRC_CINTURA = M["cinturaNaturalCm"] / 100.0
CIRC_COS = M["cinturaCosShortCm"] / 100.0
CIRC_QUADRIL = M["quadrilCm"] / 100.0
CIRC_COXA = M["coxaCm"] / 100.0
CIRC_PESCOCO = M["pescocoCm"] / 100.0
CIRC_CABECA = M["cabecaCm"] / 100.0
CIRC_BICEPS = M["bicepsCm"] / 100.0

# Marcos verticais derivados diretamente das alturas confirmadas
BLOCO_SUP_COMP = 0.290
Z_TOPO = ALTURA
Z_BASE_PESCOCO = round(Z_TOPO - BLOCO_SUP_COMP, 4)
Z_CINTURA = round(Z_BASE_PESCOCO - OMBRO_CINTURA, 4)
Z_GANCHO = round(Z_CINTURA - GANCHO_SENTADA, 4)
Z_COS_SHORT = round(Z_CINTURA - 0.040, 4)
Z_QUADRIL = round(Z_GANCHO + 0.025, 4)
Z_BUSTO = round(Z_BASE_PESCOCO - OMBRO_CINTURA * 0.58, 4)
Z_PEITO_SUP = round(Z_BASE_PESCOCO - 0.070, 4)
Z_QUEIXO = round(Z_BASE_PESCOCO + 0.075, 4)
Z_CRANIO = round(Z_QUEIXO + (Z_TOPO - Z_QUEIXO) * 0.56, 4)

bpy.ops.wm.read_factory_settings(use_empty=True)
mat_manequim = material("Manequim_Corpo", (0.35, 0.45, 0.45), 0.72)
mat_marca = material("Marcadores_Medida", (0.76, 0.46, 0.28), 0.78)
mat_base = material("Base_Apoio", (0.86, 0.87, 0.84), 0.92)

objs = []

# --- 1. Tronco, pescoco e cabeca ---
rx_pesc, ry_pesc = raios(CIRC_PESCOCO, 1.05)
rx_busto, ry_busto = raios(CIRC_BUSTO, 1.36)
rx_cint, ry_cint = raios(CIRC_CINTURA, 1.32)
rx_cos, ry_cos = raios(CIRC_COS, 1.35)
rx_quad, ry_quad = raios(CIRC_QUADRIL, 1.40)
rx_cab, ry_cab = raios(CIRC_CABECA, 0.86)  # cranio mais longo em Y (antero-posterior)

# Queda de ombro: 17 cm partindo do raio lateral do pescoco
dz_ombro = -0.026
dx_ombro = math.sqrt(max(0.01, OMBRO_UNICO * OMBRO_UNICO - dz_ombro * dz_ombro))
x_ponta_ombro = rx_pesc + dx_ombro  # ~0.227 m do centro
z_ponta_ombro = Z_BASE_PESCOCO + dz_ombro  # ~1.304 m
# Largura total ombro-a-ombro desejada = 0.500 m (half = 0.250 m incluindo deltoide)
half_ombro_total = OMBRO_TOTAL * 0.5

# (z, rx, ry, y_offset)
chaves_tronco = [
    (Z_GANCHO - 0.004, rx_quad * 0.78, ry_quad * 0.64, 0.008),
    (Z_QUADRIL, rx_quad, ry_quad, 0.012),
    ((Z_QUADRIL + Z_COS_SHORT) * 0.5, (rx_quad + rx_cos) * 0.505, (ry_quad + ry_cos) * 0.505, 0.006),
    (Z_COS_SHORT, rx_cos, ry_cos, 0.002),
    (Z_CINTURA, rx_cint, ry_cint, 0.000),
    ((Z_CINTURA + Z_BUSTO) * 0.5, (rx_cint + rx_busto) * 0.50, (ry_cint + ry_busto) * 0.50, -0.004),
    (Z_BUSTO, rx_busto, ry_busto, -0.010),
    (Z_PEITO_SUP, x_ponta_ombro * 0.88, ry_busto * 0.84, -0.002),
    (z_ponta_ombro - 0.006, x_ponta_ombro * 0.98, ry_pesc * 1.48, 0.001),
    (z_ponta_ombro + 0.010, x_ponta_ombro * 0.72, ry_pesc * 1.28, 0.003),
    (Z_BASE_PESCOCO, rx_pesc, ry_pesc, 0.006),
    (Z_QUEIXO - 0.012, rx_pesc * 0.96, ry_pesc * 0.96, 0.004),
]

z_tronco = []
for a_i in range(44):
    z_tronco.append(chaves_tronco[0][0] + a_i * (chaves_tronco[-1][0] - chaves_tronco[0][0]) / 43.0)
for z_exato in (Z_QUADRIL, Z_COS_SHORT, Z_CINTURA, Z_BUSTO, Z_BASE_PESCOCO):
    if min(abs(z - z_exato) for z in z_tronco) > 0.0008:
        z_tronco.append(z_exato)
z_tronco.sort()

zs_k = [c[0] for c in chaves_tronco]
aneis_tronco = []
for z in z_tronco:
    idx = clamp(bisect.bisect_right(zs_k, z) - 1, 0, len(chaves_tronco) - 2)
    z0, rx0, ry0, y0 = chaves_tronco[idx]
    z1, rx1, ry1, y1 = chaves_tronco[idx + 1]
    t = smooth((z - z0) / max(1e-6, z1 - z0))
    rx = rx0 + (rx1 - rx0) * t
    ry = ry0 + (ry1 - ry0) * t
    yo = y0 + (y1 - y0) * t
    aneis_tronco.append([Vector((rx * math.cos(i * math.tau / N_RING), yo + ry * math.sin(i * math.tau / N_RING), z)) for i in range(N_RING)])

objs.append(criar_loft("Avatar_Tronco_Pescoco", aneis_tronco, mat_manequim))

# --- 2. Cabeca proporcional ate 1.620 m ---
chaves_cab = [
    (Z_QUEIXO - 0.010, rx_pesc * 0.98, ry_pesc * 1.00, 0.002),
    (Z_QUEIXO + 0.022, rx_cab * 0.84, ry_cab * 0.82, -0.010),
    (Z_CRANIO, rx_cab, ry_cab, -0.006),
    (Z_TOPO - 0.045, rx_cab * 0.82, ry_cab * 0.80, -0.004),
    (Z_TOPO - 0.012, rx_cab * 0.44, ry_cab * 0.42, -0.002),
    (Z_TOPO, 0.008, 0.008, -0.002),
]
zs_cab = [c[0] for c in chaves_cab]
aneis_cab = []
for k in range(20):
    z = zs_cab[0] + k * (zs_cab[-1] - zs_cab[0]) / 19.0
    idx = clamp(bisect.bisect_right(zs_cab, z) - 1, 0, len(chaves_cab) - 2)
    z0, rx0, ry0, y0 = chaves_cab[idx]
    z1, rx1, ry1, y1 = chaves_cab[idx + 1]
    t = smooth((z - z0) / max(1e-6, z1 - z0))
    rx = rx0 + (rx1 - rx0) * t
    ry = ry0 + (ry1 - ry0) * t
    yo = y0 + (y1 - y0) * t
    aneis_cab.append([Vector((rx * math.cos(i * math.tau / N_RING), yo + ry * math.sin(i * math.tau / N_RING), z)) for i in range(N_RING)])

objs.append(criar_loft("Avatar_Cabeca", aneis_cab, mat_manequim))

# --- 3. Pernas e pes (Z = 0.000 ate Z_GANCHO + 0.025) ---
rx_coxa, ry_coxa = raios(CIRC_COXA, 1.03)
rx_joelho, ry_joelho = raios(0.355, 1.00)
rx_pant, ry_pant = raios(0.340, 1.02)
rx_torn, ry_torn = raios(0.215, 0.96)
sep_x = rx_coxa + 0.012

z_coxa_topo = Z_GANCHO + 0.018
z_coxa_ref = Z_GANCHO - 0.020
z_joelho = 0.435
z_pant = 0.305
z_torn = 0.075

chaves_perna = [
    (0.000, rx_torn * 1.05, ry_torn * 1.45, -0.032),
    (0.045, rx_torn * 1.00, ry_torn * 1.10, -0.008),
    (z_torn, rx_torn, ry_torn, 0.000),
    (z_pant, rx_pant, ry_pant, 0.006),
    (z_joelho, rx_joelho, ry_joelho, -0.002),
    (z_coxa_ref, rx_coxa, ry_coxa, 0.004),
    (z_coxa_topo, rx_coxa * 1.01, ry_coxa * 1.00, 0.004),
]
zs_p = [c[0] for c in chaves_perna]
z_perna_vals = sorted(set([zs_p[0] + k * (zs_p[-1] - zs_p[0]) / 36.0 for k in range(37)] + [z_coxa_ref]))

info_pernas = {}
for sinal, nome in ((-1.0, "Esq"), (1.0, "Dir")):
    aneis_p = []
    for z in z_perna_vals:
        idx = clamp(bisect.bisect_right(zs_p, z) - 1, 0, len(chaves_perna) - 2)
        z0, rx0, ry0, y0 = chaves_perna[idx]
        z1, rx1, ry1, y1 = chaves_perna[idx + 1]
        t = smooth((z - z0) / max(1e-6, z1 - z0))
        rx = rx0 + (rx1 - rx0) * t
        ry = ry0 + (ry1 - ry0) * t
        yo = y0 + (y1 - y0) * t
        cx = sinal * sep_x * (0.86 + 0.14 * smooth((z - 0.10) / (Z_GANCHO - 0.10)))
        aneis_p.append([Vector((cx + rx * math.cos(i * math.tau / N_RING), yo + ry * math.sin(i * math.tau / N_RING), z)) for i in range(N_RING)])
    objs.append(criar_loft("Avatar_Perna_" + nome, aneis_p, mat_manequim))
    idx_coxa = min(range(len(z_perna_vals)), key=lambda i: abs(z_perna_vals[i] - z_coxa_ref))
    info_pernas[nome] = round(anel_circ(aneis_p[idx_coxa]) * 100.0, 2)

# --- 4. Bracos com biceps = 27 cm, comprimento = 52 cm, ombro-a-ombro externo = 50 cm ---
rx_bic, ry_bic = raios(CIRC_BICEPS, 1.04)
rx_cot, ry_cot = raios(0.235, 1.02)
rx_punho, ry_punho = raios(0.165, 1.10)

# Posiciona a raiz do deltoide abaixo da linha de queda do ombro para fundir sem ressaltos e atingir 50 cm externo
ang_braco = math.radians(13.0)
x_max_arm = 0.0
z_ombro_arm_ref = z_ponta_ombro - 0.026
info_biceps = {}

for sinal, nome in ((-1.0, "Esq"), (1.0, "Dir")):
    dir_eixo = Vector((sinal * math.sin(ang_braco), 0.015, -math.cos(ang_braco))).normalized()
    x_dir = Vector((math.cos(ang_braco), 0.0, sinal * math.sin(ang_braco))).normalized()
    y_dir = Vector((0.0, 1.0, 0.0))

    # Centro do deltoide em s=0.035 fica exatamente em |x| + rx_delt*cos(ang) = 0.250 m
    rx_delt = rx_bic * 1.05
    x_centro_s035 = half_ombro_total - rx_delt * math.cos(ang_braco)
    origem_ombro = Vector((sinal * x_centro_s035, 0.002, z_ombro_arm_ref)) - dir_eixo * 0.035

    # Perfil ao longo do eixo do braco (s=0 no acromio/ombro ate s=0.520 no punho + mao ate 0.655)
    chaves_br = [
        (0.000, rx_bic * 0.52, ry_bic * 0.65),
        (0.035, rx_delt, rx_bic * 1.02),
        (0.140, rx_bic, ry_bic),                  # biceps confirmado 27 cm
        (0.265, rx_cot, ry_cot),                  # cotovelo
        (0.410, rx_punho * 1.16, ry_punho * 1.12),
        (BRACO_COMP, rx_punho, ry_punho),         # punho em 52 cm
        (BRACO_COMP + 0.075, rx_punho * 1.05, ry_punho * 0.62),
        (BRACO_COMP + 0.135, rx_punho * 0.55, ry_punho * 0.38),
        (BRACO_COMP + 0.150, 0.008, 0.008),
    ]
    s_keys = [c[0] for c in chaves_br]
    s_vals = sorted(set([s_keys[0] + k * (s_keys[-1] - s_keys[0]) / 32.0 for k in range(33)] + [0.000, 0.035, 0.140, BRACO_COMP]))

    aneis_br = []
    for s_v in s_vals:
        idx = clamp(bisect.bisect_right(s_keys, s_v) - 1, 0, len(chaves_br) - 2)
        s0, rx0, ry0 = chaves_br[idx]
        s1, rx1, ry1 = chaves_br[idx + 1]
        t = smooth((s_v - s0) / max(1e-6, s1 - s0))
        rx = rx0 + (rx1 - rx0) * t
        ry = ry0 + (ry1 - ry0) * t
        centro = origem_ombro + dir_eixo * s_v
        anel = [
            centro + x_dir * (rx * math.cos(i * math.tau / N_RING)) + y_dir * (ry * math.sin(i * math.tau / N_RING))
            for i in range(N_RING)
        ]
        aneis_br.append(anel)

    objs.append(criar_loft("Avatar_Braco_" + nome, aneis_br, mat_manequim))
    idx_bic = min(range(len(s_vals)), key=lambda i: abs(s_vals[i] - 0.140))
    idx_omb = min(range(len(s_vals)), key=lambda i: abs(s_vals[i] - 0.035))
    info_biceps[nome] = round(anel_circ(aneis_br[idx_bic]) * 100.0, 2)
    x_max_arm = max(x_max_arm, max(abs(p.x) for p in aneis_br[idx_omb]))

# --- 5. Faixas sutis de referencia (cintura, cos, quadril, busto) apenas para visualizacao ---
def adicionar_anel_marcador(nome, anel, raio_tubo=0.0022):
    vs_m, fs_m = [], []
    n_t = 8
    for idx_p, p in enumerate(anel):
        p_prev = anel[(idx_p - 1) % len(anel)]
        p_next = anel[(idx_p + 1) % len(anel)]
        tang = (p_next - p_prev).normalized()
        up = Vector((0.0, 0.0, 1.0))
        normal = tang.cross(up).normalized()
        for k in range(n_t):
            ang = k * math.tau / n_t
            vs_m.append(p + normal * (raio_tubo * math.cos(ang)) + up * (raio_tubo * math.sin(ang)))
    n_p = len(anel)
    for idx_p in range(n_p):
        nxt = (idx_p + 1) % n_p
        for k in range(n_t):
            kn = (k + 1) % n_t
            fs_m.append((idx_p * n_t + k, nxt * n_t + k, nxt * n_t + kn, idx_p * n_t + kn))
    criar_mesh(nome, vs_m, fs_m, mat_marca)


idx_busto = min(range(len(z_tronco)), key=lambda i: abs(z_tronco[i] - Z_BUSTO))
idx_cint = min(range(len(z_tronco)), key=lambda i: abs(z_tronco[i] - Z_CINTURA))
idx_cos = min(range(len(z_tronco)), key=lambda i: abs(z_tronco[i] - Z_COS_SHORT))
idx_quad = min(range(len(z_tronco)), key=lambda i: abs(z_tronco[i] - Z_QUADRIL))
idx_pesc = min(range(len(z_tronco)), key=lambda i: abs(z_tronco[i] - Z_BASE_PESCOCO))

adicionar_anel_marcador("Marca_Busto", aneis_tronco[idx_busto])
adicionar_anel_marcador("Marca_Cintura", aneis_tronco[idx_cint])
adicionar_anel_marcador("Marca_CosShort", aneis_tronco[idx_cos])
adicionar_anel_marcador("Marca_Quadril", aneis_tronco[idx_quad])

# Pedestal baixo no plano Z=0
bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=0.34, depth=0.010, location=(0.0, 0.0, -0.005))
pedestal = bpy.context.active_object
pedestal.name = "Base_Piso"
pedestal.data.materials.append(mat_base)

# --- Exporta OBJ em mm (eixo Y para cima) ---
obj_path = out / "avatar-corpo-mm.obj"
with obj_path.open("w", encoding="ascii") as fh:
    fh.write("# Costureira Lab - Avatar corpo completo em milimetros (Y up)\n")
    base_v = 1
    for ob in objs:
        fh.write(f"o {ob.name}\n")
        for v in ob.data.vertices:
            x, y, z = v.co
            fh.write(f"v {1000.0 * x:.4f} {1000.0 * z:.4f} {-1000.0 * y:.4f}\n")
        for poly in ob.data.polygons:
            fh.write("f " + " ".join(str(base_v + vi) for vi in poly.vertices) + "\n")
        base_v += len(ob.data.vertices)

# --- Iluminacao e render ortografico ---
s = bpy.context.scene
s.render.engine = "BLENDER_EEVEE"
s.render.resolution_x = 760
s.render.resolution_y = 1480
s.render.resolution_percentage = 100
s.render.image_settings.file_format = "PNG"
s.render.film_transparent = False
s.world = bpy.data.worlds.new("Estudio_Corpo")
s.world.use_nodes = True
s.world.node_tree.nodes["Background"].inputs[0].default_value = (0.94, 0.95, 0.93, 1.0)
s.world.node_tree.nodes["Background"].inputs[1].default_value = 0.85

for xyz, energia, tam in [((-2.0, -2.8, 2.4), 520, 3.2), ((2.2, -1.8, 2.0), 300, 3.0), ((0.2, 2.8, 2.2), 420, 3.2)]:
    l = bpy.data.lights.new("Luz", "AREA")
    l.energy = energia
    l.shape = "DISK"
    l.size = tam
    lo = bpy.data.objects.new("Luz", l)
    bpy.context.collection.objects.link(lo)
    lo.location = xyz
    lo.rotation_euler = (Vector((0, 0, 0.88)) - lo.location).to_track_quat("-Z", "Y").to_euler()

cam_data = bpy.data.cameras.new("Cam")
cam_data.type = "ORTHO"
cam_data.ortho_scale = 1.82
cam = bpy.data.objects.new("Cam", cam_data)
bpy.context.collection.objects.link(cam)
s.camera = cam

alvo = Vector((0.0, 0.0, ALTURA * 0.50))
for nome, ang in [("frente", 0), ("lado", 82), ("costas", 180)]:
    rad = math.radians(ang)
    cam.location = (2.8 * math.sin(rad), -2.8 * math.cos(rad), ALTURA * 0.50)
    cam.rotation_euler = (alvo - cam.location).to_track_quat("-Z", "Y").to_euler()
    s.render.filepath = str(out / f"{nome}.png")
    bpy.ops.render.render(write_still=True)

bpy.ops.wm.save_as_mainfile(filepath=str(out / "avatar-corpo.blend"))

z_max_cab = max(v.co.z for v in bpy.data.objects["Avatar_Cabeca"].data.vertices)
conferencia = {
    "alturaTotalCm": round(z_max_cab * 100.0, 2),
    "bustoCm": round(anel_circ(aneis_tronco[idx_busto]) * 100.0, 2),
    "cinturaNaturalCm": round(anel_circ(aneis_tronco[idx_cint]) * 100.0, 2),
    "cinturaCosShortCm": round(anel_circ(aneis_tronco[idx_cos]) * 100.0, 2),
    "quadrilCm": round(anel_circ(aneis_tronco[idx_quad]) * 100.0, 2),
    "pescocoCm": round(anel_circ(aneis_tronco[idx_pesc]) * 100.0, 2),
    "cabecaCm": round(max(anel_circ(a) for a in aneis_cab) * 100.0, 2),
    "coxaEsqCm": info_pernas["Esq"],
    "coxaDirCm": info_pernas["Dir"],
    "bicepsEsqCm": info_biceps["Esq"],
    "bicepsDirCm": info_biceps["Dir"],
    "ombroAOmbroExternoCm": round(x_max_arm * 200.0, 2),
    "ombroIndividualCm": round(math.hypot(dx_ombro, dz_ombro) * 100.0, 2),
    "ombroAteCinturaCm": round((Z_BASE_PESCOCO - Z_CINTURA) * 100.0, 2),
    "alturaGanchoSentadaCm": round((Z_CINTURA - Z_GANCHO) * 100.0, 2),
    "cinturaAoQuadrilCurvaLateralAproxCm": round(
        math.hypot(Z_CINTURA - Z_QUADRIL, rx_quad - rx_cint) * 100.0, 2
    ),
    "bracoDesdeOmbroAtePunhoCm": round(BRACO_COMP * 100.0, 2),
    "mangaDesdePescocoCm": round((math.hypot(dx_ombro, dz_ombro) + BRACO_COMP) * 100.0, 2),
    "marcosZ_cm": {
        "topoCabeca": round(Z_TOPO * 100.0, 1),
        "basePescoco": round(Z_BASE_PESCOCO * 100.0, 1),
        "busto": round(Z_BUSTO * 100.0, 1),
        "cinturaNatural": round(Z_CINTURA * 100.0, 1),
        "cosShort": round(Z_COS_SHORT * 100.0, 1),
        "quadril": round(Z_QUADRIL * 100.0, 1),
        "gancho": round(Z_GANCHO * 100.0, 1),
    },
    "arquivos": [
        "avatar-corpo-mm.obj",
        "avatar-corpo.blend",
        "frente.png",
        "lado.png",
        "costas.png",
        "avatar-conferencia.json",
    ],
}
(out / "avatar-conferencia.json").write_text(json.dumps(conferencia, ensure_ascii=False, indent=2), encoding="utf-8")
print("AVATAR_CORPO_OK", json.dumps(conferencia))
