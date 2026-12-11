// Habilidades de espadachín: Getsuga Tenshō, Shunpo y Mugetsu (y la transformación Bankai vive en sim.js)

// carga con el arma levantada y lanza una onda en media luna gigante que atraviesa todo
class GetsugaAct extends Act {
  constructor(sim, f, a, big = 1) {
    super(sim, f, a);
    this.big = big; this.wind = big > 1 ? 0.95 : 0.3;
    this.dmg = +this.cfg.dmg || (big > 1 ? 120 : 40);
    const tg = f.target; this.ang = tg ? angTo(f, tg) : f.heading;
    f.st.channel = this.wind + 0.1; f.channelSlow = 0.25;
    if (big > 1) { sim.flashIt(0.55, '#000000'); sim.sfx('charge', 1); }
    else sim.sfx('charge', 0.5);
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive) return this.end();
    if (this.t < this.wind) {
      if (f.target && f.target.alive) this.ang = turnToward(this.ang, angTo(f, f.target), 8 * dt);
      if (f.weapon) f.weapon.lockAng = this.ang - 1.5 * (1 - this.t / this.wind); // levanta el arma hacia atrás
      if (s.fx.on && s.frng() < dt * 30) {
        const black = f.bankai || this.big > 1, a = s.frng() * TAU, d = f.r * (1.3 + s.frng() * 1.2) * this.big;
        s.fx.sparks(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, black ? '#e0102a' : this.col, 1, 160, a + Math.PI, 0.3, 3, 0.3);
      }
      return true;
    }
    if (f.weapon) { f.weapon.lockAng = null; f.weapon.ang = this.ang + 1.2; } // el tajo
    s.ents.push(new GetsugaWave(s, f, this.ang, { dmg: this.dmg, big: this.big, black: !!f.bankai || this.big > 1, col: this.col, img: this.cfg.id }));
    s.sfx('slash', 1); s.sfx('whoosh', 0.9); s.shakeIt(this.big > 1 ? 16 : 6); if (this.big > 1) s.stop(0.12);
    this.f.channelSlow = 1;
    return false;
  }
}

class GetsugaWave {
  constructor(sim, f, ang, o) {
    this.sim = sim; this.owner = f; this.ang = ang; this.o = o; this.layer = 2; this.t = 0;
    this.big = o.big || 1; this.W = 95 * this.big * (f.bankai ? 1.25 : 1); this.dmg = o.dmg * (f.bankai && this.big === 1 ? 1.35 : 1);
    this.spd = this.big > 1 ? 760 : 1050;
    this.x = f.x + Math.cos(ang) * (f.r + 20); this.y = f.y + Math.sin(ang) * (f.r + 20);
    this.hit = new Set(); this.trail = [];
  }
  update(dt) {
    const s = this.sim, A = s.arena, c = Math.cos(this.ang), sn = Math.sin(this.ang);
    this.t += dt;
    this.x += c * this.spd * dt; this.y += sn * this.spd * dt;
    if (s.fx.on) { this.trail.push([this.x, this.y]); if (this.trail.length > 7) this.trail.shift(); }
    for (const e of s.enemiesOf(this.owner)) {
      if (!e.alive || e.st.hidden > 0 || this.hit.has(e)) continue;
      const dx = e.x - this.x, dy = e.y - this.y, along = dx * c + dy * sn, perp = -dx * sn + dy * c;
      if (Math.abs(along) < e.r + 34 * this.big && Math.abs(perp) < this.W + e.r * 0.6) {
        this.hit.add(e);
        s.damage(e, this.dmg, this.owner, { tag: 'getsuga' });
        s.knock(e, c, sn, 650 * Math.min(2, this.big));
        const col = this.o.black ? '#e0102a' : this.o.col;
        s.fx.impact(e.x - c * e.r, e.y - sn * e.r, col, this.ang, true);
        s.fx.sparks(e.x, e.y, col, 14, 700, this.ang, 0.8, 5, 0.35);
        s.screenFx('phit', e.x, e.y, 1, col); s.shakeIt(9 * this.big); s.stop(0.06); s.sfx('heavy', 0.9);
      }
    }
    const m = this.W;
    if (this.x < A.x - m || this.x > A.x + A.w + m || this.y < A.y - m || this.y > A.y + A.h + m || this.t > 3) {
      s.fx.ring(this.x, this.y, this.o.black ? '#e0102a' : this.o.col, 20, this.W, 0.3, 8);
      return false;
    }
    return true;
  }
  draw(ctx, R) {
    const W = this.W, black = this.o.black, edge = black ? '#e0102a' : this.o.col, core = black ? '#08080c' : '#ffffff';
    const im = this.o.img && R.assets && R.assets.abImg ? R.assets.abImg[this.o.img] : null;
    const shape = (x, y, a, k) => {
      ctx.save(); ctx.translate(x, y); ctx.rotate(this.ang); ctx.globalAlpha = a;
      if (im) { const S = W * 2.2 * k; ctx.drawImage(im.c, -S * im.c.width / im.c.height / 2, -S / 2, S * im.c.width / im.c.height, S); ctx.restore(); return; }
      const Wk = W * k, B = Wk * 0.55;
      ctx.beginPath(); // media luna que avanza hacia adelante
      ctx.moveTo(-B * 0.2, -Wk);
      ctx.quadraticCurveTo(B * 1.25, 0, -B * 0.2, Wk);
      ctx.quadraticCurveTo(B * 0.35, 0, -B * 0.2, -Wk);
      ctx.closePath();
      ctx.shadowColor = edge; ctx.shadowBlur = 28 * k;
      ctx.fillStyle = edge; ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.moveTo(-B * 0.05, -Wk * 0.82);
      ctx.quadraticCurveTo(B * 1.0, 0, -B * 0.05, Wk * 0.82);
      ctx.quadraticCurveTo(B * 0.45, 0, -B * 0.05, -Wk * 0.82);
      ctx.closePath(); ctx.fillStyle = core; ctx.fill();
      ctx.restore();
    };
    for (let i = 0; i < this.trail.length - 1; i++) shape(this.trail[i][0], this.trail[i][1], 0.12 + 0.05 * i, 0.9);
    R.glowAt(ctx, this.x, this.y, edge, W * 1.6, 0.6);
    shape(this.x, this.y, 1, 1);
  }
}

