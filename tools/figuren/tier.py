"""Werkzeugkasten für Tiere: Abstandsfelder aus Scans und Grundformen, Oberfläche herausziehen, Haut-Gewichte (Wärmeleitung), Riemen, Tücher, Haare, Muster, GLB schreiben.
Benutzt von pferd.py. Braucht numpy, scipy, Pillow und node mit meshoptimizer (Ordner in NPK)."""
import json,os,struct,subprocess,numpy as np,scipy.sparse as sp,scipy.sparse.linalg as sl
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw
A=lambda *a:np.array(a,float)
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ein(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-12)
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
# ---------- Netze ----------
def gltf(d):
    """Teile einer .gltf-Datei (Poly Haven, Ordner mit m.gltf): Liste von (V,F)"""
    j=json.load(open(d+'/m.gltf'));B=[open(d+'/'+b['uri'],'rb').read() for b in j['buffers']]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=np.dtype(CT[a['componentType']]);c=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',0) or t.itemsize*c
        return np.lib.stride_tricks.as_strided(np.frombuffer(B[v['buffer']],np.uint8,offset=o),shape=(a['count'],t.itemsize*c),strides=(st,1)).copy().view(t).reshape(-1,c)
    return [(acc(p['attributes']['POSITION']).astype(float),acc(p['indices']).reshape(-1,3).astype(int)) for m in j['meshes'] for p in m['primitives']]
def normalen(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,F[:,k],n)
    return ein(N)
def schweissen(V,F,g=2e4):
    _,i,k=np.unique((V*g).round().astype(np.int64),axis=0,return_index=True,return_inverse=True);V=V[i];F=k.ravel()[F];return V,F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
def teile(V,F,st=.6):
    """jedes Dreieck vierteln, neue Punkte zur Rundung hin verschieben"""
    N=normalen(V,F);E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);U,k=np.unique(E,axis=0,return_inverse=True);k=k.ravel()+len(V);n=len(F);a,b=U[:,0],U[:,1];mid=(V[a]+V[b])/2
    pr=lambda i:mid-((mid-V[i])*N[i]).sum(1,keepdims=True)*N[i];ok=((N[a]*N[b]).sum(1)>.1)[:,None]*st;P=mid*(1-ok)+(pr(a)+pr(b))/2*ok
    ab,bc,ca=k[:n],k[n:2*n],k[2*n:];a,b,c=F.T;return np.concatenate([V,P]),np.concatenate([np.stack(q,1) for q in((a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca))])
def nachbarn(F,n):
    E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0);G=sp.coo_matrix((np.ones(2*len(E)),(np.r_[E[:,0],E[:,1]],np.r_[E[:,1],E[:,0]])),(n,n)).tocsr();return sp.diags(1/np.maximum(np.asarray(G.sum(1)).ravel(),1))@G
def glatt(V,F,n=2,a=.4,b=-.42,fest=None):
    G=nachbarn(F,len(V));w=1 if fest is None else np.asarray(fest)[:,None]
    for _ in range(n):
        for q in(a,b):V=V+q*(G@V-V)*w
    return V
