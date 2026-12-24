"""Thousand Pillar Temple (Rudreshvara, Hanamkonda) - geometry. Entrance south, Shiva shrine west.
Dimensions are estimates scaled from photographs; see docs/ARCHITECTURE_REFERENCE.md"""
import numpy as np,pickle;from stone import *
S,FIG=pickle.load(open('raw/sculpt.pkl','rb'))
P0=1.15   # top of the platform
F0=P0+.85 # hall floor
CH=2.72   # clear pillar height to underside of beam
rng=np.random.default_rng(1163)
def temple(rows):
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
    temple.api={'set':setB}
    # ------------------------------------------------------------ platform of laid blocks
    plat=[];h=17.8
    # outline: big star with a southern projection for the stairs
    O=star2(17.2,[(1.5,0),(1.5,1.3),(1.6,1.3)]);O=np.array(O)
    c1=[(-.35,.30),(.10,.30),(.12,.20),(.34,.20),(.36,.10),(.80,.10),(.82,.20),(.98,.20),(1.0,.12),(P0-.10,.12),(P0-.08,.26),(P0,.26)]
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
    pave(PO,-18.6,18.6,-18.6,18.6,P0,hole=lambda x,z,w,d:ins(x,z) or max(abs(abs(x)-13.3),abs(z))<4.4 or (abs(z+13.3)<4.4 and abs(x)<4.4) or (abs(x)<4.6 and 7<z<11.4))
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
    por=4.75;cross=np.array([[hall,-hall],[hall,hall],[por,hall],[por,11.9],[-por,11.9],[-por,hall],[-hall,hall],[-hall,-hall]],float)
    V,F=loft(cross,[(P0-.05,.42),(P0+.10,.42),(P0+.12,.30),(P0+.20,.30)]+arc(P0+.21,.30,P0+.33,.24,.07,5)+[(P0+.34,.16),(P0+.44,.16),(P0+.46,.26),(P0+.56,.26),(P0+.58,.14),(P0+.70,.14),(P0+.72,.24),(F0-.02,.24)],(0,0));B.add(G,V,F);ring(T,'scroll',cross,.145,P0+.585,P0+.695)
    pc=Path(offset(cross,.23));pave(pc,-7.6,12.1,-7.7,7.7,F0,m='floor',sl=(.7,1.35),dp=(.6,.95));V,F,U=grid([-7.5,F0-.07,12.1],[15,0,0],[0,0,-19.6],12,14);B.add(G,V,[f for f in F if pc.contains_point(V[f].mean(0)[[0,2]])])
    COL.append((0,0,hall+.24,hall+.24,-1,F0));COL.append((0,9.6,por+.24,2.54,-1,F0))
    ax=[-6.9,-4.35,-1.9,1.9,4.35,6.9];ys=F0
    beamY=0
    for x in ax:
        for z in ax:
            if abs(x)>6 and abs(z)>6:continue
            c=abs(x)<2 and abs(z)<2;beamY=pillar(x,z,ys,CH,1 if c else 0,.34 if c else .285,32 if c else 24)
    for x in(-4.35,-1.9,1.9,4.35):
        for z in(9.25,11.45):
            if abs(x)<2 and z<10:continue
            pillar(x,z,ys,CH,0,.31 if z>10 else .285,28)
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
    for x in(-4.35,-1.9,1.9,4.35):beam(x,6.9,x,11.75)
    beam(-4.65,9.25,4.65,9.25);beam(-4.65,11.45,4.65,11.45)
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
    for i,(a,b) in enumerate([(-4.35,-1.9),(-1.9,1.9),(1.9,4.35)]):ceil(a,b,6.9,9.25);ceil(a,b,9.25,11.45)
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
    eave(cross,1.55,ey,.62)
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
    s=.55
    for sx in(-1,1):
        seat((sx*(4.35+.4),6.9),(sx*(6.9-.35),6.9),1 if sx<0 else 1) if False else None
        for z0,z1 in((4.35,6.9),):seat((sx*7.0,z0+.36),(sx*7.0,z1-.0),sx*-1 if False else (1 if sx<0 else -1)*-1)
        seat((sx*4.75,7.25),(sx*6.95,7.02),1) if False else None
        x0,x1=sorted((sx*4.75,sx*6.95));seat((x0,7.02),(x1,7.02),-1)
        seat((sx*4.45,7.30),(sx*4.45,8.90),(1 if sx<0 else -1)*-1);seat((sx*4.45,9.60),(sx*4.45,11.10),(1 if sx<0 else -1)*-1)
        x0,x1=sorted((sx*2.25,sx*4.0));seat((x0,11.55),(x1,11.55),-1)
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
    shrine(-13.3,0,'e');shrine(13.3,0,'w');shrine(0,-13.3,'s')
    # walls closing the north corners of the hall, with pierced windows
    for sx in(-1,1):
        for (ax_,) in(('x',),('z',)):
            for a0,a1 in((2.9,7.35),):
                if ax_=='x':c=(sx*(a0+a1)/2,-7.15);hx,hz=(a1-a0)/2,.20
                else:c=(sx*7.15,-(a0+a1)/2);hx,hz=.20,(a1-a0)/2
                V,F=loft(rect(hx,hz,*c),[(P0+.8,.06),(F0+.5,.06),(F0+.52,.0),(F0+2.3,0),(F0+2.32,.05),(F0+2.42,.05),(F0+2.44,0),(ey,0)],(0,0));B.add(G,V,F);COL.append((c[0],c[1],hx,hz,-1,ey))
                for s in(-1,1):
                    if ax_=='x':a_,b_=((c[0]-hx,c[1]+s*hz),(c[0]+hx,c[1]+s*hz))
                    else:a_,b_=((c[0]+s*hz*0+s*hx,c[1]+hz),(c[0]+s*hx,c[1]-hz))
                    a_,b_=(a_,b_) if s>0 else (b_,a_);trim(T,'dancer',a_,b_,F0+.75,F0+1.45);trim(T,'scroll',a_,b_,F0+1.7,F0+1.95);trim(T,'eleph',a_,b_,F0+.12,F0+.42)
        z0=3.0;seat((sx*7.0,2.9),(sx*7.0,3.99),(1 if sx<0 else -1)*-1)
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
    stairs(0,11.9+.24,P0,F0,3.3,4,.36);stairs(0,17.45,0,P0,4.4,6,.38)
    for s in(-1,1):
        v,f=S['elephant'];v=v*1.0;o=xf(v,(s*2.75,P0+.16,13.1),-np.pi/2);B.add('statue',o,f);v,f=box(s*2.75,P0+.08,13.1,.95,.16,1.9,.02);B.add(G,v,f);COL.append((s*2.75,13.1,.45,.95,P0-.1,P0+1.3))
    temple.api.update(pillar=pillar,beam=beam,stairs=stairs,trim=trim,ring=ring,eave=eave,pave=pave,panel=panel,beamY=beamY)
    return B,COL,dict(P0=P0,F0=F0,beamY=beamY,ey=ey)
def nandi_pavilion(rows):
    B=Bag();COL=[];z=24.6;V,F=loft(rect(2.6,3.0,0,z),[(-.2,.2),(.12,.2),(.14,.08),(.34,.08),(.36,0),(.60,0),(.62,.10),(.74,.10)],(0,1));B.add('granite',V,F);v,f=S['nandi'];B.add('dolerite',xf(v,(0,.90,z),np.pi/2,1.25),f);v,f=box(0,.82,z,1.7,.16,3.1,.03);B.add('dolerite',v,f);COL.append((0,z,2.7,3.1,-1,.74));COL.append((0,z,.8,1.5,.5,2.2));return B,COL
