/* Spielzimmer: Die Karte liegt als Brett auf einem grossen Tisch in einem Kaminzimmer (Winternacht, blauer Sessel links = Löffler, roter Sessel rechts = Gabler).
   Gebaut in Blender (tools/raum/): Modelle in echter Grösse (K = 400 Welteinheiten je Meter), das Licht ist fertig eingebacken – Wände, Boden und Tisch als Lichtbild (licht.webp),
   Kleinteile je Eckpunkt (Attribut _l). Das Kaminfeuer liegt getrennt daneben (feuer.webp bzw. _l.a) und flackert. Lichter der Spielwelt wirken hier nicht.
   Hauptmenü: Kamera zieht langsam durchs Zimmer; „Spiel starten“: Flug aufs Brett. Abschaltbar: OPT.room=false. */
const ROOM={on:false,ready:false,g:null,K:400,DESK:-6,mode:'game',t:0,fly:null,ang:0,pt:0};
(()=>{
  const B='models/raum/',K=ROOM.K,CX=240,CZ=160;
  const U={uLm:{value:null},uFm:{value:null},uF:{value:1},uE:{value:1.4},uLamp:{value:new THREE.Vector3()},uFeu:{value:new THREE.Vector3()},uFc:{value:new THREE.Color(1.75,.66,.2)}};
  /* Punkt im Zimmer (Meter: x rechts, y nach hinten, z über der Tischplatte) → Zimmergruppe */
  const P3=(x,y,z)=>new THREE.Vector3(CX+x*K,ROOM.DESK+z*K,CZ-y*K);
  const DEC='vec3 rl(vec3 c){return c*c*8.;}';
  /* Licht des Zimmers statt der Lichter der Spielwelt; das Relief der Normalen-Bilder reagiert auf Leuchter und Kamin */
  function patch(m,lm){m.fog=false;m.envMapIntensity=1;m.envMap=ROOM.env||null;m.side=THREE.FrontSide;m.customProgramCacheKey=()=>'raum'+(lm?1:0);
    m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
      s.vertexShader=(lm?'varying vec2 vLm;':'attribute vec4 _l;varying vec4 vRl;')+'varying vec3 vWp;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;'+(lm?'vLm=uv1;':'vRl=_l;'));
      s.fragmentShader=(lm?'uniform sampler2D uLm,uFm;varying vec2 vLm;':'varying vec4 vRl;')+'uniform float uF,uE;uniform vec3 uLamp,uFeu,uFc;varying vec3 vWp;'+DEC+'\n'+s.fragmentShader
        .replace('#include <lights_fragment_begin>',`vec3 geometryPosition=-vViewPosition;vec3 geometryNormal=normal;vec3 geometryViewDir=normalize(vViewPosition);vec3 geometryClearcoatNormal=vec3(0.);
          vec3 iblIrradiance=vec3(0.);vec3 radiance=vec3(0.);vec3 clearcoatRadiance=vec3(0.);
          ${lm?'vec3 rA=rl(texture2D(uLm,vLm).rgb);float rB=rl(vec3(texture2D(uFm,vLm).r)).x;':'vec3 rA=rl(vRl.rgb);float rB=rl(vec3(vRl.a)).x;'}
          vec3 ng=normalize(vNormal);vec3 dL=normalize((viewMatrix*vec4(uLamp-vWp,0.)).xyz),dF=normalize((viewMatrix*vec4(uFeu-vWp,0.)).xyz);
          rA*=clamp((.4+max(dot(normal,dL),0.))/(.4+max(dot(ng,dL),0.)),.35,1.8);rB*=clamp((.4+max(dot(normal,dF),0.))/(.4+max(dot(ng,dF),0.)),.35,1.8);
          vec3 irradiance=rA+rB*uFc*uF;irradiance*=pow(dot(irradiance,vec3(.3,.5,.2))+.012,-.3)*uE*PI;irradiance=mix(vec3(dot(irradiance,vec3(.3,.5,.2))),irradiance,.88);`)
        .replace('#include <lights_fragment_maps>',`#if defined(USE_ENVMAP)&&defined(RE_IndirectSpecular)
          radiance+=getIBLRadiance(geometryViewDir,normal,material.roughness)*uE*min(1.,.12+dot(irradiance,vec3(.4)));
          #endif`)}}
  const bild=(u,srgb)=>new Promise(r=>new THREE.TextureLoader().load(B+u,t=>{t.colorSpace=srgb?THREE.SRGBColorSpace:THREE.NoColorSpace;t.flipY=false;t.anisotropy=4;r(t)},undefined,()=>r(null)));
  /* Rundum-Bild von der Tischmitte: Spiegelungen auf Lack, Messing, Glas */
  async function umgebung(){const t=await bild('rundum.webp');if(!t)return null;const w=t.image.width,h=t.image.height,c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(t.image,0,0);const d=x.getImageData(0,0,w,h).data,o=new Float32Array(w*h*4);
    for(let y=0;y<h;y++)for(let i=0;i<w;i++){const a=(y*w+i)*4,b=((h-1-y)*w+i)*4;for(let k=0;k<3;k++){const v=d[a+k]/255;o[b+k]=v*v*8}o[b+3]=1}
    const q=new THREE.DataTexture(o,w,h,THREE.RGBAFormat,THREE.FloatType);q.mapping=THREE.EquirectangularReflectionMapping;q.minFilter=q.magFilter=THREE.LinearFilter;q.needsUpdate=true;t.dispose();ROOM.pano=q;return pm()}
  const pm=()=>{const p=new THREE.PMREMGenerator(r3.rd),e=p.fromEquirectangular(ROOM.pano).texture;p.dispose();return e};
  /* nach Kontextverlust (r3Revive): Spiegelungen neu rechnen */
  ROOM.revive=()=>{if(!ROOM.pano||!ROOM.g)return;ROOM.env=pm();ROOM.g.traverse(o=>{if(o.isMesh&&o.userData.raum)o.material.envMap=ROOM.env})};
  /* Flammen im Kamin, Kerzen, Glühen, Schnee vor dem Fenster */
  const FX=[];
  function flammen(g){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:{value:0},s:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float t,s;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        float fb(vec2 p){return .5*n(p)+.27*n(p*2.1+3.)+.15*n(p*4.3+7.)+.08*n(p*8.7);}
        void main(){vec2 p=vec2((v.x-.5)*2.,v.y);float y=p.y;p.x+=(fb(vec2(p.x*2.+s,y*2.2-t*1.5))-.5)*(.25+y*.95);float zu=fb(vec2(p.x*3.4+s*3.,y*2.4-t*2.1));
          float br=1.-smoothstep(.1,.95-.55*y,abs(p.x)),f=smoothstep(.18+y*.62,.62+y*.62,zu*1.15+.22)*br*(1.-smoothstep(.72,1.,y))*smoothstep(0.,.05,y);
          vec3 c=mix(vec3(1.,.16,.02),vec3(1.,.62,.14),smoothstep(.15,.75,f));c=mix(c,vec3(1.,.92,.6),smoothstep(.7,1.,f)*(1.-y));gl_FragColor=vec4(c*f*2.6,f);}`});
    [[0,2.62,.92,.62,0],[-.12,2.7,.7,.5,3],[.16,2.56,.6,.42,6]].forEach(([x,y,w,h,s])=>{const q=m.clone();q.uniforms.s.value=s;const e=new THREE.Mesh(new THREE.PlaneGeometry(w*K,h*K),q);e.position.copy(P3(x,y,-.7+h/2));e.renderOrder=3;g.add(e);FX.push(q)})}
  let glT=null;const glow=(g,x,y,z,r,col,a)=>{if(!glT){const c=document.createElement('canvas');c.width=c.height=128;const q=c.getContext('2d'),d=q.createRadialGradient(64,64,0,64,64,64);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.08,'rgba(255,240,210,.75)');d.addColorStop(.3,'rgba(255,190,110,.2)');d.addColorStop(1,'rgba(255,140,60,0)');q.fillStyle=d;q.fillRect(0,0,128,128);glT=new THREE.CanvasTexture(c)}
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glT,color:col||0xffc27a,transparent:true,opacity:a||1,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,toneMapped:false}));s.scale.setScalar(r*K);s.position.copy(P3(x,y,z));s.userData.a=a||1;g.add(s);return s};
  function schnee(g){const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:`uniform float t;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}void main(){float a=0.;for(int i=0;i<4;i++){float f=float(i),k=9.+f*6.;vec2 p=v*vec2(k,k*1.15);p.y+=t*(.9+f*.35);p.x+=sin(t*.4+f*2.+p.y*.35)*.5;vec2 c=floor(p),q=fract(p)-.5;vec2 o=vec2(h(c+f*7.),h(c+f*3.+9.))-.5;a+=smoothstep(.13-.018*f,.02,length(q-o*.7))*step(.35,h(c+f))*(.85-.14*f);}gl_FragColor=vec4(vec3(.72,.82,1.),a*.75);}`});
    const e=new THREE.Mesh(new THREE.PlaneGeometry(2.4*K,2.2*K),m);e.rotation.y=Math.PI/2;e.position.copy(P3(-4.25,.4,.95));e.renderOrder=2;g.add(e);FX.push(m)}
  ROOM.init=async function(){
    if(ROOM.g||typeof EKGLTF==='undefined'||!R3.ok)return;if(typeof OPT!=='undefined'&&OPT.room===false)return;
    const g=new THREE.Group();g.name='room';g.visible=false;ROOM.g=g;r3.scene.add(g);
    const[gl,lm,fm,env]=await Promise.all([new Promise(r=>new EKGLTF.GLTFLoader().load(B+'raum.glb',r,undefined,e=>{console.warn('Spielzimmer',e&&e.message);r(null)})),bild('licht.webp'),bild('feuer.webp'),umgebung()]);
    ROOM.makeBoard();
    if(gl&&lm&&fm){U.uLm.value=lm;U.uFm.value=fm;ROOM.env=env;const s=gl.scene;s.scale.setScalar(K);s.position.copy(P3(0,0,0));ROOM.oben=[];const cache=new Map();
      s.traverse(o=>{if(!o.isMesh)return;const lmO=!o.geometry.attributes._l,nacht=/nacht/.test(o.material.name);o.castShadow=false;o.receiveShadow=false;o.userData.noShadow=true;
        if(nacht){o.material=new THREE.MeshBasicMaterial({map:o.material.map,fog:false,color:0x8fa0b8});return}
        o.userData.raum=1;const k=o.material.uuid+(lmO?1:0);let m=cache.get(k);if(!m){m=o.material.clone();if(/^glut/.test(m.name)){m.emissive.set(0xff5a14);m.emissiveIntensity=2;ROOM.glut=m}if(/leuchter/.test(m.name)&&m.map){m.emissive.set(0xffb066);m.emissiveMap=m.map;m.emissiveIntensity=.55}if(/_glass|lense/.test(m.name)){m.transparent=true;m.opacity=.22;m.depthWrite=false}patch(m,lmO);cache.set(k,m)}o.material=m});
      for(const o of[...s.children])if(/^(decke|oben)/.test(o.name))ROOM.oben.push(o);
      g.add(s);const ob=new THREE.Group();ob.name='glanz';g.add(ob);ROOM.oben.push(ob);
      flammen(g);schnee(g);ROOM.gl=[];
      for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.52;glow(ob,.36*Math.cos(a),.02+.36*Math.sin(a),1.31,.5,0xffb873,.5)}
      for(const x of[-.5,-.38,.42,.56])ROOM.gl.push(glow(g,x,2.48,x===-.5||x===.56?.785:.74,.17,0xffb060,.9));
      ROOM.gl.push(glow(g,-3.28,-.95,.36,.5,0xffb060,.8),glow(g,-.93,.55,.27,.3,0xffb060,.75));glow(g,0,2.6,-.45,2.3,0xff6a1e,.34)}
    ROOM.sky=true;ROOM.ready=true;ROOM.apply()};
  /* Holzmaserung für den Brettrahmen (Längsrichtung = u) */
  function woodTex(){const c=document.createElement('canvas');c.width=512;c.height=64;const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#8b6240');g.addColorStop(.5,'#7a5535');g.addColorStop(1,'#6c4a2e');x.fillStyle=g;x.fillRect(0,0,512,64);
    let r=7;const rnd=()=>(r=(r*16807)%2147483647)/2147483647;
    for(let i=0;i<46;i++){const y=rnd()*64,l=120+rnd()*380,x0=rnd()*512;x.strokeStyle=rnd()<.55?'rgba(40,24,10,'+(.08+rnd()*.16)+')':'rgba(215,170,120,'+(.05+rnd()*.1)+')';x.lineWidth=.6+rnd()*1.6;x.beginPath();x.moveTo(x0,y);x.bezierCurveTo(x0+l*.3,y+(rnd()-.5)*3,x0+l*.7,y+(rnd()-.5)*3,x0+l,y+(rnd()-.5)*2);x.stroke()}
    for(let i=0;i<4;i++){const kx=rnd()*512,ky=10+rnd()*44;x.fillStyle='rgba(50,30,14,.35)';x.beginPath();x.ellipse(kx,ky,6+rnd()*5,3+rnd()*2,0,0,6.283);x.fill()}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;return t}
  /* Rahmenbreite, Oberkante (y) des Rahmens: knapp über dem Meeresspiegel, der Kartenrand fällt nach aussen ab */
  ROOM.FRAME={w:14,top:-1.1};
  ROOM.makeBoard=function(){if(ROOM.board)return;const W3=W/R3.S,H3=H/R3.S,fw=ROOM.FRAME.w,y1=ROOM.FRAME.top,y0=ROOM.DESK,hh=y1-y0,g=new THREE.Group();g.name='board';g.visible=false;
    const tex=woodTex(),mk=(L)=>{const t=tex.clone();t.needsUpdate=true;t.repeat.set(L/150,1);return new THREE.MeshStandardMaterial({map:t,color:0x8a7768,emissive:0x2a1a0e,roughness:.72,metalness:0,envMapIntensity:.35})};
    /* vorn/hinten über die Ecken, links/rechts dazwischen: so überlappen sich keine Flächen (kein Flackern) */
    for(const[L,x,z,ry]of[[W3+2*fw,W3/2,-fw/2,0],[W3+2*fw,W3/2,H3+fw/2,0],[H3,-fw/2,H3/2,Math.PI/2],[H3,W3+fw/2,H3/2,Math.PI/2]]){
      const m=new THREE.Mesh(new THREE.BoxGeometry(L,hh,fw),mk(L));m.position.set(x,y0+hh/2,z);m.rotation.y=ry;m.castShadow=true;m.receiveShadow=true;m.userData.noShadow=true;g.add(m)}
    /* Schatten des Bretts auf der Tischplatte (weich, leicht nach rechts/vorn versetzt wie das Sonnenlicht von links hinten) */
    {const pad=46,pw=W3+2*fw+2*pad,ph=H3+2*fw+2*pad,sc=1.6,c=document.createElement('canvas');c.width=Math.round(pw*sc);c.height=Math.round(ph*sc);const x=c.getContext('2d');
      x.shadowColor='rgba(0,0,0,.8)';x.shadowBlur=15*sc;x.shadowOffsetX=0;x.fillStyle='#000';x.fillRect(pad*sc+3*sc,pad*sc+4*sc,(W3+2*fw)*sc,(H3+2*fw)*sc);
      const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
      const m=new THREE.Mesh(new THREE.PlaneGeometry(pw,ph),new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.62,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
      m.rotation.x=-Math.PI/2;m.position.set(W3/2,ROOM.DESK+.12,H3/2);m.renderOrder=0;g.add(m)}
    /* Verzierung auf dem Rahmen (nur Bemalung): vorn der Schriftzug in Gold mit dunkler Kontur, überall Doppellinie und Rauten */
    {const sc=7,mkTex=(L,txt)=>{const w=Math.round(L*sc),h=Math.round(fw*sc),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');
        const ln=(y,a)=>{x.fillStyle='rgba(30,16,6,'+a+')';x.fillRect(h*.4,y,w-h*.8,Math.max(1,h*.035));x.fillStyle='rgba(255,225,170,'+a*.35+')';x.fillRect(h*.4,y+h*.035,w-h*.8,Math.max(1,h*.02))};
        ln(h*.12,.75);ln(h*.84,.75);
        const dia=(cx,r)=>{x.beginPath();x.moveTo(cx,h/2-r);x.lineTo(cx+r,h/2);x.lineTo(cx,h/2+r);x.lineTo(cx-r,h/2);x.closePath();x.fillStyle='#c9a24f';x.fill();x.lineWidth=h*.03;x.strokeStyle='rgba(40,22,8,.9)';x.stroke()};
        let tw=0;if(txt){x.font='700 '+Math.round(h*.56)+'px Cinzel,Georgia,serif';if('letterSpacing' in x)x.letterSpacing=Math.round(h*.16)+'px';tw=x.measureText(txt).width;x.textBaseline='middle';x.textAlign='center';
          x.lineJoin='round';x.lineWidth=h*.07;x.strokeStyle='rgba(40,22,8,.95)';x.strokeText(txt,w/2,h*.53);x.fillStyle='#e2bd63';x.fillText(txt,w/2,h*.53)}
        const gap=tw/2+h*.9;for(const sd of[-1,1]){const x0=w/2+sd*gap,x1=w/2+sd*(w/2-h*1.4);const n=Math.max(2,Math.floor(Math.abs(x1-x0)/(h*1.3)));
          for(let i=0;i<=n;i++){dia(x0+(x1-x0)*i/n,h*.12)}
          x.strokeStyle='rgba(40,22,8,.7)';x.lineWidth=h*.03;x.beginPath();x.moveTo(x0,h/2);x.lineTo(x1,h/2);x.stroke();x.strokeStyle='rgba(226,189,99,.9)';x.lineWidth=h*.012;x.stroke()}
        const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t},
      ov=(L,x,z,ry,txt)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(L,fw),new THREE.MeshBasicMaterial({map:mkTex(L,txt),transparent:true,depthWrite:false,fog:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));
        m.rotation.order='YXZ';m.rotation.set(-Math.PI/2,ry,0);m.position.set(x,y1+.06,z);m.renderOrder=2;g.add(m)};
      ov(W3+2*fw,W3/2,H3+fw/2,0,'EPOCHENKRIEG');ov(W3+2*fw,W3/2,-fw/2,Math.PI,'');ov(H3,-fw/2,H3/2,Math.PI/2,'');ov(H3,W3+fw/2,H3/2,-Math.PI/2,'')}
    r3.scene.add(g);ROOM.board=g};
  ROOM.tone=()=>{};ROOM.setBg=()=>{};
  /* an/aus: Hintergrund, Meer nur auf dem Brett, Sichtweite */
  ROOM.apply=function(){if(!R3.ok)return;const on=ROOM.ready&&!(typeof OPT!=='undefined'&&OPT.room===false);ROOM.on=on;if(ROOM.g)ROOM.g.visible=on;if(ROOM.board)ROOM.board.visible=on;document.body.classList.toggle('room',on);
    const sc=r3.scene;if(on){sc.background=new THREE.Color(0x07060a);sc.fog.color.set(0x8f877a)}else{const A=R3.atmo;sc.background=new THREE.Color(A?A.sky:0x16384f);sc.fog.color.set(A?A.fog:0x9db8c4)}
    if(r3.sea){if(on){r3.sea.scale.set(W/R3.S/3600,1,H/R3.S/3600)}else r3.sea.scale.set(1,1,1)}
    r3.camera.far=on?6000:1400;r3.camera.updateProjectionMatrix()};
  /* Kamerafahrt im Menü: Haltepunkte [Kamera, Ziel, Öffnungswinkel] in Metern, weich verbunden (Catmull-Rom), an jedem Punkt wird die Fahrt langsamer */
  const FAHRT=[[[.12,-2.5,1.02],[-.34,.4,.05],46],[[-.98,-1.25,.46],[.12,.45,.03],45],[[-.62,-.9,.3],[-.28,2.2,.24],42],[[.8,-1.3,.5],[-.62,.6,.05],45],[[.45,-2.1,1.2],[-.42,.3,-.05],46]],SEK=15;
  const kat=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);
  function menuPose(t){const n=FAHRT.length,i=Math.floor(t/SEK)%n;let f=t/SEK%1;f=f*.45+.55*(f*f*(3-2*f));const q=[0,1,2,3].map(k=>FAHRT[(i+k-1+n)%n]),v=j=>[0,1,2].map(a=>kat(q[0][j][a],q[1][j][a],q[2][j][a],q[3][j][a],f));return{p:v(0),t:v(1),f:kat(q[0][2],q[1][2],q[2][2],q[3][2],f)}}
  const SOLO={p:[.05,-1.5,1.12],t:[0,.06,0],f:44};let mx=0,my=0,sx=0,sy=0;addEventListener('mousemove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1});
  const welt=(a,k)=>{const v=P3(a[0],a[1],a[2]);return new THREE.Vector3(CX+(v.x-CX)*k,ROOM.DESK+(v.y-ROOM.DESK)*k,CZ+(v.z-CZ)*k)};
  const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;let LP=null;
  const oCam=camUpdate;
  camUpdate=function(){oCam();if(!ROOM.on||!R3.ok)return;const cmr=r3.camera,fg=r3.scene.fog,menu=document.body.classList.contains('mm'),now=performance.now(),dt=Math.min(.1,(now-(ROOM.tt||now))/1000);ROOM.tt=now;ROOM.t+=dt;const t=ROOM.t,g=ROOM.g;
    /* Raumgrösse zur Brettgrösse: auf kleinen Karten wirkt das Brett kleiner auf dem Tisch */
    {const kk=.9/(typeof playF!=='undefined'?playF:.9),s=g.scale.x+(kk-g.scale.x)*(menu?.08:1);g.scale.setScalar(s);g.position.set(CX*(1-s),ROOM.DESK*(1-s),CZ*(1-s))}
    {const fl=!menu&&!!ROOM.fly&&!!LP;if(fl!==ROOM.fw){ROOM.fw=fl;document.body.classList.toggle('anflug',fl)}const z=menu?1.4:fl?1.4-.5*Math.min(1,ROOM.fly.k||0):.9;U.uE.value+=(z-U.uE.value)*(fl?.3:1)}
    const k=g.scale.x;{const a=.9+.1*Math.sin(t*7.3)*Math.sin(t*3.1)+.07*Math.sin(t*13.7+1.3)*Math.sin(t*5.2);U.uF.value=a;for(const m of FX)m.uniforms.t.value=t;if(ROOM.gl)ROOM.gl.forEach((s,i)=>{s.material.opacity=s.userData.a*(.88+.12*Math.sin(t*(8+i)+i*2)*Math.sin(t*3.3+i))});if(ROOM.glut)ROOM.glut.emissiveIntensity=1.6+a}
    U.uLamp.value.copy(welt([0,0,1.25],k));U.uFeu.value.copy(welt([0,2.3,-.4],k));
    if(ROOM.oben){const h=menu||(ROOM.fly&&(ROOM.fly.k||0)<.45);for(const o of ROOM.oben)o.visible=!!h}
    /* Einzelspieler-Seite: Einstellungen rechts → Bild nach links schieben; Hauptseite: Menü links → Bild nach rechts */
    const side=menu&&!!document.querySelector('#overlay .mm-sp')&&innerWidth>820,left=menu&&!side&&!!document.querySelector('#overlay .hm-nav')&&innerWidth>820;if(side)cmr.setViewOffset(VW,VH,VW*.2,0,VW,VH);else if(left)cmr.setViewOffset(VW,VH,-VW*.13,0,VW,VH);else if(cmr.view&&cmr.view.enabled)cmr.clearViewOffset();
    const setP=(p,z,f)=>{cmr.fov=f;cmr.near=3;cmr.updateProjectionMatrix();cmr.position.copy(p);cmr.lookAt(z);cmr.updateMatrixWorld();fg.near=1400;fg.far=6000};
    if(ROOM.dbg){const d=ROOM.dbg;setP(welt(d.p,k),welt(d.t,k),d.fov||50);if(!menu)ROOM.dbg=null;return}
    if(menu){sx+=(mx-sx)*Math.min(1,dt*2);sy+=(my-sy)*Math.min(1,dt*2);if(!side)ROOM.pt+=dt;let Q=side?SOLO:menuPose(ROOM.pt);Q={p:Q.p.slice(),t:Q.t.slice(),f:Q.f};Q.p[0]+=sx*.07;Q.p[2]-=sy*.04;
      if(LP){const a=1-Math.exp(-dt*(ROOM.jump?99:2.2));for(let i=0;i<3;i++){Q.p[i]=LP.p[i]+(Q.p[i]-LP.p[i])*a;Q.t[i]=LP.t[i]+(Q.t[i]-LP.t[i])*a}Q.f=LP.f+(Q.f-LP.f)*a}ROOM.jump=0;LP=Q;setP(welt(Q.p,k),welt(Q.t,k),Q.f);ROOM.fly={t0:-1,k:0};return}
    if(ROOM.fly&&LP){const f=ROOM.fly;if(f.t0<0){f.t0=now;f.k=0}f.k+=Math.min(.12,(now-f.t0)/1000)/4.5;f.t0=now;const e=ease(Math.min(1,f.k)),gp=cmr.position.clone(),gf=[fg.near,fg.far],nr=cmr.near,gt=new THREE.Vector3(cam.x/R3.S,hAt(cam.x,cam.y),cam.y/R3.S);
      setP(welt(LP.p,k).lerp(gp,e),welt(LP.t,k).lerp(gt,e),LP.f+(R3.FOV-LP.f)*e);cmr.near=3+(nr-3)*e;cmr.updateProjectionMatrix();fg.near=1400+(gf[0]-1400)*e;fg.far=6000+(gf[1]-6000)*e;if(f.k>=1){ROOM.fly=null;LP=null}}};
})();
ROOM.wide=()=>ROOM.on&&(!!ROOM.fly||document.body.classList.contains('mm'));
/* Start, sobald 3D und Modell-Lader bereit sind */
(function wait(){if(typeof R3!=='undefined'&&R3.ok&&typeof EKGLTF!=='undefined'&&(typeof EKMODELS==='undefined'||EKMODELS.ready)&&typeof W!=='undefined'&&!window.__norender){ROOM.init()}else setTimeout(wait,300)})();
