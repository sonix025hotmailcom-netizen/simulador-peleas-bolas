import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, base64
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
def durl(p, mime):
    return 'data:%s;base64,%s' % (mime, base64.b64encode(open(p,'rb').read()).decode())
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 1000})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML)
        await pg.wait_for_timeout(1200)
        face = durl(FIX + '/face.jpg', 'image/jpeg')
        sword = durl(FIX + '/sword.jpg', 'image/jpeg')
        await pg.evaluate('''async ([face, sword]) => {
          const k = window.__kbs; const f = k.S.cfg.fighters[0];
          f.face = { mode: 'image', image: face, zoom: 1.1, ox: 0, oy: 0.02, emblem: 'bolt', emoji: '' };
          f.weapon = { kind: 'image', mode: 'spin', len: 3.0, grip: 0.12, damage: 7, spin: 2.6, img: { src: sword, removeBg: true, tol: 42, global: false, rot: 45, flip: false } };
          await k.rebuild(false);
          k.S.seed = 4242; k.restartPreview(true);
        }''', [face, sword])
        for t in [2500, 6000, 9000]:
            await pg.wait_for_timeout(t if t == 2500 else 3000)
            await pg.locator('#stage').screenshot(path=f'{OUT}/custom_{t}.png')
        for l in logs[:20]: print(l)
        await b.close()
asyncio.run(main())
