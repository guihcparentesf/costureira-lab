"""Parametric, standing geometric try-on from Costureira Lab's seam contours."""
import argparse
import bisect
import json
import math
from pathlib import Path
import sys

import bpy
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt


cli = argparse.ArgumentParser()
cli.add_argument("--dados", type=Path, required=True)
cli.add_argument("--saida", type=Path, required=True)
args = cli.parse_args(sys.argv[sys.argv.index("--")+1:])
data = json.loads(args.dados.read_text(encoding="utf-8"))
out = args.saida.resolve()
out.mkdir(parents=True, exist_ok=True)
m = data["medidas"]
e = data["entradas"]
H = data["alturaCm"]/100
z_ombro = H*.841
queda_busto = .238
queda_cintura = e["ombroAteCinturaCm"]/100
queda_quadril = queda_cintura+.20
pose = math.radians(17)
N = 96
P = {p["id"]:p for p in data["pecas"]}
D = data["desenho"]


def clamp(v, a, b):
    return min(b,max(a,v))


def smooth(t):
    t=clamp(t,0,1)
    return t*t*(3-2*t)


def mm(ps):
    return [Vector((x/1000,y/1000)) for x,y in ps]


def interp(chaves, x):
    i=clamp(bisect.bisect_right(chaves,(x,math.inf))-1,0,len(chaves)-2)
    a,b=chaves[i:i+2]
    t=clamp((x-a[0])/(b[0]-a[0]),0,1)
    return a[1]+(b[1]-a[1])*t


def volta(pontos):
    return sum((a-b).length for a,b in zip(pontos,pontos[1:]+pontos[:1]))


def raios(circ, razao):
    # Ramanujan's ellipse perimeter is used for continuous analytic rings.
    h=((razao-1)/(razao+1))**2
    b=circ/(math.pi*(razao+1)*(1+3*h/(10+math.sqrt(4-3*h))))
    return faz_exato(razao*b,b,circ)


def faz_exato(a,b,circ):
    comprimento=volta([Vector((a*math.cos(k*math.tau/N),b*math.sin(k*math.tau/N))) for k in range(N)])
    return a*circ/comprimento,b*circ/comprimento


def chave(v,circ,razao):
    a,b=raios(circ/100,razao)
    return (v,a,b)


perfil = [
    chave(-.059,data["pescocoCm"],1.10),chave(-.014,data["pescocoCm"],1.10),
    (.025,.139,.071),(.053,.174,.081),chave(.137,e["bustoCm"]-7,1.41),
    chave(queda_busto,e["bustoCm"],1.30),chave(.305,e["cinturaCm"]+3,1.35),
    chave(queda_cintura,e["cinturaCm"],1.33),
    chave(queda_cintura+.08,(e["cinturaCm"]+e["quadrilCm"])/2,1.44),
    chave(queda_quadril,e["quadrilCm"],1.42),
    chave(queda_quadril+.137,e["quadrilCm"]-7,1.5),
]
raiox=[(v,a) for v,a,b in perfil]
raioy=[(v,b) for v,a,b in perfil]


def dim_torso(v):
    return interp(raiox,v),interp(raioy,v)


def criar(nome, vs, fs, material=None):
    mesh=bpy.data.meshes.new(nome)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    obj=bpy.data.objects.new(nome,mesh)
    bpy.context.collection.objects.link(obj)
    if material:
        mesh.materials.append(material)
    for face in mesh.polygons:
        face.use_smooth=True
    return obj


def material(nome, rgb):
    mat=bpy.data.materials.new(nome)
    mat.diffuse_color=(*rgb,1)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=(*rgb,1)
    shader.inputs["Roughness"].default_value=.79
    return mat


def estampa(mat):
    tree=mat.node_tree
    shader=tree.nodes.get("Principled BSDF")
    textura=tree.nodes.new("ShaderNodeTexVoronoi")
    textura.inputs["Scale"].default_value=36
    textura.inputs["Randomness"].default_value=1
    rampa=tree.nodes.new("ShaderNodeValToRGB")
    stops=rampa.color_ramp.elements
    stops.remove(stops[1])
    for i,(pos,col) in enumerate([
        (0,(.39,.20,.088,1)),(.18,(.39,.20,.088,1)),(.20,(.067,.033,.024,1)),
        (.27,(.077,.041,.028,1)),(.32,(.57,.355,.175,1)),(1,(.54,.32,.15,1)),
    ]):
        s=stops[0] if i==0 else stops.new(pos)
        s.position=pos
        s.color=col
    tree.links.new(textura.outputs["Distance"],rampa.inputs["Fac"])
    tree.links.new(rampa.outputs["Color"],shader.inputs["Base Color"])


