"""Stone sculptures made in Blender: elephant, Nandi, dancers, door guardians, Shiva linga."""
import bpy,bmesh,numpy as np,pickle,sys;from readglb import posed;from mathutils import Vector
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def meta(els,res=.035,name='m'):
    mb=bpy.data.metaballs.new(name);mb.resolution=res;mb.threshold=.35;ob=bpy.data.objects.new(name,mb);bpy.context.collection.objects.link(ob)
    for e in els:
        p,r=e[0],e[1];s=e[2] if len(e)>2 else (1,1,1);q=mb.elements.new(type='ELLIPSOID');q.co=p;q.radius=r*1.55;q.size_x,q.size_y,q.size_z=s;q.stiffness=e[3] if len(e)>3 else 2.
    bpy.context.view_layer.update();dg=bpy.context.evaluated_depsgraph_get();me=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));bpy.data.objects.remove(ob);return me
def chain(P,R,n=6,s=(1,1,1)):
    P=np.array(P,float);R=np.array(R,float);from scipy.interpolate import CubicSpline;c=CubicSpline(np.arange(len(P)),P);t=np.linspace(0,len(P)-1,(len(P)-1)*n+1);return [(tuple(c(u)),float(np.interp(u,np.arange(len(R)),R)),s) for u in t]
def fin(me,tris,smooth=2,name='x'):
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);bpy.context.view_layer.objects.active=ob
    if smooth:m=ob.modifiers.new('s','SMOOTH');m.iterations=smooth;m.factor=.5
    n=sum(len(p.vertices)-2 for p in me.polygons)
    if n>tris:d=ob.modifiers.new('d','DECIMATE');d.ratio=tris/n
    dg=bpy.context.evaluated_depsgraph_get();e=bpy.data.meshes.new_from_object(ob.evaluated_get(dg));e.calc_loop_triangles();V=np.array([v.co for v in e.vertices]);F=np.array([t.vertices for t in e.loop_triangles]);bpy.data.objects.remove(ob);print(name,len(F));return V,F
def tomesh(V,F,name='t'):
    me=bpy.data.meshes.new(name);me.from_pydata(np.asarray(V).tolist(),[],np.asarray(F).tolist());bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0004);bm.to_mesh(me);bm.free();return me
def join(L):
    V=[];F=[];o=0
    for v,f in L:V.append(v);F.append(np.asarray(f)+o);o+=len(v)
    return np.vstack(V),np.vstack(F)
def beads(P,r,seg=6):
    L=[]
    for p in P:
        V=[];
        for i in range(5):
            for j in range(seg):a=np.pi*i/4;t=2*np.pi*j/seg;V.append([p[0]+r*np.sin(a)*np.cos(t),p[1]+r*np.cos(a),p[2]+r*np.sin(a)*np.sin(t)])
        F=[]
        for i in range(4):
            for j in range(seg):a,b=i*seg+j,i*seg+(j+1)%seg;F+=[[a,b,a+seg],[b,b+seg,a+seg]]
        L.append((np.array(V),np.array(F)))
    return L
def band(me_V,axis_fn,n=26):pass
clear();S={}
# ---- elephant, facing +x, 1.25 m tall like the porch guardians
b=[((-.35,.78,0),.36,(1.1,1,.92)),((-.05,.80,0),.37,(1.1,1,.95)),((.22,.82,0),.34,(1,1.02,.92)),((-.55,.72,0),.28,(.9,1,.95)),((.55,1.00,0),.24,(1,1.08,.95)),((.60,1.16,.08),.12),((.60,1.16,-.08),.12),((.44,.98,0),.24)]
b+=chain([[.70,.93,0],[.86,.74,0],[.90,.48,0],[.86,.27,0],[.92,.16,0],[1.0,.17,0]],[.15,.115,.085,.066,.055,.045],7)
for z in(-1,1):
    b+=chain([[.30,.62,z*.19],[.31,.34,z*.20],[.31,.06,z*.20]],[.16,.125,.13],6);b+=chain([[-.52,.60,z*.19],[-.50,.34,z*.20],[-.53,.06,z*.20]],[.19,.125,.13],6)
    b+=[((.42,.94,z*.27),.17,(.75,1.15,.20)),((.36,.82,z*.29),.15,(.7,1.2,.18)),((.47,1.06,z*.25),.13,(.8,.9,.22))];b+=chain([[.70,.84,z*.12],[.84,.72,z*.15],[.96,.74,z*.14]],[.042,.034,.02],4)
