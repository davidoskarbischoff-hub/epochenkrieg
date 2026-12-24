# Licht backen und GLB schreiben. LM=2048 (Lichtbild), NL=64 / NV=128 (Proben). Kodierung aller Lichtwerte: wurzel(E/8); Feuer als Grauwert extra.
LM=int(os.environ.get('LM','2048'));NL=int(os.environ.get('NL','64'));NV=int(os.environ.get('NV','128'));VL=bpy.context.view_layer
def aus():
    for o in list(bpy.context.selected_objects):o.select_set(False)
def verbinde(L,n):
    aus()
    for o in L:o.select_set(True)
    VL.objects.active=L[0]
    if len(L)>1:bpy.ops.object.join()
    o=VL.objects.active;o.name=n;aus();return o
for o in OBJ: # Gruppe je Fläche merken
    a=o.data.attributes.new('grp','INT','FACE');a.data.foreach_set('value',[1 if o['g']=='oben' else 0]*len(o.data.polygons))
def ort(o):
    c=sum((v.co for v in o.data.vertices),Vector())/len(o.data.vertices)
    return 'oben' if o['g']=='oben' else 'hinten' if c.y>2.0 else 'links' if c.x<-1.2 else 'rechts' if c.x>1.2 else 'mitte'
NACH=[o for o in OBJ if o['k']=='aus'];K={}
for o in OBJ:
    if o['k']=='vc':K.setdefault(ort(o),[]).append(o)
lm=verbinde([o for o in OBJ if o['k']=='lm'],'waende');VC=[verbinde(L,k) for k,L in K.items()]
# --- zweite UV für das Lichtbild
me=lm.data;me.uv_layers.new(name='UV1');me.uv_layers['UV1'].active=True;aus();lm.select_set(True);VL.objects.active=lm
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=rad(66),island_margin=.001,area_weight=0,correct_aspect=False,scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.average_islands_scale();bpy.ops.object.mode_set(mode='OBJECT')
FK={'tischplatte':2.6,'boden':.9,'teppich':1.1};u=me.uv_layers['UV1'];g=me.attributes['grp'].data
for p in me.polygons:
    f=FK.get(me.materials[p.material_index].name,1)*(.45 if g[p.index].value else 1)
    if p.center.y<-2.4 and abs(p.normal.y)>.5:f*=.5
    for li in p.loop_indices:u.data[li].uv=u.data[li].uv*f
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.select_all(action='SELECT');bpy.ops.uv.pack_islands(rotate=True,margin=.0022,scale=True);bpy.ops.object.mode_set(mode='OBJECT')
IM=D.images.new('licht',LM,LM,float_buffer=True,alpha=True);seen=set()
MM=[]
for m in D.materials:
    if not m.node_tree:continue
    n=m.node_tree.nodes.new('ShaderNodeTexImage');n.image=IM;m.node_tree.nodes.active=n
    b=next((x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'),None)
    if b:
        i=b.inputs['Metallic'];MM.append((m,i.default_value,[l.from_socket for l in i.links]))
        for l in list(i.links):m.node_tree.links.remove(l)
        i.default_value=0
sc.render.bake.use_pass_direct=sc.render.bake.use_pass_indirect=True;sc.render.bake.use_pass_color=False;sc.render.bake.margin=6;sc.cycles.use_denoising=False;sc.cycles.use_adaptive_sampling=True;sc.cycles.adaptive_threshold=.04;sc.cycles.adaptive_min_samples=12;sc.cycles.max_bounces=5;sc.cycles.sample_clamp_indirect=4;sc.cycles.caustics_reflective=sc.cycles.caustics_refractive=False
LI=[o for o in D.objects if o.type=='LIGHT'];wn=w.node_tree.nodes['Background'].inputs[1];eg=GLUT.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];en=NACHT.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'];e0=en.default_value
def stimmung(f):
    for o in LI:o.hide_render=bool(o['feuer'])!=f
    wn.default_value=0 if f else 1;eg.default_value=6 if f else 0;en.default_value=0 if f else e0
import time
def backe(f):
    stimmung(f);t=time.time();aus();lm.select_set(True);VL.objects.active=lm;me.uv_layers['UV1'].active=True;sc.cycles.samples=NL
    bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='IMAGE_TEXTURES',uv_layer='UV1',use_clear=True,margin=6)
    a=np.empty(LM*LM*4,np.float32);IM.pixels.foreach_get(a);np.save(f'{Z}/lm{int(f)}.npy',a.reshape(LM,LM,4).astype(np.float16));print('# Lichtbild',int(f),round(time.time()-t),'s',flush=True);sc.cycles.samples=NV
    for o in VC:
        n='B%d'%f;c=o.data.color_attributes.new(n,'FLOAT_COLOR','POINT');o.data.color_attributes.active_color=c;aus();o.select_set(True);VL.objects.active=o
        bpy.ops.object.bake(type='DIFFUSE',pass_filter={'DIRECT','INDIRECT'},target='VERTEX_COLORS')
    print('# Eckpunkte',int(f),round(time.time()-t),'s',flush=True)
