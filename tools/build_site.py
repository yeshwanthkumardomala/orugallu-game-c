"""Everything around the temple, in world coordinates (metres, X east, Y up, Z south)."""
import numpy as np,json,sys;import temple as TM;from stone import *;import bake
rows=json.load(open('raw/rows.json'));TM.temple(rows);A=TM.temple.api;B=Bag();COL=[];A['set'](B,COL);r=np.random.default_rng(7);S=TM.S;G='granite'
def add(m,VF,p=(0,0,0),ry=0,s=1.):B.add(m,xf(VF[0],p,ry,s),VF[1])
def tilt(VF,ax,a):
    V=np.array(VF[0]);c,s=np.cos(a),np.sin(a);i,j=(1,2) if ax=='x' else (0,1);V[:,[i,j]]=np.stack([V[:,i]*c-V[:,j]*s,V[:,i]*s+V[:,j]*c],1);return V,VF[1]
def pole(m,a,b,rad,seg=8,taper=.85):
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;u=np.cross(d,[.13,.2,1.]);u/=np.linalg.norm(u);w=np.cross(d,u);V=[];n=max(2,int(L/.8))
    for k in range(n+1):
        for j in range(seg):t=2*np.pi*j/seg;q=rad*(1-(1-taper)*k/n)*(1+r.normal()*.05);V.append(a+d*L*k/n+(u*np.cos(t)+w*np.sin(t))*q)
    F=[[k*seg+j,k*seg+(j+1)%seg,(k+1)*seg+(j+1)%seg,(k+1)*seg+j] for k in range(n) for j in range(seg)]+[list(range(seg))[::-1],list(range(n*seg,(n+1)*seg))];B.add(m,np.array(V),F)
# ------------------------------------------------ compound wall of dressed blocks
W=(-40,40,-34,62)
def wall(a,b,h=2.7,t=.42):
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;ry=np.arctan2(-d[1],d[0]);y=-.25
    for c,hh in enumerate((.72,.66,.62,.58)):
        x=-r.uniform(0,.7)
        while x<L:
            w=r.uniform(1.0,1.9);x0=max(x,0);x1=min(x+w,L)
            if x1-x0>.15:p=a+d*(x0+x1)/2;add(G,box(0,hh/2,0,x1-x0-.012,hh-.012,t*2-.05*c+r.uniform(-.03,.03),.018),(p[0],y,p[1]),ry)
            x+=w
        y+=hh
    m=(a+b)/2;add(G,box(0,1.29,0,L-.3,2.55,t*1.25,.0),(m[0],-.25,m[1]),ry) # solid core, so no daylight shows through the joints
    m=(a+b)/2;add(G,loft(rect(L/2,t*.8),[(0,0),(.05,.10),(.14,.12),(.30,-.12),(.36,-.22)],(1,1)),(m[0],y,m[1]),ry);COL.append((m[0],m[1],*((L/2,t+.05) if abs(d[0])>.5 else (t+.05,L/2)),-1,3.2))
wall((-40,-34),(40,-34));wall((40,-34),(40,62));wall((-40,62),(-4.6,62));wall((4.6,62),(40,62));wall((-40,-34),(-40,32.6));wall((-40,39.4),(-40,62))
def gate(cx,cz,ry):
    """pillared gate hall (dvara-mandapa), 2 x 4 pillars, thin eave"""
    b=Bag();c=[];A['set'](b,c);V,F=loft(rect(4.4,2.3),[(-.3,.10),(.0,.10),(.02,0),(.16,0)],(0,1));b.add(G,V,F)
    for x in(-3.6,-1.75,1.75,3.6):
        for z in(-1.5,1.5):A['pillar'](x,z,.16,2.72,0,.27,22)
    by=.16+2.72-.0;dy=by-(TM.F0+TM.CH);tmp=Bag();A['set'](tmp,[])
    for z in(-1.5,1.5):A['beam'](-3.9,z,3.9,z)
    for x in(-3.6,-1.75,1.75,3.6):A['beam'](x,-1.8,x,1.8)
    P=rect(4.0,1.95);bY=A['beamY'];A['eave'](P,1.05,bY+.38,.42);V,F=loft(P,[(bY+.34,.05),(bY+.62,.05),(bY+.64,.18),(bY+.74,.18),(bY+.78,-.1),(bY+.98,-.1),(bY+1.0,.02),(bY+1.10,.02),(bY+1.14,-.3)],(1,1));tmp.add(G,V,F)
    top=max(v[0][:,1].max() for v in b.q[G]);off=top-bY
    for m,l in tmp.q.items():
        for v,f,u in l:b.add(m,v+[0,off,0],f,u)
    for m,l in b.q.items():
        for v,f,u in l:B.add(m,xf(v,(cx,0,cz),ry),f,u)
    for q in c:
        x,z=xf(np.array([[q[0],0,q[1]]]),(cx,0,cz),ry)[0][[0,2]];COL.append((x,z,q[2],q[3],q[4],q[5]))
    hx,hz=(4.4,2.3) if ry==0 else (2.3,4.4);COL.append((cx,cz,hx,hz,-1,.16));A['set'](B,COL)
