"""Horse, elephant, dog, bullock, myna and peacock: soft-ball sculpts with a small skeleton and painted hides. Facing +z, metres."""
import bpy,numpy as np,sys,pickle,os
exec(open('sculpt.py').read().split("clear();S={}")[0])
from glb import GLB
OUT='../assets_src/models/'
def noise(p,s,seed=0):
    q=np.asarray(p)*s+seed*17.3;i=np.floor(q);f=q-i;f=f*f*(3-2*f)
    h=lambda a:(lambda x:x-np.floor(x))(np.sin(a[...,0]*127.1+a[...,1]*311.7+a[...,2]*74.7)*43758.5453)
    r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+h(i+[a,b,c])*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r
def normals(v,f):
    n=np.zeros_like(v);k=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for i in range(3):np.add.at(n,f[:,i],k)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def seg(p,a,b):
    a,b=np.array(a,float),np.array(b,float);d=b-a;t=np.clip(((p-a)@d)/max(d@d,1e-9),0,1);return np.linalg.norm(p-a-t[:,None]*d,axis=1)
def skin(v,B,only=None):
    N=list(B);W=np.zeros((len(v),len(N)))
    for i,n in enumerate(N):
        if only and n not in only:continue
        p,h,t,r=B[n];w=(seg(v,h,t)/r+.05)**-6.
        if n[-1] in'LR' and n[-2]=='_':w=w*np.where(v[:,0]*(1 if n[-1]=='L' else -1)>-.015,1,1e-6)
        W[:,i]=w
    ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w=np.where(w<w[:,:1]*.03,0,w);return ix,w/w.sum(1,keepdims=True)
def ball(c,r,s=(1,1,1),n=12):
    V=[];F=[]
    for i in range(n+1):
        for j in range(2*n):a=np.pi*i/n;b=np.pi*j/n;V.append([c[0]+r*s[0]*np.sin(a)*np.cos(b),c[1]+r*s[1]*np.cos(a),c[2]+r*s[2]*np.sin(a)*np.sin(b)])
    for i in range(n):
        for j in range(2*n):a=i*2*n+j;b=i*2*n+(j+1)%(2*n);F+=[[a,b,a+2*n],[b,b+2*n,a+2*n]]
    return np.array(V),np.array(F)