backe(False);backe(True);stimmung(False)
for o in VC: # leicht glätten (Rauschen), dann als _L: rgb Raum, a Feuer
    q=o.data;n=len(q.vertices);E=np.empty(len(q.edges)*2,np.int32);q.edges.foreach_get('vertices',E);E=E.reshape(-1,2);V=[]
    for k in('B0','B1'):
        a=np.empty(n*4,np.float32);q.color_attributes[k].data.foreach_get('color',a);a=a.reshape(-1,4)[:,:3].astype(np.float64)
        for _ in range(2):
            s=a.copy();c=np.ones(n)
            for i,j in((0,1),(1,0)):
                for ch in range(3):s[:,ch]+=np.bincount(E[:,i],a[E[:,j],ch],n)*.6
                c+=np.bincount(E[:,i],minlength=n)*.6
            a=s/c[:,None]
        V.append(a)
    if 'ton' in q.attributes:
        t=np.empty(n*4,np.float32);q.attributes['ton'].data.foreach_get('color',t);t=t.reshape(-1,4)[:,:3];t=np.where(t.sum(1,keepdims=True)<.01,1,t);V[0]=V[0]*t;V[1]=V[1]*t;q.attributes.remove(q.attributes['ton'])
    for i,m in enumerate(q.materials): # Leinwand: Rand liegt unter dem Rahmen (dunkel) → mindestens Helligkeit der Mitte
        if not m.name.startswith('bild_'):continue
        F=[p.vertices[:] for p in q.polygons if p.material_index==i];v=np.unique(np.concatenate(F))
        for a in V:a[v]=np.maximum(a[v],np.percentile(a[v],60,axis=0)*.9)
    r=np.clip(np.sqrt(np.concatenate([V[0],V[1].mean(1,keepdims=True)*1.0],1)/8),0,1).astype(np.float32)
    for k in('B0','B1'):q.color_attributes.remove(q.color_attributes[k])
    a=q.attributes.new('_L','FLOAT_COLOR','POINT');a.data.foreach_set('color',r.ravel())
for m,v,l in MM:
    i=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED').inputs['Metallic'];i.default_value=v
    for s in l:m.node_tree.links.new(s,i)
# --- Rundum-Bild von der Tischmitte (Spiegelungen)
stimmung(False)
for o in LI:o.hide_render=False
eg.default_value=6;c=D.cameras.new('p');c.type='PANO'
try:c.panorama_type='EQUIRECTANGULAR'
except Exception:c.cycles.panorama_type='EQUIRECTANGULAR'
o=D.objects.new('p',c);sc.collection.objects.link(o);o.location=(0,0,.3);o.rotation_euler=(rad(90),0,0);sc.camera=o;sc.render.resolution_x=512;sc.render.resolution_y=256;sc.cycles.samples=96;sc.cycles.use_denoising=True;sc.render.image_settings.file_format='OPEN_EXR';sc.render.filepath=Z+'/pano.exr';bpy.ops.render.render(write_still=True)
i=D.images.load(Z+'/pano.exr');a=np.empty(512*256*4,np.float32);i.pixels.foreach_get(a);np.save(Z+'/pano.npy',a.reshape(256,512,4))
# --- Wände: Decke abtrennen, exportieren
aus();lm.select_set(True);VL.objects.active=lm;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='DESELECT');bpy.ops.object.mode_set(mode='OBJECT')
for p in me.polygons:p.select=me.attributes['grp'].data[p.index].value==1
bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.separate(type='SELECTED');bpy.ops.object.mode_set(mode='OBJECT')
A=[o for o in bpy.context.selected_objects];ob=[o for o in A if o is not lm][0];ob.name='decke'
for o in[lm,ob,*VC,*NACH]:
    for n in[a.name for a in o.data.attributes if a.name=='grp']:o.data.attributes.remove(o.data.attributes[n])
    o.data.uv_layers['UV0'].active=True;o.data.uv_layers['UV0'].active_render=True
for m in D.materials:
    if m.node_tree:
        for n in[n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and n.image==IM]:m.node_tree.nodes.remove(n)
aus()
for o in[lm,ob,*VC,*NACH]:o.select_set(True)
bpy.ops.export_scene.gltf(filepath=Z+'/raum_roh.glb',export_format='GLB',use_selection=True,export_attributes=True,export_vertex_color='NONE',export_animations=False,export_yup=True,export_apply=False,export_lights=False,export_cameras=False)
print('# FERTIG',flush=True)
