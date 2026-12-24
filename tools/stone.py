"""Stone-building vocabulary for the temple (numpy). Units are metres; X east, Y up, Z south."""
import numpy as np
class Bag:
    def __init__(s):s.q={}
    def add(s,m,V,F,U=None):
        V=np.asarray(V,float).reshape(-1,3);E={}
        for f in F:
            for i in range(len(f)):a,b=f[i],f[(i+1)%len(f)];k=(a,b) if a<b else (b,a);E[k]=E.get(k,0)+1
        if all(v==2 for v in E.values()):   # closed solid: make sure it is not inside out
            vol=sum(np.dot(V[f[0]],np.cross(V[f[i]],V[f[i+1]])) for f in F for i in range(1,len(f)-1))
            if vol<0:F=[list(f)[::-1] for f in F]
        s.q.setdefault(m,[]).append((np.asarray(V,float).reshape(-1,3),[list(f) for f in F],U))
    def merged(s,m):
        V=[];F=[];U=[];o=0
        for v,f,u in s.q[m]:V.append(v);F+=[[i+o for i in q] for q in f];U.append(u if u is not None else np.full((len(v),2),np.nan));o+=len(v)
        return np.vstack(V),F,np.vstack(U)
def xf(V,p=(0,0,0),ry=0,s=1.):
    c,k=np.cos(ry),np.sin(ry);V=np.asarray(V,float)*s;return np.stack([V[:,0]*c+V[:,2]*k,V[:,1],-V[:,0]*k+V[:,2]*c],1)+p
def offset(P,o):
    """mitred offset of a closed CCW (x,z) polygon"""
    P=np.asarray(P,float);A=np.roll(P,1,0);B=np.roll(P,-1,0);d1=P-A;d2=B-P;d1/=np.linalg.norm(d1,axis=1,keepdims=True);d2/=np.linalg.norm(d2,axis=1,keepdims=True);n1=np.stack([d1[:,1],-d1[:,0]],1);n2=np.stack([d2[:,1],-d2[:,0]],1);b=n1+n2;return P+o*b/np.maximum((1+(n1*n2).sum(1))[:,None],.15)
def grow(P,o):
    """widen a stepped plan about its centre; unlike offset() small steps never cross over"""
    P=np.asarray(P,float);a=np.abs(P).max();return P*(a+o)/a
def loft(P,prof,cap=(0,1),off=None):
    n=len(P);V=[];F=[]
    for y,o in prof:q=(off or offset)(P,o);V+=[[x,y,z] for x,z in q]
    for k in range(len(prof)-1):
        for i in range(n):a=k*n+i;b=k*n+(i+1)%n;F.append([a,a+n,b+n,b])
    if cap[0]:F.append(list(range(n)))
    if cap[1]:F.append(list(range((len(prof)-1)*n,len(prof)*n))[::-1])
    return np.array(V),F
def rect(hx,hz,cx=0,cz=0):return np.array([[cx+hx,cz-hz],[cx+hx,cz+hz],[cx-hx,cz+hz],[cx-hx,cz-hz]])
def star(a,k,s):
    """square of half size a with k stepped corners of size s"""
    q=[]
    for i in range(k+1):
        q.append([a-i*s,a-(k-i)*s])
        if i<k:q.append([a-(i+1)*s,a-(k-i)*s])
    o=[]
    for r in range(4):
        c,n=[(1,0),(0,1),(-1,0),(0,-1)][r];o+=[[x*c-z*n,x*n+z*c] for x,z in q]
    return np.array(o)
