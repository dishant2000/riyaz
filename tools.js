'use strict';
/* SOVT exercise name → ANATOMY practice id (works for renamed/custom ones too) */
function sovtAnat(n) { n = String(n || '').toLowerCase(); return /straw/.test(n) ? 'straw' : /lip trill/.test(n) ? 'liptrill' : /tongue trill|rolled r/.test(n) ? 'ttrill' : /hum/.test(n) ? 'hum' : /fricative|v \/ z|vvv|zzz/.test(n) ? 'vz' : ''; }
/* ============ shared widgets: pitch meter, recorder, checklist ============ */
function makeMeter(box, opts) {
  opts = opts || {};
  let tOpts = '<option value="auto">AUTO (nearest note)</option><option value="-12">Sa (mandra)</option><option value="-5">Pa (mandra)</option>';
  for (let s = 0; s < 12; s++) tOpts += '<option value="' + s + '">' + SW[s].n + (s === 0 ? ' (madhya)' : '') + '</option>';
  tOpts += '<option value="12">Sa\' (taar)</option>';
  box.innerHTML =
    '<div class="meter"><div class="row"><button class="btn hot" id="mBtn">🎤 START MIC</button>' +
    (opts.noTarget ? '' : '<label><b>TARGET</b> <select id="mT">' + tOpts + '</select></label>') +
    '</div><p class="hp-hint" id="mHp" hidden><span class="warn">🎧 Tanpura is playing: use headphones so it does not leak into the mic</span></p>' +
    '<div class="mread"><div id="mN" class="mnote">--</div><div><div id="mHz" class="big">-- HZ</div><div id="mC" class="big">-- ¢</div></div></div>' +
    '<div class="mlev" title="Mic input level"><i id="mLev"></i></div>' +
    '<div class="mbar"><i class="band"></i><i class="mid"></i><b id="mNeedle"></b></div><div class="mscale" aria-hidden="true"><span>\u2212100\u00A2 flat</span><span>0</span><span>sharp +100\u00A2</span></div>' +
    '<canvas class="trace" id="mCv" width="900" height="480"></canvas>' +
    '<div class="row mstats"><div class="mstat"><small>ON TARGET</small><b id="mS1">--%</b></div><div class="mstat"><small>WOBBLE</small><b id="mS2">--</b></div><div class="mstat"><small>BEST HOLD</small><b id="mS3">0.0s</b></div></div></div>';
  const sel = $('#mT', box), btn = $('#mBtn', box), cv = $('#mCv', box), g = cv.getContext('2d');
  if (sel) sel.value = opts.target != null ? String(opts.target) : '0';
  { const hp = $('#mHp', box), upd = () => { if (!hp.isConnected) { clearInterval(hi); return; } const need = !!(Mic.on && typeof DR !== 'undefined' && DR.on); if (hp.hidden === need) hp.hidden = !need; }, hi = setInterval(upd, 500); upd(); }
  const hist = []; let hs = 0, lastV = 0, best = 0, autoT = null, quietSince = 0;
  const WIN = 8000;
  /* the trace is a small staff of swaras: one line per note around the target, the line you sing shows where you really are */
  let tgtNow = 0;
  function draw(now) {
    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ink').trim() || '#000', paper = cs.getPropertyValue('--paper').trim() || '#fff', hot = cs.getPropertyValue('--hot').trim() || '#f0a', mut = cs.getPropertyValue('--mut').trim() || '#888';
    const dpr = Math.min(3, window.devicePixelRatio || 1), cw = Math.max(200, cv.clientWidth || 600), ch = Math.max(120, cv.clientHeight || 200);
    if (cv.width !== Math.round(cw * dpr) || cv.height !== Math.round(ch * dpr)) { cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const W = cw, H = ch, L = 42;
    const pts = hist.filter(h => h.st != null), sts = pts.map(h => h.st);
    /* view: target ±5 semitones, widened to keep the sung line in sight */
    let lo = tgtNow - 5, hi = tgtNow + 5;
    if (sts.length) { lo = Math.min(lo, Math.floor(Math.min(...sts)) - 1); hi = Math.max(hi, Math.ceil(Math.max(...sts)) + 1); }
    if (hi - lo > 14) { const mid = sts.length ? sts[sts.length - 1] : tgtNow; lo = Math.round(mid) - 7; hi = lo + 14; }
    const y = st => H - 8 - (st - lo) / (hi - lo) * (H - 16);
    g.fillStyle = paper; g.fillRect(0, 0, W, H);
    g.textBaseline = 'middle'; g.textAlign = 'right';
    for (let s2 = Math.ceil(lo); s2 <= Math.floor(hi); s2++) {
      const isT = s2 === tgtNow, isSa = ((s2 % 12) + 12) % 12 === 0, isPa = ((s2 % 12) + 12) % 12 === 7, yy = y(s2);
      if (isT) { g.fillStyle = 'rgba(0,200,100,.22)'; g.fillRect(L, y(s2 + .25), W - L, y(s2 - .25) - y(s2 + .25)); }
      g.strokeStyle = isT ? ink : mut; g.globalAlpha = isT ? .55 : (isSa || isPa ? .3 : .12); g.lineWidth = 1;
      g.beginPath(); g.moveTo(L, yy); g.lineTo(W, yy); g.stroke(); g.globalAlpha = 1;
      const pc = ((s2 % 12) + 12) % 12, shuddh = [0, 2, 4, 5, 7, 9, 11].includes(pc);
      if (shuddh || isT) { const nm = swName(s2); g.font = (isT ? '700 ' : '500 ') + '11px system-ui,sans-serif'; g.fillStyle = isT ? ink : mut; g.globalAlpha = isT ? 1 : .75; g.fillText(nm, L - 10, yy); g.globalAlpha = 1; }
    }
    g.lineWidth = 2.5; g.lineCap = 'round'; g.lineJoin = 'round'; let prev = null;
    hist.forEach(h => {
      if (h.st == null) { prev = null; return; }
      const x = L + (W - L) - (now - h.t) / WIN * (W - L), yy = y(h.st);
      if (prev) { g.strokeStyle = Math.abs(h.dev) <= 25 ? '#1fbf6a' : hot; g.beginPath(); g.moveTo(prev[0], prev[1]); g.lineTo(x, yy); g.stroke(); }
      prev = [x, yy];
    });
    const last = hist.length ? hist[hist.length - 1] : null;
    if (last && last.st != null && now - last.t < 300) { const yy = y(last.st); g.fillStyle = Math.abs(last.dev) <= 25 ? '#1fbf6a' : hot; g.beginPath(); g.arc(W - 6, yy, 4.5, 0, Math.PI * 2); g.fill(); }
  }
  function onPitch(st, f, now) {
    let dev = null;
    if (st != null) {
      let tgt; if (!sel || sel.value === 'auto') { if (autoT == null || Math.abs(st - autoT) > 0.7) autoT = Math.round(st); tgt = autoT; } else tgt = +sel.value; tgtNow = tgt;
      dev = (st - tgt) * 100; dev = ((dev + 600) % 1200 + 1200) % 1200 - 600;
      $('#mN', box).textContent = swName(Math.round(st));
      $('#mHz', box).textContent = f.toFixed(1) + ' HZ';
      $('#mC', box).textContent = (dev >= 0 ? '+' : '') + dev.toFixed(0) + ' ¢';
      $('#mNeedle', box).style.left = (50 + clamp(dev, -100, 100) / 2) + '%';
      lastV = now;
      if (Math.abs(dev) <= 25) { if (!hs) hs = now; best = Math.max(best, (now - hs) / 1000); } else hs = 0;
    } else {
      if (now - lastV > 250) { $('#mN', box).textContent = '--'; hs = 0; autoT = null; }
    }
    { const lv = Mic.level || 0, bar = $('#mLev', box); if (bar) bar.style.width = clamp(Math.sqrt(lv) * 220, 0, 100) + '%';
      if (st == null && lv < 0.005) { if (!quietSince) quietSince = now; if (now - quietSince > 2000) $('#mHz', box).textContent = 'TOO QUIET'; } else quietSince = 0; }
    hist.push({ t: now, dev: dev, st: st }); while (hist.length && now - hist[0].t > WIN) hist.shift();
    const v = hist.filter(h => h.dev != null && now - h.t < 3000);
    if (v.length > 8) {
      const on = v.filter(h => Math.abs(h.dev) <= 25).length / v.length * 100;
      const mean = v.reduce((a, h) => a + h.dev, 0) / v.length;
      const sd = Math.sqrt(v.reduce((a, h) => a + (h.dev - mean) * (h.dev - mean), 0) / v.length);
      $('#mS1', box).textContent = on.toFixed(0) + '%';
      $('#mS2', box).textContent = '\u00B1' + sd.toFixed(0) + ' \u00A2';
    }
    $('#mS3', box).textContent = best.toFixed(1) + 's';
    draw(now);
  }
  if (sel) sel.addEventListener('change', () => { if (sel.value !== 'auto') tgtNow = +sel.value; draw(performance.now()); });
  if (sel && sel.value !== 'auto') tgtNow = +sel.value;
  const redraw = () => draw(performance.now());
  window.addEventListener('themechange', redraw);
  Mic.subs.add(onPitch); draw(performance.now());
  btn.onclick = async () => {
    if (Mic.on) { micOff(); btn.textContent = '🎤 START MIC'; btn.classList.add('hot'); }
    else if (await micOn()) { btn.textContent = '■ STOP MIC'; btn.classList.remove('hot'); }
  };
  if (Mic.on) { btn.textContent = '■ STOP MIC'; btn.classList.remove('hot'); }
  return () => { Mic.subs.delete(onPitch); window.removeEventListener('themechange', redraw); micOff(); };
}

/* themed audio player for one recording (replaces the browser's grey native control) */
function takePlayer(url, nm) {
  const w = document.createElement('div'); w.className = 'take';
  w.innerHTML = '<audio preload="metadata" src="' + url + '"></audio><button class="btn sm tk-play" data-noic aria-label="Play">\u25B6</button><span class="tk-t">0:00</span>' +
    '<input class="tk-seek" type="range" min="0" max="1000" value="0" aria-label="Seek"><span class="tk-d">0:00</span><a class="btn sm" download="' + nm + '" href="' + url + '">DOWNLOAD</a>';
  const au = w.querySelector('audio'), pl = w.querySelector('.tk-play'), sk = w.querySelector('.tk-seek'), tt = w.querySelector('.tk-t'), td = w.querySelector('.tk-d');
  const f = s => { s = Math.max(0, s || 0); return Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0'); };
  let dur = 0, seeking = false;
  const setDur = () => { if (isFinite(au.duration) && au.duration > 0) { dur = au.duration; td.textContent = f(dur); } };
  au.addEventListener('loadedmetadata', setDur); au.addEventListener('durationchange', setDur);
  /* webm from MediaRecorder reports Infinity until it is forced to the end once */
  au.addEventListener('loadedmetadata', () => { if (!isFinite(au.duration)) { au.currentTime = 1e9; au.addEventListener('timeupdate', function fix() { au.removeEventListener('timeupdate', fix); au.currentTime = 0; setDur(); }); } });
  au.addEventListener('timeupdate', () => { if (!seeking) { tt.textContent = f(au.currentTime); sk.value = dur ? Math.round(au.currentTime / dur * 1000) : 0; } w.style.setProperty('--p', (dur ? au.currentTime / dur * 100 : 0) + '%'); });
  au.addEventListener('ended', () => { pl.textContent = '\u25B6'; w.classList.remove('on'); sk.value = 0; tt.textContent = '0:00'; });
  au.addEventListener('pause', () => { pl.textContent = '\u25B6'; w.classList.remove('on'); });
  au.addEventListener('play', () => { pl.textContent = '\u275A\u275A'; w.classList.add('on'); document.querySelectorAll('.take audio').forEach(o => { if (o !== au) o.pause(); }); });
  pl.onclick = () => { if (au.paused) au.play(); else au.pause(); };
  sk.oninput = () => { seeking = true; if (dur) { au.currentTime = sk.value / 1000 * dur; tt.textContent = f(au.currentTime); } w.style.setProperty('--p', (sk.value / 10) + '%'); };
  sk.onchange = () => { seeking = false; };
  return w;
}

function recorderWidget(box) {
  box.innerHTML = '<div class="row"><button class="btn hot" data-r="rec">● REC</button><button class="btn" data-r="stop" disabled>■ STOP</button><span class="tag" data-r="t">00:00</span></div>' +
    '<div data-r="list"></div>';
  let mr = null, stream = null, chunks = [], t0 = 0, iv = 0;
  const q = k => box.querySelector('[data-r="' + k + '"]');
  async function start() {
    try { stream = await micStream(); } catch (e) { toast(e && e.name === 'NotAllowedError' ? 'MIC BLOCKED: browser ke address bar me mic allow karo.' : 'MIC NAHI MILA: ' + ((e && e.message) || e)); return; }
    chunks = []; mr = new MediaRecorder(stream);
    mr.ondataavailable = e => chunks.push(e.data);
    mr.onstop = () => {
      const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }), url = URL.createObjectURL(blob);
      const nm = 'riyaz-' + dkey() + '-' + new Date().toTimeString().slice(0, 8).replace(/:/g, '') + '.webm';
      q('list').insertAdjacentElement('afterbegin', takePlayer(url, nm));
      stream.getTracks().forEach(t => t.stop()); stream = null;
    };
    mr.start(); t0 = Date.now(); q('rec').disabled = true; q('stop').disabled = false;
    iv = setInterval(() => { q('t').textContent = fmt((Date.now() - t0) / 1000); }, 250);
  }
  function stop() { clearInterval(iv); if (mr && mr.state !== 'inactive') mr.stop(); q('rec').disabled = false; q('stop').disabled = true; }
  box.onclick = e => { const b = e.target.closest('[data-r]'); if (!b) return; if (b.dataset.r === 'rec') start(); else if (b.dataset.r === 'stop') stop(); };
  return () => { clearInterval(iv); try { if (mr && mr.state !== 'inactive') mr.stop(); } catch (e) { /* ignore */ } if (stream) stream.getTracks().forEach(t => t.stop()); };
}

