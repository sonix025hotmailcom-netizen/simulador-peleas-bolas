import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        for name, vp, mob in (('tab', {'width': 1210, 'height': 756}, False), ('mob', {'width': 390, 'height': 844}, True)):
            ctx = await b.new_context(viewport=vp, device_scale_factor=2, is_mobile=mob, has_touch=mob)
            pg = await ctx.new_page(); logs=[]
            pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
            pg.on('console', lambda m: logs.append(m.type+': '+m.text) if m.type=='error' else None)
            await pg.goto('http://127.0.0.1:8765/index.html')
            await pg.wait_for_timeout(2500)
            await pg.screenshot(path=f'{OUT}/fs_{name}_0.png')
            await pg.evaluate("() => document.getElementById('btnStageFS').click()")
            await pg.wait_for_timeout(5000)
            info = await pg.evaluate("() => { const c=[...document.querySelectorAll('#stageBox canvas')].find(x=>getComputedStyle(x).display!=='none'); return {fs: !!document.fullscreenElement, cls: document.getElementById('stageBox').className, cw: c.style.width, ch: c.style.height, w: c.width} }")
            print(name, info)
            await pg.screenshot(path=f'{OUT}/fs_{name}_1.png')
            await pg.evaluate("() => document.getElementById('fsExit').click()")
            await pg.wait_for_timeout(800)
            print(name, 'after exit', await pg.evaluate("() => document.getElementById('stageBox').className"))
            print(logs[:5])
            await ctx.close()
        await b.close()
asyncio.run(main())
