/* Ego-Ansicht (Paket J, Phase 1): in die Augen einer eigenen Einheit, eines eigenen Gebäudes (Wachturm = Aussicht mit Zoom) oder eines sichtbaren Tieres schauen.
   Nur Ansehen, rein lokal (Spielstand und Mehrspieler bleiben unberührt). camUpdate() ruft bei EGO.on egoCam() statt der freien Kamera. */
const EGO={on:false,e:null,yaw:0,pitch:0,zoom:1,eye:1.5,tower:false,saved:null,drag:null,ctl:false,mv:null,mvT:0,fire:0,bobP:0,bobA:0,sp:0,kick:0,kickK:1,hintT:0,aimT:0,tgt:null,tp:0,tpG:0,len:0};
/* Darf man in dieses Objekt schlüpfen? Eigene Dinge immer, Tiere nur wenn sie im sichtbaren Nebel-Bereich liegen (Nebel des Krieges wird nicht gespäht) */
EGO.can=e=>!!e&&!e.dead&&R3.ok&&(e.kind==='unit'&&e.team===0&&!e.inm||e.kind==='bld'&&e.team===0&&e.built&&e.type!=='wall'&&e.type!=='gate'&&e.type!=='trench'||e.kind==='animal'&&shown(e));
/* Steuerbar: nur eigene Einheit (kein Gebäude/Tier); Befehle laufen wie normale Spielerbefehle (command/giveOrder, im Mehrspieler als 'cmd') */
EGO.canCtl=e=>!!e&&e.kind==='unit'&&e.team===0&&!e.dead&&!e.upj;
EGO.pick=()=>{const l=[...sel].map(id=>G.ents.find(o=>o.id===id)).filter(Boolean);return l.find(EGO.can)||null};
/* an eine Figur/ein Gebäude "anheften": Augenhöhe aus der Modellhöhe, Steuerung nur bei eigenen Einheiten */
/* Augenhöhe aus dem Kopf-Knochen (bei Reitern der Kopf des Reiters); ohne Kopf aus der Modellhöhe. Die Modellhöhe allein taugt nicht: Speere und Fahnen zählen mit. */
EGO.headY=o=>{let y=0,ft=1e9;const v=new THREE.Vector3();o.obj.updateMatrixWorld(true);o.obj.traverse(b=>{if(b.isBone){b.getWorldPosition(v);if(/^Head$/i.test(b.name)&&v.y>y)y=v.y;if(/^Foot/i.test(b.name)&&v.y<ft)ft=v.y}});return y?y-o.obj.position.y:0};
EGO.feet=o=>{const l=[];o.obj.traverse(b=>{if(b.isBone&&/^Foot[._]?[LR]$/i.test(b.name)&&l.length<2)l.push(b)});return l.length===2?l:null};
EGO.attach=(e,o)=>{const bb=new THREE.Box3().setFromObject(o.obj),h=Math.max(.8,bb.max.y-o.obj.position.y),hy=e.kind==='unit'?EGO.headY(o):0;EGO.fig=o;EGO.ft=e.kind==='unit'?EGO.feet(o):null;EGO.ftS=0;EGO.len=e.kind==='bld'?0:Math.max(bb.max.x-bb.min.x,bb.max.z-bb.min.z);
  EGO.e=e;EGO.tower=e.type==='tower';EGO.ctl=EGO.canCtl(e);EGO.mv=null;if(EGO.ctl){sel.clear();sel.add(e.id)}EGO.eye=hy>.5?hy*1.07:h*(e.kind==='bld'?.94:.9);if(e.kind==='bld')EGO.tp=EGO.tpG=0;
  EGO.lx=e.x;EGO.ly=e.y;EGO.sp=0;EGO.hp0=e.hp;EGO.tgt=null;EGO.nextFire=0};
