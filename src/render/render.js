// ===================== render.js =====================
// Dibuja un cuadro del video (1080x1920 lógicos) con el estilo de los videos:
// barras arriba, arena cuadrada, íconos de habilidades abajo y marca de agua.

const THEME_L = { bg: '#f6f7f9', arena: '#edf1f4', border: '#d7dae3', text: '#17191e', track: '#e1e4ec', iconBg: '#fdfeff', iconBorder: '#d2d9e4', cd: '#5f646b', decal: '#3a302c' };
const THEME_D = { bg: '#000000', arena: '#000000', border: '#e6e8ee', text: '#ffffff', track: '#24272e', iconBg: '#0c0d11', iconBorder: '#41464f', cd: '#2a2d33', decal: '#6b5a4a' };
const _themeCache = new Map();
function themeFor(d) {
  const k = Math.round(sat(d) * 40);
  let t = _themeCache.get(k);
  if (t) return t;
  t = {};
  for (const key in THEME_L) t[key] = mixHex(THEME_L[key], THEME_D[key], k / 40);
  t.d = k / 40;
  _themeCache.set(k, t);
  return t;
}
// qué efecto pixel sale en cada evento: [efecto, escala, gira con el golpe]
const PIXFX = {
  whit: [['slash', 0.85, true], ['spark', 0.7]], parry: [['spark', 1.1], ['holy13', 0.55]], phit: [['spark', 0.75], ['impact', 0.35]],
  hit: [['burst', 1], ['crit', 0.6]], beam: [['sun', 0.8]], shock: [['ring', 1.3], ['spiral', 0.6]], snipe: [['star', 1], ['crit', 0.8]], zap: [['bolt', 1], ['branch', 0.7]],
  ult: [['magic', 1], ['rune', 0.8], ['holy00', 1.1]], burst: [['rays', 1]], transform: [['rays', 1], ['atom', 0.8], ['flower', 1]], ko: [['ko', 1], ['rays', 0.8]],
  heal: [['heal', 1], ['spiral', 0.7]], shield: [['shield', 1], ['holy12', 0.7]], blink: [['swirl', 1], ['holy16', 0.6]],
  poison: [['holy11', 1.1], ['cloud', 0.9]], holy: [['flower', 1.1], ['holy15', 1], ['crit', 0.7]], sword: [['impact', 0.5]],
  shuri: [['shuri', 0.5, true], ['spark', 0.5]], timestop: [['holy00', 1.8], ['vortex', 1.2]], hook: [['impact', 0.6], ['claw', 0.5, true]],
  pop: [['holy13', 0.9], ['spark', 0.9]], stomp: [['ring', 1.7], ['impact', 1]], bounce: [['shuri', 0.3, true]], tornado: [['wind', 1]], vortex: [['vortex', 1], ['holy16', 1]],
};
const _libSw = new Map();
function libSwordCanvas(lib) {
  const key = lib.join(':'); if (_libSw.has(key)) return _libSw.get(key);
  if (lib[0] === 'v') { const sp = weaponSprite(mkWeapon(lib[1]), lib[2]); if (sp) _libSw.set(key, sp.c); return sp ? sp.c : null; }
  const M = LIB.man && LIB.man.weapons; if (!M) return null;
  const A = M[lib[0]] || M.w, src = LIB.crop(A.file, A.cell, A.cols, lib[1] | 0); if (!src) return null;
  const c = pixelWeaponCanvas(src, true, lib[2] != null ? lib[2] : null); _libSw.set(key, c); return c;
}
// barras de vida pixel (Pixel UI pack): oscura para el fondo, blanca para el daño reciente
let _ubars = null;
function uiBarSheets() {
  if (_ubars) return _ubars;
  const im = LIB.uibars(); if (!im) return null;
  const mk = (fn) => { const c = makeCanvas(im.width, im.height), g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height); for (let i = 0; i < d.data.length; i += 4) fn(d.data, i); g.putImageData(d, 0, 0); return c; };
  _ubars = { base: im, dark: mk((a, i) => { a[i] *= 0.22; a[i + 1] *= 0.22; a[i + 2] *= 0.28; }), white: mk((a, i) => { const k = a[i] + a[i + 1] + a[i + 2] > 30 ? 1 : 0; if (k) { a[i] = 255; a[i + 1] = 246; a[i + 2] = 230; } }) };
  return _ubars;
}
const _barRow = new Map();
function uiBarRow(col) {
  if (_barRow.has(col)) return _barRow.get(col);
  const U = LIB.man.uibars, q = hexToRgb(col), r = q.r / 255, g = q.g / 255, b = q.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let hh = 0; if (mx !== mn) { hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hh = ((hh / 6) + 1) % 1; }
  let best = 2;
  if (mx && (mx - mn) / mx >= 0.22) { let bd = 9; U.hues.forEach(([h2, s2], i) => { if (i === 2 || i === 5) return; let d = Math.abs(h2 - hh); d = Math.min(d, 1 - d); if (d < bd) { bd = d; best = i; } }); }
  _barRow.set(col, best); return best;
}
// ---------- arenas ----------
// Cada arena tiene un fondo fijo (se dibuja una vez y se guarda), una parte que brilla
// (para la capa WebGL) y una animación que depende solo del tiempo del video.
const _arenaCache = new Map();
function arenaArt(key, w, h, scale) {
  const ck = key + '|' + Math.round(w * scale) + 'x' + Math.round(h * scale);
  let a = _arenaCache.get(ck);
  if (a) return a;
  const st = ARENA_STYLE[key], rnd = mulberry32(hashStr('arena:' + key));
  const mk = () => { const c = makeCanvas(w * scale, h * scale), g = c.getContext('2d'); g.scale(scale, scale); return [c, g]; };
  const [bg, gb] = mk(); st.bg(gb, w, h, rnd);
  let emit = null;
  if (st.emit) { const [e, ge] = mk(); st.emit(ge, w, h, mulberry32(hashStr('arena:' + key))); emit = e; }
  a = { bg, emit };
  if (_arenaCache.size > 12) _arenaCache.clear();
  _arenaCache.set(ck, a);
  return a;
}
function _cracks(g, w, h, rnd, n, col, lw) {
  g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    let x = rnd() * w, y = rnd() * h, a = rnd() * TAU;
    g.lineWidth = lw * (0.5 + rnd()); g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (rnd() - 0.5) * 1.4; x += Math.cos(a) * (30 + rnd() * 50); y += Math.sin(a) * (30 + rnd() * 50); g.lineTo(x, y); }
    g.stroke();
  }
}
const ARENA_STYLE = {
  neon: {
    border: '#ff4fd8', emit: (g, w, h) => { ARENA_STYLE.neon.grid(g, w, h, 1); }, emitA: 0.9,
    grid(g, w, h, a) {
      for (let i = 0; i <= 16; i++) { const t = i / 16; g.globalAlpha = a * (i % 4 ? 0.35 : 0.9); g.strokeStyle = i % 4 ? '#7a3cff' : '#ff4fd8'; g.lineWidth = i % 4 ? 2 : 3;
        g.beginPath(); g.moveTo(t * w, 0); g.lineTo(t * w, h); g.moveTo(0, t * h); g.lineTo(w, t * h); g.stroke(); }
      g.globalAlpha = 1;
    },
    bg(g, w, h) {
      const gr = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.75); gr.addColorStop(0, '#1d0d3a'); gr.addColorStop(1, '#07030f');
      g.fillStyle = gr; g.fillRect(0, 0, w, h); this.grid(g, w, h, 0.8);
    },
    anim(g, A, t, glow) { // línea que recorre la cuadrícula
      const y = A.y + ((t * 220) % A.h);
      const gr = g.createLinearGradient(0, y - 60, 0, y); gr.addColorStop(0, 'rgba(79,214,255,0)'); gr.addColorStop(1, 'rgba(79,214,255,' + (glow ? 0.5 : 0.22) + ')');
      g.fillStyle = gr; g.fillRect(A.x, y - 60, A.w, 60);
    },
  },
  lava: {
    border: '#ff6a1a', emitA: 0.6,
    bg(g, w, h, rnd) {
      g.fillStyle = '#231310'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { g.fillStyle = rnd() < 0.5 ? '#2e1a15' : '#1a0d0b'; g.beginPath(); g.arc(rnd() * w, rnd() * h, 20 + rnd() * 60, 0, TAU); g.fill(); }
      _cracks(g, w, h, mulberry32(77), 14, '#ff5a14', 7); _cracks(g, w, h, mulberry32(77), 14, '#ffd04a', 2.5);
    },
    emit(g, w, h) { _cracks(g, w, h, mulberry32(77), 14, '#ff6a1a', 12); },
    anim(g, A, t, glow) { // brasas que suben
      for (let i = 0; i < 26; i++) {
        const h1 = hashStr('emb' + i), sp = 40 + (h1 % 60), x = A.x + ((h1 >> 6) % 1000) / 1000 * A.w + Math.sin(t * 2 + i) * 14;
        const y = A.y + A.h - ((t * sp + (h1 >> 3) % 900) % A.h);
        g.globalAlpha = 0.85; g.fillStyle = i % 3 ? '#ffb02e' : '#ff5a14';
        g.beginPath(); g.arc(x, y, glow ? 6 : 3 + (i % 3), 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    },
  },
  hielo: {
    border: '#8fd8ff',
    bg(g, w, h, rnd) {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#eefaff'); gr.addColorStop(0.5, '#d4efff'); gr.addColorStop(1, '#b9e3fb');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.globalAlpha = 0.7; _cracks(g, w, h, rnd, 12, '#ffffff', 3); g.globalAlpha = 0.35; _cracks(g, w, h, rnd, 8, '#8fc9ea', 2); g.globalAlpha = 1;
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 80 + rnd() * 120, 20 + rnd() * 30, rnd() * 3, 0, TAU); g.fill(); }
    },
    anim(g, A, t, glow) { // nieve
      if (glow) return;
      g.fillStyle = '#ffffff';
      for (let i = 0; i < 40; i++) {
        const h1 = hashStr('sn' + i), sp = 30 + (h1 % 50), x = A.x + ((h1 >> 6) % 1000) / 1000 * A.w + Math.sin(t * 1.3 + i) * 22;
        const y = A.y + ((t * sp + (h1 >> 3) % 900) % A.h);
        g.globalAlpha = 0.85; g.beginPath(); g.arc(x, y, 2.5 + (i % 3) * 1.5, 0, TAU); g.fill();
      }
      g.globalAlpha = 1;
    },
  },
  pasto: {
    border: '#2f7d32',
    bg(g, w, h, rnd) {
      const n = 8;
      for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#5cb848' : '#53aa40'; g.fillRect(0, i * h / n, w, h / n + 1); }
      for (let i = 0; i < 900; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(30,90,20,0.25)' : 'rgba(170,230,120,0.25)'; g.fillRect(rnd() * w, rnd() * h, 2, 6); }
      g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 6; g.strokeRect(30, 30, w - 60, h - 60);
      g.beginPath(); g.moveTo(30, h / 2); g.lineTo(w - 30, h / 2); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 110, 0, TAU); g.stroke();
      for (let i = 0; i < 26; i++) { const x = rnd() * w, y = rnd() * h; g.fillStyle = ['#fff', '#ffe066', '#ff9ad5'][i % 3]; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.26) * 4, y + Math.sin(p * 1.26) * 4, 3, 0, TAU); g.fill(); } }
    },
  },
  espacio: {
    border: '#8a7dff', emitA: 1,
    bg(g, w, h, rnd) {
      g.fillStyle = '#050816'; g.fillRect(0, 0, w, h);
      [['#5b2a9e', 0.3, 0.3], ['#1f4fb8', 0.75, 0.65], ['#b02a6e', 0.25, 0.8]].forEach(([c, x, y]) => { const gr = g.createRadialGradient(x * w, y * h, 10, x * w, y * h, w * 0.45); gr.addColorStop(0, rgba(c, 0.55)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      for (let i = 0; i < 260; i++) { g.globalAlpha = 0.3 + rnd() * 0.7; g.fillStyle = '#fff'; g.beginPath(); g.arc(rnd() * w, rnd() * h, rnd() < 0.08 ? 2.2 : 1.1, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
      g.fillStyle = '#c26b3d'; g.beginPath(); g.arc(w * 0.82, h * 0.16, 52, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,220,180,0.6)'; g.lineWidth = 5; g.beginPath(); g.ellipse(w * 0.82, h * 0.16, 90, 22, -0.3, 0, TAU); g.stroke();
    },
    emit(g, w, h, rnd) { for (let i = 0; i < 260; i++) { const x = rnd() * w, y = rnd() * h, big = rnd() < 0.08; rnd(); if (big) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } } },
    anim(g, A, t, glow) { // estrellas que titilan y una fugaz
      for (let i = 0; i < 14; i++) { const h1 = hashStr('tw' + i), x = A.x + (h1 % 1000) / 1000 * A.w, y = A.y + ((h1 >> 10) % 1000) / 1000 * A.h;
        g.globalAlpha = 0.5 + 0.5 * Math.sin(t * (2 + i % 3) + i); g.fillStyle = '#fff'; starPath(g, x, y, glow ? 9 : 6, 1.5, 4, 0); g.fill(); }
      const p = (t % 5) / 1.1; if (p < 1) { const x = A.x + A.w * (0.1 + p * 0.8), y = A.y + A.h * (0.15 + p * 0.25); g.globalAlpha = 1 - p; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 90, y - 28); g.stroke(); }
      g.globalAlpha = 1;
    },
  },
  dojo: {
    border: '#6b3f1d',
    bg(g, w, h, rnd) {
      const n = 10;
      for (let i = 0; i < n; i++) { const c = ['#c99157', '#bf8650', '#d19c62'][i % 3]; g.fillStyle = c; g.fillRect(0, i * h / n, w, h / n);
        g.fillStyle = 'rgba(80,45,20,0.25)'; g.fillRect(0, i * h / n, w, 3);
        const off = rnd() * w; g.fillRect(off, i * h / n, 3, h / n);
        for (let k = 0; k < 10; k++) { g.strokeStyle = 'rgba(110,65,30,0.18)'; g.lineWidth = 2; g.beginPath(); const yy = i * h / n + 8 + rnd() * (h / n - 16); g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + 6, w * 0.6, yy - 6, w, yy + 3); g.stroke(); } }
      g.strokeStyle = 'rgba(160,20,20,0.85)'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, 170, 0, TAU); g.stroke();
      g.fillStyle = 'rgba(160,20,20,0.14)'; g.beginPath(); g.arc(w / 2, h / 2, 170, 0, TAU); g.fill();
    },
  },
};
const FONT = 'KNoto, "Noto Sans", "Segoe UI", Roboto, Arial, sans-serif';
const FONT_COMIC = 'KBangers, Impact, "Arial Black", sans-serif';

