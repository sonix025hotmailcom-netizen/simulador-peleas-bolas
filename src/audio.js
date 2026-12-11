// ===================== audio.js =====================
// Sonidos sintetizados (no hace falta ningún archivo). Funcionan igual en vivo
// y al exportar el video (OfflineAudioContext).

const _noiseCache = new WeakMap();
function noiseBuffer(ctx) {
  let b = _noiseCache.get(ctx);
  if (b) return b;
  const len = Math.floor(ctx.sampleRate * 1.5);
  b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  let s = 1234567;
  for (let i = 0; i < len; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; d[i] = (s / 0x7fffffff) * 2 - 1; }
  _noiseCache.set(ctx, b);
  return b;
}
function aEnv(ctx, out, t, a, peak, dur) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur);
  g.connect(out);
  return g;
}
function aOsc(ctx, type, f0, f1, t, dur, out) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
  o.connect(out);
  o.start(t); o.stop(t + dur + 0.06);
  return o;
}
function aNoise(ctx, t, dur, out, ftype, f0, f1, q = 1, off = 0) {
  const s = ctx.createBufferSource();
  s.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = ftype; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t);
  if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  s.connect(f); f.connect(out);
  s.start(t, off % 1.2, dur + 0.06);
  return s;
}

function playSfx(ctx, out, type, t, vol = 1, p = {}) {
  const v = vol;
  switch (type) {
    case 'hit':
      aNoise(ctx, t, 0.11, aEnv(ctx, out, t, 0.002, 0.45 * v, 0.11), 'bandpass', 2400, 900, 0.9);
      aOsc(ctx, 'sine', 190, 55, t, 0.14, aEnv(ctx, out, t, 0.002, 0.55 * v, 0.14));
      break;
    case 'heavy':
      aNoise(ctx, t, 0.32, aEnv(ctx, out, t, 0.003, 0.7 * v, 0.32), 'lowpass', 1800, 260, 0.7);
      aOsc(ctx, 'sine', 120, 34, t, 0.36, aEnv(ctx, out, t, 0.003, 0.9 * v, 0.36));
      break;
    case 'slash':
      aNoise(ctx, t, 0.17, aEnv(ctx, out, t, 0.01, 0.42 * v, 0.17), 'bandpass', 900, 4200, 1.4, 0.3);
      aOsc(ctx, 'triangle', 1500, 700, t, 0.08, aEnv(ctx, out, t, 0.002, 0.08 * v, 0.08));
      break;
    case 'clang':
      [1850, 2780, 4160].forEach((f, i) => aOsc(ctx, 'sine', f, f * 0.99, t, 0.5, aEnv(ctx, out, t, 0.001, (0.2 / (i + 1)) * v, 0.5)));
      aNoise(ctx, t, 0.04, aEnv(ctx, out, t, 0.001, 0.3 * v, 0.04), 'highpass', 3000, 3000, 0.7, 0.6);
      break;
    case 'dash':
      aNoise(ctx, t, 0.3, aEnv(ctx, out, t, 0.03, 0.5 * v, 0.28), 'bandpass', 420, 2800, 1.3, 0.1);
      break;
    case 'whoosh':
      aNoise(ctx, t, 0.22, aEnv(ctx, out, t, 0.02, 0.28 * v, 0.2), 'bandpass', 1800, 500, 1.6, 0.5);
      break;
    case 'charge':
      aOsc(ctx, 'sine', 220, 900, t, 0.45, aEnv(ctx, out, t, 0.05, 0.22 * v, 0.42));
      aOsc(ctx, 'triangle', 330, 1350, t, 0.45, aEnv(ctx, out, t, 0.05, 0.08 * v, 0.42));
      break;
    case 'beam': {
      const dur = p.dur || 1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.3 * v, t + 0.04);
      g.gain.setValueAtTime(0.3 * v, t + Math.max(0.05, dur - 0.08));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      g.connect(out);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1700; f.connect(g);
      aOsc(ctx, 'sawtooth', 110, 104, t, dur + 0.1, f);
      aOsc(ctx, 'sawtooth', 166, 160, t, dur + 0.1, f);
      const g2 = ctx.createGain(); g2.gain.value = 0.35; g2.connect(g);
      aNoise(ctx, t, dur + 0.1, g2, 'bandpass', 3200, 2600, 0.6, 0.2);
      break;
    }
    case 'shoot':
      aOsc(ctx, 'square', 980, 420, t, 0.07, aEnv(ctx, out, t, 0.002, 0.11 * v, 0.07));
      aNoise(ctx, t, 0.05, aEnv(ctx, out, t, 0.001, 0.14 * v, 0.05), 'highpass', 2200, 2200, 0.7, 0.4);
      break;
    case 'explosion':
      aNoise(ctx, t, 0.9, aEnv(ctx, out, t, 0.004, 0.9 * v, 0.9), 'lowpass', 1400, 110, 0.6, 0.7);
      aOsc(ctx, 'sine', 95, 26, t, 0.75, aEnv(ctx, out, t, 0.004, 1.0 * v, 0.75));
      break;
    case 'boom':
      aNoise(ctx, t, 0.45, aEnv(ctx, out, t, 0.003, 0.6 * v, 0.45), 'lowpass', 1600, 200, 0.6, 0.9);
      aOsc(ctx, 'sine', 110, 40, t, 0.4, aEnv(ctx, out, t, 0.003, 0.7 * v, 0.4));
      break;
    case 'heal':
      [660, 880, 1320].forEach((f, i) => aOsc(ctx, 'sine', f, f, t + i * 0.07, 0.35, aEnv(ctx, out, t + i * 0.07, 0.01, 0.16 * v, 0.35)));
      break;
    case 'shield':
      aOsc(ctx, 'sine', 520, 560, t, 0.55, aEnv(ctx, out, t, 0.02, 0.14 * v, 0.5));
      aOsc(ctx, 'sine', 780, 840, t, 0.55, aEnv(ctx, out, t, 0.02, 0.09 * v, 0.5));
      aNoise(ctx, t, 0.3, aEnv(ctx, out, t, 0.05, 0.08 * v, 0.25), 'bandpass', 5000, 3000, 1, 0.2);
      break;
    case 'freeze':
      [2093, 2637, 3136, 2349].forEach((f, i) => aOsc(ctx, 'sine', f, f, t + i * 0.045, 0.22, aEnv(ctx, out, t + i * 0.045, 0.002, 0.09 * v, 0.22)));
      aNoise(ctx, t, 0.3, aEnv(ctx, out, t, 0.01, 0.16 * v, 0.3), 'highpass', 5000, 5000, 0.8, 0.8);
      break;
    case 'ice_break':
      aNoise(ctx, t, 0.22, aEnv(ctx, out, t, 0.001, 0.3 * v, 0.22), 'highpass', 3000, 3000, 0.8, 0.1);
      [3100, 3900, 2700].forEach((f, i) => aOsc(ctx, 'sine', f, f * 0.9, t + i * 0.03, 0.15, aEnv(ctx, out, t + i * 0.03, 0.001, 0.07 * v, 0.15)));
      break;
    case 'zap': {
      const g = aEnv(ctx, out, t, 0.002, 0.6 * v, 0.28);
      aNoise(ctx, t, 0.28, g, 'bandpass', 3600, 1200, 0.5, 0.35);
      aOsc(ctx, 'sawtooth', 70, 50, t, 0.22, aEnv(ctx, out, t, 0.002, 0.2 * v, 0.22));
      break;
    }
    case 'blink':
      aOsc(ctx, 'sine', 1500, 300, t, 0.18, aEnv(ctx, out, t, 0.004, 0.2 * v, 0.18));
      aOsc(ctx, 'sine', 3000, 700, t, 0.18, aEnv(ctx, out, t, 0.004, 0.06 * v, 0.18));
      break;
    case 'pickup':
      aOsc(ctx, 'sine', 880, 880, t, 0.09, aEnv(ctx, out, t, 0.003, 0.2 * v, 0.09));
      aOsc(ctx, 'sine', 1320, 1320, t + 0.08, 0.16, aEnv(ctx, out, t + 0.08, 0.003, 0.2 * v, 0.16));
      break;
    case 'gem':
      [1046, 1318, 1568, 2093].forEach((f, i) => aOsc(ctx, 'triangle', f, f, t + i * 0.05, 0.2, aEnv(ctx, out, t + i * 0.05, 0.003, 0.12 * v, 0.2)));
      break;
    case 'transform': {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(5000, t + 1.0);
      f.connect(aEnv(ctx, out, t, 0.08, 0.25 * v, 1.2));
      aOsc(ctx, 'sawtooth', 220, 440, t, 1.1, f);
      aOsc(ctx, 'sawtooth', 330, 660, t, 1.1, f);
      [660, 880, 1100, 1320].forEach((fq, i) => aOsc(ctx, 'sine', fq, fq, t + 0.5 + i * 0.06, 0.6, aEnv(ctx, out, t + 0.5 + i * 0.06, 0.01, 0.08 * v, 0.6)));
      break;
    }
    case 'count':
      aOsc(ctx, 'sine', 660, 660, t, 0.16, aEnv(ctx, out, t, 0.003, 0.3 * v, 0.16));
      aOsc(ctx, 'sine', 1320, 1320, t, 0.12, aEnv(ctx, out, t, 0.003, 0.08 * v, 0.12));
      break;
    case 'go': {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
      f.connect(aEnv(ctx, out, t, 0.004, 0.25 * v, 0.55));
      aOsc(ctx, 'sawtooth', 330, 330, t, 0.55, f);
      aOsc(ctx, 'square', 495, 495, t, 0.55, f);
      aNoise(ctx, t, 0.6, aEnv(ctx, out, t, 0.002, 0.25 * v, 0.6), 'highpass', 4000, 2500, 0.6, 0.15);
      break;
    }
    case 'ko':
      aNoise(ctx, t, 0.5, aEnv(ctx, out, t, 0.003, 0.8 * v, 0.5), 'lowpass', 2000, 150, 0.6, 0.45);
      aOsc(ctx, 'sine', 140, 30, t, 0.55, aEnv(ctx, out, t, 0.003, 0.9 * v, 0.55));
      aOsc(ctx, 'triangle', 500, 90, t + 0.05, 0.6, aEnv(ctx, out, t + 0.05, 0.01, 0.15 * v, 0.6));
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => aOsc(ctx, 'triangle', f, f, t + i * 0.12, i === 3 ? 0.8 : 0.2, aEnv(ctx, out, t + i * 0.12, 0.005, 0.22 * v, i === 3 ? 0.8 : 0.2)));
      break;
    case 'bump':
      aOsc(ctx, 'sine', 150, 90, t, 0.08, aEnv(ctx, out, t, 0.002, 0.22 * v, 0.08));
      break;
    case 'snipe':
      aNoise(ctx, t, 0.28, aEnv(ctx, out, t, 0.001, 0.85 * v, 0.28), 'bandpass', 1900, 700, 0.6, 0.55);
      aOsc(ctx, 'sine', 130, 38, t, 0.3, aEnv(ctx, out, t, 0.001, 0.7 * v, 0.3));
      break;
    case 'fire': {
      const dur = p.dur || 1;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.45 * v, t + 0.08);
      g.gain.setValueAtTime(0.45 * v, t + Math.max(0.1, dur - 0.1)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
      g.connect(out);
      aNoise(ctx, t, dur + 0.2, g, 'lowpass', 900, 700, 0.5, 0.25);
      const g2 = ctx.createGain(); g2.gain.value = 0.3; g2.connect(g);
      aNoise(ctx, t, dur + 0.2, g2, 'bandpass', 2400, 1800, 1.2, 0.65);
      break;
    }
    case 'zone':
      aOsc(ctx, 'sine', 300, 620, t, 0.45, aEnv(ctx, out, t, 0.02, 0.14 * v, 0.45));
      aOsc(ctx, 'sine', 450, 930, t, 0.45, aEnv(ctx, out, t, 0.02, 0.08 * v, 0.45));
      break;
    case 'drain': {
      const dur = p.dur || 1;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.18 * v, t + 0.1); g.gain.setValueAtTime(0.18 * v, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
      f.connect(g); g.connect(out);
      aOsc(ctx, 'sawtooth', 160, 120, t, dur + 0.15, f);
      break;
    }
    case 'alarm':
      for (let i = 0; i < 4; i++) aOsc(ctx, 'square', i % 2 ? 660 : 880, i % 2 ? 660 : 880, t + i * 0.16, 0.14, aEnv(ctx, out, t + i * 0.16, 0.003, 0.1 * v, 0.14));
      break;
    case 'pop':
      aOsc(ctx, 'sine', 480, 950, t, 0.07, aEnv(ctx, out, t, 0.002, 0.18 * v, 0.07));
      break;
    case 'spin':
      aNoise(ctx, t, 0.5, aEnv(ctx, out, t, 0.05, 0.3 * v, 0.45), 'bandpass', 600, 2400, 2, 0.15);
      break;
  }
}

