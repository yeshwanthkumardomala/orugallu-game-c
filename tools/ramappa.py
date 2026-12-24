"""Ramappa (Rudreshvara, Palampet, 1213): hall with three porches, shrine to the west under a brick tower, star platform about 42 by 38 m.
Built in the vocabulary of temple.py. Plan and platform follow published measurements; wall and tower detail is our reading of photographs."""

import numpy as np,pickle;from stone import *
S,FIG=pickle.load(open('raw/sculpt.pkl','rb'))
P0=1.15   # top of the platform
F0=P0+.85 # hall floor
CH=2.72   # clear pillar height to underside of beam
rng=np.random.default_rng(1163)
def ramappa(rows):
    B=Bag();COL=[]  # COL: (cx,cz,hx,hz,y0,y1)
    G='granite';D='dolerite';T='trim';TD='trimdark'
    def trim(m,name,a,b,y0,y1,rep=None,out=.006):
        """relief band on a vertical face from point a to b (x,z), facing the left-hand normal"""
        a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);n=np.array([-d[1],d[0]])/L*abs(out);v0,v1,r=rows[name];k=rep or max(1,round(L/((y1-y0)*(2048/ r)/((v1-v0)*2048))))/r;nu=max(1,int(L/.6));V,F,U=grid([a[0]+n[0],y0,a[1]+n[1]],[d[0],0,d[1]],[0,y1-y0,0],nu,1);o=rng.integers(0,r)/r;B.add(m,V,F,np.stack([o+U[:,0]*k,1-(v1+(v0-v1)*U[:,1])],1))
    def panel(m,name,c,u,v):
        x0,v0,x1,v1=rows['p_'+name];c,u,v=map(np.array,(c,u,v));V,F,U=grid(c-u/2-v/2,u,v,2,2);B.add(m,V,F,np.stack([x0+(x1-x0)*U[:,0],1-(v1+(v0-v1)*U[:,1])],1))
    def put(m,VF,p=(0,0,0),ry=0,s=1.):B.add(m,xf(VF[0],p,ry,s),VF[1])
    def ring(m,name,poly,o,y0,y1):
        q=offset(poly,o);n=len(q)
        for i in range(n):
            a,b=q[i],q[(i+1)%n]
            if np.linalg.norm(a-b)>.16:trim(m,name,b,a,y0,y1,out=-.006)
    def setB(b,c):
        nonlocal B,COL;B,COL=b,c
    ramappa.api={'set':setB}
    # ------------------------------------------------------------ platform of laid blocks
    plat=[];h=17.8
    # outline: big star with a southern projection for the stairs
    O=star2(18.7,[(1.6,0),(1.7,1.4),(1.8,1.4),(1.6,1.2)]);O=np.array(O)*[1.105,1]
    c1=[(-.95,.34),(-.35,.30),(.10,.30),(.12,.20),(.34,.20),(.36,.10),(.80,.10),(.82,.20),(.98,.20),(1.0,.12),(P0-.10,.12),(P0-.08,.26),(P0,.26)]
    V,F=loft(O,c1,(0,0));B.add(G,V,F)
    ring(T,'eleph',O,.105,.40,.76)
    # paving: individually cut slabs, slightly uneven
    from matplotlib.path import Path
    PO=Path(offset(O,.03));z=-19.
    def pave(path,z0,z1,x0,x1,y,hole=None,m=G,sl=(.8,1.5),dp=(.55,.95)):
        z=z0
        while z<z1:
            d=rng.uniform(*dp);x=x0+rng.uniform(0,.6)
            while x<x1:
                w=rng.uniform(*sl);c=[(x+.004,z+.004),(x+w-.004,z+.004),(x+w-.004,z+d-.004),(x+.004,z+d-.004)];cx,cz=x+w/2,z+d/2
                if path.contains_point((cx,cz)) and not path.contains_points(c).all() and path is PO:
                    from shapely.geometry import Polygon as SP;g=SP(path.vertices).buffer(0).intersection(SP(c))
                    if g.geom_type=='Polygon' and g.area>.05 and not (hole and hole(cx,cz,w,d)):
                        q=np.array(g.exterior.coords)[:-1];area=sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1] for i in range(len(q)));v,f=loft(q if area>0 else q[::-1],[(y-.12,0),(y-.001,0)],(0,1));B.add(m,v,f)
                elif path.contains_points(c).all() and not (hole and hole(cx,cz,w,d)):
                    v,f=box(cx,y-.06+rng.uniform(-.004,.003),cz,w-.008,.12,d-.008,.007);B.add(m,v,f)
                x+=w
            z+=d
    hall=7.35
    ins=lambda x,z,w=0,d=0:(abs(x)+w/2<hall-.1 and abs(z)+d/2<hall-.1)
    v,f=loft(O,[(P0-.12,-.03),(P0-.035,-.03)],(0,1));B.add(G,v,f)
    pave(PO,-19.6,19.6,-21.4,21.4,P0,hole=lambda x,z,w,d:ins(x,z) or max(abs(x+13.3),abs(z))<4.4 or (abs(x)<4.6 and abs(z)<11.4) or (abs(z)<4.6 and -7<x<11.4))
        # ------------------------------------------------------------ pillars
    def pillar(x,z,y,H,kind=0,r=.30,seg=28):
        m,t=(D,TD) if kind==1 else (G,T);k=(H-2.72)
        a=r*1.12;V,F=loft(rect(a,a,x,z),[(y,.10),(y+.10,.10),(y+.12,.03),(y+.20,.03),(y+.225,.075),(y+.29,.075),(y+.31,0),(y+.36,0)],(0,1));B.add(m,V,F)
        b=y+.36;V,F=loft(rect(r,r,x,z),[(b,0),(b+.70,0),(b+.73,-.03)],(0,1));B.add(m,V,F)
        for i in range(4):
            u=i*np.pi/2;q=lambda p:(x+p[0]*np.cos(u)+p[1]*np.sin(u),z-p[0]*np.sin(u)+p[1]*np.cos(u));R=r+.001
            if kind==1:trim(t,'dancer',q((-r*.92,R)),q((r*.92,R)),b+.05,b+.60,rep=1/12);trim(t,'bead',q((-r,R)),q((r,R)),b+.62,b+.69)
            else:trim(t,['garland','petal','scroll','lozenge'][(int(x*3+z*5))%4],q((-r,R)),q((r,R)),b+.50,b+.68)
        c=b+.73
        L=[(c,r*.92)]+arc(c+.02,r*.98,c+.10,r*.98,.05,4)+[(c+.11,r*.80),(c+.135,r*.80)]+arc(c+.14,r*.95,c+.20,r*.95,.035,4)+[(c+.21,r*.74),(c+.25,r*.74)]+arc(c+.255,r*.90,c+.31,r*.90,.03,4)+[(c+.32,r*.86)];V,F=lathe(L,seg);B.add(m,xf(V,(x,0,z)),F)
        e=c+.32;V,F=loft(rect(r*.93,r*.93,x,z),[(e,-.03),(e+.03,0),(e+.40+k,0),(e+.43+k,-.03)]);B.add(m,V,F)
        for i in range(4):
            u=i*np.pi/2;R=r*.93+.001;q=lambda p:(x+p[0]*np.cos(u)+p[1]*np.sin(u),z-p[0]*np.sin(u)+p[1]*np.cos(u));trim(t,['lozenge','scroll','hamsa'][(int(x*2+z*3+i))%3],q((-r*.9,R)),q((r*.9,R)),e+.13+k*.5,e+.30+k*.5)
        g=e+.43+k
        # turned neck, then the great flaring disc capital
        L=[(g,r*.80)]+arc(g+.02,r*.92,g+.09,r*.92,.03,4)+[(g+.10,r*.70),(g+.13,r*.70)]+arc(g+.14,r*.80,g+.22,r*.84,.05,4)+[(g+.235,r*.66),(g+.27,r*.66),(g+.30,r*.98),(g+.345,r*1.45),(g+.375,r*1.86),(g+.40,r*1.95),(g+.425,r*1.95),(g+.435,r*1.80),(g+.45,r*1.30)];V,F=lathe(L,seg+4);B.add(m,xf(V,(x,0,z)),F)
        h=g+.45;V,F=loft(rect(r*1.18,r*1.18,x,z),[(h,-.02),(h+.02,0),(h+.10,0)]);B.add(m,V,F)
        # cross bracket with rolled ends
        A=r*2.55;w=r*.62;y0=h+.10;pr=[(-A,.30),(-A,.17)]+[(-A+.10-.10*np.cos(t)+.0,.13-.085*np.sin(t)) for t in np.linspace(.2,np.pi*.62,6)]+[(-r*1.15,.075),(-r*1.05,0),(r*1.05,0),(r*1.15,.075)]+[(A-.10+.10*np.cos(t),.13-.085*np.sin(t)) for t in np.linspace(np.pi*.62,.2,6)]+[(A,.17),(A,.30)]
        for ry in(0,np.pi/2):
            n=len(pr);V=[[p[0],y0+p[1],s*w] for s in(-1,1) for p in pr];F=[[i,(i+1)%n,(i+1)%n+n,i+n] for i in range(n)]+[list(range(n))[::-1],list(range(n,2*n))];B.add(m,xf(np.array(V),(x,0,z),ry),F)
        COL.append((x,z,r+.04,r+.04,y,y+H));return y0+.30
    # ------------------------------------------------------------ hall floor and plinth
    por=4.75;q_=11.9;cross=np.array([[hall,-hall],[hall,-por],[q_,-por],[q_,por],[hall,por],[hall,hall],[por,hall],[por,q_],[-por,q_],[-por,hall],[-hall,hall],[-hall,-hall],[-por,-hall],[-por,-q_],[por,-q_],[por,-hall]],float)
    TR=[lambda x,z:(x,z),lambda x,z:(z,-x),lambda x,z:(-x,-z)] # south, east and north porches
    V,F=loft(cross,[(P0-.05,.42),(P0+.10,.42),(P0+.12,.30),(P0+.20,.30)]+arc(P0+.21,.30,P0+.33,.24,.07,5)+[(P0+.34,.16),(P0+.44,.16),(P0+.46,.26),(P0+.56,.26),(P0+.58,.14),(P0+.70,.14),(P0+.72,.24),(F0-.02,.24)],(0,0));B.add(G,V,F);ring(T,'scroll',cross,.145,P0+.585,P0+.695)
    pc=Path(offset(cross,.23));pave(pc,-12.1,12.1,-7.7,12.1,F0,m='floor',sl=(.7,1.35),dp=(.6,.95));V,F,U=grid([-7.6,F0-.07,12.2],[19.8,0,0],[0,0,-24.4],16,18);B.add(G,V,[f for f in F if pc.contains_point(V[f].mean(0)[[0,2]])])
    COL.append((0,0,hall+.24,hall+.24,-1,F0));COL.append((0,9.6,por+.24,2.54,-1,F0));COL.append((0,-9.6,por+.24,2.54,-1,F0));COL.append((9.6,0,2.54,por+.24,-1,F0))
    ax=[-6.9,-4.35,-1.9,1.9,4.35,6.9];ys=F0
    beamY=0
    for x in ax:
        for z in ax:
            if abs(x)>6 and abs(z)>6:continue
            c=abs(x)<2 and abs(z)<2;beamY=pillar(x,z,ys,CH,1 if c else 0,.34 if c else .285,32 if c else 24)
    for x in(-4.35,-1.9,1.9,4.35):
        for z in(9.25,11.45):
            if abs(x)<2 and z<10:continue
            for t_ in TR:pillar(*t_(x,z),ys,CH,0,.31 if z>10 else .285,28)
    # beams
    bh=.36
    def beam(x0,z0,x1,z1,w=.40):
        L=abs(x1-x0)+abs(z1-z0);cx,cz=(x0+x1)/2,(z0+z1)/2;alongx=abs(x1-x0)>abs(z1-z0);hx,hz=(L/2,w/2) if alongx else (w/2,L/2);V,F=loft(rect(hx,hz,cx,cz),[(beamY,-.015),(beamY+.03,0),(beamY+.22,0),(beamY+.24,.03),(beamY+bh,.03)],(1,0));B.add(G,V,F)
        for s in(-1,1):
            if alongx:a,b=((x0,cz+s*w/2),(x1,cz+s*w/2));a,b=(a,b) if s>0 else (b,a)
            else:a,b=((cx+s*w/2,max(z0,z1)),(cx+s*w/2,min(z0,z1)));a,b=(a,b) if s>0 else (b,a)
            trim(T,'lozenge' if L<5 else 'scroll',a,b,beamY+.05,beamY+.20)
    for z in ax:beam(ax[0]-.3,z,ax[-1]+.3,z)
    for x in ax:beam(x,ax[0]-.3,x,ax[-1]+.3)
    for t_ in TR:
        for a_,b_ in [((x,6.9),(x,11.75)) for x in(-4.35,-1.9,1.9,4.35)]+[((-4.65,9.25),(4.65,9.25)),((-4.65,11.45),(4.65,11.45))]:
            p,q=t_(*a_),t_(*b_);beam(min(p[0],q[0]),min(p[1],q[1]),max(p[0],q[0]),max(p[1],q[1]))
    # ceilings: flat lotus slabs, corbelled lantern in the centre
    cy=beamY+bh
    def ceil(x0,x1,z0,z1,centre=False):
        cx,cz=(x0+x1)/2,(z0+z1)/2;wx,wz=x1-x0,z1-z0
        if not centre:
            V,F,U=grid([x0,cy+.02,z0],[wx,0,0],[0,0,wz],max(2,int(wx/.5)),max(2,int(wz/.5)));B.add(G,V,F);s=min(wx,wz)-.55
            V,F=loft(rect(s/2+.08,s/2+.08,cx,cz),[(cy-.05,-.02),(cy-.03,0),(cy+.03,0)],(1,0));B.add(G,V,F);panel(T,'lotus' if (int(cx*7+cz*3)%2) else 'medal',(cx,cy-.056,cz),(s,0,0),(0,0,s));return
        q=wx/2;y=cy
        # dark stone behind the lantern, facing inward only: without it daylight shows in the joints between the turning squares
        bx=rect(q+.12,q+.12);V=[[p[0],yy,p[1]] for yy in(cy-.02,cy+1.6) for p in bx];F=[[i,(i+1)%4,(i+1)%4+4,i+4] for i in range(4)]+[[4,5,6,7]];V=np.array(V,float);mid=V.mean(0);F=[f if np.dot(np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]]),mid-V[f].mean(0))>0 else f[::-1] for f in F];B.add(D,V,F)
        for k in range(4):   # rotated squares, each corbelled over the last
            P=rect(q*2,q*2);R=q*.98;
            rotk=np.pi/4*(k%2);c,s=np.cos(rotk),np.sin(rotk);inn=np.array([[a*c-b*s,a*s+b*c] for a,b in rect(R*.98,R*.98)*(1 if k%2==0 else .985)])
            V=[];F=[];N=4
            for yy,off in((y,0),(y+.26,-.05),(y+.30,-.16)):
                for p in offset(inn,off):V.append([p[0],yy,p[1]])
            for a in range(2):
                for i in range(N):p0=a*N+i;p1=a*N+(i+1)%N;F.append([p0,p1,p1+N,p0+N])
            if k:  # soffit triangles between the outer square and this rotated square
                pass
            B.add(D,V,F);prev=inn
            # soffit slab with square hole
            q2=q*(.7071 if k<3 else .5);rk=np.pi/4*((k+1)%2);c2,s2=np.cos(rk),np.sin(rk);hole=np.array([[a*c2-b*s2,a*s2+b*c2] for a,b in rect(q2*.98,q2*.98)]);o=offset(inn,-.10)
            ta=np.linspace(0,2*np.pi,49)[:-1]
            def rad(poly,t):
                d=np.array([np.cos(t),np.sin(t)]);best=9
                for i in range(len(poly)):
                    a,b=poly[i],poly[(i+1)%len(poly)];M=np.array([d,a-b]).T
                    if abs(np.linalg.det(M))<1e-9:continue
                    u,v=np.linalg.solve(M,a)
                    if u>0 and -1e-6<=v<=1+1e-6:best=min(best,u)
                return best
            V=[];n=len(ta)
            for f in(1.,.5,0.):
                for t in ta:r0,r1=rad(o,t),rad(hole,t);r=r1+(r0-r1)*f;V.append([np.cos(t)*r,y+.27,np.sin(t)*r])
            F=[[a*n+i,(a+1)*n+i,(a+1)*n+(i+1)%n,a*n+(i+1)%n] for a in range(2) for i in range(n)];F=[f[::-1] for f in F];B.add(D,V,F);y+=.27;q=q2
        panel(TD,'lotus',(0,y+.02,0),(q*2.05,0,0),(0,0,q*2.05));V,F=lathe([(y-.34,.0),(y-.30,.05),(y-.20,.13),(y-.10,.20),(y-.02,.24),(y+.02,.10)],20);B.add(D,V,F)
    for i in range(5):
        for j in range(5):ceil(ax[i],ax[i+1],ax[j],ax[j+1],i==2 and j==2)
    for t_ in TR:
        for a,b in((-4.35,-1.9),(-1.9,1.9),(1.9,4.35)):
            for c_,d_ in((6.9,9.25),(9.25,11.45)):p,q=t_(a,c_),t_(b,d_);ceil(min(p[0],q[0]),max(p[0],q[0]),min(p[1],q[1]),max(p[1],q[1]))
    # ------------------------------------------------------------ eave: thin sloping slab on carved rafters
    ey=cy+.02
    def eave(P,o1,y,drop,skip=None):
        n=len(P);A=offset(P,.05);C=offset(P,o1);t=.085
        sect=[(A,y),(C,y-drop),(offset(P,o1+.02),y-drop+.03),(offset(P,o1+.02),y-drop+.12),(offset(P,o1-.04),y-drop+.135),(offset(P,.02),y+t+.03)]
        V=[[x,yy,z] for q,yy in sect for x,z in q];F=[]
        for k in range(len(sect)-1):
            for i in range(n):
                a=k*n+i;b=k*n+(i+1)%n
                if skip and skip(P[i],P[(i+1)%n]):continue
                F.append([a,a+n,b+n,b][::1])
        B.add(G,V,F)
        for i in range(n):
            a,b=P[i],P[(i+1)%n];
            if skip and skip(a,b):continue
            L=np.linalg.norm(b-a);d=(b-a)/L;nn=np.array([d[1],-d[0]]);m=int(L/.34)
            for k in range(m+1):
                p=a+d*(k+.5)*L/(m+1);V=[];w=.042
                for s in(0,1):
                    for dd in(0,-.075):
                        for e in(-w,w):q=p+nn*(.06+s*(o1-.12))+d*e;V.append([q[0],y+(-drop*(.06+s*(o1-.12))/o1)+dd+.004,q[1]])
                B.add(G,V,[[0,1,5,4],[2,6,7,3],[0,4,6,2],[1,3,7,5],[4,5,7,6]])
            a2=C[i];b2=C[(i+1)%n];L2=np.linalg.norm(b2-a2);m=int(L2/.115)
            for k in range(m+1):
                q=a2+(b2-a2)*(k+.5)/(m+1)-nn*.02;v,f=lathe([(-.05,.0),(-.035,.02),(-.015,.028),(.0,.02)],6);B.add(G,xf(v,(q[0],y-drop,q[1])),f)
    def closed(a,b):
        m=(a+b)/2;return (abs(m[0])>hall-.1 and abs(m[1])<4.0) and False
    eave(cross,1.95,ey,.80)
    # stone bed that carries the eave: closes the gap between the outer beams and the roof
    oq,iq=offset(cross,.045),offset(cross,-.95);n_=len(cross)
    for y_,fl in((cy-.015,1),(cy+.075,0)):
        V=[[x,y_,z] for q in(oq,iq) for x,z in q];F=[[i,(i+1)%n_,(i+1)%n_+n_,i+n_] for i in range(n_)];B.add(G,V,F if fl else [f[::-1] for f in F])
    V=[[x,yy,z] for yy in(cy-.015,cy+.075) for x,z in oq];B.add(G,V,[[i,i+n_,(i+1)%n_+n_,(i+1)%n_] for i in range(n_)])
    V,F=loft(cross,[(ey+.05,.10),(ey+.26,.10),(ey+.28,.26),(ey+.36,.28),(ey+.40,.10),(ey+.62,.06),(ey+.64,.20),(ey+.74,.20),(ey+.78,-.05)],(0,1));B.add(G,V,F)
    for d,y in((-.9,.78),(-1.6,1.04)):
        V,F=loft(cross,[(ey+y,d),(ey+y+.10,d),(ey+y+.12,d+.16),(ey+y+.20,d+.16),(ey+y+.26,d-.05)],(0,1));B.add(G,V,F)
    # ------------------------------------------------------------ seat walls with baluster colonnettes
    def seat(a,b,flip=1):
        a,b=np.array(a,float),np.array(b,float);L=np.linalg.norm(b-a);d=(b-a)/L;n=np.array([d[1],-d[0]])*flip;c=(a+b)/2;ry=np.arctan2(-d[1],d[0]);W=lambda V:xf(V,(c[0],F0,c[1]),ry)
        hx=L/2
        v,f=loft(rect(hx,.20),[(0,.05),(.08,.05),(.10,0),(.14,0)],(0,0));B.add(G,W(v),f);v,f=loft(rect(hx,.10),[(.14,0),(.60,0)],(0,0));B.add(G,W(v),f);v,f=loft(rect(hx,.27),[(.58,-.04),(.60,0),(.66,0),(.68,-.02)],(1,1));B.add(G,W(v),f)
        m=max(2,int(L/.24))
        for k in range(m):
            x=-hx+(k+.5)*L/m
            for s in(-1,1):v,f=lathe([(.14,.055),(.19,.055),(.20,.035),(.26,.045),(.33,.058),(.38,.045),(.40,.03),(.42,.05),(.45,.05),(.46,.035),(.52,.06),(.59,.065)],10);B.add(G,W(v+[x,0,s*.115]),f)
        # leaning back-rest on the outside
        sg=1 if (W(np.array([[0,0,1.]]))[0][[0,2]]-c)@n>0 else -1
        V=np.array([[x,y,z*sg] for x in(-hx,hx) for y,z in((.66,.16),(.66,.27),(1.02,.44),(1.06,.42),(1.05,.33),(.70,.16))]);n6=6;F=[[i,(i+1)%n6,(i+1)%n6+n6,i+n6] for i in range(n6)]+[list(range(6))[::-1],list(range(6,12))];F=F if sg>0 else [q[::-1] for q in F];F=[q[::-1] for q in F];B.add(G,W(V),F)
        COL.append((c[0],c[1],hx if abs(d[0])>.5 else .28,.28 if abs(d[0])>.5 else hx,F0-.1,F0+1.02))
    for ti,t_ in enumerate(TR):
        S_=lambda a,b,f:seat(t_(*a),t_(*b),f)
        for sx in(-1,1):
            x0,x1=sorted((sx*4.75,sx*6.95));S_((x0,7.02),(x1,7.02),-1)
            S_((sx*4.45,7.30),(sx*4.45,8.90),(1 if sx<0 else -1)*-1);S_((sx*4.45,9.60),(sx*4.45,11.10),(1 if sx<0 else -1)*-1)
            x0,x1=sorted((sx*2.25,sx*4.0));S_((x0,11.55),(x1,11.55),-1)
    for z0,z1 in((-6.75,-4.6),(4.6,6.75)):seat((-7.0,z0),(-7.0,z1),1)
    # ------------------------------------------------------------ shrine towers of wall mouldings
    def shrine(cx,cz,face,dark=False):
        """face: rotation so that the doorway looks to the hall. Local: door towards +x"""
        ry={'e':0,'s':-np.pi/2,'w':np.pi}[face];a=4.55;poly=star2(a,[(.62,.0),(.55,.34),(.62,.34),(.5,.30)]);R=lambda V:xf(V,(cx,0,cz),ry);y=P0
        pr=[(y-.05,.62),(y+.16,.62),(y+.18,.50),(y+.26,.50)]+arc(y+.27,.46,y+.46,.40,.12,6)+[(y+.47,.30),(y+.56,.30),(y+.58,.42)]+arc(y+.59,.42,y+.70,.42,.05,4)+[(y+.71,.28),(y+.82,.28),(y+.84,.40),(y+.94,.40),(y+.96,.24),(y+1.10,.24),(y+1.12,.36),(y+1.20,.36),(y+1.22,.10),(y+1.28,.06)]
        w0=y+1.28;w1=w0+2.05;pr+=[(w0+.02,0),(w1,0),(w1+.02,.10),(w1+.09,.12),(w1+.10,.04),(w1+.16,.04)]+arc(w1+.17,.10,w1+.36,.34,-.09,6)+[(w1+.40,.34),(w1+.42,.22),(w1+.50,.22),(w1+.52,.40)]+arc(w1+.53,.40,w1+.66,.40,.05,4)+[(w1+.68,.22),(w1+.78,.22),(w1+.80,.46),(w1+.90,.50),(w1+.92,.30),(w1+1.02,.30),(w1+1.04,.60),(w1+1.14,.66),(w1+1.18,.55),(w1+1.24,.20)]
        # door recess: split polygon so the doorway stays open on +x
        V,F=loft(poly,pr,(0,1),grow);V2=np.array(V);keep=[]
        for f in F:
            c=V2[f].mean(0)
            if c[0]>a-.95 and abs(c[2])<1.9 and c[1]>F0-.02 and c[1]<w1+.5 and len(f)==4:continue
            keep.append(f)
        B.add(G,R(V),keep);top=w1+1.24
        for d,yy in((-1.0,0),(-1.7,.42),(-2.3,.80)):
            q=grow(poly,d);v,f=loft(q,[(top+yy,.0),(top+yy+.14,.0),(top+yy+.16,.22),(top+yy+.27,.25),(top+yy+.30,.06),(top+yy+.42,-.02)],(0,1),grow);B.add(G,R(v),f)
        def tw(m,name,a_,b_,y0,y1,out=.006):
            p=R(np.array([[a_[0],0,a_[1]],[b_[0],0,b_[1]]]));trim(m,name,p[0][[0,2]],p[1][[0,2]],y0,y1,out=out)
        n=len(poly);cnt=0
        for i in range(n):
            p,q=poly[i],poly[(i+1)%n];L=np.linalg.norm(q-p);d=(q-p)/L;nn=np.array([d[1],-d[0]]);mid=(p+q)/2
            if mid[0]>a-.99 and abs(mid[1])<1.95:continue
            if L<.2:continue
            for nm,y0,y1,o in(('petal',y+.985-.02,y+1.10-.005,.245),('hamsa',w1+.695,w1+.775,.225),('lozenge',y+.72,y+.81,.285)):
                a_,b_=grow(poly,o)[[i,(i+1)%n]];tw(T,nm,b_,a_,y0,y1,out=-.006)
            # pilaster or kuta-stambha on every facet
            def at(u,o):r=p+d*u+nn*o;return r
            ang=np.arctan2(nn[0],nn[1])
            def lp(VF,u,o,yy,sc=1.,m=G):c=at(u,o);B.add(m,R(xf(VF[0],(c[0],yy,c[1]),ang,sc)),VF[1])
            if L>1.9:   # main face: niche with figure, flanked by tower-pilasters
                c=L/2;v,f=loft(rect(.52,.14),[(0,.10),(.10,.10),(.12,.02),(.20,.02)],(0,1));lp((v,f),c,.10,w0)
                for sx in(-1,1):v,f=loft(rect(.075,.10),[(0,.02),(.08,.02),(.09,0),(1.05,0),(1.06,.03),(1.12,.05),(1.16,.05)],(0,1));lp((v,f),c+sx*.50,.09,w0+.20)
                v,f=loft(rect(.68,.16),[(0,-.02),(.04,.06),(.10,.10),(.14,.0),(.24,-.10),(.26,-.02),(.32,-.02),(.42,-.22),(.44,-.14),(.50,-.14),(.62,-.34)],(1,1));lp((v,f),c,.06,w0+1.36)
                k=['dancer0','dancer1','dancer2','dancer3','guard'][cnt%5];cnt+=1;v,f=S[k];v=v*[1,1,.42];lp((v,f),c,.135,w0+.21,.62)
                spots=[c-1.02,c+1.02] if L>2.6 else []
            else:spots=[L/2]
            for u in spots:
                w=min(.17,L*.30)
                v,f=loft(rect(w,.07),[(0,.05),(.09,.05),(.10,.01),(.16,.01),(.17,.035),(.21,.035),(.22,0),(.72,0),(.73,.025),(.79,.025),(.80,-.02),(.86,-.02),(.87,.03),(.93,.05),(.95,.0),(1.0,.0),(1.02,.05),(1.10,.09),(1.13,.09)],(0,1));lp((v,f),u,.05,w0+.02)
                v,f=loft(rect(w*1.05,.08),sum([[(.0+k*.115,.02-k*w*.115),(.055+k*.115,.02-k*w*.115),(.06+k*.115,.05-k*w*.115),(.10+k*.115,.05-k*w*.115),(.105+k*.115,-.0-k*w*.115)] for k in range(6)],[]),(0,1));lp((v,f),u,.05,w0+1.15);v,f=lathe([(0,.05),(.03,.07),(.07,.07),(.10,.03),(.13,.045),(.17,0.004)],10);lp((v,f),u,.05,w0+1.15+.69)
            # triangular leaf antefix on the base roll
            v=np.array([[-.16,0,0],[.16,0,0],[.13,.16,-.02],[.0,.40,-.05],[-.13,.16,-.02],[0,.12,.07]]);f=[[0,1,5],[1,2,5],[2,3,5],[3,4,5],[4,0,5]]
            for u in([L*.25,L*.75] if L>1.9 else [L/2]):lp((v,f),u,.50,y+.27,.9)
        # dark doorway: layered jambs, lintel, pierced screens, guardians
        X=a-.85
        for sz in(-1,1):
            v,f=loft(rect(.75,.60,X+.28,sz*2.25),[(F0-.1,0),(w1+.5,0)],(0,0));B.add(G,R(v),f)
            for k,(zz,xx) in enumerate(((.98,.0),(1.13,.07),(1.28,.14),(1.43,.21))):
                v,f=loft(rect(.09,.08,X-.10+xx,sz*zz),[(F0,0),(F0+2.35+k*.10,0)],(0,1));B.add(D,R(v),f);xe=X-.10+xx+.09
                tw(TD,['scroll','bead','lozenge','garland'][k] if False else 'lozenge',(xe,sz*zz+.075),(xe,sz*zz-.075),F0+.62,F0+2.3+k*.1)
            v,f=S['guard'];B.add(D,R(xf(v*[1,1,.5],(X+.24,F0+.02,sz*1.22),np.pi/2,.40)),f)
            # jali
            zc=sz*1.86;v,f=loft(rect(.05,.34,X+.12,zc),[(F0,0),(F0+.35,0)],(0,1));B.add(D,R(v),f)
            for i in range(5):
                for (dz,dy) in((0,0),):
                    v,f=loft(rect(.035,.028,X+.12,zc-.30+i*.15),[(F0+.35,0),(F0+2.45,0)],(0,0));B.add(D,R(v),f)
            for j in range(13):v,f=loft(rect(.030,.33,X+.12,zc),[(F0+.42+j*.165,0),(F0+.465+j*.165,0)],(1,1));B.add(D,R(v),f)
        v,f=loft(rect(.18,2.2,X+.02,0),[(F0+2.35,-.06),(F0+2.40,0),(F0+2.72,.04),(F0+2.76,.14),(F0+2.86,.16),(F0+2.90,.02),(F0+3.3,.02),(w1+.6,.02)],(1,0));B.add(D,R(v),f);xe=X+.02+.18+.03;tw(TD,'hamsa',(xe,2.0),(xe,-2.0),F0+2.44,F0+2.70)
        v,f=loft(rect(.22,1.0,X+.0,0),[(F0,.04),(F0+.12,.04),(F0+.14,0),(F0+.18,0)],(0,1));B.add(D,R(v),f)
        # sanctum box and the linga (seen only from the threshold)
        zz=1.75;x0,x1=-2.2,X-.1
        def quad(p):B.add('sanctum',R(np.array(p,float)),[[3,2,1,0]])
        for pts in([[x0,F0,-zz],[x0,F0,zz],[x0,F0+2.9,zz],[x0,F0+2.9,-zz]],[[x0,F0,zz],[x1,F0,zz],[x1,F0+2.9,zz],[x0,F0+2.9,zz]],[[x1,F0,-zz],[x0,F0,-zz],[x0,F0+2.9,-zz],[x1,F0+2.9,-zz]],[[x0,F0+.02,zz],[x0,F0+.02,-zz],[x1,F0+.02,-zz],[x1,F0+.02,zz]],[[x0,F0+2.9,-zz],[x0,F0+2.9,zz],[x1,F0+2.9,zz],[x1,F0+2.9,-zz]]):quad(pts)
        # the images themselves come from build_gods.py
        c=R(np.array([[0,0,0.]]))[0];COL.append((c[0],c[2],a+.05,a+.05,-1,top) if False else (cx,cz,a+.1,a+.1,-1,top))
        # vestibule between hall and shrine
        x0,x1=a-.9,13.3-hall+.05
        for sz in(-1,1):
            v,f=loft(rect((x1-x0)/2,.5,(x0+x1)/2,sz*2.75),[(P0-.05,.3),(P0+.5,.3),(P0+.52,0),(ey-.0,0)],(0,0));B.add(G,R(v),f);p=R(np.array([[(x0+x1)/2,0,sz*2.75]]))[0];COL.append((p[0],p[2],*( ((x1-x0)/2,.5) if face in'ew' else (.5,(x1-x0)/2)),-1,ey))
        v,f=grid([x0,F0,2.4],[x1-x0+.2,0,0],[0,0,-4.8],4,6)[:2];B.add('floor',R(v),f);v,f=grid([x0,cy+.0,-2.4],[x1-x0+.3,0,0],[0,0,4.8],4,6)[:2];B.add(G,R(v),f)
        v,f=loft(rect((x1-x0)/2,2.9,(x0+x1)/2,0),[(cy+.02,.1),(ey+.7,.1)],(0,1));B.add(G,R(v),f)
        p=R(np.array([[(x0+x1)/2,0,0.]]))[0];COL.append((p[0],p[2],*(((x1-x0)/2+.1,2.4) if face in'ew' else (2.4,(x1-x0)/2+.1)),-1,F0))
    shrine(-13.3,0,'e')
    v,f=loft(rect(3.5,3.5),[(ey+1.0,0),(ey+1.62,0),(ey+1.64,.14),(ey+1.74,.14),(ey+1.80,-.1)],(0,1));B.add(G,v,f)
    # ------------------------------------------------------------ brick tower: five shrinking storeys, each with its row of small roofs, and a ribbed crown
    BR='brick';poly=star2(4.55,[(.62,.0),(.55,.34),(.62,.34),(.5,.30)]);y=P0+1.28+2.05+1.24+.95;at=lambda q,y0:xf(q,(-13.3,y0,0));d=-.55
    for k in range(5):
        h=1.02-.07*k;q=grow(poly,d);v,f=loft(q,[(0,.10),(.09,.10),(.11,0),(h*.50,0),(h*.52,.08),(h*.60,.13),(h*.64,.02),(h*.72,.04),(h*.80,.20),(h*.88,.17),(h*.98,-.06),(h,-.16)],(0,1),grow);B.add(BR,at(v,y),f);n=len(q)
        for i in range(n):
            p0,p1=q[i],q[(i+1)%n];L=np.linalg.norm(p1-p0)
            if L<.28:continue
            e=(p1-p0)/L;nn=np.array([e[1],-e[0]]);ang=np.arctan2(nn[0],nn[1]);m=max(1,int(L/.62))
            for j in range(m):
                c=p0+e*(j+.5)*L/m+nn*.02;w=min(.20,L/m*.40);v,f=loft(rect(w,.08),[(0,.03),(.05,.03),(.06,0),(h*.40,0),(h*.41,.04),(h*.46,.04)],(0,1));B.add(BR,xf(v,(c[0]-13.3,y+.10,c[1]),ang),f)
                c2=c-nn*.02;v,f=lathe([(0,w*1.05),(.06,w*1.15),(.16,w*1.02),(.25,w*.62),(.30,w*.22),(.36,w*.10),(.42,.004)],10);B.add(BR,xf(v,(c2[0]-13.3,y+h*.72,c2[1]),ang),f)
        y+=h-.02;d-=.62
    q=grow(poly,d+.10);w=np.abs(q).max();v,f=loft(rect(w,w),[(0,.05),(.12,.05),(.14,-.10),(.40,-.12),(.42,.10),(.52,.16),(.70,.14),(1.05,-.08),(1.40,-.42),(1.62,-.80),(1.70,-w+.22)],(0,1));B.add(BR,at(v,y),f)
    for a_ in range(4):
        for u in(-.5,0,.5):v,f=loft(rect(.07,.05),[(0,0),(.5,.0),(.62,-.03)],(0,1));p=xf(v+[u*w,.45,w+.02],(0,0,0),a_*np.pi/2);B.add(BR,at(p,y),f)
    v,f=lathe([(0,.24),(.06,.30),(.12,.22),(.16,.12),(.24,.26),(.36,.33),(.48,.28),(.58,.13),(.64,.10),(.70,.15),(.76,.09),(.86,.06),(1.0,.015),(1.10,.003)],22);B.add('gilt',at(v,y+1.62),f)
    ramappa.top=y+2.7
    # bracket figures: dancers and horned beasts of black stone that lean out from the outer pillars to the eaves
    k=0
    for t_ in TR:
        for x,z,ry in((-4.35,11.45,0),(-1.9,11.45,0),(1.9,11.45,0),(4.35,11.45,0),(-4.35,11.45,-np.pi/2),(4.35,11.45,np.pi/2),(-4.35,9.25,-np.pi/2),(4.35,9.25,np.pi/2)):
            p=t_(x,z);t0=[0,np.pi/2,np.pi][TR.index(t_)];g=S['dancer%d'%(k%4)] if k%3 else S['guard'];v,f=g;v=v*[1,1,.75]*.70;c_,s_=np.cos(.62),np.sin(.62);w=np.stack([v[:,0],v[:,1]*c_-v[:,2]*s_,v[:,1]*s_+v[:,2]*c_],1);w=w+[0,F0+2.02,.36];B.add(D,xf(w,(p[0],0,p[1]),ry+t0),f);v2,f2=loft(rect(.20,.12),[(0,-.03),(.05,.02),(.12,.02)],(1,1));B.add(D,xf(v2+[0,F0+1.93,.42],(p[0],0,p[1]),ry+t0),f2);k+=1
    # ------------------------------------------------------------ steps, balustrades, guardians
    def stairs(cx,z0,y0,y1,w,n,run):
        h=(y1-y0)/n
        for i in range(n):
            L=(n-i)*run;v,f=box(cx,y0+h*(i+.5),z0+L/2,w,h+.0,L,.012);B.add(G,v,f)
        COL.append(('ramp',cx,z0,w/2,n*run,y0,y1))
        for s in(-1,1):
            pr=[(0,y1-y0+.10),(.25,y1-y0+.10)]+[(.25+(n*run-.35)*t,(y1-y0+.10)*(1-t)+.42*t+.10*np.sin(np.pi*t)) for t in np.linspace(.1,1,8)]+[(n*run+.10+.21*np.sin(t),.21+.21*np.cos(t)) for t in np.linspace(.1,np.pi,9)]+[(0,0)];m=len(pr);t=.15;V=[[cx+s*(w/2+.17)+e*t,y0+p[1],z0+p[0]] for e in(-1,1) for p in pr];F=[[i,(i+1)%m,(i+1)%m+m,i+m] for i in range(m)]+[list(range(m))[::-1],list(range(m,2*m))];F=[f[::-1] for f in F] ;B.add(G,V,F);c=np.array([cx+s*(w/2+.17),y0+.21,z0+n*run+.10])
            for e in(-1,1):
                for r in(.17,.11,.05):v,f=lathe([(0,r),(.02,r),(.02,r-.03),(0,r-.03)],18);v=v[:,[1,0,2]]*[e,1,1];B.add(G,v+c+[e*t,0,0],f if e<0 else [q[::-1] for q in f])
            COL.append((cx+s*(w/2+.17),z0+n*run/2,.17,n*run/2,y0-.5,y1+.1))
    base=(B,COL)
    def turn(b,t,ry):
        for m,l in b.q.items():
            for v,f,u in l:B0.add(m,xf(v,(0,0,0),ry),f,u)
    B0,C0=B,COL
    for ry,t_,z1 in((0,TR[0],18.95),(np.pi/2,TR[1],20.95),(np.pi,TR[2],18.95)):
        B,COL=Bag(),[];stairs(0,11.9+.24,P0,F0,3.3,4,.36);stairs(0,z1,-.46,P0,4.4,8,.36)
        for s in(-1,1):v,f=S['elephant'];B.add('statue',xf(v,(s*2.75,P0+.16,13.3),-np.pi/2),f);v,f=box(s*2.75,P0+.08,13.3,.95,.16,1.9,.02);B.add(G,v,f);COL.append((s*2.75,13.3,.45,.95,P0-.1,P0+1.3))
        turn(B,t_,ry)
        for c in COL:
            if c[0]=='ramp': # sloping stair boxes in steps, so that any direction can be used
                _,cx,z0,w,L,y0,y1=c
                for i in range(12):p=t_(cx,z0+(i+.5)*L/12);C0.append((p[0],p[1],w if ry!=np.pi/2 else L/24+.02,L/24+.02 if ry!=np.pi/2 else w,-2,y1+(y0-y1)*(i+.5)/12))
            else:p=t_(c[0],c[1]);C0.append((p[0],p[1],c[2] if ry!=np.pi/2 else c[3],c[3] if ry!=np.pi/2 else c[2],c[4],c[5]))
    B,COL=B0,C0
    ramappa.api.update(pillar=pillar,beam=beam,stairs=stairs,trim=trim,ring=ring,eave=eave,pave=pave,panel=panel,beamY=beamY)
    return B,COL,dict(P0=P0,F0=F0,beamY=beamY,ey=ey)