gate(0,62,0);gate(-40,36,np.pi/2)
# ------------------------------------------------ Kalyana mandapa, still being built in 1163 (dating uncertain, see docs)
K=(0,42.5);kp=rect(12.6,8.2,*K);V,F=loft(kp,[(-.25,.34),(.10,.34),(.12,.2),(.22,.2)]+arc(.23,.2,.36,.16,.06,4)+[(.37,.08),(.50,.08),(.52,.18),(.62,.2)],(0,0));B.add(G,V,F);from matplotlib.path import Path
A['pave'](Path(offset(kp,.2)),33.9,51.1,-13,13,.62,m='floor',sl=(.9,1.6),dp=(.7,1.05));V,F,U=grid([-12.7,.52,50.8],[25.4,0,0],[0,0,-16.6],8,6);B.add(G,V,F);COL.append((*K,12.8,8.4,-1,.62));A['ring']('trim','petal',kp,.085,.38,.49)
xs=[-10.8,-7.8,-4.8,-1.9,1.9,4.8,7.8,10.8];zs=[36,39.2,42.4,45.6,48.8];up=set()
for i,x in enumerate(xs):
    for j,z in enumerate(zs):
        if j<2 or (j==2 and i not in(0,6)) or (j==3 and i in(1,2,3,4)):A['pillar'](x,z,.62,2.72,0,.26,18);up.add((i,j))
tmp=Bag();A['set'](tmp,[])
for j in(0,1):A['beam'](xs[0]-.3,zs[j],xs[-1]+.3,zs[j])
for i in range(8):A['beam'](xs[i],zs[0]-.3,xs[i],zs[1]+.3)
bY=A['beamY']
for i in(0,1,2,5,6):v,f=box((xs[i]+xs[i+1])/2,bY+.44,(zs[0]+zs[1])/2,xs[i+1]-xs[i]-.03,.17,3.3,.02);tmp.add(G,v,f)
oy=.62+3.0+.0-bY+.0;top=max(v[0][:,1].max() for v in B.q[G][-40:]);oy=(TM.F0*0+.62)-TM.F0
for m,l in tmp.q.items():
    for v,f,u in l:B.add(m,v+[0,oy,0],f,u)
A['set'](B,COL)
# timber scaffold and hoist
for x in(-3.4,3.4):
    for z in(44.2,47.2):pole('wood',(x,.6,z),(x+r.normal()*.05,5.2,z),.075)
    pole('wood',(x,2.5,43.9),(x,2.5,47.5),.05);pole('wood',(x,4.5,43.9),(x,4.5,47.5),.05)
for y in(2.5,4.5):
    for z in(44.2,47.2):pole('wood',(-3.7,y+.09,z),(3.7,y+.09,z),.055)
for k in range(9):v=box(-3+k*.75,2.66,45.7,.30,.05,3.3,.01);B.add('wood',v[0]+[0,r.uniform(-.01,.01),0],v[1])
# stones waiting to be set
def fallen(x,z,ry,y=0.):
    b=Bag();A['set'](b,[]);A['pillar'](0,0,0,2.72,0,.27,18);A['set'](B,COL)
    for m,l in b.q.items():
        for v,f,u in l:v=np.stack([v[:,1]-1.5,-v[:,0]+.52,v[:,2]],1);B.add(m,xf(v,(x,y,z),ry),f,u)
    for s in(-.9,.9):c,k=np.cos(ry),np.sin(ry);pole('wood',(x+s*c-k*-.8,y+.12,z-s*k+c*-.8),(x+s*c-k*.8,y+.12,z-s*k+c*.8),.11)
    COL.append((x,z,1.4 if abs(np.cos(ry))>.5 else .5,.5 if abs(np.cos(ry))>.5 else 1.4,-1,y+.95))
