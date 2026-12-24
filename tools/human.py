"""MakeHuman (CC0) base mesh -> game-ready clothed human parts, painted skin and simplified rig."""
import json,numpy as np,os,io
from PIL import Image,ImageFilter
from scipy.spatial import cKDTree,ConvexHull
MH='raw/mh/'
def load_base():
    V=[];VT=[];F={};g=None
    for l in open(MH+'3dobjs/base.obj'):
        if l.startswith('v '):V.append(list(map(float,l.split()[1:4])))
        elif l.startswith('vt '):VT.append(list(map(float,l.split()[1:3])))
        elif l.startswith('g '):g=l[2:].strip()
        elif l.startswith('f '):F.setdefault(g,[]).append([tuple(int(x or 0)-1 for x in (p.split('/')+['0'])[:2]) for p in l.split()[1:]])
    return np.array(V),np.array(VT),F
BASE=load_base()
def target(n):
    i=[];d=[]
    for l in open(f'{MH}targets/{n}.target'):
        if l[0]=='#' or not l.strip():continue
        a=l.split();i.append(int(a[0]));d.append(list(map(float,a[1:4])))
    return np.array(i,int),np.array(d).reshape(-1,3)
def morph(mix):
    v=BASE[0].copy()
    for n,w in mix.items():
        i,d=target(n)
        if len(i):v[i]+=d*w
    return v
SK=json.load(open(MH+'rigs/default.mhskel'));WT=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
BONES=['hips','spine1','spine2','chest','neck','head']+[f'{b}.{s}' for s in 'LR' for b in('clav','uarm','farm','hand','fing1','fing2','thumb','thigh','shin','foot','toe')]
PAR={'spine1':'hips','spine2':'spine1','chest':'spine2','neck':'chest','head':'neck'}
for s in 'LR':PAR.update({f'clav.{s}':'chest',f'uarm.{s}':f'clav.{s}',f'farm.{s}':f'uarm.{s}',f'hand.{s}':f'farm.{s}',f'fing1.{s}':f'hand.{s}',f'fing2.{s}':f'fing1.{s}',f'thumb.{s}':f'hand.{s}',f'thigh.{s}':'hips',f'shin.{s}':f'thigh.{s}',f'foot.{s}':f'shin.{s}',f'toe.{s}':f'foot.{s}'})
def mapbone(b):
    s=b[-1] if b[-2:] in('.L','.R') else '';n=b[:-2] if s else b
    if n in('root','pelvis','spine05'):return 'hips'
    if n=='spine04':return 'spine1'
    if n=='spine03':return 'spine2'
    if n in('spine02','spine01','breast'):return 'chest'
    if n in('neck01','neck02'):return 'neck'
    if n in('clavicle','shoulder01'):return 'clav.'+s
    if n.startswith('upperarm'):return 'uarm.'+s
    if n.startswith('lowerarm'):return 'farm.'+s
    if n=='wrist' or n.startswith('metacarpal'):return 'hand.'+s
    if n.startswith('finger1-'):return 'thumb.'+s
    if n.startswith('finger'):return ('fing1.' if n.endswith('-1') else 'fing2.')+s
    if n.startswith('upperleg'):return 'thigh.'+s
    if n.startswith('lowerleg'):return 'shin.'+s
    if n=='foot':return 'foot.'+s
    if n.startswith('toe'):return 'toe.'+s
    return 'head'
W0=np.zeros((len(BASE[0]),len(BONES)))
for b,l in WT.items():
    j=BONES.index(mapbone(b))
    for v,w in l:W0[v,j]+=w
W0/=np.maximum(W0.sum(1,keepdims=True),1e-9)
JH={'hips':'root','spine1':'spine04','spine2':'spine03','chest':'spine02','neck':'neck01','head':'neck03'}
for s in 'LR':JH.update({f'clav.{s}':f'clavicle.{s}',f'uarm.{s}':f'upperarm01.{s}',f'farm.{s}':f'lowerarm01.{s}',f'hand.{s}':f'wrist.{s}',f'fing1.{s}':f'finger3-1.{s}',f'fing2.{s}':f'finger3-2.{s}',f'thumb.{s}':f'finger1-1.{s}',f'thigh.{s}':f'upperleg01.{s}',f'shin.{s}':f'lowerleg01.{s}',f'foot.{s}':f'foot.{s}',f'toe.{s}':f'toe3-1.{s}'})
def normals(v,f):
    n=np.zeros_like(v);c=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def tri(q):
    out=[]
    for p in q:
        out.append([p[0],p[1],p[2]])
        if len(p)==4 and p[3]!=p[0]:out.append([p[0],p[2],p[3]])
    return np.array(out)
