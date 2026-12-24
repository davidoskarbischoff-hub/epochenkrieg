/* Epochenkrieg – Vogelschwärme (BIRD): Krähen über Land, Möwen über Wasser, im Winter Gänse in Keilformation. Ziehen über die Karte, schlagen mit den Flügeln, gleiten,
   weichen Kämpfen aus und werfen Schatten. Nur Darstellung, eine Instanz-Gruppe (ein Zeichenaufruf plus Schatten). */
'use strict';
const BIRD=(()=>{
  const MAX=64,rnd=Math.random;let mesh=null,g0=null,U={value:0},F=[],next=6;const o=new THREE.Object3D(),col=new THREE.Color();
  /* Umriss eines Vogels von oben (x = vorn, z = rechts), Flügel in zwei Gliedern; w = Anteil am Flügel (0 Rumpf … 1 Spitze) für den Schlag im Shader */
  function geo(){const P=[],W=[],tri=(...v)=>{for(const[x,y,z,w]of v){P.push(x,y,z);W.push(w)}};
    const B=[[.62,0,0,0],[.42,.07,.055,0],[.1,.09,.085,0],[-.28,.05,.06,0],[-.42,.03,.03,0]];
    for(const s of[-1,1])for(let i=0;i<4;i++){const a=B[i],b=B[i+1],m=v=>[v[0],v[1]*.2,v[2]*s,0],t=v=>[v[0],v[1],0,0],u=v=>[v[0],-v[1],0,0];tri(t(a),m(a),t(b));tri(m(a),m(b),t(b));tri(m(a),u(a),m(b));tri(u(a),u(b),m(b))}
    for(const s of[-1,1]){const z=v=>[v[0],v[1],v[2]*s,v[3]];/* Oberarm, Hand mit gespreizten Schwingen */
      tri(z([.26,.03,.05,0]),z([.36,.03,.46,.45]),z([-.16,.03,.05,0]));tri(z([.36,.03,.46,.45]),z([-.02,.03,.48,.45]),z([-.16,.03,.05,0]));
      tri(z([.36,.03,.46,.45]),z([.2,.03,.82,.8]),z([-.02,.03,.48,.45]));tri(z([.2,.03,.82,.8]),z([-.06,.03,.8,.8]),z([-.02,.03,.48,.45]));tri(z([.2,.03,.82,.8]),z([.0,.03,1.12,1]),z([-.06,.03,.8,.8]))
      tri(z([-.36,.03,.02,0]),z([-.66,.03,.15,0]),z([-.6,.03,0,0]))}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('aW',new THREE.Float32BufferAttribute(W,1));g.computeVertexNormals();return g}
  function init(){const g=geo();g.setAttribute('aF',new THREE.InstancedBufferAttribute(new Float32Array(MAX*2),2));
    const patch=m=>{m.onBeforeCompile=s=>{s.uniforms.uT=U;s.vertexShader='attribute float aW;attribute vec2 aF;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{float a=sin(uT*aF.y+aF.x),gl=smoothstep(-.2,.5,sin(uT*.55+aF.x*1.7));a=mix(a*.75,.18,gl*.85);float r=abs(transformed.z);transformed.y+=sin(a)*r*(.75+.5*aW)+aW*aW*(-.12*cos(uT*aF.y+aF.x)*(1.-gl));transformed.z*=mix(1.,cos(a),.8);}')};m.customProgramCacheKey=()=>'vogel';return m};
    mesh=new THREE.InstancedMesh(g,patch(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9,side:THREE.DoubleSide})),MAX);mesh.customDepthMaterial=patch(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}));mesh.customDepthMaterial.customProgramCacheKey=()=>'vogel-d';
    mesh.setColorAt(0,col.set(0xffffff));mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.castShadow=true;mesh.frustumCulled=false;mesh.count=0;r3.scene.add(mesh)}
  /* Schwarm startet ausserhalb des Bildes und überquert es */
  function neu(){const S=R3.S,cx=(EGO.on&&EGO.e?EGO.e.x:cam.x),cy=(EGO.on&&EGO.e?EGO.e.y:cam.y),R=Math.min(1500,Math.max(700,VW/2/cam.z*1.35)),a=rnd()*6.283,b=a+Math.PI+(rnd()-.5)*.9;
    const x=cx+Math.cos(a)*R,y=cy+Math.sin(a)*R,wet=terrAt(cx,cy)<2||terrAt(cx+200,cy)<2||terrAt(cx-200,cy)<2||terrAt(cx,cy+200)<2||terrAt(cx,cy-200)<2,wi=R3.se==='winter';
    const art=wi?'gans':wet&&rnd()<.75?'moewe':R3.dry?'geier':'kraehe',n=art==='gans'?9+(rnd()*6|0):art==='geier'?3:art==='moewe'?4+(rnd()*5|0):6+(rnd()*9|0),v={gans:78,moewe:52,geier:34,kraehe:62}[art],sz={gans:1.02,moewe:.8,geier:1.35,kraehe:.72}[art];
    const B=[];for(let i=0;i<n;i++){let ox,oy;if(art==='gans'){const k=Math.ceil(i/2),s=i%2?1:-1;ox=-k*15;oy=s*k*12}else{ox=-rnd()*110+30;oy=(rnd()-.5)*120}
      B.push({ox,oy,oz:(rnd()-.5)*(art==='gans'?.3:2.4),p:rnd()*6.283,f:{gans:7,moewe:6.5,geier:2.6,kraehe:9}[art]*(.9+rnd()*.2),s:sz*(.88+rnd()*.24),w:rnd()*6.283,
        c:col.set({gans:0x8a8378,moewe:0xf1f3f2,geier:0x3a2f28,kraehe:0x23242a}[art]).multiplyScalar(.85+rnd()*.3).getHex()})}
    F.push({x,y,a:b,v,B,t:0,h:9+rnd()*5+(art==='geier'?4:0),art,kr:(rnd()-.5)*.12,R:R*1.25,sx:cx,sy:cy})}
  let ready=false;
  function tick(dt){
    if(!R3.ok||!G)return;const on=G.running&&!document.body.classList.contains('mm')&&!R3.saverOn&&gfxQ>=1&&OPT.birds!==false;
    if(!ready){if(!on)return;init();ready=true}if(g0!==G){g0=G;F.length=0;next=4+rnd()*8}
    if(!on||(R3.night||0)>.6&&!F.length){mesh.count=0;mesh.visible=false;return}
    if(!mesh.parent)r3.scene.add(mesh);const run=!G.paused&&!G.netPause;if(run){dt=Math.min(dt,.1);U.value+=dt;next-=dt;if(next<=0&&F.length<3&&(R3.night||0)<.6&&(R3.rain||0)<.5){neu();next=16+rnd()*26}}else dt=0;
    let n=0;const S=R3.S,at=mesh.geometry.attributes.aF;
    for(let i=F.length-1;i>=0;i--){const f=F[i];f.t+=dt;f.a+=f.kr*dt+(f.art==='geier'?dt*.32:0);if(SND.battle>.35)f.h+=dt*.8;f.x+=Math.cos(f.a)*f.v*dt;f.y+=Math.sin(f.a)*f.v*dt;
      if(f.t>4&&Math.hypot(f.x-f.sx,f.y-f.sy)>f.R||f.t>90){F.splice(i,1);continue}
      const gy=Math.max(0,hAt(Math.max(0,Math.min(W-1,f.x)),Math.max(0,Math.min(H-1,f.y))));f.gy=f.gy===undefined?gy:f.gy+(gy-f.gy)*Math.min(1,dt*.6);const c=Math.cos(f.a),s=Math.sin(f.a);
      for(const b of f.B){if(n>=MAX)break;const wx=Math.sin(U.value*.5+b.w)*9,wy=Math.cos(U.value*.43+b.w)*9,k=f.art==='gans'?.25:1,ox=b.ox+wx*k,oy=b.oy+wy*k;
        o.position.set((f.x+c*ox-s*oy)/S,f.gy+f.h+b.oz+Math.sin(U.value*.7+b.w)*.35,(f.y+s*ox+c*oy)/S);o.rotation.set(Math.sin(U.value*.43+b.w)*.22*k+(f.art==='geier'?.3:0),-f.a,0,'YXZ');o.scale.setScalar(b.s);o.updateMatrix();
        mesh.setMatrixAt(n,o.matrix);mesh.setColorAt(n,col.setHex(b.c));at.setXY(n,b.p,b.f);n++}}
    mesh.count=n;mesh.visible=n>0;if(n){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;at.needsUpdate=true}}
  return{tick,neu,get F(){return F}}})();
