import numpy as np,subprocess,glob,os,sys
SR=44100
def rd(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).copy()
def env(x,w=882):n=len(x)//w;return np.sqrt((x[:n*w].reshape(n,w)**2).mean(1)+1e-12)
def trim(x,th=.06):
    e=env(x);k=np.where(e>e.max()*th)[0];return x[k[0]*882:(k[-1]+1)*882]
def f0(x):
    e=env(x,2048);i=int(e.argmax())*2048;s=x[i:i+4096];s=s-s.mean();a=np.correlate(s,s,'full')[len(s)-1:];lo,hi=SR//600,SR//70;return SR/(lo+a[lo:hi].argmax())
def ze(x):X=np.abs(np.fft.rfft(x))**2;f=np.fft.rfftfreq(len(x),1/SR);return (X*f).sum()/X.sum()
def nrm(x,r=.16):
    e=env(x);x=x*(r/np.sqrt((e[e>e.max()*.25]**2).mean()));return np.tanh(x*1.1)/1.1
def fade(x,a=.008,b=.06):
    x=x.copy();n=int(a*SR);x[:n]*=np.linspace(0,1,n);m=int(b*SR);x[-m:]*=np.linspace(1,0,m)**1.5;return x
def wr(n,x,ch=1,q='3'):
    p=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-ar','32000','-c:a','libvorbis','-q:a',q,n],input=x.astype(np.float32).tobytes());print(n,os.path.getsize(n)//1024,'KB',round(len(x)/SR/ch,2))
# Stimmen fuer den Kampf aus freien Aufnahmen (opengameart.org, CC0): python3 stimmen.py QUELLORDNER ZIELORDNER  (Quellen siehe sounds/CREDITS.md)
Q,Z=sys.argv[1],sys.argv[2];R=np.random.default_rng(7);Y=lambda n:trim(rd(f'{Q}/z1/yelling sounds/{n}.wav'))
def ton(x,k):return np.interp(np.arange(0,len(x)-1,k),np.arange(len(x)),x) # k<1 = tiefer
def hall(x,s=1.1,m=.3):
    n=int(s*SR);h=R.standard_normal(n)*np.exp(-np.arange(n)/(.22*SR));h=np.convolve(h,np.ones(9)/9,'same');h/=np.sqrt((h**2).sum());L=len(x)+n;y=np.fft.irfft(np.fft.rfft(x,L)*np.fft.rfft(h,L),L);return np.pad(x,(0,n))+m*y
def misch(D,L):
    y=np.zeros(int(L*SR))
    for t,x,g in D:
        i=int(t*SR);x=x[:max(0,len(y)-i)];y[i:i+len(x)]+=x*g
    return y
E_=lambda x:x/np.sqrt((x**2).mean())*.1
for i,(n,k) in enumerate((('3yell1',.86),('3yell2',.92),('3yell9',.84),('yell10',.84),('yell2',.9),('yell4',.86)),1):wr(f'{Z}/schrei{i}.ogg',fade(nrm(ton(Y(n),k)[:int(1.5*SR)]),b=.18))
G=[Y(n) for n in('3yell1','3yell10','3yell11','3yell14','3yell2','3yell9','yell1','yell10','yell11','yell2','yell4','yell5','3yell6','2yell11','3yell7')]
for v in(1,2):
    D=[(R.uniform(0,1.3)**1.2,E_(ton(G[R.integers(len(G))],R.uniform(.72,.95))),R.uniform(.3,1)) for _ in range(34)];wr(f'{Z}/sturm{v}.ogg',fade(nrm(hall(misch(D,3.1),1.2,.45),.15),.02,.9))
K=[Y(n) for n in('3yell14','2yell11','1yell4','3yell12','yell12','2yell9','yell7','3yell11')]
for v in(1,2):
    D=[(p*.8+abs(R.normal(0,.05)),fade(E_(ton(K[R.integers(len(K))],R.uniform(.74,.95))[:int(.5*SR)]),b=.12),R.uniform(.4,1)) for p in range(2 if v==1 else 3) for _ in range(12)];wr(f'{Z}/jubel{v}.ogg',fade(nrm(hall(misch(D,.8*(2 if v==1 else 3)+.2),.9,.35),.15),.01,.6))
for i,(n,k) in enumerate((('3grunt1',.8),('3grunt3',.84),('3grunt5',.8),('1yell2',.8),('3yell4',.8),('1yell9',.78)),1):wr(f'{Z}/aechz{i}.ogg',fade(nrm(ton(Y(n),k),.13)))
x=rd(f'{Q}/grunts_death%20pain%20grunts.wav')
for i,(a,l) in enumerate(((.52,1.26),(6.94,.42),(8.36,.74),(29.86,.45),(31.54,.95),(35.98,1.2),(40.42,.6)),1):wr(f'{Z}/tod{i}.ogg',fade(nrm(ton(trim(x[int(a*SR):int((a+l)*SR)]),.88),.14),b=.12))
x=rd(f'{Q}/battle_ship_destroyed_short.ogg')[:int(7.5*SR)];wr(f'{Z}/schiffsende.ogg',fade(nrm(x,.14),b=2.));wr(f'{Z}/wasserschuss.ogg',fade(nrm(trim(rd(f'{Q}/battle_cannon_miss_1.ogg')),.14),b=.2))
