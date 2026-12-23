// Fotogescannte Waffen/Geraete (Poly Haven, CC0) spielfertig machen: node waffen.mjs QUELLORDNER ZIELORDNER [name ...]   (npm: @gltf-transform/core extensions functions, meshoptimizer, sharp)
// Jedes Modell wird an die Achsen und den Griffpunkt des bisherigen Modells angepasst, damit scale/rot/pos im Manifest weiter gelten. Materialname skin_* = eigene Foto-Textur behalten (kein SURF-Stoff), skin_team = Teamfarbe.
import {NodeIO,Document} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {MeshoptSimplifier} from 'meshoptimizer';import sharp from 'sharp';import fs from 'fs';
await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const [,,Q,Z,...NUR]=process.argv;
const G=.05; // Hoehe des Kolbenhalses im alten Gewehr
/* Burg aus den Teilen der Festung: vier Ecktuerme, Mauern, Tor vorn (+z), Bergfried und Treppenturm im Hof. Teil = [Name, x, z, Drehung°, sx, sy, sz], Ursprung = Mitte des Teils */
function BURG(){const T=[],a=17.5;for(const[x,z]of[[-a,-a],[a,-a],[-a,a],[a,a]])T.push(['tower_round',x,z,x*z>0?90:0,.92,1.12,.92]);
 T.push(['wall_thick_straight_02',-a,0,180,1,1,1.75],['wall_thick_straight_02',a,0,0,1,1,1.75],['wall_thick_straight_02',0,-a,90,1,1,1.75]);
 T.push(['wall_thin_gate_01',0,a+.4,-90,2.1,1.12,1.25],['wall_thin_straight_04',-8.6,a,-90,1.5,1,1.25],['wall_thin_straight_04',8.6,a,-90,1.5,1,1.25]);
 T.push(['tower_round',-3,-5.5,45,1.12,1.95,1.12],['tower_round',7.2,-3.5,20,.62,1.55,.62],['wall_thick_corner_02',-9,2,0,1.2,1.05,1.2]);return T}
/* Freie Bauwerke aus Teilen mehrerer Scans: [Quelle, Knoten, 4x4-Matrix]. balken() legt einen Mast zwischen zwei Punkte, setz() stellt ein Teil hin (Mitte unten, Grad, Massstab) */
const EP='modular_electricity_poles',PI='modular_industrial_pipes_01',PB='modular_wooden_pier';
const balken=(a,b,d,q=EP,n='pole_small',h=5,y0=0)=>{const v=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...v),y=v.map(k=>k/l),r=Math.abs(y[1])>.9?[1,0,0]:[0,1,0];let x=[r[1]*y[2]-r[2]*y[1],r[2]*y[0]-r[0]*y[2],r[0]*y[1]-r[1]*y[0]];const m=Math.hypot(...x);x=x.map(k=>k/m);const z=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],s=l/h;
 return[q,n,[x[0]*d,x[1]*d,x[2]*d,0,y[0]*s,y[1]*s,y[2]*s,0,z[0]*d,z[1]*d,z[2]*d,0,a[0]-y[0]*s*y0,a[1]-y[1]*s*y0,a[2]-y[2]*s*y0,1]]};
