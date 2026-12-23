/* Epochenkrieg – Legenden (LEG): Veteranen und Helden, Fundorte auf der Karte (Steinkreis, Schatz, Lager), Chronik und Schlussbild.
   Regeln rechnet nur der Gastgeber/Einzelspieler (step → LEG.step); der Gast bekommt Rang (vr) und Fundort-Zustand (si) im Spielstand. */
'use strict';
Object.assign(EN,{'Steinkreis':'Stone circle','Verlorener Schatz':'Lost treasure','Verlassenes Lager':'Abandoned camp',
  'Steinkreis entdeckt: Das alte Wissen zeigt dir das Land ringsum.':'Stone circle found: ancient knowledge reveals the land around it.','Schatz gefunden: {0}':'Treasure found: {0}','{0} Krieger aus dem alten Lager schliessen sich dir an.':'{0} warriors from the old camp join you.',
  'Ein Gegner war schneller: {0} geplündert.':'An enemy was faster: {0} looted.','{0} ist jetzt ein Held: {1}':'{0} is now a hero: {1}','Hier liegt etwas. Schick eine Einheit hin.':'Something is here. Send a unit.',
  'Veteran':'Veteran','Elite':'Elite','Held':'Hero','Chronik deines Volkes':'Chronicle of your people','Heeresstärke':'Army strength','Du':'You','Gegner':'Enemy','Aufstieg in die {0}':'Advanced to the {0}','Der Gegner erreicht die {0}':'The enemy reaches the {0}',
  'Erster Kampf':'First battle','Ein Gebäude fiel: {0}':'A building fell: {0}','Gegnerisches Gebäude zerstört: {0}':'Enemy building destroyed: {0}','Gefallene':'Fallen','Bäume gefällt':'Trees felled','Helden':'Heroes','Fundorte':'Sites found','Das Volk der {0}':'The people of {0}','{0} fiel im Kampf.':'{0} fell in battle.','Zuschauen':'Keep watching'});
