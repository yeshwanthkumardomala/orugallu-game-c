import bpy,numpy as np,pickle,json,sys,io,os,time;from PIL import Image;import temple as TM;from stone import *;from readglb import depthmap;from glb import GLB
OUT='../assets_src/';t0=time.time();S,FIG=TM.S,TM.FIG
figs={'dancer':[depthmap(v,f,300) for v,f in FIG],'eleph':[depthmap(S['elephant'][0],S['elephant'][1],200)]}
A,nm,ao,rows=make_trims(figs);os.makedirs(OUT+'textures',exist_ok=True)
st=np.array(Image.open('raw/tex/rock_surface_Diffuse.jpg').convert('RGB').resize((2048,2048)),float)/255;st=np.tile(st,(2,2,1));g=st.mean(2,keepdims=True);st=(g+(st-g)*.35);st=st/st.mean()*.5
Image.fromarray(np.uint8(np.clip(st*ao[...,None],0,1)*255)).save(OUT+'textures/trim_d.jpg',quality=88);Image.fromarray(np.uint8((nm*.5+.5)*255)).save(OUT+'textures/trim_n.jpg',quality=90);json.dump(rows,open('raw/rows.json','w'))
B,COL,info=TM.temple(rows);N,C2=TM.nandi_pavilion(rows)
for m,l in N.q.items():
    for v,f,u in l:B.add(m,v,f,u)
COL+=C2
import bake
F=info['F0']+1.15;LM=[(x,F,z) for x,z in[(-11.6,1.2),(-11.6,-1.2),(11.6,1.2),(11.6,-1.2),(1.2,-11.6),(-1.2,-11.6),(-8.2,1.95),(-8.2,-1.95),(8.2,1.95),(8.2,-1.95),(1.95,-8.2),(-1.95,-8.2)]]
print(bake.run(B,'temple',float(sys.argv[1]) if len(sys.argv)>1 else 1,LM))
json.dump({'col':[list(map(lambda x:x if isinstance(x,str) else round(float(x),3),c)) for c in COL],**{k:round(float(v),3) for k,v in info.items()}},open(OUT+'models/temple.json','w'))