const setz=(q,n,x,y,z,ry=0,s=1,c=[0,0,0],kx=0)=>{const w=ry*Math.PI/180,C=Math.cos(w),I=Math.sin(w),e=kx*Math.PI/180,D=Math.cos(e),E=Math.sin(e),[a,b,d]=Array.isArray(s)?s:[s,s,s];/* erst um x kippen, dann um y drehen */const M=[C*a,0,-I*a,0,I*E*b,D*b,C*E*b,0,I*D*d,-E*d,C*D*d,0];return[q,n,[...M,x-(M[0]*c[0]+M[4]*c[1]+M[8]*c[2]),y-(M[1]*c[0]+M[5]*c[1]+M[9]*c[2]),z-(M[2]*c[0]+M[6]*c[1]+M[10]*c[2]),1]]};
function BOHR(){const T=[],H=14.5,w=y=>2.9+(.6-2.9)*y/H,e=[[-1,-1],[1,-1],[1,1],[-1,1]],Y=[.55,4.1,7.3,10.1,12.5];
 for(const[a,b]of e)T.push(balken([a*w(0),0,b*w(0)],[a*w(H),H,b*w(H)],2.7,EP,'pole_large',7));
 e.forEach(([a,b],i)=>{const[c,d]=e[(i+1)%4];Y.forEach((y,k)=>{const p=w(y);T.push(balken([a*p*1.05,y,b*p*1.05],[c*p*1.05,y,d*p*1.05],1.7));const y2=Y[k+1];if(y2){const r=w(y2);T.push(balken([a*p,y,b*p],[c*r,y2,d*r],1.05));T.push(balken([c*p,y,d*p],[a*r,y2,b*r],1.05))}})});
 for(const x of[-1.75,1.75])T.push(setz(PB,PB+'_planks',x,.68,-.6,0,[1.45,1.5,2],[.97,0,1]));
 T.push(setz(PB,PB+'_planks',0,H-.1,0,90,[.75,1.2,.85],[.97,0,1]));
 for(let i=0;i<7;i++)T.push(setz(PI,PI+'_pipe02',0,1.3+i*1.9,0,i*40,[1.15,.97,1.15]));
 T.push(setz(PI,PI+'_pipe08',0,1.5,.25,0,2.2,[0,0,0]),setz(PI,PI+'_pipe02',2.6,.95,1,0,[1.3,1.5,1.3],[0,0,0],90),setz(PI,PI+'_pipe02',2.6,.95,3.8,0,[1.3,1.5,1.3],[0,0,0],90));
 for(const[x,z,r]of[[-3.3,2.9,0],[-2.3,3.4,40],[-3.1,3.9,80]])T.push(setz('wooden_barrels_01','FASS',x,0,z,r,1.1));return T}
function STELL(){const T=[],R=1.72,B=[0,.065,0];for(let l=0;l<4;l++){const n=13,o=l%2?.5:0;for(let i=0;i<n;i++){const a=(i+o)/n*6.283+.02;if(Math.abs(a-1.6)<(l>2?.75:.42))continue;/* Eingang vorn */const r=R-l*.035+(i*7%3-1)*.02;T.push(setz('compost_bags','compost_bags_floor',Math.cos(a)*r,.07+l*.155,Math.sin(a)*r,-a*57.3+(i*5%3-1)*4,[1.05,1.12,1.04],B))}}
 for(const[x,z,r]of[[1.5,2.35,70],[-1.45,2.3,115]])T.push(setz('compost_bags','compost_bags_floor',x,.07,z,r,1.05,B),setz('compost_bags','compost_bags_floor',x*.98,.225,z,r+8,1.05,B));
 T.push(setz(PB,PB+'_planks',0,.03,0,0,[.92,.8,1.05],[.97,0,1]),setz('wooden_military_crate','*',-.75,.08,-.7,20,.75),setz('ammo_box','*',.35,.08,-.95,-15,1.3),setz('ammo_box','*',.7,.08,-.8,30,1.3));return T}
/* Haeuser aus Fassaden-Baukaesten (Feld = 3 x 3 m). block(): nx/nz Felder breit/tief, fl = Stockwerke [name oder (seite,feld,anzahl)=>name], seite 0 vorn(+z) 1 rechts 2 hinten 3 links */
const FA='modular_factory_facade',AP='modular_urban_apartments_facade';
function block(T,o){const{q,x,z,nx,nz}=o,w=nx*3,d=nz*3,y0=(o.y||0)+(o.so===undefined?.45:o.so),n=[nx,nz,nx,nz];
 const an=(nm,s,i,y,sy=1)=>{const p=s===0?[x-w/2+3*(i+1),z+d/2]:s===1?[x+w/2,z+d/2-3*(i+1)]:s===2?[x+w/2-3*(i+1),z-d/2]:[x-w/2,z-d/2+3*(i+1)];T.push(setz(q,nm,p[0],y,p[1],s*90,[1,sy,1]))};
 const ecke=(nm,y,sy=1)=>{[[1,1,0],[1,-1,90],[-1,-1,180],[-1,1,270]].forEach(([a,b,r])=>T.push(setz(q,nm,x+a*w/2,y,z+b*d/2,r,[1,sy,1])))};
 for(let s=0;s<4;s++)for(let i=0;i<n[s];i++){if(o.so!==0&&q===FA&&!(o.ohne&&o.ohne(s,i,0)))an('base_standard_standard_01',s,i,o.y||0,(o.so===undefined?.45:o.so)/.75);
  o.fl.forEach((f,k)=>{if(o.ohne&&o.ohne(s,i,k))return;const nm=typeof f==='function'?f(s,i,n[s]):f,y=y0+k*3;an(nm,s,i,y);const g=nm.replace(/^wall_/,'');if(g!==nm&&!/^standard/.test(g))an(g,s,i,y);if(o.gs&&k<o.fl.length-1&&(o.gs===1||o.gs.includes(k)))an(o.ge,s,i,y+2.92)});
  if(o.kr&&!(o.ohne&&o.ohne(s,i,o.fl.length-1)))an(o.kr,s,i,y0+o.fl.length*3)}
 if(o.pf)o.fl.forEach((f,k)=>ecke(o.pf,y0+k*3));
 const H=y0+o.fl.length*3+(o.kh||0);if(o.dach)T.push({dach:o.dach,x,y:H,z,w:w+(o.ue||.5),d:d+(o.ue||.5),h:o.dh||3,bild:o.db||'roof_slates_02.jpg',m:o.dm||3});return H}
