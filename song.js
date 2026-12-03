'use strict';
/* ============ 6 · SONG / SWARAMALIKA OF THE WEEK ============
   Each piece has its own practice plan. It starts as the 7-day plan, but days can be renamed, added, removed,
   and your own plan can be saved as the default for every new piece. Dated history notes per piece live in NOTES. */
const SONG_DAYS = [
  ['DAY 1', 'Listen & understand'], ['DAY 2', 'Sing & record'], ['DAY 3', 'Review mistakes'], ['DAY 4', 'Correct & re-record'],
  ['DAY 5', 'Refine technique'], ['DAY 6', 'Add expression'], ['DAY 7', 'Final recording']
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
  const status = (p, idx) => idx < 0 ? 'STARTS ' + p.id : idx < p.days.length ? 'TODAY = DAY ' + (idx + 1) : 'PLAN OVER (' + (idx - p.days.length + 1) + ' days ago)';
  function progress(p) {
    const n = p.days.length, done = p.days.filter(d => d.done).length;
    const bar = $('.sgx-bar i', box); if (bar) bar.style.width = (n ? done / n * 100 : 0) + '%';
    const tg = $('.sgx-cnt', box); if (tg) tg.textContent = done + ' / ' + n + ' DAYS DONE';
  }
  function draw() {
    if (recClean) { recClean(); recClean = null; }
    const ks = keys();
    if (!SG.cur || !SG.items[SG.cur]) SG.cur = ks[0] || null;
    const p = SG.cur ? SG.items[SG.cur] : null;
    let h = '<div class="sgx-top"><button class="btn hot" id="sg-new" data-noic>+ NEW PIECE <small>(starts today)</small></button>';
    if (ks.length) h += '<label class="sgx-sel"><span>PIECE</span><select id="sg-sel">' + ks.map(k => { const it = SG.items[k]; const dn = it.days.filter(d => d.done).length; return '<option value="' + k + '" ' + (k === SG.cur ? 'selected' : '') + '>' + esc(k + ' · ' + (it.title || 'untitled') + ' · ' + dn + '/' + it.days.length) + '</option>'; }).join('') + '</select></label>';
    h += '</div>';
    if (!p) { box.innerHTML = h + '<p>No piece yet. Pick this week’s song or swaramalika and press <b>NEW PIECE</b>. Each piece gets a practice plan (7 days by default, fully editable), notes and recordings.</p>'; bind(); return; }
    if (!Array.isArray(p.log)) p.log = [];
    const idx = dayIdx(p.id), n = p.days.length, done = p.days.filter(d => d.done).length;
    h += '<section class="sgx-card"><div class="sgx-meta">' +
      '<label>TYPE<select data-f="type">' + ['SONG', 'SWARAMALIKA', 'BANDISH', 'RAGA PIECE'].map(t => '<option ' + (p.type === t ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label class="w2">TITLE<input type="text" data-f="title" value="' + esc(p.title) + '" placeholder="Name of the song / swaramalika"></label>' +
      '<label>ARTIST / COMPOSER<input type="text" data-f="by" value="' + esc(p.by) + '"></label>' +
      '<label>THAAT / RAGA<input type="text" data-f="raga" value="' + esc(p.raga) + '" placeholder="e.g. Yaman, Bilawal"></label>' +
      '<label class="w2">LINK (YouTube etc.)<input type="text" data-f="link" value="' + esc(p.link) + '"></label></div>' +
      (p.link && /^https?:\/\//i.test(p.link) ? '<p class="sgx-lnk"><a href="' + esc(p.link) + '" target="_blank" rel="noopener">▶ OPEN LINK</a></p>' : '') + '</section>' +
      '<section class="sgx-card"><div class="sgx-head"><h3>PRACTICE PLAN</h3><div class="sgx-prog"><span class="sgx-cnt tag big">' + done + ' / ' + n + ' DAYS DONE</span><span class="tag">' + status(p, idx) + '</span></div></div>' +
      '<div class="sgx-bar"><i style="width:' + (n ? done / n * 100 : 0) + '%"></i></div>' +
      '<div class="sgx-days">' + p.days.map((d, i) => '<div class="sgd' + (i === idx ? ' today' : '') + (d.done ? ' done' : '') + '" data-i="' + i + '">' +
        '<div class="sgd-h"><span class="sgd-n">DAY ' + (i + 1) + '</span>' + (i === idx ? '<span class="sgd-today">TODAY</span>' : '') + '<button class="sgd-x" data-rm="' + i + '" title="Remove this day" aria-label="Remove day ' + (i + 1) + '" data-noic>✕</button></div>' +
        '<input class="sgd-t" type="text" data-dt="' + i + '" value="' + esc(songDayTitle(p, i)) + '" aria-label="Day ' + (i + 1) + ' title" maxlength="60">' +
        '<textarea data-dn="' + i + '" rows="3" placeholder="What happened, what went wrong...">' + esc(d.note) + '</textarea>' +
        '<button class="sgd-ok" data-d="' + i + '" data-noic>' + (d.done ? '✓ DONE' : 'MARK DONE') + '</button></div>').join('') + '</div>' +
      '<div class="sgx-acts"><button class="btn sm" id="sg-add" data-noic>+ ADD DAY</button><button class="btn sm" id="sg-tpl" data-noic title="New pieces will start with this plan">SAVE AS MY DEFAULT PLAN</button><button class="btn sm" id="sg-rst" data-noic>RESET TO 7 DAYS</button></div></section>' +
      '<section class="sgx-card"><label class="fld">SWARA NOTATION / LYRICS / MY NOTES<textarea data-f="text" rows="7" placeholder="Write swaras: Sa Re Ga | Ma Pa ...">' + esc(p.text) + '</textarea></label>' +
      '<div class="sgx-acts"><button class="btn sm" id="sg-hist" data-noic>▸ HISTORY NOTES (' + p.log.length + ') in NOTES</button><button class="btn sm danger" id="sg-del" data-noic>DELETE PIECE</button></div></section>' +
      '<section class="sgx-card"><h3>RECORD</h3><div id="sg-rec"></div></section>';
    box.innerHTML = h; bind();
    recClean = recorderWidget($('#sg-rec', box));
  }
  function bind() {
    const n = $('#sg-new', box); if (n) n.onclick = newPiece;
    const sel = $('#sg-sel', box); if (sel) sel.onchange = () => { SG.cur = sel.value; save(); draw(); };
    const del = $('#sg-del', box); if (del) del.onclick = () => uiAsk('Delete this piece and its notes?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete SG.items[SG.cur]; SG.cur = null; save(); draw(); } });
    const add = $('#sg-add', box); if (add) add.onclick = () => { const p = SG.items[SG.cur]; p.days.push({ t: 'New step', done: false, note: '' }); save(); draw(); const t = box.querySelectorAll('.sgd-t'); if (t.length) { const l = t[t.length - 1]; l.focus(); l.select(); } };
    const tp = $('#sg-tpl', box); if (tp) tp.onclick = () => { const p = SG.items[SG.cur]; SG.tpl = p.days.map((d, i) => songDayTitle(p, i)); save(); toast('Ye plan ab har naye piece ka default hai (' + SG.tpl.length + ' days).'); };
    const rs = $('#sg-rst', box); if (rs) rs.onclick = () => uiAsk('Reset this piece to the standard 7-day plan? Your notes in days 1-7 stay.', { ok: 'RESET' }).then(y => { if (y) { const p = SG.items[SG.cur]; p.days = SONG_DAYS.map((d, i) => ({ t: d[1], done: p.days[i] ? p.days[i].done : false, note: p.days[i] ? p.days[i].note : '' })); save(); draw(); } });
    const hi = $('#sg-hist', box); if (hi) hi.onclick = () => { S.noteSong = SG.cur; save(); setTab('notes'); setTimeout(() => { const e = document.getElementById('nSong'); if (e) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 150); };
  }
  box.onclick = e => {
    const p = SG.items[SG.cur]; if (!p) return;
    const rm = e.target.closest('[data-rm]');
    if (rm) {
      const i = +rm.dataset.rm;
      if (p.days.length <= 1) { toast('Kam se kam 1 din rakhna padega.'); return; }
      const go = () => { p.days.splice(i, 1); save(); draw(); };
      if (p.days[i].note || p.days[i].done) uiAsk('Remove DAY ' + (i + 1) + ' (' + songDayTitle(p, i) + ') and its note?', { ok: 'REMOVE', danger: 1 }).then(y => { if (y) go(); }); else go();
      return;
    }
    const ok = e.target.closest('.sgd-ok');
    if (ok) {
      const i = +ok.dataset.d, d = p.days[i]; d.done = !d.done; save();
      ok.textContent = d.done ? '✓ DONE' : 'MARK DONE'; ok.closest('.sgd').classList.toggle('done', d.done); progress(p);
    }
  };
  box.oninput = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f) p[t.dataset.f] = t.value;
    else if (t.dataset.dn != null) p.days[+t.dataset.dn].note = t.value;
    else if (t.dataset.dt != null) p.days[+t.dataset.dt].t = t.value;
    else return;
    save();
  };
  box.onchange = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f === 'type') { p.type = t.value; save(); } else if (t.dataset.f === 'title' || t.dataset.f === 'link') { save(); draw(); }
  };
  draw();
  return () => { if (recClean) recClean(); };
};