const LEG=(()=>{
  const MARCH=[1.5,4,8],/* Erfahrung (Wert der besiegten Gegner / eigener Wert) für Rang 1, 2, 3 */RN=['','Veteran','Elite','Held'];
  const NAMES=[['Urok','Mara','Tarn','Runa','Brak','Isa'],['Aldric','Hedda','Boran','Sigrun','Tyrk','Edda'],['Marcus','Livia','Cato','Valeria','Brutus','Flavia'],['Konrad','Mathilde','Wolfram','Hildegard','Gero','Adelheid'],['Lorenz','Katharina','Matthias','Sophia','Jakob','Elena'],['Friedrich','Clara','August','Wilhelmine','Otto','Pauline'],['Karl','Greta','Ernst','Anna','Paul','Lotte']];
  const BEI=['Eisenherz','vom Fluss','Sturmbringer','Eichenfaust','Wolfsauge','Ohnefurcht','vom hohen Berg','Flammenschild'];
  const val=k=>{const c=UNITS[k].cost;return Math.max(40,(c.food||0)+(c.wood||0)+(c.stone||0)*1.2+(c.iron||0)*1.5+(c.gold||0)*2+(c.oil||0)*2)};
  const heroName=u=>{const L=NAMES[Math.min(6,u.lvl||0)];return L[(u.id*7)%L.length]+' '+BEI[(u.id*13)%BEI.length]};
  /* ---------- Chronik ---------- */
  function log(ic,x){if(!G)return;(G.chron||(G.chron=[])).push({t:Math.round(G.t),ic,x});if(G.chron.length>60)G.chron.splice(20,1)}
  function sample(){const H=G.hist||(G.hist=[]);if(H.length&&G.t-H[H.length-1][0]<20)return;const a=[0,0];for(const e of G.ents)if(!e.dead&&e.kind==='unit'&&e.team>=0&&!UNITS[e.type].passive&&!UNITS[e.type].gather)a[e.team]+=val(e.type)*LVL.atk[e.lvl||0]*Math.max(.2,e.hp/e.maxHp);H.push([Math.round(G.t),Math.round(a[0]),Math.round(a[1])]);
    /* Zeitalter-Wechsel beider Seiten festhalten (gilt auch für den Gast) */
    const L=G.legE||(G.legE=[0,0]);for(const t of[0,1])if(G.epoch[t]>L[t]){L[t]=G.epoch[t];log(t?'foe':'age',tr(t?'Der Gegner erreicht die {0}':'Aufstieg in die {0}',tr(EPOCHS[G.epoch[t]].name)))}}
  /* ---------- Veteranen ---------- */
  function onKill(src,t){if(t.kind==='bld'){if(t.team===0)log('fall',tr('Ein Gebäude fiel: {0}',tr(BLDS[t.type].name)));else if(t.team===1&&src&&src.team===0)log('win',tr('Gegnerisches Gebäude zerstört: {0}',tr(BLDS[t.type].name)))}
    if(t.kind==='unit'&&t.vr===3&&t.team===0){log('fall',tr('{0} fiel im Kampf.',heroName(t)));if(!NET.cap)toast(tr('{0} fiel im Kampf.',heroName(t)),'warn')}
    if(!src||src.dead||src.kind!=='unit'||src.team<0||UNITS[src.type].passive)return;
    if(t.kind==='unit'&&!G.first){G.first=1;log('war',tr('Erster Kampf'))}
    const gain=t.kind==='unit'?val(t.type)*(LVL.atk[t.lvl||0]/LVL.atk[src.lvl||0])/val(src.type):t.kind==='bld'?.8:.25;src.xp=(src.xp||0)+gain;const r=src.xp>=MARCH[2]?3:src.xp>=MARCH[1]?2:src.xp>=MARCH[0]?1:0;
    if(r>(src.vr||0)){src.vr=r;src.hp=Math.min(src.maxHp,src.hp+src.maxHp*.35);src.vrT=G.t;if(r===3){if(src.team===0)log('hero',tr('{0} ist jetzt ein Held: {1}',nameOf(src),heroName(src)));if(src.team===0&&!NET.cap){toast(tr('{0} ist jetzt ein Held: {1}',nameOf(src),heroName(src)),'good');sfx('ready')}}}}
  const atk=u=>u&&u.vr?1+.1*u.vr:1,def=u=>u&&u.vr?1-.08*u.vr:1;
  /* ---------- Fundorte: 3 Paare, punktsymmetrisch, nur aus dem Kartenwert (Seed) berechnet ---------- */
  const KIND={kreis:'Steinkreis',schatz:'Verlorener Schatz',lager:'Verlassenes Lager'};
  function gen(seed){const R=mulberry((seed^0x5f3759df)>>>0),hq=[0,1].map(t=>G.ents.find(e=>e.type==='hq'&&e.team===t));G.sites=[];if(!hq[0]||!hq[1])return;const nodes=G.ents.filter(e=>e.kind==='node'||e.kind==='bld');
    const ok=(x,y)=>{if(x<160||y<160||x>W-160||y>H-160)return false;for(let a=0;a<8;a++)for(const r of[0,26,46])if(terrAt(x+Math.cos(a*.785)*r,y+Math.sin(a*.785)*r)!==2)return false;if(slopeNear(x,y,30)>.9)return false;if(typeof MAINLAND!=='undefined'&&MAINLAND&&!MAINLAND[((y/TG)|0)*TW+((x/TG)|0)])return false;
      for(const h of hq)if(Math.hypot(h.x-x,h.y-y)<560)return false;for(const n of nodes)if(Math.hypot(n.x-x,n.y-y)<n.r+52)return false;for(const s of G.sites)if(Math.hypot(s.x-x,s.y-y)<420)return false;return Math.hypot(x-(W-x),y-(H-y))>380};
    for(const k of['schatz','kreis','lager'])for(let i=0;i<260;i++){const x=Math.round(160+R()*(W-320)),y=Math.round(160+R()*(H-320)),a=R()*6.28;if(!ok(x,y)||!ok(W-x,H-y))continue;G.sites.push({k,x,y,a,done:0},{k,x:W-x,y:H-y,a:a+Math.PI,done:0});break}}
  function collect(s,t,u){s.done=t+1;s.dt=G.t;const ep=G.epoch[t],me=t===0&&!NET.cap;let msg='';
    if(s.k==='kreis'){if(t===0){const r=1150;for(let j=0;j<FH;j++)for(let i=0;i<FW;i++)if(Math.hypot((i+.5)*FC-s.x,(j+.5)*FC-s.y)<r)exF[j*FW+i]=fogEx[j*FW+i]=1}G.res[t].food+=120;msg=tr('Steinkreis entdeckt: Das alte Wissen zeigt dir das Land ringsum.')}
    else if(s.k==='schatz'){const g={food:180+110*ep,wood:180+110*ep};if(ep>=1)g.stone=90+30*ep;if(ep>=3)g.gold=70+20*ep;for(const r in g)G.res[t][r]=(G.res[t][r]||0)+g[r];msg=tr('Schatz gefunden: {0}',Object.keys(g).map(r=>g[r]+' '+rn(r)).join(', '))}
    else{const ty=lineTo('club',ep),n=Math.min(2+(ep>2?1:0),Math.max(0,(G.cap[t]||0)-(G.pop[t]||0)+2));for(let i=0;i<n;i++){const v=addUnit(ty,t,s.x+(i-1)*18,s.y+24);v.lvl=ep;v.vr=1;v.xp=MARCH[0];v.maxHp=v.hp=unitHp(t,ty,ep)}msg=tr('{0} Krieger aus dem alten Lager schliessen sich dir an.',n)}
    if(me){toast(msg,'good');sfx('ready');log('site',tr(KIND[s.k]))}else if(t===1&&!G.mp&&fogVis[fogIdx(s.x,s.y)])toast(tr('Ein Gegner war schneller: {0} geplündert.',tr(KIND[s.k])),'warn');if(t===1&&G.mp)G.ev.push({t:'site',m:msg})}
  let acc=0;
  function step(dt){acc-=dt;if(acc>0||!G.sites)return;acc=.4;for(const s of G.sites){if(s.done)continue;for(const u of G.ents)if(u.kind==='unit'&&!u.dead&&u.team>=0&&!u.inm&&Math.abs(u.x-s.x)<44&&Math.abs(u.y-s.y)<44&&!UNITS[u.type].naval&&!UNITS[u.type].air&&u.type!=='cart'){collect(s,u.team,u);break}}}
  /* Späher und KI: nächster erkundeter, noch voller Fundort in Reichweite */
  function near(u,g){let b=null,bd=900;const hq=u.team===1&&!G.mp&&diff!=='schwer'?G.ents.find(e=>e.type==='hq'&&e.team===1&&!e.dead):null; /* fair: die KI sucht nur in ihrer Hälfte gezielt, ausser auf Schwer */
    for(const s of G.sites||[]){if(s.done||!g[fogIdx(s.x,s.y)])continue;if(hq&&Math.hypot(s.x-hq.x,s.y-hq.y)>Math.hypot(W-s.x-hq.x,H-s.y-hq.y))continue;const d=Math.hypot(s.x-u.x,s.y-u.y);if(d<bd&&!(u.badS&&u.badS===s)){bd=d;b=s}}return b}
  /* ---------- Darstellung ---------- */
  let V=null,glow=null;
  function draw(t){if(!G||!R3.ok)return;if(!V||V.g!==G||V.sc!==r3.scene){if(V)for(const o of V.o)if(o)V.sc.remove(o.o,o.s);V={g:G,sc:r3.scene,o:[]}}
    const S=R3.S,wide=typeof ROOM!=='undefined'&&ROOM.wide();(G.sites||[]).forEach((s,i)=>{let o=V.o[i];const seen=fogEx[fogIdx(s.x,s.y)]&&!wide,inR=Math.abs(s.x-cam.x)<1100/Math.min(1,cam.z)&&Math.abs(s.y-cam.y)<900/Math.min(1,cam.z);
      if(!o){if(!seen||!inR)return;const ca=Math.cos(s.a),sa=Math.sin(s.a),y0=hAt(s.x,s.y),g=EKMODELS.makeSite&&EKMODELS.makeSite(s.k,(px,pz)=>hAt(s.x+(px*ca+pz*sa)*S,s.y+(pz*ca-px*sa)*S)-y0);if(!g)return;if(!glow){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,1,32,32,32);q.addColorStop(0,'rgba(255,236,180,1)');q.addColorStop(.25,'rgba(255,200,90,.55)');q.addColorStop(1,'rgba(255,170,40,0)');x.fillStyle=q;x.fillRect(0,0,64,64);glow=new THREE.CanvasTexture(c)}
        const y=y0;g.position.set(s.x/S,y,s.y/S);g.rotation.y=s.a;const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));sp.position.set(s.x/S,y+3.4,s.y/S);r3.scene.add(g,sp);o=V.o[i]={o:g,s:sp}}
      o.o.visible=seen&&inR;o.s.visible=seen&&inR&&!s.done;if(o.s.visible){const p=.5+.5*Math.sin(t*2.1+i);o.s.material.opacity=.24+.28*p;const k=3.4+.7*p;o.s.scale.set(k,k,1);o.s.position.y=o.o.position.y+3.2+.25*Math.sin(t*1.3+i)}
      if(s.done&&o.o.userData.loot&&o.o.userData.loot.visible)o.o.userData.loot.visible=false})}
  function mini(c,kx,ky){for(const t of[0,1]){const w=WON.of(t);if(w){const x=w.x*kx,y=w.y*ky,r=6.5+Math.sin(performance.now()/260)*1.2;c.beginPath();for(let i=0;i<10;i++){const a=-1.571+i*.628,q=i%2?r*.45:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();c.fillStyle=TCL[t];c.strokeStyle='#fff6d0';c.lineWidth=1.4;c.fill();c.stroke()}}for(const s of G.sites||[]){if(s.done||!fogEx[fogIdx(s.x,s.y)])continue;const x=s.x*kx,y=s.y*ky;c.fillStyle='#ffd873';c.strokeStyle='#3a2508';c.lineWidth=1;c.beginPath();c.moveTo(x,y-4);c.lineTo(x+4,y);c.lineTo(x,y+4);c.lineTo(x-4,y);c.closePath();c.fill();c.stroke()}}
  /* Sterne über Veteranen, Name über Helden */
  function star(x,y,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-1.571+i*.628,q=i%2?r*.45:r;i?ctx.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q):ctx.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}ctx.closePath()}
  function over(u,sl){if(!u.vr)return;const hot=G.t-(u.vrT||-9)<2.5;if(!sl&&!hot&&cam.z<.95&&u.vr<3)return;atScr(u.x,u.y,entH(u)+7,()=>{const n=u.vr,y=0;for(let i=0;i<n;i++){star((i-(n-1)/2)*8.5,y,hot?5.4:4.1);ctx.lineJoin='round';ctx.lineWidth=2.4;ctx.strokeStyle='rgba(12,12,14,.75)';ctx.stroke();ctx.fillStyle=u.team===1?'#ff9d84':'#ffd873';ctx.fill()}if(n===3&&(sl||cam.z>1.15))lbl(heroName(u),-11,'#ffe6a8')},sl||u.hp<u.maxHp?-13:-5)}
  const rank=u=>u.vr?tr(RN[u.vr])+(u.vr===3?' · '+heroName(u):'')+' ('+'★'.repeat(u.vr)+')':'';
  /* ---------- Schlussbild ---------- */
  const IC={age:'◆',foe:'◇',war:'⚔',fall:'✝',win:'✦',hero:'★',site:'◉'};
  function graph(){const H=G.hist||[];if(H.length<3)return'';const w=560,h=130,T=H[H.length-1][0]||1,m=Math.max(1,...H.map(a=>Math.max(a[1],a[2]))),P=k=>H.map(a=>(a[0]/T*w).toFixed(1)+','+(h-4-a[k]/m*(h-14)).toFixed(1)),ar=k=>'M0,'+h+' L'+P(k).join(' L')+' L'+w+','+h+' Z';
    const ev=(G.chron||[]).filter(c=>c.ic==='age').map(c=>`<line x1="${(c.t/T*w).toFixed(1)}" x2="${(c.t/T*w).toFixed(1)}" y1="0" y2="${h}" stroke="rgba(255,216,115,.35)" stroke-dasharray="3 4"/>`).join('');
    return`<div class="ekc-g"><div class="ekc-k"><b>${tr('Heeresstärke')}</b><span><i style="background:${TCL[0]}"></i>${tr('Du')}</span><span><i style="background:${TCL[1]}"></i>${tr('Gegner')}</span></div><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="${tr('Heeresstärke')}">${ev}<path d="${ar(2)}" fill="${TCL[1]}" fill-opacity=".22"/><polyline points="${P(2).join(' ')}" fill="none" stroke="${TCL[1]}" stroke-width="2" vector-effect="non-scaling-stroke"/><path d="${ar(1)}" fill="${TCL[0]}" fill-opacity=".25"/><polyline points="${P(1).join(' ')}" fill="none" stroke="${TCL[0]}" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg></div>`}
  function endHTML(){const esc=s=>String(s).replace(/[<>&]/g,''),C=(G.chron||[]).slice(-40);return graph()+(C.length?`<div class="ekc-c"><h3>${tr('Chronik deines Volkes')}</h3><ol>${C.map(c=>`<li class="k-${c.ic}"><time>${Math.floor(c.t/60)}:${String(c.t%60).padStart(2,'0')}</time><span>${IC[c.ic]||'·'}</span>${esc(c.x)}</li>`).join('')}</ol></div>`:'')}
  return{gen,step,sample,onKill,atk,def,near,draw,mini,over,rank,log,endHTML,heroName,KIND,collect}})();