EGO.start=e=>{
  if(EGO.on||!EGO.can(e))return false;const o=R3.reg.get(entKey(e));if(!o)return false;
  EGO.attach(e,o);
  if(EGO.tower&&!G.mp&&G.speed!==1){EGO.speedBack=G.speed;G.speed=1;try{uiRefresh&&uiRefresh()}catch(_){}} /* Turm: Tempo 1, beim Verlassen zurück (David 24.10.) */
  EGO.zoom=1;EGO.pitch=EGO.tower?-.12:0;EGO.hintT=performance.now()+8000;
  EGO.yaw=e.fa!==undefined&&e.kind!=='bld'?Math.PI/2-e.fa:cam.yaw+Math.PI;
  EGO.saved={x:cam.x,y:cam.y,z:cam.z,yaw:cam.yaw,pitch:cam.pitch,tyaw:cam.tyaw,tpitch:cam.tpitch};
  EGO.nr=(EGO.nr||0)+1;EGO.on=true;document.body.classList.add('ego');EGO.ui();
  try{const p=cv.requestPointerLock&&cv.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(_){}
  panelSig='';return true};
EGO.stop=(pos)=>{
  if(!EGO.on)return;EGO.on=false;document.body.classList.remove('ego');const s=EGO.saved;
  if(EGO.speedBack){if(!G.mp)G.speed=EGO.speedBack;EGO.speedBack=0}
  if(s){Object.assign(cam,{x:s.x,y:s.y,z:s.z,yaw:s.yaw,pitch:s.pitch,tyaw:s.tyaw,tpitch:s.tpitch})}
  if(EGO.mv&&EGO.e&&!EGO.e.dead)EGO.go(0,0);const o=EGO.e&&R3.reg.get(entKey(EGO.e));if(o)o.obj.visible=true;if(EGO.rg){EGO.rg.visible=true;EGO.rg=null}EGO.clT=0;try{EGO.chunkLod()}catch(_){}EGO.e=null;EGO.tgt=null;EGO.ctl=false;EGO.mv=null;if(typeof ROOM!=='undefined'&&ROOM.apply)ROOM.apply();
  try{if(document.pointerLockElement)document.exitPointerLock()}catch(_){}
  if(R3.ok){r3.camera.fov=R3.FOV;r3.camera.updateProjectionMatrix();r3.camera.near=.8}
  R3.nodeT=0;EGO.ui();panelSig='';if(pos)centerOn(pos.x,pos.y)};
/* nächste/vorherige eigene Einheit (nach Nummer sortiert); aus Gebäude/Tier heraus: die erste bzw. letzte */
EGO.cycle=dir=>{const l=G.ents.filter(u=>u.kind==='unit'&&u.team===0&&u.type!=='cart'&&EGO.canCtl(u)&&!u.inm&&R3.reg.get(entKey(u))).sort((a,b)=>a.id-b.id);if(!l.length)return;
  let i=l.indexOf(EGO.e);i=i<0?(dir>0?0:l.length-1):(i+dir+l.length)%l.length;const n=l[i];if(n===EGO.e)return;
  if(EGO.mv&&EGO.e&&!EGO.e.dead)EGO.go(0,0);const o0=EGO.e&&R3.reg.get(entKey(EGO.e));if(o0)o0.obj.visible=true;
  EGO.attach(n,R3.reg.get(entKey(n)));EGO.pitch=0;EGO.yaw=n.fa!==undefined?Math.PI/2-n.fa:EGO.yaw;EGO.zoom=1;EGO.hintT=performance.now()+3000;EGO.txt();
  const h=document.getElementById('egohud');if(h){h.classList.add('sw');setTimeout(()=>h.classList.remove('sw'),260)}};
EGO.toggle=()=>{if(EGO.on)EGO.stop();else{const e=EGO.pick();if(e)EGO.start(e);else toast(tr('Wähle eine eigene Einheit, ein Gebäude oder ein sichtbares Tier.'),'warn')}};
EGO.ui=()=>{let el=document.getElementById('egohud');
  if(!el){el=document.createElement('div');el.id='egohud';el.innerHTML='<div class="eg-scope"></div><div class="eg-cross"></div><div class="eg-dot"></div><div class="eg-txt"></div><div class="eg-me"><b></b><div class="eg-bar"><i></i></div></div><div class="eg-tg" hidden><b></b><span></span><div class="eg-bar"><i></i></div></div>';document.getElementById('view').appendChild(el)}
  el.hidden=!EGO.on;if(EGO.on)EGO.txt()};
EGO.scopeOn=()=>EGO.tower||EGO.zoom>2.2;
EGO.txt=()=>{const el=document.querySelector('#egohud .eg-txt');if(!el||!EGO.e)return;const e=EGO.e,nm=e.kind==='bld'?(BLDS[e.type]&&BLDS[e.type].name)||e.type:e.kind==='unit'?(UNITS[e.type]&&UNITS[e.type].name)||e.type:(ANIMALS[e.type]&&ANIMALS[e.type].name)||e.type;
  const hud=document.getElementById('egohud');if(hud)hud.classList.toggle('scope',EGO.scopeOn());
  const kv=keyLabel(OPT.keys.ego||'v'),kn=keyLabel(OPT.keys.egoNext||'Tab'),full=performance.now()<EGO.hintT;
  const how=EGO.tower?tr('Klick/Leertaste: Turm feuert · Maus: umschauen · Mausrad: Zoom · Esc oder {0}: zurück',kv):EGO.ctl?(full?tr('WASD: gehen · Maus: umschauen · Klick/Leertaste: schlagen, schießen, sammeln · Rad heraus: Figur von hinten, hinein: Zoom · {1}: nächste Einheit · Esc oder {0}: zurück',kv,kn):tr('Esc oder {0}: zurück · {1}: nächste Einheit',kv,kn)):tr('Maus: umschauen · Mausrad: Zoom · Esc oder {0}: zurück',kv);
  el.textContent=tr('Ego-Ansicht: {0}',tr(nm))+' · '+how+(EGO.zoom>1.05?' · ×'+EGO.zoom.toFixed(1):'');el.classList.toggle('quiet',!full&&!EGO.tower)};
/* Nachlade-Anzeige im Turm (#egohud .eg-rl): Balken füllt sich, solange der Turm nachlädt */
EGO.reloadUi=dt=>{const hud=document.getElementById('egohud');if(!hud)return;let el=hud.querySelector('.eg-rl');
  const e=EGO.e,ud=e&&e.kind==='unit'&&UNITS[e.type],bd=e&&e.kind==='bld'&&BLDS[e.type]&&BLDS[e.type].shoot,now=performance.now();
  if(!EGO.on||!e||!(bd||(EGO.ctl&&ud&&ud.atk>0))){if(el)el.hidden=true;if(EGO.on)EGO.hudTick(hud,now);return}
  if(!el){el=document.createElement('div');el.className='eg-rl';el.innerHTML='<i></i>';hud.appendChild(el)}
  const cd=bd?bd.cd*(e.spec==='obs'?1.3:1):ud.cd;let f=1;if(NET.client){const rem=Math.max(EGO.nextFire>now?EGO.nextFire-now:0,(e.cd||0)*1000);f=rem>0?Math.max(0,1-rem/(cd*1000)):1}else f=e.cd>0?1-e.cd/cd:1;
  el.hidden=false;EGO.bar(el.firstChild,f);el.classList.toggle('ready',f>=1);
  if(EGO.flash>0){EGO.flash=0;hud.classList.add('shot');setTimeout(()=>hud.classList.remove('shot'),120)}
  EGO.hudTick(hud,now)};
/* HUD: eigenes Leben, Ziel im Fadenkreuz (Name, Leben, Entfernung, in Reichweite), Hinweiszeile verblasst nach dem Einstieg */
EGO.inRange=t=>{const e=EGO.e;if(!e||!t)return false;const d=e.kind==='unit'?UNITS[e.type]:(BLDS[e.type]||{}).shoot;if(!d)return false;
  const g=Math.hypot(t.x-e.x,t.y-e.y)-(e.kind==='unit'?e.r+(t.r||0):0);return g<=d.rng*(e.spec==='def'?1.3:e.spec==='obs'?.8:1)};
/* nur bei Änderung schreiben, sonst malt der Browser die Anzeige in jedem Bild neu */
EGO.put=(el,x)=>{if(el._x!==x){el._x=x;el.textContent=x}};
EGO.bar=(el,f)=>{const w=Math.round(Math.max(0,Math.min(1,f))*100)+'%';if(el._w!==w){el._w=w;el.style.width=w}};
EGO.hudTick=(hud,now)=>{const e=EGO.e;if(!e)return;
  if(now-EGO.aimT>110){EGO.aimT=now;EGO.tgt=(EGO.ctl||EGO.tower)?EGO.aim():null;if(EGO.hintT&&now>EGO.hintT){EGO.hintT=0;EGO.txt()}}
  const me=hud.querySelector('.eg-me'),tg=hud.querySelector('.eg-tg'),dot=hud.querySelector('.eg-dot');
  if(e.maxHp>0&&e.hp!==undefined){me.hidden=false;EGO.put(me.firstChild,tr(e.kind==='bld'?(BLDS[e.type]||{}).name||e.type:(UNITS[e.type]||ANIMALS[e.type]||{}).name||e.type)+' '+Math.max(0,Math.round(e.hp))+'/'+Math.round(e.maxHp));
    EGO.bar(me.querySelector('i'),e.hp/e.maxHp);if(e.hp<EGO.hp0-.4){hud.classList.add('hurt');setTimeout(()=>hud.classList.remove('hurt'),220)}EGO.hp0=e.hp}else me.hidden=true;
  const t=EGO.tgt;if(t&&!t.dead&&shown(t)){const nm=t.kind==='node'?(NODES[t.type]||{}).name||t.type:t.kind==='bld'?(BLDS[t.type]||{}).name||t.type:t.kind==='unit'?(UNITS[t.type]||{}).name||t.type:(ANIMALS[t.type]||{}).name||t.type;
    const foe=t.kind!=='node'&&t.team!==0,dist=Math.round(Math.hypot(t.x-e.x,t.y-e.y)/10);tg.hidden=false;tg.classList.toggle('foe',foe);
    EGO.put(tg.firstChild,tr(nm));EGO.put(tg.children[1],(t.kind==='node'?tr('Vorrat {0}',Math.round(t.amount||0)):t.maxHp?Math.max(0,Math.round(t.hp))+'/'+Math.round(t.maxHp):'')+' · '+tr('{0} m',dist));
    const bar=tg.querySelector('.eg-bar');bar.hidden=!(t.maxHp>0);if(t.maxHp>0)EGO.bar(bar.firstChild,t.hp/t.maxHp);
    dot.classList.toggle('in',foe&&EGO.inRange(t))}else{tg.hidden=true;dot.classList.remove('in')}};
/* Befehl wie vom Spieler: nur diese Einheit auswählen, command() (Wegfindung, Kollision, im Mehrspieler 'cmd' mit Wächter) */
EGO.order=(x,y,t)=>{const e=EGO.e;if(!e||!EGO.ctl||e.dead)return;if(!(sel.size===1&&sel.has(e.id))){sel.clear();sel.add(e.id)}
  NET.tgtSet=true;NET.tgt=t||null;try{command(x,y,false)}finally{NET.tgtSet=false;NET.tgt=null}};
/* Gehen: Richtung relativ zum Blick (vor = (sin yaw, cos yaw)), Ziel kurz vor der Figur */
EGO.go=(f,r)=>{const e=EGO.e;if(!e)return;let dx=Math.sin(EGO.yaw)*f-Math.cos(EGO.yaw)*r,dy=Math.cos(EGO.yaw)*f+Math.sin(EGO.yaw)*r;const l=Math.hypot(dx,dy);
  if(!l){EGO.order(e.x,e.y,null);EGO.mv=null;return}const L=70;EGO.order(e.x+dx/l*L,e.y+dy/l*L,null);EGO.mv=[f,r];EGO.mvT=0};
/* anvisiertes Ziel: kleinster Winkel zur Blickrichtung (nur sichtbare Dinge, kein Nebel-Spähen) */
EGO.aim=()=>{const e=EGO.e,o=e&&R3.reg.get(entKey(e));if(!o)return null;const cp=Math.cos(EGO.pitch),dir=[cp*Math.sin(EGO.yaw),Math.sin(EGO.pitch),cp*Math.cos(EGO.yaw)],S=R3.S,wk=!!(UNITS[e.type]||{}).gather,tp=EGO.tp>.3&&EGO.cp,ox=tp?EGO.cp.x:o.obj.position.x,oz=tp?EGO.cp.z:o.obj.position.z,ey=tp?EGO.cp.y:Math.max(o.obj.position.y,hAt(e.x,e.y))+EGO.eye;let best=null,ba=.16/Math.sqrt(EGO.zoom);
  for(const t of G.ents){if(t.dead||t===e||!shown(t))continue;
    const ok=t.kind==='node'?(wk&&nodeKnown(t)&&nodeEpochOk(t,0)):(t.team===1&&(t.kind==='unit'||t.kind==='bld')||t.kind==='animal');if(!ok)continue;
    if(tp&&(t.x/S-o.obj.position.x)*dir[0]+(t.y/S-o.obj.position.z)*dir[2]<-.5)continue;/* Schulterblick: nichts hinter der Figur */
    const vx=t.x/S-ox,vz=t.y/S-oz,to=R3.reg.get(entKey(t)),vy=Math.max(to?to.obj.position.y:0,hAt(t.x,t.y))+1.2-ey,d=Math.hypot(vx,vy,vz);if(d<.1||d*S>360)continue;
    const a=Math.acos(Math.max(-1,Math.min(1,(vx*dir[0]+vy*dir[1]+vz*dir[2])/d)));const ar=Math.atan((t.r||8)/S/d);if(a-ar<ba&&EGO.clear(ox,ey,oz,t.x/S,vy+ey,t.y/S)){ba=a-ar;best=t}}
  return best};
/* einfacher Sichttest: Gelände (hAt) zwischen Auge und Ziel darf die Sichtlinie nicht überragen (Berge/Hügel verdecken) */
EGO.clear=(x0,y0,z0,x1,y1,z1)=>{for(let i=1;i<8;i++){const f=i/8,gx=(x0+(x1-x0)*f)*R3.S,gz=(z0+(z1-z0)*f)*R3.S;if(Math.max(0,hAt(gx,gz))>y0+(y1-y0)*f+.15)return false}return true};
EGO.act=()=>{if(EGO.tower&&EGO.e&&EGO.e.kind==='bld'){EGO.shoot();return}if(!EGO.ctl)return;const e=EGO.e,d=UNITS[e.type],t=EGO.aim();if(!t){toast(tr('Kein Ziel im Fadenkreuz.'),'warn');return}
  const foe=t.kind!=='node'&&t.team!==0;if(foe&&d.atk>0&&EGO.inRange(t)){EGO.strike(t);return}EGO.order(t.x,t.y,t)};
/* Schlag/Schuss der eigenen Einheit auf das Ziel im Fadenkreuz (Reichweite/Schaden/Nachladezeit wie im normalen Kampf, siehe unitStrike) */
EGO.strike=t=>{const e=EGO.e,d=UNITS[e.type],now=performance.now();
  if(NET.client){if(EGO.nextFire>now)return;EGO.nextFire=now+d.cd*1000;unitStrike(0,e.id,t.id);EGO.fx(d);return}
  if(unitStrike(0,e.id,t.id))EGO.fx(d)};
EGO.fx=d=>{EGO.flash=1;EGO.kick=1;EGO.kickK=(d.ranged||d.air)?-.5:1};
/* Turm: Schuss auf das Ziel im Fadenkreuz (nur Feinde/Tiere; gleiche Sichtprüfung wie die Zielwahl). Nachladen = b.cd des Turms. */
EGO.aimFoe=()=>{const t=EGO.aim();return t&&(t.kind==='unit'||t.kind==='animal'||t.kind==='bld')&&t.team!==0?t:null};
EGO.aimPoint=()=>{const e=EGO.e,o=e&&R3.reg.get(entKey(e));if(!o)return null;const cp=Math.cos(EGO.pitch),dx=cp*Math.sin(EGO.yaw),dy=Math.sin(EGO.pitch),dz=cp*Math.cos(EGO.yaw),S=R3.S;let x=o.obj.position.x,y=Math.max(o.obj.position.y,hAt(e.x,e.y))+EGO.eye,z=o.obj.position.z;
  for(let i=0;i<120;i++){x+=dx*.5;y+=dy*.5;z+=dz*.5;if(Math.max(0,hAt(x*S,z*S))>y)break}return{x:x*S,y:z*S}};
EGO.shoot=()=>{const b=EGO.e;if(!b||b.kind!=='bld'||!BLDS[b.type].shoot)return;const t=EGO.aimFoe();
  if(!t){/* kein Ziel im Fadenkreuz: trotzdem schiessen, Pfeil fliegt in Blickrichtung */const P=EGO.aimPoint();if(!P)return;
    if(NET.client){b.manT=G.t+2.5;if(!(EGO.nextFire>performance.now())){EGO.nextFire=performance.now()+BLDS[b.type].shoot.cd*1000;towerFire(0,b.id,0,P.x,P.y);EGO.flash=1}return}
    if(towerFire(0,b.id,0,P.x,P.y))EGO.flash=1;return}
  if(NET.client){b.manT=G.t+2.5;if(!(EGO.nextFire>performance.now())){EGO.nextFire=performance.now()+BLDS[b.type].shoot.cd*1000;towerFire(0,b.id,t.id);EGO.flash=1}return}
  if(towerFire(0,b.id,t.id))EGO.flash=1;else if(b.cd>0)EGO.flash=EGO.flash||0;else toast(tr('Ziel ausser Reichweite.'),'warn')};
EGO.tick=dt=>{EGO.reloadUi(dt);if(!EGO.on||!EGO.ctl||!EGO.e||(typeof menuOpen!=='undefined'&&menuOpen))return;
  const f=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0),r=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0);
  if(f||r){EGO.mvT-=dt;const ch=!EGO.mv||EGO.mv[0]!==f||EGO.mv[1]!==r;if(ch||EGO.mvT<=0||EGO.yawSent===undefined||Math.abs(EGO.yaw-EGO.yawSent)>.12){EGO.go(f,r);EGO.mvT=.25;EGO.yawSent=EGO.yaw}}
  else if(EGO.mv){EGO.go(0,0)}};
