"""weapons.glb and flora.glb"""
import numpy as np;from stone import *;from glb import GLB;from human import weldnormals;from PIL import Image,ImageDraw,ImageFilter
rng=np.random.default_rng(4)
def tri(F):return np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)])
def flat(V,F,ang=40):
    """split vertices where faces meet at a sharp angle"""
    V=np.asarray(V,float);F=tri(F);a,b,c=(V[F[:,i]] for i in range(3));n=np.cross(b-a,c-a);l=np.linalg.norm(n,axis=1);F=F[l>1e-10];n=n[l>1e-10];u=n/np.linalg.norm(n,axis=1,keepdims=True);key={};
    for k,f in enumerate(F):
        for v in f:key.setdefault(tuple(np.round(V[v],5)),[]).append(k)
    P=[];N=[];co=np.cos(np.radians(ang))
    for k,f in enumerate(F):
        for v in f:
            q=key[tuple(np.round(V[v],5))];q=[j for j in q if u[j]@u[k]>co];m=n[q].sum(0);P.append(V[v]);N.append(m/np.linalg.norm(m))
    P=np.array(P);N=np.array(N);K=np.round(np.hstack([P,N]),4);_,ix,inv=np.unique(K,axis=0,return_index=True,return_inverse=True);return P[ix],N[ix],inv.reshape(-1,3)
G=GLB();M={k:G.material(k,c,r,m) for k,c,r,m in[('steel',(.52,.53,.55),.32,1.),('brass',(.62,.42,.16),.35,1.),('grip',(.12,.06,.035),.8,0.),('hide',(.16,.075,.04),.62,0.),('shaft',(.20,.11,.055),.7,0.),('tassel',(.45,.06,.04),.9,0.)]};roots=[]
def item(name,parts):
    ks=[]
    d={}
    for m,V,F in parts:d.setdefault(m,[]).append((V,F))
    pr=[]
    for m,l in d.items():
        V=[];F=[];o=0
        for v,f in l:V.append(v);F+=[[i+o for i in q] for q in f];o+=len(v)
        p,n,t=flat(np.vstack(V),F);pr.append(G.prim(p,n,t,M[m]))
    roots.append(G.node(name=name,mesh=G.mesh(name,pr)))
# sword: broad straight blade widening to the tip, disc pommel, seen on Kakatiya-period door guardians and hero stones
ys=np.array([.09,.12,.30,.55,.70,.80,.86,.905]);w=np.array([.022,.024,.023,.026,.030,.029,.019,.001]);t=np.array([.0045,.0045,.0040,.0035,.0032,.0028,.002,.0006]);V=[];
for y,a,b in zip(ys,w,t):V+=[[a,y,0],[a*.30,y,b],[0,y,b*.55],[-a*.30,y,b],[-a,y,0],[-a*.30,y,-b],[0,y,-b*.55],[a*.30,y,-b]]
F=[[k*8+j,k*8+(j+1)%8,(k+1)*8+(j+1)%8,(k+1)*8+j][::-1] for k in range(len(ys)-1) for j in range(8)]
P=[('steel',np.array(V),F)]
g=lathe([(-.055,.013),(-.03,.0155),(0,.0165),(.03,.0155),(.05,.013)],12);P.append(('grip',g[0],g[1]))
for y in(-.052,.052):q=lathe([(y-.006,.012),(y-.004,.019),(y+.004,.019),(y+.006,.012)],14);P.append(('brass',q[0],q[1]))
q=lathe([(-.105,.0),(-.095,.008),(-.088,.012),(-.080,.034),(-.072,.036),(-.062,.030),(-.055,.012)],20);P.append(('brass',q[0],q[1]))
v,f=loft(rect(.040,.012),[(.056,0),(.060,.004),(.072,.004),(.092,-.004)],(1,1));P.append(('brass',v,f));item('sword',P)
# round hide shield with metal rim and bosses; faces +Z, arm behind
R=.29;n=40;prof=[(0,.062),(.06,.060),(.13,.050),(.20,.034),(.26,.013),(R,-.004)];V=[];F=[]
for s,o in((1,0),(-1,-.010)):
    b=len(V)
    for r_,z in prof:
        for j in range(n):a=2*np.pi*j/n;V.append([np.cos(a)*r_,np.sin(a)*r_,z+o])
    for k in range(len(prof)-1):
        for j in range(n):q=[b+k*n+j,b+(k+1)*n+j,b+(k+1)*n+(j+1)%n,b+k*n+(j+1)%n];F.append(q if s>0 else q[::-1])
