'use strict';
/* ============ 6 · SONG / SWARAMALIKA ============
   Several pieces can be in progress at once. One row of chips switches between them.
   A piece = name (+ optional type / raga / artist / link), a short checklist of steps, the swaras or lyrics, dated notes and recordings.
   Everything saves as you type. */
const SONG_DAYS = [
  ['STEP 1', 'Listen and understand'], ['STEP 2', 'Sing it slowly'], ['STEP 3', 'Record and review'], ['STEP 4', 'Fix the tricky parts'], ['STEP 5', 'Sing it with feeling']
];
const songTpl = () => (S.song.tpl && S.song.tpl.length ? S.song.tpl : SONG_DAYS.map(d => d[1]));
const songDayTitle = (p, i) => { const d = p.days[i]; return d && d.t != null ? d.t : (SONG_DAYS[i] ? SONG_DAYS[i][1] : 'Step ' + (i + 1)); };
TOOLS.song = box => {
  const SG = S.song; let recClean = null, stepOpen = null, moreOpen = false;
  const done = p => p.days.filter(d => d.done).length;
  const finished = p => p.days.length && done(p) >= p.days.length;
  /* in-progress pieces first (newest first), finished ones after */
  const keys = () => Object.keys(SG.items).sort((a, b) => (finished(SG.items[a]) - finished(SG.items[b])) || b.localeCompare(a));
  function newPiece() {
    const k = dkey() + '-' + Date.now().toString(36);
    SG.items[k] = { id: k, type: 'SONG', title: '', by: '', raga: '', link: '', text: '', log: [], days: songTpl().map(t => ({ t: t, done: false, note: '' })) };
    SG.cur = k; moreOpen = false; save(); draw();
    const t = $('#sgTitle', box); if (t) t.focus();
  }
  const chip = (k, it) => '<button type="button" class="sgp' + (k === SG.cur ? ' on' : '') + (finished(it) ? ' fin' : '') + '" data-pc="' + k + '" data-noic><b>' + esc(it.title || 'Untitled') + '</b><small>' + (finished(it) ? '✓ learnt' : done(it) + '/' + it.days.length) + '</small></button>';
  function stepsHTML(p) {
    return '<div class="sg-h"><h3>STEPS</h3><span class="mut sg-cnt">' + done(p) + ' of ' + p.days.length + '</span></div>' +
      '<ol class="st-list">' + p.days.map((d, i) => { const isOpen = stepOpen === i;
        return '<li class="st-i' + (d.done ? ' done' : '') + (isOpen ? ' open' : '') + '"><div class="st-r">' +
          '<button type="button" class="st-ck" data-d="' + i + '" data-noic aria-pressed="' + !!d.done + '" aria-label="' + (d.done ? 'Mark step not done' : 'Mark step done') + '">' + (d.done ? '✓' : '') + '</button>' +
          '<input class="st-t" type="text" data-dt="' + i + '" value="' + esc(songDayTitle(p, i)) + '" aria-label="Step ' + (i + 1) + '" maxlength="60" placeholder="Step">' +
          '<button type="button" class="st-n' + (d.note ? ' has' : '') + '" data-pd="' + i + '" data-noic aria-expanded="' + isOpen + '" aria-label="Note or remove">⋯</button></div>' +
          (isOpen ? '<div class="st-b"><textarea data-dn="' + i + '" rows="2" placeholder="Note for this step (optional)">' + esc(d.note) + '</textarea><div class="st-bb"><button class="btn sm hot" data-pd="' + i + '" data-noic>DONE \u2713</button><button class="btn sm" data-rm="' + i + '" data-noic>REMOVE STEP</button></div></div>' : '') + '</li>'; }).join('') + '</ol>' +
      '<div class="st-add"><input id="st-new" type="text" maxlength="60" placeholder="+ Add a step" aria-label="New step"></div>';
  }
  const reSteps = () => { const p = SG.items[SG.cur], h = $('#sgSteps', box); if (p && h) h.innerHTML = stepsHTML(p); bindSteps(); refreshChip(); };
  const refreshChip = () => { const p = SG.items[SG.cur], c = $('.sgp.on', box); if (p && c) { c.classList.toggle('fin', !!finished(p)); c.querySelector('b').textContent = p.title || 'Untitled'; c.querySelector('small').textContent = finished(p) ? '✓ learnt' : done(p) + '/' + p.days.length; } };
  function draw() {
    if (recClean) { recClean(); recClean = null; }
    const ks = keys();
    if (!SG.cur || !SG.items[SG.cur]) SG.cur = ks[0] || null;
    const p = SG.cur ? SG.items[SG.cur] : null;
    const bar = '<div class="sgp-row" role="tablist" aria-label="Your pieces">' + ks.map(k => chip(k, SG.items[k])).join('') + '<button type="button" class="sgp add" id="sg-new" data-noic>+ New</button></div>';
    if (!p) { box.innerHTML = bar + '<p class="mut sg-empty">Add a song or swaramalika you are learning. You can keep several going at once.</p>'; bind(); return; }
    if (!Array.isArray(p.log)) p.log = [];
    const meta = [p.type && p.type !== 'SONG' ? p.type : '', p.raga, p.by].filter(Boolean).join(' · ');
    box.innerHTML = bar +
      '<div class="sg-piece">' +
      '<input id="sgTitle" class="sg-title" type="text" data-f="title" value="' + esc(p.title) + '" placeholder="Song name" maxlength="80" aria-label="Piece name">' +
      '<button type="button" class="sg-meta" id="sgMore" data-noic aria-expanded="' + moreOpen + '">' + (meta ? esc(meta) : 'Add raga, artist, link') + ' ' + (moreOpen ? '▴' : '▾') + '</button>' +
      (p.link && /^https?:\/\//i.test(p.link) ? ' <a class="sg-lnk" href="' + esc(p.link) + '" target="_blank" rel="noopener">▶ Listen</a>' : '') +
      '<div class="sg-more"' + (moreOpen ? '' : ' hidden') + '>' +
      '<label>TYPE<select data-f="type">' + ['SONG', 'SWARAMALIKA', 'BANDISH', 'RAGA PIECE'].map(t => '<option ' + (p.type === t ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label>RAGA / THAAT<input type="text" data-f="raga" value="' + esc(p.raga) + '" placeholder="e.g. Yaman"></label>' +
      '<label>ARTIST<input type="text" data-f="by" value="' + esc(p.by) + '"></label>' +
      '<label>LINK<input type="url" data-f="link" value="' + esc(p.link) + '" placeholder="YouTube etc."></label>' +
      '<button class="btn sm danger" id="sg-del" data-noic>DELETE PIECE</button></div></div>' +
      '<div id="sgSteps">' + stepsHTML(p) + '</div>' +
      '<label class="fld sg-tx">SWARAS / LYRICS<textarea data-f="text" rows="6" placeholder="Sa Re Ga | Ma Pa …">' + esc(p.text) + '</textarea></label>' +
      '<details class="sg-fold" id="sgNotes"><summary>NOTES <span class="mut">' + (p.log.length || '') + '</span></summary><div class="nb-compose"><textarea id="sgNt" rows="2" maxlength="400" placeholder="What improved, what to fix, what your teacher said"></textarea><button class="btn sm hot" id="sgNtAdd" data-noic>ADD</button></div>' +
      '<ul class="sg-log">' + p.log.slice().sort((a, b) => b.t - a.t).map(x => '<li><small>' + new Date(x.t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + '</small><span>' + esc(x.x) + '</span><button class="nb-ib" data-ld="' + x.id + '" data-noic aria-label="Delete note">×</button></li>').join('') + '</ul></details>' +
      '<details class="sg-fold"><summary>RECORD</summary><div id="sg-rec"></div></details>';
    bind();
    recClean = recorderWidget($('#sg-rec', box));
  }
  function bindSteps() {
    const ni = $('#st-new', box); if (!ni) return;
    ni.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const t = ni.value.trim(); if (!t) return; SG.items[SG.cur].days.push({ t: t, done: false, note: '' }); save(); reSteps(); const i2 = $('#st-new', box); if (i2) i2.focus(); };
    ni.onblur = () => { const t = ni.value.trim(); if (t) { SG.items[SG.cur].days.push({ t: t, done: false, note: '' }); save(); reSteps(); } };
  }
  function bind() {
    bindSteps();
    const n = $('#sg-new', box); if (n) n.onclick = newPiece;
    const del = $('#sg-del', box); if (del) del.onclick = () => uiAsk('Delete this piece, its steps and notes?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete SG.items[SG.cur]; SG.cur = null; save(); draw(); } });
    const mo = $('#sgMore', box); if (mo) mo.onclick = () => { moreOpen = !moreOpen; draw(); };
    const na = $('#sgNtAdd', box); if (na) na.onclick = () => { const t = $('#sgNt', box), v = t.value.trim(); if (!v) return; SG.items[SG.cur].log.push({ id: 'n' + Date.now().toString(36), t: Date.now(), x: v }); save(); draw(); const d = $('#sgNotes', box); if (d) d.open = true; toast('Note added'); };
  }
  box.onclick = e => {
    const pc = e.target.closest('[data-pc]'); if (pc) { SG.cur = pc.dataset.pc; stepOpen = null; moreOpen = false; save(); draw(); return; }
    const p = SG.items[SG.cur]; if (!p) return;
    const ld = e.target.closest('[data-ld]'); if (ld) { uiAsk('Delete this note?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { p.log = p.log.filter(x => x.id !== ld.dataset.ld); save(); draw(); const d = $('#sgNotes', box); if (d) d.open = true; } }); return; }
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const i = +rm.dataset.rm;
      if (p.days.length <= 1) { toast('Keep at least one step.'); return; }
      const go = () => { p.days.splice(i, 1); stepOpen = null; save(); reSteps(); };
      if (p.days[i].note || p.days[i].done) uiAsk('Remove "' + songDayTitle(p, i) + '"?', { ok: 'REMOVE', danger: 1 }).then(y => { if (y) go(); }); else go();
      return;
    }
    const ck = e.target.closest('.st-ck');
    if (ck) { const d = p.days[+ck.dataset.d]; d.done = !d.done; save(); reSteps(); if (finished(p)) toast('All steps done. Piece learnt!'); return; }
    const pd = e.target.closest('[data-pd]');
    if (pd) { const i = +pd.dataset.pd; stepOpen = stepOpen === i ? null : i; reSteps(); const ta = $('.st-b textarea', box); if (ta) ta.focus(); }
  };
  box.oninput = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f) p[t.dataset.f] = t.value;
    else if (t.dataset.dn != null) p.days[+t.dataset.dn].note = t.value;
    else if (t.dataset.dt != null) p.days[+t.dataset.dt].t = t.value;
    else return;
    save();
    if (t.dataset.f === 'title') refreshChip();
  };
  box.onchange = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f === 'type') { p.type = t.value; save(); }
    if (t.dataset.f === 'link' || t.dataset.f === 'raga' || t.dataset.f === 'by' || t.dataset.f === 'type') { const m = $('#sgMore', box); if (m) m.textContent = ([p.type && p.type !== 'SONG' ? p.type : '', p.raga, p.by].filter(Boolean).join(' · ') || 'Add raga, artist, link') + ' ▴'; }
  };
  draw();
  return () => { if (recClean) recClean(); };
};