def anel_3d(centro, a,b, v1=Vector((1,0,0)), v2=Vector((0,1,0))):
    return [centro+v1*(a*math.cos(i*math.tau/N))+v2*(b*math.sin(i*math.tau/N)) for i in range(N)]


def corpo_sem_peso(nome, aneis, mat):
    vs=[p for anel in aneis for p in anel]
    fs=[(j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i)
        for j in range(len(aneis)-1) for i in range(N)]
    fs.extend((tuple(range(N-1,-1,-1)),tuple(range(len(vs)-N,len(vs)))))
    return criar(nome,vs,fs,mat)


def torso_anel(v):
    a,b=dim_torso(v)
    return anel_3d(Vector((0,0,z_ombro-v)),a,b)


def eixos(sinal):
    origem=Vector((sinal*.156,.005,z_ombro-.034))
    eixo=Vector((sinal*math.sin(pose),0,-math.cos(pose)))
    externo=Vector((sinal*math.cos(pose),0,math.sin(pose)))
    return origem,eixo,externo


raio_biceps=e["bracoCm"]/100/N/(2*math.sin(math.pi/N))
raio_punho=e["punhoCm"]/100/N/(2*math.sin(math.pi/N))
camisa_len=m["comprimentoCm"]/100
ponta_len=m["mangaDesdeOmbroCm"]/100
brazo=[(-.019,.028),(.023,.046),(.137,raio_biceps),(.23,.035),(.31,.033),(.405,.034),
       (ponta_len,raio_punho),(ponta_len+.06,.031),(ponta_len+.106,.017),(ponta_len+.115,.0015)]


def braco_anel(sinal,v,r):
    origem,eixo,externo=eixos(sinal)
    return anel_3d(origem+eixo*v,r,r,externo,Vector((0,1,0)))


def avatar(mat):
    cortes=sorted({p[0] for p in perfil}|{perfil[0][0]+i*(perfil[-1][0]-perfil[0][0])/90 for i in range(91)})
    objs=[corpo_sem_peso("Avatar | torso 90 · 81 · 100", [torso_anel(v) for v in cortes],mat)]
    for s,nome in ((-1,"esquerdo"),(1,"direito")):
        ss=sorted({v for v,_ in brazo}|{brazo[0][0]+i*(brazo[-1][0]-brazo[0][0])/60 for i in range(61)})
        objs.append(corpo_sem_peso("Avatar | braço "+nome,[braco_anel(s,v,interp(brazo,v)) for v in ss],mat))
    a,b=raios(data["cabecaCm"]/100,.82)
    topo=H
    razao_z=.103
    aneis=[]
    for i in range(42):
        t=math.pi*(i+.002)/41.004
        aneis.append(anel_3d(Vector((0,-.006,topo-razao_z+razao_z*math.cos(t))),a*math.sin(t),b*math.sin(t)))
    objs.append(corpo_sem_peso("Avatar | cabeça, face neutra",aneis,mat))
    return objs


AXILA=D["axila"][1]/1000
L=D["axila"][0]/1000
S=mm([D["axila"],*D["lateral"]])
ombro_x=D["ombro"][0]/1000
ponta_x=D["ponta"][0]/1000
ponta_v=D["ponta"][1]/1000
ombro_m=(ponta_v/(ponta_x-ombro_x))
laterais=[(v,x) for x,v in S]


def corpo(u,v,frente,sinal,camada=0):
    limite=interp(laterais,max(AXILA,v))
    alto=interp([(0,ponta_x),(.037,ponta_x),(.18,limite),(.219,limite)],v)
    a,b=dim_torso(v)
    raio_a,raio_b=raios(4*limite,a/b)
    mistura=smooth((v-.022)/(AXILA-.022))
    ax=alto*(1-mistura)+limite*mistura
    t=(u/ax)*math.pi/2
    x=u*(1-mistura)+raio_a*math.sin(t)*mistura
    ombro_v=clamp((u-ombro_x)*ombro_m,0,ponta_v)
    abre=smooth((v-ombro_v)/.109)
    y=raio_b*math.cos(t)*abre
    if frente:
        return Vector((sinal*x,-y-camada*.0009*max(0,1-abs(u)/.036)*abre,z_ombro-v))
    return Vector((sinal*x,y,z_ombro-v))


contorno_manga=mm(P["M"]["linha"])
cap=[p for p in contorno_manga if p.y<=contorno_manga[0].y+1e-9]
ci=min(range(len(cap)),key=lambda i:cap[i].y)
borda_frente=cap[:ci+1]
borda_costas=cap[ci:]


def fracao(ps):
    valores=[0.]
    for a,b in zip(ps,ps[1:]):
        valores.append(valores[-1]+(b-a).length)
    return [p/valores[-1] for p in valores]


def ponto_arco(ps, t):
    dist=fracao(ps)
    i=clamp(bisect.bisect_right(dist,t)-1,0,len(ps)-2)
    return ps[i].lerp(ps[i+1],clamp((t-dist[i])/(dist[i+1]-dist[i]),0,1))


