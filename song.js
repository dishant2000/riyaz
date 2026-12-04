'use strict';
/* ============ 6 · SONG / SWARAMALIKA ============
   Each piece has its own list of steps (no calendar, no deadline): tick them off in any order, rename, add or remove them,
   and save your own steps as the default for every new piece. Dated history notes per piece live in NOTES. */
const SONG_DAYS = [
  ['STEP 1', 'Listen and understand'], ['STEP 2', 'Sing it slowly'], ['STEP 3', 'Record and review'], ['STEP 4', 'Fix the tricky parts'], ['STEP 5', 'Sing it with feeling']
];
const songTpl = () => (S.song.tpl && S.song.tpl.length ? S.song.tpl : SONG_DAYS.map(d => d[1]));
const songDayTitle = (p, i) => { const d = p.days[i]; return d && d.t != null ? d.t : (SONG_DAYS[i] ? SONG_DAYS[i][1] : 'Step ' + (i + 1)); };
TOOLS.song = box => {
  const SG = S.song; let recClean = null;
  const dayIdx = key => Math.floor((new Date(dkey() + 'T00:00:00') - new Date(key + 'T00:00:00')) / 864e5);
  const keys = () => Object.keys(SG.items).sort().reverse();
  function newPiece() {
    const k = dkey();
    if (!SG.items[k]) SG.items[k] = { id: k, type: 'SONG', title: '', by: '', raga: '', link: '', text: '', log: [], days: songTpl().map(t => ({ t: t, done: false, note: '' })) };
    SG.cur = k; save(); draw();
  }
  function progress(p) {
    const n = p.days.length, done = p.days.filter(d => d.done).length;
    const bar = $('.sgx-bar i', box); if (bar) bar.style.width = (n ? done / n * 100 : 0) + '%';
    const tg = $('.sgx-cnt', box); if (tg) tg.textContent = done + ' / ' + n + ' DONE';
  }
  const pieceLbl = (k, it) => (it.title || 'Untitled') + ' \u00B7 ' + it.days.filter(d => d.done).length + '/' + it.days.length + ' steps';
  const selMap = {}, detMap = {};
  const detOpen = p => detMap[p.id] != null ? detMap[p.id] : !p.title;
  /* steps: a simple checklist. Tick = done. Pencil = open the note for that step. Nothing is tied to a date. */
  function planHTML(p) {
    const n = p.days.length, done = p.days.filter(d => d.done).length, open = selMap[p.id];
    return '<div class="sgx-head"><h3>STEPS</h3><div class="sgx-prog"><span class="sgx-cnt tag big">' + done + ' / ' + n + ' DONE</span></div></div>' +
      '<div class="sgx-bar"><i style="width:' + (n ? done / n * 100 : 0) + '%"></i></div>' +
      '<ol class="st-list">' + p.days.map((d, i) => { const isOpen = open === i;
        return '<li class="st-i' + (d.done ? ' done' : '') + (isOpen ? ' open' : '') + '" data-i="' + i + '"><div class="st-r">' +
          '<button type="button" class="st-ck" data-d="' + i + '" data-noic aria-pressed="' + !!d.done + '" aria-label="' + (d.done ? 'Mark step not done' : 'Mark step done') + '">' + (d.done ? '✓' : '') + '</button>' +
          '<input class="st-t" type="text" data-dt="' + i + '" value="' + esc(songDayTitle(p, i)) + '" aria-label="Step ' + (i + 1) + '" maxlength="60" placeholder="Step">' +
          '<button type="button" class="st-n' + (d.note ? ' has' : '') + '" data-pd="' + i + '" data-noic aria-expanded="' + isOpen + '" aria-label="Note for this step">✎</button></div>' +
          (isOpen ? '<div class="st-b"><textarea data-dn="' + i + '" rows="3" placeholder="Note: what happened, what to fix">' + esc(d.note) + '</textarea><div class="sgd-sv"><span class="sv-st" data-sv>Saves as you type</span><button class="btn sm" data-rm="' + i + '" data-noic>REMOVE STEP</button></div></div>' : '') + '</li>'; }).join('') + '</ol>' +
      '<div class="st-add"><input id="st-new" type="text" maxlength="60" placeholder="Add your own step" aria-label="New step"><button class="btn sm hot" id="sg-add" data-noic>+ ADD</button></div>' +
      '<details class="pl-opts"><summary>MORE</summary><div class="sgx-acts"><button class="btn sm" id="sg-tpl" data-noic title="New pieces will start with these steps">SAVE THESE AS MY DEFAULT STEPS</button><button class="btn sm" id="sg-rst" data-noic>RESET TO SUGGESTED STEPS</button></div></details>';
  }
  const rePlan = () => { const p = SG.items[SG.cur], h = $('#sgPlan', box); if (p && h) { h.innerHTML = planHTML(p); bindPlan(); } };
  function draw() {
    if (recClean) { recClean(); recClean = null; }
    const ks = keys();
    if (!SG.cur || !SG.items[SG.cur]) SG.cur = ks[0] || null;
    const p = SG.cur ? SG.items[SG.cur] : null;
    let h = '<div class="sgx-top"><button class="btn hot" id="sg-new" data-noic>+ NEW PIECE</button>';
    if (ks.length) h += '<label class="sgx-sel"><span>PIECE</span><select id="sg-sel">' + ks.map(k => { const it = SG.items[k]; const dn = it.days.filter(d => d.done).length; return '<option value="' + k + '" ' + (k === SG.cur ? 'selected' : '') + '>' + esc(pieceLbl(k, it)) + '</option>'; }).join('') + '</select></label>';
    h += '</div>';
    if (!p) { box.innerHTML = h + '<p>No piece yet. Press <b>NEW PIECE</b>.</p>'; bind(); return; }
    if (!Array.isArray(p.log)) p.log = [];
    h += '<div class="sg-save ok" id="sgSv" role="status" aria-live="polite"><i></i><span>\u2713 Everything is saved automatically</span></div>' +
      '<section class="sgx-card" id="sgPlan">' + planHTML(p) + '</section>' +
      '<details class="sgx-card sgx-det"' + (detOpen(p) ? ' open' : '') + '><summary>PIECE DETAILS <small>' + esc([p.title, p.raga, p.by].filter(Boolean).join(' \u00B7 ') || 'give it a name') + '</small></summary><div class="sgx-meta">' +
      '<label>TYPE<select data-f="type">' + ['SONG', 'SWARAMALIKA', 'BANDISH', 'RAGA PIECE'].map(t => '<option ' + (p.type === t ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label class="w2">TITLE<input type="text" data-f="title" value="' + esc(p.title) + '" placeholder="Name of the song / swaramalika"></label>' +
      '<label>ARTIST / COMPOSER<input type="text" data-f="by" value="' + esc(p.by) + '"></label>' +
      '<label>THAAT / RAGA<input type="text" data-f="raga" value="' + esc(p.raga) + '" placeholder="e.g. Yaman, Bilawal"></label>' +
      '<label class="w2">LINK (YouTube etc.)<input type="text" data-f="link" value="' + esc(p.link) + '"></label></div>' +
      (p.link && /^https?:\/\//i.test(p.link) ? '<p class="sgx-lnk"><a href="' + esc(p.link) + '" target="_blank" rel="noopener">▶ OPEN LINK</a></p>' : '') + '</details>' +
      '<section class="sgx-card"><label class="fld">SWARAS / LYRICS<textarea data-f="text" rows="7" placeholder="Write swaras: Sa Re Ga | Ma Pa ...">' + esc(p.text) + '</textarea></label>' +
      '<div class="sgd-sv big"><span class="sv-st" data-sv>Saves as you type</span><button class="btn sm hot" data-sv-btn data-noic>SAVE NOTES</button></div><div class="sgx-acts"><button class="btn sm" id="sg-hist" data-noic>▸ OPEN IN SONGBOOK (' + p.log.length + ' notes)</button><button class="btn sm danger" id="sg-del" data-noic>DELETE PIECE</button></div></section>' +
      '<section class="sgx-card"><h3>RECORD</h3><div id="sg-rec"></div></section>';
    box.innerHTML = h; bind();
    recClean = recorderWidget($('#sg-rec', box));
  }
  function bindPlan() {
    const addStep = () => { const p = SG.items[SG.cur], inp = $('#st-new', box), t = (inp && inp.value.trim()) || 'New step'; p.days.push({ t: t, done: false, note: '' }); save(); rePlan(); const i2 = $('#st-new', box); if (i2) i2.focus(); };
    const add = $('#sg-add', box); if (add) add.onclick = addStep;
    const ni = $('#st-new', box); if (ni) ni.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); addStep(); } };
    const tp = $('#sg-tpl', box); if (tp) tp.onclick = () => { const p = SG.items[SG.cur]; SG.tpl = p.days.map((d, i) => songDayTitle(p, i)); save(); toast('Saved. New pieces will start with these ' + SG.tpl.length + ' steps.'); };
    const rs = $('#sg-rst', box); if (rs) rs.onclick = () => uiAsk('Reset to the suggested steps? Ticks and notes on the first steps stay.', { ok: 'RESET' }).then(y => { if (y) { const p = SG.items[SG.cur]; p.days = SONG_DAYS.map((d, i) => ({ t: d[1], done: p.days[i] ? p.days[i].done : false, note: p.days[i] ? p.days[i].note : '' })); selMap[p.id] = null; save(); rePlan(); } });
  }
  function bind() {
    bindPlan();
    const n = $('#sg-new', box); if (n) n.onclick = newPiece;
    const sel = $('#sg-sel', box); if (sel) sel.onchange = () => { SG.cur = sel.value; save(); draw(); };
    const del = $('#sg-del', box); if (del) del.onclick = () => uiAsk('Delete this piece and its notes?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete SG.items[SG.cur]; SG.cur = null; save(); draw(); } });
    const hi = $('#sg-hist', box); if (hi) hi.onclick = () => { S.noteSong = SG.cur; save(); setTab('notes'); setTimeout(() => { const e = document.getElementById('nSong'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); };
  }
  box.onclick = e => {
    const p = SG.items[SG.cur]; if (!p) return;
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const i = +rm.dataset.rm;
      if (p.days.length <= 1) { toast('Keep at least one step.'); return; }
      const go = () => { p.days.splice(i, 1); selMap[p.id] = null; save(); rePlan(); };
      if (p.days[i].note || p.days[i].done) uiAsk('Remove "' + songDayTitle(p, i) + '" and its note?', { ok: 'REMOVE', danger: 1 }).then(y => { if (y) go(); }); else go();
      return;
    }
    const ck = e.target.closest('.st-ck');
    if (ck) { const d = p.days[+ck.dataset.d]; d.done = !d.done; save(); rePlan(); return; }
    const pd = e.target.closest('[data-pd]');
    if (pd) { const i = +pd.dataset.pd; selMap[p.id] = selMap[p.id] === i ? null : i; rePlan(); const ta = $('.st-b textarea', box); if (ta) ta.focus(); }
  };
  box.oninput = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f) p[t.dataset.f] = t.value;
    else if (t.dataset.dn != null) p.days[+t.dataset.dn].note = t.value;
    else if (t.dataset.dt != null) p.days[+t.dataset.dt].t = t.value;
    else return;
    save(); flash(t);
  };
  /* visible save feedback: the field's own status line + one global chip at the top */
  const flash = t => {
    const g = $('#sgSv', box), host = t.closest('.sgd,.st-b,.sgx-card'), st = host && host.querySelector('[data-sv]');
    if (st) { st.textContent = 'Saving\u2026'; st.classList.remove('ok'); }
    if (g) { g.classList.remove('ok'); g.querySelector('span').textContent = 'Saving\u2026'; }
    clearTimeout(flash._t); flash._t = setTimeout(() => {
      const tm = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      if (st) { st.textContent = '\u2713 Saved ' + tm; st.classList.add('ok'); }
      if (g) { g.classList.add('ok'); g.querySelector('span').textContent = '\u2713 All changes saved \u00B7 ' + tm; }
    }, 450);
  };
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-sv-btn]'); if (!b) return; const host = b.closest('.sgd,.sgx-card'), ta = host && host.querySelector('textarea'); save();
    if (ta) flash(ta); toast('Saved'); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 400);
  });
  box.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('sgx-det')) { const p = SG.items[SG.cur]; if (p) detMap[p.id] = d.open; } }, true);
  box.onchange = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f === 'type') { p.type = t.value; save(); }
    else if (t.dataset.f === 'title' || t.dataset.f === 'link' || t.dataset.f === 'raga' || t.dataset.f === 'by') {
      /* no full redraw here: it would steal focus from the next field the person taps */
      save();
      const sm = $('.sgx-det>summary small', box); if (sm) sm.textContent = [p.title, p.raga, p.by].filter(Boolean).join(' \u00B7 ') || 'give it a name';
      const op = $('#sg-sel option:checked', box); if (op) op.textContent = pieceLbl(SG.cur, p);
      if (t.dataset.f === 'link') { let l = $('.sgx-lnk', box); const ok = /^https?:\/\//i.test(p.link); if (!ok && l) l.remove(); else if (ok) { if (!l) { l = document.createElement('p'); l.className = 'sgx-lnk'; $('.sgx-meta', box).after(l); } l.innerHTML = '<a href="' + esc(p.link) + '" target="_blank" rel="noopener">\u25B6 OPEN LINK</a>'; } }
    }
  };
  draw();
  return () => { if (recClean) recClean(); };
};
