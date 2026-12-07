'use strict';
/* ============ CHIMES: sampled bell + chime (CC0, Versilian Community Sample Library) for timers ============
   bell  = Nepalese hand bell (sub timer end, stage end)    short / tick / long = hand chime (stage start, halfway + last seconds, session done)
   Plays through the master chain; if a sample cannot load, the older synth chime plays instead. */
window.Chime = (function () {
  const SEQ = { start: [['short', 0.9, 0]], half: [['tick', 0.7, 0]], tick: [['tick', 0.5, 0]], sub: [['bell', 1, 0]], end: [['bell', 1.1, 0], ['bell', 0.9, 0.55]], done: [['bell', 1, 0], ['long', 0.9, 0.5]] };
  const OLD = { start: () => SFX.play('stage'), half: () => SFX.play('cue', 520), tick: () => SFX.play('cue', 660), sub: () => SFX.play('subend'), end: () => SFX.play('stageend'), done: () => fanfare() };
  const cache = {};
  const load = k => cache[k] || (cache[k] = fetch('chime/' + k + '.mp3').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing')))).then(ab => ac().decodeAudioData(ab)).catch(() => { delete cache[k]; return null; }));
  function play(kind) {
    const seq = SEQ[kind]; if (!seq) return;
    try { const m = S.cfg && S.cfg.sfx && S.cfg.sfx.mode; if (m === 'off') return; } catch (e) { /* ignore */ }
    const vol = (() => { try { const v = S.cfg.sfx && S.cfg.sfx.vol; return v == null ? 1 : Math.max(0, Math.min(1.5, volCurve(v, 0.55))); } catch (e) { return 1; } })();
    const TKP = typeof TK !== 'undefined' && TK.state === 1;   /* a backing track is playing: let the chime cut through */
    if (TKP && typeof tkDuck === 'function') tkDuck(kind === 'tick' || kind === 'half' ? 1100 : 2600);
    Promise.all(seq.map(s => load(s[0]))).then(bufs => {
      if (bufs.some(b => !b)) { try { OLD[kind](); } catch (e) { /* ignore */ } return; }
      const a = ac(); if (a.state !== 'running') { try { a.resume(); } catch (e) { /* ignore */ } }
      seq.forEach((s, i) => { const src = a.createBufferSource(), g = a.createGain(); src.buffer = bufs[i]; g.gain.value = s[1] * vol * (TKP ? 1.7 : 1); src.connect(g); g.connect(MASTER); src.start(a.currentTime + 0.02 + s[2]); });
    });
  }
  function preload() { ['bell', 'short', 'tick', 'long'].forEach(load); }
  return { play: play, preload: preload };
})();
