import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, base64, sys, time
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 900})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML)
        await pg.wait_for_timeout(1200)
        await pg.evaluate('''async () => { const k = window.__kbs; k.S.cfg.fighters.forEach(f => f.hp = 160); k.S.cfg.settings.quality = '720'; k.S.cfg.settings.fps = 30; await k.rebuild(false); }''')
        t0 = time.time()
        await pg.evaluate('() => { window.__kbs.startExport(); }')
        for i in range(240):
            await pg.wait_for_timeout(1000)
            done = await pg.evaluate('() => !!window.__lastExport')
            lab = await pg.evaluate('() => (document.querySelector("#sheet .hint")||{}).textContent')
            if i % 5 == 0: print(round(time.time()-t0), lab)
            if done: break
        r = await pg.evaluate('''async () => { const r = window.__lastExport; const buf = new Uint8Array(await r.blob.arrayBuffer()); let s=''; for (let i=0;i<buf.length;i+=32768) s += String.fromCharCode.apply(null, buf.subarray(i,i+32768)); return {b64: btoa(s), ext: r.ext, dur: r.duration, webgl: r.webgl}; }''')
        open(OUT + '/export_test.' + r['ext'], 'wb').write(base64.b64decode(r['b64']))
        print('saved', r['ext'], r['dur'], 'webgl', r.get('webgl'), 'secs', round(time.time()-t0))
        await pg.screenshot(path=OUT + '/export_modal.png')
        for l in [x for x in logs if 'GL Driver' not in x and 'GPU stall' not in x][:30]: print(l)
        await b.close()
asyncio.run(main())
