import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _paths import OUT, FIX
import asyncio, json
from playwright.async_api import async_playwright
HTML = 'http://127.0.0.1:8765/index.html'
MOCK = r"""
(() => {
  const store = window.__store = {};
  const subs = [];
  const fire = () => subs.forEach(s => s());
  const coll = (path) => ({
    doc: (id) => ({ path: path + '/' + id,
      set: async (d) => { store[path + '/' + id] = JSON.parse(JSON.stringify(d)); setTimeout(fire, 10); },
      delete: async () => { delete store[path + '/' + id]; setTimeout(fire, 10); },
      get: async () => ({ exists: !!store[path + '/' + id], data: () => store[path + '/' + id] }) }),
    onSnapshot: (next) => { const run = () => { const docs = Object.keys(store).filter(k => k.startsWith(path + '/')).map(k => ({ id: k.slice(path.length + 1), exists: true, data: () => store[k] })); next({ docs, metadata: { fromCache: false } }); }; subs.push(run); setTimeout(run, 50); return () => {}; },
  });
  const db = { doc: (p) => ({ collection: (c) => coll(p + '/' + c) }), collection: coll };
  const saved = [];
  window.__saved = saved;
  window.claude = { use: async (n) => n === 'db' ? db : n === 'user' ? { id: async () => 'u1' } : n === 'downloads' ? { save: async (o) => { saved.push(o); } } : null };
})();
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 412, 'height': 915})
        await ctx.add_init_script(MOCK)
        pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append('PAGEERROR: ' + str(e)))
        # 1) un Sonic guardado antes solo en el navegador
        await pg.goto(HTML); await pg.wait_for_timeout(500)
        await pg.evaluate("""() => { const c = document.createElement('canvas'); c.width = c.height = 640; const g = c.getContext('2d'); for (let i = 0; i < 4000; i++) { g.fillStyle = `hsl(${Math.random()*360},80%,50%)`; g.fillRect(Math.random()*640, Math.random()*640, 12, 12); }
          localStorage.setItem('kbs.mytpl.v1', JSON.stringify([{ name: 'Sonic', color: '#1f5fd6', face: { mode: 'image', image: c.toDataURL('image/png') }, weapon: { kind: 'none' }, abilities: [{ type: 'homing' }], passive: { type: 'gems' } }])); localStorage.removeItem('kbs.mytpl.cloud'); }""")
        await pg.reload(); await pg.wait_for_timeout(3500)
        st = await pg.evaluate("() => Object.entries(window.__store).map(([k, v]) => [k, v.name, JSON.stringify(v).length])")
        print('migrated', st)
        # 2) guardar otro desde la tarjeta
        await (await pg.query_selector('.fcard button[title="Guardar en Mis peleadores"]')).click(); await pg.wait_for_timeout(1500)
        print('after save', [v['name'] for v in (await pg.evaluate("() => Object.values(window.__store)"))])
        # 3) picker muestra los de la cuenta
        await pg.click('button:has-text("Agregar peleador")'); await pg.wait_for_timeout(800)
        print('picker', await pg.eval_on_selector_all('#sheet .tpl.mine', 'els => els.map(e => e.innerText.replace(/\\n/g, " | "))'), await pg.inner_text('#sheet .tpl-where'))
        # descargar Sonic como archivo
        await (await pg.query_selector('#sheet .tpl.mine:has-text("Sonic") .tpl-dl')).click(); await pg.wait_for_timeout(800)
        saved = await pg.evaluate("() => window.__saved.map(s => [s.filename, s.data.length])"); print('download', saved)
        data = await pg.evaluate("() => window.__saved[0].data")
        # borrar Sonic de la cuenta
        await (await pg.query_selector('#sheet .tpl.mine:has-text("Sonic") .tpl-del')).click(); await pg.wait_for_timeout(500)
        btns = await pg.query_selector_all('#sheet button:has-text("Borrar")'); await btns[-1].click(); await pg.wait_for_timeout(800)
        print('after delete', [v['name'] for v in (await pg.evaluate("() => Object.values(window.__store)"))])
        # 4) abrir el archivo descargado
        open('/tmp/Sonic.peleador.json', 'w').write(data)
        async with pg.expect_file_chooser() as fc_info:
            await pg.click('#sheet button:has-text("Abrir peleador de un archivo")')
        fcx = await fc_info.value; await fcx.set_files('/tmp/Sonic.peleador.json'); await pg.wait_for_timeout(2500)
        print('arena', await pg.evaluate("() => window.__kbs.S.cfg.fighters.map(f => f.name)"), 'cloud', [v['name'] for v in (await pg.evaluate("() => Object.values(window.__store)"))])
        print(errs[:5]); await b.close()
asyncio.run(main())
