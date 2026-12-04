'use strict';
/* ============ DAY SHEET: every riyaz sitting of one date, editable ============
   Opened from the calendar (tap a day) and from the "today" chips. A day can hold many sessions:
   each has a name, a start time, minutes per stage and its own feel/improve/next/rating notes. Add a forgotten sitting, fix minutes, delete one. */
window.DaySheet = (function () {
  const mins = se => Math.round(Object.values(se.secs || {}).reduce((a, b) => a + b, 0) / 60);
  const hhmm = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const atTime = (key, hm) => { const p = key.split('-').map(Number), q = (hm || '07:00').split(':').map(Number); return new Date(p[0], p[1] - 1, p[2], q[0] || 0, q[1] || 0).getTime(); };
  function finalize(key) {
    const d = S.days[key]; if (!d) return; sessSync(d);
    Object.keys(d.secs).forEach(id => { if (d.secs[id] > 0 && id !== 'manual') d.done[id] = true; });
    STAGES.forEach(st => { if (d.done[st.id] && !d.secs[st.id] && !(d.sessions || []).length) delete d.done[st.id]; });
    save();
  }
  function open(key, onClose) {
    let bk = document.getElementById('daySheet'); if (bk) bk.remove();
    bk = document.createElement('div'); bk.id = 'daySheet'; bk.className = 'dlg-back';
    const nm = new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
    const list = () => { const d = S.days[key]; return d ? sessList(d).slice().sort((a, b) => a.t - b.t) : []; };
    const draw = keep => {
      const L = list(), tot = L.reduce((a, se) => a + mins(se), 0);
      bk.innerHTML = '<div class="box dlg ds" role="dialog" aria-modal="true"><div class="ds-h"><h3>' + esc(nm) + '</h3><span class="tag">' + tot + ' MIN</span><button class="ds-x" data-ds="close" data-noic aria-label="Close">✕</button></div>' +
        (L.length ? L.map((se, i) => {
          const ids = STAGES.filter(st => (se.secs && se.secs[st.id] > 0) || hasNote(se.notes && se.notes[st.id])), rest = STAGES.filter(st => !ids.includes(st));
          return '<details class="sesc" data-s="' + se.id + '"' + (keep === se.id || L.length === 1 ? ' open' : '') + '><summary><b>' + esc(se.name || ('Session ' + (i + 1))) + '</b><span class="mut">' + hhmm(se.t) + ' · ' + mins(se) + ' min</span></summary>' +
            '<div class="ds-row"><input data-f="name" type="text" maxlength="40" placeholder="Name (Morning, Evening...)" value="' + esc(se.name || '') + '"><input data-f="time" type="time" value="' + hhmm(se.t) + '" aria-label="Start time"></div>' +
            ids.map(st => { const n = (se.notes && se.notes[st.id]) || {};
              return '<div class="ds-st" data-st="' + st.id + '"><div class="ds-sth"><b>' + esc(st.short) + '</b><span class="stp"><button class="btn sm" data-ds="m-" data-noic>−</button><input data-f="min" type="number" min="0" max="300" value="' + Math.round(((se.secs && se.secs[st.id]) || 0) / 60) + '"><button class="btn sm" data-ds="m+" data-noic>+</button><i>MIN</i></span></div>' +
                '<details class="ds-nt"' + (hasNote(n) ? ' open' : '') + '><summary>NOTES' + (n.rating ? ' · ' + n.rating + '/5' : '') + '</summary>' +
                '<textarea data-n="feel" rows="2" placeholder="How did it feel?">' + esc(n.feel || '') + '</textarea><textarea data-n="improve" rows="2" placeholder="What improved?">' + esc(n.improve || '') + '</textarea><textarea data-n="next" rows="2" placeholder="For tomorrow">' + esc(n.next || '') + '</textarea>' +
                '<div class="row">' + [1, 2, 3, 4, 5].map(r => '<button class="btn sm ' + (n.rating === r ? 'on' : '') + '" data-ds="rate" data-r="' + r + '" data-noic>' + r + '</button>').join('') + '</div></details></div>'; }).join('') +
            (rest.length ? '<select data-ds="addst" aria-label="Add stage"><option value="">+ STAGE</option>' + rest.map(st => '<option value="' + st.id + '">' + esc(st.short) + '</option>').join('') + '</select>' : '') +
            '<button class="btn sm danger" data-ds="del" data-noic>DELETE SESSION</button></details>'; }).join('') : '<p class="mut">No session this day.</p>') +
        '<div class="row"><button class="btn hot" data-ds="add" data-noic>+ ADD SESSION</button></div></div>';
    };
    const ctx = t => { const c = t.closest('.sesc'); if (!c) return null; const d = S.days[key]; return d ? { c: c, d: d, se: sessList(d).find(x => x.id === c.dataset.s) } : null; };
    const close = () => { document.removeEventListener('keydown', kd); bk.classList.add('out'); setTimeout(() => bk.remove(), 170); if (onClose) onClose(); else if (typeof setTab === 'function') { const y = window.scrollY; setTab('today', false); window.scrollTo(0, y); } };
    const kd = e => { if (e.key === 'Escape') close(); }; document.addEventListener('keydown', kd);
    bk.addEventListener('click', async e => {
      if (e.target === bk) { close(); return; }
      const b = e.target.closest('[data-ds]'); if (!b) return; const a = b.dataset.ds;
      if (a === 'close') { close(); return; }
      if (a === 'add') { const d = D(key); sessList(d); const se = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), t: key === dkey() ? Date.now() : atTime(key, '07:00'), name: '', secs: {}, notes: {} }; d.sessions.push(se); if (key === dkey()) d.cur = se.id; save(); draw(se.id); return; }
      const x = ctx(b); if (!x || !x.se) return;
      if (a === 'del') { if (!(await uiAsk('Delete this session with its minutes and notes?', { ok: 'DELETE', danger: 1 }))) return; x.d.sessions = x.d.sessions.filter(s => s !== x.se); if (x.d.cur === x.se.id) x.d.cur = (x.d.sessions[x.d.sessions.length - 1] || {}).id; STAGES.forEach(st => { delete x.d.done[st.id]; }); finalize(key); draw(); return; }
      if (a === 'm-' || a === 'm+') { const id = b.closest('[data-st]').dataset.st, v = Math.max(0, Math.round((x.se.secs[id] || 0) / 60) + (a === 'm+' ? 1 : -1)); if (v) x.se.secs[id] = v * 60; else delete x.se.secs[id]; finalize(key); draw(x.se.id); return; }
      if (a === 'rate') { const id = b.closest('[data-st]').dataset.st, n = x.se.notes[id] = x.se.notes[id] || { feel: '', improve: '', next: '', rating: 0 }; n.rating = n.rating === +b.dataset.r ? 0 : +b.dataset.r; finalize(key); draw(x.se.id); }
    });
    bk.addEventListener('change', e => {
      const t = e.target, x = ctx(t); if (!x || !x.se) return;
      if (t.dataset.ds === 'addst' && t.value) { x.se.secs[t.value] = 300; finalize(key); draw(x.se.id); return; }
      if (t.dataset.f === 'min') { const id = t.closest('[data-st]').dataset.st, v = Math.max(0, Math.round(+t.value || 0)); if (v) x.se.secs[id] = v * 60; else delete x.se.secs[id]; finalize(key); draw(x.se.id); }
      if (t.dataset.f === 'time' && t.value) { x.se.t = atTime(key, t.value); save(); }
    });
    bk.addEventListener('input', e => {
      const t = e.target, x = ctx(t); if (!x || !x.se) return;
      if (t.dataset.f === 'name') { x.se.name = t.value; save(); }
      else if (t.dataset.n) { const id = t.closest('[data-st]').dataset.st; (x.se.notes[id] = x.se.notes[id] || { feel: '', improve: '', next: '', rating: 0 })[t.dataset.n] = t.value; sessSync(x.d); save(); }
    });
    draw(); document.body.appendChild(bk);
  }
  return { open: open, finalize: finalize };
})();