// ---------- banco de sonidos + Howler.js ----------
// Cada sonido sintetizado se “graba” UNA vez (OfflineAudioContext) en un solo
// WAV tipo audio sprite. En la vista previa lo reproduce Howler.js (rate para
// variar el tono, pool de voces, desbloqueo de audio en iPhone/Android) y la
// exportación usa exactamente las mismas muestras → el MP4 suena igual.
const SFX_LEN = { hit: 0.3, heavy: 0.5, slash: 0.32, clang: 0.62, dash: 0.42, whoosh: 0.32, charge: 0.6, beam: 3.3, shoot: 0.16, explosion: 1.1, boom: 0.6, heal: 0.62, shield: 0.66, freeze: 0.5, ice_break: 0.32, zap: 0.38, blink: 0.28, pickup: 0.3, gem: 0.42, transform: 1.4, count: 0.26, go: 0.7, ko: 0.75, win: 1.3, bump: 0.16, snipe: 0.4, fire: 3.4, zone: 0.55, drain: 3.3, alarm: 0.8, pop: 0.14, spin: 0.62 };
const SFX_HOLD = { beam: 3.0, fire: 3.0, drain: 3.0 }; // largos: se cortan con fundido según cuánto duren
const SFX_VARY = { hit: 1, heavy: 1, slash: 1, clang: 1, shoot: 1, whoosh: 1, bump: 1, pop: 1, gem: 1, pickup: 1, zap: 1, ice_break: 1, blink: 1, dash: 1, snipe: 1 };
const SFX_SCALE = 0.5; // el banco se graba a la mitad para que no sature; se compensa al mezclar
function sfxRate(e) { return SFX_VARY[e.type] ? 1 + ((hashStr(e.type + ':' + Math.round(e.t * 1000)) % 1000) / 1000 - 0.5) * 0.14 : 1; }
function sfxUsesBank(e) { const H = SFX_HOLD[e.type]; return SFX_LEN[e.type] != null && !(H && e.p && e.p.dur > H - 0.1); }

