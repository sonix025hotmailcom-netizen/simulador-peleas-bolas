// ===================== assets.js =====================
// Everything visual that can be pre-rendered once: glow sprites, weapons,
// ability icons, faces (avatars) and the image tools (quitar fondo, recortar).

const OUT = '#1b1d24';

// ---------- glow / puff sprites ----------
const GLOW_BASE = (() => {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.22, 'rgba(255,255,255,0.8)');
  gr.addColorStop(0.55, 'rgba(255,255,255,0.25)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
})();
const PUFF_BASE = (() => {
  const c = makeCanvas(128, 128), g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  gr.addColorStop(0.8, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return c;
})();
const _tintCache = new Map();
function tinted(base, color, key) {
  const k = key + color;
  let c = _tintCache.get(k);
  if (c) return c;
  c = makeCanvas(base.width, base.height);
  const g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  if (_tintCache.size > 300) _tintCache.clear();
  _tintCache.set(k, c);
  return c;
}
const glowSprite = (color) => tinted(GLOW_BASE, color, 'g');
const puffSprite = (color) => tinted(PUFF_BASE, color, 'p');

// ---------- weapons (drawn pointing to the right) ----------
function grad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((s, i) => gr.addColorStop(s[0], s[1]));
  return gr;
}
function strokeFill(g, fill, lw = 3, stroke = OUT) {
  g.fillStyle = fill; g.fill();
  g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = 'round'; g.stroke();
}
const GOLD = (g, y0, y1) => grad(g, 0, y0, 0, y1, [[0, '#fff1b0'], [0.45, '#f2c14e'], [1, '#a8711c']]);
const STEEL = (g, y0, y1) => grad(g, 0, y0, 0, y1, [[0, '#ffffff'], [0.35, '#dfe6ee'], [0.65, '#aeb9c6'], [1, '#7c8896']]);
const WOOD = (g, y0, y1) => grad(g, 0, y0, 0, y1, [[0, '#a8743f'], [0.5, '#7d5228'], [1, '#4f3216']]);

const _weaponCache = new Map();
function weaponSprite(wcfg, acc, customCanvas) {
  if (wcfg.kind === 'image') {
    if (!customCanvas) return null;
    return { c: customCanvas, cy: customCanvas.height / 2 };
  }
  const art = WEAPON_ART[wcfg.kind];
  if (!art) return null;
  const key = wcfg.kind + acc;
  let s = _weaponCache.get(key);
  if (s) return s;
  const c = makeCanvas(art.w, art.h);
  const g = c.getContext('2d');
  g.lineCap = 'round'; g.lineJoin = 'round';
  art.draw(g, acc || '#e0444f');
  s = { c, cy: art.cy };
  _weaponCache.set(key, s);
  return s;
}