/* Himmel der Ego-Ansicht: Verlauf Horizont (= Nebelfarbe, damit der Horizont nahtlos wird) → Zenit, Sonne mit Glanz, weiche Wolken; folgt der Kamera, nur in der Ego-Ansicht sichtbar */
/* Gelände in der Ego-Ansicht: nahe Stücke fein, ferne grob (nach Abstand zum Auge, statt global nach Zoom); reset = zurück zum Zustand der freien Kamera */
EGO.chunkLod=(ex,ez)=>{
  if(ex===undefined)R3.figLod=undefined;else{R3.figLod=false;for(const u of G.ents)if((u.kind==='unit'||u.kind==='animal')&&!u.dead){const o=R3.reg.get(entKey(u));if(!o)continue;const far=Math.hypot(u.x/R3.S-ex,u.y/R3.S-ez)>26;if(o.egL!==far||o.egK!==EGO.nr){o.egL=far;o.egK=EGO.nr;r3UnitLod(o.obj,far)}}}/* Figuren: nah volle Fassung */
  for(const gp of R3.chunkGrps||[])for(const c of gp.children){const u=c.userData;if(!u.lo)continue;
  if(u.cx===undefined){const b=u.hi.boundingBox;u.cx=(b.min.x+b.max.x)/2;u.cz=(b.min.z+b.max.z)/2}
  const g=ex===undefined?(R3.lodOn?u.lo:u.hi):((u.cx-ex)*(u.cx-ex)+(u.cz-ez)*(u.cz-ez)>2500?u.lo:u.hi);if(c.geometry!==g)c.geometry=g}};
