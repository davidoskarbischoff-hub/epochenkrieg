'use strict';
/* Sprecher der Geschichte (`VOX`): fertige Aufnahmen aus sounds/story/<de|en>/<id>.ogg (Kampagne, Epilog, Chronist), Kennung = Figur + Prüfsumme des deutschen Satzes.
   Neue oder geänderte Sätze haben einfach keinen Ton, bis tools/stimmen/ sie nachspricht (Anleitung dort). liste.json nennt vorhandene Sätze mit Länge in Sekunden [de,en].
   Optionen: OPT.speech (an/aus), OPT.speechVol; solange jemand spricht, wird die Musik leiser (SND.duck). */
const VOX=(()=>{
  let L=null,a=null,cur=null;
  const H=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)};
  fetch('sounds/story/liste.json').then(r=>r.ok?r.json():{}).then(j=>{L=j}).catch(()=>{L={}});
  const en=()=>LANG==='en'?1:0,vol=()=>Math.min(1,(OPT.speechVol===undefined?.9:OPT.speechVol)*SND.out);
  const dur=(w,x)=>{const d=L&&Array.isArray(x)&&L[w+'_'+H(x[0])];return d&&OPT.speech!==false?d[en()]:0};
  function stop(){cur=null;SND.duck(false);if(!a)return;const o=a;a=null;let v=o.volume;const f=()=>{v-=.12;if(v>0){o.volume=v;setTimeout(f,16)}else{o.pause();o.removeAttribute('src')}};f()}
  /* Satz sprechen, x = [deutsch, englisch]; Rückgabe: Länge in Sekunden, 0 = keine Aufnahme */
  function say(w,x){const d=dur(w,x);stop();if(!d||!SND.out)return 0;const q=new Audio(`sounds/story/${en()?'en':'de'}/${w}_${H(x[0])}.ogg`);q.volume=vol();a=q;cur=w;SND.duck(true);const end=()=>{if(a===q){a=null;cur=null;SND.duck(false)}};q.onended=end;q.onerror=end;const p=q.play();if(p&&p.catch)p.catch(end);return d}
  setInterval(()=>{if(a)a.volume=vol()},200);
  return{say,stop,dur,id:(w,x)=>w+'_'+H(x[0]),get on(){return!!a},get who(){return cur}}})();
