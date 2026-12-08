'use strict';
/* ============ audio engine (Web Audio, no files needed) ============ */
let AC = null, MASTER = null, NOTEBUS = null, OUTVOL = null;
/* audio device + mic-cleanup preferences (Settings > Audio) */
function AU() { const c = S.cfg; if (!c.audio || typeof c.audio !== 'object') c.audio = {}; const u = c.audio; if (u.inDev == null) u.inDev = ''; if (u.outDev == null) u.outDev = ''; if (!u.nsv) { u.nsv = 1; u.ns = 0; } /* noise cancellation is OFF by default (one-time reset of the old default) */ if (u.ns == null) u.ns = 0; if (u.gate == null) u.gate = 0; return u; }
function micConstraints() { const u = AU(), c = { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 1 }; /* browser noise suppression treats a long held note as noise and fades it out, so we never use it: our own filters + gate do the clean-up */ if (u.inDev) c.deviceId = { exact: u.inDev }; return c; }
/* the chosen mic may be unplugged: fall back to the default mic with the same clean-up settings */
async function micStream(extra) { const c = Object.assign(micConstraints(), extra || {}); try { return await navigator.mediaDevices.getUserMedia({ audio: c }); } catch (e) { if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e; if (c.deviceId) { delete c.deviceId; const s2 = await navigator.mediaDevices.getUserMedia({ audio: c }); toast('Chosen mic not found. Using the default mic.'); return s2; } return navigator.mediaDevices.getUserMedia({ audio: true }); } }
function applySink() { try { const u = AU(); if (AC && AC.setSinkId && u.outDev) AC.setSinkId(u.outDev === 'default' ? '' : u.outDev).catch(() => { }); } catch (e) { /* ignore */ } }
function ac() {
  if (!AC) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    try { AC = new Ctx({ latencyHint: 'playback' }); } catch (e) { AC = new Ctx(); }
    MASTER = AC.createGain(); MASTER.gain.value = 0.9; NOTEBUS = AC.createGain();
    const noteLp = AC.createBiquadFilter(); noteLp.type = 'lowpass'; noteLp.frequency.value = 3400; noteLp.Q.value = 0.45;
    NOTEBUS.connect(noteLp); noteLp.connect(MASTER);
    const comp = AC.createDynamicsCompressor(); 
    /* the MASTER knob sits AFTER the compressor, otherwise the compressor flattens the knob and it seems to do little */
    OUTVOL = AC.createGain(); const lim = AC.createDynamicsCompressor(); lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.1;
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ignore */ }   /* iOS: keep our sounds audible next to a playing video / backing track, even with the silent switch on */
    AC.onstatechange = () => { if (AC.state !== 'running') { const go = () => { ['pointerdown', 'touchend', 'keydown'].forEach(t => removeEventListener(t, go, true)); try { AC.resume(); } catch (e) { /* ignore */ } }; ['pointerdown', 'touchend', 'keydown'].forEach(t => addEventListener(t, go, true)); } };
    MASTER.connect(comp); comp.connect(OUTVOL); OUTVOL.connect(lim); lim.connect(AC.destination); applySink();
    if (typeof applyVols === 'function') applyVols();
    try { if ('mediaSession' in navigator && !navigator.mediaSession.metadata) navigator.mediaSession.metadata = new MediaMetadata({ title: 'Riyaz Trainer', artist: 'Tanpura & Practice' }); } catch (e) { /* ignore */ }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && AC && AC.state !== 'running') { try { AC.resume(); } catch (e) {} } });
  }
  if (AC.state !== 'running') { try { AC.resume(); } catch (e) { /* ignore */ } }   /* iOS reports 'interrupted' (not 'suspended') after a video / track starts */
  return AC;
}
const saFreq = () => midiHz(S.cfg.sa);
const semiFreq = s => saFreq() * Math.pow(2, s / 12);

/* ---- sampled instruments (samples/*.js, base64 mp3, also work from file://) ---- */
const INST = { synth: { label: 'SYNTH' }, harmonium: { label: 'HARMONIUM', gain: 3.1, rel: 0.12, lp: 1500 },
  warmpiano: { label: 'WARM PIANO + PAD', gain: 2.35, rel: 0.65, lp: 1150 },
  softpiano: { label: 'SOFT FELT PIANO', gain: 2.35, rel: 0.55, lp: 900 },
  piano: { label: 'GRAND PIANO', gain: 2.4, rel: 0.35 }, epiano: { label: 'E-PIANO', gain: 2.4, rel: 0.3, lp: 2800 },
  organ: { label: 'CHURCH ORGAN', gain: 3.1, rel: 0.2, lp: 3800 }, reedorgan: { label: 'REED ORGAN', gain: 3.1, rel: 0.15, lp: 2200 }, accordion: { label: 'ACCORDION', gain: 3.1, rel: 0.15, lp: 3500 },
  warmpad: { label: 'WARM PAD', gain: 3.1, rel: 0.75, lp: 2100, atk: 0.08 }, strings: { label: 'STRINGS', gain: 3.1, rel: 0.55, lp: 2800, atk: 0.07 }, choir: { label: 'CHOIR AAH', gain: 3.1, rel: 0.5, lp: 3500, atk: 0.06 },
  flute: { label: 'FLUTE', gain: 3.1, rel: 0.2, lp: 5000 }, shehnai: { label: 'SHEHNAI', gain: 3.1, rel: 0.2 }, vibes: { label: 'VIBRAPHONE', gain: 3.1, rel: 0.5 }, sitar: { label: 'SITAR', gain: 3.1, rel: 0.5, lp: 6500 } };
