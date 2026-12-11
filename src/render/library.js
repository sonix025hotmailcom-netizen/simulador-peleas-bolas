// ===================== library.js =====================
// Bibliotecas de imágenes (archivos aparte en assets/): armas pixel, íconos de
// habilidades y efectos animados. Vienen de los paquetes que subió Kendall
// (game-icons.net CC BY 3.0, Raven Fantasy Icons, VerArc Stash, packs de itch.io).
const LIB = {
  base: 'assets/', man: (typeof window !== 'undefined' && window.KBS_MANIFEST) || null, imgs: {},
  img(file) {
    let r = this.imgs[file];
    if (!r) {
      const im = new Image(); im.decoding = 'async';
      r = this.imgs[file] = { im, ok: false };
      r.p = new Promise((res) => { im.onload = () => { r.ok = true; res(im); }; im.onerror = () => res(null); });
      im.src = this.base + file;
    }
    return r;
  },
  fx(nm) { const m = this.man && this.man.fx[nm]; if (!m) return null; const r = this.img(m.file); return r.ok ? r.im : null; },
  async fxReady() {
    if (!this.man) return;
    const fs = Object.values(this.man.fx).map((f) => f.file).concat([this.man.gi.file, this.man.bullets && this.man.bullets.file, this.man.uibars && this.man.uibars.file].filter(Boolean));
    await Promise.all(fs.map((f) => this.img(f).p));
  },
  // bala animada (24px, 8 cuadros) de la biblioteca de 1350 balas
  bullet(idx) { const B = this.man && this.man.bullets; if (!B) return null; const r = this.img(B.file); if (!r.ok) return null; return { im: r.im, B, sx: (idx % B.per) * 192, sy: Math.floor(idx / B.per) * 24 }; },
  uibars() { const U = this.man && this.man.uibars; if (!U) return null; const r = this.img(U.file); return r.ok ? r.im : null; },
  // la fila de color del efecto que más se parece al color del evento
  fxRow(nm, col) {
    const m = this.man.fx[nm], key = nm + col;
    this._rc = this._rc || new Map();
    if (this._rc.has(key)) return this._rc.get(key);
    const q = hexToRgb(col), r = q.r / 255, g = q.g / 255, b = q.b / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat0 = mx ? (mx - mn) / mx : 0;
    let hh = 0;
    if (mx !== mn) { hh = mx === r ? ((g - b) / (mx - mn)) % 6 : mx === g ? (b - r) / (mx - mn) + 2 : (r - g) / (mx - mn) + 4; hh = ((hh / 6) + 1) % 1; }
    let best = 0, bd = 9;
    m.hues.forEach(([h2, s2], i) => {
      let d;
      if (sat0 < 0.2) d = s2; else { d = Math.abs(h2 - hh); d = Math.min(d, 1 - d) + (s2 < 0.25 ? 0.5 : 0); }
      if (d < bd) { bd = d; best = i; }
    });
    this._rc.set(key, best);
    return best;
  },
  // recorta un sprite del atlas a un canvas
  crop(atlasFile, cell, cols, idx) {
    const r = this.img(atlasFile); if (!r.ok) return null;
    const c = makeCanvas(cell, cell), g = c.getContext('2d');
    g.drawImage(r.im, (idx % cols) * cell, Math.floor(idx / cols) * cell, cell, cell, 0, 0, cell, cell);
    return c;
  },
};
// arma pixel → canvas grande y nítido con la punta hacia la derecha
// ángulo para acostar el arma: en pixel art las armas se dibujan en diagonal con la punta hacia arriba,
// así que se mira hacia dónde va la diagonal (eje principal) y se gira para que la punta quede a la derecha
function weaponAxisAngle(src) {
  const n = src.width, m = src.height, d = src.getContext('2d').getImageData(0, 0, n, m).data;
  let S = 0, mx = 0, my = 0;
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) { S++; mx += x; my += y; }
  if (S < 4) return Math.PI / 4;
  mx /= S; my /= S; let cxx = 0, cyy = 0, cxy = 0;
  for (let y = 0; y < m; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) { const dx = x - mx, dy = y - my; cxx += dx * dx; cyy += dy * dy; cxy += dx * dy; }
  const a = Math.abs(0.5 * Math.atan2(2 * cxy, cxx - cyy)) * 180 / Math.PI;
  if (a < 20) return 0; // ya está acostada
  if (a > 70) return Math.PI / 2; // parada: punta arriba
  return cxy < 0 ? Math.PI / 4 : Math.PI * 3 / 4; // diagonal "/" o "\\"
}
// quita los pixeles sueltos (chispitas) que en movimiento se ven como manchas
function cleanSpecks(src) {
  const n = src.width, m = src.height, c = makeCanvas(n, m), g = c.getContext('2d'); g.drawImage(src, 0, 0);
  const im = g.getImageData(0, 0, n, m), d = im.data, lab = new Int32Array(n * m).fill(-1), comps = [];
  for (let i = 0; i < n * m; i++) {
    if (d[i * 4 + 3] <= 40 || lab[i] >= 0) continue;
    const id = comps.length, st = [i], px = []; lab[i] = id;
    while (st.length) { const q = st.pop(); px.push(q); const x = q % n, y = (q / n) | 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= n || yy >= m) continue; const j = yy * n + xx; if (lab[j] < 0 && d[j * 4 + 3] > 40) { lab[j] = id; st.push(j); } } }
    comps.push(px);
  }
  const big = Math.max(0, ...comps.map((p) => p.length));
  for (const px of comps) if (px.length < Math.max(6, big * 0.06)) for (const q of px) d[q * 4 + 3] = 0;
  g.putImageData(im, 0, 0); return c;
}
function pixelWeaponCanvas(src, rotate = true, ang = null) {
  src = cleanSpecks(src);
  const k = Math.max(4, Math.round(256 / src.width)), w = src.width * k;
  const D = Math.ceil(w * 1.42) + 24, c = makeCanvas(D, D), g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.translate(D / 2, D / 2); if (rotate) g.rotate(ang != null ? ang * Math.PI / 180 : weaponAxisAngle(src));
  g.drawImage(src, -w / 2, -w / 2, w, w);
  // contorno oscuro como las armas dibujadas, para que no se vea "pegada"
  const o = makeCanvas(D, D), og = o.getContext('2d'), sil = makeCanvas(D, D), sg = sil.getContext('2d');
  sg.drawImage(c, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#1b1d24'; sg.fillRect(0, 0, D, D);
  const t = Math.max(4, Math.round(k * 0.7));
  for (let a = 0; a < 16; a++) og.drawImage(sil, Math.round(Math.cos(a * Math.PI / 8) * t), Math.round(Math.sin(a * Math.PI / 8) * t));
  og.drawImage(c, 0, 0);
  return trimCanvas(o);
}
// arma de la biblioteca por índice: ['w', idx] o ['i', idx]
async function libWeaponCanvas(lib) {
  const M = LIB.man && LIB.man.weapons; if (!M || !lib) return null;
  const A = M[lib[0]] || M.w; await LIB.img(A.file).p;
  const cnv = LIB.crop(A.file, A.cell, A.cols, lib[1] | 0);
  return cnv ? pixelWeaponCanvas(cnv, true, lib[2] != null ? lib[2] : null) : null;
}
// silueta de game-icons por nombre como canvas, pintada de un color
const _giCache = new Map();
function giIconCanvas(name, color) {
  const G = LIB.man && LIB.man.gi; if (!G) return null;
  const r = LIB.img(G.file); if (!r.ok) return null;
  const key = name + color; if (_giCache.has(key)) return _giCache.get(key);
  const idx = G.names.indexOf(name); if (idx < 0) return null;
  const n = G.cell, m = LIB.crop(G.file, n, G.cols, idx), md = m.getContext('2d').getImageData(0, 0, n, n);
  const t = makeCanvas(n, n), tg = t.getContext('2d'), d = tg.createImageData(n, n);
  const col = luminance(color) > 0.78 ? darken(color, 0.35) : color, { r: R, g: Gc, b: B } = hexToRgb(col);
  for (let i = 0; i < md.data.length; i += 4) { d.data[i] = R; d.data[i + 1] = Gc; d.data[i + 2] = B; d.data[i + 3] = md.data[i]; }
  tg.putImageData(d, 0, 0);
  const out = makeCanvas(128, 128), og = out.getContext('2d'); og.imageSmoothingQuality = 'high'; og.drawImage(t, 10, 10, 108, 108);
  if (_giCache.size > 200) _giCache.clear();
  _giCache.set(key, out); return out;
}
// arma pixel → imagen grande, nítida y con la punta hacia la derecha
function pixelWeaponURL(src, rotate = true) { return pixelWeaponCanvas(src, rotate).toDataURL('image/png'); }
// ícono de silueta (game-icons) pintado del color de la habilidad, igual que los íconos de la página
function glyphIconURL(maskCanvas, color) {
  const n = maskCanvas.width, m = maskCanvas.getContext('2d').getImageData(0, 0, n, n), out = makeCanvas(128, 128);
  const t = makeCanvas(n, n), tg = t.getContext('2d'), d = tg.createImageData(n, n);
  let col = luminance(color) > 0.78 ? darken(color, 0.35) : color;
  const { r, g, b } = hexToRgb(col);
  for (let i = 0; i < m.data.length; i += 4) { d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = m.data[i]; }
  tg.putImageData(d, 0, 0);
  const og = out.getContext('2d'); og.imageSmoothingQuality = 'high';
  og.drawImage(t, 10, 10, 108, 108);
  return out.toDataURL('image/png');
}
function pixelIconURL(src) {
  const c = makeCanvas(128, 128), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  const k = Math.floor(112 / src.width) || 1, w = src.width * k;
  g.drawImage(src, (128 - w) / 2, (128 - w) / 2, w, w);
  return c.toDataURL('image/png');
}
