'use strict';
/* ============ ZEN MODE ============
   One quiet full-screen page for people who only want to do their riyaz: no tabs, no settings, no menus.
   It drives the SAME engine as START on the Today page (Run*), so minutes, streak, chimes, wake-lock and
   stage "done" ticks all behave exactly as usual. Flow: idle (START) -> one stage at a time with its
   exercises in order -> time-up asks for NEXT -> a short "done" page with an optional note. */
(function () {
  const Z = window.Zen = { open: false, iv: 0, key: '', ended: null, sawRun: false, byZen: false, back: null };
  let root = null;
  const RING = 2 * Math.PI * 46;
  const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const plan = () => S.cfg.routine.filter(r => r.on && r.min > 0);
  const exList = id => (S.ex && S.ex[id] || []).filter(e => e && e.name);

  /* which exercise of the running stage is "now": the stage minutes are shared out by each exercise's own minutes */
  function curEx() {
    const it = Run.list[Run.i]; if (!it) return { list: [], i: 0 };
    const list = exList(it.id); if (!list.length) return { list: [], i: 0 };
    const w = list.map(e => +e.min > 0 ? +e.min : 1), tot = w.reduce((a, b) => a + b, 0);
    const el = Run.planned - Math.max(0, runLeft()) / 1000, f = Run.planned ? Math.min(0.9999, Math.max(0, el / Run.planned)) : 0;
    let acc = 0, i = 0; for (; i < w.length; i++) { acc += w[i] / tot; if (f < acc) break; }
    return { list: list, i: Math.min(i, list.length - 1) };
  }
  const view = () => Run.on ? 'run' : Z.ended ? 'end' : 'idle';

  function saOptions() { const s = document.getElementById('saSel'); return s ? { html: s.innerHTML, val: s.value } : null; }

  function body() {
    const v = view(), p = plan(), tot = p.reduce((a, r) => a + r.min, 0);
    const drone = '<button class="zn-chip' + (DR.on ? ' on' : '') + '" data-z="drone" aria-pressed="' + DR.on + '">' + ic('drone') + '<span>TANPURA</span></button>';
    const close = '<button class="zn-x" data-z="close" aria-label="' + (Run.on ? 'End riyaz' : 'Close zen mode') + '">' + ic('x', 'solo') + '</button>';
    if (v === 'idle') {
      const sa = saOptions(), sl = sessLast();
      return '<div class="zn-top">' + close + '</div><div class="zn-mid">' +
        (tot ? '' : '<div class="zn-kick">NO STAGES ON</div>') +
        '<button class="zn-orb zn-start" data-noic data-z="start"' + (tot ? '' : ' disabled') + ' aria-label="Start riyaz, ' + tot + ' minutes"><span class="zn-orbfill"></span><b>' + ic('play', 'solo') + '</b><small>' + (sl ? 'NEW SESSION' : 'START') + '</small></button>' +
        '<div class="zn-meta">' + (tot ? tot + ' MIN' : 'Switch some stages on in Plan (Today page)') + '</div>' +
        (sl && tot ? '<button class="zn-chip" data-z="cont">' + ic('loop') + '<span>CONTINUE · ' + esc(sessTag(sl)) + '</span></button>' : '') + '</div>' +
        '<div class="zn-bot"><div class="zn-opts">' + drone + (sa ? '<label class="zn-chip zn-sa"><span>SA</span><select id="znSa" aria-label="Sa (base note)">' + sa.html + '</select></label>' : '') + '</div></div>';
    }
    if (v === 'end') {
      const f = Z.ended, mins = Math.round(daySecs(dkey()) / 60);
      return '<div class="zn-top">' + close + '</div><div class="zn-mid">' +
        '<div class="zn-kick">' + (f.done ? 'ALL DONE' : 'STOPPED') + '</div>' +
        '<div class="zn-orb zn-done" aria-hidden="true"><span class="zn-orbfill"></span><b>' + ic('check', 'solo') + '</b></div>' +
        '<div class="zn-meta">' + mins + ' MIN TODAY</div></div>' +
        '<div class="zn-bot"><div class="zn-ctl"><button class="zn-pill" data-z="notes">' + ic('notes') + 'ADD NOTE</button><button class="zn-pill hot" data-z="close">DONE</button></div></div>';
    }
    /* running: stage name, the one thing to do, a small clock, pause / next */
    const it = Run.list[Run.i], st = stageById(it.id), nx = Run.list[Run.i + 1], nxs = nx ? stageById(nx.id).short : '';
    const ce = curEx(), e = ce.list[ce.i];
    const step = e && it.id !== 'sovt' ? '<div class="zn-step" aria-live="polite">' + esc(e.name) + '</div>' : '';
    const orb = '<div class="zn-orb zn-run' + (Run.paused ? ' paused' : '') + (Run.ask ? ' ask' : '') + '"><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="zn-trk" cx="50" cy="50" r="46"/><circle class="zn-prg" id="znPrg" cx="50" cy="50" r="46" stroke-dasharray="' + RING.toFixed(2) + '" stroke-dashoffset="' + RING.toFixed(2) + '"/></svg>' +
      '<span class="zn-orbfill"></span><b id="znT" role="timer">' + (Run.ask ? '✓' : mmss(runLeft() / 1000)) + '</b><small id="znSt">' + (Run.paused && !Run.ask ? 'PAUSED' : '') + '</small></div>';
    const panelHtml = it.id === 'stable' ? '<div class="zn-tool-slot" id="znToolSlot"></div><div class="zn-acts"><button class="zn-chip' + (Z.mt ? ' on' : '') + '" data-z="mic" aria-pressed="' + !!Z.mt + '">' + ic('mic') + '<span>MIC METER</span></button></div>'
      : TOOL_STAGES.indexOf(it.id) >= 0 ? '<div class="zn-tool-slot" id="znToolSlot"></div>' : it.id === 'sovt' ? sovtPanel(e) : it.id === 'song' ? songPanel() : '';
    let ctl;
    if (Run.ask) {
      ctl = '<div class="zn-ctl col"><button class="zn-pill hot big" data-z="next">' + (nx ? esc(nxs) + ' ' + ic('next') : 'FINISH ' + ic('check')) + '</button>' +
        '<button class="zn-chip" data-z="ext2">+2 MIN</button></div>';
    } else {
      ctl = '<div class="zn-ctl"><button class="zn-rb main" data-z="pause" aria-label="' + (Run.paused ? 'Resume' : 'Pause') + '">' + ic(Run.paused ? 'play' : 'pause', 'solo') + '<small>' + (Run.paused ? 'RESUME' : 'PAUSE') + '</small></button>' +
        '<button class="zn-rb" data-z="skip" aria-label="Next stage">' + ic('next', 'solo') + '<small>NEXT</small></button></div>';
    }
    return '<div class="zn-top">' + drone + close + '</div><div class="zn-mid">' +
      '<h2 class="zn-name">' + esc(st.short) + '</h2>' + step + orb + panelHtml + '</div><div class="zn-bot">' + ctl + '</div>';
  }

  /* ---- per-stage panels: a trimmed, working version of each stage's own tool ---- */
  const TOOL_STAGES = ['breath', 'stable', 'alankar', 'ear'];   // these mount the real tool, with its extras hidden by CSS
  const GL = { a: 7, b: 12, c: 4 };
  function sovtPanel(e) {
    if (!e) return '';
    const sec = Math.min(8, +e.sec || 5);
    return '<div class="zn-panel"><div class="zn-step">' + esc(e.name) + '</div><p class="zn-how">' + esc(e.how || e.desc || '') + '</p>' +
      ((e.ref != null || e.glide) ? '<div class="zn-acts">' +
        (e.ref != null ? '<button class="zn-chip" data-z="ref" data-v="' + e.ref + '" data-sec="' + sec + '">' + ic('play') + '<span>PLAY Sa</span></button>' : '') +
        (e.glide ? '<button class="zn-chip" data-z="glide" data-v="' + e.glide + '">' + ic('glide') + '<span>GLIDE GUIDE</span></button>' : '') + '</div>' : '') + '</div>';
  }
  const dayI = p => Math.max(0, Math.min(p.days.length - 1, Math.floor((new Date(dkey() + 'T00:00:00') - new Date(p.id + 'T00:00:00')) / 864e5)));
  function songPanel() {
    const SG = S.song, p = SG && SG.items && SG.items[SG.cur];
    if (!p) return '<div class="zn-panel"><p class="zn-how">No piece yet. Add one in SONG and it will show up here.</p></div>';
    const idx = dayI(p), day = p.days[idx] || { t: '', done: false };
    return '<div class="zn-panel"><div class="zn-step">' + esc(p.title || 'Untitled') + '</div>' +
      '<p class="zn-how">' + esc(day.t || '') + '</p><div class="zn-acts">' +
      '<button class="zn-chip' + (day.done ? ' on' : '') + '" data-z="songdone" aria-pressed="' + !!day.done + '">' + ic('check') + '<span>' + (day.done ? 'DONE TODAY' : 'MARK DAY DONE') + '</span></button></div></div>';
  }
  function unmountTool() {
    if (Z.toolClean) { try { Z.toolClean(); } catch (e) { /* ignore */ } }
    if (Z.earMode && S.ear) { S.ear.mode = Z.earMode; Z.earMode = null; save(); }
    if (Z.toolEl && Z.toolEl.parentNode) Z.toolEl.parentNode.removeChild(Z.toolEl);
    Z.toolEl = null; Z.toolClean = null; Z.toolStage = '';
  }
  function mountTool() {
    const slot = root.querySelector('#znToolSlot');
    if (!slot || !Run.on) { if (Z.toolEl) unmountTool(); return; }
    const id = Run.list[Run.i].id;
    if (Z.toolEl && Z.toolStage === id) { slot.appendChild(Z.toolEl); }
    else {
      unmountTool();
      Z.toolEl = document.createElement('div'); Z.toolEl.className = 'zn-tool zn-t-' + id; Z.toolStage = id;
      slot.appendChild(Z.toolEl);   // attach first: some tools look themselves up by id
      if (id === 'ear' && S.ear) { Z.earMode = S.ear.mode; S.ear.mode = 'find'; }
      Z.pacerOff = false;
      try { Z.toolClean = TOOLS[id](Z.toolEl) || null; } catch (e) { console.error(e); }
      if (id === 'ear') { const fb = Z.toolEl.querySelector('#f-fb'); if (fb) fb.textContent = 'TAP NEXT NOTE'; }
      if (id === 'breath') setTimeout(() => { const g = Z.toolEl && Z.toolEl.querySelector('#bs'); if (g && /START/i.test(g.textContent)) g.click(); }, 150);
    }
    if (id === 'breath') {   // pick the pacer preset that matches the exercise now running
      const ex = curEx(), nm = ex.list[ex.i] ? ex.list[ex.i].name : '', k = ex.i + ':' + Run.i;
      if (Z.lastEx !== k) { Z.lastEx = k; const pr = /anulom/i.test(nm) ? 'Anulom Vilom' : /vocal/i.test(nm) ? 'Vocal breath' : ''; const b = pr && Z.toolEl.querySelector('[data-p="' + pr + '"]'); if (b) b.click(); }
    }
  }

  function keyNow() {
    const v = view(); if (v !== 'run') return v + (DR.on ? 'd' : '');
    const ce = curEx(); return 'run' + Run.i + ':' + ce.i + ':' + (Run.paused ? 'p' : '') + (Run.ask ? 'a' : '') + (DR.on ? 'd' : '') + (Run.planned | 0);
  }
  function draw(force) {
    if (!root) return;
    const k = keyNow();
    if (force || k !== Z.key) {
      Z.key = k; const keep = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.z : '';
      root.querySelector('.zn-in').innerHTML = body();
      root.dataset.v = view(); root.classList.toggle('zn-end', view() === 'end'); root.classList.toggle('zn-paused', !!Run.paused);
      root.classList.toggle('zn-hastool', !!root.querySelector('#znToolSlot,.zn-panel')); root.classList.toggle('zn-showmt', !!Z.mt);
      mountTool();
      const sa = root.querySelector('#znSa'); if (sa) { const o = saOptions(); if (o) sa.value = o.val; }
      if (keep) { const f = root.querySelector('[data-z="' + keep + '"]') || root.querySelector(Run.on ? (Run.ask ? '[data-z="next"]' : '[data-z="pause"]') : Z.ended ? '[data-z="close"].zn-pill' : '[data-z="start"]'); if (f) f.focus({ preventScroll: true }); }
    }
    tick();
  }
  function tick() {
    if (!root) return;
    try { zenSync(); } catch (e) { /* ignore */ }
    if (Run.on) {
      const left = runLeft(), t = root.querySelector('#znT'), pr = root.querySelector('#znPrg');
      if (t && !Run.ask) t.textContent = mmss(Math.ceil(left / 1000));
      if (pr) { const f = Run.planned ? Math.min(1, Math.max(0, 1 - left / (Run.planned * 1000))) : 0; pr.style.strokeDashoffset = (RING * (1 - f)).toFixed(2); }
    }
  }
  function loop() {
    if (Run.on && Z.toolStage === 'breath' && Z.toolEl) {   // the breath pacer follows pause / time-up
      const g = Z.toolEl.querySelector('#bs'); if (g) {
        const running = !/START/i.test(g.textContent), want = !Run.paused && !Run.ask;
        if (!want && running) { g.click(); Z.pacerOff = true; } else if (want && !running && Z.pacerOff) { g.click(); Z.pacerOff = false; }
      }
    }
    if (Run.on && Z.lastStage !== Run.i) { Z.lastStage = Run.i; const lv = root && root.querySelector('#znLive'); if (lv) lv.textContent = 'Stage ' + (Run.i + 1) + ' of ' + Run.list.length + ': ' + stageById(Run.list[Run.i].id).name; }
    if (Run.on) Z.sawRun = true;
    else if (Z.sawRun) {
      Z.sawRun = false; Z.ended = Run.fin || { done: false }; unmountTool();
      if (Z.byZen) { try { droneStop(true); } catch (e) { /* ignore */ } Z.byZen = false; }
    }
    draw(false);
  }

  function build() {
    root = document.createElement('div'); root.id = 'zen'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Zen mode');
    root.innerHTML = '<div class="zn-sr" id="znLive" role="status" aria-live="polite"></div><div class="zn-in"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', onClick);
    root.addEventListener('change', e => { if (e.target.id === 'znSa') { const s = document.getElementById('saSel'); if (s) { s.value = e.target.value; s.dispatchEvent(new Event('change', { bubbles: true })); } } });
  }
  async function onClick(e) {
    const b = e.target.closest('[data-z]'); if (!b) return; const a = b.dataset.z;
    if (a === 'close') { if (Run.on) { const y = await uiAsk('End riyaz now? Your time so far is saved.', { ok: 'END' }); if (y) runStop(); } else Z.hide(); }
    else if (a === 'mic') { Z.mt = !Z.mt; root.classList.toggle('zn-showmt', Z.mt); draw(true); }
    else if (a === 'drone') { if (DR.on) droneStop(); else droneStart(); Z.byZen = false; draw(true); }
    else if (a === 'start') {
      if (!plan().length) return;
      ac(); Z.ended = null;
      if (!DR.on && S.cfg.zenDrone !== false) { try { droneStart(); Z.byZen = true; } catch (x) { /* ignore */ } }
      runStart(); draw(true);
    } else if (a === 'cont') {
      if (!plan().length) return;
      ac(); Z.ended = null;
      if (!DR.on && S.cfg.zenDrone !== false) { try { droneStart(); Z.byZen = true; } catch (x) { /* ignore */ } }
      runStart(true); draw(true);
    } else if (a === 'pause') runPause();
    else if (a === 'skip') { Run.ask = false; runFinish(false); }
    else if (a === 'next') runFinish(true);
    else if (a === 'ext1') runExtend(1); else if (a === 'ext2') runExtend(2); else if (a === 'ext5') runExtend(5);
    else if (a === 'stop') { const y = await uiAsk('End riyaz now? Your time so far is saved.', { ok: 'END' }); if (y) runStop(); }
    else if (a === 'ref') { killVoices(); refTone(+b.dataset.v, +b.dataset.sec || 5); }
    else if (a === 'glide') { killVoices(); const g = GL[b.dataset.v] || 7; glidePath([{ semi: 0 }, { semi: g, sec: 5 }, { semi: 0, sec: 5 }]); }
    else if (a === 'sil') killVoices();
    else if (a === 'songdone') { const SG = S.song, p = SG.items[SG.cur]; if (p) { const i = dayI(p); p.days[i].done = !p.days[i].done; save(); draw(true); } }
    else if (a === 'notes') { if (window.NoteSheet && NoteSheet.end) NoteSheet.end(); }
    draw(false);
  }
  const onKey = e => {
    if (!Z.open) return;
    if (document.getElementById('dlg') || document.querySelector('.dlg-back') || document.querySelector('.sheet-back')) return;
    if (e.key === 'Escape') { e.preventDefault(); if (Run.on) onClick({ target: root.querySelector('[data-z="close"]') || root }); else Z.hide(); }
    else if (e.key === ' ' && Run.on && !Run.ask && !/^(BUTTON|SELECT|INPUT|TEXTAREA)$/.test((e.target.tagName || ''))) { e.preventDefault(); runPause(); draw(false); }
  };

  Z.show = function () {
    if (Z.open) return; if (!root) build();
    if (window.TAB && TAB !== 'today' && typeof setTab === 'function') setTab('today', false);
    try { history.pushState({ zen: 1 }, '', location.href); Z.pushed = true; } catch (e) { Z.pushed = false; }
    Z.open = true; Z.back = document.activeElement; Z.ended = null; Z.sawRun = !!Run.on; Z.key = '';
    document.body.classList.add('zen-on');
    try { Z.theme = S.cfg.theme; applyTheme(resolveTheme('studio', 'gold', 'dark')); } catch (e) { /* ignore */ }   // zen always looks the same, whatever theme the app uses
    ['dock', 'tabs', 'main'].forEach(id => { const n = document.getElementById(id); if (n) n.inert = true; });
    root.hidden = false; draw(true);
    const f = root.querySelector('[data-z="start"],[data-z="pause"],[data-z="next"]'); if (f) f.focus({ preventScroll: true });
    Z.iv = setInterval(loop, 250);
  };
  Z.hide = function () {
    if (!Z.open) return; Z.open = false; clearInterval(Z.iv); Z.lastStage = -1;
    if (Z.pushed) { Z.pushed = false; try { history.back(); } catch (e) { /* ignore */ } } unmountTool(); try { killVoices(); } catch (e) { /* ignore */ }
    document.body.classList.remove('zen-on');
    try { if (Z.theme) applyTheme(Z.theme); Z.theme = null; } catch (e) { /* ignore */ }
    ['dock', 'tabs', 'main'].forEach(id => { const n = document.getElementById(id); if (n) n.inert = false; });
    if (root) root.hidden = true;
    try { if (Z.back && Z.back.focus) Z.back.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    if (window.TAB === 'today' && typeof setTab === 'function') setTab('today', false);
    if (typeof drawRunbar === 'function') drawRunbar();
  };
  window.addEventListener('popstate', () => { if (Z.open) { Z.pushed = false; Z.hide(); } });
  document.addEventListener('keydown', onKey);
  document.addEventListener('keydown', e => { if (root && e.key !== 'Escape') root.classList.add('zn-kb'); }, true);
  document.addEventListener('pointerdown', () => { if (root) root.classList.remove('zn-kb'); }, true);

  /* entry points: the ZEN button on Today, and "Start in zen mode" in Settings > LOOK */
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#zenBtn'); if (b) { e.preventDefault(); Z.show(); } });
  window.addEventListener('load', () => { setTimeout(() => { try { if (S.cfg.zenHome && !Z.open) Z.show(); } catch (e) { /* ignore */ } }, 400); });
})();
