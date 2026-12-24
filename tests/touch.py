# Phone screens with simulated fingers: nothing overlaps, the joystick corner is free, taps, holds and slides do what they should.
from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
for W,H in((960,432),(844,390),(667,375)):
    s=S(W=W,H=H,has_touch=True,is_mobile=True);s.e("localStorage.clear();G.ui.go('roam');0");s.run(1);s.e("G.input.touch('look',0,0);0");s.run(.3);k=f'{W}x{H}'
    cdp=s.c.new_cdp_session(s.g);T=lambda kind,pts:(cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,x,y in pts]}),s.g.wait_for_timeout(60))
    at=lambda a:s.e(f"(()=>{{const r=document.querySelector('#tb [data-a={a}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()")
    def tap(a):p=at(a);T('touchStart',[(1,*p)]);s.run(.1);T('touchEnd',[]);s.run(.2)
    s.e("document.body.classList.add('foes');0")
    r=s.e("""(()=>{const L=[...document.querySelectorAll('#tb button')].filter(b=>b.offsetParent).map(b=>[b.dataset.a,b.getBoundingClientRect()]);for(const q of['#stick','#vitals','#compass','#obj'])L.push([q,document.querySelector(q).getBoundingClientRect()]);const hit=[];L.forEach(([a,r],i)=>L.slice(i+1).forEach(([b,q])=>{if(r.left<q.right-1&&q.left<r.right-1&&r.top<q.bottom-1&&q.top<r.bottom-1)hit.push(a+'/'+b)}));return {hit,off:L.filter(([a,r])=>r.right>innerWidth||r.bottom>innerHeight||r.left<0||r.top<0).map(q=>q[0])}})()""")
    ok(k+' nothing overlaps or runs off',not r['hit'] and not r['off'],r);s.e("document.body.classList.remove('foes');0")
    a=s.e("G.player.pos.toArray()");T('touchStart',[(1,80,H-80)]);T('touchMove',[(1,80,H-128)]);s.run(1);b=s.e("G.player.pos.toArray()");d=((a[0]-b[0])**2+(a[2]-b[2])**2)**.5;ok(k+' joystick in the bottom corner walks',1.5<d<4.5,d)
    T('touchMove',[(1,80,H-190)]);s.run(1);ok(k+' dragging further runs',s.e("G.player.v")>4.3 or s.e("!!document.querySelector('#stick.run')"),s.e("G.player.v"))
    # walk and look with two fingers
    y=s.e("G.view.yaw");T('touchStart',[(1,80,H-190),(2,W*.6,H*.4)]);T('touchMove',[(1,80,H-190),(2,W*.6+70,H*.4)]);s.run(.1);ok(k+' second finger turns the view',abs(s.e("G.view.yaw")-y)>.1);T('touchEnd',[]);s.run(.6);ok(k+' lets go and stops',s.e("G.player.v")<.3,s.e("G.player.v"))
    p=at('block');T('touchStart',[(1,*p)]);s.run(.3);ok(k+' holding the shield guards',s.e("G.player.state")=='block');y=s.e("G.view.yaw");T('touchMove',[(1,p[0]-60,p[1])]);s.run(.1);ok(k+' sliding on the shield turns the view',abs(s.e("G.view.yaw")-y)>.1);T('touchEnd',[]);s.run(.4);ok(k+' guard drops',s.e("G.player.state")=='move')
    tap('sneak');ok(k+' quiet walk shows it is on',s.e("G.player.quiet&&!!document.querySelector('#tb .held')"));tap('sneak');ok(k+' and off',not s.e("G.player.quiet"))
    w=s.e("G.player.weapon");tap('swap');ok(k+' weapon changes',s.e("G.player.weapon")!=w);tap('light');ok(k+' attack',s.e("G.player.state")=='attack',s.e("G.player.state"));s.run(1.5)
    tap('more');m=s.e("(()=>{const q=document.querySelector('#more'),r=q.getBoundingClientRect();return [!q.hidden,r.left>=0&&r.bottom<=innerHeight&&r.right<=innerWidth,[...q.querySelectorAll('span')].every(e=>e.textContent)]})()");ok(k+' more opens with names',all(m),m)
    if W==844:s.shot('/tmp/fx/t_more.png')
    tap('pov');ok(k+' first person',s.e("G.view.pov&&document.querySelector('#more').hidden"));tap('more');tap('pov');tap('more');tap('fly');ok(k+' free camera',s.e("!!G.view.fly"));tap('fly');ok(k+' and back',not s.e("!!G.view.fly"))
    s.e("G.player.place(-22,42.6,3.14);G.view.snap(0);0");s.run(.4);q=s.e("(()=>{const p=document.querySelector('#prompt'),r=p.getBoundingClientRect(),h=[...document.querySelectorAll('#tb button')].some(b=>{const q=b.getBoundingClientRect();return b.offsetParent&&r.left<q.right&&q.left<r.right&&r.top<q.bottom&&q.top<r.bottom});return [p.hidden,r.x+r.width/2,r.y+r.height/2,h]})()");ok(k+' prompt clear of the buttons',not q[0] and not q[3],q)
    if not q[0]:n=s.e("G.mission.codex.size");s.shot(f'/tmp/fx/t_{W}.png');T('touchStart',[(1,q[1],q[2])]);s.run(.1);T('touchEnd',[]);s.run(1);ok(k+' tapping the prompt uses it',s.e("G.mission.codex.size")>n or s.e("G.player.state")!='move',s.e("[G.player.state,G.ui.lastPrompt]"))
    ok(k+' no errors',not s.err,s.err[:2]);s.close()
print(f'{P} of {P+F} passed')