// paso instantáneo: desaparece y aparece detrás del rival con un tajo (varias veces)
class ShunpoAct extends Act {
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 2, 1, 5); this.k = 0; this.next = 0; this.slashes = [];
    this.moveOverride = true; f.ctrl = this; f.st.channel = this.n * 0.3 + 0.1;
  }
  update(dt) {
    const f = this.f, s = this.sim;
    this.t += dt;
    if (!f.alive) return this.end();
    f.vx *= Math.exp(-8 * dt); f.vy *= Math.exp(-8 * dt);
    const tg = f.target;
    if (this.k < this.n && this.t >= this.next) {
      if (!tg || !tg.alive) return this.end();
      if (s.fx.on) { s.fx.ghost(f, 0.6, 0.4); s.fx.dust(f.x, f.y, '#ffffff', 5); }
      // aparece del otro lado del rival
      const from = angTo(tg, f) + Math.PI + (this.k % 2 ? 0.7 : -0.7), d = tg.r + f.r + 30, A = s.arena;
      f.x = clamp(tg.x + Math.cos(from) * d, A.x + f.r, A.x + A.w - f.r); f.y = clamp(tg.y + Math.sin(from) * d, A.y + f.r, A.y + A.h - f.r);
      const a2 = angTo(f, tg);
      if (f.weapon) f.weapon.ang = a2 - 1.1;
      s.damage(tg, (+this.cfg.dmg || 24) / this.n * (f.bankai ? 1.3 : 1), f, { melee: true, tag: 'shunpo' });
      tg.st.stun = Math.max(tg.st.stun, 0.22);
      s.knock(tg, Math.cos(a2), Math.sin(a2), 420);
      s.fx.impact(tg.x, tg.y, f.bankai ? '#e0102a' : this.col, a2, true); s.fx.streaks(tg.x, tg.y, '#ffffff', a2, 10);
      s.sfx('slash', 0.9); s.shakeIt(6); s.stop(0.05);
      this.slashes.push({ x: tg.x, y: tg.y, a: a2 + Math.PI / 2, t: this.t });
      this.k++; this.next = this.t + 0.3;
    }
    if (this.k >= this.n && this.t > this.next - 0.1) return this.end();
    return true;
  }
  draw(ctx) {
    for (const sl of this.slashes) {
      const age = this.t - sl.t, a = 1 - sat(age / 0.3);
      if (a <= 0) continue;
      ctx.save(); ctx.translate(sl.x, sl.y); ctx.rotate(sl.a); ctx.globalAlpha = a;
      const L = 150 * (0.6 + 0.4 * easeOutCubic(sat(age / 0.08)));
      ctx.strokeStyle = this.f.bankai ? '#e0102a' : '#ffffff'; ctx.lineCap = 'round';
      ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.restore();
    }
  }
}
