/* Fahnen: wehendes Tuch in Teamfarbe mit Wappen (Team 0 = Die Löffler: Löffel, Team 1 = Die Gabler: Gabel).
   FLAG.mesh(breite,höhe,team) = Tuch, das am Mast (x=0) beginnt und nach +x weht; Wellen entstehen im Vertex-Shader (WIND), Geometrie und Material werden geteilt. */
'use strict';
const FLAG=(()=>{
  let geo=null;const mats={};
  const LOEFFEL='M0 -46c9 0 15 11 15 23S8 0 3 3l3 43a6 6 0 0 1-12 0l3-43c-5-3-12-14-12-26s6-23 15-23z',
    GABEL='M-15 -46h5v22h4v-22h4v22h4v-22h4v22h4v-22h5v26c0 9-5 14-11 16l3 50a6 6 0 0 1-12 0l3-50c-7-2-13-7-13-16z';
  function tex(team){const c=document.createElement('canvas');c.width=512;c.height=320;const g=c.getContext('2d'),col=TC[team]||'#888888';
    g.fillStyle=col;g.fillRect(0,0,512,320);
    /* Webstruktur und Verlauf */g.globalAlpha=.07;for(let y=0;y<320;y+=3){g.fillStyle=y%6?'#000':'#fff';g.fillRect(0,y,512,1)}for(let x=0;x<512;x+=3){g.fillStyle=x%6?'#000':'#fff';g.fillRect(x,0,1,320)}g.globalAlpha=1;
    /* Bordüre */const gold=g.createLinearGradient(0,0,0,320);gold.addColorStop(0,'#f1d79a');gold.addColorStop(1,'#c4954a');g.strokeStyle=gold;g.lineWidth=12;g.strokeRect(16,16,480,288);g.lineWidth=3;g.strokeRect(32,32,448,256);
    /* Wappen */g.save();g.translate(256,160);g.fillStyle=TCD[team]||'#333';g.beginPath();g.arc(0,0,104,0,7);g.fill();g.lineWidth=7;g.stroke();g.rotate(.5);g.scale(1.72,1.72);g.fillStyle=gold;g.fill(new Path2D(team===1?GABEL:LOEFFEL));g.restore();
    /* Schmutz am freien Ende */const d=g.createLinearGradient(330,0,512,0);d.addColorStop(0,'rgba(40,28,14,0)');d.addColorStop(1,'rgba(40,28,14,.32)');g.fillStyle=d;g.fillRect(0,0,512,320);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
  function mat(team){const k=team+TC[team];if(mats[k])return mats[k];const m=new THREE.MeshStandardMaterial({map:tex(team),side:THREE.DoubleSide,roughness:.86,metalness:0});
    m.customProgramCacheKey=()=>'fahne';m.onBeforeCompile=s=>{s.uniforms.uWind=WIND;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uWind;').replace('#include <beginnormal_vertex>',`
      float fx=uv.x,fq=modelMatrix[3].x*1.7+modelMatrix[3].z*2.3,fa=fx*7.5-uWind*5.2+fq+position.y*1.1,fb=fx*13.-uWind*8.3+fq*1.3-position.y*2.;
      float am=.13*smoothstep(0.,.55,fx),wz=am*(sin(fa)+.38*sin(fb)),dz=am*(7.5*cos(fa)+4.94*cos(fb));
      vec3 objectNormal=normalize(vec3(-dz,0.,1.));
      #ifdef USE_TANGENT
      vec3 objectTangent=vec3(tangent.xyz);
      #endif`).replace('#include <begin_vertex>',`vec3 transformed=vec3(position.x*(1.-.05*fx),position.y-.16*fx*fx+.03*sin(fa*.6)*fx,wz);`)};
    return mats[k]=m}
  return{mat,mesh(w,h,team){if(!geo){geo=new THREE.PlaneGeometry(1,1,18,5);geo.translate(.5,0,0)}const m=new THREE.Mesh(geo,mat(team));m.scale.set(w,h,w);m.castShadow=true;m.receiveShadow=false;m.frustumCulled=true;return m}}})();
