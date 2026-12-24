/* Epochenkrieg – Arbeits-Haltungen für die glTF-Menschen (Holzfällen, Beeren pflücken, Bauen, Feldarbeit, Jagd, Last tragen, Umschauen).
   Das Modell bleibt das echte Skelett (Quaternius-Figuren): nach dem Abspielen des Grund-Clips (Idle bzw. Knien aus der Animationsbibliothek)
   werden Hüfte, Wirbelsäule, Kopf, Beine und Arme per Knochen-Drehung und Zwei-Knochen-IK (EKMODELS.util.ik2) auf Zielpunkte gestellt.
   Alle Punkte stehen im Figurenraum, gemessen in Körperhöhen H: x = vorn, y = oben, z = rechts. Die Werkzeuge (echte glTF-Modelle) hängen
   nicht an der Hand, sondern folgen der rechten Hand (Griffpunkt) und stehen in einer festen Richtung; die linke Hand greift den Stiel.
   Takt: ph (0..1) kommt aus der Spielrechnung (u.gt/u.gl bzw. u.bt/u.cd, siehe wkPhase in render3d.js); ph = 0 ist der Aufprall (Geräusch, Späne).
   Zeichnen ohne Spielwirkung: ändert keine Sammelraten. Skelette ohne die erwarteten Knochen bekommen kein rig.wp (dann bleibt der Clip). */
