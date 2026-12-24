"""Kleiner glTF-Leser/-Schreiber (nur numpy) fuer das Figuren-Werkzeug."""
import json,struct,numpy as np
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def q2m(q):
    x,y,z,w=np.moveaxis(np.asarray(q,float),-1,0);return np.stack([np.stack([1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],-1),np.stack([2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],-1),np.stack([2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)],-1)],-2)
def m2q(M):
    from scipy.spatial.transform import Rotation as R
    s=np.asarray(M).shape[:-2];return R.from_matrix(np.asarray(M).reshape(-1,3,3)).as_quat().reshape(*s,4)
def orth(M):
    n=np.linalg.norm(M,axis=-2,keepdims=True);return M/np.where(n<1e-12,1,n)
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:];s.nodes=s.j['nodes'];s.par={c:i for i,x in enumerate(s.nodes) for c in x.get('children',[])}
        s.id={};[s.id.setdefault(x.get('name'),i) for i,x in enumerate(s.nodes)]
    def acc(s,i):
        a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t=CT[a['componentType']];c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0);sz=np.dtype(t).itemsize*c
        if st and st!=sz:return np.stack([np.frombuffer(s.b,t,c,o+k*st) for k in range(a['count'])])
        return np.frombuffer(s.b,t,a['count']*c,o).reshape(-1,c)
    def trs(s,i):
        x=s.nodes[i]
        if 'matrix' in x:
            M=np.array(x['matrix'],float).reshape(4,4).T;sc=np.linalg.norm(M[:3,:3],axis=0);return M[:3,3],m2q(M[:3,:3]/sc),sc
        return np.array(x.get('translation',[0,0,0]),float),np.array(x.get('rotation',[0,0,0,1]),float),np.array(x.get('scale',[1,1,1]),float)
    def glob(s,tr=None):
        """Weltmatrizen aller Knoten; tr = {knoten:(t,q,s)} mit Zeitachse"""
        out={}
        def g(i):
            if i in out:return out[i]
            t,q,c=s.trs(i)
            if tr and i in tr:t=tr[i].get('translation',t);q=tr[i].get('rotation',q);c=tr[i].get('scale',c)
            q=np.asarray(q);n=max([x.shape[0] for x in(np.asarray(t),q,np.asarray(c)) if x.ndim>1] or [0]);M=np.zeros(((n,) if n else ())+(4,4));M[...,:3,:3]=q2m(q)*np.asarray(c)[...,None,:];M[...,:3,3]=t;M[...,3,3]=1
            p=s.par.get(i);out[i]=M if p is None else g(p)@M;return out[i]
        for i in range(len(s.nodes)):g(i)
        return out
    def bind(s):
        """Welt-Bindungsmatrizen der Gelenke"""
        k=s.j['skins'][0];ib=s.acc(k['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1).astype(float);return {n:np.linalg.inv(m) for n,m in zip(k['joints'],ib)}
    def clip(s,name,fps=24):
        a=next(x for x in s.j['animations'] if x['name'].split('|')[-1]==name);T=max(float(s.acc(x['input'])[-1,0]) for x in a['samplers']);n=max(2,int(np.ceil(T*fps))+1);t=np.minimum(T,np.arange(n)/fps);tr={}
        for c in a['channels']:
            sm=a['samplers'][c['sampler']];ti=s.acc(sm['input'])[:,0].astype(float);v=s.acc(sm['output']).astype(float);p=c['target']['path']
            if sm.get('interpolation')=='CUBICSPLINE':v=v.reshape(len(ti),3,-1)[:,1]
            i=np.clip(np.searchsorted(ti,t,side='right')-1,0,max(0,len(ti)-2));j=np.minimum(i+1,len(ti)-1);f=np.where(ti[j]>ti[i],(t-ti[i])/np.where(ti[j]>ti[i],ti[j]-ti[i],1),0).clip(0,1)[:,None]
            A,B=v[i],v[j]
            if p=='rotation':B=np.where((A*B).sum(1,keepdims=True)<0,-B,B)
            r=A+(B-A)*f
            if p=='rotation':r/=np.linalg.norm(r,axis=1,keepdims=True)
            tr.setdefault(c['target']['node'],{})[p]=r
        return t,s.glob(tr)
class Writer:
    def __init__(s):s.bin=bytearray();s.j={'asset':{'version':'2.0','generator':'epochenkrieg tools/figuren'},'accessors':[],'bufferViews':[]}
    def view(s,b,target=None):
        while len(s.bin)%4:s.bin.append(0)
        v={'buffer':0,'byteOffset':len(s.bin),'byteLength':len(b)}
        if target:v['target']=target
        s.bin+=b;s.j['bufferViews'].append(v);return len(s.j['bufferViews'])-1
    def acc(s,a,typ,target=None,mm=False,norm=False):
        a=np.ascontiguousarray(a);ct={np.dtype(v):k for k,v in CT.items()}[a.dtype];x={'bufferView':s.view(a.tobytes(),target),'componentType':ct,'count':len(a),'type':typ}
        if norm:x['normalized']=True
        if mm:x['min']=a.reshape(len(a),-1).min(0).astype(float).tolist();x['max']=a.reshape(len(a),-1).max(0).astype(float).tolist()
        s.j['accessors'].append(x);return len(s.j['accessors'])-1
    def save(s,f):
        while len(s.bin)%4:s.bin.append(0)
        s.j['buffers']=[{'byteLength':len(s.bin)}];J=json.dumps(s.j,separators=(',',':')).encode();J+=b' '*(-len(J)%4)
        open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(J)+len(s.bin))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(s.bin),b'BIN\0')+bytes(s.bin))
