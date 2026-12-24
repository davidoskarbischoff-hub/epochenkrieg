# out/<de|en>/*.wav → sounds/story/<de|en>/*.ogg (Opus, Stille weg, gleiche Lautheit) + liste.json {id:[Sek. de, Sek. en]};  python packen.py ../../sounds/story
import sys,os,json,glob,subprocess,concurrent.futures as cf
Z=sys.argv[1];ids={q['id'] for q in json.load(open('auftrag.json'))};L={}
AF='silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.04,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.12,areverse,highpass=f=60,loudnorm=I=-18:TP=-2:LRA=9,aresample=48000'
def eins(a):
    l,i=a;o=f'{Z}/{l}/{i}.ogg';w=f'out/{l}/{i}.wav'
    if not os.path.exists(o) or os.path.getmtime(o)<os.path.getmtime(w):subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-af',AF,'-ac','1','-c:a','libopus','-b:a','32k','-application','voip',o],check=True)
    return l,i,round(float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',o],capture_output=True,text=True).stdout),2)
for l in('de','en'):os.makedirs(f'{Z}/{l}',exist_ok=True)
J=[(l,i) for l in('de','en') for i in sorted(ids) if os.path.exists(f'out/{l}/{i}.wav')]
with cf.ThreadPoolExecutor(3) as p:
    for l,i,d in p.map(eins,J):L.setdefault(i,[0,0])[l=='en']=d
json.dump(L,open(f'{Z}/liste.json','w'),separators=(',',':'));print(len(J),'Aufnahmen,',round(sum(map(sum,L.values()))/60,1),'Minuten; ohne Ton:',len(ids)*2-len(J))
