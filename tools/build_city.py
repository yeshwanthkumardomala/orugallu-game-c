"""Pieces of the city of Orugallu, each around its own origin with its front toward +z. The game places many copies of each.
Everything here is our reconstruction in local materials (mud plaster, granite plinths, palm and paddy thatch, clay tiles, timber); no Kakatiya town house survives above ground."""
import sys;import build_site as bs;from build_site import *
src=open('build_fort.py').read();r=np.random.default_rng(77);bs.r=r;G='granite'
def cut(a,b):i=src.index(a);return src[i:src.index(b,i)]
exec(cut('def house(','HX=[]'));exec(cut('def granary(','for x,z in((-206'));exec(cut('def slabs(','# paved ways'));exec(cut('def face(','GH=2.7'));exec(cut('def merlons(','BAS=['));exec(cut('def shrine(','for x,z,ry in((-58,-60'))
OUT={}
def start():
    global B,COL;B=Bag();COL=[];bs.B=B;bs.COL=COL;A['set'](B,COL)
def done(n,cam=()):
    OUT[n]=dict(col=[[round(float(v),3) for v in c[:6]] for c in COL],cam=[[round(float(v),3) for v in c] for c in cam]);bake.run(B,'city_'+n,.3,[],{'wood':(.2,.13,.08),'cloth':(.5,.42,.3),'cloth2':(.22,.17,.12),'rope':(.3,.24,.15),'mud':(.42,.27,.17),'thatch':(.3,.23,.13),'tile':(.34,.14,.08),'dark':(.02,.02,.02),'brass':(.5,.36,.15)},{'granite':2.6,'floor':3,'mud':1.8,'thatch':2.2,'tile':2.0},size=60,sun=(-.66,.47,.59))