NPK=os.environ.get('NPK','.')
def mso(V,F,N,ziel,feh=.05,gew=.5,tmp='/tmp/mso'):
    """vereinfachen mit meshoptimizer: behält vorhandene Eckpunkte. Rückgabe: Nummern der Eckpunkte, neue Dreiecke"""
    open(tmp+'.a','wb').write(struct.pack('<II',len(V),len(F))+V.astype(np.float32).tobytes()+N.astype(np.float32).tobytes()+F.astype(np.uint32).tobytes())
    js="""import fs from 'fs';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;const [,i,o,z,e,w]=process.argv,b=fs.readFileSync(i),h=new Uint32Array(b.buffer,b.byteOffset,2),nv=h[0],nt=h[1],T=(C,p,n)=>new C(b.buffer.slice(b.byteOffset+p,b.byteOffset+p+n*4)),g=+w,r=S.simplifyWithAttributes(T(Uint32Array,8+nv*24,nt*3),T(Float32Array,8,nv*3),3,T(Float32Array,8+nv*12,nv*3),3,[g,g,g],null,(+z)*3,+e,[]);fs.writeFileSync(o,Buffer.from(r[0].buffer,r[0].byteOffset,r[0].byteLength))"""
    r=subprocess.run(['node','--input-type=module','-e',js,tmp+'.a',tmp+'.b',str(ziel),str(feh),str(gew)],capture_output=True,text=True,cwd=NPK)
    if r.returncode:raise RuntimeError(r.stderr[-600:])
    i=np.fromfile(tmp+'.b',np.uint32).reshape(-1,3).astype(int);u,k=np.unique(i,return_inverse=True);return u,k.reshape(-1,3)
# ---------- Abstandsfelder ----------
class Feld:
    """Abstand zu einem Netz, f<0 innen: Punkte dicht auf den Dreiecken, gewichtetes Mittel der Ebenen-Abstände (glättet)"""
    def __init__(s,V,F,h=.02,sig=.03,k=10):
        n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);l=np.linalg.norm(n,axis=1);ok=l>1e-12;F=F[ok];n=n[ok]/l[ok][:,None];l=l[ok]/2;VN=np.zeros_like(V)
        for q in range(3):np.add.at(VN,F[:,q],n*l[:,None])
        VN=ein(VN);m=np.clip(np.ceil(l/(h*h*.5)).astype(int),1,400);i=np.repeat(np.arange(len(F)),m);r=np.random.default_rng(1);a,b=r.random(len(i)),r.random(len(i));w=a+b>1;a[w],b[w]=1-a[w],1-b[w];g=lambda X:X[F[i,0]]*(1-a-b)[:,None]+X[F[i,1]]*a[:,None]+X[F[i,2]]*b[:,None]
        u=np.unique(F);s.P=np.concatenate([g(V),V[u]]);s.N=ein(np.concatenate([g(VN)+n[i]*.35,VN[u]]));s.T=cKDTree(s.P);s.sig=sig;s.k=k
    def __call__(s,p):
        d,i=s.T.query(p,k=s.k,workers=3);w=np.exp(-(d*d-d[:,:1]**2)/(s.sig**2+.25*d[:,:1]**2));e=((p[:,None]-s.P[i])*s.N[i]).sum(-1);f=(w*e).sum(1)/w.sum(1);g=d[:,0];return np.where(g>3*s.sig,np.sign(f)*np.maximum(abs(f),g*.8),f)
def ellip(p,c,r,R=None):
    q=p-np.asarray(c,float);q=q if R is None else q@R;r=np.asarray(r,float);k0=np.linalg.norm(q/r,axis=1);k1=np.linalg.norm(q/(r*r),axis=1);return k0*(k0-1)/np.maximum(k1,1e-9)
