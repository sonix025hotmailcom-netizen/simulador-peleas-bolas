// ===================== Habilidades básicas (dash, rayo, proyectiles, tajo, meteoro, escudo, curar...) =====================
class DashAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.wind = 0.18; this.dur = 0.5; this.hit = false; this.launched = false; this.moveOverride = true;
    f.ctrl = this; f.st.channel = this.wind + this.dur;
    sim.fx.ring(f.x, f.y, this.col, f.r * 1.6, f.r * 0.9, 0.2, 5, 0.7);
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0 || f.st.stun > 0) { f.dashing = false; return this.end(); }
    if (this.t < this.wind) { f.vx *= Math.exp(-10 * dt); f.vy *= Math.exp(-10 * dt); return true; }
    const tg = f.target;
    if (!this.launched) {
      this.launched = true;
      let ang = f.heading;
      if (tg && tg.alive) { const lead = 0.12; ang = Math.atan2(tg.y + tg.vy * lead - f.y, tg.x + tg.vx * lead - f.x); }
      this.sp = f.speed * 3.3 * (f.gold ? 1.2 : 1);
      f.vx = Math.cos(ang) * this.sp; f.vy = Math.sin(ang) * this.sp;
      f.dashing = true;
      s.sfx('dash', 0.8);
      s.fx.ring(f.x, f.y, this.col, f.r * 0.8, f.r * 2.3, 0.3, 6, 0.6);
    }
    const tt = this.t - this.wind;
    if (tt < this.dur) {
      // keep the speed, slight homing
      let h = f.heading;
      if (tg && tg.alive && !this.hit) h = turnToward(h, angTo(f, tg), 1.6 * dt);
      f.vx = Math.cos(h) * this.sp; f.vy = Math.sin(h) * this.sp;
      if (!this.hit) {
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          if (dist(f, e) < f.r + e.r + 6) {
            this.hit = true;
            const ang = angTo(f, e);
            const hx = f.x + Math.cos(ang) * f.r, hy = f.y + Math.sin(ang) * f.r;
            s.damage(e, this.cfg.dmg, f, { melee: true });
            s.knock(e, Math.cos(ang), Math.sin(ang), 1000);
            f.vx = -Math.cos(ang) * f.speed * 1.2; f.vy = -Math.sin(ang) * f.speed * 1.2;
            this.sp = f.speed * 1.2;
            s.fx.impact(hx, hy, this.col, ang, true);
            s.sfx('heavy', 0.9); s.shakeIt(9); s.stop(0.05); s.screenFx('hit', hx, hy, 1, this.col);
            break;
          }
        }
      }
      if (this.hit) { f.dashing = false; return this.end(); }
      return true;
    }
    f.dashing = false;
    return this.end();
  }
}

class BeamAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.charge = 0.45; this.dur = clamp(+this.cfg.dur || 1, 0.3, 4); this.total = +this.cfg.dmg || 150;
    this.w = 36; this.tick = 0; this.fired = false;
    this.ang = f.target ? angTo(f, f.target) : f.heading;
    f.st.channel = this.charge + this.dur; f.channelSlow = 0.35;
    sim.sfx('charge', 0.8);
    this.ox = f.x; this.oy = f.y; this.ex = f.x; this.ey = f.y;
  }
  origin() {
    const f = this.f;
    if (f.weapon && (f.weapon.mode === 'aim' || f.weapon.mode === 'move') && f.weapon.kind !== 'shield' && f.weapon.kind !== 'bow') return f.weaponTip(this.ang);
    return { x: f.x + Math.cos(this.ang) * f.r * 1.05, y: f.y + Math.sin(this.ang) * f.r * 1.05 };
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0 || f.st.stun > 0) return this.end();
    const tg = f.target;
    const o = this.origin();
    if (tg && tg.alive) this.ang = turnToward(this.ang, Math.atan2(tg.y - o.y, tg.x - o.x), (this.t < this.charge ? 6 : 0.75) * dt);
    if (f.weapon) f.weapon.lockAng = this.ang;
    const o2 = this.origin(); this.ox = o2.x; this.oy = o2.y;
    const c = Math.cos(this.ang), sn = Math.sin(this.ang);
    const len = rayToRect(this.ox, this.oy, c, sn, s.arena);
    this.ex = this.ox + c * len; this.ey = this.oy + sn * len;
    if (this.t < this.charge) {
      if (s.fx.on && s.frng() < 0.6) {
        const a = s.frng() * TAU, d = 60 + s.frng() * 40;
        s.fx.add({ k: 'dot', x: this.ox + Math.cos(a) * d, y: this.oy + Math.sin(a) * d, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, life: 0.28, s0: 6, s1: 2, c: this.col });
      }
      return true;
    }
    if (!this.fired) { this.fired = true; s.sfx('beam', 0.9, { dur: this.dur }); s.shakeIt(5); s.fx.ring(this.ox, this.oy, this.col, 20, 90, 0.3, 8); s.screenFx('beam', this.ox, this.oy, 1, this.col); }
    const active = this.t < this.charge + this.dur;
    if (active) {
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = 0.08;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          const q = distToSeg(e.x, e.y, this.ox, this.oy, this.ex, this.ey);
          if (q.d < e.r + this.w * 0.5) {
            s.damage(e, this.total * 0.08 / this.dur, f, { ranged: true, quiet: true });
            s.knock(e, c, sn, 130);
            s.fx.sparks(q.x, q.y, this.col, 5, 600, this.ang + Math.PI, 1.1, 5);
            s.fx.flash(q.x, q.y, lighten(this.col, 0.5), 60, 0.1);
            s.sfx('hit', 0.35);
          }
        }
      }
      if (s.fx.on) { // impacto: chispas, escombros y anillos donde pega el rayo
        s.fx.sparks(this.ex, this.ey, this.col, 4, 650, this.ang + Math.PI, 1.3, 5, 0.3);
        if (s.frng() < 0.35) s.fx.sparks(this.ex, this.ey, '#ffffff', 2, 420, this.ang + Math.PI, 1.6, 3, 0.25);
        if (s.frng() < 0.25) s.fx.shards(this.ex, this.ey, '#c9ced8', 1, 380, 8);
        if (s.frng() < 0.3) s.fx.ring(this.ex, this.ey, lighten(this.col, 0.4), 10, 70, 0.25, 5, 0.8);
        this.impT = (this.impT || 0) - dt;
        if (this.impT <= 0) { this.impT = 0.14; s.screenFx('phit', this.ex, this.ey, 1, this.col); s.decal(this.ex, this.ey, 30, 1.2); }
      }
      return true;
    }
    return this.t < this.charge + this.dur + 0.15 ? true : this.end();
  }
  draw(ctx, R) {
    const p = this.t < this.charge ? this.t / this.charge : 1;
    // círculo mágico (el hechizo alrededor del bastón)
    {
      const fo0 = this.t > this.charge + this.dur ? sat(1 - (this.t - this.charge - this.dur) / 0.15) : 1, k = easeOutBack(sat(this.t / 0.3)) * fo0, Rr = 70 * k;
      if (Rr > 2) {
        ctx.save(); ctx.translate(this.ox, this.oy); ctx.globalAlpha = 0.9 * fo0;
        ctx.rotate(this.t * 1.6);
        ctx.strokeStyle = this.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, Rr, 0, TAU); ctx.stroke();
        ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, 0, Rr * 0.82, 0, TAU); ctx.stroke();
        starPath(ctx, 0, 0, Rr * 0.8, Rr * 0.8 * 0.5, 6, 0); ctx.strokeStyle = lighten(this.col, 0.45); ctx.lineWidth = 2.5; ctx.stroke();
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.save(); ctx.rotate(a); ctx.translate(Rr * 0.91, 0); ctx.rotate(Math.PI / 2); ctx.fillStyle = this.col; ctx.fillRect(-4, -2, 8, 4); if (i % 3 === 0) { ctx.beginPath(); ctx.arc(0, 0, 4.5, 0, TAU); ctx.fill(); } ctx.restore(); }
        ctx.rotate(-this.t * 3.4); ctx.lineWidth = 2; ctx.strokeStyle = this.col; ctx.beginPath(); ctx.arc(0, 0, Rr * 0.36, 0, TAU); ctx.stroke();
        starPath(ctx, 0, 0, Rr * 0.34, Rr * 0.14, 4, 0); ctx.stroke();
        ctx.restore();
        R.glow(this.ox, this.oy, this.col, Rr * 1.6, 0.5 * fo0);
      }
    }
    ctx.save();
    ctx.translate(this.ox, this.oy); ctx.rotate(this.ang);
    const fadeOut = this.t > this.charge + this.dur ? 1 - (this.t - this.charge - this.dur) / 0.15 : 1;
    ctx.globalAlpha = sat(fadeOut) * (0.4 + 0.6 * p);
    ctx.beginPath(); ctx.ellipse(0, 0, 12, 46 * p + 10, 0, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 28 * p + 6, 0, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = lighten(this.col, 0.5); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + this.t * 3; ctx.beginPath(); ctx.arc(Math.cos(a) * 9, Math.sin(a) * (46 * p + 10) * 0.82, 3, 0, TAU); ctx.fillStyle = this.col; ctx.fill(); }
    ctx.restore();
    if (this.t < this.charge) {
      ctx.save();
      ctx.globalAlpha = 0.5 * p;
      ctx.setLineDash([10, 12]); ctx.lineWidth = 3; ctx.strokeStyle = this.col;
      ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.ex, this.ey); ctx.stroke();
      ctx.restore();
      R.glow(this.ox, this.oy, this.col, 30 + 50 * p, 0.9);
      return;
    }
    if (this.noCore) return;
    const flick = 1 + Math.sin(this.t * 55) * 0.08;
    const fo = sat(fadeOut);
    const w = this.w * flick * (0.4 + 0.6 * fo);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.globalAlpha = 0.22 * fo; ctx.strokeStyle = this.col; ctx.lineWidth = w * 2.6;
    ctx.beginPath(); ctx.moveTo(this.ox, this.oy); ctx.lineTo(this.ex, this.ey); ctx.stroke();
    ctx.globalAlpha = 0.6 * fo; ctx.lineWidth = w * 1.5; ctx.stroke();
    ctx.globalAlpha = fo; ctx.strokeStyle = lighten(this.col, 0.55); ctx.lineWidth = w * 1.05; ctx.stroke();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = w * 0.75; ctx.stroke();
    ctx.restore();
    R.glow(this.ex, this.ey, this.col, 90 * fo, 0.8);
    R.glow(this.ox, this.oy, this.col, 70 * fo, 0.8);
  }
}

