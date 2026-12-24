// Figuren verkleinern: node klein.mjs ein.glb aus.glb DREIECKE (npm: @gltf-transform/core extensions functions, meshoptimizer; NODE_PATH bzw. im Ordner mit node_modules starten)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTMeshoptCompression} from '@gltf-transform/extensions';import {reorder,quantize,prune,dedup} from '@gltf-transform/functions';import {MeshoptEncoder,MeshoptSimplifier} from 'meshoptimizer';
await MeshoptEncoder.ready;await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.encoder':MeshoptEncoder});
const [,,i,o,z]=process.argv,d=await io.read(i);let a=0,b=0;
for(const m of d.getRoot().listMeshes()){const P=m.listPrimitives(),T=P.map(p=>p.getIndices().getCount()/3),G=P.map(p=>p.getExtras().gew||1);
 /* Dreiecke nach Gewicht auf die Teile verteilen (Helm, Haar, Kleid ...), was ein Teil nicht braucht, bekommen die anderen */
 const B=T.map(()=>0);let rest=+z,offen=T.map((_,k)=>k);while(offen.length&&rest>1){const s=offen.reduce((x,k)=>x+G[k],0),r0=rest;let voll=[];for(const k of offen){const w=r0*G[k]/s,n=Math.min(T[k]-B[k],w);B[k]+=n;rest-=n;if(B[k]>=T[k]-.5)voll.push(k)}if(!voll.length)break;offen=offen.filter(k=>!voll.includes(k))}
 const byM=new Map();P.forEach((p,k)=>{const pos=p.getAttribute('POSITION').getArray(),n=p.getAttribute('NORMAL').getArray(),uv=p.getAttribute('TEXCOORD_0').getArray(),c=pos.length/3,at=new Float32Array(c*5);for(let i=0;i<c;i++)at.set([n[i*3],n[i*3+1],n[i*3+2],uv[i*2],uv[i*2+1]],i*5);
  const I=new Uint32Array(p.getIndices().getArray()),t=Math.floor(B[k])*3;let q=I;if(t<I.length){q=MeshoptSimplifier.simplifyWithAttributes(I,pos,3,at,5,[.15,.15,.15,.8,.8],null,t,1,[])[0];if(q.length>t*1.25)q=MeshoptSimplifier.simplifySloppy(I,pos,3,null,t,1)[0]}
  a+=I.length/3;b+=q.length/3;const M=p.getMaterial(),e=byM.get(M);if(e){e.I.push(...q);m.removePrimitive(p);p.dispose()}else byM.set(M,{p,I:[...q]})});
 for(const e of byM.values()){e.p.setExtras({});e.p.getIndices().setArray(new Uint32Array(e.I))}}
await d.transform(prune(),reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16,quantizeTexcoord:14,quantizeNormal:10,quantizeWeight:8,pattern:/^(NORMAL|TEXCOORD_\d|WEIGHTS_0)$/}));
d.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE});await io.write(o,d);console.log(o.split('/').pop(),a,'->',b)
