'use strict';
/* ============ OPTIONAL GOOGLE DRIVE SYNC (appDataFolder) + CREDITS ============ */
const SY = { tok: null, exp: 0, fileId: null, busy: false, timer: 0, client: null };
const SY_FILE = 'riyaz-trainer.json', SY_SCOPE = 'https://www.googleapis.com/auth/drive.appdata', SY_AUTH_KEY = 'rz_gauth';
try {
  const ga = JSON.parse(localStorage.getItem(SY_AUTH_KEY) || 'null');
  if (ga && ga.tok && ga.exp && Date.now() < ga.exp) { SY.tok = ga.tok; SY.exp = ga.exp; SY.fileId = ga.fileId || null; }
} catch (e) { /* ignore */ }
function sySaveTok() {
  try {
    if (SY.tok && SY.exp) localStorage.setItem(SY_AUTH_KEY, JSON.stringify({ tok: SY.tok, exp: SY.exp, fileId: SY.fileId || null }));
    else localStorage.removeItem(SY_AUTH_KEY);
  } catch (e) { /* ignore */ }
}
const clone = o => JSON.parse(JSON.stringify(o));
function syMsg(t, bad) { const e = $('#syMsg'); if (e) { e.textContent = t; e.className = 'info ' + (bad ? 'bad' : ''); } }
function loadGIS() {
  return new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) return res();
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.onload = () => res();
    s.onerror = () => rej(new Error('Google ki script load nahi hui (internet check karo)')); document.head.appendChild(s);
  });
}
function syConnect() {
  const id = (S.cfg.sync.clientId || window.RIYAZ_GOOGLE_CLIENT_ID || '').trim();
  if (!id) return Promise.reject(new Error('Pehle OAuth Client ID daalo'));
  if (!location.protocol.startsWith('http')) return Promise.reject(new Error('Drive sync sirf online link (https) pe chalta hai, index.html file se nahi'));
  if (!(window.google && google.accounts && google.accounts.oauth2)) return Promise.reject(new Error('Google script abhi load ho rahi hai, 2 sec baad dobara dabao'));
  return new Promise((res, rej) => {
    SY.client = google.accounts.oauth2.initTokenClient({
      client_id: id, scope: SY_SCOPE,
      callback: r => { if (r.error) { rej(new Error(r.error_description || r.error)); return; } SY.tok = r.access_token; SY.exp = Date.now() + ((r.expires_in || 3600) - 60) * 1000; sySaveTok(); S.cfg.sync.consented = true; delete S.cfg.sync.err; save(); res(); },
      error_callback: e => rej(new Error('Google popup: ' + (e.type || 'band ho gaya')))
    });
    SY.client.requestAccessToken({ prompt: S.cfg.sync.consented ? '' : 'consent' });
  });
}
const syOk = () => SY.tok && Date.now() < SY.exp;
async function syEnsure() { if (!syOk()) await syConnect(); }
async function dapi(url, opt) {
  await syEnsure();
  const r = await fetch(url, Object.assign({}, opt, { headers: Object.assign({ Authorization: 'Bearer ' + SY.tok }, opt && opt.headers) }));
  if (r.status === 401) { SY.tok = null; sySaveTok(); }
  if (!r.ok) throw new Error('Drive error ' + r.status + ': ' + (await r.text()).slice(0, 140));
  return r;
}
async function findFile() {
  if (SY.fileId) return SY.fileId;
  const r = await dapi('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id)&q=' + encodeURIComponent("name='" + SY_FILE + "'"));
  const j = await r.json(); SY.fileId = j.files && j.files[0] ? j.files[0].id : null; if (SY.fileId) sySaveTok(); return SY.fileId;
}
async function pullRemote() { const id = await findFile(); if (!id) return null; return await (await dapi('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media')).json(); }
async function pushRemote(obj) {
  const id = await findFile(), body = JSON.stringify(obj);
  if (id) { await dapi('https://www.googleapis.com/upload/drive/v3/files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: body }); return; }
  const bd = 'rz' + uid(), meta = JSON.stringify({ name: SY_FILE, parents: ['appDataFolder'] });
  const mp = '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta + '\r\n--' + bd + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + bd + '--';
  const r = await dapi('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', { method: 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + bd }, body: mp });
  SY.fileId = (await r.json()).id;
}
const payload = o => { const p = clone(o || S); if (p.cfg) { delete p.cfg.sync; delete p.cfg.lf; } return p; };
const txtLen = n => n ? (n.feel || '').length + (n.improve || '').length + (n.next || '').length : 0;
function mergeDay(a, b) {
  Object.keys(b.done || {}).forEach(k => { if (b.done[k]) a.done[k] = true; });
  Object.keys(b.secs || {}).forEach(k => { a.secs[k] = Math.max(a.secs[k] || 0, b.secs[k]); });
  Object.keys(b.ex || {}).forEach(k => { if (b.ex[k]) a.ex[k] = true; });
  Object.keys(b.chk || {}).forEach(k => { a.chk[k] = Object.assign({}, b.chk[k], a.chk[k]); Object.keys(b.chk[k] || {}).forEach(i => { if (b.chk[k][i]) a.chk[k][i] = true; }); });
  Object.keys(b.notes || {}).forEach(k => { if (txtLen(b.notes[k]) > txtLen(a.notes[k])) a.notes[k] = b.notes[k]; });
  if (!a.sovt && b.sovt) a.sovt = b.sovt;
  if (a.sessions || b.sessions) {
    a.sessions = a.sessions || []; const m = {}; a.sessions.forEach(x => { m[x.id] = x; });
    (b.sessions || []).forEach(y => { const x = m[y.id];
      if (!x) { a.sessions.push(y); return; }
      Object.keys(y.secs || {}).forEach(k => { x.secs[k] = Math.max(x.secs[k] || 0, y.secs[k]); });
      Object.keys(y.notes || {}).forEach(k => { if (txtLen(y.notes[k]) > txtLen(x.notes[k])) x.notes[k] = y.notes[k]; });
      if (!x.name && y.name) x.name = y.name; if (y.complete) x.complete = true; });
    a.sessions.sort((p, q) => p.t - q.t); if (!a.cur && a.sessions.length) a.cur = a.sessions[a.sessions.length - 1].id;
    if (typeof sessSync === 'function') { const keep = a.secs; sessSync(a); Object.keys(keep).forEach(k => { a.secs[k] = Math.max(a.secs[k] || 0, keep[k]); }); }
  }
}
function mergeData(L, R) {
  const lNew = (L.updated || 0) >= (R.updated || 0);
  const base = clone(lNew ? L : R), oth = clone(lNew ? R : L);
  base.days = base.days || {}; Object.keys(oth.days || {}).forEach(k => { if (!base.days[k]) base.days[k] = oth.days[k]; else mergeDay(base.days[k], oth.days[k]); });
  base.song = base.song || { cur: null, items: {} }; base.song.items = base.song.items || {};
  Object.keys((oth.song && oth.song.items) || {}).forEach(k => {
    const x = oth.song.items[k], y = base.song.items[k], n = o => o.days.filter(d => d.done).length + o.days.reduce((a, d) => a + (d.note || '').length, 0) / 1000;
    if (!y || n(x) > n(y)) base.song.items[k] = x;
  });
  if (base.alank && oth.alank) { const seen = new Set(base.alank.saved.map(s => JSON.stringify(s))); (oth.alank.saved || []).forEach(s => { if (!seen.has(JSON.stringify(s))) base.alank.saved.push(s); }); }
  if (base.ear && oth.ear) {
    const B = base.ear, O = oth.ear, perSwara = key => { B[key] = B[key] || {}; Object.keys(O[key] || {}).forEach(k => { const x = O[key][k], y = B[key][k]; if (!y || x.t > y.t) B[key][k] = x; }); };
    perSwara('stats'); perSwara('pstats'); perSwara('singBy');   /* every mode keeps its own stats: the side with more answers wins per swara */
    if (O.phr && (!B.phr || O.phr.n > B.phr.n)) B.phr = O.phr;
    if (O.res && (!B.res || O.res.n > B.res.n)) B.res = O.res;
    if (O.sing && (!B.sing || (O.sing.t || 0) > (B.sing.t || 0))) B.sing = O.sing;
    B.findBest = Math.max(B.findBest || 0, O.findBest || 0);
  }
  base.tips = base.tips || {}; Object.keys((oth && oth.tips) || {}).forEach(k => { if (!base.tips[k]) base.tips[k] = oth.tips[k]; else oth.tips[k].forEach(x => { if (!base.tips[k].includes(x)) base.tips[k].push(x); }); });
  base.quick = base.quick || []; { const hv = new Set(base.quick.map(q => q.id)); ((oth && oth.quick) || []).forEach(q => { if (q && !hv.has(q.id)) base.quick.push(q); }); base.quick.sort((a, b) => b.t - a.t); }
  base.tracks = base.tracks || { list: [], cur: 0, loop: 'off', vol: 80, rate: 1 }; { const have = new Set(base.tracks.list.map(t => t.vid)); ((oth.tracks && oth.tracks.list) || []).forEach(t => { if (!have.has(t.vid)) base.tracks.list.push(t); }); }
  base.best = base.best || {}; base.best.breath = Math.max((L.best && L.best.breath) || 0, (R.best && R.best.breath) || 0);
  const m = merge(defaults(), base); m.cfg.sync = clone(L.cfg.sync); m.cfg.lf = clone(L.cfg.lf || defaults().cfg.lf); return m;
}
const sig = o => { const p = clone(o); delete p.updated; if (p.cfg) { delete p.cfg.sync; delete p.cfg.lf; } return JSON.stringify(p); };
function fmtAgo(t) { return t ? new Date(t).toLocaleString('en-IN') : 'never'; }
async function syncNow() {
  const R = await pullRemote();
  if (!R) { S.cfg.sync.last = Date.now(); S.cfg.sync.lastRemote = S.updated || Date.now(); await pushRemote(payload()); save(); return 'Drive me pehli baar upload ho gaya.'; }
  const M = mergeData(S, R), changed = sig(M) !== sig(S);
  M.updated = Date.now(); M.cfg.sync.last = Date.now(); M.cfg.sync.lastRemote = M.updated;
  await pushRemote(payload(M));
  if (changed) { localStorage.setItem(KEY, JSON.stringify(M)); sessionStorage.setItem('rzSyncMsg', 'Sync ho gaya. Dusre device ka data merge ho gaya.'); window.__noUnloadSave = true; location.reload(); return 'reloading'; }
  S.cfg.sync.last = M.cfg.sync.last; S.cfg.sync.lastRemote = M.updated; S.updated = M.updated; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  return 'Sync ho gaya. Sab kuch up to date hai.';
}
async function syncUpload() { await pushRemote(payload()); S.cfg.sync.last = Date.now(); S.cfg.sync.lastRemote = S.updated; save(); return 'Is device ka data Drive pe upload ho gaya (purana overwrite).'; }
async function syncDownload() {
  const R = await pullRemote(); if (!R) throw new Error('Drive me abhi koi data nahi hai');
  const M = merge(defaults(), R); M.cfg.sync = clone(S.cfg.sync); M.cfg.sync.last = Date.now(); M.cfg.sync.lastRemote = R.updated || 0;
  localStorage.setItem(KEY, JSON.stringify(M)); sessionStorage.setItem('rzSyncMsg', 'Drive se data aa gaya.'); window.__noUnloadSave = true; location.reload();
}
/* remember a sync problem (no save() here: that would re-trigger auto sync) and warn once per session */
function syBad(m) {
  S.cfg.sync.err = { t: Date.now(), m: String(m).slice(0, 160) };
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  if (!SY.warned) { SY.warned = 1; toast('\u26A0 Sync is OFF. ' + m + ' Open SETTINGS \u2192 SYNC.'); }
}
function syncAfterSave() {
  if (!S.cfg.sync.auto || SY.busy) return;
  if (!syOk()) { syBad('Google session ended, so auto sync is paused.'); return; }
  clearTimeout(SY.timer);
  SY.timer = setTimeout(async () => {
    if (!syOk() || SY.busy) return; SY.busy = true;
    try {
      const R = await pullRemote();
      if (R && (R.updated || 0) > (S.cfg.sync.lastRemote || 0) && sig(R) !== sig(S)) { toast('Dusre device pe naya data hai. SETTINGS me SYNC NOW dabao.'); }
      else { const t = Date.now(); S.updated = t; await pushRemote(payload()); S.cfg.sync.lastRemote = t; S.cfg.sync.last = t; delete S.cfg.sync.err; localStorage.setItem(KEY, JSON.stringify(S)); const e = $('#syLast'); if (e) e.textContent = fmtAgo(t); }
    } catch (e) { console.warn('auto sync', e); syBad('Auto sync failed: ' + (e.message || e)); }
    SY.busy = false;
  }, 8000);
}
try { const m = sessionStorage.getItem('rzSyncMsg'); if (m) { sessionStorage.removeItem('rzSyncMsg'); setTimeout(() => toast(m), 500); } } catch (e) { /* ignore */ }

const _dataPage = PAGES.data;
PAGES.data = el => {
  const clean = _dataPage(el);
  el.insertAdjacentHTML('afterbegin',
    '<section class="box" id="syncBox"><h3>GOOGLE DRIVE SYNC (optional)</h3>' +
    '<p class="mut">Turn this on if you want the same data on your phone and laptop. Data goes into one small file in your Google Drive\u2019s private "app data" folder (it does not show up among normal Drive files). The app works fully without it too.</p>' +
    '<p class="mut">Sync uses <b>your own</b> free Google project, so nothing is shared with anyone else. Don\u2019t want to set it up? Use EXPORT / IMPORT BACKUP in the box below instead.</p>' +
    '<details><summary class="btn sm">SETUP GUIDE (ek baar, ~5 min)</summary><ol class="steps">' +
    '<li>Open console.cloud.google.com and create a new project.</li>' +
    '<li>APIs &amp; Services → Library: search for "Google Drive API" and Enable it.</li>' +
    '<li>OAuth consent screen (Google Auth Platform) → External → app name "Riyaz Trainer" → add your own email as a Test user.</li>' +
    '<li>Credentials → Create credentials → OAuth client ID → Web application. Under <b>Authorized JavaScript origins</b> add this app\u2019s origin (e.g. <code>https://username.github.io</code>, without any path). Create it and copy the Client ID.</li>' +
    '<li>Paste the Client ID below (or, as a developer, put it once in <code>config.js</code> as <code>RIYAZ_GOOGLE_CLIENT_ID</code>, then every device only needs CONNECT) → CONNECT GOOGLE. Only the "drive.appdata" permission is requested.</li>' +
    '<li>On the other device open the same link, enter the same Client ID and press SYNC NOW.</li>' +
    '</ol><p class="mut">Note: if the consent screen is in "Testing" mode Google may ask you to sign in again after a few days. This is normal.</p></details>' +
    '<label class="fld">OAUTH CLIENT ID<input id="syId" type="text" autocomplete="off" placeholder="…apps.googleusercontent.com"></label>' +
    '<div class="row"><button class="btn hot" id="syConn">CONNECT GOOGLE</button><button class="btn" id="syNow">⇅ SYNC NOW</button></div>' +
    '<div class="row"><button class="btn sm" id="syUp">⬆ UPLOAD (overwrite Drive)</button><button class="btn sm" id="syDown">⬇ DOWNLOAD (overwrite this device)</button><button class="btn sm" id="syOff">DISCONNECT</button></div>' +
    '<label class="chkl"><input type="checkbox" id="syAuto"> AUTO SYNC: upload automatically after changes (once connected)</label>' +
    '<div class="info" id="syMsg"></div><div class="mut">Last sync: <span id="syLast"></span></div>' +
    '<p class="mut"><b>SYNC NOW</b> merges both sides: it keeps the days and notes from both and deletes nothing. UPLOAD / DOWNLOAD replace one side with the other.</p></section>');
  const id = $('#syId', el); id.value = S.cfg.sync.clientId || ''; id.onchange = () => { S.cfg.sync.clientId = id.value.trim(); SY.fileId = null; save(); };
  $('#syLast', el).textContent = fmtAgo(S.cfg.sync.last);
  const au = $('#syAuto', el); au.checked = !!S.cfg.sync.auto; au.onchange = () => { S.cfg.sync.auto = au.checked; save(); };
  if (window.RIYAZ_GOOGLE_CLIENT_ID) { const f = id.closest('label'); if (f) f.hidden = true; const dt = $('#syncBox details', el); if (dt) dt.hidden = true; $('#syMsg', el).textContent = syOk() ? 'Google connected (active). Auto Sync ready.' : 'Client ID already set in config.js. Bas CONNECT GOOGLE dabao.'; }
  else if (syOk()) { $('#syMsg', el).textContent = 'Google connected (active).'; }
  loadGIS().catch(() => { });
  const run = (label, fn) => async () => {
    if (SY.busy) return; SY.busy = true; syMsg(label + '...');
    try { S.cfg.sync.clientId = id.value.trim(); const m = await fn(); if (m && m !== 'reloading') { syMsg(m); $('#syLast', el).textContent = fmtAgo(S.cfg.sync.last); } }
    catch (e) { syMsg(e.message || String(e), true); }
    SY.busy = false;
  };
  $('#syConn', el).onclick = run('Connect ho raha hai', async () => { await syConnect(); return 'Google connected. Ab SYNC NOW dabao.'; });
  $('#syNow', el).onclick = run('Sync ho raha hai', syncNow);
  $('#syUp', el).onclick = () => { uiAsk('Drive data will be overwritten by this device\u2019s data. Continue?', { ok: 'UPLOAD' }).then(y => { if (y) run('Upload ho raha hai', syncUpload)(); }); };
  $('#syDown', el).onclick = () => { uiAsk('This device\u2019s data will be overwritten by the Drive data. Continue?', { ok: 'DOWNLOAD' }).then(y => { if (y) run('Download ho raha hai', syncDownload)(); }); };
  $('#syOff', el).onclick = () => { try { if (SY.tok && window.google) google.accounts.oauth2.revoke(SY.tok, () => { }); } catch (e) { /* ignore */ } SY.tok = null; SY.exp = 0; SY.fileId = null; sySaveTok(); S.cfg.sync.consented = false; S.cfg.sync.auto = false; au.checked = false; save(); syMsg('Disconnect ho gaya.'); };
  el.insertAdjacentHTML('beforeend',
    '<section class="box"><h3>CREDITS (SOUNDS)</h3><ul class="credits">' +
    '<li><b>Grand piano:</b> Splendid Grand Piano (Alexander Holm), public domain, via <a href="https://github.com/sfzinstruments/SplendidGrandPiano" target="_blank" rel="noopener">sfzinstruments</a> and <a href="https://github.com/danigb/samples" target="_blank" rel="noopener">danigb/samples</a>.</li>' +
    '<li><b>E-piano:</b> Yamaha CP80 samples by Greg Sullivan, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, via danigb/samples.</li>' +
    '<li><b>Harmonium:</b> "Harmonium samples all keys and drones" by donyaquick on <a href="https://freesound.org/people/donyaquick/sounds/330410/" target="_blank" rel="noopener">Freesound</a>, CC BY 3.0 (as listed by <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noopener">tonejs-instruments</a>).</li>' +
    '<li>Samples were trimmed, normalized and compressed. The real-tanpura loops were synthesized for this app, and the synth tanpura is generated live in the browser. The extra instruments (organ, reed organ, accordion, pads, strings, choir, flute, shehnai, vibraphone, sitar) come from the <b>FluidR3_GM</b> soundfont by Frank Wen (CC BY 3.0), trimmed, looped and compressed here. The tabla bols are from the &ldquo;Tabla&rdquo; sample pack by <b>msarkar</b> on Freesound (<a href="https://freesound.org/people/msarkar/" target="_blank" rel="noopener">freesound.org/people/msarkar</a>), licensed CC Sampling+ 1.0: trimmed, normalized, compressed and tuned to your SA here.</li></ul></section>');
  return clean;
};

/* silent auto-pull/status on startup; no blocking reconnect modal on every reload */
/* ---- subtle top bar ONLY if sync / file needs 1-tap attention ---- */
(function () {
  const bar = document.createElement('div'); bar.id = 'syBar'; bar.className = 'sybar'; bar.hidden = true; bar.setAttribute('role', 'alert');
  const main = document.getElementById('main'); main.parentNode.insertBefore(bar, main);
  function issues() {
    const o = [];
    const sy = S.cfg.sync || {};
    if ((sy.auto || sy.err) && !syOk() && !sessionStorage.getItem('rzSyBarOff')) o.push({ k: 'g', t: 'Google Drive session expired — tap to reconnect.', b: 'RECONNECT' });
    if (typeof LF !== 'undefined' && S.cfg.lf && S.cfg.lf.on && LF.h && LF.perm !== 'granted' && !sessionStorage.getItem('rzLfBarOff')) o.push({ k: 'f', t: 'File “' + LF.name + '” needs 1-tap permission after browser restart.', b: 'ALLOW ACCESS' });
    return o;
  }
  function show() {
    const o = issues(); if (!o.length || SY.barOff) { bar.hidden = true; return; }
    bar.innerHTML = o.map((x, i) => '<div class="syrow"><span class="syic">' + ic('sync') + '</span><span class="syt">' + esc(x.t) + '</span><button class="btn sm hot" data-k="' + x.k + '" data-noic>' + x.b + '</button>' + (i === 0 ? '<button class="btn sm sx" id="syX" aria-label="Dismiss" data-noic>✕</button>' : '') + '</div>').join('');
    bar.hidden = false;
  }
  bar.onclick = async e => {
    if (e.target.id === 'syX') { SY.barOff = 1; try { sessionStorage.setItem('rzSyBarOff', '1'); sessionStorage.setItem('rzLfBarOff', '1'); } catch (x) {} bar.hidden = true; return; }
    const b = e.target.closest('[data-k]'); if (!b) return; b.disabled = true;
    try {
      if (b.dataset.k === 'g') { await loadGIS(); await syConnect(); delete S.cfg.sync.err; toast(await syncNow()); }
      else { if ((await lfPerm(true)) === 'granted') { await lfSync(false); lfUi(); toast('Local file save is ON again.'); } }
    } catch (err) { toast('Could not reconnect: ' + (err && err.message || err)); }
    b.disabled = false; show();
  };
  setTimeout(show, 2200); setTimeout(show, 6000);
  const _sb = syBad; syBad = function (m) { _sb(m); SY.barOff = 0; try { sessionStorage.removeItem('rzSyBarOff'); } catch (x) {} show(); };
})();
