// ===================== sim.js =====================
// Motor determinista: misma semilla = misma pelea (así el video exportado
// sale idéntico a la vista previa).

const STEP = 1 / 120;

function layoutFor(n) {
  if (n <= 2) return { mode: 'duel', arena: { x: 68, y: 395, w: 944, h: 944 } };
  return { mode: 'multi', arena: { x: 68, y: 474, w: 944, h: 944 } };
}

// ---------------- particles / fx ----------------
class FX {
  constructor(sim) { this.sim = sim; }
  get on() { return !this.sim.headless; }
  add(p) {
    if (!this.on) return null;
    const P = this.sim.parts;
    if (P.length > 1800) P.splice(0, P.length - 1700);
    p.t = 0; if (p.a == null) p.a = 1; if (p.drag == null) p.drag = 0; if (p.g == null) p.g = 0;
    P.push(p);
    return p;
  }
  r() { return this.sim.frng(); }
  sparks(x, y, color, n = 10, spd = 600, ang = null, spread = Math.PI, w = 4, life = 0.32) {
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = ang == null ? this.r() * TAU : ang + (this.r() - 0.5) * 2 * spread;
      const s = spd * (0.35 + this.r() * 0.9);
      this.add({ k: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + this.r() * 0.7), c: this.r() < 0.3 ? '#ffffff' : color, w: w * (0.6 + this.r() * 0.6), drag: 4 });
    }
  }
  streaks(x, y, color, ang, n = 14) { // the "speed line" spray seen on big hits
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = ang + (this.r() - 0.5) * 1.6;
      const s = 700 + this.r() * 900;
      this.add({ k: 'spark', x: x + (this.r() - 0.5) * 30, y: y + (this.r() - 0.5) * 30, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + this.r() * 0.25, c: this.r() < 0.25 ? lighten(color, 0.6) : color, w: 3 + this.r() * 4, drag: 5, len: 0.045 });
    }
  }
  ring(x, y, color, r0, r1, life = 0.35, w = 8, a = 0.9) {
    return this.add({ k: 'ring', x, y, vx: 0, vy: 0, s0: r0, s1: r1, life, c: color, w, a });
  }
  ripples(x, y, color, r = 40) {
    for (let i = 0; i < 3; i++) this.add({ k: 'ring', x, y, vx: 0, vy: 0, s0: r * 0.3, s1: r * (1.6 + i * 0.7), life: 0.45 + i * 0.12, c: color, w: 3, a: 0.75, delay: i * 0.05 });
  }
  flash(x, y, color, size = 120, life = 0.22) {
    return this.add({ k: 'glow', x, y, vx: 0, vy: 0, s0: size, s1: size * 1.4, life, c: color, a: 1 });
  }
  starburst(x, y, color, size = 70, life = 0.28) {
    return this.add({ k: 'star', x, y, vx: 0, vy: 0, s0: size * 0.4, s1: size, life, c: color, rot: this.r() * TAU, a: 1 });
  }
  impact(x, y, color, ang, big = false) {
    this.streaks(x, y, color, ang, big ? 18 : 10);
    this.ripples(x, y, lighten(color, 0.35), big ? 46 : 32);
    this.starburst(x, y, big ? '#fff3a8' : '#ffffff', big ? 95 : 60);
    this.flash(x, y, color, big ? 150 : 90);
  }
  smoke(x, y, color = '#9aa0a8', n = 6, size = 60, spd = 120) {
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = this.r() * TAU, s = spd * this.r();
      this.add({ k: 'puff', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, life: 0.6 + this.r() * 0.5, s0: size * (0.5 + this.r() * 0.5), s1: size * (1.3 + this.r()), c: color, a: 0.32, drag: 2 });
    }
  }
  embers(x, y, color, n = 16, spd = 500) {
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = this.r() * TAU, s = spd * (0.3 + this.r());
      this.add({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + this.r() * 0.6, s0: 5 + this.r() * 6, s1: 0, c: this.r() < 0.4 ? '#fff0a0' : color, drag: 2.5, g: 260 });
    }
  }
  shards(x, y, color, n = 10, spd = 420, size = 14) {
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = this.r() * TAU, s = spd * (0.4 + this.r());
      this.add({ k: 'shard', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + this.r() * 0.5, s0: size * (0.6 + this.r() * 0.8), s1: 0, c: this.r() < 0.3 ? lighten(color, 0.5) : color, rot: this.r() * TAU, vr: (this.r() - 0.5) * 16, drag: 2.2 });
    }
  }
  plus(x, y, color = '#3ddc84', n = 1, spread = 50) {
    for (let i = 0; i < n; i++) this.add({ k: 'plus', x: x + (this.r() - 0.5) * spread * 2, y: y + (this.r() - 0.5) * spread, vx: 0, vy: -90 - this.r() * 60, life: 0.8, s0: 16 + this.r() * 10, s1: 6, c: color });
  }
  // partículas que suelta el filo de las armas legendarias
  aura(x, y, kind, col) {
    if (!this.on) return;
    const r = () => this.r(), j = (q) => (r() - 0.5) * q;
    switch (kind) {
      case 'fire': this.add({ k: 'flame', x: x + j(10), y: y + j(10), vx: j(60), vy: -90 - r() * 120, life: 0.35 + r() * 0.3, s0: 9 + r() * 8, s1: 2, c: r() < 0.5 ? '#ffb020' : '#ff5a1a' }); break;
      case 'ice': this.add({ k: 'flake', x: x + j(12), y: y + j(12), vx: j(50), vy: 30 + r() * 50, life: 0.6 + r() * 0.4, s0: 9 + r() * 6, s1: 4, c: '#d6f6ff', rot: r() * 6, spin: j(6) }); break;
      case 'void': this.add({ k: 'wisp', x: x + j(10), y: y + j(10), vx: j(40), vy: -40 - r() * 40, life: 0.5 + r() * 0.4, s0: 6 + r() * 6, s1: 14, c: r() < 0.5 ? '#a855f7' : '#6d28d9' }); break;
      case 'petal': this.add({ k: 'petal', x: x + j(10), y: y + j(10), vx: j(90), vy: 20 + r() * 60, life: 0.7 + r() * 0.4, s0: 9, s1: 6, c: r() < 0.7 ? '#fb7185' : '#e11d48', rot: r() * 6, spin: j(8) }); break;
      case 'blood': this.add({ k: 'dot', x: x + j(10), y: y + j(10), vx: j(60), vy: -40 - r() * 60, life: 0.35 + r() * 0.3, s0: 6 + r() * 4, s1: 0, c: r() < 0.5 ? '#ef4444' : '#7f1d1d', drag: 2, g: 200 }); break;
      case 'wind': this.add({ k: 'wisp', x: x + j(10), y: y + j(10), vx: j(80), vy: j(80), life: 0.35 + r() * 0.25, s0: 5, s1: 12, c: '#ffffff', a: 0.7 }); break;
      case 'moon': this.add({ k: 'star4', x: x + j(16), y: y + j(16), vx: j(30), vy: j(30) - 15, life: 0.45 + r() * 0.3, s0: 8 + r() * 8, s1: 0, c: '#c7d2fe', rot: r() }); break;
      case 'star': this.add({ k: 'star4', x: x + j(16), y: y + j(16), vx: j(30), vy: j(30) - 15, life: 0.45 + r() * 0.3, s0: 9 + r() * 9, s1: 0, c: ['#ff5fa2', '#ffd24a', '#7cf0c4', '#5cc8ff'][Math.floor(r() * 4)], rot: r() }); break;
      default: this.add({ k: 'star4', x: x + j(16), y: y + j(16), vx: j(30), vy: j(30) - 20, life: 0.45 + r() * 0.3, s0: 8 + r() * 9, s1: 0, c: '#fff3a8', rot: r() }); // holy
    }
  }
  sparkle(x, y, color, n = 4, spread = 40) {
    for (let i = 0; i < n; i++) this.add({ k: 'star4', x: x + (this.r() - 0.5) * spread * 2, y: y + (this.r() - 0.5) * spread * 2, vx: (this.r() - 0.5) * 60, vy: (this.r() - 0.5) * 60 - 20, life: 0.5 + this.r() * 0.4, s0: 10 + this.r() * 12, s1: 0, c: color, rot: this.r() });
  }
  text(x, y, str, color) {
    this.add({ k: 'text', x: x + (this.r() - 0.5) * 30, y, vx: (this.r() - 0.5) * 40, vy: -160, life: 0.8, s0: 40, s1: 34, c: color, str: String(str), drag: 3 });
  }
  ghost(f, alpha = 0.5, life = 0.35) {
    return this.add({ k: 'ghost', x: f.x, y: f.y, vx: 0, vy: 0, life, s0: f.r, s1: f.r * 1.1, c: f.color, a: alpha, fid: f.idx });
  }
  dust(x, y, color = '#c9ced8', n = 6) {
    if (!this.on) return;
    for (let i = 0; i < n; i++) {
      const a = this.r() * TAU, s = 80 + this.r() * 160;
      this.add({ k: 'puff', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.45 + this.r() * 0.3, s0: 20, s1: 50, c: color, a: 0.35, drag: 3 });
    }
  }
}