/* Kamera aus den Augen (statt camUpdate der freien Kamera) */
function egoCam(){
  const e=EGO.e,o=e&&R3.reg.get(entKey(e));if(!o||e.dead||!EGO.can(e)){if(e&&e.team===0&&e.kind==='unit'&&e.dead)toast(tr('Deine Einheit ist gefallen.'),'warn');else if(e&&e.kind==='animal'&&!e.dead)toast(tr('Das Tier ist ausser Sicht.'));EGO.stop(e&&e.dead?{x:e.x,y:e.y}:null);return}
  if(typeof ROOM!=='undefined'){if(ROOM.g&&ROOM.g.visible)ROOM.g.visible=false;if(ROOM.board&&ROOM.board.visible)ROOM.board.visible=false;if(ROOM.spot&&ROOM.spot.visible)ROOM.spot.visible=false}/* Raum-Foto nicht zeigen: Blick über den Kartenrand = Himmelsfarbe statt Foto */
  {const A=R3.atmo;r3.scene.background=EGO.bg||(EGO.bg=new THREE.Color());const fh=R3.fogNow||(A?A.fog:0x9db8c4);EGO.bg.set(fh);r3.scene.fog.color.set(fh);/* Himmel: SKY.dom (sky3d.js) */}
  const{camera,sun}=r3,S=R3.S,p=o.obj.position,gy=Math.max(0,hAt(e.x,e.y));
  const now=performance.now(),dtm=Math.min(.1,Math.max(.001,(now-(EGO.bt||now))/1000));EGO.bt=now;
  /* Kopf-Wippen beim Gehen (nur Fußtruppen am Boden, Option) und kurzer Rückstoß beim Schlag/Schuss */
  const ud=e.kind==='unit'&&UNITS[e.type]||{},spn=Math.hypot(e.x-EGO.lx,e.y-EGO.ly)/dtm;EGO.lx=e.x;EGO.ly=e.y;EGO.sp+=(Math.min(spn,140)-EGO.sp)*Math.min(1,dtm*6);
  EGO.bobA+=((OPT.egoBob&&EGO.ctl&&!ud.air&&!ud.naval&&EGO.sp>8?1:0)-EGO.bobA)*Math.min(1,dtm*8);EGO.bobP+=dtm*EGO.sp*.1;EGO.kick=Math.max(0,EGO.kick-dtm*4.5);
  EGO.steps(e,o,ud);
  const rk=o.rig&&o.rig.rueck,bob=rk?(OPT.egoBob?(o.rig.rider.g.position.y-rk.p.y)*o.rig.g.scale.x*.8:0):Math.sin(EGO.bobP*2)*.045*EGO.bobA/Math.sqrt(EGO.zoom),roll=Math.cos(EGO.bobP)*.012*EGO.bobA,kk=EGO.kick*EGO.kick*.07*EGO.kickK;
  const ex=p.x,ez=p.z,ey=Math.max(p.y,gy)+EGO.eye+bob,cp=Math.cos(EGO.pitch),sy=Math.sin(EGO.yaw),cy=Math.cos(EGO.yaw);
  camera.aspect=VW/VH;camera.fov=R3.FOV*1.5/EGO.zoom;camera.near=.15;camera.updateProjectionMatrix();
  /* Schulterblick (Mausrad heraus): Kamera hinter und rechts neben der Figur, weicht Gelände und Gebäuden aus */
  EGO.tp+=(EGO.tpG-EGO.tp)*Math.min(1,dtm*9);if(EGO.tpG===0&&EGO.tp<.35)EGO.tp=0;
  if(EGO.tp>0){const sp=EGO.sm||(EGO.sm={x:ex,y:ey,z:ez,id:e.id});if(sp.id!==e.id||Math.hypot(sp.x-ex,sp.z-ez)>6){sp.x=ex;sp.y=ey;sp.z=ez;sp.id=e.id}
    const f=1-Math.exp(-dtm*14);sp.x+=(ex-sp.x)*f;sp.y+=(ey-bob-sp.y)*(1-Math.exp(-dtm*8));sp.z+=(ez-sp.z)*f;
    const D=EGO.tp,rs=Math.min(1.1,.32+D*.12)*Math.min(1,D),up=.12*D,bx=-cp*sy,by=-Math.sin(EGO.pitch),bz=-cp*cy,px=sp.x-cy*rs,pz=sp.z+sy*rs;let d=D;
    const near=[];for(const b of G.ents)if(b.kind==='bld'&&!b.dead&&b.type!=='farm'&&Math.hypot(b.x-e.x,b.y-e.y)<(b.r||20)+D*S+20){const bo=R3.reg.get(entKey(b));near.push([b.x/S,b.y/S,(b.r||20)/S*.95,Math.max(0,hAt(b.x,b.y))+((bo&&bo.rig&&bo.rig.h)||(bo&&bo.obj.userData.h)||6)])}
    for(let i=1;i<=12;i++){const q=D*i/12,x=px+bx*q,y=sp.y+up*q/D+by*q,z=pz+bz*q;if(Math.max(0,hAt(x*S,z*S))+.3>y||near.some(b=>y<b[3]&&(x-b[0])*(x-b[0])+(z-b[1])*(z-b[1])<b[2]*b[2])){d=D*(i-1)/12;break}}
    d=Math.max(.5,d);EGO.dd=EGO.dd===undefined||d<EGO.dd?d:EGO.dd+(d-EGO.dd)*Math.min(1,dtm*4);d=EGO.dd;
    EGO.cp={x:px+bx*d,y:Math.max(sp.y+up*d/D+by*d,Math.max(0,hAt((px+bx*d)*S,(pz+bz*d)*S))+.25),z:pz+bz*d}}else{EGO.cp=null;EGO.dd=undefined;EGO.sm=null}
  const X=EGO.cp?EGO.cp.x:ex,Y=EGO.cp?EGO.cp.y:ey,Z=EGO.cp?EGO.cp.z:ez;
  camera.position.set(X,Y,Z);camera.up.set(Math.sin(roll)*Math.cos(EGO.yaw),Math.cos(roll),-Math.sin(roll)*Math.sin(EGO.yaw));camera.lookAt(X+cp*sy,Y+Math.sin(EGO.pitch-kk),Z+cp*cy);camera.updateMatrixWorld();
  const reach=(EGO.tower?420:280)*Math.sqrt(Math.max(1,EGO.zoom));/* Zeichenweite in Welteinheiten: Nebel + Auslassen (Leistung) */
  r3.scene.fog.near=reach*.3;r3.scene.fog.far=reach;R3.farT=reach*1.05;R3.cull=reach*1.02*S;R3.fl=1;if(!EGO.clT||performance.now()>EGO.clT){EGO.clT=performance.now()+250;EGO.chunkLod(ex,ez)}R3.cx=e.x;R3.cy=e.y;
  R3.k=(VH/(2*Math.tan(camera.fov*Math.PI/360)*30))/S;
  const b=Math.min(120,reach*.5);sun.position.set(ex+R3.sd[0]*b,ey+R3.sd[1]*b,ez+R3.sd[2]*b);sun.target.position.set(ex,gy,ez);sun.target.updateMatrixWorld();
  const sc=sun.shadow.camera;sc.left=sc.bottom=-b;sc.right=sc.top=b;sc.near=1;sc.far=b*3.2;sc.updateProjectionMatrix();
  /* sichtbarer Ausschnitt für das Zeichnen = Quadrat um das Auge */
  const r=R3.cull;R3.view={x0:e.x-r,x1:e.x+r,y0:e.y-r,y1:e.y+r};EGO.vmUpdate(dtm)}