class Part:
    def __init__(s,v,f,w,uv=None,mat='x',col=None):s.v=np.asarray(v,float);s.f=np.asarray(f,int);s.w=w;s.uv=uv;s.mat=mat;s.col=col
    def skin(s):
        i=np.argsort(-s.w,1)[:,:4];w=np.take_along_axis(s.w,i,1);w=w/np.maximum(w.sum(1,keepdims=True),1e-9);return i,w
def noise(p,s=1.,seed=0):
    q=np.asarray(p)*s+seed*17.3;i=np.floor(q).astype(int);f=q-i;f=f*f*(3-2*f)
    def h(a):x=np.sin(a[...,0]*127.1+a[...,1]*311.7+a[...,2]*74.7)*43758.5453;return x-np.floor(x)
    r=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):r=r+h(i+np.array([a,b,c]))*(f[...,0] if a else 1-f[...,0])*(f[...,1] if b else 1-f[...,1])*(f[...,2] if c else 1-f[...,2])
    return r
def fbm(p,s=1,o=4,seed=0):return sum(noise(p,s*2**k,seed+k)*.5**k for k in range(o))/sum(.5**k for k in range(o))
class Human:
    def __init__(s,mix,height):
        v=morph(mix);body=np.unique([i for q in BASE[2]['body'] for i,_ in q]);y0,y1=v[body,1].min(),v[body,1].max();k=height/(y1-y0);s.V=(v-[0,y0,0])*k;s.k=k;s.H=height;s.body=body
        s.J={b:s.V[SK['joints'][JH[b]+'____head']].mean(0) for b in BONES};s.tail={b:s.V[SK['joints'][JH[b]+'____tail']].mean(0) for b in BONES};s.kd=cKDTree(s.V[body])
    def weights_at(s,p,k=6):
        d,i=s.kd.query(p,k=k);w=1/(d+1e-4)**2;return (W0[s.body[i]]*w[...,None]).sum(1)/w.sum(1,keepdims=True)
    def group(s,g,sel=None,sharp=False):
        q=BASE[2][g]
        if sel is not None:
            cen=np.array([s.V[[i for i,_ in p]].mean(0) for p in q]);keep=sel(cen,q);q=[p for p,k in zip(q,keep) if k]
        vm={};V=[];U=[];F=[];S=[]
        for p in q:
            r=[]
            for i,t in p:
                key=(i,t)
                if key not in vm:vm[key]=len(V);V.append(s.V[i]);U.append(BASE[1][t] if len(BASE[1]) else [0,0]);S.append(i)
                r.append(vm[key])
            F.append(r)
        V=np.array(V);U=np.array(U);S=np.array(S);f=tri(F);n0=np.zeros_like(s.V);c=np.cross(V[f[:,1]]-V[f[:,0]],V[f[:,2]]-V[f[:,0]])
        for k in range(3):np.add.at(n0,S[f[:,k]],c)
        n0/=np.maximum(np.linalg.norm(n0,axis=1,keepdims=True),1e-9);return V,f,U,S,n0[S]
    # cross-section ring of the body: plane through c with normal n; swept with a profile [(out,along)...]
    def ring(s,c,n,prof,mat,sel=None,seg=56,inflate=0,wfun=None,smooth=5,band=.022,src=None,power=1,lift=None):
        n=np.asarray(n,float);n/=np.linalg.norm(n);a=np.cross(n,[0,0,1.]);a=a if np.linalg.norm(a)>.2 else np.cross(n,[0,1.,0]);a/=np.linalg.norm(a);b=np.cross(n,a)
        P=s.V[s.body] if src is None else src;ww=W0[s.body] if src is None else None;d=(P-c)@n;m=np.abs(d)<band
        if sel is not None:m&=sel(P,ww)
        q=P[m]-c;x,y=q@a,q@b;cx=0;an=np.arctan2(y,x);r=np.hypot(x,y);t=np.linspace(-np.pi,np.pi,seg,endpoint=False);R=np.zeros(seg)
        for i,u in enumerate(t):
            e=np.abs((an-u+np.pi)%(2*np.pi)-np.pi);k=e<.22;R[i]=np.percentile(r[k],88) if k.sum()>2 else np.nan
        ok=~np.isnan(R);R=np.interp(t,t[ok],R[ok],period=2*np.pi)
        for _ in range(smooth):R=(np.roll(R,1)+2*R+np.roll(R,-1))/4
        R+=inflate;V=[];U=[]
        for k,(o,al) in enumerate(prof):
            for i,u in enumerate(t):
                rr=R[i]+(o(u) if callable(o) else o);h=al(u) if callable(al) else al;V.append(c+a*np.cos(u)*rr+b*np.sin(u)*rr+n*h);U.append([i/seg*8,k/len(prof)])
        V=np.array(V);F=[];m=len(prof)
        for k in range(m):
            for i in range(seg):
                p0,p1=k*seg+i,k*seg+(i+1)%seg;q0,q1=((k+1)%m)*seg+i,((k+1)%m)*seg+(i+1)%seg;F+=[[p0,q0,p1],[p1,q0,q1]]
        F=np.array(F);nn=normals(V,F);out=V-(c+n*((V-c)@n)[:,None]);
        if (nn*out).sum()<0:F=F[:,::-1]
        return Part(V,F,s.weights_at(V) if wfun is None else wfun(V),np.array(U),mat)
