// ===================== ui.js =====================
const S = {
  cfg: null, assets: null, renderer: null, canvas: null, sim: null,
  seed: 1, playing: false, speed: 1, muted: false, evIdx: 0, lastTs: 0, needDraw: true,
  open: {}, openAb: {}, buildToken: 0, exporting: false, tab: 'fighters',
};
const $ = (q, el = document) => el.querySelector(q);
function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
  return el;
}
// ---------- animaciones de la interfaz (Anime.js) ----------
const UIA = (() => {
  const A = window.LIBS && window.LIBS.A;
  let reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  const ok = !!A && !reduce;
  const run = (t, p) => { if (!ok) return null; try { return A.animate(t, p); } catch (e) { return null; } };
  return {
    ok, run,
    sheetIn(sheet, back) {
      run(back, { opacity: [0, 1], duration: 200, ease: 'outQuad' });
      run(sheet, { translateY: [70, 0], opacity: [0, 1], duration: 460, ease: 'outExpo' });
      const kids = [...sheet.children].slice(1, 7);
      if (kids.length) run(kids, { opacity: [0, 1], translateY: [10, 0], duration: 360, delay: A.stagger(40, { start: 90 }), ease: 'outCubic' });
    },
    sheetOut(sheet, back, done) {
      if (!ok) { done(); return; }
      this._out = [run(sheet, { translateY: [0, 50], opacity: [1, 0], duration: 170, ease: 'inQuad' }), run(back, { opacity: [1, 0], duration: 190, ease: 'inQuad', onComplete: done })];
      if (!this._out[1]) done();
    },
    stopOut() { (this._out || []).forEach((a) => { try { a && a.cancel(); } catch (e) {} }); this._out = null; },
    // aparecen en cascada (stagger)
    cascade(nodes, start = 0) { const list = [...nodes].filter((n) => n && n.nodeType === 1); if (list.length) run(list, { opacity: [0, 1], translateY: [14, 0], duration: 380, delay: A.stagger(32, { start }), ease: 'outCubic' }); },
    pop(el) { run(el, { scale: [0.9, 1], duration: 650, ease: 'outElastic(1, .55)' }); },
    toastIn(el) { run(el, { translateY: [26, 0], scale: [0.92, 1], duration: 520, ease: 'outBack(2)' }); },
  };
})();
function toast(msg, ms = 2400) {
  const t = $('#toast');
  const span = h('span', { style: 'display:inline-block' }, msg);
  t.textContent = ''; t.append(span); t.classList.add('show');
  UIA.toastIn(span);
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}


// ---------- icons (inline SVG) ----------
const ICONS = {
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor" stroke="none"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none"/>',
  restart: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1.4" fill="currentColor"/><circle cx="16" cy="16" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="16" cy="8" r="1.4" fill="currentColor"/><circle cx="8" cy="16" r="1.4" fill="currentColor"/>',
  download: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  volume: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/>',
  mute: '<path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6"/><path d="m16 9 6 6"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="3"/><circle cx="9" cy="9" r="2"/><path d="m21 15-5-5L5 21"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M4 16V5a2 2 0 0 1 2-2h10"/>',
  sliders: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  close: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8"/><path d="M7 3v5h8"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1"/><path d="M16 3.5a4 4 0 0 1 0 7.5"/><path d="M22 21v-1a5 5 0 0 0-4-4.9"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4"/><path d="m15.4 6.5-6.8 4"/>',
  crop: '<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  swords: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/><path d="M9.5 6.5 14 2h3v3l-4.5 4.5"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5"/><path d="m13 19 6-6"/><path d="m16 16 4 4"/><path d="m19 21 2-2"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2L7 14.2 2 9.3l6.9-1z"/>',
  expand: '<path d="M8 3H3v5"/><path d="M16 3h5v5"/><path d="M21 16v5h-5"/><path d="M3 16v5h5"/>',
  shrink: '<path d="M3 8h5V3"/><path d="M21 8h-5V3"/><path d="M16 21v-5h5"/><path d="M8 21v-5H3"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18"/><path d="M17 3v18"/><path d="M3 8h4"/><path d="M3 16h4"/><path d="M17 8h4"/><path d="M17 16h4"/>',
};
function ico(name, size = 18) {
  const sp = document.createElement('span');
  sp.className = 'ico';
  sp.innerHTML = '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || '') + '</svg>';
  return sp;
}
// in-page confirm (alert/confirm are blocked inside the artifact viewer)
function askConfirm(msg, okText = 'Sí', danger = false) {
  return new Promise((res) => {
    openModal('¿Seguro?', h('p', { class: 'hint', style: 'font-size:15px' }, msg), [
      h('button', { class: 'btn ghost', onclick: () => { closeModal(); res(false); } }, 'Cancelar'),
      h('button', { class: 'btn ' + (danger ? 'accent' : 'primary'), onclick: () => { closeModal(); res(true); } }, okText),
    ]);
  });
}

// ---------- form helpers ----------
function field(label, input, valueEl) {
  return h('div', { class: 'field' }, h('label', null, h('span', null, label), valueEl || null), input);
}
function textIn(val, onChange, ph, max = 40) {
  return h('input', { class: 'inp', type: 'text', value: val || '', placeholder: ph || '', maxLength: max, oninput: (e) => onChange(e.target.value) });
}
function numIn(val, onChange, min, max, step = 1) {
  return h('input', { class: 'inp', type: 'number', value: val, min, max, step, inputMode: 'decimal',
    onchange: (e) => { let v = parseFloat(e.target.value); if (isNaN(v)) v = min; v = clamp(v, min, max); e.target.value = v; onChange(v); } });
}
function rangeField(label, val, onChange, min, max, step, fmt = (v) => v) {
  const em = h('em', null, fmt(val));
  const r = h('input', { type: 'range', min, max, step, value: val,
    oninput: (e) => { em.textContent = fmt(+e.target.value); }, onchange: (e) => onChange(+e.target.value) });
  return field(label, r, em);
}
function selIn(options, val, onChange) {
  const s = h('select', { class: 'inp', onchange: (e) => onChange(e.target.value) });
  for (const k in options) s.append(h('option', { value: k, selected: k === String(val) }, typeof options[k] === 'string' ? options[k] : options[k].label));
  return s;
}
function colorIn(val, onChange) { return h('input', { class: 'inp', type: 'color', value: val || '#888888', onchange: (e) => onChange(e.target.value) }); }
function sw(label, val, onChange) {
  return h('label', { class: 'sw' }, h('span', null, label), h('input', { type: 'checkbox', checked: !!val, onchange: (e) => onChange(e.target.checked) }));
}
function seg(options, val, onChange) {
  const wrap = h('div', { class: 'seg' });
  for (const k in options) wrap.append(h('button', { class: k === val ? 'on' : '', 'data-k': k, onclick: () => { wrap.set(k); onChange(k); } }, options[k]));
  wrap.set = (k) => wrap.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  return wrap;
}
function pickFile(inputSel) {
  return new Promise((res) => {
    const inp = $(inputSel);
    inp.value = '';
    const done = () => { inp.removeEventListener('change', done); res(inp.files && inp.files[0] ? inp.files[0] : null); };
    inp.addEventListener('change', done);
    inp.click();
  });
}
function canvasThumb(src, size = 64, round = false) {
  const c = makeCanvas(size * 2, size * 2);
  const g = c.getContext('2d');
  if (src) {
    if (round) { g.beginPath(); g.arc(size, size, size, 0, TAU); g.clip(); }
    const s = Math.min(c.width / src.width, c.height / src.height);
    g.drawImage(src, c.width / 2 - src.width * s / 2, c.height / 2 - src.height * s / 2, src.width * s, src.height * s);
  }
  return c;
}

// ---------- modal ----------
let _modalTok = 0;
function openModal(title, body, buttons = []) {
  const tok = ++_modalTok;
  const sh = $('#sheet'), m = $('#modal');
  const wasOpen = !m.classList.contains('hidden') && m.dataset.closing !== '1';
  m.dataset.closing = '';
  UIA.stopOut();
  sh.innerHTML = '';
  sh.style.transform = ''; sh.style.opacity = ''; m.style.opacity = '';
  sh.append(h('h3', null, title), body);
  if (buttons.length) sh.append(h('div', { class: 'foot' }, buttons));
  m.classList.remove('hidden');
  if (!wasOpen && tok === _modalTok) UIA.sheetIn(sh, m);
}
function closeModal() {
  const tok = ++_modalTok;
  const m = $('#modal'), sh = $('#sheet');
  if (m.classList.contains('hidden')) return;
  m.dataset.closing = '1';
  UIA.sheetOut(sh, m, () => {
    if (tok !== _modalTok) return; // se abrió otro mientras se cerraba
    m.classList.add('hidden'); m.dataset.closing = ''; sh.innerHTML = '';
    sh.style.transform = ''; sh.style.opacity = ''; m.style.opacity = '';
  });
}

// ---------- commit / persistence ----------
let _saveT = null, _buildT = null;
function saveSoon() {
  clearTimeout(_saveT);
  _saveT = setTimeout(() => {
    try { keepSync(); } catch (e) {}
    const ok = safeLS('kbs.cfg.v1', JSON.stringify(S.cfg));
    if (ok === false && !S._warnedLS) { S._warnedLS = true; toast('No se pudo guardar en este navegador (imágenes muy pesadas). Usá “Guardar archivo”.', 4200); }
  }, 500);
}
function commit(structural) {
  saveSoon();
  if (structural) renderFightersTab();
  clearTimeout(_buildT);
  _buildT = setTimeout(() => { _buildT = null; rebuild(true); }, 380);
}
async function rebuild(keepPlaying) {
  const token = ++S.buildToken;
  const assets = await prepareAssets(S.cfg);
  if (token !== S.buildToken) return;
  S.assets = assets; S.renderer.assets = assets;
  refreshHeads();
  restartPreview(keepPlaying ? S.playing : false);
}

