"""Stoff- und Gesichter-Bogen der Figuren: python3 kleider_atlas.py MAKEHUMAN TEXTUREN ARBEIT ZIEL
Hängt unter die Waffen-Streifen (ARBEIT/roh.npz aus waffen_atlas.py) Kacheln: Wolle, Köper, Leinen, Damast, Leder, Fell, Haar, Kettenhemd, Schuppen, Blech, Steppstoff, Schlitze, Knopfleiste, Borten,
Tasche, Löffel, Gabel, Haut, Rumpf, Hand, Auge und acht Gesichter. Kacheln wiederholen sich in beide Richtungen; der Shader (surface3d.js) rechnet sie aus: uv.y = 2 + Nummer·64 + Wiederholung.
Deckkraft wie bei den Waffen: 1 − .6 × Metall, bei Masken (Name in MASKE) 1 − .6 × Färbung. Ergebnis: ZIEL/waffen.webp, waffen_n.webp, ARBEIT/streifen.json, ARBEIT/kacheln.json"""
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
TX,AR,ZI=[os.path.abspath(q) for q in sys.argv[2:5]]
from mensch import *
from tier import *
from PIL import Image,ImageDraw
N=240;PAD=8;KA={};MASKE=('schlitz','karo','streif','knopf','borte','welle','maeander','zacken','tasche','loeffel','gabel')
GLANZ=dict(wolle=.95,koeper=.9,leinen=.92,damast=.62,leder=.6,fell=.95,haar=.62,kette=.5,schuppe=.45,blech=.35,stepp=.9,schlitz=.6,karo=.95,streif=.9,stroh=.85,rumpf=.58,haut=.58,hand=.56,auge=.1,knopf=.85,tasche=.88,loeffel=.85,gabel=.85,borte=.7,welle=.75,maeander=.75,zacken=.8)
def rz(w,h,f,seed,fy=None):
    """Rauschen, in beide Richtungen nahtlos; f/fy = feinste Wellen je Kachel"""
    F=np.fft.fft2(np.random.default_rng(seed).normal(size=(h,w)));k=np.exp(-(np.abs(np.fft.fftfreq(w)*w)[None]/f)**2-(np.abs(np.fft.fftfreq(h)*h)[:,None]/(fy or f))**2);k[0,0]=0;o=np.real(np.fft.ifft2(F*k));return o/(o.std()+1e-9)
def fz(w,h,f,seed,n=4):return sum(rz(w,h,f*2**i,seed+i)/1.8**i for i in range(n))/1.6
def foto(n,x,y,m=1.,g=N,ganz=False):
    """Ausschnitt als nahtlose Kachel: Helligkeit (Mittel 1) und Höhe (Streuung 1)"""
    a=Image.open(f'{TX}/{n}.jpg').convert('L');b=Image.open(f'{TX}/{n}_h.jpg').convert('L');o=[]
    for i in(a,b):
        if ganz:o.append(np.asarray(i.resize((g,g),Image.LANCZOS),float));continue
        r=48;q=np.asarray(i.resize((int(i.width*m),int(i.height*m)),Image.LANCZOS),float)[y:y+g+r,x:x+g+r];t=sm(0,1,(np.arange(r)+.5)/r);q=q.copy();q[:,:r]=q[:,:r]*t+q[:,g:g+r]*(1-t);q[:r]=q[:r]*t[:,None]+q[g:g+r]*(1-t[:,None]);o.append(q[:g,:g])
    l=o[0]/o[0].mean();l=l/np.maximum(nd.gaussian_filter(l,40,mode='wrap'),.2);h=o[1]-nd.gaussian_filter(o[1],30,mode='wrap');return l,h/(h.std()+1e-6)
def rein(name,rgb,h,al=1.,d=1400,st=1.):
    rgb=np.clip(np.asarray(rgb,float),0,1);rgb=np.repeat(rgb[...,None],3,2) if rgb.ndim==2 else rgb;KA[name]=dict(rgb=rgb,h=h,al=np.broadcast_to(np.asarray(al,float),rgb.shape[:2]).copy(),d=d,st=st)
