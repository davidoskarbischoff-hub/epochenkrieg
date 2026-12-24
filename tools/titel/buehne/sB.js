TAG(1.6,.85,0,15,112,1.6,1.15);
G.epoch=[3,3];const f=FREI(300,420);const X=f[1],Y=f[2];RAUM(X,Y-80,400);
const c=B_('castle',X+80,Y-335,3,1);const t1=B_('tower',X-110,Y-300,3,1),t2=B_('tower',X+290,Y-330,3,1);
VOR.push(()=>{for(const[b,k]of[[c,2],[t1,1.5],[t2,1.5]]){const o=R3.reg.get(entKey(b));if(o){o.obj.scale.setScalar(k);o.obj.updateMatrixWorld(true)}}});
for(const[a,b]of[[-58,22],[-30,2],[-84,-6],[-56,-30],[-100,-36],[-16,-32],[-126,2]])U_('knight',X+a,Y+b,3,-.95);
for(let i=0;i<12;i++)U_('sword',X+16+(i%4)*17+(i/4|0)*7,Y-4-(i/4|0)*22,3,-1.5);
for(let i=0;i<10;i++)U_('spear',X+88+(i%5)*17,Y-6-(i/5|0)*22,3,-1.7);
for(let i=0;i<8;i++)U_('sword',X-50+i*24,Y-118-(i%2)*10,3,1.5,1);
U_('catapult',X+150,Y-66,3,-1.8);U_('catapult',X+205,Y-84,3,-1.8);
G.t=300;BK={e:[X-60,Y+74,3.0],l:[X+30,Y-140,7.0],fov:46};LOS();window.BEW=1;return f
