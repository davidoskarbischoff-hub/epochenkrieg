# Neue Figuren-Stimme entwerfen: Beschreibung + Probesatz → stimme/<figur>_<de|en>.wav/.txt (zwei Vorschläge, den besseren behalten)
#   python stimmen.py FIGUR "englische Beschreibung der Stimme" "deutscher Probesatz" "englischer Probesatz"
import torch,soundfile as sf,sys
from qwen_tts import Qwen3TTSModel
m=Qwen3TTSModel.from_pretrained('m/VoiceDesign',device_map='cpu',dtype=torch.bfloat16);f,b,de,en=sys.argv[1:5];torch.manual_seed(21)
w,sr=m.generate_voice_design(text=[de,en,de,en],language=['German','English']*2,instruct=[b]*4,non_streaming_mode=True)
for i,x in enumerate(w):k=f"{f}_{'en' if i%2 else 'de'}{'' if i<2 else '_b'}";sf.write(f'stimme/{k}.wav',x,sr);open(f'stimme/{k}.txt','w').write(en if i%2 else de)