// ---------- fighters tab ----------
function emblemCanvas(name, color, size = 64) {
  const c = makeCanvas(size, size), g = c.getContext('2d');
  g.beginPath(); g.arc(size / 2, size / 2, size / 2, 0, TAU); g.fillStyle = color; g.fill();
  drawEmblem(g, name, size / 2, size / 2, size * 0.6, luminance(color) > 0.72 ? darken(color, 0.6) : '#ffffff');
  return c;
}
function headCanvas(i) {
  const c = makeCanvas(88, 88), g = c.getContext('2d');
  const a = S.assets && S.assets.av[i];
  const fc = S.cfg.fighters[i];
  if (a) g.drawImage(a.base.base, 0, 0, 88, 88);
  else { g.beginPath(); g.arc(44, 44, 44, 0, TAU); g.fillStyle = fc.color; g.fill(); }
  g.beginPath(); g.arc(44, 44, 41, 0, TAU); g.lineWidth = 6; g.strokeStyle = fc.color; g.stroke();
  c.dataset.fi = i;
  return c;
}
function refreshHeads() {
  document.querySelectorAll('canvas[data-fi]').forEach((c) => {
    const i = +c.dataset.fi;
    if (!S.cfg.fighters[i]) return;
    const n = headCanvas(i);
    c.getContext('2d').clearRect(0, 0, c.width, c.height);
    c.getContext('2d').drawImage(n, 0, 0);
  });
}
function abilityThumb(ab, fc) {
  const c = makeCanvas(84, 84), g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 84, 84);
  const custom = S.assets && S.assets.ic[ab.id];
  const img = custom || abilityIcon(ab.type, ab.color || fc.color, ab.style);
  const s = Math.min(70 / img.width, 70 / img.height);
  g.drawImage(img, 42 - img.width * s / 2, 42 - img.height * s / 2, img.width * s, img.height * s);
  return c;
}
function renderFightersTab() {
  const root = $('#tab-fighters');
  const scroll = window.scrollY;
  root.innerHTML = '';
  const F = S.cfg.fighters;
  root.append(h('div', { id: 'ownerBar', class: 'row', style: 'align-items:center;gap:8px;padding:8px 10px;margin:0 0 8px;border:1px solid rgba(255,255,255,.08);border-radius:12px;background:rgba(255,255,255,.03)' }));
  renderOwnerBar();
  root.append(h('p', { class: 'hint' }, 'Tocá un peleador para editarlo: cara, arma, habilidades y pasiva. Los cambios se ven al instante en la pelea.'));
  F.forEach((fc, i) => root.append(renderFighterCard(fc, i)));
  if (F.length < 2) root.append(h('div', { class: 'empty-arena' }, ico('users', 28), h('b', null, F.length ? 'Falta 1 peleador más' : 'La arena está vacía'), h('span', null, 'Agregá al menos 2 peleadores para que puedan pelear.')));
  const row = h('div', { class: 'row', style: 'margin-top:6px' },
    h('button', { class: 'btn', disabled: F.length >= 8, onclick: () => openTemplatePicker((t) => { S.cfg.fighters.push(t); S.open[t.id] = true; S.justOpened = t.id; commit(true); }) }, ico('plus'), 'Agregar peleador'),
    h('button', { class: 'btn', disabled: F.length >= 8, onclick: () => fighterFromImage() }, ico('image'), 'Desde imagen'),
    h('button', { class: 'btn ghost', onclick: async () => { if (!(await askConfirm('Se cargan 8 peleadores al azar (todos contra todos) y se reemplazan los actuales.', 'Cargar 8'))) return; const T = TEMPLATES.slice(); for (let i = T.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [T[i], T[j]] = [T[j], T[i]]; } S.cfg.fighters = T.slice(0, 8).map(fighterFromTemplate); commit(true); } }, ico('users'), 'Pelea de 8'),
    h('button', { class: 'btn ghost', onclick: async () => { if (!(await askConfirm('Se vuelve al 1 vs 1 de ejemplo y se reemplazan los peleadores actuales.', 'Volver al 1 vs 1'))) return; S.cfg.fighters = defaultConfig().fighters; commit(true); } }, ico('swords'), '1 vs 1'),
    F.length ? h('button', { class: 'btn ghost danger', onclick: async () => { if (!(await askConfirm('Se sacan los ' + F.length + ' peleadores de la arena. Después agregás los que quieras.', 'Borrar todos', true))) return; S.cfg.fighters = []; S.open = {}; commit(true); } }, ico('trash'), 'Borrar todos') : null,
  );
  root.append(row);
  root.append(renderSavedSection());
  root.append(h('p', { class: 'hint', style: 'margin-top:12px' }, 'Equipos: si ponés a varios en el mismo equipo pelean juntos. “Solo” = todos contra todos. Tip: arrastrá o pegá (Ctrl+V) una imagen sobre un peleador para ponérsela de cara.'));
  requestAnimationFrame(() => window.scrollTo(0, scroll));
  if (S.justOpened) {
    const idx = F.findIndex((f) => f.id === S.justOpened);
    S.justOpened = null;
    const card = root.querySelectorAll('.fcard')[idx];
    const b = card && card.querySelector('.fbody');
    if (b) UIA.cascade(b.children);
  }
}
function renderFighterCard(fc, i) {
  const open = !!S.open[fc.id];
  const card = h('div', { class: 'fcard' + (open ? ' open' : '') });
  const F = S.cfg.fighters;
  const head = h('div', { class: 'fhead', onclick: (e) => { if (e.target.closest('button')) return; S.open[fc.id] = !S.open[fc.id]; if (S.open[fc.id]) S.justOpened = fc.id; renderFightersTab(); } },
    headCanvas(i),
    h('div', { class: 'nm' }, h('b', null, fc.name || 'Sin nombre'), h('span', null, (fc.weapon.kind === 'image' && fc.weapon.name ? fc.weapon.name : (WEAPONS[fc.weapon.kind] || WEAPONS.none).label) + ' · ' + fc.abilities.length + ' habilidades' + (fc.passive.type !== 'none' ? ' · ' + PASSIVES[fc.passive.type].label : ''))),
    h('button', { class: 'btn icon sm ghost', title: 'Guardar en Mis peleadores', onclick: async () => { await saveFighterAsTemplate(plainFighter(fc)); fc.keep = true; fc.keepName = fc.name; saveSoon(); } }, ico('star', 16)),
    h('button', { class: 'btn icon sm ghost', title: 'Duplicar', disabled: F.length >= 8, onclick: () => { const c = deepClone(fc); c.id = uid(); c.name = (fc.name + ' 2').slice(0, 24); c.abilities.forEach((a) => (a.id = uid())); F.splice(i + 1, 0, c); commit(true); } }, ico('copy', 16)),
    h('button', { class: 'btn icon sm ghost danger', title: 'Borrar', onclick: async () => { if (await askConfirm('Se borra a ' + (fc.name || 'este peleador') + ' con todo lo que le pusiste.', 'Borrar', true)) { F.splice(i, 1); commit(true); } } }, ico('trash', 16)),
    h('div', { class: 'chev' }, ico('chev', 18)));
  card.append(head);
  card.addEventListener('dragover', (e) => { if ([...(e.dataTransfer.items || [])].some((it) => it.kind === 'file')) { e.preventDefault(); card.classList.add('drop'); } });
  card.addEventListener('dragleave', () => card.classList.remove('drop'));
  card.addEventListener('drop', (e) => { const f = imageFromEvent(e); card.classList.remove('drop'); if (f) { e.preventDefault(); S.lastCard = i; faceFromFile(i, f); } });
  if (open) S.lastCard = i;
  if (!open) return card;
  const body = h('div', { class: 'fbody' });
  const upd = (structural) => commit(structural);

  // basics
  body.append(h('div', { class: 'sec-title' }, 'Básico'));
  body.append(h('div', { class: 'grid2' },
    field('Nombre', textIn(fc.name, (v) => { fc.name = v; head.querySelector('.nm b').textContent = v || 'Sin nombre'; upd(false); }, 'Nombre', 24)),
    field('Color', colorIn(fc.color, (v) => { fc.color = v; upd(true); }))));
  body.append(h('div', { class: 'grid2' },
    field('Equipo', selIn({ 0: 'Solo (contra todos)', 1: 'Equipo 1', 2: 'Equipo 2', 3: 'Equipo 3', 4: 'Equipo 4' }, fc.team | 0, (v) => { fc.team = +v; upd(false); })),
    field('Forma de pelear', selIn(AI_STYLES, fc.ai || 'auto', (v) => { fc.ai = v; upd(false); }))));

  // face
  body.append(h('div', { class: 'sec-title' }, 'Cara'));
  const setCol = (c) => { fc.color = c; toast('Color tomado de la imagen'); };
  body.append(seg({ emblem: 'Emblema', emoji: 'Emoji', image: 'Imagen' }, fc.face.mode, (m) => {
    if (m === 'image' && !fc.face.image) { uploadFace(fc.face, fc.color, () => upd(true), setCol); return; }
    fc.face.mode = m; upd(true);
  }));
  if (fc.face.mode === 'emblem') {
    const grid = h('div', { class: 'emblems', style: 'margin-top:8px' });
    for (const k in EMBLEMS) grid.append(h('button', { class: k === fc.face.emblem ? 'on' : '', title: EMBLEMS[k], onclick: () => { fc.face.emblem = k; upd(true); } }, emblemCanvas(k, fc.color, 64)));
    body.append(grid);
  } else if (fc.face.mode === 'emoji') {
    body.append(field('Emoji (pegá uno)', textIn(fc.face.emoji, (v) => { fc.face.emoji = [...v].slice(0, 2).join(''); upd(false); refreshHeadsSoon(); }, '🔥', 8)));
  } else {
    const prev = S.assets && S.assets.av[i] ? canvasThumb(S.assets.av[i].base.base, 32, true) : null;
    body.append(h('div', { class: 'row', style: 'margin-top:8px' }, h('div', { class: 'thumbs' }, prev),
      h('button', { class: 'btn sm', onclick: () => uploadFace(fc.face, fc.color, () => upd(true), setCol) }, ico('image', 16), 'Cambiar imagen'),
      h('button', { class: 'btn sm ghost', onclick: () => editFace(fc.face, fc.color, () => upd(true)) }, ico('crop', 16), 'Ajustar / fondo')));
    body.append(h('p', { class: 'small', style: 'margin:6px 2px 0' }, 'Se recorta en círculo. En “Ajustar / fondo” la movés, le hacés zoom, le quitás el fondo y elegís el color de atrás.'));
  }

  // stats
  body.append(h('div', { class: 'sec-title' }, 'Estadísticas'));
  body.append(h('div', { class: 'grid2' },
    field('Vida', numIn(fc.hp, (v) => { fc.hp = Math.round(v); upd(false); }, 50, 99999, 50)),
    field('Daño al chocar', numIn(fc.contact, (v) => { fc.contact = v; upd(false); }, 0, 500, 1))));
  body.append(h('div', { class: 'grid2' },
    rangeField('Velocidad', fc.speed, (v) => { fc.speed = v; upd(false); }, 0.4, 2.2, 0.05, (v) => v.toFixed(2) + 'x'),
    rangeField('Tamaño', fc.size, (v) => { fc.size = v; upd(false); }, 0.6, 1.6, 0.05, (v) => v.toFixed(2) + 'x')));

  // weapon
  body.append(h('div', { class: 'sec-title' }, 'Arma'));
  const W0 = fc.weapon;
  body.append(field('Tipo de arma', selIn(Object.fromEntries(Object.entries(WEAPONS).map(([k, v]) => [k, v.label])), W0.kind, (v) => {
    const keepImg = W0.img;
    if (v === 'image' && !keepImg) { uploadWeapon(fc, i); return; }
    fc.weapon = mkWeapon(v, v === 'image' ? { img: keepImg, len: W0.len, grip: W0.grip } : {});
    upd(true);
  })));
  body.append(field('Arma pixel lista (' + Object.keys(PIXEL_WEAPONS).length + ' armas épicas)', selIn(Object.assign({ '': '— elegí una —' }, Object.fromEntries(Object.entries(PIXEL_WEAPONS).map(([k, v]) => [k, v[0]]))),
    W0.lib && W0.lib[0] === 'w' && PIXEL_WEAPONS[W0.lib[1]] ? String(W0.lib[1]) : '', (v) => { if (!v) return; fc.weapon = pixelWeapon(+v, { grow: W0.grow || 'none' }); upd(true); })));
  body.append(h('div', { class: 'row', style: 'margin:-2px 0 8px' },
    h('button', { class: 'btn sm', onclick: () => openWeaponLibrary(fc, i) }, ico('sword', 16), 'Biblioteca de armas'),
    h('button', { class: 'btn sm ghost', onclick: () => randomLibWeapon(fc, i) }, ico('dice', 16), 'Arma al azar')));
  if (W0.kind !== 'none') {
    if (W0.kind === 'image') {
      const sp = S.assets && S.assets.wp[i] ? canvasThumb(S.assets.wp[i].c, 32) : null;
      body.append(h('div', { class: 'row' }, h('div', { class: 'thumbs' }, sp),
        h('button', { class: 'btn sm', onclick: () => uploadWeapon(fc, i) }, ico('image', 16), 'Otra imagen'),
        h('button', { class: 'btn sm ghost', onclick: async () => {
          if (W0.lib && !(W0.img && W0.img.src)) { const c = await libWeaponCanvas(W0.lib); if (!c) return; openWeaponEditor(fc, i, { src: c.toDataURL('image/png'), removeBg: false, tol: 42, global: false, rot: 0, flip: false, len: W0.len, grip: W0.grip }); }
          else openWeaponEditor(fc, i, null);
        } }, ico('crop', 16), 'Ajustar / quitar fondo')));
    }
    body.append(field('Mejora con cada golpe (estilo weapon balls)', selIn(WEAPON_GROW, W0.grow || 'none', (v) => { W0.grow = v; upd(false); })));
    body.append(h('div', { class: 'grid2' },
      field('Cómo se mueve', selIn(WEAPON_MODES, W0.mode, (v) => { W0.mode = v; upd(true); })),
      field('Daño por golpe', numIn(W0.damage, (v) => { W0.damage = v; upd(false); }, 0, 999, 1))));
    if (W0.mode === 'spin' || W0.mode === 'auto') body.append(rangeField(W0.mode === 'auto' ? 'Velocidad de ataque' : 'Velocidad de giro', W0.spin, (v) => { W0.spin = v; upd(false); }, 0.3, 9, 0.1, (v) => v.toFixed(1)));
    body.append(h('div', { class: 'sec-title', style: 'font-size:13px;margin-top:6px' }, 'Posición del arma (vista en vivo)'));
    body.append(weaponPosPanel(W0, () => S.assets && S.assets.wp[i], S.assets && S.assets.av[i] ? S.assets.av[i].base.base : null, fc.color, () => upd(false)));
  }

  // abilities
  body.append(h('div', { class: 'sec-title' }, 'Habilidades (máx. 6) — se usan en orden'));
  fc.abilities.forEach((ab, k) => body.append(renderAbility(fc, ab, k)));
  body.append(h('button', { class: 'btn sm', disabled: fc.abilities.length >= 6, onclick: () => { const ab = mkAbility('projectiles'); fc.abilities.push(ab); S.openAb[ab.id] = true; upd(true); } }, ico('plus', 16), 'Agregar habilidad'));

  body.append(h('div', { class: 'row', style: 'margin:4px 0 2px' }, h('button', { class: 'btn sm ghost', onclick: () => openTemplatePicker((t) => {
    // copia arma, habilidades, pasiva y stats de otra plantilla, pero deja nombre, foto y color
    const keepFace = fc.passive.face;
    fc.weapon = t.weapon; fc.abilities = t.abilities; fc.hp = t.hp; fc.speed = t.speed; fc.size = t.size; fc.contact = t.contact; fc.ai = t.ai;
    fc.passive = t.passive;
    if (fc.passive.type === 'gems') fc.passive.name = ('Super ' + fc.name).slice(0, 24);
    if (fc.passive.type === 'phase2') fc.passive.name = (fc.name + ' ★').slice(0, 24);
    if (keepFace && (fc.passive.type === 'gems' || fc.passive.type === 'phase2')) fc.passive.face = keepFace;
    upd(true); toast(fc.name + ' ahora tiene el kit de ' + t.name);
  }, 'Copiar el kit de…') }, ico('copy', 16), 'Copiar habilidades de otra plantilla'),
    h('button', { class: 'btn sm ghost', onclick: () => downloadFighter(fc) }, ico('download', 16), 'Descargar peleador'),
    h('button', { class: 'btn sm primary', onclick: () => uploadToGame(fc) }, ico('star', 16), 'Subir al juego (GitHub)')));
  // passive
  body.append(h('div', { class: 'sec-title' }, 'Pasiva'));
  const P = fc.passive;
  body.append(field('Tipo', selIn(PASSIVES, P.type, (v) => { fc.passive = mkPassive(v, v === 'gems' ? { name: (fc.name + ' Dorado').slice(0, 24) } : v === 'phase2' ? { name: (fc.name + ' Inmortal').slice(0, 24), color: fc.color } : v === 'bankai' ? { name: (fc.name + ' Bankai').slice(0, 24), color: '#d0102a', pct: 50, bw: { kind: 'katana', len: 3.8, grip: 0.13, thickK: 1.6, black: true } } : {}); upd(true); })));
  if (PASSIVES[P.type].desc) body.append(h('p', { class: 'small', style: 'margin:0 2px 6px' }, PASSIVES[P.type].desc));
  if (P.type === 'bankai') {
    // espada del Bankai: la misma arma en negro, otra arma de la lista o una imagen propia
    const bwOpts = Object.assign({ same: 'La misma arma (en negro)' }, Object.fromEntries(Object.entries(WEAPONS).filter(([k]) => k !== 'none' && k !== 'image').map(([k, v]) => [k, v.label])), P.bw && P.bw.kind === 'image' ? { image: 'Imagen propia' } : {});
    body.append(h('div', { class: 'sec-title', style: 'font-size:13px;margin-top:6px' }, 'Espada en Bankai'));
    body.append(h('div', { class: 'grid2' },
      field('Arma al transformarse', selIn(bwOpts, (P.bw && P.bw.kind) || 'same', (v) => { P.bw = v === 'same' ? null : Object.assign({ kind: v, len: (WEAPONS[v] || {}).len || 3, grip: (WEAPONS[v] || {}).grip || 0.15, black: true }, P.bw && P.bw.kind === v ? P.bw : {}); upd(true); })),
      h('div', { class: 'row', style: 'align-items:flex-end' },
        h('button', { class: 'btn sm', onclick: async () => { const f = await pickFile('#fileIn'); if (!f) return; const src = await fileToDataURL(f); P.bw = Object.assign({ len: 3.2, grip: 0.12, black: false }, P.bw || {}, { kind: 'image', img: { src, removeBg: true, tol: 40 } }); upd(true); } }, ico('image', 16), 'Imagen propia'))));
    if (P.bw) {
      body.append(sw('Ponerla negra con filo rojo', P.bw.black !== false, (v) => { P.bw.black = v; upd(true); }));
      body.append(weaponPosPanel(P.bw, () => S.assets && S.assets.wpB && S.assets.wpB[i], S.assets && S.assets.av[i] ? S.assets.av[i].base.base : null, P.color || fc.color, () => upd(false)));
    }
    body.append(h('div', { class: 'grid3' },
      field('Se activa con (% vida)', numIn(P.pct || 50, (v) => { P.pct = v; upd(false); }, 5, 95, 5)),
      field('Nombre en Bankai', textIn(P.name, (v) => { P.name = v; upd(false); }, fc.name + ' Bankai', 24)),
      field('Color del aura', colorIn(P.color || '#d0102a', (v) => { P.color = v; upd(true); }))));
    body.append(h('div', { class: 'row' },
      P.face && P.face.image ? canvasThumb(buildAvatar(P.face, P.color || fc.color, null), 18, true) : null,
      h('button', { class: 'btn sm', onclick: () => { P.face = P.face || mkFace({ mode: 'image' }); uploadFace(P.face, P.color || fc.color, () => upd(true)); } }, ico('image', 16), P.face && P.face.image ? 'Cambiar foto en Bankai' : 'Foto en Bankai (opcional)'),
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => editFace(P.face, P.color || fc.color, () => upd(true)) }, ico('crop', 16), 'Ajustar') : null,
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => { P.face = null; upd(true); } }, 'Quitar') : null));
  } else   if (P.type === 'gems') {
    body.append(h('div', { class: 'grid3' },
      field('Gemas', numIn(P.count, (v) => { P.count = v; upd(false); }, 1, 7, 1)),
      field('Aparece cada (s)', numIn(P.every, (v) => { P.every = v; upd(false); }, 1, 60, 1)),
      field('Dura (s)', numIn(P.dur, (v) => { P.dur = v; upd(false); }, 2, 60, 1))));
    body.append(h('div', { class: 'grid2' },
      field('Nombre transformado', textIn(P.name, (v) => { P.name = v; upd(false); }, 'Super ' + fc.name, 24)),
      field('Color transformado', colorIn(P.color, (v) => { P.color = v; upd(true); }))));
    body.append(h('div', { class: 'row' },
      P.face && P.face.image ? canvasThumb(buildAvatar(P.face, P.color || fc.color, null), 18, true) : null,
      h('button', { class: 'btn sm', onclick: () => { P.face = P.face || mkFace({ mode: 'image' }); uploadFace(P.face, P.color || fc.color, () => upd(true)); } }, ico('image', 16), P.face && P.face.image ? 'Cambiar foto transformado' : 'Foto al transformarse (opcional)'),
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => editFace(P.face, P.color || fc.color, () => upd(true)) }, ico('crop', 16), 'Ajustar') : null,
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => { P.face = null; upd(true); } }, 'Quitar') : null));
  } else if (P.type === 'phase2') {
    body.append(h('div', { class: 'grid2' },
      field('Nombre 2da vida', textIn(P.name, (v) => { P.name = v; upd(false); }, fc.name + ' ★', 24)),
      field('Vida 2da vida', numIn(P.hp, (v) => { P.hp = v; upd(false); }, 50, 99999, 50))));
    body.append(h('div', { class: 'grid2' },
      field('Color 2da vida', colorIn(P.color, (v) => { P.color = v; upd(true); })),
      h('div', null, sw('Escenario oscuro', P.dark, (v) => { P.dark = v; upd(false); }))));
    body.append(h('div', { class: 'row' },
      h('button', { class: 'btn sm', onclick: () => { P.face = P.face || mkFace({ mode: 'image' }); uploadFace(P.face, P.color || fc.color, () => upd(true)); } }, ico('image', 16), P.face && P.face.image ? 'Cambiar cara 2da vida' : 'Cara distinta (opcional)'),
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => editFace(P.face, P.color || fc.color, () => upd(true)) }, ico('crop', 16), 'Ajustar') : null,
      P.face && P.face.image ? h('button', { class: 'btn sm ghost', onclick: () => { P.face = null; upd(true); } }, 'Quitar') : null));
  } else if (P.type === 'regen') {
    body.append(field('Vida por segundo', numIn(P.amount, (v) => { P.amount = v; upd(false); }, 0.5, 200, 0.5)));
  } else if (P.type === 'vampire' || P.type === 'thorns') {
    body.append(field(P.type === 'vampire' ? '% del daño que se cura' : '% del daño que devuelve', numIn(P.pct, (v) => { P.pct = v; upd(false); }, 1, 300, 1)));
  } else if (P.type === 'rage') {
    body.append(field('Daño extra máximo (%)', numIn(P.bonus, (v) => { P.bonus = v; upd(false); }, 5, 500, 5)));
  }
  card.append(body);
  return card;
}
let _rhT = null;
function refreshHeadsSoon() { clearTimeout(_rhT); _rhT = setTimeout(refreshHeads, 450); }
function renderAbility(fc, ab, k) {
  const def = ABILITY_TYPES[ab.type];
  const open = !!S.openAb[ab.id];
  const box = h('div', { class: 'subcard' });
  const types = Object.fromEntries(Object.entries(ABILITY_TYPES).map(([t, d]) => [t, d.label]));
  box.append(h('div', { class: 'abrow' },
    abilityThumb(ab, fc),
    selIn(types, ab.type, (v) => {
      const n = mkAbility(v, { id: ab.id, color: ab.color, ult: ab.ult, icon: ab.icon });
      fc.abilities[k] = n; commit(true);
    }),
    h('button', { class: 'btn icon sm ghost', title: 'Subir', disabled: k === 0, onclick: () => { fc.abilities.splice(k - 1, 0, fc.abilities.splice(k, 1)[0]); commit(true); } }, ico('up', 16)),
    h('button', { class: 'btn icon sm' + (open ? ' primary' : ''), title: 'Ajustes', onclick: () => { S.openAb[ab.id] = !open; renderFightersTab(); } }, ico('sliders', 16)),
    h('button', { class: 'btn icon sm ghost danger', title: 'Quitar', onclick: () => { fc.abilities.splice(k, 1); commit(true); } }, ico('close', 16))));
  if (!open) return box;
  const more = h('div', { class: 'abmore' });
  more.append(h('p', { class: 'small', style: 'margin:4px 2px' }, def.desc));
  more.append(h('div', { class: 'grid2' },
    field('Nombre (opcional)', textIn(ab.name, (v) => { ab.name = v; commit(false); }, def.label, 24)),
    field('Enfriamiento (s)', numIn(ab.cd, (v) => { ab.cd = v; commit(false); }, 0.5, 120, 0.5))));
  const row2 = [field(def.dmgLabel, numIn(ab.dmg, (v) => { ab.dmg = v; commit(false); }, 0, 9999, 1))];
  if (def.count != null) row2.push(field('Cantidad', numIn(ab.count, (v) => { ab.count = v; commit(false); }, 1, ab.type === 'arrows' ? 60 : 20, 1)));
  if (def.dur != null) row2.push(field(ab.type === 'freeze' ? 'Congela (s)' : 'Duración (s)', numIn(ab.dur, (v) => { ab.dur = v; commit(false); }, 0.3, 12, 0.1)));
  more.append(h('div', { class: row2.length > 2 ? 'grid3' : 'grid2' }, row2));
  if (ab.type === 'projectiles') more.append(field('Estilo del proyectil', selIn(PROJ_STYLES, ab.style, (v) => { ab.style = v; commit(false); })));
  if ((ab.type === 'projectiles' || ab.type === 'shuriken') && LIB.man && LIB.man.bullets) {
    const B = LIB.man.bullets, TA = { file: B.thumbs, cols: B.tcols };
    more.append(field('Bala pixel animada (' + B.n + ' balas del paquete)', h('div', { class: 'row' },
      ab.bullet != null ? h('div', { class: 'lib-grid', style: 'display:inline-grid;max-height:none;padding:0;border:0' }, libTile(TA, ab.bullet, 44, () => openBulletLibrary(ab))) : null,
      h('button', { class: 'btn sm', onclick: () => openBulletLibrary(ab) }, ico('star', 16), ab.bullet != null ? 'Cambiar bala' : 'Elegir bala'),
      ab.bullet != null ? h('button', { class: 'btn sm ghost', onclick: () => { ab.bullet = null; commit(true); } }, 'Dibujo normal') : null)));
  }
  if (['projectiles', 'shuriken', 'getsuga', 'mugetsu', 'boltgun'].includes(ab.type)) {
    const has = ab.img && ab.img.src;
    more.append(field('Imagen propia (PNG) de lo que dispara', h('div', { class: 'row' },
      has ? canvasThumb(S.assets && S.assets.abImg && S.assets.abImg[ab.id] ? S.assets.abImg[ab.id].c : makeCanvas(8, 8), 22) : null,
      h('button', { class: 'btn sm', onclick: async () => { const f = await pickFile('#fileIn'); if (!f) return; const src = await fileToDataURL(f); openAbilityImageEditor(fc, ab, { src, removeBg: true, tol: 42, global: false, rot: 0, flip: false, size: 1, spin: false }); } }, ico('image', 16), has ? 'Otra imagen' : 'Subir imagen'),
      has ? h('button', { class: 'btn sm ghost', onclick: () => openAbilityImageEditor(fc, ab, null) }, ico('crop', 16), 'Ajustar') : null,
      has ? h('button', { class: 'btn sm ghost', onclick: () => { ab.img = null; commit(true); } }, 'Quitar') : null)));
  }
  more.append(h('div', { class: 'grid2' },
    field('Color', colorIn(ab.color || fc.color, (v) => { ab.color = v; commit(true); })),
    h('div', null, sw('Color del peleador', !ab.color, (v) => { ab.color = v ? '' : fc.color; commit(true); }))));
  more.append(sw('Definitiva (se activa con la barra de energía)', ab.ult, (v) => { ab.ult = v; commit(false); }));
  more.append(h('div', { class: 'row' },
    h('button', { class: 'btn sm', onclick: async () => {
      const file = await pickFile('#fileIn'); if (!file) return;
      try {
        const url = await fileToDataURL(file); const img = await loadImage(url);
        const c = imageToCanvas(img, 200);
        ab.icon = c.toDataURL(hasTransparency(c) ? 'image/png' : 'image/jpeg', 0.9);
        commit(true);
      } catch (e) { toast('No se pudo leer esa imagen'); }
    } }, ico('image', 16), 'Ícono propio'),
    h('button', { class: 'btn sm', onclick: () => openIconLibrary(fc, ab) }, ico('star', 16), 'Biblioteca de íconos'),
    ab.icon ? h('button', { class: 'btn sm ghost', onclick: () => { ab.icon = null; commit(true); } }, 'Quitar ícono') : null));
  box.append(more);
  return box;
}


