/* Premium-feel UI sound design: everything is synthesised (free, offline, no samples).
   Soft envelopes, band-limited tones, tiny noise transients and a small procedural room reverb.
   Packs follow the visual style. Settings: S.cfg.sfx = { mode:'soft'|'full'|'off', vol:0..1, pack:'auto'|... } */
const SFX = (function () {
  const PACKS = { glass: 'Glass', relay: 'Studio relay', thud: 'Brutal thud', pop: 'Soft pop', chip: 'Terminal chip', paper: 'Paper', vice: 'Vice synth' };
  const AUTO = { brutal: 'thud', glass: 'glass', soft: 'pop', terminal: 'chip', paper: 'paper', vice: 'vice', studio: 'relay' };
  const cfg = () => { const c = (typeof S !== 'undefined' && S.cfg) || {}; return Object.assign({ mode: 'soft', vol: 0.55, pack: 'auto' }, c.sfx || {}); };
  const packName = () => { const c = cfg(); if (c.pack && c.pack !== 'auto' && PACKS[c.pack]) return c.pack; return AUTO[document.documentElement.getAttribute('data-style')] || 'glass'; };
  let CTX = null, BUS = null, REV = null, last = 0;
  function irBuffer(ctx, sec) {
    const n = Math.floor(ctx.sampleRate * sec), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (0.55 - 0.45 * k); d[i] = lp * Math.pow(1 - k, 2.6) * (i < 90 ? i / 90 : 1); } }
    return b;
  }
  function build(ctx, dest) {
    const bus = ctx.createGain(), rev = ctx.createConvolver(), wet = ctx.createGain(), hp = ctx.createBiquadFilter();
    hp.type = 'highpass'; hp.frequency.value = 90; rev.buffer = irBuffer(ctx, 1.25); wet.gain.value = 0.55;
    bus.connect(hp); hp.connect(dest); const send = ctx.createGain(); send.gain.value = 1; bus.connect(send); send.connect(rev); rev.connect(wet); wet.connect(hp);
    return { bus: bus, send: send };
  }
  function ready() {
    if (CTX) return true;
    try { CTX = ac(); const o = build(CTX, MASTER); BUS = o; return true; } catch (e) { return false; }
  }
  /* --- building blocks (ctx/bus passed in, so they also work offline) --- */
  function env(g, t, peak, a, d) { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function tone(X, o) {
    const ctx = X.ctx, t = X.t + (o.at || 0), g = ctx.createGain(), osc = ctx.createOscillator(); let node = osc;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.d * 0.6));
    if (o.det) osc.detune.value = o.det;
    const lpv = o.lp ? (X.soft ? Math.min(o.lp, 2600) : o.lp) : (X.soft ? 3000 : 0);
    if (lpv) { o = Object.assign({}, o, { lp: lpv }); const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lpTo) f.frequency.exponentialRampToValueAtTime(o.lpTo, t + o.d); f.Q.value = o.q || 0.7; osc.connect(f); node = f; }
    env(g, t, o.v * X.v, o.a || 0.003, o.d); node.connect(g); g.connect(X.bus.bus);
    if (o.rev) { const s = ctx.createGain(); s.gain.value = o.rev; g.connect(s); s.connect(X.bus.send); }
    osc.start(t); osc.stop(t + (o.a || 0.003) + o.d + 0.05);
  }
  function noise(X, o) {
    const ctx = X.ctx, t = X.t + (o.at || 0), len = Math.max(0.02, o.d + 0.02), n = Math.floor(ctx.sampleRate * len), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); src.buffer = b; f.type = o.ft || 'bandpass'; if (X.soft) { o = Object.assign({}, o, { f: Math.min(o.f, 2800), to: o.to ? Math.min(o.to, 2800) : o.to, ft: o.ft === 'highpass' ? 'bandpass' : o.ft }); } f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d); f.Q.value = o.q || 1;
    env(g, t, o.v * X.v, o.a || 0.001, o.d); src.connect(f); f.connect(g); g.connect(X.bus.bus);
    if (o.rev) { const s = ctx.createGain(); s.gain.value = o.rev; g.connect(s); s.connect(X.bus.send); }
    src.start(t); src.stop(t + len);
  }
  /* bell: sine partials with inharmonic ratios and shorter decay for higher ones (reads as glass / crystal / mallet) */
  function bell(X, f, at, v, dec, bright) {
    const P = [[1, 1, 1], [2.76, 0.42 * (bright || 1), 0.55], [5.4, 0.2 * (bright || 1), 0.32], [8.93, 0.09 * (bright || 1), 0.2]];
    P.forEach(p => tone(X, { f: f * p[0], at: at, v: v * p[1], a: 0.002, d: dec * p[2], rev: 0.5 }));
  }
  const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.5, E6: 1318.5, G4: 392, C4: 261.63, E4: 329.63 };
  /* --- sound library per pack --- */
  const L = {
    glass: {
      tap: X => { tone(X, { f: 2600, to: 1900, v: 0.22, d: 0.05, lp: 7000 }); noise(X, { f: 7000, q: 0.8, v: 0.05, d: 0.008, ft: 'highpass' }); },
      hot: X => { tone(X, { f: 1500, to: 1100, v: 0.22, d: 0.09, lp: 5000, rev: 0.3 }); tone(X, { f: 3000, to: 2300, v: 0.1, d: 0.05, at: 0.004 }); },
      on: X => { tone(X, { f: 1320, v: 0.16, d: 0.08, rev: 0.2 }); tone(X, { f: 1760, v: 0.14, d: 0.12, at: 0.05, rev: 0.3 }); },
      off: X => { tone(X, { f: 1760, v: 0.13, d: 0.07 }); tone(X, { f: 1175, v: 0.12, d: 0.1, at: 0.045, rev: 0.2 }); },
      success: X => { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => bell(X, f, i * 0.07, 0.2, 1.1)); },
      stage: X => { bell(X, NOTE.G5, 0, 0.22, 0.9); bell(X, NOTE.C6, 0.16, 0.22, 1.2); },
      ask: X => { bell(X, NOTE.E5, 0, 0.2, 0.8); bell(X, NOTE.C5, 0.14, 0.2, 1.1); },
      open: X => { noise(X, { f: 600, to: 2600, q: 0.7, v: 0.08, d: 0.16, a: 0.04, rev: 0.25 }); },
      close: X => { noise(X, { f: 2600, to: 500, q: 0.7, v: 0.07, d: 0.14, a: 0.03 }); },
      nav: X => { noise(X, { f: 900, to: 1800, q: 0.6, v: 0.04, d: 0.1, a: 0.03 }); },
      warn: X => { tone(X, { f: 392, v: 0.2, d: 0.12, lp: 1800 }); tone(X, { f: 330, v: 0.2, d: 0.18, at: 0.1, lp: 1800 }); },
      cue: (X, o) => { bell(X, o || 660, 0, 0.12, 0.45, 0.7); }
    },
    relay: {
      tap: X => { noise(X, { f: 3200, q: 1.1, v: 0.2, d: 0.012 }); tone(X, { f: 90, to: 55, v: 0.34, d: 0.05, lp: 400 }); tone(X, { f: 1900, type: 'square', v: 0.05, d: 0.004, lp: 3500 }); },
      hot: X => { noise(X, { f: 2600, q: 1, v: 0.25, d: 0.016 }); tone(X, { f: 80, to: 46, v: 0.45, d: 0.08, lp: 350 }); tone(X, { f: 1400, type: 'square', v: 0.06, d: 0.006, lp: 2800, at: 0.012 }); },
      on: X => { noise(X, { f: 3800, q: 1.2, v: 0.18, d: 0.01 }); tone(X, { f: 110, to: 70, v: 0.3, d: 0.05, lp: 450 }); tone(X, { f: 880, v: 0.06, d: 0.1, at: 0.02, lp: 2200 }); },
      off: X => { noise(X, { f: 2400, q: 1.2, v: 0.16, d: 0.01 }); tone(X, { f: 90, to: 56, v: 0.3, d: 0.05, lp: 400 }); },
      success: X => { [NOTE.C4, NOTE.E4, NOTE.G4, NOTE.C5].forEach((f, i) => { tone(X, { f: f, type: 'triangle', at: i * 0.085, v: 0.26, a: 0.006, d: 0.9, lp: 2600, lpTo: 700, rev: 0.45 }); tone(X, { f: f * 2, at: i * 0.085, v: 0.06, a: 0.004, d: 0.5, rev: 0.4 }); }); },
      stage: X => { [NOTE.G4, NOTE.C5].forEach((f, i) => tone(X, { f: f, type: 'triangle', at: i * 0.17, v: 0.28, a: 0.008, d: 0.9, lp: 2400, lpTo: 600, rev: 0.45 })); },
      ask: X => { [NOTE.E4, NOTE.C4].forEach((f, i) => tone(X, { f: f, type: 'triangle', at: i * 0.16, v: 0.28, a: 0.008, d: 0.8, lp: 2200, lpTo: 600, rev: 0.4 })); },
      open: X => { noise(X, { f: 300, to: 1400, q: 0.8, v: 0.1, d: 0.14, a: 0.03 }); tone(X, { f: 70, v: 0.2, d: 0.1, lp: 300, at: 0.1 }); },
      close: X => { noise(X, { f: 1400, to: 250, q: 0.8, v: 0.09, d: 0.12, a: 0.02 }); },
      nav: X => { noise(X, { f: 2000, q: 1, v: 0.1, d: 0.008 }); tone(X, { f: 100, to: 60, v: 0.2, d: 0.04, lp: 400 }); },
      warn: X => { tone(X, { f: 120, type: 'sawtooth', v: 0.16, d: 0.12, lp: 500 }); tone(X, { f: 100, type: 'sawtooth', v: 0.16, d: 0.18, at: 0.11, lp: 450 }); },
      cue: (X, o) => { tone(X, { f: o || 660, type: 'triangle', v: 0.2, d: 0.3, lp: 2400, lpTo: 800, rev: 0.3 }); }
    },
    thud: {
      tap: X => { tone(X, { f: 170, to: 70, v: 0.38, d: 0.07, lp: 700 }); noise(X, { f: 1800, q: 0.7, v: 0.08, d: 0.01 }); },
      hot: X => { tone(X, { f: 150, to: 52, v: 0.5, d: 0.12, lp: 600 }); noise(X, { f: 1500, q: 0.7, v: 0.12, d: 0.015 }); tone(X, { f: 520, type: 'square', v: 0.05, d: 0.05, lp: 1400, at: 0.01 }); },
      on: X => { tone(X, { f: 200, to: 120, v: 0.3, d: 0.06, lp: 800 }); tone(X, { f: 300, to: 180, v: 0.26, d: 0.08, at: 0.05, lp: 900 }); },
      off: X => { tone(X, { f: 180, to: 100, v: 0.3, d: 0.06, lp: 800 }); tone(X, { f: 110, to: 70, v: 0.26, d: 0.08, at: 0.05, lp: 700 }); },
      success: X => { [NOTE.C5, NOTE.G5].forEach((f, i) => { tone(X, { f: f, type: 'square', at: i * 0.1, v: 0.12, d: 0.4, lp: 2200, lpTo: 600, rev: 0.25 }); tone(X, { f: f / 2, type: 'sawtooth', at: i * 0.1, v: 0.1, d: 0.35, lp: 900 }); }); tone(X, { f: 90, to: 50, v: 0.4, d: 0.18, lp: 400 }); },
      stage: X => { tone(X, { f: 392, type: 'square', v: 0.12, d: 0.25, lp: 1800, lpTo: 500 }); tone(X, { f: 523, type: 'square', at: 0.14, v: 0.12, d: 0.4, lp: 1800, lpTo: 500, rev: 0.25 }); },
      ask: X => { tone(X, { f: 523, type: 'square', v: 0.12, d: 0.2, lp: 1600, lpTo: 500 }); tone(X, { f: 392, type: 'square', at: 0.14, v: 0.12, d: 0.35, lp: 1600, lpTo: 500 }); },
      open: X => { tone(X, { f: 140, to: 260, v: 0.2, d: 0.12, lp: 900 }); },
      close: X => { tone(X, { f: 260, to: 120, v: 0.2, d: 0.1, lp: 900 }); },
      nav: X => { tone(X, { f: 200, to: 110, v: 0.2, d: 0.05, lp: 700 }); },
      warn: X => { tone(X, { f: 110, type: 'square', v: 0.14, d: 0.1, lp: 500 }); tone(X, { f: 90, type: 'square', v: 0.14, d: 0.16, at: 0.1, lp: 450 }); },
      cue: (X, o) => { tone(X, { f: (o || 660) / 2, type: 'square', v: 0.12, d: 0.2, lp: 1200, lpTo: 400 }); }
    },
    pop: {
      tap: X => { tone(X, { f: 640, to: 430, v: 0.28, d: 0.07, lp: 3200, a: 0.004 }); },
      hot: X => { tone(X, { f: 520, to: 780, v: 0.26, d: 0.14, lp: 3800, a: 0.006, glide: 0.08, rev: 0.25 }); tone(X, { f: 1040, to: 1560, v: 0.08, d: 0.1, at: 0.01, a: 0.004 }); },
      on: X => { tone(X, { f: 560, to: 720, v: 0.25, d: 0.09, lp: 3000, a: 0.004 }); tone(X, { f: 840, v: 0.16, d: 0.12, at: 0.06, lp: 3000, a: 0.004, rev: 0.25 }); },
      off: X => { tone(X, { f: 720, to: 540, v: 0.22, d: 0.08, lp: 3000, a: 0.004 }); tone(X, { f: 480, v: 0.16, d: 0.11, at: 0.055, lp: 3000, a: 0.004 }); },
      success: X => { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => { tone(X, { f: f, at: i * 0.075, v: 0.22, a: 0.004, d: 0.55, lp: 4000, rev: 0.45 }); tone(X, { f: f * 2, at: i * 0.075, v: 0.05, a: 0.003, d: 0.3, rev: 0.4 }); }); },
      stage: X => { tone(X, { f: NOTE.G5, v: 0.24, d: 0.5, a: 0.005, lp: 3800, rev: 0.45 }); tone(X, { f: NOTE.C6, at: 0.15, v: 0.24, d: 0.8, a: 0.005, lp: 3800, rev: 0.5 }); },
      ask: X => { tone(X, { f: NOTE.E5, v: 0.24, d: 0.45, a: 0.005, lp: 3500, rev: 0.4 }); tone(X, { f: NOTE.C5, at: 0.14, v: 0.24, d: 0.7, a: 0.005, lp: 3500, rev: 0.45 }); },
      open: X => { tone(X, { f: 380, to: 700, v: 0.2, d: 0.16, lp: 2800, a: 0.01, rev: 0.2 }); },
      close: X => { tone(X, { f: 700, to: 380, v: 0.18, d: 0.14, lp: 2800, a: 0.01 }); },
      nav: X => { tone(X, { f: 500, to: 620, v: 0.12, d: 0.07, lp: 2600, a: 0.006 }); },
      warn: X => { tone(X, { f: 330, v: 0.22, d: 0.12, lp: 1600 }); tone(X, { f: 262, v: 0.22, d: 0.2, at: 0.1, lp: 1600 }); },
      cue: (X, o) => { tone(X, { f: o || 660, v: 0.2, d: 0.4, a: 0.005, lp: 3600, rev: 0.35 }); }
    },
    chip: {
      tap: X => { tone(X, { f: 990, type: 'square', v: 0.07, d: 0.035, lp: 3500 }); },
      hot: X => { tone(X, { f: 660, type: 'square', v: 0.08, d: 0.05, lp: 3500 }); tone(X, { f: 990, type: 'square', v: 0.08, d: 0.07, at: 0.05, lp: 3500 }); },
      on: X => { tone(X, { f: 880, type: 'square', v: 0.07, d: 0.04, lp: 3500 }); tone(X, { f: 1320, type: 'square', v: 0.07, d: 0.06, at: 0.045, lp: 3500 }); },
      off: X => { tone(X, { f: 1320, type: 'square', v: 0.07, d: 0.04, lp: 3500 }); tone(X, { f: 880, type: 'square', v: 0.07, d: 0.06, at: 0.045, lp: 3500 }); },
      success: X => { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6, NOTE.E6].forEach((f, i) => tone(X, { f: f, type: 'square', at: i * 0.06, v: 0.08, d: 0.12, lp: 3800, rev: 0.12 })); },
      stage: X => { tone(X, { f: 784, type: 'square', v: 0.09, d: 0.1, lp: 3500 }); tone(X, { f: 1046, type: 'square', at: 0.1, v: 0.09, d: 0.2, lp: 3500, rev: 0.12 }); },
      ask: X => { tone(X, { f: 659, type: 'square', v: 0.09, d: 0.1, lp: 3200 }); tone(X, { f: 523, type: 'square', at: 0.1, v: 0.09, d: 0.2, lp: 3200 }); },
      open: X => { tone(X, { f: 400, to: 1200, type: 'square', v: 0.06, d: 0.09, lp: 3000 }); },
      close: X => { tone(X, { f: 1200, to: 400, type: 'square', v: 0.06, d: 0.09, lp: 3000 }); },
      nav: X => { tone(X, { f: 740, type: 'square', v: 0.05, d: 0.03, lp: 3000 }); },
      warn: X => { tone(X, { f: 196, type: 'square', v: 0.09, d: 0.1, lp: 1500 }); tone(X, { f: 165, type: 'square', at: 0.1, v: 0.09, d: 0.16, lp: 1500 }); },
      cue: (X, o) => { tone(X, { f: o || 660, type: 'square', v: 0.08, d: 0.12, lp: 3200 }); }
    },
    paper: {
      tap: X => { noise(X, { f: 4800, q: 0.9, v: 0.16, d: 0.014 }); tone(X, { f: 130, to: 90, v: 0.16, d: 0.03, lp: 350 }); },
      hot: X => { noise(X, { f: 3600, q: 0.8, v: 0.2, d: 0.02 }); tone(X, { f: 120, to: 78, v: 0.24, d: 0.06, lp: 380 }); },
      on: X => { noise(X, { f: 5200, q: 1, v: 0.14, d: 0.012 }); noise(X, { f: 4200, q: 1, v: 0.12, d: 0.012, at: 0.05 }); },
      off: X => { noise(X, { f: 4200, q: 1, v: 0.12, d: 0.012 }); noise(X, { f: 3400, q: 1, v: 0.12, d: 0.014, at: 0.05 }); },
      success: X => { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => { tone(X, { f: f, type: 'triangle', at: i * 0.08, v: 0.22, a: 0.004, d: 0.5, lp: 3200, lpTo: 900, rev: 0.4 }); noise(X, { f: 6000, q: 1.5, v: 0.02, d: 0.01, at: i * 0.08, ft: 'highpass' }); }); },
      stage: X => { tone(X, { f: NOTE.G5, type: 'triangle', v: 0.24, d: 0.6, lp: 3000, lpTo: 900, rev: 0.4 }); tone(X, { f: NOTE.C6, type: 'triangle', at: 0.16, v: 0.24, d: 0.8, lp: 3000, lpTo: 900, rev: 0.45 }); },
      ask: X => { tone(X, { f: NOTE.E5, type: 'triangle', v: 0.24, d: 0.5, lp: 2800, lpTo: 800, rev: 0.4 }); tone(X, { f: NOTE.C5, type: 'triangle', at: 0.15, v: 0.24, d: 0.7, lp: 2800, lpTo: 800, rev: 0.4 }); },
      open: X => { noise(X, { f: 1200, to: 4200, q: 0.6, v: 0.09, d: 0.16, a: 0.05, ft: 'bandpass' }); },
      close: X => { noise(X, { f: 4200, to: 1000, q: 0.6, v: 0.08, d: 0.14, a: 0.04 }); },
      nav: X => { noise(X, { f: 2600, to: 5200, q: 0.6, v: 0.07, d: 0.09, a: 0.03 }); },
      warn: X => { tone(X, { f: 294, type: 'triangle', v: 0.22, d: 0.14, lp: 1400 }); tone(X, { f: 247, type: 'triangle', at: 0.11, v: 0.22, d: 0.2, lp: 1400 }); },
      cue: (X, o) => { tone(X, { f: o || 660, type: 'triangle', v: 0.2, d: 0.35, lp: 2800, lpTo: 900, rev: 0.3 }); }
    },
    vice: {
      tap: X => { tone(X, { f: 880, to: 600, type: 'sawtooth', v: 0.1, d: 0.08, lp: 3000, lpTo: 700 }); tone(X, { f: 1320, v: 0.06, d: 0.05, a: 0.002 }); },
      hot: X => { tone(X, { f: 440, to: 880, type: 'sawtooth', v: 0.14, d: 0.18, lp: 4200, lpTo: 900, glide: 0.1, rev: 0.35 }); tone(X, { f: 442, to: 884, type: 'sawtooth', v: 0.1, d: 0.18, lp: 4200, lpTo: 900, glide: 0.1, rev: 0.3 }); },
      on: X => { tone(X, { f: 660, type: 'sawtooth', v: 0.1, d: 0.1, lp: 3200, lpTo: 800, rev: 0.25 }); tone(X, { f: 990, type: 'sawtooth', at: 0.06, v: 0.1, d: 0.14, lp: 3200, lpTo: 800, rev: 0.3 }); },
      off: X => { tone(X, { f: 990, type: 'sawtooth', v: 0.09, d: 0.1, lp: 3200, lpTo: 800 }); tone(X, { f: 660, type: 'sawtooth', at: 0.055, v: 0.09, d: 0.14, lp: 3200, lpTo: 800, rev: 0.2 }); },
      success: X => { [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => { tone(X, { f: f, type: 'sawtooth', at: i * 0.075, v: 0.12, d: 0.7, lp: 3800, lpTo: 700, rev: 0.5 }); tone(X, { f: f * 1.005, type: 'sawtooth', at: i * 0.075, v: 0.1, d: 0.7, lp: 3800, lpTo: 700, rev: 0.5 }); }); },
      stage: X => { [NOTE.G5, NOTE.C6].forEach((f, i) => tone(X, { f: f, type: 'sawtooth', at: i * 0.16, v: 0.13, d: 0.8, lp: 3400, lpTo: 700, rev: 0.5 })); },
      ask: X => { [NOTE.E5, NOTE.C5].forEach((f, i) => tone(X, { f: f, type: 'sawtooth', at: i * 0.15, v: 0.13, d: 0.7, lp: 3000, lpTo: 650, rev: 0.45 })); },
      open: X => { noise(X, { f: 500, to: 3200, q: 0.8, v: 0.08, d: 0.2, a: 0.06, rev: 0.3 }); },
      close: X => { noise(X, { f: 3200, to: 400, q: 0.8, v: 0.07, d: 0.16, a: 0.03 }); },
      nav: X => { tone(X, { f: 700, to: 940, type: 'sawtooth', v: 0.05, d: 0.08, lp: 2400 }); },
      warn: X => { tone(X, { f: 220, type: 'sawtooth', v: 0.12, d: 0.12, lp: 900 }); tone(X, { f: 185, type: 'sawtooth', at: 0.11, v: 0.12, d: 0.2, lp: 800 }); },
      cue: (X, o) => { tone(X, { f: o || 660, type: 'sawtooth', v: 0.1, d: 0.4, lp: 3000, lpTo: 700, rev: 0.35 }); }
    }
  };
  function playOn(ctx, bus, packId, name, o, vol) {
    const P = L[packId] || L.glass, fn = P[name]; if (!fn) return;
    fn({ ctx: ctx, t: ctx.currentTime + 0.005, v: vol, bus: bus, soft: !!QUIET[name] || name === 'open' || name === 'close' }, o);
  }
  const TRIM = { tap: 1.1, hot: 1.25, on: 1.0, off: 1.0, nav: 1.5, open: 1.4, close: 1.4, cue: 1.6, warn: 1.3, success: 1, stage: 1, ask: 1 };
  const PACKTRIM = { chip: 2.6, paper: 1.9, vice: 1.9, glass: 1.0, relay: 1.15 };
  const QUIET = { tap: 1, hot: 1, on: 1, off: 1, nav: 1 };
  let _rs = 0;
  function play(name, o) {
    /* timer chimes: a SUB timer (one exercise) = quick bright ding-ding; a GLOBAL timer (a whole stage) = the long stage chime followed by the full rising arpeggio */
    if (name === 'subend') { play('cue', 880); setTimeout(() => play('cue', 1175), 170); return; }
    if (name === 'stageend') { play('stage'); setTimeout(() => play('success'), 700); return; }
    const c = cfg(); if (c.mode === 'off') return;
    if (c.mode === 'soft' && (name === 'nav' || name === 'open' || name === 'close')) return;
    if (!ready()) return;
    if (CTX.state !== 'running') { if (!_rs) { _rs = 1; try { CTX.resume().then(() => { _rs = 0; if (CTX.state === 'running') play(name, o); }).catch(() => { _rs = 0; }); } catch (e) { _rs = 0; } } return; }
    const now = performance.now(); if (QUIET[name] && now - last < 28) return; last = now;
    const TKP = typeof TK !== 'undefined' && TK.state === 1 && (name === 'cue' || name === 'stage' || name === 'success' || name === 'ask');   /* a backing track is playing: make timer chimes cut through */
    if (TKP && typeof tkDuck === 'function') tkDuck(name === 'cue' ? 1100 : 2600);
    let v = (TKP ? 1.7 : 1) * Math.min(1.4, volCurve(Math.max(0, Math.min(1, +c.vol)), 0.7)) * (c.mode === 'soft' && QUIET[name] ? 0.6 : 1) * 0.9 * (TRIM[name] || 1) * (PACKTRIM[packName()] || 1);
    if (QUIET[name] && ((typeof DR !== 'undefined' && DR.on) || (typeof MT !== 'undefined' && MT.on))) v *= 0.55;   // never fight the tanpura / metronome
    try { playOn(CTX, BUS, packName(), name, o, v); } catch (e) { /* ignore */ }
  }
  return { warm: ready, play: play, packs: PACKS, packName: packName, playOn: playOn, build: build, L: L };
})();

