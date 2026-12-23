"""Tiger und Saebelzahntiger aus dem animierten Wolf (Quaternius, CC0) formen.
Aufruf: python3 katze.py WOLF_UNKOMPRIMIERT.glb ZIELORDNER   -> tiger.glb, saebelzahn.glb (danach mit bewklein.mjs verkleinern)
Formt das Netz in der Ruhelage um (kurze Schnauze, runde Ohren, Tatzen, duenner Schwanz), rundet es ab, legt Seiten-UV an und malt das Fell als Bild."""
import sys,os,io,json,struct,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from glb import Glb
from PIL import Image
g=Glb(sys.argv[1]);Z=sys.argv[2];j0=json.dumps(g.j);i0=next(i for i,n in enumerate(g.nodes) if 'skin' in n);M=g.glob()[i0];Mi=np.linalg.inv(M);me=g.j['meshes'][g.nodes[i0]['mesh']]
B={g.nodes[i]['name']:(M@m)[:3,3] for i,m in g.bind().items()};JN=[g.nodes[i]['name'] for i in g.j['skins'][0]['joints']]
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def lies():
    V=[];F=[];Jn=[];Wt=[];T=[];o=0
    for p in me['primitives']:
        a=p['attributes'];v=g.acc(a['POSITION']).astype(float);V.append((M[:3,:3]@v.T).T+M[:3,3]);f=g.acc(p['indices'])[:,0].reshape(-1,3).astype(int)+o;F.append(f);T+=[g.j['materials'][p['material']]['name']]*len(f)
        w=g.acc(a['WEIGHTS_0']).astype(float);Jn.append(g.acc(a['JOINTS_0']).astype(int));Wt.append(w/w.sum(1,keepdims=True));o+=len(v)
    V,F,Jn,Wt=np.concatenate(V),np.concatenate(F),np.concatenate(Jn),np.concatenate(Wt)
    W=np.zeros((len(V),len(JN)));np.add.at(W,(np.arange(len(V))[:,None].repeat(4,1),Jn),Wt)
    _,i,k=np.unique((V*2000).round().astype(int),axis=0,return_index=True,return_inverse=True);k=k.ravel();return V[i],k[F],W[i],np.array(T)
def forme(V,sz,W):
    V=V.copy();ew=W[:,[i for i,n in enumerate(JN) if n.startswith('Ear')]].sum(1).clip(0,1)[:,None]
    for q in(1,-1):b=B['Ear1.L' if q>0 else 'Ear1.R'];d=V-b;d=d*[.95,.5,.75];V=np.where((ew>.02)&(V[:,:1]*q>0),V*(1-ew)+(b+d+[.02*q,.0,-.05])*ew,V)
    V=V.copy();x,y,z=V.T;s=np.sign(x);tz=np.array([B['Tail%d'%i] for i in range(1,9)]);
    t=sm(-.95,-1.35,z);yc=np.interp(-z,-tz[:,2],tz[:,1]);d=(.42 if not sz else .55);x=x*(1-t*(1-d));y=yc+(y-yc)*(1-t*(1-d))
    if sz:z=np.where(z<-.95,-.95+(z+.95)*.32,z)
    k=sm(1.55,1.9,z)*sm(1.75,1.95,y);e=0*k
    y=2.18+(y-2.18)*(1+.10*k);x=x*(1+.24*k*(1-e*.6));m=sm(2.0,2.14,z)*k;z=np.where(z>2.04,2.04+(z-2.04)*(1-.42*k),z);x=x*(1+.38*m);y=y-(.05*m)
    b=sm(.95,1.35,y)*(1-k)*(1-t);x=x*(1+(.17 if not sz else .24)*b);vo=sm(.3,1.2,z)*b;x=x*(1+(.10 if not sz else .20)*vo);y=y+(.05 if not sz else .14)*vo*sm(1.5,2.,y)
    l=1-sm(1.0,1.35,y);ax=.335*s;x=ax+(x-ax)*(1+.42*l);pf=1-sm(.12,.3,y);fz=np.where(z>.2,1.17,-.86);z=fz+(z-fz)*(1+.32*pf);x=ax*1.06+(x-ax)*(1+.18*pf)
    return np.stack([x,y,z],1)
def normalen(V,F):
    n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);N=np.zeros_like(V)
    for k in range(3):np.add.at(N,F[:,k],n)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
def glatt(V,F,n=2,a=.35):
    E=np.unique(np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1),axis=0)
    for _ in range(n):
        for q in(a,-a*1.03):S=np.zeros_like(V);c=np.zeros(len(V));np.add.at(S,E[:,0],V[E[:,1]]);np.add.at(S,E[:,1],V[E[:,0]]);np.add.at(c,E[:,0],1);np.add.at(c,E[:,1],1);V=V+q*(S/c[:,None]-V)
    return V
