# The big city: every gate, the corner walls, the rock, a house, the crowd, a practice fight and the map. Dev server on 5173.
import sys,time;from boot import S
R=[]
def ok(n,c,x=''):R.append(bool(c));print('PASS' if c else 'FAIL',n,x,flush=True)
t0=time.time();s=S(url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:5173/?test&manual&q=low&as=rudrama');print('ready in',round(time.time()-t0,1));s.e("localStorage.clear();G.settings.lang='en';G.ui.go('city');0");s.run(1)
def pic(n):
    if len(sys.argv)>2:s.shot(f'/tmp/fx/{n}.png')
s.e("import('/src/world/plan.js').then(m=>{globalThis.X0=m.O.x;globalThis.Z0=m.O.z;0})")
key=lambda c,on:s.e(f"dispatchEvent(new KeyboardEvent('key{'down' if on else 'up'}',{{code:'{c}'}}))")
def walk(x,z,yaw,sec,run=True):
    s.e(f"G.player.place(X0+{x},Z0+{z},{yaw});G.view.snap({yaw}+Math.PI);0")
    if run:s.e("G.input.press('sprint',true,'t');0")
    key('KeyW',True);s.run(sec);key('KeyW',False);s.e("G.input.press('sprint',false,'t');0");s.run(.2);return s.e("[+(G.player.pos.x-X0).toFixed(1),+G.player.pos.y.toFixed(1),+(G.player.pos.z-Z0).toFixed(1)]")
P=3.14159
for n,x,z,y in(('north',0,-215,P),('east',215,0,P/2),('south',0,215,0),('west',-215,0,-P/2)):
    q=walk(x,z,y,16);ok(f'out through the {n} gate and over the moat',max(abs(q[0]),abs(q[2]))>262 and q[1]>-.5,q)
q=walk(-170,-170,-3*P/4,8);ok('the corner wall holds',(abs(q[0])+abs(q[2]))<378,q)
q=walk(126,166,P,14,False);ok('climbs Ekashila by the steps',q[1]>9,q);pic('k0');ok('the rock is recorded',s.e("G.mission.codex.has('rock')"))
h=s.e("(async()=>{const m=await import('/src/world/plan.js');const l=m.LOTS.filter(l=>l.k==='court');globalThis.H=l[3];return [H.x,H.z,H.ry]})()") if 'http' in s.g.url else None
if h:
    f=1 if h[2]==0 else -1;q=walk(h[0],h[1]+f*9.5,P if f>0 else 0,3.2,False);ok('walks in at the door of a courtyard house',abs(q[2]-h[1])<5.5,[h,q]);pic('k1');s.e(f"G.player.place(X0+{h[0]-3.4},Z0+{h[1]+f*0},1.6);G.view.snap(1.2);0");s.run(1);pic('k2');ok('the house is recorded',s.e("G.mission.codex.has('house')"))
s.e("G.player.place(X0+(-92),Z0+(80),0);G.view.snap(2.6);0");s.run(25);n=s.e("Object.values(G.mission.npc).filter(n=>/^pass/.test(n.id)&&n.checked&&Math.hypot(n.pos.x-G.player.pos.x,n.pos.z-G.player.pos.z)<75).length");ok('people are about in the quarter',n>=4,n);pic('k3')
s.e("G.player.place(X0+(-49.5),Z0+(-18),-1.57);G.view.snap(1.57);0");s.run(.5);lab=s.e("G.interact.near?.label()");s.e("G.input.press('interact',true,'t');0");s.run(.1);s.e("G.input.press('interact',false,'t');0");s.run(2);ok('the teacher sends an opponent',s.e("G.enemies.filter(e=>e.dist(G.player)<30).length")==1,lab);pic('k4')
s.e("G.player.equip('sword');0");t=0;hp0=s.e("G.enemies.find(e=>e.dist(G.player)<30).hp")
while t<40 and s.e("G.mission.arena2.round")==0:
    s.e("(()=>{const p=G.player,e=G.enemies.find(e=>e.alive&&e.dist(G.player)<40);p.hp=100;p.stam=100;if(e){const a=Math.atan2(e.pos.x-p.pos.x,e.pos.z-p.pos.z);p.yaw=p.aim=a;if(Math.hypot(e.pos.x-p.pos.x,e.pos.z-p.pos.z)>3)p.place(e.pos.x-Math.sin(a)*2,e.pos.z-Math.cos(a)*2,a)}})();G.input.press('light',true,'t');0");s.run(.1);s.e("G.input.press('light',false,'t');0");s.run(.5);t+=.6
ok('beating him brings the next round',s.e("G.mission.arena2.round")==1,[hp0,round(t)]);s.e("G.mission.arena2.end();0");s.run(1)
s.e("G.pause(true);G.ui.open('map');0");s.run(.1);pic('k5')
ok('no errors',not s.err,s.err[:3]);print(sum(R),'of',len(R),'passed');s.close()
