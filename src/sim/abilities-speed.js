// ===================== Velocidad pura (ataque teledirigido, giro supersónico, vuelta veloz, golpes supersónicos) =====================
// ---------- velocidad pura (estilo erizo de los videos) ----------
function speedHit(s, f, e, dmg, col, force) {
  const ang = angTo(f, e), hx = f.x + Math.cos(ang) * f.r, hy = f.y + Math.sin(ang) * f.r;
  s.damage(e, dmg, f, { melee: true }); s.knock(e, Math.cos(ang), Math.sin(ang), force);
  s.fx.impact(hx, hy, col, ang, true); s.fx.streaks(hx, hy, col, ang, 10);
  s.sfx('heavy', 0.8); s.shakeIt(7); s.stop(0.045); s.screenFx('hit', hx, hy, 1, col);
  return ang;
}
class HomingAct extends Act { // salta hecho bolita y se lanza directo al rival (varias veces)
  constructor(sim, f, a) {
    super(sim, f, a); this.moveOverride = true; f.ctrl = this; this.n = clamp(a.cfg.count | 0 || 3, 1, 8); this.hits = 0; this.ph = 'hop'; this.pt = 0; this.misses = 0;
    this.dmg = (+this.cfg.dmg || 45) / this.n; sim.sfx('spin', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, tg = f.target && f.target.alive ? f.target : null;
    this.t += dt; this.pt += dt;
    if (!f.alive || f.st.frozen > 0 || f.st.stun > 0 || !tg) return this.end();
    f.ballT = 0.15; f.st.channel = 0.1;
    if (this.ph === 'hop') { // pausa en el aire, girando
      f.vx *= Math.exp(-12 * dt); f.vy *= Math.exp(-12 * dt);
      if (this.pt >= (this.hits ? 0.1 : 0.2)) { this.ph = 'dash'; this.pt = 0; const an = angTo(f, tg); f.vx = Math.cos(an) * 2700; f.vy = Math.sin(an) * 2700; s.sfx('dash', 0.8); s.fx.ring(f.x, f.y, this.col, f.r, f.r * 2.4, 0.25, 6); }
      return true;
    }
    // dash teledirigido
    const h = turnToward(Math.atan2(f.vy, f.vx), angTo(f, tg), 9 * dt); f.vx = Math.cos(h) * 2700; f.vy = Math.sin(h) * 2700;
    if (dist(f, tg) < f.r + tg.r + 8) {
      const ang = speedHit(s, f, tg, this.dmg, this.col, 650); this.hits++;
      f.vx = -Math.cos(ang) * 900 + (s.rng() - 0.5) * 500; f.vy = -Math.sin(ang) * 900 - 300;
      if (this.hits >= this.n) return this.end();
      this.ph = 'hop'; this.pt = 0; return true;
    }
    if (this.pt > 0.55) { if (++this.misses > 1) return this.end(); this.ph = 'hop'; this.pt = 0; }
    return true;
  }
  end() { this.f.ballT = 0; this.f.st.channel = 0; return super.end(); }
}
class SpinDashAct extends Act { // carga el giro y sale disparado rebotando por la arena
  constructor(sim, f, a) {
    super(sim, f, a); this.moveOverride = true; f.ctrl = this; this.rev = 0.55; this.dur = clamp(+this.cfg.dur || 1.6, 0.5, 4); this.cd = new Map(); this.launched = false;
    sim.sfx('charge', 0.8);
  }
  update(dt) {
    const s = this.sim, f = this.f, tg = f.target && f.target.alive ? f.target : null;
    this.t += dt;
    if (!f.alive || f.st.frozen > 0) return this.end();
    f.ballT = 0.15; f.st.channel = 0.1;
    if (this.t < this.rev) { // revoluciones: polvo y chispas
      f.vx *= Math.exp(-14 * dt); f.vy *= Math.exp(-14 * dt);
      if (s.fx.on && Math.floor(this.t * 20) !== Math.floor((this.t - dt) * 20)) { s.fx.dust(f.x, f.y + f.r * 0.8, '#c9ced8', 2); s.fx.sparks(f.x, f.y, this.col, 2, 300); }
      return true;
    }
    if (!this.launched) { this.launched = true; const an = tg ? angTo(f, tg) : f.heading; f.vx = Math.cos(an) * 2300; f.vy = Math.sin(an) * 2300; s.sfx('dash', 1); s.shakeIt(6); s.screenFx('burst', f.x, f.y, 0.8, this.col); }
    const sp = Math.hypot(f.vx, f.vy) || 1; f.vx *= 2300 / sp; f.vy *= 2300 / sp;
    for (const e of s.enemiesOf(f)) {
      if (e.st.hidden > 0 || dist(f, e) > f.r + e.r + 8 || s.t < (this.cd.get(e.idx) || 0)) continue;
      this.cd.set(e.idx, s.t + 0.35); speedHit(s, f, e, +this.cfg.dmg || 30, this.col, 900);
    }
    return this.t < this.rev + this.dur ? true : this.end();
  }
  end() { this.f.ballT = 0; this.f.st.channel = 0; return super.end(); }
}
class LoopAct extends Act { // da una vuelta enorme alrededor del rival y lo golpea al cerrar el círculo
  constructor(sim, f, a) {
    super(sim, f, a); this.moveOverride = true; f.ctrl = this; this.layer = 0; this.trail = []; this.ph = 'loop';
    const tg = f.target && f.target.alive ? f.target : null; this.tg = tg;
    this.cx = tg ? tg.x : f.x; this.cy = tg ? tg.y : f.y; this.R = clamp(tg ? dist(f, tg) : 250, 200, 300); this.a0 = tg ? Math.atan2(f.y - tg.y, f.x - tg.x) : 0; this.dir = sim.rng() < 0.5 ? -1 : 1;
    sim.sfx('whoosh', 0.9);
  }
  update(dt) {
    const s = this.sim, f = this.f, e = this.tg, A = s.arena;
    this.t += dt;
    if (this.fading) return this.t - this.endT < 0.9;
    if (!f.alive || !e || !e.alive || f.st.frozen > 0) return this.end();
    f.ballT = 0.15; f.st.channel = 0.1;
    if (this.ph === 'loop') {
      const p = sat(this.t / 0.6), an = this.a0 + this.dir * p * TAU * 0.92;
      this.cx = lerp(this.cx, e.x, 0.08); this.cy = lerp(this.cy, e.y, 0.08);
      const nx = clamp(this.cx + Math.cos(an) * this.R, A.x + f.r, A.x + A.w - f.r), ny = clamp(this.cy + Math.sin(an) * this.R, A.y + f.r, A.y + A.h - f.r);
      f.vx = (nx - f.x) / dt; f.vy = (ny - f.y) / dt; f.x = nx; f.y = ny;
      if (s.fx.on) this.trail.push([f.x, f.y, this.t]);
      if (p >= 1) { this.ph = 'strike'; const an2 = angTo(f, e); f.vx = Math.cos(an2) * 2800; f.vy = Math.sin(an2) * 2800; s.sfx('dash', 1); }
      return true;
    }
    const h = turnToward(Math.atan2(f.vy, f.vx), angTo(f, e), 10 * dt); f.vx = Math.cos(h) * 2800; f.vy = Math.sin(h) * 2800;
    if (dist(f, e) < f.r + e.r + 8) { const ang = speedHit(s, f, e, +this.cfg.dmg || 40, this.col, 1200); e.st.stun = Math.max(e.st.stun, 0.4); f.vx = -Math.cos(ang) * 700; f.vy = -Math.sin(ang) * 700; s.fx.ring(e.x, e.y, this.col, e.r, e.r * 3, 0.35, 10); return this.end(); }
    return this.t < 1.1 ? true : this.end();
  }
  end() { this.f.ballT = 0; this.f.st.channel = 0; if (this.f.ctrl === this) this.f.ctrl = null; this.f.channelSlow = 1; this.fading = true; this.endT = this.t; return this.trail.length > 1; }
  draw(ctx, R) {
    if (this.trail.length < 2) return;
    const now = this.t, P = this.trail.filter((q) => now - q[2] < 0.9);
    if (P.length < 2) return;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const k = 1 - sat((now - P[P.length - 1][2]) / 0.9);
    const path = () => { ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); };
    const g = ctx.createLinearGradient(P[0][0], P[0][1], P[P.length - 1][0], P[P.length - 1][1]);
    g.addColorStop(0, rgba(this.col, 0)); g.addColorStop(1, rgba(this.col, 0.55 * k));
    path(); ctx.strokeStyle = g; ctx.lineWidth = 50; ctx.stroke();
    const g2 = ctx.createLinearGradient(P[0][0], P[0][1], P[P.length - 1][0], P[P.length - 1][1]);
    g2.addColorStop(0, rgba(lighten(this.col, 0.5), 0)); g2.addColorStop(1, rgba(lighten(this.col, 0.5), 0.95 * k));
    path(); ctx.strokeStyle = g2; ctx.lineWidth = 16; ctx.stroke();
    ctx.restore();
  }
}
class RushAct extends Act { // golpes supersónicos desde todos lados
  constructor(sim, f, a) {
    super(sim, f, a); this.moveOverride = true; f.ctrl = this; this.layer = 2; this.n = clamp(a.cfg.count | 0 || 6, 2, 12); this.k = 0; this.next = 0.15; this.lines = []; this.tg = f.target && f.target.alive ? f.target : null;
    this.dmg = (+this.cfg.dmg || 60) / this.n; sim.sfx('charge', 0.7); sim.fx.ghost(f, 0.5, 0.3);
  }
  update(dt) {
    const s = this.sim, f = this.f, e = this.tg, A = s.arena;
    this.t += dt;
    if (!f.alive || !e || !e.alive || f.st.frozen > 0) return this.endRush();
    f.st.channel = 0.1; f.vx = 0; f.vy = 0;
    if (this.k < this.n && this.t >= this.next) {
      this.next = this.t + 0.1; this.k++;
      const an = s.rng() * TAU, d = e.r + f.r + 140, ly = this.liftY ? this.liftY(e) : 0;
      const x0 = clamp(e.x + Math.cos(an) * d, A.x + f.r, A.x + A.w - f.r), y0 = clamp(e.y + Math.sin(an) * d, A.y + f.r, A.y + A.h - f.r);
      const x1 = clamp(e.x - Math.cos(an) * d, A.x + f.r, A.x + A.w - f.r), y1 = clamp(e.y - Math.sin(an) * d, A.y + f.r, A.y + A.h - f.r);
      this.lines.push([x0, y0 - ly, x1, y1 - ly, this.t]);
      f.x = x1; f.y = y1; s.fx.ghost(f, 0.55, 0.25);
      if (ly) s.fx.streaks(e.x, e.y - ly, '#ffffff', an + Math.PI, 6);
      s.damage(e, this.dmg, f, { melee: true }); e.st.stun = Math.max(e.st.stun, 0.25); e.vx *= 0.3; e.vy *= 0.3;
      s.fx.streaks(e.x, e.y, this.col, an + Math.PI, 8); s.fx.sparks(e.x, e.y, '#ffffff', 5, 500);
      s.sfx(this.k % 2 ? 'hit' : 'slash', 0.7); s.shakeIt(5); s.screenFx('whit', e.x, e.y, 1, this.col, -1, an + Math.PI);
      if (this.k === this.n) { if (ly) e.airT = Math.min(e.airT, 0.12); s.knock(e, Math.cos(an + Math.PI), Math.sin(an + Math.PI), 1300); s.stop(0.08); s.sfx('heavy', 1); s.screenFx('hit', e.x, e.y, 1.2, this.col); }
    }
    if (this.k >= this.n && this.t > this.next + 0.05) return this.endRush();
    return true;
  }
  endRush() { const f = this.f; if (f.ctrl === this) f.ctrl = null; f.st.channel = 0; this.ended = this.ended || this.t; return this.t - this.ended < 0.35; }
  draw(ctx, R) {
    ctx.save(); ctx.lineCap = 'round';
    for (const [x0, y0, x1, y1, t0] of this.lines) {
      const k = 1 - sat((this.t - t0) / 0.35); if (k <= 0) continue;
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = this.col; ctx.lineWidth = 34 * k; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.globalAlpha = k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8 * k; ctx.stroke();
    }
    ctx.restore();
  }
}

