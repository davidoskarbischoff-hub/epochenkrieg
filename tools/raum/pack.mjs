// Raum-GLB verkleinern: node pack.mjs ein.glb aus.glb   (npm: @gltf-transform/*, sharp, meshoptimizer; im Ordner mit node_modules starten)
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS,EXTTextureWebP} from '@gltf-transform/extensions';import {reorder,quantize,prune,dedup,weld} from '@gltf-transform/functions';import {MeshoptEncoder} from 'meshoptimizer';import sharp from 'sharp';
await MeshoptEncoder.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS),[,,i,o]=process.argv,d=await io.read(i);const R=d.getRoot();
const GROSS=/tischplatte|herringbone|teppich|stone_wall|bild_|deckel|tapete|dark_paneled|dark_wood|nacht/;
/* Nur, was die Beleuchtung braucht: Glanz, Tönung, Normalen; Zusätze (Klarlack, Durchsicht, ior) weg, Flächen einseitig */
for(const m of R.listMaterials()){for(const e of m.listExtensions())if(!/unlit/i.test(e.extensionName))m.setExtension(e.extensionName,null);m.setOcclusionTexture(null)}
for(const m of R.listMeshes())for(const p of m.listPrimitives()){const a=p.getAttribute('_L');if(a){const s=a.getArray(),q=new Uint8Array(s.length);for(let k=0;k<s.length;k++)q[k]=Math.round(Math.min(1,Math.max(0,s[k]))*255);a.setArray(q).setNormalized(true)}}
await d.transform(dedup(),prune({keepAttributes:true}));d.createExtension(EXTTextureWebP).setRequired(true);
const use=new Map();for(const m of R.listMaterials()){const g=GROSS.test(m.getName()),t=(x,k)=>{if(x)use.set(x,Math.max(use.get(x)||0,k))};t(m.getBaseColorTexture(),g?1024:512);t(m.getNormalTexture(),g?1024:512);t(m.getMetallicRoughnessTexture(),256);t(m.getEmissiveTexture(),512)}
/* Farbkorrektur: Mahagoni weniger rot, Gemälde nicht überstrahlt, Nacht kühl und ruhig */
const FK=[[/dark_wood|tischplatte/,{saturation:.58,brightness:1.12}],[/book|buch/,{saturation:.85,brightness:1.35}],[/bild_bild/,{brightness:.8,saturation:.9}],[/cabinet_01_[ab]/,{brightness:1.15,saturation:.9}],[/nacht/,{saturation:.55,brightness:.85}]],fk=new Map();for(const m of R.listMaterials()){const t=m.getBaseColorTexture(),f=FK.find(x=>x[0].test(m.getName()));if(t&&f)fk.set(t,f[1])}
for(const[t,k]of use){const n=/nor/.test(t.getName()||'')?84:80;t.setImage(new Uint8Array(await sharp(t.getImage()).resize(k,k,{fit:'inside',withoutEnlargement:true}).modulate(fk.get(t)||{}).webp({quality:n}).toBuffer())).setMimeType('image/webp')}
await d.transform(reorder({encoder:MeshoptEncoder}),quantize({quantizePosition:16,quantizeTexcoord:16,quantizeNormal:8,pattern:/^(POSITION|NORMAL|TEXCOORD_0)$/}));await io.write(o,d);
let tri=0;for(const m of R.listMeshes())for(const p of m.listPrimitives())tri+=p.getIndices().getCount()/3;console.log('Dreiecke',tri,'Material',R.listMaterials().length,'Bilder',R.listTextures().length)
