// ===================== Habilidades épicas (tornado, agujero negro, dragón, veneno, lluvia de espadas, pilar de luz) =====================
// ---------- habilidades nuevas ----------
class TornadoAct extends Act { // tornado que persigue, arrastra y golpea
  constructor(sim, f, a) {
    super(sim, f, a);
    this.x = f.x; this.y = f.y; this.R = 96; this.pull = 250;
    this.dur = clamp(+this.cfg.dur || 3.5, 1, 8); this.total = +this.cfg.dmg || 55; this.tick = 0.2; this.layer = 2;
    const tg = f.target; const an = tg ? angTo(f, tg) : 0;
    this.vx = Math.cos(an) * 260; this.vy = Math.sin(an) * 260;
    sim.sfx('spin', 0.9); sim.sfx('whoosh', 0.7); sim.screenFx('tornado', f.x, f.y, 1, this.col);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    const live = this.t < this.dur;
    const tg = f.target && f.target.alive ? f.target : null;
    if (live && tg) { const an = Math.atan2(tg.y - this.y, tg.x - this.x); this.vx += Math.cos(an) * 520 * dt; this.vy += Math.sin(an) * 520 * dt; }
    const sp = Math.hypot(this.vx, this.vy), mx = 330; if (sp > mx) { this.vx *= mx / sp; this.vy *= mx / sp; }
    this.x = clamp(this.x + this.vx * dt, A.x + this.R * 0.6, A.x + A.w - this.R * 0.6);
    this.y = clamp(this.y + this.vy * dt, A.y + this.R * 0.6, A.y + A.h - this.R * 0.6);
    if (!live) return this.t < this.dur + 0.4;
    for (const e of s.enemiesOf(f)) {
      if (e.st.hidden > 0) continue;
      const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy) || 1;
      if (d < this.pull + e.r) { const k = 1 - d / (this.pull + e.r); e.vx += (dx / d) * 1500 * k * dt - (dy / d) * 900 * k * dt; e.vy += (dy / d) * 1500 * k * dt + (dx / d) * 900 * k * dt; }
    }
    this.tick -= dt;
    if (this.tick <= 0) {
      this.tick = 0.2;
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < this.R + e.r) { s.damage(e, this.total * 0.2 / this.dur, f, { quiet: true, tag: 'tornado' }); s.fx.sparks(e.x, e.y, lighten(this.col, 0.4), 3, 380); }
      }
      s.fx.dust(this.x, this.y + this.R * 0.7, '#cfd4dc', 2);
    }
    return true;
  }
  draw(ctx, R) {
    const p = sat(this.t / 0.35), fade = 1 - sat((this.t - this.dur) / 0.4), k = easeOutBack(p) * fade;
    if (k <= 0.01) return;
    ctx.save(); ctx.translate(this.x, this.y);
    R.glow(0, 0, this.col, this.R * 3.2, 0.35 * fade);
    for (let i = 0; i < 9; i++) {
      const u = i / 8, y = (u - 0.5) * this.R * 2.2 * k, w = this.R * (0.35 + u * 0.95) * k, wob = Math.sin(this.t * 9 + i * 0.8) * 10;
      ctx.beginPath(); ctx.ellipse(wob, y, w, w * 0.24, 0, 0, TAU);
      ctx.globalAlpha = (0.35 + 0.5 * (i % 2)) * fade; ctx.lineWidth = 9 - u * 3; ctx.strokeStyle = i % 2 ? lighten(this.col, 0.55) : this.col; ctx.stroke();
    }
    for (let i = 0; i < 10; i++) { // escombros girando
      const a = this.t * (6 + i % 3) + i * 1.7, rr = this.R * (0.6 + (i % 4) * 0.22) * k, y = ((i * 37) % 100 / 100 - 0.5) * this.R * 1.8 * k;
      ctx.globalAlpha = 0.85 * fade; ctx.fillStyle = i % 2 ? '#ffffff' : darken(this.col, 0.3);
      ctx.fillRect(Math.cos(a) * rr - 4, y + Math.sin(a) * rr * 0.24 - 4, 8, 8);
    }
    ctx.restore();
  }
}
class BlackHoleAct extends Act { // agujero negro: chupa y explota
  constructor(sim, f, a) {
    super(sim, f, a);
    const A = sim.arena, tg = f.target && f.target.alive ? f.target : f;
    const mx = (f.x + tg.x) / 2, my = (f.y + tg.y) / 2;
    this.x = clamp(mx, A.x + 140, A.x + A.w - 140); this.y = clamp(my, A.y + 140, A.y + A.h - 140);
    this.dur = clamp(+this.cfg.dur || 2.2, 0.8, 6); this.dmg = +this.cfg.dmg || 70; this.R = 70; this.pull = 430; this.layer = 0; this.boom = false;
    sim.sfx('charge', 1); sim.screenFx('shock', this.x, this.y, 1, this.col);
    sim.screenFx('vortex', this.x, this.y, 1, this.col);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.t < this.dur) {
      const k0 = sat(this.t / 0.4);
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const dx = this.x - e.x, dy = this.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d < this.pull) { const k = (1 - d / this.pull) * k0; e.vx += (dx / d) * 2100 * k * dt + (-dy / d) * 500 * k * dt; e.vy += (dy / d) * 2100 * k * dt + (dx / d) * 500 * k * dt; }
      }
      if (Math.floor(this.t * 20) !== Math.floor((this.t - dt) * 20)) s.fx.add({ k: 'dot', x: this.x + Math.cos(this.t * 7) * 260, y: this.y + Math.sin(this.t * 7) * 260, vx: -Math.cos(this.t * 7) * 700, vy: -Math.sin(this.t * 7) * 700, life: 0.36, s0: 7, s1: 2, c: lighten(this.col, 0.4) });
      return true;
    }
    if (!this.boom) {
      this.boom = true;
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        const dx = e.x - this.x, dy = e.y - this.y, d = Math.hypot(dx, dy) || 1;
        if (d < 260 + e.r) { s.damage(e, this.dmg * (1 - 0.5 * sat(d / 300)), f, { tag: 'agujero negro' }); s.knock(e, dx / d, dy / d, 1700); }
      }
      s.fx.flash(this.x, this.y, '#ffffff', 340, 0.3); s.fx.ring(this.x, this.y, this.col, 30, 420, 0.5, 18); s.fx.ring(this.x, this.y, '#ffffff', 20, 300, 0.4, 8);
      s.fx.sparks(this.x, this.y, lighten(this.col, 0.5), 30, 1100); s.fx.embers(this.x, this.y, this.col, 20, 700);
      s.sfx('explosion', 1); s.shakeIt(16); s.stop(0.08); s.screenFx('boom', this.x, this.y, 1.4, this.col);
    }
    return this.t < this.dur + 0.3;
  }
  draw(ctx, R) {
    if (this.t > this.dur) return;
    const k = easeOutBack(sat(this.t / 0.4)) * (1 - sat((this.t - this.dur + 0.15) / 0.15) * 0.8), r = this.R * k;
    ctx.save(); ctx.translate(this.x, this.y);
    R.glow(0, 0, this.col, r * 7, 0.55);
    const g = ctx.createRadialGradient(0, 0, r * 0.5, 0, 0, r * 4); g.addColorStop(0, rgba(darken(this.col, 0.6), 0.55)); g.addColorStop(1, rgba(this.col, 0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 4, 0, TAU); ctx.fill();
    ctx.rotate(this.t * 2.6);
    for (let i = 0; i < 3; i++) { // disco de acreción
      ctx.save(); ctx.rotate(i * 1.05); ctx.beginPath(); ctx.ellipse(0, 0, r * (2.2 - i * 0.3), r * (0.75 - i * 0.1), 0, 0, TAU);
      ctx.lineWidth = 10 - i * 3; ctx.strokeStyle = i === 1 ? lighten(this.col, 0.6) : this.col; ctx.globalAlpha = 0.9 - i * 0.2; ctx.stroke(); ctx.restore();
    }
    ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = '#05050a'; ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = lighten(this.col, 0.6); ctx.stroke();
    ctx.restore();
  }
}
class DragonAct extends Act { // dragón de energía que persigue y muerde
  constructor(sim, f, a) {
    super(sim, f, a);
    const tg = f.target; this.ang = tg ? angTo(f, tg) + 0.9 : 0;
    this.x = f.x + Math.cos(this.ang) * f.r; this.y = f.y + Math.sin(this.ang) * f.r;
    this.dur = clamp(+this.cfg.dur || 3.5, 1, 8); this.dmg = +this.cfg.dmg || 50; this.sp = 620; this.layer = 2; this.done = false;
    this.seg = []; for (let i = 0; i < 16; i++) this.seg.push([this.x, this.y]);
    sim.sfx('go', 0.8); sim.sfx('whoosh', 0.9);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (!this.done) {
      const tg = f.target && f.target.alive ? f.target : null;
      if (tg) this.ang = turnToward(this.ang, Math.atan2(tg.y - this.y, tg.x - this.x), (2.4 + this.t * 0.8) * dt);
      this.ang += Math.sin(this.t * 9) * 1.4 * dt; // ondula
      this.sp = Math.min(1050, this.sp + 160 * dt);
      this.x += Math.cos(this.ang) * this.sp * dt; this.y += Math.sin(this.ang) * this.sp * dt;
      if (this.x < A.x + 20 || this.x > A.x + A.w - 20) { this.ang = Math.PI - this.ang; this.x = clamp(this.x, A.x + 20, A.x + A.w - 20); }
      if (this.y < A.y + 20 || this.y > A.y + A.h - 20) { this.ang = -this.ang; this.y = clamp(this.y, A.y + 20, A.y + A.h - 20); }
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < e.r + 30) {
          s.damage(e, this.dmg, f, { tag: 'dragón' }); s.knock(e, Math.cos(this.ang), Math.sin(this.ang), 1300);
          s.fx.flash(this.x, this.y, '#ffffff', 220, 0.25); s.fx.embers(this.x, this.y, this.col, 22, 650); s.fx.ring(this.x, this.y, this.col, 20, 220, 0.4, 12);
          s.sfx('explosion', 0.8); s.shakeIt(12); s.stop(0.06); s.screenFx('boom', this.x, this.y, 1, this.col);
          this.done = true; this.doneT = this.t; break;
        }
      }
      if (this.t > this.dur && !this.done) { this.done = true; this.doneT = this.t; s.fx.embers(this.x, this.y, this.col, 10, 400); }
      if (Math.floor(this.t * 30) !== Math.floor((this.t - dt) * 30)) s.fx.add({ k: 'glow', x: this.x, y: this.y, vx: 0, vy: 0, life: 0.3, s0: 60, s1: 10, c: this.col, a: 0.7 });
    }
    // el cuerpo sigue a la cabeza
    let px = this.x, py = this.y;
    for (const sg of this.seg) { const dx = sg[0] - px, dy = sg[1] - py, d = Math.hypot(dx, dy) || 1, L = 26; if (d > L) { sg[0] = px + dx / d * L; sg[1] = py + dy / d * L; } px = sg[0]; py = sg[1]; }
    return !this.done || this.t - this.doneT < 0.35;
  }
  draw(ctx, R) {
    const fade = this.done ? 1 - sat((this.t - this.doneT) / 0.35) : sat(this.t / 0.15);
    if (fade <= 0.01) return;
    ctx.save(); ctx.globalAlpha = fade;
    const n = this.seg.length;
    for (let i = n - 1; i >= 0; i--) {
      const [x, y] = this.seg[i], u = i / n, r = 26 * (1 - u * 0.75);
      R.glow(x, y, this.col, r * 3.2, 0.25);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = i % 2 ? this.col : lighten(this.col, 0.35); ctx.fill();
      if (i % 3 === 0) { ctx.beginPath(); ctx.arc(x, y - r * 0.6, r * 0.35, 0, TAU); ctx.fillStyle = darken(this.col, 0.25); ctx.fill(); }
    }
    ctx.translate(this.x, this.y); ctx.rotate(this.ang);
    R.glow(0, 0, this.col, 150, 0.6);
    ctx.beginPath(); ctx.moveTo(48, 0); ctx.lineTo(10, -26); ctx.lineTo(-22, -20); ctx.lineTo(-30, 0); ctx.lineTo(-22, 20); ctx.lineTo(10, 26); ctx.closePath();
    ctx.fillStyle = this.col; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = darken(this.col, 0.35); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-14, -18); ctx.lineTo(-40, -40); ctx.lineTo(-24, -14); ctx.moveTo(-14, 18); ctx.lineTo(-40, 40); ctx.lineTo(-24, 14); ctx.fillStyle = lighten(this.col, 0.5); ctx.fill();
    ctx.beginPath(); ctx.arc(14, -11, 6, 0, TAU); ctx.arc(14, 11, 6, 0, TAU); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.beginPath(); ctx.arc(16, -11, 3, 0, TAU); ctx.arc(16, 11, 3, 0, TAU); ctx.fillStyle = '#111'; ctx.fill();
    ctx.restore();
  }
}