/* Waffe im Bild (Ego, eigene Einheit): das echte Waffenmodell der Figur (EKMODELS.held) steht unten im Bild. Eigener Zeichendurchgang nach der Welt
   (Tiefe gelöscht, deshalb taucht sie nie in Wände/Gelände ein), eigene Kamera mit festem Blickwinkel (Zoom ändert die Grösse nicht), Lichter aus der Welt kopiert.
   Haltung je Datei in VMP: len = längste Seite im Bild, fix = Drehung, die die Spitze nach +Y legt (Grad), grip = Griffstelle als Anteil der Länge von unten,
   at = Griffpunkt im Bild (x rechts, y oben, z vorn = negativ), tilt = [Spitze nach vorn, Spitze zur Mitte] in Grad, how = Bewegung beim Angriff (melee/thrust/shoot/none). */
const VMP={
 'waffen/Sword_1_A.glb':{len:.62,fix:[0,90,0],grip:.12,at:[.30,-.36,-.62],tilt:[40,16],how:'melee'},
 'poly/schwert.glb':{len:.62,fix:[0,90,0],grip:.12,at:[.30,-.36,-.62],tilt:[40,16],how:'melee'},
 'poly/saebel.glb':{len:.62,fix:[0,90,0],grip:.12,at:[.30,-.36,-.62],tilt:[40,16],how:'melee'},
 'waffen/BattleAxe_1_1_A.glb':{len:.62,fix:[0,90,0],grip:.2,at:[.30,-.36,-.62],tilt:[40,12],how:'melee'},
 'waffen/SpikedClub_1_A.glb':{len:.55,fix:[0,0,0],grip:.15,at:[.30,-.36,-.62],tilt:[40,14],how:'melee'},
 'neu/Wooden Torch.glb':{len:.7,fix:[0,0,0],grip:.15,at:[.30,-.36,-.62],tilt:[38,14],how:'melee'},
 'neu/Spear.glb':{len:1.5,fix:[0,0,0],grip:.3,at:[.30,-.34,-.6],tilt:[66,10],how:'thrust'},
 'waffen/DruidStaff_2_1_A.glb':{len:.95,fix:[0,0,0],grip:.3,at:[.30,-.34,-.6],tilt:[48,10],how:'melee'},
 'waffen/Bow_1_1_A_001.glb':{len:.62,fix:[-90,0,0],grip:.5,at:[-.24,-.2,-.7],tilt:[0,-5],yaw:-28,how:'shoot'},
 'neu/Wooden Bow.glb':{len:.62,fix:[0,0,0],grip:.5,at:[-.24,-.2,-.7],tilt:[0,-5],yaw:-28,how:'shoot'},
 'poly/muskete.glb':{len:1.15,fix:[0,0,90],grip:.27,at:[.2,-.22,-.5],tilt:[78,-6],how:'shoot'},
 'poly/drachenschild.glb':{len:.42,fix:[0,-90,0],grip:.5,at:[-.36,-.17,-.64],tilt:[0,-8],how:'none'},
 'poly/gewehr.glb':{len:1,fix:[0,0,90],grip:.3,at:[.2,-.22,-.5],tilt:[78,-6],how:'shoot'},
 'neu/Assault Rifle.glb':{len:.8,fix:[0,0,90],grip:.3,at:[.2,-.22,-.5],tilt:[78,-6],how:'shoot'},
 'archiv/Submachine Gun.glb':{len:.4,fix:[0,0,90],grip:.3,at:[.2,-.2,-.5],tilt:[78,-6],how:'shoot'},
 'poly/axt.glb':{len:.62,fix:[0,180,0],grip:.15,at:[.30,-.34,-.62],tilt:[34,12],how:'tool'},
 'poly/hammer.glb':{len:.4,fix:[0,0,0],grip:.12,at:[.36,-.3,-.64],tilt:[30,12],how:'tool'},
 'neu/Scythe.glb':{len:.8,fix:[0,180,0],grip:.25,at:[.36,-.3,-.64],tilt:[40,14],how:'tool'},
 'waffen/Shield_1_A.glb':{len:.3,fix:[0,-90,0],grip:.5,at:[-.36,-.17,-.64],tilt:[0,-8],how:'none'},
 'waffen/Shield_2_A.glb':{len:.3,fix:[0,-90,0],grip:.5,at:[-.36,-.17,-.64],tilt:[0,-8],how:'none'}};
{/* Waffenkammer (models/poly, in Metern, Spitze = +Y bzw. Lauf = +X) */
 const stich={fix:[0,40,0],at:[.30,-.34,-.6],tilt:[66,10],how:'thrust'},hieb={fix:[0,60,0],at:[.30,-.36,-.62],tilt:[40,16],how:'melee'},schild={fix:[0,-90,0],grip:.5,at:[-.36,-.17,-.64],tilt:[0,-8],how:'none'},lauf={fix:[90,90,0],at:[.2,-.22,-.5],tilt:[78,-6],how:'shoot'},bogen={fix:[0,90,0],grip:.5,at:[-.24,-.2,-.7],tilt:[0,-5],yaw:-28,how:'shoot'},ernte={fix:[0,180,0],at:[.36,-.3,-.64],tilt:[40,14],how:'tool'};
 for(const[f,b,o]of[['speer_stein',stich,{len:1.6,grip:.4}],['speer_bronze',stich,{len:1.7,grip:.4}],['speer_eisen',stich,{len:1.75,grip:.4}],['speer_fluegel',stich,{len:1.75,grip:.4}],['hellebarde',stich,{len:1.8,grip:.42}],
  ['keule',hieb,{len:.66,grip:.2}],['stachelkeule',hieb,{len:.72,grip:.28}],['blattschwert',hieb,{len:.66,grip:.1}],['schleuder',hieb,{len:.5,grip:.86,tilt:[4,6],at:[.27,-.1,-.62]}],['kelle',hieb,{len:1.25,grip:.56,fix:[0,-60,0],tilt:[34,8]}],['kelle_alt',hieb,{len:1.25,grip:.56,fix:[0,-60,0],tilt:[34,8]}],
  ['rundschild',schild,{len:.4}],['langschild',schild,{len:.52}],['dreieckschild',schild,{len:.46}],['tartsche',schild,{len:.36}],['bogen',bogen,{len:.8}],['reiterbogen',bogen,{len:.7}],['armbrust',lauf,{len:.72,grip:.4,at:[.16,-.2,-.46]}],['mp',lauf,{len:.66,grip:.42}],['mg',lauf,{len:.95,grip:.35,at:[.2,-.24,-.5]}],
  ['tasche',schild,{fix:[0,0,0],len:.3,grip:.97,at:[.34,-.2,-.7],tilt:[0,0]}],['horn',schild,{fix:[0,-60,0],len:.3,grip:.5,at:[.32,-.24,-.62],tilt:[10,20]}],['fernrohr',schild,{fix:[0,0,0],len:.3,grip:.45,at:[.28,-.26,-.6],tilt:[52,14]}],['sense',ernte,{len:1.15,grip:.42}],['sense_stein',ernte,{len:1.15,grip:.42}]])VMP['poly/'+f+'.glb']={...b,...o}}
