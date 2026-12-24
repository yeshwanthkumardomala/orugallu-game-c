"""Warangal Fort, west side and temple centre. World metres, X east, Y up, Z south, origin at the temple centre.
Recorded: 1.2 km stone ring, about 8.8 m high, square bastions 12-18 m, moat about 46 m, toranas 150 m and 132 m apart (sources in docs).
Our choice: the street is shortened (wall at x=-240 instead of about -605); houses, stalls, doors, merlons and stairs are reconstruction."""
import sys;import build_site as bs;from build_site import *
bs.B=B=Bag();bs.COL=COL=[];A['set'](B,COL);r=np.random.default_rng(1262);bs.r=r;G='granite'
def slabs(x0,x1,z0,z1,y,sx=1.5,sz=1.05,h=.16,skip=None):
    z=z0
    while z<z1-.05:
        w=min(r.uniform(.8,1.25)*sz,z1-z);x=x0-r.uniform(0,.5)*sx
        while x<x1-.05:
            l=r.uniform(.75,1.3)*sx;a,b=max(x,x0),min(x+l,x1);cx,cz=(a+b)/2,z+w/2;x+=l
            if b-a<.2 or(skip and skip(cx,cz)):continue
            V,F=loft(rect((b-a)/2-.012,w/2-.012,cx,cz),[(y-h,0),(y-.015+r.uniform(-.008,.008),0),(y+r.uniform(-.006,.008),-.015)],(0,1));B.add('floor',V,F)
        z+=w
