'use strict';
/* ============ OPTIONAL GOOGLE DRIVE SYNC (appDataFolder) + CREDITS ============ */
const SY = { tok: null, exp: 0, fileId: null, busy: false, timer: 0, client: null };
const SY_FILE = 'riyaz-trainer.json', SY_SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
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
      callback: r => { if (r.error) { rej(new Error(r.error_description || r.error)); return; } SY.tok = r.access_token; SY.exp = Date.now() + ((r.expires_in || 3600) - 60) * 1000; S.cfg.sync.consented = true; save(); res(); },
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
  if (r.status === 401) SY.tok = null;
  if (!r.ok) throw new Error('Drive error ' + r.status + ': ' + (await r.text()).slice(0, 140));
  return r;
}
async function findFile() {
  if (SY.fileId) return SY.fileId;
  const r = await dapi('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id)&q=' + encodeURIComponent("name='" + SY_FILE + "'"));
  const j = await r.json(); SY.fileId = j.files && j.files[0] ? j.files[0].id : null; return SY.fileId;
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
const payload = o => { const p = clone(o || S); if (p.cfg) delete p.cfg.sync; return p; };
const txtLen = n => n ? (n.feel || '').length + (n.improve || '').length + (n.next || '').length : 0;
function mergeDay(a, b) {
  Object.keys(b.done || {}).forEach(k => { if (b.done[k]) a.done[k] = true; });
  Object.keys(b.secs || {}).forEach(k => { a.secs[k] = Math.max(a.secs[k] || 0, b.secs[k]); });
  Object.keys(b.ex || {}).forEach(k => { if (b.ex[k]) a.ex[k] = true; });
  Object.keys(b.chk || {}).forEach(k => { a.chk[k] = Object.assign({}, b.chk[k], a.chk[k]); Object.keys(b.chk[k] || {}).forEach(i => { if (b.chk[k][i]) a.chk[k][i] = true; }); });
  Object.keys(b.notes || {}).forEach(k => { if (txtLen(b.notes[k]) > txtLen(a.notes[k])) a.notes[k] = b.notes[k]; });
  if (!a.sovt && b.sovt) a.sovt = b.sovt;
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
  if (base.ear && oth.ear) { base.ear.stats = base.ear.stats || {}; Object.keys(oth.ear.stats || {}).forEach(k => { const x = oth.ear.stats[k], y = base.ear.stats[k]; if (!y || x.t > y.t) base.ear.stats[k] = x; }); }
  base.tips = base.tips || {}; Object.keys((oth && oth.tips) || {}).forEach(k => { if (!base.tips[k]) base.tips[k] = oth.tips[k]; else oth.tips[k].forEach(x => { if (!base.tips[k].includes(x)) base.tips[k].push(x); }); });
  base.quick = base.quick || []; { const hv = new Set(base.quick.map(q => q.id)); ((oth && oth.quick) || []).forEach(q => { if (q && !hv.has(q.id)) base.quick.push(q); }); base.quick.sort((a, b) => b.t - a.t); }
  base.tracks = base.tracks || { list: [], cur: 0, loop: 'off', vol: 80, rate: 1 }; { const have = new Set(base.tracks.list.map(t => t.vid)); ((oth.tracks && oth.tracks.list) || []).forEach(t => { if (!have.has(t.vid)) base.tracks.list.push(t); }); }
  base.best = base.best || {}; base.best.breath = Math.max((L.best && L.best.breath) || 0, (R.best && R.best.breath) || 0);
  const m = merge(defaults(), base); m.cfg.sync = clone(L.cfg.sync); return m;
}
const sig = o => { const p = clone(o); delete p.updated; if (p.cfg) delete p.cfg.sync; return JSON.stringify(p); };
function fmtAgo(t) { return t ? new Date(t).toLocaleString('en-IN') : 'kabhi nahi'; }
async function syncNow() {
  const R = await pullRemote();
  if (!R) { S.cfg.sync.last = Date.now(); S.cfg.sync.lastRemote = S.updated || Date.now(); await pushRemote(payload()); save(); return 'Drive me pehli baar upload ho gaya.'; }
  const M = mergeData(S, R), changed = sig(M) !== sig(S);
  M.updated = Date.now(); M.cfg.sync.last = Date.now(); M.cfg.sync.lastRemote = M.updated;
  await pushRemote(payload(M));
  if (changed) { localStorage.setItem(KEY, JSON.stringify(M)); sessionStorage.setItem('rzSyncMsg', 'Sync ho gaya. Dusre device ka data merge ho gaya.'); location.reload(); return 'reloading'; }
  S.cfg.sync.last = M.cfg.sync.last; S.cfg.sync.lastRemote = M.updated; S.updated = M.updated; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
  return 'Sync ho gaya. Sab kuch up to date hai.';
}
async function syncUpload() { await pushRemote(payload()); S.cfg.sync.last = Date.now(); S.cfg.sync.lastRemote = S.updated; save(); return 'Is device ka data Drive pe upload ho gaya (purana overwrite).'; }
async function syncDownload() {
  const R = await pullRemote(); if (!R) throw new Error('Drive me abhi koi data nahi hai');
  const M = merge(defaults(), R); M.cfg.sync = clone(S.cfg.sync); M.cfg.sync.last = Date.now(); M.cfg.sync.lastRemote = R.updated || 0;
  localStorage.setItem(KEY, JSON.stringify(M)); sessionStorage.setItem('rzSyncMsg', 'Drive se data aa gaya.'); location.reload();
}
function syncAfterSave() {
  if (!S.cfg.sync.auto || !syOk() || SY.busy) return;
  clearTimeout(SY.timer);
  SY.timer = setTimeout(async () => {
    if (!syOk() || SY.busy) return; SY.busy = true;
    try {
      const R = await pullRemote();
      if (R && (R.updated || 0) > (S.cfg.sync.lastRemote || 0) && sig(R) !== sig(S)) { toast('Dusre device pe naya data hai. DATA & SYNC me SYNC NOW dabao.'); }
      else { const t = Date.now(); S.updated = t; await pushRemote(payload()); S.cfg.sync.lastRemote = t; S.cfg.sync.last = t; localStorage.setItem(KEY, JSON.stringify(S)); const e = $('#syLast'); if (e) e.textContent = fmtAgo(t); }
    } catch (e) { console.warn('auto sync', e); }
    SY.busy = false;
  }, 8000);
}
try { const m = sessionStorage.getItem('rzSyncMsg'); if (m) { sessionStorage.removeItem('rzSyncMsg'); setTimeout(() => toast(m), 500); } } catch (e) { /* ignore */ }

const _dataPage = PAGES.data;
PAGES.data = el => {
  const clean = _dataPage(el);
  el.insertAdjacentHTML('afterbegin',
    '<section class="box" id="syncBox"><h2>GOOGLE DRIVE SYNC <small class="mut">(optional)</small></h2>' +
    '<p>Phone aur laptop dono pe same data chahiye to ye on karo. Data tumhare Google Drive ke private "app data" folder me ek chhoti file me jata hai (normal Drive files me nahi dikhta). Na karo to bhi app poori tarah chalta hai.</p>' +
    '<details><summary class="btn sm">SETUP GUIDE (ek baar, ~5 min)</summary><ol class="steps">' +
    '<li>console.cloud.google.com kholo aur naya project banao.</li>' +
    '<li>APIs &amp; Services → Library me "Google Drive API" search karke Enable karo.</li>' +
    '<li>OAuth consent screen (Google Auth Platform) → External → app name "Riyaz Trainer" → apna email Test user me add karo.</li>' +
    '<li>Credentials → Create credentials → OAuth client ID → Web application. <b>Authorized JavaScript origins</b> me is app ka origin daalo (jaise <code>https://username.github.io</code>, path ke bina). Create karo aur Client ID copy karo.</li>' +
    '<li>Client ID neeche paste karo (ya developer ho to <code>config.js</code> me <code>RIYAZ_GOOGLE_CLIENT_ID</code> me ek baar daal do, phir har device pe sirf CONNECT dabana padega) → CONNECT GOOGLE. Sirf "drive.appdata" permission maangi jati hai.</li>' +
    '<li>Doosre device pe wahi link kholo, wahi Client ID daalo aur SYNC NOW dabao.</li>' +
    '</ol><p class="mut">Note: consent screen "Testing" me ho to Google kuch dinon baad dobara login maang sakta hai. Ye normal hai.</p></details>' +
    '<label class="fld">OAUTH CLIENT ID<input id="syId" type="text" autocomplete="off" placeholder="xxxx.apps.googleusercontent.com"></label>' +
    '<div class="row"><button class="btn hot" id="syConn">CONNECT GOOGLE</button><button class="btn" id="syNow">⇅ SYNC NOW</button></div>' +
    '<div class="row"><button class="btn sm" id="syUp">⬆ UPLOAD (Drive ko overwrite)</button><button class="btn sm" id="syDown">⬇ DOWNLOAD (is device ko overwrite)</button><button class="btn sm" id="syOff">DISCONNECT</button></div>' +
    '<label class="chkl"><input type="checkbox" id="syAuto"> AUTO SYNC: badlav ke baad apne aap upload (connect hone par)</label>' +
    '<div class="info" id="syMsg"></div><div class="mut">Last sync: <span id="syLast"></span></div>' +
    '<p class="mut"><b>SYNC NOW</b> dono taraf ka data jodta hai: dino ka riyaz aur notes dono rakhta hai, kuch delete nahi karta. UPLOAD / DOWNLOAD ek taraf ka data doosri taraf se badal dete hain.</p></section>');
  const id = $('#syId', el); id.value = S.cfg.sync.clientId || ''; id.onchange = () => { S.cfg.sync.clientId = id.value.trim(); SY.fileId = null; save(); };
  $('#syLast', el).textContent = fmtAgo(S.cfg.sync.last);
  const au = $('#syAuto', el); au.checked = !!S.cfg.sync.auto; au.onchange = () => { S.cfg.sync.auto = au.checked; save(); };
  if (window.RIYAZ_GOOGLE_CLIENT_ID) { const f = id.closest('label'); if (f) f.hidden = true; const dt = $('#syncBox details', el); if (dt) dt.hidden = true; $('#syMsg', el).textContent = 'Client ID already set in config.js. Bas CONNECT GOOGLE dabao.'; }
  loadGIS().catch(() => { });
  const run = (label, fn) => async () => {
    if (SY.busy) return; SY.busy = true; syMsg(label + '...');
    try { S.cfg.sync.clientId = id.value.trim(); const m = await fn(); if (m && m !== 'reloading') { syMsg(m); $('#syLast', el).textContent = fmtAgo(S.cfg.sync.last); } }
    catch (e) { syMsg(e.message || String(e), true); }
    SY.busy = false;
  };
  $('#syConn', el).onclick = run('Connect ho raha hai', async () => { await syConnect(); return 'Google connected. Ab SYNC NOW dabao.'; });
  $('#syNow', el).onclick = run('Sync ho raha hai', syncNow);
  $('#syUp', el).onclick = () => { if (confirm('Drive ka data is device ke data se overwrite hoga. Pakka?')) run('Upload ho raha hai', syncUpload)(); };
  $('#syDown', el).onclick = () => { if (confirm('Is device ka data Drive ke data se overwrite hoga. Pakka?')) run('Download ho raha hai', syncDownload)(); };
  $('#syOff', el).onclick = () => { try { if (SY.tok && window.google) google.accounts.oauth2.revoke(SY.tok, () => { }); } catch (e) { /* ignore */ } SY.tok = null; S.cfg.sync.consented = false; S.cfg.sync.auto = false; au.checked = false; save(); syMsg('Disconnect ho gaya.'); };
  el.insertAdjacentHTML('beforeend',
    '<section class="box"><h3>CREDITS (SOUNDS)</h3><ul class="credits">' +
    '<li><b>Grand piano:</b> Splendid Grand Piano (Alexander Holm), public domain, via <a href="https://github.com/sfzinstruments/SplendidGrandPiano" target="_blank" rel="noopener">sfzinstruments</a> aur <a href="https://github.com/danigb/samples" target="_blank" rel="noopener">danigb/samples</a>.</li>' +
    '<li><b>E-piano:</b> Yamaha CP80 samples by Greg Sullivan, <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>, via danigb/samples.</li>' +
    '<li><b>Harmonium:</b> "Harmonium samples all keys and drones" by donyaquick on <a href="https://freesound.org/people/donyaquick/sounds/330410/" target="_blank" rel="noopener">Freesound</a>, CC BY 3.0 (as listed by <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noopener">tonejs-instruments</a>).</li>' +
    '<li>Samples ko trim, normalize aur compress kiya gaya hai. Tanpura default me app ke andar synthesize hota hai.</li></ul></section>');
  return clean;
};
