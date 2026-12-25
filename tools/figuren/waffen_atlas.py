#!/usr/bin/env python3
"""Material-Bogen der Waffen: python3 waffen_atlas.py TEXTUREN ZIEL → waffen.webp (Farbe; Deckkraft = 1 − .6 × Metall, bei Teamfarbe 1 − .6 × Farbe), waffen_n.webp (Relief), streifen.json
Jeder Stoff ist ein waagrechter Streifen, der sich nach rechts nahtlos wiederholt (Maserung läuft nach rechts = Länge der Waffe). TEXTUREN = Poly-Haven-Bilder (CC0) mit name.jpg und name_h.jpg,
Metalle, Wicklungen, Farbe und Zierband sind gerechnet."""
import sys,json,numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
Q,Z=sys.argv[1:3];N=1024;R={};PAD=8
def rausch(h,fx,fy,seed,pot=0):
    """nahtloses Rauschen; fx/fy = feinste Wellen je Bildbreite/1024 px, Mittel 0, Streuung 1"""
    H=512;g=np.random.default_rng(seed).normal(size=(H,N));F=np.fft.fft2(g);kx=np.abs(np.fft.fftfreq(N)*N);ky=np.abs(np.fft.fftfreq(H)*1024)
    A=np.exp(-(kx[None]/fx)**2-(ky[:,None]/fy)**2);A[0,0]=0
    if pot:A=A/(1+np.hypot(kx[None]/3,ky[:,None]/3))**pot
    o=np.real(np.fft.ifft2(F*A))[:h];return (o-o.mean())/(o.std()+1e-9)
def fbm(h,f,seed,n=4):return sum(rausch(h,f*2**i,f*2**i,seed+i)/1.8**i for i in range(n))/1.6
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def kratzer(h,n,l,w,seed,ws=6,b=1):
    """Kratzer: n Stück, Länge l px, Winkel w±ws Grad; nahtlos nach rechts"""
    g=np.random.default_rng(seed);im=Image.new('L',(N*2,h*2));d=ImageDraw.Draw(im)
    for _ in range(n):
        x,y=g.uniform(0,N),g.uniform(0,h);a=np.radians(w+g.normal()*ws);L=l*g.uniform(.3,1.3);c=int(g.uniform(60,255));dx,dy=np.cos(a)*L,np.sin(a)*L
        for o in(-N,0,N):d.line([(2*(x+o),2*y),(2*(x+o+dx),2*(y+dy))],fill=c,width=b)
    return np.asarray(im.resize((N,h),Image.BOX),float)/255
