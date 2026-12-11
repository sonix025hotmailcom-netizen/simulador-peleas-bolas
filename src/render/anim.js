// ===================== anim.js =====================
// Animaciones con Anime.js v5 (createTimeline, stagger, eases).
// Las líneas de tiempo del video NO corren solas (autoplay:false): en cada
// cuadro se “buscan” (seek) con el tiempo de la simulación. Así el MP4
// exportado sale idéntico a la vista previa, sin importar la velocidad del
// celular o la compu.

const ANI = (() => {
  const A = (typeof window !== 'undefined' && window.LIBS && window.LIBS.A) || null;
  const E = A ? A.eases : null;
  // respaldo mínimo por si la librería no cargara
  const fbBack = (k = 1.70158) => (t) => { const c = k + 1; return 1 + c * Math.pow(t - 1, 3) + k * Math.pow(t - 1, 2); };
  const fbElastic = (a = 1, p = 0.3) => (t) => (t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -10 * t) * Math.sin((t - p / 4) * TAU / p) + 1);
  const memo = new Map();
  const m = (key, f) => { let v = memo.get(key); if (!v) { v = f(); memo.set(key, v); } return v; };
  const ez = {
    linear: (t) => t,
    outQuad: E ? E.outQuad : (t) => 1 - (1 - t) * (1 - t),
    inQuad: E ? E.inQuad : (t) => t * t,
    outCubic: E ? E.outCubic : (t) => 1 - Math.pow(1 - t, 3),
    outExpo: E ? E.outExpo : (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t)),
    inExpo: E ? E.inExpo : (t) => (t <= 0 ? 0 : Math.pow(2, 10 * t - 10)),
    outBounce: E ? E.outBounce : (t) => t,
    outBack: (k = 1.70158) => m('ob' + k, () => (E ? E.outBack(k) : fbBack(k))),
    inBack: (k = 1.70158) => m('ib' + k, () => (E ? E.inBack(k) : (t) => t * t * ((k + 1) * t - k))),
    outElastic: (a = 1, p = 0.3) => m('oe' + a + '_' + p, () => (E ? E.outElastic(a, p) : fbElastic(a, p))),
  };
  // easing helper on a time window: 0 before t0, 1 after t0+dur
  const win = (t, t0, dur, f) => f(sat((t - t0) / dur));

  // ---------- timeline cache ----------
  const cache = new Map();
  function get(key, build) {
    let v = cache.get(key);
    if (!v) {
      try { v = build(); } catch (e) { v = null; }
      if (!v) v = { tl: null, broken: true };
      cache.set(key, v);
      if (cache.size > 80) cache.delete(cache.keys().next().value);
    }
    return v;
  }
  function tl() { return A.createTimeline({ autoplay: false }); }
  const letters = (text, init) => [...text].map((c, i) => Object.assign({ c, i, s: 1, a: 1, x: 0, y: 0, r: 0 }, init));
  const mid = (i, arr) => i - (arr.length - 1) / 2;

  // Cuenta regresiva: el número entra con rebote elástico, gira un poco y sale “hacia la cámara”.
  function count(digit) {
    return get('count:' + digit, () => {
      const st = { s: 0, a: 0, r: 0, y: 0, ring: 0, ringA: 0 };
      const t = tl();
      t.add(st, { s: { from: 2.7, to: 1, ease: ez.outElastic(1, 0.5), duration: 520 }, a: { from: 0, to: 1, ease: 'linear', duration: 80 }, r: { from: -0.32, to: 0, ease: ez.outBack(3), duration: 420 } }, 0)
        .add(st, { ring: { from: 0.2, to: 1, ease: 'outExpo', duration: 480 }, ringA: { from: 0.9, to: 0, ease: 'inQuad', duration: 480 } }, 0)
        .add(st, { s: { from: 1, to: 0.86, ease: 'inOutSine', duration: 260 } }, 520)
        .add(st, { s: { from: 0.86, to: 1.65, ease: 'inBack(2)', duration: 220 }, a: { from: 1, to: 0, ease: 'inQuad', duration: 220 } }, 780);
      return { tl: t, st };
    });
  }
  // FIGHT: letras desde el centro con stagger, estallido detrás y salida abriéndose.
  function fight(text) {
    return get('fight:' + text, () => {
      const L = letters(text, { s: 0, a: 0, y: -170 });
      const burst = { s: 0, a: 0, rot: 0 };
      const t = tl();
      t.add(burst, { s: { from: 0.2, to: 1, ease: 'outExpo', duration: 280 }, a: { from: 0, to: 1, ease: 'linear', duration: 60 }, rot: { from: -0.2, to: 0.1, ease: 'linear', duration: 1100 } }, 0)
        .add(L, {
          s: { from: 2.4, to: 1, ease: ez.outBack(1.8), duration: 300 },
          a: { from: 0, to: 1, ease: 'linear', duration: 90 },
          y: { from: -120, to: 0, ease: 'outExpo', duration: 280 },
          r: { from: (o, i) => (i % 2 ? 0.22 : -0.22), to: 0, ease: ez.outElastic(1, 0.5), duration: 420 },
        }, A.stagger(38, { from: 'center', start: 0 }))
        .add(L, {
          x: { from: 0, to: (o, i, arr) => mid(i, arr) * 52, ease: 'inQuad', duration: 330 },
          s: { from: 1, to: 1.3, ease: 'inQuad', duration: 330 },
          a: { from: 1, to: 0, ease: 'inQuad', duration: 330 },
        }, A.stagger(24, { start: 740, from: 'center' }))
        .add(burst, { s: { from: 1, to: 1.25, ease: 'inQuad', duration: 260 }, a: { from: 1, to: 0, ease: 'inQuad', duration: 260 } }, 560);
      return { tl: t, L, burst };
    });
  }
  // Carteles (muerte súbita, segunda vida): letras con resorte en ola.
  function banner(text) {
    return get('banner:' + text, () => {
      const L = letters(text, { s: 0, a: 0, y: 46 });
      const t = tl();
      t.add(L, {
        s: { from: 0, to: 1, ease: ez.outElastic(1, 0.55), duration: 700 },
        a: { from: 0, to: 1, ease: 'linear', duration: 100 },
        y: { from: 46, to: 0, ease: ez.outBack(2), duration: 420 },
      }, A.stagger(26, { start: 0 }))
        .add(L, { a: { from: 1, to: 0, ease: 'inQuad', duration: 380 }, y: { from: 0, to: -36, ease: 'inQuad', duration: 380 } }, A.stagger(14, { start: 1720 }));
      return { tl: t, L };
    });
  }
  // Ulti: franja diagonal tipo “cut-in” con la cara y el nombre del ataque.
  function ult(key, text) {
    return get('ult:' + key + ':' + text, () => {
      const band = { sy: 0, a: 1, shine: -0.3, lines: 0 };
      const av = { x: -420, s: 0.5, a: 0 };
      const L = letters(text, { s: 0, a: 0, x: 120 });
      const t = tl();
      t.add(band, { sy: { from: 0, to: 1, ease: 'outExpo', duration: 230 }, lines: { from: 0, to: 1, ease: 'linear', duration: 1300 } }, 0)
        .add(av, { x: { from: -420, to: 0, ease: ez.outBack(1.4), duration: 430 }, s: { from: 0.5, to: 1, ease: ez.outBack(2), duration: 430 }, a: { from: 0, to: 1, ease: 'linear', duration: 120 } }, 40)
        .add(L, { x: { from: 140, to: 0, ease: 'outExpo', duration: 420 }, s: { from: 0.4, to: 1, ease: ez.outBack(2.4), duration: 420 }, a: { from: 0, to: 1, ease: 'linear', duration: 100 } }, A.stagger(28, { start: 110 }))
        .add(band, { shine: { from: -0.3, to: 1.3, ease: 'inOutQuad', duration: 520 } }, 260)
        .add(band, { sy: { from: 1, to: 0, ease: 'inExpo', duration: 240 }, a: { from: 1, to: 0, ease: 'inQuad', duration: 240 } }, 1040)
        .add(av, { x: { from: 0, to: 80, ease: 'inQuad', duration: 240 } }, 1040)
        .add(L, { x: { from: 0, to: -60, ease: 'inQuad', duration: 240 } }, 1040);
      return { tl: t, band, av, L };
    });
  }
  // Ganador: letras caen con rebote (stagger) y después flotan en ola.
  function winText(text) {
    return get('win:' + text, () => {
      const L = letters(text, { s: 0, a: 0, y: -260 });
      const t = tl();
      t.add(L, {
        y: { from: -260, to: 0, ease: 'outBounce', duration: 620 },
        s: { from: 0.35, to: 1, ease: ez.outBack(2.2), duration: 420 },
        a: { from: 0, to: 1, ease: 'linear', duration: 90 },
        r: { from: (o, i) => (i % 2 ? 0.3 : -0.3), to: 0, ease: ez.outElastic(1, 0.4), duration: 700 },
      }, A.stagger(38, { start: 0 }));
      return { tl: t, L };
    });
  }
  function seek(v, ms) { if (v && v.tl) v.tl.seek(Math.max(0, ms)); return v; }
  return { ok: !!A, ez, win, count, fight, banner, ult, winText, seek };
})();
