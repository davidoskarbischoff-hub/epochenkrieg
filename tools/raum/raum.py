# Spielzimmer in Blender (bpy): aufbauen, Probe-Bild, Licht backen, GLB schreiben.
#   python raum.py POLY TEXTUREN BILDER ZIEL [bild|backen]      Masse in Metern, Tischmitte = Ursprung, y nach hinten, z nach oben.
# Licht wird je Eckpunkt (Kleinteile) bzw. als Lichtbild (Wände, Boden, Tisch, Schränke) gebacken, getrennt nach Raumlicht und Kaminfeuer (Feuer flackert im Spiel).
import bpy,sys,os,math,random
import numpy as np
from mathutils import Vector,Matrix,Euler
P,T,B,Z,MODE=[os.path.abspath(a) if i<4 else a for i,a in enumerate(sys.argv[1:6])];os.makedirs(Z,exist_ok=True);random.seed(11)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;D=bpy.data;rad=math.radians
RX,RY0,RY1,RH=3.7,-3.1,3.0,2.95          # halbe Breite, vorn, hinten, Höhe
F0=-.78                                   # Boden (Tischplatte = 0)
def img(p,non=False):
    i=D.images.load(p,check_existing=True)
    if non:i.colorspace_settings.name='Non-Color'
    return i
def mat(n,dif,scale=1,tint=(1,1,1),rough=.6,nor=None,rgh=None,metal=0,emis=None,nstr=1,uvmap='UV0'):
    m=D.materials.new(n);m.use_nodes=True;t=m.node_tree;N=t.nodes;L=t.links;b=N['Principled BSDF'];b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    if dif:
        i=N.new('ShaderNodeTexImage');i.image=img(dif)
        if tint!=(1,1,1):
            x=N.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[7].default_value=(*tint,1);L.new(i.outputs[0],x.inputs[6]);L.new(x.outputs[2],b.inputs['Base Color'])
        else:L.new(i.outputs[0],b.inputs['Base Color'])
    else:b.inputs['Base Color'].default_value=(*tint,1)
    if nor:
        i=N.new('ShaderNodeTexImage');i.image=img(nor,True);q=N.new('ShaderNodeNormalMap');q.inputs[0].default_value=nstr;L.new(i.outputs[0],q.inputs[1]);L.new(q.outputs[0],b.inputs['Normal'])
    if emis:b.inputs['Emission Color'].default_value=(*emis[0],1);b.inputs['Emission Strength'].default_value=emis[1]
    m['s']=scale;return m
def tx(n,**k):
    q=lambda s:f'{T}/{n}_{s}.jpg' if os.path.exists(f'{T}/{n}_{s}.jpg') else None
    return mat(k.pop('name',n),q('d'),nor=q('n'),**k)
HOLZ=tx('dark_wood',scale=1.1,tint=(.5,.52,.48),rough=.42);TISCH=tx('dark_wood',name='tischplatte',scale=.95,tint=(.6,.66,.62),rough=.3);PANEL=tx('dark_paneled_wood',scale=2.3,tint=(1,.9,.85),rough=.5);BODEN=tx('herringbone_parquet',scale=1.7,tint=(.62,.44,.32),rough=.38)
STEIN=tx('stone_wall_04',scale=1.5,tint=(.95,.86,.76),rough=.9);ZIEGEL=tx('castle_brick_07',scale=1.4,tint=(.35,.3,.28),rough=.95);PUTZ=tx('white_plaster_02',scale=2.5,tint=(1,.92,.8),rough=.9);SCHIEFER=tx('slate_floor_02',scale=1.2,tint=(.6,.6,.62),rough=.6)
BALKEN=tx('weathered_brown_planks',scale=1.6,tint=(.55,.42,.33),rough=.75);SAMT=tx('velour_velvet',scale=.7,tint=(.42,.2,.18),rough=.85);TAPETE=mat('tapete',B+'/tapete.jpg',scale=.95,rough=.8);RUG=mat('teppich',B+'/teppich.jpg',rough=.95)
GOLD=mat('messing',None,tint=(.83,.58,.24),rough=.32,metal=1);NACHT=mat('nacht',B+'/nacht.jpg',rough=1);SCHWARZ=mat('eisen',None,tint=(.03,.03,.035),rough=.5,metal=.7);GLUT=mat('glut',None,tint=(.05,.02,.01),emis=((1,.25,.04),6))
DECKEL=mat('deckel',B+'/deckel.jpg',rough=.45);KART=mat('karton',None,tint=(.02,.035,.08),rough=.6)
OBJ=[]
def reg(o,kind,grp='raum'):o['k']=kind;o['g']=grp;OBJ.append(o);return o
def mesh(n,vs,fs,uvs,m,smooth=False):
    me=D.meshes.new(n);me.from_pydata(vs,[],fs);u=me.uv_layers.new(name='UV0')
    for i,q in enumerate(uvs):u.data[i].uv=q
    me.materials.append(m);o=D.objects.new(n,me);sc.collection.objects.link(o)
    if smooth:me.shade_smooth()
    return o
