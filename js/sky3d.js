/* Epochenkrieg – Himmelslicht (Neuaufbau 23.12.): sechs fotografierte Himmel (Poly Haven, CC0, images/himmel/) beleuchten die Szene rundum.
   licht.png: je Himmel 256×128, links Farbe, rechts Zehnerstelle (RGBE). kuppelN.jpg: derselbe Himmel als sichtbare Kuppel (obere Hälfte) für flachen Blick und Ego-Ansicht.
   SKY.tick() mischt nach Jahreszeit, Tageszeit und Regen; der Himmel wird so gedreht, dass sein heller Fleck dort steht, wo die Sonne steht (R3.sd). */
'use strict';
/* Stärke des Himmelslichts für alle Standard-Materialien zentral regeln (Three.js r160 kennt das nur je Material) */
const ENVK={v:1};
(()=>{const P=Object.getPrototypeOf(THREE.MeshStandardMaterial.prototype).isMeshStandardMaterial?Object.getPrototypeOf(THREE.MeshStandardMaterial.prototype):THREE.MeshStandardMaterial.prototype;
  Object.defineProperty(P,'envMapIntensity',{configurable:true,get(){return(this._ei===undefined?1:this._ei)*ENVK.v},set(v){this._ei=v}});
  const cp=P.copy;P.copy=function(s){cp.call(this,s);this._ei=s._ei;return this}})();
