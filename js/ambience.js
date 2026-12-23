/* Epochenkrieg – Umgebungsklang (AMB): Vögel im Wald, Wind auf den Bergen, Brandung am Ufer, Grillen in der Nacht, Regen, Feuer und Schlachtlärm.
   Echte Aufnahmen (CC0, siehe sounds/CREDITS.md) als Endlosschleifen; die Mischung richtet sich 4× pro Sekunde nach dem, was im Bild ist (Bäume, Wasser, Höhe, Zoom), nach Tageszeit, Wetter und Jahreszeit. */
'use strict';
const AMB=(()=>{
  const L={voegel:.5,wind:.5,brandung:.62,grillen:.34,regen:.6,feuer:.55,schlacht:.42},T={};let at=0,g=null,lp=null,ac=null,want={};
  function boot(){const c=SND.ctx();if(!c||!c.ac)return false;if(ac===c.ac)return true;ac=c.ac;g=ac.createGain();g.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;lp.Q.value=.2;g.connect(lp);lp.connect(c.master);return true}
  /* Schleife erst laden, wenn sie gebraucht wird */
  function track(n){let t=T[n];if(t)return t;t=T[n]={g:ac.createGain(),v:0,ok:false};t.g.gain.value=0;t.g.connect(g);
    fetch('sounds/amb_'+n+'.ogg').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((o,x)=>ac.decodeAudioData(b,o,x))).then(b=>{t.buf=b;t.ok=true}).catch(()=>{t.bad=true});return t}
  function run(t,on){if(on&&!t.src){t.src=ac.createBufferSource();t.src.buffer=t.buf;t.src.loop=true;t.src.connect(t.g);t.src.start(0,Math.random()*t.buf.duration)}else if(!on&&t.src){try{t.src.stop()}catch(_){}t.src.disconnect();t.src=null}}
  /* Was ist zu sehen? Raster von 7×5 Bodenpunkten im Bild */
  function look(){let wt=0,fo=0,mt=0,n=0,sho=0;
    for(let j=0;j<5;j++)for(let i=0;i<7;i++){const q=toWorld((i+.5)/7*VW,(j+.5)/5*VH,true);if(!q||q.x<0||q.y<0||q.x>=W||q.y>=H)continue;n++;const t=terrAt(q.x,q.y);if(t<2){wt++;if(terrAt(Math.min(W-1,q.x+90),q.y)>=2||terrAt(Math.max(0,q.x-90),q.y)>=2||terrAt(q.x,Math.min(H-1,q.y+90))>=2||terrAt(q.x,Math.max(0,q.y-90))>=2)sho++}if(t===3)mt++}
    n=n||1;const R=Math.min(900,VW/2/Math.max(.3,cam.z)*1.1);let tr=0,fire=0,k=0;for(const e of G.ents){if(e.dead)continue;if(e.kind==='node'&&e.type==='tree'){if(Math.abs(e.x-cam.x)<R&&Math.abs(e.y-cam.y)<R*.7)tr++}else if(e.kind==='bld'&&e.hp<e.maxHp*.5&&e.built&&Math.abs(e.x-cam.x)<R&&Math.abs(e.y-cam.y)<R*.7&&shown(e))fire+=1-e.hp/e.maxHp}
    fo=Math.min(1,tr/45);return{wt:wt/n,sho:Math.min(1,sho/n*4),fo,mt:mt/n,fire:Math.min(1,fire*.8)}}
  function tick(){const now=performance.now();if(now-at<250)return;const dt=Math.min(1,(now-at)/1000);at=now;if(typeof SND==='undefined'||!boot())return;
    const menu=document.body.classList.contains('mm'),on=G&&G.running&&!menu&&OPT.ambience!==false,vol=on?SND.sfx*.8*(G.paused?.35:1):0;g.gain.setTargetAtTime(vol,ac.currentTime,.6);
    if(on){const s=look(),ni=R3.night||0,ra=R3.rain||0,se=(typeof MOPT!=='undefined'&&MOPT.season)||'summer',far=1-smooth3(.45,1.1,cam.z),wi=se==='winter';
      want.voegel=(wi?.12:se==='autumn'?.5:1)*(.22+.78*s.fo)*(1-ni)*(1-ra*.85)*(1-s.wt*.7)*(R3.dry?.25:1);
      want.grillen=(wi?0:se==='autumn'?.4:1)*(smooth3(.35,.8,ni)+(R3.dry?.25:0))*(1-ra)*(1-s.wt*.6);
      want.wind=.16+.65*s.mt+.4*far+(wi?.25:0)+(R3.dry?.25:0)+ra*.15;
      want.brandung=Math.min(1,s.sho*.75+s.wt*.4);want.regen=ra*(wi?.0:1);want.feuer=s.fire;want.schlacht=Math.pow(SND.battle||0,1.3);
      lp.frequency.setTargetAtTime(15000-far*9500,ac.currentTime,.5)/* weit weg = dumpfer */}
    else for(const k in L)want[k]=0;
    for(const k in L){const w=Math.max(0,Math.min(1,want[k]||0));if(w<.015&&!T[k])continue;const t=track(k);if(!t.ok)continue;t.v+=(w-t.v)*(1-Math.exp(-dt/(k==='schlacht'?1.2:1.8)));if(t.v>.012)run(t,true);else if(w<.01)run(t,false);t.g.gain.setTargetAtTime(t.v*L[k],ac.currentTime,.25)}}
  return{tick,dbg:()=>({want:Object.fromEntries(Object.entries(want).map(([k,v])=>[k,+(+v).toFixed(2)])),v:Object.fromEntries(Object.entries(T).map(([k,t])=>[k,[+t.v.toFixed(2),t.ok,!!t.src]]))})}})();
