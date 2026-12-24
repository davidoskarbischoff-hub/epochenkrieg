/* Epochenkrieg – Spielsimulation: Start, Spielschritt, Einheiten-Zustände, Kampf, Ausbildung, Stufen, Technologien.
   (Teil des Spiels; alle game-Dateien teilen sich die globalen Namen, Ladereihenfolge siehe index.html.) */
'use strict';
/* ---------- game ---------- */
let mapSeed=0,mapFresh=false,mapKey='',curMap='coast';
function newGame(d,reuse,opts){cam.yaw=cam.tyaw=0;cam.pitch=cam.tpitch=1.14;
  opts=opts||{};startK=opts.size==='S'?.5:opts.size==='M'?.78:1;playF=opts.size==='S'?.62:opts.size==='M'?.84:.9;/* auch gross: schmales Randgebirge statt harter Kartenkante im Meer */if(!opts.mp)setTeamColors(OPT.colMe,OPT.colFoe);diff=d;if(opts.aiStyle)aiStyle=opts.aiStyle;const AS=aiStyle==='random'?AI_PICK[Math.floor(Math.random()*AI_PICK.length)]:aiStyle;if(opts.map)curMap=opts.map;else if(typeof window.__map==='string')curMap=window.__map;
  /* Karten-Regler (Wasser, Gebirge, Jahreszeit): gelten für diese Karte und bleiben bis zum nächsten Aufruf gemerkt */
  if(opts.water!==undefined)MOPT.water=Math.max(0,Math.min(2,opts.water|0));if(opts.mount!==undefined)MOPT.mount=Math.max(0,Math.min(2,opts.mount|0));if(opts.season!==undefined)MOPT.sel=opts.season;
  G={late:[],nation:[null,null],nfx:[nationFx(),nationFx()],t:0,ents:[],byId:new Map(),nid:1,res:[{food:200,wood:200,stone:100,iron:0,gold:0,oil:0},{food:200,wood:200,stone:100,iron:0,gold:0,oil:0}],epoch:[0,0],adv:[null,null],jobs:[[],[]],tech:[new Set(),new Set()],rs:[[],[]],tfx:[techFx(new Set()),techFx(new Set())],pop:[0,0],cap:[0,0],speed:1,paused:false,running:false,over:null,overShown:false,proj:[],fx:[],aiT:1,alertT:-99,ping:null,ev:[],alertT1:-99,mem:new Map(),ai:{style:AS,next:DIFF[d].first*AI_STYLES[AS].first,wave:DIFF[d].wave*AI_STYLES[AS].wave,ex:new Uint8Array(FW*FH),seen:new Map(),attack:false,towT:0,shipNext:200,exPt:null},stats:{lost:[0,0],trained:[0,0]}};
  G.bones=[];sel.clear();placing=null;armed=false;panelSig='';advisor.cur=null;advisor.ignore={};advisor.next=8;advisor.last=-9;if(typeof SND!=='undefined')SND.setEpoch(0);
  const want=opts.seed!==undefined?opts.seed:(typeof window.__seed==='number'?window.__seed:undefined),mkey=curMap+'|'+MOPT.water+MOPT.mount+MOPT.sel,keep=reuse&&mapFresh&&bg&&mapKey===mkey&&want===undefined,seed=keep?mapSeed:(want!==undefined?want:(Math.random()*1e9)|0);mapSeed=seed;mapFresh=true;mapKey=mkey;MOPT.season=seasonOf(MOPT.sel,seed);genTerrain(seed,curMap);navInit();genMap(seed);LEG.gen(seed);if(!keep)renderBg(seed);
  if(opts.flip)flipTeams();G.mp=!!opts.mp;if(G.mp)G.speed=opts.speed||1;
  G.sv={map:curMap,size:opts.size,seed,water:MOPT.water,mount:MOPT.mount,season:MOPT.sel,mv:MAPGEN_VER};/* für Spielstand speichern (savegame.js) */
  G.solids=G.ents.filter(e=>e.kind!=='unit');recount();fogReset();
  const hq=G.ents.find(e=>e.type==='hq'&&e.team===0);centerOn(hq.x+120,hq.y-80);
  $('pauseBtn').textContent=tr('Pause');$('speedBtn').textContent=tr('Tempo {0}×',1);
}
function recount(){G.pop=[0,0];G.cap=[0,0];const hbN=[0,0];for(const e of G.ents){if(e.dead)continue;if(e.kind==='bld'&&e.type==='harbor'&&e.built&&e.team>=0)e.sfOn=++hbN[e.team]<=STATFISH_MAX;if(e.kind==='unit'&&e.type!=='cart')G.pop[e.team]++;else if(e.kind==='bld'&&e.built&&BLDS[e.type].pop)G.cap[e.team]+=BLDS[e.type].pop}G.cap=G.cap.map((c,t)=>Math.min(POPMAX+(G.nfx?G.nfx[t].pop:0),c+(G.tfx?G.tfx[t].pop:0)+(G.nfx?G.nfx[t].pop:0)+SF(t).pop))}
function afford(t,c){return RES.every(r=>(G.res[t][r]||0)>=(c[r]||0))}
const SF0={gather:0,prod:0,pop:0,bgather:0,trade:0,gold:0};
const SF=t=>(G.sfx&&G.sfx[t])||SF0;
function specFx(){G.sfx=[{...SF0},{...SF0}];for(const b of G.ents){if(b.dead||b.kind!=='bld'||!b.built||b.team<0||!b.spec)continue;const f=G.sfx[b.team];if(b.type==='hq'&&b.spec==='eco'){f.gather+=.2;f.pop+=10}if(b.type==='hq'&&b.spec==='mil')f.prod+=.25;if(b.type==='harbor'&&b.spec==='fish')f.bgather+=.25;if(b.type==='market'&&b.spec==='trade')f.trade+=.25;if(b.type==='market'&&b.spec==='bank')f.gold+=1.5}}
function buildSpec(team,id,kind){if(NET.client&&team===0){NET.send({c:'tspec',id,kind});return true}const b=G.byId.get(id),sp=b&&BSPEC[b.type]&&BSPEC[b.type][kind];if(!b||b.dead||b.team!==team||!b.built||b.spec||!sp||(sp.ep||0)>G.epoch[team])return false;if(!pay(team,sp.cost))return false;b.spec=kind;if(b.type==='tower'&&kind==='def'){b.maxHp=Math.round(b.maxHp*1.5);b.hp=Math.round(b.hp*1.5)}if(b.type==='hq'){b.maxHp=Math.round(b.maxHp*1.2);b.hp=Math.round(b.hp*1.2)}specFx();recount();terrUpdate();sfx('built',b);return true}
const towerSpec=buildSpec;
function pay(t,c){if(!afford(t,c))return false;RES.forEach(r=>G.res[t][r]-=c[r]||0);return true}
/* Abreißen: eigenes Gebäude (nicht Hauptlager) entfernen; fertig = 50 % der Kosten zurück, unfertig = alles zurück */
function demolish(team,id){if(NET.client&&team===0){NET.send({c:'demo',id});return true}const b=G.byId.get(id);if(!b||b.dead||b.kind!=='bld'||b.team!==team||b.type==='hq')return false;
  const k=b.built?.5:1,c={};for(const r in BLDS[b.type].cost)c[r]=Math.round(BLDS[b.type].cost[r]*k);for(const r in b.st||{})c[r]=(c[r]||0)+Math.floor(b.st[r]);refund(team,c);kill(b);return true}
function refund(t,c){RES.forEach(r=>G.res[t][r]+=c[r]||0)}
function missing(t,c){const m=RES.filter(r=>(G.res[t][r]||0)<(c[r]||0)).map(r=>rn(r));return tr('Nicht genug {0}',m.join(tr(' und ')))}

/* Tiere je Zeitalter: Mammut und Säbelzahntiger sterben aus, sobald jemand die Eisenzeit erreicht; Wölfe, Bären und Tiger kommen erst später ins Land */
/* Arbeiter helfen von selbst: beschädigte (vor allem brennende) Gebäude werden repariert, solange kein Feind in der Nähe ist */
function autoRepair(){
  for(const b of G.ents){if(b.dead||b.kind!=='bld'||!b.built||b.hp>=b.maxHp*.8)continue;
    if(G.ents.some(e=>!e.dead&&e.kind==='unit'&&e.team!==b.team&&e.team>=0&&Math.hypot(e.x-b.x,e.y-b.y)<170))continue;
    const have=G.ents.filter(w=>!w.dead&&w.team===b.team&&w.state==='build'&&w.tid===b.id&&w.rep).length;if(have>=(b.hp<b.maxHp*.5?3:1))continue;
    let bw=null,bd=330;for(const w of G.ents){if(w.dead||w.team!==b.team||w.type!=='worker'||w.upj||w.state==='build'||w.state==='attack')continue;const d=Math.hypot(w.x-b.x,w.y-b.y);if(d<bd&&(w.state==='idle'||b.hp<b.maxHp*.5||w.carry<=0)){bd=d;bw=w}}
    if(bw){if(bw.state==='gather'&&bw.tid)bw.prev={tid:bw.tid,rtype:bw.rtype};bw.state='build';bw.tid=b.id;bw.rep=true;bw.pf=null}}}
/* Truppen im Leerlauf stehen vorn: eine Linie vor dem am weitesten vorgeschobenen Arbeiter, Richtung Gegner. Befehle des Spielers (u.manual) bleiben unangetastet. */
function frontLine(){
  if(G.mp)return;const hq=G.ents.find(e=>e.type==='hq'&&e.team===0&&!e.dead);if(!hq)return;
  const ang=Math.atan2(H/2-hq.y,W/2-hq.x),dx=Math.cos(ang),dy=Math.sin(ang);let D=150;
  for(const e of G.ents){if(e.dead||e.team!==0||!(e.type==='worker'||(e.kind==='bld'&&e.built)))continue;D=Math.max(D,(e.x-hq.x)*dx+(e.y-hq.y)*dy+(e.kind==='bld'?90:70))}
  D=Math.min(D,760);const us=G.ents.filter(u=>!u.dead&&u.team===0&&u.kind==='unit'&&u.state==='idle'&&!u.inm&&!u.manual&&!u.upj&&!(u.q&&u.q.length)&&!UNITS[u.type].gather&&!UNITS[u.type].passive&&!UNITS[u.type].naval&&u.type!=='scout');
  us.forEach((u,i)=>{const row=Math.floor(i/8),col=i%8-3.5,sx=hq.x+dx*(D-row*26)-dy*col*30,sy=hq.y+dy*(D-row*26)+dx*col*30;
    if(Math.hypot(u.x-sx,u.y-sy)>70&&validSpot(sx,sy,u.r)){u.state='move';u.dest={x:sx,y:sy};u.amove=null;u.pf=null}})}
/* Truppen denken mit (E3): Truppen im Leerlauf (kein Spielerbefehl) schützen die Arbeiter vor gefährlichen Wildtieren in der Nähe von Arbeitern und Wirtschaftsgebäuden
   (kleine Gruppe, nur wenn sie klar stärker ist, kurze Leine) und machen ab und zu einen Rundgang. Nur Einzelspieler, abschaltbar im Menü. */
let guardOn=true;try{guardOn=localStorage.getItem('ek-guard')!=='0'}catch(_){}
const GUARD_R=300,GUARD_LEASH=520,GUARD_MAX=8;
const isFighter=u=>{const d=UNITS[u.type];return !d.passive&&!d.gather&&!d.naval&&!d.air&&!d.siege&&u.type!=='scout'&&d.atk>0};
function guardTick(){
  if(G.mp||!guardOn||G.t<30)return;
  const mine=G.ents.filter(e=>!e.dead&&e.team===0);
  for(const u of mine)if(u.gd&&u.state!=='attack')u.gd=null;
  let free=mine.filter(u=>u.kind==='unit'&&u.state==='idle'&&!u.manual&&!u.upj&&!u.gd&&!(u.q&&u.q.length)&&u.hp>=u.maxHp*.5&&isFighter(u));
  const zone=mine.filter(e=>(e.kind==='unit'&&e.type==='worker'&&!e.inm)||(e.kind==='bld'&&e.built&&(BLDS[e.type].drop||e.type==='mine'||e.type==='farm')));
  if(free.length&&zone.length){
    const engaged=new Set(mine.filter(u=>u.gd).map(u=>u.gd.tid));
    for(const a of G.ents){if(!free.length)break;
      if(a.dead||a.kind!=='animal'||a.type==='croc'||engaged.has(a.id)||!shown(a))continue;
      const ad=ANIMALS[a.type];if(!ad.atk)continue;
      if(!(ad.agg>=110||(a.state==='chase'&&get(a.tid)&&get(a.tid).team===0)))continue;/* friedliche Tiere und Dinos nur, wenn sie wirklich jagen */
      if(!zone.some(z=>Math.hypot(z.x-a.x,z.y-a.y)<(z.kind==='unit'?GUARD_R:GUARD_R-40)))continue;
      let hp=a.hp,dps=ad.atk/ad.cd;if(ad.pack)for(const o of G.ents)if(o!==a&&!o.dead&&o.kind==='animal'&&o.type===a.type&&Math.hypot(o.x-a.x,o.y-a.y)<240){hp+=o.hp;dps+=ad.atk/ad.cd}
      const near=free.filter(u=>Math.hypot(u.x-a.x,u.y-a.y)<700).sort((p,q)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(q.x-a.x,q.y-a.y));
      const pick=[];let uh=0,ud=0;
      for(const u of near){if(pick.length>=GUARD_MAX)break;pick.push(u);uh+=u.hp;ud+=UNITS[u.type].atk/UNITS[u.type].cd;if(uh*ud>=hp*dps*1.6)break}
      if(!pick.length||uh*ud<hp*dps*1.3)continue;/* klar unterlegen: nicht blind angreifen */
      for(const u of pick){u.tid=a.id;u.state='attack';u.pf=null;u.gd={x:u.x,y:u.y,until:G.t+60,tid:a.id}}
      free=free.filter(u=>!pick.includes(u));engaged.add(a.id)}}
  /* Rundgang: höchstens zwei Truppen gleichzeitig schlendern zu einem Ort bei Arbeitern/Wirtschaftsgebäuden, danach holt sie die Frontlinie zurück */
  if(G.t<60||!zone.length)return;let walking=mine.filter(u=>u.pat&&u.state==='move').length;
  for(const u of free){if(walking>=2)break;if(u.pt===undefined)u.pt=G.t+15+Math.random()*50;if(G.t<u.pt)continue;
    u.pt=G.t+45+Math.random()*60;const z=zone[Math.floor(Math.random()*zone.length)];
    for(let k=0;k<6;k++){const an=Math.random()*6.283,d=40+Math.random()*110,x=z.x+Math.cos(an)*d,y=z.y+Math.sin(an)*d;
      if(validSpot(x,y,u.r)&&navDyn[navCell(x,y)]===0&&Math.hypot(x-u.x,y-u.y)<420){u.state='move';u.dest={x,y};u.amove=null;u.pf=null;u.pat=true;walking++;break}}}}
