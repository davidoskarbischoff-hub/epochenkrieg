# Bodenschichten: 3x3 Blatt, je 512². A = Farbe (sRGB), N = Normal x,y + Höhe
import numpy as np,sys
from PIL import Image
S='/tmp/claude-0/s/283874164372/scratchpad/ph/src/'
L=['Grass004','forrest_ground_01','park_dirt','brown_mud_leaves_01','rock_face_03','coast_sand_01','snow_02','river_small_rocks','dry_ground_rocks']
N=512;A=Image.new('RGB',(3*N,3*N));B=Image.new('RGB',(3*N,3*N));mean=[]
for i,n in enumerate(L):
    if n.startswith('Grass'):p=[S+f'{n}/{n}_1K-JPG_{k}.jpg' for k in('Color','NormalGL','Displacement')]
    else:p=[S+f'{n}_{k}.jpg' for k in('diff','nor_gl','disp')]
    c=Image.open(p[0]).convert('RGB').resize((N,N),Image.LANCZOS);nr=np.asarray(Image.open(p[1]).convert('RGB').resize((N,N),Image.LANCZOS)).copy()
    h=Image.open(p[2]);h=np.asarray(h.convert('F') if h.mode!='I;16' else h,dtype=np.float32);h=np.asarray(Image.fromarray(h).resize((N,N),Image.LANCZOS));lo,hi=np.percentile(h,1),np.percentile(h,99);h=np.clip((h-lo)/(hi-lo+1e-6),0,1)*255
    # grobe Helligkeitsunterschiede (Kachelmuster aus der Ferne) herausnehmen
    a=np.asarray(c).astype(np.float32)/255;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);lum=a.mean(2)
    f=np.fft.fft2(lum);fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N;low=np.real(np.fft.ifft2(f*np.exp(-(fx**2+fy**2)/(2*3.0**2))));a=a*(lum.mean()/np.maximum(low,1e-3))[...,None]**.8
    m=a.reshape(-1,3).mean(0);mean.append([round(float(v),4) for v in m]);s=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
    A.paste(Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)),((i%3)*N,(i//3)*N));nr[...,2]=h;B.paste(Image.fromarray(nr),((i%3)*N,(i//3)*N))
D='/home/user/epochenkrieg/images/boden/';import os;os.makedirs(D,exist_ok=True)
A.save(D+'farbe.jpg',quality=86,subsampling=0);B.save(D+'relief.jpg',quality=88,subsampling=0);print(mean);[print(f,os.path.getsize(D+f)) for f in os.listdir(D)]
A.resize((900,900)).save('/tmp/claude-0/s/283874164372/scratchpad/shots/bake.png')
