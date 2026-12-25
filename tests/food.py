# Food places and Mouli's strength: every place can be reached and used, a meal gives back what is missing, its strength ends, a blow interrupts it, and all of it is remembered.
from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
s=S(W=640,H=360,url='http://localhost:5173/?test&manual&q=phone')
def load(q=''):
    s.g.goto('http://localhost:5173/?test&manual&q=phone'+q)
    for _ in range(400):
        try:
            if s.e('!!globalThis.READY'):return
        except Exception:pass
        s.g.wait_for_timeout(300)
s.e("G.ui.go('roam');G.world.day.run=false;0");s.run(1);ok('stronger than before',s.e("[G.player.maxHp,G.player.maxStam,G.player.hp,G.player.stam]")==[160,150,160,150]);ok('ten places at home',s.e("G.mission.food.list.length")==10)
bad=s.e("G.mission.food.list.filter(q=>{const p=G.nav.path({x:q.sx+Math.sin(q.yaw)*6,z:q.sz+Math.cos(q.yaw)*6,y:q.y},{x:q.sx,z:q.sz});return !p||Math.abs(G.world.physics.floor(q.sx,q.sz)-q.y)>.3}).map(q=>q.id)");ok('each can be walked to',not bad,bad)
def go(i):s.e(f"(()=>{{const q=G.mission.food.list[{i}];G.player.place(q.sx+Math.sin(q.yaw)*.6,q.sz+Math.cos(q.yaw)*.6,q.yaw+Math.PI);globalThis.Q=q}})();0");s.run(.5)
L=[]
for i in range(10):go(i);L.append(s.e("/Sit and eat|తిను/.test(G.interact.near?.label()??'')"))
ok('each offers its food',all(L),L)
go(7);s.e("G.player.hp=30;G.player.stam=5;G.interact.near.fn();0");s.run(.9);y=s.e("G.player.char.bone('hips',G.player.pos.clone()).y-G.player.pos.y");ok('he sits down on the ground',y<.35,y);s.run(1.6);h=s.e("G.player.hp");ok('a mouthful gives a part',40<h<100,h);m=[]
for _ in range(30):s.run(.1);m.append(s.e("G.player.char.bone('hand_R',G.player.pos.clone()).distanceTo(G.player.char.bone('head',G.player.pos.clone()))"))
ok('the hand goes to the mouth and back',min(m)<.27 and max(m)>.42,[min(m),max(m)]);s.run(3);ok('the meal fills him',s.e("[G.player.hp,G.player.stam,G.player.state]")==[160,150,'move'] and s.e("G.player.fed")>230,s.e("[G.player.hp,G.player.fed,G.player.state]"));ok('he hits harder for a while',s.e("G.player.opts.damage")==1.6)
y=s.e("G.player.char.bone('hips',G.player.pos.clone()).y-G.player.pos.y");ok('and stands up again',y>.7,y);ok('it counts',s.e("G.mission.food.eaten.has('market')&&G.mission.codex.has('food')"))
s.e("G.player.fed=.5;0");s.run(1);ok('the strength wears off',s.e("G.player.opts.damage")==1.3 and s.e("G.player.fed")==0)
go(2);s.e("G.player.hp=60;G.interact.near.fn();0");s.run(2);s.e("G.player.receive(G.mission.spawn('raider',G.player.pos.x+1,G.player.pos.z),{kind:'light',dmg:5});0");s.run(1);ok('a blow ends the meal',s.e("G.player.state")!='eat' and s.e("G.player.fed")==0 and s.e("!G.view.shot"),s.e("[G.player.state,G.player.fed]"))
s.e("G.enemies.forEach(e=>{G.release(e);e.char.dispose()});G.enemies.length=0;G.player.hp=20;G.player.place(4,88,0);G.mission.food.tipT=0;0");s.run(9);ok('hurt, he is told where food is',s.e('G.mission.food.tipT')>80)
s.e("G.player.fed=100;G.saveSoon();0");s.run(4);load();s.e("G.ui.go('roam');0");s.run(.5);ok('meals are remembered',s.e("G.mission.food.eaten.size")==1 and s.e("G.player.fed")>60,s.e("[G.mission.food.eaten.size,G.player.fed]"))
for a in('ramappa','ghanpur','laknavaram','pakhal'):load('&area='+a);s.e("G.ui.go('area:x');0");s.run(.5);r=s.e("G.mission.food.list.length");go(0) if r else 0;ok('food at '+a,r==1 and s.e("!!G.interact.near"),r)
ok('no errors',not s.err,s.err[:3]);print(f'{P} of {P+F} passed');s.close()