def star2(a,ks):
    """square with an uneven list of (inset along face, recess) steps -> rathas and salilantaras"""
    q=[];x=a;z=a-sum(k[0] for k in ks)
    q.append([x,z])
    for w,r in ks:
        x-=r;q.append([x,z]);z+=w
        if z>=x-1e-9:z=x;q.append([x,z]);break   # the two half-faces meet on the diagonal; going past it folds the corner inside out
        q.append([x,z])
    half=[p for p in q]
    m=[[p[1],p[0]] for p in half[::-1]]
    if abs(half[-1][0]-m[0][0])<1e-6 and abs(half[-1][1]-m[0][1])<1e-6:m=m[1:]
    q=half+m;o=[]
    for r in range(4):
        c,n=[(1,0),(0,1),(-1,0),(0,-1)][r];o+=[[x*c-z*n,x*n+z*c] for x,z in q]
    o=np.array(o);keep=np.linalg.norm(o-np.roll(o,1,0),axis=1)>1e-5;return o[keep]
def lathe(prof,seg=24,sq=0):
    V=[];F=[];U=[]
    for k,(y,r) in enumerate(prof):
        for j in range(seg):t=2*np.pi*(j+.5)/seg;V.append([np.sin(t)*r,y,np.cos(t)*r]);
    for k in range(len(prof)-1):
        for j in range(seg):a=k*seg+j;b=k*seg+(j+1)%seg;F.append([a,b,b+seg,a+seg])
    F.append(list(range(seg))[::-1]);F.append(list(range((len(prof)-1)*seg,len(prof)*seg)));return np.array(V),F
def box(x,y,z,w,h,d,bv=.0):
    if bv<=0:
        return loft(rect(w/2,d/2,x,z),[(y-h/2,0),(y+h/2,0)])
    return loft(rect(w/2,d/2,x,z),[(y-h/2,-bv),(y-h/2+bv,0),(y+h/2-bv,0),(y+h/2,-bv)])
def grid(o,u,v,nu,nv):
    o,u,v=map(lambda a:np.asarray(a,float),(o,u,v));V=[o+u*i/nu+v*j/nv for j in range(nv+1) for i in range(nu+1)];U=[[i/nu,j/nv] for j in range(nv+1) for i in range(nu+1)];F=[[j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i] for j in range(nv) for i in range(nu)];return np.array(V),F,np.array(U)
def arc(y0,r0,y1,r1,bulge,n=5):
    """curved moulding between two profile points (torus, cyma) -> [(y,r)...]"""
    t=np.linspace(0,1,n+1);return [(y0+(y1-y0)*k,r0+(r1-r0)*k+bulge*np.sin(np.pi*k)) for k in t]