def kapsel(p,a,b,ra,rb=None):
    a,b=np.asarray(a,float),np.asarray(b,float);rb=ra if rb is None else rb;t=((p-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(p-(a+t[:,None]*(b-a)),axis=1)-(ra+(rb-ra)*t)
def smin(a,b,k):h=np.maximum(k-abs(a-b),0)/k;return np.minimum(a,b)-h*h*k*.25
def smax(a,b,k):return -smin(-a,-b,k)
def netz(f,lo,hi,h,grob=4,rand=1.8):
    """Oberfläche f=0 als Netz (surface nets); erst grob prüfen, dann nur nahe der Oberfläche fein rechnen"""
    lo,hi=np.array(lo,float),np.array(hi,float);H=h*grob;n=np.ceil((hi-lo)/H).astype(int);ax=[lo[i]+(np.arange(n[i])+.5)*H for i in range(3)];G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);g=f(G);nah=(abs(g)<H*rand).reshape(n);rep=lambda a:np.repeat(np.repeat(np.repeat(a,grob,0),grob,1),grob,2)
    X=rep((np.sign(g)*H).reshape(n).astype(np.float32));I=np.argwhere(rep(nah));P=lo+(I+.5)*h;X[tuple(I.T)]=np.concatenate([f(P[i:i+400000]) for i in range(0,len(P),400000)]);return nets(X,lo+.5*h,h)
def nets(X,o,h):
    s=X<0;n=np.array(X.shape);ecken=[(i,j,k) for i in(0,1) for j in(0,1) for k in(0,1)];S=sum(s[tuple(slice(e[q],n[q]-1+e[q]) for q in range(3))].astype(int) for e in ecken);akt=(S>0)&(S<8);idx=-np.ones(n-1,int);I=np.argwhere(akt);idx[tuple(I.T)]=np.arange(len(I));P=np.zeros((len(I),3));C=np.zeros(len(I))
    for a in ecken:
        for q in range(3):
            if a[q]:continue
            b=list(a);b[q]=1;va=X[tuple((I+a).T)];vb=X[tuple((I+b).T)];k=(va<0)!=(vb<0);t=va[k]/(va[k]-vb[k]);p=np.tile(np.array(a,float),(k.sum(),1));p[:,q]=t;P[k]+=p;C[k]+=1
    P=(I+P/C[:,None])*h+o;F=[]
    for q in range(3):
        u,v=(q+1)%3,(q+2)%3;sa=[slice(None)]*3;sb=[slice(None)]*3;sa[q]=slice(0,-1);sb[q]=slice(1,None);E=np.argwhere(s[tuple(sa)]!=s[tuple(sb)]);E=E[(E[:,u]>0)&(E[:,v]>0)&(E[:,u]<n[u]-1)&(E[:,v]<n[v]-1)];d=s[tuple(E.T)]
        def z(du,dv):e=E.copy();e[:,u]-=du;e[:,v]-=dv;return idx[tuple(e.T)]
        a,b,c,e=z(1,1),z(0,1),z(0,0),z(1,0);Q=np.where(d[:,None],np.stack([a,b,c,e],1),np.stack([e,c,b,a],1));F+=[Q[:,[0,1,2]],Q[:,[0,2,3]]]
    F=np.concatenate(F);return P,F[(F>=0).all(1)]
# ---------- Knochen ----------
def dseg(P,a,b):t=((P-a)@(b-a)/((b-a)@(b-a))).clip(0,1);return np.linalg.norm(P-(a+t[:,None]*(b-a)),axis=1)
def waerme(V,F,K,c=1.,dmin=.05):
    """Haut-Gewichte: Wärme fliesst von jedem Knochen über die Oberfläche (Baran/Popović). K = [(name,a,b,dicke)]"""
    n=len(V);I=[];J=[];W=[]
    for a,b,d in((0,1,2),(1,2,0),(2,0,1)):
        x=V[F[:,a]]-V[F[:,d]];y=V[F[:,b]]-V[F[:,d]];q=.5*((x*y).sum(1)/np.maximum(np.linalg.norm(np.cross(x,y),axis=1),1e-9)).clip(-5,20);I+=[F[:,a],F[:,b]];J+=[F[:,b],F[:,a]];W+=[q,q]
    L=sp.coo_matrix((np.concatenate(W),(np.concatenate(I),np.concatenate(J))),(n,n)).tocsr();L=L-sp.diags(np.asarray(L.sum(1)).ravel());ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)/6;m=np.zeros(n)
    for k in range(3):np.add.at(m,F[:,k],ar)
    d=np.stack([dseg(V,k[1],k[2]) for k in K],1);nb=(d/np.array([k[3] for k in K])).argmin(1);H=c/np.maximum(d[np.arange(n),nb],dmin)**2;s=sl.splu((-L+sp.diags(m*H+1e-9)).tocsc());P=np.zeros((n,len(K)));P[np.arange(n),nb]=1
    Wt=np.stack([s.solve(m*H*P[:,j]) for j in range(len(K))],1).clip(0,None);return Wt/np.maximum(Wt.sum(1,keepdims=True),1e-9)