P=[('hide',np.array(V),F)];V=[];F=[];m=8
for j in range(48):
    a=2*np.pi*j/48
    for i in range(m):b=2*np.pi*i/m;q=R+.011*np.cos(b);V.append([np.cos(a)*q,np.sin(a)*q,-.008+.013*np.sin(b)])
for j in range(48):
    for i in range(m):F.append([j*m+i,((j+1)%48)*m+i,((j+1)%48)*m+(i+1)%m,j*m+(i+1)%m])
P.append(('brass',np.array(V),F))
def boss(x,y,z,r,h):
    v,f=lathe([(0,r*1.25),(h*.12,r*1.2),(h*.2,r),(h*.6,r*.8),(h*.9,r*.4),(h,r*.02)],16);return v[:,[0,2,1]]*[1,-1,1]+[x,y,z],f
q=boss(0,0,.058,.055,.045);P.append(('brass',q[0],q[1]))
for k in range(6):a=k*np.pi/3;q=boss(np.cos(a)*.165,np.sin(a)*.165,.040,.020,.018);P.append(('brass',q[0],q[1]))
for x in(-.07,.07):v,f=box(x,0,.012,.03,.24,.012,.003);P.append(('grip',v,f))
item('shield',P)
# spear 2.1 m
L=[];v,f=lathe([(-.95,.004),(-.93,.013),(-.6,.0135),(0,.0145),(.6,.0135),(.95,.012)],10);P=[('shaft',v,f)];v,f=lathe([(.88,.0135),(.89,.019),(.93,.018),(.98,.014)],12);P.append(('brass',v,f));v,f=lathe([(-1.0,.001),(-.95,.014),(-.90,.0155)],10);P.append(('steel',v,f))
ys=np.array([.95,1.0,1.06,1.12,1.20,1.27]);w=np.array([.008,.016,.027,.025,.014,.0008]);V=[]
for y,a in zip(ys,w):b=min(.007,a*.5);V+=[[a,y,0],[0,y,b],[-a,y,0],[0,y,-b]]
F=[[k*4+j,k*4+(j+1)%4,(k+1)*4+(j+1)%4,(k+1)*4+j][::-1] for k in range(5) for j in range(4)];P.append(('steel',np.array(V),F))
for k in range(26):a=rng.uniform(0,6.28);l=rng.uniform(.07,.13);v,f=loft(rect(.004,.002),[(.87-l,.002),(.88,0)]);P.append(('tassel',xf(v,(np.cos(a)*.017,0,np.sin(a)*.017),a),f))
item('spear',P)

# ---------------------------------------------------------------- scabbard, drumsticks and the instruments of the procession
def orient(V,o,axis,up=(0,1,0)):
    """+Y of the part goes along axis"""
    y=np.array(axis,float);y/=np.linalg.norm(y);x=np.cross(y,np.array(up,float));x=np.array([1.,0,0]) if np.linalg.norm(x)<1e-3 else x/np.linalg.norm(x);z=np.cross(x,y);return np.asarray(V)@np.stack([x,y,z])+np.array(o,float)