g3=lambda c,H=N,W=N:np.ones((H,W,3))*(hexf(c) if isinstance(c,str) else A(*c))
yy,xx=np.mgrid[0:N,0:N]+.5
# ---- Stoffe (neutral hell, Farbe kommt aus den Eckpunkten) ----
l,h=foto('caban',100,120);fl=rz(N,N,70,1);rein('wolle',.76*l**1.5*(1+.035*fl),h*.55+fl*.35,1,1500,.9)
l,h=foto('denim_fabric_03',300,260);rein('koeper',.76*(1+(l-1)*.55),h*.5,1,1700,.8)
l,h=foto('rough_linen',60,80);rein('leinen',.80*(1+(l-1)*.9)*(1+.03*fz(N,N,4,5)),h*.7,1,1500,1.)
l,h=foto('floral_jacquard',0,0,ganz=True);rein('damast',.66*l**1.25,h*.8+(l-1)*2.5,1,760,.9)
l,h=foto('fabric_leather_01',330,420,.8);kn=np.clip(np.abs(rz(N,N,16,9))-.04,0,.4);fa=1-sm(0,.07,kn);rein('leder',.68*l**1.25*(1-.22*fa)*(1+.06*fz(N,N,3,10)),h*.6-fa*1.5,1,1100,1.)
# Fell und Haar: Strähnen nach unten, in Büscheln
D=np.stack([.35*rz(N,N,5,21)+.10*rz(N,N,16,22),np.ones((N,N))*1.],-1);b=np.random.default_rng(23);P=np.stack([(np.arange(-1,11)[:,None]*24+(np.arange(-1,9)[None]%2)*12+b.normal(size=(12,10))*4).ravel(),(np.arange(-1,9)[None]*30+np.zeros((12,1))+b.normal(size=(12,10))*5).ravel()],1)
bu=np.full((N,N),-1.)
for px,py in P:
    dx=(xx-px+N/2)%N-N/2;dy=(yy-py+N/2)%N-N/2;t=(dy+20)/52;m=(abs(dx+3*np.sin(t*5+px))<14.5*(1-np.clip(t,0,1)**2.4))*(t>0)*(t<1);bu=np.where(m&(t>bu),t,bu)
bu=np.clip(bu,0,1);s1,s2=lic(D,24,16,1.),lic(D,25,26,1.6);bu=nd.gaussian_filter(bu,.7,mode='wrap');l=.34+.40*sm(0,.75,bu)-.10*sm(.75,1,bu)+.11*s1+.08*s2;rein('fell',np.clip(l,.12,1),s1*1.6+s2*1.+bu*3.,1,560,1.)
D2=np.stack([.16*rz(N,N,4,31),np.ones((N,N))],-1);s1,s2,s3=lic(D2,32,26,.8),lic(D2,33,30,1.8),lic(D2,34,30,3.5);l=.60*(1+.17*s1+.17*s2+.13*s3);rein('haar',np.clip(l,.12,1),s1*1.4+s2*2.+s3*1.5,1,900,1.)
# ---- Kettenhemd: versetzte Ringe, jede zweite Reihe kippt andersherum ----
S=4;W=N*S;y2,x2=(np.mgrid[0:W,0:W]+.5)/S;p,q,Rr,Rw=16.,8.,7.2,1.7;best=np.full((W,W),-9.);bn=np.zeros((W,W,2));klein=lambda a:np.asarray(Image.fromarray(a.astype(np.float32)).resize((N,N),Image.BOX)).astype(float)
for dj in range(-2,4):
    J=np.floor(y2/q)+dj;rj=J%2
    for di in(-.5,.5):
        dx,dy=x2-((np.floor((x2-rj*p/2)/p)+di+.5)*p+rj*p/2),y2-J*q;r=np.hypot(dx,dy*1.08);n=(r-Rr)/Rw;z=np.sqrt(np.clip(1-n*n,0,1))*Rw*.9+dy*.2*np.where(rj>0,1,-1)+dx*.1;m=(abs(n)<1)&(z>best);best=np.where(m,z,best);bn[m]=np.stack([dx/np.maximum(r,1e-3)*n,dy/np.maximum(r,1e-3)*n],-1)[m]
k=best>-8;l=.36+.40*np.clip(-bn[...,0]*.45-bn[...,1]*.75+.25,-.5,1)+.10*np.clip(best,-2,2);l*=np.clip(1+(best-nd.maximum_filter(best,size=int(1.6*S)))*.10,.35,1);l,z,k=klein(np.where(k,l,.06)),klein(np.where(k,best,-1.5)),klein(k);rein('kette',np.clip(l*1.12,0,1)*(1+.06*fz(N,N,6,41)),z*2.2,1-.6*.92*k,1750,1.)
# ---- Schuppen ----
p,q=30.,24.;best=np.full((W,W),-9.);ra=np.zeros((W,W));ni=np.zeros((W,W));tn=np.zeros((W,W));rg=np.random.default_rng(43).uniform(.82,1.12,(16,16))
for dj in range(-1,2):
    J=np.floor(y2/q)+dj;yc=J*q;rj=J%2;I=np.round((x2-rj*p/2)/p);xc=I*p+rj*p/2;dx,dy=(x2-xc)/(p*.53),(y2-yc)/(q*1.55);u=np.where(dy>.45,np.hypot(dx,(dy-.45)/.55),abs(dx));m=(u<1)&(dy>0)&(dy<1);z=-dj*3.+dy*3.2-u**4*1.2;b_=m&(z>best);best=np.where(b_,z,best);ra=np.where(b_,u,ra);ni=np.where(b_,np.hypot(x2-xc,y2-yc-6),ni);tn=np.where(b_,rg[(I%8).astype(int),(J%10).astype(int)],tn)