def box(x0,x1,y0,y1,z0,z1,m,kind='lm',bev=0,rot=0,grp='raum',long=None,name='q',skip=''):
    """Quader mit Weltmassstab-UV; long = Achse der Maserung; skip = Seiten weglassen (x X y Y z Z)"""
    v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)];S=m['s'];f=[];uv=[];d=(x1-x0,y1-y0,z1-z0);la=long if long is not None else max(range(3),key=lambda i:d[i])
    for nm,ax,q in(('x',0,(0,1,3,2)),('X',0,(4,6,7,5)),('y',1,(0,4,5,1)),('Y',1,(2,3,7,6)),('z',2,(0,2,6,4)),('Z',2,(1,5,7,3))):
        if nm in skip:continue
        f.append(q);o=[i for i in range(3) if i!=ax];a,b=(o if o[0]==la else o[::-1]) if la in o else o
        if ax!=2 and la not in o:a,b=o
        if ax!=2 and la==2:a,b=2,[i for i in o if i!=2][0]
        for i in q:uv.append((v[i][a]/S+.13*ax,v[i][b]/S+.37*ax))
    o=mesh(name,v,f,uv,m)
    if bev:
        q=o.modifiers.new('b','BEVEL');q.width=bev;q.segments=2;q.limit_method='ANGLE'
        bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier='b');o.select_set(False)
    return reg(o,kind,grp)
def wand(x0,x1,y0,y1,z0,z1,m,**k):
    """Wandfläche: u waagrecht, v senkrecht"""
    o=box(x0,x1,y0,y1,z0,z1,m,**k);S=m['s'];u=o.data.uv_layers[0]
    for p in o.data.polygons:
        n=p.normal
        for li in p.loop_indices:
            c=o.data.vertices[o.data.loops[li].vertex_index].co;u.data[li].uv=((c.x if abs(n.y)>.5 else c.y if abs(n.x)>.5 else c.x)/S,(c.z if abs(n.z)<.5 else c.y)/S)
    return o
# ---------- Modelle ----------
CACHE={}
def lade(n,only=None,drop=None,dec=None):
    k=(n,only,drop,dec)
    if k in CACHE:return CACHE[k]
    a=set(D.objects);bpy.ops.import_scene.gltf(filepath=f'{P}/{n}/m.gltf');bpy.context.view_layer.update();neu=[o for o in D.objects if o not in a];ms=[]
    for o in neu:
        if o.type!='MESH':continue
        import re
        if (only and not re.search(only,o.name)) or (drop and re.search(drop,o.name)):continue
        me=o.data.copy();me.transform(o.matrix_world);q=D.objects.new(n,me);sc.collection.objects.link(q);ms.append(q)
        for u in me.uv_layers[1:]:me.uv_layers.remove(u)
        if me.uv_layers:me.uv_layers[0].name='UV0'
        for c in list(me.color_attributes):me.color_attributes.remove(c)
        for m in me.materials: # Farbe war mit der (gelöschten) Eckpunktfarbe verrechnet: Bild direkt anschliessen, sonst bleibt das Möbel schwarz
            for x in [x for x in m.node_tree.nodes if x.type=='MIX'] if m and m.node_tree else []:
                for l in [l for i in x.inputs for l in i.links if l.from_node.type in('VERTEX_COLOR','ATTRIBUTE')]:i=l.to_socket;m.node_tree.links.remove(l);i.default_value=(1,1,1,1)
    for o in neu:D.objects.remove(o)
    for o in bpy.context.selected_objects:o.select_set(False)
    for q in ms:q.select_set(True)
    bpy.context.view_layer.objects.active=ms[0]
    if len(ms)>1:bpy.ops.object.join()
    o=bpy.context.view_layer.objects.active;o.select_set(False)
    nt=sum(len(p.vertices)-2 for p in o.data.polygons)
    if dec and nt>dec:
        q=o.modifiers.new('d','DECIMATE');q.ratio=dec/nt;bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier='d')
    sc.collection.objects.unlink(o);CACHE[k]=o;return o