EGO.vmMake=()=>{const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(58,1,.05,30),g=new THREE.Group(),hemi=new THREE.HemisphereLight(0xffffff,0x666666,1),sun=new THREE.DirectionalLight(0xffffff,1);
  scene.add(g,hemi,sun,sun.target);if(r3.scene.environment)scene.environment=r3.scene.environment;
  return{scene,cam,g,hemi,sun,items:[],key:'',on:false,sw:0,swK:'melee',cd:0,yaw:0,pitch:0,sx:0,sy:0,fa:0}};
/* Waffen der Einheit aufbauen (einmal je Einheit/Stufe) */
EGO.vmBuild=e=>{const vm=EGO.vm,D=Math.PI/180;for(const it of vm.items)vm.g.remove(it.piv);vm.items=[];
  const wk=!!(UNITS[e.type]||{}).gather;/* Arbeiter zeigen das Werkzeug der letzten Tätigkeit (vm.kd), alle anderen ihre Waffe */
  const list=e.kind==='unit'&&typeof EKMODELS!=='undefined'?(wk?[EKMODELS.heldTool&&EKMODELS.heldTool(e,vm.kd||'')].filter(Boolean):EKMODELS.held?EKMODELS.held(e):[]):[];
  for(const h of list){const P=VMP[h.file+'|'+(h.kind||'')]||VMP[h.file];if(!P)continue;
    const inner=new THREE.Group(),piv=new THREE.Group();inner.rotation.set(P.fix[0]*D,P.fix[1]*D,P.fix[2]*D);inner.add(h.p);piv.add(inner);vm.g.add(piv);
    inner.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(inner),s=b.getSize(new THREE.Vector3()),k=P.len/Math.max(s.x,s.y,s.z,.01);
    inner.scale.setScalar(k);inner.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(inner),c=b2.getCenter(new THREE.Vector3());
    inner.position.set(-c.x,-(b2.min.y+(b2.max.y-b2.min.y)*P.grip),-c.z);
    vm.items.push({piv,P,side:h.side,tool:!!h.kind})}
  vm.key=e.id+'|'+(e.lvl||0)+'|'+(wk?vm.kd||'':'')+'|'+list.length};
