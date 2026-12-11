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
        # cambiar el nombre del primero y guardarlo
        await pg.evaluate("() => { const S = window.__kbs.S; S.cfg.fighters[0].name = 'Mi Campeón'; S.cfg.fighters[0].hp = 1500; }")
        await (await pg.query_selector('.fcard button[title="Guardar en Mis peleadores"]')).click(); await pg.wait_for_timeout(800)
        print('saved', await pg.evaluate("() => JSON.parse(localStorage.getItem('kbs.mytpl.v1')).map(t => [t.name, t.hp])"))
        await pg.reload(); await pg.wait_for_timeout(2500)
        await pg.click('button:has-text("Agregar peleador")'); await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{OUT}/u5_picker.png')
        await (await pg.query_selector('#sheet .tpl.mine')).click(); await pg.wait_for_timeout(900)
        print('added', await pg.evaluate("() => window.__kbs.S.cfg.fighters.map(f => [f.name, f.hp, f.weapon.kind])"))
        # borrar de mis peleadores
        await pg.click('button:has-text("Agregar peleador")'); await pg.wait_for_timeout(900)
        await (await pg.query_selector('#sheet .tpl-del')).click(); await pg.wait_for_timeout(500)
        btns = await pg.query_selector_all('#sheet button:has-text("Borrar")'); await btns[-1].click(); await pg.wait_for_timeout(800)
        print('after delete', await pg.evaluate("() => localStorage.getItem('kbs.mytpl.v1')"))
        print(errs[:5]); await b.close()
asyncio.run(main())