def setz(n,x,y,z=None,ry=0,s=1,kind='vc',grp='raum',rx=0,rz_=0,mats=None,**k):
    """Modell hinstellen: ry = Drehung um die Hochachse (Grad), s = Zahl oder (x,y,z); z = Unterkante (Standard Boden)"""
    q=lade(n,**k);o=D.objects.new(n,q.data.copy());sc.collection.objects.link(o);S=s if isinstance(s,tuple) else(s,s,s);me=o.data
    me.transform(Matrix.Diagonal((*S,1)));me.transform(Euler((rad(rx),rad(rz_),0)).to_matrix().to_4x4());me.transform(Matrix.Rotation(rad(ry),4,'Z'))
    lo=min(v.co.z for v in me.vertices);me.transform(Matrix.Translation((x,y,(F0 if z is None else z)-lo)));me.update()
    if mats and 'canvas' in mats and kind=='vc':
        import bmesh;b=bmesh.new();b.from_mesh(me);ci=[i for i,m in enumerate(me.materials) if 'canvas' in m.name];E={e for f in b.faces if f.material_index in ci for e in f.edges}
        bmesh.ops.subdivide_edges(b,edges=list(E),cuts=6,use_grid_fill=True);b.to_mesh(me);b.free()
    if mats:
        for i,m in enumerate(me.materials):
            for a,f in mats.items():
                if a in m.name:me.materials[i]=f(m)
    return reg(o,kind,grp)
MC={}
def farb(key,tint=(1,1,1),dif=None,metal=None,rough=None,emis=None):
    def f(m):
        k=(m.name,key)
        if k in MC:return MC[k]
        q=m.copy();q.name=key;t=q.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');i=b.inputs['Base Color'];src=i.links[0].from_socket if i.links else None
        if dif and src:
            n=src.node
            while n.type!='TEX_IMAGE':n=[l.from_node for x in n.inputs for l in x.links][0]
            n.image=img(dif)
        if tint!=(1,1,1) and src:
            x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;x.inputs[7].default_value=(*tint,1);t.links.new(src,x.inputs[6]);t.links.new(x.outputs[2],i)
        for nm,v in(('Metallic',metal),('Roughness',rough)):
            if v is not None:
                for l in list(b.inputs[nm].links):t.links.remove(l)
                b.inputs[nm].default_value=v
        if emis:b.inputs['Emission Color'].default_value=(*emis[0],1);b.inputs['Emission Strength'].default_value=emis[1]
        MC[k]=q;return q
    return f
def licht(typ,loc,w,col,r=.05,feuer=False,rot=None,size=None):
    l=D.lights.new('L',typ);l.energy=w;l.color=col
    if typ=='AREA':l.shape='RECTANGLE';l.size,l.size_y=size
    else:l.shadow_soft_size=r
    o=D.objects.new('L',l);o.location=loc;sc.collection.objects.link(o)
    if rot:o.rotation_euler=[rad(a) for a in rot]
    o['feuer']=feuer;return o
# ---------- Raum ----------
W=.2
o=box(-RX,RX,RY0,RY1,F0-.1,F0,BODEN,long=0,skip='xXyYz',name='boden')
box(-RX,RX,RY0,RY1,F0+RH,F0+RH+.1,PUTZ,skip='xXyYZ',grp='oben',name='decke')
for x in(-2.75,-1.35,0,1.35,2.75):box(x-.1,x+.1,RY0,RY1,F0+RH-.2,F0+RH,BALKEN,kind='lm',grp='oben',long=1,skip='yYZ')
WH=F0+1.12                                 # Höhe der Holzvertäfelung
def wandstueck(a,b,seite):
    """Wand von a bis b: Sockelleiste, Vertäfelung, Abschlussleiste, Tapete, Kranzleiste. seite: l r h v"""
    def q(z0,z1,t,m,**k):
        if seite=='h':return wand(a,b,RY1-t,RY1+.05,z0,z1,m,**k)
        if seite=='v':return wand(a,b,RY0-.05,RY0+t,z0,z1,m,**k)
        if seite=='l':return wand(-RX-.05,-RX+t,a,b,z0,z1,m,**k)
        return wand(RX-t,RX+.05,a,b,z0,z1,m,**k)
    q(F0,WH,.02,PANEL);q(WH,F0+RH,.0,TAPETE)
    ax=0 if seite in'hv' else 1
    for z0,z1,t in((F0,F0+.13,.045),(WH-.02,WH+.05,.06),(F0+RH-.11,F0+RH,.07),(F0+RH-.15,F0+RH-.11,.04)):
        if seite=='h':box(a,b,RY1-t,RY1,z0,z1,HOLZ,long=0,bev=.008)
        elif seite=='v':box(a,b,RY0,RY0+t,z0,z1,HOLZ,long=0,bev=.008)
        elif seite=='l':box(-RX,-RX+t,a,b,z0,z1,HOLZ,long=1,bev=.008)
        else:box(RX-t,RX,a,b,z0,z1,HOLZ,long=1,bev=.008)