const BUF = {}, LOADING = {};
function instStatus(t) { const e = document.getElementById('instStat'); if (e) e.textContent = t; }
function b64buf(b) { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
/* off-main-thread base64 -> ArrayBuffer (falls back to the sync decoder) */
function b64bufA(b) { try { return fetch('data:application/octet-stream;base64,' + b).then(r => r.arrayBuffer()); } catch (e) { return Promise.resolve(b64buf(b)); } }
/* "audio is loading" tracker: play buttons pressed meanwhile show a spinner until the sound is ready */
const ALOAD = { n: 0, btns: new Set() };
function aBusy(p) {
  ALOAD.n++; document.body.classList.add('aload');
  const done = () => { if (--ALOAD.n <= 0) { ALOAD.n = 0; document.body.classList.remove('aload'); ALOAD.btns.forEach(b => b.classList.remove('busy')); ALOAD.btns.clear(); } };
  p.then(done, done); return p;
}
document.addEventListener('click', e => {
  if (!ALOAD.n) return; const b = e.target.closest && e.target.closest('.btn,button'); if (!b || b.closest('#instBar,.dock-adv')) return;
  if (/PLAY|START|NEW TARGET|REVEAL|SA\b|▶|POCKET/i.test(b.textContent) || b.dataset.t != null) { b.classList.add('busy'); ALOAD.btns.add(b); }
}, true);
/* seamless loop: blend the last X ms into the start and drop them, so the wrap point is continuous (no click, no little pulse) */
function declickLoop(a, buf, ms) {
  /* loop samples carry encoder padding or fade-in/out (~20-60 ms) at both ends:
     trim any near-silent edge padding, then crossfade the tail into the head so the seam is continuous. */
  const sr = buf.sampleRate, N = buf.length;
  if (N < sr * 0.4) return buf;
  let pk = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const ch = buf.getChannelData(c);
    for (let i = 0; i < N; i += 64) { const v = Math.abs(ch[i]); if (v > pk) pk = v; }
  }
  const T0 = Math.floor(sr * 0.03), Tmax = Math.min(Math.floor(sr * 0.14), Math.floor(N / 6)), thr = pk * 0.015;
  const edge = dir => {
    if (!pk) return T0;
    for (let i = T0; i < Tmax; i++) {
      const idx = dir > 0 ? i : N - 1 - i;
      for (let c = 0; c < buf.numberOfChannels; c++) if (Math.abs(buf.getChannelData(c)[idx]) > thr) return i;
    }
    return T0;
  };
  const S = edge(1), E = edge(-1), B = N - S - E;
  if (B < sr * 0.25) return buf;
  const X = Math.max(8, Math.min(Math.floor(sr * ms / 1000), Math.floor(B / 4))), L = B - X;
  const nb = a.createBuffer(buf.numberOfChannels, L, sr);
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const s = buf.getChannelData(c).subarray(S, S + B), d = nb.getChannelData(c); d.set(s.subarray(0, L));
    for (let i = 0; i < X; i++) { const t = i / X * Math.PI / 2; d[i] = s[i] * Math.sin(t) + s[L + i] * Math.cos(t); }
  }
  return nb;
}
function loadInst(name) { return aBusy(loadInst0(name)); }
function loadInst0(name) {
  if (name === 'synth' || BUF[name]) return Promise.resolve(true);
  if (name === 'softpiano') return loadInst0('piano');
  if (name === 'warmpiano') return Promise.all([loadInst0('piano'), loadInst0('warmpad')]).then(r => r[0] || r[1]);
  if (LOADING[name]) return LOADING[name];
  const a = ac();
  LOADING[name] = new Promise(res => {
    const done = ok => { delete LOADING[name]; res(ok); };
    const go = () => {
      const D = window.SAMPLES && window.SAMPLES[name]; if (!D) { done(false); return; }
      Promise.all(Object.keys(D.roots).map(Number).map(m => b64bufA(D.roots[m]).then(ab => new Promise(r2 => { try { a.decodeAudioData(ab, b => r2({ m: m, buf: b }), () => r2(null)); } catch (e) { r2(null); } })).catch(() => null))).then(list => {
        list = list.filter(Boolean).sort((x, y) => x.m - y.m);
        if (!list.length) { done(false); return; }
        if (D.loop) list = list.map(x => ({ m: x.m, buf: declickLoop(a, x.buf, 40) }));
        BUF[name] = { loop: D.loop, list: list }; done(true);
      });
    };
    if (window.SAMPLES && window.SAMPLES[name]) go();
    else { const s = document.createElement('script'); s.src = 'samples/' + name + '.js'; s.onload = go; s.onerror = () => done(false); document.head.appendChild(s); }
  });
  return LOADING[name];
}
function sampTone(freq, t, dur, vol, I, B) {
  const a = ac(), m = 69 + 12 * Math.log2(freq / 440);
  t = Math.max(t, a.currentTime + 0.006);
  dur = Math.max(0.05, dur);
  let best = B.list[0]; for (const x of B.list) if (Math.abs(x.m - m) < Math.abs(best.m - m)) best = x;
  const src = a.createBufferSource(), g = a.createGain(), v = vol * I.gain;
  const atk = Math.min(Math.max(0.015, I.atk || 0.018), dur * 0.35);
  const rel = Math.min(Math.max(0.025, I.rel), dur * 0.48);
  const relAt = Math.max(t + atk, t + dur - rel);
  src.buffer = best.buf; src.playbackRate.value = Math.pow(2, (m - best.m) / 12);
  if (B.loop) { src.loop = true; src.loopStart = 0; src.loopEnd = best.buf.duration; }
  g.gain.value = 0;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + atk);
  if (relAt > t + atk + 0.001) g.gain.setValueAtTime(v, relAt);
  g.gain.linearRampToValueAtTime(0, t + dur);
  if (I.lp) { const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(3200, Math.max(I.lp, freq * 2.2)); lp.Q.value = 0.45; src.connect(lp); lp.connect(g); } else src.connect(g);
  g.connect(NOTEBUS); src.start(t); src.stop(t + dur + 0.05);
  const vo = { g: g, o1: src, o2: { stop: function () { } } }; VOICES.add(vo);
  src.onended = () => { VOICES.delete(vo); try { g.disconnect(); } catch (e) { /* ignore */ } };
  return vo;
}

