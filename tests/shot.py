import subprocess,time,json,sys
from playwright.sync_api import sync_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def view(views,cams,out,W=700,H=900,anim=None,port=5199):
    s=subprocess.Popen(['python3','-m','http.server',str(port)],cwd='/home/claude/ORUGALLU',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(.8)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':W,'height':H});g.on('console',lambda m:print(m.text[:300]) if m.type=='error' else None);g.on('pageerror',lambda e:print('ERR',e))
            g.goto(f'http://localhost:{port}/tests/viewer.html');g.wait_for_function('window.ready',timeout=30000);g.evaluate(f'show({json.dumps(views)},{json.dumps(anim)})');f=[]
            for i,c in enumerate(cams):
                g.evaluate(f'cam({",".join(map(str,c))})');g.screenshot(path=f'/tmp/v{i}.png');f.append(f'/tmp/v{i}.png')
            b.close();subprocess.run(['montage',*f,'-tile',f'{min(len(f),4)}x','-geometry','+3+3',out])
    finally:s.kill()
