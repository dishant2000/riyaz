/* GLOBAL NOTES: every note from every stage in one place + quick notes */
PAGES.notes = el => {
  let flt = 'all', q = '';
  const stg = id => STAGES.find(s => s.id === id);
  const entries = () => {
    const out = [];
    Object.keys(S.days).forEach(k => {
      const nn = S.days[k].notes || {};
      Object.keys(nn).forEach(id => { const n = nn[id]; if (stg(id) && n && (n.feel || n.improve || n.next)) out.push({ k: k, id: id, n: n, t: new Date(k).getTime() || 0 }); });
    });
    (S.quick || []).forEach(x => out.push({ k: new Date(x.t).toISOString().slice(0, 10), id: x.stage || 'quick', quick: x, t: x.t }));
    return out.sort((a, b) => b.k.localeCompare(a.k) || b.t - a.t);
  };
  const focus = () => {
    const rows = STAGES.map(s => {
      const e = entries().find(x => x.id === s.id && x.n && x.n.next);
      return e ? '<a class="nfocus" href="#' + s.id + '">' + ic(s.id) + '<span><b>' + esc(s.short) + '</b><i>' + esc(e.n.next) + '</i><u>' + e.k + '</u></span></a>' : '';
    }).join('');
    return rows ? '<div class="nfocus-grid">' + rows + '</div>' : '<p class="mut">When you write "what to fix tomorrow" in a stage\u2019s NOTES, it shows up here as your focus.</p>';
  };
  const draw = () => {
    const all = entries();
    const list = all.filter(e => (flt === 'all' || e.id === flt) &&
      (!q || JSON.stringify(e.n || e.quick).toLowerCase().includes(q)));
    const byDay = {}; list.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    $('#nList', el).innerHTML = list.length ? Object.keys(byDay).sort().reverse().map(k =>
      '<div class="logday"><h4>' + k + '</h4>' + byDay[k].map(e => {
        if (e.quick) return '<div class="past nq">' + ic('notes') + '<div><b>' + (stg(e.id) ? esc(stg(e.id).short) : 'QUICK') + '</b> ' + esc(e.quick.text) + '</div><button class="btn sm" data-qd="' + e.quick.id + '" aria-label="delete" data-noic>' + ic('x') + '</button></div>';
        const n = e.n;
        return '<a class="past nlink" href="#' + e.id + '">' + ic(e.id) + '<div><b>' + esc(stg(e.id).short) + '</b> ' + (n.rating ? '<span class="stars">' + '★'.repeat(n.rating) + '</span>' : '') +
          (n.feel ? '<div><em>FEEL</em> ' + esc(n.feel) + '</div>' : '') + (n.improve ? '<div><em>IMPROVE</em> ' + esc(n.improve) + '</div>' : '') + (n.next ? '<div><em>NEXT</em> ' + esc(n.next) + '</div>' : '') + '</div></a>';
      }).join('') + '</div>').join('') : '<p class="mut">No notes found.</p>';
  };
  el.innerHTML = '<section class="box"><h2>NOTES</h2><p class="hint">All your stage notes in one place. Tap a note to open that stage.</p>' +
    '<h3>CURRENT FOCUS</h3><div id="nFocus"></div></section>' +
    '<section class="box"><h3>QUICK NOTE</h3><div class="qn"><select id="qnSt"><option value="quick">GENERAL</option>' + STAGES.map(s => '<option value="' + s.id + '">' + esc(s.short) + '</option>').join('') + '</select>' +
    '<input id="qnTx" type="text" placeholder="What did you notice?" maxlength="300"><button class="btn hot" id="qnAdd" data-noic>' + ic('plus') + '<span class="lb">ADD</span></button></div></section>' +
    '<section class="box" id="nSong"><h3>SONG NOTES <small class="mut">(history per piece)</small></h3><div id="nsBody"></div></section>' +
    '<section class="box"><div class="nfilters" id="nFlt"></div><input id="nSearch" type="search" placeholder="Search notes..."><div id="nList"></div></section>';
  $('#nFocus', el).innerHTML = focus();
  /* ---- per-piece history notes (Song of the week) ---- */
  const nsDraw = () => {
    const SG = S.song, ks = Object.keys(SG.items).sort().reverse(), host = $('#nsBody', el);
    if (!ks.length) { host.innerHTML = '<p class="mut">No song yet. Start one in the SONG stage and its notes will show up here as a dated history.</p>'; return; }
    if (!S.noteSong || !SG.items[S.noteSong]) S.noteSong = SG.cur && SG.items[SG.cur] ? SG.cur : ks[0];
    const p = SG.items[S.noteSong]; if (!Array.isArray(p.log)) p.log = [];
    const dn = []; p.days.forEach((d, i) => { if (d.note && d.note.trim()) dn.push({ i: i, t: songDayTitle(p, i), x: d.note }); });
    const fmt = t => new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    host.innerHTML = '<div class="ns-top"><select id="nsSel" aria-label="Song">' + ks.map(k => { const it = SG.items[k]; return '<option value="' + k + '"' + (k === S.noteSong ? ' selected' : '') + '>' + esc(k + ' \u00B7 ' + (it.title || 'untitled') + (it.raga ? ' \u00B7 ' + it.raga : '')) + '</option>'; }).join('') + '</select><button class="btn sm" id="nsOpen" data-noic>OPEN IN SONG</button></div>' +
      '<div class="qn"><input id="nsTx" type="text" placeholder="Add a note for this song (what improved, what to fix, teacher said...)" maxlength="400"><button class="btn hot" id="nsAdd" data-noic>' + ic('plus') + '<span class="lb">ADD</span></button></div>' +
      '<div class="ns-list">' + (p.log.length ? p.log.slice().sort((a, b) => b.t - a.t).map(x => '<div class="past nq">' + ic('notes') + '<div><b>' + esc(fmt(x.t)) + '</b> ' + esc(x.x) + '</div><button class="btn sm" data-nsd="' + x.id + '" aria-label="delete" data-noic>' + ic('x') + '</button></div>').join('') : '<p class="mut">No history notes yet for this song.</p>') + '</div>' +
      (dn.length ? '<h4>FROM THE PRACTICE PLAN</h4><div class="ns-list">' + dn.map(d => '<div class="past nq">' + ic('notes') + '<div><b>DAY ' + (d.i + 1) + ' \u00B7 ' + esc(d.t) + '</b> ' + esc(d.x) + '</div></div>').join('') + '</div>' : '');
    $('#nsSel', el).onchange = e => { S.noteSong = e.target.value; save(); nsDraw(); };
    $('#nsOpen', el).onclick = () => { SG.cur = S.noteSong; save(); setTab('song'); };
    const add = () => { const v = $('#nsTx', el).value.trim(); if (!v) return; p.log.push({ id: 'n' + Date.now().toString(36), t: Date.now(), x: v }); save(); nsDraw(); toast('Song note save ho gaya'); };
    $('#nsAdd', el).onclick = add; $('#nsTx', el).onkeydown = e => { if (e.key === 'Enter') add(); };
    host.onclick = e => { const b = e.target.closest('[data-nsd]'); if (!b) return; p.log = p.log.filter(x => x.id !== b.dataset.nsd); save(); nsDraw(); };
  };
  nsDraw();
  const chips = [['all', 'ALL']].concat(STAGES.map(s => [s.id, s.short])).concat([['quick', 'QUICK']]);
  const drawChips = () => { $('#nFlt', el).innerHTML = chips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + (c[0] !== 'all' && c[0] !== 'quick' ? ic(c[0]) : '') + '<span class="lb">' + esc(c[1]) + '</span></button>').join(''); };
  drawChips(); draw();
  $('#nFlt', el).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; flt = b.dataset.f; drawChips(); draw(); };
  $('#nSearch', el).oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  const add = () => {
    const tx = $('#qnTx', el).value.trim(); if (!tx) return;
    (S.quick = S.quick || []).unshift({ id: 'q' + Date.now().toString(36), t: Date.now(), stage: $('#qnSt', el).value, text: tx });
    save(); $('#qnTx', el).value = ''; $('#nFocus', el).innerHTML = focus(); draw(); toast('Note save ho gaya');
  };
  $('#qnAdd', el).onclick = add; $('#qnTx', el).onkeydown = e => { if (e.key === 'Enter') add(); };
  $('#nList', el).onclick = e => { const b = e.target.closest('[data-qd]'); if (!b) return; S.quick = S.quick.filter(x => x.id !== b.dataset.qd); save(); draw(); };
};