/* ---- harmonium-ish note (synth fallback) ---- */
const VOICES = new Set();
const SOFT_PIANO = { label: 'SOFT PIANO', gain: 2.35, rel: 0.55, lp: 900, atk: 0.018 };
function tone(freq, t, dur, vol, instOver) {
  const a = ac(); vol = vol == null ? 0.2 : vol;
  t = Math.max(t, a.currentTime + 0.006);
  dur = Math.max(0.05, dur);
  const nm = instOver || S.cfg.inst;
  if (nm === 'warmpiano') {
    if (BUF.warmpad) sampTone(freq, t, dur, vol * 0.42, INST.warmpad, BUF.warmpad);
    if (BUF.piano) return sampTone(freq, t, dur, vol * 0.88, INST.warmpiano, BUF.piano);
  }
  if (nm === 'softpiano' && BUF.piano) return sampTone(freq, t, dur, vol, SOFT_PIANO, BUF.piano);
  if (nm && nm !== 'synth' && BUF[nm]) return sampTone(freq, t, dur, vol, INST[nm], BUF[nm]);
  /* SOFT SYNTH: a gentle piano-like tone (sine + a few quiet harmonics, soft attack, slow natural decay), nothing buzzy */
  const o1 = a.createOscillator(), o2 = a.createOscillator(), o3 = a.createOscillator(), g2 = a.createGain(), g3 = a.createGain(), g = a.createGain(), f = a.createBiquadFilter();
  o1.type = 'sine'; o2.type = 'sine'; o3.type = 'sine';
  o1.frequency.value = freq; o2.frequency.value = freq * 2; o3.frequency.value = freq * 3.01; o2.detune.value = 3;
  g2.gain.value = 0.32; g3.gain.value = 0.1;
  f.type = 'lowpass'; f.frequency.value = Math.min(freq * 5, 3200); f.Q.value = 0.5;
  const atk = Math.min(0.018, dur * 0.25), rel = Math.min(0.14, dur * 0.45), hold = vol * 0.62;
  const relAt = Math.max(t + atk + 0.002, t + dur - rel);
  const decayAt = Math.min(relAt, t + atk + Math.min(0.45, dur * 0.4));
  g.gain.value = 0;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + atk);
  if (decayAt > t + atk + 0.002) {
    g.gain.linearRampToValueAtTime(hold, decayAt);
    if (relAt > decayAt + 0.002) g.gain.setValueAtTime(hold, relAt);
  } else if (relAt > t + atk + 0.002) {
    g.gain.setValueAtTime(vol, relAt);
  }
  g.gain.linearRampToValueAtTime(0, t + dur);
  o1.connect(f); o2.connect(g2); g2.connect(f); o3.connect(g3); g3.connect(f); f.connect(g); g.connect(NOTEBUS);
  [o1, o2, o3].forEach(o => { o.start(t); o.stop(t + dur + 0.04); });
  const v = { g, o1, o2, o3 }; VOICES.add(v);
  o1.onended = () => { VOICES.delete(v); try { g.disconnect(); f.disconnect(); g2.disconnect(); g3.disconnect(); } catch (e) { /* ignore */ } };
  return v;
}
function killVoices(fade) {
  if (!AC) return;
  const n = AC.currentTime + 0.004, dur = Math.max(0.025, fade || 0.035), end = n + dur + 0.03;
  VOICES.forEach(v => {
    try {
      const p = v.g.gain;
      if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(n);
      else { p.cancelScheduledValues(n); p.setValueAtTime(p.value, n); }
      p.linearRampToValueAtTime(0, n + dur);
      v.o1.stop(end);
      v.o2 && v.o2.stop && v.o2.stop(end);
      v.o3 && v.o3.stop && v.o3.stop(end);
    } catch (e) { /* ignore */ }
  });
  VOICES.clear();
}
function refTone(semi, dur) { const a = ac(); tone(semiFreq(semi), a.currentTime + 0.03, dur || 4, 0.22); }

function click(t, f, v, track) {
  // soft "FL Studio"-like tick: short sine blip with a woody 2nd partial + tiny noise transient
  const a = ac(), pitch = f >= 1800 ? 1500 : f >= 1200 ? 1000 : 720;
  const o = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), g2 = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(pitch * 1.04, t); o.frequency.exponentialRampToValueAtTime(pitch, t + 0.012);
  o2.type = 'sine'; o2.frequency.value = pitch * 2.41; g2.gain.value = 0.28;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v * 1.7, t + 0.0015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(MASTER); o.start(t); o2.start(t); o.stop(t + 0.09); o2.stop(t + 0.09);
  if (track) track.push(o, o2, g);
}
function beep(f, d, v) {
  const a = ac(); const t = a.currentTime;
  const o = a.createOscillator(), g = a.createGain();
  o.type = 'square'; o.frequency.value = f || 880;
  g.gain.setValueAtTime(v || 0.12, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (d || 0.12));
  o.connect(g); g.connect(MASTER); o.start(t); o.stop(t + (d || 0.12) + 0.02);
}
function fanfare() { const a = ac(); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.18, 0.12), i * 140)); }

/* ---- glide: [{semi,sec}...] first sec ignored ---- */
function glidePath(points, amp) {
  const a = ac(); amp = amp || 0.16;
  const t0 = a.currentTime + 0.05; let t = t0;
  const o = a.createOscillator(), g = a.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(semiFreq(points[0].semi), t);
  for (let i = 1; i < points.length; i++) { t += points[i].sec; o.frequency.exponentialRampToValueAtTime(semiFreq(points[i].semi), t); }
  g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(amp, t0 + 0.1);
  g.gain.setValueAtTime(amp, Math.max(t0 + 0.1, t - 0.1)); g.gain.linearRampToValueAtTime(0.0001, t);
  o.connect(g); g.connect(NOTEBUS); o.start(t0); o.stop(t + 0.05);
  const v = { g, o1: o, o2: o }; VOICES.add(v); o.onended = () => VOICES.delete(v);
  return t - t0;
}

