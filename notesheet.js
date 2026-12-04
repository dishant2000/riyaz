'use strict';
/* ============ STAGE NOTE SHEET ============
   When a stage timer runs out (the TIME'S UP bar), a small sheet slides up: rate the session, tap a quick feeling,
   type one line for tomorrow. It writes into the same NOTES of that stage (today), so nobody has to scroll to the bottom of the page.
   Not blocking: ignore it, or press NEXT STAGE, and it goes away on its own. */
window.NoteSheet = (function () {
  let el = null, key = '', skip = '';
  const FEEL = ['Easy', 'Okay', 'Struggled', 'Voice tired', 'Best day'];
  const note = id => sessNote(id);
  function build() {
    if (el) return el;
    el = document.createElement('section'); el.id = 'noteSheet'; el.className = 'noteSheet'; el.hidden = true; el.setAttribute('aria-label', 'Quick note for this stage');
    document.body.appendChild(el); return el;
  }
  function paint(id) {
    const st = stageById(id), n = note(id), box = build();
    box.innerHTML = '<div class="ns-h"><b>HOW DID ' + esc(st.short) + ' FEEL?</b><button class="ns-x" data-ns="skip" type="button" data-noic aria-label="Skip the note">✕</button></div>' +
      '<div class="ns-rate" role="group" aria-label="Rating">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-noic data-ns="rate" data-v="' + i + '" class="' + (n.rating === i ? 'on' : '') + '" aria-pressed="' + (n.rating === i) + '">' + i + '</button>').join('') + '</div>' +
      '<div class="ns-chips">' + FEEL.map(f => '<button type="button" data-noic data-ns="chip" data-v="' + esc(f) + '" class="' + ((n.feel || '').toLowerCase().includes(f.toLowerCase()) ? 'on' : '') + '">' + esc(f) + '</button>').join('') + '</div>' +
      '<label class="ns-q"><span>HOW DID IT FEEL?</span><textarea data-ns="feel" rows="2" placeholder="Voice, breath, body...">' + esc(n.feel) + '</textarea></label>' +
      '<label class="ns-q"><span>WHAT IMPROVED?</span><textarea data-ns="improve" rows="2" placeholder="Something you caught or did better">' + esc(n.improve) + '</textarea></label>' +
      '<label class="ns-q"><span>FIX NEXT TIME</span><input data-ns="next" type="text" placeholder="One thing for tomorrow" value="' + esc(n.next) + '" maxlength="140"></label>' +
      '<div class="ns-f"><small>Saved to this sitting</small><button class="btn sm hot" data-ns="done" type="button" data-noic>DONE \u2713</button></div>';
  }
  function show(id) { const b = build(); paint(id); b.hidden = false; void b.offsetWidth; b.classList.add('on'); }
  function hide(refresh) {
    if (!el || el.hidden) return; el.classList.remove('on'); setTimeout(() => { if (el && !el.classList.contains('on')) el.hidden = true; }, 300);
    if (refresh && key) { const nb = document.getElementById('noteBox'), st = stageById(key.split(':')[0]); if (nb && st && typeof noteBlock === 'function') noteBlock(nb, st); }
  }
  document.addEventListener('click', e => {
    if (!el || !el.contains(e.target)) return; const b = e.target.closest('[data-ns]'); if (!b) return;
    const id = key.split(':')[0]; if (!id) return; const n = note(id), a = b.dataset.ns;
    if (a === 'skip') { skip = key; hide(true); return; }
    if (a === 'done') { skip = key; hide(true); toast('Note saved.'); return; }
    if (a === 'rate') { n.rating = n.rating === +b.dataset.v ? 0 : +b.dataset.v; sessSync(D()); save(); paint(id); return; }
    if (a === 'chip') {
      const w = b.dataset.v, has = (n.feel || '').toLowerCase().includes(w.toLowerCase());
      n.feel = has ? (n.feel || '').replace(new RegExp('(^|,\\s*)' + w + '(?=,|$)', 'i'), '').replace(/^,\s*/, '').trim() : ((n.feel || '').trim() ? n.feel.trim() + ', ' + w : w);
      sessSync(D()); save(); paint(id);
    }
  });
  document.addEventListener('input', e => {
    if (!el || !el.contains(e.target)) return; const t = e.target, a = t.dataset && t.dataset.ns, id = key.split(':')[0];
    if (id && (a === 'feel' || a === 'improve' || a === 'next')) { note(id)[a] = t.value; sessSync(D()); save(); }
  });
  setInterval(() => {
    const on = typeof Run !== 'undefined' && Run.on && Run.ask && Run.list && Run.list[Run.i];
    if (!on) { if (key) { hide(true); key = ''; } return; }
    const k = Run.list[Run.i].id + ':' + Run.i;
    if (k === key) return; key = k;
    if (skip !== k) show(Run.list[Run.i].id);
  }, 700);
  /* ---- end of the whole session: which exercises did you do? (one tap each) ---- */
  function end() {
    const d = D(), se = sessCur(d), ids = STAGES.filter(st => se.secs && se.secs[st.id] > 0 && (S.ex[st.id] || []).length);
    if (!ids.length) return;
    const old = document.getElementById('endSheet'); if (old) old.remove();
    const bk = document.createElement('div'); bk.id = 'endSheet'; bk.className = 'dlg-back';
    bk.innerHTML = '<div class="box dlg es" role="dialog" aria-modal="true"><div class="ds-h"><h3>WHAT DID YOU DO?</h3><button class="ds-x" data-es="x" data-noic aria-label="Skip">\u2715</button></div>' +
      ids.map(st => '<div class="es-g"><b>' + esc(st.short) + '</b>' + S.ex[st.id].map(e => '<label class="es-r"><input type="checkbox" data-ex="' + e.id + '"' + (d.ex[e.id] ? ' checked' : '') + '><span>' + esc(e.name) + '</span></label>').join('') + '</div>').join('') +
      '<input class="es-n" type="text" maxlength="40" placeholder="Session name (optional)" value="' + esc(se.name || '') + '"><div class="row"><button class="btn hot big" data-es="ok" data-noic>DONE \u2713</button></div></div>';
    document.body.appendChild(bk);
    const close = () => { bk.classList.add('out'); setTimeout(() => bk.remove(), 170); };
    bk.addEventListener('change', e => { const c = e.target.closest('[data-ex]'); if (c) { d.ex[c.dataset.ex] = c.checked; save(); } });
    bk.addEventListener('input', e => { if (e.target.classList.contains('es-n')) { se.name = e.target.value; save(); } });
    bk.addEventListener('click', e => { if (e.target === bk || e.target.closest('[data-es]')) { close(); if (typeof TAB !== 'undefined' && TAB === 'today') setTab('today', false); } });
  }
  return { show: show, hide: hide, end: end };
})();
