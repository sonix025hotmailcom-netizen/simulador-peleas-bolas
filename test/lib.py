import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page(); logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text) if m.type in ('error',) else None)
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML); await pg.wait_for_timeout(2500)
        await pg.tap('.fcard .fhead .nm'); await pg.wait_for_timeout(500)
        await pg.click('button:has-text("Biblioteca de armas")'); await pg.wait_for_timeout(1200)
        await pg.click('.chips button:has-text("Hachas")'); await pg.wait_for_timeout(700)
        await pg.screenshot(path=f'{OUT}/l_1_weapons.png')
        tiles = await pg.query_selector_all('.lib-grid .lib-it'); print('weapon tiles', len(tiles))
        await tiles[20].click(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/l_2_editor.png')
        await pg.click('#sheet .foot .btn.primary'); await pg.wait_for_timeout(1500)
        print('weapon', await pg.evaluate('() => { const w = window.__kbs.S.cfg.fighters[0].weapon; return [w.kind, w.len, w.grip, !!w.img] }'))
        # ability icon
        btn = (await pg.query_selector_all('.fcard.open button[title="Ajustes"]'))[0]; await btn.click(); await pg.wait_for_timeout(500)
        await pg.click('button:has-text("Biblioteca de íconos")'); await pg.wait_for_timeout(1500)
        await pg.fill('#sheet input[type=search]', 'fuego'); await pg.wait_for_timeout(800)
        n = len(await pg.query_selector_all('.lib-grid .lib-it')); print('fuego results', n)
        await pg.screenshot(path=f'{OUT}/l_3_icons.png')
        await (await pg.query_selector_all('.lib-grid .lib-it'))[2].click(); await pg.wait_for_timeout(1200)
        print('icon set', await pg.evaluate('() => (window.__kbs.S.cfg.fighters[0].abilities[0].icon||"").slice(0,30)'))
        await (await pg.query_selector_all('.fcard.open button[title="Ajustes"]'))[0].click(); await pg.wait_for_timeout(300)
        btn = (await pg.query_selector_all('.fcard.open button[title="Ajustes"]'))[1]; await btn.click(); await pg.wait_for_timeout(400)
        await pg.click('button:has-text("Biblioteca de íconos")'); await pg.wait_for_timeout(1000)
        await pg.click('.chips button:has-text("Pixel fantasía")'); await pg.wait_for_timeout(1000)
        await pg.screenshot(path=f'{OUT}/l_4_raven.png')
        await (await pg.query_selector_all('.lib-grid .lib-it'))[40].click(); await pg.wait_for_timeout(1500)
        await pg.evaluate("() => window.scrollTo(0,0)"); await pg.evaluate("() => document.getElementById('ovlPlay').click()")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f'{OUT}/l_5_play.png')
        print(logs[:8])
        await b.close()
asyncio.run(main())