/* ============ TANPURA ============ */
const DR = { on: false, gain: null, timer: null, next: 0, i: 0, src: null };
const TP = { buf: null };
function idbDo(mode, fn) { return new Promise((res, rej) => { const r = indexedDB.open('riyaz', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => { const tx = r.result.transaction('kv', mode), q = fn(tx.objectStore('kv')); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }; r.onerror = () => rej(r.error); }); }
async function tanpuraLoad(f) { const ab = await f.arrayBuffer(), copy = ab.slice(0); TP.buf = declickLoop(ac(), await ac().decodeAudioData(ab), 50); try { await idbDo('readwrite', st => st.put({ name: f.name, data: copy }, 'tanpura')); } catch (e) { /* ignore */ } }
async function tanpuraRestore() { try { const o = await idbDo('readonly', st => st.get('tanpura')); if (o && o.data) { TP.buf = declickLoop(ac(), await ac().decodeAudioData(o.data.slice(0)), 50); return true; } } catch (e) { /* ignore */ } return false; }
const TUNE = { Pa: 0.75, Ma: 2 / 3 };
function pluck(f, t, out) {
  const a = ac();
  const o1 = a.createOscillator(), o2 = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter();
  const o3 = a.createOscillator(); o3.type = 'triangle'; o3.frequency.value = f * 2; const g3 = a.createGain(); g3.gain.value = 0.35; o3.connect(g3); g3.connect(lp);
  o1.type = o2.type = 'sawtooth'; o1.frequency.value = f; o2.frequency.value = f; o2.detune.value = 5; o1.detune.value = -3;
  lp.type = 'lowpass'; lp.Q.value = 2.2;
  lp.frequency.setValueAtTime(f * 5, t); lp.frequency.exponentialRampToValueAtTime(f * 2.0, t + 2.5);
  const hs2 = a.createBiquadFilter(); hs2.type = 'highshelf'; hs2.frequency.value = 3500; hs2.gain.value = -9;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);
  o1.connect(lp); o2.connect(lp); lp.connect(hs2); hs2.connect(g); g.connect(out);
  o1.start(t); o2.start(t); o3.start(t); o1.stop(t + 5.6); o2.stop(t + 5.6); o3.stop(t + 5.6);
}
function droneTick() {
  const a = AC; if (!DR.gain || !a) return;
  if (DR.next < a.currentTime - 0.05) DR.next = a.currentTime + 0.05;
  const ahead = document.hidden ? 2.5 : 0.6;
  while (DR.next < a.currentTime + ahead) {
    const sa = saFreq();
    const f = [sa * TUNE[S.cfg.drone.tune], sa, sa, sa / 2][DR.i % 4];
    pluck(f, DR.next, DR.gain); DR.i++; DR.next += 1.15;
  }
}
const TPR = { bufs: null, loading: null };
/* Pa tuning: one real recording, re-pitched per key (formant + pluck speed preserved) every 3 semitones. Only the key nearest the chosen Sa is loaded. */
const PA_KEYS = [40, 43, 46, 49, 52, 55, 58, 61, 64, 67, 70, 73];
const paKey = sa => PA_KEYS.reduce((b, k) => (Math.abs(k - sa) < Math.abs(b - sa) ? k : b), PA_KEYS[0]);
const paHave = m => !!(TPR.bufs && TPR.bufs.Pa && TPR.bufs.Pa.some(x => x.m === m));
function loadPaKey(m) {
  TPR.pk = TPR.pk || {}; if (TPR.pk[m]) return TPR.pk[m]; const a = ac();
  return (TPR.pk[m] = fetch('samples/tanpura/Pa' + m + '.mp3').then(r => { if (!r.ok) throw new Error('x'); return r.arrayBuffer(); })
    .then(ab => new Promise((res, rej) => { try { a.decodeAudioData(ab, res, rej); } catch (e) { rej(e); } }))
    .then(buf => { if (!TPR.bufs) return false; try { buf = declickLoop(a, buf, 60); } catch (e) { /* keep raw */ } (TPR.bufs.Pa = TPR.bufs.Pa || []).push({ m: m, buf: buf }); TPR.bufs.Pa.sort((x, y) => x.m - y.m); return true; })
    .catch(() => { delete TPR.pk[m]; return false; }));
}
/* the tanpura loop has a 4-string pluck cycle, so its level swells and dips every few seconds; flatten that (circularly, so the loop stays seamless) */
function flattenLoop(buf, amt) {
  const sr = buf.sampleRate, n = buf.length, W = Math.floor(sr * 0.5), step = 512, m = Math.ceil(n / step);
  const ch = []; for (let c = 0; c < buf.numberOfChannels; c++) ch.push(buf.getChannelData(c));
  const e = new Float32Array(m); /* energy per step block */
  for (let i = 0; i < m; i++) { let q = 0, k = 0; for (let j = i * step; j < Math.min(n, i * step + step); j++) { for (const d of ch) q += d[j] * d[j]; k++; } e[i] = q / Math.max(1, k * ch.length); }
  const w = Math.max(1, Math.floor(W / step)), sm = new Float32Array(m); let tot = 0;
  for (let i = 0; i < m; i++) { let q = 0; for (let j = -w; j <= w; j++) q += e[(i + j + m * 4) % m]; sm[i] = q / (2 * w + 1); tot += sm[i]; }
  const mean = tot / m, g = new Float32Array(m); let gs = 0;
  for (let i = 0; i < m; i++) { g[i] = Math.min(3, Math.max(0.35, Math.pow(mean / (sm[i] + 1e-12), 0.5 * amt))); gs += g[i] * g[i] * sm[i]; }
  const norm = Math.sqrt(mean / (gs / m + 1e-12));
  for (const d of ch) for (let j = 0; j < n; j++) { const f = j / step, i0 = Math.floor(f), t = f - i0; d[j] *= norm * (g[i0 % m] * (1 - t) + g[(i0 + 1) % m] * t); }
}
function loadTanpuraReal() {
  if (TPR.bufs) return Promise.resolve(true);
  if (TPR.loading) return TPR.loading;
  const a = ac();
  const go = () => {
    const D = window.TANPURA; if (!D) return Promise.resolve(false);
    const jobs = []; TPR.bufs = {};
    ['Ma'].forEach(k => Object.keys(D[k] || {}).forEach(m => jobs.push(b64bufA(D[k][m]).then(ab => new Promise(r => {
      try { a.decodeAudioData(ab, b => { if (k === 'Ma') { try { flattenLoop(b, 1.5); b = declickLoop(a, b, 50); } catch (e) { /* keep raw */ } } /* Pa = real recording, already seamless: keep its natural swell */ (TPR.bufs[k] = TPR.bufs[k] || []).push({ m: +m, buf: b }); r(); }, () => r()); } catch (e) { r(); }
    })).catch(() => {}))));
    jobs.push(loadPaKey(paKey(S.cfg.sa)));
    return Promise.all(jobs).then(() => { ['Pa', 'Ma'].forEach(k => TPR.bufs[k] && TPR.bufs[k].sort((x, y) => x.m - y.m)); const ok = !!(TPR.bufs.Pa && TPR.bufs.Pa.length); if (!ok) TPR.bufs = null; return ok; });
  };
  TPR.loading = aBusy(new Promise(res => {
    if (window.TANPURA) { go().then(res); return; }
    const s = document.createElement('script'); s.src = 'samples/tanpura.js'; s.onload = () => go().then(res); s.onerror = () => res(false); document.head.appendChild(s);
  }).then(ok => { TPR.loading = null; return ok; }));
  return TPR.loading;
}
function droneFadeIn(sec) {
  if (!DR.gain || !AC) return;
  const t = AC.currentTime, tv = volCurve(S.cfg.drone.vol, 0.5) * 0.45;
  DR.gain.gain.cancelScheduledValues(t);
  DR.gain.gain.setValueAtTime(0.0001, t);
  DR.gain.gain.linearRampToValueAtTime(tv, t + (sec || 0.45));
}
function tanpuraRealStart(gen) {
  const a = ac(), list = TPR.bufs[S.cfg.drone.tune] || TPR.bufs.Pa, sa = S.cfg.sa;
  let best = list[0]; for (const x of list) if (Math.abs(x.m - sa) < Math.abs(best.m - sa)) best = x;
  const s = a.createBufferSource(); s.buffer = best.buf; s.loop = true; s.playbackRate.value = Math.pow(2, (sa - best.m) / 12);
  const pg = a.createGain(); pg.gain.value = (S.cfg.drone.tune === 'Ma' ? 0.5 : 1.4);
  const hs = a.createBiquadFilter(); hs.type = 'highshelf'; hs.frequency.value = 2800; hs.gain.value = -9;
  const hs2 = a.createBiquadFilter(); hs2.type = 'highshelf'; hs2.frequency.value = 6000; hs2.gain.value = -6;
  s.connect(pg); pg.connect(hs); hs.connect(hs2); hs2.connect(DR.gain); droneFadeIn(0.45); s.start(); DR.src = s; DR.rootSa = sa; DR.on = true; syncDock();
}
/* ---- ambient drone: warm synthesized pads (no loops, so no pulsing) as a Sa-Pa-Sa chord with slow movement + soft reverb ---- */
const AMB = { warm: 'WARM PAD', choir: 'AAH CHOIR', strings: 'STRING PAD', organ: 'ORGAN DRONE', halo: 'HALO PAD', reedorgan: 'SHRUTI BOX' };
let _amIR = null;
function ambIR(a) { /* soft, dark reverb tail made from decaying noise */
  if (_amIR && _amIR.sampleRate === a.sampleRate) return _amIR;
  const n = Math.floor(a.sampleRate * 3.6), b = a.createBuffer(2, n, a.sampleRate);
  let sd = 12345; const rn = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { lp += (rn() * 2 - 1 - lp) * 0.22; d[i] = lp * Math.pow(1 - i / n, 2.6); } }
  return (_amIR = b);
}
function ambBuild(a, dest, kind, sa, p) {
  const nodes = [], mid = a.createGain(), lp = a.createBiquadFilter(), dry = a.createGain(), wet = a.createGain(), conv = a.createConvolver();
  lp.type = 'lowpass'; const lpT = kind === 'strings' ? 1300 : kind === 'organ' ? 1200 : kind === 'reedorgan' ? 1700 : 1050; lp.Q.value = 0.3; lp.frequency.setValueAtTime(260, a.currentTime); lp.frequency.exponentialRampToValueAtTime(lpT, a.currentTime + 5); /* opens slowly = no bright/harsh start */
  conv.buffer = ambIR(a); dry.gain.value = 0.8; wet.gain.value = 0.3;
  mid.gain.value = { warm: 1, choir: 10, strings: 1.3, organ: 1.35, halo: 1.4, reedorgan: 1.6 }[kind] || 1;
  mid.connect(lp); lp.connect(dry); lp.connect(conv); conv.connect(wet); dry.connect(dest); wet.connect(dest);
  const fq = m => 440 * Math.pow(2, (m - 69) / 12);
  const voices = [[-12, 0.55], [p - 12, 0.3], [0, 0.42], [12, 0.18]];
  const att = kind === 'strings' ? 4 : 3.2;
  voices.forEach((v, vi) => {
    const f = fq(sa + v[0]), vg = a.createGain(), t0 = a.currentTime + vi * 0.3;
    vg.gain.setValueAtTime(0.0001, t0); vg.gain.setTargetAtTime(v[1] * 0.34, t0, att / 3);
    const slow = a.createOscillator(), sg = a.createGain(); slow.frequency.value = 0.045 + vi * 0.017; sg.gain.value = v[1] * 0.04; slow.connect(sg); sg.connect(vg.gain); slow.start(t0); nodes.push(slow);
    let src;
    const osc = (type, fr, det, g, outNode) => { const o = a.createOscillator(), og = a.createGain(); o.type = type; o.frequency.value = fr; o.detune.value = det; og.gain.value = g; o.connect(og); og.connect(outNode); o.start(t0); nodes.push(o); return o; };
    if (kind === 'warm') {
      const f1 = a.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = Math.min(1500, 380 + f * 2.2); f1.Q.value = 0.8; f1.connect(vg);
      const lf = a.createOscillator(), lg = a.createGain(); lf.frequency.value = 0.06 + vi * 0.02; lg.gain.value = f1.frequency.value * 0.25; lf.connect(lg); lg.connect(f1.frequency); lf.start(t0); nodes.push(lf);
      [-8, 0, 8].forEach(d => osc('triangle', f, d, d ? 0.12 : 0.7, f1)); osc('sawtooth', f, 0, 0.06, f1); osc('sine', f / 2, 0, 0.35, f1);
    } else if (kind === 'choir') {
      const sum = a.createGain(); sum.gain.value = 1; const os = [-7, 0, 7].map(d => osc('sawtooth', f, d, 0.2, sum));
      [[700, 6, 1], [1150, 7, 0.5], [2600, 9, 0.2]].forEach(fm => { const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = fm[0]; bp.Q.value = fm[1]; const g = a.createGain(); g.gain.value = fm[2] * 1.6; sum.connect(bp); bp.connect(g); g.connect(vg); });
      const vib = a.createOscillator(), vgn = a.createGain(); vib.frequency.value = 4.8 + vi * 0.3; vgn.gain.value = 6; vib.connect(vgn); os.forEach(o => vgn.connect(o.detune)); vib.start(t0); nodes.push(vib);
    } else if (kind === 'strings') {
      const f1 = a.createBiquadFilter(); f1.type = 'lowpass'; f1.frequency.value = Math.min(2800, 700 + f * 3); f1.Q.value = 0.5; f1.connect(vg);
      [-11, -4, 0, 6].forEach(d => osc('triangle', f, d, d ? 0.1 : 0.6, f1)); osc('sawtooth', f, 0, 0.05, f1); osc('sine', f / 2, 0, 0.3, f1);
    } else if (kind === 'organ') {
      [[1, 1], [2, 0.8], [3, 0.5], [4, 0.34], [6, 0.18], [8, 0.1]].forEach(h => { if (f * h[0] < 5000) osc('sine', f * h[0], (h[0] % 2 ? 2 : -2), h[1] * 0.4, vg); });
      const tr = a.createOscillator(), tg = a.createGain(); tr.frequency.value = 0.55 + vi * 0.07; tg.gain.value = v[1] * 0.05; tr.connect(tg); tg.connect(vg.gain); tr.start(t0); nodes.push(tr);
    } else if (kind === 'reedorgan') { /* shruti box: steady reed tone, harmonics only, no loop and no beating */
      const rf = a.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = Math.min(2200, 500 + f * 5); rf.Q.value = 0.3; rf.connect(vg);
      for (let h = 1; h <= 14; h++) if (f * h < 4200) osc('sine', f * h, 0, 0.55 * Math.pow(h, -1.05) * (h % 2 ? 1 : 0.8), rf);
    } else { /* halo */
      [[1, 1], [2.001, 0.5], [3.004, 0.28], [4.995, 0.14]].forEach(h => osc('sine', f * h[0], 0, h[1] * 0.45, vg)); osc('triangle', f / 2, 3, 0.3, vg);
    }
    vg.connect(mid);
  });
  return nodes;
}
function ambPlay(key) {
  const a = ac(); if (!DR.gain) return false;
  const sa = S.cfg.sa, p = S.cfg.drone.tune === 'Ma' ? 5 : 7;
  DR.amb = ambBuild(a, DR.gain, key, sa, p); DR.rootSa = sa; DR.on = true; syncDock(); return true;
}
function ambStart(key) {
  DR.on = true; syncDock();
  const go = () => { if (!DR.on || DR.amb || DR.src || DR.timer || !DR.gain) return; if (!ambPlay(key)) { const a = ac(); DR.next = a.currentTime + 0.05; DR.i = 0; DR.timer = setInterval(droneTick, 120); droneTick(); } };
  go();
}
function droneStart() {
  const a = ac(); droneStop(true);
  DR.gain = a.createGain(); DR.gain.connect(MASTER);
  if (S.cfg.drone.amb && !S.cfg.drone.useFile) { DR.gain.gain.setValueAtTime(0.0001, a.currentTime); DR.gain.gain.setTargetAtTime(volCurve(S.cfg.drone.vol, 0.5) * 0.45, a.currentTime, 1.0); } else { DR.gain.gain.setValueAtTime(0.0001, a.currentTime); }
  if (S.cfg.drone.useFile && TP.buf) {
    const s = a.createBufferSource(); s.buffer = TP.buf; s.loop = true; s.connect(DR.gain); droneFadeIn(0.45); s.start(); DR.src = s; DR.on = true; syncDock(); return;
  }
  if (S.cfg.drone.amb && AMB[S.cfg.drone.amb]) { if (ambPlay(S.cfg.drone.amb)) return; ambStart(S.cfg.drone.amb); return; }
  if (S.cfg.drone.real) {
    const need = S.cfg.drone.tune === 'Pa' ? paKey(S.cfg.sa) : null;
    if (TPR.bufs && (need == null || paHave(need))) { tanpuraRealStart(); return; }
    DR.on = true; syncDock();
    (TPR.bufs ? loadPaKey(need) : loadTanpuraReal()).then(ok => { if (!DR.on || DR.src || DR.timer) return; if (ok && S.cfg.drone.real) tanpuraRealStart(); else { droneFadeIn(0.45); DR.next = a.currentTime + 0.05; DR.i = 0; DR.timer = setInterval(droneTick, 120); droneTick(); } });
    return;
  }
  droneFadeIn(0.45); DR.on = true; DR.next = a.currentTime + 0.05; DR.i = 0;
  DR.timer = setInterval(droneTick, 120); droneTick(); syncDock();
}
function droneStop(quiet) {
  if (DR.timer) clearInterval(DR.timer); DR.timer = null;
  if (DR.gain && AC) {
    const g = DR.gain, sl = !!DR.amb, t = AC.currentTime, dur = sl ? 2.2 : 0.45;
    try { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + dur); } catch (e) { /* ignore */ }
    setTimeout(() => { try { g.disconnect(); } catch (e) { /* ignore */ } }, sl ? 2600 : 650);
  }
  if (DR.src) { try { DR.src.stop(AC.currentTime + 0.5); } catch (e) { /* ignore */ } DR.src = null; }
  if (DR.amb) { DR.amb.forEach(n => { try { n.stop(AC.currentTime + 3); } catch (e) { /* ignore */ } }); DR.amb = null; }
  DR.gain = null; DR.on = false; if (!quiet) syncDock();
}