// ---------- imagen propia de una habilidad (lo que dispara) ----------
async function openAbilityImageEditor(fc, ab, fresh) {
  const st = Object.assign({ src: null, removeBg: true, tol: 42, global: false, rot: 0, flip: false, size: 1, spin: false }, fresh || ab.img || {});
  if (!st.src) return;
  const cv = makeCanvas(640, 360), g = cv.getContext('2d');
  cv.style.cssText = 'width:100%;height:auto;display:block;border-radius:12px;background:#10151f';
  let sprite = null, tk = 0, t0 = performance.now();
  const col = ab.color || fc.color;
  const draw = () => {
    if (!cv.isConnected && sprite) return;
    const t = (performance.now() - t0) / 1000;
    g.fillStyle = '#10151f'; g.fillRect(0, 0, 640, 360);
    const r = 34; // bola de referencia
    g.beginPath(); g.arc(90, 180, r, 0, TAU); g.fillStyle = fc.color; g.fill();
    if (sprite) {
      const x = 170 + ((t * 260) % 420), S = 22 * 4.2 * st.size, m = Math.max(sprite.width, sprite.height);
      g.save(); g.translate(x, 180); if (st.spin) g.rotate(t * 14);
      g.shadowColor = col; g.shadowBlur = 24;
      g.drawImage(sprite, -S * sprite.width / m / 2, -S * sprite.height / m / 2, S * sprite.width / m, S * sprite.height / m);
      g.restore();
    }
    g.fillStyle = '#98a2b3'; g.font = '600 16px ' + FONT; g.textAlign = 'right'; g.fillText('sale de la bola hacia la derecha →', 626, 346); g.textAlign = 'left';
    requestAnimationFrame(draw);
  };
  const reprocess = async () => {
    const my = ++tk;
    const c = await processCustomImage(st.src, { removeBg: st.removeBg, tol: st.tol, global: st.global, rot: st.rot, flip: st.flip, maxSide: 384 }).catch(() => null);
    if (my === tk) sprite = c;
  };
  let rpT = null; const soon = () => { clearTimeout(rpT); rpT = setTimeout(reprocess, 120); };
  const live = (label, key, min, max, step, fmt, re) => { const em = h('em', null, fmt(st[key])); return field(label, h('input', { type: 'range', min, max, step, value: st[key], oninput: (e) => { st[key] = +e.target.value; em.textContent = fmt(st[key]); if (re) soon(); } }), em); };
  const rot = live('Girar la imagen', 'rot', -180, 180, 1, (v) => v + '°', true);
  const body = h('div', null,
    h('p', { class: 'hint' }, 'Girá la imagen para que mire ', h('b', null, 'a la derecha →'), ' (hacia donde vuela). Abajo la ves volando en vivo.'),
    cv,
    sw('Quitar fondo automático', st.removeBg, (v) => { st.removeBg = v; soon(); }),
    live('Tolerancia del fondo', 'tol', 5, 140, 1, (v) => v, true),
    sw('Quitar ese color también por dentro', st.global, (v) => { st.global = v; soon(); }),
    rot,
    h('div', { class: 'row' },
      h('button', { class: 'btn sm', onclick: () => { st.rot = ((st.rot - 90 + 540) % 360) - 180; rot.querySelector('input').value = st.rot; rot.querySelector('em').textContent = st.rot + '°'; soon(); } }, '↺ 90°'),
      h('button', { class: 'btn sm', onclick: () => { st.rot = ((st.rot + 90 + 540) % 360) - 180; rot.querySelector('input').value = st.rot; rot.querySelector('em').textContent = st.rot + '°'; soon(); } }, '↻ 90°'),
      h('button', { class: 'btn sm', onclick: () => { st.flip = !st.flip; soon(); } }, '⇅ Voltear')),
    live('Tamaño', 'size', 0.3, 4, 0.05, (v) => v.toFixed(2) + 'x'),
    sw('Que gire mientras vuela', st.spin, (v) => { st.spin = v; }));
  openModal('Imagen de la habilidad', body, [
    h('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar'),
    h('button', { class: 'btn primary', onclick: () => { ab.img = { src: st.src, removeBg: st.removeBg, tol: st.tol, global: st.global, rot: st.rot, flip: st.flip, size: st.size, spin: st.spin }; closeModal(); commit(true); } }, 'Usar esta imagen'),
  ]);
  await reprocess(); draw();
}

