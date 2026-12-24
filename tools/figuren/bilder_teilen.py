#!/usr/bin/env python3
"""Gleiche Bilder mehrerer GLB-Dateien nur einmal ablegen: python3 bilder_teilen.py models/poly
Bilder, die in mindestens zwei Dateien stecken, wandern nach <ordner>/tex/<pruefsumme>.jpg|png; die GLB verweist per uri darauf (GLTFLoader laedt sie nach, der Browser haelt sie im Zwischenspeicher).
Mehrfach ausfuehrbar; nach jedem Lauf von waffen.mjs erneut starten."""
import sys,json,struct,hashlib,os,glob,collections
D=sys.argv[1];T=os.path.join(D,'tex');os.makedirs(T,exist_ok=True);F={}
def lies(p):
    b=open(p,'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);o=20+n;bi=b''
    if o<len(b):m=struct.unpack('<I',b[o:o+4])[0];bi=b[o+8:o+8+m]
    return j,bi
Z=collections.Counter();vor=0
for p in sorted(glob.glob(D+'/*.glb')):
    j,bi=lies(p);vor+=os.path.getsize(p);H=[]
    for im in j.get('images',[]):
        if 'bufferView' in im:v=j['bufferViews'][im['bufferView']];d=bi[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]
        else:d=open(os.path.join(D,im['uri']),'rb').read()
        H.append((hashlib.sha1(d).hexdigest()[:12],d))
    for h in {h for h,_ in H}:Z[h]+=1
    F[p]=(j,bi,H)
used=set()
for p,(j,bi,H) in F.items():
    weg=set()
    for im,(h,d) in zip(j.get('images',[]),H):
        if im.get('uri','').endswith('.webp'):used.add(os.path.basename(im['uri']));continue # Material-Bogen der Waffenkammer: feste Namen
        if Z[h]<2 or len(d)<8000:
            if 'uri' in im:used.add(os.path.basename(im['uri']))
            continue
        n=h+('.png' if im.get('mimeType')=='image/png' or d[:4]==b'\x89PNG' else '.jpg');open(os.path.join(T,n),'wb').write(d);used.add(n)
        if 'bufferView' in im:weg.add(im.pop('bufferView'))
        im.pop('mimeType',None);im['uri']='tex/'+n
    if not weg:continue
    neu=[];ab={};B=b''
    for i,v in enumerate(j['bufferViews']):
        if i in weg:continue
        o=v.get('byteOffset',0);d=bi[o:o+v['byteLength']];B+=b'\0'*(-len(B)%4);v['byteOffset']=len(B);B+=d;ab[i]=len(neu);neu.append(v)
    j['bufferViews']=neu;j['buffers'][0]['byteLength']=len(B)
    for a in j.get('accessors',[]):
        if 'bufferView' in a:a['bufferView']=ab[a['bufferView']]
    for im in j['images']:
        if 'bufferView' in im:im['bufferView']=ab[im['bufferView']]
    B+=b'\0'*(-len(B)%4);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
    open(p,'wb').write(struct.pack('<III',0x46546C67,2,20+len(J)+8+len(B))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(B),0x004E4942)+B)
for f in os.listdir(T):
    if f not in used:os.remove(os.path.join(T,f))
print(round(vor/1e6,1),'MB ->',round((sum(os.path.getsize(p) for p in F)+sum(os.path.getsize(os.path.join(T,f)) for f in os.listdir(T)))/1e6,1),'MB,',len(used),'gemeinsame Bilder')
