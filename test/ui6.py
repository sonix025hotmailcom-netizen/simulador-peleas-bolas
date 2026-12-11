import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML); await pg.wait_for_timeout(2500)
        await pg.evaluate("() => { window.__kbs.S.cfg.fighters[0].name = 'Sonic'; }")
        await pg.tap('.fcard .fhead .nm'); await pg.wait_for_timeout(600)
        await pg.click('button:has-text("Copiar habilidades de otra plantilla")'); await pg.wait_for_timeout(800)
        await pg.click('#sheet .tpl:has-text("Velocista")'); await pg.wait_for_timeout(1200)
        print(await pg.evaluate("() => { const f = window.__kbs.S.cfg.fighters[0]; return [f.name, f.weapon.kind, f.abilities.map(a => a.type), f.passive.type, f.passive.name] }"))
        el = await pg.query_selector('button:has-text("Foto al transformarse")'); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/u6.png')
        print(errs[:5]); await b.close()
asyncio.run(main())
