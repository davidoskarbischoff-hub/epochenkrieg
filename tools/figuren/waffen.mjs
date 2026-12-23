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
const L={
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
for(const name of NUR.length?NUR:Object.keys(L)){const c=L[name],s=await io.read(`${Q}/${c.q}/m.gltf`),o=new Document(),buf=o.createBuffer(),sc=o.createScene(),mesh=o.createMesh(name),ms=new Map();sc.addChild(o.createNode(name).setMesh(mesh));
 const T=[];s.getRoot().listScenes()[0].traverse(n=>{const m=n.getMesh();if(!m||(c.ohne&&c.ohne.test(n.getName()))||(c.nur&&!c.nur.test(n.getName())))return;if(c.teile){const kurz=n.getName().replace(/^modular_fort_01_/,'');for(const[nm,x,z,ry,sx,sy,sz]of c.teile)if(nm===kurz){const mi=[9e9,9e9],ma=[-9e9,-9e9];for(const p of m.listPrimitives()){const q=p.getAttribute('POSITION'),a=q.getMinNormalized([]),b=q.getMaxNormalized([]);[0,2].forEach((k,i)=>{mi[i]=Math.min(mi[i],a[k]);ma[i]=Math.max(ma[i],b[k])})}const X=(mi[0]+ma[0])/2,Z=(mi[1]+ma[1])/2,w=ry*Math.PI/180,C=Math.cos(w),I=Math.sin(w);/* erst Mitte, dann skalieren, drehen, verschieben */const M=[C*sx,0,-I*sx,0,0,sy,0,0,I*sz,0,C*sz,0,x-(C*sx*X+I*sz*Z),0,z-(-I*sx*X+C*sz*Z),1];for(const p of m.listPrimitives())T.push({p,M})}return}const M=n.getSkin()?[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]:n.getWorldMatrix();for(const p of m.listPrimitives())T.push({p,M,team:c.team&&c.team.test(n.getName())})});
 const sum=T.reduce((a,t)=>a+t.p.getIndices().getCount()/3,0);let ntri=0;const by=new Map();
 for(const t of T){const mt=t.p.getMaterial(),k=mt.getName()+(t.team?'|t':'');(by.get(k)||by.set(k,{mt,team:t.team,P:[],N:[],U:[],I:[]}).get(k));const e=by.get(k),b0=e.P.length/3,P=t.p.getAttribute('POSITION'),N=t.p.getAttribute('NORMAL'),U=t.p.getAttribute('TEXCOORD_0'),v=[],M=t.M;
  const w=(x,y,z,q)=>[M[0]*x+M[4]*y+M[8]*z+(q?M[12]:0),M[1]*x+M[5]*y+M[9]*z+(q?M[13]:0),M[2]*x+M[6]*y+M[10]*z+(q?M[14]:0)];
  const A=[];for(let i=0;i<P.getCount();i++){P.getElement(i,v);const a=w(v[0],v[1],v[2],1);A.push(...a)}
  const at=[];for(let i=0;i<P.getCount();i++){N.getElement(i,v);U.getElement(i,v.u=v.u||[]);const n=w(v[0],v[1],v[2],0);at.push(...n,v.u[0],v.u[1])}
  let I=new Uint32Array(t.p.getIndices().getArray());const an=c.anteil&&Object.entries(c.anteil).find(([k])=>mt.getName().includes(k)),z=Math.floor(an?c.n*an[1]:c.n*I.length/3/sum)*3;if(z<I.length)I=MeshoptSimplifier.simplifyWithAttributes(I,new Float32Array(A),3,new Float32Array(at),5,[.2,.2,.2,.5,.5],null,z,c.fehler||.05,['Prune'])[0];if(c.log)console.log(mt.getName(),t.p.getIndices().getCount()/3,'->',I.length/3,'Ziel',z/3);
  /* nur benutzte Eckpunkte; Normale ueber die Abbildung f (kleiner Schritt) */
  const map=new Map();for(const i of I){let j=map.get(i);if(j===undefined){j=e.P.length/3;map.set(i,j);const x=A[i*3],y=A[i*3+1],zz=A[i*3+2],n=at.slice(i*5,i*5+3),p=c.f(x,y,zz),h=1e-3,q=c.f(x+n[0]*h,y+n[1]*h,zz+n[2]*h),d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=Math.hypot(...d)||1;e.P.push(...p);e.N.push(d[0]/l,d[1]/l,d[2]/l);e.U.push(at[i*5+3],at[i*5+4])}e.I.push(j)}}
 for(const[k,e]of by){const tx=e.mt.getBaseColorTexture(),arm=e.mt.getMetallicRoughnessTexture();let im=sharp(Buffer.from(tx.getImage())).resize(c.px,c.px);const al=e.mt.getAlphaMode()!=='OPAQUE';let A=null;if(al)A=await sharp(Buffer.from(tx.getImage())).resize(c.px,c.px).ensureAlpha().extractChannel(3).raw().toBuffer();im=im.removeAlpha();
  if(arm){const ao=await sharp(Buffer.from(arm.getImage())).resize(c.px,c.px).extractChannel(0).linear(.6,102).toColourspace('b-w').raw().toBuffer(),r=await im.raw().toBuffer();for(let i=0;i<ao.length;i++)for(let a=0;a<3;a++)r[i*3+a]=Math.min(255,r[i*3+a]*ao[i]/255*1.25);
   if(e.team)for(let i=0;i<ao.length;i++){const g=Math.min(255,(r[i*3]*.3+r[i*3+1]*.55+r[i*3+2]*.15)*1.9);r[i*3]=r[i*3+1]=r[i*3+2]=g}im=sharp(r,{raw:{width:c.px,height:c.px,channels:3}})}
  const t=o.createTexture(k).setImage(A?await im.joinChannel(A,{raw:{width:c.px,height:c.px,channels:1}}).png({palette:true}).toBuffer():await im.jpeg({quality:86}).toBuffer()).setMimeType(A?'image/png':'image/jpeg'),m=o.createMaterial(e.team?'skin_team':/sail/.test(k)?'skin_segel':'skin_foto').setBaseColorTexture(t).setMetallicFactor(0).setRoughnessFactor(.6);if(A)m.setAlphaMode('MASK').setAlphaCutoff(.4);if(e.mt.getDoubleSided())m.setDoubleSided(true);
  mesh.addPrimitive(o.createPrimitive().setMaterial(m).setIndices(o.createAccessor().setType('SCALAR').setArray(new Uint16Array(e.I)).setBuffer(buf)).setAttribute('POSITION',o.createAccessor().setType('VEC3').setArray(new Float32Array(e.P)).setBuffer(buf)).setAttribute('NORMAL',o.createAccessor().setType('VEC3').setArray(new Float32Array(e.N)).setBuffer(buf)).setAttribute('TEXCOORD_0',o.createAccessor().setType('VEC2').setArray(new Float32Array(e.U)).setBuffer(buf)));ntri+=e.I.length/3}
 await io.write(`${Z}/${name}.glb`,o);console.log(name,Math.round(sum),'->',ntri,Math.round(fs.statSync(`${Z}/${name}.glb`).size/1024)+' KB')}