def teile(V,F,W,T):
    N=normalen(V,F);E=np.sort(np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]),1);U,k=np.unique(E,axis=0,return_inverse=True);k=k.ravel()+len(V);n=len(F);A,Bq=U[:,0],U[:,1];mid=(V[A]+V[Bq])/2
    pr=lambda i:mid-((mid-V[i])*N[i]).sum(1,keepdims=True)*N[i];ok=((N[A]*N[Bq]).sum(1)>.1)[:,None]*.6;P=mid*(1-ok)+(pr(A)+pr(Bq))/2*ok
    ab,bc,ca=k[:n],k[n:2*n],k[2*n:];a,b,c=F.T;return np.concatenate([V,P]),np.concatenate([np.stack(q,1) for q in((a,ab,ca),(ab,b,bc),(ca,bc,c),(ab,bc,ca))]),np.concatenate([W,(W[A]+W[Bq])/2]),np.tile(T,4)
def rausch(n,sy,sx,seed):
    z=np.random.default_rng(seed).normal(size=(n,n));fy=np.fft.fftfreq(n)[:,None]*n;fx=np.fft.fftfreq(n)[None]*n;h=np.real(np.fft.ifft2(np.fft.fft2(z)*np.exp(-((fy/sy)**2+(fx/sx)**2)/2)));return h/h.std()
Z0,Z1,Y1=-3.1,2.6,2.75
def fell(sz):
    n=1024;yy,xx=np.mgrid[0:n,0:n];z=Z0+(xx+.5)/n*(Z1-Z0);y=(1-(yy+.5)/n)*Y1;w1,w2,w3=rausch(n,5,5,1),rausch(n,14,14,2),rausch(n,60,240,3)
    oben=np.array([.80,.38,.10] if not sz else [.62,.44,.25]);hell=np.array([.93,.88,.78] if not sz else [.80,.69,.52]);dunkel=np.array([.055,.04,.035] if not sz else [.26,.16,.09])
    bauch=1.12+.10*w1*.5+.12*np.cos(z*1.6);h=1-sm(bauch-.12,bauch+.22,y);bein=(1-sm(.95,1.3,y));h=h*sm(.82,1.02,y)+(1-sm(.82,1.02,y))*(.12+.06*w1.clip(-1,1)+.5*(1-sm(.1,.35,y)));ge=sm(2.02,2.12,z)*(1-sm(2.02,2.24,y))*sm(1.5,1.7,y);h=np.maximum(h,ge)
    br=sm(1.2,1.6,z)*(1-sm(1.55,1.9,y))*sm(.9,1.2,y);h=np.maximum(h,br*.8);C=oben*(1-h[...,None])+hell*h[...,None];C=C*(1-.22*sm(1.7,2.1,y)*(1-sm(1.7,1.9,z)))[...,None]
    if not sz:
        ph=z*2*np.pi/.265+w1*1.0+np.sin(y*3.1+w2*.5)*.8;br_=.30+.22*w2.clip(-1.5,1.5)*.5;s=sm(1-br_-.12,1-br_+.12,(np.sin(ph)+1)/2);s*=sm(1.0,1.3,y+.10*w2)*(1-sm(1.72,1.9,z)*.0);kopf=sm(1.7,1.85,z)
        ks=sm(.62,.8,(np.sin(z*2*np.pi/.115+y*7+w1*.8)+1)/2)*kopf*(1-ge)*sm(2.05,2.2,y);s=s*(1-kopf)+ks
        ls=sm(.66,.84,(np.sin(y*2*np.pi/.20+w1*.9+z*1.5)+1)/2)*bein*sm(.12,.3,y)*(.55+.45*np.sin(z*9+w2));s=np.maximum(s,ls.clip(0,1));sw=1-sm(-1.3,-1.05,z);s=s*(1-sw)+sw*sm(.5,.68,(np.sin(z*2*np.pi/.24+w1*.4)+1)/2);s=np.maximum(s,1-sm(-2.85,-2.7,z))
    else:
        s=.55*sm(1.0,1.5,w2)*sm(1.1,1.5,y)*(1-sm(1.6,1.8,z));s=np.maximum(s,.5*sm(.9,1.4,(np.sin(z*2*np.pi/.33+w1)+w1*.5))*sm(1.4,1.9,y)*(z<1.6))
    C=C*(1-s[...,None])+dunkel*s[...,None];C=C*(1+.10*w3+.05*rausch(n,200,200,5))[...,None];return Image.fromarray((np.clip(C,0,1)**(1/1.0)*255).astype(np.uint8))
