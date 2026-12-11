// ===================== main.js =====================
function newSeed() { S.seed = (Math.floor(Math.random() * 900000) + 100000) >>> 0; if (S._seedIn) S._seedIn.value = S.seed; }

function restartPreview(play) {
  if (!S.assets) return;
  S.sim = new Sim(S.cfg, S.seed, { customWeapons: S.assets.customWeapons });
  S.evIdx = 0;
  // "poster": the fighters already on stage, shown while waiting for ▶
  S.poster = new Sim(S.cfg, S.seed, { customWeapons: S.assets.customWeapons });
  while (S.poster.t < S.poster.introEnd - 0.02 && S.poster.vt < 5) S.poster.advance(1 / 60);
  S.playing = false;
  LiveAudio.stopMusic(); LiveAudio.stopSfx();
  if (play) startPlaying(true);
  else showOverlay('start');
  S.needDraw = true;
}
function startPlaying(fromStart) {
  LiveAudio.ensure();
  LiveAudio.setVolumes(S.cfg.settings.sfx ? +S.cfg.settings.sfxVol : 0, +S.cfg.settings.musicVol);
  LiveAudio.resumeAll();
  if (fromStart || !LiveAudio.musicSrc) LiveAudio.startMusic((+S.cfg.settings.musicStart || 0) + (S.sim ? S.sim.vt : 0));
  S.playing = true; S.lastTs = 0;
  showOverlay(null);
  setPauseIcon(true);
}
function play() {
  if (!S.sim) return;
  if (S.cfg.fighters.length < 2) { toast('Agregá al menos 2 peleadores para pelear'); return; }
  if (S.sim.ended) { restartPreview(true); return; }
  startPlaying(S.sim.vt === 0);
}
function pause() {
  if (!S.playing) return;
  S.playing = false;
  LiveAudio.pauseAll();
  showOverlay('paused');
  setPauseIcon(false);
}
function setPauseIcon(playing) { for (const id of ['#btnPause', '#fsPause']) { const b = $(id); b.innerHTML = ''; b.append(ico(playing ? 'pause' : 'play', id === '#fsPause' ? 18 : 16)); } }
function showOverlay(kind) {
  const o = $('#ovl');
  if (!kind) { o.classList.add('hidden'); try { S.pulse && S.pulse.pause(); } catch (e) {} return; }
  o.classList.remove('hidden');
  try { S.pulse && S.pulse.play(); } catch (e) {}
  const msg = $('#ovlMsg');
  if (kind === 'start') msg.textContent = S.cfg.fighters.length < 2 ? 'Agregá al menos 2 peleadores en la pestaña Peleadores' : 'Tocá para empezar la pelea';
  else if (kind === 'paused') msg.textContent = 'En pausa';
  else if (kind === 'end') msg.textContent = 'Tocá para repetirla o usá “Otra pelea”';
  const b = $('#ovlPlay'); b.innerHTML = ''; b.append(ico(kind === 'end' ? 'restart' : 'play', 40));
}
// Capa WebGL (PixiJS): si el navegador no la soporta, se usa el canvas 2D normal.
async function setupFX() {
  const want = S.cfg.settings.webgl !== false && PostFX.supported();
  if (want && !S.fx && !S._fxBusy) {
    S._fxBusy = true;
    const glc = document.createElement('canvas');
    glc.id = 'stageGL'; glc.width = S.canvas.width; glc.height = S.canvas.height; glc.className = 'hidden';
    $('#stageBox').insertBefore(glc, $('#ovl'));
    S.glCanvas = glc;
    S.fx = await PostFX.create(S.canvas, glc, { preserve: false });
    if (!S.fx) { glc.remove(); S.glCanvas = null; }
    S.renderer.setGlow(S.fx ? S.fx.glowCanvas : null);
    S._fxBusy = false;
  } else if (!want && S.fx) {
    S.fx.destroy(); S.fx = null; S.renderer.setGlow(null);
    if (S.glCanvas) { S.glCanvas.remove(); S.glCanvas = null; }
  }
  S.canvas.classList.toggle('hidden', !!S.fx);
  if (S.glCanvas) S.glCanvas.classList.toggle('hidden', !S.fx);
  fitCanvas();
  S.needDraw = true;
}
// ---------- pantalla completa ----------
const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
async function reqFS(el) {
  const f = el.requestFullscreen || el.webkitRequestFullscreen;
  if (!f) return false;
  try { await f.call(el); return true; } catch (e) { return false; }
}
function exitFS() { const f = document.exitFullscreen || document.webkitExitFullscreen; if (f && fsEl()) { try { const r = f.call(document); if (r && r.catch) r.catch(() => {}); } catch (e) {} } }
// la pelea sola, ocupando toda la pantalla (si el navegador no deja, se hace con CSS igual)
async function stageFS(on) {
  const box = $('#stageBox');
  if (on) {
    box.classList.add('fs'); document.body.classList.add('has-fs');
    if (!(await reqFS(box))) box.dataset.css = '1';
    UIA.run(box, { opacity: [0, 1], duration: 260, ease: 'outQuad' });
  } else {
    box.classList.remove('fs'); document.body.classList.remove('has-fs'); delete box.dataset.css;
    if (fsEl() === box) exitFS();
  }
  setTimeout(fitCanvas, 60);
}
async function pageFS() {
  if (fsEl()) { exitFS(); return; }
  if (!(await reqFS(document.documentElement))) toast('Aquí no deja pantalla completa: abrí la página en Chrome o usá la de la pelea', 3500);
}
function syncFS() {
  const box = $('#stageBox'), el = fsEl();
  if (box.classList.contains('fs') && !box.dataset.css && el !== box) stageFS(false);
  const b = $('#btnPageFS'); b.innerHTML = ''; b.append(ico(el === document.documentElement ? 'shrink' : 'expand', 18));
  setTimeout(fitCanvas, 60);
}
let _rbT = null;
function rebuildFX() {
  if (S.fx) { S.fx.destroy(); S.fx = null; }
  S.renderer.setGlow(null);
  if (S.glCanvas) { S.glCanvas.remove(); S.glCanvas = null; }
  S.canvas.classList.remove('hidden');
  clearTimeout(_rbT);
  _rbT = setTimeout(() => { _rbT = null; setupFX(); }, 220);
}
function fitCanvas() {
  const box = $('#stageBox');
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cap = S.cfg && S.cfg.settings.webgl !== false && PostFX.supported() ? 720 : 1080; // con WebGL la vista previa va a 720p para que fluya en el celu
  let cssW = box.clientWidth;
  if (box.classList.contains('fs')) {
    // en pantalla completa: 9:16 lo más grande posible, centrado
    cssW = Math.floor(Math.min(box.clientWidth, box.clientHeight * 9 / 16));
    for (const c of box.querySelectorAll('canvas')) { c.style.width = cssW + 'px'; c.style.height = Math.round(cssW * 16 / 9) + 'px'; }
  } else for (const c of box.querySelectorAll('canvas')) { c.style.width = ''; c.style.height = ''; }
  const w = Math.max(270, Math.min(cap, Math.round(cssW * dpr)));
  const hgt = Math.round(w * 16 / 9);
  if (S.canvas.width !== w && !S.recording) { S.canvas.width = w; S.canvas.height = hgt; S.renderer.resize(); S.needDraw = true; }
}
function updateInfo() {
  const sim = S.sim;
  if (!sim) return;
  const ph = { intro: 'presentación', count: 'cuenta regresiva', fight: 'peleando', ko: '¡K.O.!', win: 'final' }[sim.phase] || '';
  $('#info').textContent = fmtTime(sim.vt) + ' · ' + ph + ' · semilla ' + S.seed;
}
function loop(ts) {
  requestAnimationFrame(loop);
  if (S.exporting && !S.recording) return;
  const sim = S.sim;
  if (!sim) return;
  if (S.playing) {
    const dt = S.lastTs ? Math.min(0.1, (ts - S.lastTs) / 1000) : 1 / 60;
    S.lastTs = ts;
    sim.advance(dt * (S.recording ? 1 : S.speed));
    const ev = sim.events;
    if (S.muted) S.evIdx = ev.length;
    for (; S.evIdx < ev.length; S.evIdx++) { const e = ev[S.evIdx]; LiveAudio.play(e.type, e.vol, e.p, e.t, S.recording ? 1 : S.speed); }
    if (sim.ended && sim.endT > 1.4 && !S.recording) { S.playing = false; LiveAudio.stopMusic(); showOverlay('end'); }
    S.needDraw = true;
  }
  if (S.needDraw) {
    S.needDraw = false;
    const shown = !S.playing && sim.vt === 0 && S.poster ? S.poster : sim;
    S.renderer.draw(shown);
    if (S.fx) {
      let ok = false;
      try { ok = S.fx.render(shown); } catch (e) { console.warn(e); }
      if (!ok) rebuildFX(); // cambió el tamaño: se rehace la capa WebGL (mientras tanto se ve el canvas normal)
    }
    if ((S._infoT = (S._infoT || 0) + 1) % 6 === 0 || !S.playing) updateInfo();
  }
}

