/* Porträt-Studio (nur Werkzeug, nicht im Spiel): lädt einen Kopf, lässt Haare wachsen, beleuchtet und zeichnet ihn. */
'use strict';
const T=THREE,V3=(x,y,z)=>new T.Vector3(x,y,z);
let SEED=1;const rnd=()=>{SEED=(SEED*1664525+1013904223)>>>0;return SEED/4294967296},rn=()=>rnd()+rnd()+rnd()-1.5;
const sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)};
/* Gebiete auf dem Kopf, gemessen ab Augenmitte in Metern: x Seite, y hoch, z vorn. Rückgabe 0..1 = Dichte */
const G={
 kopf:(o={})=>(x,y,z)=>{const a=Math.abs(x),h=o.stirn||0,t=(.016-z);/* Haarlinie: Stirn oben, Schläfe, um das Ohr, Nacken */
   let l=t<0?.066+h:t<.05?.066+h-t*.5:t<.082?.041+h*.7-(t-.05)*1.6:t<.11?-.012-(t-.082)*1.7:-.075;if(a>.03&&t<.045)l+=(o.ecken||.006)*sm(.02,.045,a);
   if(a>.066&&z>-.115&&z<-.062&&y<.012)return 0;return sm(l-.004,l+.012,y)*(o.oben!==undefined&&y>o.oben?0:1)},
 bart:(o={})=>(x,y,z)=>{const a=Math.abs(x);if(y<-.062&&a<.026&&y>-.081&&z>.005)return 0;if(y>-.052&&a<.034&&z>.0)return 0;const ober=a<.030?-.060:-.060+(a-.030)*(o.wange||1.1),un=-.128-sm(.0,-.05,z)*.004;
   if(a>.052&&z<-.03)return y>-.115&&y<(o.kot?.03:-.02)&&z>-.066?sm(-.066,-.058,z):0;return z>-.075&&y>un&&y<ober?sm(ober+.004,ober-.014,y):0},
 schnurr:()=>(x,y,z)=>{const a=Math.abs(x);return z>.008&&a<.034&&y<-.0525-a*.12&&y>-.0645-a*.25?sm(.034,.028,a):0},
 braue:(o={})=>(x,y,z)=>{const a=Math.abs(x);if(a<(o.innen||.012)||a>.052||z<-.02)return 0;const u=(a-.012)/.04,m=.0195+(o.hoch||0)+.006*Math.sin(Math.min(1,u*1.25)*2.4)-.006*u*u+(o.schraeg||0)*(u-.4),d=(o.dick||.0045)*(1-.55*u);return sm(d,d*.5,Math.abs(y-m))}};