cf=mm(D["cavaFrente"])
cc=mm(D["cavaCostas"])
pares_cap=list(zip(borda_frente,[ponto_arco(cf,1-t) for t in fracao(borda_frente)],[True]*len(borda_frente)))
pares_cap+=list(zip(borda_costas[1:],[ponto_arco(cc,t) for t in fracao(borda_costas)[1:]],[False]*(len(borda_costas)-1)))


def tubo_base(u,v,sinal):
    w1=cap[-1].x-cap[0].x
    w2=contorno_manga[-3].x-contorno_manga[-2].x
    t=clamp((v-cap[-1].y)/(ponta_len-cap[-1].y),0,1)
    esq=cap[0].x*(1-t)+contorno_manga[-2].x*t
    largura=(1-t)*w1+t*w2
    theta=(u-esq)/largura*math.tau
    base=largura/math.tau
    extremo=smooth((v-(ponta_len-.112))/.112)
    r=base*(1-extremo)+(raio_punho+.006)*extremo
    r+=.0042*math.sin(theta*10+v*28)*math.sin(extremo*math.pi)
    origem,eixo,borda=eixos(sinal)
    p=origem+eixo*(v+.016)
    return p+borda*(-math.cos(theta)*r)+Vector((0,-math.sin(theta)*r,0))


def manga(u,v,sinal):
    xs=[p.x for p,_,_ in pares_cap]
    i=clamp(bisect.bisect_right(xs,u)-1,0,len(xs)-2)
    a,b=pares_cap[i:i+2]
    q=clamp((u-a[0].x)/(b[0].x-a[0].x),0,1)
    alvoA=corpo(*a[1],a[2],sinal)
    alvoB=corpo(*b[1],b[2],sinal)
    deltaA=alvoA-tubo_base(*a[0],sinal)
    deltaB=alvoB-tubo_base(*b[0],sinal)
    cap_y=(1-q)*a[0].y+q*b[0].y
    mistura=math.exp(-((v-cap_y)/.082)**2)
    return tubo_base(u,v,sinal)+deltaA.lerp(deltaB,q)*mistura


def dentro(pos,pol):
    x,y=pos
    teste=False
    for a,b in zip(pol,pol[1:]+pol[:1]):
        if (a.y>y)!=(b.y>y) and x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x:
            teste=not teste
    return teste


def malha_plana(pol, passo=.0105):
    pontos=[]
    for a,b in zip(pol,pol[1:]+pol[:1]):
        n=max(1,math.ceil((b-a).length/passo))
        pontos.extend(a.lerp(b,i/n) for i in range(n))
    n=len(pontos)
    xmin,xmax,ymin,ymax=min(p.x for p in pol),max(p.x for p in pol),min(p.y for p in pol),max(p.y for p in pol)
    for i in range(math.ceil((xmax-xmin)/passo)):
        for j in range(math.ceil((ymax-ymin)/passo)):
            q=Vector((xmin+(i+.47)*passo,ymin+(j+.44)*passo))
            if dentro(q,pol):
                pontos.append(q)
    # Keep the true boundary; the inserted points refine the interior only.
    faces=[list(range(n))]
    area=sum(a.x*b.y-a.y*b.x for a,b in zip(pol,pol[1:]+pol[:1]))
    if area<0:
        faces[0].reverse()
    vv,_,ff,*_=delaunay_2d_cdt(pontos,[],faces,1,1e-7,False)
    return vv,ff


def placa_molde(nome, ps, mapear, tecido):
    vv,ff=malha_plana(mm(ps))
    obj=criar(nome,[mapear(x,y) for x,y in vv],ff,tecido)
    uvs=obj.data.uv_layers.new(name="Molde em metros")
    for loop in obj.data.loops:
        uvs.data[loop.index].uv=vv[loop.vertex_index]
    mod=obj.modifiers.new("Espessura de apresentação","SOLIDIFY")
    mod.thickness=.001
    return obj


def vestir(mat):
    for s,n in ((-1,"esquerda"),(1,"direita")):
        placa_molde("Frente "+n,P["F"]["linha"],lambda x,y: corpo(x,y,True,s,1 if s==1 else 0),mat)
        placa_molde("Meio costas "+n,P["C"]["linha"],lambda x,y: corpo(x,y,False,s),mat)
        placa_molde("Manga "+n,P["M"]["linha"],lambda x,y: manga(x,y,s),mat)
    botao=material("Botões",(.11,.048,.032))
    for i,v in enumerate(D["botoes"]):
        p=corpo(0,v/1000,True,1,1)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24,ring_count=10,radius=.0046,location=p+Vector((0,-.002,0)))
        ob=bpy.context.object
        ob.name="Botão "+str(i+1)
        ob.scale.y=.55
        ob.data.materials.append(botao)


