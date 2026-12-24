#!/usr/bin/env python3
"""Löffel und Gabel für die Denkmäler: python3 besteck.py ZIELORDNER   (numpy, scikit-image)
Form = Umriss (weiche Abstandsfunktion) x Dickenprofil x gebogene Mittelfläche, daraus ein glattes Netz (Marching Cubes) mit echten Normalen.
Steht aufrecht (y 0..1 = Länge), Schale bzw. Zinken oben, Vorderseite +z. Ausgabe: loeffel.bin, gabel.bin = [Punkte, Dreiecke] als uint32, dann Punkte, Normalen (float32), Index (uint32)."""
import sys,numpy as np
from skimage.measure import marching_cubes
Z=sys.argv[1]
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def stab(x,y,x0,y0,x1,y1,r0,r1):
    """Strecke mit wachsendem Radius"""
    dx,dy=x1-x0,y1-y0;t=np.clip(((x-x0)*dx+(y-y0)*dy)/(dx*dx+dy*dy),0,1);return np.hypot(x-x0-dx*t,y-y0-dy*t)-(r0+(r1-r0)*t)
def griff(x,y):
    """Griff mit breitem, geschweiftem Ende (Spatenmuster)"""
    g=stab(x,y,0,.30,0,.66,.0175,.0155);e=np.hypot(x/1.0,(y-.085)/1.75)-.047;m=stab(x,y,0,.13,0,.32,.030,.0175);return smin(smin(e,m,.03),g,.02)
def loeffel2(x,y):
    yy=(y-.815);w=.113*(1-.16*np.clip(yy/.17,-1,1));o=(np.sqrt((x/w)**2+(yy/.172)**2)-1)*.105;return smin(griff(x,y),o,.035)
def gabel2(x,y):
    p=np.maximum(np.abs(x)-.082,np.abs(y-.725)-.018)-.016;h=np.sqrt((x/.09)**2+((y-.70)/.06)**2)*.05-.05;p=smin(p,h,.03);d=smin(griff(x,y),p,.045)
    for c in(-.081,-.027,.027,.081):d=smin(d,stab(x,y,c,.74,c*.97,.985,.0135,.0062),.012)
    return d
def netz(name,um,mitte,dick,h=.0032):
    X=np.arange(-.135,.1351,h);Y=np.arange(-.02,1.03,h);W=np.arange(-.10,.1001,h);x,y=np.meshgrid(X,Y,indexing='ij');d=-um(x,y);m=mitte(x,y,d);t=dick(x,y,d);zz=W[None,None,:]
    F=np.abs(zz-m[:,:,None])-t[:,:,None];F=np.where(d[:,:,None]>0,F,np.maximum(np.abs(zz-m[:,:,None])*.2-d[:,:,None]*1.0,F))
    V,I,N,_=marching_cubes(F,0,spacing=(h,h,h));V+=np.array([X[0],Y[0],W[0]]);A,B,C=V[I[:,0]],V[I[:,1]],V[I[:,2]];fn=np.cross(B-A,C-A)
    if (fn*N[I[:,0]]).sum()<0:I=I[:,::-1]
    # Normalen aus dem Feld nach aussen
    if (V[:,2]*N[:,2]).sum()<0 and name=='x':N=-N
    G=np.gradient(F,h);q=((V-np.array([X[0],Y[0],W[0]]))/h).round().astype(int);q=np.minimum(q,np.array(F.shape)-1);n=np.stack([g[q[:,0],q[:,1],q[:,2]] for g in G],1);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    A,B,C=V[I[:,0]],V[I[:,1]],V[I[:,2]]
    if (np.cross(B-A,C-A)*n[I[:,0]]).sum()<0:I=I[:,::-1]
    with open(f'{Z}/{name}.bin','wb') as f:
        np.array([len(V),len(I)],np.uint32).tofile(f);V.astype(np.float32).tofile(f);n.astype(np.float32).tofile(f);I.astype(np.uint32).tofile(f)
    print(name,len(V),len(I),V.min(0).round(3),V.max(0).round(3))
R=.013
rand=lambda d,T:T*np.sqrt(np.clip(1-(1-np.clip(d/R,0,1))**2,0,1))
faden=lambda d:.0028*np.exp(-((d-.0085)/.0026)**2)          # umlaufender Faden am Griff
def medaillon(x,y):                                          # ovales Schild am Griffende
    q=np.sqrt((x/.021)**2+((y-.085)/.042)**2);return .0042*S(1.02,.86,q)-.0022*S(.8,.7,q)
def dickeG(x,y,d,T):
    g=S(.62,.5,y);return rand(d,T)+g*(faden(d)*S(.0,.004,d)+medaillon(x,y))
schwung=lambda y:-.030*np.sin(np.clip(y/.66,0,1)*np.pi)      # Griff leicht nach hinten gebogen
def m_loeffel(x,y,d):
    yy=(y-.815)/.172;xx=x/.113;r2=np.clip(xx*xx+yy*yy,0,1);b=S(.63,.70,y);return schwung(y)*(1-b)+b*(.020-.062*(1-r2)**.85)
def m_gabel(x,y,d):
    b=S(.62,.72,y);t=np.clip((y-.70)/.29,0,1);return schwung(y)*(1-b)+b*(.004-.030*np.sin(t*np.pi*.9)+.030*t*t+.10*x*x/.09)
netz('loeffel',loeffel2,m_loeffel,lambda x,y,d:dickeG(x,y,d,.0125-.0045*S(.62,.72,y)))
netz('gabel',gabel2,m_gabel,lambda x,y,d:dickeG(x,y,d,.0125-.003*S(.62,.74,y)))