def B_(m,cx,cy,cz,w,h,d,b=.02):add(m,box(cx,cy,cz,w,h,d,b))
def wallb(x0,x1,z0,z1,y0=.3,y1=2.7,m='mud'):B_(m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,.035);COL.append(((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,-1,y1))
def jar(x,z,s=1.,y=0):add('mud',lathe([(0,.10),(.02,.17),(.14,.27),(.30,.31),(.44,.26),(.53,.15),(.57,.13),(.63,.17),(.64,.14)],18),(x,y,z),0,s)
# ---- two kinds of thatched house
start();house(0,0,0,7.2,5.4,2.6);jar(3.1,3.2,1.1);jar(2.5,3.5,.8);done('h1')
start();house(0,0,0,9.4,6.0,2.8);B_('wood',-3.6,.62,3.4,1.9,.08,.7);[pole('wood',(-3.6+a,.3,3.4+b),(-3.6+a,.62,3.4+b),.05) for a in(-.8,.8) for b in(-.25,.25)];jar(3.7,3.6,1.3,.3);done('h2')
# ---- courtyard house with rooms to walk into
def ringroof(L,m):
    """rectangular loops (hx,hz,y) joined into a roof open in the middle"""
    V=[];n=9
    for hx,hz,y in L:
        lp=[(-hx+2*hx*i/n,hz) for i in range(n)]+[(hx,hz-2*hz*i/n) for i in range(n)]+[(hx-2*hx*i/n,-hz) for i in range(n)]+[(-hx,-hz+2*hz*i/n) for i in range(n)];V+=[[a,y+r.normal()*.012,b] for a,b in lp]
    k=4*n;return np.array(V),[[i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j] for i in range(len(L)-1) for j in range(k)]
def manduva(name,roof):
    start();W,D=6.6,6.2;cx,cz=2.3,2.0;w=.32
    for x0,x1,z0,z1 in((-W-.35,-cx,-D-.35,D+.35),(cx,W+.35,-D-.35,D+.35),(-cx,cx,cz,D+.35),(-cx,cx,-D-.35,-cz)):B_('floor',(x0+x1)/2,.02,(z0+z1)/2,x1-x0,.56,z1-z0,.03);COL.append(((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,-1,.30))
    B_('floor',0,-.02,0,2*cx,.20,2*cz,.02);COL.append((0,0,cx,cz,-1,.08));B_(G,0,-.02,D+.95,2.2,.30,1.1,.03);COL.append((0,D+.95,1.1,.55,-1,.13));B_(G,0,.06,D+.62,1.9,.34,.5,.03)
    wallb(-W,-.72,D-w,D);wallb(.72,W,D-w,D);wallb(-W,W,-D,-D+w);wallb(-W,-W+w,-D,D);wallb(W-w,W,-D,D);B_('mud',0,2.55,D-w/2,1.44,.36,w,.02)
    for s in(-1,1):wallb(s*cx-w/2,s*cx+w/2,-D+w,-cz-.4) if 0 else None;wallb(min(s*cx,s*W),max(s*cx,s*W),-cz-.16,-cz+.16) if s<0 else wallb(cx+1.3,W-w,-cz-.16,-cz+.16);wallb(min(s*cx,s*(cx+1.5)),max(s*cx,s*(cx+1.5)),cz-.16,cz+.16)
    for s in(-1,1):B_('wood',s*.66,1.35,D-w/2,.12,2.1,.40);B_('wood',s*.95+(.0),1.32,D-w-.42*0-.45,.05,2.0,.78);B_('wood',s*(W*.55),1.75,D+.01,.9,.75,.06);[B_('dark',s*(W*.55)+a,1.75,D+.03,.05,.7,.05) for a in(-.3,-.1,.1,.3)]
    B_('wood',0,2.36,D-w/2,1.5,.14,.42)
    P=[(-cx,-cz),(0,-cz),(cx,-cz),(-cx,cz),(0,cz),(cx,cz),(-cx,0),(cx,0)]
    for x,z in P:
        q=lambda v:v+.22*np.sign(v);x,z=q(x),q(z);add(G,loft(rect(.17,.17),[(.28,0),(.42,0),(.48,-.05)],(0,1)),(x,0,z));add('wood',lathe([(.46,.10),(.6,.12),(.8,.095),(1.9,.085),(2.0,.12),(2.12,.12),(2.2,.09),(2.42,.09)],10),(x,0,z));add('wood',box(x,2.44,z,.62,.12,.16,.02));COL.append((x,z,.12,.12,-1,2.4))
    for s in(-1,1):B_('wood',0,2.55,s*(cz+.22),2*cx+.7,.14,.16);B_('wood',s*(cx+.22),2.55,0,.16,.14,2*cz+.7)
    O,I=[(W+.75,D+.95,2.28),(W+.75,D+.95,2.46),(W-.9,D-.8,3.35),((W+cx)/2+.1,(D+cz)/2+.1,3.95)],[((W+cx)/2+.1,(D+cz)/2+.1,3.95),(cx+.9,cz+.8,3.15),(cx-.25,cz-.25,2.55),(cx-.25,cz-.25,2.40)]
    add(roof,ringroof(O+I[1:],roof));V,F=ringroof([(a,b,y-.13) for a,b,y in O[1:]+I[1:3]],roof);add('wood',(V,[f[::-1] for f in F]))
    # what is in the rooms
    jar(-5.6,-5.2,1.35,.3);jar(-4.8,-5.4,1.1,.3);jar(-5.7,-4.3,1.0,.3);jar(-4.3,-4.8,.8,.3)
    add('mud',box(4.9,.52,-5.4,1.5,.45,.7,.05));[add('dark',lathe([(.745,.0),(.75,.17),(.76,.18)],12),(4.9+a,0,-5.4)) for a in(-.38,.38)];add('brass',lathe([(.75,.10),(.80,.20),(.95,.23),(1.05,.15),(1.10,.19)],16),(4.52,0,-5.4));COL.append((4.9,-5.4,.75,.35,-1,.8))
    add(G,lathe([(.30,.36),(.42,.36),(.46,.30)],18),(3.2,0,-3.3));add(G,lathe([(.46,.05),(.50,.13),(.72,.10),(.75,.03)],12),(3.2,0,-3.3))
    for a in(-.85,.85):[pole('wood',(-5.0+a,.3,3.6+b),(-5.0+a,.78,3.6+b),.045) for b in(-.42,.42)]
    B_('wood',-5.0,.76,3.18,1.9,.07,.07);B_('wood',-5.0,.76,4.02,1.9,.07,.07);B_('rope',-5.0,.76,3.6,1.8,.025,.8,.0);COL.append((-5.0,3.6,.95,.45,-1,.8))
    for z in(3.0,5.0):[pole('wood',(4.0+a,.3,z),(4.0+a,1.7 if z>4 else 1.1,z),.055) for a in(0,1.5)]
    for y,z in((1.6,5.0),(1.0,3.0),(.95,3.9)):pole('wood',(3.85,y,z),(5.65,y,z),.05)
    cloth([(4.1,1.0,3.05),(5.4,1.0,3.05),(5.4,1.02,4.4),(4.1,1.02,4.4)],'cloth2',.02,6);cloth([(4.1,1.02,4.4),(5.4,1.02,4.4),(5.4,1.58,5.0),(4.1,1.58,5.0)],'cloth',.0,6);COL.append((4.75,4.0,.9,1.1,-1,1.1))
    add('mud',lathe([(.0,.0),(.0,.34),(.10,.36),(.62,.30),(.68,.36),(.74,.36),(.74,.24)],16),(0,.08,0));COL.append((0,0,.36,.36,-1,1.0))
    done(name,[(-(W+cx)/2,0,(W-cx)/2,D,2.75,3.9),((W+cx)/2,0,(W-cx)/2,D,2.75,3.9),(0,-(D+cz)/2,cx,(D-cz)/2,2.75,3.9),(0,(D+cz)/2,cx,(D-cz)/2,2.75,3.9)])
manduva('court','tile')
# ---- craft sheds: open sides, one roof
def shed(w,d,h=2.3,roof='thatch'):
    for x in np.linspace(-w/2,w/2,3):
        for z in(-d/2,d/2):pole('wood',(x,-.2,z),(x,h,z),.075,8,.9);COL.append((x,z,.1,.1,-1,h))
    for z in(-d/2,d/2):pole('wood',(-w/2-.2,h,z),(w/2+.2,h,z),.06)
    n=8;V=[];ex,ez=w/2+.7,d/2+.7
    for hx,hz,y in((ex,ez,h-.28),(ex,ez,h-.06),(ex*.8,ez*.5,h+.75),(w/2-1.2,.02,h+1.45)):V+=[[a,y+r.normal()*.02,b] for a,b in [(-hx+2*hx*i/n,hz) for i in range(n)]+[(hx,hz-2*hz*i/n) for i in range(n)]+[(hx-2*hx*i/n,-hz) for i in range(n)]+[(-hx,-hz+2*hz*i/n) for i in range(n)]]
    k=4*n;add(roof,(np.array(V),[[i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j] for i in range(3) for j in range(k)]));add('wood',(np.array(V[k:3*k])-[0,.12,0],[[j,j+k,(j+1)%k+k,(j+1)%k] for j in range(k)]))
start();shed(7,4.6)     # weavers
for x0 in(-2.9,.7):
    for z in(-1.5,1.3):[pole('wood',(x0+a,-.1,z),(x0+a,1.7 if z>0 else .9,z),.06) for a in(0,2.1)]
    pole('wood',(x0-.15,1.6,1.3),(x0+2.25,1.6,1.3),.05);pole('wood',(x0-.15,.85,-1.5),(x0+2.25,.85,-1.5),.07);cloth([(x0+.2,.86,-1.45),(x0+1.9,.86,-1.45),(x0+1.9,.9,.5),(x0+.2,.9,.5)],'cloth2' if x0<0 else 'cloth',.02,6);cloth([(x0+.2,.9,.5),(x0+1.9,.9,.5),(x0+1.9,1.55,1.28),(x0+.2,1.55,1.28)],'rope',.0,5);COL.append((x0+1.05,-.1,1.1,1.5,-1,1.0))
for x in(-5.2,5.4):
    for z in(-2,2):pole('wood',(x,-.2,z),(x,2.1,z),.05)
    pole('rope',(x,2.0,-2),(x,2.0,2),.015,5,1)
    for k,z in enumerate((-1.3,0,1.2)):cloth([(x,2.0,z-.5),(x,2.0,z+.5),(x+.06,.55,z+.5),(x+.06,.55,z-.5)],('cloth','cloth2')[k%2],.03,7)
done('weave')
start();shed(6,4.6)     # smiths
add('mud',box(-1.6,.38,-1.2,1.5,.9,1.2,.08));add('dark',lathe([(.80,.0),(.82,.32),(.86,.36)],14),(-1.6,0,-1.2));add('wood',lathe([(-.1,.30),(.5,.27),(.52,.24)],12),(.9,0,-.4));B_('dark',.9,.60,-.4,.5,.16,.22,.03);COL.append((-1.6,-1.2,.8,.65,-1,.9));COL.append((.9,-.4,.3,.3,-1,.7))
B_('wood',2.0,.75,1.2,1.4,.08,.7);[pole('wood',(2+a,0,1.2+b),(2+a,.75,1.2+b),.05) for a in(-.6,.6) for b in(-.25,.25)];[B_('dark',2+a,.82,1.2,.05,.03,.55,.0) for a in(-.4,-.15,.1,.35)];COL.append((2,1.2,.7,.35,-1,.8));add('mud',lathe([(-.1,.38),(.55,.36),(.60,.40),(.60,.32),(.52,.31),(.50,.0)],16),(-2.6,0,1.3));COL.append((-2.6,1.3,.4,.4,-1,.6));done('smith')
start();shed(6,4.2)     # potters
add('wood',lathe([(.20,.05),(.22,.42),(.29,.42),(.30,.05)],20),(-1.2,0,.2));jar(-1.2,.2,.5,.30);COL.append((-1.2,.2,.42,.42,-1,.4))
for i in range(4):
    for j in range(3):jar(1.0+i*.55,-1.3+j*.55,.62+.12*((i+j)%3))
COL.append((1.85,-.75,1.15,.85,-1,.6));add('mud',lathe([(-.1,1.35),(.6,1.32),(1.2,1.05),(1.6,.5),(1.7,.42),(1.7,.30),(1.3,.3)],20),(-5.4,0,-.4));B_('dark',-5.4,.35,.92,.6,.6,.2,.02);COL.append((-5.4,-.4,1.35,1.35,-1,1.7));done('potter')
start()                  # the well with its stone kerb and pulley frame
add(G,lathe([(-3.,1.0),(.0,1.0),(.62,1.0),(.70,1.04),(.78,1.04),(.80,1.36),(.72,1.42),(.10,1.42),(.08,1.7),(.0,1.75),(-.1,1.75)][::-1],20));add('dark',lathe([(-2.4,.0),(-2.4,1.0)],20))
for s in(-1,1):pole('wood',(s*1.55,-.2,0),(s*1.55,2.5,0),.085)
pole('wood',(-1.75,2.4,0),(1.75,2.4,0),.075);v,f=lathe([(-.05,.16),(-.03,.20),(.0,.16),(.03,.20),(.05,.16)],16);add('wood',(np.stack([v[:,1],v[:,0]+2.12,v[:,2]],1),f));pole('rope',(0,2.2,.17),(0,.95,.17),.012,5,1);add('wood',lathe([(0,.10),(.02,.15),(.30,.18),(.30,.15),(.05,.12),(.05,0)],14),(0,.66,.17));slabs(-2.8,2.8,-2.8,2.8,.06,1.2,1.0,.16,lambda x,z:np.hypot(x,z)<1.6);COL.append((0,0,1.4,1.4,-1,.8));COL.append((0,0,2.8,2.8,-1,.05));done('well')
start();granary(0,0);done('grain')
start();shrine(0,0,0);done('shrine')
# ---- plain wall for the corners of the fort: 38 m along z, outside toward -x
start();TOP=7.6;L=19.2;face((-6,-L),(0,1),(-1,0),2*L,TOP,.05);face((0,-L),(0,1),(1,0),2*L,TOP,.02);v,f=box(-3,TOP/2-.4,0,4.8,TOP+.7,2*L);B.add(G,v,f);slabs(-5.4,-.1,-L,L,TOP+.02,1.6,1.3,.14);merlons((-5.28,-L),(-5.28,L),(-1,0),TOP);x1,dp,hz=-5.7,10,6.5
for a in(((x1-dp,-hz),(0,1),(-1,0),2*hz),((x1-dp,-hz),(1,0),(0,-1),dp),((x1-dp,hz),(1,0),(0,1),dp)):face(*a,TOP,.05)
v,f=box(x1-dp/2+.4,TOP/2-.4,0,dp-1.2,TOP+.7,2*hz-1.6);B.add(G,v,f);slabs(x1-dp+.5,x1+.4,-hz+.5,hz-.5,TOP+.02,1.6,1.3,.14);merlons((x1-dp+.75,-hz+.4),(x1-dp+.75,hz-.4),(-1,0),TOP);merlons((x1-dp+.4,-hz+.75),(x1-.2,-hz+.75),(0,-1),TOP);merlons((x1-dp+.4,hz-.75),(x1-.2,hz-.75),(0,1),TOP);done('wall')
# ---- Ekashila: the single rock that gave the city its name, with cut steps and a small shrine on top
start();n=180;V=[];K=34;H=11.;Rx,Rz=17.,13.;ytop=H+.24
stair=lambda z:np.clip((Rz*1.18-z)/.36+.5,0,36)*ytop/36
for k in range(K+1):
    t=k/K;y=-1.2+(H+1.2)*np.sin(t*np.pi/2)**.92;q=np.cos(t*np.pi/2)**.62 if k<K else .0
    for j in range(n):
        a=2*np.pi*j/n;s=1+.10*np.sin(a*3+1)+.05*np.sin(a*7+t*4)+.03*np.sin(a*13+t*9);rr=q*s if k<K else .001;x=np.cos(a)*Rx*rr;z=np.sin(a)*Rz*rr
        yy=min(y,H)+(.16*np.sin(a*5+t*7)+.10*np.sin(x*1.3+z*.9)+.07*np.sin(z*2.1-x*.7))*(1-t**4)
        if z>0: # the steps lie in a channel cut into the rock
            w=np.clip((abs(x)-1.5)/.5,0,1);yy=min(yy,stair(z)-.35)*(1-w)+yy*w if z>1.4 else yy
        V.append([x,yy,z])
V=np.array(V);B.add(G,V,[[k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j][::-1] for k in range(K) for j in range(n)])
ns=36
for k in range(ns):
    y=(k+1)*ytop/ns;z=Rz*1.18-(k+.5)*.36;v,f=box(0,y/2-.4,z,2.4,y+.8,.38,.02);B.add(G,v,f);COL.append((0,z,1.2,.19,-1,y))
    if k%3==0:
        for s in(-1,1):v,f=box(s*1.32,y/2-.1,z-.36,.26,y+1.1,1.10,.03);B.add(G,v,f);COL.append((s*1.32,z-.36,.13,.55,-1,y+.45))
v,f=box(0,ytop/2,-1.2,6.4,ytop,5.6,.05);B.add(G,v,f);COL.append((0,-1.2,3.2,2.8,-1,ytop))
from scipy.interpolate import LinearNDInterpolator
top=LinearNDInterpolator(V[:,[0,2]]+np.random.default_rng(1).normal(0,1e-5,(len(V),2)),V[:,1],-9);C1=.9
for i in np.arange(-19,19,C1):
    for j in np.arange(-15,15,C1): # walking height follows the rock itself
        x,z=i+C1/2,j+C1/2;h=float(top(x,z))
        if h<-.5 or abs(x)<1.5+C1/2 and z>1.6-C1/2 or abs(x)<3.2-C1/2 and -4<z+C1/2 and z<1.6-C1/2:continue
        COL.append((x,z,C1/2,C1/2,-1,h))
for cx,cz,hx,hz in((-3.05,-1.2,.15,2.8),(3.05,-1.2,.15,2.8),(0,-3.85,3.2,.15),(-2.3,1.45,.9,.15),(2.3,1.45,.9,.15)):v,f=box(cx,ytop+.3,cz,hx*2,.62,hz*2,.03);B.add(G,v,f);COL.append((cx,cz,hx+.05,hz+.05,-1,ytop+1.4))
COL.append((0,-3.2,10.5,7.2,-3,9.2));COL.append((0,-1,13,8,-3,5.2))
c0=len(COL);n0={m:len(q) for m,q in B.q.items()};shrine(0,-2.2,0)
for m,q in B.q.items():
    for i in range(n0.get(m,0),len(q)):q[i]=(q[i][0]+[0,ytop-.05,0],q[i][1],q[i][2])
COL[c0:]=[(c[0],c[1],c[2],c[3],ytop-.2,c[5]+ytop) for c in COL[c0:]]
done('rock')
start();tent(-5.5,-4.5,.9,3,3.6,2.1,'cloth2');tent(5.2,-5.2,-.6,3,3.6,2.1,'cloth2');tent(0,-7.5,.05,3.2,3.8,2.2,'cloth2');COL[:]=[(c[0],c[1],1.5,1.7,-1,2.4) for c in COL]
for k in range(9):a=k*2*np.pi/9;add(G,box(0,.12,0,.34,.30,.26,.05),(np.cos(a)*.62,0,np.sin(a)*.62),-a)
for x,z,a in((-2.6,.6,1.5),(1.9,2.3,.4)):add('wood',lathe([(-.9,.17),(-.88,.19),(.88,.17),(.9,.15)],10),(0,0,0));v,f=lathe([(-.9,.17),(-.88,.19),(.88,.17),(.9,.15)],10);B.q['wood'].pop();add('wood',(np.stack([v[:,1],v[:,0]*0+v[:,2]+.17,v[:,0]],1)[:,[0,1,2]],f),(x,0,z),a)
for x,z,a in((6.4,.5,.2),(6.9,1.2,.7),(6.5,.6,.1)):B_('wood',x,.25,z,.7,.5,.5)
COL.append((6.6,.8,.7,.8,-1,.5));pole('wood',(-6.5,-.3,1.5),(-6.5,3.4,1.5),.05);cloth([(-6.5,3.2,1.5),(-5.3,3.1,1.55),(-5.3,2.3,1.6),(-6.5,2.4,1.5)],'cloth',.02,6);done('camp')
start();slabs(-7,7,-7,11,.12,1.6,1.2,.3);COL.append((0,2,7,9,-1,.12));bs.gate(0,4.5,0);n0={m:len(q) for m,q in B.q.items()};c0=len(COL);shrine(0,0,0)
for m,q in B.q.items():
    for i in range(n0.get(m,0),len(q)):q[i]=(np.asarray(q[i][0])*[2.1,1.9,2.1]+[0,.05,-3.2],q[i][1],q[i][2])
COL[c0:]=[(0,-3.2,3.4,3.6,-1,8)]
for s in(-1,1):
    for z in(6.4,9.6):add(G,loft(rect(.34,.34),[(-.1,0),(.18,0),(.20,-.05),(.34,-.12)],(0,1)),(s*2.6,.1,z));add(G,lathe([(.32,.17),(.40,.19),(.44,.12),(.70,.10),(.74,.14),(.80,.14),(.84,.095),(1.10,.09),(1.14,.13),(1.18,.13),(1.22,.10),(1.28,.22),(1.34,.29),(1.38,.29),(1.38,.24),(1.33,.05)],16),(s*2.6,0,z));COL.append((s*2.6,z,.3,.3,-1,1.35))
for k in range(7):v,f=box(0,-.05-k*.17,11.3+k*.5,12,.3,.52,.03);B.add(G,v,f)
done('bhadra')
json.dump(OUT,open('../assets_src/models/city.json','w'));print('CITYDONE',{k:len(v['col']) for k,v in OUT.items()})