function wavBase64(buf) {
  const ch = buf.getChannelData(0), n = ch.length, bytes = new Uint8Array(44 + n * 2), v = new DataView(bytes.buffer);
  const wr = (o, str) => { for (let i = 0; i < str.length; i++) bytes[o + i] = str.charCodeAt(i); };
  wr(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); wr(8, 'WAVE'); wr(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, buf.sampleRate, true);
  v.setUint32(28, buf.sampleRate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); wr(36, 'data'); v.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) { const x = Math.max(-1, Math.min(1, ch[i])); v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true); }
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

const SfxBank = {
  buf: null, map: null, howl: null, _p: null,
  build() {
    if (this._p) return this._p;
    this._p = (async () => {
      const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      if (!OAC) return this;
      const sr = 32000, gap = 0.04, map = {};
      let total = 0;
      for (const t in SFX_LEN) { map[t] = [total, SFX_LEN[t]]; total += SFX_LEN[t] + gap; }
      const ctx = new OAC(1, Math.ceil(total * sr), sr);
      const out = ctx.createGain(); out.gain.value = SFX_SCALE; out.connect(ctx.destination);
      for (const t in SFX_LEN) { try { playSfx(ctx, out, t, map[t][0] + 0.002, 1, { dur: SFX_HOLD[t] || 1 }); } catch (e) {} }
      const buf = await ctx.startRendering();
      this.buf = buf; this.map = map;
      const L = window.LIBS;
      if (L && L.Howl) {
        const sprite = {};
        for (const t in map) sprite[t] = [Math.round(map[t][0] * 1000), Math.round(map[t][1] * 1000)];
        try { L.Howler.autoSuspend = false; } catch (e) {}
        this.howl = await new Promise((res) => {
          let hw = null;
          try {
            hw = new L.Howl({ src: ['data:audio/wav;base64,' + wavBase64(buf)], format: ['wav'], sprite, preload: true, html5: false, pool: 40, onload: () => res(hw), onloaderror: () => res(null) });
          } catch (e) { res(null); }
          setTimeout(() => res(hw && hw.state() === 'loaded' ? hw : null), 8000);
        });
      }
      return this;
    })().catch(() => this);
    return this._p;
  },
};

