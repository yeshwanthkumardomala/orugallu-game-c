"""Kakatiya torana of Orugallu (Warangal Fort). Proportions measured from an 1870s survey photograph with a man for scale
(DPLA / Wikimedia Commons, public domain) and checked against modern photographs; all carving is drawn here, nothing is copied from a picture.
Frame: X across the gate, Y up, Z through it. Metres."""
import bpy,numpy as np,sys,json,os
from PIL import Image
from scipy.ndimage import gaussian_filter as G
from scipy.ndimage import map_coordinates
src=open('sculpt.py').read();exec(src.split("clear();S={}")[0])
from stone import *
R=640;N_=2048;H=np.zeros((N_,N_),np.float32);PAN={}
def pan(n,x,y,w,h):PAN[n]=(x,y,w,h)
for a in[('A',0,0,640,704),('B',640,0,352,704),('C',992,0,256,704),('E',1248,0,416,416),('D',1664,0,384,384),('F',0,704,480,992),('K',480,704,896,896),('G',1376,704,576,608),('H',0,1696,2048,128),('I',0,1824,2048,160)]:pan(*a)
class Pen:
    """relief drawn as rounded strokes; panel units are 0..w,0..h in metres, y up"""
    def __init__(s,n):s.x,s.y,s.w,s.h=PAN[n];s.W=s.w/R;s.Hh=s.h/R
    def dot(s,x,y,r,h=1.,sq=1.):
        px,py,pr=x*R,s.h-y*R,r*R;x0,x1,y0,y1=[int(v) for v in(max(0,px-pr-1),min(s.w,px+pr+2),max(0,py-pr*sq-1),min(s.h,py+pr*sq+2))]
        if x1<=x0 or y1<=y0:return
        yy,xx=np.mgrid[y0:y1,x0:x1];d=1-((xx-px)/pr)**2-((yy-py)/pr/sq)**2;q=H[s.y+y0:s.y+y1,s.x+x0:s.x+x1];np.maximum(q,np.sqrt(np.clip(d,0,1))**.8*h,out=q)
    def line(s,P,r0,r1=None,h=1.):
        P=np.array(P,float);r1=r0 if r1 is None else r1
        if len(P)>2:
            t=np.linspace(0,1,len(P));u=np.linspace(0,1,40);from scipy.interpolate import CubicSpline;P=CubicSpline(t,P)(u)
        L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];n=max(3,int(L[-1]/(min(r0,max(r1,.004))*.35)));q=np.linspace(0,L[-1],n)
        for k,(a,b) in enumerate(zip(np.interp(q,L,P[:,0]),np.interp(q,L,P[:,1]))):t=k/(n-1);s.dot(a,b,r0+(r1-r0)*t,h*(.75+.25*min(1,(r0+(r1-r0)*t)/r0)))
    def curl(s,x,y,r,a0,sg=1,w=.018,turn=1.25,h=.9):
        t=np.linspace(0,1,60);s.line(np.stack([x+np.cos(a0+sg*t*turn*6.283)*r*(1-t*.9),y+np.sin(a0+sg*t*turn*6.283)*r*(1-t*.9)],1)[::6],w,w*.6,h);s.dot(x,y,w*1.3,h*1.1)
    def beads(s,P,r,h=.95):
        P=np.array(P,float);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))]
        for q in np.arange(0,L[-1],r*1.75):s.dot(np.interp(q,L,P[:,0]),np.interp(q,L,P[:,1]),r,h)
    def rect(s,x0,y0,x1,y1,h):H[s.y+int(s.h-y1*R):s.y+int(s.h-y0*R),s.x+int(x0*R):s.x+int(x1*R)]=np.maximum(H[s.y+int(s.h-y1*R):s.y+int(s.h-y0*R),s.x+int(x0*R):s.x+int(x1*R)],h)
def leaf(p,x,y,a,L,w=.03):
    """a flame leaf ending in a small curl"""
    d=np.array([np.cos(a),np.sin(a)]);n=np.array([-d[1],d[0]]);b=np.array([x,y]);p.line([b,b+d*L*.5+n*L*.12,b+d*L*.85+n*L*.02],w,w*.7);e=b+d*L*.85+n*L*.02;p.curl(e[0]-n[0]*w*1.4,e[1]-n[1]*w*1.4,w*1.5,a+1.57,-1,w*.55,1.1)
