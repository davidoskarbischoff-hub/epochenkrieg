/* Epochenkrieg – Oberflächen (SURF): fotografierte Stoffe (Holz, Bretter, Stroh, Ziegel, Schindeln, Stein, Putz, Leinen, Leder, Metall …) für Häuser, Schiffe, Fahrzeuge und Figuren.
   Beim Verschmelzen (gltfmodels.js: mergeStatic/mergeSkin) bekommt jeder Eckpunkt eine Stoff-Nummer (Attribut aL), abgeleitet aus Materialname und Farbe. Ein Zusatz im Shader
   legt den Stoff von allen Seiten auf (triplanar), multipliziert ihn auf die Farbe des Modells und setzt Relief, Glanz und Metall. Dazu Schmutz am Sockel, Schnee auf Dächern, Nässe bei Regen. */
'use strict';
const SURF=(()=>{
  const MEAN=[[0.1508, 0.1265, 0.0994], [0.12, 0.0736, 0.0439], [0.0942, 0.0848, 0.0718], [0.3095, 0.086, 0.0266], [0.2925, 0.2496, 0.1908], [0.0765, 0.0557, 0.0311], [0.1532, 0.098, 0.0816], [0.1693, 0.1023, 0.045], [0.2848, 0.4078, 0.6133], [0.0828, 0.0271, 0.0054], [0.4143, 0.2872, 0.1335], [0.1072, 0.0826, 0.061], [0.2311, 0.1443, 0.0829], [0.2762, 0.2281, 0.1512], [0.8151, 0.6512, 0.5032], [0.0899, 0.0669, 0.0485]];
  /* Nummer = Reihenfolge im Bogen images/stoffe (4×4) + 1; 17 Haut/Haar, 18 Farbe/Lack: ohne Bild */
  const ID={wood:1,planks:2,thatch:3,tiles:4,shingle:5,stone:6,brick:7,plaster:8,linen:9,leather:10,metal:11,concrete:12,rock:13,rubble:14,fur:15,armor:16,skin:17,paint:18,eisenerz:19,golderz:20,tarn:21,tuch:22,wteam:25};
  /*          –  wood plank thatc tiles shing stone brick plast linen leath metal concr rock rubbl fur  armor skin paint */
  const TILE=[1, 2.6, 3.2,  2.4,  3.4,  3.2,  3.6,  2.6,  4,    .9,   .8,   2.4,  4,5, 4,    1.1, 3,    1,   1];
  const ROUGH=[1,.86, .82,  .96,  .78,  .88,  .92,  .9,   .95,  .95,  .62,  .4,   .9,.88,  .93,  .97, .6,   .62, .66];
  const METAL=[0,0,   0,    0,    0,    0,    0,    0,    0,    0,    0,    .75,  0,0,  0,    0,   .3,   0,   0];
  const BUMP=[0, .09, .10,  .16,  .22,  .16,  .22,  .10,  .05,  .018, .012, .015, .03,.3, .24,  .05, .02,  0,   0];
  const STR=[0,  .85, .9,   1,    .85,  .9,   .95,  .8,   .7,   .55,  .5,   .22,  .8,.9,  .9,   .7,  .4,   0,   0];
  /* Farbton-Angleichung: [r,g,b, Anteil] – zieht die bunten Modellfarben zu natürlichen Tönen (Terrakotta statt Rosa, warmer Stein statt Blaugrau); Helligkeit bleibt */
  const NAT={wood:[1.36,.92,.56,.3],planks:[1.34,.92,.58,.35],thatch:[1.3,.98,.5,.4],tiles:[1.95,.7,.34,.72,.74],shingle:[1.02,1,.96,.72,.85],stone:[1.09,.99,.86,.82,.92],rubble:[1.1,.99,.85,.75],brick:[1.7,.76,.55,.6,.8],plaster:[1.1,.99,.82,.6,.95],concrete:[1.04,1,.93,.8,.85],rock:[1.08,.99,.87,.7],metal:[1,1,1,.35],armor:[1,1,1,0]};
  /* Kacheln der Kleidung im Waffen-Bogen (tools/figuren/kleider_atlas.py): Block x,y,Breite,Höhe in Bildpunkten (Rand 8), Rauheit, Maske (Deckkraft = Färbung statt Metall).
     Eckpunkte wählen sie über uv.y = 2 + Nummer·64 + Wiederholung; bei Masken steht in uv.x/64 die Helligkeit der Farbe (0..31) */
  const KAC=[[0,1792,256,256,0.95,0],[256,1792,256,256,0.9,0],[512,1792,256,256,0.92,0],[768,1792,256,256,0.62,0],[0,2048,256,256,0.6,0],[256,2048,256,256,0.95,0],[512,2048,256,256,0.62,0],[768,2048,256,256,0.5,0],[0,2304,256,256,0.45,0],[256,2304,256,256,0.35,0],[512,2304,256,256,0.9,0],[768,2304,256,256,0.6,1],[0,2560,256,256,0.95,1],[256,2560,256,256,0.9,1],[512,2560,256,256,0.85,0],[768,2560,256,256,0.58,0],[0,2816,256,256,0.56,0],[256,2816,256,256,0.56,0],[512,2816,256,256,0.56,0],[768,2816,256,256,0.56,0],[0,3072,256,256,0.56,0],[256,3072,256,256,0.56,0],[512,3072,256,256,0.56,0],[768,3072,256,256,0.56,0],[0,3328,64,256,0.85,1],[128,3328,128,128,0.88,1],[128,3456,128,128,0.85,1],[256,3328,128,128,0.85,1],[256,3456,128,128,0.58,0],[384,3328,128,128,0.56,0],[384,3456,128,128,0.1,0],[512,3328,256,64,0.7,1],[512,3392,256,64,0.75,1],[512,3456,256,64,0.75,1],[512,3520,256,64,0.8,1]];
  const T={ready:false},U={uKT:{value:KAC.map(k=>new THREE.Vector4(...k))},uKR:{value:KAC.map(k=>new THREE.Vector2(k[4],k[5]))},uSN:{value:TILE.map((_,i)=>{const k=Object.keys(ID).find(k=>ID[k]===i),n=NAT[k]||[1,1,1,0],b=n[4]||1;return new THREE.Vector4(n[0]*b,n[1]*b,n[2]*b,n[3])})},uSA:{value:null},uSP:{value:TILE.map((t,i)=>new THREE.Vector4(1/t,ROUGH[i],METAL[i],BUMP[i]))},uSQ:{value:TILE.map((_,i)=>{const m=MEAN[i-1]||[1,1,1];return new THREE.Vector4(1/m[0],1/m[1],1/m[2],STR[i])})},uSnowR:{value:0},uSOn:{value:0},uWetS:{value:0}};
  function load(){if(T.wait)return T.wait;
    const img=u=>new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src=u});
    const d0=new THREE.DataArrayTexture(new Uint8Array([255,255,255,128]),1,1,1);d0.needsUpdate=true;U.uSA.value=d0;
    return T.wait=Promise.all([img('images/stoffe/farbe.jpg'),img('images/stoffe/hoehe.jpg')]).then(([a,b])=>{
      const N=a.width/4,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d',{willReadFrequently:true}),D=new Uint8Array(N*N*4*16);
      for(let l=0;l<16;l++){const sx=(l%4)*N,sy=(l>>2)*N,o=l*N*N*4;x.drawImage(a,sx,sy,N,N,0,0,N,N);const p=x.getImageData(0,0,N,N).data;D.set(p,o);x.drawImage(b,sx,sy,N,N,0,0,N,N);const h=x.getImageData(0,0,N,N).data;for(let i=0;i<N*N;i++)D[o+i*4+3]=h[i*4]}
      const t=new THREE.DataArrayTexture(D,N,N,16);t.format=THREE.RGBAFormat;t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;
      U.uSA.value=t;U.uSOn.value=1;T.ready=true}).catch(e=>console.warn('Stoffe',e))}
  /* ---- Zuordnung ---- */
  const px=new Map();
  function pixels(im){if(px.has(im))return px.get(im);let r=null;try{const w=Math.min(256,im.width),h=Math.min(256,im.height),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingEnabled=false;x.drawImage(im,0,0,w,h);r={w,h,d:x.getImageData(0,0,w,h).data}}catch(_){}px.set(im,r);return r}
  const s1=v=>v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055;
  function hsv(r,g,b){r=s1(r);g=s1(g);b=s1(b);const M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m;let h=0;if(d>1e-4){h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,M>0?d/M:0,M]}
  /* n = Materialname, c = [h,s,v], ny = mittlere Steigung (1 = liegend), ctx = 'bld'|'unit'|'human'|'animal'|'veh', ep = Zeitalter, thin = Balken? */
  function kind(n,c,ny,ctx,ep,thin,nv){const[h,s,v]=c;n=n||'';
    if(/^Main\b/.test(n)&&ctx==='bld'&&nv<300)return ID.linen; /* Banner und Fähnchen der Quaternius-Gebäude: Stoff statt Ziegel */
    if(/^Stump/.test(n))return ID.wood; /* Baumstumpf-Scan */
    if(/^waffe/.test(n))return /team/.test(n)?ID.wteam:ID.skin; /* Waffenkammer: eigenes Bild; Deckkraft = 1 − .6 × Metall, bei waffe_team 1 − .6 × Teamfarbe */
    if(/^skin_team/.test(n))return ID.tuch; /* Hemd in Teamfarbe: Leinen mit Falten */
    if(/skin|hair|eye|brow|moust|nose|muzzle|face|bone|berry|fire|snow|glass|window|water|leaves|bark/i.test(n))return ID.skin;
    if(ctx==='animal')return /hoov|horn|tooth|claw/i.test(n)?ID.paint:ID.fur;
    if(/metal|steel|iron|gold|silver|swat/i.test(n)&&!/swat/i.test(n))return ID.metal;
    if(ctx==='human'){if(/wood/i.test(n))return ID.wood;if(/leather|brown|belt|boot|black/i.test(n)||(h>12&&h<42&&s>.35&&v<.5))return ID.leather;if(h>12&&h<38&&s>.18&&s<.58&&v>.62&&/map/i.test(n))return ID.skin;return ID.linen}
    if(ctx==='luft')return v<.16||/glass|wheel|tire|gun|engine|metal/i.test(n)?ID.armor:ID.linen;/* Flugzeuge: bespannte Flächen */
    if(ctx==='veh'||ctx==='schiff')return /wood/i.test(n)?ID.wood:/fabric|sail/i.test(n)?ID.linen:ctx==='veh'&&!/wheel|tire|track/i.test(n)?ID.tarn:ID.armor;/* Landfahrzeuge: Tarnanstrich */
    if(/fabric|cloth|sail|team|farbe|net|string|flag|bag/i.test(n))return ID.linen;if(/leather/i.test(n))return ID.leather;if(/hay|straw|wheat/i.test(n))return ID.thatch;if(/dirt/i.test(n))return ID.plaster;
    if(/wood|log|plank/i.test(n))return thin?ID.wood:ID.planks;
    const roof=ny>.3&&ny<.93;
    if(/roof/i.test(n))return h<24&&s>.35?ID.tiles:s<.2?ID.shingle:ep<3?ID.thatch:ID.shingle;
    if(ctx==='rock')return ID.rock;if(ctx==='eisen')return ID.eisenerz;if(ctx==='gold')return ID.golderz;if(/rock/i.test(n))return ID.rock;if(/stone/i.test(n))return h<22&&s>.35?ID.brick:thin?ID.plaster:ep<3?ID.rubble:ID.stone;
    if(/wall/i.test(n))return ID.plaster;
    /* nach Farbe */
    if(ctx==='bld'&&h>70&&h<175&&s>.22)return ID.fur; /* Büsche und Bäumchen am Gebäude: Laub statt Mauerwerk */
    if(ctx==='unit'&&s>.45&&(h<12||h>75))return ID.linen;
    if(s<.16)return v>.72?ID.plaster:v<.22?ID.metal:ep>=6?ID.concrete:ep<2?ID.rubble:ID.stone;
    if(h<17||h>345)return s>.42&&v>.2?(roof?ID.tiles:ID.brick):ID.planks;
    if(h<46){if(v<.68||s>.62)return roof&&!thin&&s>.45&&v>.6?ID.thatch:thin?ID.wood:ID.planks;return ID.plaster}
    if(h<66)return roof?ID.thatch:ID.plaster;
    return roof?ID.shingle:ID.paint}
  /* Attribut aL = (Stoff, Faserrichtung 0..3 + Zufallsversatz, Massstab [0 = aus der Modellmatrix]). parts: [{o,n,name,img}] = Eckpunkt-Bereiche je Ausgangsteil */
  function attr(g,parts,ctx,ep,scale,mc){const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.color?g.attributes.color.array:(()=>{const a=new Float32Array(g.attributes.position.count*3);for(let i=0;i<a.length;i+=3){a[i]=mc.r;a[i+1]=mc.g;a[i+2]=mc.b}return a})(),UV=g.attributes.uv&&g.attributes.uv.array,I=g.index?g.index.array:Uint32Array.from({length:g.attributes.position.count},(_,i)=>i),nv=P.length/3,A=new Float32Array(nv*3);
    /* zusammenhängende Teile finden (Balken, Bretter, Dachflächen): Eckpunkte gleicher Lage gehören zusammen */
    const par=new Int32Array(nv);for(let i=0;i<nv;i++)par[i]=i;const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i]}return i},uni=(a,b)=>{a=find(a);b=find(b);if(a!==b)par[b]=a};
    let mn=1e9,mx=-1e9;for(let i=0;i<P.length;i++){if(P[i]<mn)mn=P[i];if(P[i]>mx)mx=P[i]}const q=4000/Math.max(1e-6,mx-mn);
    let pi=0;const pOf=new Uint16Array(nv);for(const p of parts){pOf.fill(pi,p.o,p.o+p.n);pi++}
    if(ctx!=='human'&&ctx!=='animal'){const M=new Map();for(let i=0;i<nv;i++){const k=Math.round((P[i*3]-mn)*q)+','+Math.round((P[i*3+1]-mn)*q)+','+Math.round((P[i*3+2]-mn)*q)+','+pOf[i]+(UV&&parts[pOf[i]].img?','+Math.round(UV[i*2]*40)+','+Math.round(UV[i*2+1]*40):'');const j=M.get(k);if(j===undefined)M.set(k,i);else uni(j,i)}}
    for(let t=0;t<I.length;t+=3){uni(I[t],I[t+1]);uni(I[t],I[t+2])}
    const B=new Map();for(let i=0;i<nv;i++){const r=find(i);let b=B.get(r);if(!b)B.set(r,b={a:[1e9,1e9,1e9,-1e9,-1e9,-1e9],c:[0,0,0],n:0,ny:0,p:pOf[i],i});b.n++;b.ny+=Math.abs(N[i*3+1]);const im=parts[b.p].img;let tx=1,ty=1,tz=1;
      if(im&&UV){const w=im.w,h=im.h,u=((UV[i*2]%1)+1)%1,v=((UV[i*2+1]%1)+1)%1,o=(Math.min(h-1,(v*h)|0)*w+Math.min(w-1,(u*w)|0))*4,l=z=>Math.pow(z/255,2.2);tx=l(im.d[o]);ty=l(im.d[o+1]);tz=l(im.d[o+2])}
      b.c[0]+=C[i*3]*tx;b.c[1]+=C[i*3+1]*ty;b.c[2]+=C[i*3+2]*tz;for(let k=0;k<3;k++){const z=P[i*3+k];if(z<b.a[k])b.a[k]=z;if(z>b.a[k+3])b.a[k+3]=z}}
    for(const b of B.values()){const e=[0,1,2].map(k=>b.a[k+3]-b.a[k]),s=e.slice().sort((x,y)=>y-x),long=e.indexOf(s[0]),thin=s[1]<s[0]*.36;
      b.l=parts[b.p].glas||kind(parts[b.p].name,hsv(b.c[0]/b.n,b.c[1]/b.n,b.c[2]/b.n),b.ny/b.n,ctx,ep,thin,parts[b.p].n);
      const roof=b.l===ID.tiles||b.l===ID.thatch||b.l===ID.shingle,wall=b.l===ID.planks&&e[1]>s[0]*.3&&s[2]<s[0]*.5;b.ax=roof?3:b.l===ID.wood||b.l===ID.planks?(wall?1:long):1;b.r=((b.i*7919)%97)/100}
    for(let i=0;i<nv;i++){const b=B.get(find(i));A[i*3]=b.l;A[i*3+1]=b.ax+b.r;A[i*3+2]=scale||0}
    g.setAttribute('aL',new THREE.BufferAttribute(A,3));return B}
  /* ---- Shader ---- */
  const VH='\nattribute vec3 aL;varying vec3 vSp;varying vec3 vSn;varying float vSy;flat varying vec3 vSl;flat varying vec2 vSb;\n';
  const VB='\nfloat sS=aL.z>0.0?aL.z:length(modelMatrix[0].xyz);vSp=position*sS;vSn=normal;vSl=aL;vSb=modelMatrix[3].xz;vec3 sN=mat3(modelMatrix)*normal;vSy=aL.z>0.0?-1.0:sN.y/max(length(sN),1e-6);\n';
  const FH=`
uniform highp sampler2DArray uSA;uniform vec4 uKT[KACN];uniform vec2 uKR[KACN];float kN=-1.0;vec3 kQ=vec3(0.0);vec2 kS=vec2(1.0);uniform vec4 uSP[19];uniform vec4 uSQ[19];uniform vec4 uSN[19];uniform float uSnowR;uniform float uSOn;uniform float uWetS;
float sMe=0.0;float sOre=0.0;float sGl=0.0;float sCam=0.0;float sFa=0.0;float sVn=0.0;varying vec3 vSp;varying vec3 vSn;varying float vSy;flat varying vec3 vSl;flat varying vec2 vSb;float sH=0.0;float sSn=0.0;int sL=0;
float sHash(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float sNs(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(sHash(i),sHash(i+vec3(1,0,0)),f.x),mix(sHash(i+vec3(0,1,0)),sHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(sHash(i+vec3(0,0,1)),sHash(i+vec3(1,0,1)),f.x),mix(sHash(i+vec3(0,1,1)),sHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 surfC(vec3 col,float al){sL=int(vSl.x+.5);if(sL==25)sL=17;if(sL==17)sMe=clamp((1.0-al)/.6,0.0,1.0);if(sL>=23){sGl=float(sL-22);sL=0;}if(sL==21){sCam=1.0;sL=16;}if(sL==22){sFa=1.0;sL=9;}if(sL>18){sOre=float(sL-18);sL=13;}if(sL<=0||uSOn<.5)return col;{vec4 T=uSN[sL];col=mix(col,dot(col,vec3(.3,.55,.15))*T.rgb,T.a);}
 vec3 p=vSp,n=vSn/max(length(vSn),1e-5),an=abs(n);float ax=floor(vSl.y),rn=fract(vSl.y);
 if(sL<=16){vec4 S=uSP[sL];vec3 w=pow(an,vec3(6.0));w/=max(w.x+w.y+w.z,1e-5);
  vec2 ux=ax==2.0?p.yz:p.zy,uz=ax==0.0?p.yx:p.xy,uy=ax==0.0||(ax==3.0&&an.x>an.z)?p.zx:p.xz;
  if(sL==2){ux=ux.yx;uy=uy.yx;uz=uz.yx;}
  vec2 of=rn*vec2(5.3,3.7);ux=ux*S.x+of;uy=uy*S.x+of;uz=uz*S.x+of;vec2 dxx=dFdx(ux),dxy=dFdy(ux),dyx=dFdx(uy),dyy=dFdy(uy),dzx=dFdx(uz),dzy=dFdy(uz);float ly=float(sL-1);
  vec4 t=vec4(0.0);if(w.x>.04)t+=textureGrad(uSA,vec3(ux,ly),dxx,dxy)*w.x;if(w.y>.04)t+=textureGrad(uSA,vec3(uy,ly),dyx,dyy)*w.y;if(w.z>.04)t+=textureGrad(uSA,vec3(uz,ly),dzx,dzy)*w.z;t/=dot(w,step(vec3(.04),w));
  vec4 Q=uSQ[sL];sH=t.a;vec3 r=min(t.rgb*Q.rgb,vec3(2.4));if(sL==9||sL==10)r=vec3(dot(r,vec3(.3333)));if(sFa>.5){r=mix(vec3(1.0),r,.3);sH=.5;}if(sL==15){/* kurzes Fell: feine Strähnen entlang des Körpers, grosse weiche Flecken */float fw=max(length(dFdx(p)),length(dFdy(p))),fk=1.0-smoothstep(.02,.09,fw),hr=sNs(vec3(p.x*7.0,p.y*30.0,p.z*30.0))*.6+sNs(vec3(p.x*13.0+5.0,p.y*61.0,p.z*61.0))*.4;r=vec3(1.02+(hr-.5)*.42*fk+(sNs(p*1.6+9.0)-.5)*.22);sH=.5+(hr-.5)*.3*fk;}col*=mix(vec3(1.0),r*(sL==15?1.0:.78+.4*t.a),Q.a);
  if(sL==11||sL==16){float rs=smoothstep(.62,.8,sNs(p*1.7)*.6+t.a*.1+.3*sNs(p*6.0));col=mix(col,vec3(.16,.07,.03),rs*.35);}
  if(sL==16){/* Fahrzeuge: Tarnflecken, Ölspuren, Staub in den Fugen, blanke Kanten */float lm=dot(col,vec3(.3,.55,.15)),fw=max(length(dFdx(p)),length(dFdy(p)));
   if(sCam>.5&&lm>.035){float a=sNs(p*1.25+4.0)*.72+sNs(p*3.1)*.28,b=sNs(p*1.05+31.0)*.72+sNs(p*2.7+9.0)*.28;col=mix(col,lm*vec3(.62,.86,.42),smoothstep(.535,.56,a)*.85);col=mix(col,lm*vec3(1.5,1.02,.52)*.62,smoothstep(.575,.6,b)*.8);}
   float ol=smoothstep(.55,.85,sNs(vec3(p.x*5.0,p.y*1.1,p.z*5.0)));col*=1.0-.3*ol;col=mix(col,vec3(.33,.27,.18),.28*smoothstep(.45,.8,sNs(p*2.2+17.0)));
   float ch=smoothstep(.77,.82,sNs(p*11.0)*.62+sNs(p*2.9+5.0)*.38)*(1.0-smoothstep(.04,.12,fw));col=mix(col,vec3(.42,.41,.39),ch*.7);}}
 if(sFa>.5){/* Stofffalten: gezogene Grate, unten und an den Seiten dichter; Schweiß und Staub nehmen der Farbe das Knallige */vec3 q=p+.12*vec3(sNs(p*4.0),sNs(p*4.0+7.0),sNs(p*4.0+15.0));float f1=1.0-abs(2.0*sNs(vec3(q.x*4.2,q.y*3.0+q.x*2.6,q.z*4.2))-1.0),f2=1.0-abs(2.0*sNs(vec3(q.x*8.0,q.y*5.5-q.z*4.0,q.z*8.0)+9.0)-1.0);
  float fk=1.0-smoothstep(.03,.16,max(length(dFdx(p)),length(dFdy(p))));sFa=(pow(f1,2.5)*.7+pow(f2,3.0)*.3);float lm=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(lm)*vec3(1.08,1.0,.86),.16+.14*smoothstep(.45,.75,sNs(p*3.0+21.0)));col*=mix(1.0,.62+.75*sFa,.9);sFa*=fk;}
 if(sOre>.5){/* Erzadern: dünne, verästelte Bänder im Fels */float a=abs(sNs(p*1.15+3.0)-.5+.32*(sNs(p*3.7)-.5)),b=abs(sNs(p*2.3+20.0)-.5+.3*(sNs(p*7.0)-.5));sVn=max(smoothstep(.055,.02,a)*smoothstep(.25,.5,sNs(p*.9+7.0)),.8*smoothstep(.035,.012,b));
  if(sOre<1.5){float fl=smoothstep(.35,.75,sNs(p*.8+11.0));col=mix(col,dot(col,vec3(.33))*vec3(1.15,.46,.25),.35+.45*fl);col=mix(col,vec3(.23,.055,.018)*(.6+.8*sH),sVn);}
  else col=mix(col,vec3(1.0,.62,.12)*(.65+.6*sH),sVn);}
 float bg=sNs(p*.55+rn*9.0);col*=.9+.2*bg;
 if(vSl.z<=0.0){/* Sockel: Erde und Feuchtigkeit ziehen hoch */float d=1.0-smoothstep(-.1,1.1,p.y+(sNs(p*2.3)-.5)*.9);col*=mix(vec3(1.0),vec3(.62,.54,.45),d*.8);
  /* Schnee: gedrehtes, mehrstufiges Rauschen (sonst sieht man das Würfelgitter), rutscht auf Steildächern in den Fugen ab, leichte Verwehungen */
  if(uSnowR>.01&&vSy>.05){float sy=min(vSy,abs(normalize(cross(dFdx(p),dFdy(p))+1e-9).y)+.12);/* echte Flächenneigung: vereinfachte Türme haben am Sims nach oben zeigende Normalen, der Schnee lief sonst die Mauer herunter */ vec3 r1=vec3(p.x*.8+p.z*.6,p.y+p.x*.21,p.z*.8-p.x*.6),r2=vec3(r1.x*.77-r1.y*.64,r1.y*.77+r1.x*.64,r1.z+.3*r1.y);float a=sNs(r1*1.15+3.0),b=sNs(r2*2.6+11.0),c=sNs(r1.zxy*6.3+r2*1.7),q=a*.5+b*.32+c*.18;
   sSn=uSnowR*smoothstep(.27,.47,sy+(q-.5)*.42+(sH-.5)*.16);col=mix(col,vec3(.83,.88,.96)*(.86+.13*a+.07*b)*(.93+.14*sH),sSn);}}
 col*=1.0-.22*uWetS*(1.0-sSn);return col;}
vec3 surfN(vec3 nrm,vec3 vp){if(sL<=0||sL>16||uSOn<.5)return nrm;float h=sH*uSP[sL].w*(1.0-sSn*.6)+sFa*.022;vec3 sx=dFdx(vp),sy=dFdy(vp),r1=cross(sy,nrm),r2=cross(nrm,sx);float det=dot(sx,r1);
 vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2);float m=abs(det)/max(length(g),1e-6);g*=min(1.0,m*1.1)*1.0;/* winzige Dreiecke: nie durch null teilen, ein einziges NaN wird vom Leuchten zum schwarzen Rechteck aufgeblasen */vec3 q=abs(det)*nrm-g;float l=dot(q,q);return l>1e-30&&l<1e20?q*inversesqrt(l):nrm;}
`;
  const done=new WeakSet();
  /* einzelnes Mesh (nicht verschmolzen, z. B. Fels der Mine, dessen Farbe je Erz wechselt) */
  function solo(o,ctx,ep,len){try{const g=o.geometry,m=o.material;if(!g.attributes.aL)attr(g,[{o:0,n:g.attributes.position.count,name:m.name,img:null}],ctx,ep,len?(g.computeBoundingBox(),len/Math.max(...g.boundingBox.getSize(new THREE.Vector3()).toArray(),1e-6)):0,m.color);if(!done.has(m)){let c=solos.get(m);if(!c){c=patch(m.clone());c.envMapIntensity=1;solos.set(m,c)}o.material=c}}catch(e){console.warn('SURF solo',e)}}
  const solos=new WeakMap();
  /* Kachel nachschlagen: Unschärfestufe selbst bestimmen und am Rand der Kachel anhalten, damit kein Nachbar durchscheint */
  const KM=`{vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);if(vMapUv.y>1.9){kN=min(floor((vMapUv.y-2.0)/64.0),KACN.0-1.0);vec4 R=uKT[int(kN)];kS=R.zw-16.0;vec2 f=fract(vec2(vMapUv.x,vMapUv.y-2.0-kN*64.0));float l=clamp(.5*log2(max(max(dot(gx*kS,gx*kS),dot(gy*kS,gy*kS)),1e-6))-.3,0.0,6.0);vec2 h=min(vec2(.5*exp2(ceil(l))),R.zw*.5);kQ=vec3((R.xy+clamp(8.0+f*kS,h,R.zw-h))/vec2(textureSize(map,0)),l);sampledDiffuseColor=textureLod(map,kQ.xy,kQ.z);}}`.replace(/KACN/g,KAC.length);
  const CH=n=>THREE.ShaderChunk[n];
  function patch(m){if(done.has(m))return m;done.add(m);const ka=!!m.map&&/^waffe/.test(m.name||'');m.clone=function(){return patch(Object.getPrototypeOf(m).clone.call(m))};
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>'+VH).replace('#include <begin_vertex>','#include <begin_vertex>'+VB);
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>'+FH.replace(/KACN/g,KAC.length));
      if(ka)sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',CH('map_fragment').replace('diffuseColor *= sampledDiffuseColor;',KM+'\ndiffuseColor *= sampledDiffuseColor;')).replace('#include <normal_fragment_begin>',CH('normal_fragment_begin').replace(/\bvNormalMapUv\b/g,'(vNormalMapUv*kS)')).replace('#include <normal_fragment_maps>',CH('normal_fragment_maps').replace('mapN.xy *= normalScale;','if(kN>=0.0)mapN=textureLod(normalMap,kQ.xy,kQ.z).xyz*2.0-1.0;\nmapN.xy *= normalScale;')+'\nnormal=surfN(normal,-vViewPosition);');
      sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
float kA=diffuseColor.a;
#if defined(USE_MAP)&&defined(USE_COLOR)
bool kT=vSl.x>24.5;
if(kT&&kN>=0.0)diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.3,.55,.15))*vec3(1.1,1.0,.82),floor(vMapUv.x/64.0)/31.0);/* gefärbter Stoff: weniger knallig, je Teil einstellbar */
if(kN>=0.0?uKR[int(kN)].y>.5:kT){/* Teamfarbe (oder Stofffarbe) nur, wo das Bild gefärbt werden soll; Hiebe, Kanten, Knöpfe, Borten behalten ihre Farbe */vec3 c=diffuse*vColor.rgb;float h=max(c.r,max(c.g,c.b));h=min(1.0,kT?1.9*h:h*31.0/max(1.0,floor(vMapUv.x/64.0)));diffuseColor.rgb=mix(sampledDiffuseColor.rgb*h,diffuseColor.rgb*(kN<0.0?1.12:1.0),clamp((1.0-sampledDiffuseColor.a)/.6,0.0,1.0));kA=1.0;}
#endif
#ifdef USE_ALPHATEST
diffuseColor.rgb=surfC(diffuseColor.rgb,1.0);
#else
diffuseColor.rgb=surfC(diffuseColor.rgb,kA);diffuseColor.a=1.0;
if(kN>=0.0&&!gl_FrontFacing)diffuseColor.rgb*=.5;/* Innenseite von Rock und Umhang */
#endif`)
        .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(sL>0){roughnessFactor=kN>=0.0?uKR[int(kN)].x:clamp(uSP[sL].y*(1.08-.22*sH),.05,1.0);if(sOre>.5)roughnessFactor=mix(roughnessFactor,sOre>1.5?.26:.5,sVn);if(sMe>0.0&&kN<0.0)roughnessFactor=mix(roughnessFactor,clamp(.66-.55*dot(diffuseColor.rgb,vec3(.33)),.2,.62),sMe);else if(sMe>0.0)roughnessFactor*=1.0+.5*(sNs(vSp*9.0)-.5);roughnessFactor=mix(roughnessFactor,.8,sSn);roughnessFactor=mix(roughnessFactor,.3,uWetS*.6*(1.0-sSn));}')
        .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(sL>0)metalnessFactor=(sMe>0.0?sMe:sOre>.5?sVn*(sOre>1.5?.85:.35):uSP[sL].z)*(1.0-sSn);')
        .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=surfN(normal,-vViewPosition);')
        /* Fenster: bei Nacht geht in jedem zweiten bis dritten eine Lampe an, nacheinander und verschieden hell; Kirchenfenster (Glas 2) leuchten in ihren Farben */
        .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(sGl>.5&&uNacht>.01){float r=fract(fract(vSl.y)*17.31+vSb.x*.173+vSb.y*.317),q=fract(r*31.7);float an=smoothstep(q*.55+.08,q*.55+.2,uNacht)*step(sGl>1.5?-1.0:.42,r);vec2 fu=vec2(.5);
#ifdef USE_MAP
fu=vMapUv;
#endif
float mi=1.0-.45*length((fu-vec2(.5,.62))*vec2(1.2,1.0));totalEmissiveRadiance+=(sGl>1.5?diffuseColor.rgb*vec3(2.6,2.0,1.4):mix(vec3(1.0,.36,.07),vec3(.95,.52,.18),q))*an*mi*(.6+.5*q);}`);LATE(sh)};
    m.customProgramCacheKey=()=>'surf4'+(ka?'k':'');return m}
  function frame(){U.uWetS.value=typeof TER!=='undefined'&&TER.U.uWet?TER.U.uWet.value:0;U.uSnowR.value=typeof TER!=='undefined'?TER.U.uSnow.value:0}
  return{T,U,ID,load,attr,patch,solo,pixels,frame,kind,hsv}})();
