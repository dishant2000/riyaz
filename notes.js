/* ============ NOTES: a practice journal ============
   AFTER PRACTICE = what you wrote after each stage (felt / better / fix next + stars), grouped by day, with a short list of things still to fix.
   MY NOTES       = free notes (general, teacher said, idea, to remember) with pin, edit, delete. Song notes live on each piece in the SONG stage.
   Search and filters appear only once a list gets long. Everything can be exported as a text file. */
PAGES.notes = el => {
  const stg = id => STAGES.find(s => s.id === id);
  let tab = (S.cfg && S.cfg.notesTab) || 'riyaz', flt = 'all', q = '', cat = 'general';
  if (!{ riyaz: 1, mine: 1 }[tab]) tab = 'riyaz';
  const CATS = [['general', 'General', 'gen'], ['teacher', 'Teacher said', 'tch'], ['idea', 'Idea', 'ide'], ['todo', 'To remember', 'tod']], CIC = { general: 'notes', teacher: 'guide', idea: 'bolt', todo: 'flag' };
  const catOf = c => CATS.find(x => x[0] === c) || CATS[0];
  const dOf = k => new Date(k + 'T00:00:00');
  const DAYN = k => dOf(k).getDate(), MON = k => dOf(k).toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(), WKD = k => dOf(k).toLocaleDateString('en-IN', { weekday: 'long' });
  const fmtD = k => dOf(k).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  const fmtT = t => new Date(t).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const isoDay = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const stars = n => n ? '<span class="stars" aria-label="' + n + ' of 5">' + '★'.repeat(n) + '<i>' + '★'.repeat(5 - n) + '</i></span>' : '';
  const mins = s => s >= 60 ? Math.round(s / 60) + ' min' : s > 0 ? s + ' s' : '';
  const monthName = k => dOf(k).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }).toUpperCase();
  /* every written stage note, newest first; se = the real session object, so edits go straight to the data */
  const riyazEntries = () => {
    const out = [];
    Object.keys(S.days).forEach(k => { const x = S.days[k]; sessList(x).forEach(se => Object.keys(se.notes || {}).forEach(id => { const n = se.notes[id]; if (stg(id) && hasNote(n)) out.push({ k: k, id: id, n: n, se: se, t: se.t || 0, sn: se.name || '', secs: (se.secs && se.secs[id]) || 0 }); })); });
    return out.sort((a, b) => b.k.localeCompare(a.k) || b.t - a.t);
  };
  const quickList = () => (S.quick || []).slice().sort((a, b) => (!!b.pin - !!a.pin) || b.t - a.t);
  const songNotes = () => { const o = []; Object.keys(S.song.items || {}).forEach(k => { const p = S.song.items[k]; (p.log || []).forEach(x => o.push({ p: p, x: x })); }); return o; };

  /* ---- cover: a small summary so the journal feels alive ---- */
  function cover() {
    const all = riyazEntries(), qk = S.quick || [], sn = songNotes();
    const cnt = {}; all.forEach(e => cnt[e.k] = (cnt[e.k] || 0) + 1); qk.forEach(x => { const k = isoDay(x.t); cnt[k] = (cnt[k] || 0) + 1; }); sn.forEach(o => { const k = isoDay(o.x.t); cnt[k] = (cnt[k] || 0) + 1; });
    const rated = all.filter(e => e.n.rating).slice(0, 10), avg = rated.length ? (rated.reduce((a, e) => a + e.n.rating, 0) / rated.length).toFixed(1) : '–';
    const day = i => isoDay(Date.now() - i * 864e5);
    let streak = 0, i0 = cnt[day(0)] ? 0 : 1; while (cnt[day(i0 + streak)]) streak++;
    const tot = all.length + qk.length;
    const line = tot ? tot + (tot === 1 ? ' note' : ' notes') + (streak > 1 ? ' · ' + streak + '-day streak' : '') + (cnt[day(0)] ? ' · written today' : '') : 'Nothing written yet.';
    return '<section class="box nb-cover nb-lite"><div class="nb-hero"><div><h2>Journal</h2><p class="mut">' + line + '</p></div>' + (tot ? '<button class="btn sm" id="nExp" data-noic title="Download the whole journal as a text file" aria-label="Export">' + ic('download') + '</button>' : '') + '</div>' +
      '<div class="nb-tabs" id="nSeg" role="tablist">' + [['riyaz', 'AFTER PRACTICE'], ['mine', 'MY NOTES']].map(t => '<button class="nb-tab' + (tab === t[0] ? ' on' : '') + '" role="tab" data-t="' + t[0] + '" data-noic>' + t[1] + '</button>').join('') + '</div></section>';
  }
  el.innerHTML = '<div id="nCover"></div><div id="nBody"></div>';
  const drawCover = () => { $('#nCover', el).innerHTML = cover(); $('#nSeg', el).onclick = e => { const b = e.target.closest('[data-t]'); if (b) setT(b.dataset.t); }; const x = $('#nExp', $('#nCover', el)); if (x) x.onclick = exportText; };
  const setT = t => { tab = t; S.cfg.notesTab = t; q = ''; save(); drawCover(); body(); };
  const refresh = () => { drawCover(); body(true); };

  /* ---- export the whole journal as a plain text file ---- */
  function exportText() {
    const L = ['RIYAZ JOURNAL', 'Exported ' + new Date().toLocaleString('en-IN'), ''];
    const all = riyazEntries(), byDay = {}; all.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    Object.keys(byDay).sort().reverse().forEach(k => {
      L.push('== ' + WKD(k) + ', ' + fmtD(k) + ' ' + dOf(k).getFullYear() + ' ==');
      byDay[k].forEach(e => { L.push('[' + stg(e.id).short + (e.sn ? ' / ' + e.sn : '') + (e.n.rating ? '  ' + e.n.rating + '/5' : '') + ']'); if (e.n.feel) L.push('  Felt: ' + e.n.feel); if (e.n.improve) L.push('  Improved: ' + e.n.improve); if (e.n.next) L.push('  Fix next: ' + e.n.next + (e.n.fixed ? ' (done)' : '')); });
      L.push('');
    });
    const sg = Object.keys(S.song.items || {}).map(k => S.song.items[k]);
    if (sg.length) { L.push('== SONGBOOK =='); sg.forEach(p => { L.push('[' + (p.title || 'untitled') + (p.raga ? ' / ' + p.raga : '') + ']'); if (p.text) L.push('  Swaras / lyrics: ' + p.text.replace(/\n/g, ' / ')); (p.days || []).forEach((d, i) => { if (d.note && d.note.trim()) L.push('  Day ' + (i + 1) + ' (' + songDayTitle(p, i) + '): ' + d.note); }); p.log.slice().sort((a, b) => a.t - b.t).forEach(x => L.push('  ' + new Date(x.t).toLocaleDateString('en-IN') + ': ' + x.x)); L.push(''); }); }
    if ((S.quick || []).length) { L.push('== MY NOTES =='); quickList().forEach(x => L.push('  ' + new Date(x.t).toLocaleDateString('en-IN') + ' [' + catOf(x.cat)[1] + (stg(x.stage) ? ' / ' + stg(x.stage).short : '') + (x.pin ? ' / pinned' : '') + ']: ' + x.text)); }
    const blob = new Blob([L.join('\n')], { type: 'text/plain' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'riyaz-journal.txt'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('Journal exported');
  }

  /* ---- one small sheet to edit a stage note ---- */
  function editSheet(e) {
    const n = e.n, back = document.createElement('div'); back.className = 'ts-back'; const node = document.createElement('div'); node.className = 'ts-sheet nb-ed'; node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true');
    document.body.appendChild(back); document.body.appendChild(node); if (window.ToolSheet) ToolSheet.live.push(node, back);
    const FEELS = ['Easy', 'Okay', 'Struggled', 'Voice tired', 'Best day'];
    const has = w => (n.feel || '').toLowerCase().split(',').map(z => z.trim()).includes(w.toLowerCase());
    const draw = () => {
      node.innerHTML = '<div class="nb-eh2"><span class="nb-ico">' + ic(e.id) + '</span><div><b>' + esc(stg(e.id).short) + '</b><small>' + fmtD(e.k) + (e.sn ? ' · ' + esc(e.sn) : '') + '</small></div><span class="nb-saved" id="nSaved" aria-live="polite">Saved</span><button type="button" class="btn sm hot" data-noic data-x="done">DONE</button></div>' +
        '<div class="nb-rate" role="group" aria-label="Rating">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-noic data-x="rate" data-v="' + i + '" class="' + (n.rating >= i ? 'on' : '') + '" aria-label="' + i + ' stars">★</button>').join('') + '<small>' + ['Tap to rate this sitting', 'Rough', 'Okay', 'Good', 'Really good', 'Perfect'][n.rating || 0] + '</small></div>' +
        '<div class="nb-f"><span>HOW DID IT FEEL?</span><div class="nb-fc">' + FEELS.map(w => '<button type="button" data-noic data-x="feel" data-w="' + w + '" class="' + (has(w) ? 'on' : '') + '">' + w + '</button>').join('') + '</div><textarea data-f="feel" rows="2" placeholder="In your own words…">' + esc(n.feel || '') + '</textarea></label>' +
        '<label class="nb-f"><span>WHAT IMPROVED?</span><textarea data-f="improve" rows="2" placeholder="Even something small counts">' + esc(n.improve || '') + '</textarea></label>' +
        '<label class="nb-f"><span>FIX NEXT TIME</span><input data-f="next" type="text" maxlength="140" placeholder="One thing to remember" value="' + esc(n.next || '') + '"></label>' +
        '<button type="button" class="nb-del" data-noic data-x="del">Delete this note</button>';
    };
    const sv = () => { sessSync(S.days[e.k]); save(); };
    const close = () => { if (node._c) return; node._c = 1; node.classList.remove('on'); back.classList.remove('on'); setTimeout(() => { node.remove(); back.remove(); refresh(); }, 220); };
    node.addEventListener('input', ev => { const f = ev.target.dataset && ev.target.dataset.f; if (!f) return; n[f] = ev.target.value; if (f === 'next') n.fixed = false; sv(); const sd = $('#nSaved', node); if (sd) { sd.classList.add('on'); clearTimeout(sd._t); sd._t = setTimeout(() => sd.classList.remove('on'), 1200); } if (f === 'feel') node.querySelectorAll('[data-x=feel]').forEach(c => c.classList.toggle('on', has(c.dataset.w))); });
    node.addEventListener('click', ev => {
      const b = ev.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'done') { close(); return; }
      if (x === 'rate') { n.rating = n.rating === +b.dataset.v ? 0 : +b.dataset.v; sv(); draw(); return; }
      if (x === 'feel') { const w = b.dataset.w, a = (n.feel || '').split(',').map(z => z.trim()).filter(Boolean), i = a.findIndex(z => z.toLowerCase() === w.toLowerCase()); if (i >= 0) a.splice(i, 1); else a.push(w); n.feel = a.join(', '); sv(); draw(); return; }
      if (x === 'del') uiAsk('Delete this note?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete e.se.notes[e.id]; sv(); close(); } });
    });
    const esc2 = ev => { if (ev.key === 'Escape') { document.removeEventListener('keydown', esc2); close(); } }; document.addEventListener('keydown', esc2); back.onclick = () => { document.removeEventListener('keydown', esc2); close(); };
    draw(); void node.offsetWidth; node.classList.add('on'); back.classList.add('on');
  }

  /* unsent text is kept as a draft, so leaving the page never loses a thought */
  const PROMPTS = ['What felt easier than last week?', 'Which note was hardest to hold?', 'What would my teacher fix first?', 'One thing I am proud of today'];
  let fixOpen = S.cfg.nbFix !== false;
  const dr = () => (S.cfg.nbDraft = S.cfg.nbDraft || {});
  let dT = 0; const draft = (id, key) => { const t = $(id, el); if (!t) return; if (dr()[key]) t.value = dr()[key]; t.addEventListener('input', () => { dr()[key] = t.value; clearTimeout(dT); dT = setTimeout(save, 400); }); };
  const clearDraft = key => { delete dr()[key]; };
  const empty = what => '<p class="mut nb-none">' + what + '</p>';
  const searchBox = ph => '<div class="nb-search"><input id="nSearch" type="search" placeholder="' + ph + '" value="' + esc(q) + '" aria-label="Search"></div>';
  const MANY = 6;
  const keepSearch = fn => e => { q = e.target.value.trim().toLowerCase(); const pos = e.target.selectionStart; fn(); const n = $('#nSearch', el); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };

  /* ---------------- RIYAZ JOURNAL ---------------- */
  function riyaz() {
    const all = riyazEntries(), host = $('#nBody', el);
    const fix = STAGES.map(s => { const e = all.find(x => x.id === s.id && x.n.next && !x.n.fixed); return e ? { s: s, e: e } : null; }).filter(Boolean);
    const fixedCnt = all.filter(e => e.n.next && e.n.fixed).length;
    const words = {}; all.forEach(e => (e.n.feel || '').split(',').map(w => w.trim().toLowerCase()).filter(w => w && w.length < 22).forEach(w => (words[w] = (words[w] || 0) + 1)));
    const top = Object.keys(words).sort((a, b) => words[b] - words[a]).slice(0, 5);
    const bySt = {}; all.forEach(e => { if (e.n.rating) { const o = bySt[e.id] = bySt[e.id] || { s: 0, c: 0 }; o.s += e.n.rating; o.c++; } });
    const best = Object.keys(bySt).filter(k => bySt[k].c >= 2).sort((a, b) => bySt[b].s / bySt[b].c - bySt[a].s / bySt[a].c)[0];
    const chips = [['all', 'ALL']].concat(STAGES.filter(s => all.some(e => e.id === s.id)).map(s => [s.id, s.short]));
    const list = all.filter(e => (flt === 'all' || e.id === flt) && (!q || JSON.stringify(e.n).toLowerCase().includes(q) || (e.sn || '').toLowerCase().includes(q)));
    const byDay = {}; list.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    const pages = Object.keys(byDay).sort().reverse().map(k => {
      const es = byDay[k], tot = Math.round(daySecs(k) / 60);
      return '<article class="nj-day"><h4>' + fmtD(k) + (tot ? ' <span class="mut">· ' + tot + ' min</span>' : '') + '</h4>' + es.map(e => { const n = e.n;
        return '<div class="nj-e' + (n.fixed ? ' fx' : '') + '" data-e="' + k + '|' + e.se.id + '|' + e.id + '"><div class="nj-h">' + ic(e.id) + '<b>' + esc(stg(e.id).short) + '</b>' + stars(n.rating) + '<button class="nb-ib" data-ed="1" data-noic aria-label="Edit note">' + ic('edit') + '</button></div>' +
          (n.feel ? '<p>' + esc(n.feel) + '</p>' : '') + (n.improve ? '<p><em>Better:</em> ' + esc(n.improve) + '</p>' : '') + (n.next ? '<p><em>Fix:</em> ' + esc(n.next) + (n.fixed ? ' ✓' : '') + '</p>' : '') + '</div>'; }).join('') + '</article>';
    }).join('');
    const tools = all.length > MANY;
    host.innerHTML =
      (fix.length ? '<section class="box nb-fixlist"><h3>FIX NEXT TIME</h3><ul>' + fix.map(f => '<li>' + ic(f.s.id) + '<span><b>' + esc(f.s.short) + '</b> ' + esc(f.e.n.next) + '</span><button class="btn sm" data-fx="' + f.e.k + '|' + f.e.se.id + '|' + f.e.id + '" data-noic aria-label="Mark fixed">' + ic('check') + '</button></li>').join('') + '</ul></section>' : '') +
      '<section class="box nb-book">' + (tools ? searchBox('Search') + (chips.length > 2 ? '<div class="nfilters">' + chips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + esc(c[1]) + '</button>').join('') + '</div>' : '') : '') +
      (list.length ? pages : (all.length ? empty('Nothing matches.') : empty('After each stage you can rate it and write one line. Those notes collect here, day by day.'))) + '</section>';
    host.onclick = ev => {
      const f = ev.target.closest('[data-f]'); if (f) { flt = f.dataset.f; riyaz(); return; }
      const fx = ev.target.closest('[data-fx]'); if (fx) { const p = fx.dataset.fx.split('|'), se = sessList(S.days[p[0]]).find(z => z.id === p[1]); if (se && se.notes[p[2]]) { se.notes[p[2]].fixed = true; sessSync(S.days[p[0]]); save(); toast('Marked done'); refresh(); } return; }
      const ed = ev.target.closest('[data-ed]'); if (ed) { const en = ed.closest('[data-e]').dataset.e.split('|'), e = all.find(z => z.k === en[0] && z.se.id === en[1] && z.id === en[2]); if (e) editSheet(e); return; }
      if (ev.target.closest('#nExp')) exportText();
    };
    const sr = $('#nSearch', el); if (sr) sr.oninput = keepSearch(riyaz);
  }

  /* ---------------- MY NOTES ---------------- */
  function mine() {
    const host = $('#nBody', el), L = quickList().filter(x => (flt === 'all' || x.cat === flt) && (!q || (x.text || '').toLowerCase().includes(q)));
    const card = x => '<div class="nj-card' + (x.pin ? ' pin' : '') + '" data-q="' + x.id + '"><p class="nb-body">' + esc(x.text) + '</p><div class="nj-m"><span class="mut">' + (x.cat && x.cat !== 'general' ? esc(catOf(x.cat)[1]) + ' · ' : '') + fmtD(isoDay(x.t)) + '</span><button class="nb-ib' + (x.pin ? ' on' : '') + '" data-pin="' + x.id + '" data-noic aria-label="' + (x.pin ? 'Unpin' : 'Pin') + '" aria-pressed="' + !!x.pin + '">' + ic('star') + '</button><button class="nb-ib" data-qe="' + x.id + '" data-noic aria-label="Edit note">' + ic('edit') + '</button><button class="nb-ib" data-qd="' + x.id + '" data-noic aria-label="Delete note">' + ic('x') + '</button></div></div>';
    const pins = L.filter(x => x.pin), rest = L.filter(x => !x.pin);
    const tools = (S.quick || []).length > MANY;
    host.innerHTML = '<section class="box nb-book"><div class="nb-compose"><textarea id="qnTx" rows="3" maxlength="600" placeholder="' + (cat === 'teacher' ? 'What did your teacher say?' : cat === 'idea' ? 'An idea to try…' : cat === 'todo' ? 'Something to remember…' : 'Write a note…') + '"></textarea></div>' +
      '<div class="qn"><div class="nfilters" id="qnCat">' + CATS.map(c => '<button class="chip' + (cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" data-noic>' + c[1] + '</button>').join('') + '</div><button class="btn hot" id="qnAdd" data-noic>ADD</button></div></section>' +
      '<section class="box nb-book">' + (tools ? searchBox('Search my notes') + '<div class="nfilters">' + [['all', 'ALL']].concat(CATS.map(c => [c[0], c[1]])).map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + esc(c[1]) + '</button>').join('') + '</div>' : '') +
      (L.length ? (pins.length ? '<div class="nb-cards">' + pins.map(card).join('') + '</div>' : '') + (rest.length ? '<div class="nb-cards">' + rest.map(card).join('') + '</div>' : '') : ((S.quick || []).length ? empty('Nothing matches.') : empty('What your teacher said, an idea, something to remember. Star the important ones to keep them on top.'))) + '</section>';
    const add = () => { const tx = $('#qnTx', el).value.trim(); if (!tx) return; (S.quick = S.quick || []).unshift({ id: 'q' + Date.now().toString(36), t: Date.now(), stage: 'quick', cat: cat, text: tx }); clearDraft('mine'); save(); toast('Saved'); refresh(); };
    draft('#qnTx', 'mine'); $('#qnAdd', el).onclick = add;
    const sr = $('#nSearch', el); if (sr) sr.oninput = keepSearch(mine);
    host.onclick = e => {
      if (e.target.closest('#nExp')) { exportText(); return; }
      const pr = e.target.closest('[data-pr]'); if (pr) { const t = $('#qnTx', el); t.value = (t.value ? t.value + '\n' : '') + pr.dataset.pr + ' '; t.focus(); dr().mine = t.value; save(); return; }
      const c = e.target.closest('#qnCat [data-c]'); if (c) { cat = c.dataset.c; const v = $('#qnTx', el).value; dr().mine = v; mine(); $('#qnTx', el).value = v; return; }
      const f = e.target.closest('[data-f]'); if (f) { flt = f.dataset.f; mine(); return; }
      const pn = e.target.closest('[data-pin]'); if (pn) { const x = S.quick.find(z => z.id === pn.dataset.pin); if (x) { x.pin = !x.pin; save(); mine(); } return; }
      const qd = e.target.closest('[data-qd]'); if (qd) { uiAsk('Delete this note?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { S.quick = S.quick.filter(z => z.id !== qd.dataset.qd); save(); refresh(); } }); return; }
      const qe = e.target.closest('[data-qe]'); if (qe) { const x = S.quick.find(z => z.id === qe.dataset.qe), cd = qe.closest('.nj-card'); if (!x || !cd) return; const p = cd.querySelector('.nb-body'); if (cd.classList.contains('editing')) { x.text = cd.querySelector('textarea').value.trim() || x.text; save(); mine(); return; } cd.classList.add('editing'); p.outerHTML = '<textarea class="nb-edit" rows="3" maxlength="600">' + esc(x.text) + '</textarea>'; const ta = cd.querySelector('textarea'); ta.focus(); ta.setSelectionRange(ta.value.length, ta.value.length); qe.innerHTML = ic('check'); }
    };
  }
  function body(keep) { if (!keep) { flt = 'all'; } ({ riyaz: riyaz, mine: mine })[tab](); }
  drawCover(); body();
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
      '<label class="chkl">Tip every <select id="stTipEvery"><option value="15">15 s</option><option value="25">25 s</option><option value="40">40 s</option><option value="60">60 s</option></select></label>' +
      '</section>' +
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
      row('stClrHist', 'Clear practice history', 'Minutes, streak and heatmap (notes are kept).', 'danger') + '</section>' +
      '<section class="box" id="stRsBox"><h3>RESET SETTINGS TO DEFAULT</h3><p class="mut">Theme, fonts, text size, motion, sounds, drone, metronome, voice and tip settings go back to how the app first looked. <b>Your notes, history, songs, exercises and Google connection are kept.</b></p>' +
      '<div class="row"><button class="btn danger" id="stRsCfg" data-noic>' + ic('loop') + '<span class="lb">RESET SETTINGS</span></button></div></section>' +
      '<section class="box rs-danger" id="stRsAll"><h3>RESET WHOLE APP</h3><p class="mut">Like a fresh install: <b>everything is deleted from this device</b> (notes, history, songs, exercises, tracks, settings). Cannot be undone. Take a backup first.</p>' +
      '<div class="row"><button class="btn" id="stRsBk" data-noic>' + ic('download') + '<span class="lb">DOWNLOAD BACKUP</span></button><button class="btn danger" id="stRsApp" data-noic>' + ic('wipe') + '<span class="lb">RESET WHOLE APP</span></button></div></section>');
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
    /* settings only: keep every piece of practice data */
    $('#stRsCfg', el).onclick = async () => {
      if (!(await uiAsk('Reset all settings to default? Your notes, history, songs and exercises stay.', { ok: 'RESET SETTINGS', danger: 1 }))) return;
      const keep = { sync: S.cfg.sync, routine: S.cfg.routine, notesTab: S.cfg.notesTab }, d = defaults().cfg;
      S.cfg = Object.assign({}, d, keep); save(); toast('Settings reset'); setTimeout(() => { window.__noUnloadSave = false; location.reload(); }, 500);
    };
    $('#stRsBk', el).onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' })); a.download = 'riyaz-backup-' + dkey() + '.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); toast('Backup downloaded'); };
    $('#stRsApp', el).onclick = async () => {
      if (!(await uiAsk('Reset the WHOLE app? All notes, history, songs, tracks and settings on this device will be deleted.', { ok: 'CONTINUE', danger: 1 }))) return;
      if (!(await uiAsk('Last check: this cannot be undone. Did you download a backup?', { ok: 'DELETE EVERYTHING', danger: 1 }))) return;
      window.__noUnloadSave = true;
      try { localStorage.removeItem(KEY); sessionStorage.clear(); if (navigator.serviceWorker) (await navigator.serviceWorker.getRegistrations()).forEach(r => r.unregister()); if (window.caches) (await caches.keys()).forEach(k => caches.delete(k)); } catch (e) { /* ignore */ }
      location.reload();
    };
    act('stRstRt', 'Reset the routine planner?', () => { S.cfg.routine = STAGES.map(s => ({ id: s.id, on: s.id !== 'ear', min: s.min })); }, 'Routine reset.');
    act('stClrNotes', 'Delete ALL notes (stage notes and quick notes)?', () => { Object.keys(S.days).forEach(k => { S.days[k].notes = {}; if (S.days[k].sessions) S.days[k].sessions.forEach(se => { se.notes = {}; }); }); S.quick = []; }, 'Notes cleared.');
    act('stClrAl', 'Delete all saved alankars?', () => { if (S.alank) S.alank.saved = []; }, 'Saved alankars cleared.');
    act('stClrEar', 'Delete ear-training stats?', () => { if (S.ear) S.ear.stats = {}; }, 'Ear stats cleared.');
    act('stClrTk', 'Delete the whole backing-tracks list?', () => { S.tracks.list = []; S.tracks.cur = 0; if (typeof tkRender === 'function') tkRender(); }, 'Tracks cleared.');
    act('stClrHist', 'Delete practice minutes, streak and heatmap? Notes are kept.', () => { Object.keys(S.days).forEach(k => { S.days[k].secs = {}; if (S.days[k].sessions) S.days[k].sessions.forEach(se => { se.secs = {}; }); S.days[k].done = {}; S.days[k].ex = {}; }); }, 'Practice history cleared.');
    return clean;
  };
})();