def obj_mm(objs):
    with (out/"avatar-mm.obj").open("w",encoding="ascii") as f:
        f.write("# Costureira Lab geometric dress form. Coordinates in millimeters, Y up.\n")
        base=1
        for i,obj in enumerate(objs):
            f.write("o Avatar_%s\n"%i)
            for p in obj.data.vertices:
                x,y,z=p.co
                f.write(f"v {1000*x:.5f} {1000*z:.5f} {-1000*y:.5f}\n")
            for face in obj.data.polygons:
                f.write("f "+" ".join(str(base+j) for j in face.vertices)+"\n")
            base+=len(obj.data.vertices)


def montar_fotos():
    s=bpy.context.scene
    s.render.engine="BLENDER_EEVEE"
    s.render.resolution_x=720
    s.render.resolution_y=1020
    s.render.resolution_percentage=100
    s.render.image_settings.file_format="PNG"
    s.render.film_transparent=False
    fundo=material("Fundo de bancada",(.86,.87,.80))
    plane=criar("Base", [(-200,-200,.50),(200,-200,.50),(200,200,.50),(-200,200,.50)], [(0,1,2,3)],fundo)
    s.world=bpy.data.worlds.new("Fundo salvo")
    s.world.use_nodes=True
    s.world.node_tree.nodes["Background"].inputs[0].default_value=(.63,.66,.62,1)
    s.world.node_tree.nodes["Background"].inputs[1].default_value=.5
    for xyz,energia,tamanho in [((-2,-3,4),650,4.2),((2,-1,3),290,3.4),((.4,3,3),530,3.5)]:
        l=bpy.data.lights.new("Luz difusa","AREA")
        l.energy=energia
        l.shape="DISK"
        l.size=tamanho
        ob=bpy.data.objects.new("Luz difusa",l)
        bpy.context.collection.objects.link(ob)
        ob.location=xyz
        ob.rotation_euler=(Vector((0,0,1.07))-ob.location).to_track_quat("-Z","Y").to_euler()
    c=bpy.data.cameras.new("Vista ortográfica")
    c.type="ORTHO"
    c.ortho_scale=1.23
    ob=bpy.data.objects.new("Câmera",c)
    bpy.context.collection.objects.link(ob)
    s.camera=ob
    alvo=Vector((0,0,1.10))
    for nome,angulo in [("frente",0),("lado",70),("costas",180)]:
        rad=math.radians(angulo)
        ob.location=(2.7*math.sin(rad),-2.7*math.cos(rad),1.21)
        ob.rotation_euler=(alvo-ob.location).to_track_quat("-Z","Y").to_euler()
        s.render.filepath=str(out/(nome+".png"))
        bpy.ops.render.render(write_still=True)
    ob.location=(.65,-2.7,1.21)
    ob.rotation_euler=(alvo-ob.location).to_track_quat("-Z","Y").to_euler()
    s.unit_settings.system="METRIC"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=="VIEW_3D":
                sp=area.spaces.active
                sp.region_3d.view_perspective="CAMERA"
                sp.shading.color_type="MATERIAL"
    bpy.ops.wm.save_as_mainfile(filepath=str(out/"provador.blend"))


bpy.ops.wm.read_factory_settings(use_empty=True)
cinza=material("Avatar em azul neutro",(.305,.391,.38))
tecido=material("Viscose de referência | onça",(.57,.35,.17))
estampa(tecido)
objs=avatar(cinza)
vestir(tecido)
obj_mm(objs)
montar_fotos()
checagem={
    "alturaCm":data["alturaCm"], "modo":"montagem geométrica em pose neutra",
    "avatar": {
        "bustoCm":volta(torso_anel(queda_busto))*100,
        "cinturaCm":volta(torso_anel(queda_cintura))*100,
        "quadrilCm":volta(torso_anel(queda_quadril))*100,
        "bracoCm":volta(braco_anel(1,.137,raio_biceps))*100,
        "punhoCm":volta(braco_anel(1,ponta_len,raio_punho))*100,
        "pescocoCm":volta(torso_anel(-.059))*100,
    },
    "estimativas":{
        "alturaDoPontoAltoDoOmbroCm":z_ombro*100,"ombroAoBustoCm":queda_busto*100,
        "cinturaAoQuadrilCm":20,"inclinacaoNeutraDoBracoGraus":17,
        "perfis":"elipses aproximadas com circunferências medidas",
    },
}
for k,valor in checagem["avatar"].items():
    esperado=data["pescocoCm"] if k=="pescocoCm" else e[k]
    assert abs(valor-esperado)<.001, (k,valor,esperado)
(out/"avatar.json").write_text(json.dumps(checagem,ensure_ascii=False,indent=2),encoding="utf-8")
