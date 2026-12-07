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

/* which notes of a thaat are komal / tivra / shuddh (small hint under the scale picker) */
function thaatNote(id) {
  const sc = (THAATS[id] || THAATS.bilawal)[1], nm = ['Sa', 'Re', 'Ga', 'Ma', 'Pa', 'Dha', 'Ni'], kom = [], tiv = [];
  sc.forEach((v, i) => { if (i === 1 && v === 1) kom.push('Re'); else if (i === 2 && v === 3) kom.push('Ga'); else if (i === 3 && v === 6) tiv.push('Ma'); else if (i === 5 && v === 8) kom.push('Dha'); else if (i === 6 && v === 10) kom.push('Ni'); });
  const shu = nm.filter(n => !kom.includes(n) && !tiv.includes(n));
  return (kom.length ? 'Komal: ' + kom.join(' ') + ' \u00B7 ' : '') + (tiv.length ? 'Tivra: ' + tiv.join(' ') + ' \u00B7 ' : '') + (shu.length === 7 ? 'All shuddh' : 'Shuddh: ' + shu.join(' '));
}
function parsePat(txt) {
  const n = (String(txt).match(/-?\d+/g) || []).map(Number).filter(x => x !== 0).map(x => x > 0 ? x - 1 : x);
  return n.length >= 2 ? n : null;
}
function randPattern(len) {
  const L = (+len >= 2 && +len <= 8) ? +len : rnd([3, 3, 4, 4, 5]);
  const maxHi = Math.max(4, L);
  const o = [0]; let cur = 0, guard = 0;
  while (o.length < L && guard++ < 250) {
    const nx = cur + rnd([-2, -1, 1, 1, 2, 2]);
    if (nx < -1 || nx > maxHi || nx === cur) continue;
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
  /* the run always lands on Sa: after the last full group, keep stepping (at most 3 more groups) until a group ends on the top Sa (or the bottom Sa when coming down) */
  const up = rev => { let s = lo - mn; for (; s <= hi - mx; s++) { const g = offs.map(x => s + x); if (rev) g.reverse(); gs.push(g); }
    const endOff = rev ? offs[0] : offs[offs.length - 1], sT = hi - endOff;
    if (sT >= s && sT - s < 3) for (; s <= sT; s++) { const g = offs.map(x => s + x); if (rev) g.reverse(); gs.push(g); } };
  const down = () => { let s = hi + mn; for (; s >= lo + mx; s--) gs.push(offs.map(x => s - x));
    const sT = lo + offs[offs.length - 1];
    if (sT <= s && s - sT < 3) for (; s >= sT; s--) gs.push(offs.map(x => s - x)); };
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
  const A = S.alank; if (!A.dirBoth) { A.dirBoth = 1; if (A.dir === 'asc') A.dir = 'both'; } if (A.link == null) A.link = false; if (A.link || !A.bpm) A.bpm = S.cfg.metro.bpm; if (A.loop == null) A.loop = true; if (!A.groups) A.groups = 3; let res = null, playing = false, alive = true;
  const degLabel = (k, sc) => { const oct = Math.floor(k / 7), r = ((k % 7) + 7) % 7; return (oct < 0 ? '.' : '') + SW[sc[r]].n + (oct > 0 ? "'".repeat(oct) : '') + '  (' + k + ')'; };
  const optObj = (o, cur, pick) => Object.keys(o).map(k => '<option value="' + k + '" ' + (String(cur) === k ? 'selected' : '') + '>' + esc(pick ? pick(o[k]) : o[k]) + '</option>').join('');
  const rangeOpts = (cur, from, to) => { const sc = THAATS[A.thaat][1]; let s = ''; for (let k = from; k <= to; k++) s += '<option value="' + k + '" ' + (+cur === k ? 'selected' : '') + '>' + esc(degLabel(k, sc)) + '</option>'; return s; };
  box.innerHTML =
    '<div class="al-actions"><button class="btn hot big" id="a-play">▶ PLAY</button><button class="btn hot" id="a-sur" title="New random alankar, then play">⚡ SURPRISE ME</button>' +
    '<span class="al-sec"><button class="btn sm" id="a-rp" title="Random pattern">🎲</button><button class="btn sm al-savebtn" id="a-save" title="Save this alankar">☆</button><button class="btn sm al-minebtn" id="a-mine" data-noic title="My saved alankars">★ <b id="a-cnt">0</b></button></span></div>' +
    '<details class="al-saved" id="a-sv"><summary>MY SAVED ALANKARS <span class="tag" id="a-cnt2">0</span></summary><div class="saved" id="a-saved"></div></details>' +
    '<div class="al-thp" id="a-thp"></div><div class="info" id="a-info"></div><p class="al-tap">\u261D Tap a note to hear it, or hold and slide across them.</p><div class="al-not-wrap"><div class="notation" id="a-not"></div><div class="al-scroll-track"><div class="al-scroll-thumb" id="a-sthumb"></div></div></div>' +
    '<div class="al-groups">' +
    '<fieldset><legend>1 · PATTERN</legend><div class="ctl">' +
    '<label>THAAT / SCALE<select id="a-thaat">' + optObj(THAATS, A.thaat, v => v[0]) + '</select><small class="al-thn" id="a-thn"></small></label>' +
    '<label>FROM<select id="a-lo"></select></label><label>TO<select id="a-hi"></select></label>' +
    '<label>PATTERN<input type="text" id="a-pat" placeholder="1 2 3  (1 = start note)" value="' + esc(A.pat) + '" inputmode="text" autocomplete="off"></label>' +
    '<div class="al-phint" id="a-phint" aria-live="polite"></div>' +
    '<label>PATTERN LIBRARY<select id="a-lib"><option value="">— choose —</option>' + PAT_LIB.map(p => '<option>' + p + '</option>').join('') + '</select></label>' +
    '<label>RANDOM PATTERN LENGTH<select id="a-plen">' + [[0,'Random (3–5 notes)'],[3,'3 notes'],[4,'4 notes'],[5,'5 notes'],[6,'6 notes'],[7,'7 notes'],[8,'8 notes']].map(x => '<option value="' + x[0] + '"' + ((+A.patLen || 0) === x[0] ? ' selected' : '') + '>' + x[1] + '</option>').join('') + '</select></label>' +
    '<label>DIRECTION<select id="a-dir">' + optObj(DIRS, A.dir) + '</select></label>' +
    '<label>ROUNDS (how many octave groups)<select id="a-groups">' + [1,2,3,4,5].map(n => '<option value="' + n + '"' + (+A.groups === n ? ' selected' : '') + '>' + n + (n === 1 ? ' round (Sa to Pa)' : n === 3 ? ' rounds (default · 2 octaves)' : ' rounds') + '</option>').join('') + '</select></label>' +
    '<label class="chkl"><input type="checkbox" id="a-lockdir" ' + (A.lockDir ? 'checked' : '') + '><span>KEEP MY DIRECTION<small>RANDOM PATTERN / SURPRISE ME will not change it.</small></span></label></div></fieldset>' +
    '<details class="al-more" id="a-more"' + (A.more ? ' open' : '') + '><summary><span class="am-t">\u2699 FEEL &amp; PLAYBACK</span><span class="am-s" id="a-ms"></span></summary>' +
    '<fieldset><legend>2 · FEEL</legend><div class="ctl">' +
    '<label>RHYTHM<select id="a-rhythm"><option value="mix">🎲 MIX (random per group)</option>' + optObj(RHY, A.rhythm, v => v[0]) + '</select></label>' +
    '<label>DYNAMICS<select id="a-dyn">' + optObj(DYNS, A.dyn) + '</select></label>' +
    '<label>REST AFTER GROUP<select id="a-rest">' + optObj(RESTS, A.rest) + '</select></label></div></fieldset>' +
    '<fieldset><legend>3 · PLAYBACK</legend><div class="ctl">' +
    '<label class="tempo"><span class="tl2">TEMPO <b id="a-bpmv">' + A.bpm + '</b> BPM <small id="a-tnote"></small></span><input type="range" id="a-bpm" min="30" max="240" value="' + A.bpm + '"></label>' +
    '<label class="chkl"><input type="checkbox" id="a-link" ' + (A.link ? 'checked' : '') + '><span>LINK TO TOP-BAR TEMPO<small>OFF = alankar has its own tempo. ON = it follows the global tempo (both move together).</small></span></label></div>' +
    '<div class="al-opts">' +
    '<div class="chkl al-beat"><span><b>BEATS</b><small id="a-beatnote"></small></span><button class="btn sm" id="a-metbtn" data-noic>TURN METRO ON</button></div>' +
    '<label class="chkl"><input type="checkbox" id="a-loop" ' + (A.loop ? 'checked' : '') + '><span>LOOP<small>Repeat after the last note until you press STOP.</small></span></label>' +
    '<label>GAP BEFORE NEXT ROUND (LOOP)<select id="a-gap">' + [[0,'No gap (restart at once)'],[0.5,'Half beat'],[1,'1 beat (default)'],[2,'2 beats'],[3,'3 beats'],[4,'4 beats'],[8,'8 beats']].map(g => '<option value="' + g[0] + '"' + (+A.gap === g[0] ? ' selected' : '') + '>' + g[1] + '</option>').join('') + '</select></label>' +
    '<label class="chkl"><input type="checkbox" id="a-auto" ' + (A.auto ? 'checked' : '') + '><span>NEW RANDOM ALANKAR EVERY ROUND<small>Works together with LOOP.</small></span></label>' +
    '<label class="chkl"><input type="checkbox" id="a-hold" ' + (A.hold ? 'checked' : '') + '><span>END ON HELD NOTE<small>Finish with a long Sa to rest on.</small></span></label></div></fieldset></details></div>' +
    '' +
    '';
  const q = id => document.getElementById(id);
  { const g = box.querySelector('.al-groups'); const m = box.querySelector('#a-more'); if (m) m.open = true;
    if (g) ToolSheet.mount(box, g, { title: 'ALANKAR SETTINGS', chips: [
      { t: () => (THAATS[A.thaat] ? THAATS[A.thaat][0].split(' ')[0] : 'Scale'), f: 'a-thaat' },
      { t: () => 'Pattern ' + A.pat, f: 'a-pat' },
      { t: () => A.bpm + ' BPM', f: 'a-bpm' },
      { t: () => ({ asc: 'Up', rev: 'Up reversed', desc: 'Down', both: 'Up + down' }[A.dir] || 'Direction'), f: 'a-dir' },
      { t: () => (A.loop ? 'Loop on' : 'Loop off'), f: 'a-loop' }] }); }
  function fillRange() {
    q('a-lo').innerHTML = rangeOpts(A.lo, -7, 13); q('a-hi').innerHTML = rangeOpts(A.hi, -6, 14);
  }
  function beatNote() {
    const tl = S.cfg.metro.taal && S.cfg.metro.taal !== 'click' && typeof TAALS !== 'undefined' ? TAALS[S.cfg.metro.taal].name : 'CLICK';
    q('a-beatnote').textContent = MT.on ? 'Top-bar METRO is ON (' + tl + ' at ' + (A.link ? S.cfg.metro.bpm : A.bpm) + ' BPM' + (A.link ? '' : ', switched to the alankar tempo while it plays') + '). It restarts in sync with each play.' : 'Top-bar METRO is OFF, so no beats. Turn it on to practise with a click or a tabla taal.';
    q('a-metbtn').textContent = MT.on ? 'TURN METRO OFF' : 'TURN METRO ON'; moreSum();
  }
  function setBtns() { q('a-play').textContent = playing ? '■ STOP' : '▶ PLAY'; beatNote(); }
  function info() {
    { const tn = thaatNote(A.thaat), nm = (THAATS[A.thaat] || THAATS.bilawal)[0].split(' ')[0]; const a = q('a-thn'), b = q('a-thp'); if (a) a.textContent = tn; if (b) b.innerHTML = '<b>' + esc(nm) + '</b> \u00B7 ' + esc(tn); }
    if (!res) { q('a-info').textContent = ''; return; }
    if (res.err) { q('a-info').textContent = '⚠ ' + res.err; return; }
    const sec = res.total * 60 / A.bpm;
    q('a-info').textContent = 'PATTERN ' + A.pat + ' · ' + DIRS[A.dir] + ' · RHYTHM ' + (A.rhythm === 'mix' ? 'MIX' : RHY[A.rhythm][0]) + ' · ' + DYNS[A.dyn] + ' · ' + res.events.length + ' NOTES · ' + res.total.toFixed(1) + ' BEATS · ' + fmt(sec) + ' @ ' + A.bpm + ' BPM';
  }
  function chip(e) { return '<span class="nt" title="Tap to hear this note" data-i="' + e.i + '" style="min-width:' + (30 + e.dur * 28) + 'px"><b>' + esc(e.label) + '</b><i>' + durTxt(e.dur) + '</i><u>' + e.dyn + '</u></span>'; }
  function syncThumb() {
    const nt = q('a-not'), th = q('a-sthumb'); if (!nt || !th) return;
    const ratio = nt.scrollHeight > nt.clientHeight ? nt.clientHeight / nt.scrollHeight : 1;
    const track = nt.parentElement ? nt.parentElement.querySelector('.al-scroll-track') : null;
    if (track) track.style.display = ratio >= 1 ? 'none' : '';
    if (ratio >= 1) return;
    th.style.height = Math.max(28, ratio * (nt.clientHeight - 12)) + 'px';
    th.style.top = (nt.scrollTop / nt.scrollHeight * (nt.clientHeight - 12)) + 'px';
  }
  function gen() {
    res = composeAl(A); info();
    if (res.err) { q('a-not').innerHTML = ''; return false; }
    q('a-not').innerHTML = res.groups.map(g => '<div class="grp">' + g.notes.map(chip).join('') + '</div>').join('') + (res.endEv ? '<div class="grp">' + chip(res.endEv) + '</div>' : '');
    setTimeout(syncThumb, 50); return true;
  }
  { const nt = q('a-not'), th = q('a-sthumb'); if (nt && th) {
    nt.addEventListener('scroll', syncThumb);
    let dy0, st0;
    th.addEventListener('pointerdown', e => { dy0 = e.clientY; st0 = nt.scrollTop; th.setPointerCapture(e.pointerId); e.preventDefault(); });
    th.addEventListener('pointermove', e => { if (dy0 == null) return; const ratio = nt.scrollHeight / nt.clientHeight; nt.scrollTop = st0 + (e.clientY - dy0) * ratio; syncThumb(); });
    th.addEventListener('pointerup', () => { dy0 = null; });
  } }
  function highlight(e) {
    $$('.nt.on', box).forEach(n => n.classList.remove('on'));
    const el = box.querySelector('.nt[data-i="' + e.i + '"]'); if (el) { el.classList.add('on'); const c = q('a-not'); const r = el.getBoundingClientRect(), cr = c.getBoundingClientRect(); if (r.bottom > cr.bottom || r.top < cr.top) el.scrollIntoView({ block: 'nearest' }); }
  }
  function play() {
    if (!alive) return; if (!gen()) return;
    playing = true; setBtns();
    if (A.link) { A.bpm = S.cfg.metro.bpm; q('a-bpm').value = A.bpm; q('a-bpmv').textContent = A.bpm; }
    let t0 = null;
    if (MT.on) { if (!A.link) { if (prevBpm == null) prevBpm = S.cfg.metro.bpm; S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; } t0 = ac().currentTime + 0.15; metStart(t0); }
    plPlay(res.events, A.bpm, {
      click: false, t0: t0, bar: 4, onNote: highlight,
      onEnd: () => {
        $$('.nt.on', box).forEach(n => n.classList.remove('on'));
        if (A.loop && alive && playing) { if (A.auto) randomize(); setTimeout(() => { if (alive && playing) play(); }, Math.max(50, (+A.gap || 0) * 60000 / A.bpm)); } else { playing = false; restoreMet(); setBtns(); }
      }
    });
  }
  let prevBpm = null;
  const restoreMet = () => { if (prevBpm != null) { S.cfg.metro.bpm = prevBpm; const mb = $('#metBpm'); if (mb) mb.value = prevBpm; prevBpm = null; save(); beatNote(); } };
  function stop() { restoreMet(); playing = false; plStop(); $$('.nt.on', box).forEach(n => n.classList.remove('on')); setBtns(); }
  function syncUI() {
    q('a-lockdir').checked = !!A.lockDir; q('a-thaat').value = A.thaat; fillRange(); q('a-pat').value = A.pat; q('a-dir').value = A.dir; if (q('a-groups')) q('a-groups').value = A.groups; q('a-rhythm').value = A.rhythm; q('a-dyn').value = A.dyn; q('a-rest').value = A.rest;
    q('a-bpm').value = A.bpm; q('a-bpmv').textContent = A.bpm; phint(); renderSaved(); moreSum();
  }
  function randomize() {
    A.pat = randPattern(A.patLen); if (!A.lockDir) A.dir = rnd(['asc', 'rev', 'desc', 'both', 'rev']); A.rhythm = rnd(['mix', 'mix'].concat(Object.keys(RHY))); A.dyn = rnd(Object.keys(DYNS)); A.rest = rnd(['0', '0', '0.5', '1']);
    save(); syncUI();
  }
  const savedName = x => x.pat + ' \u00B7 ' + DIRS[x.dir].split(' ')[0] + ' \u00B7 ' + (x.rhythm === 'mix' ? 'MIX' : RHY[x.rhythm][0].split(' ')[0]) + ' \u00B7 ' + x.bpm + ' BPM';
  const savedPrev = x => { try { const r = composeAl(Object.assign({}, A, x, { hold: false })); if (r.err) return r.err; return r.groups.slice(0, 3).map(g => g.notes.map(n => n.label).join(' ')).join('  |  ') + (r.groups.length > 3 ? '  \u2026' : ''); } catch (e) { return ''; } };
  const sameSaved = (x, y) => ['thaat', 'lo', 'hi', 'pat', 'dir', 'rhythm', 'dyn', 'rest'].every(k => String(x[k]) === String(y[k]));
  function renderSaved() {
    const n = A.saved.length; q('a-cnt').textContent = n; q('a-cnt2').textContent = n;
    q('a-saved').innerHTML = n ? A.saved.map((s, i) => '<div class="it' + (sameSaved(s, A) ? ' cur' : '') + '"><div class="it-b"><b>' + esc(savedName(s)) + (sameSaved(s, A) ? ' <span class="tag">LOADED</span>' : '') + '</b><small>' + esc((THAATS[s.thaat] ? THAATS[s.thaat][0] : s.thaat) + ' \u00B7 ' + DYNS[s.dyn]) + '</small><span class="it-n">' + esc(savedPrev(s)) + '</span></div><div class="it-a"><button class="btn sm" data-ld="' + i + '" data-noic>LOAD</button><button class="btn sm hot" data-lp="' + i + '" data-noic>\u25B6 PLAY</button><button class="btn sm" data-rm="' + i + '" data-noic aria-label="Delete this saved alankar">\u2715</button></div></div>').join('') : '<span class="mut">Nothing saved yet. Set up a pattern you like and press \u2606 SAVE THIS.</span>';
  }
  function moreSum() {
    const el = q('a-ms'); if (!el) return;
    el.textContent = (A.rhythm === 'mix' ? 'MIX' : RHY[A.rhythm][0].split(' ')[0]) + ' \u00B7 ' + (DYNS[A.dyn] || '').split(' ')[0] + ' \u00B7 ' + A.bpm + ' BPM' + (A.loop ? ' \u00B7 LOOP' : '') + (MT.on ? ' \u00B7 METRO' : '');
  }
  function phint() {
    const el = q('a-phint'); if (!el) return;
    const o = parsePat(q('a-pat').value);
    if (!o) { el.className = 'al-phint bad'; el.textContent = 'Write at least 2 numbers, like 1 2 3. (1 = the first note, 2 = the next note up, 3 = the one after, -1 = one below the first note)'; return; }
    const r = composeAl(Object.assign({}, A, { pat: q('a-pat').value }));
    el.className = 'al-phint';
    el.textContent = r.err ? '\u26A0 ' + r.err : 'First group: ' + q('a-pat').value.trim().replace(/\s+/g, ' ') + '  =  ' + r.groups[0].notes.map(n => n.label).join(' ') + '   (in ' + (THAATS[A.thaat] ? THAATS[A.thaat][0] : '') + ', starting on ' + r.label(+A.lo) + ')';
  }
  fillRange(); renderSaved(); phint(); moreSum();
  q('a-more').ontoggle = () => { A.more = q('a-more').open; save(); };
  const num = (k, el) => { A[k] = +el.value; save(); };
  box.onchange = e => {
    const t = e.target, id = t.id;
    if (id === 'a-thaat') { A.thaat = t.value; fillRange(); }
    else if (id === 'a-lo') { A.lo = +t.value; if (A.hi <= A.lo) { A.hi = A.lo + 7; } fillRange(); }
    else if (id === 'a-hi') { A.hi = +t.value; if (A.lo >= A.hi) { A.lo = A.hi - 7; } fillRange(); }
    else if (id === 'a-pat') A.pat = t.value;
    else if (id === 'a-plen') A.patLen = +t.value || 0;
    else if (id === 'a-lib') { if (t.value) { A.pat = t.value; q('a-pat').value = t.value; t.value = ''; } }
    else if (id === 'a-dir') A.dir = t.value; else if (id === 'a-rhythm') A.rhythm = t.value; else if (id === 'a-dyn') A.dyn = t.value; else if (id === 'a-rest') A.rest = t.value;
    else if (id === 'a-loop') A.loop = t.checked; else if (id === 'a-gap') A.gap = +t.value; else if (id === 'a-auto') A.auto = t.checked; else if (id === 'a-hold') A.hold = t.checked; else if (id === 'a-groups') { A.groups = +t.value; A.hi = A.lo + A.groups * 7; fillRange(); }
    save(); phint(); renderSaved(); moreSum(); if (playing) info(); else gen();
  };
  q('a-bpm').oninput = e => { num('bpm', e.target); if (A.link) { S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; } else if (MT.on && playing) { S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; } q('a-bpmv').textContent = A.bpm; info(); beatNote(); moreSum(); tnote(); };
  q('a-metbtn').onclick = () => { ac(); if (MT.on) metStop(); else metStart(); beatNote(); };
  const tnote = () => { q('a-tnote').textContent = A.link ? '(linked: same as the top bar)' : '(own tempo, top bar stays ' + S.cfg.metro.bpm + ')'; };
  q('a-link').onchange = e => { A.link = e.target.checked; if (A.link) { A.bpm = S.cfg.metro.bpm; q('a-bpm').value = A.bpm; q('a-bpmv').textContent = A.bpm; toast('Linked: alankar ab top-bar tempo follow karega.'); } else toast('Unlinked: alankar ka apna tempo (' + A.bpm + ').'); save(); tnote(); info(); beatNote(); moreSum(); };
  tnote();
  q('a-lockdir').onchange = e => { A.lockDir = e.target.checked; save(); };
  let _pt = 0;
  q('a-pat').oninput = e => { A.pat = e.target.value; save(); phint(); clearTimeout(_pt); _pt = setTimeout(() => { if (!playing && alive) { gen(); renderSaved(); } }, 300); };
  q('a-rp').onclick = () => { A.pat = randPattern(A.patLen); if (!A.lockDir) A.dir = rnd(['asc', 'rev', 'desc', 'both', 'rev']); q('a-pat').value = A.pat; q('a-dir').value = A.dir; save(); gen(); };
  // SHOW NOTATION button removed; gen() is called on every change
  // press a tile to hear it; keep the button down and slide across tiles to play them one after another (mouse or finger)
  { const nt = q('a-not'); let down = false, last = null, t0 = 0;
    const hit = t => { if (!t || t === last || !res || res.err || playing) return; const ev = res.events[+t.dataset.i]; if (!ev) return; last = t;
      ac(); killVoices(); tone(semiFreq(ev.semi), AC.currentTime + 0.01, down ? 12 : 1.1, 0.26); t0 = performance.now();
      $$('.nt.on', box).forEach(n => n.classList.remove('on')); t.classList.add('on'); if (!down) setTimeout(() => t.classList.remove('on'), 220); };
    nt.addEventListener('pointerdown', e => { const t = e.target.closest('.nt'); if (!t) return; down = true; last = null; e.preventDefault(); try { nt.setPointerCapture(e.pointerId); } catch (x) { /* ignore */ } hit(t); });
    nt.addEventListener('pointermove', e => { if (!down) return; const el = document.elementFromPoint(e.clientX, e.clientY); hit(el && el.closest && el.closest('#a-not .nt')); });
    /* the note rings while the button is held; a quick tap still sounds for a moment */
    const up = () => { if (!down) return; down = false; last = null; const held = performance.now() - t0; setTimeout(() => { if (!down) { killVoices(); $$('.nt.on', box).forEach(n => n.classList.remove('on')); } }, Math.max(0, 450 - held)); };
    nt.addEventListener('pointerup', up); nt.addEventListener('pointercancel', up); nt.addEventListener('lostpointercapture', up);
  }
  q('a-play').onclick = () => { if (playing) { stop(); return; } ac(); play(); };
  q('a-sur').onclick = () => { ac(); randomize(); play(); };
  q('a-save').onclick = () => {
    if (!parsePat(A.pat)) { toast('Pehle valid pattern likho'); return; }
    const x = { thaat: A.thaat, lo: A.lo, hi: A.hi, pat: A.pat, dir: A.dir, rhythm: A.rhythm, dyn: A.dyn, rest: A.rest, bpm: A.bpm };
    if (A.saved.some(y => sameSaved(y, x))) { toast('Ye pehle se saved hai (\u2605 MY SAVED me).'); q('a-sv').open = true; return; }
    A.saved.push(x); save(); renderSaved(); q('a-sv').open = true; toast('SAVED \u2192 \u2605 MY SAVED me mil jayega');
    const sv = q('a-sv'); sv.classList.remove('flash'); void sv.offsetWidth; sv.classList.add('flash');
  };
  q('a-mine').onclick = () => { const d = q('a-sv'); d.open = !d.open; if (d.open) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); };
  q('a-saved').onclick = e => {
    const l = e.target.closest('[data-ld]'), p = e.target.closest('[data-lp]'), r = e.target.closest('[data-rm]');
    const load = i => { if (playing) stop(); const lk = A.link, mo = A.more; Object.assign(A, A.saved[i]); A.link = lk; A.more = mo; if (A.link) { S.cfg.metro.bpm = A.bpm; const mb = $('#metBpm'); if (mb) mb.value = A.bpm; } save(); syncUI(); gen(); };
    if (l) { load(+l.dataset.ld); toast('Loaded. Ab editor me edit ya PLAY kar sakte ho.'); }
    else if (p) { load(+p.dataset.lp); ac(); play(); }
    else if (r) { const i = +r.dataset.rm; uiAsk('Delete this saved alankar?\n' + savedName(A.saved[i]), { ok: 'DELETE', danger: 1 }).then(y => { if (y) { A.saved.splice(i, 1); save(); renderSaved(); } }); }
  };
  gen(); setBtns();
  return () => { alive = false; playing = false; plStop(); restoreMet(); };
};
