'use strict';
/* ============ LOCAL FILE SYNC (File System Access API) ============
   User picks one .json file (ideally inside a Drive/OneDrive/Dropbox folder).
   Every change is auto-saved into it. No account, no server. Chrome / Edge desktop only. */
const LF = { h: null, name: '', perm: 'none', busy: false, timer: 0, last: 0, err: '' };
const lfSupported = () => typeof window.showSaveFilePicker === 'function';
const lfCanOpen = () => typeof window.showOpenFilePicker === 'function';
function lfDb() { return new Promise((res, rej) => { const r = indexedDB.open('riyaz-lf', 1); r.onupgradeneeded = () => r.result.createObjectStore('k'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function lfIdb(mode, fn) { const db = await lfDb(); return new Promise((res, rej) => { const tx = db.transaction('k', mode), st = tx.objectStore('k'), rq = fn(st); tx.oncomplete = () => res(rq && rq.result); tx.onerror = () => rej(tx.error); }); }
const lfPut = h => lfIdb('readwrite', s => (h ? s.put(h, 'fh') : s.delete('fh')));
const lfGet = () => lfIdb('readonly', s => s.get('fh'));
function lfUi() {
  const m = $('#lfMsg'); if (!m) return;
  const on = !!LF.h, ok = LF.perm === 'granted';
  $('#lfConn').hidden = on; const lo = $('#lfOpen'); if (lo) lo.hidden = on; $('#lfOff').hidden = !on; $('#lfNow').hidden = !on; $('#lfLoad').hidden = !on; $('#lfRe').hidden = !(on && !ok);
  $('#lfAuto').closest('label').hidden = !on;
  $('#lfAuto').checked = S.cfg.lf.auto !== false;
  m.className = 'info ' + (LF.err ? 'bad' : '');
  m.textContent = LF.err || (!lfSupported() ? 'This browser cannot save to a local file. Use desktop Chrome or Edge (phone: use Google Drive sync or EXPORT).'
    : !on ? 'Not connected. Press CONNECT FILE to create a new file, or CONNECT EXISTING FILE to use one you already have.'
    : ok ? 'Connected to “' + LF.name + '”. Last saved: ' + fmtAgo(LF.last || S.cfg.lf.last)
    : 'File “' + LF.name + '” is remembered, but the browser needs your permission again. Press ALLOW ACCESS.');
}
async function lfPerm(ask) {
  if (!LF.h) return 'none';
  if (LF.pp) return LF.pp;
  LF.pp = (async () => {
    try {
      let p = ask ? await LF.h.requestPermission({ mode: 'readwrite' }) : await LF.h.queryPermission({ mode: 'readwrite' });
      LF.perm = p;
    } catch (e) { LF.perm = 'prompt'; LF.err = 'Permission prompt failed (' + ((e && e.message) || e) + '). Press CONNECT FILE again and pick the same file.'; }
    LF.pp = null; return LF.perm;
  })();
  return LF.pp;
}
async function lfRead() { const f = await (await LF.h.getFile()).text(); if (!f.trim()) return null; try { return JSON.parse(f); } catch (e) { throw new Error('That file is not a Riyaz backup (invalid JSON).'); } }
async function lfWrite(obj) { const w = await LF.h.createWritable(); await w.write(JSON.stringify(obj, null, 1)); await w.close(); LF.last = Date.now(); S.cfg.lf.last = LF.last; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
/* merge file <-> app; reload if app data changed. returns text for the UI */
async function lfSync(pushOnly) {
  if (LF.busy || !LF.h || (await lfPerm(false)) !== 'granted') return;
  LF.busy = true; LF.err = '';
  try {
    const R = pushOnly ? null : await lfRead();
    if (R && typeof R === 'object') {
      const M = mergeData(S, merge(defaults(), R)), changed = sig(M) !== sig(S);
      if (changed) { M.updated = Date.now(); M.cfg.lf = clone(S.cfg.lf); await lfWrite(payload(M)); M.cfg.lf.last = LF.last; localStorage.setItem(KEY, JSON.stringify(M)); sessionStorage.setItem('rzSyncMsg', 'File se data merge ho gaya.'); window.__noUnloadSave = true; location.reload(); return; }
    }
    S.updated = Date.now(); await lfWrite(payload());
  } catch (e) { LF.err = (e && e.message) || String(e); }
  LF.busy = false; lfUi();
}
async function lfUse(h, firstTime) {
  LF.h = h; LF.name = h.name; LF.err = ''; await lfPut(h); S.cfg.lf.on = true; save();
  await lfPerm(false); lfUi();
  if (LF.perm === 'granted') await lfSync(false);
  if (firstTime && !LF.err) toast('File connected. Ab har change yahin save hoga.');
}
async function lfConnect() {
  if (!lfSupported()) { LF.err = ''; lfUi(); return; }
  try {
    const h = await window.showSaveFilePicker({ suggestedName: 'riyaz-data.json', types: [{ description: 'Riyaz data (JSON)', accept: { 'application/json': ['.json'] } }] });
    await lfUse(h, true);
  } catch (e) { if (e && e.name !== 'AbortError') { LF.err = e.message || String(e); lfUi(); } }
}
/* connect a file that already exists (made earlier here or on another computer): its data is merged into the app, then it keeps auto-saving */
async function lfOpen() {
  if (!lfCanOpen()) { LF.err = 'This browser cannot open a local file. Use desktop Chrome or Edge.'; lfUi(); return; }
  try {
    let h; try { [h] = await window.showOpenFilePicker({ multiple: false, mode: 'readwrite', types: [{ description: 'Riyaz data (JSON)', accept: { 'application/json': ['.json'] } }] }); } catch (e) { if (e && e.name === 'TypeError') [h] = await window.showOpenFilePicker({ multiple: false, types: [{ description: 'Riyaz data (JSON)', accept: { 'application/json': ['.json'] } }] }); else throw e; }
    if (!h) return;
    try { await h.requestPermission({ mode: 'readwrite' }); } catch (e) { /* lfUse re-checks */ }
    await lfUse(h, true);
  } catch (e) { if (e && e.name !== 'AbortError') { LF.err = e.message || String(e); lfUi(); } }
}
async function lfDisconnect() { LF.h = null; LF.perm = 'none'; S.cfg.lf.on = false; await lfPut(null); save(); lfUi(); toast('File disconnected. Data ab sirf is browser me hai.'); }
function lfAfterSave() {
  if (!LF.h || S.cfg.lf.auto === false || LF.perm !== 'granted') return;
  clearTimeout(LF.timer); LF.timer = setTimeout(() => lfSync(true), 2000);
}
const _lfPrev = syncAfterSave;
syncAfterSave = function () { _lfPrev(); lfAfterSave(); };
/* restore the remembered file on startup; a first tap anywhere re-grants permission if needed */
(async function lfInit() {
  if (!lfSupported() || !(S.cfg.lf && S.cfg.lf.on)) return;
  try {
    const h = await lfGet(); if (!h) return; LF.h = h; LF.name = h.name;
    if ((await lfPerm(false)) === 'granted') { await lfSync(false); }
    else {
      lfUi();
      /* browsers (esp. phones / iPad) forget the permission on every reload: the first tap anywhere asks for it again, one tap and it is connected */
      const again = async () => {
        document.removeEventListener('click', again, true);
        if (!LF.h || LF.perm === 'granted') return;
        const p = await lfPerm(true); if (p === 'granted') await lfSync(false); lfUi();
      };
      document.addEventListener('click', again, true);
    }
  } catch (e) { console.warn('lf init', e); }
})();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
(function () {
  const base = PAGES.settings;
  PAGES.settings = el => {
    const clean = base(el);
    const html = '<section class="box" id="lfBox"><h3>LOCAL FILE SAVE (no account)</h3>' +
      '<p class="mut">Keep your data in one file on your computer. Every change is saved into it automatically. Put the file inside a Google Drive / OneDrive / Dropbox folder and it also syncs to your other devices. Desktop Chrome / Edge only.</p>' +
      '<div class="row"><button class="btn hot" id="lfConn" data-noic>CONNECT FILE</button><button class="btn" id="lfOpen" data-noic>CONNECT EXISTING FILE</button><button class="btn hot" id="lfRe" data-noic hidden>ALLOW ACCESS</button><button class="btn sm" id="lfNow" data-noic hidden>SAVE NOW</button><button class="btn sm" id="lfLoad" data-noic hidden>LOAD FROM FILE</button><button class="btn sm danger" id="lfOff" data-noic hidden>DISCONNECT</button></div>' +
      '<label class="chkl" hidden><input type="checkbox" id="lfAuto"> Save automatically after every change</label>' +
      '<div class="info" id="lfMsg"></div>' +
      '<p class="mut">Tip: CONNECT FILE creates a new file (the normal “Save as” window). To use a file you already have (made earlier or on another computer), press CONNECT EXISTING FILE and pick it. Its data is merged in, nothing is lost.</p></section>';
    const first = el.querySelector('.box'); if (first) first.insertAdjacentHTML('afterend', html); else el.insertAdjacentHTML('afterbegin', html);
    $('#lfConn', el).onclick = lfConnect; $('#lfOpen', el).onclick = lfOpen; $('#lfOff', el).onclick = lfDisconnect;
    $('#lfRe', el).onclick = async () => { LF.err = ''; const p = await lfPerm(true); if (p === 'granted') await lfSync(false); else { LF.err = ''; await lfConnect(); } lfUi(); };
    $('#lfNow', el).onclick = async () => { if ((await lfPerm(true)) === 'granted') { await lfSync(true); toast('File me save ho gaya.'); } else await lfConnect(); lfUi(); };
    $('#lfLoad', el).onclick = async () => { if ((await lfPerm(true)) === 'granted') await lfSync(false); else await lfConnect(); lfUi(); };
    $('#lfAuto', el).onchange = e => { S.cfg.lf.auto = e.target.checked; save(); };
    lfUi();
    return clean;
  };
})();