fallen(-8.6,47.8,.1,.62);fallen(17.6,38,1.45);fallen(17.4,45,1.62);fallen(-32,14,.05);fallen(-32,17,.12)
def blocks(x,z,n):
    for k in range(n):
        w,h,d=r.uniform(.8,1.5),r.uniform(.4,.6),r.uniform(.6,.9);px,pz=x+r.uniform(-1.6,1.6),z+r.uniform(-1.6,1.6);a=r.uniform(-.3,.3);add(G,box(0,h/2-.05,0,w,h,d,.03),(px,0,pz),a);COL.append((px,pz,w/2,d/2,-1,h-.05))
blocks(-34,21,5);blocks(18,50,5);blocks(33,-24,4)
# ------------------------------------------------ the victory pillar (jaya-stambha) carrying the inscription
J=(-22,40)
V,F=loft(rect(1.9,1.9,*J),[(-.2,0),(.26,0),(.28,-.02),(.28,-.55),(.54,-.55),(.56,-.57),(.56,-1.05),(.80,-1.05),(.82,-1.08)],(0,1));B.add('dolerite',V,F)
V,F=loft(rect(.46,.46,*J),[(.80,.10),(.94,.10),(.96,0),(2.85,0),(2.87,.06),(2.95,.08),(2.97,.0),(3.05,.0),(3.08,.14),(3.16,.16),(3.18,.02),(3.26,-.05)],(0,1));B.add('dolerite',V,F)
for i in range(4):
    u=i*np.pi/2;V,Fq,U=grid([-.41,1.02,.463],[.82,0,0],[0,1.76,0],1,2);B.add('inscr',xf(V,(J[0],0,J[1]),u),Fq,U)
v,f=S['nandi'];B.add('dolerite',xf(v,(J[0]-.14,3.24,J[1]),np.pi*0,.36),f);COL+= [(*J,1.9,1.9,-1,.27),(*J,1.33,1.33,-1,.55),(*J,.85,.85,-1,.81),(*J,.5,.5,-1,4)]
# ------------------------------------------------ stepwell (pushkarini)
P=(28,42);n=7;R0=7.2
for k in range(n):
    a=R0-k*.62;y=.18-k*.42;q=rect(a,a,*P);q2=rect(a-.62,a-.62,*P);V=[[x,yy,z] for Q,yy in((q,y),(q2,y),(q2,y-.42)) for x,z in Q];F=[]
    for m in range(2):
        for i in range(4):F.append([m*4+i,(m+1)*4+i,(m+1)*4+(i+1)%4,m*4+(i+1)%4][::-1])
    B.add(G,V,F)
    if k<n-1:
        for s in range(4):  # small pyramids of steps on every side
            for o in(-a*.5,a*.5) if k<4 else (0,):add(G,box(0,.105,0,.95,.21,.31,.012),(P[0]+(o*np.cos(s*np.pi/2)+(a-.77)*np.sin(s*np.pi/2)),y-.42,P[1]+(-o*np.sin(s*np.pi/2)+(a-.77)*np.cos(s*np.pi/2))),s*np.pi/2)
V,F=loft(rect(R0+.55,R0+.55,*P),[(-.2,.1),(.16,.1),(.20,.06)],(0,0));B.add(G,V,F);q=[rect(R0+.6,R0+.6,*P),rect(R0,R0,*P)];V=[[x,.19,z] for Q in q for x,z in Q];B.add(G,V,[[i,(i+1)%4,(i+1)%4+4,i+4][::-1] for i in range(4)])
for sx in(-1,1):
    for sz in(-1,1):add(G,loft(rect(.3,.3),[(.18,.05),(.30,.05),(.32,0),(.9,0),(.92,.07),(1.0,.07),(1.02,0),(1.12,-.10),(1.22,-.22)],(0,1)),(P[0]+sx*(R0+.3),0,P[1]+sz*(R0+.3)));COL.append((P[0]+sx*(R0+.3),P[1]+sz*(R0+.3),.35,.35,-1,1.2))
