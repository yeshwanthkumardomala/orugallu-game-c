# Fights with real key and mouse events: hits land, health falls, the side panel follows it, every weapon and new move works, people walk about, voices play. Dev server on 5173.
import sys;from boot import S
R=[]
def ok(n,c,x=''):R.append(bool(c));print('PASS' if c else 'FAIL',n,x,flush=True)
s=S(url=sys.argv[1] if len(sys.argv)>1 else 'http://localhost:5173/?test&manual&q=low');PIC=len(sys.argv)>2
s.e("localStorage.clear();G.renderer.q.dpr=1;G.settings.lang='en';G.settings.difficulty='normal';G.ui.go('roam')");s.run(1)
def pic(n):
    if PIC:s.shot(f'/tmp/fx/{n}.png')
def press(a,t=.08,after=.05):s.e(f"G.input.press('{a}',true,'t')");s.run(t);s.e(f"G.input.press('{a}',false,'t')");s.run(after)
def foe(kind,d=2.4,still=True):
    s.e("for(const e of G.enemies){G.release(e);e.char.dispose()};G.enemies.length=0;G.free=false;G.player.hp=100;G.player.stamina=100;G.player.place(-36,50,Math.PI/2);G.view.snap(-Math.PI/2)");s.e(f"globalThis.E=G.mission.spawn('{kind}',{-36+d},50,{{yaw:-Math.PI/2}});0")
    if still:s.e("E.opts={...E.opts,guard:0};E.cool=9;E.alert(G.player.pos);0")
    s.run(.3)
def hp():return s.e("[E.hp,E.maxHp]")
def swing(keys,n=1):
    a=hp()[0]
    for _ in range(n):
        for k in keys:press(*k) if isinstance(k,tuple) else press(k)
        s.run(.9);s.e("G.player.stamina=100;G.player.hp=100")
    return round(a-hp()[0],1)
foe('raider',2.4);pic('c0')
for w in('sword','spear','fists'):
    foe('raider',2.4);s.e(f"G.player.equip('{w}');G.player.char.stow(false)");d=swing(['light'],3);ok(f'{w}: light blows take health',d>5,[d,hp()]);
    if w=='sword':
        pic('c1');q=s.e("(()=>{const r=[...document.querySelectorAll('#ranks>div')].filter(d=>!d.hidden);return r.map(d=>[d.querySelector('span').textContent,d.querySelector('i').style.transform])})()");h=hp();ok('a health bar for the opponent stands at the side',len(q)>=1 and abs(float(q[0][1][7:-1])-max(0,h[0]/h[1]))<.05,[q,h])
    foe('raider',2.4);s.e(f"G.player.equip('{w}');G.player.char.stow(false)");d=swing(['heavy']);ok(f'{w}: a heavy blow takes health',d>8,d)
for n,a in(('leap',[('jump',.05,.12),'light']),('sidestep cut',[('dodge',.05,.1),'light']),('sweep',[('dodge',.05,.1),'heavy']),('grab and throw',['throw'])):
    foe('raider',2.0);s.e("G.player.equip('sword');G.player.char.stow(false)");d=swing(a);ok(f'{n} takes health',d>3,[d,s.e("G.player.state")])
foe('raider',9);s.e("G.player.equip('bow');G.player.char.stow(false)");n=s.e("G.player.arrows");s.e("G.input.press('block',true,'t')");s.run(1.0);st=s.e("G.player.state");pic('c2');press('light');s.run(.8);s.e("G.input.press('block',false,'t')");s.run(.2);h=hp();ok('bow: aim, loose, hit',st=='aim' and h[0]<h[1] and s.e("G.player.arrows")==n-1,[st,h,s.e("G.player.arrows")]);ok('arrow count is shown',str(n-1) in s.e("document.querySelector('#quiv').textContent"))
for k in('levy','mail','archer','brawler'):
    foe(k,7 if k=='archer' else 2.2,False);s.e("E.alert(G.player.pos);G.player.equip('sword')")
    for _ in range(14):
        s.run(.7);
        if s.e("G.player.hp")<100:break
    if k in('levy','archer'):pic('c'+k)
    ok(f'{k} fights back',s.e("G.player.hp")<100,[round(s.e("G.player.hp"),1),s.e("E.state")])
# the lantern
s.e("for(const e of G.enemies){G.release(e);e.char.dispose()};G.enemies.length=0;G.free=true");s.run(6);s.e("G.player.place(0,30,0);G.view.snap(1.2)");press('lamp',.1,.8);ok('lantern in the hand',s.e("!!G.player.lamp"));pic('c3');s.e("G.input.move");press('lamp');ok('lantern away',not s.e("!!G.player.lamp"))
# townspeople
p0=s.e("Object.values(G.mission.npc).filter(n=>n.spots).map(n=>[n.pos.x,n.pos.z])");s.run(45);p1=s.e("Object.values(G.mission.npc).filter(n=>n.spots).map(n=>[n.pos.x,n.pos.z])");mv=[round(((a[0]-b[0])**2+(a[1]-b[1])**2)**.5,1) for a,b in zip(p0,p1)];ok('townspeople walk about',sum(m>2 for m in mv)>=len(mv)/2,mv)
s.e("(()=>{const n=Object.values(G.mission.npc).find(n=>n.spots);globalThis.N=n;n.wait=99;n.path=null;n.pos.set(0,G.world.physics.floor(0,30),30);G.player.place(0,27,0);G.view.snap(Math.PI)})()");s.e("G.input.press('sprint',true,'t');dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");s.run(1.3);s.e("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}));G.input.press('sprint',false,'t')");d=s.e("Math.hypot(N.pos.x-G.player.pos.x,N.pos.z-G.player.pos.z)");ok('people cannot be walked through',d>.55 and s.e("Math.hypot(N.pos.x,N.pos.z-30)")>.1,round(d,2))
s.e("G.player.place(N.pos.x,N.pos.z+1.3,Math.PI);G.barkAt=0;G.view.snap(0)");s.run(.4);lab=s.e("G.interact.near?.label()");press('interact',.06,.3);ok('a passer-by answers',s.e("!document.querySelector('#sub').hidden"),[lab,s.e("document.querySelector('#sub').textContent")])
s.e("G.audio.start()");s.g.wait_for_timeout(600);v=s.e("(async()=>{const o={};for(const l of ['te','en']){G.settings.voice=l;o[l]=await G.audio.say({v:1})}G.settings.voice='off';o.off=await G.audio.say({v:1});return o})()");ok('voices play in both languages and can be off',v['te']>.5 and v['en']>.5 and v['off']==0,v)
ok('no errors',not s.err,s.err);print(sum(R),'of',len(R),'passed');s.close()
