# kunst.py bild himmel x0 sunx breite elev -> Titelszene (Himmel tauschen, Dunst, Leuchten, Farbe)
import sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
Image.MAX_IMAGE_PIXELS=None
S=__import__('os').environ.get('BUEHNE','./')
def L(p):return (np.asarray(Image.open(p).convert('RGB'),np.float32)/255)**2.2
def kern(a,r,ax):
    n=int(r*2.6)+1;k=np.exp(-(np.arange(-n,n+1)/r)**2/2).astype(np.float32);k/=k.sum();p=np.pad(a,[(n,n) if i==ax else (0,0) for i in range(a.ndim)],mode='edge');o=np.zeros_like(a)
    for i,q in enumerate(k):
        o+=q*(p[i:i+a.shape[0]] if ax==0 else p[:,i:i+a.shape[1]])
    return o
def rs(a,w,h):return np.stack([np.asarray(Image.fromarray(a[...,i].astype(np.float32),'F').resize((w,h),Image.BICUBIC)) for i in range(a.shape[2])],2)
def blur(a,r):
    lo=a.ndim==2;b=a[...,None] if lo else a;h,w=b.shape[:2];s=max(1,int(r/4));c=rs(b,max(2,w//s),max(2,h//s)) if s>1 else b;c=kern(kern(c,r/s,0),r/s,1);o=rs(c,w,h) if s>1 else c;return o[...,0] if lo else o
def noise(h,w,sc,seed,oct=5):
    r=np.random.RandomState(seed);o=np.zeros((h,w),np.float32);a=1;t=0
    for k in range(oct):
        n=r.rand(max(2,int(h/sc)+2),max(2,int(w/sc)+2)).astype(np.float32);o+=a*np.asarray(Image.fromarray(n,'F').resize((w,h),Image.BICUBIC));t+=a;a*=.5;sc/=2
    return o/t
def szene(n,sky,x0,wd,el0,elh,sun,warm,cold,haze,exp=1.,glow=1.,rauch=[],lift=.0,sat=1.05,flip=False,hd=.55,hs=1.35,nurhimmel=False):
    I=L(S+f'shots/{n}.png');m=np.asarray(Image.open(S+f'shots/{n}_m.png').convert('RGB'),np.float32)/255;k=np.asarray(Image.open(S+f'shots/{n}_k.png').convert('RGB'),np.float32)/255
    h,w=I.shape[:2];d=(np.clip(m[...,0]-k[...,0],0,1)+np.clip(m[...,2]-k[...,2],0,1)+np.clip(k[...,1]-m[...,1],0,1))/3;A=1-np.clip(d/max(.2,np.percentile(d,99)),0,1)
    if n=='sC':
        for x,y,r in((215,552,62),(845,580,60)):
            Y,X=np.mgrid[0:h,0:w];A=A*np.clip((np.hypot(X-x,Y-y)-r)/12,0,1) if y<600 else A
        A=A.astype(np.float32)
    A0=A;A=A*0 if nurhimmel else A
    im=Image.open(S+'sky/'+sky+'.jpg').convert('RGB');W,H=im.size;H2=H/2
    y1=int(H2*(1-el0/90));y0=int(H2*(1-elh/90));xa=int(x0*W);xb=xa+int(wd*W)
    a=np.asarray(im);c=np.take(a[y0:y1],range(xa,xb),1,mode='wrap')
    ys=np.where(A0.mean(1)>.5)[0];hz=int(ys[0]) if len(ys) else h//2
    ci=Image.fromarray(c).resize((w,hz+150),Image.LANCZOS)
    if flip:ci=ci.transpose(Image.FLIP_LEFT_RIGHT)
    s=(np.asarray(ci,np.float32)/255)**2.2;q=np.linspace(0,1,s.shape[0],dtype=np.float32)[:,None,None];gl=s.mean(2,keepdims=True);s=np.clip(gl+(s-gl)*hs,0,None)*(hd+(1-hd)*q**1.6)*np.array([1.04,.97,1.],np.float32);B=np.zeros_like(I);B[:hz+150]=s;B[hz+150:]=s[-1:].mean(1,keepdims=True)
    sx,sy=sun[0]*w,sun[1]*h;yy,xx=np.mgrid[0:h,0:w].astype(np.float32);R=np.hypot((xx-sx)/w,(yy-sy)/h*.7)
    warm=np.array(warm,np.float32);cold=np.array(cold,np.float32);haze=np.array(haze,np.float32)
    # Dunst: am Horizont dichter
    dz=np.exp(-((yy-hz)/(h*.085))**2)*np.clip(1.25-R,0,1)*.42
    F=I*exp+lift*cold;l=F.mean(2,keepdims=True);F=l+(F-l)*sat
    sh=np.clip(1-l*5,0,1);F=F*(1+ (cold*1.4-1)*.35*sh)
    F=F*(1-dz[...,None])+haze*dz[...,None]
    O=B*(1-A[...,None])+F*A[...,None]
    # Rauchsäulen (x,y,breite,hoehe,neigung,dichte) hinter dem Vordergrund
    for i,(rx,ry,rw,rh,nei,di) in enumerate(rauch):
        t=np.clip((ry*h-yy)/(rh*h),0,1);cx=rx*w+nei*w*t**1.4;ww=rw*w*(.35+1.5*t);q=np.exp(-((xx-cx)/ww)**2)*(yy<ry*h)*(1-t)**.6*np.clip(t*9,0,1)
        q*=np.clip((noise(h,w,w*.045,40+i,6)-.27)*2.6,0,1)*di;col=np.array([.035,.028,.028],np.float32)+warm*.22*np.exp(-R*3.2)[...,None]*(1-t)[...,None]
        O=O*(1-q[...,None])+col*q[...,None]
    # Sonnenleuchten legt sich ueber die Kanten
    O+=warm*(np.exp(-(R/.055)**2)*.9+np.exp(-R/.12)*.42+np.exp(-R/.34)*.16)[...,None]*glow
    b=np.clip(O-.62,0,4);O+=blur(b,14)*.5+blur(b,60)*.45
    # Bodennebel
    g=np.clip(noise(h,w,w*.22,7,4)-.42,0,1)*np.exp(-((yy-(hz+h*.06))/(h*.07))**2);O=O*(1-g[...,None]*.55)+haze*1.1*g[...,None]*.55
    # Vignette, Filmkurve, Korn
    v=1-.55*np.clip(np.hypot((xx/w-.5)*1.05,(yy/h-.5)*1.15)-.28,0,1)**1.5*1.9;O*=np.clip(v,.12,1)[...,None]
    O=np.clip(O,0,None);O=(O*(2.51*O+.03))/(O*(2.43*O+.59)+.14)*1.02;O=np.clip(O,0,1)**(1/2.2)
    O+=np.random.RandomState(3).randn(h,w,1).astype(np.float32)*.008
    im=Image.fromarray((np.clip(O,0,1)*255).astype(np.uint8));return im,A,hz
if __name__=='__main__':
    P=dict(
     sA=dict(sky='belfast_sunset_puresky',x0=.50,wd=.24,el0=.5,elh=33,sun=(.12,.52),warm=(1.,.52,.2),cold=(.62,.72,1.05),haze=(.62,.36,.24),exp=1.5,glow=.9,rauch=[(.41,.5,.012,.34,.05,.55),(.6,.42,.014,.36,.06,.5)]),
     sB=dict(sky='the_sky_is_on_fire',x0=.55,wd=.24,el0=3.5,elh=36,sun=(.2,.56),warm=(1.,.42,.14),cold=(.6,.62,1.0),haze=(.6,.27,.17),exp=1.5,glow=.8,rauch=[(.12,.55,.03,.55,.1,.9),(.72,.5,.025,.5,.1,.75)]),
     sC=dict(sky='belfast_sunset_puresky',x0=.36,wd=.26,el0=.5,elh=34,sun=(.72,.55),warm=(1.,.5,.22),cold=(.6,.72,.9),haze=(.42,.3,.22),exp=1.5,glow=.55,sat=.85,rauch=[(.14,.52,.035,.55,.1,.95),(.47,.5,.03,.5,.1,.9),(.83,.52,.04,.6,.08,.95)]))
    P['sC'].update(exp=1.12,glow=.4,rauch=[(.135,.6,.022,.6,.13,.8),(.47,.6,.018,.5,.11,.65),(.9,.56,.026,.56,.09,.8)]);P['sB'].update(exp=1.2,glow=.5,rauch=[(.72,.52,.018,.55,.1,.75)])
    P['sA'].update(flip=True,exp=1.12,glow=.62,rauch=[])
    N=dict(sA='stein',sB='burg',sC='krieg');Z='/home/user/epochenkrieg/images/start/'
    raus='raus' in sys.argv
    for n in sys.argv[1:]:
        if n=='raus':continue
        im,A,hz=szene(n,**P[n]);im.save(S+f'shots/{n}_f.png');print(n,im.size,hz)
        if raus:
            hi,_,_=szene(n,nurhimmel=True,**P[n]);hi.filter(ImageFilter.GaussianBlur(.6)).save(Z+N[n]+'-himmel.webp',quality=80,method=6)
            f=im.copy();f.putalpha(Image.fromarray((A*255).astype(np.uint8)));f.save(Z+N[n]+'.webp',quality=84,method=6,alpha_quality=90)
