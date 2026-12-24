"""Pieces for the great tanks: a sluice tower with its stair, a round basket boat, a stone landing and a stretch of stepped facing for the bund."""
import numpy as np,json,sys;import ramappa as R,bake
from stone import *
from temple import *
import glb
rows=json.load(open('raw/rows.json'));R.ramappa(rows);A=R.ramappa.api;G='granite';D='dolerite'
def out(B,n,q):bake.run(B,n,q,(),{'wood':(.30,.20,.12)},{'granite':1.2,'wood':.8,'floor':1.0},size=60)
q=float(sys.argv[1]) if len(sys.argv)>1 else .6;rng=np.random.default_rng(9)
# sluice: two tall posts with cross slabs standing in the water, joined to the bank by a slab bridge along +z
B=Bag();A['set'](B,[])
for s in(-1,1):
    v,f=loft(rect(.34,.34,s*1.05,0),[(-5,.25),(-.4,.25),(-.38,.05),(0,.05),(.02,0),(3.2,0),(3.22,.07),(3.34,.07),(3.36,.0),(3.7,0),(3.74,.12),(3.86,.14)],(0,1));B.add(G,v,f)
for y in(.55,1.75,2.95):v,f=box(0,y,0,2.5,.26,.56,.02);B.add(G,v,f)
v,f=box(0,4.0,0,3.2,.28,.95,.03);B.add(G,v,f);v,f=loft(rect(1.0,.34),[(4.14,0),(4.3,.05),(4.46,-.1),(4.7,-.22)],(0,1));B.add(G,v,f)
v,f=loft(rect(.09,.09),[(-3,0),(3.9,0)],(0,1));B.add('wood',v,f)
for z in(1.6,3.8,6.0):v,f=box(0,.42,z,1.5,.22,2.16,.02);B.add(G,v,f)
for z in(2.7,4.9):
    for s in(-1,1):v,f=loft(rect(.2,.2,s*.55,z),[(-5,.1),(.32,0)],(0,1));B.add(G,v,f)
out(B,'sluice',q)
# landing: steps down into the water toward -z
B=Bag();A['set'](B,[])
for i in range(9):
    for x in np.arange(-3.4,3.5,1.36):v,f=box(x+rng.uniform(-.03,.03),.10-i*.2,-i*.42,1.33,.26,.62,.02);B.add(G,v,f)
for s in(-1,1):v,f=loft(rect(.35,2.2,s*4.4,-1.7),[(-3,.1),(.35,.02),(.37,.08),(.5,.08)],(0,1));B.add(G,v,f)
out(B,'landing',q)
# basket boat: woven cane bowl 2.3 m across, tarred outside
B=Bag();n=40;P=[];F=[]
prof=[(0,.04),(.6,.05),(.95,.12),(1.12,.30),(1.17,.52),(1.20,.60),(1.13,.60),(1.10,.52),(1.05,.32),(.88,.17),(.55,.10),(0,.09)]
for j,(r_,y) in enumerate(prof):
    for i in range(n):a=i/n*2*np.pi;w=1+.006*np.cos(i*np.pi)*(1 if j%2 else -1);P.append([np.cos(a)*r_*w,y,np.sin(a)*r_*w])
for j in range(len(prof)-1):
    for i in range(n):a=j*n+i;b=j*n+(i+1)%n;F.append([a,a+n,b+n,b])
B.add('wood',np.array(P),F)
for k in range(9):
    a=(k-4)*.25;L=np.sqrt(max(.05,1-a*a))*1.02;v,f=box(a,.12,0,.05,.03,2*L,.005);B.add('wood',v,f);v,f=box(0,.14,a,2*L,.03,.05,.005);B.add('wood',v,f)
v,f=box(0,.40,-.35,2.1,.05,.30,.01);B.add('wood',v,f)
out(B,'coracle',q);print('LDONE')