function chkList(box, key, items) {
  const d = D(); const st = d.chk[key] || (d.chk[key] = {});
  box.innerHTML = '<ul class="chk">' + items.map((t, i) => '<li><label><input type="checkbox" data-c="' + i + '" ' + (st[i] ? 'checked' : '') + '><span>' + esc(t) + '</span></label></li>').join('') + '</ul>';
  box.onchange = e => { const c = e.target.closest('[data-c]'); if (!c) return; st[c.dataset.c] = c.checked; save(); };
}

/* ============ 1 · BREATH ============ */
TOOLS.breath = box => {
  const P = { 'Anulom Vilom': [4, 4, 4, 0], 'Vocal breath': [4, 0, 12, 0], 'Long exhale (S/F hiss)': [4, 0, 20, 0], 'Box 4-4-4-4': [4, 4, 4, 4], 'Pulse 1/sec': [0.5, 0, 0.5, 0] };
  box.innerHTML =
    '<h4>BREATH PACER</h4><div class="pacer" id="pcr"><div class="ptxt"><span class="pphase" id="pp">Ready</span><b class="pnum" id="pn"></b></div><div class="pbar"><i class="pfill2"></i></div><span id="pf" hidden></span></div>' +
    '<label class="fld" style="margin:8px 0 6px">EXERCISE <select id="bpre"><option value="">Custom (edit timings below)</option>' + Object.keys(P).map(k => '<option value="' + esc(k) + '">' + esc(k) + ' \u00B7 ' + P[k].join('-') + 's</option>').join('') + '</select></label>' +
    '<div class="num4"><label>IN <input id="bi" type="number" step="0.5" min="0" value="4"></label><label>HOLD <input id="bh" type="number" step="0.5" min="0" value="0"></label><label>OUT <input id="bo" type="number" step="0.5" min="0" value="8"></label><label>HOLD <input id="bh2" type="number" step="0.5" min="0" value="0"></label></div>' +
    '<div class="row">' +
    '<label><input type="checkbox" id="bc" checked> CUE BEEP</label><label><input type="checkbox" id="bv" ' + (S.cfg.breathVoice === false ? '' : 'checked') + '> VOICE</label><select class="vcSel" id="bvs" aria-label="Voice"></select></div>' +
    '<div class="row"><button class="btn hot" id="bs">START ▶</button><button class="btn" id="bre" hidden title="Restart the pacer with the new timings">\u21BB APPLY</button><span class="tag" id="bcnt">CYCLES 0</span></div><hr>' +
    '<h4>ONE-BREATH CHALLENGE</h4><p class="mut">Whole cycle, one breath.</p>' +
    '<div class="bigtime" id="sw">0.0s</div><div class="row"><button class="btn hot" id="ss">START ▶</button><button class="btn" id="srst" data-noic title="Reset the timer to zero" aria-label="Reset timer">\u21BA RESET</button><span class="tag" id="sbest" role="button" tabindex="0" title="Tap to clear your best">BEST ' + (S.best.breath || 0).toFixed(1) + 's</span><span class="tag" id="slast">LAST --</span></div>';
  const preSel = $('#bpre', box);
  preSel.onchange = () => { const v = P[preSel.value]; if (!v) return; $('#bi', box).value = v[0]; $('#bh', box).value = v[1]; $('#bo', box).value = v[2]; $('#bh2', box).value = v[3]; if (run) { stopP(); startP(); } };
  let run = null, swT = 0, swIv = 0;
  /* soft spoken cue for every phase, so you can read the tips while breathing */
  const bSay = nm => {
    VoiceClips.play({ INHALE: 'in', HOLD: 'hold', EXHALE: 'out' }[nm] || 'hold').then(ok => { if (!ok && !bSay.warned) { bSay.warned = 1; toast('Voice clips could not load'); } });
  };
  const bSayTTS = nm => {
    try {
      const ss = window.speechSynthesis; if (!ss) return;
      const vs = ss.getVoices() || [], lg = v => (v.lang || '').replace('_', '-'), want = (S.ear && S.ear.pocket && S.ear.pocket.voice) || '';
      const pv = vs.find(v => v.name === want) || vs.find(v => /^hi/i.test(lg(v))) || vs.find(v => /^en-IN/i.test(lg(v))) || vs.find(v => /^en/i.test(lg(v))) || null, hi = !!(pv && /^hi/i.test(lg(pv)));
      const W = hi ? { INHALE: '\u0938\u093E\u0902\u0938 \u0932\u094B', HOLD: '\u0930\u094B\u0915\u094B', EXHALE: '\u0938\u093E\u0902\u0938 \u091B\u094B\u0921\u093C\u094B' } : { INHALE: 'Breathe in', HOLD: 'Hold', EXHALE: 'Breathe out' };
      const u = new SpeechSynthesisUtterance(W[nm] || nm); if (pv) { u.voice = pv; u.lang = lg(pv); }
      u.rate = 0.8; u.volume = 0.7; u.pitch = 0.95; ss.cancel(); ss.speak(u);
    } catch (e) { /* ignore */ }
  };
  VoiceClips.bind($('#bvs', box));
  $('#bv', box).onchange = e => { S.cfg.breathVoice = e.target.checked; save(); if (!e.target.checked) { try { speechSynthesis.cancel(); } catch (x) { /* ignore */ } } };
  function stopP() { try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignore */ } if (run) cancelAnimationFrame(run.raf); run = null; $('#bs', box).textContent = 'START ▶'; $('#bre', box).hidden = true; $('#bre', box).classList.remove('hot'); $('#pcr', box).style.setProperty('--lvl', 0); $('#pp', box).textContent = 'Ready'; $('#pn', box).textContent = ''; }
  function startP() {
    const raw = [['INHALE', +$('#bi', box).value], ['HOLD', +$('#bh', box).value], ['EXHALE', +$('#bo', box).value], ['HOLD', +$('#bh2', box).value]].filter(x => x[1] > 0);
    if (!raw.length) { toast('Timings daalo'); return; }
    ac();
    /* every IN / OUT starts with a 2 s spoken cue (the voice needs a moment to be heard), THEN the counter runs: counts UP while breathing in, DOWN while breathing out */
    const voice = () => $('#bv', box).checked, LEAD_S = 1;
    const seq = raw.map(x => ({ nm: x[0], len: x[1], lead: voice() && x[0] !== 'HOLD' && x[1] >= 1 ? LEAD_S : 0 }));
    const cyc = seq.reduce((a, x) => a + x.lead + x.len, 0);
    run = { t0: performance.now(), seq: seq, cyc: cyc, last: -1, raf: 0 }; $('#bs', box).textContent = 'STOP ■'; $('#bre', box).hidden = false; $('#bre', box).classList.remove('hot');
    const frame = now => {
      if (!run) return;
      const t = (now - run.t0) / 1000, k = Math.floor(t / run.cyc); let r = t - k * run.cyc, i = 0;
      while (i < run.seq.length - 1 && r >= run.seq[i].lead + run.seq[i].len) { r -= run.seq[i].lead + run.seq[i].len; i++; }
      const s = run.seq[i], inLead = r < s.lead, e = inLead ? 0 : r - s.lead, p = clamp(e / s.len, 0, 1), prev = run.seq[(i + run.seq.length - 1) % run.seq.length];
      let lvl; if (s.nm === 'INHALE') lvl = inLead ? 0 : p; else if (s.nm === 'EXHALE') lvl = inLead ? 1 : 1 - p; else lvl = prev.nm === 'INHALE' ? 1 : 0;
      $('#pcr', box).style.setProperty('--lvl', lvl.toFixed(3));
      const word = s.nm === 'INHALE' ? 'Breathe in' : s.nm === 'EXHALE' ? 'Breathe out' : 'Hold';
      let n; if (s.nm === 'EXHALE') n = Math.max(1, Math.ceil(s.len - e)); else n = Math.min(Math.ceil(s.len), Math.floor(e) + 1); /* in/hold count up, out counts down */
      $('#pp', box).textContent = word; $('#pn', box).textContent = inLead ? '' : n;
      $('#bcnt', box).textContent = 'CYCLES ' + k;
      const key = k * run.seq.length + i;
      if (key !== run.last) { run.last = key; if ($('#bc', box).checked) beep(s.nm === 'INHALE' ? 520 : s.nm === 'EXHALE' ? 330 : 420, 0.08, 0.06); if (voice() && s.len >= 1.5) bSay(s.nm); }
      run.raf = requestAnimationFrame(frame);
    };
    run.raf = requestAnimationFrame(frame);
  }
  $('#bs', box).onclick = () => { if (run) stopP(); else startP(); };
  /* edits while the pacer runs do not interrupt it; APPLY lights up and restarts with the new values */
  $('#bre', box).onclick = () => { stopP(); startP(); };
  box.querySelector('.num4').addEventListener('input', () => { const cur = [+$('#bi', box).value, +$('#bh', box).value, +$('#bo', box).value, +$('#bh2', box).value]; preSel.value = Object.keys(P).find(k => P[k].every((n, i) => n === cur[i])) || ''; if (run) $('#bre', box).classList.add('hot'); });
  $('#bv', box).addEventListener('change', () => { if (run) $('#bre', box).classList.add('hot'); });
  let swT0 = 0;
  $('#ss', box).onclick = () => {
    if (!swT0) { swT0 = performance.now(); $('#ss', box).textContent = 'STOP ■'; swIv = setInterval(() => { $('#sw', box).textContent = ((performance.now() - swT0) / 1000).toFixed(1) + 's'; }, 100); }
    else {
      clearInterval(swIv); const s = (performance.now() - swT0) / 1000; swT0 = 0; $('#ss', box).textContent = 'START ▶';
      $('#sw', box).textContent = s.toFixed(1) + 's'; $('#slast', box).textContent = 'LAST ' + s.toFixed(1) + 's';
      if (s > (S.best.breath || 0)) { S.best.breath = s; save(); $('#sbest', box).textContent = 'BEST ' + s.toFixed(1) + 's'; toast('NAYA BEST: ' + s.toFixed(1) + 's'); }
    }
  };
  $('#srst', box).onclick = () => { clearInterval(swIv); swT0 = 0; $('#ss', box).textContent = 'START ▶'; $('#sw', box).textContent = '0.0s'; };
  $('#sbest', box).onclick = () => { if (!(S.best.breath > 0)) return; uiAsk('Clear your best one-breath time (' + S.best.breath.toFixed(1) + 's)?', { ok: 'CLEAR' }).then(y => { if (y) { S.best.breath = 0; save(); $('#sbest', box).textContent = 'BEST 0.0s'; toast('Best cleared'); } }); };
  return () => { stopP(); clearInterval(swIv); };
};

