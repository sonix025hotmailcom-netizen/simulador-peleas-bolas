// ===================== Trucos (bumerán, gancho, minas, tiempo detenido, láser rebotón, intercambio, burbuja, gigante) =====================
// ---------- habilidades originales (estilo videos de peleas de bolas) ----------
function wallRay(A, x, y, dx, dy) { // distancia hasta la pared y cuál eje rebota
  let t = 1e9, ax = 0;
  if (dx > 1e-6) { const q = (A.x + A.w - x) / dx; if (q < t) { t = q; ax = 0; } } else if (dx < -1e-6) { const q = (A.x - x) / dx; if (q < t) { t = q; ax = 0; } }
  if (dy > 1e-6) { const q = (A.y + A.h - y) / dy; if (q < t) { t = q; ax = 1; } } else if (dy < -1e-6) { const q = (A.y - y) / dy; if (q < t) { t = q; ax = 1; } }
  return { t: Math.max(0, t), ax };
}
class Boomerang { // va, rebota en las paredes y vuelve a la mano
  constructor(sim, owner, ang, o) {
    this.sim = sim; this.owner = owner; this.layer = 2; this.style = 'boomerang';
    this.x = owner.x + Math.cos(ang) * owner.r; this.y = owner.y + Math.sin(ang) * owner.r;
    this.vx = Math.cos(ang) * 1250; this.vy = Math.sin(ang) * 1250; this.t = 0; this.rot = 0;
    this.dmg = o.dmg; this.col = o.col; this.r = 30; this.hit = new Map(); this.trail = [];
  }
  update(dt) {
    const s = this.sim, o = this.owner, A = s.arena;
    this.t += dt; this.rot += dt * 24;
    if (!o.alive || this.t > 3.2) { s.fx.sparks(this.x, this.y, this.col, 6, 300); return false; }
    if (this.t > 0.38) { // vuelve hacia el dueño
      const an = Math.atan2(o.y - this.y, o.x - this.x), k = Math.min(1, (this.t - 0.38) * 1.6);
      this.vx += Math.cos(an) * 3400 * k * dt; this.vy += Math.sin(an) * 3400 * k * dt;
      const sp = Math.hypot(this.vx, this.vy), mx = 1500; if (sp > mx) { this.vx *= mx / sp; this.vy *= mx / sp; }
      if (Math.hypot(o.x - this.x, o.y - this.y) < o.r + 12) { s.fx.ring(o.x, o.y, this.col, o.r, o.r * 1.6, 0.2, 4); s.sfx('clang', 0.3); return false; }
    }
    this.x += this.vx * dt; this.y += this.vy * dt;
    if (this.x < A.x + this.r) { this.x = A.x + this.r; this.vx = Math.abs(this.vx); s.screenFx('bounce', this.x, this.y, 1, this.col); }
    if (this.x > A.x + A.w - this.r) { this.x = A.x + A.w - this.r; this.vx = -Math.abs(this.vx); s.screenFx('bounce', this.x, this.y, 1, this.col); }
    if (this.y < A.y + this.r) { this.y = A.y + this.r; this.vy = Math.abs(this.vy); s.screenFx('bounce', this.x, this.y, 1, this.col); }
    if (this.y > A.y + A.h - this.r) { this.y = A.y + A.h - this.r; this.vy = -Math.abs(this.vy); s.screenFx('bounce', this.x, this.y, 1, this.col); }
    if (s.fx.on) { this.trail.unshift([this.x, this.y]); if (this.trail.length > 7) this.trail.pop(); }
    for (const e of s.enemiesOf(o)) {
      if (e.st.hidden > 0) continue;
      if (Math.hypot(e.x - this.x, e.y - this.y) < e.r + this.r) {
        const until = this.hit.get(e.idx) || -1; if (s.t < until) continue;
        this.hit.set(e.idx, s.t + 0.35);
        const an = Math.atan2(this.vy, this.vx);
        s.damage(e, this.dmg, o, {}); s.knock(e, Math.cos(an), Math.sin(an), 320);
        s.fx.impact(e.x - Math.cos(an) * e.r, e.y - Math.sin(an) * e.r, this.col, an, false); s.screenFx('shuri', this.x, this.y, 1, this.col, -1, an); s.sfx('hit', 0.55);
      }
    }
    return true;
  }
  draw(ctx) {
    const c = this.col;
    ctx.save();
    for (let i = 1; i < this.trail.length; i++) { ctx.globalAlpha = 0.35 * (1 - i / this.trail.length); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(this.trail[i][0], this.trail[i][1], this.r * 0.6 * (1 - i / this.trail.length), 0, TAU); ctx.fill(); }
    ctx.globalAlpha = sat(this.t / 0.05); ctx.translate(this.x, this.y); ctx.rotate(this.rot);
    for (const sgn of [1, -1]) { // dos brazos en V
      ctx.save(); ctx.rotate(sgn * 0.55);
      ctx.beginPath(); ctx.moveTo(-4, -7); ctx.lineTo(this.r * 1.05, -4); ctx.quadraticCurveTo(this.r * 1.25, 3, this.r * 1.0, 8); ctx.lineTo(-4, 7); ctx.closePath();
      ctx.fillStyle = lighten(c, 0.15); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke(); ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.restore();
  }
}
class BoomerangAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a); this.layer = -1;
    const n = clamp(this.cfg.count | 0 || 2, 1, 6), tg = f.target && f.target.alive ? f.target : null, base = tg ? angTo(f, tg) : f.heading;
    for (let k = 0; k < n; k++) { const b = new Boomerang(sim, f, base + (n > 1 ? (k / (n - 1) - 0.5) * 1.1 : 0), { dmg: +this.cfg.dmg || 14, col: this.col }); b.fromUlt = !!a.ult; sim.ents.push(b); }
    sim.sfx('whoosh', 0.8);
  }
  update() { return false; }
}
class HookAct extends Act { // cadena con gancho que jala al rival
  constructor(sim, f, a) {
    super(sim, f, a);
    const tg = f.target && f.target.alive ? f.target : null;
    this.ang = tg ? Math.atan2(tg.y + tg.vy * 0.18 - f.y, tg.x + tg.vx * 0.18 - f.x) : f.heading;
    this.hx = f.x; this.hy = f.y; this.state = 'out'; this.grab = null; this.layer = 2; this.len = 0; this.pullT = 0;
    f.channelSlow = 0.35; sim.sfx('whoosh', 0.9);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (!f.alive) return this.end();
    if (this.state === 'out') {
      this.hx += Math.cos(this.ang) * 1700 * dt; this.hy += Math.sin(this.ang) * 1700 * dt;
      if (Math.hypot(this.hx - f.x, this.hy - f.y) > 820 || this.hx < A.x || this.hx > A.x + A.w || this.hy < A.y || this.hy > A.y + A.h) {
        this.hx = clamp(this.hx, A.x, A.x + A.w); this.hy = clamp(this.hy, A.y, A.y + A.h); this.state = 'back'; s.fx.sparks(this.hx, this.hy, '#d9e2ec', 4, 260);
      }
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0 || this.state !== 'out') continue;
        if (Math.hypot(e.x - this.hx, e.y - this.hy) < e.r + 18) {
          this.grab = e; this.state = 'pull';
          s.damage(e, +this.cfg.dmg || 22, f, {}); e.st.stun = Math.max(e.st.stun, 0.6);
          s.fx.impact(this.hx, this.hy, this.col, this.ang, true); s.sfx('clang', 0.8); s.shakeIt(6); s.stop(0.05); s.screenFx('hook', this.hx, this.hy, 1, this.col, -1, this.ang);
        }
      }
    } else if (this.state === 'pull') {
      const e = this.grab; this.pullT += dt;
      if (!e.alive) { this.state = 'back'; return true; }
      const an = Math.atan2(f.y - e.y, f.x - e.x), d = Math.hypot(f.x - e.x, f.y - e.y);
      e.vx = Math.cos(an) * 1500; e.vy = Math.sin(an) * 1500; e.st.stun = Math.max(e.st.stun, 0.4);
      this.hx = e.x; this.hy = e.y;
      if (d < f.r + e.r + 30 || this.pullT > 0.7) { e.vx *= 0.25; e.vy *= 0.25; this.state = 'back'; s.fx.ring(e.x, e.y, this.col, e.r, e.r * 2, 0.3, 6); }
    } else {
      const an = Math.atan2(f.y - this.hy, f.x - this.hx), d = Math.hypot(f.x - this.hx, f.y - this.hy);
      if (d < 50) return this.end();
      this.hx += Math.cos(an) * Math.min(d, 2200 * dt); this.hy += Math.sin(an) * Math.min(d, 2200 * dt);
    }
    return this.t < 3 ? true : this.end();
  }
  end() { this.f.channelSlow = 1; return false; }
  draw(ctx, R) {
    const f = this.f, dx = this.hx - f.x, dy = this.hy - f.y, d = Math.hypot(dx, dy), an = Math.atan2(dy, dx);
    if (d < 4) return;
    ctx.save();
    const n = Math.floor(d / 22);
    for (let i = 1; i <= n; i++) { // eslabones
      const u = i / (n + 1), x = f.x + dx * u, y = f.y + dy * u;
      ctx.save(); ctx.translate(x, y); ctx.rotate(an + (i % 2 ? 0 : Math.PI / 2) * 0);
      ctx.beginPath(); ctx.ellipse(0, 0, 11, i % 2 ? 6 : 3, i % 2 ? 0 : 0, 0, TAU);
      ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#c7cfd9'; ctx.stroke(); ctx.restore();
    }
    ctx.translate(this.hx, this.hy); ctx.rotate(an);
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(16, 0); ctx.arc(8, -10, 14, Math.PI * 0.5, -Math.PI * 0.6, true);
    ctx.lineWidth = 11; ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(16, 0); ctx.arc(8, 10, 14, -Math.PI * 0.5, Math.PI * 0.6); ctx.lineWidth = 11; ctx.strokeStyle = OUT; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.stroke();
    ctx.restore();
  }
}
class MinesAct extends Act { // siembra minas que explotan al acercarse
  constructor(sim, f, a) {
    super(sim, f, a);
    const A = sim.arena, n = clamp(this.cfg.count | 0 || 4, 1, 10), tg = f.target && f.target.alive ? f.target : f;
    this.mines = []; this.layer = 0; this.dmg = +this.cfg.dmg || 28; this.R = 125;
    for (let k = 0; k < n; k++) {
      const u = (k + 0.5) / n, an = sim.rng() * TAU, rr = 80 + sim.rng() * 220;
      const tx = clamp(lerp(f.x, tg.x, 0.35 + u * 0.6) + Math.cos(an) * rr, A.x + 40, A.x + A.w - 40), ty = clamp(lerp(f.y, tg.y, 0.35 + u * 0.6) + Math.sin(an) * rr, A.y + 40, A.y + A.h - 40);
      this.mines.push({ x0: f.x, y0: f.y, x: tx, y: ty, t0: k * 0.08, state: 'fly', life: 0, blink: sim.frng() * 3 });
    }
    sim.sfx('shoot', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    for (const m of this.mines) {
      if (m.state === 'gone') continue;
      const lt = this.t - m.t0; if (lt < 0) continue;
      m.life = lt;
      if (m.state === 'fly' && lt >= 0.4) { m.state = 'arm'; s.fx.dust(m.x, m.y, '#a7adb7', 3); }
      if (m.state === 'arm' && lt >= 1.1) m.state = 'live';
      let boom = m.state === 'live' && lt > 9;
      if (m.state === 'live') for (const e of s.enemiesOf(f)) if (e.st.hidden <= 0 && Math.hypot(e.x - m.x, e.y - m.y) < e.r + 60) boom = true;
      if (boom) {
        m.state = 'gone';
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          const d = Math.hypot(e.x - m.x, e.y - m.y);
          if (d < this.R + e.r) { const an = Math.atan2(e.y - m.y, e.x - m.x); s.damage(e, this.dmg * (1 - 0.4 * sat(d / (this.R + e.r))), f, { aoe: true, tag: 'mines' }); s.knock(e, Math.cos(an), Math.sin(an), 700); }
        }
        s.fx.flash(m.x, m.y, '#ffd25a', 200, 0.25); s.fx.ring(m.x, m.y, '#ff8a1f', 14, this.R * 1.3, 0.4, 10);
        s.fx.embers(m.x, m.y, this.col, 16, 520); s.fx.smoke(m.x, m.y, '#8d8f96', 4, 50, 150); s.decal(m.x, m.y, 50, 2);
        s.sfx('explosion', 0.8); s.shakeIt(10); s.screenFx('boom', m.x, m.y, 0.8, this.col);
      }
    }
    return this.mines.some((m) => m.state !== 'gone') && f.alive || this.mines.some((m) => m.state !== 'gone' && m.life < 9.5);
  }
  draw(ctx, R) {
    for (const m of this.mines) {
      if (m.state === 'gone' || this.t < m.t0) continue;
      let x = m.x, y = m.y, hgt = 0;
      if (m.state === 'fly') { const p = sat(m.life / 0.4); x = lerp(m.x0, m.x, p); y = lerp(m.y0, m.y, p); hgt = Math.sin(p * Math.PI) * 120; }
      ctx.save();
      ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(x, y + 6, 18, 8, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      ctx.translate(x, y - hgt);
      for (let i = 0; i < 8; i++) { const an = i * TAU / 8; ctx.beginPath(); ctx.moveTo(Math.cos(an) * 14, Math.sin(an) * 14); ctx.lineTo(Math.cos(an) * 24, Math.sin(an) * 24); ctx.lineWidth = 6; ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fillStyle = '#3a3f4b'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = OUT; ctx.stroke();
      const live = m.state === 'live', on = live ? (Math.floor(m.life * 5 + m.blink) % 2 === 0) : false;
      ctx.beginPath(); ctx.arc(0, 0, 7, 0, TAU); ctx.fillStyle = on ? '#ff2d3c' : live ? '#7a1720' : '#8b93a1'; ctx.fill();
      ctx.restore();
      if (on) R.glow(x, y, '#ff2d3c', 60, 0.8);
    }
  }
}
class TimeStopAct extends Act { // ¡el tiempo se detiene!
  constructor(sim, f, a) {
    super(sim, f, a);
    this.dur = clamp(+this.cfg.dur || 2.5, 0.5, 6); this.layer = 3; this.x = f.x; this.y = f.y;
    f.spdK *= 1.6; this.boost = true;
    sim.sfx('charge', 1); sim.sfx('freeze', 0.7); sim.screenFx('timestop', f.x, f.y, 1, this.col); sim.shakeIt(8);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.t < this.dur && f.alive) {
      for (const e of s.enemiesOf(f)) { e.st.frozen = Math.max(e.st.frozen, 0.06); e.st.tlock = Math.max(e.st.tlock, 0.12); e.vx = 0; e.vy = 0; }
      for (const p of s.ents) if (p instanceof Projectile && p.owner !== f && s.isEnemy(p.owner, f)) { p.life += dt; p.x -= p.vx * dt; p.y -= p.vy * dt; } // balas quietas en el aire
    } else if (this.boost) {
      this.boost = false; f.spdK /= 1.6;
      if (+this.cfg.dmg > 0) for (const e of s.enemiesOf(f)) s.damage(e, +this.cfg.dmg, f, { aoe: true });
      s.sfx('ice_break', 0.8); s.screenFx('shock', f.x, f.y, 1, this.col); s.flashIt(0.15, '#ffffff');
    }
    return this.t < this.dur + 0.4;
  }
  draw(ctx, R) {
    if (R.glowPass) return;
    const A = this.sim.arena, t = this.t, k = t < this.dur ? sat(t / 0.25) : 1 - sat((t - this.dur) / 0.4);
    if (k <= 0) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
    // mundo en gris
    ctx.globalCompositeOperation = 'saturation'; ctx.globalAlpha = k * 0.92; ctx.fillStyle = '#808080'; ctx.fillRect(A.x, A.y, A.w, A.h);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k * 0.16; ctx.fillStyle = '#3b2a6b'; ctx.fillRect(A.x, A.y, A.w, A.h);
    // onda que invierte los colores al empezar
    if (t < 0.6) { const rr = easeOutCubic(t / 0.6) * Math.hypot(A.w, A.h); ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = 1 - t / 0.6; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(this.x, this.y, rr, 0, TAU); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
    // reloj gigante
    const cx = A.x + A.w / 2, cy = A.y + A.h / 2, CR = Math.min(A.w, A.h) * 0.42;
    ctx.globalAlpha = 0.28 * k; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(cx, cy, CR, 0, TAU); ctx.stroke();
    for (let i = 0; i < 12; i++) { const an = i * TAU / 12; ctx.lineWidth = i % 3 ? 5 : 10; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * CR * 0.86, cy + Math.sin(an) * CR * 0.86); ctx.lineTo(cx + Math.cos(an) * CR * 0.97, cy + Math.sin(an) * CR * 0.97); ctx.stroke(); }
    const ha = -Math.PI / 2 + Math.min(t, this.dur) * 0.9, ma = -Math.PI / 2 + Math.min(t, this.dur) * 7;
    ctx.lineCap = 'round'; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ha) * CR * 0.5, cy + Math.sin(ha) * CR * 0.5); ctx.stroke();
    ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ma) * CR * 0.78, cy + Math.sin(ma) * CR * 0.78); ctx.stroke();
    ctx.restore();
  }
  drawTop(ctx, R) {
    const f = this.f, t = this.t, k = t < this.dur ? sat(t / 0.25) : 1 - sat((t - this.dur) / 0.4);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha = k; ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.25 + 4 * Math.sin(t * 12), 0, TAU); ctx.stroke(); ctx.restore();
  }
}
class RicochetAct extends Act { // láser que rebota en las paredes
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 3, 0, 10); this.dmg = +this.cfg.dmg || 40; this.layer = 2; this.fired = false; this.pts = null;
    f.channelSlow = 0.25; sim.sfx('charge', 0.8);
  }
  path() {
    const f = this.f, A = this.sim.arena, tg = f.target && f.target.alive ? f.target : null;
    let an = tg ? angTo(f, tg) : f.heading, x = f.x, y = f.y, dx = Math.cos(an), dy = Math.sin(an);
    const pts = [[x, y]];
    for (let i = 0; i <= this.n; i++) {
      const w = wallRay(A, x, y, dx, dy); x += dx * w.t; y += dy * w.t; pts.push([x, y]);
      if (w.ax === 0) dx = -dx; else dy = -dy;
    }
    return pts;
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (!f.alive) return this.end();
    if (this.t < 0.5) this.pts = this.path();
    if (!this.fired && this.t >= 0.5) {
      this.fired = true; f.channelSlow = 1;
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        for (let i = 1; i < this.pts.length; i++) {
          const q = distToSeg(e.x, e.y, this.pts[i - 1][0], this.pts[i - 1][1], this.pts[i][0], this.pts[i][1]);
          if (q.d < e.r + 20) { const an = Math.atan2(this.pts[i][1] - this.pts[i - 1][1], this.pts[i][0] - this.pts[i - 1][0]); s.damage(e, this.dmg, f, { tag: 'ricochet' }); s.knock(e, Math.cos(an), Math.sin(an), 500); s.fx.impact(e.x, e.y, this.col, an, true); break; }
        }
      }
      for (let i = 1; i < this.pts.length - 1; i++) s.screenFx('phit', this.pts[i][0], this.pts[i][1], 1, this.col);
      s.sfx('beam', 0.9); s.shakeIt(9); s.screenFx('beam', f.x, f.y, 1, this.col);
    }
    return this.t < 0.95 ? true : this.end();
  }
  end() { this.f.channelSlow = 1; return false; }
  draw(ctx, R) {
    if (!this.pts) return;
    const p = this.pts, t = this.t;
    ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const line = () => { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) ctx.lineTo(p[i][0], p[i][1]); };
    if (t < 0.5) { // mira que avisa
      line(); ctx.setLineDash([16, 14]); ctx.lineDashOffset = -t * 160; ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 40); ctx.lineWidth = 4; ctx.strokeStyle = this.col; ctx.stroke(); ctx.setLineDash([]);
    } else {
      const k = 1 - sat((t - 0.5) / 0.45), w = 34 * (0.4 + 0.6 * k);
      line(); ctx.globalAlpha = 0.5 * k; ctx.lineWidth = w * 2.2; ctx.strokeStyle = this.col; ctx.stroke();
      ctx.globalAlpha = k; ctx.lineWidth = w; ctx.strokeStyle = lighten(this.col, 0.35); ctx.stroke();
      ctx.lineWidth = w * 0.4; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      for (let i = 1; i < p.length; i++) R.glow(p[i][0], p[i][1], this.col, 120, k);
    }
    ctx.restore();
  }
}
class SwapAct extends Act { // cambia de lugar con el rival
  constructor(sim, f, a) {
    super(sim, f, a);
    this.tg = f.target && f.target.alive ? f.target : null; this.layer = 2; this.done = false; this.a0 = null;
    f.channelSlow = 0.2; sim.sfx('charge', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, e = this.tg;
    this.t += dt;
    if (!f.alive || !e || !e.alive) return this.end();
    if (!this.done && this.t >= 0.3) {
      this.done = true; f.channelSlow = 1;
      if (e.st.hidden > 0) return this.end();
      this.a0 = [f.x, f.y, e.x, e.y];
      const fx = f.x, fy = f.y; f.x = e.x; f.y = e.y; e.x = fx; e.y = fy;
      const v = [f.vx, f.vy]; f.vx = e.vx; f.vy = e.vy; e.vx = v[0]; e.vy = v[1];
      s.damage(e, +this.cfg.dmg || 20, f, {}); e.st.stun = Math.max(e.st.stun, 0.7);
      s.fx.ghost(f, 0.5, 0.4); s.fx.sparkle(f.x, f.y, this.col, 8, f.r); s.fx.sparkle(e.x, e.y, this.col, 8, e.r);
      s.sfx('blink', 1); s.stop(0.06); s.screenFx('blink', f.x, f.y, 1, this.col); s.screenFx('blink', e.x, e.y, 1, this.col);
    }
    return this.t < 0.75 ? true : this.end();
  }
  end() { this.f.channelSlow = 1; return false; }
  draw(ctx, R) {
    const f = this.f, e = this.tg; if (!e) return;
    ctx.save();
    if (!this.done) { // marca en los dos
      const k = sat(this.t / 0.3);
      for (const q of [f, e]) { ctx.globalAlpha = 0.9; ctx.lineWidth = 5; ctx.strokeStyle = this.col; ctx.setLineDash([10, 8]); ctx.lineDashOffset = this.t * 80; ctx.beginPath(); ctx.arc(q.x, q.y, q.r * (2.2 - 0.9 * k), 0, TAU); ctx.stroke(); }
      ctx.setLineDash([]);
    } else if (this.a0) { // dos arcos que se cruzan
      const k = 1 - sat((this.t - 0.3) / 0.45), [x1, y1, x2, y2] = this.a0, mx = (x1 + x2) / 2, my = (y1 + y2) / 2, nx = -(y2 - y1) * 0.25, ny = (x2 - x1) * 0.25;
      ctx.globalAlpha = k; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.strokeStyle = this.col; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(mx + nx, my + ny, x2, y2); ctx.stroke();
      ctx.strokeStyle = lighten(this.col, 0.5); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.quadraticCurveTo(mx - nx, my - ny, x1, y1); ctx.stroke();
    }
    ctx.restore();
  }
}
class BubbleTrap { // el rival queda flotando en una burbuja
  constructor(sim, owner, e, dur, dmg, col) { this.sim = sim; this.owner = owner; this.e = e; this.dur = dur; this.dmg = dmg; this.col = col; this.t = 0; this.layer = 2; this.style = 'bubble'; sim.sfx('freeze', 0.6); }
  update(dt) {
    const s = this.sim, e = this.e;
    this.t += dt;
    if (!e.alive) return false;
    if (this.t < this.dur) {
      e.st.stun = Math.max(e.st.stun, 0.1); e.vx *= Math.exp(-5 * dt); e.vy = lerp(e.vy, -70, 1 - Math.exp(-4 * dt));
      return true;
    }
    s.damage(e, this.dmg, this.owner, { tag: 'bubble' }); e.st.stun = 0;
    s.fx.ring(e.x, e.y, '#bfefff', e.r * 1.4, e.r * 3, 0.35, 6); s.fx.sparks(e.x, e.y, '#e6fbff', 12, 520); s.fx.sparkle(e.x, e.y, this.col, 8, e.r * 1.5);
    s.sfx('ice_break', 0.8); s.shakeIt(6); s.screenFx('pop', e.x, e.y, 1, this.col);
    return false;
  }
  draw(ctx) {
    const e = this.e, R = e.r * 1.65 * (1 + 0.05 * Math.sin(this.t * 9)), k = easeOutBack(sat(this.t / 0.25));
    ctx.save(); ctx.translate(e.x, e.y); ctx.scale(k * (1 + 0.04 * Math.sin(this.t * 7)), k * (1 - 0.04 * Math.sin(this.t * 7)));
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fillStyle = rgba(this.col, 0.22); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = rgba(lighten(this.col, 0.3), 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(-R * 0.35, -R * 0.4, R * 0.18, 0, TAU); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
    ctx.beginPath(); ctx.arc(R * 0.1, -R * 0.62, R * 0.07, 0, TAU); ctx.fill();
    const left = this.dur - this.t; if (left < 0.6) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(this.t * 40); ctx.lineWidth = 3; ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, R * 1.04, 0, TAU); ctx.stroke(); }
    ctx.restore();
  }
}
class GiantAct extends Act { // se hace gigante
  constructor(sim, f, a) {
    super(sim, f, a);
    this.dur = clamp(+this.cfg.dur || 5, 1, 12); this.layer = 2; this.stomp = false; this.K = 1.7; this.ok = !f.giantOn;
    if (this.ok) { f.giantOn = true; sim.sfx('transform', 0.9); }
  }
  update(dt) {
    const s = this.sim, f = this.f;
    if (!this.ok) return false;
    this.t += dt;
    const grow = this.t < 0.4 ? easeOutBack(this.t / 0.4) : this.t > this.dur ? 1 - easeOutCubic(sat((this.t - this.dur) / 0.4)) : 1;
    f.gscale = 1 + (this.K - 1) * Math.max(0, grow); s.setR(f);
    if (!this.stomp && this.t >= 0.4) { // pisotón al terminar de crecer
      this.stomp = true; f.dmgMul *= 1.3;
      for (const e of s.enemiesOf(f)) {
        const d = dist(f, e);
        if (d < f.r + 240 && e.st.hidden <= 0) { const an = angTo(f, e); s.damage(e, +this.cfg.dmg || 40, f, { aoe: true }); s.knock(e, Math.cos(an), Math.sin(an), 1100); e.st.stun = Math.max(e.st.stun, 0.4); }
      }
      s.fx.ring(f.x, f.y, this.col, f.r, f.r + 260, 0.45, 16); s.fx.dust(f.x, f.y + f.r * 0.8, '#b9a98f', 8); s.decal(f.x, f.y, f.r * 1.4, 2.5);
      s.sfx('explosion', 0.9); s.shakeIt(16); s.stop(0.08); s.screenFx('stomp', f.x, f.y, 1, this.col);
    }
    if (this.t >= this.dur + 0.4 || !f.alive) return this.end();
    return true;
  }
  end() { const f = this.f; if (this.ok) { if (this.stomp) f.dmgMul /= 1.3; f.gscale = 1; this.sim.setR(f); f.giantOn = false; this.ok = false; } return false; }
  draw(ctx, R) {
    const f = this.f; if (!this.ok || !f.alive) return;
    const k = this.t < this.dur ? 1 : 1 - sat((this.t - this.dur) / 0.4);
    ctx.save(); ctx.globalAlpha = 0.5 * k; ctx.lineWidth = 6; ctx.strokeStyle = this.col; ctx.setLineDash([22, 14]); ctx.lineDashOffset = -this.t * 90;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.22, 0, TAU); ctx.stroke(); ctx.restore();
  }
}

