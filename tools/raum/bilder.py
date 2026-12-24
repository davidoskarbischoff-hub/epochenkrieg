# Bilder für das Spielzimmer: python3 bilder.py POLY_ORDNER TEXTUR_ORDNER ZIEL  (Tapete, Teppich, Polster blau/rot, Gemälde, Winternacht, Kartondeckel)
import sys,os,math,random
from PIL import Image,ImageDraw,ImageFont,ImageFilter,ImageEnhance,ImageChops
import numpy as np
P,T,Z=sys.argv[1:4];os.makedirs(Z,exist_ok=True);R=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));random.seed(4)
F=lambda s:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',s)
def glyph(ch,s,rot=0,flip=False):
    im=Image.new('L',(s*2,s*2));ImageDraw.Draw(im).text((s,s),ch,font=F(s),fill=255,anchor='mm')
    if flip:im=im.transpose(Image.FLIP_LEFT_RIGHT)
    if rot:im=im.rotate(rot,resample=Image.BICUBIC)
    b=im.getbbox();return im.crop(b)
def put(M,g,x,y,wrap=True):
    W,H=M.size;x=int(x-g.width/2);y=int(y-g.height/2)
    for dx in((0,-W,W) if wrap else (0,)):
        for dy in((0,-H,H) if wrap else (0,)):
            q=Image.new('L',(W,H));q.paste(g,(x+dx,y+dy));M.paste(ImageChops.lighter(M,q))
def noise(n,k,seed):
    r=np.random.default_rng(seed);a=r.random((k,k));im=Image.fromarray((a*255).astype('uint8')).resize((n,n),Image.BICUBIC);return np.asarray(im)/255.
# ---- Tapete: Damast Ton in Ton, tiefes Grün
n=1024;M=Image.new('L',(n,n));D=ImageDraw.Draw(M)
def motiv(cx,cy,s):
    put(M,glyph('⚜',int(210*s)),cx,cy-30*s)
    for f in(0,1):
        put(M,glyph('❦',int(120*s),25 if not f else -25,bool(f)),cx+(-1 if not f else 1)*125*s,cy+70*s)
        put(M,glyph('❧',int(100*s),-40 if not f else 40,bool(f)),cx+(-1 if not f else 1)*95*s,cy-150*s)
    put(M,glyph('✿',int(70*s)),cx,cy+150*s)
for cx,cy in((256,256),(768,768)):motiv(cx,cy,1)
for cx,cy in((768,256),(256,768)):put(M,glyph('✤',90),cx,cy);[put(M,glyph('•',34),cx+90*math.cos(a),cy+90*math.sin(a)) for a in [i*math.pi/4 for i in range(8)]]
M=M.filter(ImageFilter.GaussianBlur(1.1));m=np.asarray(M)/255.;fa=(np.random.default_rng(1).random((n,n))-.5)*.05+(noise(n,9,3)-.5)*.05
a=np.array([38,66,56])/255.;b=np.array([74,104,82])/255.;c=a+(b-a)*m[...,None];c=np.clip(c+fa[...,None]*.6,0,1);Image.fromarray((c*255).astype('uint8')).save(Z+'/tapete.jpg',quality=92)
# ---- Teppich (Perser)
W,H=1536,1024;im=Image.new('RGB',(W,H),'#6d1f1c');d=ImageDraw.Draw(im)
def rahmen(m0,m1,col):d.rectangle((m0,m0,W-m0,H-m0),fill=col);
rahmen(0,0,'#1f2a44');rahmen(26,0,'#c9ab6b');rahmen(34,0,'#7a2320');rahmen(62,0,'#c9ab6b');rahmen(68,0,'#1b2743');rahmen(150,0,'#c9ab6b');rahmen(156,0,'#7a2320');rahmen(184,0,'#c9ab6b');rahmen(190,0,'#6d1f1c')
def st(ch,s,x,y,col,rot=0,flip=False):
    g=glyph(ch,s,rot,flip);im.paste(Image.new('RGB',g.size,col),(int(x-g.width/2),int(y-g.height/2)),g)
