from scipy.ndimage import gaussian_filter
import sys,io;from human import *;from glb import GLB;import bpy;from mathutils.bvhtree import BVHTree;from mathutils import Vector
M='macrodetails/';OUT='../assets_src/models/';os.makedirs(OUT,exist_ok=True)
SM=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
def tube(P,R,mat,w,seg=8,fz=1.,cap=True,sub=6):
    P=np.array(P,float);R=np.array(R,float);t=np.linspace(0,len(P)-1,(len(P)-1)*sub+1);from scipy.interpolate import CubicSpline
    C=CubicSpline(np.arange(len(P)),P)(t) if len(P)>2 else np.array([P[0]+(P[1]-P[0])*u for u in t]);r=np.interp(t,np.arange(len(P)),R);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);up=np.array([0.,0,1]) if abs(T[0][2])<.9 else np.array([1.,0,0]);V=[];U=[]
    for i in range(len(C)):
        a=np.cross(T[i],up);a/=np.linalg.norm(a);b=np.cross(a,T[i]);up=b
        for j in range(seg):u=j/seg*2*np.pi;V.append(C[i]+a*np.cos(u)*r[i]+b*np.sin(u)*r[i]*fz);U.append([j/seg,i/sub])
    V=np.array(V);F=[]
    for i in range(len(C)-1):
        for j in range(seg):a,b=i*seg+j,i*seg+(j+1)%seg;F+=[[a,b,a+seg],[b,b+seg,a+seg]]
    if cap:
        n=len(V);V=np.vstack([V,C[0],C[-1]]);U+=[[0,0],[0,0]]
        for j in range(seg):F+=[[n,(j+1)%seg,j],[n+1,(len(C)-1)*seg+j,(len(C)-1)*seg+(j+1)%seg]]
    F=np.array(F);
    nn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);ce=V[F].mean(1);i=np.argmin(((ce[:,None]-C[None])**2).sum(2),1)
    if (nn*(ce-C[i])).sum()<0:F=F[:,::-1]
    return Part(V,F,w(V) if callable(w) else rigid(w,len(V)),np.array(U),mat)
def ball(c,r,mat,b,s=(1,1,1),n=12):
    V=[];U=[];m=n//2+1
    for i in range(m+1):
        for j in range(n):a=np.pi*i/m;t=2*np.pi*j/n;V.append([np.sin(a)*np.cos(t)*s[0]*r+c[0],np.cos(a)*s[1]*r+c[1],np.sin(a)*np.sin(t)*s[2]*r+c[2]]);U.append([j/n,i/m])
    F=[]
    for i in range(m):
        for j in range(n):a,b2=i*n+j,i*n+(j+1)%n;F+=[[a,b2,a+n],[b2,b2+n,a+n]]
    return Part(V,np.array(F),rigid(b,len(V)) if isinstance(b,str) else b(np.array(V)),np.array(U),mat)
def lathe(prof,mat,b,seg=28,c=(0,0,0)):
    V=[];U=[];
    for k,(r,y) in enumerate(prof):
        for j in range(seg):t=2*np.pi*j/seg;V.append([c[0]+np.sin(t)*r,c[1]+y,c[2]+np.cos(t)*r]);U.append([j/seg*4,k/len(prof)])
    F=[]
    for k in range(len(prof)-1):
        for j in range(seg):a,d=k*seg+j,k*seg+(j+1)%seg;F+=[[a,d,a+seg],[d,d+seg,a+seg]]
    return Part(V,np.array(F),rigid(b,len(V)),np.array(U),mat)
def shell(h,g,fn,off,mat,sub=1,smooth=1,uvs=None,sel=None,refold=None):
    v,f,uv,src,n=h.group(g,sel);w=W0[src];
    for _ in range(sub):v,f,uv,w=subdiv(v,f,uv,w)
    if smooth:v=box_smooth(v,f,smooth)
    n=weldnormals(v,f);v=v+n*np.asarray(off(v,n)).reshape(-1,1)
    if refold is not None:v=refold(v,n)
    ang=np.arctan2(v[:,0],v[:,2]);U=np.stack([ang*2.2,v[:,1]*5],1) if uvs is None else uvs(v)
    return Part(v,f,w,U,mat)
def even_hem(D,y0,reach):
    """the cloth is cut out of the body mesh along its triangles, which leaves teeth: pull the lower rim to one level line and smooth it round the leg"""
    from collections import Counter,defaultdict
    E=Counter();
    for a,b,c in D.f:
        for e in((a,b),(b,c),(c,a)):E[tuple(sorted(e))]+=1
    key={};rep=np.arange(len(D.v)) # seams: points in the same place count as one
    for i,p in enumerate(np.round(D.v,5)):rep[i]=key.setdefault(tuple(p),i)
    E=Counter()
    for a,b,c in rep[D.f]:
        for e in((a,b),(b,c),(c,a)):E[tuple(sorted(e))]+=1
    nb=defaultdict(set)
    for (a,b),n in E.items():
        if n==1 and max(D.v[a,1],D.v[b,1])<y0+reach:nb[a].add(b);nb[b].add(a)
    R=list(nb);print('hem rim',len(R))
    for _ in range(14):
        q={i:np.mean([D.v[j] for j in nb[i]],0) for i in R}
        for i in R:D.v[i]=D.v[i]*.45+q[i]*.55
    lo=np.mean([D.v[i][1] for i in R]) if R else 0;a={i:np.arctan2(D.v[i][2],D.v[i][0]-np.sign(D.v[i][0])*.10) for i in R}
    for i in R:D.v[i][1]=min(lo,y0+.03)+.010*np.sin(a[i]*3+1)
    # rows just above the rim give way so that no cloth folds over it
    rim=np.array([D.v[i] for i in R]);T=cKDTree(rim[:,[0,2]]) if len(R) else None
    if T is not None:
        m=np.where((D.v[:,1]<rim[:,1].mean()+.05)&~np.isin(rep,R))[0];D.v[m,1]=np.maximum(D.v[m,1],rim[:,1].mean()+.012+.6*np.maximum(D.v[m,1]-rim[:,1].mean(),0))
    D.v[:]=D.v[rep]
def bake_ao(P,rays=40,dist=.35):
    v=np.vstack([p.v for p in P]);f=[];o=0
    for p in P:f.append(p.f+o);o+=len(p.v)
    f=np.vstack(f);t=BVHTree.FromPolygons(v.tolist(),f.tolist());rng=np.random.default_rng(3);d=rng.normal(size=(rays,3));d/=np.linalg.norm(d,axis=1,keepdims=True);R=[]
    for p in P:
        n=weldnormals(p.v,p.f);a=np.ones(len(p.v))
        for i in range(len(p.v)):
            q=p.v[i]+n[i]*.004;h=0;c=0
            for r in d:
                k=r@n[i]
                if k<0:r=-r;k=-k
                c+=k
                if t.ray_cast(Vector(q),Vector(r),dist)[0] is not None:h+=k
            a[i]=1-h/c
        R.append(a)
    return R