class MimicAct extends Act { // deja un cofre en la arena: si el rival se acerca, ¡es un mimic y lo muerde!
  constructor(sim, f, a) {
    super(sim, f, a); this.layer = 0;
    const A = sim.arena, tg = f.target && f.target.alive ? f.target : f;
    this.x = clamp(lerp(f.x, tg.x, 0.55) + (sim.rng() - 0.5) * 220, A.x + 70, A.x + A.w - 70);
    this.y = clamp(lerp(f.y, tg.y, 0.55) + (sim.rng() - 0.5) * 220, A.y + 70, A.y + A.h - 70);
    this.st = 'drop'; this.life = 12; this.victim = null; this.dmg = +this.cfg.dmg || 45;
    sim.sfx('pop', 0.7); sim.fx.dust(this.x, this.y + 30, '#c9ced8', 6);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.st === 'drop' && this.t > 0.35) this.st = 'wait';
    if (this.st === 'wait') {
      if (this.t > this.life) { this.st = 'poof'; this.t1 = this.t; s.fx.smoke(this.x, this.y, '#c9ced8', 5, 50, 90); return true; }
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < e.r + 70) {
          this.st = 'bite'; this.t1 = this.t; this.victim = e;
          s.damage(e, this.dmg, f, { tag: 'mimic' }); e.st.stun = Math.max(e.st.stun, 1); e.vx = 0; e.vy = 0;
          s.fx.impact(e.x, e.y, '#ffd25a', angTo(this, e), true); s.fx.shards(e.x, e.y, '#ffffff', 6, 300, 9);
          s.sfx('heavy', 1); s.sfx('pop', 0.8); s.shakeIt(10); s.stop(0.08); s.screenFx('hit', e.x, e.y, 1, '#ffd25a');
          break;
        }
      }
    } else if (this.st === 'bite') {
      const e = this.victim;
      if (e && e.alive && this.t - this.t1 < 0.9) { e.x = lerp(e.x, this.x, 0.25); e.y = lerp(e.y, this.y - 10, 0.25); e.vx = 0; e.vy = 0; }
      if (this.t - this.t1 > 1.1) { this.st = 'poof'; this.t1 = this.t; s.fx.smoke(this.x, this.y, '#c9ced8', 6, 60, 110); s.sfx('pop', 0.6); }
    } else if (this.st === 'poof') return this.t - this.t1 < 0.3;
    return true;
  }
  draw(ctx, R) {
    const t = this.t;
    let sc = this.st === 'drop' ? easeOutBack(sat(t / 0.35)) : this.st === 'poof' ? 1 - sat((t - this.t1) / 0.3) : 1;
    if (sc <= 0) return;
    const open = this.st === 'bite' ? Math.min(1, (t - this.t1) * 8) * (0.65 + 0.35 * Math.abs(Math.sin((t - this.t1) * 14))) : this.st === 'wait' && Math.floor(t * 0.8) % 5 === 4 ? 0.12 * Math.abs(Math.sin(t * 20)) : 0;
    const wob = this.st === 'wait' ? Math.sin(t * 3) * 0.03 : 0, W = 104, H = 70;
    ctx.save(); ctx.translate(this.x, this.y); ctx.scale(sc, sc); ctx.rotate(wob);
    ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(0, H * 0.55, W * 0.55, 12, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
    // base del cofre
    ctx.beginPath(); roundRectPath(ctx, -W / 2, -H * 0.1, W, H * 0.62, 8); strokeFill(ctx, grad(ctx, 0, -10, 0, 50, [[0, '#a8743f'], [1, '#5c3a1a']]), 4);
    if (open > 0) { // boca con dientes y lengua
      ctx.beginPath(); ctx.ellipse(0, -H * 0.1, W * 0.44, H * 0.38 * open, 0, Math.PI, TAU); ctx.fillStyle = '#3b0a14'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, -H * 0.1 - 2, W * 0.22, H * 0.16 * open, 0, Math.PI, TAU); ctx.fillStyle = '#e0445f'; ctx.fill();
      ctx.fillStyle = '#ffffff'; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 10 - 5, -H * 0.1); ctx.lineTo(i * 10, -H * 0.1 - 12 * open); ctx.lineTo(i * 10 + 5, -H * 0.1); ctx.closePath(); ctx.fill(); }
    }
    // tapa (se abre hacia arriba)
    ctx.save(); ctx.translate(0, -H * 0.1); ctx.rotate(-open * 0.9);
    ctx.beginPath(); ctx.moveTo(-W / 2, 0); ctx.lineTo(-W / 2, -H * 0.3); ctx.quadraticCurveTo(0, -H * 0.62, W / 2, -H * 0.3); ctx.lineTo(W / 2, 0); ctx.closePath();
    strokeFill(ctx, grad(ctx, 0, -H * 0.6, 0, 0, [[0, '#c48a4e'], [1, '#7a4c22']]), 4);
    if (open > 0) { ctx.fillStyle = '#ffffff'; for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(i * 10 - 5, 0); ctx.lineTo(i * 10, 12 * open); ctx.lineTo(i * 10 + 5, 0); ctx.closePath(); ctx.fill(); } }
    ctx.beginPath(); roundRectPath(ctx, -8, -H * 0.42, 16, 22, 4); strokeFill(ctx, GOLD(ctx, -30, -8), 3);
    ctx.restore();
    [-W / 2 + 10, W / 2 - 18].forEach((x) => { ctx.beginPath(); roundRectPath(ctx, x, -H * 0.1, 8, H * 0.62, 2); strokeFill(ctx, GOLD(ctx, -10, 40), 2); });
    if (open > 0.3) { // ojitos
      ctx.fillStyle = '#ffe066'; [-22, 22].forEach((x) => { ctx.beginPath(); ctx.arc(x, -H * 0.3 - 14 * open, 5, 0, TAU); ctx.fill(); });
    }
    ctx.restore();
  }
}
