import numpy as np,json,struct,os
from PIL import Image
import fast_simplification as fs
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
R='/tmp/claude-0/s/283874164372/scratchpad/ph/rk/';O='/home/user/epochenkrieg/models/natur/';os.makedirs(O,exist_ok=True)
CT={5120:np.int8,5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def load(k):
    g=json.load(open(R+k+'/m.gltf'));B=[open(R+k+'/'+b['uri'],'rb').read() for b in g['buffers']]
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];n=NC[a['type']];t=CT[a['componentType']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0)
        if st and st!=n*np.dtype(t).itemsize:return np.stack([np.frombuffer(B[v['buffer']],t,n,o+j*st) for j in range(a['count'])])
        return np.frombuffer(B[v['buffer']],t,a['count']*n,o).reshape(-1,n)
    out=[]
    for nd in g['nodes']:
        if 'mesh' not in nd:continue
        for p in g['meshes'][nd['mesh']]['primitives']:
            m=g['materials'][p['material']];ti=g['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source'];im=Image.open(R+k+'/'+g['images'][ti]['uri']).convert('RGB').resize((256,256),Image.LANCZOS)
            out.append((acc(p['attributes']['POSITION']).astype(np.float64),acc(p['attributes']['TEXCOORD_0']),acc(p['indices']).reshape(-1).astype(np.int64),np.asarray(im)))
    return out
def pieces(k):
    r=[]
    for P,UV,I,im in load(k):
        q=np.round(P,5);u,inv=np.unique(q,axis=0,return_inverse=True);inv=inv.reshape(-1);F=inv[I].reshape(-1,3)
        uvw=UV%1;c=im[np.minimum(255,(uvw[:,1]*256).astype(int)),np.minimum(255,(uvw[:,0]*256).astype(int))].astype(np.float64)/255;c=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
        C=np.zeros((len(u),3));n=np.zeros(len(u));np.add.at(C,inv,c);np.add.at(n,inv,1);C/=n[:,None]
        e=np.concatenate([F[:,[0,1]],F[:,[1,2]]]);nc,l=connected_components(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(u),)*2),directed=False)
        for j in range(nc):
            s=l==j
            if s.sum()<400:continue
            mp=-np.ones(len(u),int);mp[s]=np.arange(s.sum());f=F[s[F[:,0]]];r.append((u[s],mp[f],C[s]))
    r.sort(key=lambda x:-np.prod(np.ptp(x[0],axis=0)));return r
def write(name,P,F,C,tris,sat=1):
    V,G=fs.simplify(P.astype(np.float32),F.astype(np.int32),target_count=tris);V=np.asarray(V,np.float64);G=np.asarray(G)
    d,ix=cKDTree(P).query(V,k=24);col=C[ix].mean(1);L=col@[.3,.55,.15];col=L[:,None]+(col-L[:,None])*sat;col*=.30/L.mean();col=np.clip(col,0,1)
    fn=np.cross(V[G[:,1]]-V[G[:,0]],V[G[:,2]]-V[G[:,0]]);ar=np.linalg.norm(fn,axis=1);u=fn/np.maximum(ar,1e-12)[:,None]
    # harte Kanten ab 38 Grad: Ecken je Fläche mitteln
    vf=[[] for _ in V];[vf[a].append(i) for i,t in enumerate(G) for a in t]
    key={};pos=[];nor=[];cc=[];idx=[]
    for i,t in enumerate(G):
        for a in t:
            m=[j for j in vf[a] if u[j]@u[i]>.72];n=(fn[m]).sum(0);n/=np.linalg.norm(n)+1e-12;kk=(a,)+tuple(np.round(n,2))
            if kk not in key:key[kk]=len(pos);pos.append(V[a]);nor.append(n);cc.append(col[a])
            idx.append(key[kk])
    s=max(np.ptp(V,axis=0));pos=((np.array(pos)-V.min(0))/s).astype('<f4');nor=np.array(nor).astype('<f4');cc=(np.concatenate([np.array(cc),np.ones((len(cc),1))],1)*65535).astype('<u2');idx=np.array(idx).astype('<u2')
    bs=[pos.tobytes(),nor.tobytes(),cc.tobytes(),idx.tobytes()];bv=[];o=0;bl=b''
    for b in bs:
        bv.append({'buffer':0,'byteOffset':o,'byteLength':len(b)});b+=b'\0'*(-len(b)%4);bl+=b;o+=len(b)
    J={'asset':{'version':'2.0','generator':'fels.py'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'mesh':0,'name':'Rock'}],'materials':[{'name':'Rock','pbrMetallicRoughness':{'metallicFactor':0,'roughnessFactor':.9}}],'meshes':[{'primitives':[{'attributes':{'POSITION':0,'NORMAL':1,'COLOR_0':2},'indices':3,'material':0}]}],'bufferViews':bv,'buffers':[{'byteLength':o}],
     'accessors':[{'bufferView':0,'componentType':5126,'count':len(pos),'type':'VEC3','min':pos.min(0).tolist(),'max':pos.max(0).tolist()},{'bufferView':1,'componentType':5126,'count':len(pos),'type':'VEC3'},{'bufferView':2,'componentType':5123,'normalized':True,'count':len(pos),'type':'VEC4'},{'bufferView':3,'componentType':5123,'count':len(idx),'type':'SCALAR'}]}
    j=json.dumps(J).encode();j+=b' '*(-len(j)%4);open(O+name+'.glb','wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(j)+8+len(bl))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bl),b'BIN\0')+bl);print(name,len(pos),len(idx)//3,np.ptp(V,axis=0).round(2))
m1=pieces('rock_moss_set_01');m2=pieces('rock_moss_set_02');print(len(m1),len(m2),[np.ptp(x[0],axis=0).round(2).tolist() for x in m1[:7]+m2[:7]])
one=lambda k:pieces(k)[0]
write('stein1',*m1[0],700,.6);write('stein2',*m2[0],700,.6);write('stein3',*one('namaqualand_boulder_05'),700,.5)
write('eisen1',*one('namaqualand_boulder_06'),700,1.15);write('eisen2',*one('rock_09'),700,1.3);write('eisen3',*one('namaqualand_boulder_04'),700,1.1)
write('gold1',*one('namaqualand_boulder_03'),700,1);write('gold2',*one('boulder_01'),800,.9);write('gold3',*one('stone_01'),700,.6)
write('stumpf1',*one('tree_stump_01'),600,1);write('stumpf2',*one('tree_stump_02'),600,1)
