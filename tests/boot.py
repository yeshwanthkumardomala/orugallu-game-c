import sys,json,time,subprocess
from playwright.sync_api import sync_playwright
from w import ARGS
# The one ignored notice comes from inside the Rapier package when it unpacks itself.
class S:
    def __init__(s,W=1280,H=720,url='http://localhost:5173/?test&manual&q=low',**kw):
        s.p=sync_playwright().start();s.b=s.p.chromium.launch(args=ARGS);s.c=s.b.new_context(viewport={'width':W,'height':H},**kw);s.g=s.c.new_page();s.err=[]
        s.g.on('console',lambda m:(s.err.append(m.text[:700]),print('LOG',m.text[:700])) if m.type in('error',) or m.type=='warning' and 'GPU stall' not in m.text and not m.text.startswith('using deprecated parameters for the initialization') else None);s.g.on('pageerror',lambda e:(s.err.append(str(e)),print('ERR',str(e)[:500],(getattr(e,'stack','') or '')[:500])))
        s.g.goto(url,timeout=120000)
        for _ in range(360):
            if s.e('!!globalThis.READY'):break
            if s.err:s.close();raise SystemExit('page error')
            s.g.wait_for_timeout(500)
    def e(s,x):return s.g.evaluate(x)
    def run(s,sec,fps=30,draw=False):
        """advance the game by simulated time; rendering is skipped unless asked, so tests run fast"""
        s.e(f'(()=>{{const R=G.renderer;R._r??=R.render;R.render={"R._r" if draw else "()=>{}"};for(let i=0;i<{int(sec*fps)};i++)G.frame(1/{fps});R.render=R._r;}})()')
    def shot(s,path):s.e('G.frame(1/60);(()=>{const g=G.renderer.r.getContext(),p=new Uint8Array(4);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p)})()');s.g.screenshot(path=path,timeout=120000)
    def close(s):s.b.close();s.p.stop()
