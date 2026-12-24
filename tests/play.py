"""Plays the whole first chapter with keyboard events, from New game to the ending. Usage: python3 tests/play.py [skill 0..1]"""
import sys,os,json,random;sys.path.insert(0,os.path.dirname(__file__));from boot import S
BOT='''
globalThis.BOT={down:new Set(),log:[],t:0,step:'',deaths:0,skill:%s,pickKill:Math.random()<.5,stuck:0,maxStuck:0,
 key(c,on){if(on===this.down.has(c))return;on?this.down.add(c):this.down.delete(c);dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code:c,bubbles:true}))},
 mouse(b,on){const c='M'+b;if(on===this.down.has(c))return;on?this.down.add(c):this.down.delete(c);(on?G.renderer.r.domElement:window).dispatchEvent(new MouseEvent(on?'mousedown':'mouseup',{button:b,bubbles:true}))},
 none(){for(const c of[...this.down])c[0]==='M'?this.mouse(+c[1],false):this.key(c,false)},
 go(x,z,run,stop=.8){const p=G.player.pos;if(Math.hypot(x-p.x,z-p.z)<stop){this.key('KeyW',false);this.key('ShiftLeft',false);return true}
  this.rp=(this.rp??0)-1;if(this.rp<=0||!this.path?.length||this.gx!==x){this.rp=20;this.gx=x;this.path=G.nav.path(p,{x,z},30000);if(!this.path)this.log.push('NO PATH '+[p.x,p.z,x,z].map(v=>v.toFixed(1)))}
  if(!this.path)return false;while(this.path.length>1&&Math.hypot(this.path[0].x-p.x,this.path[0].z-p.z)<.7)this.path.shift();const q=this.path[0];G.view.yaw=Math.atan2(q.x-p.x,q.z-p.z)+Math.PI;this.key('KeyW',true);this.key('ShiftLeft',!!run&&G.player.stam>30);
  const m=Math.hypot(p.x-(this.lx??9e9),p.z-(this.lz??0));this.lx=p.x;this.lz=p.z;this.stuck=m<.01?this.stuck+1:0;this.maxStuck=Math.max(this.maxStuck,this.stuck);if(this.stuck===90)this.log.push('STUCK '+G.mission.id+' '+p.x.toFixed(1)+','+p.y.toFixed(1)+','+p.z.toFixed(1)+' '+G.player.state);return false},
 tap(k){this.tp=(this.tp??0)+1;if(k[0]==='M')this.mouse(+k[1],this.tp%%4<2);else this.key(k,this.tp%%4<2)},
 fight(){const P=G.player,e=G.nearestFoe(40);if(!e)return;const d=e.dist(P);this.mouse(0,false);const threat=G.enemies.find(q=>q.alive&&!q.ally&&q.state==='attack'&&q.t<q.atk.hit+.05&&q.dist(P)<2.9);
  if(threat){if(this.react!==threat.atk){this.react=threat.atk;this.will=Math.random()<this.skill}if(this.will){if(threat.atk.kind==='heavy'){this.mouse(2,false);this.tap('KeyC');return}this.key('KeyW',false);G.view.yaw=P.faceTo(threat.pos)+Math.PI;this.mouse(2,true);return}}
  this.mouse(2,false);if(P.hp<40&&P.aid>0&&d>3){this.key('KeyW',false);this.tap('KeyH');return}if(d>1.9){this.go(e.pos.x,e.pos.z,d>8,1.7);return}this.key('KeyW',false);G.view.yaw=P.faceTo(e.pos)+Math.PI;if(P.stam>22)this.tap(Math.random()<.04?'KeyF':'M0')},
 tick(){const m=G.mission;this.t+=1/30;if(m.id!==this.step){this.log.push(this.t.toFixed(0)+'s '+m.id+' hp '+G.player.hp.toFixed(0));this.step=m.id;this.none();this.stuck=0;this.path=null}
  if(!G.player.alive){this.none();if(!document.querySelector('#dead').hidden){this.deaths++;this.log.push('DIED at '+m.id+' '+this.t.toFixed(0));G.ui.dead(false);G.retry()}return}
  if(G.ui.page==='end'){this.done=true;return}
  if(G.inScene){this.key('KeyE',true);return}if(G.choosing){this.none();G.choose(this.pickKill?1:0);return}if(G.talking){this.tp2=(this.tp2??0)+1;this.key('KeyE',this.tp2%%30<3);return}if(G.inScene===false&&this.down.has('KeyE')&&!G.interact.near)this.key('KeyE',false);
  if(m.id==='spar'){const s=m.sub.find(s=>s.n<s.of),e=m.partner;if(!s||!e)return this.none();if(s.k==='light'||s.k==='heavy'){this.mouse(2,false);if(e.dist(G.player)>1.7)this.go(e.pos.x,e.pos.z,false,1.6);else{this.key('KeyW',false);G.view.yaw=G.player.faceTo(e.pos)+Math.PI;this.tap(s.k==='light'?'M0':'KeyF')}}else if(s.k==='bash'){if(e.dist(G.player)>1.7){this.mouse(2,false);this.go(e.pos.x,e.pos.z,false,1.6)}else{this.key('KeyW',false);G.view.yaw=G.player.faceTo(e.pos)+Math.PI;this.mouse(2,true);if(G.player.state==='block'&&G.player.t>.1)this.tap('M0');else this.mouse(0,false)}}else if(s.k==='block'){this.none1();G.view.yaw=G.player.faceTo(e.pos)+Math.PI;this.mouse(2,true)}else{this.mouse(2,false);this.tap('KeyC')}return}
  if(G.inCombat){this.key('KeyE',false);this.fight();return}
  this.mouse(0,false);this.mouse(2,false);
  if(m.id==='chase'){const e=m.runner;if(e&&e.state!=='yield')this.go(e.pos.x,e.pos.z,true,.4);else this.none();return}
  if(m.id==='clues'){const c=[[-45.6,33.4],[-51.6,8.5],[-48.8,-13]][m.clue];if(c&&this.go(c[0],c[1],false,1)&&G.interact.near&&!G.interact.near.idle)this.tap('KeyE');return}
  if(m.id==='camp'){const e=G.nearestFoe(200);if(G.interact.near&&!G.interact.near.idle&&!G.inCombat){this.tap('KeyE');this.key('KeyW',false);return}if(e)this.go(e.pos.x,e.pos.z,false,1.5);if(e&&e.dist(G.player)<1.9)this.tap('M0');return}
  const k=m.marker;if(G.interact.near&&!G.interact.near.idle&&this.go(G.interact.near.x,G.interact.near.z,false,G.interact.near.r*.9)){this.tap('KeyE');return}if(k)this.go(k.x,k.z,!0,.5)},
 none1(){this.key('KeyW',false);this.mouse(0,false);this.key('KeyF',false)}
};
globalThis.PLAY=n=>{const r=G.renderer.render;G.renderer.render=()=>{};for(let i=0;i<n&&!BOT.done;i++){BOT.tick();G.frame(1/30)}G.renderer.render=r;return [BOT.t,G.mission.id,BOT.done??false]};
'''
def main(skill=.75,shots=None,limit=1500):
    s=S();s.e('localStorage.clear()');s.e(BOT%skill);s.e("G.ui.go('new')");last='';n=0
    while True:
        r=s.e('PLAY(150)')
        if shots and r[1]!=last:last=r[1];s.shot(f'{shots}/{n:02d}_{last}.png');n+=1
        if r[2] or r[0]>limit:break
    out=s.e("({log:BOT.log,deaths:BOT.deaths,done:!!BOT.done,maxStuckSeconds:BOT.maxStuck/30,stats:G.mission.stats,choices:G.mission.choices,points:G.mission.points,saved:JSON.parse(localStorage.getItem('orugallu.save')||'null')})");out['errors']=s.err;s.close();return out
if __name__=='__main__':print(json.dumps(main(float(sys.argv[1]) if len(sys.argv)>1 else .75),indent=1,ensure_ascii=False))