ys=np.array([.085,.10,.30,.55,.72,.86,.94,.965]);w=np.array([.030,.031,.029,.032,.036,.036,.030,.010]);V=[]
for y,a in zip(ys,w):V+=[[a*np.cos(t),y,.010*np.sin(t)] for t in np.linspace(0,2*np.pi,13)[:-1]]
F=[[k*12+j,k*12+(j+1)%12,(k+1)*12+(j+1)%12,(k+1)*12+j][::-1] for k in range(len(ys)-1) for j in range(12)]+[list(range(12)),list(range(84,96))[::-1]];P=[('hide',np.array(V),F)]
for y,a in((.10,.033),(.33,.031),(.56,.034),(.93,.033)):V=[];[V.extend([[ (a+e)*np.cos(t),y+d,(.0115+e)*np.sin(t)] for t in np.linspace(0,2*np.pi,13)[:-1]]) for d,e in((-.016,0),(-.012,.002),(.012,.002),(.016,0))];P.append(('brass',np.array(V),[[k*12+j,k*12+(j+1)%12,(k+1)*12+(j+1)%12,(k+1)*12+j][::-1] for k in range(3) for j in range(12)]))
item('scabbard',P)
M['skinhead']=G.material('skinhead',(.62,.50,.34),.75,0.);M['wood']=G.material('wood',(.23,.11,.05),.55,0.);M['rope']=G.material('rope',(.55,.42,.24),.9,0.)
for n,L,r0,r1 in(('stick',.34,.011,.008),('cane',.40,.0045,.003)):v,f=lathe([(-.05,r0*.9),(-.04,r0),(L*.6,(r0+r1)/2),(L-.01,r1*1.1),(L,r1*.4)],8);item(n,[('shaft',v,f)])
from numpy import load
J={k:v for k,v in np.load('raw/hero_J.npz').items()};CH=J['chest'];SP=J['spine1']
def place(P,c,axis,bone):return [(m,orient(v,np.array(c)-bone,axis),f) for m,v,f in P]
from human import Human
import build_characters as BC
def body(n):
    h=Human(BC.SPEC[n][0],BC.SPEC[n][1]);v=h.V[h.body];k=h.J['chest'][1]/J['chest'][1];return k,v[(v[:,1]>.85*k)&(v[:,1]<1.62*k)&(np.abs(v[:,0])<.26*k)],h.J
BODY={'':body('hero'),'_y':body('youth'),'_e':body('elder'),'_l':body('levy')};print({t:round(q[0],3) for t,q in BODY.items()})
def fitted(name,parts,strap,bone,tags):
    """one instrument per size of player: the same drum scaled, and a strap that lies on that player's own back and shoulders"""
    global HV
    for t in tags:
        k,HV,JJ=BODY[t];o=JJ[bone];item(name+t,[(m,(np.asarray(v)+J[bone])*k-o,f) for m,v,f in parts])
        if strap:v,f=band(snap([tuple(np.array(q[:3])*k)+tuple(q[3:]) for q in strap],o,.014),0,w=.017);item(name+'_strap'+t,[('hide',v,f)])
def snap(c,bone,lift=.020):
    """lay a strap on the body: points on the torso go to the skin's far side, end points stay on the drum"""
    out=[]
    for q in c:
        p=np.array(q[:3],float)
        if len(q)>3:out.append(p-bone);continue
        ring=HV[np.abs(HV[:,1]-p[1])<.022];c0=np.array([0,-.01]);d=p[[0,2]]-c0;d/=np.linalg.norm(d);v=ring[:,[0,2]]-c0;al=v@d;pe=np.abs(v@np.array([-d[1],d[0]]));m=pe<.022;r=al[m].max() if m.any() else np.linalg.norm(p[[0,2]]-c0);e=c0+d*(r+lift);out.append(np.array([e[0],p[1],e[1]])-bone)
    return out
def band(c,r,n=40,w=.022,t=.004):
    """strap: a flat ribbon through points c (list)"""
    from scipy.interpolate import CubicSpline;c=np.array(c,float);q=CubicSpline(np.arange(len(c)),c)(np.linspace(0,len(c)-1,n));T=np.gradient(q,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);out=q-np.array([0,q[:,1].mean(),0]);out[:,1]=0;out/=np.maximum(np.linalg.norm(out,axis=1,keepdims=True),1e-6);s=np.cross(T,out);s/=np.maximum(np.linalg.norm(s,axis=1,keepdims=True),1e-6);V=[]
    for p,a,b in zip(q,s,out):V+=[p+a*w,p+a*w+b*t,p-a*w+b*t,p-a*w]
    F=[[k*4+j,k*4+(j+1)%4,(k+1)*4+(j+1)%4,(k+1)*4+j] for k in range(n-1) for j in range(4)];return np.array(V),F
