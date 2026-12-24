"""Deities in polished black stone, sculpted from a posed CC0 human base mesh plus modelled crowns, attributes and frames.
Iconography follows the common medieval Deccan types; see docs/HISTORICAL_RESEARCH.md. These are not copies of any particular image."""
import sys;src=open('build_anims.py').read();exec(src.split("cycle('walk'")[0]);exec(src[src.index("def pose(base"):src.index("rest=np.tile")]);exec(src[src.index("def frame(a,b)"):src.index("def spearkeys")])
import build_characters as BC;from build_characters import Human,SM,BASE,W0,BONES,tube,ball,lathe,Part,bake_ao,weldnormals,subdiv,box_smooth,noise,fbm,GLB,target,X
import bpy,bmesh;from PIL import Image,ImageDraw;from scipy.ndimage import gaussian_filter as GF,map_coordinates
U='universal-male-young-averagemuscle-averageweight';M='macrodetails/'
def rest1():return np.tile(np.eye(3),(1,len(N),1,1))
def figure(height=1.5,mix=None,smile=.45,lids=.55):
    """an idealised sculptural body: smooth, broad shoulders, slim waist, lowered eyes"""
    h=Human(mix or {M+'caucasian-male-young':.5,M+'asian-male-young':.5,M+U:.8,'head/head-round':.5,'eyes/l-eye-scale-decr':-.9,'eyes/r-eye-scale-decr':-.9,'mouth/mouth-lowerlip-volume-incr':.7,'mouth/mouth-upperlip-volume-incr':.5},height)
    for t,w in((X+'mouth-corner-puller',smile),(X+'eye-left-closure',lids),(X+'eye-right-closure',lids)):i,d=target(t);h.V[i]+=d*w*h.k
    q=h.V[h.body];ei=np.unique([a for p in BASE[2]['helper-l-eye'] for a,_ in p]);E=h.V[ei];h.eye=E.mean(0);h.eyer=(E[:,0].max()-E[:,0].min())/2*.985;h.eye[2]=E[:,2].max()-h.eyer;te=h.V[np.unique([a for p in BASE[2]['helper-upper-teeth'] for a,_ in p])];h.mouth=te.mean(0);hd=q[W0[h.body][:,5]>.6];h.ear=np.abs(hd[(np.abs(hd[:,1]-h.eye[1]+.03)<.012),0]).max()-.004
    ws=h.J['hips'][1]+.075;m=np.abs(q[:,0])<.03;h.belly=q[m&(np.abs(q[:,1]-ws)<.03),2].max();h.chestz=q[m&(np.abs(q[:,1]-1.27*height/1.78)<.03),2].max()
    J.clear();J.update({k.replace('.','_'):v.copy() for k,v in h.J.items()});AX.clear();AX.update({s:curl(s) for s in 'LR'});return h
AX={}
def skin(v,w,Wr,hip):
    p=fk(Wr[None],hip[None])[0];o=np.zeros_like(v);w=w/np.maximum(w.sum(1,keepdims=True),1e-9)
    for i,n in enumerate(N):
        k=w[:,i]>1e-4
        if k.any():o[k]+=w[k,i:i+1]*((v[k]-J[n])@Wr[i].T+p[i])
    return o
ARM=[BONES.index(f'{b}.{s}') for s in 'LR' for b in('uarm','farm','hand','fing1','fing2','thumb')]
def body(h,sub=1):
    v,f,uv,s,_=h.group('body');w=W0[s].copy()
    for _ in range(sub):v,f,uv,w=subdiv(v,f,uv,w)
    v=box_smooth(v,f,2,.35);return v,f,w
def put(P,v,f,m='stone'):P.append((np.asarray(v,float),np.asarray(f,int),m))
def parts(P,L,Wr,hip,m='stone'):
    for p in L:put(P,skin(p.v,p.w,Wr,hip),p.f,m)
def hands(Wr,hip,T,curlL=1.,curlR=1.):
    """T: {'L':(point,thumb direction,elbow pole)}"""
    Wr=Wr.copy()
    for s,(t,d,pole) in T.items():d=np.array(d,float);Wr=armik(Wr,hip,s,np.array(t,float),d/np.linalg.norm(d),pole)
    return grip(Wr[None],curlR,curlL)[0]