// ---------------- fighter ----------------
class Fighter {
  constructor(sim, fc, idx) {
    this.sim = sim; this.cfg = fc; this.idx = idx;
    this.name = fc.name || ('Peleador ' + (idx + 1));
    this.baseName = this.name;
    this.color = fc.color; this.baseColor = fc.color;
    this.team = fc.team > 0 ? fc.team : 100 + idx;
    this.r = BASE_R * clamp(fc.size || 1, 0.6, 1.6);
    this.mass = Math.pow(this.r / BASE_R, 2);
    this.r0 = this.r; this.growK = 1; this.gscale = 1; this.spdK = 1; this.passFxT = 0;
    this.maxHp = Math.max(1, fc.hp | 0); this.hp = this.maxHp; this.dispHp = this.hp; this.chipHp = this.hp; this.chipDelay = 0;
    this.speed = BASE_SPEED * clamp(fc.speed || 1, 0.3, 2.5);
    this.x = 0; this.y = 0; this.vx = 0; this.vy = 0;
    this.alive = true; this.deathT = 0; this.appearT = -1;
    this.flash = 0; this.healGlow = 0; this.hitPulse = 0;
    this.sqVt = null; this.sqAng = 0; this.sqK = 0; this.hitVt = -9; this.hitAmt = 0; // solo para el dibujo
    this.st = { frozen: 0, stun: 0, shield: 0, shieldRed: 0.75, shieldHit: 0, invuln: 0, spin: 0, hidden: 0, channel: 0, slow: 0, tlock: 0 };
    this.ctrl = null; this.channelSlow = 1; this.dashing = false;
    this.target = null; this.retarget = 0; this.wanderA = sim.rng() * TAU; this.orbitDir = sim.rng() < 0.5 ? -1 : 1;
    this.trail = []; this.trailTick = 0;
    this.hitCd = new Map();
    this.dmgMul = 1; this.spdMul = 1;
    this.look = 'base'; this.gold = false; this.transformT = 0;
    this.passive = fc.passive || mkPassive('none');
    this.gems = []; this.gemTimer = 3 + sim.rng() * 2; this.phase2Used = false; this.rebirthT = 0;
    this.dealt = 0; this.taken = 0;
    this.ai = this.computeAI();
    // weapon
    const wc = fc.weapon || mkWeapon('none');
    const wd = WEAPONS[wc.kind];
    this.weapon = null;
    if (wc.kind && wc.kind !== 'none' && wd && (wc.kind !== 'image' || sim.customWeapons[idx])) {
      let thick = wd.thick || 0;
      if (wc.kind === 'image') {
        const cc = sim.customWeapons[idx];
        thick = clamp((wc.len || 2.8) * BASE_R * (cc.height / cc.width) * 0.55, 8, 46);
      }
      this.weapon = {
        kind: wc.kind, mode: wc.mode || wd.mode || 'spin', len: clamp(wc.len || wd.len || 2.8, 0.6, 6), grip: clamp(wc.grip != null ? wc.grip : (wd.grip || 0.2), 0, 0.95),
        dmg: wc.damage != null ? +wc.damage : (wd.damage || 10), spin: clamp(wc.spin || wd.spin || 2.4, 0.2, 12), thick,
        ang: -Math.PI / 2, spinDir: sim.rng() < 0.5 ? -1 : 1, prev: [], angVel: 0, lockAng: null,
        shoot: wd.shoot || 0, shootT: 1 + sim.rng(), block: !!wd.block, knock: wd.knock || 1,
        grow: wc.grow || 'none', hits: 0, growVt: -9, // estilo "weapon balls": el arma mejora con cada golpe
        dist: clamp(+wc.dist || 0, -1, 3), side: clamp(+wc.side || 0, -2, 2), tilt: clamp(+wc.tilt || 0, -90, 90) * Math.PI / 180,
        mirror: !!wc.mirror, rev: !!wc.rev, thickK: clamp(+wc.thickK || 1, 0.4, 3),
      };
      this.weapon.thick *= this.weapon.thickK;
    }
    // abilities
    this.abilities = (fc.abilities || []).filter((a) => ABILITY_TYPES[a.type]).map((a, k) => ({
      cfg: a, type: a.type, cd: 0, cdMax: Math.max(0.5, +a.cd || ABILITY_TYPES[a.type].cd), ult: !!a.ult, wait: 0, lastCast: -9, k,
    }));
    this.rot = this.abilities.filter((a) => !a.ult);
    this.rotIdx = 0;
    this.rot.forEach((ab, k) => { ab.cd = ab.cdMax * (0.3 + sim.rng() * 0.25) + k * 0.35; });
    this.hasEnergy = this.abilities.some((a) => a.ult);
    this.energy = 0; this.ultCool = 0;
    this.castLock = 0;
  }
  computeAI() {
    const a = this.cfg.ai || 'auto';
    if (a !== 'auto') return a;
    let s = 0;
    const wk = this.cfg.weapon && this.cfg.weapon.kind;
    if (wk && wk !== 'none' && !['bow', 'wand', 'staff', 'shield'].includes(wk)) s += 2;
    if (wk === 'bow' || wk === 'staff') s -= 2;
    for (const ab of this.cfg.abilities || []) s += (ABILITY_TYPES[ab.type] && ABILITY_TYPES[ab.type].melee) ? 1 : -1;
    return s > 0 ? 'agresivo' : s < 0 ? 'distancia' : 'aleatorio';
  }
  get heading() { return Math.atan2(this.vy, this.vx); }
  get spd() { return Math.hypot(this.vx, this.vy); }
  canAct() { return this.alive && this.st.frozen <= 0 && this.st.stun <= 0 && this.st.hidden <= 0 && this.rebirthT <= 0; }
  weaponDir() { return this.weapon ? (this.weapon.lockAng != null ? this.weapon.lockAng : this.weapon.ang) : this.heading; }
  weaponTip(ang) {
    const w = this.weapon;
    if (!w) return { x: this.x + Math.cos(ang) * this.r, y: this.y + Math.sin(ang) * this.r };
    const L = w.len * this.r * (1 - w.grip) * 0.92 + ((w.dist || 0) + (w.thrust || 0)) * this.r, sd = (w.side || 0) * this.r;
    return { x: this.x + Math.cos(ang) * L - Math.sin(ang) * sd, y: this.y + Math.sin(ang) * L + Math.cos(ang) * sd };
  }
  weaponSegs() {
    const w = this.weapon;
    if (!w || w.thick <= 0 || w.thrown) return [];
    const a = w.ang, c = Math.cos(a), s = Math.sin(a);
    const L = w.len * this.r, off = ((w.dist || 0) + (w.thrust || 0)) * this.r, sd = (w.side || 0) * this.r, inner = this.r * 0.65;
    const hi = (1 - w.grip) * L + off, lo = -w.grip * L + off; // el arma va de lo a hi sobre su eje
    const ox = this.x - s * sd, oy = this.y + c * sd, out = [];
    if (hi > this.r * 0.9) { const a0 = Math.max(inner, lo); out.push([ox + c * a0, oy + s * a0, ox + c * hi, oy + s * hi]); }
    if (lo < -this.r * 0.9) { const b0 = Math.min(-inner, hi); out.push([ox + c * b0, oy + s * b0, ox + c * lo, oy + s * lo]); }
    return out;
  }
  cdKey(target, src) { return target.idx + '|' + src; }
  readyHit(target, src, cd) {
    const k = this.cdKey(target, src);
    const t = this.hitCd.get(k);
    if (t != null && this.sim.t < t) return false;
    this.hitCd.set(k, this.sim.t + cd);
    return true;
  }
}

// ---------------- ability actions ----------------
function abColor(f, a) { return f.gold ? f.color : ((a.cfg && a.cfg.color) || f.color); }
function angTo(a, b) { return Math.atan2(b.y - a.y, b.x - a.x); }
function dist(a, b) { return Math.hypot(b.x - a.x, b.y - a.y); }

class Act {
  constructor(sim, f, a) { this.sim = sim; this.f = f; this.a = a; this.t = 0; this.layer = 2; this.col = abColor(f, a); this.cfg = a.cfg; }
  end() { if (this.f.ctrl === this) this.f.ctrl = null; this.f.channelSlow = 1; if (this.f.weapon) this.f.weapon.lockAng = null; return false; }
}
