import sys,json,time,subprocess
from playwright.sync_api import sync_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def go(cams,out,W=1280,H=720,q='high'):
    with sync_playwright() as p:
        b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':W,'height':H});g.on('console',lambda m:print(m.text[:900]) if m.type in('error','warning') and 'GPU stall' not in m.text else None);g.on('pageerror',lambda e:print('ERR',str(e)[:600]))
        g.goto('http://localhost:5173/tests/world.html?q='+q);g.wait_for_function('window.ready',timeout=90000);f=[]
        for i,c in enumerate(cams):
            t=time.time();r=g.evaluate(f'cam({",".join(map(str,c))})');print(c[:3],r,round(time.time()-t,1),'s');g.screenshot(path=f'/tmp/w{i}.png',timeout=120000);f.append(f'/tmp/w{i}.png')
        b.close()
    if out:subprocess.run(['montage',*f,'-tile','2x','-geometry','+3+3',out])
