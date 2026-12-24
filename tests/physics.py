# Loose things, falling bodies, climbing, stowing and uneven ground, driven by key and mouse events. Dev server on 5173.
import sys;from boot import S
R=[]
def ok(n,c,x=''):R.append(bool(c));print('PASS' if c else 'FAIL',n,x,flush=True)
SH=len(sys.argv)>1;s=S(url='http://localhost:5173/?test&manual&q='+('high' if SH else 'low'));s.e("localStorage.clear();G.renderer.q.dpr=1;G.ui.go('roam')");s.run(1.5);N=[0]
def pic():
    if SH:s.shot(f'/tmp/fx/p{N[0]}.png');N[0]+=1
def key(c,t=.06):s.e(f"dispatchEvent(new KeyboardEvent('keydown',{{code:'{c}'}}))");s.run(t);s.e(f"dispatchEvent(new KeyboardEvent('keyup',{{code:'{c}'}}))");s.run(.04)
def at(x,z,y):s.e(f"G.player.place({x},{z},{y});G.view.snap({y}+Math.PI);G.view.pitch=.22");s.run(.5)
num=s.e("G.rigid.props.length");ok('loose things exist',num>20,num)
ok('they rest without sinking or drifting',s.e("G.rigid.props.every(p=>p.pos.y>-2.5&&p.body.linvel().y>-.5)"),s.e("G.rigid.props.filter(p=>!(p.pos.y>-2.5&&p.body.linvel().y>-.5)).map(p=>[p.kind,p.pos.y])"))
s.run(4);ok('the sword is put away in peace',s.e("!!G.player.char.stowed"));at(-6.9,30.7,-1.57);pic()
at(-8.0,31.0,-1.57);lab=s.e("G.interact.near?.label()");ok('offers to pick up',lab=='Pick up',lab);k=s.e("G.rigid.reach(G.player.pos,G.player.yaw).kind");key('KeyE');s.run(1.3);ok('carries it in both hands',s.e("G.player.carrying?.kind")==k and s.e("G.player.carrying.pos.y-G.player.pos.y")>.8,k);pic()
key('KeyW',1.2);ok('walks while carrying',s.e("!!G.player.carrying"));at(0,36,0);s.run(.3);pic();lab=s.e("G.interact.near?.label()");ok('offers to put down',lab=='Put down',lab)
key('KeyE');s.run(1.4);p=s.e("(()=>{const o=G.rigid.props.map(p=>[p.kind,p.pos.x,p.pos.y,p.pos.z]).filter(p=>Math.hypot(p[1],p[3]-36.7)<.7);return o})()");ok('stands where it was put',len(p)==1 and not s.e("!!G.player.carrying"),p);pic()
# stack on the chest
s.e("(()=>{const c=G.rigid.props.filter(p=>p.kind==='crate'&&p.pos.x<0&&p.pos.x>-40).sort((a,b)=>b.pos.y-a.pos.y)[0];c.body.setTranslation({x:-4,y:.3,z:33},true);c.body.setRotation({x:0,y:0,z:0,w:1},true)})();0");s.run(1) # a level chest on open ground
c=s.e("(()=>{const c=G.rigid.props.filter(p=>p.kind==='crate'&&p.pos.x<0&&p.pos.x>-40).sort((a,b)=>b.pos.y-a.pos.y)[0];return [c.pos.x,c.pos.z,c.pos.y+c.hy]})()")
s.e("G.player.lift(G.rigid.props.find(p=>p.kind==='pot'))");s.run(1.4);at(c[0]+.68,c[1],-1.57);key('KeyE');s.run(1.2);q=s.e("(()=>{const p=G.rigid.props.find(p=>p.kind==='pot');return [p.pos.x,p.pos.z,p.pos.y-p.hy]})()");ok('a pot can be stood on a chest',abs(q[2]-c[2])<.08 and abs(q[0]-c[0])<.4,[c,q]);pic()
# throw and break
s.e("G.player.place(0,30,Math.PI);G.view.snap(0);G.view.pitch=.05;G.player.lift(G.rigid.props.find(p=>p.kind==='pot'))");s.run(1.4);n0=s.e("G.rigid.props.length");s.e("G.input.press('light',true,'t')");s.run(.1);s.e("G.input.press('light',false,'t')");s.run(.45);pic();s.run(1.6);ok('a thrown pot breaks into pieces',s.e("G.rigid.props.length")==n0-1 and s.e("G.rigid.shards.length")>5,s.e("G.rigid.shards.length"));pic()
# climb
s.e("G.player.place(18.15,10,-1.57);G.view.snap(-1.57+Math.PI)");s.run(.3);h=s.e("G.player.pos.y");key('Space');st=s.e("G.player.state");s.run(.35);pic();s.run(1.2);ok('climbs onto the temple platform',s.e("G.player.pos.y")-h>.9,[st,h,s.e("G.player.pos.y")]);pic()
# feet on steps
s.e("G.player.place(.6,14.3,Math.PI);G.view.snap(.9)");s.run(1.2);pic()
# a body falls
s.e("G.free=false;G.player.place(0,40-6,Math.PI);G.mission.spawn('raider',0,31.4,{yaw:0});G.view.snap(.8)");s.run(.4);s.e("(()=>{const e=G.enemies.at(-1);globalThis.EE=e;G.player.yaw=Math.PI;e.hp=1;e.receive(G.player,{kind:'heavy',dmg:50})})()");s.run(.35);pic();s.run(1.6);pic()
r=s.e("(()=>{const e=EE,h=e.char.bones[e.char.level].hips.getWorldPosition(G.player.pos.clone()),a=[];for(const n of ['head','hand_L','hand_R','foot_L','foot_R'])a.push(e.char.bones[e.char.level][n].getWorldPosition(G.player.pos.clone()).y);return {rag:!!e.char.rag,hips:h.y,low:Math.min(...a),high:Math.max(...a),d:Math.hypot(h.x-e.pos.x,h.z-e.pos.z)}})()");ok('a beaten fighter falls and lies on the ground',r['rag'] and -.2<r['hips']<.5 and r['high']<.9 and r['low']>-.25,r)
# the festival band, heard through the real audio graph (levels are read, nobody has listened)
s.e("G.free=true;for(const e of G.enemies)e.char.dispose();G.enemies.length=0;G.player.place(-11+1.9,55.6-3.1,-.5);G.audio.start()");s.g.wait_for_timeout(2500)
for i in range(8):s.run(.3);s.g.wait_for_timeout(500)
s.e("{const a=G.audio,n=a.x.createAnalyser();n.fftSize=32768;a.mus.connect(n);globalThis.AN=n}");s.g.wait_for_timeout(1200)
v=s.e("(()=>{const f=new Float32Array(AN.fftSize);AN.getFloatTimeDomainData(f);return [G.audio.live.band?.name,G.audio.live.band?.g.gain.value,Math.sqrt(f.reduce((a,b)=>a+b*b,0)/f.length)]})()");ok('the band can be heard up close',v[0]=='street' and v[1]>.5 and v[2]>.02,v)
lab=s.e("G.interact.near?.label()");key('KeyE');
for i in range(4):s.run(.3);s.g.wait_for_timeout(600)
v=s.e("G.audio.live.band?.name");ok('another rhythm on request',lab=='Ask for another rhythm' and v=='perini',[lab,v])
s.e("G.player.place(-60,-60,0)");s.run(1);s.g.wait_for_timeout(1500);v=s.e("G.audio.live.band?.g.gain.value??0");ok('it fades with distance',v<.06,v)
ok('no errors',not s.err,s.err);print(sum(R),'of',len(R),'passed');s.close()
