/* Epochenkrieg – Partikel in der 3D-Welt (Späne, Funken, Staub, Gischt, Rauch) statt flacher Kreise auf dem 2D-Bild.
   Quelle bleibt PARTS (render.js: addPart/partsStep rechnet die Bewegung). Hier werden sie je Bild in zwei Instanz-Netze geschrieben:
   feste Splitter (kleine Quader, beleuchtet, werfen keinen Schatten) und weiche Wolken (zur Kamera gedrehte Flächen mit Rausch-Rand). Zwei Zeichenaufrufe zusammen. */
const PRT=(()=>{
  const MC=260,MW=840,_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_p=new THREE.Vector3(),_s=new THREE.Vector3(),_c=new THREE.Color(),R={on:false};let ch=null,wo=null,sc=null;
  const rgb={};const col=s=>rgb[s]||(rgb[s]=s.split(',').map(v=>Math.pow(v/255,2.2)));
  function init(){
    sc=r3.scene;const g=new THREE.BoxGeometry(1,.28,.5);ch=new THREE.InstancedMesh(g,new THREE.MeshStandardMaterial({roughness:.85}),MC);ch.frustumCulled=false;ch.setColorAt(0,_c.set(0xffffff));ch.count=0;ch.name='splitter';sc.add(ch);
    const q=new THREE.InstancedBufferGeometry(),b=new THREE.PlaneGeometry(1,1);q.index=b.index;q.setAttribute('position',b.attributes.position);q.setAttribute('uv',b.attributes.uv);
    for(const[n,k]of[['iP',4],['iC',4],['iX',2]]){const a=new THREE.InstancedBufferAttribute(new Float32Array(MW*k),k);a.setUsage(THREE.DynamicDrawUsage);q.setAttribute(n,a)}
    const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uL:{value:1}},blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 iP;attribute vec4 iC;attribute vec2 iX;varying vec2 vU;varying vec4 vC;varying vec2 vX;
        void main(){vU=uv*2.-1.;vC=iC;vX=iX;vec4 c=modelViewMatrix*vec4(iP.xyz,1.);float a=iX.x*6.28;vec2 o=position.xy;if(iX.y>1.5&&iX.y<2.5){vec3 w=iP.xyz+vec3(position.x,0.,-position.y)*iP.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(w,1.);return;}
        o=mat2(cos(a),sin(a),-sin(a),cos(a))*o;c.xy+=o*iP.w;gl_Position=projectionMatrix*c;}`,
      fragmentShader:`varying vec2 vU;varying vec4 vC;varying vec2 vX;uniform float uL;
        float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){float r=length(vU);if(r>1.)discard;float a;
          if(vX.y>2.5){float k=n(vU*1.7+vX.x*37.)*.5+n(vU*3.7+vX.x*11.)*.32+n(vU*8.1-vX.x*23.)*.18;a=smoothstep(1.,.1,r+k*.95-.3)*(.55+.75*k);}
          else if(vX.y>1.5){a=smoothstep(.55,.8,r)*smoothstep(1.,.86,r);} /* Ring auf dem Wasser */
          else if(vX.y>.5){a=pow(1.-r,2.);} /* Funke: leuchtet */
          else{float k=n(vU*2.2+vX.x*37.)*.65+n(vU*5.+vX.x*11.)*.35;a=smoothstep(1.,.15,r+k*.55-.12);}
          a*=vC.a;vec3 c=vC.rgb*(vX.y>.5&&vX.y<1.5?3.:vX.y>2.5?1.:uL);gl_FragColor=vec4(c*a,vX.y>.5&&vX.y<1.5?0.:a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`});
    wo=new THREE.Mesh(q,m);wo.frustumCulled=false;wo.renderOrder=6;wo.name='wolken';q.instanceCount=0;sc.add(wo)}
  /* je Bild: PARTS → Instanzen (alles in Welteinheiten = Pixel/10) */
  R.draw=()=>{
    if(!R3.ok||!r3.scene||window.__noPart3){R.on=false;return false}if(sc!==r3.scene||!ch)init();R.on=true;
    const S=R3.S,g=wo.geometry,P=g.attributes.iP.array,C=g.attributes.iC.array,X=g.attributes.iX.array;let nc=0,nw=0;
    wo.material.uniforms.uL.value=r3.water?Math.max(.14,Math.min(1.05,r3.water.material.uniforms.uLit.value)):1;
    for(const p of PARTS){const f=p.l/p.m,q=1-f;if(p.h===undefined){p.h=hW(p.x,p.y);p.r=Math.random()}const x=p.x/S,z=p.y/S,y=p.h+p.z/S,c=col(p.c||'255,140,40');
      if(p.k==='chip'){if(nc>=MC)continue;const w=(.07+p.r*.08)*(p.big||1)*Math.min(1,f*4);_e.set(p.r*9+q*14,p.r*17,p.z>0?q*11:0);_m.compose(_p.set(x,y+.03,z),_q.setFromEuler(_e),_s.set(w,w,w));ch.setMatrixAt(nc,_m);ch.setColorAt(nc++,_c.setRGB(c[0],c[1],c[2]));continue}
      if(nw>=MW)continue;let s,a,t=0;
      if(p.k==='dust'){s=p.s/S*(1.3+q*3.2);a=.52*f*Math.min(1,q*7)}
      else if(p.k==='smoke'){s=p.s/S*(1.6+q*4);a=.4*f*Math.min(1,q*6)}
      else if(p.k==='foam'){s=p.s/S*2*(1+q*2.4);a=.5*f;t=2}
      else if(p.k==='spark'){s=.06+p.r*.07;a=Math.min(1,f*2);t=1}
      else{s=p.s/S*3*(1-q*.5);a=.6*f;t=1}
      const i=nw*4;P[i]=x;P[i+1]=t===2?-.36:y+(t?0:s*.18);P[i+2]=z;P[i+3]=s;C[i]=c[0];C[i+1]=c[1];C[i+2]=c[2];C[i+3]=a;X[nw*2]=p.r;X[nw*2+1]=t;nw++}
    /* Rauchschwaden (r3Smoke, r3Fire, Kielwasser in render3d.js; deko.js) */
    if(r3.smoke)for(const q of r3.smoke.pool){if(!q.on||nw>=MW)continue;const p=q.sp.position,c=q.m.color,i=nw*4;P[i]=p.x;P[i+1]=p.y;P[i+2]=p.z;P[i+3]=q.s;C[i]=c.r;C[i+1]=c.g;C[i+2]=c.b;C[i+3]=q.m.opacity;X[nw*2]=q.r;X[nw*2+1]=3;nw++}
    ch.count=nc;ch.instanceMatrix.needsUpdate=true;if(ch.instanceColor)ch.instanceColor.needsUpdate=true;ch.visible=nc>0;
    g.instanceCount=nw;wo.visible=nw>0;for(const n of['iP','iC','iX']){g.attributes[n].needsUpdate=true}return true};
  return R})();
