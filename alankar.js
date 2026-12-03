'use strict';
/* ============ 4 · ALANKAR GENERATOR ============ */
const THAATS = {
  bilawal: ['BILAWAL (Shuddha)', [0, 2, 4, 5, 7, 9, 11]], kalyan: ['KALYAN', [0, 2, 4, 6, 7, 9, 11]], khamaj: ['KHAMAJ', [0, 2, 4, 5, 7, 9, 10]],
  kafi: ['KAFI', [0, 2, 3, 5, 7, 9, 10]], asavari: ['ASAVARI', [0, 2, 3, 5, 7, 8, 10]], bhairavi: ['BHAIRAVI', [0, 1, 3, 5, 7, 8, 10]],
  bhairav: ['BHAIRAV', [0, 1, 4, 5, 7, 8, 11]], purvi: ['PURVI', [0, 1, 4, 6, 7, 8, 11]], marwa: ['MARWA', [0, 1, 4, 6, 7, 9, 11]], todi: ['TODI', [0, 1, 3, 6, 7, 8, 11]]
};
const RHY = {
  even: ['EVEN · 1 per beat', [1]], double: ['DOUBLE · 2 per beat', [0.5]], triplet: ['TRIPLET · 3 per beat', [1 / 3]], quad: ['QUAD · 4 per beat', [0.25]],
  half: ['HALF-TIME · 1 per 2 beats', [2]], dotted: ['LONG-SHORT (3:1)', [0.75, 0.25]], taka: ['TA-KI-TA (1 ½ ½)', [1, 0.5, 0.5]],
  sync: ['SYNCOPATED (½ 1 ½)', [0.5, 1, 0.5]], ssl: ['SHORT-SHORT-LONG (½ ½ 1)', [0.5, 0.5, 1]]
};
const RHY_MIX = ['even', 'double', 'triplet', 'dotted', 'taka', 'ssl', 'sync'];
const DYNS = { flat: 'FLAT', accent: 'ACCENT 1st NOTE', cresc: 'CRESCENDO (p → f)', dim: 'DIMINUENDO (f → p)', swell: 'SWELL EACH GROUP', alt: 'SOFT / LOUD GROUPS', random: 'RANDOM' };
const DIRS = { asc: 'ASCENDING', rev: 'REVERSE (each group backwards: 3 2 1 | 4 3 2)', desc: 'DESCENDING (whole run down)', both: 'UP + DOWN' };
const RESTS = { '0': 'NONE', '0.5': '½ BEAT', '1': '1 BEAT', '2': '2 BEATS' };
const PAT_LIB = ['1 2 3', '1 2 3 4', '1 3 2', '1 3 2 4', '1 2 3 2', '1 3 5', '1 2 1 3', '1 2 3 1', '1 4 3 2', '1 2 3 4 3 2', '1 1 2 3'];

function parsePat(txt) {
  const n = (String(txt).match(/-?\d+/g) || []).map(Number).filter(x => x !== 0).map(x => x > 0 ? x - 1 : x);
  return n.length >= 2 ? n : null;
}
function randPattern() {
  const L = rnd([3, 3, 4, 4, 5]); const o = [0]; let cur = 0, guard = 0;
  while (o.length < L && guard++ < 200) {
    const nx = cur + rnd([-2, -1, 1, 1, 2, 2]);
    if (nx < -1 || nx > 4 || nx === cur) continue;
    o.push(nx); cur = nx;
  }
  const m = Math.min.apply(null, o); return o.map(x => x - m + 1).join(' ');
}
function dynVol(mode, gi, ni, gl, G) {
  switch (mode) {
    case 'accent': return ni === 0 ? 1 : 0.5;
    case 'cresc': return 0.3 + 0.7 * (gi / Math.max(1, G - 1));
    case 'dim': return 1 - 0.7 * (gi / Math.max(1, G - 1));
    case 'swell': return 0.35 + 0.65 * (ni / Math.max(1, gl - 1));
    case 'alt': return gi % 2 ? 1 : 0.4;
    case 'random': return rnd([0.3, 0.5, 0.7, 0.9, 1]);
    default: return 0.6;
  }
}
const dynMark = v => v < 0.4 ? 'p' : v < 0.6 ? 'mp' : v < 0.8 ? 'mf' : 'f';
const durTxt = d => ({ 2: '2', 1: '1', 0.75: '¾', 0.5: '½', 0.25: '¼' }[d] || (Math.abs(d - 1 / 3) < 0.001 ? '⅓' : d.toFixed(2)));

