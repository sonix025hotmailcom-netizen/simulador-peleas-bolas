// ===================== Mis peleadores: guardar en la cuenta de Claude, en el navegador o en archivo =====================
// ---------- mis peleadores guardados (plantillas propias) ----------
// Se guardan en la cuenta de Claude de quien usa la página (db privado: nadie más los ve)
// y además en este navegador como respaldo. Si la cuenta no está disponible, solo en el navegador.
const MYTPL_KEY = 'kbs.mytpl.v1', MIGRATED_KEY = 'kbs.mytpl.cloud';
function myTemplates() { try { const a = JSON.parse(safeLS(MYTPL_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function saveMyTemplates(a) { return safeLS(MYTPL_KEY, JSON.stringify(a)); }
const Cloud = { db: null, uid: null, col: null, list: null, status: 'off' };
async function cloudInit() {
  try {
    const c = window.claude; if (!c || typeof c.use !== 'function') return;
    const [db, user] = await Promise.all([c.use('db').catch(() => null), c.use('user').catch(() => null)]);
    if (!db || !user) return;
    const uid = await user.id(); if (!uid) return;
    Cloud.db = db; Cloud.uid = uid; Cloud.status = 'loading';
    Cloud.col = db.doc('data/users/' + uid + '/profile').collection('fighters');
    const timer = setTimeout(() => { if (Cloud.status === 'loading') Cloud.status = 'slow'; }, 10000);
    Cloud.col.onSnapshot((snap) => {
      Cloud.list = snap.docs.filter((d) => d.exists && d.data().fighter).map((d) => ({ docId: d.id, fc: d.data().fighter, savedAt: +d.data().savedAt || 0 })).sort((a, b) => b.savedAt - a.savedAt);
      savedChanged();
      if (!snap.metadata.fromCache) { clearTimeout(timer); if (Cloud.status !== 'ready') { Cloud.status = 'ready'; migrateLocalToCloud(); } }
    }, () => { clearTimeout(timer); Cloud.status = 'error'; });
  } catch (e) { Cloud.status = 'off'; }
}
function cloudOn() { return !!Cloud.col && (Cloud.status === 'ready' || (Cloud.list && Cloud.status !== 'error')); }
// lo que estaba solo en este navegador se sube una vez a la cuenta
async function migrateLocalToCloud() {
  if (safeLS(MIGRATED_KEY) === '1') return;
  const local = myTemplates(), have = new Set((Cloud.list || []).map((x) => x.fc.name));
  let n = 0;
  for (const t of local.slice().reverse()) {
    if (have.has(t.name)) continue;
    try { await cloudWrite(null, t); n++; } catch (e) { return; }
  }
  safeLS(MIGRATED_KEY, '1');
  if (n) toast(n === 1 ? t0(local) + ' ahora está guardado en tu cuenta ☁️' : n + ' peleadores ahora están guardados en tu cuenta ☁️', 3500);
  function t0(l) { return (l[0] && l[0].name) || 'Tu peleador'; }
}
// las fotos se achican hasta que el peleador entre en un documento (máx. 256 KB)
async function reencode(url, maxSide) {
  try {
    const img = await loadImage(url), c = imageToCanvas(img, maxSide), tr = hasTransparency(c);
    const w = c.toDataURL('image/webp', 0.85);
    return w.startsWith('data:image/webp') ? w : c.toDataURL(tr ? 'image/png' : 'image/jpeg', 0.85);
  } catch (e) { return url; }
}
async function fitFighter(fc) {
  const out = deepClone(fc), LIM = 240000;
  const slots = [[out, 'face', 'image'], [out, 'passive', 'face', 'image'], [out, 'weapon', 'img', 'src']];
  const get = (p) => p.slice(0, -1).reduce((o, k) => (o ? o[k] : null), p[0] === out ? out : null);
  for (const side of [640, 480, 360, 256, 180, 128]) {
    if (JSON.stringify(out).length < LIM) return out;
    for (const [, ...path] of slots) {
      const holder = path.slice(0, -1).reduce((o, k) => (o ? o[k] : null), out), key = path[path.length - 1];
      if (holder && typeof holder[key] === 'string' && holder[key].startsWith('data:image')) holder[key] = await reencode(holder[key], side);
    }
  }
  return JSON.stringify(out).length < LIM ? out : null;
}
async function cloudWrite(docId, fc) {
  const fit = await fitFighter(fc);
  if (!fit) throw { code: 'too_big' };
  const id = docId || ('f' + Date.now().toString(36) + uid());
  await Cloud.col.doc(id).set({ fighter: fit, name: String(fit.name || ''), savedAt: Date.now() });
}
function listSaved() {
  if (cloudOn()) return (Cloud.list || []).map((x) => ({ fc: x.fc, docId: x.docId, where: 'cloud' }));
  return myTemplates().map((fc) => ({ fc, where: 'local' }));
}
async function saveFighterAsTemplate(fc) {
  const copy = deepClone(fc), list = listSaved(), same = list.find((t) => t.fc.name === copy.name);
  if (same && !(await askConfirm('Ya tenés guardado a ' + copy.name + '. ¿Lo reemplazo con esta versión?', 'Reemplazar'))) return;
  // respaldo en el navegador (si hay espacio)
  const L = myTemplates(), k = L.findIndex((t) => t.name === copy.name);
  if (k >= 0) L[k] = copy; else L.unshift(copy);
  if (L.length > 40) L.length = 40;
  const localOk = saveMyTemplates(L);
  if (cloudOn()) {
    try { toast('Guardando en tu cuenta…'); await cloudWrite(same && same.docId, copy); toast('Guardado en tu cuenta ☁️ (lo ves en cualquier dispositivo)', 3200); return; }
    catch (e) {
      if (e && e.code === 'too_big') toast('La foto es demasiado pesada para guardarla en la cuenta. Probá con una imagen más chica.', 4000);
      else if (e && e.code === 'quota_exceeded') toast('Se llenó el espacio de tu cuenta: borrá algún peleador guardado.', 4000);
      else toast(localOk ? 'No se pudo guardar en la cuenta; quedó guardado en este navegador' : 'No se pudo guardar', 3500);
      return;
    }
  }
  savedChanged();
  toast(localOk ? 'Guardado en este navegador ⭐ (abrí la página dentro de Claude para guardarlo en tu cuenta)' : 'No hay espacio: usá una imagen más chica.', 3500);
}
async function deleteSaved(item) {
  const L = myTemplates().filter((t) => t.name !== item.fc.name); saveMyTemplates(L);
  S.cfg.fighters.forEach((f) => { if ((f.keepName || f.name) === item.fc.name) { f.keep = false; delete f.keepName; } });
  if (item.where === 'cloud' && item.docId) { try { await Cloud.col.doc(item.docId).delete(); } catch (e) { toast('No se pudo borrar de la cuenta'); } }
}
function fighterFromSaved(t) {
  const fc = normalizeConfig({ fighters: [deepClone(t)], settings: {} }).fighters[0];
  fc.id = uid(); fc.abilities.forEach((a) => (a.id = uid()));
  fc.keep = true; fc.keepName = fc.name; // queda ligado: lo que le cambies se guarda solo
  return fc;
}
function fileName(n) { return (String(n || 'peleador').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9 _.-]/g, '').trim() || 'peleador').slice(0, 40); }
function downloadFighter(fc) { downloadBlob(JSON.stringify({ kbsFighter: fc, v: 1 }), fileName(fc.name) + '.peleador.json'); }
// abre un archivo: un peleador suelto o todo (arena + mis peleadores)
async function importFile(f) {
  let data; try { data = JSON.parse(await f.text()); } catch (e) { toast('Ese archivo no es válido'); return; }
  if (data && data.kbsFighter) {
    const fc = fighterFromSaved(data.kbsFighter);
    if (S.cfg.fighters.length < 8) { S.cfg.fighters.push(fc); S.open = { [fc.id]: true }; commit(true); }
    keepSync(true);
    toast(fc.name + ' entró a la arena y quedó en Mis peleadores');
    return;
  }
  if (!data || !Array.isArray(data.fighters)) { toast('Ese archivo no es válido'); return; }
  S.cfg = normalizeConfig(data); commit(true); renderFightTab(); renderVideoTab();
  const mine = Array.isArray(data.myFighters) ? data.myFighters : [], have = new Set(listSaved().map((t) => t.fc.name));
  let n = 0;
  for (const t of mine) {
    if (have.has(t.name)) continue;
    const L = myTemplates(); L.push(t); saveMyTemplates(L);
    if (cloudOn()) { try { await cloudWrite(null, t); } catch (e) {} }
    n++;
  }
  toast('Peleadores cargados' + (n ? ' (+' + n + ' en Mis peleadores)' : ''));
}

// ---------- sección "Mis peleadores guardados" en la pestaña Peleadores ----------
let _savedSig = '';
function savedChanged() {
  const sig = listSaved().map((t) => (t.docId || '') + t.fc.name).join('|') + cloudOn();
  if (sig === _savedSig) return;
  _savedSig = sig;
  const ae = document.activeElement;
  if (ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return; // no interrumpir si está escribiendo
  try { if (document.querySelector('#tab-fighters .saved-sec')) renderFightersTab(); } catch (e) {}
}
function renderSavedSection() {
  const list = listSaved(), inCloud = cloudOn();
  _savedSig = list.map((t) => (t.docId || '') + t.fc.name).join('|') + inCloud;
  const open = S.savedOpen !== false;
  const sec = h('div', { class: 'saved-sec' });
  sec.append(h('button', { class: 'saved-head', onclick: () => { S.savedOpen = !open; renderFightersTab(); } },
    ico('star', 18), h('b', null, 'Mis peleadores guardados (' + list.length + ')'),
    h('span', { class: 'tpl-where' }, inCloud ? '☁️ en tu cuenta' : 'en este navegador'), h('span', { class: 'chev' + (open ? ' up' : '') }, ico('chev', 16))));
  if (!open) return sec;
  sec.append(h('p', { class: 'hint', style: 'margin:4px 2px 8px' }, 'Se guardan solos: cualquier peleador que edités (nombre, foto, habilidades…) queda acá con tus cambios, y aparece primero en “Agregar peleador”.'));
  if (!list.length) sec.append(h('p', { class: 'small', style: 'margin:0 2px 8px;opacity:.8' }, 'Todavía no guardaste ninguno.'));
  list.forEach((item) => {
    const t = item.fc;
    const av = savedThumb(t);
    const kit = (t.abilities || []).map((a) => (ABILITY_TYPES[a.type] || {}).label).filter(Boolean).slice(0, 4).join(' · ');
    sec.append(h('div', { class: 'saved-row' },
      av,
      h('div', { class: 'nm' }, h('b', null, t.name), h('span', null, kit || 'Sin habilidades')),
      h('button', { class: 'btn icon sm', title: 'Agregar a la arena', disabled: S.cfg.fighters.length >= 8, onclick: () => { const fc = fighterFromSaved(t); S.cfg.fighters.push(fc); S.open = { [fc.id]: true }; S.justOpened = fc.id; commit(true); toast(t.name + ' entró a la arena'); } }, ico('plus', 16)),
      h('button', { class: 'btn icon sm ghost', title: 'Descargar como archivo', onclick: () => downloadFighter(t) }, ico('download', 16)),
      h('button', { class: 'btn icon sm ghost danger', title: 'Borrar', onclick: async () => { if (!(await askConfirm('Se borra a ' + t.name + ' de Mis peleadores' + (item.where === 'cloud' ? ' (de tu cuenta, en todos tus dispositivos)' : '') + '. Los que están en la arena no se tocan.', 'Borrar', true))) return; await deleteSaved(item); if (item.where !== 'cloud') renderFightersTab(); } }, ico('trash', 16))));
  });
  sec.append(h('div', { class: 'row', style: 'margin-top:6px' }, h('button', { class: 'btn sm ghost', onclick: async () => { const f = await pickFile('#jsonIn'); if (!f) return; await importFile(f); } }, ico('folder', 16), 'Abrir peleador de un archivo')));
  return sec;
}

// miniatura con la foto real del peleador guardado (o su emblema si no tiene foto)
function savedThumb(t) {
  const f = t.face || {};
  if (f.mode === 'image' && f.image) { const im = h('img', { class: 'saved-av', alt: '' }); im.src = f.image; im.style.borderColor = t.color || '#888'; return im; }
  try { return canvasThumb(buildAvatar(mkFace(f), t.color, null), 18, true); } catch (e) { return h('div'); }
}

// ---------- guardado automático ----------
// Todo peleador que editás (o que vino de Mis peleadores) queda guardado solo en Mis peleadores,
// y cada cambio que le hagás se actualiza ahí sin tocar ningún botón.
const _keepSig = {};
function plainFighter(f) { const c = deepClone(f); delete c.keep; delete c.keepName; return c; }
function keepSync(force) {
  const L = myTemplates(); let ch = false;
  for (const f of S.cfg.fighters) {
    const copy = plainFighter(f); delete copy.id; delete copy.team;
    const sig = JSON.stringify(copy), prev = _keepSig[f.id]; _keepSig[f.id] = sig;
    if (prev !== undefined && prev !== sig) f.keep = true; // lo editaste: se guarda
    if (!f.keep) continue;
    if (!force && prev === sig && f.keepName === f.name) continue;
    const save = plainFighter(f), old = f.keepName || f.name;
    let k = L.findIndex((t) => t.name === old); if (k < 0) k = L.findIndex((t) => t.name === f.name);
    if (k >= 0) L[k] = save; else L.unshift(save);
    if (old !== f.name) { const j = L.findIndex((t, i) => i !== k && t.name === f.name); if (j >= 0) L.splice(j, 1); }
    f.keepName = f.name; ch = true;
    if (cloudOn()) { const it = (Cloud.list || []).find((x) => x.fc.name === old || x.fc.name === f.name); cloudWrite(it && it.docId, save).catch(() => {}); }
  }
  if (L.length > 40) L.length = 40;
  if (ch) { saveMyTemplates(L); savedChanged(); }
}

// ---------- subir un personaje al juego (carpeta personajes/ del repo en GitHub) ----------
const GH = { owner: 'sonix025hotmailcom-netizen', repo: 'simulador-peleas-bolas', branch: 'main' };
function ghToken() { try { return localStorage.getItem('kbs.gh.token') || ''; } catch (e) { return ''; } }
function askGhToken() {
  return new Promise((res) => {
    const inp = h('input', { class: 'inp', type: 'password', placeholder: 'github_pat_…', autocomplete: 'off' });
    openModal('Conectar con tu GitHub', h('div', null,
      h('p', { class: 'hint', style: 'font-size:14px' }, 'Esto se hace una sola vez en este navegador. La clave queda guardada solo aquí y sirve únicamente para escribir en el repo del juego.'),
      h('ol', { class: 'hint', style: 'font-size:14px;padding-left:18px;line-height:1.5' },
        h('li', null, 'Abrí ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'github.com/settings/personal-access-tokens/new'), '.'),
        h('li', null, 'Nombre: "peleas de bolas". En Repository access elegí "Only select repositories" → ' + GH.repo + '.'),
        h('li', null, 'En Permissions → Repository permissions → Contents: "Read and write".'),
        h('li', null, 'Tocá Generate token, copiá la clave y pegala aquí:')),
      inp), [
      h('button', { class: 'btn ghost', onclick: () => { closeModal(); res(''); } }, 'Cancelar'),
      h('button', { class: 'btn primary', onclick: () => { const v = inp.value.trim(); closeModal(); if (v) { try { localStorage.setItem('kbs.gh.token', v); } catch (e) {} } res(v); } }, 'Guardar'),
    ]);
  });
}
function b64utf8(str) { const by = new TextEncoder().encode(str); let bin = ''; for (let i = 0; i < by.length; i += 0x8000) bin += String.fromCharCode.apply(null, by.subarray(i, i + 0x8000)); return btoa(bin); }
async function uploadToGame(fc) {
  if (!fc.name || !fc.name.trim()) { toast('Ponele nombre primero'); return; }
  let tok = ghToken() || await askGhToken();
  if (!tok) return;
  const path = 'personajes/' + fileName(fc.name) + '.peleador.json';
  const api = 'https://api.github.com/repos/' + GH.owner + '/' + GH.repo + '/contents/' + path.split('/').map(encodeURIComponent).join('/');
  const hdr = { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' };
  toast('Subiendo a ' + fc.name + ' al juego…');
  try {
    let sha, reemplaza = null;
    const g = await fetch(api + '?ref=' + GH.branch, { headers: hdr });
    if (g.status === 401) { try { localStorage.removeItem('kbs.gh.token'); } catch (e) {} toast('La clave de GitHub no sirve o venció. Probá de nuevo y pegá una nueva.', 4500); return; }
    if (g.ok) { const j = await g.json(); sha = j.sha; try { reemplaza = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\n/g, '')), (c) => c.charCodeAt(0)))).reemplaza || null; } catch (e) {} }
    const doc = { kbsFighter: plainFighter(fc), v: 1 }; delete doc.kbsFighter.id; doc.kbsFighter.team = 0;
    if (reemplaza) doc.reemplaza = reemplaza;
    const r = await fetch(api, { method: 'PUT', headers: hdr, body: JSON.stringify({ message: (sha ? 'Actualizar' : 'Agregar') + ' personaje ' + fc.name, content: b64utf8(JSON.stringify(doc, null, 1)), branch: GH.branch, sha }) });
    if (r.status === 401 || r.status === 403) { try { localStorage.removeItem('kbs.gh.token'); } catch (e) {} toast('GitHub no dejó guardar: revisá que la clave tenga Contents "Read and write" en ' + GH.repo + '.', 5000); return; }
    if (!r.ok) { toast('No se pudo subir (' + r.status + '). Probá de nuevo.', 4000); return; }
    toast('✅ ' + fc.name + ' quedó en el juego. En 1–2 minutos aparece en "Agregar peleador" (recargá la página).', 6000);
  } catch (e) { toast('No hay conexión con GitHub. Probá de nuevo.', 4000); }
}
