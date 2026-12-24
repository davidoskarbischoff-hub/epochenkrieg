"""Pferde aus Scans: Körper vom steigenden Porzellanpferd (Poly Haven horse_statue_01, CC0), Kopf und Hals von der Bronzebüste (horse_head, CC0), Skelett und Bewegungen von „White Horse“ (Quaternius, CC0).
Aufruf: NPK=<Ordner mit node_modules> python3 pferd.py QUELLE ARBEIT ZIEL [leib|bogen|bau …]
QUELLE = Ordner mit horse_statue_01/, horse_head/ (je m.gltf) und horse.glb (White Horse ohne Kompression); ARBEIT = Zwischenstände; ZIEL = bekommt pferd_*.glb und tex/pferd.webp, tex/pferd_n.webp.
leib: Statue auf vier Beine stellen, Kopf ansetzen, beide Seiten gleich machen. bogen: Fell, Haare, Leder, Tuch malen. bau: Mähne, Schweif, Sattelzeug, Schabracken, Haut-Gewichte."""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from tier import *
from glb import Glb
QU,AR,ZI=[os.path.abspath(q) for q in sys.argv[1:4]];WAS=sys.argv[4:] or ['leib','bogen','bau'];SP=A(-1,1,1)
H_FELL=512;Z0,Z1,Y0,Y1=-2.45,3.65,-.02,4.95 # Fell-Bild = Seitenansicht
# ================= Leib =================
def leib():
    V,F=max(gltf(QU+'/horse_statue_01'),key=lambda p:len(p[0]));V=V@A([0,0,-1],[0,1,0],[1,0,0])*100;V,F=schweissen(V,F,2e3)
    V,F=teile(V,F);V=glatt(V,F,3);V,F=teile(V,F);V=glatt(V,F,2)
    # Knochen in der Statue (Q, cm) und im stehenden Pferd (Z, Masse des Quaternius-Skeletts); L = links, R = rechts
    Q=dict(P0=A(.1,8.9,-5.9),P1=A(0,10,-2.7),P2=A(-.1,11.3,.4),P3=A(-.1,13.9,1.9),P4=A(-.2,16.6,1.6),P5=A(.3,19.2,2.6),P6=A(1.1,17.4,5.3),T1=A(.2,9.2,-6.3),T2=A(.6,6.5,-7.4),T3=A(1.4,3.4,-6),
     SL=A(.9,14.4,.3),AL=A(1.5,14,2.9),EL=A(1.75,12.45,2.75),KL=A(2,13.65,5.6),FL=A(2.13,11.65,6.85),CL=A(2,10.1,6.7),SR=A(-.9,14.4,.3),AR=A(-1.6,14,3),ER=A(-1.6,12.75,3.35),KR=A(-1.29,14.85,5.6),FR=A(-1.03,13.55,7.9),CR=A(-.84,12.3,8.15),
     HR=A(-1.2,9.8,-4.3),TR=A(-1.6,8.2,-1.9),OR=A(-.72,4.75,-2.95),GR=A(-1.3,3.4,.02),BR=A(-1.42,2.4,.95),HL=A(1.3,9.8,-4.3),TL=A(1.8,8,-1.6),OL=A(1.9,5,-3.7),GL=A(1.8,3.2,-1.6),BL=A(1.8,2.2,-.9))
    Z=dict(P0=A(0,2.80,-1.82),P1=A(0,2.72,-.72),P2=A(0,2.60,.36),P3=A(0,2.95,1.30),P4=A(0,3.75,1.75),P5=A(0,4.45,2.35),P6=A(0,3.7,3.3),T1=A(0,3,-1.95),T2=A(0,2,-2.15),T3=A(0,1,-2.1),
     SL=A(.28,3,.85),AL=A(.36,2.42,1.47),EL=A(.40,1.98,1.14),KL=A(.42,1.178,1.36),FL=A(.42,.41,1.33),CL=A(.42,.02,1.56),HL=A(.40,2.90,-1.25),TL=A(.47,2.12,-.80),OL=A(.42,1.33,-1.80),GL=A(.42,.41,-1.80),BL=A(.42,.02,-1.53))
    Z.update({n[0]+'R':p*SP for n,p in list(Z.items()) if n[-1]=='L'})
    K=[('P0','P1',2.),('P1','P2',2.1),('P2','P3',2.2),('P3','P4',1.4),('P4','P5',1.2),('P5','P6',1.),('T1','T2',.6),('T2','T3',1.2)]
    for s in'LR':K+=[(a+s,b+s,r) for a,b,r in(('S','A',.9),('A','E',.8),('E','K',.6),('K','F',.4),('F','C',.5),('H','T',1.3),('T','O',.75),('O','G',.42),('G','B',.5))]
    W=waerme(V,F,[(a,Q[a],Q[b],r) for a,b,r in K],1.,.15);V0=V;V=umstellen(V,W,K,Q,Z,.318);schweif=W[:,6]+W[:,7]
    # Büste: Sockel weg, Hals auf die Richtung des Skeletts biegen
    Vb,Fb=schweissen(*gltf(QU+'/horse_head')[0]);import scipy.sparse.csgraph as cg
    l=cg.connected_components(sp.coo_matrix((np.ones(len(Fb)*2),(np.r_[Fb[:,0],Fb[:,1]],np.r_[Fb[:,1],Fb[:,2]])),(len(Vb),)*2),directed=False)[1];Fb=Fb[l[Fb[:,0]]==np.bincount(l).argmax()];u,k=np.unique(Fb,return_inverse=True);Vb=Vb[u];Fb=k.reshape(-1,3)
    QB=dict(a=A(0,.075,.02),b=A(0,.19,.010),c=A(0,.272,.043),d=A(0,.345,.0775),e=A(0,.265,.205));ZB=dict(a=A(0,2.15,1.15),b=A(0,3.02,1.38),c=A(0,3.62,1.82),d=A(0,4.20,2.40),e=A(0,3.32,3.28));KB=[('a','b',.05),('b','c',.045),('c','d',.04),('d','e',.04)]
    auge=np.argmin(np.hypot(Vb[:,1]-.3496,Vb[:,2]-.136)-Vb[:,0]*.5);Vb=umstellen(Vb,waerme(Vb,Fb,[(a,QB[a],QB[b],r) for a,b,r in KB],1.,.01),KB,QB,ZB,7.8);print('Auge',Vb[auge].round(3))
    # Schweif, Sockelplatte und linkes Hinterbein fallen weg
    huf=lambda x,z:np.hypot(V[:,0]-x,V[:,2]-z)<.36
    weg=(schweif>.22)|((V[:,1]<.42)&~(huf(.42,1.47)|huf(-.42,-1.62)))|(V0[:,1]<2.24)|((V0[:,2]>1.55)&(V0[:,1]<4));Fk=F[~weg[F].any(1)]
    mz=np.arange(-1.7,1.7,.1);mx=[]
    for z in mz:k=(abs(V[:,2]-z)<.12)&(V[:,1]>2.35)&(V[:,1]<3.1)&~weg;mx.append((V[k,0].min()+V[k,0].max())/2)
    mx=np.convolve(np.pad(mx,3,'edge'),np.ones(7)/7,'valid');Vm=V.copy();Vm[:,0]-=np.interp(V[:,2],mz,mx)*sm(1.2,1.9,V[:,1]);S=Feld(Vm,Fk);B=Feld(Vb,Fb,.014,.018)
    KAMM=A([3.2,3.9],[2.75,4.36],[2.45,4.46],[2.05,4.37],[1.69,4.16],[1.325,3.87],[1.035,3.62],[.745,3.43],[.53,3.33],[.2,3.29])
    def kamm(p):y=np.interp(-p[:,2],-KAMM[:,0],KAMM[:,1]);h=1-sm(2.35,2.62,p[:,2]);return (p[:,1]-y+2.6*p[:,0]**2*h)*.8-(1-h)*.03 # Mähne der Büste abschneiden, Kamm runden
    def vorn(q):
        # linkes Vorderbein; Röhre und Sehne verstärkt, Fuss vom Hinterbein übernommen (der gescannte ist angewinkelt)
        f=smin(S(q),smin(kapsel(q,[.42,1.10,1.365],[.42,.50,1.335],.066),kapsel(q,[.42,1.02,1.29],[.42,.50,1.262],.040,.042),.05),.07);k=q[:,1]<.56
        if k.any():p=q[k]*SP;p[:,2]-=3.13;w=sm(.36,.54,q[k,1]);f[k]=f[k]*w+S(p)*(1-w)
        return f
    def koerper(p):
        # vorn die linke, hinten die rechte Hälfte der Statue, Hals und Kopf aus der Büste; gespiegelt
        q=p.copy();q[:,0]=abs(q[:,0])/(1+.07*sm(1.7,2.2,q[:,1])*(1-sm(1.,1.7,q[:,2])));w=sm(-.08,.62,(q[:,2]-1.38)*.59+(q[:,1]-3.02)*.806);z=sm(-.75,-.05,q[:,2]);f=np.zeros(len(q));k=w<1
        if k.any():
            a=np.zeros(k.sum());b=a.copy();qa=q[k];za=z[k]
            if (za>0).any():a[za>0]=vorn(qa[za>0])
            if (za<1).any():b[za<1]=S(qa[za<1]*SP)
            f[k]=a*za+b*(1-za)
        g=np.zeros(len(q));k=w>0
        if k.any():g[k]=smax(smax(B(q[k]),kamm(q[k]),.05),-kapsel(q[k],[.17,4.44,2.44],[.23,4.95,2.85],.10,.12),.05)
        return smax(smax(f*(1-w)+g*w,-ellip(p,[0,3.02,-2.52],[.35,.45,.55]),.08),-p[:,1],.02)
    P,Fo=netz(koerper,(-1.1,-.1,-2.5),(1.1,5.4,3.9),.0145);P=glatt(P,Fo,2);P=glatt(P,Fo,26,.45,-.46,sm(1.35,1.9,P[:,1])*(1-sm(3.2,3.7,P[:,1]))*(1-sm(1.5,1.9,P[:,2])));N=normalen(P,Fo)
    ao=np.ones(len(P))
    for h,g in((.06,.25),(.14,.3),(.3,.3),(.55,.25)):ao-=g*(1-np.clip(koerper(P+N*h)/h,0,1))
    G=nachbarn(Fo,len(P));X=P.copy()
    for _ in range(12):X=G@X
    kr=((X-P)*N).sum(1);kr=kr/np.percentile(abs(kr),96);ao=np.clip(ao,0,1)
    for _ in range(3):ao=G@ao;kr=G@kr
    np.savez(AR+'/leib.npz',V=P,F=Fo,N=N,ao=ao,kr=kr,auge=Vb[auge]);print('Leib',P.shape,Fo.shape,'AO',ao.min().round(2),ao.mean().round(2))
