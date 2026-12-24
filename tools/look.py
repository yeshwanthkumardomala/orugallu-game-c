import sys,numpy as np;from bvh import Bvh;from PIL import Image,ImageDraw
def sheet(f,frames,out,W=130):
    b=Bvh(f'raw/bvh/{f}.bvh');n=len(frames);cols=14;im=Image.new('RGB',(W*cols,(W+14)*2*((n+cols-1)//cols)),'white');d=ImageDraw.Draw(im)
    for k,t in enumerate(frames):
        P=b.P[:,t];h=b.P[0,t];x0=(k%cols)*W;y0=(k//cols)*(W+14)*2
        fw=b.G[0][t]@np.array([0,0,1]);a=np.arctan2(fw[0],fw[2]);c,s=np.cos(-a),np.sin(-a)
        q=P-h;q=np.stack([q[:,0]*c+q[:,2]*s,q[:,1],-q[:,0]*s+q[:,2]*c],1)
        for v,(u,lab) in enumerate([(0,'front'),(2,'side')]):
            for j,pa in enumerate(b.parent):
                if pa<0: continue
                col='red' if b.names[j].startswith('Right') and 'Leg' not in b.names[j] and 'Foot' not in b.names[j] else 'blue' if 'Left' in b.names[j] else 'black'
                sc=W/42;sg=-1 if u==0 else 1
                f2=lambda r:(x0+W/2+sg*r[u]*sc,y0+v*(W+14)+W*.5-r[1]*sc)
                d.line([f2(q[pa]),f2(q[j])],fill=col,width=2)
        d.text((x0+3,y0+2),str(t),fill='green')
    im.save(out)
if __name__=='__main__':
    for f in sys.argv[1:]:
        b=Bvh(f'raw/bvh/{f}.bvh');h=b.P[b.ix['RightHand']];v=np.linalg.norm(np.diff(h-b.P[0],axis=0),axis=1)*120*.056444;v=np.convolve(v,np.ones(7)/7,'same')
        pk=[i for i in range(20,len(v)-20) if v[i]==v[max(0,i-35):i+35].max() and v[i]>2.6];print(f,b.n,'height',round(b.P[b.ix['Head'],5,1]*.056444,2),'peaks',[(i,round(v[i],1)) for i in pk])