def rahmen(a,b,s):y=ein(b-a);x=ein(s-(s@y)*y);return np.stack([x,y,np.cross(x,y)],1)
def umstellen(V,W,K,Q,Z,S):
    """Haltung ändern: Knochen k von Q[a]→Q[b] nach Z[a]→Z[b] (S = Massstab), Haut folgt den Gewichten"""
    o=np.zeros_like(V);X=A(1,0,0)
    for j,(a,b,r) in enumerate(K):
        R=rahmen(Z[a],Z[b],X)@rahmen(Q[a],Q[b],X).T;y=ein(Z[b]-Z[a]);l=np.linalg.norm(Z[b]-Z[a])/np.linalg.norm(Q[b]-Q[a]);p=(V-Q[a])@R.T*S;o+=W[:,j:j+1]*(p+np.outer((p@y)*(l/S-1),y)+Z[a])
    return o
# ---------- Haut, Riemen, Tücher, Haare ----------
class Haut:
    """fertige Oberfläche zum Auflegen: auf(p,ab) = Fusspunkt + Abstand, gew(p) = Haut-Gewichte dort"""
    def __init__(s,V,N,W):s.V,s.N,s.W=V,N,W;s.T=cKDTree(V)
    def auf(s,p,ab=0,k=8):
        p=np.asarray(p,float);d,i=s.T.query(p,k=k);w=1/np.maximum(d,1e-4)**2;w=(w/w.sum(-1,keepdims=True))[...,None];q=(s.V[i]*w).sum(-2);n=ein((s.N[i]*w).sum(-2));return p-((p-q)*n).sum(-1,keepdims=True)*n+n*np.asarray(ab,float)[...,None],n
    def gew(s,p,k=12):d,i=s.T.query(p,k=k);w=1/np.maximum(d,.01);w/=w.sum(-1,keepdims=True);return (s.W[i]*w[...,None]).sum(-2)
    def schnitt(s,o,n,ok=None,m=28,br=.02):
        """geschlossener Umriss der Haut in der Ebene durch o mit Normale n"""
        n=ein(A(*n));k=abs((s.V-o)@n)<br
        if ok is not None:k&=ok(s.V)
        P=s.V[k];c=P.mean(0);x=ein(np.cross(n,A(1,0,0) if abs(n[0])<.9 else A(0,1,0)));y=np.cross(n,x);w=np.arctan2((P-c)@y,(P-c)@x);r=np.hypot((P-c)@y,(P-c)@x);t=(np.arange(m)+.5)/m*2*np.pi-np.pi;R=np.array([r[abs((w-a+np.pi)%(2*np.pi)-np.pi)<.22].max(initial=0) for a in t]);R=nd.gaussian_filter1d(R,.8,mode='wrap');return c+np.outer(R*np.cos(t),x)+np.outer(R*np.sin(t),y)
def kurve(P,n,zu=False):
    """glatte Kurve durch Stützpunkte, n+1 gleich weit entfernte Punkte"""
    P=np.asarray(P,float);Q=np.concatenate([P[-1:],P,P[:2]]) if zu else np.concatenate([2*P[:1]-P[1:2],P,2*P[-1:]-P[-2:-1]]);o=[]
    for i in range(len(Q)-3):
        a,b,c,d=Q[i:i+4];t=np.linspace(0,1,16,endpoint=False)[:,None];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o=np.concatenate(o+[P[:1] if zu else P[-1:]]);l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(o,axis=0),axis=1))];s=np.linspace(0,l[-1],n+1);return np.stack([np.interp(s,l,o[:,k]) for k in range(3)],1)
