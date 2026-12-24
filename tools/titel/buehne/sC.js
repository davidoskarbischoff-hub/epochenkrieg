TAG(1.4,.8,0,14,42,1.8,1.2);
G.epoch=[6,6];const f=FREI(300,360);const X=f[1],Y=f[2];RAUM(X,Y-80,420);
{const wr=TER.wear,wb=Math.ceil(W/10);for(let y=-420;y<140;y+=10)for(let x=-420;x<420;x+=10){const i=((Y+y)/10|0)*wb+((X+x)/10|0);wr[i]=.72+.28*Math.random()}}
for(const q of[['house',-150,-175],['barracks',95,-215],['house',-20,-235],['house',225,-190],['house',-250,-230],['house',10,-330]]){const b=B_(q[0],X+q[1],Y+q[2],5,1);b.hp*=.22}
for(let i=0;i<54;i++){const x=X-260+Math.random()*520,y=Y-190+Math.random()*250;TER.crater(x,y,8+Math.random()*13,true)}
U_('tank',X-88,Y-92,6,-1.1);U_('tank',X+118,Y-108,6,-1.75);
for(let i=0;i<14;i++)U_(['assault','rifle','rifle'][i%3],X-44+(i%7)*19+(i%2)*5,Y+22-(i/7|0)*26-(i%3)*9,6,-1.5);
for(let i=0;i<8;i++)U_('rifle',X-190+(i%4)*17,Y-60-(i/4|0)*20,6,-1.4);
for(let i=0;i<8;i++)U_('rifle',X-90+i*28,Y-190-(i%2)*14,6,1.5,1);
U_('plane',X+30,Y-150,6,-.35);U_('plane',X+120,Y-230,6,-.3);U_('plane',X-70,Y-260,6,-.4);
VOR.push(()=>{let i=0;for(const e of G.ents)if(e.type==='plane'&&!e.dead){const o=R3.reg.get(entKey(e));if(o){o.obj.position.y=[15,21,23][i%3];o.obj.rotation.x=.24;o.obj.updateMatrixWorld(true)}i++}});
G.t=300;BK={e:[X-14,Y+72,2.4],l:[X+16,Y-140,7.0],fov:50};LOS();window.BEW=1;return f
