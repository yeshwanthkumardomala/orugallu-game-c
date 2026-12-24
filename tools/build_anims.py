"""Retarget CMU motion capture onto the game rig and add hand-keyed combat poses."""
from human import *;from bvh import Bvh;from glb import GLB;from scipy.spatial.transform import Rotation as Ro,Slerp;from scipy.ndimage import gaussian_filter1d
J={k:v for k,v in np.load('raw/hero_J.npz').items()};N=[b.replace('.','_') for b in BONES];P={k.replace('.','_'):v.replace('.','_') for k,v in PAR.items()};IX={n:i for i,n in enumerate(N)}
SRC={'hips':'Hips','spine1':'LowerBack','spine2':'Spine','chest':'Spine1','neck':'Neck','head':'Head'}
for s,S in(('L','Left'),('R','Right')):SRC.update({f'clav_{s}':S+'Shoulder',f'uarm_{s}':S+'Arm',f'farm_{s}':S+'ForeArm',f'hand_{s}':S+'Hand',f'thigh_{s}':S+'UpLeg',f'shin_{s}':S+'Leg',f'foot_{s}':S+'Foot',f'toe_{s}':S+'ToeBase'})
CH={'uarm_L':'farm_L','farm_L':'hand_L','hand_L':'fing1_L','thigh_L':'shin_L','shin_L':'foot_L'};CH.update({k.replace('_L','_R'):v.replace('_L','_R') for k,v in CH.items()})
SCH={'uarm':'ForeArm','farm':'Hand','thigh':'Leg','shin':'Foot','hand':'FingerBase'}
def minrot(a,b):
    if np.linalg.norm(a)<1e-6 or np.linalg.norm(b)<1e-6:return np.eye(3)
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);d=a@b;s=np.linalg.norm(c)
    return np.eye(3) if s<1e-6 else Ro.from_rotvec(c/s*np.arctan2(s,d)).as_matrix()
# palm-aware finger curl
def curl(s):
    f=J['fing2_'+s]-J['fing1_'+s];f/=np.linalg.norm(f);t=J['thumb_'+s]-J['hand_'+s];t-=f*(t@f);t/=np.linalg.norm(t);ax=t;return ax,f
def world(b,idx):
    """world rotation deltas (n,bones,3,3) and hip path (n,3) for frame list idx"""
    n=len(idx);W=np.tile(np.eye(3),(n,len(N),1,1));T0=b.G[:,0]
    for t in N:
        if t not in SRC:continue
        s=b.ix[SRC[t]];A=np.eye(3)
        if t in CH:
            k,sd=t[:-2],{'L':'Left','R':'Right'}[t[-1]];c=b.ix[sd+SCH[k]] if sd+SCH[k] in b.ix else None
            if c is not None:A=minrot(J[CH[t]]-J[t],b.P[c,0]-b.P[s,0])
        W[:,IX[t]]=b.G[s][idx]@T0[s].T@A
    leg=(J['thigh_L'][1]-J['foot_L'][1]);sl=np.linalg.norm(b.off[b.ix['LeftLeg']])+np.linalg.norm(b.off[b.ix['LeftFoot']]);return W,b.P[0][idx]*(leg/sl)
def smooth(W,s=1.2):
    q=Ro.from_matrix(W.reshape(-1,3,3)).as_quat().reshape(W.shape[:2]+(4,));
    for k in range(1,len(q)):f=(q[k]*q[k-1]).sum(-1)<0;q[k][f]*=-1
    q=gaussian_filter1d(q,s,axis=0,mode='nearest');q/=np.linalg.norm(q,axis=-1,keepdims=True);return Ro.from_quat(q.reshape(-1,4)).as_matrix().reshape(W.shape)
def yaw(W,a):R=Ro.from_euler('y',a).as_matrix();return np.einsum('ij,nbjk->nbik',R,W),R
def heading(W):f=W[:,0]@np.array([0,0,1.]);return np.arctan2(f[:,0].mean(),f[:,2].mean())
def fk(W,hip):
    p=np.zeros((len(W),len(N),3))
    for t in N:
        i=IX[t]
        if t=='hips':p[:,i]=hip
        else:a=IX[P[t]];p[:,i]=p[:,a]+np.einsum('nij,j->ni',W[:,a],J[t]-J[P[t]])
    return p
def take(f,a,b,step=4,rate=1.,face=None,inplace=True,sm=1.2):
    B=Bvh(f'raw/bvh/{f}.bvh');idx=np.round(np.arange(a,b,step*rate)).astype(int);W,h=world(B,idx);W=smooth(W,sm);y=heading(W) if face is None else face
    W,R=yaw(W,-y);h=h@R.T;h=gaussian_filter1d(h,sm,axis=0,mode='nearest');h=h-np.array([h[0,0],0,h[0,2]]);return W,h
def ground(W,h,contact=True):
    p=fk(W,h);lo=np.minimum(p[:,IX['toe_L'],1]-J['toe_L'][1],p[:,IX['toe_R'],1]-J['toe_R'][1]);lo=np.minimum(lo,np.minimum(p[:,IX['foot_L'],1]-J['foot_L'][1],p[:,IX['foot_R'],1]-J['foot_R'][1]));h=h.copy();h[:,1]-=np.percentile(lo,8) if contact else lo;return h
def slerpW(A,B,k):
    ra=Ro.from_matrix(A.reshape(-1,3,3));d=(ra.inv()*Ro.from_matrix(B.reshape(-1,3,3))).as_rotvec();return (ra*Ro.from_rotvec(d*np.asarray(k).reshape(-1,1) if np.ndim(k) else d*k)).as_matrix().reshape(A.shape)
def local(W):
    q=np.zeros((len(W),len(N),4))
    for t in N:
        i=IX[t];L=W[:,i] if t=='hips' else np.swapaxes(W[:,IX[P[t]]],1,2)@W[:,i];q[:,i]=Ro.from_matrix(L).as_quat()
    for k in range(1,len(q)):f=(q[k]*q[k-1]).sum(-1)<0;q[k][f]*=-1
    return q
def grip(W,R=1.35,L=1.35):
    for s,a in(('L',L),('R',R)):
        ax,f=curl(s);sg=1 if s=='L' else 1
        # curl toward the palm: palm faces the body in the rest pose
        n=np.cross(ax,f);inward=-np.sign(J['hand_'+s][0])*np.array([1,0,0]);inward=inward+np.array([0,-1,0])*.8;g=1 if n@inward>0 else -1
        R1=Ro.from_rotvec(ax*a*g).as_matrix();R2=Ro.from_rotvec(ax*a*1.9*g).as_matrix();H=W[:,IX['hand_'+s]];W[:,IX['fing1_'+s]]=H@R1;W[:,IX['fing2_'+s]]=H@R2;W[:,IX['thumb_'+s]]=H@Ro.from_rotvec(np.cross(ax,f)*0+f*(.5*a/1.35)*g).as_matrix()
    return W
OUT={};RAW={}
def put(name,W,h,fps=30,loop=False,speed=0,**ev):
    OUT[name]=(local(W),h,fps,dict(loop=loop,speed=round(float(speed),3),dur=round((len(W)-1)/fps,3),**ev));print(name,len(W),'frames',OUT[name][3])