class Teil:
    """Sammelt Dreiecke eines Materials"""
    def __init__(s,mat):s.mat=mat;s.L=[]
    def __bool__(s):return bool(s.L)
    def add(s,V,N,U,F,W,C=None):
        V,N,U,F=np.asarray(V,float),np.asarray(N,float),np.asarray(U,float),np.asarray(F,int);x=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);k=(x*N[F].sum(1)).sum(1)<0;F=F.copy();F[k]=F[k][:,[0,2,1]];s.L.append((V,ein(N),U,F,W,np.tile(A(0,0,1,0),(len(V),1)) if C is None else np.asarray(C,float)))
    def fertig(s):
        o=0;R=[[],[],[],[],[],[]]
        for V,N,U,F,W,C in s.L:
            for r,x in zip(R,(V,N,U,F+o,W,C)):r.append(x)
            o+=len(V)
        return [np.concatenate(r) for r in R]
def gitter(m,n):
    """Dreiecke eines Gitters mit m×n Punkten"""
    i=(np.arange(m-1)[:,None]*n+np.arange(n-1)).ravel();return np.concatenate([np.stack([i,i+1,i+n+1],1),np.stack([i,i+n+1,i+n],1)])
def flaeche_normalen(P):
    """Normalen eines Punktgitters (m,n,3)"""
    a=np.gradient(P,axis=0);b=np.gradient(P,axis=1);return ein(np.cross(a,b))
def farbe(n,b,r=0,g=0,a=0):q=np.zeros((n,4));q[:,0]=r;q[:,1]=g;q[:,2]=b;q[:,3]=a;return q
def band(T,H,pts,br,v,n=8,ab=.02,dick=.022,zu=False,ut=1.2,lose=False,ton=1.,u0=0,gew=None):
    """Riemen auf der Haut: pts = Stützpunkte, br = Breite, v = (oben,unten) im Bogen, ab = Abstand der Oberseite, ut = Bogenbreiten je Einheit"""
    P=kurve(pts,n,zu);Q,N=(P,H.auf(P)[1]) if lose else H.auf(P,np.full(n+1,ab));t=ein(np.gradient(Q,axis=0))
    if zu:t[0]=t[-1]=ein(Q[1]-Q[-2])
    b=ein(np.cross(t,N));N=ein(np.cross(b,t));w=np.broadcast_to(np.asarray(br,float),(n+1,))[:,None]/2;l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]*ut+u0
    S=[(-1,-dick,-.8),(-.86,0,-.35),(.86,0,.35),(1,-dick,.8)];V=np.stack([Q+b*w*x+N*y for x,y,_ in S],1);Nn=np.stack([ein(N+b*z) for *_,z in S],1);vv=[v[0]+(v[1]-v[0])*(x+1)/2 for x in(-1,-.86,.86,1)];U=np.stack([np.stack([l,np.full(n+1,q)],1) for q in vv],1)
    W=np.repeat((H.gew(Q) if gew is None else gew),4,0);C=farbe((n+1)*4,ton);C[::4,2]*=.6;C[3::4,2]*=.6;T.add(V.reshape(-1,3),Nn.reshape(-1,3),U.reshape(-1,2),gitter(n+1,4),W,C);return Q