def uloop(p,cx,top,w,dp,r=.013,n=3):
    for k in range(n):
        q=w/2-k*r*2.3;t=np.linspace(-1,1,40);p.beads(np.stack([cx+q*np.sign(t)*np.abs(t)**.55,top-(dp-k*r*2.2)*(1-np.abs(t)**3.2)],1),r)
def draw():
    # A: hindquarters of a rearing beast; its tail becomes a spray of leaves
    p=Pen('A');W,h=p.W,p.Hh
    p.line([(.98,.42),(.86,.40),(.76,.42)],.17,.15);p.line([(.80,.36),(.73,.25),(.80,.14),(.76,.06)],.10,.045);p.line([(.76,.05),(.67,.05)],.04,.03);p.line([(.93,.33),(.95,.15),(.93,.05)],.07,.04)
    p.line([(.72,.46),(.58,.36),(.40,.36),(.22,.47),(.13,.66),(.13,.84)],.055,.050)
    for t in np.linspace(.05,1,11):
        q=np.array([(.60,.37),(.40,.36),(.22,.47),(.13,.66),(.15,.88)]);i=min(3,int(t*4));f=t*4-i;b=q[i]*(1-f)+q[i+1]*f;leaf(p,b[0]+.04,b[1]+.05,1.25-t*.35+.2*np.sin(t*20),.30+.20*np.sin(t*3.14),.030)
    for x,y,r,sg in((.62,.62,.060,1),(.44,.62,.075,-1),(.30,.74,.07,1),(.66,.86,.075,-1),(.46,.92,.085,1),(.26,.98,.06,-1),(.80,.98,.06,1),(.60,1.02,.05,1)):p.curl(x,y,r*1.25,.6+x*3,sg,.028,1.6,1.05);[leaf(p,x+np.cos(a_)*r,y+np.sin(a_)*r,a_,.11,.022) for a_ in(1.0+x,2.4+x,4.2+x)]
    # B: the forepart, rearing toward the middle
    p=Pen('B');p.line([(.04,.30),(.20,.42),(.30,.62),(.27,.80)],.16,.085);p.line([(.27,.80),(.22,.92),(.30,.99)],.075,.06);p.dot(.31,.97,.085,1.1,.8);p.line([(.36,.95),(.46,.99),(.49,1.05)],.035,.02);p.line([(.36,.93),(.45,.90)],.03,.02);p.dot(.33,1.0,.016,1.4)
    p.line([(.33,.62),(.45,.66),(.47,.78)],.045,.03);p.line([(.33,.52),(.46,.50),(.48,.40)],.045,.03);p.line([(.16,.34),(.26,.18),(.20,.05),(.32,.04)],.085,.035)
    for k in range(6):p.curl(.17+.01*k,.62+k*.055,.035,.4*k,1,.012,1.1,1.)
    p.beads([(.19,.78),(.28,.72),(.36,.76)],.012)
    # C: tapering spire with creeper roundels
    p=Pen('C');p.rect(0,0,.4,1.1,.14)
    for k in range(5):
        y=.16+k*.195;sg=1 if k%2 else -1;p.curl(.2,y,.115,1.57*sg,sg,.026,1.5,1.1);p.dot(.2,y,.034,1.2);p.line([(.2+sg*.13,y-.05),(.2+sg*.14,y+.05),(.2,y+.115)],.024,.018,.9)
        for q in range(3):leaf(p,.2-sg*.12,y-.03+q*.05,1.57+sg*(1.0-q*.3),.07,.015)
    p.line([(.08,.05),(.2,.02),(.32,.05)],.035,.03);
    for x in(.022,.378):p.line([(x,0),(x,1.1)],.015,.015,.8)
    # E: squat bearer holding up the beam
    p=Pen('E');p.dot(.325,.29,.118,1.1,.95);p.dot(.325,.40,.10,1.);p.dot(.325,.525,.062,1.2,1.05);p.dot(.325,.585,.055,.9,.6)
    for z in(-1,1):
        p.line([(.325+z*.08,.44),(.325+z*.19,.41),(.325+z*.20,.55),(.325+z*.155,.62)],.036,.026);p.dot(.325+z*.15,.62,.036,1.);p.line([(.325+z*.07,.21),(.325+z*.21,.24)],.068,.058);p.line([(.325+z*.21,.24),(.325+z*.17,.06)],.05,.032);p.line([(.325+z*.17,.045),(.325+z*.23,.04)],.026,.02);p.dot(.325+z*.075,.505,.020,1.1);p.dot(.325+z*.024,.533,.010,1.5);p.beads([(.325+z*.205,.50),(.325+z*.225,.47)],.012)
        for k in range(5):p.line([(.325+z*(.10+k*.012),.24-k*.03),(.325+z*(.25),.22-k*.035)],.006,.005,1.1)
    p.beads([(.255,.45),(.29,.405),(.325,.39),(.36,.405),(.395,.45)],.011,1.25);p.beads([(.21,.215),(.325,.175),(.44,.215)],.012,1.25);p.line([(.30,.512),(.35,.512)],.007,.007,1.4)
    # D: triple bead garland with a tassel between two drops
    p=Pen('D');uloop(p,.30,.52,.46,.42,.020,3);p.beads([(.30,.53),(.30,.24)],.018);p.dot(.30,.205,.028,1.1);
    for z in(-1,1):p.line([(.30+z*.27,.55),(.30+z*.16,.565),(.30+z*.09,.53)],.022,.012);p.beads([(.30+z*.275,.52),(.30+z*.275,.10)],.013)
    # F: tall pillar panel, strings of beads in two ranks
    p=Pen('F');p.rect(0,0,.75,1.55,.10)
    for x in(.015,.735):p.line([(x,0),(x,1.55)],.015,.015,.6)
    for y in(.015,1.535):p.line([(0,y),(.75,y)],.015,.015,.6)
    p.line([(.06,1.45),(.69,1.45)],.022,.022,.8);p.line([(.06,.77),(.69,.77)],.022,.022,.8)
    for y0 in(.10,.86):
        for cx in(.215,.535):
            uloop(p,cx,y0+.52,.24,.47,.0135,3);p.beads([(cx,y0+.54),(cx,y0+.16)],.013);p.dot(cx,y0+.13,.020,1.)
        for x in(.05,.375,.70):p.beads([(x,y0+.52),(x,y0+.08)],.014);p.dot(x,y0+.045,.024,1.)
    # G: flame of leaves between two scrolls
    p=Pen('G')
    for t in np.linspace(0,1,9):
        w_=.20*(1-t)**.8+.012
        for z in(-1,1):p.curl(.45+z*w_*.75,.10+t*.72,.045*(1-.5*t)+.012,1.57-z*1.0,z,.013,1.3)
    p.line([(.45,.04),(.45,.93)],.045,.010);p.line([(.18,.05),(.33,.40),(.43,.90)],.015,.010,.8);p.line([(.72,.05),(.57,.40),(.47,.90)],.015,.010,.8)
    for z in(-1,1):p.curl(.45+z*.33,.17,.075,0,z,.016,1.5);p.curl(.45+z*.33,.40,.050,1,-z,.013,1.4);p.line([(.45+z*.15,.06),(.45+z*.42,.05)],.018,.012)
    # K: leafy scroll for the sides of the curved brackets
    p=Pen('K');rg=np.random.default_rng(3)
    for i in range(5):
        for j in range(5):x,y=.14+i*.28+(j%2)*.09,.14+j*.28;p.curl(x,y,.105,rg.uniform(0,6),1 if (i+j)%2 else -1,.021,1.6);[leaf(p,x+np.cos(a)*.10,y+np.sin(a)*.10,a,.09,.016) for a in rg.uniform(0,6.28,3)]
    # H, I: running friezes, both repeat across the sheet
    p=Pen('H');n=16
    for i in range(n):cx=(i+.5)*3.2/n;[p.line([(cx+a*.085,.10+b*.075),(cx+c*.085,.10+d*.075)],.010,.010,.8) for a,b,c,d in((-1,0,0,1),(0,1,1,0),(1,0,0,-1),(0,-1,-1,0))];p.dot(cx,.10,.026,1.);p.dot(cx+.1,.10,.014,.8)
    p=Pen('I');n=8
    for i in range(n):cx=(i+.5)*3.2/n;sg=1 if i%2 else -1;p.curl(cx,.125,.092,1.57*sg,sg,.022,1.5);p.dot(cx+.2,.125,.03,.8);[leaf(p,cx+sg*.03+q*.05-.05,.125+sg*.09,1.57*sg+q*.5-.5,.05,.012) for q in range(3)];p.line([(cx-.2,.125-sg*.09),(cx-.1,.125-sg*.10),(cx,.125-sg*.085)],.013,.013,.8)
