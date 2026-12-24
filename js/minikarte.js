'use strict';
/* ===== Minikarte: gemaltes Relief (dieselbe Malerei wie die Kartenvorschau), Wälder, Vorkommen, Gebiete mit Grenzlinie, Kriegsnebel, Figuren und Gebäude =====
   Drei Ebenen: base = Boden + Wald (alle 3 s), mid = base + Gebiet + Vorkommen + Nebel (alle 0,4 s), darüber je Bild Bewegliches und Kameraausschnitt.
   Auf kleinen Karten zeigt sie nur das Spielfeld (playF) – deshalb rechnen Klicks über MMAP.toW, nie über die Kartenbreite. */
const MMAP=(()=>{
  let g=null,rel=null,base=null,mid=null,tB=-9,tM=-9,sz='',ter=null,fog=null,tI,fI;
  const V={x0:0,y0:0,k:1},SCM=()=>({S:3,M:2.5}[OPT_SIZE()]||2.2),OPT_SIZE=()=>playF<.7?'S':playF<.9?'M':'L';
  const now=()=>performance.now()/1000,cvs=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function rect(){const f=Math.min(1,playF*1.03);V.x0=W*(1-f)/2;V.y0=H*(1-f)/2;V.k=MW/(W*f)}
  function start(){g=G;tB=tM=-9;const c=cvs(1,1);try{MPV.paint(c,{id:curMap,o:{size:OPT_SIZE()},season:MOPT.season,bases:[],nodes:[],terr:TERR,hl:HL,pal:mapPal(curMap,MOPT.season)},SCM(),{marks:false});rel=c}catch(e){console.warn('Minikarte',e);rel=bg}
    ter=cvs(FW,FH);fog=cvs(FW,FH);tI=ter.getContext('2d').createImageData(FW,FH);fI=fog.getContext('2d').createImageData(FW,FH)}
  const X=x=>(x-V.x0)*V.k,Y=y=>(y-V.y0)*V.k;
  const field=(c,src)=>{const a=src.width/W,b=src.height/H;c.drawImage(src,V.x0*a,V.y0*b,MW/V.k*a,MH/V.k*b,0,0,MW,MH)};
  const fit=c=>{const w=mm.width,h=mm.height;if(!c||c.width!==w||c.height!==h)c=cvs(w,h);const x=c.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);x.imageSmoothingQuality='high';return[c,x]};
  const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16,n>>8&255,n&255]};
  function paintBase(){const[c,x]=fit(base);base=c;x.filter='saturate(1.35) contrast(1.08) brightness(1.04)';field(x,rel);x.filter='none';const s=MOPT.season,q=Math.max(.9,15*V.k);
    const col=s==='winter'?['rgba(30,44,40,.55)','#54705f']:s==='autumn'?['rgba(50,26,8,.5)','#a8602a']:['rgba(8,24,8,.5)',s==='spring'?'#4d7f33':'#33622a'];
    for(const[f,d]of[[col[0],q*.45],[col[1],0]]){x.fillStyle=f;x.beginPath();for(const e of G.ents)if(e.kind==='node'&&e.type==='tree'&&!e.dead){const a=X(e.x)+d,b=Y(e.y)+d;x.moveTo(a+q,b);x.arc(a,b,q,0,6.283)}x.fill()}}
  /* Gebiet: zarte Füllung, kräftige Grenzlinie in Teamfarbe */
  function paintTer(){const d=tI.data,c=[hex(TC[0]),hex(TC[1])];for(let y=0,i=0;y<FH;y++)for(let x=0;x<FW;x++,i++){const o=i*4,t=terr[i];if(t<0||(t===1&&!fogEx[i])){d[o+3]=0;continue}
      const edge=(x&&terr[i-1]!==t)||(x<FW-1&&terr[i+1]!==t)||(y&&terr[i-FW]!==t)||(y<FH-1&&terr[i+FW]!==t),k=c[t],l=edge?46:0;d[o]=Math.min(255,k[0]+l);d[o+1]=Math.min(255,k[1]+l);d[o+2]=Math.min(255,k[2]+l);d[o+3]=edge?240:26}
    ter.getContext('2d').putImageData(tI,0,0)}
  /* Nebel: Nachtblau statt Grau; Unerkundetes dunkel (Gelände bleibt zu ahnen), Erkundetes leicht gedämpft */
  function paintFog(){const d=fI.data;for(let i=0;i<visF.length;i++){const o=i*4,u=1-exF[i];d[o]=5;d[o+1]=9;d[o+2]=24;d[o+3]=Math.round(255*(1-visF[i])*(.2+.4*u))}fog.getContext('2d').putImageData(fI,0,0)}
  const ORE={stone:['#dfe2e6','#3d4048'],iron:['#e08a5c','#3a170b'],gold:['#ffd447','#523503'],oil:['#20202a','#9fdcff']};
  function paintMid(){const[c,x]=fit(mid);mid=c;x.setTransform(1,0,0,1,0,0);x.drawImage(base,0,0);x.setTransform(dpr,0,0,dpr,0,0);paintTer();paintFog();field(x,ter);field(x,fog);
    const s=Math.max(.8,MW/252);
    x.fillStyle='#e2485a';x.beginPath();for(const e of G.ents)if(e.kind==='node'&&e.type==='bush'&&!e.dead){const a=X(e.x),b=Y(e.y);x.moveTo(a+s,b);x.arc(a,b,s,0,6.283)}x.fill();
    x.fillStyle='rgba(214,242,255,.9)';x.beginPath();for(const e of G.ents)if(e.kind==='node'&&!e.dead&&(NODES[e.type].sea)&&nodeKnown(e)){const a=X(e.x),b=Y(e.y),q=e.type==='whale'?2.4:e.type==='dolphin'?1.7:1.25;x.moveTo(a+q*s,b);x.ellipse(a,b,q*s,q*.55*s,-.4,0,6.283)}x.fill();
    for(const e of G.ents){const o=e.kind==='node'&&!e.dead&&ORE[e.type];if(!o||!nodeKnown(e))continue;const a=X(e.x),b=Y(e.y),q=(1.7+.75*Math.sqrt(e.sz||1))*s;x.beginPath();x.moveTo(a,b-q);x.lineTo(a+q,b-q*.15);x.lineTo(a+q*.55,b+q*.85);x.lineTo(a-q*.55,b+q*.85);x.lineTo(a-q,b-q*.15);x.closePath();x.fillStyle=o[0];x.fill();x.lineWidth=.8*s;x.strokeStyle=o[1];x.stroke()}
    /* Vignette: der Kartenrand sinkt unter den Rahmen */
    const v=x.createRadialGradient(MW/2,MH/2,MH*.45,MW/2,MH/2,MW*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(2,4,10,.5)');x.fillStyle=v;x.fillRect(0,0,MW,MH)}
  /* Gebäude: kleines Haus, Hauptlager: Burg mit Zinnen, Mauer: Punkt */
  function bld(c,type,team,x,y,s){const a=X(x),b=Y(y);c.beginPath();
    if(type==='wall'||type==='gate'||type==='trench'){c.rect(a-1*s,b-1*s,2*s,2*s);c.fillStyle=TCL[team];c.fill();return}
    if(type==='hq'||type==='castle'){const q=(type==='hq'?4.6:3.8)*s;c.moveTo(a-q,b+q*.8);c.lineTo(a-q,b-q*.9);c.lineTo(a-q*.45,b-q*.9);c.lineTo(a-q*.45,b-q*.4);c.lineTo(a-q*.22,b-q*.4);c.lineTo(a-q*.22,b-q*.9);c.lineTo(a+q*.22,b-q*.9);c.lineTo(a+q*.22,b-q*.4);c.lineTo(a+q*.45,b-q*.4);c.lineTo(a+q*.45,b-q*.9);c.lineTo(a+q,b-q*.9);c.lineTo(a+q,b+q*.8)}
    else{const q=(type==='house'||type==='farm'?2.1:2.7)*s;c.moveTo(a-q,b+q);c.lineTo(a-q,b-q*.1);c.lineTo(a,b-q*1.15);c.lineTo(a+q,b-q*.1);c.lineTo(a+q,b+q)}
    c.closePath();c.lineJoin='round';c.lineWidth=2.2*s;c.strokeStyle='rgba(8,9,14,.9)';c.stroke();c.fillStyle=TC[team];c.fill();c.lineWidth=.7*s;c.strokeStyle=TCL[team];c.stroke()}
  function dots(c,L,r,col,rim){if(!L.length)return;for(const[d,f]of[[.9,rim],[0,col]]){c.fillStyle=f;c.beginPath();for(const e of L){const a=X(e.x),b=Y(e.y);c.moveTo(a+r+d,b);c.arc(a,b,r+d,0,6.283)}c.fill()}}
  function draw(){
    if(MW<4||MH<4){if(mm.clientWidth>4)resize();return}if(g!==G)start();const c=mctx,t=now(),key=mm.width+'x'+mm.height,s=Math.max(.8,MW/252);rect();if(key!==sz){sz=key;tB=tM=-9}
    if(t-tB>3){tB=t;tM=-9;paintBase()}if(t-tM>.4){tM=t;paintMid()}
    c.setTransform(1,0,0,1,0,0);c.drawImage(mid,0,0);c.setTransform(dpr,0,0,dpr,0,0);
    const mine=[],foe=[],wild=[],tame=[];
    for(const e of G.ents){if(e.dead||e.kind==='node'||!shown(e))continue;if(e.kind==='bld'){if(e.team===0)bld(c,e.type,0,e.x,e.y,s)}else if(e.kind==='animal')(ANIMALS[e.type].agg?wild:tame).push(e);else(e.team===0?mine:foe).push(e)}
    for(const m of G.mem.values())bld(c,m.type,1,m.x,m.y,s);
    dots(c,tame,.8*s,'#e6d3a0','rgba(0,0,0,.35)');dots(c,wild,1.15*s,'#ff9b3d','rgba(40,14,0,.7)');dots(c,mine,1.35*s,TCL[0],'rgba(6,8,16,.8)');dots(c,foe,1.9*s,TCL[1],'rgba(20,2,0,.95)');
    c.save();c.translate(-V.x0*V.k,-V.y0*V.k);LEG.mini(c,V.k,V.k);c.restore();
    if(G.ping&&G.t-G.ping.t<4)for(const o of[0,.5]){const k=(G.t-G.ping.t+o)%1;c.strokeStyle=`rgba(255,92,64,${1-k})`;c.lineWidth=2*s;c.beginPath();c.arc(X(G.ping.x),Y(G.ping.y),(3+k*14)*s,0,6.283);c.stroke()}
    if(R3.ok){const p=[[0,0],[VW,0],[VW,VH],[0,VH]].map(([a,b])=>{const w=toWorld(a,b,true);return[X(w.x),Y(w.y)]});c.lineJoin='round';c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.fillStyle='rgba(255,244,214,.07)';c.fill();c.lineWidth=3*s;c.strokeStyle='rgba(4,5,10,.55)';c.stroke();c.lineWidth=1.3*s;c.strokeStyle='#fff3d2';c.stroke()}
  }
  const toW=(px,py)=>({x:Math.max(0,Math.min(W,V.x0+px/V.k)),y:Math.max(0,Math.min(H,V.y0+py/V.k))});
  const ev=e=>{const r=mm.getBoundingClientRect(),b=mm.clientLeft||0;return toW((e.clientX-r.left-b)/(r.width-2*b)*MW,(e.clientY-r.top-b)/(r.height-2*b)*MH)};
  return{draw,toW,ev,V,X,Y}
})();
