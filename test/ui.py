import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, sys
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 915}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/m_0.png')
        await pg.tap('#ovlPlay')
        await pg.wait_for_timeout(7000)
        await pg.screenshot(path=f'{OUT}/m_1.png')
        # open first card
        await pg.tap('.fcard .fhead .nm')
        await pg.wait_for_timeout(400)
        # face -> image
        async with pg.expect_file_chooser() as fc:
            await pg.tap('.fcard.open .seg button:nth-child(3)')
        ch = await fc.value
        await ch.set_files(FIX + '/face.jpg')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{OUT}/m_2_crop.png')
        await pg.tap('#sheet .foot .btn.primary')
        await pg.wait_for_timeout(800)
        # weapon -> image
        async with pg.expect_file_chooser() as fc2:
            await pg.select_option('.fcard.open .field:has(> label:has-text("Tipo de arma")) select', 'image')
        ch2 = await fc2.value
        await ch2.set_files(FIX + '/sword.jpg')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/m_3_weapon.png', full_page=False)
        # rotate so the tip points right: the sword tip goes to the top-right (-45deg) -> rotate +45
        await pg.evaluate('''() => { const r = [...document.querySelectorAll('#sheet input[type=range]')][1]; r.value = 45; r.dispatchEvent(new Event('input')); }''')
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=f'{OUT}/m_4_weapon_rot.png')
        await pg.tap('#sheet .foot .btn.primary')
        await pg.wait_for_timeout(1500)
        await pg.tap('#ovlPlay') if await pg.is_visible('#ovlPlay') else None
        await pg.wait_for_timeout(6500)
        await pg.screenshot(path=f'{OUT}/m_5_after.png')
        await pg.evaluate('() => window.scrollTo(0, 0)')
        for l in logs[:30]: print(l)
        await b.close()
asyncio.run(main())
