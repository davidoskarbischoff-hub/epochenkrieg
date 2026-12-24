/* Epochenkrieg – Einstellungen (Optionen-Menü). Werte werden im Browser gespeichert (localStorage) und von den anderen Dateien gelesen (OPT.xyz). */
'use strict';
const OPT_DEF={menuRoom:true,speech:true,speechVol:.9,chron:true,shake:true,birds:true,tod:'soft',rangeRing:true,camSpeed:1,camRot:1,edgeScroll:true,zoomSpeed:1,hpBars:'hurt',teamMark:'soft',tips:true,fps:false,shadows:true,grass:true,grade:true,bloom:true,ao:true,weather:true,cloudShade:true,deko:true,combatMusic:true,voices:true,ambience:true,toasts:true,room:true,intro:true,autosave:true,uiClassic:false,egoBob:true,egoWeapon:true,egoSens:1,res:1,fpsMax:0,bright:1,uiScale:1,master:1,bgMute:false,colMe:'#3d72b8',colFoe:'#b9442f'};
/* Tastenkürzel: Aktion → Standardtaste (im Menü „Steuerung“ änderbar) */
const KEYDEF=[['pause',' ','Pause','Leertaste'],['attack','q','Angriffsmarsch'],['rage','f','Kampfrausch'],['form','g','Formation wechseln'],['home','h','Zum Hauptlager'],['explore','e','Späher erkunden'],['idle','.','Untätigen Arbeiter wählen'],['loop','l','Befehlskette wiederholen'],['yes','y','Berater: annehmen'],['no','x','Berater: ablehnen'],['tree','t','Zeitalter-Baum'],['mute','m','Ton an/aus'],['rotL','z','Kamera nach links drehen'],['rotR','c','Kamera nach rechts drehen'],['tiltU','PageUp','Kamera flacher neigen'],['tiltD','PageDown','Kamera steiler neigen'],['look','r','Umschauen (halten + Maus bewegen)'],['camReset','n','Kamera zurücksetzen'],['ego','v','Ego-Ansicht (aus den Augen schauen)'],['egoNext','Tab','Ego: nächste eigene Einheit (Umschalt = vorherige)'],['alertGo','b','Zum letzten Angriff springen']];
OPT_DEF.keys=Object.fromEntries(KEYDEF.map(k=>[k[0],k[1]]));
const OPT=Object.assign({},OPT_DEF);
try{const sv=JSON.parse(localStorage.getItem('ek-opt')||'{}');Object.assign(OPT,sv);OPT.keys=Object.assign({},OPT_DEF.keys,sv.keys||{})}catch(_){}
let KEYACT={};function keysBuild(){KEYACT={};for(const[a,k]of Object.entries(OPT.keys))if(k)KEYACT[k]=a}keysBuild();
/* Welche Aktion gehört zur gedrückten Taste? */
function kA(e){return KEYACT[e.key.length===1?e.key.toLowerCase():e.key]}
function keyLabel(k){return k===' '?'Leertaste':k==='PageUp'?'Bild ↑':k==='PageDown'?'Bild ↓':k==='Home'?'Pos1':k.length===1?k.toUpperCase():k}
function keySet(act,k){const o=Object.assign({},OPT.keys);for(const a in o)if(o[a]===k&&a!==act)o[a]='';o[act]=k;optSet('keys',o);keysBuild()}
function keysReset(){optSet('keys',Object.assign({},OPT_DEF.keys));keysBuild()}
function optSet(k,v){OPT[k]=v;try{localStorage.setItem('ek-opt',JSON.stringify(OPT))}catch(_){}optApply()}
function optReset(){Object.assign(OPT,OPT_DEF);OPT.keys=Object.assign({},OPT_DEF.keys);keysBuild();try{localStorage.setItem('ek-opt',JSON.stringify(OPT))}catch(_){}optApply()}
/* Wirkt sofort auf Szene, Ton und Oberfläche */
/* Oberfläche: Body-Klasse ui2 = neue Glas-Oberfläche (css/ui2.css), ohne = klassische Konsole */
function ui2(){return document.body.classList.contains('ui2')}
function uiApply(){const on=!OPT.uiClassic;if(document.body.classList.contains('ui2')!==on){document.body.classList.toggle('ui2',on);if(typeof resize==='function'&&typeof G!=='undefined')try{resize()}catch(_){}}}
function optApply(){
  uiApply();
  try{const gl=document.getElementById('gl');if(gl){const fl=(OPT.grade?'contrast(1.07) saturate(1.1)':'')+(OPT.bright!==1?` brightness(${OPT.bright})`:'');gl.style.filter=fl;const st=document.getElementById('stage');if(st)st.style.filter=OPT.bright!==1?`brightness(${OPT.bright})`:''}
    if(OPT.res!==optApply.res){optApply.res=OPT.res;if(typeof r3Resize==='function')r3Resize()}
    document.body.style.setProperty('--us',OPT.uiScale);
    if(typeof r3!=='undefined'&&r3&&r3.sun){r3.sun.castShadow=OPT.shadows;for(const k of['i_tuft','i_tuftN','i_flower'])if(r3[k])r3[k].visible=OPT.grass}
    if(typeof SND!=='undefined'&&SND.setFlags){SND.setFlags({war:OPT.combatMusic,voice:OPT.voices});SND.setMaster(OPT.master)}
    const f=document.getElementById('fps');if(f)f.hidden=!OPT.fps;const bl=document.getElementById('bloom');if(bl)bl.hidden=!(OPT.bloom&&typeof GQ!=='undefined'&&GQ[gfxQ].bloom)||!!(typeof R3!=='undefined'&&R3.postOn)}catch(_){}}
uiApply();
