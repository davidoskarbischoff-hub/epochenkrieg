/* Epochenkrieg – Leben in den Orten (DEKO): Denkmäler, Brunnen, Lagerfeuer, Karren, Wäscheleinen, Marktstände, Laternen … rund um die fertigen Gebäude.
   Nur Darstellung (Option OPT.deko), je Rechner für sich, nicht im Spielstand. Modelle = fotogescannte Teile in models/deko/deko.glb (gebaut mit tools/figuren/deko.mjs), ein Netz je Gruppe,
   gezeichnet als Instanzen mit gemeinsamem Material. Was wo steht, sagt WU (Wunschliste je Gebäude und Stufe): [Gruppe, Plätze …], Platz = [Seite f|b|l|r, Lage −1..1 entlang der Wand (>1 = neben der Ecke), Abstand in m].
   Den Umriss eines Gebäudes misst `umriss` am fertigen Modell; `frei` hält Abstand zu Nachbarn, Bäumen, Strassen und steilem Boden. Denkmal, Brunnen, Litfasssäule sind auch für Einheiten ein Hindernis (navStamp).
   Nachts leuchten Laternen, Fackeln und Feuer: Schein auf dem Boden über WEGE.schmuck → terrain3d.js, dazu Lichtpunkte und Flammen (zwei kleine Shader). Klick auf ein Stück = Spruch des Chronisten (CHR.deko). */