// ---------- ability icons ----------
function glyphPath_bolt(g, cx, cy, s) {
  g.beginPath();
  const p = [[0.12, -0.5], [-0.28, 0.06], [-0.02, 0.06], [-0.14, 0.5], [0.3, -0.1], [0.04, -0.1], [0.16, -0.5]];
  p.forEach(([x, y], i) => (i ? g.lineTo(cx + x * s, cy + y * s) : g.moveTo(cx + x * s, cy + y * s)));
  g.closePath();
}
function starPath(g, cx, cy, R, r, n = 5, rot = -Math.PI / 2) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i * Math.PI / n; const rr = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); }
  g.closePath();
}
function arrowGlyph(g, x, y, ang, s, fill, stroke) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath();
  g.moveTo(s * 0.55, 0); g.lineTo(0, -s * 0.42); g.lineTo(0, -s * 0.17); g.lineTo(-s * 0.5, -s * 0.17); g.lineTo(-s * 0.5, s * 0.17); g.lineTo(0, s * 0.17); g.lineTo(0, s * 0.42); g.closePath();
  g.lineJoin = 'round';
  if (stroke) { g.lineWidth = s * 0.14; g.strokeStyle = stroke; g.stroke(); }
  g.fillStyle = fill; g.fill();
  g.restore();
}
const ICON_DRAW = {
  // ---------- íconos de velocidad (estilo erizo) y rayo disperso ----------
  homing(g, c, L, D) { // bola espiral con estela de cometa
    g.save(); g.translate(78, 50);
    const gr = g.createLinearGradient(0, 0, -70, 60); gr.addColorStop(0, rgba(c, 0.9)); gr.addColorStop(1, rgba(c, 0));
    g.beginPath(); g.moveTo(-20, -14); g.lineTo(-74, 66); g.lineTo(14, 20); g.closePath(); g.fillStyle = gr; g.fill();
    g.strokeStyle = L; g.lineWidth = 4; g.lineCap = 'round'; [[-6, 4, -46, 56], [6, 10, -30, 62], [-16, -4, -58, 44]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
    g.beginPath(); g.arc(0, 0, 26, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = D; g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 5;
    g.beginPath(); for (let i = 0; i <= 20; i++) { const u = i / 20, a = u * 5.2, r = 3 + u * 19; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke();
    g.restore();
  },
  whirl(g, c, L, D) { // círculo de viento con flechas y la bola corriendo
    g.lineCap = 'round';
    g.beginPath(); g.arc(64, 64, 46, 0, TAU); g.fillStyle = rgba(c, 0.16); g.fill();
    for (let i = 0; i < 3; i++) {
      const a0 = i * TAU / 3 + 0.3, a1 = a0 + 1.55;
      g.beginPath(); g.arc(64, 64, 46, a0, a1); g.lineWidth = 9; g.strokeStyle = c; g.stroke();
      const ax = 64 + Math.cos(a1) * 46, ay = 64 + Math.sin(a1) * 46, t = a1 + Math.PI / 2;
      g.beginPath(); g.moveTo(ax + Math.cos(t) * 12, ay + Math.sin(t) * 12); g.lineTo(ax + Math.cos(t - 2.3) * 12, ay + Math.sin(t - 2.3) * 12); g.lineTo(ax + Math.cos(t + 2.3) * 12, ay + Math.sin(t + 2.3) * 12); g.closePath(); g.fillStyle = c; g.fill();
    }
    g.lineWidth = 4; g.strokeStyle = L; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(64, 64, 22 + i * 6, i * 2, i * 2 + 1.6); g.stroke(); }
    g.beginPath(); g.moveTo(64, 74); g.lineTo(64, 46); g.lineWidth = 7; g.strokeStyle = D; g.stroke();
    g.beginPath(); g.moveTo(52, 56); g.lineTo(64, 42); g.lineTo(76, 56); g.lineWidth = 7; g.stroke();
  },
  airkicks(g, c, L, D) { // salto en arco hacia arriba y golpe
    g.setLineDash([8, 8]); g.lineCap = 'round';
    g.beginPath(); g.moveTo(18, 112); g.quadraticCurveTo(30, 30, 82, 38); g.lineWidth = 5; g.strokeStyle = L; g.stroke(); g.setLineDash([]);
    starPath(g, 96, 34, 26, 11, 6, 0.2); g.fillStyle = '#ffd25a'; g.fill(); g.lineWidth = 3; g.strokeStyle = D; g.stroke();
    g.beginPath(); g.arc(74, 46, 22, 0, TAU); g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = D; g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 4.5; g.beginPath(); for (let i = 0; i <= 18; i++) { const u = i / 18, a = u * 5.2, r = 3 + u * 15; g.lineTo(74 + Math.cos(a) * r, 46 + Math.sin(a) * r); } g.stroke();
    g.strokeStyle = c; g.lineWidth = 5; [[40, 70, 22, 88], [50, 80, 34, 100]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
  },
  'projectiles:windkick'(g, c, L, D) { // tres medias lunas de viento volando
    for (let i = 0; i < 3; i++) {
      const x = 46 + i * 24, y = 40 + i * 24, r = 26 - i * 3;
      g.save(); g.translate(x, y); g.rotate(-0.6);
      g.beginPath(); g.arc(-r * 0.5, 0, r * 1.2, -1.2, 1.2); g.arc(-r * 1.0, 0, r, 1.05, -1.05, true); g.closePath();
      g.fillStyle = i === 0 ? '#ffffff' : L; g.fill(); g.lineWidth = 4; g.strokeStyle = c; g.stroke();
      g.restore();
    }
    g.strokeStyle = c; g.lineWidth = 4; g.lineCap = 'round'; [[14, 40, 34, 22], [14, 66, 30, 54]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
  },
  getsuga(g, c, L, D) { // onda en media luna
    const moon = (col, k) => { g.beginPath(); g.moveTo(40, 14); g.quadraticCurveTo(128 * k, 64, 40, 114); g.quadraticCurveTo(80 * k, 64, 40, 14); g.closePath(); g.fillStyle = col; g.fill(); };
    g.shadowColor = c; g.shadowBlur = 16; moon(c, 1); g.shadowBlur = 0; moon('#ffffff', 0.86);
    g.strokeStyle = D; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 100); g.lineTo(36, 74); g.stroke();
  },
  mugetsu(g, c, L, D) { // onda negra con filo rojo
    g.fillStyle = '#111116'; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(44, 12); g.quadraticCurveTo(134, 64, 44, 116); g.quadraticCurveTo(88, 64, 44, 12); g.closePath();
    g.shadowColor = '#ff1a33'; g.shadowBlur = 18; g.fillStyle = '#ff1a33'; g.fill(); g.shadowBlur = 0;
    g.beginPath(); g.moveTo(50, 24); g.quadraticCurveTo(118, 64, 50, 104); g.quadraticCurveTo(86, 64, 50, 24); g.closePath(); g.fillStyle = '#000000'; g.fill();
  },
  shunpo(g, c, L, D) { // bola que deja estelas y un tajo
    for (let i = 0; i < 3; i++) { g.globalAlpha = 0.25 + i * 0.25; g.beginPath(); g.arc(26 + i * 26, 76 - i * 10, 18, 0, TAU); g.fillStyle = c; g.fill(); }
    g.globalAlpha = 1; g.lineCap = 'round';
    g.strokeStyle = D; g.lineWidth = 12; g.beginPath(); g.moveTo(70, 112); g.lineTo(118, 18); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 112); g.lineTo(118, 18); g.stroke();
  },
  stormbeam(g, c, L, D) { // rayo principal con ramas
    g.lineCap = 'round'; g.lineJoin = 'round';
    const main = [[14, 104], [40, 82], [34, 70], [64, 52], [58, 42], [100, 22], [116, 12]];
    const br = [[[40, 82], [58, 96], [70, 92], [88, 110]], [[64, 52], [78, 66], [92, 62], [112, 76]], [[58, 42], [44, 28], [48, 18], [34, 6]]];
    const path = (p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); };
    for (const [w, col] of [[16, rgba(c, 0.35)], [9, c], [4, '#ffffff']]) { path(main); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
    for (const b of br) for (const [w, col] of [[8, rgba(c, 0.4)], [4.5, L], [2, '#ffffff']]) { path(b); g.lineWidth = w; g.strokeStyle = col; g.stroke(); }
    g.beginPath(); g.arc(16, 104, 12, 0, TAU); g.lineWidth = 4; g.strokeStyle = c; g.stroke();
  },

  tornado(g, c, L, D) {
    g.lineCap = 'round';
    for (let i = 0; i < 6; i++) { const y = 26 + i * 15, w = 52 - i * 7; g.beginPath(); g.ellipse(64 + (i % 2 ? 5 : -5), y, w, 7, 0, 0, TAU); g.lineWidth = 7; g.strokeStyle = i % 2 ? L : c; g.stroke(); }
  },
  blackhole(g, c, L, D) {
    g.save(); g.translate(64, 64); g.rotate(-0.35);
    g.beginPath(); g.ellipse(0, 0, 54, 20, 0, 0, TAU); g.lineWidth = 10; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.ellipse(0, 0, 44, 14, 0, 0, TAU); g.lineWidth = 4; g.strokeStyle = L; g.stroke();
    g.restore();
    g.beginPath(); g.arc(64, 64, 24, 0, TAU); g.fillStyle = '#0b0b12'; g.fill(); g.lineWidth = 4; g.strokeStyle = L; g.stroke();
  },
  dragon(g, c, L, D) {
    for (let i = 7; i >= 0; i--) { const a = i * 0.55, x = 30 + i * 9 + Math.sin(a) * 4, y = 96 - i * 9 + Math.cos(a * 1.3) * 10; g.beginPath(); g.arc(x, y, 9 + (7 - i) * 0.6, 0, TAU); g.fillStyle = i % 2 ? L : c; g.fill(); }
    g.beginPath(); g.arc(100, 30, 20, 0, TAU); g.fillStyle = c; g.fill();
    g.beginPath(); g.moveTo(108, 18); g.lineTo(124, 6); g.lineTo(114, 24); g.fillStyle = D; g.fill();
    g.beginPath(); g.arc(106, 26, 4.5, 0, TAU); g.fillStyle = '#fff'; g.fill();
  },
  dash(g, c, L, D) {
    g.lineCap = 'round';
    [[42, 58, 8], [64, 68, 10], [86, 58, 8]].forEach(([y, len, w], i) => { g.beginPath(); g.moveTo(14 + i * 4, y); g.lineTo(14 + len, y); g.strokeStyle = i === 1 ? c : L; g.lineWidth = w; g.stroke(); });
    g.beginPath(); g.arc(90, 64, 26, 0, TAU); g.fillStyle = c; g.fill();
    g.beginPath(); g.arc(82, 56, 9, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
  },
  beam(g, c, L, D) {
    g.save(); g.translate(30, 64);
    g.beginPath(); g.ellipse(0, 0, 13, 34, 0, 0, TAU); g.lineWidth = 5; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.ellipse(0, 0, 7, 20, 0, 0, TAU); g.lineWidth = 3; g.strokeStyle = L; g.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.beginPath(); g.arc(Math.cos(a) * 10, Math.sin(a) * 27, 2.6, 0, TAU); g.fillStyle = c; g.fill(); }
    g.restore();
    g.lineCap = 'round';
    g.beginPath(); g.moveTo(36, 64); g.lineTo(122, 64); g.strokeStyle = L; g.lineWidth = 26; g.stroke();
    g.strokeStyle = c; g.lineWidth = 15; g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.stroke();
    [[70, 40, 95, 34], [80, 90, 108, 96], [96, 46, 118, 42]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.strokeStyle = c; g.lineWidth = 4; g.stroke(); });
  },
  projectiles(g, c, L, D) {
    g.lineCap = 'round';
    [[34, 92, 13], [64, 62, 15], [96, 32, 13]].forEach(([x, y, r]) => {
      g.beginPath(); g.moveTo(x - 26, y + 26); g.lineTo(x, y); g.strokeStyle = L; g.lineWidth = r * 1.3; g.stroke();
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill();
      g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.38, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.75)'; g.fill();
    });
  },
  arrows(g, c, L, D) {
    arrowGlyph(g, 40, 40, Math.PI * 0.25, 46, L, D);
    arrowGlyph(g, 88, 44, Math.PI * 0.75, 46, c, D);
    arrowGlyph(g, 62, 92, -Math.PI * 0.5, 50, c, D);
  },
  slash(g, c, L, D) {
    g.beginPath(); g.arc(50, 70, 56, -Math.PI * 0.42, Math.PI * 0.4); g.arc(30, 70, 46, Math.PI * 0.38, -Math.PI * 0.4, true); g.closePath();
    const gr = g.createLinearGradient(40, 20, 110, 110); gr.addColorStop(0, L); gr.addColorStop(1, c); g.fillStyle = gr; g.fill();
    g.beginPath(); g.arc(50, 70, 56, -Math.PI * 0.32, Math.PI * 0.3); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
    g.lineCap = 'round';
    [[18, 34, 40, 30], [14, 104, 40, 108]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.strokeStyle = L; g.lineWidth = 5; g.stroke(); });
  },
  spin(g, c, L, D) {
    g.save(); g.translate(64, 64);
    for (let k = 0; k < 3; k++) {
      g.rotate(TAU / 3);
      g.beginPath();
      for (let i = 0; i <= 30; i++) { const t = i / 30; const a = t * Math.PI * 1.3; const r = 6 + t * 46; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      g.lineCap = 'round'; g.strokeStyle = k === 0 ? c : k === 1 ? L : D; g.lineWidth = 11; g.stroke();
    }
    g.beginPath(); g.arc(0, 0, 10, 0, TAU); g.fillStyle = c; g.fill();
    g.restore();
  },
  shockwave(g, c, L, D) {
    g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.strokeStyle = L; g.lineWidth = 8; g.stroke();
    g.beginPath(); g.arc(64, 64, 32, 0, TAU); g.strokeStyle = c; g.lineWidth = 9; g.stroke();
    g.beginPath(); g.arc(64, 64, 13, 0, TAU); g.fillStyle = c; g.fill();
    g.lineCap = 'round';
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.4; g.beginPath(); g.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18); g.lineTo(64 + Math.cos(a) * 24, 64 + Math.sin(a) * 24); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke(); }
  },
  meteor(g, c, L, D) {
    g.beginPath(); g.moveTo(14, 114); g.quadraticCurveTo(40, 70, 64, 50); g.lineTo(86, 74); g.quadraticCurveTo(58, 96, 14, 114); g.closePath();
    const gr = g.createLinearGradient(14, 114, 80, 56); gr.addColorStop(0, rgba(L, 0)); gr.addColorStop(1, L); g.fillStyle = gr; g.fill();
    g.beginPath(); g.arc(84, 46, 28, 0, TAU); g.fillStyle = c; g.fill();
    g.beginPath(); g.arc(90, 40, 15, 0, TAU); g.fillStyle = L; g.fill();
    g.beginPath(); g.arc(94, 36, 6, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
  },
  shield(g, c, L, D) {
    g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.fillStyle = rgba(c, 0.18); g.fill(); g.lineWidth = 7; g.strokeStyle = c; g.stroke();
    g.save(); g.beginPath(); g.arc(64, 64, 46, 0, TAU); g.clip();
    g.strokeStyle = rgba(c, 0.55); g.lineWidth = 2.5;
    for (let y = -2; y < 6; y++) for (let x = -2; x < 6; x++) { const cx = 20 + x * 26 + (y % 2) * 13, cy = 16 + y * 22; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 13); } g.closePath(); g.stroke(); }
    g.restore();
    g.beginPath(); g.arc(64, 64, 38, Math.PI * 1.1, Math.PI * 1.45); g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineCap = 'round'; g.stroke();
  },
  heal(g, c, L, D) {
    g.beginPath(); roundRectPath(g, 48, 18, 32, 92, 10); g.fillStyle = c; g.fill();
    g.beginPath(); roundRectPath(g, 18, 48, 92, 32, 10); g.fill();
    g.beginPath(); roundRectPath(g, 54, 24, 10, 34, 5); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fill();
    g.fillStyle = L; starPath(g, 104, 22, 10, 4, 4); g.fill(); starPath(g, 24, 104, 8, 3, 4); g.fill();
  },
  freeze(g, c, L, D) {
    g.save(); g.translate(64, 64); g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      g.rotate(TAU / 6);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -50); g.strokeStyle = c; g.lineWidth = 8; g.stroke();
      g.beginPath(); g.moveTo(0, -30); g.lineTo(-13, -42); g.moveTo(0, -30); g.lineTo(13, -42); g.strokeStyle = L; g.lineWidth = 6; g.stroke();
    }
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } g.closePath(); g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = c; g.lineWidth = 4; g.stroke();
    g.restore();
  },
  blink(g, c, L, D) {
    g.beginPath(); g.arc(30, 84, 20, 0, TAU); g.fillStyle = rgba(c, 0.3); g.fill(); g.setLineDash([6, 6]); g.lineWidth = 4; g.strokeStyle = c; g.stroke(); g.setLineDash([]);
    g.beginPath(); g.moveTo(44, 66); g.quadraticCurveTo(64, 20, 92, 40); g.setLineDash([8, 7]); g.lineWidth = 5; g.strokeStyle = L; g.lineCap = 'round'; g.stroke(); g.setLineDash([]);
    g.beginPath(); g.arc(98, 56, 22, 0, TAU); g.fillStyle = c; g.fill();
    g.fillStyle = '#ffffff'; starPath(g, 98, 56, 11, 4, 4); g.fill();
  },
  lightning(g, c, L, D) {
    glyphPath_bolt(g, 64, 64, 118);
    g.fillStyle = c; g.fill(); g.lineWidth = 4; g.strokeStyle = D; g.lineJoin = 'round'; g.stroke();
    glyphPath_bolt(g, 60, 60, 60); g.fillStyle = 'rgba(255,255,255,0.55)'; g.fill();
  },
  cone(g, c, L, D) {
    g.beginPath(); g.moveTo(22, 64); g.lineTo(122, 20); g.lineTo(122, 108); g.closePath(); g.fillStyle = rgba(c, 0.25); g.fill();
    for (let i = 0; i < 14; i++) {
      const t = (i % 7) / 7, a = (i < 7 ? -1 : 1) * (0.05 + ((i * 37) % 10) / 30);
      const x = 40 + t * 80, y = 64 + Math.tan(a) * (x - 22) * 0.9; const r = 5 + t * 9;
      g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = i % 3 ? c : L; g.fill();
    }
    g.beginPath(); g.arc(24, 64, 10, 0, TAU); g.fillStyle = D; g.fill();
    g.beginPath(); g.arc(24, 64, 4, 0, TAU); g.fillStyle = '#ffffff'; g.fill();
  },
  sniper(g, c, L, D) {
    g.beginPath(); g.arc(64, 64, 42, 0, TAU); g.lineWidth = 8; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.arc(64, 64, 22, 0, TAU); g.lineWidth = 4; g.strokeStyle = L; g.stroke();
    g.lineCap = 'round'; g.lineWidth = 7; g.strokeStyle = c;
    [[64, 6, 64, 34], [64, 94, 64, 122], [6, 64, 34, 64], [94, 64, 122, 64]].forEach(([a, b, x, y]) => { g.beginPath(); g.moveTo(a, b); g.lineTo(x, y); g.stroke(); });
    g.beginPath(); g.arc(64, 64, 6, 0, TAU); g.fillStyle = '#e8394a'; g.fill();
  },
  orbit(g, c, L, D) {
    g.beginPath(); g.ellipse(64, 64, 52, 24, -0.4, 0, TAU); g.lineWidth = 4; g.strokeStyle = L; g.stroke();
    g.beginPath(); g.arc(64, 64, 18, 0, TAU); g.fillStyle = D; g.fill();
    [[0.3], [2.4], [4.3]].forEach(([a]) => { const x = 64 + Math.cos(a) * 52 * Math.cos(-0.4) - Math.sin(a) * 24 * Math.sin(-0.4); const y = 64 + Math.cos(a) * 52 * Math.sin(-0.4) + Math.sin(a) * 24 * Math.cos(-0.4); g.beginPath(); g.arc(x, y, 12, 0, TAU); g.fillStyle = c; g.fill(); g.beginPath(); g.arc(x - 3, y - 3, 4, 0, TAU); g.fillStyle = '#fff'; g.fill(); });
  },
  drain(g, c, L, D) {
    g.beginPath(); g.moveTo(26, 64);
    for (let x = 26; x <= 102; x += 2) g.lineTo(x, 64 + Math.sin((x - 26) / 76 * TAU * 2) * 14);
    g.lineWidth = 7; g.strokeStyle = c; g.lineCap = 'round'; g.stroke();
    g.beginPath(); g.arc(22, 64, 16, 0, TAU); g.fillStyle = D; g.fill();
    // heart
    g.save(); g.translate(104, 62); g.scale(1.2, 1.2);
    g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-20, -2, -12, -18, 0, -8); g.bezierCurveTo(12, -18, 20, -2, 0, 12); g.closePath(); g.fillStyle = c; g.fill();
    g.restore();
  },
  clones(g, c, L, D) {
    [[34, 0.25], [56, 0.5], [84, 1]].forEach(([x, a]) => { g.beginPath(); g.arc(x, 64, 24, 0, TAU); g.fillStyle = rgba(c, a); g.fill(); });
    g.beginPath(); g.arc(78, 56, 8, 0, TAU); g.fillStyle = 'rgba(255,255,255,0.7)'; g.fill();
    g.lineCap = 'round';
    [[40, 6, 30], [64, 4, 22], [88, 6, 30]].forEach(([y, x0, x1]) => { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1 - 8, y); g.strokeStyle = rgba(c, 0.5); g.lineWidth = 5; g.stroke(); });
  },
  zone(g, c, L, D) {
    g.beginPath(); g.arc(64, 64, 52, 0, TAU); g.fillStyle = rgba(c, 0.22); g.fill(); g.lineWidth = 8; g.strokeStyle = c; g.stroke();
    g.beginPath(); g.arc(64, 64, 40, 0, TAU); g.lineWidth = 3; g.strokeStyle = L; g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); g.lineTo(64 + Math.cos(a) * 32, 64 + Math.sin(a) * 32); g.lineWidth = 3; g.strokeStyle = c; g.stroke(); }
    starPath(g, 64, 64, 22, 9, 6, 0); g.fillStyle = c; g.fill();
  },
};
const _iconCache = new Map();
function abilityIcon(type, color, style) {
  if (style && ICON_DRAW[type + ':' + style]) type = type + ':' + style; // ícono propio según el estilo (p. ej. patadas de viento)
  const key = type + '|' + color;
  let c = _iconCache.get(key);
  if (c) return c;
  const AT = ABILITY_TYPES[type];
  let noCache = false;
  if (!ICON_DRAW[type] && AT && AT.gi && typeof giIconCanvas === 'function') { const gc = giIconCanvas(AT.gi, color); if (gc) return gc; noCache = true; }
  c = makeCanvas(128, 128);
  const g = c.getContext('2d');
  const fn = ICON_DRAW[type] || ICON_DRAW.dash;
  // keep very light colors readable on a white tile
  let col = color;
  if (luminance(col) > 0.78) col = darken(col, 0.35);
  fn(g, col, lighten(col, 0.45), darken(col, 0.3));
  if (_iconCache.size > 400) _iconCache.clear();
  if (!noCache) _iconCache.set(key, c);
  return c;
}