# dappu: shallow round wooden frame with one stretched skin, slung from the left shoulder
R=.225;v,f=lathe([(-.045,R*.97),(-.045,R*1.02),(-.02,R*1.045),(.03,R*1.045),(.042,R*1.02),(.046,R*.985),(.047,R*.6),(.047,.0)],44);sk,sf=lathe([(.0465,R*.99),(.0485,R*.985),(.0485,R*.5),(.0485,.0)],44);P=[('wood',v,f),('skinhead',sk,sf)]
for k in range(16):t=k*np.pi/8;q,qf=box(np.cos(t)*R*1.05,.0,np.sin(t)*R*1.05,.012,.085,.012,.002);P.append(('rope',q,qf))
dn=np.array([-.10,.12,.98]);dc=np.array([.13,1.17,.315]);P=place(P,dc,dn,CH);fitted('dappu',P,[(.19,1.375,.30,1),(.095,1.448,.09),(.088,1.466,-.02),(.05,1.38,-.12),(-.07,1.22,-.12),(-.16,1.10,-.02),(-.15,1.06,.10),(-.02,1.00,.29,1)],'chest',['','_y'])
# dollu: big barrel drum hung at the waist, a head on each side, rope lacing
v,f=lathe([(-.27,.172),(-.265,.182),(-.18,.205),(0,.222),(.18,.205),(.265,.182),(.27,.172)],36);P=[('wood',v,f)]
for s in(-1,1):v,f=lathe([(.262,.186),(.285,.186),(.290,.176),(.288,.10),(.288,.0)],36);v=v*[1,s,1];f=f if s>0 else [q[::-1] for q in f];P.append(('skinhead',v,f));v,f=lathe([(.250,.190),(.254,.197),(.268,.197),(.272,.190)],36);v=v*[1,s,1];f=f if s>0 else [q[::-1] for q in f];P.append(('rope',v,f))
for k in range(16):
    for d in(0,1):
        a,b=k*np.pi/8,(k+.5+d*-1)*np.pi/8;p=np.array([[np.cos(a+(b-a)*u)*(.192+.034*np.sin(np.pi*u)),-.255+.51*u,np.sin(a+(b-a)*u)*(.192+.034*np.sin(np.pi*u))] for u in np.linspace(0,1,7)]);V=[]
        for q in p:V+=[q+[.004,0,0],q+[0,0,.004],q-[.004,0,0],q-[0,0,.004]]
        P.append(('rope',np.array(V),[[i*4+j,i*4+(j+1)%4,(i+1)*4+(j+1)%4,(i+1)*4+j][::-1] for i in range(6) for j in range(4)]))
c=np.array([.0,1.00,.345]);P=place(P,c,(1,-.10,0),SP);b=lambda x:np.array(x)-SP
fitted('dollu',P,[(-.25,1.13,.25,1),(-.115,1.38,.12),(-.088,1.468,.03),(-.080,1.468,-.04),(0,1.43,-.11),(.080,1.468,-.04),(.088,1.468,.03),(.115,1.38,.12),(.25,1.13,.25,1)],'spine1',['','_y','_l'])
# tasha: small shallow kettledrum, very tight skin, hung in front and played with two thin canes
v,f=lathe([(-.13,.0),(-.13,.03),(-.11,.075),(-.06,.125),(0,.150),(.012,.156),(.022,.156),(.028,.148)],32);P=[('brass',v,f)];v,f=lathe([(.026,.152),(.031,.149),(.032,.08),(.032,.0)],32);P.append(('skinhead',v,f))
c=np.array([0,1.17,.36]);P=place(P,c,(0,.95,.30),SP);fitted('tasha',P,[(-.15,1.185,.35,1),(-.110,1.36,.12),(-.088,1.468,.03),(-.080,1.468,-.04),(0,1.43,-.11),(.080,1.468,-.04),(.088,1.468,.03),(.110,1.36,.12),(.15,1.185,.35,1)],'spine1',['','_y','_l'])
# double-reed pipes, held at the lips
mth=np.array([0,1.612,.158])
for n,L,d,bell in(('sannai',.42,(0,-.50,.87),.050),('nadaswaram',.82,(0,-.74,.67),.085)):
    v,f=lathe([(0,.004),(.02,.006),(.035,.004),(.05,.009),(.06,.011),(.10,.012),(L*.5,.016),(L*.80,.021),(L*.82,.025),(L*.84,.021)],14);P=[('wood',v,f)];v,f=lathe([(L*.80,.022),(L*.86,.027),(L*.93,bell*.62),(L,bell),(L-.003,bell*.93),(L*.93,bell*.55),(L*.86,.018)],20);P.append(('brass',v,f));v,f=lathe([(.045,.020),(.050,.022),(.054,.020)],14);P.append(('brass',v,f))
    for k in range(7):q,qf=lathe([(-.001,.0045),(.001,.0045)],8);P.append(('grip',orient(q,(0,L*(.22+k*.07),.0165),(0,0,1)),qf))
    P=place(P,mth,d,J['head']);item(n,P);k,_,JJ=BODY['_e'];item(n+'_e',[(m,np.asarray(v)*k,f) for m,v,f in P])