function buildMixer(ctx, input) {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 10; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.18;
  const master = ctx.createGain(); master.gain.value = 1;
  const sfx = ctx.createGain(); sfx.gain.value = 0.8;        // sonidos sintetizados al momento
  const bank = ctx.createGain(); bank.gain.value = 0.8 / SFX_SCALE; // sonidos del banco (Howler / export)
  const music = ctx.createGain(); music.gain.value = 0.7;
  sfx.connect(comp); bank.connect(comp); comp.connect(master); music.connect(master); master.connect(ctx.destination);
  if (input) { try { input.disconnect(); } catch (e) {} input.connect(bank); }
  return { comp, master, sfx, bank, music };
}

const LiveAudio = {
  ctx: null, mix: null, musicSrc: null, musicBuffer: null, musicName: '', recDest: null, enabled: true, howlerOn: false,
  ensure() {
    if (!this.ctx) {
      const L = window.LIBS;
      // Howler crea el AudioContext (y lo desbloquea en el celu al primer toque)
      if (L && L.Howler) {
        try { L.Howler.autoSuspend = false; L.Howler.volume(1); } catch (e) {}
        if (L.Howler.ctx && L.Howler.masterGain) { this.ctx = L.Howler.ctx; this.mix = buildMixer(this.ctx, L.Howler.masterGain); this.howlerOn = true; }
      }
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { this.ctx = new AC(); }
        this.mix = buildMixer(this.ctx, null);
      }
      SfxBank.build();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  },
  setVolumes(sfx, music) {
    if (!this.mix) return;
    this.mix.sfx.gain.value = sfx;
    this.mix.bank.gain.value = sfx / SFX_SCALE;
    this.mix.music.gain.value = music;
  },
  setMuted(m) { if (this.mix) this.mix.master.gain.value = m ? 0 : 1; },
  // spd = velocidad de la vista previa (los sonidos largos se cortan a tiempo)
  play(type, vol, p, t, spd = 1) {
    if (!this.ctx || !this.enabled || this.ctx.state !== 'running') return;
    const e = { type, vol, p, t: t || 0 };
    const H = SfxBank.howl;
    if (this.howlerOn && H && sfxUsesBank(e)) {
      try {
        const id = H.play(type);
        H.volume(Math.min(1, vol), id);
        const r = sfxRate(e) * Math.min(2, Math.max(0.5, spd));
        if (r !== 1) H.rate(r, id);
        const hold = SFX_HOLD[type];
        if (hold && p && p.dur < hold) {
          const ms = (p.dur / spd) * 1000;
          setTimeout(() => { try { H.fade(Math.min(1, vol), 0, 120, id); } catch (er) {} }, ms);
          setTimeout(() => { try { H.stop(id); } catch (er) {} }, ms + 140);
        }
        return;
      } catch (er) { /* sigue con el sintetizador */ }
    }
    try { playSfx(this.ctx, this.mix.sfx, type, this.ctx.currentTime + 0.01, vol, p); } catch (er) { /* ignore */ }
  },
  stopSfx() { try { if (SfxBank.howl) SfxBank.howl.stop(); } catch (e) {} },
  async loadMusic(arrayBuffer, name) {
    const ctx = this.ensure();
    if (!ctx) throw new Error('Este navegador no tiene audio web');
    this.musicBuffer = await new Promise((res, rej) => {
      const pr = ctx.decodeAudioData(arrayBuffer, res, rej);
      if (pr && pr.then) pr.then(res, rej);
    });
    this.musicName = name || 'música';
  },
  clearMusic() { this.stopMusic(); this.musicBuffer = null; this.musicName = ''; },
  startMusic(offset) {
    this.stopMusic();
    if (!this.musicBuffer || !this.ctx) return;
    const s = this.ctx.createBufferSource();
    s.buffer = this.musicBuffer;
    s.connect(this.mix.music);
    const off = Math.max(0, offset || 0) % Math.max(0.1, this.musicBuffer.duration);
    try { s.start(this.ctx.currentTime + 0.02, off); } catch (e) { return; }
    this.musicSrc = s;
  },
  stopMusic() {
    if (this.musicSrc) { try { this.musicSrc.stop(); } catch (e) {} try { this.musicSrc.disconnect(); } catch (e) {} this.musicSrc = null; }
  },
  pauseAll() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend().catch(() => {}); },
  resumeAll() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); },
  recorderStream() {
    this.ensure();
    if (!this.ctx || !this.ctx.createMediaStreamDestination) return null;
    if (!this.recDest) { this.recDest = this.ctx.createMediaStreamDestination(); this.mix.master.connect(this.recDest); }
    return this.recDest.stream;
  },
};

