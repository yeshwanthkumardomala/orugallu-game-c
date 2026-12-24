import sys,subprocess;sys.path.insert(0,'/home/claude/ORUGALLU/tests');from shot import view
A=[('idle',1),('walk',.3),('walk',.75),('jog',.2),('run',.2),('guard',.5),('light1',.25),('light1',.45),('light2',.3),('light3',.4),('heavy',.35),('heavy',.6),('block',.4),('hit1',.1),('stagger',.5),('roll',.3),('death',1.3),('jump',.4),('dance',4),('namaste',1),('talk',2),('carve',.3)]
for k in (0,11):view([{'n':'hero','x':(i-5)*1.35,'a':a,'t':t,'r':.6} for i,(a,t) in enumerate(A[k:k+11])],[(0,1.5,17,0,.85,0)],f'/tmp/a{k}.png',1900,330,anim='idle')
subprocess.run('convert /tmp/a0.png /tmp/a11.png -append /tmp/a.png',shell=True)
