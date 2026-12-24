import numpy as np,json,sys;import ramappa as R,bake
OUT='../assets_src/';rows=json.load(open('raw/rows.json'));B,COL,info=R.ramappa(rows);N,C2=R.precinct(rows,R.ramappa.api);YS,DY=1.2,.55
def lift(q):
    for m,l in q.items():q[m]=[(np.asarray(v)*[1,YS,1]+[0,DY,0],f,u) for v,f,u in l]
lift(B.q);lift(N.q);F0=info['F0']*YS+DY
near={'brick':(.42,.22,.15),'gilt':(.5,.36,.15),'dark':(.02,.02,.02)}
LM=[(-11.6,F0+1.2,1.2),(-11.6,F0+1.2,-1.2),(-8.2,F0+1.2,1.95),(-8.2,F0+1.2,-1.95)]
q=float(sys.argv[1]) if len(sys.argv)>1 else .6
for m,l in N.q.items():
    for v,f,u in l:B.add(m,v,f,u)
print({k:v for k,v in bake.run(B,'ramappa',q,LM,near,{'granite':1.5,'floor':1.2,'brick':1.2},size=120).items()})
C=[[round(float(c[0]),3),round(float(c[1]),3),round(float(c[2]),3),round(float(c[3]),3),round(float(c[4]*YS+DY),3),round(float(c[5]*YS+DY),3)] for c in COL+C2 if c[0]!='ramp']
json.dump({'col':C,'P0':info['P0']*YS+DY,'F0':F0,'top':R.ramappa.top*YS+DY},open(OUT+'models/ramappa.json','w'));print('RDONE',len(C),F0)
