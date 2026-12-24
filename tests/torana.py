import sys,subprocess;from playwright.sync_api import sync_playwright;from w import ARGS
V=[(3,2.2,27,0,4.8,0,24),(.5,8,14,0,8,0,42),(5.2,8.2,7,4.4,8.2,0,30),(-2.6,8.6,6,-2.5,9,0,24),(3.2,4.5,8.5,4.0,5.6,0,28),(9,1.7,8,1,6,0,46)]
with sync_playwright() as p:
    b=p.chromium.launch(args=ARGS);g=b.new_page(viewport={'width':1300,'height':900});g.on('pageerror',lambda e:print(e));g.goto('http://localhost:5173/tests/torana.html?'+(sys.argv[1] if len(sys.argv)>1 else ''));g.wait_for_function('window.ready',timeout=90000)
    for i,v in enumerate(V):g.evaluate(f"show({','.join(map(str,v))})");g.screenshot(path=f'/tmp/tor/{i}.png')
    b.close()
subprocess.run('montage /tmp/tor/[0-5].png -tile 2x -geometry 1000x+3+3 /tmp/tor/all.png',shell=True)