# ---------------------------------------------------------------- bow and arrow; the string is drawn by the game because it moves
def rod(P,R,m=8):
    P=np.array(P,float);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);V=[];x=np.array([1.,0,0])
    for p,t,r in zip(P,T,R):b=np.cross(t,x);b/=np.linalg.norm(b);V+=[p+r*(np.cos(a)*x+np.sin(a)*b) for a in np.arange(m)*2*np.pi/m]
    return np.array(V),[[i*m+j,i*m+(j+1)%m,(i+1)*m+(j+1)%m,(i+1)*m+j][::-1] for i in range(len(P)-1) for j in range(m)]
y=np.linspace(-.66,.66,33);z=.02-.20*(np.abs(y)/.66)**1.7;v,f=rod(np.c_[0*y,y,z],.016-.0095*(np.abs(y)/.66)**1.4);P=[('shaft',v,f)];v,f=lathe([(-.06,.017),(-.05,.021),(.05,.021),(.06,.017)],12);P.append(('hide',v+[0,0,.02],f))
for k in(-1,1):v,f=lathe([(-.012,.010),(0,.013),(.012,.010)],10);P.append(('brass',v+[0,k*.40,-.052+.012],f))
item('bow',P)
v,f=lathe([(-.40,.0042),(.36,.0040)],7);P=[('shaft',v,f)];v,f=lathe([(.35,.006),(.375,.010),(.43,.0005)],4);P.append(('steel',v,f))
for k in range(3):a=k*2*np.pi/3;q,qf=box(np.cos(a)*.011,-.335,np.sin(a)*.011,.0012 if k==0 else .012,.09,.012 if k==0 else .0012,.0003);P.append(('tassel',q,qf))
item('arrow',P)
v,f=lathe([(-.26,.0),(-.26,.036),(-.24,.040),(.20,.050),(.22,.054),(.24,.050),(.235,.040)],18);P=[('hide',v,f)]
for k in range(7):q,qf=lathe([(.10,.0035),(.31,.0035)],6);P.append(('shaft',q+[.024*np.cos(k*.9),0,.024*np.sin(k*.9)],qf));q,qf=box(.024*np.cos(k*.9),.33,.024*np.sin(k*.9),.012,.06,.0012,.0003);P.append(('tassel',q,qf))
item('quiver',P)
# curved war sword and a tall hide shield for the levies
t_=np.linspace(0,1,16);cz=-.20*t_**2.0+.05*np.sin(np.pi*t_);cy=.09+.74*t_;wd=.019+.012*np.sin(np.pi*np.clip(t_*1.1-.05,0,1))-.022*np.clip((t_-.86)/.14,0,1);V=[]
for a,b,w_ in zip(cy,cz,wd):V+=[[0,a,b+w_],[.0038*(w_/.02),a,b],[0,a,b-w_],[-.0038*(w_/.02),a,b]]
P=[('steel',np.array(V),[[k*4+j,k*4+(j+1)%4,(k+1)*4+(j+1)%4,(k+1)*4+j][::-1] for k in range(15) for j in range(4)])];g=lathe([(-.06,.012),(0,.0155),(.05,.012)],12);P.append(('grip',*g))
for q in(lathe([(-.085,.0),(-.08,.026),(-.066,.030),(-.058,.014)],16),lathe([(.050,.014),(.055,.036),(.064,.036),(.090,.014)],16)):P.append(('brass',*q))
item('curved',P)
V=[];F=[];nx,ny=13,17
for s_,o in((1,0),(-1,-.012)):
    b=len(V)
    for i in range(ny):
        for j in range(nx):u=j/(nx-1)*2-1;q=i/(ny-1)*2-1;r=1-.10*max(0,abs(q)-.8)/.2;V.append([u*.21*r,q*.50-.02,.075-.085*u*u+o])
    for i in range(ny-1):
        for j in range(nx-1):q=[b+i*nx+j,b+i*nx+j+1,b+(i+1)*nx+j+1,b+(i+1)*nx+j];F.append(q if s_>0 else q[::-1])
