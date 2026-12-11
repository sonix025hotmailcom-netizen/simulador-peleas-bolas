// ===================== Simulación: el motor de la pelea (turnos, daño, IA, colisiones) =====================
class GemBurst { // the gems orbit the fighter and then explode into the transformation
  constructor(sim, f) { this.sim = sim; this.f = f; this.t = 0; this.layer = 2; this.cols = f.gems.slice(); }
  update(dt) { this.t += dt; return this.t < 1.1; }
  draw(ctx, R) {
    const f = this.f, p = sat(this.t / 1.1);
    const Rr = f.r * (2.4 - 1.4 * easeInCubic(p));
    this.cols.forEach((c, k) => {
      const a = this.t * 7 + k * TAU / this.cols.length;
      const x = f.x + Math.cos(a) * Rr, y = f.y + Math.sin(a) * Rr;
      ctx.save(); ctx.globalAlpha = 1 - easeInCubic(p) * 0.6;
      R.glow(x, y, c, 50, 0.9);
      R.gem(ctx, x, y, 22, c);
      ctx.restore();
    });
  }
}

// ---------------- simulation ----------------
class Sim {
  constructor(cfg, seed, opts = {}) {
    this.cfg = cfg; this.set = cfg.settings; this.ultRate = { pocas: 0.6, normal: 1, muchas: 1.8 }[cfg.settings.ultRate] || 1;
    this.headless = !!opts.headless;
    this.customWeapons = opts.customWeapons || {};
    this.seed = seed >>> 0;
    this.rng = mulberry32(this.seed);
    this.frng = mulberry32((this.seed ^ 0x9e3779b9) >>> 0);
    const n = cfg.fighters.length;
    this.layout = layoutFor(n);
    this.arena = this.layout.arena;
    this.t = 0; this.vt = 0; this.acc = 0;
    this.phase = 'intro'; this.phaseT = 0; this.fightT = 0;
    this.fx = new FX(this);
    this.parts = []; this.ents = []; this.decals = []; this.pickups = [];
    this.events = []; this.lastEmit = Object.create(null);
    this.scr = []; // efectos de pantalla (WebGL): solo visuales, no tocan la pelea
    this.shake = 0; this.shakeX = 0; this.shakeY = 0;
    this.hitStop = 0; this.timeScale = 1; this.slowT = 0;
    this.flash = 0; this.flashCol = '#ffffff';
    this.darkBase = this.set.theme === 'dark' ? 1 : 0; this.dark = this.darkBase; this.darkOwner = null;
    this.count = 0; this.countT = 0; this.fightTextT = -1;
    this.winner = null; this.winTeam = null; this.winT = -1; this.ended = false; this.endT = 0;
    this.sd = false; this.sdT = 0; this.dmgScale = 1; this.bannerT = -1; this.banner = '';
    this.ultBanner = null;
    this.nextPickup = (this.set.pickupEvery || 16) * 0.8;
    this.fighters = cfg.fighters.map((fc, i) => new Fighter(this, fc, i));
    this.place();
    this.introEnd = 0.3 + n * 0.28 + 0.45;
  }
  place() {
    const A = this.arena, n = this.fighters.length, cx = A.x + A.w / 2, cy = A.y + A.h / 2;
    this.fighters.forEach((f, i) => {
      if (n === 2) { f.x = A.x + A.w * (i === 0 ? 0.2 : 0.8); f.y = cy; }
      else { const a = -Math.PI / 2 + i * TAU / n; f.x = cx + Math.cos(a) * A.w * 0.34; f.y = cy + Math.sin(a) * A.h * 0.34; }
      if (f.weapon) {
        const other = this.fighters[n === 2 ? 1 - i : (i + 1) % n];
        f.weapon.ang = f.weapon.mode === 'aim' ? Math.atan2((other ? other.y : cy) - f.y, (other ? other.x : cx) - f.x) : -Math.PI / 2;
        if (f.weapon.kind === 'staff') f.weapon.ang = -Math.PI / 2;
      }
      f.appearT = 0.3 + i * 0.28;
    });
  }
  // ---------- helpers ----------
  isEnemy(a, b) { return a !== b && a.team !== b.team; }
  enemiesOf(f) { return this.fighters.filter((e) => e.alive && this.isEnemy(e, f)); }
  nearestEnemy(f, x, y) {
    let best = null, bd = 1e18;
    for (const e of this.fighters) {
      if (!e.alive || !this.isEnemy(e, f) || e.st.hidden > 0) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  sfx(type, vol = 1, p) {
    const last = this.lastEmit[type];
    if (last != null && this.vt - last < 0.045) return;
    this.lastEmit[type] = this.vt;
    this.events.push({ t: this.vt, type, vol, p });
  }
  shakeIt(a) { if (this.set.shake !== false) this.shake = Math.max(this.shake, a); }
  // efectos de pantalla para la capa WebGL (ondas de choque, zoom, RGB). No usan el azar de la pelea.
  screenFx(type, x, y, power = 1, col, fid, ang) {
    if (this.headless) return;
    this.scr.push({ type, x, y, power, col: col || '#ffffff', vt: this.vt, fid, ang });
    if (this.scr.length > 64) this.scr.shift();
  }
  // aplastar/estirar la bola al chocar (solo dibujo)
  squash(f, ang, k) {
    if (this.headless || this.set.squash === false) return;
    const age = this.vt - (f.sqVt == null ? -9 : f.sqVt);
    const rem = age < 0.5 ? f.sqK * (1 - age / 0.5) : 0;
    if (k > rem) { f.sqVt = this.vt; f.sqAng = ang; f.sqK = Math.min(0.26, k); }
  }
  stop(t) { if (this.set.hitStop !== false) this.hitStop = Math.max(this.hitStop, t); }
  flashIt(a, col) { this.flash = Math.max(this.flash, a); this.flashCol = col || '#ffffff'; }
  decal(x, y, r, life) { if (!this.headless) this.decals.push({ x, y, r, life, t: 0 }); }
  knock(e, nx, ny, force) {
    if (!e.alive || e.st.frozen > 0 || (e.gold && e.passive && e.passive.type === 'gems')) return;
    e.vx += nx * force / e.mass; e.vy += ny * force / e.mass;
    const sp = Math.hypot(e.vx, e.vy);
    if (sp > 2600) { e.vx *= 2600 / sp; e.vy *= 2600 / sp; }
  }
  // pasivas estilo "weapon balls": cada golpe lo hace más grande o más rápido
  passiveHit(f) {
    const grow = f.passive.type === 'grow';
    if (grow) { if (f.growK >= 1.7) return; f.growK = Math.min(1.7, f.growK + 0.025); this.setR(f); }
    else { if (f.spdK >= 2) return; f.spdK = Math.min(2, f.spdK + 0.035); }
    if (this.t >= f.passFxT) { f.passFxT = this.t + 0.5; this.fx.text(f.x, f.y - f.r - 16, grow ? '+tamaño' : '+velocidad', luminance(f.color) > 0.68 ? darken(f.color, 0.5) : f.color); }
  }
  setR(f) { f.r = f.r0 * f.growK * f.gscale * (f.shrinkK || 1); f.mass = Math.pow(f.r / BASE_R, 2); }
  heal(f, amt, quiet) {
    if (!f.alive || amt <= 0) return;
    f.hp = Math.min(f.maxHp, f.hp + amt);
    f.healGlow = Math.max(f.healGlow, 0.25);
  }
  damage(target, amount, src, opt = {}) {
    if (!target.alive || this.phase !== 'fight' && this.phase !== 'ko') return 0;
    if (target.st.invuln > 0 || target.rebirthT > 0) return 0;
    if (target.gold && target.passive && target.passive.type === 'gems') {
      if (!opt.quiet) this.fx.sparkle(target.x, target.y, '#fff3a8', 2, target.r);
      return 0;
    }
    let a = amount * this.dmgScale;
    if (src) {
      a *= src.dmgMul;
      if (src.passive && src.passive.type === 'rage') a *= 1 + (clamp(+src.passive.bonus || 80, 0, 500) / 100) * (1 - src.hp / src.maxHp);
    }
    if (target.st.shield > 0) { a *= 1 - target.st.shieldRed; target.st.shieldHit = 0.25; }
    if (a <= 0) return 0;
    if (this.stats) {
      const e = this.curEnt;
      const tag = (src ? src.name : '?') + ':' + (opt.tag || (e ? (e.a ? e.a.type : (e.style || e.constructor.name)) : (opt.melee ? 'cuerpo/arma' : 'otro')));
      this.stats[tag] = (this.stats[tag] || 0) + a;
    }
    target.hp -= a;
    target.flash = 0.16; target.chipDelay = 0.5; target.hitPulse = 0.12;
    if (!this.headless) {
      target.hitVt = this.vt; target.hitAmt = a;
      if (src && src !== target && a >= 6) this.squash(target, Math.atan2(target.y - src.y, target.x - src.x), clamp(a / 160, 0.07, 0.22));
    }
    target.taken += a;
    if (src && src !== target) {
      src.dealt += a;
      const ce = this.curEnt, byUlt = ce && ((ce.a && ce.a.ult) || ce.fromUlt);
      if (src.hasEnergy && !byUlt && src.ultCool <= 0) src.energy = Math.min(1, src.energy + a / 700 * this.ultRate);
      if (src.passive && (src.passive.type === 'grow' || src.passive.type === 'speedup') && !opt.quiet && a >= 2 && src.alive) this.passiveHit(src);
      if (src.passive && src.passive.type === 'vampire') this.heal(src, a * clamp(+src.passive.pct || 20, 0, 200) / 100, true);
      if (opt.melee && !opt.noThorns && target.passive && target.passive.type === 'thorns') {
        this.damage(src, a * clamp(+target.passive.pct || 30, 0, 300) / 100, target, { noThorns: true, quiet: true });
        this.fx.sparks(src.x, src.y, target.color, 4, 300);
      }
    }
    if (target.hasEnergy && target.ultCool <= 0) target.energy = Math.min(1, target.energy + a / 1000 * this.ultRate);
    if (this.set.damageNumbers && !opt.quiet && a >= 1) this.fx.text(target.x, target.y - target.r - 10, Math.round(a), '#ff3b4f');
    if (target.hp <= 0) { target.hp = 0; this.kill(target, src); }
    return a;
  }
  kill(f, src) {
    const P = f.passive;
    if (P && P.type === 'phase2' && !f.phase2Used) {
      f.phase2Used = true;
      f.rebirthT = 1.2; f.st.invuln = 1.7; f.hp = 0;
      f.ctrl = null; f.st.channel = 0; f.st.spin = 0; f.dashing = false; f.vx *= 0.2; f.vy *= 0.2;
      this.fx.shards(f.x, f.y, f.color, 18, 520, 18); this.fx.flash(f.x, f.y, '#ffffff', 260, 0.4);
      this.sfx('transform', 1); this.stop(0.35); this.shakeIt(14); this.screenFx('transform', f.x, f.y, 1, f.passive.color || f.color);
      return;
    }
    f.alive = false; f.deathT = 0; f.ctrl = null; f.dashing = false;
    this.fx.shards(f.x, f.y, f.color, 22, 600, 16); this.fx.ring(f.x, f.y, f.color, f.r, f.r * 3, 0.5, 10);
    this.fx.flash(f.x, f.y, '#ffffff', 220, 0.3); this.fx.smoke(f.x, f.y, '#a3a8b0', 6, 60, 160);
    this.sfx('ko', 1); this.shakeIt(18);
    if (this.darkOwner === f) this.darkOwner = null;
    const teams = new Set(this.fighters.filter((x) => x.alive).map((x) => x.team));
    this.screenFx('ko', f.x, f.y, teams.size <= 1 ? 2 : 1, f.color);
    if (teams.size <= 1) this.startWin(teams.size ? [...teams][0] : null);
    else this.stop(0.12);
  }
  startWin(team) {
    if (this.phase === 'ko' || this.phase === 'win') return;
    this.phase = 'ko'; this.phaseT = 0;
    this.winTeam = team;
    const al = this.fighters.filter((x) => x.alive && x.team === team);
    this.winners = al;
    this.winner = al[0] || null;
    this.slowT = 1.1; this.stop(0.18);
  }
  rebirth(f) {
    const P = f.passive;
    f.name = P.name || (f.baseName + ' ★');
    f.maxHp = Math.max(1, P.hp | 0 || 700); f.hp = f.maxHp; f.dispHp = 0; f.chipHp = 0;
    if (P.color) f.color = P.color;
    f.look = 'phase2'; f.dmgMul *= 1.3; f.spdMul *= 1.1;
    if (P.dark) { this.darkOwner = f; }
    this.fx.ring(f.x, f.y, f.color, f.r, f.r * 5, 0.6, 14); this.fx.sparks(f.x, f.y, f.color, 24, 900);
    this.fx.flash(f.x, f.y, f.color, 300, 0.5); this.shakeIt(12); this.screenFx('burst', f.x, f.y, 1, f.color);
    this.bannerT = 0; this.banner = f.name;
  }
  transform(f) {
    const P = f.passive;
    f.transformT = clamp(+P.dur || 12, 2, 60);
    f.gold = true; f.color = P.color || '#ffc21a';
    f.name = P.name || f.baseName;
    f.dmgMul *= 1.5; f.spdMul *= 1.3;
    this.ents.push(new GemBurst(this, f));
    this.fx.flash(f.x, f.y, f.color, 300, 0.5); this.fx.ring(f.x, f.y, f.color, f.r, f.r * 4, 0.6, 12);
    this.fx.sparkle(f.x, f.y, '#fff3a8', 14, f.r * 2);
    this.sfx('transform', 1); this.shakeIt(8); this.screenFx('transform', f.x, f.y, 1, f.color);
    this.bannerT = 0; this.banner = f.name; this.stop(0.2); this.flashIt(0.35, '#fff6c8');
  }
  bankai(f) { // transformación para siempre: arma negra, más rápido y más fuerte
    const P = f.passive;
    f.bankai = true; f.spdMul *= 1.35; f.dmgMul *= 1.25; f.wpnFast = 1.8;
    if (P.color) f.color = P.color;
    f.name = P.name || (f.baseName + ' Bankai');
    if (f.weapon) f.weapon.auraK = 'void';
    const bw = P.bw; // espada propia del Bankai (por ejemplo, katana negra y ligera)
    if (f.weapon && bw && bw.kind && bw.kind !== 'same') {
      const w = f.weapon, wd = WEAPONS[bw.kind] || {};
      w.len = clamp(+bw.len || wd.len || w.len, 0.6, 6); w.grip = clamp(bw.grip != null ? +bw.grip : (wd.grip != null ? wd.grip : w.grip), 0, 0.95);
      w.dist = clamp(+bw.dist || 0, -1, 3); w.side = clamp(+bw.side || 0, -2, 2); w.tilt = clamp(+bw.tilt || 0, -90, 90) * Math.PI / 180;
      w.mirror = !!bw.mirror; w.rev = !!bw.rev; w.thickK = clamp(+bw.thickK || 1, 0.4, 3);
      w.thick = (bw.kind === 'image' ? 16 : (wd.thick || 12)) * w.thickK;
      if (wd.spin) w.spin = Math.max(w.spin, wd.spin);
    }
    this.fx.flash(f.x, f.y, '#e0102a', 340, 0.55); this.fx.ring(f.x, f.y, '#e0102a', f.r, f.r * 6, 0.7, 16); this.fx.ring(f.x, f.y, '#000000', f.r, f.r * 4.5, 0.6, 22);
    this.fx.sparks(f.x, f.y, '#e0102a', 30, 1000); this.fx.smoke(f.x, f.y, '#111111', 10, 90, 260);
    this.sfx('transform', 1); this.shakeIt(14);
    this.bannerT = 0; this.banner = f.name; this.stop(0.25); this.flashIt(0.45, '#000000');
    for (const e of this.enemiesOf(f)) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < f.r * 7) { this.knock(e, (e.x - f.x) / (d || 1), (e.y - f.y) / (d || 1), 900); this.damage(e, 12, f, { quiet: true, tag: 'bankai' }); } }
    if (this.fx.on) for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; this.fx.sparks(f.x, f.y, k % 2 ? '#111116' : '#e0102a', 1, 900 + (k % 3) * 200, a, 0.05, 7, 0.6); }
  }
  untransform(f) {
    f.gold = false; f.color = f.baseColor; f.name = f.look === 'phase2' ? f.name : f.baseName;
    f.dmgMul /= 1.5; f.spdMul /= 1.3; f.gems = []; f.gemTimer = 4;
    this.fx.sparkle(f.x, f.y, '#fff3a8', 8, f.r);
  }
  cast(f, ab) {
    const T = ab.type, s = this, a = ab;
    let act = null;
    switch (T) {
      case 'dash': act = new DashAct(s, f, a); break;
      case 'beam': act = new BeamAct(s, f, a); break;
      case 'projectiles': {
        const st = a.cfg.style || 'orb';
        act = new EmitterAct(s, f, a, { n: clamp(a.cfg.count | 0 || 5, 1, 20), dmg: +a.cfg.dmg || 20, style: st, col: abColor(f, a), speed: st === 'bubble' ? 600 : st === 'spear' ? 1150 : st === 'windkick' ? 820 : 950, spread: st === 'spear' ? 0.25 : st === 'windkick' ? 0.7 : 0.55, every: st === 'spear' ? 0.12 : st === 'windkick' ? 0.13 : 0.08, homing: st === 'crescent' ? 1.6 : st === 'windkick' ? 1.1 : 0, life: st === 'windkick' ? 2.6 : undefined, sound: st === 'crescent' || st === 'windkick' ? 'whoosh' : 'shoot', bullet: a.cfg.bullet,
          ...(st === 'windkick' ? { every: 0.4, spread: 0.35, selfSlow: true } : {}) });
        break;
      }
      case 'arrows': act = new ArrowStorm(s, f, a); break;
      case 'slash': act = new SlashAct(s, f, a); break;
      case 'spin': act = new SpinAct(s, f, a); break;
      case 'shockwave': act = new ShockAct(s, f, a); break;
      case 'meteor': act = new MeteorAct(s, f, a); break;
      case 'shield': act = new ShieldAct(s, f, a); break;
      case 'heal': act = new HealAct(s, f, a); break;
      case 'freeze': {
        const fr = clamp(+a.cfg.dur || 1.4, 0.2, 5);
        act = new EmitterAct(s, f, a, { n: 1, dmg: +a.cfg.dmg || 40, style: 'ice', col: abColor(f, a), speed: 980, homing: 1.2, sound: 'freeze',
          onHit: (e) => { if (e.alive) { e.st.frozen = Math.max(e.st.frozen, fr); e.vx = 0; e.vy = 0; s.fx.shards(e.x, e.y, '#bff3ff', 12, 380, 12); s.fx.ring(e.x, e.y, '#9fe8ff', e.r, e.r * 2.2, 0.35, 6); s.sfx('freeze', 0.9); } } });
        break;
      }
      case 'blink': act = new BlinkAct(s, f, a); break;
      case 'lightning': act = new LightningAct(s, f, a); break;
      case 'cone': act = new ConeAct(s, f, a); break;
      case 'sniper': act = new SniperAct(s, f, a); break;
      case 'orbit': act = new OrbitAct(s, f, a); break;
      case 'drain': act = new DrainAct(s, f, a); break;
      case 'clones': act = new ClonesAct(s, f, a); break;
      case 'zone': act = new ZoneAct(s, f, a); break;
      case 'tornado': act = new TornadoAct(s, f, a); break;
      case 'blackhole': act = new BlackHoleAct(s, f, a); break;
      case 'dragon': act = new DragonAct(s, f, a); break;
      case 'poison': act = new PoisonAct(s, f, a); break;
      case 'swordrain': act = new SwordRainAct(s, f, a); break;
      case 'holy': act = new HolyAct(s, f, a); break;
      case 'boomerang': act = new BoomerangAct(s, f, a); break;
      case 'hook': act = new HookAct(s, f, a); break;
      case 'mines': act = new MinesAct(s, f, a); break;
      case 'timestop': act = new TimeStopAct(s, f, a); break;
      case 'ricochet': act = new RicochetAct(s, f, a); break;
      case 'swap': act = new SwapAct(s, f, a); break;
      case 'giant': act = new GiantAct(s, f, a); break;
      case 'gravity': act = new GravityAct(s, f, a); break;
      case 'homing': act = new HomingAct(s, f, a); break;
      case 'whirl': act = new WhirlAct(s, f, a); break;
      case 'stormbeam': act = new StormBeamAct(s, f, a); break;
      case 'getsuga': act = new GetsugaAct(s, f, a, 1); break;
      case 'mugetsu': act = new GetsugaAct(s, f, a, 2.6); break;
      case 'shunpo': act = new ShunpoAct(s, f, a); break;
      case 'airkicks': act = new AirKicksAct(s, f, a); break;
      case 'mimic': act = new MimicAct(s, f, a); break;
      case 'boltgun':
        act = new EmitterAct(s, f, a, { n: clamp(a.cfg.count | 0 || 6, 1, 20), dmg: +a.cfg.dmg || 6, style: 'bolt', col: abColor(f, a), speed: 1750, spread: 0.3, every: 0.07, sound: 'zap' });
        break;
      case 'spindash': act = new SpinDashAct(s, f, a); break;
      case 'loop': act = new LoopAct(s, f, a); break;
      case 'rush': act = new RushAct(s, f, a); break;
      case 'throwweapon': act = new ThrowWeaponAct(s, f, a); break;
      case 'crazy': act = new CrazyAct(s, f, a); break;
      case 'spikewalls': act = new SpikeWallsAct(s, f, a); break;
      case 'shrink': act = new ShrinkAct(s, f, a); break;
      case 'stickybomb': {
        const dmg = +a.cfg.dmg || 55, col = abColor(f, a);
        act = new EmitterAct(s, f, a, { n: 1, dmg: 3, style: 'orb', col: '#3b3f4b', speed: 900, homing: 2.2, bounces: 2, life: 3, sound: 'shoot',
          onHit: (e) => { if (e.alive && !s.ents.some((q) => q instanceof StickyBomb && q.e === e)) s.ents.push(new StickyBomb(s, f, e, dmg, col)); } });
        break;
      }
      case 'bubble': {
        const dur = clamp(+a.cfg.dur || 2, 0.5, 5), pop = +a.cfg.dmg || 35, col = abColor(f, a);
        act = new EmitterAct(s, f, a, { n: 1, dmg: 4, style: 'bubble', size: 1.6, col, speed: 640, homing: 1.5, bounces: 3, life: 4, sound: 'shoot',
          onHit: (e) => { if (e.alive && !s.ents.some((q) => q instanceof BubbleTrap && q.e === e)) s.ents.push(new BubbleTrap(s, f, e, dur, pop, col)); } });
        break;
      }
      case 'shuriken':
        act = new EmitterAct(s, f, a, { n: clamp(a.cfg.count | 0 || 3, 1, 12), dmg: +a.cfg.dmg || 9, style: 'shuriken', col: abColor(f, a), speed: 1050, spread: 1.3, every: 0.07, bounces: 3, life: 4.2, bullet: a.cfg.bullet, sound: 'whoosh' });
        break;
    }
    if (act) s.ents.push(act);
    a.lastCast = s.t;
    if (a.ult) {
      if (this.set.ultBanner !== false) this.ultBanner = { t: 0, text: (a.cfg.name || ABILITY_TYPES[T].label), col: abColor(f, a), who: f.name, fid: f.idx, key: f.idx + ':' + a.k + ':' + Math.round(s.t * 1000) };
      s.flashIt(0.12, abColor(f, a)); s.shakeIt(6); s.screenFx('ult', f.x, f.y, 1, abColor(f, a), f.idx); s.stop(0.22);
    }
  }
  canCast(f, ab) {
    const tg = f.target;
    if (!tg || !tg.alive) return false;
    const d = dist(f, tg);
    switch (ab.type) {
      case 'slash': return d < 360;
      case 'cone': return d < 560;
      case 'drain': return d < 620;
      case 'heal': return f.hp < f.maxHp * 0.85;
      case 'shield': return f.st.shield <= 0 && (d < 560 || f.hp < f.maxHp * 0.9);
      case 'spin': return d < 700;
      case 'shockwave': return d < 420;
      case 'hook': return d < 820 && d > 180;
      case 'swap': return d > 220;
      case 'giant': return d < 700;
      case 'throwweapon': return !!(f.weapon && f.weapon.thick > 0 && !f.weapon.thrown) && d < 900;
      case 'shrink': return d < 900;
      case 'homing': return d < 1100;
      case 'whirl': return d < 700;
      case 'airkicks': return d < 750;
      case 'stormbeam': return d < 1100;
      case 'getsuga': case 'mugetsu': return d < 1200;
      case 'shunpo': return d < 900;
      case 'loop': return d < 650;
      case 'rush': return d < 900;
      case 'timestop': return d < 900;
      default: return true;
    }
  }
  // ---------- per fighter ----------
  updateFighter(f, dt) {
    const s = this;
    if (!f.alive) { f.deathT += dt; return; }
    const st = f.st;
    if (f.ballT > 0) f.ballT -= dt;
    if (f.airT > 0 && !f.selfAir) { f.airT -= dt; st.stun = Math.max(st.stun, 0.05); f.vx *= Math.exp(-3 * dt); f.vy *= Math.exp(-3 * dt); }
    if (f.gold && !s.headless && s.fx.on && f.alive) { f.gAuraT = (f.gAuraT || 0) - dt; if (f.gAuraT <= 0) { f.gAuraT = 0.04; s.fx.aura(f.x + (s.frng() - 0.5) * f.r * 2.2, f.y + (s.frng() - 0.5) * f.r * 2.2, 'holy', f.color); } }
    for (const k of ['frozen', 'stun', 'shield', 'shieldHit', 'invuln', 'spin', 'hidden', 'channel', 'slow', 'tlock']) if (st[k] > 0) st[k] = Math.max(0, st[k] - dt);
    if (f.flash > 0) f.flash -= dt;
    if (f.healGlow > 0) f.healGlow -= dt;
    if (f.hitPulse > 0) f.hitPulse -= dt;
    if (f.rebirthT > 0) { f.rebirthT -= dt; f.vx *= Math.exp(-6 * dt); f.vy *= Math.exp(-6 * dt); if (f.rebirthT <= 0) s.rebirth(f); return; }
    if (f._wasFrozen && st.frozen <= 0 && !f._tl) { s.fx.shards(f.x, f.y, '#c9f4ff', 12, 380, 12); s.sfx('ice_break', 0.7); }
    f._wasFrozen = st.frozen > 0; f._tl = st.tlock > 0;

    // passives
    const P = f.passive;
    if (P && s.phase === 'fight') {
      if (P.type === 'regen' && f.hp < f.maxHp) { s.heal(f, clamp(+P.amount || 4, 0, 200) * dt, true); if (s.fx.on && s.frng() < dt * 1.2) s.fx.plus(f.x, f.y, '#3ddc84', 1, f.r * 0.7); }
      if (P.type === 'bankai') {
        if (f.bankaiT > 0) { // cargando la transformación: quieto y sin recibir daño
          f.bankaiT -= dt; f.vx *= Math.exp(-12 * dt); f.vy *= Math.exp(-12 * dt);
          if (f.bankaiT <= 0) s.bankai(f);
        } else if (!f.bankai && f.hp <= f.maxHp * clamp(+P.pct || 50, 5, 95) / 100) {
          f.bankaiT = 1.15; f.st.invuln = Math.max(f.st.invuln, 1.3); f.st.channel = Math.max(f.st.channel, 1.2);
          s.ents.push(new BankaiFx(s, f, 1.15)); s.sfx('charge', 1); s.shakeIt(5);
          s.bannerT = 0; s.banner = 'BANKAI';
          for (const e of s.enemiesOf(f)) { const d = Math.hypot(e.x - f.x, e.y - f.y); if (d < f.r * 5) s.knock(e, (e.x - f.x) / (d || 1), (e.y - f.y) / (d || 1), 520); }
        }
        else if (f.bankai && s.fx.on && s.frng() < dt * 14) s.fx.aura(f.x + (s.frng() - 0.5) * f.r * 2, f.y + (s.frng() - 0.5) * f.r * 2, 'void', '#e0102a');
      }
      if (P.type === 'gems') {
        if (f.gold) { const q = f.st; q.stun = 0; q.frozen = 0; q.slow = 0; q.tlock = 0; if (!f.selfAir) f.airT = 0; } // Super: intocable
        if (f.gold) { f.transformT -= dt; if (s.fx.on && s.frng() < dt * 12) s.fx.sparkle(f.x, f.y, '#fff3a8', 1, f.r); if (f.transformT <= 0) s.untransform(f); }
        else {
          const cnt = clamp(P.count | 0 || 7, 1, 7);
          f.gemTimer -= dt;
          if (f.gems.length < cnt && f.gemTimer <= 0 && !s.pickups.some((p) => p.kind === 'gem' && p.owner === f)) {
            const A = s.arena;
            s.pickups.push({ kind: 'gem', owner: f, color: GEM_COLORS[f.gems.length % 7], x: A.x + 110 + s.rng() * (A.w - 220), y: A.y + 110 + s.rng() * (A.h - 220), t: 0, life: 16 });
          }
        }
      }
    }
    // energy
    if (f.ultCool > 0) f.ultCool -= dt;
    else if (f.hasEnergy && s.phase === 'fight') f.energy = Math.min(1, f.energy + dt / 70 * s.ultRate);

    // target
    f.retarget -= dt;
    if (f.retarget <= 0 || !f.target || !f.target.alive) { f.target = s.nearestEnemy(f, f.x, f.y); f.retarget = 0.4; }

    // abilities
    if (s.phase === 'fight') {
      for (const ab of f.abilities) if (!ab.ult && ab.cd > 0) ab.cd = Math.max(0, ab.cd - dt);
      f.castLock = Math.max(0, f.castLock - dt);
      if (f.canAct() && st.channel <= 0 && f.castLock <= 0 && f.target && !f.ctrl) {
        let done = false;
        for (const ab of f.abilities) {
          if (ab.ult && f.energy >= 1 && s.canCast(f, ab)) { s.cast(f, ab); f.energy = 0; f.ultCool = 8; f.castLock = 0.7; done = true; if (s.stats) s.stats['#ulti:' + f.name] = (s.stats['#ulti:' + f.name] || 0) + 1; break; }
        }
        if (!done && f.rot.length) {
          const ab = f.rot[f.rotIdx % f.rot.length];
          if (ab.cd <= 0) {
            if (s.canCast(f, ab)) { s.cast(f, ab); ab.cd = ab.cdMax; ab.wait = 0; f.rotIdx = (f.rotIdx + 1) % f.rot.length; f.castLock = 0.55; }
            else { ab.wait += dt; if (ab.wait > 1.4) { ab.wait = 0; ab.cd = ab.cdMax * 0.4; f.rotIdx = (f.rotIdx + 1) % f.rot.length; } }
          }
        }
      }
    }

    // movement
    if (st.frozen > 0) { f.vx = 0; f.vy = 0; }
    else if (st.hidden > 0) { /* invisible */ }
    else if (f.ctrl && f.ctrl.moveOverride) { /* the action moves it */ }
    else if (s.phase === 'fight' || s.phase === 'ko' || s.phase === 'win') {
      let mul = f.spdMul * f.spdK * (st.slow > 0 ? 0.5 : 1) * (st.spin > 0 ? 1.7 : 1) * f.channelSlow * (st.stun > 0 ? 0.3 : 1);
      if (s.phase === 'win') mul *= Math.max(0, 1 - s.phaseT * 0.7);
      const s0 = f.speed * mul;
      let h = f.heading;
      if (f.spd < 1) h = s.rng() * TAU;
      f.wanderA += (s.rng() - 0.5) * dt * 5;
      const style = st.spin > 0 ? 'agresivo' : f.ai;
      const tg = f.target;
      const gem = !f.gold && f.passive && f.passive.type === 'gems' && st.spin <= 0 ? s.pickups.find((p) => p.kind === 'gem' && p.owner === f && !p.taken) : null;
      if (tg && tg.alive && st.stun <= 0 && s.phase === 'fight') {
        const base = Math.atan2(tg.y - f.y, tg.x - f.x), d = dist(f, tg);
        let desired = null, rate = 0;
        if (style === 'agresivo') { desired = base; rate = 1.15; }
        else if (style === 'distancia') { desired = d < 330 ? base + Math.PI - f.orbitDir * 0.5 : d > 620 ? base : base + f.orbitDir * Math.PI / 2; rate = 1.35; }
        if (st.spin > 0) rate = 4.2;
        if (gem && (f.gemSeek = (f.gemSeek || 0) + dt) % 6 < 3.5) { desired = Math.atan2(gem.y - f.y, gem.x - f.x); rate = 1.6; }
        if (desired != null) h = turnToward(h, desired + Math.sin(f.wanderA) * 0.55, rate * dt);
        else h += Math.sin(f.wanderA) * 0.5 * dt;
      } else h += Math.sin(f.wanderA) * 0.4 * dt;
      let sp = f.spd;
      sp = sp > s0 ? s0 + (sp - s0) * Math.exp(-2.4 * dt) : s0 + (sp - s0) * Math.exp(-4 * dt);
      f.vx = Math.cos(h) * sp; f.vy = Math.sin(h) * sp;
    }

    // weapon
    const w = f.weapon;
    if (w) {
      const prev = w.ang;
      if (w.lockAng != null) w.ang = turnToward(w.ang, w.lockAng, 14 * dt);
      else if (s.phase !== 'fight' && s.phase !== 'ko') { /* still */ }
      else if (st.frozen > 0) { /* congelado: el arma no se mueve */ }
      else if (w.mode === 'spin') w.ang += w.spinDir * w.spin * dt * (st.spin > 0 ? 4.5 : 1) * (f.gold ? 1.4 : 1);
      else if (w.mode === 'auto') this.autoWeapon(f, w, dt);
      else if (w.mode === 'aim') { if (f.target) w.ang = turnToward(w.ang, angTo(f, f.target), 7 * dt); }
      else if (w.mode === 'move') { if (f.spd > 10) w.ang = turnToward(w.ang, f.heading, 9 * dt); }
      const au = !s.headless && s.fx.on && (w.auraK || (WEAPONS[w.kind] && WEAPONS[w.kind].aura));
      if (au && f.st.hidden <= 0) { w.auraT = (w.auraT || 0) - dt; if (w.auraT <= 0) { w.auraT = 0.05; const L = w.len * f.r, d = (0.35 + s.frng() * 0.6 - w.grip) * L; s.fx.aura(f.x + Math.cos(w.ang) * d, f.y + Math.sin(w.ang) * d, au, f.color); } }
      w.angVel = angDiff(prev, w.ang) / dt;
      if (w.shoot && s.phase === 'fight' && f.canAct() && f.target) {
        w.shootT -= dt;
        if (w.shootT <= 0) {
          w.shootT = w.shoot * (0.85 + s.rng() * 0.3);
          const tip = f.weaponTip(w.ang);
          s.ents.push(new Projectile(s, f, tip.x, tip.y, w.ang, { style: 'arrow', dmg: w.dmg, speed: 1100, col: f.color }));
          s.sfx('whoosh', 0.4);
        }
      }
    }
  }
  // arma "apunta y ataca": sigue al rival con la punta y cuando está al alcance lanza un tajo que lo cruza
  // arma "apunta y ataca": la punta siempre mira al rival (nunca gira sola);
  // cuando lo tiene al alcance hace un ataque corto: echa el arma atrás, tajo + estocada que lo cruza y vuelve a apuntar
  autoWeapon(f, w, dt) {
    const e = f.target, st = f.st;
    const fast = (w.spin / 2.4) * (st.spin > 0 ? 2 : 1) * (f.gold ? 1.35 : 1) * (f.wpnFast || 1);
    w.swCd = (w.swCd || 0) - dt * fast;
    const a = e && e.alive ? angTo(f, e) : w.ang;
    if (w.swT > 0) {
      w.swT -= dt * fast;
      const T = 0.36, k = 1 - Math.max(0, w.swT) / T; // 0..1
      let off, th;
      if (k < 0.3) { const q = k / 0.3; off = -0.55 * easeOutCubic(q); th = -0.15 * q; } // carga hacia atrás
      else if (k < 0.62) { const q = (k - 0.3) / 0.32; off = -0.55 + 1.1 * easeOutCubic(q); th = -0.15 + 0.75 * easeOutCubic(q); } // tajo + estocada
      else { const q = (k - 0.62) / 0.38; off = 0.55 * (1 - q); th = 0.6 * (1 - q); } // vuelve a apuntar
      w.ang = a + w.swDir * off; w.thrust = th;
      if (w.swT <= 0) { w.swCd = 0.6; w.thrust = 0; }
      return;
    }
    w.thrust = 0;
    if (!e || !e.alive) return; // sin rival se queda quieta
    const d = Math.hypot(e.x - f.x, e.y - f.y), reach = w.len * f.r * (1 - w.grip) + (w.dist || 0) * f.r + e.r + 60;
    if (d < reach && w.swCd <= 0) {
      w.swDir = angDiff(w.ang, a) >= 0 ? -1 : 1; w.swT = 0.36;
      this.sfx('whoosh', 0.3);
      return;
    }
    w.ang = turnToward(w.ang, a, 14 * dt * Math.max(1, fast)); // lo sigue con la punta
  }
  collide(dt) {
    const s = this, A = this.arena, F = this.fighters;
    for (const f of F) {
      if (!f.alive) continue;
      let wall = false, imp = 0, wnx = 0, wny = 0;
      if (f.x - f.r < A.x) { f.x = A.x + f.r; imp = Math.max(imp, -f.vx); wnx = 1; f.vx = Math.abs(f.vx); wall = true; }
      if (f.x + f.r > A.x + A.w) { f.x = A.x + A.w - f.r; imp = Math.max(imp, f.vx); wnx = -1; f.vx = -Math.abs(f.vx); wall = true; }
      if (f.y - f.r < A.y) { f.y = A.y + f.r; imp = Math.max(imp, -f.vy); wny = 1; f.vy = Math.abs(f.vy); wall = true; }
      if (f.y + f.r > A.y + A.h) { f.y = A.y + A.h - f.r; imp = Math.max(imp, f.vy); wny = -1; f.vy = -Math.abs(f.vy); wall = true; }
      if (wall && f.spd > f.speed * 1.7) s.fx.ripples(f.x, f.y, lighten(f.color, 0.4), 26);
      if (wall && imp > 160) s.squash(f, Math.atan2(wny, wnx), clamp(imp / 3600, 0.05, 0.2));
    }
    for (let i = 0; i < F.length; i++) {
      const a = F[i];
      if (!a.alive || a.st.hidden > 0 || a.rebirthT > 0) continue;
      for (let j = i + 1; j < F.length; j++) {
        const b = F[j];
        if (!b.alive || b.st.hidden > 0 || b.rebirthT > 0) continue;
        if ((a.ctrl && a.ctrl.ghost) || (b.ctrl && b.ctrl.ghost)) continue; // atravesando (círculo sónico)
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), md = a.r + b.r;
        if (d >= md || d === 0) continue;
        const nx = dx / d, ny = dy / d, ov = md - d;
        const ma = a.st.frozen > 0 ? 50 : a.mass, mb = b.st.frozen > 0 ? 50 : b.mass;
        a.x -= nx * ov * mb / (ma + mb); a.y -= ny * ov * mb / (ma + mb);
        b.x += nx * ov * ma / (ma + mb); b.y += ny * ov * ma / (ma + mb);
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          if (!s.headless && rv < -200) { const k = clamp(-rv / 5200, 0.05, 0.2); s.squash(a, Math.atan2(ny, nx), k); s.squash(b, Math.atan2(ny, nx), k); }
          const j2 = -(2) * rv / (1 / ma + 1 / mb);
          if (a.st.frozen <= 0) { a.vx -= j2 / ma * nx; a.vy -= j2 / ma * ny; }
          if (b.st.frozen <= 0) { b.vx += j2 / mb * nx; b.vy += j2 / mb * ny; }
        }
        if (s.isEnemy(a, b) && s.phase === 'fight') {
          const cx = a.x + nx * a.r, cy = a.y + ny * a.r;
          let any = false;
          if ((a.cfg.contact > 0 || a.crazy) && a.readyHit(b, 'body', 0.5)) { s.damage(b, a.crazy ? Math.max(14, a.cfg.contact * 4) : a.cfg.contact, a, { melee: true, tag: a.crazy ? 'crazy' : 'choque' }); if (a.crazy) s.knock(b, nx, ny, 900); any = true; }
          if ((b.cfg.contact > 0 || b.crazy) && b.readyHit(a, 'body', 0.5)) { s.damage(a, b.crazy ? Math.max(14, b.cfg.contact * 4) : b.cfg.contact, b, { melee: true, tag: b.crazy ? 'crazy' : 'choque' }); if (b.crazy) s.knock(a, -nx, -ny, 900); any = true; }
          if (any) { s.fx.ripples(cx, cy, '#ffffff', 22); s.fx.sparks(cx, cy, '#ffffff', 4, 300); s.sfx('bump', 0.6); }
        }
      }
    }
    // weapons vs bodies, weapons vs weapons
    for (const a of F) {
      if (!a.alive || !a.weapon || a.weapon.thick <= 0 || !a.canAct() || s.phase !== 'fight') continue;
      const segs = a.weaponSegs();
      if (!segs.length) continue;
      const half = a.weapon.thick * 0.5 * (a.r / BASE_R);
      for (const b of F) {
        if (b === a || !b.alive || !s.isEnemy(a, b) || b.st.hidden > 0) continue;
        for (const sg of segs) {
          const q = distToSeg(b.x, b.y, sg[0], sg[1], sg[2], sg[3]);
          if (q.d < b.r + half) {
            const auto = a.weapon.mode === 'auto'; // apunta solo: pega más seguido, así que cada golpe pesa un poco menos
            if (!a.readyHit(b, 'weapon', auto ? 0.85 : 0.4)) break;
            const ang = Math.atan2(b.y - a.y, b.x - a.x);
            s.damage(b, a.weapon.dmg * (auto ? 0.7 : 1) * (a.wpnDmg || 1), a, { melee: true, tag: 'arma' });
            const w = a.weapon; w.hits++;
            if (w.grow !== 'none') {
              if (w.grow === 'damage' || w.grow === 'all') w.dmg += w.grow === 'all' ? 0.5 : 1;
              if (w.grow === 'spin' || w.grow === 'all') w.spin = Math.min(12, w.spin + (w.grow === 'all' ? 0.15 : 0.3));
              if (w.grow === 'length' || w.grow === 'all') w.len = Math.min(6.5, w.len + (w.grow === 'all' ? 0.06 : 0.12));
              w.growVt = s.vt;
              s.fx.text(a.x, a.y - a.r - 14, w.grow === 'spin' ? '+giro' : w.grow === 'length' ? '+largo' : '+1', luminance(a.color) > 0.68 ? darken(a.color, 0.5) : a.color);
            }
            s.knock(b, Math.cos(ang), Math.sin(ang), 420 * a.weapon.knock);
            if (a.weapon.mode === 'spin') a.weapon.spinDir *= -1;
            s.fx.sparks(q.x, q.y, '#fff3a8', 7, 520, ang, 1.0); s.screenFx('whit', q.x, q.y, 1, a.color, a.idx, ang);
            s.fx.starburst(q.x, q.y, '#ffffff', 46);
            s.fx.ripples(q.x, q.y, lighten(a.color, 0.4), 24);
            s.sfx('slash', 0.7);
            break;
          }
        }
        // parry
        if (b.weapon && b.weapon.thick > 0 && b.idx > a.idx && b.canAct()) {
          const sb = b.weaponSegs();
          outer: for (const s1 of segs) for (const s2 of sb) {
            const p = segIntersect(s1[0], s1[1], s1[2], s1[3], s2[0], s2[1], s2[2], s2[3]);
            if (p && a.readyHit(b, 'parry', 0.28)) {
              if (a.weapon.mode === 'spin') a.weapon.spinDir *= -1;
              if (b.weapon.mode === 'spin') b.weapon.spinDir *= -1;
              const ang = Math.atan2(b.y - a.y, b.x - a.x);
              s.knock(a, -Math.cos(ang), -Math.sin(ang), 180); s.knock(b, Math.cos(ang), Math.sin(ang), 180);
              s.fx.sparks(p.x, p.y, '#ffe066', 12, 650); s.fx.starburst(p.x, p.y, '#fff8c0', 60); s.screenFx('parry', p.x, p.y, 1, '#ffffff');
              s.sfx('clang', 0.8);
              break outer;
            }
          }
        }
      }
    }
    // pickups
    for (const p of s.pickups) {
      if (p.taken) continue;
      for (const f of F) {
        if (!f.alive || f.st.hidden > 0) continue;
        if (p.kind === 'gem' && p.owner !== f) continue;
        if (Math.hypot(f.x - p.x, f.y - p.y) < f.r + (p.kind === 'gem' ? 40 : 24)) {
          p.taken = true;
          if (p.kind === 'heal') { s.heal(f, s.set.pickupHeal || 80); s.fx.plus(f.x, f.y, '#3ddc84', 6, f.r); s.fx.ring(p.x, p.y, '#ff4f6d', 10, 70, 0.35, 5); s.sfx('pickup', 0.8); }
          else {
            f.gems.push(p.color); f.gemTimer = clamp(+f.passive.every || 6, 1, 60);
            s.fx.sparkle(p.x, p.y, p.color, 8, 30); s.fx.ring(p.x, p.y, p.color, 10, 70, 0.35, 5); s.sfx('gem', 0.8);
            if (f.gems.length >= clamp(f.passive.count | 0 || 7, 1, 7) && !f.gold) s.transform(f);
          }
          break;
        }
      }
    }
    s.pickups = s.pickups.filter((p) => !p.taken && p.t < p.life);
  }
  step(dt) {
    this.t += dt; this.phaseT += dt;
    const s = this;
    // phases
    if (this.phase === 'intro') {
      for (const f of this.fighters) if (this.t >= f.appearT && !f._popped) { f._popped = true; this.sfx('pop', 0.7); this.fx.ring(f.x, f.y, f.color, f.r * 0.6, f.r * 1.8, 0.3, 5); }
      if (this.t >= this.introEnd) {
        if (this.set.countdown !== false) { this.phase = 'count'; this.phaseT = 0; this.count = 3; this.countT = 0; this.sfx('count', 1); }
        else this.startFight();
      }
    } else if (this.phase === 'count') {
      this.countT += dt;
      if (this.countT >= 1) {
        this.countT -= 1; this.count--;
        if (this.count <= 0) this.startFight(); else this.sfx('count', 1);
      }
    } else if (this.phase === 'fight') {
      this.fightT += dt;
      const sd = +this.set.suddenDeath || 0;
      if (sd > 0 && this.fightT > sd) {
        if (!this.sd) { this.sd = true; this.sdT = 0; this.bannerT = 0; this.banner = '¡MUERTE SÚBITA!'; this.sfx('alarm', 0.8); }
        this.sdT += dt;
        this.dmgScale = 1 + this.sdT * 0.05;
        if (this.sdT > 40) for (const f of this.fighters) if (f.alive && f.rebirthT <= 0 && !f.gold) { f.hp -= f.maxHp * 0.012 * dt * (1 + (this.sdT - 40) * 0.1); if (f.hp <= 0) { f.hp = 0; this.kill(f, null); } }
      }
      if (this.fightT > 360) { // safety: highest HP% wins
        const al = this.fighters.filter((f) => f.alive).sort((a, b) => b.hp / b.maxHp - a.hp / a.maxHp);
        if (al.length) { for (const f of al.slice(1)) if (f.team !== al[0].team && f.alive) { f.hp = 0; this.kill(f, null); } }
      }
      if (this.set.pickups) {
        this.nextPickup -= dt;
        if (this.nextPickup <= 0) {
          this.nextPickup = Math.max(4, +this.set.pickupEvery || 16);
          if (!this.pickups.some((p) => p.kind === 'heal')) {
            const A = this.arena;
            this.pickups.push({ kind: 'heal', x: A.x + 90 + this.rng() * (A.w - 180), y: A.y + 90 + this.rng() * (A.h - 180), t: 0, life: 14 });
          }
        }
      }
    } else if (this.phase === 'ko') {
      if (this.phaseT > 0.9) { this.phase = 'win'; this.phaseT = 0; this.winT = 0; this.sfx('win', 1); }
    } else if (this.phase === 'win') {
      this.winT += dt;
      if (this.winT > 3.2) this.ended = true;
    }
    for (const f of this.fighters) this.updateFighter(f, dt);
    for (const f of this.fighters) {
      if (!f.alive) continue;
      if (this.phase === 'intro' || this.phase === 'count') continue;
      f.x += f.vx * dt; f.y += f.vy * dt;
    }
    this.collide(dt);
    // entities
    const ents = this.ents;
    this.ents = [];
    for (const e of ents) { this.curEnt = e; if (e.update(dt)) this.ents.push(e); }
    this.curEnt = null;
    // pickups
    for (const p of this.pickups) p.t += dt;
    // displayed HP (smooth) + chip
    for (const f of this.fighters) {
      f.dispHp += (f.hp - f.dispHp) * Math.min(1, dt * 14);
      if (Math.abs(f.dispHp - f.hp) < 0.5) f.dispHp = f.hp;
      if (f.chipDelay > 0) f.chipDelay -= dt;
      else f.chipHp += (f.dispHp - f.chipHp) * Math.min(1, dt * 5);
      if (f.chipHp < f.dispHp) f.chipHp = f.dispHp;
      // trail (60 Hz)
      f.trailTick ^= 1;
      if (f.trailTick && !this.headless) { f.trail.unshift([f.x, f.y]); if (f.trail.length > 12) f.trail.pop(); }
      if (f.weapon && f.trailTick && !this.headless) { f.weapon.prev.unshift(f.weapon.ang); if (f.weapon.prev.length > 6) f.weapon.prev.pop(); }
    }
    // particles
    if (!this.headless) {
      const P = this.parts;
      let j = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (p.delay > 0) { p.delay -= dt; P[j++] = p; continue; }
        p.t += dt;
        if (p.t >= p.life) continue;
        if (p.drag) { const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy *= k; }
        p.vy += p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.vr) p.rot += p.vr * dt;
        P[j++] = p;
      }
      P.length = j;
      for (const d of this.decals) d.t += dt;
      this.decals = this.decals.filter((d) => d.t < d.life);
    }
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.6);
    if (this.bannerT >= 0) { this.bannerT += dt; if (this.bannerT > 2.2) this.bannerT = -1; }
    if (this.ultBanner) { this.ultBanner.t += dt; if (this.ultBanner.t > 1.3) this.ultBanner = null; }
    if (this.fightTextT >= 0) { this.fightTextT += dt; if (this.fightTextT > 1.1) this.fightTextT = -1; }
    // dark stage target
    const want = this.darkOwner && this.darkOwner.alive ? 1 : this.darkBase;
    this.dark += (want - this.dark) * Math.min(1, dt * 3);
  }
  startFight() {
    this.phase = 'fight'; this.phaseT = 0; this.fightTextT = 0;
    this.sfx('go', 1);
    for (const f of this.fighters) {
      const tg = this.nearestEnemy(f, f.x, f.y);
      const base = tg ? Math.atan2(tg.y - f.y, tg.x - f.x) : this.rng() * TAU;
      const a = base + (this.rng() - 0.5) * 2.0;
      f.vx = Math.cos(a) * f.speed; f.vy = Math.sin(a) * f.speed;
    }
  }
  // advance one video frame
  advance(frameDt) {
    this.vt += frameDt;
    let simDt = frameDt;
    if (this.slowT > 0) { this.slowT -= frameDt; simDt *= 0.3; }
    if (this.hitStop > 0) { this.hitStop -= frameDt; simDt = 0; }
    this.acc += simDt;
    let n = 0;
    while (this.acc >= STEP && n < 40) { this.step(STEP); this.acc -= STEP; n++; }
    if (n >= 40) this.acc = 0;
    // screen shake (video-time based so it still moves during hit-stop)
    if (this.shake > 0.2) {
      this.shake *= Math.exp(-9 * frameDt);
      this.shakeX = (this.frng() - 0.5) * 2 * this.shake;
      this.shakeY = (this.frng() - 0.5) * 2 * this.shake;
    } else { this.shake = 0; this.shakeX = 0; this.shakeY = 0; }
    if (this.phase === 'win' || this.ended) this.endT += frameDt;
  }
}
