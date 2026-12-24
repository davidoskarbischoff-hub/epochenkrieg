/* Epochenkrieg – Wegenetz der Siedlungen (WEGE). Jedes fertige Gebäude sucht von seiner Tür aus den bequemsten Weg zum schon vorhandenen Netz; Wurzel ist der Platz
   vor dem Hauptlager. Dadurch entstehen von selbst Hauptstrassen und Abzweige, die um Häuser, Bäume und Mauern herum und durch Tore führen.
   Belag nach Stufe des Hauptlagers: Trampelpfad (I, II), Kies (III), Kopfstein (IV, V), Bogenpflaster mit Bordstein (VI, VII); ab IV liegt auch ein Vorplatz um die Gebäude.
   Nur Darstellung, je Rechner für sich, nicht im Spielstand (wird beim Laden neu gerechnet) und ohne Einfluss auf die Spielrechnung. Gegnerische Wege erst, wenn das Gebäude gesehen wurde.
   Ergebnis = Bild U.uWay für den Boden-Shader (terrain3d.js): R = Abstandsmass (0,5 = Wegrand), G = Belag (0, 85, 170, 255), B = Laternenschein, A = Kontaktschatten (beides von deko.js über WEGE.schmuck). `ver` zählt bei jedem neuen Netz hoch. */