z,ra,ni,tn=[np.asarray(Image.fromarray(q_.astype(np.float32)).resize((N,N),Image.BOX)) for q_ in(best,ra,ni,tn)];l=.62*tn*(1-.55*sm(.86,1.,ra))*(1+.22*np.exp(-((ra-.8)/.07)**2))*(1+.07*fz(N,N,9,44));l=l*(1-.5*np.exp(-((ni-2.6)/.8)**2));rein('schuppe',l,np.minimum(z,3)*1.5,1-.6*.88,900,1.)
# ---- Blech: gehämmert, poliert, feine Kratzer ----
def kratz(n,l,seed,w=2.2):
    b=np.random.default_rng(seed);im=Image.new('L',(N*2,N*2));d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=b.uniform(0,N,2);a=b.uniform(0,np.pi);L=l*b.uniform(.3,1.4);c=int(b.uniform(50,255))
        for ox in(-N,0,N):
            for oy in(-N,0,N):d.line([(2*(x+ox),2*(y+oy)),(2*(x+ox+np.cos(a)*L),2*(y+oy+np.sin(a)*L))],fill=c,width=1)
    return np.asarray(im.resize((N,N),Image.BOX),float)/255
hm=rz(N,N,11,51);fk=sm(.2,1.6,fz(N,N,11,52));k1,k2=kratz(120,17,53),kratz(14,30,54);l=.80*(1+.035*hm)*(1-.10*fk)*(1+.18*k1)*(1-.20*k2);rein('blech',l,hm*.75-k2*1.2-fk*.8,1-.6*(.96-.22*fk),760,.8)
# ---- Steppstoff: senkrechte Wulste mit Nähten ----
u=(xx/40.)%1;w=np.sqrt(np.clip(1-((u-.5)/.5)**2,0,1));qu=rz(N,N,16,61,34);l0,h0=foto('rough_linen',300,300);st=(np.minimum(u,1-u)*40<1.1)*((yy%10)<6);l=.78*(.46+.60*w**.8)*(1+.055*qu*w)*(1+(l0-1)*.6);l=np.where(st>0,.88,l);rein('stepp',l,w*13+qu*1.7*w+h0*.35+st*2.,1,1000,.8)
# ---- Schlitze (Landsknecht): Bahnen in Farbe, dazwischen quillt helles Futter ----
u=(xx/60.)%1;ba=abs(u-.5)*2;wl=rz(N,N,9,71,16);o=sm(.50,.56,ba+.035*np.sin(yy*2*np.pi/80)+.02*wl);pu=np.sqrt(np.clip(1-(ba/.55)**2,0,1));fu=g3('#efe2bf')*(.42+.60*pu*(1+.16*wl))[...,None];l0,h0=foto('caban',300,300);tu=g3((.80,)*3)*(l0*(1-.55*np.exp(-((ba-.56)/.05)**2))*(.86+.16*np.sqrt(np.clip(1-((1-ba)/.5)**2,0,1))))[...,None];naht=np.exp(-((ba-.70)/.02)**2)*((yy%8)<5);tu=misch(tu,g3('#d9b25a'),naht*.9);rein('schlitz',misch(fu,tu,o),(pu*7+wl*2*pu)*(1-o)+o*(6+h0*.5),1-.6*o*(1-naht*.9),800,.9)
# ---- Karo (Wollplaid), Streifen, Strohgeflecht ----
l0,h0=foto('caban',620,40);kx,ky=xx%80,yy%80;tw=((xx+yy)%4<2)*1.;st=lambda q,a,b:((q>=a)&(q<b))*1.
wx=st(kx,8,26);wy=st(ky,8,26);dx_,dy_=st(kx,44,50)+st(kx,56,62),st(ky,44,50)+st(ky,56,62);d_=np.clip(dx_*tw+dy_*(1-tw),0,1);o_=np.clip(wx*tw+wy*(1-tw),0,1);c=g3((.76,)*3)*l0[...,None];c=misch(c,g3('#2a2118')*l0[...,None],d_*.85);c=misch(c,g3('#cfae72')*l0[...,None],o_*.8);rein('karo',c,h0*.55+tw*.6,1-.6*(1-np.clip(d_*.85+o_*.8,0,1)),900,.9)
l0,h0=foto('denim_fabric_03',80,420);kx=xx%40;s_=st(kx,4,12);q_=st(kx,24,26);c=misch(g3((.76,)*3)*l0[...,None],g3('#e6d9bb')*l0[...,None],s_*.9);c=misch(c,g3('#3a2c1e')*l0[...,None],q_*.8);rein('streif',c,h0*.5,1-.6*(1-np.clip(s_*.9+q_*.8,0,1)),900,.8)
u=(yy/20)%1;zw=(np.floor(yy/20)%2)*2-1;ph=((xx+zw*(u-.5)*13)/10.)%1;w=np.sqrt(np.clip(1-((u-.5)/.5)**2,0,1));z=np.sqrt(np.clip(1-((ph-.5)/.5)**2,0,1));fa=rz(N,N,60,101,9);l=.72*(.38+.66*w*(.35+.65*z))*(1+.07*fa)*(1+.05*fz(N,N,4,102));rein('stroh',l,w*5+z*w*5+fa*.4,1,1100,1.)
# ---- Knopfleiste, Tasche ----
def knopf(X,Y,r=9.5,ton='#c89b4a'):
    d=np.hypot(X,Y)/r;m=1-sm(.93,1.05,d);z=np.sqrt(np.clip(1-(d*.96)**2,0,1));li=np.clip(.42+.65*z*.5+.5*(-X*.5-Y*.8)/r*.6,0,1.3)+.7*np.exp(-(((X+r*.32)**2+(Y+r*.38)**2)/(r*.22)**2));return m,g3(ton,*X.shape)*li[...,None]*(1-.35*np.exp(-((d-.80)/.06)**2))[...,None],z*7,np.exp(-((np.hypot(X-1.5,Y-3)/r-.9)/.35)**2)*(d>.95)