# ------------------------------------------------------------------ trim sheet
def make_trims(figs=None,W=2048,H=2048):
    from PIL import Image,ImageDraw,ImageFilter
    from scipy.ndimage import gaussian_filter as G
    S=4;im=Image.new('F',(W*S,H*S),0.);d=ImageDraw.Draw(im);w,h=W*S,H*S;rows={};y=[0]
    def row(n,ph,rep):
        a=y[0]*S;rows[n]=(y[0]/H,(y[0]+ph)/H,rep);y[0]+=ph;hh=ph*S;d.rectangle([0,a,w,a+hh],fill=.22);d.rectangle([0,a+4*S,w,a+4*S+hh*.07],fill=.8);d.rectangle([0,a+hh-hh*.07-4*S,w,a+hh-4*S],fill=.8);return a,hh
    def lotus(cx,cy,r,n=8,v=.85):
        for ring,(rr,vv,off) in enumerate([(1.,v*.8,0),(.66,v,np.pi/n)]):
            for k in range(n):
                t=k/n*2*np.pi+off;P=[]
                for u in np.linspace(0,1,9):wd=np.sin(np.pi*u**.8)*.34*rr*r;P.append((cx+np.cos(t)*u*r*rr-np.sin(t)*wd,cy+np.sin(t)*u*r*rr+np.cos(t)*wd))
                for u in np.linspace(1,0,9):wd=np.sin(np.pi*u**.8)*.34*rr*r;P.append((cx+np.cos(t)*u*r*rr+np.sin(t)*wd,cy+np.sin(t)*u*r*rr-np.cos(t)*wd))
                d.polygon(P,fill=vv,outline=.3)
        d.ellipse([cx-r*.2,cy-r*.2,cx+r*.2,cy+r*.2],fill=1.)
    def spiral(cx,cy,r,sg,a0,wd,turns=1.7,v=.9):
        P=[(cx+np.cos(a0+sg*t*turns*6.283)*r*(1-t*.88),cy+np.sin(a0+sg*t*turns*6.283)*r*(1-t*.88)) for t in np.linspace(0,1,70)]
        for i in range(len(P)-1):q=wd*(1-i/len(P)*.55);d.line([P[i],P[i+1]],fill=v,width=int(q));d.ellipse([P[i][0]-q/2,P[i][1]-q/2,P[i][0]+q/2,P[i][1]+q/2],fill=v)
    # 1 creeper scroll
    a,hh=row('scroll',200,8)
    for i in range(8):
        cx=(i+.5)*w/8;cy=a+hh/2;sg=1 if i%2 else -1;spiral(cx,cy,hh*.36,sg,1.57*sg,hh*.085);lotus(cx,cy,hh*.13,6,1.)
        for k in range(6):t=k*1.05+i;x=cx+np.cos(t)*hh*.43;yy=cy+np.sin(t)*hh*.36;d.ellipse([x-hh*.05,yy-hh*.035,x+hh*.05,yy+hh*.035],fill=.72)
    a,hh=row('lozenge',120,16)
    for i in range(16):
        cx=(i+.5)*w/16;cy=a+hh/2;q=w/32*.94;d.polygon([(cx-q,cy),(cx,cy-hh*.36),(cx+q,cy),(cx,cy+hh*.36)],fill=.82);d.polygon([(cx-q*.6,cy),(cx,cy-hh*.2),(cx+q*.6,cy),(cx,cy+hh*.2)],fill=.4);lotus(cx,cy,hh*.13,4,1.)
    a,hh=row('garland',210,12)
    for i in range(12):
        x0=i*w/12;x1=x0+w/12
        for k,(dp,v) in enumerate([(.62,.95),(.42,.8),(.24,.7)]):
            P=[(x0+(x1-x0)*t,a+hh*.12+4*dp*hh*t*(1-t)) for t in np.linspace(0,1,40)]
            for p in P[::2]:q=hh*.032;d.ellipse([p[0]-q,p[1]-q,p[0]+q,p[1]+q],fill=v)
        for q in np.linspace(.14,.78,14):d.ellipse([x0-hh*.03,a+hh*q-hh*.03,x0+hh*.03,a+hh*q+hh*.03],fill=.9);
        d.ellipse([x0-hh*.05,a+hh*.8,x0+hh*.05,a+hh*.92],fill=1.)
    a,hh=row('petal',130,24)
    for i in range(24):
        cx=(i+.5)*w/24;q=w/48*.95;P=[(cx-q,a+hh*.86)]+[(cx-q*np.cos(t)*1.0,a+hh*.52-np.sin(t)*hh*.38) for t in np.linspace(0,np.pi,15)]+[(cx+q,a+hh*.86)];d.polygon(P,fill=.85,outline=.2);P=[(cx-q*.55,a+hh*.86)]+[(cx-q*.55*np.cos(t),a+hh*.56-np.sin(t)*hh*.24) for t in np.linspace(0,np.pi,15)]+[(cx+q*.55,a+hh*.86)];d.polygon(P,fill=.6)
    a,hh=row('bead',60,48)
    for i in range(48):cx=(i+.5)*w/48;q=min(w/96*.86,hh*.27);d.ellipse([cx-q,a+hh/2-q,cx+q,a+hh/2+q],fill=1.)
    a,hh=row('eleph',220,8);el=a,hh
    a,hh=row('hamsa',160,12)
    for i in range(12):
        cx=(i+.5)*w/12;cy=a+hh*.55;d.ellipse([cx-hh*.24,cy-hh*.13,cx+hh*.2,cy+hh*.17],fill=.9);P=[(cx+hh*.12,cy),(cx+hh*.27,cy-hh*.1),(cx+hh*.17,cy-hh*.25),(cx+hh*.29,cy-hh*.31)]
        d.line(P,fill=.95,width=int(hh*.075),joint='curve');d.ellipse([cx+hh*.2,cy-hh*.37,cx+hh*.34,cy-hh*.24],fill=1.);spiral(cx-hh*.27,cy-hh*.1,hh*.2,-1,.4,hh*.06,1.3);d.line([(cx,cy+hh*.12),(cx-hh*.02,cy+hh*.3)],fill=.8,width=int(hh*.04));d.line([(cx+hh*.08,cy+hh*.12),(cx+hh*.1,cy+hh*.3)],fill=.8,width=int(hh*.04))
    a,hh=row('dancer',360,12);dn=a,hh
    # square panels: lotus ceiling, medallion, kirtimukha-like foliate
    a0=y[0];ps=(H-y[0]);a=a0*S
    for i,k in enumerate(['lotus','medal','door']):
        x0=i*ps*S;q=ps*S;rows['p_'+k]=(i*ps/W,a0/H,(i+1)*ps/W,1.);d.rectangle([x0,a,x0+q,a+q],fill=.2)
        for m,v in((.02,.8),(.07,.35),(.09,.7)):d.rectangle([x0+q*m,a+q*m,x0+q*(1-m),a+q*(1-m)],outline=v,width=int(q*.022))
        if k=='lotus':lotus(x0+q/2,a+q/2,q*.38,16,.9);lotus(x0+q/2,a+q/2,q*.2,8,1.)
        if k=='medal':
            lotus(x0+q/2,a+q/2,q*.24,8,1.)
            for cx,cy,sg in((.24,.24,1),(.76,.24,-1),(.24,.76,-1),(.76,.76,1)):spiral(x0+q*cx,a+q*cy,q*.13,sg,.8,q*.03)
        if k=='door':
            for j in range(7):
                t=.14+j*.105;d.rectangle([x0+q*t,a+q*.12,x0+q*(t+.08),a+q*.88],fill=[.75,.4,.85,.5,.85,.4,.75][j])
                for m in range(9):
                    cy=a+q*(.17+m*.082);cx=x0+q*(t+.04);r=q*.03
                    if j%2:d.ellipse([cx-r,cy-r,cx+r,cy+r],fill=1.)
                    else:lotus(cx,cy,r*1.15,6,1.)
    A=np.array(im,dtype=np.float32)
    # real sculpted figures supply the relief for the dancer and elephant rows
    if figs:
        for (a,hh),L,n in((dn,figs['dancer'],12),(el,figs['eleph'],8)):
            for i in range(n):
                D=L[i%len(L)];cw=w//n;ih=int(hh*.84);iw=int(ih*D.shape[1]/D.shape[0]);
                if iw>cw*.98:ih=int(ih*cw*.98/iw);iw=int(cw*.98)
                R=np.array(Image.fromarray(D.astype(np.float32)).resize((iw,ih),Image.BILINEAR));x0=int((i+.5)*cw-iw/2);y0=int(a+hh*.92-ih);s=A[y0:y0+ih,x0:x0+iw];m=R>.01;s[m]=np.maximum(s[m],.25+R[m]*1.1)
    A=G(A,3.);D=2;A=A.reshape(H*D,S//D,W*D,S//D).mean((1,3));f=np.random.default_rng(5);wear=G(f.normal(size=A.shape),3)*.12+G(f.normal(size=A.shape),14)*.45;A=A+wear*.35
    nx=(np.roll(A,1,1)-np.roll(A,-1,1))*9.5;ny=(np.roll(A,-1,0)-np.roll(A,1,0))*9.5;nm=np.stack([nx,ny,np.ones_like(nx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);ao=np.clip(1-(G(A,28)-A)*1.5-(G(A,9)-A)*1.1,.25,1.08);return A,nm,ao,rows
