#!/usr/bin/env python3
"""Plakate, Schilder und Inschriften für js/deko.js: python3 plakate.py QUELLE(Fotos) ZIEL   (Pillow, numpy, fonttools, brotli; loeffel.bin/gabel.bin aus besteck.py liegen in ZIEL)
saeule_l/g = einmal um die Litfasssäule (1024x640), schilder = drei Wegweiser-Bretter, inschrift_l/g = Messingtafel am Denkmal, gesicht = Sackkopf der Vogelscheuche"""
import sys,os,io,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageOps,ImageChops
from fontTools.ttLib import TTFont
Q,Z=sys.argv[1:3];R=os.path.dirname(os.path.abspath(__file__))+'/../..'
_f={}
def F(n,s):
    if n not in _f:
        t=TTFont(f'{R}/fonts/{n}.woff2');t.flavor=None;b=io.BytesIO();t.save(b);_f[n]=b.getvalue()
    return ImageFont.truetype(io.BytesIO(_f[n]),s)
CZ,AL='cinzel-latin-900-normal','alegreya-sans-latin-800-normal'
def netz(n):
    b=open(f'{Z}/{n}.bin','rb').read();a,c=np.frombuffer(b,np.uint32,2);return np.frombuffer(b,np.float32,a*3,8).reshape(-1,3),np.frombuffer(b,np.uint32,c*3,8+int(a)*24).reshape(-1,3)