def cycle(name,f,a,b,lmin,lmax,rate=1.,g=(.75,.75)):
    """find the best one-stride loop, blend its ends and remove travel"""
    W,h=take(f,a,b,4,rate);V=W.reshape(len(W),-1);best=(9e9,0,0)
    for i in range(0,len(W)-lmin):
        for L in range(lmin,min(lmax,len(W)-i)):
            e=((V[i]-V[i+L-1])**2).sum()+((V[min(i+1,len(V)-1)]-V[i]-(V[i+L-1]-V[i+L-2]))**2).sum()*4
            if e<best[0]:best=(e,i,L)
    e,i,L=best;W=W[i:i+L].copy();h=h[i:i+L].copy();K=min(6,L//4)
    for k in range(K):w=.5*(1-(k/K));W[k]=slerpW(W[k][None],W[L-1-(K-1-k)*0-0][None]*0+W[L-1][None],w)[0] if k==0 else W[k]
    # distribute the end mismatch across the loop
    d=np.einsum('bij,bkj->bik',W[0],W[-1]);rv=Ro.from_matrix(d).as_rotvec()
    for k in range(L):W[k]=Ro.from_rotvec(rv*(k/(L-1)*1.0)).as_matrix()@W[k]
    d=h[-1]-h[0];sp=np.hypot(d[0],d[2])/((L-1)/30);t=np.linspace(0,1,L)[:,None];ang=np.arctan2(d[0],d[2]);W,R=yaw(W,-ang if sp>.4 else 0);h=(h-h[0]*[1,0,1]-d*t)@R.T
    h[:,1]-=0;h=ground(W,h);RAW[name]=(W.copy(),h,30,dict(loop=True,speed=sp));W=grip(W,*g);put(name,W,h,loop=True,speed=sp);return W,h
cycle('walk','35_01',20,330,28,42);cycle('jog','16_36',10,170,18,30);cycle('run','09_01',10,140,14,28)
# idle: quiet stretch of "wait for bus", ping-ponged into a loop
def pp(name,f,a,n,rate=1.,g=(.5,.5),face=None):
    W,h=take(f,a,a+int(n*4*rate),4,rate,face=face,sm=2);L=len(W);K=20;w=np.linspace(0,1,K)
    for k in range(K):W[L-K+k]=slerpW(W[L-K+k][None],W[k][None]*0+W[0][None],(w[k]**2*(3-2*w[k])))[0];s=w[k]**2*(3-2*w[k]);h[L-K+k]=h[L-K+k]*(1-s)+h[0]*s
    h=ground(W,h);h[:,[0,2]]-=h[0,[0,2]];W=grip(W,*g);put(name,W,h,loop=True);return W,h
pp('talk','18_08',200,230,g=(.25,.25));pp('talk2','19_08',300,230,g=(.3,.3))
pp('dance','94_01',700,420,g=(.2,.2))
# combat: single-handed cuts from the sword capture, overhead cut from wood chopping
gW,gh=take('02_08',1400,1470,4,sm=3);gd=gW[8:9].copy();
def pose(base,**k):
    """override bones by world euler offsets (deg) applied in body space"""
    W=base.copy()
    def kids(b):return [t for t in N if P.get(t)==b]
    for b,e in k.items():
        R=Ro.from_euler('xyz',e,degrees=True).as_matrix();st=[b]
        while st:t=st.pop();W[:,IX[t]]=R@W[:,IX[t]];st+=kids(t)
    return W
rest=np.tile(np.eye(3),(1,len(N),1,1))
def keys(name,K,loop=False,g=(1.35,1.35),**ev):
    """K: [(time,W(1,b,3,3),hip)] eased"""
    T=[k[0] for k in K];n=int(round(T[-1]*30))+1;W=np.zeros((n,len(N),3,3));h=np.zeros((n,3))
    for f in range(n):
        t=f/30;i=max(0,min(len(K)-2,np.searchsorted(T,t,'right')-1));u=np.clip((t-T[i])/(T[i+1]-T[i]),0,1);u=u*u*(3-2*u);W[f]=slerpW(K[i][1],K[i+1][1],u)[0];h[f]=K[i][2]*(1-u)+K[i+1][2]*u
    W=smooth(W,.8);W=grip(W,*g);put(name,W,h,loop=loop,**ev)
H0=J['hips'].copy()
# guard stance built from the capture, shield arm raised, sword low and ready
G=pose(gd,uarm_L=(-18,12,0),farm_L=(-25,-20,0));gh0=ground(G,np.array([H0]),False)[0]
def gr(W,dy=0,dz=0,dx=0):h=ground(W,np.array([H0]),False)[0].copy();h[1]+=dy;h[2]+=dz;h[0]+=dx;return h
G2=pose(G,chest=(3,0,0));keys('guard',[(0,G,gr(G)),(1.1,G2,gr(G2)-[0,.012,0]),(2.2,G,gr(G))],loop=True)
def cut(name,f,a,b,rate,hit,lunge=0.):
    y=None;W,h=take(f,a,b,4,rate,sm=1.0);h0=h.copy();h=ground(W,h,True);L=len(W);K0=5;K1=7
    for k in range(K0):W[k]=slerpW(G,W[k][None],((k+1)/(K0+1)))[0]
    for k in range(K1):W[L-K1+k]=slerpW(W[L-K1+k][None],G,(k+1)/K1)[0]
    d=h[:,[0,2]].copy();h[:,0]-=d[:,0]*.75;h[:,2]-=d[:,1]*.75;gg=gr(G)
    for k in range(K0):u=(k+1)/(K0+1);h[k]=gg*(1-u)+h[k]*u
    for k in range(K1):u=(k+1)/K1;h[L-K1+k]=h[L-K1+k]*(1-u)+gg*u
    W=grip(W);p=fk(W,h);v=np.linalg.norm(np.diff(p[:,IX['fing1_R']],axis=0),axis=1)*30;t=int(np.argmax(v[4:-6]))+4;put(name,W,h,hit=round(t/30,3),lunge=lunge);print('   peak hand speed',round(v.max(),1),'m/s at',t)
cut('light1','02_08',160,300,1.75,0,1.1);cut('light2','02_08',300,452,1.9,0,1.0);cut('light3','02_08',1080,1240,1.8,0,1.5);cut('heavy','79_01',288,384,1.05,0,1.2);cut('heavy2','79_01',70,160,1.0,0,1.0)
B=pose(G,uarm_L=(-42,18,22),farm_L=(-34,-38,20),chest=(6,-14,0),head=(0,12,0),thigh_L=(-8,0,0),shin_L=(10,0,0));keys('block',[(0,G,gr(G)),(.13,B,gr(B)-[0,.05,0]),(.9,B,gr(B)-[0,.055,0])],hold=.4)
Bh=pose(B,chest=(-10,8,0),uarm_L=(14,0,0),spine1=(-5,0,0));keys('blockhit',[(0,B,gr(B)-[0,.05,0]),(.07,Bh,gr(Bh)-[0,.05,.09]),(.32,B,gr(B)-[0,.05,0])])
h1=pose(G,spine1=(-12,10,0),chest=(-14,16,6),head=(-10,18,0),uarm_R=(10,0,18));keys('hit1',[(0,G,gr(G)),(.09,h1,gr(h1)-[0,.03,.10]),(.42,G,gr(G))])
h2=pose(G,spine1=(18,-14,0),chest=(16,-18,-6),head=(12,-16,0));keys('hit2',[(0,G,gr(G)),(.09,h2,gr(h2)-[0,.05,.08]),(.45,G,gr(G))])
s1=pose(G,spine1=(-16,0,8),chest=(-18,0,6),head=(-14,0,0),uarm_R=(0,0,-40),uarm_L=(0,0,40),thigh_R=(24,0,0),shin_R=(18,0,0));s2=pose(G,spine1=(26,0,-6),chest=(18,0,0),head=(14,0,0),thigh_L=(-30,0,0),shin_L=(44,0,0));keys('stagger',[(0,G,gr(G)),(.16,s1,gr(s1)-[0,.04,.28]),(.62,s2,gr(s2)-[0,.10,.34]),(1.25,G,gr(G)-[0,0,.0])])
# collapse and lie still
k1=pose(G,spine1=(22,0,6),chest=(18,0,0),head=(22,0,0),thigh_L=(-62,0,4),shin_L=(118,0,0),thigh_R=(-46,0,-4),shin_R=(122,0,0),uarm_L=(20,0,18),uarm_R=(20,0,-18))
def lie(W,e,h):return np.einsum('ij,nbjk->nbik',Ro.from_euler('xyz',e,degrees=True).as_matrix(),W),h
l0=pose(rest,uarm_L=(0,10,-28),uarm_R=(0,-10,34),thigh_L=(-14,0,4),shin_L=(26,0,0),thigh_R=(-4,0,-8),shin_R=(10,0,0),head=(6,24,0));l1,_=lie(l0,(-88,0,0),0);keys('death',[(0,G,gr(G)),(.14,h1,gr(h1)-[0,.05,.08]),(.55,k1,np.array([0,.50,-.05])),(1.05,l1,np.array([0,.13,-.45])),(1.18,l1,np.array([0,.115,-.47])),(1.4,l1,np.array([0,.115,-.47]))],g=(.7,.7))
l2,_=lie(pose(rest,uarm_L=(0,0,24),uarm_R=(-20,0,-40),thigh_L=(4,0,8),shin_L=(8,0,0),shin_R=(34,0,0),head=(0,-50,0)),(88,0,0),0);keys('death2',[(0,G,gr(G)),(.12,h2,gr(h2)-[0,.05,.05]),(.6,k1,np.array([0,.48,.1])),(1.0,l2,np.array([0,.14,.5])),(1.35,l2,np.array([0,.125,.52]))],g=(.7,.7))
# evade roll
t0=pose(G,spine1=(34,0,0),chest=(30,0,0),head=(34,0,0),thigh_L=(-92,0,0),shin_L=(128,0,0),thigh_R=(-84,0,0),shin_R=(126,0,0),uarm_L=(-20,0,-20),uarm_R=(-20,0,20))
def spin(W,a):return np.einsum('ij,nbjk->nbik',Ro.from_euler('x',a,degrees=True).as_matrix(),W)
keys('roll',[(0,G,gr(G)),(.10,spin(t0,20),np.array([0,.58,0])),(.22,spin(t0,110),np.array([0,.40,0])),(.33,spin(t0,200),np.array([0,.34,0])),(.44,spin(t0,290),np.array([0,.42,0])),(.54,spin(t0,356),np.array([0,.55,0])),(.74,G,gr(G))],speed=5.2)
cr=pose(G,spine1=(12,0,0),chest=(6,0,0),thigh_L=(-52,0,0),shin_L=(84,0,0),thigh_R=(-40,0,0),shin_R=(78,0,0));ja=pose(rest,uarm_L=(-20,0,16),uarm_R=(-20,0,-16),farm_L=(-40,0,0),farm_R=(-40,0,0),thigh_L=(-48,0,0),shin_L=(66,0,0),thigh_R=(6,0,0),shin_R=(34,0,0),spine1=(6,0,0))
keys('jump',[(0,cr,gr(cr)),(.16,ja,np.array([0,1.0,0])),(.6,ja,np.array([0,1.0,0]))]);keys('land',[(0,ja,np.array([0,.95,0])),(.09,cr,gr(cr)),(.38,G,gr(G))])
nm=pose(rest,uarm_L=(-34,0,-34),uarm_R=(-34,0,34),farm_L=(-52,0,-58),farm_R=(-52,0,58),head=(14,0,0),chest=(5,0,0));keys('namaste',[(0,rest,H0),(.5,nm,H0),(2.6,nm,H0),(3.1,rest,H0)],g=(.05,.05))
re=pose(rest,uarm_R=(-55,0,20),farm_R=(-30,0,0),spine1=(24,0,0),chest=(14,0,0),thigh_L=(-22,0,0),shin_L=(34,0,0),thigh_R=(-12,0,0),shin_R=(30,0,0));keys('pickup',[(0,rest,H0),(.4,re,gr(re)),(.7,re,gr(re)),(1.1,rest,H0)],g=(.7,.5))
wk=pose(rest,uarm_L=(-38,0,-22),uarm_R=(-46,0,24),farm_L=(-66,0,-30),farm_R=(-58,0,30),spine1=(16,0,0),chest=(10,0,0),head=(16,0,0));wk2=pose(wk,farm_R=(-34,0,0));keys('carve',[(0,wk,H0),(.32,wk2,H0),(.42,wk,H0),(.9,wk,H0)],loop=True)

# ---------------------------------------------------------------- spear: both arms are solved onto the shaft on every frame
AX={s:curl(s) for s in 'LR'}
def frame(a,b):a=a/np.linalg.norm(a);b=b-a*(a@b);b/=np.linalg.norm(b);return np.stack([a,b,np.cross(a,b)],1)
def armik(W,h,s,tgt,d,pole):
    """W (bones,3,3) for one frame; put the hand on tgt with the thumb along d"""
    p=fk(W[None],h[None])[0];S=p[IX['uarm_'+s]];l1=np.linalg.norm(J['farm_'+s]-J['uarm_'+s]);l2=np.linalg.norm(J['hand_'+s]-J['farm_'+s]);v=tgt-S;D=np.clip(np.linalg.norm(v),.12,(l1+l2)*.995);v=v/np.linalg.norm(v);a=(l1*l1-l2*l2+D*D)/(2*D);q=np.sqrt(max(l1*l1-a*a,1e-6));o=np.array(pole,float);o=o-v*(o@v);o/=np.linalg.norm(o);E=S+v*a+o*q;H=S+v*D
    W[IX['uarm_'+s]]=minrot(J['farm_'+s]-J['uarm_'+s],E-S);W[IX['farm_'+s]]=minrot(J['hand_'+s]-J['farm_'+s],H-E)
    f=(H-E)/np.linalg.norm(H-E);f=f-d*(f@d);f=np.array([0,-1.,0]) if np.linalg.norm(f)<.25 else f;ax,fd=AX[s];R=frame(d,f)@frame(ax,fd).T
    for b in('hand','fing1','fing2','thumb'):W[IX[f'{b}_{s}']]=R
    return W
def spearkeys(name,K,loop=False,**ev):
    """K: (time, body pose, hip, right-hand point, shaft direction, distance between hands)"""
    T=[k[0] for k in K];n=int(round(T[-1]*30))+1;W=np.zeros((n,len(N),3,3));h=np.zeros((n,3));Q=[]
    for f in range(n):
        t=f/30;i=max(0,min(len(K)-2,np.searchsorted(T,t,'right')-1));u=np.clip((t-T[i])/(T[i+1]-T[i]),0,1);u=u*u*(3-2*u);W[f]=slerpW(K[i][1],K[i+1][1],u)[0];h[f]=K[i][2]*(1-u)+K[i+1][2]*u;g=np.array(K[i][3])*(1-u)+np.array(K[i+1][3])*u;d=np.array(K[i][4],float)*(1-u)+np.array(K[i+1][4],float)*u;Q.append((g,d/np.linalg.norm(d),K[i][5]*(1-u)+K[i+1][5]*u))
    W=smooth(W,.8);h=gaussian_filter1d(h,.8,axis=0,mode='nearest')
    for f,(g,d,sp) in enumerate(Q):W[f]=armik(W[f],h[f],'R',g,d,(-.8,-.5,-.5));W[f]=armik(W[f],h[f],'L',g+d*sp,d,(.8,-.8,-.1))
    W=grip(W);put(name,W,h,loop=loop,**ev)
S0=pose(rest,spine1=(8,-14,0),chest=(4,-12,0),head=(-4,22,0),thigh_L=(-26,0,3),shin_L=(26,0,0),foot_L=(0,0,0),thigh_R=(14,-8,-6),shin_R=(20,0,0));S0h=gr(S0)
S0b=pose(S0,chest=(2,0,0));gp=(-.24,1.02,-.06);dd=(.16,.14,1.)
spearkeys('sp_guard',[(0,S0,S0h,gp,dd,.52),(1.1,S0b,S0h-[0,.012,0],(-.24,1.005,-.055),dd,.52),(2.2,S0,S0h,gp,dd,.52)],loop=True)
back=pose(S0,spine1=(-4,-14,0),chest=(-4,-16,0),head=(2,24,0));lun=pose(rest,spine1=(20,16,0),chest=(12,18,0),head=(-16,-24,0),thigh_L=(-54,0,3),shin_L=(48,0,0),thigh_R=(34,0,-4),shin_R=(12,0,0))
spearkeys('sp1',[(0,S0,S0h,gp,dd,.52),(.17,back,gr(back)-[0,.02,.04],(-.27,1.08,-.28),(.14,.02,1),.52),(.30,lun,gr(lun)+[0,0,.10],(-.12,1.18,.42),(.05,.02,1),.36),(.40,lun,gr(lun)+[0,0,.10],(-.12,1.17,.40),(.05,.02,1),.36),(.72,S0,S0h,gp,dd,.52)],hit=.3,lunge=1.3)
wr=pose(S0,spine1=(0,-26,0),chest=(0,-34,0),head=(0,46,0));wl=pose(S0,spine1=(10,30,0),chest=(6,40,0),head=(0,-46,0),thigh_L=(4,0,0))
spearkeys('sp2',[(0,S0,S0h,gp,dd,.52),(.22,wr,gr(wr)-[0,.03,.03],(-.34,1.16,-.02),(-.95,.10,.25),.44),(.36,pose(S0,spine1=(10,4,0)),S0h-[0,.05,0],(-.06,1.12,.30),(-.05,-.04,1),.40),(.48,wl,gr(wl)-[0,.04,0],(.14,1.05,.26),(.92,-.10,.38),.36),(.86,S0,S0h,gp,dd,.52)],hit=.36,lunge=.9)
spearkeys('sp3',[(0,S0,S0h,gp,dd,.52),(.13,back,gr(back),(-.27,1.12,-.24),(.12,-.04,1),.5),(.22,lun,gr(lun),(-.14,1.22,.34),(.05,.06,1),.36),(.33,back,gr(back)+[0,0,.06],(-.26,1.10,-.22),(.12,-.05,1),.5),(.45,pose(lun,spine1=(8,0,0),thigh_L=(-12,0,0),shin_L=(8,0,0)),gr(lun)+[0,-.08,.2],(-.10,1.02,.52),(.03,-.02,1),.34),(.56,lun,gr(lun)+[0,-.04,.18],(-.10,1.04,.48),(.03,-.02,1),.34),(.95,S0,S0h,gp,dd,.52)],hit=.45,lunge=1.9)
oh=pose(S0,spine1=(-16,0,0),chest=(-12,-6,0),head=(18,8,0));sl=pose(rest,spine1=(30,6,0),chest=(18,6,0),head=(-22,-8,0),thigh_L=(-60,0,3),shin_L=(66,0,0),thigh_R=(20,0,-4),shin_R=(40,0,0))
spearkeys('sp_heavy',[(0,S0,S0h,gp,dd,.52),(.28,oh,gr(oh)+[0,.01,-.03],(-.16,1.66,-.02),(.1,.75,-.62),.36),(.40,oh,gr(oh)+[0,.02,0],(-.12,1.72,.10),(.05,.96,.2),.36),(.54,sl,gr(sl)+[0,-.02,.14],(-.06,.92,.46),(.02,-.30,1),.36),(.72,sl,gr(sl)+[0,-.03,.14],(-.06,.90,.46),(.02,-.32,1),.36),(1.2,S0,S0h,gp,dd,.52)],hit=.53,lunge=1.2)
# ---------------------------------------------------------------- shield bash, kick, finishers
bs0=pose(B,chest=(-6,26,0),spine1=(-4,14,0));bs1=pose(B,chest=(10,-34,0),spine1=(12,-22,0),head=(-8,50,0),uarm_L=(-30,-10,0),farm_L=(30,30,0),thigh_L=(-26,0,0),shin_L=(26,0,0),thigh_R=(22,0,0))
keys('bash',[(0,G,gr(G)),(.13,bs0,gr(bs0)-[0,.05,.05]),(.25,bs1,gr(bs1)+[0,-.03,.16]),(.36,bs1,gr(bs1)+[0,-.03,.15]),(.66,G,gr(G))],hit=.25,lunge=1.3)
kk0=pose(G,thigh_R=(-78,0,0),shin_R=(96,0,0),spine1=(-4,0,0));kk1=pose(G,thigh_R=(-88,0,0),shin_R=(8,0,0),foot_R=(-10,0,0),spine1=(-20,0,0),chest=(-6,0,0),head=(22,0,0))
def on(W,f,dy=0,dz=0):p=fk(W,np.array([H0]))[0];return H0+[0,J['foot_'+f][1]-p[IX['foot_'+f],1]+dy,dz]
keys('kick',[(0,G,gr(G)),(.17,kk0,on(kk0,'L')),(.29,kk1,on(kk1,'L',0,.10)),(.37,kk1,on(kk1,'L',0,.10)),(.52,kk0,on(kk0,'L')),(.72,G,gr(G))],hit=.29,lunge=1.0)
f0=pose(G,uarm_R=(40,0,-34),farm_R=(-30,0,0),chest=(-6,-26,0),spine1=(-4,-14,0),head=(4,34,0));f1=pose(G,uarm_R=(-52,10,24),farm_R=(24,0,0),chest=(14,24,0),spine1=(16,16,0),head=(-10,-34,0),thigh_L=(-26,0,0),shin_L=(26,0,0),thigh_R=(20,0,0))
keys('finish',[(0,G,gr(G)),(.26,f0,gr(f0)-[0,.02,.06]),(.40,f1,gr(f1)+[0,-.02,.22]),(.86,f1,gr(f1)+[0,-.03,.22]),(1.04,f0,gr(f0)),(1.45,G,gr(G))],hit=.4,lunge=.5)
kn=pose(k1,uarm_R=(10,0,-10),head=(8,0,0));knh=np.array([0,.50,-.04]);kh=pose(k1,spine1=(-34,0,0),chest=(-26,0,0),head=(-44,0,0),uarm_L=(-10,0,34),uarm_R=(-10,0,-34))
keys('kneel',[(0,G,gr(G)),(.10,s1,gr(s1)-[0,.05,.16]),(.50,kn,knh),(1.6,pose(kn,chest=(5,0,0)),knh-[0,.012,0]),(2.7,kn,knh)],g=(.8,.8))
keys('slain',[(0,kn,knh),(.09,kh,knh+[0,.02,-.06]),(.55,kh,knh),(1.05,l2,np.array([0,.14,.35])),(1.35,l2,np.array([0,.125,.37]))],g=(.6,.6))
t1=pose(G,uarm_L=(-66,-26,20),farm_L=(-30,-70,0),chest=(8,-10,0),uarm_R=(24,0,-20));t2=pose(t1,uarm_R=(-58,14,26),farm_R=(-30,40,0),chest=(8,18,0));t3=pose(t1,spine1=(16,0,0),thigh_L=(-26,0,0),shin_L=(44,0,0),thigh_R=(-6,0,0),shin_R=(34,0,0))
keys('takedown',[(0,G,gr(G)),(.18,t1,gr(t1)+[0,0,.12]),(.36,t2,gr(t2)+[0,0,.12]),(.80,t2,gr(t2)+[0,-.02,.12]),(1.25,t3,gr(t3)+[0,-.02,.08]),(1.6,G,gr(G))],hit=.36,lunge=.2)
v1=pose(rest,spine1=(-16,0,0),chest=(-18,0,0),head=(-26,0,0),uarm_L=(-60,0,-20),farm_L=(-90,0,0),uarm_R=(-60,0,20),farm_R=(-90,0,0),thigh_L=(-12,0,0),shin_L=(20,0,0))
keys('taken',[(0,rest,H0),(.18,v1,gr(v1)),(.38,pose(v1,chest=(-10,0,0)),gr(v1)-[0,.02,-.03]),(.80,pose(v1,shin_L=(30,0,0),shin_R=(40,0,0),thigh_R=(-20,0,0)),gr(v1)-[0,.12,0]),(1.30,k1,np.array([0,.48,0])),(1.75,l2,np.array([0,.13,.42])),(1.9,l2,np.array([0,.125,.42]))],g=(.6,.6))
# ---------------------------------------------------------------- being hit from the side and back, thrown down, getting up
hl=pose(G,spine1=(4,0,-16),chest=(2,14,-18),head=(0,24,-14));keys('hitL',[(0,G,gr(G)),(.09,hl,gr(hl)-[-.05,.04,.02]),(.44,G,gr(G))])
hr=pose(G,spine1=(4,0,16),chest=(2,-14,18),head=(0,-24,14));keys('hitR',[(0,G,gr(G)),(.09,hr,gr(hr)-[.05,.04,.02]),(.44,G,gr(G))])
hb=pose(G,spine1=(-18,0,0),chest=(-20,0,0),head=(-26,0,0),uarm_L=(20,0,34),uarm_R=(20,0,-34),thigh_L=(-18,0,0),shin_L=(18,0,0));keys('hitB',[(0,G,gr(G)),(.09,hb,gr(hb)+[0,-.03,.10]),(.50,G,gr(G))])
fly,_=lie(pose(rest,uarm_L=(-50,0,40),uarm_R=(-50,0,-40),thigh_L=(-50,0,6),shin_L=(30,0,0),thigh_R=(-36,0,-6),shin_R=(20,0,0),head=(30,0,0)),(-48,0,0),0);pu=pose(rest,spine1=(40,0,0),chest=(20,0,0),head=(-20,0,0),thigh_L=(-96,0,4),shin_L=(100,0,0),thigh_R=(-20,0,-4),shin_R=(110,0,0),uarm_L=(-20,0,10),uarm_R=(-10,0,-10))
keys('knock',[(0,G,gr(G)),(.10,h1,gr(h1)-[0,.02,.10]),(.30,fly,np.array([0,.62,-.42])),(.52,l1,np.array([0,.14,-.75])),(.62,l1,np.array([0,.18,-.80])),(.72,l1,np.array([0,.125,-.82])),(1.15,l1,np.array([0,.125,-.82])),(1.55,pu,np.array([0,.50,-.55])),(1.95,G,gr(G)-[0,0,.35])])
# ---------------------------------------------------------------- story gestures
ch1=pose(rest,uarm_L=(0,0,118),uarm_R=(0,0,-112),farm_L=(-10,0,30),farm_R=(-10,0,-30),head=(-14,0,0),chest=(-6,0,0));ch2=pose(ch1,uarm_L=(0,0,-24),uarm_R=(0,0,24),farm_L=(0,0,-20),farm_R=(0,0,20));keys('cheer',[(0,ch2,H0-[0,.02,0]),(.24,ch1,H0+[0,.02,0]),(.5,ch2,H0-[0,.02,0]),(.78,ch1,H0+[0,.02,0]),(1.06,ch2,H0-[0,.02,0])],loop=True,g=(1.2,1.2))
bg=pose(k1,spine1=(-14,0,0),chest=(-8,0,0),uarm_L=(-34,0,-24),uarm_R=(-34,0,24),farm_L=(-56,0,-50),farm_R=(-56,0,50),head=(-18,0,0));keys('beg',[(0,bg,knh),(.7,pose(bg,chest=(6,0,0)),knh-[0,.01,0]),(1.4,bg,knh)],loop=True,g=(.05,.05))
th0=pose(rest,uarm_R=(60,0,-60),farm_R=(-100,0,0),chest=(-8,-30,0),spine1=(-6,-14,0),thigh_L=(-24,0,0),shin_L=(20,0,0));th1=pose(rest,uarm_R=(-84,0,10),farm_R=(-6,0,0),chest=(14,28,0),spine1=(12,12,0),thigh_L=(-34,0,0),shin_L=(34,0,0),thigh_R=(20,0,0));keys('throw',[(0,rest,H0),(.24,th0,gr(th0)),(.38,th1,gr(th1)),(.80,rest,H0)],hit=.36,g=(.8,.8))
ho=pose(rest,uarm_R=(-96,0,12),farm_R=(-96,-20,0),head=(-10,0,0),chest=(-6,0,0));keys('horn',[(0,rest,H0),(.4,ho,H0),(1.9,pose(ho,chest=(-4,0,0)),H0),(2.3,rest,H0)],g=(.6,1.2))

# ---------------------------------------------------------------- both hands placed exactly: prayer, carrying, climbing, drums and pipes
def hands(name,K,loop=False,g=(.5,.5),free=(),**ev):
    """K: (time, body, hip, right hand, right thumb dir, left hand, left thumb dir[, finger dir R, finger dir L]); None leaves that arm to the body pose"""
    T=[k[0] for k in K];n=int(round(T[-1]*30))+1;W=np.zeros((n,len(N),3,3));h=np.zeros((n,3));Q=[]
    for f in range(n):
        t=f/30;i=max(0,min(len(K)-2,np.searchsorted(T,t,'right')-1));u=np.clip((t-T[i])/(T[i+1]-T[i]),0,1);u=u*u*(3-2*u);W[f]=slerpW(K[i][1],K[i+1][1],u)[0];h[f]=K[i][2]*(1-u)+K[i+1][2]*u;Q.append([None if K[i][k] is None or K[i+1][k] is None else np.array(K[i][k],float)*(1-u)+np.array(K[i+1][k],float)*u for k in range(3,len(K[i]))])
    if not loop:W=smooth(W,.8)
    for f,q in enumerate(Q):
        for s,k in(('R',0),('L',2)):
            if q[k] is None:continue
            sx=-1 if s=='R' else 1;d=q[k+1]/np.linalg.norm(q[k+1]);W[f]=armik(W[f],h[f],s,q[k],d,(sx*.75,-.75,-.25))
            if len(q)>4 and q[4+k//2] is not None:
                ax,fd=AX[s];Rm=frame(d,q[4+k//2])@frame(ax,fd).T
                for b in('hand','fing1','fing2','thumb'):W[f][IX[f'{b}_{s}']]=Rm
    W=grip(W,*g);put(name,W,h,loop=loop,**ev)
up=(0,1,0);bk=(0,0,-1);PR=lambda y,z:((-.020,y,z),bk,(.020,y,z),bk,(.10,1,.12),(-.10,1,.12));pb=pose(rest,head=(13,0,0),chest=(4,0,0));pb2=pose(pb,chest=(2,0,0))
hands('pray',[(0,pb,H0,*PR(1.235,.235)),(1.6,pb2,H0-[0,.004,0],*PR(1.232,.238)),(3.2,pb,H0,*PR(1.235,.235))],loop=True,g=(.02,.02))
dn_=lambda:((-.30,.86,.06),(.2,.1,1),(.30,.86,.06),(-.2,.1,1),(0,-1,.1),(0,-1,.1))
hands('namaste',[(0,rest,H0,*dn_()),(.55,pb,H0,*PR(1.235,.235)),(2.6,pb2,H0,*PR(1.235,.235)),(3.15,rest,H0,*dn_())],g=(.05,.05))
cb=pose(rest,spine1=(-5,0,0),chest=(-3,0,0));CA=lambda y,z,x=.17:((-x,y,z),up,(x,y,z),up,(.25,.0,1),(-.25,.0,1))
hands('carry',[(0,cb,H0,*CA(1.04,.33)),(1.2,pose(cb,chest=(1.5,0,0)),H0-[0,.004,0],*CA(1.036,.33)),(2.4,cb,H0,*CA(1.04,.33))],loop=True,g=(.35,.35))
sq=pose(rest,spine1=(40,0,0),chest=(22,0,0),head=(-20,0,0),thigh_L=(-78,0,6),shin_L=(96,0,0),thigh_R=(-52,0,-6),shin_R=(100,0,0));sqh=gr(sq);dn2=lambda:((-.18,.30,.50),up,(.18,.30,.50),up,(.25,-.5,1),(-.25,-.5,1))
hands('lift',[(0,rest,H0,*dn_()),(.42,sq,sqh,*dn2()),(.56,sq,sqh,*dn2()),(1.05,cb,H0,*CA(1.04,.33))],g=(.35,.35),hit=.5)
hands('setdown',[(0,cb,H0,*CA(1.04,.33)),(.48,sq,sqh,*dn2()),(.62,sq,sqh,*dn2()),(1.05,rest,H0,*dn_())],g=(.35,.35),hit=.55)
hands('hurl',[(0,cb,H0,*CA(1.04,.33)),(.20,pose(cb,spine1=(-12,0,0),chest=(-10,0,0),thigh_L=(-20,0,0),shin_L=(22,0,0)),H0-[0,.03,.04],*CA(1.30,.12)),(.34,pose(rest,spine1=(18,0,0),chest=(14,0,0),thigh_L=(-30,0,0),shin_L=(30,0,0),thigh_R=(16,0,0)),H0-[0,.05,-.10],*CA(1.34,.58)),(.80,rest,H0,*dn_())],g=(.2,.2),hit=.32)
c0=pose(rest,spine1=(8,0,0),head=(-18,0,0));c1=pose(rest,spine1=(26,0,0),chest=(10,0,0),head=(-26,0,0),thigh_L=(-20,0,0),shin_L=(48,0,0),thigh_R=(-8,0,0),shin_R=(56,0,0));c2=pose(rest,spine1=(44,0,0),chest=(20,0,0),head=(-34,0,0),thigh_L=(-104,0,8),shin_L=(108,0,0),thigh_R=(-6,0,-4),shin_R=(62,0,0))
HH=lambda y,z,x=.21:((-x,y,z),(1,0,.2),(x,y,z),(-1,0,.2),(0,.15,1),(0,.15,1))
hands('climb',[(0,rest,H0,*dn_()),(.16,c0,H0-[0,.06,.02],*HH(1.20,.40)),(.40,c1,H0+[0,.02,-.02],*HH(.72,.34)),(.62,c2,np.array([0,.66,-.05]),*HH(.10,.40)),(.78,c2,np.array([0,.66,.0]),*HH(.10,.30)),(1.12,rest,H0,*dn_())],g=(.25,.25))
# four players, one second = two beats, so every clip stays with the music
def bob(k,y=.022):return H0-[0,y*k,0]
lean=pose(rest,thigh_L=(-6,0,3),shin_L=(10,0,0),thigh_R=(2,0,-3),shin_R=(8,0,0),spine1=(4,0,0));lg=gr(lean);le2=pose(lean,thigh_L=(-7,0,0),shin_L=(13,0,0),thigh_R=(-7,0,0),shin_R=(13,0,0),spine1=(4,8,0),head=(6,-10,0));lg2=gr(le2)
hit=((.03,1.13,.55),(.75,.25,-.62));off=((-.10,1.27,.62),(.55,.75,-.30));LH=((.27,1.33,.36),(-.5,-.75,.35));LH2=((.29,1.37,.37),(-.4,-.8,.4));N2=(None,None)
hands('dappu',[(0,le2,lg2,*hit,*LH),(.12,lean,lg,*off,*LH2),(.25,le2,lg2-[0,.004,0],*hit,*LH2),(.37,lean,lg,*off,*LH),(.5,le2,lg2,*hit,*LH),(.62,lean,lg+[0,.01,0],*off,*LH2),(.75,le2,lg2,*hit,*LH),(.88,lean,lg,*off,*LH2),(1.0,le2,lg2,*hit,*LH)],loop=True,g=(1.2,1.0))
dR=((-.47,1.04,.30),(.80,-.10,.45));dRo=((-.60,1.17,.26),(.55,.55,.40));dL=((.40,1.02,.36),(-.2,.9,.2));dLo=((.50,1.12,.34),(-.2,.9,.2))
hands('dollu',[(0,le2,lg2,*dR,*dLo),(.14,lean,lg,*dRo,*dLo),(.25,le2,lg2,*dRo,*dL),(.38,lean,lg,*dRo,*dLo),(.5,le2,lg2,*dR,*dL),(.64,lean,lg,*dRo,*dLo),(.75,lean,lg,*dRo,*dL),(.88,lean,lg,*dRo,*dLo),(1.0,le2,lg2,*dR,*dLo)],loop=True,g=(1.2,.4))
tR=((-.24,1.26,.24),(.62,-.10,.60));tRo=((-.25,1.32,.21),(.55,.38,.62));tL=((.24,1.26,.24),(-.62,-.10,.60));tLo=((.25,1.32,.21),(-.55,.38,.62));K=[]
for k in range(17):a=k%2==0;K.append((k/16,le2 if k%8<3 else lean,lg2 if k%8<3 else lg,*(tR if a else tRo),*(tLo if a else tL)))
hands('tasha',K,loop=True,g=(1.2,1.2))
sn=pose(rest,head=(4,0,0),chest=(-2,0,0),spine1=(-2,0,0));sn2=pose(sn,spine1=(3,6,3),chest=(1,5,2));mo=np.array([0,1.612,.158])
for nm_,d,a1,a2 in(('sannai',(0,-.50,.87),.15,.27),('nadas',(0,-.74,.67),.22,.42)):
    d=np.array(d);p1,p2=mo+d*a1,mo+d*a2;KK=[]
    for k in range(5):q=k%2;KK.append((k*.5,sn2 if q else sn,H0-[0,.012*(k%2),0],p2+[-.045,-.01,-.02],-d,p1+[.045,-.01,-.02],-d,(.8,.1,.55),(-.8,.1,.55)))
    hands(nm_,KK,loop=True,g=(.45,.45))
# ---------------------------------------------------------------- standing at ease: weight on one leg, arms hanging, fingers loosely closed
def AT(dy=0,o=.265,z=.035):return ((-o,.862+dy,z),(.10,.22,1),(o+.004,.858+dy,z+.012),(-.10,.22,1),(.10,-1,.10),(-.10,-1,.12))
def ease(k,sw,br):
    W=pose(rest,hips=(0,0,1.6*k),thigh_L=(-3-3*k,0,1.5-1.6*k),shin_L=(5+6*k,0,0),thigh_R=(1-3*k*-1,0,-1.5-1.6*k),shin_R=(3-6*k*.4,0,0),spine1=(1.5,2*sw,-1.8*k),chest=(-1.6-1.3*br,2.2*sw,-.8*k),head=(1.0+.6*br,3.5*sw,.8*k));h=gr(W);h[0]+=.012*k;return W,h
def easy(name,L,ks):
    K=[]
    for t,(k,sw,br) in zip(np.linspace(0,L,len(ks)),ks):W,h=ease(k,sw,br);K.append((float(t),W,h,*AT(.006*br)))
    hands(name,K,loop=True,g=(.42,.42))
# ---------------------------------------------------------------- running arms: the captured runner held both hands at his chest, so the arms are drawn afresh, opposite to the legs
def swingarms(name,out,fwd,back,up,fist):
    W,h,fps,ev=RAW[name];W=W.copy();n=len(W);p=fk(W,h);a=p[:,IX['foot_L'],2]-p[:,IX['foot_R'],2];F=np.fft.rfft(a);k=1+np.argmax(np.abs(F[1:n//2]));t=np.arange(n);ph=np.cos(2*np.pi*k*t/n+np.angle(F[k]))
    for f in range(n):
        for s,sx,q in(('R',-1,ph[f]),('L',1,-ph[f])):
            S=fk(W[f][None],h[f][None])[0][IX['uarm_'+s]];u=(q+1)/2;z=back+(fwd-back)*u;y=-.33+up*max(q,0)**1.5+.05*max(-q,0);x=sx*(out-.075*u);T=S+np.array([x,y,z]);El=S+np.array([sx*.05,-.25,z*.3-.10])
            d=np.array([sx*-.10,1.,-.35+.2*u]);d/=np.linalg.norm(d);W[f]=armik(W[f],h[f],s,T,d,(sx*.30,-.55,-1.));fw=T-El
            ax,fd=AX[s];Rm=frame(d,fw)@frame(ax,fd).T
            for b in('hand','fing1','fing2','thumb'):W[f][IX[f'{b}_{s}']]=Rm
    put(name,grip(W,fist,fist),h,fps,**ev)
swingarms('jog',.05,.27,-.13,.12,1.45);swingarms('run',.05,.31,-.17,.18,1.7)
easy('idle',7.2,[(.8,0,0),(.85,.3,1),(.8,.5,0),(.5,.3,1),(-.5,-.4,0),(-.8,-.6,1),(-.6,-.3,0),(.4,0,1),(.8,0,0)])
easy('idle2',6.4,[(-.7,0,0),(-.8,-.8,1),(-.7,-1,0),(-.6,-.2,1),(-.6,.8,0),(-.7,.9,1),(-.7,.3,0),(-.7,0,1),(-.7,0,0)])
# ---------------------------------------------------------------- bare hands: wrestler's ready stance, straight blows, elbow, rising blow
F0=pose(rest,spine1=(10,-16,0),chest=(8,-14,0),head=(-10,28,0),thigh_L=(-24,0,3),shin_L=(28,0,0),thigh_R=(12,-6,-5),shin_R=(22,0,0));F0h=gr(F0);FF=lambda r,l,dr=(.25,.95,.1),dl=(-.25,.95,.1),fr=(.2,.1,1),fl=(-.2,.1,1):(r,dr,l,dl,fr,fl)
fgR,fgL=(-.13,1.30,.27),(.14,1.36,.38);FB=pose(F0,chest=(2,0,0))
hands('fs_guard',[(0,F0,F0h,*FF(fgR,fgL)),(.55,FB,F0h-[0,.018,0],*FF((-.13,1.285,.28),(.14,1.345,.39))),(1.1,F0,F0h,*FF(fgR,fgL))],loop=True,g=(1.9,1.9))
fj=pose(F0,spine1=(4,-12,0),chest=(2,-16,0),head=(-2,24,0),thigh_L=(-10,0,0),shin_L=(8,0,0));hands('jab',[(0,F0,F0h,*FF(fgR,fgL)),(.07,F0,F0h-[0,.02,.02],*FF(fgR,(.16,1.33,.30))),(.17,fj,gr(fj)+[0,0,.12],*FF((-.12,1.32,.30),(.05,1.43,.76),dl=(-1,.1,.1))),(.23,fj,gr(fj)+[0,0,.12],*FF((-.12,1.32,.30),(.05,1.43,.74),dl=(-1,.1,.1))),(.46,F0,F0h,*FF(fgR,fgL))],hit=.17,lunge=.8,g=(1.9,1.9))
fc=pose(F0,spine1=(8,26,0),chest=(6,34,0),head=(-4,-46,0),thigh_L=(-16,0,0),shin_L=(14,0,0),thigh_R=(18,0,0));hands('cross',[(0,F0,F0h,*FF(fgR,fgL)),(.09,F0,F0h-[0,.03,.03],*FF((-.20,1.28,.16),fgL)),(.21,fc,gr(fc)+[0,0,.14],*FF((-.02,1.44,.80),(.13,1.34,.28),dr=(1,.1,.1))),(.28,fc,gr(fc)+[0,0,.14],*FF((-.02,1.43,.78),(.13,1.34,.28),dr=(1,.1,.1))),(.56,F0,F0h,*FF(fgR,fgL))],hit=.21,lunge=1.0,g=(1.9,1.9))
fe=pose(F0,spine1=(14,34,-6),chest=(8,44,0),head=(-8,-60,0),thigh_L=(-20,0,0),shin_L=(20,0,0),thigh_R=(20,0,0));hands('elbow',[(0,F0,F0h,*FF(fgR,fgL)),(.13,pose(F0,chest=(0,-20,0)),F0h-[0,.05,.04],*FF((-.30,1.36,.02),fgL)),(.27,fe,gr(fe)+[0,-.02,.20],*FF((.10,1.40,.30),(.16,1.30,.24),dr=(.6,.8,.1),fr=(1,.1,-.3))),(.36,fe,gr(fe)+[0,-.02,.20],*FF((.12,1.40,.27),(.16,1.30,.24),dr=(.6,.8,.1),fr=(1,.1,-.3))),(.72,F0,F0h,*FF(fgR,fgL))],hit=.27,lunge=1.3,g=(1.9,1.9))
fu0=pose(F0,spine1=(18,-10,0),chest=(12,-10,0),thigh_L=(-26,0,0),shin_L=(34,0,0),thigh_R=(-20,0,0),shin_R=(36,0,0));fu=pose(rest,spine1=(-8,20,0),chest=(-12,24,0),head=(6,-34,0),thigh_L=(-10,0,3),shin_L=(8,0,0),thigh_R=(10,0,-4));hands('upper',[(0,F0,F0h,*FF(fgR,fgL)),(.24,fu0,gr(fu0)-[0,.03,0],*FF((-.22,.98,.12),fgL)),(.42,fu,gr(fu)+[0,.02,.16],*FF((-.04,1.62,.50),(.16,1.28,.26),dr=(-.4,.2,-1),fr=(.1,1,.2))),(.52,fu,gr(fu)+[0,.02,.16],*FF((-.04,1.64,.46),(.16,1.28,.26),dr=(-.4,.2,-1),fr=(.1,1,.2))),(.95,F0,F0h,*FF(fgR,fgL))],hit=.41,lunge=1.1,g=(1.9,1.9))
gb=pose(F0,spine1=(12,10,0),chest=(8,10,0));gt=pose(F0,spine1=(20,70,-10),chest=(14,60,0),head=(-10,-40,0),thigh_L=(-18,0,0),shin_L=(20,0,0));hands('grab',[(0,F0,F0h,*FF(fgR,fgL)),(.18,gb,gr(gb)+[0,0,.16],*FF((-.16,1.34,.62),(.16,1.34,.62))),(.34,gb,gr(gb)+[0,0,.06],*FF((-.14,1.24,.36),(.14,1.24,.36))),(.56,gt,gr(gt)-[0,.05,0],*FF((.30,1.02,.40),(.52,1.06,.18))),(.95,F0,F0h,*FF(fgR,fgL))],hit=.34,lunge=.9,g=(1.0,1.0))
# ---------------------------------------------------------------- bow: held in the left hand, string drawn to the right cheek
bo=pose(rest,spine1=(2,-34,0),chest=(0,-40,0),head=(-2,68,0),thigh_L=(-10,0,4),shin_L=(6,0,0),thigh_R=(8,-20,-6),shin_R=(6,0,0));boh=gr(bo);BL=lambda z=.66:((.06,1.44,z),(0,1,.02),(-.5,-.05,1))
def bw(r,z=.66,fr=(.2,.0,1)):L_=BL(z);return (r,(.1,1,-.1),L_[0],L_[1],fr,L_[2])
hands('bow_idle',[(0,pose(bo,spine1=(4,8,0)),boh-[0,.01,0],(-.18,1.10,.24),(.3,.9,.2),(.24,1.04,.40),(-.2,.9,.4),(.4,-.3,1),(-.4,-.2,1)),(1.2,pose(bo,spine1=(5,8,0)),boh-[0,.02,0],(-.18,1.09,.24),(.3,.9,.2),(.24,1.03,.40),(-.2,.9,.4),(.4,-.3,1),(-.4,-.2,1)),(2.4,pose(bo,spine1=(4,8,0)),boh-[0,.01,0],(-.18,1.10,.24),(.3,.9,.2),(.24,1.04,.40),(-.2,.9,.4),(.4,-.3,1),(-.4,-.2,1))],loop=True,g=(.6,1.3))
hands('bow_draw',[(0,bo,boh,*bw((.03,1.43,.50))),(.42,bo,boh-[0,.005,0],*bw((-.055,1.475,.07))),(1.6,pose(bo,chest=(1,0,0)),boh-[0,.008,0],*bw((-.057,1.473,.065)))],g=(1.0,1.3))
hands('bow_loose',[(0,bo,boh,*bw((-.055,1.475,.07))),(.05,bo,boh,*bw((-.13,1.49,-.05))),(.22,bo,boh,*bw((-.16,1.46,-.02),.68)),(.5,bo,boh,*bw((.03,1.43,.50)))],hit=.03,g=(.3,1.3))
# ---------------------------------------------------------------- more blade work: low sweep, leaping cut, cut while stepping aside, disarm
w0=pose(G,spine1=(26,-34,0),chest=(12,-34,0),head=(-16,58,0),thigh_L=(-54,0,6),shin_L=(74,0,0),thigh_R=(-30,0,-8),shin_R=(82,0,0),uarm_R=(10,0,-30));w1=pose(G,spine1=(28,40,0),chest=(12,46,0),head=(-18,-74,0),thigh_L=(-56,0,6),shin_L=(76,0,0),thigh_R=(-26,0,-8),shin_R=(78,0,0),uarm_R=(-30,40,10),farm_R=(28,0,0))
keys('sweep',[(0,G,gr(G)),(.18,w0,gr(w0)),(.34,w1,gr(w1)+[0,0,.10]),(.46,w1,gr(w1)+[0,0,.10]),(.84,G,gr(G))],hit=.29,lunge=1.0)
j0=pose(G,uarm_R=(-130,0,-10),farm_R=(-40,0,0),uarm_L=(-60,0,20),spine1=(-14,0,0),chest=(-14,0,0),head=(20,0,0),thigh_L=(-70,0,4),shin_L=(90,0,0),thigh_R=(-24,0,-4),shin_R=(80,0,0));j1=pose(G,uarm_R=(-20,0,14),farm_R=(18,0,0),spine1=(38,0,0),chest=(20,0,0),head=(-30,0,0),thigh_L=(-72,0,6),shin_L=(90,0,0),thigh_R=(-14,0,-6),shin_R=(84,0,0))
keys('leap',[(0,G,gr(G)),(.12,cr,gr(cr)),(.32,j0,np.array([0,1.42,.10])),(.44,j0,np.array([0,1.38,.16])),(.58,j1,gr(j1)+[0,0,.22]),(.76,j1,gr(j1)+[0,-.02,.22]),(1.15,G,gr(G))],hit=.56,lunge=2.4)
sa=pose(G,spine1=(4,40,14),chest=(2,40,8),head=(0,-60,-12),uarm_R=(30,0,-46));sb=pose(G,spine1=(10,-34,-14),chest=(8,-44,-8),head=(0,60,12),uarm_R=(-40,-20,20),farm_R=(24,0,0),thigh_L=(-24,0,0),shin_L=(24,0,0))
keys('side',[(0,G,gr(G)),(.14,sa,gr(sa)+[.22,-.04,0]),(.30,sb,gr(sb)+[.30,-.03,.12]),(.40,sb,gr(sb)+[.30,-.03,.12]),(.78,G,gr(G))],hit=.27,lunge=1.0)
# lantern or torch held up in the left hand while walking
la=pose(rest,chest=(-1,4,0));hands('lantern',[(0,la,H0,None,None,(.30,1.34,.34),(-.1,1,.1),None,(-.3,.1,1)),(1.2,pose(la,chest=(1,0,0)),H0-[0,.004,0],None,None,(.30,1.335,.34),(-.1,1,.1),None,(-.3,.1,1)),(2.4,la,H0,None,None,(.30,1.34,.34),(-.1,1,.1),None,(-.3,.1,1))],loop=True,g=(.42,1.2))
gG=GLB();ro=gG.node(name='rig');nd={n:gG.node(name=n) for n in N}
for n in N:
    c=[nd[k] for k in N if P.get(k)==n]
    if c:gG.j['nodes'][nd[n]]['children']=c
gG.j['nodes'][ro]['children']=[nd['hips']];gG.j['scenes'][0]['nodes']=[ro];gG.j['animations']=[];del gG.j['materials'],gG.j['meshes'];meta={}
for name,(q,h,fps,m) in OUT.items():
    t=gG.acc(np.float32(np.arange(len(q))/fps),'SCALAR',mm=True);S=[];C=[]
    for i,n in enumerate(N):S.append({'input':t,'output':gG.acc(np.float32(q[:,i]),'VEC4'),'interpolation':'LINEAR'});C.append({'sampler':len(S)-1,'target':{'node':nd[n],'path':'rotation'}})
    S.append({'input':t,'output':gG.acc(np.float32(h),'VEC3'),'interpolation':'LINEAR'});C.append({'sampler':len(S)-1,'target':{'node':nd['hips'],'path':'translation'}});gG.j['animations'].append({'name':name,'samplers':S,'channels':C});meta[name]=m
gG.save('../assets_src/models/anims.glb');json.dump(meta,open('../assets_src/models/anims.json','w'),indent=1);print('KB',os.path.getsize('../assets_src/models/anims.glb')//1024)
