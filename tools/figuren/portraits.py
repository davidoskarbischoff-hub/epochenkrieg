"""Köpfe der Kampagne (nur für die Porträtbilder images/figuren, nicht im Spiel): python3 portraits.py QUELLE ZIEL [muster]"""
from figuren import *
import figuren
def br(m,n,t=None):
    m['teile'][-1]=dict(f=g(f'eyebrows/{n}/*.mhclo'),px=.6,**({'tint':t} if t else {}));return m
WEISS=[2.6,2.6,2.7];ROT=[1.15,.52,.3];GROB=dict(hautgain=[.98,.80,.74])
GR=dict(sat=0,norm=.62,tint=[1.,1.,1.02]);LW=lambda **o:H('faydaen_hair_1',**GR,**o);BW=lambda:H('bob01',**GR);KW=lambda:H('cortu_short_messy_hair',**GR)
def ew(t,**o):return mann(t,'d',M(0),**o)
def od(t,**o):
    o={'hautgain':[.96,.88,.82],**o};return br(frau(t,'w',**o),'eyebrow001',[1.5,.7,.4])
def gr(t,**o):return br(mann(t,'a',M(1.),**{**GROB,**o}),'eyebrow012',[.4,.35,.3])
RT=dict(sat=.25,tint=[1.45,.68,.38]);Z_=lambda:H('long01',**RT);HB=lambda:H('rehmanpolanski_hair_bun_brown',**RT)
S=lambda n,**o:K(n,**o)
FIG.clear();FIG.update({
 'p_ewald0':lambda:ew([w(MT,stoff='fell',gain=[1.35,1.3,1.25]),KW()]),
 'p_ewald1':lambda:ew([w(MT,stoff='leinen',gain=[1.25,1.15,.95]),KW()]),
 'p_ewald2':lambda:ew([w(VT,stoff='leinen',gain=[.55,.6,.7],dick=.009),K('donitz_monk_robe_hood_off',stoff='leinen',gain=[.6,.45,.35],dick=.01),KW()]),
 'p_ewald3':lambda:ew([w(VT,stoff='leinen',gain=[.62,.42,.3],dick=.009),K('donitz_monk_robe_hood_off',stoff='leinen',gain=[.62,.42,.3],dick=.012),KW()]),
 'p_ewald4':lambda:ew([K('mindfront_lusekofta',sat=0,norm=.28,tint=[.9,.8,1.],dick=.008),K('mindfront_fishing_hat_01',tint=[.5,.4,.45],dick=.004)]),
 'p_ewald5':lambda:ew([K('male_elegantsuit01',sat=.5),K('culturalibre_cl_bowler_hat')]),
 'p_ewald6':lambda:ew([K('male_casualsuit03',sat=.5,gain=[.9,.8,.7]),KW()]),
 'p_oda0':lambda:od([w(MT,stoff='fell',gain=[1.1,.95,.85]),Z_()],**braun),
 'p_oda1':lambda:od([w(MT,team=True,norm=.55),Z_()]),
 'p_oda2':lambda:od([w(MT,stoff='kette',falten=.5),w(AT,team=True,norm=.5,dick=.02,bis=1.1),Z_()]),
 'p_oda3':lambda:od([w(MT,team=True,norm=.45),K('elvs_charity_veil1'),Z_()]),
 'p_oda4':lambda:od([K(LB,rock=.5),K('toigo_bodice-style_top',stoff='leder',gain=.8,dick=.024),HB()]),
 'p_oda5':lambda:od([w('female_elegantsuit01',sat=.8),HB()]),
 'p_oda6':lambda:od([K('mindfront_lusekofta',team=True,norm=.38,dick=.008),HB()]),
 'p_grimbart0':lambda:gr([w(MT,stoff='fell',bis=1.02,gain=[.62,.55,.5]),w(AT,team=True,norm=.45,dick=.012),H('cortu_short_messy_hair',tint=[.42,.3,.24])]),
 'p_grimbart1':lambda:gr([w(MT,team=True),K('grinsegold_corinthian_helmet',stoff='stahl',tint=[1.0,.66,.3])]),
 'p_grimbart2':lambda:gr([w(VT,gain=1.5,dick=.009),w(AT,team=True,norm=.5,dick=.03,bis=1.1),K('maciekg_horned_helmet',stoff='stahl',falten=.3)]),
 'p_grimbart3':lambda:gr([w(VT,stoff='kette',falten=.5,dick=.009),w(VT,team=True,norm=.62,dick=.02,weste=1),K(HK,stoff='kette',dick=.004)]),
 'p_grimbart4':lambda:gr([K('mindfront_lusekofta',team=True,norm=.6,dick=.008),K('culturalibre_cl_don_quixote_hat',tint=[.45,.3,.28])]),
 'p_grimbart5':lambda:gr([K('male_elegantsuit01',sat=.6),K('elvs_tophat1')]),
 'p_grimbart6':lambda:gr([K('mindfront_lusekofta',team=True,norm=.4,dick=.008),K('mindfront_helmet_kz45',sat=0,norm=.3)]),
 'p_ulf1':lambda:br(mann([w(MT,stoff='leinen',gain=[1.2,1.0,.75]),H('cortu_short_messy_hair',tint=[1.5,1.15,.6])],'f',M(0)),'eyebrow002',[1.4,1.1,.7]),
 'p_ulf4':lambda:br(mann([K(SU,sat=0,norm=.6,tint=[1.1,1.05,.95],dick=.008),K('toigo_fisherman_sweater',sat=.5,dick=.012),H('cortu_short_messy_hair',tint=[1.5,1.15,.6])],'f',M(0)),'eyebrow002',[1.4,1.1,.7]),
 'p_bolle0':lambda:br(mann([w(MT,stoff='fell',gain=[1.2,.95,.6]),K('mrgreaterthan_m1_helmet',stoff='holz',tint=[1.25,.95,.65])],'c',M(1.)),'eyebrow012',[.3,.25,.2]),
 'p_hilde2':lambda:br(frau([w(MT,stoff='leinen',gain=[.8,.42,.4]),w(AT,norm=.4,sat=0,tint=[.75,.5,.6],dick=.02,bis=1.1),H('rehmanpolanski_hair_bun_brown',sat=0,norm=.62)],'v'),'eyebrow008',[1.7,1.7,1.7]),
 'p_quirl3':lambda:br(mann([w(VT,stoff='leinen',gain=[1.5,1.45,1.35],dick=.009),K('elvs_unisex_chef_hat_1')],'a',M(0)),'eyebrow011',[.6,.4,.3]),
})
# Gesichter: Verformungen ab Augenmitte (Meter), siehe gesicht() in mensch.py
FORM={
 'ewald':[(0,-.043,.047,.012,0,-.007,.009),(0,-.016,.033,.012,0,0,.006),(.045,-.058,-.014,.018,-.007,0,-.007),(.052,-.022,-.012,.014,.004,0,.004),(0,-.103,.024,.018,0,-.004,.007),(.025,-.071,.021,.010,.002,.004,0),(.016,.022,.024,.012,0,.004,.002),(.046,.022,.004,.012,0,-.003,0),(.075,-.01,-.08,.02,.006,.002,0)],
 'grimbart':[(.06,-.09,-.044,.030,.011,0,.004),(0,-.103,.024,.022,0,-.003,.011),(.013,-.046,.036,.010,.006,0,.002),(0,-.040,.047,.013,0,.001,.007),(0,-.012,.030,.010,0,0,.007),(.024,.020,.024,.014,0,-.006,.007),(.050,-.046,-.014,.022,.007,0,.004),(.05,-.15,-.09,.04,.014,0,.010),(.025,-.071,.021,.010,0,-.005,0)],
 'oda':[(.050,-.026,-.010,.016,.004,.002,.004),(.046,-.066,-.016,.020,-.004,0,-.003),(0,-.071,.032,.011,0,0,.003),(.025,-.071,.021,.009,.001,.003,0),(.045,.022,.006,.014,0,.004,.002),(0,-.103,.024,.016,0,-.002,.004)],
 'ulf':[(.070,-.010,-.080,.022,.012,.002,.004),(0,-.040,.047,.012,0,.004,.004),(0,-.103,.024,.022,0,.004,-.007),(.015,.024,.024,.012,0,.006,0),(.045,.024,.006,.013,0,-.004,0),(.030,-.002,.012,.010,0,.001,.002),(.05,-.05,-.014,.02,-.005,0,-.004)],
 'hilde':[(.050,-.044,-.010,.022,.008,-.004,.006),(0,-.040,.047,.011,0,-.002,.006),(.055,-.095,-.030,.025,.007,-.006,.004),(.025,-.071,.021,.010,.002,.005,0),(0,-.103,.024,.018,0,-.001,.006),(.040,.022,.010,.014,0,.003,0)],
 'quirl':[(.050,-.050,-.012,.024,.012,-.002,.008),(.050,-.110,-.030,.030,.012,-.008,.012),(0,-.040,.047,.013,0,.002,.008),(.013,-.046,.036,.010,.004,0,.001),(0,-.130,-.01,.03,0,-.010,.012),(.016,.022,.024,.012,0,.005,0)],
 'bolle':[(.060,-.085,-.040,.030,.008,0,.003),(.014,-.046,.036,.011,.005,0,.001),(0,-.071,.034,.013,0,0,.004),(.050,-.030,-.010,.018,.005,.002,.004),(.025,-.071,.021,.010,.003,.006,0)]}