/* ============ 2 · STABLE NOTE ============ */
TOOLS.stable = box => {
  box.innerHTML =
    '<h4>REFERENCE</h4><div class="row"><button class="btn" data-t="0">PLAY Sa 5s</button><button class="btn" data-t="7">PLAY Pa 5s</button><button class="btn" data-t="12">PLAY Sa\' 5s</button><button class="btn sm" data-t="stop">SILENCE</button></div>' +
    '<p class="mut">Tanpura on, hold Sa, mic on.</p>' +
    '<h4>LIVE PITCH METER</h4><div id="mt"></div>';
  box.querySelector('.row').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; if (b.dataset.t === 'stop') killVoices(); else refTone(+b.dataset.t, 5); };
  const mc = makeMeter($('#mt', box), { target: 0 });
  return () => { mc(); killVoices(); };
};

/* ============ 3 · SOVT ============ */
TOOLS.sovt = box => {
  const MET = [['stab', 'STABILITY (5 = rock steady)'], ['tone', 'TONE (5 = rich, clear)'], ['ease', 'EASE (5 = effortless)']];
  const d = D(); if (!d.sovt) d.sovt = { b: {}, a: {} };
  const opt = v => '<option value="">-</option>' + [1, 2, 3, 4, 5].map(i => '<option ' + (+v === i ? 'selected' : '') + ' value="' + i + '">' + i + '</option>').join('');
  const list = S.ex.sovt.filter(e => e.how);
  const doy = Math.floor((new Date(dkey() + 'T00:00:00') - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const sugg = []; for (let i = 0; i < Math.min(4, list.length); i++) sugg.push(list[(doy * 4 + i) % list.length].id);
  const pick = new Set(Array.isArray(d.sovtPick) ? d.sovtPick.filter(id => list.some(e => e.id === id)) : sugg);
  const GL = { a: 7, b: 12, c: 4 };
  box.innerHTML =
    '<div id="svSet"><h4>TIMING</h4><div class="row"><label>GLIDE SPEED <select id="gs"><option value="3">3s</option><option value="5" selected>5s</option><option value="8">8s</option></select></label><label>REF Sa LENGTH <select id="rl"><option value="3">3s</option><option value="5" selected>5s</option><option value="8">8s</option></select></label></div></div>' +
    '<div class="sv-track" id="svT">' + list.map(e => '<details class="gcard" data-id="' + e.id + '" open><summary><b>' + esc(e.name) + '</b> ' + '</summary>' +
      '<div class="sv2-top"><span class="sv2-time" data-tv="' + e.id + '">' + fmt(e.sec || 30) + '</span><div class="sv2-btns"><button class="btn hot" data-tm="' + e.id + '">▶ START</button><button class="btn" data-ps="' + e.id + '" data-noic hidden>❚❚ PAUSE</button>' +
      (e.ref != null ? '<button class="btn" data-rf="' + e.ref + '" data-sec="' + Math.min(8, e.sec || 5) + '" title="Play Sa to sing along">♪ Sa</button>' : '') +
      (e.glide ? '<button class="btn" data-gl="' + e.glide + '" title="Play the glide">~ GLIDE</button>' : '') + (sovtAnat(e.name) ? '<button class="btn" data-anat="' + sovtAnat(e.name) + '" title="See what happens inside your throat">ANATOMY</button>' : '') + '</div></div>' +
      '<p class="sv2-how">' + esc(e.how) + '</p>' + (e.tip ? '<p class="sv2-tip"><b>Tip</b> ' + esc(e.tip.replace(/^TIP:\s*/i, '')) + '</p>' : '') + '</details>').join('') + '</div>' +
    '<div class="sv-bar"><span class="sv-nav"><button class="btn sm" data-svn="-1" data-noic aria-label="Previous exercise">‹</button><b class="sv-pg">1 / 1</b><button class="btn sm" data-svn="1" data-noic aria-label="Next exercise">›</button></span><button class="btn sm sv-sil" data-g="s" data-noic>SILENCE</button></div>' +
    '<hr class="sv-hr"><h4 class="sv-mh">LIVE PITCH METER <small>retest: Sa hold</small></h4><div id="mt"></div>' +
    '<hr><h4>BEFORE → AFTER</h4><table class="plan ba"><tr class="ba-h"><td></td><td><b>BEFORE</b></td><td><b>AFTER</b></td><td><b>Δ</b></td></tr>' +
    MET.map(m => '<tr><td>' + m[1] + '</td><td data-c="BEFORE"><select data-ba="b.' + m[0] + '" aria-label="' + esc(m[1]) + ' before">' + opt(d.sovt.b[m[0]]) + '</select></td><td data-c="AFTER"><select data-ba="a.' + m[0] + '" aria-label="' + esc(m[1]) + ' after">' + opt(d.sovt.a[m[0]]) + '</select></td><td data-c="CHANGE" class="ba-d" id="dl-' + m[0] + '">-</td></tr>').join('') + '</table>';
  let shM = null; { const st = $('#svSet', box); if (st) shM = ToolSheet.mount(box, st, { title: 'SOVT EXERCISES', chips: [{ t: () => (pick.size || list.length) + '/' + list.length + ' picked', fn: () => openEx() }, { t: () => 'Glide ' + $('#gs').value + 's', f: 'gs' }, { t: () => 'Sa ' + $('#rl').value + 's', f: 'rl' }] }); }
  const track = $('#svT', box), view = () => 'one';
  const vis = () => [...track.querySelectorAll('details.gcard:not(.sv-hide)')];
  const pg = () => { const v = vis(), w = track.clientWidth || 1, i = view() === 'one' ? Math.min(v.length - 1, Math.round(track.scrollLeft / w)) : 0; const el = $('.sv-pg', box); if (el) el.textContent = (v.length ? i + 1 : 0) + ' / ' + v.length; return i; };
  function applyView() {
    const one = view() === 'one'; box.classList.toggle('sv-one', one);
    box.querySelectorAll('[data-sv]').forEach(b => b.classList.toggle('on', b.dataset.sv === view()));
    track.querySelectorAll('details.gcard').forEach(c => { const id = c.dataset.id; const hide = one && pick.size > 0 && !pick.has(id); c.classList.toggle('sv-hide', hide); if (one && !hide) c.open = true; });
    if (one) track.scrollLeft = 0; pg();
  }
  const goto = i => { const v = vis(); if (!v.length) return; i = Math.max(0, Math.min(v.length - 1, i)); track.scrollTo({ left: i * track.clientWidth, behavior: 'smooth' }); setTimeout(pg, 350); };
  track.addEventListener('scroll', () => { clearTimeout(track._t); track._t = setTimeout(pg, 80); });
  addEventListener('resize', pg);
  const upd = () => MET.forEach(m => { const b = +d.sovt.b[m[0]], a = +d.sovt.a[m[0]]; const el = $('#dl-' + m[0], box); if (b && a) { const x = a - b; el.textContent = (x > 0 ? '+' : '') + x; el.style.color = x > 0 ? 'green' : x < 0 ? 'red' : ''; el.style.fontWeight = 700; } else el.textContent = '-'; });
  const sumChips = () => { if (shM) shM.sum(); };
  const picker = { has: id => pick.has(id), toggle: (id, on) => { if (on) pick.add(id); else pick.delete(id); d.sovtPick = [...pick]; save(); applyView(); sumChips(); }, reset: () => { delete d.sovtPick; pick.clear(); sugg.forEach(id => pick.add(id)); save(); applyView(); sumChips(); } };
  const openEx = () => ExEdit.open('sovt', () => { ToolSheet.clear(); if (box._svc) box._svc(); TOOLS.sovt(box); }, picker);
  box.onchange = e => { const s = e.target.closest('[data-ba]'); if (!s) return; const p = s.dataset.ba.split('.'); d.sovt[p[0]][p[1]] = s.value ? +s.value : undefined; save(); upd(); };
  const tm = {};
  const stopT = id => { if (window.TipFlow && TipFlow.sub && TipFlow.sub.id === id) TipFlow.sub = null; if (tm[id]) { clearInterval(tm[id].iv); delete tm[id]; } const e = S.ex.sovt.find(x => x.id === id); const v = box.querySelector('[data-tv="' + id + '"]'); if (v && e) v.textContent = fmt(e.sec || 30); const b = box.querySelector('[data-tm="' + id + '"]'); if (b) b.textContent = '▶ START'; const pb = box.querySelector('[data-ps="' + id + '"]'); if (pb) { pb.hidden = true; pb.textContent = '❚❚ PAUSE'; } };
  box.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.anat) { killVoices(); if (window.VocalAnatomy) VocalAnatomy.pending = b.dataset.anat; setTab('learn'); return; }
    if (b.dataset.g === 's') { killVoices(); return; }
    if (b.dataset.svn) { goto(pg() + +b.dataset.svn); return; }
    if (b.dataset.rf != null) { refTone(+b.dataset.rf, +($('#rl').value) || 5); return; }
    if (b.dataset.gl) { const sec = +$('#gs').value; killVoices(); glidePath([{ semi: 0 }, { semi: GL[b.dataset.gl], sec: sec }, { semi: 0, sec: sec }]); return; }
    if (b.dataset.ps) { const q = tm[b.dataset.ps]; if (!q) return; if (q.pa) { q.end = Date.now() + q.pa; q.pa = 0; b.textContent = '❚❚ PAUSE'; } else { q.pa = Math.max(0, q.end - Date.now()); b.textContent = '▶ RESUME'; } if (TipFlow.sub && TipFlow.sub.id === b.dataset.ps) TipFlow.sub.paused = !!q.pa; return; }
    const id = b.dataset.tm; if (!id) return;
    if (tm[id]) { stopT(id); return; }
    const ex = S.ex.sovt.find(x => x.id === id); if (!ex) return;
    ac(); b.textContent = '■ STOP'; const pbt = box.querySelector('[data-ps="' + id + '"]'); if (pbt) pbt.hidden = false;
    beep(660, 0.1, 0.08);
    TipFlow.sub = { id: id, tips: [ex.tip], paused: false };
    tm[id] = { end: Date.now() + (ex.sec || 30) * 1000, pa: 0, iv: setInterval(() => {
      const q = tm[id]; if (!q) return; if (q.pa) { const v0 = box.querySelector('[data-tv="' + id + '"]'); if (v0) v0.textContent = fmt(Math.ceil(q.pa / 1000)); return; }
      const left = Math.max(0, Math.ceil((q.end - Date.now()) / 1000));
      const v = box.querySelector('[data-tv="' + id + '"]'); if (v) v.textContent = fmt(left);
      if (left > 0 && left <= 3 && q.tk !== left) { q.tk = left; beep(620 + (3 - left) * 90, 0.08, 0.06); }
      if (left <= 0) {
        stopT(id); if (typeof Chime !== 'undefined') Chime.play('sub'); else if (typeof SFX !== 'undefined') SFX.play('subend'); else beep(880, 0.15, 0.1);
        D().ex[id] = true; save();
        const c = document.querySelector('[data-ex="' + id + '"]'); if (c) c.checked = true;
        if (view() === 'one') { const v = vis(), k = v.findIndex(x => x.querySelector('[data-tm]').dataset.tm === id); if (k >= 0 && k < v.length - 1) setTimeout(() => goto(k + 1), 900); }
      }
    }, 250) };
  };
  upd(); applyView();
  const mc = makeMeter($('#mt', box), { target: 0 });
  box._svc = () => { mc(); killVoices(); TipFlow.sub = null; Object.keys(tm).forEach(k => clearInterval(tm[k].iv)); };
  return () => { if (box._svc) box._svc(); };
};