wandstueck(-RX,RX,'v');wandstueck(RY0,RY1,'r')
# linke Wand mit Fenster
FY0,FY1,FZ0,FZ1=-.35,1.15,F0+.95,F0+2.45
for a,b in((RY0,FY0),(FY1,RY1)):wandstueck(a,b,'l')
wand(-RX-.25,-RX,FY0,FY1,F0,FZ0,PANEL);wand(-RX-.25,-RX,FY0,FY1,FZ1,F0+RH,TAPETE)
box(-RX-.25,-RX+.14,FY0-.04,FY1+.04,FZ0-.05,FZ0,HOLZ,long=1,bev=.01)
for y0,y1 in((FY0-.09,FY0),(FY1,FY1+.09)):box(-RX-.25,-RX+.05,y0,y1,FZ0,FZ1+.09,HOLZ,long=2,bev=.01)
box(-RX-.25,-RX+.05,FY0,FY1,FZ1,FZ1+.09,HOLZ,long=1,bev=.01)
for i in range(5):
    y=FY0+(FY1-FY0)*i/4;w=.03 if i in(0,2,4) else .014;box(-RX-.16,-RX-.1,y-w,y+w,FZ0,FZ1,HOLZ,kind='lm',long=2)
for i in range(1,4):z=FZ0+(FZ1-FZ0)*i/4;box(-RX-.155,-RX-.11,FY0,FY1,z-.014,z+.014,HOLZ,kind='lm',long=1)
mesh_n=mesh('nacht',[(-RX-1.2,FY0-1.6,F0+.3),(-RX-1.2,FY1+1.6,F0+.3),(-RX-1.2,FY1+1.6,F0+3.1),(-RX-1.2,FY0-1.6,F0+3.1)],[(0,1,2,3)],[(1,0),(0,0),(0,1),(1,1)],NACHT);reg(mesh_n,'aus')
# Vorhänge (Samt, gerafft)
def vorhang(y0,y1,z0,z1,x,seed):
    n,m=64,20;vs=[];uv=[];fs=[]
    for j in range(m+1):
        t=j/m;taille=1-.52*math.exp(-((t-.42)/.2)**2);sd=1 if y1>y0 else -1
        for i in range(n+1):
            u=i/n;y=y0+(y1-y0)*u*taille;a=u*math.pi*2*7+seed;f=.035*(.55+.45*taille)
            vs.append((x+f*math.sin(a+.6*math.sin(t*5+seed))+.012*math.sin(a*2.3+t*7),y,z0+(z1-z0)*t));uv.append((u*2.2,t*3.2))
    for j in range(m):
        for i in range(n):a=j*(n+1)+i;fs.append((a,a+1,a+n+2,a+n+1))
    L=[uv[i] for f in fs for i in f];return reg(mesh('vorhang',vs,fs,L,SAMT,True),'vc')
vorhang(FY0-.42,FY0+.38,F0+.02,FZ1+.2,-RX+.16,0);vorhang(FY1+.42,FY1-.38,F0+.02,FZ1+.2,-RX+.16,2)
def rohr(a,b,r,m,n=14):
    a,b=Vector(a),Vector(b);d=b-a;bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d.length,vertices=n,location=(a+b)/2,rotation=d.to_track_quat('Z','Y').to_euler());o=bpy.context.object;o.data.transform(o.matrix_world);o.matrix_world=Matrix();o.data.uv_layers[0].name='UV0';o.data.materials.append(m);o.data.shade_smooth();o.select_set(False);return reg(o,'vc')