def gesicht(sz):
    n=512;yy,xx=np.mgrid[0:n,0:n];x=((xx+.5)/n-.5)*1.3;y=2.8-(yy+.5)/n*1.1;ax=abs(x);w1,w2=rausch(n,6,6,8),rausch(n,14,14,9);ax=ax+.006*w1
    oben=np.array([.80,.38,.10] if not sz else [.62,.44,.25]);hell=np.array([.93,.88,.78] if not sz else [.84,.74,.58]);dunkel=np.array([.055,.04,.035] if not sz else [.26,.16,.09]);G=lambda a,b,c,d:np.exp(-((a/c)**2+(b/d)**2))
    h=np.maximum.reduce([1-sm(1.98,2.16,y+.05*w1*.3),G(ax-.24,y-2.36,.085,.05),G(ax-.36,y-2.10,.10,.10)]);h=h*(1-G(ax,y-2.2,.07,.14));C=oben*(1-h[...,None])+hell*h[...,None]
    if not sz:
        st=sm(.45,.62,np.sin((y+.35*ax)*2*np.pi/.085+w2*.5))*sm(2.36,2.42,y)*(1-sm(.20,.34,ax));bk=sm(.35,.6,np.sin((ax*1.1-(y-2.1)*.35)*2*np.pi/.10+w2*.5))*sm(.30,.36,ax)*sm(1.9,2.0,y)*(1-sm(2.42,2.5,y));s=np.maximum(st,bk*.9)
    else:s=.35*sm(.9,1.4,w2)*sm(2.3,2.4,y)
    ex,ey=ax-.255,y-2.245;schr=ey-.25*ex;au=1-sm(.85,1.1,np.hypot(ex/.062,schr/.036));rand=(1-sm(.9,1.15,np.hypot(ex/.092,schr/.060)))+.8*G(ax-.17,y-2.18,.03,.05);s=np.maximum(s,rand.clip(0,1));C=C*(1-s[...,None])+dunkel*s[...,None]
    C=C*(1-au[...,None])+np.array([.85,.60,.10])*au[...,None];pu=1-sm(.8,1.2,np.hypot(ex/.022,schr/.026));C=C*(1-pu[...,None]);gl=1-sm(.7,1.2,np.hypot((x-np.sign(x)*.255+.014)/.011,(schr-.014)/.010));C=C+gl[...,None]*.9
    ma=.8*G(ax,y-1.985,.012,.05)+.7*G(ax-.09,y-1.925+.3*ax,.07,.012);C=C*(1-ma.clip(0,1)[...,None])+dunkel*ma.clip(0,1)[...,None];C=C*(1+.05*rausch(n,120,120,5))[...,None];return Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8))
def bogen(sz):
    i=Image.new('RGB',(1024,1536));i.paste(fell(sz),(0,0));q=gesicht(sz);i.paste(q,(0,1024));return i
def zaehne(V,F,W,T):
    hd=JN.index('Head')
    for s in(1,-1):
        o=len(V);r=8;R=[];top=np.array([.125*s,2.03,2.20]);L=.46
        for q,rad in((0,.052),(.35,.046),(.7,.028)):
            c=top+[0,-L*q,-.10*q*q];R+=[c+[np.cos(a)*rad*.7,0,np.sin(a)*rad] for a in np.arange(r)/r*2*np.pi]
        R.append(top+[0,-L,-.10]);f=[]
        for k in range(2):
            for i in range(r):a,b=o+k*r+i,o+k*r+(i+1)%r;f+=[(a,b,b+r),(a,b+r,a+r)]
        f+=[(o+2*r+i,o+2*r+(i+1)%r,o+3*r) for i in range(r)];w=np.zeros((len(R),len(JN)));w[:,hd]=1
        V=np.concatenate([V,np.array(R)]);F=np.concatenate([F,np.array(f)]);W=np.concatenate([W,w]);T=np.concatenate([T,['Zahn']*len(f)])
    return V,F,W,T
