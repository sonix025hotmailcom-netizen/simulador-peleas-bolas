import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, json, sys, base64
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
async def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'basic'
    vw, vh = (412, 915) if 'mobile' in mode else (1366, 900)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': vw, 'height': vh}, device_scale_factor=2 if 'mobile' in mode else 1)
        pg = await ctx.new_page()
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path=f'{OUT}/app_{mode}_0.png')
        if mode.startswith('basic'):
            await pg.click('#ovlPlay')
            await pg.wait_for_timeout(9000)
            await pg.screenshot(path=f'{OUT}/app_{mode}_1.png')
            # open first fighter card
            await pg.click('.fcard .fhead .nm')
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'{OUT}/app_{mode}_2.png', full_page=True)
        if mode == 'export':
            info = await pg.evaluate('''async () => {
              const r = {};
              r.ve = typeof VideoEncoder; r.mb = typeof MB;
              r.avc = await MB.getFirstEncodableVideoCodec(['avc','vp9','av1','vp8'], {width:720,height:1280,frameRate:30});
              r.aud = await MB.getFirstEncodableAudioCodec(['aac','opus'], {numberOfChannels:2, sampleRate:48000});
              return r; }''')
            print('codecs', info)
        for l in logs[:40]: print(l)
        await b.close()
asyncio.run(main())
