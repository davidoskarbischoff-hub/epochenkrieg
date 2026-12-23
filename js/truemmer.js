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
  R.tick=dt=>{
    if(g0!==G){for(const c of L.concat(H))r3.gEnt.remove(c.obj);L.length=H.length=0;g0=G}
    if(G.paused||G.netPause)return;dt=Math.min(dt,.06);R.beben=Math.max(0,R.beben-dt*.75);
    for(let i=L.length-1;i>=0;i--){const c=L[i],S=R3.S;c.t+=dt;const u=Math.min(1,c.t/c.T),k=u*u,sh=(1-u)*.07;
      c.obj.position.set(c.x+(rnd()-.5)*sh,c.y-c.top*1.04*k,c.z+(rnd()-.5)*sh);c.obj.rotation.x=c.rx*k;c.obj.rotation.z=c.rz*k;
      c.d-=dt;if(c.d<=0&&u<1){c.d=.07;const m=c.stein?'158,150,138':'150,128,98',n=2+Math.min(4,c.rad|0);
        for(let j=0;j<n;j++){const a=rnd()*6.283,v=26+rnd()*34;addPart('dust',c.e.x+Math.cos(a)*c.rad*S*.9,c.e.y+Math.sin(a)*c.rad*S*.9,4+rnd()*8,Math.cos(a)*v,Math.sin(a)*v,8+rnd()*10,2+rnd()*1.6,9+c.rad*2.4,m)}
        for(let j=0;j<3;j++){const a=rnd()*6.283;addPart('chip',c.e.x+Math.cos(a)*c.rad*S*.7,c.e.y+Math.sin(a)*c.rad*S*.7,c.top*S*(1-k)*rnd(),Math.cos(a)*(20+rnd()*60),Math.sin(a)*(20+rnd()*60),50+rnd()*70,1.1,2,c.stein?'150,144,134':'128,92,58');PARTS[PARTS.length-1].big=2+rnd()*2.5}}
      if(u>=1){r3.gEnt.remove(c.obj);r3Drop(c.obj);L.splice(i,1);if(H.length>=MAXH){const o=H.shift();r3.gEnt.remove(o.obj)}
        if(!/^(wall|gate)$/.test(c.e.type)&&terrAt(c.e.x,c.e.y)===2){const g=heap(c.e,c.rad,c.h);if(g){r3.gEnt.add(g);H.push({obj:g,t:0,y:c.h})}}}}
    for(let i=H.length-1;i>=0;i--){const c=H[i];c.t+=dt;if(c.t>HEAP)c.obj.position.y=c.y-(c.t-HEAP)*.25;if(c.t>HEAP+6){r3.gEnt.remove(c.obj);H.splice(i,1)}}};
  return R})();
