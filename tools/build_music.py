"""Music of the game: Telangana procession instruments, synthesised. Nothing is sampled or copied.
dappu  shallow frame drum: thick stick (open, ringing) and thin cane (dry slap)     dollu  barrel drum: deep left head, higher right head
tasha  small tight kettledrum: cane rolls      sannai / nadaswaram  conical double reeds, small and large      talam  hand cymbals, gajjelu  ankle bells
Tunes are written here in folk manner on pentatonic scales; they are not transcriptions of known songs."""
import numpy as np,subprocess,os,sys
from scipy.signal import lfilter,butter,fftconvolve,sosfilt
from scipy.ndimage import gaussian_filter1d
SR=44100;rg=np.random.default_rng(1163);T=lambda d:np.arange(int(d*SR))/SR
def bp(x,lo,hi,o=2):return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x)
def hp(x,f,o=2):return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def lp(x,f,o=2):return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x)
BESS=[1,1.594,2.136,2.296,2.653,2.918,3.156,3.501,3.600,4.060,4.602,5.131,5.68,6.21]
def skin(f0,amps,decs,dur,glide=.10,gt=.02,click=.5,cl=(1800,7000),ct=.004,body=(),drive=1.,det=.006):
    t=T(dur);g=1+glide*np.exp(-t/gt);y=np.zeros_like(t)
    for r,a,d in zip(BESS,amps,decs):
        f=f0*r*(1+rg.normal()*det);ph=2*np.pi*np.cumsum(f*g)/SR+rg.uniform(0,.6);y+=a*np.exp(-t/d)*np.sin(ph)
        if a>.3:y+=a*.35*np.exp(-t/(d*.8))*np.sin(ph*1.013+1)          # the skin is never even: each mode beats with a twin
    y*=1-np.exp(-t/.0006);n=rg.normal(size=len(t))*np.exp(-t/ct);y+=click*bp(n,*cl)*1.6
    for f,a,d in body:y+=a*np.exp(-t/d)*np.sin(2*np.pi*f*t)
    return np.tanh(y*drive)/max(np.tanh(drive),.3)
def dappu(k,v=1.):
    u=rg.uniform(.985,1.015)
    if k=='D':return v*skin(172*u,[.75,1.,.85,.65,.7,.55,.45,.35,.3,.28,.2,.16,.1],[.11,.17,.16,.14,.13,.11,.10,.08,.07,.06,.05,.045,.04],.6,.13,.015,.75,(1500,6500),.005,[(820,.18,.018)],1.5)
    if k=='d':return v*.55*skin(172*u,[.8,1.,.7,.5,.5,.35,.25],[.09,.13,.12,.10,.09,.07,.06],.45,.08,.015,.4,(1200,4500),.004,(),1.1)
    if k=='t':return v*.62*skin(188*u,[.05,.12,.25,.3,.5,.55,.6,.55,.5,.5,.45,.4,.35,.3],[.03,.04,.045,.045,.05,.05,.045,.04,.035,.035,.03,.03,.025,.02],.22,.04,.01,1.1,(2600,9000),.003,(),1.2)
    return v*.8*skin(150*u,[1.,.4,.2,.1],[.075,.05,.04,.03],.3,.16,.02,.45,(700,2600),.006,(),1.2)      # 'm': damped by the hand
def dollu(k,v=1.):
    u=rg.uniform(.99,1.01)
    if k=='B':return v*1.15*skin(64*u,[1.,.42,.20,.10,.06],[.36,.20,.12,.08,.06],1.1,.55,.030,.35,(300,1400),.007,[(118,.30,.14)],1.4)
    if k=='b':return v*.7*skin(66*u,[1.,.35,.15],[.22,.13,.08],.7,.40,.028,.2,(250,1000),.008,[(118,.2,.10)],1.1)
    return v*.7*skin(205*u,[.8,1.,.55,.4,.3,.2],[.11,.13,.09,.07,.06,.05],.45,.10,.015,.6,(900,4200),.005,[(118,.25,.09)],1.3)          # 'n': right head, hand
