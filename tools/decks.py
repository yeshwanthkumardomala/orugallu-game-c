"""Rectangles that cover the star-shaped platform and floor of Ramappa, added to ramappa.json for the collision solver."""
import json,numpy as np;from stone import *;from matplotlib.path import Path
f='../assets_src/models/ramappa.json';d=json.load(open(f));O=np.array(star2(18.7,[(1.6,0),(1.7,1.4),(1.8,1.4),(1.6,1.2)]))*[1.105,1]
def rects(P):
    xs=sorted(set(np.round(abs(P[:,0]),4)));out=[];pt=Path(P)
    for i,x in enumerate(xs):
        z=0
        for c in np.arange(.05,30,.05):
            if pt.contains_point((x-.02,c)):z=c
            else:break
        if z:out.append([0,0,round(float(x),2),round(float(z),2)])
    return out
d['deck']=[r+[-2,d['P0']] for r in rects(O)];h,q=7.35,11.95;d['floor']=[[0,0,h,h,-2,d['F0']],[0,0,4.8,q,-2,d['F0']],[(q-h)/2,0,(q+h)/2,4.8,-2,d['F0']]]
json.dump(d,open(f,'w'));print(d['deck'],d['P0'],d['F0'])
