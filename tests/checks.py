"""Smaller checks: gamepad logic (simulated pad, not hardware), pause, saving, key remapping, collision, one-file build."""
import sys,os,glob;sys.path.insert(0,os.path.dirname(__file__));from boot import S
R=[]
def ok(n,c,x=''):R.append(bool(c));print('PASS' if c else 'FAIL',n,x)
s=S();s.e("localStorage.clear();G.ui.go('new')");s.run(1);ok('intro scene runs',s.e("G.inScene"));s.e("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'}))");s.run(1.6);ok('holding E skips the intro',s.e("G.mission.id")=='talkBhima');s.e("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'}))")
s.e("globalThis.PAD={index:0,id:'Xbox Wireless (simulated)',connected:true,axes:[0,-1,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};navigator.getGamepads=()=>[PAD]")
a=s.e("G.player.pos.toArray()");s.run(1);b=s.e("G.player.pos.toArray()");d=((a[0]-b[0])**2+(a[2]-b[2])**2)**.5;ok('pad: left stick walks',d>1.5,f'{d:.1f} m');ok('pad: prompts switch',s.e("G.input.device")=='xbox')
s.e("PAD.axes=[0,0,1,0]");y=s.e("G.view.yaw");s.run(.3);ok('pad: right stick turns camera',abs(s.e("G.view.yaw")-y)>.3);s.e("PAD.axes=[0,0,0,0]")
def press(i,want):s.e(f"PAD.buttons[{i}]={{pressed:true,value:1}}");s.run(.1);r=s.e("G.player.state");s.e(f"PAD.buttons[{i}]={{pressed:false,value:0}}");s.run(1.2);ok(f'pad: button {i} -> {want}',r==want,r)
for i,w in((2,'attack'),(3,'attack'),(1,'dodge'),(4,'block'),(0,'air')):press(i,w)
s.e("PAD.buttons[9]={pressed:true,value:1}");s.run(.1);ok('pad: Start pauses',s.e("G.paused"));t=s.e("G.mission.stats.time");s.run(1);ok('pause stops the clock',s.e("G.mission.stats.time")==t);s.e("PAD.buttons[9]={pressed:false,value:0}");s.run(.1);s.e("G.pause(false);navigator.getGamepads=()=>[]");s.run(.2)
s.e("G.settings.keys.light='KeyB'");s.e("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyB'}))");s.run(.1);ok('remapped key attacks',s.e("G.player.state")=='attack');s.e("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyB'}))");s.e("G.settings.keys.light='Mouse0'");s.run(1.5)
def walk(x,z,yaw,sec):
    s.e(f"G.player.place({x},{z},{yaw});G.view.yaw={yaw}+Math.PI;G.input.device='keys'");s.e("dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}))");s.run(sec);s.e("dispatchEvent(new KeyboardEvent('keyup',{code:'KeyW'}))");s.run(.4);return s.e("G.player.pos.toArray()")
import math
s.e("void(HTMLCanvasElement.prototype.requestPointerLock=()=>Promise.reject(new Error('refused')))");s.e("G.input.noLock=false;document.exitPointerLock()");s.g.wait_for_timeout(100);s.e("G.input.lock()");s.g.wait_for_timeout(100);s.run(.1)
s.g.mouse.move(600,350);s.run(.1);y=s.e("G.view.yaw");s.g.mouse.move(760,350,steps=6);s.run(.1);ok('mouse capture refused: moving the mouse still turns the camera',abs(s.e("G.view.yaw")-y)>.3)
s.g.mouse.move(640,350);s.run(.1);s.g.mouse.down();s.run(.1);ok('mouse capture refused: click still attacks',s.e("G.player.state")=='attack');s.g.mouse.up();s.run(1.5)
s.g.keyboard.press('v');s.run(.2);ok('V switches to first person',s.e("G.view.pov"));s.g.keyboard.press('v');s.run(.2)
s.g.keyboard.press('p');s.run(.2);ok('P frees the camera',s.e("!!G.view.fly"));s.g.keyboard.press('p');s.run(.2);ok('P returns to Mouli',s.e("!G.view.fly&&G.control"));s.g.mouse.move(640,350);s.run(.2)
p=walk(0,20.4,math.pi,5);ok('stairs lead up to the hall',p[1]>1.9,[round(v,2) for v in p])
p=walk(-6,0,-math.pi/2,4);ok('player stops at the shrine threshold',p[0]>-8.9,[round(v,2) for v in p])
p=walk(-36,20,-math.pi/2,3);ok('compound wall is solid',p[0]>-39.6,[round(v,2) for v in p])
p=walk(20,0,-math.pi/2,2);ok('platform edge cannot be walked through',p[0]>17,[round(v,2) for v in p])
s.e("G.mission.i=5;G.save()");s.g.reload();s.g.wait_for_function('globalThis.READY',timeout=180000);s.e("G.ui.go('cont')");s.run(.5);ok('continue restores the step',s.e("G.mission.id")=='priest',s.e("G.mission.id"));ok('no errors logged',not s.err,s.err[:2]);s.close()
f=glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../release/*.html'))
if f:
    s=S(url='file://'+os.path.abspath(f[0]).replace(' ','%20')+'?test&manual&q=low');s.e("G.ui.go('new')");s.run(1);s.e("G.sceneEnd()");s.run(1);s.shot('/tmp/single.png');ok('one-file build starts from disk',s.e("G.mission.id")=='talkBhima' and not s.err,s.err[:2]);s.close()
print(sum(R),'of',len(R),'passed');sys.exit(0 if all(R) else 1)