def at(P,part,pos,R=None,s=1.,m='stone'):v=part.v*s;v=v if R is None else v@np.asarray(R).T;put(P,v+np.array(pos,float),part.f,m)
def rot(**k):return Ro.from_euler(''.join(k),list(k.values()),degrees=True).as_matrix()
# ---------------------------------------------------------------- dress and ornament cut into the stone
def ornaments(h,low=.10):
    L=[];ti=[BONES.index(b) for b in('spine1','spine2','chest','hips')];armi=ARM;tor=lambda P_,w:(w[:,armi].sum(1)<.35);H=h.H/1.78;ws=h.J['hips'][1]+.075*H;ny=h.J['neck'][1];kn=h.J['shin.L'][1];an=h.J['foot.L'][1]
    # finely pleated lower cloth down to the ankles
    v,f,uv,src,n=h.group('helper-tights',lambda c,q:(c[:,1]>an+low*H)&(c[:,1]<ws+.02)&(np.abs(c[:,0])<.30));w=W0[src]
    for _ in range(2):v,f,uv,w=subdiv(v,f,uv,w)
    v=box_smooth(v,f,3);n=weldnormals(v,f);sg=np.sign(v[:,0]+1e-9);cx=sg*np.interp(v[:,1],[an,ws],[abs(h.J['foot.L'][0]),abs(h.J['thigh.L'][0])]);a=np.arctan2(v[:,0]-cx,v[:,2]);v=v+n*(.007+.0035*np.abs(np.sin((v[:,1]*46+np.cos(a)*1.6)))**.6)[:,None];L.append(Part(v,f,w,uv,'x'))
    def r(c,nr,prof,sel,seg=96,inf=.0,**k):L.append(h.ring(c,nr,prof,'x',sel,seg,inf,**k))
    # waist: three belts, a clasp, hanging loops
    for k,(dy,o) in enumerate(((.0,.014),(-.022,.017),(-.046,.020))):r([0,ws+dy*H,-.01],[0,1,.12],[(.0,-.011),(lambda u,o=o,k=k:o+.003*np.sin(u*(40+k*8)),-.007),(lambda u,o=o,k=k:o+.003*np.sin(u*(40+k*8)),.007),(.0,.011)],tor,192)
    L.append(ball([0,ws-.022*H,h.belly+.030],.030,'x','hips',(1,1,.5),20))
    for s in(-1,1):
        for j,(x,d) in enumerate(((.05,.16),(.085,.12))):L.append(tube([[0,ws-.05*H,h.belly+.026],[s*x,ws-.05*H-d*H,h.belly+.030],[s*(x*2),ws-.055*H,h.belly-.005]],[.0055,.0075,.0055],'x',lambda V:np.tile(np.eye(len(BONES))[0],(len(V),1)),8))
    L.append(tube([[0,ws-.05*H,h.belly+.028],[0,ws-.30*H,h.belly+.040],[0,ws-.60*H,h.belly+.026]],[.018,.024,.034],'x',lambda V:np.tile(np.eye(len(BONES))[0],(len(V),1)),12,.45))
    # necklaces, sacred thread, chest band
    q=h.V[h.body];Z=lambda x,y,b=.02:(lambda m:q[m,2].max() if m.any() else .1)((np.abs(q[:,0]-x)<.018)&(np.abs(q[:,1]-y)<b)&(W0[h.body][:,ARM].sum(1)<.4))
    for k,(dep,wd,rad) in enumerate(((.045,.062,.0065),(.085,.078,.0075),(.150,.088,.0062))):
        n=40+k*12
        for i in range(n):t=i/(n-1)*2-1;x=t*wd*H*1.1;y=ny-.030*H-dep*H*(1-t*t);L.append(ball([x,y,Z(x,y)+.004],rad*(2.0 if i==n//2 else 1),'x',h.weights_at,(1,1,.8),8))
    pts=[]
    for i in range(16):t=i/15;x=(.085-.17*t)*H;y=ny-(.02+.36*t-.05*np.sin(np.pi*t))*H;pts.append([x*(1+.25*np.sin(np.pi*t)),y,Z(x,y)+.005])
    L.append(tube(pts,[.0042]*16,'x',h.weights_at,8,sub=3))
    r([0,h.J['chest'][1]+.045*H,0],[0,1,.05],[(.0,-.009),(.007,-.006),(.007,.006),(.0,.009)],tor,96,.001)
    for s in 'LR':
        for b,c,t,o,wd in(('uarm','farm',.46,.011,.016),('uarm','farm',.60,.007,.007),('farm','hand',.80,.007,.007),('farm','hand',.87,.008,.007),('shin','foot',.90,.009,.010)):
            a=h.J[f'{b}.{s}'];d=h.J[f'{c}.{s}']-a;i=BONES.index(f'{b}.{s}');r(a+d*t,d,[(.0,-wd),(lambda u,o=o:o+.002*np.sin(u*18),-wd*.6),(lambda u,o=o:o+.002*np.sin(u*18),wd*.6),(.0,wd)],lambda P_,w,i=i:w[:,i]>.55,72,.001,wfun=lambda V,b=b,s=s:BC.rigid(f'{b}.{s}',len(V)),band=.02)
        a=h.J['uarm.'+s];d=h.J['farm.'+s]-a;fr=a+d*.46+np.array([0,0,.055*H]);L.append(ball(fr,.021*H,'x','uarm.'+s,(.8,1.35,.5),16))
        sg=1 if s=='L' else -1;L.append(ball([sg*(h.ear+.004),h.eye[1]-.052*H,.040*H],.024*H,'x','head',(.55,1.,1),18));L.append(lathe([(.010,-.006),(.017,-.004),(.017,.004),(.010,.006)],'x','head',20,(sg*(h.ear+.010),h.eye[1]-.028*H,.040*H)))
    return L
def kirita(h,tall=.30,tiers=5,r0=.098):
    """high cylindrical crown with stepped, beaded bands and a front crest"""
    H=h.H/1.78;y=h.eye[1]+.048*H;L=[];P=[(r0*.96*H,-.012),(r0*1.10*H,-.008),(r0*1.10*H,.018*H)]
    for k in range(tiers):
        a=k/tiers;b=(k+1)/tiers;ra=r0*(1-.34*a)*H;rb=r0*(1-.34*b)*H;ya,yb=.022*H+tall*H*a,.022*H+tall*H*b;P+=[(ra*.97,ya),(ra*.97,ya+(yb-ya)*.55),(ra*1.05,ya+(yb-ya)*.62),(ra*1.07,ya+(yb-ya)*.74),(ra*1.05,ya+(yb-ya)*.86),(rb*.97,yb)]
    P+=[(r0*.66*H,.022*H+tall*H),(r0*.70*H,.036*H+tall*H),(r0*.5*H,.052*H+tall*H),(r0*.22*H,.060*H+tall*H),(r0*.26*H,.074*H+tall*H),(r0*.05*H,.094*H+tall*H),(.0005,.098*H+tall*H)]
    c=lathe(P,'x','head',96,(0,y,.022*H));th=np.arctan2(c.v[:,0],c.v[:,2]-.022*H);rr=np.hypot(c.v[:,0],c.v[:,2]-.022*H);yy=(c.v[:,1]-y)/(tall*H);k=1+.030*np.sin(th*16)*np.sin(np.clip(yy,0,1)*np.pi*tiers)*(rr>.02);c.v[:,0]*=k;c.v[:,2]=(c.v[:,2]-.022*H)*k+.022*H;c.v[:,1]-=.12*(c.v[:,2]-.02*H)*(c.v[:,1]<y+.05);L.append(c)
    for i in range(40):a=i/40*6.283;L.append(ball([np.sin(a)*r0*1.12*H,y+.006*H-.012*np.cos(a)*H,.022*H+np.cos(a)*r0*1.12*H],.0065*H,'x','head',(1,1,1),8))
    for s,xx in((1.5,0),(1.,.052),(1.,-.052)):L.append(ball([xx*H,y+.05*H*s,(.022+r0*1.0*np.cos(xx/r0*.9))*H],.026*H*s**.5,'x','head',(.75,1.5,.35),16));L.append(ball([xx*H,y+.05*H*s,(.030+r0*1.02*np.cos(xx/r0*.9))*H],.010*H*s**.5,'x','head',(1,1,1),10))
    return L
def curls(h):  # tight hair at temples and nape beneath the crown
    L=[];H=h.H/1.78;q=h.V[h.body];
    for s in(-1,1):
        for i in range(9):y=h.eye[1]+(.040-.0125*i)*H;z=(-.02-.004*i)*H;L.append(ball([s*(h.ear-.004-.0012*i*i*H),y,z],.0125*H,'x','head',(1,1,1),10))
    for i in range(15):t=i/14*2-1;L.append(ball([t*.074*H,h.eye[1]-.055*H,(-.066-.018*(1-t*t))*H],.0135*H,'x','head',(1,1,1),10))
    return L
# ---------------------------------------------------------------- attributes
def chakra(P,c,r,R=np.eye(3)):
    ring=lathe([(r*.78,-.010),(r*.98,-.010),(r,-.006),(r,.006),(r*.98,.010),(r*.78,.010),(r*.78,-.010)],'x','head',48);Q=rot(x=90);at(P,ring,c,R@Q);at(P,ball([0,0,0],r*.24,'x','head',(1,1,.6),16),c,R)
    for k in range(12):a=k*np.pi/6;at(P,tube([[0,0,0],[np.cos(a)*r*.82,np.sin(a)*r*.82,0]],[r*.05,r*.075],'x','head',6),c,R)
    for a in(0,90,180,270):a=np.radians(a);d=np.array([np.cos(a),np.sin(a),0]);t=np.array([-np.sin(a),np.cos(a),0]);
    for a in(0,90,180,270):
        a=np.radians(a);d=np.array([np.cos(a),np.sin(a),0]);t=np.array([-np.sin(a),np.cos(a),0])
        for o,l in((0,.62),(.17,.42),(-.17,.42)):at(P,tube([d*r*.98+t*o*r,d*r*(1+l*.6)+t*o*r*1.3,d*r*(1+l)+t*o*r*.8],[r*.13,r*.10,r*.004],'x','head',8,.6),c,R)
def shankha(P,c,s,R=np.eye(3)):
    p=[(.002,-.62),(.05,-.55),(.10,-.38),(.24,-.12),(.33,.08),(.34,.20),(.29,.31),(.20,.38),(.21,.42),(.14,.49),(.15,.52),(.08,.58),(.085,.60),(.02,.68),(.001,.72)];b=lathe([(a*s,y*s) for a,y in p],'x','head',40);th=np.arctan2(b.v[:,0],b.v[:,2]);k=1+.05*np.sin(th*1+b.v[:,1]/s*22);b.v[:,0]*=k;b.v[:,2]*=k;m=(b.v[:,2]>0)&(np.abs(b.v[:,0])<.12*s)&(b.v[:,1]<.2*s)&(b.v[:,1]>-.5*s);b.v[m,2]*=.62;at(P,b,c,R)
    for sg in(-1,1):at(P,tube([[sg*.02*s,.62*s,0],[sg*.18*s,.80*s,0],[sg*.10*s,1.02*s,0]],[.05*s,.07*s,.004*s],'x','head',8,.6),c,R)
def gada(P,top,L,s):
    p=[(.012,0),(.03,.004),(.034,.03),(.018,.05),(.016,L*.52),(.026,L*.54),(.028,L*.57),(.020,L*.60),(.034,L*.66),(.050,L*.76),(.054,L*.84),(.044,L*.92),(.026,L*.95),(.03,L*.965),(.012,L*.99),(.001,L)];b=lathe([(a*s,y) for a,y in p],'x','head',48);th=np.arctan2(b.v[:,0],b.v[:,2]);m=b.v[:,1]>L*.63;k=1+.08*np.abs(np.sin(th*4))*m;b.v[:,0]*=k;b.v[:,2]*=k;b.v[:,1]=-b.v[:,1];b.f=b.f[:,::-1];at(P,b,top)
def padma(P,c,r,R=np.eye(3),open_=1.):
    """lotus: three rings of petals around a seed head"""
    for ring,(n,rr,up,ln) in enumerate(((8,1.,.25*open_+.1,1.),(8,.80,.55,.9),(6,.52,.85,.75))):
        for k in range(n):
            a=(k+.5*(ring%2))/n*6.283;d=np.array([np.cos(a),0,np.sin(a)]);at(P,tube([d*r*.12+[0,-.12*r,0],d*r*rr*.55+[0,r*up*.18,0],d*r*rr*.98+[0,r*up*.62,0],d*r*rr*.95+[0,r*(up*.62+.30*ln),0]],[r*.10,r*.25*ln,r*.20*ln,r*.012],'x','head',10,.42,sub=4),c,R)
    at(P,lathe([(.001,-.22*r),(.16*r,-.16*r),(.24*r,.10*r),(.30*r,.30*r),(.27*r,.36*r),(.001,.37*r)],'x','head',24),c,R)
def stalk(P,a,b,r=.010):a,b=np.array(a,float),np.array(b,float);m=(a+b)/2+[0,0,.02];at(P,tube([a,m,b],[r*1.1,r,r*1.2],'x','head',10),[0,0,0])
def petal(P,b,out,w,h_,up=1,m='stone'):
    """one broad carved lotus petal: b base point, out direction, up=+1 rising / -1 falling"""
    out=np.array(out,float);out/=np.linalg.norm(out);side=np.cross([0,1,0],out);V=[];n=9
    for j in range(n):
        v=j/(n-1);wd=w*np.sin(np.pi*(.22+.78*v))**.75*(1 if v<.999 else .02)
        for i in range(n):u=i/(n-1)*2-1;bul=h_*.34*np.sin(np.pi*min(1,v*1.05))*(1-.75*u*u)+h_*.16*v**3+h_*.05*np.exp(-(u/.12)**2)*np.sin(np.pi*v);V.append(np.array(b)+side*u*wd+out*bul+np.array([0,up*h_*(v-.10*v*v),0]))
    F=[]
    for j in range(n-1):
        for i in range(n-1):a=j*n+i;q=[[a,a+1,a+n],[a+1,a+n+1,a+n]];F+=q if up>0 else [t[::-1] for t in q]
    put(P,V,F,m)
def pedestal(P,w,d,y0,tiers=True):
    """double-lotus base on moulded square blocks; returns the height of the top"""
    from stone import loft,rect
    y=y0
    for a,b,h_ in((w,d,.05),(w*.94,d*.94,.03),(w*.86,d*.86,.10),(w*.94,d*.94,.03),(w,d,.045)):v,f=loft(rect(a/2,b/2),[(0,-.004),(.006,0),(h_-.006,0),(h_,-.004)],(1,1));T=np.array([[q[0],q[i],q[i+1]] for q in f for i in range(1,len(q)-1)]);v=np.array(v)+[0,y,0];vol=sum(np.dot(v[t[0]],np.cross(v[t[1]],v[t[2]])) for t in T);put(P,v,T if vol>0 else T[:,::-1]);y+=h_
    for up in(-1,1):
        n=20
        for k in range(n):t=(k+.5*(up>0))/n*6.283;e=np.array([np.cos(t)*w*.44,0,np.sin(t)*d*.44]);petal(P,e*.985+[0,y+.045,0],[np.cos(t)*d,0,np.sin(t)*w],w*.44*3.1416/n*.98,.050,up)
    v,f=loft(np.array([[np.cos(t)*w*.44,np.sin(t)*d*.44] for t in np.linspace(0,6.283,41)[:-1]])[::-1],[(0,0),(.09,0)],(1,1));T=np.array([[q[0],q[i],q[i+1]] for q in f for i in range(1,len(q)-1)]);v=np.array(v)+[0,y,0];vol=sum(np.dot(v[t[0]],np.cross(v[t[1]],v[t[2]])) for t in T);put(P,v,T if vol>0 else T[:,::-1]);return y+.09
def prabha(P,w,h0,y0,z,kind='scroll'):
    """carved arch behind the figure: pillars, creeper scrolls and flame edge, lion-mask at the crown"""
    S=900;asp=(h0)/(w);Hh=int(S*asp);im=Image.new('F',(S,Hh),0.);d=ImageDraw.Draw(im);r=S*.5;cy=r
    def arch(m,v):
        q=r-m;P_=[(m,Hh),(m,cy)]+[(r+np.cos(t)*q,cy-np.sin(t)*q) for t in np.linspace(np.pi,0,60)]+[(S-m,cy),(S-m,Hh)];d.polygon(P_,fill=v)
    arch(0,.55)
    n=46
    for k in range(n):t=np.pi*(k+.5)/n;x,y_=r+np.cos(t)*(r-26),cy-np.sin(t)*(r-26);e=np.array([np.cos(t),-np.sin(t)]);s_=np.array([e[1],-e[0]]);d.polygon([tuple(np.array([x,y_])+s_*24),tuple(np.array([x,y_])+e*24),tuple(np.array([x,y_])-s_*24)],fill=.85)
    arch(54,.30);arch(62,.62);w2=128
    def spiral(cx,cy_,rd,sg,a0):
        L=[(cx+np.cos(a0+sg*t*11)*rd*(1-t*.86),cy_+np.sin(a0+sg*t*11)*rd*(1-t*.86)) for t in np.linspace(0,1,60)]
        for i,p in enumerate(L):q=11*(1-i/60*.5);d.ellipse([p[0]-q,p[1]-q,p[0]+q,p[1]+q],fill=1.)
        for j in range(5):a=j*1.257;x,y_=cx+np.cos(a)*rd*.25,cy_+np.sin(a)*rd*.25;d.ellipse([x-9,y_-9,x+9,y_+9],fill=.9)
    m=62+w2/2
    for k in range(11):t=np.pi*(k+.5)/11;spiral(r+np.cos(t)*(r-m),cy-np.sin(t)*(r-m),w2*.40,1 if k%2 else -1,t)
    for k in range(int((Hh-cy)/(w2*.95))):
        for x in(m,S-m):spiral(x,cy+w2*(.55+k*.95),w2*.40,1 if k%2 else -1,0)
    arch(62+w2+4,.35);arch(62+w2+14,.70);arch(62+w2+26,.0)
    # lion mask
    x,y_=r,62+w2*.5;d.ellipse([x-88,y_-72,x+88,y_+80],fill=.9)
    A=np.array(im);A=GF(A,2.4);yy,xx=np.mgrid[0:Hh,0:S];face=np.exp(-(((xx-r)/70.)**2+((yy-y_)/60.)**2)**2)*.8
    for sx in(-1,1):face+=np.exp(-(((xx-r-sx*30)/15.)**2+((yy-y_+16)/14.)**2))*.7-np.exp(-(((xx-r-sx*30)/6.)**2+((yy-y_+16)/6.)**2))*.5
    face+=np.exp(-(((xx-r)/17.)**2+((yy-y_-10)/15.)**2))*.5-np.exp(-(((xx-r)/52.)**2+((yy-y_-44)/8.)**2))*.7;A=np.maximum(A,0)+face*.8
    in_=((xx<r-0)|(xx>=r))&(((yy>=cy)&(xx>=0)&(xx<S))|((xx-r)**2+(yy-cy)**2<=(r-1)**2));nx,ny=230,int(230*asp);gx=np.linspace(0,S-1,nx);gy=np.linspace(0,Hh-1,ny);G=map_coordinates(A,np.meshgrid(gy,gx,indexing='ij'),order=1)
    ins=lambda a,b:(b>=cy)|((a-r)**2+(b-cy)**2<=r*r);V=[];ix=-np.ones((ny,nx),int);F=[]
    for side in(1,0):
        base=len(V)
        for j in range(ny):
            for i in range(nx):
                a,b=gx[i],gy[j]
                if b<cy:
                    k=np.hypot(a-r,b-cy)
                    if k>r:a,b=r+(a-r)*r/k,cy+(b-cy)*r/k
                V.append([(a/S-.5)*w,y0+h0-b/Hh*h0,z+(G[j,i]*.050 if side else -.045)])
        for j in range(ny-1):
            for i in range(nx-1):
                c=[(gx[i+a],gy[j+b]) for a,b in((0,0),(1,0),(1,1),(0,1))]
                if sum(ins(*q) for q in c)<2:continue
                a=base+j*nx+i;q=[[a,a+nx,a+1],[a+1,a+nx,a+nx+1]];F+=q if side else [t[::-1] for t in q]
    put(P,V,F)
def small(P,kind,x,z,y,s):
    """attendant figure in the three-bend pose holding a fly whisk or lotus"""
    fem=kind=='f';h=figure(1.5,{M+('caucasian-female-young' if fem else 'caucasian-male-young'):.6,M+('asian-female-young' if fem else 'asian-male-young'):.4,'head/head-round':.4},.5,.5);W=pose(rest1(),hips=(0,0,-5*np.sign(x)),spine1=(0,0,7*np.sign(x)),chest=(0,0,5*np.sign(x)),head=(6,-18*np.sign(x),-6*np.sign(x)))[0];hip=J['hips'].copy();a='R' if x<0 else 'L';b='L' if x<0 else 'R';sa=-1 if a=='R' else 1
    W=hands(W,hip,{a:([sa*.24,1.17,.16],[0,1,.2],[sa*.8,-.7,-.2]),b:([-sa*.24,.74,.02],[0,.3,1],[-sa,-.2,-.6])});Q=[];v,f,w=body(h,0);put(Q,skin(v,w,W,hip),f);parts(Q,ornaments(h)+kirita(h,.14,3,.092)+curls(h),W,hip);padma(Q,[sa*.25,1.30,.17],.055,rot(x=15));stalk(Q,[sa*.25,1.27,.17],[sa*.23,1.02,.15],.008)
    for v,f,m in Q:P.append((v*s+[x,y,z],f,m))
def garland(P,pts,r,cols=('mari','jas')):
    pts=np.array(pts,float);from scipy.interpolate import CubicSpline;c=CubicSpline(np.arange(len(pts)),pts);t=np.linspace(0,len(pts)-1,400);C=c(t);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))];n=int(L[-1]/(r*1.25));g=np.random.default_rng(3)
    for k in range(n):p=[np.interp(k/n*L[-1],L,C[:,i]) for i in range(3)];b=ball([0,0,0],r*g.uniform(.9,1.15),'x','head',(1,1,1),9);b.v*=(1+.18*noise(b.v,240,k))[:,None];at(P,b,p,None,1.,cols[0] if (k//4)%4 else cols[1])
# ================================================================= the deities
def vishnu():
    """Keshava form: conch upper right, discus upper left, lotus lower right, mace lower left"""
    P=[];y0=pedestal(P,.86,.62,0);h=figure(1.50);W=rest1()[0];hip=J['hips'].copy()
    lo=hands(W,hip,{'R':([-.27,.86,.17],[0,.25,1],[-.9,-.3,-.7]),'L':([.27,.80,.12],[-.1,.1,1],[.9,-.2,-.8])},.8,.9);up=hands(W,hip,{'R':([-.37,1.33,.03],[0,1,.1],[-.6,-.9,-.5]),'L':([.37,1.33,.03],[0,1,.1],[.6,-.9,-.5])},.95,.95)
    Q=[];v,f,w=body(h);put(Q,skin(v,w,lo,hip),f);a=w[:,ARM].sum(1);keep=(a[f]>.42).all(1);vv=skin(v,w,up,hip);vv[:,2]-=.045*np.clip(a*1.5,0,1);put(Q,vv,f[keep]);O=ornaments(h);parts(Q,O+kirita(h)+curls(h),lo,hip);ua=[p for p in O if p.w[:,ARM].sum(1).mean()>.9]
    for p in ua:q=skin(p.v,p.w,up,hip);q[:,2]-=.045;put(Q,q,p.f)
    chakra(Q,[.375,1.47,.0],.085,rot(y=12));shankha(Q,[-.375,1.45,.0],.125);padma(Q,[-.275,.90,.215],.050,rot(x=50));gada(Q,[.275,.86,.165],.84,1.15)
    # long garland of the forest, carved
    pts=[]
    for i in range(23):t=i/22;a_=np.pi*(1-t);x=np.cos(a_)*.205;y=1.24-np.sin(a_)*.86*(1 if 0<t<1 else 1);pts.append([x,y,.115+.055*np.sin(a_)])
    for i in range(110):t=i/109;k=t*22;j=int(min(k,21));p=np.array(pts[j])*(1-k+j)+np.array(pts[j+1])*(k-j);at(Q,ball([0,0,0],.0135,'x','head',(1,1,.8),8),p)
    for v,f,m in Q:P.append((v+[0,y0,0],f,m))
    small(P,'f',-.33,.10,y0,.36);small(P,'f',.33,.10,y0,.36);prabha(P,1.02,2.10,.12,-.20);garland(P,[[-.20,y0+1.24,.02],[-.23,y0+.95,.17],[-.10,y0+.60,.23],[0,y0+.52,.24],[.10,y0+.60,.23],[.23,y0+.95,.17],[.20,y0+1.24,.02]],.019);ht=y0+h.eye[1];tilak(P,h,y0,'v');return P
def tilak(P,h,y0,k,hd=None):
    e=h.eye;q=h.V[h.body];z=lambda x,y:q[(np.abs(q[:,0]-x)<.010)&(np.abs(q[:,1]-y)<.008)&(W0[h.body][:,5]>.5),2].max()+.001;H=h.H/1.78
    if k=='v':
        for x in(-.012,.012):at(P,tube([[x*.55,e[1]+.006,z(0,e[1]+.006)+.002],[x,e[1]+.040*H,z(x,e[1]+.036*H)+.002]],[.0022,.0030],'x','head',6),[0,y0,0],None,1.,'ash')
        at(P,tube([[0,e[1]+.012,z(0,e[1]+.012)+.002],[0,e[1]+.040*H,z(0,e[1]+.036*H)+.002]],[.0018,.0024],'x','head',6),[0,y0,0],None,1.,'kum')
    else:at(P,ball([0,e[1]+.024,z(0,e[1]+.024)],.0075,'x','head',(1,1,.4),12),[0,y0,0],None,1.,'kum')
def horse():
    import sculpt_kit as K;return K.horse
def surya():
    """two raised lotuses, high crown, halo; seven horses driven by Aruna on the base; dawn attendants"""
    P=[];y0=pedestal(P,.90,.64,0);h=figure(1.50);W=rest1()[0];hip=J['hips'].copy();lo=hands(W,hip,{'R':([-.255,1.13,.17],[0,1,.12],[-.8,-1,-.3]),'L':([.255,1.13,.17],[0,1,.12],[.8,-1,-.3])},1.2,1.2);Q=[];v,f,w=body(h);put(Q,skin(v,w,lo,hip),f);parts(Q,ornaments(h)+kirita(h,.24,4)+curls(h),lo,hip)
    for s in(-1,1):stalk(Q,[s*.255,1.02,.175],[s*.275,1.36,.17],.011);padma(Q,[s*.28,1.41,.17],.085,rot(x=42))
    # halo behind the head
    c=np.array([0,h.eye[1]+.02,-.085]);at(Q,lathe([(.001,-.012),(.19,-.012),(.20,-.004),(.20,.006),(.185,.012),(.17,.006),(.001,.004)],'x','head',64),c,rot(x=90))
    for k in range(32):a=k/32*6.283;at(Q,tube([[np.cos(a)*.19,np.sin(a)*.19,0],[np.cos(a)*.225,np.sin(a)*.225,0],[np.cos(a)*(.26 if k%2 else .245),np.sin(a)*(.26 if k%2 else .245),0]],[.014,.011,.001],'x','head',7,.5),c)
    for v,f,m in Q:P.append((v+[0,y0,0],f,m))
    small(P,'f',-.33,.10,y0,.36);small(P,'f',.33,.10,y0,.36);prabha(P,1.02,2.06,.12,-.20)
    hv,hf=pickle.load(open('raw/horse.pkl','rb'))
    for k in range(7):s=.155;x=(k-3)*.112;P.append((hv@rot(y=(k-3)*-9).T*s+[x,.075,.315+.022*np.cos((k-3)*.45)],hf,'stone'))
    garland(P,[[-.19,y0+1.24,.02],[-.21,y0+1.0,.16],[-.10,y0+.72,.20],[0,y0+.66,.21],[.10,y0+.72,.20],[.21,y0+1.0,.16],[.19,y0+1.24,.02]],.019,('red','mari'));tilak(P,h,y0,'s');return P
def ganesha():
    """seated, four arms: axe, noose, broken tusk, bowl of sweets; trunk turned to his left"""
    import sculpt_kit as K;P=[];y0=pedestal(P,.80,.66,0);v,f=pickle.load(open('raw/ganesha.pkl','rb'));P.append((v+[0,y0,0],f,'stone'))
    def B(p,r,s=(1,1,1),n=14):at(P,ball([0,0,0],r,'x','head',s,n),np.array(p)+[0,y0,0])
    def T(p,r,seg=10,fz=1.):at(P,tube(p,r,'x','head',seg,fz),[0,y0,0])
    # crown, brow band, ornaments
    at(P,lathe([(.125,0),(.140,.006),(.140,.030),(.118,.036),(.112,.075),(.122,.085),(.092,.095),(.086,.125),(.096,.135),(.062,.145),(.056,.170),(.064,.178),(.022,.190),(.030,.204),(.001,.225)],'x','head',56),[0,y0+.755,.04])
    for k in range(30):a=k/30*6.283;B([np.sin(a)*.143,.772,.04+np.cos(a)*.143],.0085,n=8)
    for k,(d,wd,r) in enumerate(((.10,.13,.010),(.17,.165,.011))):
        for i in range(34):t=i/33*2-1;B([t*wd,.50-d*(1-t*t),.155+.075*(1-t*t)+.02*k],r*(1.8 if i in(16,17) and k else 1),n=8)
    T([[.13,.50,.10],[.10,.30,.235],[-.08,.16,.25],[-.17,.14,.16]],[.009]*4,10)
    for s in(-1,1):
        for q,r in(((s*.235,.40,.06),.055),((s*.255,.62,-.02),.050)):pass
    # what the hands hold
    at(P,tube([[0,0,0],[0,.30,0]],[.011,.011],'x','head',10),[-.315,y0+.62,.02]);at(P,tube([[0,.26,0],[.055,.275,0],[.095,.27,0]],[.030,.045,.055],'x','head',10,.22),[-.315,y0+.62,.02],rot(y=60))
    for i in range(2):r=.050-.016*i;at(P,lathe([(r-.007,-.007),(r+.007,-.007),(r+.007,.007),(r-.007,.007),(r-.007,-.007)],'x','head',32),[.315,y0+.80,.02],rot(x=90))
    T([[-.20,.285,.29],[-.20,.33,.315],[-.195,.375,.33]],[.016,.013,.002]);at(P,lathe([(.001,-.03),(.04,-.024),(.058,0),(.060,.012),(.052,.010),(.001,-.004)],'x','head',28),[.165,y0+.285,.30])
    for x,z in((-.018,0),(.018,.008),(0,-.018),(0,.016)):B([.165+x,.303,.30+z],.0185,n=10)
    prabha(P,.98,1.38,.12,-.24);garland(P,[[-.17,y0+.56,.10],[-.19,y0+.36,.23],[0,y0+.20,.33],[.19,y0+.36,.23],[.17,y0+.56,.10]],.018,('red','mari'))
    for k in range(3):at(P,tube([[-.055,.0,0],[0,.004,.012],[.055,.0,0]],[.0035,.004,.0035],'x','head',6),[0,y0+.700+k*.016,.183-k*.006],None,1.,'ash')
    at(P,ball([0,0,0],.010,'x','head',(1,1,.5),12),[0,y0+.716,.196],None,1.,'kum')
    m,mf=K.clean(K.mouse);P.append((np.array(m)*.9+[.0,.075,.33],mf,'stone'));return P
def linga():
    """Rudreshvara: round shaft on a two-tier circular base with a spout to the north; ash, flowers, and a copper water vessel above"""
    P=[];L=lambda p,n=72:lathe(p,'x','head',n)
    at(P,L([(.001,0),(.66,0),(.67,.02),(.67,.07),(.62,.09),(.56,.12),(.52,.18),(.52,.24),(.56,.29),(.62,.32),(.68,.35),(.69,.38),(.69,.45),(.67,.47),(.64,.475),(.62,.455),(.32,.450),(.31,.47)],96),[0,0,0])
    for k in range(24):
        a=k/24*6.283;e=np.array([np.cos(a),0,np.sin(a)]);petal(P,e*.535+[0,.205,0],e,.068,.115,-1);a=(k+.5)/24*6.283;e=np.array([np.cos(a),0,np.sin(a)]);petal(P,e*.535+[0,.235,0],e,.068,.110,1)
    # spout
    from stone import loft
    for z0,z1,w0,w1 in((.60,1.05,.13,.075),):
        V=[];xs=np.linspace(z0,z1,14)
        for x in xs:
            t=(x-z0)/(z1-z0);w=w0*(1-t)+w1*t;V+=[[x,.34,-w],[x,.465,-w],[x,.465,-w*.45],[x,.425,-w*.32],[x,.425,w*.32],[x,.465,w*.45],[x,.465,w],[x,.34,w]]
        F=[]
        for i in range(13):
            for j in range(8):a=i*8+j;b=i*8+(j+1)%8;F+=[[a,b,a+8],[b,b+8,a+8]]
        F+=[[104,105,106],[104,106,107],[104,107,108],[104,108,109],[104,109,110],[104,110,111]];V=np.array(V);put(P,V,np.array(F)[:,::-1])
    sh=[(.30,.44),(.30,.50)]+[(.262,.50+.56*t) for t in np.linspace(0,1,8)]+[(.262*np.cos(a),1.06+.20*np.sin(a)) for a in np.linspace(0,np.pi/2,18)[1:-1]]+[(.0008,1.26)];at(P,L(sh,96),[0,0,0])
    # ash lines and red mark facing the hall (local +z)
    for k in range(3):
        y=.86+k*.040;pts=[[np.sin(a)*.264,y+.006*np.cos(a*2),np.cos(a)*.264] for a in np.linspace(-.85,.85,9)];at(P,tube(pts,[.004]+[.0105]*7+[.004],'x','head',8,.3),[0,0,0],None,1.,'ash')
    at(P,ball([0,0,0],.024,'x','head',(1,1,.35),16),[0,.90,.268],None,1.,'kum')
    garland(P,[[np.sin(a)*.285,.60-.05*np.cos(a),np.cos(a)*.285] for a in np.linspace(-np.pi,np.pi,17)],.022);garland(P,[[np.sin(a)*.10,1.245+.012,np.cos(a)*.10] for a in np.linspace(-np.pi,np.pi,9)],.020,('jas','red'));g=np.random.default_rng(9)
    for k in range(46):a=g.uniform(0,6.283);r=g.uniform(.34,.60);b=ball([0,0,0],.021,'x','head',(1,.4,1),7);at(P,b,[np.cos(a)*r,.468,np.sin(a)*r],None,1.,['mari','jas','red','leaf'][k%4])
    # copper vessel on three chains, dripping water
    at(P,L([(.001,-.13),(.02,-.12),(.09,-.09),(.14,-.03),(.15,.03),(.12,.08),(.10,.10),(.125,.115),(.12,.12),(.09,.10),(.001,.09)],48),[0,1.82,0],None,1.,'copper')
    for k in range(3):a=k*2.094;at(P,tube([[np.cos(a)*.115,1.93,np.sin(a)*.115],[0,2.88,0]],[.006,.006],'x','head',6),[0,0,0],None,1.,'copper')
    return P
MAT={'stone':((.045,.047,.052),.30),'mari':((.85,.33,.02),.85),'jas':((.86,.83,.72),.85),'red':((.52,.03,.03),.85),'leaf':((.10,.22,.05),.8),'ash':((.80,.78,.74),.95),'kum':((.58,.03,.02),.9),'copper':((.72,.33,.16),.35,1.)}
import pickle
def dec(v,f,n):
    if len(f)<=n:return v,f
    me=bpy.data.meshes.new('q');me.from_pydata(v.tolist(),[],f.tolist());bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0002);bm.to_mesh(me);bm.free();o=bpy.data.objects.new('q',me);bpy.context.collection.objects.link(o);m=o.modifiers.new('d','DECIMATE');k=sum(len(p.vertices)-2 for p in me.polygons);m.ratio=min(1,n/k);dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(o.evaluated_get(dg));e.calc_loop_triangles();V=np.array([q.co for q in e.vertices]);F=np.array([t.vertices for t in e.loop_triangles]);bpy.data.objects.remove(o);return V,F
if __name__=='__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True);G=GLB();mt={k:G.material(k,c[0],c[1],c[2] if len(c)>2 else 0) for k,c in MAT.items()};roots=[]
    for n,fn,bud in(('linga',linga,60000),('vishnu',vishnu,95000),('surya',surya,95000),('ganesha',ganesha,70000)):
        if len(sys.argv)>1 and n not in sys.argv[1:]:continue
        PP=fn();by={}
        for v,f,m in PP:by.setdefault(m,[]).append((v,f))
        tot=sum(len(f) for v,f,m in PP if m=='stone');L=[]
        for m,q in by.items():
            V=[];F=[];o=0
            for v,f in q:
                if m=='stone' and tot>bud and len(f)>1500:v,f=dec(v,f,int(len(f)*bud/tot))
                V.append(v);F.append(np.asarray(f)+o);o+=len(v)
            L.append(Part(np.vstack(V),np.vstack(F),None,None,m))
        ao=bake_ao(L,24,.30);pr=[]
        for p,a in zip(L,ao):pr.append(G.prim(p.v,weldnormals(p.v,p.f),p.f,mt[p.mat],None,np.repeat(np.clip(a,0,1)[:,None],3,1)))
        roots.append(G.node(name=n,mesh=G.mesh(n,pr)));print(n,'tris',sum(len(p.f) for p in L),'height',max(p.v[:,1].max() for p in L).round(2),flush=True)
    G.j['scenes'][0]['nodes']=roots;G.save('../assets_src/models/gods.glb')