rohr((-RX+.16,FY0-.55,FZ1+.22),(-RX+.16,FY1+.55,FZ1+.22),.018,GOLD)
# ---------- Kamin (Rückwand Mitte) ----------
KX,KY=1.08,RY1-.5;OX,OZ=.52,.78
wand(-KX,-OX,KY,RY1,F0,F0+1.18,STEIN);wand(OX,KX,KY,RY1,F0,F0+1.18,STEIN);wand(-OX,OX,KY,RY1,F0+OZ,F0+1.18,STEIN);wand(-KX+.12,KX-.12,KY+.1,RY1,F0+1.3,F0+RH,STEIN)
wand(-OX,OX,RY1-.06,RY1,F0,F0+OZ,ZIEGEL);wand(-OX-.001,-OX+.02,KY+.02,RY1,F0,F0+OZ,ZIEGEL);wand(OX-.02,OX+.001,KY+.02,RY1,F0,F0+OZ,ZIEGEL);wand(-OX,OX,KY,RY1,F0,F0+.05,SCHIEFER)
box(-KX-.1,KX+.1,KY-.42,KY,F0,F0+.05,SCHIEFER,bev=.012,long=0)
box(-KX-.14,KX+.14,KY-.12,RY1,F0+1.17,F0+1.31,BALKEN,bev=.018,long=0)
for x in(-KX+.14,KX-.14):box(x-.1,x+.1,KY-.09,KY,F0+.98,F0+1.17,BALKEN,bev=.015,long=1)
for i,(x,y,z,r,q) in enumerate(((-.03,2.72,.13,4,1),(.02,2.6,.12,-7,1),(0,2.66,.2,12,.95),(.05,2.68,.27,-24,.8))):setz('dead_tree_trunk',x,y,F0+z-.02,ry=r,s=(.25*q,.33,.33),dec=1400,mats={'':farb('scheit',(.5,.4,.33))})
for x in(-.26,.26):
    box(x-.012,x+.012,2.45,2.82,F0+.09,F0+.115,SCHWARZ,kind='vc');box(x-.014,x+.014,2.44,2.466,F0+.05,F0+.36,SCHWARZ,kind='vc',bev=.004)
