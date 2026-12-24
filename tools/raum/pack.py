# Lichtbilder und Rundum-Bild kodieren: python pack.py ORDNER ZIEL   (wurzel(E/8) als 8 Bit; Feuer als Graubild)
import sys,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter,median_filter
A,Z=sys.argv[1:3]
def lade(k):
    a=np.load(f'{A}/lm{k}.npy').astype(np.float32)[::-1];m=(a[...,:3].sum(2)>0).astype(np.float32);r=a[...,:3]
    for c in range(3):
        q=median_filter(r[...,c],3);d=r[...,c]>q*2.2+.02;r[...,c]=np.where(d,q,r[...,c])
    w=gaussian_filter(m,1.3);r=np.stack([gaussian_filter(r[...,c]*m,1.3) for c in range(3)],2)/np.maximum(w,1e-4)[...,None];return r
enc=lambda x:(np.clip(np.sqrt(np.clip(x,0,8)/8),0,1)*255+.5).astype('uint8')
r=lade(0);f=lade(1).mean(2);print('Raum max',r.max(),'mittel',r.mean(),'Feuer',f.max(),f.mean())
Image.fromarray(enc(r)).save(Z+'/licht.webp',quality=93,method=6);Image.fromarray(enc(f)).resize((1024,1024),Image.LANCZOS).save(Z+'/feuer.webp',quality=90,method=6)
p=np.roll(np.load(A+'/pano.npy')[::-1,:,:3],-128,axis=1)   # Mitte des Bildes = Rückwand; three.js erwartet dort u = .25
Image.fromarray(enc(p)).save(Z+'/rundum.webp',quality=92,method=6)