/* Arbeiter denken mit: bauen selbst ein Lager, wenn Sammler weit vom nächsten Abgabegebäude arbeiten, und einen Wachturm neben weit vorgeschobene Lager/Minen (nur mit Vorrat in der Kasse, abschaltbar im Menü) */
let autoBuildOn=false;try{autoBuildOn=localStorage.getItem('ek-autobuild2')==='1'}catch(_){}
function autoExpand(){
  if(G.mp||!autoBuildOn||G.t<45)return;const R=G.res[0],mine=G.ents.filter(e=>!e.dead&&e.team===0);
  const hq=mine.find(e=>e.type==='hq');if(!hq||mine.some(b=>b.kind==='bld'&&!b.built&&(b.type==='store'||b.type==='tower')))return;
  const spot=(type,cx,cy,d0,d1)=>{for(let d=d0;d<=d1;d+=12)for(let k=0;k<16;k++){const a=k*.3927+d*.07,x=cx+Math.cos(a)*d,y=cy+Math.sin(a)*d;if(!placeBlock(type,x,y))return{x,y}}return null};
  const put=(type,sp,helpers)=>{if(!pay(0,BLDS[type].cost))return false;const b=addBld(type,0,sp.x,sp.y,false);helpers.forEach(w=>{if(w.state==='gather'&&w.tid)w.prev={tid:w.tid,rtype:w.rtype};w.state='build';w.tid=b.id;w.rep=false;w.pf=null});return true};
  const drops=mine.filter(b=>b.kind==='bld'&&b.built&&BLDS[b.type].drop);
  if(G.t>(G.autoStoreT||0)&&R.wood>=BLDS.store.cost.wood+70){
    const far=mine.filter(w=>w.type==='worker'&&w.state==='gather'&&w.tid&&!w.upj).map(w=>({w,n:get(w.tid)})).filter(o=>o.n&&!o.n.sea&&drops.length&&Math.min(...drops.map(d=>Math.hypot(d.x-o.n.x,d.y-o.n.y)))>200);
    if(far.length>=3){const cx=far.reduce((s,o)=>s+o.n.x,0)/far.length,cy=far.reduce((s,o)=>s+o.n.y,0)/far.length,sp=spot('store',cx,cy,28,120);
      G.autoStoreT=G.t+40;if(sp&&put('store',sp,far.slice(0,2).map(o=>o.w)))toast(tr('Deine Arbeiter bauen ein Lager bei den weit entfernten Vorkommen.'),'good')}}
  if(G.t>(G.autoTowerT||0)&&R.wood>=BLDS.tower.cost.wood+80&&R.stone>=BLDS.tower.cost.stone+60){
    const ang=Math.atan2(H/2-hq.y,W/2-hq.x),dx=Math.cos(ang),dy=Math.sin(ang);
    const out=mine.filter(b=>b.kind==='bld'&&b.built&&(b.type==='store'||b.type==='mine'||b.type==='harbor')&&(b.x-hq.x)*dx+(b.y-hq.y)*dy>320&&!mine.some(t=>t.kind==='bld'&&(t.type==='tower'||t.type==='castle')&&Math.hypot(t.x-b.x,t.y-b.y)<300));
    if(out.length){const b=out[0];let sp=spot('tower',b.x+dx*40,b.y+dy*40,30,110);if(sp&&mine.some(t=>(t.type==='tower'||t.type==='castle')&&Math.hypot(t.x-sp.x,t.y-sp.y)<300))sp=null;/* Türme nicht dicht nebeneinander */G.autoTowerT=G.t+60;
      if(sp){let w=null,bd=1e9;for(const u of mine)if(u.type==='worker'&&!u.upj&&u.state!=='build'){const d=Math.hypot(u.x-b.x,u.y-b.y);if(d<bd){bd=d;w=u}}
        if(w&&put('tower',sp,[w]))toast(tr('Ein Arbeiter baut einen Wachturm zur Sicherung des vorgeschobenen Lagers.'),'good')}}}}
/* Heiler heilen verbündete Truppen in der Nähe */
/* Heiler (E4 abgeschwächt): jeder Heiler versorgt höchstens HEAL_N der am schwersten Verletzten in 95 px (nicht mehr alle), im Kampf (Treffer in den letzten 4 s) nur zu 40 %,
   mehrere Heiler addieren sich nicht voll: stärkster Wert plus 25 % der übrigen. Heiler heilen sich nicht selbst, andere Heiler zur Hälfte. */
const HEAL_N=3,HEAL_COMBAT=.4,HEAL_STACK=.25;
function healAura(){const got=new Map();
  for(const h of G.ents){if(h.dead||h.kind!=='unit'||h.type!=='healer'||h.upj)continue;const hv=UNITS.healer.heal*.5*(h.rage>G.t?RAGE.dmg:1);
    const c=[];for(const u of G.ents){if(u.dead||u===h||u.team!==h.team||u.kind!=='unit'||u.hp>=u.maxHp||Math.hypot(u.x-h.x,u.y-h.y)>95)continue;c.push(u)}
    c.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp);
    for(const u of c.slice(0,HEAL_N)){h.healT=G.t;const v=hv*(u.type==='healer'?.5:1)*(1+u.maxHp/400)*(G.t-(u.lh||-99)<4?HEAL_COMBAT:1);(got.get(u)||got.set(u,[]).get(u)).push(v)}}
  for(const [u,l] of got){l.sort((a,b)=>b-a);let v=l[0];for(let k=1;k<l.length;k++)v+=l[k]*HEAL_STACK;u.hp=Math.min(u.maxHp,u.hp+v)}}
/* Kampfrausch: kurzzeitig mehr Schaden und Tempo für alle gewählten Truppen */
function useRage(team,ids){let n=0;for(const id of ids){const u=G.byId.get(id);if(!u||u.dead||u.team!==team||u.kind!=='unit'||UNITS[u.type].passive||UNITS[u.type].naval||u.upj)continue;if((u.rageCd||0)>G.t)continue;u.rage=G.t+RAGE.dur;u.rageCd=G.t+RAGE.cd;n++}if(n&&team===0)sfx(n>4?'charge':'yell');return n}
/* Angefangene Gebäude ohne Bauarbeiter bekommen einen: Arbeiter, der gerade nichts Wichtiges trägt, hilft beim Fertigbauen */
function autoFinish(){
  if(G.mp||!(autoBuildOn||(typeof advisor!=="undefined"&&advisor.auto)))return;
  for(const b of G.ents){if(b.dead||b.kind!=='bld'||b.built||b.team!==0)continue;
    if(G.ents.some(w=>!w.dead&&w.team===0&&w.state==='build'&&w.tid===b.id))continue;
    let bw=null,bd=1e9;for(const w of G.ents){if(w.dead||w.team!==0||w.type!=='worker'||w.upj||w.state==='build'||w.state==='attack')continue;const d=Math.hypot(w.x-b.x,w.y-b.y)+(w.state==='idle'?0:(w.carry>3?400:120));if(d<bd){bd=d;bw=w}}
    if(bw){if(bw.state==='gather'&&bw.tid)bw.prev={tid:bw.tid,rtype:bw.rtype};bw.state='build';bw.tid=b.id;bw.rep=false;bw.pf=null}}}
function eraAnimals(){const me=Math.max(G.epoch[0],G.epoch[1]);
  if(me>=1)for(const e of G.ents)if(e.kind==='animal'&&!e.dead&&ANIMALS[e.type].ext&&me>=ANIMALS[e.type].ext){(G.bones||(G.bones=[])).push([e.type,Math.round(e.x),Math.round(e.y),Math.round(e.fa*100)/100,Math.round(G.t)]);e.hp=0;e.dead=true;navStampSafe(e)}
  if(G.late.length)G.late=G.late.filter(p=>{if(me<ANIMALS[p.type].from)return true;addAnimal(p.type,p.x,p.y);return false})}
function step(dt){
  if(!G.mp||!NET.client){G.healT=(G.healT||0)-dt;if(G.healT<=0){G.healT=.5;healAura()}}
  if(!G.mp||!NET.client){LEG.step(dt);WON.step(dt)}
  if(!G.mp||!NET.client){G.eraT=(G.eraT||0)-dt;if(G.eraT<=0){G.eraT=2;eraAnimals();wallPosts();mineCarts();specFx();autoRepair();frontLine();guardTick();autoExpand();autoFinish()}}
  G.t+=dt;G.pfBudget=12;G.load={};if(!G.mp||!NET.client){for(const t of[0,1]){const gg=SF(t).gold;if(gg)G.res[t].gold=(G.res[t].gold||0)+gg*dt}}
  for(const e of G.ents)if(e.kind==='unit'&&!e.dead&&e.state==='gather'&&e.tid)G.load[e.tid]=(G.load[e.tid]||0)+1;
  for(const e of G.ents)if(e.regen&&e.amount<e.maxAmt&&!e.dead)e.amount=Math.min(e.maxAmt,e.amount+e.regen*dt);
  G.rcT=(G.rcT||0)-dt;if(G.rcT<=0||!G.solids){G.rcT=.2;G.solids=G.ents.filter(e=>e.kind!=='unit'&&e.kind!=='animal'&&!e.dead);recount()}
  for(const e of G.ents){if(e.dead||e.upj)continue;if(e.kind==='unit')updUnit(e,dt);else if(e.kind==='bld')updBld(e,dt);else if(e.kind==='animal')updAnimal(e,dt)}
  for(let t=0;t<2;t++){const js=G.jobs[t];if(!js.length)continue;for(const j of js){j.t+=dt;if(j.t>=j.time){j.done=true;for(const id of j.ids){const e=G.byId.get(id);if(e&&!e.dead){e.upj=null;levelUp(e,j.to)}}if(t===0){panelSig='';infoCache='';sfx('epoch');toast(tr('Upgrade fertig: {0}',j.label),'good')}}}G.jobs[t]=js.filter(j=>!j.done)}
  G.rs=[[],[]];for(const b of G.ents)if(b.kind==='bld'&&!b.dead&&b.team>=0&&b.queue)b.queue.forEach((q,k)=>{if(q.tech)G.rs[b.team].push({id:q.tech,t:q.t,time:TECH[q.tech].time,q:k>0,b:b.id})}); /* Ansicht der laufenden/wartenden Forschung */
  for(let t=0;t<2;t++){const a=G.adv[t];if(!a)continue;a.t+=dt;if(a.t>=a.time){G.epoch[t]++;G.adv[t]=null;panelSig='';if(t===1&&!G.mp){applyLevels(1);grantAiTechs(1)}if(t===0){sfx('epoch');if(typeof SND!=='undefined')SND.setEpoch(G.epoch[0])}if(t===0)toast(tr('{0} erreicht! Neue Einheiten und Gebäude verfügbar.',tr(EPOCHS[G.epoch[0]].name)),'good');else toast(tr('Der Gegner hat die {0} erreicht.',tr(EPOCHS[G.epoch[1]].name)),'warn')}}
  for(const p of G.proj){if(p.free){const dx=p.tx-p.x,dy=p.ty-p.y,d=Math.hypot(dx,dy),s=380*dt;p.a=Math.atan2(dy,dx);if(d<=s){const src=get(p.src);let h=null,hd=22;for(const o of G.ents){if(o.dead||o.inm||o.team===(src?src.team:0)||(o.kind!=='unit'&&o.kind!=='animal'&&o.kind!=='bld')||(o.team<0&&o.kind!=='animal'))continue;const q=Math.hypot(o.x-p.tx,o.y-p.ty)-(o.r||8)*.5;if(q<hd){hd=q;h=o}}if(h)damage(h,p.dmg,src);p.dead=true}else{p.x+=dx/d*s;p.y+=dy/d*s}continue}const t=get(p.tid);if(!t){p.dead=true;continue}const dx=t.x-p.x,dy=t.y-p.y,d=Math.hypot(dx,dy),s=380*dt;p.a=Math.atan2(dy,dx);if(d<=s+t.r*.5){damage(t,p.dmg,get(p.src));if(p.sp){for(const o of G.ents)if(o!==t&&!o.dead&&o.kind==='unit'&&o.team===t.team&&Math.hypot(o.x-t.x,o.y-t.y)<p.sp)damage(o,p.dmg*.5,get(p.src))}p.dead=true}else{p.x+=dx/d*s;p.y+=dy/d*s}}
  G.proj=G.proj.filter(p=>!p.dead);
  separate();
  fogT+=dt;if(fogT>=.2){fogT=0;fogUpdate()}
  G.ents=G.ents.filter(e=>{if(e.dead){G.byId.delete(e.id);return false}return true});
  if(!G.mp&&!G.tut){G.aiT+=dt;if(G.aiT>=1){G.aiT=0;aiTick()}}
  G.fx=G.fx.filter(f=>G.t-f.t<.7);
}