box(-.3,.3,2.52,2.84,F0+.05,F0+.075,GLUT,kind='vc')
# auf dem Sims
SZ=F0+1.31
setz('mantel_clock_01',0,KY-.0,SZ,ry=0,s=1.35,dec=3500,drop='glass')
setz('lion_head',-.92,KY+.02,SZ,ry=18,s=.8,dec=3500);setz('horse_head',.92,KY+.02,SZ,ry=-28,s=.8,dec=3500)
for x,h in((-.5,1.0),(-.38,.8),(.42,.8),(.56,1.0)):setz('wooden_candlestick',x,KY-.02,SZ,s=(1,1,h),dec=1300)
bild=lambda f:{'canvas':farb('bild_'+f,dif=f'{B}/{f}.jpg')}
setz('fancy_picture_frame_01',0,KY+.085,SZ+.27,s=(2.35,2.0,2.0),mats=bild('bild_burg'),kind='lm')
# ---------- Bücherwände links und rechts vom Kamin ----------
BU=lade('book_encyclopedia_set_01',only='book01',dec=130);BL=[lade('book_encyclopedia_set_01',only=f'book{i:02d}$',dec=130) for i in(1,3,6)]
TON=[(1,1,1),(.4,.95,.65),(.45,.7,1),(1,.55,.45),(1,.95,.7),(.6,.6,.62),(1,.85,.8)]
BUECH=[]
def regal(x0,x1):
    y0=RY1-.36;top=F0+2.62
    box(x0,x1,RY1-.03,RY1,F0,top,HOLZ,long=2)
    n=2;fw=(x1-x0)/n
    for i in range(n+1):x=x0+i*fw;box(max(x0,x-.025),min(x1,x+.025),y0,RY1,F0+.1,top,HOLZ,long=2,bev=.005)
    box(x0-.02,x1+.02,y0-.03,RY1,F0,F0+.12,HOLZ,long=0,bev=.008);box(x0-.05,x1+.05,y0-.06,RY1,top,top+.09,HOLZ,long=0,bev=.02)
    zz=[F0+.12+(top-F0-.12)*k/6 for k in range(7)]
    for z in zz[1:-1]:box(x0,x1,y0+.01,RY1,z-.014,z+.014,HOLZ,long=0,bev=.004)
    for i in range(n):
        for k in range(6):
            a=x0+i*fw+.03;e=x0+(i+1)*fw-.03;zf=zz[k]+(.014 if k else 0);deko=random.random()
            if deko<.2:e-=.32
            x=a+.005
            while x<e-.06:
                q=random.choice(BL);me=q.data;xs=[v.co.x for v in me.vertices];ys=[v.co.y for v in me.vertices];zs=[v.co.z for v in me.vertices];w0=max(xs)-min(xs);h=random.uniform(.78,1.18);w=random.uniform(.6,1.05)*min(1,.07/w0)
                b=D.objects.new('buch',me.copy());sc.collection.objects.link(b);kip=random.random()<.05
                b.data.transform(Matrix.Rotation(math.pi,4,'Z'));b.data.transform(Matrix.Translation((max(xs),max(ys),-min(zs))));b.data.transform(Matrix.Diagonal((w,1.12,h,1)))
                if kip:b.data.transform(Matrix.Rotation(rad(-9),4,'Y'))
                lo=min(v.co.z for v in b.data.vertices);b.data.transform(Matrix.Translation((x,y0+.05+random.uniform(0,.03),zf-lo)))
                t=random.choice(TON);a_=b.data.attributes.new('ton','FLOAT_COLOR','POINT');a_.data.foreach_set('color',[*t,1]*len(b.data.vertices)) # Farbton steckt nach dem Backen im Licht-Wert (spart Materialien)
                BUECH.append(b);x+=w0*w+(.045 if kip else .0015)
                if random.random()<.035:x+=random.uniform(.03,.14)
            if deko<.2:
                g=random.choice(['brass_pot_01','treasure_chest','marble_bust_01','seadogs_compass','brass_goblets']);xx=e+.17
                kw=dict(brass_pot_01=dict(s=.75),treasure_chest=dict(s=.28,dec=3500),marble_bust_01=dict(s=.6,dec=5000),seadogs_compass=dict(s=1.3,dec=4000),brass_goblets=dict(s=.9,only='goblet_01'))[g];setz(g,0,0,zf,**kw)
                me=OBJ[-1].data;cx=(max(v.co.x for v in me.vertices)+min(v.co.x for v in me.vertices))/2;cy=(max(v.co.y for v in me.vertices)+min(v.co.y for v in me.vertices))/2;me.transform(Matrix.Translation((xx-cx,y0+.17-cy,0)))
