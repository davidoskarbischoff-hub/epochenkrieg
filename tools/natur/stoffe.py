import numpy as np,os
from PIL import Image
S='/tmp/claude-0/s/283874164372/scratchpad/ph/src/';D='/home/user/epochenkrieg/images/stoffe/';os.makedirs(D,exist_ok=True)
L=['rough_wood','weathered_brown_planks','thatch_roof_angled','clay_roof_tiles_02','roof_slates_02','stone_brick_wall_001','red_brick_03','clay_plaster','rough_linen','brown_leather','rusty_metal_02','concrete_wall_006','rock_face_03','castle_wall_slates','curly_teddy_natural','metal_plate_02']
N=512;A=Image.new('RGB',(4*N,4*N));H=Image.new('L',(4*N,4*N));M=[]
for i,n in enumerate(L):
    c=np.asarray(Image.open(S+n+'_diff.jpg').convert('RGB').resize((N,N),Image.LANCZOS)).astype(np.float32)/255;a=np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4);lum=a.mean(2)
    f=np.fft.fft2(lum);fy=np.fft.fftfreq(N)[:,None]*N;fx=np.fft.fftfreq(N)[None]*N;low=np.real(np.fft.ifft2(f*np.exp(-(fx**2+fy**2)/(2*2.2**2))));a=a*(lum.mean()/np.maximum(low,1e-3))[...,None]**.7
    p=S+n+'_disp.jpg'
    if os.path.exists(p):
        h=Image.open(p);h=np.asarray(h.convert('F').resize((N,N),Image.LANCZOS));lo,hi=np.percentile(h,1),np.percentile(h,99);h=np.clip((h-lo)/(hi-lo+1e-6),0,1)
    else: h=np.clip(lum/np.percentile(lum,98),0,1)
    m=a.reshape(-1,3).mean(0);M.append([round(float(v),4) for v in m]);s=np.where(a<=.0031308,a*12.92,1.055*np.clip(a,1e-6,None)**(1/2.4)-.055)
    A.paste(Image.fromarray((np.clip(s,0,1)*255+.5).astype(np.uint8)),((i%4)*N,(i//4)*N));H.paste(Image.fromarray((h*255).astype(np.uint8)),((i%4)*N,(i//4)*N))
A.save(D+'farbe.jpg',quality=84);H.save(D+'hoehe.jpg',quality=84);print(M);[print(f,os.path.getsize(D+f)) for f in os.listdir(D)];A.resize((1000,1000)).save(S+'../../shots/surf.png')