function moveToward(u,tx,ty,dt,ignore){
  const ud=UNITS[u.type],naval=ud.naval?true:u.type==='cart'?'dry':false;
  let dx=tx-u.x,dy=ty-u.y;const d=Math.hypot(dx,dy);if(d<1.5)return true;
  if(ud.air){const st=Math.min(d,ud.spd*dt);u.x+=dx/d*st;u.y+=dy/d*st;u.fa=Math.atan2(dy,dx);u.mvT=G.t;return d-st<1.5}
  const fxt=G.tfx[u.team],spd=ud.spd*(ud.naval?1:MOVE_K)*dt*(1+(ud.naval?fxt.bspeed:ud.gather?fxt.wspeed:0))*(u.rage>G.t?RAGE.spd:1)*(u.spk||1),step=Math.min(d,spd);
  // Festhängen erkennen: kaum Bewegung über längere Zeit -> kurz seitlich ausweichen und einen anderen Weg suchen
  const mv=u.lx===undefined?99:Math.hypot(u.x-u.lx,u.y-u.ly);u.lx=u.x;u.ly=u.y;
  if(mv<spd*.25)u.stk=(u.stk||0)+dt;else u.stk=Math.max(0,(u.stk||0)-dt*1.5);
  if(u.stk>1.6){u.stk=0;u.pf=null;u.seed=(u.seed||0)+1+(u.id%13);u.side={a:Math.random()<.5?1:-1,t:.9}}
  if(u.side&&u.side.t>0){u.side.t-=dt;const nx=-dy/d*u.side.a,ny=dx/d*u.side.a,m=Math.hypot(dx/d*.35+nx,dy/d*.35+ny);const sx=(dx/d*.35+nx)/m,sy=(dy/d*.35+ny)/m;
    const px=u.x+sx*step,py=u.y+sy*step;if(terrOk(px,py,naval)){u.x=px;u.y=py;u.mvT=G.t;u.fa=Math.atan2(sy,sx)}return false}
  const tgt=ignore?get(ignore):null,stopR=tgt?tgt.r+u.r+6:8;
  let wx=tx,wy=ty;
  if(d>26&&!navLos(u.x,u.y,tx,ty,naval,Math.max(0,d-stopR))){
    let pf=u.pf;
    if(!pf||Math.hypot(pf.tx-tx,pf.ty-ty)>28||(pf.fail&&G.t-pf.t>1.2)){
      if(G.pfBudget>0&&(!pf||G.t-pf.t>.35)){G.pfBudget--;const path=navPath(u.x,u.y,tx,ty,stopR,naval,u.seed||0);u.pf=pf={tx,ty,path,i:0,t:G.t,fail:!(path&&path.length),unr:navPartial===2}}}
    if(pf&&pf.fail)return true; // kein Weg: aufgeben (Aufrufer sieht u.pf.fail)
    if(pf&&pf.path){
      while(pf.i<pf.path.length-1&&Math.hypot(pf.path[pf.i].x-u.x,pf.path[pf.i].y-u.y)<9)pf.i++;
      while(pf.i<pf.path.length-1&&navLos(u.x,u.y,pf.path[pf.i+1].x,pf.path[pf.i+1].y,naval))pf.i++;
      wx=pf.path[pf.i].x;wy=pf.path[pf.i].y;
      if(pf.unr&&pf.i===pf.path.length-1&&Math.hypot(wx-u.x,wy-u.y)<9){pf.fail=true;return true} /* Ziel unerreichbar (z. B. hinter geschlossener Mauer): am nächstgelegenen Punkt aufgeben, statt alle 0,35 s neu zu suchen */
      if(G.t-pf.t>.35&&((pf.i===pf.path.length-1&&Math.hypot(wx-u.x,wy-u.y)<9)||!navLos(u.x,u.y,wx,wy,naval)))u.pf=null} /* Wegende erreicht, Ziel aber noch nicht in Sicht (Teilweg), oder abgedrängt und Wegpunkt nicht mehr frei erreichbar: neu suchen statt stehen bleiben */
  }else u.pf=null;
  let ex=wx-u.x,ey=wy-u.y;const ed=Math.hypot(ex,ey);if(ed<.01)return d<=step;
  const st=Math.min(ed,spd);ex/=ed;ey/=ed;
  const nx=u.x+ex*st,ny=u.y+ey*st;
  if(terrOk(nx,ny,naval)){u.x=nx;u.y=ny;u.mvT=G.t}
  else for(const a of[.6,-.6,1.2,-1.2]){const c=Math.cos(a),sn=Math.sin(a),mx=ex*c-ey*sn,my=ex*sn+ey*c; /* am Ufer/Fels entlanggleiten statt stehen bleiben */
    if(terrOk(u.x+mx*st,u.y+my*st,naval)){u.x+=mx*st;u.y+=my*st;u.mvT=G.t;break}}
  u.fa=Math.atan2(ey,ex);return d<=step;
}
/* Eisen und Gold lassen sich nur abbauen, wenn eine eigene, fertige Mine in der Nähe steht */
function minedBy(team,n){if(!MINE_RT[n.rt]||team<0)return true;for(const b of G.ents)if(b.kind==='bld'&&b.type===MINE_RT[n.rt]&&b.built&&!b.dead&&b.team===team&&Math.hypot(b.x-n.x,b.y-n.y)<MINE_RNG)return true;return false}
/* Fischen vom Ufer (Davids Entscheidung): Arbeiter dürfen einen kleinen Fischschwarm (ohne Stufen-Bedingung) nutzen, wenn trockenes Land höchstens SHORE_R px vom Schwarm-Mittelpunkt entfernt ist; shoreOf liefert den Angelplatz (gemerkt am Knoten) */
const SHORE_R=60,SHORE_RATE=.5;
function shoreOf(n){if(!n||!n.sea||NODES[n.type].lvl!==undefined)return null;if(n._sh&&n._sh.x0===n.x&&n._sh.y0===n.y)return n._sh.p;let p=null,bd=SHORE_R;
  for(let dy=-SHORE_R;dy<=SHORE_R;dy+=5)for(let dx=-SHORE_R;dx<=SHORE_R;dx+=5){const d=Math.hypot(dx,dy);if(d<bd&&terrOk(n.x+dx,n.y+dy,'dry')){bd=d;p={x:n.x+dx,y:n.y+dy}}}
  if(p){const d=Math.hypot(p.x-n.x,p.y-n.y)||1;p={x:p.x+(p.x-n.x)/d*6,y:p.y+(p.y-n.y)/d*6};if(!terrOk(p.x,p.y,'dry'))p={x:n.x+(p.x-n.x)*(d)/(d+6),y:n.y+(p.y-n.y)*d/(d+6)}}/* einen Schritt landeinwärts */
  n._sh={x0:n.x,y0:n.y,p};return p}
const seaOk=(u,e,naval)=>naval?!!e.sea:(!e.sea||(!!u&&!!UNITS[u.type].gather&&!!shoreOf(e)&&!(AI_NOSHORE&&u.team===1&&diff!=='leicht')/* M3: KI-Arbeiter fischen nicht vom Ufer, dafür gibt es Fischerboote */));
function nearestNode(rt,x,y,max,u,free){const naval=!!(u&&UNITS[u.type].naval);let best=null,bd=max;for(const e of G.solids){if(e.kind!=='node'||e.dead||(rt&&e.rt!==rt)||!seaOk(u,e,naval)||(e.regen&&e.amount<30))continue;if(u&&MINE_RT[e.rt]==='mine'&&!UNITS[u.type].naval&&!mineOf(u.team,e))continue;if(u&&!minedBy(u.team,e))continue;if(u&&!canGather(u,e))continue;/* Boote: keine Delfine/Wale ansteuern, die sie noch nicht fangen dürfen */if(u&&!nodeEpochOk(e,u.team))continue;/* Zeitalter: nichts ansteuern, was es für dieses Team noch nicht gibt */if(u&&u.team===0&&!G.mp&&!nodeKnown(e))continue;if(u&&u.bad&&u.bad[e.id]&&G.t-u.bad[e.id]<40)continue;if(naval&&G.nbad){const nb=G.nbad[u.team+':'+e.id];if(nb&&G.t-nb.t<nb.p)continue}/* Boote: unerreichbarer Schwarm ist für das ganze Team gesperrt (Pause verdoppelt sich: 60, 120 … max. 480 s), spart Wegsuchen */if(free&&(G.load[e.id]||0)>=NODES[e.type].cap)continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd&&(e.type!=='tree'||nodeOpen(e))){bd=d;best=e}}return best}
/* Standplatz am Baum/Strauch: jeder Arbeiter bekommt eine eigene Seite (nach u.id), bevorzugt zur Abgabestelle hin; so hängen sie nicht dicht an dicht an einer Stelle. Nur Darstellung/Weg, die Rate bleibt gleich */
function treeSpot(u,n){if(u.tsId===n.id)return u.tsP;u.tsId=n.id;u.tsP=null;const dp=nearestDrop(u.team,n.x,n.y,false,n.rt),b0=dp?Math.atan2(dp.y-n.y,dp.x-n.x):Math.atan2(u.y-n.y,u.x-n.x),rr=n.r+u.r+2;
  for(const o of[((u.id%3)-1)*1.15,((u.id%3)-1)*1.15+.6,-.6,0,2.4,-2.4,3.14]){const a=b0+o,x=n.x+Math.cos(a)*rr,y=n.y+Math.sin(a)*rr;if(x>2&&y>2&&navOpen(navCell(x,y),false)){u.tsP={x,y};break}}return u.tsP}
/* Fischerboote: Schwarm nach Kosten pro Ladung wählen (Weg zum Hafen hin und zurück + Fangzeit), Boote verteilen sich (voller/besetzter Schwarm kostet extra), Mengen-Gewicht, unerreichbare (G.nbad/u.bad) übersprungen.
   from = Punkt, von dem aus gefahren wird (Boot). Gibt den Schwarm oder null. */
function boatPick(u,cur){const d=UNITS[u.type],gc=GATHER.food,carry=gc.carry*(1+G.tfx[u.team].carry+G.tfx[u.team].bcarry),spd=d.spd;let best=null,bs=1e9,nearD=1e9,allD=1e9;const cand=[];
  for(const e of G.solids){if(e.kind!=='node'||e.dead||!e.sea||!seaOk(u,e,true)||!minedBy(u.team,e)||!canGather(u,e)||!nodeEpochOk(e,u.team))continue;
    if(u.team===0&&!G.mp&&!nodeKnown(e))continue;if(u.bad&&u.bad[e.id]&&G.t-u.bad[e.id]<40)continue;
    if(G.nbad){const nb=G.nbad[u.team+':'+e.id];if(nb&&G.t-nb.t<nb.p)continue}
    const dB=Math.hypot(e.x-u.x,e.y-u.y);if(dB>1100)continue;const dp=nearestDrop(u.team,e.x,e.y,true,'food');if(!dp)continue;const dD=Math.hypot(e.x-dp.x,e.y-dp.y);
    if(dD<allD)allD=dD;if(e.regen&&e.amount<30)continue; /* leergefischt: zählt nur als „näher Schwarm“, wird nicht angefahren */
    const nd=NODES[e.type],load=(G.load[e.id]||0)-(u.tid===e.id&&u.state==='gather'?1:0),full=load>=nd.cap;
    const rate=.85*gc.rate*(nd.gm||1)*(1+G.tfx[u.team].gather+G.tfx[u.team].bgather),fish=carry/rate*spd; /* Fangzeit in Fahrstrecke umgerechnet */
    const trip=2*dD+dB*.5+fish,got=Math.max(1,Math.min(carry,e.amount-6)); /* Fahrt je Nahrung: ein fast leerer Schwarm bringt nur eine Teilladung */
    let sc=trip*(carry/got)+load*15+(full?120:0);
    cand.push({e,sc,dD,full});if(!full&&dD<nearD)nearD=dD}
  for(const c of cand){if(!c.full&&c.dD>nearD+360&&(NODES[c.e.type].gm||1)<=1.3)continue; /* kein weiter Schwarm, solange ein naher frei ist */
    if(c.dD>allD*3+300&&allD<1e9)continue; /* nicht quer über die Karte fahren (nur gerade leergefischte nahe Schwärme zählen als nah) */
    if(c.sc<bs){bs=c.sc;best=c.e}}
  if(cur&&best&&cur.id!==best.id){const c0=cand.find(c=>c.e.id===cur.id);if(c0&&!c0.full&&c0.sc<=bs*1.15+20)return cur} /* beim bisherigen bleiben, wenn der Gewinn klein ist */
  return best}
function nearestDrop(t,x,y,naval,rt,land){let best=null,bd=1e9;for(const e of G.solids){if(e.kind!=='bld'||e.team!==t||!e.built||e.dead||(land&&e.type==='harbor'))continue;if(rt==='oil'?!BLDS[e.type].dropOil:!BLDS[e.type].drop)continue;if(naval&&e.type!=='harbor')continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bd){bd=d;best=e}}return best}
function findEnemy(s,rad,unitsOnly){let best=null,bd=1e9;for(const e of G.ents){if(e.dead||e.team===s.team)continue;if(e.inm)continue;if(e.team<0&&!(e.kind==='animal'&&e.state==='chase'))continue;if(unitsOnly&&e.kind!=='unit'&&e.kind!=='animal')continue;if(e.gar&&!(UNITS[s.type]&&(UNITS[s.type].ranged||UNITS[s.type].air)))continue;if(UNITS[e.type]&&UNITS[e.type].air&&!(UNITS[s.type]&&(UNITS[s.type].ranged||UNITS[s.type].air))&&!(s.kind==='bld'&&s.lvl>=5)/* Türme ab der Industriezeit: Flugabwehr */)continue;const d=Math.hypot(e.x-s.x,e.y-s.y)-e.r-s.r;if(d>rad)continue;const sc=d+(e.kind==='bld'?80:0);if(sc<bd){bd=sc;best=e}}return best}
const reach=(u,t)=>dist(u,t)<=u.r+t.r+5;