async function renderOfflineAudio(events, duration, o) {
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OAC) return null;
  const sr = 48000;
  const ctx = new OAC(2, Math.max(1, Math.ceil(duration * sr)), sr);
  const mix = buildMixer(ctx, null);
  mix.sfx.gain.value = o.sfx ? o.sfxVol : 0;
  mix.bank.gain.value = o.sfx ? o.sfxVol / SFX_SCALE : 0;
  mix.music.gain.value = o.musicVol;
  if (o.musicBuffer) {
    const s = ctx.createBufferSource();
    s.buffer = o.musicBuffer;
    const fade = ctx.createGain();
    fade.gain.setValueAtTime(1, 0);
    fade.gain.setValueAtTime(1, Math.max(0, duration - 1.6));
    fade.gain.linearRampToValueAtTime(0.0001, Math.max(0.01, duration - 0.05));
    s.connect(fade); fade.connect(mix.music);
    s.start(0, Math.max(0, o.musicStart || 0) % Math.max(0.1, o.musicBuffer.duration));
  }
  if (o.sfx) {
    let B = null;
    try { B = await SfxBank.build(); } catch (e) { B = null; }
    for (const e of events) {
      if (e.t >= duration) continue;
      try {
        if (B && B.buf && sfxUsesBank(e)) {
          const [off, len] = B.map[e.type];
          const src = ctx.createBufferSource(); src.buffer = B.buf;
          const r = sfxRate(e); if (r !== 1) src.playbackRate.value = r;
          const g = ctx.createGain(); g.gain.value = Math.min(1, e.vol);
          const hold = SFX_HOLD[e.type];
          let play = len;
          if (hold && e.p && e.p.dur < hold) {
            play = Math.min(len, e.p.dur + 0.14);
            g.gain.setValueAtTime(Math.min(1, e.vol), e.t + e.p.dur);
            g.gain.linearRampToValueAtTime(0.0001, e.t + e.p.dur + 0.12);
          }
          src.connect(g); g.connect(mix.bank);
          src.start(Math.max(0, e.t), off, play);
        } else playSfx(ctx, mix.sfx, e.type, Math.max(0, e.t), e.vol, e.p || {});
      } catch (err) { /* skip */ }
    }
  }
  return await ctx.startRendering();
}