'use strict';
const DEKO=(()=>{
  const B='models/deko/',Sc=10,PI=Math.PI,K=new Map(),IT=new Map(),UM=new Map(),U={uT:{value:0},uN:{value:0}};
  let laed=0,bereit=false,gG=null,sig='',t=0,erst=true,busy=false,hz=0,grp=null,mFoto=null,mMet=null,fl=null,gl=null,stempel=[],HI=[],LA=[],ente=null,puff=0,letzt='';
  /* Licht: [Lage im Modell, Radius des Bodenscheins in px, Stärke, 1 = Flamme] */
  const LI={laterne3:[[.66,2.35,0],82,.9,0],laterne5:[[0,3.93,0],98,.95,0],fackel1:[[0,2.0,0],66,.8,1],feuer0:[[0,.32,0],92,1,1]};
  const GROSS=/^(denk|brunnen|saeule|laterne|fackel|feuer)/,FEST=/^(denk|brunnen|saeule)/;
  const hs=(id,k)=>{let h=Math.imul(id+11,2654435761)^Math.imul(k+7,1597334677);h=Math.imul(h^(h>>>15),2246822519);h=Math.imul(h^(h>>>13),3266489917);return((h^(h>>>16))>>>0)/4294967296};
  /* Auswahl nach Gewicht: L = [Name, Gewicht, …], '' = nichts */
  const wahl=(r,L)=>{let s=0;for(let i=1;i<L.length;i+=2)s+=L[i];r*=s;for(let i=0;i<L.length;i+=2)if((r-=L[i+1])<0)return L[i];return''};
  const HAUS=[['holz0',3,'korb0',2.5,'fell0',3.5,'',1],['hack2',2.5,'holz0',2,'krug1',3,'korb0',2,'karren_sack',1,'',1.5],['hack2',2.5,'holz0',2,'krug1',2,'korb0',1.5,'karren_heu',1.2,'fass3',1,'',1.5],
    ['waesche3',2.6,'spinn3',2,'bank3',2,'holz0',1.6,'fass3',1.2,'karren_heu',1,'',1.4],['waesche3',2.6,'spinn3',1.5,'bank3',2.4,'fass3',1.4,'krug1',1.2,'karren_fass',1,'',1.4],
    ['waesche3',2.6,'kisten5',2,'bank5',2,'fass3',1.2,'holz0',1,'kohle5',.8,'',1.6],['bank5',2.6,'kisten5',2,'waesche3',1.5,'tisch5',1.6,'sand6',1.2,'',1.8]];
  const SEITE=[['r',.35,.15],['l',.35,.15],['r',-.55,.15],['l',-.55,.15],['f',1.1,.1],['f',-1.1,.1],['b',.5,.2]];
  const WU={
    hq:(l,w,e)=>[[`denk${[0,1,1,2,2,3,3][l]}${w}`,['f',-.85,1.5],['f',-1.05,.4],['f',.85,1.5],['l',.8,1.2],['r',.8,1.2]],
      [['feuer0','brunnen1','brunnen1','brunnen3','brunnen3','saeule5'+w,'saeule5'+w][l],['f',.85,1.7],['f',1.05,.5],['r',.7,1.4],['l',.7,1.4],['f',-.85,1.7]],
      l>1&&['stand3',['r',.2,.6],['l',.2,.6],['r',-.6,.6],['l',-.6,.6]],
      e.spec==='eco'&&['stand3',['f',-.55,2.2],['l',.2,.6],['l',-.6,.6],['r',-.6,.6]],e.spec==='eco'&&['stand3',['f',.55,2.2],['l',-.6,.6],['r',-.6,.6]],
      [['korb0','karren_sack','karren_fass','karren_heu','karren_fass','kisten5','kisten5'][l],['l',.15,.4],['r',-.5,.4],['l',-.7,.4]],
      [['holz0','krug1','hack2','bank3','bank3','bank5','bank5'][l],['l',-.8,.35],['r',-.8,.35],['r',.4,.35]],
      l>2&&[l<5?'bank3':'bank5',['f',.46,.35],['f',-.46,.35]],
      l>0&&[LAMPE(l),['f',-1.02,1.1],['l',1,.8]],l>0&&[LAMPE(l),['f',1.02,1.1],['r',1,.8]]],
    house:(l,w,e)=>{const a=hs(e.id,1),b=hs(e.id,2),n=wahl(a,HAUS[l]),m=hs(e.id,3)<.42?wahl(b,HAUS[l]):'',S=a*7%1<.5?SEITE:SEITE.map(([s,u,g])=>[s==='l'?'r':s==='r'?'l':s,s==='f'||s==='b'?-u:u,g]);return[n&&[n,...S],m&&m!==n&&[m,...S.slice(1)]]},
    store:l=>[[['karren_sack','karren_sack','karren_fass','karren_heu','karren_fass','kisten5','kisten5'][l],['r',.2,.3],['l',.2,.3]],[['korb0','krug1','fass3','fass3','fass3','kohle5','kisten5'][l],['l',.4,.25],['r',-.5,.25],['f',1.1,.1]],[['holz0','korb0','korb0','karren_sack','fass3','fass3','fass3'][l],['l',-.6,.25],['r',-.7,.25]]],
    barracks:l=>l<1?[['holz0',['r',-.3,.3],['l',-.3,.3]]]:l<5?[['waffen2',['l',.35,.4],['r',.35,.4],['f',-1.1,.2]],['waffen2',['r',.35,.4],['l',-.5,.4]],l>2&&['fass3',['r',-.6,.3],['l',-.6,.3]]]:[['sand6',['f',-1.05,.6],['l',.5,.6]],['sand6',['f',1.05,.6],['r',.5,.6]],['kisten5',['l',-.2,.4],['r',-.2,.4]]],
    tower:(l,w,e)=>l>5?[['sand6',['f',0,1.1]],['kisten5',['r',0,.4],['l',0,.4]]]:l<5&&hs(e.id,4)<.5?[[l<1?'holz0':'waffen2',['r',0,.45],['l',0,.45]]]:[],
    farm:(l,w,e)=>[['scheuche',['in',hs(e.id,5)<.5?.38:.1,.28,hs(e.id,6)*50-25]],l<5&&['schober',['r',.2,.5],['l',.4,.5],['r',-.5,.5]],['karren_heu',['l',.5,.5],['f',.8,.5],['r',.7,.5]]],
    market:(l,w,e)=>[e.spec==='trade'&&['stand3',['f',.35,1.6],['f',1.05,.4]],['stand3',['f',-.8,1],['l',.4,.5]],['stand3',['l',.1,.6],['f',-1.05,.3]],['stand3',['r',.1,.6],['f',1.05,.3]],[l<5?'karren_fass':'tisch5',['f',.8,1.1],['r',-.8,.5]],['karren_sack',['b',-.4,.4],['l',-.9,.4]]],
    mine:l=>[[l<5?'holz0':'kisten5',['l',.1,.4],['r',.1,.4]],l>4&&['kohle5',['r',.3,.5],['l',-.4,.5]]],
    refinery:()=>[['kisten5',['l',.3,.5],['r',.3,.5]],['kohle5',['r',-.3,.5],['b',.3,.5]]],
    derrick:()=>[['kisten5',['l',0,.6],['r',0,.6]]],
    airfield:()=>[['kisten5',['r',.6,.5],['l',.6,.5]],['sand6',['f',-1.05,.8]],['sand6',['f',1.05,.8]]],
    castle:l=>[['waffen2',['f',-.6,1],['l',.3,.6]],[l<5?'karren_sack':'kisten5',['r',.3,.6],['l',-.3,.6]],['fass3',['l',.6,.4],['r',-.5,.4]],[LAMPE(l),['f',-.32,1]],[LAMPE(l),['f',.32,1]]],
    wonder:l=>[[l<5?'bank3':'bank5',['f',-.55,1]],[l<5?'bank3':'bank5',['f',.55,1]],[LAMPE(l),['f',-.85,1.2]],[LAMPE(l),['f',.85,1.2]],['tisch5',['r',.5,1]].slice(0,l>4?2:0)]};
  function LAMPE(l){return l<3?'fackel1':l<5?'laterne3':'laterne5'}

  /* ---------- Laden und Materialien ---------- */
  async function lade(){laed=1;const[g,tx]=await Promise.all([new Promise(r=>new EKGLTF.GLTFLoader().load(B+'deko.glb',r,undefined,()=>r(null))),new Promise(r=>new THREE.TextureLoader().load(B+'deko.webp',r,undefined,()=>r(null)))]);
    if(!g||!tx){console.warn('Dekoration nicht gefunden');return}
    tx.flipY=false;tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=4;
    mFoto=new THREE.MeshStandardMaterial({map:tx,roughness:.9,metalness:0});mMet=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:1});for(const m of[mFoto,mMet])stoff(m,m===mMet);
    grp=new THREE.Group();grp.matrixAutoUpdate=false;r3.scene.add(grp);
    for(const k of g.scene.children){const o={n:k.name,cap:0,cnt:0,foto:null,met:null,mf:null,mm:null};k.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(k);
      k.traverse(q=>{if(q.isMesh)o[q.material.name==='metall'?'met':'foto']=q.geometry});o.hw=(b.max.x-b.min.x)/2;o.hd=(b.max.z-b.min.z)/2;o.h=b.max.y;o.cx=(b.max.x+b.min.x)/2;o.cz=(b.max.z+b.min.z)/2;K.set(k.name,o)}
    flammen();bereit=true;sig=''}
  /* gemeinsames Material: Teamfarbe (halbe Deckkraft im Bild), Schnee auf Oberseiten, Nässe, dunkler Fuss, Kriegsnebel */
  function stoff(m,met){m.customProgramCacheKey=()=>'deko'+(met?1:0);m.onBeforeCompile=s=>{NEB(s,1);s.uniforms.uDs=TER.U.uSnow;s.uniforms.uDw=TER.U.uWet;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vDh;varying vec3 vDp;varying float vDu;').replace('#include <project_vertex>',`vDh=position.y;vDp=transformed;vec3 dn=objectNormal;
#ifdef USE_INSTANCING
vDp=(instanceMatrix*vec4(transformed,1.)).xyz;dn=mat3(instanceMatrix)*dn;
#endif
vDu=normalize(dn).y;
#include <project_vertex>`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying float vDh;varying vec3 vDp;varying float vDu;uniform float uDs;uniform float uDw;float dRo=0.;
float dh(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float dn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
     .replace('#include <color_fragment>',(met?'#include <color_fragment>':`#ifdef USE_COLOR
{float tm=clamp((1.-diffuseColor.a)*2.,0.,1.);diffuseColor.rgb*=mix(vec3(1.),vColor*1.75,tm);}
#endif
diffuseColor.a=1.;`)+`
{float n=dn3(vDp*1.3),n2=dn3(vDp*4.1+7.);diffuseColor.rgb*=mix(.66,1.,smoothstep(-.05,.55,vDh+n*.15))*(.93+.14*n);
 float fy=min(vDu,abs(normalize(cross(dFdx(vDp),dFdy(vDp))+1e-9).y)+.12),sn=uDs*smoothstep(.34,.56,fy+(n*.6+n2*.4-.5)*.4);
 diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.3*uDw),vec3(.83,.88,.96)*(.88+.12*n2),sn);dRo=sn;}`)
     .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor*(1.-.4*uDw),.75,dRo);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor*=1.-dRo;');LATE(s)}}
  /* Flammen (Rauschen auf einer zur Kamera gedrehten Fläche) und Lichtpunkte */
  function flammen(){const V=(auf)=>`varying vec2 vU;varying vec3 vI;void main(){vU=uv;vec4 c=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);float w=length(instanceMatrix[0].xyz),h=length(instanceMatrix[1].xyz);vI=vec3(instanceMatrix[3].x*.37+instanceMatrix[3].z*.71,length(instanceMatrix[2].xyz),0.);
      ${auf?'vec3 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz*.6+vec3(0.,.55,0.));c.xyz+=vec3(1.,0.,0.)*(uv.x-.5)*w+up*uv.y*h;':'c.xyz+=vec3((uv-.5)*w,.0)+normalize(-c.xyz)*.35;'}gl_Position=projectionMatrix*c;}`;
    const NO='float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
    const pl=new THREE.PlaneGeometry(1,1),mk=(m,n)=>{const q=new THREE.InstancedMesh(pl,m,n);q.count=0;q.frustumCulled=false;q.renderOrder=6;grp.add(q);return q};
    fl=mk(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,vertexShader:V(1),fragmentShader:`varying vec2 vU;varying vec3 vI;uniform float uT;uniform float uN;${NO}
void main(){float s=vI.x*7.3,t=uT*1.5+s,y=vU.y,x=(vU.x-.5)*2.;float w=n2(vec2(x*1.5+s,y*2.3-t*1.6))*.62+n2(vec2(x*3.3-s,y*4.6-t*2.7))*.38;x+=(w-.5)*1.1*y;
 float d=1.-abs(x)/mix(.66,.05,pow(y,.75)),a=smoothstep(0.,.5,d)*smoothstep(0.,.07,y)*smoothstep(1.02,.3,y+(w-.5)*.85);
 vec3 c=mix(vec3(.95,.09,.01),vec3(1.,.3,.035),smoothstep(.1,.7,a));c=mix(c,vec3(1.,.62,.2),smoothstep(.55,1.05,a*(1.3-y)));
 gl_FragColor=vec4(c*a*mix(1.35,1.7,uN),a*.72);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),64);
    gl=mk(new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,blending:THREE.AdditiveBlending,vertexShader:V(0),fragmentShader:`varying vec2 vU;varying vec3 vI;uniform float uT;uniform float uN;
void main(){float r=length(vU-.5)*2.;if(r>=1.)discard;float f=vI.y>1.5?1.:.86+.14*sin(uT*11.+vI.x*9.)*sin(uT*6.3+vI.x*5.);float a=pow(1.-r,2.6)*.55+smoothstep(.2,.04,r)*1.9;vec3 c=vI.y>1.5?vec3(1.,.66,.32):vec3(1.,.5,.16);
 gl_FragColor=vec4(c*a*uN*f,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}),160)}
  function netz(o,n){if(n<=o.cap)return;o.cap=Math.max(6,Math.ceil(n*1.5));for(const[k,m,g]of[['mf',mFoto,o.foto],['mm',mMet,o.met]]){if(!g)continue;if(o[k]){grp.remove(o[k]);o[k].dispose()}const q=new THREE.InstancedMesh(g,m,o.cap);q.count=0;q.frustumCulled=false;q.receiveShadow=true;q.userData.veg=true;q.castShadow=gfxQ>=2;if(k==='mf')q.setColorAt(0,new THREE.Color(1,1,1));grp.add(q);o[k]=q}}

  /* ---------- Platzsuche ---------- */
  /* Umriss des Modells in Bodennähe (bis 1,7 m): je Seite 16 Abschnitte mit der äussersten Kante, in m um die Gebäudemitte */
  const BN=16;
  function umriss(e){const R=e.r/Sc;if(e.type==='farm'||e.type==='wall'||e.type==='gate'||e.type==='trench'){const r=R*1.02;return{X:r,x0:-r,x1:r,z0:-r,z1:r,f:[],b:[],l:[],r:[]}}
    const o=R3.reg.get(entKey(e));if(!o||!o.obj)return null;const key=e.type+e.lvl+(e.spec||'')+EKMODELS.tag(e);let q=UM.get(key);if(q)return q;
    const X=R*1.8,f=new Array(BN).fill(-99),b=new Array(BN).fill(99),l=new Array(BN).fill(99),r=new Array(BN).fill(-99);let x0=99,x1=-99,z0=99,z1=-99;o.obj.updateMatrixWorld(true);const inv=o.obj.matrixWorld.clone().invert(),M=new THREE.Matrix4(),v=new THREE.Vector3(),bw=2*X/BN;
    const pt=(x,y,z)=>{if(y<.08||y>1.7||Math.abs(x)>X||Math.abs(z)>X)return;const i=Math.min(BN-1,((x/X*.5+.5)*BN)|0),j=Math.min(BN-1,((z/X*.5+.5)*BN)|0);if(z>f[i])f[i]=z;if(z<b[i])b[i]=z;if(x>r[j])r[j]=x;if(x<l[j])l[j]=x;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z};
    o.obj.traverse(m=>{if(!m.isMesh||m.isInstancedMesh||!m.visible||(m.material&&m.material.transparent))return;const g=m.geometry,p=g.attributes.position,ix=g.index;if(!p)return;M.multiplyMatrices(inv,m.matrixWorld);const n=p.count,P=new Float32Array(n*3);for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=v.z;pt(v.x,v.y,v.z)}
      const N=ix?ix.count:n,id=i=>ix?ix.getX(i):i;for(let i=0;i<N;i+=3){const T=[id(i)*3,id(i+1)*3,id(i+2)*3];if(Math.min(P[T[0]+1],P[T[1]+1],P[T[2]+1])>1.7)continue;for(let k=0;k<3;k++){const a=T[k],c=T[(k+1)%3],dx=P[c]-P[a],dy=P[c+1]-P[a+1],dz=P[c+2]-P[a+2],L=Math.hypot(dx,dy,dz);if(L<bw*.9)continue;const s=Math.min(24,Math.ceil(L/.3));for(let j=1;j<s;j++){const u=j/s;pt(P[a]+dx*u,P[a+1]+dy*u,P[a+2]+dz*u)}}}});
    if(x1<x0)x0=z0=-R,x1=z1=R;q={X,x0,x1,z0,z1,f,b,l,r};if(UM.size>160)UM.clear();UM.set(key,q);return q}
  function platz(e,u0,o,[s,u,ab,w]){const hw=o.hw,hd=o.hd;let lx,lz,ry;
    if(s==='in'){lx=u*e.r/Sc;lz=ab*e.r/Sc;ry=(w||0)*PI/180}
    else{const quer=s==='f'||s==='b',a0=quer?u0.x0:u0.z0,a1=quer?u0.x1:u0.z1,m=(a0+a1)/2,h=(a1-a0)/2,neben=Math.abs(u)>1,a=neben?m+Math.sign(u)*(h*Math.abs(u)+hw+.15):m+u*Math.max(0,h-hw),P=u0[s],mx=s==='f'||s==='r',def=s==='f'?u0.z1:s==='b'?u0.z0:s==='r'?u0.x1:u0.x0;let k=null;
      if(neben)k=mx?def-2*hd:def+2*hd;else for(let i=Math.floor(((a-hw)/u0.X*.5+.5)*BN);i<=Math.floor(((a+hw)/u0.X*.5+.5)*BN);i++){const v=P[i];if(v===undefined||Math.abs(v)>90)continue;k=k===null?v:mx?Math.max(k,v):Math.min(k,v)}
      if(k===null)k=def;const d=mx?k+ab+hd:k-ab-hd;if(quer){lx=a;lz=d}else{lx=d;lz=a}ry=s==='f'?0:s==='b'?PI:s==='r'?PI/2:-PI/2}
    const dw=hausDreh(e),c=Math.cos(dw),z=Math.sin(dw);return lege(e.x+(lx*c+lz*z)*Sc,e.y+(lz*c-lx*z)*Sc,ry+dw,o)}
  /* Mitte (px) + Drehung → Lage des Ursprungs und Halbmasse */
  function lege(x,y,ry,o){const c=Math.cos(ry),s=Math.sin(ry);return{x,y,ry,ox:x-(o.cx*c+o.cz*s)*Sc,oy:y-(-o.cx*s+o.cz*c)*Sc,a:(Math.abs(c)*o.hw+Math.abs(s)*o.hd)*Sc,b:(Math.abs(s)*o.hw+Math.abs(c)*o.hd)*Sc}}
  const ECK=[[0,0],[-1,-1],[1,-1],[-1,1],[1,1]];
  /* passt das Stück hierhin? L = Hindernisse in der Nähe, W2 = Wegpunkte, e = eigenes Gebäude */
  function frei(p,o,L,W2,e,fest){const{x,y,a,b}=p;if(x<40||y<40||x>W-40||y>H-40)return false;let lo=1e9,hi=-1e9;for(const[i,j]of ECK){const X=x+i*a*.9,Y=y+j*b*.9;if(!onLand(X,Y))return false;const h=hAt(X,Y);if(h<lo)lo=h;if(h>hi)hi=h}
    if(hi-lo>.3+.09*Math.max(a,b)/Sc)return false;p.h=lo*.6+hAt(x,y)*.4;
    for(const c of L)if((!c.e||c.e!==e)&&Math.abs(c.x-x)<c.a+a+c.m&&Math.abs(c.y-y)<c.b+b+c.m)return false;
    for(const c of W2)if(c[3]?Math.hypot(c[0]-x,c[1]-y)<c[2]:Math.abs(c[0]-x)<a+c[2]&&Math.abs(c[1]-y)<b+c[2])return false;
    if(fest){const R=Math.max(a,b)*.92+2;for(let i=0;i<20;i++)for(const d of[R+8,R+19]){const X=x+Math.cos(i*.31416)*d,Y=y+Math.sin(i*.31416)*d;if(Math.hypot(X-e.x,Y-e.y)<e.r+13)continue;if(!navOpen(navCell(X,Y),false))return false}p.r=R}
    return true}

  /* ---------- Aufstellen ---------- */
  function plan(){const voll=gfxQ>0&&!R3.saverOn,neuI=new Map(),v0=navVer,alt=stempel.map(q=>q.x+','+q.y).join(';');for(const q of stempel)navStamp(q,-1);stempel=[];HI=[];let offen=false,zw=[null,null],zwH=[9,9],nh=[0,0];LA=[];
    for(const e of G.ents){if(e.dead)continue;if(e.kind==='bld'){const u=e.built?umriss(e):null,a=e.r*1.05;if(u){const w=hausDreh(e),c=Math.cos(w),z=Math.sin(w),mx=(u.x0+u.x1)/2,mz=(u.z0+u.z1)/2,hx=(u.x1-u.x0)/2,hz=(u.z1-u.z0)/2;HI.push({e,x:e.x+(mx*c+mz*z)*Sc,y:e.y+(mz*c-mx*z)*Sc,a:(hx*Math.abs(c)+hz*Math.abs(z))*Sc,b:(hz*Math.abs(c)+hx*Math.abs(z))*Sc,m:2})}else HI.push({e,x:e.x,y:e.y,a,b:a,m:2})}
      else if(e.kind==='node'&&!e.sea&&e.type!=='field')HI.push({e,x:e.x,y:e.y,a:e.r*.8,b:e.r*.8,m:1})}
    const setz=(id,n,p,o,team,x)=>{const k=id+'.'+n+'.'+Math.round(p.ox/4)+'.'+Math.round(p.oy/4);if(neuI.has(k))return;neuI.set(k,Object.assign({k,n,x:p.ox,y:p.oy,mx:p.x,my:p.y,ry:p.ry,h:p.h,team,g:GROSS.test(n),r:Math.max(o.hw,o.hd)*Sc,q:1},x));HI.push({x:p.x,y:p.y,a:p.a,b:p.b,m:3,e:null});if(LI[n]&&n!=='feuer0')LA.push([p.x,p.y]);if(p.r&&!NET.client){const q={x:Math.round(p.x),y:Math.round(p.y),r:p.r-5,type:'deko'};stempel.push(q)}};
    if(OPT.deko!==false)for(let k=0;k<2;k++){const N=WEGE.netz[k];if(!N)continue;const w=k?'g':'l',hb=WEGE.HB[N.lv]*(N.lv<2?.62:.92),WP=[];for(const q of N.W)for(let i=0;i<q.p.length;i+=2)WP.push([q.p[i][0],q.p[i][1],hb]);
      const L=N.L.filter(e=>!e.dead&&e.built).sort((a,b)=>(b.type==='hq')-(a.type==='hq')||a.id-b.id);
      for(const e of L){if(e.type==='house'){nh[k]++;const z=hs(e.id,9);if(z<zwH[k]){zwH[k]=z;zw[k]=e}}const l=Math.max(0,Math.min(6,e.lvl|0)),f=WU[e.type];if(!f)continue;const u=umriss(e);if(!u){offen=true;continue}
        const R=e.r+110,nah=HI.filter(c=>Math.abs(c.x-e.x)<R+c.a&&Math.abs(c.y-e.y)<R+c.b),wn=WP.filter(c=>Math.abs(c[0]-e.x)<R&&Math.abs(c[1]-e.y)<R);
        f(l,w,e).forEach((q,i)=>{if(!q||!q[0]||(!voll&&!GROSS.test(q[0])))return;const o=K.get(q[0]);if(!o)return;for(let j=1;j<q.length;j++){const p=platz(e,u,o,q[j]);const n0=HI.length;if(!frei(p,o,q[j][0]==='in'?nah.filter(c=>c.e!==e):nah,q[j][0]==='in'?[]:wn,e,FEST.test(q[0])))continue;
          if(!FEST.test(q[0])&&!LI[q[0]]&&!/bank|sand|stand/.test(q[0]))p.ry+=(hs(e.id,20+i)-.5)*.16;setz(e.id+'.'+i,q[0],p,o,k);if(HI.length>n0)nah.push(HI[HI.length-1]);break}})}
      strasse(N,k,WP,setz,voll)}
    /* ein Gartenzwerg je Ort (ab drei Häusern), gut versteckt */
    if(voll&&OPT.deko!==false)for(let k=0;k<2;k++){const e=zw[k],o=K.get('zwerg'),u=e&&nh[k]>2&&umriss(e);if(!u)continue;const R=e.r+90,nah=HI.filter(c=>Math.abs(c.x-e.x)<R+c.a&&Math.abs(c.y-e.y)<R+c.b);for(const s of[['l',-1,.12],['r',-1,.12],['b',.9,.1],['b',-.9,.1],['l',.9,.12]]){const p=platz(e,u,o,s);if(frei(p,o,nah,[],e)){setz(e.id+'.z',"zwerg",p,o,k);break}}}
    for(const q of stempel)navStamp(q,1);if(stempel.map(q=>q.x+','+q.y).join(';')===alt)navVer=v0;
    for(const[k,i]of IT)if(!neuI.has(k))i.q=0;for(const[k,i]of neuI){const a=IT.get(k);if(a){a.q=1;a.team=i.team;a.h=i.h}else{i.s=erst?1:0;IT.set(k,i)}}
    if(IT.size&&erst&&!offen)erst=false;busy=true;licht();return offen}
  /* Laternen/Fackeln am Strassenrand, abwechselnd links und rechts, dazu ein Wegweiser am ersten Abzweig */
  function strasse(N,k,WP,setz,voll){if(N.lv<1)return;const n=LAMPE(N.lv),o=K.get(n),ab=N.lv<3?120:N.lv<5?96:88,rand=WEGE.HB[N.lv]+(N.lv<3?5:4),La=LA;let si=1,wz=N.lv<2||N.lv>5||!voll,zahl=0;
    for(const{p}of N.W){let L=0;for(let i=p.length-1;i>0;i--)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);let s=0,nx=34;
      for(let i=p.length-1;i>0&&zahl<44;i--){const[ax,ay]=p[i],[bx,by]=p[i-1],l=Math.hypot(bx-ax,by-ay)||1e-6;while(s+l>=nx&&nx<L-24){const u=(nx-s)/l,x=ax+(bx-ax)*u,y=ay+(by-ay)*u,dx=(bx-ax)/l,dy=(by-ay)/l;let ok=false;
          if(N.lv>2||Math.hypot(x-N.hq.x,y-N.hq.y)<360)for(const v of[si,-si]){const wg=!wz&&zahl>0,q=wg?K.get('wegweiser'):o,X=x-dy*v*(rand+(wg?4:0)),Y=y+dx*v*(rand+(wg?4:0));if(La.some(c=>Math.hypot(c[0]-X,c[1]-Y)<ab*(wg?.3:.62)))continue;
              /* Ausleger zeigt zur Strasse */const ry=wg?hs(Math.round(X),3)*6:Math.atan2(-(y-Y),x-X),P=lege(X,Y,ry,q);P.x=X;P.y=Y;P.ox=X;P.oy=Y;P.a=P.b=wg?6:3;const W4=WP.filter(c=>Math.abs(c[0]-X)<40&&Math.abs(c[1]-Y)<40).map(c=>[c[0],c[1],rand-1.5,1]);if(!frei(P,q,HI,W4,null))continue;
              setz('w'+k,wg?'wegweiser':n,P,q,k);if(wg)wz=true;else zahl++;ok=true;si=-v;break}
          nx+=ok?ab:18}s+=l}}}
  /* Schein der Lichter und Kontaktschatten in das Strassenbild (terrain3d.js liest beides) */
  function licht(){const L=[],S=[];for(const i of IT.values()){if(!i.q)continue;const l=LI[i.n],o=K.get(i.n),c=Math.cos(i.ry),s=Math.sin(i.ry);if(l)L.push([i.x+(l[0][0]*c+l[0][2]*s)*Sc,i.y+(-l[0][0]*s+l[0][2]*c)*Sc,l[1],l[2]]);if(o&&o.hw>.35)S.push([i.mx,i.my,(Math.abs(c)*o.hw+Math.abs(s)*o.hd)*Sc*.86,(Math.abs(s)*o.hw+Math.abs(c)*o.hd)*Sc*.86])}
    for(const N of WEGE.netz)if(N)for(const e of N.L)if(e.type==='barracks'&&e.lvl===0&&!e.dead){const p=feuerL(e);L.push([p[0],p[1],64,.9])}WEGE.schmuck(L,S)}
  const feuerL=e=>[e.x+.35*e.r*1.05,e.y+.2*e.r*1.05];/* Feuerstelle im Steinzeit-Lager (Teil des Modells, manifest) */

  /* ---------- Zeichnen ---------- */
  const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_y=new THREE.Vector3(0,1,0),_c=[new THREE.Color(),new THREE.Color()];
  function zeichne(dt){const V=R3.view;if(!V)return;const zf=EGO.on?1:smooth3(.34,.5,cam.z),cl=R3.cull||0,sicht=[];let h=IT.size|0;busy=false;
    for(const[k,i]of IT){const z=i.q;if(i.s!==z){i.s=z?Math.min(1,i.s+dt*1.5):Math.max(0,i.s-dt*2);busy=true;if(!z&&i.s<=0){IT.delete(k);continue}}
      if(i.mx<V.x0-70||i.mx>V.x1+70||i.my<V.y0-50||i.my>V.y1+90)continue;let f=i.g?1:zf;if(cl)f*=1-smooth3(cl*.86,cl,Math.hypot(i.mx-R3.cx,i.my-R3.cy));if(f<=.01||i.s<=0)continue;i.f=f*(i.s<1?i.s*(1+.5*Math.sin(i.s*PI)*(1-i.s)*2):1);sicht.push(i);h=(Math.imul(h,31)+Math.imul((i.f*200)|0,i.x|0)+(i.y|0))|0}
    if(h===hz&&!busy)return sicht;hz=h;for(const o of K.values())o.cnt=0;for(const i of sicht)K.get(i.n).cnt++;for(const o of K.values()){if(o.cnt)netz(o,o.cnt);o.cnt=0}
    for(let t=0;t<2;t++)_c[t].set(TC[t]);let nf=0,ng=0;
    for(const i of sicht){const o=K.get(i.n),n=o.cnt++;_q.setFromAxisAngle(_y,i.ry);_m.compose(_p.set(i.x/Sc,i.h-.04,i.y/Sc),_q,_s.setScalar(i.f));if(o.mf){o.mf.setMatrixAt(n,_m);o.mf.setColorAt(n,_c[i.team])}if(o.mm)o.mm.setMatrixAt(n,_m);
      const l=LI[i.n];if(l){const c=Math.cos(i.ry),s=Math.sin(i.ry),X=i.x/Sc+(l[0][0]*c+l[0][2]*s)*i.f,Y=i.h+l[0][1]*i.f,Z=i.y/Sc+(-l[0][0]*s+l[0][2]*c)*i.f,sehe=i.team===0||fogVis[fogIdx(i.x,i.y)];if(!sehe)continue;
        if(l[3]){if(i.n==='feuer0'){for(const[a,b,w,v]of[[0,0,1.25,1.75],[.24,.16,.8,1.15],[-.26,.05,.75,1.05]])nf=flamme(nf,X+a,Y-.12,Z+b,w*i.f,v*i.f)}else nf=flamme(nf,X,Y-.16,Z,.52*i.f,.92*i.f)}
        ng=punkt(ng,X,Y+(l[3]?.3:0),Z,(i.n==='feuer0'?5.2:l[3]?2.5:3)*i.f,l[3]?1:2)}}
    for(const e of G.ents)if(e.type==='barracks'&&!e.dead&&e.built&&e.lvl===0&&e.x>V.x0&&e.x<V.x1&&e.y>V.y0&&e.y<V.y1&&(e.team===0||fogVis[fogIdx(e.x,e.y)])){const p=feuerL(e);nf=flamme(nf,p[0]/Sc,hAt(e.x,e.y)+.2,p[1]/Sc,.95,1.35)}
    for(const o of K.values())for(const m of[o.mf,o.mm])if(m){m.count=o.cnt;m.visible=o.cnt>0;if(o.cnt){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true}}
    fl.count=nf;fl.visible=nf>0;fl.instanceMatrix.needsUpdate=true;gl.count=ng;gl.instanceMatrix.needsUpdate=true;return sicht}
  function flamme(n,x,y,z,w,h){if(n>=64)return n;_m.makeScale(w,h,1);_m.setPosition(x,y,z);fl.setMatrixAt(n,_m);return n+1}
  function punkt(n,x,y,z,w,art){if(n>=160)return n;_m.makeScale(w,w,art);_m.setPosition(x,y,z);gl.setMatrixAt(n,_m);return n+1}
  /* Quietscheente auf dem Meer: eine je Karte, fester Platz aus dem Seed, erst sichtbar, wenn die Gegend erkundet ist */
  function enteSuche(){ente=null;const o=K.get('ente');if(!o||!o.foto)return;let r=((G.sv&&G.sv.seed)||1)%2147483647||1;const z=()=>(r=r*16807%2147483647)/2147483647,hq=G.ents.filter(e=>e.type==='hq');
    for(let i=0;i<400;i++){const x=W*(.1+.8*z()),y=H*(.1+.8*z());if(terrAt(x,y)!==0||hq.some(q=>Math.hypot(q.x-x,q.y-y)<430))continue;let ok=true;for(let k=0;k<10&&ok;k++)if(terrAt(x+Math.cos(k*.628)*48,y+Math.sin(k*.628)*48)!==0)ok=false;if(!ok||G.ents.some(n=>n.sea&&Math.hypot(n.x-x,n.y-y)<70))continue;ente={x,y,m:null,p:z()*6};return}}
  function enteZeig(tm){if(!ente)return;const an=OPT.deko!==false&&!!fogEx[fogIdx(ente.x,ente.y)];if(!ente.m){if(!an)return;ente.m=new THREE.Mesh(K.get('ente').foto,mFoto);ente.m.castShadow=false;grp.add(ente.m)}ente.m.visible=an;if(!an)return;const a=tm*.5+ente.p,fx=Math.sin(tm*.05+ente.p)*14,fy=Math.cos(tm*.037+ente.p)*10;ente.ax=ente.x+fx;ente.ay=ente.y+fy;ente.m.position.set(ente.ax/Sc,-.52+Math.sin(a*2.3)*.05,ente.ay/Sc);ente.m.rotation.set(Math.sin(a*1.7)*.05,ente.p+Math.sin(tm*.08)*1.4,Math.sin(a*2.1)*.07)}

  function leer(){for(const o of K.values())for(const m of[o.mf,o.mm])if(m){m.count=0;m.visible=false}if(fl)fl.count=gl.count=0;if(ente&&ente.m)grp.remove(ente.m);ente=null;IT.clear();stempel=[];sig='';hz=0;erst=true;letzt=''}
  function tick(dt){if(!R3.ok||!G||!TER.U.uSz.value)return;if(!bereit){if(!laed&&typeof EKGLTF!=='undefined'&&typeof EKMODELS!=='undefined'&&EKMODELS.ready)lade();return}
    if(gG!==G){gG=G;leer();enteSuche()}const an=!!G.running;grp.visible=an;if(!an)return;const tm=performance.now()/1000;U.uT.value=tm%3600;U.uN.value=R3.night||0;gl.visible=U.uN.value>.02&&gl.count>0;
    t-=dt;if(t<=0){t=.4;let s=WEGE.ver+'|'+(OPT.deko!==false)+(gfxQ>0&&!R3.saverOn)+'|';for(const e of G.ents)if(e.kind==='bld'&&!e.dead)s+=e.id+(e.built?'b'+e.lvl+(R3.reg.has(entKey(e))?EKMODELS.tag(e):'?'):'')+',';if(s!==sig){sig=s;if(plan())sig=''}}
    const si=zeichne(dt);enteZeig(tm);
    /* dünner Rauch über den Lagerfeuern */
    if(si&&r3.smoke&&!G.paused&&GQ[gfxQ].smoke&&(puff-=dt)<=0){puff=.45;const L=si.filter(i=>i.n==='feuer0');if(L.length){const i=L[(Math.random()*L.length)|0],q=r3.smoke.pool.find(p=>!p.on);if(q){q.on=true;q.age=0;q.life=3+Math.random()*1.5;q.vx=.35;q.vy=1+Math.random()*.4;q.vz=(Math.random()-.5)*.2;q.s0=.5;q.s1=2.6;q.a0=.34;q.bc=0xb9b3aa;q.sp.position.set(i.x/Sc,i.h+1.5,i.y/Sc);q.sp.visible=true}}}}
  /* Klick: trifft er ein Stück? → Art für den Chronisten */
  const ART={denk:n=>n.endsWith('g')?'denkg':'denkl',saeule:'saeule',brunnen:'brunnen',scheuche:'scheuche',zwerg:'zwerg',stand:'stand',feuer:'feuer',wegweiser:'weg',waesche:'waesche',schober:'heu',bank:'bank',karren:'karren'};
  function treffer(p){if(!bereit||!grp.visible||OPT.deko===false)return null;let best=null,bd=1e9;const pr=(x,y,h,r,a)=>{const q=scr(x,y,h);if(!q.front)return;const d=Math.hypot(p.x-q.x,p.y-q.y),R=Math.max(11,r*q.k);if(d<R&&d/R<bd){bd=d/R;best=a}};
    for(const i of IT.values()){if(!i.q||!(i.f>.3))continue;const k=Object.keys(ART).find(k=>i.n.startsWith(k));if(!k)continue;const o=K.get(i.n),a=ART[k];pr(i.mx,i.my,o.h*Sc*.5,Math.max(o.hw,o.h*.5)*Sc*.85,typeof a==='function'?a(i.n):a)}if(ente&&ente.m&&ente.m.visible)pr(ente.ax,ente.ay,4,9,'ente');return best}
  return{tick,treffer,plan,K,IT,get ente(){return ente},get bereit(){return bereit},get stempel(){return stempel},dbg:{umriss,platz,frei,WU,get grp(){return grp},get HI(){return HI}}}})();