/* Erkunden: ein freies, unerkundetes Gebiet in der Nähe aussuchen und hinlaufen (Späher; auch für die KI) */
const exGrid=team=>team===0?fogEx:G.ai.ex;
function pickExplore(u){const g=exGrid(u.team),naval=!!UNITS[u.type].naval;let best=null,bs=1e9;
  if(!naval){const s=LEG.near(u,g),i=s&&fogIdx(s.x,s.y);if(s&&!(u.badEx&&u.badEx[i]&&G.t-u.badEx[i]<80))return{x:s.x,y:s.y,i}}/* bekannter, noch voller Fundort zuerst */
  for(let k=0;k<70;k++){const cx=(Math.random()*FW)|0,cy=(Math.random()*FH)|0,i=cy*FW+cx;if(g[i])continue;const x=(cx+.5)*FC,y=(cy+.5)*FC;
    if(!terrOk(x,y,naval)||(naval?false:!MAINLAND[((y/TG)|0)*TW+((x/TG)|0)]))continue;if(u.badEx&&u.badEx[i]&&G.t-u.badEx[i]<80)continue;
    const d=Math.hypot(x-u.x,y-u.y)+Math.random()*260;if(d<bs){bs=d;best={x,y,i}}}
  return best}
function updUnit(u,dt){
  const d=UNITS[u.type];u.cd=Math.max(0,u.cd-dt);u.px=u.x;u.py=u.y;
  if(u.type==='cart'&&u.state!=='haul'&&u.state!=='move')u.state='haul';
  if(u.inb){boardTick(u);return}
  if(u.inm&&u.state!=='mine'){const b=G.byId.get(u.inm);u.inm=null;if(b){u.x=b.x;u.y=b.y+b.r+8}} /* anderer Befehl: Bergmann kommt aus der Mine (sonst bliebe er unsichtbar) */
  if(u.state==='idle'&&u.loop&&!(u.q&&u.q.length)){u.q=u.loop.map(o=>({...o}))}
  if(u.state==='idle'&&u.q&&u.q.length)nextOrder(u);
  switch(u.state){
  case 'garrison':{const b=get(u.tid);
    if(!b||b.dead||!b.built){if(u.gar){u.x=u.gx||u.x;u.y=(u.gy||u.y)+16}u.gar=null;u.state='idle';break}
    if(u.gar!==b.id){const cap=b.type==='tower'?4:2,n=G.ents.filter(o=>!o.dead&&o.gar===b.id).length;
      if(reach(u,b)){if(n>=cap){toast(tr('Dort ist kein Platz mehr.'));u.state='idle';break}u.gar=b.id;u.gi=n;u.pf=null}else{moveToward(u,b.x,b.y,dt);break}}
    {const a=b.ang||0,off=b.type==='tower'?[[-5,-5],[5,-5],[-5,5],[5,5]][u.gi%4]:[[-6,0],[6,0]][u.gi%2];const ca=Math.cos(a),sa=Math.sin(a);u.gx=u.x=b.x+off[0]*ca-off[1]*sa;u.gy=u.y=b.y+off[0]*sa+off[1]*ca;
     const t=findEnemy(u,d.rng*1.3,false);if(t&&t.kind!=='node'){u.fa=Math.atan2(t.y-u.y,t.x-u.x);if(u.cd<=0){u.cd=d.cd;u.swing=G.t;hit(u,t)}}}
    break}
  case 'mine':{const b=get(u.tid); /* Bergmann: arbeitet in der Mine, Erz geht ins Minenlager */
    if(!b||b.dead||!b.built||b.team!==u.team){mineOut(u);break}
    if(u.inm!==b.id){if(reach(u,b)){if(minersIn(b)>=MINE_CAP){if(u.team===0)toast(tr('Die Mine ist voll (höchstens {0} Arbeiter).',MINE_CAP));u.state='idle';break}u.inm=b.id;u.pf=null;sel.delete(u.id)}else{moveToward(u,b.x,b.y,dt,b.id);break}}
    u.x=b.x;u.y=b.y;const st=b.st||(b.st={});if(Object.values(st).reduce((a,v)=>a+v,0)>=MINE_STOCK)break;
    const n=mineNode(b,u);if(!n){const nx=mineNode(b,{lvl:9,team:u.team});if(nx){mineOut(u);if(u.team===0&&G.t-(G.lvlWarn||-9)>4){G.lvlWarn=G.t;toast(tr('Arbeiter brauchen Stufe {0}, um {1} abzubauen – zuerst im Hauptlager upgraden.',LVLN[NEED_LVL[nx.rt]],tr(NODES[nx.type].name)));sfx('error')}break}mineOut(u);if(!G.ents.some(e=>e.kind==='node'&&!e.dead&&MINE_RT[e.rt]==='mine'&&Math.hypot(e.x-b.x,e.y-b.y)<e.r+b.r+8))b.empty=1;if(u.team===0&&G.t-(b.emptyMsg||-99)>20){b.emptyMsg=G.t;toast(tr('Mine erschöpft: Kein abbaubares Vorkommen mehr – sie kann abgerissen werden.'),'warn');sfx('error')}break}
    if((u.gt=(u.gt||0)-dt)<=0){u.gt=1.4+Math.random()*.6;if(Math.random()<.35)sfx('mine',b)}
    const amt=Math.min(gRate(u,n)*dt*.7*(b.spec==='deep'?1.3:1),n.amount);n.amount-=amt;st[n.rt]=(st[n.rt]||0)+amt;if(n.amount<=.001)kill(n);break}
  case 'haul':{const b=get(u.home); /* Lore: holt Erz an der Mine, bringt es zum nächsten Lager; wird sie zerstört, ist die Ladung weg */
    if(!b||b.dead||(b.empty&&!u.carry&&!Object.values(b.st||{}).some(v=>v>=1))){kill(u);break}u.spk=b.spec==='rails'?2:1;
    if(u.carry>0){const dp=nearestDrop(u.team,u.x,u.y,false,u.ctype,true);if(!dp)break;if(reach(u,dp)){G.res[u.team][u.ctype]+=u.carry;if(u.team===0)sfx('drop',u);u.carry=0}else moveToward(u,dp.x,dp.y,dt,dp.id);break}
    if(reach(u,b)){const st=b.st||{};let rt=null;for(const k in st)if(st[k]>=1&&(!rt||st[k]>st[rt]))rt=k;if(rt&&(st[rt]>=CART_LOAD*.5||(u.wt=(u.wt||0)+dt)>6)){const a=Math.min(CART_LOAD,Math.floor(st[rt]));st[rt]-=a;u.carry=a;u.ctype=rt;u.wt=0}}
    else moveToward(u,b.x,b.y,dt,b.id);break}
  case 'idle':
    if(!d.passive&&((u.ft=(u.ft||0)-dt)<=0)){u.ft=.25+Math.random()*.1;const t=findEnemy(u,150);if(t){u.tid=t.id;u.state='attack'}}
    break;
  case 'explore':{ /* Späher-Kreislauf: erst zum Gegner (Lage auskundschaften), dann Unerforschtes, dann wieder zum Gegner … */
    if(!u.exPh)u.exPh=d.naval?'map':'enemy';
    if(u.exPh==='enemy'){const hq=G.ents.find(e=>e.type==='hq'&&!e.dead&&e.team>=0&&e.team!==u.team),tx=hq?hq.x:W-u.x,ty=hq?hq.y:H-u.y;
      if(Math.hypot(tx-u.x,ty-u.y)<d.sight*.9||(u.pf&&u.pf.fail)){if(hq&&!(u.pf&&u.pf.fail)){u.exPh='orbit';u.orb={id:hq.id,a:Math.atan2(u.y-hq.y,u.x-hq.x),dir:u.id%2?1:-1,sw:0,t:G.t,hp:u.hp,fails:0}}else u.exPh='map';u.pf=null;u.ex=null}else{moveToward(u,tx,ty,dt);break}}
    if(u.exPh==='orbit'){ /* einmal rund ums feindliche Lager kreisen (alle Gebäude ansehen); abbrechen bei Treffer, Zeitablauf oder Sackgassen */
      const o=u.orb,hq=get(o.id);
      if(!hq||hq.dead||u.hp<o.hp-.5||o.sw>=6.4||G.t-o.t>50||o.fails>8){u.exPh='map';u.orb=null;u.pf=null;u.ex=null;break}
      const R=Math.min(300,hq.r+((BLDS[hq.type].shoot||{}).rng||0)+d.r+40),px=hq.x+Math.cos(o.a)*R,py=hq.y+Math.sin(o.a)*R;
      if(moveToward(u,px,py,dt)||Math.hypot(px-u.x,py-u.y)<24){o.a+=o.dir*.7;o.sw+=.7;u.pf=null}
      else if(u.pf&&u.pf.fail){o.a+=o.dir*.7;o.sw+=.7;o.fails++;u.pf=null}
      break}
    const g=exGrid(u.team);if(!u.ex||G.t>u.ex.until||g[u.ex.i]){u.ex=pickExplore(u);if(!u.ex){if(d.naval){u.state='idle'}else{u.exPh='enemy';u.pf=null}break}u.ex.until=G.t+45;u.pf=null}
    const done=moveToward(u,u.ex.x,u.ex.y,dt);if(u.pf&&u.pf.fail){(u.badEx||(u.badEx={}))[u.ex.i]=G.t;u.ex=null;u.pf=null}else if(done)u.ex=null;break}
  case 'move':if(moveToward(u,u.dest.x,u.dest.y,dt)){u.state='idle';if(u.unl){u.unl=false;if(Math.hypot(u.x-u.dest.x,u.y-u.dest.y)<45)unloadShip(u.team,u.id);else if(u.team===0&&cargoOf(u)){toast(tr('Dorthin findet das Schiff keinen Wasserweg.'),'warn');sfx('error')}}}break;
  case 'board':boardGo(u,dt);break;
  case 'amove':{const t=((u.ft=(u.ft||0)-dt)<=0)?(u.ft=.2+Math.random()*.1,findEnemy(u,140)):null;if(t){u.tid=t.id;u.state='attack';break}if(moveToward(u,u.amove.x,u.amove.y,dt)){u.state='idle';u.amove=null}break}
  case 'attack':{if(u.gd&&(G.t>u.gd.until||Math.hypot(u.x-u.gd.x,u.y-u.gd.y)>GUARD_LEASH)){u.state='idle';u.gd=null;u.tid=null;break}const t=get(u.tid);if(!t||t.team===u.team||(t.team<0&&t.kind!=='animal')){u.state=u.amove?'amove':'idle';break}
    const gap=dist(u,t)-u.r-t.r;
    if(gap<=d.rng){u.fa=Math.atan2(t.y-u.y,t.x-u.x);if(u.cd<=0){u.cd=d.cd;u.swing=G.t;hit(u,t)}}
    else moveToward(u,t.x,t.y,dt,t.id);break}
  case 'gather':{let n=get(u.tid);if(n&&n.regen&&n.amount<6)n=null;
    if(!n){const sr=d.naval?1100:350;/* Fischschwärme liegen verstreut: Boote suchen weiter */if(d.naval){n=boatPick(u);if(n&&u.carry>0&&Math.hypot(n.x-u.x,n.y-u.y)>220)n=null /* Teilladung: nur weiterfischen, wenn der nächste Schwarm nah ist, sonst erst abliefern */}else n=nearestNode(u.rtype,u.x,u.y,sr,u,true)||nearestNode(u.rtype,u.x,u.y,sr,u);if(!n){if(u.carry>0)u.state='return';else{u.state='idle';u.rtype=null}break}u.tid=n.id}
    if(MINE_RT[n.rt]==='mine'&&!d.naval&&canGather(u,n)){const m=mineOf(u.team,n);if(m){u.state='mine';u.tid=m.id;u.pf=null;u.carry=0}else{u.state='idle';u.tid=null}break}
    if(u.carry>0&&u.ctype!==n.rt)u.carry=0;
    const gc=GATHER[n.rt];
    if(!canGather(u,n)){u.state='idle';u.tid=null;u.rtype=null;if(u.team===0&&G.t-(G.lvlWarn||-9)>4){G.lvlWarn=G.t;toast(d.naval?tr('Dafür braucht es ein größeres Boot (Stufe {0}) für {1}.',LVLN[NODES[n.type].lvl||0],tr(NODES[n.type].name)):tr('Arbeiter brauchen Stufe {0}, um {1} abzubauen.',LVLN[NODES[n.type].lvl!==undefined?NODES[n.type].lvl:NEED_LVL[n.rt]],tr(NODES[n.type].name)));sfx('error')}break}
    const cap=gc.carry*(1+G.tfx[u.team].carry+(d.naval?G.tfx[u.team].bcarry:0));
    if(u.carry>=cap){u.state='return';break}
    let fs=n.type==='field'?{x:n.x+Math.cos(u.id*2.4)*n.r*(.45+(u.id*53%10)/25),y:n.y+Math.sin(u.id*2.4)*n.r*(.45+(u.id*53%10)/25)}:null;if(!fs&&(n.type==='tree'||n.type==='bush'))fs=treeSpot(u,n);const shore=n.sea&&!d.naval;if(shore){const sp=shoreOf(n);if(!sp){u.tid=null;break}fs={x:sp.x+((u.id*37)%9-4)*1.5,y:sp.y+((u.id*53)%9-4)*1.5}} /* Fischen vom Ufer: Arbeiter steht am Angelplatz */ /* Feld: jeder Arbeiter hat seinen Platz auf dem Acker */
    if(fs?Math.hypot(u.x-fs.x,u.y-fs.y)<(shore?9:6):reach(u,n)){u.fa=fs&&!shore&&n.type==='field'?u.id%6.283:Math.atan2(n.y-u.y,n.x-u.x);const fr=G.t-(u.gat||-9)>.4;u.gat=G.t;if(fr)u.gt=u.gl=gcyc(n);if((u.gt=(u.gt||0)-dt)<=0){u.gt=u.gl=gcyc(n);sfx(n.rt==='wood'?'chop':n.rt==='stone'||n.rt==='iron'||n.rt==='gold'?'mine':'pick',u);if(Math.random()<.22)sfx('grunt',u)}const rate=gRate(u,n)*(shore?SHORE_RATE:1);const amt=Math.min(rate*dt,n.amount);u.carry+=amt;u.ctype=n.rt;n.amount-=amt;const sd=NODES[n.type].side;if(sd)for(const k in sd)(u.byp||(u.byp={}))[k]=(u.byp[k]||0)+amt*sd[k]; /* Wal: Tran = Öl als Nebenprodukt */if(n.amount<=0.001){if(n.regen)n.amount=0;else kill(n)}if(u.carry>=cap)u.state='return'}
    else{
      // Absprache: ist der Baum/Busch schon voll besetzt, ein freies Vorkommen in der Nähe suchen
      if((G.load[n.id]||0)>NODES[n.type].cap&&G.t-(u.rs||0)>1.5){u.rs=G.t;const alt=d.naval?boatPick(u,n):nearestNode(u.rtype||n.rt,u.x,u.y,350,u,true);if(alt&&alt.id!==n.id){G.load[n.id]--;G.load[alt.id]=(G.load[alt.id]||0)+1;u.tid=alt.id;u.pf=null;n=alt}}
      /* Standplatz am Baum zugestellt (dichter Wald, Fels): nach 3 s dort arbeiten, wo man steht, statt auf der Stelle zu laufen */
      if(fs&&fs===u.tsP&&Math.hypot(n.x-u.x,n.y-u.y)<n.r+u.r+22){u.tw=(u.tw||0)+dt;if(u.tw>3){u.tw=0;u.tsP=fs={x:u.x,y:u.y}}}else u.tw=0;
      moveToward(u,fs?fs.x:n.x,fs?fs.y:n.y,dt,n.id);
      if(u.pf&&u.pf.fail){(u.bad||(u.bad={}))[n.id]=G.t;if(d.naval){const nb=G.nbad||(G.nbad={}),k=u.team+':'+n.id,o=nb[k];nb[k]={t:G.t,p:Math.min(480,o?o.p*2:60)}}u.tid=null;u.pf=null}}
    break}
  case 'return':{const dp=nearestDrop(u.team,u.x,u.y,!!d.naval,u.ctype);if(!dp||!u.ctype){u.state='idle';break}
    if(reach(u,dp)){G.res[u.team][u.ctype]+=u.carry;if(u.byp){for(const k in u.byp)G.res[u.team][k]=(G.res[u.team][k]||0)+u.byp[k];u.byp=null}if(u.team===0)sfx('drop',u);u.carry=0;if(!(u.q&&u.q.length&&nextOrder(u))){u.state='gather';if(d.naval){const cn=get(u.tid),nb=boatPick(u,cn&&!cn.dead?cn:null);if(nb&&nb.id!==u.tid){u.tid=nb.id;u.pf=null}}}}else moveToward(u,dp.x,dp.y,dt,dp.id);break}
  case 'build':{const b=get(u.tid);
    if(b&&b.built&&u.rep&&b.hp<b.maxHp-1){ /* Reparatur: kostenlos, etwas langsamer als Bauen */
      if(reach(u,b)){u.fa=Math.atan2(b.y-u.y,b.x-u.x);const fr=G.t-(u.gat||-9)>.4;u.gat=G.t;if(fr)u.bt=u.bl=.55;if((u.bt=(u.bt||0)-dt)<=0){u.bt=u.bl=bcyc(u);sfx('hammer',u)}b.hp=Math.min(b.maxHp,b.hp+dt*b.maxHp/((BLDS[b.type].time||60)*2.2))}else moveToward(u,b.x,b.y,dt,b.id);break}
    if(!b||b.built){u.rep=false;u.state='idle';if(u.prev&&get(u.prev.tid)){u.tid=u.prev.tid;u.rtype=u.prev.rtype;u.state='gather';u.prev=null;break}u.prev=null;if(b&&b.built&&BLDS[b.type].drop&&!(u.q&&u.q.length)){const n=nearestNode(null,b.x,b.y,260);if(n){u.tid=n.id;u.rtype=n.rt;u.state='gather'}}break}
    if(reach(u,b)){u.fa=Math.atan2(b.y-u.y,b.x-u.x);const fr=G.t-(u.gat||-9)>.4;u.gat=G.t;if(fr)u.bt=u.bl=.55;if((u.bt=(u.bt||0)-dt)<=0){u.bt=u.bl=bcyc(u);sfx('hammer',u);if(Math.random()<.2)sfx('grunt',u)}const inc=dt/BLDS[b.type].time;b.prog=Math.min(1,b.prog+inc);b.hp=Math.min(b.maxHp,b.hp+inc*b.maxHp);
      if(b.prog>=1){b.built=true;panelSig='';if(b.type==='farm'){const f=addNode('field',b.x,b.y);f.farm=b.id}if(b.team===0){toast(tr('{0} fertiggestellt.',tr(BLDS[b.type].name)));sfx('built');if(BLDS[b.type].claim>150){fogT=1;toast(tr('Neues Gebiet erobert!'),'good')}}}}
    else moveToward(u,b.x,b.y,dt,b.id);break}
  }
}
/* Takt der Hiebe beim Sammeln/Bauen (nur Geräusch und Bewegung der Figur, die Menge hängt nur an gRate*dt): Holz 1,2 s, Beeren 2,1 s, Feld 1,5 s, Fisch/Rest ~1 s; Bauen 3 kurze Schläge + Pause */
function gcyc(n){return(n.sea?.85:n.type==='field'?1.5:n.type==='bush'?2.1:n.rt==='wood'?1.2:1.1)*(.92+Math.random()*.16)}
function bcyc(u){u.bn=((u.bn||0)+1)%4;return u.bn===0?1.15:.55}
/* Bodenfeuer (gun:true) gegen Flugzeuge: Gewehre schwächer, MG (schnelle Garbe) etwas weniger */const AA_GUN={rng:.4,mg:.3};
function hit(u,t){const d=UNITS[u.type];if(!u.yl||G.t-u.yl>25){u.yl=G.t;if(Math.random()<.5)sfx('yell',u)}sfx(d.siege?'boom':d.gun?'shot':d.ranged?'arrow':'hit',u);/* Gebäude: Fusstruppen kratzen nur (Nahkampf .25, Fernkampf .1), Belagerungswaffen zerstören (×1,4) */const mult=(t.kind==='bld'?(d.siege?1.4:d.bomber?.55:d.ranged?.1:.25):(d.siege&&!d.ranged?.35:1))*(1+(d.ranged?G.tfx[u.team].ratk:G.tfx[u.team].matk))*(d.cls==='siege'?1+G.nfx[u.team].art:1)*(t.kind==='unit'?((CTR[d.cls]||{})[UNITS[t.type].cls]||1)*(d.gun&&UNITS[t.type].cls==='cav'?1.3:1):1)*(t.kind==='unit'&&d.gun&&!d.air&&UNITS[t.type].air?(u.type==='mg'?AA_GUN.mg:AA_GUN.rng):1)*(u.rage>G.t?RAGE.dmg:1)*LEG.atk(u)*(u.am||1);
  if(d.ranged)G.proj.push({x:u.x,y:u.y,tid:t.id,dmg:d.atk*mult*LVL.atk[u.lvl],src:u.id,a:0,big:!!d.siege,gun:!!d.gun,sp:d.splash||0});else damage(t,d.atk*mult*LVL.atk[u.lvl],u)}
