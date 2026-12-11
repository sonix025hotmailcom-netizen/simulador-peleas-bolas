import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, json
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
        await pg.wait_for_timeout(2500)
        st = await pg.evaluate('() => { const S = window.__kbs.S; return { fx: !!S.fx, gl: !!S.glCanvas && !S.glCanvas.classList.contains("hidden"), c2dHidden: S.canvas.classList.contains("hidden"), w: S.canvas.width, glw: S.glCanvas && S.glCanvas.width, glow: S.fx && S.fx.glowCanvas.width } }')
        print('state', st)
        await pg.screenshot(path=f'{OUT}/u_0.png')
        await pg.evaluate("() => document.getElementById('ovlPlay').click()")
        await pg.wait_for_timeout(6500)
        await pg.screenshot(path=f'{OUT}/u_1_play.png')
        bank = await pg.evaluate('() => { const B = window.__kbs.SfxBank; return { buf: !!B.buf, len: B.buf && B.buf.duration, howl: B.howl ? B.howl.state() : null, ctx: window.LIBS.Howler.ctx && window.LIBS.Howler.ctx.state } }')
        print('bank', bank)
        # open first card, face -> image
        await pg.tap('.fcard .fhead .nm')
        await pg.wait_for_timeout(500)
        col0 = await pg.evaluate('() => window.__kbs.S.cfg.fighters[0].color')
        async with pg.expect_file_chooser() as fc:
            await pg.tap('.fcard.open .seg button:nth-child(3)')
        ch = await fc.value
        await ch.set_files(FIX + '/face.jpg')
        await pg.wait_for_timeout(1200)
        await pg.evaluate('''() => { const l = [...document.querySelectorAll('#sheet label.sw')].find(x => x.textContent.includes('Quitar el fondo')); const i = l.querySelector('input'); i.checked = true; i.dispatchEvent(new Event('change')); }''')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{OUT}/u_2_face_editor.png')
        await pg.tap('#sheet .foot .btn.primary')
        await pg.wait_for_timeout(1200)
        col1 = await pg.evaluate('() => [window.__kbs.S.cfg.fighters[0].color, window.__kbs.S.cfg.fighters[0].face.cut, window.__kbs.S.cfg.fighters[0].face.bg]')
        print('auto color', col0, '->', col1)
        # new fighter from image
        await pg.evaluate('() => window.scrollTo(0, document.body.scrollHeight)')
        async with pg.expect_file_chooser() as fc2:
            await pg.click('button:has-text("Desde imagen")')
        ch2 = await fc2.value
        await ch2.set_files(FIX + '/Nube_Azul.png')
        await pg.wait_for_timeout(1200)
        await pg.screenshot(path=f'{OUT}/u_3_new_editor.png')
        await pg.tap('#sheet .foot .btn.primary')
        await pg.wait_for_timeout(1800)
        nf = await pg.evaluate('() => window.__kbs.S.cfg.fighters.map(f => [f.name, f.color, f.face.mode, f.face.bg])')
        print('fighters', nf)
        await pg.screenshot(path=f'{OUT}/u_4_after_new.png')
        # drop an image onto the second card
        await pg.evaluate('''async () => {
          const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#e83a8a'; g.fillRect(0,0,200,200); g.fillStyle = '#fff'; g.font = '120px sans-serif'; g.fillText('K', 50, 150);
          const blob = await new Promise(r => c.toBlob(r, 'image/png'));
          const dt = new DataTransfer(); dt.items.add(new File([blob], 'k.png', { type: 'image/png' }));
          const card = document.querySelectorAll('.fcard')[1];
          card.dispatchEvent(new DragEvent('dragover', { dataTransfer: dt, bubbles: true, cancelable: true }));
          card.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
        }''')
        await pg.wait_for_timeout(1200)
        title = await pg.evaluate('() => (document.querySelector("#sheet h3")||{}).textContent')
        print('after drop modal:', title)
        await pg.tap('#sheet .foot .btn.primary')
        await pg.wait_for_timeout(1500)
        f1 = await pg.evaluate('() => [window.__kbs.S.cfg.fighters[1].face.mode, window.__kbs.S.cfg.fighters[1].color]')
        print('dropped face', f1)
        # fight tab: effects section, toggle WebGL off and on
        await pg.evaluate('() => window.scrollTo(0, 0)')
        await pg.tap('.tabs button[data-tab="fight"]')
        await pg.wait_for_timeout(700)
        el = await pg.query_selector('.sec-title:has-text("Efectos visuales")')
        await el.scroll_into_view_if_needed()
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f'{OUT}/u_5_fx_settings.png')
        await pg.evaluate('''() => { const l = [...document.querySelectorAll('#tab-fight label.sw')].find(x => x.textContent.includes('WebGL')); const i = l.querySelector('input'); i.checked = false; i.dispatchEvent(new Event('change')); }''')
        await pg.wait_for_timeout(800)
        off = await pg.evaluate('() => { const S = window.__kbs.S; return { fx: !!S.fx, gl: !!S.glCanvas, c2dHidden: S.canvas.classList.contains("hidden") } }')
        print('webgl off', off)
        await pg.evaluate('''() => { const l = [...document.querySelectorAll('#tab-fight label.sw')].find(x => x.textContent.includes('WebGL')); const i = l.querySelector('input'); i.checked = true; i.dispatchEvent(new Event('change')); }''')
        await pg.wait_for_timeout(1200)
        on = await pg.evaluate('() => { const S = window.__kbs.S; return { fx: !!S.fx, gl: !!S.glCanvas && !S.glCanvas.classList.contains("hidden"), c2dHidden: S.canvas.classList.contains("hidden") } }')
        print('webgl on', on)
        await pg.evaluate('() => window.scrollTo(0, 0)')
        await pg.tap('#btnPlay')
        await pg.wait_for_timeout(6000)
        await pg.screenshot(path=f'{OUT}/u_6_play2.png')
        errs = [l for l in logs if 'GL Driver' not in l and 'GPU stall' not in l]
        for l in errs[:30]: print(l)
        await b.close()
asyncio.run(main())
