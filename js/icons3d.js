/* Epochenkrieg – Symbole als kleine 3D-Bilder: Ressourcen-Symbole und Vorschaubilder für Einheiten/Gebäude in der Befehlsleiste.
   Ein eigener kleiner Renderer malt das Modell einmal in ein Bild (PNG), danach kommt es aus dem Zwischenspeicher. */
const ICON3=(()=>{
  let rd=null,scene=null,cam=null;const cache=new Map();
  function init(){
    if(rd||typeof THREE==='undefined')return !!rd;
    try{rd=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});rd.setSize(128,128);rd.setPixelRatio(1);rd.setClearColor(0x000000,0);
      scene=new THREE.Scene();scene.add(new THREE.HemisphereLight(0xffffff,0x6a5a40,1.9));const d=new THREE.DirectionalLight(0xfff2d8,2.4);d.position.set(3,6,4);scene.add(d);
      cam=new THREE.PerspectiveCamera(28,1,.1,200)}catch(e){rd=null;return false}
    return true}
  function shot(g,dir,focus){
    scene.add(g);g.updateMatrixWorld(true);const bb=new THREE.Box3();g.traverse(o=>{if(o.isMesh){let v=true;for(let p=o;p;p=p.parent)if(!p.visible){v=false;break}if(v)bb.expandByObject(o)}}) /* nur Sichtbares (z. B. ohne verstecktes Fischernetz) */;const c=bb.getCenter(new THREE.Vector3()),sz=bb.getSize(new THREE.Vector3());let R=Math.max(sz.x,sz.y,sz.z)*.62+.01;
    if(focus){c.y=bb.max.y-sz.y*focus*.5;R=sz.y*focus*.62+.01}
    const dist=R/Math.tan(cam.fov*Math.PI/360);const v=(dir||new THREE.Vector3(1,.85,1.25)).clone().normalize();cam.position.copy(c).addScaledVector(v,dist);cam.lookAt(c);cam.updateProjectionMatrix();
    rd.render(scene,cam);const url=rd.domElement.toDataURL('image/png');scene.remove(g);
    g.traverse(o=>{if(o.geometry&&o.geometry.userData.own)o.geometry.dispose()});return url}
  /* Rohstoffe, Bevölkerung, Arbeiter, Truppen: fertige Foto-Symbole (tools/figuren/symbole.js) */
  const FOTO=new Set(['food','wood','stone','iron','gold','oil','pop','wk','troop']),res=n=>FOTO.has(n)?`images/symbole/${n}.webp`:null;
  /* Einheit oder Gebäude: Vorschaubild (Epoche beeinflusst das Aussehen) */
  function thing(kind,type,epArg){
    const ep=epArg!==undefined?epArg:(typeof G!=='undefined'&&G)?G.epoch[0]:0,key=kind+type+':'+ep+':'+(G&&G.nation?G.nation[0]:'');if(cache.has(key))return cache.get(key);
    if(!init())return null;let url=null;
    try{let g;if(kind==='unit'){const u={id:7,type,team:0,lvl:ep,state:'idle',r:UNITS[type].r,x:0,y:0,hp:100,maxHp:100,carry:0};const rig=buildUnit(u);g=new THREE.Group();g.add(rig.g);
        if(rig.props){rig.g.scale.setScalar(1)}}
      else{const d=BLDS[type];g=buildBld(type,d.r/10*1.05,ep,0)}
      url=shot(g,kind==='unit'?new THREE.Vector3(.8,.5,1.3):new THREE.Vector3(1,.95,1.25))}catch(e){url=null}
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
