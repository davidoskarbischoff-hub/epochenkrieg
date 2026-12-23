import numpy as np,os
from PIL import Image
S='/tmp/claude-0/s/283874164372/scratchpad/ph/src/'
def rd(p):
    f=open(p,'rb').read();i=f.index(b'\n\n')+2;j=f.index(b'\n',i);h,w=[int(x) for x in f[i:j].split()[1::2]];p=j+1;b=np.frombuffer(f,np.uint8);o=np.zeros((h,w,4),np.uint8)
    for y in range(h):
        p+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(b[p]);p+=1
                if n>128:o[y,x:x+n-128,c]=b[p];p+=1;x+=n-128
                else:o[y,x:x+n,c]=b[p:p+n];p+=n;x+=n
    return o[...,:3].astype(np.float32)*np.ldexp(1.0,o[...,3].astype(int)-136)[...,None]
L=['kloofendal_43d_clear_puresky','kloofendal_48d_partly_cloudy_puresky','qwantani_late_afternoon_puresky','qwantani_sunset_puresky','kloofendal_overcast_puresky','qwantani_moon_noon_puresky']
D='/home/user/epochenkrieg/images/himmel/';os.makedirs(D,exist_ok=True);out=[]
for n,l in enumerate(L):
    a=rd(S+l+'.hdr');H,W,_=a.shape;up=a[:H//2]
    lum=up.mean(2);g=np.cos((np.arange(H//2)+.5)/H*np.pi)[:,None]*np.sin((np.arange(H//2)+.5)/H*np.pi)[:,None]
    clip=np.minimum(up,np.percentile(lum,99.6)*2.2);irr=(clip.mean(2)*g).sum()/(g.sum()*W)
    b=lum.copy();y,x=np.unravel_index(b.argmax(),b.shape);clip/=irr
    e=np.asarray(clip.reshape(H//8,4,W//4,4,3).mean((1,3)));print(l,W,H,'sun',x/W,y/H,'irr',irr,'mean',e.mean((0,1)),e.max())
    m=e.max(2);ex=np.ceil(np.log2(np.maximum(m,1e-6))).astype(int);mant=np.clip(e/np.ldexp(1.0,ex)[...,None]*255,0,255).astype(np.uint8);E=np.repeat((ex+128).astype(np.uint8)[...,None],3,2)
    out.append(np.concatenate([mant,E],1));
    # Kuppel fuer flache Sicht: obere Haelfte, tonemapped
    t=clip*.42;t=t*(1+t/9)/(1+t);t=np.clip(t,0,1)**(1/2.2);im=Image.fromarray((t*255).astype(np.uint8)).resize((1536,384),Image.LANCZOS);im.save(D+f'kuppel{n}.jpg',quality=84);
Image.fromarray(np.concatenate(out,0)).save(D+'licht.png',optimize=True)
for f in sorted(os.listdir(D)):print(f,os.path.getsize(D+f))
Image.fromarray(np.concatenate([np.asarray(Image.open(D+f'kuppel{i}.jpg')) for i in range(6)],0)).resize((768,1152)).save('/tmp/claude-0/s/283874164372/scratchpad/shots/sky.png')
