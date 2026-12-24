"""Ghanpur (Kota Gullu): Ganapesvara and its twin to the north, two halls and the row of small shrines inside a double wall.
The count of shrines and the double wall follow published descriptions; sizes and exact places are our reading."""
import numpy as np,json,sys;import ramappa as R,bake
from stone import *
from temple import *
OUT='../assets_src/';rows=json.load(open('raw/rows.json'));R.ramappa(rows);A=R.ramappa.api
B,COL,hall,shrine2,col=R.kit(rows,A,34,38);G='granite';D='dolerite';g0=-.46;rng=np.random.default_rng(1234)
def outer(W,H,h,fall):
    for (x0,z0,x1,z1) in((-W,-H,W,-H),(-W,H,W,H),(-W,-H,-W,H),(W,-H,W,-3),(W,3,W,H)):
        ax=abs(x1-x0)>1;L=abs(x1-x0)+abs(z1-z0);u=-L/2
        while u<L/2-.05:
            w=min(rng.uniform(1.4,2.4),L/2-u);c=u+w/2;k=max(1,int(h/.5*(1-fall*max(0,np.sin(u*.21)+np.sin(u*.083+2))))) 
            for r_ in range(k):v,f=box((x0+x1)/2+(c if ax else 0),g0+r_*.5+.25,(z0+z1)/2+(0 if ax else c),(w-.02) if ax else .85,.485,.85 if ax else (w-.02),.025);B.add(G,v,f)
            col((x0+x1)/2+(c if ax else 0),(z0+z1)/2+(0 if ax else c),w/2 if ax else .45,.45 if ax else w/2,g0+k*.5);u+=w
outer(43,47,2.0,.35)
def steps(x,z,dx,dz,w,y):
    n=6
    for i in range(n):d=.36*(n-i);v,f=box(x+dx*d/2,g0+(y-g0)*(i+.5)/n-.0,z+dz*d/2,(d if dx else w),(y-g0)/n+.01,(d if dz else w),.012);B.add(G,v,f);col(x+dx*d/2,z+dz*d/2,d/2 if dx else w/2,d/2 if dz else w/2,g0+(y-g0)*(i+1)/n)
S=R.S
# Ganapesvara: sanctum to the west, hall of twenty pillars, porches east, north and south
def big(cz,ruin):
    y=.75;hall(-1.2,cz,5,4,y,ruin=ruin);shrine2(-11.0,cz,4.0,y,(1,0));hall(6.9,cz,2,2,y);hall(-1.2,cz+7.2,2,2,y);hall(-1.2,cz-7.2,2,2,y)
    steps(9.3,cz,1,0,2.2,y);steps(-1.2,cz+9.6,0,1,2.2,y);steps(-1.2,cz-9.6,0,-1,2.2,y)
    v,f=S['nandi'];B.add(D,xf(v,(2.2,y+.02,cz),np.pi,.85),f);col(2.2,cz,.95,.5,y+1.1,y)
    k=0
    for px,pz,ry in((8.15,cz-1.25,np.pi/2),(8.15,cz+1.25,np.pi/2),(-2.45,cz+8.45,0),(.05,cz+8.45,0),(-2.45,cz-8.45,np.pi),(.05,cz-8.45,np.pi)):
        v,f=S['dancer%d'%(k%4)];v=v*[1,1,.75]*.62;c_,s_=np.cos(.55),np.sin(.55);w=np.stack([v[:,0],v[:,1]*c_-v[:,2]*s_,v[:,1]*s_+v[:,2]*c_],1)+[0,y+1.45,.34];B.add(D,xf(w,(px,0,pz),ry),f);k+=1
big(0,())
# the smaller northern shrine
hall(0,-21.5,3,3,.60,ruin=((2,2),));shrine2(-6.6,-21.5,2.9,.60,(1,0));steps(3.7,-21.5,1,0,2.2,.60)
# the dance hall of sixty pillars to the south, its roof long fallen
hall(1.5,22.4,10,6,.45,ruin=((0,0),(9,5),(8,5),(4,3),(9,0)),roof=False);steps(1.5,14.95,0,-1,3.0,.45);hall(21,-6,2,3,.45,ruin=((1,0),),roof=False)
# the small shrines along the inner wall, all looking inward
n=2
for x in(-24,-16,-8,0,8,16,24):shrine2(x,-34.2,1.75,.30,(0,1),n%5!=0);n+=1
for x in(-24,-16,-8,0,8):shrine2(x,34.3,1.75,.30,(0,-1),n%4!=0);n+=1
for z in(-24,-12,-2,8,17,26):shrine2(-29.4,z,1.75,.30,(1,0),n%6!=0);n+=1
for z in(-24,14):shrine2(29.4,z,1.75,.30,(-1,0));n+=1
# inscription slab by the gate and paving
v,f=loft(rect(.42,.16,30,-7),[(g0,.05),(g0+.3,.05),(g0+.32,0),(g0+2.1,0),(g0+2.25,-.06)],(0,1));B.add(D,v,f);col(30,-7,.45,.2,g0+2.2)
for x in np.arange(12,48,1.15):
    for z in(-1.4,-.4,.6,1.6):
        if 16<x<25 and z<.2:continue
        v,f=box(x,g0,z+3.4*max(0,min(1,(26-x)/10)),1.1,.14,.96,.02);B.add('floor',v,f)
YS,DY=1.2,.55
for m,l in B.q.items():B.q[m]=[(np.asarray(v)*[1,YS,1]+[0,DY,0],f,u) for v,f,u in l]
q=float(sys.argv[1]) if len(sys.argv)>1 else .6
bake.run(B,'ghanpur',q,(),{'dark':(.02,.02,.02)},{'granite':1.5,'floor':1.2},size=120)
json.dump({'col':[[round(float(k),3) for k in(c[0],c[1],c[2],c[3],c[4]*YS+DY,c[5]*YS+DY)] for c in COL],'F0':.75*YS+DY,'shrines':n},open(OUT+'models/ghanpur.json','w'));print('GDONE',n,len(COL))