function composeAl(o) {
  const sc = THAATS[o.thaat][1];
  const semi = k => { const oct = Math.floor(k / 7), r = ((k % 7) + 7) % 7; return sc[r] + 12 * oct; };
  const label = k => { const oct = Math.floor(k / 7), r = ((k % 7) + 7) % 7; return (oct < 0 ? '.' : '') + SW[sc[r]].n + (oct > 0 ? "'".repeat(oct) : ''); };
  const offs = parsePat(o.pat);
  if (!offs) return { err: 'PATTERN me kam se kam 2 numbers likho (jaise: 1 2 3)' };
  const mn = Math.min.apply(null, offs), mx = Math.max.apply(null, offs), lo = +o.lo, hi = +o.hi;
  if (hi - lo < mx - mn) return { err: 'RANGE chhota hai. "TO" ko badhao.' };
  const gs = [];
  const up = rev => { for (let s = lo - mn; s <= hi - mx; s++) { const g = offs.map(x => s + x); if (rev) g.reverse(); gs.push(g); } };
  const down = () => { for (let s = hi + mn; s >= lo + mx; s--) gs.push(offs.map(x => s - x)); };
  if (o.dir === 'asc') up(false); else if (o.dir === 'rev') up(true); else if (o.dir === 'desc') down(); else { up(false); down(); }
  const G = gs.length, rest = parseFloat(o.rest) || 0; let beat = 0; const events = [], groups = [];
  gs.forEach((g, gi) => {
    const rk = o.rhythm === 'mix' ? rnd(RHY_MIX) : o.rhythm, rd = RHY[rk][1], notes = [];
    g.forEach((k, ni) => {
      const dur = rd[ni % rd.length], vol = dynVol(o.dyn, gi, ni, g.length, G);
      const ev = { i: events.length, k: k, semi: semi(k), label: label(k), dur: dur, beat: beat, amp: 0.04 + 0.26 * vol, dyn: dynMark(vol) };
      events.push(ev); notes.push(ev); beat += dur;
    });
    beat += rest; groups.push({ notes: notes, rk: rk });
  });
  let endEv = null;
  if (o.hold) {
    const k = (o.dir === 'asc' || o.dir === 'rev') ? hi : lo;
    endEv = { i: events.length, k: k, semi: semi(k), label: label(k), dur: 2, beat: beat, amp: 0.2, dyn: 'mf' };
    events.push(endEv); beat += 2;
  }
  return { groups: groups, events: events, endEv: endEv, total: beat, offs: offs, label: label };
}

