// ===================== export.js =====================
// Exporta la pelea a MP4 vertical. Ruta rápida: WebCodecs + Mediabunny
// (cuadro por cuadro, independiente de la velocidad del dispositivo).
// Respaldo: MediaRecorder en tiempo real.

const yieldUI = () => new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = () => r(); ch.port2.postMessage(0); });

function sliceAudio(buf, start, len) {
  const sr = buf.sampleRate, s0 = Math.floor(start * sr);
  const n = Math.max(1, Math.min(buf.length - s0, Math.round(len * sr)));
  const out = new AudioBuffer({ length: n, numberOfChannels: buf.numberOfChannels, sampleRate: sr });
  for (let ch = 0; ch < buf.numberOfChannels; ch++) out.copyToChannel(buf.getChannelData(ch).subarray(s0, s0 + n), ch);
  return out;
}

async function exportFast(ui, abort) {
  if (typeof VideoEncoder === 'undefined' || !window.MB) throw new Error('NO_WEBCODECS');
  const MBx = window.MB;
  const cfg = S.cfg, set = cfg.settings, seed = S.seed;
  const fps = +set.fps === 30 ? 30 : 60;
  const q = String(set.quality) === '720' ? 720 : 1080;
  const VW = q, VH = q === 720 ? 1280 : 1920;
  const assets = S.assets;
  // 1) simulate once (fast, no drawing) to know the length and the sounds
  ui.step('Simulando la pelea…', 0);
  const sim1 = new Sim(cfg, seed, { headless: true, customWeapons: assets.customWeapons });
  let frames = 0;
  while (!sim1.ended && frames < fps * 420) { sim1.advance(1 / fps); frames++; if (frames % 3000 === 0) await yieldUI(); }
  const total = frames + Math.round(fps * 0.5);
  const duration = total / fps;
  // 2) audio
  let audio = null;
  if (set.sfx || LiveAudio.musicBuffer) {
    ui.step('Generando el audio…', 0);
    try { audio = await renderOfflineAudio(sim1.events, duration, { sfx: !!set.sfx, sfxVol: +set.sfxVol, musicVol: +set.musicVol, musicBuffer: LiveAudio.musicBuffer, musicStart: +set.musicStart || 0 }); }
    catch (e) { audio = null; }
  }
  if (abort.stop) return null;
  // 3) encoder
  const canvas = makeCanvas(VW, VH);
  const R = new Renderer(canvas); R.assets = assets;
  // capa WebGL (brillo, ondas de choque, zoom…) también en el video
  let fx = null, outCanvas = canvas;
  if (set.webgl !== false) {
    const glc = makeCanvas(VW, VH);
    fx = await PostFX.create(canvas, glc, { preserve: true });
    if (fx) { outCanvas = glc; R.setGlow(fx.glowCanvas); }
  }
  try {
  const vcodec = await MBx.getFirstEncodableVideoCodec(['avc', 'vp9', 'av1', 'vp8'], { width: VW, height: VH, frameRate: fps });
  if (!vcodec) throw new Error('NO_CODEC');
  const output = new MBx.Output({ format: new MBx.Mp4OutputFormat({ fastStart: 'in-memory' }), target: new MBx.BufferTarget() });
  const vsrc = new MBx.CanvasSource(outCanvas, { codec: vcodec, bitrate: q === 1080 ? (fps === 60 ? 10e6 : 7e6) : (fps === 60 ? 6e6 : 4e6), keyFrameInterval: 2 });
  output.addVideoTrack(vsrc, { frameRate: fps });
  let asrc = null;
  if (audio) {
    const acodec = await MBx.getFirstEncodableAudioCodec(['aac', 'opus'], { numberOfChannels: 2, sampleRate: 48000 });
    if (acodec) { asrc = new MBx.AudioBufferSource({ codec: acodec, bitrate: 192e3 }); output.addAudioTrack(asrc); }
  }
  await output.start();
  // 4) render every frame
  const sim = new Sim(cfg, seed, { customWeapons: assets.customWeapons });
  let aPos = 0;
  const t0 = performance.now();
  for (let i = 0; i < total; i++) {
    if (abort.stop) { try { await output.cancel(); } catch (e) {} return null; }
    if (i > 0) sim.advance(1 / fps);
    R.draw(sim);
    if (fx) fx.render(sim);
    await vsrc.add(i / fps, 1 / fps);
    if (asrc) while (aPos < duration - 1e-6 && aPos <= (i + 1) / fps + 0.5) { const len = Math.min(1, duration - aPos); await asrc.add(sliceAudio(audio, aPos, len)); aPos += len; }
    if (i % 10 === 0) {
      const p = i / total, el = (performance.now() - t0) / 1000;
      const eta = p > 0.02 ? el / p - el : null;
      ui.step('Grabando cuadro ' + i + ' de ' + total + (eta != null ? ' · falta ~' + fmtTime(eta) : ''), p);
      await yieldUI();
    }
  }
  vsrc.close();
  if (asrc) { while (aPos < duration - 1e-6) { const len = Math.min(1, duration - aPos); await asrc.add(sliceAudio(audio, aPos, len)); aPos += len; } asrc.close(); }
  ui.step('Terminando el archivo…', 1);
  await output.finalize();
  return { blob: new Blob([output.target.buffer], { type: 'video/mp4' }), ext: 'mp4', duration, webgl: !!fx };
  } finally { if (fx) fx.destroy(); }
}

