TAG(1.2,.95,0,12,40,1.5,1.12);
G.epoch=[0,0];const f=FREI(260,300);const X=f[1],Y=f[2];RAUM(X,Y-60,300);
const h=B_('hq',X+40,Y-190,0);B_('house',X-120,Y-150,0);B_('house',X-185,Y-70,0);B_('house',X+165,Y-120,0);B_('house',X-60,Y-280,0);B_('barracks',X+215,Y-220,0);
for(let i=0;i<7;i++){const a=i/7*5+1.2,x=X-30+Math.cos(a)*24,y=Y-75+Math.sin(a)*20;U_(['worker','club','worker','worker','spear','worker','club'][i],x,y,0,Math.atan2(Y-75-y,X-30-x))}
U_('club',X+42,Y-20,0,-2.2);U_('spear',X+58,Y-8,0,-2.4);U_('club',X+74,Y-22,0,-2.1);
const m=[['mammoth',X-330,Y-330],['mammoth',X-380,Y-300]];for(const[t,x,y]of m){try{const a=addAnimal(t,x,y);a.fa=.3;a._bk=1}catch(e){}}
G.t=300;BK={e:[X-32,Y+28,2.0],l:[X+6,Y-140,4.4],fov:46};window.XY=[X,Y];return [LOS(),f]
