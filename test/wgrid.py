import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, base64, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(); await pg.goto('http://127.0.0.1:8765/test.html')
        d = await pg.evaluate('(i) => window.__wgrid(i)', [int(x) for x in sys.argv[1].split(',')])
        open(sys.argv[2],'wb').write(base64.b64decode(d.split(',')[1])); await b.close()
asyncio.run(main())