P=[('hide',np.array(V),F)]
for y_ in(-.42,.0,.38):q=boss(0,y_,.070,.030,.022);P.append(('brass',q[0],q[1]))
v,f=rod([[u*.212,.48-.02*0,.075-.085*u*u] for u in np.linspace(-1,1,13)],[.008]*13);P.append(('brass',v,f));v,f=rod([[u*.212,-.52,.075-.085*u*u] for u in np.linspace(-1,1,13)],[.008]*13);P.append(('brass',v,f))
item('tall',P)
# hanging oil lantern: brass dish and dome, held by its ring
v,f=lathe([(-.36,.0),(-.36,.055),(-.345,.062),(-.32,.078),(-.305,.080),(-.31,.066),(-.335,.050),(-.335,.0)],22);P=[('brass',v,f)];v,f=lathe([(-.155,.078),(-.15,.080),(-.12,.060),(-.10,.030),(-.075,.012),(-.06,.006),(-.05,.0)],22);P.append(('brass',v,f))
for k in range(4):a=k*np.pi/2;q,qf=lathe([(-.31,.0045),(-.15,.0045)],6);P.append(('brass',q+[.070*np.cos(a),0,.070*np.sin(a)],qf))
v,f=rod([[0,-.055+.030*np.cos(a)+.03,.030*np.sin(a)] for a in np.linspace(0,2*np.pi,15)],[.0035]*15,6);P.append(('brass',v,f));item('lantern',P)
G.j['scenes'][0]['nodes']=roots;G.save('../assets_src/models/weapons.glb')
# ---------------------------------------------------------------- palm leaf texture, drawn
S=1024;im=Image.new('RGBA',(S,S),(70,92,38,0));d=ImageDraw.Draw(im);cx,cy=S//2,int(S*.72)
for k in range(46):
    a=np.radians(-90+(k-22.5)*5.1);l=S*(.60 if abs(k-22.5)<14 else .60-.012*(abs(k-22.5)-14))*(1+rng.normal()*.03);w=S*.021;ux,uy=np.cos(a),np.sin(a);col=np.array([92,112,46])+rng.integers(-16,16)
    P=[(cx,cy),(cx+ux*l*.55-uy*w,cy+uy*l*.55+ux*w),(cx+ux*l,cy+uy*l),(cx+ux*l*.55+uy*w,cy+uy*l*.55-ux*w)];d.polygon(P,fill=(*map(int,col),255));d.line([(cx,cy),(cx+ux*l*.95,cy+uy*l*.95)],fill=(140,146,84,255),width=2)
