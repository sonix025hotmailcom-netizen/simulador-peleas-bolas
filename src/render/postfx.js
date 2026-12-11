// ===================== postfx.js =====================
// Capa WebGL con PixiJS v8 + pixi-filters (sin nada 3D).
// El cuadro se sigue dibujando en Canvas2D (igual que antes) y Pixi lo usa
// como textura para agregar efectos que en Canvas2D serían carísimos:
//  · Brillo (bloom) en dos tamaños: halos de color en rayos, chispas, estelas.
//    Tema claro → el halo tiñe el fondo (blend multiply). Tema oscuro → luz (add).
//  · Ondas de choque (ShockwaveFilter) en explosiones, K.O. y transformaciones.
//  · Zoom blur (ZoomBlurFilter) y separación RGB (RGBSplitFilter) en golpes finales y ultis.
//  · “Punch” de cámara: la arena se acerca un poco en los K.O.
// Todo depende del tiempo del video (sim.vt), así el MP4 sale igual a la vista previa.

// ganancia del brillo (tema oscuro: luz que se suma; tema claro: aura de color un poco aclarada)
const PFX_GAIN = `precision highp float;
in vec2 vTextureCoord;
out vec4 finalColor;
uniform sampler2D uTexture;
uniform float uGain;
uniform float uLight;
void main(void) {
  vec4 c = texture(uTexture, vTextureCoord);
  c.rgb += (vec3(c.a) - c.rgb) * uLight;
  finalColor = min(c * uGain, vec4(1.0));
}`;

// efectos por tipo de evento (en píxeles del video de 1080 de ancho)
const PFX_TABLE = {
  // sw: [amplitud, largo de onda, velocidad, radio, brillo, duración] · zoom: [fuerza, dur] · rgb: [px, dur] · punch: [zoom, dur]
  hit:       { sw: [10, 90, 950, 210, 1.0, 0.26] },
  beam:      { sw: [14, 110, 900, 260, 1.05, 0.32] },
  shock:     { sw: [22, 150, 1250, 560, 1.05, 0.5] },
  boom:      { sw: [26, 150, 1300, 480, 1.1, 0.45], rgb: [3, 0.2], punch: [1.03, 0.35] },
  snipe:     { sw: [16, 90, 1600, 280, 1.0, 0.22], rgb: [4, 0.2] },
  zap:       { rgb: [4, 0.18] },
  ult:       { sw: [24, 170, 1000, 720, 1.1, 0.7], rgb: [7, 0.45], punch: [1.07, 1.3] },
  burst:     { sw: [28, 170, 1100, 680, 1.1, 0.7], zoom: [0.05, 0.45], rgb: [6, 0.4], punch: [1.04, 0.55] },
  transform: { sw: [28, 170, 1100, 680, 1.1, 0.7], zoom: [0.05, 0.45], rgb: [7, 0.45], punch: [1.04, 0.55] },
  ko:        { sw: [28, 160, 1500, 620, 1.1, 0.5], zoom: [0.06, 0.4], rgb: [6, 0.3], punch: [1.05, 0.6] },
  ko2:       { sw: [36, 200, 1300, 860, 1.15, 0.8], zoom: [0.1, 0.7], rgb: [9, 0.5], punch: [1.1, 1.5] },
};