'use strict';
const WEGE=(()=>{
  const C=5,KL=[0,0,1,2,2,3,3],HB=[7,8.5,10,11,12,14,15];/* Rasterweite in px, Belag und halbe Wegbreite je Zeitalter */
  const OHNE={wall:1,gate:1,trench:1};/* bekommen keinen eigenen Weg */
  const HOF={hq:[1.5,1.62,.3],castle:[1.22,1.26,.1],wonder:[1.35,1.5,.25],market:[1.5,1.45,.1],barracks:[1.18,1.26,.14],airfield:[1.3,1.3,0],refinery:[1.32,1.32,0],house:[1.16,1.22,.1],store:[1.2,1.3,.12],tower:[1.35,1.35,0]};/* Vorplatz: halbe Breite, halbe Tiefe, Versatz nach vorn (in Radien) */
  let gG=null,gw=0,gh=0,ziel=null,buf=null,tex=null,t=0,sig='',bau=null,netz=[null,null],fade=false,last=-9,now=0,ver=0;
  function init(){gG=G;gw=Math.ceil(W/C);gh=Math.ceil(H/C);const n=gw*gh*4;ziel=new Uint8Array(n);buf=new Uint8Array(n);if(tex)tex.dispose();
    tex=new THREE.DataTexture(buf,gw,gh,THREE.RGBAFormat);tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;sig='';bau=null;netz=[null,null];fade=false;last=-9;
    scan();if(bau){arbeit(40);if(!bau){for(let i=0;i<n;i++)buf[i]=ziel[i];fade=false;tex.needsUpdate=true}}return tex}
  /* Welche Gebäude gehören dazu? Änderung → Netz im Hintergrund neu rechnen und danach weich überblenden */
  function scan(){let s='';const L=[[],[]];for(const e of G.ents){if(e.kind!=='bld'||e.dead||!e.built||e.team>1||e.team<0||OHNE[e.type])continue;if(e.team===1&&!e._wg){if(!shown(e))continue;e._wg=1}L[e.team].push(e);s+=e.id+(e.type==='hq'?'h'+e.lvl:'')+','}
    if(s===sig||now-last<3)return;sig=s;last=now;bau={L,k:0,i:0,netz:[null,null],mark:null}}
  const nz=(x,y)=>{const f=(a,b)=>{let k=Math.imul(a,374761393)^Math.imul(b,668265263);k=Math.imul(k^(k>>>13),1274126177);return((k^(k>>>16))>>>0)/4294967296},a=Math.floor(x),b=Math.floor(y),u=ss(x-a),v=ss(y-b);return(f(a,b)*(1-u)+f(a+1,b)*u)*(1-v)+(f(a,b+1)*(1-u)+f(a+1,b+1)*u)*v};
  const offen=i=>navOpen(i,'dry');
  function arbeit(ms){const t0=performance.now();while(bau){const b=bau;if(b.k>1){netz=b.netz;bau=null;zeichne();return}
      const L=b.L[b.k];if(!b.mark){/* Wurzel: Hauptlager, sonst das erste Gebäude */const hq=L.find(e=>e.type==='hq')||L[0];if(!hq){b.k++;continue}b.hq=hq;b.lv=Math.min(6,(L.find(e=>e.type==='hq')||{lvl:0}).lvl||0);L.sort((p,q)=>Math.hypot(p.x-hq.x,p.y-hq.y)-Math.hypot(q.x-hq.x,q.y-hq.y)||p.id-q.id);b.mark=new Uint8Array(NW*NH);b.i=0;b.netz[b.k]={L,hq,lv:b.lv,W:[]};
        const R=hq.r+16;for(let y=hq.y-R;y<=hq.y+R;y+=NS)for(let x=hq.x-R;x<=hq.x+R;x+=NS)if(x>0&&y>0&&x<W&&y<H&&Math.hypot(x-hq.x,y-hq.y)<=R)b.mark[navCell(x,y)]=1}
      if(b.i>=L.length){b.k++;b.mark=null;continue}
      const e=L[b.i++];if(e!==b.hq){const p=weg(e,b.mark,KL[b.lv]);if(p)b.netz[b.k].W.push(p)}
      if(performance.now()-t0>ms)return}}
  /* Suche ohne festes Ziel: von der Tür (Südseite) aus zum nächsten Feld des Netzes */
  const N8=[[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]];let D=null,P=null,S=null,gen=0,HI=new Int32Array(8192),HF=new Float32Array(8192);
  function weg(e,mark,kl){if(!D||D.length!==NW*NH){D=new Float32Array(NW*NH);P=new Int32Array(NW*NH);S=new Uint32Array(NW*NH);gen=0}
    let s=-1,bd=1e9;const R=e.r+44,dw=hausDreh(e),tx=e.x+Math.sin(dw)*(e.r+9),ty=e.y+Math.cos(dw)*(e.r+9);/* Tür, mit dem Haus gedreht */for(let y=e.y-R;y<=e.y+R;y+=NS)for(let x=e.x-R;x<=e.x+R;x+=NS){if(x<0||y<0||x>=W||y>=H)continue;const i=navCell(x,y);if(!offen(i))continue;const d=e.type==='farm'?Math.hypot(x-e.x,y-e.y):Math.hypot(x-tx,y-ty);if(d<bd){bd=d;s=i}}
    if(s<0||bd>e.r+40)return null;gen+=2;let hn=0;const G0=gen,G1=gen+1;
    const push=(i,v)=>{if(hn>=HI.length)return;let k=hn++;while(k>0){const q=(k-1)>>1;if(HF[q]<=v)break;HI[k]=HI[q];HF[k]=HF[q];k=q}HI[k]=i;HF[k]=v},pop=()=>{const r=HI[0];hn--;if(hn>0){const li=HI[hn],lf=HF[hn];let k=0;for(;;){const l=2*k+1;if(l>=hn)break;const m=l+1<hn&&HF[l+1]<HF[l]?l+1:l;if(HF[m]>=lf)break;HI[k]=HI[m];HF[k]=HF[m];k=m}HI[k]=li;HF[k]=lf}return r};
    D[s]=0;P[s]=-1;S[s]=G0;push(s,0);let z=-1,n=0;const kr=kl<2?1.1:.25;/* frühe Pfade schlängeln sich, Strassen laufen gerade */
    while(hn&&n++<6000){const i=pop();if(S[i]===G1)continue;S[i]=G1;if(mark[i]){z=i;break}const x=i%NW,y=(i/NW)|0,h=hAt((x+.5)*NS,(y+.5)*NS);
      for(const[dx,dy,c]of N8){const a=x+dx,b=y+dy;if(a<1||b<1||a>=NW-1||b>=NH-1)continue;const j=b*NW+a;if(S[j]===G1||!offen(j)||(c>1&&(!offen(y*NW+a)||!offen(b*NW+x))))continue;
        let f=1+kr*nz(a*.17,b*.17);for(const o of[1,-1,NW,-NW])if(!offen(j+o))f+=.3;f+=Math.abs(hAt((a+.5)*NS,(b+.5)*NS)-h)*2.4;const d=D[i]+c*f;if(S[j]!==G0||d<D[j]){S[j]=G0;D[j]=d;P[j]=i;push(j,d)}}}
    if(z<0)return null;const Z=[];for(let i=z;i>=0;i=P[i]){mark[i]=1;Z.push(i)}Z.reverse();
    let p=Z.filter((_,i)=>i===0||i===Z.length-1||i%3===0).map(i=>[(i%NW+.5)*NS,(((i/NW)|0)+.5)*NS]);if(e.type!=='farm')p.unshift([e.x+Math.sin(dw)*e.r*.6,e.y+Math.cos(dw)*e.r*.6]);
    for(let r=0;r<3;r++){const q=[p[0]];for(let i=0;i<p.length-1;i++){const a=p[i],b=p[i+1];q.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75])}q.push(p[p.length-1]);p=q}
    return{id:e.id,p}}
  /* Netz ins Raster malen: v = 0,5 am Wegrand, 1 in der Mitte, 0 eine halbe Wegbreite weiter draussen */
  function zeichne(){ver++;for(let i=0;i<ziel.length;i+=4)ziel[i]=ziel[i+1]=0;const set=(X,Y,v,k)=>{const i=(Y*gw+X)*4,a=v<=0?0:v>=1?255:v*255;if(a>ziel[i]||!ziel[i+1])ziel[i+1]=k;if(a>ziel[i])ziel[i]=a};
    for(const N of netz){if(!N)continue;const hw=HB[N.lv],k=KL[N.lv]*85,M=2*hw+12;
      for(const w of N.W)for(let i=0;i<w.p.length-1;i++){const[ax,ay]=w.p[i],[bx,by]=w.p[i+1],dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy||1,x0=Math.max(0,((Math.min(ax,bx)-M)/C)|0),x1=Math.min(gw-1,((Math.max(ax,bx)+M)/C)|0),y0=Math.max(0,((Math.min(ay,by)-M)/C)|0),y1=Math.min(gh-1,((Math.max(ay,by)+M)/C)|0);
        for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const px=(X+.5)*C-ax,py=(Y+.5)*C-ay,u=Math.max(0,Math.min(1,(px*dx+py*dy)/l2)),d=Math.hypot(px-dx*u,py-dy*u);if(d<M)set(X,Y,.5+(hw-d)/(2*hw),k)}}
      if(k>=85)for(const e of N.L){const h=HOF[e.type];if(!h||(k<170&&e.type!=='hq'&&e.type!=='market'))continue;const a=e.r*h[0]*(k<170?.86:1),b=e.r*h[1]*(k<170?.86:1),cy=e.y+e.r*h[2],q=k<170?a*.8:7;/* abgerundetes Rechteck */
        const x0=Math.max(0,((e.x-a-M)/C)|0),x1=Math.min(gw-1,((e.x+a+M)/C)|0),y0=Math.max(0,((cy-b-M)/C)|0),y1=Math.min(gh-1,((cy+b+M)/C)|0);for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++){const u=Math.abs((X+.5)*C-e.x)-a+q,v=Math.abs((Y+.5)*C-cy)-b+q,d=Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(0,Math.max(u,v))-q;set(X,Y,.5-d/(2*hw),k)}}
      for(const e of N.L)if(e.type==='farm'){const a=e.r*1.02,x0=Math.max(0,((e.x-a)/C)|0),x1=Math.min(gw-1,((e.x+a)/C)|0),y0=Math.max(0,((e.y-a)/C)|0),y1=Math.min(gh-1,((e.y+a)/C)|0);for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++)ziel[(Y*gw+X)*4]=0}}
    fade=true}
  function blende(){let an=false;for(let i=0,n=buf.length;i<n;i+=4){const a=buf[i],b=ziel[i];if(a!==b){an=true;buf[i]=a<b?Math.min(b,a+9):Math.max(b,a-2)}const c=buf[i+1],d=ziel[i+1];if(c!==d&&(d||!buf[i])){an=true;buf[i+1]=!a?d:c<d?Math.min(d,c+4):Math.max(d,c-4)}for(let q=i+2;q<i+4;q++){const e=buf[q],f=ziel[q];if(e!==f){an=true;buf[q]=e<f?Math.min(f,e+26):Math.max(f,e-26)}}}
    fade=an;tex.needsUpdate=true}
  function tick(dt){if(!G||!tex)return;if(gG!==G)return;now+=dt;t-=dt;if(t>0)return;t=.2;if(!bau)scan();if(bau)arbeit(3);if(fade)blende()}
  /* 0 = Wiese, 1 = Weg (Gras und Blumen halten Abstand) */
  const at=(x,y)=>{if(!buf||gG!==G)return 0;const i=(Math.min(gh-1,(y/C)|0)*gw+Math.min(gw-1,(x/C)|0))*4,v=buf[i];return v>112||buf[i+3]>120?1:v/255*.7};
  /* Schmuck (deko.js): L = Lichtkreise [x, y, Radius px, Stärke 0..1] → B, S = Standflächen [x, y, halbe Breite, halbe Tiefe] → A (Kontaktschatten, dort wächst auch kein Gras) */
  function schmuck(L,S){if(!ziel)return;for(let i=2;i<ziel.length;i+=4)ziel[i]=ziel[i+1]=0;
    const feld=(x,y,a,b,f)=>{const x0=Math.max(0,((x-a)/C)|0),x1=Math.min(gw-1,((x+a)/C)|0),y0=Math.max(0,((y-b)/C)|0),y1=Math.min(gh-1,((y+b)/C)|0);for(let Y=y0;Y<=y1;Y++)for(let X=x0;X<=x1;X++)f((Y*gw+X)*4,(X+.5)*C-x,(Y+.5)*C-y)};
    for(const[x,y,r,v]of L)feld(x,y,r,r,(i,u,w)=>{const q=1-(u*u+w*w)/(r*r);if(q>0)ziel[i+2]=Math.min(255,ziel[i+2]+q*q*v*255)});
    for(const[x,y,a,b]of S)feld(x,y,a+8,b+8,(i,u,w)=>{const d=Math.hypot(Math.max(0,Math.abs(u)-a+2),Math.max(0,Math.abs(w)-b+2)),q=Math.max(0,1-d/8);if(q>0)ziel[i+3]=Math.max(ziel[i+3],q*255)});fade=true}
  return{init,tick,at,schmuck,HB,HOF,get ver(){return ver},get netz(){return netz},get tex(){return tex},fertig(){last=-9;now+=9;scan();if(bau)arbeit(1e4);if(buf){buf.set(ziel);fade=false;tex.needsUpdate=true}}}})();