/* ============ METRONOME ============ */
const MT = { on: false, timer: null, next: 0, n: 0 };
function metTick() {
  const a = AC; const sub = parseFloat(S.cfg.metro.sub) || 1; const bar = S.cfg.metro.bar || 4;
  const taal = S.cfg.metro.taal && S.cfg.metro.taal !== 'click' && typeof TAALS !== 'undefined' ? TAALS[S.cfg.metro.taal] : null;
  const mv = volCurve(S.cfg.metro.vol == null ? 0.7 : S.cfg.metro.vol, 0.7); /* 70% = the old loudness */
  while (MT.next < a.currentTime + 0.12) {
    if (taal) {
      const n = taal.cells.length, m = MT.n % n, cell = taal.cells[m], beat = 60 / S.cfg.metro.bpm, ahead = Math.max(0, (MT.next - a.currentTime) * 1000);
      cell.forEach((bol, j) => tablaPlay(bol, MT.next + j * beat / cell.length, (m === 0 ? 1.15 : 0.95) * mv, beat / cell.length * 2.4));
      setTimeout(() => { if (typeof pulseMetro === 'function') pulseMetro(); if (typeof taalMark === 'function') taalMark(m); }, ahead);
      MT.next += beat; MT.n++; continue;
    }
    const tpb = Math.max(1, Math.round(bar * sub));
    const accent = MT.n % tpb === 0; const beatHit = sub >= 1 && MT.n % Math.round(sub) === 0;
    click(MT.next, accent ? 2000 : beatHit ? 1400 : 900, (accent ? 0.3 : beatHit ? 0.22 : 0.1) * mv);
    if (beatHit || sub < 1) setTimeout(() => { if (typeof pulseMetro === 'function') pulseMetro(); }, Math.max(0, (MT.next - a.currentTime) * 1000));
    MT.next += 60 / S.cfg.metro.bpm / sub; MT.n++;
  }
}
function metStart(at) {
  const a = ac(); metStop(true);
  MT.on = true; MT.next = at != null ? at : a.currentTime + 0.08; MT.n = 0;
  MT.timer = setInterval(metTick, 25); metTick(); syncDock();
}
function metStop(quiet) { if (MT.timer) clearInterval(MT.timer); MT.timer = null; MT.on = false; if (!quiet) syncDock(); }

