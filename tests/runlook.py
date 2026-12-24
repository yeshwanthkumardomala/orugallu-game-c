import sys,subprocess;from boot import S
s=S(W=600,H=700,url='http://localhost:5173/?test&manual&q=low');s.e("localStorage.clear();G.ui.go('roam');document.querySelector('#ui').style.visibility='hidden';0");s.run(.3);F=[]
for c in('jog','run'):
    for i in range(4):
        s.e("G.player.place(-36,50,0);G.view.update=()=>{const c=G.view.camera;c.position.set(%f,1.3,%f);c.fov=36;c.updateProjectionMatrix();c.lookAt(-36,1,50)};G.player.char.stow(true);G.player.update=dt=>{const c=G.player.char;c.root.rotation.y=0;c.update(dt,G.view.camera.position)};G.player.char.play('%s',0);0"%((-36+(3.2 if i%2 else 0.6)),50+(.9 if i%2 else 3.4),c));s.run(.21+.02*i);p=f'/tmp/fx/u{len(F)}.png';s.shot(p);F.append(p)
s.e("G.view.update=()=>{const c=G.view.camera;c.position.set(-60,2.2,42);c.fov=60;c.updateProjectionMatrix();c.lookAt(-70,1,36)};0");s.run(.3);s.shot('/tmp/fx/u8.png');F.append('/tmp/fx/u8.png');subprocess.run(['montage',*F,'-tile','5x','-geometry','400x466+2+2','/tmp/fx/m.jpg']);s.close()
