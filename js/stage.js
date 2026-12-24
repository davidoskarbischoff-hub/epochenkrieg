/* Bühne für Startbild und Hauptmenü: bildfüllende Szenen aus dem Spiel (images/start/*.webp), je zwei Ebenen (Himmel zieht langsam, Vordergrund bewegt sich mit der Maus),
   Funkenflug als kleines 2D-Canvas. Solange die Bühne steht, zeichnet main.js die 3D-Welt nicht (STAGE.idle), das spart Leistung im Menü.
   Bilder bauen: tools/titel/ (Szenen im Spiel aufstellen, Himmel tauschen, Farbe). */
'use strict';
const STAGE=(()=>{
  const SC=[{k:'stein',t:'Steinzeit',q:'Am Anfang war der Löffel. Dann war er weg.'},{k:'burg',t:'Mittelalter',q:'Es wurde verhandelt. Mit einem Rammbock.'},{k:'krieg',t:'Weltkriegszeit',q:'Tausende Jahre Fortschritt, und niemand hat mal im Schrank nachgesehen.'}];
  let el=null,on=false,cur=-1,tm=0,cv=null,cx=null,P=[],mx=0,my=0,px=0,py=0,warm=0,push=0,pushT=0,lt=0,cb=null;
  const logo='<svg class="wap" viewBox="0 0 120 120" aria-hidden="true"><defs><linearGradient id="wapG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset=".45" stop-color="#e2b75f"/><stop offset="1" stop-color="#8a5a20"/></linearGradient><linearGradient id="wapB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#27395c"/><stop offset=".5" stop-color="#16223b"/><stop offset=".5" stop-color="#5d1d1b"/><stop offset="1" stop-color="#3a100f"/></linearGradient></defs>'
    +'<path d="M60 8c14 7 28 9 43 8 2 42-9 74-43 96C26 90 15 58 17 16c15 1 29-1 43-8z" fill="url(#wapB)" stroke="url(#wapG)" stroke-width="3.5"/><path d="M60 15c12 6 24 8 37 7 1 36-8 64-37 83C31 86 22 58 23 22c13 1 25-1 37-7z" fill="none" stroke="url(#wapG)" stroke-width="1" opacity=".7"/>'
    +'<g fill="url(#wapG)" stroke="#1a0f06" stroke-width="1.1" stroke-linejoin="round"><g transform="rotate(38 60 58)"><path d="M57.4 14l2.6-6 2.6 6v56h-5.2z"/><path d="M47 70h26v4.5H47z"/><path d="M57.6 74.500h4.800V90h-4.800z"/><circle cx="60" cy="93" r="4"/></g>'
    +'<g transform="rotate(-38 60 58)"><path d="M58 44h4l1.600 46a3.600 3.600 0 0 1-7.200 0z"/><path d="M60 8c8 0 12.500 9 12.500 18.500S67 45 60 45s-12.500-9-12.500-18.500S52 8 60 8z"/><path d="M60 13c5 0 8 6.500 8 13s-3.300 13-8 13-8-6.500-8-13 3-13 8-13z" fill="#7a4d1a" stroke="none" opacity=".55"/></g></g></svg>';
  function build(){if(el)return;el=document.createElement('div');el.id='stage';el.hidden=true;
    el.innerHTML=SC.map(s=>`<div class="st-s" data-k="${s.k}"><div class="st-f"><img class="st-sky" alt="" decoding="async"><img class="st-fg" alt="" decoding="async"></div></div>`).join('')+'<canvas class="st-em"></canvas><div class="st-sh"></div>';
    const v=document.getElementById('view');v.insertBefore(el,document.getElementById('overlay'));cv=el.querySelector('canvas');cx=cv.getContext('2d');
    addEventListener('mousemove',e=>{mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1})}
  const img=i=>{const s=el.children[i],[a,b]=s.querySelectorAll('img'),k=SC[i].k;if(s.dataset.l)return s._p;s.dataset.l=1;a.src=`images/start/${k}-himmel.webp`;b.src=`images/start/${k}.webp`;return s._p=Promise.all([a,b].map(m=>m.decode?m.decode().catch(()=>{}):0))};
  function go(i,fast){i=(i+SC.length)%SC.length;if(i===cur)return;const n=cur=i;img(i).then(()=>{if(n!==cur)return;for(let k=0;k<SC.length;k++)el.children[k].classList.toggle('on',k===i);if(cb)cb(SC[i],i);img((i+1)%SC.length)});tm=performance.now()+(fast?9000:15000)}
  function loop(){if(!on)return;requestAnimationFrame(loop);const now=performance.now(),dt=Math.min(.05,(now-lt)/1000||.016);lt=now;if(now>tm&&!push)go(cur+1);
    px+=(mx-px)*Math.min(1,dt*2.2);py+=(my-py)*Math.min(1,dt*2.2);if(push)pushT=Math.min(1,pushT+dt/.9);const z=1+pushT*pushT*.35;
    const f=el.children[cur]&&el.children[cur].firstChild;if(f){f.style.setProperty('--px',(-px*14).toFixed(1)+'px');f.style.setProperty('--py',(-py*8).toFixed(1)+'px');f.style.setProperty('--z',z.toFixed(4))}
    const w=el.clientWidth,h=el.clientHeight;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
    cx.clearRect(0,0,w,h);cx.globalCompositeOperation='lighter';const N=Math.min(70,w/22|0);while(P.length<N)P.push({x:Math.random()*w,y:h*(.3+Math.random()*.8),v:12+Math.random()*34,s:.6+Math.random()*1.7,p:Math.random()*9,l:Math.random()});
    for(const p of P){p.l+=dt*.13;p.y-=p.v*dt;p.x+=(14+Math.sin(now/900+p.p)*16)*dt;if(p.l>1||p.y<-10){p.x=Math.random()*w*1.1-w*.1;p.y=h*(.55+Math.random()*.5);p.l=0}const a=Math.sin(p.l*Math.PI)*(.55+.45*Math.sin(now/130+p.p*7));if(a<=0)continue;
      const r=p.s*4.5,g=cx.createRadialGradient(p.x,p.y,0,p.x,p.y,r);g.addColorStop(0,`rgba(255,214,140,${a*.95})`);g.addColorStop(.25,`rgba(255,140,50,${a*.5})`);g.addColorStop(1,'rgba(255,90,20,0)');cx.fillStyle=g;cx.fillRect(p.x-r,p.y-r,r*2,r*2)}}
  const api={SC,logo,get on(){return on},
    /* 3D-Welt ruht hinter der Bühne; ein paar Bilder vorab zeichnen, damit alles übersetzt ist, wenn sie aufgeht */
    get idle(){if(!on||push)return false;if(!document.body.classList.contains('mm')){api.hide();return false}return warm<=0},prep(n){warm=Math.max(warm,n||4)},drawn(){if(on&&warm>0)warm--},
    show(){build();el.hidden=false;el.classList.remove('weg');push=0;pushT=0;if(!on){on=true;lt=performance.now();if(cur<0)go(0,true);else tm=performance.now()+12000;requestAnimationFrame(loop)}document.body.classList.add('art')},
    /* aufblenden: Fahrt ins Bild, dahinter erscheint das Spielzimmer */
    hide(slow){if(!el||!on)return;document.body.classList.remove('art');if(!slow){on=false;el.hidden=true;return}push=1;el.classList.add('weg');setTimeout(()=>{if(push){on=false;push=0;pushT=0;el.hidden=true}},1000)},
    go,next:()=>go(cur+1),get cur(){return cur},onScene(f){cb=f;if(cur>=0&&f)f(SC[cur],cur)}};return api})();
