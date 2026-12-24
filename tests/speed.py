# Keeps the game light: how much is drawn, that nothing is rebuilt while walking about, and that a slow machine is helped quickly.
import sys;from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
for q,calls,tris in(('phone',480,750e3),('medium',820,1.6e6)):
    s=S(W=640,H=360,url=f'http://localhost:{sys.argv[1] if len(sys.argv)>1 else 5173}/?test&manual&q={q}');s.e("G.ui.go('roam');G.world.day.run=false;0");s.run(1);n0=None;worst=[0,0]
    for p in('temple','village','city','padmakshi','temple'):
        s.e(f"G.mission.go('{p}');0");s.run(1);s.e("G.frame(1/60);G.frame(1/60);0")
        r=s.e("(()=>{const i=G.renderer.r.info;return [i.render.calls,i.render.triangles,i.programs.length,G.renderer.scene.children.filter(o=>o.isPointLight).length]})()");print(' ',q,p,r);worst=[max(worst[0],r[0]),max(worst[1],r[1])];n0=n0 or r
        if p=='temple':n1=r
    s.e("G.player.place(0,4,0);0");s.run(1);s.e("G.frame(1/60);0");k=s.e("G.renderer.r.info.programs.length")
    ok(f'{q}: few enough things drawn',worst[0]<calls and worst[1]<tris,worst);ok(f'{q}: going from place to place rebuilds almost nothing',k-n0[2]<=6,[n0[2],k])
    if q=='medium':
        s.e("globalThis.A=G.renderer;A.settings.adaptive=true;A.scale=1;for(let i=0;i<60;i++)A.adapt(1/22);0");a=s.e("A.scale");ok('a slow machine gets a coarser picture within three seconds',a<.75,a)
        s.e("A.slowFor=0;A.top=1;for(let i=0;i<60*30;i++)A.adapt(1/60);0");b=s.e("A.scale");s.e("A.scale=1;A.times=[];A.sum=0;for(let i=0;i<12;i++)A.adapt(.9);0");v=s.e('A.scale');ok('a crawling machine is helped too',v<.75,v);s.e('A.scale=%f;0'%a);ok('and a finer one again when it is quick',b>a+.1,[a,b]);ok('the lamps never change in number',s.e("G.world.lamps_.slots.length")==n1[3],n1)
    ok(f'{q}: no errors',not s.err,s.err[:2]);s.close()
print(f'{P} of {P+F} passed')