function damage(t,amt,src){
  if(t.kind==='unit'&&(G.solids||G.ents).some(b=>b.type==='trench'&&b.built&&!b.dead&&b.team===t.team&&Math.hypot(b.x-t.x,b.y-t.y)<30))amt*=.65;
  if(!(t.hp>=0))t.hp=t.maxHp||1;
  if(t.gar)amt*=.5;if(t.vr)amt*=LEG.def(t);
  t.hp-=amt;if(t.kind==='unit'&&amt>0)t.lh=G.t;
  if(t.kind==='animal'&&src&&src.team>=0&&t.hp>0){const d=ANIMALS[t.type];if(d.ambush&&(G.t<(t.rest||0)||t.hp<t.maxHp*.4)){t.state='return';t.tid=null;t.rest=Math.max(t.rest||0,G.t+d.ambush.rest*.5)}else if(d.agg){if(t.state!=='chase'){t.tid=src.id;t.state='chase'}}else{t.state='flee';t.thr={x:src.x,y:src.y};t.until=G.t+4}}
  if(src&&t.kind==='unit'&&!UNITS[t.type].passive&&t.state==='idle'){t.tid=src.id;t.state='attack'}
  if(src&&src.kind==='animal'&&t.kind==='unit'&&UNITS[t.type].passive&&t.hp>0&&!UNITS[t.type].naval){ // Arbeiter fliehen zum nächsten Lager
    let b=null,bd=1e9;for(const o of G.ents)if(!o.dead&&o.kind==='bld'&&o.team===t.team&&o.built&&BLDS[o.type].drop){const dd=Math.hypot(o.x-t.x,o.y-t.y);if(dd<bd){bd=dd;b=o}}
    if(b&&t.state!=='move'){t.q=[];t.state='move';t.dest={x:b.x,y:b.y+b.r+14};t.pf=null}}
  if(t.team===0&&src&&src.kind==='animal'&&G.t-(G.wildWarn||-99)>15){G.wildWarn=G.t;toast(tr('Ein Wildtier greift an!'),'warn');sfx('alert')}
  if(t.team===0&&G.t-G.alertT>12){G.alertT=G.t;G.ping={x:t.x,y:t.y,t:G.t};toast(tr('Deine Siedlung wird angegriffen!'),'warn');sfx('alert')}
  if(t.team===1&&G.mp&&G.t-G.alertT1>12){G.alertT1=G.t;G.ev.push({t:'alert',x:Math.round(t.x),y:Math.round(t.y)})}
  if(t.hp<=0){kill(t);LEG.onKill(src,t);if(t.kind==='animal'&&src&&src.team>=0){const f=ANIMALS[t.type].food;if(f){G.res[src.team][ 'food']+=f;if(src.team===0&&!NET.cap)toast(tr('Beute erlegt: +{0} Nahrung',f),'good')}}}
}
function kill(e){if(e.dead)return;e.dead=true;if(e.type==='farm')for(const n of G.ents)if(n.type==='field'&&n.farm===e.id)n.dead=true;if(navBlocks(e))navStamp(e,-1);if(e.kind==='unit'){const d=UNITS[e.type];sfx(d.naval?'sink':d.air||/^(tank|howitzer|cart|ram|catapult|cannon)$/.test(e.type)||d.siege?'boom':Math.random()<.6?'dead':'die',e)}else if(e.kind==='animal')sfx('die',e);else if(e.kind==='bld')sfx('crumble',e);sel.delete(e.id);if(e.kind==='unit')G.stats.lost[e.team]++;
  if(e.type==='hq'&&!G.over)G.over=e.team===0?'lose':'win';}
/* Ego-Ansicht im Turm: der Spieler feuert selbst (Schaden, Reichweite, Nachladezeit wie die Automatik; solange er zielt, pausiert die Auto-Wahl).
   Gibt true zurück, wenn ein Schuss fiel. Mehrspieler: Gast schickt 'tfire', Gastgeber prüft Besitz (nach flipTeams ist der Gast Team 0). */
function towerFire(team,id,tid,tx,ty){
  if(NET.client&&team===0){NET.send({c:'tfire',id,tid,tx,ty});return true}
  if(!tid&&tx!==undefined){/* freier Schuss in Blickrichtung (Ego-Turm): Pfeil fliegt zum Zielpunkt, trifft den ersten Feind dort */
    const b=G.byId.get(id),d=b&&BLDS[b.type];if(!b||b.dead||b.team!==team||!b.built||!d||!d.shoot)return false;
    const sd=b.spec==='def',sob=b.spec==='obs';b.manT=G.t+2.5;if(b.cd>0)return false;
    const R=d.shoot.rng*(sd?1.3:sob?.8:1),dx=tx-b.x,dy=ty-b.y,dd=Math.hypot(dx,dy)||1,k=Math.min(1,R/dd);
    b.cd=d.shoot.cd*(sob?1.3:1);sfx('arrow',b);G.proj.push({x:b.x,y:b.y-8,tx:b.x+dx*k,ty:b.y+dy*k,free:1,dmg:d.shoot.atk*(sd?1.8:sob?.7:1)*LVL.atk[b.lvl]*(1+G.tfx[b.team].tower),src:b.id,a:Math.atan2(dy,dx)});return true}
  const b=G.byId.get(id),t=G.byId.get(tid),d=b&&BLDS[b.type];if(!b||b.dead||b.team!==team||!b.built||!d||!d.shoot||!t||t.dead||t.team===team||t.inm)return false;
  if(t.kind!=='unit'&&t.kind!=='animal'&&t.kind!=='bld')return false;if(t.team<0&&t.kind!=='animal')return false;
  const sd=b.spec==='def',sob=b.spec==='obs';b.manT=G.t+2.5;if(b.cd>0)return false;
  if(Math.hypot(t.x-b.x,t.y-b.y)>d.shoot.rng*(sd?1.3:sob?.8:1))return false;
  b.cd=d.shoot.cd*(sob?1.3:1);sfx('arrow',b);G.proj.push({x:b.x,y:b.y-8,tid:t.id,dmg:d.shoot.atk*(sd?1.8:sob?.7:1)*LVL.atk[b.lvl]*(1+G.tfx[b.team].tower),src:b.id,a:0});return true}
