import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1210, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); logs=[]
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        pg.on('console', lambda m: logs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        await pg.goto('http://127.0.0.1:8765/index.html')
        await pg.wait_for_timeout(2500)
        await pg.evaluate("() => document.getElementById('btnStageFS').click()")
        for i, vh in enumerate([700, 756, 720, 756]):
            await pg.set_viewport_size({'width': 1210, 'height': vh}); await pg.wait_for_timeout(120)
        for i in range(3):
            await pg.wait_for_timeout(1500)
            await pg.screenshot(path=f'{OUT}/fs2_{i}.png')
        print(await pg.evaluate("() => { const S=[...document.querySelectorAll('#stageBox canvas')].map(c=>[c.id,c.width,c.height,c.style.width,c.style.height,getComputedStyle(c).display]); return S }"))
        await pg.evaluate("() => document.getElementById('fsExit').click()")
        await pg.wait_for_timeout(800)
        await pg.evaluate("() => document.getElementById('btnPageFS').click()")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/fs2_page.png')
        print(logs[:10])
        await b.close()
asyncio.run(main())