/* Dachflaeche: walm (vier Schraegen, First laengs), zelt (Spitze), flach */
function dachP(e){const{x,y,z,w,d,h}=e,a=w/2,b=d/2,P=[],N=[],U=[],I=[];const f=(...v)=>{const A=v[0],B=v[1],C=v[2],u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],r=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],n=[u[1]*r[2]-u[2]*r[1],u[2]*r[0]-u[0]*r[2],u[0]*r[1]-u[1]*r[0]],l=Math.hypot(...n),lu=Math.hypot(...u),ux=u.map(k=>k/lu),nn=n.map(k=>k/l),vy=[nn[1]*ux[2]-nn[2]*ux[1],nn[2]*ux[0]-nn[0]*ux[2],nn[0]*ux[1]-nn[1]*ux[0]],o=P.length/3;for(const p of v){const q=[p[0]-A[0],p[1]-A[1],p[2]-A[2]];P.push(p[0]+x,p[1]+y,p[2]+z);N.push(...nn);U.push((q[0]*ux[0]+q[1]*ux[1]+q[2]*ux[2])/e.m,-(q[0]*vy[0]+q[1]*vy[1]+q[2]*vy[2])/e.m)}for(let i=2;i<v.length;i++)I.push(o,o+i-1,o+i)};
 const A=[-a,0,b],B=[a,0,b],C=[a,0,-b],D=[-a,0,-b];if(e.dach==='flach')f(A,B,C,D);else if(e.dach==='kegel'){const n=14,S=[0,h,0];for(let i=0;i<n;i++){const u=i/n*6.2832,v=(i+1)/n*6.2832;f([Math.cos(v)*a,0,Math.sin(v)*b],[Math.cos(u)*a,0,Math.sin(u)*b],S)}}else if(e.dach==='zelt'){const S=[0,h,0];f(A,B,S);f(B,C,S);f(C,D,S);f(D,A,S)}
 else{const r=Math.max(0,a-b),t=w>=d,F=t?[-r,h,0]:[0,h,b-a],G=t?[r,h,0]:[0,h,a-b];if(t){f(A,B,G,F);f(B,C,G);f(C,D,F,G);f(D,A,F)}else{f(A,B,F);f(B,C,G,F);f(C,D,G);f(D,A,F,G)}}
 /* Unterseite gegen Durchblick */f(D,C,B,A);const dd=new Document(),bu=dd.createBuffer(),ac=(t,a)=>dd.createAccessor().setType(t).setArray(a).setBuffer(bu),m=dd.createMaterial('dach_'+e.bild).setBaseColorTexture(dd.createTexture().setImage(fs.readFileSync(`${Q}/${e.bild}`)).setMimeType('image/jpeg'));
 return dd.createPrimitive().setMaterial(m).setIndices(ac('SCALAR',new Uint32Array(I))).setAttribute('POSITION',ac('VEC3',new Float32Array(P))).setAttribute('NORMAL',ac('VEC3',new Float32Array(N))).setAttribute('TEXCOORD_0',ac('VEC2',new Float32Array(U)))}