def foto(n,h,y0=0,dreh=False,m=1):
    a=Image.open(f'{Q}/{n}.jpg').convert('RGB');b=Image.open(f'{Q}/{n}_h.jpg').convert('L')
    if dreh:a,b=a.transpose(Image.ROTATE_90),b.transpose(Image.ROTATE_90)
    if m!=1:
        k=int(round(1/m));a,b=[Image.fromarray(np.tile(np.asarray(i.resize((N//k,N//k),Image.LANCZOS)),(k,k)+((1,) if i.mode=='RGB' else ()))) for i in(a,b)]
    a,b=np.asarray(a,float)/255,np.asarray(b,float)/255;i=np.arange(y0,y0+h)%a.shape[0];return a[i],(b[i]-b[i].mean())/(b[i].std()+1e-6)
def ton(a,ziel,k=1,s=.6):
    """Foto auf einen Zielton bringen: Helligkeitsmuster behalten (Kontrast k), Farbstich zu s vom Foto"""
    l=a.mean(2,keepdims=True);m=a.mean((0,1));z=np.array(ziel,float)/255;f=(a/m)**k;g=(l/l.mean())**k;return np.clip(z*(f*s+g*(1-s)),0,1)
def f3(*c):return np.array(c,float)/255
def misch(a,b,t):t=np.clip(t,0,1)[...,None];return a*(1-t)+b*t
def rein(name,rgb,h,met=0,st=1.,per=False):
    H=rgb.shape[0];R[name]=dict(rgb=np.clip(rgb,0,1),h=h,met=np.broadcast_to(np.asarray(met,float),(H,N)).copy(),st=st,per=per)
# ---- Hölzer ----
def holz(name,n,H,ziel,y0,dreh,seed,k=1.5,dun=.35,st=.9,riss=26):
    a,h=foto(n,H,y0,dreh);c=ton(a,ziel,k);fl=ss(.2,1.6,fbm(H,9,seed));r=kratzer(H,riss,150,0,seed+9,1.2,2)*ss(-.5,1,rausch(H,14,60,seed+5));r=np.clip(r*1.3,0,1)
    c=c*(1-dun*fl[...,None])*(1+.05*rausch(H,500,900,seed+3))[...,None];c=misch(c,c*.35,r*.85);sp=kratzer(H,30,40,0,seed+20,40,1);c=misch(c,np.clip(c*1.5+.05,0,1),sp*.35);rein(name,c,h*.45-r*3.2-sp*.5,0,st)
holz('esche','olive_veneer',80,(148,108,68),120,False,11)
holz('eiche','oak_veneer_01',88,(118,84,52),300,True,21,1.7,.16,1.1,34)
holz('schaft','natural_walnut_veneer',72,(104,60,33),410,False,31,1.35,.3,.6,10)
holz('dunkel','smoked_walnut_veneer',80,(74,50,34),200,False,41,1.6,.4,.9,24)
a,h=foto('bark_willow_02',80,330,True);rein('rinde',ton(a,(98,74,52),1.25),h*2.4,0,1.2)
# ---- Leder, Seil, Leinen ----
a,h=foto('fabric_leather_02',72,760,True);H=72;c=ton(a,(98,62,38),1.5);g=ss(.3,1.8,fbm(H,10,51));c=c*(1-.35*g[...,None]);rein('leder',c,h*.7+kratzer(H,40,40,0,52,60)*-1.2,0,.8)
def wickel(name,H,n,quelle,ziel,seed,tief=5.,rand=.16,k=1.4,rotv=1,naht=True,y0=0,m=1):
    """Wicklung: n Lagen auf 1024 px, nach einer Umdrehung (Streifenhöhe) um genau eine Lage versetzt → nahtlos rundherum"""
    a,h=foto(quelle,H,y0,False,m);u=np.arange(N)[None]/N*n;v=np.arange(H)[:,None]/H;s=(u+v*rotv+.05*rausch(H,24,40,seed)*(np.sin(v*np.pi)**.5))%1;lag=np.floor(u+v*rotv)
    p=np.sqrt(np.clip(1-((s-.55)/.62)**2,0,1));ka=1-ss(0,rand,s);he=p*tief-ka*2.5+h*.4;g=np.random.default_rng(seed).uniform(.82,1.1,int(n)+3)[(lag.astype(int))%int(n)]
    c=ton(a,ziel,k)*(.55+.5*p)[...,None]*g[...,None];c=misch(c,c*.3,ka)
    if naht:nv=np.abs(s-.86)<.02;st=(np.sin(u*2*np.pi*9+v*60)>.0)&nv;he=he+st*1.2;c=misch(c,f3(190,160,110)*np.ones_like(c),nd.gaussian_filter(st.astype(float),.6)*.6)
    rein(name,c,he,0,1.,True)
wickel('wickel',72,22,'brown_leather',(92,54,31),61,5.,.14,1.3)
wickel('leinen',56,18,'hessian_230',(170,150,116),71,3.4,.12,.75,1,False,100,1/4)
H=48;u=np.arange(N)[None]/N;v=np.arange(H)[:,None]/H;s=(u*64+v*2)%1;p=np.sqrt(np.clip(1-((s-.5)/.52)**2,0,1));fa=rausch(H,300,200,81)*.5+np.sin((u*64*5+v*2*5-(s-.5)*2)*2*np.pi)*.5
rein('seil',f3(150,122,80)*(.32+.72*p+.1*fa)[...,None]*(1+.08*rausch(H,40,80,82))[...,None],p*6+fa*.6,0,1.,True)
a,h=foto('rough_linen',48,40);H=48;c=np.repeat(a.mean(2,keepdims=True)/a.mean(),3,2);w=np.sin(np.arange(H)[:,None]*np.pi*2/3)*.5+np.sin(np.arange(N)[None]*np.pi*2/4)*.5;c=c*(.86+.05*w+.07*fbm(H,7,91))[...,None];rein('tuch',c*f3(236,232,222),w*.7+h*.5,1,.8)
r=R['tuch'];rein('weiss',r['rgb'][:32].copy(),r['h'][:32].copy(),0,.8)
# ---- bemaltes Schildbrett: Farbe über Holz, abgestossen an Kanten und Hieben ----
H=136;a,h=foto('oak_veneer_01',H,610,True);ho=ton(a,(128,92,58),1.6);v=np.arange(H)[:,None]/(H-1);ka=np.minimum(v,1-v)*H
no=fbm(H,16,101,5);hi=nd.gaussian_filter(kratzer(H,9,190,0,102,34,5),.7);hi2=kratzer(H,60,50,0,103,50,2);ab=np.clip(ss(1.2,1.75,no+.55*np.exp(-ka/5)+.35*np.exp(-ka/1.5))+ss(.35,.8,hi)+.7*ss(.5,.9,hi2),0,1);ab=nd.gaussian_filter(ab,.6)
fa=np.ones((H,N,3))*f3(232,226,214)*(.9+.07*fbm(H,5,104))[...,None]*(1-.18*ss(.2,1.8,fbm(H,11,105)))[...,None]*(1+.035*(ton(a,(128,128,128),1.6).mean(2)/.5-1)*3)[...,None]
rd=1-ss(0,3.2,ka);c=misch(fa,ho*.9,ab);c=misch(c,c*.22,rd);rein('brett',c,h*.35-ab*1.7-rd*7-ss(.5,1,hi)*3,1-ab,1.)
# ---- Zierband: geprägtes Flechtband in Gold ----
H=48;x=np.arange(N)[None]/N*16;y=(np.arange(H)[:,None]+.5)/H*2-1;d=np.full((H,N),9.)
for ph in(0,.5):
    t=np.sin((x+ph)*2*np.pi)*.52;e=np.abs(y-t)/np.sqrt(1+(np.cos((x+ph)*2*np.pi)*.52*2*np.pi*16*H/2/N)**2);ob=np.cos((x+ph*0)*2*np.pi*2+ph*6.283);d=np.minimum(d,e+.10*(ob*(1 if ph else -1)>0))
bd=np.sqrt(np.clip(1-(d/.2)**2,0,1));pe=np.exp(-(((x*2)%1-.5)**2*(N/32/(H/2))**2+(np.abs(y)-0)**2)/.012);le=np.exp(-((np.abs(y)-.88)/.07)**2);he=np.maximum(np.maximum(bd,le),pe*.8);k=nd.gaussian_filter(he,1.1)
c=f3(222,170,80)*(.34+.72*k)[...,None]*(1+.05*rausch(H,300,400,111))[...,None];c=misch(c,f3(74,50,24)*np.ones_like(c),(1-ss(.05,.4,k))*.75);rein('zier',c,k*7,1-.35*(1-ss(.05,.4,k)),1.)
# ---- Horn, Feuerstein ----
H=56;s=rausch(H,8,420,121)*.6+rausch(H,30,900,122)*.4;ri=kratzer(H,26,200,0,123,2.5,2)*ss(0,1.2,rausch(H,12,50,124));c=f3(206,186,146)*(1+.075*s)[...,None]*(1-.22*ss(.2,1.8,fbm(H,7,125)))[...,None];c=misch(c,f3(92,68,42)*np.ones_like(c),ri*.8);rein('horn',c,s*.5-ri*2.4,0,.8)
g=np.random.default_rng(131);H=56;P=np.stack([g.uniform(0,N,46),g.uniform(-14,H+14,46)],1);yy,xx=np.mgrid[0:H,0:N];D=np.stack([np.hypot((xx-px+N/2)%N-N/2,(yy-py)*1.1) for px,py in P])+2.5*rausch(H,40,40,136)[None];o=np.argsort(D,0)[:2];d1=np.take_along_axis(D,o,0);bo=np.exp(-(d1[1]-d1[0])/1.2);T=g.uniform(.86,1.14,46)[o[0]]
we=np.sin(d1[0]*.42)*np.exp(-d1[0]/40);c=f3(98,88,78)*T[...,None]*(1+.05*we+.13*fbm(H,9,132))[...,None];c=misch(c,f3(176,164,146)*np.ones_like(c),bo*.22);c=misch(c,f3(190,180,162)*np.ones_like(c),ss(1.4,2.4,fbm(H,8,133))*.45);rein('stein',c,d1[0]*.07+we*.7,.10,1.)
# ---- Metalle ----
def rost(H,seed,ab):return ss(ab,ab+.7,fbm(H,18,seed,5)+.35*rausch(H,200,200,seed+7))
H=88;hm=nd.gaussian_filter(rausch(H,30,30,141),1.2);o=ss(-.3,1.4,fbm(H,9,142));ro=rost(H,143,1.55);kr=kratzer(H,120,50,0,144,50);c=f3(150,151,154)*(1+.06*hm)[...,None]*(1+.04*rausch(H,500,500,145))[...,None];c=misch(c,f3(84,80,78)*np.ones_like(c),o*.72);c=misch(c,np.clip(c*1.45,0,1),kr*.55);c=misch(c,f3(104,60,34)*np.ones_like(c)*(1+.15*rausch(H,300,300,146))[...,None],ro*.8);rein('stahl',c,hm*2.1-o*.3+ro*.7,1-.8*ro,1.)
H=64;k1=kratzer(H,260,160,0,151,2.);k2=kratzer(H,50,70,0,152,60);sm=fbm(H,7,153);c=f3(196,197,200)*(1+.03*sm)[...,None];c=misch(c,f3(238,239,242)*np.ones_like(c),k1*.4);c=misch(c,f3(120,118,116)*np.ones_like(c),k2*.55+.35*ss(.9,2.2,sm));rein('blank',c,-k2*1.2-k1*.4,1,.7)
def klinge(name,H,hell,mitt,tief,pat,seed,wurm):
    v=np.arange(H)[:,None]/(H-1);sch=kratzer(H,900,26,90,seed,11);la=kratzer(H,160,220,0,seed+1,1.5);e=1-ss(.03,.09,v+.012*rausch(H,60,2,seed+2));bv=1-ss(.40,.44,v);g=ss(.44,.5,v);w=np.sin((np.arange(N)[None]/N*46+.9*rausch(H,18,60,seed+3)+v*3)*2*np.pi)*wurm
    m=misch(np.ones((H,N,3))*np.array(mitt)/255,np.ones((H,N,3))*np.array(tief)/255,ss(.55,1,v)*.75+.12*w*g);b=np.ones((H,N,3))*np.array(hell)/255*(.80+.10*(1-v))[...,None]*(1+.05*rausch(H,200,60,seed+6))[...,None];b=misch(b,np.clip(b*1.22,0,1),sch*.5);b=misch(b,b*.72,kratzer(H,500,22,90,seed+4,14)*.45)
    c=misch(m*(1+.10*la)[...,None],b,np.broadcast_to(bv,(H,N)));c=misch(c,np.ones_like(c)*np.minimum(1,np.array(hell)/255*1.2),e);ln=np.exp(-((v-.42)/.018)**2);c=c*(1-.35*ln)[...,None];p=rost(H,seed+5,1.7);c=misch(c,np.ones_like(c)*np.array(pat)/255,p*.6*(1-e))
    rein(name,c,-ln*3+ss(.42,.52,v)*0-sch*.5*bv+w*.25*g-ss(.62,.8,v)*2.2,1-.5*p,.8)
klinge('klinge',72,(206,208,212),(156,158,163),(98,99,104),(92,62,42),161,1.)
klinge('bronzeklinge',56,(236,190,116),(190,138,74),(128,88,46),(84,104,78),171,0.)
H=80;hm=nd.gaussian_filter(rausch(H,26,26,181),1.4);o=ss(0,1.5,fbm(H,8,182));gp=rost(H,183,1.6);c=f3(196,142,76)*(1+.05*hm)[...,None];c=misch(c,f3(112,76,40)*np.ones_like(c),o*.62);c=misch(c,np.clip(c*1.4,0,1),kratzer(H,110,46,0,184,50)*.5);c=misch(c,f3(92,122,98)*np.ones_like(c),gp*.6);rein('bronze',c,hm*1.7+gp*.6,1-.7*gp,.9)
H=64;sm=fbm(H,8,191);k2=kratzer(H,70,46,0,192,50);c=f3(66,67,72)*(1+.10*sm)[...,None];c=misch(c,f3(140,138,136)*np.ones_like(c),k2*.55);c=misch(c,f3(88,62,44)*np.ones_like(c),rost(H,193,1.9)*.5);rein('bruen',c,sm*.4-k2*.9,1,.5)
# ---- Bogen zusammensetzen ----
FOLGE=['esche','eiche','schaft','dunkel','rinde','leder','wickel','seil','leinen','weiss','tuch','brett','horn','stein','zier','bronze','bronzeklinge','klinge','blank','stahl','bruen'];assert set(FOLGE)==set(R)
hs=sum(R[n]['rgb'].shape[0]+2*PAD for n in FOLGE);HG=int(np.ceil(hs/64)*64);A=np.zeros((HG,N,4));B=np.zeros((HG,N,3));y=0;J={}
for i,n in enumerate(FOLGE):
    r=R[n];H=r['rgb'].shape[0];md='wrap' if r['per'] else 'edge';e=PAD+(HG-hs if i==len(FOLGE)-1 else 0);pad=lambda a:np.pad(a,((PAD,e),(0,0))+((0,0),)*(a.ndim-2),mode=md)
    h=np.pad(np.pad(r['h'],((2,2),(0,0)),mode=md),((0,0),(2,2)),mode='wrap');dx=(h[2:-2,3:-1]-h[2:-2,1:-3])/2;dy=(h[3:-1,2:-2]-h[1:-3,2:-2])/2;k=.55*r['st'];n3=np.stack([-dx*k,dy*k,np.ones_like(dx)],2);n3/=np.linalg.norm(n3,axis=2,keepdims=True)
    A[y:y+H+PAD+e,:,:3]=pad(r['rgb']);A[y:y+H+PAD+e,:,3]=1-.6*pad(np.clip(r['met'],0,1));B[y:y+H+PAD+e]=pad(n3)*.5+.5;J[n]=[round((y+PAD+(0 if r['per'] else .75))/HG,5),round((y+PAD+H-(0 if r['per'] else .75))/HG,5),H];y+=H+PAD+e
Image.fromarray((A*255+.5).astype('uint8')).save(Z+'/waffen.webp',quality=90,method=6,exact=True);Image.fromarray((B*255+.5).astype('uint8')).save(Z+'/waffen_n.webp',quality=88,method=6)
np.savez_compressed(Z+'/roh.npz',A=(A*255+.5).astype('uint8'),B=(B*255+.5).astype('uint8'));Image.fromarray((A[...,:3]*255+.5).astype('uint8')).save(Z+'/schau.png');json.dump(dict(breite=N,hoehe=HG,streifen=J),open(Z+'/streifen.json','w'),indent=0);print(HG,J)
