"""Figuren aus MakeHuman-Teilen (CC0) fuer Epochenkrieg bauen.
Aufruf: python3 mensch.py QUELLE ZIEL [name ...]   (QUELLE = Ordner mit base.obj, rig/weights.game_engine.json, a/, Adventurer.glb und UAL1_Standard.glb unkomprimiert)
Koerper + Kleidung (mhclo) -> ein Netz, ein Texturbogen, Skelett mit den Knochennamen und Knochenachsen von Quaternius (damit Waffen, Haltungen und
Reiter weiter passen), aber mit am Bein haengenden Fuessen."""
import os,sys,json,re,io,glob,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage
from glb import *
Q=os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.getcwd();Z=sys.argv[2] if len(sys.argv)>2 else '.'
UE={'pelvis':'Hips','spine_01':'Abdomen','spine_02':'Torso','spine_03':'Chest','neck_01':'Neck','head':'Head'}
for s,S in(('l','L'),('r','R')):
    UE.update({'clavicle_'+s:'Shoulder.'+S,'upperarm_'+s:'UpperArm.'+S,'lowerarm_'+s:'LowerArm.'+S,'hand_'+s:'Wrist.'+S,'thigh_'+s:'UpperLeg.'+S,'calf_'+s:'LowerLeg.'+S,'foot_'+s:'Foot.'+S,'ball_'+s:'PT.'+S})
    for f in('index','middle','ring','pinky','thumb'):
        for i in(1,2,3):UE[f'{f}_0{i}_{s}']=f'{f.capitalize()}{i}.{S}'
def parent(n):
    if n=='Root':return None
    if n=='Body':return 'Root'
    b,_,s=n.partition('.')
    P={'Hips':'Body','Abdomen':'Hips','Torso':'Abdomen','Chest':'Torso','Neck':'Chest','Head':'Neck','Shoulder':'Chest','UpperArm':'Shoulder','LowerArm':'UpperArm','Wrist':'LowerArm','UpperLeg':'Body','LowerLeg':'UpperLeg','Foot':'LowerLeg','PT':'Foot'}.get(b)
    if P is None:P='Wrist' if b[-1]=='1' else b[:-1]+str(int(b[-1])-1)
    return P+('.'+s if s and P not in('Chest','Body') else '')
BONES=['Root','Body','Hips','Abdomen','Torso','Chest','Neck','Head']+[b+'.'+S for S in 'LR' for b in['Shoulder','UpperArm','LowerArm','Wrist']+[f+str(i) for f in('Index','Middle','Ring','Pinky','Thumb') for i in(1,2,3)]+['UpperLeg','LowerLeg','Foot','PT']]
BI={b:i for i,b in enumerate(BONES)}
def unit(v):return v/max(1e-9,np.linalg.norm(v))
def minrot(a,b):
    a,b=unit(a),unit(b);v=np.cross(a,b);c=a@b;K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]);return np.eye(3)+K+K@K/(1+c+1e-9)
def frame(d,s):
    d=unit(d);n=unit(np.cross(d,s));return np.stack([d,np.cross(n,d),n],1)
# ---------- Quellen ----------
def obj(f):
    v,t,F,g,G=[],[],[],None,{}
    for l in open(f,errors='ignore'):
        p=l.split()
        if not p:continue
        if p[0]=='v':v.append([float(x) for x in p[1:4]])
        elif p[0]=='vt':t.append([float(x) for x in p[1:3]])
        elif p[0]=='g':g=p[1] if len(p)>1 else ''
        elif p[0]=='f':
            q=[x.split('/') for x in p[1:]];vi=[int(x[0])-1 for x in q];ti=[int(x[1])-1 if len(x)>1 and x[1] else 0 for x in q];G.setdefault(g,set()).update(vi)
            for k in range(1,len(vi)-1):F.append((vi[0],vi[k],vi[k+1],ti[0],ti[k],ti[k+1],g))
    return np.array(v,float),np.array(t or [[0,0]],float),F,G
_b={}
def base():
    if not _b:
        v,t,F,G=obj(Q+'/base.obj');_b.update(v=v,t=t,F=F,G={k:sorted(x) for k,x in G.items()})
        w=json.load(open(Q+'/weights.game_engine.json'))['weights'];W=np.zeros((len(v),len(BONES)))
        for k,L in w.items():
            if k in UE:
                for i,x in L:W[i,BI[UE[k]]]+=x
        n=W.sum(1,keepdims=True);W=np.where(n>0,W/np.where(n>0,n,1),0);_b['W']=W;_b['rig']=json.load(open(Q+'/rig.game_engine.json'))
    return _b
def target(name):
    f=Q+'/t/'+name.replace('/','_')+'.target'
    if not os.path.exists(f):
        import urllib.request;os.makedirs(Q+'/t',exist_ok=True)
        open(f,'wb').write(urllib.request.urlopen('https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/targets/'+name+'.target').read())
    I,D=[],[]
    for l in open(f):
        p=l.split()
        if len(p)==4 and p[0][0]!='#':I.append(int(p[0]));D.append([float(x) for x in p[1:]])
    return np.array(I,int),np.array(D,float).reshape(-1,3)
def koerper(targets):
    B=base();v=B['v'].copy()
    for n,w in targets.items():
        i,d=target(n);
        if len(i):v[i]+=d*w
    return v
class Clo:
    """mhclo/proxy: Punkte haengen an je drei Punkten des Grundkoerpers"""
    def __init__(s,f):
        s.f=f;d=os.path.dirname(f);s.sc={};R=[];s.dele=set();mode='';s.mat=None;s.obj=None;s.name=os.path.basename(f)
        for l in open(f,errors='ignore'):
            p=l.split()
            if not p or p[0][0]=='#':continue
            if p[0]=='obj_file':s.obj=d+'/'+' '.join(p[1:])
            elif p[0]=='material':s.mat=d+'/'+' '.join(p[1:])
            elif p[0] in('x_scale','y_scale','z_scale'):s.sc['xyz'.index(p[0][0])]=(int(p[1]),int(p[2]),float(p[3]))
            elif p[0]=='verts':mode='v'
            elif p[0]=='delete_verts':mode='d'
            elif mode=='v' and re.match(r'^-?\d+$',p[0]) :
                if len(p)==1:R.append([int(p[0])]*3+[1,0,0,0,0,0])
                elif len(p)>=6:R.append([int(x) for x in p[:3]]+[float(x) for x in p[3:9]]+[0]*(9-len(p[:9])))
            elif mode=='d':
                L=[x for x in p];k=0
                while k<len(L):
                    if k+2<len(L) and L[k+1]=='-':s.dele.update(range(int(L[k]),int(L[k+2])+1));k+=3
                    else:
                        if L[k].isdigit():s.dele.add(int(L[k]))
                        k+=1
            else:mode='' if mode=='v' else mode
        R=np.array(R,float);s.i=R[:,:3].astype(int);s.w=R[:,3:6];s.d=R[:,6:9];s.V,s.T,s.F,_=obj(s.obj)
        if not s.mat or not os.path.exists(s.mat):m=sorted(glob.glob(d+'/*.mhmat'));s.mat=m[0] if m else None
    def fit(s,v):
        k=np.array([abs(v[s.sc[a][0],a]-v[s.sc[a][1],a])/s.sc[a][2] if a in s.sc else 1 for a in range(3)]);return (v[s.i]*s.w[:,:,None]).sum(1)+s.d*k
    def weights(s,W):
        r=(W[s.i]*np.abs(s.w)[:,:,None]).sum(1);n=r.sum(1,keepdims=True);return r/np.where(n>0,n,1)