regal(-RX+.02,-KX-.02);regal(KX+.02,RX-.02)
for o in bpy.context.selected_objects:o.select_set(False)
for b in BUECH:b.select_set(True)
bpy.context.view_layer.objects.active=BUECH[0];bpy.ops.object.join();BUECH[0].select_set(False);BUECH[0].name='buecher';reg(BUECH[0],'vc')
# ---------- Tisch, Teppich ----------
TX,TY=1.12,.74
box(-TX,TX,-TY,TY,-.055,0,TISCH,long=0,bev=.012,name='tischplatte');box(-TX+.09,TX-.09,-TY+.09,TY-.09,-.14,-.055,HOLZ,long=0,bev=.006)
setz('gothic_coffee_table',0,0,F0,s=(1.36,.86,1.15),dec=14000,mats={'':farb('tischbein',(1,.87,.78))})
OBJ[-1].data.transform(Matrix.Translation((0,0,-.14-max(v.co.z for v in OBJ[-1].data.vertices))));lo=min(v.co.z for v in OBJ[-1].data.vertices);print('# Tischbein Unterkante',lo,'Boden',F0)
mesh_t=mesh('teppich',[(x,y,F0+.012) for x,y in((-2.45,-1.75),(2.45,-1.75),(2.45,1.55),(-2.45,1.55))],[(0,1,2,3)],[(0,0),(1,0),(1,1),(0,1)],RUG);reg(mesh_t,'lm')
# ---------- Möbel ----------
setz('ArmChair_01',-1.72,-.02,ry=82,s=1.04,kind='vc',mats={'':farb('sessel_blau',dif=B+'/sessel_blau.jpg',rough=.75)})
setz('ArmChair_01',1.72,.04,ry=-80,s=1.04,kind='vc',mats={'':farb('sessel_rot',dif=B+'/sessel_rot.jpg',rough=.75)})
setz('GreenChair_01',-1.0,1.72,ry=140,s=1);setz('Ottoman_01',1.05,1.78,ry=12,s=.78)
setz('vintage_grandfather_clock_01',-RX+.3,1.98,ry=90,s=1.02,drop='glass',mats={'':farb('uhr',(1,.85,.72))})
setz('side_table_tall_01',-RX+.42,-.95);LZ=F0+.76;setz('vintage_oil_lamp',-RX+.42,-.95,LZ,s=.8,only='lamp$|glass|flame')
setz('vintage_cabinet_01',RX-.42,.62,ry=-90,s=(1,1,.98),drop='glass',dec=16000,kind='vc')
setz('potted_plant_01',RX-.45,-1.1,s=1.05,dec=16000)
setz('wicker_basket_01',-.83,2.22,F0+.05,ry=12,s=(1.25,1.25,2))
for i in range(5):setz('dead_tree_trunk',-.83+.02*i,2.17+.05*(i%3),F0+.13+.07*(i//2),ry=8+random.uniform(-9,9),s=(.14,.28,.28),dec=900,mats={'':farb('scheit2',(1,.88,.74))})
setz('treasure_chest',2.55,1.95,ry=-32,s=.95,dec=7000)
setz('vintage_suitcase',2.9,-1.9,ry=-80,s=.9,only='suitcase_01',dec=5000)
# Wandschmuck rechts (Schild mit gekreuzten Schwertern, Ahnenbilder), links Bild und Spiegel
def anwand(n,y,z,seite='r',**k):
    s=1 if seite=='r' else -1;o=setz(n,0,0,0,**k);me=o.data;me.transform(Matrix.Rotation(rad(-90*s),4,'Z'));xs=[v.co.x for v in me.vertices];ys=[v.co.y for v in me.vertices];zs=[v.co.z for v in me.vertices]
    me.transform(Matrix.Translation(((RX-.012-max(xs)) if s>0 else(-RX+.012-min(xs)),y-(max(ys)+min(ys))/2,z-(max(zs)+min(zs))/2)));return o
for n,y,q in(('ahn_ewald3',-.75,1.0),('ahn_oda3',-1.65,.82),('ahn_grimbart3',-2.4,.82)):anwand('fancy_picture_frame_02',y,F0+1.78,s=q,dec=5000,mats=bild(n))
anwand('fancy_picture_frame_01',2.05,F0+1.8,s=1.35,mats=bild('bild_stein'))
anwand('fancy_picture_frame_01',-1.55,F0+1.75,'l',s=1.5,mats=bild('bild_krieg'))
anwand('ornate_mirror_01',2.62,F0+1.75,'l',s=.9)
# über dem Kamin rechts/links am Rauchfang: gekreuzte Waffen
for x,r in((-.0,0),):pass
# ---------- Auf dem Tisch (Brett 1,2 × 0,8 bleibt frei) ----------
def tisch(n,x,y,**k):return setz(n,x,y,.0005,**k)
tisch('wooden_spoon',-.8,-.46,ry=58,s=1.05,dec=1300)
tisch('vintage_oil_lamp',-.93,.55,s=.62,only='lamp$|glass|flame')
tisch('tea_set_01',-.0,0,only='cup_small_01|saucer_circular_01$',dec=5000)
me=OBJ[-1].data;c=[sum(v.co[i] for v in me.vertices)/len(me.vertices) for i in(0,1)];me.transform(Matrix.Translation((-.88-c[0],-.06-c[1],0)))
tisch('croissant',-.82,.2,ry=30)
tisch('seadogs_compass',-.72,.62,ry=30,s=1.1,dec=6000)
tisch('brass_goblets',0,0,only='goblet_02',s=.75)
me=OBJ[-1].data;c=[sum(v.co[i] for v in me.vertices)/len(me.vertices) for i in(0,1)];me.transform(Matrix.Translation((.88-c[0],-.2-c[1],0)))
tisch('wine_bottles_01',0,0,only='bordeaux',dec=4000)
me=OBJ[-1].data;c=[sum(v.co[i] for v in me.vertices)/len(me.vertices) for i in(0,1)];me.transform(Matrix.Translation((.97-c[0],.6-c[1],0)))
tisch('magnifying_glass_01',.84,.02,ry=0,rx=90,s=.8,dec=3000)
OBJ[-1].data.transform(Matrix.Translation((.84,.02,0))@Matrix.Rotation(rad(-35),4,'Z')@Matrix.Translation((-.84,-.02,0)))
# Spielkarton: Unterteil steht hinten, Deckel lehnt daran
def karton(x,y,w,d,h,ry,m,z=.0,rx=0):
    o=box(-w/2,w/2,-d/2,d/2,0,h,KART,kind='vc',bev=.003);me=o.data;me.materials.append(m)
    for p in me.polygons:
        if p.normal.z>.9 and p.area>w*d*.7:
            p.material_index=1
            for li in p.loop_indices:c=me.vertices[me.loops[li].vertex_index].co;me.uv_layers[0].data[li].uv=(c.x/w+.5,c.y/d+.5)
    me.transform(Matrix.Translation((x,y,z))@Euler((rad(rx),0,rad(ry)),'ZYX').to_matrix().to_4x4());return o
karton(.38,.585,.42,.28,.07,-4,DECKEL)
setz('chess_set',-2.55,.95,F0+.0,s=.01,dec=2000) if False else None
# ---------- Kronleuchter (nur im Menü sichtbar) ----------
KL=setz('Chandelier_02',0,.02,F0+RH-1.12,s=1.32,grp='oben',dec=12000,mats={'':farb('leuchter',emis=None)})
# ---------- Licht ----------
WARM=(1,.66,.36);LAMPE=[]
for i in range(6):a=i/6*2*math.pi+.52;LAMPE.append(licht('POINT',(.34*math.cos(a),.02+.34*math.sin(a),F0+RH-.86),17,WARM,.045))
licht('AREA',(0,0,F0+RH-1.25),34,(1,.74,.46),size=(.7,.6))
for x,y,z,w in((-RX+.42,-.95,LZ+.36,9),(-.93,.55,.27,3)):licht('POINT',(x,y,z),w,(1,.6,.28),.035)
for x in(-.5,-.38,.42,.56):licht('POINT',(x,KY-.02,SZ+.3),1.1,(1,.58,.24),.012)
licht('AREA',(-RX-.7,.4,F0+2.0),46,(.42,.6,1),rot=(0,-78,0),size=(1.7,1.7))
licht('AREA',(0,RY0+.3,F0+2.3),30,(1,.72,.48),rot=(62,0,0),size=(3,1.2))      # sanfte Aufhellung von vorn (unsichtbar)
for x,y,z,w in((-.12,2.62,.34,46),(.14,2.66,.42,46),(0,2.46,.3,34)):licht('POINT',(x,y,F0+z),w,(1,.36,.09),.1,feuer=True)
licht('AREA',(0,RY1-.95,F0+RH-.35),6,(1,.76,.5),rot=(38,0,0),size=(1.3,.1))     # Bilderleuchte über dem Kamin
licht('AREA',(RX-.8,-1.55,F0+RH-.3),17,(1,.76,.52),rot=(0,-32,0),size=(.12,2.1))     # Ahnenbilder
licht('AREA',(RX-1.5,.62,F0+RH-.3),26,(1,.76,.52),rot=(0,-36,0),size=(.15,1.6))     # Schrank
licht('AREA',(-RX+.8,-1.55,F0+RH-.3),12,(1,.76,.52),rot=(0,32,0),size=(.12,1.3))     # Schlachtengemälde
for x in(-2.4,2.4):licht('AREA',(x,RY1-1.1,F0+RH-.3),52,(1,.76,.52),rot=(35,0,0),size=(2,.15))     # Bücherwände
# Nachthimmel leuchtet selbst
b=NACHT.node_tree.nodes['Principled BSDF'];i=[n for n in NACHT.node_tree.nodes if n.type=='TEX_IMAGE'][0];NACHT.node_tree.links.new(i.outputs[0],b.inputs['Emission Color']);b.inputs['Emission Strength'].default_value=.55
w=D.worlds.new('w');sc.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.02,.018,.02,1)
sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.view_settings.view_transform='AgX';sc.view_settings.exposure=.4
nt=0
for o in OBJ:nt+=sum(len(p.vertices)-2 for p in o.data.polygons)
print('# Dreiecke',nt,'Objekte',len(OBJ))
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'raum_'+MODE+'.py')).read())