// ---------- posición del arma con vista previa en tiempo real ----------
// W: objeto del arma (se modifica en vivo). getSpr(): {c, cy} del arma. onCommit(): se llama al soltar el control.
function weaponPosPanel(W, getSpr, avatar, color, onCommit) {
  const cv = makeCanvas(640, 400), ctx = cv.getContext('2d');
  cv.style.cssText = 'width:100%;height:auto;display:block;border-radius:12px;background:#edf1f4';
  let spin = false, ang = 0, last = 0, raf = 0;
  const draw = () => {
    ctx.fillStyle = '#edf1f4'; ctx.fillRect(0, 0, 640, 400);
    ctx.strokeStyle = 'rgba(0,0,0,0.06)'; ctx.lineWidth = 1;
    for (let x = 0; x <= 640; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 400); ctx.stroke(); }
    for (let y = 0; y <= 400; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke(); }
    const r = 52, cx = 260, cy = 200, spr = getSpr();
    if (spr && spr.c && W.kind !== 'none') {
      const L = (W.len || 2.8) * r, sc = L / spr.c.width, tk = W.thickK || 1, hh = spr.c.height * sc * tk, g = W.grip != null ? W.grip : 0.2;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang);
      ctx.translate((W.dist || 0) * r, (W.side || 0) * r);
      if (W.tilt) ctx.rotate(W.tilt * Math.PI / 180);
      ctx.scale(W.rev ? -1 : 1, W.mirror ? -1 : 1);
      ctx.drawImage(spr.c, W.rev ? -(1 - g) * L : -g * L, -spr.cy * sc * tk, L, hh);
      ctx.restore();
    }
    if (avatar) ctx.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
    else { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); }
    ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, TAU); ctx.lineWidth = 6; ctx.strokeStyle = color; ctx.stroke();
  };
  const loop = (t) => {
    if (!cv.isConnected) { raf = 0; return; }
    if (spin) { ang += Math.min(0.05, (t - last) / 1000) * 1.6; } last = t;
    draw(); raf = spin ? requestAnimationFrame(loop) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame((t) => { last = t; loop(t); }); };
  const live = (label, key, min, max, step, fmt, def) => {
    const val = W[key] != null ? W[key] : def;
    const em = h('em', null, fmt(val));
    const r = h('input', { type: 'range', min, max, step, value: val,
      oninput: (e) => { W[key] = +e.target.value; em.textContent = fmt(W[key]); draw(); },
      onchange: () => onCommit && onCommit() });
    return field(label, r, em);
  };
  const sgn = (v) => (v > 0 ? '+' : '') + v.toFixed(2);
  const tog = (label, key) => { const b = h('button', { class: 'btn sm' + (W[key] ? ' primary' : ''), onclick: () => { W[key] = !W[key]; b.classList.toggle('primary', !!W[key]); draw(); onCommit && onCommit(); } }, label); return b; };
  const spinBtn = h('button', { class: 'btn sm ghost', onclick: () => { spin = !spin; spinBtn.textContent = spin ? '⏸ Parar' : '▶ Ver girando'; if (!spin) { ang = 0; draw(); } else kick(); } }, '▶ Ver girando');
  const box = h('div', { class: 'wpos' },
    h('div', { style: 'position:relative' }, cv, h('div', { style: 'position:absolute;right:8px;bottom:8px' }, spinBtn)),
    h('div', { class: 'grid2', style: 'margin-top:8px' },
      live('Largo', 'len', 0.8, 6.5, 0.1, (v) => v.toFixed(1), 2.8),
      live('Agarre (desde el mango)', 'grip', 0, 0.9, 0.01, (v) => Math.round(v * 100) + '%', 0.2)),
    h('div', { class: 'grid2' },
      live('Separación de la bola', 'dist', -1, 3, 0.05, sgn, 0),
      live('Mover de lado a lado', 'side', -2, 2, 0.05, sgn, 0)),
    h('div', { class: 'grid2' },
      live('Grosor', 'thickK', 0.4, 3, 0.05, (v) => v.toFixed(2) + 'x', 1),
      live('Inclinación', 'tilt', -90, 90, 1, (v) => Math.round(v) + '°', 0)),
    h('div', { class: 'row', style: 'gap:6px;flex-wrap:wrap' }, tog('⇅ Espejo', 'mirror'), tog('⇆ Invertir', 'rev'),
      h('button', { class: 'btn sm ghost', onclick: () => { Object.assign(W, { dist: 0, side: 0, thickK: 1, tilt: 0, mirror: false, rev: false }); box.replaceWith(weaponPosPanel(W, getSpr, avatar, color, onCommit)); onCommit && onCommit(); } }, 'Reiniciar')));
  box._redraw = draw;
  setTimeout(draw, 0);
  return box;
}

