// test harness
window.__errors = [];
window.addEventListener('error', (e) => window.__errors.push(String(e.message)));
async function fontsReady() {
  try { await Promise.all(['600 28px KNoto', '700 28px KNoto', '800 28px KNoto', '100px KBangers'].map((f) => document.fonts.load(f))); } catch (e) {}
}
function makeCfg(opts) {
  let cfg = defaultConfig();
  if (opts.eight) cfg.fighters = TEMPLATES.map(fighterFromTemplate);
  if (opts.pair) cfg.fighters = opts.pair.map((k) => fighterFromTemplate(TEMPLATES.find((t) => t.key === k)));
  if (opts.settings) Object.assign(cfg.settings, opts.settings);
  if (opts.abil) for (const [fi, ai, type] of opts.abil) { const ab = mkAbility(type); ab.id = cfg.fighters[fi].abilities[ai] ? cfg.fighters[fi].abilities[ai].id : ab.id; cfg.fighters[fi].abilities[ai] = ab; }
  if (opts.grow) for (const [fi, g] of opts.grow) cfg.fighters[fi].weapon.grow = g;
  if (opts.ultOn) for (const [fi, ai, nm] of opts.ultOn) { const ab = cfg.fighters[fi].abilities[ai]; ab.ult = true; if (nm) ab.name = nm; }
  return cfg;
}
window.__run = async function (opts) {
  await fontsReady();
  const cfg = makeCfg(opts);
  const assets = await prepareAssets(cfg);
  const canvas = document.getElementById('stage');
  if (opts.w) { canvas.width = opts.w; canvas.height = Math.round(opts.w * 16 / 9); }
  const R = new Renderer(canvas); R.assets = assets;
  let fx = null, out = canvas;
  if (opts.fx) { const glc = document.createElement('canvas'); glc.width = canvas.width; glc.height = canvas.height; fx = await PostFX.create(canvas, glc, { preserve: true }); if (fx) { out = glc; R.setGlow(fx.glowCanvas); } }
  await LIB.fxReady();
  const sim = new Sim(cfg, opts.seed || 1234, { customWeapons: assets.customWeapons });
  const fps = 60, frames = {}, times = opts.times.slice().sort((a, b) => a - b);
  let i = 0, ti = 0, renderMs = 0, nr = 0, fxMs = 0;
  const draw = () => { const r0 = performance.now(); R.draw(sim); renderMs += performance.now() - r0; if (fx) { const r1 = performance.now(); fx.render(sim); fxMs += performance.now() - r1; } nr++; };
  const t0 = performance.now();
  while (ti < times.length && i < fps * 400) {
    if (sim.vt >= times[ti] - 1e-6) {
      draw();
      frames[times[ti]] = out.toDataURL('image/jpeg', 0.85); ti++; continue;
    }
    sim.advance(1 / fps); i++;
    if (opts.renderAll) draw();
  }
  if (fx) fx.destroy();
  return { fx: !!fx, frames, simFrames: i, ended: sim.ended, vt: sim.vt, phase: sim.phase, hp: sim.fighters.map((f) => [f.name, Math.round(f.hp), f.alive]), events: sim.events.length, scr: sim.scr.map((e) => e.type + '@' + e.vt.toFixed(2)), ms: performance.now() - t0, renderAvg: renderMs / Math.max(1, nr), fxAvg: fxMs / Math.max(1, nr), errors: window.__errors };
};
window.__full = async function (opts) {
  const cfg = makeCfg(opts);
  const res = [], assets = await prepareAssets(cfg);
  for (const seed of opts.seeds) {
    const sim = new Sim(cfg, seed, { headless: true, customWeapons: assets.customWeapons }); sim.stats = {};
    let i = 0;
    while (!sim.ended && i < 60 * 400) { sim.advance(1 / 60); i++; }
    const types = {};
    sim.events.forEach((e) => (types[e.type] = (types[e.type] || 0) + 1));
    res.push({ seed, dur: +(sim.vt).toFixed(1), fight: +(sim.fightT).toFixed(1), winner: sim.winner && sim.winner.name, hp: sim.fighters.map((f) => f.name + ':' + Math.round(f.hp)), events: sim.events.length, sd: sim.sd, stats: Object.fromEntries(Object.entries(sim.stats).map(([k,v])=>[k,Math.round(v)])) });
  }
  return res;
};
// determinism check: headless vs rendered pass must give same events
window.__det = async function (opts) {
  await fontsReady();
  const cfg = makeCfg(opts);
  const assets = await prepareAssets(cfg);
  const a = new Sim(cfg, opts.seed, { headless: true, customWeapons: assets.customWeapons });
  let i = 0; while (!a.ended && i < 60 * 400) { a.advance(1 / 60); i++; }
  const canvas = document.getElementById('stage');
  const R = new Renderer(canvas); R.assets = assets;
  const b = new Sim(cfg, opts.seed, { customWeapons: assets.customWeapons });
  let j = 0; while (!b.ended && j < 60 * 400) { b.advance(1 / 60); if (j % 7 === 0) R.draw(b); j++; }
  const sig = (s) => s.events.map((e) => e.type + '@' + e.t.toFixed(3)).join(',');
  return { same: sig(a) === sig(b), na: a.events.length, nb: b.events.length, fa: i, fb: j, wa: a.winner && a.winner.name, wb: b.winner && b.winner.name, errors: window.__errors };
};
window.__det2 = async function (opts) {
  const cfg = makeCfg(opts);
  const a = new Sim(cfg, opts.seed, { headless: true });
  let i = 0; while (!a.ended && i < 60 * 400) { a.advance(1 / 60); i++; }
  const b = new Sim(cfg, opts.seed, { headless: true });
  const rr = mulberry32(99); let j = 0;
  while (!b.ended && j < 60 * 800) { b.advance((1 / 144) + rr() * (1 / 25)); j++; }
  return { wa: a.winner && a.winner.name, wb: b.winner && b.winner.name, ha: a.fighters.map((f) => f.hp.toFixed(3)), hb: b.fighters.map((f) => f.hp.toFixed(3)), ta: a.t.toFixed(3), tb: b.t.toFixed(3) };
};
window.__wgrid = async function (idx) {
  const c = document.createElement('canvas'); c.width = 1140; c.height = Math.ceil(idx.length / 6) * 80; const g = c.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < idx.length; i++) { const s = await libWeaponCanvas(Array.isArray(idx[i]) ? idx[i] : ['w', idx[i]]); const k = 170 / s.width, x = (i % 6) * 190 + 10, y = Math.floor(i / 6) * 80 + 40; g.imageSmoothingEnabled = false; g.drawImage(s, x, y - s.height * k / 2, 170, s.height * k); g.fillStyle = 'red'; g.fillRect(x - 4, y - 4, 8, 8); g.fillText(idx[i], x, y - 30); }
  return c.toDataURL();
};
window.__wgal = function (kinds, acc) {
  const c = document.createElement('canvas'); c.width = 1100; c.height = Math.ceil(kinds.length / 2) * 150; const g = c.getContext('2d'); g.fillStyle = '#eef1f5'; g.fillRect(0, 0, c.width, c.height);
  kinds.forEach((k, i) => { const sp = weaponSprite(mkWeapon(k), acc); if (!sp) return; const x = (i % 2) * 550 + 20, y = Math.floor(i / 2) * 150 + 75, s = Math.min(500 / sp.c.width, 140 / sp.c.height); g.drawImage(sp.c, x, y - sp.cy * s, sp.c.width * s, sp.c.height * s); g.fillStyle = '#c00'; g.font = '16px sans-serif'; g.fillText(k, x, y - 58); });
  return c.toDataURL();
};
window.__few = function (n) {
  try { const cfg = makeCfg({ pair: ['chrono', 'prisma'] }); cfg.fighters = cfg.fighters.slice(0, n); const s = new Sim(cfg, 1, { headless: true }); let k = 0; while (s.phase !== 'end' && k < 3000) { s.advance(1 / 60); k++; } return [s.phase, k, Math.round(s.t)]; }
  catch (e) { return 'ERR ' + e.message + ' ' + e.stack.split('\n')[1]; }
};
window.__supTest = async function () {
  const cfg = makeCfg({ pair: ['velocista', 'kaito'] });
  const c = document.createElement('canvas'); c.width = c.height = 200; const g = c.getContext('2d'); g.fillStyle = '#ffd93b'; g.fillRect(0, 0, 200, 200); g.fillStyle = '#c00'; g.fillRect(60, 60, 80, 80);
  cfg.fighters[0].passive.face = mkFace({ mode: 'image', image: c.toDataURL() });
  const A = await prepareAssets(cfg);
  const R = { assets: A }; const f = { idx: 0, gold: true, look: '' };
  const pick = Renderer.prototype.avatarSet.call(R, f);
  return [!!A.av[0].sup, pick === A.av[0].sup, !!A.av[1].sup];
};
