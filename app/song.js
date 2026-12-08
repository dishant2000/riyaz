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
  const SG = S.song, _save = typeof window.save === 'function' ? window.save : () => {}; let recClean = null, stepOpen = null, moreOpen = false, saveT = 0;
  const markSaved = () => {
    const el = $('#sgSaveInd', box); if (!el) return;
    el.textContent = 'Saving…'; el.classList.add('busy'); el.classList.remove('ok');
    clearTimeout(saveT);
    saveT = setTimeout(() => { if (!el.isConnected) return; el.textContent = '✓ Saved'; el.classList.remove('busy'); el.classList.add('ok'); }, 220);
  };
  const save = () => { _save(); markSaved(); };
  const done = p => p.days.filter(d => d.done).length;
  const finished = p => p.days.length && done(p) >= p.days.length;
  /* in-progress pieces first (newest first), finished ones after */
  const keys = () => Object.keys(SG.items).sort((a, b) => (finished(SG.items[a]) - finished(SG.items[b])) || b.localeCompare(a));
  function newPiece() {
    const k = dkey() + '-' + Date.now().toString(36);
    SG.items[k] = { id: k, type: 'SONG', title: '', by: '', raga: '', link: '', text: '', sheet: { lFg: '', lBg: '', nFg: '', nBg: '', sep: '→', view: 'sheet', sing: false, lines: [{ id: 'l1', kind: 'combo', words: '', notes: [] }] }, log: [], days: songTpl().map(t => ({ t: t, done: false, note: '' })) };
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
  let sheetCfgOpen = false, sgSub = 'practice', lastNoteEl = null, quickNotes = 'swar', sgTimers = [], sgPlaying = -1, sgFocus = false, sgMidiOn = false, lastMidiAt = 0, quickOpen = false, openJrn = {};
  function openSongHelp(sh) {
    const sep = (sh && sh.sep) || '→';
    const bk = document.createElement('div'); bk.className = 'dlg-back';
    const row = (k, d) => '<div class="sg-hrow"><div class="sg-hkeys">' + k + '</div><div class="sg-hdesc">' + d + '</div></div>';
    const kb = t => '<kbd class="sg-kbd">' + esc(t) + '</kbd>';
    bk.innerHTML = '<div class="box dlg sg-help-dlg" role="dialog" aria-modal="true">' +
      '<h3>SHORTCUTS &amp; NOTATION GUIDE</h3>' +
      '<div class="sg-help-cards">' +
        '<div class="sg-hcard">' +
          '<div class="sg-hcard-t">HOLD (' + kb('—') + ') · Stretch a note</div>' +
          '<p>Want <b>Sa</b> to ring smoothly across 2 letters (like <i>Laa</i>)? Put <b>Sa</b> on <i>L</i> and press ' + kb('-') + ' on <i>a</i> to insert <b>—</b>. It holds for 2 beats without re-striking.</p>' +
        '</div>' +
        '<div class="sg-hcard">' +
          '<div class="sg-hcard-t">SWITCH (' + kb(sep) + ') · Two notes on one letter</div>' +
          '<p>Need two notes on the same letter? Type the first note, press ' + kb('0') + ' or ' + kb('+') + ' for <b>' + esc(sep) + '</b>, then type the next note (e.g. <code>Sa' + esc(sep) + 'Re</code>).</p>' +
        '</div>' +
      '</div>' +
      '<div class="sg-hsec">KEYBOARD &amp; MIDI</div>' +
      '<div class="sg-htbl">' +
        row(kb('1') + ' – ' + kb('7'), 'Insert note (follows selected Thaat / Scale)') +
        row(kb('Ctrl') + ' + ' + kb('2/3/4/6/7'), 'Komal / Tivra / Sharp / Flat') +
        row(kb('-'), 'Insert <b>—</b> Hold (stretch previous note)') +
        row(kb('0') + ' or ' + kb('+'), 'Insert <b>' + esc(sep) + '</b> Switch inside same letter') +
        row(kb('*') + ' / ' + kb('/') + ' or ' + kb(']') + ' ' + kb('['), 'Octave Up / Down on current note') +
        row(kb('Alt') + ' + ' + kb('A') + ' or ' + kb('!') + ' ' + kb('~') + ' ' + kb('_'), 'Per-note Staccato (<b>!</b>), Legato (<b>~</b>), Stretch (<b>_</b>)') +
        row(kb('Space'), 'Play / Stop selected line (or whole song)') +
        row(kb('Arrows') + ' / ' + kb('Enter'), 'Move across letters &amp; lines') +
        row(kb('Ctrl') + ' + ' + kb('Enter') + ' / ' + kb('Del'), 'Add new line below / Delete current line') +
        row(kb('Backspace'), 'On empty box: jump to previous letter') +
        row(kb('Alt') + ' + ' + kb('M') + ' / ' + kb('MIDI'), 'Toggle MIDI input (adds 1 note per key press)') +
      '</div>' +
      '<div class="row dlg-btns" style="margin-top:14px"><button type="button" class="btn hot" id="sgHClose" data-noic>GOT IT</button></div>' +
    '</div>';
    const close = () => { document.removeEventListener('keydown', onK, true); bk.classList.add('out'); setTimeout(() => bk.remove(), 170); };
    const onK = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onK, true);
    bk.onclick = e => { if (e.target === bk || e.target.id === 'sgHClose') close(); };
    document.body.appendChild(bk);
  }
  function setSgFocus(on) {
    sgFocus = !!on;
    document.body.classList.toggle('sg-focus', sgFocus);
    const b = $('#sgFocusTog', box);
    if (b) b.classList.toggle('on', sgFocus);
  }
  function stopSongPlay() {
    while (sgTimers.length) clearTimeout(sgTimers.pop());
    sgPlaying = -1;
    if (typeof killVoices === 'function') killVoices(0.06);
    box.querySelectorAll('.sg-lplay.on').forEach(b => { b.classList.remove('on'); b.innerHTML = ic('play'); });
    const pa = $('#sgPlayAll', box);
    if (pa) { pa.classList.remove('on'); pa.innerHTML = ic('play') + '<span>Song</span>'; }
    box.querySelectorAll('.sg-col.playing').forEach(c => c.classList.remove('playing'));
  }
  const SG_SCALES = {
    all:        { lbl: 'All 12 (Chromatic)', semis: null, flat: null },
    bilawal:    { lbl: 'Thaat: Bilawal (Major)', semis: [0,2,4,5,7,9,11], flat: false, grp: 'Thaat' },
    kalyan:     { lbl: 'Thaat: Kalyan (Lydian)', semis: [0,2,4,6,7,9,11], flat: false, grp: 'Thaat' },
    khamaj:     { lbl: 'Thaat: Khamaj (Mixolydian)', semis: [0,2,4,5,7,9,10], flat: true, grp: 'Thaat' },
    kafi:       { lbl: 'Thaat: Kafi (Dorian)', semis: [0,2,3,5,7,9,10], flat: true, grp: 'Thaat' },
    asavari:    { lbl: 'Thaat: Asavari (Nat. Minor)', semis: [0,2,3,5,7,8,10], flat: true, grp: 'Thaat' },
    bhairavi:   { lbl: 'Thaat: Bhairavi (Phrygian)', semis: [0,1,3,5,7,8,10], flat: true, grp: 'Thaat' },
    bhairav:    { lbl: 'Thaat: Bhairav', semis: [0,1,4,5,7,8,11], flat: true, grp: 'Thaat' },
    purvi:      { lbl: 'Thaat: Purvi', semis: [0,1,4,6,7,8,11], flat: true, grp: 'Thaat' },
    marwa:      { lbl: 'Thaat: Marwa', semis: [0,1,4,6,7,9,11], flat: true, grp: 'Thaat' },
    todi:       { lbl: 'Thaat: Todi', semis: [0,1,3,6,7,8,11], flat: true, grp: 'Thaat' },
    major:      { lbl: 'Scale: Major (Ionian)', semis: [0,2,4,5,7,9,11], flat: false, grp: 'Scale' },
    minor:      { lbl: 'Scale: Natural Minor', semis: [0,2,3,5,7,8,10], flat: true, grp: 'Scale' },
    harm_minor: { lbl: 'Scale: Harmonic Minor', semis: [0,2,3,5,7,8,11], flat: true, grp: 'Scale' },
    mel_minor:  { lbl: 'Scale: Melodic Minor', semis: [0,2,3,5,7,9,11], flat: false, grp: 'Scale' },
    pent_maj:   { lbl: 'Scale: Major Pentatonic', semis: [0,2,4,7,9], flat: false, grp: 'Scale' },
    pent_min:   { lbl: 'Scale: Minor Pentatonic', semis: [0,3,5,7,10], flat: true, grp: 'Scale' },
    blues:      { lbl: 'Scale: Blues', semis: [0,3,5,6,7,10], flat: true, grp: 'Scale' }
  };
  const W_NAMES_DEF = ['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
  const W_NAMES_SHARP = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const W_NAMES_FLAT = ['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
  const SW_NAMES = ['Sa','Re♭','Re','Ga♭','Ga','Ma','Ma♯','Pa','Dha♭','Dha','Ni♭','Ni'];
  function snapMidiToScale(n, rootPc, semis) {
    if (!semis || !semis.length) return n;
    for (let d = 0; d <= 6; d++) {
      for (const s of (d === 0 ? [0] : [-d, d])) {
        const cand = n + s, pc = ((cand - rootPc) % 12 + 12) % 12;
        if (semis.indexOf(pc) >= 0) return cand;
      }
    }
    return n;
  }
  function westSpellNames(sh) {
    const sc = SG_SCALES[(sh && sh.scale) || 'all'];
    if (!sc || !sc.semis) return W_NAMES_DEF;
    const r = sh && sh.wRoot != null ? +sh.wRoot : 0;
    if (sc.flat === true || [5, 10, 3, 8, 1].indexOf(r) >= 0) return W_NAMES_FLAT;
    if (sc.flat === false) return W_NAMES_SHARP;
    return W_NAMES_DEF;
  }
  const W_PC = { c:0, 'c#':1, 'c♯':1, db:1, 'd♭':1, d:2, 'd#':3, 'd♯':3, eb:3, 'e♭':3, e:4, f:5, 'f#':6, 'f♯':6, gb:6, 'g♭':6, g:7, 'g#':8, 'g♯':8, ab:8, 'a♭':8, a:9, 'a#':10, 'a♯':10, bb:10, 'b♭':10, b:11 };
  const S_SEMI = { s:0, sa:0, 're♭':1, rb:1, r1:1, re:2, r:2, 'ga♭':3, gb:3, g1:3, ga:4, g:4, ma:5, m:5, 'ma♯':6, 'ma#':6, m2:6, pa:7, p:7, 'dha♭':8, db:8, d1:8, dha:9, d:9, 'ni♭':10, nb:10, n1:10, ni:11, n:11 };
  function convertNotePart(pt, sh, toMode) {
    let s = String(pt || '').trim(); if (!s) return s;
    let suf = '';
    if (/[!_~]$/.test(s) && !(sh.sep === '~' && s.endsWith('~'))) { suf = s.slice(-1); s = s.slice(0, -1).trim(); }
    let octShift = 0;
    while (s.startsWith('.')) { octShift -= 12; s = s.slice(1); }
    while (s.endsWith("'")) { octShift += 12; s = s.slice(0, -1); }
    const sa = (typeof S !== 'undefined' && S.cfg && S.cfg.sa != null) ? S.cfg.sa : 50;
    if (toMode === 'west') {
      const sm = S_SEMI[s.toLowerCase()];
      if (sm == null) return pt;
      const m = sa + ((sh.sOct || 0) * 12) + octShift + sm;
      const wNames = westSpellNames(sh), pc = ((m % 12) + 12) % 12, oct = Math.floor(m / 12) - 1;
      return wNames[pc] + oct + suf;
    }
    const wm = s.match(/^([a-g][#♯b♭]?)(\d)?$/i);
    if (!wm || (!wm[2] && !/^[cdfab][#♯b♭]?$/i.test(s))) return pt;
    const pc = W_PC[wm[1].toLowerCase()]; if (pc == null) return pt;
    const oct = wm[2] != null ? +wm[2] : (sh.wOct != null ? sh.wOct : 4);
    const m = 12 * (oct + 1) + pc + octShift;
    const diff = m - sa, semi = ((diff % 12) + 12) % 12, relOct = Math.floor(diff / 12) - (sh.sOct || 0);
    let out = SW_NAMES[semi];
    if (relOct < 0) out = '.'.repeat(Math.min(2, -relOct)) + out;
    else if (relOct > 0) out = out + "'".repeat(Math.min(2, relOct));
    return out + suf;
  }
  function convertSheetNotes(p, toMode) {
    const sh = ensureSheet(p), sep = sh.sep || '→';
    (sh.lines || []).forEach(ln => {
      if (!ln || ln.kind !== 'combo' || !Array.isArray(ln.notes)) return;
      ln.notes = ln.notes.map(raw => {
        const txt = String(raw || '').trim();
        if (!txt || isHoldTok(txt)) return raw;
        const parts = sep && txt.indexOf(sep) >= 0 ? txt.split(sep) : [txt];
        return parts.map(pt => convertNotePart(pt, sh, toMode)).join(sep);
      });
    });
  }
  function noteTokenFreq(tok, sh) {
    let t = String(tok || '').trim(); if (!t) return null;
    let octShift = 0;
    while (t.startsWith('.')) { octShift -= 12; t = t.slice(1); }
    while (t.endsWith("'")) { octShift += 12; t = t.slice(0, -1); }
    const wm = t.match(/^([a-g][#♯b♭]?)(\d)?$/i);
    if (wm && (quickNotes === 'west' || wm[2] != null || /^[cdfab][#♯b♭]?$/i.test(t))) {
      const pc = W_PC[wm[1].toLowerCase()];
      if (pc != null && typeof midiHz === 'function') {
        const oct = wm[2] != null ? +wm[2] : (sh.wOct != null ? sh.wOct : 4);
        return midiHz(12 * (oct + 1) + pc + octShift);
      }
    }
    const low = t.toLowerCase();
    const sm = S_SEMI[low];
    if (sm != null && typeof semiFreq === 'function') return semiFreq(sm + ((sh.sOct || 0) * 12) + octShift);
    return null;
  }
  const isHoldTok = txt => /^[-—~…_]+$/.test(txt);
  function buildSongEvents(targetLines, sh) {
    const bpm = Math.max(30, Math.min(300, +(sh.bpm || (sh.spd ? Math.round(60000 / sh.spd) : 120)) || 120));
    const stepMs = Math.round(60000 / bpm), art = sh.art || 'legato';
    const artMul = a => a === 'staccato' ? 0.36 : a === 'stretch' ? 1.65 : 1.14;
    const artMin = a => a === 'staccato' ? 0.12 : 0.28;
    const events = [];
    let curMs = 0, lastEv = null;
    targetLines.forEach(({ ln, li }) => {
      if (!ln || ln.kind !== 'combo') return;
      const cols = [...box.querySelectorAll('[data-lcols="' + li + '"] .sg-col')];
      let lineHad = false;
      (ln.notes || []).forEach((raw, ci) => {
        const txt = String(raw || '').trim(); if (!txt) return;
        if (isHoldTok(txt) && lastEv) {
          lastEv.dur += (stepMs / 1000);
          events.push({ ms: curMs, f: null, col: cols[ci] });
          curMs += stepMs;
          lineHad = true;
          return;
        }
        const parts = sh.sep && txt.indexOf(sh.sep) >= 0 ? txt.split(sh.sep) : [txt];
        const parsed = parts.map(pt => {
          let s = String(pt || '').trim(), pa = art;
          if (s.endsWith('!')) { pa = 'staccato'; s = s.slice(0, -1).trim(); }
          else if (s.endsWith('_')) { pa = 'stretch'; s = s.slice(0, -1).trim(); }
          else if (s.endsWith('~') && sh.sep !== '~') { pa = 'legato'; s = s.slice(0, -1).trim(); }
          return { f: noteTokenFreq(s, sh), art: pa };
        }).filter(x => x.f);
        if (!parsed.length) return;
        lineHad = true;
        const subMs = Math.max(130, Math.floor(stepMs / parsed.length));
        parsed.forEach((item, fi) => {
          const ev = { ms: curMs + fi * subMs, dur: Math.max(artMin(item.art), (subMs / 1000) * artMul(item.art)), f: item.f, col: cols[ci] };
          events.push(ev);
          lastEv = ev;
        });
        curMs += stepMs;
      });
      if (lineHad) { curMs += 360; lastEv = null; }
    });
    return { events, totalMs: curMs, fade: art === 'staccato' ? 0.025 : art === 'stretch' ? 0.11 : 0.075 };
  }
  async function runSongEvents(built, tagId, btn, idleHtml) {
    const { events, totalMs } = built;
    if (!events.some(e => e.f)) { toast('Add notes above letters first'); return; }
    sgPlaying = tagId;
    if (btn) { btn.classList.add('on'); btn.innerHTML = idleHtml; }
    const instId = (typeof S !== 'undefined' && S.cfg && S.cfg.inst) ? S.cfg.inst : 'warmpiano';
    if (typeof loadInst === 'function') await loadInst(instId);
    if (sgPlaying !== tagId) return;
    const a = typeof ac === 'function' ? ac() : null; if (!a) { stopSongPlay(); return; }
    const t0 = a.currentTime + 0.05;
    events.forEach(ev => {
      if (ev.f) tone(ev.f, t0 + ev.ms / 1000, ev.dur, 0.22, instId);
      sgTimers.push(setTimeout(() => {
        if (sgPlaying !== tagId) return;
        box.querySelectorAll('.sg-col.playing').forEach(c => c.classList.remove('playing'));
        if (ev.col) ev.col.classList.add('playing');
      }, ev.ms));
    });
    sgTimers.push(setTimeout(() => { if (sgPlaying === tagId) stopSongPlay(); }, totalMs + 280));
  }
  async function playSongAll(btn) {
    const p = SG.items[SG.cur]; if (!p) return;
    const sh = ensureSheet(p), wasAll = sgPlaying === -2;
    stopSongPlay();
    if (wasAll) return;
    const built = buildSongEvents(sh.lines.map((ln, li) => ({ ln, li })), sh);
    await runSongEvents(built, -2, btn, ic('stop') + '<span>Stop</span>');
  }
  async function playSongLine(li, btn) {
    const p = SG.items[SG.cur]; if (!p) return;
    const sh = ensureSheet(p), ln = sh.lines[li]; if (!ln) return;
    const wasSame = sgPlaying === li;
    stopSongPlay();
    if (wasSame) return;
    const built = buildSongEvents([{ ln, li }], sh);
    await runSongEvents(built, li, btn, ic('stop'));
  }
  function ensureSheet(p) {
    if (!p.sheet || typeof p.sheet !== 'object') {
      const seed = p.text ? p.text.split(/\r?\n/).filter(l => l.trim()).map((w, i) => ({ id: 'l' + i, kind: 'word', words: w.trim(), notes: [] })) : [];
      p.sheet = { lFg: '', lBg: '', nFg: '', nBg: '', sep: '→', sing: false, lines: seed };
    }
    const sh = p.sheet;
    if (!sh.sep) sh.sep = '→';
    if (!Array.isArray(sh.lines)) sh.lines = [];
    return sh;
  }
  function cssHex(val, fb) {
    const s = String(val || '').trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s;
    if (/^#[0-9a-f]{3}$/i.test(s)) return '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
    const m = s.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (m) return '#' + [m[1], m[2], m[3]].map(n => (+n).toString(16).padStart(2, '0')).join('');
    return fb;
  }
  function themeDefaults() {
    const cs = getComputedStyle(document.body || document.documentElement);
    const lFg = cssHex(cs.getPropertyValue('--ink'), '#eaeaea');
    const lBg = cssHex(cs.getPropertyValue('--paper'), '#161616');
    const nFg = cssHex(cs.getPropertyValue('--hot'), '#f5a623');
    const nBg = cssHex(cs.getPropertyValue('--bg2') || cs.getPropertyValue('--paper'), '#242424');
    return { lFg, lBg, nFg, nBg };
  }
  function noteWithSepHtml(val, sep) {
    const v = String(val || '').trim();
    if (!v) return '';
    if (!sep || v.indexOf(sep) < 0) return esc(v);
    return v.split(sep).map(part => '<span>' + esc(part.trim()) + '</span>').join('<i class="sg-tr-sym">' + esc(sep) + '</i>');
  }
  function syncLineChars(line, prevWords) {
    const chars = [...(line.words || '')].filter(c => !/\s/.test(c));
    const old = Array.isArray(line.notes) ? line.notes : [];
    if (prevWords == null || prevWords === line.words) {
      line.notes = chars.map((_, i) => old[i] || '');
      return;
    }
    const prev = [...String(prevWords)].filter(c => !/\s/.test(c));
    let p = 0;
    while (p < prev.length && p < chars.length && prev[p] === chars[p]) p++;
    let s = 0;
    while (s < prev.length - p && s < chars.length - p && prev[prev.length - 1 - s] === chars[chars.length - 1 - s]) s++;
    const oldMid = prev.length - p - s;
    const newMid = chars.length - p - s;
    const out = [];
    for (let i = 0; i < p; i++) out.push(old[i] || '');
    for (let i = 0; i < newMid; i++) out.push(i < oldMid ? (old[p + i] || '') : '');
    for (let i = 0; i < s; i++) out.push(old[prev.length - s + i] || '');
    line.notes = out;
  }
  function wordsToGroups(words, notes, sep, singMode, li) {
    const raw = String(words || '');
    if (!raw.trim()) return '<span class="mut" style="font-size:11.5px">Type words above to add notes per letter.</span>';
    const wList = raw.split(/\s+/).filter(Boolean);
    let ni = 0;
    return wList.map(w => {
      const cols = [...w].map(ch => {
        const idx = ni++;
        const nv = (notes && notes[idx]) || '';
        const hasTr = sep && nv.indexOf(sep) >= 0;
        if (singMode) {
          return '<span class="sg-col sing"><span class="sg-nt-ro' + (hasTr ? ' tr' : '') + '">' + (noteWithSepHtml(nv, sep) || '&nbsp;') + '</span><span class="sg-ch">' + esc(ch) + '</span></span>';
        }
        return '<span class="sg-col"><input type="text" class="sg-nbox' + (hasTr ? ' tr' : '') + '" data-ln="' + li + '" data-ci="' + idx + '" value="' + esc(nv) + '" placeholder="·" aria-label="Note for ' + esc(ch) + '"><span class="sg-ch">' + esc(ch) + '</span></span>';
      }).join('');
      return '<span class="sg-wgrp">' + cols + '</span>';
    }).join('');
  }
  function sheetHTML(p) {
    const sh = ensureSheet(p);
    const lSty = (sh.lFg ? 'color:' + esc(sh.lFg) + ';' : '') + (sh.lBg ? 'background:' + esc(sh.lBg) + ';' : '');
    const nSty = (sh.nFg ? 'color:' + esc(sh.nFg) + ';' : '') + (sh.nBg ? 'background:' + esc(sh.nBg) + ';' : '');
    const td = themeDefaults();
    const styleVars = '--sg-lfg:' + (sh.lFg || 'var(--ink)') + ';--sg-lbg:' + (sh.lBg || 'transparent') + ';--sg-nfg:' + (sh.nFg || 'var(--hot)') + ';--sg-nbg:' + (sh.nBg || 'color-mix(in srgb,var(--hot) 12%,var(--paper))') + ';';
    const seps = ['→', '-', '~', '/', '>'];
    const scKey = sh.scale || 'all', scObj = SG_SCALES[scKey] || SG_SCALES.all, wRoot = sh.wRoot != null ? +sh.wRoot : 0;
    const wSpell = westSpellNames(sh);
    const quickSw = SW_NAMES;
    const octVal = quickNotes === 'west' ? (sh.wOct != null ? sh.wOct : 4) : (sh.sOct || 0);
    const quickWe = wSpell.map(n => n + octVal);
    const qList = quickNotes === 'west' ? quickWe : quickSw;
    const sa = (typeof S !== 'undefined' && S.cfg && S.cfg.sa != null) ? S.cfg.sa : 50;
    const saTxt = (typeof midiName === 'function' ? midiName(sa) : 'Sa');
    const saTitle = saTxt + (typeof midiHz === 'function' ? ' · ' + Math.round(midiHz(sa)) + 'Hz (click to change)' : '');
    const octOpts = quickNotes === 'west' ? [[2,'Oct 2'],[3,'Oct 3'],[4,'Oct 4'],[5,'Oct 5']] : [[-1,'Low · Mandra'],[0,'Mid · Madhya'],[1,'High · Taar']];
    const bpmVal = Math.max(30, Math.min(300, +(sh.bpm || (sh.spd ? Math.round(60000 / sh.spd) : 120)) || 120));
    const artVal = sh.art || 'legato';
    const artLbl = artVal === 'staccato' ? 'Staccato' : artVal === 'stretch' ? 'Stretch' : 'Legato';
    const thOpts = Object.keys(SG_SCALES).filter(k => SG_SCALES[k].grp === 'Thaat').map(k => '<option value="' + k + '"' + (scKey === k ? ' selected' : '') + '>' + esc(SG_SCALES[k].lbl) + '</option>').join('');
    const scOpts = Object.keys(SG_SCALES).filter(k => SG_SCALES[k].grp === 'Scale').map(k => '<option value="' + k + '"' + (scKey === k ? ' selected' : '') + '>' + esc(SG_SCALES[k].lbl) + '</option>').join('');
    const scaleSelHtml = '<select class="sg-sel" id="sgScaleSel" aria-label="Thaat or Scale" title="Thaat / Scale"><option value="all"' + (scKey === 'all' ? ' selected' : '') + '>All 12 (Chromatic)</option><optgroup label="Thaats">' + thOpts + '</optgroup><optgroup label="Scales">' + scOpts + '</optgroup></select>';
    const wRootSelHtml = '<select class="sg-sel" id="sgWRootSel" aria-label="Scale Root" title="Scale Root">' + W_NAMES_DEF.map((nm, i) => '<option value="' + i + '"' + (wRoot === i ? ' selected' : '') + '>Root: ' + esc(nm) + '</option>').join('') + '</select>';
    return '<div class="sg-sheet" style="' + styleVars + '">' +
      '<div class="sg-sheet-bar">' +
        '<button type="button" class="btn sm hot' + (sgPlaying === -2 ? ' on' : '') + '" id="sgPlayAll" data-noic title="Play whole song (Space)" aria-label="Play whole song">' + ic(sgPlaying === -2 ? 'stop' : 'play') + '<span>' + (sgPlaying === -2 ? 'Stop' : 'Song') + '</span></button>' +
        '<button type="button" class="btn sm" id="sgAddCombo" data-noic title="Add Word + Notes line">' + ic('plus') + '<span>Notes</span></button>' +
        '<button type="button" class="btn sm" id="sgAddWord" data-noic title="Add Lyric-only line">' + ic('plus') + '<span>Lyric</span></button>' +
        '<span class="sg-bar-sp"></span>' +
        '<span class="sg-save-ind" id="sgSaveInd" aria-live="polite">✓ Saved</span>' +
        (!sh.sing ? '<button type="button" class="btn sm' + (sgMidiOn ? ' on' : '') + '" id="sgMidiTog" data-noic title="Toggle MIDI Keyboard input (Alt+M) — 1 note per key"><span class="sg-midi-dot"></span><span>' + (sgMidiOn ? 'MIDI: ON' : 'MIDI') + '</span></button>' : '') +
        (!sh.sing ? '<button type="button" class="btn sm' + (!SG.noKeys ? ' on' : '') + '" id="sgKeysTog" data-noic title="Turn ON/OFF keyboard shortcuts (1–7, -, +, *, Space)">' + (SG.noKeys ? 'Keys: OFF' : 'Keys') + '</button>' : '') +
        (!sh.sing ? '<button type="button" class="btn sm' + (quickOpen ? ' on' : '') + '" id="sgTapTog" data-noic title="Show/hide tap note keypad">Tap</button>' : '') +
        '<button type="button" class="btn sm' + (sh.sing ? ' on' : '') + '" id="sgSingTog" data-noic title="Sing View (hide inputs)" aria-label="Sing View">' + ic('eye') + '</button>' +
        '<button type="button" class="btn sm' + (sgFocus ? ' on' : '') + '" id="sgFocusTog" data-noic title="Focus Mode (Esc to exit)" aria-label="Focus Mode">' + ic('focus') + '</button>' +
        '<button type="button" class="btn sm' + (sheetCfgOpen ? ' on' : '') + '" id="sgCfgTog" data-noic title="Colors &amp; Transition Symbol" aria-label="Colors and Transition Symbol">' + ic('settings') + '</button>' +
        '<button type="button" class="btn sm" id="sgHelpBtn" data-noic title="Shortcuts &amp; Hold/Switch guide" aria-label="Shortcuts Guide">' + ic('guide') + '</button>' +
      '</div>' +
      '<div class="sg-play-bar">' +
        (quickNotes === 'swar' ? '<button type="button" class="lrn-util-pill" id="sgGoAudio" data-noic title="' + esc(saTitle) + '">Sa: <b id="sgSaLbl">' + esc(saTxt) + '</b> ▾</button>' : wRootSelHtml) +
        '<button type="button" class="chip" id="sgModeTog" data-noic title="Switch between Sa Re Ga and C D E">' + (quickNotes === 'swar' ? 'Sa Re Ga' : 'C D E') + '</button>' +
        scaleSelHtml +
        '<select class="sg-sel" id="sgOctSel" aria-label="Octave" title="Octave">' + octOpts.map(o => '<option value="' + o[0] + '"' + (octVal === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>' +
        '<span class="sg-bpm-ctl" title="Tempo (BPM)"><button type="button" class="btn sm" data-sbpm="-10" data-noic>−</button><input type="number" id="sgBpmIn" min="30" max="300" step="5" value="' + bpmVal + '" aria-label="Tempo BPM"><span class="sg-bpm-u">BPM</span><button type="button" class="btn sm" data-sbpm="10" data-noic>+</button></span>' +
        '<button type="button" class="chip" id="sgArtBtn" data-noic title="Toggle Legato / Staccato / Stretch">' + artLbl + '</button>' +
      '</div>' +
      (!sh.sing ? '<div class="mut" style="font-size:11px;line-height:1.3;text-align:left">' + (SG.noKeys ? 'Shortcuts <b>OFF</b> · Free typing mode' : '<b>1–7</b> notes · <b>Ctrl+2/3/4/6/7</b> komal/tivra · <b>-</b> hold · <b>0/+</b> switch · <b>* /</b> octave · <b>Space</b> play · <b>Arrows</b> move') + '</div>' : '') +
      (!sh.sing && quickOpen ? '<div class="sg-qbar">' +
        '<div class="sg-qrow">' +
          qList.map((n, qi) => {
            const rel = quickNotes === 'west' ? ((qi - wRoot) % 12 + 12) % 12 : qi;
            const inSc = !scObj.semis || scObj.semis.indexOf(rel) >= 0;
            return '<button type="button" class="chip' + (inSc ? '' : ' dim') + '" data-qins="' + esc(n) + '" data-noic>' + esc(n) + '</button>';
          }).join('') +
          '<button type="button" class="chip sg-qsep" data-qins="' + esc(sh.sep) + '" data-noic title="Insert transition symbol">' + esc(sh.sep) + ' Switch</button>' +
          '<button type="button" class="chip" data-qins="—" data-noic title="Hold / stretch previous note">— Hold</button>' +
          '<button type="button" class="chip" data-qoct="-1" data-noic title="Shift note octave down">Oct ↓</button>' +
          '<button type="button" class="chip" data-qoct="1" data-noic title="Shift note octave up">Oct ↑</button>' +
          '<button type="button" class="chip" data-qart="!" data-noic title="Per-note Staccato (!)">! Stac</button>' +
          '<button type="button" class="chip" data-qart="~" data-noic title="Per-note Legato (~)">~ Leg</button>' +
          '<button type="button" class="chip" data-qart="_" data-noic title="Per-note Stretch (_)">_ Str</button>' +
        '</div>' +
      '</div>' : '') +
      (sheetCfgOpen ? '<div class="sg-cfg">' +
        '<div class="sg-cfg-grid">' +
          '<label>Lyric Text<span class="sg-cp"><input type="color" data-scol="lFg" value="' + esc(sh.lFg || td.lFg) + '"><button type="button" class="btn sm" data-sclr="lFg" data-noic>Reset</button></span></label>' +
          '<label>Lyric BG<span class="sg-cp"><input type="color" data-scol="lBg" value="' + esc(sh.lBg || td.lBg) + '"><button type="button" class="btn sm" data-sclr="lBg" data-noic>Reset</button></span></label>' +
          '<label>Note Text<span class="sg-cp"><input type="color" data-scol="nFg" value="' + esc(sh.nFg || td.nFg) + '"><button type="button" class="btn sm" data-sclr="nFg" data-noic>Reset</button></span></label>' +
          '<label>Note BG<span class="sg-cp"><input type="color" data-scol="nBg" value="' + esc(sh.nBg || td.nBg) + '"><button type="button" class="btn sm" data-sclr="nBg" data-noic>Reset</button></span></label>' +
        '</div>' +
        '<div class="sg-sep-row"><span>Transition Symbol:</span>' +
          seps.map(x => '<button type="button" class="chip' + (sh.sep === x ? ' on' : '') + '" data-ssep="' + esc(x) + '" data-noic>' + esc(x) + '</button>').join('') +
          '<input type="text" id="sgSepIn" value="' + esc(sh.sep) + '" maxlength="4" aria-label="Custom transition symbol" style="width:46px;text-align:center">' +
          '<small class="mut">e.g. Sa' + esc(sh.sep) + 'Re or C' + esc(sh.sep) + 'D</small>' +
        '</div>' +
        '<div class="sg-sep-row"><span>Song File:</span>' +
          '<button type="button" class="btn sm" id="sg-exp" data-noic>↑ Export</button>' +
          '<button type="button" class="btn sm" id="sg-imp" data-noic>↓ Import (.json / .txt)</button>' +
        '</div>' +
      '</div>' : '') +
      '<div class="sg-lines" id="sgLines">' +
        (sh.lines.length ? sh.lines.map((ln, li) => {
          if (ln.kind === 'journal') {
            return '<div class="sg-line journal">' +
              (sh.sing
                ? '<div class="sg-jrn-ro" style="' + lSty + '">' + (esc(ln.words) || '&nbsp;') + '</div>'
                : '<div class="sg-line-top"><textarea class="sg-jrn-in" rows="2" style="' + lSty + '" data-lw="' + li + '" placeholder="Journal note, feel, cue, or reminder...">' + esc(ln.words) + '</textarea>' +
                    '<button type="button" class="btn sm" data-lrm="' + li + '" data-noic aria-label="Delete line">' + ic('x') + '</button></div>') +
            '</div>';
          }
          const jk = ln.id || ('i' + li), hasJ = !!(ln.jrn && ln.jrn.trim()), showJ = openJrn[jk] != null ? openJrn[jk] : hasJ;
          const jrnHtml = sh.sing
            ? (hasJ ? '<div class="sg-jrn-ro sub" style="' + lSty + '">' + esc(ln.jrn) + '</div>' : '')
            : (showJ ? '<input type="text" class="sg-jrn-in sub" style="' + lSty + '" data-lj="' + li + '" value="' + esc(ln.jrn || '') + '" placeholder="Journal / feel / cue for this line...">' : '');
          if (ln.kind === 'word') {
            return '<div class="sg-line word">' +
              (sh.sing
                ? '<div class="sg-word-ro" style="' + lSty + '">' + (esc(ln.words) || '&nbsp;') + '</div>'
                : '<div class="sg-line-top"><input type="text" class="sg-win" style="' + lSty + '" data-lw="' + li + '" value="' + esc(ln.words) + '" placeholder="Word / lyric line...">' +
                    '<button type="button" class="btn sm' + (hasJ || showJ ? ' on' : '') + '" data-ljrn="' + li + '" data-noic title="Line journal note" aria-label="Line journal">' + ic('notes') + '</button>' +
                    '<button type="button" class="btn sm" data-ltog="' + li + '" data-noic title="Add per-letter notes">+ Notes</button>' +
                    '<button type="button" class="btn sm" data-lrm="' + li + '" data-noic aria-label="Delete line">' + ic('x') + '</button></div>') +
              jrnHtml +
            '</div>';
          }
          return '<div class="sg-line combo">' +
            (sh.sing
              ? '<div class="sg-line-top" style="justify-content:flex-end"><button type="button" class="btn sm sg-lplay' + (sgPlaying === li ? ' on' : '') + '" data-lplay="' + li + '" data-noic title="Play line" aria-label="Play line">' + ic(sgPlaying === li ? 'stop' : 'play') + '</button></div>'
              : '<div class="sg-line-top"><input type="text" class="sg-win" style="' + lSty + '" data-lw="' + li + '" value="' + esc(ln.words) + '" placeholder="Type words (e.g. Lag ja gale)...">' +
              '<button type="button" class="btn sm sg-lplay' + (sgPlaying === li ? ' on' : '') + '" data-lplay="' + li + '" data-noic title="Play line" aria-label="Play line">' + ic(sgPlaying === li ? 'stop' : 'play') + '</button>' +
              '<button type="button" class="btn sm' + (hasJ || showJ ? ' on' : '') + '" data-ljrn="' + li + '" data-noic title="Line journal note" aria-label="Line journal">' + ic('notes') + '</button>' +
              '<button type="button" class="btn sm" data-ltog="' + li + '" data-noic title="Word only (hide notes)" aria-label="Word only">' + ic('minus') + '</button>' +
              '<button type="button" class="btn sm" data-lrm="' + li + '" data-noic title="Delete line" aria-label="Delete line">' + ic('x') + '</button></div>') +
            '<div class="sg-cols" data-lcols="' + li + '">' + wordsToGroups(ln.words, ln.notes, sh.sep, sh.sing, li) + '</div>' +
            jrnHtml +
          '</div>';
        }).join('') : '<p class="mut" style="margin:6px 0">Tap <b>+ Notes</b> or <b>+ Lyric</b> above to start writing.</p>') +
      '</div>' +
    '</div>';
  }
  const reSteps = () => { const p = SG.items[SG.cur], h = $('#sgSteps', box); if (p && h) h.innerHTML = stepsHTML(p); bindSteps(); refreshChip(); };
  const reSheet = () => { const p = SG.items[SG.cur], h = $('#sgSheetBox', box); if (p && h) h.innerHTML = sheetHTML(p); };
  const refreshChip = () => { const p = SG.items[SG.cur], c = $('.sgp.on', box); if (p && c) { c.classList.toggle('fin', !!finished(p)); c.querySelector('b').textContent = p.title || 'Untitled'; c.querySelector('small').textContent = finished(p) ? '✓ learnt' : done(p) + '/' + p.days.length; } };
  function draw() {
    if (recClean) { recClean(); recClean = null; }
    const ks = keys();
    if (!SG.cur || !SG.items[SG.cur]) SG.cur = ks[0] || null;
    const p = SG.cur ? SG.items[SG.cur] : null;
    const bar = '<div class="sgp-row" role="tablist" aria-label="Your pieces">' + ks.map(k => chip(k, SG.items[k])).join('') + '<button type="button" class="sgp add" id="sg-new" data-noic>+ New</button><input type="file" id="sg-imp-f" accept=".json,.txt,application/json,text/plain" hidden></div>';
    if (!p) { box.innerHTML = bar + '<p class="mut sg-empty">Add a song or swaramalika you are learning, or <button type="button" class="btn sm" id="sg-imp" data-noic>↓ Import</button> a song file.</p>'; bind(); return; }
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
      '<div class="lrn-tabs" id="sgSubTabs" role="tablist" style="margin:8px 0 10px">' +
        '<button type="button" class="lrn-tab' + (sgSub === 'practice' ? ' on' : '') + '" data-sgsub="practice" role="tab" data-noic>' + ic('list') + '<span>STEPS &amp; NOTES</span></button>' +
        '<button type="button" class="lrn-tab' + (sgSub === 'lyrics' ? ' on' : '') + '" data-sgsub="lyrics" role="tab" data-noic>' + ic('song') + '<span>LYRICS &amp; SHEET</span></button>' +
      '</div>' +
      (sgSub === 'lyrics'
        ? '<div id="sgSheetBox">' + sheetHTML(p) + '</div>'
        : '<div id="sgSteps">' + stepsHTML(p) + '</div>' +
          '<details class="sg-fold" id="sgNotes"><summary>NOTES <span class="mut">' + (p.log.length || '') + '</span></summary><div class="nb-compose"><textarea id="sgNt" rows="2" maxlength="400" placeholder="What improved, what to fix, what your teacher said"></textarea><button class="btn sm hot" id="sgNtAdd" data-noic>ADD</button></div>' +
          '<ul class="sg-log">' + p.log.slice().sort((a, b) => b.t - a.t).map(x => '<li><small>' + new Date(x.t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + '</small><span>' + esc(x.x) + '</span><button class="nb-ib" data-ld="' + x.id + '" data-noic aria-label="Delete note">×</button></li>').join('') + '</ul></details>' +
          '<details class="sg-fold"><summary>RECORD</summary><div id="sg-rec"></div></details>');
    bind();
    if (sgSub === 'practice') recClean = recorderWidget($('#sg-rec', box));
  }
  function bindSteps() {
    const ni = $('#st-new', box); if (!ni) return;
    ni.onkeydown = e => { if (e.key !== 'Enter') return; e.preventDefault(); const t = ni.value.trim(); if (!t) return; SG.items[SG.cur].days.push({ t: t, done: false, note: '' }); save(); reSteps(); const i2 = $('#st-new', box); if (i2) i2.focus(); };
    ni.onblur = () => { const t = ni.value.trim(); if (t) { SG.items[SG.cur].days.push({ t: t, done: false, note: '' }); save(); reSteps(); } };
  }
  function bind() {
    bindSteps();
    const n = $('#sg-new', box); if (n) n.onclick = newPiece;
    const imf = $('#sg-imp-f', box);
    if (imf) {
      imf.onchange = () => {
        const f = imf.files && imf.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => { importSongText(String(rd.result || ''), f.name || 'Imported Song'); };
        rd.onerror = () => toast('Could not read file');
        rd.readAsText(f);
        imf.value = '';
      };
    }
    const del = $('#sg-del', box); if (del) del.onclick = () => uiAsk('Delete this piece, its steps and notes?', { ok: 'DELETE', danger: 1 }).then(y => { if (y) { delete SG.items[SG.cur]; SG.cur = null; save(); draw(); } });
    const mo = $('#sgMore', box); if (mo) mo.onclick = () => { moreOpen = !moreOpen; draw(); };
    const na = $('#sgNtAdd', box); if (na) na.onclick = () => { const t = $('#sgNt', box), v = t.value.trim(); if (!v) return; SG.items[SG.cur].log.push({ id: 'n' + Date.now().toString(36), t: Date.now(), x: v }); save(); draw(); const d = $('#sgNotes', box); if (d) d.open = true; toast('Note added'); };
  }
  box.onclick = e => {
    if (e.target.closest('#sg-imp')) { const imf = $('#sg-imp-f', box); if (imf) imf.click(); return; }
    const pc = e.target.closest('[data-pc]'); if (pc) { SG.cur = pc.dataset.pc; stepOpen = null; moreOpen = false; save(); draw(); return; }
    const p = SG.items[SG.cur]; if (!p) return;
    if (e.target.closest('#sg-exp')) { exportSong(p); return; }
    const sub = e.target.closest('[data-sgsub]');
    if (sub) { stopSongPlay(); if (sub.dataset.sgsub !== 'lyrics') { setSgFocus(false); sgMidiOn = false; } sgSub = sub.dataset.sgsub; draw(); return; }
    if (e.target.closest('#sgFocusTog')) { setSgFocus(!sgFocus); return; }
    if (e.target.closest('#sgMidiTog')) {
      const curLn = lastNoteEl && box.contains(lastNoteEl) ? lastNoteEl.dataset.ln : null;
      const curCi = lastNoteEl && box.contains(lastNoteEl) ? lastNoteEl.dataset.ci : null;
      const restore = () => {
        const same = curLn != null && curCi != null ? box.querySelector('.sg-nbox[data-ln="' + curLn + '"][data-ci="' + curCi + '"]') : null;
        const target = same || $('.sg-line.sel .sg-nbox', box) || $('.sg-nbox', box);
        if (target) { target.focus(); target.select(); lastNoteEl = target; }
      };
      if (sgMidiOn) { sgMidiOn = false; reSheet(); restore(); toast('MIDI Input OFF'); return; }
      if (typeof midiSupported === 'function' && !midiSupported()) { toast('Web MIDI needs Chrome or Edge'); return; }
      const arm = () => { sgMidiOn = true; reSheet(); restore(); toast('MIDI Input ON — press 1 key per letter'); };
      if (typeof MIDI !== 'undefined' && MIDI.port) { arm(); return; }
      if (typeof midiConnect === 'function') {
        midiConnect().then(() => {
          if (MIDI.port) arm();
          else toast('No MIDI keyboard found — check Settings');
        }).catch(er => toast((er && er.message) || 'MIDI connection failed'));
      }
      return;
    }
    if (e.target.closest('#sgHelpBtn')) { openSongHelp(ensureSheet(p)); return; }
    const lp = e.target.closest('[data-lplay]');
    if (lp) { playSongLine(+lp.dataset.lplay, lp); return; }
    if (e.target.closest('#sgPlayAll')) { playSongAll($('#sgPlayAll', box)); return; }
    if (e.target.closest('#sgGoAudio')) {
      const dk = document.getElementById('dock'), tg = document.getElementById('dockTog');
      const isOpen = (dk && dk.classList.contains('open')) || document.body.classList.contains('sbr');
      if (!isOpen && tg) tg.click();
      const sa = document.getElementById('saSel');
      if (sa) setTimeout(() => { try { sa.focus({ preventScroll: false }); } catch (x) {} }, 120);
      return;
    }
    const sbpm = e.target.closest('[data-sbpm]');
    if (sbpm) {
      const sh = ensureSheet(p), cur = Math.max(30, Math.min(300, +(sh.bpm || 120) || 120));
      sh.bpm = Math.max(30, Math.min(300, cur + (+sbpm.dataset.sbpm)));
      save();
      const bi = $('#sgBpmIn', box); if (bi) bi.value = sh.bpm;
      return;
    }
    if (e.target.closest('#sgArtBtn')) {
      const sh = ensureSheet(p), cur = sh.art || 'legato';
      sh.art = cur === 'legato' ? 'staccato' : cur === 'staccato' ? 'stretch' : 'legato';
      save(); reSheet(); return;
    }
    if (e.target.closest('#sgKeysTog')) { SG.noKeys = !SG.noKeys; save(); reSheet(); toast(SG.noKeys ? 'Shortcuts OFF' : 'Shortcuts ON'); return; }
    if (e.target.closest('#sgTapTog')) { quickOpen = !quickOpen; reSheet(); return; }
    if (e.target.closest('#sgModeTog')) {
      const nxt = quickNotes === 'swar' ? 'west' : 'swar';
      convertSheetNotes(p, nxt);
      quickNotes = nxt; save(); reSheet(); return;
    }
    const qm = e.target.closest('[data-qmode]');
    if (qm) {
      const nxt = qm.dataset.qmode;
      if (nxt !== quickNotes) { convertSheetNotes(p, nxt); quickNotes = nxt; save(); }
      reSheet(); return;
    }
    const qi = e.target.closest('[data-qins]');
    if (qi) {
      if (!lastNoteEl || !box.contains(lastNoteEl)) { toast('Tap a note box above a letter first'); return; }
      const val = qi.dataset.qins;
      lastNoteEl.value = (lastNoteEl.value || '') + val;
      lastNoteEl.dispatchEvent(new Event('input', { bubbles: true }));
      lastNoteEl.focus();
      return;
    }
    const qo = e.target.closest('[data-qoct]');
    if (qo) {
      if (!lastNoteEl || !box.contains(lastNoteEl)) { toast('Tap a note box above a letter first'); return; }
      shiftNoteOctave(lastNoteEl, +qo.dataset.qoct, ensureSheet(p));
      lastNoteEl.focus();
      return;
    }
    const qa = e.target.closest('[data-qart]');
    if (qa) {
      if (!lastNoteEl || !box.contains(lastNoteEl)) { toast('Tap a note box above a letter first'); return; }
      setNoteArt(lastNoteEl, qa.dataset.qart, ensureSheet(p));
      lastNoteEl.focus();
      return;
    }
    const sv = e.target.closest('[data-sview]');
    if (sv) { ensureSheet(p).view = sv.dataset.sview; save(); reSheet(); return; }
    if (e.target.closest('#sgAddCombo')) { const sh = ensureSheet(p); sh.lines.push({ id: 'l' + Date.now().toString(36), kind: 'combo', words: '', notes: [] }); sh.sing = false; save(); reSheet(); const ins = box.querySelectorAll('.sg-win'); if (ins.length) ins[ins.length - 1].focus(); return; }
    if (e.target.closest('#sgAddWord')) { const sh = ensureSheet(p); sh.lines.push({ id: 'l' + Date.now().toString(36), kind: 'word', words: '', notes: [] }); sh.sing = false; save(); reSheet(); const ins = box.querySelectorAll('.sg-win'); if (ins.length) ins[ins.length - 1].focus(); return; }
    if (e.target.closest('#sgAddJrn')) { const sh = ensureSheet(p); sh.lines.push({ id: 'l' + Date.now().toString(36), kind: 'journal', words: '', notes: [] }); sh.sing = false; save(); reSheet(); const j = box.querySelectorAll('.sg-jrn-in'); if (j.length) j[j.length - 1].focus(); return; }
    if (e.target.closest('#sgSingTog')) { const sh = ensureSheet(p); sh.sing = !sh.sing; if (sh.sing) sgMidiOn = false; save(); reSheet(); return; }
    if (e.target.closest('#sgCfgTog')) { sheetCfgOpen = !sheetCfgOpen; reSheet(); return; }
    const sclr = e.target.closest('[data-sclr]');
    if (sclr) { ensureSheet(p)[sclr.dataset.sclr] = ''; save(); reSheet(); return; }
    const ssep = e.target.closest('[data-ssep]');
    if (ssep) { ensureSheet(p).sep = ssep.dataset.ssep; save(); reSheet(); return; }
    const ljrn = e.target.closest('[data-ljrn]');
    if (ljrn) {
      const li = +ljrn.dataset.ljrn, ln = ensureSheet(p).lines[li];
      if (ln) {
        const jk = ln.id || ('i' + li), cur = openJrn[jk] != null ? openJrn[jk] : !!(ln.jrn && ln.jrn.trim());
        openJrn[jk] = !cur;
        reSheet();
        if (openJrn[jk]) { const ta = box.querySelector('[data-lj="' + li + '"]'); if (ta) ta.focus(); }
      }
      return;
    }
    const ltog = e.target.closest('[data-ltog]');
    if (ltog) { const ln = ensureSheet(p).lines[+ltog.dataset.ltog]; if (ln) { ln.kind = ln.kind === 'word' ? 'combo' : 'word'; if (ln.kind === 'combo') syncLineChars(ln); save(); reSheet(); } return; }
    const lrm = e.target.closest('[data-lrm]');
    if (lrm) { ensureSheet(p).lines.splice(+lrm.dataset.lrm, 1); save(); reSheet(); return; }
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
  function setNoteArt(el, sym, sh) {
    const v = String(el.value || '').trim();
    if (v && isHoldTok(v)) return;
    const sep = (sh && sh.sep) || '→';
    if (!v || (/^[!_~]$/.test(v) && !(sep === '~' && v === '~'))) {
      const order = ['', '!', '~', '_'];
      const next = !sym ? order[(order.indexOf(v) + 1) % order.length] : (v === sym ? '' : sym);
      el.value = next;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const parts = v.indexOf(sep) >= 0 ? v.split(sep) : [v];
    let last = parts[parts.length - 1].trim(), cur = '';
    if (/[!_~]$/.test(last) && !(sep === '~' && last.endsWith('~'))) { cur = last.slice(-1); last = last.slice(0, -1).trim(); }
    if (!sym) { const order = ['', '!', '~', '_']; sym = order[(order.indexOf(cur) + 1) % order.length]; }
    else if (cur === sym) sym = '';
    parts[parts.length - 1] = last + sym;
    el.value = parts.join(sep);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function shiftNoteOctave(el, delta, sh) {
    const v = String(el.value || '').trim(); if (!v) return;
    const sep = (sh && sh.sep) || '→';
    const parts = v.indexOf(sep) >= 0 ? v.split(sep) : [v];
    let last = parts[parts.length - 1].trim(), suf = '';
    if (/[!_~]$/.test(last) && !(sep === '~' && last.endsWith('~'))) { suf = last.slice(-1); last = last.slice(0, -1).trim(); }
    const wm = last.match(/^([A-Ga-g][#♯b♭]?)(\d)?$/);
    if (wm) {
      const cur = wm[2] != null ? +wm[2] : (sh && sh.wOct != null ? sh.wOct : 4);
      const nxt = Math.max(1, Math.min(7, cur + delta));
      parts[parts.length - 1] = wm[1] + nxt + suf;
    } else {
      if (delta > 0) { if (last.startsWith('.')) last = last.slice(1); else last = last + '\''; }
      else { if (last.endsWith('\'')) last = last.slice(0, -1); else last = '.' + last; }
      parts[parts.length - 1] = last + suf;
    }
    el.value = parts.join(sep);
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  box.addEventListener('focusin', e => {
    if (e.target && e.target.classList && e.target.classList.contains('sg-nbox')) lastNoteEl = e.target;
    const lnEl = e.target && e.target.closest ? e.target.closest('.sg-line') : null;
    if (lnEl) { box.querySelectorAll('.sg-line.sel').forEach(x => x.classList.remove('sel')); lnEl.classList.add('sel'); }
  });
  box.addEventListener('pointerdown', e => {
    const lnEl = e.target && e.target.closest ? e.target.closest('.sg-line') : null;
    box.querySelectorAll('.sg-line.sel').forEach(x => x.classList.remove('sel'));
    if (lnEl) lnEl.classList.add('sel');
  });
  box.addEventListener('keydown', e => {
    const t = e.target;
    const inLine = t && t.closest ? t.closest('.sg-line') : null;
    if (inLine && e.ctrlKey && !e.metaKey && !e.altKey) {
      if (e.key === 'Enter') {
        e.preventDefault(); e.stopPropagation();
        const p = SG.items[SG.cur]; if (!p) return;
        const sh = ensureSheet(p), linesEl = [...box.querySelectorAll('.sg-line')], curIdx = linesEl.indexOf(inLine);
        const curKind = sh.lines[curIdx] && sh.lines[curIdx].kind === 'word' ? 'word' : 'combo';
        const insAt = curIdx >= 0 ? curIdx + 1 : sh.lines.length;
        sh.lines.splice(insAt, 0, { id: 'l' + Date.now().toString(36), kind: curKind, words: '', notes: [] });
        save(); reSheet();
        const nextLine = box.querySelectorAll('.sg-line')[insAt], w = nextLine && nextLine.querySelector('.sg-win');
        if (w) w.focus();
        return;
      }
      if (e.key === 'Delete') {
        e.preventDefault(); e.stopPropagation();
        const p = SG.items[SG.cur]; if (!p) return;
        const sh = ensureSheet(p), linesEl = [...box.querySelectorAll('.sg-line')], curIdx = linesEl.indexOf(inLine);
        if (curIdx >= 0 && curIdx < sh.lines.length) {
          sh.lines.splice(curIdx, 1); save(); reSheet();
          const allL = box.querySelectorAll('.sg-line'), tgt = allL[Math.min(curIdx, allL.length - 1)];
          const w = tgt && tgt.querySelector('.sg-win, .sg-jrn-in');
          if (w) w.focus();
        }
        return;
      }
    }
    const isN = t && t.classList && t.classList.contains('sg-nbox');
    const isW = t && t.classList && t.classList.contains('sg-win');
    if (!isN && !isW) return;
    if (!SG.noKeys) {
      if (isN && e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyA') {
        e.preventDefault(); e.stopPropagation();
        const p = SG.items[SG.cur]; setNoteArt(t, null, p ? ensureSheet(p) : null);
        return;
      }
      if (e.metaKey || e.altKey) return;
      if ((isN && e.code === 'Space') || (e.ctrlKey && e.code === 'Space')) {
        e.preventDefault(); e.stopPropagation();
        if (e.repeat) return;
        const lineEl = t.closest('.sg-line'), lpBtn = lineEl && lineEl.querySelector('[data-lplay]');
        if (lpBtn) lpBtn.click();
        return;
      }
    } else if (e.metaKey || e.altKey) return;
    if (isN && !SG.noKeys) {
      if (e.code === 'NumpadSubtract' || e.key === '-') {
        e.preventDefault(); e.stopPropagation();
        t.value = '—';
        t.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (e.code === 'NumpadMultiply' || e.key === '*' || e.key === ']') {
        e.preventDefault(); e.stopPropagation();
        const p = SG.items[SG.cur]; shiftNoteOctave(t, 1, p ? ensureSheet(p) : null);
        return;
      }
      if (e.code === 'NumpadDivide' || e.key === '/' || e.key === '[') {
        e.preventDefault(); e.stopPropagation();
        const p = SG.items[SG.cur]; shiftNoteOctave(t, -1, p ? ensureSheet(p) : null);
        return;
      }
      const m = !e.shiftKey ? (String(e.code || '').match(/^(?:Numpad|Digit)([0-7])$/) || (/^[0-7]$/.test(e.key) ? [0, e.key] : null)) : null;
      if (m) {
        e.preventDefault();
        e.stopPropagation();
        const d = +m[1], p = SG.items[SG.cur], sh = p ? ensureSheet(p) : null;
        const scObj = SG_SCALES[(sh && sh.scale) || 'all'] || SG_SCALES.all;
        let ins = '';
        if (d === 0) ins = sh ? sh.sep : '→';
        else if (quickNotes === 'west') {
          const norm = ['', 'C', 'D', 'E', 'F', 'G', 'A', 'B'];
          const shft = ['', 'C♯', 'E♭', 'E', 'F♯', 'G', 'A♭', 'B♭'];
          const oct = sh && sh.wOct != null ? sh.wOct : 4;
          if (!e.ctrlKey && scObj.semis && d - 1 < scObj.semis.length) {
            const wr = sh && sh.wRoot != null ? +sh.wRoot : 0, semi = scObj.semis[d - 1], pc = (wr + semi) % 12;
            ins = westSpellNames(sh)[pc] + (oct + Math.floor((wr + semi) / 12));
          } else ins = (e.ctrlKey ? shft[d] : norm[d]) + oct;
        } else {
          const norm = ['', 'Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'];
          const shft = ['', 'Sa\'', 'Re♭', 'Ga♭', 'Ma♯', 'Pa\'', 'Dha♭', 'Ni♭'];
          if (!e.ctrlKey && scObj.semis && d - 1 < scObj.semis.length) ins = SW_NAMES[scObj.semis[d - 1]];
          else ins = e.ctrlKey ? shft[d] : norm[d];
        }
        if (ins) {
          t.value = (t.value || '') + ins;
          t.dispatchEvent(new Event('input', { bubbles: true }));
        }
        return;
      }
      if (e.code === 'NumpadAdd' || e.key === '+') {
        e.preventDefault();
        const p = SG.items[SG.cur], sep = p ? ensureSheet(p).sep : '→';
        t.value = (t.value || '') + sep;
        t.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const inputs = [...box.querySelectorAll('.sg-win, .sg-nbox')];
      const curR = t.getBoundingClientRect(), down = e.key === 'ArrowDown';
      const curCx = isW ? curR.left + 20 : (curR.left + curR.right) / 2;
      const cands = inputs.filter(el => {
        if (el === t) return false;
        const r = el.getBoundingClientRect();
        return down ? r.top > curR.bottom - 4 : r.bottom < curR.top + 4;
      });
      if (cands.length) {
        e.preventDefault();
        cands.sort((a, b) => {
          const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
          const dy = down ? (ra.top - rb.top) : (rb.bottom - ra.bottom);
          if (Math.abs(dy) > 14) return dy;
          const dxa = Math.abs((ra.left + ra.right) / 2 - curCx), dxb = Math.abs((rb.left + rb.right) / 2 - curCx);
          return dxa - dxb;
        });
        cands[0].focus();
        if (cands[0].classList.contains('sg-nbox')) cands[0].select();
      }
      return;
    }
    if (!isN) return;
    const all = [...box.querySelectorAll('.sg-nbox')], ix = all.indexOf(t);
    if (e.key === 'Backspace' && !t.value) {
      if (ix > 0) {
        e.preventDefault();
        const prev = all[ix - 1]; prev.focus();
        try { prev.setSelectionRange(prev.value.length, prev.value.length); } catch (x) {}
      }
      return;
    }
    if (e.key === 'Enter' || (e.key === 'ArrowRight' && t.selectionEnd === t.value.length)) {
      if (ix >= 0 && ix + 1 < all.length) { e.preventDefault(); all[ix + 1].focus(); all[ix + 1].select(); }
    } else if (e.key === 'ArrowLeft' && t.selectionStart === 0) {
      if (ix > 0) { e.preventDefault(); all[ix - 1].focus(); all[ix - 1].select(); }
    }
  });
  box.oninput = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.dataset.lj != null) {
      const ln = ensureSheet(p).lines[+t.dataset.lj];
      if (ln) { ln.jrn = t.value; save(); }
      return;
    }
    if (t.dataset.lw != null) {
      const ln = ensureSheet(p).lines[+t.dataset.lw];
      if (ln) {
        const prevWords = ln.words;
        ln.words = t.value;
        if (t.classList && t.classList.contains('sg-jrn-in')) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
        if (ln.kind === 'combo') {
          syncLineChars(ln, prevWords);
          const cols = box.querySelector('[data-lcols="' + t.dataset.lw + '"]');
          if (cols) cols.innerHTML = wordsToGroups(ln.words, ln.notes, ensureSheet(p).sep, false, +t.dataset.lw);
        }
        save();
      }
      return;
    }
    if (t.dataset.ln != null && t.dataset.ci != null) {
      const sh = ensureSheet(p), ln = sh.lines[+t.dataset.ln];
      if (ln) {
        ln.notes = ln.notes || [];
        ln.notes[+t.dataset.ci] = t.value;
        t.classList.toggle('tr', !!(sh.sep && t.value.indexOf(sh.sep) >= 0));
        save();
      }
      return;
    }
    if (t.dataset.scol) { ensureSheet(p)[t.dataset.scol] = t.value; save(); const sb = box.querySelector('.sg-sheet'); if (sb) { const map = { lFg: '--sg-lfg', lBg: '--sg-lbg', nFg: '--sg-nfg', nBg: '--sg-nbg' }; sb.style.setProperty(map[t.dataset.scol], t.value); } return; }
    if (t.id === 'sgBpmIn') { ensureSheet(p).bpm = Math.max(30, Math.min(300, Math.round(+t.value) || 120)); save(); return; }
    if (t.id === 'sgSepIn') { if (t.value) { ensureSheet(p).sep = t.value; save(); } return; }
    if (t.dataset.f) p[t.dataset.f] = t.value;
    else if (t.dataset.dn != null) p.days[+t.dataset.dn].note = t.value;
    else if (t.dataset.dt != null) p.days[+t.dataset.dt].t = t.value;
    else return;
    save();
    if (t.dataset.f === 'title') refreshChip();
  };
  box.onchange = e => {
    const p = SG.items[SG.cur]; if (!p) return; const t = e.target;
    if (t.id === 'sgScaleSel') { ensureSheet(p).scale = t.value; save(); reSheet(); return; }
    if (t.id === 'sgWRootSel') { ensureSheet(p).wRoot = +t.value; save(); reSheet(); return; }
    if (t.id === 'sgOctSel') {
      const sh = ensureSheet(p);
      if (quickNotes === 'west') { sh.wOct = +t.value; save(); reSheet(); }
      else { sh.sOct = +t.value; save(); }
      return;
    }
    if (t.dataset.f === 'type') { p.type = t.value; save(); }
    if (t.dataset.f === 'link' || t.dataset.f === 'raga' || t.dataset.f === 'by' || t.dataset.f === 'type') { const m = $('#sgMore', box); if (m) m.textContent = ([p.type && p.type !== 'SONG' ? p.type : '', p.raga, p.by].filter(Boolean).join(' · ') || 'Add raga, artist, link') + ' ▴'; }
  };
  const onSgKey = e => {
    if (e.key === 'Escape' && sgFocus) { setSgFocus(false); return; }
    if (SG.noKeys) return;
    if (sgSub === 'lyrics' && !e.ctrlKey && !e.metaKey) {
      const ae = document.activeElement, inIn = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (e.code === 'KeyM' && (e.altKey || (!inIn && !e.shiftKey))) {
        const mb = $('#sgMidiTog', box);
        if (mb) { e.preventDefault(); if (!e.repeat) mb.click(); return; }
      }
      if (e.code === 'Space' && !e.altKey && (!ae || !/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(ae.tagName))) {
        e.preventDefault();
        if (!e.repeat) {
          const selPlay = $('.sg-line.sel [data-lplay]', box);
          if (selPlay) selPlay.click();
          else playSongAll($('#sgPlayAll', box));
        }
      }
    }
  };
  document.addEventListener('keydown', onSgKey);
  function exportSong(p) {
    const payload = {
      app: 'riyaz-trainer', ver: 1, title: p.title || 'Untitled', type: p.type || 'SONG',
      by: p.by || '', raga: p.raga || '', link: p.link || '', text: p.text || '',
      sheet: ensureSheet(p), days: Array.isArray(p.days) ? p.days : [], log: Array.isArray(p.log) ? p.log : []
    };
    const slug = (p.title || 'song').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song';
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = slug + '.riyaz-song.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 200);
    toast('Exported "' + (p.title || 'Untitled') + '"');
  }
  function importSongObj(obj, idx, fallbackTitle) {
    const k = dkey() + '-' + Date.now().toString(36) + (idx ? '-' + idx : '');
    const sh = obj && obj.sheet && typeof obj.sheet === 'object' ? JSON.parse(JSON.stringify(obj.sheet)) : {};
    const lines = Array.isArray(sh.lines) ? sh.lines.map((ln, li) => {
      const item = {
        id: (ln && ln.id) || ('l' + li + '_' + Date.now().toString(36)),
        kind: ln && (ln.kind === 'word' || ln.kind === 'journal') ? ln.kind : 'combo',
        words: ln && ln.words != null ? String(ln.words) : '',
        notes: Array.isArray(ln && ln.notes) ? ln.notes.map(x => String(x || '')) : [],
        jrn: ln && ln.jrn ? String(ln.jrn) : ''
      };
      if (item.kind === 'combo') syncLineChars(item);
      return item;
    }) : (obj && obj.text ? String(obj.text).split(/\r?\n/).filter(l => l.trim()).map((w, li) => {
      const it = { id: 'l' + li, kind: 'combo', words: w.trim(), notes: [] }; syncLineChars(it); return it;
    }) : [{ id: 'l1', kind: 'combo', words: '', notes: [] }]);
    const sheet = Object.assign({ lFg: '', lBg: '', nFg: '', nBg: '', sep: '→', view: 'sheet', sing: false }, sh, { lines: lines });
    SG.items[k] = {
      id: k, type: (obj && obj.type) || 'SONG', title: (obj && obj.title) || fallbackTitle || 'Imported Song',
      by: (obj && obj.by) || '', raga: (obj && obj.raga) || '', link: (obj && obj.link) || '', text: (obj && obj.text) || '',
      sheet: sheet, log: Array.isArray(obj && obj.log) ? obj.log : [],
      days: Array.isArray(obj && obj.days) && obj.days.length ? obj.days : songTpl().map(t => ({ t: t, done: false, note: '' }))
    };
    return k;
  }
  function importSongText(raw, fileName) {
    const base = String(fileName || 'Imported Song').replace(/\.[^.]+$/, '');
    let list = [], lastId = null;
    try {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) list = data;
      else if (data && data.song && data.song.items) list = Object.values(data.song.items);
      else if (data && typeof data === 'object') list = [data];
    } catch (er) {
      const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map((w, li) => {
        const it = { id: 'l' + li, kind: 'combo', words: w, notes: [] }; syncLineChars(it); return it;
      });
      list = [{ title: base, sheet: { lines: lines.length ? lines : [{ id: 'l1', kind: 'combo', words: '', notes: [] }] } }];
    }
    if (!list.length) { toast('No song data found in file'); return; }
    list.forEach((obj, i) => { lastId = importSongObj(obj, i, list.length === 1 ? base : (base + ' ' + (i + 1))); });
    if (lastId) { SG.cur = lastId; sgSub = 'lyrics'; moreOpen = false; save(); draw(); toast('Imported ' + (list.length > 1 ? list.length + ' songs' : '"' + SG.items[lastId].title + '"')); }
  }
  const onSgSa = e => { if (e.target && e.target.id === 'saSel') { const el = $('#sgSaLbl', box); if (el) el.textContent = typeof midiName === 'function' ? midiName(S.cfg.sa) : 'Sa'; } };
  document.addEventListener('change', onSgSa);
  const midiToSheetTok = (n, sh) => {
    const scObj = SG_SCALES[(sh && sh.scale) || 'all'] || SG_SCALES.all;
    if (quickNotes === 'west') {
      const root = sh && sh.wRoot != null ? +sh.wRoot : 0;
      const sn = scObj.semis ? snapMidiToScale(n, root, scObj.semis) : n;
      const wNames = westSpellNames(sh), pc = ((sn % 12) + 12) % 12, oct = Math.floor(sn / 12) - 1;
      return wNames[pc] + oct;
    }
    const sa = (typeof S !== 'undefined' && S.cfg && S.cfg.sa != null) ? S.cfg.sa : 50;
    const sn = scObj.semis ? snapMidiToScale(n, ((sa % 12) + 12) % 12, scObj.semis) : n;
    const diff = sn - sa, semi = ((diff % 12) + 12) % 12;
    const relOct = Math.floor(diff / 12) - ((sh && sh.sOct) || 0);
    let tok = SW_NAMES[semi];
    if (relOct < 0) tok = '.'.repeat(Math.min(2, -relOct)) + tok;
    else if (relOct > 0) tok = tok + '\''.repeat(Math.min(2, relOct));
    return tok;
  };
  window.onMidiNote = n => {
    if (!sgMidiOn || !box.isConnected) return;
    if (typeof TAB !== 'undefined' && TAB !== 'song') return;
    if (sgSub !== 'lyrics') return;
    const p = SG.items[SG.cur]; if (!p) return;
    const sh = ensureSheet(p); if (sh.sing) return;
    const act = document.activeElement;
    if (act && /^(INPUT|TEXTAREA|SELECT)$/.test(act.tagName) && !act.classList.contains('sg-nbox')) return;
    const target = (act && act.classList && act.classList.contains('sg-nbox') && box.contains(act)) ? act : (lastNoteEl && box.contains(lastNoteEl) ? lastNoteEl : null);
    if (!target) { toast('Tap a letter note box first'); return; }
    const now = performance.now();
    if (now - lastMidiAt < 120) return;
    lastMidiAt = now;
    const tok = midiToSheetTok(n, sh), sep = sh.sep || '→';
    if (sep && target.value && target.value.endsWith(sep)) target.value += tok;
    else target.value = tok;
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus();
    lastNoteEl = target;
  };
  draw();
  return () => { clearTimeout(saveT); stopSongPlay(); setSgFocus(false); sgMidiOn = false; if (window.onMidiNote) window.onMidiNote = null; document.removeEventListener('keydown', onSgKey); document.removeEventListener('change', onSgSa); if (recClean) recClean(); };
};
