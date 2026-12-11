import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, base64, json, sys, os
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/test.html'
os.makedirs(OUT, exist_ok=True)
async def main():
    mode = sys.argv[1]
    args = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width': 600, 'height': 900})
        logs = []
        pg.on('console', lambda m: logs.append(m.type + ': ' + m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: ' + str(e)))
        await pg.goto(HTML)
        if mode == 'run':
            r = await pg.evaluate('(o) => window.__run(o)', args)
            prefix = args.get('prefix', 'f')
            for t, d in r['frames'].items():
                fn = f"{OUT}/{prefix}_{float(t):06.2f}.jpg"
                open(fn, 'wb').write(base64.b64decode(d.split(',')[1]))
            del r['frames']
            print(json.dumps(r, indent=1))
        elif mode == 'full':
            r = await pg.evaluate('(o) => window.__full(o)', args)
            print(json.dumps(r, indent=1))
        elif mode == 'det2':
            r = await pg.evaluate('(o) => window.__det2(o)', args)
            print(json.dumps(r))
        elif mode == 'det':
            r = await pg.evaluate('(o) => window.__det(o)', args)
            print(json.dumps(r, indent=1))
        for l in [x for x in logs if 'GL Driver' not in x and 'GPU stall' not in x][:30]: print(l)
        await b.close()
asyncio.run(main())
