# Rudrama Devi's story from the menu to its end, with the fights settled by the test.
from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
s=S(W=700,H=400,url='http://localhost:5173/?test&manual&q=low&as=rudrama');s.e("G.ui.go('reign');0");s.run(1)
T=lambda:s.e("G.mission.id")
def talk(n=12):
    for _ in range(n):
        if not s.e("!!G.talking"):break
        s.e("G.choosing?G.choose(0):G.talkNext?.();0");s.run(.4)
def press(t=1.3):s.e("G.input.press('interact',true,'t');0");s.run(.1);s.e("G.input.press('interact',false,'t');0");s.run(t)
def kill():s.e("for(const e of G.enemies)if(e.alive&&!e.ally)for(let i=0;i<4&&e.alive&&e.state!=='yield';i++){e.iframes=0;e.receive(G.player,{kind:'heavy',dmg:999})};0")
ok('opens with a scene',s.e("G.inScene"));s.run(26);ok('council',T()=='council' and not s.e("G.inScene"),T());ok('evening light',16.5<s.e("G.world.day.h")<18.5)
m=s.e("(()=>{const p=G.mission.tale.people.prasad.pos;return [p.x,p.z,!!G.nav.path(G.player.pos,p,60000)]})()");ok('Prasaditya can be reached',m[2]);s.e(f"G.player.place({m[0]+1.2},{m[1]+.6},0);0");s.run(.5);press();talk();ok('signs',T()=='signs',T())
for i in range(3):
    q=s.e(f"(()=>{{const c=G.mission.tale.clues[{i}],n=G.nav,k=n.nearestFree(c.x,c.z),p=n.at(k);return [p.x,p.z,!!n.path(G.player.pos,c,90000)]}})()");ok(f'sign {i+1} can be reached',q[2]);s.e(f"G.player.place({q[0]},{q[1]},0);0");s.run(.4);press(2)
s.run(5);ok('spies',T()=='spies',T());ok('four spies on open ground',s.e("G.mission.tale.foes.length===4&&G.mission.tale.foes.every(e=>G.nav.free[G.nav.cell(e.pos.x,e.pos.z)])"))
kill();s.run(3);talk();ok('ride',T()=='ride',[T(),s.e("G.talking")]);h=s.e("(()=>{const h=G.mission.tale.mare;return h?[h.pos.x,h.pos.z,!!G.nav.path(G.player.pos,h.pos,60000)]:null})()");ok('a horse is waiting',h and h[2],h)
s.e(f"G.player.place({h[0]+1.4},{h[1]},0);0");s.run(.5);press(1.5);ok('she mounts',s.e("!!G.player.horse"));r=s.e("(()=>{const p=G.nav.path(G.player.pos,G.mission.tale.marker??{x:0,z:0},200000);if(!p)return 0;let d=0,a=G.player.pos;for(const q of p){d+=Math.hypot(q.x-a.x,q.z-a.z);a=q}return d})()");ok('the ride fits the time',0<r<700,r)
s.e("(()=>{const h=G.player.horse,m=G.mission.tale.marker;h.pos.set(m.x,h.pos.y,m.z+12)})();0");s.run(1.5);ok('warn',T()=='warn',T());s.e("G.player.horse?.dismount();0");s.run(.3)
c=s.e("(()=>{const p=G.mission.tale.people.captain.pos;return [p.x,p.z]})()");s.e(f"G.player.place({c[0]+1.3},{c[1]+.8},0);0");s.run(.5);press();talk();ok('gate',T()=='gate',T());ok('before dawn',s.e("G.world.day.h")<6)
# a defeat brings the same step back
s.e("G.player.receive(G.enemies.find(e=>!e.ally),{kind:'heavy',dmg:9999});0");s.run(2.4);s.e("G.retry();0");s.run(.5);ok('retry returns to the gate',T()=='gate' and s.e("G.player.alive&&G.enemies.filter(e=>!e.ally).length>=3"),[T(),s.e("G.enemies.length")])
b=s.e("G.mission.tale.sacks");s.e("G.player.maxHp=G.player.hp=9999;G.player.place(G.player.pos.x+3,G.player.pos.z+14,0);0");s.run(22);ok('attackers go for the grain',s.e("G.mission.tale.sacks")<b or s.e("G.mission.tale.foes.some(e=>!e.alive)"),s.e("[G.mission.tale.sacks,G.mission.tale.foes.map(e=>[e.state,e.fighting,+(e.pos.z-1050).toFixed(0)].join(':'))]"))
for w in range(3):
    s.run(1);n=s.e("[G.mission.tale.wave,G.mission.tale.foes.length]");kill();s.run(2.6)
s.run(1);ok('duel',T()=='duel',T());talk();s.run(1);ok('the commander fights',s.e("G.mission.tale.boss?.fighting"));kill();s.run(3);talk();s.run(1);ok('dawn',T()=='dawn',[T(),s.e("G.talking"),s.e("G.mission.tale?.boss?.state")])
c=s.e("(()=>{const p=G.mission.tale.people.mason.pos;return [p.x,p.z]})()");s.e(f"G.player.place({c[0]-1.3},{c[1]+.8},0);0");s.run(.5);press();talk();s.run(.5);ok('closing scene',s.e("G.inScene"));s.run(29);ok('the city opens',s.e("!G.mission.tale&&G.mission.id==='free2'&&G.mission.city.camps.on&&G.mission.codex.has('reign_real')&&!G.inScene"),T());ok('no errors',not s.err,s.err[:3])
print(f'{P} of {P+F} passed');s.close()