// ---------- template picker ----------
function openTemplatePicker(onPick, title) {
  const grid = h('div', { class: 'tplgrid' });
  const builtin = new Set(TEMPLATES.filter((t) => t.mine).map((t) => t.name));
  const mine = listSaved().filter((x) => !builtin.has(x.fc.name)), inCloud = cloudOn();
  const wrap = h('div', null);
  const importBtn = h('button', { class: 'btn sm ghost', onclick: async () => { const f = await pickFile('#jsonIn'); if (!f) return; closeModal(); await importFile(f); } }, ico('folder', 16), 'Abrir peleador de un archivo');
  if (mine.length) {
    const mg = h('div', { class: 'tplgrid' });
    mine.forEach((item) => {
      const t = item.fc;
      const av = savedThumb(t);
      const del = h('span', { class: 'tpl-del', title: 'Borrar de mis peleadores', onclick: async (e) => {
        e.stopPropagation();
        if (!(await askConfirm('Se borra a ' + t.name + ' de Mis peleadores' + (item.where === 'cloud' ? ' (de tu cuenta, en todos tus dispositivos)' : '') + '. Los que están en la arena no se tocan.', 'Borrar', true))) { openTemplatePicker(onPick, title); return; }
        await deleteSaved(item); openTemplatePicker(onPick, title);
      } }, ico('close', 14));
      const dl = h('span', { class: 'tpl-dl', title: 'Descargar como archivo', onclick: (e) => { e.stopPropagation(); downloadFighter(t); } }, ico('download', 14));
      mg.append(h('button', { class: 'tpl mine', onclick: () => { closeModal(); onPick(fighterFromSaved(t)); } }, av, h('div', null, h('b', null, t.name), h('span', null, item.where === 'cloud' ? '☁️ En tu cuenta' : 'En este navegador')), dl, del));
    });
    wrap.append(h('div', { class: 'tpl-sec' }, ico('star', 16), 'Mis peleadores', h('span', { class: 'tpl-where' }, inCloud ? '☁️ guardados en tu cuenta de Claude' : 'guardados en este navegador')), mg,
      h('div', { class: 'row', style: 'margin:2px 0 6px' }, importBtn),
      h('div', { class: 'tpl-sec' }, ico('users', 16), 'Plantillas'));
  } else wrap.append(h('p', { class: 'hint', style: 'margin:0 0 8px' }, 'Tip: en cada peleador hay un botón ⭐ para guardarlo acá' + (inCloud ? ' en tu cuenta (lo ves en cualquier dispositivo).' : '.')), h('div', { class: 'row', style: 'margin:0 0 8px' }, importBtn));
  wrap.append(grid);
  TEMPLATES.forEach((t) => {
    // tus personajes del repo: si entraste como dueño, se pueden borrar del juego
    const gdel = t.mine && ghToken() ? h('span', { class: 'tpl-del', title: 'Borrar del juego (dueño)', onclick: async (e) => {
      e.stopPropagation(); closeModal();
      await deleteFromGame(t); openTemplatePicker(onPick, title);
    } }, ico('trash', 14)) : null;
    grid.append(h('button', { class: 'tpl' + (gdel ? ' mine' : ''), onclick: () => { closeModal(); onPick(fighterFromTemplate(t)); } }, savedThumb(t), h('div', null, h('b', null, t.name), h('span', null, gdel ? 'Tu personaje · 🔓 podés borrarlo' : t.label)), gdel));
  });
  grid.append(h('button', { class: 'tpl', onclick: () => {
    closeModal();
    const cols = ['#2476f3', '#e0444f', '#2fb36b', '#ff7a1a', '#6b46c1', '#22c7d6', '#f2c14e', '#ff4fa3'];
    const col = cols[S.cfg.fighters.length % cols.length];
    onPick({ id: uid(), name: 'Nuevo ' + (S.cfg.fighters.length + 1), color: col, team: 0, ai: 'auto', face: mkFace({ emblem: 'star' }), hp: 1000, speed: 1, size: 1, contact: 3, weapon: mkWeapon('none'), abilities: [mkAbility('dash'), mkAbility('projectiles')], passive: mkPassive('none') });
  } }, h('div', { style: 'width:40px;height:40px;border-radius:50%;border:2px dashed #4a5568;display:flex;align-items:center;justify-content:center;color:#98a2b3' }, ico('plus', 18)), h('div', null, h('b', null, 'En blanco'), h('span', null, 'Armalo desde cero'))));
  openModal(title || 'Elegí un peleador', wrap, [h('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar')]);
}