C=['#c9ab6b','#b5532f','#8fa58f','#d8c79a']
for x in range(109,W-60,74):
    for y in(109,H-109):st('❀' if (x//74)%2 else '✤',56,x,y,C[(x//74)%4])
for y in range(183,H-150,74):
    for x in(109,W-109):st('❀' if (y//74)%2 else '✤',56,x,y,C[(y//74)%4])
for x in range(48,W-40,30):
    for y in(48,H-48):st('◆',18,x,y,'#c9ab6b')
    for y in(170,H-170):
        if 170<=x<=W-170:st('◆',18,x,y,'#1b2743')
for y in range(48,H-40,30):
    for x in(48,W-48):st('◆',18,x,y,'#c9ab6b')
    for x in(170,W-170):
        if 170<=y<=H-170:st('◆',18,x,y,'#1b2743')
cx,cy=W/2,H/2
for i in range(7):
    for j in range(5):
        x=250+i*(W-500)/6;y=245+j*(H-490)/4
        if abs((x-cx)/430)+abs((y-cy)/260)>1.02:st('❦',58,x,y,C[(i+j)%4],0 if i<3 else 0,i>3)
def raute(rx,ry,col,z=16):
    p=[]
    for k in range(720):
        t=k/720*2*math.pi;r=1/(abs(math.cos(t))**1.15+abs(math.sin(t))**1.15)**(1/1.15);r*=1+.05*math.cos(t*z);p.append((cx+rx*r*math.cos(t),cy+ry*r*math.sin(t)))
    d.polygon(p,fill=col)
raute(410,250,'#c9ab6b');raute(400,242,'#1b2743');raute(300,182,'#c9ab6b');raute(292,176,'#8a2c22');raute(170,104,'#c9ab6b');raute(163,99,'#1f2f4c')
for k in range(16):
    t=k/16*2*math.pi;st('✿',44,cx+230*math.cos(t),cy+140*math.sin(t),C[k%4])
    st('❀',34,cx+345*math.cos(t),cy+208*math.sin(t),C[(k+1)%4])
st('✤',150,cx,cy,'#d8c79a');st('✿',60,cx,cy,'#8a2c22')
a=np.asarray(im).astype(float)/255;r=np.random.default_rng(2);kn=(r.random((H,W))-.5)*.13;zei=np.repeat((r.random((H,1))-.5)*.05,W,1);alt=np.asarray(Image.fromarray((r.random((7,10))*255).astype('uint8')).resize((W,H),Image.BICUBIC))/255
a=a*(1+kn+zei)[...,None]*(.8+.35*alt)[...,None];g=a.mean(2,keepdims=True);a=g+(a-g)*.9;Image.fromarray((np.clip(a,0,1)*255).astype('uint8')).save(Z+'/teppich.jpg',quality=90)
# ---- Polster: heller Stoff des Sessels wird Samt in den Farben der beiden Spieler
s=Image.open(P+'/ArmChair_01/textures/Armchair_01_diff_1k.jpg').convert('RGB');a=np.asarray(s).astype(float)/255;L=a.mean(2);sat=a.max(2)-a.min(2);mk=np.clip((L-.34)/.12,0,1);mk=np.asarray(Image.fromarray((mk*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1)))/255.
for nm,col in(('blau',(24,52,112)),('rot',(120,22,20))):
    c=np.array(col)/255.;q=c*(L/.62)[...,None]**1.6;o=a*.62*(1-mk[...,None])+q*mk[...,None];Image.fromarray((np.clip(o,0,1)*255).astype('uint8')).save(f'{Z}/sessel_{nm}.jpg',quality=92)
# ---- Gemälde: Spielszenen als Ölbild (Pinselstrich, Firnis), Ewald als Ahnenbild
def oel(im,w,h):
    r=im.width/im.height;q=w/h
    im=im.crop((int((im.width-im.height*q)/2),0,int((im.width+im.height*q)/2),im.height)) if r>q else im.crop((0,int((im.height-im.width/q)*.35),im.width,int((im.height-im.width/q)*.35+im.width/q)))
    im=im.convert('RGB').resize((w,h),Image.LANCZOS).filter(ImageFilter.ModeFilter(5));im=Image.blend(im,im.filter(ImageFilter.EMBOSS),.09);im=ImageEnhance.Color(im).enhance(.9);a=np.asarray(im).astype(float);a*=np.array([1.04,.96,.78]);return Image.fromarray(np.clip(a,0,255).astype('uint8'))
def szene(n):
    v=Image.open(f'{R}/images/start/{n}.webp').convert('RGBA');h=Image.open(f'{R}/images/start/{n}-himmel.webp').convert('RGBA').resize(v.size);h.alpha_composite(v);return h.convert('RGB')
for n in('burg','stein','krieg'):oel(szene(n),1024,768).save(f'{Z}/bild_{n}.jpg',quality=90)
def port(n):
    v=Image.open(f'{R}/images/figuren/{n}.webp').convert('RGBA');b=Image.new('RGBA',v.size,'#2a2018');b.alpha_composite(v);return b.convert('RGB')
for n in('ewald3','oda3','grimbart3'):oel(port(n),660,800).save(f'{Z}/ahn_{n}.jpg',quality=90)
# ---- Winternacht vor dem Fenster
v=ImageEnhance.Color(szene('stein')).enhance(.25).filter(ImageFilter.GaussianBlur(5));a=np.asarray(v).astype(float)/255;a=a.mean(2,keepdims=True)*np.array([.34,.42,.58])*.62+np.array([.02,.03,.05]);v=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'));d=ImageDraw.Draw(v)
g=Image.new('RGB',v.size);q=ImageDraw.Draw(g);x,y=int(v.width*.6),int(v.height*.2);q.ellipse((x-150,y-150,x+150,y+150),fill=(70,86,120));g=g.filter(ImageFilter.GaussianBlur(70));q=ImageDraw.Draw(g);q.ellipse((x-38,y-38,x+38,y+38),fill=(235,240,250));g=g.filter(ImageFilter.GaussianBlur(3));v=ImageChops.add(v,g);v.resize((1024,576)).save(Z+'/nacht.jpg',quality=88)
Image.open(R+'/images/titel.jpg').convert('RGB').resize((1024,683),Image.LANCZOS).save(Z+'/deckel.jpg',quality=88)