/* Ego-Ansicht (Phase 3): eigene Einheit schlägt/schießt selbst auf das Ziel im Fadenkreuz. Reichweite, Schaden und Nachladezeit wie im normalen Kampf (hit/cd),
   Mehrspieler: Gast schickt 'ufire', Gastgeber prüft Besitz (nach flipTeams ist der Gast Team 0). true = Schlag/Schuss ging raus. */
function unitStrike(team,id,tid){
  if(NET.client&&team===0){NET.send({c:'ufire',id,tid});return true}
  const u=G.byId.get(id),t=G.byId.get(tid),d=u&&UNITS[u.type];if(!u||u.kind!=='unit'||u.dead||u.team!==team||u.inm||u.upj||!d||!(d.atk>0)||!t||t.dead||t.team===team||t.inm)return false;
  if(t.kind!=='unit'&&t.kind!=='animal'&&t.kind!=='bld')return false;if(t.team<0&&t.kind!=='animal')return false;
  const shooter=d.ranged||d.air;if(t.gar&&!shooter)return false;if(UNITS[t.type]&&UNITS[t.type].air&&!shooter)return false;
  if(u.cd>0)return false;if(Math.hypot(t.x-u.x,t.y-u.y)-u.r-t.r>d.rng)return false;
  u.fa=Math.atan2(t.y-u.y,t.x-u.x);u.cd=d.cd;u.swing=G.t;hit(u,t);return true}
function updBld(b,dt){
  if(!b.built)return;const d=BLDS[b.type];
  if(b.type==='harbor'&&G.tfx[b.team].statfish&&b.sfOn!==false)G.res[b.team].food+=G.tfx[b.team].statfish*dt*(1+.2*b.lvl);
  if(d.shoot){const sd=b.spec==='def',sob=b.spec==='obs';b.cd=Math.max(0,b.cd-dt);if(b.cd<=0&&!(b.manT>G.t)){const t=findEnemy(b,d.shoot.rng*(sd?1.3:sob?.8:1),true);if(t){b.cd=d.shoot.cd*(sob?1.3:1);sfx('arrow',b);G.proj.push({x:b.x,y:b.y-8,tid:t.id,dmg:d.shoot.atk*(sd?1.8:sob?.7:1)*LVL.atk[b.lvl]*(1+G.tfx[b.team].tower),src:b.id,a:0})}}}
  if(b.queue.length&&b.queue[0].tech){const q=b.queue[0],T=TECH[q.tech]; /* Forschung in der Warteschlange: Kosten werden während der Forschung abgebucht */
    if(G.tech[b.team].has(q.tech)){b.queue.shift()}else{const f=Math.min(dt,T.time-q.t)/T.time,c={};for(const r in T.cost)c[r]=T.cost[r]*f;
      if(afford(b.team,c)){q.blocked=false;pay(b.team,c);q.paid=(q.paid||0)+f;q.t+=dt;if(q.t>=T.time){b.queue.shift();G.tech[b.team].add(q.tech);techRefresh(b.team);if(b.team===0){panelSig='';infoCache='';sfx('epoch');toast(tr('Erforscht: {0}',tr(T.name)),'good')}}}else q.blocked=true}}
  else if(b.queue.length){const q=b.queue[0];if(G.pop[b.team]>=G.cap[b.team]){q.blocked=true}else{q.blocked=false;q.t+=dt*(1+(G.nfx?G.nfx[b.team].prod:0)+SF(b.team).prod);if(q.t>=UNITS[q.type].time){b.queue.shift();spawn(b,q.type)}}}
}
function spawn(b,type){
  const rp=b.rally;let ang=rp?Math.atan2(rp.y-b.y,rp.x-b.x):(b.team===0?-1.57:1.57);ang+=(Math.random()-.5)*.8;
  let sx=b.x+Math.cos(ang)*(b.r+10),sy=b.y+Math.sin(ang)*(b.r+10);
  if(UNITS[type].naval){let found=false;for(let k=0;k<24&&!found;k++){const a=(b.ang||0)+(k%2?1:-1)*Math.ceil(k/2)*.2618;for(const dd of[b.r+22,b.r+36]){const x=b.x+Math.cos(a)*dd,y=b.y+Math.sin(a)*dd;if(terrAt(x,y)<=1&&navDyn[navCell(x,y)]===0){sx=x;sy=y;found=true;break}}}}
  const u=addUnit(type,b.team,sx,sy);
  {const ud0=UNITS[type];if(b.type==='barracks'&&b.spec==='drill'&&(ud0.cls==='inf'||ud0.cls==='cav')){u.hp=u.maxHp=Math.round(u.maxHp*1.25)}if(b.type==='barracks'&&b.spec==='range'&&ud0.ranged&&!ud0.siege)u.am=1.25;if(b.type==='harbor'&&b.spec==='navy'&&ud0.naval)u.hp=u.maxHp=Math.round(u.maxHp*1.25);if(b.type==='airfield'&&b.spec==='ace')u.am=1.25;if(b.type==='airfield'&&b.spec==='armor')u.hp=u.maxHp=Math.round(u.maxHp*1.3);if(SF(b.team).prod>0&&!ud0.air){u.hp=u.maxHp=Math.round(u.maxHp*1.1)}}
  G.pop[b.team]++;G.stats.trained[b.team]++;if(b.team===0)sfx('ready');
  if(rp){const n=rp.id?get(rp.id):null;
    if(n&&n.kind==='node'&&UNITS[type].gather){u.state='gather';u.tid=n.id;u.rtype=n.rt}
    else if(rp.nodeType&&UNITS[type].gather){u.state='gather';u.rtype=rp.nodeType;u.tid=null}
    else{u.state='move';u.dest={x:rp.x+(Math.random()-.5)*30,y:rp.y+(Math.random()-.5)*30}}}
}
function enqueue(b,type,team){
  if(NET.client&&team===0){NET.send({c:'train',b:b.id,type});return true}
  const d=UNITS[type];
  if(d.ep>G.epoch[team]){if(team===0){toast(tr('Erst ab der {0} verfügbar.',tr(EPOCHS[d.ep].name)));sfx('error')}return false}
  if(d.upto<G.epoch[team]){if(team===0){toast(tr('Veraltet – in diesem Zeitalter nicht mehr ausbildbar.'));sfx('error')}return false}
  if(d.tech&&!G.tech[team].has(d.tech)){if(team===0){toast(tr('Technologie nötig: {0}',tr(TECH[d.tech].name)));sfx('error')}return false}
  if(b.queue.length>=10){if(team===0){toast(tr('Die Warteschlange ist voll (max. 10).'));sfx('error')}return false}
  if(d.nation&&G.nation[team]!==d.nation){if(team===0){toast(tr('Diese Einheit gehört zu einer anderen Nation.'));sfx('error')}return false}
  const uc=ucost(team,type);if(!pay(team,uc)){if(team===0){toast(missing(team,uc)+'.');sfx('error')}return false}
  b.queue.push({type,t:0});if(team===0)panelSig='';return true;
}
/* ---------- Stufen und Upgrades ---------- */
/* ---------- Technologien ---------- */
function techFx(set){const f={claim:0,carry:0,gather:0,wspeed:0,pop:0,bcarry:0,bgather:0,bspeed:0,statfish:0,shiphp:0,hp:0,matk:0,ratk:0,tower:0};for(const id of set){const t=TECH[id];if(t)for(const k in t.fx)f[k]+=t.fx[k]}return f}
const techsFor=type=>TECHS.filter(t=>t.bld===type||(t.blds&&t.blds.includes(type)));
const unitHp=(team,type,lvl)=>{const d=UNITS[type],f=G.tfx[team],n=G.nfx?G.nfx[team]:NFX0;let b=d.naval?f.shiphp+n.navhp:(d.gather||d.passive?0:f.hp+n.hp);if(d.cls==='cav')b+=n.cavhp;if(d.air)b+=n.air;return Math.round(d.hp*LVL.hp[lvl]*(1+b))};
/* Kosten mit Nationenbonus (Panzer billiger, Nahrung billiger) */
function ucost(team,type){const d=UNITS[type],n=G.nfx?G.nfx[team]:NFX0,c={...d.cost};if(n.tankCost&&TANKS.has(type))for(const k in c)c[k]=Math.round(c[k]*(1-n.tankCost));if(n.foodCost&&c.food&&!d.gather)c.food=Math.round(c.food*(1-n.foodCost));return c}
function techRefresh(team){G.tfx[team]=techFx(G.tech[team]);for(const e of G.ents){if(e.dead||e.team!==team||e.kind!=='unit')continue;const nm=unitHp(team,e.type,e.lvl);e.hp=e.hp/e.maxHp*nm;e.maxHp=nm}}
function startResearch(team,id){if(NET.client&&team===0){NET.send({c:'tech',id});return true}const t=TECH[id];if(!t||G.tech[team].has(id)||G.rs[team].some(r=>r.id===id)||t.ep>G.epoch[team])return false;
  if(!G.ents.some(e=>!e.dead&&e.team===team&&e.kind==='bld'&&e.built&&(e.type===t.bld||(t.blds&&t.blds.includes(e.type))))){if(team===0){toast(tr('Dafür fehlt das passende Gebäude.'));sfx('error')}return false}
  const bs=G.ents.filter(e=>!e.dead&&e.team===team&&e.kind==='bld'&&e.built&&(e.type===t.bld||(t.blds&&t.blds.includes(e.type)))).sort((a,b)=>a.queue.length-b.queue.length),b=bs[0];
  if(b.queue.length>=10){if(team===0){toast(tr('Die Warteschlange ist voll (max. 10).'));sfx('error')}return false}
  b.queue.push({tech:id,t:0,paid:0});G.rs[team].push({id,t:0,time:t.time,q:true,b:b.id});if(team===0){panelSig='';infoCache='';sfx('click');toast(tr('Forschung eingereiht: {0}',tr(t.name)))}return true}
function grantAiTechs(team){for(const t of TECHS)if(t.ep<=G.epoch[team]&&t.id!=='statfish')G.tech[team].add(t.id);techRefresh(team)}
function levelUp(e,to){if(e.dead||e.kind==='node'||e.lvl>=to)return;
  if(e.kind==='unit'){const nt=lineTo(e.type,to);if(nt!==e.type){e.type=nt;e.tid=null;if(e.state==='attack')e.state='idle'}}
  const nm=e.kind==='unit'?unitHp(e.team,e.type,to):Math.round(BLDS[e.type].hp*LVL.bhp[to]*(1+G.nfx[e.team].bhp));e.hp=e.hp/e.maxHp*nm;e.maxHp=nm;e.lvl=to}
function applyLevels(team){const to=G.epoch[team];for(const e of G.ents)if(e.team===team)levelUp(e,to)}
const upgCost=(e,to)=>{const c={};for(let l=e.lvl+1;l<=to;l++){const k=UPG[e.kind==='unit'?'unit':'bld'][l];for(const r in k)c[r]=(c[r]||0)+k[r]}return c};
const upgTime=n=>Math.min(UPG_TIME.max,UPG_TIME.base+n*UPG_TIME.each);
/* Was muss noch aufgewertet werden? Gruppen je Einheiten-/Gebäudetyp, mit Anzahl, Kosten und Dauer */
function pending(team){const to=G.epoch[team],groups=new Map();let nb=0,nu=0;const cost={};
  for(const e of G.ents){if(e.dead||e.team!==team||e.kind==='node'||e.lvl>=to||e.upj)continue;
    if(e.kind==='unit')nu++;else nb++;
    const key=e.kind+':'+e.type;let g=groups.get(key);if(!g){g={key,kind:e.kind,type:e.type,nm:e.kind==='unit'?(lineTo(e.type,to)!==e.type?tr('{0} → {1}',UNITS[e.type].name,UNITS[lineTo(e.type,to)].name):UNITS[e.type].name):BLDS[e.type].name,n:0,cost:{}};groups.set(key,g)}
    g.n++;const c=upgCost(e,to);for(const r in c){g.cost[r]=(g.cost[r]||0)+c[r];cost[r]=(cost[r]||0)+c[r]}}
  const list=[...groups.values()].sort((a,b)=>(a.kind===b.kind?0:a.kind==='unit'?-1:1)||(a.type==='worker'?-1:b.type==='worker'?1:0));
  list.forEach(g=>g.time=upgTime(g.n));
  return{nb,nu,cost,n:nb+nu,groups:list,time:upgTime(nb+nu)}}
/* Upgrade starten: key = 'all' oder eine Gruppe wie 'unit:worker'. Die betroffenen Einheiten/Gebäude ruhen, bis es fertig ist. */
function startUpgrade(team,key){key=key||'all';if(NET.client&&team===0){NET.send({c:'upg',key});return true}const p=pending(team);if(!p.n||G.adv[team])return false;
  const gs=key==='all'?p.groups:p.groups.filter(g=>g.key===key);if(!gs.length)return false;
  const cost={};let n=0;gs.forEach(g=>{n+=g.n;for(const r in g.cost)cost[r]=(cost[r]||0)+g.cost[r]});
  if(!pay(team,cost)){if(team===0){toast(missing(team,cost)+'.');sfx('error')}return false}
  const to=G.epoch[team],keys=new Set(gs.map(g=>g.key)),job={team,to,t:0,time:upgTime(n),ids:[],done:false,label:key==='all'?tr('Alle'):tr(gs[0].nm),n};
  for(const e of G.ents){if(e.dead||e.team!==team||e.kind==='node'||e.lvl>=to||e.upj)continue;if(keys.has(e.kind+':'+e.type)){e.upj=job;job.ids.push(e.id)}}
  G.jobs[team].push(job);
  if(team===0){panelSig='';infoCache='';sfx('click');toast(tr('Upgrade gestartet: {0} ruhen, bis es fertig ist.',job.label))}return true}
