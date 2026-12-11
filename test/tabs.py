import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        logs = []
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error','warning') else None)
        await pg.goto(HTML)
        await pg.wait_for_timeout(1200)
        await pg.tap('.tabs button[data-tab=fight]')
        await pg.wait_for_timeout(300)
        el = pg.locator('.panel')
        await el.screenshot(path=f'{OUT}/tab_fight.png')
        await pg.tap('.tabs button[data-tab=video]')
        await pg.wait_for_timeout(300)
        await el.screenshot(path=f'{OUT}/tab_video.png')
        await pg.tap('.tabs button[data-tab=fighters]')
        await pg.wait_for_timeout(300)
        await pg.tap('text=Agregar peleador')
        await pg.wait_for_timeout(500)
        await pg.screenshot(path=f'{OUT}/tpl.png')
        await pg.tap('.tpl >> nth=2')
        await pg.wait_for_timeout(1200)
        # open ability settings of the new fighter (kaito is open)
        await pg.locator('.fcard.open .abrow button[title=Ajustes]').first.tap()
        await pg.wait_for_timeout(500)
        await pg.locator('.fcard.open').screenshot(path=f'{OUT}/card_kaito.png')
        # confirm dialog for delete
        await pg.locator('.fcard.open button[title=Borrar]').tap()
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/confirm.png')
        await pg.tap('#sheet .foot .btn.accent')
        await pg.wait_for_timeout(600)
        n = await pg.evaluate('() => window.__kbs.S.cfg.fighters.length')
        print('fighters after delete', n)
        for l in logs[:20]: print(l)
        await b.close()
asyncio.run(main())
