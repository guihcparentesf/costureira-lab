"""Render the Costureira Lab sewing demonstrations using the fitted pattern."""
import argparse
import json
import math
from pathlib import Path
import random
import sys

import bpy
from mathutils import Matrix, Vector


ARG = argparse.ArgumentParser()
ARG.add_argument("--dados", type=Path, required=True)
ARG.add_argument("--saida", type=Path, required=True)
ARG.add_argument("--aula")
ARG.add_argument("--amostra", action="store_true")
ARGS = ARG.parse_args(sys.argv[sys.argv.index("--") + 1:])
DADOS = json.loads(ARGS.dados.read_text(encoding="utf-8"))
FPS = DADOS.get("fps",12)
FRAMES = FPS * DADOS.get("segundos",4)
PECAS = {p["id"]: p for p in DADOS["pecas"]}
D = DADOS["desenho"]
MED = DADOS["medidas"]


def cor(hexadecimal):
    def linear(v):
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return tuple(linear(int(hexadecimal[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1.0,)


def material(nome, tom):
    valor = bpy.data.materials.new(nome)
    valor.diffuse_color = cor(tom)
    return valor


def materiais():
    return {nome: material(nome, tom) for nome, tom in {
        "direito": "ca965d", "avesso": "bdcdc5", "borda": "a19178", "onca": "593a31",
        "miolo": "d1a26b", "linha": "236c69", "rosa": "aa3b4f", "metal": "7c8d92",
        "cabeca": "c75b46", "fio": "9c3655", "elastico": "79a6a1", "papel": "efe9da",
        "painel": "d8e7e0", "escuro": "1d3638", "claro": "f8f3e8",
        "manequim": "8da7ab", "apoio": "567477",
    }.items()}


def ponto(p, dx=0, dy=0, espelho=False, z=0):
    return (dx + (-p[0] if espelho else p[0]), dy-p[1], z)


def fechado(p):
    return p + [[-x, y] for x, y in p[-2:0:-1]]


def lado_dentro(p, pol):
    x, y = p
    dentro = False
    for (a, b), (c, d) in zip(pol, pol[1:]+pol[:1]):
        if (b > y) != (d > y) and x < (c-a)*(y-b)/(d-b)+a:
            dentro = not dentro
    return dentro


def cm(n):
    return str(round(n, 2)).removesuffix(".0").replace(".", ",")


class Cena:
    def __init__(self, roteiro):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.scene = bpy.context.scene
        self.m = materiais()
        self.roteiro = roteiro
        self.objetos = []
        self.indice = 0
        self.inicio = 1
        self.fim = 1
        self.quadros = []
        fontes = Path("C:/Windows/Fonts")
        self.fonte = bpy.data.fonts.load(str(fontes/"segoeui.ttf")) if (fontes/"segoeui.ttf").is_file() else None
        self.negrito = bpy.data.fonts.load(str(fontes/"segoeuib.ttf")) if (fontes/"segoeuib.ttf").is_file() else self.fonte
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
        sh.curvature_ridge_factor = 1.15
        sh.curvature_valley_factor = .75
        sh.show_specular_highlight = True
        sh.background_type = "WORLD"
        s.world = bpy.data.worlds.new("Mesa clara")
        s.world.color = cor("e7e9e2")[:3]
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

    def tecido(self, nome, xyz, frente=True, textura=True, pai=None, esp=1.4):
        pol = [(x, y) for x, y, _ in xyz]
        area = sum(a*d-b*c for (a,b),(c,d) in zip(pol,pol[1:]+pol[:1]))
        if area < 0:
            xyz = list(reversed(xyz))
            pol = list(reversed(pol))
        n = len(xyz)
        verts = xyz + [(x,y,z-esp) for x,y,z in xyz]
        faces = [list(range(n)), list(range(2*n-1,n-1,-1))]
        faces.extend((i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n))
        topo = "direito" if frente else "avesso"
        baixo = "avesso" if frente else "direito"
        self.geometria(nome,verts,faces,[topo,baixo,"borda"],[0,1]+[2]*n,pai)
        if not textura:
            return
        self.manchas(pol,xyz[0][2]+.055 if frente else xyz[0][2]-esp-.055,pai)

    def manchas(self, pol, z, pai):
        # The print is a contrast aid and follows the fabric on the right face.
        x0,x1 = min(x for x,y in pol),max(x for x,y in pol)
        y0,y1 = min(y for x,y in pol),max(y for x,y in pol)
        rng = random.Random(7)
        passo = max(16, math.sqrt((x1-x0)*(y1-y0)/600))
        vertices, faces, indices = [], [], []
        for i in range(int((x1-x0)/passo)+1):
            for j in range(int((y1-y0)/passo)+1):
                x = x0+(i+.2+rng.random()*.56)*passo
                y = y0+(j+.2+rng.random()*.56)*passo
                r = passo*(.15+rng.random()*.12)
                pontos = [(x+math.cos(a*math.tau/7)*r*(.8+rng.random()*.4),
                           y+math.sin(a*math.tau/7)*r*(.65+rng.random()*.5)) for a in range(7)]
                if not all(lado_dentro(p,pol) for p in pontos):
                    continue
                for fator, altura, indice in ((1,z,0),(.48,z+(.02 if z>0 else -.02),1)):
                    ini = len(vertices)
                    vertices.extend((x+(a-x)*fator,y+(b-y)*fator,altura) for a,b in pontos)
                    faces.append(tuple(range(ini,ini+7)))
                    indices.append(indice)
        if faces:
            self.geometria("direito estampado",vertices,faces,["onca","miolo"],indices,pai)

    def plano(self, nome, ps, dx=0, dy=0, z=0, espelho=False, frente=True, pai=None, textura=True):
        self.tecido(nome,[ponto(p,dx,dy,espelho,z) for p in ps],frente,textura,pai)

    def fio(self, nome, ps, raio=1, tom="linha", pai=None, animar=None):
        dados = bpy.data.curves.new(nome,"CURVE")
        dados.dimensions = "3D"
        dados.bevel_depth = raio
        dados.bevel_resolution = 2
        caminho = dados.splines.new("POLY")
        caminho.points.add(len(ps)-1)
        for alvo, xyz in zip(caminho.points,ps):
            alvo.co = (*xyz,1)
        dados.materials.append(self.m[tom])
        obj = self.obj(nome,dados)
        obj.parent = pai
        if animar:
            dados.bevel_factor_end = 0
            dados.keyframe_insert(data_path="bevel_factor_end",frame=self.marco(animar[0]))
            dados.bevel_factor_end = 1
            dados.keyframe_insert(data_path="bevel_factor_end",frame=self.marco(animar[1]))
        return obj

    def esfera(self, nome, centro, r, tom, pai=None):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=6, radius=r, location=centro)
        obj = bpy.context.object
        obj.name = nome
        obj.data.materials.append(self.m[tom])
        obj.parent = pai
        self.objetos.append(obj)
        return obj

    def placa(self, nome, xyz, w, h, tom, pai=None):
        x, y, z = xyz
        return self.geometria(nome,[(x,y,z),(x+w,y,z),(x+w,y+h,z),(x,y+h,z)],[(0,1,2,3)],[tom],pai=pai)

    def texto(self, texto, xyz, tamanho, tom="escuro", pai=None, negrito=False):
        dados = bpy.data.curves.new(texto,"FONT")
        dados.body = texto
        dados.size = tamanho
        dados.space_character = 1.03
        fonte = self.negrito if negrito else self.fonte
        if fonte:
            dados.font = fonte
        dados.materials.append(self.m[tom])
        obj = self.obj(texto,dados)
        obj.parent = pai
        obj.location = xyz
        return obj

    def chave(self, obj, dado, valores):
        for desloc, valor in valores:
            setattr(obj,dado,valor)
            obj.keyframe_insert(data_path=dado,frame=self.marco(desloc))

    def marco(self, passo):
        return self.inicio+round(passo*FPS/24)

    def pino(self, x, y, z, tamanho, atraso=8, horizontal=False):
        g = self.grupo("Alfinete")
        g.location = (x,y,z)
        p = (tamanho,0,2) if horizontal else (tamanho*.62,tamanho*.7,2)
        self.fio("haste",[(0,0,0),(p[0]*.36,p[1]*.36,-.34*tamanho),p],tamanho*.048,"metal",g)
        self.esfera("cabeça do alfinete",p,tamanho*.15,"cabeca",g)
        self.chave(g,"location",[(0,(x-p[0]*.8,y-p[1]*.8,z+tamanho)),
                                 (atraso,(x-p[0]*.8,y-p[1]*.8,z+tamanho)),
                                 (atraso+12,(x,y,z))])
        return g

    def quadro(self, alvo, largura, inclina=.16, lado=0):
        self.inicio = self.indice*FRAMES+1
        self.fim = self.inicio+FRAMES-1
        self.objetos = []
        dados = bpy.data.cameras.new("Câmera ortográfica")
        dados.type = "ORTHO"
        dados.ortho_scale = largura
        dados.clip_start = .1
        dados.clip_end = 24000
        cam = self.obj("Vista didática",dados)
        dist = max(260,largura*1.35)
        x,y,z=alvo
        cam.location=(x+dist*lado,y-dist*inclina,z+dist)
        normal=(cam.location-Vector(alvo)).normalized()
        horizontal=Vector((0,1,0)).cross(normal).normalized()
        vertical=normal.cross(horizontal)
        cam.rotation_euler=Matrix((horizontal,vertical,normal)).transposed().to_euler()
        cam["foco"] = alvo
        self.scene.timeline_markers.new("Etapa "+str(self.indice+1),frame=self.inicio).camera=cam
        if self.indice == 0:
            self.scene.camera = cam
        # Titles are in camera space so they remain readable in every macro view.
        self.placa("faixa do título",(-largura/2,largura*.204,-dist/3),largura,largura*.12,"escuro",cam)
        self.texto(self.roteiro["titulo"].upper()+"   /   "+str(self.indice+1).zfill(2),
                   (-largura*.45,largura*.268,-dist/3+1),largura*.019,"claro",cam,True)
        self.texto(self.roteiro["etapas"][self.indice]["titulo"],
                   (-largura*.45,largura*.225,-dist/3+1),largura*.028,"claro",cam,True)
        self.placa("mesa",(-9000,-9000,-170),18000,18000,"papel")

    def fechar(self, quadro=None):
        self.quadros.append(self.fim-2 if quadro is None else self.marco(quadro))
        for obj in self.objetos:
            for flag in ("hide_render", "hide_viewport"):
                for frame, escondido in ((self.inicio-1,True), (self.inicio,False),
                                         (self.fim,False), (self.fim+1,True)):
                    setattr(obj,flag,escondido)
                    obj.keyframe_insert(data_path=flag,frame=frame)
            obj.hide_viewport = False
        self.indice += 1

    def render(self,destino):
        destino = destino.resolve()
        destino.mkdir(parents=True,exist_ok=True)
        s=self.scene
        assert self.indice == len(self.roteiro["etapas"])
        s.frame_start = 1
        s.frame_end = self.fim
        s.render.resolution_percentage = 100
        s.render.resolution_x = 1440
        s.render.resolution_y = 900
        imagem=s.render.image_settings
        if hasattr(imagem, "media_type"):
            imagem.media_type = "IMAGE"
        imagem.file_format = "PNG"
        imagem.color_mode = "RGB"
        for i,frame in enumerate(self.quadros):
            s.frame_set(frame)
            s.render.filepath = str(destino/f"passo-{i+1:02d}.png")
            bpy.ops.render.render(write_still=True)
        if ARGS.amostra:
            return
        s.frame_set(self.quadros[0])
        for tela in bpy.data.screens:
            for area in tela.areas:
                if area.type == "VIEW_3D":
                    vista = area.spaces.active
                    vista.shading.color_type = "MATERIAL"
                    vista.overlay.show_overlays = False
                    vista.region_3d.view_location = s.camera["foco"]
                    vista.region_3d.view_rotation = s.camera.rotation_euler.to_quaternion()
                    vista.region_3d.view_distance = s.camera.data.ortho_scale
                    vista.region_3d.view_perspective = "CAMERA"
        for i, frame in enumerate(self.quadros):
            s.timeline_markers.get("Etapa "+str(i+1)).name = f'{i+1:02d} · {self.roteiro["etapas"][i]["titulo"]}'
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_as_mainfile(filepath=str(destino/"cena.blend"),compress=True)
        s.render.resolution_x = 960
        s.render.resolution_y = 600
        s.display.render_aa = "5"
        if hasattr(imagem, "media_type"):
            imagem.media_type = "VIDEO"
        else:
            imagem.file_format = "FFMPEG"
        s.render.ffmpeg.format = "MPEG4"
        s.render.ffmpeg.codec = "H264"
        s.render.ffmpeg.constant_rate_factor = "MEDIUM"
        prefixo = destino/"video-"
        s.frame_set(1)
        s.render.filepath = str(prefixo)
        bpy.ops.render.render(animation=True)
        arquivo = destino/f"video-0001-{self.fim:04d}.mp4"
        arquivo.replace(destino/"aula.mp4")


def corpo_e_revel(c, origem=(0,0), espelho=False, verso=False, mover=False):
    x,y=origem
    grupo=c.grupo("Revel móvel")
    c.plano("frente da blusa",PECAS["F"]["corte"],x,y,0,espelho,not verso)
    c.plano("revel da frente",PECAS["RF"]["corte"],x,y,2.4,espelho,verso,grupo)
    if mover:
        c.chave(grupo,"location",[(0,(-14,24,54)),(16,(-14,24,54)),(74,(0,0,0))])
    return grupo


def linha_revel(c, x, y, espelho, comeco, fim, volta=False):
    ps=next(p["pontos"] for p in PECAS["RF"]["marcas"] if p["tipo"]=="costura")[:-1]
    if volta:
        ps=list(reversed(ps))
    c.fio("Linha de costura da frente",[ponto(p,x,y,espelho,3) for p in ps],1.55,animar=(comeco,fim))


def limitar(ps, eixo, limite, abaixo):
    partes = []
    for a,b in zip(ps,ps[1:]+ps[:1]):
        ta,tb = (a[eixo] <= limite) == abaixo, (b[eixo] <= limite) == abaixo
        if ta:
            partes.append(a)
        if ta != tb:
            f=(limite-a[eixo])/(b[eixo]-a[eixo])
            partes.append([u+f*(v-u) for u,v in zip(a,b)])
    return partes


def tesoura_no_picote(c, a, b):
    g=c.grupo("Tesoura · ponta controlada")
    g.rotation_euler.z=math.atan2(b[1]-a[1],b[0]-a[0])-math.pi/2
    for sinal in (-1,1):
        c.fio("argola da tesoura",[(sinal*3+2.4*math.cos(i*math.tau/22),
            -14+3.6*math.sin(i*math.tau/22),0) for i in range(23)],.45,"rosa",g)
        c.geometria("lâmina da tesoura",[(sinal*2.4,-11,0),(sinal*1.1,-8,.2),(0,0,.1),(0,-11,.1)],
                     [(0,1,2,3)],["metal"],pai=g)
    c.chave(g,"location",[(0,(a[0]+12,a[1]+11,5)),(13,(a[0]+12,a[1]+11,5)),
                         (24,(a[0],a[1],4)),(38,(b[0],b[1],4)),(53,(a[0]+12,a[1]+10,8))])


def contorno(c, nome, pontos, dx=0, dy=0, z=3, raio=1.2, tom="linha", animar=None):
    return c.fio(nome,[ponto(p,dx,dy,z=z) for p in pontos],raio,tom,animar=animar)


def agulha(c, ps, primeiro=18, ultimo=78, tamanho=15):
    grupo = c.grupo("Agulha acompanha a costura")
    c.fio("agulha",[(0,0,0),(.8,tamanho*.45,tamanho)],tamanho*.036,"metal",grupo)
    n = len(ps)
    # Alternate above and below the two layers along the actual sewing line.
    poses = [(0, (ps[0][0],ps[0][1],ps[0][2]+tamanho))]
    for i,(x,y,z) in enumerate(ps):
        t = primeiro+(ultimo-primeiro)*i/(n-1)
        poses.append((t,(x,y,z+(-tamanho*.45 if i%2 else tamanho*.28))))
    c.chave(grupo,"location",poses)
    return grupo


def corte(c):
    fila = [("F",True,"Frente"),("F",False,"Frente"),("C",False,"Costas"),
            ("M",True,"Manga"),("M",False,"Manga"),("RF",True,"Revel"),
            ("RF",False,"Revel"),("RC",False,"Revel costas")]
    largura = 0
    pecas = []
    for chave,espelho,nome in fila:
        ps = PECAS[chave]["corte"]
        if chave in ("C","RC"):
            ps = fechado(ps)
        ps = [[-x if espelho else x,y] for x,y in ps]
        esquerda,direita = min(x for x,y in ps),max(x for x,y in ps)
        pecas.append((nome,ps,largura-esquerda,largura))
        largura += direita-esquerda+35
    c.quadro((largura/2,-110,0),largura*1.06,.09)
    for nome,ps,dx,x in pecas:
        c.plano(nome,ps,dx,205)
        c.texto(nome,(x,-445,3),29,negrito=True)
    c.fechar()

    f = PECAS["F"]
    c.quadro((35,-180,0),445,.24)
    c.plano("tecido no fio",[[-108,-6],[161,-6],[161,353],[-108,353]],textura=False)
    c.plano("papel do molde",limitar(f["corte"],0,142,True),z=2,frente=False,textura=False)
    contorno(c,"borda de corte",[[-108,10],[-108,351]],raio=1.35,tom="onca")
    x_fio = D["ombro"][0]
    y0, y1 = [D["altura"]["cava"]*.85, min(D["altura"]["barra"]*.74,271)]
    contorno(c,"seta do fio",[[x_fio,y0],[x_fio,y1],[x_fio-7,y1-13],[x_fio,y1],[x_fio+7,y1-13]],raio=1.08)
    x_costura = D["decoteFrente"][0][0]
    x_corte = x_costura-MED["margemCm"]*10
    contorno(c,"corte na borda do papel",[[x_corte,118],[x_corte,304]],raio=1.4,tom="rosa",animar=(15,73))
    contorno(c,"linha de costura",[[x_costura,118],[x_costura,304]],raio=1.08,z=3.5)
    c.texto("Borda do tecido",(-156,-328,3),9,negrito=True)
    c.texto("Fio",(x_fio+9,-208,4),11,negrito=True)
    c.texto("Rosa · corte",(-30,-319,4),9,negrito=True)
    c.texto("Verde · costura",(-30,-334,4),9,negrito=True)
    c.fechar()

    c.quadro((0,-71,0),486,.19)
    manga = PECAS["M"]
    c.plano("transfira pelo avesso",limitar(manga["corte"],1,218,True),frente=False)
    for marca in manga["marcas"]:
        if marca.get("id"):
            contorno(c,marca["id"],marca["pontos"],raio=1.25,tom="rosa",animar=(12,70))
    c.texto("TOPO",(-16,11,4),10,negrito=True)
    c.texto("FRENTE · 1",(-185,-174,4),10,negrito=True)
    c.texto("COSTAS · 2",(105,-174,4),10,negrito=True)
    c.fechar()


def corpo(c):
    f, costas = PECAS["F"], PECAS["C"]
    ombro = [D["ombro"],D["ponta"]]

    def pilha(mover):
        c.plano("costas · estampa para cima",limitar(costas["corte"],1,129,True))
        grupo = c.grupo("Frente desce sobre as costas")
        c.plano("frente · avesso para cima",limitar(f["corte"],1,129,True),z=2.3,frente=False,pai=grupo)
        if mover:
            c.chave(grupo,"location",[(0,(-18,7,49)),(16,(-18,7,49)),(51,(0,0,0))])
        return grupo

    c.quadro((144,-37,14),295,.75)
    pilha(True)
    for i,t in enumerate((.10,.90,.52)):
        p = Vector(ombro[0]).lerp(Vector(ombro[1]),t)
        c.pino(*ponto(p,z=3),11,51+i*9)
    c.texto("1  Decote",(40,-84,4),8.5,negrito=True)
    c.texto("2  Ponta da cava",(158,-84,4),8.5,negrito=True)
    c.fechar()

    c.quadro((147,-30,0),290,.44)
    pilha(False)
    ps = [ponto(p,z=3) for p in ombro]
    contorno(c,"costura do ombro",ombro,animar=(15,75))
    amostras = [Vector(ps[0]).lerp(Vector(ps[1]),i/14) for i in range(15)]
    agulha(c,amostras)
    a,b = [Vector(p) for p in ombro]
    eixo = (b-a).normalized()
    normal = Vector((eixo.y,-eixo.x))
    meio = a.lerp(b,.5)
    contorno(c,"margem do ombro",[meio,meio+normal*MED["margemCm"]*10],raio=.6,tom="rosa")
    c.texto(cm(MED["margemCm"])+" cm",ponto(meio+normal*16,z=4),8,negrito=True)
    c.texto("Comece no decote",(31,-100,4),8,negrito=True)
    c.texto("Pare na ponta do ombro",(149,-100,4),7.3)
    c.fechar()

    lateral = [D["axila"],*D["lateral"]]
    axila, barra = D["altura"]["cava"], D["altura"]["barra"]
    c.quadro((D["largura"]["busto"]-60,-axila-(barra-axila)*.39,0),max(640,2.27*(barra-axila)),.3)
    c.plano("costas",costas["corte"])
    c.plano("frente sobre as costas",f["corte"],z=2.4,frente=False)
    for i,p in enumerate((lateral[0],min(lateral,key=lambda q: abs(q[1]-D["altura"]["cintura"])),lateral[-1])):
        c.pino(*ponto(p,z=4),14,4+i*14)
    contorno(c,"costura axila à barra",lateral,raio=2,animar=(42,83))
    for texto,p in (("Axila",lateral[0]),("Barra",lateral[-1])):
        c.texto(texto,ponto(p,27,z=4),16,negrito=True)
    c.fechar()


def revel(c):
    f=PECAS["F"]; rf=PECAS["RF"]; cc=PECAS["C"]; rc=PECAS["RC"]
    meio=D["decoteCostas"][0]
    c.quadro((-30,0,0),1810,.10)
    c.plano("Frente esquerda",f["corte"],-630,255,0,True)
    c.plano("Frente direita",f["corte"],-580,255)
    c.plano("Costas",fechado(cc["corte"]),15,255)
    c.plano("Revel esquerdo",rf["corte"],465,255,0,True,False)
    c.plano("Revel direito",rf["corte"],610,255,0,False,False)
    c.plano("Revel das costas",fechado(rc["corte"]),540,345,1,False,False)
    for desloca, altura, espelho in ((465,255,True),(610,255,False),(540,345,True),(540,345,False)):
        c.fio("Ombro que une os revéis",[ponto(p,desloca,altura,espelho,2)
              for p in (D["ombro"],D["fimOmbroRevel"])],2.45,"linha",animar=(23,60))
    c.texto("DUAS FRENTES",(-858,-410,4),29,negrito=True)
    c.texto("COSTAS",(-62,-410,4),29,negrito=True)
    c.texto("TRÊS REVÉIS",(410,-410,4),29,negrito=True)
    c.texto("Verde · ombros que unem as faixas",(344,-452,4),18)
    c.fechar()

    c.quadro((93,-163,15),610,.79)
    corpo_e_revel(c,mover=True)
    c.texto("Revel · avesso à vista",(-137,-25,3),15,negrito=True)
    c.texto("Blusa · direito estampado",(-137,-255,3),15)
    c.fechar()

    c.quadro((0,-211,0),1710,.12)
    corpo_e_revel(c,(-155,22),True)
    corpo_e_revel(c,(155,22),False)
    c.plano("zoom das costas no decote",limitar(fechado(cc["corte"]),1,100,True),0,129,0,False,True,textura=False)
    c.plano("revel das costas",fechado(rc["corte"]),0,129,2.4,False,False)
    x,y,z=ponto(meio,0,129,False,5)
    c.pino(x,y,z,20,5)
    c.texto("1  Meio das costas",(-91,79,5),23,negrito=True)
    for espelho, x in ((True,-155),(False,155)):
        a,b,z=ponto(D["ombro"],x,22,espelho,5)
        c.pino(a,b,z,19,23 if espelho else 32)
        a,b,z=ponto(D["fimRevel"],x,22,espelho,5)
        c.pino(a,b,z,22,49 if espelho else 58)
    c.texto("2  Ombros",(-58,-105,5),22,negrito=True)
    c.texto("3  Marcas da barra",(-107,-590,5),22,negrito=True)
    c.fechar()

    c.quadro((0,-211,0),1540,.1)
    # The three matching paths are spaced apart as a sewing map.
    corpo_e_revel(c,(-270,65),True)
    corpo_e_revel(c,(270,65),False)
    c.plano("revel das costas",fechado(rc["corte"]),0,80,2,False,False)
    linha_revel(c,-270,65,True,5,38)
    dc=D["decoteCostas"]
    costas=[ponto(p,0,80,True,3) for p in reversed(dc[1:])]+[ponto(p,0,80,False,3) for p in dc]
    c.fio("Decote das costas",costas,1.6,animar=(38,57))
    linha_revel(c,270,65,False,57,88,True)
    c.texto("1  Suba pela frente",(-560,-579,3),21,negrito=True)
    c.texto("2  Contorne o decote",(-129,-58,3),21,negrito=True)
    c.texto("3  Desça pela outra frente",(248,-579,3),21,negrito=True)
    c.fechar()

    c.quadro((89,-88,0),234,.16)
    # Enlarge both actual curves. Their tips stop 2 mm from the stitch line.
    def zoom(ps, x1, y0, y1):
        return limitar(limitar(limitar(ps,0,x1,True),1,y0,False),1,y1,True)
    c.plano("Decote em zoom",zoom(f["corte"],74,47,119),frente=True)
    c.plano("Revel do decote em zoom",zoom(rf["corte"],74,47,119),z=2.4,frente=False)
    n=len(D["decoteFrente"])
    ps=f["linha"][:n]
    c.fio("Linha que deve ficar intacta",[ponto(p,z=2.8) for p in ps],.43)
    for i,j in enumerate((7,12,16)):
        p,q=Vector(ps[j]),Vector(f["corte"][j])
        termina=p+(q-p).normalized()*2
        c.fio("Pique de alívio",[ponto(q,z=3),ponto(termina,z=3)],.40,"rosa",animar=(i*17+9,i*17+23))
        if j == 12:
            tesoura_no_picote(c,ponto(q),ponto(termina))
    fundo=MED["comprimentoCm"]*10
    desloca=fundo-121
    c.plano("Canto da frente em zoom",zoom(f["corte"],77,fundo-77,fundo+10),110,desloca,frente=True)
    c.plano("Revel do canto em zoom",zoom(rf["corte"],77,fundo-77,fundo+10),110,desloca,2.4,frente=False)
    arco=[D["fimCurva"]]+D["curvaBarra"]
    c.fio("Costura da curva da barra",[ponto(p,110,desloca,z=2.8) for p in arco],.43)
    for i,j in enumerate((8,13,19)):
        p=Vector(arco[j])
        q=Vector(f["corte"][f["linha"].index(arco[j])])
        normal=(q-p).normalized()
        tangente=Vector((normal.y,-normal.x))
        v=[q+tangente*2.1,p+normal*2,q-tangente*2.1]
        c.fio("Pique em V",[ponto(a,110,desloca,z=3) for a in v],.41,"rosa",animar=(i*16+14,i*16+30))
    c.texto("Decote · cortes retos",(-12,-132,3),6,negrito=True)
    c.texto("Barra · pequenos V",(104,-143,3),6,negrito=True)
    c.fechar()

    c.quadro((0,-11,0),158,1.02)
    c.tecido("blusa estendida",[(0,-22,0),(63,-22,0),(63,23,0),(0,23,0)],True,True,esp=1)
    h=c.grupo("Revel abre em torno da junção")
    c.tecido("revel",[(-57,-22,0),(0,-22,0),(0,23,0),(-57,23,0)],True,True,h,1)
    c.placa("margens sob o revel",(-9,-22,-1.8),9,45,"borda")
    c.chave(h,"location",[(0,(0,0,2)),(48,(0,0,.15))])
    c.chave(h,"rotation_euler",[(0,(0,-math.pi,0)),(12,(0,-math.pi,0)),(54,(0,0,0))])
    c.fio("Junção",[(0,-22,.5),(0,23,.5)],.55,"linha")
    c.fio("Ponto de assentamento sobre as margens",[(-3,-21,.6),(-3,22,.6)],.33,"fio",animar=(57,82))
    c.texto("Revel",(-53,-32,1),5.7,negrito=True)
    c.texto("Blusa",(24,-32,1),5.7,negrito=True)
    c.fechar()

    c.quadro((0,-8,0),161,.87)
    g=c.grupo("Conjunto gira para mostrar o avesso")
    h=c.grupo("Revel dobra por baixo da blusa")
    h.parent=g
    c.tecido("corpo da blusa",[(0,-25,0),(60,-25,0),(60,25,0),(0,25,0)],True,True,g,1)
    c.tecido("revel estampado",[(-42,-25,0),(0,-25,0),(0,25,0),(-42,25,0)],True,True,h,1)
    c.fio("Borda virada",[(0,-25,0),(0,25,0)],.58,"linha",g)
    c.chave(h,"rotation_euler",[(0,(0,0,0)),(12,(0,0,0)),(49,(0,-math.pi,0))])
    c.chave(h,"location",[(0,(0,0,0)),(49,(0,0,-1.6))])
    c.chave(g,"rotation_euler",[(0,(0,0,0)),(55,(0,0,0)),(83,(0,math.pi,0))])
    c.texto("Faixa por dentro · vista do avesso",(-65,-36,3),6.3,negrito=True)
    c.fechar()


def aneis(c,nome,vertices,tom,pai=None,pontas=True,estampa=False,fechar_anel=True):
    n = len(vertices[0])
    faces = [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
             for j in range(len(vertices)-1) for i in range(n if fechar_anel else n-1)]
    if pontas:
        faces.extend([tuple(range(n-1,-1,-1)),tuple(range((len(vertices)-1)*n,len(vertices)*n))])
    rng=random.Random(19)
    manchas = {}
    if estampa:
        for j in range(3,len(vertices)-3,6):
            for i in range(rng.randrange(8),n,10):
                cj=j+rng.uniform(-1.45,1.45)
                ci=i+rng.uniform(-2.3,2.3)
                ra,rb=rng.uniform(1.32,2.32),rng.uniform(2.3,3.5)
                for y in range(max(0,int(cj-3)),min(len(vertices)-1,int(cj+4))):
                    for x in range(int(ci-5),int(ci+6)):
                        a,b=(y-cj)/ra,(x-ci)/rb
                        dist=a*a+b*b+.17*abs(a-b)
                        if dist<=1.2:
                            manchas[y*n+x%n]=2 if dist<=.29 else 1
    indices=[manchas.get(i,0) for i in range(len(faces))]
    obj=c.geometria(nome,[p for anel in vertices for p in anel],faces,
                    [tom,"onca","miolo"] if estampa else [tom],indices,pai)
    for face in obj.data.polygons:
        face.use_smooth=len(face.vertices)==4
    return obj


def interpolar_perfil(perfil, n):
    for i in range(n+1):
        t=i/n
        for a,b in zip(perfil,perfil[1:]):
            if t<=b[0]:
                f=(t-a[0])/(b[0]-a[0])
                yield t,a[1]*(1-f)+b[1]*f
                break


def membro(c,nome,centro,perfil,tom,pai=None,pose=None,estampa=False,franzir=False):
    def contornos(eixo):
        resultado=[]
        segmentos=120 if estampa else 36
        for t,r in interpolar_perfil(perfil,64 if estampa else 24):
            p=eixo(t)
            tangente=(eixo(min(1,t+.015))-eixo(max(0,t-.015))).normalized()
            normal=Vector((-tangente.y,tangente.x,0))
            fundo=tangente.cross(normal).normalized()
            resultado.append([p+normal*((r+ondulacao)*math.cos(a))+fundo*((r+ondulacao)*.72*math.sin(a))
                for i in range(segmentos) for a in [i*math.tau/segmentos]
                for ondulacao in [(1.6+2.8*t)*math.sin(10*a)*t if franzir else 0]])
        return resultado
    aneis_base=contornos(centro)
    obj=aneis(c,nome,aneis_base,tom,pai,pontas=not estampa,estampa=estampa)
    if pose:
        obj.shape_key_add(name="Braço estendido")
        chave=obj.shape_key_add(name="Braço dobrado")
        for v,p in zip(chave.data,(p for anel in contornos(pose) for p in anel)):
            v.co=p
        for momento,valor in ((0,0),(18,0),(51,1),(66,1),(90,0)):
            chave.value=valor
            chave.keyframe_insert(data_path="value",frame=c.marco(momento))
    return aneis_base


def manequim(c,pai=None,dobrar=False,punho=True,abotoar=False,marcar=False):
    """Stylized bench mannequin. Millimetres along the sleeve, schematic proportions elsewhere."""
    def volume(nome,xy,material,estampa=False):
        n=144 if estampa else 72
        return aneis(c,nome,[[(rx*math.cos(i*math.tau/n),y,rz*math.sin(i*math.tau/n)+z)
                             for i in range(n)] for y,rx,rz,z in xy],material,pai,
                     pontas=not estampa,estampa=estampa)
    volume("Base do pescoço",[(118,31,31,0),(155,27,29,0),(173,29,29,0)],"manequim")
    volume("Cabeça do manequim",[(156,15,18,4),(168,32,32,4),(188,41,39,3),
          (213,43,42,0),(235,33,37,-3),(247,17,22,-3),(250,2,4,-3)],"manequim")
    # Both sleeve roots are visibly embedded into the shoulder. The thread follows the joint.
    eixo=[(-230,135,72,-3),(-145,129,68,-4),(-79,118,65,-3),(-20,135,78,1),
          (34,140,79,1),(62,137,72,0),(90,132,63,0),(111,103,49,0),(128,56,34,0)]
    amostras=[Vector(a).lerp(Vector(b),i/6) for a,b in zip(eixo,eixo[1:]) for i in range(6)]
    volume("Corpo da blusa montada",[*amostras,eixo[-1]],"direito",True)
    def superficie(x,y):
        for a,b in zip(eixo,eixo[1:]):
            if a[0] <= y <= b[0]:
                _,rx,rz,z=Vector(a).lerp(Vector(b),(y-a[0])/(b[0]-a[0]))
                return z+rz*math.sqrt(max(0,1-(x/rx)**2))+2
    decote=[(x,104+x*x*.006) for x in range(-55,56,5)]
    c.fio("Borda do decote",[(x,y,superficie(x,y)) for x,y in decote],1.6,"onca",pai)
    alturas=[(y,rz+z+1.7) for y,_,rz,z in eixo if y<=90]+[(104,50)]
    c.fio("Abertura da frente",[(0,y,z) for y,z in alturas],1.3,"onca",pai)
    if abotoar or marcar:
        y0,y1=D["botoes"][0],D["botoes"][-1]
        for i,valor in enumerate(D["botoes"]):
            y=77-(valor-y0)*266/(y1-y0)
            z=next(a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]) for a,b in zip(alturas,alturas[1:]) if a[0]<=y<=b[0])
            if marcar:
                c.fio("Centro da casa",[(0,y-5,z+3),(0,y+5,z+3)],1.45,"fio",pai,animar=(28,77))
                continue
            botao=c.esfera("Botão da frente",(3,y,z+1.9),3.75,"claro",pai)
            if abotoar:
                atraso=8+42*i/max(1,len(D["botoes"])-1)
                c.chave(botao,"scale",[(0,(.01,.01,.01)),(atraso,(.01,.01,.01)),(atraso+12,(1,1,.7))])
    tamanho=MED["mangaDesdeOmbroCm"]*10*.64
    abertura=MED["punhoCorpoCm"]*10/math.tau*.68
    direita=Vector((.77,-.63,.06)).normalized()
    for sinal in (-1,1):
        inicio=Vector((sinal*99,57,0))
        direcao=Vector((sinal*direita.x,direita.y,direita.z))
        curva=Vector((sinal*.76,.59,.28)).normalized() if sinal>0 else direcao
        dobra=Vector((sinal*.77,-.63,.06)).normalized()
        d=dobra if sinal>0 else direcao
        def eixo_do_braco(t,flexao=False):
            eixo=curva if flexao else direcao
            if t<=.50:
                return inicio+d*t*tamanho
            # Smooth the bend through the elbow so the fabric and arm follow one path.
            f=min(1,(t-.50)/.19)
            deslocamento=(d+eixo)*(f*f*.095)+d*((f-f*f)*.19)+eixo*max(0,t-.69)
            return inicio+(d*.50+deslocamento)*tamanho
        fim=eixo_do_braco(1)
        fim_flex=eixo_do_braco(1,True)
        perfil_mao=[(0,16),(.22,22),(.5,24),(.82,18),(1,7)]
        anima=dobrar and sinal>0
        membro(c,"Antebraço sob a manga",lambda t: eixo_do_braco(.67+.33*t),
               [(0,22),(.62,18),(1,16)],"manequim",pai,
               (lambda t: eixo_do_braco(.67+.33*t,True)) if anima else None)
        membro(c,"Mão com punho visível",lambda t: fim+direcao*(55*t),perfil_mao,"manequim",pai,
               (lambda t: fim_flex+curva*(55*t)) if anima else None)
        base=MED["voltaMangaNaCavaCm"]*1.48
        perfil=[(0,47),(.18,base),(.43,base*.93),(.72,MED["voltaBocaMangaCm"]*1.13),
                (.87,base if not punho else base*.8),(.97,base if not punho else abertura+4),(1,base if not punho else abertura)]
        contornos=membro(c,"Manga da blusa montada",eixo_do_braco,perfil,"direito",pai,
                       (lambda t: eixo_do_braco(t,True)) if anima else None,True,punho)
        a=contornos[8]
        c.fio("Costura do ombro à axila",a+[a[0]],1.7,"linha",pai)
    return a