def tasha(k,v=1.):
    u=rg.uniform(.985,1.015);a=[.6,1.,.9,.8,.7,.6,.5,.4,.35,.3,.2]
    if k=='X':return v*.85*skin(455*u,a,[.055,.07,.06,.055,.05,.045,.04,.035,.03,.025,.02],.3,.07,.008,1.2,(2500,9500),.0035,[(1350,.12,.02)],1.5)
    return v*.36*skin(470*u,a,[.030,.036,.032,.03,.026,.024,.02,.018,.016],.14,.03,.006,1.1,(3000,10000),.0025,(),1.1)
def talam(op,v=1.):
    d=.9 if op else .10;t=T(1.6 if op else .25);y=sum(a*np.exp(-t/(d*q))*np.sin(2*np.pi*f*(1+rg.normal()*.002)*t+rg.uniform(0,6)) for f,a,q in((2630,.5,1),(2648,.4,.9),(4170,.45,.7),(5390,.4,.6),(6810,.3,.45),(8260,.22,.35),(9900,.15,.25)));return v*.16*(y+hp(rg.normal(size=len(t))*np.exp(-t/.004),5000)*.6)
def gajje(v=1.):
    t=T(.35);y=np.zeros_like(t)
    for _ in range(9):s=int(rg.uniform(0,.05)*SR);f=rg.uniform(4200,7600);q=t[:len(t)-s];y[s:]+=rg.uniform(.3,1)*np.exp(-q/rg.uniform(.02,.06))*np.sin(2*np.pi*f*q)
    return v*.07*y
class Mix:
    def __init__(s,sec,tail=3.):s.n=int(round(sec*SR));s.L=np.zeros((s.n+int(tail*SR),2));s.W=np.zeros_like(s.L)
    def hit(s,t,x,pan=0.,g=1.,wet=.22,hum=.003):
        i=max(0,int((t+rg.normal()*hum)*SR));x=x[:len(s.L)-i];a=(pan+1)*np.pi/4;q=np.stack([x*np.cos(a),x*np.sin(a)],1)*g;s.L[i:i+len(x)]+=q;s.W[i:i+len(x)]+=q*wet
    def out(s,name,level=-15.,room=1.3):
        t=T(room);ir=np.stack([lp(rg.normal(size=len(t))*np.exp(-t/(room*.20)),4200) for _ in(0,1)],1);ir[:int(.012*SR)]*=0
        for d,g in((.017,.5),(.029,.36),(.043,.26),(.061,.18)):ir[int(d*SR),0]+=g*6;ir[int((d+.004)*SR),1]+=g*6
        ir/=np.sqrt((ir**2).sum(0));w=np.stack([fftconvolve(s.W[:,k],ir[:,k])[:len(s.L)] for k in(0,1)],1);y=s.L+w
        z=y[:s.n].copy();r=y[s.n:];
        while len(r):z[:min(len(r),s.n)]+=r[:s.n];r=r[s.n:]              # what rings past the end belongs to the start: a true loop
        z=np.vstack([z[-SR:],z]);z=hp(z.T,38).T;z=z+.75*hp(z.T,1300,1).T;z=z[SR:];rms=np.sqrt((z**2).mean());z*=10**(level/20)/rms;e=gaussian_filter1d(np.abs(z).max(1),SR*.004,mode='wrap');c=np.minimum(1,(.55/np.maximum(e,1e-6))**.45);z*=c[:,None];z=np.tanh(z*1.05)*.94
        m=int(.25*SR);w_=np.vstack([z[-m:],z,z[:m]]);p=f'../public/assets/a/{name}.mp3';os.makedirs(os.path.dirname(p),exist_ok=True);pcm=(np.clip(w_,-1,1)*32767).astype('<i2').tobytes()
        subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','112k',p],input=pcm,check=True);print(name,'%.3f s'%(s.n/SR),'peak %.2f'%np.abs(z).max(),'rms %.1f dB'%(20*np.log10(np.sqrt((z**2).mean()))),os.path.getsize(p)//1024,'KB','seam',round(float(np.abs(z[0]-z[-1]).max()),4));return s.n/SR
