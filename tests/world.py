# The joined map: places found by walking near them, camps, map page, compass, travel. Dev server on 5173.
import sys;from boot import S
R=[]
def ok(n,c,x=''):R.append(bool(c));print('PASS' if c else 'FAIL',n,x,flush=True)
s=S();s.e("localStorage.clear();G.settings.lang='en';G.ui.go('roam');0");s.run(1)
s.e("Promise.all([import('/src/world/plan.js'),import('/src/world/real.js')]).then(([m,r])=>{globalThis.PL=m;globalThis.RL=r;0})")
ok('every place keeps its true direction from the temple',s.e("RL.PLACES_REAL.filter(q=>['bhadrakali','svayambhu','padmakshi','siddhesvara','nakkala','ursu','mattewada'].includes(q.id)).every(q=>{const m=RL.metres(q),g={bhadrakali:PL.BHADRA,svayambhu:PL.O,padmakshi:PL.HILLS[0],siddhesvara:PL.SIDDHA,nakkala:PL.HILLS[2],ursu:PL.HILLS[3],mattewada:PL.MATTE}[q.id];return Math.abs(Math.atan2(m.x,m.z)-Math.atan2(g.x,g.z))<.02&&Math.abs(Math.hypot(m.x,m.z)/5-Math.hypot(g.x,g.z))<2})"))
def path(a,b):return s.e(f"(()=>{{const p=G.nav.path({{x:{a[0]},z:{a[1]}}},{{x:{b[0]},z:{b[1]}}},900000);return p?p.length:0}})()")
O=s.e("[PL.O.x,PL.O.z]");T=(0,75)
for n,b in(('the north gate',(O[0],O[1]-330)),('the west gate',(O[0]-330,O[1])),('the south gate road',(O[0]-240,O[1])),('Bhadrakali','B'),('Padmakshi hilltop','P'),('Nakkalagutta','N'),('Ursu Gutta','U'),('the raiders camp',(-60,-52))):
    b={'B':"PL.BHADRA.x,PL.BHADRA.z+14",'P':"PL.HILLS[0].x+1,PL.HILLS[0].z+4",'N':"PL.HILLS[2].x,PL.HILLS[2].z",'U':"PL.HILLS[3].x+3,PL.HILLS[3].z"}.get(b,b)
    if isinstance(b,str):b=s.e(f"[{b}]")
    n1=path(T,b);ok(f'there is a walkable way from the temple to {n}',n1>0,n1)
for i,c in enumerate(s.e("PL.CAMPS.map(c=>[c.id,c.x,c.z])")):
    s.e(f"G.player.place({c[1]}+30,{c[2]}+22,0);0");s.run(.6);k=s.e(f"(()=>{{const c=G.mission.city.camps.list[{i}];return [c.foes?.length,c.foes?.filter(e=>G.nav.free[G.nav.cell(e.pos.x,e.pos.z)]).length]}})()");ok(f'camp {c[0]} wakes with men on open ground',k[0] and k[0]==k[1],k)
s.e("(()=>{const c=G.mission.city.camps.list[1];G.player.place(c.x+20,c.z+20,0)})();0");s.run(.5);s.e("G.mission.city.camps.list[1].foes.forEach(e=>{e.state='dead';e.gone=true});0");s.run(2);ok('a beaten camp is marked cleared and earns a point',s.e("G.mission.city.camps.done==1&&G.mission.points>0"))
s.e("G.pause(true);G.ui.open('map');0");ok('the map lists six camps with distance',s.e("document.querySelectorAll('.mapw li').length")==6,s.e("[...document.querySelectorAll('.mapw li')].map(l=>l.innerText.replace(/\\n/g,' ')).slice(0,3)"))
s.e("document.querySelector('#mr').click();0");ok('the real map opens',s.e("document.querySelector('#mapc').tagName")=='IMG');s.e("document.querySelector('#mr').click();document.querySelector('[data-at=city]').click();0");s.run(.5);ok('travel to the market street',s.e("Math.abs(G.player.pos.x-PL.O.x+93)<2"))
s.e("G.player.hp=0;G.player.alive=false;G.retry();0") ;s.run(.5);ok('after a defeat you wake at the nearest place',s.e("G.player.hp>0&&Math.abs(G.player.pos.x-PL.O.x)<340"))
ok('no errors',not s.err,s.err[:3]);print(sum(R),'of',len(R),'passed');s.close()