/* ============ SETTINGS (wraps the data/sync page) ============ */
(function () {
  const base = PAGES.data;
  PAGES.settings = el => {
    const clean = base(el);
    const row = (id, label, hint, cls) => '<div class="srow"><div><b>' + label + '</b><small>' + hint + '</small></div><button class="btn sm ' + (cls || '') + '" id="' + id + '" data-noic>' + (cls === 'danger' ? 'CLEAR' : 'RUN') + '</button></div>';
    el.insertAdjacentHTML('afterbegin',
      '<section class="box"><h2>SETTINGS</h2></section><section class="box"><h3>APPEARANCE</h3>' +
      '<div class="throw"><label class="fld">STYLE<select class="thStyle"></select></label><label class="fld">COLOUR<select class="thPal"></select></label><label class="fld">MODE<select class="thMode"></select></label><label class="fld">LANGUAGE<select id="stLang" class="langSel"><option value="hi"' + (S.cfg.lang === 'en' ? '' : ' selected') + '>HINGLISH</option><option value="en"' + (S.cfg.lang === 'en' ? ' selected' : '') + '>ENGLISH</option></select></label></div>' +
      '<label class="chkl"><input type="checkbox" id="stMin"> Minimize the top bar (keeps only Tanpura / Metro / Tracks icons)</label>' +
      '<label class="fld">VOICE <select id="stVoice" class="vcSel"></select></label>' +
      '<label class="chkl"><input type="checkbox" id="stTip"> Show tips while a timer runs (KEEP IN MIND points slide in)</label>' +
      '<label class="chkl">Tip every <select id="stTipEvery"><option value="15">15 s</option><option value="25">25 s</option><option value="40">40 s</option><option value="60">60 s</option></select></label></section>' +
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