def kit(rows,A,W=41.5,H_=39.5):
    """walls, gates, the Nandi hall, two smaller temples and the inscription pillar; the bag is in the temple frame (ground at -.46)"""
    B=Bag();COL=[];A['set'](B,COL);G='granite';D='dolerite';g0=-.46;rng2=np.random.default_rng(1213)
    def col(x,z,hx,hz,y1,y0=-2):COL.append((x,z,hx,hz,y0,y1))
    # compound wall of large blocks, 83 by 79 m, with openings east and west
    for (x0,z0,x1,z1) in((-W,-H_,W,-H_),(-W,H_,W,H_),(-W,-H_,-W,-2.4),(-W,2.4,-W,H_),(W,-H_,W,-2.4),(W,2.4,W,H_)):
        L=abs(x1-x0)+abs(z1-z0);ax=abs(x1-x0)>1;cx,cz=(x0+x1)/2,(z0+z1)/2
        for r_ in range(4):
            u=-L/2
            while u<L/2-.05:
                w=min(rng2.uniform(1.5,2.6),L/2-u);c=u+w/2;v,f=box(cx+(c if ax else 0),g0+.02+r_*.52+.26,cz+(0 if ax else c),(w-.02) if ax else 1.0-.05*r_+rng2.uniform(-.03,.03),.505,1.0-.05*r_+rng2.uniform(-.03,.03) if ax else (w-.02),.025);B.add(G,v,f);u+=w
        v,f=loft(rect(L/2 if ax else .52,.52 if ax else L/2,cx,cz),[(g0+2.10,0),(g0+2.20,.06),(g0+2.34,.02),(g0+2.52,-.24)],(1,1));B.add(G,v,f);col(cx,cz,L/2 if ax else .5,.5 if ax else L/2,g0+2.5)
    for s in(-1,1):
        for z in(-2.7,2.7):v,f=loft(rect(.42,.42,s*W,z),[(g0-.2,.1),(g0+.3,.1),(g0+.32,0),(g0+3.1,0),(g0+3.14,.10),(g0+3.3,.14)],(0,1));B.add(G,v,f);col(s*W,z,.45,.45,g0+3.3)
        v,f=box(s*W,g0+3.52,0,1.0,.42,6.6,.03);B.add(G,v,f)
    def hall(cx,cz,n,m,y,rows_=(2.4,),roof=True,ruin=()):
        hx,hz=(n-1)*1.25+.75,(m-1)*1.25+.75;v,f=loft(rect(hx+.35,hz+.35,cx,cz),[(g0-.3,.25),(g0+.18,.25),(g0+.20,.12),(y-.30,.12),(y-.28,.22),(y-.08,.22),(y,.14)],(0,1));B.add(G,v,f);col(cx,cz,hx+.5,hz+.5,y);bt=0
        for i in range(n):
            for j in range(m):
                if (i,j) in ruin:continue
                bt=A['pillar'](cx+(i-(n-1)/2)*2.5,cz+(j-(m-1)/2)*2.5,y,2.72,0,.27,20)
        if roof:v,f=loft(rect(hx,hz,cx,cz),[(bt-.02,.0),(bt+.30,.0),(bt+.32,.75),(bt+.40,.78),(bt+.56,.10),(bt+.80,.06),(bt+.84,.22),(bt+.94,.18),(bt+.98,-.3)],(1,1));B.add(G,v,f)
        return bt
    def shrine2(cx,cz,a,y,door,tower=True):
        P=star2(a,[(a*.16,0),(a*.16,a*.09),(a*.16,a*.09)]);v,f=loft(P,[(g0-.2,.4),(g0+.3,.4),(g0+.32,.22),(y-.2,.22),(y-.18,.32),(y,.30),(y+.02,.05),(y+.10,.05),(y+.12,0),(y+2.5,0),(y+2.52,.14),(y+2.62,.20),(y+2.66,.05),(y+2.8,.05),(y+2.84,.40),(y+2.94,.44),(y+3.05,.12)],(0,1),grow);B.add(G,xf(v,(cx,0,cz)),f);col(cx,cz,a+.05,a+.05,y+3);yy=y+3.0;d=-.35
        dx,dz=door;v,f=box(cx+dx*(a-.02),y+1.02,cz+dz*(a-.02),.12+1.0*abs(dz),1.95,.12+1.0*abs(dx));B.add('dark',v,f)
        for s in(-1,1):v,f=box(cx+dx*(a+.03)+dz*s*.62,y+1.05,cz+dz*(a+.03)+dx*s*.62,.16+.10*abs(dz),2.1,.16+.10*abs(dx),.02);B.add(D,v,f)
        v,f=box(cx+dx*(a+.04),y+2.18,cz+dz*(a+.04),.2+1.3*abs(dz),.22,.2+1.3*abs(dx),.02);B.add(D,v,f)
        if tower:
            for k in range(4):h=.55;q=grow(P,d);v,f=loft(q,[(0,.06),(.06,.06),(.08,0),(h*.6,0),(h*.7,.14),(h*.85,.14),(h,-.12)],(0,1),grow);B.add(G,xf(v,(cx,yy,cz)),f);yy+=h-.01;d-=a*.17
            v,f=lathe([(0,a*.26),(.10,a*.32),(.30,a*.34),(.52,a*.24),(.62,a*.10),(.70,a*.12),(.80,a*.05),(1.0,.01)],18);B.add(G,xf(v,(cx,yy,cz)),f)
    return B,COL,hall,shrine2,col