draw();raw=G(H,1.6);f=np.random.default_rng(5);wear=G(f.normal(size=raw.shape),2.2)*.10+G(f.normal(size=raw.shape),12)*.35;A=raw+wear*.5
k=26.;nx=(np.roll(A,1,1)-np.roll(A,-1,1))*k*.5;ny=(np.roll(A,-1,0)-np.roll(A,1,0))*k*.5;nm=np.stack([nx,ny,np.ones_like(nx)],-1);nm/=np.linalg.norm(nm,axis=-1,keepdims=True);ao=np.clip(1-(G(A,16)-A)*.95-(G(A,5)-A)*.9,.28,1.06)
st=np.array(Image.open('raw/tex/rock_surface_Diffuse.jpg').convert('RGB').resize((2048,2048)),float)/255;g=st.mean(2,keepdims=True);st=(g+(st-g)*.35);st=st/st.mean()*.5
OUT='../assets_src/';Image.fromarray(np.uint8(np.clip(st*ao[...,None],0,1)*255)).save(OUT+'textures/torana_d.jpg',quality=90);Image.fromarray(np.uint8((nm*.5+.5)*255)).save(OUT+'textures/torana_n.jpg',quality=92)
B=Bag();COL=[]
def P_(n,cx,cy,z,w,h,face=1,flip=False,depth=.06,res=.022,crop=(0,0,1,1),taper=0,m='trimtor',lean=0):
    """lay a relief panel on a wall: truly displaced, with the fine carving in the normal map"""
    x,y,pw,ph=PAN[n];nu,nv=max(2,int(w/res)),max(2,int(h/res));u,v=np.meshgrid(np.linspace(0,1,nu+1),np.linspace(0,1,nv+1));uu=crop[0]+(crop[2]-crop[0])*(1-u if flip else u);vv=crop[1]+(crop[3]-crop[1])*v
    U=(x+.5+uu*(pw-1))/N_;T=(y+ph-.5-vv*(ph-1))/N_;d=map_coordinates(G(raw,3),[T*N_,U*N_],order=1)*depth;e=np.minimum(1,np.minimum(np.minimum(u,1-u)*nu,np.minimum(v,1-v)*nv)/1.2);d=d*e
    X=(u-.5)*w*(1-taper*v);Y=v*h;Z=d-lean*v;V=np.stack([X,Y,Z],-1).reshape(-1,3);F=[[j*(nu+1)+i,j*(nu+1)+i+1,(j+1)*(nu+1)+i+1,(j+1)*(nu+1)+i] for j in range(nv) for i in range(nu)]
    a={1:0,-1:np.pi,'e':np.pi/2,'w':-np.pi/2}[face];V=xf(V,(0,0,z),0);V=xf(V,(0,0,0),a);V+=np.array([cx,cy,0]);B.add(m,V,F,np.stack([U.ravel(),1-T.ravel()],1))