/* je Bild: Haltung (Wippen, Nachschwingen, Schlag/Schuss), Lichter, Sichtbarkeit */
EGO.vmUpdate=dt=>{const e=EGO.e;if(!e||e.kind!=='unit'||!r3.camera){if(EGO.vm)EGO.vm.on=false;return}
  const vm=EGO.vm||(EGO.vm=EGO.vmMake());
  const wk=!!(UNITS[e.type]||{}).gather;if(vm.eid!==e.id){vm.eid=e.id;vm.kd=''}if(wk){const k=wkKind(e);if(k)vm.kd=k}
  const key=e.id+'|'+(e.lvl||0)+'|'+(wk?vm.kd:'');if(!vm.key.startsWith(key+'|')||(!vm.items.length&&EGO.vmRetry<performance.now())){EGO.vmRetry=performance.now()+2000;EGO.vmBuild(e)}
  vm.on=vm.items.length>0&&EGO.tp<=0&&EGO.zoom<1.5&&!EGO.tower&&OPT.egoWeapon!==false;if(!vm.on)return;const D=Math.PI/180;
  const cam=r3.camera,a=VW/VH;if(vm.cam.aspect!==a){vm.cam.aspect=a;vm.cam.updateProjectionMatrix()}
  /* Nachschwingen: Blickdrehung zieht die Waffe kurz in die Gegenrichtung */
  let dy=EGO.yaw-vm.yaw,dp=EGO.pitch-vm.pitch;vm.yaw=EGO.yaw;vm.pitch=EGO.pitch;dy=Math.max(-.25,Math.min(.25,dy));dp=Math.max(-.25,Math.min(.25,dp));
  vm.sx+=dy*.35;vm.sy+=-dp*.35;const dec=Math.exp(-dt*9);vm.sx*=dec;vm.sy*=dec;
  /* Angriff erkennen: Nachladezeit springt hoch (gilt für eigene Schläge und Selbstverteidigung) */
  if(e.cd>vm.cd+.05&&vm.sw<=.05){vm.sw=1;const d=UNITS[e.type]||{};vm.swK=(d.ranged||d.air)?'shoot':'melee'}vm.cd=e.cd||0;
  if(EGO.kick>.95&&vm.sw<=.05){vm.sw=1;const d=UNITS[e.type]||{};vm.swK=(d.ranged||d.air)?'shoot':'melee'}
  /* Arbeit (Hacken, Hämmern, Sensen, Jagen): Takt aus der Spielrechnung wie bei den Figuren (ph 0 = Aufprall = 1), sonst eigener Takt */
  let ph=null;if(wk&&vm.kd&&(e.state==='gather'||e.state==='build'||(vm.kd==='hunt'&&e.state==='attack'))){const hunt=vm.kd==='hunt',bd=vm.kd==='build',tm=hunt?((UNITS[e.type]||{}).cd||1.2):bd?(e.bl||.6):(e.gl||0),cur=hunt?e.cd:bd?e.bt:e.gt;
    if(tm&&cur!==undefined&&!NET.client)ph=1-Math.max(0,Math.min(1,cur/tm));else{vm.fph=((vm.fph||0)+(G.paused?0:dt*Math.min(G.speed||1,5)/(WCYC[vm.kd]||1.2)))%1;ph=vm.fph}}
  if(EGO.vmHold!==undefined&&wk)ph=EGO.vmHold;
  vm.sw=EGO.vmHold!==undefined?EGO.vmHold:Math.max(0,vm.sw-dt*3.2);/* vmHold: nur für Bildtests */const s=1-vm.sw,sw=vm.sw>0?Math.sin(Math.min(1,s)*Math.PI):0,bob=EGO.bobA;
  for(const it of vm.items){const P=it.P,p=it.piv,how=P.how;let tx=P.tilt[0],tz=P.tilt[1],px=P.at[0],py=P.at[1],pz=P.at[2];
    py+=Math.sin(EGO.bobP*2)*.012*bob+vm.sy*.5;px+=Math.cos(EGO.bobP)*.01*bob+vm.sx*.5;
    if(it.tool&&ph!==null){const sm=x=>x*x*(3-2*x);/* Aufprall bei ph 0/1: Werkzeug vorn unten, dann nach hinten oben ausholen und schlagen */
      if(how==='tool'){tx+=ph<.5?40-60*sm(ph/.5):-20+60*Math.pow((ph-.5)/.5,2);tz-=Math.sin(ph*Math.PI)*8;pz-=Math.sin(ph*Math.PI)*.04}else if(how==='thrust'){pz-=Math.sin(ph*Math.PI)*.38}}
    else if(vm.sw>0&&it.side==='hand'&&!it.tool){
      if(how==='melee'&&vm.swK==='melee'){const cl=x=>Math.max(0,Math.min(1,x));/* kurz ausholen, dann schlagen */tx+=-16*Math.sin(cl(s/.3)*Math.PI/2)*(1-cl((s-.3)/.7))+48*Math.sin(cl((s-.25)/.75)*Math.PI);tz-=sw*14;pz-=sw*.1;px-=sw*.08}
      else if(how==='thrust'&&vm.swK==='melee'){pz-=sw*.38;tx-=sw*8}
      else if(vm.swK==='shoot'||how==='shoot'){const r=(1-s)*(1-s);pz+=r*.07;tx+=r*6}}
    p.position.set(px,py,pz);p.rotation.set(-tx*D,(P.yaw||0)*D,tz*D,'ZXY')}
  /* Lichter: Sonne/Himmel der Welt, Richtung in Kamera-Raum */
  vm.hemi.color.copy(r3.hemi.color);vm.hemi.groundColor.copy(r3.hemi.groundColor);vm.hemi.intensity=r3.hemi.intensity*.9;
  vm.sun.color.copy(r3.sun.color);vm.sun.intensity=r3.sun.intensity*.9;const q=cam.quaternion.clone().invert(),dv=new THREE.Vector3(R3.sd[0],R3.sd[1],R3.sd[2]).applyQuaternion(q);vm.sun.position.copy(dv.multiplyScalar(5));vm.sun.target.position.set(0,0,0)};