if 'leib' in WAS:leib()
# ================= Bildbogen =================
STREIFEN=[('haar',112),('leder',56),('riemen',32),('borte',24),('eisen',24),('messing',24),('wolle',48),('decke',160),('kachel',128)];PAD=8;LAGE={};_y=2*H_FELL
for n,h in STREIFEN:LAGE[n]=(_y+PAD,_y+PAD+h);_y+=h+2*PAD
HB=int(np.ceil(_y/64)*64)
def V_(n,a=0.,b=1.):o,u=LAGE[n];return ((o+.75+(u-o-1.5)*a)/HB,(o+.75+(u-o-1.5)*b)/HB)
def bogen():
    L=np.load(AR+'/leib.npz');V,F,N=L['V'],L['F'],L['N'];g=(H_FELL,1024);B,T=male_seite(V,F,np.stack([L['ao'],L['kr']],1),g,(Z0,Z1),(Y0,Y1));i=nd.distance_transform_edt(T<-1e8,return_indices=True)[1];B=B[i[0],i[1]];ao,kr=B[...,0],nd.gaussian_filter(B[...,1],.8)
    z=Z0+(np.arange(1024)+.5)[None]/1024*(Z1-Z0)+np.zeros((H_FELL,1));y=Y1-(np.arange(H_FELL)+.5)[:,None]/H_FELL*(Y1-Y0)+np.zeros((1,1024));q=np.stack([np.zeros_like(z),y,z],-1).reshape(-1,3);seg=lambda a,b:dseg(q,A(0,*a),A(0,*b)).reshape(z.shape)
    # Haarrichtung: Kopf zur Nase, Hals nach hinten unten, Rumpf nach hinten, Beine nach unten
    kopf=1-sm(.34,.55,seg((4.2,2.55),(3.55,3.35)));hals=sm(.75,1.35,z+.25*(y-3))*sm(2.55,2.95,y)*(1-kopf);bein=(1-sm(1.55,2.15,y))*(1-kopf);rumpf=np.clip(1-kopf-hals-bein,0,1);D=np.stack([(kopf*.75-hals*.62-rumpf-bein*.06)*168,(kopf*.66+hals*.74+rumpf*.13+bein)*103],-1);D=nd.gaussian_filter(D,(5,5,0))
    haar=lic(D,3,10,1.)*.75+lic(D,4,5,.7)*.45;gr=fbm(H_FELL,9,11);w=np.random.default_rng(5)
    l=(.80+.20*ao)*(1-.17*np.clip(kr,0,1.6)+.10*np.clip(-kr,0,1.5))*(1+.032*haar)*(1+.035*gr);rgb=np.repeat((l*.84)[...,None],3,2);h=haar*.26-np.clip(kr,-1.5,2)*1.5
    # Hufe: unter dem Kronrand Horn mit Ringen
    hufe=np.zeros_like(l)
    for zf,zt in((-1.86,-1.33),(1.27,1.80)):k=(z>zf-.12)&(z<zt+.12);rand=.115+(z-zf)/(zt-zf)*.075;m=k*(1-sm(-.012,.012,y-rand));hufe=np.maximum(hufe,m)
    ring=np.sin((y+.02*rausch(H_FELL,30,8,21))*2*np.pi/.028);horn=A(.30,.265,.225)*(1+.07*ring+.10*gr)[...,None];rgb=misch(rgb,horn,hufe);h=h*(1-hufe)+ring*.5*hufe
    # Augenrand, Nüstern und Maul dunkler
    au=L['auge'];d=np.hypot((z-au[2])/.115,(y-au[1])/.085);rgb*=(1-.62*np.exp(-d**4))[...,None];rgb*=(1-.35*(1-sm(.10,.24,np.hypot(z-3.42,y-3.62)))-.12*(1-sm(.25,.45,np.hypot(z-3.36,y-3.52))))[...,None]
    a1=rgb;h1=h
    # Apfelschimmel: helle runde Flecken mit dunklem Netz, am stärksten auf Kruppe, Flanke und Schulter
    p=[];x=0
    for iz in range(-4,42):
        for iy in range(-2,32):p.append((iz*26+(iy%2)*13+w.normal()*4.6,iy*16.5+w.normal()*3.1))
    p=np.array(p);t=cKDTree(p*A(1,1.63));yy,xx=np.mgrid[0:H_FELL,0:1024]+.5;d2=t.query(np.stack([xx+2.5*rausch(H_FELL,60,60,31),(yy+1.6*rausch(H_FELL,60,60,32))*1.63],-1).reshape(-1,2),k=2)[0].reshape(H_FELL,1024,2);gr_=11.5*(1+.22*rausch(H_FELL,34,34,34));fl=nd.gaussian_filter(np.exp(-(d2[...,0]/gr_)**2.6)*sm(-2,9,d2[...,1]-d2[...,0]),(1.6,2.6))
    st=np.clip(1.15*np.exp(-((z+1.35)/.95)**2-((y-2.8)/.75)**2)+.95*np.exp(-((z-.2)/.9)**2-((y-2.35)/.55)**2)+.75*np.exp(-((z-1.25)/.5)**2-((y-2.7)/.7)**2)+.35*np.exp(-((z-1.6)/.5)**2-((y-3.4)/.5)**2),0,1)*(1-kopf);ap=1+st*(fl*.46-.24)*(1+.2*rausch(H_FELL,90,90,33));sp=nd.gaussian_filter((w.random((H_FELL,1024))>.9985).astype(float),.8)*4*(kopf+hals);a2=rgb*(ap*(1-.3*np.clip(sp,0,1))*(1-hufe)+hufe)[...,None]
    X=np.zeros((HB,1024,4));X[...,3]=1;HH=np.zeros((HB,1024));X[:H_FELL,:,:3]=a1;X[H_FELL:2*H_FELL,:,:3]=a2;HH[:H_FELL]=HH[H_FELL:2*H_FELL]=h1
    def rein(n,c,hh,op=1.,per=False):
        o,u=LAGE[n];assert c.shape[0]==u-o,n;m='wrap' if per else 'edge';e=PAD+(HB-u-PAD if n==STREIFEN[-1][0] else 0);X[o-PAD:u+e,:,:3]=np.pad(np.clip(c,0,1),((PAD,e),(0,0),(0,0)),mode=m);X[o-PAD:u+e,:,3]=np.pad(np.broadcast_to(np.asarray(op,float),c.shape[:2]),((PAD,e),(0,0)),mode=m);HH[o-PAD:u+e]=np.pad(hh,((PAD,e),(0,0)),mode=m)
    eins=lambda H:np.ones((H,1024,3))
    # Haar: lange Strähnen nach rechts, dunkle Furchen
    H=112;s=rausch(H,5,420,41)*.5+rausch(H,9,900,42)*.45+rausch(H,3,120,43)*.6;f=np.clip(-rausch(H,4,260,44)-.9,0,2);l=.80+.10*s-.20*f;rein('haar',eins(H)*np.clip(l,.2,1.15)[...,None]*.9,s*1.5-f*2.2,1.,True)
    # Leder und Riemen
    H=56;n=fbm(H,14,51);na=rausch(H,260,260,52);kn=np.clip(np.abs(rausch(H,26,40,53))-.05,0,.5);c=eins(H)*hexf('#6b4226')*(.92+.13*n+.05*na)[...,None];c=misch(c,eins(H)*hexf('#2c1a10'),(1-sm(0,.09,kn))*.4);c=misch(c,eins(H)*hexf('#a8784a'),sm(1.1,2.2,n)*.45);rein('leder',c,na*.35-(1-sm(0,.09,kn))*1.2,1.)
    H=32;v=(np.arange(H)[:,None]+.5)/H;x=np.arange(1024)[None];n=fbm(H,16,55);na=rausch(H,240,240,56);ka=1-np.minimum(v,1-v)*2;c=eins(H)*hexf('#4a2c1a')*(.95+.12*n+.05*na-.35*sm(.78,1,ka))[...,None];sti=((np.abs(v-.17)<.035)|(np.abs(v-.83)<.035))&((x%12)<8);c=misch(c,eins(H)*hexf('#cdb489'),sti*.75);rein('riemen',c,na*.3+(1-ka**4)*1.6+sti*1.,1.)
    # Borte: Goldtresse auf Weiss
    H=24;v=(np.arange(H)[:,None]+.5)/H*2-1;zz=np.abs(((x/16.+np.abs(v)*.5)%1)-.5);go=(np.abs(v)>.70)|(zz>.27);c=misch(eins(H)*hexf('#ece6d6'),eins(H)*hexf('#d3a13f'),go)*(1+.05*rausch(H,300,300,61)-.22*(np.abs(v)>.93))[...,None];rein('borte',c,go*1.5,1.)
    # Eisen, Messing
    for nm,c0,se in(('eisen','#a9abb0',65),('messing','#cf9d4c',66)):H=24;n=fbm(H,18,se);k=np.clip(rausch(H,20,500,se+5)-1.3,0,1);c=eins(H)*hexf(c0)*(.93+.08*n+.25*k)[...,None];rein(nm,c,n*.5-k,1-.6*(.95-.25*sm(1,2,n)))
    # Wolldecke (Mantelsack): Köper mit Streifen
    H=48;v=np.arange(H)[:,None];kp=np.sin((x+v)*2*np.pi/8)*.5+.5;st=(np.abs(((x/128.)%1)-.5)<.045)|(np.abs(((x/128.)%1)-.62)<.02);c=misch(eins(H)*hexf('#8b8272'),eins(H)*hexf('#5d2a22'),st)*(.80+.16*kp+.07*fbm(H,20,71))[...,None];rein('wolle',c,kp*1.1,1.,True)
    # Tuch in Teamfarbe: Damast, unten Goldlitze, weisse Zacken, Fransen (Deckkraft = 1 − .6 × Farbanteil)
    H=160;v=(np.arange(H)[:,None]+.5)/H;yy=np.arange(H)[:,None];rx=((x+yy*2)%64)/64.;ry=((x-yy*2)%64)/64.;gi=np.minimum(np.minimum(rx,1-rx),np.minimum(ry,1-ry));bl=np.exp(-((rx-.5)**2+(ry-.5)**2)/.018)+.7*np.exp(-(((rx-.5)*(ry-.5))**2)/.00012)*np.exp(-((rx-.5)**2+(ry-.5)**2)/.05);da=.10*(1-sm(.02,.05,gi))+.13*np.clip(bl,0,1);web=np.sin(x*2*np.pi/4)*.5*np.sin(yy*2*np.pi/4)*.5
    c=eins(H)*(.80+da+.03*fbm(H,10,81)+.05*web)[...,None];m=np.ones((H,1024));go=hexf('#d8a848');lit=lambda a,b:((v>a)&(v<b))*1.;q=lit(.795,.815)+lit(.925,.94);za=lit(.815,.925)*(((np.abs(((x/32.)%1)-.5)*2)<(v-.815)/.11)*1.);ws=lit(.815,.925)*(1-za);fr=(v>.94)*1.
    c=misch(c,eins(H)*hexf('#efe9db')*(.95+.04*web)[...,None],ws);c=misch(c,eins(H)*go*(1+.12*np.sin(x*2*np.pi/6))[...,None],q+za*0);c=misch(c,eins(H)*go*(.62+.38*(np.sin(x*2*np.pi/5)*.5+.5))[...,None],fr);m=m*(1-np.clip(q+ws+fr,0,1));rein('decke',c,da*7+web*1.2+q*1.6+fr*np.sin(x*2*np.pi/5)*1.4,1-.6*m)
    # Kacheln 128×128: Auge, Löffel, Gabel
    H=128;K=eins(H)*.5;op=np.ones((H,1024));hk=np.zeros((H,1024));S=4;yy,xx=np.mgrid[0:H,0:H]+.5;r=np.hypot(xx-64,yy-64);K[:,:128]=misch(np.ones((H,H,3))*hexf('#0d0806'),np.ones((H,H,3))*hexf('#4a2a12')*(1+.2*rausch(128,40,40,91,128))[...,None],(1-sm(30,40,r)));K[:,:128]*=(1-.9*(1-sm(.8,1.2,np.hypot((xx-64)/24,(yy-64)/11))))[...,None];gl=np.exp(-(((xx-76)/7)**2+((yy-46)/6)**2)**1.5)+.35*np.exp(-(((xx-50)/9)**2+((yy-80)/5)**2)**2);K[:,:128]=np.clip(K[:,:128]+gl[...,None],0,1)
    o,_=LAGE['decke'];feld=X[o:o+126,:,:3];feld=np.concatenate([feld,feld[:2]]) # gleicher Damast wie das Tuch
    for nr,art in((1,'loeffel'),(2,'gabel')):
        im=Image.new('L',(H*S,H*S),0);d=ImageDraw.Draw(im);R=lambda *a:[int(k*S) for k in a];d.ellipse(R(7,7,121,121),outline=255,width=5*S);d.ellipse(R(15,15,113,113),outline=255,width=2*S)
        if art=='loeffel':d.ellipse(R(47,22,81,68),fill=255);d.polygon(R(61,64,67,64,69,98,72,106,56,106,59,98),fill=255)
        else:
            for x0 in(46,58.5,71):d.rounded_rectangle(R(x0,22,x0+6.5,56),3*S,fill=255)
            d.rounded_rectangle(R(46,50,77.5,64),6*S,fill=255);d.polygon(R(59,62,65,62,67,98,70,106,54,106,57,98),fill=255)
        q=np.asarray(im.resize((H,H),Image.LANCZOS),float)/255;kn=nd.gaussian_filter(q,1.2)-nd.gaussian_filter(np.roll(np.roll(q,2,0),2,1),1.6);s=slice(nr*128,nr*128+128);K[:,s]=misch(feld[:,s],np.ones((H,H,3))*hexf('#f0dfae')*(1+.45*kn)[...,None],q);op[:,s]=1-.6*(1-q);hk[:,s]=q*2.5
    rein('kachel',K,hk,op)
    os.makedirs(ZI+'/tex',exist_ok=True);Image.fromarray((np.clip(X,0,1)*255+.5).astype(np.uint8)).save(ZI+'/tex/pferd.webp',quality=88,method=6,exact=True);Image.fromarray((relief(HH,.5)*255+.5).astype(np.uint8)).save(ZI+'/tex/pferd_n.webp',quality=84,method=6);Image.fromarray((np.clip(X[...,:3],0,1)*255).astype(np.uint8)).save(AR+'/bogen.png');print('Bogen',HB,{n:os.path.getsize(ZI+'/tex/'+n)//1024 for n in('pferd.webp','pferd_n.webp')},'KB')
if 'bogen' in WAS:bogen()
# ================= Bau =================
CLIPS=['Idle','Idle_2','Idle_Headlow','Walk','Gallop','Attack_Kick','Eating','Death']
def bau():
    L=np.load(AR+'/leib.npz');P,Fo,N,ao=L['V'],L['F'],L['N'],L['ao'];g=Glb(QU+'/horse.glb');J=[g.nodes[i]['name'] for i in g.j['skins'][0]['joints']]
    K=[('Back',A(0,3,-1.9),A(0,2.95,-1.1),.62),('Torso',A(0,2.8,-.95),A(0,2.72,-.1),.62),('Torso2',A(0,2.7,.05),A(0,2.7,.75),.66),('Torso3',A(0,2.72,.9),A(0,2.85,1.35),.6),('Neck1',A(0,2.95,1.42),A(0,3.25,1.7),.5),('Neck2',A(0,3.3,1.75),A(0,3.68,2.1),.36),('Neck3',A(0,3.72,2.13),A(0,4.1,2.45),.3),('Head',A(0,4.15,2.55),A(0,3.5,3.3),.24)]
    for s,x in(('L',1),('R',-1)):K+=[(n+'.'+s,A(a[0]*x,*a[1:]),A(b[0]*x,*b[1:]),r) for n,a,b,r in(('FrontShoulder',(.30,3,.95),(.36,2.45,1.35),.30),('FrontUpperLeg',(.41,2.05,1.25),(.42,1.25,1.36),.17),('FrontLowerLeg',(.42,1.12,1.36),(.42,.47,1.33),.10),('IKFrontLeg',(.42,.38,1.34),(.42,.24,1.42),.11),('FF',(.42,.14,1.42),(.42,.05,1.6),.13),
        ('BackLeg',(.42,2.85,-1.3),(.45,2.2,-1.),.36),('BackUpperLeg',(.45,2,-1),(.42,1.42,-1.68),.20),('BackLowerLeg',(.42,1.26,-1.82),(.42,.5,-1.8),.11),('IKBackLeg',(.42,.38,-1.79),(.42,.24,-1.71),.11),('FFB',(.42,.14,-1.7),(.42,.05,-1.53),.13))]
    um,Fm=mso(P,Fo,N,60000,.01,.1,AR+'/t');Wk=waerme(P[um],Fm,K);W=np.zeros((len(um),len(J)))
    for j,k in enumerate(K):W[:,J.index(k[0])]+=Wk[:,j]
    H=Haut(P[um],N[um],W);kn=lambda *a:np.sum([np.eye(len(J))[J.index(n)]*w for n,w in a],0)
    # Körper: Kopf bekommt mehr Dreiecke
    c=A(0,4,2.8);u,F=mso(c+(P-c)*(1+.7*(1-sm(.8,1.6,np.linalg.norm(P-c,axis=1))))[:,None],Fo,N,6600,.05,.5,AR+'/t');V,VN=P[u],N[u];x,y,z=V.T;n=VN
    schw=np.maximum(1-sm(.80,1.38,y),1-sm(.12,.36,np.linalg.norm(V-A(0,3.55,3.42),axis=1)));hell=np.clip(sm(.25,.8,-n[:,1])*sm(1.6,1.9,y)*(1-sm(2.3,2.7,y))+.8*sm(.2,.8,-n[:,0]*np.sign(x))*sm(1.15,1.5,y)*(1-sm(2.,2.4,y))+.5*np.exp(-((np.linalg.norm(V-A(0,3.6,3.36),axis=1)-.36)/.11)**2),0,1)
    ab=np.maximum((1-sm(.05,.10,abs(x)+.02*np.sin(z*9)))*sm(2.84,2.92,z)*sm(.2,.5,n[:,1])*sm(3.52,3.62,y),(1-sm(.52,.60,y))*((z<0)|(x<0)))
    bild=lambda y_,z_:np.stack([(z_-Z0)/(Z1-Z0),(1-(y_-Y0)/(Y1-Y0))*H_FELL/HB],1);yv=y+.30*(1-sm(0,.5,abs(x)))*sm(.2,.8,n[:,1])*sm(2.2,2.7,y)-.22*(1-sm(0,.4,abs(x)))*sm(.2,.8,-n[:,1])*sm(1.6,1.9,y);C=np.stack([schw,hell,(.34+.66*ao[u])*(.90+.10*sm(-.6,.5,n[:,1])),ab],1)
    fell=Teil('skin_fell');fell.add(V,n,bild(yv.clip(Y0+.01,Y1-.01),z),F,H.gew(V,6),C)
    # Ohren: aussen und innen eine gewölbte, spitz zulaufende Schale
    for s in(1,-1):
        a,b=A(.150*s,4.33,2.47),A(.215*s,4.83,2.80);yo=ein(b-a);v=A(.62*s,-.25,.75);zo=ein(v-(v@yo)*yo);xo=np.cross(yo,zo);t=np.array([0,.16,.36,.58,.80,1.]);br=np.array([.052,.078,.086,.070,.040,.004]);w=np.linspace(-1.95,1.95,7)
        for r,inn in((1.,0),(.78,1)):
            q=np.stack([a+yo*np.linalg.norm(b-a)*ti*(1 if not inn else .97)+xo*np.sin(w)[:,None]*bi*r-zo*np.cos(w)[:,None]*bi*r*.85+zo*(.05*ti*ti) for ti,bi in zip(t,br)]);nr=np.stack([xo*np.sin(w)[:,None]-zo*np.cos(w)[:,None]]*6)*(-1 if inn else 1);Q=q.reshape(-1,3);cc=farbe(len(Q),.95 if not inn else .42,0,0);cc[:,0]=np.repeat(sm(.55,1.,t),7)*.9;cc[:,1]=.6*inn;fell.add(Q,nr.reshape(-1,3),bild(Q[:,1]-.4,Q[:,2]-.6),gitter(6,7),np.tile(kn(('Ear1.'+('L' if s>0 else 'R'),1)),(len(Q),1)),cc)
    # Augen
    ka=LAGE['kachel'];kach=lambda nr,a,b:np.stack([(nr*128+4+a*120)/1024,(ka[0]+4+b*120)/HB],1);au=L['auge'];haut=Teil('skin_auge');e=0
    for s in(1,-1):q,nq=H.auf(A(au[0]*s,au[1],au[2]));kugel(haut,q-nq*.030,.062,kn(('Head',1)),lambda d:kach(0,(.5+d[:,2]*.42),(.5-d[:,1]*.42)))
    # Hufe sind gemalt. Schopf, Mähne, Schweif
    r=np.random.default_rng(7);mitte=abs(H.V[:,0])<.05;top=lambda q:np.array([H.V[mitte&(abs(H.V[:,2]-k)<.05)][:,1].max() for k in np.atleast_1d(q)]);dach=lambda q:np.array([H.V[(abs(H.V[:,0])<.30)&(abs(H.V[:,2]-k)<.07)][:,1].max() for k in np.atleast_1d(q)]);hv=lambda:(lambda o:V_('haar',o,o+.42))(r.uniform(0,.56))
    def maehne(T,z1,z0,s,lang,m=26,locken=19):
        """Mähne auf der Seite s (1 links, -1 rechts): geschlossenes Blatt mit ungleicher Kante, darüber Strähnen"""
        z=np.linspace(z1,z0,m);yt=top(z);L_=np.array([lang(q) for q in z])*r.uniform(.78,1.08,m);t=np.array([0,.03,.22,.48,.76,1.]);p=np.stack([s*(.02+.30*t[None]**.75)+0*z[:,None],yt[:,None]+.045-L_[:,None]*t[None],z[:,None]-.07*t[None]+.03*np.sin(t[None]*5+z[:,None]*7)],-1);p,nn=H.auf(p,np.tile(A(.03,.035,.035,.034,.03,.012),(m,1)))
        p[:,0]=np.stack([np.full(m,-s*.075),yt-.035,z],1);p[:,1]=np.stack([np.full(m,s*.005),yt+.05,z],1);nn[:,0]=ein(A(-s,.7,0));nn[:,1]=ein(A(s*.15,1,0));v0,v1=V_('haar');tr=np.arange(m)/5.5;tr=abs((tr%2)-1);U=np.stack([L_[:,None]*t[None]*.9+.13*np.arange(m)[:,None]%1,np.repeat((v0+(v1-v0)*tr)[:,None],6,1)],-1);C_=farbe(m*6,1.,1);C_[:,2]=(A(.62,.70,.74,.78,.84,.9)[None]*r.uniform(.88,1.05,m)[:,None]).ravel();T.add(p.reshape(-1,3),nn.reshape(-1,3),U.reshape(-1,2),gitter(m,6),H.gew(p.reshape(-1,3)),C_)
        for i,zq in enumerate(np.linspace(z1-.03,z0+.04,locken)):
            zq+=r.normal()*.02;yq=top(zq)[0];l=lang(zq)*r.uniform(.82,1.18);t=np.linspace(0,1,6);dr=r.normal()*.05-.06;p=np.stack([s*(.015+.34*t**.75),yq+.045-l*t,zq+dr*t+.03*np.sin(t*5+i)],1);p,nn=H.auf(p,.040+.022*np.sin(t*np.pi*.9)+.010*(i%3));p[0]=(s*.01,yq+.058,zq+.02);nn[0]=ein(A(s*.5,1,0));straehne(T,p,nn,A(.14,.19,.20,.17,.11,.02)*r.uniform(.85,1.2),hv(),H.gew(p),np.linspace(.72,1,6)*r.uniform(.80,1.08))
    def schopf(T):
        for i,o in enumerate((-.075,-.03,.02,.06,.0)):t=np.linspace(0,1,5);p=np.stack([o*(1+1.1*t),4.50-.46*t**1.3,2.50+.52*t],1);p,nn=H.auf(p,.03+.02*np.sin(t*3)+.008*i);straehne(T,p,nn,A(.10,.12,.11,.08,.015),hv(),np.tile(kn(('Head',1)),(5,1)),np.linspace(.7,1,5)*r.uniform(.8,1.1))
    TP=A([0,3.04,-1.74],[0,3.13,-1.93],[0,3.03,-2.10],[0,2.70,-2.23],[0,2.2,-2.27],[0,1.6,-2.27],[0,1.0,-2.31],[0,.62,-2.38]);tn=['Back','Tail1','Tail3','Tail4','Tail5','Tail6','Tail7','Tail7']
    def tw(t):k=np.clip(np.asarray(t)*7,0,6.999);i=k.astype(int);f=k-i;M=np.stack([kn((n_,1)) for n_ in tn]);return M[i]*(1-f)[:,None]+M[np.minimum(i+1,7)]*f[:,None]
    def schweif(T,kn_=0):
        m=11;p=kurve(TP,m-1);t=np.linspace(0,1,m);R=np.interp(t,[0,.08,.18,.32,.55,.78,.93,1],[.11,.145,.155,.170,.185,.160,.085,.012]);k=9;w=np.linspace(0,2*np.pi,k+1);d=ein(np.gradient(p,axis=0));bx=A(1,0,0);bz=np.cross(d,bx);wi=1+.16*np.sin(w*4)[None]*sm(0,.4,t)[:,None];wi[:,-1]=wi[:,0];D=bx*np.cos(w)[None,:,None]+bz[:,None]*np.sin(w)[None,:,None];Q=p[:,None]+D*(R[:,None]*wi)[...,None]*A(1.12,1,1);v0,v1=V_('haar')
        U=np.stack([np.repeat(t[:,None]*2.3,k+1,1),np.tile(v0+(v1-v0)*np.linspace(0,1,k+1),(m,1))],-1);C_=farbe(m*(k+1),1.,1);C_[:,2]=np.repeat(np.linspace(.8,.98,m),k+1)*(.86+.14*np.tile(np.sin(w*4)*.5+.5,m));T.add(Q.reshape(-1,3),D.reshape(-1,3),U.reshape(-1,2),gitter(m,k+1),np.repeat(tw(t),k+1,0),C_)
        for i in range(12):
            a=i/12*2*np.pi+r.normal()*.2;e0=r.uniform(.82,1.12);t=np.linspace(.16,1,7);q=np.stack([np.interp(t*min(e0,1),np.linspace(0,1,m),p[:,j]) for j in range(3)],1);q[:,1]-=.18*max(0,e0-1)*8*t**6;Rq=np.interp(t*min(e0,1),np.linspace(0,1,m),R);d=A(np.cos(a)*1.12,0,np.sin(a));q=q+d*(Rq*1.04+.012+.05*t**3)[:,None];straehne(T,q,np.tile(ein(d),(7,1)),A(.07,.11,.14,.15,.13,.09,.012),hv(),tw(t*min(e0,1)),np.linspace(.75,1.02,7)*r.uniform(.78,1.12))
    # ---- Zaumzeug ----
    sp_=lambda q:np.concatenate([q,(A(*q[::-1])*SP)[1 if q[-1][0]==0 else 0:]]) # rechte Hälfte spiegeln
    GEB=A(.150,3.56,3.12);RI=V_('riemen');kopfw=kn(('Head',1))
    def zaum(T,zuegel=1,ende=(.10,3.72,.92)):
        band(T,H,sp_(A(GEB,[.20,3.74,2.95],[.245,3.95,2.72],[.215,4.22,2.50],[.12,4.42,2.38],[0,4.49,2.35])),.052,RI,14,.020);band(T,H,sp_(A([.225,4.20,2.52],[.20,4.30,2.68],[.10,4.40,2.76],[0,4.42,2.78])),.050,RI,8,.022)
        o=A(0,3.74,2.99);R=H.schnitt(o,(0,-.62,.78),lambda q:(q[:,2]>2.5),20);band(T,H,R,.055,RI,16,.020,zu=True);band(T,H,sp_(A([.215,4.16,2.47],[.21,3.95,2.32],[.12,3.72,2.24],[0,3.64,2.24])),.036,RI,8,.022)
        for s in(1,-1):
            q,nq=H.auf(GEB*A(s,1,1),.02);w=np.linspace(0,2*np.pi,9);b1=ein(np.cross(nq,A(0,1,0)));b2=np.cross(nq,b1);rohr(T,q+(np.outer(np.cos(w),b1)+np.outer(np.sin(w),b2))*.062,.013,V_('messing'),kopfw,k=4,deckel=False)
            q2,n2=H.auf(A(.232*s,3.97,2.70),.03);kugel(T,q2,.030,kopfw,lambda d:np.stack([d[:,0]*.02+.3,np.full(len(d),V_('messing')[0]+.004)],1),3,6)
            if zuegel:
                k=A([GEB[0]+.02,GEB[1]-.02,GEB[2]-.05],[.27,3.42,2.62],[.35,3.34,2.05],[.33,3.47,1.45],ende)*A(s,1,1);p=kurve(k,12);a_,n_=H.auf(p);f=((p-a_)*n_).sum(1);p=p+n_*np.maximum(0,.045-f)[:,None];wz=H.gew(p);wz[0]=kopfw;wz[-1]=wz[-2]=kn(('Torso2',.6),('Torso3',.4));band(T,H,p,.040,RI,12,lose=True,gew=wz)
    # ---- Seitentiefe für Tücher ----
    _,D_=male_seite(P,Fo,np.zeros((len(P),1)),(H_FELL,1024),(Z0,Z1),(Y0,Y1));D_=np.maximum(D_,0);tief=lambda y_,z_:nd.map_coordinates(D_,[np.clip((1-(y_-Y0)/(Y1-Y0))*H_FELL-.5,0,H_FELL-1),np.clip((z_-Z0)/(Z1-Z0)*1024-.5,0,1023)],order=1)
    def tuch(T,ob,un,m,n,ab,fal,hoehe,ut,schmal=None,seed=1,bein=None,unten=1.,fest_=0.,ton=1.):
        """Tuch über dem Pferd: ob(f),un(f) = (z,y) der oberen/unteren Kante, f = 0..1 der Länge nach; fällt unter der breitesten Stelle senkrecht. Rückgabe Punktgitter je Seite"""
        G_=[]
        for s in(1,-1):
            f=np.linspace(0,1,m);nf=96;t=np.linspace(0,1,nf)**1.5;zo,yo=ob(f);zu_,yu=un(f);y_=yo[:,None]+(yu-yo)[:,None]*t;z_=zo[:,None]+(zu_-zo)[:,None]*sm(0,.55,t);X=tief(y_,z_);E=np.maximum.accumulate(X,1);E=nd.gaussian_filter(E,(.8,2.5),mode='nearest');schm=1. if schmal is None else schmal(f)[:,None]
            hang=np.clip((E-X)/.16,0,1);hang=np.maximum.accumulate(hang,1);lf=np.linspace(0,1,m)*(abs(zu_[-1]-zu_[0])+.3);fa=fal*hang*(np.sin(lf[:,None]*15+seed+s+.6*np.sin(lf*7)[:,None])*.75+np.sin(lf[:,None]*27+seed*3)*.3+.5);x_=np.maximum(E*schm,np.minimum(X,E))+ab*sm(0,.05,t)+fa;x_[:,0]=0;yy=y_+ab*(1-sm(.0,.35,t));p=np.stack([x_,yy,z_],-1)
            # gleiche Abstände entlang des Stoffs statt gleicher Höhen (sonst schneidet die erste Bahn die Kruppe ab)
            l=np.concatenate([np.zeros((m,1)),np.cumsum(np.linalg.norm(np.diff(p,axis=1),axis=2),1)],1);neu=lambda q:np.stack([np.interp(np.linspace(0,1,n)*l[i,-1],l[i],q[i]) for i in range(m)]);p=np.stack([neu(p[...,0])*s,neu(p[...,1]),neu(p[...,2])],-1);x_,yy,y_,z_,X,hang=neu(x_),neu(yy),neu(y_),neu(z_),neu(X),neu(hang)
            q,nq=H.auf(p.reshape(-1,3));df=((p.reshape(-1,3)-q)*nq).sum(1);p=(p.reshape(-1,3)+nq*np.clip(ab-df,0,.2)[:,None]).reshape(m,n,3);p[:,0,0]=0
            nn=flaeche_normalen(p);nn=nn*np.sign((nn*(p-np.stack([np.zeros_like(x_),yy-1.,z_],-1))).sum(-1,keepdims=True));nn[:,0]=ein(nn[:,0]*A(0,1,1)+A(0,.3,0));l=np.concatenate([np.zeros((m,1)),np.cumsum(np.linalg.norm(np.diff(p,axis=1),axis=2),1)],1);rest=(l[:,-1:]-l)/hoehe;vo,vu=V_('decke');v=vu-(vu-vo)*np.where(rest<unten,rest+(1-unten),np.minimum(rest+(1-unten),.985));uu=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p[:,n//2],axis=0),axis=1))]*ut
            w=H.gew(np.stack([np.sign(s)*np.maximum(X,.02),y_,z_],-1).reshape(-1,3)).reshape(m,n,-1);fest=np.take_along_axis(w,np.clip((hang<.35).sum(1)-1,0,n-1)[:,None,None].repeat(w.shape[2],2),1);a_=sm(.1,.9,hang)[...,None];w=w*(1-a_)+fest*a_
            if fest_:b_=[J.index(q+e) for q in('BackLeg','BackUpperLeg','BackLowerLeg') for e in('.L','.R')];x=w[...,b_].sum(-1)*fest_;w[...,b_]*=1-fest_;w[...,J.index('Back')]+=x*.5;w[...,J.index('Torso')]+=x*.5
            if bein is not None:
                sd='.L' if s>0 else '.R';be=np.stack([kn((bein(q)+sd,1)) for q in z_[:,-1]]);k_=(.55*sm(.35,1.,(yo[:,None]-y_)/(yo-yu).max())*hang)[...,None];w=w*(1-k_)+be[:,None]*k_
            U=np.stack([np.repeat(uu[:,None],n,1),v],-1);C_=farbe(m*n,1.);C_[:,2]=(ton*(.80+.20*np.clip(1+np.cos(lf[:,None]*15+seed+s+.6*np.sin(lf*7)[:,None])*.55*hang*(fal>0),.3,1.2))).ravel()
            T.add(p.reshape(-1,3),nn.reshape(-1,3),U.reshape(-1,2),gitter(m,n),w.reshape(m*n,-1),C_);G_.append((p,nn,w))
        return G_
    def brust(T,G2,yb,hoehe,ut,ab,n=9,m=7):
        """Bruststück zwischen den vorderen Kanten beider Tuchhälften, endet auf Höhe yb (darunter schwingen die Beine frei)"""
        a,b=G2[0][0][-1],G2[1][0][-1];wa,wb=G2[0][2][-1],G2[1][2][-1];k=np.argsort(a[:,1]);y=np.linspace(a[:,1].max()-.02,yb,n);A_=np.stack([np.interp(y,a[k,1],a[k,j]) for j in range(3)],1);B_=A_*SP;vz=np.array([H.V[(abs(H.V[:,0])<.14)&(abs(H.V[:,1]-q)<.10)&(H.V[:,2]<2.45)&(H.V[:,2]>.8)][:,2].max(initial=-9) for q in y]);q=np.linspace(1,-1,m)
        zm=np.maximum(vz+ab,A_[:,2]);zm=nd.gaussian_filter1d(zm,1.,mode='nearest');p=np.stack([A_[:,None,0]*q[None],np.repeat(y[:,None],m,1)-.10*(1-q[None]**2)*sm(.55,1,np.linspace(0,1,n))[:,None],A_[:,2,None]+(zm-A_[:,2])[:,None]*(1-abs(q[None])**2.4)],-1);Q,nq=H.auf(p.reshape(-1,3));df=((p.reshape(-1,3)-Q)*nq).sum(1);p=(p.reshape(-1,3)+nq*np.clip(ab-df,0,.25)[:,None]).reshape(n,m,3);p[:,0],p[:,-1]=A_,B_
        nn=flaeche_normalen(p);nn=nn*np.sign((nn*(p-A(0,2.4,.6))).sum(-1,keepdims=True));l=np.concatenate([np.zeros((1,m)),np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=2),0)]);rest=(l[-1:]-l)/hoehe;vo,vu=V_('decke');v=vu-(vu-vo)*np.minimum(rest,.985);u=np.cumsum(np.r_[0,np.linalg.norm(np.diff(p[n//2],axis=0),axis=1)])*ut;w=H.gew(p.reshape(-1,3)).reshape(n,m,-1);w[:,0]=np.stack([np.interp(y,a[k,1],wa[k,j]) for j in range(wa.shape[1])],1);w[:,-1]=np.stack([np.interp(y,a[k,1],wb[k,j]) for j in range(wb.shape[1])],1)
        C_=farbe(n*m,1.);C_[:,2]=(.80+.16*(1-abs(q[None])**2)*np.ones((n,1))).ravel();T.add(p.reshape(-1,3),nn.reshape(-1,3),np.stack([np.repeat(u[None],n,0),v],-1).reshape(-1,2),gitter(n,m),w.reshape(n*m,-1),C_);return p
    def lage(G_,f,t):
        """Punkt, Normale, Gewicht auf einem Tuchgitter (f,t in 0..1)"""
        p,nn,w=G_;m,n=p.shape[:2];a,b=np.clip(np.asarray(f)*(m-1),0,m-1.001),np.clip(np.asarray(t)*(n-1),0,n-1.001);i,j=a.astype(int),b.astype(int);x_,y_=(a-i)[...,None],(b-j)[...,None];g_=lambda q:(q[i,j]*(1-x_)+q[i+1,j]*x_)*(1-y_)+(q[i,j+1]*(1-x_)+q[i+1,j+1]*x_)*y_;return g_(p),ein(g_(nn)),g_(w)
    def wappen(TT,G2,f0,t0,df,dt,ab=.026,m=9):
        for nr,T in enumerate(TT):
            for s,G_ in zip((1,-1),G2):
                a=np.linspace(0,1,m);f,t=np.meshgrid(f0+(a-.5)*df,t0+(a-.5)*dt,indexing='ij');p,nn,w=lage(G_,f,t);u_=np.repeat(a[:,None],m,1);u_=1-u_ if s*df>0 else u_;T.add((p+nn*ab).reshape(-1,3),nn.reshape(-1,3),kach(1+nr,u_.ravel(),np.tile(a,m)),gitter(m,m),w.reshape(m*m,-1))
    def kante(T,G2,L_,br,n,strip='borte',ab=.022,ut=1.4):
        """Borte entlang einer Linie L_ = [(f,t)…] auf dem Tuch"""
        for G_ in G2:q=np.asarray(L_,float);q=kurve(np.c_[q,np.zeros(len(q))],n);p,nn,w=lage(G_,q[:,0],q[:,1]);p=p+nn*ab;t=ein(np.gradient(p,axis=0));b=ein(np.cross(t,nn))*br/2;l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]*ut;a,b_=V_(strip);T.add(np.stack([p-b,p+b],1).reshape(-1,3),np.repeat(nn,2,0),np.stack([np.stack([l,np.full(n+1,a)],1),np.stack([l,np.full(n+1,b_)],1)],1).reshape(-1,2),gitter(n+1,2),np.repeat(w,2,0))
    # ---- Sattel ----
    LE=V_('leder');rueck=kn(('Torso',.25),('Torso2',.75))
    def sattel(T,vorn_,hint,z1=.68,z0=-.42,blatt=1,besatz='messing'):
        m,n=10,9;u_=np.linspace(0,1,m);q=np.linspace(-1,1,n);zz=z1+(z0-z1)*u_;yt=top(zz);pr=np.interp(u_,[0,.12,.36,.62,.86,1],[vorn_,vorn_*.72,.075,.085,hint*.62,hint]);br=np.interp(u_,[0,.15,.4,.75,1],[.13,.17,.21,.29,.27]);X_=q[None]*br[:,None];ys=np.stack([H.auf(np.stack([X_[i],np.full(n,yt[i]),np.full(n,zz[i])],1),.05)[0][:,1] for i in range(m)]);Yq=np.maximum(ys,yt[:,None]-.35)+(pr[:,None]*(1-abs(q)[None]**2.6));ZZ=np.repeat(zz[:,None],n,1)+.05*np.array([1]+[0]*(m-2)+[-1])[:,None]*(1-abs(q)[None]);p=np.stack([X_,Yq,ZZ],-1);nn=flaeche_normalen(p);nn*=np.sign(nn[...,1:2]+1e-6)
        U=np.stack([ZZ*.55+.2,LE[0]+(LE[1]-LE[0])*(q[None]*.46+.5)+0*ZZ],-1);C_=farbe(m*n,1.);C_[:,2]=(.80+.2*(1-abs(q)[None]**3)*np.ones((m,1))).ravel();T.add(p.reshape(-1,3),nn.reshape(-1,3),U.reshape(-1,2),gitter(m,n),np.tile(rueck,(m*n,1)),C_)
        for e,s in((0,1),(-1,-1)): # Vorder- und Hinterzwiesel geschlossen
            o=p[e];un=np.stack([o[:,0]*1.05,ys[e]-.03,o[:,2]+s*.02],1);T.add(np.concatenate([o,un]),np.tile(A(0,.15,s),(2*n,1)),np.concatenate([np.stack([o[:,0]*.5+.5,np.full(n,LE[0]+.01)],1),np.stack([o[:,0]*.5+.5,np.full(n,LE[1]-.006)],1)]),gitter(2,n),np.tile(rueck,(2*n,1)),farbe(2*n,.72));band(T,H,o+A(0,.012,s*.012),.05,V_(besatz),n-1,lose=True,gew=np.tile(rueck,(n,1)))
        if blatt:
            for s in(1,-1):
                a,b=6,5;f=np.linspace(0,1,a);t=np.linspace(0,1,b);y0=3.12-.80*t[None]+0*f[:,None];zf=.56-.68*f[:,None]*(1-.10*t[None])-.03*t[None]-.04;y0=y0+.14*(abs(f[:,None]-.5)*2)**3*(t[None]**2);p=np.stack([np.full((a,b),.6*s),y0,zf],-1).reshape(-1,3);p[:,0]=(tief(p[:,1],p[:,2])+.05)*s;p,nn=H.auf(p,.062);T.add(p,nn,np.stack([zf.ravel()*.55+.4,LE[0]+(LE[1]-LE[0])*np.tile(t*.9+.05,a)],1),gitter(a,b),H.gew(p),farbe(a*b,.9));R=np.concatenate([p.reshape(a,b,3)[0],p.reshape(a,b,3)[1:,-1],p.reshape(a,b,3)[-1,::-1][1:]]);band(T,H,R,.03,RI,14,lose=True,gew=H.gew(kurve(R,14)))
    def buegel(T,p0,p1):
        for s in(1,-1):
            a,b=A(*p0)*A(s,1,1),A(*p1)*A(s,1,1);wb=np.linspace(0,1,5)[:,None];W_=H.gew(a[None])*(1-wb*0);band(T,H,A(a,(a+b)/2+A(.02*s,0,0),b),.05,RI,4,lose=True,gew=np.tile(rueck,(5,1)));w=np.linspace(0,2*np.pi,10);rohr(T,b+np.stack([np.cos(w)*0,-.075+np.cos(w)*.085-.02*(np.cos(w)<-.5),np.sin(w)*.075],1),.014,V_('eisen'),rueck,k=4,deckel=False);rohr(T,A(b+A(0,-.165,-.07),b+A(0,-.165,.07)),.022,V_('eisen'),rueck,k=4)
    def gurt(T,zg=.40):
        R=H.schnitt(A(0,2.5,zg),(0,0,1),lambda q:(q[:,1]>1.6),40);R=R[R[:,1]<2.62];R=R[np.argsort(np.arctan2(R[:,0],-(R[:,1]-2.6)))];band(T,H,R,.10,V_('leder',.1,.6),12,.03)
    def vorderzeug(T,mitte=1):
        band(T,H,sp_(A([.40,3.05,.60],[.50,2.78,1.02],[.42,2.62,1.46],[.20,2.56,1.68],[0,2.55,1.74])),.075,RI,16,.028)
        if mitte:q,nq=H.auf(A(0,2.55,1.8),.045);kugel(T,q,A(.075,.075,.03),kn(('Torso3',1)),lambda d:np.stack([d[:,0]*.03+.6,V_('messing')[0]+(d[:,1]*.4+.5)*(V_('messing')[1]-V_('messing')[0])],1),4,8)
    def schweifriemen(T):
        zz=np.linspace(-.46,-1.72,6);band(T,H,np.stack([0*zz,top(zz),zz],1),.055,RI,8,.025)
    def verdeckt(tuecher,brust_=None,rand=.17):
        """Fell unter dem Tuch weglassen (bis auf einen Rand): spart Dreiecke und nichts sticht durch, wenn die Beine schwingen"""
        S=100;W_,Hh=int((Z1-Z0)*S),int((Y1-Y0)*S);weg=np.zeros(len(V),bool)
        def maske(netze,k,hoch):
            im=Image.new('L',(W_,Hh));d=ImageDraw.Draw(im)
            for g_ in netze:
                q=np.stack([(g_[...,k]-Z0)*S,(Y1-g_[...,1])*S],-1)
                if hoch:q=np.concatenate([q[:,:1]*A(1,0),q],1)
                for i in range(q.shape[0]-1):
                    for j in range(q.shape[1]-1):d.polygon([tuple(q[a]) for a in((i,j),(i+1,j),(i+1,j+1),(i,j+1))],fill=255)
            return nd.distance_transform_edt(np.pad(np.asarray(im)>0,((60,0),(0,0)),mode='edge'))[60:]>rand*S
        py=((Y1-V[:,1])*S).astype(int).clip(0,Hh-1);pz=((V[:,2]-Z0)*S).astype(int).clip(0,W_-1);px=((V[:,0]-Z0)*S).astype(int).clip(0,W_-1)
        for i,sd in enumerate((1,-1)):weg|=(V[:,0]*sd>-.02)&maske([G_[i][0] for G_ in tuecher],2,True)[py,pz]&((n[:,0]*sd>.02)|((abs(V[:,0])<.22)&(n[:,1]>.2)))
        if brust_ is not None:weg|=(V[:,2]>1.1)&(V[:,2]<2.5)&(n[:,2]>.25)&maske([brust_],0,False)[py,px]
        o=Teil('skin_fell');o.L=[(*fell.L[0][:3],fell.L[0][3][~weg[fell.L[0][3]].all(1)],*fell.L[0][4:])]+fell.L[1:];a=o.L[0];ben=np.unique(a[3]);nr=np.full(len(a[0]),-1);nr[ben]=np.arange(len(ben));o.L[0]=(a[0][ben],a[1][ben],a[2][ben],nr[a[3]],a[4][ben],a[5][ben]);print('Fell unter dem Tuch weg:',len(fell.L[0][3])-len(a[3]),'Dreiecke');return o
    haare=lambda:Teil('skin_haar');zeug=lambda:Teil('waffe');stoff=lambda:Teil('waffe_team')
    werk=dict(J=J,H=H,kn=kn,top=top,dach=dach,tief=tief,fell=fell,auge=haut,maehne=maehne,schopf=schopf,schweif=schweif,zaum=zaum,tuch=tuch,brust=brust,verdeckt=verdeckt,lage=lage,wappen=wappen,kante=kante,sattel=sattel,buegel=buegel,gurt=gurt,vorderzeug=vorderzeug,schweifriemen=schweifriemen,haare=haare,zeug=zeug,stoff=stoff,rueck=rueck,g=g,RI=RI,LE=LE,r=r);return werk
def kopfpanzer(w,T):
    """Rossstirn: Stahlplatte über Stirn und Nase, Messingrand, Rosette"""
    H=w['H'];m,n=9,7;t=np.linspace(0,1,m);q=np.linspace(-1,1,n);a,b=A(0,4.44,2.66),A(0,3.80,3.36);br=np.interp(t,[0,.12,.35,.6,.85,1],[.10,.17,.185,.13,.115,.07]);c=a+(b-a)*t[:,None]+np.outer(np.sin(t*np.pi)*.06,A(0,.75,.66));p=c[:,None]+A(1,0,0)*(q[None]*br[:,None])[...,None]-A(0,.62,.60)*((q[None]**2)*.11)[...,None];P_,N_=H.auf(p.reshape(-1,3),.032);k=w['kn'](('Head',1));a_,b_=V_('eisen');T.add(P_,N_,np.stack([np.repeat(t,n)*.5,a_+(b_-a_)*np.tile(q*.45+.5,m)],1),gitter(m,n),np.tile(k,(m*n,1)),farbe(m*n,1.));G=P_.reshape(m,n,3);R=np.concatenate([G[:,0],G[-1,1:],G[::-1,-1][1:],G[0,::-1][1:]]);band(T,H,R,.030,V_('messing'),26,lose=True,gew=np.tile(k,(27,1)))
    q_,n_=H.auf(A(0,4.24,2.94),.05);kugel(T,q_,A(.055,.055,.03),k,lambda d:np.stack([d[:,0]*.03+.6,V_('messing')[0]+(d[:,1]*.4+.5)*(V_('messing')[1]-V_('messing')[0])],1),4,8)
def fertig():
    w=bau();H,kn,top,dach,V=w['H'],w['kn'],w['top'],w['dach'],V_;g=w['g']
    # --- gesattelt: Schabracke in Teamfarbe mit Borte und Wappen, Vorderzeug, Mantelsack ---
    h,z,t=w['haare'](),w['zeug'](),w['stoff']();wa=[w['stoff'](),w['stoff']()];w['schopf'](h);w['maehne'](h,2.42,.84,-1,lambda q:np.interp(q,[.8,1.2,2.,2.4],[.40,.66,.68,.46]));w['schweif'](h)
    ob=lambda f:(.76-1.92*f,dach(.76-1.92*f));un=lambda f:(.80-2.02*f+.0*f,2.40-.42*sm(.52,.93,f)+.10*(1-sm(0,.10,f))+.16*sm(.95,1,f));G=w['tuch'](t,ob,un,15,8,.046,0.,1.9,.62,unten=.80,fest_=.25)
    w['kante'](z,G,[(.012,.05),(.012,.5),(.012,.93),(.05,.975),(.3,.975),(.6,.975),(.9,.975),(.985,.93),(.988,.5),(.988,.05)],.085,30);w['wappen'](wa,G,.80,.66,.17,.36)
    w['sattel'](z,.17,.17);w['gurt'](z);w['vorderzeug'](z);w['schweifriemen'](z);w['zaum'](z);w['buegel'](z,(.53,2.95,.32),(.78,1.995,.45))
    # Mantelsack hinter dem Sattel
    zm=-.60;x_=np.linspace(-1,1,9);bo=np.stack([x_*.52,top(zm)[0]+.17-.30*abs(x_)**2.2,np.full(9,zm)],1);rohr(z,bo,np.interp(abs(x_),[0,.8,1],[.115,.115,.09]),V('wolle'),kn(('Torso',.8),('Back',.2)),k=8,ut=1.)
    for x0 in(-.30,.30):c=A(x0,np.interp(x0,bo[:,0],bo[:,1]),zm);q=np.linspace(0,2*np.pi,9);band(z,H,c+np.stack([0*q,np.cos(q)*.125,np.sin(q)*.125],1),.04,V('riemen'),8,lose=True,gew=np.tile(kn(('Torso',1)),(9,1)))
    alle=[w['verdeckt']([G],rand=.13),w['auge'],h,z,t];schreibe(AR+'/pferd_sattel.glb',g,[('pferd',alle),('wappen_0',[wa[0]]),('wappen_1',[wa[1]])],CLIPS,'tex/pferd')
    # --- Ritterpferd: lange Rossdecke, Rossstirn, Hochsattel ---
    h,z,t=w['haare'](),w['zeug'](),w['stoff']();wa=[w['stoff'](),w['stoff']()];w['schopf'](h);w['schweif'](h)
    kz=lambda f:.60+1.66*f;vo=lambda f:(kz(f),dach(np.minimum(kz(f),2.36)));vu=lambda f:(.60+1.20*f,.98+.06*np.sin(f*9));Gv=w['tuch'](t,vo,vu,15,11,.045,.055,2.5,.42,schmal=lambda f:1-.62*sm(.72,1,f),seed=2,bein=lambda q:'FrontUpperLeg')
    ho=lambda f:(-.34-1.74*f,dach(np.maximum(-.34-1.74*f,-1.93))-.14*sm(.90,1,f));hu=lambda f:(-.34-1.94*f,.98+.06*np.sin(f*8+1));Gh=w['tuch'](t,ho,hu,15,11,.050,.055,2.5,.42,schmal=lambda f:1-.86*sm(.72,1,f),seed=5,bein=lambda q:'BackUpperLeg',fest_=.25)
    bs=w['brust'](t,Gv,1.62,2.5,.42,.05);w['wappen'](wa,Gh,.42,.56,.40,.30);w['wappen'](wa,Gv,.36,.62,.38,.26)
    w['sattel'](z,.34,.42,besatz='messing');w['gurt'](z);w['zaum'](z,1,(.10,3.80,.90));w['buegel'](z,(.53,2.95,.32),(.78,1.995,.45));kopfpanzer(w,z)
    schreibe(AR+'/pferd_ritter.glb',g,[('pferd',[w['verdeckt']([Gv,Gh],bs),w['auge'],h,z,t]),('wappen_0',[wa[0]]),('wappen_1',[wa[1]])],CLIPS,'tex/pferd')
if 'bau' in WAS:fertig()
