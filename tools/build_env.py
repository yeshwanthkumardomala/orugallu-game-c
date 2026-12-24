"""Decimate Poly Haven (CC0) props and turn heavy plants into game plants: real trunk + leaf cards rendered from the original leaves."""
import bpy,bmesh,numpy as np,os,sys,glob
from mathutils import Vector
from PIL import Image
M='raw/models/';OUT='raw/env/';os.makedirs(OUT,exist_ok=True)
def cut(m):
    nt=m.node_tree;b=next((x for x in nt.nodes if x.type=='BSDF_PRINCIPLED'),None);l=b.inputs['Base Color'].links
    if not l:return
    o=l[0].from_socket;q=nt.nodes.new('ShaderNodeRGBToBW');g=nt.nodes.new('ShaderNodeMath');g.operation='GREATER_THAN';g.inputs[1].default_value=.012;nt.links.new(o,q.inputs[0]);nt.links.new(q.outputs[0],g.inputs[0])
    for k in list(b.inputs['Alpha'].links):nt.links.remove(k)
    nt.links.new(g.outputs[0],b.inputs['Alpha']);b.inputs['Metallic'].default_value=0
def load(n):
    bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=glob.glob(M+n+'/*.gltf')[0]);[cut(m) for m in bpy.data.materials if any(k in m.name for k in('leaves','grass_medium','shrub'))];return [o for o in bpy.data.objects if o.type=='MESH']
def tris(o):return sum(len(p.vertices)-2 for p in o.data.polygons)
def dec(o,n):
    k=tris(o)
    if k>n:m=o.modifiers.new('d','DECIMATE');m.ratio=n/k;bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier='d')
def export(n,objs=None):
    for o in bpy.data.objects:o.select_set(objs is None or o in objs)
    bpy.ops.export_scene.gltf(filepath=OUT+n+'.glb',use_selection=True,export_format='GLB',export_yup=True,export_apply=True,export_image_format='JPEG',export_animations=False)
def props():
    for n,l in{'boulder_01':3000,'namaqualand_boulder_02':3600,'rock_moss_set_01':2200,'dead_tree_trunk':1800,'brass_pot_01':1200,'brass_pot_02':900,'brass_vase_03':800,'planter_pot_clay':1000,'wicker_basket_01':2600,'wooden_bucket_01':1400,'stone_fire_pit':2200}.items():
        obs=load(n)
        for o in obs:dec(o,l)
        export(n);print(n,[tris(o) for o in obs],flush=True)
def setup(res):
    s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.samples=64;s.cycles.use_denoising=False;s.cycles.transparent_max_bounces=256;s.render.film_transparent=True;s.render.resolution_x=s.render.resolution_y=res;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA';s.view_settings.view_transform='Standard'
    c=bpy.data.cameras.new('c');c.type='ORTHO';co=bpy.data.objects.new('c',c);s.collection.objects.link(co);s.camera=co;w=bpy.data.worlds.new('w');s.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(1,1,1,1);w.node_tree.nodes['Background'].inputs[1].default_value=1.05;return s,c,co
def shoot(s,c,co,cen,d,size,out,hide=None):
    d=Vector(d).normalized();co.location=Vector(cen)+d*30;co.rotation_euler=d.to_track_quat('Z','Y').to_euler();c.ortho_scale=size;c.clip_end=60;s.render.filepath=os.path.abspath(out);bpy.ops.render.render(write_still=True);return np.array(Image.open(out).convert('RGBA'))
def bleed(A):
    from scipy.ndimage import distance_transform_edt as E
    a=A[...,3]>100;_,ix=E(~a,return_indices=True);B=A.copy();B[...,:3]=A[ix[0],ix[1],:3];return B