def rohr(T,pts,r,v,W,n=6,k=6,ut=1.2,ton=1.,deckel=True):
    """Rohr entlang einer Kurve (Ringe, Gebiss, Mantelsack); W = Gewicht je Punkt oder eines für alle"""
    P=np.asarray(pts,float);m=len(P);t=ein(np.gradient(P,axis=0));h=A(0,1,0) if abs(t[:,1]).mean()<.8 else A(0,0,1);x=ein(np.cross(t,h));y=np.cross(x,t);w=np.linspace(0,2*np.pi,k+1);r=np.broadcast_to(np.asarray(r,float),(m,));d=x[:,None]*np.cos(w)[None,:,None]+y[:,None]*np.sin(w)[None,:,None];V=P[:,None]+d*r[:,None,None]
    l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]*ut;U=np.stack([np.repeat(l[:,None],k+1,1),np.tile(v[0]+(v[1]-v[0])*w/(2*np.pi),(m,1))],-1);W=np.asarray(W);W=np.tile(W,(m,1)) if W.ndim==1 else W;T.add(V.reshape(-1,3),d.reshape(-1,3),U.reshape(-1,2),gitter(m,k+1),np.repeat(W,k+1,0),farbe(m*(k+1),ton))
    if deckel:
        for e,s in((0,-1),(m-1,1)):
            if r[e]>1e-3:T.add(np.concatenate([V[e,:-1],P[e:e+1]]),np.tile(t[e]*s,(k+1,1)),np.concatenate([np.stack([np.cos(w[:-1])*r[e]*ut+.5,np.full(k,(v[0]+v[1])/2)+np.sin(w[:-1])*(v[1]-v[0])*.45],1),[[.5,(v[0]+v[1])/2]]]),[[i,(i+1)%k,k] for i in range(k)],np.tile(W[e],(k+1,1)),farbe(k+1,ton*.85))
def kugel(T,c,r,W,uv,m=5,k=8,ton=1.,R=None):
    """kleine Kugel, Bild von der Seite aufgelegt (uv = Funktion der Richtung)"""
    a=np.linspace(0,np.pi,m+1);b=np.linspace(0,2*np.pi,k+1);d=np.stack([np.outer(np.sin(a),np.cos(b)),np.outer(np.cos(a),np.ones(k+1)),np.outer(np.sin(a),np.sin(b))],-1).reshape(-1,3);T.add(c+(d if R is None else d@R.T)*r,d if R is None else d@R.T,uv(d),gitter(m+1,k+1),np.tile(W,(len(d),1)),farbe(len(d),ton))
def straehne(T,P,N,br,v,W,ton,ut=.9,u0=0,wolb=.35):
    """Haarsträhne: flaches, leicht gewölbtes Band entlang P mit Normalen N und Breiten br"""
    n=len(P);t=ein(np.gradient(P,axis=0));b=ein(np.cross(t,N));N=ein(np.cross(b,t));br=np.asarray(br,float)[:,None]/2;l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]*ut+u0
    V=np.stack([P-b*br,P+N*br*wolb,P+b*br],1);Nn=np.stack([ein(N-b*.7),N,ein(N+b*.7)],1);U=np.stack([np.stack([l,np.full(n,q)],1) for q in(v[0],(v[0]+v[1])/2,v[1])],1);C=farbe(n*3,1.,1);C[:,2]=np.repeat(ton,3);T.add(V.reshape(-1,3),Nn.reshape(-1,3),U.reshape(-1,2),gitter(n,3),np.repeat(W,3,0),C)
# ---------- Muster für Bildbogen ----------
def rausch(h,fx,fy,seed,n=1024):
    """nahtloses Rauschen, fx/fy = feinste Wellen je Bildbreite; Mittel 0, Streuung 1"""
    H=max(h,512);F=np.fft.fft2(np.random.default_rng(seed).normal(size=(H,n)));k=np.exp(-(np.abs(np.fft.fftfreq(n)*n)[None]/fx)**2-(np.abs(np.fft.fftfreq(H)*1024)[:,None]/fy)**2);k[0,0]=0;o=np.real(np.fft.ifft2(F*k))[:h];return (o-o.mean())/(o.std()+1e-9)
def fbm(h,f,seed,n=4,b=1024):return sum(rausch(h,f*2**i,f*2**i,seed+i,b)/1.8**i for i in range(n))/1.6
def lic(D,seed,l=10,korn=1.):
    """Haare: Rauschen entlang eines Richtungsfeldes D (h,w,2: dx,dy in Pixeln) verwischen"""
    h,w=D.shape[:2];z=nd.gaussian_filter(np.random.default_rng(seed).normal(size=(h,w)),korn*.6);yy,xx=np.mgrid[0:h,0:w].astype(float);d=D/np.maximum(np.hypot(D[...,0],D[...,1]),1e-6)[...,None];o=z.copy()
    for s in(1,-1):
        x,y=xx.copy(),yy.copy()
        for i in range(l):
            iy,ix=np.clip(y.round().astype(int),0,h-1),x.round().astype(int)%w;v=d[iy,ix];x+=s*v[...,0];y+=s*v[...,1];o+=nd.map_coordinates(z,[y%h,x%w],order=1,mode='wrap')
    return (o-o.mean())/o.std()
