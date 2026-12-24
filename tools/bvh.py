"""Minimal BVH reader for the CMU library (cgspeed conversion)."""
import numpy as np
def rot(ax,a):
    c,s=np.cos(a),np.sin(a);R=np.zeros(a.shape+(3,3));i={'X':0,'Y':1,'Z':2}[ax];j,k=(i+1)%3,(i+2)%3
    R[...,i,i]=1;R[...,j,j]=c;R[...,k,k]=c;R[...,j,k]=-s;R[...,k,j]=s;return R
class Bvh:
    def __init__(s,path):
        s.names=[];s.parent=[];s.off=[];s.ch=[];st=[];L=open(path).read().split('\n');i=0;end=False
        while not L[i].startswith('MOTION'):
            t=L[i].split();i+=1
            if not t: continue
            if t[0] in('ROOT','JOINT'): s.names.append(t[1]);s.parent.append(st[-1] if st else -1);s.off.append(None);s.ch.append([]);cur=len(s.names)-1
            elif t[0]=='End': end=True
            elif t[0]=='{': st.append(cur if not end else -2)
            elif t[0]=='}':
                st.pop();end=False
            elif t[0]=='OFFSET' and not end: s.off[cur]=np.array(list(map(float,t[1:4])))
            elif t[0]=='CHANNELS': s.ch[cur]=t[2:]
        n=int(L[i+1].split()[1]);D=np.array([list(map(float,l.split())) for l in L[i+3:i+3+n] if l.strip()]);s.n=len(D);p=0
        s.rootpos=np.zeros((s.n,3));s.G=np.zeros((len(s.names),s.n,3,3));s.P=np.zeros((len(s.names),s.n,3))
        for j,c in enumerate(s.ch):
            R=np.broadcast_to(np.eye(3),(s.n,3,3)).copy();o=np.broadcast_to(s.off[j],(s.n,3)).copy()
            for q in c:
                v=D[:,p];p+=1
                if q.endswith('position'): o[:,'XYZ'.index(q[0])]+=v
                else: R=R@rot(q[0],np.radians(v))
            a=s.parent[j]
            if a<0: s.G[j]=R;s.P[j]=o
            else: s.G[j]=s.G[a]@R;s.P[j]=s.P[a]+np.einsum('nij,nj->ni',s.G[a],o)
        s.ix={n:i for i,n in enumerate(s.names)}