def tex(mat):
    if not mat:return {}
    d=os.path.dirname(mat);o={}
    for l in open(mat,errors='ignore'):
        p=l.split()
        if len(p)>1 and p[0] in('diffuseTexture','aomapTexture','normalmapTexture','transparent','diffuseColor'):o[p[0]]=d+'/'+' '.join(p[1:]) if 'Texture' in p[0] else p[1:]
    return o
def joints(v):
    B=base();c=lambda n:v[B['G'][n]].mean(0);J={}
    for k,x in B['rig'].items():
        if k in UE:J[UE[k]]=(c(x['head']['cube_name']),c(x['tail']['cube_name']))
    return J
# ---------- Skelett: Achsen wie Quaternius, Richtungen wie der neue Koerper ----------
class Src:
    """Quell-Skelett: Bindung (Weltdrehung, Lage) und Clips"""
    def __init__(s,f,names):
        s.g=Glb(f);b=s.g.bind();i0=next(i for i,n in enumerate(s.g.nodes) if 'skin' in n);M=s.g.glob()[i0] if names is None else np.eye(4)
        s.map={};s.R={};s.p={};G=s.g.glob()
        for i,m in b.items():
            n=s.g.nodes[i]['name'];n=n if names is None else names.get(n)
            if n in BI:m=M@m;s.map[n]=i;s.R[n]=orth(m[:3,:3]);s.p[n]=m[:3,3]
    def dirs(s,n):
        b,_,S=n.partition('.');c={'UpperArm':'LowerArm','LowerArm':'Wrist','UpperLeg':'LowerLeg','LowerLeg':'Foot'}.get(b)
        return s.p[c+'.'+S]-s.p[n] if c else None
def handframe(p,S):return frame(p['Middle1.'+S]-p['Wrist.'+S],p['Index1.'+S]-p['Pinky1.'+S])
def align(p1,p0,n,d0=None):
    """Drehung: Bindung p0 -> Bindung p1 fuer Knochen n"""
    b,_,S=n.partition('.');c={'UpperArm':'LowerArm','LowerArm':'Wrist','UpperLeg':'LowerLeg','LowerLeg':'Foot'}.get(b)
    if c:return minrot(p0[c+'.'+S]-p0[n],p1[c+'.'+S]-p1[n])
    if b=='Wrist':return handframe(p1,S)@handframe(p0,S).T
    if b[-1].isdigit():
        k=int(b[-1]);
        if k<3:A=minrot(handframe(p1,S)@handframe(p0,S).T@(p0[b[:-1]+str(k+1)+'.'+S]-p0[n]),p1[b[:-1]+str(k+1)+'.'+S]-p1[n]);return A@handframe(p1,S)@handframe(p0,S).T
        return align(p1,p0,b[:-1]+'2.'+S)
    return np.eye(3)
_s={}
def srcs():
    if not _s:
        _s['A']=Src(Q+'/Adventurer.glb',None);u={k:v for k,v in UE.items()};u['Head']='Head';_s['U']=Src(Q+'/UAL1_Standard.glb',u);p=_s['U'];p.p['Body']=p.p['Hips'];p.R['Body']=p.R['Hips'];p.map['Body']=p.map['Hips']
    return _s
def skelett(v,H=1.80):
    """Bindung des neuen Koerpers: Massstab auf Koerperhoehe H, Fuesse auf 0"""
    body=v[base()['G']['body']];k=H/(body[:,1].max()-body[:,1].min());off=np.array([0,-body[:,1].min(),0]);J=joints(v);p={n:(h+off)*k for n,(h,t) in J.items()};p['Body']=p['Hips'].copy();p['Root']=np.zeros(3)
    A=srcs()['A'];R={'Root':A.R['Root']}
    for n in BONES[1:]:R[n]=align(p,A.p,n)@A.R[n]
    return p,R,k,off
def clip(p,R,src,name,fps=24,fist=None):
    s=srcs()[src];t,G=s.g.clip(name,fps);n=len(t);out={};K=lambda M:orth(M[...,:3,:3])
    for b in BONES[1:]:
        g=np.broadcast_to(K(G[s.map[b]]),(n,3,3))
        D=g@s.R[b].T;Qs=align(s.p,p,b);out[b]=D@Qs@R[b]
    leg=lambda P:P['Hips'][1]-(P['Foot.L'][1]+P['Foot.R'][1])/2
    h=np.broadcast_to(G[s.map['Hips']],(n,4,4))[:,:3,3];hb=s.p['Hips'];dh=(h-hb)*leg(p)/leg(s.p);pos=p['Body']+dh
    if fist is not None:
        for b,q in fist.items():
            P=parent(b);out[b]=(out[P] if P in out else np.repeat(R[P][None],n,0))@q
    # Vorwaerts-Kinematik fuer die Bodenhoehe
    W={'Root':np.zeros((n,3)),'Body':pos};
    for b in BONES[2:]:P=parent(b);W[b]=W[P]+np.einsum('nij,j->ni',out[P],R[P].T@(p[b]-p[P]))
    sole=np.minimum.reduce([W[b][:,1]-p[b][1]*w for b,w in(('Foot.L',1),('Foot.R',1),('PT.L',1),('PT.R',1))])
    return t,out,pos,W,sole
