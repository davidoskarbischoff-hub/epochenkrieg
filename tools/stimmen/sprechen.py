# Alle Zeilen sprechen: Stimme je Figur+Sprache aus stimme/<figur>_<sprache>.ogg; prüfen mit Whisper, bis zu 3 Versuche
import torch,json,os,sys,re,time,difflib,hashlib,numpy as np,soundfile as sf,librosa
torch.set_num_threads(int(os.environ.get('TH','3')));from qwen_tts import Qwen3TTSModel;from faster_whisper import WhisperModel
m=Qwen3TTSModel.from_pretrained('m/Base',device_map='cpu',dtype=torch.bfloat16);W=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=3)
L=json.load(open('auftrag.json'));os.makedirs('out/de',exist_ok=True);os.makedirs('out/en',exist_ok=True);rep=json.load(open('rep.json')) if os.path.exists('rep.json') else {}
from num2words import num2words
# Ziffern der Spracherkennung ausschreiben, sonst zählt „40.000“ als Fehler
def zahl(s,l):return re.sub(r'\d+(?:[.,]\d{3})*',lambda q:' '+num2words(int(re.sub('[.,]','',q[0])),lang=l)+' ',s)
n=lambda s:re.sub(r'[^a-zäöüß0-9 ]','',s.lower().replace('’','').replace("'",'').replace('…',' ').replace('-',' ')).split()
def sag(t): # Schreibweise → Aussprache: GROSS wird normal (sonst buchstabiert), Anführungszeichen weg
    t=re.sub(r'\b[A-ZÄÖÜ]{3,}\b',lambda q:q[0].capitalize() if len(q[0])>1 else q[0],t);return t.replace('„','').replace('“','').replace('”','').replace('…',' … ').replace('  ',' ').strip()
def wert(x,sr,t,l):
    y=librosa.resample(x.astype(np.float32),orig_sr=sr,target_sr=16000);s,_=W.transcribe(y,language=l,beam_size=2);h=' '.join(q.text for q in s);a,b=''.join(n(zahl(t,l))),''.join(n(zahl(h,l)));r=difflib.SequenceMatcher(None,a,b).ratio();cps=len(t)/(len(y)/16000);return r-(.25 if cps<6 and len(t)>25 else 0)-(.2 if cps>26 else 0),h,cps
PR={};torch.manual_seed(5)
J=[(q['id'],l,q['w'],sag(q[l])) for q in L for l in('de','en') if rep.get(q['id']+l,{}).get('r',0)<.8 or not os.path.exists(f"out/{l}/{q['id']}.wav")]
J.sort(key=lambda j:(j[1],j[2],len(j[3])));print('offen',len(J),flush=True);G=[]
for j in J:
    if G and len(G[-1])<6 and G[-1][0][1:3]==j[1:3]:G[-1].append(j)
    else:G.append([j])
G.sort(key=lambda g:(['ewald','oda','grimbart','ulf','bolle','ulf4','quirl','hilde'].index(g[0][2]),g[0][1]))
for g in G:
    l,w=g[0][1:3];k=f'{w}_{l}'
    if k not in PR:PR[k]=m.create_voice_clone_prompt(ref_audio=f'stimme/{k}.ogg',ref_text=open(f'stimme/{k}.txt').read())
    offen=g
    for v in range(3):
        if not offen:break
        t=time.time();x,sr=m.generate_voice_clone(text=[j[3] for j in offen],language='German' if l=='de' else 'English',voice_clone_prompt=PR[k],non_streaming_mode=True,max_new_tokens=int(60+max(len(j[3]) for j in offen)*2.2));c=0;neu=[]
        for j,y in zip(offen,x):
            r,h,cps=wert(y,sr,j[3],l);key=j[0]+l;c+=len(y)/sr
            if r>rep.get(key,{}).get('r',-1):sf.write(f'out/{l}/{j[0]}.wav',y,sr);rep[key]=dict(r=round(r,3),h=h,t=j[3],cps=round(cps,1),v=v)
            if rep[key]['r']<.86:neu.append(j)
        print(k,len(offen),round(c,1),'s Ton in',round(time.time()-t),'s; unsicher',len(neu),flush=True);offen=neu;json.dump(rep,open('rep.json','w'),ensure_ascii=False)
print('FERTIG',flush=True)