EGO.vmRetry=0;
/* zweiter Zeichendurchgang: nur die Waffe, Tiefe vorher gelöscht */
EGO.vmDraw=()=>{const vm=EGO.vm;if(!EGO.on||!vm||!vm.on||!r3.rd)return;const rd=r3.rd,ac=rd.autoClear;rd.autoClear=false;rd.clearDepth();rd.render(vm.scene,vm.cam);rd.autoClear=ac};
/* eigene Figur/Gebäude ausblenden (nach r3Sync, vor dem Zeichnen) */
/* eigene Figur ausblenden; wer reitet, sieht Hals und Ohren seines Pferdes */
EGO.hide=()=>{const o=EGO.e&&R3.reg.get(entKey(EGO.e)),v=EGO.tp>0&&(EGO.dd===undefined||EGO.dd>.9),r=o&&o.rig&&o.rig.huf&&o.rig.rider?o.rig.rider.g:null;if(EGO.rg&&EGO.rg!==r)EGO.rg.visible=true;EGO.rg=r;if(r){o.obj.visible=true;r.visible=v}else if(o)o.obj.visible=v};
/* Mausrad: hinein = Schulterblick näher, dann Augen, dann Fernrohr; heraus = umgekehrt (Gebäude: nur Fernrohr) */
EGO.wheel=k=>{const max=Math.max(5,2+EGO.len*1.6),min=Math.max(1.6,EGO.len*.7);
  if(EGO.zoom>1||(k>0&&EGO.tpG===0)||(EGO.e&&EGO.e.kind==='bld')){EGO.zoom=Math.max(1,Math.min(6,EGO.zoom*Math.exp(k)));if(EGO.zoom<1.02)EGO.zoom=1;return}
  const a=EGO.tpG;if(k<0)EGO.tpG=a===0?min*1.35:Math.min(max,a*Math.exp(-k*1.4));else{const n=a*Math.exp(-k*1.4);EGO.tpG=n<min?0:n}};
/* Schritte: hörbar genau dann, wenn ein Fuss den Boden berührt (welcher Fuss-Knochen tiefer steht, wechselt je Schritt) */
EGO.surf=e=>{const t=terrAt(e.x,e.y);if(t<2)return'stepWater';if((typeof MOPT!=='undefined'&&MOPT.season)==='winter')return'stepSnow';if(t===3||R3.dry)return'stepHard';return'step'};
EGO.steps=(e,o,ud)=>{if(o!==EGO.fig&&e.kind==='unit'){EGO.fig=o;EGO.ft=EGO.feet(o)}if(ud.air||ud.naval||EGO.sp<8||G.paused){EGO.ftS=0;return}
  if(o.rig&&o.rig.rider){const s=Math.floor(EGO.bobP*2.2);if(s!==EGO.hs){EGO.hs=s;SND.play('hoof',0,.5+Math.random()*.2)}return}
  if(!EGO.ft)return;const v=EGO.fv||(EGO.fv=new THREE.Vector3()),yf=b=>{b.getWorldPosition(v);return v.y-hAt(v.x*R3.S,v.z*R3.S)},y0=yf(EGO.ft[0]),y1=yf(EGO.ft[1]),s=y0-y1>.05?1:y1-y0>.05?-1:0;
  if(s&&s!==EGO.ftS){EGO.ftS=s;SND.play(EGO.surf(e),s*.12,.55+Math.random()*.2)}};
/* Eingabe: Fang-Listener (Capture), damit die normale Maus-/Tastensteuerung nicht mitläuft */
const _egoStop=e=>{e.stopImmediatePropagation();e.preventDefault()};
cv.addEventListener('pointerdown',e=>{if(!EGO.on)return;_egoStop(e);EGO.drag={x:e.clientX,y:e.clientY};EGO.dn={x:e.clientX,y:e.clientY};try{if(!document.pointerLockElement&&cv.requestPointerLock)cv.requestPointerLock()}catch(_){}},true);
cv.addEventListener('pointerup',e=>{if(!EGO.on)return;_egoStop(e);const d=EGO.drag;EGO.drag=null;if((EGO.ctl||EGO.tower)&&e.button===0&&(!d||!EGO.dn||Math.hypot(e.clientX-EGO.dn.x,e.clientY-EGO.dn.y)<5))EGO.act()},true);
cv.addEventListener('pointermove',e=>{if(!EGO.on)return;e.stopImmediatePropagation();
  let dx=0,dy=0;if(document.pointerLockElement){dx=e.movementX||0;dy=e.movementY||0}else if(EGO.drag){dx=e.clientX-EGO.drag.x;dy=e.clientY-EGO.drag.y;EGO.drag={x:e.clientX,y:e.clientY}}
  if(dx||dy){const k=.0042*OPT.camRot*(OPT.egoSens||1)/Math.sqrt(EGO.zoom);EGO.yaw-=dx*k;EGO.pitch=Math.max(-1.35,Math.min(1.35,EGO.pitch-dy*k))}},true);
cv.addEventListener('wheel',e=>{if(!EGO.on)return;e.stopImmediatePropagation();e.preventDefault();EGO.wheel(-e.deltaY*.0016*OPT.zoomSpeed);EGO.txt()},true);
cv.addEventListener('contextmenu',e=>{if(EGO.on)_egoStop(e)},true);
addEventListener('keydown',e=>{
  if(!G||!G.running)return;
  if(EGO.on&&(e.key==='Escape'||kA(e)==='ego')){e.stopImmediatePropagation();e.preventDefault();EGO.stop();return}
  if(EGO.on&&kA(e)==='egoNext'){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)EGO.cycle(e.shiftKey?-1:1);return}
  if(EGO.on&&(EGO.ctl||EGO.tower)&&(e.code==='Space'||e.key===' ')){e.stopImmediatePropagation();e.preventDefault();if(!e.repeat)EGO.act();return}
  if(!EGO.on&&kA(e)==='ego'&&!menuOpen&&!e.ctrlKey&&!e.metaKey&&!e.altKey){const t=e.target&&e.target.tagName;if(t==='INPUT'||t==='TEXTAREA'||t==='SELECT')return;e.stopImmediatePropagation();EGO.toggle()}},true);
/* Partie beendet / Objekt verschwunden: Ego-Ansicht verlassen */
setInterval(()=>{if(EGO.on&&(!G||!G.running||!EGO.e||EGO.e.dead))EGO.stop()},400);
