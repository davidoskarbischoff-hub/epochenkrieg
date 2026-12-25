"""Garderobe: Kleidungsstücke und alle Figuren.  python3 garderobe.py MAKEHUMAN ARBEIT ZIEL [muster]  -> ZIEL/<name>.glb (danach tierklein.mjs)"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from schneider import *
MM='macrodetails/universal-male-young-maxmuscle-averageweight';MANN=lambda m=.3:{'macrodetails/caucasian-male-young':1,MM:m};AFR=lambda m=.35:{'macrodetails/african-male-young':1,MM:m};FRAU={'macrodetails/caucasian-female-young':1}
kreis=lambda n:np.linspace(-PI,PI,n,endpoint=False)
def als(f,az):return f(az) if callable(f) else np.full(np.shape(az),float(f))
def ueber(az,vorn,seite,hinten):
    """Wert je Winkel: weich von vorn über die Seite nach hinten"""
    t=abs(wink(np.asarray(az,float)))/(PI/2);return np.where(t<1,vorn+(seite-vorn)*sm(0,1,t),seite+(hinten-seite)*sm(0,1,t-1))
def rausch2(F,a,b,n=5,k=1.):
    """weiche Zufallsfläche, a periodisch in 2π"""
    o=0
    for i in range(n):o=o+np.sin(F.rg.integers(1,5)*a+F.rg.uniform(8,34)*k*b+F.rg.uniform(0,6.3))
    return o/np.sqrt(n/2)
def gewand(F,k,c,oben=.93,unten=1.0,n=24,dome=6,zyl=8,ab=.008,Ry=.07,Ra=.13,team=False,falten=.004,taille=None,saum='u',mass=1.,ao=1.,zu=True,az=None,borte=None,form=None,starr=None,kuppel=0.,auf=False,**o):
    """Oberteil vom Hals (oben = Kuppelhöhe 0..1 oder Funktion des Winkels) bis unten (Höhe oder Funktion). taille = (Höhe, Einschnürung, Bausch darüber)"""
    az=kreis(n) if az is None else az;n=len(az);un=als(unten,az);ob=als(oben,az);R=[F.yc+ob*t+als(kuppel,az)*(1-t) for t in np.linspace(1,0,dome,endpoint=True)] if not zyl else [F.yc+ob*t for t in np.linspace(1,0,dome,endpoint=False)]+[F.yc+(un-F.yc)*t for t in np.linspace(0,1,zyl)];H=np.stack(R);AZ=np.broadcast_to(az,H.shape);rn=rausch2(F,AZ,H)*falten*sm(1,.55,(H-F.yc))
    if taille:yb,ein_,bau=taille;rn=rn-ein_*np.exp(-((H-yb)/.030)**2)+bau*np.exp(-((H-yb-.055)/.038)**2)*(1+.35*np.cos(AZ*max(6,n//4)))
    if form:rn=rn+form(AZ,H)
    P=F.ort(AZ,H,ab+rn,Ry,Ra,beine=True);W=F.gew(P,(0,1,2));tief=H<F.p['UpperLeg.L'][1]+.04
    if tief.any():W=np.where(tief[...,None],F.rockgew(P),W)
    if starr:W=F.starr(P,**starr)
    if auf:W=F.gewo(P,9)
    F.tuch(P,W,k,c,zu=zu,saum=saum+('' if zu else 'lr'),team=team,mass=mass,ao=ao,**o)
    if borte:kante(F,P,W,borte,zu)
    return P,W
def kante(F,P,W,borte,zu=True,unten=True):
    """gewebtes Band auf der Kante eines Stoffgitters: borte = (Kachel, Farbe, Höhe[, Team])"""
    bk,bc,bh=borte[:3];i,j=(-1,-2) if unten else (0,1);q=P[i]+(P[j]-P[i])*min(1,bh/np.linalg.norm(P[j]-P[i],axis=1).mean());du=(np.roll(P[i],-1,0)-np.roll(P[i],1,0)) if zu else np.gradient(P[i],axis=0);nn=ein(np.cross(du,P[j]-P[i]));nn*=np.sign((nn*(P[i]-P[i].mean(0))).sum())or 1.;G=[q+nn*.0025,P[i]+nn*.0025];w=[W[j],W[i]];F.tuch(np.stack(G if unten else G[::-1]),np.stack(w if unten else w[::-1]),bk,bc,zu=zu,decke=False,team=len(borte)>3)
def rock(F,k,c,oben=1.045,unten=.55,falten=12,n=None,m=6,ab=.006,tiefe=.022,weit=.05,team=False,saum='u',mass=1.,borte=None,schlitz=None,anteil=.93,az=None,Ra=.30,innen=.10,**o):
    """Rock unter dem Gürtel: fällt von der Hüfte, tiefe = Faltentiefe am Saum, weit = Ausstellung; schlitz = (Winkel, halbe Öffnung am Saum) in Grad lässt ihn dort offen"""
    zu=schlitz is None and az is None;n=n or falten*4
    if az is None:az=kreis(n) if zu else np.linspace(schlitz[0]*GR+.01,schlitz[0]*GR+2*PI-.01,n+1)
    un=als(unten,az);z0=F.z0(.95);r=None;R=[];ph=F.rg.uniform(0,6.3,4);st=falten*(az+.10*np.sin(2*az+ph[0])+.07*np.sin(3*az+ph[1]))+ph[2];am=.75+.25*np.sin(2*az+ph[3])+.18*np.sin(5*az+ph[0]);w=2*abs(np.cos(st/2))**.8-1.15
    for t in np.linspace(0,1,m+1):
        y=oben+(un-oben)*t;q=F.ort(az,y,ab,.10,Ra,beine=True);re=np.hypot(q[:,0],q[:,2]-F.z0(y));re=nd.gaussian_filter1d(re,n/40,mode='wrap' if zu else 'nearest');r=re if r is None else np.maximum(re,r*.995);a2=az if zu or not schlitz else az+schlitz[1]*GR*t*np.interp(np.linspace(0,1,len(az)),[0,.12,.88,1],[1,.3,-.3,-1]);R.append(np.stack([np.sin(a2)*(r+weit*t**1.15+w*am*tiefe*t**.75),y+.006*np.sin(3*az+ph[1])*t,np.cos(a2)*(r+weit*t**1.15+w*am*tiefe*t**.75)+F.z0(y)*(1-t)+z0*t],1))
    P=np.stack(R);W=F.rockgew(P,anteil);F.tuch(P,W,k,c,zu=zu,saum=saum+('' if zu else 'lr'),vd=innen,team=team,mass=mass,ganz=zu,**o)
    if borte:kante(F,P,W,borte,zu)
    return P,W
def aermel(F,k,c,von=-.03,bis=None,ab=.007,n=12,m=9,weit=(),falten=.004,team=False,saum='u',Rs=.05,Ra=.06,seiten='LR',mass=1.,borte=None,arten=(1,),**o):
    """Ärmel: weit = Stützwerte (Meter ab Schulter, zusätzliche Weite)"""
    ax=F.achse('arm');bis=ax.l1+ax.l2-.01 if bis is None else bis;L=[]
    for S in seiten:
        q=np.linspace(von,bis,m);a=kreis(n);Q_,A_=np.meshgrid(q,a,indexing='ij');e=np.exp(-((Q_-ax.l1)/.07)**2);fa=falten*(rausch2(F,A_,Q_,5,1.6)*.8+1.6*e*np.sin(Q_*70+1.5*np.sin(A_)+F.rg.uniform(0,6)))
        w=weich([x for x,_ in weit],[y for _,y in weit],q)[:,None] if weit else 0;P=F.glied('arm',S,Q_,A_,ab+w*(1+.12*np.where(np.arange(n)%2,1,-1))+fa,Rs,Ra);W=F.gew(P,(0,1,2,5,6));F.tuch(P,W,k,c,team=team,saum=saum,mass=mass,**o);L.append((P,W))
        if borte:bk,bc,bh=borte[:3];ct=P.mean(1,keepdims=True);q2=P[-1]+(P[-2]-P[-1])*min(1,bh/np.linalg.norm(P[-2]-P[-1],axis=1).mean());r=np.stack([q2,P[-1]]);F.tuch(r+ein(r-ct[-1:])*.0025,np.stack([W[-2],W[-1]]),bk,bc,decke=False,team=len(borte)>3)
    return L
def hose(F,k,c,bis=None,von=-.01,ab=.007,n=14,m=10,weit=(),falten=.004,team=False,saum='u',becken=True,mass=1.,Rs=.06,Ra=.08,seiten='LR',**o):
    ax=F.achse('bein');bis=ax.L-.02 if bis is None else bis
    if becken:
        az=kreis(20);hs=[1.06,1.0,.95,.905,.875];P=np.stack([F.ort(az,h*F.H/1.8,ab,.05,.14,beine=True) for h in hs]);c0=np.array([0,0,F.z0(.9)]);P[3:]=(P[3:]-c0)*[[[.93,1,.93]],[[.45,1,.60]]]+c0;F.tuch(P,F.gew(P,(0,3,4)),k,c,team=team,mass=mass,**o)
    for S in seiten:
        q=np.linspace(von,bis,m);a=kreis(n);Q_,A_=np.meshgrid(q,a,indexing='ij');e=np.exp(-((Q_-ax.l1)/.08)**2);fa=falten*(rausch2(F,A_,Q_,5,1.3)*.8+1.4*e*np.sin(Q_*60+1.5*np.sin(A_)+F.rg.uniform(0,6)));w=weich([x for x,_ in weit],[y for _,y in weit],q)[:,None] if weit else 0
        P=F.glied('bein',S,Q_,A_,ab+w*(1+.12*np.where(np.arange(n)%2,1,-1))+fa,Rs,Ra);F.tuch(P,F.gewb(P,S,Q_),k,c,team=team,saum=saum,mass=mass,**o)
def fussrahmen(F):
    a,b=F.p['Foot.L'],F.p['PT.L'];f=ein((b-a)*[1,0,1]);return np.array([a[0],0,a[2]]),f,np.array([f[2],0,-f[0]])
def fussring(F,S,ab,hoch=.10,n=12):
    """liefert Funktion (Meter ab Knöchel) -> Ring um den Fuss, dazu Anfang/Ende und Rahmen"""
    P,A_,W=F.seite(S);o0,f,g=fussrahmen(F);M=(A_==7)&(P[:,1]<hoch+.02);v=P[M]-o0;s_,l,y=v@f,v@g,P[M][:,1];lo,hi=s_.min(),s_.max();a=kreis(n)
    def ring(x,fz=1.):
        x0=np.clip(x,lo+.012,hi-.012);w=np.exp(-((s_-x0)/.02)**2)+1e-9;lc=(l*w).sum()/w.sum();yc=min(.045,.5*y[abs(s_-x0)<.02].max());r=np.hypot(l-lc,y-yc);t=np.arctan2(l-lc,y-yc);da=abs(wink(t[None]-a[:,None]));z=(r[None]-(s_[None]-x0)**2/.10-(r[None]*da)**2/.09);z[da>1.3]=0;rr=z.max(1)+ab;p=o0+f*x+np.outer(np.sin(a)*rr*fz,g)+g*lc;p[:,1]=np.maximum(yc+np.cos(a)*rr*fz,.004);return p
    return ring,lo,hi,(o0,f,g,s_,l,y)
def sohle(F,c='#2b1d14',ab=.007,spitz=0.,dick=.020,rand=.002):
    """Sohle: Umriss aus der grössten Breite der Schuhringe"""
    for S in 'LR':
        ring,lo,hi,(o0,f,g,*_)=fussring(F,S,ab,n=24);X=[(lo-.006,.60),(lo+.020,.97),(.01,1),(.075,1),(.145,1),(hi-.022,.97),(hi+.004+spitz*.6,.62),(hi+.012+spitz,.12)];L_=[];R_=[]
        for x,fz in X:p=(ring(x)-o0)@g;m=(p.max()+p.min())/2;w=(p.max()-p.min())/2*fz*.97+rand;L_.append((x,m-w));R_.append((x,m+w))
        U=np.array(L_+R_[::-1]);c0=U.mean(0);rg=lambda y_,f_:o0+np.outer(c0[0]+(U[:,0]-c0[0])*f_,f)+np.outer(c0[1]+(U[:,1]-c0[1])*f_,g)+[0,y_,0];Q_=np.stack([rg(dick,.95),rg(dick-.005,1.),rg(-.004,.985)]);Q_=Q_ if S=='L' else Q_*[-1,1,1];F.tuch(Q_,F.gew(Q_,(7,8)),'leder',c,nach=lambda z:z-z[0].mean(0),decke=False,hk=0)
def schuh(F,k,c,ab=.007,spitz=0.,sohle_='#33241a',hoch=.10,team=False,n=10,**o):
    """Schuh als Schlauch von der Ferse bis zur Spitze, dazu Sohle"""
    for S in 'LR':
        ring,lo,hi,_=fussring(F,S,ab,hoch,n);R=[]
        for x,fz in((lo-.006,.60),(lo+.022,.98),(-.01,1),(.04,1),(.09,1),(.145,1),(hi-.03,1),(hi-.004,.82),(hi+.012+spitz,.30)):
            p=ring(x,fz)
            if fz in(.82,.30):p[:,1]=np.minimum(p[:,1],.05)+(.012*spitz/.05 if fz==.30 else 0)
            R.append(p)
        R=[R[0].mean(0)+(R[0]-R[0].mean(0))*.05]+R+[R[-1].mean(0)+(R[-1]-R[-1].mean(0))*.05];R=np.stack(R);R=R if S=='L' else R*[-1,1,1];F.tuch(R,F.gew(R,(7,8)),k,c,team=team,dreh=True,nach=lambda z:z-z.mean(1,keepdims=True),**o)
    sohle(F,sohle_,-.002,spitz)
def sandale(F,c='#5a3820',hoch=3):
    """Sohle, Riemen über den Spann und um den Knöchel"""
    sohle(F,c,.004,0,.018);ax=F.achse('bein')
    for S in 'LR':
        ring,lo,hi,_=fussring(F,S,.004)
        for x in(.055,.105,.150):R=np.stack([ring(x-.009),ring(x+.009)]);R=R if S=='L' else R*[-1,1,1];F.tuch(R,F.gew(R,(7,8)),'leder',c,nach=lambda z:z-z.mean(1,keepdims=True),decke=False,dreh=True)
        for i in range(hoch):q=ax.L-.045-i*.055;a=kreis(10);R=F.glied('bein',S,np.stack([np.full(10,q-.008+.012*np.cos(a*1+i*PI)),np.full(10,q+.008+.012*np.cos(a+i*PI))]),np.stack([a,a]),.004,.05,.06,mit=(7,));F.tuch(R,F.gew(R,(3,4,7,8)),'leder',c,decke=False)
def schaft(F,k,c,hoehe=.33,ab=.009,n=14,m=6,weit=(),team=False,saum='o',unten=.075,rand=None,falten=.003,**o):
    """Stiefelschaft vom Knöchel bis zur Höhe"""
    ax=F.achse('bein')
    for S in 'LR':
        top=ax.l1+(F.p['LowerLeg.L'][1]-hoehe)/(F.p['LowerLeg.L'][1]-F.p['Foot.L'][1])*ax.l2;bot=ax.L-(unten-F.p['Foot.L'][1])/(F.p['LowerLeg.L'][1]-F.p['Foot.L'][1])*ax.l2;q=np.linspace(top,bot,m);a=kreis(n);Q_,A_=np.meshgrid(q,a,indexing='ij');w=weich([x for x,_ in weit],[y for _,y in weit],q)[:,None] if weit else 0
        P=F.glied('bein',S,Q_,A_,ab+w+falten*rausch2(F,A_,Q_,5,1.8),.07,.09,mit=(7,));W=F.gewb(P,S);F.tuch(P,W,k,c,team=team,saum=saum,**o)
        if rand:rk,rc,rh=rand[:3];r=F.glied('bein',S,np.stack([q[:1]*0+top-.004,q[:1]*0+top+rh/2,q[:1]*0+top+rh])@np.ones((1,n)),np.stack([a]*3),.0065,.05,.08,mit=(7,));F.tuch(r,F.gewb(r,S),rk,rc,saum='ou',team=len(rand)>3)
def guertel(F,y=1.03,hoehe=.045,k='leder',c='#4a2c18',ab=.003,dick=.006,n=26,kipp=0.,schnalle='#c9a24e',Ra=.3,lang=None,team=False):
    """Gürtel um die Taille; kipp = vorn tiefer; schnalle = Farbe; lang = Länge des herabhängenden Endes"""
    az=kreis(n);yy=y-kipp*np.cos(az);h=hoehe/2;P=np.stack([F.ort(az,yy+q*h,ab+d,.03,Ra,beine=True) for q,d in((1.,-.002),(.86,dick),(-.86,dick),(-1.,-.002))]);r=np.linalg.norm(P[1:3].mean(0)-[0,0,F.z0(y)],axis=1);W=F.gewo(P);F.tuch(P,W,k,c,dreh=False,team=team)
    v=F.ort(np.zeros(1),np.array([y-kipp]),ab+dick,.03,Ra,beine=True)[0]
    if schnalle:
        b,hh=hoehe*.62,hoehe*.66;R=[]
        for q in(1.,.62):
            for z in(0,1):R.append((q,z))
        rg=lambda q,z:np.array([[np.sign(np.cos(t))*b*q*min(1,abs(np.cos(t))*1.45),np.sign(np.sin(t))*hh*q*min(1,abs(np.sin(t))*1.45),z] for t in np.linspace(0,2*PI,12,endpoint=False)]);G=np.stack([rg(1.,0),rg(.97,.006),rg(.66,.006),rg(.62,0)])+v+[0,0,.001];F.tuch(G,F.starr(G,Hips=.5,Abdomen=.5),'blech',schnalle,nach=lambda z:np.stack([z[0]-v,z[1]-v+[0,0,.02],z[2]*0+[0,0,1.],v-z[3]+[0,0,.02]]),decke=False)
    if lang:
        t=np.linspace(0,1,5);x0=.035;G=np.stack([np.stack([v+[x0+d*.55*hoehe+.02*q,-lang*q-hoehe*.2,.006+.010*np.sin(q*2.5)] for d in(-1,1)]) for q in t]);F.tuch(G,F.rockgew(G,.6),k,c,zu=False,nach=[0,0,1.],decke=False,dreh=True,team=team)
    return v
def drehteil(F,prof,k,c,mitte,sx=1.,sz=1.,n=20,mod=None,W=None,saum='',zu=True,az=None,**o):
    """Drehkörper um die Hochachse: prof = [(Radius, Höhe)...] von oben nach unten; mod(az,i,r,y) verformt; Gewicht: Kopf"""
    az=kreis(n) if az is None else az;P=[]
    for i,(r,y) in enumerate(prof):
        r_,y_=(np.full(len(az),float(r)),np.full(len(az),float(y)));r_,y_=mod(az,i,r_,y_) if mod else (r_,y_);P.append(np.stack([np.sin(az)*r_*sx,y_,np.cos(az)*r_*sz],1)+mitte)
    P=np.stack(P);F.tuch(P,F.starr(P,Head=1) if W is None else W(P),k,c,zu=zu,saum=saum,**o);return P
def param(F,p):
    """3D-Punkte -> (Winkel, Höhe h) der Rumpfhülle"""
    p=np.asarray(p,float);y=p[...,1];z=F.z0(y);az=np.arctan2(p[...,0],p[...,2]-z);q=p-[0,F.yc,F.z0(F.yc)];a2=np.arctan2(q[...,0],q[...,2]);ph=np.arctan2(q[...,1],np.hypot(q[...,0],q[...,2]));o=y>F.yc;return np.where(o,a2,az),np.where(o,F.yc+ph/F.halsw(a2),y)
def fleck(F,az0,h0,b,h,k,c,m=4,n=4,ab=.003,Ry=.05,Ra=.09,saum='oulr',form=None,W=None,**o):
    """aufgenähtes Rechteck (Tasche, Wappen, Leiste): Mitte (az0,h0), Breite, Höhe in Metern; form(x,y) verformt (−1..1)"""
    p0=F.ort(np.array([az0]),np.array([h0]),ab)[0];e=np.array([np.cos(az0),0,-np.sin(az0)]);x,y=np.meshgrid(np.linspace(-1,1,n),np.linspace(1,-1,m));u,v=(x+1)/2,(1-y)/2
    if form:x,y=form(x,y)
    G=p0+x[...,None]*e*b/2+y[...,None]*np.array([0,h/2,0]);a,q=param(F,G);P=F.ort(a,q,ab,Ry,Ra,beine=True);uv=(u*.98+.01,v*.98+.01) if k in('tasche','loeffel','gabel') else None;F.tuch(P,F.gewo(P) if W is None else W(P),k,c,zu=False,saum=saum,nach=lambda z:(z-[0,0,F.z0(1.1)])*[1,0,1],uv=uv,**o);return P
def wappen(F,az0,h0,g,c=.9,ab=.003,**o):
    """Löffel (Blau) und Gabel (Rot) übereinander; das Spiel blendet das falsche aus"""
    for i,k in enumerate(('loeffel','gabel')):fleck(F,az0,h0,g,g,k,c,5,5,ab,saum='',team=True,knoten=f'wappen_{i}',decke=False,**o)
def riemen(F,pts,br=.04,k='leder',c='#4a2c18',ab=.003,dick=.005,n=14,zu=False,Ry=.04,Ra=.08,team=False,W=None,**o):
    """Riemen über den Rumpf: pts = [(az in Grad, h), …]"""
    p=np.array(pts,float);P=kurve(F.ort(p[:,0]*GR,p[:,1],ab),n,zu)
    if zu:P=P[:-1]
    a,h=param(F,P);P=F.ort(a,h,ab,Ry,Ra);t=(np.roll(P,-1,0)-np.roll(P,1,0)) if zu else np.gradient(P,axis=0);t=ein(t);N=ein(P-np.where((P[:,1:2]>F.yc),[0,F.yc,F.z0(F.yc)],np.stack([P[:,0]*0,P[:,1],F.z0(P[:,1])],1)));b=ein(np.cross(t,N));R=[]
    for x,d in((-1,-.002),(-.84,dick),(.84,dick),(1,-.002)):a,h=param(F,P+b*x*br/2);R.append(F.ort(a,h,ab+d,Ry,Ra,beine=True))
    R=np.stack(R);F.tuch(R,F.gewo(R) if W is None else W(R),k,c,zu=zu,nach=lambda z:np.broadcast_to(N if not zu else np.concatenate([N,N[:1]]),z.shape),team=team,**o);return P
def platte(F,art,q0,q1,a0,a1,k='blech',c='#b8bcc2',m=4,n=7,ab=.010,wolb=.008,seiten='LR',Rs=.18,Ra=.12,saum='oulr',grat=0.,W=None,form=None,rand=None,mit=(),**o):
    """starre Schiene am Arm oder Bein: q0..q1 Meter ab Gelenk, a0..a1 Grad"""
    for S in seiten:
        u,v=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,m));q=(q0+q1)/2+v*(q1-q0)/2;a=((a0+a1)/2+u*(a1-a0)/2)*GR
        if form:q=q+form(u,v)
        P=F.glied(art,S,q,a,ab+wolb*(1-u**4)*(1-v**2)+grat*np.exp(-(u/.12)**2),Rs,Ra,mit=mit);w=F.gew(P).reshape(-1,len(BONES)).mean(0) if W is None else (W if S=='L' else W[LR]);WW=np.broadcast_to(w,P.shape[:2]+(len(BONES),));mi=F.glied(art,S,np.array([(q0+q1)/2]),np.array([(a0+a1)/2*GR]),-.05)[0];F.tuch(P,WW,k,c,zu=False,saum=saum,nach=lambda z:z-mi,**o)
        if rand:
            rk,rc,rh=rand
            for i,j in((0,1),(-1,-2)):r=np.stack([P[i],P[i]+(P[j]-P[i])*min(1,rh/np.linalg.norm(P[j]-P[i],axis=1).mean())]);r=r+ein(r-mi)*.002;F.tuch(r,WW[:2],rk,rc,zu=False,nach=lambda z:z-mi,decke=False)
def roehre(F,pts,r,k,c,W,n=6,team=False,knoten='',deckel=True,mass=1.):
    """Rohr entlang von Punkten, W = Gewicht (ein Vektor oder je Punkt)"""
    P=np.asarray(pts,float);m=len(P);t=ein(np.gradient(P,axis=0));h=np.array([0,1.,0]) if abs(t[:,1]).mean()<.8 else np.array([0,0,1.]);x=ein(np.cross(t,h));y=np.cross(x,t);w=np.linspace(-PI,PI,n,endpoint=False);r=np.broadcast_to(np.asarray(r,float),(m,));G=P[:,None]+(x[:,None]*np.cos(w)[None,:,None]+y[:,None]*np.sin(w)[None,:,None])*r[:,None,None];W=np.broadcast_to(np.asarray(W)[...,None,:] if np.ndim(W)>1 else W,(m,n,len(BONES)))
    if deckel:G=np.concatenate([P[:1,None].repeat(n,1),G,P[-1:,None].repeat(n,1)]);W=np.concatenate([W[:1],W,W[-1:]])
    F.tuch(G,W,k,c,team=team,knoten=knoten,mass=mass,decke=False,dreh=False,nach=lambda z:z-np.concatenate([P[:1]-t[:1]*.01,P,P[-1:]+t[-1:]*.01] if deckel else [P])[:,None])
def besteck3d(F,ort,hoehe,W,c='#d9b04c',k='blech',vor=(0,0,1.)):
    """goldener Löffel bzw. goldene Gabel, aufrecht (Helmzier): zwei Knoten"""
    o=np.asarray(ort,float);z=np.asarray(vor,float);x=np.cross([0,1.,0],z);y=np.array([0,1.,0]);w=W
    for i in(0,1):
        kn=f'wappen_{i}';roehre(F,[o,o+y*hoehe*.30,o+y*hoehe*.52],[hoehe*.050,hoehe*.032,hoehe*.045],k,c,w,6,knoten=kn)
        if i==0:
            a=np.linspace(0,2*PI,11)[:-1];R=[]
            for f,d in((.0,.055),(.55,.045),(.95,.0),(1.,-.02),(.92,-.012),(.5,-.075),(0.,-.095)):R.append(o+y*hoehe*.74+x*np.cos(a)[:,None]*hoehe*.17*f+y*np.sin(a)[:,None]*hoehe*.26*f+z*hoehe*-d)
            R=np.stack(R);F.tuch(R,np.broadcast_to(w,R.shape[:2]+(len(BONES),)),k,c,knoten=kn,decke=False,nach=lambda q:np.stack([-z*np.ones_like(q[0])]*3+[ein(q[3]-(o+y*hoehe*.74))]+[z*np.ones_like(q[0])]*3))
        else:
            B=o+y*hoehe*.52
            for q in(-1,-.33,.33,1):roehre(F,[B,B+x*hoehe*.15*q+y*hoehe*.10,B+x*hoehe*.15*q+y*hoehe*.46],[hoehe*.045,hoehe*.034,hoehe*.018],k,c,w,5,knoten=kn)
EISEN,HELL,BRONZE,MESSING,GOLD='#858a91','#9aa0a8','#c98d48','#cfa24e','#e2b850'
KW=lambda F,n='Head':F.starr(np.zeros((1,3)),**{n:1})[0]
def haube(F,k,c,ab=.012,weite=44,stirn=38,kinn=-40,n=18,kragen=(.95,.86),hals=.012,spitz=0.,R=.09,team=False,saum='lru',kweite=0.,**o):
    """Kettenhaube, Kapuze, Gugel: um den Kopf mit Gesichtsöffnung, unten über den Hals bis auf die Schultern (kragen = Kuppelhöhen)"""
    el=np.array([88,68,50,stirn+2,stirn-8,stirn-18,stirn-30,-8,-22,kinn+6,kinn-6.]);we=np.array([0,0,0,0,.62,.86,.98,1,.92,.62,0.])*weite;R_=[]
    for e,w in zip(el,we):
        az=np.linspace(w,360-w,n+1)*GR;sp=spitz*np.exp(-(wink(az-PI)/.7)**2)*np.exp(-((e-38)/22)**2);R_.append(F.kopf(az,np.full(n+1,e*GR),ab+sp,R,ohne='no'))
    az=np.linspace(0,360,n+1)*GR;y=1.548*F.H/1.8;R_.append(np.stack([np.sin(az)*(.070+hals),np.full(n+1,y),np.cos(az)*(.073+hals)+.034],1))
    for j,t in enumerate(kragen):R_.append(F.ort(az,np.full(n+1,F.yc+t),.006+hals*.4+kweite*(j+1)/len(kragen)+.0035*np.cos(az*9)*(j+1)/len(kragen),.05,.10,arme=.35+.45*j/len(kragen)))
    P=np.stack(R_);W=F.gew(P);W[:9]=KW(F);W[9:11]=W[9:11]*.3+KW(F)*.7;F.tuch(P,W,k,c,zu=False,saum=saum,team=team,nach=lambda z:z-F.kc*[1,.98,1],**o);return P
def haare(F,c='#3a2517',stirn=42,seite=4,nacken=-34,dick=.016,n=26,m=7,lang=0.,wirr=.004,weit=0.,k='haar',start=88,**o):
    """Haarkappe bis zum Haaransatz; lang = Länge unter dem Nacken"""
    a=kreis(n);g=abs(a)/GR;li=np.interp(g,[0,30,55,72,95,125,180],[stirn,stirn-1,stirn-8,seite-6,seite+4,(seite+nacken)/2,nacken]);z=np.where(np.arange(n)%2,3.,-3.);li=li+z+F.rg.uniform(-2,2,n);R_=[]
    for t in np.linspace(0,1,m):e=start+(li-start)*t;R_.append(F.kopf(a,e*GR,dick*(1-.75*t**4)*(1 if start>80 else sm(-.05,.2,t))+wirr*(rausch2(F,a,np.full(n,t),4)+.6*z/3*min(1,t*2)),.06,ohne='o'))
    P=np.stack(R_);W=np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)).copy()
    if lang:
        hin=sm(60,95,g);q=P[-1];Z_=[]
        for t in(.35,.7,1.):p=q+np.stack([np.sin(a)*(.012+weit)*t,-lang*t*hin*(1+.12*z/3),np.cos(a)*(.012+weit)*t-.015*t],1);p=np.where(hin[:,None]>.05,p,q-[0,.002*t,0]);Z_.append(p)
        P=np.concatenate([P,np.stack(Z_)]);w2=F.gew(np.stack(Z_));W=np.concatenate([W,w2*.45+KW(F)*.55])
    F.tuch(P,W,k,c,saum='',nach=lambda z:z-F.kc,**o);return P
def bart(F,c='#3a2517',lang=.03,dick=.014,voll=78,oben=1.632,n=15,m=6,wirr=.003,k='haar',**o):
    a=np.linspace(-voll,voll,n)*GR;g=abs(a)/GR;h=F.H/1.8;yo=np.interp(g,[0,18,30,55,78],[oben,oben,1.618,1.632,1.672])*h;yu=np.interp(g,[0,20,45,78],[1.578,1.576,1.592,1.640])*h;R_=[];z=np.where(np.arange(n)%2,1.,-1.)
    for t in np.linspace(0,1,m):
        y=yo+(yu-yo)*t;u=lang*np.interp(g,[0,25,60,78],[1,.8,.25,0])*sm(.45,1,t);p=F.kopf(a,np.maximum(y,1.583*h),dick*np.sin(PI*min(1,.12+t*.9))**.6+wirr*z*t,.035,'zyl','n');p[:,1]=y-u*(1+.15*z);p[:,2]-=u*.12;R_.append(p)
    P=np.stack(R_);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),k,c,zu=False,saum='',nach=lambda q:q-F.kc,decke=False,**o)
def schnurrbart(F,c='#3a2517',l=.05,hoch=.012,dick=.0075):
    h=F.H/1.8
    for x in(1,-1):roehre(F,np.array([[x*.003,1.634*h,.168],[x*.020,1.629*h,.166],[x*(.020+l*.5),1.618*h,.146],[x*(.018+l*.9),1.620*h+hoch*.5,.126],[x*(.020+l),1.624*h+hoch,.122]]),[dick*.8,dick*1.1,dick*.9,dick*.5,dick*.15],'haar',c,KW(F),6)
def helm(F,prof,k='blech',c=HELL,sz=1.22,n=20,mod=None,saum='u',mitte=(0,0,.052),**o):return drehteil(F,prof,k,c,np.array(mitte),1.,sz,n,mod,saum=saum,nach=lambda z:z-np.array(mitte)-[0,1.70*F.H/1.8,0],**o)
def kamm(F,el0,el1,r0,r1,dick=.018,k='haar',c=.85,team=True,mitte=(0,1.715,.052),sz=1.22,n=12,ende=.6,**o):
    """Helmbusch entlang der Mittellinie, el in Grad von vorn (0) über den Scheitel (90) nach hinten (180)"""
    a=np.linspace(el0,el1,n)*GR;m=np.array(mitte);d=np.stack([a*0,np.sin(a),np.cos(a)],1);t=np.linspace(0,1,n);r2=r0+(r1-r0)*np.minimum(1,np.minimum(t/.12+ende,(1-t)/.12+ende))*(1+.05*np.sin(t*37));sk=np.array([1,1,sz]);R_=[]
    for x,f in((-1,0),(-1.5,.5),(0,1),(1.5,.5),(1,0)):R_.append(m+d*sk*(r0+(r2-r0)*f)[:,None]+[x*dick/2,0,0])
    P=np.stack(R_);F.tuch(P,F.starr(P,Head=1),k,c,zu=False,saum='',team=team,nach=lambda z:np.stack([z[0]*0+[-1,0,0],z[1]*0+[-1,0,0],z[2]-m,z[3]*0+[1,0,0],z[4]*0+[1,0,0]]),decke=False,mass=.7,**o)
def feder(F,pts,br=.045,c=.9,team=True,W=None,k='haar',nach=(1.,0,0),**o):
    """Feder oder Federbusch: gewölbtes Blatt entlang einer Kurve"""
    P=kurve(np.array(pts,float),8);t=ein(np.gradient(P,axis=0));b=ein(np.cross(t,np.asarray(nach,float)));u=np.linspace(0,1,len(P));w=br*np.sin(PI*np.clip(u*.93+.05,0,1))**.6;nn=ein(np.cross(b,t));G=np.stack([P-b*w[:,None]*.5-nn*w[:,None]*.18,P,P+b*w[:,None]*.5-nn*w[:,None]*.18],1);F.tuch(G,np.broadcast_to(KW(F) if W is None else W,G.shape[:2]+(len(BONES),)),k,c,zu=False,saum='',team=team,nach=lambda z:np.broadcast_to(nn[:,None],z.shape),decke=False,mass=.5,**o)
def kissen(F,mitte,gr,k,c,W,R=None,e=.45,m=6,n=12,team=False,**o):
    """runder Kasten: Tasche, Tornister, Beutel"""
    a=np.linspace(PI/2,-PI/2,m);b=kreis(n);p=lambda x:np.sign(x)*abs(x)**e;V=np.stack([np.outer(p(np.cos(a)),p(np.sin(b))),np.outer(p(np.sin(a)),np.ones(n)),np.outer(p(np.cos(a)),p(np.cos(b)))],-1)*np.array(gr)/2
    if R is not None:V=V@np.asarray(R).T
    P=V+np.asarray(mitte);F.tuch(P,np.broadcast_to(W,P.shape[:2]+(len(BONES),)) if np.ndim(W)==1 else W,k,c,team=team,nach=lambda z:z-mitte,decke=o.pop('decke',False),**o);return P
def drehung(x=0,y=0,z=0):
    c,s=np.cos(np.array([x,y,z])*GR),np.sin(np.array([x,y,z])*GR);return np.array([[c[1],0,s[1]],[0,1,0],[-s[1],0,c[1]]])@np.array([[1,0,0],[0,c[0],-s[0]],[0,s[0],c[0]]])@np.array([[c[2],-s[2],0],[s[2],c[2],0],[0,0,1]])
def streifen(F,y0,y1,n=16,k='leder',c='#6b4426',ab=.006,weit=.03,br=.86,spitz=False,team=False,knopf=None,von=-180,bis=180,Ra=.25):
    """Lederstreifen (Pteryges) rings um die Hüfte"""
    for i in range(n):
        a0,a1=[(von+(bis-von)*(i+.5+q*br/2)/n)*GR for q in(-1,1)];R_=[]
        for t in(0,.5,1.):y=y0+(y1-y0)*t+F.rg.uniform(-.004,.004)*t;q=F.ort(np.array([a0,a1]),np.array([y,y]),ab,.12,Ra,beine=True);r=np.hypot(q[:,0],q[:,2]-F.z0(y))+weit*t;R_.append(np.stack([np.sin([a0,a1])*r,[y,y],np.cos([a0,a1])*r+F.z0(y)],1))
        P=np.stack(R_);F.tuch(P,F.rockgew(P),k,c,zu=False,saum='u',team=team,nach=lambda z:(z-[0,0,F.z0(.9)])*[1,0,1],decke=False,ganz=False)
        if knopf:p=P[2].mean(0)+(P[1].mean(0)-P[2].mean(0))*.12;e=ein((p-[0,p[1],F.z0(.9)]));niet(F,p+e*.001,e,.009,knopf,F.rockgew(p[None])[0])
def niet(F,p,n,r,c,W,k='blech'):
    """Zierniete, Knopf: flache Kuppel aus 6 Dreiecken"""
    n=ein(np.asarray(n,float));x=ein(np.cross(n,[.1,1.,.05]));y=np.cross(n,x);a=np.linspace(0,2*PI,7)[:-1];V=np.concatenate([[p+n*r*.55],p+(x*np.cos(a)[:,None]+y*np.sin(a)[:,None])*r]);F.stueck(V,[[0,i+1,(i+1)%6+1] for i in range(6)],W,k,c,np.stack([V[:,0]*3,V[:,1]*3],1),N=np.concatenate([[n],ein((V[1:]-p)+n*r*.6)]))
def umhang(F,k,c,unten=.35,von=100,oben=.93,vorn=None,n=22,m=9,ab=.012,weit=.10,tiefe=.028,falten=9,team=True,borte=None,schulter=.0,**o):
    """Umhang über Schultern und Rücken; von = Winkel, ab dem er vorn beginnt"""
    a=np.linspace(von,360-von,n)*GR;R_=[];g=np.linspace(-1,1,n);st=falten*PI*g+F.rg.uniform(0,6);w=2*abs(np.cos(st/2))**.8-1.15;az0=np.linspace(max(40,von-55),360-max(40,von-55),n)*GR
    for t in(1,.8,.6,.42):R_.append(F.ort(az0+(a-az0)*(1-t)/.62*.9,np.full(n,F.yc+oben*t),ab+w*.004*(1-t),.10,.16))
    r=None
    for t in np.linspace(0,1,m):
        y=F.yc+.02+(unten-F.yc-.02)*t;q=F.ort(a,np.full(n,y),ab+.006,.14,.22,beine=True);re=np.hypot(q[:,0],q[:,2]-F.z0(y));r=re if r is None else np.maximum(re,r*.997);rr=r+weit*t**1.2+w*tiefe*(.25+.75*t);R_.append(np.stack([np.sin(a)*rr*(1+.10*t*abs(g)),y+.012*np.cos(st*.5)*t,np.cos(a)*rr+F.z0(1.0)*t+F.z0(y)*(1-t)],1))
    P=np.stack(R_);W=F.gew(P,(0,));ch=F.starr(P,Chest=.55,Torso=.45);hy=1.02;u=sm(1.25,1.0,P[...,1])[...,None];lo=F.starr(P,Hips=.72,UpperLeg_L=.14,UpperLeg_R=.14);W=W*(1-u)+(ch*.35+lo*.65)*u;F.tuch(P,W,k,c,zu=False,saum='uolr',team=team,nach=lambda z:(z-[0,0,.05])*[1,.0,1]+[0,.02,0],decke=False,**o);F.decken(P[:7],W[:7],ein((P[:7]-[0,F.yc,0])),0,False)
    if borte:kante(F,P,W,borte,False)
    return P,W
def schurz(F,k,c,y0=1.02,y1=.6,b=.22,az0=0.,ab=.006,m=6,n=5,team=False,welle=.008,zipfel=0.,weit=.02,saum='ulr',Ra=.3,**o):
    """hängende Bahn (Lendenschurz, Schürze, Skapulier) unter dem Gürtel"""
    x=np.linspace(-1,1,n);R_=[];r=None
    for t in np.linspace(0,1,m):
        y=np.full(n,y0+(y1-y0)*t)-zipfel*t*(1-abs(x));a=az0*GR+x*b/2*(1+.12*t)/(.17 if r is None else rr.mean());q=F.ort(a,y,ab,.12,Ra,beine=True);re=np.hypot(q[:,0],q[:,2]-F.z0(y));r=re if r is None else np.maximum(re,r*.997);rr=r+weit*t+welle*np.cos(x*PI*2+az0)*t**.7;R_.append(np.stack([np.sin(a)*rr,y,np.cos(a)*rr+F.z0(y)],1))
    P=np.stack(R_);W=F.rockgew(P,.9);F.tuch(P,W,k,c,zu=False,saum=saum,team=team,nach=lambda z:(z-[0,0,F.z0(.9)])*[1,0,1],**o);return P,W
def halsband(F,pts,laenge,k,c,n=11,r=.006,r2=.001,ab=.004,runter=(0,-1.,.15)):
    """Kette aus Zähnen, Perlen oder Fläschchen entlang einer Linie auf der Brust"""
    p=np.array(pts,float);P=kurve(F.ort(p[:,0]*GR,p[:,1],ab),n-1);a,h=param(F,P);P=F.ort(a,h,ab);W=F.gewo(P);d=ein(np.array(runter))
    for q,w in zip(P,W):roehre(F,[q,q+d*laenge*.55,q+d*laenge],[r,r*.8,r2],k,c,w,4,deckel=False)
    roehre(F,P,.0025,'leder','#3a2616',W,3,deckel=False)
def krause(F,r0=.066,r1=.135,y=1.552,wellen=14,hoehe=.020,c='#f4efe4'):
    n=wellen*4;a=kreis(n);w=np.cos(a*wellen);h=F.H/1.8;ct=np.array([0,y*h,.040]);g=lambda r,y_:np.stack([np.sin(a)*r,y_-.018*np.cos(a)*(r/.1),np.cos(a)*r*1.03],1)+ct;R_=np.stack([g(r0,.016+0*a),g((r0+r1)/2,.012+w*hoehe*.45),g(r1,w*hoehe*.5+.004),g(r1,w*hoehe*.5-.006),g((r0+r1)/2,-.012+w*hoehe*.45),g(r0,-.016+0*a)]);F.tuch(R_,np.broadcast_to(KW(F,'Neck')*.6+KW(F,'Chest')*.4,R_.shape[:2]+(len(BONES),)),'leinen',c,nach=lambda z:np.stack([z[0]*0+[0,1,0],z[1]*0+[0,1,0],(z[2]-ct),(z[3]-ct),z[4]*0-[0,1,0],z[5]*0-[0,1,0]]),decke=False,hk=25)
def kragen(F,k,c,hoch=.045,offen=0.,ab=.006,n=18,team=False,borte=None,weit=.004,y=1.515,**o):
    """Stehkragen; offen = halber Öffnungswinkel vorn in Grad"""
    a=np.linspace(offen,360-offen,n+(offen>0))*GR if offen else kreis(n);h=F.H/1.8;R_=[]
    for t in(0,.5,1.):yy=(y+hoch*t)*h;R_.append(np.stack([np.sin(a)*(.074-.008*t+ab+weit*t),yy-.016*np.cos(a)*(1-t*.3),np.cos(a)*(.078-.008*t+ab+weit*t)+.026+.012*t],1))
    P=np.stack(R_[::-1]);W=np.stack([np.broadcast_to(KW(F,'Neck')*q+KW(F,'Chest')*(1-q),(P.shape[1],len(BONES))) for q in(.75,.5,.2)]);F.tuch(P,W,k,c,zu=not offen,saum='o'+('lr' if offen else ''),team=team,nach=lambda z:z-[0,1.54*h,.03],decke=False,**o)
    if borte:kante(F,P,W,borte,not offen,False)
def geweih(F,c='#b59a72',mitte=(0,1.80,.05),gr=1.):
    for x in(1,-1):
        o=np.array(mitte)+[x*.05,0,0];q=lambda *p:o+np.array(p)*[x,1,1]*gr;W=KW(F);roehre(F,[q(0,0,0),q(.05,.08,-.03),q(.13,.17,-.05),q(.16,.28,-.03),q(.13,.38,.0)],[.013,.012,.010,.008,.002],'s:horn',(1,1,1),W,5);roehre(F,[q(.05,.08,-.03),q(.06,.13,.05),q(.05,.19,.10)],[.009,.007,.002],'s:horn',(1,1,1),W,4);roehre(F,[q(.13,.17,-.05),q(.19,.21,.0),q(.23,.28,.02)],[.009,.007,.002],'s:horn',(1,1,1),W,4);roehre(F,[q(.16,.28,-.03),q(.22,.33,-.06),q(.25,.41,-.06)],[.007,.006,.002],'s:horn',(1,1,1),W,4)
def stirnband(F,k,c,y=1.738,hoehe=.028,ab=.006,team=False,n=16,knoten=True,**o):
    h=F.H/1.8;a=kreis(n);P=np.stack([F.kopf(a,np.full(n,(y+d*hoehe/2+.010*0)*h)+.008*np.cos(a)*0,ab+q,.05,'zyl','o') for d,q in((1,-.002),(.8,.002),(-.8,.002),(-1,-.002))]);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),k,c,team=team,nach=lambda z:(z-F.kc)*[1,0,1],decke=False,**o)
    if knoten:
        p=P[1:3,0].mean(0)
        for x in(-1,1):feder(F,[p,p+[x*.015,-.05,-.035],p+[x*.03,-.13,-.040]],.032,c,team,k='leinen',nach=(0,0,1.))
def ringband(F,art,q,br,k,c,ab=.004,seiten='LR',n=10,team=False,dick=.003,mit=()):
    """Band um Arm oder Bein"""
    for S in seiten:
        a=kreis(n);P=F.glied(art,S,*np.meshgrid(np.array([q-br/2,q-br*.38,q+br*.38,q+br/2]),a,indexing='ij'),np.array([0,dick,dick,0])[:,None]+ab,.05,.07,mit=mit);F.tuch(P,F.gew(P,(1,2,5,6)) if art=='arm' else F.gewb(P,S),k,c,team=team,decke=False)
def epaulette(F,c='#d8a63c',fransen=True):
    for x in(1,-1):
        riemen(F,[(x*82,F.yc+.98),(x*88,F.yc+.80),(x*90,F.yc+.60)],.055,'borte',c,n=5,dick=.006,team=False)
        if fransen:
            p=F.ort([x*90*GR],[F.yc+.60],.002)[0];W=F.gewo(p[None])[0];a=kreis(12);R_=np.stack([p+np.stack([np.sin(a)*r,np.full(12,y)-.25*x*np.sin(a)*r,np.cos(a)*r],1) for r,y in((.001,.017),(.030,.016),(.052,.010),(.060,-.002),(.063,-.045))]);F.tuch(R_,np.broadcast_to(W,R_.shape[:2]+(len(BONES),)),'haar',c,nach=lambda z:z-p+[0,.03,0],decke=False,mass=.35,saum='')
def patronentaschen(F,c='#3b2716',az=(-34,-20,20,34),y=.995,gr=(.062,.075,.04)):
    for a in az:q=F.ort([a*GR],[y],gr[2]*.42,beine=True)[0];kissen(F,q,gr,'leder',c,F.gewo(q[None])[0],drehung(y=a),e=.28,m=5,n=8)
FIG={}
def figur(f):FIG[f.__name__]=f;return f
def wangen(F,k,c,ab=.009,az=(74,60),br=(19,9),y=(1.728,1.578),n=4,m=5):
    for x in(1,-1):
        t=np.linspace(0,1,m)[:,None];u=np.linspace(-1,1,n)[None];h=F.H/1.8;A_=x*((az[0]+(az[1]-az[0])*t)+u*(br[0]+(br[1]-br[0])*t**1.5))*GR;P=F.kopf(A_,(y[0]+(y[1]-y[0])*t+0*u)*h,ab*(1-.5*t)+.004*(1-u**2),.04,'zyl','no',nurkopf=True);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),k,c,zu=False,saum='ulr',nach=lambda z:(z-F.kc)*[1,0,1],decke=False)
def nasal(F,k,c,y=(1.745,1.655),br=.022,z=(.176,.196)):
    h=F.H/1.8;P=np.stack([[[x*br/2*f,(y[0]+(y[1]-y[0])*t)*h,z[0]+(z[1]-z[0])*t-abs(x)*.006] for x in(-1,0,1)] for t,f in((0,1.1),(.45,.8),(.9,1.15),(1.,.9))]);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),k,c,zu=False,saum='ulr',d=.004,nach=[0,0,1.],decke=False)
def nacken(F,k,c,y=(1.73,1.60),von=72,r=(.098,.125),n=11,rows=4):
    a=np.linspace(von,360-von,n)*GR;t=np.linspace(0,1,rows)[:,None];h=F.H/1.8;rr=r[0]+(r[1]-r[0])*t**1.6;P=np.stack([np.sin(a)*rr,np.broadcast_to((y[0]+(y[1]-y[0])*t)*h,(rows,n)),np.cos(a)*rr*1.22+.052],-1);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),k,c,zu=False,saum='ulr',nach=lambda z:(z-F.kc)*[1,0,1],decke=False)
@figur
def bronze_k():
    F=Figur(MANN(.9),haut='a',saat=5,hautton=(.90,.76,.64));L=F.achse('bein');Ar=F.achse('arm')
    F.haut(arm=(.05,9),bein=(.25,9),fuss=True);sandale(F,'#5a3820',1);schaft(F,'blech',BRONZE,hoehe=.52,ab=.008,m=7,unten=.13,saum='ou',falten=0)
    gewand(F,'leinen',.95,oben=.93,n=20,ab=.005,team=True,falten=.005,dome=7,zyl=0,kuppel=.12);aermel(F,'leinen',.95,bis=.13,m=5,weit=[(0,.004),(.13,.016)],team=True,borte=('maeander',.95,.028,1))
    rock(F,'leinen',.95,unten=.57,falten=15,tiefe=.020,weit=.05,team=True,borte=('maeander',.95,.036,1))
    muskel=lambda a,h:.012*np.exp(-((abs(a)-.44)/.30)**2-((h-1.305)/.050)**2)-.009*np.exp(-(a/.07)**2)*sm(1.36,1.30,h)*sm(1.06,1.12,h)-.005*np.cos((1.23-h)*2*PI/.066)*np.exp(-(a/.33)**2)*sm(1.26,1.22,h)*sm(1.05,1.10,h)
    streifen(F,1.035,.80,18,'leder','#7a4c2a',ab=.010,weit=.035,knopf=BRONZE)
    st=dict(Chest=.55,Torso=.45);gewand(F,'blech',BRONZE,oben=lambda a:ueber(a,.66,.16,.70),unten=lambda a:1.045-.035*np.cos(a),n=28,dome=4,zyl=12,ab=.012,Ry=.06,Ra=.09,form=muskel,falten=0,starr=st,saum='ou')
    for x in(1,-1):riemen(F,[(x*30,F.yc+.36),(x*42,F.yc+.70),(x*88,F.yc+.90),(x*138,F.yc+.72),(x*152,F.yc+.42)],.055,'blech',BRONZE,n=9,dick=.006);p=F.ort([x*30*GR],[F.yc+.38],.012);niet(F,p[0],[x*.4,.2,1],.014,GOLD,F.starr(p,**st)[0])
    for S in 'LR':
        P=F.glied('arm',S,*np.meshgrid(np.array([Ar.L-.13,Ar.L-.11,Ar.L-.04,Ar.L-.02]),kreis(10),indexing='ij'),np.array([.004,.008,.008,.004])[:,None],.06,.08);F.tuch(P,F.gew(P,(1,2,5,6)),'blech',BRONZE)
    helm(F,[(.004,1.848),(.045,1.840),(.075,1.815),(.091,1.783),(.097,1.75),(.099,1.727)],c=BRONZE);helm(F,[(.099,1.748),(.106,1.742),(.106,1.732),(.099,1.725)],c=GOLD,saum='');nacken(F,'blech',BRONZE);wangen(F,'blech',BRONZE);nasal(F,'blech',BRONZE)
    kamm(F,12,192,.112,.205,.030)
    kamm(F,8,196,.098,.116,.022,k='blech',c=GOLD,team=False,ende=1.);return F
@figur
def eisen_k():
    F=Figur(MANN(.9),haut='f',saat=7);L=F.achse('bein');Ar=F.achse('arm');K='kette'
    hose(F,'karo','#7c4a2e',weit=[(0,.02),(.35,.028),(.62,.026),(.8,.008)],falten=.006);schuh(F,'leder','#4a2f1c');schaft(F,'leinen','#8b7a5c',hoehe=.42,ab=.009,m=6,unten=.085)
    for S in 'LR':
        for i in range(4):q=L.L-.06-i*.085;a=kreis(10);R=F.glied('bein',S,np.stack([q-.012+.020*np.cos(a+i*PI),q+.004+.020*np.cos(a+i*PI)]),np.stack([a,a]),.004,.05,.06,mit=(7,));F.tuch(R,F.gew(R,(3,4,7,8)),'leder','#3c2616',decke=False)
    aermel(F,'wolle',.85,bis=Ar.L-.02,team=True,weit=[(0,.004),(.4,.010),(.5,.004)],borte=('borte',.85,.03,1));rock(F,'wolle',.85,unten=.56,falten=11,tiefe=.022,weit=.05,team=True,borte=('borte',.85,.036,1))
    gewand(F,K,EISEN,oben=.97,unten=1.0,n=22,ab=.008,taille=(1.03,.006,.022));rock(F,K,EISEN,oben=1.045,unten=.72,falten=9,tiefe=.012,weit=.03,m=4);aermel(F,K,EISEN,bis=.19,m=5,ab=.012,weit=[(0,.0),(.19,.016)])
    F.haut();bart(F,'#7a3f1e',lang=.055,dick=.018);schnurrbart(F,'#8a4a22',.045,-.012,.010);haare(F,'#7a3f1e',nacken=-30,lang=.10,weit=.02)
    guertel(F,1.03,.05,schnalle=GOLD,lang=.22);kissen(F,F.ort([-55*GR],[.975],.035,beine=True)[0],(.10,.11,.05),'leder','#5a3820',F.rockgew(F.ort([-55*GR],[.975]))[0],drehung(y=-55))
    umhang(F,'wolle',.72,unten=.40,von=112,team=True,borte=('borte',.72,.04,1));gewand(F,'fell','#6b4c33',oben=.97,kuppel=lambda a:.40+.05*np.sign(np.sin(a*13)),n=26,dome=6,zyl=0,ab=.024,falten=.010,saum='uo');p=F.ort([-28*GR],[F.yc+.58],.004)[0];niet(F,p,[-.4,.3,1],.024,GOLD,F.gewo(p[None])[0])
    helm(F,[(.004,1.888),(.022,1.878),(.052,1.850),(.078,1.808),(.092,1.768),(.099,1.735),(.101,1.715)],c=EISEN);helm(F,[(.099,1.752),(.107,1.746),(.107,1.722),(.101,1.714)],c=BRONZE,saum='')
    for a in range(0,360,60):
        q=np.array([[1.722,.107],[1.768,.096],[1.808,.083],[1.850,.057],[1.878,.026]]);R_=[]
        for d in(-1,0,1):an=a*GR;w=.011*d;R_.append(np.stack([np.sin(an)*(q[:,1]+.002+.003*(d==0))+np.cos(an)*w,q[:,0],np.cos(an)*(q[:,1]+.002+.003*(d==0))*1.22-np.sin(an)*w*1.1+.052],1))
        R=np.stack(R_,1);F.tuch(R,F.starr(R,Head=1),'blech',BRONZE,zu=False,nach=lambda z:z-[0,1.72,.052],decke=False)
    niet(F,np.array([0,1.888,.052]),[0,1,0],.016,GOLD,KW(F));nasal(F,'blech',BRONZE);wangen(F,'blech',EISEN);nacken(F,K,EISEN,y=(1.725,1.575),r=(.100,.118));return F
@figur
def mittel_k():
    F=Figur(MANN(.6),haut='b',saat=9);L=F.achse('bein');Ar=F.achse('arm');K='kette'
    hose(F,'wolle','#6b5a44',weit=[(0,.012),(.5,.010),(.8,.004)]);schuh(F,'leder','#4a2f1c');schaft(F,'leder','#4a2f1c',hoehe=.36,ab=.010,unten=.075,weit=[(0,.012),(.5,.012),(.8,.0)],rand=('leder','#6b4426',.05))
    rock(F,K,HELL,unten=.60,falten=9,tiefe=.012,weit=.03,m=5);rock(F,'stepp',.85,unten=.70,falten=8,tiefe=.012,weit=.05,m=4,team=True,Ra=.4)
    gewand(F,'stepp',.85,oben=.95,unten=1.0,n=24,ab=.014,team=True,taille=(1.03,.010,.018),falten=.004);aermel(F,'stepp',.85,ab=.012,bis=Ar.L-.02,m=9,weit=[(0,.006),(.3,.012),(.5,.004)],team=True)
    F.haut(handschuh=('leder','#5a3c26'));guertel(F,1.03,.045,c='#3c2616',schnalle=EISEN,lang=.24);wappen(F,0,F.yc+.02,.19,.85)
    kissen(F,F.ort([58*GR],[.965],.032,beine=True)[0],(.11,.12,.05),'leder','#5a3820',F.rockgew(F.ort([58*GR],[.965]))[0],drehung(y=58))
    platte(F,'arm',-.05,.09,-100,100,'blech',HELL,m=5,n=8,ab=.010,wolb=.014);platte(F,'arm',Ar.l1-.04,Ar.l1+.045,-150,-5,'blech',HELL,m=5,n=7,ab=.010,wolb=.014,W=KW(F,'LowerArm_L'))
    haube(F,K,HELL,ab=.010,weite=46,kragen=(.93,.78,.62),saum='lru',kweite=.012)
    helm(F,[(.004,1.862),(.040,1.856),(.072,1.836),(.093,1.802),(.102,1.765),(.105,1.742),(.128,1.728),(.158,1.708),(.172,1.692)],c=HELL,n=22,sz=1.16,saum='u');helm(F,[(.103,1.768),(.109,1.763),(.110,1.748),(.106,1.742)],c=MESSING,sz=1.16,saum='')
    for a in range(0,360,45):p=np.array([np.sin(a*GR)*.110,1.755,np.cos(a*GR)*.110*1.16+.052]);niet(F,p,[np.sin(a*GR),0,np.cos(a*GR)],.006,GOLD,KW(F))
    return F
@figur
def mittel_b():
    F=Figur(MANN(.4),haut='e',saat=11);L=F.achse('bein');Ar=F.achse('arm')
    hose(F,'wolle',.9,seiten='L',becken=False,team=True,ab=.006,falten=.003);hose(F,'wolle','#b9a57e',seiten='R',ab=.006,falten=.003);schuh(F,'leder','#553622',spitz=.03);schaft(F,'leder','#553622',hoehe=.22,ab=.010,m=4,unten=.075,rand=('leder','#7a5232',.035))
    rock(F,'stepp','#a8926a',unten=.66,falten=9,tiefe=.014,weit=.055,m=5,Ra=.4);gewand(F,'stepp','#a8926a',oben=.95,unten=1.0,n=24,ab=.012,taille=(1.03,.010,.018));aermel(F,'stepp','#a8926a',ab=.010,bis=Ar.L-.02,weit=[(0,.004),(.3,.010),(.5,.003)])
    F.haut(handschuh=None);guertel(F,1.03,.04,c='#4a2c18',schnalle=MESSING,lang=.2)
    W=F.rockgew(F.ort([-62*GR],[.92]))[0];q=F.ort([-62*GR],[.95],.045,beine=True)[0];kissen(F,q+[0,-.05,0],(.10,.24,.065),'leder','#6b4426',W,drehung(y=-62),e=.6)
    for i in range(6):b=q+[(i-2.5)*.012*np.sin(28*GR),.07,(i-2.5)*.012*np.cos(28*GR)]+F.rg.uniform(-.004,.004,3);roehre(F,[b,b+[0,.09,0]],.0035,'s:esche',1.,W,4);feder(F,[b+[0,.05,0],b+[0,.075,0],b+[0,.10,0]],.022,.95,W=W,nach=(np.cos(i),0,np.sin(i)))
    haube(F,'wolle',.92,ab=.014,weite=48,kragen=(.93,.76,.58,.42),spitz=.05,team=True,kweite=.016,hals=.018);P=[F.kopf([PI],[30*GR],.055,ohne='no')[0],[0,1.70,-.13],[.01,1.60,-.155],[.012,1.47,-.15],[.0,1.36,-.145]];roehre(F,P,[.045,.034,.024,.018,.010],'wolle',.92,np.stack([KW(F),KW(F)*.8+KW(F,'Chest')*.2,KW(F)*.4+KW(F,'Chest')*.6,KW(F,'Chest'),KW(F,'Chest')]),7,team=True)
    return F
@figur
def mittel_ritter():
    F=Figur(MANN(.8),haut='a',saat=3);L=F.achse('bein');Ar=F.achse('arm');K='kette'
    hose(F,K,HELL,ab=.006,becken=False,falten=.002,saum='',m=8);schuh(F,K,HELL,ab=.008,spitz=.02)
    schaft(F,'blech',HELL,hoehe=.46,ab=.009,m=6,unten=.105,saum='ou',falten=0,rand=('blech',MESSING,.014));platte(F,'bein',L.l1-.065,L.l1+.06,-100,100,'blech',HELL,m=5,n=8,ab=.012,wolb=.018,grat=.004,W=F.starr(np.zeros((1,3)),LowerLeg_L=1)[0])
    gewand(F,K,HELL,oben=.98,unten=1.0,ab=.012,falten=.003,n=22,dome=5,zyl=5);rock(F,K,HELL,oben=1.03,unten=.58,falten=8,tiefe=.010,weit=.02,n=28,m=4)
    aermel(F,K,HELL,ab=.010,falten=.003,m=9);F.haut(kopf=False,handschuh=('leder','#4b3526'))
    for S in 'LR':
        q=np.array([Ar.L-.13,Ar.L-.10,Ar.L-.03,Ar.L+.01]);a=kreis(12);P=F.glied('arm',S,*np.meshgrid(q,a,indexing='ij'),np.array([.022,.018,.006,.007])[:,None],.06,.08,mit=(5,));F.tuch(P,F.gew(P,(1,2,5,6)),'blech',HELL,saum='o')
    gewand(F,'wolle',.78,oben=.86,unten=1.0,ab=.006,n=24,team=True,taille=(1.03,.012,.020),falten=.005)
    rock(F,'wolle',.78,unten=.42,falten=13,tiefe=.030,weit=.05,innen=.012,team=True,borte=('welle',.8,.035,1),schlitz=(0,9))
    wappen(F,0,F.yc+.03,.20)
    v=guertel(F,1.03,.042,schnalle=MESSING,lang=.26)
    platte(F,'arm',-.045,.115,-105,105,'blech',HELL,m=5,n=8,ab=.012,wolb=.014,rand=('blech',MESSING,.012))
    platte(F,'arm',Ar.l1-.04,Ar.l1+.045,-150,-5,'blech',HELL,m=5,n=7,ab=.010,wolb=.016,W=F.starr(np.zeros((1,3)),LowerArm_L=1)[0])
    # Topfhelm
    c=np.array([0,0,.052]);prow=lambda az,i,r,y:(r+.016*np.exp(-(az/.35)**2)*(i>1),y);HP=([1.52,1.57,1.63,1.69,1.75,1.80,1.834],[.104,.103,.102,.101,.099,.095,.086]);M=drehteil(F,[(.004,1.852),(.055,1.849),(.080,1.842),(.086,1.834),(.095,1.80),(.099,1.75),(.101,1.69),(.102,1.63),(.103,1.57),(.104,1.52)],'blech',HELL,c,1.0,1.22,22,prow,saum='u')
    def helmband(a0,a1,y0,y1,k,cc,ab,n=9,**o):
        az=np.linspace(a0,a1,n)*GR;R=[]
        for y,d in((y0,ab-.003),(y0-.003*np.sign(y0-y1),ab),(y1+.003*np.sign(y0-y1),ab),(y1,ab-.003)):r=np.interp(y,*HP)+.016*np.exp(-(az/.35)**2)+d;R.append(np.stack([np.sin(az)*r,np.full(n,y),np.cos(az)*r*1.22],1)+c)
        R=np.stack(R);F.tuch(R,F.starr(R,Head=1),k,cc,zu=False,nach=lambda z:z-c-[0,1.7,0],decke=False,**o)
    helmband(-62,62,1.702,1.684,'blech','#0b0a0a',.0015);helmband(-68,68,1.722,1.702,'blech',MESSING,.004);helmband(-68,68,1.684,1.666,'blech',MESSING,.004)
    az=np.array([-7.,-5.5,5.5,7.])*GR;R=[]
    for y in(1.83,1.80,1.722,1.666,1.60,1.525):r=np.interp(y,*HP)+.016*np.exp(-(az/.35)**2)+np.array([.001,.005,.005,.001]);R.append(np.stack([np.sin(az)*r,np.full(4,y),np.cos(az)*r*1.22],1)+c)
    R=np.stack(R);F.tuch(R,F.starr(R,Head=1),'blech',MESSING,zu=False,nach=lambda z:[0,0,1.],decke=False)
    K1=F.starr(np.zeros((1,3)),Head=1)[0];besteck3d(F,[0,1.85,.052],.17,K1,GOLD);roehre(F,[[0,1.845,.052],[0,1.868,.052]],[.038,.024],'wolle',.8,K1,8,team=True)
    return F
@figur
def stein_k():
    F=Figur(MANN(1.),haut='a',saat=21,hautton=(.84,.68,.56));L=F.achse('bein');Ar=F.achse('arm')
    F.haut(arm=(-.02,9),bein=(-.1,9),rumpf=(.95,1.56));schuh(F,'leder','#5c4128');schaft(F,'fell','#7b5c3e',hoehe=.36,ab=.016,unten=.07,falten=.006,weit=[(0,.012),(.8,.0)])
    for q in(L.L-.07,L.L-.17,L.L-.27):ringband(F,'bein',q,.014,'leder','#3a2616',ab=.018,mit=(7,))
    zz=lambda a:.62+.035*np.sign(np.sin(a*17))+.02*np.sin(3*a+1);rock(F,'fell','#76563a',unten=zz,falten=9,tiefe=.018,weit=.05,ab=.012)
    gewand(F,'fell','#76563a',oben=lambda a:np.minimum(.90,.36+.56*np.sin(a)),unten=1.0,n=26,ab=.014,falten=.008,saum='uo',dome=5,zyl=8);schurz(F,'leinen',.95,1.0,.50,.21,0,ab=.010,team=True,zipfel=.05,welle=.012);schurz(F,'leinen',.95,1.0,.50,.24,180,ab=.010,team=True,zipfel=.05,welle=.012)
    guertel(F,1.025,.085,'leinen',.95,ab=.004,dick=.008,schnalle=None,team=True);guertel(F,1.03,.026,c='#3a2616',ab=.004,schnalle='#e3d6b8')
    halsband(F,[(-62,F.yc+.86),(-40,F.yc+.50),(0,F.yc+.28),(40,F.yc+.50),(62,F.yc+.86)],.045,'haut','#e8dcc0',13,.0085)
    haare(F,'#33211a',nacken=-34,lang=.17,weit=.035,dick=.024,wirr=.007);bart(F,'#33211a',lang=.05,dick=.018,wirr=.005);stirnband(F,'leinen',.95,ab=.020,team=True)
    b=F.kopf([-2.2],[30*GR],.02)[0]
    for i,(x,z) in enumerate(((-.03,-.03),(-.05,.0),(-.02,-.06))):feder(F,[b,b+[x,.09,z*1.2],b+[x*2.2,.21-.02*i,z*2.4]],.042,'#efe6d2' if i else .95,not i,nach=(.6,0,1.))
    ringband(F,'arm',.12,.03,'leder','#4a3120');ringband(F,'arm',Ar.L-.06,.075,'leinen',.95,team=True);return F
@figur
def stein_h():
    F=Figur(MANN(0),haut='d',saat=23,hautton=(.86,.72,.62));Ar=F.achse('arm')
    F.haut(arm=(.20,9),bein=(.40,9));schuh(F,'leder','#6b4c30');zz=lambda a:.30+.03*np.sign(np.sin(a*15));rock(F,'leder','#a87f52',unten=zz,falten=9,tiefe=.022,weit=.07,m=7,borte=None)
    gewand(F,'leder','#a87f52',oben=.93,unten=1.0,n=24,ab=.010,taille=(1.03,.012,.022),falten=.006);aermel(F,'leder','#a87f52',bis=.40,m=7,weit=[(0,.004),(.2,.016),(.4,.045)],borte=('zacken',.95,.04,1))
    schurz(F,'leinen',.95,1.30,.40,.20,0,ab=.006,team=True,m=9,borte=None) if 0 else None;schurz(F,'leinen',.95,1.02,.36,.22,0,ab=.008,team=True,m=8);schurz(F,'leinen',.95,1.02,.40,.22,180,ab=.008,team=True,m=7)
    guertel(F,1.03,.05,'s:seil',(1,1,1),schnalle=None);gewand(F,'fell','#d9d2c2',oben=.97,kuppel=lambda a:.34+.05*np.sign(np.sin(a*13)),n=26,dome=6,zyl=0,ab=.020,falten=.010,saum='uo')
    halsband(F,[(-50,F.yc+.62),(-28,F.yc+.30),(0,F.yc+.14),(28,F.yc+.30),(50,F.yc+.62)],.05,'haut','#eadfc6',9,.009,ab=.008);besteck=F.ort([0],[F.yc-.02],.02)[0]
    haare(F,'#cfc8bb',nacken=-32,lang=.20,weit=.03,dick=.018);bart(F,'#d8d2c6',lang=.16,dick=.018,wirr=.004);schnurrbart(F,'#d8d2c6',.04,-.02,.009)
    haube(F,'fell','#8a6a48',ab=.030,weite=62,stirn=28,kragen=(),n=20,saum='lru') if 0 else helm(F,[(.004,1.850),(.045,1.843),(.078,1.820),(.096,1.785),(.104,1.750),(.106,1.735)],'fell','#7a5a3c',sz=1.18,n=18);geweih(F,mitte=(0,1.815,.05));stirnband(F,'zacken',.95,y=1.735,ab=.017,hoehe=.034,team=True,knoten=False)
    ringband(F,'arm',Ar.L-.05,.03,'leder','#4a3120');return F
@figur
def bronze_b():
    F=Figur(MANN(.5),haut='e',saat=25,hautton=(.92,.80,.68));Ar=F.achse('arm')
    F.haut(arm=(.10,9),bein=(.25,9),fuss=True);sandale(F,'#5a3820',4);rock(F,'leinen',.95,unten=.60,falten=13,tiefe=.022,weit=.05,team=True,borte=('maeander',.95,.036,1))
    gewand(F,'leinen',.95,oben=.93,unten=1.0,n=22,ab=.007,team=True,taille=(1.03,.010,.022),falten=.007);aermel(F,'leinen',.95,bis=.17,m=5,weit=[(0,.004),(.17,.024)],team=True,borte=('maeander',.95,.028,1))
    gewand(F,'leder','#8a5a34',oben=lambda a:ueber(a,.62,.72,.72),unten=1.06,n=24,ab=.006,falten=.003,saum='uo',dome=5,zyl=7);kn=[F.ort([x*GR],[y],.012)[0] for x in(-18,18) for y in(1.30,1.22,1.14)];[niet(F,p,[0,0,1],.011,BRONZE,F.gewo(p[None])[0]) for p in kn]
    guertel(F,1.03,.05,c='#4a2c18',schnalle=BRONZE);ringband(F,'arm',Ar.L-.08,.11,'leder','#5a3820',dick=.005);riemen(F,[(-150,F.yc+.55),(-100,F.yc+.86),(-55,F.yc+.70),(-10,F.yc+.12),(28,1.16),(60,1.07)],.032,c='#4a2c18')
    haare(F,'#1c1512',nacken=-30,dick=.018,wirr=.006);helm(F,[(.004,1.905),(.020,1.895),(.045,1.858),(.070,1.812),(.090,1.768),(.099,1.735)],'leder','#8a5a34',sz=1.2,n=16);helm(F,[(.097,1.757),(.106,1.750),(.106,1.733),(.099,1.727)],'borte',.95,sz=1.2,n=16,saum='',team=True)
    kissen(F,F.ort([-60*GR],[.96],.03,beine=True)[0],(.10,.10,.05),'leder','#6b4426',F.rockgew(F.ort([-60*GR],[.96]))[0],drehung(y=-60));return F
@figur
def eisen_b():
    F=Figur(MANN(.4),haut='b',saat=27);Ar=F.achse('arm');hose(F,'wolle','#5d4a33',weit=[(0,.016),(.4,.018),(.8,.004)],falten=.006);schuh(F,'leder','#4a2f1c');schaft(F,'leder','#4a2f1c',hoehe=.34,ab=.010,unten=.075,weit=[(0,.010),(.8,0)],rand=('fell','#7b5c3e',.05))
    aermel(F,'leinen','#a4936c',bis=Ar.L-.02,weit=[(0,.004),(.35,.016),(.5,.004)],falten=.006);rock(F,'leinen','#a4936c',unten=.64,falten=11,tiefe=.020,weit=.045);rock(F,'leder','#6b4526',unten=.76,falten=7,tiefe=.012,weit=.05,m=4)
    gewand(F,'leder','#6b4526',oben=.93,unten=1.0,n=24,ab=.010,taille=(1.03,.010,.014),falten=.004);F.haut();guertel(F,1.03,.045,c='#33200f',schnalle=BRONZE,lang=.2);ringband(F,'arm',Ar.L-.08,.12,'leder','#4a2f1c',dick=.005)
    for y in(1.12,1.19,1.26):p=F.ort([0],[y],.004)[0];niet(F,p,[0,0,1],.010,BRONZE,F.gewo(p[None])[0])
    q=F.ort([-62*GR],[.90],.030,beine=True)[0];W=F.rockgew(q[None])[0];roehre(F,[q+[0,.12,0],q+[0,-.02,-.02],q+[0,-.12,-.05]],[.016,.018,.007],'leder','#33200f',W,6);roehre(F,[q+[0,.12,0],q+[0,.135,0],q+[0,.22,.015]],[.024,.012,.011],'s:horn',(1,1,1),W,6)
    bart(F,'#4a3320',lang=.012,dick=.010,voll=60);schnurrbart(F,'#4a3320',.035,-.008,.007);umhang(F,'wolle',.85,unten=.62,von=108,oben=.80,team=True,m=7,falten=8,borte=('borte',.85,.036,1));haube(F,'wolle',.85,ab=.016,weite=47,kragen=(.93,.72,.50,.30),spitz=.035,team=True,kweite=.020,hals=.018);p=F.ort([-8*GR],[F.yc+.52],.006)[0];niet(F,p,[-.1,.3,1],.020,BRONZE,F.gewo(p[None])[0]);return F
@figur
def moench():
    F=Figur(MANN(0),haut='d',saat=29);Ar=F.achse('arm');br='#5b4230';F.haut(arm=(.30,9));schuh(F,'leder','#4a2f1c');rock(F,'wolle',br,unten=.13,falten=13,tiefe=.028,weit=.10,m=9)
    gewand(F,'wolle',br,oben=.93,unten=1.0,n=24,ab=.016,taille=(1.03,.016,.030),falten=.008,form=lambda a,h:.035*np.exp(-(a/.8)**2)*np.exp(-((h-1.12)/.10)**2));aermel(F,'wolle',br,bis=Ar.L-.03,m=9,weit=[(0,.006),(.25,.020),(.46,.060)],falten=.007)
    bahn=lambda a0:schurz(F,'leinen',.85,1.0,.30,.24,a0,ab=.012,team=True,m=8);bahn(0);bahn(180);P=np.stack([F.ort(np.linspace(-.42,.42,5),np.full(5,h),.007) for h in(F.yc+.52,F.yc+.30,F.yc+.08,1.24,1.16,1.09,1.02)]);F.tuch(P,F.gewo(P),'leinen',.85,zu=False,saum='lr',team=True,nach=lambda z:(z-[0,0,.03])*[1,0,1]);P=np.stack([F.ort(PI+np.linspace(-.42,.42,5),np.full(5,h),.007) for h in(F.yc+.60,F.yc+.35,F.yc+.10,1.24,1.13,1.02)]);F.tuch(P,F.gewo(P),'leinen',.85,zu=False,saum='lr',team=True,nach=lambda z:(z-[0,0,.03])*[1,0,1])
    wappen(F,0,F.yc+.02,.15,.85,ab=.004);guertel(F,1.02,.030,'s:seil',(1,1,1),ab=.006,dick=.012,schnalle=None);v=F.ort([20*GR],[1.0],.03,beine=True)[0]
    for i,l in enumerate((.34,.26)):p=v+[i*.03,0,0];roehre(F,[p,p-[0,l*.5,-.015],p-[0,l,-.02]],[.008,.008,.011],'s:seil',(1,1,1),F.rockgew(np.array([p,p-[0,l*.5,0],p-[0,l,0]])),5)
    gewand(F,'wolle',br,oben=.99,kuppel=lambda a:.52-.10*abs(np.cos(a)),n=24,dome=5,zyl=0,ab=.026,falten=.010,saum='uo');P=F.ort([PI],[F.yc+.62],.05)[0];kissen(F,P+[0,.0,-.015],(.22,.16,.10),'wolle',br,F.gewo(P[None])[0],drehung(x=-25),e=.8)
    haare(F,'#8d8478',start=44,stirn=33,seite=2,nacken=-34,dick=.016,m=5);bart(F,'#a39a8d',lang=.06,dick=.014);return F
def brustpanzer(F,c=HELL,k='blech',spitz=.016,unten=1.05,**o):
    """Brust- und Rückenplatte der Renaissance mit Mittelgrat"""
    st=dict(Chest=.55,Torso=.45);f=lambda a,h:spitz*np.exp(-(a/.16)**2)*sm(1.42,1.30,h)+.020*np.exp(-(a/.7)**2)*np.exp(-((h-1.10)/.07)**2);P,W=gewand(F,k,c,oben=lambda a:ueber(a,.70,.14,.74),unten=lambda a:unten-.035*np.cos(a),n=26,dome=4,zyl=9,ab=.010,Ry=.30,Ra=.45,form=f,falten=0,starr=st,saum='ou',**o);n=len(P[0]);r0=P[0];nn=ein(r0-[0,1.30,0]);R_=np.stack([r0+nn*.001+[0,.004,0],r0+nn*.007,P[1]*.25+r0*.75+nn*.006,P[1]*.3+r0*.7+nn*.001]);F.tuch(R_,np.repeat(W[:1],4,0),k,MESSING,decke=False);return st
def tassette(F,x,y,h,b,ab):
    """eine Schiene der Beintaschen: glatte, gewölbte Platte"""
    a0=x*GR;c=F.ort([a0],[y-h/2],ab,.5,3.,beine=True)[0];e=np.array([np.cos(a0),0,-np.sin(a0)]);v=np.array([np.sin(a0),0,np.cos(a0)]);u=np.linspace(-1,1,7);R_=[]
    for t in(0,.5,1.):R_.append(c+np.outer(u*b/2*(1-.06*t),e)+[0,h*(.5-t),0]+np.outer(.012*t-(abs(u)**2)*b*.17+.004*(t==1),v))
    P=np.stack(R_);W=np.broadcast_to(F.rockgew(c[None]-[0,.02,0],.8)[0],P.shape[:2]+(len(BONES),));F.tuch(P,W,'blech',HELL,zu=False,saum='ulr',d=.004,nach=v,decke=False);r=P[2:]*.8+P[1:2]*.2+v*.0025;F.tuch(np.concatenate([r,P[2:]+v*.0025]),W[:2],'blech',MESSING,zu=False,nach=v,decke=False)
def scheibe(F,p,n,r,W,ur=.47,stern=0.,c='#f4efe4'):
    """rundes Abzeichen mit Löffel bzw. Gabel, dahinter ein goldener Stern"""
    n=ein(np.asarray(n,float));x=ein(np.cross([0,1.,0],n));y=np.cross(n,x)
    if stern:
        a=np.linspace(0,2*PI,33)[:-1];rr=np.where(np.arange(32)%4==0,stern,np.where(np.arange(32)%2,stern*.80,stern*.86));V=np.concatenate([[p+n*.004],p+(x*np.cos(a)[:,None]+y*np.sin(a)[:,None])*rr[:,None]]);F.stueck(V,[[0,i+1,(i+1)%32+1] for i in range(32)],W,'blech',GOLD,np.stack([V[:,0]*3,V[:,1]*3],1),N=np.concatenate([[n],ein((V[1:]-p)*.35+n*r)]))
    a=np.linspace(0,2*PI,17)[:-1];V=np.concatenate([[p+n*.007],p+n*.005+(x*np.cos(a)[:,None]+y*np.sin(a)[:,None])*r]);uv=np.concatenate([[[.5,.5]],np.stack([.5+ur*np.cos(a),.5-ur*np.sin(a)],1)])
    for i,k in enumerate(('loeffel','gabel')):F.stueck(V,[[0,j+1,(j+1)%16+1] for j in range(16)],W,k,c,uv,N=np.broadcast_to(n,V.shape),knoten=f'wappen_{i}')
def pluderhose(F,k='schlitz',c=.95,team=True,knie=.0,weite=.075,strumpf='#e6dcc6',band=None):
    L=F.achse('bein');hose(F,'leinen',strumpf,von=L.l1-.12,ab=.004,becken=False,falten=.002,m=7,n=12);hose(F,k,c,bis=L.l1+.02+knie,ab=.008,weit=[(0,.025),(.10,weite),(.28,weite),(L.l1-.03,.022),(L.l1+.02,.004)],falten=.004,m=9,n=18,team=team)
    ringband(F,'bein',L.l1+.03+knie,.03,'leinen',band if band else .95,ab=.006,team=band is None)
def hutkrempe(F,k,c,kopf,r1=.20,y=1.742,hoch=lambda a:0*a,n=26,band=None,sz=1.12,kipp=0.,**o):
    """Hut mit breiter Krempe: kopf = Profil der Krone, hoch(az) = Anhebung der Krempe am Rand"""
    r0=kopf[-1][0];m=np.array([0,0,.050]);h=F.H/1.8;f=lambda az,i,r,y_:(r,y_*h+(hoch(az)*((r-r0)/(r1-r0))**1.5 if i>=len(kopf) else 0)+kipp*np.cos(az)*r);pr=list(kopf)+[(r0+(r1-r0)*t,y+.002*np.sin(t*9)) for t in(.12,.45,.8,1.)];P=[]
    drehteil(F,pr,k,c,m,1.,sz,n,f,saum='u',nach=lambda z:np.where(np.arange(len(pr))[:,None,None]>=len(kopf),[0,1.,0],z-[0,1.76*h,.05]),fein=True,d=.005,**o);drehteil(F,pr[len(kopf):][::-1],k,c,m,1.,sz,n,lambda az,i,r,y_:(lambda a:(a[0],a[1]-.004))(f(az,len(kopf)+3-i,r,y_)),nach=[0,-1.,0],decke=False,ao=.7)
    if band:drehteil(F,[(r0+.001,y+.034),(r0+.004,y+.030),(r0+.004,y+.006),(r0+.002,y+.002)],band[0],band[1],m,1.,sz,n,lambda az,i,r,y_:(r,y_*h+kipp*np.cos(az)*r),team=len(band)>2,decke=False)
@figur
def ren_k():
    F=Figur(MANN(.7),haut='b',saat=31);Ar=F.achse('arm');pluderhose(F);schuh(F,'leder','#1f1713',ab=.010)
    aermel(F,'schlitz',.95,ab=.008,bis=Ar.L-.02,m=13,n=16,weit=[(0,.02),(.10,.050),(.22,.045),(Ar.l1-.03,.006),(Ar.l1+.03,.020),(Ar.L-.10,.016),(Ar.L-.02,.0)],team=True,falten=.003)
    gewand(F,'schlitz',.95,oben=.93,dome=5,zyl=0,kuppel=.10,n=24,ab=.008,team=True);rock(F,'schlitz',.95,oben=1.06,unten=.86,falten=8,tiefe=.008,weit=.05,m=3,team=True);F.haut(handschuh=('leder','#6b4a2e'))
    st=brustpanzer(F)
    for x in(1,-1):
        for i in range(4):schurz(F,'blech',HELL,1.045-i*.050,.985-i*.050,.175-.006*i,x*30,ab=.010+.004*i,m=3,n=7,weit=.008,welle=0,saum='u',Ra=2.5,falten=0) if 0 else tassette(F,x*31,1.050-i*.052,.066,.170-.008*i,.008+.0035*i)
        riemen(F,[(x*30,F.yc+.42),(x*44,F.yc+.74),(x*88,F.yc+.90),(x*136,F.yc+.72),(x*150,F.yc+.46)],.045,'leder','#3a2616',n=8,dick=.005)
    platte(F,'arm',-.05,.05,-95,95,'blech',HELL,m=4,n=8,ab=.006,wolb=.012);guertel(F,1.045,.035,c='#3a2616',schnalle=MESSING);krause(F)
    haare(F,'#4a3320',nacken=-32,dick=.009,wirr=.002);m=lambda az,i,r,y:(r*(1-.10*np.sin(az)**2*(i>5)),y+(.050*np.cos(az)**2*((i-5)/3.)**1.5 if i>5 else 0));helm(F,[(.004,1.872),(.045,1.862),(.075,1.838),(.094,1.800),(.101,1.762),(.103,1.742),(.122,1.733),(.146,1.722),(.166,1.716)],c=HELL,mod=m,n=26,sz=1.24);kamm(F,10,170,.094,.158,.012,k='blech',c=HELL,team=False,ende=.15,mitte=(0,1.752,.052));helm(F,[(.101,1.768),(.107,1.763),(.107,1.748),(.103,1.743)],c=MESSING,sz=1.24,saum='')
    b=np.array([-.02,1.775,-.085]);feder(F,[b,b+[-.02,.09,-.05],b+[-.03,.13,-.15],b+[-.03,.07,-.25]],.085,.95,nach=(1,.2,0));feder(F,[b,b+[.01,.06,-.06],b+[.02,.07,-.15],b+[.02,.0,-.22]],.075,'#f2ead8',False,nach=(1,-.2,0));bart(F,'#4a3320',lang=.02,dick=.010,voll=40);schnurrbart(F,'#4a3320',.045,.018,.007);return F
@figur
def ren_musk():
    F=Figur(MANN(.4),haut='f',saat=33);Ar=F.achse('arm');L=F.achse('bein');hose(F,'wolle','#5b3b2a',bis=L.l1+.06,ab=.008,weit=[(0,.02),(.12,.045),(.32,.045),(L.l1,.012)],falten=.007,n=16);schuh(F,'leder','#4a2f1c',ab=.009);schaft(F,'leder','#5a3a22',hoehe=.56,ab=.010,m=8,unten=.075,weit=[(L.l1-.05,.040),(L.l1+.03,.030),(L.l1+.10,.010),(L.L,.0)],falten=.006,saum='o')
    aermel(F,'leder','#b8935c',bis=Ar.L-.02,m=10,weit=[(0,.006),(.20,.026),(Ar.l1,.020),(Ar.L-.06,.018),(Ar.L-.02,.004)],falten=.007);F.haut(handschuh=('leder','#8a6238'))
    for S in 'LR':P=F.glied('arm',S,*np.meshgrid(np.array([Ar.L-.13,Ar.L-.11,Ar.L-.04,Ar.L]),kreis(14),indexing='ij'),np.array([.046,.040,.012,.006])[:,None],.06,.08,mit=(5,));F.tuch(P,F.gew(P,(1,2,5,6)),'leder','#8a6238',saum='o')
    gewand(F,'wolle',.92,oben=.90,unten=1.0,n=26,ab=.012,team=True,falten=.006,taille=(1.04,.008,.02));rock(F,'wolle',.92,unten=.60,falten=11,tiefe=.026,weit=.035,team=True,borte=('borte',.92,.036,1));wappen(F,0,F.yc+.0,.23,.92);wappen(F,PI,F.yc+.08,.25,.92)
    gewand(F,'leinen','#f1ebde',oben=.98,kuppel=lambda a:.50+.03*np.cos(a*12)-.10*np.cos(a),n=28,dome=5,zyl=0,ab=.012,falten=.002,saum='uo',auf=True)
    riemen(F,[(-140,F.yc+.55),(-92,F.yc+.90),(-50,F.yc+.66),(-8,F.yc+.02),(30,1.14),(66,1.02),(110,1.0),(160,1.10),(-165,F.yc+.10)],.045,c='#5a3a22',n=22,zu=True);halsband(F,[(-44,F.yc+.58),(-22,F.yc+.22),(-4,1.27),(22,1.17),(46,1.08)],.075,'s:esche',(1,1,1),7,.012,.010,ab=.012)
    guertel(F,1.03,.07,'leinen','#e9dfc8',ab=.004,dick=.010,schnalle=None);q=F.ort([70*GR],[1.0],.025,beine=True)[0]
    for i in(-1,1):feder(F,[q,q+[.02,-.10,i*.03],q+[.03,-.22,i*.05]],.07,'#e9dfc8',False,W=F.rockgew(q[None]-[0,.1,0])[0],k='leinen',nach=(0,0,1.))
    haare(F,'#4a2f1c',nacken=-34,lang=.13,weit=.03,dick=.018,wirr=.006);schnurrbart(F,'#4a2f1c',.05,.022,.008);bart(F,'#4a2f1c',lang=.035,dick=.009,voll=16,oben=1.600,m=4,n=7)
    hutkrempe(F,'wolle','#33261d',[(.004,1.852),(.050,1.852),(.080,1.843),(.090,1.815),(.097,1.775),(.100,1.750)],.205,hoch=lambda a:.085*np.exp(-(wink(a-1.45)/.75)**2)-.012,band=('borte',.95,1));b=np.array([.085,1.775,.02])
    for i,(x,y,z,br,t) in enumerate(((.03,.12,-.10,.10,1),(.05,.10,-.04,.085,0),(.0,.13,-.16,.085,1))):feder(F,[b,b+[x,y,z*.6],b+[x*1.1-.03,y*.95,z-.12],b+[x*.6-.06,y*.3,z-.26]],br,.95 if t else '#f2ead8',bool(t),nach=(.5,.3,1.) if i==1 else (1.,0,.3))
    return F
def tornister(F,rolle=.95,c='#4a3524',k='fell',gr=(.30,.32,.13),y=1.27,team=True):
    """Tornister mit gerollter Decke in Teamfarbe"""
    p=F.ort([PI],[y],.0)[0];z=F.ort(np.array([PI-.7,PI,PI+.7,PI]),np.array([y+.12,y+.12,y+.12,y-.10]),0.)[:,2].min()-gr[2]/2-.004;m=np.array([0,y,z]);W=F.starr(np.zeros((1,3)),Chest=.7,Torso=.3)[0];kissen(F,m,gr,k,c,W,e=.22,m=6,n=14);x=np.linspace(-1,1,5)
    if rolle:
        o=m+[0,gr[1]/2+.035,.0];roehre(F,[o+[q*.21,0,0] for q in(-1,-.93,0,.93,1)],[.050,.058,.058,.058,.050],'wolle',rolle,W,10,team=team)
        for q in(-.10,.10):a=kreis(10);R_=np.stack([o+np.stack([np.full(10,q+d),np.sin(a)*.061,np.cos(a)*.061],1) for d in(-.012,.012)]);F.tuch(R_,np.broadcast_to(W,R_.shape[:2]+(len(BONES),)),'leder','#2e1f13',nach=lambda v:v-o-[q,0,0],decke=False)
    for q in(-.08,.08):P=np.stack([[[q+d,m[1]+gr[1]/2*.96,z-gr[2]/2*.7],[q+d,m[1]+gr[1]*.30,z-gr[2]/2-.005],[q+d,m[1]-gr[1]*.30,z-gr[2]/2-.006]] for d in(-.013,.013)],1);F.tuch(P,np.broadcast_to(W,P.shape[:2]+(len(BONES),)),'leder','#2e1f13',zu=False,nach=[0,0,-1.],decke=False)
    for x_ in(1,-1):riemen(F,[(x_*152,F.yc+.30),(x_*140,F.yc+.66),(x_*92,F.yc+.90),(x_*46,F.yc+.70),(x_*36,F.yc+.05),(x_*62,1.17),(x_*112,1.13)],.034,c='#2e1f13',n=14)
    return m,W
def spitze(F,o,h,W):
    roehre(F,[o,o+[0,.012,0]],[.026,.016],'blech',GOLD,W,8);besteck3d(F,o+np.array([0,.008,0]),h,W,GOLD)
@figur
def ind_sold():
    F=Figur(MANN(.4),haut='b',saat=35);Ar=F.achse('arm');L=F.achse('bein');hose(F,'koeper','#d6d0c2',bis=L.l1+.24,weit=[(0,.014),(.4,.016),(L.l1+.10,.004),(L.l1+.2,0)],falten=.004);schuh(F,'leder','#15110f',ab=.008);schaft(F,'leder','#15110f',hoehe=.40,ab=.011,unten=.075,weit=[(0,.012),(.8,0)],falten=.002)
    aermel(F,'wolle',.88,bis=Ar.L-.02,m=10,weit=[(0,.010),(.12,.014),(.35,.012),(.5,.004)],team=True,falten=.005);rock(F,'wolle',.88,unten=.78,falten=6,tiefe=.010,weit=.050,m=4,team=True,borte=('leinen','#e8dfcc',.010));gewand(F,'wolle',.88,oben=.94,unten=1.0,n=26,ab=.010,team=True,falten=.003,taille=(1.04,.010,.006))
    for S in 'LR':
        P=F.glied('arm',S,*np.meshgrid(np.array([Ar.L-.095,Ar.L-.09,Ar.L-.025,Ar.L-.02]),kreis(12),indexing='ij'),np.array([.004,.008,.008,.004])[:,None],.05,.07);F.tuch(P,F.gew(P,(1,2,5,6)),'wolle','#d9cfb4')
    F.haut(handschuh=('leinen','#ece6da'));fleck(F,0,1.225,.040,.36,'knopf',.88,m=8,n=3,team=True,ab=.004);kragen(F,'wolle','#d9cfb4',.05,0,borte=('borte',.9,.012));guertel(F,1.03,.05,'s:weiss',(1,1,1),schnalle=None);v=F.ort([0],[1.03],.012)[0];niet(F,v,[0,0,1],.028,GOLD,F.gewo(v[None])[0])
    for x in(1,-1):riemen(F,[(x*150,F.yc+.45),(x*95,F.yc+.90),(x*48,F.yc+.62),(x*8,1.26),(-x*30,1.12),(-x*70,1.03)],.048,'s:weiss',(1,1,1),n=14,ab=.003 if x>0 else .007)
    p=F.ort([0],[1.265],.013)[0];niet(F,p,[0,0,1],.024,GOLD,F.gewo(p[None])[0]);epaulette(F);patronentaschen(F,'#17120f',(-30,30));tornister(F);schnurrbart(F,'#5a3a22',.055,.030,.0085);haare(F,'#5a3a22',nacken=-26,dick=.010)
    m=lambda az,i,r,y:(r+(.030*np.exp(-(wink(az)/.75)**2)+.022*np.exp(-(wink(az-PI)/.8)**2))*(i>=6),y-(.022*np.exp(-(wink(az)/.75)**2)+.045*np.exp(-(wink(az-PI)/.8)**2))*(i>=7));helm(F,[(.004,1.878),(.045,1.870),(.075,1.846),(.093,1.805),(.099,1.765),(.101,1.740),(.104,1.732),(.106,1.727)],'leder','#14110f',mod=m,n=24,sz=1.2);helm(F,[(.100,1.752),(.1055,1.748),(.1075,1.738),(.104,1.732)],c=GOLD,sz=1.2,saum='')
    spitze(F,np.array([0,1.876,.052]),.135,KW(F))
    p=np.array([0,1.782,.052+.0985*1.2+.003]);scheibe(F,p,[0,.16,1.],.031,KW(F),stern=.050)
    for x in(1,-1):
        a=np.linspace(75,14,6)*GR*x;P=np.stack([F.kopf(a,np.linspace(1.715,1.578,6)+d,.004,.05,'zyl','no',nurkopf=True) for d in(.006,-.006)]);F.tuch(P,np.broadcast_to(KW(F),P.shape[:2]+(len(BONES),)),'leder','#14110f',zu=False,nach=lambda z:z-F.kc,decke=False)
    return F
@figur
def ind_pfl():
    F=Figur(FRAU,1.70,'female1605','w',saat=37);Ar=F.achse('arm');h=1.70/1.8;schuh(F,'leder','#221812');rock(F,'leinen','#7d93a8',oben=1.05*h,unten=.16,falten=13,tiefe=.026,weit=.12,m=9)
    aermel(F,'leinen','#7d93a8',bis=Ar.L-.03,m=10,weit=[(0,.010),(.10,.034),(.24,.012),(.45,.008)],falten=.005,borte=('leinen','#f3efe6',.05));gewand(F,'leinen','#7d93a8',oben=.95,unten=1.0*h,n=24,ab=.008,taille=(1.06*h,.010,.010));F.haut(hals=1.36)
    schurz(F,'leinen','#f3efe6',1.05*h,.24,.40,0,ab=.008,m=9,n=9,welle=.012,weit=.05);P=np.stack([F.ort(np.linspace(-.5,.5,6),np.full(6,q),.006) for q in(F.yc+.50,F.yc+.28,F.yc+.05,1.18*h,1.11*h,1.05*h)]);F.tuch(P,F.gewo(P),'leinen','#f3efe6',zu=False,saum='olr',nach=lambda z:(z-[0,0,.03])*[1,0,1]);wappen(F,0,F.yc+.10,.12,.95,ab=.004)
    for x in(1,-1):riemen(F,[(x*24,F.yc+.46),(x*44,F.yc+.76),(x*92,F.yc+.90),(x*140,F.yc+.66),(x*165,1.20*h),(x*172,1.08*h)],.045,'leinen','#f3efe6',n=10,dick=.003)
    guertel(F,1.055*h,.045,'leinen','#f3efe6',schnalle=None);b=F.ort([PI],[1.05*h],.02)[0]
    for x in(1,-1):feder(F,[b,b+[x*.09,.05,-.02],b+[x*.11,-.02,-.03],b],.06,'#f3efe6',False,W=F.gewo(b[None])[0],k='leinen',nach=(0,0,-1.));feder(F,[b,b+[x*.03,-.12,-.03],b+[x*.05,-.26,-.05]],.06,'#f3efe6',False,W=F.rockgew(b[None]-[0,.1,0])[0],k='leinen',nach=(0,0,-1.))
    gewand(F,'wolle',.92,oben=.93,kuppel=lambda a:.22-.0*a,n=26,dome=6,zyl=0,ab=.014,falten=.005,team=True,saum='uo',borte=('borte',.92,.022,1),auf=True);ringband(F,'arm',.17,.075,'leinen',.95,ab=.004,seiten='L',team=True)
    haare(F,'#5a3620',nacken=-22,dick=.020,seite=-6);k=F.kopf([PI],[8*GR],.02)[0];kissen(F,k,(.095,.085,.07),'haar','#5a3620',KW(F),e=.9)
    a=np.linspace(-118,118,17)*GR;R_=[]
    for e,d in((78,.024),(58,.026),(44,.028),(36,.024)):R_.append(F.kopf(a*np.interp(e,[36,78],[1.,1.]),np.full(17,e*GR)-abs(a)*.12,d,.07,ohne='o'))
    P=np.stack(R_);F.tuch(P,F.starr(P,Head=1),'leinen','#f7f3ea',zu=False,saum='ulr',nach=lambda z:z-F.kc,decke=False);P=F.kopf(np.linspace(100,260,9)*GR,np.full(9,40*GR),.030,.07);R_=np.stack([P,P+[0,-.10,-.035],P+[0,-.24,-.050]]);F.tuch(R_,F.starr(R_,Head=1),'leinen','#f7f3ea',zu=False,saum='ulr',nach=[0,0,-1.],decke=False);return F
def deckenrolle(F):
    """gerollte Decke in Teamfarbe quer über der Schulter"""
    p=[(-150,F.yc+.50),(-96,F.yc+.88),(-52,F.yc+.66),(-6,F.yc+.02),(34,1.13),(74,.99),(120,.97),(165,1.10),(-172,F.yc+.06)];q=np.array(p,float);P=kurve(F.ort(q[:,0]*GR,q[:,1],.034),22,True)[:-1];W=F.gewo(P);n=len(P);t=ein(np.roll(P,-1,0)-np.roll(P,1,0));N=ein(P-[0,1.2,.03]);b=np.cross(t,N);a=kreis(8);G=P[:,None]+(b[:,None]*np.cos(a)[None,:,None]+N[:,None]*np.sin(a)[None,:,None])*.044;G=np.concatenate([G,G[:1]]);W=np.concatenate([W,W[:1]]);F.tuch(G,np.repeat(W[:,None],8,1),'wolle',.98,team=True,nach=lambda z:z-np.concatenate([P,P[:1]])[:,None],decke=False)
def soldat(haut,saat,hose_,helmart,ton=.62,matt=.60,schuhc='#2a1d14',gamasche='#8a7a58',leder='#4a3018',pack='#6a6248',musk=.4,schal=True,rolle=True,bartc=None,quer=False,**o):
    """Feldanzug der Weltkriegszeit: gedeckte Teamfarbe, Koppelzeug, Gepäck; Decke, Halstuch und Helmband kräftig"""
    F=Figur(MANN(musk),haut=haut,saat=saat);Ar=F.achse('arm');L=F.achse('bein');hose(F,'koeper',hose_,bis=L.l1+.20,ab=.007,weit=[(0,.016),(.15,.034),(.32,.030),(L.l1+.05,.008),(L.l1+.16,0)],falten=.006,n=14);schuh(F,'leder',schuhc,ab=.010)
    if gamasche:
        schaft(F,'leinen',gamasche,hoehe=.45,ab=.007,m=6,unten=.08,falten=.001,saum='')
        for i in range(6):q=L.L-.045-i*.052;a=kreis(12);R=np.stack([F.glied('bein',S_,np.stack([q-.026+.012*np.sin(a),q-.002+.012*np.sin(a),q+.004+.012*np.sin(a)]),np.stack([a]*3),np.array([.004,.008,.002])[:,None],.05,.07,mit=(7,)) for S_ in 'LR']);[F.tuch(R[j],F.gew(R[j],(3,4,7,8)),'leinen',gamasche,saum='',decke=False) for j in(0,1)]
    else:schaft(F,'leder',schuhc,hoehe=.40,ab=.010,unten=.075,weit=[(0,.014),(.8,0)])
    t=dict(team=True,matt=matt);aermel(F,'koeper',ton,bis=Ar.L-.02,m=11,weit=[(0,.012),(.15,.018),(.36,.016),(.5,.004)],falten=.007,**t);rock(F,'koeper',ton,unten=.80,falten=7,tiefe=.012,weit=.055,m=4,**t);gewand(F,'koeper',ton,oben=.94,unten=1.0,n=26,ab=.011,falten=.006,taille=(1.03,.010,.020),**t)
    F.haut();kragen(F,'koeper',ton,.034,0,**t);fleck(F,0,F.yc-.09,.034,.30,'knopf',ton,m=7,n=3,ab=.003,**t)
    for x in(1,-1):fleck(F,x*27*GR,F.yc+.04,.105,.115,'tasche',ton,m=4,n=4,ab=.003,saum='u',**t);fleck(F,x*38*GR,.90,.13,.12,'tasche',ton,m=4,n=4,ab=.003,saum='u',W=F.rockgew,**t)
    if schal:gewand(F,'leinen',.98,oben=1.0,kuppel=lambda a:.74-.20*np.exp(-(a/.45)**2),n=22,dome=4,zyl=0,ab=.014,falten=.006,team=True,saum='uo',auf=True)
    guertel(F,1.03,.05,c=leder,schnalle=MESSING);patronentaschen(F,leder,(-42,-27,27,42));
    for x in(1,-1):riemen(F,[(x*33,1.05),(x*33,1.25),(x*36,F.yc+.30),(x*46,F.yc+.70),(x*92,F.yc+.90),(x*138,F.yc+.66),(x*158,1.20),(x*165,1.06)],.032,c=leder,n=13)
    q=F.ort([-108*GR],[.97],.045,beine=True)[0];w=F.rockgew(q[None])[0];kissen(F,q,(.17,.17,.07),'leinen','#a59a78',w,drehung(y=-108),e=.35);q=F.ort([112*GR],[.96],.045,beine=True)[0];w=F.rockgew(q[None])[0];kissen(F,q,(.13,.17,.08),'wolle','#6b6a52',w,drehung(y=112),e=.7);roehre(F,[q+[0,.08,0],q+[0,.105,0]],.016,'blech',HELL,w,6)
    if quer:deckenrolle(F)
    else:tornister(F,.98 if rolle else None,pack,'leinen',(.29,.30,.13))
    haare(F,bartc or '#3b2819',nacken=-24,dick=.008);return F
def helmband(F,r,y,sz,c=.98,hoehe=.016,ab=.003,mitte=(0,0,.052)):helm(F,[(r+ab*.4,y+hoehe/2+.002),(r+ab,y+hoehe/2),(r+ab,y-hoehe/2),(r+ab*.4,y-hoehe/2-.002)],'leinen',c,sz=sz,team=True,saum='',decke=False,mitte=mitte)
@figur
def welt_de():
    F=soldat('f',41,'#5f6660','de',gamasche=None,schuhc='#1c1512',pack='#5a4a34',bartc='#8a6a3c');m=lambda az,i,r,y:(r+(i>=6)*(.012+.020*np.exp(-(wink(az)/.6)**2)+.014*np.exp(-(wink(az-PI)/1.1)**2))*(i-5)/2,y-(i>=6)*(i-5)/2*(.034*sm(.7,1.4,abs(az))+.012));helm(F,[(.004,1.866),(.045,1.860),(.076,1.838),(.097,1.800),(.104,1.762),(.106,1.735),(.110,1.722),(.114,1.712)],'blech','#6d756b',mod=m,n=24,sz=1.17,fein=True,mitte=(0,.012,.050))
    for x in(1,-1):roehre(F,[[x*.098,1.807,.063],[x*.112,1.807,.063]],[.011,.009],'blech','#6d756b',KW(F),6)
    helmband(F,.1050,1.769,1.17,mitte=(0,0,.050));return F
@figur
def welt_us():
    F=soldat('b',42,'#8a7a50','us',gamasche='#94845a',schuhc='#5a3a22',pack='#7a6c48',bartc='#4a3320');h=lambda a:.006*np.cos(2*a);b=lambda az,i,r,y:(r*(1-.10*(np.cos(2*az)<-.2)*(i<4)*(i>0)),y)
    hutkrempe(F,'wolle','#a08a5c',[(.004,1.905),(.028,1.893),(.052,1.862),(.082,1.815),(.095,1.775),(.099,1.750)],.180,hoch=h,band=('leinen',.98,1),sz=1.14)
    for a in(45,135,225,315):p=np.array([np.sin(a*GR)*.047,1.872,np.cos(a*GR)*.047*1.14+.05]);kissen(F,p,(.030,.055,.030),'wolle','#a08a5c',KW(F),e=.9,m=4,n=6)
    return F
@figur
def welt_ru():
    F=soldat('a',43,'#6d6a4c','ru',gamasche=None,schuhc='#241a13',pack='#7a6f50',musk=.6,bartc='#5a3a22',quer=True);bart(F,'#5a3a22',lang=.03,dick=.014);schnurrbart(F,'#5a3a22',.045,-.006,.010)
    helm(F,[(.004,1.872),(.060,1.874),(.092,1.862),(.108,1.835),(.112,1.790),(.108,1.748),(.100,1.732)],'fell','#6e655a',sz=1.14,n=20);k=F.starr(np.zeros((1,3)),Head=1)[0];niet(F,np.array([0,1.80,.052+.112*1.14]),[0,.1,1],.020,GOLD,k);return F
@figur
def welt_jp():
    F=soldat('e',44,'#8f8050','jp',gamasche='#a0905e',schuhc='#4a3018',pack='#857548',musk=.3,bartc='#15100e');m=lambda az,i,r,y:(r,y);helm(F,[(.004,1.836),(.055,1.834),(.086,1.822),(.099,1.795),(.100,1.752),(.100,1.735)],'koeper','#9a8a58',sz=1.16,n=18);helmband(F,.100,1.752,1.16);a=np.linspace(-62,62,9)*GR;P=np.stack([np.stack([np.sin(a)*r,np.full(9,y)-.010*(1-np.cos(a)),np.cos(a)*r*1.16+.052],1) for r,y in((.100,1.740),(.122,1.728),(.140,1.712-.0))]);P[1:,:,0]*=.96;F.tuch(P,F.starr(P,Head=1),'leder','#3a2616',zu=False,saum='ulr',nach=[0,1.,.2],decke=False)
    for i in range(4):
        a=np.linspace(98+i*42,98+i*42+40,4)*GR;P=np.stack([np.stack([np.sin(a)*r,np.full(4,y),np.cos(a)*r*1.16+.045],1) for r,y in((.102,1.750),(.108,1.68),(.118,1.60),(.126,1.525))]);F.tuch(P,np.stack([np.broadcast_to(KW(F)*(1-q)+KW(F,'Chest')*q,(4,len(BONES))) for q in(0,0,.25,.5)]),'koeper','#b0a070',zu=False,saum='ulr',nach=lambda z:(z-F.kc)*[1,0,1],decke=False)
    niet(F,np.array([0,1.785,.052+.0995*1.16]),[0,.1,1],.014,GOLD,KW(F));return F
@figur
def welt_uk():
    """Osmanischer Soldat (Janitschar): Fez mit Quaste, Pluderhose"""
    F=soldat('c' if 0 else 'a',45,'#8a7a58','ot',gamasche='#7a6a4a',schuhc='#3a2616',pack='#6f5a3c',musk=.5,bartc='#1c1411');F.ht=np.array([.86,.72,.60]);schnurrbart(F,'#1c1411',.065,.026,.010);helm(F,[(.004,1.876),(.055,1.876),(.074,1.872),(.082,1.835),(.092,1.780),(.099,1.735)],'wolle',.95,team=True,sz=1.15,n=18,matt=.1);p=np.array([0,1.878,.052]);roehre(F,[p,p+[0,.012,-.01],p+[.02,.004,-.085],p+[.02,-.05,-.105]],.004,'haar','#17120f',KW(F),5);roehre(F,[p+[.02,-.045,-.105],p+[.02,-.06,-.106],p+[.02,-.12,-.110]],[.007,.012,.013],'haar','#17120f',KW(F),6);return F
@figur
def welt_at():
    """Gebirgsjäger: Filzhut mit Adlerfeder und Federbusch"""
    F=soldat('b',46,'#77756a','at',gamasche='#6f7a62',schuhc='#4a3018',pack='#6a5a40',bartc='#6a4526');schnurrbart(F,'#6a4526',.055,.020,.009);hutkrempe(F,'wolle','#5d6650',[(.004,1.868),(.040,1.872),(.070,1.858),(.086,1.825),(.095,1.780),(.100,1.750)],.150,hoch=lambda a:.040*sm(.9,1.6,abs(wink(a)))-.012*np.exp(-(a/.7)**2),band=('leinen',.98,1),sz=1.14);b=np.array([.092,1.775,.03]);feder(F,[b,b+[.02,.12,-.03],b+[.015,.24,-.09]],.040,'#4a3a2a',False,nach=(.2,0,1.))
    for i in range(4):feder(F,[b,b+[.03+.01*i,.05-.01*i,-.05],b+[.04+.012*i,.03-.03*i,-.12],b+[.035,-.03-.03*i,-.17]],.055,.98,True,nach=(1.,.3*i-.4,.2))
    return F
def eins(n):
    try:F=FIG[n]();r=F.fertig(Z_+'/'+n+'.glb');return n,r,{k[0]+k[1]:sum(len(x[3]) for x in t.L) for k,t in F.T.items()}
    except Exception:import traceback;return n,traceback.format_exc()[-900:]
if __name__=='__main__':
    from multiprocessing import Pool
    Z_=os.path.abspath(sys.argv[3]);pat=sys.argv[4] if len(sys.argv)>4 else '.';L=[n for n in FIG if re.search(pat,n)]
    with Pool(min(3,len(L))) as P:
        for r in P.imap_unordered(eins,L):print(*r,flush=True)
