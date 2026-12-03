'use strict';
/* ============ 6 · SONG / SWARAMALIKA OF THE WEEK ============ */
const SONG_DAYS = [
  ['DAY 1', 'Listen & understand'], ['DAY 2', 'Sing & record'], ['DAY 3', 'Review mistakes'], ['DAY 4', 'Correct & re-record'],
  ['DAY 5', 'Refine technique'], ['DAY 6', 'Add expression'], ['DAY 7', 'Final recording']
];
TOOLS.song = box => {
  const SG = S.song; let recClean = null;
  const dayIdx = key => Math.floor((new Date(dkey() + 'T00:00:00') - new Date(key + 'T00:00:00')) / 864e5);
  const keys = () => Object.keys(SG.items).sort().reverse();
  function newPiece() {
    const k = dkey();
    if (!SG.items[k]) SG.items[k] = { id: k, type: 'SONG', title: '', by: '', raga: '', link: '', text: '', days: SONG_DAYS.map(() => ({ done: false, note: '' })) };
    SG.cur = k; save(); draw();
  }
  function draw() {
    if (recClean) { recClean(); recClean = null; }
    const ks = keys();
    if (!SG.cur || !SG.items[SG.cur]) SG.cur = ks[0] || null;
    const p = SG.cur ? SG.items[SG.cur] : null;
    let h = '<div class="row"><button class="btn hot" id="sg-new">+ NEW PIECE (starts today)</button>';
    if (ks.length) h += '<label><b>PIECE</b> <select id="sg-sel">' + ks.map(k => { const it = SG.items[k]; const dn = it.days.filter(d => d.done).length; return '<option value="' + k + '" ' + (k === SG.cur ? 'selected' : '') + '>' + esc(k + ' · ' + (it.title || 'untitled') + ' · ' + dn + '/7') + '</option>'; }).join('') + '</select></label>';
    h += '</div>';
    if (!p) { box.innerHTML = h + '<p>No piece yet. Pick this week\u2019s song or swaramalika and press <b>NEW PIECE</b>. Each piece comes with a 7-day plan (as in the PPT), notes and recordings.</p>'; bind(); return; }
    const idx = dayIdx(p.id), done = p.days.filter(d => d.done).length;
    h += '<div class="ctl">' +
      '<label>TYPE<select data-f="type">' + ['SONG', 'SWARAMALIKA', 'BANDISH', 'RAGA PIECE'].map(t => '<option ' + (p.type === t ? 'selected' : '') + '>' + t + '</option>').join('') + '</select></label>' +
      '<label>TITLE<input type="text" data-f="title" value="' + esc(p.title) + '" placeholder="Name of the song / swaramalika"></label>' +
      '<label>ARTIST / COMPOSER<input type="text" data-f="by" value="' + esc(p.by) + '"></label>' +
      '<label>THAAT / RAGA<input type="text" data-f="raga" value="' + esc(p.raga) + '" placeholder="e.g. Yaman, Bilawal"></label>' +
      '<label>LINK (YouTube etc.)<input type="text" data-f="link" value="' + esc(p.link) + '"></label></div>' +
      (p.link && /^https?:\/\//i.test(p.link) ? '<p><a href="' + esc(p.link) + '" target="_blank" rel="noopener">▶ OPEN LINK</a></p>' : '') +
      '<label class="fld">SWARA NOTATION / LYRICS / MY NOTES<textarea data-f="text" rows="6" placeholder="Write swaras: Sa Re Ga | Ma Pa ...">' + esc(p.text) + '</textarea></label>' +
      '<div class="row"><span class="tag big">' + done + ' / 7 DAYS DONE</span><span class="tag">' + (idx >= 0 && idx <= 6 ? 'TODAY = DAY ' + (idx + 1) : idx < 0 ? 'STARTS ' + p.id : 'WEEK OVER (' + idx + ' days ago)') + '</span><button class="btn sm" id="sg-del">DELETE PIECE</button></div>' +
      '<div class="days">' + SONG_DAYS.map((d, i) => '<div class="day ' + (i === idx ? 'today' : '') + '"><h4><span>' + d[0] + (i === idx ? ' ◀ AAJ' : '') + '</span><input type="checkbox" data-d="' + i + '" ' + (p.days[i].done ? 'checked' : '') + '></h4><b>' + d[1] + '</b>' +
        '<textarea data-dn="' + i + '" rows="3" placeholder="What happened, what went wrong...">' + esc(p.days[i].note) + '</textarea></div>').join('') + '</div>' +
      '<h4>RECORD</h4><div id="sg-rec"></div>';
    box.innerHTML = h; bind();
    recClean = recorderWidget($('#sg-rec', box));
  }
  function bind() {
    const n = $('#sg-new', box); if (n) n.onclick = newPiece;
    const sel = $('#sg-sel', box); if (sel) sel.onchange = () => { SG.cur = sel.value; save(); draw(); };
    const del = $('#sg-del', box); if (del) del.onclick = () => uiAsk('Delete this piece and its notes?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete SG.items[SG.cur]; SG.cur = null; save(); draw(); } });
  }
  box.oninput = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f) p[t.dataset.f] = t.value; else if (t.dataset.dn != null) p.days[+t.dataset.dn].note = t.value; else return;
    save();
  };
  box.onchange = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.f === 'type') { p.type = t.value; save(); } else if (t.dataset.f === 'title' || t.dataset.f === 'link') { save(); draw(); }
    else if (t.dataset.d != null) {
      p.days[+t.dataset.d].done = t.checked; save();
      const tg = $('.tag.big', box); if (tg) tg.textContent = p.days.filter(d => d.done).length + ' / 7 DAYS DONE';
    }
  };
  draw();
  return () => { if (recClean) recClean(); };
};
