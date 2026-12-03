'use strict';
/* ============ 5 · EAR TRAINING ============ */
TOOLS.ear = box => {
  const E = S.ear;
  const st = { cur: null, oct: 0, locked: false, last: -1, streak: 0, phrase: [], ans: [], done: false, tgt: null, rs: null };
  let alive = true, meterClean = null; const timers = [];
  const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };
  const LEVELS = [['1 · STABLE (Sa Ga Pa)', [0, 4, 7]], ['2 · + RE MA', [0, 2, 4, 5, 7]], ['3 · ALL 7', [0, 2, 4, 5, 7, 9, 11]], ['4 · ALL 12', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]]];
  const MODES = [['find', 'FIND THE SUR'], ['phrase', 'FAST PHRASE'], ['resolve', 'RESOLVE DRILL'], ['sing', 'SING THE SUR']];
  const GROUPS = [['STABLE', ['stable', 'restful']], ['PULLING', ['pull']], ['KOMAL / TIVRA', ['komal', 'tivra']]];
  box.innerHTML = '<div class="row" id="e-modes"></div><div class="row"><b>LEVEL</b><span id="e-lv"></span></div><div class="chips" id="e-set"></div>' +
    '<p class="mut">Keep the TANPURA on from the top bar. Only the swaras that are ON in the chips appear in questions (click to toggle). Lowercase = komal (re ga dha ni), MA = tivra.</p><div id="e-body"></div><div id="e-stats"></div>';
  const body = $('#e-body', box);
  const sorted = () => E.set.slice().sort((a, b) => a - b);
  const ansChips = () => GROUPS.map(g => {
    const items = sorted().filter(s => g[1].indexOf(SW[s].k) >= 0); if (!items.length) return '';
    return '<div class="chipgrp" style="margin:6px 0"><span>' + g[0] + '</span>' + items.map(s => '<button class="chip" data-a="' + s + '">' + SW[s].n + '</button>').join('') + '</div>';
  }).join('');
  const stat = s => E.stats[s] || (E.stats[s] = { c: 0, t: 0 });

  function drawTop() {
    $('#e-modes', box).innerHTML = MODES.map(m => '<button class="btn ' + (E.mode === m[0] ? 'on' : '') + '" data-mode="' + m[0] + '">' + m[1] + '</button>').join('');
    $('#e-lv', box).innerHTML = LEVELS.map((l, i) => '<button class="btn sm" data-lv="' + i + '">' + l[0] + '</button>').join(' ');
    $('#e-set', box).innerHTML = SW.map(w => '<button class="chip ' + (E.set.indexOf(w.s) >= 0 ? 'sel' : 'off') + '" data-s="' + w.s + '">' + w.n + '</button>').join('');
  }
  function drawStats() {
    const rows = sorted().map(s => { const x = E.stats[s] || { c: 0, t: 0 }; const p = x.t ? Math.round(x.c / x.t * 100) : 0; return '<div class="sbar"><b>' + SW[s].n + '</b><div class="tr"><i style="width:' + p + '%"></i></div><span>' + x.c + '/' + x.t + ' · ' + (x.t ? p + '%' : '--') + '</span></div>'; }).join('');
    $('#e-stats', box).innerHTML = '<hr><h4>ACCURACY PER SWARA</h4>' + rows + '<div class="row"><span class="tag">STREAK ' + st.streak + '</span><span class="tag">SING THE SUR ' + E.sing.c + '/' + E.sing.t + '</span><button class="btn sm" id="e-reset">RESET STATS</button></div>';
  }
  function setMode(m) {
    E.mode = m; save(); plStop();
    if (meterClean) { meterClean(); meterClean = null; }
    st.cur = null; st.locked = false; st.phrase = []; st.ans = []; st.done = false;
    drawTop(); ({ find: bodyFind, phrase: bodyPhrase, resolve: bodyResolve, sing: bodySing }[m])();
  }
  $('#e-modes', box).onclick = e => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); };
  $('#e-lv', box).onclick = e => { const b = e.target.closest('[data-lv]'); if (!b) return; E.set = LEVELS[+b.dataset.lv][1].slice(); save(); drawTop(); drawStats(); setMode(E.mode); };
  $('#e-set', box).onclick = e => {
    const b = e.target.closest('[data-s]'); if (!b) return; const s = +b.dataset.s, i = E.set.indexOf(s);
    if (i >= 0) { if (E.set.length <= 1) { toast('Kam se kam ek swara chahiye'); return; } E.set.splice(i, 1); } else E.set.push(s);
    save(); drawTop(); drawStats(); if (E.mode === 'find' || E.mode === 'phrase') { const keep = E.mode; setMode(keep); }
  };
  $('#e-stats', box).onclick = e => { if (e.target.id === 'e-reset') uiAsk('Reset all ear-training stats?', { ok: 'RESET', danger: 1 }).then(y => { if (y) { E.stats = {}; E.sing = { c: 0, t: 0 }; E.hist = []; st.streak = 0; save(); drawStats(); } }); };

  /* ---- FIND THE SUR ---- */
  function bodyFind() {
    body.innerHTML = '<div class="row"><button class="btn hot" id="f-next">▶ NEXT NOTE</button><button class="btn" id="f-rep">↻ REPEAT</button><button class="btn" id="f-sa">PLAY Sa</button>' +
      '<label><input type="checkbox" id="f-auto" ' + (E.auto ? 'checked' : '') + '> AUTO-NEXT (when correct)</label><label><input type="checkbox" id="f-oct" ' + (E.octave ? 'checked' : '') + '> RANDOM OCTAVE</label></div>' +
      '<div id="f-fb" class="fb q">"NEXT NOTE" DABAO. FIR FEEL KARO: STABLE YA PULLING?</div><div id="f-ans">' + ansChips() + '</div>';
    body.onclick = e => {
      const id = e.target.id, a = e.target.closest('[data-a]');
      if (a) answer(+a.dataset.a); else if (id === 'f-next') newNote(); else if (id === 'f-rep') playCur(); else if (id === 'f-sa') { plStop(); refTone(0, 2); }
    };
    body.onchange = e => { if (e.target.id === 'f-auto') E.auto = e.target.checked; if (e.target.id === 'f-oct') E.octave = e.target.checked; save(); };
    drawStats();
  }
  function playCur() { if (st.cur == null) return; plStop(); refTone(st.cur + st.oct, 1.6); }
  function newNote() {
    ac(); const set = E.set; let s, g = 0;
    do { s = rnd(set); } while (set.length > 1 && s === st.last && g++ < 30);
    st.last = s; st.cur = s; st.oct = E.octave ? rnd([-12, 0, 0, 12]) : 0; st.locked = false;
    const fb = $('#f-fb', body); fb.className = 'fb q'; fb.textContent = 'KAUNSA SWAR?'; playCur();
  }
  function answer(a) {
    if (st.cur == null || st.locked) return; st.locked = true;
    const ok = a === st.cur, sw = SW[st.cur], x = stat(st.cur), fb = $('#f-fb', body); x.t++; if (ok) x.c++;
    if (ok) { st.streak++; fb.className = 'fb ok'; fb.innerHTML = '✔ ' + sw.n + '<small>' + esc(sw.feel) + '</small>'; if (E.auto) later(newNote, 1400); }
    else {
      st.streak = 0; fb.className = 'fb bad';
      fb.innerHTML = '✘ ' + SW[a].n + ' nahi, ' + sw.n + ' tha<small>' + esc(sw.feel) + (TEND[st.cur] ? ' · ' + TEND[st.cur].txt : '') + '<br>Pehle sahi note, phir tumhara jawab sunao...</small>';
      plPlay([{ semi: st.cur + st.oct, beat: 0, dur: 1, amp: 0.22 }, { semi: a + st.oct, beat: 1.3, dur: 1, amp: 0.22 }], 60);
    }
    save(); drawStats();
  }

  /* ---- FAST PHRASE ---- */
  function bodyPhrase() {
    body.innerHTML = '<div class="row"><label>LENGTH <select id="p-len">' + [3, 4, 5, 6].map(n => '<option ' + (E.len === n ? 'selected' : '') + '>' + n + '</option>').join('') + '</select></label>' +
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
      if (id === 'p-len') E.len = +e.target.value; else if (id === 'p-ad') E.adapt = e.target.checked; else if (id === 'p-sa') E.startSa = e.target.checked;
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
  function playPhrase(mul) { if (!st.phrase.length) return; plPlay(st.phrase.map((s, i) => ({ semi: s, beat: i, dur: 1, amp: 0.22 })), 60000 / (E.ms / mul), {}); }
  function newPhrase() {
    ac(); const set = E.set; st.phrase = [];
    for (let i = 0; i < E.len; i++) {
      let s, g = 0;
      if (i === 0 && E.startSa && set.indexOf(0) >= 0) s = 0;
      else do { s = rnd(set); } while (set.length > 1 && s === st.phrase[i - 1] && g++ < 30);
      st.phrase.push(s);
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
    st.phrase.forEach((s, i) => { const x = stat(s); x.t++; if (st.ans[i] === s) { x.c++; ok++; } });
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
    body.innerHTML = '<p>An unstable swara does not rest; it wants to "fall" onto a stable swara. <b>Sing first, then identify by ear only.</b></p>' +
      Object.keys(TEND).map(s => '<div class="row"><b class="big" style="min-width:170px">' + TEND[s].txt + '</b><button class="btn" data-rs="' + s + '" data-m="pull">' + SW[s].n + ' ALONE</button><button class="btn" data-rs="' + s + '" data-m="res">' + swName(TEND[s].to) + ' ALONE</button><button class="btn hot" data-rs="' + s + '" data-m="both">▶ BOTH</button></div>').join('') +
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
      '<div class="tgt" id="s-tgt">?</div><div id="s-fb" class="fb q">NEW TARGET → BINA SUNEY GAO → (MIC ON) → CHECK → REVEAL.</div><div id="s-m"></div>';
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
        E.sing.t++; const ok = Math.abs(d) <= 0.3; if (ok) E.sing.c++; save(); drawStats();
        fb.className = 'fb ' + (ok ? 'ok' : 'bad');
        fb.innerHTML = ok ? '✔ SAHI ' + SW[st.tgt].n + '<small>Sirf ' + Math.abs(d * 100).toFixed(0) + ' cents door.</small>' : '✘ TUM ' + swName(Math.round(med)) + ' KE PAAS GAYE<small>Target ' + SW[st.tgt].n + ' tha. ' + Math.abs(d).toFixed(2) + ' semitone ' + (d > 0 ? 'UPAR' : 'NEECHE') + '. REVEAL se suno aur dobara try karo.</small>';
      }
    };
    body.onchange = null;
    drawStats();
  }

  drawTop(); setMode(E.mode in { find: 1, phrase: 1, resolve: 1, sing: 1 } ? E.mode : 'find');
  return () => { alive = false; timers.forEach(clearTimeout); plStop(); if (meterClean) meterClean(); };
};
