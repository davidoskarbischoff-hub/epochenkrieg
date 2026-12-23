# Umgebungs-Schleifen (nahtlos) und Effekte fürs Spiel bauen. Quellen siehe sounds/CREDITS.md
import subprocess,numpy as np,glob,os,sys
D='/home/user/epochenkrieg/sounds/';SR=44100
def rd(f,ch=2,t=None):
    r=subprocess.run(['ffmpeg','-v','error','-i',f,*(['-t',str(t)] if t else []),'-f','f32le','-ac',str(ch),'-ar',str(SR),'-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,ch).astype(np.float64)
def wr(a,f,q=3):
    a=np.clip(a,-1,1).astype(np.float32);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac',str(a.shape[1]),'-ar',str(SR),'-i','-','-c:a','libvorbis','-q:a',str(q),D+f],input=a.tobytes());print(f,os.path.getsize(D+f)//1024,'KB',round(len(a)/SR,1),'s rms',round(20*np.log10(np.sqrt((a**2).mean())+1e-9),1),'spitze',round(np.abs(a).max(),2))
def loop(a,x):
    n=int(x*SR);t=np.linspace(0,1,n)[:,None];b=a[:-n].copy();b[:n]=a[:n]*np.sin(t*np.pi/2)+a[-n:]*np.cos(t*np.pi/2);return b
def lev(a,db):
    r=np.sqrt((a**2).mean());a=a*10**(db/20)/max(r,1e-9);p=np.abs(a).max();return np.tanh(a*1.0/.9)*.9 if p>.9 else a
def hp(a,fc):
    F=np.fft.rfft(a,axis=0);f=np.fft.rfftfreq(len(a),1/SR);return np.fft.irfft(F*(1/(1+(fc/np.maximum(f,1))**4))[:,None],len(a),axis=0)
b=hp(rd('park_ambience_birds.wav'),180);k=int(4*SR)
# ruhigsten Abschnitt ohne Ausreisser suchen (45 s)
w=45*SR;best=min(range(0,len(b)-w,SR*3),key=lambda i:np.abs(b[i:i+w]).max()/np.sqrt((b[i:i+w]**2).mean()));wr(lev(loop(b[best:best+w],4),-24),'amb_voegel.ogg',2)
wr(lev(loop(hp(rd('wind3.wav')[SR*5:SR*40],60),5),-24),'amb_wind.ogg',1)
ws=[rd(f'wave_0{i}_cc0-18363__jasinski__alkaibeach.flac') for i in(1,2,3,4)];L=24*SR;o=np.zeros((L,2));rs=np.random.default_rng(3);t=0;i=0
while t<L:
    a=ws[[0,1,3,2,1,0,3][i%7]];n=len(a);e=np.minimum(1,np.minimum(np.arange(n)/(.5*SR),np.arange(n)[::-1]/(1.1*SR)))[:,None];p=rs.uniform(.35,.65);g=rs.uniform(.6,1)
    idx=(t+np.arange(n))%L;o[idx]+=a*e*g*np.array([1-p,p])*2;t+=int(n*.62);i+=1
wr(lev(o,-24),'amb_brandung.ogg',2)
wr(lev(loop(rd('crickets_1.mp3'),1.5),-26),'amb_grillen.ogg',2)
wr(lev(loop(rd('x_Rain%20OGG/2.ogg',t=24),3),-24),'amb_regen.ogg',2)
f=rd('fire-1_0.ogg');wr(lev(loop(np.concatenate([f,f[::-1][:0]]),.4),-24),'amb_feuer.ogg',2)
wr(lev(loop(hp(rd('crowd_shouting_0.ogg'),150),4),-24),'amb_schlacht.ogg',2)
wr(lev(loop(rd('Trot.ogg')[:int(3.2*SR)],.3),-22),'pferd.ogg',2)
def one(src,dst,db=-16,ml=None,q=3):
    a=rd(src,1);m=np.abs(a[:,0]);s=max(0,int(np.argmax(m>m.max()*.03))-200);a=a[s:];
    if ml:a=a[:int(ml*SR)]
    n=min(len(a),int(.03*SR));a[-n:]*=np.linspace(1,0,n)[:,None];wr(a*(.9/np.abs(a).max()),dst,q)
for i in(1,3,5,7,9):one(f'x_sword_clash_-_starninjas_0/sword_clash.{i}.ogg',f'klinge{(i+1)//2}.ogg')
for i in(1,3,6):one(f'x_sword_-_starninjas_1/sword - StarNinjas/sword.{i}.ogg',f'schwung{[1,3,6].index(i)+1}.ogg')
for i in(1,2,3):one(f'x_25-CC0-bang-sfx/shot_0{i}.ogg',f'schuss{i}.ogg')
for i in(1,2,3,4):one(f'x_25-CC0-bang-sfx/cannon_0{i}.ogg',f'kanone{i}.ogg',ml=3)
for i in(1,2,3,4):one(f'x_80-CC0-RPG-SFX_0/stones_0{i}.ogg',f'truemmer{i}.ogg')
for i in(1,2,3):one(f'x_80-CC0-RPG-SFX_0/creature_roar_0{i}.ogg',f'raubtier{i}.ogg')
a=rd('chop-tree-fall.ogg',1);wr(a*(.9/np.abs(a).max()),'baumfall.ogg',3)