# paved ways from each gate to the temple platform
slabs(17.6,72,-3,3,.10);slabs(-72,-17.6,-3,3,.10);slabs(-3,3,-81,-17.6,.10,1.05,1.5);slabs(-3,3,52,81,.10,1.05,1.5);slabs(-3,3,24,34,.10,1.05,1.5)
for x0,x1,z0,z1 in((17.6,72,-3,3),(-72,-17.6,-3,3),(-3,3,-81,-17.6),(-3,3,52,81),(-3,3,24,34)):COL.append(((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,-1,.10))
# low court wall with stub posts, as in the remains beside the gates today
def kerb(a,b):
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;ry=np.arctan2(-d[1],d[0]);x=0
    while x<L-.1:
        w=min(r.uniform(1.8,2.8),L-x);p=a+d*(x+w/2);add(G,loft(rect(w/2-.01,.26),[(-.3,.05),(.12,.05),(.14,0),(.70,0),(.72,.05),(.86,.05),(.92,-.03)],(0,1)),(p[0],0,p[1]),ry);x+=w
    for q in np.arange(1.2,L,3.2):
        p=a+d*q
        for s in(-1,1):n=np.array([-d[1],d[0]])*s*.33;add(G,loft(rect(.17,.10),[(-.2,.04),(.20,.04),(.22,0),(.62,0),(.64,.05),(.76,.05),(.78,.0),(1.02,-.02)],(0,1)),(p[0]+n[0],0,p[1]+n[1]),ry)
    m=(a+b)/2;COL.append((m[0],m[1],*((L/2,.42) if abs(d[0])>.5 else (.42,L/2)),-1,1.25))
X,Z=66,75;g_=7.2
for s in(-1,1):kerb((-X,s*Z),(-g_,s*Z));kerb((g_,s*Z),(X,s*Z));kerb((s*X,-Z),(s*X,-g_));kerb((s*X,g_),(s*X,Z))
for x,z in((-40,-46),(40,-46),(40,50),(-40,50)):bs.gate(x,z,0)      # small pillared pavilions in the corners of the court
bs.blocks(-52,-22,5);bs.blocks(50,24,4);bs.fallen(52,-24,.3)
# ------------------------------------------------ the great stone wall
WX=-240;TH=6.;TOP=7.6;ZE=135
def face(p0,d,out,L,H,bat=.10,hole=None,y0=-.6):
    """one skin of large fitted blocks along direction d"""
    y=y0;c=0;p0=np.array(p0,float);d=np.array(d,float);out=np.array(out,float);ry=np.arctan2(-d[1],d[0])
    while y<H-.02:
        h=min(r.uniform(.62,.88),H-y);h=H-y if H-(y+h)<.3 else h;x=-r.uniform(0,1.)
        while x<L:
            w=r.uniform(1.05,2.1);a,b=max(x,0),min(x+w,L);x+=w
            if b-a<.12:continue
            if hole and b>hole[0] and a<hole[1] and y<hole[2]:
                parts=[(a,min(b,hole[0])),(max(a,hole[1]),b)]
            else:parts=[(a,b)]
            for u,v in parts:
                if v-u<.1:continue
                q=p0+d*(u+v)/2+out*(-.30-bat*(y+h/2)+r.uniform(-.07,.05));add(G,box(0,y+h/2,0,v-u-.035,h-.030,.62,.055),(q[0],0,q[1]),ry)
        y+=h;c+=1
def core(x0,x1,z0,z1,y1,m=G):v,f=box((x0+x1)/2,y1/2-.4,(z0+z1)/2,x1-x0,y1+.8,z1-z0);B.add(m,v,f)
GH=2.7;GY=6.1
face((WX-TH,-ZE),(0,1),(-1,0),2*ZE,TOP,.05,(ZE-GH,ZE+GH,GY));face((WX,-ZE),(0,1),(1,0),2*ZE,TOP,.02,(ZE-GH,ZE+GH,GY))
for z0,z1 in((-ZE,-GH-.3),(GH+.3,ZE)):core(WX-TH+.75,WX-.45,z0,z1,TOP-.12);COL.append((WX-TH/2,(z0+z1)/2,TH/2,(z1-z0)/2,-1,TOP))
core2=box(WX-TH/2,(GY+TOP)/2-.05,0,TH-1.2,TOP-GY,2*GH+.8);B.add(G,*core2);COL.append((WX-TH/2,0,TH/2,GH+.3,GY,TOP))
slabs(WX-TH+.6,WX-.1,-ZE,ZE,TOP+.02,1.6,1.3,.14)
def merlons(a,b,out,y):
    a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;ry=np.arctan2(-d[1],d[0]);n=max(1,round(L/1.9));w=L/n;m=(a+b)/2;add(G,box(0,y+.30,0,L,.62,.62,.03),(m[0],0,m[1]),ry)
    for i in range(n):
        p=a+d*(i+.5)*w;V=[];hw=w*.36;pr=[(-hw,0),(-hw,.62),(-hw*.72,.86),(0,1.0),(hw*.72,.86),(hw,.62),(hw,0)]
        for q in(-.24,.24):V+=[[x,y+.6+yy,q] for x,yy in pr]
        k=len(pr);add(G,(np.array(V),[[j,(j+1)%k,(j+1)%k+k,j+k] for j in range(k)]+[list(range(k))[::-1],list(range(k,2*k))]),(p[0],0,p[1]),ry)
    COL.append((m[0],m[1],*((.32,L/2) if abs(d[1])>.5 else (L/2,.32)),y-.1,y+1.5))
BAS=[(-104,8,12,9.0),(-17,7,11,9.0),(17,7,11,9.0),(104,8,12,9.0)]
def bastion(zc,hz,dp,H):
    x1=WX-TH+.3;x0=x1-dp;face((x0,zc-hz),(0,1),(-1,0),2*hz,TOP,.05);face((x0,zc-hz),(1,0),(0,-1),dp,TOP,.05);face((x0,zc+hz),(1,0),(0,1),dp,TOP,.05);core(x0+.8,x1+1,zc-hz+.8,zc+hz-.8,TOP-.12);slabs(x0+.5,x1+.4,zc-hz+.5,zc+hz-.5,TOP+.02,1.6,1.3,.14);COL.append(((x0+x1)/2,zc,dp/2,hz,-1,TOP))
    merlons((x0+.75,zc-hz+.4),(x0+.75,zc+hz-.4),(-1,0),TOP);merlons((x0+.4,zc-hz+.75),(x1-.2,zc-hz+.75),(0,-1),TOP);merlons((x0+.4,zc+hz-.75),(x1-.2,zc+hz-.75),(0,1),TOP)
for b_ in BAS:bastion(*b_)
zs=sorted([(-ZE,)]+[(ZE,)]);cuts=[-ZE]+[v for z,hz,_,_ in BAS for v in(z-hz,z+hz)]+[ZE]
for i in range(0,len(cuts),2):
    a,b=cuts[i],cuts[i+1]
    if b-a>.5:merlons((WX-TH+.72,a),(WX-TH+.72,b),(-1,0),TOP)
# gateway: tall stone frame, carved lintel, passage walls, open timber leaves
for fx,s in((WX-TH-.05,-1),(WX+.05,1)):
    for z in(-1,1):v,f=box(fx,GY/2-.2,z*(GH-.28),.9,GY+.4,.62,.03);B.add(G,v,f);v,f=box(fx+s*.12,GY/2-.2,z*(GH-.72),.7,GY+.4,.34,.03);B.add(G,v,f)
    v,f=box(fx,GY+.20,0,1.0,.95,2*GH+1.6,.03);B.add(G,v,f);v,f=box(fx+s*.12,GY-.36,0,.75,.34,2*GH-.9,.03);B.add(G,v,f);v,f=loft(rect(.62,GH+1.0,fx+s*.15,0),[(GY+.66,0),(GY+.74,.14),(GY+.86,.16),(GY+.95,-.05)]);B.add(G,v,f)
    A['ring']('trim','lozenge',rect(.50,GH+.80,fx,0),.03,GY+.0,GY+.42)
for z in(-1,1):
    v,f=box(WX-TH/2,GY/2-.3,z*(GH+.22),TH-.2,GY+.6,.6);B.add(G,v,f)
    for k in range(4):
        w=.62;x=WX-TH-.2-(k+.5)*w-.1;zz=z*(GH-.35);v,f=box(x,2.75,zz,w-.02,5.4,.16,.015);B.add('wood',v,f)
        for y in(.7,1.9,3.1,4.3,5.0):v,f=box(x,y,zz-z*.10,w,.18,.05);B.add('dark',v,f);v,f=lathe([(0,.05),(.05,.045),(.12,.0)],6);B.add('dark',np.stack([v[:,0]+x,v[:,2]+y,zz-z*(v[:,1]+.12)],1),f)
    COL.append((WX-TH-1.6,z*(GH-.35),1.35,.12,-1,5.4))
slabs(WX-TH-1,WX+1,-GH+.3,GH-.3,.06);COL.append((WX-TH/2,0,TH/2+1,GH,-1,.06))
# stairs on the inner face
RAMP=[]
for zt in(14,-40):
    n=26;L=13.;xw=3.
    for k in range(n):y=TOP*(n-k)/n;z=zt+L*(k+.5)/n;v,f=box(WX+xw/2,y/2-.2,z,xw,y+.4,L/n+.02,.012);B.add(G,v,f)
    face((WX+xw,zt-3),(0,1),(1,0),3,TOP,0);v,f=box(WX+xw/2,TOP/2-.2,zt-1.5,xw,TOP+.4,3,.02);B.add(G,v,f);COL.append((WX+xw/2,zt-1.5,xw/2,1.5,-1,TOP));RAMP.append(['ramp',WX+xw/2,zt,xw/2,L,0,TOP])
    for k in range(13):y=TOP*(12.5-k)/13;COL.append((WX+xw-.06,zt+k+.5,.06,.5,-1,max(.1,y-.1)))
    merlons((WX+.2,zt-3.2),(WX+xw-.1,zt-3.2),(0,-1),TOP-.45)
# causeway and moat edges
MX0,MX1=-302,-259
slabs(MX0-6,WX-TH-.6,-4,4,.06,1.6,1.2)
for z in(-1,1):face((MX0-2,z*4),(1,0),(0,z),MX1-MX0+4,.0,.0,None,-3.4);kerb((MX0-4,z*4.1),(MX1+2,z*4.1))
for x,s in((MX0,1),(MX1,-1)):
    for z0,z1 in((-ZE-14,-4.4),(4.4,ZE+14)):face((x,z0),(0,1),(s,0),z1-z0,.02,0,None,-3.4);v,f=box(x-s*.35,.12,(z0+z1)/2,.9,.5,z1-z0,.04);B.add(G,v,f);COL.append((x-s*.35,(z0+z1)/2,.45,(z1-z0)/2,-1,1.3))
COL.append(((MX0+WX)/2,0,(WX-MX0)/2+6,4,-1,.06))
# ------------------------------------------------ the street
def house(x,z,ry,w=7,d=5.4,h=2.6,roof='thatch'):
    T=lambda p:xf(np.array([p],float),(x,0,z),ry)[0]
    add(G,loft(rect(w/2+.5,d/2+1.3),[(-.2,.05),(.28,.05),(.34,0)],(0,1)),(x,0,z),ry)
    for a in((0,h*.37+.3,-d/2,w,h*.74,.28),(-w/2,h*.45+.3,.1,.28,h*.90,d-.3),(w/2,h*.45+.3,.1,.28,h*.90,d-.3)):add('mud',box(*a[:3],*a[3:],.03),(x,0,z),ry)
    for s in(-1,1):add('mud',box(s*(w/4+.28),h/2+.3,d/2-.6,w/2-.56,h,.28,.03),(x,0,z),ry);add('dark',box(s*(w/4+.35),1.75,d/2-.45,.75,.6,.04),(x,0,z),ry);add('wood',box(s*(w/4+.35),1.75,d/2-.43,.95,.08,.08),(x,0,z),ry)
    add('mud',box(0,h+.05,d/2-.6,1.2,.6,.28),(x,0,z),ry);add('dark',box(0,1.2,d/2-.85,1.1,1.9,.05),(x,0,z),ry)
    for s in(-1,1):pole('wood',T((s*.6,.3,d/2-.44)),T((s*.6,2.4,d/2-.44)),.06,6,1)
    for q in np.linspace(-w/2+.15,w/2-.15,4):pole('wood',T((q,.3,d/2+1.0)),T((q,h*.86,d/2+1.0)),.085,8,.85)
    pole('wood',T((-w/2-.3,h*.86,d/2+1.0)),T((w/2+.3,h*.86,d/2+1.0)),.075,6,1)
    # hipped roof with a deep soft edge
    e=.75;ex,ez0,ez1=w/2+e,-d/2-e,d/2+1.0+e;zr=(ez0+ez1)/2;hr=h+.3+(ez1-ez0)*.36;lo=h*.72;n=10;V=[];F=[]
    for k,(t,dy) in enumerate([(0,-.16),(0,.10),(.33,.06),(.66,.03),(1,0)]):
        ax=ex*(1-t)+(w/2-1.4)*t;az0=ez0*(1-t)+zr*t;az1=ez1*(1-t)+zr*t;yy=lo+(hr-lo)*t+dy;loop=[(-ax+2*ax*i/n,az1) for i in range(n)]+[(ax,az1+(az0-az1)*i/n) for i in range(n)]+[(ax-2*ax*i/n,az0) for i in range(n)]+[(-ax,az0+(az1-az0)*i/n) for i in range(n)];V+=[[a,yy+r.normal()*.03*(k<3),b] for a,b in loop]
    m=4*n;F=[[k*m+j,k*m+(j+1)%m,(k+1)*m+(j+1)%m,(k+1)*m+j] for k in range(4) for j in range(m)];add(roof,(np.array(V),F),(x,0,z),ry);add('dark',(np.array(V[:m])+[0,.05,0],[list(range(m))[::-1]]),(x,0,z),ry)
    c=abs(np.cos(ry))>.7;COL.append((x,z,(w/2+.5 if c else d/2+1.3),(d/2+1.3 if c else w/2+.5),-1,.34));p=T((0,0,-.35));COL.append((p[0],p[2],(w/2+.1 if c else d/2-.2),(d/2-.2 if c else w/2+.1),-1,2.9))
HX=[]
for s in(-1,1):
    x=-84-(s>0)*4
    while x>-222:
        w=r.uniform(6.2,8.6);
        if abs(x+150)>6 and abs(x+112)>6:house(x,s*r.uniform(11.4,12.6),0 if s<0 else np.pi,w,r.uniform(4.8,5.8),r.uniform(2.4,2.8));HX.append((x,s))
        x-=w+r.uniform(3.2,5.6)
for x,z,ry in((-158,34,-np.pi/2),(-158,47,-np.pi/2),(-142,40,np.pi/2),(-104,-36,np.pi/2),(-120,-32,-np.pi/2),(-120,-46,-np.pi/2)):house(x,z,ry)
def granary(x,z):
    n=24;V=[];L=[(0,2.3),(.5,2.5),(1.6,2.75),(2.8,2.6),(3.4,2.2)]
    add(G,lathe([(-.2,2.8),(.45,2.8),(.5,2.7)],20),(x,0,z));add('mud',lathe([(y+.45,q) for y,q in L],n),(x,0,z));add('thatch',lathe([(3.55,2.9),(3.75,3.0),(4.5,1.9),(5.4,.35),(5.5,.05)],n),(x,0,z));add('dark',box(0,2.6,2.62,.7,.7,.1),(x,0,z));COL.append((x,z,2.7,2.7,-1,4))
for x,z in((-206,30),(-199,37),(-208,40)):granary(x,z)
def stall(x,z,ry,m):
    T=lambda p:xf(np.array([p],float),(x,0,z),ry)[0]
    for a,b in((-1.4,-1),(1.4,-1),(-1.4,1),(1.4,1)):pole('wood',T((a,-.1,b)),T((a,2.15 if b>0 else 2.6,b)),.05)
    cloth([T((-1.7,2.65,-1.25)),T((1.7,2.65,-1.25)),T((1.7,2.05,1.5)),T((-1.7,2.05,1.5))],m,.10,8);add('wood',box(0,.55,.2,2.6,.08,1.1,.01),(x,0,z),ry)
    for a in(-1.1,1.1):add('wood',box(a,.27,.2,.09,.54,.9),(x,0,z),ry)
    COL.append((x,z,1.4,1.0,-1,.62))
for i,x in enumerate((-90,-101,-128,-138,-166,-177,-190,-214)):stall(x,(5.8 if i%2 else -5.8),np.pi if i%2 else 0,'cloth' if i%3 else 'cloth2')
# paved court around the temple, tall lamp pillars, and small roofed shrines along the court wall
slabs(-30,30,-30,33.5,.05,1.7,1.25,.16,lambda x,z:abs(x)<17.6 and abs(z)<17.6 or abs(x)<3.1 or abs(z)<3.1 or abs(x)<3.4 and 20<z<29)
COL.append((0,0,30,30,-1,.05))
def stambha(x,z):
    add(G,loft(rect(.95,.95),[(-.1,0),(.30,0),(.32,-.14),(.62,-.14),(.64,-.28),(.95,-.28),(.97,-.40)],(0,1)),(x,0,z))
    v,f=loft(rect(.42,.42),[(.95,0),(2.0,-.02),(2.02,.06),(2.16,.06),(2.18,-.05),(3.3,-.07),(3.32,.03),(3.46,.03),(3.48,-.08),(4.7,-.11),(4.72,.0),(4.86,.0),(4.88,-.12),(5.5,-.14),(5.55,.10),(5.70,.16),(5.76,.16),(5.80,-.02),(6.0,-.05),(6.15,-.30)]);add(G,(v,f),(x,0,z))
    for y in(2.09,3.39,4.79):
        for a in range(8):t=a*np.pi/4;add(G,lathe([(-.06,.03),(-.02,.12),(.03,.14),(.04,.09)],8),(x+np.cos(t)*.58,y,z+np.sin(t)*.58))
    COL.append((x,z,.95,.95,-1,.32));COL.append((x,z,.55,.55,-1,6))
for x,z in((-11,24),(11,24),(26,-11),(-26,-11)):stambha(x,z)
def shrine(x,z,ry):
    add(G,loft(rect(1.5,1.7),[(-.1,.05),(.35,.05),(.37,-.06),(.60,-.06)],(0,1)),(x,0,z),ry)
    for a in((-1.05,1.75,0,.34,2.35,2.5),(1.05,1.75,0,.34,2.35,2.5),(0,1.75,-1.05,2.1,2.35,.34)):add(G,box(*a,.02),(x,0,z),ry)
    add('dark',box(0,1.6,-.6,1.6,2.0,.06),(x,0,z),ry);add(G,box(0,2.75,1.15,2.2,.36,.34,.02),(x,0,z),ry)
    y=2.92;h=1.62
    for k in range(6):
        add(G,loft(rect(h,h),[(y,-.22),(y+.10,-.02),(y+.18,0),(y+.26,-.06),(y+.30,-.24),(y+.44,-.24)],(1,1)),(x,0,z),ry);y+=.43;h-=.235
    add(G,lathe([(y,.30),(y+.10,.42),(y+.24,.40),(y+.34,.16),(y+.42,.20),(y+.52,.16),(y+.70,.02)],16),(x,0,z));COL.append((x,z,1.6,1.7,-1,3));COL.append((x,z,1.3,1.3,3,5.6))
for x,z,ry in((-58,-60,np.pi/2),(-58,60,np.pi/2),(58,-60,-np.pi/2),(58,60,-np.pi/2),(-58,-34,np.pi/2),(58,-34,-np.pi/2),(-58,34,np.pi/2),(58,34,-np.pi/2),(-30,-68,0),(30,-68,0),(-30,68,np.pi),(30,68,np.pi)):shrine(x,z,ry)
LAMP=[(-6,-24),(6,-24),(24,-5.5),(24,5.5),(-24,-5.5),(-24,5.5),(-6,60),(6,60),(-72,-9),(-72,9)]
for x,z in LAMP:
    add(G,loft(rect(.34,.34),[(-.1,0),(.18,0),(.20,-.05),(.28,-.05),(.30,-.12),(.34,-.12)],(0,1)),(x,0,z));add(G,lathe([(.32,.17),(.40,.19),(.44,.12),(.70,.10),(.74,.14),(.80,.14),(.84,.095),(1.10,.09),(1.14,.13),(1.18,.13),(1.22,.10),(1.28,.22),(1.34,.29),(1.38,.29),(1.38,.24),(1.33,.05)],16),(x,0,z));COL.append((x,z,.3,.3,-1,1.35))
BAN=[(-236,-4.6),(-236,4.6),(-78,-4.4),(-78,4.4),(-150,5),(-112,-5),(76,-6),(76,6),(-6,84),(6,84)]
for x,z in BAN:pole('wood',(x,-.2,z),(x,5.2,z),.045,8,.8);add(G,box(0,.12,0,.5,.34,.5,.03),(x,0,z));COL.append((x,z,.22,.22,-1,2))
if __name__=='__main__':
    print(sum(len(B.merged(m)[1]) for m in B.q))
    print(bake.run(B,'fort',float(sys.argv[1]) if len(sys.argv)>1 else .4,[],{'wood':(.2,.13,.08),'cloth':(.5,.42,.3),'cloth2':(.22,.17,.12),'rope':(.3,.24,.15),'mud':(.42,.27,.17),'thatch':(.3,.23,.13),'dark':(.02,.02,.02)},{'granite':3.5,'floor':3,'mud':2.,'thatch':2.5},size=420,sun=(-.66,.47,.59)))
    json.dump({'col':[[round(float(x),3) for x in c] for c in COL],'ramp':RAMP,'lamps':LAMP,'banners':BAN,'moat':[MX0,MX1]},open('../assets_src/models/fort.json','w'))
