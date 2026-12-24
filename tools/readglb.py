import json,struct,numpy as np
from scipy.spatial.transform import Rotation as Ro
class R:
    def __init__(s,p):
        d=open(p,'rb').read();n=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+n]);s.b=d[28+n:]
        s.N=[x.get('name') for x in s.j['nodes']];s.par={c:i for i,x in enumerate(s.j['nodes']) for c in x.get('children',[])}
    def a(s,i):
        A=s.j['accessors'][i];v=s.j['bufferViews'][A['bufferView']];t={5126:'<f4',5125:'<u4',5123:'<u2',5121:'u1'}[A['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[A['type']];r=np.frombuffer(s.b,t,A['count']*n,v['byteOffset']+A.get('byteOffset',0));return r.reshape(-1,n) if n>1 else r
def posed(model,anims,clip,t,parts=None,fixroot=True):
    """skinned vertices of a character GLB at time t of a clip"""
    M,A=R(model),R(anims);an=next(x for x in A.j['animations'] if x['name']==clip);L={}
    for c in an['channels']:
        s=an['samplers'][c['sampler']];T=A.a(s['input']);V=A.a(s['output']);i=min(len(T)-1,int(round(t*30)));L.setdefault(A.N[c['target']['node']],{})[c['target']['path']]=V[i]
    G={};
    def glob(i):
        if i in G:return G[i]
        n=M.j['nodes'][i];k=n.get('name');m=np.eye(4);l=L.get(k,{});m[:3,3]=l.get('translation',n.get('translation',[0,0,0]));m[:3,:3]=Ro.from_quat(l.get('rotation',[0,0,0,1])).as_matrix();G[i]=glob(M.par[i])@m if i in M.par else m;return G[i]
    sk=M.j['skins'][0];ib=M.a(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);J=np.array([glob(j)@b for j,b in zip(sk['joints'],ib)]);V=[];F=[];o=0
    for me in M.j['meshes']:
        if parts and me['name'] not in parts:continue
        p=me['primitives'][0];v=M.a(p['attributes']['POSITION']);ji=M.a(p['attributes']['JOINTS_0']);w=M.a(p['attributes']['WEIGHTS_0']);h=np.c_[v,np.ones(len(v))];q=np.einsum('nk,nkij,nj->ni',w,J[ji],h)[:,:3];V.append(q);F.append(M.a(p['indices']).reshape(-1,3)+o);o+=len(v)
    return np.vstack(V),np.vstack(F).astype(int)
def depthmap(V,F,h=300,flat=1.):
    from human import raster
    lo,hi=V.min(0),V.max(0);s=hi[1]-lo[1];W=int(h*(hi[0]-lo[0])/s)+4;P=np.stack([(V[:,0]-lo[0])/s*h+2,(hi[1]-V[:,1])/s*(h-4)+2],1);Z=(V[:,2]-lo[2])/(hi[2]-lo[2]);O=np.zeros((h,W));z=Z[F].max(1);
    for t in np.array(F)[np.argsort(z)]:
        p=P[t];x0,y0=np.floor(p.min(0)).astype(int);x1,y1=np.ceil(p.max(0)).astype(int)+1;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,W),min(y1,h)
        if x1<=x0 or y1<=y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5);d=(p[1,0]-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(p[1,1]-p[0,1])
        if abs(d)<1e-9:continue
        b=((X-p[0,0])*(p[2,1]-p[0,1])-(p[2,0]-p[0,0])*(Y-p[0,1]))/d;c=((p[1,0]-p[0,0])*(Y-p[0,1])-(X-p[0,0])*(p[1,1]-p[0,1]))/d;m=(b>=-.05)&(c>=-.05)&(b+c<=1.05);v=Z[t[0]]*(1-b-c)+Z[t[1]]*b+Z[t[2]]*c;S=O[y0:y1,x0:x1];S[m]=np.maximum(S[m],.15+.85*v[m]**.8)
    return O