class WhirlAct extends Act { // corre en círculo alrededor del rival: si queda adentro, lo levanta por el aire
  constructor(sim, f, a) {
    super(sim, f, a); this.moveOverride = true; f.ctrl = this; this.layer = 0; this.trail = []; this.ph = 'run'; this.lifted = null;
    const tg = f.target && f.target.alive ? f.target : null; this.tg = tg;
    const A = sim.arena;
    this.R = 190; this.cx = clamp(tg ? tg.x : f.x, A.x + this.R, A.x + A.w - this.R); this.cy = clamp(tg ? tg.y : f.y, A.y + this.R, A.y + A.h - this.R);
    this.a0 = Math.atan2(f.y - this.cy, f.x - this.cx); this.dir = sim.rng() < 0.5 ? -1 : 1; this.dur = 0.8;
    sim.sfx('whoosh', 0.9); sim.sfx('spin', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, e = this.tg;
    this.t += dt;
    if (!f.alive || !e) return this.finish();
    if (this.ph === 'run') {
      f.ballT = 0.15; f.st.channel = 0.1;
      const p = sat(this.t / this.dur), an = this.a0 + this.dir * p * TAU * 1.6;
      const nx = this.cx + Math.cos(an) * this.R, ny = this.cy + Math.sin(an) * this.R;
      f.vx = (nx - f.x) / dt; f.vy = (ny - f.y) / dt; f.x = nx; f.y = ny;
      if (s.fx.on) this.trail.push([f.x, f.y, this.t]);
      // adentro del círculo el viento lo frena y lo arrastra hacia el centro
      if (e.alive && Math.hypot(e.x - this.cx, e.y - this.cy) < this.R) { e.st.slow = Math.max(e.st.slow, 0.2); e.vx += (this.cx - e.x) * 4 * dt; e.vy += (this.cy - e.y) * 4 * dt; }
      if (p >= 1) {
        this.ph = 'after'; this.t0 = this.t; if (f.ctrl === this) f.ctrl = null; f.st.channel = 0; f.ballT = 0;
        const an2 = an + this.dir * Math.PI / 2; f.vx = Math.cos(an2) * 600; f.vy = Math.sin(an2) * 600;
        if (e.alive && e.st.hidden <= 0 && Math.hypot(e.x - this.cx, e.y - this.cy) < this.R + e.r * 0.5) {
          this.lifted = e; e.airT = e.airMax = 1.1; e.vx *= 0.2; e.vy *= 0.2;
          s.damage(e, (+this.cfg.dmg || 40) * 0.4, f, { tag: 'whirl' });
          s.fx.ring(e.x, e.y, this.col, e.r, this.R, 0.4, 10); s.sfx('whoosh', 1); s.screenFx('tornado', e.x, e.y, 1, this.col);
        }
      }
      return true;
    }
    // cae al piso y le pega
    const e2 = this.lifted;
    if (e2 && e2.alive && e2.airT <= 0 && !this.landed) {
      this.landed = true;
      s.damage(e2, (+this.cfg.dmg || 40) * 0.6, f, { tag: 'whirl' }); e2.st.stun = Math.max(e2.st.stun, 0.3);
      s.fx.dust(e2.x, e2.y + e2.r * 0.7, '#c9ced8', 10); s.fx.ring(e2.x, e2.y, '#ffffff', e2.r, e2.r * 2.8, 0.35, 8); s.shakeIt(9); s.sfx('heavy', 0.9); s.screenFx('stomp', e2.x, e2.y, 0.8, this.col);
    }
    return this.t - this.t0 < 1.3;
  }
  finish() { const f = this.f; if (f.ctrl === this) f.ctrl = null; f.ballT = 0; f.st.channel = 0; return false; }
  draw(ctx, R) {
    const k = this.ph === 'run' ? sat(this.t / 0.15) : 1 - sat((this.t - this.t0) / 0.5);
    if (k > 0) { // la zona del círculo
      ctx.save(); ctx.globalAlpha = 0.18 * k; ctx.fillStyle = this.col; ctx.beginPath(); ctx.arc(this.cx, this.cy, this.R, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.85 * k; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -this.t * 220 * this.dir; ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha = 0.5 * k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + this.t * 6 * this.dir; ctx.beginPath(); ctx.arc(this.cx, this.cy, this.R * (0.35 + 0.1 * (i % 3)), a, a + 0.9); ctx.stroke(); }
      ctx.restore();
    }
    const now = this.t, P = this.trail.filter((q) => now - q[2] < 0.6);
    if (P.length > 1) {
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const g = ctx.createLinearGradient(P[0][0], P[0][1], P[P.length - 1][0], P[P.length - 1][1]);
      g.addColorStop(0, rgba(this.col, 0)); g.addColorStop(1, rgba(lighten(this.col, 0.4), 0.9));
      ctx.beginPath(); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) ctx.lineTo(P[i][0], P[i][1]); ctx.strokeStyle = g; ctx.lineWidth = 34; ctx.stroke();
      ctx.restore();
    }
  }
}
class AirKicksAct extends RushAct { // lo levanta por el aire y lo patea varias veces antes de que caiga
  constructor(sim, f, a) {
    super(sim, f, a);
    const e = this.tg;
    if (e && e.alive) { e.airMax = e.airT = this.n * 0.1 + 0.55; s0(sim, e, this.col); }
    function s0(s, q, c) { s.fx.ring(q.x, q.y, c, q.r, q.r * 2.4, 0.3, 8); s.sfx('whoosh', 0.9); s.screenFx('tornado', q.x, q.y, 0.8, c); }
  }
  liftY(e) { return e.airT > 0 && e.airMax > 0 ? Math.sin(Math.PI * sat(1 - e.airT / e.airMax)) * 120 : 0; }
}
