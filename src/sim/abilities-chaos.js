// ===================== Caos (gravedad, arma voladora, bola loca, paredes de pinchos, rayo encogedor, bomba pegajosa) =====================
// ---------- más habilidades estilo videos ----------
class GravityAct extends Act { // la gravedad tira a los rivales contra el piso
  constructor(sim, f, a) {
    super(sim, f, a); this.dur = clamp(+this.cfg.dur || 3, 1, 8); this.layer = 0; this.hitV = new Map();
    sim.sfx('charge', 0.9); sim.screenFx('vortex', f.x, f.y, 1, this.col); sim.shakeIt(6);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (this.t < this.dur && f.alive) {
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const pv = this.hitV.get(e.idx) || 0;
        e.vy += 3200 * dt;
        const floor = e.y + e.r >= A.y + A.h - 3;
        if (floor && pv > 700) { // golpe contra el piso
          s.damage(e, (+this.cfg.dmg || 50) * clamp(pv / 2600, 0.25, 0.6), f, { aoe: true, tag: 'gravity' }); e.st.stun = Math.max(e.st.stun, 0.25);
          s.fx.dust(e.x, A.y + A.h - 4, '#c9ced8', 8); s.fx.ring(e.x, A.y + A.h - 6, this.col, e.r, e.r * 2.6, 0.3, 8); s.shakeIt(8); s.sfx('bump', 0.9);
          s.screenFx('stomp', e.x, A.y + A.h - 10, 0.8, this.col);
        }
        this.hitV.set(e.idx, e.vy);
      }
    }
    return this.t < this.dur + 0.3;
  }
  draw(ctx, R) {
    if (R.glowPass) return;
    const A = this.sim.arena, k = this.t < this.dur ? sat(this.t / 0.3) : 1 - sat((this.t - this.dur) / 0.3);
    if (k <= 0) return;
    ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    ctx.globalAlpha = 0.14 * k; ctx.fillStyle = this.col; ctx.fillRect(A.x, A.y, A.w, A.h);
    ctx.globalAlpha = 0.35 * k; ctx.strokeStyle = this.col; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { // flechas que caen
      const x = A.x + (i + 0.5) * A.w / 6, y = A.y + ((j / 5 + this.t * 0.9) % 1) * A.h;
      ctx.beginPath(); ctx.moveTo(x - 22, y - 18); ctx.lineTo(x, y + 4); ctx.lineTo(x + 22, y - 18); ctx.stroke();
    }
    ctx.restore();
  }
}
class ThrownWeapon { // el arma sale volando girando y vuelve
  constructor(sim, owner, ang, dmg) {
    this.sim = sim; this.owner = owner; this.layer = 2; this.style = 'throwweapon'; this.dmg = dmg;
    this.x = owner.x; this.y = owner.y; this.vx = Math.cos(ang) * 1350; this.vy = Math.sin(ang) * 1350; this.t = 0; this.rot = 0; this.hit = new Map(); this.trail = [];
    owner.weapon.thrown = true;
  }
  update(dt) {
    const s = this.sim, o = this.owner, A = s.arena, w = o.weapon;
    this.t += dt; this.rot += dt * 22;
    const back = () => { if (w) w.thrown = false; return false; };
    if (!o.alive || this.t > 3.5) return back();
    if (this.t > 0.6) {
      const an = Math.atan2(o.y - this.y, o.x - this.x), k = Math.min(1, (this.t - 0.6) * 1.5);
      this.vx += Math.cos(an) * 3600 * k * dt; this.vy += Math.sin(an) * 3600 * k * dt;
      const sp = Math.hypot(this.vx, this.vy); if (sp > 1600) { this.vx *= 1600 / sp; this.vy *= 1600 / sp; }
      if (Math.hypot(o.x - this.x, o.y - this.y) < o.r + 20) { s.sfx('clang', 0.6); s.fx.ring(o.x, o.y, o.color, o.r, o.r * 1.8, 0.25, 6); return back(); }
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    const R = 40;
    if (this.x < A.x + R) { this.x = A.x + R; this.vx = Math.abs(this.vx); s.fx.sparks(this.x, this.y, '#ffffff', 5, 400); s.sfx('clang', 0.3); }
    if (this.x > A.x + A.w - R) { this.x = A.x + A.w - R; this.vx = -Math.abs(this.vx); s.fx.sparks(this.x, this.y, '#ffffff', 5, 400); s.sfx('clang', 0.3); }
    if (this.y < A.y + R) { this.y = A.y + R; this.vy = Math.abs(this.vy); s.fx.sparks(this.x, this.y, '#ffffff', 5, 400); s.sfx('clang', 0.3); }
    if (this.y > A.y + A.h - R) { this.y = A.y + A.h - R; this.vy = -Math.abs(this.vy); s.fx.sparks(this.x, this.y, '#ffffff', 5, 400); s.sfx('clang', 0.3); }
    if (s.fx.on) { this.trail.unshift(this.rot); if (this.trail.length > 4) this.trail.pop(); }
    const reach = w ? w.len * o.r * 0.55 : 60;
    for (const e of s.enemiesOf(o)) {
      if (e.st.hidden > 0) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) < e.r + reach) {
        if (s.t < (this.hit.get(e.idx) || -1)) continue;
        this.hit.set(e.idx, s.t + 0.55);
        const an = Math.atan2(e.y - this.y, e.x - this.x);
        s.damage(e, this.dmg, o, {}); s.knock(e, Math.cos(an), Math.sin(an), 600);
        s.fx.impact(e.x - Math.cos(an) * e.r, e.y - Math.sin(an) * e.r, o.color, an, true); s.screenFx('whit', e.x, e.y, 1, o.color, -1, an); s.sfx('hit', 0.8); s.shakeIt(6); s.stop(0.04);
      }
    }
    return true;
  }
  draw(ctx, R) {
    const o = this.owner, w = o.weapon, spr = R.assets && R.assets.wp[o.idx];
    if (!spr || !w) return;
    const L = w.len * o.r, sc = L / spr.c.width;
    const one = (rot, a) => { ctx.save(); ctx.globalAlpha = a; ctx.translate(this.x, this.y); ctx.rotate(rot); ctx.drawImage(spr.c, -L / 2, -spr.cy * sc, L, spr.c.height * sc); ctx.restore(); };
    for (let i = this.trail.length - 1; i >= 1; i--) one(this.trail[i] - i * 0.25, 0.18 * (1 - i / 5));
    one(this.rot, 1);
  }
}
class ThrowWeaponAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a); this.layer = -1;
    if (f.weapon && !f.weapon.thrown && f.weapon.thick > 0) {
      const tg = f.target && f.target.alive ? f.target : null;
      sim.ents.push(new ThrownWeapon(sim, f, tg ? angTo(f, tg) : f.heading, Math.max(+this.cfg.dmg || 0, f.weapon.dmg * 1.6)));
      sim.sfx('whoosh', 1); sim.fx.ghost(f, 0.4, 0.3);
    }
  }
  update() { return false; }
}
class CrazyAct extends Act { // bola loca: rebota a lo bestia y pega fuerte al chocar
  constructor(sim, f, a) {
    super(sim, f, a); this.dur = clamp(+this.cfg.dur || 4, 1, 10); this.layer = 1; f.crazy = true; f.spdK *= 2.3; this.on = true; this.hues = 0;
    const an = f.target && f.target.alive ? angTo(f, f.target) : f.heading; f.vx = Math.cos(an) * 1500; f.vy = Math.sin(an) * 1500;
    this.pv = [f.vx, f.vy]; sim.sfx('transform', 0.7); sim.screenFx('burst', f.x, f.y, 1, this.col);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.on && (this.t >= this.dur || !f.alive)) return this.end();
    if (this.on) {
      const sp = Math.hypot(f.vx, f.vy); if (sp < 1100 && sp > 1) { f.vx *= 1100 / sp; f.vy *= 1100 / sp; }
      if (Math.sign(f.vx) !== Math.sign(this.pv[0]) || Math.sign(f.vy) !== Math.sign(this.pv[1])) { s.fx.sparks(f.x, f.y, this.col, 6, 500); s.fx.ring(f.x, f.y, this.col, f.r, f.r * 1.8, 0.2, 5); s.sfx('bump', 0.4); }
      this.pv = [f.vx, f.vy];
      if (s.fx.on && !s.headless) s.fx.ghost(f, 0.35, 0.22);
    }
    return this.on;
  }
  end() { const f = this.f; if (this.on) { this.on = false; f.crazy = false; f.spdK /= 2.3; } return false; }
  draw(ctx, R) {
    const f = this.f; if (!this.on || !f.alive) return;
    R.glow(f.x, f.y, this.col, f.r * 3.2, 0.8);
    ctx.save(); ctx.globalAlpha = 0.85; ctx.lineWidth = 6; ctx.strokeStyle = `hsl(${(this.t * 600) % 360},90%,60%)`; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.18, 0, TAU); ctx.stroke(); ctx.restore();
  }
}
class SpikeWallsAct extends Act { // las paredes se llenan de pinchos
  constructor(sim, f, a) { super(sim, f, a); this.dur = clamp(+this.cfg.dur || 5, 1, 12); this.layer = 0; this.cd = new Map(); sim.sfx('clang', 0.8); sim.sfx('charge', 0.5); sim.shakeIt(5); }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (this.t > 0.35 && this.t < this.dur && f.alive) {
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const dl = e.x - e.r - A.x, dr = A.x + A.w - e.x - e.r, du = e.y - e.r - A.y, dd = A.y + A.h - e.y - e.r, m = Math.min(dl, dr, du, dd);
        if (m < 26 && s.t >= (this.cd.get(e.idx) || 0)) {
          this.cd.set(e.idx, s.t + 0.45);
          s.damage(e, +this.cfg.dmg || 14, f, { tag: 'spikes' });
          const nx = m === dl ? 1 : m === dr ? -1 : 0, ny = m === du ? 1 : m === dd ? -1 : 0; s.knock(e, nx, ny, 900);
          s.fx.sparks(e.x - nx * e.r, e.y - ny * e.r, '#ffffff', 6, 420); s.sfx('hit', 0.6); s.screenFx('phit', e.x - nx * e.r, e.y - ny * e.r, 1, this.col);
        }
      }
    }
    return this.t < this.dur + 0.35;
  }
  draw(ctx, R) {
    const A = this.sim.arena, t = this.t, k = t < 0.35 ? easeOutBack(t / 0.35) : t < this.dur ? 1 : 1 - sat((t - this.dur) / 0.35);
    if (k <= 0) return;
    const H = 34 * k, step = 48;
    ctx.save(); ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    const tri = (x, y, nx, ny) => { const px = -ny, py = nx; ctx.beginPath(); ctx.moveTo(x + px * step * 0.45, y + py * step * 0.45); ctx.lineTo(x + nx * H, y + ny * H); ctx.lineTo(x - px * step * 0.45, y - py * step * 0.45); ctx.closePath(); ctx.fill(); ctx.stroke(); };
    const g = ctx.createLinearGradient(0, 0, 0, 1); ctx.fillStyle = '#d7dee7'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.lineJoin = 'round';
    for (let x = A.x + step / 2; x < A.x + A.w; x += step) { tri(x, A.y, 0, 1); tri(x, A.y + A.h, 0, -1); }
    for (let y = A.y + step / 2; y < A.y + A.h; y += step) { tri(A.x, y, 1, 0); tri(A.x + A.w, y, -1, 0); }
    ctx.globalAlpha = 0.5; ctx.lineWidth = 10; ctx.strokeStyle = this.col; ctx.strokeRect(A.x + 5, A.y + 5, A.w - 10, A.h - 10);
    ctx.restore();
  }
}
class ShrinkAct extends Act { // rayo encogedor
  constructor(sim, f, a) {
    super(sim, f, a); this.dur = clamp(+this.cfg.dur || 4, 1, 10); this.tg = f.target && f.target.alive ? f.target : null; this.layer = 2; this.applied = false;
    sim.sfx('beam', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, e = this.tg;
    this.t += dt;
    if (!e || !e.alive) return this.end();
    if (!this.applied && this.t >= 0.25) {
      if (e.st.hidden > 0 || e.shrinkOn) return false;
      this.applied = true; e.shrinkOn = true; e.dmgMul *= 0.7;
      s.damage(e, +this.cfg.dmg || 15, f, { tag: 'shrink' }); s.fx.sparkle(e.x, e.y, this.col, 10, e.r * 1.4); s.sfx('blink', 0.8); s.screenFx('blink', e.x, e.y, 1, this.col);
    }
    if (this.applied) {
      const p = this.t < 0.55 ? sat((this.t - 0.25) / 0.3) : this.t > this.dur ? 1 - sat((this.t - this.dur) / 0.3) : 1;
      e.shrinkK = 1 - 0.42 * p; s.setR(e);
      if (this.t > this.dur + 0.3) return this.end();
    }
    return true;
  }
  end() { const e = this.tg; if (this.applied && e) { e.shrinkK = 1; this.sim.setR(e); e.dmgMul /= 0.7; e.shrinkOn = false; this.applied = false; } return false; }
  draw(ctx, R) {
    const f = this.f, e = this.tg; if (!e) return;
    if (this.t < 0.4) { // el rayo
      const k = 1 - sat((this.t - 0.25) / 0.15);
      ctx.save(); ctx.globalAlpha = k; ctx.lineCap = 'round'; ctx.strokeStyle = this.col; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(e.x, e.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 6; ctx.stroke();
      for (let i = 1; i < 6; i++) { const u = (i / 6 + this.t * 3) % 1, x = lerp(f.x, e.x, u), y = lerp(f.y, e.y, u); ctx.beginPath(); ctx.arc(x, y, 14 * (1 - u) + 4, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = this.col; ctx.stroke(); }
      ctx.restore();
    }
    if (this.applied && e.alive) { ctx.save(); ctx.globalAlpha = 0.7; ctx.setLineDash([6, 6]); ctx.lineDashOffset = this.t * 30; ctx.lineWidth = 3; ctx.strokeStyle = this.col; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.35, 0, TAU); ctx.stroke(); ctx.restore(); }
  }
}
class StickyBomb { // bomba pegada al rival que explota
  constructor(sim, owner, e, dmg, col) { this.sim = sim; this.owner = owner; this.e = e; this.dmg = dmg; this.col = col; this.t = 0; this.layer = 2; this.style = 'stickybomb'; this.ang = sim.frng() * TAU; this.fuse = 2; }
  update(dt) {
    const s = this.sim, e = this.e;
    this.t += dt;
    if (!e.alive) return false;
    if (Math.floor(this.t * (this.t > 1.4 ? 10 : 4)) !== Math.floor((this.t - dt) * (this.t > 1.4 ? 10 : 4))) s.sfx('count', 0.25);
    if (this.t < this.fuse) return true;
    for (const q of s.enemiesOf(this.owner)) { const d = Math.hypot(q.x - e.x, q.y - e.y); if (d < 160 + q.r && q.st.hidden <= 0) { const an = Math.atan2(q.y - e.y, q.x - e.x) || 0; s.damage(q, this.dmg * (q === e ? 1 : 0.5), this.owner, { aoe: true, tag: 'stickybomb' }); s.knock(q, Math.cos(an), Math.sin(an), q === e ? 500 : 800); } }
    s.fx.flash(e.x, e.y, '#ffd25a', 260, 0.3); s.fx.ring(e.x, e.y, '#ff8a1f', 20, 200, 0.45, 12); s.fx.embers(e.x, e.y, this.col, 20, 600); s.fx.smoke(e.x, e.y, '#8d8f96', 5, 60, 160); s.decal(e.x, e.y, 70, 2);
    s.sfx('explosion', 1); s.shakeIt(14); s.stop(0.06); s.screenFx('boom', e.x, e.y, 1.1, this.col);
    return false;
  }
  draw(ctx, R) {
    const e = this.e, x = e.x + Math.cos(this.ang) * e.r * 0.8, y = e.y + Math.sin(this.ang) * e.r * 0.8, blink = Math.floor(this.t * (this.t > 1.4 ? 10 : 4)) % 2 === 0;
    ctx.save(); ctx.translate(x, y);
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, TAU); ctx.fillStyle = '#2b2f3a'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -13); ctx.quadraticCurveTo(14, -26, 22, -22); ctx.lineWidth = 4; ctx.strokeStyle = '#b08850'; ctx.stroke();
    ctx.beginPath(); ctx.arc(22, -22, 5 + (blink ? 2 : 0), 0, TAU); ctx.fillStyle = blink ? '#ffe066' : '#ff7a1a'; ctx.fill();
    ctx.beginPath(); ctx.arc(-5, -5, 4, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fill();
    ctx.restore();
    if (blink) R.glow(x + 22, y - 22, '#ffb020', 50, 0.9);
  }
}
