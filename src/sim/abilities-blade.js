// Habilidades de espadachín: Getsuga Tenshō, Shunpo y Mugetsu (y la transformación Bankai vive en sim.js)

// carga con el arma levantada y lanza una onda en media luna gigante que atraviesa todo
class GetsugaAct extends Act {
  constructor(sim, f, a, big = 1) {
    super(sim, f, a);
    this.big = big; this.wind = big > 1 ? 0.95 : 0.3;
    this.dmg = +this.cfg.dmg || (big > 1 ? 120 : 40);
    const tg = f.target; this.ang = tg ? angTo(f, tg) : f.heading;
    f.st.channel = this.wind + 0.1; f.channelSlow = 0.25;
    if (big > 1) { sim.flashIt(0.35, '#000000'); sim.sfx('charge', 1); sim.ents.push(new DarkFx(sim, 2.2)); }
    else sim.sfx('charge', 0.5);
    this.layer = 2;
  }
  draw(ctx, R) { // energía que se junta en el filo del arma
    const f = this.f, w = f.weapon, k = sat(this.t / this.wind);
    if (!w || this.t >= this.wind) return;
    const L = w.len * f.r * (1 - w.grip) * 0.8, x = f.x + Math.cos(w.ang) * L, y = f.y + Math.sin(w.ang) * L;
    const black = f.bankai || this.big > 1, col = black ? '#e0102a' : this.col;
    R.glowAt(ctx, x, y, col, f.r * (1.2 + 2.2 * k) * this.big * 0.6, 0.85);
    ctx.save(); ctx.globalAlpha = 0.9; ctx.strokeStyle = black ? '#000000' : '#ffffff'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x, y, f.r * (0.3 + 0.5 * k) * (1 + i * 0.4) * this.big * 0.7, this.t * 9 + i * 2, this.t * 9 + i * 2 + 2.2); ctx.stroke(); }
    ctx.restore();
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
    const cross = !!f.bankai && this.big === 1; // Bankai: Getsuga Jūjishō, dos medias lunas en cruz que dejan llamas negras
    s.ents.push(new GetsugaWave(s, f, this.ang, { dmg: this.dmg, big: this.big, black: !!f.bankai || this.big > 1, col: this.col, img: this.cfg.id, cross }));
    if (cross) { s.bannerT = 0; s.banner = 'Getsuga Jūjishō'; }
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
        if (this.o.cross) s.ents.push(new BlackFlame(s, this.owner, e.x, e.y));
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
    if (this.t < 0.16) { // arco del tajo saliendo del arma
      const o = this.owner, k = this.t / 0.16;
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = edge; ctx.lineWidth = 16 * this.big; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 2.6 * this.big * 0.8, this.ang - 1.3, this.ang + 1.3); ctx.stroke(); ctx.restore();
    }
    if (this.o.cross) { // dos medias lunas cruzadas
      const base = this.ang;
      for (const off of [-0.55, 0.55]) { this.ang = base + off; for (let i = 0; i < this.trail.length - 1; i++) shape(this.trail[i][0], this.trail[i][1], 0.1 + 0.04 * i, 0.9); shape(this.x, this.y, 1, 1); }
      this.ang = base; R.glowAt(ctx, this.x, this.y, '#e0102a', W * 1.9, 0.7);
      ctx.save(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.9; ctx.beginPath(); ctx.arc(this.x, this.y, W * 0.12, 0, TAU); ctx.fill(); ctx.restore();
      return;
    }
    for (let i = 0; i < this.trail.length - 1; i++) shape(this.trail[i][0], this.trail[i][1], 0.12 + 0.05 * i, 0.9);
    if (this.big > 1 && !im) { // llamas negras con borde rojo alrededor de la onda grande
      ctx.save(); ctx.translate(this.x, this.y); ctx.rotate(this.ang);
      for (let i = 0; i < 14; i++) {
        const v = (i / 13 - 0.5) * 2, y = v * W * 0.9, x = W * 0.5 * (1 - v * v) + 10, fl = 40 + 30 * Math.sin(this.t * 30 + i * 1.7);
        ctx.fillStyle = i % 2 ? '#e0102a' : '#0a0a0e'; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(x - 10, y - 16); ctx.lineTo(x + fl, y + Math.sin(i + this.t * 20) * 10); ctx.lineTo(x - 10, y + 16); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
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
    if (this.k >= this.n && !this.air && !this.airDone && f.bankai && tg && tg.alive && this.t > this.next - 0.12) { // Bankai: lo manda al aire
      this.air = { hits: 0, next: this.t + 0.12, total: 7 };
      tg.airT = tg.airMax = 1.5; tg.vx *= 0.1; tg.vy *= 0.1; f.selfAir = true; f.airMax = f.airT = 1.5;
      s.damage(tg, (+this.cfg.dmg || 24) * 0.3, f, { tag: 'shunpo' }); s.fx.ring(tg.x, tg.y, '#e0102a', tg.r, tg.r * 3.5, 0.4, 10); s.sfx('whoosh', 1); s.shakeIt(8);
      f.st.channel = 1.6; f.st.invuln = Math.max(f.st.invuln, 1.4);
    }
    if (this.air) {
      const A = this.air;
      if (!tg || !tg.alive) { f.selfAir = false; f.airT = 0; return this.end(); }
      if (tg.airT < 0.3) tg.airT = 0.3; f.airT = tg.airT; f.airMax = tg.airMax;
      if (this.t >= A.next) {
        if (A.hits < A.total) { // aparece por todos lados alrededor del rival y lo corta
          if (s.fx.on) s.fx.ghost(f, 0.5, 0.3);
          const an = A.hits * 2.4 + 0.4, d = tg.r + f.r + 16;
          f.x = tg.x + Math.cos(an) * d; f.y = tg.y + Math.sin(an) * d;
          const a2 = angTo(f, tg); if (f.weapon) f.weapon.ang = a2 + (A.hits % 2 ? 0.9 : -0.9);
          s.damage(tg, (+this.cfg.dmg || 24) * 0.12, f, { melee: true, tag: 'shunpo', quiet: A.hits % 2 === 1 });
          s.fx.streaks(tg.x, tg.y - 0, '#ffffff', a2, 8); s.sfx('slash', 0.6); s.stop(0.03); s.shakeIt(4);
          this.slashes.push({ x: tg.x, y: tg.y, a: a2 + Math.PI / 2 + (A.hits % 2 ? 0.5 : -0.5), t: this.t, air: true });
          A.hits++; A.next = this.t + 0.085;
        } else { // remate: lo estrella contra el piso
          tg.airT = 0.01; f.selfAir = false; f.airT = 0;
          s.damage(tg, (+this.cfg.dmg || 24) * 0.45, f, { melee: true, tag: 'shunpo' });
          tg.st.stun = Math.max(tg.st.stun, 0.5); s.knock(tg, 0, 1, 500);
          s.fx.ring(tg.x, tg.y, '#e0102a', tg.r, tg.r * 4, 0.45, 14); s.fx.ring(tg.x, tg.y, '#111116', tg.r, tg.r * 3, 0.4, 20);
          s.fx.sparks(tg.x, tg.y, '#e0102a', 24, 900); s.fx.dust(tg.x, tg.y + tg.r * 0.7, '#555', 12);
          s.shakeIt(14); s.stop(0.12); s.sfx('heavy', 1); s.screenFx('phit', tg.x, tg.y, 1.2, '#e0102a');
          this.air = null; this.airDone = true; this.next = this.t + 0.35;
        }
      }
      return true;
    }
    if (this.k >= this.n && this.t > this.next - 0.1) return this.end();
    return true;
  }
  end() { if (this.f.selfAir) { this.f.selfAir = false; this.f.airT = 0; } return super.end(); }
  draw(ctx) {
    for (const sl of this.slashes) {
      const age = this.t - sl.t, a = 1 - sat(age / 0.3);
      if (a <= 0) continue;
      ctx.save(); ctx.translate(sl.x, sl.y - (sl.air ? 120 : 0)); ctx.rotate(sl.a); ctx.globalAlpha = a;
      const L = 150 * (0.6 + 0.4 * easeOutCubic(sat(age / 0.08)));
      ctx.strokeStyle = this.f.bankai ? '#e0102a' : '#ffffff'; ctx.lineCap = 'round';
      ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-L, 0); ctx.lineTo(L, 0); ctx.stroke();
      ctx.restore();
    }
  }
}

