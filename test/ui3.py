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
        # cambiar a plantillas nuevas por código y redibujar
        await pg.evaluate("""() => { const K = window.__kbs, S = K.S; S.cfg.fighters = [fighterFromTemplateKey('ninja'), fighterFromTemplateKey('voltio')]; }""") if False else None
        await pg.tap('.fcard .fhead .nm'); await pg.wait_for_timeout(500)
        await pg.select_option('.fcard.open select >> nth=1', label='Espada del trueno') if False else None
        sels = await pg.query_selector_all('.fcard.open select')
        for s in sels:
            opts = await s.evaluate('(e) => [...e.options].map(o => o.text)')
            if 'Espada del trueno' in opts: await s.select_option(label='Espada del trueno'); break
        await pg.wait_for_timeout(1500)
        print('weapon', await pg.evaluate('() => { const w = window.__kbs.S.cfg.fighters[0].weapon; return [w.kind, w.lib, w.name, w.damage] }'))
        await pg.screenshot(path=f'{OUT}/u3_1_weapon.png')
        # habilidad 0 -> shuriken, elegir bala
        btn = (await pg.query_selector_all('.fcard.open button[title="Ajustes"]'))[0]; await btn.click(); await pg.wait_for_timeout(400)
        sels = await pg.query_selector_all('.fcard.open .subcard select')
        await sels[0].select_option('shuriken'); await pg.wait_for_timeout(800)
        await pg.click('button:has-text("Elegir bala")'); await pg.wait_for_timeout(1200)
        print('bullet tiles', len(await pg.query_selector_all('#sheet .lib-grid .lib-it')))
        await pg.screenshot(path=f'{OUT}/u3_2_bullets.png')
        await (await pg.query_selector_all('#sheet .lib-grid .lib-it'))[90].click(); await pg.wait_for_timeout(1000)
        print('ability', await pg.evaluate('() => { const a = window.__kbs.S.cfg.fighters[0].abilities[0]; return [a.type, a.bullet] }'))
        await pg.screenshot(path=f'{OUT}/u3_3_ab.png')
        # HUD pixel
        await pg.evaluate("() => { const S = window.__kbs.S; S.cfg.settings.hud = 'pixel'; window.__kbs.restartPreview && window.__kbs.restartPreview(false); }")
        await pg.evaluate("() => window.scrollTo(0,0)"); await pg.evaluate("() => document.getElementById('ovlPlay') && document.getElementById('ovlPlay').click()")
        await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f'{OUT}/u3_4_play.png')
        print(logs[:8])
        await b.close()
asyncio.run(main())