def reed(m,notes,kind='sannai',tonic=293.66,scale=(0,2,4,7,9),g=.3,pan=0.,wet=.4,det=1.,late=0.,flat=False):
    """notes: (start s, length s, degree or None, ornament) ; ornaments: '' plain, 'v' vibrato, 'g' wide shake, '/' slide up from below, '\\' fall, 't' quick turn"""
    n=len(m.L);f=np.zeros(n);a=np.zeros(n);last=None;deg=lambda d:12*(d//len(scale))+scale[int(d)%len(scale)]
    for st,ln,d,o in notes:
        if d is None:continue
        st=max(0,st+late+rg.normal()*.006);i,j=int(st*SR),min(n,int((st+ln)*SR));L=j-i
        if L<200:continue
        t=np.arange(L)/SR;s=np.full(L,float(deg(d)))
        if last is not None and st-last[0]<.09:s+=(last[1]-deg(d))*np.exp(-t/.022)            # fingers slide between joined notes
        if '/' in o:s-=2.2*np.exp(-t/.055)
        if '\\' in o:s-=2.5*np.clip((t-(ln-.12))/.12,0,1)**2
        if 'g' in o:s+=np.clip(t/.10,0,1)*.62*np.sin(2*np.pi*5.4*t)+.2
        if 't' in o:s+=np.where(t<.055,deg(d+1)-deg(d),np.where(t<.11,0,np.where(t<.165,deg(d-1)-deg(d),0)))*1.
        dp=.16 if 'v' in o else .05;s+=dp*np.clip((t-.12)/.25,0,1)*np.sin(2*np.pi*(5.7+rg.normal()*.2)*t+rg.uniform(0,6))
        e=np.minimum(1,t/.018)*np.minimum(1,(ln-t)/.030)*(.86+.14*np.exp(-t/.07))*(1+.10*np.sin(np.pi*np.clip(t/ln,0,1)));f[i:j]=s;a[i:j]=np.maximum(a[i:j],np.clip(e,0,None));last=(st+ln,deg(d))
    on=a>0;f=np.where(on,f,np.nan);ix=np.arange(n);f=np.interp(ix,ix[on],f[on]);f=gaussian_filter1d(f,SR*.004);a=gaussian_filter1d(a,SR*.004)
    j=np.interp(np.arange(n),np.arange(0,n+400,400),gaussian_filter1d(rg.normal(size=n//400+2),3.3));j/=j.std();hz=tonic*det*2**((f+.045*j)/12);ph=2*np.pi*np.cumsum(hz)/SR
    F={'sannai':[(1150,420,1.),(2850,700,.85),(4300,900,.35)],'nadaswaram':[(820,330,1.),(1550,450,.8),(2900,800,.42)],'ottu':[(700,300,1.),(1500,500,.45)]}[kind]
    env=lambda q:.10+sum(p*np.exp(-((q-c)/w)**2) for c,w,p in F);y=np.zeros(n);shim=1+.10*gaussian_filter1d(rg.normal(size=n),SR*.006)*6
    for k in range(1,27):
        q=hz*k;A=env(q)*(1/k**.42)*np.clip((13000-q)/3000,0,1)*(a**(1+.05*k));y+=A*np.sin(ph*k+k*k*.7)
    y*=np.clip(shim,.7,1.3);y+=bp(rg.normal(size=n),900,4200)*a*.05*np.abs(y).max();y=np.tanh(y/np.percentile(np.abs(y[on]),99)*1.15);m.hit(0,y,pan,g,wet,0)
def seq(lines,beat,t0=0,rep=1,tr=0):
    """lines: bars of (degree, eighths[, ornament])"""
    out=[];t=t0
    for _ in range(rep):
        for bar in lines:
            for q in bar:d,l=q[:2];o=q[2] if len(q)>2 else '';ln=l*beat/2;out.append((t,ln*(.94 if l<3 else .97),None if d is None else d+tr,o+('v' if l>=3 and 'g' not in o else '')));t+=ln
    return out,t
def drums(m,fn,pat,bar,beat,g,pan,acc=None,v=1.,steps=16,wet=.2):
    g*={'dappu':1.4,'tasha':1.55,'dollu':.80}[fn.__name__]                # small speakers lose the deep drum: let the dry sticks carry the rhythm
    for i,c in enumerate(pat.replace(' ','').replace('|','')):
        if c!='.':a=(1.12 if i%4==0 else .95)*rg.uniform(.9,1.08);m.hit(bar+i*beat*4/steps,fn(c,v*a),pan,g,wet)
def roll(m,t0,t1,step,v0,v1,g=.3,pan=.3,acc=6):
    k=0;t=t0
    while t<t1:u=(t-t0)/(t1-t0);v=v0+(v1-v0)*u;m.hit(t,tasha('X' if k%acc==0 else 'x',v*rg.uniform(.85,1.1)),pan,g);t+=step;k+=1
D=lambda b:60/b
# ---------------------------------------------------------------- the tunes
A=[[(3,1),(4,1),(5,2,'t'),(4,1),(3,1),(2,2)],[(2,1),(3,1),(4,2),(3,1),(2,1),(1,2)],[(1,1),(2,1),(3,2,'t'),(2,1),(1,1),(0,2)],[(0,1),(1,1),(2,1),(1,1),(0,4)]]
Bq=[[(5,3,'/'),(6,1),(7,2,'t'),(6,2)],[(6,1),(5,1),(4,2),(5,4)],[(5,1),(4,1),(3,2),(4,1),(3,1),(2,2)],[(1,1),(2,1),(1,1),(-1,1),(0,4)]]
Cq=[[(0,1),(0,1),(2,1),(3,1),(3,2),(4,1),(3,1)],[(2,1),(2,1),(3,1),(4,1),(5,4,'g')],[(5,1),(6,1),(5,1),(4,1),(3,1),(4,1),(3,1),(2,1)],[(1,2),(2,1),(1,1),(0,4)]]
P1=[[(0,2),(2,1),(3,1),(4,3,'/'),(3,1)],[(4,1),(5,1),(4,1),(3,1),(2,4,'g')],[(2,1),(3,1),(4,1),(5,1),(7,2,'/'),(6,1),(5,1)],[(4,1),(3,1),(2,1),(1,1),(0,4)]]
P2=[[(5,2,'/'),(5,1),(6,1),(7,2),(5,2)],[(4,1),(5,1),(4,1),(3,1),(4,4)],[(3,1),(4,1),(3,1),(2,1),(3,2),(1,2)],[(0,1),(1,1),(2,1),(3,1),(0,4,'g')]]
def street():
    b=D(120);bars=24;m=Mix(bars*4*b)
    dp=['D.tD.tD.D.tDt.D.','D.tD.tD.DtDtD.t.','D.tDt.D.D.tDt.Dt','DtDtD.D.DDtDD.D.'];dl=['B..n..b.B..n..n.','B..n..b.B.bn..n.','B..n.nb.B..n..n.','B.n.b.n.B.B.B.nn']
    for k in range(bars):
        t=k*4*b;drums(m,dappu,dp[k%4],t,b,.50,-.28);drums(m,dollu,dl[k%4],t,b,.55,.12)
        if k%8>=4:drums(m,tasha,'x.xxX.xxx.xxX.xx',t,b,.26,.42)
        if k%8==7:roll(m,t+2*b,t+4*b,b/8,.6,1.15,.26,.42,4)
        for q in range(4):m.hit(t+q*b,talam(q%2==1,.8),-.5,.30)
    t=0
    for L,kind,tr in((A,'sannai',0),(A,'nadaswaram',0),(Bq,'sannai',0),(Bq,'nadaswaram',0),(Cq,'sannai',0),(A,'both',0)):
        N,t2=seq(L,b,t)
        if kind in('sannai','both'):reed(m,N,'sannai',587.33 if kind=='both' else 587.33/1.,(0,2,4,7,9),.17,-.10)
        if kind in('nadaswaram','both'):reed(m,N,'nadaswaram',293.66,(0,2,4,7,9),.24,.16,late=.008)
        t=t2
    return m.out('street',-15.5)
def triumph():
    b=D(120);bars=24;sc=(0,2,5,7,10);m=Mix(bars*4*b);dp=['DDtDtDt.DDtDtDt.','D.DtDtDtD.DtDDDt'];dl=['B.nnB.n.B.nnB.n.','B.nnB.nnB.B.B.nn']
    for k in range(bars):
        t=k*4*b;drums(m,dappu,dp[(k%4)//3],t,b,.48,-.30);drums(m,dollu,dl[(k%4)//3],t,b,.58,.10);drums(m,tasha,'XxxxXxxxXxxxXxxx' if k%4<3 else 'XxxxXxxxXxXxXXXX',t,b,.27,.44)
        for q in range(8):m.hit(t+q*b/2,talam(q%2==0,.9),-.55,.28)
        if k%4==3:roll(m,t+3*b,t+4*b,b/8,.8,1.2,.24,.30,4)
    t=0
    for L in(P1,P2,P1,P2,P2,P1):N,t2=seq(L,b,t);reed(m,N,'sannai',587.33,sc,.16,-.16);reed(m,N,'sannai',587.33,sc,.10,-.40,det=1.004,late=.012);reed(m,N,'nadaswaram',293.66,sc,.24,.18,late=.006);t=t2
    return m.out('triumph',-14.5)
def perini():
    """drums alone, gathering speed inside the bar, with ankle bells: for the musicians at the gate"""
    b=D(120);bars=16;m=Mix(bars*4*b);dl=['B...n...B...n...','B..nB..nB..nB.n.','B.n.B.n.B.n.BnBn','BnnBnnBnBnnBnnBn'];dp=['D...D...D.t.D.t.','D.tD.tD.D.tD.tD.','DtDtDtDtDtDtDtDt','DttDttDtDttDttDt']
    for k in range(bars):
        t=k*4*b;i=min(3,k%8//2);drums(m,dollu,dl[i],t,b,.68,0);drums(m,dappu,dp[i],t,b,.44,-.34)
        if k%8>=2:drums(m,tasha,'X...X...X...X...' if k%8<4 else 'XxxxXxxxXxxxXxxx',t,b,.27,.40)
        for q in range(8 if k%8>=4 else 4):m.hit(t+q*b*(4/(8 if k%8>=4 else 4)),gajje(1.2),rg.uniform(-.4,.4),.8)
        if k%8==7:roll(m,t+2*b,t+4*b,b/12,.5,1.3,.26,.40,6)
        if k%2==0:m.hit(t,talam(True,1),-.5,.3)
    reed(m,[(0,bars*4*b-.02,0,'')],'ottu',146.83,(0,2,4,7,9),.07,.2,.4);N,_=seq([[(0,6,'/g'),(None,2)],[(None,8)],[(4,2,'/'),(3,2),(2,4,'g')],[(1,2),(0,6,'v')]],b,0,4);reed(m,N,'nadaswaram',293.66,(0,2,5,7,10),.17,.18)
    return m.out('perini',-15)
def fight():
    b=D(150);bars=24;sc=(0,3,5,8,10);m=Mix(bars*4*b);dl=['B..B..n.B..B.n.n','B..B..n.B.BB.nnn'];dp=['D.tDt.DtD.tDt.Dt','DtDDtDDtDtDDtDDD']
    for k in range(bars):
        t=k*4*b;e=k%4==3;drums(m,dollu,dl[e],t,b,.66,.06);drums(m,dappu,dp[e],t,b,.52,-.30);drums(m,tasha,'XxxXxxXxXxxXxxXx' if k%8<6 else 'XxXxXxXxXXXXXXXX',t,b,.30,.42)
        if k%8==7:roll(m,t+2*b,t+4*b,b/8,.7,1.3,.28,.38,4)
        if k%4==0:m.hit(t,talam(True,1.2),-.4,.34)
    R1=[[(0,1),(0,1),(1,1),(0,3,'g'),(None,2)],[(None,8)],[(0,1),(1,1),(2,2),(1,1),(0,1),(-1,2)],[(0,4,'g'),(None,4)]];R2=[[(5,3,'/'),(4,1),(3,2),(2,2)],[(3,1),(2,1),(1,2),(2,4,'g')],[(2,1),(3,1),(4,1),(3,1),(2,1),(1,1),(0,2)],[(0,2),(None,2),(0,2,'/'),(None,2)]];t=0
    for L in(R1,R2,R1,R2,R2,R1):N,t2=seq(L,b,t);reed(m,N,'nadaswaram',293.66,sc,.26,.10);reed(m,N,'nadaswaram',146.83,sc,.16,-.12,late=.005);t=t2
    return m.out('fight',-14.5)
def danger():
    b=D(76);bars=14;sc=(0,1,5,7,8);m=Mix(bars*4*b,4)
    for k in range(bars):
        t=k*4*b;m.hit(t,dollu('B',.85),0,.60,.4);m.hit(t+.42*b,dollu('b',.7),.05,.5,.4);m.hit(t+2*b,dollu('B',.6),0,.5,.4)
        if k%2:m.hit(t+2.42*b,dollu('b',.6),.05,.5,.4);m.hit(t+3.5*b,dappu('m',.6),-.35,.34,.4)
        for q in range(4):m.hit(t+q*b+b/2,dappu('t',.28),-.35,.35,.4)
        if k%4==3:roll(m,t+b,t+3.6*b,b/12,.10,.75,.16,.42,5)
    reed(m,[(0,bars*4*b-.05,0,'')],'ottu',146.83,sc,.07,0,.5);N=[]
    for t,l,d,o in((2,5,0,'v'),(8,1,1,''),(9,4,0,'g'),(17,3,2,'/'),(20,1,1,''),(21,5,0,'g'),(30,2,3,'/'),(32,2,4,'g'),(34,1,3,''),(35,4,2,'v'),(42,1,2,''),(43,1,1,''),(44,6,0,'g')):N.append((t*b,l*b*.97,d,o))
    reed(m,N,'nadaswaram',146.83*2,sc,.13,.12,.7);return m.out('danger',-19,2.2)
def calm():
    b=D(66);bars=16;sc=(0,2,4,7,9);m=Mix(bars*4*b,5);n=len(m.L)
    reed(m,[(0,bars*4*b-.02,0,'')],'ottu',146.83,sc,.085,-.1,.5);reed(m,[(0,bars*4*b-.02,3,'')],'ottu',146.83,sc,.040,.15,.5,1.002);N=[]
    for t,l,d,o in((1,1.5,2,'/'),(2.5,.5,3,''),(3,3,2,'v'),(6,.5,1,''),(6.5,3.5,0,'v'),(12,1,0,''),(13,1,1,''),(14,1,2,''),(15,4,3,'/g'),(19.5,.5,4,''),(20,1,3,''),(21,.5,2,''),(21.5,3.5,1,'v'),(28,1,3,''),(29,1,4,''),(30,4,5,'/v'),(34,.5,6,'t'),(34.5,.5,5,''),(35,1,4,''),(36,3,3,'g'),(43,.5,4,''),(43.5,.5,3,''),(44,2,2,''),(46,.5,1,''),(46.5,.5,2,''),(47,1,1,''),(48,5,0,'v'),(56,1,-1,'/'),(57,4,0,'v')):N.append((t*b,l*b*.98,d,o))
    reed(m,N,'nadaswaram',293.66,sc,.155,.08,.75)
    for k in range(bars):
        t=k*4*b;m.hit(t,dollu('b',.42),0,.42,.5);m.hit(t+2.5*b,dollu('n',.20),.15,.4,.5);m.hit(t,talam(True,.45),-.45,.26,.6)
        if k%2:m.hit(t+3*b,dollu('b',.28),0,.4,.5);m.hit(t+3.5*b,dollu('n',.18),.15,.4,.5)
    return m.out('calm',-21,2.6)
if __name__=='__main__':
    import json;p='../public/assets/a/music.json';d=json.load(open(p)) if os.path.exists(p) else {}
    for n in(sys.argv[1:] or['calm','street','triumph','perini','fight','danger']):d[n]=round(globals()[n](),6);json.dump(d,open(p,'w'))