b+=chain([[-.80,.80,0],[-.90,.62,0],[-.89,.40,0]],[.05,.035,.045],5)
L=[fin(meta(b,.026),7000,3,'elephant')]
for k in range(30):
    t=k/29*2-1;a=t*1.9;L+=beads([[.30-.04*abs(t),.80+np.cos(a)*-.41*.55+.16*0,np.sin(a)*.36]],.022,6)
for k in range(12):a=k/12*6.283;L+=beads([[-.12,.80+np.cos(a)*.41,np.sin(a)*.38]],.020,6)
S['elephant']=join(L)
# ---- Nandi, facing +x, about 2.2 m long, couchant
b=[((-.72,.50,0),.36,(1,1,1.02)),((-.35,.52,0),.40,(1.1,1,1.02)),((.05,.55,0),.40,(1.1,1,1.0)),((.40,.62,0),.36,(1,1.06,.95)),((.12,.93,0),.21,(1.1,.9,.75)),((.62,.80,0),.27,(.9,1.1,.9)),((.78,1.02,0),.215,(.9,1.05,.9)),((.92,1.22,0),.19,(1.05,.95,.95))]
b+=chain([[1.02,1.22,0],[1.18,1.14,0],[1.30,1.08,0]],[.155,.12,.105],5);b+=[((1.33,1.08,0),.085,(.7,.8,1.15))]
b+=chain([[.70,.62,0],[.86,.70,0],[.94,.88,0]],[.07,.06,.03],6,(1,1,.4))
for z in(-1,1):
    b+=chain([[.86,1.36,z*.10],[.83,1.48,z*.17],[.88,1.58,z*.15]],[.06,.045,.022],6);b+=[((.84,1.24,z*.24),.10,(.55,.6,1.3)),((.80,1.21,z*.33),.07,(.5,.6,1.2))]
    b+=chain([[-.72,.48,z*.30],[-.42,.40,z*.44],[-.12,.24,z*.48]],[.26,.24,.13],6);b+=chain([[-.12,.18,z*.50],[-.38,.13,z*.53],[-.66,.12,z*.50]],[.10,.075,.07],6);b+=chain([[.44,.46,z*.27],[.70,.30,z*.33],[.94,.17,z*.33]],[.17,.125,.09],6);b+=chain([[.94,.15,z*.33],[.76,.12,z*.35],[.58,.12,z*.33]],[.085,.07,.065],5)
b+=chain([[-1.03,.62,0],[-1.14,.42,.10],[-1.05,.20,.30],[-.80,.14,.46]],[.055,.045,.04,.06],7)
L=[fin(meta(b,.028),10000,3,'nandi')]
for k in range(24):a=k/24*6.283;L+=beads([[.60+np.cos(a)*.10,.80+np.cos(a)*.30,np.sin(a)*.272]],.034,7)
for k in range(30):a=k/30*6.283;L+=beads([[.50+np.cos(a)*.07,.70+np.cos(a)*.385,np.sin(a)*.345]],.022,6)
for k in range(15):t=(k/14*2-1);L+=beads([[-.28,.55+np.cos(t*1.5)*.42,np.sin(t*1.5)*.43]],.026,6)
S['nandi']=join(L)
# ---- figures from the dance capture
MO='../assets_src/models/';fig=[];PA={'skin','gold','blouse','hair','dhoti','eye'}
for i,(m,c,t) in enumerate([('hero','dance',2.0),('hero','dance',4.4),('hero','dance',6.6),('hero','dance',8.8),('hero','dance',11.0),('hero','dance',12.6)]):
    V,F=posed(MO+m+'.glb',MO+'anims.glb',c,t,{'skin','gold','hair','sash','dhoti'});V=V-[V[:,0].mean(),V[:,1].min(),V[:,2].mean()];fig.append((V,F))
    if i<4:S[f'dancer{i}']=fin(tomesh(V,F),4200,0,f'dancer{i}')
V,F=posed(MO+'hero.glb',MO+'anims.glb','guard',0,{'skin','gold','hair','sash','dhoti'});V=V-[V[:,0].mean(),V[:,1].min(),V[:,2].mean()]
cr=[];
for k,(r,y) in enumerate([(.105,1.70),(.112,1.74),(.095,1.80),(.075,1.88),(.05,1.96),(.02,2.03)]):pass
S['guard']=fin(tomesh(V,F),4600,0,'guard')
pickle.dump((S,fig),open('raw/sculpt.pkl','wb'))
