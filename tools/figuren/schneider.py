"""Schneiderei: Figuren mit Kleidung, Rüstung, Helmen und Gepäck aus einem gemeinsamen Bildbogen.
Aufruf: python3 schneider.py MAKEHUMAN ARBEIT ZIEL [muster]   (ARBEIT = Ordner mit kacheln.json/streifen.json aus kleider_atlas.py; Figuren stehen in garderobe.py)
Idee: Jede Schicht (Hemd, Kettenhemd, Waffenrock, Gürtel …) wird als Gitter um den Körper gelegt: die Hülle über der Punktwolke aller Schichten darunter, mit einstellbarer Steife. Danach gehört die neue
Schicht selbst zur Wolke, die nächste liegt also darüber. Haut-Gewichte kommen vom nächsten Körperpunkt. Koordinaten: y oben, z vorn, x links; Winkel az = 0 vorn, +90° links, ±180° Rücken (Naht).
Höhe h: bis F.yc = 1,30 m die echte Höhe, darüber Kuppel: h = yc + t, t = 0..1 bis zum Halsansatz. Glieder: s = Meter ab Schulter/Hüfte, a = 0 aussen oben (Arm) bzw. vorn (Bein)."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from mensch import *
from tier import *
from glb import Writer
AR=os.path.abspath(sys.argv[2]);KF=json.load(open(AR+'/kacheln.json'));KA=KF['kacheln'];KOPF,RUMPF=KF['kopf'],KF['rumpf'];STR=json.load(open(AR+'/streifen.json'))['streifen']
MASKE=('schlitz','karo','streif','knopf','borte','welle','maeander','zacken','tasche','loeffel','gabel');PI=np.pi;GR=PI/180;ZAEHL=os.environ.get('ZAEHL')
def lin(c):a=hexf(c) if isinstance(c,str) else np.asarray(c,float);return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def weich(x,y,q):
    """glatte Kurve durch Stützwerte (für Profile über Höhe oder Winkel)"""
    return np.interp(np.clip(q,x[0],x[-1]),np.linspace(x[0],x[-1],200),nd.gaussian_filter1d(np.interp(np.linspace(x[0],x[-1],200),x,y),6,mode='nearest'))
def wink(a):return (a+PI)%(2*PI)-PI
LR=np.array([BI[b[:-1]+('R' if b[-1]=='L' else 'L')] if b[-2:] in('.L','.R') else BI[b] for b in BONES])
def gr(b):return [i for i,n in enumerate(BONES) if re.match('('+b+')',n)]
G_ARM,G_HAND,G_BEIN,G_FUSS,G_KOPF=gr('UpperArm|LowerArm'),gr('Wrist|Index|Middle|Ring|Pinky|Thumb'),gr('UpperLeg|LowerLeg'),gr('Foot|PT'),gr('Head')
def abroll(X,o):a=np.arctan2(X[:,0],X[:,2]-o['z']);t=abs(a)/PI;b=o['v']/180;q=np.where(t<b,t/b*o['a'],o['a']+(t-b)/(1-b)*(1-o['a']));return np.stack([.5+np.sign(a)*q*.5,(o['y1']-X[:,1])/(o['y1']-o['y0'])],1)
class Figur:
    def __init__(s,ziele=None,h=1.80,netz='male1591',haut='a',saat=1,hautton=1.):
        B=base();v=koerper(ziele or {'macrodetails/caucasian-male-young':1,'macrodetails/universal-male-young-maxmuscle-averageweight':.3});s.p,s.R,k,off=skelett(v,h);s.H=h;s.rg=np.random.default_rng(saat);s.haut_=haut;s.ht=np.broadcast_to(np.asarray(hautton,float),(3,))
        X=(v+off)*k;i=np.array(B['G']['body']);F=np.array([f[:3] for f in B['F'] if f[6]=='body']);N=normalen(X,F);s.K=k_=X[i];s.KN=N[i];s.KW=B['W'][i];g=lambda L:s.KW[:,L].sum(1)
        s.art=np.zeros(len(i),int);l=k_[:,0]>0
        for a,L in((1,G_ARM),(3,G_BEIN),(5,G_HAND),(7,G_FUSS)):s.art[g(L)>.5]=a
        s.art+=(~l)*(s.art>0);s.art[g(G_KOPF)>.6]=9;s.P,s.N,s.W,s.A=s.K,s.KN,s.KW,s.art.copy();s.yc=1.30*h/1.8
        ys=np.linspace(.86,1.46,25)*h/1.8;q=s.K[(s.art==0)&(abs(s.K[:,0])<.1)];m=np.array([(q[abs(q[:,1]-y)<.03][:,2].min()+q[abs(q[:,1]-y)<.03][:,2].max())/2 for y in ys]);m[ys<1.0*h/1.8]=m[(ys>=1.0*h/1.8)][0];s.zy,s.zz=ys,nd.gaussian_filter1d(m,2.5,mode='nearest')
        bd=Clo(glob.glob(Q+'/a/proxymeshes/'+netz+'/*.proxy')[0]);s.PX=(bd.fit(v)+off)*k;s.PW=bd.weights(B['W']);f=np.array([f[:6] for f in bd.F]);s.PF,s.PT,s.PU=f[:,:3],f[:,3:],bd.T;s.PN=normalen(s.PX,s.PF)
        s.zahl={};s.auge=[X[B['G']['helper-'+a+'-eye']] for a in'lr'];s.T={};s.baum={};s.kc=np.array([0,1.70*h/1.8,.055])
    # ---------- Orte auf der Hülle ----------
    def z0(s,y):return np.interp(y,s.zy,s.zz)
    def huelle(s,d,q,pen_a,Ry,Ra):pass
    def ort(s,az,h,ab=0.,Ry=.05,Ra=.10,arten=(0,),hals=1.,beine=False,nurhuelle=False,arme=.8):
        """Punkte auf der Hülle des Rumpfes; az, h beliebige (gleich geformte) Felder. Ry, Ra = Steife längs/quer (klein = schmiegt sich an)"""
        az,h,ab=np.broadcast_arrays(np.asarray(az,float),np.asarray(h,float),np.asarray(ab,float));f=az.shape;az,h,ab=az.ravel(),h.ravel(),ab.ravel();L=list(arten)+([3,4] if beine else []);arm=s.W[:,G_ARM+G_HAND].sum(1);M=np.isin(s.A,L)&(arm<.5)|((s.A==1)|(s.A==2))&(arm<arme);yc=s.yc;o=np.zeros((len(az),3));R=np.zeros(len(az));c=np.array([0,yc,s.z0(yc)])
        k=h<=yc
        if k.any():
            P=s.P[M];z=s.z0(P[:,1]);r=np.hypot(P[:,0],P[:,2]-z);a=np.arctan2(P[:,0],P[:,2]-z);hy,ha=h[k],az[k];rr=np.zeros(k.sum())
            for i in range(0,len(hy),64):
                dy=P[:,1][None]-hy[i:i+64,None];da=abs(wink(a[None]-ha[i:i+64,None]));w=r[None]-dy**2/(2*Ry)-(r[None]*da)**2/(2*Ra);w[(da>1.3)|(abs(dy)>.25)]=-1;rr[i:i+64]=w.max(1)
            R[k]=np.maximum(rr,.03)  # ohne Punkt in der Nähe (tiefer Saum zwischen den Füssen) nicht nach aussen springen
        if (~k).any():
            P=s.P[M&(s.P[:,1]<yc+.235*s.H/1.8)]-c;P=P[P[:,1]>-.12];r=np.linalg.norm(P,axis=1);e=P/r[:,None];ha=az[~k];ph=(h[~k]-yc)*s.halsw(ha)*hals;d=np.stack([np.sin(ha)*np.cos(ph),np.sin(ph),np.cos(ha)*np.cos(ph)],1);R0=(Ry+Ra)/2;rr=np.zeros(len(d))
            for i in range(0,len(d),64):
                th=np.arccos(np.clip(d[i:i+64]@e.T,-1,1));w=r[None]-(r[None]*th)**2/(2*R0);w[th>1.1]=-1;rr[i:i+64]=w.max(1)
            R[~k]=rr;o[~k]=c+d*(rr+ab[~k])[:,None]
        if k.any():rk=R[k]+ab[k];o[k]=np.stack([np.sin(az[k])*rk,h[k],np.cos(az[k])*rk+s.z0(h[k])],1)
        return (o.reshape(*f,3),R.reshape(f)) if nurhuelle else o.reshape(*f,3)
    def halsw(s,az):return (74-3*np.cos(az)-0*az)*GR
    def kopf(s,az,q,ab=0.,R=.05,art='kugel',ohne='',nurkopf=False):
        """Hülle des Kopfes: art kugel (q = Höhenwinkel um kc) oder zyl (q = Höhe y); ohne = n(ase), o(hren)"""
        az,q,ab=np.broadcast_arrays(np.asarray(az,float),np.asarray(q,float),np.asarray(ab,float));f=az.shape;az,q,ab=az.ravel(),q.ravel(),ab.ravel();P=s.P[(s.A==9)|((s.A==0)&(s.P[:,1]>(9 if nurkopf else 1.545*s.H/1.8)))]
        if 'n' in ohne:P=P[(P[:,2]<.150)|(P[:,1]>1.70*s.H/1.8)]
        if 'o' in ohne:P=P[(abs(P[:,0])<.079)|(P[:,2]>.075)]
        c=s.kc
        if art=='kugel':
            v=P-c;r=np.linalg.norm(v,axis=1);e=v/r[:,None];d=np.stack([np.sin(az)*np.cos(q),np.sin(q),np.cos(az)*np.cos(q)],1);th=np.arccos(np.clip(d@e.T,-1,1));w=r[None]-(r[None]*th)**2/(2*R);w[th>1]=-1;return (c+d*(w.max(1)+ab)[:,None]).reshape(*f,3)
        x,z=P[:,0],P[:,2]-c[2];r=np.hypot(x,z);a=np.arctan2(x,z);da=abs(wink(a[None]-az[:,None]));w=r[None]-(P[:,1][None]-q[:,None])**2/(2*R)-(r[None]*da)**2/(2*R*1.5);w[da>1.2]=-1;rr=np.maximum(w.max(1),.02)+ab;return np.stack([np.sin(az)*rr,q,np.cos(az)*rr+c[2]],1).reshape(*f,3)
    def achse(s,art):
        """Gliedachse der linken Seite: Funktion s -> (Ort, Richtung, e1, e2)"""
        J=[s.p[b+'.L'] for b in(('UpperArm','LowerArm','Wrist') if art=='arm' else ('UpperLeg','LowerLeg','Foot'))];l1,l2=np.linalg.norm(J[1]-J[0]),np.linalg.norm(J[2]-J[1]);d1,d2=ein(J[1]-J[0]),ein(J[2]-J[1]);ref=np.array([0,1.,0]) if art=='arm' else np.array([0,0,1.])
        def f(q):
            q=np.asarray(q,float);w=.05;pos=lambda q:np.where((q<l1)[...,None],J[0]+q[...,None]*d1,J[1]+(q-l1)[...,None]*d2);o=(pos(q-w)+2*pos(q)+pos(q+w))/4;t=ein(pos(q+w)-pos(q-w));e1=ein(ref-(t@ref)[...,None]*t);return o,t,e1,np.cross(t,e1) if art=='arm' else np.cross(e1,t)
        f.l1,f.l2,f.L=l1,l2,l1+l2;return f
    def seite(s,S):
        if S=='L':return s.P,s.A,s.W
        t=np.array([0,2,1,4,3,6,5,8,7,9]);return s.P*[-1,1,1],t[s.A],s.W[:,LR]
    def glied(s,art,S,q,a,ab=0.,Rs=.05,Ra=.06,mit=(),radius=False):
        """Punkte auf der Hülle eines Arms oder Beins (art), Seite S = L|R; q = Meter ab Gelenk, a = Winkel"""
        P,A_,W=s.seite(S);ax=s.achse(art);q,a,ab=np.broadcast_arrays(np.asarray(q,float),np.asarray(a,float),np.asarray(ab,float));f=q.shape;q,a,ab=q.ravel(),a.ravel(),ab.ravel();M=np.isin(A_,({'arm':(1,),'bein':(3,)}[art])+tuple(mit));o,t,e1,e2=ax(q);P=P[M]
        if art=='bein':
            P=P[P[:,0]>-.02];lo=P[:,1]<.16
            if 7 in mit:o_=ax(np.full(1,ax.L-.04))[0][0];P=P[~lo|(np.hypot(P[:,0]-o_[0],P[:,2]-o_[2])<.062)]
        r=np.zeros(len(q))
        for i in range(len(q)):
            v=P-o[i];l=v@t[i];x,y=v@e1[i],v@e2[i];rr=np.hypot(x,y);da=abs(wink(np.arctan2(y,x)-a[i]));w=rr-l**2/(2*Rs)-(rr*da)**2/(2*Ra);w[(da>1.3)|(abs(l)>.2)]=-1;r[i]=w.max()
        r=np.maximum(r,.01)
        if radius:return r.reshape(f)
        p=o+(e1*np.cos(a)[:,None]+e2*np.sin(a)[:,None])*(r+ab)[:,None];p=p if S=='L' else p*[-1,1,1];return p.reshape(*f,3)
    # ---------- Gewichte ----------
    def gew(s,P,arten=None,k=14):
        P=np.asarray(P,float);key=arten
        if key not in s.baum:i=np.nonzero(np.isin(s.art,arten))[0] if arten else np.arange(len(s.K));s.baum[key]=(cKDTree(s.K[i]),i)
        t,i=s.baum[key];d,j=t.query(P,k=k);w=1/np.maximum(d,.012)**1.5;w/=w.sum(-1,keepdims=True);return (s.KW[i[j]]*w[...,None]).sum(-2)
    def gewo(s,P,k=5):
        """Gewichte der obersten Schicht (für alles, was darauf genäht oder geschnallt ist)"""
        P=np.asarray(P,float)
        if getattr(s,'_n',0)!=len(s.P):s._n=len(s.P);s._t=cKDTree(s.P)
        d,j=s._t.query(P,k=k);w=1/np.maximum(d,.002)**2;w/=w.sum(-1,keepdims=True);return (s.W[j]*w[...,None]).sum(-2)
    def gewb(s,P,S,q=None):
        """Gewichte nur vom eigenen Bein (weite Hosen und Stulpen hingen sonst am anderen); q = Meter ab Hüfte für den Übergang zum Becken"""
        W=s.gew(P,(3,7) if S=='L' else (4,8))
        if q is None:return W
        u=sm(.02,.14,np.asarray(q,float))[...,None];return s.gew(P,(0,3,4))*(1-u)+W*u
    def starr(s,P,**k):W=np.zeros(np.shape(P)[:-1]+(len(BONES),));[W.__setitem__((...,BI[n.replace('_','.')]),v) for n,v in k.items()];return W/W.sum(-1,keepdims=True)
    def rockgew(s,P,anteil=.93,bis=0.):
        """Rock: unter der Hüfte weich zwischen beiden Beinen gemischt"""
        x,y=P[...,0],P[...,1];hy=s.p['UpperLeg.L'][1];u=sm(0,1,(hy+.07-y)/.18)*anteil;q=sm(0,1,x/.2+.5);kn=sm(s.p['LowerLeg.L'][1]+.10,s.p['LowerLeg.L'][1]-.25,y)*np.interp(abs(x),[.05,.22],[.0,.5]);u=u*(1-.18*sm(.50,.15,y)*sm(.22,.06,abs(x)));q=sm(0,1,x/(.2+.26*sm(.62,.20,y))+.5);Z_=np.zeros(P.shape[:-1]+(len(BONES),));Z_[...,BI['UpperLeg.L']]=q*(1-kn);Z_[...,BI['UpperLeg.R']]=(1-q)*(1-kn);Z_[...,BI['LowerLeg.L']]=q*kn;Z_[...,BI['LowerLeg.R']]=(1-q)*kn
        W=s.gew(P,(0,));return W*(1-u[...,None])+Z_*u[...,None]
    # ---------- Flächen ----------
    def bild(s,k,u,v,c,team,matt=.22):
        """Bildkoordinaten: k = Kachel oder 's:streifen'; u, v in Wiederholungen"""
        if k[:2]=='s:':a,b,_=STR[k[2:]];v=np.clip(v,0,1);return np.stack([u-np.floor(u.min()),a+(b-a)*(.02+.96*v)],-1)
        T=KA[k];x=u-np.floor(u.min()+1e-6);y=v-np.floor(v.min()+1e-6)
        if team:x=x+64*np.round(31*matt)
        elif k in MASKE:x=x+64*np.round(31*np.clip(c.max(),1/31,1))
        return np.stack([x,2+T['nr']*64+np.clip(y,.004,63.9)],-1)
    def ton(s,k,c,team):
        """Eckpunktfarbe, die mit dem Bild zusammen die gewünschte Farbe ergibt; bei Teamfarbe ist c eine Helligkeit"""
        if k[:2]=='s:':return np.broadcast_to(np.asarray(c if not isinstance(c,str) else 1.,float),(3,)).copy()
        if team:return np.full(3,float(c) if not isinstance(c,str) else .8)
        return np.clip(lin(c)/KA[k]['hell'],0,1)
    def tuch(s,P,W,k='wolle',c='#888888',zu=True,saum='',d=.006,team=False,mass=1.,dreh=False,nach=None,uv=None,decke=True,art=None,ganz=True,vd=None,innen=.35,knoten='',ao=1.,fein=False,hk=42.,matt=.22):
        """Gitter P (Zeilen von oben nach unten × Spalten) als Stoff: zu = Ring geschlossen, saum = Kanten mit Dicke (o,u,l,r), mass = Bildmassstab, nach = Aussenrichtung (Vektor oder Punkt-Funktion)"""
        P=np.asarray(P,float);m,n=P.shape[:2];Q_=np.concatenate([P,P[:,:1]],1) if zu else P;WQ=np.concatenate([W,W[:,:1]],1) if zu else W;du=(np.roll(P,-1,1)-np.roll(P,1,1)) if zu else np.gradient(P,axis=1);du=np.concatenate([du,du[:,:1]],1) if zu else du;dv=np.gradient(Q_,axis=0) if m>2 else np.repeat(Q_[1:]-Q_[:1],2,0);N=np.cross(du,dv);ln=np.linalg.norm(N,axis=-1);bad=ln<1e-10
        if bad.any():N[bad]=np.nanmean(np.where(ln[...,None]>1e-10,N,np.nan),axis=1,keepdims=True).repeat(Q_.shape[1],1)[bad] if not bad.all(1).any() else 0
        N=ein(np.nan_to_num(N));aus=(Q_-Q_.mean(1,keepdims=True)) if nach is None else nach(Q_) if callable(nach) else np.broadcast_to(np.asarray(nach,float),Q_.shape);sg=np.sign((N*aus).sum())or 1.;N=N*sg
        if bad.any():N[bad]=ein(np.where(np.linalg.norm(aus[bad],axis=-1,keepdims=True)>1e-6,aus[bad],np.array([0,1.,0])))
        lu=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q_,axis=1),axis=-1).mean(0))];lv=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q_,axis=0),axis=-1).mean(1))]
        if uv is not None:U=np.stack(uv,-1) if isinstance(uv,tuple) else uv;u,v=U[...,0],U[...,1]
        else:
            if k[:2]=='s:':mu,mv=.42,1e9
            else:mu,mv=KA[k]['m']
            mu,mv=mu*mass,mv*mass;a,b=(lv,lu) if dreh else (lu,lv);ua=a/mu;ub=b/mv if k[:2]!='s:' else b/max(b[-1],1e-6)
            if k in('borte','welle','maeander','zacken','knopf'):  # schmale Bänder: genau eine Breite
                if k=='knopf':ua=a/max(a[-1],1e-6)
                else:ub=b/max(b[-1],1e-6)*.992
            if zu and not dreh and ganz:ua=ua/ua[-1]*max(1,round(ua[-1]))
            if zu and dreh and ganz:ub=ub/max(ub[-1],1e-6)*max(1,round(ub[-1]))
            u,v=(np.repeat(ua[:,None],len(lu),1),np.repeat(ub[None],len(lv),0)) if dreh else (np.repeat(ua[None],len(lv),0),np.repeat(ub[:,None],len(lu),1))
        cc=s.ton(k,c,team);U=s.bild(k,u,v,cc,team,matt);C=np.ones(Q_.shape[:2]+(4,));kv=np.zeros(Q_.shape[:2])
        if m>2:kv[1:-1]+=(((Q_[2:]+Q_[:-2])/2-Q_[1:-1])*N[1:-1]).sum(-1)
        if n>2:L_=(np.roll(P,-1,1)+np.roll(P,1,1))/2-P;L_=L_ if zu else L_*np.r_[0,np.ones(n-2),0][None,:,None];k2=(L_*N[:,:n]).sum(-1);k2=k2-np.minimum(0,k2.mean(1,keepdims=True));kv+=np.concatenate([k2,k2[:,:1]],1) if zu else k2
        hohl=np.clip(1-kv*hk,.58,1.16);C[...,:3]=cc*hohl[...,None]*(1. if np.ndim(ao)==0 and ao==1. else np.asarray(ao)[...,None] if np.ndim(ao) else ao);C[...,3]=0;T=s.T.setdefault((knoten,'waffe_team' if team else 'waffe'),Teil('waffe_team' if team else 'waffe'));F_=gitter(m,Q_.shape[1]);T.add(Q_.reshape(-1,3),N.reshape(-1,3),U.reshape(-1,2),F_,WQ.reshape(-1,len(BONES)),C.reshape(-1,4))
        for e in saum:
            ax,i=(0,0 if e=='o' else -1) if e in'ou' else (1,0 if e=='l' else -1);r=np.take(Q_,i,ax);r2=np.take(Q_,1 if i==0 else -2,ax);t=ein(r-r2);nn=np.take(N,i,ax);uu,ww,cq=np.take(U,i,ax),np.take(WQ,i,ax),np.take(C,i,ax);tief=d*2.2 if vd is None else vd
            rows=[(r,ein(nn*.4+t),1.),(r-nn*d+t*d*.15,ein(t-nn*.5),.75),(r-nn*d-t*tief,ein(-nn+t*.2),innen)] if fein else [(r,ein(nn*.25+t),.95),(r-nn*d-t*tief,ein(t*.5-nn),innen)]
            V=np.stack([x for x,_,_ in rows]);NN=np.stack([x for _,x,_ in rows]);CC=np.stack([np.concatenate([cq[:,:3]*f,cq[:,3:]],1) for *_,f in rows]);UU=np.stack([uu]*len(rows));T.add(V.reshape(-1,3),NN.reshape(-1,3),UU.reshape(-1,2),gitter(len(rows),len(r)),np.stack([ww]*len(rows)).reshape(-1,len(BONES)),CC.reshape(-1,4))
        if ZAEHL:f=sys._getframe(1);s.zahl[f.f_code.co_name]=s.zahl.get(f.f_code.co_name,0)+2*(m-1)*(Q_.shape[1]-1)+len(saum)*2*(Q_.shape[1]-1)
        if decke:s.decken(P,W,N[:,:n],art,zu)
        return P
    def decken(s,P,W,N,art=None,zu=True):
        """Schicht in die Wolke aufnehmen (Gitterpunkte und Zwischenpunkte)"""
        P,W,N=[np.concatenate([x,x[:,:1]],1) if zu else x for x in(P,W,N)];L=[];m,n=P.shape[:2]
        for x in(P,W,N):
            for ax in(0,1):
                k=x.shape[ax];q=np.linspace(0,k-1,(k-1)*3+1);i=np.minimum(q.astype(int),k-2);f=(q-i).reshape((-1,1,1) if ax==0 else (1,-1,1));x=np.take(x,i,ax)*(1-f)+np.take(x,i+1,ax)*f
            L.append(x)
        L=[(L[0],L[1],ein(L[2]))]
        for p,w,n in L:
            p,w,n=p.reshape(-1,3),w.reshape(-1,len(BONES)),n.reshape(-1,3)
            if art is None:_,j=cKDTree(s.K).query(p);a=s.art[j]
            else:a=np.full(len(p),art)
            s.P=np.concatenate([s.P,p]);s.W=np.concatenate([s.W,w]);s.N=np.concatenate([s.N,n]);s.A=np.concatenate([s.A,a])
    def stueck(s,V,F,W,k,c,uv,N=None,team=False,knoten='',ao=1.,matt=.22):
        """freies Dreiecksnetz"""
        V=np.asarray(V,float);F=np.asarray(F,int);cc=s.ton(k,c,team);C=np.ones((len(V),4));C[:,:3]=cc*(np.asarray(ao)[:,None] if np.ndim(ao) else ao);C[:,3]=0;s.T.setdefault((knoten,'waffe_team' if team else 'waffe'),Teil('waffe_team' if team else 'waffe')).add(V,normalen(V,F) if N is None else N,s.bild(k,uv[:,0],uv[:,1],cc,team,matt),F,np.broadcast_to(W,(len(V),len(BONES))),C)
    # ---------- Haut ----------
    def haut(s,kopf=True,hals=1.44,hand=.0,arm=None,bein=None,fuss=False,rumpf=None,handschuh=None,ton=None,zielhand=230):
        """sichtbare Haut: arm/bein = Bereich in Metern ab Gelenk (von,bis), rumpf = Bereich in der Höhe; hand = Beginn ab Handgelenk"""
        X,N,W,F=s.PX,s.PN,s.PW,s.PF;g=lambda L:W[:,L].sum(1);tn=(np.array(KA['g_'+s.haut_]['ton'])*s.ht) if ton is None else lin(ton);hexf_=lambda c:np.asarray(c)
        def leg(f,k,uvf,c,W_=W,X_=X,N_=N,wrap=True):
            if not len(f):return
            u=uvf(f)  # (nf,3,2)
            if wrap:hi=u[...,0].max(1)-u[...,0].min(1)>.5*wrap;u[...,0]=np.where(hi[:,None]&(u[...,0]<u[...,0].max(1)[:,None]-.5*wrap),u[...,0]+wrap,u[...,0])
            q=np.concatenate([f.reshape(-1,1).astype(float),u.reshape(-1,2).round(5)],1);U_,i,j=np.unique(q,axis=0,return_index=True,return_inverse=True);vi=f.reshape(-1)[i];cc=np.clip(c/KA[k]['hell'],0,1);C=np.ones((len(vi),4));C[:,:3]=cc;C[:,3]=1;uu=u.reshape(-1,2)[i];T=s.T.setdefault(('','waffe'),Teil('waffe'));T.add(X_[vi],N_[vi],np.stack([uu[:,0]-np.floor(uu[:,0].min()),2+KA[k]['nr']*64+np.clip(uu[:,1],.004,63.9)],1),j.reshape(-1,3),W_[vi],C)
        mitte=X[F].mean(1);wk=g(G_KOPF);nk=g(gr('Neck'));wf=lambda w:w[F].mean(1)
        if kopf:
            k=((wf(wk)>.3)|(wf(nk)>.25)|((mitte[:,1]>hals)&(np.hypot(mitte[:,0],mitte[:,2]-.02)<.115)))&(mitte[:,1]>hals);u0=abroll(X*(1.8/s.H),KOPF);leg(F[k],'g_'+s.haut_,lambda f:u0[f].copy(),np.full(3,KA['g_'+s.haut_]['hell'])*s.ht)
            for a in s.auge:s.augapfel(a)
        for S,sg in(('L',1),('R',-1)):
            Xs=X*[sg,1,1];Ws=W if S=='L' else W[:,LR];seite=mitte[:,0]*sg>0
            for art,ber,L in(('arm',arm,G_ARM+G_HAND),('bein',bein,G_BEIN+G_FUSS)):
                if ber is None:continue
                ax=s.achse(art);J=Xs-ax(np.zeros(1))[0];qs=np.linspace(-.15,ax.L+.1,60);o,t,e1,e2=ax(qs);d=np.linalg.norm(Xs[:,None]-o[None],axis=-1);i=d.argmin(1);v=Xs-o[i];q=qs[i]+(v*t[i]).sum(1);a=np.arctan2((v*e2[i]).sum(1),(v*e1[i]).sum(1));gl=wf(g(L))>.35;grenz=(wf(g(G_HAND if art=='arm' else G_FUSS))<.5);k=gl&seite&grenz&(q[F].max(1)>ber[0])&(q[F].min(1)<ber[1]);uu=np.stack([a/(2*PI)*2,q/.15],1);leg(F[k],'haut',lambda f:uu[f].copy(),tn,wrap=2)
            if hand is not None:
                k=seite&(wf(g(G_HAND))>.5);f=F[k];vi,j=np.unique(f,return_inverse=True);j=j.reshape(-1,3);V_,N_,W_=X[vi],N[vi],W[vi];H=KA['hand']['uv']
                if handschuh:V_=V_+N_*.003
                u,q=mso(V_,j,N_,zielhand,.02,.3,tmp=f'/tmp/mso{os.getpid()}');Pf=s.PF[k];Pt=s.PT[k];tu=np.zeros((len(vi),2));tu[j.ravel()]=s.PU[Pt.ravel()]
                if handschuh:kk,cf=handschuh;V2=V_[u];s.stueck(V2,q,W_[u],kk,cf,np.stack([V2[:,0]*5,V2[:,1]*5+V2[:,2]*3],1),N=N_[u])
                else:w2=np.stack([(tu[:,0]-H[0])/(H[2]-H[0]),(H[3]-tu[:,1])/(H[3]-H[1])],1).clip(.01,.99)[u];leg(q,'hand',lambda f:w2[f].copy(),tn,W_=W_[u],X_=V_[u],N_=N_[u],wrap=False)
        if rumpf:
            k=(wf(g(G_ARM+G_HAND+G_BEIN+G_FUSS+G_KOPF))<.5)&(mitte[:,1]>rumpf[0])&(mitte[:,1]<rumpf[1]);u1=abroll(X*(1.8/s.H),RUMPF);leg(F[k],'rumpf',lambda f:u1[f].copy(),tn)
        if fuss:k=wf(g(G_FUSS))>.5;uu=np.stack([X[:,0]*6,X[:,2]*6+X[:,1]*3],1);leg(F[k],'haut',lambda f:uu[f].copy(),tn,wrap=False)
    def augapfel(s,E):
        lo,hi=E.min(0),E.max(0);c=(lo+hi)/2;r=(hi[1]-lo[1])/2*1.0;c=np.array([c[0],c[1],hi[2]-r]);th=np.array([0,28,52,74])*GR;ph=np.linspace(0,2*PI,9);d=np.stack([np.outer(np.sin(th),np.cos(ph)),np.outer(np.sin(th),np.sin(ph)),np.outer(np.cos(th),np.ones(9))],-1);V=c+d*r;u,v=.5+d[...,0]*r/.0288,.5-d[...,1]*r/.0288
        s.tuch(V,s.starr(V,Head=1),'auge','#ffffff',zu=False,nach=lambda q:q-c,uv=(u*.98+.01,v*.98+.01),decke=False)
    # ---------- Abschluss ----------
    def fertig(s,datei,staub='#8a7355',staubh=.32):
        """Umgebungsschatten in die Eckpunktfarben, Staub am Saum, GLB schreiben"""
        L=[(k,*t.fertig()) for k,t in s.T.items() if t];P=np.concatenate([x[1] for x in L]);N=np.concatenate([x[2] for x in L]);o=0;F=[]
        for x in L:F.append(x[4]+o);o+=len(x[1])
        F=np.concatenate(F);a,b,c=P[F[:,0]],P[F[:,1]],P[F[:,2]];m=(a+b+c)/3;q=np.cross(b-a,c-a);ar=np.linalg.norm(q,axis=1)/2;fn=q/np.maximum(ar[:,None]*2,1e-12);O_=np.zeros(len(P));pp=P+N*.002
        for i in range(0,len(P),256):
            v=m[None]-pp[i:i+256,None];d2=(v*v).sum(-1);d=np.sqrt(d2)+1e-9;ci=((v*N[i:i+256,None]).sum(-1)/d).clip(0,None);cj=abs((v*fn[None]).sum(-1)/d);O_[i:i+256]=(ar*ci*cj/(PI*d2+ar)*np.exp(-d2/.09)).sum(1)
        ao=np.clip(1.06-1.10*O_,.25,1);o=0;st=lin(staub)
        for (k,V,N_,U,F_,W,C) in L:
            z=np.where(C[:,3]>.5,.60+.40*ao[o:o+len(V)],ao[o:o+len(V)]);C[:,3]=0;C[:,:3]*=z[:,None];o+=len(V);y=sm(staubh,.0,V[:,1])*.55  # Haut bleibt heller, sonst wirken Gesichter unter Hüten schmutzig
            if staubh and k[1]=='waffe':C[:,:3]=C[:,:3]*(1-y[:,None])+(st*C[:,:3].max(1,keepdims=True)*1.0+st*.12*z[:,None])*y[:,None]
        if ZAEHL:print('   ',dict(sorted(s.zahl.items(),key=lambda t:-t[1])))
        s.schreiben(L,datei);return len(F)
    def schreiben(s,L,f):
        w=Writer();J=w.j;Nn=skel_nodes(w,s.p,s.R);ib=[];mats=['waffe','waffe_team'];nam={};R_=[]
        for b in BONES:M=np.eye(4);M[:3,:3]=s.R[b];M[:3,3]=s.p[b];ib.append(np.linalg.inv(M).T)
        for (kn,mat),V,N,U,F,W,C in L:
            o=np.argsort(-W,1)[:,:4];x=np.take_along_axis(W,o,1);x/=np.maximum(x.sum(1,keepdims=True),1e-9);wi=np.round(x*255);wi[:,0]+=255-wi.sum(1)
            nam.setdefault(kn,[]).append({'attributes':{'POSITION':w.acc(V.astype(np.float32),'VEC3',34962,True),'NORMAL':w.acc(N.astype(np.float32),'VEC3',34962),'TEXCOORD_0':w.acc(U.astype(np.float32),'VEC2',34962),'COLOR_0':w.acc(np.round(C.clip(0,1)*65535).astype(np.uint16),'VEC4',34962,norm=True),'JOINTS_0':w.acc(o.astype(np.uint8),'VEC4',34962),'WEIGHTS_0':w.acc(wi.astype(np.uint8),'VEC4',34962,norm=True)},'indices':w.acc(F.reshape(-1).astype(np.uint16 if len(V)<65536 else np.uint32),'SCALAR',34963),'material':mats.index(mat)})
        J['meshes']=[];kin=[0]
        for kn,pr in nam.items():J['meshes'].append({'name':kn or 'Mensch','primitives':pr});Nn.append({'name':kn or 'Mensch','mesh':len(J['meshes'])-1,'skin':0});kin.append(len(Nn)-1)
        bl=lambda n:{'name':'tex/'+n+'.webp','uri':'../poly/tex/'+n+'.webp','mimeType':'image/webp'}
        J.update(images=[bl('waffen'),bl('waffen_n')],samplers=[{'magFilter':9729,'minFilter':9987,'wrapS':10497,'wrapT':10497}],textures=[{'name':'tex/'+n+'.webp','sampler':0,'extensions':{'EXT_texture_webp':{'source':i}}} for i,n in enumerate(('waffen','waffen_n'))],extensionsUsed=['EXT_texture_webp'],extensionsRequired=['EXT_texture_webp'],materials=[{'name':n,'pbrMetallicRoughness':{'baseColorTexture':{'index':0},'metallicFactor':0,'roughnessFactor':.7},'normalTexture':{'index':1}} for n in mats],skins=[{'joints':list(range(len(BONES))),'inverseBindMatrices':w.acc(np.array(ib,np.float32),'MAT4'),'skeleton':0}])
        Nn.append({'name':'Figur','children':kin});J['nodes']=Nn;J['scenes']=[{'nodes':[len(Nn)-1]}];J['scene']=0;w.save(f)