// ---------- emblems for faces ----------
function drawEmblem(g, name, cx, cy, s, fill) {
  g.save(); g.translate(cx, cy); g.scale(s / 100, s / 100);
  g.fillStyle = fill; g.strokeStyle = fill; g.lineJoin = 'round'; g.lineCap = 'round';
  switch (name) {
    case 'bolt': glyphPath_bolt(g, 0, 0, 100); g.fill(); break;
    case 'snow':
      for (let i = 0; i < 6; i++) { g.rotate(TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -46); g.lineWidth = 9; g.stroke(); g.beginPath(); g.moveTo(0, -26); g.lineTo(-13, -38); g.moveTo(0, -26); g.lineTo(13, -38); g.lineWidth = 7; g.stroke(); }
      g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill(); break;
    case 'flame':
      g.beginPath(); g.moveTo(0, 48); g.bezierCurveTo(-36, 46, -40, 10, -22, -10); g.bezierCurveTo(-14, 4, -6, 6, -6, 6); g.bezierCurveTo(-16, -22, 2, -40, 8, -50); g.bezierCurveTo(10, -26, 40, -14, 36, 16); g.bezierCurveTo(34, 38, 18, 48, 0, 48); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.moveTo(2, 44); g.bezierCurveTo(-16, 42, -18, 22, -6, 10); g.bezierCurveTo(-4, 20, 6, 20, 8, 6); g.bezierCurveTo(20, 16, 22, 40, 2, 44); g.closePath(); g.fill();
      g.globalCompositeOperation = 'source-over'; break;
    case 'drop':
      g.beginPath(); g.moveTo(0, -50); g.bezierCurveTo(14, -24, 38, -2, 38, 18); g.bezierCurveTo(38, 40, 20, 50, 0, 50); g.bezierCurveTo(-20, 50, -38, 40, -38, 18); g.bezierCurveTo(-38, -2, -14, -24, 0, -50); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(-14, 18, 9, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; break;
    case 'star': starPath(g, 0, 4, 52, 22); g.fill(); break;
    case 'moon':
      g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(20, -14, 38, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; break;
    case 'leaf':
      g.beginPath(); g.moveTo(-40, 42); g.bezierCurveTo(-50, -10, -10, -46, 44, -44); g.bezierCurveTo(46, 10, 10, 46, -40, 42); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-36, 38); g.quadraticCurveTo(0, 0, 36, -36); g.lineWidth = 6; g.stroke(); g.globalCompositeOperation = 'source-over'; break;
    case 'skull':
      g.beginPath(); g.arc(0, -8, 40, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(24, 28); g.lineTo(24, 44); g.lineTo(-24, 44); g.lineTo(-24, 28); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out';
      g.beginPath(); g.arc(-15, -6, 11, 0, TAU); g.arc(15, -6, 11, 0, TAU); g.fill();
      g.beginPath(); g.moveTo(0, 10); g.lineTo(-6, 22); g.lineTo(6, 22); g.closePath(); g.fill();
      g.fillRect(-12, 32, 5, 12); g.fillRect(-2.5, 32, 5, 12); g.fillRect(7, 32, 5, 12);
      g.globalCompositeOperation = 'source-over'; break;
    case 'crown':
      g.beginPath(); g.moveTo(-46, 34); g.lineTo(-50, -22); g.lineTo(-24, 2); g.lineTo(0, -38); g.lineTo(24, 2); g.lineTo(50, -22); g.lineTo(46, 34); g.closePath(); g.fill();
      g.fillRect(-46, 40, 92, 10); break;
    case 'heart':
      g.beginPath(); g.moveTo(0, 44); g.bezierCurveTo(-60, 4, -40, -50, 0, -20); g.bezierCurveTo(40, -50, 60, 4, 0, 44); g.closePath(); g.fill(); break;
    case 'swords':
      [-1, 1].forEach((s) => { g.save(); g.rotate(s * Math.PI / 4); g.beginPath(); g.moveTo(-5, -50); g.lineTo(5, -50); g.lineTo(5, 22); g.lineTo(-5, 22); g.closePath(); g.fill(); g.fillRect(-16, 20, 32, 8); g.fillRect(-4, 28, 8, 18); g.restore(); });
      break;
    case 'eye':
      g.beginPath(); g.moveTo(-50, 0); g.quadraticCurveTo(0, -46, 50, 0); g.quadraticCurveTo(0, 46, -50, 0); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(0, 0, 22, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over';
      g.beginPath(); g.arc(0, 0, 12, 0, TAU); g.fill(); break;
    case 'shield':
      g.beginPath(); g.moveTo(0, -48); g.lineTo(40, -32); g.quadraticCurveTo(40, 26, 0, 50); g.quadraticCurveTo(-40, 26, -40, -32); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(0, -34); g.lineTo(26, -23); g.quadraticCurveTo(26, 18, 0, 35); g.closePath(); g.fill(); g.globalCompositeOperation = 'source-over'; break;
    case 'diamond':
      g.beginPath(); g.moveTo(-44, -14); g.lineTo(-24, -40); g.lineTo(24, -40); g.lineTo(44, -14); g.lineTo(0, 46); g.closePath(); g.fill();
      g.globalCompositeOperation = 'destination-out'; g.lineWidth = 4; g.beginPath(); g.moveTo(-44, -14); g.lineTo(44, -14); g.moveTo(-12, -40); g.lineTo(-20, -14); g.lineTo(0, 46); g.lineTo(20, -14); g.lineTo(12, -40); g.stroke(); g.globalCompositeOperation = 'source-over'; break;
    case 'paw':
      g.beginPath(); g.ellipse(0, 18, 26, 22, 0, 0, TAU); g.fill();
      [[-30, -12, 10, 13], [-11, -32, 10, 14], [11, -32, 10, 14], [30, -12, 10, 13]].forEach(([x, y, rx, ry]) => { g.beginPath(); g.ellipse(x, y, rx, ry, x * 0.012, 0, TAU); g.fill(); });
      break;
    case 'note':
      g.beginPath(); g.ellipse(-20, 30, 18, 13, -0.4, 0, TAU); g.fill(); g.beginPath(); g.ellipse(26, 20, 18, 13, -0.4, 0, TAU); g.fill();
      g.fillRect(-6, -40, 8, 70); g.fillRect(40, -50, 8, 70);
      g.beginPath(); g.moveTo(-6, -40); g.lineTo(48, -50); g.lineTo(48, -32); g.lineTo(-6, -22); g.closePath(); g.fill(); break;
    default: starPath(g, 0, 4, 52, 22); g.fill();
  }
  g.restore();
}

// ---------- faces / avatars ----------
const AV = 256;
function buildAvatar(face, color, img) {
  const c = makeCanvas(AV, AV);
  const g = c.getContext('2d');
  g.save();
  g.beginPath(); g.arc(AV / 2, AV / 2, AV / 2, 0, TAU); g.clip();
  if (face && face.mode === 'image' && img) {
    const z = Math.max(0.2, face.zoom || 1);
    const s = Math.max(AV / img.width, AV / img.height) * z;
    const w = img.width * s, h = img.height * s;
    if (face.bg === 'color') { // fondo del color del peleador (ideal para PNG sin fondo)
      const bg = g.createRadialGradient(AV * 0.38, AV * 0.3, AV * 0.05, AV / 2, AV / 2, AV * 0.62);
      bg.addColorStop(0, lighten(color, 0.45)); bg.addColorStop(0.65, color); bg.addColorStop(1, darken(color, 0.25));
      g.fillStyle = bg;
    } else g.fillStyle = '#ffffff';
    g.fillRect(0, 0, AV, AV);
    g.drawImage(img, AV / 2 - w / 2 + (face.ox || 0) * AV, AV / 2 - h / 2 + (face.oy || 0) * AV, w, h);
  } else {
    const bg = g.createRadialGradient(AV * 0.38, AV * 0.3, AV * 0.05, AV / 2, AV / 2, AV * 0.62);
    const light = luminance(color) > 0.72;
    if (face && face.mode === 'emoji') {
      bg.addColorStop(0, lighten(color, 0.8)); bg.addColorStop(1, lighten(color, 0.45));
    } else {
      bg.addColorStop(0, lighten(color, 0.35)); bg.addColorStop(0.65, color); bg.addColorStop(1, darken(color, 0.28));
    }
    g.fillStyle = bg; g.fillRect(0, 0, AV, AV);
    if (face && face.mode === 'emoji') {
      g.font = Math.round(AV * 0.6) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(face.emoji || '🔥', AV / 2, AV / 2 + AV * 0.04);
    } else {
      const ink = light ? darken(color, 0.6) : '#ffffff';
      g.save(); g.globalAlpha = 0.25; drawEmblem(g, (face && face.emblem) || 'star', AV / 2 + 5, AV / 2 + 7, AV * 0.6, '#000000'); g.restore();
      drawEmblem(g, (face && face.emblem) || 'star', AV / 2, AV / 2, AV * 0.6, ink);
    }
    // soft top shine
    const sh = g.createLinearGradient(0, 0, 0, AV * 0.55);
    sh.addColorStop(0, 'rgba(255,255,255,0.22)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = sh; g.beginPath(); g.ellipse(AV / 2, AV * 0.22, AV * 0.42, AV * 0.25, 0, 0, TAU); g.fill();
  }
  g.restore();
  return c;
}
function tintAvatar(src, color, amount) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = rgba(color, amount);
  g.fillRect(0, 0, c.width, c.height);
  return c;
}
function grayAvatar(src) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  try {
    const id = g.getImageData(0, 0, c.width, c.height), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = d[i + 1] = d[i + 2] = l * 0.85 + 30; }
    g.putImageData(id, 0, 0);
  } catch (e) { /* tainted canvas: keep color */ }
  return c;
}
function goldAvatar(src, color) {
  const c = makeCanvas(src.width, src.height);
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.globalAlpha = 0.55; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 0.25; g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
// Avatar set per fighter "look" (base, phase2...)
function avatarSet(face, color, img) {
  const base = buildAvatar(face, color, img);
  return { base, red: tintAvatar(base, '#ff2a2a', 0.5), white: tintAvatar(base, '#ffffff', 0.85), gray: grayAvatar(base), green: tintAvatar(base, '#3ddc84', 0.35), _gold: null };
}

// ---------- image tools ----------
function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => rej(new Error('No se pudo leer la imagen'));
    im.src = src;
  });
}
function fileToDataURL(file) {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(fr.result);
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(file);
  });
}
function imageToCanvas(img, maxSide) {
  const s = Math.min(1, maxSide / Math.max(img.width, img.height));
  const c = makeCanvas(img.width * s, img.height * s);
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
function hasTransparency(canvas) {
  const g = canvas.getContext('2d');
  const d = g.getImageData(0, 0, canvas.width, canvas.height).data;
  let n = 0, t = 0;
  for (let i = 3; i < d.length; i += 4 * 5) { n++; if (d[i] < 20) t++; }
  return t / n > 0.03;
}
// Flood-fill background removal from the borders (or global color key).
function removeBackground(srcCanvas, tol = 40, global = false) {
  const w = srcCanvas.width, h = srcCanvas.height;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.drawImage(srcCanvas, 0, 0);
  const id = g.getImageData(0, 0, w, h), d = id.data;
  // background colors = most common colors on the border
  const bins = new Map();
  const addB = (x, y) => {
    const i = (y * w + x) * 4;
    if (d[i + 3] < 20) return;
    const k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
    let b = bins.get(k);
    if (!b) { b = { n: 0, r: 0, g: 0, b: 0 }; bins.set(k, b); }
    b.n++; b.r += d[i]; b.g += d[i + 1]; b.b += d[i + 2];
  };
  for (let x = 0; x < w; x++) { addB(x, 0); addB(x, h - 1); }
  for (let y = 0; y < h; y++) { addB(0, y); addB(w - 1, y); }
  const sorted = [...bins.values()].sort((a, b) => b.n - a.n);
  const total = sorted.reduce((s, b) => s + b.n, 0) || 1;
  const bgs = [];
  let cov = 0;
  for (const b of sorted) {
    bgs.push({ r: b.r / b.n, g: b.g / b.n, b: b.b / b.n });
    cov += b.n;
    if (cov / total > 0.85 || bgs.length >= 4) break;
  }
  if (!bgs.length) return c;
  const T2 = tol * tol;
  const dist2 = (i) => {
    let m = 1e9;
    for (const bg of bgs) { const dr = d[i] - bg.r, dg = d[i + 1] - bg.g, db = d[i + 2] - bg.b; const v = dr * dr + dg * dg + db * db; if (v < m) m = v; }
    return m;
  };
  const mask = new Uint8Array(w * h);
  if (global) {
    for (let p = 0; p < w * h; p++) if (dist2(p * 4) <= T2) mask[p] = 1;
  } else {
    const q = new Int32Array(w * h);
    let qh = 0, qt = 0;
    const seed = (x, y) => { const p = y * w + x; if (!mask[p] && (d[p * 4 + 3] < 20 || dist2(p * 4) <= T2)) { mask[p] = 1; q[qt++] = p; } };
    for (let x = 0; x < w; x++) { seed(x, 0); seed(x, h - 1); }
    for (let y = 0; y < h; y++) { seed(0, y); seed(w - 1, y); }
    while (qh < qt) {
      const p = q[qh++], x = p % w, y = (p / w) | 0;
      if (x > 0) seed(x - 1, y);
      if (x < w - 1) seed(x + 1, y);
      if (y > 0) seed(x, y - 1);
      if (y < h - 1) seed(x, y + 1);
    }
  }
  const soft = tol * 1.9;
  for (let p = 0; p < w * h; p++) {
    const i = p * 4;
    if (mask[p]) { d[i + 3] = 0; continue; }
    const x = p % w, y = (p / w) | 0;
    const edge = (x > 0 && mask[p - 1]) || (x < w - 1 && mask[p + 1]) || (y > 0 && mask[p - w]) || (y < h - 1 && mask[p + w]);
    if (!edge) continue;
    const dd = Math.sqrt(dist2(i));
    if (dd < soft) {
      const a = clamp((dd - tol) / (soft - tol), 0.15, 1);
      // un-mix the background color from the edge pixel
      const bg = bgs[0];
      d[i] = clamp((d[i] - (1 - a) * bg.r) / a, 0, 255);
      d[i + 1] = clamp((d[i + 1] - (1 - a) * bg.g) / a, 0, 255);
      d[i + 2] = clamp((d[i + 2] - (1 - a) * bg.b) / a, 0, 255);
      d[i + 3] = d[i + 3] * a;
    }
  }
  g.putImageData(id, 0, 0);
  return c;
}
function trimCanvas(src, pad = 3) {
  const w = src.width, h = src.height;
  const d = src.getContext('2d').getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (d[(y * w + x) * 4 + 3] > 10) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return src;
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
  const c = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  c.getContext('2d').drawImage(src, -x0, -y0);
  return c;
}
function rotateCanvas(src, deg, flip) {
  const a = deg * Math.PI / 180;
  const cw = Math.abs(src.width * Math.cos(a)) + Math.abs(src.height * Math.sin(a));
  const ch = Math.abs(src.width * Math.sin(a)) + Math.abs(src.height * Math.cos(a));
  const c = makeCanvas(cw + 2, ch + 2);
  const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2);
  g.rotate(a);
  if (flip) g.scale(1, -1);
  g.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}
