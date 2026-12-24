import sys;sys.path.insert(0,'/home/claude/ORUGALLU/tests');from shot import view
n=sys.argv[1]
view([{'n':n}],[(1.2,1.2,4.2,0,.92,0),(-2.6,1.2,-3.4,0,.92,0),(.28,1.68,.75,0,1.62,.03),(.9,1.45,1.35,0,1.28,0)],'/tmp/c.png')
