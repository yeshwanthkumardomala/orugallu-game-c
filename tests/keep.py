# What an outside review found wrong: places lost, menus that did not fit, wrong words, dark nights, a map too small, goals that misled.
import io;from boot import S;from PIL import Image;import numpy as np
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
KW=dict(W=960,H=432,has_touch=True,is_mobile=True)
s=S(url='http://localhost:5173/?test&manual&q=phone',**KW)
def ready():
    for _ in range(400):
        try:
            if s.e('!!globalThis.READY'):return
        except Exception:pass
        s.g.wait_for_timeout(300)
def load(q=''):s.g.goto('http://localhost:5173/?test&manual&q=phone'+q);ready()
fits="(()=>{const m=document.querySelector('#menu');return [m.scrollHeight<=m.clientHeight+1||getComputedStyle(m).overflowY==='auto',[...m.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().bottom>innerHeight).map(b=>b.textContent)]})()"
# menu
s.e("localStorage.setItem('orugallu.save',JSON.stringify({step:3,id:'gate'}));localStorage.setItem('orugallu.queen',JSON.stringify({id:'gate',i:5,wave:1}));G.ui.open('main');0")
r=s.e(fits);ok('main menu fits the phone',r[0] and not r[1],r);ok('language and voices are on the first screen',s.e("['#lng','.fullb'].every(q=>{const r=document.querySelector('#menu '+q).getBoundingClientRect();return r.top>0&&r.bottom<=innerHeight})"))
s.e("document.querySelector('#menu [data-go=new]').click();0");ok('new game asks first',s.e("G.ui.page==='sure'&&!!localStorage.getItem('orugallu.save')"));s.e("document.querySelector('#menu [data-go=back]').click();0");ok('saying no keeps the place',s.e("G.ui.page==='main'&&!!localStorage.getItem('orugallu.save')"))
s.e("G.ui.go('new');G.ui.go('yes');0");s.g.wait_for_timeout(300);ready();s.run(1);ok('saying yes starts again',s.e("G.mode==='play'&&G.mission.i<=1"))
# free play keeps its finds
load();s.e("G.ui.go('roam');0");s.run(1);s.e("G.input.touch('look',0,0);G.mission.learn('wall');G.mission.learn('rock');G.mission.points=3;G.mission.water.jars[0].n=2;G.mission.water.count=2;G.saveSoon();0");s.run(4);load();s.e("G.ui.go('roam');0");s.run(.5);r=s.e("[G.mission.codex.has('wall'),G.mission.codex.has('rock'),G.mission.points,G.mission.water.count,G.mission.water.jars[0].tops.filter(t=>t.visible).length]");ok('free play comes back with finds, lessons and water',r==[True,True,3,2,2],r)
# goals
r=s.e("(()=>{const m=G.mission,q=m.subs();return [q[0].now,m.track===q[0].k,m.city.places(m.track,G.player.pos).some(p=>Math.hypot(p.x-m.marker.x,p.z-m.marker.z)<1)]})()");ok('the mark belongs to the first goal',all(r),r)
k=s.e("G.mission.subs()[2].k");b=s.e("(()=>{const r=document.querySelectorAll('#obj [data-k]')[2].getBoundingClientRect();return [r.x+30,r.y+r.height/2]})()");s.g.touchscreen.tap(*b);s.run(.3);ok('touching a goal follows it',s.e("G.mission.track")==k and s.e("G.mission.subs()[0].k")==k,[k,s.e("G.mission.track")])
s.e("G.mission.learn('house');0");s.run(.1);r=s.e("(()=>{const r=document.querySelector('#toast').getBoundingClientRect();return [r.width,r.height,r.x+30,r.y+15]})()");ok('a finding is a small note',r[0]<220 and r[1]<70,r);s.g.touchscreen.tap(r[2],r[3]);s.run(.1);ok('and opens when touched',s.e("document.querySelector('#toast').classList.contains('full')"))
# map
s.e("G.pause(true);G.ui.open('map');0");r=s.e("(()=>{const c=document.querySelector('#mapc'),r=c.getBoundingClientRect();return [r.width,r.height,30*1.25*1.45*r.width/c.width*20/30,G.ui.view_.k]})()");ok('map is large with readable names',r[0]>520 and r[1]>250 and r[2]>13,r)
cdp=s.c.new_cdp_session(s.g);c=s.e("(()=>{const r=document.querySelector('#mapc').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()");T=lambda k,p:(cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in p]}),s.g.wait_for_timeout(80))
x=s.e("G.ui.view_.x");T('touchStart',[(1,*c)]);T('touchMove',[(1,c[0]-60,c[1])]);T('touchMove',[(1,c[0]-120,c[1])]);T('touchEnd',[]);ok('a finger drags the map',s.e("G.ui.view_.x")-x>20,s.e("G.ui.view_.x")-x);z=s.e("G.ui.view_.k");T('touchStart',[(1,c[0]-30,c[1]),(2,c[0]+30,c[1])]);T('touchMove',[(1,c[0]-60,c[1]),(2,c[0]+60,c[1])]);T('touchMove',[(1,c[0]-90,c[1]),(2,c[0]+90,c[1])]);T('touchEnd',[]);ok('two fingers zoom it',s.e("G.ui.view_.k")>z*1.2,[z,s.e("G.ui.view_.k")]);s.shot('/tmp/fx/k_map.png');s.e("G.pause(false);0")
# light
def bright():return float(np.asarray(Image.open(io.BytesIO(s.g.screenshot())).convert('L'))[216:].mean())
s.e("G.world.day.run=false;document.querySelector('#hud').style.visibility='hidden';G.mission.go('temple');0");L={};U={}
for h in(12,18.5,19.6,23,5.75):s.e(f"G.world.day.set({h});0");s.run(.5);s.shot('/tmp/fx/k.png');L[h]=round(bright(),1);U[h]=round(float(np.asarray(Image.open('/tmp/fx/k.png').convert('L'))[:200].mean()),1)
ok('no hour is black',min(L.values())>30,L);ok('night is still night',U[23]<U[12]*.6,U) # upper half: festival lamps light the ground
# the phone takes the picture away and gives it back
s.e("G.world.day.set(9);0");s.run(.5);s.shot('/tmp/fx/k.png');a=bright();s.e("globalThis.X=G.renderer.r.getContext().getExtension('WEBGL_lose_context');X.loseContext();0");s.g.wait_for_timeout(300);ok('losing the picture pauses the game',s.e("G.paused"));s.e("X.restoreContext();0");s.g.wait_for_timeout(700);s.e("G.pause(false);document.querySelector('#hud').style.visibility='hidden';0")
s.run(1.5)
for _ in range(4):s.shot('/tmp/fx/k.png')
b=bright();ok('sunlight returns with it',abs(a-b)<8,[a,b])
# the queen's story
load('&as=rudrama');s.e("localStorage.removeItem('orugallu.queen');G.ui.go('reign');0");s.run(27);s.e("while(G.mission.id!=='ride')G.mission.tale.next();0");s.run(.5);load('&as=rudrama');ok('her story offers to go on',s.e("(G.ui.open('main'),!!document.querySelector('[data-go=reignc]'))"));s.e("G.ui.go('reignc');0");s.run(1);ok('and goes on from the same step',s.e("G.mission.id")=='ride',s.e("G.mission.id"))
s.e("G.player.receive(G.mission.spawn('raider',G.player.pos.x+1,G.player.pos.z),{kind:'heavy',dmg:9999});0");s.run(2.4);r=s.e("document.querySelector('#dead').innerText");ok('her defeat names her',('Rudrama' in r or 'రుద్రమ' in r) and 'Mouli' not in r and 'stone' not in r,r)
# a far place
load('&area=ghanpur');s.e("G.ui.go('area:x');0");s.run(1);s.e("G.player.place(1.5,23,0);0");s.run(4);load('&area=ghanpur');s.e("G.ui.go('area:x');0");s.run(.5);ok('a far place remembers',s.e("G.mission.seen.has('g_hall')"))
E_=[e for e in s.err if 'context' not in e.lower()];ok('no errors',not E_,E_[:3]);print(f'{P} of {P+F} passed');s.close()