# ------------------------------------------------ oil-lamp posts (the player lights these)
LAMP=[(-3.6,21.2),(3.6,21.2),(-5.2,29.4),(5.2,29.4),(-5.2,56.5),(5.2,56.5)]
for x,z in LAMP:
    add(G,loft(rect(.34,.34),[(-.1,0),(.18,0),(.20,-.05),(.28,-.05),(.30,-.12),(.34,-.12)],(0,1)),(x,0,z));add(G,lathe([(.32,.17),(.40,.19),(.44,.12),(.70,.10),(.74,.14),(.80,.14),(.84,.095),(1.10,.09),(1.14,.13),(1.18,.13),(1.22,.10),(1.28,.22),(1.34,.29),(1.38,.29),(1.38,.24),(1.33,.05)],20),(x,0,z));COL.append((x,z,.3,.3,-1,1.35))
# ------------------------------------------------ camps
def cloth(P,m='cloth',sag=.12,n=10,thick=0):
    P=np.array(P,float);V=[];
    for j in range(n+1):
        for i in range(n+1):
            u,v=i/n,j/n;p=(P[0]*(1-u)+P[1]*u)*(1-v)+(P[3]*(1-u)+P[2]*u)*v;p=p-[0,sag*np.sin(np.pi*u)*np.sin(np.pi*v)+.02*np.sin(u*14+v*3)*np.sin(np.pi*v),0];V.append(p)
    F=[[j*(n+1)+i,j*(n+1)+i+1,(j+1)*(n+1)+i+1,(j+1)*(n+1)+i] for j in range(n) for i in range(n)];B.add(m,np.array(V),F);B.add(m,np.array(V)-[0,.012,0],[f[::-1] for f in F])
def tent(x,z,ry,w=3.4,l=4.2,h=2.5,m='cloth'):
    T=lambda a:xf(np.array([a],float),(x,0,z),ry)[0];lo=.35
    cloth([T((-w/2,lo,l/2)),T((0,h,l/2+.15)),T((0,h,-l/2-.15)),T((-w/2,lo,-l/2))],m);cloth([T((0,h,l/2+.15)),T((w/2,lo,l/2)),T((w/2,lo,-l/2)),T((0,h,-l/2-.15))],m);cloth([T((-w/2,lo,-l/2)),T((0,h,-l/2)),T((0,h,-l/2)),T((w/2,lo,-l/2))],m,.02);cloth([T((-w/2,lo,-l/2)),T((w/2,lo,-l/2)),T((w/2,.0,-l/2)),T((-w/2,.0,-l/2))],m,.0,3)
    for s in(-1,1):cloth([T((s*w/2,.0,l/2)),T((s*w/2,lo,l/2)),T((s*w/2,lo,-l/2)),T((s*w/2,0,-l/2))],m,.0,4);pole('wood',T((0,-.1,s*(l/2+.1))),T((0,h+.14,s*(l/2+.1))),.05)
    pole('wood',T((0,h-.02,l/2+.3)),T((0,h-.02,-l/2-.3)),.04)
    for s in(-1,1):
        for e in(-1,1):pole('rope',T((s*w/2,lo+.02,e*l/2)),T((s*(w/2+.9),0,e*(l/2+.4))),.012,5,1)
    c=abs(np.cos(ry));COL.append((x,z,(w/2 if c>.7 else l/2),(l/2 if c>.7 else w/2),-1,1.6))
tent(-72,34,np.pi/2);tent(-73,41,np.pi/2);tent(-66,29,0);tent(-59,28.6,.06)
def hut(x,z,ra,ry):
    V=[];n=26;H=[0,.5,1.1,1.75]
    for k,y in enumerate(H):
        for j in range(n):t=2*np.pi*j/n;q=ra*(1+.02*np.sin(t*5+k)+r.normal()*.006);V.append([np.sin(t)*q,y-.1*(k==0),np.cos(t)*q])
    F=[[k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j] for k in range(3) for j in range(n) if not(j in(0,25,1) and k<3)];add('mud',(np.array(V),F),(x,0,z),ry);add('dark',box(0,.85,ra-.28,1.0,1.75,.08),(x,0,z),ry)
    for s in(-1,1):p=xf(np.array([[s*.62,0,ra+.02]]),(x,0,z),ry)[0];pole('wood',p,p+[0,1.8,0],.06)
    V=[];L=[(0.02,3.3),(ra*.35,2.95),(ra*.7,2.45),(ra+.15,1.95),(ra+.62,1.52),(ra+.60,1.40),(ra-.1,1.72)]
    for k,(q,y) in enumerate(L):
        for j in range(n*2):t=np.pi*j/n;e=(k in(4,5))*r.normal()*.05;V.append([np.sin(t)*(q+e),y+e*.6+.02*np.sin(t*9),np.cos(t)*(q+e)])
    m=n*2;F=[[k*m+j,k*m+(j+1)%m,(k+1)*m+(j+1)%m,(k+1)*m+j][::-1] for k in range(len(L)-1) for j in range(m)];add('thatch',(np.array(V),F),(x,0,z),ry);COL.append((x,z,ra,ra,-1,2.6))
