'use strict';
/* ============ 5 · EAR TRAINING ============ */
TOOLS.ear = box => {
  const E = S.ear;
  E.ihooks = E.ihooks || {}; E.iset = E.iset || [5, 7, 12]; E.idir = E.idir || 'up'; E.iroot = E.iroot || 'rand'; E.istats = E.istats || {}; E.ibest = E.ibest || 0;
  const st = { iv: null, ilast: -1, istreak: 0, cur: null, oct: 0, locked: false, last: -1, streak: 0, phrase: [], phraseOff: [], ans: [], done: false, tgt: null, rs: null };
  if (!E.octMode) { E.octMode = E.octave ? '3' : '1'; }
  const OCT_OPTS = [
    ['1', '1 Octave (Middle)'],
    ['2u', '2 Octaves (Mid + High)'],
    ['2l', '2 Octaves (Low + Mid)'],
    ['3', '3 Octaves (Low · Mid · High)']
  ];
  const octPool = () => ({ '1': [0], '2u': [0, 12], '2l': [-12, 0], '3': [-12, 0, 12] }[E.octMode] || [0]);
  const octSelHtml = id => '<label>OCTAVES <select id="' + id + '">' + OCT_OPTS.map(o => '<option value="' + o[0] + '"' + (E.octMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select></label>';
  let alive = true, meterClean = null; const timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  /* question-scoped timers (compare playback, auto-next): a new question or mode cancels them, so nothing old cuts in */
  const qTimers = []; const qLater = (fn, ms) => { qTimers.push(setTimeout(() => { if (alive) fn(); }, ms)); }; const qClear = () => { qTimers.splice(0).forEach(clearTimeout); };
  const nudgeNext = id => { toast('Agla sawaal: ▶ NEXT dabao'); const b = $('#' + id, body); if (b) { b.classList.remove('e-pulse'); void b.offsetWidth; b.classList.add('e-pulse'); } };
  const LEVELS = [['1 · STABLE (Sa Ga Pa)', [0, 4, 7]], ['2 · + RE MA', [0, 2, 4, 5, 7]], ['3 · ALL 7', [0, 2, 4, 5, 7, 9, 11]], ['4 · ALL 12', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]];
  const MIC = { find: 'ear', int: 'glide', phrase: 'list', resolve: 'check', sing: 'mic', pocket: 'timer' };
  const MODES = [['find', 'FIND'], ['int', 'INTERVALS'], ['phrase', 'PHRASE'], ['resolve', 'RESOLVE'], ['sing', 'SING'], ['pocket', 'POCKET']];
  const MODE_HELP = { find: 'Ek note bajega. Feel karo aur sahi sur chuno.', int: 'Do sur bajenge. Unke beech ki doori (interval) ka rang feel karo aur naam chuno. FIND har sur ko Sa se sunta hai; INTERVALS kisi bhi sur se.', phrase: 'Chhota phrase sunke sahi order me sur chuno.', resolve: 'Tension wala sur sunke batao wo kahan resolve hoga.', sing: 'Target sur bina suney gao, phir mic se check karo.', pocket: 'Phone jeb me rakho. Note bajega, thodi der baad awaaz batayegi.' };
  const GROUPS = [['STABLE', ['stable', 'restful']], ['PULLING', ['pull']], ['KOMAL / TIVRA', ['komal', 'tivra']]];
  const saLbl = () => (typeof midiName === 'function' ? midiName(S.cfg.sa) + ' · ' + Math.round(midiHz(S.cfg.sa)) + 'Hz' : 'Sa');
  box.innerHTML = '<div class="lrn-tabs" id="e-modes" role="tablist"></div><p class="mut e-help" id="e-help"></p>' +
    '<div class="lrn-scale-note" style="margin-bottom:8px"><span>Scale (Sa): <b id="earSaLbl">' + esc(saLbl()) + '</b> · change in Audio Settings</span><button type="button" class="btn sm lrn-sa-btn" id="earGoAudio" data-noic>' + ic('settings') + '<span>Scale</span></button></div>' +
    '<details class="e-set" id="e-det"><summary><span>NOTES</span><b id="e-sum"></b></summary><div class="e-lvrow"><select id="e-lvsel" aria-label="Level"></select></div><div class="chips" id="e-set"></div></details>' +
    '<div id="e-body"></div><details class="e-stats"><summary>ACCURACY &amp; STATS</summary><div id="e-stats"></div></details>';
  const goAudio = $('#earGoAudio', box);
  if (goAudio) goAudio.onclick = () => { const dk = $('#dock'), tg = $('#dockTog'); const open = (dk && dk.classList.contains('open')) || document.body.classList.contains('sbr'); if (!open && tg) tg.click(); const sa = $('#saSel'); if (sa) setTimeout(() => { try { sa.focus(); } catch (e) {} }, 120); };
  const onEarSa = e => { if (e.target && e.target.id === 'saSel') { const el = $('#earSaLbl', box); if (el) el.textContent = saLbl(); } };
  document.addEventListener('change', onEarSa);
  const body = $('#e-body', box);
  const sorted = () => E.set.slice().sort((a, b) => a - b);
  const ansChips = () => GROUPS.map(g => {
    const items = sorted().filter(s => g[1].indexOf(SW[s].k) >= 0); if (!items.length) return '';
    return '<div class="chipgrp" style="margin:6px 0"><span>' + g[0] + '</span>' + items.map(s => '<button class="chip" data-a="' + s + '">' + SW[s].n + '</button>').join('') + '</div>';
  }).join('');
  const stat = s => E.stats[s] || (E.stats[s] = { c: 0, t: 0 });

  function drawTop() {
    $('#e-modes', box).innerHTML = MODES.map(m => '<button class="lrn-tab ' + (E.mode === m[0] ? 'on' : '') + '" data-mode="' + m[0] + '" role="tab" data-noic aria-label="' + m[1] + '">' + ic(MIC[m[0]]) + '<span class="lb">' + m[1] + '</span></button>').join('');
    $('#e-help', box).textContent = MODE_HELP[E.mode] || '';
    const cur = LEVELS.findIndex(l => l[1].length === E.set.length && l[1].every(s => E.set.indexOf(s) >= 0));
    $('#e-lvsel', box).innerHTML = LEVELS.map((l, i) => '<option value="' + i + '"' + (i === cur ? ' selected' : '') + '>' + l[0] + '</option>').join('') + (cur < 0 ? '<option selected value="-1">Custom</option>' : '');
    $('#e-sum', box).textContent = sorted().map(s => SW[s].n).join(' ');
    $('#e-set', box).innerHTML = SW.map(w => '<button class="chip ' + (E.set.indexOf(w.s) >= 0 ? 'sel' : 'off') + '" data-s="' + w.s + '">' + w.n + '</button>').join('');
  }
  /* every mode keeps its own stats: FIND = per-swara recognition, PHRASE = per-swara listening in order, RESOLVE = blind rounds, SING = voice accuracy; POCKET has none */
  const MODE_NAME = { find: 'FIND', int: 'INTERVALS', phrase: 'PHRASE', resolve: 'RESOLVE', sing: 'SING' };
  function drawStats() {
    E.singBy = E.singBy || {}; E.pstats = E.pstats || {}; E.phr = E.phr || { n: 0, p: 0 }; E.res = E.res || { n: 0, by: {} }; E.findBest = E.findBest || 0;
    const bar = (n, x, extra) => { const p = x.t ? Math.round(x.c / x.t * 100) : 0; return '<div class="sbar"><b>' + n + '</b><div class="tr"><i style="width:' + p + '%"></i></div><span>' + x.c + '/' + x.t + ' · ' + (x.t ? p + '%' : '--') + (extra || '') + '</span></div>'; };
    const tg = t => '<span class="tag">' + t + '</span>', rst = '<button class="btn sm" id="e-reset">RESET ' + (MODE_NAME[E.mode] || '') + ' STATS</button>';
    const sdo = box.querySelector('details.e-stats'); if (sdo) sdo.hidden = E.mode === 'pocket';
    let rows = '';
    if (E.mode === 'int') {
      const t = Object.keys(E.istats).reduce((a, k) => ({ c: a.c + E.istats[k].c, t: a.t + E.istats[k].t }), { c: 0, t: 0 });
      rows = E.iset.slice().sort((a, b) => a - b).map(s => bar(IV[s].n, E.istats[s] || { c: 0, t: 0 })).join('');
      rows += '<div class="row">' + tg('CORRECT ' + t.c + '/' + t.t + (t.t ? ' · ' + Math.round(t.c / t.t * 100) + '%' : '')) + tg('STREAK ' + st.istreak) + tg('BEST ' + (E.ibest || 0)) + rst + '</div>';
    } else if (E.mode === 'sing') {
      rows = sorted().map(s => { const x = E.singBy[s] || { c: 0, t: 0, d: 0 }; return bar(SW[s].n, x, x.t ? ' · avg ' + Math.round(x.d / x.t) + '¢' : ''); }).join('');
      const tot = E.sing.t ? Math.round(E.sing.c / E.sing.t * 100) : 0, ad = Object.keys(E.singBy).reduce((a, k) => a + (E.singBy[k].d || 0), 0), at = Object.keys(E.singBy).reduce((a, k) => a + (E.singBy[k].t || 0), 0);
      rows += '<div class="row">' + tg('SUNG ' + E.sing.c + '/' + E.sing.t + (E.sing.t ? ' · ' + tot + '%' : '')) + (at ? tg('AVG OFF ' + Math.round(ad / at) + '¢') : '') + tg('BEST STREAK ' + (E.sing.best || 0)) + rst + '</div>';
    } else if (E.mode === 'phrase') {
      rows = sorted().map(s => bar(SW[s].n, E.pstats[s] || { c: 0, t: 0 })).join('');
      rows += '<div class="row">' + tg('PHRASES ' + E.phr.n) + tg('PERFECT ' + E.phr.p + (E.phr.n ? ' · ' + Math.round(E.phr.p / E.phr.n * 100) + '%' : '')) + tg('SPEED ' + E.ms + ' ms') + rst + '</div>';
    } else if (E.mode === 'resolve') {
      rows = Object.keys(TEND).map(k => '<div class="sbar"><b>' + SW[k].n + '</b><div class="tr"><i style="width:' + Math.min(100, (E.res.by[k] || 0) * 10) + '%"></i></div><span>' + (E.res.by[k] || 0) + ' round' + ((E.res.by[k] || 0) === 1 ? '' : 's') + '</span></div>').join('');
      rows += '<div class="row">' + tg('BLIND ROUNDS ' + E.res.n) + rst + '</div>';
    } else {
      const t = Object.keys(E.stats).reduce((a, k) => ({ c: a.c + E.stats[k].c, t: a.t + E.stats[k].t }), { c: 0, t: 0 });
      rows = sorted().map(s => bar(SW[s].n, E.stats[s] || { c: 0, t: 0 })).join('');
      rows += '<div class="row">' + tg('CORRECT ' + t.c + '/' + t.t + (t.t ? ' · ' + Math.round(t.c / t.t * 100) + '%' : '')) + tg('STREAK ' + st.streak) + tg('BEST ' + E.findBest) + rst + '</div>';
    }
    $('#e-stats', box).innerHTML = rows;
    const sd = box.querySelector('details.e-stats > summary'); if (sd) sd.firstChild.nodeValue = { sing: 'SING ACCURACY & STATS', int: 'INTERVAL STATS', phrase: 'LISTENING STATS', resolve: 'RESOLVE PRACTICE', find: 'FIND ACCURACY & STATS' }[E.mode] || 'STATS';
  }
  function setMode(m, keepOpen) {
    E.mode = m; save(); plStop(); pkStop(); qClear();
    if (meterClean) { meterClean(); meterClean = null; }
    st.cur = null; st.locked = false; st.phrase = []; st.ans = []; st.done = false;
    drawTop(); const nd = $('#e-det', box); if (nd) { nd.hidden = m === 'int'; if (!keepOpen) nd.open = false; const sm = nd.querySelector('summary span'); if (sm) sm.textContent = m === 'pocket' ? 'NOTES TO PLAY' : 'NOTES'; }
    ({ find: bodyFind, int: bodyInt, phrase: bodyPhrase, resolve: bodyResolve, sing: bodySing, pocket: bodyPocket }[m])(); drawStats();
    const sdo = box.querySelector('details.e-stats'); if (sdo && m === 'sing') sdo.open = true;
  }
  $('#e-modes', box).onclick = e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
  $('#e-lvsel', box).onchange = e => { const i = +e.target.value; if (i < 0) return; E.set = LEVELS[i][1].slice(); save(); drawTop(); drawStats(); setMode(E.mode, true); };
  $('#e-set', box).onclick = e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const s = +b.dataset.s, i = E.set.indexOf(s);
    if (i >= 0) { if (E.set.length <= 1) { toast('Kam se kam ek swara chahiye'); return; } E.set.splice(i, 1); } else E.set.push(s);
    save(); drawTop(); drawStats();
    if (E.mode === 'find') { if (st.cur != null && E.set.indexOf(st.cur) < 0) st.cur = null; const fa = $('#f-ans', body); if (fa) fa.innerHTML = ansChips(); }
    else if (E.mode === 'phrase') { const pa = $('#p-ans', body); if (pa) pa.innerHTML = ansChips(); }
    else if (E.mode === 'sing') { if (st.tgt != null && E.set.indexOf(st.tgt) < 0) st.tgt = null; }
  };
  $('#e-stats', box).onclick = e => { if (e.target.id !== 'e-reset') return; const m = E.mode; uiAsk('Reset ' + (MODE_NAME[m] || '') + ' stats?', { ok: 'RESET', danger: 1 }).then(y => { if (!y) return;
    if (m === 'find') { E.stats = {}; E.findBest = 0; st.streak = 0; } else if (m === 'int') { E.istats = {}; E.ibest = 0; st.istreak = 0; } else if (m === 'phrase') { E.pstats = {}; E.phr = { n: 0, p: 0 }; E.hist = []; } else if (m === 'resolve') E.res = { n: 0, by: {} }; else if (m === 'sing') { E.singBy = {}; E.sing = { c: 0, t: 0 }; }
    save(); drawStats(); }); };

  /* ---- FIND THE SUR ---- */
  function bodyFind() {
    body.innerHTML = '<div class="row"><button class="btn hot" id="f-next">▶ NEXT NOTE</button><button class="btn" id="f-rep">↻ REPEAT</button><button class="btn" id="f-sa">PLAY Sa</button>' +
      '</div><details class="e-opts"><summary>OPTIONS</summary><label><input type="checkbox" id="f-auto" ' + (E.auto ? 'checked' : '') + '> AUTO-NEXT (when correct)</label>' + octSelHtml('f-oct') + '</details>' +
      '<div id="f-fb" class="fb q">"NEXT NOTE" DABAO. FIR FEEL KARO: STABLE YA PULLING?</div><div id="f-ans">' + ansChips() + '</div>';
    body.onclick = e => {
      const id = e.target.id, a = e.target.closest('[data-a]');
      if (a) answer(+a.dataset.a); else if (id === 'f-next') newNote(); else if (id === 'f-rep') playCur(); else if (id === 'f-sa') { plStop(); refTone(0, 2); }
    };
    body.onchange = e => { if (e.target.id === 'f-auto') E.auto = e.target.checked; if (e.target.id === 'f-oct') { E.octMode = e.target.value; E.octave = E.octMode !== '1'; } save(); };
    drawStats();
  }
  function playCur() { if (st.cur == null) return; plStop(); refTone(st.cur + st.oct, 1.6); }
  function newNote() {
    qClear(); ac(); const set = E.set; let s, g = 0;
    do { s = rnd(set); } while (set.length > 1 && s === st.last && g++ < 30);
    st.last = s; st.cur = s; st.oct = rnd(octPool()); st.locked = false;
    const fb = $('#f-fb', body); fb.className = 'fb q'; fb.textContent = 'KAUNSA SWAR?'; playCur();
  }
  function answer(a) {
    if (st.cur == null) return; if (st.locked) { nudgeNext('f-next'); return; } st.locked = true;
    const ok = a === st.cur, sw = SW[st.cur], x = stat(st.cur), fb = $('#f-fb', body); x.t++; if (ok) x.c++;
    if (ok) { st.streak++; if (st.streak > (E.findBest || 0)) E.findBest = st.streak; fb.className = 'fb ok'; fb.innerHTML = '✔ ' + sw.n + '<small>' + esc(sw.feel) + '</small>'; if (E.auto) qLater(newNote, 1400); }
    else {
      st.streak = 0; fb.className = 'fb bad';
      fb.innerHTML = '✘ ' + SW[a].n + ' nahi, ' + sw.n + ' tha<small>' + esc(sw.feel) + (TEND[st.cur] ? ' · ' + TEND[st.cur].txt : '') + '<br>Pehle sahi note, phir tumhara jawab sunao…' + (E.auto ? ' Agla apne aap aayega.' : ' Phir ▶ NEXT dabao.') + '</small>';
      plPlay([{ semi: st.cur + st.oct, beat: 0, dur: 1, amp: 0.22 }, { semi: a + st.oct, beat: 1.3, dur: 1, amp: 0.22 }], 60);
      if (E.auto) qLater(newNote, 3800);
    }
    save(); drawStats();
  }

  /* ---- INTERVALS: the feel of the distance between two notes (any root, not just Sa) ---- */
  const IV = {
    1: { n: 'm2', name: 'Minor 2nd', sa: 'Sa → komal Re', fam: 'step', feel: 'Tight and rubbing. The two notes almost touch and pull hard to settle. Suspense and horror music love it.', up: 'Jaws theme', dn: 'Für Elise (opening)' },
    2: { n: 'M2', name: 'Major 2nd', sa: 'Sa → Re', fam: 'step', feel: 'A plain step: walking, neutral, the note next door. Most melodies move in 2nds.', up: 'Jana Gana Mana ("Ja-na") · Happy Birthday', dn: 'Mary Had a Little Lamb' },
    3: { n: 'm3', name: 'Minor 3rd', sa: 'Sa → komal Ga', fam: 'sweet', feel: 'Soft, tender or sad. The colour of minor, and the bluesy call jump.', up: 'Greensleeves', dn: 'Hey Jude' },
    4: { n: 'M3', name: 'Major 3rd', sa: 'Sa → Ga', fam: 'sweet', feel: 'Bright, happy and settled. The colour of major.', up: 'When the Saints Go Marching In', dn: 'Swing Low, Sweet Chariot' },
    5: { n: 'P4', name: 'Perfect 4th', sa: 'Sa → Ma', fam: 'open', feel: 'Open and announcing, like a call or a beginning. Strong but a little unfinished.', up: 'Here Comes the Bride', dn: 'Eine kleine Nachtmusik' },
    6: { n: 'TT', name: 'Tritone', sa: 'Sa → tivra Ma', fam: 'reach', feel: 'Eerie and unstable. It splits the octave exactly in half and badly wants to move.', up: 'The Simpsons theme', dn: '' },
    7: { n: 'P5', name: 'Perfect 5th', sa: 'Sa → Pa', fam: 'open', feel: 'Strong, hollow and stable: the Sa–Pa of the tanpura, the power-chord sound.', up: 'Twinkle Twinkle Little Star', dn: 'The Flintstones theme' },
    8: { n: 'm6', name: 'Minor 6th', sa: 'Sa → komal Dha', fam: 'sweet', feel: 'Bittersweet and longing. A big, dramatic emotional leap.', up: 'The Entertainer', dn: '' },
    9: { n: 'M6', name: 'Major 6th', sa: 'Sa → Dha', fam: 'sweet', feel: 'Warm, open and sweet, a little nostalgic. Like a wide smile.', up: 'My Bonnie Lies over the Ocean', dn: 'Nobody Knows the Trouble I\'ve Seen' },
    10: { n: 'm7', name: 'Minor 7th', sa: 'Sa → komal Ni', fam: 'reach', feel: 'Bluesy and soulful, a question left open. Wants to step down.', up: 'Somewhere (West Side Story)', dn: '' },
    11: { n: 'M7', name: 'Major 7th', sa: 'Sa → Ni', fam: 'reach', feel: 'Dreamy but sharp. Almost an octave, aching to reach it.', up: 'Don\'t Know Why (Norah Jones)', dn: '' },
    12: { n: '8ve', name: 'Octave', sa: 'Sa → Sa\'', fam: 'open', feel: 'The same note, higher. Pure and complete.', up: 'Somewhere Over the Rainbow', dn: '' }
  };
  const IFAM = [['open', 'OPEN · STRONG'], ['sweet', 'SWEET · COLOUR'], ['step', 'STEPS'], ['reach', 'REACH · TENSION']];
  const ILEVELS = [['1 · P4 P5 8ve', [5, 7, 12]], ['2 · + 3rds', [3, 4, 5, 7, 12]], ['3 · + 2nds, 6ths', [1, 2, 3, 4, 5, 7, 8, 9, 12]], ['4 · ALL 12', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]]];
  const IDIRS = [['up', '▲ UP'], ['down', '▼ DOWN'], ['updown', '▲▼ UP + DOWN'], ['both', '≡ TOGETHER'], ['mix', 'MIXED (all 3)']];
  const istat = s => E.istats[s] || (E.istats[s] = { c: 0, t: 0 });
  const iChips = () => IFAM.map(f => {
    const items = E.iset.slice().sort((a, b) => a - b).filter(s => IV[s].fam === f[0]); if (!items.length) return '';
    return '<div class="chipgrp" style="margin:6px 0"><span>' + f[1] + '</span>' + items.map(s => '<button class="chip" data-ia="' + s + '" title="' + esc(IV[s].name) + '">' + IV[s].n + '<small style="opacity:.6;margin-left:5px">' + esc(IV[s].sa.replace('Sa → ', '')) + '</small></button>').join('') + '</div>';
  }).join('');
  /* notes of an interval: pair [low, high] in semitones from Sa */
  function ivNotes(s, dir, root) {
    if (dir === 'down') return root == null ? [0, -s] : [root + s, root];
    return root == null ? [0, s] : [root, root + s];
  }
  function ivPlay(notes, dir, slow) {
    plStop(); const sp = slow ? 1.5 : 1;
    if (dir === 'both') plPlay([{ semi: notes[0], beat: 0, dur: 2.2, amp: 0.17 }, { semi: notes[1], beat: 0, dur: 2.2, amp: 0.17 }], 60);
    else plPlay([{ semi: notes[0], beat: 0, dur: 0.9 * sp, amp: 0.21 }, { semi: notes[1], beat: 1.05 * sp, dur: 1.3, amp: 0.21 }], 60);
  }
  function guideHtml() {
    return '<details class="e-opts iv-guide"><summary>FEEL GUIDE · ALL 12 INTERVALS</summary><p class="mut" style="margin:6px 0 10px">Tap ▲ ▼ ≡ to hear each one from Sa. Read the feel, then hum it. Best memory hook = a song YOU know well: play ▲, then sing the start of a Bollywood song; if the first jump matches, write it in YOUR SONG. It will show up in answers and in Pocket.</p>' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(s => { const v = IV[s];
        return '<div class="iv-card"><div class="iv-h"><b>' + v.n + '</b><span>' + esc(v.name) + ' · ' + s + ' semitone' + (s > 1 ? 's' : '') + '</span><em>' + esc(v.sa) + '</em></div>' +
          '<p>' + esc(v.feel) + '</p>' +
          (v.up || v.dn ? '<p class="mut iv-song">' + (v.up ? '▲ ' + esc(v.up) : '') + (v.up && v.dn ? ' · ' : '') + (v.dn ? '▼ ' + esc(v.dn) : '') + '</p>' : '') +
          '<label class="iv-my">♪ YOUR SONG <input type="text" data-imy="' + s + '" maxlength="80" placeholder="A Bollywood song that starts with this jump…" value="' + esc(E.ihooks[s] || '') + '"></label>' +
          '<div class="row"><button class="btn sm" data-ig="' + s + '" data-d="up">▲ UP</button><button class="btn sm" data-ig="' + s + '" data-d="down">▼ DOWN</button><button class="btn sm" data-ig="' + s + '" data-d="both">≡ TOGETHER</button></div></div>';
      }).join('') + '</details>';
  }
  function bodyInt() {
    const lv = ILEVELS.findIndex(l => l[1].length === E.iset.length && l[1].every(s => E.iset.indexOf(s) >= 0));
    body.innerHTML = '<div class="row"><button class="btn hot" id="i-next">▶ NEXT INTERVAL</button><button class="btn" id="i-rep">↻ REPEAT</button><button class="btn" id="i-slow">SLOW</button></div>' +
      '<details class="e-opts"><summary>OPTIONS</summary>' +
        '<label>LEVEL <select id="i-lv">' + ILEVELS.map((l, i) => '<option value="' + i + '"' + (i === lv ? ' selected' : '') + '>' + l[0] + '</option>').join('') + (lv < 0 ? '<option selected value="-1">Custom</option>' : '') + '</select></label>' +
        '<div class="chips" id="i-set" style="margin:8px 0">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(s => '<button class="chip ' + (E.iset.indexOf(s) >= 0 ? 'sel' : 'off') + '" data-is="' + s + '">' + IV[s].n + '</button>').join('') + '</div>' +
        '<label>DIRECTION <select id="i-dir">' + IDIRS.map(d => '<option value="' + d[0] + '"' + (E.idir === d[0] ? ' selected' : '') + '>' + d[1] + '</option>').join('') + '</select></label>' +
        '<label>START NOTE <select id="i-root"><option value="rand"' + (E.iroot === 'rand' ? ' selected' : '') + '>Any note (true interval training)</option><option value="sa"' + (E.iroot === 'sa' ? ' selected' : '') + '>Always from Sa</option></select></label>' +
        '<label><input type="checkbox" id="i-auto" ' + (E.auto ? 'checked' : '') + '> AUTO-NEXT (when correct)</label>' +
      '</details>' +
      '<div id="i-fb" class="fb q">"NEXT INTERVAL" DABAO. DOORI KA RANG FEEL KARO: OPEN, SWEET, STEP YA TENSION?</div><div id="i-ans">' + iChips() + '</div>' + guideHtml();
    body.onclick = e => {
      const t = e.target.closest('button'); if (!t) return;
      if (t.dataset.ia) iAnswer(+t.dataset.ia);
      else if (t.dataset.ig) { ac(); ivPlay(ivNotes(+t.dataset.ig, t.dataset.d, null), t.dataset.d); }
      else if (t.dataset.is) {
        const s = +t.dataset.is, i = E.iset.indexOf(s);
        if (i >= 0) { if (E.iset.length <= 2) { toast('Kam se kam do interval chahiye'); return; } E.iset.splice(i, 1); } else E.iset.push(s);
        save(); bodyInt(); const o = body.querySelector('details.e-opts'); if (o) o.open = true; drawStats();
      }
      else if (t.id === 'i-next') newInt(); else if (t.id === 'i-rep') { if (st.iv) ivPlay(st.iv.notes, st.iv.dir); } else if (t.id === 'i-slow') { if (st.iv) ivPlay(st.iv.notes, st.iv.dir === 'both' ? 'up' : st.iv.dir, true); }
    };
    body.onchange = e => {
      const id = e.target.id;
      if (e.target.dataset && e.target.dataset.imy) { const k = +e.target.dataset.imy, val = e.target.value.trim(); if (val) E.ihooks[k] = val; else delete E.ihooks[k]; save(); toast(val ? 'Saved: ' + IV[k].n + ' = ' + val : 'Removed'); return; }
      if (id === 'i-lv') { const i = +e.target.value; if (i < 0) return; E.iset = ILEVELS[i][1].slice(); save(); bodyInt(); const o = body.querySelector('details.e-opts'); if (o) o.open = true; drawStats(); return; }
      if (id === 'i-dir') E.idir = e.target.value; if (id === 'i-root') E.iroot = e.target.value; if (id === 'i-auto') E.auto = e.target.checked;
      save();
    };
    drawStats();
  }
  function newInt() {
    qClear(); ac(); let s, g = 0;
    do { s = rnd(E.iset); } while (E.iset.length > 1 && s === st.ilast && g++ < 30);
    const dir = E.idir === 'mix' ? rnd(['up', 'down', 'both']) : E.idir === 'updown' ? rnd(['up', 'down']) : E.idir;
    let root = null;
    if (E.iroot !== 'sa') { const lo = -7, hi = Math.min(7, 12 - s); root = lo + Math.floor(Math.random() * (hi - lo + 1)); }
    st.ilast = s; st.iv = { s, dir, root, notes: ivNotes(s, dir, root), locked: false };
    const fb = $('#i-fb', body); fb.className = 'fb q'; fb.textContent = dir === 'both' ? 'SAATH MEIN BAJE: KAUNSA INTERVAL?' : (dir === 'down' ? 'NEECHE GAYA: KAUNSA INTERVAL?' : 'UPAR GAYA: KAUNSA INTERVAL?');
    ivPlay(st.iv.notes, dir);
  }
  function iAnswer(a) {
    const q = st.iv; if (!q) return; if (q.locked) { nudgeNext('i-next'); return; } q.locked = true;
    const ok = a === q.s, v = IV[q.s], x = istat(q.s), fb = $('#i-fb', body); x.t++; if (ok) x.c++;
    const song = q.dir === 'down' ? v.dn : q.dir === 'up' ? v.up : '', mine = E.ihooks[q.s];
    const more = '<small>' + esc(v.name) + ' · ' + esc(v.sa) + '<br>' + esc(v.feel) + (mine ? '<br>♪ Your song: ' + esc(mine) : '') + (song ? '<br>Hook: ' + esc(song) : '') + '</small>';
    if (ok) {
      st.istreak++; if (st.istreak > (E.ibest || 0)) E.ibest = st.istreak;
      fb.className = 'fb ok'; fb.innerHTML = '✔ ' + v.n + more; if (E.auto) qLater(newInt, 2400);
    } else {
      st.istreak = 0; fb.className = 'fb bad';
      fb.innerHTML = '✘ ' + IV[a].n + ' nahi, ' + v.n + ' tha' + more + '<small>Pehle sahi interval, phir tumhara jawab…' + (E.auto ? ' Agla apne aap aayega.' : ' Phir ▶ NEXT dabao.') + '</small>';
      const yours = ivNotes(a, q.dir, q.root == null ? null : (q.dir === 'down' ? q.root + q.s - a : q.root));
      ivPlay(q.notes, q.dir);
      qLater(() => ivPlay(yours, q.dir), q.dir === 'both' ? 2600 : 2700);
      if (E.auto) qLater(newInt, q.dir === 'both' ? 5600 : 5800);
    }
    save(); drawStats();
  }

  /* ---- FAST PHRASE ---- */
  function bodyPhrase() {
    body.innerHTML = '<div class="row"><label>LENGTH <select id="p-len">' + [2, 3, 4, 5, 6].map(n => '<option ' + (E.len === n ? 'selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
      octSelHtml('p-oct') +
      '<label>SPEED <b id="p-msv">' + E.ms + '</b> ms/note <input type="range" id="p-ms" min="150" max="1200" step="10" value="' + E.ms + '"></label>' +
      '<label><input type="checkbox" id="p-ad" ' + (E.adapt ? 'checked' : '') + '> AUTO SPEED (90%↑ tez, 60%↓ dheema)</label><label><input type="checkbox" id="p-sa" ' + (E.startSa ? 'checked' : '') + '> START ON Sa</label></div>' +
      '<div class="row"><button class="btn hot" id="p-new">▶ NEW PHRASE</button><button class="btn" id="p-rep">↻ REPLAY</button><button class="btn" id="p-slow">🐢 SLOW ×2</button><button class="btn" id="p-clr">⌫ CLEAR</button></div>' +
      '<div class="slots" id="p-slots"></div><div id="p-fb" class="fb q">NEW PHRASE DABAO, SUNO, FIR SWAR TAP KARO.</div><div id="p-ans">' + ansChips() + '</div>';
    body.onclick = e => {
      const id = e.target.id, a = e.target.closest('[data-a]');
      if (a) tapPhrase(+a.dataset.a); else if (id === 'p-new') newPhrase(); else if (id === 'p-rep') playPhrase(1); else if (id === 'p-slow') playPhrase(0.5);
      else if (id === 'p-clr') { st.ans = []; st.done = false; drawSlots(); }
    };
    body.onchange = e => {
      const id = e.target.id;
      if (id === 'p-len') E.len = +e.target.value; else if (id === 'p-oct') { E.octMode = e.target.value; E.octave = E.octMode !== '1'; } else if (id === 'p-ad') E.adapt = e.target.checked; else if (id === 'p-sa') E.startSa = e.target.checked;
      save();
    };
    $('#p-ms', body).oninput = e => { E.ms = +e.target.value; E.hist = []; $('#p-msv', body).textContent = E.ms; save(); };
    drawSlots(); drawStats();
  }
  function drawSlots() {
    const n = st.phrase.length; const el = $('#p-slots', body); if (!el) return;
    let h = '';
    for (let i = 0; i < n; i++) {
      const a = st.ans[i];
      if (a == null) h += '<div class="slot">?</div>';
      else if (st.done) { const ok = a === st.phrase[i]; h += '<div class="slot ' + (ok ? 'ok' : 'bad') + '">' + SW[a].n + (ok ? '' : '<small>tha: ' + SW[st.phrase[i]].n + '</small>') + '</div>'; }
      else h += '<div class="slot">' + SW[a].n + '</div>';
    }
    el.innerHTML = h || '<span class="mut">— no phrase yet —</span>';
  }
  function playPhrase(mul) { if (!st.phrase.length) return; plPlay(st.phrase.map((s, i) => ({ semi: s + ((st.phraseOff && st.phraseOff[i]) || 0), beat: i, dur: 1, amp: 0.22 })), 60000 / (E.ms / mul), {}); }
  function newPhrase() {
    ac(); const set = E.set, pool = octPool(); st.phrase = []; st.phraseOff = [];
    for (let i = 0; i < E.len; i++) {
      let s, g = 0;
      if (i === 0 && E.startSa && set.indexOf(0) >= 0) s = 0;
      else do { s = rnd(set); } while (set.length > 1 && s === st.phrase[i - 1] && g++ < 30);
      st.phrase.push(s);
      st.phraseOff.push(i === 0 && E.startSa && s === 0 ? 0 : rnd(pool));
    }
    st.ans = []; st.done = false; const fb = $('#p-fb', body); fb.className = 'fb q'; fb.textContent = 'SUNO... FIR ' + E.len + ' SWAR TAP KARO.';
    drawSlots(); playPhrase(1);
  }
  function tapPhrase(a) {
    if (!st.phrase.length || st.done) return;
    st.ans.push(a); drawSlots();
    if (st.ans.length === st.phrase.length) evalPhrase();
  }
  function evalPhrase() {
    st.done = true; const n = st.phrase.length; let ok = 0;
    E.pstats = E.pstats || {}; E.phr = E.phr || { n: 0, p: 0 }; st.phrase.forEach((s, i) => { const x = E.pstats[s] || (E.pstats[s] = { c: 0, t: 0 }); x.t++; if (st.ans[i] === s) { x.c++; ok++; } }); E.phr.n++; if (ok === n) E.phr.p++;
    const frac = ok / n; E.hist.push(frac); if (E.hist.length > 5) E.hist.shift();
    let msg = '';
    if (E.adapt && E.hist.length >= 5) {
      const avg = E.hist.reduce((a, b) => a + b, 0) / 5;
      if (avg >= 0.9) { E.ms = Math.max(150, Math.round(E.ms * 0.9)); E.hist = []; msg = ' · SPEED UP ⚡ ' + E.ms + 'ms'; }
      else if (avg < 0.6) { E.ms = Math.min(1200, Math.round(E.ms * 1.1)); E.hist = []; msg = ' · SPEED DOWN 🐢 ' + E.ms + 'ms'; }
      const sl = $('#p-ms', body); if (sl) { sl.value = E.ms; $('#p-msv', body).textContent = E.ms; }
    }
    const fb = $('#p-fb', body); fb.className = 'fb ' + (ok === n ? 'ok' : 'bad');
    fb.innerHTML = (ok === n ? '✔ PERFECT' : ok + ' / ' + n + ' SAHI') + '<small>Last ' + E.hist.length + ' phrases ka avg: ' + (E.hist.length ? Math.round(E.hist.reduce((a, b) => a + b, 0) / E.hist.length * 100) : '--') + '%' + msg + ' · REPLAY se suno aur gao.</small>';
    drawSlots(); save(); drawStats();
  }

  /* ---- RESOLVE DRILL ---- */
  function bodyResolve() {
    const tendGroups = [['PULLING (Shuddha)', 'pull'], ['KOMAL', 'komal'], ['TIVRA', 'tivra']];
    body.innerHTML = '<p>An unstable swara does not rest; it wants to "fall" onto a stable swara. <b>Sing first, then identify by ear only.</b></p>' +
      tendGroups.map(([label, grp]) => {
        const notes = Object.keys(TEND).filter(k => TEND[k].grp === grp);
        if (!notes.length) return '';
        return '<h4 style="margin:12px 0 4px;opacity:.7;font-size:12px;letter-spacing:.08em">' + label + '</h4>' +
          notes.map(s => '<div class="rs-card"><div class="row"><b class="big" style="min-width:140px">' + TEND[s].txt + '</b><button class="btn" data-rs="' + s + '" data-m="pull">' + SW[s].n + '</button><button class="btn" data-rs="' + s + '" data-m="res">' + swName(TEND[s].to) + '</button><button class="btn hot" data-rs="' + s + '" data-m="both">▶</button></div><div class="rs-feel"><span class="rs-feel-txt">' + esc(TEND[s].feel) + '</span><span class="rs-raag">' + esc(TEND[s].raag) + '</span></div></div>').join('');
      }).join('') +
      '<hr><h4>BLIND TEST</h4><p>Only an unstable note will play. You sing its resolution. Then REVEAL.</p><div class="row"><button class="btn hot" id="r-blind">🎲 PLAY RANDOM PULL NOTE</button><button class="btn" id="r-rev">🔊 REVEAL</button></div><div id="r-fb" class="fb q">...</div>';
    body.onclick = e => {
      const b = e.target.closest('[data-rs]');
      if (b) {
        const s = +b.dataset.rs, t = TEND[s].to, m = b.dataset.m; ac(); plStop();
        if (m === 'pull') refTone(s, 2.6); else if (m === 'res') refTone(t, 2.6);
        else plPlay([{ semi: s, beat: 0, dur: 2.4, amp: 0.22 }, { semi: t, beat: 2.6, dur: 3, amp: 0.22 }], 60);
        $('#r-fb', body).className = 'fb q'; $('#r-fb', body).innerHTML = esc(TEND[s].txt) + '<small>' + esc(SW[s].feel) + '</small>'; return;
      }
      if (e.target.id === 'r-blind') {
        ac(); plStop(); const ks = Object.keys(TEND); st.rs = +rnd(ks); refTone(st.rs, 2.6);
        $('#r-fb', body).className = 'fb q'; $('#r-fb', body).innerHTML = 'GAO: ye kahan resolve hoga?';
      } else if (e.target.id === 'r-rev') {
        if (st.rs == null) { toast('Pehle random pull note chalao'); return; }
        E.res = E.res || { n: 0, by: {} }; E.res.n++; E.res.by[st.rs] = (E.res.by[st.rs] || 0) + 1; save(); drawStats();
        plPlay([{ semi: st.rs, beat: 0, dur: 1.4, amp: 0.2 }, { semi: TEND[st.rs].to, beat: 1.6, dur: 2.6, amp: 0.22 }], 60);
        $('#r-fb', body).className = 'fb ok'; $('#r-fb', body).innerHTML = TEND[st.rs].txt + '<small>Sahi resolution suno aur apni gayi hui awaaz se compare karo.</small>';
      }
    };
    body.onchange = null;
    drawStats();
  }

  /* ---- SING THE SUR ---- */
  function bodySing() {
    body.innerHTML = '<div class="row"><button class="btn hot" id="s-new">⚡ NEW TARGET</button><button class="btn" id="s-chk">✔ CHECK MY VOICE</button><button class="btn" id="s-rev">🔊 REVEAL / PLAY TARGET</button><button class="btn" id="s-sa">PLAY Sa</button></div>' +
      '<div class="tgt" id="s-tgt">?</div><div id="s-fb" class="fb q">NEW TARGET → BINA SUNEY GAO → (MIC ON) → CHECK → REVEAL.</div><div id="s-cnt" class="sing-cnt">STREAK ' + (E.sing.s || 0) + ' \u00B7 BEST ' + (E.sing.best || 0) + ' \u00B7 ' + E.sing.c + '/' + E.sing.t + '</div><div id="s-m"></div>';
    meterClean = makeMeter($('#s-m', body), { noTarget: true });
    body.onclick = e => {
      const id = e.target.id;
      if (id === 's-new') {
        ac(); plStop(); let g = 0, s; do { s = rnd(E.set); } while (E.set.length > 1 && s === st.tgt && g++ < 30);
        st.tgt = s; $('#s-tgt', body).textContent = SW[s].n; $('#s-fb', body).className = 'fb q'; $('#s-fb', body).textContent = 'GAO ' + SW[s].n.toUpperCase() + ' (drone me Sa sunke).';
      } else if (id === 's-rev') { if (st.tgt == null) return; ac(); plStop(); refTone(st.tgt, 3); }
      else if (id === 's-sa') { ac(); plStop(); refTone(0, 2); }
      else if (id === 's-chk') {
        if (st.tgt == null) { toast('Pehle NEW TARGET'); return; }
        const med = micMedian(1800), fb = $('#s-fb', body);
        if (med == null) { fb.className = 'fb q'; fb.innerHTML = 'KUCH SUNAI NAHI DIYA<small>Mic START karo, target gao aur 1-2 sec hold karo, phir CHECK.</small>'; return; }
        let d = (((med - st.tgt) % 12) + 12) % 12; if (d > 6) d -= 12;
        E.sing.t++; const ok = Math.abs(d) <= 0.3; if (ok) E.sing.c++; E.singBy = E.singBy || {}; const sb = E.singBy[st.tgt] = E.singBy[st.tgt] || { c: 0, t: 0, d: 0 }; sb.t++; if (ok) sb.c++; sb.d += Math.abs(d * 100); save(); drawStats(); const sdt = box.querySelector('details.e-stats'); if (sdt) sdt.open = true;
        E.sing.s = ok ? (E.sing.s || 0) + 1 : 0; if (E.sing.s > (E.sing.best || 0)) E.sing.best = E.sing.s; save(); drawStats();
        const tg = $('#s-tgt', body); tg.classList.remove('hit', 'miss'); void tg.offsetWidth; tg.classList.add(ok ? 'hit' : 'miss');
        if (ok) { try { SFX.play('success'); } catch (x) { /* ignore */ } if (navigator.vibrate) try { navigator.vibrate(30); } catch (x) { /* ignore */ } }
        const cd = $('#s-cnt', body); if (cd) cd.textContent = (ok ? '\u2605 ' : '') + 'STREAK ' + E.sing.s + ' \u00B7 BEST ' + (E.sing.best || 0) + ' \u00B7 ' + E.sing.c + '/' + E.sing.t;
        fb.className = 'fb ' + (ok ? 'ok' : 'bad');
        fb.innerHTML = ok ? '✔ SAHI ' + SW[st.tgt].n + '<small>Sirf ' + Math.abs(d * 100).toFixed(0) + ' cents door.</small>' : '✘ TUM ' + swName(Math.round(med)) + ' KE PAAS GAYE<small>Target ' + SW[st.tgt].n + ' tha. ' + Math.abs(d).toFixed(2) + ' semitone ' + (d > 0 ? 'UPAR' : 'NEECHE') + '. REVEAL se suno aur dobara try karo.</small>';
      }
    };
    body.onchange = null;
    drawStats();
  }

  /* ---- POCKET: a note plays, a while later a voice says which note it was ---- */
  let pk = null, pkLast = null;
  const pkSayTTS = (s, done) => {
    const w = SW[s];
    try {
      const ss = window.speechSynthesis; if (!ss) { done(); return; }
      const voices = ss.getVoices() || [];
      const lang = v => (v.lang || '').replace('_', '-');
      /* one voice for every swara: the one the user picked, else a soft Hindi / Indian-English voice */
      const want = (E.pocket && E.pocket.voice) || '';
      const pv = voices.find(v => v.name === want) || voices.find(v => /^hi/i.test(lang(v))) || voices.find(v => /^en-IN/i.test(lang(v))) || voices.find(v => /^en/i.test(lang(v))) || null, useHi = !!(pv && /^hi/i.test(lang(pv)));
      /* spoken by semitone: "komal re", "teevra ma", "re", "ga" ... always the swara name, never a number */
      const HI = ['\u0938\u093E', '\u0930\u0947', '\u0930\u0947', '\u0917\u093E', '\u0917\u093E', '\u092E\u093E', '\u092E\u093E', '\u092A\u093E', '\u0927\u093E', '\u0927\u093E', '\u0928\u0940', '\u0928\u0940'];
      const LA = ['Saa', 'Ray', 'Ray', 'Gaa', 'Gaa', 'Maa', 'Maa', 'Paa', 'Dhaa', 'Dhaa', 'Nee', 'Nee'];
      const pre = w.k === 'komal' ? (useHi ? '\u0915\u094B\u092E\u0932 ' : 'komal ') : w.k === 'tivra' ? (useHi ? '\u0924\u0940\u0935\u094D\u0930 ' : 'teevra ') : '';
      const u = new SpeechSynthesisUtterance(pre + (useHi ? HI[s] : LA[s]));
      if (pv) { u.voice = pv; u.lang = lang(pv) || 'en-IN'; } else u.lang = 'en-IN';
      u.rate = 0.78; u.volume = 0.85; u.pitch = 0.95; /* soft, not harsh */
      let fin = false; const end = () => { if (fin) return; fin = true; clearTimeout(tm); done(); };
      const tm = setTimeout(end, 4500);
      u.onend = u.onerror = end; try { ss.cancel(); } catch (e) { /* ignore */ } ss.speak(u);
    } catch (x) { done(); }
  };
  const IV_SPEAK = { 1: 'minor second', 2: 'major second', 3: 'minor third', 4: 'major third', 5: 'perfect fourth', 6: 'tritone', 7: 'perfect fifth', 8: 'minor sixth', 9: 'major sixth', 10: 'minor seventh', 11: 'major seventh', 12: 'octave' };
  /* swara label for a semitone from Sa: .Pa = mandra (low), Sa' = taar (high) */
  const swLbl = x => { const m = ((x % 12) + 12) % 12; return (x < 0 ? '.' : '') + SW[m].n + (x >= 12 ? "'" : ''); };
  /* same interval told from Sa, matching the direction actually played */
  const ivSaTxt = (s, dir) => dir === 'down' ? 'Sa → ' + swLbl(-s) + ' (neeche)' : dir === 'both' ? 'Sa + ' + swLbl(s) + ' (saath)' : 'Sa → ' + swLbl(s);
  const pkSayInt = (q, done) => {
    const mode = (E.pocket && E.pocket.ians) || 'name';
    if (mode === 'off') { done(); return; }
    try {
      const ss = window.speechSynthesis; if (!ss) { done(); return; }
      const voices = ss.getVoices() || [], lang = v => (v.lang || '').replace('_', '-');
      const want = (E.pocket && E.pocket.voice) || '';
      let text, v;
      if (mode === 'sargam') {
        v = voices.find(x => x.name === want) || voices.find(x => /^hi/i.test(lang(x))) || voices.find(x => /^en-IN/i.test(lang(x))) || voices.find(x => /^en/i.test(lang(x))) || null;
        const hi = !!(v && /^hi/i.test(lang(v)));
        const HI = ['सा', 'रे', 'रे', 'गा', 'गा', 'मा', 'मा', 'पा', 'धा', 'धा', 'नी', 'नी'];
        const LA = ['Saa', 'Ray', 'Ray', 'Gaa', 'Gaa', 'Maa', 'Maa', 'Paa', 'Dhaa', 'Dhaa', 'Nee', 'Nee'];
        const dn = q.dir === 'down', top = dn ? (12 - q.s) % 12 : q.s % 12, w = SW[top];
        const pre = w && w.k === 'komal' ? (hi ? 'कोमल ' : 'komal ') : w && w.k === 'tivra' ? (hi ? 'तीव्र ' : 'teevra ') : '';
        const tgt = q.s === 12 ? (dn ? (hi ? 'मंद्र सा' : 'low Saa') : (hi ? 'तार सा' : 'high Saa')) : pre + (hi ? HI[top] : LA[top]);
        const upW = E.pocket.idirSay ? (hi ? 'ऊपर ' : 'up ') : '';
        text = q.dir === 'both' ? (hi ? 'सा और ' : 'Saa and ') + tgt : dn ? (hi ? 'सा से नीचे ' : 'Saa down to ') + tgt : (hi ? 'सा से ' + upW : 'Saa ' + upW + 'to ') + tgt;
      } else {
        v = voices.find(x => x.name === want && /^en/i.test(lang(x))) || voices.find(x => /^en-IN/i.test(lang(x))) || voices.find(x => /^en/i.test(lang(x))) || null;
        const dw = !E.pocket.idirSay ? '' : q.dir === 'down' ? 'Down. ' : q.dir === 'both' ? 'Together. ' : 'Up. ';
        text = dw + IV_SPEAK[q.s];
      }
      const u = new SpeechSynthesisUtterance(text);
      if (v) { u.voice = v; u.lang = lang(v) || 'en-IN'; } else u.lang = 'en-IN';
      u.rate = 0.82; u.volume = 0.85; u.pitch = 0.95;
      let fin = false; const end = () => { if (fin) return; fin = true; clearTimeout(tm); done(); };
      const tm = setTimeout(end, 5000);
      u.onend = u.onerror = end; try { ss.cancel(); } catch (e) { /* ignore */ } ss.speak(u);
    } catch (x) { done(); }
  };
  const pkSay = (s, done) => {
    if (E.pocket && E.pocket.ans === 'off') { done(); return; }
    if (E.pocket && E.pocket.ans === 'num' && window.VoiceClips) {
      VoiceClips.play(VoiceClips.names[s]).then(ok => { if (!ok) pkSayTTS(s, done); else done(); });
    } else pkSayTTS(s, done);
  };
  const pkSaySeq = (arr, i, done) => {
    if (!pk || !pk.run) return;
    if (E.pocket && E.pocket.ans === 'off') { done(); return; }
    if (i >= arr.length) { done(); return; }
    pkSay(arr[i], () => {
      if (!pk || !pk.run) return;
      if (i + 1 < arr.length) pk.timers.push(setTimeout(() => pkSaySeq(arr, i + 1, done), 220));
      else done();
    });
  };
  function pkStop() {
    if (!pk) return; pk.run = false; pk.timers.forEach(clearTimeout);
    try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (window.VoiceClips) VoiceClips.stop();
    plStop();
    try { pk.lock && pk.lock.release(); } catch (e) { /* ignore */ }
    pk = null;
    const go = $('#p-go', box), pa = $('#p-pause', box);
    if (go) { go.innerHTML = ic('play') + '<span>START POCKET</span>'; go.classList.remove('on'); }
    if (pa) { pa.hidden = true; pa.innerHTML = ic('pause') + '<span>PAUSE</span>'; pa.classList.remove('on'); }
    const s = $('#p-st', box); if (s) s.textContent = 'Stopped';
  }
  function bodyPocket() {
    E.pocket = Object.assign({ type: 'note', ans: 'num', gap: 5, ians: 'name' }, E.pocket || {});
    const isPhr = E.pocket.type === 'phrase', isInt = E.pocket.type === 'int', isNum = !isInt && E.pocket.ans === 'num', isOff = isInt ? E.pocket.ians === 'off' : E.pocket.ans === 'off';
    const ilvName = () => { const i = ILEVELS.findIndex(l => l[1].length === E.iset.length && l[1].every(x => E.iset.indexOf(x) >= 0)); return i < 0 ? 'Custom' : ILEVELS[i][0]; };
    const sumTxt = () => (E.pocket.gap || 5) + 's · ' + (isInt ? ({ name: 'Names', sargam: 'Sa se…', off: 'Silent' }[E.pocket.ians] || 'Names') + ' · ' + ilvName() : (isOff ? 'Silent' : isNum ? 'Numbers' : 'Swaras') + (E.pocket.type === 'phrase' ? ' · ' + E.len + ' notes · ' + E.ms + 'ms' : ''));
    const updSum = () => { const s = $('#pk-sum', body); if (s) s.textContent = sumTxt(); };
    body.innerHTML = '<div class="pkx">' +
      '<div class="lrn-tabs" id="pk-type" role="tablist" style="border-bottom:0;padding-bottom:0">' +
        '<button type="button" class="lrn-tab' + (!isPhr && !isInt ? ' on' : '') + '" data-pktype="note" data-noic>' + ic('ear') + '<span>SINGLE NOTE</span></button>' +
        '<button type="button" class="lrn-tab' + (isPhr ? ' on' : '') + '" data-pktype="phrase" data-noic>' + ic('list') + '<span>PHRASE</span></button>' +
        '<button type="button" class="lrn-tab' + (isInt ? ' on' : '') + '" data-pktype="int" data-noic>' + ic('glide') + '<span>INTERVAL</span></button>' +
      '</div>' +
      '<div class="row"><button class="btn hot big" id="p-go" data-noic>' + ic('play') + '<span>START POCKET</span></button><button class="btn" id="p-pause" hidden data-noic>' + ic('pause') + '<span>PAUSE</span></button><button class="btn" id="p-rep" data-noic>' + ic('sync') + '<span>REPEAT</span></button></div>' +
      '<div class="pk-st" id="p-st">Ready</div>' +
      '<details class="e-opts" id="pk-opts"><summary><span style="display:inline-flex;align-items:center;gap:6px">' + ic('settings') + ' OPTIONS · <span id="pk-sum">' + esc(sumTxt()) + '</span></span></summary>' +
        '<div class="al-groups" style="margin-top:8px">' +
          '<fieldset><legend>1 · VOICE &amp; TIMING</legend><div class="ctl">' +
            '<label>WAIT BEFORE VOICE (SECONDS)<input type="number" id="p-gap" min="1" max="60" step="1" value="' + (E.pocket.gap || 5) + '"></label>' +
            (isInt ? '<label>ANSWER AS<select id="p-ians"><option value="name"' + (E.pocket.ians === 'name' ? ' selected' : '') + '>Interval name (major third…)</option><option value="sargam"' + (E.pocket.ians === 'sargam' ? ' selected' : '') + '>From Sa (Sa se Ga…)</option><option value="off"' + (E.pocket.ians === 'off' ? ' selected' : '') + '>Off (screen only)</option></select></label>' : '') +
            (isInt ? '' : octSelHtml('pk-oct')) +
            (isInt ? '' : '<label>ANSWER AS<select id="p-anstype"><option value="swar"' + (!isNum && !isOff ? ' selected' : '') + '>Swaras (Sa, Re, komal Re...)</option><option value="num"' + (isNum ? ' selected' : '') + '>Numbers (1, 2, flat 2...)</option><option value="off"' + (isOff ? ' selected' : '') + '>Off (Silent · text only)</option></select></label>') +
            (isOff ? '' : '<label>VOICE<select id="p-voice"></select></label>') +
          '</div></fieldset>' +
          (isInt ? '<fieldset><legend>2 · INTERVAL SETTINGS</legend><div class="ctl">' +
            '<label>LEVEL<select id="pk-ilv">' + ILEVELS.map((l, i) => '<option value="' + i + '"' + (ilvName() === l[0] ? ' selected' : '') + '>' + l[0] + '</option>').join('') + (ilvName() === 'Custom' ? '<option selected value="-1">Custom (set in INTERVALS tab)</option>' : '') + '</select></label>' +
            '<label>DIRECTION<select id="pk-idir">' + IDIRS.map(d => '<option value="' + d[0] + '"' + (E.idir === d[0] ? ' selected' : '') + '>' + d[1] + '</option>').join('') + '</select></label>' +
            '<label>START NOTE<select id="pk-iroot"><option value="rand"' + (E.iroot === 'rand' ? ' selected' : '') + '>Any note</option><option value="sa"' + (E.iroot === 'sa' ? ' selected' : '') + '>Always from Sa</option></select></label>' +
            '<label class="chkl"><input type="checkbox" id="pk-idsay" ' + (E.pocket.idirSay ? 'checked' : '') + '><span>SAY UP / DOWN<small>Voice says the direction first: "Down. Perfect fifth" / "सा से ऊपर पा".</small></span></label>' +
            '<label class="chkl"><input type="checkbox" id="pk-irep" ' + (E.pocket.irep !== false ? 'checked' : '') + '><span>REPLAY AFTER ANSWER<small>Interval plays once more after the answer. Off = straight to the next one.</small></span></label>' +
          '</div></fieldset>' : '') +
          (isPhr ? '<fieldset><legend>2 · PHRASE SETTINGS</legend><div class="ctl">' +
            '<label>LENGTH<select id="pk-len">' + [2, 3, 4, 5, 6].map(n => '<option value="' + n + '"' + (E.len === n ? ' selected' : '') + '>' + n + ' notes</option>').join('') + '</select></label>' +
            '<label class="tempo"><span class="tl2">SPEED <b id="pk-msv">' + E.ms + '</b> ms/note</span><input type="range" id="pk-ms" min="150" max="1200" step="10" value="' + E.ms + '"></label>' +
            '<label class="chkl"><input type="checkbox" id="pk-sa" ' + (E.startSa ? 'checked' : '') + '><span>START ON Sa<small>First note of each phrase starts on Sa.</small></span></label>' +
          '</div></fieldset>' : '') +
        '</div>' +
      '</details>' +
    '</div>';
    $('#pk-type', body).onclick = e => {
      const b = e.target.closest('[data-pktype]'); if (!b || b.dataset.pktype === E.pocket.type) return;
      pkStop(); E.pocket.type = b.dataset.pktype; save(); bodyPocket();
    };
    const gapEl = $('#p-gap', body);
    gapEl.onchange = gapEl.oninput = e => { const v = Math.max(1, Math.min(60, Math.round(+e.target.value) || 5)); E.pocket.gap = v; save(); updSum(); };
    const reopen = () => { bodyPocket(); const po = $('#pk-opts', body); if (po) po.open = true; };
    if (isInt) {
      $('#p-ians', body).onchange = e => { E.pocket.ians = e.target.value; save(); reopen(); };
      $('#pk-ilv', body).onchange = e => { const i = +e.target.value; if (i < 0) return; E.iset = ILEVELS[i][1].slice(); save(); updSum(); };
      $('#pk-idir', body).onchange = e => { E.idir = e.target.value; save(); };
      $('#pk-iroot', body).onchange = e => { E.iroot = e.target.value; save(); };
      $('#pk-idsay', body).onchange = e => { E.pocket.idirSay = e.target.checked; save(); };
      $('#pk-irep', body).onchange = e => { E.pocket.irep = e.target.checked; save(); };
    } else {
      $('#p-anstype', body).onchange = e => { E.pocket.ans = e.target.value; save(); reopen(); };
      $('#pk-oct', body).onchange = e => { E.octMode = e.target.value; E.octave = E.octMode !== '1'; save(); };
    }
    if (isPhr) {
      $('#pk-len', body).onchange = e => { E.len = +e.target.value; save(); updSum(); };
      $('#pk-sa', body).onchange = e => { E.startSa = e.target.checked; save(); };
      $('#pk-ms', body).oninput = e => { E.ms = +e.target.value; $('#pk-msv', body).textContent = E.ms; save(); updSum(); };
    }
    const fillVoices = () => {
      const sel = $('#p-voice', body); if (!sel) return;
      if (!isInt && E.pocket.ans === 'num' && window.VoiceClips) { sel.classList.add('vcSel'); VoiceClips.bind(sel); }
      else {
        sel.classList.remove('vcSel');
        const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
        const list = vs.filter(v => (isInt && E.pocket.ians === 'name' ? /^en/i : /^(hi|en)/i).test((v.lang || '').replace('_', '-')));
        sel.innerHTML = '<option value="">Auto (Hindi / Indian)</option>' + list.map(v => '<option value="' + esc(v.name) + '"' + (E.pocket.voice === v.name ? ' selected' : '') + '>' + esc(v.name + ' (' + v.lang + ')') + '</option>').join('');
        sel.onchange = () => { E.pocket.voice = sel.value; save(); };
      }
    };
    fillVoices();
    if (!isNum && !isOff && window.speechSynthesis && speechSynthesis.onvoiceschanged !== undefined) speechSynthesis.onvoiceschanged = fillVoices;
    $('#p-rep', body).onclick = () => {
      if (!pkLast) { toast('Pehle START dabao'); return; }
      ac(); plStop();
      if (pkLast.type === 'int') ivPlay(pkLast.notes, pkLast.dir);
      else if (pkLast.type === 'phrase') plPlay(pkLast.phr.map((s, i) => ({ semi: s + (pkLast.offs[i] || 0), beat: i, dur: 1, amp: 0.22 })), 60000 / Math.max(150, +E.ms || 700), {});
      else refTone(pkLast.s + (pkLast.oct || 0), 2.2);
    };
    let pkStepFn = null;
    $('#p-pause', body).onclick = () => {
      if (!pk) return;
      const pa = $('#p-pause', body), s = $('#p-st', body);
      if (pk.paused) {
        pk.paused = false;
        if (pa) { pa.innerHTML = ic('pause') + '<span>PAUSE</span>'; pa.classList.remove('on'); }
        if (pkStepFn) pkStepFn(false, pk.cur);
      } else {
        pk.paused = true;
        pk.timers.forEach(clearTimeout); pk.timers = [];
        try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignore */ }
        if (window.VoiceClips) VoiceClips.stop();
        plStop();
        if (pa) { pa.innerHTML = ic('play') + '<span>RESUME</span>'; pa.classList.add('on'); }
        if (s) s.textContent = 'Paused';
      }
    };
    $('#p-go', body).onclick = () => {
      if (pk) { pkStop(); return; }
      ac(); if (window.VoiceClips) VoiceClips.preload(); pk = { run: true, paused: false, timers: [], last: -1, lock: null };
      const go = $('#p-go', body), pa = $('#p-pause', body);
      go.innerHTML = ic('stop') + '<span>STOP</span>'; go.classList.add('on');
      if (pa) { pa.hidden = false; pa.innerHTML = ic('pause') + '<span>PAUSE</span>'; pa.classList.remove('on'); }
      try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(l => { if (pk) pk.lock = l; else l.release(); }).catch(() => {}); } catch (e) { /* ignore */ }
      const say = t => { const s = $('#p-st', body); if (s) s.textContent = t; };
      const at = (fn, ms) => { if (pk && !pk.paused) pk.timers.push(setTimeout(() => { if (pk && pk.run && !pk.paused) fn(); }, ms)); };
      const waitGap = (prefix, sec, done) => {
        let left = Math.max(1, Math.round(sec));
        const tick = () => {
          if (!pk || !pk.run || pk.paused) return;
          say(prefix + ' · ' + left + 's');
          if (left <= 0) { done(); return; }
          left--;
          at(tick, 1000);
        };
        tick();
      };
      const step = (first, again) => {
        if (!pk || !pk.run || pk.paused) return; const set = E.set;
        if (E.pocket.type === 'int') {
          let q = again && again.type === 'int' ? again : null;
          if (!q) {
            let s, g = 0;
            do { s = rnd(E.iset); } while (E.iset.length > 1 && s === pk.last && g++ < 30);
            const dir = E.idir === 'mix' ? rnd(['up', 'down', 'both']) : E.idir === 'updown' ? rnd(['up', 'down']) : E.idir;
            let root = null;
            if (E.iroot !== 'sa') { const lo = -7, hi = Math.min(7, 12 - s); root = lo + Math.floor(Math.random() * (hi - lo + 1)); }
            q = { type: 'int', s, dir, notes: ivNotes(s, dir, root) };
          }
          const s = q.s, dir = q.dir; pk.cur = q;
          pk.last = s; pkLast = { type: 'int', notes: q.notes, dir };
          const lead = dir === 'both' ? '≡ Saath bajaa: kaunsa interval?' : dir === 'down' ? '▼ Neeche gaya: kaunsa interval?' : '▲ Upar gaya: kaunsa interval?';
          say(lead); ivPlay(q.notes, dir);
          at(() => waitGap(lead, E.pocket.gap || 5, () => {
            const v = IV[s], played = swLbl(q.notes[0]) + (dir === 'both' ? ' + ' : ' → ') + swLbl(q.notes[1]);
            const st2 = $('#p-st', body);
            if (st2) st2.innerHTML = '<b>' + esc(v.n) + ' · ' + esc(v.name) + (dir !== 'both' ? (dir === 'down' ? ' ▼' : ' ▲') : ' ≡') + '</b>' +
              '<small style="display:block;opacity:.75;margin-top:4px">Bajaa: ' + esc(played) + (E.iroot !== 'sa' ? ' · Sa se: ' + esc(ivSaTxt(s, dir)) : '') + '</small>' +
              (E.ihooks[s] ? '<small style="display:block;opacity:.75">♪ ' + esc(E.ihooks[s]) + '</small>' : '');
            const nxt = () => { pk.cur = null; step(false); };
            pkSayInt(q, () => E.pocket.irep === false ? at(nxt, 1600) : at(() => { ivPlay(q.notes, dir); at(nxt, dir === 'both' ? 3000 : 3200); }, 450));
          }), dir === 'both' ? 2500 : 2600);
        } else if (E.pocket.type === 'phrase') {
          const pool = octPool(), len = Math.max(2, +E.len || 3), ms = Math.max(150, +E.ms || 700);
          const phr = [], offs = [];
          for (let i = 0; i < len; i++) {
            let s, g = 0;
            if (i === 0 && (first || E.startSa) && set.indexOf(0) >= 0) s = 0;
            else do { s = rnd(set); } while (set.length > 1 && s === phr[i - 1] && g++ < 30);
            phr.push(s);
            offs.push(i === 0 && (first || E.startSa) && s === 0 ? 0 : rnd(pool));
          }
          pkLast = { type: 'phrase', phr: phr, offs: offs };
          say('♪ Suno... (' + len + ' swar)');
          plPlay(phr.map((s, i) => ({ semi: s + offs[i], beat: i, dur: 1, amp: 0.22 })), 60000 / ms, {});
          const playMs = len * ms + 250;
          at(() => waitGap('♪ Suno... (' + len + ' swar)', E.pocket.gap || 5, () => {
            say(phr.map(s => SW[s].n).join(' · '));
            pkSaySeq(phr, 0, () => at(() => step(false), 2200));
          }), playMs);
        } else {
          let s, g = 0;
          /* the first round always starts on Sa (1st degree), so the ear is anchored */
          if (first) s = set.includes(0) ? 0 : set[0]; else do { s = rnd(set); } while (set.length > 1 && s === pk.last && g++ < 30);
          const oct = first ? 0 : rnd(octPool());
          pk.last = s; pkLast = { type: 'note', s: s, oct: oct };
          refTone(s + oct, 2.2);
          waitGap('♪ Kaunsa sur?', E.pocket.gap || 5, () => {
            say(SW[s].n);
            pkSay(s, () => at(() => step(false), 2200));
          });
        }
      };
      pkStepFn = step;
      say('Starting in 1 s'); at(() => step(true), 1000);
    };
    drawStats();
  }

  drawTop(); setMode(E.mode in { find: 1, int: 1, phrase: 1, resolve: 1, sing: 1, pocket: 1 } ? E.mode : 'find');
  return () => { alive = false; timers.forEach(clearTimeout); qClear(); plStop(); pkStop(); if (meterClean) meterClean(); };
};