# ---------- eigene Haltungen: Gewehr zweihaendig, Bogen, Schild (Arme per Zwei-Knochen-IK auf einen vorhandenen Clip gesetzt) ----------
def vorwaerts(p,R,out,pos,n):
    W={'Root':np.zeros((n,3)),'Body':pos}
    for b in BONES[2:]:P=parent(b);W[b]=W[P]+np.einsum('nij,j->ni',out[P],R[P].T@(p[b]-p[P]))
    return W
def arm(p,R,out,W,f,S,T,HR,pol):
    """Hand (S = R|L) im Bild f nach T mit Weltdrehung HR, Ellbogen Richtung pol"""
    u,l,h='UpperArm.'+S,'LowerArm.'+S,'Wrist.'+S;A=W[u][f];a=np.linalg.norm(p[l]-p[u]);b=np.linalg.norm(p[h]-p[l]);d=T-A;L=np.linalg.norm(d)
    if L>(a+b)*.985:d*=(a+b)*.985/L;L=(a+b)*.985
    e=d/L;x=(a*a-b*b+L*L)/(2*L);q=np.sqrt(max(0,a*a-x*x));v=pol-(pol@e)*e;v/=np.linalg.norm(v);E=A+e*x+v*q;T=A+d
    alt={k:out[k][f].copy() for k in out if k.endswith('.'+S) and re.match('Index|Middle|Ring|Pinky|Thumb',k)};h0=out[h][f].copy()
    out[u][f]=minrot(p[l]-p[u],E-A)@R[u];out[l][f]=minrot(p[h]-p[l],T-E)@R[l];out[h][f]=HR
    for k,m in alt.items():out[k][f]=HR@h0.T@m
    W[l][f]=E;W[h][f]=T
def haltung(p,R,basis,art,fps):
    src,name=basis;t,out,pos,W,sole=clip(p,R,src,name,fps);n=len(t);out={k:np.array(v) for k,v in out.items()};pos=pos-(np.array([0,sole.min(),0]) if 'Jog' in name else np.stack([sole*0,sole,sole*0],1))
    t2,o2,_,_,_=clip(p,R,'A','Gun_Shoot',fps);H=o2['Wrist.R'][2];ga=np.stack([H.T@[0,0,1.],H.T@[0,1.,0],H.T@np.cross([0,0,1.],[0,1.,0])],1) # Lauf, oben im Handraum
    faust={k:o2['Wrist.R'][2].T@o2[k][2] for k in o2 if k.endswith('.R') and re.match('Index|Middle|Ring|Pinky|Thumb',k)}
    _,o3,_,_,_=clip(p,R,'U','Idle_Loop',fps);faust={k:o3['Wrist.R'][0].T@o3[k][0] for k in o3 if k.endswith('.R') and re.match('Index|Middle|Ring|Pinky|Thumb',k)};faustL={k:o3['Wrist.L'][0].T@o3[k][0] for k in o3 if k.endswith('.L') and re.match('Index|Middle|Ring|Pinky|Thumb',k)}
    hf=lambda d,s,S:frame(d,s)@(R['Wrist.'+S].T@handframe(p,S)).T # Handdrehung: Finger d, Zeigefingerseite s
    if art=='bogen':
        dreh=np.array([[np.cos(-.75),0,np.sin(-.75)],[0,1,0],[-np.sin(-.75),0,np.cos(-.75)]]) # Oberkoerper seitlich
        for b in BONES[3:]:
            if not re.match('UpperLeg|LowerLeg|Foot|PT|Hips',b):f_={'Abdomen':.4,'Torso':.75}.get(b,1.) if b!='Head' else 0;w=-(-.75)*f_;c_,s_=np.cos(w),np.sin(w);out[b]=np.array([[c_,0,s_],[0,1,0],[-s_,0,c_]])@out[b]
    W=vorwaerts(p,R,out,pos,n);sy=p['UpperArm.R'][1]
    for f in range(n):
        C=out['Chest'][f]@R['Chest'].T;yaw=C if art not in('zielen','schuss','bogen') else np.eye(3);cp=W['Chest'][f];rel=lambda x,y,z:cp+yaw@(np.array([x,y,z])-np.array([0,p['Chest'][1],0]))
        if art=='tragen':d=np.array([.62,.66,.30]);G=rel(-.13,sy-.40,.24);up=np.array([-.3,.1,.9]);vor=.36
        elif art in('zielen','schuss'):
            d=np.array([.06,0,1.]);G=rel(-.13,sy-.03,.27);up=np.array([0,1.,0]);vor=.33
            if art=='schuss':k=np.exp(-max(0,t[f]-.16)/.09)*(t[f]>=.16);G=G+np.array([0,.02,-.075])*k;d=d+np.array([0,.14,0])*k
        if art in('tragen','zielen','schuss'):
            d=unit(d);
            if art=='tragen':d=yaw@d;up=yaw@up
            HR=frame(d,up)[:,[0,1,2]];HR=np.stack([d,unit(np.cross(np.cross(d,up),d)),0*d],1);HR[:,2]=np.cross(HR[:,0],HR[:,1]);HR=HR@ga.T
            arm(p,R,out,W,f,'R',G,HR,np.array([-.75,-1.,-.25]))
            for k,m in faust.items():out[k][f]=HR@m
            o=HR@ga[:,1];sd=np.cross(d,o);TL=G+d*vor-o*.02+sd*(.05 if sd[0]>0 else -.05);HL=hf(unit(o*.75-np.array([.55,0,0])),d,'L');arm(p,R,out,W,f,'L',TL,HL,np.array([.6,-1.,.1]))
            for k,m in faustL.items():out[k][f]=HL@m
        elif art=='bogen':
            zug=np.clip(t[f]/.42,0,1)**.8 if t[f]<.5 else max(0,1-(t[f]-.5)/.05);d=unit(np.array([0,.03,1.]));HR=np.stack([d,[0,1.,0],np.cross(d,[0,1.,0])],1)@ga.T;S0=W['UpperArm.R'][f];G=np.array([W['Head'][f][0]-.02,sy+.02,S0[2]+.56]);arm(p,R,out,W,f,'R',G,HR,np.array([-1.,-.6,0]))
            for k,m in faust.items():out[k][f]=HR@m
            ank=np.array([W['Head'][f][0]+.03,W['Head'][f][1]-.02,W['Head'][f][2]+.10]);vorn=G+np.array([.03,0,-.16]);TL=vorn*(1-zug)+ank*zug
            if t[f]>.55:TL=ank+np.array([.10,.0,-.12])*np.exp(-(t[f]-.55)/.25)
            HL=hf(d,np.array([0,1.,0]),'L');arm(p,R,out,W,f,'L',TL,HL,np.array([.9,.35,-.6]))
            for k,m in faustL.items():out[k][f]=HL@m
    return t,out,pos,W,np.zeros(n)
