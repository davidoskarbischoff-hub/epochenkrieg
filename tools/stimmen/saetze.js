// Alle Sätze der Geschichte aus js/kapitel.js und js/chronist.js sammeln → auftrag.json (Aufruf: node saetze.js, braucht acorn und acorn-walk)
const a=require('acorn'),w=require('acorn-walk'),fs=require('fs');const R=__dirname+'/../../js/';
const F={e:'ewald',o:'oda',g:'grimbart',u:'ulf',q4:'ulf4',bo:'bolle',hi:'hilde',qu:'quirl'},out=[],skip=[];
const str=n=>n.type==='Literal'&&typeof n.value==='string'?n.value:n.type==='TemplateLiteral'&&!n.expressions.length?n.quasis[0].value.cooked:null;
const add=(who,A,src,f)=>{const s=A.map(str);if(s.length>=2&&s[0]!==null&&s[1]!==null)out.push({w:who,de:s[0],en:s[1],f});else skip.push(who+' '+src.slice(0,160))};
for(const f of['kapitel.js','chronist.js']){const s=fs.readFileSync(R+f,'utf8'),t=a.parse(s,{ecmaVersion:2023});
 const chron=f==='chronist.js';
 w.ancestor(t,{CallExpression(n){if(!chron&&n.callee.type==='Identifier'&&F[n.callee.name])add(F[n.callee.name],n.arguments,s.slice(n.start,n.end),f)},
  ObjectExpression(n){const p=k=>{const q=n.properties.find(q=>q.key&&(q.key.name===k||q.key.value===k));return q&&q.value},W=p('w'),x=p('x');if(p('steps'))for(const k of['x','end','fail']){const q=p(k);if(q&&q.type==='ArrayExpression')add('ewald',q.elements,k,f)}if(!W||!x||x.type!=='ArrayExpression')return;const who=str(W)||({GR:'grimbart',E:'ewald'})[W.name];if(who)add(who,x.elements,s.slice(n.start,n.end),f)},
  ArrayExpression(n,_,anc){if(!chron)return;const e=n.elements;if(e.length!==2||str(e[0])===null||str(e[1])===null)return;const par=anc[anc.length-2];if(par.type==='Property'&&par.key.name==='x')return;let grp='';for(const q of anc)if(q.type==='Property'&&q.key.name)grp=grp||q.key.name;let v='';for(const q of anc)if(q.type==='VariableDeclarator')v=q.id.name;out.push({w:'?'+v+':'+grp,de:str(e[0]),en:str(e[1]),f})}})}
const u=new Map();for(const l of out)u.set(l.w+l.de,l);const L=[...u.values()];
const c={};for(const l of L){c[l.w]=c[l.w]||[0,0];c[l.w][0]++;c[l.w][1]+=l.de.length}console.log(c,'gesamt',L.length,L.reduce((a,l)=>a+l.de.length+l.en.length,0));console.log(skip.join('\n'));
const H=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return(h>>>0).toString(36)}; // wie in js/stimmen.js
const o=[];for(const l of L){if(l.w.startsWith('?P')||!/\p{L}/u.test(l.de))continue;/* „…“ bleibt stumm */const w=l.w[0]==='?'?'ewald':l.w;o.push({id:w+'_'+H(l.de),w,de:l.de,en:l.en})}
fs.writeFileSync(__dirname+'/auftrag.json',JSON.stringify(o));console.log(o.length,'Sätze')