// Full pipeline for a custom weapon / icon image -> canvas ready to draw.
async function processCustomImage(dataURL, opts = {}) {
  const img = await loadImage(dataURL);
  let c = imageToCanvas(img, opts.maxSide || 640);
  if (opts.removeBg && !hasTransparency(c)) c = removeBackground(c, opts.tol || 40, !!opts.global);
  if (opts.rot || opts.flip) c = rotateCanvas(c, opts.rot || 0, !!opts.flip);
  if (opts.trim !== false) c = trimCanvas(c);
  return c;
}
// Color principal de una imagen (para que el peleador tome el color de su foto)
function dominantColor(src) {
  const n = 48, c = makeCanvas(n, n), g = c.getContext('2d');
  const s = Math.min(n / src.width, n / src.height);
  g.drawImage(src, (n - src.width * s) / 2, (n - src.height * s) / 2, src.width * s, src.height * s);
  const d = g.getImageData(0, 0, n, n).data, bins = new Array(24).fill(0).map(() => ({ w: 0, r: 0, g: 0, b: 0 }));
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const r = d[i] / 255, gg = d[i + 1] / 255, b = d[i + 2] / 255;
    const mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), ch = mx - mn;
    if (ch < 0.22 || mx < 0.2) continue; // gris, blanco o negro: no cuenta
    let hh = mx === r ? ((gg - b) / ch) % 6 : mx === gg ? (b - r) / ch + 2 : (r - gg) / ch + 4;
    hh = (hh * 60 + 360) % 360;
    const k = Math.floor(hh / 15) % 24, wgt = ch * mx;
    bins[k].w += wgt; bins[k].r += r * wgt; bins[k].g += gg * wgt; bins[k].b += b * wgt;
  }
  let best = null;
  for (let k = 0; k < 24; k++) { const tot = bins[k].w + 0.6 * (bins[(k + 23) % 24].w + bins[(k + 1) % 24].w); if (!best || tot > best.tot) best = { tot, k }; }
  if (!best || best.tot < 3) return null;
  const B = bins[best.k];
  if (B.w <= 0) return null;
  const to = (v) => Math.round(Math.min(1, v / B.w) * 255).toString(16).padStart(2, '0');
  let hex = '#' + to(B.r) + to(B.g) + to(B.b);
  if (luminance(hex) < 0.18) hex = lighten(hex, 0.25);
  return hex;
}
function canvasToDataURL(c, maxSide = 512) {
  let cc = c;
  const s = Math.min(1, maxSide / Math.max(c.width, c.height));
  if (s < 1) { cc = makeCanvas(c.width * s, c.height * s); const g = cc.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, cc.width, cc.height); }
  return cc.toDataURL('image/png');
}