# ---------- Nahkampf: Schild links, Hieb-, Stoss- und Tragehaltungen rechts ----------
KIPP=np.radians(35) # Waffe in der Faust: 35 Grad vom Zeigefinger zu den Fingern geneigt
HIEB=[(0,(-.28,-.40,.24),(-.05,.8,.6),0,0),(.20,(-.36,.16,-.06),(-.25,.45,-.85),.42,-.03),(.28,(-.30,.20,.12),(-.1,.9,.1),.2,.03),(.36,(-.04,-.10,.54),(.2,.1,1),-.38,.13),(.46,(.20,-.48,.36),(.7,-.55,.45),-.55,.12),(.62,(.10,-.52,.30),(.55,.0,.8),-.35,.06),(.95,(-.28,-.40,.24),(-.05,.8,.6),0,0)]
STOSS=[(0,(-.30,-.38,.14),(.05,.12,1),.12,0),(.20,(-.32,-.30,-.16),(.06,.05,1),.5,-.05),(.36,(-.12,-.16,.56),(.08,-.02,1),-.42,.16),(.46,(-.13,-.18,.54),(.08,-.03,1),-.38,.15),(.95,(-.30,-.38,.14),(.05,.12,1),.12,0)]
def takt(K,t):
    x=[k[0] for k in K];i=max(0,min(len(K)-2,int(np.searchsorted(x,t,side='right'))-1));u=np.clip((t-x[i])/(x[i+1]-x[i]),0,1);u=u*u*(3-2*u);m=lambda a,b:np.array(a,float)*(1-u)+np.array(b,float)*u
    return m(K[i][1],K[i+1][1]),unit(m(K[i][2],K[i+1][2])),float(m(K[i][3],K[i+1][3])),float(m(K[i][4],K[i+1][4]))
def bein(p,R,out,W,f,S,F0,knie=None):
    """Fuss bleibt stehen (Lage F0), Huefte hat sich bewegt: Knie neu"""
    u,l,h='UpperLeg.'+S,'LowerLeg.'+S,'Foot.'+S;A=W[u][f];a=np.linalg.norm(p[l]-p[u]);b=np.linalg.norm(p[h]-p[l]);d=F0-A;L=np.linalg.norm(d);L2=min(L,(a+b)*.999);e=d/L;x=(a*a-b*b+L2*L2)/(2*L2);q=np.sqrt(max(0,a*a-x*x))
    pol=W[l][f]-A;pol=pol-(pol@e)*e+np.array([0,0,.05]) if knie is None else np.array(knie,float);v=pol-(pol@e)*e;v/=np.linalg.norm(v);E=A+e*x+v*q;m=minrot(p[l]-p[u],E-A)@R[u];out[u][f]=m;out[l][f]=minrot(p[h]-p[l],A+e*L2-E)@R[l]
def nahkampf(p,R,basis,art,fps):
    """art: Teile mit + verbunden: schild | blank | schulter | speer | wache | hieb | stoss"""
    A=set(art.split('+'));src,name=basis;t,out,pos,W,sole=clip(p,R,src,name,fps);out={k:np.array(v) for k,v in out.items()};pos=pos-(np.array([0,sole.min(),0]) if 'Jog' in name else np.stack([sole*0,sole,sole*0],1))
    if A&{'hieb','stoss'}:m=int(.95*fps)+1;t=t[:m];out={k:v[:m] for k,v in out.items()};pos=pos[:m].copy()
    if 'jubel' in A: # Waffe zweimal hochstossen, dabei leicht federn
        m=int(1.6*fps)+1;t=t[:m];out={k:v[:m] for k,v in out.items()};pos=pos[:m].copy();ju=np.abs(np.sin(np.pi*t/.8));pos[:,1]-=.035*(1-ju)*np.minimum(1,t/.2)
    n=len(t);K=HIEB if 'hieb' in A else STOSS if 'stoss' in A else None
    _,o3,_,_,_=clip(p,R,'U','Idle_Loop',fps);fz=lambda S:{k:o3['Wrist.'+S][0].T@o3[k][0] for k in o3 if k.endswith('.'+S) and re.match('Index|Middle|Ring|Pinky|Thumb',k)};fR,fL=fz('R'),fz('L')
    hf=lambda d,s,S:frame(d,s)@(R['Wrist.'+S].T@handframe(p,S)).T
    W=vorwaerts(p,R,out,pos,n)
    if K:
        F0={S:W['Foot.'+S].copy() for S in 'LR'}
        for f in range(n):
            _,_,dr,vor=takt(K,t[f]);pos[f]+=[0,-abs(vor)*.35,vor]
            for b in BONES[3:]:
                if re.match('UpperLeg|LowerLeg|Foot|PT|Hips|Head|Neck',b):continue
                w=-dr*{'Abdomen':.35,'Torso':.7}.get(b,1.);c,s=np.cos(w),np.sin(w);out[b][f]=np.array([[c,0,s],[0,1,0],[-s,0,c]])@out[b][f]
        W=vorwaerts(p,R,out,pos,n)
        for f in range(n):
            for S in 'LR':bein(p,R,out,W,f,S,F0[S][f])
        W=vorwaerts(p,R,out,pos,n)
    if A&{'reitsitz','bootsitz'}: # nur Beine: Reiter spreizt sie um den Pferdeleib, Bootsmann sitzt auf der Bank
        for f in range(n):
            for S,x in(('L',1),('R',-1)):
                u=W['UpperLeg.'+S][f];z=u+(np.array([x*.20,-.66,.06]) if 'reitsitz' in A else np.array([x*.06,-.40,.40]));bein(p,R,out,W,f,S,z,[x*.9,.25,1.] if 'reitsitz' in A else [x*.12,1.,.25])
                a=x*(.35 if 'reitsitz' in A else .12);c,s=np.cos(a),np.sin(a);m=np.array([[c,0,s],[0,1,0],[-s,0,c]])@(np.eye(3) if 'reitsitz' in A else np.array([[1,0,0],[0,.97,.24],[0,-.24,.97]]))
                for b in('Foot.','PT.'):out[b+S][f]=m@R[b+S]
        return t,out,pos,W,np.zeros(n)
    sy=p['UpperArm.R'][1]
    for f in range(n):
        C=out['Chest'][f]@R['Chest'].T;cp=W['Chest'][f];rel=lambda x,y,z,Y=C:cp+Y@(np.array([x,y,z])-np.array([0,p['Chest'][1],0]))
        if 'schild' in A:
            hoch=.07 if A&{'wache','hieb','stoss'} else 0;Y=C if not K else np.eye(3)*.6+C*.4
            HL=hf(unit(Y@np.array([-.75,.45,.25])),Y@np.array([0,.5,.9]),'L');arm(p,R,out,W,f,'L',rel(.20,sy-.30+hoch,.26+hoch*.5,Y),HL,np.array([.8,-1.,-.2]))
            for k,m in fL.items():out[k][f]=HL@m
        if 'schub' in A: # Karren schieben: beide Haende an der Stange
            for S,x in(('L',1),('R',-1)):
                H=hf(unit(np.array([-x*.25,-.15,1.])),np.array([-x*.9,.35,.1]),S);arm(p,R,out,W,f,S,np.array([x*.24,.99,W['Chest'][f][2]+.50]),H,np.array([x*.7,-1.,-.1]))
                for k,m in(fL if S=='L' else fR).items():out[k][f]=H@m
        T=None;w0=np.array([-.6,-1.,-.35])
        if K:q,b,_,_=takt(K,t[f]);T=rel(q[0],sy+q[1],q[2],np.eye(3));w0=np.array([-1.,-.6,-.3])
        elif 'jubel' in A:T=rel(-.27,sy+.16+.24*ju[f],.16);b=C@unit(np.array([-.12,1.,.22-.2*ju[f]]))
        elif 'wache' in A:T=rel(-.28,sy-.40,.24);b=C@unit(np.array(HIEB[0][2]))
        elif 'schulter' in A:T=rel(-.20,sy-.17,.20);b=C@unit(np.array([-.12,.62,-.78]))
        elif 'speer' in A:T=rel(-.31,sy-.30,.25);b=unit(np.array([0,1.,.04]))
        elif 'blank' in A:T=W['Wrist.R'][f]+np.array([-.02,.03,.03]);b=C@unit(np.array([-.10,-.22,1.]))
        if T is not None:
            g=unit(T-W['UpperArm.R'][f]+np.array([0,.25,.05]));e=unit(g-(g@b)*b);fi=np.sin(KIPP)*b+np.cos(KIPP)*e;s=np.cos(KIPP)*b-np.sin(KIPP)*e
            HR=hf(fi,s,'R');arm(p,R,out,W,f,'R',T,HR,w0)
            for k,m in fR.items():out[k][f]=HR@m
    return t,out,pos,W,np.zeros(n)