class StormBeamAct extends BeamAct { // Zoltraak eléctrico: como el láser, pero dispara varios rayos eléctricos seguidos (multidisparo)
  constructor(sim, f, a) {
    super(sim, f, a); this.noCore = true; this.n = clamp(a.cfg.count | 0 || 5, 1, 12); this.gap = 0.15; this.shots = []; this.k = 0;
    this.dur = this.n * this.gap + 0.25; f.st.channel = this.charge + this.dur; this.dmg = +this.cfg.dmg || 50;
  }
  zig(x0, y0, x1, y1, amp) {
    const s = this.sim, pts = [[x0, y0]], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(6, Math.round(L / 38));
    for (let i = 1; i < n; i++) { const u = i / n, o = (s.rng() - 0.5) * 2 * amp; pts.push([x0 + dx * u + nx * o, y0 + dy * u + ny * o]); }
    pts.push([x1, y1]); return pts;
  }
  update(dt) {
    const alive = super.update(dt), s = this.sim, f = this.f;
    const tt = this.t - this.charge;
    if (tt >= 0 && f.alive && this.k < this.n && tt >= this.k * this.gap) { // ¡dispara un rayo!
      this.k++;
      const tg = f.target && f.target.alive ? f.target : null, base = tg ? Math.atan2(tg.y - this.oy, tg.x - this.ox) : this.ang;
      const an = base + (this.k === 1 ? 0 : (s.rng() - 0.5) * 0.45), c = Math.cos(an), sn = Math.sin(an);
      let len = rayToRect(this.ox, this.oy, c, sn, s.arena), hitE = null;
      for (const e of s.enemiesOf(f)) { // el rayo se corta en el primer rival que toca
        if (e.st.hidden > 0) continue;
        const q = distToSeg(e.x, e.y, this.ox, this.oy, this.ox + c * len, this.oy + sn * len);
        if (q.d < e.r + 16) { const d = Math.hypot(q.x - this.ox, q.y - this.oy); if (d < len) { len = d; hitE = e; } }
      }
      const ex = this.ox + c * len, ey = this.oy + sn * len;
      this.shots.push({ t0: this.t, pts: this.zig(this.ox, this.oy, ex, ey, 14), arcs: [0, 1, 2].map(() => { const a2 = an + Math.PI + (s.rng() - 0.5) * 2.2, l = 30 + s.rng() * 50; return this.zig(ex, ey, ex + Math.cos(a2) * l, ey + Math.sin(a2) * l, 8); }), ex, ey });
      if (hitE) { s.damage(hitE, this.dmg / this.n, f, { ranged: true, tag: 'stormbeam' }); hitE.st.slow = Math.max(hitE.st.slow, 0.3); s.knock(hitE, c, sn, 220); s.fx.impact(ex, ey, this.col, an, false); }
      s.fx.sparks(ex, ey, lighten(this.col, 0.4), 8, 650, an + Math.PI, 1.3, 4); s.fx.sparks(ex, ey, '#ffffff', 4, 450, an + Math.PI, 1.6, 3);
      s.fx.flash(ex, ey, lighten(this.col, 0.5), 110, 0.14); s.fx.ring(ex, ey, lighten(this.col, 0.3), 10, 70, 0.22, 6); s.screenFx('phit', ex, ey, 1, this.col); s.decal(ex, ey, 26, 1.2);
      s.sfx('zap', 0.7); s.shakeIt(4);
    }
    return alive;
  }
  draw(ctx, R) {
    super.draw(ctx, R); // círculo mágico alrededor del bastón
    const path = (pts) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); };
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const sh of this.shots) {
      const k = 1 - sat((this.t - sh.t0) / 0.26); if (k <= 0) continue;
      for (const [w, col, al] of [[52, this.col, 0.25], [26, this.col, 0.75], [13, lighten(this.col, 0.55), 1], [6, '#ffffff', 1]]) { ctx.globalAlpha = al * k; ctx.strokeStyle = col; ctx.lineWidth = w * (0.5 + 0.5 * k); path(sh.pts); ctx.stroke(); }
      for (const b of sh.arcs) for (const [w, col, al] of [[6, this.col, 0.6], [2.5, '#ffffff', 1]]) { ctx.globalAlpha = al * k; ctx.strokeStyle = col; ctx.lineWidth = w; path(b); ctx.stroke(); }
      R.glow(sh.ex, sh.ey, this.col, 80 * k, 0.9);
    }
    ctx.restore();
  }
}
class Projectile {
  constructor(sim, owner, x, y, ang, o) {
    this.sim = sim; this.owner = owner; this.layer = 2;
    this.x = x; this.y = y;
    this.speed = o.speed || 900;
    this.vx = Math.cos(ang) * this.speed; this.vy = Math.sin(ang) * this.speed;
    this.dmg = o.dmg || 20; this.style = o.style || 'orb'; this.col = o.col || owner.color;
    const R = { orb: 15, arrow: 11, shuriken: 15, fireball: 19, knife: 11, crescent: 22, bubble: 19, spear: 13, ice: 13, bolt: 13, windkick: 40 };
    this.r = (R[this.style] || 14) * (o.size || 1);
    this.bounces = o.bounces != null ? o.bounces : (this.style === 'bubble' ? 2 : this.style === 'orb' ? 1 : 0);
    this.life = o.life || 3.2; this.t = 0; this.rot = 0;
    this.onHit = o.onHit || null; this.homing = o.homing || 0; this.trail = []; this.dead = false;
    this.bullet = o.bullet != null && o.bullet !== '' ? o.bullet | 0 : null;
    this.imgId = o.imgId || null;
  }
  burst(x, y) {
    const s = this.sim;
    s.fx.sparks(x, y, this.col, 7, 420, null, Math.PI, 4, 0.28);
    s.fx.ring(x, y, this.col, 6, 40, 0.22, 4, 0.8);
    if (this.style === 'fireball') { s.fx.embers(x, y, this.col, 10, 300); s.fx.smoke(x, y, '#8d8f96', 3, 40, 60); }
    if (this.style === 'ice') s.fx.shards(x, y, '#bff3ff', 8, 300, 10);
  }
  update(dt) {
    const s = this.sim;
    this.t += dt; this.life -= dt;
    this.rot += dt * (this.style === 'shuriken' ? 22 : 4);
    if (this.style === 'windkick' && s.fx.on) { // guarda posiciones para la estela
      this.wtk = (this.wtk || 0) - dt;
      if (this.wtk <= 0) { this.wtk = 0.03; (this.wtrail = this.wtrail || []).unshift([this.x, this.y, Math.atan2(this.vy, this.vx)]); if (this.wtrail.length > 9) this.wtrail.pop(); }
      if (s.frng() < 0.35) s.fx.aura(this.x, this.y, 'wind', this.col);
    }
    if (this.life <= 0) { this.burst(this.x, this.y); return false; }
    if (this.homing > 0) {
      const tg = s.nearestEnemy(this.owner, this.x, this.y);
      if (tg) {
        const h = turnToward(Math.atan2(this.vy, this.vx), Math.atan2(tg.y - this.y, tg.x - this.x), this.homing * dt);
        this.vx = Math.cos(h) * this.speed; this.vy = Math.sin(h) * this.speed;
      }
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (s.fx.on) {
      this.trail.unshift([this.x, this.y]); if (this.trail.length > 8) this.trail.pop();
      if (this.style === 'fireball' && s.frng() < 0.7) s.fx.add({ k: 'puff', x: this.x, y: this.y, vx: -this.vx * 0.05 + (s.frng() - 0.5) * 40, vy: -this.vy * 0.05 + (s.frng() - 0.5) * 40, life: 0.35, s0: this.r * 1.6, s1: this.r * 0.6, c: s.frng() < 0.5 ? '#ffb02e' : this.col, a: 0.8 });
    }
    const A = s.arena;
    if (this.x < A.x + this.r || this.x > A.x + A.w - this.r || this.y < A.y + this.r || this.y > A.y + A.h - this.r) {
      if (this.bounces > 0) {
        this.bounces--;
        if (this.x < A.x + this.r) { this.x = A.x + this.r; this.vx = Math.abs(this.vx); }
        if (this.x > A.x + A.w - this.r) { this.x = A.x + A.w - this.r; this.vx = -Math.abs(this.vx); }
        if (this.y < A.y + this.r) { this.y = A.y + this.r; this.vy = Math.abs(this.vy); }
        if (this.y > A.y + A.h - this.r) { this.y = A.y + A.h - this.r; this.vy = -Math.abs(this.vy); }
        s.fx.sparks(this.x, this.y, this.col, 4, 300);
        if (this.style === 'shuriken') { s.screenFx('bounce', this.x, this.y, 1, this.col); s.sfx('clang', 0.25); }
      } else { this.burst(clamp(this.x, A.x, A.x + A.w), clamp(this.y, A.y, A.y + A.h)); return false; }
    }
    for (const e of s.fighters) {
      if (!e.alive || e.st.hidden > 0 || !s.isEnemy(e, this.owner)) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      // shield bubble reflects
      if (e.st.shield > 0 && d < e.r * 1.5 + this.r) {
        const nx = (this.x - e.x) / (d || 1), ny = (this.y - e.y) / (d || 1);
        const dot = this.vx * nx + this.vy * ny;
        if (dot < 0) { this.vx -= 2 * dot * nx; this.vy -= 2 * dot * ny; }
        this.owner = e; this.col = abColor(e, { cfg: {} }); e.st.shieldHit = 0.25;
        s.fx.sparks(this.x, this.y, '#ffffff', 6, 400); s.sfx('clang', 0.45);
        continue;
      }
      // weapons deflect projectiles
      if (e.weapon && e.weapon.thick > 0 && e.canAct() && !this.noDeflect) {
        let blocked = false;
        for (const sg of e.weaponSegs()) {
          const q = distToSeg(this.x, this.y, sg[0], sg[1], sg[2], sg[3]);
          if (q.d < this.r + e.weapon.thick * 0.5 * (e.r / BASE_R)) {
            if (s.rng() < 0.45) { this.noDeflect = true; break; }
            const a = Math.atan2(this.y - e.y, this.x - e.x) + (s.rng() - 0.5) * 0.6;
            this.vx = Math.cos(a) * this.speed; this.vy = Math.sin(a) * this.speed;
            this.owner = e; this.col = e.color;
            s.fx.sparks(q.x, q.y, '#fff3a8', 8, 500); s.fx.starburst(q.x, q.y, '#ffffff', 40);
            s.sfx('clang', 0.6);
            blocked = true; break;
          }
        }
        if (blocked) continue;
      }
      if (d < e.r + this.r) {
        const ang = Math.atan2(this.vy, this.vx);
        s.damage(e, this.dmg, this.owner, { ranged: true });
        s.knock(e, Math.cos(ang), Math.sin(ang), 240);
        if (this.onHit) this.onHit(e, this);
        s.fx.impact(this.x, this.y, this.col, ang, false); s.screenFx(this.style === 'shuriken' ? 'shuri' : 'phit', this.x, this.y, 1, this.col, -1, ang);
        s.sfx('hit', 0.6);
        this.burst(this.x, this.y);
        return false;
      }
    }
    return true;
  }
  draw(ctx, R) {
    const a = Math.atan2(this.vy, this.vx), c = this.col, r = this.r;
    const fadeIn = sat(this.t / 0.06);
    ctx.save(); ctx.globalAlpha = fadeIn;
    if (this.trail.length > 1 && this.style !== 'arrow' && this.style !== 'spear') {
      ctx.lineCap = 'round';
      for (let i = 1; i < this.trail.length; i++) {
        ctx.globalAlpha = fadeIn * 0.45 * (1 - i / this.trail.length);
        ctx.strokeStyle = c; ctx.lineWidth = r * 1.2 * (1 - i / this.trail.length);
        ctx.beginPath(); ctx.moveTo(this.trail[i - 1][0], this.trail[i - 1][1]); ctx.lineTo(this.trail[i][0], this.trail[i][1]); ctx.stroke();
      }
      ctx.globalAlpha = fadeIn;
    }
    ctx.translate(this.x, this.y);
    const im = this.imgId && R.assets && R.assets.abImg ? R.assets.abImg[this.imgId] : null;
    if (im) { // imagen propia (PNG) de la habilidad
      R.glowAt(ctx, 0, 0, c, r * 2.4, 0.45);
      const S = r * 4.2 * (im.size || 1);
      ctx.rotate(im.spin ? this.t * 14 : a);
      ctx.drawImage(im.c, -S * im.c.width / Math.max(im.c.width, im.c.height) / 2, -S * im.c.height / Math.max(im.c.width, im.c.height) / 2, S * im.c.width / Math.max(im.c.width, im.c.height), S * im.c.height / Math.max(im.c.width, im.c.height));
      ctx.restore(); return;
    }
    const bl = this.bullet != null && typeof LIB !== 'undefined' ? LIB.bullet(this.bullet) : null;
    if (bl) { // bala pixel animada (paquete de 500 balas)
      R.glowAt(ctx, 0, 0, c, r * 2.6, 0.55);
      const fr = Math.floor(this.t * 16) % 8, S = r * 4.2;
      ctx.rotate(this.style === 'shuriken' ? this.rot : a); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(bl.im, bl.sx + fr * 24, bl.sy, 24, 24, -S / 2, -S / 2, S, S);
      ctx.restore(); return;
    }
    switch (this.style) {
      case 'arrow': case 'spear': {
        ctx.rotate(a);
        const L = this.style === 'spear' ? r * 6 : r * 5;
        ctx.lineCap = 'round';
        ctx.strokeStyle = OUT; ctx.lineWidth = this.style === 'spear' ? 9 : 7;
        ctx.beginPath(); ctx.moveTo(-L * 0.7, 0); ctx.lineTo(L * 0.3, 0); ctx.stroke();
        ctx.strokeStyle = this.style === 'spear' ? c : '#d8c39a'; ctx.lineWidth = this.style === 'spear' ? 5 : 4; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L * 0.55, 0); ctx.lineTo(L * 0.22, -r * 0.8); ctx.lineTo(L * 0.22, r * 0.8); ctx.closePath();
        ctx.fillStyle = this.style === 'spear' ? lighten(c, 0.5) : '#dfe6ee'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.moveTo(-L * 0.7, 0); ctx.lineTo(-L * 0.55, -r * 0.7); ctx.lineTo(-L * 0.42, -r * 0.7); ctx.lineTo(-L * 0.55, 0); ctx.lineTo(-L * 0.42, r * 0.7); ctx.lineTo(-L * 0.55, r * 0.7); ctx.closePath(); ctx.fill();
        break;
      }
      case 'shuriken': {
        ctx.rotate(this.rot);
        starPath(ctx, 0, 0, r * 1.25, r * 0.42, 4, 0);
        ctx.fillStyle = '#c9d1db'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.fillStyle = c; ctx.fill();
        break;
      }
      case 'knife': {
        ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(r * 1.8, 0); ctx.lineTo(-r * 0.2, -r * 0.45); ctx.lineTo(-r * 0.2, r * 0.45); ctx.closePath();
        ctx.fillStyle = '#e8eef5'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.stroke();
        ctx.fillStyle = c; ctx.fillRect(-r * 1.2, -r * 0.25, r, r * 0.5);
        break;
      }
      case 'bolt': { // rayito tipo disparo
        ctx.rotate(a);
        const L = r * 4.2, j = (k) => Math.sin(this.t * 90 + k * 2.3) * r * 0.45;
        const pts = [[-L, j(1)], [-L * 0.6, -r * 0.5 + j(2)], [-L * 0.3, r * 0.45 + j(3)], [0, -r * 0.35 + j(4)], [r * 0.9, 0]];
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (const [w, col, al] of [[r * 1.4, c, 0.35], [r * 0.7, lighten(c, 0.4), 0.9], [r * 0.3, '#ffffff', 1]]) {
          ctx.globalAlpha = al; ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
        }
        ctx.globalAlpha = 1;
        break;
      }
      case 'windkick': { // patada de viento: media luna grande con estela que se queda un rato
        ctx.rotate(a);
        const tr = this.wtrail || [];
        ctx.restore(); ctx.save();
        for (let i = 0; i < tr.length; i++) { // estela: medias lunas viejas que se desvanecen
          const [tx, ty, ta] = tr[i], k = 1 - i / tr.length;
          ctx.save(); ctx.translate(tx, ty); ctx.rotate(ta); ctx.globalAlpha = 0.28 * k;
          ctx.beginPath(); ctx.arc(-r * 0.5, 0, r * 1.25 * (0.8 + 0.2 * k), -1.25, 1.25); ctx.arc(-r * 1.05, 0, r * 1.05, 1.1, -1.1, true); ctx.closePath();
          ctx.fillStyle = c; ctx.fill(); ctx.restore();
        }
        ctx.translate(this.x, this.y); ctx.rotate(a);
        ctx.globalAlpha = 0.35; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(-r * 0.4, 0, r * 1.6, -1.3, 1.3); ctx.arc(-r * 1.1, 0, r * 1.35, 1.15, -1.15, true); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(-r * 0.5, 0, r * 1.25, -1.25, 1.25); ctx.arc(-r * 1.05, 0, r * 1.05, 1.1, -1.1, true); ctx.closePath();
        ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = c; ctx.stroke();
        ctx.strokeStyle = rgba(c, 0.8); ctx.lineWidth = 3; ctx.lineCap = 'round';
        for (const k of [-0.55, 0, 0.55]) { ctx.beginPath(); ctx.moveTo(-r * 1.4, k * r); ctx.lineTo(-r * 3.4, k * r * 1.3); ctx.stroke(); }
        break;
      }
      case 'crescent': {
        ctx.rotate(a);
        ctx.beginPath(); ctx.arc(-r * 0.5, 0, r * 1.15, -1.2, 1.2); ctx.arc(-r * 1.0, 0, r * 0.95, 1.05, -1.05, true); ctx.closePath();
        ctx.fillStyle = rgba(lighten(c, 0.35), 0.9); ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = c; ctx.stroke();
        break;
      }
      case 'bubble': {
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = rgba(c, 0.25); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = rgba(c, 0.9); ctx.stroke();
        ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.35, r * 0.28, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
        break;
      }
      case 'ice': {
        ctx.rotate(a);
        ctx.beginPath(); ctx.moveTo(r * 1.8, 0); ctx.lineTo(0, -r * 0.7); ctx.lineTo(-r * 1.2, 0); ctx.lineTo(0, r * 0.7); ctx.closePath();
        ctx.fillStyle = '#d8f7ff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = c; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(-r * 0.8, 0); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
        break;
      }
      case 'fireball': {
        R.glowAt(ctx, 0, 0, '#ff8a1f', r * 3.2, 0.9);
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#ffd25a'; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fillStyle = '#fff6d0'; ctx.fill();
        break;
      }
      default: {
        R.glowAt(ctx, 0, 0, c, r * 3, 0.85);
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = c; ctx.fill();
        ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      }
    }
    ctx.restore();
  }
}