def manga(c):
    m=PECAS["M"]; cavas=(D["cavaFrente"],D["cavaCostas"])
    cap=D["capFrente"][:0:-1]+D["capCostas"]
    largura=max(1090,MED["mangaDesdeOmbroCm"]*19)
    c.quadro((0,36,0),largura,.08,.21)
    g=c.grupo("Manequim de referência")
    uniao=manequim(c,g,punho=False)
    c.chave(g,"rotation_euler",[(0,(0,-.36,0)),(16,(0,-.36,0)),(74,(0,.18,0))])
    for texto,x,y,a in [("Ombro",230,146,uniao[0]),("Cava",239,66,uniao[30]),("Axila",216,-48,uniao[44])]:
        c.texto(texto,(x,y,66),19,pai=g,negrito=True)
        c.fio(texto,[(x-7,y+4,66),a],1.35,"linha",g)
        c.esfera(texto,a,3.6,"linha",g)
    c.fechar()

    c.quadro((0,-70,0),575,.10)
    c.plano("manga aberta",m["corte"],0,0)
    c.fio("contorno da cabeça",[ponto(p,z=.5) for p in cap],1.45)
    for marca in m["marcas"]:
        if marca.get("id"):
            p,q=marca["pontos"]
            c.fio(marca["id"],[ponto(q,z=.6),ponto([2*p[0]-q[0],2*p[1]-q[1]],z=.6)],1.25,"rosa")
    c.texto("TOPO",(20,15,3),12,negrito=True)
    c.texto("FRENTE · 1 pique",(-246,-139,2),14,negrito=True)
    c.texto("COSTAS · 2 piques",(100,-147,2),14,negrito=True)
    c.fechar()

    altura = D["altura"]["manga"]
    c.quadro((0,-altura*.41,0),max(835,altura*2.24,MED["voltaBocaMangaCm"]*12),.36)
    eixo = (D["sobFrente"][-1][0]+D["sobCostas"][-1][0])/2
    metade_esquerda = limitar(m["corte"],0,eixo,True)
    metade_direita = limitar(m["corte"],0,eixo,False)
    c.plano("Manga · metade estampada",metade_esquerda)
    g = c.grupo("Metade da manga se dobra")
    g.location.x = eixo
    c.plano("Manga · metade que vira",metade_direita,dx=-eixo,pai=g)
    c.chave(g,"rotation_euler",[(0,(0,0,0)),(10,(0,0,0)),(42,(0,-math.pi,0))])
    c.chave(g,"location",[(0,(eixo,0,0)),(42,(eixo,0,2.8))])
    ps = D["sobFrente"]
    posicoes = (ps[0],ps[-1],Vector(ps[0]).lerp(Vector(ps[-2]),.55))
    for i,p in enumerate(posicoes):
        c.pino(*ponto(p,z=5),12,36+i*8)
    contorno(c,"Costura sob o braço",ps,z=5,raio=1.75,animar=(51,84))
    c.texto("AXILA",ponto(ps[0],-65,16,z=4),15,negrito=True)
    c.texto("PUNHO ABERTO",ponto(ps[-1],-15,-29,z=4),15,negrito=True)
    c.fechar()

    c.quadro((-7,-7,0),370,.34,.57)
    # Open sleeve and open armhole share a horizontal axis. The upper half is omitted in the teaching cutaway.
    n=65
    arcos=[i*math.pi/(n-1) for i in range(n)]
    bracos=[[(x,-r*math.sin(a),r*.74*math.cos(a)) for a in arcos]
            for x,r in [(-128,60),(-92,55),(-41,44),(0,36)]]
    aneis(c,"Corpo do avesso · vista em corte",bracos,"avesso",pontas=False,fechar_anel=False)
    c.fio("Abertura da cava",bracos[-1],1.4,"linha")
    g=c.grupo("Punho passa primeiro pela cava")
    eixo=lambda t: Vector((103*t-103,0,0))
    membro(c,"Manga · punho entra antes da cabeça",eixo,[(0,22),(.14,23),(.60,29),(.86,33),(1,36)],
           "direito",g,estampa=True)
    c.chave(g,"location",[(0,(127,0,0)),(19,(127,0,0)),(80,(0,0,0))])
    c.fio("Caminho do punho",[(30,11,31),(-94,11,31),(-83,17,31),(-94,11,31),(-83,5,31)],.8,"linha",animar=(14,59))
    c.texto("Blusa do avesso",(-99,39,13),11,negrito=True)
    c.texto("Punho entra primeiro",(33,-51,9),9.3,negrito=True)
    c.fechar()

    c.quadro((0,-80,0),735,.19)
    c.plano("manga aberta",m["corte"],155,0,0,False,True)
    c.fio("linha da cabeça",[ponto(p,155,0,z=1) for p in cap],1.5)
    for j,ps in enumerate(cavas):
        x,y=(-304,-16-j*123)
        # Rotate the curve for a flat, comparable view from the axila.
        pts=[(x+ps[-1][1]-p[1],y+p[0]-ps[-1][0],3) for p in reversed(ps)]
        c.fio("linha da cava",pts,1.6,"linha")
        c.texto("Cava da "+("frente" if j==0 else "costas"),(x+8,y+18,4),15,negrito=True)
        pp=PECAS["F" if j==0 else "C"]["marcas"]
        for k,marca in enumerate(v for v in pp if v.get("id")):
            a=marca["pontos"][0]
            c.pino(x+ps[-1][1]-a[1],y+a[0]-ps[-1][0],4,10,28+j*22+k*5)
    for i,marca in enumerate(p for p in m["marcas"] if p.get("id")):
        a=marca["pontos"][0]
        c.pino(*ponto(a,155,0,z=4),12,16+i*14)
    c.fechar()

    c.quadro((42,36,0),largura,.08,.12)
    manequim(c,dobrar=True,punho=False)
    c.texto("Dobre o cotovelo e observe a costura do ombro",(-340,-282,9),22,negrito=True)
    c.fechar(quadro=58)

    c.quadro((0,-6,12),194,.88)
    costura = [D["cavaFrente"][-1],*D["cavaFrente"][-2::-1],*D["cavaCostas"][1:]]
    pontos = [Vector(p) for p in costura]
    somas = [0.0]
    for a,b in zip(pontos,pontos[1:]):
        somas.append(somas[-1]+(b-a).length)
    def anel(t, r, z):
        a = math.tau*t
        return (r*math.sin(a),-r*.73*math.cos(a),z)
    n = 72
    for nome, raios, alturas, cor_tecido in (("Camada do corpo",(52,79),(4,1),"avesso"),
                                          ("Camada da manga",(52,39),(1,-16),"direito")):
        verts = [anel(i/n,r,z) for r,z in zip(raios,alturas) for i in range(n)]
        faces = [(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]
        c.geometria(nome,verts,faces,[cor_tecido])
    ps = [anel(i/n,57,5.1) for i in range(n+1)]
    c.fio("Costura em toda a volta",ps,.79,animar=(15,81))
    agulha(c,ps[::4],15,81,8)
    x,y,_ = anel(0,57,5.1)
    c.esfera("Início e fim na axila",(x,y,5.2),2.3,"cabeca")
    t = somas[len(D["cavaFrente"])-1]/somas[-1]
    c.esfera("Ponto alto do ombro",anel(t,57,6),1.8,"rosa")
    c.texto("Frente",(55,-14,7),6,negrito=True)
    c.texto("Costas",(-80,-14,7),6,negrito=True)
    c.texto("Axila · inicie e arremate aqui",(-52,-61,5),6.2,negrito=True)
    c.fechar()

    c.quadro((0,36,0),largura,.075,.15)
    g=c.grupo("Duas mangas costuradas, com a boca aberta")
    manequim(c,g,punho=False)
    c.chave(g,"rotation_euler",[(0,(0,-.24,0)),(12,(0,-.24,0)),(85,(0,.32,0))])
    c.texto("As duas mangas estão pregadas. O punho ainda está aberto.",(-332,-273,3),18,negrito=True)
    c.fechar()


def retalho(c, w=90, h=47):
    c.tecido("retalho",[(-w/2,-h/2,0),(w/2,-h/2,0),(w/2,h/2,0),(-w/2,h/2,0)],False,False,esp=.8)


def alfinete_seguranca(c,pai,x,y,z):
    ps=[(x-10,y,z),(x-8,y+3,z),(x+8,y+3,z),(x+11,y+1,z),(x+10,y-1,z),(x-8,y-1,z),(x-10,y,z)]
    c.fio("alfinete de segurança fechado",ps,.48,"metal",pai)
    c.placa("fecho do alfinete",(x+7,y-2,z+.05),4,5,"metal",pai)


def elastico(c):
    c.quadro((0,-3,0),145,.35)
    retalho(c,95,52)
    for y,t in ((-21,"Borda crua"),(-16,"0,5 cm"),(1,"2,2 cm desde a borda crua")):
        c.fio("marcação",[(-46,y,.2),(21,y,.2)],.25,"rosa")
        c.texto(t,(24,y-1,1),4.1,negrito=True)
    c.texto("AVESSO",(-41,12,1),5,negrito=True)
    c.fechar()

    c.quadro((0,-1,1),135,.55)
    c.tecido("manga",[(-44,0,0),(44,0,0),(44,24,0),(-44,24,0)],False,False,esp=.8)
    g=c.grupo("segunda dobra: 17 mm")
    g.location.z=1.4
    h=c.grupo("primeira dobra: 5 mm")
    h.parent=g
    h.location=(0,-17,.5)
    c.tecido("margem larga",[(-44,-17,0),(44,-17,0),(44,0,0),(-44,0,0)],False,False,g,.54)
    c.tecido("margem curta",[(-44,-5,0),(44,-5,0),(44,0,0),(-44,0,0)],False,False,h,.54)
    c.chave(h,"rotation_euler",[(0,(0,0,0)),(4,(0,0,0)),(31,(-math.pi,0,0))])
    c.chave(g,"rotation_euler",[(0,(0,0,0)),(31,(0,0,0)),(62,(-math.pi,0,0))])
    c.fio("linha do túnel",[(-43,16.2,3),(-12.5,16.2,3)],.36,"linha",animar=(62,73))
    c.fio("linha do túnel",[(12.5,16.2,3),(43,16.2,3)],.36,"linha",animar=(73,87))
    c.texto("Abertura de 2 a 3 cm",(-21,20,4),4.45,negrito=True)
    c.fechar()

    c.quadro((0,0,1),158,.69)
    retalho(c,119,49)
    g=c.grupo("elástico e alfinete")
    tira=c.placa("elástico",(0,-3,1),1,8,"elastico")
    tira.location.x=-54
    c.chave(tira,"scale",[(0,(39,1,1)),(15,(39,1,1)),(80,(92,1,1))])
    alfinete_seguranca(c,g,10,1,2)
    c.placa("túnel",(9,-12,4),48,24,"avesso")
    c.fio("borda costurada",[(10,11,4.2),(56,11,4.2)],.43)
    c.chave(g,"location",[(0,(-19,0,0)),(15,(-19,0,0)),(80,(34,0,0))])
    c.pino(-54,1,2,8,4)
    c.texto("Segure esta ponta",(-57,-32,2),5,negrito=True)
    c.texto("Passe pelo túnel",(10,-32,2),5,negrito=True)
    c.fechar(quadro=34)

    c.quadro((0,0,0),150,.41)
    c.placa("primeira ponta",(-57,-6,2),64,9,"elastico")
    c.placa("segunda ponta",(-3,-6,3),63,9,"painel")
    for x in (-3,7):
        c.fio("limite da sobreposição",[(x,-10,3),(x,7,3)],.35,"rosa")
    c.fio("pontos de união",[(-1,-4,3.1),(5,1,3.1),(-1,1,3.1),(5,-4,3.1)],.34,"fio",animar=(16,69))
    c.texto("1 cm sobreposto",(-24,11,3),5.7,negrito=True)
    c.texto("Teste a passagem pela mão antes de fechar",(-57,-26,3),4.8)
    c.fechar()

    c.quadro((0,-2,0),148,.64)
    retalho(c,116,51)
    c.placa("elástico dentro do punho",(-52,-9,1),104,9,"elastico")
    g=c.grupo("Borda do túnel se abaixa")
    c.placa("túnel",(-56,-12,2),112,20,"avesso",g)
    c.chave(g,"location",[(0,(0,0,18)),(16,(0,0,18)),(50,(0,0,0))])
    for a,b in ((-54,-12.5),(12.5,54)):
        c.fio("Costura existente",[(a,6,2.3),(b,6,2.3)],.38)
    c.fio("Feche só o vão",[(-12.5,6,2.4),(12.5,6,2.4)],.43,"fio",animar=(53,79))
    c.texto("Feche o vão · deixe o elástico solto",(-62,-31,3),5.4,negrito=True)
    c.fechar()

    c.quadro((215,-17,0),max(697,MED["mangaDesdeOmbroCm"]*14),.12,.15)
    manequim(c,dobrar=True)
    c.texto("Observe o franzido ao redor do braço",(-46,-266,6),17,negrito=True)
    c.fechar(quadro=58)


def barra(c):
    fundo = D["altura"]["barra"]
    ps = limitar(PECAS["F"]["corte"],1,fundo-105,False)
    pr = limitar(PECAS["RF"]["corte"],1,fundo-105,False)
    c.quadro((0,-11,0),695,.18)
    for espelho in (False,True):
        dx = 20 if not espelho else -20
        c.plano("Frente do avesso",ps,dx,fundo,0,espelho,False)
        c.plano("Revel virado",pr,dx,fundo,2.1,espelho,True)
        p = ponto(D["fimRevel"],dx,fundo,espelho,5)
        c.pino(*p,14,18)
        c.texto("Fim do revel",(p[0]-51,p[1]-42,4),15,negrito=True)
        trecho = [ponto(a,dx,fundo,espelho,3) for a in [D["fimRevel"],D["lateral"][-1]]]
        c.fio("Trecho da frente a dobrar",trecho,1.6,"linha",animar=(35,74))
    c.texto("Daqui a barra segue pelas costas",(-163,-97,4),16,negrito=True)
    c.fechar()

    c.quadro((0,-1,0),126,.68)
    c.tecido("Barra · lado do avesso",[(-49,0,0),(49,0,0),(49,23,0),(-49,23,0)],False,False,esp=.55)
    g=c.grupo("Segunda dobra de 5 mm")
    h=c.grupo("Primeira dobra de 5 mm")
    h.parent=g
    h.location=(0,-5,.38)
    c.tecido("segunda faixa",[(-49,-5,0),(49,-5,0),(49,0,0),(-49,0,0)],False,False,g,.45)
    c.tecido("primeira faixa",[(-49,-5,0),(49,-5,0),(49,0,0),(-49,0,0)],False,False,h,.45)
    c.chave(h,"rotation_euler",[(0,(0,0,0)),(6,(0,0,0)),(34,(-math.pi,0,0))])
    c.chave(g,"rotation_euler",[(0,(0,0,0)),(34,(0,0,0)),(59,(-math.pi,0,0))])
    c.chave(g,"location",[(0,(0,0,.6)),(59,(0,0,1.3))])
    c.fio("Costura perto da dobra interna",[(-48,4,2),(48,4,2)],.34,"linha",animar=(59,84))
    c.texto("0,5 cm + 0,5 cm",(-33,-25,2),5.4,negrito=True)
    c.fechar()


def botoes(c):
    largura=max(1090,MED["mangaDesdeOmbroCm"]*20)
    c.quadro((65,36,0),largura,.08,.13)
    manequim(c,marcar=True)
    c.texto("Mangas montadas e punhos fechados",(-325,-278,1),16,negrito=True)
    c.fio("Marca no centro das frentes",[(9,14,85),(161,14,85),(190,43,85)],1.25,"linha")
    c.texto(cm(MED["transpasseFrenteCm"])+" cm de sobreposição",(198,48,86),17,negrito=True)
    c.fechar()

    c.quadro((0,-2,0),103,.52)
    # The size is an example independent of the number and placement of the marks.
    tecido = [(-40,-26,0),(40,-26,0),(40,26,0),(-40,26,0)]
    c.tecido("Frente reforçada com revel",tecido,True,False,esp=2)
    borda=[(-3,-8,1),(-3,8,1),(3,8,1),(3,-8,1),(-3,-8,1)]
    c.fio("Bordas reforçadas",borda,.58,"fio",animar=(6,43))
    c.pino(-7,8,1.4,12,39,True)
    c.fio("Fenda dentro do contorno",[(0,-6,.6),(0,6,.6)],.52,"escuro",animar=(55,78))
    c.texto("Reforce antes de abrir",(-38,-21,2),4.9,negrito=True)
    c.fechar()

    c.quadro((0,-7,0),122,.82)
    c.tecido("Frente de baixo",[(-46,-22,0),(45,-22,0),(45,22,0),(-46,22,0)],True,False)
    g=c.grupo("Frente de cima é afastada")
    c.placa("frente de cima esquerda",(-45,-22,3),43.8,44,"direito",g)
    c.placa("frente de cima direita",(1.2,-22,3),35,44,"direito",g)
    for y in (-22,7):
        c.placa("final da casa",(-1.2,y,3),2.4,15,"direito",g)
    c.esfera("marque a posição atravessando a casa",(0,0,.5),1.05,"rosa")
    c.chave(g,"location",[(0,(0,0,0)),(26,(0,0,0)),(59,(-71,0,13))])
    bot=c.grupo("Botão de dois furos")
    for i in range(24):
        a,b=i*math.tau/24,(i+1)*math.tau/24
        c.geometria("corpo do botão",[(math.cos(a)*r,math.sin(a)*r,1) for r in (6,3.8)]
                    +[(math.cos(b)*r,math.sin(b)*r,1) for r in (3.8,6)],[(0,1,2,3)],["papel"],pai=bot)
    c.placa("ponte entre os furos",(-.9,-3.9,1),1.8,7.8,"papel",bot)
    c.chave(bot,"location",[(0,(0,0,35)),(63,(0,0,15)),(77,(0,0,2))])
    c.fio("pontos prendem o botão",[(-2.4,0,1),(-2.4,0,4),(2.4,0,4),(2.4,0,1)],.43,"fio",animar=(78,90))
    c.texto("Marque pela casa · pregue na frente de baixo",(-54,-31,3),4.75,negrito=True)
    c.fechar()

    c.quadro((0,36,0),largura,.075,.09)
    g=c.grupo("Vista da blusa montada")
    manequim(c,g,abotoar=True)
    c.chave(g,"rotation_euler",[(0,(0,-.28,0)),(26,(0,-.28,0)),(88,(0,.22,0))])
    c.texto("Mangas costuradas · punhos franzidos · frente abotoada",(-278,-280,3),19,negrito=True)
    c.fechar()


def ponto_atras(c):
    ps=[-12,-4,4,12]
    def amostra(am,x0=0):
        c.tecido("retalho",[(x0+x,y,0) for x,y in [(-35,-16),(35,-16),(35,16),(-35,16)]],False,False,esp=.8)
        for i,x in enumerate(ps):
            c.esfera("furo de referência",(x+x0,0,.2),.54,"escuro")
            c.texto(str(i+1),(x+x0-1,-7,1),3.1,negrito=True)
        if am:
            c.texto("AMPLIAÇÃO",(-32,12,1),2.65,negrito=True)

    def demonstrar(x_sai, x_volta, x_adiante, anterior):
        c.quadro((0,-3,2),164,.31)
        for lado,x0 in (("DIREITO",-40),("AVESSO",40)):
            amostra(False,x0)
            c.texto(lado,(x0-29,19,1),5,negrito=True)
        if anterior:
            c.fio("primeiro ponto",[(-52,0,.8),(-44,0,.8)],.36,"fio")
            c.fio("primeiro retorno",[(28,-1.2,.8),(44,-1.2,.8)],.31,"fio")
        c.fio("ponto visível",[(-40+x_sai,0,1),(-40+x_volta,0,1)],.36,"fio",animar=(10,38))
        c.fio("retorno pelo avesso",[(40+x_volta,0,1),(40+x_adiante,0,1)],.36,"fio",animar=(38,77))
        ag=c.grupo("agulha que volta e avança")
        c.fio("agulha",[(0,0,0),(0,3,7)],.32,"metal",ag)
        c.chave(ag,"location",[(0,(-40+x_volta,0,6)),(35,(-40+x_volta,0,.6)),
                               (39,(40+x_volta,0,.5)),(72,(40+x_adiante,0,.5)),
                               (76,(-40+x_adiante,0,-2)),(86,(-40+x_adiante,0,4))])
        c.fechar()

    c.quadro((0,-1,2),86,.24)
    amostra(True)
    c.fio("fio que sai no 2",[(-4,0,-1),(-4,0,4),(-2,4,6),(6,8,6)],.32,"fio",animar=(15,72))
    ag=c.grupo("agulha saindo pelo furo 2")
    c.fio("agulha",[(0,0,0),(0,3,7)],.22,"metal",ag)
    c.chave(ag,"location",[(0,(-4,0,-8)),(13,(-4,0,-8)),(54,(-4,0,4)),(75,(4,7,8))])
    c.texto("A agulha sai pelo furo 2",(-28,-14,1),3.4)
    c.fechar()

    demonstrar(-4,-12,4,False)
    demonstrar(4,-4,12,True)

    c.quadro((1,-4,2),94,.31)
    for dy,frase_base in ((8,"Direito · pontos encostados"),(-15,"Avesso · o fio passa mais longe")):
        c.tecido("amostra do ponto",[(x,y+dy,0) for x,y in [(-38,-7),(38,-7),(38,7),(-38,7)]],False,False,esp=.8)
        c.texto(frase_base,(-35,dy+8,2),3.2,negrito=True)
    c.fio("frente",[(-20,8,1),(-10,8,1),(0,8,1),(10,8,1),(20,8,1)],.30,"fio",animar=(9,62))
    for i,x in enumerate((-20,-10,0)):
        c.fio("avesso",[(x,-16+i*.8,1),(x+20,-16+i*.8,1)],.30,"fio")
    c.fechar()


FUNCOES = {"corte":corte,"corpo":corpo,"revel":revel,"manga":manga,"elastico":elastico,
           "barra":barra,"botoes":botoes,"ponto-atras":ponto_atras}
for aula in DADOS["aulas"]:
    chave=aula["id"]
    if ARGS.aula and chave!=ARGS.aula:
        continue
    cena=Cena(aula)
    FUNCOES[chave](cena)
    cena.render(ARGS.saida/chave)
