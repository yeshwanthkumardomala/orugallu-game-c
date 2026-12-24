import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from playwright.sync_api import sync_playwright;from w import ARGS;import json
class Stage:
    def __init__(s,W=1800,H=520):s.p=sync_playwright().start();s.b=s.p.chromium.launch(args=ARGS);s.g=s.b.new_page(viewport={'width':W,'height':H});s.g.on('pageerror',lambda e:print('ERR',str(e)[:400]));s.g.goto('http://localhost:5173/tests/stage.html');s.g.wait_for_function('window.ready',timeout=120000)
    def show(s,L,cam,out):s.g.evaluate(f'show({json.dumps(L)},{json.dumps(cam)})');s.g.screenshot(path=out)
    def close(s):s.b.close();s.p.stop()