const mitte=(i,n)=>i===(n-1)/2||n%2===0&&(i===n/2||i===n/2-1);
function KASERNE(){const T=[],g={q:FA,ge:'cornice03_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.3,pf:'wall_pier_corner_01'};
 block(T,{...g,x:0,z:0,nx:5,nz:3,ohne:(s,i)=>s===0&&i===2,fl:[(s,i)=>s===0&&(i===0||i===4)?'wall_door_centered_large_01':'wall_window_centered_medium_01','wall_window_centered_large_01'],dach:'walm',dh:3.6});
 block(T,{...g,x:0,z:1.5,nx:1,nz:4,pf:0,ohne:(s,i,k)=>k<2&&(s===2||(s===1?i>0:s===3?i<3:0)),fl:[s=>s===0?'wall_door_recessed_large_01':'wall_standard_standard_01','wall_window_tall_large_01','wall_window_centered_large_02'],dach:'walm',dh:2.6});return T}
function RATHAUS(){const T=[],g={q:FA,ge:'cornice01_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.3,pf:'wall_pier_corner_01'},F=['wall_window_tall_large_01','wall_window_centered_large_01','wall_window_centered_large_01','wall_window_centered_medium_02'];
 block(T,{...g,x:0,z:-.5,nx:2,nz:4,ohne:s=>s!==2,fl:F,dach:'walm',dh:4});for(const a of[-1,1])block(T,{...g,x:a*6,z:0,nx:2,nz:5,ohne:(s,i)=>s===(a<0?1:3)&&(a<0?i>0&&i<5:i<4),fl:F,dach:'walm',dh:4.6});
 block(T,{...g,x:0,z:5.6,nx:2,nz:2,gs:[0,1,3,5],ohne:(s,i,k)=>k<4&&(s===2||(s===1?i>0:s===3?i<1:0)),fl:[s=>s===0?'wall_door_recessed_large_01':'wall_standard_standard_01','wall_window_tall_large_01','wall_window_tall_large_02','wall_window_centered_large_01','wall_standard_standard_01','wall_window_centered_double_01','wall_window_centered_large_02'],dach:'zelt',dh:9,ue:1});return T}
function FABRIK(){const T=[],g={q:FA,ge:'cornice02_standard_standard_01',gs:1,kr:'cornice01_standard_standard_01',kh:.15,pf:'wall_pier_corner_01'};
 block(T,{...g,x:0,z:0,nx:4,nz:3,fl:[(s,i)=>s===0&&(i===1||i===2)?'wall_door_centered_large_01':'wall_window_tall_large_01','wall_window_tall_large_02'],dach:'walm',dh:2.6,db:'corrugated_iron_02.jpg'});
 block(T,{...g,x:-7.4,z:-1.5,nx:1,nz:1,pf:0,gs:[1,3],ohne:0,fl:Array(6).fill('wall_standard_standard_01'),dach:'flach',ue:0});return T}
function HAUS(nx,nz,st,dh,db){const T=[],W=['wall_window_centered_large_01','wall_window_centered_double_02','wall_window_centered_large_03'];block(T,{q:AP,x:0,z:0,nx,nz,so:0,gs:0,kr:'crown_standard_standard_01',kh:.72,pf:0,fl:Array.from({length:st},(_,k)=>k?W[k]:(s,i,n)=>s===0&&i===0?'wall_door_centered_small_01':s===0||s===2?W[0]:'wall_window_centered_double_01'),dach:'walm',dh,db,dm:db?2.4:3,ue:.7});return T}
/* Mittelalter und Renaissance: dieselben Baukaesten mit Naturstein bzw. hellem Putz und Tonziegeln */
const FT='modular_fort_01',KLEIN='wall_window_centered_small_02',DOPP='wall_window_centered_double_02';
const turm=(T,x,z,s,sy,dh)=>{T.push(setz(FT,FT+'_tower_round',x,0,z,0,[s,sy,s]),{dach:'kegel',x,y:13.25*sy,z,w:14.6*s,d:14.6*s,h:dh,bild:'clay_roof_tiles_02.jpg',m:2.4})};
function PFALZ(){const T=[],g={q:FA,ge:'cornice01_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.3,pf:0,db:'clay_roof_tiles_02.jpg',dm:2.4};
 block(T,{...g,x:0,z:0,nx:5,nz:4,fl:[(s,i)=>s===0&&i===2?'wall_door_recessed_large_01':KLEIN,'wall_window_tall_small_01','wall_window_tall_small_02'],dach:'walm',dh:5.5});
 turm(T,-7.2,5.4,.36,1.05,5);turm(T,7.2,5.4,.36,1.05,5);turm(T,6.4,-5.6,.48,1.55,7);return T}
function WACHE(){const T=[],g={q:FA,ge:'cornice03_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.3,pf:0,db:'clay_roof_tiles_02.jpg',dm:2.4};
 block(T,{...g,x:0,z:0,nx:5,nz:3,fl:[(s,i)=>s===0&&(i===1||i===2)?'wall_door_centered_large_01':KLEIN,DOPP],dach:'walm',dh:4});turm(T,7,3.6,.36,1,4.5);return T}
function PALAZZO(){const T=[],g={q:AP,so:0,ge:'cornice_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.72,pf:0,db:'clay_roof_tiles_02.jpg',dm:2.4,ue:.8},W=['wall_window_centered_large_01','wall_window_centered_double_01','wall_window_centered_double_02','wall_window_centered_small_02'];
 block(T,{...g,x:0,z:0,nx:4,nz:4,ohne:s=>s===1||s===3,fl:[(s,i)=>s===0&&(i===1||i===2)?'wall_door_centered_large_01':W[0],W[1],W[2]],dach:'walm',dh:3.2});
 for(const a of[-1,1])block(T,{...g,x:a*7.5,z:.6,nx:1,nz:5,ohne:(s,i,k)=>k<3&&s===(a<0?1:3)&&i>0&&i<4,fl:[W[3],W[3],W[3],W[3]],dach:'walm',dh:2.8});
 block(T,{...g,x:0,z:-1,nx:2,nz:2,gs:[4],ohne:(s,i,k)=>k<4,fl:Array(6).fill(0).map((_,k)=>k===5?'wall_window_centered_large_02':'wall_window_centered_small_02'),dach:'zelt',dh:5.5});return T}
function SCHLOSSWACHE(){const T=[],g={q:AP,so:0,ge:'cornice_standard_standard_01',gs:1,kr:'crown_standard_standard_01',kh:.72,pf:0,db:'clay_roof_tiles_02.jpg',dm:2.4,ue:.8};
 block(T,{...g,x:0,z:0,nx:5,nz:3,ohne:(s,i)=>s===0&&i===2,fl:[(s,i)=>s===0&&i%4===0?'wall_door_centered_large_01':'wall_window_centered_small_01','wall_window_centered_double_02'],dach:'walm',dh:3.2});
 block(T,{...g,x:0,z:.6,nx:1,nz:4,ohne:(s,i,k)=>k<2&&(s===2||(s===1?i>0:s===3?i<3:0)),fl:[s=>s===0?'wall_door_centered_large_01':'wall_standard_standard_01','wall_window_centered_large_01','wall_window_centered_large_02'],dach:'walm',dh:2.4});return T}
const HOLZ=[.5,.34,.22],STEINW={bild:{modular_factory_facade_brick:'medieval_blocks_02.jpg',modular_factory_facade_brick_doors:'medieval_blocks_02.jpg'},ton:[[/brick/,[.8,.86,.94]],[/windows$|garage|door/,HOLZ]]},PUTZ={bild:{modular_urban_apartments_facade_plaster:'beige_wall_001.jpg'},ton:[[/trim|objects/,[2.3,2,1.6],[34,30,24]]]};
const BAU={n:16000,px:1024,fehler:.013,f:(x,y,z)=>[x,y,z]};
const L={
 pfalz:{...BAU,...STEINW,n:22000,bau:PFALZ()},wache:{...BAU,...STEINW,bau:WACHE()},palazzo:{...BAU,...PUTZ,n:26000,bau:PALAZZO()},schlosswache:{...BAU,...PUTZ,bau:SCHLOSSWACHE()},
 haus4:{...BAU,...PUTZ,n:5000,px:512,bau:HAUS(2,2,2,3.2,'clay_roof_tiles_02.jpg')},
 kaserne:{...BAU,bau:KASERNE()},rathaus:{...BAU,ff:.03,n:26000,bau:RATHAUS()},fabrik:{...BAU,bau:FABRIK()},haus5:{...BAU,n:5000,px:512,bau:HAUS(2,2,2,3)},haus6:{...BAU,n:9000,px:512,bau:HAUS(2,2,3,2.8)},
 bohrturm:{n:9500,px:512,fehler:.2,f:(x,y,z)=>[x,y,z],bau:BOHR()},
 stellung:{n:7600,px:512,fehler:.2,f:(x,y,z)=>[x,y,z],bau:STELL(),bild:{compost_bags:'hessian.jpg'}},
 gewehr:{q:'bolt_action_rifle_7_62',ohne:/scope|wrap|bullet/,n:2600,px:512,f:(x,y,z)=>[(x+.31)*6.25,(y+.02)*6.25+G,z*6.25]},
 muskete:{q:'bolt_action_rifle_7_62',ohne:/scope|wrap|bullet|_bolt_/,n:2200,px:512,f:(x,y,z)=>{if(x>-.22&&x<-.02&&y<.006)y=.006;if(x>0)x*=1.3;return[(x+.31)*6.25,(y+.02)*6.25+G,z*6.25]}},
 schwert:{q:'antique_estoc',n:1500,px:512,f:(x,y,z)=>[-z*1.3,y*.947+.12,x*.947]},
 saebel:{q:'wooden_handle_saber',n:1300,px:512,f:(x,y,z)=>[z*2.63,(y+.02)*2.63+.3,-x*2.63]},
 axt:{q:'wooden_axe_02',n:900,px:256,f:(x,y,z)=>[z*2.237,(y+.282)*2.237-.656,-x*2.237]},
 hammer:{q:'wooden_hammer_01',n:800,px:256,f:(x,y,z)=>[x*9.05,(y+.124)*9.05-.826,z*9.05]},
 drachenschild:{q:'kite_shield',n:2000,px:512,team:/body/,f:(x,y,z)=>[z*.8,(y+.05)*.62,-x*.62]},
 kanone:{q:'cannon_01',ohne:/ball/,n:7000,px:1024,f:(x,y,z)=>[x,y,z]},
 galeone:{q:'ship_pinnace',ohne:/interior/,n:17000,px:1024,fehler:.2,anteil:{hull:.2,sails:.1,rigging:.4,deck:.1,aft:.12,details:.08},f:(x,y,z)=>[x,y+2.412,z]},
 burg:{q:'modular_fort_01',n:15000,px:1024,f:(x,y,z)=>[x,y,z],teile:BURG()},
 turm:{q:'modular_fort_01',n:2600,px:512,f:(x,y,z)=>[x,y,z],teile:[['tower_round',0,0,0,1,1.25,1]]},
 mauer:{q:'modular_fort_01',n:420,px:512,f:(x,y,z)=>[x,y,z],teile:[['wall_thick_end_02',0,0,0,1,1,1]]},
 tor:{q:'modular_fort_01',n:1100,px:512,f:(x,y,z)=>[x,y,z],teile:[['wall_thin_gate_01',0,0,0,1.6,1,1]]},
 hacke:{q:'picke_dirty_01',n:900,px:256,f:(x,y,z)=>[x,y,z]},
 feuerstelle:{q:'stone_fire_pit',n:1200,px:512,f:(x,y,z)=>[x,y,z]},
 truhe:{q:'treasure_chest',n:2200,px:512,f:(x,y,z)=>[x,y,z]},
 faesser:{q:'wooden_barrels_01',nur:/barrel0/,n:1400,px:512,f:(x,y,z)=>[x,y,z]},
 weinfass:{q:'wine_barrel_01',n:1000,px:512,f:(x,y,z)=>[x,y,z]},
 steg:{q:'modular_wooden_pier',n:4000,px:512,f:(x,y,z)=>[x,y,z]},
 kiste:{q:'wooden_military_crate',n:1200,px:512,f:(x,y,z)=>[x,y,z]},
 munition:{q:'ammo_box',n:900,px:256,f:(x,y,z)=>[x,y,z]},
};
for(const name of NUR.length?NUR:Object.keys(L)){const c=L[name],s=c.bau?null:await io.read(`${Q}/${c.q}/m.gltf`),o=new Document(),buf=o.createBuffer(),sc=o.createScene(),mesh=o.createMesh(name),ms=new Map();sc.addChild(o.createNode(name).setMesh(mesh));
 const T=[];if(c.bau){const D=new Map();for(const tt of c.bau){if(tt.dach){T.push({p:dachP(tt),M:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],fest:1});continue}const[q,nm,M]=tt;if(!D.has(q))D.set(q,await io.read(`${Q}/${q}/m.gltf`));let g=0;for(const n of D.get(q).getRoot().listNodes()){const m=n.getMesh();if(!m||!(nm==='*'||n.getName()===nm||nm==='FASS'&&/barrel0/.test(n.getName())))continue;if(nm==='FASS'&&g)break;g=1;const k=n.getTranslation(),W=nm==='*'?n.getWorldMatrix():null,M2=W?M.map((_,i)=>{const r=i%4,cc=i>>2;let s=0;for(let j=0;j<4;j++)s+=(j<3||r<3?(r===3?(j===3?1:0):M[j*4+r]):M[15])*W[cc*4+j];return s}):M;for(const p of m.listPrimitives())T.push({p,M:M2})}if(!g)console.log('fehlt',q,nm)}}else s.getRoot().listScenes()[0].traverse(n=>{const m=n.getMesh();if(!m||(c.ohne&&c.ohne.test(n.getName()))||(c.nur&&!c.nur.test(n.getName())))return;if(c.teile){const kurz=n.getName().replace(/^modular_fort_01_/,'');for(const[nm,x,z,ry,sx,sy,sz]of c.teile)if(nm===kurz){const mi=[9e9,9e9],ma=[-9e9,-9e9];for(const p of m.listPrimitives()){const q=p.getAttribute('POSITION'),a=q.getMinNormalized([]),b=q.getMaxNormalized([]);[0,2].forEach((k,i)=>{mi[i]=Math.min(mi[i],a[k]);ma[i]=Math.max(ma[i],b[k])})}const X=(mi[0]+ma[0])/2,Z=(mi[1]+ma[1])/2,w=ry*Math.PI/180,C=Math.cos(w),I=Math.sin(w);/* erst Mitte, dann skalieren, drehen, verschieben */const M=[C*sx,0,-I*sx,0,0,sy,0,0,I*sz,0,C*sz,0,x-(C*sx*X+I*sz*Z),0,z-(-I*sx*X+C*sz*Z),1];for(const p of m.listPrimitives())T.push({p,M})}return}const M=n.getSkin()?[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]:n.getWorldMatrix();for(const p of m.listPrimitives())T.push({p,M,team:c.team&&c.team.test(n.getName())})});
 const sum=T.reduce((a,t)=>a+t.p.getIndices().getCount()/3,0);let ntri=0;const by=new Map();
 for(const t of T){const mt=t.p.getMaterial(),k=mt.getName()+(t.team?'|t':'');(by.get(k)||by.set(k,{mt,team:t.team,P:[],N:[],U:[],I:[]}).get(k));const e=by.get(k),b0=e.P.length/3,P=t.p.getAttribute('POSITION'),N=t.p.getAttribute('NORMAL'),U=t.p.getAttribute('TEXCOORD_0'),v=[],M=t.M;
  const w=(x,y,z,q)=>[M[0]*x+M[4]*y+M[8]*z+(q?M[12]:0),M[1]*x+M[5]*y+M[9]*z+(q?M[13]:0),M[2]*x+M[6]*y+M[10]*z+(q?M[14]:0)];
  const A=[];for(let i=0;i<P.getCount();i++){P.getElement(i,v);const a=w(v[0],v[1],v[2],1);A.push(...a)}
  const at=[];for(let i=0;i<P.getCount();i++){N.getElement(i,v);U.getElement(i,v.u=v.u||[]);const n=w(v[0],v[1],v[2],0);at.push(...n,v.u[0],v.u[1])}
  let I=new Uint32Array(t.p.getIndices().getArray());if(c.bau&&/glass/.test(mt.getName())){/* Scheibe = ein Rechteck je Fenster */const a=P.getMin([]),b=P.getMax([]),zz=(a[2]+b[2])/2,m=A.length/3;for(const[x,y]of[[a[0],a[1]],[b[0],a[1]],[b[0],b[1]],[a[0],b[1]]]){A.push(...w(x,y,zz,1));at.push(...w(0,0,1,0),.5,.5)}I=new Uint32Array([m,m+1,m+2,m,m+2,m+3])}const an=c.anteil&&Object.entries(c.anteil).find(([k])=>mt.getName().includes(k)),z=Math.floor(an?c.n*an[1]:c.n*I.length/3/sum)*3;if(z<I.length&&!t.fest&&I.length>6)I=MeshoptSimplifier.simplifyWithAttributes(I,new Float32Array(A),3,new Float32Array(at),5,/windows|trim|objects/.test(mt.getName())&&c.bau?[.02,.02,.02,.02,.02]:[.2,.2,.2,.5,.5],null,z,/glass/.test(mt.getName())?.25:/windows/.test(mt.getName())&&c.bau?c.ff||.02:c.fehler||.05,c.bau?['Prune','Permissive']:['Prune'])[0];if(c.log)console.log(mt.getName(),t.p.getIndices().getCount()/3,'->',I.length/3,'Ziel',z/3);
  /* nur benutzte Eckpunkte; Normale ueber die Abbildung f (kleiner Schritt) */
  const map=new Map();for(const i of I){let j=map.get(i);if(j===undefined){j=e.P.length/3;map.set(i,j);const x=A[i*3],y=A[i*3+1],zz=A[i*3+2],n=at.slice(i*5,i*5+3),p=c.f(x,y,zz),h=1e-3,q=c.f(x+n[0]*h,y+n[1]*h,zz+n[2]*h),d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1;e.P.push(...p);e.N.push(d[0]/l,d[1]/l,d[2]/l);e.U.push(at[i*5+3],at[i*5+4])}e.I.push(j)}}
 for(const[k,e]of by){const px=!c.bau?c.px:/glass/.test(k)?8:/garage|doors/.test(k)?256:/windows|trim|objects/.test(k)?512:c.px,gl=/glass/.test(k)&&c.bau;const tx=e.mt.getBaseColorTexture(),arm=e.mt.getMetallicRoughnessTexture();const ers=c.bild&&c.bild[e.mt.getName()];let im=sharp(ers?`${Q}/${ers}`:Buffer.from(tx.getImage())).resize(px,px);const glas=/glass/.test(e.mt.getName());if(c.bau&&/^dach_/.test(e.mt.getName()))im=im.linear(/slates/.test(e.mt.getName())?[.42,.46,.54]:/clay/.test(e.mt.getName())?[.85,.8,.78]:[.6,.6,.62],[0,0,0]);if(c.bau&&!c.ton&&/trim/.test(e.mt.getName()))im=im.linear([1.75,1.65,1.5],[14,12,8])/* Gesimse: heller Sandstein */;const to=c.ton&&!glas&&c.ton.find(([q])=>q.test(e.mt.getName()));if(to)im=im.linear(to[1],to[2]||[0,0,0]);if(glas)im=sharp({create:{width:px,height:px,channels:3,background:'#34434f'}}).jpeg();const al=!glas&&e.mt.getAlphaMode()!=='OPAQUE';let A=null;if(al)A=await sharp(Buffer.from(tx.getImage())).resize(px,px).ensureAlpha().extractChannel(3).raw().toBuffer();im=im.removeAlpha();
  if(arm&&!glas){const ao=await sharp(Buffer.from(arm.getImage())).resize(px,px).extractChannel(0).linear(.6,102).toColourspace('b-w').raw().toBuffer(),r=await im.raw().toBuffer();for(let i=0;i<ao.length;i++)for(let a=0;a<3;a++)r[i*3+a]=Math.min(255,r[i*3+a]*ao[i]/255*1.25);
   if(e.team)for(let i=0;i<ao.length;i++){const g=Math.min(255,(r[i*3]*.3+r[i*3+1]*.55+r[i*3+2]*.15)*1.9);r[i*3]=r[i*3+1]=r[i*3+2]=g}im=sharp(r,{raw:{width:px,height:px,channels:3}})}
  const t=o.createTexture(k).setImage(A?await im.joinChannel(A,{raw:{width:px,height:px,channels:1}}).png({palette:true}).toBuffer():await im.jpeg({quality:86}).toBuffer()).setMimeType(A?'image/png':'image/jpeg'),m=o.createMaterial(e.team?'skin_team':/sail/.test(k)?'skin_segel':'skin_foto').setBaseColorTexture(t).setMetallicFactor(gl?.55:0).setRoughnessFactor(gl?.12:c.bau?.9:.6);if(A)m.setAlphaMode('MASK').setAlphaCutoff(.4);if(e.mt.getDoubleSided())m.setDoubleSided(true);
  mesh.addPrimitive(o.createPrimitive().setMaterial(m).setIndices(o.createAccessor().setType('SCALAR').setArray(new Uint16Array(e.I)).setBuffer(buf)).setAttribute('POSITION',o.createAccessor().setType('VEC3').setArray(new Float32Array(e.P)).setBuffer(buf)).setAttribute('NORMAL',o.createAccessor().setType('VEC3').setArray(new Float32Array(e.N)).setBuffer(buf)).setAttribute('TEXCOORD_0',o.createAccessor().setType('VEC2').setArray(new Float32Array(e.U)).setBuffer(buf)));ntri+=e.I.length/3}
 await io.write(`${Z}/${name}.glb`,o);console.log(name,Math.round(sum),'->',ntri,Math.round(fs.statSync(`${Z}/${name}.glb`).size/1024)+' KB')}
