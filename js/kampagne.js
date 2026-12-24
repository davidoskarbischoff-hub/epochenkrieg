/* Kampagne „Der Löffelkrieg“ (Einzelspieler): sieben Kapitel, je Zeitalter eines. Hier steckt der Ablauf, die Kapitel mit Texten stehen in js/kapitel.js (KAP).
   Kapitel = {ep,t,b,map-Optionen `o`,setup(K,V),steps:[{say,goals,enter,tick}],bonus,lose,win,end}. Zustand liegt in G.kamp (rein aus Daten, wird mitgespeichert): c Kapitel, s Schritt, v Variablen, b Bonus.
   Texte sind Paare [deutsch, englisch], X(paar) wählt die Sprache. KAMP.tick(dt) läuft je Bild aus main.js, G.tut=true hält die Gegner-KI an (ausser Kapitel mit ai:true). */
'use strict';
(()=>{
  Object.assign(EN,{'Kapitel {0}':'Chapter {0}','Geschafft':'Done','Verloren':'Lost','Spielzeit':'Time','Gegner besiegt':'Enemies defeated','Eigene Verluste':'Own losses','Und der Löffel?':'And the spoon?','Nächstes Kapitel':'Next chapter','Noch einmal':'Try again','Überspringen und weitererzählen':'Skip and carry on with the story','Kapitelauswahl':'Chapters','Klicken zum Weiterlesen':'Click to read on','Ende':'The end','Zurück':'Back','Der Löffelkrieg':'The Spoon War','Eine Kampagne in sieben Kapiteln und einem Besteckteil':'A campaign in seven chapters and one piece of cutlery','Noch nicht passiert':'Has not happened yet','Der Chronist verrät nichts. Schaff erst das Kapitel davor.':'The chronicler is not telling. Finish the previous chapter first.','Nebenziele':'Bonus goals','Noch einmal erzählen':'Tell it again','Kapitel beginnen':'Begin chapter','Der Löffelkrieg: Zehntausend Jahre Streit um ein Stück Besteck':'The Spoon War: ten thousand years of quarrel over a piece of cutlery','Die Chronik vermerkt':'The chronicle notes','Neu':'New','Kampagne':'Campaign'});
  const $$=id=>document.getElementById(id),X=a=>Array.isArray(a)?a[LANG==='en'?1:0]:a||'',KEY='ek-kamp';
  const st=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(_){return{}}},put=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(_){}};
  const done=i=>!!(st().d||{})[i],open_=i=>i===0||done(i-1)||(st().skip||{})[i-1],next=()=>{let i=0;while(i<KAP.length-1&&(done(i)||(st().skip||{})[i]))i++;return i},ROM=['I','II','III','IV','V','VI','VII'];
  /* ---------- Hilfen für die Kapitel (K) ---------- */
  const K={
    hq:t=>G.ents.find(e=>!e.dead&&e.kind==='bld'&&e.type==='hq'&&e.team===t),
    un:(t,ty)=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.team===t&&(!ty||(Array.isArray(ty)?ty.includes(e.type):e.type===ty))),
    army:t=>G.ents.filter(e=>!e.dead&&e.kind==='unit'&&e.team===t&&!UNITS[e.type].gather&&!UNITS[e.type].passive&&e.type!=='cart'&&!e.kamp),
    bl:(t,ty)=>G.ents.filter(e=>!e.dead&&e.kind==='bld'&&e.team===t&&(!ty||e.type===ty)),
    built:(t,ty)=>K.bl(t,ty).filter(e=>e.built).length,
    has:id=>{const e=G.byId.get(id);return!!e&&!e.dead},alive:l=>(l||[]).filter(K.has).length,
    era(ep,nat){G.epoch=[ep,ep];if(nat){G.nation=nat.slice();G.nfx=G.nation.map(nationFx)}applyLevels(0);applyLevels(1);for(const t of[0,1])for(const q of TECHS)if(q.ep<ep&&q.id!=='statfish')G.tech[t].add(q.id);techRefresh(0);techRefresh(1);for(const e of G.ents)if(e.kind==='animal'&&!e.dead&&ANIMALS[e.type].ext&&ep>=ANIMALS[e.type].ext)removeEnt(e)},
    res(o){for(const r in o)G.res[0][r]=o[r]},
    /* Weg zwischen zwei Punkten als dichte Punktliste, at(f) = Punkt bei Anteil f */
    way(a,b,naval){let p=null;for(let i=0;i<6;i++){G.t+=.5;G.pfBudget=12;p=navPath(a.x,a.y,b.x,b.y,90,naval||false);if(p&&!navPartial)break}p=[{x:a.x,y:a.y},...(p||[{x:b.x,y:b.y}])];const o=[];for(let i=1;i<p.length;i++){const d=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y),n=Math.max(1,Math.round(d/20));for(let k=0;k<n;k++)o.push({x:Math.round(p[i-1].x+(p[i].x-p[i-1].x)*k/n),y:Math.round(p[i-1].y+(p[i].y-p[i-1].y)*k/n)})}const e=p[p.length-1];o.push({x:Math.round(e.x),y:Math.round(e.y)});return o},
    at:(w,f)=>w[Math.max(0,Math.min(w.length-1,Math.round((w.length-1)*f)))],
    /* freier Bauplatz möglichst nah an (x,y) */
    spot(x,y,r,d0,anyT){for(let d=d0||0;d<620;d+=18)for(let k=0,n=Math.max(1,Math.round(d/9));k<n;k++){const a=k/n*6.283+d*.7,px=x+Math.cos(a)*d,py=y+Math.sin(a)*d;if(validSpot(px,py,r+4)&&navOpen(navCell(px+r+14,py)))return{x:px,y:py}}return null},
    bld(ty,t,x,y,o){o=o||{};const p=K.spot(x,y,BLDS[ty].r,o.d||0);if(!p)return null;const b=addBld(ty,t,p.x,p.y,true);b.done=true;if(o.spec){b.spec=o.spec}if(o.hp){b.maxHp=Math.round(b.maxHp*o.hp);b.hp=b.maxHp}G.solids=G.ents.filter(e=>e.kind!=='unit'&&e.kind!=='animal'&&!e.dead);return b},
    /* Gruppe aufstellen: {club:3,...}; hold = bleibt stehen, to = Angriffsmarsch */
    grp(t,x,y,o,opt){opt=opt||{};const l=[];let i=0;for(const ty in o)for(let n=0;n<o[ty];n++){const nv=UNITS[ty].naval;let px=x,py=y;for(let q=0;q<160;q++){const a=(i+q)*2.4,d=(nv?46:14)*Math.sqrt(i+q);px=x+Math.cos(a)*d;py=y+Math.sin(a)*d;if(navOpen(navCell(px,py),nv||false)&&(nv||q>110||terrAt(px,py)===2)){i+=q;break}}i++;const u=addUnit(ty,t,px,py);if(opt.hp){u.maxHp=Math.round(u.maxHp*opt.hp);u.hp=u.maxHp}if(opt.to)giveOrder(u,{t:'amove',x:opt.to.x,y:opt.to.y});l.push(u.id)}return l},
    drop(t,f){for(const e of G.ents)if(e.team===t&&!e.dead&&f(e))removeEnt(e)},
    m:n=>Math.max(1,Math.round(n*({leicht:.65,normal:1,schwer:1.35}[G.kamp.lv]||1))),
    crew(n,h){const w=K.un(0,'worker').length;K.grp(0,h.x+60,h.y+70,{worker:Math.max(0,n-w)});let i=0;for(const u of K.un(0,'worker')){const n=nearestNode(['food','wood','food','wood','stone'][i++%5],u.x,u.y,900,u);if(n)giveOrder(u,{t:'gather',tid:n.id})}},
    near:(p,r,l)=>(l||K.un(0)).some(u=>Math.hypot(u.x-p.x,u.y-p.y)<r),
    look(p,z){centerOn(p.x,p.y);if(z)cam.z=cam.tz=z},say:(l,o)=>say(l,o),X,
    /* Gedächtnis über Kapitel hinweg (Entscheidungen) */
    memo(k,v){const s=st();s.m=s.m||{};s.m[k]=v;put(s)},rem:k=>(st().m||{})[k],
    get v(){return G.kamp.v},get t(){return G.t-(G.kamp.st||0)}};
  /* ---------- Oberfläche im Spiel: Ziele links oben, Dialog unten, Wegweiser ---------- */
  let gp=null,dg=null,ar=[],Q=[],cur=null,typ=0,chk=0,sig='',barkT=0,on=false,pend=0;
  const fig=(w,ep)=>w+(NPC[w]&&NPC[w].im!==undefined?NPC[w].im:ep);/* Nebenfiguren haben nur ein Bild (im) */
  const face=(w,cls)=>`<img class="${cls||''}" alt="" src="images/figuren/${fig(w,Math.min(6,G&&G.kamp?KAP[G.kamp.c].ep:0))}.webp" onerror="this.style.visibility='hidden'">`;
  function build(){if(gp)return;const v=$$('view');gp=document.createElement('div');gp.id='kpG';v.appendChild(gp);dg=document.createElement('div');dg.id='kpD';dg.hidden=true;dg.innerHTML='<div class="kd-p"></div><div class="kd-t"><b></b><p></p><div class="kd-c"></div></div><button type="button" class="kd-n"></button>';v.appendChild(dg);dg.onclick=e=>{e.stopPropagation();adv()}}
  function clear(){VOX.stop();for(const e of[gp,dg,...ar])if(e)e.remove();gp=dg=null;ar=[];Q=[];cur=null;sig='';clearTimeout(pend);document.body.classList.remove('kp-cine')}
  /* Dialog: Liste aus {w:figur,x:text}; bark = Zwischenruf ohne Pause */
  function say(l,o){if(!l)return;l=Array.isArray(l)&&l.length&&(l[0].w||l[0].x)?l:[l];for(const s of l)Q.push({...s,bark:!!(o&&o.bark)});if(!cur)adv(true)}
  function adv(first){if(!on||!dg)return;if(!first&&cur&&typ<cur.txt.length){typ=cur.txt.length;return}if(!first&&cur&&cur.c&&!cur.got)return;const c=Q.shift();
    if(!c){const was=cur;cur=null;VOX.stop();dg.hidden=true;document.body.classList.remove('kp-cine');if(was&&!was.bark&&G&&!G.over)G.paused=false;return}
    if(!first&&c&&!c.bark)try{sfx('select')}catch(_){}
    cur={...c,txt:X(c.x)};typ=0;barkT=0;cur.len=VOX.say(c.w,c.x);dg.hidden=false;dg.className=cur.bark?'bark':'big';dg.classList.toggle('en',NPC[c.w]&&NPC[c.w].foe||false);document.body.classList.toggle('kp-cine',!cur.bark);
    if(!cur.bark){G.paused=true}else if(G.paused&&!menuOpen)G.paused=false;
    dg.querySelector('.kd-p').innerHTML=face(c.w);dg.querySelector('b').textContent=nameOf(c.w);dg.querySelector('p').textContent='';dg.querySelector('.kd-n').textContent=Q.length&&!Q[0].bark?'▸':'✓';choices()}
  /* Entscheidung: Eintrag mit c:[{x:Text, f(K,V) → weitere Zeilen, no(K) → gesperrt}], die Knöpfe erscheinen, sobald der Satz fertig ist */
  function choices(){const b=dg.querySelector('.kd-c');b.innerHTML='';dg.classList.toggle('wahl',!!cur.c);if(!cur.c)return;cur.c.forEach((o,i)=>{const k=document.createElement('button');k.type='button';k.className='kpb';k.disabled=!!(o.no&&o.no(K));k.innerHTML=`<kbd>${i+1}</kbd> <span></span>`;k.lastChild.textContent=X(o.x);k.onclick=e=>{e.stopPropagation();pick(i)};b.appendChild(k)})}
  function pick(i){const o=cur&&cur.c&&!cur.got&&cur.c[i];if(!o||(o.no&&o.no(K)))return false;cur.got=1;typ=cur.txt.length;try{const l=o.f(K,G.kamp.v);if(l)Q.unshift(...[].concat(l))}catch(e){console.error('Kampagne Wahl',e)}try{sfx('click')}catch(_){}adv();return true}
  const nameOf=w=>{const n=NPC[w];if(!n)return'';const e=G&&G.kamp?KAP[G.kamp.c].ep:0;return X(n.n[Math.min(e,n.n.length-1)])};
  /* Nebenauftrag c.side: {t,on(K,V) sichtbar,n|ok erfüllt,fail(K,V) verpasst,got(K,V) Belohnung,mark}; kp.sd[i] = 1 geschafft, 2 verpasst */
  const sOn=(g,i)=>{const d=(G.kamp.sd||[])[i];try{return!d&&(!g.on||g.on(K,G.kamp.v))}catch(_){return false}};
  function goalsHTML(){const kp=G.kamp,c=KAP[kp.c],s=c.steps[kp.s];if(!s)return'';const row=(g,i,b)=>{let n='',ok=false,bad=false;try{if(g.n){const[a,m]=g.n(K,kp.v);n=g.time?`${Math.floor(Math.max(0,m-a)/60)}:${String(Math.floor(Math.max(0,m-a)%60)).padStart(2,'0')}`:`${Math.min(a,m)|0}/${m}`;ok=a>=m}else ok=!b&&g.ok(K,kp.v);if(b){bad=!!kp.b[i];ok=false}}catch(_){}
      return `<li class="${ok?'ok':''}${bad?'bad':''}${b?' bo':''}"><i></i><span>${X(g.t)}</span>${n&&!bad?`<em>${n}</em>`:''}</li>`};
    return `<small>${tr('Kapitel {0}',ROM[kp.c])}</small><h3>${X(c.t)}</h3><ul>${s.goals.map((g,i)=>row(g,i)).join('')}${(c.side||[]).map((g,i)=>sOn(g,i)?row(g,i).replace('class="','class="si '):'').join('')}${(c.bonus||[]).map((g,i)=>row(g,i,1)).join('')}</ul>`}
  function arrows(){const s=KAP[G.kamp.c].steps[G.kamp.s];let l=[];try{l=s&&s.mark&&!cur?.w&&!EGO.on?s.mark(K,G.kamp.v)||[]:[]}catch(_){}try{if(!EGO.on)(KAP[G.kamp.c].side||[]).forEach((g,i)=>{if(g.mark&&sOn(g,i))for(const p of g.mark(K,G.kamp.v)||[])if(p)l=[...l,{...p,si:1}]})}catch(_){}if(cur&&!cur.bark)l=[];l=l.filter(Boolean).slice(0,6);
    while(ar.length<l.length){const d=document.createElement('div');d.className='kpA';d.innerHTML='<svg viewBox="0 0 40 40"><path d="M20 3l14 14-14 20L6 17z" fill="currentColor" stroke="#2a1605" stroke-width="2.500"/><path d="M20 9l8 8-8 12-8-12z" fill="#fff3cd" opacity=".85"/></svg>';$$('view').appendChild(d);ar.push(d)}
    const I=uiInsets();ar.forEach((d,i)=>{const p=l[i];if(!p||!R3.ok){d.style.opacity=0;return}const q=scr(p.x,p.y,p.z||60),x0=34,x1=VW-(I.r||0)-34,y0=(I.t||0)+34,y1=VH-(I.b||0)-34;let x=q.x,y=q.y;const off=!q.front||x<x0||x>x1||y<y0||y>y1;if(off){const cx=(x0+x1)/2,cy=(y0+y1)/2;let dx=x-cx,dy=y-cy;if(!q.front){dx=-dx;dy=Math.abs(dy)+200}const k=Math.min((x1-cx)/Math.max(1,Math.abs(dx)),(y1-cy)/Math.max(1,Math.abs(dy)));x=cx+dx*k;y=cy+dy*k}d.style.opacity=1;d.classList.toggle('off',off);d.classList.toggle('si',!!p.si);d.style.transform=`translate(${x-20}px,${y-(off?20:44)}px)`})}
  /* ---------- Ablauf ---------- */
  function enter(i){const kp=G.kamp,s=KAP[kp.c].steps[i];kp.s=i;kp.st=G.t;if(s.enter)s.enter(K,kp.v);if(s.say)say(typeof s.say==='function'?s.say(K,kp.v):s.say);sig='';if(i>0)try{sfx('built')}catch(_){}}
  function tick(dt){
    if(!on)return;if(!G||!G.kamp||NET.mp||document.body.classList.contains('mm')){leave();return}
    if(cur){const p=dg.querySelector('p');if(p.textContent.length<cur.txt.length){typ=Math.min(cur.txt.length,typ+dt*62);p.textContent=cur.txt.slice(0,typ|0)}dg.classList.toggle('fertig',typ>=cur.txt.length);if(typ<cur.txt.length);else if(cur.bark){barkT+=dt;if(barkT>Math.max(2.6+cur.txt.length*.035,cur.len?cur.len-cur.txt.length/62+.7:0))adv()}}
    arrows();if(G.paused||G.over)return;chk+=dt;if(chk<.2)return;const d=chk;chk=0;const kp=G.kamp,c=KAP[kp.c],s=c.steps[kp.s];
    try{if(c.tick)c.tick(K,kp.v,d);if(s.tick)s.tick(K,kp.v,d);(c.bonus||[]).forEach((b,i)=>{if(!kp.b[i]&&b.fail(K,kp.v))kp.b[i]=1});
      kp.sd=kp.sd||[];(c.side||[]).forEach((g,i)=>{if(!sOn(g,i))return;if(g.fail&&g.fail(K,kp.v)){kp.sd[i]=2;return}const ok=g.n?(q=>q[0]>=q[1])(g.n(K,kp.v)):g.ok(K,kp.v);if(ok){kp.sd[i]=1;try{sfx('built')}catch(_){}if(g.got)g.got(K,kp.v)}});
      const L=c.lose&&c.lose(K,kp.v);if(L){kp.why=L;G.over='lose';return}
      if(s.goals.every(g=>{if(g.n){const[a,m]=g.n(K,kp.v);return a>=m}return g.ok(K,kp.v)})){if(kp.s+1<c.steps.length)enter(kp.s+1);else{if(!kp.fin){kp.fin=1;say(c.win)}if(!cur&&!Q.length)G.over='win'}}}
    catch(e){if(!T.warn){T.warn=1;console.error('Kampagne',e)}}
    const h=goalsHTML();if(h!==sig){sig=h;gp.innerHTML=h}}
  function start(i){
    const c=KAP[i],o=$$('overlay');if(typeof MPV!=='undefined')MPV.stop();try{SND.init()}catch(_){}
    clear();STAGE.hide();document.body.classList.remove('mm');o.className='';o.innerHTML='';o.hidden=true;const lv=st().lv||'normal';
    newGame(c.ai?{leicht:'leicht',normal:'leicht',schwer:'normal'}[lv]:lv,false,{aiStyle:'balanced',water:1,mount:1,season:'summer',size:'M',...c.o});if(typeof ROOM!=='undefined'){ROOM.pkey=null;ROOM.fly=null}
    G.kamp={c:i,s:0,v:{},b:[],lv};G.tut=!c.ai;const h=K.hq(0);on=true;T.warn=0;
    try{c.setup(K,G.kamp.v,h,K.hq(1))}catch(e){console.error('Kampagne Aufbau',e)}
    G.solids=G.ents.filter(e=>e.kind!=='unit');specFx();recount();fogUpdate();if(typeof SND!=='undefined')SND.setEpoch(Math.min(c.ep,6));
    G.running=true;G.started=true;G.speed=1;centerOn(h.x,h.y+30);build();
    /* Kapitelkarte: Szene mit Titel */const alt=$$('kpT');if(alt)alt.remove();const t=document.createElement('div');t.id='kpT';const bg=['stein','burg','krieg'][c.sc||0];t.innerHTML=`<div class="kt-b"><img alt="" src="images/start/${bg}-himmel.webp"><img alt="" src="images/start/${bg}.webp"></div><small>${tr('Kapitel {0}',ROM[i])} · ${tr(EPOCHS[c.ep].name)}</small><h1>${X(c.t)}</h1><p>${X(c.b)}</p>`;$$('view').appendChild(t);G.paused=true;const go=()=>{clearTimeout(pend);if(!t.isConnected||t.classList.contains('weg'))return;t.classList.add('weg');setTimeout(()=>t.remove(),900);if(on&&G.kamp&&G.kamp.c===i){G.paused=false;enter(0)}};t.onclick=go;/* Zeit läuft erst, wenn die neue Karte zum ersten Mal gezeichnet ist */let fr=0;const wt=()=>{if(++fr>3)pend=setTimeout(go,3800);else requestAnimationFrame(wt)};requestAnimationFrame(wt);updateUI()}
  /* nach dem Laden eines Spielstands (savegame.js) */
  function resume(){clear();if(!G||!G.kamp){on=false;return}on=true;T.warn=0;G.tut=!KAP[G.kamp.c].ai;G.kamp.b=G.kamp.b||[];build()}
  function leave(){if(!on)return;on=false;clear();const t=$$('kpT');if(t)t.remove()}
  /* Schlussbild eines Kapitels (statt showEnd) */
  function end(){
    if(!on||!G.kamp)return false;G.overShown=true;G.running=false;const kp=G.kamp,c=KAP[kp.c],i=kp.c,win=G.over==='win',s=st();try{sfx(win?'win':'lose')}catch(_){}
    const bon=(c.bonus||[]).map((b,k)=>({t:X(b.t),ok:win&&!kp.b[k]})),sid=(c.side||[]).map((g,k)=>({t:X(g.t),ok:(kp.sd||[])[k]===1}));
    if(win){s.d=s.d||{};s.d[i]=Math.max(s.d[i]||0,1+bon.filter(b=>b.ok).length);put(s)}
    const m=Math.floor(G.t/60),se=String(Math.floor(G.t%60)).padStart(2,'0'),o=$$('overlay'),last=i===KAP.length-1,sp=(c.stat?c.stat(K,kp.v):[]);clear();on=false;
    o.hidden=false;o.className='kpe';o.innerHTML=`<div class="kpe-c ${win?'win':'lose'}"><img class="kpe-f" alt="" src="images/figuren/${win?'oda':'grimbart'}${c.ep}.webp" onerror="this.remove()"><small>${tr('Kapitel {0}',ROM[i])}</small><h1>${win?tr('Geschafft'):tr('Verloren')}</h1><p class="q">${win?X(c.end):X(kp.why)||X(c.fail)}</p>
      <dl><div><dt>${tr('Spielzeit')}</dt><dd>${m}:${se}</dd></div><div><dt>${tr('Gegner besiegt')}</dt><dd>${G.stats.lost[1]}</dd></div><div><dt>${tr('Eigene Verluste')}</dt><dd>${G.stats.lost[0]}</dd></div>${sp.map(q=>`<div><dt>${X(q[0])}</dt><dd>${q[1]}</dd></div>`).join('')}</dl>
      ${win&&bon.length?`<ul class="kpe-b">${[...bon,...sid].map(b=>`<li class="${b.ok?'ok':''}"><i></i>${b.t}</li>`).join('')}</ul>`:''}
      <div class="kpe-n">${win?(last?`<button class="kpb pri" data-a="epi">${tr('Und der Löffel?')}</button>`:`<button class="kpb pri" data-a="next">${tr('Nächstes Kapitel')}</button>`):`<button class="kpb pri" data-a="again">${tr('Noch einmal')}</button><button class="kpb" data-a="skip">${tr('Überspringen und weitererzählen')}</button>`}<button class="kpb" data-a="menu">${tr('Kapitelauswahl')}</button></div></div>`;
    VOX.say('ewald',win?c.end:c.fail);
    o.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{VOX.stop();try{sfx('click')}catch(_){}const a=b.dataset.a;if(a==='next')start(i+1);else if(a==='again')start(i);else if(a==='skip'){const q=st();q.skip=q.skip||{};q.skip[i]=1;put(q);if(last)epilog();else start(i+1)}else if(a==='epi')epilog();else{showStart();open(()=>showStart())}});return true}
  /* Abspann: der Chronist gesteht */
  function epilog(){const o=$$('overlay');let k=0;o.hidden=false;o.className='kpe epi';const s=st();s.fin=1;put(s);
    const show=()=>{const e=EPI[k];o.innerHTML=`<div class="kpe-e"><img alt="" src="images/figuren/${fig(e.w,e.ep===undefined?6:e.ep)}.webp" onerror="this.remove()"><p>${X(e.x)}</p><small>${k<EPI.length-1?tr('Klicken zum Weiterlesen'):tr('Ende')}</small></div>`;VOX.say(e.w,e.x)};show();o.onclick=()=>{if(++k>=EPI.length){o.onclick=null;VOX.stop();showStart();return}show()}}
  /* ---------- Kapitelauswahl ---------- */
  function open(back){
    const o=$$('overlay'),s=st();let i=next();o.hidden=false;o.className='mmv hmv kpv';STAGE.show();
    const draw=()=>{const c=KAP[i],ok=open_(i),d=(s.d||{})[i]||0,lv=s.lv||'normal';STAGE.go(c.sc);
      o.innerHTML=`<div class="kp"><header><button class="kpb" id="kpBack">${tr('Zurück')}</button><div><h1>${tr('Der Löffelkrieg')}</h1><p>${tr('Eine Kampagne in sieben Kapiteln und einem Besteckteil')}</p></div></header>
        <ol class="kp-l">${KAP.map((k,n)=>`<li><button data-k="${n}" class="${n===i?'sel':''} ${open_(n)?'':'lock'}"><b>${ROM[n]}</b><span><strong>${open_(n)?X(k.t):tr('Noch nicht passiert')}</strong><small>${tr(EPOCHS[k.ep].name)}</small></span><em>${done(n)?'★'.repeat((s.d||{})[n])+'☆'.repeat(Math.max(0,1+(k.bonus||[]).length-(s.d||{})[n])):''}</em></button></li>`).join('')}</ol>
        <section class="kp-s"><small>${tr('Kapitel {0}',ROM[i])} · ${tr(EPOCHS[c.ep].name)}</small><h2>${ok?X(c.t):tr('Noch nicht passiert')}</h2><p>${ok?X(c.x):tr('Der Chronist verrät nichts. Schaff erst das Kapitel davor.')}</p>
          <div class="kp-f">${['ewald','oda','grimbart'].map(w=>`<img alt="" src="images/figuren/${w}${c.ep}.webp" onerror="this.remove()">`).join('')}</div>
          ${ok&&c.bonus?`<h3>${tr('Nebenziele')}</h3><ul>${c.bonus.map(b=>`<li>${X(b.t)}</li>`).join('')}</ul>`:''}
          ${MEMO.filter(m=>m.c===i&&(s.m||{})[m.k]!==undefined).map(m=>`<p class="kp-m">${tr('Die Chronik vermerkt')}: ${X(m.v[s.m[m.k]])}</p>`).join('')}
          <div class="kp-g"><div class="seg">${[['leicht','Leicht'],['normal','Normal'],['schwer','Schwer']].map(l=>`<button data-lv="${l[0]}" aria-pressed="${lv===l[0]}">${tr(l[1])}</button>`).join('')}</div><button class="kpb pri" id="kpGo" ${ok?'':'disabled'}>${d?tr('Noch einmal erzählen'):tr('Kapitel beginnen')}</button></div></section></div>`;
      o.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{i=+b.dataset.k;try{sfx('select')}catch(_){}draw();if(open_(i))VOX.say('ewald',KAP[i].x);else VOX.stop()});o.querySelectorAll('[data-lv]').forEach(b=>b.onclick=()=>{s.lv=b.dataset.lv;put(s);draw()});
      $$('kpBack').onclick=()=>{VOX.stop();try{sfx('click')}catch(_){}(back||showStart)()};$$('kpGo').onclick=()=>{VOX.stop();try{sfx('horn')}catch(_){}start(i)}};draw();if(open_(i))VOX.say('ewald',KAP[i].x)}
  addEventListener('keydown',e=>{if(!on||!cur||cur.bark||menuOpen||/^(INPUT|TEXTAREA)$/.test((e.target&&e.target.tagName)||''))return;if(cur.c&&!cur.got&&typ>=cur.txt.length&&/^[1-9]$/.test(e.key)){e.preventDefault();e.stopImmediatePropagation();pick(e.key-1)}else if(e.key===' '||e.key==='Enter'){e.preventDefault();e.stopImmediatePropagation();adv()}else if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();/* überspringen, aber nie an einer Entscheidung vorbei */if(cur.c&&!cur.got){typ=cur.txt.length;return}const w=Q.findIndex(q=>q.c);Q=w<0?Q.filter(q=>q.bark):Q.slice(w);typ=1e9;cur.txt='';adv()}},true);
  const T={K,start,open,leave,tick,end,resume,epilog,adv,pick,get on(){return on},get cur(){return cur},get q(){return Q},menuText:()=>tr('Der Löffelkrieg: Zehntausend Jahre Streit um ein Stück Besteck'),badge:()=>{const n=KAP.filter((_,i)=>done(i)).length;return n?n+'/'+KAP.length:tr('Neu')}};
  window.KAMP=T;
  const oe=showEnd;window.showEnd=function(){if(G.kamp&&T.end())return;oe()};
})();
