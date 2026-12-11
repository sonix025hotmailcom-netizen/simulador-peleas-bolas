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
        async def confirm():
            await pg.wait_for_timeout(400)
            btns = await pg.query_selector_all('#sheet button.danger, #sheet .btn.danger, #sheet button:has-text("Borrar")')
            await btns[-1].click(); await pg.wait_for_timeout(700)
        # borrar uno por uno
        for k in range(2):
            t = await pg.query_selector('.fcard button[title="Borrar"]'); await t.click(); await confirm()
            print('left', await pg.evaluate('() => window.__kbs.S.cfg.fighters.length'), await pg.inner_text('#ovlMsg'))
        await pg.screenshot(path=f'{OUT}/u4_empty.png')
        await pg.evaluate('() => document.getElementById("ovlPlay").click()'); await pg.wait_for_timeout(500)
        # agregar 3 desde plantillas
        for k in range(3):
            await pg.click('button:has-text("Agregar peleador")'); await pg.wait_for_timeout(700)
            tiles = await pg.query_selector_all('#sheet .tpl, #sheet .tpl-it, #sheet [data-tpl]')
            if not tiles: tiles = await pg.query_selector_all('#sheet button.card, #sheet .grid button')
            await tiles[k * 3].click(); await pg.wait_for_timeout(700)
        print('after add', await pg.evaluate('() => window.__kbs.S.cfg.fighters.map(f => f.name)'))
        # borrar todos
        await pg.click('button:has-text("Borrar todos")'); await confirm()
        print('after clear', await pg.evaluate('() => window.__kbs.S.cfg.fighters.length'))
        await pg.click('button:has-text("1 vs 1")'); await pg.wait_for_timeout(400)
        await (await pg.query_selector_all('#sheet button'))[-1].click(); await pg.wait_for_timeout(1500)
        print('back', await pg.evaluate('() => window.__kbs.S.cfg.fighters.map(f => f.name)'))
        await pg.evaluate('() => { window.scrollTo(0,0); document.getElementById("ovlPlay").click(); }'); await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f'{OUT}/u4_play.png')
        print(errs[:5]); await b.close()
asyncio.run(main())