def both(n,cx,cy,z,w,h,**k):
    P_(n,cx,cy,z,w,h,1,**k);k=dict(k);k['flip']=not k.get('flip',False);P_(n,cx,cy,z,w,h,-1,**k)
def slab(x,y0,y1,hx,hz,z=0,prof=None,m='granite'):
    h=y1-y0;v,f=loft(rect(hx,hz,x,z),prof or [(y0,-.012),(y0+.012,0),(y1-.012,0),(y1,-.012)]);B.add(m,v,f)
def strip(n,x0,x1,y,h,z,rep=3.2,off=0):
    """running frieze on both faces"""
    for a in np.arange(x0,x1-1e-6,rep/4):
        b=min(a+rep/4,x1);c0=((a-x0+off)%rep)/rep;P_(n,(a+b)/2,y,z,b-a,h,1,depth=.02,res=.05,crop=(c0,0,c0+(b-a)/rep,1));P_(n,(a+b)/2,y,z,b-a,h,-1,depth=.02,res=.05,crop=(c0,0,c0+(b-a)/rep,1))
def mini(x,z,y,h,r=.055):
    v,f=lathe([(0,r*1.25),(.10*h,r*1.25),(.12*h,r*.85),(.40*h,r*.80),(.43*h,r*1.2),(.50*h,r*1.2),(.53*h,r*.75),(.70*h,r*.7),(.74*h,r*1.15),(.82*h,r*1.35),(.86*h,r*1.0),(.88*h,r*1.55),(h,r*1.55)],8);B.add('granite',xf(v,(x,y,z)),f)