/* Minen: Hilfsfunktionen */
function minersIn(b){let n=0;for(const e of G.ents)if(e.inm===b.id&&!e.dead)n++;return n}
function mineOf(team,n){let best=null,bd=1e9;for(const b of G.ents){if(b.kind!=='bld'||b.type!=='mine'||!b.built||b.dead||b.team!==team)continue;const d=Math.hypot(b.x-n.x,b.y-n.y);if(d<n.r+b.r+8&&!b.empty&&minersIn(b)<MINE_CAP&&d<bd){bd=d;best=b}}return best}
function mineNode(b,u){let best=null,bd=1e9;for(const e of G.solids){if(e.kind!=='node'||e.dead||MINE_RT[e.rt]!=='mine'||e.amount<=0||!canGather(u,e)||(u.team===0&&!nodeKnown(e)))continue;const d=Math.hypot(e.x-b.x,e.y-b.y);if(d<e.r+b.r+8&&d<bd){bd=d;best=e}}return best}
function mineOut(u){const b=u.inm&&G.byId.get(u.inm);if(u.inm){u.x=b?b.x:u.x;u.y=(b?b.y+b.r+8:u.y+20)}u.inm=null;u.state='idle';u.tid=null;u.pf=null}
/* ---------- Truppentransport über Wasser ----------
   Schiffe mit UNITS[..].cap nehmen Landtruppen auf (Rechtsklick auf das Schiff am Ufer): Passagiere haben u.inb = Schiff-ID, u.inm (unsichtbar/unantastbar wie in Minen)
   und den Zustand 'aboard', ihre Position folgt dem Schiff. Rechtsklick des Schiffs auf Land = zum nächsten Ufer fahren und dort ausladen; Knopf "Ausladen".
   Geht das Schiff unter: Passagiere werden am nächsten Land abgesetzt (bis 150 px), sonst ertrinken sie. Die KI nutzt den Transport nicht. */
const BOARD_R=30,UNLOAD_R=130,SINK_R=150;
const boardable=u=>u.kind==='unit'&&!u.inb&&!u.upj&&(()=>{const d=UNITS[u.type];return !d.naval&&!d.air&&u.type!=='cart'})();
const cargoOf=s=>{let n=0;for(const e of G.ents)if(e.inb===s.id&&!e.dead)n++;return n};
/* freie Landfelder (begehbar, kein Gebäude) um (x,y) in wachsenden Ringen, höchstens n Stück */
function landSpots(x,y,rad,n){const out=[];if(n<=0)return out;
  for(let r=8;r<=rad&&out.length<n;r+=7){const k=Math.max(8,Math.floor(Math.PI*2*r/14));
    for(let i=0;i<k&&out.length<n;i++){const a=i/k*Math.PI*2+r*.37,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;
      if(px<12||py<12||px>W-12||py>H-12||terrAt(px,py)!==2||!navOpen(navCell(px,py),false))continue;
      if(out.some(o=>Math.hypot(o.x-px,o.y-py)<13))continue;out.push({x:px,y:py})}}
  return out}
/* Wasserpunkt am Ufer nahe (x,y), wo ein Schiff anlegen kann (freies tiefes/flaches Wasser); null = kein Ufer in 160 px */
function coastWater(x,y){let best=null,bd=1e9;
  for(let r=0;r<=160;r+=10){const k=r?Math.max(8,Math.floor(Math.PI*2*r/10)):1;
    for(let i=0;i<k;i++){const a=i/k*Math.PI*2,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r;if(px<10||py<10||px>W-10||py>H-10||!terrOk(px,py,true)||!navOpen(navCell(px,py),true))continue;
      /* nur Wasser, das ans Land grenzt (kleiner Abstand zum Land), sonst legt das Schiff draussen an */
      let near=false;for(const [dx,dy] of[[14,0],[-14,0],[0,14],[0,-14]])if(terrAt(px+dx,py+dy)===2){near=true;break}
      if(!near)continue;const d=Math.hypot(px-x,py-y);if(d<bd){bd=d;best={x:px,y:py}}}
    if(best)break}
  return best}
function boardTick(u){ /* Passagier: folgt dem Schiff; Schiff weg -> an Land retten oder ertrinken */
  const s=G.byId.get(u.inb);
  if(s&&!s.dead&&s.team===u.team){u.x=s.x;u.y=s.y;u.state='aboard';u.inm=s.id;return}
  const sps=landSpots(u.x,u.y,SINK_R,6),sp=sps.length?sps[u.id%sps.length]:null;
  if(sp){u.inb=null;u.inm=null;u.x=sp.x;u.y=sp.y;u.state='idle';u.pf=null;u.manual=true;if(u.team===0)toast(tr('Das Schiff ist gesunken, die Truppen konnten sich an Land retten.'),'warn')}
  else{u.inb=null;u.inm=null;if(u.team===0&&G.t-(G.sinkMsg||-9)>3){G.sinkMsg=G.t;toast(tr('Das Schiff ist gesunken, die Ladung ist ertrunken.'),'warn')}kill(u)}}
/* Landtruppe läuft zum Schiff und steigt ein */
function boardGo(u,dt){const s=get(u.tid);
  if(!s||s.dead||s.team!==u.team||!UNITS[s.type].cap){u.state='idle';return}
  if(Math.hypot(u.x-s.x,u.y-s.y)<=u.r+s.r+BOARD_R){
    if(cargoOf(s)>=UNITS[s.type].cap){if(u.team===0)toast(tr('Das Schiff ist voll.'),'warn');u.state='idle';return}
    u.inb=s.id;u.inm=s.id;u.state='aboard';u.pf=null;u.q=[];u.loop=null;u.x=s.x;u.y=s.y;sel.delete(u.id);if(u.team===0){panelSig='';sfx('order')}return}
  if(moveToward(u,s.x,s.y,dt,s.id)&&Math.hypot(u.x-s.x,u.y-s.y)>u.r+s.r+BOARD_R+40){u.state='idle';if(u.team===0)toast(tr('Das Schiff liegt zu weit vom Ufer entfernt.'),'warn')}}
/* Ausladen: alle Passagiere an die nächsten freien Landfelder um das Schiff setzen */
function unloadShip(team,id,msg){
  if(NET.client&&team===0){NET.send({c:'unload',id});return true}
  const s=G.byId.get(id);if(!s||s.dead||s.kind!=='unit'||s.team!==team||!UNITS[s.type].cap)return false;
  const ps=G.ents.filter(e=>e.inb===s.id&&!e.dead);if(!ps.length)return false;
  const sp=landSpots(s.x,s.y,UNLOAD_R,ps.length);
  if(!sp.length){if(msg&&team===0){toast(tr('Hier ist kein Land zum Ausladen in der Nähe.'),'warn');sfx('error')}return false}
  ps.slice(0,sp.length).forEach((u,i)=>{u.inb=null;u.inm=null;u.x=sp[i].x;u.y=sp[i].y;u.state='idle';u.pf=null;u.manual=true});
  if(team===0){panelSig='';sfx('order');if(ps.length>sp.length)toast(tr('Nicht alle Truppen fanden Platz an Land.'),'warn')}
  return true}
function mineRelease(team,id){if(NET.client&&team===0){NET.send({c:'unmine',id});return}for(const e of G.ents)if(e.inm===id&&e.team===team&&!e.dead)mineOut(e)}
const cartWant=b=>Math.min(CART_MAX,(b.spec==='rails'?2:1)+(b.xc||0));
function buyCart(team,id){if(NET.client&&team===0){NET.send({c:'cart2',id});return true}const b=G.byId.get(id);if(!b||b.dead||b.team!==team||b.type!=='mine'||!b.built||b.empty||cartWant(b)>=CART_MAX||!pay(team,CART_COST))return false;b.xc=(b.xc||0)+1;b.cartT=0;if(team===0)sfx('built',b);return true}
function mineStock(b){return Object.values(b.st||{}).reduce((a,v)=>a+v,0)}
function mineCarts(){for(const b of G.ents){if(b.kind!=='bld'||b.type!=='mine'||!b.built||b.dead)continue;const want=cartWant(b),have=G.ents.filter(c=>c.type==='cart'&&!c.dead&&c.home===b.id).length;
  if(have<want&&!b.empty&&G.t>(b.cartT||0)){b.cartT=G.t+25;const c=addUnit('cart',b.team,b.x,b.y+b.r+8);c.home=b.id;c.state='haul'}}}
/* Sammeltempo eines Arbeiters an einem Vorkommen (Technologien, Nation, Ausbau, Stufe, Schwierigkeit) */
function gRate(u,n){const d=UNITS[u.type],gc=GATHER[n.rt];return .85*gc.rate*(1+G.tfx[u.team].gather+G.nfx[u.team].gather+((n.rt==='gold'||n.rt==='oil')?G.nfx[u.team].oilgold:0)+(d.naval?G.tfx[u.team].bgather+SF(u.team).bgather:0)+SF(u.team).gather)*(NODES[n.type].gm||1)*LVL.gather[u.lvl]*(u.team===1?DIFF[diff].gather:1)}
function canGather(u,x){const need=typeof x==='string'?(NEED_LVL[x]||0):(NODES[x.type].lvl!==undefined?NODES[x.type].lvl:(NEED_LVL[x.rt]||0));return u.lvl>=need}
const wkNeed=ep=>[14,22,30,40,46,50][Math.min(5,ep)]; /* Arbeiter, die für den Aufstieg aus Epoche ep nötig sind */
const wkCount=t=>G.ents.reduce((n,e)=>n+(!e.dead&&e.team===t&&e.kind==='unit'&&e.type==='worker'?1:0),0);
function advCost(team,ep){const c=EPOCHS[ep].cost;if(team!==1||G.mp)return c;const r={};for(const k in c)r[k]=Math.round(c[k]*AI_ADV_COST);return r}
function advance(team,nat){
  const ep0=G.epoch[team];
  /* Beim Schritt aus der Industriezeit in die Weltkriegszeit wählt man eine Nation (Verzweigung im Zeitalter-Baum) */
  if(ep0===5&&!G.nation[team]&&!nat){if(team===1)nat=Object.keys(NATIONS)[Math.floor(Math.random()*Object.keys(NATIONS).length)];else{if(typeof showNationPick==='function')showNationPick();return false}}
  if(NET.client&&team===0){NET.send({c:'adv',nation:nat});return true}
  const ep=G.epoch[team];if(ep>=EPOCHS.length-1||G.adv[team])return false;
  if(team===0&&G.jobs[0].length){toast(tr('Erst die laufenden Upgrades abwarten.'));sfx('error');return false}
  if(team===0&&pending(0).n){toast(tr('Erst alle Gebäude und Truppen auf Stufe {0} bringen.',LVLN[ep]));sfx('error');return false}
  if(team===0&&wkCount(0)<wkNeed(ep)){toast(tr('Für den Aufstieg brauchst du {0} Arbeiter.',wkNeed(ep)));sfx('error');return false}
  const c=advCost(team,ep);
  if(!pay(team,c)){if(team===0)toast(missing(team,c)+'.');return false}
  if(ep===5&&nat&&NATIONS[nat]){G.nation[team]=nat;G.nfx[team]=nationFx(nat);recount()}
  G.adv[team]={t:0,time:EPOCHS[ep].time};if(team===0){panelSig='';toast(tr('Aufstieg in die {0} begonnen.',tr(EPOCHS[ep+1].name)))}return true;
}
function validSpot(x,y,r,anyTerrain,ore,noAnimals){if(x<r+12||y<r+12||x>W-r-12||y>H-r-12)return false;if(!anyTerrain&&(!onLand(x,y)||!onLand(x+r,y)||!onLand(x-r,y)||!onLand(x,y+r)||!onLand(x,y-r)))return false;if(!anyTerrain&&slopeNear(x,y,r)>.9)return false;for(const e of (G.solids||G.ents)){if(e.dead||e.kind==='unit'||(noAnimals&&e.kind==='animal')||(ore&&e.kind==='node'&&MINE_RT[e.rt]==='mine'))continue;const q=e.r+r+5;if(Math.abs(e.x-x)>=q||Math.abs(e.y-y)>=q)continue;if(Math.hypot(e.x-x,e.y-y)<q)return false}return true}
/* freies Vorkommen (ohne Mine) für eine neue Mine, nächstes zuerst */
function mineFree(rt,x,y,team){if(G.epoch[team]<NEED_LVL[rt])return null;let best=null,bd=2600;for(const n of G.ents){if(n.kind!=='node'||n.dead||n.rt!==rt||(team===0&&!nodeKnown(n)))continue;const d=Math.hypot(n.x-x,n.y-y);if(d<bd&&!G.ents.some(b=>b.type==='mine'&&!b.dead&&Math.hypot(b.x-n.x,b.y-n.y)<12)&&validSpot(n.x,n.y,BLDS.mine.r,false,true)){bd=d;best=n}}return best}
/* Mine: rastet auf das nächste Stein-/Eisen-/Goldvorkommen ein (ohne eigene Mine darauf) */
function mineSnap(x,y){let best=null,bd=80;for(const n of G.ents){if(n.kind!=='node'||n.dead||MINE_RT[n.rt]!=='mine'||!nodeKnown(n))continue;const d=Math.hypot(n.x-x,n.y-y);if(d<bd&&!G.ents.some(b=>b.type==='mine'&&!b.dead&&Math.hypot(b.x-n.x,b.y-n.y)<12)){bd=d;best=n}}return best}
function separate(){
  const us=G.ents.filter(e=>e.kind==='unit'&&!e.dead&&!e.gar&&!e.inm&&!UNITS[e.type].air),CU=40,ug=new Map();
  us.forEach((u,i)=>{u._i=i;const k=((u.x/CU)|0)*4096+((u.y/CU)|0);const l=ug.get(k);if(l)l.push(u);else ug.set(k,[u])});
  for(const a of us){const cx=(a.x/CU)|0,cy=(a.y/CU)|0;
    for(let gx=cx-1;gx<=cx+1;gx++)for(let gy=cy-1;gy<=cy+1;gy++){const l=ug.get(gx*4096+gy);if(!l)continue;
      for(const b of l){if(b._i<=a._i)continue;let dx=b.x-a.x,dy=b.y-a.y;const m=a.r+b.r;if(Math.abs(dx)>m||Math.abs(dy)>m)continue;let d=Math.hypot(dx,dy);if(d>=m)continue;if(d<.01){dx=Math.random()-.5;dy=Math.random()-.5;d=Math.hypot(dx,dy)}const p=(m-d)/2*.8;a.x-=dx/d*p;a.y-=dy/d*p;b.x+=dx/d*p;b.y+=dy/d*p}}}
  const CS=64,sg=new Map();
  for(const o of G.solids){if(o.dead||(o.kind==='bld'&&BLDS[o.type].passable)||(o.kind==='node'&&(o.sea||o.type==='field')))continue;const rr=o.r+24;
    for(let gx=((o.x-rr)/CS)|0;gx<=((o.x+rr)/CS)|0;gx++)for(let gy=((o.y-rr)/CS)|0;gy<=((o.y+rr)/CS)|0;gy++){const k=gx*4096+gy,l=sg.get(k);if(l)l.push(o);else sg.set(k,[o])}}
  for(const u of us){const nav=!!UNITS[u.type].naval,l=sg.get(((u.x/CS)|0)*4096+((u.y/CS)|0));
    if(l)for(const o of l){if(o.dead||(o.sea&&!nav))continue;let dx=u.x-o.x,dy=u.y-o.y;const R=o.r+u.r;if(Math.abs(dx)>R||Math.abs(dy)>R)continue;let d=Math.hypot(dx,dy);if(d>=R)continue;if(d<.01){dx=1;dy=0;d=1}u.x=o.x+dx/d*R;u.y=o.y+dy/d*R}
    u.x=Math.max(u.r,Math.min(W-u.r,u.x));u.y=Math.max(u.r,Math.min(H-u.r,u.y));
    if(u.px!==undefined&&!terrOk(u.x,u.y,!!UNITS[u.type].naval)){u.x=u.px;u.y=u.py}}
}