/* premium replacements for the old square-wave beeps used by timers and the breath pacer */
window.beep = function (f, d, v) { SFX.play('cue', f || 660); };
window.fanfare = function () { SFX.play('success'); };

/* wire up the UI */
(function () {
  const SEL = '.btn,nav#tabs button,.dock-row>button,.chip,.tcard,.stychip,.tk-open,.nav-extra';
  /* use real click (not pointerdown): phones only unlock audio on a genuine tap, and scrolls/hover must stay silent */
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest(SEL); if (!b || b.disabled) return;
    SFX.play(b.matches('.btn.big,.hero .btn.hot,#goBtn,#doneBtn,#a-play,.btn.hot') ? 'hot' : 'tap');
  }, true);
  document.addEventListener('change', e => { const t = e.target; if (t && t.type === 'checkbox') SFX.play(t.checked ? 'on' : 'off'); }, true);
  new MutationObserver(ms => { ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && n.classList && n.classList.contains('dlg-back')) SFX.play('open'); })); }).observe(document.body, { childList: true });
  /* build the sound engine while idle, so the first tap isn't the one that pays for it */
  const warm = () => { try { SFX.warm(); } catch (e) { /* ignore */ } };
  if (window.requestIdleCallback) requestIdleCallback(warm, { timeout: 3000 }); else setTimeout(warm, 1500);
  document.addEventListener('pointerdown', warm, { once: true, capture: true });
  window.sfxNav = () => SFX.play('nav');
  window.sfxWarn = () => SFX.play('warn');
})();