class EmitterAct extends Act { // fires N projectiles one after another
  constructor(sim, f, a, o) {
    super(sim, f, a);
    this.n = o.n; this.every = o.every || 0.08; this.k = 0; this.next = 0; this.o = o; this.spread = o.spread || 0.5;
    if (a && a.cfg && a.cfg.img && a.cfg.img.src) o.imgId = a.cfg.id; // imagen propia de la habilidad
    this.layer = -1;
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0) return false;
    const B = this.o.burst | 0;
    if (this.o.selfSlow && this.k < this.n) f.st.slow = Math.max(f.st.slow, 0.12); // se frena mientras dispara
    while (this.k < this.n && this.t >= this.next) {
      const tg = f.target;
      let base = tg && tg.alive ? Math.atan2(tg.y - f.y, tg.x - f.x) : f.heading;
      const m = B > 1 ? B : this.n, i = B > 1 ? this.k % B : this.k; // en ráfagas el abanico es por ráfaga
      const off = m > 1 ? (i / (m - 1) - 0.5) * this.spread : 0;
      const ang = base + off + (s.rng() - 0.5) * 0.08;
      { const pj = new Projectile(s, f, f.x + Math.cos(ang) * f.r, f.y + Math.sin(ang) * f.r, ang, this.o); pj.fromUlt = !!(this.a && this.a.ult); s.ents.push(pj); }
      s.sfx(this.o.sound || 'shoot', 0.55);
      this.k++; this.next += B > 1 && this.k % B === 0 ? (this.o.burstGap || 0.35) : this.every;
    }
    return this.k < this.n;
  }
}

