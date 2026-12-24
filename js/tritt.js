/* Epochenkrieg – fester Stand am Hang (nur Darstellung, Spielwerte und Mehrspieler bleiben unberührt).
   Menschen (glTF-Skelett mit rig.wp): jeder Fuss steht auf dem Boden unter sich. Das Becken senkt sich nur so weit, dass das tiefere Bein den Boden erreicht,
   das höhere beugt sich im Knie, die Sohle legt sich an den Hang, bergauf lehnt sich der Rumpf beim Gehen etwas vor. Nur nah genug, um es zu sehen (Zoom ab rund 1,6 oder Ego-Ansicht).
   Reittiere, Tiere, Karren, Geschütze und Panzer neigen sich als Ganzes mit dem Gelände (neig), Gefallene liegen am Hang an (lege).
   Ablauf je Bild: EKMODELS.animate ruft zuerst TRITT.loes (Knochenwerte des Clips zurück, sonst summieren sich die Änderungen), danach Clip und Arbeitshaltung, r3Unit am Ende TRITT.mensch. */
const TRITT=(()=>{
  const V=[...Array(5)].map(()=>new THREE.Vector3()),Q=[...Array(6)].map(()=>new THREE.Quaternion()),M=new THREE.Matrix4(),UP=new THREE.Vector3(0,1,0),_s=new THREE.Vector3(),_p=new THREE.Vector3();
  const R={n:0,max:44,an:true},cl=(v,a,b)=>Math.max(a,Math.min(b,v)),hw=(x,z)=>hAt(x*10,z*10);
  /* Bodennormale um (x,z), d = halber Messabstand in Welteinheiten */
  const norm=(x,z,d,o)=>o.set(hw(x-d,z)-hw(x+d,z),2*d,hw(x,z-d)-hw(x,z+d)).normalize();
  R.loes=rig=>{const t=rig.tr;if(!t||!t.on)return;for(const s of t.sv){s.b.quaternion.copy(s.q);if(s.p)s.b.position.copy(s.p)}if(t.wz){t.wz.position.y=t.wy;t.wz=null}t.on=0};
  R.mensch=(o,e,dt,moving)=>{
    const rig=o.rig,W=rig.wp;if(!W||W.ind||W.ft[0].parent!==W.ll[0]||W.ll[0].parent!==W.ul[0])return;let t=rig.tr;const P=o.obj.position;
    let soll=R.an&&!e.gar&&P.y>-.3&&(EGO.on?Math.hypot(e.x-R3.cx,e.y-R3.cy)<420:R3.k*25>=44);
    if(soll){const d=.4;soll=Math.abs(hw(P.x+d,P.z)-hw(P.x-d,P.z))>.045||Math.abs(hw(P.x,P.z+d)-hw(P.x,P.z-d))>.045;if(soll&&!(t&&t.w)&&R.n>=R.max)soll=false}
    if(!t){if(!soll)return;const v=()=>[new THREE.Vector3(),new THREE.Vector3()];t=rig.tr={on:0,w:0,dh:0,ln:0,ad:0,U:v(),F:v(),T:v(),N:v(),ku:v(),fk:v(),uq:[new THREE.Quaternion(),new THREE.Quaternion()],lq:[new THREE.Quaternion(),new THREE.Quaternion()],fq:new THREE.Quaternion(),a:[0,0],b:[0,0],c:[0,0],
      sv:[W.pel,W.abd,...W.ul,...W.ll,...W.ft].map((b,i)=>({b,q:new THREE.Quaternion(),p:i?null:new THREE.Vector3()}))}}
    t.ad+=dt;
    if(t.on){/* der Clip lief in diesem Bild nicht: die Haltung vom letzten Bild gilt noch, wenn sich nichts bewegt hat */
      if(soll&&t.w===1&&!moving&&Math.abs(P.y-t.y)<.002&&Math.abs(o.yaw-t.yaw)<.002)return;R.loes(rig)}
    const ad=t.ad;t.ad=0;t.w=cl(t.w+(soll?ad:-ad)*5,0,1);if(t.w<=0){t.dh=t.ln=0;return}
    R.n++;t.y=P.y;t.yaw=o.yaw;const w=t.w*t.w*(3-2*t.w),ah=W.ah*rig.g.scale.x;
    /* Beinkette vom Becken abwärts selbst rechnen (Weltdrehungen und Punkte), das spart mehrere Durchläufe durch die ganze Szene */
    W.pel.updateWorldMatrix(true,false);const MP=W.pel.matrixWorld,pq=Q[0];MP.decompose(_p,pq,_s);const sc=_s.y;
    /* Ziele der Füsse und nötige Absenkung des Beckens */
    let drop=0;
    for(let i=0;i<2;i++){const U=t.U[i].copy(W.ul[i].position).applyMatrix4(MP),uq=t.uq[i].copy(pq).multiply(W.ul[i].quaternion),ku=t.ku[i].copy(W.ll[i].position).multiplyScalar(sc).applyQuaternion(uq),lq=t.lq[i].copy(uq).multiply(W.ll[i].quaternion),fk=t.fk[i].copy(W.ft[i].position).multiplyScalar(sc).applyQuaternion(lq);
      const F=t.F[i].copy(U).add(ku).add(fk),a=t.a[i]=ku.length(),b=t.b[i]=fk.length(),c=t.c[i]=cl(1.25-(F.y-P.y-ah)/(ah*1.3),0,1)/* 1 = Fuss steht */,n=norm(F.x,F.z,.12,t.N[i]);
      const T=t.T[i].copy(F);T.y+=(cl(hw(F.x,F.z)-P.y,-.55,.5)+ah*(1/Math.max(.7,n.y)-1)*c)*w;
      const dx=T.x-U.x,dz=T.z-U.z,L=(a+b)*.998;drop=Math.max(drop,U.y-T.y-Math.sqrt(Math.max(0,L*L-dx*dx-dz*dz)))}
    t.dh+=(cl(drop,0,.42)-t.dh)*Math.min(1,ad*14);
    for(const s of t.sv){s.q.copy(s.b.quaternion);if(s.p)s.p.copy(s.b.position)}t.on=1;
    const fx=Math.cos(o.yaw),fz=-Math.sin(o.yaw);
    _p.y-=t.dh;W.pel.position.copy(_p.applyMatrix4(M.copy(W.pel.parent.matrixWorld).invert()));
    /* das Werkzeug der Arbeitshaltung hängt an der Figur, nicht an der Hand: mit absenken */
    const wz=W.k0>0&&W.cur&&W.tl[W.cur];if(wz){t.wz=wz.holder;t.wy=wz.holder.position.y;wz.holder.position.y-=t.dh/(rig.g.scale.y||1)}
    for(let i=0;i<2;i++){
      const U=t.U[i],T=t.T[i],a=t.a[i],b=t.b[i],ku=t.ku[i],fk=t.fk[i],n0=V[0].copy(ku).add(fk).normalize(),fq=t.fq.copy(t.lq[i]).multiply(W.ft[i].quaternion);
      /* Kniebeuge in derselben Ebene wie im Clip, fast gestreckte Beine beugen sich nach vorn */
      const po=V[1].copy(ku).addScaledVector(n0,-ku.dot(n0));po.x+=fx*.05*(a+b);po.z+=fz*.05*(a+b);
      U.y-=t.dh;const n=V[2].copy(T).sub(U);let d=n.length();n.divideScalar(d||1);d=cl(d,Math.abs(a-b)+1e-3,(a+b)*.9995);
      const x=(a*a-b*b+d*d)/(2*d),hh=Math.sqrt(Math.max(0,a*a-x*x));po.addScaledVector(n,-po.dot(n)).normalize();
      const E=V[3].copy(n).multiplyScalar(x).addScaledVector(po,hh)/* Knie, vom Hüftgelenk aus */;
      Q[1].setFromUnitVectors(ku.normalize(),V[4].copy(E).normalize());const ul=t.uq[i].premultiply(Q[1]);
      fk.applyQuaternion(Q[1]).normalize();Q[2].setFromUnitVectors(fk,V[4].copy(n).multiplyScalar(d).sub(E).normalize());const ll=t.lq[i].premultiply(Q[1]).premultiply(Q[2]);
      fq.premultiply(Q[3].identity().slerp(Q[4].setFromUnitVectors(UP,t.N[i]),t.c[i]*w));
      W.ul[i].quaternion.copy(Q[5].copy(pq).conjugate().multiply(ul));W.ll[i].quaternion.copy(Q[5].copy(ul).conjugate().multiply(ll));W.ft[i].quaternion.copy(Q[5].copy(ll).conjugate().multiply(fq))}
    /* Rumpf: bergauf vorlehnen, bergab etwas zurück (nicht bei Arbeitshaltungen, dort liegt das Werkzeug fest) */
    const st=moving&&!(W.k0>0&&W.cur!=='carry')?Math.atan(hw(P.x+fx*.5,P.z+fz*.5)-hw(P.x-fx*.5,P.z-fz*.5)):0;t.ln+=(cl(st*.38,-.12,.24)*w-t.ln)*Math.min(1,ad*5);
    if(Math.abs(t.ln)>.004&&W.abd.parent===W.hips&&W.hips.parent===W.pel){const hq=Q[1].copy(pq).multiply(W.hips.quaternion),q=Q[2].copy(hq).multiply(W.abd.quaternion).premultiply(Q[3].setFromAxisAngle(V[0].set(fz,0,-fx),t.ln));W.abd.quaternion.copy(hq.conjugate().multiply(q))}};
  /* Ganzer Körper neigt sich mit dem Gelände: len/wid = Abstand der Aufstandspunkte (Welteinheiten), kp/kr = Anteil Längs-/Querneigung */
  R.neig=(o,dt,len,wid,kp,kr)=>{if(!R.an){o.obj.rotation.set(0,o.yaw,0);return}/* zum Vergleichen: TRITT.an=false */
    const ob=o.obj,P=ob.position,fx=Math.cos(o.yaw)*len/2,fz=-Math.sin(o.yaw)*len/2,sx=Math.sin(o.yaw)*wid/2,sz=Math.cos(o.yaw)*wid/2;
    const f=hw(P.x+fx,P.z+fz),b=hw(P.x-fx,P.z-fz),r=hw(P.x+sx,P.z+sz),l=hw(P.x-sx,P.z-sz),pi=cl(Math.atan2(f-b,len),-.7,.7)*kp,ro=cl(Math.atan2(l-r,wid),-.6,.6)*kr,av=(f+b+l+r)/4;
    if(o.np===undefined){o.np=pi;o.nr=ro;ob.rotation.order='YZX'}else{const k=Math.min(1,dt*9);o.np+=(pi-o.np)*k;o.nr+=(ro-o.nr)*k}
    ob.rotation.set(o.nr,o.yaw,o.np);P.y+=av>P.y?av-P.y:(av-P.y)*.5};
  /* Gefallene: k 0..1 = Anteil, mit dem der Körper sich an den Hang legt */
  R.lege=(ob,yaw,k)=>{const P=ob.position,n=norm(P.x,P.z,.7,V[0]);ob.quaternion.setFromAxisAngle(UP,yaw).premultiply(Q[0].identity().slerp(Q[1].setFromUnitVectors(UP,n),k))};
  return R})();