/* ============ SEQUENCE PLAYER (alankar / ear) ============ */
const PL = { timers: [], on: false };
function plStop() {
  PL.timers.forEach(clearTimeout); PL.timers = []; PL.on = false; killVoices();
  (PL.clicks || []).forEach(n => { try { if (n.stop) n.stop(0); else if (n.disconnect) n.disconnect(); } catch (e) { /* ignore */ } }); PL.clicks = [];
}
// events: [{semi, beat, dur, amp}]  — o: {click, bar, onNote(e,i), onEnd()}
function plPlay(events, bpm, o) {
  o = o || {}; plStop();
  const a = ac(); PL.on = true; PL.clicks = [];
  const spb = 60 / bpm; const t0 = o.t0 != null ? o.t0 : a.currentTime + 0.12; let endB = 0;
  events.forEach((e, i) => {
    const t = t0 + e.beat * spb;
    tone(semiFreq(e.semi), t, Math.max(0.05, e.dur * spb * 0.96), e.amp == null ? 0.2 : e.amp);
    if (o.onNote) PL.timers.push(setTimeout(() => o.onNote(e, i), Math.max(0, (t - a.currentTime) * 1000)));
    endB = Math.max(endB, e.beat + e.dur);
  });
  if (o.click) {
    const bar = o.bar || 4;
    for (let b = 0; b < endB; b++) click(t0 + b * spb, b % bar === 0 ? 2000 : 1400, b % bar === 0 ? 0.28 : 0.18, PL.clicks);
  }
  PL.timers.push(setTimeout(() => { PL.on = false; if (o.onEnd) o.onEnd(); }, (t0 + endB * spb - a.currentTime) * 1000 + 80));
}