async function init() {
  S.canvas = $('#stage');
  S.renderer = new Renderer(S.canvas);
  let saved = null;
  try { saved = JSON.parse(safeLS('kbs.cfg.v1') || 'null'); } catch (e) { saved = null; }
  S.cfg = saved ? normalizeConfig(saved) : defaultConfig();
  newSeed();
  try { await Promise.all(['600 28px KNoto', '700 28px KNoto', '800 28px KNoto', '100px KBangers'].map((f) => document.fonts.load(f))); } catch (e) {}
  fitCanvas();
  window.addEventListener('resize', fitCanvas);
  // tabs
  document.querySelectorAll('.tabs button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.tabs button').forEach((x) => x.classList.toggle('on', x === b));
    ['fighters', 'fight', 'video'].forEach((t) => $('#tab-' + t).classList.toggle('hidden', t !== b.dataset.tab));
    S.tab = b.dataset.tab;
    if (S.tab === 'fight') renderFightTab();
    if (S.tab === 'video') renderVideoTab();
    UIA.cascade($('#tab-' + S.tab).children);
  }));
  document.querySelectorAll('[data-ico]').forEach((b) => b.prepend(ico(b.dataset.ico, b.classList.contains('icon') ? 16 : 18)));
  setPauseIcon(false); showOverlay('start');
  try { keepSync(); } catch (e) {}
  renderFightersTab(); renderFightTab(); renderVideoTab();
  // buttons
  $('#btnPlay').addEventListener('click', () => { if (S.playing) restartPreview(true); else play(); });
  $('#ovlPlay').addEventListener('click', () => play());
  $('#ovl').addEventListener('click', (e) => { if (e.target.id === 'ovl') play(); });
  $('#btnNew').addEventListener('click', () => { newSeed(); restartPreview(true); });
  $('#btnPause').addEventListener('click', () => (S.playing ? pause() : play()));
  $('#btnRestart').addEventListener('click', () => restartPreview(true));
  $('#btnExport').addEventListener('click', () => startExport());
  $('#btnPageFS').addEventListener('click', () => pageFS());
  $('#btnStageFS').addEventListener('click', () => { stageFS(true); if (!S.playing) play(); });
  $('#fsExit').addEventListener('click', () => stageFS(false));
  $('#fsPause').addEventListener('click', () => (S.playing ? pause() : play()));
  document.addEventListener('fullscreenchange', syncFS);
  document.addEventListener('webkitfullscreenchange', syncFS);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && $('#stageBox').classList.contains('fs')) stageFS(false); });
  $('#speedSel').addEventListener('change', (e) => { S.speed = +e.target.value; });
  $('#btnMute').addEventListener('click', () => {
    S.muted = !S.muted; LiveAudio.enabled = !S.muted;
    $('#btnMute').innerHTML = ''; $('#btnMute').append(ico(S.muted ? 'mute' : 'volume', 18));
    LiveAudio.setMuted(S.muted);
  });
  $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !S.exporting) closeModal(); });
  // pegar una imagen (Ctrl+V) = cara del peleador abierto (o del último que tocaste)
  document.addEventListener('paste', (e) => {
    if (S.exporting || !$('#modal').classList.contains('hidden')) return;
    const f = imageFromEvent(e);
    if (!f) return;
    e.preventDefault();
    const i = S.cfg.fighters[S.lastCard] ? S.lastCard : 0;
    faceFromFile(i, f);
  });
  // el botón grande de “Pelear” late suave (Anime.js, en bucle)
  S.pulse = UIA.run('#ovlPlay', { scale: [1, 1.07], duration: 850, alternate: true, loop: true, ease: 'inOutSine' });
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.playing && !S.recording) pause(); });
  await rebuild(false);
  await setupFX();
  requestAnimationFrame(loop);
  // el banco de sonidos (Howler) se prepara en segundo plano
  setTimeout(() => { try { SfxBank.build(); } catch (e) {} }, 400);
  cloudInit(); // peleadores guardados en la cuenta de Claude
  LIB.fxReady().then(() => { try { renderFightersTab(); } catch (e) {} S.needDraw = true; }); // efectos pixel, íconos y balas (archivos aparte)
}
// si GitHub Pages ya tiene una versión más nueva (por ejemplo, un personaje recién subido)
// y el navegador mostró la copia guardada, se carga la nueva sola
async function checkNewVersion() {
  if (!/^https?:$/.test(location.protocol) || typeof BUILD_ID === 'undefined') return;
  try {
    const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
    if (!r.ok) return;
    const v = (await r.json()).build;
    if (!v || v === BUILD_ID) return;
    const tried = sessionStorage.getItem('kbs.reloadFor');
    if (tried === v) return; // ya se intentó una vez con esta versión
    sessionStorage.setItem('kbs.reloadFor', v);
    if (S.exporting || S.recording) { toast('Hay una versión nueva del juego: recargá la página cuando termine el video.', 5000); return; }
    location.replace(location.pathname + '?v=' + encodeURIComponent(v) + location.hash);
  } catch (e) {}
}
checkNewVersion();
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewVersion(); });
window.__kbs = { S, startExport, rebuild, restartPreview, setupFX, SfxBank };
init();
