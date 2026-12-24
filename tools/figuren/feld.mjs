// Bauernhof ohne das eingebaute Haus: node feld.mjs QUELLE.glb ZIEL.glb  (alle zusammenhaengenden Teile im Hausbereich fallen weg, dafuer steht eine Scheune aus waffen.mjs als Beiwerk)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {prune} from '@gltf-transform/functions';
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),[,,Q,Z]=process.argv,d=await io.read(Q);
const P=d.getRoot().listMeshes().flatMap(m=>m.listPrimitives());let b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];
for(const p of P)if(/^(Main|Walls)$/.test(p.getMaterial().getName())){const a=p.getAttribute('POSITION'),v=[];for(let i=0;i<a.getCount();i++){a.getElement(i,v);for(let k=0;k<3;k++){b[k]=Math.min(b[k],v[k]);b[k+3]=Math.max(b[k+3],v[k])}}}
console.log('Haus',b.map(x=>+(x*1000).toFixed(2)));
for(const p of P){const nm=p.getMaterial().getName(),a=p.getAttribute('POSITION'),I=p.getIndices().getArray(),n=a.getCount(),par=Array.from({length:n},(_,i)=>i),f=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i},key=new Map(),v=[];
 for(let i=0;i<n;i++){a.getElement(i,v);const k=v.map(x=>Math.round(x*2e6)).join();if(key.has(k))par[f(i)]=f(key.get(k));else key.set(k,i)}
 for(let t=0;t<I.length;t+=3){par[f(I[t+1])]=f(I[t]);par[f(I[t+2])]=f(I[t])}
 const C=new Map();for(let i=0;i<n;i++){a.getElement(i,v);const c=C.get(f(i))||C.set(f(i),[0,0,0,0]).get(f(i));for(let k=0;k<3;k++)c[k]+=v[k];c[3]++}
 const weg=r=>{if(nm==='Dirt')return false;const c=C.get(r),x=c[0]/c[3],y=c[1]/c[3];return x>b[0]&&x<b[3]&&y>b[1]&&y<b[4]};
 const o=[];for(let t=0;t<I.length;t+=3)if(!weg(f(I[t])))o.push(I[t],I[t+1],I[t+2]);console.log(nm,I.length/3,'->',o.length/3);if(o.length)p.getIndices().setArray(new Uint16Array(o));else p.dispose()}
await d.transform(prune());await io.write(Z,d);