// ---------- face (avatar) editor ----------
async function uploadFace(face, color, done, onColor, file) {
  file = file || await pickFile('#fileIn');
  if (!file) return;
  try {
    const url = await fileToDataURL(file);
    const img = await loadImage(url);
    const c = imageToCanvas(img, 640);
    const transp = hasTransparency(c);
    face.image = c.toDataURL(transp ? 'image/png' : 'image/jpeg', 0.9);
    face.zoom = 1; face.ox = 0; face.oy = 0; face.mode = 'image'; face.cut = false; face.tol = 40;
    face.bg = transp ? 'color' : 'white'; // PNG sin fondo → círculo del color del peleador
    let col = color;
    if (onColor) { const dc = dominantColor(c); if (dc) { col = dc; onColor(dc); } }
    editFace(face, col, done);
  } catch (e) { toast('No se pudo leer esa imagen'); }
}
async function editFace(face, color, done) {
  if (!face.image) return;
  const raw = await loadImage(face.image);
  const st = { zoom: face.zoom || 1, ox: face.ox || 0, oy: face.oy || 0, bg: face.bg || 'white', cut: !!face.cut, tol: face.tol || 40 };
  let cutImg = null, cutTol = -1, busy = 0;
  const cv = makeCanvas(512, 512);
  const draw = async () => {
    const tok = ++busy;
    let im = raw;
    if (st.cut) {
      if (cutTol !== st.tol) { cutImg = await processCustomImage(face.image, { removeBg: true, tol: st.tol, maxSide: 640, trim: false }).catch(() => raw); cutTol = st.tol; }
      im = cutImg || raw;
    }
    if (tok !== busy) return;
    const g = cv.getContext('2d');
    g.clearRect(0, 0, 512, 512);
    const av = buildAvatar({ mode: 'image', zoom: st.zoom, ox: st.ox, oy: st.oy, bg: st.bg }, color, im);
    g.drawImage(av, 16, 16, 480, 480);
    g.beginPath(); g.arc(256, 256, 236, 0, TAU); g.lineWidth = 16; g.strokeStyle = color; g.stroke();
  };
  draw();
  let drag = null;
  cv.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, ox: st.ox, oy: st.oy }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const r = cv.getBoundingClientRect();
    st.ox = drag.ox + (e.clientX - drag.x) / r.width * 1.07;
    st.oy = drag.oy + (e.clientY - drag.y) / r.height * 1.07;
    draw();
  });
  cv.addEventListener('pointerup', () => (drag = null));
  const zoom = rangeField('Zoom', st.zoom, () => {}, 0.5, 4, 0.01, (v) => v.toFixed(2) + 'x');
  zoom.querySelector('input').addEventListener('input', (e) => { st.zoom = +e.target.value; draw(); });
  const tol = rangeField('Cuánto fondo quitar', st.tol, () => {}, 8, 120, 1, (v) => String(Math.round(v)));
  tol.querySelector('input').addEventListener('change', (e) => { st.tol = +e.target.value; draw(); });
  tol.classList.toggle('hidden', !st.cut);
  const bgSeg = seg({ white: 'Blanco', color: 'Color del peleador' }, st.bg, (v) => { st.bg = v; draw(); });
  const body = h('div', null,
    h('div', { class: 'cropbox' }, cv),
    h('p', { class: 'hint', style: 'text-align:center;margin-top:8px' }, 'Arrastrá la imagen para acomodarla dentro del círculo.'),
    zoom,
    h('div', { class: 'sec-title' }, 'Fondo'),
    bgSeg,
    h('div', { style: 'margin-top:8px' }, sw('Quitar el fondo de la imagen', st.cut, (v) => { st.cut = v; tol.classList.toggle('hidden', !v); if (v && st.bg === 'white') { st.bg = 'color'; bgSeg.set('color'); } draw(); })),
    tol,
    h('p', { class: 'small', style: 'margin:4px 2px 0' }, 'Sirve para fotos o dibujos con fondo liso. Si ya es un PNG sin fondo, no hace falta.'));
  openModal('Ajustar la cara', body, [
    h('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar'),
    h('button', { class: 'btn primary', onclick: () => { Object.assign(face, { zoom: st.zoom, ox: st.ox, oy: st.oy, bg: st.bg, cut: st.cut, tol: st.tol, mode: 'image' }); closeModal(); done(); } }, 'Listo'),
  ]);
}
// Peleador nuevo a partir de una imagen: toma el nombre del archivo y el color de la foto
async function fighterFromImage(file) {
  if (S.cfg.fighters.length >= 8) { toast('Máximo 8 peleadores'); return; }
  file = file || await pickFile('#fileIn');
  if (!file) return;
  const t = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
  const fc = fighterFromTemplate(t);
  fc.id = uid();
  const nm = String(file.name || 'Peleador').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Peleador';
  fc.name = nm.charAt(0).toUpperCase() + nm.slice(1);
  if (fc.passive.type === 'gems' || fc.passive.type === 'phase2') fc.passive.name = (fc.name + (fc.passive.type === 'gems' ? ' Dorado' : ' ★')).slice(0, 24);
  await uploadFace(fc.face, fc.color, () => { S.cfg.fighters.push(fc); S.open = { [fc.id]: true }; S.justOpened = fc.id; commit(true); toast(fc.name + ' entró a la pelea (con el kit de ' + t.name + ')'); }, (c) => { fc.color = c; if (fc.passive.type === 'phase2') fc.passive.color = c; }, file);
}
// Soltar o pegar una imagen sobre un peleador = cambiarle la cara
function faceFromFile(i, file) {
  const fc = S.cfg.fighters[i];
  if (!fc || !file || !/^image\//.test(file.type)) return;
  S.open[fc.id] = true;
  uploadFace(fc.face, fc.color, () => commit(true), (c) => { fc.color = c; toast('Color tomado de la imagen'); }, file);
}
function imageFromEvent(e) {
  const dt = e.dataTransfer || e.clipboardData;
  if (!dt) return null;
  for (const it of dt.items || []) if (it.kind === 'file' && /^image\//.test(it.type)) return it.getAsFile();
  for (const f of dt.files || []) if (/^image\//.test(f.type)) return f;
  return null;
}

// ---------- weapon image editor (quitar fondo) ----------
async function uploadWeapon(fc, i) {
  const file = await pickFile('#fileIn');
  if (!file) return;
  try {
    const url = await fileToDataURL(file);
    const img = await loadImage(url);
    const c = imageToCanvas(img, 700);
    const src = c.toDataURL('image/png');
    openWeaponEditor(fc, i, { src, removeBg: !hasTransparency(c), tol: 42, global: false, rot: 0, flip: false });
  } catch (e) { toast('No se pudo leer esa imagen'); }
}
async function openWeaponEditor(fc, i, fresh) {
  const st = Object.assign({ src: null, removeBg: true, tol: 42, global: false, rot: 0, flip: false }, fresh || (fc.weapon.img || {}));
  if (!st.src) return;
  const len = { v: fresh && fresh.len ? fresh.len : fc.weapon.kind === 'image' ? fc.weapon.len : 2.8 }, grip = { v: fresh && fresh.grip != null ? fresh.grip : fc.weapon.kind === 'image' ? fc.weapon.grip : 0.15 };
  const spriteBox = makeCanvas(256, 256), prevBox = makeCanvas(640, 360);
  let sprite = null, tk = 0;
  const avatar = S.assets && S.assets.av[i] ? S.assets.av[i].base.base : buildAvatar(fc.face, fc.color, null);
  const drawPrev = () => {
    const g = spriteBox.getContext('2d');
    g.clearRect(0, 0, 256, 256);
    if (sprite) { const s = Math.min(240 / sprite.width, 240 / sprite.height); g.drawImage(sprite, 128 - sprite.width * s / 2, 128 - sprite.height * s / 2, sprite.width * s, sprite.height * s); }
    const p = prevBox.getContext('2d');
    p.fillStyle = '#edf1f4'; p.fillRect(0, 0, 640, 360);
    const r = 54, cx = 210, cy = 180;
    if (sprite) {
      const L = len.v * r, sc = L / sprite.width;
      p.drawImage(sprite, cx - grip.v * L, cy - sprite.height * sc / 2, L, sprite.height * sc);
    }
    p.drawImage(avatar, cx - r, cy - r, r * 2, r * 2);
    p.beginPath(); p.arc(cx, cy, r - 3, 0, TAU); p.lineWidth = 6; p.strokeStyle = fc.color; p.stroke();
    p.fillStyle = '#6b7280'; p.font = '600 17px ' + FONT; p.textAlign = 'right'; p.fillText('la punta tiene que mirar a la derecha →', 626, 344); p.textAlign = 'left';
  };
  const reprocess = async () => {
    const my = ++tk;
    const c = await processCustomImage(st.src, { removeBg: st.removeBg, tol: st.tol, global: st.global, rot: st.rot, flip: st.flip }).catch(() => null);
    if (my !== tk) return;
    sprite = c; drawPrev(); pos._redraw();
  };
  let rpT = null;
  const soon = () => { clearTimeout(rpT); rpT = setTimeout(reprocess, 120); };
  const rot = rangeField('Girar la imagen', st.rot, () => {}, -180, 180, 1, (v) => v + '°');
  rot.querySelector('input').addEventListener('input', (e) => { st.rot = +e.target.value; soon(); });
  const tol = rangeField('Tolerancia del fondo', st.tol, () => {}, 5, 140, 1, (v) => v);
  tol.querySelector('input').addEventListener('input', (e) => { st.tol = +e.target.value; soon(); });
  const cw = fc.weapon || {};
  const WP = { kind: 'image', len: len.v, grip: grip.v, dist: cw.dist || 0, side: cw.side || 0, thickK: cw.thickK || 1, tilt: cw.tilt || 0, mirror: !!cw.mirror, rev: !!cw.rev };
  const pos = weaponPosPanel(WP, () => sprite && { c: sprite, cy: sprite.height / 2 }, avatar, fc.color, null);
  const body = h('div', null,
    h('p', { class: 'hint' }, 'Quitá el fondo y girá la imagen hasta que la punta del arma apunte ', h('b', null, 'a la derecha →'), '. Abajo la acomodás en la bola y ves el cambio al instante.'),
    h('div', { class: 'row', style: 'justify-content:center' }, h('div', { class: 'thumbs' }, spriteBox)),

    sw('Quitar fondo automático', st.removeBg, (v) => { st.removeBg = v; soon(); }),
    tol,
    sw('Quitar ese color también por dentro', st.global, (v) => { st.global = v; soon(); }),
    rot,
    h('div', { class: 'row' },
      h('button', { class: 'btn sm', onclick: () => { st.rot = ((st.rot - 90 + 540) % 360) - 180; rot.querySelector('input').value = st.rot; rot.querySelector('em').textContent = st.rot + '°'; soon(); } }, '↺ 90°'),
      h('button', { class: 'btn sm', onclick: () => { st.rot = ((st.rot + 90 + 540) % 360) - 180; rot.querySelector('input').value = st.rot; rot.querySelector('em').textContent = st.rot + '°'; soon(); } }, '↻ 90°'),
      h('button', { class: 'btn sm', onclick: () => { st.flip = !st.flip; soon(); } }, '⇅ Voltear')),
    h('div', { class: 'sec-title', style: 'font-size:13px;margin-top:10px' }, 'Posición en la bola (vista en vivo)'),
    pos);
  spriteBox.style.cssText = 'width:128px;height:128px';
  prevBox.style.cssText = 'width:100%;height:100%';
  openModal('Arma con imagen propia', body, [
    h('button', { class: 'btn ghost', onclick: closeModal }, 'Cancelar'),
    h('button', { class: 'btn primary', onclick: () => {
      fc.weapon = Object.assign(mkWeapon('image'), { mode: fc.weapon.kind === 'image' ? fc.weapon.mode : 'spin', damage: fc.weapon.kind === 'image' ? fc.weapon.damage : 7, spin: fc.weapon.spin || 2.4 },
        { len: WP.len, grip: WP.grip, dist: WP.dist, side: WP.side, thickK: WP.thickK, tilt: WP.tilt, mirror: WP.mirror, rev: WP.rev, grow: fc.weapon.grow || 'none', damage: fc.weapon.kind === 'image' ? fc.weapon.damage : WEAPONS.image.damage, mode: fc.weapon.kind === 'image' ? fc.weapon.mode : 'spin', img: { src: st.src, removeBg: st.removeBg, tol: st.tol, global: st.global, rot: st.rot, flip: st.flip } });
      closeModal(); commit(true);
    } }, 'Usar esta arma'),
  ]);
  reprocess();
}

// ---------- bibliotecas (armas e íconos de los paquetes) ----------
function libTile(A, k, sz, onclick, title) {
  const x = k % A.cols, y = Math.floor(k / A.cols);
  return h('button', { class: 'lib-it', title: title || '', onclick,
    style: `background-image:url(${LIB.base + A.file});background-size:${A.cols * sz}px auto;background-position:${4 - x * sz}px ${4 - y * sz}px` });
}
function chipRow(names, on, onPick) {
  const row = h('div', { class: 'chips' });
  names.forEach((n, k) => row.append(h('button', { class: k === on ? 'on' : '', onclick: () => { row.querySelectorAll('button').forEach((b, j) => b.classList.toggle('on', j === k)); onPick(k); } }, n)));
  return row;
}
async function useLibWeapon(fc, i, atlas, k) {
  const M = LIB.man.weapons, A = M[atlas];
  await LIB.img(A.file).p;
  const cnv = LIB.crop(A.file, A.cell, A.cols, k);
  if (!cnv) { toast('No se pudo cargar la biblioteca'); return; }
  openWeaponEditor(fc, i, { src: pixelWeaponURL(cnv, true), removeBg: false, tol: 42, global: false, rot: 0, flip: false, len: 3.2, grip: 0.12 });
}
function randomLibWeapon(fc, i) {
  const M = LIB.man && LIB.man.weapons; if (!M) return;
  const c = M.cats[Math.floor(Math.random() * 7)];
  useLibWeapon(fc, i, c.atlas, c.start + Math.floor(Math.random() * c.count));
}
function openWeaponLibrary(fc, i) {
  const M = LIB.man && LIB.man.weapons;
  if (!M) { toast('No se encontró la biblioteca de armas'); return; }
  let cat = 0, shown = 160;
  const grid = h('div', { class: 'lib-grid' }), more = h('button', { class: 'btn sm', onclick: () => { shown += 200; fill(); } }, 'Ver más');
  const fill = () => {
    grid.innerHTML = '';
    const c = M.cats[cat], A = M[c.atlas], sz = A.cell === 16 ? 44 : 44;
    for (let k = c.start; k < c.start + Math.min(c.count, shown); k++) grid.append(libTile(A, k, sz, () => useLibWeapon(fc, i, c.atlas, k)));
    more.classList.toggle('hidden', shown >= c.count);
    grid.scrollTop = 0;
  };
  fill();
  openModal('Biblioteca de armas', h('div', null,
    h('p', { class: 'hint' }, 'Tocá un arma: se pone de punta hacia la derecha y la ajustás antes de usarla. ', h('b', null, M.cats.reduce((a, c) => a + c.count, 0) + ' armas y objetos'), ' de los paquetes que subiste.'),
    chipRow(M.cats.map((c) => c.name), 0, (k) => { cat = k; shown = 160; fill(); }), grid, h('div', { class: 'row', style: 'justify-content:center;margin-top:8px' }, more)),
    [h('button', { class: 'btn ghost', onclick: closeModal }, 'Cerrar')]);
}
function openBulletLibrary(ab) {
  const B = LIB.man.bullets, TA = { file: B.thumbs, cols: B.tcols };
  let shown = 240;
  const grid = h('div', { class: 'lib-grid' }), more = h('button', { class: 'btn sm', onclick: () => { shown += 320; fill(); } }, 'Ver más');
  const fill = () => {
    grid.innerHTML = '';
    for (let k = 0; k < Math.min(B.n, shown); k++) grid.append(libTile(TA, k, 44, () => { ab.bullet = k; closeModal(); commit(true); toast('Bala puesta'); }));
    more.classList.toggle('hidden', shown >= B.n);
  };
  fill();
  openModal('Balas pixel', h('div', null,
    h('p', { class: 'hint' }, 'Cada bala es una animación de 8 cuadros que gira hacia donde va. Vienen del paquete de 500 balas (', h('b', null, B.n + ' variantes'), ').'),
    grid, h('div', { class: 'row', style: 'justify-content:center;margin-top:8px' }, more)),
    [h('button', { class: 'btn ghost', onclick: closeModal }, 'Cerrar')]);
}
// búsqueda en español → nombres en inglés de game-icons
const ICON_SYN = {
  fuego: 'fire flame burn torch', llama: 'flame fire', hielo: 'ice frost snow freez crystal', nieve: 'snow', rayo: 'lightning bolt thunder electric', trueno: 'thunder lightning',
  agua: 'water wave drop splash', ola: 'wave', veneno: 'poison toxic venom', espada: 'sword blade', hacha: 'axe', arco: 'bow', flecha: 'arrow', lanza: 'spear lance trident',
  escudo: 'shield', curar: 'heal health heart potion', cura: 'heal health', vida: 'heart health life', explosion: 'explosion bomb blast', bomba: 'bomb',
  viento: 'wind tornado whirl', tornado: 'tornado whirlwind', oscuro: 'dark shadow skull death', muerte: 'death skull grim', luz: 'light sun star shine', sol: 'sun', estrella: 'star',
  tierra: 'earth rock stone', roca: 'rock stone boulder', dragon: 'dragon', magia: 'magic spell wand', hechizo: 'spell magic', varita: 'wand', velocidad: 'speed run wing fast', correr: 'run',
  tiempo: 'time clock hourglass', agujero: 'hole portal vortex', portal: 'portal', puno: 'fist punch', golpe: 'punch hit', ojo: 'eye', calavera: 'skull', fantasma: 'ghost', planta: 'plant vine leaf',
  meteoro: 'meteor comet', cometa: 'comet', laser: 'laser beam ray', energia: 'energy power', clon: 'clone duplic', sangre: 'blood', robar: 'drain vampire', vampiro: 'vampire bat',
  zona: 'circle aura', aura: 'aura', ninja: 'ninja shuriken', disparo: 'shot bullet gun', pistola: 'pistol gun', martillo: 'hammer', guadana: 'scythe', corona: 'crown', mano: 'hand',
};
const ICON_FOR_TYPE = { dash: 'dash', beam: 'laser', projectiles: 'fireball', arrows: 'arrow', slash: 'slash', spin: 'spin', shockwave: 'shock', meteor: 'meteor', shield: 'shield', heal: 'heal',
  blink: 'teleport', lightning: 'lightning', freeze: 'ice', cone: 'fire', sniper: 'crosshair', orbit: 'orbit', drain: 'vampire', clones: 'clone', zone: 'circle', tornado: 'tornado', blackhole: 'vortex', dragon: 'dragon',
  shuriken: 'shuriken', poison: 'poison', swordrain: 'sword', holy: 'holy', boomerang: 'boomerang', hook: 'hook', mines: 'mine', timestop: 'time', ricochet: 'laser', swap: 'swap', bubble: 'bubble', giant: 'giant',
  homing: 'sprint', spindash: 'spin', loop: 'rotation', rush: 'lightning', whirl: 'whirlwind', airkicks: 'kick', boltgun: 'lightning', mimic: 'chest', gravity: 'falling', throwweapon: 'thrown', crazy: 'bouncing', spikewalls: 'spike', shrink: 'ray', stickybomb: 'bomb' };
function searchIcons(q) {
  const G = LIB.man.gi, norm = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length) return G.names.map((n, k) => k);
  const terms = words.map((w) => [w, ...(ICON_SYN[w] || '').split(' ').filter(Boolean)]);
  const out = [];
  G.names.forEach((n, k) => { if (terms.every((ts) => ts.some((t) => n.includes(t)))) out.push(k); });
  return out;
}
async function useIcon(fc, ab, src, k) {
  const M = LIB.man, color = ab.color || fc.color;
  let url = null;
  if (src === 'gi') { await LIB.img(M.gi.file).p; const c = LIB.crop(M.gi.file, M.gi.cell, M.gi.cols, k); if (c) url = glyphIconURL(c, color); }
  else { const A = src === 'raven' ? M.raven : src === 'verarc' ? M.verarc : M.weapons.i; await LIB.img(A.file).p; const c = LIB.crop(A.file, A.cell, A.cols, k); if (c) url = pixelIconURL(c); }
  if (!url) { toast('No se pudo cargar el ícono'); return; }
  ab.icon = url; closeModal(); commit(true); toast('Ícono puesto');
}
function openIconLibrary(fc, ab) {
  const M = LIB.man;
  if (!M || !M.gi) { toast('No se encontró la biblioteca de íconos'); return; }
  const tabs = [['gi', 'Siluetas (' + M.gi.names.length + ')'], ['raven', 'Pixel fantasía (' + M.raven.n + ')'], ['verarc', 'Pixel habilidades (' + M.verarc.n + ')'], ['items', 'Objetos pixel (' + M.weapons.i.n + ')']];
  let src = 'gi', shown = 200, list = [];
  const grid = h('div', { class: 'lib-grid' }), more = h('button', { class: 'btn sm', onclick: () => { shown += 300; fill(); } }, 'Ver más');
  const q = h('input', { class: 'inp', type: 'search', placeholder: 'Buscar: fuego, hielo, rayo, espada, dragón…', value: ICON_FOR_TYPE[ab.type] || '' });
  const qWrap = h('div', { style: 'margin:6px 0' }, q);
  const fill = () => {
    grid.innerHTML = '';
    if (src === 'gi') list = searchIcons(q.value);
    else { const n = src === 'raven' ? M.raven.n : src === 'verarc' ? M.verarc.n : M.weapons.i.n; list = Array.from({ length: n }, (_, k) => k); }
    const A = src === 'gi' ? M.gi : src === 'raven' ? M.raven : src === 'verarc' ? M.verarc : M.weapons.i;
    for (const k of list.slice(0, shown)) grid.append(libTile(A, k, 44, () => useIcon(fc, ab, src, k), src === 'gi' ? M.gi.names[k].replace(/-/g, ' ') : src === 'verarc' ? M.verarc.names[k] : ''));
    if (!list.length) grid.append(h('p', { class: 'small', style: 'grid-column:1/-1' }, 'No encontré nada con eso. Probá otra palabra (en español o en inglés).'));
    more.classList.toggle('hidden', shown >= list.length);
    grid.classList.toggle('mask', src === 'gi');
  };
  let qt = null;
  q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => { shown = 200; fill(); }, 180); });
  fill();
  openModal('Biblioteca de íconos', h('div', null,
    h('p', { class: 'hint' }, 'El ícono sale abajo, en la fila de habilidades del video. Las siluetas se pintan del color de la habilidad.'),
    chipRow(tabs.map((t) => t[1]), 0, (k) => { src = tabs[k][0]; shown = 200; qWrap.classList.toggle('hidden', src !== 'gi'); fill(); }), qWrap, grid,
    h('div', { class: 'row', style: 'justify-content:center;margin-top:8px' }, more)),
    [h('button', { class: 'btn ghost', onclick: closeModal }, 'Cerrar')]);
}

