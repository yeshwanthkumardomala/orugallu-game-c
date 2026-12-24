"""Tiny GLB writer: meshes, PBR materials, embedded images, one skin, animations."""
import json,struct,numpy as np
class GLB:
    def __init__(s): s.j={'asset':{'version':'2.0','generator':'orugallu tools'},'buffers':[{}],'bufferViews':[],'accessors':[],'meshes':[],'nodes':[],'scenes':[{'nodes':[]}],'scene':0,'materials':[]};s.b=bytearray()
    def view(s,d,t=None):
        while len(s.b)%4: s.b.append(0)
        v={'buffer':0,'byteOffset':len(s.b),'byteLength':len(d)}
        if t: v['target']=t
        s.b+=d;s.j['bufferViews'].append(v);return len(s.j['bufferViews'])-1
    def acc(s,a,kind,t=None,mm=False,norm=False):
        a=np.asarray(a);ct={'float32':5126,'uint32':5125,'uint16':5123,'uint8':5121}[a.dtype.name]
        o={'bufferView':s.view(a.tobytes(),t),'componentType':ct,'count':len(a),'type':kind}
        if mm:o['min']=np.atleast_1d(a.min(0)).tolist();o['max']=np.atleast_1d(a.max(0)).tolist()
        if norm:o['normalized']=True
        s.j['accessors'].append(o);return len(s.j['accessors'])-1
    def image(s,data,mime='image/jpeg'):
        s.j.setdefault('images',[]).append({'bufferView':s.view(data),'mimeType':mime});s.j.setdefault('textures',[]).append({'source':len(s.j['images'])-1});return len(s.j['textures'])-1
    def material(s,name,color=(1,1,1),rough=.8,metal=0,**k):
        m={'name':name,'pbrMetallicRoughness':{'baseColorFactor':[*color,1],'roughnessFactor':rough,'metallicFactor':metal}}
        if 'map' in k:m['pbrMetallicRoughness']['baseColorTexture']={'index':k['map']}
        if 'nmap' in k:m['normalTexture']={'index':k['nmap'],'scale':k.get('ns',1)}
        if k.get('double'):m['doubleSided']=True
        s.j['materials'].append(m);return len(s.j['materials'])-1
    def prim(s,v,n,f,mat,uv=None,col=None,ji=None,jw=None,targets=None):
        A={'POSITION':s.acc(np.float32(v),'VEC3',34962,True),'NORMAL':s.acc(np.float32(n),'VEC3',34962)}
        if uv is not None:A['TEXCOORD_0']=s.acc(np.float32(uv),'VEC2',34962)
        if col is not None:A['COLOR_0']=s.acc(np.float32(col),'VEC3' if np.shape(col)[1]==3 else 'VEC4',34962)
        if ji is not None:A['JOINTS_0']=s.acc(np.uint8(ji),'VEC4',34962);A['WEIGHTS_0']=s.acc(np.float32(jw),'VEC4',34962)
        o={'attributes':A,'indices':s.acc(np.uint32(np.asarray(f).ravel()),'SCALAR',34963),'material':mat}
        if targets:o['targets']=[{'POSITION':s.acc(np.float32(t),'VEC3',34962,True)} for t in targets]
        return o
    def node(s,**k): s.j['nodes'].append(k);return len(s.j['nodes'])-1
    def mesh(s,name,prims,names=None):
        s.j['meshes'].append({'name':name,'primitives':prims,**({'weights':[0]*len(names),'extras':{'targetNames':names}} if names else {})})
        return len(s.j['meshes'])-1
    def save(s,p):
        s.j['buffers'][0]['byteLength']=len(s.b);J=json.dumps(s.j,separators=(',',':')).encode();J+=b' '*(-len(J)%4);B=bytes(s.b)+b'\0'*(-len(s.b)%4)
        open(p,'wb').write(struct.pack('<4sII',b'glTF',2,12+8+len(J)+8+len(B))+struct.pack('<I4s',len(J),b'JSON')+J+struct.pack('<I4s',len(B),b'BIN\0')+B)
