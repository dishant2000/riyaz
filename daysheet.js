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
  function open(key, onClose, only) {
    let bk = document.getElementById('daySheet'); if (bk) bk.remove();
    bk = document.createElement('div'); bk.id = 'daySheet'; bk.className = 'dlg-back';
    const nm = new Date(key + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' });
    const list = () => { const d = S.days[key]; const all = d ? sessList(d).slice().sort((a, b) => a.t - b.t) : []; return only ? all.filter(x => x.id === only) : all; };
    const sIdx = se => { const d = S.days[key], A = d ? sessList(d).filter(x => Object.keys(x.secs || {}).length || x === se).sort((a, b) => a.t - b.t) : []; return Math.max(0, A.indexOf(se)); };
    const draw = keep => {
      const L = list(), tot = L.reduce((a, se) => a + mins(se), 0);
      bk.innerHTML = '<div class="box dlg ds" role="dialog" aria-modal="true"><div class="ds-h"><h3>' + esc(nm) + '</h3><span class="tag">' + tot + ' MIN</span><button class="ds-x" data-ds="close" data-noic aria-label="Close">✕</button></div>' +
        (L.length ? L.map((se, i) => {
          const ids = STAGES.filter(st => (se.secs && se.secs[st.id] > 0) || hasNote(se.notes && se.notes[st.id])), rest = STAGES.filter(st => !ids.includes(st));
          return '<section class="sesc" data-s="' + se.id + '">' +
            '<div class="ds-top"><input class="ds-name" data-f="name" type="text" maxlength="40" placeholder="Session ' + (sIdx(se) + 1) + '" value="' + esc(se.name || '') + '" aria-label="Session name"><input class="ds-time" data-f="time" type="time" value="' + hhmm(se.t) + '" aria-label="Start time"></div>' +
            (ids.length ? '<div class="ds-list ds-scroll">' + ids.map(st => { const n = (se.notes && se.notes[st.id]) || {};
              if (n.improve) { n.feel = ((n.feel || '').trim() ? n.feel.trim() + '\n' : '') + '- Better: ' + n.improve; n.improve = ''; }
              return '<div class="ds-st ds-card" data-st="' + st.id + '"><div class="ds-ch"><b>' + esc(st.short) + '</b>' +
                '<span class="stp"><button class="btn sm" data-ds="m-" data-noic aria-label="Minus one minute">\u2212</button><input data-f="min" type="number" min="0" max="300" value="' + Math.round(((se.secs && se.secs[st.id]) || 0) / 60) + '" aria-label="Minutes"><button class="btn sm" data-ds="m+" data-noic aria-label="Plus one minute">+</button><i>min</i></span></div>' +
                '<span class="ds-stars" role="group" aria-label="Rating">' + [1, 2, 3, 4, 5].map(r => '<button class="ds-star' + (n.rating >= r ? ' on' : '') + '" data-ds="rate" data-r="' + r + '" data-noic aria-label="' + r + ' stars">\u2605</button>').join('') + '</span>' +
                '<textarea class="ds-md" data-n="feel" rows="5" placeholder="How did it go? Start a line with - for a list, [ ] for a to-do.">' + esc(n.feel || '') + '</textarea>' +
                '<label class="ds-fixl">FIX NEXT TIME<textarea class="ds-md" data-n="next" rows="2" placeholder="What to work on next time">' + esc(n.next || '') + '</textarea></label></div>'; }).join('') + '</div>' : '<p class="mut ds-empty">Nothing logged yet. Add a stage below.</p>') +
            (rest.length ? '<label class="ds-addsel"><select data-f="addst" aria-label="Add a stage"><option value="">+ Add a stage\u2026</option>' + rest.map(st => '<option value="' + st.id + '">' + esc(st.short) + '</option>').join('') + '</select></label>' : '') +
            '<div class="ds-foot"><span class="mut">' + mins(se) + ' min</span><button class="ds-del" data-ds="del" data-noic>Delete</button></div></section>'; }).join('') : '<p class="mut ds-empty">No session this day.</p>') +
        (only ? '' : '<button class="btn big ds-addbtn" data-ds="add" data-noic>+ ADD SESSION</button>') + '</div>';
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
      if (a === 'del') { if (!(await uiAsk('Delete this session with its minutes and notes?', { ok: 'DELETE', danger: 1 }))) return; if (only) setTimeout(close, 50); x.d.sessions = x.d.sessions.filter(s => s !== x.se); if (x.d.cur === x.se.id) x.d.cur = (x.d.sessions[x.d.sessions.length - 1] || {}).id; STAGES.forEach(st => { delete x.d.done[st.id]; }); finalize(key); draw(); return; }
      if (a === 'note') { const id = b.closest('[data-st]').dataset.st; StageNote.open({ k: key, se: x.se, id: id, sn: x.se.name || '' }, () => draw(x.se.id)); return; }
      if (a === 'nt') { const nt = b.closest('[data-st]').querySelector('.ds-nt'); nt.hidden = !nt.hidden; b.setAttribute('aria-expanded', !nt.hidden); return; }
      if (a === 'addst') { x.se.secs[b.dataset.id] = 300; finalize(key); draw(x.se.id); return; }
      if (a === 'm-' || a === 'm+') { const id = b.closest('[data-st]').dataset.st, v = Math.max(0, Math.round((x.se.secs[id] || 0) / 60) + (a === 'm+' ? 1 : -1)); if (v) x.se.secs[id] = v * 60; else delete x.se.secs[id]; finalize(key); draw(x.se.id); return; }
      if (a === 'rate') { const st = b.closest('[data-st]'), id = st.dataset.st, n = x.se.notes[id] = x.se.notes[id] || { feel: '', improve: '', next: '', rating: 0 }; n.rating = n.rating === +b.dataset.r ? 0 : +b.dataset.r; finalize(key); st.querySelectorAll('.ds-star').forEach(q => q.classList.toggle('on', +q.dataset.r <= n.rating)); return; }
    });
    bk.addEventListener('change', e => {
      const t = e.target, x = ctx(t); if (!x || !x.se) return;
      if (t.dataset.f === 'min') { const id = t.closest('[data-st]').dataset.st, v = Math.max(0, Math.round(+t.value || 0)); if (v) x.se.secs[id] = v * 60; else delete x.se.secs[id]; finalize(key); draw(x.se.id); }
      if (t.dataset.f === 'time' && t.value) { x.se.t = atTime(key, t.value); save(); }
      if (t.dataset.f === 'addst' && t.value) { x.se.secs[t.value] = 300; finalize(key); draw(x.se.id); }
    });
    /* Notion-like lists inside the note boxes: Enter continues "- " / "[ ] " / "1. ", an empty item ends the list */
    bk.addEventListener('keydown', ev => {
      const ta = ev.target; if (!ta.classList || !ta.classList.contains('ds-md') || ev.key !== 'Enter' || ev.shiftKey) return;
      const v = ta.value, p = ta.selectionStart, ls = v.lastIndexOf('\n', p - 1) + 1, line = v.slice(ls, p), m = line.match(/^(\s*)(- \[[ x]\] |\[[ x]\] |- |\d+\. )/);
      if (!m) return; ev.preventDefault();
      const set = (val, c) => { ta.value = val; ta.setSelectionRange(c, c); ta.dispatchEvent(new Event('input', { bubbles: true })); };
      if (line.trim() === m[2].trim()) { set(v.slice(0, ls) + v.slice(p), ls); return; }
      let mk = m[2].replace('[x]', '[ ]'); const num = mk.match(/^(\d+)\. /); if (num) mk = (+num[1] + 1) + '. ';
      const ins = '\n' + m[1] + mk; set(v.slice(0, p) + ins + v.slice(p), p + ins.length);
    });
    bk.addEventListener('input', e => {
      const t = e.target, x = ctx(t); if (!x || !x.se) return;
      if (t.dataset.f === 'name') { x.se.name = t.value; save(); }
      else if (t.dataset.n) { const id = t.closest('[data-st]').dataset.st; (x.se.notes[id] = x.se.notes[id] || { feel: '', improve: '', next: '', rating: 0 })[t.dataset.n] = t.value; if (t.dataset.n === 'next') x.se.notes[id].fixed = false; sessSync(x.d); save(); }
    });
    draw(); document.body.appendChild(bk);
  }
  /* a forgotten sitting: make an empty session and open just that one; it is dropped again if left empty */
  function add(key, onClose) {
    const d = D(key); sessList(d);
    const se = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4), t: key === dkey() ? Date.now() : atTime(key, '07:00'), name: '', secs: {}, notes: {}, complete: true };
    d.sessions.push(se); save();
    open(key, () => { const dd = S.days[key]; if (dd) { const x = sessList(dd).find(z => z.id === se.id); if (x && !Object.keys(x.secs || {}).length && !Object.keys(x.notes || {}).some(k => hasNote(x.notes[k]))) { dd.sessions = dd.sessions.filter(z => z !== x); if (dd.cur === x.id) dd.cur = (dd.sessions[dd.sessions.length - 1] || {}).id; finalize(key); } } if (onClose) onClose(); else if (typeof setTab === 'function') { const y = window.scrollY; setTab('today', false); window.scrollTo(0, y); } }, se.id);
  }
  return { open: open, add: add, finalize: finalize };
})();