def rigid(b,n):w=np.zeros((n,len(BONES)));w[:,BONES.index(b)]=1;return w
def box_smooth(v,f,it=2,l=.5,fix=None):
    n=len(v);A=np.zeros((n,3));C=np.zeros(n);E=np.unique(np.sort(np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0)
    # weld by position so seams stay closed
    k=np.round(v,5);_,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();m=inv.max()+1
    for _ in range(it):
        P=np.zeros((m,3));c=np.zeros(m);np.add.at(P,inv,v);np.add.at(c,inv,1);P/=c[:,None];S=np.zeros((m,3));c=np.zeros(m)
        a,b=inv[E[:,0]],inv[E[:,1]];q=a!=b;a,b=a[q],b[q];np.add.at(S,a,P[b]);np.add.at(S,b,P[a]);np.add.at(c,a,1);np.add.at(c,b,1);N=P*(1-l)+l*S/np.maximum(c,1)[:,None]
        nv=N[inv];v=nv if fix is None else np.where(fix[:,None],v,nv)
    return v
def subdiv(v,f,uv,w):
    e={};V=list(v);U=list(uv);Wt=list(w);F=[]
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in e:e[k]=len(V);V.append((v[a]+v[b])/2);U.append((uv[a]+uv[b])/2);Wt.append((w[a]+w[b])/2)
        return e[k]
    for a,b,c in f:
        x,y,z=mid(a,b),mid(b,c),mid(c,a);F+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    return np.array(V),np.array(F),np.array(U),np.array(Wt)
def weldnormals(v,f):
    k=np.round(v,5);u,inv=np.unique(k,axis=0,return_inverse=True);inv=inv.ravel();n=normals(u,inv[f]);return n[inv]
# ---- skin painting: rasterise object-space position into UV space, then paint in 3D
def raster(uv,f,attr,N):
    out=np.zeros((N,N,attr.shape[1]),np.float32);mask=np.zeros((N,N),bool);P=uv*[N,N];P[:,1]=N-P[:,1]
    for t in f:
        p=P[t];x0,y0=np.floor(p.min(0)).astype(int)-1;x1,y1=np.ceil(p.max(0)).astype(int)+1;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,N),min(y1,N)
        if x1<=x0 or y1<=y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9:continue
        b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d;c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d;a=1-b-c;m=(a>=-.02)&(b>=-.02)&(c>=-.02)
        if not m.any():continue
        q=a[m][:,None]*attr[t[0]]+b[m][:,None]*attr[t[1]]+c[m][:,None]*attr[t[2]];ys,xs=Y[m].astype(int),X[m].astype(int);out[ys,xs]=q;mask[ys,xs]=True
    return out,mask
def dilate(img,mask,it=10):
    for _ in range(it):
        acc=np.zeros_like(img);c=np.zeros(mask.shape)
        for dy,dx in((0,1),(1,0),(0,-1),(-1,0),(1,1),(-1,-1),(1,-1),(-1,1)):
            m=np.roll(mask,(dy,dx),(0,1));acc+=np.roll(img,(dy,dx),(0,1))*m[...,None];c+=m
        n=(~mask)&(c>0);img[n]=acc[n]/c[n][:,None];mask=mask|n
    return img