def tree(n='jacaranda_tree'):
    o=load(n)[0];me=o.data;nm=[m.name for m in me.materials];leaf=next(i for i,m in enumerate(nm) if 'leaves' in m);tr=next(i for i,m in enumerate(nm) if 'trunk' in m);br=next(i for i,m in enumerate(nm) if 'branches' in m)
    mw=np.array(o.matrix_world);co=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@mw[:3,:3].T+mw[:3,3]
    mi=np.zeros(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);ls=np.zeros(len(me.polygons),np.int32);me.polygons.foreach_get('loop_start',ls);vi=np.zeros(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',vi);pc=co[vi[ls]];L=pc[mi==leaf];print('leaf polys',len(L),flush=True)
    rng=np.random.default_rng(3);# cluster centres by greedy sampling
    S=L[rng.permutation(len(L))[:60000]];
    def clus(r):
        P=S.copy();C=[]
        while len(P)>60:
            p=P[rng.integers(len(P))];d=((P-p)**2).sum(1);m=d<r*r;C.append((P[m].mean(0),m.sum()));P=P[d>(r*.92)**2]
        return np.array([c for c,k in C if k>18])
    C0,C1=clus(1.05),clus(1.9);print('clusters',len(C0),len(C1))
    # keep only four dense clumps of leaf+twig for rendering
    dens=np.array([(((S-c)**2).sum(1)<.9**2).sum() for c in C0]);top=C0[np.argsort(-dens)[:40]][::10]
    s,c,cam=setup(512);At=np.zeros((1024,1024,4),np.uint8);full=o
    for i,t in enumerate(top):
        m=((pc-t)**2).sum(1)<1.05**2;m&=(mi!=tr);bm=bmesh.new();uvl=me.uv_layers[0].data;keep=np.where(m)[0];ln=np.zeros(len(me.polygons),np.int32);me.polygons.foreach_get('loop_total',ln)
        V=[];F=[];UV=[];MI=[]
        for k in keep:
            a=ls[k];b=a+ln[k];F.append(list(range(len(V),len(V)+ln[k])));MI.append(mi[k])
            for l in range(a,b):V.append(co[vi[l]].tolist());UV.append(uvl[l].uv[:])
        q=bpy.data.meshes.new('q');q.from_pydata(V,[],F);u=q.uv_layers.new();u.data.foreach_set('uv',np.array(UV,np.float32).ravel())
        for mm in me.materials:q.materials.append(mm)
        q.polygons.foreach_set('material_index',MI);qo=bpy.data.objects.new('q',q);s.collection.objects.link(qo);full.hide_render=True;R=shoot(s,c,cam,t,[(1,.2,.3),(-.4,1,.2),(.1,-1,.5),(-1,-.3,.4)][i],2.2,'/tmp/leaf.png');x,y=i%2*512,i//2*512;At[y:y+512,x:x+512]=bleed(R);bpy.data.objects.remove(qo);print('clump',i,len(keep),flush=True)
    Image.fromarray(At).save(OUT+'leaf_atlas.png')
    # trunk + branches
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.material_index==leaf],context='FACES');bm.to_mesh(me);bm.free();print('wood',tris(o),flush=True)
    dec(o,9000);np.savez(OUT+'tree.npz',C0=C0,C1=C1);full.hide_render=False;export('tree_wood',[o]);dec(o,2200);export('tree_wood1',[o]);print('tree ok',tris(o))
def plants():
    A=np.zeros((1024,1024,4),np.uint8);k=0
    for n,cells in(('shrub_02',4),('searsia_lucida',4)):
        obs=load(n);s,c,cam=setup(256*2)
        for o in obs[:cells]:
            for q in obs:q.hide_render=q!=o
            bb=np.array([o.matrix_world@Vector(v) for v in o.bound_box]);lo,hi=bb.min(0),bb.max(0);sz=max(hi[2]-lo[2],hi[0]-lo[0],hi[1]-lo[1])*1.02;ce=(lo+hi)/2;ce[2]=lo[2]+sz/2;R=shoot(s,c,cam,ce,(0.3,-1,.12),sz,'/tmp/pl.png');R=bleed(np.array(Image.fromarray(R).resize((256,512) if 0 else (256,256),Image.LANCZOS)));A[k//4*256:k//4*256+256,k%4*256:k%4*256+256]=R;k+=1
    # grass clumps: scatter tufts in a strip and photograph from the side
    obs=load('grass_medium_01');s,c,cam=setup(1024);rng=np.random.default_rng(1);nm=[o for o in obs if any(t in o.name for t in('mid','small'))]
    for o in obs:o.hide_render=True
    for row in range(2):
        L=[]
        for i in range(90):
            o=nm[rng.integers(len(nm))];q=bpy.data.objects.new('g',o.data);q.location=(rng.uniform(-.44,.44),rng.uniform(-.1,.1),0);q.rotation_euler=(o.rotation_euler[0],0,rng.uniform(0,6.28));q.scale=(rng.uniform(.8,1.3),)*3;s.collection.objects.link(q);L.append(q)
        R=shoot(s,c,cam,(0,0,.5),(0,-1,.05),1.0,'/tmp/g.png');h=np.where(R[...,3].max(1)>60)[0][0];print('grass top',h,[(o.name,tuple(o.rotation_euler)) for o in nm][:2]);R=R[1024-300:1024];R=np.array(Image.fromarray(R).resize((1024,256),Image.LANCZOS));A[512+row*256:512+row*256+256]=bleed(R)
        for q in L:bpy.data.objects.remove(q)
    Image.fromarray(A).save(OUT+'plant_atlas.png')
def leaves():
    obs=load('searsia_lucida');s,c,cam=setup(512);At=np.zeros((1024,1024,4),np.uint8)
    for i,(k,d,h) in enumerate([(0,(.2,-1,.5),1.35),(1,(-.8,.6,.7),1.1),(2,(.5,.3,1.2),.95),(3,(1,-.2,.6),.85)]):
        for q in obs:q.hide_render=q is not obs[k]
        o=obs[k];bb=np.array([o.matrix_world@Vector(v) for v in o.bound_box]);ce=(bb.min(0)+bb.max(0))/2;ce[2]=bb[:,2].min()+h;R=shoot(s,c,cam,ce,d,1.25,'/tmp/lf.png');Y,X=np.mgrid[-1:1:512j,-1:1:512j];an=np.arctan2(Y,X);r=np.hypot(X,Y)+.10*np.sin(an*5+i)+.07*np.sin(an*11+2*i);R=R.copy();R[...,3]=np.where(r>.92,0,R[...,3]);At[i//2*512:i//2*512+512,i%2*512:i%2*512+512]=bleed(R)
    Image.fromarray(At).save(OUT+'leaf_atlas.png')
for a in sys.argv[1:]:globals()[a]()

