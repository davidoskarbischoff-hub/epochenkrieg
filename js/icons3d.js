/* Epochenkrieg – Symbole als kleine 3D-Bilder: Ressourcen-Symbole und Vorschaubilder für Einheiten/Gebäude in der Befehlsleiste.
   Ein eigener kleiner Renderer malt das Modell einmal in ein Bild (PNG), danach kommt es aus dem Zwischenspeicher. */
const ICON3=(()=>{
  let rd=null,scene=null,cam=null;const cache=new Map();
  const N=208;/* Bildgrösse: Kacheln sind rund 70 Punkte breit, auf scharfen Bildschirmen das Doppelte bis Dreifache */
  function init(){
    if(rd||typeof THREE==='undefined')return !!rd;
    try{rd=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});rd.setPixelRatio(1);rd.setSize(N,N);rd.setClearColor(0x000000,0);rd.toneMapping=THREE.ACESFilmicToneMapping;rd.toneMappingExposure=1.2;
      scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xfff6e6,0x5a4a36,1.15));
      const L=(c,k,x,y,z)=>{const d=new THREE.DirectionalLight(c,k);d.position.set(x,y,z);scene.add(d)};L(0xffeccb,3.1,3.5,4.5,3);/* warmes Hauptlicht */L(0x9fc4ff,2.2,-3.5,3,-3.5);/* kühle Kante von hinten */
      /* kleiner Himmel für Spiegelungen auf Metall */
      const g=new THREE.SphereGeometry(10,24,16),P=g.attributes.position,c=new Float32Array(P.count*3);for(let i=0;i<P.count;i++){const x=P.getX(i)/10,y=P.getY(i)/10,z=P.getZ(i)/10,s=Math.pow(Math.max(0,x*.56+y*.68+z*.47),40)*9,k=y>0?[.75-.25*y,.82-.15*y,.95]:[.24,.2,.15];c.set([k[0]+s,k[1]+s*.92,k[2]+s*.75],i*3)}
      g.setAttribute('color',new THREE.BufferAttribute(c,3));const sk=new THREE.Scene();sk.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.BackSide})));const pm=new THREE.PMREMGenerator(rd);scene.environment=pm.fromScene(sk,.03).texture;pm.dispose();g.dispose();
      cam=new THREE.PerspectiveCamera(24,1,.1,200)}catch(e){rd=null;return false}
    return true}
  /* ziel = {c:Mitte,R:halbe Bildhöhe} für Halbfiguren, sonst das ganze Modell */
  function shot(g,dir,ziel){
    scene.add(g);g.updateMatrixWorld(true);let c,R;if(ziel){c=ziel.c;R=ziel.R}else{const bb=new THREE.Box3();g.traverse(o=>{if(o.isMesh){let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(v)bb.expandByObject(o)}}) /* nur Sichtbares (z. B. ohne verstecktes Fischernetz) */;c=bb.getCenter(new THREE.Vector3());const sz=bb.getSize(new THREE.Vector3());R=Math.max(sz.x,sz.y,sz.z)*.6+.01}
    const dist=R/Math.tan(cam.fov*Math.PI/360),v=(dir||new THREE.Vector3(1,.85,1.25)).clone().normalize();cam.position.copy(c).addScaledVector(v,dist);cam.lookAt(c);cam.near=dist*.05;cam.far=dist*4;cam.updateProjectionMatrix();
    rd.render(scene,cam);const url=rd.domElement.toDataURL('image/png');scene.remove(g);
    g.traverse(o=>{if(o.geometry&&o.geometry.userData.own)o.geometry.dispose()});return url}
  /* Figur in ihre Ruhehaltung bringen (sonst steht sie mit abgespreizten Armen da) */
  function stell(rig){if(typeof EKMODELS==='undefined'||!rig.gltf)return;const p=G.paused,s=G.speed;G.paused=false;G.speed=1;try{for(let i=0;i<12;i++){if(typeof WPOSE!=='undefined')WPOSE.n=0;EKMODELS.animate(rig,'idle',.07,1,'',{v:0,near:1,ph:0,n:1})}}catch(_){}G.paused=p;G.speed=s}
  /* Halbfigur: Kopf suchen (bei Reitern den des Reiters), Ausschnitt vom Helm bis zur Hüfte */
  function buste(rig){let h=null;const w=rig.rider&&rig.rider.g||(rig.human?rig.g:null);if(!w)return null;rig.g.updateMatrixWorld(true);w.traverse(o=>{if(!h&&o.isBone&&/^head$/i.test(o.name))h=o});if(!h)return null;const c=h.getWorldPosition(new THREE.Vector3()),r=!!rig.rider,b=rig.g.getWorldPosition(new THREE.Vector3());if(rig.rider&&(rig.boat||rig.ship))return null;
    const H=r?1.75:c.y-b.y;return{c:new THREE.Vector3(c.x+(r?.28:.05)*H,c.y-H*(r?.36:.205),c.z),R:H*(r?.74:.405)}}
  /* Rohstoffe, Bevölkerung, Arbeiter, Truppen: fertige Foto-Symbole (tools/figuren/symbole.js) */
  const FOTO=new Set(['food','wood','stone','iron','gold','oil','pop','wk','troop']),res=n=>FOTO.has(n)?`images/symbole/${n}.webp`:null;
  /* Einheit oder Gebäude: Vorschaubild (Epoche beeinflusst das Aussehen) */
  function thing(kind,type,epArg){
    const ep=epArg!==undefined?epArg:(typeof G!=='undefined'&&G)?G.epoch[0]:0,key=kind+type+':'+ep+':'+(G&&G.nation?G.nation[0]:'');if(cache.has(key))return cache.get(key);
    if(!init())return null;let url=null;
    try{let g;if(kind==='unit'){const u={id:7,type,team:0,lvl:ep,state:'idle',r:UNITS[type].r,x:0,y:0,hp:100,maxHp:100,carry:0};const rig=buildUnit(u);g=new THREE.Group();g.add(rig.g);
        stell(rig);const z=buste(rig);url=shot(g,z?new THREE.Vector3(1,.22,.95):new THREE.Vector3(.9,.55,1.2),z)}
      else{const d=BLDS[type];g=buildBld(type,d.r/10*1.05,ep,0);url=shot(g,new THREE.Vector3(1,.85,1.25))}}catch(e){url=null}
    cache.set(key,url);return url}
  return{res,thing,init,clear:()=>{cache.clear()}}
})();