for name,sz in(('tiger',0),('saebelzahn',1)):
    V,F,W,T=lies();V=forme(V,sz,W);G_=glatt(V,F,2);Vm=np.where(V[:,:1]>0,1,-1)*[1,0,0]*abs(V[np.unique(F[T=='Eyes_Black'])][:,0]).mean()+[0,1,1]*V[np.unique(F[T=='Eyes_Black'])].mean(0);h=np.zeros(len(V),bool);h[F[np.isin(T,('Eyes_Black',))].ravel()]=1;V=np.where(h[:,None],(V-Vm)*1.35+Vm*[1.07,1,1]+[0,.0,.03],G_);V,F,W,T=teile(V,F,W,T)
    if sz:V,F,W,T=zaehne(V,F,W,T)
    N=normalen(V,F);gm=(N[F].mean(1)[:,2]>.50)&(V[F].mean(1)[:,2]>1.95)&(V[F].mean(1)[:,1]>1.75)&np.isin(T,('Main','Main_Light'));T=np.where(gm,'Gesicht',T);J=json.loads(j0);bin_=bytearray(g.b);
    while len(bin_)%4:bin_.append(0)
    def acc(a,ty,mm=False):
        a=np.ascontiguousarray(a);
        while len(bin_)%4:bin_.append(0)
        J['bufferViews'].append({'buffer':0,'byteOffset':len(bin_),'byteLength':a.nbytes});bin_.extend(a.tobytes());x={'bufferView':len(J['bufferViews'])-1,'componentType':{'float32':5126,'uint16':5123,'uint8':5121}[str(a.dtype)],'count':len(a),'type':ty}
        if mm:x['min']=a.min(0).tolist();x['max']=a.max(0).tolist()
        J['accessors'].append(x);return len(J['accessors'])-1
    im=io.BytesIO();bogen(sz).save(im,'JPEG',quality=88);
    while len(bin_)%4:bin_.append(0)
    J['bufferViews'].append({'buffer':0,'byteOffset':len(bin_),'byteLength':len(im.getvalue())});bin_.extend(im.getvalue());J['images']=[{'bufferView':len(J['bufferViews'])-1,'mimeType':'image/jpeg'}];J['samplers']=[{'magFilter':9729,'minFilter':9987}];J['textures']=[{'source':0,'sampler':0}]
    pb=lambda c,r=.9:{'baseColorFactor':c+[1],'metallicFactor':0,'roughnessFactor':r}
    J['materials']=[{'name':'skin_fell','pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.85}},{'name':'skin_auge','pbrMetallicRoughness':pb([.015,.012,.008],.15)},{'name':'skin_nase','pbrMetallicRoughness':pb([.10,.035,.03],.5)},{'name':'skin_zahn','pbrMetallicRoughness':pb([.80,.74,.60],.4)}]
    pr=[]
    for mi,ns in enumerate((('Main','Main_Light'),(),('Nose',),('Zahn',),('Gesicht',))):
        f=F[np.isin(T,ns)]
        if not len(f):continue
        u,k=np.unique(f,return_inverse=True);v=V[u];o=np.argsort(-W[u],1)[:,:4];w=np.take_along_axis(W[u],o,1);w/=w.sum(1,keepdims=True)
        lv=(Mi[:3,:3]@v.T).T+Mi[:3,3];ln=(M[:3,:3].T@N[u].T).T;ln/=np.linalg.norm(ln,axis=1,keepdims=True)
        pr.append({'attributes':{'POSITION':acc(lv.astype(np.float32),'VEC3',True),'NORMAL':acc(ln.astype(np.float32),'VEC3'),'TEXCOORD_0':acc((np.stack([(v[:,2]-Z0)/(Z1-Z0),(1-v[:,1]/Y1)*2/3],1) if mi<4 else np.stack([(v[:,0]/1.3+.5)/2,2/3+((2.8-v[:,1])/1.1).clip(0,1)/3],1)).astype(np.float32),'VEC2'),'JOINTS_0':acc(o.astype(np.uint16),'VEC4'),'WEIGHTS_0':acc(w.astype(np.float32),'VEC4')},'indices':acc(k.ravel().astype(np.uint16),'SCALAR'),'material':mi if mi<4 else 0})
    J['meshes'][J['nodes'][i0]['mesh']]={'name':name,'primitives':pr};an={}
    for a in J['animations']:an.setdefault(a['name'].split('|')[-1],{**a,'name':a['name'].split('|')[-1]})
    J['animations']=[an[q] for q in('Idle','Idle_2','Walk','Gallop','Attack','Eating','Death') if q in an];J['buffers']=[{'byteLength':len(bin_)}];js=json.dumps(J).encode();js+=b' '*(-len(js)%4)
    while len(bin_)%4:bin_.append(0)
    J['buffers'][0]['byteLength']=len(bin_)
    open(Z+'/'+name+'.glb','wb').write(b'glTF'+struct.pack('<II',2,28+len(js)+len(bin_))+struct.pack('<II',len(js),0x4E4F534A)+js+struct.pack('<II',len(bin_),0x004E4942)+bytes(bin_));print(name,len(V),len(F));bogen(sz).save(Z+'/'+name+'.png')