def male_seite(V,F,Q,g,Z,Y):
    """Eckpunkt-Werte Q (n,k) von der linken Seite (+X) auf ein Bild (h,w) malen: Spalte = z, Zeile = y (oben = gross). Rückgabe Bild (h,w,k), Tiefe x"""
    h,w=g;x=(V[:,2]-Z[0])/(Z[1]-Z[0])*w;y=(1-(V[:,1]-Y[0])/(Y[1]-Y[0]))*h;B=np.zeros((h,w,Q.shape[1]));T=np.full((h,w),-1e9);ob=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])[:,0]>0
    for f in F[ob]:
        X,Yq=x[f],y[f];x0,x1,y0,y1=max(0,int(X.min())),min(w-1,int(X.max())+1),max(0,int(Yq.min())),min(h-1,int(Yq.max())+1)
        if x1<x0 or y1<y0:continue
        a=(X[1]-X[0])*(Yq[2]-Yq[0])-(X[2]-X[0])*(Yq[1]-Yq[0])
        if abs(a)<1e-9:continue
        yy,xx=np.mgrid[y0:y1+1,x0:x1+1]+.5;w1=((X[2]-X[1])*(yy-Yq[1])-(xx-X[1])*(Yq[2]-Yq[1]))/a;w2=((X[0]-X[2])*(yy-Yq[2])-(xx-X[2])*(Yq[0]-Yq[2]))/a;w3=1-w1-w2;k=(w1>=-.01)&(w2>=-.01)&(w3>=-.01);t=w1*V[f[0],0]+w2*V[f[1],0]+w3*V[f[2],0];s=T[y0:y1+1,x0:x1+1];k&=t>s
        if k.any():s[k]=t[k];B[y0:y1+1,x0:x1+1][k]=(w1[...,None]*Q[f[0]]+w2[...,None]*Q[f[1]]+w3[...,None]*Q[f[2]])[k]
    return B,T
