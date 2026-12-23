"""Buntglas-Bild fuer die Kathedrale: python3 buntglas.py ZIEL.png (Zellen in Edelsteinfarben, Bleiruten, Rautenmuster)"""
import numpy as np,sys
from PIL import Image,ImageFilter
n=256;r=np.random.default_rng(7);y,x=np.mgrid[0:n,0:n].astype(float)
P=[];
for j in range(13):
    for i in range(7):P.append(((i+.5*(j%2))*n/6.5+r.normal(0,2.5),j*n/12+r.normal(0,2.5)))
P=np.array(P);D=np.sqrt((x[...,None]-P[:,0])**2+(y[...,None]-P[:,1])**2);o=np.sort(D,-1);k=D.argmin(-1)
F=np.array([[38,70,170],[30,52,140],[150,28,36],[196,140,36],[34,110,86],[92,46,130],[60,120,190]]);w=[.27,.2,.16,.13,.1,.06,.08]
c=F[r.choice(7,len(P),p=w)]*r.uniform(.8,1.3,(len(P),1));img=c[k]*(.85+.3*np.random.default_rng(3).random((n,n,1)))
img[(o[...,1]-o[...,0])<2.6]=[14,14,16];img[:,:7]=img[:,-7:]=[16,16,18];img[:5]=img[-5:]=[16,16,18];img[:,126:131]=[16,16,18]
Image.fromarray(np.clip(img,0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)).save(sys.argv[1])