// ---------- habilidades del paquete nuevo ----------
class PoisonAct extends Act { // nube de veneno: daño por segundo y frena
  constructor(sim, f, a) {
    super(sim, f, a);
    const tg = f.target && f.target.alive ? f.target : f, A = sim.arena;
    this.R = 190; this.x = clamp(tg.x, A.x + 60, A.x + A.w - 60); this.y = clamp(tg.y, A.y + 60, A.y + A.h - 60);
    this.dur = clamp(+this.cfg.dur || 4, 1, 8); this.total = +this.cfg.dmg || 60; this.tick = 0.25; this.layer = 0;
    this.puffs = []; for (let i = 0; i < 9; i++) this.puffs.push([sim.frng() * TAU, 0.25 + sim.frng() * 0.6, 0.6 + sim.frng() * 0.6]);
    sim.sfx('zone', 0.8); sim.screenFx('poison', this.x, this.y, 1, this.col);
  }
  update(dt) {
    const s = this.sim, f = this.f;
    this.t += dt;
    if (this.t > 0.25 && this.t < 0.25 + this.dur) {
      this.tick -= dt;
      if (this.tick <= 0) {
        this.tick = 0.25;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          if (Math.hypot(e.x - this.x, e.y - this.y) < this.R + e.r * 0.5) {
            s.damage(e, this.total * 0.25 / this.dur, f, { quiet: true, tag: 'poison' });
            e.st.slow = Math.max(e.st.slow, 0.4);
            s.fx.sparkle(e.x, e.y, this.col, 2, e.r);
          }
        }
      }
    }
    return this.t < 0.25 + this.dur + 0.45;
  }
  draw(ctx, R) {
    const appear = easeOutBack(sat(this.t / 0.3)), fade = 1 - sat((this.t - 0.25 - this.dur) / 0.45), Rr = this.R * appear;
    if (fade <= 0) return;
    ctx.save(); ctx.translate(this.x, this.y);
    ctx.globalAlpha = 0.2 * fade; ctx.fillStyle = this.col; ctx.beginPath(); ctx.arc(0, 0, Rr, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.8 * fade; ctx.setLineDash([18, 12]); ctx.lineDashOffset = -this.t * 40; ctx.lineWidth = 5; ctx.strokeStyle = this.col; ctx.stroke(); ctx.setLineDash([]);
    for (const [an, rr, sc] of this.puffs) { // burbujas tóxicas que suben
      const u = (this.t * 0.6 * sc + rr) % 1, px = Math.cos(an + this.t * 0.4) * Rr * rr, py = Math.sin(an + this.t * 0.4) * Rr * rr - u * 40;
      ctx.globalAlpha = fade * (1 - u) * 0.9; ctx.beginPath(); ctx.arc(px, py, 8 + 10 * sc * u, 0, TAU); ctx.lineWidth = 3; ctx.strokeStyle = lighten(this.col, 0.4); ctx.stroke();
    }
    ctx.restore();
    if (!R.glowPass) for (let i = 0; i < 3; i++) R.pixLoop('cloud', this.col, this.t + i * 0.27, this.x + Math.cos(i * 2.1 + this.t * 0.5) * this.R * 0.45, this.y + Math.sin(i * 2.1 + this.t * 0.5) * this.R * 0.45, this.R * 1.05 * appear, 0.8 * fade);
  }
}
class SwordRainAct extends Act { // lluvia de espadas pixel
  constructor(sim, f, a) {
    super(sim, f, a);
    this.n = clamp(this.cfg.count | 0 || 8, 2, 16); this.dmg = (+this.cfg.dmg || 60) / this.n; this.R = 85; this.layer = 2;
    const w = f.cfg && f.cfg.weapon, own = w && w.kind === 'image' && w.lib ? w.lib : w && WEAPON_ART[w.kind] && w.kind !== 'bow' && w.kind !== 'shield' ? ['v', w.kind, luminance(f.color) > 0.75 ? '#e0444f' : f.color] : null;
    this.sw = [];
    for (let k = 0; k < this.n; k++) this.sw.push({ t0: 0.25 + k * 0.11, x: 0, y: 0, started: false, done: false, lib: own || ['w', 316 + ((k * 7 + f.idx * 3) % 30)], tilt: (sim.frng() - 0.5) * 0.4 });
    sim.sfx('charge', 0.5); sim.sfx('whoosh', 0.6);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    for (const w of this.sw) {
      if (w.done) continue;
      const lt = this.t - w.t0; if (lt < 0) continue;
      if (!w.started) {
        w.started = true;
        const tg = f.target && f.target.alive ? f.target : null;
        w.x = clamp((tg ? tg.x + tg.vx * 0.25 : A.x + A.w / 2) + (s.rng() - 0.5) * 220, A.x + 40, A.x + A.w - 40);
        w.y = clamp((tg ? tg.y + tg.vy * 0.25 : A.y + A.h / 2) + (s.rng() - 0.5) * 220, A.y + 40, A.y + A.h - 40);
      }
      if (lt >= 0.42) {
        w.done = true;
        for (const e of s.enemiesOf(f)) {
          if (e.st.hidden > 0) continue;
          const d = Math.hypot(e.x - w.x, e.y - w.y);
          if (d < this.R + e.r) { const an = Math.atan2(e.y - w.y, e.x - w.x); s.damage(e, this.dmg, f, { aoe: true }); s.knock(e, Math.cos(an), Math.sin(an), 380); }
        }
        s.fx.sparks(w.x, w.y, lighten(this.col, 0.4), 8, 520); s.fx.ring(w.x, w.y, this.col, 10, this.R * 1.2, 0.3, 6);
        s.fx.shards(w.x, w.y, '#d9e2ec', 4, 380, 8); s.decal(w.x, w.y, 26, 1.5);
        s.sfx('clang', 0.5); s.shakeIt(5); s.screenFx('sword', w.x, w.y, 1, this.col);
      }
    }
    return this.t < this.sw[this.n - 1].t0 + 0.42 + 0.5;
  }
  draw(ctx, R) {
    for (const w of this.sw) {
      if (!w.started) continue;
      const lt = this.t - w.t0;
      if (!w.done) {
        const p = sat(lt / 0.42), y = lerp(w.y - 900, w.y, p * p);
        ctx.save(); ctx.globalAlpha = 0.4 + 0.4 * p; ctx.strokeStyle = this.col; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(w.x, w.y, this.R * (1.2 - 0.4 * p), this.R * (1.2 - 0.4 * p) * 0.45, 0, 0, TAU); ctx.stroke(); ctx.restore();
        R.glow(w.x, y, this.col, 90, 0.7);
        R.libSword(ctx, w.lib, w.x, y - 160, 190, Math.PI / 2 + w.tilt, 1);
      } else if (lt < 0.42 + 0.5) { // la espada queda clavada y se desvanece
        const k = 1 - sat((lt - 0.42) / 0.5);
        R.libSword(ctx, w.lib, w.x, w.y - 160, 190, Math.PI / 2 + w.tilt, k);
      }
    }
  }
}
class HolyAct extends Act { // pilar de luz sagrada
  constructor(sim, f, a) {
    super(sim, f, a);
    const tg = f.target && f.target.alive ? f.target : f;
    this.tg = tg; this.x = tg.x; this.y = tg.y; this.R = 145; this.dmg = +this.cfg.dmg || 55; this.layer = 2; this.hit = false;
    sim.sfx('charge', 0.7);
  }
  update(dt) {
    const s = this.sim, f = this.f, A = s.arena;
    this.t += dt;
    if (this.t < 0.7 && this.tg.alive) { this.x = lerp(this.x, this.tg.x, 0.12); this.y = lerp(this.y, this.tg.y, 0.12); }
    this.x = clamp(this.x, A.x + 50, A.x + A.w - 50); this.y = clamp(this.y, A.y + 50, A.y + A.h - 50);
    if (!this.hit && this.t >= 0.95) {
      this.hit = true; let done = 0;
      for (const e of s.enemiesOf(f)) {
        if (e.st.hidden > 0) continue;
        if (Math.hypot(e.x - this.x, e.y - this.y) < this.R + e.r) { s.damage(e, this.dmg, f, { aoe: true, tag: 'holy' }); e.st.slow = Math.max(e.st.slow, 0.5); done += this.dmg; }
      }
      if (done > 0 && f.alive) s.heal(f, Math.round(done * 0.25));
      s.fx.flash(this.x, this.y, '#fff6c8', 300, 0.35); s.fx.ring(this.x, this.y, '#ffe27a', 30, this.R * 1.6, 0.5, 12);
      s.fx.sparkle(this.x, this.y, '#fff3a8', 16, this.R);
      s.sfx('beam', 0.8); s.sfx('explosion', 0.4); s.shakeIt(10); s.screenFx('holy', this.x, this.y, 1, '#ffcf3a');
    }
    return this.t < 1.6;
  }
  draw(ctx, R) {
    const A = this.sim.arena, t = this.t;
    ctx.save(); ctx.translate(this.x, this.y);
    if (t < 0.95) { // círculo mágico que marca el piso
      const p = easeOutBack(sat(t / 0.35));
      ctx.rotate(t * 1.5); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffd84a'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, this.R * p, 0, TAU); ctx.stroke();
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, this.R * 0.78 * p, 0, TAU); ctx.stroke();
      starPath(ctx, 0, 0, this.R * 0.76 * p, this.R * 0.3 * p, 6, 0); ctx.stroke();
      ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 25); ctx.fillStyle = '#ffe27a'; ctx.beginPath(); ctx.arc(0, 0, this.R * p, 0, TAU); ctx.fill();
    }
    ctx.restore();
    if (t > 0.75) { // el pilar baja del cielo
      const q = t < 0.95 ? sat((t - 0.75) / 0.2) : 1 - sat((t - 1.05) / 0.5), w = this.R * 1.25 * (t < 0.95 ? 0.3 + 0.7 * q : 1 + 0.3 * (1 - q));
      if (q > 0) {
        const top = A.y - 40, g = ctx.createLinearGradient(this.x - w / 2, 0, this.x + w / 2, 0);
        g.addColorStop(0, 'rgba(255,226,122,0)'); g.addColorStop(0.3, 'rgba(255,226,122,' + 0.75 * q + ')'); g.addColorStop(0.5, 'rgba(255,255,255,' + q + ')'); g.addColorStop(0.7, 'rgba(255,226,122,' + 0.75 * q + ')'); g.addColorStop(1, 'rgba(255,226,122,0)');
        ctx.fillStyle = g; ctx.fillRect(this.x - w / 2, top, w, this.y - top + 30);
        R.glow(this.x, this.y, '#ffe27a', this.R * 2.4, q);
      }
    }
  }
}
