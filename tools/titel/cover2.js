for(const e of G.ents.slice())if(e._t)removeEnt(e);const X=2000,Y=1900;
for(const e of G.ents.slice())if(!e.dead&&((e.kind==='node'&&!e.sea&&Math.hypot(e.x-X,(e.y-(Y-220))*.95)<470)||e.kind==='animal'))removeEnt(e);G.ents=G.ents.filter(e=>!e.dead);G.sites=[];
G.epoch[0]=6;G.t=1480;const B=(t,x,y,ep)=>{const b=addBld(t,0,X+x,Y-y,true);b.lvl=ep;b._t=1;b.done=true;return b},U=(t,x,y,ep,fx)=>{const u=addUnit(t,0,X+x,Y-y);u.lvl=ep;u._t=1;u.fa=-1.57+(fx||0);u.state='idle';return u};
B('house',-175,250,0);B('house',-255,330,1);B('tower',-125,430,1);B('barracks',-330,440,0);
B('castle',0,520,4);B('house',-85,400,3);B('house',95,390,4);
B('refinery',300,430,6);B('house',190,300,5);B('house',330,320,6);B('tower',150,470,6);

const R=(t,n,x,y,ep,fx,dx,dy)=>{for(let i=0;i<n;i++)U(t,x+(i%4)*dx-(i/4|0)*4,y-(i/4|0)*dy,ep,fx)};
R('club',8,-150,190,0,.5,15,14);R('spear',8,-85,175,1,.3,15,14);R('sword',8,-22,180,2,.1,15,14);R('knight',4,45,190,3,0,20,20);R('musket',8,85,165,4,-.2,15,14);R('assault',8,150,180,6,-.4,15,14);
U('tank',150,235,6,-.5);U('tank',190,225,6,-.5);U('plane',235,330,6,2.75);U('plane',160,420,6,2.75);
for(const[x,y]of[[-215,215],[-240,260],[-270,225],[245,215],[260,250]])B('house',x,y,x<0?0:5);B('hq',-235,410,1);B('farm',-150,300,2);B('market',30,300,4);B('barracks',235,420,5);B('house',-30,360,4);B('store',140,330,5);B('tower',-300,250,0);
U('scout',0,-110,6)

r3.scene.onBeforeRender=()=>{let i=0;for(const e of G.ents)if(e.type==='plane'&&!e.dead){const o=R3.reg.get(entKey(e));if(o){o.obj.position.y=[20,23.5][i%2];o.obj.rotation.x=.25;o.obj.scale.setScalar(1.15);o.obj.updateMatrixWorld(true)}i++}};
