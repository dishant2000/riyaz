/* NOTES: three clearly separate notebooks.  RIYAZ = what you wrote after each stage of a sitting (3 questions).  SONG = history per piece.  MY NOTES = free notes (teacher said, ideas, reminders). */
PAGES.notes = el => {
  const stg = id => STAGES.find(s => s.id === id);
  let tab = (S.cfg && S.cfg.notesTab) || 'riyaz', flt = 'all', q = '', cat = 'general';
  const CATS = [['general', 'General'], ['teacher', 'Teacher said'], ['idea', 'Idea'], ['todo', 'To remember']];
  const fmtD = k => { const d = new Date(k + 'T00:00:00'); return isNaN(d) ? k : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }); };
  /* every written stage note, newest first, from the real sittings (not only the latest per stage) */
  const riyazEntries = () => {
    const out = [];
    Object.keys(S.days).forEach(k => { const x = S.days[k]; sessList(x).forEach((se, si) => Object.keys(se.notes || {}).forEach(id => { const n = se.notes[id]; if (stg(id) && hasNote(n)) out.push({ k: k, id: id, n: n, t: se.t || 0, sn: se.name || '' }); })); });
    return out.sort((a, b) => b.k.localeCompare(a.k) || b.t - a.t);
  };
  const quickList = () => (S.quick || []).slice().sort((a, b) => b.t - a.t);
  const count = { riyaz: riyazEntries().length, song: Object.keys(S.song.items || {}).length, mine: (S.quick || []).length };
  el.innerHTML = '<section class="box"><h2>NOTES</h2><div class="seg" id="nSeg" role="tablist">' +
    [['riyaz', 'RIYAZ', 'After each stage'], ['song', 'SONG', 'Per piece'], ['mine', 'MY NOTES', 'Free notes']].map(t => '<button class="segb' + (tab === t[0] ? ' on' : '') + '" role="tab" data-t="' + t[0] + '" data-noic><b>' + t[1] + '</b><small>' + t[2] + '</small></button>').join('') + '</div></section>' +
    '<div id="nBody"></div>';
  const setT = t => { tab = t; S.cfg.notesTab = t; save(); $$('.segb', el).forEach(b => b.classList.toggle('on', b.dataset.t === t)); body(); };
  $('#nSeg', el).onclick = e => { const b = e.target.closest('[data-t]'); if (b) setT(b.dataset.t); };

  /* ---------------- RIYAZ ---------------- */
  function riyaz() {
    const all = riyazEntries();
    const fix = STAGES.map(s => { const e = all.find(x => x.id === s.id && x.n.next); return e ? { s: s, e: e } : null; }).filter(Boolean);
    const chips = [['all', 'ALL']].concat(STAGES.filter(s => all.some(e => e.id === s.id)).map(s => [s.id, s.short]));
    const list = all.filter(e => (flt === 'all' || e.id === flt) && (!q || JSON.stringify(e.n).toLowerCase().includes(q)));
    const byDay = {}; list.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    $('#nBody', el).innerHTML =
      (fix.length ? '<section class="box"><h3>FIX NEXT TIME</h3><div class="nfocus-grid">' + fix.map(f => '<a class="nfocus" href="#' + f.s.id + '">' + ic(f.s.id) + '<span><b>' + esc(f.s.short) + '</b><i>' + esc(f.e.n.next) + '</i><u>' + fmtD(f.e.k) + '</u></span></a>').join('') + '</div></section>' : '') +
      '<section class="box"><div class="nfilters">' + chips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic><span class="lb">' + esc(c[1]) + '</span></button>').join('') + '</div>' +
      '<input id="nSearch" type="search" placeholder="Search your riyaz notes" value="' + esc(q) + '">' +
      (list.length ? Object.keys(byDay).sort().reverse().map(k => '<div class="logday"><h4>' + fmtD(k) + '</h4>' + byDay[k].map(e => { const n = e.n;
        return '<a class="past nlink" href="#' + e.id + '">' + ic(e.id) + '<div class="nbody"><div class="nh"><b>' + esc(stg(e.id).short) + '</b>' + (e.sn ? '<span class="mut"> · ' + esc(e.sn) + '</span>' : '') + (n.rating ? '<span class="stars">' + '★'.repeat(n.rating) + '</span>' : '') + '</div>' +
          (n.feel ? '<div class="nq3"><em>How it felt</em>' + esc(n.feel) + '</div>' : '') + (n.improve ? '<div class="nq3"><em>What improved</em>' + esc(n.improve) + '</div>' : '') + (n.next ? '<div class="nq3"><em>Fix next time</em>' + esc(n.next) + '</div>' : '') + '</div></a>'; }).join('') + '</div>').join('')
        : '<p class="mut">' + (all.length ? 'Nothing matches.' : 'Nothing yet. When a stage ends you are asked three short questions; the answers collect here.') + '</p>') + '</section>';
    $('#nBody', el).onclick = e => { const b = e.target.closest('[data-f]'); if (b) { flt = b.dataset.f; riyaz(); } };
    $('#nSearch', el).oninput = e => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; riyaz(); const n = $('#nSearch', el); n.focus(); n.setSelectionRange(pos, pos); };
  }

  /* ---------------- SONG ---------------- */
  function song() {
    const SG = S.song, ks = Object.keys(SG.items).sort().reverse(), host = $('#nBody', el);
    if (!ks.length) { host.innerHTML = '<section class="box"><p class="mut">No song yet. Start one in the SONG stage and its notes will collect here as a dated history.</p></section>'; return; }
    if (!S.noteSong || !SG.items[S.noteSong]) S.noteSong = SG.cur && SG.items[SG.cur] ? SG.cur : ks[0];
    const p = SG.items[S.noteSong]; if (!Array.isArray(p.log)) p.log = [];
    const dn = []; p.days.forEach((d, i) => { if (d.note && d.note.trim()) dn.push({ i: i, t: songDayTitle(p, i), x: d.note }); });
    const fmt = t => new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    host.innerHTML = '<section class="box"><div class="ns-top"><select id="nsSel" aria-label="Song">' + ks.map(k => { const it = SG.items[k]; return '<option value="' + k + '"' + (k === S.noteSong ? ' selected' : '') + '>' + esc((it.title || 'untitled') + (it.raga ? ' · ' + it.raga : '') + ' (' + k + ')') + '</option>'; }).join('') + '</select><button class="btn sm" id="nsOpen" data-noic>OPEN SONG</button></div>' +
      '<div class="qn"><input id="nsTx" type="text" placeholder="Note on this song: what improved, what to fix, teacher said" maxlength="400"><button class="btn hot" id="nsAdd" data-noic>' + ic('plus') + '<span class="lb">ADD</span></button></div>' +
      '<div class="ns-list">' + (p.log.length ? p.log.slice().sort((a, b) => b.t - a.t).map(x => '<div class="past nq">' + ic('notes') + '<div><b>' + esc(fmt(x.t)) + '</b> ' + esc(x.x) + '</div><button class="btn sm" data-nsd="' + x.id + '" aria-label="Delete note" data-noic>' + ic('x') + '</button></div>').join('') : '<p class="mut">No notes for this song yet.</p>') + '</div></section>' +
      (dn.length ? '<section class="box"><h3>FROM THE PRACTICE PLAN</h3><div class="ns-list">' + dn.map(d => '<div class="past nq">' + ic('notes') + '<div><b>Day ' + (d.i + 1) + ' · ' + esc(d.t) + '</b> ' + esc(d.x) + '</div></div>').join('') + '</div></section>' : '');
    $('#nsSel', el).onchange = e => { S.noteSong = e.target.value; save(); song(); };
    $('#nsOpen', el).onclick = () => { SG.cur = S.noteSong; save(); setTab('song'); };
    const add = () => { const v = $('#nsTx', el).value.trim(); if (!v) return; p.log.push({ id: 'n' + Date.now().toString(36), t: Date.now(), x: v }); save(); song(); toast('Saved'); };
    $('#nsAdd', el).onclick = add; $('#nsTx', el).onkeydown = e => { if (e.key === 'Enter') add(); };
    host.onclick = e => { const b = e.target.closest('[data-nsd]'); if (!b) return; p.log = p.log.filter(x => x.id !== b.dataset.nsd); save(); song(); };
  }

  /* ---------------- MY NOTES ---------------- */
  function mine() {
    const L = quickList().filter(x => !q || JSON.stringify(x).toLowerCase().includes(q));
    const byDay = {}; L.forEach(x => { const k = new Date(x.t).toISOString().slice(0, 10); (byDay[k] = byDay[k] || []).push(x); });
    $('#nBody', el).innerHTML = '<section class="box"><h3>NEW NOTE</h3><div class="nfilters" id="qnCat">' + CATS.map(c => '<button class="chip' + (cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" data-noic><span class="lb">' + c[1] + '</span></button>').join('') + '</div>' +
      '<textarea id="qnTx" rows="3" maxlength="400" placeholder="Write anything: ' + (cat === 'teacher' ? 'what your teacher said' : cat === 'idea' ? 'an idea to try' : cat === 'todo' ? 'something to remember' : 'what you noticed') + '"></textarea>' +
      '<div class="qn"><select id="qnSt" aria-label="Link to a stage"><option value="quick">No stage</option>' + STAGES.map(s => '<option value="' + s.id + '">' + esc(s.short) + '</option>').join('') + '</select><button class="btn hot" id="qnAdd" data-noic>' + ic('plus') + '<span class="lb">ADD NOTE</span></button></div></section>' +
      '<section class="box"><input id="nSearch" type="search" placeholder="Search my notes" value="' + esc(q) + '">' +
      (L.length ? Object.keys(byDay).sort().reverse().map(k => '<div class="logday"><h4>' + fmtD(k) + '</h4>' + byDay[k].map(x => '<div class="past nq">' + ic('notes') + '<div><b>' + esc((CATS.find(c => c[0] === x.cat) || CATS[0])[1]) + (stg(x.stage) ? ' · ' + esc(stg(x.stage).short) : '') + '</b> ' + esc(x.text) + '</div><button class="btn sm" data-qd="' + x.id + '" aria-label="Delete note" data-noic>' + ic('x') + '</button></div>').join('') + '</div>').join('') : '<p class="mut">' + ((S.quick || []).length ? 'Nothing matches.' : 'No notes yet.') + '</p>') + '</section>';
    const add = () => { const tx = $('#qnTx', el).value.trim(); if (!tx) return; (S.quick = S.quick || []).unshift({ id: 'q' + Date.now().toString(36), t: Date.now(), stage: $('#qnSt', el).value, cat: cat, text: tx }); save(); toast('Saved'); mine(); };
    $('#qnAdd', el).onclick = add;
    $('#qnCat', el).onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; cat = b.dataset.c; const v = $('#qnTx', el).value, st = $('#qnSt', el).value; mine(); $('#qnTx', el).value = v; $('#qnSt', el).value = st; };
    $('#nSearch', el).oninput = e => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; mine(); const n = $('#nSearch', el); n.focus(); n.setSelectionRange(pos, pos); };
    $('#nBody', el).onclick = e => { const b = e.target.closest('[data-qd]'); if (!b) return; S.quick = S.quick.filter(x => x.id !== b.dataset.qd); save(); mine(); };
  }
  function body() { q = ''; ({ riyaz: riyaz, song: song, mine: mine })[tab](); }
  body();
};

