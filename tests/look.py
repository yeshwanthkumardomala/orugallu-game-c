# pictures of people, one by one, for checking by eye: python look.py people|band|moves|foes
import sys,subprocess;from boot import S
W=sys.argv[1];s=S(W=700,H=800,url='http://localhost:5173/?test&manual&q='+('medium' if W in('people','band') else 'low'));s.e("localStorage.clear();G.renderer.q.dpr=1;G.renderer.q.lod=60;G.ui.go('roam')");s.run(.5);F=[]
s.e("document.querySelector('#ui')&&(document.querySelector('#ui').style.visibility='hidden')")
def cam(p,t,f=35):s.e(f"G.view.update=()=>{{const c=G.view.camera;c.position.set({p[0]},{p[1]},{p[2]});c.fov={f};c.updateProjectionMatrix();c.lookAt({t[0]},{t[1]},{t[2]})}}")
def pic(n):s.shot(f'/tmp/fx/{n}.png');F.append(f'/tmp/fx/{n}.png')
if W=='people':
    s.e("""(async()=>{const {Npc}=await import('/src/game/npc.js');globalThis.LL=[['woman3',{dhoti:0xb8501c,pallu:0xb8501c,blouse:0x3a2a1a}],['woman3',{dhoti:0xcfc4ae,pallu:0xcfc4ae,blouse:0x3c4a52}],['trader',{quilt:0x2a6a78,turban:0xc2561c,dhoti:0xd8cba4}],['mail',{}],['levy',{turban:0xcdbf9c,dhoti:0xcfc2a2}],['elder',{}],['youth',{}],['soldier',{}]].map(([model,tint],i)=>new Npc(G,'L'+i,{model,tint,...(model=='mail'?{weapon:'sword'}:model=='levy'?{weapon:'curved',shield:'tall'}:{})},-40+i*1.0,50,0,'idle'));for(const n of LL)G.mission.npc[n.id]=n;G.player.place(-30,58,0)})()""")
    s.g.wait_for_timeout(1500);s.run(1.2)
    for i in range(0,8,2):
        x=-39.5+i;cam((x,1.25,54.2),(x,.95,50));pic(f'l{i}')
    cam((-39.5,1.3,46),(-39.5,.95,50));pic('l8');cam((-35.6,1.3,46),(-35.6,.95,50));pic('l9')
if W=='band':
    s.run(1);P=s.e("Object.values(G.mission.npc).filter(n=>/band|dappu|dollu|tasha|sannai|nadas/.test(n.id+n.clip)).map(n=>[n.id,n.clip,n.pos.x,n.pos.y,n.pos.z,n.yaw])");print(P)
    import math
    for i,p in enumerate(P):
        for j,a in enumerate((.0,.9)):
            y=p[5]+a;cam((p[2]+math.sin(y)*2.7,p[3]+1.35,p[4]+math.cos(y)*2.7),(p[2],p[3]+1.0,p[4]));s.e("G.player.place(%f,%f,0)"%(p[2]+math.sin(y)*5,p[4]+math.cos(y)*5));s.run(.2+.13*i);pic(f'b{i}{j}')
if W=='front':
    s.e("G.player.place(-36,50,0);G.player.char.stow(true);0");s.run(.5)
    for i,(a,d) in enumerate(((0,3.4),(.8,3.4),(2.4,3.4),(.15,1.7))):
        import math;cam((-36+math.sin(a)*d,1.45,50+math.cos(a)*d),(-36,1.0 if i<3 else 1.4,50));pic(f'q{i}')
if W=='moves':
    s.e("G.player.place(-36,50,0)");cam((-33.2,1.4,52.6),(-36,1,50.3),38);C=sys.argv[2:]
    for i,c in enumerate(C):
        n,t=c.split(':');w=n.split('@');
        if len(w)>1:s.e(f"G.player.arm('{w[1]}')")
        s.e("G.player.char.stow(false);G.player.update=dt=>{const c=G.player.char;c.root.rotation.y=0;c.update(dt,G.view.camera.position)}");s.e(f"G.player.char.play('{w[0]}',0,{{restart:true}})");s.run(float(t));pic(f'm{i}')
subprocess.run(['montage',*F,'-tile','4x','-geometry','480x550+2+2','/tmp/fx/m.jpg']);print(s.err[:4]);s.close()