def relief(h,k=1.):
    """Höhenbild → Normalenbild (0..1)"""
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/2;dy=np.gradient(h,axis=0);n=ein(np.stack([-dx*k,dy*k,np.ones_like(dx)],-1));return n*.5+.5
def hexf(s):n=int(s[1:],16);return A(n>>16&255,n>>8&255,n&255)/255
def misch(a,b,t):t=np.clip(t,0,1);t=t[...,None] if np.ndim(t)<3 else t;return a*(1-t)+b*t
# ---------- GLB ----------
def schreibe(ziel,glb,teile,clips,bild,extra=None):
    """glb = Vorlage (Klasse Glb: Knoten, Haut, Bewegungen); teile = [(knotenname,[Teil…])]; clips = Namen der behaltenen Bewegungen; bild = 'tex/name' (.webp und _n.webp)"""
    J=json.loads(json.dumps(glb.j));b=bytearray();views=[];accs=[]
    def acc(a,ty,mm=False,norm=False,target=None):
        a=np.ascontiguousarray(a)
        while len(b)%4:b.append(0)
        v={'buffer':0,'byteOffset':len(b),'byteLength':a.nbytes}
        if target:v['target']=target
        views.append(v);b.extend(a.tobytes());x={'bufferView':len(views)-1,'componentType':{'float32':5126,'uint16':5123,'uint8':5121,'uint32':5125,'int8':5120}[str(a.dtype)],'count':len(a),'type':ty}
        if norm:x['normalized']=True
        if mm:x['min']=a.reshape(len(a),-1).min(0).tolist();x['max']=a.reshape(len(a),-1).max(0).tolist()
        accs.append(x);return len(accs)-1
    alt={}
    def copy(i,mm=False):
        if i not in alt:alt[i]=acc(glb.acc(i).copy(),J['accessors'][i]['type'],mm)
        return alt[i]
    i0=next(i for i,n in enumerate(J['nodes']) if 'skin' in n);M=glb.glob()[i0];Mi=np.linalg.inv(M);sk=J['skins'][J['nodes'][i0]['skin']];sk['inverseBindMatrices']=copy(sk['inverseBindMatrices']);an={}
    for a in J['animations']:an.setdefault(a['name'].split('|')[-1],a)
    out=[]
    for c in clips:
        a=an[c];a['name']=c
        for s in a['samplers']:s['input']=copy(s['input'],True);s['output']=copy(s['output'])
        out.append(a)
    J['animations']=out;mats=[];me=[];eltern=next((n for n in J['nodes'] if i0 in n.get('children',[])),None);wurzel=J['scenes'][J.get('scene',0)]['nodes']
    def mat(n):
        if n not in mats:mats.append(n)
        return mats.index(n)
    kn=J['nodes'][i0];erst=True;zahl=0
    for name,L in teile:
        pr=[]
        for t in L:
            if not t:continue
            V,N,U,F,W,C=t.fertig();o=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,o,1);w/=np.maximum(w.sum(1,keepdims=True),1e-9);lv=(Mi[:3,:3]@V.T).T+Mi[:3,3];ln=ein((M[:3,:3].T@N.T).T);wq=np.round(w*255).astype(int);wq[:,0]+=255-wq.sum(1);zahl+=len(F)
            pr.append({'attributes':{'POSITION':acc(lv.astype(np.float32),'VEC3',True,target=34962),'NORMAL':acc(ln.astype(np.float32),'VEC3',target=34962),'TEXCOORD_0':acc(U.astype(np.float32),'VEC2',target=34962),'COLOR_0':acc(np.round(C.clip(0,1)*255).astype(np.uint8),'VEC4',norm=True,target=34962),'JOINTS_0':acc(o.astype(np.uint8),'VEC4',target=34962),'WEIGHTS_0':acc(wq.astype(np.uint8),'VEC4',norm=True,target=34962)},'indices':acc(F.ravel().astype(np.uint16 if len(V)<65536 else np.uint32),'SCALAR',target=34963),'material':mat(t.mat)})
        if not pr:continue
        me.append({'name':name,'primitives':pr})
        if erst:kn['mesh']=0;kn['name']=name;erst=False
        else:
            n=dict(kn);n['mesh']=len(me)-1;n['name']=name;n.pop('children',None);J['nodes'].append(n);(eltern['children'] if eltern else wurzel).append(len(J['nodes'])-1)
    J['meshes']=me;J['materials']=[{'name':n,'doubleSided':True,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.7},'normalTexture':{'index':1}} for n in mats];J['images']=[{'uri':bild+'.webp','mimeType':'image/webp'},{'uri':bild+'_n.webp','mimeType':'image/webp'}];J['samplers']=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}];J['textures']=[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}} for i in(0,1)]
    J['extensionsUsed']=J['extensionsRequired']=['EXT_texture_webp'];J['accessors']=accs;J['bufferViews']=views;J.pop('cameras',None);J['asset']={'version':'2.0','generator':'epochenkrieg tools/figuren'}
    while len(b)%4:b.append(0)
    J['buffers']=[{'byteLength':len(b)}];js=json.dumps(J,separators=(',',':')).encode();js+=b' '*(-len(js)%4);open(ziel,'wb').write(b'glTF'+struct.pack('<II',2,28+len(js)+len(b))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(b),0x004E4942)+bytes(b));print(os.path.basename(ziel),zahl,'Dreiecke',(28+len(js)+len(b))//1024,'KB')