PX=[-4.2,-2.57,2.57,4.2];a=.60
def pillar(x):
    pl=star(a,2,.075);pr=[(-.6,0),(2.40,0),(2.41,-.045),(2.47,-.045),(2.48,.02),(2.56,.02),(2.57,-.05),(2.63,-.05),(2.64,.035),(2.72,.05),(2.80,.05),(2.86,.02),(2.87,-.03),(2.92,-.03),(2.93,.0),(3.22,.0),(3.23,-.05),(3.29,-.05),(3.30,.045),(3.40,.055),(3.50,.055),(3.51,.015),(3.72,.015),(3.73,.055),(3.80,.055),(3.88,.02),(3.89,-.05),(3.95,-.05),(3.96,.03),(4.06,.03),(4.07,-.02),(4.12,-.02),(4.13,.02),(4.22,.02),(4.23,-.05),(4.29,-.05),(4.30,.02),(4.36,.02),(4.37,0),(6.10,0),(6.11,-.06),(6.17,-.06),(6.18,.015),(6.27,.015),(6.28,-.035),(6.33,-.035),(6.34,0),(6.80,-.02),(6.81,-.10),(6.87,-.10),(6.88,-.01),(6.96,-.01),(6.97,-.10),(7.03,-.10),(7.04,-.005),(7.12,-.005),(7.13,-.09),(7.18,-.09),(7.19,.01),(7.40,.01)]
    v,f=loft(pl,pr);B.add('granite',v+[x,0,0],f)
    for fc in(1,-1,'e','w'):
        dx=0;Z=a+.004;P_('F',x,4.44,Z,.78,1.58,fc,depth=.045,res=.030);P_('G',x,6.36,Z-.004,.84,.90,fc,depth=.075,res=.028)
        P_('I',x,2.955,Z,.80,.24,fc,depth=.025,res=.05,crop=(0,0,.25,1));P_('H',x,3.535,Z+.012,.80,.17,fc,depth=.02,res=.05,crop=(0,0,.25,1))
    COL.append([x,0,a,a,-1,7.3])
    # capital: a wide flat cushion and cross-arms
    v,f=loft(star(.62,1,.09),[(7.28,0),(7.32,.05),(7.36,.05),(7.40,-.02),(7.46,-.02),(7.54,.13),(7.60,.17),(7.64,.17),(7.72,.04)]);B.add('granite',v+[x,0,0],f)
for x in PX:pillar(x)
# lower beam: a recessed strip that ties the capitals together, then the great carved beam
slab(0,7.42,7.76,4.80,.42);slab(0,7.36,7.50,4.78,.47);slab(0,7.62,7.74,5.0,.50);slab(0,7.72,7.92,5.15,.56);slab(0,7.92,8.38,5.13,.46);slab(0,8.38,8.52,5.16,.55,prof=[(8.38,-.03),(8.42,.0),(8.47,.03),(8.52,.03)])
strip('H',-5.13,5.13,7.745,.15,.562)
for x in PX:      # projections of the beam over each pillar, with paired colonnettes and a niche
    slab(x,7.70,7.94,.74,.68);slab(x,7.94,8.36,.68,.50);slab(x,8.35,8.55,.74,.66,prof=[(8.35,-.05),(8.40,0),(8.50,.03),(8.55,.03)]);strip('H',x-.72,x+.72,7.745,.15,.683)
    for z in(-1,1):
        for q in(-.56,-.36,.36,.56):mini(x+q,z*.56,7.94,.41)
    both('E' if abs(x)>3 else 'D',x,7.95,.505,.44,.42,depth=.07)
for s in(-1,1):   # garlands between the pairs, and on the short arm that carries the end block
    both('D',s*3.385,7.94,.465,.44,.43);both('D',s*5.02,7.94,.465,.24,.42,crop=(.12,0,.88,1))
