/* Epochenkrieg – Einstürze: ein zerstörtes Gebäude verschwindet nicht einfach, sondern sackt ruckelnd in sich zusammen, wirbelt Staub und Splitter auf,
   lässt die Kamera kurz beben und hinterlässt einen Trümmerhaufen (echte Modelle: Felsen, ab Holzbau auch Balken), der nach einer Weile im Boden versinkt. Nur Darstellung. */
const RUIN=(()=>{
  const L=[],H=[],R={beben:0},rnd=Math.random;let g0=null;
  const HEAP=26,MAXH=14;
  function heap(e,rad,h){
    const F=EKMODELS.files,ep=e.lvl||0,g=new THREE.Group(),src=[['archiv/Rocks.glb',.62],['neu/Logs.glb',ep<5?.75:0]].filter(s=>s[1]&&F.has(s[0]));if(!src.length)return null;
    const n=Math.round(5+rad*1.6);for(let i=0;i<n;i++){const s=src[i%3===2&&src[1]?1:0],q=EKGLTF.SkeletonUtils.clone(F.get(s[0]).scene);EKMODELS.util.prepare(q,0);const b=EKMODELS.util.box(q).getSize(new THREE.Vector3());
      const a=rnd()*6.283,d=Math.sqrt(rnd())*rad*.8,w=(1.2+rnd()*1.5)*s[1]*(1+rad*.14);q.scale.multiplyScalar(w/(Math.max(b.x,b.z)||1));q.rotation.set((rnd()-.5)*.7,rnd()*6.283,(rnd()-.5)*.7);
      const x=Math.cos(a)*d,z=Math.sin(a)*d;q.position.set(x,hAt(e.x+x*R3.S,e.y+z*R3.S)-h-.05*w,z);
      q.traverse(o=>{if(o.isMesh)o.material=[].concat(o.material).map(m=>{const c=m.clone();c.color.multiplyScalar(ep>=3?1.15:.95);return c})[0]});g.add(q)}
    try{EKMODELS.mergeStatic([g],g,{all:true,ep})}catch(_){}
    g.position.set(e.x/R3.S,h,e.y/R3.S);return g}
  R.start=o=>{
    const e=o.e;if(!e||!e.built||EGO.on&&!shown(e)||/^(field|farm|trench)$/.test(e.type))return false;
    const h=hAt(e.x,e.y),top=Math.max(1.5,o.obj.userData.h||e.r/R3.S*2),rad=e.r/R3.S;while(L.length>7){const c=L.shift();r3.gEnt.remove(c.obj);r3Drop(c.obj)}
    L.push({obj:o.obj,e,t:0,T:.8+top*.13,top,rad,h,y:o.obj.position.y,x:o.obj.position.x,z:o.obj.position.z,rx:(rnd()-.5)*.16,rz:(rnd()-.5)*.16,d:0,stein:(e.lvl||0)>=3||/tower|castle/.test(e.type)&&(e.lvl||0)>=2});
    const dist=Math.hypot(e.x-cam.x,e.y-cam.y);if(OPT.shake!==false)R.beben=Math.min(1,R.beben+Math.max(0,1-dist/900)*Math.min(1,top*.09));return true};
  /* Ende von Fahrzeugen, Schiffen und Flugzeugen: Wrack brennt, Schiff legt sich auf die Seite und sinkt, Flugzeug trudelt zu Boden */
  const W_=[];
  const knall=(x,y,z,k)=>{for(let i=0;i<10*k;i++){const a=rnd()*6.283,v=20+rnd()*60;addPart('spark',x,y,z+4,Math.cos(a)*v,Math.sin(a)*v,30+rnd()*70,.4+rnd()*.4,1.6,'255,190,90')}
    for(let i=0;i<7*k;i++){const a=rnd()*6.283,v=8+rnd()*26;addPart('dust',x,y,z+4+rnd()*8,Math.cos(a)*v,Math.sin(a)*v,16+rnd()*22,1.4+rnd(),8+rnd()*5,'62,56,50')}
    for(let i=0;i<9*k;i++){const a=rnd()*6.283,v=20+rnd()*50;addPart('chip',x,y,z+6,Math.cos(a)*v,Math.sin(a)*v,50+rnd()*60,1.2,2,'72,60,48');PARTS[PARTS.length-1].big=1.6+rnd()*1.6}
    if(OPT.shake!==false)R.beben=Math.min(1,R.beben+Math.max(0,1-Math.hypot(x-cam.x,y-cam.y)/600)*.16*k)};
  /* Russ: Materialien des Wracks kopieren und abdunkeln (die Originale sind mit anderen Figuren geteilt) */
  const russ=(o,k)=>o.traverse(x=>{if(x.isMesh)x.material=[].concat(x.material).map(m=>{const c=m.clone();c.onBeforeCompile=m.onBeforeCompile;c.customProgramCacheKey=m.customProgramCacheKey;if(c.color)c.color.multiplyScalar(k);return c})[0]});
  R.wrack=o=>{const e=o.e,d=e&&e.kind==='unit'&&UNITS[e.type];if(!d||e.inm||EGO.on&&!shown(e))return false;const art=d.air?'luft':d.naval?'schiff':(d.siege||d.mech||/tank|cart|howitzer|ram|catapult|cannon/.test(e.type))?'wagen':null;if(!art)return false;
    while(W_.length>14){const c=W_.shift();r3.gEnt.remove(c.obj);r3Drop(c.obj)}o.obj.visible=true;let ob=o.obj;if(art==='luft'){/* Drehpunkt in die Mitte des Flugzeugs (das Modell schwebt über seinem Nullpunkt) */const m=new THREE.Box3().setFromObject(o.obj).getCenter(new THREE.Vector3()),pv=new THREE.Group();pv.position.copy(m);pv.rotation.y=o.obj.rotation.y;r3.gEnt.add(pv);pv.updateMatrixWorld(true);pv.attach(o.obj);ob=pv}const p=ob.position;
    W_.push({obj:ob,rig:o.rig,e,art,t:0,x:p.x,y:p.y,z:p.z,s:rnd()<.5?-1:1,d:0,vy:0,g:Math.max(0,hAt(e.x,e.y)),yaw:o.yaw===undefined?o.obj.rotation.y:o.yaw,np:o.np||0,nr:o.nr||0,r:(e.r||10)/R3.S,metall:(e.lvl||0)>=5});if(art!=='schiff'&&(e.lvl||0)>=4)russ(o.obj,art==='luft'?.5:.36);if(art!=='luft')knall(e.x,e.y,4,art==='wagen'?(e.lvl||0)>=4?1.3:.6:.9);return true};
  const wtick=dt=>{const S=R3.S;for(let i=W_.length-1;i>=0;i--){const c=W_[i],o=c.obj;c.t+=dt;c.d-=dt;let weg=false;
    if(c.art==='schiff'){const k=Math.min(1,c.t/3.2),q=k*k*(3-2*k);o.rotation.set(0,c.yaw,0);o.rotateX(c.s*q*.85);o.rotateZ(q*.3);o.position.y=c.y-Math.max(0,c.t-.8)*Math.max(0,c.t-.8)*.13*(1+c.r*.25);
      if(c.d<=0&&c.t<5.5){c.d=.12;const a=rnd()*6.283,l=rnd()*c.r*S;addPart('dust',c.x*S+Math.cos(a)*l,c.z*S+Math.sin(a)*l,1,Math.cos(a)*10,Math.sin(a)*10,7,1.5,6,'226,238,244');if(c.t<2.5)addPart('dust',c.x*S,c.z*S,14,(rnd()-.5)*8,(rnd()-.5)*8,20,1.8,8,'70,64,58')}weg=c.t>7}
    else if(c.art==='luft'){if(!c.hit){c.vy-=dt*5;c.y+=c.vy*dt;c.x+=Math.cos(c.yaw)*dt*5.5;c.z-=Math.sin(c.yaw)*dt*5.5;o.position.set(c.x,c.y,c.z);o.rotation.set(0,c.yaw,0);o.rotateX(c.s*c.t*2.6);o.rotateZ(-Math.min(.9,c.t*.7));
        if(c.d<=0){c.d=.05;addPart('dust',c.x*S,c.z*S,(c.y-c.g)*S,(rnd()-.5)*6,(rnd()-.5)*6,6,1.6,6,'52,48,46');addPart('spark',c.x*S,c.z*S,(c.y-c.g)*S,(rnd()-.5)*30,(rnd()-.5)*30,10,.35,1.6,'255,170,70')}
        const g=Math.max(-.38,hAt(c.x*S,c.z*S));if(c.y<=g+.25){c.hit=c.t;c.g=g;c.wasser=terrAt(c.x*S,c.z*S)<2;knall(c.x*S,c.z*S,4,1.7);sfx('boom',c.e)}}
      else{const u=c.t-c.hit;o.position.y=c.g+.2-Math.max(0,u-(c.wasser?0:6))*.5;if(c.d<=0&&u<6&&!c.wasser){c.d=.16;addPart('dust',c.x*S+(rnd()-.5)*8,c.z*S+(rnd()-.5)*8,6,(rnd()-.5)*5,(rnd()-.5)*5,20,2,8,'50,46,44')}weg=u>9}}
    else{const k=Math.min(1,c.t/.35);o.rotation.set(c.nr,c.yaw,c.np);o.rotateX(c.s*.16*k);o.rotateZ(-.07*k);o.position.y=c.y-.12*k-Math.max(0,c.t-8)*.35;if(c.rig&&c.rig.rider&&c.rig.rider.g)c.rig.rider.g.visible=false;
      if(c.d<=0&&c.t<7){c.d=c.metall?.14:.3;addPart('dust',c.x*S+(rnd()-.5)*c.r*S,c.z*S+(rnd()-.5)*c.r*S,c.r*S*.8,(rnd()-.5)*5,(rnd()-.5)*5,17,1.9,c.metall?8:5,c.metall?'48,45,43':'112,104,94');if(c.metall&&rnd()<.5)addPart('spark',c.x*S,c.z*S,c.r*S,(rnd()-.5)*24,(rnd()-.5)*24,26,.5,1.5,'255,170,70')}weg=c.t>11}
    if(weg){r3.gEnt.remove(o);r3Drop(o);W_.splice(i,1)}}};
  R.tick=dt=>{
    if(g0!==G){for(const c of L.concat(H,W_))r3.gEnt.remove(c.obj);L.length=H.length=W_.length=0;g0=G}
    if(G.paused||G.netPause)return;dt=Math.min(dt,.06);R.beben=Math.max(0,R.beben-dt*.75);wtick(dt);
    for(let i=L.length-1;i>=0;i--){const c=L[i],S=R3.S;c.t+=dt;const u=Math.min(1,c.t/c.T),k=u*u,sh=(1-u)*.07;
      c.obj.position.set(c.x+(rnd()-.5)*sh,c.y-c.top*1.04*k,c.z+(rnd()-.5)*sh);c.obj.rotation.x=c.rx*k;c.obj.rotation.z=c.rz*k;
      c.d-=dt;if(c.d<=0&&u<1){c.d=.07;const m=c.stein?'158,150,138':'150,128,98',n=2+Math.min(4,c.rad|0);
        for(let j=0;j<n;j++){const a=rnd()*6.283,v=26+rnd()*34;addPart('dust',c.e.x+Math.cos(a)*c.rad*S*.9,c.e.y+Math.sin(a)*c.rad*S*.9,4+rnd()*8,Math.cos(a)*v,Math.sin(a)*v,8+rnd()*10,2+rnd()*1.6,9+c.rad*2.4,m)}
        for(let j=0;j<3;j++){const a=rnd()*6.283;addPart('chip',c.e.x+Math.cos(a)*c.rad*S*.7,c.e.y+Math.sin(a)*c.rad*S*.7,c.top*S*(1-k)*rnd(),Math.cos(a)*(20+rnd()*60),Math.sin(a)*(20+rnd()*60),50+rnd()*70,1.1,2,c.stein?'150,144,134':'128,92,58');PARTS[PARTS.length-1].big=2+rnd()*2.5}}
      if(u>=1){r3.gEnt.remove(c.obj);r3Drop(c.obj);L.splice(i,1);if(H.length>=MAXH){const o=H.shift();r3.gEnt.remove(o.obj)}
        if(!/^(wall|gate)$/.test(c.e.type)&&terrAt(c.e.x,c.e.y)===2){const g=heap(c.e,c.rad,c.h);if(g){r3.gEnt.add(g);H.push({obj:g,t:0,y:c.h})}}}}
    for(let i=H.length-1;i>=0;i--){const c=H[i];c.t+=dt;if(c.t>HEAP)c.obj.position.y=c.y-(c.t-HEAP)*.25;if(c.t>HEAP+6){r3.gEnt.remove(c.obj);H.splice(i,1)}}};
  return R})();
