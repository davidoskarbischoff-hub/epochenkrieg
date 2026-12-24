"""Alle Figuren: python3 figuren.py QUELLE ZIEL [name-Muster]  -> ZIEL/<name>.glb (roh, danach klein.mjs)"""
import sys;from multiprocessing import Pool
from mensch import *
def g(p):
    r=sorted(glob.glob(Q+'/a/'+p))
    if not r:raise SystemExit('FEHLT '+p)
    return r[0][len(Q)+3:]
def K(n,**o):return dict(f=g(f'clothes/{n}/*.mhclo'),**o)
def H(n,**o):return dict(f=g(f'hair/{n}/*.mhclo'),**o)
AUGE=dict(f=g('eyes/low-poly/*.mhclo'),mat=g('eyes/materials/brown.mhmat'),px=.5);BRAUE=dict(f=g('eyebrows/eyebrow001/*.mhclo'),px=.6)
MM='macrodetails/universal-male-young-maxmuscle-averageweight';M=lambda mus=.3,**k:{'macrodetails/caucasian-male-young':1,MM:mus,**k};MA={'macrodetails/african-male-young':1,MM:.35};F={'macrodetails/caucasian-female-young':1}
HAUT=dict(a='middleage_caucasian_male',b='young_caucasian_male',c='young_african_male',d='old_caucasian_male',e='young_asian_male',f='young_caucasian_male2',w='young_caucasian_female',v='middleage_caucasian_female')
def mann(teile,haut='a',z=None,**o):return dict(ziele=z or M(),haut=HAUT[haut],teile=teile+[AUGE,BRAUE],**o)
def frau(teile,haut='w',**o):return dict(ziele=F,haut=HAUT[haut],netz='female1605',h=1.70,teile=teile+[AUGE,BRAUE],**o)
VT='rehmanpolanski_viking_tunic';VP='rehmanpolanski_viking_pants';VB='rehmanpolanski_viking_boots';AT='drednicolson_asymmetric_tunic_and_sash';MB='punkduck_medieval_boots';MT='wdg_mycenaean_tunic'
BT='elvs_male_boho_top1';LB='punkduck_lace_up_blouse';RB='punkduck_riding_boots';BB='mindfront_shoes_biker_boots_male';WP='toigo_wool_pants';CS='dressupdoc_sandals1';SU='elvs_male_shirt_untucked_bd1';TK='elvs_male_tankshirt1';HK='donitz_monk_robe_hood'
braun=dict(hautgain=[.86,.74,.66]);son=dict(hautgain=[.92,.82,.74]);w=lambda n,**o:K(n,rock=.7,**o);P=lambda n=VP,**o:K(n,stiefel=1,**o)
def uni(hut,col,haut='b',ho=[.55,.52,.4],hose=WP):return mann([K(SU,team=True,norm=.55,dick=.008),P(hose,sat=0,norm=.42,tint=col),K(BB,stoff='leder',gain=[.34,.36,.4],dick=.008)]+hut,haut)
FIG={
 'stein_m1':lambda:mann([w(MT,stoff='fell'),H('sonntag78_junglebook_hair',tint=[.7,.5,.35])],'a',**braun),
 'stein_m2':lambda:mann([w(MT,stoff='fell',bis=1.02,gain=[.8,.7,.62]),H('cortu_short_messy_hair',tint=[.5,.38,.28])],'f',M(.5),hautgain=[.82,.7,.6]),
 'stein_m3':lambda:mann([w(MT,stoff='leder',gain=1.15),H('faydaen_hair_1',tint=[.5,.4,.3])],'d',**braun),
 'stein_w1':lambda:frau([w(MT,stoff='fell',gain=[1.15,1.05,.95]),H('o4saken_long01')],'w',**braun),
 'stein_w2':lambda:frau([w(MT,stoff='leder',gain=1.3),H('elvs_unkempt_french_braid')],'v',**braun),
 'stein_k':lambda:mann([w(MT,stoff='fell',bis=1.02,gain=[.62,.55,.5]),w(AT,team=True,norm=.45,dick=.012,bis=1.0),K(VB,stoff='fell'),H('sonntag78_junglebook_hair',tint=[.45,.32,.25])],'a',M(1.),**braun),
 'stein_h':lambda:mann([w(MT,stoff='fell',gain=[1.35,1.3,1.25]),K('elvs_basic_brave_feathers1'),H('o4saken_long01',tint=[1.6,1.6,1.6])],'d',M(0),**braun),
 'bronze_m1':lambda:mann([w(MT,stoff='leinen',gain=[1.2,1.0,.75]),K(CS),H('short02')],'a',**son),
 'bronze_m2':lambda:mann([w(MT,stoff='leinen',gain=[.8,.5,.36],bis=1.05),K(CS),H('short04')],'c',MA),
 'bronze_w1':lambda:frau([w(MT,stoff='leinen',gain=[1.2,.85,.65]),K('dressupdoc_sandals1'),H('rehmanpolanski_hair_bun_brown')],'w',**son),
 'bronze_k':lambda:mann([w(MT,team=True),K(TK,stoff='leder',dick=.02,gain=1.2),K('grinsegold_corinthian_helmet',stoff='stahl',tint=[1.0,.66,.3]),K(CS,gain=1.2)],'a',M(.6),**son),
 'bronze_b':lambda:mann([w(MT,team=True),K('maciekg_leather_helmet'),K(CS,gain=1.2)],'b',**son),
 'eisen_m1':lambda:mann([w(BT,stoff='leinen',gain=[.8,.75,.5]),P(),K(MB),H('short03',tint=[.8,.65,.5])],'b'),
 'eisen_m2':lambda:mann([K('toigo_fisherman_sweater',stoff='leinen',gain=[.95,.62,.42],dick=.012),P(stoff='leinen',gain=[.5,.45,.4]),K(MB),H('cortu_short_messy_hair',tint=[.9,.75,.55])],'d',M(0)),
 'eisen_w1':lambda:frau([w(MT,stoff='leinen',gain=[.55,.62,.5]),K(MB),H('ponytail01',tint=[1.5,1.2,.8])],'w'),
 'eisen_k':lambda:mann([w(VT,gain=1.5,dick=.009),w(AT,team=True,norm=.5,dick=.03,bis=1.1),P(),K(VB),K('maciekg_leather_helmet',stoff='stahl',falten=.3)],'a',M(.6)),
 'eisen_b':lambda:mann([w(BT,team=True,norm=.5),w(BT,stoff='leder',dick=.014,weste=1),K(HK,stoff='leder',dick=.006,gain=1.2),P(),K(MB)],'b'),
 'mittel_m1':lambda:mann([w(BT,stoff='leinen',gain=[1.25,1.15,.95]),w(BT,stoff='leder',dick=.014,gain=1.15,weste=1),P(stoff='leinen',gain=[.55,.5,.42]),K(MB),K('mindfront_fishing_hat_01',sat=0,tint=[3.4,2.6,1.6])],'a'),
 'mittel_m2':lambda:mann([w(VT,stoff='leinen',gain=[.6,.7,.8],dick=.009),K('donitz_monk_robe_hood_off',stoff='leinen',gain=[.9,.5,.35],dick=.008),P(),K(MB),H('bob02',tint=[.6,.45,.35])],'f'),
 'mittel_w1':lambda:frau([w(MT,stoff='leinen',gain=[.75,.32,.28]),K(MB),H('bob02',tint=[.8,.5,.3])],'v'),
 'mittel_k':lambda:mann([w(VT,stoff='kette',falten=.5,dick=.009),w(VT,team=True,norm=.62,dick=.02,weste=1),K(HK,stoff='kette',dick=.004),P(stoff='kette'),K(VB),K('javherre_casco_caballero_templario_templar_knight_helmet',stoff='stahl',falten=.4,dick=.012)],'a',M(.6)),
 'mittel_ritter':lambda:mann([w(VT,stoff='kette',falten=.5,dick=.009),w(VT,team=True,norm=.62,dick=.02,weste=1),P(stoff='stahl',falten=.35),K(VB,stoff='stahl',falten=.35),K('grinsegold_corinthian_helmet',stoff='stahl',falten=.4)],'a',M(.8)),
 'mittel_b':lambda:mann([w(VT,stoff='leder',gain=1.2,dick=.009),K(HK,team=True,norm=.5,dick=.008),P(stoff='leinen',gain=[.5,.52,.4]),K(MB)],'b'),
 'moench':lambda:mann([K('donitz_monk_robe',rock=.8,gain=1.7,dick=.026,gew=2.6),K('donitz_monk_robe_hood_down',gain=1.7,dick=.008),K(MB)],'d',M(0)),
 'ren_m1':lambda:mann([K(LB,rock=.5),P(gain=.8),K(MB),K('mindfront_fishing_hat_01',tint=[.8,.7,.6])],'a'),
 'ren_m2':lambda:mann([K(LB,rock=.5,gain=[.95,.85,.7]),K(LB,stoff='leder',gain=.8,dick=.014,weste=1,rock=.5),P(WP,sat=0,norm=.4,tint=[.9,.75,.6]),K(RB,dick=.008),H('short01')],'f'),
 'ren_w1':lambda:frau([w(MT,stoff='leinen',gain=[.45,.55,.75]),K('toigo_bodice-style_top',stoff='leder',gain=.8,dick=.024),K('elvs_flatshoe_plain1'),H('rehmanpolanski_hair_bun_brown',tint=[1.5,1.2,.8])],'w'),
 'ren_musk':lambda:mann([K('mindfront_lusekofta',team=True,norm=.6,dick=.008),P(WP,sat=0,norm=.5,tint=[1.0,.86,.66]),K(RB,dick=.008),K('mindfront_fishing_hat_01',tint=[.45,.4,.4],dick=.004),H('bob01',tint=[.7,.5,.4])],'b'),
 'ren_k':lambda:mann([K('mindfront_lusekofta',team=True,norm=.6,dick=.008),K('mindfront_lusekofta',stoff='stahl',falten=.3,dick=.024,weste=1),P(WP,sat=0,norm=.4,tint=[1.0,.8,.6]),K(RB,dick=.008),K('maciekg_leather_helmet',stoff='stahl',falten=.3)],'a',M(.6)),
 'ind_m1':lambda:mann([K('male_worksuit01',sat=.6,gain=[.7,.65,.6],stiefel=1),K('elvs_male_flat_cap1'),K(BB,stoff='leder',gain=[.34,.36,.4],dick=.008)],'a'),
 'ind_m2':lambda:mann([K(SU,sat=0,norm=.75,tint=[1.,.96,.88],dick=.006),P(WP,sat=0,norm=.35,tint=[1.0,.85,.7]),K(BB,stoff='leder',gain=[.34,.36,.4],dick=.008),K('culturalibre_cl_bowler_hat')],'f'),
 'ind_m3':lambda:mann([K('male_casualsuit03',sat=.4,gain=[.8,.7,.62],stiefel=1),K(BB,stoff='leder',gain=[.34,.36,.4],dick=.008),K('jujube_newsboy_cap',sat=0,norm=.35,tint=[1.,.9,.8])],'c',MA),
 'ind_w1':lambda:frau([w('female_elegantsuit01',sat=.6),K('mindfront_shoes_monk_strap_female',stoff='leder',gain=[.34,.36,.4]),H('rehmanpolanski_hair_bun_brown',tint=[.8,.6,.5])],'w'),
 'ind_pfl':lambda:frau([w('female_elegantsuit01',sat=0,norm=.85),K('mindfront_shoes_monk_strap_female',stoff='leder',gain=[.34,.36,.4]),K('elvs_dirty_lil_maid_bonnet'),H('bob02',tint=[.6,.4,.3])],'w'),
 'ind_sold':lambda:mann([K('mindfront_lusekofta',team=True,norm=.5,dick=.008),P(WP,sat=0,norm=.36,tint=[.86,.93,1.08]),K(RB,dick=.008),K('mindfront_patrol_cap',sat=0,norm=.16,tint=[.8,.9,1.2])],'b'),
 'welt_us':lambda:uni([K('jaldmic_m1951_72')],[1.,.95,.66]),
 'welt_de':lambda:uni([K('mindfront_helmet_kz45',sat=0,norm=.3)],[.82,.9,.86],'f'),
 'welt_ru':lambda:uni([K('mindfront_sherpa_hat',sat=0,norm=.35,tint=[1.,.8,.62])],[.95,.8,.6],'a'),
 'welt_jp':lambda:uni([K('mindfront_patrol_cap',sat=0,norm=.45,tint=[1.,.9,.6])],[1.,.88,.58],'e'),
 'welt_uk':lambda:uni([K('drednicolson_pith_helmet')],[1.,.86,.62],'b'),
 'welt_at':lambda:uni([K('mindfront_fishing_hat_01')],[.8,.92,.95],'f'),
}
def eins(n):
    try:m=bau(FIG[n](),1024);r=schreiben(m,Z+'/'+n+'.glb');return n,r
    except Exception as e:import traceback;return n,traceback.format_exc()[-600:]