for i in range(7):both('D',(i-3)*.515,7.935,.465,.505,.445)
# a solid heart behind the carved faces: without it the sky shows through the seams of the beam and the buds hang from nothing
CX=[(-1.93,1.93,7.34),(-4.74,-1.9,7.44),(1.9,4.74,7.44)]
for x0,x1,yb in CX:
    P0=np.array([[x,y,z] for x in(x0,x1) for y in(yb,8.46) for z in(-.405,.405)],float);B.add('granite',P0,[[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])
for i in range(7):  # lotus buds hanging beneath the middle span
    v,f=lathe([(0,.006),(.05,.035),(.12,.095),(.21,.165),(.29,.198),(.36,.195),(.42,.15),(.45,.105),(.47,.105),(.49,.165),(.53,.185),(.56,.185),(.59,.12),(.62,.12)],20);v[:,1]=v[:,1];B.add('granite',v+[(i-3)*.515,6.86,0],f)
    for k in range(8):t=k*np.pi/4;q=[(np.cos(t)*r*1.02+(i-3)*.515,6.86+y,np.sin(t)*r*1.02) for y,r in((.10,.08),(.21,.165),(.33,.198))]
for s in(-1,1):   # end blocks: a squat bearer between colonnettes, a goose on top
    x=s*5.56;slab(x,7.72,7.92,.50,.58);slab(x,7.92,8.38,.44,.46);slab(x,8.36,8.56,.50,.58,prof=[(8.36,-.05),(8.41,0),(8.51,.03),(8.56,.03)]);strip('H',x-.48,x+.48,7.745,.15,.583);both('E',x,7.925,.465,.56,.45,depth=.11,res=.017)
    P_('E',x,7.925,.445,.56,.45,'e' if s>0 else 'w',depth=.11,res=.017)
    for z in(-1,1):
        for q in(-.38,.38):mini(x+q,z*.50,7.92,.44,.062)
    # stepped corbel under the block, curved bracket, stepped foot against the pillar
    pr=[(6.86,-.24)];
    for k in range(6):y=6.86+k*.143;o=-.24+k*.044;pr+=[(y+.004,o),(y+.075,o+.035),(y+.080,o-.045),(y+.139,o-.045)]
    pr+=[(7.76,.0)];v,f=loft(rect(.46,.42),pr);B.add('granite',v+[s*5.60,0,0],f)
    for fc in(1,-1):P_('C',s*5.60,6.95,.33,.22,.70,fc,depth=.05,taper=.9,lean=-.10)
    C=np.array([(5.10,5.46,.27),(5.09,5.68,.30),(5.14,5.90,.31),(5.25,6.12,.27),(5.40,6.33,.21),(5.53,6.54,.19),(5.60,6.74,.21),(5.61,6.90,.24)]);t=np.linspace(0,1,len(C));from scipy.interpolate import CubicSpline
    C=CubicSpline(t,C)(np.linspace(0,1,26));T=np.gradient(C[:,:2],axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);nn=np.stack([T[:,1],-T[:,0]],1);O=np.vstack([C[:,:2]+nn*C[:,2:],(C[:,:2]-nn*C[:,2:])[::-1]]);O[:,0]*=s
    dz=.27;V=[];n=len(O);cc=O.mean(0)
    m=26
    for z,sh in((-dz,.03),(-dz+.03,0),(dz-.03,0),(dz,.03)):q=O.copy();q[:m]-=nn*[s,1]*sh;q[m:]+=(nn*[s,1])[::-1]*sh;V+=[[*p,z] for p in q]
    F=[[r*n+i,r*n+(i+1)%n,(r+1)*n+(i+1)%n,(r+1)*n+i] for r in range(3) for i in range(n)];B.add('granite',np.array(V),F+[[j,2*m-1-j,2*m-2-j,j+1] for j in range(m-1)]+[[3*n+j,3*n+j+1,3*n+2*m-2-j,3*n+2*m-1-j] for j in range(m-1)])
    x0,y0,pw,ph=PAN['K']
    for z,sg in((dz+.004,1),(-dz-.004,-1)):
        nu=7;q=np.array([[C[j,0]*s+nn[j,0]*s*C[j,2]*k*.88,C[j,1]+nn[j,1]*C[j,2]*k*.88] for j in range(m) for k in np.linspace(-1,1,nu)]);uv=np.stack([(x0+20+(np.abs(q[:,0])-4.7)*R*.8)/N_,(y0+ph-20-(q[:,1]-5.4)*R*.8)/N_],1);d=map_coordinates(G(raw,3),[uv[:,1]*N_,uv[:,0]*N_],order=1)*.045
        F=[[j*nu+i,j*nu+i+1,(j+1)*nu+i+1,(j+1)*nu+i] for j in range(m-1) for i in range(nu-1)];V=np.stack([q[:,0],q[:,1],z+d*sg],1);nrm=np.cross(V[F[0][1]]-V[F[0][0]],V[F[0][3]]-V[F[0][0]]);F=F if nrm[2]*sg>0 else [f[::-1] for f in F];B.add('trimtor',V,F,np.stack([uv[:,0],1-uv[:,1]],1))
    pr=[(4.62,-.17)]
    for k in range(5):y=4.62+k*.165;o=-.17+k*.036;pr+=[(y+.004,o),(y+.10,o+.03),(y+.105,o-.04),(y+.160,o-.04)]
    pr+=[(5.47,.0)];v,f=loft(rect(.30,.32),pr);B.add('granite',v+[s*5.09,0,0],f)
# upper storey: four little towers, beasts between them, an open arcade in the middle
def tower(x,out):
    y=8.55;hx=[.54,.50,.46,.42,.37,.31];hz=[.52,.48,.44,.40,.35,.30];hh=[.30,.28,.17,.15,.13,.12]
    for k in range(6):
        c=.10 if k<2 else .075;slab(x,y,y+hh[k]-c-.02,hx[k]-.07,hz[k]-.10);slab(x,y+hh[k]-c-.03,y+hh[k],hx[k],hz[k],prof=[(y+hh[k]-c-.03,-.06),(y+hh[k]-c-.005,-.012),(y+hh[k]-c+.02,0),(y+hh[k]-.045,-.004),(y+hh[k]-.022,-.028),(y+hh[k],-.045)])
        if k<2:
            for z in(-1,1):
                for q in(-.40,-.26,.26,.40):mini(x+q*(1-.07*k),z*(hz[k]-.055),y,hh[k]-c-.02,.036)
        y+=hh[k]
    for fc in(1,-1):P_('C',x,8.54,.50,.33,1.16,fc,depth=.05,taper=.48,lean=.20)
    v,f=loft(rect(.165,.46),[(8.53,0),(9.70,0)]);v[:,2]*=np.where(v[:,1]>9,.60/1.,1.06);v[:,0]*=np.where(v[:,1]>9,.52,1.);B.add('granite',v+[x,0,0],f)
for x in PX:tower(x,0)
for s in(-1,1):
    slab(s*3.385,8.50,9.62,.62,.20);slab(s*3.385,9.54,9.70,.66,.27);both('A',s*3.385,8.57,.202,.80,1.02,flip=s>0,depth=.15,res=.016)
    slab(s*1.86,8.50,9.62,.285,.20);both('B',s*1.80,8.57,.202,.46,1.02,flip=s>0,depth=.16,res=.015)
slab(0,8.52,8.60,2.1,.36);slab(0,8.98,9.06,1.64,.30);slab(0,9.54,9.70,2.16,.27)
def arch(cx,y0,w,h,r,dz):
    """one horseshoe opening in a plate"""
    th=np.linspace(-.62,np.pi+.62,22);cy=y0+.27;inn=np.vstack([[[cx+r*.72,y0]],np.stack([cx+np.cos(th)*r,cy+np.sin(th)*r],1),[[cx-r*.72,y0]]]);n=len(inn);A_=np.linspace(0,1,n);per=np.array([[cx+w/2,y0],[cx+w/2,y0+h],[cx-w/2,y0+h],[cx-w/2,y0]]);L=np.array([0,h,h+w,2*h+w]);o=np.stack([np.interp(A_*L[-1],L,per[:,k]) for k in(0,1)],1);V=[];F=[]
    for z in(dz,-dz):V+=[[*p,z] for p in inn]+[[*p,z] for p in o]
    for i in range(n-1):F+=[[i,n+i,n+i+1,i+1],[2*n+i+1,3*n+i+1,3*n+i,2*n+i],[i+1,2*n+i+1,2*n+i,i]]
    B.add('granite',np.array(V),F)
    for z in(1,-1):   # raised rim
        q=[];fr=[]
        for i,t in enumerate(th):q+=[[cx+np.cos(t)*rr,cy+np.sin(t)*rr,z*(dz+e)] for rr,e in((r,0),(r+.012,.045),(r+.062,.045),(r+.075,0))]
        for i in range(len(th)-1):
            for k in range(3):f_=[i*4+k,i*4+k+1,(i+1)*4+k+1,(i+1)*4+k];fr.append(f_ if z>0 else f_[::-1])
        B.add('granite',np.array(q),fr)
for i in range(6):
    x=(i-2.5)*.525;arch(x,9.05,.525,.56,.158,.15)
    v,f=lathe([(0,.02),(.03,.07),(.05,.055),(.09,.12),(.17,.155),(.24,.145),(.29,.085),(.32,.075),(.35,.12),(.39,.12)],16);B.add('granite',v+[x,8.60,0],f)
    if i<5:v,f=loft(rect(.055,.10),[(8.60,0),(8.98,0)]);B.add('granite',v+[x+.2625,0,0],f)
    v,f=lathe([(0,.095),(.10,.105),(.17,.075),(.20,.06),(.25,.07),(.29,.05),(.31,.01)],10);B.add('granite',v+[x,9.06,0],f)
# geese and rampant lions, modelled in the round
clear()
b=chain([[0,.22,-.18],[0,.25,.02],[0,.28,.18]],[.15,.18,.145],6,(.85,1,1.15))+chain([[0,.32,.24],[0,.50,.33],[0,.68,.29],[0,.80,.27]],[.105,.070,.056,.056],8)+[((0,.835,.30),.068,(.85,.9,1.2))]+chain([[0,.82,.37],[0,.79,.47],[0,.77,.53]],[.040,.028,.014],5)+chain([[.07,.08,.02],[.07,.01,.04]],[.045,.05],3)+chain([[-.07,.08,.02],[-.07,.01,.04]],[.045,.05],3)
for z in(-1,1):b+=chain([[z*.135,.32,.12],[z*.165,.27,-.06],[z*.13,.27,-.24]],[.075,.085,.05],6,(.45,1,1))
arcp=[[0,.24,-.22],[0,.26,-.36],[0,.42,-.50],[0,.62,-.52],[0,.78,-.42],[0,.80,-.28],[0,.70,-.22]]
b+=chain(arcp,[.105,.095,.080,.070,.060,.045,.03],10,(.7,1,1))
V,F=fin(meta(b,.022),2600,2,'goose');L=[(V,F)];from scipy.interpolate import CubicSpline as CS
q=CS(np.arange(7),arcp);
for t in np.linspace(.9,5.8,17):
    c,d=q(t),q(t,1);d/=np.linalg.norm(d);n=np.array([0,d[2],-d[1]]);n*=np.sign(np.dot(n,c-np.array([0,.52,-.33])));f_=1-.45*(t-.9)/4.9
    for z in(-.055,.055):L+=beads([c+n*.085*f_+[z,0,0]],.046*f_,7)
    L+=beads([c+n*.135*f_],.040*f_,7)
goose=join(L)
b=chain([[0,.36,-.20],[0,.46,-.06],[0,.62,.08]],[.095,.085,.115],7)+[((0,.80,.17),.088),((0,.785,.26),.055,(1.1,.8,1.1)),((0,.755,.31),.036,(1.2,.6,1)),((0,.715,.27),.030,(1.1,.5,1.1)),((-.052,.875,.16),.026),((.052,.875,.16),.026)]
for z in(-1,1):b+=chain([[z*.055,.34,-.20],[z*.085,.24,-.09],[z*.075,.12,-.20],[z*.075,.03,-.19],[z*.075,.02,-.11]],[.080,.055,.034,.030,.030],7)+chain([[z*.075,.60,.12],[z*.105,.50,.22],[z*.095,.53,.36],[z*.09,.56,.41]],[.050,.034,.026,.028],6)
b+=chain([[0,.36,-.28],[0,.44,-.40],[0,.62,-.42],[0,.74,-.34],[0,.70,-.27]],[.024,.022,.022,.026,.038],8)
for i in range(22):t=i/22*6.283;b+=[((np.cos(t)*.105,.79+np.sin(t)*.105,.115),.036),((np.cos(t+.14)*.10,.75+np.sin(t+.14)*.12,.05),.036)]
lion=fin(meta(b,.013),3000,1,'lion')
def turn(v,deg):return xf(v,(0,0,0),np.radians(deg))
def col(m,v,f):B.add(m,v,[list(map(int,q)) for q in f])
for s in(-1,1):
    col('statue',turn(goose[0]*1.0,-90*s)+[s*5.60,8.55,0],goose[1])          # they face each other across the gate
    col('statue',turn(lion[0]*.98,-90*s)+[s*5.24,6.27,0],lion[1]);col('statue',turn(lion[0]*.55,90*s)+[s*5.50,5.62,0],lion[1])
if __name__=='__main__':
    tot=0
    for m in B.q:v,f,u=B.merged(m);tot+=sum(len(q)-2 for q in f);print(m,sum(len(q)-2 for q in f),v.min(0).round(2),v.max(0).round(2))
    import bake;print(bake.run(B,'torana',float(sys.argv[1]) if len(sys.argv)>1 else .5,(),{'trimtor':(.28,.26,.235)},{'granite':.8,'trimtor':9,'statue':9}))
    json.dump({'col':[[round(float(x),3) for x in c] for c in COL]},open(OUT+'models/torana.json','w'))