hut(-58,66,2.1,2.6);hut(-65,71,2.3,3.0);hut(-51,72,1.9,3.4);hut(-13,74,2.2,.6+np.pi/2);hut(14,76,2.4,-1.3);hut(20,70,1.9,-1.7)
# training yard posts, weapon rack
for x,z in((-60,46),(-56,48.5),(-60,51)):pole('wood',(x,-.2,z),(x,1.75,z),.11,10);pole('wood',(x-.5,1.25,z),(x+.5,1.28,z),.05);COL.append((x,z,.16,.16,-1,1.75))
for x in(-68.2,-65.8):pole('wood',(x,-.1,46),(x,1.4,46),.05)
pole('wood',(-68.4,1.2,46),(-65.6,1.2,46),.04);COL.append((-67,46,1.3,.2,-1,1.4))
for k in range(6):pole('wood',(-68+k*.4,0,46.35),(-68+k*.4,2.3,45.9),.017,6,.9)
# raiders' camp north-west among the boulders
C=(-64,-62);tent(C[0]-7,C[1]-3,.9,3,3.6,2.1,'cloth2');tent(C[0]+6,C[1]-7,-.5,3,3.6,2.1,'cloth2');tent(C[0]-3,C[1]-10,.1,3.2,3.8,2.2,'cloth2')
cg=(C[0]+8.5,C[1]+3.5)   # wooden cage where Soma is held
for i in range(6):
    t=-1.1+i*.44
    for a,b in(((t,-1.1),(t,-1.1)),((-1.1,t),(-1.1,t)),((1.1,t),(1.1,t))):pole('wood',(cg[0]+a[0],-.1,cg[1]+a[1]),(cg[0]+b[0],2.0,cg[1]+b[1]),.045)
    if i in(0,1,4,5):pole('wood',(cg[0]+t,-.1,cg[1]+1.1),(cg[0]+t,2.,cg[1]+1.1),.045)
    pole('wood',(cg[0]+t,2.02,cg[1]-1.25),(cg[0]+t,2.02,cg[1]+1.25),.045)
for s in(-1,1):
    for y in(.5,1.5):pole('wood',(cg[0]+s*1.1,y,cg[1]-1.2),(cg[0]+s*1.1,y,cg[1]+1.2),.035);pole('wood',(cg[0]-1.2,y,cg[1]-1.1),(cg[0]+1.2,y,cg[1]-1.1),.035)
    COL.append((cg[0]+s*1.1,cg[1],.1,1.15,-1,2.1))
COL.append((cg[0],cg[1]-1.1,1.15,.1,-1,2.1))
for a in np.linspace(-.4,2.2,15):  # rough stakes along the approach
    x,z=C[0]+17*np.sin(a),C[1]+17*np.cos(a)
    if abs(a-.55)<.32:continue
    pole('wood',(x,-.2,z),(x+np.sin(a)*.5,1.7+r.uniform(-.2,.3),z+np.cos(a)*.5),.06)
# stone bases for banners by gates and camp
BAN=[(-4.9,66.2),(4.9,66.2),(-44.6,31.6),(-44.6,40.6),(-62,33),(-56,31),(-25,43.6),(-19,43.6)]
for x,z in BAN:pole('wood',(x,-.2,z),(x,5.2,z),.045,8,.8);add(G,box(0,.12,0,.5,.34,.5,.03),(x,0,z));COL.append((x,z,.22,.22,-1,2))
info=dict(lamps=LAMP,banners=BAN,cage=cg,jaya=J,well=P,raid=C)
if __name__=='__main__':
    lamps=[]
    print(bake.run(B,'site',float(sys.argv[1]) if len(sys.argv)>1 else 1,lamps,{'wood':(.2,.13,.08),'cloth':(.5,.42,.3),'cloth2':(.22,.17,.12),'rope':(.3,.24,.15),'mud':(.35,.2,.12),'thatch':(.3,.23,.13),'dark':(.02,.02,.02),'inscr':(.1,.1,.1)},{'granite':1.8,'floor':1.2}))
    json.dump({'col':[[round(float(x),3) for x in c] for c in COL],**info},open('../assets_src/models/site.json','w'))