l0,h0=foto('denim_fabric_03',500,100);W1=48;X,Y=np.mgrid[0:N,0:W1][::-1]+.5;c=g3((.76,)*3,N,W1)*(l0[:,:W1]*(1-.55*np.exp(-((X-5)/1.3)**2)))[...,None];c=c*(1+.12*np.exp(-((X-8)/1.4)**2))[...,None];nah=np.exp(-((X-11)/.7)**2)*((Y%7)<4.5);c=c*(1-.25*nah)[...,None];m,kc,kz,ks=knopf(X-27,(Y%60)-30);c=c*(1-.5*ks)[...,None];rein('knopf',misch(c,kc,m),h0[:,:W1]*.5+(X>5)*2.5+kz*m-nah,1-.6*(1-m),1300,1.)
G=112;XG,YG=np.mgrid[0:G,0:G][::-1]+.5;X,Y=XG*120/G,YG*120/G;l0=l0[:G,:G];kl=52+8*(1-abs(X-60)/60);r1=np.minimum(np.minimum(X-6,114-X),np.minimum(Y-6,114-Y));kante=np.exp(-(r1/1.4)**2)+np.exp(-((Y-kl)/1.4)**2)*(r1>0);na=np.exp(-((r1-5)/.7)**2)+np.exp(-((Y-kl+5)/.7)**2)*(r1>5);c=g3((.76,)*3,G,G)*(l0*(1-.5*np.clip(kante,0,1))*(1-.35*np.exp(-np.clip(Y-kl,0,99)/4)*(Y>kl)*(r1>0))*(1-.16*np.clip(na,0,1)))[...,None];m,kc,kz,ks=knopf(X-60,Y-49,7.5);c=c*(1-.5*ks)[...,None];rein('tasche',misch(c,kc,m),h0[:G,:G]*.4+sm(-1,2,r1)*4+(r1>0)*(Y<kl)*3+kz*m,1-.6*(1-m),950,1.)
# ---- Borten ----
H=48;X,Y=np.mgrid[0:H,0:N][::-1]+.5;v=Y/H*2-1;f=np.sin((X+Y)*2*np.pi/3)*.5+.5;gd=lambda ton,m:g3(ton,H,N)*(.80+.26*f)[...,None]
def borte(name,zier,ton='#efe6d2',ton2=None,zier2=None):
    """gewebtes Band: Grund wird gefärbt, Zier behält ihre Farbe"""
    c=misch(g3((.72,)*3,H,N)*(.86+.14*f)[...,None],gd(ton,0),zier);w_=zier
    if zier2 is not None:c=misch(c,gd(ton2,0),zier2);w_=np.clip(zier+zier2,0,1)
    rein(name,c,w_*2.4+f*.8,1-.6*(1-w_),1300,1.)
