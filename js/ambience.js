/* Epochenkrieg – Umgebungsklang (AMB): Vögel im Wald, Wind auf den Bergen, Brandung am Ufer, Grillen in der Nacht, Regen, Feuer und Schlachtlärm.
   Echte Aufnahmen (CC0, siehe sounds/CREDITS.md) als Endlosschleifen; die Mischung richtet sich 4× pro Sekunde nach dem, was im Bild ist (Bäume, Wasser, Höhe, Zoom), nach Tageszeit, Wetter und Jahreszeit. */
'use strict';
const AMB=(()=>{
  const L={voegel:.5,wind:.5,brandung:.62,grillen:.34,regen:.6,feuer:.55,schlacht:.42,maschine:.3},T={};let at=0,g=null,lp=null,ac=null,want={};
  function boot(){const c=SND.ctx();if(!c||!c.ac)return false;if(ac===c.ac)return true;ac=c.ac;g=ac.createGain();g.gain.value=0;lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=16000;lp.Q.value=.2;g.connect(lp);lp.connect(c.master);return true}
  /* Schleife erst laden, wenn sie gebraucht wird */
  function track(n){let t=T[n];if(t)return t;t=T[n]={g:ac.createGain(),v:0,ok:false};t.g.gain.value=0;t.g.connect(g);
    fetch('sounds/amb_'+n+'.ogg').then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(b=>new Promise((o,x)=>ac.decodeAudioData(b,o,x))).then(b=>{t.buf=b;t.ok=true}).catch(()=>{t.bad=true});return t}
  function run(t,on){if(on&&!t.src){t.src=ac.createBufferSource();t.src.buffer=t.buf;t.src.loop=true;t.src.connect(t.g);t.src.start(0,Math.random()*t.buf.duration)}else if(!on&&t.src){try{t.src.stop()}catch(_){}t.src.disconnect();t.src=null}}
  /* Was ist zu sehen? Raster von 7×5 Bodenpunkten im Bild */
  function look(){if(EGO.on&&EGO.e)return near(EGO.e);let wt=0,fo=0,mt=0,n=0,sho=0;
    for(let j=0;j<5;j++)for(let i=0;i<7;i++){const q=toWorld((i+.5)/7*VW,(j+.5)/5*VH,true);if(!q||q.x<0||q.y<0||q.x>=W||q.y>=H)continue;n++;const t=terrAt(q.x,q.y);if(t<2){wt++;if(terrAt(Math.min(W-1,q.x+90),q.y)>=2||terrAt(Math.max(0,q.x-90),q.y)>=2||terrAt(q.x,Math.min(H-1,q.y+90))>=2||terrAt(q.x,Math.max(0,q.y-90))>=2)sho++}if(t===3)mt++}
    n=n||1;const R=Math.min(900,VW/2/Math.max(.3,cam.z)*1.1);let tr=0,fire=0,k=0;for(const e of G.ents){if(e.dead)continue;if(e.kind==='node'&&e.type==='tree'){if(Math.abs(e.x-cam.x)<R&&Math.abs(e.y-cam.y)<R*.7)tr++}else if(e.kind==='bld'&&e.hp<e.maxHp*.5&&e.built&&Math.abs(e.x-cam.x)<R&&Math.abs(e.y-cam.y)<R*.7&&shown(e))fire+=1-e.hp/e.maxHp}
    fo=Math.min(1,tr/45);return{wt:wt/n,sho:Math.min(1,sho/n*4),fo,mt:mt/n,fire:Math.min(1,fire*.8)}}
  /* Ego-Ansicht: was liegt um die Figur herum? */
  function near(e){let wt=0,mt=0,sho=0,n=0,tr=0,fire=0;for(const r of[60,140,260])for(let i=0;i<8;i++){const x=e.x+Math.cos(i*.785)*r,y=e.y+Math.sin(i*.785)*r;if(x<0||y<0||x>=W||y>=H)continue;n++;const t=terrAt(x,y),w=r===60?1:r===140?.6:.3;if(t<2){wt+=w*.4;sho+=w}if(t===3)mt+=w}
    for(const o of G.ents){if(o.dead)continue;const d=Math.hypot(o.x-e.x,o.y-e.y);if(o.kind==='node'&&o.type==='tree'){if(d<260)tr+=1-d/300}else if(o.kind==='bld'&&o.built&&d<420&&o.hp<o.maxHp*.5)fire+=(1-o.hp/o.maxHp)*(1-d/440)}n=n||1;
    return{wt:wt/n,sho:Math.min(1,sho/n*2.2),fo:Math.min(1,tr/12),mt:mt/n,fire:Math.min(1,fire*1.4)}}
  /* Marschtritt: nah herangezoomt hört man laufende Truppen, je mehr, desto dichter */
  let mAt=0;function march(){const now=performance.now();if(now<mAt||!G||!G.running||G.paused||!R3.ok||OPT.ambience===false)return;const eg=EGO.on;if(!eg&&cam.z<.95){mAt=now+500;return}
    const L=[],c=eg?EGO.e:null,R=eg?170:VW/2/cam.z;for(const u of G.ents)if(u.kind==='unit'&&!u.dead&&u!==c&&G.t-(u.mvT||-9)<.2&&Math.abs(u.x-(c?c.x:cam.x))<R&&Math.abs(u.y-(c?c.y:cam.y))<R&&!UNITS[u.type].air&&!UNITS[u.type].naval&&shown(u))L.push(u);
    if(!L.length){mAt=now+300;return}mAt=now+Math.max(70,430/Math.min(6,L.length))*(.75+Math.random()*.5);
    const u=L[(Math.random()*L.length)|0],o=R3.reg.get(entKey(u)),nm=o&&o.rig&&o.rig.rider?'hoof':EGO.surf(u);
    if(eg)sfx(nm,u);else{const q=scr(u.x,u.y,0);if(q.front&&q.x>0&&q.x<VW&&q.y>0&&q.y<VH)SND.play(nm,(q.x/VW-.5)*1.5,Math.min(.34,.1+.14*(cam.z-.95)+.012*L.length))}}
  /* Leben in der Siedlung: jedes Gebäude im Bild hat seinen Klang (Amboss, Säge, Münzen, knarrendes Holz). BSND(b) = [Geräusch, Zahl der Schläge, Abstand in ms] */
  function BSND(b){const ep=b.lvl||0;switch(b.type){case'barracks':return ep>0&&ep<5?['anvil',3,520]:ep?['latch',2,260]:['creak',1,0];case'store':return ep<5?['saw',1,0]:['latch',1,0];case'market':return['coins',1,0];case'harbor':return['creak',1,0];case'house':case'hq':case'castle':return['door',1,0];case'mine':return['mine',2,600];case'airfield':case'refinery':case'derrick':return['latch',2,300];case'tower':return['creak',1,0];case'wonder':return['anvil',2,700];default:return null}}
  /* Beim Anklicken: der Klang des Gebäudes statt des Auswahl-Tons */
  function pickB(b){const s=b&&b.kind==='bld'&&b.built&&OPT.ambience!==false&&BSND(b);if(!s)return false;SND.play(s[0],0,.8);return true}
  let lAt=0;function life(){const now=performance.now();if(now<lAt||!G||!G.running||G.paused||!R3.ok||OPT.ambience===false)return;lAt=now+2200+Math.random()*3800;const eg=EGO.on;
    if(!eg&&cam.z<.8||(SND.battle||0)>.25||(R3.night||0)>.7)return;const c=eg?EGO.e:cam,R=eg?260:VW/2/cam.z,L=G.ents.filter(b=>b.kind==='bld'&&b.built&&!b.dead&&!b.upj&&b.type!=='wonder'&&b.type!=='house'&&b.type!=='hq'&&Math.abs(b.x-c.x)<R&&Math.abs(b.y-c.y)<R*.8&&shown(b)&&BSND(b));
    if(!L.length)return;const b=L[(Math.random()*L.length)|0],s=BSND(b);let p=0,v=1;if(!eg){const q=scr(b.x,b.y,0);if(!q.front)return;p=(q.x/VW-.5)*1.4;v=Math.min(.5,.16+.2*(cam.z-.8))}
    for(let i=0;i<s[1];i++)setTimeout(()=>{if(!G||G.paused||b.dead)return;if(eg)sfx(s[0],b);else SND.play(s[0],p,v*(i%2?.8:1))},i*s[2]*(.94+Math.random()*.12))}
  /* Maschinenlärm: Raffinerie, Bohrturm und Industrie-Mine im Bild */
  function mach(){if(EGO.on||cam.z>.6){const eg=EGO.on,c=eg?EGO.e:cam,R=eg?300:VW/2/cam.z*1.05;let k=0;for(const b of G.ents)if(b.kind==='bld'&&b.built&&!b.dead&&(b.type==='refinery'||b.type==='derrick'||b.type==='mine'&&b.lvl>4)&&shown(b)){const d=Math.hypot(b.x-c.x,b.y-c.y);if(d<R)k+=1-d/R}return Math.min(1,k)*(eg?1:smooth3(.6,1.3,cam.z))}return 0}
  function tick(){march();life();const now=performance.now();if(now-at<250)return;const dt=Math.min(1,(now-at)/1000);at=now;if(typeof SND==='undefined'||!boot())return;
    const cl=document.body.classList,menu=cl.contains('mm'),zi=menu&&cl.contains('room')&&!cl.contains('art')&&typeof ROOM!=='undefined'&&ROOM.on&&OPT.ambience!==false,on=G&&G.running&&!menu&&OPT.ambience!==false,vol=zi?SND.sfx*.8:on?SND.sfx*.8*(G.paused?.35:1):0;g.gain.setTargetAtTime(vol,ac.currentTime,.6);
    if(on){const s=look(),ni=R3.night||0,ra=R3.rain||0,se=(typeof MOPT!=='undefined'&&MOPT.season)||'summer',far=EGO.on?0:1-smooth3(.45,1.1,cam.z),wi=se==='winter';
      want.voegel=(wi?.12:se==='autumn'?.5:1)*(.22+.78*s.fo)*(1-ni)*(1-ra*.85)*(1-s.wt*.7)*(R3.dry?.25:1);
      want.grillen=(wi?0:se==='autumn'?.4:1)*(smooth3(.35,.8,ni)+(R3.dry?.25:0))*(1-ra)*(1-s.wt*.6);
      want.wind=.16+.65*s.mt+.4*far+(wi?.25:0)+(R3.dry?.25:0)+ra*.15;
      want.brandung=Math.min(1,s.sho*.75+s.wt*.4);want.regen=ra*(wi?.0:1);want.feuer=s.fire;want.maschine=mach();want.schlacht=Math.pow(SND.battle||0,1.3);
      lp.frequency.setTargetAtTime(15000-far*9500,ac.currentTime,.5)/* weit weg = dumpfer */}
    else{for(const k in L)want[k]=0;if(zi){want.feuer=.62;want.wind=.13;lp.frequency.setTargetAtTime(9000,ac.currentTime,.5)}/* Kaminzimmer: Knistern, draussen leiser Winterwind */}
    for(const k in L){const w=Math.max(0,Math.min(1,want[k]||0));if(w<.015&&!T[k])continue;const t=track(k);if(!t.ok)continue;t.v+=(w-t.v)*(1-Math.exp(-dt/(k==='schlacht'?1.2:1.8)));if(t.v>.012)run(t,true);else if(w<.01)run(t,false);t.g.gain.setTargetAtTime(t.v*L[k],ac.currentTime,.25)}}
  return{tick,pickB,BSND,dbg:()=>({want:Object.fromEntries(Object.entries(want).map(([k,v])=>[k,+(+v).toFixed(2)])),v:Object.fromEntries(Object.entries(T).map(([k,t])=>[k,[+t.v.toFixed(2),t.ok,!!t.src]]))})}})();
