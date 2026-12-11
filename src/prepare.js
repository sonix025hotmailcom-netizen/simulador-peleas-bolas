// ===================== prepare.js =====================
// Convierte la configuración (con imágenes en dataURL) en lo que el render usa.
const _imgCache = new Map();
async function cachedImage(src) {
  if (!src) return null;
  if (_imgCache.has(src)) return _imgCache.get(src);
  const p = loadImage(src).catch(() => null);
  _imgCache.set(src, p);
  if (_imgCache.size > 80) _imgCache.delete(_imgCache.keys().next().value);
  return p;
}
const _procCache = new Map();
async function cachedProcessed(src, opts) {
  if (!src) return null;
  const key = src.length + '|' + src.slice(-64) + '|' + JSON.stringify(opts);
  if (_procCache.has(key)) return _procCache.get(key);
  const p = processCustomImage(src, opts).catch(() => null);
  _procCache.set(key, p);
  if (_procCache.size > 60) _procCache.delete(_procCache.keys().next().value);
  return p;
}
// cara con imagen: opcionalmente sin fondo (mismo quitafondo que las armas, sin recortar)
function faceImage(face) {
  if (!face || !face.image) return Promise.resolve(null);
  if (face.cut) return cachedProcessed(face.image, { removeBg: true, tol: face.tol || 40, maxSide: 640, trim: false });
  return cachedImage(face.image);
}
async function prepareAssets(cfg) {
  const out = { av: [], wp: [], wpB: [], ic: {}, abImg: {}, customWeapons: {} };
  await Promise.all(cfg.fighters.map(async (fc, i) => {
    const img = fc.face && fc.face.mode === 'image' ? await faceImage(fc.face) : null;
    const base = avatarSet(fc.face, fc.color, img);
    let phase2 = null;
    const P = fc.passive;
    if (P && P.type === 'phase2') {
      const pf = P.face && P.face.image ? P.face : null;
      const pimg = pf ? await faceImage(pf) : null;
      phase2 = avatarSet(pf ? Object.assign({}, pf, { mode: 'image' }) : fc.face, P.color || fc.color, pimg || img);
    }
    let sup = null; // foto distinta al transformarse (gemas o Bankai)
    if (P && (P.type === 'gems' || P.type === 'bankai') && P.face && P.face.image) { const simg = await faceImage(P.face); if (simg) sup = avatarSet(Object.assign({}, P.face, { mode: 'image' }), P.color || fc.color, simg); }
    out.av[i] = { base, phase2, sup };
    const w = fc.weapon;
    if (w && w.kind === 'image' && w.img && w.img.src) {
      const c = await cachedProcessed(w.img.src, { removeBg: !!w.img.removeBg, tol: w.img.tol || 40, global: !!w.img.global, rot: w.img.rot || 0, flip: !!w.img.flip });
      if (c) { out.customWeapons[i] = c; out.wp[i] = { c, cy: c.height / 2 }; }
    } else if (w && w.kind === 'image' && w.lib) {
      const c = await libWeaponCanvas(w.lib);
      if (c) { out.customWeapons[i] = c; out.wp[i] = { c, cy: c.height / 2 }; }
    } else if (w && w.kind && w.kind !== 'none') {
      out.wp[i] = weaponSprite(w, luminance(fc.color) > 0.75 ? '#e0444f' : fc.color);
    }
    if (P && P.type === 'bankai') { // Bankai: espada propia (o la misma) en negro con filo rojo
      const bw = P.bw; let base = out.wp[i];
      if (bw && bw.kind && bw.kind !== 'same') {
        if (bw.kind === 'image' && bw.img && bw.img.src) { const c = await cachedProcessed(bw.img.src, { removeBg: !!bw.img.removeBg, tol: bw.img.tol || 40, global: !!bw.img.global, rot: bw.img.rot || 0, flip: !!bw.img.flip }); if (c) base = { c, cy: c.height / 2 }; }
        else if (WEAPONS[bw.kind] && bw.kind !== 'none' && bw.kind !== 'image') base = weaponSprite(Object.assign({}, WEAPONS[bw.kind], bw), '#2b2b33');
      }
      if (base) out.wpB[i] = bw && bw.black === false ? base : blackWeapon(base);
    }
    for (const ab of fc.abilities || []) {
      if (ab.img && ab.img.src) { // imagen propia (PNG) de la habilidad
        const c = await cachedProcessed(ab.img.src, { removeBg: !!ab.img.removeBg, tol: ab.img.tol || 40, global: !!ab.img.global, rot: ab.img.rot || 0, flip: !!ab.img.flip, maxSide: 384 });
        if (c) out.abImg[ab.id] = { c, size: clamp(+ab.img.size || 1, 0.3, 4), spin: !!ab.img.spin };
      }
      if (ab.icon) {
        const c = await cachedProcessed(ab.icon, { removeBg: false, maxSide: 256 });
        if (c) out.ic[ab.id] = c;
      }
    }
  }));
  return out;
}

// copia del arma en negro con un filo rojo brillante (Bankai)
function blackWeapon(spr) {
  const src = spr.c, W = src.width, H = src.height;
  const sil = makeCanvas(W, H), sg = sil.getContext('2d');
  sg.drawImage(src, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = '#ff1a33'; sg.fillRect(0, 0, W, H);
  const bk = makeCanvas(W, H), bg = bk.getContext('2d');
  bg.drawImage(src, 0, 0); bg.globalCompositeOperation = 'source-atop'; bg.fillStyle = 'rgba(8,8,12,0.9)'; bg.fillRect(0, 0, W, H);
  const out = makeCanvas(W, H), g = out.getContext('2d');
  g.filter = 'blur(3px)'; g.drawImage(sil, 0, 0); g.drawImage(sil, 0, 0); g.filter = 'none';
  g.drawImage(bk, 0, 0);
  return { c: out, cy: spr.cy };
}