/* ============ SETTINGS (wraps the data/sync page) ============ */
(function () {
  const base = PAGES.data;
  PAGES.settings = el => {
    const clean = base(el);
    const row = (id, label, hint, cls) => '<div class="srow"><div><b>' + label + '</b><small>' + hint + '</small></div><button class="btn sm ' + (cls || '') + '" id="' + id + '" data-noic>' + (cls === 'danger' ? 'CLEAR' : cls === 'edit' ? 'EDIT' : 'RUN') + '</button></div>';
    el.insertAdjacentHTML('afterbegin',
      '<section class="box"><h2>SETTINGS</h2></section><section class="box"><h3>APPEARANCE</h3>' +
      '<div class="throw"><label class="fld">STYLE<select class="thStyle"></select></label><label class="fld">COLOUR<select class="thPal"></select></label><label class="fld">MODE<select class="thMode"></select></label><label class="fld">LANGUAGE<select id="stLang" class="langSel"><option value="hi"' + (S.cfg.lang === 'en' ? '' : ' selected') + '>HINGLISH</option><option value="en"' + (S.cfg.lang === 'en' ? ' selected' : '') + '>ENGLISH</option></select></label></div>' +
      '<label class="chkl"><input type="checkbox" id="stMin"> Minimize the top bar (keeps only Tanpura / Metro / Tracks icons)</label>' +
      '<label class="fld">VOICE <select id="stVoice" class="vcSel"></select></label>' +
      '<label class="chkl"><input type="checkbox" id="stTip"> Show tips while a timer runs (KEEP IN MIND points slide in)</label>' +
      '<label class="chkl">Tip every <select id="stTipEvery"><option value="15">15 s</option><option value="25">25 s</option><option value="40">40 s</option><option value="60">60 s</option></select></label></section>' +
      '<section class="box"><h3>EDIT EXERCISES</h3><p class="mut">Rename, change the time, rewrite the instructions, add or remove.</p>' + STAGES.filter(st => (S.ex[st.id] || []).length).map(st => row('stEd_' + st.id, st.short, (S.ex[st.id] || []).length + ' exercises', 'edit')).join('') + '</section>' +
      '<section class="box"><h3>RESTORE &amp; RESET CONTENT</h3><p class="mut">Safe actions. Things you added yourself are kept unless the button says reset.</p>' +
      row('stRestEx', 'Restore removed exercises', 'Brings back every default exercise you deleted, in all stages.') +
      row('stRestFc', 'Restore removed \u201Ckeep in mind\u201D points', 'Brings back deleted default points in all stages.') +
      row('stRestTips', 'Restore removed tips', 'Adds back every default tip you removed. Your own tips stay.') +
      row('stClrTips', 'Reset tips to defaults', 'Removes your own tips too and restores the original lists.', 'danger') +
      row('stRstEx', 'Reset all exercises to defaults', 'Your own exercises are removed.', 'danger') +
      row('stRstRt', 'Reset routine planner', 'Back to the 30-minute default plan.', 'danger') + '</section>' +
      '<section class="box"><h3>CLEAR YOUR DATA</h3><p class="mut">These cannot be undone. EXPORT a backup first (below).</p>' +
      row('stClrNotes', 'Clear all notes', 'Stage notes and quick notes. Practice minutes and streak stay.', 'danger') +
      row('stClrAl', 'Clear saved alankars', 'The saved list in the ALANKAR tab.', 'danger') +
      row('stClrEar', 'Clear ear-training stats', 'Per-swara accuracy history.', 'danger') +
      row('stClrTk', 'Clear backing-tracks list', 'All saved YouTube tracks.', 'danger') +
      row('stClrHist', 'Clear practice history', 'Minutes, streak and heatmap (notes are kept).', 'danger') + '</section>');
    el.insertAdjacentHTML('beforeend', '<section class="box"><h3>APP VERSION</h3><p class="mut">You are running <b>' + esc(typeof APP_VER === 'string' ? APP_VER : '?') + '</b>. If new features or themes do not show up after an update, press UPDATE APP. It clears the saved copy of the app (your data is NOT touched) and reloads.</p><div class="row"><button class="btn hot" id="stUpd" data-noic>UPDATE APP</button></div></section>');
    $('#stUpd', el).onclick = async () => { try { if (navigator.serviceWorker) (await navigator.serviceWorker.getRegistrations()).forEach(r => r.unregister()); if (window.caches) (await caches.keys()).forEach(k => caches.delete(k)); } catch (e) { /* ignore */ } window.__noUnloadSave = false; location.reload(); };
    themeBind(el); themeSync();
    const tf = () => (S.cfg.tipFlow = Object.assign({ on: true, every: 25 }, S.cfg.tipFlow || {}));
    const tpo = $('#stTip', el), tpe = $('#stTipEvery', el); tpo.checked = tf().on !== false; tpe.value = String(tf().every);
    tpo.onchange = () => { tf().on = tpo.checked; save(); }; tpe.onchange = () => { tf().every = +tpe.value; save(); };
    VoiceClips.bind($('#stVoice', el));
    const mn = $('#stMin', el); mn.checked = !!S.cfg.dockMin;
    mn.onchange = () => { S.cfg.dockMin = mn.checked; save(); $('#dock').classList.toggle('min', mn.checked); };
    const act = (id, ask, fn, msg) => { $('#' + id, el).onclick = async () => { if (ask && !(await uiAsk(ask, { ok: 'YES, DO IT', danger: 1 }))) return; fn(); save(); toast(msg); }; };
    STAGES.forEach(st => { const b = $('#stEd_' + st.id, el); if (b) b.onclick = () => ExEdit.open(st.id); });
    act('stRestEx', null, () => STAGES.forEach(st => st.ex.filter(d => !S.ex[st.id].some(e => e.name === d.name)).forEach(d => S.ex[st.id].push(Object.assign({ id: uid() }, d)))), 'Removed exercises restored.');
    act('stRestFc', null, () => STAGES.forEach(st => st.focus.forEach(t => { if (!S.focus[st.id].includes(t)) S.focus[st.id].push(t); })), 'Removed points restored.');
    act('stRestTips', null, () => Object.keys(S.tips).forEach(k => (TIPS[k] || []).forEach(t => { if (!S.tips[k].includes(t)) S.tips[k].push(t); })), 'Removed tips restored.');
    act('stClrTips', 'Reset ALL tips to the originals? Your own tips will be removed.', () => { S.tips = {}; }, 'Tips reset.');
    act('stRstEx', 'Reset all exercises to defaults? Your own exercises will be removed.', () => STAGES.forEach(st => { S.ex[st.id] = copyEx(st); }), 'Exercises reset.');
    act('stRstRt', 'Reset the routine planner?', () => { S.cfg.routine = STAGES.map(s => ({ id: s.id, on: s.id !== 'ear', min: s.min })); }, 'Routine reset.');
    act('stClrNotes', 'Delete ALL notes (stage notes and quick notes)?', () => { Object.keys(S.days).forEach(k => { S.days[k].notes = {}; if (S.days[k].sessions) S.days[k].sessions.forEach(se => { se.notes = {}; }); }); S.quick = []; }, 'Notes cleared.');
    act('stClrAl', 'Delete all saved alankars?', () => { if (S.alank) S.alank.saved = []; }, 'Saved alankars cleared.');
    act('stClrEar', 'Delete ear-training stats?', () => { if (S.ear) S.ear.stats = {}; }, 'Ear stats cleared.');
    act('stClrTk', 'Delete the whole backing-tracks list?', () => { S.tracks.list = []; S.tracks.cur = 0; if (typeof tkRender === 'function') tkRender(); }, 'Tracks cleared.');
    act('stClrHist', 'Delete practice minutes, streak and heatmap? Notes are kept.', () => { Object.keys(S.days).forEach(k => { S.days[k].secs = {}; if (S.days[k].sessions) S.days[k].sessions.forEach(se => { se.secs = {}; }); S.days[k].done = {}; S.days[k].ex = {}; }); }, 'Practice history cleared.');
    return clean;
  };
})();
