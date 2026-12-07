/* ============ NOTES: a practice journal ============
   AFTER PRACTICE = what you wrote after each stage (felt / better / fix next + stars), grouped by day, with a short list of things still to fix.
   MY NOTES       = free notes (general, teacher said, idea, to remember) with pin, edit, delete. Song notes live on each piece in the SONG stage.
   Search and filters appear only once a list gets long. Everything can be exported as a text file. */
/* ============ STAGE NOTE: one markdown page per stage of a sitting (used by NOTES and the session editor) ============ */
window.StageNote = (function () {
  const stg = id => STAGES.find(s => s.id === id);
  const fmtD = k => new Date(k + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  /* ---- one small sheet to edit a stage note ---- */
  function open(e, refresh) {
    e.se.notes = e.se.notes || {}; const n = e.n || (e.se.notes[e.id] = e.se.notes[e.id] || { feel: '', improve: '', next: '', rating: 0 }), back = document.createElement('div'); back.className = 'ts-back'; const node = document.createElement('div'); node.className = 'ts-sheet nb-ed'; node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true');
    back.style.zIndex = '690'; node.style.zIndex = '700'; document.body.appendChild(back); document.body.appendChild(node); if (window.ToolSheet) ToolSheet.live.push(node, back);
    /* one markdown page per stage note, Notion-style: bullets continue on Enter, "[ ]" makes a checkbox */
    if (n.feel && !/^\s*(-|\[[ xX]\]|\d+\.)\s/m.test(n.feel)) n.feel = n.feel.split('\n').filter(l => l.trim()).map(l => '- ' + l.trim()).join('\n');
    if (n.improve) { n.feel = ((n.feel || '').trim() ? n.feel.trim() + '\n' : '') + '- Better: ' + n.improve; n.improve = ''; }
    const LBL = ['Tap to rate', 'Rough', 'Okay', 'Good', 'Really good', 'Perfect'];
    const draw = () => {
      node.innerHTML = '<div class="nj-sh"><span class="nj-ic">' + ic(e.id) + '</span><div class="nj-st"><b>' + esc(stg(e.id).short) + '</b><small>' + fmtD(e.k) + (e.sn ? ' \u00B7 ' + esc(e.sn) : '') + '</small></div><span class="nb-saved" id="nSaved" aria-live="polite">Saved</span><button type="button" class="btn sm hot x-done" data-noic data-x="done" aria-label="Done" title="Done (Ctrl+Enter)">' + ic('check') + '</button></div>' +
        '<div class="nj-rate" role="group" aria-label="Rating">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-noic data-x="rate" data-v="' + i + '" class="' + (n.rating >= i ? 'on' : '') + '" aria-label="' + i + ' stars">\u2605</button>').join('') + '<small>' + LBL[n.rating || 0] + '</small></div>' +
        '<div class="nj-tb" role="toolbar" aria-label="Format">' + [['b', '<b>B</b>', 'Bold (Ctrl+B)'], ['i', '<i>I</i>', 'Italic (Ctrl+I)'], ['ul', '\u2022 List', 'Bullet point'], ['ck', '\u2610 To-do', 'Checkbox']].map(t => '<button type="button" data-noic data-x="md" data-m="' + t[0] + '" title="' + t[2] + '">' + t[1] + '</button>').join('') + '</div>' +
        '<textarea class="nj-md" data-f="feel" rows="7" placeholder="How did it go? Start a line with - for a list, [ ] for a to-do.">' + esc(n.feel || '') + '</textarea>' +
        '<label class="nj-fix"><span>FIX NEXT TIME</span><textarea class="nj-md nj-md2" data-f="next" rows="3" placeholder="What to work on next time. Shows on your fix list.">' + esc(n.next || '') + '</textarea></label>' +
        '<button type="button" class="nb-del" data-noic data-x="del">Delete this note</button>';
    };
    const sv = () => { sessSync(S.days[e.k]); save(); };
    const close = () => { if (node._c) return; node._c = 1; node.classList.remove('on'); back.classList.remove('on'); setTimeout(() => { node.remove(); back.remove(); if (!hasNote(n) && e.se.notes[e.id] === n) delete e.se.notes[e.id]; sessSync(S.days[e.k]); save(); if (refresh) refresh(); }, 220); };
    node.addEventListener('input', ev => { const f = ev.target.dataset && ev.target.dataset.f; if (!f) return; n[f] = f === 'feel' && /^\s*-?\s*$/.test(ev.target.value) ? '' : ev.target.value; if (f === 'next') n.fixed = false; sv(); const sd = $('#nSaved', node); if (sd) { sd.classList.add('on'); clearTimeout(sd._t); sd._t = setTimeout(() => sd.classList.remove('on'), 1200); } });
    const setTa = (ta, v, c) => { ta.value = v; ta.setSelectionRange(c, c); ta.dispatchEvent(new Event('input', { bubbles: true })); };
    const wrapTa = (ta, w) => { const s0 = ta.selectionStart, s1 = ta.selectionEnd, v = ta.value, sel = v.slice(s0, s1); setTa(ta, v.slice(0, s0) + w + sel + w + v.slice(s1), sel ? s1 + 2 * w.length : s0 + w.length); };
    node.addEventListener('focusin', ev => { if (ev.target.classList && ev.target.classList.contains('nj-md')) node._ta = ev.target; });
    node.addEventListener('keydown', ev => {
      const ta = ev.target; if (!ta.classList || !ta.classList.contains('nj-md')) return;
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter') { ev.preventDefault(); close(); return; }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'b' || ev.key === 'B')) { ev.preventDefault(); wrapTa(ta, '**'); return; }
      if ((ev.ctrlKey || ev.metaKey) && (ev.key === 'i' || ev.key === 'I')) { ev.preventDefault(); wrapTa(ta, '_'); return; }
      if (ev.key !== 'Enter' || ev.shiftKey) return;
      const v = ta.value, p = ta.selectionStart, ls = v.lastIndexOf('\n', p - 1) + 1, line = v.slice(ls, p), m = line.match(/^(\s*)(- \[[ x]\] |\[[ x]\] |- |\d+\. )/);
      if (!m) return; ev.preventDefault();
      if (line.trim() === m[2].trim()) { setTa(ta, v.slice(0, ls) + v.slice(p), ls); return; }   /* empty bullet: end the list */
      let mk = m[2]; if (/\[x\]/.test(mk)) mk = mk.replace('[x]', '[ ]'); const num = mk.match(/^(\d+)\. /); if (num) mk = (+num[1] + 1) + '. ';
      const ins = '\n' + m[1] + mk; setTa(ta, v.slice(0, p) + ins + v.slice(p), p + ins.length);
    });
    node.addEventListener('click', ev => {
      const b = ev.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'md') { const ta = node._ta && node.contains(node._ta) ? node._ta : node.querySelector('.nj-md'), s0 = ta.selectionStart, s1 = ta.selectionEnd, v = ta.value, m = b.dataset.m;
        if (m === 'b' || m === 'i') wrapTa(ta, m === 'b' ? '**' : '_');
        else { const ls = v.lastIndexOf('\n', s0 - 1) + 1, mk = m === 'ul' ? '- ' : '[ ] ', line = v.slice(ls); const has = line.startsWith(mk); setTa(ta, has ? v.slice(0, ls) + line.slice(mk.length) : v.slice(0, ls) + mk + line, has ? s0 - mk.length : s0 + mk.length); }
        ta.focus(); return; }
      if (x === 'done') { close(); return; }
      if (x === 'rate') { n.rating = n.rating === +b.dataset.v ? 0 : +b.dataset.v; sv(); draw(); return; }
      if (x === 'del') uiAsk('Delete this note?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete e.se.notes[e.id]; sv(); close(); } });
    });
    const esc2 = ev => { if (ev.key === 'Escape') { document.removeEventListener('keydown', esc2); close(); } }; document.addEventListener('keydown', esc2); back.onclick = () => { document.removeEventListener('keydown', esc2); close(); };
    draw(); void node.offsetWidth; node.classList.add('on'); back.classList.add('on');
  }
  return { open: open };
})();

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
    const day = i => isoDay(Date.now() - i * 864e5);
    let streak = 0, i0 = cnt[day(0)] ? 0 : 1; while (cnt[day(i0 + streak)]) streak++;
    const tot = all.length + qk.length;
    const line = tot ? tot + (tot === 1 ? ' note' : ' notes') + (streak > 1 ? ' \u00B7 ' + streak + '-day streak' : '') + (cnt[day(0)] ? ' \u00B7 written today' : '') : 'Nothing written yet.';
    return '<section class="box nb-cover nb-lite"><div class="nb-hero"><div><h2>Journal</h2><p class="mut">' + line + '</p></div>' + (tot ? '<button class="btn sm" id="nExp" data-noic title="Download the whole journal as a text file" aria-label="Export">' + ic('download') + '</button>' : '') + '</div>' +
      '<div class="nb-tabs" id="nSeg" role="tablist">' +
      '<button class="nb-tab' + (tab === 'riyaz' ? ' on' : '') + '" role="tab" data-t="riyaz" data-noic>AFTER PRACTICE</button>' +
      '<button class="nb-tab' + (tab === 'mine' ? ' on' : '') + '" role="tab" data-t="mine" data-noic>MY NOTES</button>' +
      '</div></section>';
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

  const editSheet = e => StageNote.open(e, refresh);

  /* unsent text is kept as a draft, so leaving the page never loses a thought */
  const dr = () => (S.cfg.nbDraft = S.cfg.nbDraft || {});
  const clearDraft = key => { delete dr()[key]; };
  const empty = what => '<p class="mut nb-none">' + what + '</p>';
  const searchBox = ph => '<div class="nb-search"><input id="nSearch" type="search" placeholder="' + ph + '" value="' + esc(q) + '" aria-label="Search"></div>';
  const MANY = 2;
  const keepSearch = fn => e => { q = e.target.value.toLowerCase(); const pos = e.target.selectionStart; fn(); const n = $('#nSearch', el); if (n) { n.focus(); n.setSelectionRange(pos, pos); } };
  const toggleMdCk = (src, idx) => {
    let n = 0;
    return String(src || '').split('\n').map(line => {
      const m = line.match(/^(\s*(?:[-*]\s+)?)\[([ xX])\](\s+.*)$/);
      if (!m || !m[3].trim()) return line;
      if (n++ !== idx) return line;
      return m[1] + '[' + (m[2] === ' ' ? 'x' : ' ') + ']' + m[3];
    }).join('\n');
  };

  /* ---------------- RIYAZ JOURNAL ---------------- */
  function riyaz() {
    const all = riyazEntries(), host = $('#nBody', el), qt = q.trim();
    const fix = all.filter(e => e.n.next && !e.n.fixed);
    if ((flt === 'fix' && !fix.length) || (flt !== 'all' && flt !== 'fix' && !all.some(e => e.id === flt))) flt = 'all';
    const chips = [['all', 'ALL']].concat(fix.length ? [['fix', 'TO FIX (' + fix.length + ')']] : []).concat(STAGES.filter(s => all.some(e => e.id === s.id)).map(s => [s.id, s.short]));
    const list = all.filter(e => (flt === 'all' || (flt === 'fix' ? e.n.next && !e.n.fixed : e.id === flt)) && (!qt || JSON.stringify(e.n).toLowerCase().includes(qt) || (e.sn || '').toLowerCase().includes(qt) || stg(e.id).short.toLowerCase().includes(qt)));
    const byDay = {}; list.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    const pages = Object.keys(byDay).sort().reverse().map(k => {
      const es = byDay[k], tot = Math.round(daySecs(k) / 60);
      return '<article class="nj-day"><h4><b>' + fmtD(k) + '</b>' + (tot ? '<span class="mut">' + tot + ' min</span>' : '') + '</h4>' + es.map(e => { const n = e.n;
        const fixBox = n.next ? '<div class="nj-fixc' + (n.fixed ? ' done' : '') + '"><button type="button" class="nj-fl" data-tfx="1" data-noic title="Toggle fixed">' + (n.fixed ? 'Fixed \u2713' : 'Fix next') + '</button><div class="md">' + mdLite(n.next) + '</div></div>' : '';
        return '<div class="nj-e' + (n.fixed ? ' fx' : '') + '" data-e="' + k + '|' + e.se.id + '|' + e.id + '"><div class="nj-h"><span class="nj-ic">' + ic(e.id) + '</span><b>' + esc(stg(e.id).short) + '</b>' + stars(n.rating) + '<span class="nj-sp"></span><span class="nj-t mut">' + fmtT(e.t) + (e.sn ? ' \u00B7 ' + esc(e.sn) : '') + (e.secs ? ' \u00B7 ' + mins(e.secs) : '') + '</span><button class="nb-ib" data-ed="1" data-noic aria-label="Edit note">' + ic('edit') + '</button></div>' +
          (n.feel ? '<div class="md nj-body">' + mdLite(n.feel) + '</div>' : '') + fixBox + '</div>'; }).join('') + '</article>';
    }).join('');
    const tools = all.length > MANY;
    host.innerHTML =
      (fix.length ? '<section class="box nb-fixlist"><h3>FIX NEXT TIME <span class="tag">' + fix.length + '</span></h3><ul>' + fix.slice(0, 8).map(f => {
        const s = stg(f.id);
        return '<li data-fxe="' + f.k + '|' + f.se.id + '|' + f.id + '">' + ic(s.id) + '<button type="button" class="nb-fxt" data-fop="1" data-noic><span><b>' + esc(s.short) + '</b> <small class="mut">\u00B7 ' + fmtD(f.k) + '</small></span><span class="nb-fxv">' + esc(f.n.next) + '</span></button><button class="btn sm" data-fx="' + f.k + '|' + f.se.id + '|' + f.id + '" data-noic aria-label="Mark fixed" title="Mark fixed">' + ic('check') + '</button></li>';
      }).join('') + '</ul></section>' : '') +
      '<section class="box nb-book">' + (tools ? searchBox('Search notes, stages, sessions\u2026') + (chips.length > 2 ? '<div class="nfilters">' + chips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + esc(c[1]) + '</button>').join('') + '</div>' : '') : '') +
      (list.length ? pages : (all.length ? empty('Nothing matches.') : empty('After each stage you can rate it and write one line. Those notes collect here, day by day.'))) + '</section>';
    host.onclick = ev => {
      const f = ev.target.closest('[data-f]'); if (f) { flt = f.dataset.f; riyaz(); return; }
      const fx = ev.target.closest('[data-fx]'); if (fx) { const p = fx.dataset.fx.split('|'), se = sessList(S.days[p[0]]).find(z => z.id === p[1]); if (se && se.notes[p[2]]) { se.notes[p[2]].fixed = true; sessSync(S.days[p[0]]); save(); toast('Marked done'); refresh(); } return; }
      const fop = ev.target.closest('[data-fop]'); if (fop) { const en = fop.closest('[data-fxe]').dataset.fxe.split('|'), e = all.find(z => z.k === en[0] && z.se.id === en[1] && z.id === en[2]); if (e) editSheet(e); return; }
      const tfx = ev.target.closest('[data-tfx]'); if (tfx) { const en = tfx.closest('[data-e]').dataset.e.split('|'), e = all.find(z => z.k === en[0] && z.se.id === en[1] && z.id === en[2]); if (e) { e.n.fixed = !e.n.fixed; sessSync(S.days[e.k]); save(); toast(e.n.fixed ? 'Marked fixed' : 'Moved back to Fix next'); refresh(); } return; }
      const ck = ev.target.closest('.nj-e .md li.ck'); if (ck && !ev.target.closest('a')) {
        const card = ck.closest('[data-e]'), en = card.dataset.e.split('|'), e = all.find(z => z.k === en[0] && z.se.id === en[1] && z.id === en[2]);
        const box = ck.closest('.md'); if (e && box) {
          const idx = Array.from(box.querySelectorAll('li.ck')).indexOf(ck), isFix = !!ck.closest('.nj-fixc');
          if (isFix) e.n.next = toggleMdCk(e.n.next, idx); else e.n.feel = toggleMdCk(e.n.feel, idx);
          sessSync(S.days[e.k]); save(); riyaz();
        }
        return;
      }
      const ed = ev.target.closest('[data-ed]'); if (ed) { const en = ed.closest('[data-e]').dataset.e.split('|'), e = all.find(z => z.k === en[0] && z.se.id === en[1] && z.id === en[2]); if (e) editSheet(e); return; }
      if (ev.target.closest('#nExp')) exportText();
    };
    const sr = $('#nSearch', el); if (sr) sr.oninput = keepSearch(riyaz);
  }

  /* ---------------- MY NOTES ---------------- */
  /* ---- a small rich-text editor for MY NOTES: bold, italic, underline, highlight, lists, checklist, link, divider ---- */
  const RT_TAGS = { B: 1, STRONG: 1, I: 1, EM: 1, U: 1, MARK: 1, A: 1, UL: 1, OL: 1, LI: 1, BR: 1, DIV: 1, P: 1, HR: 1 };
  function rtClean(html) {
    const t = document.createElement('template'); t.innerHTML = html || '';
    const walk = n => { [...n.childNodes].forEach(c => {
      if (c.nodeType === 3) return;
      if (c.nodeType !== 1) { c.remove(); return; }
      walk(c);
      let tag = c.tagName;
      if (tag === 'SPAN' || tag === 'FONT') { const bg = (c.style && c.style.backgroundColor) || ''; if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg)) { const m = document.createElement('mark'); while (c.firstChild) m.appendChild(c.firstChild); c.replaceWith(m); } else { c.replaceWith(...c.childNodes); } return; }
      if (!RT_TAGS[tag]) { c.replaceWith(...c.childNodes); return; }
      [...c.attributes].forEach(a => { const ok = (tag === 'A' && a.name === 'href' && /^(https?:|mailto:)/i.test(a.value)) || (a.name === 'class' && ((tag === 'UL' && a.value === 'nck') || (tag === 'LI' && a.value === 'done'))); if (!ok) c.removeAttribute(a.name); });
      if (tag === 'A') { if (!c.getAttribute('href')) { c.replaceWith(...c.childNodes); return; } c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); }
    }); };
    walk(t.content);
    return t.innerHTML.replace(/\u200B/g, '').replace(/(<br>\s*)+$/, '').trim();
  }
  const rtText = html => { const d = document.createElement('div'); d.innerHTML = html; d.querySelectorAll('li,div,p,br,ul,ol').forEach(e => e.insertAdjacentText('afterend', '\n')); return d.textContent.replace(/\n{3,}/g, '\n\n').trim(); };
  const RT_BTNS = [['b', '<b>B</b>', 'Bold'], ['i', '<i>I</i>', 'Italic'], ['u', '<u>U</u>', 'Underline'], ['hl', '<mark>H</mark>', 'Highlight'], ['ul', ic('list'), 'Bullet list'], ['ol', '1.', 'Numbered list'], ['ck', '\u2610', 'Checklist'], ['ln', ic('link'), 'Link'], ['hr', '\u2014', 'Divider']];
  const rtBar = () => '<div class="rt-bar" role="toolbar" aria-label="Formatting">' + RT_BTNS.map(b => '<button type="button" class="rt-b" data-rt="' + b[0] + '" data-noic title="' + b[2] + '" aria-label="' + b[2] + '">' + b[1] + '</button>').join('') + '</div>';
  const hlOf = (n, ed) => { let e = n && (n.nodeType === 1 ? n : n.parentElement); while (e && e !== ed) { if (e.tagName === 'MARK') return e; const bg = e.style && e.style.backgroundColor; if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg)) return e; e = e.parentElement; } return null; };
  function rtDo(cmd, ed) {
    ed.focus();
    const ex = (c, v) => { try { document.execCommand(c, false, v); } catch (e) { /* ignore */ } };
    if (cmd === 'b') ex('bold'); else if (cmd === 'i') ex('italic'); else if (cmd === 'u') ex('underline');
    else if (cmd === 'hl') { const sel = getSelection(); const inMark = hlOf(sel.anchorNode, ed); if (inMark && sel.isCollapsed) { const t = document.createTextNode('\u200B'); inMark.after(t); const r = document.createRange(); r.setStart(t, 1); r.collapse(true); sel.removeAllRanges(); sel.addRange(r); ex('styleWithCSS', true); ex('hiliteColor', 'transparent'); ex('styleWithCSS', false); } else if (inMark) { inMark.replaceWith(...inMark.childNodes); } else { ex('styleWithCSS', true); ex('hiliteColor', '#ffe066'); ex('styleWithCSS', false); } }
    else if (cmd === 'ul') ex('insertUnorderedList'); else if (cmd === 'ol') ex('insertOrderedList');
    else if (cmd === 'ck') { ex('insertUnorderedList'); const sel = getSelection(), n = sel.anchorNode, ul = n && (n.nodeType === 1 ? n : n.parentElement).closest('ul'); if (ul) ul.classList.toggle('nck'); }
    else if (cmd === 'hr') ex('insertHorizontalRule');
    else if (cmd === 'ln') { const sel = getSelection(), r = sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null; uiPrompt('Link address', 'https://').then(u => { if (!u) return; if (!/^(https?:|mailto:)/i.test(u)) u = 'https://' + u; ed.focus(); if (r) { sel.removeAllRanges(); sel.addRange(r); } if (r && !r.collapsed) ex('createLink', u); else ex('insertHTML', '<a href="' + esc(u) + '">' + esc(u) + '</a>&nbsp;'); }); }
  }
  const rtSync = (wrap, ed) => {
    const bar = wrap.querySelector('.rt-bar'); if (!bar) return;
    const st = c => { try { return document.queryCommandState(c); } catch (e) { return false; } };
    const sel = getSelection(), n = sel && sel.anchorNode, inEd = n && ed.contains(n);
    const el0 = inEd ? (n.nodeType === 1 ? n : n.parentElement) : null;
    const inCk = !!(el0 && el0.closest('ul.nck'));
    bar.querySelectorAll('[data-rt]').forEach(b => {
      const k = b.dataset.rt;
      const on = inEd && (k === 'b' ? st('bold') : k === 'i' ? st('italic') : k === 'u' ? st('underline') : k === 'hl' ? !!hlOf(n, ed) : k === 'ul' ? (st('insertUnorderedList') && !inCk) : k === 'ol' ? st('insertOrderedList') : k === 'ck' ? inCk : false);
      b.classList.toggle('on', on);
    });
  };
  const rtBind = (wrap, ed, onSave, onEsc) => {
    /* Enter never carries a highlight into the next line; Space after "-", "1.", or "[ ]" starts a list */
    ed.addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onSave) { e.preventDefault(); onSave(); return; }
      if (e.key === 'Escape' && onEsc) { e.preventDefault(); onEsc(); return; }
      if (e.key === ' ') {
        const sel = getSelection();
        if (sel && sel.isCollapsed && sel.anchorNode && sel.anchorNode.nodeType === 3) {
          const tn = sel.anchorNode, pre = tn.textContent.slice(0, sel.anchorOffset);
          if (/^(-|\*|1\.|\[\s?\])$/.test(pre) && !tn.parentElement.closest('li')) {
            e.preventDefault();
            const r = document.createRange(); r.setStart(tn, 0); r.setEnd(tn, sel.anchorOffset); sel.removeAllRanges(); sel.addRange(r);
            try { document.execCommand('delete'); } catch (err) { tn.textContent = tn.textContent.slice(sel.anchorOffset); }
            rtDo(pre === '1.' ? 'ol' : (pre[0] === '[' ? 'ck' : 'ul'), ed);
            rtSync(wrap, ed);
            return;
          }
        }
      }
      if (e.key !== 'Enter') return;
      const sel = getSelection(); if (!sel.isCollapsed || !sel.anchorNode) return;
      const m = hlOf(sel.anchorNode, ed); if (!m) return;
      const r0 = document.createRange(); r0.selectNodeContents(m); r0.setStart(sel.anchorNode, sel.anchorOffset);
      if (r0.toString().replace(/\u200B/g, '').length) return;
      const t = document.createTextNode('\u200B'); m.after(t);
      const r = document.createRange(); r.setStart(t, 1); r.collapse(true); sel.removeAllRanges(); sel.addRange(r);
    });
    const sync = () => rtSync(wrap, ed);
    ed.addEventListener('keyup', sync); ed.addEventListener('mouseup', sync); ed.addEventListener('focus', sync);
    wrap.querySelector('.rt-bar').addEventListener('mousedown', e => { if (e.target.closest('[data-rt]')) e.preventDefault(); });
    wrap.querySelector('.rt-bar').addEventListener('click', e => { const b = e.target.closest('[data-rt]'); if (b) { rtDo(b.dataset.rt, ed); sync(); } });
  };
  const noteHTML = x => x.html ? rtClean(x.html) : esc(x.text).replace(/\n/g, '<br>');
  const ckStats = h => {
    if (!h || !/class="nck"/.test(h)) return '';
    const d = document.createElement('div'); d.innerHTML = h;
    const all = d.querySelectorAll('ul.nck>li').length, dn = d.querySelectorAll('ul.nck>li.done').length;
    return all ? '<span class="nj-ckp' + (dn === all ? ' ok' : '') + '">' + dn + '/' + all + '</span>' : '';
  };

  let newPin = false;
  function mine() {
    const host = $('#nBody', el), allQ = quickList(), qt = q.trim().toLowerCase();
    const pinCnt = allQ.filter(x => x.pin).length;
    if (flt === 'pin' && !pinCnt) flt = 'all';
    const L = allQ.filter(x => (flt === 'all' || (flt === 'pin' ? x.pin : x.cat === flt)) && (!qt || (x.text || '').toLowerCase().includes(qt) || catOf(x.cat)[1].toLowerCase().includes(qt)));
    const card = x => '<div class="nj-card' + (x.pin ? ' pin' : '') + '" data-q="' + x.id + '"><div class="nb-body rt">' + noteHTML(x) + '</div><div class="nj-m">' +
      (x.cat && x.cat !== 'general' ? '<span class="nj-cat c-' + esc(x.cat) + '">' + esc(catOf(x.cat)[1]) + '</span>' : '') +
      '<span class="mut">' + fmtD(isoDay(x.t)) + '</span>' + ckStats(x.html) + '<span class="nj-sp"></span>' +
      '<button class="nb-ib' + (x.pin ? ' on' : '') + '" data-pin="' + x.id + '" data-noic aria-label="' + (x.pin ? 'Unpin' : 'Pin') + '" aria-pressed="' + !!x.pin + '" title="' + (x.pin ? 'Unpin' : 'Pin') + '">' + ic('star') + '</button>' +
      '<button class="nb-ib" data-qe="' + x.id + '" data-noic aria-label="Edit note" title="Edit">' + ic('edit') + '</button>' +
      '<button class="nb-ib" data-qd="' + x.id + '" data-noic aria-label="Delete note" title="Delete">' + ic('x') + '</button></div></div>';
    const pins = L.filter(x => x.pin), rest = L.filter(x => !x.pin);
    const tools = allQ.length > MANY;
    const fChips = [['all', 'ALL']].concat(pinCnt ? [['pin', 'PINNED (' + pinCnt + ')']] : []).concat(CATS.map(c => [c[0], c[1]]));
    host.innerHTML = '<section class="box nb-book"><div class="rt-wrap" id="qnWrap">' + rtBar() + '<div class="rt-ed" id="qnEd" contenteditable="true" role="textbox" aria-multiline="true" aria-label="New note" data-ph="' + (cat === 'teacher' ? 'What did your teacher say?' : cat === 'idea' ? 'An idea to try\u2026' : cat === 'todo' ? 'Something to remember\u2026' : 'Write a note\u2026 (- or [ ] for lists)') + '"></div></div>' +
      '<div class="qn"><div class="nfilters" id="qnCat">' + CATS.map(c => '<button class="chip' + (cat === c[0] ? ' on' : '') + '" data-c="' + c[0] + '" data-noic>' + c[1] + '</button>').join('') + '</div><div class="qn-act"><button type="button" class="btn sm' + (newPin ? ' hot' : '') + '" id="qnPin" data-noic aria-pressed="' + newPin + '" title="Pin on top">' + ic('star') + '</button><button class="btn hot" id="qnAdd" data-noic>SAVE</button></div></div></section>' +
      '<section class="box nb-book">' + (tools ? searchBox('Search my notes\u2026') + '<div class="nfilters">' + fChips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + esc(c[1]) + '</button>').join('') + '</div>' : '') +
      (L.length ? (pins.length ? '<div class="nb-cards">' + pins.map(card).join('') + '</div>' : '') + (rest.length ? '<div class="nb-cards">' + rest.map(card).join('') + '</div>' : '') : (allQ.length ? empty('Nothing matches.') : empty('What your teacher said, an idea, something to remember. Star important ones to keep them on top.'))) + '</section>';
    const ed = $('#qnEd', el);
    const add = () => { const html = rtClean(ed.innerHTML), tx = rtText(html); if (!tx && !/<hr/.test(html)) { ed.focus(); return; } (S.quick = S.quick || []).unshift({ id: 'q' + Date.now().toString(36), t: Date.now(), stage: 'quick', cat: cat, text: tx, html: html, pin: newPin || undefined }); newPin = false; clearDraft('mine'); save(); toast('Saved'); refresh(); };
    if (dr().mine) ed.innerHTML = rtClean(dr().mine);
    let dT2 = 0; ed.addEventListener('input', () => { dr().mine = ed.innerHTML; clearTimeout(dT2); dT2 = setTimeout(save, 400); });
    rtBind($('#qnWrap', el), ed, add); $('#qnAdd', el).onclick = add;
    $('#qnPin', el).onclick = () => { newPin = !newPin; const pb = $('#qnPin', el); pb.classList.toggle('hot', newPin); pb.setAttribute('aria-pressed', String(newPin)); };
    const sr = $('#nSearch', el); if (sr) sr.oninput = keepSearch(mine);
    host.onclick = e => {
      if (e.target.closest('#nExp')) { exportText(); return; }
      const c = e.target.closest('#qnCat [data-c]'); if (c) { cat = c.dataset.c; dr().mine = ed.innerHTML; mine(); return; }
      const f = e.target.closest('[data-f]'); if (f) { flt = f.dataset.f; mine(); return; }
      const pn = e.target.closest('[data-pin]'); if (pn) { const x = S.quick.find(z => z.id === pn.dataset.pin); if (x) { x.pin = !x.pin; save(); mine(); } return; }
      const qd = e.target.closest('[data-qd]'); if (qd) { uiAsk('Delete this note?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { S.quick = S.quick.filter(z => z.id !== qd.dataset.qd); save(); refresh(); } }); return; }
      const ec = e.target.closest('.nj-ecats [data-ec]'); if (ec) { ec.closest('.nj-ecats').querySelectorAll('[data-ec]').forEach(b => b.classList.toggle('on', b === ec)); return; }
      const qcn = e.target.closest('[data-qcancel]'); if (qcn) { mine(); return; }
      const li = e.target.closest('.nj-card ul.nck > li'); if (li && !e.target.closest('.editing') && !e.target.closest('a')) { const cd = li.closest('[data-q]'), x = S.quick.find(z => z.id === cd.dataset.q); li.classList.toggle('done'); if (x) { x.html = rtClean(cd.querySelector('.nb-body').innerHTML); x.text = rtText(x.html); save(); mine(); } return; }
      const qe = e.target.closest('[data-qe]'); if (qe) { const x = S.quick.find(z => z.id === qe.dataset.qe), cd = qe.closest('.nj-card'); if (!x || !cd) return;
        const saveEdit = () => {
          const ed2 = cd.querySelector('.rt-ed'), h = rtClean(ed2.innerHTML), t = rtText(h), catOn = cd.querySelector('.nj-ecats .chip.on');
          if (t || /<hr/.test(h)) { x.html = h; x.text = t; }
          if (catOn) x.cat = catOn.dataset.ec;
          save(); toast('Saved'); mine();
        };
        if (cd.classList.contains('editing')) { saveEdit(); return; }
        cd.classList.add('editing');
        const bodyEl = cd.querySelector('.nb-body'), metaEl = cd.querySelector('.nj-m');
        const w = document.createElement('div'); w.className = 'rt-wrap'; w.innerHTML = rtBar() + '<div class="rt-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Edit note">' + noteHTML(x) + '</div>';
        const cats = document.createElement('div'); cats.className = 'nfilters nj-ecats';
        cats.innerHTML = CATS.map(c2 => '<button type="button" class="chip' + ((x.cat || 'general') === c2[0] ? ' on' : '') + '" data-ec="' + c2[0] + '" data-noic>' + c2[1] + '</button>').join('');
        bodyEl.replaceWith(w); w.after(cats);
        metaEl.innerHTML = '<span class="nj-sp"></span><button type="button" class="btn sm" data-qcancel="1" data-noic>Cancel</button><button type="button" class="btn sm hot" data-qe="' + x.id + '" data-noic>' + ic('check') + ' SAVE</button>';
        const ed2 = w.querySelector('.rt-ed'); rtBind(w, ed2, saveEdit, () => mine()); ed2.focus();
        const r = document.createRange(); r.selectNodeContents(ed2); r.collapse(false); const sl = getSelection(); sl.removeAllRanges(); sl.addRange(r);
      }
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