def umriss(n,w,h,dreh=0,licht=False):
    """Schattenriss (oder schattierte Ansicht) aus dem echten Modell"""
    V,I=netz(n);s=3;im=Image.new('L',(w*s,h*s),0);d=ImageDraw.Draw(im);k=h*s*.97;P=np.stack([V[:,0]*k+w*s/2,(1-V[:,1])*k+h*s*.015],1)
    N=np.cross(V[I[:,1]]-V[I[:,0]],V[I[:,2]]-V[I[:,0]]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;o=np.argsort(V[I].mean(1)[:,2]);L=np.clip(N@np.array([-.45,.35,.82]),0,1)
    for i in o:
        if N[i,2]<=0 and licht:continue
        d.polygon([tuple(P[j]) for j in I[i]],fill=int(70+185*L[i]**1.5) if licht else 255)
    im=im.resize((w,h),Image.LANCZOS);return im.rotate(dreh,resample=Image.BICUBIC,expand=True) if dreh else im
def text(d,xy,t,f,fill,anchor='mm',max_=None):
    s=f[1]
    while max_ and F(f[0],s).getlength(t)>max_:s-=1
    d.text(xy,t,font=F(f[0],s),fill=fill,anchor=anchor)
def strahlen(w,h,cx,cy,a,b,n=22):
    im=Image.new('RGB',(w,h),a);d=ImageDraw.Draw(im)
    for i in range(0,n*2,2):
        u,v=np.pi*2*i/(n*2),np.pi*2*(i+1)/(n*2);d.polygon([(cx,cy),(cx+2000*np.cos(u),cy+2000*np.sin(u)),(cx+2000*np.cos(v),cy+2000*np.sin(v))],fill=b)
    return im
def alt(im,seed):
    """Druck auf Papier: Korn, Knicke, vergilbte Ränder"""
    g=np.random.default_rng(seed);a=np.asarray(im).astype(float);h,w=a.shape[:2];n=g.normal(0,9,(h,w,1));gr=np.asarray(Image.fromarray((g.random((h//24+2,w//24+2))*255).astype(np.uint8)).resize((w,h),Image.BICUBIC)).astype(float)[...,None]/255
    a=a*(.86+.2*gr)+n;y,x=np.mgrid[0:h,0:w];r=np.minimum(np.minimum(x,w-x),np.minimum(y,h-y))[...,None];a=a*(1-.22*np.exp(-r/9.));a=a*.93+np.array([214,196,158])*.07;return Image.fromarray(np.clip(a,0,255).astype(np.uint8))
def bild(name,s):return Image.open(f'{R}/images/figuren/{name}.webp').convert('RGB').resize((s,s),Image.LANCZOS)
def pl_propaganda(w,h,wer):
    rot=wer=='g';im=strahlen(w,h,w/2,h*.52,(196,52,38) if rot else (28,74,140),(232,206,150));d=ImageDraw.Draw(im);m=umriss('gabel' if rot else 'loeffel',int(w*.62),int(h*.74),-14)
    x,y=(w-m.width)//2,int(h*.04);im.paste((24,20,18),(x+5,y+6),m);im.paste((246,226,168),(x,y),m);d.rectangle([0,h*.8,w,h],fill=(24,20,18));text(d,(w/2,h*.862),'DIE GABEL' if rot else 'DEIN LÖFFEL',(CZ,34),(246,226,168),max_=w*.9);text(d,(w/2,h*.945),'STICHT ALLES' if rot else 'BRAUCHT DICH!',(CZ,30),(232,120,80) if rot else (130,176,232),max_=w*.9);return im
def pl_gesucht(w,h,wer):
    rot=wer=='g';im=Image.new('RGB',(w,h),(222,200,156));d=ImageDraw.Draw(im);s=int(w*.74);g=ImageOps.colorize(ImageOps.autocontrast(bild('oda5' if rot else 'grimbart5',s).convert('L')),(48,30,18),(232,212,170));im.paste(g,((w-s)//2,int(h*.2)));d.rectangle([(w-s)//2,int(h*.2),(w+s)//2,int(h*.2)+s],outline=(48,30,18),width=3)
    text(d,(w/2,h*.105),'GESUCHT',(CZ,46),(48,30,18),max_=w*.88);text(d,(w/2,h*.2+s+h*.055),'ODA' if rot else 'GRIMBART',(CZ,34),(120,28,20),max_=w*.85);text(d,(w/2,h*.945),'wegen Löffelns' if rot else 'wegen Gabelns',(AL,26),(48,30,18),max_=w*.85);return im
def pl_zirkus(w,h,_):
    im=strahlen(w,h,w/2,h*.62,(238,190,62),(214,70,44),16);d=ImageDraw.Draw(im);s=int(w*.8);b=bild('bolle0',s);m=Image.new('L',(s,s),0);ImageDraw.Draw(m).ellipse([4,4,s-4,s-4],fill=255);im.paste(b,((w-s)//2,int(h*.27)),m);d.ellipse([(w-s)//2+2,h*.27+2,(w+s)//2-2,h*.27+s-2],outline=(250,236,190),width=5)
    d.rectangle([0,0,w,h*.24],fill=(92,18,30));text(d,(w/2,h*.075),'ZIRKUS',(CZ,34),(250,222,140),max_=w*.86);text(d,(w/2,h*.172),'SCHÜSSLER',(CZ,40),(250,222,140),max_=w*.9);d.rectangle([0,h*.87,w,h],fill=(92,18,30));text(d,(w/2,h*.935),'Bolle balanciert!',(AL,28),(250,236,190),max_=w*.9);return im
def pl_suppe(w,h,wer):
    rot=wer=='g';im=Image.new('RGB',(w,h),(238,228,204));d=ImageDraw.Draw(im);d.rectangle([10,10,w-10,h-10],outline=(150,36,28),width=4);cx,cy=w/2,h*.56;d.pieslice([cx-w*.34,cy-h*.18,cx+w*.34,cy+h*.18],0,180,fill=(150,36,28));d.ellipse([cx-w*.34,cy-h*.04,cx+w*.34,cy+h*.04],fill=(214,120,40))
    for k in(-1,0,1):
        pts=[(cx+k*w*.15+np.sin(t*7+k)*9,cy-h*.07-t*h*.2) for t in np.linspace(0,1,24)];d.line(pts,fill=(150,140,128),width=6,joint='curve')
    if rot:d.line([w*.14,h*.3,w*.86,h*.78],fill=(24,20,18),width=16);text(d,(w/2,h*.13),'NIE WIEDER',(CZ,36),(24,20,18),max_=w*.84);text(d,(w/2,h*.88),'SUPPE!',(CZ,46),(24,20,18),max_=w*.84)
    else:text(d,(w/2,h*.13),'SUPPE',(CZ,50),(24,20,18),max_=w*.84);text(d,(w/2,h*.88),'FÜR ALLE',(CZ,40),(24,20,18),max_=w*.84)
    return im
def saeule(wer):
    W,H=1024,640;bg=Image.open(f'{Q}/beige_wall_001.jpg').convert('RGB').resize((W,H));bg=Image.blend(bg,Image.new('RGB',(W,H),(196,186,164)),.55);w,h=236,372
    L=[pl_propaganda,pl_gesucht,pl_zirkus,pl_suppe]
    for i,f in enumerate(L):
        p=alt(f(w,h,wer),i+(9 if wer=='g' else 1)).rotate([1.2,-1.6,.6,-.9][i],resample=Image.BICUBIC,expand=True);m=Image.new('L',(w,h),255).rotate([1.2,-1.6,.6,-.9][i],resample=Image.BICUBIC,expand=True)
        x=10+i*256+[0,4,-3,2][i];y=96+[0,26,-10,14][i];sh=Image.new('L',(W,H),0);sh.paste(110,(x+3,y+5),m);bg=Image.composite(Image.new('RGB',(W,H),(40,34,28)),bg,sh.filter(ImageFilter.GaussianBlur(4)));bg.paste(p,(x,y),m)
    # kleine Zettel dazwischen
    d=ImageDraw.Draw(bg);g=np.random.default_rng(4)
    for i in range(4):
        x=230+i*256;y=[500,70,520,60][i];z=Image.new('RGB',(74,54),(236,228,206));q=ImageDraw.Draw(z)
        for k in range(5):q.line([8,12+k*8,8+g.integers(30,58),12+k*8],fill=(70,60,50),width=2)
        z=z.rotate(int(g.integers(-9,9)),resample=Image.BICUBIC,expand=True,fillcolor=(196,186,164));bg.paste(z,((x-40)%(W-90),y))
    bg.save(f'{Z}/saeule_{wer}.png')
def brett(w,h,zeile):
    P=Image.open(f'{Q}/weathered_brown_planks.jpg').convert('RGB');k=1024//14;return P.crop((0,int(zeile*k)+3,1024,int(zeile*k)+k-1)).resize((w,h),Image.LANCZOS)
def schilder():
    """drei Bretter untereinander, je 512x128: Löffel, durchgestrichene Gabel, Suppe"""
    im=Image.new('RGB',(512,384))
    for i in range(3):
        b=ImageOps.autocontrast(brett(512,128,2+i*3),cutoff=1);b=Image.blend(b,Image.new('RGB',b.size,(150,118,82)),.35);d=ImageDraw.Draw(b);hell=(244,232,200)
        if i<2:
            m=umriss('gabel' if i else 'loeffel',70,330).rotate(90,expand=True,resample=Image.BICUBIC);b.paste(hell,((512-m.width)//2,(128-m.height)//2),m)
            if i:d.line([150,14,370,114],fill=(196,44,30),width=13);d.line([150,114,370,14],fill=(196,44,30),width=13)
        else:text(d,(232,62),'SUPPE',(CZ,84),hell)
        im.paste(b,(0,i*128))
    im.save(f'{Z}/schilder.png')
def inschrift(wer,t):
    w,h=512,112;im=Image.new('RGB',(w,h),(150,112,48));g=np.random.default_rng(3);a=np.asarray(im).astype(float)+g.normal(0,7,(h,w,1));im=Image.fromarray(np.clip(a,0,255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(.8));d=ImageDraw.Draw(im);d.rectangle([5,5,w-6,h-6],outline=(92,64,24),width=3)
    f=(CZ,58);text(d,(w/2+2,h/2+3),t,f,(232,200,120),max_=w*.9);text(d,(w/2,h/2),t,f,(52,34,12),max_=w*.9);im.save(f'{Z}/inschrift_{wer}.png')
def gesicht():
    im=Image.open(f'{Q}/hessian.jpg').convert('RGB').resize((512,512));d=ImageDraw.Draw(im);k=(38,28,20)
    for x in(200,312):d.line([x-20,214,x+20,254],fill=k,width=11);d.line([x-20,254,x+20,214],fill=k,width=11)
    P=[(256+t*98,330+26*(1-t*t)) for t in np.linspace(-1,1,20)];d.line(P,fill=k,width=8)
    for t in np.linspace(-.9,.9,7):x,y=256+t*98,330+26*(1-t*t);d.line([x,y-15,x,y+15],fill=k,width=6)
    d.polygon([(256,262),(242,298),(270,298)],fill=(196,96,36));im.save(f'{Z}/gesicht.png')
for w in'lg':saeule(w)
schilder();inschrift('l','COCHLEAR NOSTRVM');inschrift('g','FVRCA NOSTRA');gesicht()
