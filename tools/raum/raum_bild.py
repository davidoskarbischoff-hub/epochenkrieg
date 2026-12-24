# Probebild(er): KAM="x,y,z,zielx,ziely,zielz,brennweite" BR=960 N=48
K=os.environ.get('KAM','0.2,-2.55,1.0,0,0.35,0.05,24');br=int(os.environ.get('BR','960'))
brett=box(-.6,.6,-.4,.4,.0,.02,mat('brett',None,tint=(.16,.3,.09)),kind='aus')
for i,k in enumerate(K.split(';')):
    v=[float(a) for a in k.split(',')];c=D.cameras.new('c');c.lens=v[6];o=D.objects.new('c',c);sc.collection.objects.link(o);o.location=v[:3];o.rotation_euler=(Vector(v[3:6])-Vector(v[:3])).to_track_quat('-Z','Y').to_euler();sc.camera=o
    sc.render.resolution_x=br;sc.render.resolution_y=br*9//16;sc.cycles.samples=int(os.environ.get('N','48'));sc.cycles.use_denoising=True;sc.render.filepath=f'{Z}/probe{i}.png';bpy.ops.render.render(write_still=True)
