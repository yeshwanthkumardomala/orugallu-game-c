import bpy,numpy as np,json,os,time
from glb import GLB
OUT='../assets_src/'
def run(B,name_,q=1,lamps_=(),alb_={},tess_={'granite':1.0,'floor':.7},size=90,sun=(.766*np.cos(np.radians(24)),np.sin(np.radians(24)),.643*np.cos(np.radians(24)))):
    bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.device='CPU'
    def mat(n,c):
        m=bpy.data.materials.new(n);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=.9;b.inputs['Specular IOR Level'].default_value=.1;return m
    ALB={'granite':(.30,.28,.25),'dolerite':(.09,.095,.10),'trim':(.28,.26,.235),'trimdark':(.09,.095,.10),'floor':(.27,.25,.22),'sanctum':(.12,.11,.10),'statue':(.33,.29,.24)}
    ALB.update(alb_);obs={};tris=0
    def tess(me,mx):
        import bmesh
        bm=bmesh.new();bm.from_mesh(me)
        for _ in range(4):
            e=[e for e in bm.edges if e.calc_length()>mx]
            if not e:break
            bmesh.ops.subdivide_edges(bm,edges=e,cuts=1,use_grid_fill=True)
        bmesh.ops.triangulate(bm,faces=bm.faces);bm.to_mesh(me);bm.free()
    for m in B.q:
        V,F,U=B.merged(m);me=bpy.data.meshes.new(m);me.from_pydata(V.tolist(),[],F)
        # Blender is Z-up: keep our coordinates and simply treat them consistently (lights below use the same frame)
        if not np.isnan(U).all():
            uv=me.uv_layers.new(name='t');li=np.zeros(len(me.loops),int);me.loops.foreach_get('vertex_index',li);uv.data.foreach_set('uv',np.nan_to_num(U[li]).ravel().astype(np.float32))
        tess(me,tess_.get(m,1.4))
        me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.set_sharp_from_angle(angle=np.radians(60 if m in('statue','dolerite','cloth') else 42));me.materials.append(mat(m,ALB[m]));ob=bpy.data.objects.new(m,me);bpy.context.collection.objects.link(ob);obs[m]=ob;n=len(me.polygons);tris+=n;print(m,'tris',n)
    print('TOTAL',tris)
    g=bpy.data.meshes.new('ground');g.from_pydata([[-size,-.02,-size],[size,-.02,-size],[size,-.02,size],[-size,-.02,size]],[],[[3,2,1,0]]);g.materials.append(mat('g',(.34,.20,.12)));go=bpy.data.objects.new('ground',g);bpy.context.collection.objects.link(go)
    sun=np.array(sun);from mathutils import Vector
    L=bpy.data.lights.new('s','SUN');L.energy=4.;L.angle=.012;L.color=(1,.80,.58);so=bpy.data.objects.new('s',L);so.rotation_euler=Vector(sun).to_track_quat('Z','Y').to_euler();bpy.context.collection.objects.link(so)
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=nt.nodes['Background'];tc=nt.nodes.new('ShaderNodeTexCoord');sp=nt.nodes.new('ShaderNodeSeparateXYZ');mr=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sp.inputs[0]);nt.links.new(sp.outputs['Y'],mr.inputs[0]);nt.links.new(mr.outputs[0],bg.inputs[0]);e=mr.color_ramp.elements;e[0].position=.0;e[0].color=(1.0,.80,.60,1);e[1].position=.6;e[1].color=(.42,.60,.95,1);bg.inputs[1].default_value=1.0
    sc.cycles.samples=int(96*q);sc.cycles.max_bounces=5;sc.cycles.diffuse_bounces=5;sc.cycles.use_denoising=False
    def bake(name,filt):
        for o in obs.values():
            o.data.color_attributes.new(name,'FLOAT_COLOR','CORNER') if False else o.data.color_attributes.new(name,'FLOAT_COLOR','POINT');o.data.color_attributes.active_color=o.data.color_attributes[name]
        bpy.ops.object.select_all(action='DESELECT')
        for o in obs.values():
            for x in obs.values():x.select_set(False)
            o.select_set(True);bpy.context.view_layer.objects.active=o;t=time.time();bpy.ops.object.bake(type='DIFFUSE',pass_filter=filt,target='VERTEX_COLORS');print(' bake',name,o.name,round(time.time()-t),'s',flush=True)
    LL=[]
    for x,y,z in lamps_:
        l=bpy.data.lights.new('l','POINT');l.energy=16;l.color=(1,.52,.18);l.shadow_soft_size=.06;o=bpy.data.objects.new('l',l);o.location=(x,y,z);bpy.context.collection.objects.link(o);LL.append(l)
    L.energy=0.;bake('sky',{'DIRECT','INDIRECT'});L.energy=4.
    for l in LL:l.energy=0
    bg.inputs[1].default_value=0.;bake('bounce',{'INDIRECT'})
    G=GLB();kids=[];st={}
    for m,o in obs.items():
        me=o.data;nl=len(me.loops);li=np.zeros(nl,int);me.loops.foreach_get('vertex_index',li);co=np.zeros(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);no=np.zeros(nl*3,np.float32);me.corner_normals.foreach_get('vector',no);no=no.reshape(-1,3)
        c=0
        for k in('sky','bounce'):a=np.zeros(len(me.vertices)*4,np.float32);me.color_attributes[k].data.foreach_get('color',a);c=c+a.reshape(-1,4)[:,:3]
        # light smoothing of bake noise along edges
        ed=np.zeros(len(me.edges)*2,int);me.edges.foreach_get('vertices',ed);ed=ed.reshape(-1,2)
        for _ in range(2):
            s_=c*2;w_=np.full(len(c),2.);np.add.at(s_,ed[:,0],c[ed[:,1]]);np.add.at(s_,ed[:,1],c[ed[:,0]]);np.add.at(w_,ed[:,0],1);np.add.at(w_,ed[:,1],1);c=s_/w_[:,None]
        uv=np.zeros((nl,2),np.float32)
        if me.uv_layers:u=np.zeros(nl*2,np.float32);me.uv_layers[0].data.foreach_get('uv',u);uv=u.reshape(-1,2)
        K=np.hstack([co[li],np.round(no,2),np.round(uv,4)]);_,ix,inv=np.unique(np.round(K,4),axis=0,return_index=True,return_inverse=True);F=inv.ravel().reshape(-1,3);v=co[li][ix];n=no[ix];cc=c[li][ix];st[m]=(float(cc.mean()),float(np.percentile(cc,95)),len(v));cc=np.clip(cc/2.5,0,1)**.5
        # GLTF winding: our frame is right-handed Y-up already
        mi=G.material(m,ALB[m],.85);kids.append(G.node(name=m,mesh=G.mesh(m,[G.prim(v,n,F,mi,np.stack([uv[ix][:,0],1-uv[ix][:,1]],1) if m.startswith('trim') or m=='inscr' else None,cc)])))
    G.j['scenes'][0]['nodes']=kids;G.save(OUT+'models/'+name_+'.glb')
    return st
    