TOOLS.alankar = box => {
  const A = S.alank; A.bpm = S.cfg.metro.bpm; let res = null, playing = false, alive = true;
  const degLabel = (k, sc) => { const oct = Math.floor(k / 7), r = ((k % 7) + 7) % 7; return (oct < 0 ? '.' : '') + SW[sc[r]].n + (oct > 0 ? "'".repeat(oct) : '') + '  (' + k + ')'; };
  const optObj = (o, cur, pick) => Object.keys(o).map(k => '<option value="' + k + '" ' + (String(cur) === k ? 'selected' : '') + '>' + esc(pick ? pick(o[k]) : o[k]) + '</option>').join('');
  const rangeOpts = (cur, from, to) => { const sc = THAATS[A.thaat][1]; let s = ''; for (let k = from; k <= to; k++) s += '<option value="' + k + '" ' + (+cur === k ? 'selected' : '') + '>' + esc(degLabel(k, sc)) + '</option>'; return s; };
  box.innerHTML =
    '<div class="al-actions"><button class="btn hot big" id="a-play">▶ PLAY</button><button class="btn hot" id="a-sur" title="New random alankar, then play">⚡ SURPRISE ME</button>' +
    '<span class="al-sec"><button class="btn sm" id="a-rp" title="Random pattern numbers">🎲 RANDOM PATTERN</button><button class="btn sm" id="a-gen" title="Build the notation without playing">SHOW NOTATION</button><button class="btn sm" id="a-save">☆ SAVE</button></span></div>' +
    '<div class="info" id="a-info"></div><div class="notation" id="a-not"></div>' +
    '<div class="al-groups">' +
    '<fieldset><legend>1 · PATTERN</legend><div class="ctl">' +
    '<label>THAAT / SCALE<select id="a-thaat">' + optObj(THAATS, A.thaat, v => v[0]) + '</select></label>' +
    '<label>FROM<select id="a-lo"></select></label><label>TO<select id="a-hi"></select></label>' +
    '<label>PATTERN<input type="text" id="a-pat" placeholder="1 2 3  (1 = start note)" value="' + esc(A.pat) + '"></label>' +
    '<label>PATTERN LIBRARY<select id="a-lib"><option value="">— choose —</option>' + PAT_LIB.map(p => '<option>' + p + '</option>').join('') + '</select></label>' +
    '<label>DIRECTION<select id="a-dir">' + optObj(DIRS, A.dir) + '</select></label>' +
    '<label class="chkl"><input type="checkbox" id="a-lockdir" ' + (A.lockDir ? 'checked' : '') + '><span>KEEP MY DIRECTION<small>RANDOM PATTERN / SURPRISE ME will not change it.</small></span></label></div></fieldset>' +
    '<fieldset><legend>2 · FEEL</legend><div class="ctl">' +
    '<label>RHYTHM<select id="a-rhythm"><option value="mix">🎲 MIX (random per group)</option>' + optObj(RHY, A.rhythm, v => v[0]) + '</select></label>' +
    '<label>DYNAMICS<select id="a-dyn">' + optObj(DYNS, A.dyn) + '</select></label>' +
    '<label>REST AFTER GROUP<select id="a-rest">' + optObj(RESTS, A.rest) + '</select></label></div></fieldset>' +
    '<fieldset><legend>3 · PLAYBACK</legend><div class="ctl">' +
    '<label class="tempo"><span class="tl2">TEMPO <b id="a-bpmv">' + A.bpm + '</b> BPM <small>(same as the top bar)</small></span><input type="range" id="a-bpm" min="30" max="240" value="' + A.bpm + '"></label></div>' +
    '<div class="al-opts">' +
    '<div class="chkl al-beat"><span><b>BEATS</b><small id="a-beatnote"></small></span><button class="btn sm" id="a-metbtn" data-noic>TURN METRO ON</button></div>' +
    '<label class="chkl"><input type="checkbox" id="a-loop" ' + (A.loop ? 'checked' : '') + '><span>LOOP<small>Repeat after the last note until you press STOP.</small></span></label>' +
    '<label>GAP BEFORE NEXT ROUND (LOOP)<select id="a-gap">' + [[0,'No gap (restart at once)'],[0.5,'Half beat'],[1,'1 beat (default)'],[2,'2 beats'],[3,'3 beats'],[4,'4 beats'],[8,'8 beats']].map(g => '<option value="' + g[0] + '"' + (+A.gap === g[0] ? ' selected' : '') + '>' + g[1] + '</option>').join('') + '</select></label>' +
    '<label class="chkl"><input type="checkbox" id="a-auto" ' + (A.auto ? 'checked' : '') + '><span>NEW RANDOM ALANKAR EVERY ROUND<small>Works together with LOOP.</small></span></label>' +
    '<label class="chkl"><input type="checkbox" id="a-hold" ' + (A.hold ? 'checked' : '') + '><span>END ON HELD NOTE<small>Finish with a long Sa to rest on.</small></span></label></div></fieldset></div>' +
    '<p class="mut">Method: (1) just listen (2) sing along (3) sing without looking at the notation (4) tempo +10 BPM. p/mp/mf/f = how soft or loud to sing. The small number below = note length (in beats).</p>' +
    '<h4>SAVED</h4><div class="saved" id="a-saved"></div>';
  const q = id => $('#' + id, box);
  function fillRange() {
    q('a-lo').innerHTML = rangeOpts(A.lo, -7, 13); q('a-hi').innerHTML = rangeOpts(A.hi, -6, 14);
  }
  function beatNote() {
    const tl = S.cfg.metro.taal && S.cfg.metro.taal !== 'click' && typeof TAALS !== 'undefined' ? TAALS[S.cfg.metro.taal].name : 'CLICK';
    q('a-beatnote').textContent = MT.on ? 'Top-bar METRO is ON (' + tl + ' at ' + S.cfg.metro.bpm + ' BPM). It restarts in sync with each play.' : 'Top-bar METRO is OFF, so no beats. Turn it on to practise with a click or a tabla taal.';
    q('a-metbtn').textContent = MT.on ? 'TURN METRO OFF' : 'TURN METRO ON';
  }
  function setBtns() { q('a-play').textContent = playing ? '■ STOP' : '▶ PLAY'; beatNote(); }
  function info() {
    if (!res) { q('a-info').textContent = ''; return; }
    if (res.err) { q('a-info').textContent = '⚠ ' + res.err; return; }
    const sec = res.total * 60 / A.bpm;
    q('a-info').textContent = 'PATTERN ' + A.pat + ' · ' + DIRS[A.dir] + ' · RHYTHM ' + (A.rhythm === 'mix' ? 'MIX' : RHY[A.rhythm][0]) + ' · ' + DYNS[A.dyn] + ' · ' + res.events.length + ' NOTES · ' + res.total.toFixed(1) + ' BEATS · ' + fmt(sec) + ' @ ' + A.bpm + ' BPM';
  }
  function chip(e) { return '<span class="nt" title="Tap to hear this note" data-i="' + e.i + '" style="min-width:' + (30 + e.dur * 28) + 'px"><b>' + esc(e.label) + '</b><i>' + durTxt(e.dur) + '</i><u>' + e.dyn + '</u></span>'; }
  function gen() {
    res = composeAl(A); info();
    if (res.err) { q('a-not').innerHTML = ''; return false; }
    q('a-not').innerHTML = res.groups.map(g => '<div class="grp">' + g.notes.map(chip).join('') + '</div>').join('') + (res.endEv ? '<div class="grp">' + chip(res.endEv) + '</div>' : '');
    return true;
  }
  function highlight(e) {
    $$('.nt.on', box).forEach(n => n.classList.remove('on'));
    const el = box.querySelector('.nt[data-i="' + e.i + '"]'); if (el) { el.classList.add('on'); const c = q('a-not'); const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect(); if (r.bottom > cr.bottom || r.top < cr.top) el.scrollIntoView({ block: 'nearest' }); }
  }
  function play() {
    if (!alive) return; if (!gen()) return;
    playing = true; setBtns();
    A.bpm = S.cfg.metro.bpm; q('a-bpm').value = A.bpm; q('a-bpmv').textContent = A.bpm;
    let t0 = null; if (MT.on) { t0 = ac().currentTime + 0.15; metStart(t0); }
    plPlay(res.events, A.bpm, {
      click: false, t0: t0, bar: 4, onNote: highlight,
      onEnd: () => {
        $$('.nt.on', box).forEach(n => n.classList.remove('on'));
        if (A.loop && alive && playing) { if (A.auto) randomize(); setTimeout(() => { if (alive && playing) play(); }, Math.max(50, (+A.gap || 0) * 60000 / S.cfg.metro.bpm)); } else { playing = false; setBtns(); }
      }
    });
  }
  function stop() { playing = false; plStop(); $$('.nt.on', box).forEach(n => n.classList.remove('on')); setBtns(); }
  function syncUI() {
    q('a-lockdir').checked = !!A.lockDir; q('a-thaat').value = A.thaat; fillRange(); q('a-pat').value = A.pat; q('a-dir').value = A.dir; q('a-rhythm').value = A.rhythm; q('a-dyn').value = A.dyn; q('a-rest').value = A.rest;
    q('a-bpm').value = A.bpm; q('a-bpmv').textContent = A.bpm;
  }
  function randomize() {
    A.pat = randPattern(); if (!A.lockDir) A.dir = rnd(['asc', 'rev', 'desc', 'both', 'rev']); A.rhythm = rnd(['mix', 'mix'].concat(Object.keys(RHY))); A.dyn = rnd(Object.keys(DYNS)); A.rest = rnd(['0', '0', '0.5', '1']);
    save(); syncUI();
  }
  function renderSaved() {
    q('a-saved').innerHTML = A.saved.length ? A.saved.map((s, i) => '<div class="it"><button data-ld="' + i + '">' + esc(s.pat + ' · ' + DIRS[s.dir].split(' ')[0] + ' · ' + (s.rhythm === 'mix' ? 'MIX' : RHY[s.rhythm][0].split(' ')[0]) + ' · ' + s.bpm) + '</button><button data-rm="' + i + '">✕</button></div>').join('') : '<span class="mut">No saved patterns yet. Press ☆ SAVE when you like one.</span>';
  }
  fillRange(); renderSaved();
  const num = (k, el) => { A[k] = +el.value; save(); };
  box.onchange = e => {
    const t = e.target, id = t.id;
    if (id === 'a-thaat') { A.thaat = t.value; fillRange(); }
    else if (id === 'a-lo') { A.lo = +t.value; if (A.hi <= A.lo) { A.hi = A.lo + 7; } fillRange(); }
    else if (id === 'a-hi') { A.hi = +t.value; if (A.lo >= A.hi) { A.lo = A.hi - 7; } fillRange(); }
    else if (id === 'a-pat') A.pat = t.value;
    else if (id === 'a-lib') { if (t.value) { A.pat = t.value; q('a-pat').value = t.value; t.value = ''; } }
    else if (id === 'a-dir') A.dir = t.value; else if (id === 'a-rhythm') A.rhythm = t.value; else if (id === 'a-dyn') A.dyn = t.value; else if (id === 'a-rest') A.rest = t.value;
    else if (id === 'a-loop') A.loop = t.checked; else if (id === 'a-gap') A.gap = +t.value; else if (id === 'a-auto') A.auto = t.checked; else if (id === 'a-hold') A.hold = t.checked;
    save(); if (playing) info(); else gen();
  };
  q('a-bpm').oninput = e => { num('bpm', e.target); S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; q('a-bpmv').textContent = A.bpm; info(); beatNote(); };
  q('a-metbtn').onclick = () => { ac(); if (MT.on) metStop(); else metStart(); beatNote(); };
  q('a-lockdir').onchange = e => { A.lockDir = e.target.checked; save(); };
  q('a-pat').oninput = e => { A.pat = e.target.value; save(); };
  q('a-rp').onclick = () => { A.pat = randPattern(); if (!A.lockDir) A.dir = rnd(['asc', 'rev', 'desc', 'both', 'rev']); q('a-pat').value = A.pat; q('a-dir').value = A.dir; save(); gen(); };
  q('a-gen').onclick = () => { gen(); };
  // tap a tile to hear that note (only when the alankar is not playing)
  q('a-not').onclick = e => {
    const t = e.target.closest('.nt'); if (!t || !res || res.err || playing) return;
    const ev = res.events[+t.dataset.i]; if (!ev) return;
    ac(); killVoices(); tone(semiFreq(ev.semi), AC.currentTime + 0.01, 1.4, 0.26);
    $$('.nt.on', box).forEach(n => n.classList.remove('on')); t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 450);
  };
  q('a-play').onclick = () => { if (playing) { stop(); return; } ac(); play(); };
  q('a-sur').onclick = () => { ac(); randomize(); play(); };
  q('a-save').onclick = () => {
    if (!parsePat(A.pat)) { toast('Pehle valid pattern likho'); return; }
    A.saved.push({ thaat: A.thaat, lo: A.lo, hi: A.hi, pat: A.pat, dir: A.dir, rhythm: A.rhythm, dyn: A.dyn, rest: A.rest, bpm: A.bpm }); save(); renderSaved(); toast('SAVED');
  };
  q('a-saved').onclick = e => {
    const l = e.target.closest('[data-ld]'), r = e.target.closest('[data-rm]');
    if (l) { Object.assign(A, A.saved[+l.dataset.ld]); S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; save(); syncUI(); gen(); }
    else if (r) { A.saved.splice(+r.dataset.rm, 1); save(); renderSaved(); }
  };
  gen(); setBtns();
  return () => { alive = false; playing = false; plStop(); };
};