def paint_skin(h,tone,o,N=1024):
    v,f,uv,src,n=h.group('body');eye=h.V[np.unique([a for q in BASE[2]['helper-l-eye'] for a,_ in q])].mean(0);te=h.V[np.unique([a for q in BASE[2]['helper-upper-teeth'] for a,_ in q])];mouth=te.mean(0);mouth[1]=te[:,1].min()+.004
    ao=o['ao'][0];at=np.hstack([v,n,ao[:,None],W0[src][:,[BONES.index(b) for b in('head','hand.L','hand.R','foot.L','foot.R')]]]);img,mask=raster(uv,f,at,N);p=img[...,:3];nz=img[...,3:6];A=img[...,6];head=img[...,7]
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2];base=np.array(tone)/255.;c=np.ones((N,N,3))*base;n1=fbm(p,14,4,1);n2=fbm(p,120,3,5);n3=noise(p,900,9)
    c*=(.86+.22*n1+.10*n2)[...,None];c*=np.array([1,.985,.97])**((n2-.5)*6)[...,None]
    g=lambda cx,cy,r:np.exp(-(((x-cx)**2+(y-cy)**2)/r**2))*(z>.05)*head
    red=g(.042,eye[1]-.038,.022)*.55+g(0,eye[1]-.036,.014)*.8+(x>.072)*head*(z<.09)*.7;red+=np.clip(img[...,8]+img[...,9],0,1)*.18
    c*=1+red[...,None]*np.array([.16,-.05,-.08])
    dark=g(.031,eye[1]-.004,.019)*.20+g(.031,eye[1]+.006,.013)*.12;c*=(1-dark)[...,None]
    # lips
    mz=(z>mouth[2]-.004)*head;lw=.0255;ly=y-(mouth[1]);prof=np.sqrt(np.clip(1-(x/lw)**2,0,1));up=.0085*prof*(1-.25*np.exp(-(x/.005)**2));lo=.0105*prof;L=np.where(ly>0,SM(up*1.15+1e-5,up*.75,ly),SM(lo*1.15+1e-5,lo*.75,-ly))*mz*(x<lw);c=c*(1-L[...,None]*.75)+L[...,None]*.75*base*np.array(o.get('lip',[.98,.74,.70]));c*=(1-.55*np.exp(-(ly/.0014)**2)*(x<lw)*mz)[...,None]
    # brows, lash line
    by=eye[1]+.0205+.006*np.sin(np.clip((x-.012)/.05,0,1)*2.6);bw=.0052*SM(.006,.018,x)*SM(.062,.036,x);st=noise(np.stack([x*1.0+y*.9,y*.25,z],-1),1500,3);B=SM(bw*1.35+1e-6,bw*.4,np.abs(y-by))*(z>.05)*head*(bw>1e-4)*(.62+.38*st)*o.get('brow',1);
    er=np.hypot((x-eye[0]-.0005)/1.30,(y-eye[1])/.76);K=SM(.0175,.0115,er)*SM(.0085,.0112,er)*(z>.09)*head*o.get('kajal',.22)
    # stubble / moustache / beard shadow
    jaw=SM(eye[1]-.040,eye[1]-.062,y)*SM(eye[1]-.135,eye[1]-.110,y)*(z>.015)*head*(1-L);hs=noise(p,1700,11);stb=jaw*(.45+.55*(hs>.52))*o.get('stubble',.4)
    H=np.clip(B+K+stb,0,1)[...,None];hc=np.array(o.get('hair',[24,17,14]))/255.;c=c*(1-H)+hc*H
    scal=SM(-.004,.008,scalp(h,p))*head;c=c*(1-.8*scal[...,None])+hc*.8*scal[...,None]
    c*=(.42+.58*np.clip(A,0,1)**.8)[...,None]
    if o.get('tilak'):t=(np.abs(p[...,0])<.0022)*(y>eye[1]+.028)*(y<eye[1]+.062)*(z>.1)*head;c=c*(1-t[...,None]*.85)+t[...,None]*.85*np.array([.45,.07,.04])
    if o.get('bindi'):t=SM(.0052,.004,np.hypot(x,y-eye[1]-.027))*(z>.1)*head;c=c*(1-t[...,None])+t[...,None]*np.array([.62,.06,.05])
    if o.get('ash'):
        for k in range(3):t=SM(.0026,.0014,np.abs(y-eye[1]-.036-k*.0085))*(x<.03)*(z>.1)*head*(.6+.4*n2);c=c*(1-t[...,None]*.7)+t[...,None]*.7*np.array([.82,.8,.76])
    # normal map: pores and fine creases
    hgt=n3*.35+noise(p,420,4)*.5+n2*.5+L*.5*noise(np.stack([x*1.,y*.12,z*.1],-1),1800,7);hgt=gaussian_filter(np.float32(hgt),.7);dx=(np.roll(hgt,1,1)-np.roll(hgt,-1,1))*.55;dy=(np.roll(hgt,-1,0)-np.roll(hgt,1,0))*.55;nm=np.stack([dx,dy,np.ones_like(dx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);nm=dilate(nm,mask.copy(),6)
    c=dilate(np.clip(c,0,1),mask.copy(),14)
    def j(a,q=90):b=io.BytesIO();Image.fromarray(np.uint8(np.clip(a,0,1)*255)).save(b,'JPEG',quality=q);return b.getvalue()
    return j(c),j(nm*.5+.5,86),eye,mouth
def scalp(h,p):
    e=h.J['head'];ey=h.eye[1];x=np.abs(p[...,0]);y=p[...,1];z=p[...,2]
    line=np.interp(z,[-.06,.0,.035,.06,.085,.11,.14,.18],np.array([-.095,-.085,-.018,.012,.008,.048,.062,.064]))+ey
    ear=np.hypot((z-.045)/.030,(y-(ey-.012))/.040)
    f=(y-line)*.8;f=np.where(x>.060,np.minimum(f,(ear-1)*.03),f);return f
def outfit(h,o):
    P=[];T=['spine1','spine2','chest','hips'];ti=[BONES.index(b) for b in T];armi=[BONES.index(f'{b}.{s}') for s in 'LR' for b in('uarm','farm','hand','fing1','fing2','thumb')];tor=lambda P_,w:(w[:,armi].sum(1)<.35)
    kn=h.J['shin.L'][1];ws=h.J['hips'][1]+.075
    def foldleg(v,n):
        s=np.sign(v[:,0]+1e-9);cx=s*np.interp(v[:,1],[kn,ws],[abs(h.J['shin.L'][0]),abs(h.J['thigh.L'][0])]);a=np.arctan2(v[:,0]-cx,v[:,2]);k=SM(ws,kn,v[:,1]);amp=.004+.011*k;return v+n*(amp*np.sin(a*9+noise(v,9)*5+v[:,1]*6))[:,None]
    if not o.get('female') or o.get('kach'):
        hem=kn-o.get('hem',.03);D=shell(h,'helper-tights',None,lambda v,n:.012+.040*SM(ws,hem,v[:,1])*(1+.25*noise(v,7)),'dhoti',1,3,sel=lambda c,q:(c[:,1]>hem)&(c[:,1]<ws+.02)&(np.abs(c[:,0])<.30),refold=foldleg);even_hem(D,hem,.10);P.append(D)
        zf=lambda y:np.array([D.v[(np.abs(D.v[:,0])<.075)&(np.abs(D.v[:,1]-q)<.035),2].max() if ((np.abs(D.v[:,0])<.075)&(np.abs(D.v[:,1]-q)<.035)).any() else .1 for q in y])
        ny,nx=22,25;ys=np.linspace(ws-.045,hem-.05,ny);z0=zf(np.maximum(ys,kn+.05));z0=np.maximum.accumulate(np.convolve(np.pad(z0,3,'edge'),np.ones(7)/7,'valid'))[:ny];V=[];U=[];
        for i,y in enumerate(ys):
            k=i/(ny-1)
            for j in range(nx):t=j/(nx-1)*2-1;V.append([t*(.030+.050*k),y-.05*k*(1-abs(t)),z0[i]+.012+.013*np.sin(j*np.pi/2)*(.35+.65*k)-.02*t*t]);U.append([j/nx*2,i/ny*3])
        V=np.array(V);F=[]
        for i in range(ny-1):
            for j in range(nx-1):a=i*nx+j;F+=[[a,a+nx,a+1],[a+1,a+nx,a+nx+1]]
        w=np.zeros((len(V),len(BONES)));k=SM(ws,kn,V[:,1])*.42;w[:,0]=1-2*k;w[:,BONES.index('thigh.L')]=k;w[:,BONES.index('thigh.R')]=k;P.append(Part(V,np.array(F),w,np.array(U),'dhoti'))
        # the back fold: one length of the cloth is drawn between the legs and tucked in behind
        zb=np.array([D.v[(np.abs(np.abs(D.v[:,0])-.07)<.06)&(np.abs(D.v[:,1]-q)<.04),2].min() for q in np.maximum(ys,kn+.06)]);zb=np.convolve(np.pad(zb,3,'edge'),np.ones(7)/7,'valid')[:ny];V=[];U=[]
        for i,y in enumerate(ys):
            k=i/(ny-1)
            for j in range(nx):t=j/(nx-1)*2-1;V.append([t*(.055+.060*k),y-.03*k*(1-abs(t)),zb[i]-.006-.009*np.sin(j*np.pi/2)*(.35+.65*k)+.030*t*t]);U.append([j/nx*2,i/ny*3])
        V=np.array(V);F=[]
        for i in range(ny-1):
            for j in range(nx-1):a=i*nx+j;F+=[[a,a+1,a+nx],[a+1,a+nx+1,a+nx]]
        w=np.zeros((len(V),len(BONES)));k=SM(ws,kn,V[:,1])*.42;w[:,0]=1-2*k;w[:,BONES.index('thigh.L')]=k;w[:,BONES.index('thigh.R')]=k;P.append(Part(V,np.array(F),w,np.array(U),'dhoti'))
        edge=lambda:None
        hi=h.V[h.body];P.append(h.ring([0,ws-.012,-.01],[0,1,.10],[(.002,-.060),(lambda u:.026+.003*np.sin(u*7),-.054)]+[(lambda u,k=k:.034+.0055*(1 if k%2 else -1)+.004*np.sin(u*5+k*1.7),lambda u,k=k:-.044+k*.0098+.004*np.sin(u*3+k*.8)) for k in range(9)]+[(.016,.044),(-.006,.050)],'sash',tor,96,.0))
        P.append(tube([[-.105,ws-.03,h.belly+.03],[-.125,ws-.13,h.belly+.055],[-.135,ws-.27,h.belly+.06],[-.14,ws-.42,h.belly+.06]],[.018,.036,.045,.05],'sash',h.weights_at,10,.28))
        P.append(h.ring([0,ws+.026,-.012],[0,1,.10],[(-.004,-.009),(.005,-.007),(.006,.007),(-.004,.009)],'gold',tor,72,.022));P.append(ball([0,ws+.02,h.belly+.036],.020,'gold','spine1',(1,1,.5)))
    else:
        # sari: long pleated lower cloth, fitted blouse, pallu
        v,f,uv,src,n=h.group('helper-skirt');w=h.weights_at(v);tl,tr=BONES.index('thigh.L'),BONES.index('thigh.R')
        for _ in range(2):v,f,uv,w=subdiv(v,f,uv,w)
        v=box_smooth(v,f,4);n=weldnormals(v,f);a=np.arctan2(v[:,0],v[:,2]);k=SM(ws,.2,v[:,1]);v=v+n*(.008+k*(.012+.013*np.sin(a*15+noise(v,5)*3)*(1+.8*(np.abs(a)<.5))))[:,None];lk=np.zeros((len(v),len(BONES)));q=SM(ws,.55,v[:,1]);sL=SM(-.12,.12,v[:,0]);lk[:,0]=1-q*.8;lk[:,tl]=q*.8*sL;lk[:,tr]=q*.8*(1-sL);P.append(Part(v,f,lk,np.stack([a*2.4,v[:,1]*4],1),'dhoti'))
        P.append(shell(h,'helper-tights',None,lambda v,n:.006+0*v[:,0],'blouse',1,2,sel=lambda c,q:(c[:,1]>h.J['chest'][1]+.05)&(c[:,1]<h.J['neck'][1]-.05)&(np.abs(c[:,0])<.235)))
        P.append(h.ring([0,ws+.01,-.01],[0,1,.1],[(.0,-.014),(.009,-.011),(.010,.011),(.0,.014)],'gold',tor,72,.016))
        c=np.array([.0,1.24,.0])*[1,h.H/1.78,1];nr=np.array([.44,-.27,.0]);P.append(h.ring(c,nr,[(.004,-.055),(lambda u:.014+.004*np.sin(u*9),-.05),(lambda u:.017+.004*np.sin(u*7+1),0),(lambda u:.014+.004*np.sin(u*9),.05),(.004,.055)],'pallu',tor,72,.012))
        sh=h.J['uarm.L'];P.append(tube([[.105,h.J['neck'][1]-.055,-.075],[.10,1.25*h.H/1.78,-.135],[.09,.98*h.H/1.78,-.165],[.08,.72*h.H/1.78,-.185]],[.05,.085,.10,.11],'pallu',lambda V:np.array([[0]*len(BONES)]*len(V))+np.eye(len(BONES))[3]*(SM(.8,1.3,V[:,1])[:,None])+np.eye(len(BONES))[0]*(1-SM(.8,1.3,V[:,1]))[:,None],12,.12))
    if o.get('kach'):   # a long cloth drawn between the legs, taken over the left shoulder and tied at the waist, the ends falling at the side
        P.append(shell(h,'helper-tights',None,lambda v,n:.006+0*v[:,0],'blouse',1,2,sel=lambda c,q:(c[:,1]>h.J['chest'][1]+.03)&(c[:,1]<h.J['neck'][1]-.05)&(np.abs(c[:,0])<.20)))
        c=np.array([.0,1.23,.0])*[1,h.H/1.78,1];wd=.092;P.append(h.ring(c,np.array([.46,-.25,.0]),[(.004,-wd-.006),(lambda u:.013+.004*np.sin(u*9),-wd)]+[(lambda u,k=k:.017+.0055*(1 if k%2 else -1)+.003*np.sin(u*6+k),-wd+(k+1)*2*wd/12) for k in range(11)]+[(lambda u:.013+.004*np.sin(u*9),wd),(.004,wd+.006)],'pallu',tor,84,.010))
        fz=h.belly;P.append(tube([[.10,ws+.01,fz+.028],[.125,ws-.12,fz+.05],[.135,ws-.30,fz+.055],[.14,ws-.50,fz+.05]],[.020,.045,.055,.060],'pallu',h.weights_at,12,.26))
        P.append(tube([[.105,h.J['neck'][1]-.055,-.075],[.10,1.25*h.H/1.78,-.135],[.09,1.0*h.H/1.78,-.150]],[.045,.075,.085],'pallu','chest',12,.12))
    # upper cloth across the chest
    if o.get('shawl'):
        P.append(h.ring([0,1.25*h.H/1.78,0],[.43,-.29,.0],[(.004,-.05),(lambda u:.013+.004*np.sin(u*9),-.046),(lambda u:.017+.004*np.sin(u*7+1),0),(lambda u:.013+.004*np.sin(u*9),.046),(.004,.05)],'shawl',tor,72,.008))
        P.append(tube([[.115,h.J['neck'][1]-.045,-.07],[.125,1.28*h.H/1.78,-.135],[.13,1.02*h.H/1.78,-.15]],[.045,.07,.07],'shawl','chest',12,.14))
    if o.get('baldric'):
        P.append(h.ring([0,1.24*h.H/1.78,0],[-.43,-.29,.0],[(-.003,-.022),(.004,-.020),(.004,.020),(-.003,.022)],'leather',tor,96,.019 if o.get('vest') else .003,smooth=3));P.append(ball([-.02,1.27*h.H/1.78,h.chestz+(.028 if o.get('vest') else .012)],.022,'gold','chest',(1,1,.45)))
    if o.get('vest'):
        ny=h.J['neck'][1];P.append(shell(h,'helper-tights',None,lambda v,n:.013+.010*SM(1.1,.9,v[:,1]),'quilt',1,2,sel=(lambda c,q:(c[:,1]>ws-.10)&(c[:,1]<ny-.05)&(np.abs(c[:,0])<.235)) if o.get('crown') else lambda c,q:(c[:,1]>ws-.10)&(c[:,1]<ny-.045)&(np.abs(c[:,0])<np.interp(c[:,1],[1.3,1.40,1.5],[.26,.25,.215])),uvs=lambda v:np.stack([np.arctan2(v[:,0],v[:,2])*2.6,v[:,1]*9],1)))
        if not o.get('crown'):P.append(h.ring([0,ny-.045,-.005],[0,1,.45],[(.0,-.014),(.012,-.010),(.013,.010),(.0,.014)],'leather',lambda P_,w:(w[:,armi].sum(1)<.05)&(w[:,5]<.3),64,.012))
        for s in 'LR':
            a=h.J['uarm.'+s];b=h.J['farm.'+s];d=(b-a);i=BONES.index('uarm.'+s);P.append(h.ring(a+d*.20,d,[(-.004,-.07),(.006,-.06),(.009,-.01),(.012,.045),(.015,.072),(.011,.078),(.0,.070)],'quilt',lambda P_,w,i=i:w[:,i]>.3,36,.012,wfun=lambda V,s=s:rigid('uarm.'+s,len(V)),band=.03))
    if o.get('bracer'):  # broad worked metal on the forearms and shoulders
        for s in 'LR':
            a=h.J['farm.'+s];d=h.J['hand.'+s]-a;i=BONES.index('farm.'+s);P.append(h.ring(a+d*.60,d,[(.0,-.085),(.007,-.080),(.011,-.070),(.008,-.055),(.010,-.02),(.008,.0),(.010,.03),(.008,.055),(.012,.066),(.007,.076),(.0,.080)],'gold',lambda P_,w,i=i:w[:,i]>.45,36,.004,wfun=lambda V,s=s:rigid('farm.'+s,len(V)),band=.03))
            a=h.J['uarm.'+s];d=h.J['farm.'+s]-a;i=BONES.index('uarm.'+s);P.append(h.ring(a+d*.24,d,[(.0,-.062),(.010,-.056),(.016,-.046),(.013,-.030),(.017,-.018),(.014,.0),(.018,.014),(.015,.030),(.020,.044),(.012,.054),(.002,.058)],'gold',lambda P_,w,i=i:w[:,i]>.35,40,.022,wfun=lambda V,s=s:rigid('uarm.'+s,len(V)),band=.03))
        P.append(h.ring([0,ws+.030,-.012],[0,1,.10],[(-.002,-.030),(.016,-.026),(.020,-.018),(.016,-.008),(.019,.0),(.016,.010),(.020,.020),(.014,.028),(.0,.032)],'gold',tor,84,.024));P.append(ball([0,ws+.026,h.belly+.052],.036,'gold','spine1',(1,1.15,.45)))
    # jewellery
    ny=h.J['neck'][1]
    if o.get('jewel',1):
        if not o.get('crown'):P.append(h.ring([0,ny-.030,.0],[0,1,.50],[(.0,-.005),(.006,-.003),(.006,.003),(.0,.005)],'gold',lambda P_,w:(w[:,armi].sum(1)<.05)&(w[:,[BONES.index('clav.L'),BONES.index('clav.R')]].sum(1)<.6)&(w[:,5]<.3),56,.003))
        # bead string lying on the chest
        q=h.V[h.body];top=np.array([.075,ny-.03,.0]);
        for k in range(45):
            t=k/44*2-1;x=t*.085;y=ny-.035-.115*(1-t*t)*o.get('neck',1);m=(np.abs(q[:,0]-x)<.018)&(np.abs(q[:,1]-y)<.02);z=q[m,2].max() if m.any() else .1;P.append(ball([x,y,z+(.026 if o.get('crown') else .006)],(.0068 if k!=22 else .018)*(1.25 if o.get('crown') else 1),'gold',h.weights_at,(1,1,.8),8))
        for s in 'LR':
            for b,c,t,r in(('uarm','farm',.52,.007),('farm','hand',.86,.005)):
                a=h.J[f'{b}.{s}'];d=h.J[f'{c}.{s}']-a;i=BONES.index(f'{b}.{s}');P.append(h.ring(a+d*t,d,[(.0,-.011),(r,-.008),(r+.002,0),(r,.008),(.0,.011)],'gold',lambda P_,w,i=i:w[:,i]>.6,32,.002,wfun=lambda V,b=b,s=s:rigid(f'{b}.{s}',len(V)),band=.02))
            e=h.eye;sg=1 if s=='L' else -1;P.append(ball([sg*h.ear,e[1]-.046,.043],.0105,'gold','head',(.7,1.25,1),10))
    # sandals
    for s in 'LR':
        i=[BONES.index('foot.'+s),BONES.index('toe.'+s)];q=h.V[h.body][W0[h.body][:,i].sum(1)>.6];q=q[q[:,1]<.05];hl=ConvexHull(q[:,[0,2]]);c=q[:,[0,2]].mean(0);ou=c+(q[hl.vertices][:,[0,2]]-c)*1.05;m=len(ou);V=np.vstack([np.c_[ou[:,0],np.full(m,.004),ou[:,1]],np.c_[ou[:,0],np.full(m,-.014),ou[:,1]],[[c[0],.004,c[1]],[c[0],-.014,c[1]]]]);F=[]
        for a in range(m):b=(a+1)%m;F+=[[a,b,m+a],[b,m+b,m+a],[2*m,b,a],[2*m+1,m+a,m+b]]
        F=np.array(F);nn=np.cross(V[F[0,1]]-V[F[0,0]],V[F[0,2]]-V[F[0,0]]);F=F if nn@(V[F[0]].mean(0)-V.mean(0))>0 else F[:,::-1];w=np.zeros((len(V),len(BONES)));k=SM(h.J['toe.'+s][2]-.02,h.J['toe.'+s][2]+.02,V[:,2]);w[:,i[0]]=1-k;w[:,i[1]]=k;P.append(Part(V,F,w,np.zeros((len(V),2)),'leather'))
        j=h.J['toe.'+s];P.append(h.ring(np.array([j[0],.035,j[2]-.035]),[0,.35,1],[(.0,-.012),(.004,-.010),(.004,.010),(.0,.012)],'leather',lambda P_,w,i=i:w[:,i].sum(1)>.6,28,.001,wfun=lambda V,s=s:rigid('foot.'+s,len(V)),band=.02))
    # hair
    bald=o.get('bald')
    v,f,uv,src,n=h.group('body',lambda c,q:(scalp(h,c)>-.006)&(c[:,1]>h.J['neck'][1]+.02));w=W0[src]
    if len(v) and not bald:
        for _ in range(2):v,f,uv,w=subdiv(v,f,uv,w)
        v=box_smooth(v,f,2);n=weldnormals(v,f);d=SM(-.004,.022,scalp(h,v));fl=np.stack([v[:,0]*1.0,v[:,1]*.10,v[:,2]*.06],1);st=noise(fl,900,3)*.6+noise(fl,380,8)*.4;v=v+n*(-.0015+d*(o.get('hairt',.013)+.0055*st))[:,None];P.append(Part(v,f,w,np.stack([v[:,0]*8,v[:,1]*3],1),'hair'))
    top=h.V[h.body][:,1].max()
    if o.get('bun')=='top':b=ball([0,top+.028,.012],.044,'hair','head',(1,.86,1),24);n=b.v-[0,top+.028,.012];b.v+=n*.12*(noise(np.stack([np.arctan2(n[:,0],n[:,2])*.02,n[:,1],n[:,2]*0],1),900,2)-.5)[:,None]*2;P.append(b);P.append(lathe([(.024,-.006),(.031,-.004),(.031,.004),(.024,.006)],'gold','head',24,(0,top-.002,.012)))
    if o.get('bun')=='low_m':P.append(ball([0,h.eye[1]-.02,-.082],.040,'hair','head',(1.1,1.15,.8),20))
    if o.get('bun')=='low':
        b=ball([0,h.eye[1]-.012,-.078],.050,'hair','head',(1.12,1,.85),24);P.append(b)
        for k in range(22):a=k/22*2*np.pi;P.append(ball([np.cos(a)*.054,h.eye[1]-.012+np.sin(a)*.048,-.075],.0095,'flower','head',(1,1,1),7))
    if o.get('turban'):
        y=h.eye[1];hd=lambda P_,w:(w[:,5]>.6)&(P_[:,1]>y+.03);S=h.V[h.body]
        for k,(dy,tx,tz,r,inf) in enumerate([(.062,.34,.16,.021,.012),(.066,.30,-.20,.021,.017),(.088,.16,.10,.020,.014),(.106,-.05,-.12,.018,.004)]):
            pr=[(lambda u,q=q,r=r,k=k:np.sin(q)*r*(1+.10*np.sin(u*6+k*2+q)),np.cos(q)*r*1.25) for q in np.linspace(0,2*np.pi,9)[:-1]];P.append(h.ring([0,y+dy,.040],[tz,1,tx],pr,'turban',hd,56,inf,wfun=lambda V:rigid('head',len(V)),band=.02))
        P.append(ball([0,y+.108,.035],.078,'turban','head',(1.0,.55,1.08),20));P.append(tube([[-.05,y+.06,-.06],[-.06,y-.02,-.085],[-.055,y-.13,-.095],[-.05,y-.23,-.10]],[.024,.034,.030,.036],'turban','head',10,.32))
    if o.get('crown'):   # a low jewelled royal cap with a band; its form follows Kakatiya-period sculpture in general, not a portrait
        y=h.eye[1];hd=lambda P_,w:(w[:,5]>.6)&(P_[:,1]>y+.03)
        P.append(h.ring([0,y+.070,.030],[0,1,-.10],[(.004,-.020),(.013,-.018),(.015,-.004),(.011,.0),(.015,.006),(.014,.022),(.003,.026)],'gold',hd,72,.006,wfun=lambda V:rigid('head',len(V)),band=.02))
        P.append(lathe([(.081,-.034),(.084,-.018),(.079,-.010),(.080,-.004),(.074,.008),(.075,.014),(.064,.026),(.065,.032),(.049,.042),(.050,.048),(.030,.055),(.030,.062),(.014,.070),(.013,.080),(.0,.086)],'gold','head',36,(0,y+.118,.006)))
        if o['crown']>1:P.append(lathe([(.079,.0),(.088,.012),(.090,.026),(.081,.034),(.084,.046),(.078,.058),(.081,.070),(.072,.082),(.074,.092),(.060,.106),(.061,.114),(.040,.126),(.040,.134),(.020,.146),(.018,.158),(.0,.166)],'gold','head',40,(0,y+.120,.004)))
        zf=h.V[h.body];m_=(np.abs(zf[:,0])<.01)&(np.abs(zf[:,1]-(y+.075))<.012);z0=zf[m_,2].max();P.append(ball([0,y+.098,z0+.012],.020,'gold','head',(1,1.5,.6),16));P.append(ball([0,y+.098,z0+.021],.009,'sash','head',(1,1.3,.8),12))
        for q in(-1,1):P.append(ball([q*.045,y+.092,z0-.006],.012,'gold','head',(1,1.3,.7),12))
    if o.get('wrap'):   # a plain cloth wound round the head, the knot and ends hanging behind; the hair knot stands free
        y=h.eye[1];hd=lambda P_,w:(w[:,5]>.6)&(P_[:,1]>y+.02);P.append(h.ring([0,y+.062,.030],[.05,1,.16],[(.003,-.030)]+[(lambda u,k=k:.013+.0045*(1 if k%2 else -1)+.003*np.sin(u*5+k*1.4),-.026+k*.0075) for k in range(8)]+[(.004,.034)],'turban',hd,72,.010,wfun=lambda V:rigid('head',len(V)),band=.02));P.append(ball([-.045,y+.045,-.092],.026,'turban','head',(1.1,1,.8),14));P.append(tube([[-.045,y+.04,-.10],[-.05,y-.05,-.115],[-.045,y-.16,-.112],[-.04,y-.27,-.12]],[.012,.030,.032,.036],'turban','head',10,.24))
    if o.get('mous'):
        m=h.mouth;q=h.V[h.body];zz=lambda x,y:q[(np.abs(q[:,0]-x)<.008)&(np.abs(q[:,1]-y)<.008)&(W0[h.body][:,5]>.5),2].max()
        for s in(1,-1):P.append(tube([[s*.002,m[1]+.0135,zz(0,m[1]+.0135)-.001],[s*.014,m[1]+.0125,zz(s*.014,m[1]+.0125)],[s*.027,m[1]+.006,zz(s*.027,m[1]+.006)],[s*.039,m[1]+.011,zz(s*.036,m[1]+.008)+.001]],[.0042,.0052,.0038,.0008],'hair','head',9,.75))
    if o.get('beard'):
        e=h.eye[1];mo=h.mouth
        def bsel(c,q):return (W0[[p[0][0] for p in q]][:,5]>.3)&(c[:,1]<e-.030-.03*SM(.055,.02,np.abs(c[:,0])))&(c[:,2]>.045)&(c[:,1]>e-.150)&~((np.abs(c[:,0])<.027)&(np.abs(c[:,1]-mo[1])<.0115))&(c[:,2]<.4)
        v,f,uv,src,n=h.group('body',bsel);w=W0[src]
        for _ in range(2):v,f,uv,w=subdiv(v,f,uv,w)
        n=weldnormals(v,f);E={};
        for t in f:
            for a,b in((0,1),(1,2),(2,0)):k=tuple(sorted((tuple(np.round(v[t[a]],5)),tuple(np.round(v[t[b]],5)))));E[k]=E.get(k,0)+1
        bd=np.array([p for k,c in E.items() if c==1 for p in k]);dd=cKDTree(bd).query(v)[0];k=SM(0,.018,dd);st=noise(np.stack([v[:,0],v[:,1]*.12,v[:,2]],1),700,3);L=o['beard'];v=v+n*(-.001+k*(.004+.007*st))[:,None]+np.array([0,-1,.25])*(k*L*SM(e-.07,e-.125,v[:,1])*(.7+.5*st))[:,None];P.append(Part(v,f,rigid('head',len(v)),np.stack([v[:,0]*8,v[:,1]*3],1),'hair'))
    # eyes
    for s in(1,-1):
        c=h.eye*[s,1,1];V=[];U=[];n1,n2=14,20;R=h.eyer
        for i in range(n1+1):
            for j in range(n2+1):a=i/n1*np.pi*.62;t=j/n2*2*np.pi;V.append(c+R*np.array([np.sin(a)*np.cos(t),np.sin(a)*np.sin(t),np.cos(a)]));r=a/(np.pi*.62)*.5;U.append([.5+r*np.cos(t),.5+r*np.sin(t)])
        F=[]
        for i in range(n1):
            for j in range(n2):a=i*(n2+1)+j;F+=[[a,a+n2+1,a+1],[a+1,a+n2+1,a+n2+2]]
        P.append(Part(np.array(V),np.array(F),rigid('head',len(V)),np.array(U),'eye'))
    return P
X='expression/units/caucasian/'
FACE={'open':{'mouth-open':.8},'wide':{'mouth-corner-puller':.8,'mouth-retraction':.35},'round':{'mouth-protusion':.9,'mouth-open':.22},'blink':{'eye-left-closure':1.,'eye-right-closure':1.},'frown':{'eyebrows-left-down':1.,'eyebrows-right-down':1.,'eye-left-slit':.45,'eye-right-slit':.45,'mouth-depression':.35},'brows':{'eyebrows-left-up':1.,'eyebrows-right-up':1.}}
def face(h):
    """expression offsets for every base vertex, in metres"""
    R={}
    for n,m in FACE.items():
        d=np.zeros_like(h.V)
        for t,w in m.items():i,q=target(X+t);d[i]+=q*w*h.k
        R[n]=d
    return R
def eyetex():
    N=256;y,x=np.mgrid[0:N,0:N];x=(x+.5)/N-.5;y=(y+.5)/N-.5;r=np.hypot(x,y);a=np.arctan2(y,x);c=np.ones((N,N,3))*[.83,.79,.74];v=noise(np.stack([a*3,r*20,0*r],-1),2);c*=(1-.10*(r[...,None]>.2)*np.array([.2,1,1])*v[...,None]);ir=.120;t=(r<ir)[...,None];fib=noise(np.stack([a*14,r*8,0*r],-1),1.5);iris=np.array([.20,.105,.05])*(.55+.9*fib)[...,None]*(1-.75*SM(ir*.75,ir,r))[...,None]*(1+.8*SM(.09,.05,r))[...,None];c=np.where(t,iris,c);c=np.where((r<.045)[...,None],.012,c);g=SM(.02,.008,np.hypot(x+.035,y+.035));c=c*(1-g[...,None])+g[...,None];c*=(1-.35*SM(.30,.5,r))[...,None];b=io.BytesIO();Image.fromarray(np.uint8(np.clip(c,0,1)*255)).save(b,'JPEG',quality=92);return b.getvalue()
DEF={'teeth':((.62,.56,.46),.35),'tongue':((.28,.07,.06),.5),'dhoti':((.62,.54,.40),.9),'sash':((.24,.030,.022),.85),'gold':((.83,.58,.22),.34,1),'leather':((.085,.042,.022),.6),'quilt':((.17,.095,.052),.92),'turban':((.32,.045,.028),.9),'shawl':((.45,.23,.05),.88),'hair':((.022,.016,.013),.55),'pallu':((.55,.30,.08),.85),'blouse':((.10,.22,.16),.85),'flower':((.9,.86,.75),.8)}
def build(name,mix,height,tone,o):
    h=Human(mix,height);q=h.V[h.body];ei=np.unique([a for p in BASE[2]['helper-l-eye'] for a,_ in p]);E=h.V[ei];h.eye=E.mean(0);h.eyer=(E[:,0].max()-E[:,0].min())/2*.985;h.eye[2]=E[:,2].max()-h.eyer;te=h.V[np.unique([a for p in BASE[2]['helper-upper-teeth'] for a,_ in p])];h.mouth=te.mean(0);h.mouth[1]=te[:,1].min()+.004
    hd=q[W0[h.body][:,5]>.6];h.ear=np.abs(hd[(np.abs(hd[:,1]-h.eye[1]+.035)<.012),0]).max()-.004;ws=h.J['hips'][1]+.09;m=(np.abs(q[:,0])<.03);h.belly=q[m&(np.abs(q[:,1]-ws)<.03),2].max();h.chestz=q[m&(np.abs(q[:,1]-1.27*height/1.78)<.03),2].max()
    P=outfit(h,o);v,f,uv,src,n=h.group('body');B=Part(v,f,W0[src],np.c_[uv[:,0],1-uv[:,1]],'skin');AL=[B]+P;B.src=src;FD=face(h)
    for g,c in(('helper-upper-teeth',0),('helper-lower-teeth',0),('helper-tongue',1)):
        tv,tf,tu,ts,_=h.group(g);T=Part(tv,tf,rigid('head',len(tv)),np.zeros((len(tv),2)),'tongue' if c else 'teeth');T.src=ts;AL.append(T)
    ao=bake_ao(AL,28);o['ao']=ao;img,nm,_,_=paint_skin(h,tone,o)
    # hide skin well under cloth: drop body faces fully covered
    G=GLB();mats={};mats['skin']=G.material('skin',(1,1,1),.62,map=G.image(img),nmap=G.image(nm),ns=.55);mats['eye']=G.material('eye',(1,1,1),.12,map=G.image(eyetex()))
    ro=G.node(name=name);nodes={};
    for b in BONES:
        p=PAR.get(b);t=h.J[b]-(h.J[p] if p else 0);nodes[b]=G.node(name=b.replace('.','_'),translation=[float(x) for x in t])
    for b in BONES:
        ch=[nodes[c] for c in BONES if PAR.get(c)==b]
        if ch:G.j['nodes'][nodes[b]]['children']=ch
    ib=np.zeros((len(BONES),4,4),np.float32)
    for i,b in enumerate(BONES):ib[i]=np.eye(4);ib[i,3,:3]=-h.J[b]
    G.j['skins']=[{'joints':[nodes[b] for b in BONES],'skeleton':nodes['hips'],'inverseBindMatrices':G.acc(ib.reshape(-1,16),'MAT4')}]
    by={}
    for p,a in zip(AL,ao):by.setdefault(p.mat,[]).append((p,a))
    kids=[nodes['hips']];tot=0
    for m,L in by.items():
        if m not in mats:d=DEF[m];mats[m]=G.material(m,d[0],d[1],d[2] if len(d)>2 else 0,double=m in('dhoti','shawl','pallu','blouse','quilt','sash','turban'))
        V=np.vstack([p.v for p,_ in L]);N=np.vstack([weldnormals(p.v,p.f) for p,_ in L]);U=np.vstack([p.uv for p,_ in L]);A=np.hstack([a for _,a in L]);of=np.cumsum([0]+[len(p.v) for p,_ in L]);F=np.vstack([p.f+q for (p,_),q in zip(L,of)]);S=[p.skin() for p,_ in L];ji=np.vstack([s[0] for s in S]);jw=np.vstack([s[1] for s in S]);tot+=len(F)
        c=None if m in('skin','eye') else np.repeat((.35+.65*A)[:,None],3,1);tg=None
        if m in('skin','teeth','tongue','hair'):
            tg=[];kd=cKDTree(h.V[h.body])
            for n in FACE:
                L2=[]
                for p,_ in L:
                    if hasattr(p,'src'):L2.append(FD[n][p.src]);continue
                    dd,ii=kd.query(p.v,k=5);w=1/(dd+.002)**2;q=(FD[n][h.body[ii]]*w[...,None]).sum(1)/w.sum(1,keepdims=True);L2.append(q*np.clip(1.6-dd[:,:1]/.02,0,1))
                tg.append(np.vstack(L2))
            if max(np.abs(t).max() for t in tg)<1e-4:tg=None
        me=G.mesh(m,[G.prim(V,N,F,mats[m],U,c,ji,jw,tg)],list(FACE) if tg else None);kids.append(G.node(name=m,mesh=me,skin=0))
    G.j['nodes'][ro]['children']=kids;G.j['scenes'][0]['nodes']=[ro];G.save(OUT+name+'.glb');np.savez(f'raw/{name}_J.npz',**{k.replace('.','_'):v for k,v in h.J.items()},**{'t_'+k.replace('.','_'):v for k,v in h.tail.items()});print(name,'tris',tot,'KB',os.path.getsize(OUT+name+'.glb')//1024);return h
R=lambda c,a,s,**k:{M+'caucasian-male-young':c,M+'african-male-young':a,M+'asian-male-young':s,**{M+x:y for x,y in k.items()}}
MU,AV='universal-male-young-maxmuscle-averageweight','universal-male-young-averagemuscle-maxweight'
SPEC={
 'hero':({**R(.5,.22,.28,**{MU:1.72,'universal-male-young-maxmuscle-minweight':.12,'proportions/male-young-maxmuscle-averageweight-idealproportions':1.0}),'neck/neck-scale-horiz-incr':.45,'chin/chin-width-incr':.25},1.82,(138,92,64),dict(bun='top',mous=1,baldric=1,hem=.10,tilak=1,stubble=.35,neck=1)),
 'soldier':(R(.3,.42,.28,**{MU:.65,AV:.12}),1.77,(116,76,52),dict(vest=1,turban=1,mous=1,beard=.004,stubble=.8,hem=.0,jewel=1,neck=.5)),
 'noble':({**R(.62,.13,.25,**{MU:.35,AV:.3})},1.75,(158,108,78),dict(shawl=1,turban=1,mous=1,hem=.30,stubble=.2,neck=1.3,tilak=1)),
 'elder':({M+'caucasian-male-old':.55,M+'african-male-old':.45,M+'universal-male-old-averagemuscle-maxweight':.12},1.70,(140,95,68),dict(shawl=1,hem=.34,beard=.05,bun='top',hair=[165,160,150],ash=1,brow=.7,stubble=.5,hairt=.010,neck=.9)),
 'woman':({M+'caucasian-female-young':.55,M+'african-female-young':.2,M+'asian-female-young':.25},1.63,(152,102,73),dict(female=1,bun='low',bindi=1,kajal=.95,stubble=0,lip=[1.02,.58,.55],hairt=.011)),
}
def pair(n,w):return {f'cheek/{s}-cheek-{n}':w for s in 'lr'}
SPEC.update({
 # raiders: three different men
 'raider1':({**R(.15,.60,.25,**{'universal-male-young-averagemuscle-averageweight':.4}),'head/head-oval':.6,'nose/nose-hump-incr':.8,'nose/nose-scale-vert-incr':.5,**pair('volume-decr',.9),**pair('bones-incr',.8),'chin/chin-prominent-incr':.6},1.74,(104,68,46),dict(turban=1,mous=1,beard=.012,stubble=.95,hem=.06,jewel=0,shawl=0,baldric=1)),
 'raider2':({**R(.45,.30,.25,**{MU:.7}),'head/head-square':.9,'nose/nose-width1-incr':.6,'nose/nose-flaring-incr':.9,'chin/chin-width-incr':.7,'neck/neck-scale-horiz-incr':.5,'eyebrows/eyebrows-angle-down':.5},1.79,(122,82,58),dict(vest=1,bun='top',mous=1,stubble=1.,hem=.02,jewel=0)),
 'champ':({**R(.35,.45,.20,**{MU:1.0,AV:.35}),'head/head-square':.7,'head/head-fat-incr':.4,'nose/nose-volume-incr':.8,'nose/nose-hump-incr':.5,'chin/chin-prominent-incr':.8,'chin/chin-width-incr':.8,'neck/neck-scale-horiz-incr':.9,'eyebrows/eyebrows-trans-down':.6},1.90,(98,64,44),dict(vest=1,bun='low_m',mous=1,beard=.030,stubble=1.,hem=.0,jewel=1,neck=.6,baldric=1,ash=1)),
 'bhima':({**R(.45,.30,.25,**{MU:.45,AV:.45}),'head/head-round':.5,'head/head-fat-incr':.7,'nose/nose-volume-incr':.6,'mouth/mouth-scale-horiz-incr':.5,**pair('volume-incr',.5)},1.79,(128,84,58),dict(vest=1,turban=1,mous=1,stubble=.5,hem=.05,jewel=1,neck=1,hair=[96,90,84],tilak=1,baldric=1)),
 'youth':({**R(.35,.35,.30,**{'universal-male-young-averagemuscle-averageweight':.3}),'head/head-oval':.7,'nose/nose-width1-incr':.3,'chin/chin-height-incr':-.4,'eyes/l-eye-scale-decr':-.5,'eyes/r-eye-scale-decr':-.5,**pair('volume-decr',.3)},1.68,(134,90,64),dict(bun='top',stubble=.0,hem=.12,jewel=0)),
 'woman2':({M+'caucasian-female-young':.25,M+'african-female-young':.45,M+'asian-female-young':.30,'head/head-round':.7,'nose/nose-scale-horiz-incr':.4,'mouth/mouth-lowerlip-volume-incr':.6,**pair('volume-incr',.4)},1.58,(124,82,58),dict(female=1,bun='low',bindi=1,kajal=.8,stubble=0,lip=[1.0,.62,.58],hairt=.010)),
})
SPEC['rudrama']=({M+'caucasian-female-young':.45,M+'african-female-young':.25,M+'asian-female-young':.30,'head/head-oval':.4,'chin/chin-prominent-incr':.25,**pair('bones-incr',.4)},1.70,(146,97,68),dict(vest=1,crown=1,shawl=1,bun='low_m',hem=.16,bindi=1,tilak=1,kajal=.5,stubble=0,lip=[1.0,.66,.62],hairt=.011,neck=1.15))
# clothing studied from the reference pictures given for this version; the faces and bodies are our own
SPEC['woman3']=({M+'caucasian-female-young':.35,M+'african-female-young':.35,M+'asian-female-young':.30,'head/head-oval':.5,'nose/nose-scale-vert-incr':.3,**pair('bones-incr',.3)},1.66,(142,94,66),dict(female=1,kach=1,bun='low',bindi=1,kajal=1.,stubble=0,lip=[1.02,.60,.56],hairt=.011,hem=.27,neck=1.35))
SPEC['mail']=({**R(.40,.35,.25,**{MU:.9,AV:.25}),'head/head-square':.5,'nose/nose-volume-incr':.4,'chin/chin-width-incr':.4,'neck/neck-scale-horiz-incr':.6},1.82,(112,74,50),dict(vest=1,bun='low_m',mous=1,beard=.034,stubble=1.,hem=.02,jewel=1,neck=.5))
SPEC['levy']=({**R(.30,.45,.25,**{MU:.95}),'head/head-oval':.5,'nose/nose-hump-incr':.5,'chin/chin-prominent-incr':.5},1.78,(118,76,52),dict(wrap=1,bun='top',mous=1,beard=.012,stubble=1.,hem=-.14,jewel=1,neck=.4))
SPEC['trader']=({**R(.50,.25,.25,**{MU:.35,AV:.35}),'head/head-round':.3,'nose/nose-width1-incr':.3},1.76,(146,100,72),dict(vest=1,wrap=1,mous=1,beard=.040,stubble=1.,hem=.30,jewel=1,neck=1.7,tilak=1))
SPEC['rudrama'][3].update(crown=2,bracer=1)
if __name__=='__main__':
    for n in(sys.argv[1:] or SPEC):build(n,*SPEC[n])