async function exportRealtime(ui, abort) {
  if (!window.MediaRecorder || !S.canvas.captureStream) throw new Error('NO_RECORDER');
  const set = S.cfg.settings;
  const types = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
  const mime = types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
  // full-resolution canvas for recording
  const prevW = S.canvas.width, prevH = S.canvas.height;
  const q = String(set.quality) === '720' ? 720 : 1080;
  S.canvas.width = q; S.canvas.height = q === 720 ? 1280 : 1920;
  S.renderer.resize();
  const stream = S.canvas.captureStream(+set.fps === 30 ? 30 : 60); // el canvas 2D: la capa WebGL se rehace al cambiar de tamaño
  LiveAudio.ensure();
  LiveAudio.setVolumes(set.sfx ? +set.sfxVol : 0, +set.musicVol);
  const as = LiveAudio.recorderStream();
  if (as) as.getAudioTracks().forEach((t) => stream.addTrack(t));
  const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 10e6 } : undefined);
  const chunks = [];
  rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
  const done = new Promise((r) => (rec.onstop = r));
  restartPreview(false);
  S.speed = 1;
  rec.start(500);
  play();
  S.recording = true;
  while (!abort.stop) {
    await sleep(250);
    const sim = S.sim;
    ui.step('Grabando en tiempo real… ' + fmtTime(sim.vt), Math.min(0.98, sim.vt / 120));
    if (sim.ended && sim.endT > 1.0) break;
  }
  S.recording = false;
  rec.stop();
  await done;
  pause();
  S.canvas.width = prevW; S.canvas.height = prevH; S.renderer.resize(); S.needDraw = true;
  LiveAudio.setVolumes(+set.sfxVol, +set.musicVol);
  if (abort.stop) return null;
  const type = (mime || 'video/webm').split(';')[0];
  return { blob: new Blob(chunks, { type }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
}

function fmtTime(s) {
  s = Math.max(0, Math.round(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}

async function startExport() {
  if (S.exporting) return;
  if (!S.assets) { toast('Esperá un segundo, cargando…'); return; }
  if (S.cfg.fighters.length < 2) { toast('Agregá al menos 2 peleadores para hacer el video'); return; }
  if (_buildT) { clearTimeout(_buildT); _buildT = null; await rebuild(false); }
  try { await Promise.race([LIB.fxReady(), sleep(4000)]); } catch (e) {} // que los efectos pixel salgan en el video
  pause();
  S.exporting = true;
  const abort = { stop: false };
  const label = h('div', { class: 'hint', style: 'margin:0 0 10px' }, 'Preparando…');
  const bar = h('i');
  const body = h('div', null, label, h('div', { class: 'prog' }, bar),
    h('p', { class: 'small', style: 'margin-top:10px' }, 'No cierres esta pestaña mientras se graba. En compu es más rápido que en el celular.' + (S.cfg.settings.webgl !== false && PostFX.supported() ? ' Con los efectos WebGL tarda un poco más (se apagan en Pelea → Efectos visuales).' : '')));
  const cancelBtn = h('button', { class: 'btn ghost', onclick: () => { abort.stop = true; } }, 'Cancelar');
  openModal('Exportando video', body, [cancelBtn]);
  const ui = { step: (t, p) => { label.textContent = t; bar.style.width = Math.round(sat(p) * 100) + '%'; } };
  let res = null, err = null;
  try { res = await exportFast(ui, abort); }
  catch (e) {
    if (String(e && e.message).startsWith('NO_')) {
      try { ui.step('Usando el grabador en tiempo real…', 0); res = await exportRealtime(ui, abort); } catch (e2) { err = e2; }
    } else err = e;
  }
  S.exporting = false;
  S.needDraw = true;
  if (abort.stop) { closeModal(); toast('Exportación cancelada'); return; }
  if (err || !res) { console.error(err); openModal('No se pudo exportar', h('p', { class: 'hint' }, 'Algo falló al grabar el video (' + (err && err.message || 'error') + '). Probá con 720p o 30 fps, o desde Chrome en una compu.'), [h('button', { class: 'btn', onclick: closeModal }, 'Cerrar')]); return; }
  showResult(res);
}

function showResult(res) {
  window.__lastExport = res;
  const url = URL.createObjectURL(res.blob);
  const names = S.cfg.fighters.map((f) => f.name).slice(0, 3).join(' vs ');
  const fname = ('pelea ' + names).replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) + '.' + res.ext;
  const file = (() => { try { return new File([res.blob], fname, { type: res.blob.type }); } catch (e) { return null; } })();
  const mb = (res.blob.size / 1048576).toFixed(1);
  const vid = h('video', { class: 'result', src: url, controls: true, playsInline: true, loop: true });
  const btns = [h('button', { class: 'btn primary', onclick: () => downloadBlob(res.blob, fname) }, ico('download', 16), 'Descargar')];
  const inClaude = !!(window.claude && typeof window.claude.use === 'function');
  if (!inClaude && file && navigator.canShare && navigator.canShare({ files: [file] })) {
    btns.push(h('button', { class: 'btn', onclick: async () => { try { await navigator.share({ files: [file], title: names }); } catch (e) {} } }, ico('share', 16), 'Compartir'));
  }
  btns.push(h('button', { class: 'btn ghost', onclick: () => { closeModal(); URL.revokeObjectURL(url); } }, 'Cerrar'));
  openModal('¡Video listo!', h('div', null, vid, h('p', { class: 'small', style: 'text-align:center' }, fname + ' · ' + mb + ' MB' + (res.ext === 'webm' ? ' · (WebM: si Instagram no lo acepta, pasalo por CapCut)' : ''))), btns);
  UIA.pop(vid);
}
