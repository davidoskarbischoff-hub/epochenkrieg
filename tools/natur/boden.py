# Bodenschichten je 512², A = Farbe (sRGB), N = Normal x,y + Höhe:  python boden.py QUELLE [boden|pflaster]   (QUELLE = Ordner mit <name>_diff/_nor_gl/_disp.jpg von Poly Haven)
#   boden    → farbe.jpg/relief.jpg (Blatt 3×3), pflaster → pflaster_farbe.jpg/pflaster_relief.jpg (2×1: Kopfstein, Bogenpflaster). Ausgegebene Mittelwerte gehören in MEAN (js/terrain3d.js)
import numpy as np,sys,os
from PIL import Image
S=sys.argv[1].rstrip('/')+'/';PF=len(sys.argv)>2 and sys.argv[2]=='pflaster'
L=['cobblestone_floor_04','patterned_cobblestone'] if PF else ['Grass004','forrest_ground_01','brown_mud_dry','brown_mud_leaves_01','rock_face_03','coast_sand_01','snow_02','river_small_rocks','dry_ground_rocks']
CX,CY=(2,1) if PF else (3,3);VOR='pflaster_' if PF else ''
N=512;A=Image.new('RGB',(CX*N,CY*N));B=Image.new('RGB',(CX*N,CY*N));mean=[]
for i,n in enumerate(L):
    if n.startswith('Grass'):p=[S+f'{n}/{n}_1K-JPG_{k}.jpg' for k in('Color','NormalGL','Displacement')]
    else:p=[S+f'{n}_{k}.jpg' for k in('diff','nor_gl','disp')]
    c=Image.open(p[0]).convert('RGB').resize((N,N),Image.LANCZOS);nr=np.asarray(Image.open(p[1]).convert('RGB').resize((N,N),Image.LANCZOS)).copy()
    h=Image.open(p[2]);h=np.asarray(h.convert('F') if h.mode!='I;16' else h,dtype=np.float32);h=np.asarray(Image.fromarray(h).resize((N,N),Image.LANCZOS));lo,hi=np.percentile(h,1),np.percentile(h,99);h=np.clip((h-lo)/(hi-lo+1e-6),0,1)*255
    # grobe Helligkeitsunterschiede (Kachelmuster aus der Ferne) herausnehmen
    a=np.asarray(c).astype(np.float32)/255;a=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);lum=a.mean(2)
    f=np.fft.fft2(lum);fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N;low=np.real(np.fft.ifft2(f*np.exp(-(fx**2+fy**2)/(2*3.0**2))));a=a*(lum.mean()/np.maximum(low,1e-3))[...,None]**.8
    m=a.reshape(-1,3).mean(0);mean.append([round(float(v),4) for v in m]);s=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
    A.paste(Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)),((i%CX)*N,(i//CX)*N));nr[...,2]=h;B.paste(Image.fromarray(nr),((i%CX)*N,(i//CX)*N))
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../images/boden/');os.makedirs(D,exist_ok=True)
for b,f,q in((A,'farbe',86),(B,'relief',88)):b.save(D+VOR+f+'.jpg',quality=q,subsampling=0);print(VOR+f,os.path.getsize(D+VOR+f+'.jpg'))
print(mean)