// ---------- fight tab ----------
function renderFightTab() {
  const root = $('#tab-fight'), st = S.cfg.settings;
  root.innerHTML = '';
  const up = () => commit(false);
  const seedIn = h('input', { class: 'inp', type: 'text', value: String(S.seed), inputMode: 'numeric', maxLength: 12 });
  root.append(h('p', { class: 'hint' }, 'Cada pelea sale de una ', h('b', null, 'semilla'), '. La misma semilla con los mismos peleadores repite exactamente la misma pelea (así el video sale igual a lo que viste).'));
  root.append(field('Semilla de esta pelea', h('div', { class: 'row', style: 'flex-wrap:nowrap' }, seedIn,
    h('button', { class: 'btn sm', onclick: () => { const v = seedIn.value.trim(); if (!v) return; S.seed = /^\d+$/.test(v) ? (+v >>> 0) : hashStr(v); restartPreview(false); toast('Semilla puesta'); } }, 'Usar'),
    h('button', { class: 'btn sm ghost', title: 'Semilla al azar', onclick: () => { newSeed(); seedIn.value = S.seed; restartPreview(false); } }, ico('dice', 16)))));
  S._seedIn = seedIn;
  root.append(h('div', { class: 'sec-title' }, 'Inicio y final'));
  root.append(sw('Cuenta regresiva 3, 2, 1', st.countdown, (v) => { st.countdown = v; up(); }));
  root.append(h('div', { class: 'grid2' },
    field('Texto al empezar', textIn(st.fightText, (v) => { st.fightText = v; up(); }, 'FIGHT', 16)),
    field('Texto del ganador', textIn(st.winText, (v) => { st.winText = v; up(); }, '{name} WIN!', 30))));
  root.append(h('p', { class: 'small', style: 'margin:0 2px' }, '{name} se cambia por el nombre del ganador.'));
  root.append(h('div', { class: 'sec-title' }, 'Reglas'));
  root.append(sw('Corazones de vida en la arena', st.pickups, (v) => { st.pickups = v; up(); }));
  root.append(h('div', { class: 'grid2' },
    field('Aparece cada (s)', numIn(st.pickupEvery, (v) => { st.pickupEvery = v; up(); }, 4, 120, 1)),
    field('Vida que cura', numIn(st.pickupHeal, (v) => { st.pickupHeal = v; up(); }, 1, 9999, 5))));
  root.append(field('Muerte súbita a los (s) — 0 = nunca', numIn(st.suddenDeath, (v) => { st.suddenDeath = v; up(); }, 0, 600, 5)));
  root.append(h('div', { class: 'sec-title' }, 'Estilo'));
  root.append(field('Arena', selIn(ARENAS, st.arena || 'clasica', (v) => { st.arena = v; up(); S.needDraw = true; })));
  root.append(field('Qué tan seguido salen las ultis', selIn({ pocas: 'Pocas (más justo, peleas largas)', normal: 'Normal (cada ~30 s)', muchas: 'Muchas (caos total)' }, st.ultRate || 'normal', (v) => { st.ultRate = v; up(); })));
  root.append(field('Barra de vida', selIn({ clasica: 'Clásica (lisa)', pixel: 'Pixel art (paquete Pixel UI)' }, st.hud || 'clasica', (v) => { st.hud = v; up(); S.needDraw = true; })));
  root.append(h('div', { class: 'grid2' },
    field('Tema', selIn({ light: 'Claro (como los videos)', dark: 'Oscuro' }, st.theme, (v) => { st.theme = v; up(); })),
    field('Forma de los íconos', selIn({ auto: 'Automático', square: 'Cuadrados', circle: 'Círculos' }, st.iconShape, (v) => { st.iconShape = v; up(); }))));
  root.append(field('Marca de agua (abajo)', textIn(st.watermark, (v) => { st.watermark = v; up(); }, 'CREATED BY …', 40)));
  root.append(sw('Números de daño flotando', st.damageNumbers, (v) => { st.damageNumbers = v; up(); }));
  root.append(sw('Vibración de pantalla en golpes fuertes', st.shake, (v) => { st.shake = v; up(); }));
  root.append(sw('Pausita al pegar (hit-stop)', st.hitStop, (v) => { st.hitStop = v; up(); }));
  root.append(sw('Cartel con el nombre de las definitivas', st.ultBanner, (v) => { st.ultBanner = v; up(); }));
  root.append(h('div', { class: 'sec-title' }, 'Efectos visuales'));
  const glOk = PostFX.supported();
  root.append(sw('Efectos WebGL: brillo, ondas de choque y zoom', glOk && st.webgl !== false, async (v) => { st.webgl = v; saveSoon(); await setupFX(); renderFightTab(); if (v && !S.fx) toast('Tu navegador no pudo activar WebGL'); }));
  if (!glOk) root.append(h('p', { class: 'small', style: 'margin:0 2px 6px' }, 'Este navegador no tiene WebGL: se usa el modo simple (igual se ve bien).'));
  if (glOk && st.webgl !== false) {
    root.append(rangeField('Intensidad del brillo', st.bloomAmt, (v) => { st.bloomAmt = v; st.bloom = v > 0.01; saveSoon(); S.needDraw = true; }, 0, 1.6, 0.05, (v) => (v < 0.01 ? 'apagado' : Math.round(v * 100) + '%')));
    root.append(sw('Ondas de choque, zoom y RGB en golpes fuertes', st.screenFx, (v) => { st.screenFx = v; up(); }));
  }
  root.append(sw('Las bolas se aplastan al chocar', st.squash, (v) => { st.squash = v; up(); }));
  root.append(sw('Ultis épicas: foco, líneas de velocidad y aura', st.ultFx, (v) => { st.ultFx = v; up(); }));
  root.append(sw('Efectos animados pixel art (golpes, explosiones, K.O.)', st.pixelFx, (v) => { st.pixelFx = v; up(); }));
  root.append(h('div', { class: 'sec-title' }, 'Guardar'));
  root.append(h('p', { class: 'hint' }, cloudOn() ? 'Los peleadores que guardás con ⭐ quedan en tu cuenta de Claude: los ves en cualquier dispositivo. La arena actual se guarda en este navegador; para pasarla a otro lado usá un archivo.' : 'Los peleadores que guardás con ⭐ y la arena se guardan en este navegador. Para pasarlos a otro dispositivo, usá un archivo.'));
  root.append(h('div', { class: 'row' },
    h('button', { class: 'btn sm', onclick: () => downloadBlob(JSON.stringify(Object.assign({}, S.cfg, { myFighters: listSaved().map((t) => t.fc) })), 'peleadores.json') }, ico('save', 16), 'Guardar todo en un archivo'),
    h('button', { class: 'btn sm', onclick: async () => { const f = await pickFile('#jsonIn'); if (!f) return; await importFile(f); } }, ico('folder', 16), 'Abrir archivo'),
    h('button', { class: 'btn sm ghost danger', onclick: async () => { if (!(await askConfirm('Se borran todos tus peleadores y ajustes, y vuelve lo de ejemplo.', 'Restablecer', true))) return; S.cfg = defaultConfig(); commit(true); renderFightTab(); renderVideoTab(); } }, 'Restablecer')));
}
// Inside Claude the page can't start downloads itself: it asks the viewer through
// the "downloads" capability. Opened as a normal file, a plain link is used.
S.dl = undefined;
function getDownloads() {
  if (S.dl !== undefined) return Promise.resolve(S.dl);
  const c = window.claude;
  if (!c || typeof c.use !== 'function') { S.dl = null; return Promise.resolve(null); }
  return Promise.race([c.use('downloads').catch(() => null), sleep(8000).then(() => null)]).then((ns) => (S.dl = ns || null));
}
async function downloadBlob(data, name) {
  const inClaude = !!(window.claude && typeof window.claude.use === 'function');
  if (inClaude) {
    const dl = await getDownloads();
    if (dl) {
      try { await dl.save({ filename: name, data }); toast('Guardado: ' + name); return true; }
      catch (e) {
        const code = e && e.code;
        if (code === 'declined') toast('Descarga cancelada');
        else if (code === 'rate_limited') toast('Esperá un momento y probá otra vez');
        else if (code === 'host_unavailable') toast('Esta app no puede guardar archivos: abrí la página en el navegador o en la compu', 4500);
        else toast('No se pudo descargar aquí (' + (code || 'error') + ')', 3500);
        return false;
      }
    }
    toast('Aquí no se puede descargar: abrí la página en el navegador', 4000);
    return false;
  }
  const blob = data instanceof Blob ? data : new Blob([data], { type: name.endsWith('.json') ? 'application/json' : 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = h('a', { href: url, download: name, style: 'display:none' });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

// ---------- video tab ----------
function renderVideoTab() {
  const root = $('#tab-video'), st = S.cfg.settings;
  root.innerHTML = '';
  const up = () => commit(false);
  root.append(h('p', { class: 'hint' }, 'El video se arma ', h('b', null, 'cuadro por cuadro'), ' en vertical (9:16), así sale fluido aunque el dispositivo sea lento. Graba exactamente la pelea que estás viendo (misma semilla).'));
  root.append(h('div', { class: 'grid2' },
    field('Calidad', selIn({ 1080: '1080 × 1920 (recomendado)', 720: '720 × 1280 (más rápido)' }, st.quality, (v) => { st.quality = v; saveSoon(); })),
    field('Cuadros por segundo', selIn({ 60: '60 fps (más fluido)', 30: '30 fps (más rápido)' }, st.fps, (v) => { st.fps = +v; saveSoon(); }))));
  root.append(h('div', { class: 'sec-title' }, 'Música'));
  const musicName = h('span', { class: 'small' }, LiveAudio.musicName ? '♪ ' + LiveAudio.musicName : 'Sin canción');
  root.append(h('div', { class: 'row' },
    h('button', { class: 'btn sm', onclick: async () => {
      const f = await pickFile('#musicIn'); if (!f) return;
      try { toast('Cargando canción…'); await LiveAudio.loadMusic(await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '')); renderVideoTab(); toast('Canción lista'); }
      catch (e) { toast('No se pudo leer ese audio'); }
    } }, ico('music', 16), 'Subir canción'),
    LiveAudio.musicBuffer ? h('button', { class: 'btn sm ghost', onclick: () => { LiveAudio.clearMusic(); renderVideoTab(); } }, 'Quitar') : null, musicName));
  root.append(h('p', { class: 'small', style: 'margin:6px 2px' }, 'La canción no se guarda: si recargás la página hay que subirla otra vez.'));
  root.append(h('div', { class: 'grid2' },
    rangeField('Volumen música', st.musicVol, (v) => { st.musicVol = v; LiveAudio.setVolumes(st.sfxVol, v); saveSoon(); }, 0, 1, 0.05, (v) => Math.round(v * 100) + '%'),
    field('Empieza en el segundo', numIn(st.musicStart, (v) => { st.musicStart = v; saveSoon(); }, 0, 3600, 1))));
  root.append(h('div', { class: 'sec-title' }, 'Efectos de sonido'));
  root.append(sw('Golpes, rayos, explosiones…', st.sfx, (v) => { st.sfx = v; saveSoon(); }));
  root.append(rangeField('Volumen efectos', st.sfxVol, (v) => { st.sfxVol = v; LiveAudio.setVolumes(v, st.musicVol); saveSoon(); }, 0, 1, 0.05, (v) => Math.round(v * 100) + '%'));
  root.append(h('button', { class: 'btn accent', style: 'width:100%;margin-top:14px;padding:13px', onclick: () => startExport() }, ico('download', 18), 'Exportar video MP4'));
  const ok = typeof VideoEncoder !== 'undefined';
  root.append(h('p', { class: 'small', style: 'margin:8px 2px' }, ok ? 'Tu navegador puede exportar MP4 directo.' : 'Tu navegador no tiene el exportador rápido; se grabará en tiempo real (dejá la página abierta hasta que termine).'));
  root.append(h('div', { class: 'sec-title' }, 'Créditos de las imágenes'));
  root.append(h('p', { class: 'small', style: 'margin:0 2px' }, 'Íconos de siluetas: game-icons.net (CC BY 3.0) — Lorc, Delapouite y más autores. Íconos pixel: Raven Fantasy Icons (Clockwork Raven Studios) y VerArc Stash. Armas, objetos, efectos (incluye Pixel Holy Spell Effect, RPG Effect, 500 Bullets) y barras de vida (Pixel UI pack): paquetes gratis de itch.io. Si subís videos con estos íconos, poné en la descripción: “Icons by game-icons.net (CC BY 3.0)”.'));
}