rand=lambda a,b:np.clip(np.exp(-((abs(v)-a)/.07)**2)+(np.exp(-((abs(v)-b)/.05)**2) if b else 0),0,1)
ra=((X/20.)%1-.5)*2;ro=1-sm(.52,.62,abs(ra)+abs(v)*1.15);pu=1-sm(.18,.28,np.hypot(ra,v*1.1));borte('borte',np.clip(ro-pu+rand(.80,0),0,1),'#d8a848','#efe6d2',pu)
t=(X/40.)%1;tu=lambda x0,y0:np.exp(-(np.hypot((t-x0)*1.7,v-y0)/.10)**2);borte('welle',np.clip(np.exp(-(abs(v-.42*np.sin(t*2*np.pi))/.13)**2)+tu(.25,-.05)+tu(.75,.05)+rand(.78,.95),0,1),'#ece0c4')
def zeichne(P,b=3.2,per=40,S_=4,gefuellt=False):
    im=Image.new('L',(N*S_,H*S_));d=ImageDraw.Draw(im)
    for k in range(-1,N//per+1):
        q=[((x+k*per)*S_,y*S_) for x,y in P]
        if gefuellt:d.polygon(q,fill=255)
        else:
            d.line(q,fill=255,width=int(b*S_),joint='curve')
            for x,y in q:d.rectangle([x-b*S_/2,y-b*S_/2,x+b*S_/2-1,y+b*S_/2-1],fill=255)
    return np.asarray(im.resize((N,H),Image.BOX),float)/255
borte('maeander',np.clip(zeichne([(0,36),(0,12),(29,12),(29,29),(11,29),(11,20.5),(20,20.5)])+zeichne([(0,36),(40,36)])+rand(.84,0),0,1),'#f0e4c0')
borte('zacken',np.clip(zeichne([(0,38),(20,38),(10,12)],per=20,gefuellt=True)+rand(.84,0),0,1),'#ecd9ae','#a8442a',np.clip(zeichne([(5,36),(15,36),(10,24)],per=20,gefuellt=True)*1.,0,1))
# ---- Wappen: Löffel und Gabel im Ring ----
S=6;l0,h0=foto('caban',420,60);l0,h0=l0[:G,:G],h0[:G,:G]
for art in('loeffel','gabel'):
    im=Image.new('L',(G*S,G*S),0);d=ImageDraw.Draw(im);R=lambda *a:[int(k*S*G/128) for k in a];d.ellipse(R(5,5,123,123),outline=255,width=5*S);d.ellipse(R(14,14,114,114),outline=255,width=int(1.6*S))
    if art=='loeffel':d.ellipse(R(45,20,83,70),fill=255);d.polygon(R(61,64,67,64,69,98,73,108,55,108,59,98),fill=255);d.ellipse(R(51,27,77,62),fill=205)
    else:
        for x0 in(44,58.2,72.5):d.rounded_rectangle(R(x0,20,x0+7,56),3*S,fill=255)
        d.rounded_rectangle(R(44,49,79.5,65),6*S,fill=255);d.polygon(R(59,62,65,62,67,98,71,108,53,108,57,98),fill=255)
    q=np.asarray(im.resize((G,G),Image.LANCZOS),float)/255;kn=nd.gaussian_filter(q,1.)-nd.gaussian_filter(np.roll(q,(2,1),(0,1)),1.5);f=np.sin((XG+YG)*2*np.pi/3.2)*.5+.5;c=misch(g3((.76,)*3,G,G)*l0[...,None],g3('#f1e7cb',G,G)*(.84+.14*f+.5*kn)[...,None],sm(.2,.7,q));rein(art,c,h0*.4+q*3+f*q,1-.6*(1-sm(.2,.7,q)),500,1.)
# ================= Haut: Gesichter, Rumpf, Hand =================
SK=dict(a='middleage_caucasian_male',b='young_caucasian_male',c='young_african_male',d='old_caucasian_male',e='young_asian_male',f='young_caucasian_male2',w='young_caucasian_female',v='middleage_caucasian_female')
def rast(Q2,F_,At,h,w,T=None):
    """Dreiecke mit Eckpunktwerten At auf ein Bild (h,w) malen; Q2 = Pixel (x,y), T = Tiefe (grösser gewinnt). Rückgabe Bild, Maske"""
    B=np.zeros((h,w,At.shape[1]));Z_=np.full((h,w),-1e9);T=np.zeros(len(Q2)) if T is None else T
    for f in F_:
        X_,Y_=Q2[f,0],Q2[f,1];x0,x1,y0,y1=max(0,int(X_.min()-.5)),min(w-1,int(X_.max()+.5)),max(0,int(Y_.min()-.5)),min(h-1,int(Y_.max()+.5))
        if x1<x0 or y1<y0:continue
        a=(X_[1]-X_[0])*(Y_[2]-Y_[0])-(X_[2]-X_[0])*(Y_[1]-Y_[0])
        if abs(a)<1e-9:continue
        q,p=np.mgrid[y0:y1+1,x0:x1+1]+.5;w1=((X_[2]-X_[1])*(q-Y_[1])-(p-X_[1])*(Y_[2]-Y_[1]))/a;w2=((X_[0]-X_[2])*(q-Y_[2])-(p-X_[2])*(Y_[0]-Y_[2]))/a;w3=1-w1-w2;k=(w1>=-.02)&(w2>=-.02)&(w3>=-.02);z=w1*T[f[0]]+w2*T[f[1]]+w3*T[f[2]];s=Z_[y0:y1+1,x0:x1+1];k&=z>s
        if k.any():s[k]=z[k];B[y0:y1+1,x0:x1+1][k]=(w1[...,None]*At[f[0]]+w2[...,None]*At[f[1]]+w3[...,None]*At[f[2]])[k]
    return B,Z_>-1e8
def fuell(B,m):i=nd.distance_transform_edt(~m,return_distances=False,return_indices=True);return B[i[0],i[1]]
KOPF=dict(y0=1.455,y1=1.815,z=.055,v=75,a=.70);RUMPF=dict(y0=.90,y1=1.50,z=0.,v=80,a=.60)
def abroll(X_,o):
    """Zylinder-Abwicklung, vorn gedehnt: (u,v) in 0..1, u=.5 ist vorn, u wächst nach links (+x)"""
    a=np.arctan2(X_[:,0],X_[:,2]-o['z']);t=abs(a)/np.pi;b=o['v']/180;q=np.where(t<b,t/b*o['a'],o['a']+(t-b)/(1-b)*(1-o['a']));return np.stack([.5+np.sign(a)*q*.5,(o['y1']-X_[:,1])/(o['y1']-o['y0'])],1)
def hautbogen():
    B=base()
    for kz,sk in SK.items():
        fr=kz in'wv';v=koerper({'macrodetails/caucasian-female-young':1} if fr else {('macrodetails/african-male-young' if kz=='c' else 'macrodetails/caucasian-male-young'):1,'macrodetails/universal-male-young-maxmuscle-averageweight':.4});p_,R_,k_,off=skelett(v,1.70 if fr else 1.80);X_=(v+off)*k_*(1.8/1.7 if fr else 1)
        im=np.asarray(Image.open(tex(glob.glob(f'{Q}/a/skins/{sk}/*.mhmat')[0])['diffuseTexture']).convert('RGB').resize((2048,2048),Image.LANCZOS),float)/255;hol=lambda uv:np.stack([nd.map_coordinates(im[...,c],[(1-uv[...,1])*2048-.5,uv[...,0]*2048-.5],order=1,mode='nearest') for c in range(3)],-1)
        F_=np.array([f[:6] for f in B['F'] if f[6]=='body']);V=X_[F_[:,:3]].reshape(-1,3);T=B['t'][F_[:,3:6]].reshape(-1,2);FF=np.arange(len(V)).reshape(-1,3);mi=V.reshape(-1,3,3).mean(1)
        def tafel(o,wahl,W_,H_,S_=3):
            u=abroll(V,o);u3=u.reshape(-1,3,2);d=u3[...,0].max(1)-u3[...,0].min(1);ok=wahl&(d<.5);n_=normalen(V,FF);Q2=u*A(W_,H_)*S_;r=np.hypot(V[:,0],V[:,2]-o['z']);b,m=rast(Q2,FF[ok],T,H_*S_,W_*S_,r);b=fuell(b,m);c=hol(b);return c.reshape(H_,S_,W_,S_,3).mean((1,3))
        c=tafel(KOPF,(mi[:,1]>1.43)&(np.hypot(mi[:,0],mi[:,2]-.05)<.16),N,N)
        # Augenbrauen aus der Karte aufmalen
        cl=Clo(glob.glob(Q+'/a/eyebrows/eyebrow001/*.mhclo')[0]);Xb=(cl.fit(v)+off)*k_*(1.8/1.7 if fr else 1);Fb=np.array([f[:6] for f in cl.F]);tb=tex(cl.mat);ib=Image.open(tb['diffuseTexture']).convert('RGBA').resize((512,512),Image.LANCZOS);ib=np.asarray(ib,float)/255;Vb=Xb[Fb[:,:3]].reshape(-1,3);Tb=cl.T[Fb[:,3:6]].reshape(-1,2);S_=3;b,m=rast(abroll(Vb,KOPF)*N*S_,np.arange(len(Vb)).reshape(-1,3),Tb,N*S_,N*S_);al=nd.map_coordinates(ib[...,3],[(1-b[...,1])*512-.5,b[...,0]*512-.5],order=1,mode='nearest')*m;al=al.reshape(N,S_,N,S_).mean((1,3));hf={'c':'#1c130e','e':'#1a1411','d':'#8d857a','w':'#5a3c25','v':'#4c3423'}.get(kz,'#3f2b1c');c=misch(c,g3(hf),np.clip(al*1.15,0,.92))
        # Bartschatten der Männer, Tiefe in Augenwinkeln und unter dem Kinn
        u_=(xx/N-.5)*2/KOPF['a']*KOPF['v'];y_=KOPF['y1']-yy/N*(KOPF['y1']-KOPF['y0'])
        if not fr:w_=abs(u_);ob=1.634+.030*sm(28,72,w_)-.004*np.exp(-(w_/9)**2);un=1.553+.030*sm(20,74,w_);ba=sm(.012,-.010,y_-ob)*sm(-.012,.010,y_-un)*(1-sm(70,84,w_));mu=np.exp(-((w_/20)**4+((y_-1.619)/.0085)**4));c=c*(1-(.07 if kz in'bef' else .12)*ba*(1-mu)*(1+.12*rz(N,N,120,81)))[...,None]
        lu=c@A(.3,.55,.15);rein('g_'+kz,c,(lu-nd.gaussian_filter(lu,3))*22,1,650,.8);KA['g_'+kz]['ton']=((c[150:200,60:180].mean((0,1)))**2.2)
        if kz=='b':
            r=tafel(RUMPF,(mi[:,1]>.88)&(mi[:,1]<1.52)&(abs(mi[:,0])<.235),N,N);lr=r@A(.3,.55,.15);gl=nd.gaussian_filter(lr,(60,30),mode='nearest');ro=np.clip((r[...,0]-r[...,2])-nd.gaussian_filter(r[...,0]-r[...,2],14),0,1)[...,None]*A(-.2,-1.1,-1.0);rein('rumpf',np.clip((lr/gl)[...,None]*.82+ro,0,1),(lr-nd.gaussian_filter(lr,3))*16,1,400,.8);KA['rumpf']['ton']=A(1,1,1)
            # Hand: Bereich im Hautbild, linke Hand
            w_=B['W'];hb=[BI[b_+'.L'] for b_ in['Wrist']+[f_+str(i) for f_ in('Index','Middle','Ring','Pinky','Thumb') for i in(1,2,3)]];kh=w_[F_[:,:3]][...,hb].sum(-1).min(1)>.5;th=B['t'][F_[kh][:,3:6]];th=th[th[...,1].max(1)<.25].reshape(-1,2);lo,hi=th.min(0),th.max(0);gu,gv=np.meshgrid(lo[0]+(np.arange(G*2)+.5)/G/2*(hi[0]-lo[0]),hi[1]-(np.arange(G*2)+.5)/G/2*(hi[1]-lo[1]));ch=hol(np.stack([gu,gv],-1));mk,mm=rast(np.stack([(th[:,0]-lo[0])/(hi[0]-lo[0])*G*2,(hi[1]-th[:,1])/(hi[1]-lo[1])*G*2],1),np.arange(len(th)).reshape(-1,3),th,G*2,G*2);ch=fuell(ch,nd.binary_erosion(mm,iterations=2)).reshape(G,2,G,2,3).mean((1,3));lh=ch@A(.3,.55,.15);ro=np.clip(ch[...,0]/lh-np.median(ch[...,0]/lh),-.1,.3)[...,None]*A(.1,-.5,-.45);rein('hand',np.clip((lh/np.median(lh))[...,None]*.82+ro,0,1),(lh-nd.gaussian_filter(lh,3))*14,1,600,.8);KA['hand']['uv']=[*lo.tolist(),*hi.tolist()]
    po=rz(G,G,46,91);fl=fz(G,G,3,92);rein('haut',.82*(1+.022*po+.03*fl),po*.35,1,900,.6)
    ex,ey=XG*120/G,YG*120/G;r=np.hypot(ex-60,ey-60);st=np.sin(np.arctan2(ey-60,ex-60)*34+rz(G,G,20,95)*1.2);c=g3('#e9e1d8',G,G)*(1-.10*sm(30,60,r))[...,None];c=misch(c,g3('#5a3d26',G,G)*(1+.20*st*sm(8,20,r))[...,None]*(.75+.5*sm(6,22,r))[...,None],1-sm(22.5,25,r));c=misch(c,g3('#0a0706',G,G),1-sm(8.5,10.5,r));c=misch(c,g3('#1d130d',G,G),.75*np.exp(-((r-23.5)/1.8)**2));c=np.clip(c+.95*np.exp(-(((ex-68)**2+(ey-50)**2)/14))[...,None],0,1);rein('auge',c,np.zeros((G,G)),1,3000,0.)
hautbogen()
# ================= Bogen =================
R=np.load(AR+'/roh.npz');A0,B0=R['A'].astype(float)/255,R['B'].astype(float)/255;H0=len(A0);gross=['wolle','koeper','leinen','damast','leder','fell','haar','kette','schuppe','blech','stepp','schlitz','karo','streif','stroh','rumpf']+['g_'+k for k in SK];L=[(n,i%4*256,i//4*256) for i,n in enumerate(gross)];y=(len(gross)+3)//4*256;L.append(('knopf',0,y))
for i,n in enumerate(('tasche','loeffel','gabel','haut','hand','auge')):L.append((n,128+i//2*128,y+i%2*128))
for i,n in enumerate(('borte','welle','maeander','zacken')):L.append((n,512,y+i*64))
y-=16
HG=int(np.ceil((H0+y+272)/64)*64);F1=np.zeros((HG,1024,4));F1[...,3]=1;F1[...,:3]=.5;F2=np.ones((HG,1024,3))*A(.5,.5,1.);F1[:H0]=A0;F2[:H0]=B0;T={}
for i,(n,x,y) in enumerate(L):
    k=KA[n];h_,w_=k['rgb'].shape[:2];md='edge' if n[:2]=='g_' or n in('rumpf','hand','auge','tasche','loeffel','gabel') else 'wrap';pad=lambda a:np.pad(a,((PAD,PAD),(PAD,PAD))+((0,0),)*(a.ndim-2),mode=md);h=np.pad(k['h'],2,mode=md);dx=(h[2:-2,3:-1]-h[2:-2,1:-3])/2;dy=(h[3:-1,2:-2]-h[1:-3,2:-2])/2;q=.5*k['st'];n3=ein(np.stack([-dx*q,dy*q,np.ones_like(dx)],2));Y=H0+y
    F1[Y:Y+h_+2*PAD,x:x+w_+2*PAD,:3]=pad(k['rgb']);F1[Y:Y+h_+2*PAD,x:x+w_+2*PAD,3]=pad(k['al']);F2[Y:Y+h_+2*PAD,x:x+w_+2*PAD]=pad(n3)*.5+.5
    T[n]=dict(nr=i,r=[round(v,6) for v in((x+PAD)/1024,(Y+PAD)/HG,w_/1024,h_/HG)],m=[round(w_/k['d'],4),round(h_/k['d'],4)],hell=round(float((k['rgb']**2.2).mean()),4),**({'ton':[round(float(v),4) for v in k['ton']]} if 'ton' in k else {}),**({'uv':k['uv']} if 'uv' in k else {}))
os.makedirs(ZI,exist_ok=True);Image.fromarray((F1.clip(0,1)*255+.5).astype('uint8')).save(ZI+'/waffen.webp',quality=90,method=6,exact=True);Image.fromarray((F2.clip(0,1)*255+.5).astype('uint8')).save(ZI+'/waffen_n.webp',quality=88,method=6)
Image.fromarray((F1[H0:,:,:3].clip(0,1)*255).astype('uint8')).save(AR+'/kacheln.png');Image.fromarray((F2[H0:].clip(0,1)*255).astype('uint8')).save(AR+'/kacheln_n.png')
S=json.load(open(AR+'/streifen_roh.json'));k=S['hoehe']/HG;json.dump(dict(breite=1024,hoehe=HG,streifen={n:[round(a*k,6),round(b*k,6),h] for n,(a,b,h) in S['streifen'].items()}),open(AR+'/streifen.json','w'),indent=0);json.dump(dict(hoehe=HG,kopf=KOPF,rumpf=RUMPF,kacheln=T),open(AR+'/kacheln.json','w'),indent=0)
print('Bogen',HG,len(T),'Kacheln',{n:os.path.getsize(ZI+'/'+n)//1024 for n in('waffen.webp','waffen_n.webp')},'KB');Z_=[[round(T[n]['r'][0]*1024)-PAD,round(T[n]['r'][1]*HG)-PAD,round(T[n]['r'][2]*1024)+2*PAD,round(T[n]['r'][3]*HG)+2*PAD,GLANZ.get(n,.56),int(n in MASKE)] for n in sorted(T,key=lambda q:T[q]['nr'])]
if len(sys.argv)>5: # Tabelle gleich in den Shader schreiben: Block (x,y,Breite,Höhe in Bildpunkten mit 8 Rand), Rauheit, Maske
    import re;q=open(sys.argv[5]).read();q=re.sub(r"const KAC=\[.*?\]\];",lambda m:'const KAC='+json.dumps(Z_,separators=(',',':'))+';',q,flags=re.S);open(sys.argv[5],'w').write(q)
