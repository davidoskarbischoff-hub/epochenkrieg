"""Bomber umfaerben: orange Bemalung wird zu Tarnfarbe (Oliv mit dunklen Flecken). python3 bomber.py QUELLE.glb ZIEL.glb"""
import json,struct,io,sys,numpy as np
from PIL import Image,ImageFilter
b=open(sys.argv[1],'rb').read();n=struct.unpack('<I',b[12:16])[0];j=json.loads(b[20:20+n]);bi=b[28+n:];i=j['images'][0]['bufferView'];v=j['bufferViews'][i];o=v.get('byteOffset',0)
I=np.asarray(Image.open(io.BytesIO(bi[o:o+v['byteLength']])).convert('RGB').resize((512,512),Image.LANCZOS)).astype(float)
r,g,bl=I[...,0],I[...,1],I[...,2];m=np.clip(((r-bl)-45)/50,0,1)*np.clip((r-g*1.15)/30,0,1)
L=(r*.45+g*.45+bl*.1)/255;L=.42+L*.62
z=np.random.default_rng(4).random((14,14));F=np.asarray(Image.fromarray((z*255).astype('uint8')).resize((512,512),Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))).astype(float)/255;f=np.clip((F-.5)*9,0,1)[...,None]
c=np.array([112,116,78.])*(1-f)+np.array([66,74,54.])*f;c=c*L[...,None]*1.35;O=I*(1-m[...,None])+c*m[...,None]
q=io.BytesIO();Image.fromarray(np.clip(O,0,255).astype('uint8')).save(q,'JPEG',quality=90);d=q.getvalue();j['images'][0]['mimeType']='image/jpeg'
B=b''
for k,w in enumerate(j['bufferViews']):
    a=w.get('byteOffset',0);x=d if k==i else bi[a:a+w['byteLength']];B+=b'\0'*(-len(B)%4);w['byteOffset']=len(B);w['byteLength']=len(x);B+=x
B+=b'\0'*(-len(B)%4);j['buffers'][0]['byteLength']=len(B);J=json.dumps(j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
open(sys.argv[2],'wb').write(struct.pack('<III',0x46546C67,2,28+len(J)+len(B))+struct.pack('<II',len(J),0x4E4F534A)+J+struct.pack('<II',len(B),0x004E4942)+B)