class PostFX {
  static supported() {
    if (PostFX._sup != null) return PostFX._sup;
    let ok = false;
    try { const c = document.createElement('canvas'); ok = !!(window.LIBS && window.LIBS.PIXI && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { ok = false; }
    return (PostFX._sup = ok);
  }
  // source: el canvas 2D donde dibuja Renderer · out: el canvas que se ve / se graba
  static async create(source, out, opts = {}) {
    if (!PostFX.supported()) return null;
    const fx = new PostFX();
    try { await fx.init(source, out, opts); return fx; }
    catch (e) { console.warn('Efectos WebGL desactivados:', e); try { fx.destroy(); } catch (e2) {} return null; }
  }
  async init(source, out, opts) {
    const { PIXI, F } = window.LIBS;
    this.src = source; this.out = out;
    // canvas de brillo a media resolución: Renderer dibuja ahí lo que emite luz
    this.glowCanvas = makeCanvas(Math.round(source.width / 2), Math.round(source.height / 2));
    this.r = await PIXI.autoDetectRenderer({
      preference: 'webgl', canvas: out, width: source.width, height: source.height, resolution: 1, autoDensity: false,
      antialias: false, preserveDrawingBuffer: !!opts.preserve, background: 0x000000, backgroundAlpha: 1,
      powerPreference: 'high-performance', clearBeforeRender: true, hello: false,
    });
    this.source = new PIXI.CanvasSource({ resource: source });
    this.gsource = new PIXI.CanvasSource({ resource: this.glowCanvas });
    this.tex = new PIXI.Texture({ source: this.source });
    this.arenaTex = new PIXI.Texture({ source: this.source, frame: new PIXI.Rectangle(0, 0, 4, 4) });
    this.glowTex = new PIXI.Texture({ source: this.gsource, frame: new PIXI.Rectangle(0, 0, 4, 4) });
    this.stage = new PIXI.Container();
    this.root = new PIXI.Container();
    this.base = new PIXI.Sprite(this.tex);
    this.arenaSpr = new PIXI.Sprite(this.arenaTex);
    const prog = PIXI.GlProgram.from({ vertex: PIXI.defaultFilterVert, fragment: PFX_GAIN, name: 'kbs-bloom-gain' });
    const mkGain = () => new PIXI.Filter({ glProgram: prog, resources: { bloomU: { uGain: { value: 1, type: 'f32' }, uLight: { value: 0, type: 'f32' } } } });
    // brillo fino (media resolución) + brillo ancho (cuarto de resolución), ambos con KawaseBlur
    this.blooms = [
      { spr: new PIXI.Sprite(this.glowTex), gain: mkGain(), blur: new F.KawaseBlurFilter({ strength: 4, quality: 3 }), res: 0.5, str: 4, g: [0.85, 1.25] },
      { spr: new PIXI.Sprite(this.glowTex), gain: mkGain(), blur: new F.KawaseBlurFilter({ strength: 12, quality: 4 }), res: 0.25, str: 12, g: [0.6, 1.0] },
    ];
    for (const b of this.blooms) { b.gain.resolution = b.res; b.blur.resolution = b.res; b.spr.filters = [b.gain, b.blur]; b._s = -1; b._m = ''; }
    this.shocks = [0, 1, 2].map(() => new F.ShockwaveFilter({ center: { x: 0, y: 0 }, amplitude: 20, wavelength: 140, speed: 1000, brightness: 1, radius: 500, time: 0 }));
    this.zoom = new F.ZoomBlurFilter({ strength: 0, center: { x: 0, y: 0 }, innerRadius: 80, radius: -1, maxKernelSize: 24 });
    this.rgb = new F.RGBSplitFilter({ red: { x: 0, y: 0 }, green: { x: 0, y: 0 }, blue: { x: 0, y: 0 } });
    // la arena va en su propia capa: los filtros (ondas, zoom, RGB) solo la afectan a ella y el HUD queda nítido
    this.arenaLayer = new PIXI.Container();
    this.arenaLayer.addChild(this.arenaSpr, ...this.blooms.map((b) => b.spr));
    this.arenaLayer.filterArea = new PIXI.Rectangle(0, 0, 4, 4);
    this.root.addChild(this.base, this.arenaLayer);
    this.stage.addChild(this.root);
    this.w = source.width; this.h = source.height;
    this.ok = true;
  }
  resize() {
    const w = this.src.width, h = this.src.height;
    if (w === this.w && h === this.h) return;
    this.w = w; this.h = h;
    this.r.resize(w, h);
    this.glowCanvas.width = Math.round(w / 2); this.glowCanvas.height = Math.round(h / 2);
    this.source.resize(w, h); this.gsource.resize(this.glowCanvas.width, this.glowCanvas.height);
    this.tex.update();
  }
  // dibuja el cuadro final (llamar después de Renderer.draw)
  render(sim) {
    if (!this.ok) return false;
    // si cambió el tamaño (pantalla completa, girar el celu…) esta capa se rehace desde cero
    if (this.src.width !== this.w || this.src.height !== this.h) return false;
    const k = this.w / W, A = sim.arena, now = sim.vt;
    const dark = sat(sim.dark);
    this.source.update(); this.gsource.update();
    // --- eventos de pantalla activos ---
    const sws = [];
    let zoomS = 0, zx = 0, zy = 0, rgbA = 0, punch = 1, px = A.x + A.w / 2, py = A.y + A.h / 2, punchBest = 0;
    for (const e of sim.scr || []) {
      const age = now - e.vt;
      if (age < 0 || sim.set.screenFx === false) continue;
      const d = PFX_TABLE[e.type === 'ko' && e.power >= 2 ? 'ko2' : e.type];
      if (!d) continue;
      if (d.sw && age < d.sw[5]) sws.push({ e, d: d.sw, age });
      if (d.zoom && age < d.zoom[1]) { const v = d.zoom[0] * (1 - ANI.ez.outQuad(age / d.zoom[1])); if (v > zoomS) { zoomS = v; zx = e.x; zy = e.y; } }
      if (d.rgb && age < d.rgb[1]) rgbA = Math.max(rgbA, d.rgb[0] * (1 - ANI.ez.outCubic(age / d.rgb[1])));
      if (d.punch && age < d.punch[1]) {
        // entra rápido (outExpo) y vuelve suave (inOutSine)
        const T1 = Math.min(0.12, d.punch[1] * 0.3), amt = d.punch[0] - 1;
        const v = age < T1 ? amt * ANI.ez.outExpo(age / T1) : amt * (1 - ANI.ez.outCubic((age - T1) / (d.punch[1] - T1)));
        if (v > punchBest) { punchBest = v; px = e.x; py = e.y; }
      }
    }
    punch = 1 + punchBest;
    // --- cámara (punch) sobre la arena ---
    const ax = A.x * k, ay = A.y * k, aw = A.w * k, ah = A.h * k;
    const fw = aw / punch, fh = ah / punch;
    const fx = clamp(px * k - (px * k - ax) / punch, ax, ax + aw - fw), fy = clamp(py * k - (py * k - ay) / punch, ay, ay + ah - fh);
    const setFrame = (tex, x, y, w, h) => { const fr = tex.frame; if (fr.x !== x || fr.y !== y || fr.width !== w || fr.height !== h) { fr.x = x; fr.y = y; fr.width = w; fr.height = h; tex.updateUvs(); tex.update(); } };
    setFrame(this.arenaTex, fx, fy, fw, fh);
    const gk = this.glowCanvas.width / this.w;
    setFrame(this.glowTex, fx * gk, fy * gk, fw * gk, fh * gk);
    this.arenaSpr.x = ax; this.arenaSpr.y = ay; this.arenaSpr.scale.set(punch);
    for (const b of this.blooms) { b.spr.x = ax; b.spr.y = ay; b.spr.scale.set(punch / gk); }
    const fa = this.arenaLayer.filterArea; fa.x = ax; fa.y = ay; fa.width = aw; fa.height = ah;
    // --- brillo ---
    const bloomK = sim.set.bloom === false ? 0 : clamp(+sim.set.bloomAmt || 1, 0, 2);
    const mode = dark > 0.5 ? 'add' : 'normal';
    for (const b of this.blooms) {
      b.spr.visible = bloomK > 0.01;
      const u = b.gain.resources.bloomU.uniforms;
      u.uGain = (dark > 0.5 ? b.g[1] : b.g[0]) * bloomK;
      u.uLight = dark > 0.5 ? 0 : 0.22;
      const st = b.str * this.w / W;
      if (b._s !== st) { b.blur.strength = st; b._s = st; }
      if (b._m !== mode) { b.blur.blendMode = mode; b._m = mode; }
    }
    // --- filtros de toda la pantalla ---
    const list = [];
    sws.sort((a, b) => a.age - b.age);
    for (let i = 0; i < Math.min(3, sws.length); i++) {
      const { e, d, age } = sws[i], f = this.shocks[i];
      f.centerX = e.x * k - ax; f.centerY = e.y * k - ay;
      f.amplitude = d[0] * k; f.wavelength = d[1] * k; f.speed = d[2] * k; f.radius = d[3] * k; f.brightness = 1 + (d[4] - 1) * dark;
      f.time = age;
      list.push(f);
    }
    if (zoomS > 0.003) { this.zoom.strength = zoomS; this.zoom.centerX = zx * k - ax; this.zoom.centerY = zy * k - ay; this.zoom.innerRadius = 90 * k; list.push(this.zoom); }
    this.arenaLayer.filters = list.length ? list : null;
    // separación RGB en toda la pantalla (si fuera solo en la arena, dejaría rayas de color en el borde)
    if (rgbA > 0.3) { const o = rgbA * k; this.rgb.red = { x: -o, y: 0 }; this.rgb.green = { x: 0, y: o * 0.5 }; this.rgb.blue = { x: o, y: 0 }; this.root.filters = [this.rgb]; }
    else this.root.filters = null;
    this.r.render(this.stage);
    return true;
  }
  destroy() {
    this.ok = false;
    try { this.r && this.r.destroy({ removeView: false }); } catch (e) {}
  }
}
