/* Epochenkrieg – Einstellungsmenü (24.12.): Bereiche links, Einträge in der Mitte, Erklärung und Live-Bild rechts.
   Alle Einträge stehen als Daten in DEF; ein Eintrag = {k:Schlüssel,t:Titel,d:Erklärung,ty:'tog'|'seg'|'rng'|'btn'|'col',get,set,o:Auswahl,df:Standard,p:Leistungskosten 1-3}.
   Ohne get/set gilt OPT[k]/optSet(k). Neue Einstellung = neuer Eintrag in DEF (+ Übersetzung in EN). Aussehen: css/optionen.css. */
'use strict';
let optTab='game',renderOptions;
(()=>{
  Object.assign(EN,{"Leben in den Orten":"Life in the settlements","Denkmäler, Brunnen, Karren, Wäscheleinen und Laternen rund um die Gebäude – nur Optik, bei Grafik Niedrig nur die großen Stücke":"Monuments, wells, carts, washing lines and lanterns around the buildings – visual only, at Low graphics only the large pieces","Hauptmenü im Kaminzimmer":"Main menu in the fireside room","Die Kamera zieht hinter dem Menü langsam durchs Zimmer. Aus: gemalte Szenen aus den Zeitaltern (schneller auf alten Rechnern)":"The camera drifts slowly through the room behind the menu. Off: painted scenes from the ages (faster on old computers)","Sprecher":"Narration","Geschichte vorlesen":"Voiced story","Ewald, Oda, Grimbart und die anderen sprechen ihre Sätze (Kampagne und Chronist)":"Ewald, Oda, Grimbart and the others speak their lines (campaign and chronicler)","Lautstärke der Sprecher":"Voice volume","Die Musik tritt beim Sprechen von selbst zurück":"Music steps back while somebody speaks","Die Karte liegt als Brett auf dem Tisch in einem Kaminzimmer":"The map lies as a board on the table of a fireside room","Einstellungen":"Settings","Spielablauf":"Gameplay","Kamera":"Camera","Anzeige":"Interface","Bild":"Display","Licht und Welt":"Light and world","Raum und Menü":"Room and menu","Ego-Ansicht":"First-person view","Lautstärke":"Volume","Was zu hören ist":"What you hear","Berater und Helfer":"Advisor and helpers","Nächstes Gefecht":"Next skirmish","Lebensbalken und Markierungen":"Health bars and markers","Farben der Völker":"Tribe colours","Größe und Stil":"Size and style",
    "Einstellung suchen …":"Search settings …","Nichts gefunden. Vielleicht hat es jemand geklaut.":"Nothing found. Perhaps somebody stole it.","Bereich zurücksetzen":"Reset section","Wirklich zurücksetzen?":"Really reset?","Fertig":"Done","Leistung":"Performance cost","kaum":"minimal","mittel":"medium","hoch":"high","Geändert":"Changed","Standard: {0}":"Default: {0}","an":"on","aus":"off","Suchergebnisse":"Search results",
    "Alle Änderungen gelten sofort und werden gespeichert.":"All changes apply at once and are saved.","Vollbild":"Fullscreen","Das Spiel füllt den ganzen Bildschirm":"The game fills the entire screen","Bildschärfe":"Render resolution","Unter 100 % läuft das Spiel flüssiger, darüber wird das Bild schärfer":"Below 100% the game runs smoother, above it the picture gets sharper","Bildrate begrenzen":"Limit frame rate","Eine Grenze hält den Rechner leiser und kühler":"A limit keeps the computer quieter and cooler","Keine":"None","Helligkeit":"Brightness","Hellt das ganze Spielbild auf oder dunkelt es ab":"Brightens or darkens the whole picture",
    "Größe der Anzeige":"Interface size","Macht Leisten, Knöpfe und Minikarte größer oder kleiner":"Makes bars, buttons and minimap larger or smaller","Gesamtlautstärke":"Master volume","Regelt alles gemeinsam":"Controls everything together","Im Hintergrund stumm":"Mute in background","Kein Ton, solange ein anderes Fenster oder ein anderer Tab vorn ist":"No sound while another window or tab is in front",
    "Deine Farbe":"Your colour","Farbe der Löffler, gilt ab der nächsten Partie":"Colour of the Spooners, applies from the next match","Farbe des Gegners":"Enemy colour","Farbe der Gabler, gilt ab der nächsten Partie":"Colour of the Forkers, applies from the next match","Ändert Schärfe, Schatten, Gras, Leuchten und Rauch zusammen. „Ultra“ braucht eine gute Grafikkarte":"Changes sharpness, shadows, grass, glow and smoke together. “Ultra” needs a good graphics card","Halme und Blüten auf den Wiesen":"Blades and blossoms on the meadows","Kleine Zahl oben links mit den Bildern pro Sekunde":"Small number in the top left showing frames per second","Sprache der Texte und der Stimmen":"Language of texts and voices","Musik je Zeitalter":"Music for each age","Schritte, Hiebe, Schüsse, Bauen":"Footsteps, blows, shots, building","Zeitalter, Kampf und Menü":"Ages, battle and menu"});
  const mlt=v=>v.toFixed(1)+'×',pct=v=>Math.round(v*100)+' %',lsb=(k,v)=>{try{localStorage.setItem(k,v?'1':'0')}catch(_){}};
  const CAT=[['game','Spiel','M4 5h16v11H4zM9 20h6M12 16v4'],['cam','Kamera','M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.6 3.6 0 1 0 0-7.2 3.6 3.6 0 0 0 0 7.2z'],['gfx','Grafik','M3 19l6-9 4 6 3-4 5 7zM16.5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z'],['ui','Anzeige','M3 5h18v14H3zM3 15h18M8 15v4M6 8h5'],['snd','Ton','M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11'],['ctl','Steuerung','M3 7h18v11H3zM6.5 10.5h.01M10 10.5h.01M14 10.5h.01M17.5 10.5h.01M8 14.5h8'],['ai','KI & Berater','M12 3l2.4 5.6 6.1.5-4.6 4 1.4 6-5.3-3.2L6.700 19.100l1.400-6-4.600-4 6.100-.500z'],['cred','Mitwirkende','M12 20C5 15 3.500 11.500 3.500 9A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 20.500 9c0 2.500-1.500 6-8.500 11z']];
  const wild={get:()=>wildAmt(),set:v=>{try{localStorage.setItem('ek-wild',v)}catch(_){}}},pal=()=>PALETTE.map(([n,h])=>[h,n]);
  const DEF={
   game:[['Spielablauf',[
     {k:'lang',t:'Sprache',d:'Sprache der Texte und der Stimmen',ty:'seg',o:[['de','Deutsch'],['en','English']],get:()=>LANG,set:v=>{applyLang(v);renderOptions()}},
     {k:'autosave',t:'Auto-Speichern',d:'Alle 5 Spielminuten in den Platz „Automatisch“ speichern (nur Einzelspieler)',ty:'tog'},
     {k:'chron',t:'Chronist Ewald',d:'Ewald und Grimbart kommentieren deine Partie (nur Einzelspieler)',ty:'tog'},
     {k:'tips',t:'Hinweise beim Verweilen',d:'Text erscheint, wenn die Maus kurz auf einem Symbol liegt',ty:'tog'},
     {k:'toasts',t:'Meldungen',d:'Kleine Texte am Rand (Warnungen bleiben immer)',ty:'tog'}]],
    ['Nächstes Gefecht',[
     {k:'diff',t:'Schwierigkeit (nächstes Spiel)',d:'Wirkt beim nächsten „Neues Spiel“',ty:'seg',o:[['leicht','leicht'],['normal','normal'],['schwer','schwer']],get:()=>diff,set:v=>{diff=v}},
     {k:'aist',t:'Gegner-Typ (nächstes Spiel)',d:'Wirkt beim nächsten „Neues Spiel“',ty:'sel',o:()=>Object.entries(AI_STYLES).map(([k,v])=>[k,v.name]),get:()=>aiStyle,set:v=>{aiStyle=v}},
     {k:'wild',t:'Wildtiere (nächstes Spiel)',d:'Wie viele wilde Tiere auf der Karte leben',ty:'seg',o:[['none','Keine'],['half','Wenige'],['normal','Normal'],['double','Viele']],...wild}]]],
   cam:[['Kamera',[
     {k:'camSpeed',t:'Kamera-Geschwindigkeit',d:'Wie schnell die Karte mit Tasten und Bildschirmrand wandert',ty:'rng',r:[.4,2.2,.1],f:mlt},
     {k:'camRot',t:'Kamera-Drehung',d:'Wie schnell sich die Kamera beim Drehen und Neigen bewegt',ty:'rng',r:[.3,2.5,.1],f:mlt},
     {k:'zoomSpeed',t:'Zoom-Stärke',d:'Wie stark das Mausrad zoomt',ty:'rng',r:[.4,2.5,.1],f:mlt},
     {k:'edgeScroll',t:'Bildschirmrand-Scrollen',d:'Maus an den Rand schieben, um die Karte zu bewegen',ty:'tog'},
     {k:'shake',t:'Kamera bebt bei Einstürzen',d:'Kurzes Zittern, wenn ein Gebäude in der Nähe zusammenbricht',ty:'tog'},
     {k:'camR',t:'Kamera zurücksetzen',d:'Drehung und Neigung auf Standard. Umschauen: Taste halten (Standard R) und die Maus bewegen',ty:'btn',b:'Zurücksetzen',set:()=>camReset()}]],
    ['Ego-Ansicht',[
     {k:'egoSens',t:'Ego: Mausempfindlichkeit',d:'Wie schnell sich der Blick in der Ego-Ansicht dreht',ty:'rng',r:[.3,2.5,.1],f:mlt},
     {k:'egoBob',t:'Ego: Kopf-Wippen',d:'Die Kamera wippt leicht, wenn die Figur läuft',ty:'tog'},
     {k:'egoWeapon',t:'Ego: Waffe im Bild',d:'Zeigt in der Ego-Ansicht die Waffe der Figur unten im Bild',ty:'tog'}]]],
   gfx:[['Bild',[
     {k:'gfx',t:'Qualität',d:'Ändert Schärfe, Schatten, Gras, Leuchten und Rauch zusammen. „Ultra“ braucht eine gute Grafikkarte',ty:'seg',o:[[0,'Niedrig'],[1,'Mittel'],[2,'Hoch'],[3,'Ultra']],get:()=>gfxQ,set:v=>setGfx(+v),df:1,p:3},
     {k:'full',t:'Vollbild',d:'Das Spiel füllt den ganzen Bildschirm',ty:'tog',get:()=>!!document.fullscreenElement,set:v=>{try{const p=v?document.documentElement.requestFullscreen():document.exitFullscreen();if(p&&p.catch)p.catch(()=>{})}catch(_){}},df:false,nr:1},
     {k:'res',t:'Bildschärfe',d:'Unter 100 % läuft das Spiel flüssiger, darüber wird das Bild schärfer',ty:'rng',r:[.5,1.5,.05],f:pct,p:3},
     {k:'fpsMax',t:'Bildrate begrenzen',d:'Eine Grenze hält den Rechner leiser und kühler',ty:'seg',o:[[0,'Keine'],[60,'60'],[40,'40'],[30,'30']],num:1},
     {k:'bright',t:'Helligkeit',d:'Hellt das ganze Spielbild auf oder dunkelt es ab',ty:'rng',r:[.75,1.35,.05],f:pct},
     {k:'grade',t:'Farbfilter',d:'Etwas kräftigerer Kontrast und kräftigere Farben',ty:'tog'},
     {k:'fps',t:'Bildrate anzeigen',d:'Kleine Zahl oben links mit den Bildern pro Sekunde',ty:'tog'}]],
    ['Licht und Welt',[
     {k:'shadows',t:'Schatten',d:'Aus macht das Spiel auf schwachen Geräten schneller',ty:'tog',p:3},
     {k:'tod',t:'Tageszeit',d:'Die Sonne wandert über den Tag (25 Spielminuten): Morgen- und Abendlicht; „Voll“ mit dunkler Nacht – nur Optik',ty:'seg',o:[['off','Aus'],['soft','Dezent'],['full','Voll']]},
     {k:'weather',t:'Wetter (Laub, Schnee, Regen)',d:'Fallende Blätter im Herbst, Blütenblätter im Frühling, Schnee im Winter, gelegentlich Regen – nur Optik',ty:'tog',p:1},
     {k:'grass',t:'Gras und Blumen',d:'Halme und Blüten auf den Wiesen',ty:'tog',p:2},
     {k:'cloudShade',t:'Wolkenschatten',d:'Weiche Schatten ziehen langsam über das Gelände – nur Optik, aus bei Grafik Niedrig',ty:'tog',p:1},
     {k:'deko',t:'Leben in den Orten',d:'Denkmäler, Brunnen, Karren, Wäscheleinen und Laternen rund um die Gebäude – nur Optik, bei Grafik Niedrig nur die großen Stücke',ty:'tog',p:1},
     {k:'birds',t:'Vogelschwärme',d:'Krähen, Möwen, Geier und Wildgänse ziehen über die Karte',ty:'tog',p:1},
     {k:'bloom',t:'Leuchten (Bloom)',d:'Helle Stellen strahlen weich nach – kostet etwas Leistung',ty:'tog',p:2},
     {k:'ao',t:'Umgebungsverdunkelung',d:'Ecken, Fugen und Fusspunkte werden leicht abgedunkelt (GTAO) – nur bei Grafik Ultra, kostet Leistung',ty:'tog',p:3}]],
    ['Raum und Menü',[
     {k:'room',t:'Spielzimmer',d:'Die Karte liegt als Brett auf dem Tisch in einem Kaminzimmer',ty:'tog',p:2,set:v=>{optSet('room',v);if(typeof ROOM!=='undefined'){if(!ROOM.g&&v)ROOM.init();else ROOM.apply()}}},
     {k:'menuRoom',t:'Hauptmenü im Kaminzimmer',d:'Die Kamera zieht hinter dem Menü langsam durchs Zimmer. Aus: gemalte Szenen aus den Zeitaltern (schneller auf alten Rechnern)',ty:'tog',p:2},
     {k:'intro',t:'Intro-Animation',d:'Der Titel blendet beim Start weich ins Hauptmenü über',ty:'tog'}]]],
   ui:[['Größe und Stil',[
     {k:'uiScale',t:'Größe der Anzeige',d:'Macht Leisten, Knöpfe und Minikarte größer oder kleiner',ty:'rng',r:[.8,1.3,.05],f:pct},
     {k:'uiClassic',t:'Oberfläche',d:'Kommandopult mit Symbolkacheln oder die frühere Konsole unten',ty:'seg',o:[['new','Kommandopult'],['classic','Klassisch']],get:()=>OPT.uiClassic?'classic':'new',set:v=>{optSet('uiClassic',v==='classic');panelSig='';infoCache='';if(G)updateUI()},df:'new'}]],
    ['Lebensbalken und Markierungen',[
     {k:'hpBars',t:'Lebensbalken',d:'Wann Balken über Einheiten und Gebäuden stehen',ty:'seg',o:[['hurt','Verletzte'],['all','Alle'],['off','Aus']]},
     {k:'teamMark',t:'Team-Markierung',d:'Ring unter Einheiten und Gebäuden in Teamfarbe (eigene Kreis, Gegner Raute) und Lebensbalken nach Team',ty:'seg',o:[['off','Aus'],['soft','Dezent'],['strong','Deutlich']]},
     {k:'rangeRing',t:'Reichweiten-Ringe',d:'Zeigt für ausgewählte Fernkämpfer und Türme einen Ring mit ihrer Reichweite',ty:'tog'}]],
    ['Farben der Völker',[
     {k:'colMe',t:'Deine Farbe',d:'Farbe der Löffler, gilt ab der nächsten Partie',ty:'col',o:pal,x:()=>OPT.colFoe},
     {k:'colFoe',t:'Farbe des Gegners',d:'Farbe der Gabler, gilt ab der nächsten Partie',ty:'col',o:pal,x:()=>OPT.colMe}]]],
   snd:[['Lautstärke',[
     {k:'mute',t:'Ton an',d:'Taste M schaltet alles stumm',ty:'tog',get:()=>!SND.muted,set:v=>SND.setMute(!v),df:true},
     {k:'master',t:'Gesamtlautstärke',d:'Regelt alles gemeinsam',ty:'rng',r:[0,1,.01],f:pct},
     {k:'mus',t:'Musik',d:'Zeitalter, Kampf und Menü',ty:'rng',r:[0,1,.01],f:pct,get:()=>SND.music,set:v=>{SND.init();SND.setMusic(v)},df:.7},
     {k:'sfx',t:'Effekte',d:'Schritte, Hiebe, Schüsse, Bauen',ty:'rng',r:[0,1,.01],f:pct,get:()=>SND.sfx,set:v=>{SND.init();SND.setSfx(v)},end:()=>SND.play('select'),df:.7}]],
    ['Sprecher',[
     {k:'speech',t:'Geschichte vorlesen',d:'Ewald, Oda, Grimbart und die anderen sprechen ihre Sätze (Kampagne und Chronist)',ty:'tog',set:v=>{optSet('speech',v);if(!v)VOX.stop()}},
     {k:'speechVol',t:'Lautstärke der Sprecher',d:'Die Musik tritt beim Sprechen von selbst zurück',ty:'rng',r:[0,1,.01],f:pct,end:()=>VOX.say('ewald',KAP[0].x)}]],
    ['Was zu hören ist',[
     {k:'combatMusic',t:'Kampfmusik',d:'Trommeln und Bläser bei Gefechten',ty:'tog'},
     {k:'voices',t:'Stimmen',d:'Brummen der Arbeiter, Kampfschreie, Kriegshorn',ty:'tog'},
     {k:'ambience',t:'Umgebungsklang',d:'Vögel, Wind, Brandung, Regen und Grillen, passend zu dem, was im Bild ist',ty:'tog'},
     {k:'bgMute',t:'Im Hintergrund stumm',d:'Kein Ton, solange ein anderes Fenster oder ein anderer Tab vorn ist',ty:'tog'}]]],
   ai:[['Berater und Helfer',[
     {k:'adv',t:'Berater',d:'Schlägt Aktionen vor (Annehmen: Y, Ablehnen: X)',ty:'tog',get:()=>advOn,set:v=>{advOn=v;lsb('ek-advisor',v);if(!v)advisor.cur=null},df:true},
     {k:'auto',t:'Berater im Auto-Modus',d:'Der Berater führt seine Vorschläge selbst aus',ty:'tog',get:()=>!!advisor.auto,set:v=>{advisor.auto=v;advisor.autoAt=(G?G.t:0)+2},df:false},
     {k:'strat',t:'Taktik des Beraters',d:'Ändert, was er zuerst vorschlägt',ty:'sel',o:()=>Object.entries(STRATS).map(([k,v])=>[k,v.name]),get:()=>advisor.strat,set:v=>advSetStrat(v)},
     {k:'ab',t:'Arbeiter denken mit',d:'Arbeiter reparieren, bauen Lager und Türme und machen Gebäude fertig',ty:'tog',get:()=>autoBuildOn,set:v=>{autoBuildOn=v;lsb('ek-autobuild2',v)},df:true},
     {k:'gd',t:'Truppen denken mit',d:'Truppen im Leerlauf schützen Arbeiter vor gefährlichen Wildtieren und gehen Streife (nur Einzelspieler)',ty:'tog',get:()=>guardOn,set:v=>{guardOn=v;lsb('ek-guard',v)},df:true}]]]};
  const val=x=>x.get?x.get():OPT[x.k],std=x=>x.df!==undefined?x.df:x.get?undefined:OPT_DEF[x.k],list=x=>typeof x.o==='function'?x.o():x.o,
    put=(x,v)=>{if(x.num)v=+v;x.set?x.set(v):optSet(x.k,v)},same=(a,b)=>typeof a==='number'&&typeof b==='number'?Math.abs(a-b)<1e-4:String(a)===String(b),chg=x=>std(x)!==undefined&&!x.nr&&!same(val(x),std(x)),
    show=(x,v)=>x.ty==='tog'?tr(v?'an':'aus'):x.ty==='rng'?x.f(v):tr((list(x).find(o=>same(o[0],v))||['',''])[1]);
  const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const ctl=x=>{const v=val(x);if(x.ty==='tog')return`<label class="op-sw"><input type="checkbox" ${v?'checked':''} aria-label="${esc(tr(x.t))}"><i></i></label>`;
    if(x.ty==='seg')return`<div class="op-seg">${list(x).map(([a,n])=>`<button type="button" data-v="${a}" aria-pressed="${same(a,v)}">${tr(n)}</button>`).join('')}</div>`;
    if(x.ty==='sel'){const L=list(x),i=Math.max(0,L.findIndex(o=>same(o[0],v)));return`<div class="op-sel"><button type="button" data-st="-1" aria-label="◂">‹</button><b>${tr(L[i][1])}</b><button type="button" data-st="1" aria-label="▸">›</button></div>`}
    if(x.ty==='rng'){const[a,b,s]=x.r;return`<div class="op-rng"><input type="range" min="${a}" max="${b}" step="${s}" value="${v}" style="--p:${(v-a)/(b-a)*100}%" aria-label="${esc(tr(x.t))}"><output>${x.f(v)}</output></div>`}
    if(x.ty==='col')return`<div class="op-col">${list(x).map(([h,n])=>`<button type="button" data-v="${h}" style="--c:${h}" title="${tr(n)}" aria-label="${tr(n)}" aria-pressed="${same(h,v)}" ${same(h,x.x())?'disabled':''}></button>`).join('')}</div>`;
    return`<button type="button" class="op-btn">${tr(x.b)}</button>`};
  const row=x=>`<div class="op-r${chg(x)?' ch':''}" data-i="${x.k}"><div class="op-t"><b>${tr(x.t)}</b><small>${tr(x.d||'')}</small></div><div class="op-c">${ctl(x)}</div></div>`;
  const keysHTML=()=>{const fixed=[['WASD / Pfeile','Karte bewegen'],['Mausrad','Zoom'],['Mittlere Maustaste ziehen / Alt + Linksziehen','Kamera drehen und neigen'],['Umschalt + Mittlere Maustaste ziehen','Karte schieben'],['Linksklick / Rahmen','Auswählen'],['Doppelklick','Alle gleichen im Bild'],['Rechtsklick','Bewegen, sammeln, bauen, angreifen, reparieren'],['Zwei Finger verdrehen / gemeinsam hoch und runter','Kamera drehen / neigen (Touch)'],['Esc','Menü']];
    return`<h3>${tr('Tastenkürzel (zum Ändern anklicken)')}</h3><div class="op-keys">${KEYDEF.map(([a,,l])=>`<div><span>${tr(l)}</span><button type="button" class="op-key" data-a="${a}">${esc(tr(keyLabel(OPT.keys[a]||''))||'–')}</button></div>`).join('')}</div><p class="op-n">${tr('Esc bricht ab. Eine Taste, die schon vergeben ist, wird der alten Aktion weggenommen.')}</p><h3>${tr('Maus und Karte')}</h3><div class="op-keys fx">${fixed.map(([k,d])=>`<div><span>${tr(d)}</span><kbd>${esc(tr(k))}</kbd></div>`).join('')}</div>`};
  const ALL=()=>Object.values(DEF).flatMap(c=>c.flatMap(s=>s[1]));
  let find='',waitKey=null,ask=0,scroll={};
  const main=()=>document.body.classList.contains('mm');
  function body(){
    if(find){const q=find.toLowerCase(),L=ALL().filter(x=>(tr(x.t)+' '+tr(x.d||'')).toLowerCase().includes(q));const K=KEYDEF.filter(k=>tr(k[2]).toLowerCase().includes(q));
      return`<h3>${tr('Suchergebnisse')}</h3>`+(L.length||K.length?L.map(row).join('')+(K.length?`<div class="op-keys">${K.map(([a,,l])=>`<div><span>${tr(l)}</span><button type="button" class="op-key" data-a="${a}">${esc(tr(keyLabel(OPT.keys[a]||''))||'–')}</button></div>`).join('')}</div>`:''):`<p class="op-n">${tr('Nichts gefunden. Vielleicht hat es jemand geklaut.')}</p>`)}
    if(optTab==='ctl')return keysHTML();if(optTab==='cred')return creditsHTML();
    return(DEF[optTab]||DEF.game).map(([h,L])=>`<h3>${tr(h)}</h3>${L.map(row).join('')}`).join('')}
  function info(x){const el=$('opInfo');if(!el)return;if(!x){el.innerHTML='';el.hidden=true;return}el.hidden=false;const P=['','kaum','mittel','hoch'];
    el.innerHTML=`<h4>${tr(x.t)}</h4><p>${tr(x.d||'')}</p>${x.p?`<div class="op-p">${tr('Leistung')}<span data-p="${x.p}"><i></i><i></i><i></i></span>${tr(P[x.p])}</div>`:''}${std(x)!==undefined&&!x.nr?`<div class="op-s">${tr('Standard: {0}',show(x,std(x)))}</div>`:''}`}
  function fill(){const b=$('opB');b.innerHTML=body();b.scrollTop=find?0:scroll[optTab]||0;b.className='op-b'+(optTab==='cred'&&!find?' cred':'');document.querySelectorAll('#menu [data-t]').forEach(n=>n.setAttribute('aria-current',!find&&n.dataset.t===optTab?'page':'false'));
    const rs=$('opReset');rs.hidden=!!find||optTab==='cred';ask=0;rs.textContent=tr('Bereich zurücksetzen');rs.classList.remove('ask');info(null)}
  const byEl=e=>{const r=e.target.closest&&e.target.closest('.op-r');return r?[ALL().find(x=>x.k===r.dataset.i),r]:[]};
  const redo=(x,r)=>{r.querySelector('.op-c').innerHTML=ctl(x);r.classList.toggle('ch',chg(x))};
  function change(x,r,v){put(x,v);if(!r.isConnected)return;redo(x,r);if(x.ty==='col')document.querySelectorAll('.op-r').forEach(q=>{const y=ALL().find(z=>z.k===q.dataset.i);if(y&&y!==x&&y.ty==='col')redo(y,q)})}
  function back(){waitKey=null;if(main()||!G||!G.running)toggleMenu();else renderMenu()}
  renderOptions=function(){
    const m=$('menu');find='';
    m.innerHTML=`<div class="op"><header><h1>${tr('Einstellungen')}</h1><label class="op-f"><svg viewBox="0 0 24 24"><path d="M10.5 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21"/></svg><input id="opF" type="search" placeholder="${tr('Einstellung suchen …')}" autocomplete="off" spellcheck="false"></label></header>
      <nav>${CAT.map(([k,n,p])=>`<button type="button" data-t="${k}"><svg viewBox="0 0 24 24"><path d="${p}"/></svg><span>${tr(n)}</span></button>`).join('')}</nav>
      <section id="opB" class="op-b"></section>
      <footer><button type="button" class="op-x" id="opReset"></button><small>${tr('Alle Änderungen gelten sofort und werden gespeichert.')}</small><button type="button" class="op-ok" id="oBack">${tr('Fertig')}</button></footer></div><aside id="opInfo" hidden></aside>`;
    fill();const B=$('opB');
    m.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{if(!find)scroll[optTab]=B.scrollTop;optTab=b.dataset.t;find='';$('opF').value='';try{sfx('select')}catch(_){}fill()});
    $('opF').oninput=e=>{if(!find)scroll[optTab]=B.scrollTop;find=e.target.value.trim();fill()};
    $('oBack').onclick=back;
    $('opReset').onclick=()=>{const b=$('opReset');if(!ask){ask=1;b.textContent=tr('Wirklich zurücksetzen?');b.classList.add('ask');return}if(optTab==='ctl')keysReset();else for(const[,L]of DEF[optTab])for(const x of L)if(chg(x))put(x,std(x));scroll[optTab]=B.scrollTop;fill()};
    B.onpointerover=e=>{const[x]=byEl(e);if(x)info(x)};B.addEventListener('focusin',B.onpointerover);
    B.onclick=e=>{const k=e.target.closest('.op-key');if(k){grab(k);return}const[x,r]=byEl(e);if(!x)return;const b=e.target.closest('button');
      if(x.ty==='btn'){if(b){x.set();sfx('select')}return}
      if(b&&b.dataset.st){const L=list(x),i=L.findIndex(o=>same(o[0],val(x)));change(x,r,L[(i+ +b.dataset.st+L.length)%L.length][0]);sfx('select');return}
      if(b&&b.dataset.v!==undefined){change(x,r,b.dataset.v);sfx('select');return}
      if(x.ty==='tog'&&!e.target.closest('.op-sw')){change(x,r,!val(x));sfx('select')}};
    B.onchange=e=>{const[x,r]=byEl(e);if(!x)return;if(x.ty==='tog'){put(x,e.target.checked);r.classList.toggle('ch',chg(x));sfx('select')}else if(x.end)x.end()};
    B.oninput=e=>{const[x,r]=byEl(e);if(!x||x.ty!=='rng')return;const v=+e.target.value;put(x,v);e.target.style.setProperty('--p',(v-x.r[0])/(x.r[1]-x.r[0])*100+'%');r.querySelector('output').textContent=x.f(v);r.classList.toggle('ch',chg(x))};
  };
  function grab(b){if(waitKey)fill();waitKey=b.dataset.a;b.textContent=tr('Taste drücken …');b.classList.add('wait')}
  addEventListener('fullscreenchange',()=>{const r=document.querySelector('.op-r[data-i=full]');if(r)redo(ALL().find(x=>x.k==='full'),r)});
  /* Tasten im Menü: neue Belegung aufnehmen, Esc = eine Ebene zurück */
  addEventListener('keydown',e=>{if(!menuOpen||!document.querySelector('#menu .op'))return;
    if(waitKey){e.preventDefault();e.stopImmediatePropagation();if(['Shift','Control','Alt','Meta'].includes(e.key))return;const a=waitKey;waitKey=null;if(e.key!=='Escape')keySet(a,e.key.length===1?e.key.toLowerCase():e.key);const s=$('opB').scrollTop;fill();$('opB').scrollTop=s;return}
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(find){$('opF').value='';find='';fill()}else back()}else if(e.target&&e.target.id==='opF')e.stopImmediatePropagation()},true);
})();