const SKY=(()=>{
  const w=256,h=128,N=6,DAY={spring:1,summer:0,autumn:2,winter:4};/* 0 klar, 1 Wolken, 2 Spätnachmittag, 3 Abendrot, 4 bedeckt, 5 Nacht */
  const SUNX=[.6,.595,.6,.6,.581,.6];let src=null,key='',rt=null,tex=null,buf=null,hb=null,dome=null;const K={};
  function load(){const im=new Image();im.onload=()=>{try{const c=document.createElement('canvas');c.width=w*2;c.height=h*N;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,w*2,h*N).data;
      src=[];for(let n=0;n<N;n++){const o=new Float32Array(w*h*3);for(let y=0;y<h;y++)for(let i=0;i<w;i++){const a=((n*h+y)*w*2+i)*4,e=Math.pow(2,d[a+w*4]-128)/255;for(let k=0;k<3;k++)o[(y*w+i)*3+k]=d[a+k]*e}src.push(o)}key=''}catch(e){console.warn('Himmel',e)}};im.src='images/himmel/licht.png'}
  /* Gewichte der Himmel jetzt */
  function mix(){const a=new Array(N).fill(0),se=R3.se||'summer',wa=R3.todOn?R3.todW||0:0,ni=R3.night||0,ra=R3.rain||0;a[DAY[se]]=1;if(se==='winter'){a[4]=.55;a[0]=.45}
    const over=(i,k)=>{for(let j=0;j<N;j++)a[j]*=1-k;a[i]+=k};over(3,Math.min(.9,wa*.95));over(5,ni);over(4,ra*.85);return a}
  function build(a,sh,gr){const R=r3.rd;if(!tex){buf=new Float32Array(w*h*4);hb=new Uint16Array(w*h*4);tex=new THREE.DataTexture(hb,w,h,THREE.RGBAFormat,THREE.HalfFloatType)/* Halbfloat: Filtern geht auf jeder Grafikkarte */;tex.mapping=THREE.EquirectangularReflectionMapping;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.wrapS=THREE.RepeatWrapping}
    buf.fill(0);for(let n=0;n<N;n++){if(a[n]<.01)continue;const s=src[n],off=Math.round(((sh-SUNX[n])%1+1)%1*w);for(let y=0;y<h;y++)for(let i=0;i<w;i++){const q=(y*w+((i-off)%w+w)%w)*3,o=((h-1-y)*w+i)*4;
      if(y<h*.5){buf[o]+=s[q]*a[n];buf[o+1]+=s[q+1]*a[n];buf[o+2]+=s[q+2]*a[n]}else{buf[o]+=gr[0]*a[n];buf[o+1]+=gr[1]*a[n];buf[o+2]+=gr[2]*a[n]}}}
    for(let i=3;i<buf.length;i+=4)buf[i]=1;for(let i=3;i<buf.length;i+=4)hb[i]=0x3c00;const hb0=i=>buf[i];/* etwas entsättigen: reines Himmelsblau färbt alle Schatten türkis */for(let i=0;i<w*h*4;i+=4){const l=(hb0(i)+hb0(i+1)*2+hb0(i+2))/4;for(let k=0;k<3;k++)hb[i+k]=THREE.DataUtils.toHalfFloat(Math.min(60,buf[i+k]+(l-buf[i+k])*.45))}tex.needsUpdate=true;const pm=new THREE.PMREMGenerator(R),t=pm.fromEquirectangular(tex);pm.dispose();if(rt)rt.dispose();rt=t;M3.env=t.texture;r3.scene.environment=t.texture;
    /* Farbe am Horizont (für Wasser und Dunst) */let c=[0,0,0];for(let i=0;i<w;i++)for(const y of[54,58,61]){const o=((h-1-y)*w+i)*4;c[0]+=buf[o];c[1]+=buf[o+1];c[2]+=buf[o+2]}hor.setRGB(c[0]/w/3,c[1]/w/3,c[2]/w/3)}
  const hor=new THREE.Color(.7,.85,1);
  function tick(force){if(!R3.ok)return;if(!src){if(!K.l){K.l=1;load()}return}
    const a=mix(),az=(Math.atan2(R3.sd[2],R3.sd[0])/(2*Math.PI)+.5+1)%1,k=a.map(v=>Math.round(v*10)).join()+'|'+Math.round(az*24)+'|'+(R3.se||'');if(k===key&&!force)return;const now=performance.now();if(!force&&key&&now-(K.t||0)<1500)return;K.t=now;key=k;
    const g=TER.U.uMac.value&&R3.atmo?new THREE.Color(R3.atmo.hemi[1]):new THREE.Color(0x4a5230);build(a,az,[g.r*1.3,g.g*1.3,g.b*1.3]);K.a=a}
  /* sichtbarer Himmel: Kuppel um die Kamera, unten in die Nebelfarbe übergehend */
  const jt={};const jpg=n=>jt[n]||(jt[n]=(()=>{const t=new THREE.TextureLoader().load('images/himmel/kuppel'+n+'.jpg');t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;return t})());
  function dom(on){if(!on){if(dome)dome.visible=false;return}
    if(!dome){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:null},b:{value:null},k:{value:0},s:{value:new THREE.Vector2()},f:{value:new THREE.Color()},l:{value:1}},
      vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.0);gl_Position=p.xyww;}',
      fragmentShader:'varying vec3 d;uniform sampler2D a;uniform sampler2D b;uniform float k;uniform vec2 s;uniform vec3 f;uniform float l;void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)/6.2831853+.5,v=max(0.0,asin(clamp(n.y,-1.0,1.0))/1.5707963);vec4 A=texture2D(a,vec2(u-s.x,v),-8.0),B=texture2D(b,vec2(u-s.y,v),-8.0);vec3 c=mix(A.rgb,B.rgb,k)*l;c=mix(f,c,smoothstep(-.01,.16,n.y));gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
      dome=new THREE.Mesh(new THREE.SphereGeometry(10,32,20),m);dome.frustumCulled=false;dome.renderOrder=-10;r3.scene.add(dome)}
    const a=K.a||mix(),o=a.map((v,i)=>[v,i]).sort((x,y)=>y[0]-x[0]),U=dome.material.uniforms,az=(Math.atan2(R3.sd[2],R3.sd[0])/(2*Math.PI)+.5+1)%1;
    /* feste Reihenfolge nach Nummer, sonst springt die Mischung beim Wechsel des stärksten Himmels */const p=[o[0][1],o[1][0]>.02?o[1][1]:o[0][1]].sort((x,y)=>x-y);
    U.a.value=jpg(p[0]);U.b.value=jpg(p[1]);U.k.value=p[0]===p[1]?0:a[p[1]]/(a[p[0]]+a[p[1]]||1);U.s.value.set(az-SUNX[p[0]],az-SUNX[p[1]]);U.f.value.copy(r3.scene.fog.color);U.l.value=1.5*(1-.72*(R3.night||0));dome.visible=true}
  return{tick,dom,hor,K,get ready(){return!!src},revive(){key='';rt=null;if(tex)tex.needsUpdate=true;tick(true)}}})();
