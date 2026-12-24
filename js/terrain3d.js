/* Epochenkrieg – Gelände-Material (Neuaufbau 23.12.): elf fotografierte Bodenschichten (CC0, images/boden/, siehe models/CREDITS.md) in einer Textur-Reihe,
   gemischt nach Hang, Ufer, Wald, Gebirge, Schnee, Trampelpfaden und Strassen (wege.js). Die Fotos liefern nur die Struktur (Farbe geteilt durch ihren Mittelwert), den Farbton geben
   Kartenart und Jahreszeit (mapPal, geglättetes Bild aus renderBg). Nebel des Krieges und Gebietsgrenze rechnet derselbe Shader.
   Öffentlich: TER.material(...) (r3Map), TER.tick(dt) (r3Frame), TER.border() (nach terrUpdate), TER.wearAt(x,y), TER.macro(x,y). */
'use strict';
const TER=(()=>{
  const N=512,LN=11;/* 0 Gras, 1 Wiese, 2 Erde, 3 Waldboden, 4 Fels, 5 Sand, 6 Schnee, 7 Kies, 8 Wüste, 9 Kopfstein, 10 Bogenpflaster */
  const MEAN=[[.1252,.1596,.0336],[.29,.247,.118],[.1886,.1156,.0544],[.1358,.0973,.0357],[.231,.1441,.0828],[.2257,.1725,.1084],[.3785,.378,.3882],[.1953,.1545,.1085],[.3096,.1803,.0823],[.279,.2279,.1494],[.0837,.0732,.0587]];
  const T={ready:false,alb:null,nrm:null};
  const arr=(srgb,fill)=>{const d=new Uint8Array(N*N*4*LN);for(let i=0;i<d.length;i+=4){d[i]=fill[0];d[i+1]=fill[1];d[i+2]=fill[2];d[i+3]=255}
    const t=new THREE.DataArrayTexture(d,N,N,LN);t.format=THREE.RGBAFormat;t.type=THREE.UnsignedByteType;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t};
  /* Blätter 3×3 und 2×1 → Schichten. Bis die Bilder da sind, steht dort der Mittelwert (einfarbiger Boden im richtigen Ton). */
  function load(){
    T.alb=arr(true,[128,128,128]);T.nrm=arr(false,[128,128,128]);
    {const d=T.alb.image.data,s=v=>Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055));for(let l=0;l<LN;l++)for(let i=0,o=l*N*N*4;i<N*N;i++,o+=4){d[o]=s(MEAN[l][0]);d[o+1]=s(MEAN[l][1]);d[o+2]=s(MEAN[l][2])}}
    const one=(url,tex,sp,l0,ln)=>new Promise((ok,no)=>{const im=new Image();im.onerror=no;im.onload=()=>{try{const c=document.createElement('canvas');c.width=N*sp;c.height=N*Math.ceil(ln/sp);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,c.width,c.height);
      for(let l=0;l<ln;l++)tex.image.data.set(x.getImageData((l%sp)*N,((l/sp)|0)*N,N,N).data,(l0+l)*N*N*4);tex.needsUpdate=true;ok()}catch(e){no(e)}};im.src=url});
    T.wait=Promise.all([one('images/boden/farbe.jpg',T.alb,3,0,9),one('images/boden/relief.jpg',T.nrm,3,0,9),one('images/boden/pflaster_farbe.jpg',T.alb,2,9,2),one('images/boden/pflaster_relief.jpg',T.nrm,2,9,2)]).then(()=>{T.ready=true}).catch(e=>console.warn('Bodentexturen',e))}
  const dtex=(d,w,h,f)=>{const t=new THREE.DataTexture(d,w,h,f||THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;return t};
  const lin=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
  const U={uAlb:{value:null},uNrm:{value:null},uMac:{value:null},uQ:{value:1},uCtl:{value:null},uSho:{value:null},uWear:{value:null},uWay:{value:null},uScar:{value:null},uFow:{value:null},uBor:{value:null},uSz:{value:null},uTint:{value:[]},uMix:{value:[]},uMean:{value:MEAN.map(m=>new THREE.Vector3(...m))},
    uSnow:{value:0},uSn:{value:null},uDry:{value:0},uWet:{value:0},uT0:{value:null},uT1:{value:null},uBk:{value:1},uOre:{value:0},uNacht:{value:0}};
  /* ---------- Trampelpfade: 10-px-Raster 0..1, wächst unter laufenden Einheiten und um Gebäude, verblasst über Minuten. Rein optisch, je Rechner für sich. ---------- */
  const WC=10;let ww=0,wh=0,wear=null,wearB=null,wG=null,wt=0,wrow=0;
  function wearInit(){ww=Math.ceil(W/WC);wh=Math.ceil(H/WC);wear=new Float32Array(ww*wh);wearB=new Uint8Array(ww*wh);wG=G;if(U.uWear.value)U.uWear.value.dispose();U.uWear.value=dtex(wearB,ww,wh,THREE.RedFormat);
    for(const e of G.ents)if(e.kind==='bld')ring(e,.75);
    if(pendW){const a=pendW,hw=Math.ceil(ww/2);pendW=null;for(let y=0;y<wh;y++)for(let x=0;x<ww;x++){const v=(a[(y>>1)*hw+(x>>1)]||0)/255,i=y*ww+x;if(v>wear[i])wear[i]=v}}}
  /* Trampelpfade im Spielstand: halbe Auflösung, 1 Byte je Feld; beim Laden werden sie mit dem nächsten wearInit übernommen */
  let pendW=null;const packWear=()=>{if(!wear||wG!==G)return null;const hw=Math.ceil(ww/2),hh=Math.ceil(wh/2),a=new Uint8Array(hw*hh);for(let y=0;y<wh;y++)for(let x=0;x<ww;x++){const i=(y>>1)*hw+(x>>1),v=wear[y*ww+x]*255;if(v>a[i])a[i]=v}return a};
  const unpackWear=a=>{pendW=a;wG=null};
  function ring(e,k){if(e.type==='farm'||e.type==='wall'||e.type==='harbor')return;const rr=e.r*1.75+8,x0=Math.max(0,((e.x-rr)/WC)|0),x1=Math.min(ww-1,((e.x+rr)/WC)|0),y0=Math.max(0,((e.y-rr)/WC)|0),y1=Math.min(wh-1,((e.y+rr)/WC)|0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const d=Math.hypot((x+.5)*WC-e.x,(y+.5)*WC-e.y),v=k*(1-ss((d-e.r*.8)/(rr-e.r*.8)));const i=y*ww+x;if(v>wear[i])wear[i]=v}}
  function tick(dt){if(!G||!wear)return;if(wG!==G)wearInit();if(sG!==G)scarInit();if(G.paused||G.netPause)dt=0;wt-=dt;
    if(wt<=0&&dt>0){wt=.35;const sp=Math.min(5,G.speed||1);
      for(const e of G.ents){if(e.dead||e.inm||e.inb)continue;if(e.kind==='unit'){const d=UNITS[e.type];if(d.naval||d.air)continue;if(d.siege&&d.r>=10&&shown(e))track(e);if(G.t-(e.mvT||-9)>.3)continue;const fx=e.x/WC-.5,fy=e.y/WC-.5,ix=fx|0,iy=fy|0,a=(d.siege||d.cls==='cav'?.05:.026)*Math.sqrt(sp);
          for(const[ox,oy]of[[0,0],[1,0],[0,1],[1,1]]){const x=ix+ox,y=iy+oy;if(x<0||y<0||x>=ww||y>=wh)continue;const k=(1-Math.abs(fx-x))*(1-Math.abs(fy-y)),i=y*ww+x;if(k>0)wear[i]=Math.min(1,wear[i]+a*k*(1-wear[i]*.7))}}
        else if(e.kind==='bld'&&(e.built||e.prog>.2)&&!shown_(e))ring(e,.75)}
      scarFade(sp);const dec=Math.pow(.9992,sp);for(let i=0;i<wear.length;i++)if(wear[i]>0){wear[i]*=dec;wearB[i]=wear[i]*255}else wearB[i]=0;
      U.uWear.value.needsUpdate=true}}
  const shown_=e=>typeof shown==='function'&&!shown(e);
  const wearAt=(x,y)=>wear?Math.max(WEGE.at(x,y),wear[Math.min(wh-1,(y/WC)|0)*ww+Math.min(ww-1,(x/WC)|0)]):0;
  /* ---------- Kampfspuren: feines Raster (4 Punkte je Welteinheit), R = Tiefe (128 = eben, darunter Trichter, darüber Wall), G = aufgerissene Erde 0..1. Trichter nach Einschlägen, Kettenspuren und Radspuren schwerer Fahrzeuge.
     Es werden nur kleine Ausschnitte auf die Grafikkarte geladen; Fahrspuren verblassen in Minuten, Trichter bleiben lange. Rein optisch, je Rechner für sich, nicht im Spielstand (dort bleibt nur der kahle Boden). ---------- */
  const SK=4/10;let sw=0,sh=0,scar=null,srow=null,sG=null,sy=0;
  function scarInit(){sw=Math.ceil(W*SK);sh=Math.ceil(H*SK);if(!scar||scar.length!==sw*sh*2){scar=new Uint8Array(sw*sh*2);srow=new Uint8Array(sh)}for(let i=0;i<scar.length;i+=2){scar[i]=128;scar[i+1]=0}srow.fill(0);sG=G;if(U.uScar.value)U.uScar.value.dispose();U.uScar.value=dtex(scar,sw,sh,THREE.RGFormat)}
  function scarUp(x0,y0,x1,y1){const rd=r3.rd;if(!rd||!rd.copyTextureToTexture)return;const w=x1-x0+1,h=y1-y0+1,d=new Uint8Array(w*h*2);for(let y=0;y<h;y++)d.set(scar.subarray(((y0+y)*sw+x0)*2,((y0+y)*sw+x1+1)*2),y*w*2);
    const t=new THREE.DataTexture(d,w,h,THREE.RGFormat);t.unpackAlignment=1;rd.copyTextureToTexture(new THREE.Vector2(x0,y0),t,U.uScar.value)}
  const boxS=(x,y,q)=>[Math.max(0,((x-q)*SK)|0),Math.max(0,((y-q)*SK)|0),Math.min(sw-1,((x+q)*SK)|0),Math.min(sh-1,((y+q)*SK)|0)];
  /* Trichter: x,y und r in Spielpixeln, burn = Pulver (schwarzer Grund) */
  function crater(x,y,r,burn){if(!scar||sG!==G||terrAt(x,y)!==2)return;for(const e of G.ents)if(e.kind==='bld'&&!e.dead&&Math.hypot(e.x-x,e.y-y)<e.r+r*.5)return;
    const q=r*1.7,[x0,y0,x1,y1]=boxS(x,y,q),a0=Math.random()*6.28;if(x1<x0||y1<y0)return;
    for(let Y=y0;Y<=y1;Y++){srow[Y]=1;for(let X=x0;X<=x1;X++){const dx=(X+.5)/SK-x,dy=(Y+.5)/SK-y,w=Math.atan2(dy,dx),d=Math.hypot(dx,dy)/r/(1+.1*Math.sin(w*3+a0)+.07*Math.sin(w*5+a0*2));if(d>1.65)continue;const i=(Y*sw+X)*2;
      const h=d<1?-1+d*d*1.35:.35*(1-ss((d-1)/.6)),g=(1-ss((d-.95)/.7))*(burn?1:.62);scar[i]=Math.max(20,Math.min(235,(scar[i]-128)*(d<1.1?.35:1)+128+h*(burn?95:60)));scar[i+1]=Math.max(scar[i+1],g*250)}}
    scarUp(x0,y0,x1,y1);const c0=Math.max(0,((x-r)/WC)|0),c1=Math.min(ww-1,((x+r)/WC)|0),r0=Math.max(0,((y-r)/WC)|0),r1=Math.min(wh-1,((y+r)/WC)|0);for(let Y=r0;Y<=r1;Y++)for(let X=c0;X<=c1;X++)wear[Y*ww+X]=Math.max(wear[Y*ww+X],.8)}
  const KETTE=/^(tank|mark1|renault|carro)$/;
  function track(e){const px=e._kx,py=e._ky;if(px==null||Math.hypot(e.x-px,e.y-py)>60){e._kx=e.x;e._ky=e.y;return}const L=Math.hypot(e.x-px,e.y-py);if(L<4)return;e._kx=e.x;e._ky=e.y;if(terrAt(e.x,e.y)!==2)return;
    const k=KETTE.test(e.type),nx=-(e.y-py)/L,ny=(e.x-px)/L,g=k?e.r*.42:e.r*.5,b=k?2.1:1.1,v=k?120:80,[x0,y0,x1,y1]=[Math.min(px,e.x),Math.min(py,e.y),Math.max(px,e.x),Math.max(py,e.y)].map((q,i)=>i<2?Math.max(0,((q-g-b-3)*SK)|0):Math.min((i===2?sw:sh)-1,((q+g+b+3)*SK)|0));
    for(let Y=y0;Y<=y1;Y++){srow[Y]=1;for(let X=x0;X<=x1;X++){const qx=(X+.5)/SK-px,qy=(Y+.5)/SK-py,t=(qx*ny-qy*nx)/L;if(t<-.05||t>1.05)continue;const s=Math.abs(Math.abs(qx*nx+qy*ny)-g),m=1-ss((s-b*.4)/(b+.6));if(m<=0)continue;const i=(Y*sw+X)*2;if(scar[i+1]<v*m)scar[i+1]=v*m;if(scar[i]>=108)scar[i]=Math.min(scar[i],128-m*(k?20:12))}}
    scarUp(x0,y0,x1,y1)}
  /* ein Streifen je Takt verblasst (ganzes Bild in rund 14 s) */
  function scarFade(sp){const y0=sy,y1=Math.min(sh-1,sy+31);sy=y1+1>=sh?0:y1+1;let on=0;for(let y=y0;y<=y1;y++)on|=srow[y];if(!on)return;for(let y=y0;y<=y1;y++){if(!srow[y])continue;let u=0;for(let i=y*sw*2,n=i+sw*2;i<n;i+=2){const g=scar[i+1];if(!g)continue;const h=Math.max(0,g-(g>130?1:4)*sp);scar[i+1]=h;if(h)u=1;else scar[i]=128}srow[y]=u}scarUp(0,y0,sw-1,y1)}
  /* ---------- Gebiet: Abstandsfeld beider Seiten (1 = Grenze) ---------- */
  let bd=null;
  function border(){if(!terrK)return;const n=FW*FH;if(!bd||bd.length!==n*2){bd=new Uint8Array(n*2);if(U.uBor.value)U.uBor.value.dispose();U.uBor.value=dtex(bd,FW,FH,THREE.RGFormat)}
    for(let i=0;i<n;i++){const t=terrT[i],k=Math.min(1.6,terrK[i])/1.6*255;bd[i*2]=t===0?k:255;bd[i*2+1]=t===1&&fogEx[i]?k:255}U.uBor.value.needsUpdate=true}
  /* ---------- Farbe des Bodens im Grossen: das gemalte Kartenbild, stark geglättet ---------- */
  let mac=null,mw=0,mh=0;
  function macroInit(){mw=TW*2;mh=TH*2;const c=document.createElement('canvas');c.width=mw;c.height=mh;const x=c.getContext('2d',{willReadFrequently:true});x.filter='blur(2.5px)';x.drawImage(bg,0,0,mw,mh);mac=x.getImageData(0,0,mw,mh).data;
    if(U.uMac.value)U.uMac.value.dispose();const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.flipY=false;t.generateMipmaps=false;t.minFilter=THREE.LinearFilter;U.uMac.value=t}
  function macro(x,y,out){if(!mac)return out;const i=(Math.min(mh-1,Math.max(0,(y/H*mh)|0))*mw+Math.min(mw-1,Math.max(0,(x/W*mw)|0)))*4;out[0]=lin(mac[i]);out[1]=lin(mac[i+1]);out[2]=lin(mac[i+2]);return out}
  /* Steuerbild (2 Werte je Feld): R Gebirge, G Wald, B Nähe zum Wasser, A Geröll um Vorkommen */
  /* Uferzone: 0 an der Wasserlinie, 1 im Hinterland. Die Breite wechselt entlang der Küste: mal breiter Strand, mal grüne Böschung. Ergebnis {b: Zone, w: Strandanteil 0..1} */
  function beach(){const n=TW*TH,d=new Float32Array(n).fill(1e3),sm=(a)=>{const o=new Float32Array(n);for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){let v=0,c=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=Math.max(0,Math.min(TW-1,x+i)),Y=Math.max(0,Math.min(TH-1,y+j)),q=i||j?1:2;v+=a[Y*TW+X]*q;c+=q}o[y*TW+x]=v/c}return o};
    for(let i=0;i<n;i++)if(TERR[i]<2)d[i]=0;
    for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){const i=y*TW+x;if(x)d[i]=Math.min(d[i],d[i-1]+1);if(y){d[i]=Math.min(d[i],d[i-TW]+1);if(x)d[i]=Math.min(d[i],d[i-TW-1]+1.41);if(x<TW-1)d[i]=Math.min(d[i],d[i-TW+1]+1.41)}}
    for(let y=TH-1;y>=0;y--)for(let x=TW-1;x>=0;x--){const i=y*TW+x;if(x<TW-1)d[i]=Math.min(d[i],d[i+1]+1);if(y<TH-1){d[i]=Math.min(d[i],d[i+TW]+1);if(x)d[i]=Math.min(d[i],d[i+TW-1]+1.41);if(x<TW-1)d[i]=Math.min(d[i],d[i+TW+1]+1.41)}}
    const h2=(x,y)=>{let k=Math.imul(x,374761393)^Math.imul(y,668265263)^((G.sv&&G.sv.seed)|0);k=Math.imul(k^(k>>>13),1274126177);return((k^(k>>>16))>>>0)/4294967296},vn=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,p=u*u*(3-2*u),q=v*v*(3-2*v);return(h2(a,b)*(1-p)+h2(a+1,b)*p)*(1-q)+(h2(a,b+1)*(1-p)+h2(a+1,b+1)*p)*q};
    const b=new Float32Array(n),w=new Float32Array(n);for(let y=0;y<TH;y++)for(let x=0;x<TW;x++){const i=y*TW+x,k=vn(x*.055,y*.055)*.7+vn(x*.17+50,y*.17)*.3,s=smooth3(.38,.66,k);w[i]=s;b[i]=Math.min(1,Math.max(0,d[i]-.5)/(1.8+s*3.6))}
    return{b:sm(sm(b)),w:sm(w)}}
  let BE=null;
  function control(lg){const K=2,w=TW*K,h=TH*K,d=new Uint8Array(w*h*4),rk=shoreField(t=>t===3),fo=new Float32Array(w*h),st=new Float32Array(w*h),px=TG/K;
    const splat=(a,x,y,r,v)=>{const x0=Math.max(0,((x-r)/px)|0),x1=Math.min(w-1,((x+r)/px)|0),y0=Math.max(0,((y-r)/px)|0),y1=Math.min(h-1,((y+r)/px)|0);for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const q=1-Math.hypot((X+.5)*px-x,(Y+.5)*px-y)/r;if(q>0)a[Y*w+X]=Math.min(1,a[Y*w+X]+v*q)}};
    for(const e of G.ents)if(e.kind==='node'){if(e.type==='tree')splat(fo,e.x,e.y,62,.42);else if(e.type==='stone')splat(st,e.x,e.y,e.r*2.6+14,1.1);else if(e.type==='bush')splat(fo,e.x,e.y,24,.3)}
    for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const gx=(X+.5)/K-.5,gy=(Y+.5)/K-.5,i=Y*w+X,o=i*4;d[o]=shoreAt(rk,gx,gy)*255;d[o+1]=fo[i]*255;d[o+2]=shoreAt(lg,gx,gy)*255;d[o+3]=st[i]*255}
    if(U.uCtl.value)U.uCtl.value.dispose();U.uCtl.value=dtex(d,w,h);if(BE){const q=new Uint8Array(w*h*4);for(let Y=0;Y<h;Y++)for(let X=0;X<w;X++){const gx=(X+.5)/K-.5,gy=(Y+.5)/K-.5,o=(Y*w+X)*4;q[o]=shoreAt(BE.b,gx,gy)*255;q[o+1]=shoreAt(BE.w,gx,gy)*255;q[o+3]=255}if(U.uSho.value)U.uSho.value.dispose();U.uSho.value=dtex(q,w,h)}return{rk}}
  const VN='float th21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float tvn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(th21(i),th21(i+vec2(1,0)),f.x),mix(th21(i+vec2(0,1)),th21(i+vec2(1,1)),f.x),f.y);}';
  const HEAD='varying vec3 vWp;varying vec3 vWn;varying float vAo;';
  const FRAG=`
uniform highp sampler2DArray uAlb;uniform highp sampler2DArray uNrm;uniform sampler2D uMac;uniform float uQ;uniform sampler2D uCtl;uniform sampler2D uSho;uniform sampler2D uWear;uniform sampler2D uWay;uniform sampler2D uScar;uniform sampler2D uFow;uniform sampler2D uBor;
uniform vec2 uSz;uniform vec3 uTint[11];uniform float uMix[11];uniform vec3 uMean[11];uniform float uSnow;uniform vec2 uSn;uniform float uDry;uniform float uWet;uniform vec3 uT0;uniform vec3 uT1;uniform float uBk;uniform float uOre;uniform float uCT;uniform float uCK;
${VN}
const float SC[11]=float[11](.15,.1,.11,.11,.055,.1,.06,.12,.095,.3,.17);
vec4 soft4(sampler2D t,vec2 uv,vec2 px){vec2 o=px*.5;return(texture(t,uv+o)+texture(t,uv-o)+texture(t,uv+vec2(o.x,-o.y))+texture(t,uv+vec2(-o.x,o.y)))*.25;}
/* eine Schicht lesen; gegen sichtbare Wiederholung wechselt sie fleckenweise auf eine gedrehte, gröbere Lage */
vec4 lay(highp sampler2DArray t,int l,vec2 p,vec2 dx,vec2 dy,float m){float s=SC[l];if(l>8)return textureGrad(t,vec3(p*s,float(l)),dx*s,dy*s);/* Pflaster nicht verdrehen */vec4 a=vec4(0.0);
 if(m<.999)a=textureGrad(t,vec3(p*s,float(l)),dx*s,dy*s)*(1.0-m);
 if(m>.001){mat2 r=mat2(.8,.6,-.6,.8);float q=s*.63;a+=textureGrad(t,vec3(r*p*q+.37,float(l)),r*dx*q,r*dy*q)*m;}return a;}
float tRough=1.0;vec3 tN;vec3 tAlb;float tLi=0.0;uniform float uNacht;
vec3 ground(vec3 wp,vec3 wn){
 vec2 p=wp.xz,uv=p/uSz,dx=dFdx(p),dy=dFdy(p);vec4 c=texture(uCtl,uv);float wear=soft4(uWear,uv,10.0/(uSz*10.0)).r;
 float n1=tvn(p*.05),n2=tvn(p*.17+9.0),n3=tvn(p*.6+3.0),nf=n1*.5+n2*.33+n3*.17;float sl=1.0-wn.y;
 float w[11];for(int i=0;i<11;i++)w[i]=0.0;w[0]=1.0-uDry;w[8]=uDry;
 #define OVER(i,a) {float a_=clamp(a,0.0,1.0);for(int k=0;k<11;k++)w[k]*=1.0-a_;w[i]+=a_;}
 OVER(1,smoothstep(.46,.68,n1*.7+n2*.3)*.85*(1.0-uDry*.7))
 OVER(3,smoothstep(.3,1.05,c.g+(n2*.5+n3*.5-.5)*.9)*.9*(1.0-uDry*.6))
 OVER(2,smoothstep(.76,.88,n2*.6+n3*.25+n1*.15)*.6)
 float un=soft4(uFow,uv,vec2(2.0)/uSz).a;OVER(7,smoothstep(.2,.7,c.a+(n3-.5)*.5)*.9*uOre*(1.0-smoothstep(.35,.55,un)))/* Geröll erst zeigen, wenn das Vorkommen bekannt ist */
 vec2 sb=texture(uSho,uv).rg;float sho=max(smoothstep(.72,.30,sb.r+(n2-.5)*.42+(n3-.5)*.18)*smoothstep(.1,.42,sb.g+(n3-.5)*.2),smoothstep(.06,-.16,wp.y+(n3-.5)*.2));OVER(5,sho*(1.0-smoothstep(.2,.5,c.r)))
 OVER(2,smoothstep(.16,.62,wear+(n3-.5)*.28)*(1.0-sho*.6)*(1.0-uDry*.35))
 float sea=smoothstep(-.12,-.42,wp.y);OVER(7,smoothstep(.07,.15,sl+(n3-.5)*.07)*.75*(1.0-sho)*(1.0-sea))
 float rk=(1.0-sea)*max(smoothstep(.13,.24,sl+(n2-.5)*.08),smoothstep(.3,.6,c.r+(n2-.5)*.3)*(.72+.28*smoothstep(.03,.1,sl)));OVER(4,rk)
 OVER(7,sea*smoothstep(.35,.65,n2)*.8)
 /* Wege und Strassen: Erde als Saum, darüber Kies, Kopfstein oder Bogenpflaster */
 vec4 wy=soft4(uWay,uv,vec2(.35)/uSz);tLi=wy.b;float kos=wy.a;float wk=wy.g*3.0,wd=0.0,wP=0.0;
 if(wy.r>.01){wd=(wy.r+((n3-.5)*.2+(tvn(p*1.9)-.5)*.13)*(1.0-.45*step(1.5,wk)-.43*step(2.5,wk)))*(1.0-sea)*(1.0-rk*.9);float cg=clamp(1.0-abs(wk-1.0),0.0,1.0),cc=clamp(1.0-abs(wk-2.0),0.0,1.0),cp=clamp(wk-2.0,0.0,1.0);wP=cc+cp;
  OVER(2,smoothstep(.2,.5,wd)*(.95-.15*n2)) OVER(7,smoothstep(.34,.66,wd)*cg*.85) OVER(9,smoothstep(.455,.495,wd)*cc) OVER(10,smoothstep(.455,.49,wd)*cp) wear=max(wear,smoothstep(.3,.6,wd)*.75);}
 float sn=smoothstep(uSn.x,uSn.y,wp.y+(nf-.5)*2.4)*step(uSn.x,90.0);sn=max(sn,uSnow*smoothstep(.02,.3,1.0-sho+.1*n3)*smoothstep(1.35,.55,wear+.5*n3+(1.0-uSnow)*n2*1.4));sn*=1.0-smoothstep(.2,.42,sl+(n3-.5)*.1);sn*=1.0-sea;
 if(wd>.3)sn*=1.0-smoothstep(.43,.58,wd+(n2-.5)*.12)*(.97-.6*smoothstep(.56,.74,n2*.5+tvn(p*1.1+5.0)*.3+tvn(p*3.7+1.0)*.2))*(.72+.28*step(1.5,wk));/* geräumte Wege, Schneereste bleiben liegen */
 OVER(6,sn)
 /* Höhen-Überblendung: Steine und Halme ragen durch, statt dass Schichten nebelhaft ineinanderlaufen */
 float am=uQ*smoothstep(.42,.58,tvn(p*.075+21.0));float hb[11];vec4 nn[11];float mh=0.0;
 for(int i=0;i<11;i++){hb[i]=0.0;nn[i]=vec4(.5,.5,.5,1.0);if(w[i]>.03){nn[i]=lay(uNrm,i,p,dx,dy,am);hb[i]=w[i]+nn[i].b*.45*min(1.0,w[i]*4.0);mh=max(mh,hb[i]);}}
 vec3 mac=texture(uMac,uv).rgb;vec3 col=vec3(0.0);vec2 nx=vec2(0.0);float tot=0.0,ro=0.0,hh=0.0,bm=0.0;int im=-1;
 for(int i=0;i<11;i++){float b=max(0.0,hb[i]-(mh-.22));if(b<=0.0||w[i]<=.03)continue;vec3 a;vec4 q=nn[i];
  if(i==4&&sl>.1){/* Steilwand: Textur seitlich auflegen, sonst zieht sie sich in die Länge */
   vec3 bw=pow(abs(wn),vec3(4.0));bw/=max(bw.x+bw.y+bw.z,1e-5);vec2 pa=wp.zy,pb=wp.xy;vec4 na=lay(uNrm,4,pa,dFdx(pa),dFdy(pa),am),nb=lay(uNrm,4,pb,dFdx(pb),dFdy(pb),am);
   a=lay(uAlb,4,p,dx,dy,am).rgb*bw.y+lay(uAlb,4,pa,dFdx(pa),dFdy(pa),am).rgb*bw.x+lay(uAlb,4,pb,dFdx(pb),dFdy(pb),am).rgb*bw.z;q=q*bw.y+na*bw.x+nb*bw.z;
   a*=.82+.3*smoothstep(.2,.8,.5+.5*sin(wp.y*2.1+n2*5.0));}
  else a=lay(uAlb,i,p,dx,dy,am).rgb;
  vec3 tint=mix(uMean[i],i<2?mac*uTint[i]:uTint[i],uMix[i]);
  col+=a/uMean[i]*tint*b;nx+=(q.rg*2.0-1.0)*b*(i==6?.5:i==4?1.5:1.0);ro+=b*(i==6?.7:i==4?.86:i==5?.92:.97);hh+=q.b*b;tot+=b;if(b>bm){bm=b;im=i;}}
 col/=tot;nx/=tot;ro/=tot;hh/=tot;
 /* Nahsicht (Ego, stark herangezoomt): dieselbe Schicht noch einmal fein aufgelegt, sonst wird der Boden vor den Füssen matschig */
 float dk=uQ*smoothstep(.034,.012,sqrt(abs(dx.x*dy.y-dx.y*dy.x)))/* Bodenfläche je Bildpunkt */;if(dk>.01&&im>=0){vec2 pq=p;if(im==4&&sl>.2)pq=abs(wn.x)>abs(wn.z)?wp.zy:wp.xy;float s4=im>8?SC[im]*2.0:SC[im]*4.6;vec2 d1=dFdx(pq)*s4,d2=dFdy(pq)*s4;vec3 u4=vec3(pq*s4+.21,float(im));vec4 q4=textureGrad(uNrm,u4,d1,d2);
  vec3 a4=textureGrad(uAlb,u4,d1,d2).rgb/uMean[im];nx+=(q4.rg*2.0-1.0)*.9*dk;col*=mix(vec3(1.0),(.45+.55*min(a4,vec3(2.2)))*(.8+.4*q4.b),dk*.8);}
 col*=.72+.42*hh;col*=.9+.2*nf;
 if(wP>0.0){float e1=(wd-.462)/.03;col*=1.0-.42*wP*(1.0-sn)*exp(-e1*e1);/* Bordstein der Strassen ab der Industriezeit */float bo=clamp(wk-2.0,0.0,1.0)*smoothstep(.485,.5,wd)*smoothstep(.565,.55,wd);col=mix(col,vec3(.235,.225,.205)*(.78+.3*tvn(p*3.1)),bo*.85*(1.0-sn));}
/* Kampfspuren: aufgerissene Erde, Trichter mit Wall, verbrannter Grund */
 vec2 dSc=vec2(0.0);{vec2 u2=uv+(vec2(tvn(p*2.6),tvn(p*2.6+31.0))-.5)*.3/uSz+(vec2(tvn(p*9.0),tvn(p*9.0+17.0))-.5)*.16/uSz,s0=texture(uScar,u2).rg;if(s0.g>.01){vec2 e=vec2(.25)/uSz;float k=smoothstep(.03,.4,s0.g)*(1.0-sea)*(1.0-rk*.6),n5=tvn(p*5.0);
  dSc=vec2(texture(uScar,u2+vec2(e.x,0.0)).r-texture(uScar,u2-vec2(e.x,0.0)).r,texture(uScar,u2+vec2(0.0,e.y)).r-texture(uScar,u2-vec2(0.0,e.y)).r)*k*3.6;
  vec3 ed=mix(uMean[2],uTint[2],uMix[2])*(.35+.8*hh)*(.62+.3*n5)*(1.0+1.1*max(0.0,s0.r-.5));col=mix(col,ed,k*.82);float dp=max(0.0,.5-s0.r);col*=1.0-dp*1.1*k;col=mix(col,vec3(.018,.016,.014),smoothstep(.62,.98,s0.g+(n5-.5)*.2)*smoothstep(.04,.3,dp)*.8);ro=mix(ro,.98,k);}}
 /* nasser Saum am Ufer und Regen: dunkler und glänzender */
 float wet=max(smoothstep(.16,-.2,wp.y+(n3-.5)*.1)*sho,uWet*(.45+.55*smoothstep(.6,.35,hh)));col*=1.0-.34*wet;ro=mix(ro,.38,wet*.8);
 if(uCK>0.0){vec2 cp=p*0.0032+vec2(uCT*0.0022,uCT*0.0009);float cs=smoothstep(0.47,0.6,tvn(cp)*0.7+tvn(cp*2.3+7.0)*0.3);col*=1.0-uCK*cs*vec3(0.5,0.45,0.35);}
 tN=normalize(wn+vec3(nx.x,0.0,-nx.y)*.85-vec3(dSc.x,0.0,dSc.y));tRough=ro;tAlb=col*vAo*(1.0-.42*kos);return tAlb;}
vec3 overlay(vec3 col,vec3 wp){vec2 uv=wp.xz/uSz;col+=tAlb/(1.0+3.2*tAlb.g)*tLi*uNacht*vec3(1.22,.65,.27);/* Laternenschein, auf Schnee gedämpft */
 float f=soft4(uFow,uv,vec2(2.0)/uSz).a;float lu=dot(col,vec3(.3,.55,.15));col=mix(col,vec3(lu)*vec3(.5,.58,.72)*.62,clamp(f*1.4,0.0,.93));
 vec2 e=vec2(2.0)/uSz;vec4 k=soft4(uBor,uv,e)*1.6,kx=soft4(uBor,uv+vec2(e.x,0.0),e)*1.6-soft4(uBor,uv-vec2(e.x,0.0),e)*1.6,ky=soft4(uBor,uv+vec2(0.0,e.y),e)*1.6-soft4(uBor,uv-vec2(0.0,e.y),e)*1.6;
 for(int i=0;i<2;i++){float g=length(vec2(i==0?kx.r:kx.g,i==0?ky.r:ky.g))/4.0,d=(1.0-(i==0?k.r:k.g))/max(g,.004);if(d<-.4)continue;vec3 tc=i==0?uT0:uT1;
  float aa=fwidth(d)*1.2,ln=smoothstep(-.05-aa,-.05+aa,d)*(1.0-smoothstep(.15-aa,.15+aa,d)),gl=step(0.0,d)*exp(-d*1.1)*.2;col=mix(col,tc,clamp((ln*.85+gl)*uBk,0.0,.9));}
 return col;}
`;
  function material(){
    const m=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1,metalness:0});m.envMapIntensity=.8;
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U,{uCT:CLOUD.t,uCK:CLOUD.k});
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float aAo;'+HEAD).replace('#include <begin_vertex>','#include <begin_vertex>\nvWp=(modelMatrix*vec4(position,1.0)).xyz;vWn=normal;vAo=aAo;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n'+HEAD+FRAG).replace('#include <map_fragment>','diffuseColor.rgb=ground(vWp,normalize(vWn));')
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=tRough;').replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(tN,0.0)).xyz);')
        .replace('#include <opaque_fragment>','#include <opaque_fragment>\ngl_FragColor.rgb=overlay(gl_FragColor.rgb,vWp);')};
    m.customProgramCacheKey=()=>'ter6';return m}
  /* Werte für die laufende Karte setzen (einmal je Partie, aus r3Map) */
  function setup(SX,SZ,lg,my){
    if(!T.alb)load();U.uAlb.value=T.alb;U.uNrm.value=T.nrm;U.uSz.value=new THREE.Vector2(SX,SZ);
    const P=mapPal(curMap,R3.se||'summer'),v=(c,k)=>new THREE.Vector3(lin(c[0])*k,lin(c[1])*k,lin(c[2])*k),s2=s=>s.split(',').map(Number),one=(r,g,b)=>new THREE.Vector3(r,g,b);
    U.uTint.value=[one(.64,.86,.55),one(.86,.98,.72),v(R3.dry?mixC(s2(P.earth),P.sand,.5)/* Wüste: heller Lehm statt roter Erde */:s2(P.earth),1.05).multiply(one(.9,1,1.06)),v(mixC(s2(P.earth),P.grass,.45),.62),v(P.rock,.85),v(P.sand,.78),one(.86,.9,.97),v(mixC(P.rock,P.sand,.25),.66),v(P.grass,.78),one(.205,.19,.158),one(.118,.13,.146)];
    U.uMix.value=[.8,.8,.6,.7,.7,.72,1,.8,.75,.6,.8];
    U.uSnow.value=P.snow||0;U.uSn.value=my>2.2&&R3.pk>0?(R3.sno=Math.max(my*.44/R3.pk,P.snow?0:5.8)/* auf bergarmen Karten sonst Schnee auf flachen Wiesen */,new THREE.Vector2(R3.sno,R3.sno+my*.16/R3.pk)):new THREE.Vector2(98,99);U.uDry.value=R3.dry?1:0;
    macroInit();const c=control(lg);wearInit();scarInit();U.uWay.value=WEGE.init();if(fowT)fowT.dispose();fowT=U.uFow.value=new THREE.CanvasTexture(fogCv);fowT.flipY=false;fowT.generateMipmaps=false;fowT.minFilter=THREE.LinearFilter;border();return c}
  /* Mulden und Bergfüsse dunkler, Kuppen heller (aus der Krümmung des Höhenfelds) */
  function ao(a,NX,NZ){const o=new Float32Array(NX*NZ),at=(i,j)=>a[Math.max(0,Math.min(NZ-1,j))*NX+Math.max(0,Math.min(NX-1,i))];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const h=at(i,j);let s=0;for(const r of[2,5])for(let k=0;k<8;k++){const c=k*.785;s+=Math.max(-.6,Math.min(1.2,(at(i+Math.round(Math.cos(c)*r),j+Math.round(Math.sin(c)*r))-h)/r))}o[j*NX+i]=Math.max(.5,Math.min(1.12,1-s/16*.95))}return o}
  let fowT=null,blank=null;
  function frame(dt){U.uQ.value=gfxQ>0?1:0;fowT.needsUpdate=true;if(!blank){blank=new THREE.DataTexture(new Uint8Array(4),1,1);blank.needsUpdate=true}U.uFow.value=typeof ROOM!=='undefined'&&ROOM.wide()?blank:fowT;/* Menü/Anflug: ganze Karte ohne Kriegsnebel */U.uWet.value=(R3.rain||0);U.uOre.value=NODES&&nodeEpochOk({type:'stone'},0)?1:0;U.uT0.value=(U.uT0.value||new THREE.Color()).set(TC[0]);U.uT1.value=(U.uT1.value||new THREE.Color()).set(TC[1]);U.uBk.value=EGO.on||(typeof ROOM!=='undefined'&&ROOM.wide())?0:1;U.uNacht.value=R3.night||0;tick(dt);WEGE.tick(dt);DEKO.tick(dt)}
  return{T,U,material,beach:()=>BE=beach(),setup,ao,frame,border,wearAt,crater,track,macro,get wear(){return wear},packWear,unpackWear,wearBytes:()=>wearB}})();