/* Kopf laden, in Haltung bringen und als Weltpunkte ausbacken */
async function kopf(n){
  const ld=u=>new Promise((a,e)=>{const l=new EKGLTF.GLTFLoader();l.setMeshoptDecoder(EKGLTF.MeshoptDecoder);l.load(u,a,null,e)}),frau=/oda|hilde/.test(n);
  const g=await ld('/por/p_'+n+'.glb'),c=await ld('/models/menschen/bewegung_'+(frau?'frau':'mann')+'.glb'),J=await(await fetch('/por/p_'+n+'.json')).json();
  const mx=new T.AnimationMixer(g.scene);mx.clipAction(c.animations.find(a=>a.name==='Idle')).play();mx.setTime(.4);g.scene.updateMatrixWorld(true);
  const pr=g.parser.json.meshes[0].primitives,L=[];g.scene.traverse(o=>{if(o.isSkinnedMesh)L.push(o)});const o0=V3(...J.auge);let hb=null;
  const teile=L.map((o,i)=>{const P=o.geometry.attributes.position,N=o.geometry.attributes.normal,ix=o.geometry.index,m=new Map(),pos=[],nor=[],uv=[],rest=[],id=[],a=V3(),b=V3();
    if(!hb){const k=o.skeleton.bones.findIndex(q=>q.name==='Head');hb=o.skeleton.bones[k].matrixWorld.clone().multiply(o.skeleton.boneInverses[k])}
    for(let q=0;q<ix.count;q++){const v=ix.getX(q);let j=m.get(v);if(j===undefined){j=pos.length/3;m.set(v,j);a.fromBufferAttribute(P,v);rest.push((a.x-o0.x)/J.mass,(a.y-o0.y)/J.mass,(a.z-o0.z)/J.mass);b.fromBufferAttribute(N,v).multiplyScalar(.01).add(a);o.applyBoneTransform(v,a);o.applyBoneTransform(v,b);b.sub(a).normalize();pos.push(a.x,a.y,a.z);nor.push(b.x,b.y,b.z);uv.push(o.geometry.attributes.uv.getX(v),o.geometry.attributes.uv.getY(v))}id.push(j)}
    const ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(pos,3));ge.setAttribute('normal',new T.Float32BufferAttribute(nor,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(id);return{teil:pr[i].extras.teil,team:pr[i].material===1,ge,pos,nor,rest,id,map:o.material.map}});
  return{teile,mass:J.mass,auge:o0.clone().applyMatrix4(hb)}}
/* Haarsatz: S={ort,zahl,laenge,richt(x,y,z)->[x,y,z] Kämmrichtung,abst (wie steil),schwer,kraus,wild,buendel,straehnen,breite,farbe:[wurzel,spitze],streu,seg} */
function wachsen(K,S){
  const H=K.teile.find(t=>t.teil==='haut'),P=H.pos,N=H.nor,Q=H.rest,I=H.id,M=K.mass,cum=[];let A=0;const a=V3(),b=V3(),c=V3();
  for(let i=0;i<I.length;i+=3){const q=[0,1,2].map(k=>I[i+k]*3),m=[0,1,2].map(k=>(Q[q[0]+k]+Q[q[1]+k]+Q[q[2]+k])/3);let w=0;if(m[1]>-.2){w=Math.max(S.ort(...m),...q.map(j=>S.ort(Q[j],Q[j+1],Q[j+2])));a.fromArray(P,q[0]);b.fromArray(P,q[1]).sub(a);c.fromArray(P,q[2]).sub(a);w=w>0?b.cross(c).length():0}A+=w;cum.push(A)}
  if(!A)return null;
  const wurzel=()=>{for(let k=0;k<60;k++){const r=rnd()*A;let lo=0,hi=cum.length-1;while(lo<hi){const m=lo+hi>>1;cum[m]<r?lo=m+1:hi=m}const q=[0,1,2].map(j=>I[lo*3+j]*3);let u=rnd(),v=rnd();if(u+v>1){u=1-u;v=1-v}const f=(X,j)=>X[q[0]+j]*(1-u-v)+X[q[1]+j]*u+X[q[2]+j]*v,r3=[f(Q,0),f(Q,1),f(Q,2)];if(rnd()<S.ort(...r3))return{p:V3(f(P,0),f(P,1),f(P,2)),n:V3(f(N,0),f(N,1),f(N,2)).normalize(),q:r3}}return null};
  /* Abstand zu Haut und Kleidung: nächster Punkt im Gitter */
  if(!K.gr||K.oh!==S.ohne){K.oh=S.ohne;K.gr=new Map();for(const t of K.teile)if(!/eyes/.test(t.teil)&&!(S.ohne&&S.ohne.test(t.teil)))for(let i=0;i<t.pos.length;i+=3){const k=[0,1,2].map(j=>Math.floor(t.pos[i+j]/.02)).join();let l=K.gr.get(k);if(!l)K.gr.set(k,l=[]);l.push(t.pos[i],t.pos[i+1],t.pos[i+2],t.nor[i],t.nor[i+1],t.nor[i+2])}}
  const weg=(p,eps)=>{const X=Math.floor(p.x/.02),Y=Math.floor(p.y/.02),Z=Math.floor(p.z/.02);let bd=1e9,bl=null,bi=0;for(let x=X-1;x<=X+1;x++)for(let y=Y-1;y<=Y+1;y++)for(let z=Z-1;z<=Z+1;z++){const l=K.gr.get(x+','+y+','+z);if(l)for(let i=0;i<l.length;i+=6){const d=(p.x-l[i])**2+(p.y-l[i+1])**2+(p.z-l[i+2])**2;if(d<bd){bd=d;bl=l;bi=i}}}if(!bl)return;const d=(p.x-bl[bi])*bl[bi+3]+(p.y-bl[bi+1])*bl[bi+4]+(p.z-bl[bi+2])*bl[bi+5];if(d<eps){const m=eps-d;p.x+=bl[bi+3]*m;p.y+=bl[bi+4]*m;p.z+=bl[bi+5]*m}};
  const n=S.seg||12,leit=[];
  for(let i=0;i<(S.straehnen||300);i++){const w=wurzel();if(!w)continue;const l=(typeof S.laenge==='function'?S.laenge(...w.q):S.laenge)*M*(1+rn()*(S.streu||.25)),r=S.richt(...w.q),d=V3(...r).normalize().addScaledVector(w.n,S.abst??.6).normalize(),pts=[w.p.clone()],p=w.p.clone(),wi=V3(rn(),rn(),rn()).multiplyScalar(S.wild||.2);d.add(wi).normalize();if(d.dot(w.n)<.05)d.addScaledVector(w.n,.1-d.dot(w.n)).normalize();
    const ph=rnd()*6.28,fr=(S.kraus?S.kraus[1]:0)*(.8+rnd()*.4),am=S.kraus?S.kraus[0]:0,e1=V3(0,1,0).cross(d).normalize(),e2=e1.clone().cross(d);
    for(let k=1;k<=n;k++){const t=k/n;d.y-=(S.schwer||0)*600*l/n*(.25+t);if(S.zug){const z=S.zug(p,K,t,w.q);if(z)d.addScaledVector(z,1)}d.normalize();p.addScaledVector(d,l/n);const q=p.clone();if(am)q.addScaledVector(e1,Math.cos(ph+t*fr)*am*M*t).addScaledVector(e2,Math.sin(ph+t*fr)*am*M*t);weg(q,.0025);weg(p,.0025);pts.push(q)}leit.push({w,pts})}
  const f0=new T.Color(S.farbe[0]),f1=new T.Color(S.farbe[1]),pos=[],tan=[],sei=[],dat=[],nor=[],col=[],idx=[],tm=V3(),cc=new T.Color(),bu=S.buendel??.6;let nv=0;
  for(let i=0;i<S.zahl;i++){const w=wurzel();if(!w)continue;let g=null,bd=1e9;for(const L of leit){const d=L.w.p.distanceToSquared(w.p)*(.6+rnd()*.8);if(d<bd){bd=d;g=L}}const off=w.p.clone().sub(g.w.p),kurz=.72+rnd()*.33,j=V3(rn(),rn(),rn()).multiplyScalar((S.fein||.006)*M),h=rnd(),pts=[];
    for(let k=0;k<=n;k++){const t=k/n*kurz*n,a=Math.min(n-1,t|0),q=g.pts[a].clone().lerp(g.pts[a+1],t-a),u=k/n;q.addScaledVector(off,1-bu*Math.pow(u,.8)).addScaledVector(j,u*u+.25*Math.sin(u*7+h*6)*u);if(k)weg(q,.0012);pts.push(q)}
    if(S.knoten){/* Haarknoten: Strähnen liegen als Windungen um eine Kugel */const o=S.knoten,c=K.auge.clone().add(V3(...o.c).multiplyScalar(M)),x=rnd(),rr=o.r*M*(.90+.12*rnd()),ax=V3(.25,.45,-.85).normalize(),e1=V3(1,0,0).cross(ax).normalize(),e2=ax.clone().cross(e1),bz=(Math.floor(x*5)/5+.1+(rnd()-.5)*.17)*Math.PI,p0=rnd()*6.28;pts.length=0;for(let k=0;k<=n;k++){const a=p0+k/n*2.6,b=bz+.25*Math.sin(a+bz*3);const d=ax.clone().multiplyScalar(Math.cos(b)*.8).addScaledVector(e1,Math.sin(b)*Math.cos(a)).addScaledVector(e2,Math.sin(b)*Math.sin(a));if(k===6)w.n.copy(d).normalize();pts.push(c.clone().addScaledVector(d,rr*(1-.10*Math.pow(Math.abs(Math.cos(x*5*Math.PI)),6))))}}
    const hell=1+(rnd()-.5)*(S.bunt??.5),grau=S.grau&&rnd()<S.grau[0];
    for(let k=0;k<=n;k++){tm.copy(pts[Math.min(n,k+1)]).sub(pts[Math.max(0,k-1)]).normalize();cc.copy(f0).lerp(f1,k/n);if(grau)cc.set(S.grau[1]);cc.multiplyScalar(hell);for(const s of[-1,1]){pos.push(pts[k].x,pts[k].y,pts[k].z);tan.push(tm.x,tm.y,tm.z);sei.push(s*(1-.75*Math.pow(k/n,2))*(S.breite||.00045)*M);dat.push(k/n,h);nor.push(w.n.x,w.n.y,w.n.z);col.push(cc.r,cc.g,cc.b)}if(k<n){const v=nv+k*2;idx.push(v,v+1,v+2,v+1,v+3,v+2)}}nv+=2*(n+1)}
  const ge=new T.BufferGeometry(),at=(n,a,k)=>ge.setAttribute(n,new T.Float32BufferAttribute(a,k));at('position',pos,3);at('tang',tan,3);at('sei',sei,1);at('dat',dat,2);at('normal',nor,3);at('farb',col,3);ge.setIndex(idx);return ge}
const VS=`attribute vec3 tang;attribute float sei;attribute vec2 dat;attribute vec3 farb;varying vec3 vT,vN,vC,vP;varying vec2 vD;`,
 HV=VS+`void main(){vec4 w=modelMatrix*vec4(position,1.);vec3 e=normalize(cameraPosition-w.xyz);vec3 s=normalize(cross(tang,e));w.xyz+=s*sei;vT=tang;vN=normal;vC=farb;vD=dat;vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 HF=`uniform vec3 uL[4];uniform vec3 uC[4];uniform vec3 uA;uniform vec3 uM;varying vec3 vT,vN,vC,vP;varying vec2 vD;
 void main(){vec3 t=normalize(vT),e=normalize(cameraPosition-vP),n=normalize(mix(normalize(vN),normalize(vP-uM),.65));vec3 c=vC*uA*(.6+.4*n.y);float ao=mix(.42,1.,smoothstep(0.,.5,vD.x));
 for(int i=0;i<4;i++){vec3 l=uL[i];float tl=dot(t,l),sl=sqrt(max(0.,1.-tl*tl)),w=clamp(dot(n,l)*.7+.3,0.,1.);vec3 h=normalize(l+e);float th=dot(t,h)+(vD.y-.5)*.12;float s1=pow(sqrt(max(0.,1.-(th+.06)*(th+.06))),130.),s2=pow(sqrt(max(0.,1.-(th-.10)*(th-.10))),34.);
  float bk=pow(clamp(-dot(e,l),0.,1.),3.);c+=uC[i]*w*(vC*(.62*sl)+s1*.075+vC*s2*.55)+uC[i]*vC*bk*.14*sl;}
 gl_FragColor=vec4(c*ao,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`;
let RD=null;
async function PORTRAIT(n){
  const w=n.replace(/\d/,''),ep=+n.slice(-1),K=await kopf(n),D=FIGUREN[w](ep);SEED=w.length*977+w.charCodeAt(0);
  if(!RD){RD=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});RD.setSize(1280,1280);RD.toneMapping=T.ACESFilmicToneMapping;RD.toneMappingExposure=1.05;RD.shadowMap.enabled=true;RD.shadowMap.type=T.PCFSoftShadowMap;document.body.appendChild(RD.domElement)}
  const sc=new T.Scene(),A=K.auge,cv=document.createElement('canvas');cv.width=cv.height=512;const x=cv.getContext('2d'),gr=x.createRadialGradient(190,180,20,256,256,390);gr.addColorStop(0,D.grund[0]);gr.addColorStop(1,D.grund[1]);x.fillStyle=gr;x.fillRect(0,0,512,512);
  /* gemalter Hintergrund: grosse weiche Pinselzüge */for(let i=0;i<260;i++){x.globalAlpha=.035;x.strokeStyle=i%2?'#ffe9c4':'#000';x.lineWidth=18+rnd()*46;x.lineCap='round';x.beginPath();const a=rnd()*512,b=rnd()*512,q=.5+rn()*.5;x.moveTo(a,b);x.quadraticCurveTo(a+80*q,b-60,a+170*q,b-40+rnd()*60);x.stroke()}x.globalAlpha=1;const bt=new T.CanvasTexture(cv);bt.colorSpace=T.SRGBColorSpace;sc.background=bt;
  /* Umgebung für Augen und Metall: zwei Softboxen */{const es=new T.Scene();es.background=new T.Color(0x14161c);const box=(c,i,p,s)=>{const m=new T.Mesh(new T.PlaneGeometry(...s),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:2}));m.position.set(...p);m.lookAt(0,0,0);es.add(m)};box(0xfff0d8,9,[-3,2.2,3.5],[1.8,2.2]);box(0xa8c4ff,2.2,[4,.5,2],[1.5,4]);box(0x6a5a48,.8,[0,-4,0],[9,9]);const pm=new T.PMREMGenerator(RD);sc.environment=pm.fromScene(es,.02).texture}
  const yaw=D.yaw,s=(t,h,d)=>V3(Math.sin(yaw+t),h,Math.cos(yaw+t)).normalize(),LI=[[0xffe0b4,3.1,s(-.80,.62)],[0xa8c2ff,.95,s(.95,.15)],[D.kante||0xffcf96,3.6,s(2.55,.55)],[0xbcd0ff,1.5,s(-2.5,.35)]];
  sc.add(new T.HemisphereLight(0xc8d6f4,0x5a3f2c,.55*(D.hell||1)));LI.forEach(([c,i,d],k)=>{const l=new T.DirectionalLight(c,i*(k===1?D.hell||1:1));l.position.copy(A).addScaledVector(d,2);l.target.position.copy(A);sc.add(l,l.target);if(k===0||k===2){l.castShadow=true;l.shadow.mapSize.set(2048,2048);const q=l.shadow.camera;q.left=q.bottom=-.36;q.right=q.top=.36;q.near=.8;q.far=3.4;l.shadow.bias=-.0006;l.shadow.normalBias=.0012;l.shadow.radius=5}});
  for(const t of K.teile){const m=t.map;m.anisotropy=8;m.minFilter=T.LinearMipmapLinearFilter;let mt;
    if(t.teil==='haut')mt=new T.MeshPhysicalMaterial({map:m,roughness:.56,bumpMap:m,bumpScale:1.1,envMapIntensity:.35,specularIntensity:.55,sheen:.35,sheenColor:new T.Color(D.haut||0xff8a66),sheenRoughness:.6});
    else if(/eyes/.test(t.teil))mt=new T.MeshPhysicalMaterial({map:m,roughness:.12,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.1,alphaTest:.5,emissive:0xffffff,emissiveMap:m,emissiveIntensity:.12});
    else{const me=/helm|kz45/.test(t.teil)&&ep>0&&ep!==6&&w!=='bolle';mt=new T.MeshStandardMaterial({map:m,roughness:me?.38:.86,metalness:me?.75:0,bumpMap:m,bumpScale:1.6,envMapIntensity:me?1.4:.3,side:2,alphaTest:.45});if(t.team)mt.color.set(D.team||0xffffff)}
    const me=new T.Mesh(t.ge,mt);me.castShadow=me.receiveShadow=true;sc.add(me)}
  const U={uL:{value:LI.map(l=>l[2])},uC:{value:LI.map(l=>new T.Color(l[0]).multiplyScalar(l[1]*(l[1]===.95?.45:.9)))},uA:{value:new T.Color(.34,.33,.36)},uM:{value:A.clone().add(V3(0,.02,-.09))}},hm=new T.ShaderMaterial({uniforms:U,vertexShader:HV,fragmentShader:HF,side:2}),dm=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:2});
  dm.onBeforeCompile=q=>{q.vertexShader=q.vertexShader.replace('#include <common>','#include <common>\nattribute float sei;').replace('#include <begin_vertex>','vec3 transformed=position+vec3(sei*1.5,0.,sei*1.5);')};
  let zahl=0;for(const h of D.haare){const ge=wachsen(K,h);if(!ge)continue;const m=new T.Mesh(ge,hm);m.castShadow=true;m.customDepthMaterial=dm;m.frustumCulled=false;sc.add(m);zahl+=ge.index.count/3}
  const cam=new T.PerspectiveCamera(D.fov||14.6,1,.05,20),d=1.7,hz=A.y+(D.hoehe??.004);cam.position.set(A.x*0+Math.sin(yaw)*d,hz+(D.von||0),Math.cos(yaw)*d);cam.lookAt(0,hz,A.z-.07);RD.render(sc,cam);
  sc.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});return{dreiecke:zahl,auge:A.toArray().map(v=>+v.toFixed(3))}}
/* ---------- die Figuren ---------- */
const FIGUREN=(()=>{
  const weiss=['#8d8a88','#e6e2da'],rot=['#2e150c','#5c2a16'],kupfer=['#260e08','#74351a'],blond=['#7a5422','#e2b766'],schwarz=['#0b0908','#2a221e'],grau=['#77757a','#d5d3d6'],braun=['#24160d','#5d3d24'];
  const nach=(x,y,z)=>[x*3,-.35,-.9],unten=(x,y,z)=>[x*4,-1,.25];
  /* Bart fällt nach unten und läuft spitz oder breit zu */
  const bart=(f,l,o={})=>({ort:G.bart(o),zahl:26000,straehnen:o.str||520,laenge:(x,y,z)=>l*(y>-.055?.28:y>-.075?.6:1)*(1-.35*sm(.03,.07,Math.abs(x))),richt:(x,y,z)=>[x*(o.breit??1.5),-1,.35],abst:.55,schwer:o.schwer??.10,wild:o.wild??.16,buendel:.72,kraus:o.kraus||[.004,7],farbe:f,breite:.0005,streu:.2,grau:o.grau,zug:o.spitz?(p,K,t)=>V3(-(p.x)*o.spitz*6*t,0,0):null});
  const schnurr=(f,l,o={})=>({ort:G.schnurr(),zahl:3800,straehnen:110,laenge:l,richt:(x,y,z)=>[Math.sign(x)*(o.seit??1),-.75,.45],abst:.35,schwer:o.schwer??.1,wild:.12,buendel:.75,kraus:[.0015,5],farbe:f,breite:.0005,streu:.15,seg:10,zug:o.zwirbel?(p,K,t)=>V3(0,o.zwirbel*t*t,0):null,grau:o.grau});
  const braue=(f,o={})=>({ort:G.braue(o),zahl:o.zahl||1500,straehnen:150,laenge:o.l||.010,richt:(x,y,z)=>[Math.sign(x)*1,.35-Math.abs(x)*10,.1],abst:.25,schwer:.02,wild:o.wild??.12,buendel:.3,farbe:f,breite:.00042,streu:.25,seg:6,fein:.0015});
  const stoppel=(f,o)=>({ort:(x,y,z)=>.7*G.bart(o)(x,y,z)+G.schnurr()(x,y,z)*.7,zahl:9000,straehnen:900,laenge:.0035,richt:(x)=>[x*2,-1,.3],abst:.9,wild:.3,buendel:0,farbe:f,breite:.0003,seg:3,fein:.001});
  return{
  ewald:ep=>({fov:ep===4||ep===5?16:undefined,hoehe:ep===4||ep===5?.018:undefined,grund:['#8c7850','#17120b'],yaw:-.34,haut:0xff9a7a,haare:[
    ...(ep===5?[{ort:G.kopf({oben:.045}),zahl:16000,straehnen:330,laenge:.085,richt:(x,y,z)=>[x*5,-1,-.5],abst:.5,schwer:.05,wild:.3,kraus:[.006,6],farbe:weiss}]
      :ep===4?[{ort:G.kopf({oben:.03}),zahl:16000,straehnen:330,laenge:.12,richt:(x,y,z)=>[x*5,-1,-.3],abst:.5,schwer:.08,wild:.25,kraus:[.006,6],farbe:weiss}]
      :[{ort:G.kopf({stirn:.018,ecken:.020}),zahl:30000,straehnen:560,laenge:(x,y,z)=>z>-.02?.10:.13,richt:(x,y,z)=>[x*6+.1,.05,-1],abst:.42,schwer:.055,wild:.30,buendel:.7,kraus:[.007,6],farbe:weiss}]),
    bart(weiss,ep===6?.05:.125,{spitz:1.1}),schnurr(weiss,.045,{seit:.75}),braue(['#9a9692','#f0ece4'],{l:.017,wild:.35,dick:.0055,hoch:.002,zahl:1300})]}),
  oda:ep=>({grund:['#54729c','#0d1420'],yaw:.40,team:0x3d72b8,haut:0xff8f70,haare:[braue(kupfer,{dick:.0024,l:.0065,zahl:900,wild:.06}),
    ...(ep<4?[{ort:G.kopf({ecken:0,stirn:-.013}),ohne:ep===3?/veil/:null,zahl:42000,straehnen:520,laenge:ep===3?.30:.40,richt:(x,y,z)=>[(x>-.008?1:-1)*(.42+Math.abs(x)*3),-.1,-.8],abst:.10,schwer:.075,wild:.06,buendel:.62,kraus:[.006,9],farbe:kupfer,breite:.0005,streu:.1,seg:22,fein:.008}]
      :[{ort:(x,y,z)=>(x>0?1:.4)*sm(.030,.036,Math.abs(x))*G.kopf({ecken:0,stirn:-.013})(x,y,z)*(z>-.045&&z<-.012&&y<.055?1:0),zahl:1500,straehnen:40,laenge:.13,richt:(x,y,z)=>[Math.sign(x)*.4,-1,.1],abst:.4,schwer:.05,wild:.12,buendel:.8,kraus:[.008,9],farbe:kupfer,breite:.0005},{ort:G.kopf(),zahl:9000,straehnen:1,laenge:.05,richt:()=>[0,0,-1],farbe:kupfer,breite:.0006,seg:14,knoten:{c:[0,.062,-.185],r:.042}},{ort:G.kopf({ecken:0,stirn:-.013}),zahl:38000,straehnen:420,laenge:(x,y,z)=>.075+Math.max(0,z+.10)*.95,richt:(x,y,z)=>[-x*.6,.35,-1],abst:.28,schwer:0,wild:.05,buendel:.5,farbe:kupfer,breite:.0005,streu:.04,seg:16,fein:.002,zug:(p,K,t)=>{const z=K.auge.clone().add(V3(0,.062,-.185));return z.sub(p).normalize().multiplyScalar(.5)}}])]}),
  grimbart:ep=>({fov:[0,0,16,0,16.6,18.5,0][ep]||undefined,hoehe:[0,0,.018,0,.018,.042,0][ep]||undefined,grund:['#a4583e','#1d0a07'],yaw:.42,team:0xb9442f,kante:0xff9a5a,haare:[
    ...(ep===0?[{ort:G.kopf({ecken:.012}),zahl:30000,straehnen:600,laenge:.075,richt:(x,y,z)=>[x*5,.2,-.9],abst:.45,schwer:.05,wild:.38,buendel:.7,kraus:[.005,7],farbe:rot}]:ep===2||ep===4||ep===5?[{ort:G.kopf({oben:.02}),zahl:13000,straehnen:280,laenge:ep===2?.13:.05,richt:(x,y,z)=>[x*4,-1,-.3],abst:.4,schwer:.08,wild:.2,farbe:rot}]:[]),
    bart(rot,[.12,.10,.15,.09,.075,.055,.05][ep],{kot:1,breit:2.6,wild:.24,kraus:[.006,10],grau:ep>3?[.12,'#9a8a80']:null}),schnurr(rot,ep>3?.052:.042,{zwirbel:ep>3?.9:.15,schwer:ep>3?0:.08}),braue(['#1c0c07','#5a2612'],{dick:.005,l:.0095,schraeg:.008,innen:.009,zahl:2000,wild:.14})]}),
  ulf:ep=>({grund:['#7c9468','#121a10'],yaw:.30,team:0x3d72b8,haut:0xff9a80,haare:[{ort:G.kopf({ecken:0}),zahl:34000,straehnen:480,laenge:.082,richt:(x,y,z)=>z>-.03?[x*7+.5,0,.8]:[x*7,-.4,-.5],abst:.5,schwer:.085,wild:.24,buendel:.5,kraus:[.006,6],farbe:blond},braue(['#6a4a22','#b98d4a'],{hoch:.004,schraeg:-.007,zahl:1000}),...(ep===4?[stoppel(['#6a4a22','#b98d4a'],{})]:[])]}),
  hilde:ep=>({grund:['#9a5a58','#200c0e'],yaw:-.36,team:0xb9442f,haare:[{ort:G.kopf(),zahl:9000,straehnen:1,laenge:.05,richt:()=>[0,0,-1],farbe:grau,breite:.0006,seg:14,knoten:{c:[0,.105,-.150],r:.045}},{ort:G.kopf({ecken:.0,stirn:-.006}),zahl:38000,straehnen:420,laenge:(x,y,z)=>.075+Math.max(0,z+.10)*.95,richt:(x,y,z)=>[-x*.6,.55,-1],abst:.32,schwer:0,wild:.06,buendel:.5,farbe:grau,breite:.0005,streu:.04,seg:16,fein:.004,zug:(p,K,t)=>{const z=K.auge.clone().add(V3(0,.105,-.150));return z.sub(p).normalize().multiplyScalar(.5)}},braue(grau,{dick:.0036,hoch:.003,zahl:900})]}),
  quirl:ep=>({grund:['#a98a55','#20170b'],yaw:-.32,fov:17,hoehe:.028,haare:[{ort:G.kopf({oben:.02}),zahl:12000,straehnen:260,laenge:.03,richt:(x,y,z)=>[x*3,-1,-.4],abst:.3,schwer:.03,wild:.15,farbe:braun},schnurr(braun,.055,{zwirbel:1.5,schwer:0}),braue(braun,{hoch:.003,schraeg:-.005})]}),
  bolle:ep=>({grund:['#7f9a52','#12180a'],yaw:.34,hell:3.4,haut:0xb06a4a,haare:[bart(schwarz,.032,{kot:1,wild:.35,kraus:[.004,16],schwer:.03,grau:[.05,'#8a8580']}),schnurr(schwarz,.018),braue(schwarz,{dick:.0055,zahl:2000})]})}})();