def tube(P,R,k=10,sq=1.):
    P=np.array(P,float);from scipy.interpolate import CubicSpline as C;m=len(P)*5;t=np.linspace(0,len(P)-1,m);c=C(np.arange(len(P)),P)(t);r=np.interp(t,np.arange(len(P)),R);T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);V=[];F=[];u=np.eye(3)[np.argmin(np.abs(T).mean(0)+[0,.02,.01])]
    for i in range(m):
        a=u-T[i]*(u@T[i]);a/=np.linalg.norm(a);b=np.cross(T[i],a)
        for j in range(k):q=j/k*2*np.pi;V.append(c[i]+(a*np.cos(q)*sq+b*np.sin(q))*r[i])
    for i in range(m-1):
        for j in range(k):a=i*k+j;b=i*k+(j+1)%k;F+=[[a,a+k,b],[b,a+k,b+k]]
    F=np.array(F);V=np.array(V);n=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);o=V[F].mean(1)-np.repeat(c,1,0)[np.clip(F[:,0]//k,0,m-1)];F=F if (n*o).sum()>0 else F[:,::-1];return V,F
def drape(body,f,z0,z1,ylow,off,trim=.04):
    """a cloth laid over the back: the body skin between two stations, pushed out and cut level"""
    n=normals(body,f);sel=(body[:,2]>z0)&(body[:,2]<z1)&(body[:,1]>ylow);keep=sel[f].all(1);F=f[keep];ix=np.unique(F);m=-np.ones(len(body),int);m[ix]=np.arange(len(ix));V=body[ix]+n[ix]*off;return V,m[F]
MAT={'hide':((1,1,1),.78),'hair':((.10,.075,.05),.8),'eye':((.03,.02,.015),.12),'horn':((.72,.66,.52),.45),'hoof':((.10,.08,.065),.6),'cloth':((1,1,1),.85),'leather':((.16,.075,.035),.6),'gold':((.80,.56,.22),.35,1)}
def save(name,B,parts):
    G=GLB();mt={};names=list(B);nodes={};ro=G.node(name=name)
    for b in names:
        p,h,_,_=B[b];q=np.array(h,float)-(np.array(B[p][1],float) if p else 0);nodes[b]=G.node(name=b,translation=[float(x) for x in q])
    for b in names:
        ch=[nodes[c] for c in names if B[c][0]==b]
        if ch:G.j['nodes'][nodes[b]]['children']=ch
    ib=np.zeros((len(names),4,4),np.float32)
    for i,b in enumerate(names):ib[i]=np.eye(4);ib[i,3,:3]=-np.array(B[b][1],float)
    G.j['skins']=[{'joints':[nodes[b] for b in names],'skeleton':nodes[names[0]],'inverseBindMatrices':G.acc(ib.reshape(-1,16),'MAT4')}];kids=[nodes[names[0]]];by={}
    for m,v,f,c,only in parts:by.setdefault(m,[]).append((np.asarray(v,float),np.asarray(f,int),c,only))
    tot=0
    for m,L in by.items():
        d=MAT[m];mi=G.material(m,d[0],d[1],d[2] if len(d)>2 else 0,double=m in('cloth','hair'));V=np.vstack([a[0] for a in L]);o=np.cumsum([0]+[len(a[0]) for a in L]);F=np.vstack([a[1]+k for a,k in zip(L,o)]);N=np.vstack([normals(a[0],a[1]) for a in L]);C=np.vstack([a[2] if a[2] is not None else np.ones((len(a[0]),3)) for a in L]);S=[skin(a[0],B,a[3]) for a in L];U=np.stack([V[:,2]*1.3+V[:,0]*.4,V[:,1]*1.3],1);tot+=len(F)
        kids.append(G.node(name=m,mesh=G.mesh(m,[G.prim(V,N,F,mi,U,C,np.vstack([s[0] for s in S]),np.vstack([s[1] for s in S]))]),skin=0))
    G.j['nodes'][ro]['children']=kids;G.j['scenes'][0]['nodes']=[ro];G.save(OUT+name+'.glb');print(name,'tris',tot,flush=True)
S2=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def legs(b,front,back,x):
    for s in(-1,1):b+=chain([[s*x*q[3] if len(q)>4 else s*x,q[0],q[1]] for q in front],[q[2] for q in front],6)+chain([[s*x*q[3] if len(q)>4 else s*x,q[0],q[1]] for q in back],[q[2] for q in back],6)
def legbones(B,f,b,x,rf,rb):
    for s,n in((1,'L'),(-1,'R')):
        for k,L,r,par in(('f',f,rf,'chest'),('b',b,rb,'hips')):
            P=[(s*x,y,z) for y,z in L];B[f'{k}up_{n}']=(par,P[0],P[1],r[0]);B[f'{k}lo_{n}']=(f'{k}up_{n}',P[1],P[2],r[1]);B[f'{k}ft_{n}']=(f'{k}lo_{n}',P[2],P[3],r[2])
def horse():
    b=chain([[0,1.20,-.66],[0,1.18,-.30],[0,1.14,.08],[0,1.17,.48]],[.25,.285,.295,.27],6)+[((0,1.30,-.52),.20,(1.1,.9,1.1)),((0,1.34,.34),.15,(.6,1,1.4)),((0,1.02,.56),.19)]
    b+=chain([[0,1.30,.58],[0,1.50,.80],[0,1.72,.98]],[.215,.155,.115],6)+chain([[0,1.80,1.04],[0,1.72,1.20],[0,1.58,1.37],[0,1.50,1.46]],[.115,.098,.070,.064],6)
    for s in(-1,1):b+=[((s*.05,1.70,1.12),.075),((s*.055,1.93,1.00),.032,(.7,2.1,.6)),((s*.13,1.12,.50),.17),((s*.14,1.12,-.58),.20)]
    legs(b,[(1.02,.50,.125),(.74,.48,.080),(.52,.50,.055),(.30,.49,.036),(.15,.48,.042),(.07,.52,.046)],[(1.05,-.56,.19),(.82,-.44,.125),(.56,-.70,.060),(.32,-.69,.040),(.16,-.67,.045),(.07,-.62,.048)],.155)
    Vd,Fd=fin(meta(b,.026),60000,3,'horsec');V,F=fin(meta(b,.026),9000,2,'horse');n=noise(V,7)*.5+noise(V,22,2)*.3
    base=np.array([.17,.062,.026]);c=base*(.72+.5*n)[:,None];leg=1-S2(.30,.72,V[:,1]);c=c*(1-leg[:,None])+np.array([.035,.022,.016])*leg[:,None];muz=S2(1.36,1.50,V[:,2]);c=c*(1-.7*muz[:,None]);blaze=S2(.040,.018,np.abs(V[:,0]))*S2(1.10,1.16,V[:,2])*S2(1.58,1.64,V[:,1]);c=c*(1-blaze[:,None])+.5*blaze[:,None];c*=(.62+.38*S2(.80,1.15,V[:,1]))[:,None]
    B={'hips':(None,(0,1.18,-.45),(0,1.18,-.70),.30),'chest':('hips',(0,1.16,.10),(0,1.18,.50),.30),'neck1':('chest',(0,1.32,.62),(0,1.52,.82),.17),'neck2':('neck1',(0,1.52,.82),(0,1.74,1.0),.13),'head':('neck2',(0,1.78,1.03),(0,1.52,1.44),.11),'tail1':('hips',(0,1.30,-.86),(0,1.02,-1.0),.07),'tail2':('tail1',(0,1.02,-1.0),(0,.62,-1.02),.07)}
    legbones(B,[(1.02,.50),(.52,.50),(.15,.48),(.05,.53)],[(1.0,-.54),(.56,-.70),(.16,-.67),(.05,-.61)],.155,(.12,.05,.05),(.17,.06,.05));P=[('hide',V,F,c,None)]
    for s in(-1,1):
        v,f=ball((s*.088,1.745,1.13),.020);P.append(('eye',v,f,None,['head']))
        for z,y,bn in((.525,.035,'fft_'),(-.612,.035,'bft_')):
            v,f=tube([[s*.155,-.005,z+.012],[s*.155,.045,z],[s*.155,.09,z-.02]],[.066,.058,.047],14);P.append(('hoof',v,f,None,[bn+('L' if s>0 else 'R')]))
    rng=np.random.default_rng(3)
    for k in range(34): # mane falls to the near side
        t=k/33;p=np.array([0,1.40+.52*t,.56+.44*t]);s=rng.uniform(.6,1);v,f=tube([p+[0,.045,-.01],p+[.05,.02,-.05],p+[.10*s,-.14*s,-.05],p+[.10*s,-.27*s,-.02]],[.022,.026,.020,.004],5,.35);P.append(('hair',v,f,None,['neck1','neck2']))
    for k in range(5):v,f=tube([[.0,1.93,1.02],[rng.uniform(-.03,.03),1.93,1.10],[rng.uniform(-.03,.03),1.82,1.17]],[.014,.016,.004],5,.5);P.append(('hair',v,f,None,['head']))
    for k in range(22):a=rng.uniform(-1,1);d=rng.uniform(.0,.05);v,f=tube([[a*.02,1.32,-.86],[a*.04,1.16,-.99-d],[a*.09,.86,-1.03-d],[a*.07,.55+.2*abs(a),-1.0-d]],[.018,.026,.024,.004],5);P.append(('hair',v,f,None,['tail1','tail2']))
    v,f=drape(Vd,Fd,-.42,.30,.96,.018);cc=np.tile([.22,.018,.018],(len(v),1));e=(v[:,1]<1.03)|(v[:,2]<-.36)|(v[:,2]>.24);cc[e]=[.50,.27,.05];P.append(('cloth',v,f,cc,None))
    v,f=drape(Vd,Fd,-.24,.20,1.24,.045);P.append(('leather',v,f,None,None))
    for z,y in((.20,.055),(-.24,.07)):v,f=tube([[-.13,1.40,z],[0,1.47+y,z],[.13,1.40,z]],[.035,.045,.035],10);P.append(('leather',v,f,None,['chest','hips']))
    def loop(c,ax,rx,ry,th,m,bn):
        q=[];ax=np.array(ax,float);ax/=np.linalg.norm(ax);u=np.array([1,0,0.]);w=np.cross(ax,u)
        for i in range(13):a=i/12*2*np.pi;q.append(np.array(c)+u*rx*np.cos(a)+w*ry*np.sin(a))
        v,f=tube(q,[th]*13,6);P.append((m,v,f,None,bn))
    loop((0,1.62,1.32),(0,-.6,.8),.082,.092,.009,'leather',['head']);loop((0,1.78,1.08),(0,.55,.83),.115,.15,.009,'leather',['head']);loop((0,1.14,.24),(0,0,1),.31,.31,.014,'leather',['chest'])
    for s in(-1,1):v,f=tube([[s*.082,1.60,1.33],[s*.16,1.52,1.0],[s*.16,1.50,.62],[s*.04,1.56,.26]],[.007]*4,5);P.append(('leather',v,f,None,['neck1','neck2']));v,f=ball((s*.085,1.62,1.32),.016);P.append(('gold',v,f,None,['head']))
    save('horse',B,P)
def elephant():
    b=chain([[0,1.95,-1.05],[0,2.05,-.45],[0,1.98,.25],[0,1.92,.85]],[.62,.74,.74,.60],6)+[((0,2.45,-.2),.42,(.8,.8,1.6)),((0,1.6,-.1),.62,(1,.9,1.6)),((0,1.62,.75),.45)]
    b+=[((0,2.30,1.28),.46,(1,1,1)),((-.16,2.66,1.24),.27),((.16,2.66,1.24),.27),((0,2.10,1.60),.34,(1,1.1,.9)),((-.20,2.02,1.36),.24),((.20,2.02,1.36),.24),((0,1.72,1.52),.19,(1,.8,1.1))]
    b+=chain([[0,2.05,1.80],[0,1.60,1.98],[0,1.10,2.0],[0,.66,1.96],[0,.40,2.02],[0,.34,2.14]],[.25,.185,.140,.110,.088,.062],8)
    legs(b,[(1.70,.86,.34),(1.25,.88,.245),(.80,.90,.195),(.38,.86,.180),(.12,.88,.205)],[(1.75,-1.02,.40),(1.25,-.92,.265),(.80,-1.02,.195),(.38,-1.02,.180),(.12,-.98,.205)],.36)
    b+=chain([[0,2.28,-1.62],[0,1.9,-1.74],[0,1.4,-1.74]],[.07,.05,.032],6)
    Vd,Fd=fin(meta(b,.042),90000,4,'elephantc');V,F=fin(meta(b,.062),9000,2,'elephant');n=noise(V,3)*.5+noise(V,11,1)*.35+noise(V,30,2)*.2
    c=np.array([.105,.088,.076])*(.60+.80*n)[:,None];c*=(.60+.40*S2(.3,1.7,V[:,1]))[:,None];pk=S2(1.45,1.9,V[:,2])*S2(.55,.68,noise(V,16,5));c=c*(1-.6*pk[:,None])+np.array([.42,.26,.20])*.6*pk[:,None]
    B={'hips':(None,(0,2.0,-.8),(0,2.0,-1.2),.7),'chest':('hips',(0,1.95,.1),(0,1.95,.85),.7),'head':('chest',(0,2.2,1.05),(0,2.3,1.55),.5),'tr1':('head',(0,2.02,1.80),(0,1.52,1.99),.24),'tr2':('tr1',(0,1.52,1.99),(0,1.02,2.0),.17),'tr3':('tr2',(0,1.02,2.0),(0,.60,1.97),.13),'tr4':('tr3',(0,.60,1.97),(0,.34,2.14),.11),'ear_L':('head',(.42,2.30,1.16),(.95,2.1,.9),.2),'ear_R':('head',(-.42,2.30,1.16),(-.95,2.1,.9),.2),'tail1':('hips',(0,2.28,-1.62),(0,1.9,-1.74),.10),'tail2':('tail1',(0,1.9,-1.74),(0,1.35,-1.74),.08)}
    legbones(B,[(1.66,.86),(.86,.90),(.20,.88),(.02,.92)],[(1.70,-1.0),(.86,-1.02),(.20,-1.0),(.02,-.94)],.36,(.30,.20,.2),(.34,.20,.2));P=[('hide',V,F,c,['hips','chest','head','tr1','tr2','tr3','tr4','tail1','tail2']+[k for k in B if k[0] in'fb' and '_' in k])]
    # ears: broad curved flaps of the Asian elephant
    for s in(-1,1):
        o=[(0,0),(.10,.26),(.30,.34),(.50,.26),(.58,.04),(.55,-.22),(.42,-.48),(.26,-.70),(.12,-.60),(.03,-.34)];nr,na=7,40;V2=[];from scipy.interpolate import CubicSpline as CS;oo=np.array(o+[o[0]]);cs=CS(np.arange(len(oo)),oo,bc_type='periodic')
        for side in(0,1):
            for i in range(nr+1):
                for j in range(na):
                    q=cs(j/na*len(o));k=i/nr;x=.20+(q[0]-.20)*k;y=-.10+(q[1]+.10)*k;dz=-.40*x*x+.05*np.sin(x*9+y*5)*k-.28*x;V2.append([s*(.40+x*.86),2.34+y,1.20+dz+(.012 if side else -.012)*(1-.8*k)])
        F2=[]
        for side in(0,1):
            for i in range(nr):
                for j in range(na):
                    a=side*(nr+1)*na+i*na+j;e=side*(nr+1)*na+i*na+(j+1)%na;t=[[a,e,a+na],[e,e+na,a+na]];F2+=t if side==(s>0) else [q[::-1] for q in t]
        V2=np.array(V2);n2=noise(V2,9);ed=S2(.62,.95,np.abs(V2[:,0]));c2=np.array([.10,.083,.072])*(.7+.6*n2)[:,None]*(1-.55*ed[:,None])+np.array([.40,.24,.19])*(.55*ed*(.4+n2))[:,None];P.append(('hide',V2,np.array(F2),c2,['ear_L' if s>0 else 'ear_R']))
        v,f=ball((s*.355,2.24,1.62),.034);P.append(('eye',v,f,None,['head']))
        v,f=tube([[s*.20,1.92,1.72],[s*.27,1.62,2.02],[s*.30,1.50,2.34],[s*.27,1.56,2.62]],[.075,.068,.052,.006],12);P.append(('horn',v,f,None,['head']));v,f=tube([[s*.285,1.555,2.18],[s*.292,1.525,2.25]],[.066,.064],14);P.append(('gold',v,f,None,['head']))
        for z,x in((.96,'fft_'),(-.88,'bft_')):
            for k in(-1,0,1):v,f=ball((s*.36+k*.10,.055,z+.135-abs(k)*.035),.045,(1,1,.5),7);P.append(('horn',v,f,None,[x+('L' if s>0 else 'R')]))
    v,f=drape(Vd,Fd,-.98,.62,1.50,.035);cc=np.tile([.24,.016,.020],(len(v),1));e=(v[:,1]<1.68)|(v[:,2]<-.86)|(v[:,2]>.50);cc[e]=[.52,.29,.055];m=(np.abs((v[:,2]+.18)%.36-.18)<.05)&(np.abs((v[:,1])%.36-.18)<.05)&~e;cc[m]=[.52,.29,.055];P.append(('cloth',v,f,cc,None))
    v,f=drape(Vd,Fd,1.42,1.84,2.34,.022);cc=np.tile([.24,.016,.020],(len(v),1));cc[(v[:,1]<2.44)]=[.52,.29,.055];P.append(('cloth',v,f,cc,['head']))
    q=[[np.cos(a)*.60,1.72+.62*np.sin(a)*1.0-.0,1.02+.10*np.cos(a*2)] for a in np.linspace(0,2*np.pi,17)];v,f=tube(q,[.026]*17,8);P.append(('gold',v,f,None,['chest','head']));v,f=ball((0,1.08,1.10),.10,(1,1.2,1));P.append(('gold',v,f,None,['chest']))
    for k in range(10):a=k/10*6.28;v,f=tube([[0,1.42,-1.74],[np.cos(a)*.03,1.30,-1.74+np.sin(a)*.03],[np.cos(a)*.05,1.12,-1.74+np.sin(a)*.05]],[.012,.014,.003],5);P.append(('hair',v,f,None,['tail2']))
    save('elephant',B,P)
def dog():
    b=chain([[0,.44,-.24],[0,.45,-.06],[0,.435,.16]],[.078,.090,.108],6)+[((0,.40,.20),.085)]+chain([[0,.50,.25],[0,.60,.33]],[.070,.056],5)+chain([[0,.655,.365],[0,.63,.44],[0,.61,.515]],[.062,.040,.027],5)
    for s in(-1,1):b+=[((s*.042,.725,.345),.020,(.8,1.9,.5))]
    legs(b,[(.38,.19,.052),(.27,.17,.032),(.17,.185,.022),(.08,.18,.019),(.022,.20,.024)],[(.41,-.24,.068),(.29,-.20,.042),(.17,-.30,.021),(.08,-.285,.018),(.022,-.26,.024)],.062)
    b+=chain([[0,.49,-.31],[0,.56,-.39],[0,.65,-.38],[0,.69,-.31]],[.028,.024,.020,.012],5)
    V,F=fin(meta(b,.0115),4200,2,'dog');n=noise(V,18)*.5+noise(V,60,1)*.4;c=np.array([.24,.125,.052])*(.7+.55*n)[:,None];w=np.clip(S2(.40,.32,V[:,1])*S2(-.02,.12,V[:,2])+S2(.10,.05,V[:,1]),0,1);c=c*(1-w[:,None]*.8)+np.array([.45,.38,.30])*.8*w[:,None];m=S2(.46,.52,V[:,2]);c*=(1-.75*m)[:,None]
    B={'hips':(None,(0,.44,-.18),(0,.44,-.28),.09),'chest':('hips',(0,.44,.03),(0,.43,.2),.10),'neck1':('chest',(0,.49,.24),(0,.59,.32),.06),'head':('neck1',(0,.63,.345),(0,.61,.50),.05),'tail1':('hips',(0,.49,-.31),(0,.58,-.39),.03),'tail2':('tail1',(0,.58,-.39),(0,.69,-.31),.03)}
    legbones(B,[(.38,.19),(.17,.185),(.05,.18),(.01,.21)],[(.40,-.235),(.17,-.30),(.05,-.28),(.01,-.25)],.062,(.05,.022,.022),(.062,.022,.022));P=[('hide',V,F,c,None)]
    for s in(-1,1):v,f=ball((s*.036,.668,.415),.0088,n=8);P.append(('eye',v,f,None,['head']))
    v,f=ball((0,.617,.540),.0125,(1.2,.9,.9),8);P.append(('eye',v,f,None,['head']));save('dog',B,P)
def cow():
    b=chain([[0,1.12,-.72],[0,1.10,-.25],[0,1.08,.20],[0,1.10,.55]],[.27,.31,.32,.26],6)+[((0,1.44,.42),.13,(.7,1.1,1.1)),((0,.98,.62),.17,(.6,1.2,1)),((0,.78,.66),.09,(.4,1.4,1.2)),((0,1.30,-.72),.14,(1.6,.6,1))]
    b+=chain([[0,1.18,.66],[0,1.26,.88],[0,1.32,1.02]],[.21,.165,.13],5)+chain([[0,1.34,1.08],[0,1.22,1.22],[0,1.10,1.34]],[.125,.098,.078],5)
    for s in(-1,1):b+=[((s*.19,1.33,1.02),.045,(2.0,.7,.6)),((s*.13,1.02,.52),.16)]
    legs(b,[(.94,.52,.115),(.66,.52,.070),(.46,.53,.055),(.24,.52,.040),(.08,.54,.052)],[(1.0,-.66,.17),(.74,-.56,.105),(.48,-.76,.056),(.24,-.74,.040),(.08,-.71,.052)],.16)
    b+=chain([[0,1.24,-1.0],[0,.95,-1.08],[0,.62,-1.07]],[.035,.026,.018],5)
    V,F=fin(meta(b,.028),7000,2,'cow');n=noise(V,6)*.5+noise(V,20,1)*.35;c=np.array([.30,.255,.20])*(.62+.55*n)[:,None];g=S2(1.28,1.45,V[:,1])*S2(.2,.4,V[:,2])*.5+S2(.95,.80,V[:,1])*.22;c=c*(1-g[:,None])+np.array([.13,.11,.10])*g[:,None];m=S2(1.27,1.36,V[:,2]);c=c*(1-m[:,None]*.8)+np.array([.06,.05,.05])*.8*m[:,None]
    B={'hips':(None,(0,1.12,-.50),(0,1.12,-.80),.3),'chest':('hips',(0,1.10,.10),(0,1.10,.55),.32),'neck1':('chest',(0,1.18,.66),(0,1.30,.95),.18),'head':('neck1',(0,1.33,1.02),(0,1.10,1.33),.13),'tail1':('hips',(0,1.24,-1.0),(0,.95,-1.08),.05),'tail2':('tail1',(0,.95,-1.08),(0,.55,-1.07),.05)}
    legbones(B,[(.94,.52),(.46,.53),(.12,.52),(.03,.56)],[(.98,-.64),(.48,-.76),(.12,-.73),(.03,-.68)],.16,(.11,.05,.05),(.16,.055,.05));P=[('hide',V,F,c,None)];rng=np.random.default_rng(5)
    for s in(-1,1):
        v,f=ball((s*.105,1.30,1.14),.019);P.append(('eye',v,f,None,['head']));v,f=tube([[s*.07,1.44,1.03],[s*.17,1.54,1.02],[s*.23,1.72,.98],[s*.17,1.90,.92]],[.035,.031,.022,.004],10);P.append(('horn',v,f,np.tile([.42,.36,.30],(len(v),1)),['head']));v,f=ball((s*.17,1.90,.92),.014,n=6);P.append(('gold',v,f,None,['head']))
        for z,bn in((.545,'fft_'),(-.705,'bft_')):v,f=tube([[s*.16,-.005,z+.01],[s*.16,.04,z],[s*.16,.085,z-.02]],[.062,.058,.050],12);P.append(('hoof',v,f,None,[bn+('L' if s>0 else 'R')]))
    for k in range(10):a=k/10*6.28;v,f=tube([[0,.66,-1.07],[np.cos(a)*.03,.54,-1.07+np.sin(a)*.03],[np.cos(a)*.02,.38,-1.06]],[.014,.018,.003],5);P.append(('hair',v,f,None,['tail2']))
    q=[[np.cos(a)*.20,1.20+.24*np.sin(a),.80-.10*np.sin(a)] for a in np.linspace(0,2*np.pi,15)];v,f=tube(q,[.014]*15,6);P.append(('leather',v,f,None,['neck1']));v,f=ball((0,.93,.92),.045,(1,1.1,1),8);P.append(('gold',v,f,None,['neck1']));save('cow',B,P)
def birds():
    # myna: brown body, black head, yellow bill and legs; wings are separate leaves on bones
    b=chain([[0,.075,-.045],[0,.085,0],[0,.10,.035]],[.026,.033,.028],5)+chain([[0,.125,.055],[0,.138,.066]],[.021,.018],3)+chain([[0,.070,-.07],[0,.060,-.12],[0,.056,-.15]],[.018,.011,.010],4,(1.6,.5,1))
    V,F=fin(meta(b,.0055),900,2,'myna');c=np.tile([.17,.095,.055],(len(V),1))*(.8+.4*noise(V,90))[:,None];h=S2(.108,.118,V[:,1]);c=c*(1-h[:,None])+np.array([.02,.018,.02])*h[:,None];t=S2(-.13,-.145,V[:,2]);c=c*(1-t[:,None])+.8*t[:,None]
    B={'hips':(None,(0,.085,0),(0,.085,-.04),.03),'head':('hips',(0,.112,.045),(0,.138,.066),.02),'wing_L':('hips',(.026,.098,.012),(.12,.098,-.01),.03),'wing_R':('hips',(-.026,.098,.012),(-.12,.098,-.01),.03)};P=[('hide',V,F,c,['hips','head'])]
    for s in(-1,1):
        w=np.array([[.0,0,.030],[.06,.004,.036],[.115,.002,.020],[.155,0,-.020],[.120,0,-.045],[.07,0,-.055],[.02,0,-.050]]);w[:,0]*=s;w+=[s*.024,.098,.0];cw=np.tile([.13,.07,.04],(7,1));cw[3:5]=[.7,.68,.62];f=[[0,i,i+1] for i in range(1,6)];f=f+[q[::-1] for q in f];P.append(('cloth',np.vstack([w,w-[0,.002,0]]),np.array(f[:5]+[[a+7 for a in q] for q in f[5:]]),np.vstack([cw,cw]),['wing_L' if s>0 else 'wing_R']))
        v,f=ball((s*.0155,.143,.074),.0036,n=6);P.append(('eye',v,f,None,['head']));v,f=tube([[s*.012,.055,.0],[s*.013,.03,-.004],[s*.013,.002,.004]],[.0032,.0026,.0028],5);P.append(('horn',v,f,np.tile([1.1,.62,.10],(len(v),1)),['hips']))
    v,f=tube([[0,.139,.080],[0,.137,.092],[0,.134,.103]],[.0062,.0045,.0008],7);P.append(('horn',v,f,np.tile([1.1,.62,.10],(len(v),1)),['head']));save('myna',B,P)
    # peacock with his train laid down
    b=chain([[0,.46,-.16],[0,.48,0],[0,.52,.13]],[.095,.115,.095],6)+chain([[0,.60,.20],[0,.76,.23],[0,.92,.21],[0,1.0,.24]],[.060,.036,.030,.034],7)
    V,F=fin(meta(b,.014),3200,2,'peacock');n=noise(V,40);c=np.array([.008,.030,.115])*(.7+.6*n)[:,None];bk=S2(.05,-.08,V[:,2]);c=c*(1-bk[:,None])+np.array([.05,.075,.03])*(.6+.8*n)[:,None]*bk[:,None]
    B={'hips':(None,(0,.48,-.02),(0,.48,-.16),.12),'neck1':('hips',(0,.58,.18),(0,.78,.23),.05),'head':('neck1',(0,.94,.21),(0,1.0,.25),.04),'train':('hips',(0,.50,-.20),(0,.12,-1.2),.2),'legb_L':('hips',(.06,.38,0),(.06,0,.0),.04),'legb_R':('hips',(-.06,.38,0),(-.06,0,.0),.04)};P=[('hide',V,F,c,['hips','neck1','head'])];rng=np.random.default_rng(8)
    for k in range(64): # long feathers, each ending in an eye
        a=rng.uniform(-1,1);l=rng.uniform(.55,1.);x=a*.20*l;y=.50-.36*l+.05*rng.uniform();z=-.22-1.05*l;v,f=tube([[a*.05,.55,-.12],[x*.5,.50-.10*l,-.22-.45*l],[x,y,z]],[.018,.022,.010],5,.4);cc=np.tile([.030,.070,.028],(len(v),1))*(rng.uniform(.7,1.3));P.append(('cloth',v,f,cc,['train']))
        for r,q in((.036,(.10,.20,.05)),(.024,(.30,.15,.04)),(.015,(.01,.06,.34))):v,f=ball((x,y+.012+.05*(.036-r),z+.02),r,(1,.18,1.3),6);P.append(('cloth',v,f,np.tile(q,(len(v),1)),['train']))
    for s in(-1,1):v,f=ball((s*.026,1.012,.262),.007,n=6);P.append(('eye',v,f,None,['head']));v,f=tube([[s*.06,.40,0],[s*.06,.20,-.03],[s*.06,.01,0],[s*.06,.008,.07]],[.016,.010,.010,.006],6);P.append(('horn',v,f,np.tile([.5,.42,.32],(len(v),1)),['legb_L' if s>0 else 'legb_R']))
    v,f=tube([[0,1.0,.268],[0,.995,.295],[0,.985,.318]],[.012,.008,.001],7);P.append(('horn',v,f,None,['head']))
    for k in range(7):a=(k-3)*.22;v,f=tube([[0,1.03,.22],[np.sin(a)*.03,1.09,.20],[np.sin(a)*.055,1.13,.18]],[.002,.002,.002],4);P.append(('hair',v,f,None,['head']));v,f=ball((np.sin(a)*.055,1.135,.18),.009,n=5);P.append(('cloth',v,f,np.tile([.01,.08,.3],(len(v),1)),['head']))
    save('peacock',B,P)
if __name__=='__main__':
    clear();D=dict(horse=horse,elephant=elephant,dog=dog,cow=cow,birds=birds)
    for n in(sys.argv[1:] or D):D[n]()
