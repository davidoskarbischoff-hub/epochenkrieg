/* Weltwunder: zweiter Weg zum Sieg. Ab dem Mittelalter baubar (BLDS.wonder), je Seite nur eines. Steht es fertig, läuft ein Countdown (HOLD Sekunden, b.wt am Gebäude).
   Hält es so lange, gewinnt sein Besitzer; fällt es, muss man neu bauen. Beide Seiten sehen das Weltwunder immer (shown, Minikarte), die KI greift es sofort an.
   Rechnen: WON.step (nur Gastgeber/Einzelspieler). Anzeige und Meldungen: WON.tick (auf beiden Seiten aus dem Gebäude abgeleitet, Feld wt im Mehrspieler-Stand). */
Object.assign(EN,{'Weltwunder':'World wonder','Hält es 8 Minuten, gewinnst du die Partie. Nur eines je Volk':'Hold it for 8 minutes and you win the game. One per nation',
  'Dein Volk hat bereits ein Weltwunder.':'Your people already have a world wonder.','Dein Weltwunder ist vollendet! Verteidige es {0} Minuten, dann gewinnst du.':'Your world wonder is complete! Defend it for {0} minutes to win.',
  'Der Gegner hat ein Weltwunder vollendet! Zerstöre es in {0} Minuten, sonst verlierst du.':'The enemy has completed a world wonder! Destroy it within {0} minutes or you lose.',
  'Der Gegner beginnt mit dem Bau eines Weltwunders!':'The enemy has started building a world wonder!','Das Weltwunder des Gegners ist gefallen!':'The enemy world wonder has fallen!','Dein Weltwunder ist gefallen!':'Your world wonder has fallen!',
  'Noch {0} Minute(n) bis das Weltwunder entscheidet!':'{0} minute(s) until the world wonder decides the game!','Dein Weltwunder hat die Zeiten überdauert':'Your world wonder stood the test of time','Das Weltwunder des Gegners hat die Zeiten überdauert':'The enemy world wonder stood the test of time',
  'Weltwunder vollendet':'World wonder completed','Der Gegner vollendet ein Weltwunder':'The enemy completes a world wonder',
  'ein Weltwunder bauen: hält es 8 Minuten, gewinnst du die Partie':'build a world wonder: hold it for 8 minutes and you win the game'});
const WON=(()=>{
  const HOLD=480;let el=null,S=null;
  const of=t=>G.ents.find(e=>e.type==='wonder'&&e.team===t&&!e.dead);
  function step(dt){if(G.over)return;for(const e of G.solids||[]){if(e.type!=='wonder'||e.dead||!e.built)continue;if(e.wt===undefined)e.wt=HOLD;e.wt=Math.max(0,e.wt-dt);if(e.wt<=0&&!G.over)G.over=e.team===0?'win':'lose'}}
  const byWonder=()=>{const t=G.over==='win'?0:1,w=of(t);return!!(w&&w.built&&w.wt!==undefined&&w.wt<1)};
  const mm=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
  /* ein paar Mal je Sekunde: Leiste oben, Meldungen */
  let last=0;function tick(){const now=performance.now();if(now-last<200)return;last=now;
    const on=G&&G.running&&!G.over&&!(typeof ROOM!=='undefined'&&ROOM.wide());if(!S||S.g!==G)S={g:G,st:[0,0],mn:[99,99],fresh:true};
    if(!on){if(el)el.hidden=true;return}
    const L=[];for(const t of[0,1]){const w=of(t),st=!w?0:w.built&&w.wt!==undefined?2:1;
      if(!S.fresh&&st!==S.st[t]){if(st===1&&t===1){toast(tr('Der Gegner beginnt mit dem Bau eines Weltwunders!'),'warn');sfx('horn')}
        if(st===2){const m=Math.round(HOLD/60);toast(tr(t?'Der Gegner hat ein Weltwunder vollendet! Zerstöre es in {0} Minuten, sonst verlierst du.':'Dein Weltwunder ist vollendet! Verteidige es {0} Minuten, dann gewinnst du.',m),t?'warn':'good');sfx(t?'horn':'win');LEG.log(t?'foe':'win',tr(t?'Der Gegner vollendet ein Weltwunder':'Weltwunder vollendet'))}
        if(st===0){toast(tr(t?'Das Weltwunder des Gegners ist gefallen!':'Dein Weltwunder ist gefallen!'),t?'good':'warn')}}
      if(st===2){const m=Math.ceil(w.wt/60);if(!S.fresh&&m<S.mn[t]&&(m===1||m===3)){toast(tr('Noch {0} Minute(n) bis das Weltwunder entscheidet!',m),t?'warn':'good')}S.mn[t]=m}else S.mn[t]=99;
      S.st[t]=st;if(w)L.push({t,w,st})}
    S.fresh=false;
    if(!L.length){if(el)el.hidden=true;return}
    if(!el){el=document.createElement('div');el.id='wonbar';document.getElementById('app').appendChild(el);el.addEventListener('click',e=>{const b=e.target.closest('[data-w]');if(b){const w=of(+b.dataset.w);if(w)centerOn(w.x,w.y)}})}
    el.hidden=false;const h=L.map(({t,w,st})=>`<button type="button" data-w="${t}" class="${t?'foe':'own'}"><i style="background:${TCL[t]}"></i><span>${tr('Weltwunder')}</span><b>${st===2?mm(w.wt):Math.round((w.prog||0)*100)+' %'}</b><em><u style="width:${st===2?(100-w.wt/HOLD*100).toFixed(1):Math.round((w.prog||0)*100)}%;background:${TCL[t]}"></u></em></button>`).join('');
    if(el._h!==h){el._h=h;el.innerHTML=h}}
  /* KI: baut ab dem Mittelalter ein Weltwunder, wenn Heer und Lager es hergeben; ein Weltwunder des Spielers ist sofort Angriffsziel */
  function ai(hq,army,r,ep){const a=G.ai,w=of(0);
    if(w){a.seen.set(w.id,{id:w.id,x:w.x,y:w.y,kind:'bld'});if(w.built&&army.length>=5&&!a.attack&&G.t>=(a.wonT||0)){a.attack=true;a.wonT=G.t+75;sfx('horn')}}
    if(diff!=='leicht'&&ep>=BLDS.wonder.ep&&!of(1)&&army.length>=8&&afford(1,BLDS.wonder.cost)&&G.t>=(a.wonB||0)){a.wonB=G.t+30;aiPlace('wonder',hq,130,330)}
    return w}
  return{HOLD,of,step,tick,ai,byWonder,mm}})();