// columna de energía negra y roja mientras se transforma (va debajo de las bolas)
class BankaiFx {
  constructor(sim, f, dur) { this.sim = sim; this.f = f; this.t = 0; this.dur = dur; this.layer = 1; }
  update(dt) {
    const s = this.sim, f = this.f; this.t += dt;
    if (s.fx.on && this.t < this.dur && s.frng() < dt * 70) {
      const a = s.frng() * TAU, d = f.r * (1.6 + s.frng() * 2.6);
      s.fx.sparks(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d, s.frng() < 0.55 ? '#e0102a' : '#16161c', 1, 320, a + Math.PI, 0.35, 5, 0.45);
    }
    return f.alive && this.t < this.dur + 0.6;
  }
  draw(ctx) {
    const f = this.f, k = sat(this.t / this.dur), out = this.t > this.dur ? 1 - sat((this.t - this.dur) / 0.6) : 1, A = this.sim.arena;
    ctx.save();
    ctx.globalAlpha = 0.45 * out * Math.min(1, k * 3); ctx.fillStyle = '#05050a'; ctx.fillRect(A.x, A.y, A.w, A.h); // todo se oscurece
    const W = f.r * (1.1 + 1.6 * easeOutCubic(k)) * (1 + 0.06 * Math.sin(this.t * 40)), top = A.y - 40;
    ctx.globalAlpha = out;
    const g = ctx.createLinearGradient(f.x - W, 0, f.x + W, 0);
    g.addColorStop(0, 'rgba(224,16,42,0)'); g.addColorStop(0.2, 'rgba(224,16,42,0.75)'); g.addColorStop(0.38, 'rgba(8,8,12,0.97)');
    g.addColorStop(0.62, 'rgba(8,8,12,0.97)'); g.addColorStop(0.8, 'rgba(224,16,42,0.75)'); g.addColorStop(1, 'rgba(224,16,42,0)');
    ctx.fillStyle = g; ctx.fillRect(f.x - W, top, W * 2, f.y - top + f.r * 0.6);
    ctx.lineCap = 'round'; // rayos rojos que suben en espiral
    for (let i = 0; i < 12; i++) {
      const ph = this.t * 8 + i * 0.52, x = f.x + Math.sin(ph) * W * 0.85, y = f.y + f.r - ((this.t * 1100 + i * 150) % (f.y - top + f.r));
      ctx.strokeStyle = i % 3 ? '#ff2a40' : '#ffffff'; ctx.globalAlpha = out * (0.5 + 0.5 * Math.cos(ph)); ctx.lineWidth = i % 3 ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ph) * 14, y - 110); ctx.stroke();
    }
    ctx.globalAlpha = out; ctx.strokeStyle = '#e0102a'; ctx.lineWidth = 6; // anillo en el suelo
    ctx.beginPath(); ctx.ellipse(f.x, f.y + f.r * 0.6, W * 1.3, W * 0.35, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }
}
// oscuridad del Mugetsu (debajo de las bolas para que se sigan viendo)
class DarkFx {
  constructor(sim, dur) { this.sim = sim; this.t = 0; this.dur = dur; this.layer = 0; }
  update(dt) { this.t += dt; return this.t < this.dur; }
  draw(ctx) {
    const A = this.sim.arena, a = Math.min(sat(this.t / 0.25), 1 - sat((this.t - this.dur + 0.5) / 0.5));
    ctx.save(); ctx.globalAlpha = 0.82 * a; ctx.fillStyle = '#030306'; ctx.fillRect(A.x, A.y, A.w, A.h); ctx.restore();
  }
}