if __name__=='__main__':
    pat=sys.argv[3] if len(sys.argv)>3 else '.';L=[n for n in FIG if re.search(pat,n)]
    with Pool(3) as P:
        for r in P.imap_unordered(eins,L):print(*r,flush=True)

BEW=[(n,'A',n,{'boden':'min'}) for n in('Interact','HitRecieve','HitRecieve_2','Sword_Slash','Punch_Right')]+[('Gun_Shoot','U','Idle_Loop',{'art':'schuss'}),('Idle_Gun','U','Idle_Loop',{'art':'tragen'}),('Walk_Gun','U','Walk_Loop',{'art':'tragen'}),('Run_Shoot','U','Jog_Fwd_Loop',{'art':'tragen'}),('Idle_Gun_Pointing','U','Idle_Loop',{'art':'zielen'}),('Bow_Shoot','U','Idle_Loop',{'art':'bogen'}),('Idle','U','Idle_Loop',{}),('Walk','U','Walk_Loop',{}),('Run','U','Jog_Fwd_Loop',{'boden':'min'})]+[(n+'_'+e,'U',c,{'art':a,'nah':1}) for n,c in(('Idle','Idle_Loop'),('Walk','Walk_Loop'),('Run','Jog_Fwd_Loop')) for e,a in(('Shield','schild+blank'),('Speer','schild+speer'),('Stab','speer'),('Keule','schulter'),('Blank','blank'))]+[('Ready_Shield','U','Idle_Loop',{'art':'schild+wache','nah':1}),('Walk_Schub','U','Walk_Loop',{'art':'schub','nah':1}),('Idle_Schub','U','Idle_Loop',{'art':'schub','nah':1}),('Reitsitz','U','Idle_Loop',{'art':'reitsitz','nah':1}),('Bootsitz','U','Idle_Loop',{'art':'bootsitz','nah':1}),('Ready','U','Idle_Loop',{'art':'wache','nah':1}),('Hieb_Shield','U','Idle_Loop',{'art':'schild+hieb','nah':1}),('Hieb','U','Idle_Loop',{'art':'hieb','nah':1}),('Stoss_Shield','U','Idle_Loop',{'art':'schild+stoss','nah':1}),('Stoss','U','Idle_Loop',{'art':'stoss','nah':1})]+[('Jubel_Shield','U','Idle_Loop',{'art':'schild+jubel','nah':1}),('Jubel','U','Idle_Loop',{'art':'jubel','nah':1}),('Tod','A','Death',{'boden':'min'})]+[('UAL:'+n,'U',n,{'boden':'min'}) for n in('Fixing_Kneeling','Death01','Hit_Chest','Hit_Head','Spell_Simple_Shoot','Push_Loop','Jog_Fwd_Loop','Sprint_Loop','Walk_Loop','Sword_Idle','Sword_Attack','Idle_Torch_Loop','Idle_Talking_Loop','Pistol_Aim_Neutral','Sitting_Idle_Loop')]
if __name__=='__main__' and re.search(pat,'bewegung'):
    for n,z,h in(('mann',M(),1.8),('frau',F,1.7)):p,R,k,o=skelett(koerper(z),h);print(n,bewegung(p,R,BEW,Z+'/bewegung_'+n+'.glb'))
