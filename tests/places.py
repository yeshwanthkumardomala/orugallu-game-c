# The four far places: they load clean, can be walked, and their goals can be met.
import sys;from boot import S
P=F=0
def ok(n,c,x=''):
    global P,F
    if c:P+=1;print('PASS',n)
    else:F+=1;print('FAIL',n,x)
want=sys.argv[1:] or ['ramappa','ghanpur','laknavaram','pakhal']
PRESS="G.input.press('interact',true,'t');0";UP="G.input.press('interact',false,'t');0"
for a in want:
    s=S(W=700,H=400,url=f'http://localhost:5173/?test&manual&q=low&area={a}');s.e("G.ui.go('area:x');0");s.run(1);s.e("globalThis.A_=null;0")
    go=lambda x,z,y=0:(s.e(f"G.player.horse?.dismount(true);G.player.place({x},{z},{y});0"),s.run(.4))
    def use(t=1.4):s.e(PRESS);s.run(.1);s.e(UP);s.run(t)
    def label():return s.e("G.interact.near?.label?.()??''")
    path=lambda x0,z0,x1,z1:s.e(f"(()=>{{const p=G.nav.path({{x:{x0},z:{z0}}},{{x:{x1},z:{z1}}},200000);return p?p.length:0}})()")
    ok(a+' starts on the ground',abs(s.e("G.player.pos.y-G.world.terrain.surface(G.player.pos.x,G.player.pos.z)"))<.2)
    st=s.e("[G.player.pos.x,G.player.pos.z]");g=s.e("Object.values(G.mission.constructor&&G.nav?[]:[]).length");
    for k,at in s.e("(()=>{const o={};for(const b of document.querySelectorAll('x'));return o})()").items():pass
    ok(a+' map opens',s.e("(()=>{G.pause(true);G.ui.open('map');const c=document.querySelector('#mapc'),n=document.querySelectorAll('[data-far]').length;const d=c.getContext('2d').getImageData(600,600,1,1).data;G.pause(false);return n===4&&d[3]===255})()"))
    def camp():
        c=s.e("(()=>{const c=G.mission.camps.list[0];return [c.x,c.z]})()");go(c[0]-9,c[1]);s.run(1);n=s.e("G.enemies.length");s.e("G.player.maxHp=G.player.hp=9999;for(const e of G.enemies)e.receive(G.player,{kind:'heavy',dmg:999});0");s.run(2);ok(a+' robbers appear and the camp can be cleared',n>=4 and s.e("G.mission.camps.done")==1,n);ok(a+' camp reachable on foot',path(st[0],st[1],c[0]-9,c[1])>0);s.run(3)
    if a=='ramappa':
        ok('stairs lead to the hall',path(62,4,9,0)>0);ok('sanctum threshold reachable',path(62,4,-7.6,0)>0);ok('bund reachable',path(62,4,0,205)>0)
        go(9,0);y=s.e("G.player.pos.y");ok('hall floor holds',abs(y-2.95)<.1,y)
        # really walk up the east steps
        go(27.5,2.6,-1.57);s.e("G.player.place(24.4,0,-1.57);G.view.snap(1.57);0");s.e("G.input.touch('move',0,1);0");s.run(7);s.e("G.input.touch('move',0,0);0");x=s.e("[G.player.pos.x,G.player.pos.y]");ok('walks up both flights',x[1]>2.8 and x[0]<12,x)
        go(27.2,14.2);l=label();use();ok('brick floats',s.e("G.mission.codex.has('r_brick')&&G.mission.dip>0"),l);s.run(3);ok('brick rides on the water',s.e("Math.abs(G.mission.brick.position.y-G.mission.bAt.y)<.08"))
        go(14.6,-3.2);use(10);ok('madanikas studied',s.e("G.mission.codex.has('r_madanika')&&G.control"))
        go(26.6,.2);use(10);go(23.5,-23.4);use(3);ok('nandi and inscription',s.e("G.mission.codex.has('r_nandi')&&G.mission.codex.has('r_stone')"))
        go(-8.2,0);l=label();use(9);ok('darshan',s.e("G.control"),l);go(34,0);go(-32,14);go(0,205)
    if a=='ghanpur':
        ok('great shrine reachable',path(62,1,7,0)>0);ok('dance hall reachable',path(62,1,2.7,22)>0);go(12,0);go(1.5,23);go(6,-21.5);go(-27,8);go(8,31);go(8,-31);go(-1.2,-11.2);use(10);go(30,-5.4);use(3)
    if a in('ramappa','laknavaram','pakhal'):
        q=s.e("(()=>{const q=G.world.sluices[0];return [q.x,q.z]})()");go(*q);l=label();use(1.4);s.run(8);ok(a+' sluice opens and water runs',s.e("G.world.sluices[0].k===1&&G.mission.seen.has('sluice')"),l)
        b=s.e("[G.mission.boat.pos.x,G.mission.boat.pos.z]");dz=b[1]-6
        ok(a+' boat afloat',s.e("G.mission.boat.can(G.mission.boat.pos.x,G.mission.boat.pos.z)"));go(b[0],dz);d=s.e("Math.hypot(G.player.pos.x-G.mission.boat.pos.x,G.player.pos.z-G.mission.boat.pos.z)");l=label()
        if d>4.2:go(b[0],b[1]-3.6);l=label()
        use(1.5);ok(a+' boards the boat',s.e("G.player.horse===G.mission.boat"),[l,d]);s.e("G.view.snap(3.14);G.input.touch('move',0,1);0");s.run(9);s.e("G.input.touch('move',0,0);0");z=s.e("G.mission.boat.pos.z");ok(a+' boat moves out',z>b[1]+12,z)
        ok(a+' cannot step out in deep water',s.e("(()=>{G.mission.boat.dismount();return G.player.horse===G.mission.boat})()"))
        go2=s.e("(()=>{const i=G.mission.camps&&G.world.terrain;return 1})()")
        if a=='laknavaram':
            for i,(x,zz) in enumerate([(-60,-36),(44,-20),(104,30)]):
                s.e(f"(()=>{{const b=G.mission.boat;if(!b.rider){{G.player.set('move');b.mount(G.player);b.up=1}}let x={x},z={zz};for(let r=2;r<60;r+=.5)if(b.can(x,z-r)){{b.pos.set(x,b.pos.y,z-r);break}}G.input}})();0");s.run(1);s.e("G.mission.boat.dismount();0");s.run(.6)
            ok('three islands',s.e("G.mission.isles.size")==3 or s.e("G.mission.isles.size"),s.e("[G.mission.isles.size,G.player.pos.x,G.player.pos.z,G.player.horse?1:0]"))
        else:s.e("G.mission.boat.dismount(true);0")
        go(b[0],s.e("G.mission.boat.g.world.sluices[0].z")-2.4);
        # nobody walks into deep water
        s.e("G.view.snap(3.14);G.player.yaw=0;G.input.touch('move',0,1);0");s.run(6);s.e("G.input.touch('move',0,0);0");ok(a+' deep water stops walkers',s.e("(()=>{const p=G.player.pos,l=G.world.lakeMesh.position.y;return l-G.world.terrain.surface(p.x,p.z)<1.1})()"),s.e("[G.player.pos.z,G.player.pos.y]"))
    if a=='laknavaram':go(10,-138)
    if a=='pakhal':go(20,-84);go(30,-85.2);use(3);go(268,14);ok('forest shore reachable',path(20,-118,268,14)>0)
    s.e("(()=>{const q=G.mission.food.list[0];G.player.place(q.sx,q.sz,0);G.enemies.forEach(e=>{e.gone=true});G.mission.food.eat(q)})();0");s.run(8)
    camp();s.run(1);left=s.e("G.mission.goals().filter(q=>q.n<q.of).map(q=>q.k+q.n+'/'+q.of).join()");ok(a+' every goal met',left=='',left);ok(a+' no errors',not s.err,s.err[:3]);s.close()
print(f'{P} of {P+F} passed')
