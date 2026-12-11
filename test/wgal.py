import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, base64, sys, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(); await pg.goto('http://127.0.0.1:8765/test.html')
        d = await pg.evaluate('([k, a]) => window.__wgal(k, a)', [sys.argv[1].split(','), sys.argv[3] if len(sys.argv) > 3 else '#e0444f'])
        open(sys.argv[2], 'wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