class ArrowStorm extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 20, 3, 60); this.dmg = +this.cfg.dmg || 24;
    this.win = 2.2; this.spawned = 0; this.arrows = []; this.layer = 2;
    sim.sfx('whoosh', 0.7);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    while (this.spawned < this.n && this.t >= (this.spawned / this.n) * this.win) {
      this.spawned++;
      const side = (s.rng() * 4) | 0, u = 0.08 + s.rng() * 0.84, m = 34;
      let x, y;
      if (side === 0) { x = A.x + m; y = A.y + u * A.h; } else if (side === 1) { x = A.x + A.w - m; y = A.y + u * A.h; }
      else if (side === 2) { x = A.x + u * A.w; y = A.y + m; } else { x = A.x + u * A.w; y = A.y + A.h - m; }
      const en = s.enemiesOf(f);
      let ang;
      if (en.length && s.rng() < 0.7) { const e = en[(s.rng() * en.length) | 0]; ang = Math.atan2(e.y + e.vy * 0.5 - y, e.x + e.vx * 0.5 - x) + (s.rng() - 0.5) * 0.5; }
      else ang = Math.atan2(A.y + A.h / 2 - y, A.x + A.w / 2 - x) + (s.rng() - 0.5) * 1.2;
      this.arrows.push({ x, y, ang, t: 0, done: false });
      if (this.spawned % 4 === 0) s.sfx('whoosh', 0.35);
    }
    for (const ar of this.arrows) {
      if (ar.done) continue;
      ar.t += dt;
      if (ar.t < 0.35) continue;
      const sp = 650;
      ar.x += Math.cos(ar.ang) * sp * dt; ar.y += Math.sin(ar.ang) * sp * dt;
      if (ar.x < A.x - 60 || ar.x > A.x + A.w + 60 || ar.y < A.y - 60 || ar.y > A.y + A.h + 60) { ar.done = true; continue; }
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - ar.x, e.y - ar.y) < e.r + 16) {
          s.damage(e, this.dmg, f, { ranged: true });
          s.knock(e, Math.cos(ar.ang), Math.sin(ar.ang), 220);
          s.fx.sparks(ar.x, ar.y, this.col, 8, 450); s.fx.ring(ar.x, ar.y, this.col, 8, 45, 0.25, 4);
          s.sfx('hit', 0.5);
          ar.done = true; break;
        }
      }
    }
    return this.spawned < this.n || this.arrows.some((a) => !a.done);
  }
  draw(ctx) {
    const stroke = darken(this.col, 0.55);
    for (const ar of this.arrows) {
      if (ar.done) continue;
      const p = sat(ar.t / 0.35);
      ctx.save(); ctx.globalAlpha = p;
      arrowGlyph(ctx, ar.x, ar.y, ar.ang, 50 * easeOutBack(p), this.col, stroke);
      ctx.restore();
    }
  }
}

class SlashAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.moveOverride = true; f.ctrl = this; f.st.channel = 0.3;
    const tg = f.target;
    this.ang = tg ? angTo(f, tg) : f.heading;
    const sp = f.speed * 2.4;
    f.vx = Math.cos(this.ang) * sp; f.vy = Math.sin(this.ang) * sp;
    this.struck = false; this.R = f.r + 150;
    sim.sfx('whoosh', 0.5);
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive) return this.end();
    if (this.t < 0.1 && f.target && f.target.alive) this.ang = turnToward(this.ang, angTo(f, f.target), 6 * dt);
    if (this.t >= 0.1 && !this.struck) {
      this.struck = true; this.sx = f.x; this.sy = f.y;
      if (f.ctrl === this) f.ctrl = null;
      s.sfx('slash', 0.9);
      if (f.bankai && typeof GetsugaWave !== 'undefined') s.ents.push(new GetsugaWave(s, f, this.ang, { dmg: (+this.cfg.dmg || 30) * 0.5, big: 0.55, black: true, col: this.col })); // en Bankai el corte suelta una media luna negra
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const d = dist(f, e);
        if (d <= this.R + e.r * 0.6 && Math.abs(angDiff(this.ang, angTo(f, e))) <= 1.3) {
          const a2 = angTo(f, e);
          s.damage(e, this.cfg.dmg, f, { melee: true });
          s.knock(e, Math.cos(a2), Math.sin(a2), 700);
          s.fx.impact(e.x - Math.cos(a2) * e.r, e.y - Math.sin(a2) * e.r, this.col, a2, true);
          s.sfx('heavy', 0.7); s.shakeIt(7); s.stop(0.04); s.screenFx('hit', e.x, e.y, 0.8, this.col);
        }
      }
    }
    if (this.struck) { this.sx = lerp(this.sx, f.x, 0.3); this.sy = lerp(this.sy, f.y, 0.3); }
    return this.t < 0.5 ? true : this.end();
  }
  draw(ctx) {
    if (!this.struck) return;
    const tt = this.t - 0.1;
    const p = easeOutCubic(tt / 0.12), fade = 1 - sat((tt - 0.12) / 0.26);
    if (fade <= 0) return;
    const R = this.R, a0 = this.ang - 1.25, a1 = a0 + 2.5 * p;
    const cx = this.sx, cy = this.sy;
    const bx = cx - Math.cos(this.ang) * R * 0.32, by = cy - Math.sin(this.ang) * R * 0.32;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.arc(bx, by, R * 0.93, a1 - 0.05, a0 + 0.05, true); ctx.closePath();
    const gr = ctx.createRadialGradient(cx, cy, R * 0.55, cx, cy, R);
    gr.addColorStop(0, rgba(this.col, 0)); gr.addColorStop(0.65, rgba(lighten(this.col, 0.3), 0.85)); gr.addColorStop(1, '#ffffff');
    ctx.fillStyle = gr; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, R, a0, a1); ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.86, a0 + 0.2, a1 - 0.1); ctx.lineWidth = 2.5; ctx.strokeStyle = rgba(this.col, 0.8); ctx.stroke();
    ctx.restore();
  }
}

class SpinAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.dur = clamp(+this.cfg.dur || 2, 0.4, 5); this.total = +this.cfg.dmg || 45;
    f.st.spin = this.dur; f.st.channel = this.dur;
    sim.sfx('spin', 0.8);
    this.layer = -1;
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0) { f.st.spin = 0; return false; }
    for (const e of s.enemiesOf(f)) {
      if (e.st.hidden > 0) continue;
      if (dist(f, e) < f.r * 1.55 + e.r && f.readyHit(e, 'spin', 0.28)) {
        const a2 = angTo(f, e);
        s.damage(e, this.total / 6, f, { melee: true });
        s.knock(e, Math.cos(a2), Math.sin(a2), 300);
        s.fx.sparks(f.x + Math.cos(a2) * f.r, f.y + Math.sin(a2) * f.r, this.col, 6, 600, a2, 1.0);
        s.fx.ripples(f.x + Math.cos(a2) * f.r, f.y + Math.sin(a2) * f.r, lighten(this.col, 0.4), 22);
        s.sfx('hit', 0.6);
      }
    }
    if (s.fx.on && s.frng() < 0.5) {
      const a2 = s.frng() * TAU;
      s.fx.add({ k: 'spark', x: f.x + Math.cos(a2) * f.r * 1.2, y: f.y + Math.sin(a2) * f.r * 1.2, vx: Math.cos(a2 + 1.5) * 500, vy: Math.sin(a2 + 1.5) * 500, life: 0.2, c: lighten(this.col, 0.3), w: 4, drag: 3 });
    }
    return this.t < this.dur;
  }
}

class ShockAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.x = f.x; this.y = f.y; this.R = 430; this.hit = new Set(); this.layer = 0;
    sim.sfx('boom', 0.9); sim.shakeIt(8); sim.screenFx('shock', f.x, f.y, 1, this.col);
    sim.fx.flash(f.x, f.y, this.col, 200); sim.fx.dust(f.x, f.y, '#cfd4dc', 10);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    this.x = f.alive ? f.x : this.x; this.y = f.alive ? f.y : this.y;
    const rad = this.R * easeOutCubic(this.t / 0.45);
    for (const e of s.enemiesOf(f)) {
      if (this.hit.has(e) || e.st.hidden > 0) continue;
      const d = Math.hypot(e.x - this.x, e.y - this.y);
      if (d <= rad + e.r * 0.5) {
        this.hit.add(e);
        const a2 = Math.atan2(e.y - this.y, e.x - this.x);
        s.damage(e, this.cfg.dmg, f, { melee: true });
        s.knock(e, Math.cos(a2), Math.sin(a2), 1000);
        s.fx.impact(e.x, e.y, this.col, a2, false);
        s.sfx('hit', 0.8);
      }
    }
    return this.t < 0.6;
  }
  draw(ctx) {
    const p = easeOutCubic(this.t / 0.45), rad = this.R * p, fade = 1 - sat(this.t / 0.6);
    ctx.save();
    ctx.globalAlpha = fade * 0.12; ctx.fillStyle = this.col;
    ctx.beginPath(); ctx.arc(this.x, this.y, rad, 0, TAU); ctx.fill();
    ctx.globalAlpha = fade; ctx.lineWidth = 26 * (1 - p) + 4; ctx.strokeStyle = rgba(this.col, 0.85); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(this.x, this.y, rad * 0.86, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}

class MeteorAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 1, 1, 6); this.dmg = +this.cfg.dmg || 110; this.R = 150;
    this.strikes = [];
    for (let k = 0; k < this.n; k++) this.strikes.push({ t0: k * 0.38, x: 0, y: 0, locked: false, done: false, started: false, tgt: null });
    this.layer = 2;
    sim.sfx('charge', 0.5);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    for (const st of this.strikes) {
      if (st.done) continue;
      const lt = this.t - st.t0;
      if (lt < 0) continue;
      if (!st.started) {
        st.started = true;
        const en = s.enemiesOf(f);
        st.tgt = en.length ? (st.t0 === 0 && f.target && f.target.alive ? f.target : en[(s.rng() * en.length) | 0]) : null;
        st.x = st.tgt ? st.tgt.x : A.x + A.w / 2; st.y = st.tgt ? st.tgt.y : A.y + A.h / 2;
        if (st.t0 > 0) { st.x += (s.rng() - 0.5) * 140; st.y += (s.rng() - 0.5) * 140; }
      }
      if (lt < 0.55 && st.tgt && st.tgt.alive) { st.x = lerp(st.x, st.tgt.x, 0.15); st.y = lerp(st.y, st.tgt.y, 0.15); }
      st.x = clamp(st.x, A.x + 40, A.x + A.w - 40); st.y = clamp(st.y, A.y + 40, A.y + A.h - 40);
      if (lt >= 0.95) {
        st.done = true;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          const d = Math.hypot(e.x - st.x, e.y - st.y);
          if (d < this.R + e.r) {
            const a2 = Math.atan2(e.y - st.y, e.x - st.x);
            s.damage(e, this.dmg * (1 - 0.45 * sat(d / (this.R + e.r))), f, { aoe: true });
            s.knock(e, Math.cos(a2), Math.sin(a2), 800);
          }
        }
        s.fx.flash(st.x, st.y, '#ffd25a', 260, 0.3); s.fx.flash(st.x, st.y, '#ffffff', 140, 0.15);
        s.fx.ring(st.x, st.y, '#ff8a1f', 20, this.R * 1.4, 0.45, 14);
        s.fx.embers(st.x, st.y, this.col, 26, 650); s.fx.smoke(st.x, st.y, '#9a9ca3', 5, 60, 200);
        s.fx.shards(st.x, st.y, '#6b5a4a', 8, 520, 12);
        s.decal(st.x, st.y, this.R * 0.8, 2.5);
        s.sfx('explosion', 0.9); s.shakeIt(14); s.screenFx('boom', st.x, st.y, 1, this.col);
      }
    }
    return this.strikes.some((x) => !x.done);
  }
  draw(ctx, R) {
    for (const st of this.strikes) {
      if (st.done || !st.started) continue;
      const lt = this.t - st.t0;
      // reticle
      const p = sat(lt / 0.95);
      ctx.save();
      ctx.translate(st.x, st.y);
      ctx.strokeStyle = '#e0283a'; ctx.globalAlpha = 0.85;
      const rr = lerp(this.R * 0.9, this.R * 0.45, easeOutCubic(p));
      ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
      ctx.lineWidth = 3; ctx.rotate(lt * 2);
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(rr - 14, 0); ctx.lineTo(rr + 14, 0); ctx.stroke(); }
      ctx.globalAlpha = 0.12 + 0.12 * Math.sin(lt * 30); ctx.fillStyle = '#e0283a'; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.fill();
      ctx.restore();
      // falling rock
      if (lt > 0.5) {
        const q = sat((lt - 0.5) / 0.45);
        const mx = lerp(st.x + 380, st.x, q * q), my = lerp(st.y - 760, st.y, q * q);
        const ang = Math.atan2(st.y - (st.y - 760), st.x - (st.x + 380));
        ctx.save(); ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const tt = i / 6;
          ctx.globalAlpha = 0.5 * (1 - tt);
          ctx.strokeStyle = i < 2 ? '#fff0a0' : '#ff7a1f'; ctx.lineWidth = 40 * (1 - tt);
          ctx.beginPath(); ctx.moveTo(mx - Math.cos(ang) * tt * 160, my - Math.sin(ang) * tt * 160); ctx.lineTo(mx - Math.cos(ang) * (tt + 0.2) * 160, my - Math.sin(ang) * (tt + 0.2) * 160); ctx.stroke();
        }
        ctx.restore();
        R.glow(mx, my, '#ff8a1f', 110, 0.9);
        ctx.beginPath(); ctx.arc(mx, my, 26, 0, TAU); ctx.fillStyle = '#5b4636'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffb02e'; ctx.stroke();
      }
    }
  }
}

class ShieldAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    const dur = clamp(+this.cfg.dur || 3, 0.5, 8);
    f.st.shield = dur; f.st.shieldRed = clamp((+this.cfg.dmg || 75) / 100, 0.1, 1); f.shieldCol = this.col;
    sim.sfx('shield', 0.8); sim.screenFx('shield', f.x, f.y, 1, this.col);
    sim.fx.ring(f.x, f.y, this.col, f.r, f.r * 2.4, 0.35, 6);
    this.layer = -1;
  }
  update() { return false; }
}

class HealAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.amount = Math.max(1, +this.cfg.dmg || 140); this.dur = 1.5; this.layer = -1;
    sim.sfx('heal', 0.8); sim.screenFx('heal', f.x, f.y, 1, '#3ddc84');
    sim.fx.ring(f.x, f.y, '#3ddc84', f.r, f.r * 2.2, 0.4, 6);
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive) return false;
    s.heal(f, this.amount * dt / this.dur, true);
    f.healGlow = 0.3;
    if (s.fx.on && s.frng() < 0.35) s.fx.plus(f.x, f.y - f.r * 0.4, this.col || '#3ddc84', 1, f.r);
    return this.t < this.dur;
  }
}

class BlinkAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.moveOverride = true; f.ctrl = this; f.st.channel = 0.5;
    this.fx0 = f.x; this.fy0 = f.y; this.done = false; this.tx = f.x; this.ty = f.y;
    f.st.hidden = 0.22;
    sim.fx.ghost(f, 0.6, 0.4);
    sim.fx.sparkle(f.x, f.y, this.col, 6, f.r);
    sim.sfx('blink', 0.8); sim.screenFx('blink', f.x, f.y, 1, this.col);
  }
  update(dt) {
    const f = this.f, s = this.sim, A = s.arena;
    this.t += dt;
    if (!f.alive) return this.end();
    f.vx = 0; f.vy = 0;
    if (this.t >= 0.22 && !this.done) {
      this.done = true;
      const tg = f.target && f.target.alive ? f.target : s.nearestEnemy(f, f.x, f.y);
      if (tg) {
        let a2 = Math.atan2(tg.y - this.fy0, tg.x - this.fx0);
        let nx = tg.x + Math.cos(a2) * (tg.r + f.r + 14), ny = tg.y + Math.sin(a2) * (tg.r + f.r + 14);
        nx = clamp(nx, A.x + f.r, A.x + A.w - f.r); ny = clamp(ny, A.y + f.r, A.y + A.h - f.r);
        f.x = nx; f.y = ny; this.tx = nx; this.ty = ny;
        const back = Math.atan2(tg.y - ny, tg.x - nx);
        s.damage(tg, this.cfg.dmg, f, { melee: true });
        s.knock(tg, Math.cos(back), Math.sin(back), 750);
        s.fx.impact(tg.x - Math.cos(back) * tg.r, tg.y - Math.sin(back) * tg.r, this.col, back, true);
        s.sfx('slash', 0.9); s.shakeIt(6); s.stop(0.04);
        this.slashAng = back;
        f.vx = Math.cos(back + Math.PI) * f.speed; f.vy = Math.sin(back + Math.PI) * f.speed;
      }
      f.st.hidden = 0;
      s.fx.ring(f.x, f.y, this.col, f.r * 0.5, f.r * 2, 0.3, 5);
      if (f.ctrl === this) f.ctrl = null;
    }
    return this.t < 0.6 ? true : this.end();
  }
  draw(ctx) {
    if (!this.done) return;
    const fade = 1 - sat((this.t - 0.22) / 0.38);
    ctx.save(); ctx.globalAlpha = fade;
    ctx.setLineDash([4, 14]); ctx.lineCap = 'round'; ctx.lineWidth = 7; ctx.strokeStyle = this.col;
    ctx.beginPath(); ctx.moveTo(this.fx0, this.fy0); ctx.lineTo(this.tx, this.ty); ctx.stroke();
    ctx.setLineDash([]);
    if (this.slashAng != null) {
      const R = this.f.r + 70, a = this.slashAng, cx = this.tx, cy = this.ty;
      ctx.beginPath(); ctx.arc(cx, cy, R, a - 1, a + 1); ctx.arc(cx - Math.cos(a) * 26, cy - Math.sin(a) * 26, R * 0.92, a + 0.95, a - 0.95, true); ctx.closePath();
      ctx.fillStyle = rgba(lighten(this.col, 0.4), 0.85); ctx.fill();
    }
    ctx.restore();
  }
}

class LightningAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 3, 1, 8); this.dmg = +this.cfg.dmg || 55;
    this.strikes = []; this.k = 0; this.layer = 2;
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    while (this.k < this.n && this.t >= this.k * 0.3) {
      const tg = f.target && f.target.alive ? f.target : s.nearestEnemy(f, f.x, f.y);
      const x = tg ? tg.x : A.x + A.w / 2, y = tg ? tg.y : A.y + A.h / 2;
      this.strikes.push({ x, y, t0: this.t, hit: false, pts: null, br: [] });
      this.k++;
    }
    for (const st of this.strikes) {
      const lt = this.t - st.t0;
      if (!st.hit && lt >= 0.3) {
        st.hit = true;
        const sx = clamp(st.x + (s.frng() - 0.5) * 240, A.x + 10, A.x + A.w - 10);
        st.pts = [[sx, A.y]];
        const segs = 10;
        for (let i = 1; i < segs; i++) { const t = i / segs; st.pts.push([lerp(sx, st.x, t) + (s.frng() - 0.5) * 70, lerp(A.y, st.y, t)]); }
        st.pts.push([st.x, st.y]);
        for (let b = 0; b < 2; b++) {
          const i = 3 + ((s.frng() * 5) | 0), p0 = st.pts[i]; const br = [p0]; let ang = Math.PI / 2 + (s.frng() - 0.5) * 1.6;
          for (let j = 1; j < 4; j++) br.push([br[j - 1][0] + Math.cos(ang) * 50, br[j - 1][1] + Math.sin(ang) * 50 + (s.frng() - 0.5) * 30]);
          st.br.push(br);
        }
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          if (Math.hypot(e.x - st.x, e.y - st.y) < e.r + 40) {
            s.damage(e, this.dmg, f, { aoe: true });
            e.st.stun = Math.max(e.st.stun, 0.08);
            s.fx.sparks(e.x, e.y, this.col, 12, 650);
          }
        }
        s.fx.flash(st.x, st.y, this.col, 220, 0.25); s.fx.ring(st.x, st.y, this.col, 10, 120, 0.3, 6);
        s.fx.sparks(st.x, st.y, '#ffffff', 10, 500);
        s.decal(st.x, st.y, 40, 1.5);
        s.flashIt(0.16, this.col); s.sfx('zap', 0.9); s.shakeIt(6); s.screenFx('zap', st.x, st.y, 1, this.col);
      }
    }
    return this.k < this.n || this.strikes.some((st) => this.t - st.t0 < 0.54);
  }
  draw(ctx, R) {
    for (const st of this.strikes) {
      const lt = this.t - st.t0;
      if (lt < 0.3) {
        ctx.save(); ctx.globalAlpha = 0.65; ctx.strokeStyle = this.col; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(st.x, st.y, 80 * (1 - lt / 0.3) + 24, 0, TAU); ctx.stroke();
        ctx.globalAlpha = 0.15; ctx.fillStyle = this.col; ctx.fill(); ctx.restore();
        continue;
      }
      if (!st.pts || lt > 0.54) continue;
      const fade = 1 - (lt - 0.3) / 0.24;
      const flick = (Math.floor(lt * 40) % 2) ? 1 : 0.65;
      const path = (pts) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); };
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalAlpha = fade * flick * 0.5; ctx.strokeStyle = this.col; ctx.lineWidth = 22; path(st.pts); ctx.stroke();
      ctx.globalAlpha = fade * flick; ctx.lineWidth = 9; path(st.pts); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; path(st.pts); ctx.stroke();
      ctx.lineWidth = 3; ctx.strokeStyle = this.col; st.br.forEach((b) => { path(b); ctx.stroke(); });
      ctx.restore();
    }
  }
}

class ConeAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.tele = 0.45; this.dur = clamp(+this.cfg.dur || 1.3, 0.4, 4); this.total = +this.cfg.dmg || 130;
    this.half = 0.42; this.range = 500; this.tick = 0; this.layer = 0;
    this.ang = f.target ? angTo(f, f.target) : f.heading;
    f.st.channel = this.tele + this.dur; f.channelSlow = 0.4;
    this.started = false;
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0 || f.st.stun > 0) return this.end();
    if (f.target && f.target.alive) this.ang = turnToward(this.ang, angTo(f, f.target), (this.t < this.tele ? 4 : 0.7) * dt);
    if (f.weapon) f.weapon.lockAng = this.ang;
    if (this.t < this.tele) return true;
    if (!this.started) { this.started = true; s.sfx('fire', 0.9, { dur: this.dur }); }
    if (this.t < this.tele + this.dur) {
      const fire = this.col;
      if (s.fx.on) for (let i = 0; i < 4; i++) {
        const a = this.ang + (s.frng() - 0.5) * 2 * this.half * 0.85, sp = 700 + s.frng() * 300;
        const hot = s.frng();
        s.fx.add({ k: 'puff', x: f.x + Math.cos(this.ang) * f.r, y: f.y + Math.sin(this.ang) * f.r, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55, s0: 26, s1: 110, c: hot < 0.3 ? '#ffd25a' : hot < 0.75 ? fire : darken(fire, 0.2), c2: '#9a8f8a', a: 0.8, drag: 1.4 });
      }
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = 0.12;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          if (pointInSector(e.x, e.y, f.x, f.y, this.ang, this.half + Math.atan2(e.r, Math.max(1, dist(f, e))), this.range + e.r)) {
            s.damage(e, this.total * 0.12 / this.dur, f, { quiet: true });
            s.knock(e, Math.cos(this.ang), Math.sin(this.ang), 90);
          }
        }
      }
      return true;
    }
    return this.end();
  }
  draw(ctx) {
    const f = this.f;
    const p = this.t < this.tele ? this.t / this.tele : 1 - sat((this.t - this.tele) / this.dur);
    ctx.save();
    ctx.globalAlpha = 0.18 + 0.14 * (this.t < this.tele ? Math.sin(this.t * 30) * 0.5 + 0.5 : 0.3);
    ctx.globalAlpha *= this.t < this.tele ? 1 : p;
    ctx.fillStyle = '#ff6b8b';
    ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, this.range, this.ang - this.half, this.ang + this.half); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = this.t < this.tele ? 0.8 : 0.3 * p; ctx.strokeStyle = '#e0283a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.restore();
  }
}

class SniperAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.charge = 1.15; this.lockAt = 0.9; this.fired = false; this.layer = 2;
    this.ang = f.target ? angTo(f, f.target) : f.heading;
    f.st.channel = this.charge + 0.1; f.channelSlow = 0.5;
    sim.sfx('charge', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0 || f.st.stun > 0) return this.end();
    if (this.t < this.lockAt && f.target && f.target.alive) this.ang = turnToward(this.ang, angTo(f, f.target), 5 * dt);
    if (f.weapon) f.weapon.lockAng = this.ang;
    const c = Math.cos(this.ang), sn = Math.sin(this.ang);
    this.len = rayToRect(f.x, f.y, c, sn, A);
    if (this.t >= this.charge && !this.fired) {
      this.fired = true;
      let best = null, bt = 1e9;
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const q = distToSeg(e.x, e.y, f.x, f.y, f.x + c * this.len, f.y + sn * this.len);
        if (q.d < e.r + 6 && q.t < bt) { bt = q.t; best = e; }
      }
      this.sx = f.x; this.sy = f.y;
      if (best) {
        const hx = best.x - c * best.r, hy = best.y - sn * best.r;
        this.hx = hx; this.hy = hy;
        s.damage(best, this.cfg.dmg, f, { ranged: true });
        s.knock(best, c, sn, 950);
        s.fx.impact(hx, hy, '#ff3b4f', this.ang, true);
        s.stop(0.06);
      } else { this.hx = f.x + c * this.len; this.hy = f.y + sn * this.len; s.fx.sparks(this.hx, this.hy, '#ff3b4f', 10, 500); }
      s.sfx('snipe', 1); s.shakeIt(10); s.screenFx('snipe', this.hx, this.hy, 1, '#ff3b4f');
      f.vx -= c * 300; f.vy -= sn * 300;
    }
    return this.t < this.charge + 0.3 ? true : this.end();
  }
  draw(ctx) {
    const f = this.f;
    const c = Math.cos(this.ang), sn = Math.sin(this.ang);
    if (!this.fired) {
      const locked = this.t >= this.lockAt;
      ctx.save();
      ctx.globalAlpha = locked ? (Math.floor(this.t * 30) % 2 ? 1 : 0.4) : 0.8;
      ctx.setLineDash([16, 12]); ctx.lineDashOffset = -this.t * 120;
      ctx.lineWidth = 4; ctx.strokeStyle = '#e0283a';
      ctx.beginPath(); ctx.moveTo(f.x + c * f.r, f.y + sn * f.r); ctx.lineTo(f.x + c * (this.len || 0), f.y + sn * (this.len || 0)); ctx.stroke();
      ctx.setLineDash([]);
      const tg = f.target;
      if (tg && tg.alive) {
        ctx.translate(tg.x, tg.y); ctx.rotate(this.t * 3);
        const rr = tg.r + 18;
        ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, rr, 0, TAU); ctx.stroke();
        for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(rr - 12, 0); ctx.lineTo(rr + 12, 0); ctx.stroke(); }
      }
      ctx.restore();
      return;
    }
    const fade = 1 - sat((this.t - this.charge) / 0.3);
    ctx.save(); ctx.lineCap = 'round';
    ctx.globalAlpha = fade * 0.5; ctx.strokeStyle = '#ff3b4f'; ctx.lineWidth = 24;
    ctx.beginPath(); ctx.moveTo(this.sx, this.sy); ctx.lineTo(this.hx, this.hy); ctx.stroke();
    ctx.globalAlpha = fade; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.stroke();
    ctx.restore();
  }
}

class OrbitAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 3, 1, 8); this.dur = clamp(+this.cfg.dur || 5, 1, 12);
    this.dmg = +this.cfg.dmg || 28; this.spinA = 0; this.layer = 2; this.trails = [];
    sim.sfx('zone', 0.6);
  }
  pos(k) {
    const f = this.f, R = f.r * 2.2, a = this.spinA + k * TAU / this.n;
    return { x: f.x + Math.cos(a) * R, y: f.y + Math.sin(a) * R };
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt; this.spinA += dt * 4.2;
    if (!f.alive) return false;
    for (let k = 0; k < this.n; k++) {
      const p = this.pos(k);
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + 18 && f.readyHit(e, 'orb' + k, 0.45)) {
          const a2 = Math.atan2(e.y - p.y, e.x - p.x);
          s.damage(e, this.dmg, f, {});
          s.knock(e, Math.cos(a2), Math.sin(a2), 380);
          s.fx.sparks(p.x, p.y, this.col, 8, 500); s.fx.ring(p.x, p.y, this.col, 8, 50, 0.25, 4);
          s.sfx('hit', 0.6);
        }
      }
    }
    return this.t < this.dur;
  }
  draw(ctx, R) {
    const fade = Math.min(sat(this.t / 0.25), sat((this.dur - this.t) / 0.3));
    for (let k = 0; k < this.n; k++) {
      ctx.save(); ctx.globalAlpha = fade;
      const f = this.f, Rr = f.r * 2.2;
      ctx.lineCap = 'round';
      const a = this.spinA + k * TAU / this.n;
      ctx.beginPath(); ctx.arc(f.x, f.y, Rr, a - 0.7, a); ctx.strokeStyle = rgba(this.col, 0.35); ctx.lineWidth = 12; ctx.stroke();
      const p = this.pos(k);
      R.glow(p.x, p.y, this.col, 70, 0.9);
      ctx.beginPath(); ctx.arc(p.x, p.y, 15, 0, TAU); ctx.fillStyle = this.col; ctx.fill();
      ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
      ctx.restore();
    }
  }
}

class DrainAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.tg = f.target; this.dur = clamp(+this.cfg.dur || 2.2, 0.5, 6); this.total = +this.cfg.dmg || 110;
    this.tick = 0; this.layer = 1;
    sim.sfx('drain', 0.8, { dur: this.dur });
  }
  update(dt) {
    const s = this.sim, f = this.f, tg = this.tg;
    this.t += dt;
    if (!f.alive || !tg || !tg.alive || dist(f, tg) > 780 || tg.st.hidden > 0 || f.st.frozen > 0) return false;
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.1;
      const got = s.damage(tg, this.total * 0.1 / this.dur, f, { quiet: true });
      s.heal(f, got, true);
    }
    if (s.fx.on && s.frng() < 0.7) {
      const u = s.frng();
      s.fx.add({ k: 'dot', x: lerp(tg.x, f.x, u), y: lerp(tg.y, f.y, u), vx: (f.x - tg.x) * 1.6, vy: (f.y - tg.y) * 1.6, life: 0.3, s0: 8, s1: 2, c: s.frng() < 0.5 ? this.col : '#3ddc84' });
    }
    return this.t < this.dur;
  }
  draw(ctx) {
    const f = this.f, tg = this.tg;
    if (!tg) return;
    const fade = Math.min(sat(this.t / 0.15), sat((this.dur - this.t) / 0.2));
    const dx = f.x - tg.x, dy = f.y - tg.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    ctx.save(); ctx.globalAlpha = fade; ctx.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const u = i / 30, w = Math.sin(u * Math.PI) * Math.sin(u * 14 - this.t * 18 + pass * 2) * 18;
        const x = tg.x + dx * u + nx * w, y = tg.y + dy * u + ny * w;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.strokeStyle = pass ? '#ffffff' : this.col; ctx.lineWidth = pass ? 3 : 10; ctx.globalAlpha = fade * (pass ? 0.9 : 0.6); ctx.stroke();
    }
    ctx.restore();
  }
}

class ClonesAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 2, 1, 6); this.dmg = +this.cfg.dmg || 45; this.layer = 1;
    const tg = f.target; const base = tg ? angTo(f, tg) : f.heading;
    this.clones = [];
    for (let k = 0; k < this.n; k++) {
      const side = (k % 2 ? 1 : -1) * (1 + Math.floor(k / 2) * 0.6);
      const a2 = base + side * Math.PI / 2;
      this.clones.push({ x: f.x + Math.cos(a2) * f.r * 2, y: f.y + Math.sin(a2) * f.r * 2, vx: 0, vy: 0, delay: 0.25 + k * 0.08, hit: false, trail: [], gone: 0 });
    }
    sim.fx.ghost(f, 0.5, 0.3);
    sim.sfx('blink', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    let alive = false;
    for (const c of this.clones) {
      if (c.gone >= 0.3) continue;
      alive = true;
      if (c.hit || this.t > c.delay + 0.7) { c.gone += dt; continue; }
      if (this.t < c.delay) continue;
      if (!c.launched) {
        c.launched = true;
        const tg = f.target && f.target.alive ? f.target : s.nearestEnemy(f, c.x, c.y);
        const a2 = tg ? Math.atan2(tg.y - c.y, tg.x - c.x) : 0;
        c.vx = Math.cos(a2) * 1400; c.vy = Math.sin(a2) * 1400;
        s.sfx('dash', 0.5);
      }
      c.x += c.vx * dt; c.y += c.vy * dt;
      c.x = clamp(c.x, A.x + f.r, A.x + A.w - f.r); c.y = clamp(c.y, A.y + f.r, A.y + A.h - f.r);
      if (s.fx.on) { c.trail.unshift([c.x, c.y]); if (c.trail.length > 10) c.trail.pop(); }
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - c.x, e.y - c.y) < e.r + f.r * 0.9) {
          const a2 = Math.atan2(c.vy, c.vx);
          s.damage(e, this.dmg, f, { melee: true });
          s.knock(e, Math.cos(a2), Math.sin(a2), 500);
          s.fx.impact(e.x - Math.cos(a2) * e.r, e.y - Math.sin(a2) * e.r, f.color, a2, false);
          s.sfx('hit', 0.8);
          c.hit = true; break;
        }
      }
    }
    return alive;
  }
  draw(ctx, R) {
    const f = this.f;
    for (const c of this.clones) {
      if (c.gone >= 0.3 || this.t < 0.02) continue;
      const a = (1 - c.gone / 0.3) * Math.min(1, this.t / 0.15);
      if (c.trail.length > 2) R.comet(ctx, c.trail, f.r * 0.9, f.color, a * 0.7);
      ctx.save(); ctx.globalAlpha = 0.6 * a;
      R.drawAvatar(ctx, f, c.x, c.y, f.r, 'base');
      ctx.globalAlpha = 0.35 * a; ctx.beginPath(); ctx.arc(c.x, c.y, f.r, 0, TAU); ctx.fillStyle = f.color; ctx.fill();
      ctx.restore();
    }
  }
}

class ZoneAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    const tg = f.target && f.target.alive ? f.target : f;
    const A = sim.arena;
    this.R = 235;
    this.x = clamp(tg.x, A.x + 60, A.x + A.w - 60); this.y = clamp(tg.y, A.y + 60, A.y + A.h - 60);
    this.dur = clamp(+this.cfg.dur || 3, 0.8, 8); this.total = +this.cfg.dmg || 120; this.tick = 0.3; this.layer = 0;
    sim.sfx('zone', 0.9);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.t > 0.3 && this.t < 0.3 + this.dur) {
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = 0.25;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          if (Math.hypot(e.x - this.x, e.y - this.y) < this.R + e.r * 0.4) {
            s.damage(e, this.total * 0.25 / this.dur, f, { quiet: true });
            e.st.slow = Math.max(e.st.slow, 0.35);
            s.fx.sparkle(e.x, e.y, this.col, 2, e.r);
          }
        }
      }
    }
    return this.t < 0.3 + this.dur + 0.35;
  }
  draw(ctx) {
    const appear = easeOutBack(this.t / 0.3), fade = 1 - sat((this.t - 0.3 - this.dur) / 0.35);
    const R = this.R * appear;
    ctx.save();
    ctx.globalAlpha = 0.22 * fade; ctx.fillStyle = this.col;
    ctx.beginPath(); ctx.arc(this.x, this.y, R, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.95 * fade; ctx.lineWidth = 9; ctx.strokeStyle = this.col; ctx.stroke();
    ctx.globalAlpha = 0.7 * fade; ctx.lineWidth = 3; ctx.strokeStyle = lighten(this.col, 0.5);
    ctx.beginPath(); ctx.arc(this.x, this.y, R * 0.9, 0, TAU); ctx.stroke();
    ctx.translate(this.x, this.y); ctx.rotate(this.t * 0.8);
    ctx.globalAlpha = 0.5 * fade; ctx.strokeStyle = this.col; ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) { ctx.rotate(TAU / 16); ctx.beginPath(); ctx.moveTo(R * 0.78, 0); ctx.lineTo(R * 0.86, 0); ctx.stroke(); }
    ctx.restore();
  }
}
