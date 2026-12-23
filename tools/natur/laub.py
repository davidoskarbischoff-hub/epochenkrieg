import numpy as np,os
from PIL import Image
B='/tmp/claude-0/s/283874164372/scratchpad/npm/ez/package/src/lib/assets/';D='/home/user/epochenkrieg/images/natur/';os.makedirs(D,exist_ok=True)
def li(a):return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def sr(a):return np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
def gb(a,r):
    n=a.shape[0];f=np.fft.fftfreq(n);g=np.exp(-2*(np.pi*r*f)**2);return np.real(np.fft.ifft2(np.fft.fft2(a)*g[:,None]*g[None]))
N=512;A=np.zeros((2*N,2*N,4),np.float32);W=np.array([.3,.55,.15])
for i,n in enumerate(['oak','aspen','ash','pine']):
    im=Image.open(B+f'leaves/{n}_color.png').convert('RGBA').resize((N,N),Image.LANCZOS);a=np.asarray(im).astype(np.float32)/255;al=a[...,3];c=li(a[...,:3])
    m=(c*al[...,None]).sum((0,1))/al.sum();lum=(c@W)/(m@W)
    col=np.clip(.36*lum[...,None]*(.75+.25*np.clip(c/(m+1e-3)/(lum[...,None]+1e-3),.6,1.5)),0,1)
    p=col*al[...,None];o=col.copy();fill=al>.6
    for r in(2,5,12,30,80):
        w=gb(al,r);d=np.stack([gb(p[...,q],r) for q in range(3)],2)/np.maximum(w,1e-5)[...,None];use=(~fill)&(w>1e-3);o[use]=d[use];fill|=use
    o[~fill]=.36;y,x=divmod(i,2);A[y*N:(y+1)*N,x*N:(x+1)*N,:3]=sr(o);A[y*N:(y+1)*N,x*N:(x+1)*N,3]=al
Image.fromarray((np.clip(A,0,1)*255).astype(np.uint8)).save(D+'laub.webp',quality=88,alpha_quality=95,method=6,exact=True)
for n in('oak','birch','pine'):
    Image.open(B+f'bark/{n}_color_1k.jpg').convert('RGB').resize((256,512),Image.LANCZOS).save(D+f'rinde_{n}.jpg',quality=84)
for f in os.listdir(D):print(f,os.path.getsize(D+f))