// llamas negras que quedan donde pegó el Getsuga Jūjishō: queman a quien se quede adentro
class BlackFlame {
  constructor(sim, owner, x, y) { this.sim = sim; this.owner = owner; this.x = x; this.y = y; this.t = 0; this.tick = 0; this.R = 115; this.layer = 0; }
  update(dt) {
    const s = this.sim; this.t += dt; this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.25;
      for (const e of s.enemiesOf(this.owner)) if (e.alive && e.st.hidden <= 0 && Math.hypot(e.x - this.x, e.y - this.y) < this.R + e.r * 0.5) { s.damage(e, 4, this.owner, { tag: 'llama negra', quiet: true }); e.st.slow = Math.max(e.st.slow, 0.3); }
    }
    if (s.fx.on && s.frng() < dt * 40) s.fx.aura(this.x + (s.frng() - 0.5) * this.R * 1.6, this.y + (s.frng() - 0.5) * this.R * 1.2, 'void', '#e0102a');
    return this.t < 1.6;
  }
  draw(ctx, R) {
    const k = Math.min(sat(this.t / 0.15), 1 - sat((this.t - 1.2) / 0.4));
    R.glowAt(ctx, this.x, this.y, '#e0102a', this.R * 1.4, 0.5 * k);
    ctx.save(); ctx.globalAlpha = k;
    for (let i = 0; i < 16; i++) { // lenguas de fuego negras con borde rojo
      const a = i / 16 * TAU, r0 = this.R * (0.25 + 0.6 * ((i * 37) % 10) / 10), x = this.x + Math.cos(a) * r0, y = this.y + Math.sin(a) * r0 * 0.7;
      const hgt = 40 + 26 * Math.sin(this.t * 14 + i * 1.3);
      ctx.fillStyle = '#e0102a'; ctx.beginPath(); ctx.moveTo(x - 15, y); ctx.quadraticCurveTo(x, y - hgt * 1.25, x + 15, y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#0a0a0e'; ctx.beginPath(); ctx.moveTo(x - 10, y); ctx.quadraticCurveTo(x, y - hgt, x + 10, y); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
}
