import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 1200, 'height': 860})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto('http://127.0.0.1:8765/' + sys.argv[1])
        await pg.wait_for_timeout(3000)
        await pg.evaluate("() => document.getElementById('ovlPlay').click()")
        await pg.wait_for_timeout(6000)
        gl = await pg.evaluate("() => { const c = document.getElementById('stageGL'); return c ? getComputedStyle(c).display : 'none' }")
        print('glCanvas display:', gl)
        print('howls:', await pg.evaluate("() => (window.LIBS.Howler._howls||[]).map(h => h.state())"))
        await pg.screenshot(path=OUT + '/csp.png')
        for l in [x for x in logs if 'GL Driver' not in x and 'GPU stall' not in x][:12]: print(l[:300])
        await b.close()
asyncio.run(main())