def local(p,R):
    L={}
    for b in BONES:
        P=parent(b);L[b]=(p[b],R[b]) if P is None else (R[P].T@(p[b]-p[P]),R[P].T@R[b])
    return L
def skel_nodes(w,p,R):
    L=local(p,R);N=[]
    for b in BONES:N.append({'name':b,'translation':L[b][0].round(6).tolist(),'rotation':m2q(L[b][1]).round(6).tolist()})
    for b in BONES[1:]:N[BI[parent(b)]].setdefault('children',[]).append(BI[b])
    return N

# ---------- Netz und Texturbogen ----------
def bild(f,lim,mode='RGBA'):
    im=Image.open(f).convert(mode);m=max(im.size)
    return im.resize((max(1,im.width*lim//m),max(1,im.height*lim//m)),Image.LANCZOS) if m>lim else im
def faerben(im,part,ao):
    a=np.asarray(im,float)/255;rgb=a[...,:3]
    if ao is not None:rgb=rgb*(.35+.65*np.asarray(ao.resize(im.size),float)[...,None]/255)
    if part.get('sat') is not None:g=(rgb@[.3,.55,.15])[...,None];rgb=g+(rgb-g)*part['sat']
    if part.get('norm'):
        g=rgb@[.3,.55,.15];m=np.median(g[a[...,3]>.5]);rgb=rgb*(part['norm']/max(m,.02))
    if part.get('tint'):rgb=rgb*np.array(part['tint'])
    if part.get('gain'):rgb=rgb*part['gain']
    return np.concatenate([rgb.clip(0,1),a[...,3:]],-1)
STOFF=['holz','bretter','stroh','ziegel','schiefer','stein','backstein','putz','leinen','leder','rost']
def kachel(name):
    N=512
    if name in STOFF:
        i=STOFF.index(name);a=Image.open(os.path.dirname(os.path.abspath(__file__))+'/../../images/stoffe/farbe.jpg').convert('RGB').crop(((i%4)*N,(i//4)*N,(i%4+1)*N,(i//4+1)*N));return np.asarray(a,float)/255,.55
    rg=np.random.default_rng(5)
    if name=='kette':  # Kettenhemd: versetzte Ringe
        n=16;y,x=np.mgrid[0:N,0:N]/N*n;r=np.floor(y*1.6);px=(x+.5*(r%2))%1-.5;py=(y*1.6)%1-.5;d=np.hypot(px,py*.8);ring=np.exp(-((d-.33)/.1)**2);li=ring*(.75+.5*(-py-px*.4))+.1;return np.repeat(np.clip(li,0,1)[...,None],3,2)*[.80,.82,.86],.16
    if name=='fell':  # Fell: verwehte Straehnen
        f=np.zeros((N,N))
        for k,(a,b,w) in enumerate(((3,28,1.),(6,60,.8),(10,110,.6))):
            z=rg.normal(size=(N,N));F=np.fft.fft2(z);fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N;g=np.real(np.fft.ifft2(F*np.exp(-((fy/a)**2+(fx/b)**2)/2)));f+=g/g.std()*w
        f=(f-f.mean())/f.std();l=np.clip(.55+f*.17,0,1)[...,None];return l*[.62,.47,.33]*1.25,.45
    if name=='stahl':
        z=rg.normal(size=(N,N));F=np.fft.fft2(z);fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N;g=np.real(np.fft.ifft2(F*np.exp(-((fy/14)**2+(fx/50)**2)/2)));g/=g.std();return np.clip(.40+g*.014,0,1)[...,None]*[.95,.98,1.05],.5
def stoff(im,q,dm):
    """eigener Stoff ueber die Faltenschatten der Vorlage"""
    K,gr=kachel(q['stoff']);n=1024;r=max(1,round(dm/(q.get('kachel') or gr)));i=(np.arange(n)*r*K.shape[0]/n).astype(int)%K.shape[0]
    if r*K.shape[0]>n*1.5:K=np.asarray(Image.fromarray((K*255).clip(0,255).astype(np.uint8)).resize((max(8,n//r),)*2,Image.LANCZOS),float)/255;i=(np.arange(n)*r*K.shape[0]/n).astype(int)%K.shape[0]
    a=np.asarray(im.resize((n,n),Image.LANCZOS),float)/255;l=a[...,:3]@[.3,.55,.15];ok=a[...,3]>.5;m=np.median(l[ok]) if ok.any() else .5;sh=np.clip(l/max(m,.02),.35,1.5)**q.get('falten',.7)
    return Image.fromarray((np.concatenate([(K[i][:,i]*sh[...,None]).clip(0,1),a[...,3:]],-1)*255).astype(np.uint8))
def inseln(T,F):
    """UV-Inseln -> Rechtecke; ueberlappende werden zusammengelegt"""
    par=list(range(len(T)))
    def fi(i):
        while par[i]!=i:par[i]=par[par[i]];i=par[i]
        return i
    for f in F:a=fi(f[3]);par[fi(f[4])]=a;par[fi(f[5])]=a
    R={}
    for f in F:
        for i in f[3:6]:
            r=R.setdefault(fi(i),[9e9,9e9,-9e9,-9e9]);u,v=T[i];r[0]=min(r[0],u);r[1]=min(r[1],v);r[2]=max(r[2],u);r[3]=max(r[3],v)
    L=[[r,{k}] for k,r in R.items()];ch=True
    while ch:
        ch=False
        for i in range(len(L)):
            for j in range(i+1,len(L)):
                a,b=L[i][0],L[j][0];e=.004
                if a[0]<b[2]+e and b[0]<a[2]+e and a[1]<b[3]+e and b[1]<a[3]+e:
                    L[i]=[[min(a[0],b[0]),min(a[1],b[1]),max(a[2],b[2]),max(a[3],b[3])],L[i][1]|L[j][1]];L.pop(j);ch=True;break
            if ch:break
    own={}
    for n,(r,K) in enumerate(L):
        for k in K:own[k]=n
    return [r for r,_ in L],[own[fi(f[3])] for f in F]
def packen(sizes,N):
    o=sorted(range(len(sizes)),key=lambda i:-sizes[i][1]);x=y=h=0;P=[None]*len(sizes)
    for i in o:
        w,hh=sizes[i]
        if x+w>N:x=0;y+=h;h=0
        if w>N or y+hh>N:return None
        P[i]=(x,y);x+=w;h=max(h,hh)
    return P
def augen(v,k,off):
    X=(v+off)*k;l,r=X[base()['G']['joint-l-eye']].mean(0),X[base()['G']['joint-r-eye']].mean(0);return (l+r)/2,abs(l[0]-r[0])/.06
def gesicht(v,k,off,form):
    """Gesicht umformen: Liste (x,y,z,Radius,dx,dy,dz) in Metern, gemessen ab der Mitte zwischen den Augen; x!=0 wirkt gespiegelt auf beiden Seiten"""
    X=(v+off)*k;o,e=augen(v,k,off);D=np.zeros_like(X)
    for x,y,z,r,dx,dy,dz in form:
        for q in((1,-1) if x else (1,)):
            c=o+np.array([x*q,y,z])*e;w=np.exp(-((X-c)**2).sum(1)/(2*(r*e)**2));D+=w[:,None]*np.array([dx*q,dy,dz])*e
    return (X+D)/k-off
def bau(spec,N=1024):
    B=base();v=koerper(spec['ziele']);p,R,k,off=skelett(v,spec.get('h',1.80));v=gesicht(v,k,off,spec['form']) if spec.get('form') else v;parts=[];dele=set();cl=[]
    for q in spec['teile']:
        c=Clo(Q+'/a/'+q['f']) if isinstance(q,dict) else Clo(Q+'/a/'+q);q=q if isinstance(q,dict) else {'f':q};cl.append((q,c))
        if not q.get('nodel') and not q.get('weste'):
            Yb=(v[:,1]+off[1])*k;dele|={i for i in c.dele if ('bis' not in q or Yb[i]<q['bis']-.03) and ('ab' not in q or Yb[i]>q['ab']+.03)}
    bd=Clo(glob.glob(Q+'/a/proxymeshes/'+spec.get('netz','male1591')+'/*.proxy')[0]);weg=np.array([all(i in dele for i in r) for r in bd.i.tolist()])
    for q,c in cl:
        if q.get('rock') and not q.get('weste'):
            Yc=((c.fit(v)+off)*k)[:,1];saum=max(Yc.min(),q.get('ab',0));Yp=((bd.fit(v)+off)*k)[:,1];wb=bd.weights(B['W']);arm=wb[:,[i for i,b in enumerate(BONES) if re.match('Shoulder|UpperArm|LowerArm|Wrist|Index|Middle|Ring|Pinky|Thumb',b)]].sum(1);weg|=(Yp>saum+.07)&(Yp<min(p['Hips'][1]+.05,q.get('bis',9)-.05))&(arm<.05)
    sk=spec['haut'];cl.insert(0,({**({'ab':spec['hautab']} if 'hautab' in spec else {}),'f':'haut','mat':glob.glob(Q+'/a/skins/'+sk+'/*.mhmat')[0],'px':spec.get('hautpx',1.),'gain':spec.get('hautgain')},bd))
    V=[];Nn=[];U=[];W=[];Fa=[];M=[];rects=[];imgs=[];src=[];nv=0;WB=B['W']
    sch=0
    for q,c in cl:
        if re.search('boot|stiefel',q['f']):sch=float(((c.fit(v)+off)*k)[:,1].max())
    for pi,(q,c) in enumerate(cl):
        X=(c.fit(v)+off)*k;w=c.weights(WB);
        if q.get('knochen'):w=np.zeros_like(w);w[:,BI[q['knochen']]]=1
        if q.get('rock'):
            # Rock/Tunika: unterhalb der Huefte weich zwischen beiden Beinen mischen, damit der Stoff in der Mitte nicht reisst
            hy=p['UpperLeg.L'][1];L,Rr=BI['UpperLeg.L'],BI['UpperLeg.R'];u=np.clip((hy+.06-X[:,1])/.16,0,1);u=u*u*(3-2*u);bein=[BI[b+'.'+S_] for S_ in 'LR' for b in('UpperLeg','LowerLeg','Foot','PT')];s_=np.clip(X[:,0]/.2+.5,0,1);s_=s_*s_*(3-2*s_)
            kn=np.clip((p['LowerLeg.L'][1]+.05-X[:,1])/.3,0,1)*.5;z=np.zeros_like(w);bl=.93;z[:,BI['Hips']]=1-bl;z[:,L]=bl*s_*(1-kn);z[:,Rr]=bl*(1-s_)*(1-kn);z[:,BI['LowerLeg.L']]=bl*s_*kn;z[:,BI['LowerLeg.R']]=bl*(1-s_)*kn
            arm=w[:,[i for i,b in enumerate(BONES) if re.match('UpperArm|LowerArm|Wrist|Index|Middle|Ring|Pinky|Thumb',b)]].sum(1);u=u*(arm<.05);w=w*(1-u[:,None])+z*u[:,None]
        F=c.F
        if q.get('stiefel') and sch:q=dict(q,ab=sch-.05)
        if 'ab' in q:F=[f for f in F if max(X[i,1] for i in f[:3])>q['ab']]
        if q.get('weste'):aw=w[:,[i for i,b in enumerate(BONES) if re.match('UpperArm|LowerArm|Wrist',b)]].sum(1);F=[f for f in F if max(aw[i] for i in f[:3])<.55]
        if 'bis' in q:F=[f for f in F if min(X[i,1] for i in f[:3])<q['bis']]
        if pi==0:F=[f for f in F if not(weg[f[0]] and weg[f[1]] and weg[f[2]])]
        n=np.zeros_like(X);fi=np.array([f[:3] for f in F]);fn=np.cross(X[fi[:,1]]-X[fi[:,0]],X[fi[:,2]]-X[fi[:,0]])
        for a in range(3):np.add.at(n,fi[:,a],fn)
        n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        X=X+n*q.get('dick',.011 if re.search('helm|m1951',q['f']) else .004 if pi and '/clothes/' in '/'+q['f'] else .004 if 'hair/' in q['f'] else 0)
        if 'hoch' in q:X=X+np.array(q['hoch'])
        tx=tex(q.get('mat') and (q['mat'] if q['mat'][0]=='/' else Q+'/a/'+q['mat']) or c.mat);T=c.T.copy();df=tx.get('diffuseTexture')
        if df and not os.path.exists(df):df=None
        im=bild(df,2048) if df else Image.new('RGBA',(8,8),tuple(int(float(x)*255) for x in tx.get('diffuseColor',[.7]*3))+(255,));ao=tx.get('aomapTexture');ao=bild(ao,1024,'L') if ao and os.path.exists(ao) else None
        if q.get('team'):q=dict(q,sat=0,norm=q.get('norm',.8))
        e1_=T[[f[4] for f in F]]-T[[f[3] for f in F]];e2_=T[[f[5] for f in F]]-T[[f[3] for f in F]];dm=np.sqrt(np.linalg.norm(fn,axis=1).sum()/max(np.abs(e1_[:,0]*e2_[:,1]-e1_[:,1]*e2_[:,0]).sum(),1e-9))
        A=faerben(stoff(im,q,dm) if q.get('stoff') else im,q,ao);T=T-np.floor(T[[f[3] for f in F]].min(0)+1e-6) if len(F) and (T.min()<-.01 or T.max()>1.01) else T
        r,own=inseln(T,F);base0=len(rects)
        # Pixeldichte: Texel je Meter gleich verteilen
        ar3=np.linalg.norm(fn,axis=1).sum()/2;e1=T[[f[4] for f in F]]-T[[f[3] for f in F]];e2=T[[f[5] for f in F]]-T[[f[3] for f in F]];aru=np.abs(e1[:,0]*e2[:,1]-e1[:,1]*e2[:,0]).sum()/2
        d=np.sqrt(ar3/max(aru,1e-9))*q.get('px',1.)
        for z in r:rects.append((pi,z,d))
        imgs.append(A);mp={}
        for f,o in zip(F,own):
            t=[]
            for a in range(3):
                key=(f[a],f[3+a],o)
                if key not in mp:mp[key]=nv;nv+=1;V.append(X[f[a]]);Nn.append(n[f[a]]);U.append((T[f[3+a]],base0+o));W.append(w[f[a]])
                t.append(mp[key])
            Fa.append(t);M.append(pi)
    lo,hi=20,4000;best=None
    for _ in range(16):
        m=(lo+hi)/2;S=[(int((z[2]-z[0])*d*m)+5,int((z[3]-z[1])*d*m)+5) for _,z,d in rects];P=packen(S,N)
        if P:best=(S,P);lo=m
        else:hi=m
    S,P=best;at=np.zeros((N,N,4),np.uint8);used=np.zeros((N,N),bool)
    for (pi,z,d),(sw,sh),(x,y) in zip(rects,S,P):
        A=imgs[pi];h,w=A.shape[:2];iw,ih=sw-4,sh-4;fx=(np.arange(-2,sw-2)+.5)/iw*(z[2]-z[0])+z[0];fy=1-((ih-(np.arange(-2,sh-2)+.5))/ih*(z[3]-z[1])+z[1])
        # weich verkleinern: Bild auf passende Aufloesung bringen
        f=max(1e-6,iw/max(1e-6,(z[2]-z[0])*w));B2=A if f>=1 else np.asarray(Image.fromarray((A*255).astype(np.uint8)).resize((max(1,round(w*f)),max(1,round(h*f))),Image.LANCZOS),float)/255
        hh,ww=B2.shape[:2];X0=np.clip(fx*ww-.5,0,ww-1);Y0=np.clip(fy*hh-.5,0,hh-1);xi=X0.astype(int);yi=Y0.astype(int);xj=np.minimum(xi+1,ww-1);yj=np.minimum(yi+1,hh-1);ax=(X0-xi)[None,:,None];ay=(Y0-yi)[:,None,None]
        px=(B2[yi][:,xi]*(1-ax)+B2[yi][:,xj]*ax)*(1-ay)+(B2[yj][:,xi]*(1-ax)+B2[yj][:,xj]*ax)*ay;at[y:y+sh,x:x+sw]=(px*255).clip(0,255);used[y:y+sh,x:x+sw]=True
    uv=np.zeros((nv,2),np.float32)
    for i,(t,r) in enumerate(U):
        _,z,_d=rects[r];sw,sh=S[r];x,y=P[r];uv[i]=((x+2+(t[0]-z[0])/max(1e-9,z[2]-z[0])*(sw-4))/N,(y+2+(1-(t[1]-z[1])/max(1e-9,z[3]-z[1]))*(sh-4))/N)
    at=rand_fuellen(at,uv,np.array(Fa),[(x,y,sw,sh) for (sw,sh),(x,y) in zip(S,P)])
    return dict(teile=[(1 if q.get('team') else 0,q.get('gew') or (1.5 if i==0 else .9 if 'hair/' in q['f'] else .12 if 'eye' in q['f'] else .8 if re.search('helm|hat|cap|hood|bonnet|m1951|veil|feather|casco',q['f']) else .5 if re.search('boot|shoe|sandal',q['f']) else 1.)) for i,(q,_) in enumerate(cl)],p=p,R=R,V=np.array(V,np.float32),N=np.array(Nn,np.float32),uv=uv,W=np.array(W),F=np.array(Fa,np.uint32),M=np.array(M),tex=at)
def rand_fuellen(at,uv,F,R):
    """Ausserhalb der benutzten Flaechen steht im Quellbild oft Weiss; das blitzte an den Naehten als helle Punkte durch. Jeder unbenutzte Bildpunkt bekommt die Farbe des naechsten benutzten."""
    N=at.shape[0];im=Image.new('L',(N,N),0);d=ImageDraw.Draw(im);q=uv*N-.5
    for t in F:d.polygon([tuple(q[i]) for i in t],fill=255)
    m=np.asarray(im)>0;k=ndimage.binary_erosion(m,iterations=2);k1=ndimage.binary_erosion(m,iterations=1);out=at.copy()
    for x,y,w,h in R:
        s=np.s_[y:y+h,x:x+w];c=k[s] if k[s].sum()>.35*m[s].sum() else k1[s] if k1[s].any() else m[s]
        if not c.any():continue
        i=ndimage.distance_transform_edt(~c,return_distances=False,return_indices=True);out[s]=at[s][i[0],i[1]];m[s]=True
    i=ndimage.distance_transform_edt(~m,return_distances=False,return_indices=True);return out[i[0],i[1]]
def schreiben(m,f,q=82):
    w=Writer();J=w.j;N=skel_nodes(w,m['p'],m['R']);W=m['W'].copy();o=np.argsort(-W,1)[:,:4];x=np.take_along_axis(W,o,1);x/=x.sum(1,keepdims=True);wi=np.round(x*255);wi[:,0]+=255-wi.sum(1)
    att={'POSITION':w.acc(m['V'],'VEC3',34962,True),'NORMAL':w.acc(m['N'],'VEC3',34962),'TEXCOORD_0':w.acc(m['uv'],'VEC2',34962),'JOINTS_0':w.acc(o.astype(np.uint8),'VEC4',34962),'WEIGHTS_0':w.acc(wi.astype(np.uint8),'VEC4',34962,norm=True)}
    pr=[]
    for pi,(mi,gew) in enumerate(m['teile']):
        F=m['F'][m['M']==pi]
        if len(F):pr.append({'extras':{'gew':gew,**({'teil':m['namen'][pi]} if 'namen' in m else {})},'attributes':att,'indices':w.acc(F.reshape(-1).astype(np.uint16 if len(m['V'])<65536 else np.uint32),'SCALAR',34963),'material':mi})
    ib=[]
    for b in BONES:M=np.eye(4);M[:3,:3]=m['R'][b];M[:3,3]=m['p'][b];ib.append(np.linalg.inv(M).T)
    b=io.BytesIO();al=(m['tex'][...,3]<200).mean()>.002;Image.fromarray(m['tex'] if al else m['tex'][...,:3]).save(b,'WEBP',quality=q,method=6)
    mt=lambda n:{'name':n,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.85 if n=='skin_foto' else .8},'doubleSided':True,**({'alphaMode':'MASK','alphaCutoff':.45} if al else {})}
    J.update(images=[{'bufferView':w.view(b.getvalue()),'mimeType':'image/webp'}],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':33071,'wrapT':33071}],textures=[{'sampler':0,'extensions':{'EXT_texture_webp':{'source':0}}}],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],
        materials=[mt('skin_foto'),mt('skin_team')],meshes=[{'name':'Mensch','primitives':pr}],skins=[{'joints':list(range(len(BONES))),'inverseBindMatrices':w.acc(np.array(ib,np.float32),'MAT4'),'skeleton':0}])
    N.append({'name':'Mensch','mesh':0,'skin':0});N.append({'name':'Figur','children':[0,len(N)-1]});J['nodes']=N;J['scenes']=[{'nodes':[len(N)-1]}];J['scene']=0;w.save(f)
    return len(m['F']),os.path.getsize(f)
def bewegung(p,R,liste,f,fps=20,fist=None):
    """Alle Clips als eigene Datei (Skelett ohne Netz)"""
    w=Writer();J=w.j;J['nodes']=skel_nodes(w,p,R);J['scenes']=[{'nodes':[0]}];J['scene']=0;J['animations']=[]
    for ziel,src,name,opt in liste:
        t,out,pos,W,sole=(nahkampf if opt.get('nah') else haltung)(p,R,(src,name),opt['art'],fps) if 'art' in opt else clip(p,R,src,name,fps);n=len(t)
        if opt.get('boden','je')=='je':pos=pos-np.stack([sole*0,sole,sole*0],1)
        elif opt['boden']=='min':pos=pos-[0,sole.min(),0]
        S=[];C=[];ti=w.acc(t.astype(np.float32),'SCALAR',mm=True)
        for b in BONES[1:]:
            P=parent(b);l=np.swapaxes(out[P],-1,-2)@out[b] if P in out else R[P].T@out[b];q=m2q(l)
            for i in range(1,n):
                if q[i]@q[i-1]<0:q[i]=-q[i]
            c=np.abs(q-q[:1]).max()<1e-4;z=q[[0,-1]] if c else q
            S.append({'input':w.acc(t[[0,-1]].astype(np.float32),'SCALAR',mm=True) if c else ti,'output':w.acc((z*32767).round().astype(np.int16),'VEC4',norm=True)});C.append({'sampler':len(S)-1,'target':{'node':BI[b],'path':'rotation'}})
        S.append({'input':ti,'output':w.acc(((pos-p['Root'])@R['Root']).astype(np.float32),'VEC3')});C.append({'sampler':len(S)-1,'target':{'node':BI['Body'],'path':'translation'}});J['animations'].append({'name':ziel,'samplers':S,'channels':C})
    w.save(f);return os.path.getsize(f)