/* ============ MIC + PITCH DETECTION (YIN) ============ */
const Mic = { on: false, stream: null, src: null, an: null, buf: null, timer: null, subs: new Set(), recent: [] };
const _yin = new Float32Array(2048);
/* YIN with adaptive threshold. Returns Hz or null; Mic.level = RMS of the last frame. */
function yinCore(buf, sr, accept, strict) {
  const N = buf.length, half = N >> 1;
  const minTau = Math.max(2, Math.floor(sr / 1400)), maxTau = Math.min(half - 2, Math.floor(sr / 70));
  for (let tau = 1; tau <= maxTau + 1; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) { const x = buf[i] - buf[i + tau]; sum += x * x; }
    _yin[tau] = sum;
  }
  let run = 0; _yin[0] = 1;
  for (let tau = 1; tau <= maxTau + 1; tau++) { run += _yin[tau]; _yin[tau] = run ? _yin[tau] * tau / run : 1; }
  let tau = minTau, found = -1, gmin = minTau;
  for (; tau <= maxTau; tau++) {
    if (_yin[tau] < _yin[gmin]) gmin = tau;
    if (_yin[tau] < strict) { while (tau + 1 <= maxTau && _yin[tau + 1] < _yin[tau]) tau++; found = tau; break; }
  }
  if (found < 0) { if (_yin[gmin] < accept) found = gmin; else return null; }   // breathy / soft voice: accept the best dip if clear enough
  tau = found; const d = _yin[tau];
  const x0 = _yin[tau - 1], x1 = _yin[tau], x2 = _yin[tau + 1];
  const den = x0 + x2 - 2 * x1; const better = den ? tau + (x0 - x2) / (2 * den) : tau;
  return { f: sr / better, d: d };
}
function detectPitch(buf, sr) {
  const N = buf.length;
  let rms = 0; for (let i = 0; i < N; i++) rms += buf[i] * buf[i];
  rms = Math.sqrt(rms / N); Mic.level = rms; if (rms < Math.max(0.0022, Mic.gate || 0)) return null;
  let r = yinCore(buf, sr, 0.28, 0.15);
  if (!r) {
    /* LIP TRILL / rolling R: the loudness flutters 15-30 times a second, so one long window never looks periodic.
       Try shorter windows across the frame (one of them lands on an open-lips moment) and take the clearest. */
    const gate = Math.max(0.005, Mic.gate || 0);
    if (Mic.fbMiss) { Mic.fbMiss = 0; return null; }   /* nothing periodic last time: look only every other frame (saves battery) */
    const M = N >> 1, dec = Mic.dec && Mic.dec.length === M ? Mic.dec : (Mic.dec = new Float32Array(M)), sr2 = sr / 2;   /* half-rate copy: 4x cheaper */
    for (let i = 0; i < M; i++) dec[i] = 0.5 * (buf[2 * i] + buf[2 * i + 1]);
    for (const W of [1024, 768]) for (let off = 0; off + W <= M; off += W >> 1) {
      const w = dec.subarray(off, off + W); let e = 0; for (let i = 0; i < W; i++) e += w[i] * w[i];
      if (Math.sqrt(e / W) < gate * 1.2) continue;
      const q = yinCore(w, sr2, 0.36, 0.2); if (q && (!r || q.d < r.d)) r = q;
    }
  }
  if (!r) { Mic.fbMiss = 1; return null; }
  Mic.fbMiss = 0; Mic.conf = 1 - r.d; return r.f;
}
/* light smoothing: median of 3 and one-frame octave/jump rejection */
function micSmooth(st) {
  const h = Mic.h3 || (Mic.h3 = []);
  if (st == null) { Mic.miss = (Mic.miss || 0) + 1; if (Mic.miss > 4) h.length = 0; return Mic.miss <= 3 && h.length ? h[h.length - 1] : null; }
  Mic.miss = 0;
  if (h.length && Math.abs(st - h[h.length - 1]) > 5 && !Mic.jump) { Mic.jump = st; return h[h.length - 1]; }   // first jumpy frame: hold previous
  if (Mic.jump != null && Math.abs(st - Mic.jump) > 1.5 && Math.abs(st - h[h.length - 1]) > 5) { Mic.jump = st; return h[h.length - 1]; }
  Mic.jump = 0;
  h.push(st); if (h.length > 3) h.shift();
  return h.length === 3 ? h.slice().sort((a, b) => a - b)[1] : st;
}
function micTick() {
  if (!Mic.an) return;
  if (AC && AC.state !== 'running' && AC.state !== 'closed') { AC.resume().catch(() => { }); }
  Mic.an.getFloatTimeDomainData(Mic.buf);
  const f0 = detectPitch(Mic.buf, AC.sampleRate); const now = performance.now();
  const raw = f0 ? 12 * Math.log2(f0 / saFreq()) : null;
  const st = micSmooth(raw), f = st == null ? null : saFreq() * Math.pow(2, st / 12);
  Mic.recent.push({ t: now, st }); while (Mic.recent.length && now - Mic.recent[0].t > 10000) Mic.recent.shift();
  Mic.subs.forEach(fn => { try { fn(st, f, now); } catch (e) { console.error(e); } });
}
async function micOn() {
  if (Mic.on) return true;
  try {
    const a = ac(); if (a.state === 'suspended') await a.resume();
    if (!Mic.stream) {
      Mic.stream = await micStream();
      /* if the system takes the mic away (device unplugged, another app, Bluetooth switch) say so and try to get it back */
      Mic.stream.getAudioTracks().forEach(tr => {
        tr.onended = () => { if (!Mic.on) return; micOff(); toast('Mic disconnected. Reconnecting\u2026'); setTimeout(() => { micOn().then(ok => { if (ok) toast('Mic back on'); }); }, 600); };
        tr.onmute = () => { if (Mic.on) toast('The system muted the mic. Check other apps using it.'); };
      });
      { const tr = Mic.stream.getAudioTracks()[0]; Mic.label = tr ? tr.label : ''; }
      Mic.src = a.createMediaStreamSource(Mic.stream);
      Mic.an = a.createAnalyser(); Mic.an.fftSize = 4096; Mic.an.smoothingTimeConstant = 0; Mic.buf = new Float32Array(4096);
      // light clean-up chain: remove rumble below ~75 Hz, and (when noise reduction is on) hiss above the voice band
      const u = AU(); let last = Mic.src;
      if (u.ns > 0) { const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 75; hp.Q.value = 0.7; last.connect(hp); last = hp; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5000; lp.Q.value = 0.7; last.connect(lp); last = lp; Mic.nodes = [hp, lp]; }
      last.connect(Mic.an);
    }
    Mic.gate = AU().ns >= 2 ? Math.max(AU().gate || 0, 0.012) : 0;
    Mic.h3 = []; Mic.miss = 0; Mic.jump = 0; Mic.level = 0;
    Mic.on = true; Mic.timer = setInterval(micTick, 33); return true;
  } catch (e) {
    const n = e && e.name; toast(n === 'NotAllowedError' ? 'MIC BLOCKED: browser ke address bar me mic allow karo, phir dobara START MIC.' : n === 'NotFoundError' ? 'Koi mic nahi mila. Mic connect karo.' : 'MIC NAHI MILA: ' + ((e && e.message) || e)); return false;
  }
}
function micOff() {
  clearInterval(Mic.timer); Mic.timer = null; Mic.on = false; Mic.recent = [];
  if (Mic.stream) { Mic.stream.getTracks().forEach(t => t.stop()); Mic.stream = null; try { Mic.src.disconnect(); (Mic.nodes || []).forEach(n => n.disconnect()); } catch (e) { /* ignore */ } Mic.nodes = null; Mic.an = null; }
}
function micMedian(ms) {
  const now = performance.now();
  const v = Mic.recent.filter(r => r.st != null && now - r.t <= ms).map(r => r.st).sort((a, b) => a - b);
  return v.length >= 5 ? v[v.length >> 1] : null;
}

async function micRestart() { if (Mic.on) { micOff(); return micOn(); } }
