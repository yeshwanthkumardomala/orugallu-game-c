# Phone-sized screen with simulated touch: buttons fit, do not overlap, and quick taps count.
from boot import S
s=S(W=844,H=390,has_touch=True,is_mobile=True);s.e("localStorage.clear();G.ui.go('roam')");s.run(1);s.e("G.input.touch('look',0,0)");s.run(.3)
r=s.e("""(()=>{const r=[...document.querySelectorAll('#tb button')].map(b=>({t:b.dataset.a,r:b.getBoundingClientRect()}));const hit=[];r.forEach((a,i)=>r.slice(i+1).forEach(b=>{if(a.r.left<b.r.right-1&&b.r.left<a.r.right-1&&a.r.top<b.r.bottom-1&&b.r.top<a.r.bottom-1)hit.push(a.t+'/'+b.t)}));return {n:r.length,overlap:hit,off:r.filter(a=>a.r.right>innerWidth||a.r.bottom>innerHeight||a.r.left<0||a.r.top<0).map(a=>a.t)}})()""")
print('PASS' if not r['overlap'] and not r['off'] else 'FAIL','buttons fit',r)
def tap(a):
    s.g.touchscreen.tap(*s.e(f"(()=>{{const r=document.querySelector('#tb [data-a={a}]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}})()"));s.run(.2)
tap('pov');print('PASS' if s.e("G.view.pov") else 'FAIL','tap: first person');tap('pov')
tap('fly');print('PASS' if s.e("!!G.view.fly") else 'FAIL','tap: free camera');tap('fly')
tap('light');print('PASS' if s.e("G.player.state")=='attack' else 'FAIL','tap: attack')
print('PASS' if not s.err else 'FAIL','no errors',s.err);s.close()