d.polygon([(cx-9,cy-10),(cx+9,cy-10),(cx+12,S),(cx-12,S)],fill=(128,122,64,255));im.save('raw/env/palm_leaf.png')
# ---------------------------------------------------------------- flora
Gf=GLB();mt={k:Gf.material(k,(1,1,1),.9) for k in('wood_bark','leafcard','palmtrunk','palmcard')};roots=[]
def wood(lod):
    """grow limbs from the trunk to every leaf cluster (nearest-node colonisation, pipe-model radii)"""
    g=np.random.default_rng(9);cl=C[lod];base=np.array([cl[:,0].mean()*.2,-.4,cl[:,2].mean()*.2]);N=[base];par=[-1];H=4.6
    for k in range(1,7):N.append(np.array([base[0]+.22*np.sin(k*.9),-.4+H*k/6,base[2]+.18*np.cos(k*1.3)]));par.append(k-1)
    N0=6
    for c in cl[np.argsort(np.linalg.norm(cl-N[N0],axis=1))]:
        A=np.array(N);d=np.linalg.norm(A-c,axis=1)+.35*np.linalg.norm(A-N[N0],axis=1)*(np.arange(len(A))>=N0)+(np.arange(len(A))<N0-1)*50+np.maximum(0,A[:,1]-c[1])*1.2;j=int(d.argmin());p=N[j];L=np.linalg.norm(c-p);m=max(1,int(L/(1.1 if lod==0 else 2.2)));pr=j
        for k in range(1,m+1):
            t=k/m;q=p+(c-p)*t+np.array([0,.10*L*np.sin(np.pi*t),0])+g.normal(size=3)*.07*L*(t<1)*np.sin(np.pi*t);N.append(q);par.append(pr);pr=len(N)-1
    w=np.zeros(len(N))
    for i in range(len(N)-1,0,-1):w[i]=max(w[i],1);w[par[i]]+=w[i]
    r=np.clip(.030*w**.56,.02,.55);r[:3]*=[1.55,1.15,1.03];V=[];F=[];U=[]
    # chains: follow the thickest child
    ch={}
    for i in range(1,len(N)):ch.setdefault(par[i],[]).append(i)
    st=[(0,[0])]
    while st:
        i,path=st.pop()
        while i in ch:
            k=sorted(ch[i],key=lambda x:-w[x])
            for x in k[1:]:st.append((x,[i,x]))
            i=k[0];path.append(i)
        P=np.array([N[x] for x in path]);R=np.array([r[x] for x in path]);R[0]=min(R[0],R[1]*1.15);seg=10 if R[0]>.2 else 5 if R[0]>.06 else 3
        if lod and R[0]<.06:continue
        b=len(V);T=np.gradient(P,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);u=np.cross(T[0],[1,.1,.3]);u/=np.linalg.norm(u);l=0
        for k in range(len(P)):
            u=u-T[k]*(u@T[k]);u/=np.linalg.norm(u);v=np.cross(T[k],u);l+=np.linalg.norm(P[k]-P[k-1]) if k else 0
            for j in range(seg+1):a=2*np.pi*j/seg;q=R[k]*(1+.10*np.sin(a*3+k)*(R[k]>.15));V.append(P[k]+(u*np.cos(a)+v*np.sin(a))*q);U.append([j/seg*max(1,round(R[0]*6)),l*.5])
        s=seg+1
        for k in range(len(P)-1):
            for j in range(seg):q=b+k*s+j;F+=[[q,q+1,q+s+1],[q,q+s+1,q+s]]
    V=np.array(V);F=np.array(F);print('wood',len(F));return V,F,np.array(U)