AUGH=dict(f=g('eyes/high-poly/*.mhclo'),px=3.5)
def portrait(n):
    try:
        w=re.sub(r'^p_|\d+$','',n);m=FIG[n]();t=[q for q in m['teile'][:-2] if 'hair/' not in q['f'] and q.get('bis',9)>1.25]
        m['teile']=[dict(q,ab=max(q.get('ab',0),1.2)) for q in t]+[dict(AUGH,mat=g('eyes/materials/'+('brown' if w in('bolle','grimbart') else 'brownlight')+'.mhmat'))]
        m.update(hautab=1.2,hautpx=1.6,form=FORM[w]);B=bau(m,3072);B['namen']=['haut']+[q['f'] for q in m['teile']];r=schreiben(B,Z+'/'+n+'.glb',92)
        v=koerper(m['ziele']);p,R,k,off=skelett(v,m.get('h',1.80));o,e=augen(v,k,off);json.dump(dict(auge=o.tolist(),mass=e),open(Z+'/'+n+'.json','w'));return n,r
    except Exception as e:import traceback;return n,traceback.format_exc()[-900:]
if __name__=='__main__':
    pat=sys.argv[3] if len(sys.argv)>3 else '.'
    with Pool(2) as P:
        for r in P.imap_unordered(portrait,[n for n in FIG if re.search(pat,n)]):print(*r,flush=True)