/* Kriegsnebel auch auf Pflanzen und Felsen (Instanzen): dieselbe Entsättigung wie im Boden, eine Abfrage je Eckpunkt am Fusspunkt. Vorher leuchteten Gras und Bäume grün auf grauem Boden */
/* ohne = kein Laternenschein je Instanz (LATE übernimmt das genauer) */
function NEB(s,ohne){for(const k of['uFow','uSz','uWay','uNacht'])s.uniforms[k]=TER.U[k];
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform sampler2D uFow;uniform sampler2D uWay;uniform vec2 uSz;uniform float uNacht;varying float vNeb;varying float vLat;').replace('#include <begin_vertex>',`#include <begin_vertex>
vNeb=0.0;vLat=0.0;
#ifdef USE_INSTANCING
{vec2 nu=(modelMatrix*vec4(instanceMatrix[3].xyz,1.0)).xz/uSz;if(uSz.x>1.0&&nu.x>0.0&&nu.y>0.0&&nu.x<1.0&&nu.y<1.0){vNeb=clamp(texture2D(uFow,nu).a*1.4,0.0,.93);if(uNacht>.01)vLat=texture2D(uWay,nu).b*uNacht*(1.0-smoothstep(2.0,7.0,transformed.y*length(instanceMatrix[1].xyz)));/* Laternenschein */}}
#endif`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vNeb;varying float vLat;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+(ohne?'':'totalEmissiveRadiance+=diffuseColor.rgb*vLat*vec3(1.05,.56,.23);')).replace('#include <roughnessmap_fragment>','diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15)))*vec3(.56,.64,.74)*1.0,vNeb);\n#include <roughnessmap_fragment>')}
/* Laternenschein auf Häusern, Figuren und Schmuck: liest denselben Lichtteppich wie der Boden (uWay.b). Woher das Licht kommt, sagt die Richtung, in die der Teppich heller wird; nach oben nimmt es ab */
function LATE(s){for(const k of['uSz','uWay','uNacht'])s.uniforms[k]=TER.U[k];
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 vLw;').replace('#include <project_vertex>',`#ifdef USE_INSTANCING
vLw=vec4((modelMatrix*instanceMatrix*vec4(transformed,1.0)).xyz,instanceMatrix[3].y);
#else
vLw=vec4((modelMatrix*vec4(transformed,1.0)).xyz,modelMatrix[3].y);
#endif
#include <project_vertex>`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D uWay;uniform vec2 uSz;uniform float uNacht;varying vec4 vLw;
vec3 late(vec3 n){if(uNacht<.01)return vec3(0.0);vec2 uv=vLw.xz/uSz,e=vec2(.8)/uSz;float b=texture2D(uWay,uv).b;if(b<.004)return vec3(0.0);
 vec2 g=vec2(texture2D(uWay,uv+vec2(e.x,0.0)).b-texture2D(uWay,uv-vec2(e.x,0.0)).b,texture2D(uWay,uv+vec2(0.0,e.y)).b-texture2D(uWay,uv-vec2(0.0,e.y)).b);float h=vLw.y-vLw.w,l=length(g);
 vec3 L=normalize(vec3(g.x/max(l,.001)*min(1.0,l*9.0),clamp((2.9-h)*.3,-.45,.6),g.y/max(l,.001)*min(1.0,l*9.0))+1e-4);return uNacht*b*(.22+.95*max(0.0,dot(n,L)))*(1.0-smoothstep(3.0,8.5,h))*vec3(1.05,.56,.23);}`)
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*1.1/(1.0+2.0*diffuseColor.g)*late(inverseTransformDirection(normal,viewMatrix));')}