def precinct(rows,A):
    B,COL,hall,shrine2,col=kit(rows,A);G='granite';D='dolerite';g0=-.46;rng2=np.random.default_rng(77)
    # Nandi hall before the east steps: the bull looks to the shrine. Its roof has long since gone
    hall(29.5,0,3,3,.30,ruin=((1,1),(2,0),(2,2),(0,2)),roof=False);v,f=S['nandi'];B.add(D,xf(v,(29.5,.46,0),np.pi,1.45),f);v,f=box(29.5,.38,0,3.4,.18,1.9,.03);B.add(D,v,f);col(29.5,0,1.75,.95,2.0,.3)
    # Kateshvara to the north on its own platform, Kameshvara to the south, roof fallen
    hall(6,-30.5,4,3,.55);shrine2(-1.6,-30.5,2.7,.55,(1,0));hall(4,31.0,4,3,.55,ruin=((0,0),(3,2),(3,1)),roof=False);shrine2(-3.6,31.0,2.4,.55,(1,0),False)
    # the black inscription pillar in its small pavilion
    hall(23.5,-25.5,2,2,.40);v,f=loft(rect(.30,.30,23.5,-25.5),[(.40,.10),(.55,.10),(.57,0),(2.45,0),(2.5,.06),(2.62,.06)],(0,1));B.add(D,v,f);col(23.5,-25.5,.4,.4,2.6,.4)
    # lamp pillar and paving of the main path
    v,f=loft(rect(.45,.45,35.5,5.5),[(g0,.3),(g0+.3,.3),(g0+.32,.1),(g0+.6,.1),(g0+.62,0),(g0+4.6,-.10),(g0+4.65,.14),(g0+4.8,.16),(g0+4.95,-.05)],(0,1));B.add(G,v,f);col(35.5,5.5,.55,.55,g0+4.9)
    z=-2.0
    for x in np.arange(21.5,46,1.15):
        for z in(-1.5,-.5,.5,1.5):
            if abs(x-29.5)<4.1:continue
            v,f=box(x+rng2.uniform(-.05,.05),g0+.0,z,1.1,.14,.96,.02);B.add('floor',v,f)
    return B,COL