/* ---------- Wilde Tiere ---------- */
/* Einfache Bewegung ohne Wegfindung: geradeaus, bei Hindernis seitlich gleiten oder ausweichen. Nur Land, keine Gebäude/Bäume. */
function animalMove(a,tx,ty,dt,spd){
  const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy);if(d<2)return true;
  const st=Math.min(d,spd*dt),ux=dx/d,uy=dy/d;let moved=false;
  /* Blickrichtung = tatsächlich gegangener Schritt (auch beim seitlichen Gleiten), sonst „krebsen“ die Tiere; winzige Gleitschritte zählen nicht als Bewegung */
  for(const[mx,my]of[[ux,uy],[ux,0],[0,uy],[ux*.5+uy*.7,uy*.5-ux*.7],[ux*.5-uy*.7,uy*.5+ux*.7]]){
    if(Math.hypot(mx,my)<.3)continue;
    const nx=a.x+mx*st,ny=a.y+my*st;if(terrAt(nx,ny)===(ANIMALS[a.type].water?1:2)&&navDyn[navCell(nx,ny)]===0){a.x=nx;a.y=ny;a.fa=Math.atan2(my,mx);a.mvT=G.t;moved=true;break}}
  a.stk=moved?Math.max(0,(a.stk||0)-dt):(a.stk||0)+dt;
  /* festgeklemmt (z. B. in/neben einem Vorkommen): nach 0,7 s zum nächsten freien Feld im Umkreis springen */
  if(!moved&&a.stk>.7){const okc=ANIMALS[a.type].water?1:2;outer:for(let r=10;r<=90;r+=10)for(let k=0;k<12;k++){const an=k/12*6.283,nx=a.x+Math.cos(an)*r,ny=a.y+Math.sin(an)*r;if(terrAt(nx,ny)===okc&&navDyn[navCell(nx,ny)]===0){a.x=nx;a.y=ny;a.stk=0;break outer}}}
  return false}
/* Krokodil: überfällt nur Einzelne am Ufer (keine Gruppe ab d.ambush.grp Einheiten), beisst höchstens d.ambush.bites mal, taucht dann ab und ruht d.ambush.rest Sekunden */
function crocGroup(a,t,d){let n=0;for(const e of G.ents)if(!e.dead&&e.kind==='unit'&&e.team>=0&&Math.abs(e.x-t.x)<55&&Math.abs(e.y-t.y)<55&&++n>=d.ambush.grp)return true;return false}
function updAnimal(a,dt){
  const d=ANIMALS[a.type];a.cd=Math.max(0,a.cd-dt);
  if(a.hp<a.maxHp&&a.state==='idle')a.hp=Math.min(a.maxHp,a.hp+dt*2);
  // Umgebung beobachten (nicht in jedem Schritt)
  a.th=(a.th||0)-dt;
  if(a.th<=0){a.th=.3+Math.random()*.1;let best=null,bd=1e9;const nb=[];
    for(const e of G.ents){if(e.dead||e.team<0||(e.kind!=='unit'&&e.kind!=='bld')||(e.kind==='unit'&&(UNITS[e.type].naval||e.type==='scout')))continue;const dd=Math.hypot(e.x-a.x,e.y-a.y)-e.r;if(dd<bd){bd=dd;best=e}if(!d.agg&&dd<d.flee+220&&nb.length<10)nb.push(e)}a.nb=nb;
    if(best){
      if(d.agg){if(a.state!=='chase'&&a.state!=='return'&&!(G.t<(a.noChase||0))&&best.kind==='unit'&&bd<d.agg&&!(d.ambush&&(G.t<(a.rest||0)||crocGroup(a,best,d)))&&Math.hypot(a.home.x-best.x,a.home.y-best.y)<d.leash){a.tid=best.id;a.state='chase';a.cgt=0;sfx('growl',a);
        if(d.pack)for(const o of G.ents)if(o.kind==='animal'&&o.type===a.type&&!o.dead&&o!==a&&o.state!=='chase'&&Math.hypot(o.x-a.x,o.y-a.y)<240){o.tid=best.id;o.state='chase'}}}
      else if(G.t>=(a.nofl||0)&&bd<d.flee*(a.state==='flee'?1.35:1)/* Flucht endet erst etwas weiter weg: kein Hin und Her am Rand */){if(a.state!=='flee')sfx('deer',a);a.state='flee';/* Gefahrenpunkt = Mitte aller nahen Bedrohungen (nicht nur die nächste), sonst läuft das Tier vom einen weg und dem anderen in die Arme */let sx=best.x,sy=best.y,sn=1;for(const o of a.nb||[]){if(o!==best&&Math.hypot(o.x-a.x,o.y-a.y)-o.r<d.flee*1.35){sx+=o.x;sy+=o.y;sn++}}a.thr={x:sx/sn,y:sy/sn};a.until=G.t+2.5}}}
  switch(a.state){
  case'idle':a.wt-=dt;if(a.wt<=0){const okc=d.water?1:2;let wp=null;for(let k=0;k<10&&!wp;k++){const ang=Math.random()*6.283,r=(.3+Math.random()*.7)*d.roam*(d.agg?1:1.8),x=a.home.x+Math.cos(ang)*r,y=a.home.y+Math.sin(ang)*r;if(terrAt(x,y)===okc&&navDyn[navCell(x,y)]===0&&!(a.nb&&a.nb.some(o=>Math.hypot(o.x-x,o.y-y)-o.r<d.flee+35))/* Ziel nie in der Scheuchzone von Gebäuden/Einheiten */&&terrAt((x+a.x)/2,(y+a.y)/2)===okc&&navDyn[navCell((x+a.x)/2,(y+a.y)/2)]===0)wp={x,y}}if(wp){a.wp=wp;a.state='wander';a.stk=0}else a.wt=1+Math.random()*2}break;
  case'wander':if(animalMove(a,a.wp.x,a.wp.y,dt,d.spd*.35)||a.stk>.6){a.state='idle';a.wt=2+Math.random()*5;a.stk=0}break;
  case'flee':{const t=a.thr||{x:a.x,y:a.y};if(G.t>a.until){a.state='idle';a.wt=1;a.home={x:a.x,y:a.y};a.fgo=null;break}
    /* Fluchtrichtung nur alle ~1,2 s neu wählen: weg von der Gefahr, aber nur über begehbares Land (Ufer/Fels/Hindernisse prüfen) – sonst pendelt das Tier */
    if(!a.fgo||G.t>(a.fT||0)||Math.hypot(a.fgo.x-a.x,a.fgo.y-a.y)<12){const okc=d.water?1:2,base=Math.atan2(a.y-t.y,a.x-t.x);let pick=null;
      /* je Richtung die freie Laufstrecke (bis 110 px) messen und die beste wählen: Gewicht = Länge, Richtung weg von der Gefahr zählt mehr. So findet das Tier auch in engen/gebogenen Uferstreifen einen Weg (früher: nur Richtungen mit 110 px ganz frei, sonst Stehenbleiben) */
      let bs=0;for(const k of[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,8]){const an=base+k*.4,cx=Math.cos(an),cy=Math.sin(an);let n=0;for(const L of[20,40,60,80,100,120]){if(terrAt(a.x+cx*L,a.y+cy*L)!==okc||navDyn[navCell(a.x+cx*L,a.y+cy*L)]!==0)break;n=L}
        if(n<40)continue;const sc=n*(1.3+Math.cos(k*.4))-(a.fbad&&Math.hypot(a.fbad.x-(a.x+cx*n),a.fbad.y-(a.y+cy*n))<30?60:0);if(sc>bs){bs=sc;pick={x:a.x+cx*n,y:a.y+cy*n}}}
      /* kam das Tier seit dem letzten Versuch kaum voran, den alten Zielpunkt meiden */
      if(a.fpos&&Math.hypot(a.fpos.x-a.x,a.fpos.y-a.y)<12&&a.fgo)a.fbad=a.fgo;a.fpos={x:a.x,y:a.y};
      a.fgo=pick;a.fT=G.t+1.2}
    if(a.fgo)animalMove(a,a.fgo.x,a.fgo.y,dt,d.spd);else{a.until=Math.min(a.until,G.t+.3);a.nofl=G.t+3/* eingekesselt: 3 s nicht erneut fliehen, sonst friert das Tier im Flucht-Zustand ein */}break}
  case'chase':{if(a.bt===undefined)a.bt=0;const t=get(a.tid);if(!t||Math.hypot(a.home.x-a.x,a.home.y-a.y)>d.leash||Math.hypot(t.x-a.x,t.y-a.y)>d.agg*2.4){a.state='return';a.tid=null;a.stk=0;a.noChase=G.t+10;break}
    const gap=Math.hypot(t.x-a.x,t.y-a.y)-a.r-t.r;
    if(gap<=d.rng){a.fa=Math.atan2(t.y-a.y,t.x-a.x);if(a.cd<=0){a.cd=d.cd;a.swing=G.t;sfx('hit',a);damage(t,d.atk,a);if(d.ambush&&(++a.bt>=d.ambush.bites||a.hp<a.maxHp*.4)){a.state='return';a.tid=null;a.stk=0;a.bt=0;a.rest=G.t+d.ambush.rest}}}
    else{animalMove(a,t.x,t.y,dt,d.spd);/* kommt das Tier nicht näher (Ufer, Fels): nach 3 s aufgeben statt am Rand zu pendeln */if(!(a.cgt>0)||gap<a.cg-6){a.cg=gap;a.cgt=G.t}else if(G.t-a.cgt>3){a.state='return';a.stk=0;a.noChase=G.t+10;a.cgt=0;break}if(a.stk>1.2){a.state='return';a.stk=0;a.noChase=G.t+10}}break}
  case'return':if(animalMove(a,a.home.x,a.home.y,dt,d.spd*.7)||Math.hypot(a.home.x-a.x,a.home.y-a.y)<24||a.stk>1.5){a.state='idle';a.wt=2;a.stk=0}break;
  }
}

/* Mauer-Pfosten: Mauerenden und Ecken bekommen einen höheren Turmpfosten (e.pc = "ab", je Ende 0/1) */
function wallPosts(){
  const ws=G.ents.filter(e=>!e.dead&&e.kind==='bld'&&(e.type==='wall'||e.type==='gate'));
  for(const e of ws){const a=e.ang||0;let pc='';
    for(const s of[-1,1]){const ex=e.x+Math.cos(a)*WALLHALF*s,ey=e.y+Math.sin(a)*WALLHALF*s;let post=1;
      for(const o of ws){if(o===e)continue;if(Math.hypot(o.x-ex,o.y-ey)<WALLHALF*1.35){const da=Math.abs(Math.atan2(Math.sin((o.ang||0)-a),Math.cos((o.ang||0)-a)));post=(da>.3&&da<Math.PI-.3)?1:0;if(!post)break}}
      pc+=post}
    e.pc=pc}}

function navStampSafe(e){sel.delete(e.id)}
