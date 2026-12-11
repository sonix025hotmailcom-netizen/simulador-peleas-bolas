import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, vp, mobile in (('desk', {'width': 1280, 'height': 860}, False), ('mob', {'width': 390, 'height': 844}, True)):
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if mobile else 1, is_mobile=mobile, has_touch=mobile)
            pg = await ctx.new_page()
            logs = []
            pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
            pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
            await pg.goto(HTML)
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'{OUT}/p_{name}_0.png')
            await pg.evaluate("() => document.getElementById('ovlPlay').click()")
            await pg.wait_for_timeout(9000)
            await pg.screenshot(path=f'{OUT}/p_{name}_1.png')
            gl = await pg.evaluate("() => { const c = document.getElementById('stageGL'); return c ? [c.width, c.height, getComputedStyle(c).display] : null }")
            print(name, 'glCanvas', gl)
            errs = [l for l in logs if ('error' in l.lower() or 'PAGEERROR' in l) and 'GL Driver' not in l]
            print(name, 'errors:', errs[:10])
            await ctx.close()
        await b.close()
asyncio.run(main())