/* Linien-Symbole für Befehle ohne Modellbild (Kacheln im Befehlspult), gleiche Strichstärke */
const SYM={
  am:'<path d="M4 20L15 9M12.5 6.500l5 5M20 4l-6.5 2.5 4 4z"/><path d="M5.5 15.500l3 3M3 21l2-2"/>',
  form:'<circle cx="12" cy="5" r="1.8"/><circle cx="7.5" cy="11" r="1.8"/><circle cx="16.5" cy="11" r="1.8"/><circle cx="3.5" cy="17.5" r="1.8"/><circle cx="12" cy="17.5" r="1.8"/><circle cx="20.5" cy="17.5" r="1.8"/>',
  rage:'<path d="M12 2.500c1 4 5.5 5.5 5.5 11a5.5 5.5 0 0 1-11 0c0-2.5 1.3-3.8 2.2-5.2.6 1.6 1.3 2.2 2 2.400C10.5 8 10.7 5 12 2.500z"/><path d="M12 14c1 1.2 1.6 1.8 1.6 3a1.6 1.6 0 0 1-3.2 0c0-1.2.6-1.8 1.6-3z"/>',
  exp:'<circle cx="12" cy="12" r="9"/><path d="M15.5 8.500l-2 5-5 2 2-5z"/>',
  ego:'<path d="M2 12c3-5 6.5-7 10-7s7 2 10 7c-3 5-6.5 7-10 7s-7-2-10-7z"/><circle cx="12" cy="12" r="3.2"/>',
  stop:'<path d="M8 11V5.500a1.5 1.5 0 0 1 3 0V10M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10.500V5.500a1.5 1.5 0 0 1 3 0V14c0 4.5-2.5 7-6 7-3 0-4.5-1.5-6-4.500L3.5 13c-.7-1.5 1.3-2.5 2.3-1.200L8 14"/>',
  unload:'<path d="M3 14h18l-2.5 5h-13zM12 11V3M8.5 6.500L12 3l3.5 3.5"/>',
  unmine:'<path d="M4 20V10a8 8 0 0 1 16 0v10M9 20v-7h6v7M12 13V6"/>',
  adv:'<path d="M12 3l7 7h-4v5H9v-5H5zM9 18h6M9 21h6"/>',
  demo:'<path d="M4 20h16M6 20V9l5-4M13 20v-8l5-3v11M11 5l2 3-2 2 2 2"/>',
  tr:'<circle cx="12" cy="12" r="8.5"/><path d="M15 9c-.6-1.2-1.7-1.7-3-1.7-1.7 0-2.9.8-2.9 2.2 0 3 6 1.5 6 4.7 0 1.5-1.3 2.5-3.1 2.5-1.5 0-2.7-.7-3.2-2M12 5.500v13"/>',
  upg:'<path d="M12 3l3 5.5 6 1-4.3 4.3 1 6.200L12 17.2 6.3 20l1-6.200L3 9.500l6-1z"/>'};
const symSvg=k=>{const d=SYM[k]||SYM[k.slice(0,2)]||SYM.upg;return `<svg class="sy" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`};
