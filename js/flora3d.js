/* Epochenkrieg – Pflanzen (Neuaufbau 23.12.): gewachsene Bäume und Büsche (images/natur/baeume.bin, erzeugt mit tools/natur/ aus dem Baumgenerator ez-tree, MIT) mit fotografiertem Laub
   und Rinde, je Form zwei Feinheiten; Farbe, Blüten, Herbstlaub und Schnee kommen aus dem Material. Dazu dichtes Gras, das je Kartenzelle erst bei Bedarf entsteht.
   FLORA.has(key) / FLORA.build(key,cap) liefern Instanz-Gruppen für nsBuild (render3d.js); Reihenfolge der Liste: Form0 fein, grob, fern, Form1 fein, … */
'use strict';
const FLORA=(()=>{
  let H=null,B=null,tex=null,fail=false;const geo={},UW={value:0},USN={value:0};
  const load=()=>fetch('images/natur/baeume.bin').then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()}).then(b=>{const n=new DataView(b).getUint32(0,true);H={};for(const e of JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n))))H[e.n]=e;B=b.slice(4+n);
    const t=(u)=>{const x=new THREE.TextureLoader().load('images/natur/'+u);x.colorSpace=THREE.SRGBColorSpace;x.wrapS=x.wrapT=THREE.RepeatWrapping;x.anisotropy=4;return x};tex={l:t('laub.webp'),oak:t('rinde_oak.jpg'),birch:t('rinde_birch.jpg'),pine:t('rinde_pine.jpg')};
    if(typeof r3!=='undefined'&&r3.ns&&R3.gRef===G)r3NodesInit()}).catch(e=>{fail=true;console.warn('Pflanzen',e)});
  /* Schlüssel aus r3Nodes → Formen, Laubfarbe (linear, das Laubbild hat im Mittel .36), Besonderheiten */
  const c=(r,g,b)=>[r,g,b];
  const KEY={pine:{f:['pine0','pine1','pine2'],c:c(.17,.33,.13),w:.0035},broad:{f:['oak0','oak1','oak2'],c:c(.3,.5,.1),w:.006},birch:{f:['birch0','birch1'],c:c(.46,.62,.14),w:.007},willow:{f:['willow0'],c:c(.42,.58,.2),w:.008},
    broadA:{f:['oak0','oak1','oak2'],c:c(1.05,.4,.05),w:.006},birchA:{f:['birch0','birch1'],c:c(1.25,.78,.08),w:.007},willowA:{f:['willow0'],c:c(.95,.7,.14),w:.008},
    broadW:{f:['oak0','oak1','oak2'],bare:1},birchW:{f:['birch0','birch1'],bare:1},willowW:{f:['willow0'],bare:1},
    bloom:{f:['oak0','oak1'],c:c(1.7,.95,1.15),w:.006},bloomW:{f:['oak1','oak2'],c:c(1.75,1.6,1.5),w:.006},broadD:{f:['oak0','oak2'],c:c(.62,.52,.16),w:.005},
    bush:{f:['bush0','bush1'],c:c(.24,.44,.1),w:.02,berry:1},bushE:{f:['bush0','bush1'],c:c(.3,.42,.12),w:.02},alpine:{f:['pine0','pine1','pine2'],c:c(.16,.27,.13),w:.003,k:.62},snowy:{f:['pine0','pine1','pine2'],c:c(.17,.28,.16),w:.002,k:.62,snow:1}};
  function part(name,lod,ty){const id=name+lod+ty;if(geo[id])return geo[id];const q=H[name].parts.find(p=>p.lod===lod&&p.ty===ty),g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.BufferAttribute(Float32Array.from(new Int16Array(B,q.o[0],q.nv*3),v=>v/32767*q.m),3));g.setAttribute('normal',new THREE.BufferAttribute(new Int8Array(B,q.o[1],q.nv*3),3,true));
    g.setAttribute('uv',new THREE.BufferAttribute(Float32Array.from(new Int16Array(B,q.o[2],q.nv*2),v=>v/32767*q.um),2));g.setAttribute('aAo',new THREE.BufferAttribute(new Uint8Array(B,q.o[3],q.nv),1,true));g.setIndex(new THREE.BufferAttribute(new Uint16Array(B,q.o[4],q.ni),1));g.computeBoundingSphere();return geo[id]=g}
  /* Beeren: kleine rote Früchte an den äusseren Blättern */
  function berries(name){const id=name+'berry';if(geo[id])return geo[id];const q=part(name,0,'l').attributes.position,R=mulberry(31),o=new THREE.OctahedronGeometry(.075,1),op=o.attributes.position,P=[],N=[];const cnt=46;
    for(let i=0;i<cnt;i++){const k=(R()*q.count)|0,x=q.getX(k),y=q.getY(k),z=q.getZ(k),f=.93;if(y<.45){continue}for(let j=0;j<op.count;j++){P.push(x*f+op.getX(j),y*f+op.getY(j),z*f+op.getZ(j));const l=.075;N.push(op.getX(j)/l,op.getY(j)/l,op.getZ(j)/l)}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.computeBoundingSphere();return geo[id]=g}
  const WINDV=(w,leaf)=>`
#ifdef USE_INSTANCING
 float wh=max(position.y,0.0),wp=instanceMatrix[3].x*.21+instanceMatrix[3].z*.17,gu=.55+.45*sin(uW*.37+wp*.6);
 transformed.x+=(sin(uW*1.25+wp)+.35*sin(uW*2.9+wp*2.3))*${w.toFixed(4)}*wh*wh*gu;transformed.z+=cos(uW*1.05+wp*1.3)*${(w*.6).toFixed(4)}*wh*wh*gu;
 ${leaf?'transformed+=vec3(sin(uW*5.1+position.x*7.0+wp*9.0),cos(uW*4.3+position.z*6.0+wp*7.0),sin(uW*4.7+position.y*8.0))*.028*gu;':''}
#endif`;
  const mats={};
  function mat(kind,k,d){const id=kind+k;if(mats[id])return mats[id];const leaf=kind==='l',m=new THREE.MeshStandardMaterial(leaf?{map:tex.l,side:THREE.DoubleSide,alphaTest:.42,roughness:.72}:{map:tex[k],roughness:.95});
    if(leaf)m.color.setRGB(d.c[0],d.c[1],d.c[2],THREE.LinearSRGBColorSpace);
    m.onBeforeCompile=s=>{s.uniforms.uW=UW;s.uniforms.uSn=USN;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aAo;varying float vA;varying float vUp;uniform float uW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvA=aAo;vUp=normal.y;'+WINDV(d.w||.004,leaf));
      let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vA;varying float vUp;uniform float uSn;');
      if(leaf)f=f.replace('#include <map_fragment>','#include <map_fragment>\n{vec2 dt=fwidth(vMapUv)*1024.0;float mip=max(0.0,.5*log2(max(dt.x*dt.x,dt.y*dt.y)+1e-6));diffuseColor.a*=1.0+mip*.28;}').replace('#include <normal_fragment_begin>','vec3 normal=vNormal/max(length(vNormal),1e-6);vec3 nonPerturbedNormal=normal;')
        /* Gegenlicht scheint durch dünne Blätter */.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\n{float tr=pow(max(0.0,dot(normalize(vViewPosition),-directionalLights[0].direction)*.5+.5),3.0);reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*tr*.1*vA;}\n#endif');
      f=f.replace('#include <color_fragment>',(leaf?'#include <color_fragment>\n':'#ifdef USE_COLOR\ndiffuseColor.rgb*=dot(vColor,vec3(.34,.33,.33));\n#endif\n')+`diffuseColor.rgb*=vA;{float sn=clamp(uSn${d.snow?'+1.0':''},0.0,1.0)*smoothstep(.15,.75,vUp+(vA-.6)*.7);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.9,.96),sn*${leaf?'.92':'.6'});}`);
      s.fragmentShader=f;NEB(s)};
    m.customProgramCacheKey=()=>'flo'+kind+(d.w||0)+(d.snow||0);return mats[id]=m}
  let bm=null;
  const has=k=>!!(H&&tex&&KEY[k]);
  function build(key,cap){const d=KEY[key],L=[];if(!bm)bm=new THREE.MeshStandardMaterial({color:0xb3141c,roughness:.35});
    for(const f of d.f)for(const lod of[0,1,2]){const ps=[];if(!d.bare)ps.push([part(f,lod,'l'),mat('l',key,d)]);ps.push([part(f,d.bare?(lod?1:0):lod,'b'),mat('b',H[f].bark,{w:d.w||.004,snow:d.snow})]);if(d.berry&&!lod)ps.push([berries(f),bm]);
      const ms=ps.map(([g,mt])=>{const m=new THREE.InstancedMesh(g,mt,Math.max(1,cap));m.frustumCulled=false;m.count=0;m.castShadow=gfxQ>=1&&mt!==bm&&(lod<2||mt.map===tex.l);m.receiveShadow=true;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));r3.scene.add(m);return m});
      L.push({isMulti:true,parts:ms,setMatrixAt(i,x){for(const m of ms)m.setMatrixAt(i,x)},setColorAt(i,c){for(const m of ms)m.setColorAt(i,c)},dispose(){for(const m of ms)m.dispose()}})}
    return L}
  /* ---------- Gras: je Zelle (100 px) erst bei Bedarf gestreut und gemerkt ---------- */
  const GC=100,NAH=1500;let cells=new Map(),gG=null,gm=null,gn=null,fm=null,GP=null,cap=0,rkF=null,lgF=null;
  /* Grasbüschel. grob (Spielsicht): 8 breite Halme, die auch aus der Höhe als Gras lesbar sind. fein (nah und Ego-Ansicht): 24 schmale, gebogene Halme verschiedener Länge und Farbe, dazu Ähren.
     Unten dunkel (steckt im Boden), Spitzen heller; Normale nach oben = Licht wie der Boden */
  function clump(fein){
    const P=[],C=[],N=[],I=[],R=mulberry(fein?11:5);let n=0;
    const halm=(bx,bz,h,w,t,le,L,W_,col)=>{const cx=Math.cos(t),cz=Math.sin(t),q=t+1.5708+(R()-.5)*1.2,sx=Math.cos(q)*w,sz=Math.sin(q)*w,n0=n;
      L.forEach((l,k)=>{const o=le*Math.pow(l,1.7),x=bx+cx*o,z=bz+cz*o,y=h*(l-.22*(le/h)*l*l),g=fein?.3+.85*l:.42+.75*y,ww=W_[k];
        const put=(a,b)=>{P.push(a,y,b);C.push(g*col[0],g*col[1],g*col[2]);N.push(fein?cx*.22:0,1,fein?cz*.22:0);n++};if(ww){put(x-sx*ww,z-sz*ww);put(x+sx*ww,z+sz*ww)}else put(x,z)});
      for(let k=0;k<L.length-1;k++){const a=n0+k*2;if(W_[k+1])I.push(a,a+1,a+2,a+1,a+3,a+2);else I.push(a,a+1,a+2)}};
    if(!fein){for(let i=0;i<8;i++){const a=R()*6.283,r=R()*.34,h=.42+R()*.5,w=.035+R()*.03;halm(Math.cos(a)*r,Math.sin(a)*r,h,w,R()*6.283,.12+R()*.26,[0,.55,1],[1,.8,0],[1,1,1])}}
    else{for(let i=0;i<24;i++){const a=R()*6.283,r=Math.sqrt(R())*.46,h=.2+R()*.28+R()*R()*.36,dry=R()<.15;halm(Math.cos(a)*r,Math.sin(a)*r,h,.0085+R()*.0075,a+(R()-.5)*2.4,h*(.25+R()*.6),[0,.4,.75,1],[1,.95,.6,0],dry?[1.5,1.12,.6]:[.88+R()*.26,.92+R()*.14,.8+R()*.3])}
      for(let i=0;i<2;i++){const a=R()*6.283,r=R()*.4,h=.72+R()*.24,t=R()*6.283,le=.1+R()*.14;halm(Math.cos(a)*r,Math.sin(a)*r,h,.0045,t,le,[0,.5,.84,.9,.96,1],[1,.9,.8,3.2,2.6,0],[1.45,1.22,.72])}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);return g}
  function flower(){const P=[],C=[],N=[],K=.5/* Blüten passend zu den Menschen */;const tri=(a,b,c,col)=>{P.push(...[...a,...b,...c].map(v=>v*K));for(let i=0;i<3;i++){C.push(...col);N.push(0,1,0)}};tri([-.012,0,0],[.012,0,0],[0,.42,0],[.12,.22,.05]);for(let i=0;i<5;i++){const a=i*1.2566,b=a+.9;tri([0,.4,0],[Math.cos(a)*.13,.45,Math.sin(a)*.13],[Math.cos(b)*.13,.45,Math.sin(b)*.13],[1,1,1])}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return g}
  function gmat(w){const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide});m.envMapIntensity=.8;m.onBeforeCompile=s=>{s.uniforms.uW=UW;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uW;').replace('#include <begin_vertex>',`#include <begin_vertex>
#ifdef USE_INSTANCING
 float wp=instanceMatrix[3].x*.16+instanceMatrix[3].z*.11,wv=sin(uW*1.5-wp*2.2)*.6+sin(uW*3.7+wp*6.0)*.25+sin(uW*.45-wp*.5)*.7;transformed.x+=wv*${w}*position.y*position.y;transformed.z+=wv*${w}*.5*position.y*position.y;
#endif`);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=vNormal/max(length(vNormal),1e-6);vec3 nonPerturbedNormal=normal;');NEB(s)};m.customProgramCacheKey=()=>'gras'+w;return m}
  function grassInit(){cells=new Map();gG=G;GP=mapPal(curMap,R3.se||'summer');rkF=shoreField(t=>t===3);lgF=shoreField(t=>t>=2);const q=GQ[gfxQ].grass,want=Math.round(q>=1.5?26000:q>=1?15000:q>=.5?7000:2600);
    if(!gm||cap!==want){for(const m of[gm,gn,fm])if(m){r3.scene.remove(m);m.dispose()}cap=want;gm=new THREE.InstancedMesh(clump(),gmat(.22),cap);gn=new THREE.InstancedMesh(clump(1),gmat(.3),NAH);fm=new THREE.InstancedMesh(flower(),gmat(.16),2800);for(const m of[gm,gn,fm]){m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);m.setColorAt(0,new THREE.Color(1,1,1));r3.scene.add(m)}}
    r3.i_tuft=gm;r3.i_tuftN=gn;r3.i_flower=fm;r3.blk=new Uint8Array(FW*FH);r3.gKey=''}
  const mc=[0,0,0];
  function cell(cx,cy){const id=cy*4096+cx;let q=cells.get(id);if(q)return q;const R=mulberry(id*7919+13),t=[],f=[],se=R3.se,dry=R3.dry?.22:1,sn=se==='winter'?.16:1,n=Math.round(150*dry*sn);
    for(let i=0;i<n;i++){const x=(cx+R())*GC,y=(cy+R())*GC,r1=R(),r2=R(),r3_=R(),r4=R();if(x>=W||y>=H_()||terrAt(x,y)!==2)continue;const gx=x/TG-.5,gy=y/TG-.5;if(shoreAt(lgF,gx,gy)<.84+r1*.12||shoreAt(rkF,gx,gy)>.12+r2*.2)continue;
      const dn=.5+.5*Math.sin(x*.0117+Math.cos(y*.0093)*2.1)*Math.cos(y*.0087-x*.0031);if(r1>.35+.65*dn)continue;const h=hAt(x,y);TER.macro(x,y,mc);const v=(.8+r4*.45);
      t.push(x,y,h-.03,r3_*6.283,(.55+r2*.6)*(.75+.5*dn),r1/(.35+.65*dn),mc[0]*v*.74,mc[1]*v*.98,mc[2]*v*(se==='winter'?.9:.52))}
    if(GP.flowerN>.05)for(let i=0;i<Math.round(18*Math.min(2.6,GP.flowerN));i++){const x=(cx+R())*GC,y=(cy+R())*GC,k=R(),s=R(),a=R();if(x>=W||y>=H_()||terrAt(x,y)!==2)continue;if(Math.cos(x*.013)*Math.sin(y*.011)+.4*Math.sin(x*.04+y*.03)<.25)continue;if(shoreAt(lgF,x/TG-.5,y/TG-.5)<.95||shoreAt(rkF,x/TG-.5,y/TG-.5)>.1)continue;const pc=GP.flowers[(k*GP.flowers.length)|0];const cc=new THREE.Color(pc);f.push(x,y,hAt(x,y)-.02,a*6.283,.8+s*.6,s,cc.r,cc.g,cc.b)}
    q={t,f};cells.set(id,q);if(cells.size>2600)cells.delete(cells.keys().next().value);return q}
  const H_=()=>H0;let H0=0;
  let gt=0;
  function grassView(force){H0=typeof FH!=='undefined'?FH*FC:0;let v=R3.view;if(v&&EGO.on)v={x0:R3.cx-600,x1:R3.cx+600,y0:R3.cy-600,y1:R3.cy+600};/* Ego: dichtes Gras rund um die Figur statt dünn über die ganze Sichtweite */if(!v||!TER.U.uMac.value)return;if(gG!==G||!gm)grassInit();
    const z=EGO.on?1.6:cam.z,gd=Math.max(.0,Math.min(1,(z-.42)/.75)),key=Math.round(gd*30)+':'+[v.x0,v.x1,v.y0,v.y1].map(a=>Math.round(a/60)).join()+':'+Math.round(R3.cx/60)+','+Math.round(R3.cy/60);if(!force&&key===r3.gKey)return;r3.gKey=key;
    if(gd<=.01){gm.count=gn.count=fm.count=0;return}
    const na=gn.instanceMatrix.array,nc=gn.instanceColor.array,nz=gfxQ<1?0:EGO.on?1:Math.max(0,Math.min(1,(cam.z-1.75)/.6));const vx=EGO.on?R3.cx:cam.x,vy=EGO.on?R3.cy:cam.y,vr=EGO.on?165:200;let nn=0;/* nz = Anteil feiner Büschel, wächst beim Heranzoomen; nur rund um die Bildmitte bzw. die Figur (vr) */
    const a=gm.instanceMatrix.array,c=gm.instanceColor.array,fa=fm.instanceMatrix.array,fc=fm.instanceColor.array,S=R3.S,cl=EGO.on?600:R3.cull||1e9;let n=0,k=0;
    const x0=Math.max(0,(v.x0/GC|0)-1),x1=Math.min(Math.ceil(W/GC)-1,(v.x1/GC|0)+1),y0=Math.max(0,(v.y0/GC|0)-1),y1=Math.min(Math.ceil(H0/GC)-1,(v.y1/GC|0)+1),area=(x1-x0+1)*(y1-y0+1),den=Math.min(1,cap/(area*78))*(.25+.75*gd),grow=EGO.on?.62:1+.55*(1-gd);
    /* Zellen von der Mitte nach aussen, damit bei vollem Puffer nur der Rand fehlt */
    const put=(A,C,i,p,q,s)=>{const cs=Math.cos(p[q+3])*s,sn=Math.sin(p[q+3])*s,o=i*16;A[o]=cs;A[o+1]=0;A[o+2]=-sn;A[o+3]=0;A[o+4]=0;A[o+5]=s;A[o+6]=0;A[o+7]=0;A[o+8]=sn;A[o+9]=0;A[o+10]=cs;A[o+11]=0;A[o+12]=p[q]/S;A[o+13]=p[q+2];A[o+14]=p[q+1]/S;A[o+15]=1;const sh=fogShade(p[q],p[q+1]);C[i*3]=p[q+6]*sh;C[i*3+1]=p[q+7]*sh;C[i*3+2]=p[q+8]*sh};
    for(let cy=y0;cy<=y1;cy++)for(let cx=x0;cx<=x1;cx++){const dx=(cx+.5)*GC-R3.cx,dy=(cy+.5)*GC-R3.cy,dd=Math.hypot(dx,dy);if(dd>cl)continue;const q=cell(cx,cy),lod=EGO.on?Math.min(1,1.35*(1-dd/600)):1,dl=den*lod;
      for(let i=0;i<q.t.length&&n<cap;i+=9){const j=q.t[i+5],b=(dl*1.15-j)/.15;if(b<=0)continue;const x=q.t[i],y=q.t[i+1];if(r3.blk[fogIdx(x,y)])continue;const we=TER.wearAt(x,y);if(we>.55)continue;const sz=Math.min(1,b)*(1-we*1.3>.25?1-we*1.3:.25)*(lod<1&&!EGO.on?1.25:1),rk=q.t[i+3]/6.283;if(nz&&nn<NAH&&rk<nz&&Math.hypot(x-vx,y-vy)<vr+rk*vr*.4)put(na,nc,nn++,q.t,i,(.72+q.t[i+4]*.36)*sz);else put(a,c,n++,q.t,i,q.t[i+4]*grow*sz)}
      if(gd>.3)for(let i=0;i<q.f.length&&k<2800;i+=9){const x=q.f[i],y=q.f[i+1];if(r3.blk[fogIdx(x,y)]||TER.wearAt(x,y)>.25)continue;put(fa,fc,k++,q.f,i,q.f[i+4]*Math.min(1,gd*1.4))}}
    for(const[m,q]of[[gm,n],[gn,nn],[fm,k]]){m.count=q;m.visible=q>0&&OPT.grass!==false;for(const[at,z]of[[m.instanceMatrix,16],[m.instanceColor,3]]){at.clearUpdateRanges();at.addUpdateRange(0,q*z);at.needsUpdate=true}}}
  function shade(){if(!r3.blk)return;const blk=r3.blk;blk.fill(0);for(const e of G.ents)if(!e.dead&&e.kind==='bld'&&e.type!=='wall'){const rr=e.r*.95,x0=Math.max(0,(e.x-rr)/FC|0),x1=Math.min(FW-1,(e.x+rr)/FC|0),y0=Math.max(0,(e.y-rr)/FC|0),y1=Math.min(FH-1,(e.y+rr)/FC|0);for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)blk[y*FW+x]=1}grassView(true)}
  function tick(t){UW.value=t;USN.value=R3.se==='winter'?1:0}
  return{load,has,build,tick,grassInit,grassView,shade,KEY,get ok(){return!!H},get n(){return[gm&&gm.count,fm&&fm.count,cells.size]}}})();
FLORA.load();