const WPOSE=(()=>{
  const EU=EKMODELS.util;
  const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=x=>{x=cl(x,0,1);return x*x*(3-2*x)},D=Math.PI/180;
  const nrm=n=>n.replace(/[.\s_]/g,'').toLowerCase(),m3=new THREE.Matrix3();
  const A=[...Array(10)].map(()=>new THREE.Vector3()),QA=new THREE.Quaternion(),QB=new THREE.Quaternion(),MB=new THREE.Matrix4();
  const R={files:[],n:0,max:80},EL_L=[0,-.6,-.8],EL_R=[0,-.6,.8];
  /* Grund-Clip je Tätigkeit: Idle, nur Beeren: Knien aus der Animationsbibliothek (hinknien ab 0,25 s, halten bei 1,9 s, beim Aufstehen ab 4,3 s) */
  const BASE={chop:{clip:'Idle'},mine:{clip:'Idle'},build:{clip:'Idle'},farm:{clip:'Idle'},hunt:{clip:'Idle'},
    pick:{clip:'UAL:Fixing_Kneeling',from:.25,at:1.9,out:4.3,rate:1.15,fade:.3,outRate:1.5,outFade:.5}};
  /* Werkzeuge: Griffpunkte entlang des Stiels in Modelleinheiten (Ursprung = Griff, +Y = Kopfende, +X = Schneide); r = rechte, l = linke Hand, mul = Grösse */
  const TOOLS={'poly/axt.glb':{mul:1.1,r:.05,l:-.5},'poly/hammer.glb':{mul:.9,r:.15,l:-.75},'poly/hammer.glb|build':{mul:.95,r:-.1,l:-.55},'neu/Scythe.glb':{mul:1,r:-.3,l:-1.15},'neu/Spear.glb':{mul:.55,r:-1.3,l:.35},
    /* Waffenkammer: Modelle in Metern */'poly/sense.glb':{mul:1,r:-.12,l:-.46},'poly/sense_stein.glb':{mul:1,r:-.12,l:-.46},'poly/speer_stein.glb':{mul:.85,r:-.5,l:-.24},'poly/speer_bronze.glb':{mul:.85,r:-.5,l:-.24},'poly/speer_eisen.glb':{mul:.85,r:-.5,l:-.24}};
  /* Beiwerk (manifest.wprops): Beutel beim Beerenpflücken; Last auf dem Rücken */
  const hs=(a,b)=>{const s=Math.sin(a*12.9898+b*78.233)*43758.5453;return s-Math.floor(s)};
  function kf(ph,keys,out){let i=0;while(i<keys.length-2&&ph>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],x=cl((ph-a[0])/((b[0]-a[0])||1),0,1),e=b[2]?Math.pow(x,b[2]):sm(x);
    for(let j=0;j<out.length;j++)out[j]=a[1][j]+(b[1][j]-a[1][j])*e;return out}
  /* Schlag-Tätigkeiten: Tabelle [ph, [Griffpunkt x,y,z (H), Stielwinkel hoch/runter (°), Stiel seitlich (°), Rumpf vor (rad), Hüfte x,y (H), Drehung (rad), Kopf nicken (rad)], Beschleunigung]
     ph 0 = Treffer. Der letzte Schlüssel ist der erste: der Hieb beschleunigt in den Aufprall. */
  /* Masse für die echten Körperproportionen (Schulter .85 H, Armlänge .34 H) */
  const CHOP0=[.29,.63,-.02,-4,-8,.30,.05,-.05,-.22,.12],MINE0=[.31,.56,0,-26,0,.44,.06,-.07,-.05,.16],BAU0=[.31,.62,.07,-12,-6,.24,.03,-.03,-.08,.18];
  const SWING={
    chop:{keys:[[0,CHOP0],[.08,[.29,.63,-.02,-2,-8,.29,.05,-.05,-.21,.12]],[.36,[.16,.78,.08,45,20,.10,.01,-.02,.10,.05]],[.62,[.03,.92,.13,112,30,-.06,-.02,0,.34,-.02]],[.76,[.01,.94,.14,122,32,-.09,-.03,0,.38,-.04]],[1,CHOP0,2.4]],
      fa:[[.13,-.11],[-.13,.10]],two:1,el:[[.1,-.8,-.6],[-.1,-.7,.8]]},
    mine:{keys:[[0,MINE0],[.10,[.31,.56,0,-24,0,.42,.06,-.07,-.05,.16]],[.42,[.16,.84,.03,40,0,.12,0,-.02,.02,.05]],[.66,[.05,1.08,.04,108,6,-.12,-.02,0,.08,-.06]],[.80,[.03,1.11,.04,118,6,-.16,-.03,0,.10,-.10]],[1,MINE0,2.2]],
      fa:[[.12,-.11],[-.13,.10]],two:1,el:[[.1,-.8,-.7],[.1,-.8,.7]]},
    build:{keys:[[0,BAU0],[.10,[.31,.62,.07,-9,-6,.24,.03,-.03,-.08,.18]],[.58,[.13,.90,.15,84,8,.12,0,-.01,.14,.12]],[.68,[.12,.92,.15,92,8,.11,0,-.01,.16,.11]],[1,BAU0,2]],
      fa:[[.06,-.10],[-.08,.10]],two:0,el:[[0,-.8,-.7],[-.3,-.7,.7]],lh:[.33,.58,-.09]},
    farm:{keys:[[0,[.26,.56,-.10,-40,-42,.34,.04,-.05,-.34,.22]],[.12,[.24,.56,-.12,-40,-50,.34,.04,-.05,-.38,.22]],[.45,[.20,.58,.10,-36,22,.26,.01,-.03,.26,.16]],[.70,[.18,.58,.14,-35,34,.24,0,-.03,.34,.16]],[1,[.26,.56,-.10,-40,-42,.34,.04,-.05,-.34,.22],2]],
      fa:[[.09,-.11],[-.10,.11]],two:1,roll:-80,el:[[0,-.7,-.8],[-.2,-.7,.8]]},
    hunt:{keys:[[0,[.30,.74,.03,-3,0,.20,.06,-.03,-.20,.05]],[.18,[.28,.74,.03,-3,0,.19,.06,-.03,-.18,.05]],[.55,[-.02,.68,.13,4,2,.02,-.03,-.01,.34,0]],[.80,[-.03,.68,.13,4,2,.02,-.03,-.01,.36,0]],[1,[.30,.74,.03,-3,0,.20,.06,-.03,-.20,.05],2.5]],
      fa:[[.14,-.10],[-.14,.10]],two:1,el:[[.1,-.8,-.6],[-.5,-.6,.7]]}};
  const PROF={};
  /* Beeren pflücken (kniend): rechte Hand greift in den Strauch, zupft, führt die Beeren zum Beutel, legt sie ab und greift neu; linke Hand stützt sich ab */
  const PK=[[0,[.50,-.30,.04]],[.10,[.45,-.27,.04]],[.40,[.38,-.20,-.06]],[.52,[.06,-.52,-.32]],[.66,[.06,-.52,-.32]],[.92,[.56,-.26,.05],1.6],[1,[.50,-.30,.04]]];
  PROF.pick=(W,c,P)=>{const ph=c.ph,v=[0,0,0];kf(ph,PK,v);const near=ph>.7||ph<.2,zz=v[2]+(near?(hs(c.n,3)-.5)*.12:0),yy=v[1]+(near?(hs(c.n,7)-.5)*.09:0),toBag=sm(1-Math.abs(ph-.55)/.25);
    P.hr=[[.16,-.46,-.03+Math.sin(ph*6.283)*.02],[v[0],yy,zz]];P.el=[[0,-.4,-.9],[0,-.4,.9]];P.lean=-.22;P.twist=-.15*toBag;P.head=[.25,.1*(zz>0?1:-1)*(1-toBag)-.1*toBag]};
  /* Umschauen im Stand: ab und zu dreht die Figur den Kopf (und ein wenig den Oberkörper) zur Seite */
  PROF.idle=(W,c,P)=>{const G=W.gl;G.t-=c.dt;if(G.t<=0){const r=hs(W.id,G.n++);G.t=2.5+r*4.5;G.to=r<.35?0:(hs(G.n,W.id)-.5)*1.5;G.t2=1.2+hs(G.n,3)*1.4}
    else if(G.t2>0){G.t2-=c.dt}else G.to=0;G.y+=(G.to-G.y)*Math.min(1,c.dt*3);P.head=[Math.abs(G.y)*.08,G.y];P.twist=G.y*.2};
  /* Last tragen (Rucksack mit Ladung): leicht vorgebeugt, Kopf gesenkt, die Hände fassen die Schultergurte vor der Brust, Ellbogen nach aussen */
  PROF.carry=(W,c,P)=>{const w=c.ct==='wood';P.lean=w?.17:.14;P.head=[.1,0];P.hr=[[.06,-.075,.02],[.06,-.075,-.02]];P.el=[[-.3,-.9,-.4],[-.3,-.9,.4]]};
  for(const k in SWING)PROF[k]=(W,c,P)=>{const S=SWING[k],v=[0,0,0,0,0,0,0,0,0,0];kf(c.ph,S.keys,v);const j=(hs(c.n,5)-.5)*.05,x=v[3]*D,y=v[4]*D;
    P.tool=[v[0],v[1],v[2]+j,x,y,(S.roll||0)*D];P.two=S.two;P.lean=v[5];P.hip=[v[6],v[7],0];P.twist=v[8];P.head=[v[9],0];P.el=S.el;P.fa=S.fa;if(S.lh)P.h=[S.lh,null]};
  function newP(){return{hip:null,lean:0,side:0,twist:0,head:null,fa:null,h:null,hr:null,el:null,tool:null,two:0,ft:null}}
  /* ---------- Aufbau: Knochen suchen ---------- */
  function setup(rig,root,wrap,k,u){
    const bn={};root.traverse(o=>{if(o.name)bn[nrm(o.name)]=o});const pr=a=>[bn[a+'l'],bn[a+'r']];
    const ua=pr('upperarm'),la=pr('lowerarm'),wr=pr('wrist'),ul=pr('upperleg'),ll=pr('lowerleg'),ft=pr('foot');
    if([bn.hips,bn.abdomen,bn.torso,bn.chest,bn.head,...ua,...la,...wr,...ul,...ll,...ft].some(x=>!x))return null;
    const end=[bn.lowerleglend||ft[0],bn.lowerlegrend||ft[1]],pel=ul[0].parent,isD=(a,b)=>{for(let q=a.parent;q;q=q.parent)if(q===b)return true;return false};
    wrap.updateMatrixWorld(true);const hp=new THREE.Vector3();bn.head.getWorldPosition(hp);wrap.worldToLocal(hp);
    const W={rig,wrap,root,id:u&&u.id||0,H:hp.y*1.05,pel,hips:bn.hips,abd:bn.abdomen,tor:bn.torso,che:bn.chest,nek:bn.neck||bn.head,hd:bn.head,ua,la,wr,ul,ll,ft,end,ind:!isD(ft[0],ll[0]),
      k0:0,tg:0,cur:null,sv:[],tl:{},tip:new THREE.Vector3(),gl:{t:1+hs(u&&u.id||0,1)*3,n:0,y:0,to:0,t2:0},c:{ph:0,n:0,dt:.016},props:{}};
    const all=[pel,W.hips,W.abd,W.tor,W.che,W.nek,W.hd,...ua,...la,...wr,...ul,...ll];if(W.ind)all.push(...ft);
    W.faust=!!(root.getObjectByName('Index1R')||root.getObjectByName('Index1.R'))&&!!(rig.gl&&rig.gl.userData&&rig.gl.userData.mensch);if(W.faust)all.push(...wr);W.sv=[...new Set(all)].map(b=>({b,q:new THREE.Quaternion(),p:new THREE.Vector3()}));
    {const q=new THREE.Vector3();ft[0].getWorldPosition(q);wrap.worldToLocal(q);W.ah=Math.max(.01,q.y)}/* Knöchelhöhe über der Sohle (Ruhelage), für den Stand am Hang (tritt.js) */
    W.F0=[new THREE.Vector3(),new THREE.Vector3()];W.FQ=[new THREE.Quaternion(),new THREE.Quaternion()];
    /* Ruhelage (Bindepose) des Brustbeins merken: Last und Rucksack hängen später in einem Rahmen, der an der Figur ausgerichtet ist, egal in welcher Haltung sie gerade steht */
    {const qc=new THREE.Quaternion(),qw=new THREE.Quaternion(),ws=new THREE.Vector3(),ww=new THREE.Vector3(),c0=new THREE.Vector3();bn.chest.getWorldQuaternion(qc);wrap.getWorldQuaternion(qw);bn.chest.getWorldScale(ws);wrap.getWorldScale(ww);
      bn.chest.getWorldPosition(c0);wrap.worldToLocal(c0);W.hq=qc.invert().multiply(qw);W.hs=ww.x/(ws.x||1);W.c0=c0;W.key=rig.gl&&rig.gl.scene?rig.gl.scene.uuid:'?'}
    try{const gat=u&&typeof UNITS!=='undefined'&&UNITS[u.type]&&UNITS[u.type].gather;if(gat)backOf(W,root);if(!PCK&&!PCK_BAD&&root.getObjectByName('Backpack_3')){PCK_BAD=true;bakePack(W,root);PCK_BAD=!PCK}}catch(err){console.warn('Rucksack',err)}
    return W}
  const baseOf=kd=>BASE[kd]||null,hasTool=kd=>kd==='chop'||kd==='mine'||kd==='build'||kd==='farm'||kd==='hunt';
  /* Werkzeug als Kind der Figur (nicht der Hand): Modell-Ursprung = Griff, +Y = Kopf; Grösse wie bisher k·scale (aus dem Manifest) */
  function tool(rig,root,wrap,spec,kd,k,team){
    const W=rig.wp,gl=EKMODELS.files.get(spec.file);if(!W||!gl)return null;const cfg=TOOLS[spec.file+'|'+kd]||TOOLS[spec.file]||{mul:1,r:0,l:-.4};
    const m=EKGLTF.SkeletonUtils.clone(gl.scene);EU.prepare(m,0);const inner=new THREE.Group(),holder=new THREE.Group();inner.add(m);holder.add(inner);
    const sc=k*(spec.scale||1)*cfg.mul;inner.scale.setScalar(sc);wrap.add(holder);holder.userData.wp=1;
    const bb=EU.box(m),hi=bb.max.y,lo=bb.min.y;W.tl[kd]={holder,sc,cfg,hi,lo};return holder}
  /* Beiwerk (manifest.wprops): Beutel für die Beeren liegt vor der Figur am Boden */
  function props(rig,root,wrap,k){
    const W=rig.wp,F=EKMODELS.files,man=EKMODELS.util.man(),en=man&&man.wprops&&man.wprops.bag,gl=en&&F.get(en.file);if(!W||!gl)return W;
    const o=EKGLTF.SkeletonUtils.clone(gl.scene);EU.prepare(o,0);const gr=new THREE.Group();gr.add(o);const s=EU.box(o).getSize(new THREE.Vector3());o.scale.setScalar(W.H*.2/(Math.max(s.x,s.z)||1));
    const b2=EU.box(o),c=b2.getCenter(new THREE.Vector3());o.position.set(-c.x,-b2.min.y,-c.z);gr.position.set(.24*W.H,0,-.26*W.H);gr.visible=false;wrap.add(gr);W.props.bag=gr;return W}
  /* ---------- Rucksack und Ladung ----------
     Der Rucksack kommt aus dem Modell „Adventurer“ (dort versteckt: Backpack_3 = Sack, Backpack_4 = Schnallen). Beim Aufbau einer solchen Figur (Ruhelage) werden die Teile
     einmal in Figurenmasse (Höhen H, vom Brustbein aus, an der Figur ausgerichtet) eingebacken und dann für alle Figuren benutzt; die Rückenfläche jeder Figur wird einmal
     gemessen, damit der Rucksack genau am Rücken anliegt. Beides hängt am Brustbein (bewegt sich mit Oberkörper, Atmen, Beugen). Obenauf liegt die Ladung je Rohstoff (wprops.cargo_*). */
  let PCK=null,PCK_TRIED=false,PCK_BAD=false;const BK=new Map(),vtx=(m,i,v,wrap)=>{m.getVertexPosition(i,v);v.applyMatrix4(m.matrixWorld);return wrap.worldToLocal(v)};
  /* Rückenfläche: kleinster x-Wert der Figur hinter dem Brustbein (Höhen H vom Brustbein aus), nur in Ruhelage messen (beim Aufbau), je Modelldatei einmal */
  function backOf(W,root){
    let r=BK.get(W.key);if(r!==undefined)return r;const H=W.H,C=W.c0,v=new THREE.Vector3();let mn=1e9;
    root.traverse(m=>{if(!m.isSkinnedMesh||/^Backpack/i.test(m.name))return;m.skeleton.update();const n=m.geometry.attributes.position.count;
      for(let i=0;i<n;i+=2){vtx(m,i,v,W.wrap);const x=(v.x-C.x)/H,y=(v.y-C.y)/H,z=(v.z-C.z)/H;if(y>-.17&&y<-.02&&Math.abs(z)<.06&&x<mn)mn=x}});
    r=mn<0&&mn>-.5?mn:-.06;BK.set(W.key,r);return r}
  function bakePack(W,root){
    const man=EKMODELS.util.man(),en=man&&man.wprops&&man.wprops.pack,re=new RegExp(en&&en.mesh||'^Backpack_[34]$'),H=W.H,C=W.c0,v=new THREE.Vector3(),parts=[];
    root.traverse(m=>{if(!m.isSkinnedMesh||!re.test(m.name))return;m.skeleton.update();const g0=m.geometry,n=g0.attributes.position.count,P=new Float32Array(n*3);
      for(let i=0;i<n;i++){vtx(m,i,v,W.wrap);P[i*3]=(v.x-C.x)/H;P[i*3+1]=(v.y-C.y)/H;P[i*3+2]=(v.z-C.z)/H}
      let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));if(g0.index)g.setIndex(g0.index);g=g.index?g.toNonIndexed():g;g.computeVertexNormals();g.computeBoundingBox();
      const mt=Array.isArray(m.material)?m.material[0]:m.material;parts.push({g,mat:mt,name:mt.name})});
    if(!parts.length)return;const bb=new THREE.Box3();parts.forEach(p=>bb.union(p.g.boundingBox));PCK={parts,bb,back:backOf(W,root),mats:new Map()}}
  /* Ladung: je Rohstoff ein echtes Modell obenauf (wprops.cargo_wood|stone|iron|gold|food|oil, sonst cargo_other): w = Länge in H, sc = Streckung x/y/z, rot in Grad, tint, dy = Höhe */
  function cargo(W,ct,top){
    const man=EKMODELS.util.man(),wp=man&&man.wprops,en=wp&&(wp['cargo_'+ct]||wp.cargo_other),gl=en&&EKMODELS.files.get(en.file);if(!gl)return null;
    const o=EKGLTF.SkeletonUtils.clone(gl.scene);EU.prepare(o,0);
    if(en.tint)o.traverse(x=>{if(!x.isMesh)return;const f=m=>{const c=m.clone();c.color.set(en.tint);if(en.metal!==undefined)c.metalness=en.metal;return c};x.material=Array.isArray(x.material)?x.material.map(f):f(x.material)});
    const r=en.rot||[0,0,0];o.rotation.set(r[0]*D,r[1]*D,r[2]*D);const gr=new THREE.Group();gr.add(o);
    const s=EU.box(o).getSize(new THREE.Vector3());o.scale.setScalar((en.w||.3)*W.H/(Math.max(s.x,s.z)||1));
    if(en.sc)gr.scale.set(en.sc[0],en.sc[1],en.sc[2]);const b2=EU.box(gr),c=b2.getCenter(new THREE.Vector3());o.position.set(-c.x/gr.scale.x,-b2.min.y/gr.scale.y,-c.z/gr.scale.z);
    gr.position.set(top.x*W.H,(top.y+(en.dy||0))*W.H,top.z*W.H);return gr}
  /* Rucksack + Ladung als Kind des Brustbeins (Rahmen: an der Figur ausgerichtet, Einheit = Figurenraum); wird beim ersten Tragen angelegt und zu wenigen Meshes verschmolzen */
  function load(W,ct){
    if(!W.hq)return null;const man=EKMODELS.util.man(),wp=man&&man.wprops,pk=wp&&wp.pack,gr=new THREE.Group();let top={x:BK.get(W.key)||-.06,y:-.06,z:0};
    if(!PCK&&!PCK_TRIED){/* noch keine Adventurer-Figur gebaut (z. B. Spielstart in einem späten Zeitalter): kurz eine Ersatzfigur aufbauen, nur zum Einbacken */
      PCK_TRIED=true;try{EKMODELS.makeUnit({id:1,type:'_rucksack',team:0,lvl:0,r:4},()=>({g:new THREE.Group()}),'unit')}catch(err){console.warn('Rucksack-Quelle',err)}}
    if(!W.hold){const h=new THREE.Group();h.quaternion.copy(W.hq);h.scale.setScalar(W.hs);W.che.add(h);W.hold=h}
    const K=PCK;
    if(K){const dx=(BK.get(W.key)!==undefined?BK.get(W.key):K.back)-K.back,tn=pk&&pk.tint||{};
      for(const p of K.parts){let m=K.mats.get(p.name);if(!m){m=p.mat.clone();if(tn[p.name])m.color.set(tn[p.name]);K.mats.set(p.name,m)}
        const mesh=new THREE.Mesh(p.g,m);mesh.scale.setScalar(W.H);mesh.position.set(dx*W.H,0,0);mesh.castShadow=true;mesh.receiveShadow=true;gr.add(mesh)}
      const bb=K.bb;top={x:(bb.min.x+bb.max.x)/2+dx,y:bb.max.y-.015,z:0}}
    const cg=cargo(W,ct,top);if(cg)gr.add(cg);
    W.hold.add(gr);try{EKMODELS.mergeStatic([gr],gr,{cache:true})}catch(err){console.warn('Last verschmelzen',err)}
    gr.visible=false;return gr}
  /* ---------- Anwenden ---------- */
  const fw=(W,x,y,z,o)=>o.set(x*W.H,y*W.H,z*W.H).applyMatrix3(m3),loc=(W,x,y,z,o)=>o.set(x*W.H,y*W.H,z*W.H);
  /* Weltmatrizen der Knochen ohne Dauer-Neuberechnung: getWorldPosition & Co. rechnen bei jeder Abfrage die ganze Eltern-Kette neu (bei 80 Haltungen je Bild der größte Posten).
     Hier trägt jeder veränderte Knochen eine Änderungsmarke (_mod); eine Matrix gilt als aktuell, wenn sie nach der letzten Änderung von Knochen und Vorfahren berechnet wurde (_wv).
     Anker = Eltern des Beckens (wird nie verändert, je Bild einmal aufgefrischt). Ergebnis ist mit der alten Rechnung identisch (geprüft an allen Tätigkeiten). */
  let CLK=1,T0=0,ANC=null;const _p=new THREE.Vector3(),_s=new THREE.Vector3(),QF=[0,1,2].map(()=>new THREE.Quaternion()),VF=[...Array(10)].map(()=>new THREE.Vector3());
  const mod=b=>{b._mod=++CLK},ver=b=>b===ANC?0:Math.max(b._mod||0,ver(b.parent));
  function fresh(b){if(b===ANC)return;if((b._wv||0)>T0&&b._wv>=ver(b))return;const p=b.parent;fresh(p);if(b.matrixAutoUpdate)b.updateMatrix();b.matrixWorld.multiplyMatrices(p.matrixWorld,b.matrix);b._wv=CLK}
  const wpos=(b,o)=>{fresh(b);return o.setFromMatrixPosition(b.matrixWorld)},wquat=(b,o)=>{fresh(b);b.matrixWorld.decompose(_p,o,_s);return o};
  function turnF(b,q){wquat(b.parent,QF[1]);QF[2].copy(QF[1]).invert();b.quaternion.premultiply(q.premultiply(QF[2]).multiply(QF[1]));mod(b)}/* Drehung q (Welt) auf Knochen b */
  function aimF(b,child,to){const P=wpos(b,VF[0]),C=wpos(child,VF[1]);turnF(b,QF[0].setFromUnitVectors(C.sub(P).normalize(),VF[2].copy(to).sub(P).normalize()))}
  function ik2(U,L,H,T,pole,off){const S=wpos(U,VF[3]),a=S.distanceTo(wpos(L,VF[4])),b=VF[4].distanceTo(wpos(H,VF[5])),n=VF[6].copy(T).sub(S);
    let d=n.length();n.divideScalar(d||1);d=Math.min(Math.max(d-off,Math.abs(a-b)+1e-3),(a+b)*.999);const x=(a*a-b*b+d*d)/(2*d),hh=Math.sqrt(Math.max(0,a*a-x*x));
    const m=VF[7].copy(pole).addScaledVector(n,-pole.dot(n)).normalize(),E=VF[8].copy(S).addScaledVector(n,x).addScaledVector(m,hh),Tc=VF[9].copy(S).addScaledVector(n,d);
    aimF(U,L,E);aimF(L,H,Tc)}
  /* Handachsen der Figuren aus models/menschen: Finger = +Y, Zeigefingerseite = ±Z; der Stiel liegt 35° zu den Fingern geneigt in der Faust */
  const FIQ=[-1,1].map(z=>{const k=35*D,f=new THREE.Vector3(0,1,0),s=new THREE.Vector3(z>0?.12:-.05,0,z).normalize(),b=s.clone().multiplyScalar(Math.cos(k)).addScaledVector(f,Math.sin(k)),e=f.clone().multiplyScalar(Math.cos(k)).addScaledVector(s,-Math.sin(k));
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(b,e,b.clone().cross(e))).invert()});
  const rotB=(b,ax,ang)=>{if(Math.abs(ang)>1e-4)turnF(b,QA.setFromAxisAngle(ax,ang))};
  function restore(W){for(const s of W.sv){s.b.quaternion.copy(s.q);s.b.position.copy(s.p)}W.saved=false}
  const VX=new THREE.Vector3(),VY=new THREE.Vector3(),VZ=new THREE.Vector3(),TG=[new THREE.Vector3(),new THREE.Vector3()],VG=new THREE.Vector3(),VD=new THREE.Vector3(),VE=new THREE.Vector3(),VT=new THREE.Vector3(),VW=new THREE.Vector3();
  function apply(W,P,kk,dt){
    const wrap=W.wrap,H=W.H;T0=CLK;CLK++;ANC=W.pel.parent;ANC.updateWorldMatrix(true,false);m3.setFromMatrix4(wrap.matrixWorld);
    for(const s of W.sv){s.q.copy(s.b.quaternion);s.p.copy(s.b.position)}W.saved=true;
    const X=fw(W,1,0,0,VX).normalize(),Y=fw(W,0,1,0,VY).normalize(),Z=fw(W,0,0,1,VZ).normalize(),legs=P.fa||P.hip;
    /* Füsse aus dem Clip merken, bevor etwas verändert wird */
    if(legs)for(let i=0;i<2;i++){wpos(W.ft[i],W.F0[i]);wquat(W.ft[i],W.FQ[i])}
    /* Hüfte */
    if(P.hip){const d=fw(W,P.hip[0]*kk,P.hip[1]*kk,P.hip[2]*kk,A[0]);const p=wpos(W.pel,A[1]).add(d);W.pel.position.copy(W.pel.parent.worldToLocal(p));mod(W.pel)}
    /* Wirbelsäule: Neigen (vor = positiv), Drehen, Seitneigen; Kopf */
    const ln=P.lean*kk,tw=P.twist*kk,sd=P.side*kk;
    if(ln||tw||sd)for(const[b,f,t]of[[W.abd,.3,0],[W.tor,.35,.5],[W.che,.35,.5]]){rotB(b,Z,-ln*f);rotB(b,Y,-tw*t);rotB(b,X,sd*f)}
    if(P.head){rotB(W.nek,Z,-P.head[0]*kk*.5);rotB(W.hd,Z,-P.head[0]*kk*.5);rotB(W.nek,Y,-P.head[1]*kk*.5);rotB(W.hd,Y,-P.head[1]*kk*.5)}
    /* Beine: Füsse bleiben fest am Boden (Zielpunkt aus Clip oder P.fa), Knie nach vorn */
    if(legs){for(let i=0;i<2;i++){const T=A[2].copy(W.F0[i]);if(P.fa&&P.fa[i]){wrap.worldToLocal(T);const f=P.fa[i];T.x+=(f[0]*H-T.x)*kk;T.z+=(f[1]*H-T.z)*kk;wrap.localToWorld(T)}
        ik2(W.ul[i],W.ll[i],W.end[i],T,fw(W,1,0,i?.25:-.25,A[3]),0);
        if(W.ind){fresh(W.ft[i].parent);W.ft[i].position.copy(W.ft[i].parent.worldToLocal(A[4].copy(T)));mod(W.ft[i])}
        else{wquat(W.ft[i].parent,QB).invert();W.ft[i].quaternion.copy(QB.multiply(W.FQ[i]));mod(W.ft[i])}}}
    /* Handziele: P.hr = relativ zur Schulter, P.h = im Figurenraum, Werkzeug: rechter Griff + linker Griff am Stiel */
    const palm=.08*H/2.1,has=[false,false],TL=P.tool&&W.tl[W.cur];
    for(let i=0;i<2;i++){
      if(P.hr&&P.hr[i]){wpos(W.ua[i],TG[i]).add(fw(W,P.hr[i][0],P.hr[i][1],P.hr[i][2],A[7]));has[i]=true}
      else if(P.h&&P.h[i]){loc(W,P.h[i][0],P.h[i][1],P.h[i][2],TG[i]);wrap.localToWorld(TG[i]);has[i]=true}}
    let d=null,e=null;
    if(TL){const t=P.tool,a=t[3],b=t[4];d=VD.set(Math.cos(a)*Math.cos(b),Math.sin(a),Math.cos(a)*Math.sin(b));e=VE.set(Math.sin(a)*Math.cos(b),-Math.cos(a),Math.sin(a)*Math.sin(b));
      if(t[5])e.applyAxisAngle(d,t[5]);
      loc(W,t[0],t[1],t[2],VG);TG[1].copy(VG);wrap.localToWorld(TG[1]);has[1]=true;
      if(P.two){VT.copy(VG).addScaledVector(d,(TL.cfg.l-TL.cfg.r)*TL.sc);TG[0].copy(VT);wrap.localToWorld(TG[0]);has[0]=true}}
    for(let i=0;i<2;i++){if(!has[i])continue;const c=wpos(W.wr[i],A[8]);const q=A[9].copy(c).lerp(TG[i],kk);
      const el=P.el&&P.el[i]||(i?EL_R:EL_L);ik2(W.ua[i],W.la[i],W.wr[i],q,fw(W,el[0],el[1],el[2],A[3]),palm)}
    /* Fäuste um den Stiel: Zeigefingerseite zum Werkzeugkopf (nur Figuren aus models/menschen, deren Handachsen bekannt sind) */
    if(TL&&W.faust)for(let i=P.two?0:1;i<2;i++){const dw=A[0].copy(d).applyMatrix3(m3).normalize(),fo=wpos(W.wr[i],A[1]).sub(wpos(W.la[i],A[2])).normalize();fo.addScaledVector(dw,-fo.dot(dw));if(fo.lengthSq()<.02)continue;fo.normalize();
        MB.makeBasis(dw,fo,A[3].crossVectors(dw,fo));QA.setFromRotationMatrix(MB).multiply(FIQ[i]);wquat(W.wr[i].parent,QB).invert();W.wr[i].quaternion.slerp(QB.multiply(QA),kk);mod(W.wr[i])}
    /* Werkzeug an die tatsächliche rechte Hand setzen */
    if(TL){const wp=wpos(W.wr[1],A[0]),fd=W.faust?A[1].set(0,1,0).applyQuaternion(wquat(W.wr[1],QA)):A[1].copy(wp).sub(wpos(W.la[1],A[2])).normalize();VW.copy(wp).addScaledVector(fd,palm);wrap.worldToLocal(VW);
      A[4].crossVectors(e,d);MB.makeBasis(e,d,A[4]);TL.holder.quaternion.setFromRotationMatrix(MB);
      TL.holder.position.copy(VW).addScaledVector(d,-TL.cfg.r*TL.sc);
      W.tip.copy(TL.holder.position).addScaledVector(d,TL.hi*TL.sc*.85);wrap.localToWorld(W.tip)}
  }
  /* ---------- je Bild ---------- */
  function run(rig,want,kind,dt,opt){
    const W=rig.wp;if(!W||!opt)return;
    let prof=null;
    if(opt.near){if(want==='work'&&opt.ph!==undefined&&PROF[kind]&&kind!=='fish')prof=kind;else if(want==='idle'&&!opt.fight&&R.n<40)prof='idle';else if(want==='walk'&&opt.cv)prof='carry'}
    if(prof&&W.k0<=0&&!W.cur&&R.n>=R.max)prof=null;/* Rechenbudget je Bild: neue Haltungen nur, solange noch Platz ist (laufende bleiben) */
    if(prof!==W.cur){W.tg=0;if(W.k0<=0){W.cur=prof;W.tg=prof?1:0}}else W.tg=prof?1:0;
    W.k0=cl(W.k0+(W.tg?dt/.3:-dt/.22),0,1);
    for(const kd in W.tl)W.tl[kd].holder.visible=W.cur===kd&&W.k0>.25;
    if(W.props.bag)W.props.bag.visible=W.cur==='pick'&&W.k0>.5;
    {const ct=opt.cv&&want!=='work'&&want!=='attack'?opt.ct:null,L=W.props.load||(W.props.load={});if(ct&&!L[ct]&&L[ct]!==null)L[ct]=load(W,ct);for(const k in L)if(L[k])L[k].visible=k===ct}
    if(!W.cur||W.k0<=0)return;
    const c=W.c;if(opt.ph!==undefined&&want==='work'){c.ph=opt.ph;c.n=opt.n||0}c.dt=dt;c.ct=opt.ct;
    R.n++;const P=newP();PROF[W.cur](W,c,P);apply(W,P,sm(W.k0),dt)}
  return Object.assign(R,{setup,tool,props,run,restore,baseOf,hasTool})
})();
