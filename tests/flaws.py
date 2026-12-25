# The faults a second outside review found, each checked so that it stays mended.
from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
s=S(W=960,H=540,url='http://localhost:5173/?test&manual&q=low');s.e("G.ui.go('roam');G.world.day.run=false;0");s.run(1);s.e("G.world.day.set(9.5);0")
clear="G.enemies.forEach(e=>{G.release(e);e.char.dispose()});G.enemies.length=0;"
# men follow onto a raised floor
for x,z,n in((0,50,'the end of the open hall'),(12.3,42,'its side')):
    s.e(clear+f"G.player.maxHp=G.player.hp=1e6;G.player.place({x},{z},0);globalThis.N=0;const R0=G.player.receive;if(!G.player._w){{G.player._w=1;const o=G.player.receive.bind(G.player);G.player.receive=(...a)=>{{N++;return o(...a)}}}};G.mission.spawn('raider',{x}+(({x}>5)?6:2),{z}+(({x}>5)?0:7),{{hunting:true}});G.mission.spawn('raider',{x}+(({x}>5)?6:-2),{z}+(({x}>5)?2:7),{{hunting:true}});0")
    s.run(12);a=s.e("N");s.run(12);b=s.e("N");ok(f'raiders keep striking at {n}',a>=2 and b-a>=2,[a,b])
s.e(clear+"0")
# horse by key, and its head
s.e("G.player.place(4,100,0);G.view.snap(3.14);0");s.run(1);s.g.keyboard.down('t');s.run(.1);s.g.keyboard.up('t');s.run(9);ok('T calls the horse',s.e("Math.min(...G.animals.list.filter(b=>b.kind==='horse').map(b=>Math.hypot(b.pos.x-G.player.pos.x,b.pos.z-G.player.pos.z)))")<6,s.e("G.animals.list.filter(b=>b.kind==='horse').map(b=>Math.hypot(b.pos.x-G.player.pos.x,b.pos.z-G.player.pos.z))"))
r=s.e("(()=>{const h=G.animals.list.find(b=>b.kind==='horse'),q=G.world.physics.boxes.filter(b=>b.on&&!b.camOnly&&!b.round&&b.hx>2&&b.hz>2&&b.y1>2&&b.y0<.5&&Math.abs(b.x)<60&&b.z>85&&b.z<130)[0];if(!q)return null;h.pos.set(q.x-q.hx-5,G.world.physics.floor(q.x-q.hx-5,q.z),q.z);h.yaw=Math.PI/2;for(let i=0;i<90;i++){h.v=6;h.move(1/30)}return q.x-q.hx-h.pos.x})()");ok('a horse stops with its head outside a house',r is None or r>1.3,r)
# the lens keeps clear of bodies
s.e("G.player.place(-30,60,0);G.view.snap(3.14);0");s.run(.6);s.e("globalThis.E=G.mission.spawn('raider',0,0);const c=G.view.camera.position,p=G.player.pos;E.place(c.x*.8+p.x*.2,c.z*.8+p.z*.2,0);E.update=()=>{E.char.root.visible=true};0");s.run(.1);ok('a man before the lens is not drawn',s.e("!E.char.root.visible"));s.e(clear+"0")
# herb
s.e("G.player.maxHp=160;G.player.hp=40;G.player.aid=2;0");s.g.keyboard.down('h');s.run(.05);s.g.keyboard.up('h');s.run(.6);d=s.e("G.player.char.bone('hand_R',G.player.pos.clone()).distanceTo(G.player.char.bone('head',G.player.pos.clone()))");ok('herbs go to the mouth',d<.27,d);s.run(1);ok('and heal',s.e("G.player.hp")>110,s.e("G.player.hp"))
s.e("document.documentElement.lang='te';0");ok('keys are named in Telugu',s.e("/క్లిక్/.test(G.input.label('light'))"));s.e("document.documentElement.lang='en';0")
s.e("G.pause(true);G.ui.open('quest');0");ok('the story is not shown as done',s.e("document.querySelectorAll('.steps')[0].querySelectorAll('.ok').length")==0);s.e("G.ui.open('bag');0");s.e("G.pause(false);0")
# the chase
def step(i):s.e(clear+f"G.mission.begin(G.mission.steps.findIndex(q=>q.id==='{i}'));0")
s.g.goto('http://localhost:5173/?test&manual&q=low')
for _ in range(400):
    try:
        if s.e('!!globalThis.READY'):break
    except Exception:pass
    s.g.wait_for_timeout(300)
s.e("localStorage.clear();G.ui.go('new');0");s.run(1);s.e("G.sceneEnd?.();0");step('chase');s.run(60);ok('the runner does not give himself up',s.e("G.mission.id==='chase'&&G.mission.runner.state!=='yield'"),s.e("[G.mission.id,G.mission.runner?.state]"));ok('he waits within sight',s.e("G.mission.runner.dist(G.player)")<40,s.e("G.mission.runner.dist(G.player)"))
s.e("(()=>{const e=G.mission.runner;G.player.place(e.pos.x+.9,e.pos.z,0)})();0");s.run(3);r=s.e("""(()=>{const e=G.enemies.find(e=>e.kind==='spy')??G.mission.runner,v=e.char.bone('head',G.player.pos.clone()).project(G.view.camera);return [G.talking,v.x,v.y,v.z]})()""");ok('and is caught, his face in the picture above the words',bool(r[0]) and abs(r[1])<.7 and -.2<r[2]<.95 and r[3]<1,r);s.shot('/tmp/fx/fl0.png')
# the clock
step('back');s.e("G.player.maxHp=G.player.hp=1e6;0");s.run(82);ok('when the time is up the stone is struck',s.e("G.mission.late&&G.mission.stone<100"),s.e("[G.mission.late,G.mission.stone]"));s.run(75);ok('and can be lost',s.e("!document.querySelector('#dead').hidden"),s.e("G.mission.stone"));s.e("G.retry();0");s.run(1);ok('then the run starts again',s.e("G.mission.id==='back'&&G.mission.clock>70"),s.e("[G.mission.id,G.mission.clock]"))
E_=s.err;ok('no errors',not E_,E_[:3]);print(f'{P} of {P+F} passed');s.close()
