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
        await (await pg.query_selector('.fcard button[title="Guardar en Mis peleadores"]')).click(); await pg.wait_for_timeout(800)
        print('rows', await pg.eval_on_selector_all('.saved-row', 'els => els.map(e => e.innerText.replace(/\\n/g, " | "))'))
        await (await pg.query_selector('.saved-row button[title="Agregar a la arena"]')).click(); await pg.wait_for_timeout(800)
        print('arena', await pg.evaluate("() => window.__kbs.S.cfg.fighters.map(f => f.name)"))
        el = await pg.query_selector('.saved-sec'); await el.scroll_into_view_if_needed(); await pg.wait_for_timeout(300)
        await pg.screenshot(path=OUT + '/u7.png')
        await (await pg.query_selector('.saved-row button[title="Borrar"]')).click(); await pg.wait_for_timeout(400)
        btns = await pg.query_selector_all('#sheet button:has-text("Borrar")'); await btns[-1].click(); await pg.wait_for_timeout(800)
        print('after delete rows', len(await pg.query_selector_all('.saved-row')))
        print(errs[:5]); await b.close()
asyncio.run(main())