Z=np.load('raw/env/tree.npz');C={0:Z['C0'][:,[0,2,1]]*[1,1,-1],1:Z['C1'][:,[0,2,1]]*[1,1,-1]}
def cards(C,size,per,cell=4):
    ce=C.mean(0);ce=ce-[0,2.,0];P=[];N=[];U=[];F=[]
    for c in C:
        for k in range(per):
            n=(c-ce);n/=np.linalg.norm(n);a=rng.normal(size=3);a+=n*.35;a/=np.linalg.norm(a);u=np.cross(a,[0,1,.1]);u/=np.linalg.norm(u);v=np.cross(u,a);t=rng.uniform(-.5,.5);u,v=u*np.cos(t)+v*np.sin(t),v*np.cos(t)-u*np.sin(t);s=size*rng.uniform(.8,1.2);o=c+rng.normal(size=3)*size*.16;i=rng.integers(cell);x0,y0=(i%2)*.5,(i//2)*.5;b=len(P)
            for sx,sy in((-1,-1),(1,-1),(1,1),(-1,1)):p=o+u*s*sx*.5+v*s*sy*.5;P.append(p);q=(p-ce)/[9,6,9];N.append(q/np.linalg.norm(q));U.append([x0+.5*(sx+1)/2,y0+.5*(1-(sy+1)/2)])
            F+=[[b,b+1,b+2],[b,b+2,b+3]]
    return np.array(P),np.array(N),np.array(F),np.array(U)
def ao(P):
    g=np.random.default_rng(12);card=np.repeat(g.uniform(.68,1.18,len(P)//4),4);warm=np.repeat(g.uniform(0,1,len(P)//4),4);y=P[:,1];ce=P.mean(0);d=np.linalg.norm((P-ce)/[10,6,10],axis=1);q=np.clip(.30+.70*d,0,1)*card;return np.clip(np.stack([q*(.92+.16*warm),q,q*(.95-.22*warm)],1),0,1)
for lod,(kp,tr,per,size) in enumerate([(0,0,4,2.15),(0,0,2,4.0)]):
    V,F,uv=wood(lod);N=weldnormals(V,F);P,Nn,Fc,U=cards(C[lod],size,per);roots.append(Gf.node(name=f'tree{lod}',mesh=Gf.mesh(f'tree{lod}',[Gf.prim(V,N,F,mt['wood_bark'],uv),Gf.prim(P,Nn,Fc,mt['leafcard'],U,ao(P))])));print('lod',lod,len(F)+len(Fc),V.min(0),V.max(0))
def palm(seed,h):
    g=np.random.default_rng(seed);n=12;V=[];U=[];seg=12;bend=g.uniform(-.5,.5,2)
    for k in range(n+1):
        t=k/n;q=.27*(1+.55*np.exp(-t*9)+.12*np.exp(-((t-.55)/.18)**2))*(1-.25*t);c=np.array([bend[0]*t*t,h*t-.2,bend[1]*t*t])
        for j in range(seg+1):a=2*np.pi*j/seg;V.append(c+[np.sin(a)*q,0,np.cos(a)*q]);U.append([j/seg*2,t*h*.45])
    F=[];s=seg+1
    for k in range(n):
        for j in range(seg):a=k*s+j;F+=[[a,a+1,a+s+1],[a,a+s+1,a+s]]
    V=np.array(V);F=np.array(F);top=V[-s:].mean(0);P=[];N=[];T=[];Uu=[];col=[]
    for i in range(34):
        el=np.interp(i,[0,8,24,33],[1.35,.85,.0,-.75])+g.normal()*.08;az=i*2.4+g.normal()*.2;d=np.array([np.cos(el)*np.sin(az),np.sin(el),np.cos(el)*np.cos(az)]);side=np.cross(d,[0,1,0]);side/=np.linalg.norm(side)+1e-6;up=np.cross(side,d);L=g.uniform(1.9,2.4);b=len(P)
        for a in range(3):
            for e in range(3):
                x=(e-1);y=a/2;p=top+d*(.15+y*L)+side*x*L*.5+up*((abs(x)*.30-.0)*L*.5*(y>.0)-y*y*.35*L*(1 if i>12 else .4)*.6);P.append(p);N.append((up*.6+d*.5+np.array([0,.3,0])));Uu.append([.5+x*.5,1-y]);q=.55+.45*y if i<26 else .7;col.append([q*(1.25 if i>28 else 1),q,q*(.6 if i>28 else 1)])
        for a in range(2):
            for e in range(2):q=b+a*3+e;T+=[[q,q+1,q+4],[q,q+4,q+3]]
    N=np.array(N);N/=np.linalg.norm(N,axis=1,keepdims=True);return Gf.node(name=f'palm{seed}',mesh=Gf.mesh(f'palm{seed}',[Gf.prim(V,weldnormals(V,F),F,mt['palmtrunk'],np.array(U)),Gf.prim(np.array(P),N,np.array(T),mt['palmcard'],np.array(Uu),np.clip(np.array(col),0,1))]))
roots+=[palm(1,11.5),palm(2,14.),palm(3,8.5)];Gf.j['scenes'][0]['nodes']=roots;Gf.save('../assets_src/models/flora.glb')