class Renderer {
  constructor(canvas) {
    this.c = canvas;
    this.ctx = canvas.getContext('2d');
    this.assets = { av: [], wp: [], ic: {} };
    this.resize();
  }
  resize() { this.scale = this.c.width / W; }
  // capa de brillo (WebGL): un canvas aparte, a media resolución, donde se dibujan
  // solo las cosas que “emiten luz” (rayos, proyectiles, chispas, estelas…)
  setGlow(canvas) { this.gc = canvas || null; this.gctx = canvas ? canvas.getContext('2d') : null; }
  // ---------- small helpers used by the entities ----------
  glow(x, y, color, size, alpha = 1) {
    const ctx = this.ctx;
    if (size <= 0 || alpha <= 0) return;
    const prev = ctx.globalCompositeOperation, pa = ctx.globalAlpha;
    if (this.T && this.T.d > 0.5) ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = pa * alpha;
    ctx.drawImage(glowSprite(color), x - size / 2, y - size / 2, size, size);
    ctx.globalAlpha = pa; ctx.globalCompositeOperation = prev;
  }
  glowAt(ctx, x, y, color, size, alpha) { this.glow(x, y, color, size, alpha); }
  gem(ctx, x, y, s, color, empty) {
    const c = empty ? '#3e4d4b' : color;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, -s * 0.12); ctx.lineTo(-s * 0.3, -s * 0.42); ctx.lineTo(s * 0.3, -s * 0.42); ctx.lineTo(s * 0.5, -s * 0.12); ctx.lineTo(0, s * 0.48); ctx.closePath();
    const g = ctx.createLinearGradient(0, -s * 0.42, 0, s * 0.48);
    g.addColorStop(0, empty ? '#6d7c7a' : lighten(c, 0.55)); g.addColorStop(0.45, c); g.addColorStop(1, darken(c, 0.35));
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = Math.max(1, s * 0.06); ctx.strokeStyle = empty ? '#2a3533' : darken(c, 0.45); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-s * 0.5, -s * 0.12); ctx.lineTo(s * 0.5, -s * 0.12);
    ctx.moveTo(-s * 0.12, -s * 0.42); ctx.lineTo(-s * 0.2, -s * 0.12); ctx.lineTo(0, s * 0.48); ctx.lineTo(s * 0.2, -s * 0.12); ctx.lineTo(s * 0.12, -s * 0.42);
    ctx.strokeStyle = empty ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.45)'; ctx.lineWidth = Math.max(1, s * 0.04); ctx.stroke();
    ctx.restore();
  }
  comet(ctx, pts, width, color, alpha = 1) {
    const n = pts.length;
    if (n < 3 || alpha <= 0.01) return;
    const L = [], Rr = [];
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
      let dx = a[0] - b[0], dy = a[1] - b[1];
      const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const w = width * Math.pow(1 - i / (n - 1), 0.85);
      L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
      Rr.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
    }
    const head = pts[0], tail = pts[n - 1];
    if (Math.hypot(head[0] - tail[0], head[1] - tail[1]) < width * 0.8) return;
    const path = (scale) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) { const p = pts[i], q = L[i]; ctx.lineTo(p[0] + (q[0] - p[0]) * scale, p[1] + (q[1] - p[1]) * scale); }
      for (let i = n - 1; i >= 0; i--) { const p = pts[i], q = Rr[i]; ctx.lineTo(p[0] + (q[0] - p[0]) * scale, p[1] + (q[1] - p[1]) * scale); }
      ctx.closePath();
    };
    ctx.save();
    const g = ctx.createLinearGradient(head[0], head[1], tail[0], tail[1]);
    g.addColorStop(0, rgba(color, 0.9 * alpha)); g.addColorStop(0.55, rgba(lighten(color, 0.25), 0.45 * alpha)); g.addColorStop(1, rgba(lighten(color, 0.5), 0));
    ctx.fillStyle = g; path(1); ctx.fill();
    const g2 = ctx.createLinearGradient(head[0], head[1], tail[0], tail[1]);
    g2.addColorStop(0, rgba('#ffffff', 0.75 * alpha)); g2.addColorStop(0.7, rgba('#ffffff', 0));
    ctx.fillStyle = g2; path(0.38); ctx.fill();
    ctx.restore();
  }
  avatarSet(f) {
    const a = this.assets.av[f.idx];
    if (!a) return null;
    if ((f.gold || f.bankai) && a.sup) return a.sup;
    return (f.look === 'phase2' && a.phase2) ? a.phase2 : a.base;
  }
  drawAvatar(ctx, f, x, y, r, variant = 'base') {
    const set = this.avatarSet(f);
    if (!set) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = f.color; ctx.fill(); return; }
    ctx.drawImage(set[variant] || set.base, x - r, y - r, r * 2, r * 2);
  }
  goldOf(set, color) {
    if (!set._gold || set._goldCol !== color) { set._gold = goldAvatar(set.base, color); set._goldCol = color; }
    return set._gold;
  }
  // ---------- frame ----------
  draw(sim) {
    const ctx = this.ctx; this.sim0 = sim;
    this.resize();
    ctx.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const T = this.T = themeFor(sim.dark);
    ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H);
    this.drawHUD(sim, T);
    this.drawArena(sim, T);
    this.drawWorld(sim, T);
    this.drawOverlays(sim, T);
    this.drawAbilities(sim, T);
    if (sim.set.watermark) {
      ctx.save();
      ctx.font = '600 19px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      try { ctx.letterSpacing = '1px'; } catch (e) {}
      ctx.fillText(String(sim.set.watermark).toUpperCase().slice(0, 40), W / 2, 1910);
      ctx.restore();
    }
    if (this.gctx) this.drawGlowPass(sim, T);
  }
  drawGlowPass(sim, T) {
    const g = this.gctx, gc = this.gc, A = sim.arena;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    g.clearRect(0, 0, gc.width, gc.height);
    if (sim.set.bloom === false) return;
    const gs = gc.width / W;
    g.setTransform(gs, 0, 0, gs, 0, 0);
    g.save();
    g.beginPath(); g.rect(A.x, A.y, A.w, A.h); g.clip();
    g.translate(sim.shakeX, sim.shakeY);
    const main = this.ctx;
    this.ctx = g; this.glowPass = true;
    try {
      const st = ARENA_STYLE[sim.set.arena];
      if (st && st.emit) {
        g.save(); g.translate(-sim.shakeX, -sim.shakeY);
        const art = arenaArt(sim.set.arena, A.w, A.h, this.scale);
        if (art.emit) { g.globalAlpha = st.emitA || 0.8; g.drawImage(art.emit, A.x, A.y, A.w, A.h); g.globalAlpha = 1; }
        st.anim && st.anim(g, A, sim.vt, true);
        g.restore();
      }
      this.drawUltFx(sim, true);
      for (const e of sim.ents) if (e.layer >= 0 && e.draw) e.draw(g, this);
      this.drawPickups(sim);
      for (const f of sim.fighters) this.drawTrail(sim, f);
      for (const f of sim.fighters) this.drawFighterGlow(sim, f);
      this.drawParticles(sim, T, true);
      this.drawPixelFx(sim);
    } finally { this.ctx = main; this.glowPass = false; g.restore(); }
  }
  // efectos animados pixel art (paquete de efectos): golpes, explosiones, K.O.…
  drawPixelFx(sim) {
    if (sim.set.pixelFx === false || !LIB.man) return;
    const ctx = this.ctx;
    for (const e of sim.scr) {
      const list = PIXFX[e.type]; if (!list) continue;
      const age = sim.vt - e.vt; if (age < 0 || age > 1.2) continue;
      for (const [nm, sc, rot] of list) {
        const m = LIB.man.fx[nm], im = LIB.fx(nm);
        if (!m || !im) continue;
        const fr = Math.floor(age * m.fps); if (fr >= m.frames) continue;
        const row = LIB.fxRow(nm, e.col), S = m.size * sc * (e.type === 'ko' && e.power > 1 ? 1.3 : 1);
        ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(e.x, e.y);
        if (rot && e.ang != null) ctx.rotate(e.ang);
        ctx.drawImage(im, fr * 64, row * 64, 64, 64, -S / 2, -S / 2, S, S);
        ctx.restore();
      }
    }
  }
  // ULTI: se oscurece la arena (foco sobre quien la lanza), líneas de velocidad tipo anime y aura
  drawUltFx(sim, glow) {
    if (sim.set.ultFx === false) return;
    let ev = null;
    for (let i = sim.scr.length - 1; i >= 0; i--) { const e = sim.scr[i]; if (e.type === 'ult') { ev = e; break; } }
    if (!ev) return;
    const age = sim.vt - ev.vt, D = 1.5;
    if (age < 0 || age > D) return;
    const f = sim.fighters[ev.fid]; if (!f) return;
    const k = age < 0.14 ? ANI.ez.outExpo(age / 0.14) : age > D - 0.45 ? 1 - ANI.ez.inQuad((age - (D - 0.45)) / 0.45) : 1;
    const ctx = this.ctx, A = sim.arena, x = f.x, y = f.y, col = ev.col;
    ctx.save();
    if (!glow) {
      // foco: todo oscuro menos alrededor del que lanza la ulti
      const g = ctx.createRadialGradient(x, y, f.r * 1.6, x, y, f.r * 5.5);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(4,6,14,' + (0.62 * k) + ')');
      ctx.fillStyle = g; ctx.fillRect(A.x - 40, A.y - 40, A.w + 80, A.h + 80);
      // líneas de velocidad hacia el centro (cambian 30 veces por segundo, como en el anime)
      const fr = Math.floor(sim.vt * 30), R0 = Math.hypot(A.w, A.h);
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 56; i++) {
        const h1 = hashStr('u' + i + ':' + fr), a = (i / 56) * TAU + ((h1 % 100) / 100 - 0.5) * 0.09;
        const inner = f.r * (2.3 + ((h1 >> 8) % 100) / 100 * 2.2), w = 2 + ((h1 >> 16) % 7);
        ctx.globalAlpha = 0.55 * k * (0.4 + ((h1 >> 4) % 60) / 100);
        ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
        ctx.lineTo(x + Math.cos(a + w * 0.004) * R0, y + Math.sin(a + w * 0.004) * R0); ctx.lineTo(x + Math.cos(a - w * 0.004) * R0, y + Math.sin(a - w * 0.004) * R0);
        ctx.closePath(); ctx.fill();
      }
    }
    // aura: picos de energía que giran + anillos que se abren
    ctx.translate(x, y);
    ctx.globalAlpha = 0.85 * k;
    for (let j = 0; j < 2; j++) {
      ctx.save(); ctx.rotate((j ? -1 : 1) * sim.vt * 3 + j);
      const Rr = f.r * (1.45 + 0.12 * Math.sin(sim.vt * 22 + j)) * (0.7 + 0.3 * k);
      starPath(ctx, 0, 0, Rr * (1.25 + j * 0.2), Rr * 0.95, 14, 0);
      ctx.fillStyle = j ? rgba(lighten(col, 0.6), 0.5) : rgba(col, 0.55); ctx.fill();
      ctx.restore();
    }
    for (let j = 0; j < 3; j++) {
      const u = ((age * 1.6 + j / 3) % 1);
      ctx.globalAlpha = k * (1 - u) * 0.9; ctx.lineWidth = 8 * (1 - u) + 2; ctx.strokeStyle = j % 2 ? '#ffffff' : col;
      ctx.beginPath(); ctx.arc(0, 0, f.r * (1.2 + u * 2.6), 0, TAU); ctx.stroke();
    }
    ctx.restore();
  }
  // lo que brilla de cada peleador: transformación dorada, renacer, escudo, giro
  drawFighterGlow(sim, f) {
    if (!f.alive || f.st.hidden > 0 || (sim.phase === 'intro' && sim.t < f.appearT)) return;
    const g = this.ctx;
    if (f.gold || f.rebirthT > 0) {
      g.globalAlpha = f.rebirthT > 0 ? 0.9 : 0.55 + 0.2 * Math.sin(sim.t * 10);
      g.beginPath(); g.arc(f.x, f.y, f.r * 1.05, 0, TAU); g.fillStyle = f.rebirthT > 0 ? '#ffffff' : f.color; g.fill();
    }
    if (f.st.spin > 0) { g.globalAlpha = 0.6; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.fillStyle = f.color; g.fill(); }
    if (f.st.shield > 0) { g.globalAlpha = 0.7; g.beginPath(); g.arc(f.x, f.y, f.r * 1.5, 0, TAU); g.lineWidth = 8; g.strokeStyle = f.shieldCol || f.color; g.stroke(); }
    if (f.st.frozen > 0 && !(f.st.tlock > 0)) { g.globalAlpha = 0.5; g.beginPath(); g.arc(f.x, f.y, f.r * 1.2, 0, TAU); g.fillStyle = '#9fe8ff'; g.fill(); }
    g.globalAlpha = 1;
  }
  // ---------- top bars ----------
  pixLoop(nm, col, t, x, y, S, alpha = 1) { // efecto pixel en bucle (para habilidades que duran)
    if (this.sim0 && this.sim0.set.pixelFx === false) return;
    const m = LIB.man && LIB.man.fx[nm], im = LIB.fx(nm); if (!m || !im) return;
    const fr = Math.floor(t * m.fps) % m.frames, row = LIB.fxRow(nm, col), ctx = this.ctx;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha *= alpha; ctx.drawImage(im, fr * 64, row * 64, 64, 64, x - S / 2, y - S / 2, S, S); ctx.restore();
  }
  libSword(ctx, lib, x, y, len, ang, alpha) {
    const c = libSwordCanvas(lib); if (!c || alpha <= 0) return;
    const k = len / c.width;
    ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(ang); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(c, -c.width * k * 0.15, -c.height * k / 2, c.width * k, c.height * k); ctx.restore();
  }
  pixelBar(sim, x, y, w, h, f, fill) {
    const B = uiBarSheets(); if (!B) return false;
    const ctx = this.ctx, k = Math.max(1, Math.round(h / 7)), H = 7 * k, cap = 7, sy = uiBarRow(f.color) * 7, yy = y + (h - H) / 2;
    const draw9 = (im) => {
      ctx.drawImage(im, 0, sy, cap, 7, x, yy, cap * k, H);
      ctx.drawImage(im, cap, sy, 42 - cap * 2, 7, x + cap * k, yy, w - cap * k * 2, H);
      ctx.drawImage(im, 42 - cap, sy, cap, 7, x + w - cap * k, yy, cap * k, H);
    };
    const clipTo = (fr) => { const sl = 6 * k, tx = x + sl + (w - sl) * fr; ctx.beginPath(); ctx.moveTo(x - 4, yy - 2); ctx.lineTo(tx, yy - 2); ctx.lineTo(tx - sl, yy + H + 2); ctx.lineTo(x - sl - 4, yy + H + 2); ctx.closePath(); ctx.clip(); };
    ctx.save(); ctx.imageSmoothingEnabled = false;
    draw9(B.dark);
    const fr = sat(f.dispHp / f.maxHp) * fill, ch = sat(f.chipHp / f.maxHp) * fill;
    if (ch > fr + 0.001) { ctx.save(); clipTo(ch); ctx.globalAlpha = 0.85; draw9(B.white); ctx.restore(); }
    if (fr > 0.001) {
      ctx.save(); clipTo(fr); draw9(B.base);
      if (f.gold || f.healGlow > 0) { ctx.globalAlpha = f.gold ? 0.25 + 0.2 * Math.sin(sim.vt * 8) : sat(f.healGlow / 0.25) * 0.55; ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = f.gold ? '#ffe27a' : '#7dffb0'; ctx.fillRect(x - 10, yy, w + 20, H); }
      ctx.restore();
    }
    ctx.restore();
    return true;
  }
  bar(sim, x, y, w, h, f, T, i) {
    const ctx = this.ctx, r = h * 0.3;
    if (sim.set.hud === 'pixel' && LIB.man && LIB.man.uibars) {
      const fill0 = sim.phase === 'intro' ? ANI.win(sim.t, 0.15 + i * 0.12, 0.9, ANI.ez.outExpo) : 1;
      const age0 = sim.vt - f.hitVt, dx0 = age0 >= 0 && age0 < 0.32 && f.hitAmt >= 8 ? Math.sin(age0 * 75) * Math.min(9, 2 + f.hitAmt / 12) * (1 - ANI.ez.outQuad(age0 / 0.32)) : 0;
      ctx.save(); if (dx0) ctx.translate(dx0, 0);
      const ok = this.pixelBar(sim, x, y, w, h, f, fill0); ctx.restore();
      if (ok) return;
    }
    // al empezar, las barras se llenan una tras otra (curva outExpo de Anime.js)
    const fill = sim.phase === 'intro' ? ANI.win(sim.t, 0.15 + i * 0.12, 0.9, ANI.ez.outExpo) : 1;
    // golpe fuerte: la barra tiembla y se calma con una curva de Anime.js
    const age = sim.vt - f.hitVt;
    const dx = age >= 0 && age < 0.32 && f.hitAmt >= 8 ? Math.sin(age * 75) * Math.min(9, 2 + f.hitAmt / 12) * (1 - ANI.ez.outQuad(age / 0.32)) : 0;
    ctx.save(); if (dx) ctx.translate(dx, 0);
    roundRectPath(ctx, x, y, w, h, r); ctx.fillStyle = T.track; ctx.fill();
    const fr = sat(f.dispHp / f.maxHp) * fill, ch = sat(f.chipHp / f.maxHp) * fill;
    if (ch > fr + 0.001) { roundRectPath(ctx, x, y, w * ch, h, Math.min(r, w * ch / 2)); ctx.fillStyle = '#e2394a'; ctx.fill(); }
    if (fr > 0.001) {
      roundRectPath(ctx, x, y, w * fr, h, Math.min(r, w * fr / 2));
      if (f.gold) { const g = ctx.createLinearGradient(x, y, x, y + h); g.addColorStop(0, '#fff1a0'); g.addColorStop(1, f.color); ctx.fillStyle = g; }
      else ctx.fillStyle = f.color;
      ctx.fill();
      if (f.healGlow > 0) { ctx.globalAlpha = sat(f.healGlow / 0.25) * 0.5; ctx.fillStyle = '#7dffb0'; ctx.fill(); ctx.globalAlpha = 1; }
      // brillo que recorre la barra al aparecer
      if (fill < 1 && fill > 0.02) { ctx.save(); roundRectPath(ctx, x, y, w * fr, h, Math.min(r, w * fr / 2)); ctx.clip(); const gx = x + w * fr; const g = ctx.createLinearGradient(gx - 90, 0, gx, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.75)'); ctx.fillStyle = g; ctx.fillRect(gx - 90, y, 90, h); ctx.restore(); }
    }
    ctx.restore();
  }
  hpText(f) { return Math.max(0, Math.round(f.alive || f.rebirthT > 0 ? f.dispHp : 0)) + ' / ' + f.maxHp; }
  drawHUD(sim, T) {
    const ctx = this.ctx, F = sim.fighters;
    ctx.textBaseline = 'alphabetic';
    if (sim.layout.mode === 'duel') {
      F.slice(0, 2).forEach((f, i) => {
        const x = i ? 590 : 70;
        ctx.font = '600 28px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(f.name, x, 183);
        this.bar(sim, x, 198, 420, 31, f, T, i);
        const gems = f.passive && f.passive.type === 'gems';
        ctx.font = '600 20px ' + FONT; ctx.fillStyle = T.text;
        if (gems) {
          const cnt = clamp(f.passive.count | 0 || 7, 1, 7);
          for (let k = 0; k < cnt; k++) this.gem(ctx, x + 10 + k * 20, 251, 17, f.gems[k] || GEM_COLORS[k], !f.gems[k] && !f.gold);
          ctx.textAlign = 'left'; ctx.fillText(this.hpText(f), x + 26 + cnt * 20, 258);
        } else { ctx.textAlign = 'center'; ctx.fillText(this.hpText(f), x + 210, 258); }
        const w = f.weapon;
        if (w && w.grow !== 'none') { // estadísticas del arma, como en los videos de "weapon balls"
          const age = sim.vt - w.growVt, sc = age >= 0 && age < 0.5 ? 1 + 0.35 * (1 - ANI.ez.outElastic(1, 0.4)(age / 0.5)) : 1;
          const txt = w.grow === 'spin' ? 'Giro: ' + w.spin.toFixed(1) : w.grow === 'length' ? 'Largo: ' + w.len.toFixed(2) : 'Daño: ' + (Math.round(w.dmg * 10) / 10);
          ctx.save(); ctx.translate(x + 210, 312); ctx.scale(sc, sc);
          ctx.font = '700 24px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = luminance(f.color) > 0.68 && T.d < 0.5 ? darken(f.color, 0.5) : f.color; ctx.lineWidth = 5; ctx.strokeStyle = T.bg; ctx.lineJoin = 'round';
          const t2 = txt + (w.grow === 'all' ? '  ·  Giro: ' + w.spin.toFixed(1) : '');
          ctx.strokeText(t2, 0, 0); ctx.fillText(t2, 0, 0); ctx.restore();
          ctx.font = '600 20px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'left';
        }
        if (f.hasEnergy) {
          const ex = x + 50, ew = 320, ey = 272;
          roundRectPath(ctx, ex, ey, ew, 7, 3.5); ctx.fillStyle = T.track; ctx.fill();
          if (f.energy > 0.01) {
            roundRectPath(ctx, ex, ey, ew * f.energy, 7, 3.5);
            ctx.fillStyle = f.energy >= 1 ? (Math.floor(sim.t * 6) % 2 ? '#ff7ad9' : '#c25ab8') : '#c25ab8'; ctx.fill();
          }
        }
      });
    } else {
      const rows = Math.ceil(F.length / 2);
      F.forEach((f, i) => {
        const col = Math.floor(i / rows), row = i % rows, x = col ? 590 : 70, y = 160 + row * 56;
        ctx.font = '600 21px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(f.name, x, y);
        ctx.font = '600 15px ' + FONT; ctx.textAlign = 'right';
        ctx.fillText(this.hpText(f), x + 420, y - 3);
        this.bar(sim, x, y + 9, 420, 25, f, T, i);
        if (f.hasEnergy && f.energy > 0.01) { ctx.fillStyle = '#c25ab8'; ctx.fillRect(x, y + 36, 420 * f.energy, 3); }
      });
    }
  }
  drawArena(sim, T) {
    const ctx = this.ctx, A = sim.arena;
    const st = ARENA_STYLE[sim.set.arena];
    let bc = T.border;
    if (st) {
      const art = arenaArt(sim.set.arena, A.w, A.h, this.scale);
      ctx.drawImage(art.bg, A.x, A.y, A.w, A.h);
      ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
      st.anim && st.anim(ctx, A, sim.vt, false);
      if (T.d > 0.02) { ctx.globalAlpha = T.d * 0.72; ctx.fillStyle = '#000'; ctx.fillRect(A.x, A.y, A.w, A.h); }
      ctx.restore();
      bc = mixHex(st.border, T.border, T.d * 0.5);
    } else { ctx.fillStyle = T.arena; ctx.fillRect(A.x, A.y, A.w, A.h); }
    if (sim.sd) bc = mixHex(T.border, '#e2394a', 0.55 + 0.45 * Math.sin(sim.t * 8));
    ctx.lineWidth = 6; ctx.strokeStyle = bc; ctx.strokeRect(A.x - 3, A.y - 3, A.w + 6, A.h + 6);
  }
  // ---------- arena contents ----------
  drawWorld(sim, T) {
    const ctx = this.ctx, A = sim.arena;
    ctx.save();
    ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    ctx.translate(sim.shakeX, sim.shakeY);
    for (const d of sim.decals) {
      const a = (1 - d.t / d.life) * 0.28;
      const g = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r);
      g.addColorStop(0, rgba(T.decal, a)); g.addColorStop(1, rgba(T.decal, 0));
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, TAU); ctx.fill();
    }
    for (const e of sim.ents) if (e.layer === 0 && e.draw) e.draw(ctx, this);
    this.drawPickups(sim);
    for (const f of sim.fighters) this.drawTrail(sim, f);
    for (const e of sim.ents) if (e.layer === 1 && e.draw) e.draw(ctx, this);
    for (const f of sim.fighters) this.drawWeapon(sim, f);
    for (const f of sim.fighters) this.drawFighter(sim, f, T);
    for (const e of sim.ents) if (e.layer === 2 && e.draw) e.draw(ctx, this);
    this.drawParticles(sim, T);
    this.drawPixelFx(sim);
    for (const e of sim.ents) if (e.layer === 3 && e.draw) { // tiempo detenido: mundo gris y quien lo hizo sigue a color
      e.draw(ctx, this);
      if (e.f && e.f.alive && e.drawTop) { this.drawWeapon(sim, e.f); this.drawFighter(sim, e.f, T); e.drawTop(ctx, this); }
    }
    this.drawUltFx(sim, false);
    ctx.restore();
    if (sim.flash > 0.01) {
      ctx.save(); ctx.globalAlpha = Math.min(0.55, sim.flash * 0.9); ctx.fillStyle = sim.flashCol;
      ctx.fillRect(A.x, A.y, A.w, A.h); ctx.restore();
    }
  }
  appear(sim, f) {
    if (sim.phase !== 'intro') return 1;
    return sat((sim.t - f.appearT) / 0.35);
  }
  drawPickups(sim) {
    const ctx = this.ctx;
    for (const p of sim.pickups) {
      const ap = easeOutBack(sat(p.t / 0.35));
      const left = p.life - p.t;
      if (left < 3 && Math.floor(p.t * 8) % 2) continue;
      const y = p.y + Math.sin(p.t * 4) * 6;
      ctx.save();
      if (p.kind === 'heal') {
        this.glow(p.x, y, '#ff4f6d', 90 * ap, 0.6);
        ctx.translate(p.x, y); ctx.scale(ap * (1 + Math.sin(p.t * 6) * 0.06), ap * (1 + Math.sin(p.t * 6) * 0.06));
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.bezierCurveTo(-30, -4, -18, -30, 0, -12); ctx.bezierCurveTo(18, -30, 30, -4, 0, 16); ctx.closePath();
        ctx.fillStyle = '#ff4f6d'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#b8203a'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(-9, -10, 5, 3.5, -0.6, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fill();
      } else {
        this.glow(p.x, y, p.color, 110 * ap, 0.75);
        this.gem(ctx, p.x, y, 38 * ap, p.color, false);
        if (Math.floor(p.t * 3) % 3 === 0) { ctx.fillStyle = '#ffffff'; starPath(ctx, p.x + 12, y - 14, 7 * ap, 2, 4); ctx.fill(); }
      }
      ctx.restore();
    }
  }
  drawTrail(sim, f) {
    if (!f.alive || f.st.hidden > 0 || f.trail.length < 3 || f.rebirthT > 0) return;
    const ratio = f.spd / Math.max(1, f.speed);
    let a = f.dashing ? 1 : sat((ratio - 1.45) / 0.7);
    if (f.st.spin > 0) a = Math.max(a, 0.8);
    if (f.gold) a = Math.max(a, sat((ratio - 1.0) / 0.5));
    if (a <= 0.02) return;
    this.comet(this.ctx, f.trail, f.r * 0.98, f.color, a);
  }
  drawWeapon(sim, f) {
    const w = f.weapon;
    if (!w) return;
    let alpha = 1, sc = 1;
    if (!f.alive) { if (f.deathT > 0.45) return; alpha = 1 - f.deathT / 0.45; }
    if (f.st.hidden > 0 || w.thrown) return;
    if (sim.phase === 'intro') { const p = sat((sim.t - f.appearT - 0.25) / 0.3); if (p <= 0) return; sc = easeOutBack(p); }
    const spr = (f.bankai && this.assets.wpB && this.assets.wpB[f.idx]) || this.assets.wp[f.idx];
    if (!spr) return;
    const air = f.airT > 0 && f.airMax > 0 ? Math.sin(Math.PI * sat(1 - f.airT / f.airMax)) : 0;
    const ctx = this.ctx, L = w.len * f.r * sc * (1 + 0.3 * air), s = L / spr.c.width, tk = w.thickK || 1, hh = spr.c.height * s * tk;
    const drawAt = (ang, a) => {
      ctx.save(); ctx.globalAlpha = a; ctx.translate(f.x, f.y - air * 120); ctx.rotate(ang);
      ctx.translate(((w.dist || 0) + (w.thrust || 0)) * f.r * sc, (w.side || 0) * f.r * sc); // separación y lado a lado
      if (w.tilt) ctx.rotate(w.tilt);
      ctx.scale(w.rev ? -1 : 1, w.mirror ? -1 : 1); // invertir punta/mango y espejo
      ctx.drawImage(spr.c, w.rev ? -(1 - w.grip) * L : -w.grip * L, -spr.cy * s * tk, L, hh);
      ctx.restore();
    };
    if (Math.abs(w.angVel) > 6 && w.prev.length > 2) {
      const n = Math.min(5, w.prev.length);
      for (let k = n - 1; k >= 1; k--) drawAt(w.prev[k], alpha * 0.22 * (1 - k / (n + 1)));
    }
    drawAt(w.ang, alpha);
  }
  // aura de transformación: llamas que salen alrededor, sin tapar la foto
  superAura(ctx, f, x, y, r, t, dark) {
    ctx.save(); ctx.translate(x, y);
    for (let layer = 0; layer < 2; layer++) {
      const n = 14, R0 = r * (1.02 + layer * 0.05);
      ctx.beginPath();
      for (let i = 0; i <= n * 2; i++) {
        const a = (i / (n * 2)) * TAU + t * (layer ? -1.6 : 2.2), spike = i % 2 === 0 ? 1 : 0;
        const fl = 0.5 + 0.5 * Math.sin(t * 13 + i * 1.7 + layer * 2);
        const rr = R0 + spike * r * (0.32 + 0.28 * fl) * (layer ? 0.75 : 1);
        ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(0, 0, r * 0.95, 0, 0, r * 1.7);
      g.addColorStop(0, rgba(dark ? '#000000' : '#ffffff', layer ? 0.8 : 0.65)); g.addColorStop(0.35, rgba(f.color, layer ? 0.75 : 0.6)); g.addColorStop(1, rgba(f.color, 0));
      ctx.fillStyle = g; ctx.fill();
    }
    ctx.restore();
  }
  cometTail(ctx, f, x, y, r) { // estela de cometa detrás de la bola veloz
    const sp = Math.hypot(f.vx, f.vy); if (sp < 300) return;
    const nx = -f.vx / sp, ny = -f.vy / sp, L = clamp(sp * 0.16, 60, 340), px = -ny, py = nx;
    const g = ctx.createLinearGradient(x, y, x + nx * L, y + ny * L);
    g.addColorStop(0, rgba(lighten(f.color, 0.35), 0.9)); g.addColorStop(0.5, rgba(f.color, 0.45)); g.addColorStop(1, rgba(f.color, 0));
    ctx.save(); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x + px * r * 0.95, y + py * r * 0.95); ctx.lineTo(x + nx * L, y + ny * L); ctx.lineTo(x - px * r * 0.95, y - py * r * 0.95); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.8; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (const k of [-0.5, 0.15, 0.6]) { ctx.beginPath(); ctx.moveTo(x + px * r * k + nx * r, y + py * r * k + ny * r); ctx.lineTo(x + px * r * k * 0.4 + nx * L * 0.7, y + py * r * k * 0.4 + ny * L * 0.7); ctx.stroke(); }
    ctx.restore();
  }
  drawSwirl(ctx, f, x, y, r, t) {
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
    g.addColorStop(0, lighten(f.color, 0.5)); g.addColorStop(1, darken(f.color, 0.15));
    ctx.fillStyle = g; ctx.fill();
    ctx.rotate(-t * 22);
    ctx.lineCap = 'round';
    for (let k = 0; k < 3; k++) {
      ctx.rotate(TAU / 3);
      ctx.beginPath();
      for (let i = 0; i <= 16; i++) { const u = i / 16, a = u * 3.4, rr = r * (0.12 + u * 0.8); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      ctx.strokeStyle = k === 0 ? 'rgba(255,255,255,0.85)' : rgba(lighten(f.color, 0.6), 0.8); ctx.lineWidth = r * 0.16; ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.lineWidth = Math.max(4, r * 0.1); ctx.strokeStyle = darken(f.color, 0.1); ctx.stroke();
  }
  drawFighter(sim, f, T) {
    const ctx = this.ctx;
    const set = this.avatarSet(f);
    if (sim.phase === 'intro' && sim.t < f.appearT) return;
    if (f.st.hidden > 0) return;
    let r = f.r, alpha = 1;
    const ap = this.appear(sim, f);
    // aparece con rebote elástico (Anime.js)
    if (sim.phase === 'intro') r *= ANI.ez.outElastic(1, 0.42)(sat((sim.t - f.appearT) / 0.6));
    if (!f.alive) {
      if (f.deathT > 0.5) return;
      alpha = 1 - f.deathT / 0.5; r *= 1 + f.deathT * 0.4;
    }
    // levantado en el aire: sombra en el piso y la bola más arriba y más grande
    const air = f.airT > 0 && f.airMax > 0 ? Math.sin(Math.PI * sat(1 - f.airT / f.airMax)) : 0;
    if (air > 0) { ctx.save(); ctx.globalAlpha = 0.28 * alpha; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(f.x, f.y + r * 0.75, r * (1 - 0.35 * air), r * 0.32 * (1 - 0.35 * air), 0, 0, TAU); ctx.fill(); ctx.restore(); r *= 1 + 0.3 * air; }
    const x = f.x, y = f.y - air * 120;
    if (r < 3) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    // aplastar y estirar al chocar (resorte con la curva outElastic de Anime.js)
    let sq = 0;
    if (f.sqVt != null && f.alive) { const age = sim.vt - f.sqVt; if (age >= 0 && age < 0.5) sq = f.sqK * (1 - ANI.ez.outElastic(1, 0.3)(age / 0.5)); }
    const squashOn = Math.abs(sq) > 0.004;
    if (squashOn) { ctx.save(); ctx.translate(x, y); ctx.rotate(f.sqAng); ctx.scale(1 - sq, 1 + sq * 0.7); ctx.rotate(-f.sqAng); ctx.translate(-x, -y); }
    if (f.gold) { this.glow(x, y, f.color, r * 3.4, 0.75 + 0.15 * Math.sin(sim.t * 10)); this.superAura(ctx, f, x, y, r, sim.t); }
    if (f.bankai) { this.glow(x, y, '#e0102a', r * 3, 0.6 + 0.15 * Math.sin(sim.t * 9)); this.superAura(ctx, f, x, y, r, sim.t, true); }
    if (f.rebirthT > 0) {
      const p = 1 - f.rebirthT / 1.2;
      this.glow(x, y, f.passive.color || f.color, r * (2 + p * 3), 0.9);
      ctx.globalAlpha = 0.4 + 0.6 * (Math.floor(sim.t * 14) % 2);
      if (set) ctx.drawImage(set.white, x - r, y - r, r * 2, r * 2);
      if (squashOn) ctx.restore();
      ctx.restore();
      return;
    }
    if (f.st.spin > 0 || f.ballT > 0) {
      if (f.ballT > 0) this.cometTail(ctx, f, x, y, r);
      this.drawSwirl(ctx, f, x, y, r, sim.t);
    } else if (set) {
      const img = !f.alive ? set.gray : set.base;
      ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
      if (f.flash > 0 && f.alive) { ctx.globalAlpha = alpha * sat(f.flash / 0.16); ctx.drawImage(set.red, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = alpha; }
      if (f.healGlow > 0 && f.alive) { ctx.globalAlpha = alpha * sat(f.healGlow / 0.25) * 0.6; ctx.drawImage(set.green, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = alpha; }
      if (sim.phase === 'intro' && ap < 1) { ctx.globalAlpha = alpha * (1 - ap); ctx.drawImage(set.white, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = alpha; }
      const lw = Math.max(4, r * 0.11);
      ctx.beginPath(); ctx.arc(x, y, r - lw / 2, 0, TAU); ctx.lineWidth = lw; ctx.strokeStyle = f.alive ? f.color : '#9aa0a8'; ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = f.color; ctx.fill();
    }
    if (squashOn) ctx.restore();
    // statuses
    if (f.alive && f.st.frozen > 0 && !(f.st.tlock > 0)) {
      ctx.save(); ctx.translate(x, y);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.32, 0, TAU); ctx.fillStyle = 'rgba(170,230,255,0.28)'; ctx.fill();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + 0.3; ctx.lineTo(Math.cos(a) * r * 1.18, Math.sin(a) * r * 1.18); }
      ctx.closePath(); ctx.fillStyle = 'rgba(200,242,255,0.55)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#8fdcff'; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-r * 0.6, -r * 0.3); ctx.lineTo(-r * 0.1, -r * 0.75); ctx.moveTo(-r * 0.45, r * 0.1); ctx.lineTo(r * 0.25, -r * 0.6);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
      ctx.restore();
    }
    if (f.alive && f.st.shield > 0) {
      const sc = f.shieldCol || f.color;
      const pulse = 1 + Math.sin(sim.t * 7) * 0.03 + (f.st.shieldHit > 0 ? 0.08 * f.st.shieldHit / 0.25 : 0);
      const R = r * 1.5 * pulse, fade = Math.min(1, f.st.shield / 0.3);
      ctx.save(); ctx.globalAlpha = alpha * fade;
      const g = ctx.createRadialGradient(x, y, R * 0.6, x, y, R);
      g.addColorStop(0, rgba(sc, 0.05)); g.addColorStop(1, rgba(sc, 0.32));
      ctx.beginPath(); ctx.arc(x, y, R, 0, TAU); ctx.fillStyle = g; ctx.fill();
      ctx.lineWidth = 4; ctx.strokeStyle = rgba(sc, 0.85); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, R * 0.86, Math.PI * 1.1, Math.PI * 1.45); ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.stroke();
      ctx.restore();
    }
    if (f.alive && f.st.stun > 0) {
      for (let i = 0; i < 3; i++) {
        const a = sim.t * 6 + i * TAU / 3;
        ctx.fillStyle = '#ffd21a'; starPath(ctx, x + Math.cos(a) * r * 0.8, y - r * 1.05 + Math.sin(a) * r * 0.25, 11, 4.5); ctx.fill();
      }
    }
    ctx.restore();
  }
  drawParticles(sim, T, glowOnly) {
    const ctx = this.ctx;
    const add = T.d > 0.5;
    for (const p of sim.parts) {
      if (p.delay > 0) continue;
      if (glowOnly && (p.k === 'puff' || p.k === 'shard' || p.k === 'text' || p.k === 'ghost')) continue;
      const u = p.t / p.life, a = (p.a == null ? 1 : p.a) * (1 - u);
      if (a <= 0.01) continue;
      switch (p.k) {
        case 'spark': {
          const sp = Math.hypot(p.vx, p.vy), len = clamp(sp * (p.len || 0.03), 3, 70);
          const nx = p.vx / (sp || 1), ny = p.vy / (sp || 1);
          ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = p.w * (1 - u * 0.6); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - nx * len, p.y - ny * len); ctx.stroke();
          break;
        }
        case 'dot': {
          const s = lerp(p.s0, p.s1, u);
          if (s <= 0.2) break;
          ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
          break;
        }
        case 'glow': {
          ctx.globalAlpha = 1;
          this.glow(p.x, p.y, p.c, lerp(p.s0, p.s1, u), a);
          break;
        }
        case 'puff': {
          const s = lerp(p.s0, p.s1, u);
          const col = p.c2 ? mixHex(p.c, p.c2, sat((u - 0.45) * 1.8)) : p.c;
          ctx.globalAlpha = a;
          if (add && !p.c2) ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(puffSprite(col), p.x - s / 2, p.y - s / 2, s, s);
          ctx.globalCompositeOperation = 'source-over';
          break;
        }
        case 'ring': {
          const r = Math.max(0.5, lerp(p.s0, p.s1, easeOutCubic(u)));
          ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(1, p.w * (1 - u));
          ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.stroke();
          break;
        }
        case 'shard': {
          const s = lerp(p.s0, p.s1, u);
          ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.6, -s * 0.55); ctx.lineTo(-s * 0.4, s * 0.6); ctx.closePath();
          ctx.fillStyle = p.c; ctx.fill();
          ctx.restore();
          break;
        }
        case 'plus': {
          const s = lerp(p.s0, p.s1, u);
          ctx.globalAlpha = a; ctx.fillStyle = p.c;
          ctx.fillRect(p.x - s * 0.18, p.y - s * 0.5, s * 0.36, s); ctx.fillRect(p.x - s * 0.5, p.y - s * 0.18, s, s * 0.36);
          break;
        }
        case 'flame': { // llamita que sube y se achica
          const sz = lerp(p.s0, p.s1, u);
          ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.beginPath(); ctx.moveTo(p.x, p.y - sz * 1.6); ctx.quadraticCurveTo(p.x + sz, p.y, p.x, p.y + sz * 0.8); ctx.quadraticCurveTo(p.x - sz, p.y, p.x, p.y - sz * 1.6); ctx.fill();
          ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(p.x, p.y + sz * 0.15, sz * 0.38, 0, TAU); ctx.fill();
          break;
        }
        case 'flake': { // copo de nieve
          const sz = lerp(p.s0, p.s1, u), ro = (p.rot || 0) + (p.spin || 0) * p.t;
          ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
          for (let k = 0; k < 3; k++) { const an = ro + k * Math.PI / 3; ctx.beginPath(); ctx.moveTo(p.x - Math.cos(an) * sz, p.y - Math.sin(an) * sz); ctx.lineTo(p.x + Math.cos(an) * sz, p.y + Math.sin(an) * sz); ctx.stroke(); }
          break;
        }
        case 'petal': { // pétalo que gira al caer
          const ro = (p.rot || 0) + (p.spin || 0) * p.t;
          ctx.save(); ctx.globalAlpha = a; ctx.translate(p.x, p.y); ctx.rotate(ro); ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.sin(ro * 1.7)));
          ctx.beginPath(); ctx.ellipse(0, 0, p.s0, p.s1, 0, 0, TAU); ctx.fillStyle = p.c; ctx.fill(); ctx.restore();
          break;
        }
        case 'wisp': { // humo del vacío
          const sz = lerp(p.s0, p.s1, u);
          ctx.globalAlpha = a * 0.6; ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, TAU); ctx.fill();
          break;
        }
        case 'star4': {
          const s = lerp(p.s0, p.s1, u) * (0.6 + 0.4 * Math.sin(u * Math.PI));
          ctx.globalAlpha = a; ctx.fillStyle = p.c;
          starPath(ctx, p.x, p.y, s, s * 0.28, 4, p.rot); ctx.fill();
          break;
        }
        case 'star': {
          const s = lerp(p.s0, p.s1, easeOutCubic(u));
          ctx.globalAlpha = a; ctx.fillStyle = p.c;
          starPath(ctx, p.x, p.y, s, s * 0.32, 9, p.rot); ctx.fill();
          break;
        }
        case 'text': {
          const s = lerp(p.s0, p.s1, u);
          ctx.globalAlpha = a; ctx.font = '800 ' + Math.round(s) + 'px ' + FONT; ctx.textAlign = 'center';
          ctx.lineWidth = 6; ctx.strokeStyle = '#ffffff'; ctx.lineJoin = 'round'; ctx.strokeText(p.str, p.x, p.y);
          ctx.fillStyle = p.c; ctx.fillText(p.str, p.x, p.y);
          break;
        }
        case 'ghost': {
          const f = sim.fighters[p.fid];
          if (!f) break;
          const s = lerp(p.s0, p.s1, u);
          ctx.globalAlpha = a;
          this.drawAvatar(ctx, f, p.x, p.y, s, 'white');
          break;
        }
      }
    }
    ctx.globalAlpha = 1;
  }
  // ---------- texts on top ----------
  comicText(text, x, y, size, stops, stroke = 16, alpha = 1, scale = 1, rot = 0) {
    const ctx = this.ctx;
    if (alpha <= 0.01 || scale <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(scale, scale);
    ctx.font = size + 'px ' + FONT_COMIC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const m = ctx.measureText(text).width;
    if (m > 900) { ctx.scale(900 / m, 900 / m); }
    ctx.lineJoin = 'round'; ctx.lineWidth = stroke; ctx.strokeStyle = '#121212'; ctx.strokeText(text, 0, 0);
    const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.4);
    stops.forEach((s) => g.addColorStop(s[0], s[1]));
    ctx.fillStyle = g; ctx.fillText(text, 0, 0);
    ctx.restore();
  }
  // Texto letra por letra: cada letra trae escala, giro y posición desde una
  // línea de tiempo de Anime.js. Primero todos los bordes, después los rellenos.
  lettersText(L, x, y, size, o) {
    const ctx = this.ctx;
    if (!L || !L.length) return;
    ctx.save();
    ctx.font = o.font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sp = o.spacing || 0;
    const ws = L.map((l) => ctx.measureText(l.c).width);
    const total = ws.reduce((a, b) => a + b, 0) + sp * (L.length - 1);
    const fit = o.maxW && total > o.maxW ? o.maxW / total : 1;
    ctx.translate(x, y); if (fit !== 1) ctx.scale(fit, fit);
    let fill = o.fill || '#ffffff';
    if (o.stops) { const g = ctx.createLinearGradient(0, -size * 0.45, 0, size * 0.4); o.stops.forEach((st) => g.addColorStop(st[0], st[1])); fill = g; }
    ctx.lineJoin = 'round'; ctx.lineWidth = o.stroke || 0; ctx.strokeStyle = o.strokeCol || '#121212'; ctx.fillStyle = fill;
    const A0 = o.alpha == null ? 1 : o.alpha;
    for (let pass = o.stroke ? 0 : 1; pass < 2; pass++) {
      let cx = -total / 2;
      for (let i = 0; i < L.length; i++) {
        const l = L[i], w = ws[i], a = A0 * l.a;
        if (a > 0.01 && l.s > 0.01 && l.c !== ' ') {
          ctx.save();
          ctx.globalAlpha = Math.min(1, a);
          ctx.translate(cx + w / 2 + (l.x || 0), (l.y || 0) + (o.wave ? o.wave(i) : 0));
          if (l.r) ctx.rotate(l.r);
          if (l.s !== 1) ctx.scale(l.s, l.s);
          if (pass === 0) ctx.strokeText(l.c, 0, 0); else ctx.fillText(l.c, 0, 0);
          ctx.restore();
        }
        cx += w + sp;
      }
    }
    ctx.restore();
  }
  // estallido de cómic detrás del FIGHT
  burst(x, y, R, rot, a) {
    if (a <= 0.01 || R <= 2) return;
    const ctx = this.ctx, n = 18;
    ctx.save(); ctx.globalAlpha = a * 0.94; ctx.translate(x, y); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? R * 0.6 : R * (i % 4 ? 0.9 : 1.06); const an = i * Math.PI / n; ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); }
    ctx.closePath();
    const g = ctx.createRadialGradient(0, 0, R * 0.08, 0, 0, R);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#fff4b0'); g.addColorStop(1, '#ffc23a');
    ctx.fillStyle = g; ctx.fill(); ctx.lineJoin = 'round'; ctx.lineWidth = 9; ctx.strokeStyle = '#121212'; ctx.stroke();
    ctx.restore();
  }
  // franja de ulti tipo anime (cut-in) con la cara del peleador y el nombre del ataque
  cutIn(sim, u, v, A) {
    const ctx = this.ctx, b = v.band;
    if (!b || b.sy <= 0.01 || b.a <= 0.01) return;
    const f = sim.fighters[u.fid];
    const cy = A.y + 150, H = 150 * b.sy, W = A.w + 260;
    ctx.save();
    ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    ctx.globalAlpha = b.a;
    ctx.save();
    ctx.translate(A.x + A.w / 2, cy); ctx.transform(1, 0, -0.2, 1, 0, 0);
    const g = ctx.createLinearGradient(0, -H / 2, 0, H / 2);
    g.addColorStop(0, lighten(u.col, 0.3)); g.addColorStop(0.5, u.col); g.addColorStop(1, darken(u.col, 0.4));
    ctx.fillStyle = g; ctx.fillRect(-W / 2, -H / 2, W, H);
    ctx.fillStyle = '#121212'; ctx.fillRect(-W / 2, -H / 2 - 7 * b.sy, W, 7 * b.sy); ctx.fillRect(-W / 2, H / 2, W, 7 * b.sy);
    ctx.beginPath(); ctx.rect(-W / 2, -H / 2, W, H); ctx.clip();
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) { // líneas de velocidad
      const yy = -H / 2 + (((i * 37) % 100) / 100) * H, len = 90 + ((i * 53) % 170);
      const xx = W / 2 - (((i * 131) + b.lines * 2600) % (W + 340)) + 170;
      ctx.globalAlpha = b.a * (0.18 + (i % 3) * 0.1); ctx.fillRect(xx, yy, len, 3 + (i % 3) * 2);
    }
    const sx = -W / 2 + b.shine * W, sg = ctx.createLinearGradient(sx - 130, 0, sx + 130, 0);
    sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,0.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = b.a; ctx.fillStyle = sg; ctx.fillRect(sx - 130, -H / 2, 260, H);
    ctx.restore();
    // cara
    const av = v.av;
    if (f && av && av.a > 0.01) {
      const ax = A.x + 118 + av.x, ar = 60 * av.s * b.sy;
      ctx.globalAlpha = b.a * av.a;
      ctx.beginPath(); ctx.arc(ax, cy, ar + 7, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      this.drawAvatar(ctx, f, ax, cy, ar);
      ctx.beginPath(); ctx.arc(ax, cy, ar, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = '#121212'; ctx.stroke();
    }
    ctx.globalAlpha = 1;
    this.lettersText(v.L, A.x + 240 + (A.w - 260) / 2, cy + 4, 92, { font: '92px ' + FONT_COMIC, stops: [[0, '#ffffff'], [0.6, '#ffffff'], [1, lighten(u.col, 0.55)]], stroke: 12, maxW: A.w - 300, alpha: b.a, spacing: 2 });
    ctx.restore();
  }
  drawOverlays(sim, T) {
    const ctx = this.ctx, A = sim.arena, cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    const YEL = [[0, '#fffbd0'], [0.35, '#fff04a'], [1, '#ffb400']];
    if (sim.phase === 'count' && sim.count > 0) {
      const v = ANI.seek(ANI.count(sim.count), sim.countT * 1000), st = v.st;
      if (st) {
        if (st.ringA > 0.01) { ctx.save(); ctx.globalAlpha = st.ringA; ctx.lineWidth = 4 + 16 * (1 - st.ring); ctx.strokeStyle = '#ffc21a'; ctx.beginPath(); ctx.arc(cx, cy, 110 + st.ring * 300, 0, TAU); ctx.stroke(); ctx.restore(); }
        this.comicText(String(sim.count), cx, cy + st.y, 250, YEL, 16, st.a, st.s, st.r);
      } else this.comicText(String(sim.count), cx, cy, 250, YEL, 16, 1, 1);
    }
    if (sim.fightTextT >= 0) {
      const txt = String(sim.set.fightText || 'FIGHT').toUpperCase().slice(0, 16);
      const v = ANI.seek(ANI.fight(txt), sim.fightTextT * 1000);
      if (v.L) {
        if (v.burst) this.burst(cx, cy, 250 * v.burst.s, v.burst.rot, v.burst.a * 0.85);
        this.lettersText(v.L, cx, cy, 230, { font: '230px ' + FONT_COMIC, stops: [[0, '#c8101a'], [0.45, '#ff5e00'], [1, '#ffd21a']], stroke: 18, maxW: 900 });
      } else this.comicText(txt, cx, cy, 230, [[0, '#c8101a'], [0.45, '#ff5e00'], [1, '#ffd21a']], 18, 1, 1);
    }
    if (sim.bannerT >= 0) {
      const v = ANI.seek(ANI.banner(sim.banner), sim.bannerT * 1000);
      const stops = [[0, '#ffffff'], [0.4, '#ff8a3d'], [1, '#e0283a']];
      if (v.L) this.lettersText(v.L, cx, A.y + A.h * 0.28, 120, { font: '120px ' + FONT_COMIC, stops, stroke: 14, maxW: 900, wave: (i) => Math.sin(sim.t * 7 + i * 0.6) * 5 });
      else this.comicText(sim.banner, cx, A.y + A.h * 0.28, 120, stops, 14, 1, 1);
    }
    if (sim.ultBanner) {
      const u = sim.ultBanner, txt = u.text.toUpperCase().slice(0, 22);
      const v = ANI.seek(ANI.ult(u.key || '0', txt), u.t * 1000);
      if (v.band) this.cutIn(sim, u, v, A);
      else this.comicText(txt, cx, A.y + 120, 96, [[0, '#ffffff'], [0.5, lighten(u.col, 0.2)], [1, darken(u.col, 0.2)]], 12, 1, 1);
    }
    if (sim.phase === 'win' && sim.winT > 0.15) {
      const t = sim.winT - 0.15;
      const names = (sim.winners || []).map((f) => f.name);
      const who = names.length ? names.slice(0, 2).join(' & ') : 'Nadie';
      const txt = String(sim.set.winText || '{name} WIN!').replace('{name}', who).slice(0, 40);
      const wc = sim.winner ? sim.winner.color : '#3a3f47';
      const v = ANI.seek(ANI.winText(txt), t * 1000);
      const o = { font: '800 74px ' + FONT, fill: '#ffffff', stroke: 14, strokeCol: T.d > 0.5 ? darken(wc, 0.35) : '#3a3f47', maxW: 860, spacing: 1,
        wave: (i) => (t > 0.9 ? Math.sin((t - 0.9) * 5 + i * 0.45) * 6 * sat((t - 0.9) / 0.4) : 0) };
      if (v.L) this.lettersText(v.L, cx, cy - 20, 74, o);
      else this.lettersText([...txt].map((c) => ({ c, s: 1, a: 1, x: 0, y: 0, r: 0 })), cx, cy - 20, 74, o);
    }
  }
  // ---------- ability icons ----------
  iconTile(sim, f, ab, x, y, size, shape, T, isNext) {
    const ctx = this.ctx;
    const pathShape = () => { if (shape === 'circle') { ctx.beginPath(); ctx.arc(x + size / 2, y + size / 2, size / 2, 0, TAU); } else roundRectPath(ctx, x, y, size, size, size * 0.15); };
    const since = sim.t - ab.lastCast;
    let bump = since >= 0 && since < 0.6 ? 1 + 0.2 * (1 - ANI.ez.outElastic(1, 0.35)(since / 0.6)) : 1;
    // al empezar, los íconos aparecen uno tras otro (stagger) con rebote
    if (sim.phase === 'intro') { bump *= ANI.win(sim.t, 0.35 + f.idx * 0.1 + ab.k * 0.07, 0.45, ANI.ez.outBack(2.2)); if (bump <= 0.01) return; }
    ctx.save();
    if (bump !== 1) { ctx.translate(x + size / 2, y + size / 2); ctx.scale(bump, bump); ctx.translate(-x - size / 2, -y - size / 2); }
    pathShape(); ctx.fillStyle = T.iconBg; ctx.fill();
    ctx.save(); pathShape(); ctx.clip();
    const custom = this.assets.ic[ab.cfg.id];
    const col = f.gold ? f.color : (ab.cfg.color || f.color);
    const img = custom || abilityIcon(ab.type, col, ab.cfg && ab.cfg.style);
    const pad = size * (custom ? 0.08 : 0.1);
    if (custom) {
      const s = Math.min((size - pad * 2) / img.width, (size - pad * 2) / img.height);
      ctx.drawImage(img, x + size / 2 - img.width * s / 2, y + size / 2 - img.height * s / 2, img.width * s, img.height * s);
    } else ctx.drawImage(img, x + pad, y + pad, size - pad * 2, size - pad * 2);
    let frac;
    if (ab.ult) frac = 1 - f.energy;
    else frac = sat(ab.cd / ab.cdMax);
    if (!f.alive) frac = 0;
    if (frac > 0.003) { ctx.globalAlpha = 0.74; ctx.fillStyle = T.cd; ctx.fillRect(x, y, size, size * frac); ctx.globalAlpha = 1; }
    if (since >= 0 && since < 0.2) { ctx.globalAlpha = 0.6 * (1 - since / 0.2); ctx.fillStyle = '#ffffff'; ctx.fillRect(x, y, size, size); ctx.globalAlpha = 1; }
    ctx.restore();
    pathShape(); ctx.lineWidth = Math.max(2, size * 0.03); ctx.strokeStyle = T.iconBorder; ctx.stroke();
    if (ab.ult && f.energy >= 1 && f.alive) {
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(sim.t * 10);
      pathShape(); ctx.lineWidth = Math.max(4, size * 0.06); ctx.strokeStyle = '#ffc21a'; ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (isNext) {
      const o = size * 0.07, L = size * 0.27;
      ctx.lineWidth = Math.max(3, size * 0.045); ctx.strokeStyle = '#e2434f'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const x0 = x - o, y0 = y - o, x1 = x + size + o, y1 = y + size + o;
      ctx.beginPath();
      ctx.moveTo(x0, y0 + L); ctx.lineTo(x0, y0); ctx.lineTo(x0 + L, y0);
      ctx.moveTo(x1 - L, y0); ctx.lineTo(x1, y0); ctx.lineTo(x1, y0 + L);
      ctx.moveTo(x1, y1 - L); ctx.lineTo(x1, y1); ctx.lineTo(x1 - L, y1);
      ctx.moveTo(x0 + L, y1); ctx.lineTo(x0, y1); ctx.lineTo(x0, y1 - L);
      ctx.stroke();
    }
    ctx.restore();
  }
  drawAbilities(sim, T) {
    const ctx = this.ctx, F = sim.fighters;
    const shapeSet = sim.set.iconShape || 'auto';
    ctx.textBaseline = 'alphabetic';
    if (sim.layout.mode === 'duel') {
      const shape = shapeSet === 'auto' ? 'square' : shapeSet;
      F.slice(0, 2).forEach((f, i) => {
        const lx = i ? 560 : 40, ix = i ? 574 : 55, n = f.abilities.length;
        ctx.save(); ctx.globalAlpha = f.alive || f.rebirthT > 0 ? 1 : 0.35;
        ctx.font = '600 26px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(f.name, lx, 1462);
        const size = n <= 4 ? 99 : Math.max(60, (490 - (n - 1) * 14) / n), stride = size + (n <= 4 ? 17 : 14);
        const next = f.rot.length ? f.rot[f.rotIdx % f.rot.length] : null;
        f.abilities.forEach((ab, k) => this.iconTile(sim, f, ab, ix + k * stride, 1473, size, shape, T, f.alive && ab === next));
        ctx.restore();
      });
    } else {
      const shape = shapeSet === 'auto' ? 'circle' : shapeSet;
      const rows = Math.ceil(F.length / 2);
      F.forEach((f, i) => {
        const col = Math.floor(i / rows), row = i % rows, lx = col ? 560 : 40, cxc = col ? 795 : 274, ly = 1542 + row * 88.5;
        ctx.save(); ctx.globalAlpha = f.alive || f.rebirthT > 0 ? 1 : 0.35;
        ctx.font = '600 20px ' + FONT; ctx.fillStyle = T.text; ctx.textAlign = 'left';
        ctx.fillText(f.name, lx, ly);
        const n = f.abilities.length, size = n > 4 ? 54 : 64, stride = n > 4 ? 64 : 78;
        const x0 = cxc - ((n - 1) * stride) / 2 - size / 2;
        const next = f.rot.length ? f.rot[f.rotIdx % f.rot.length] : null;
        f.abilities.forEach((ab, k) => this.iconTile(sim, f, ab, x0 + k * stride, ly + 5, size, shape, T, f.alive && ab === next));
        ctx.restore();
      });
    }
  }
}
