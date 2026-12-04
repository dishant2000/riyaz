'use strict';
/* ============ VOICE CLIPS: recorded-quality English voice for scale degrees and breath cues ============
   15 tiny mp3 per voice in voice/<set>/: d1 d2b d2 d3b d3 d4 d4s d5 d6b d6 d7b d7 (the 12 semitones as 1, flat 2, 2 ...), in, hold, out.
   Played through the same master chain as every other sound, so the master knob controls them. If a clip is missing the caller falls back to the browser voice. */
window.VoiceClips = (function () {
  const NAMES = ['d1', 'd2b', 'd2', 'd3b', 'd3', 'd4', 'd4s', 'd5', 'd6b', 'd6', 'd7b', 'd7'];
  const SETS = { michael: 'Male', heart: 'Female' };
  const cache = {}; let cur = null;
  const setId = () => (S.cfg && S.cfg.voiceSet === 'heart' ? 'heart' : 'michael');
  function load(key) {
    const id = setId() + '/' + key;
    return cache[id] || (cache[id] = fetch('voice/' + id + '.mp3').then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('missing')))).then(ab => ac().decodeAudioData(ab)).catch(() => { delete cache[id]; return null; }));
  }
  /* resolves true when the clip has finished, false if it could not be played (caller then uses the fallback) */
  function play(key, gain) {
    return load(key).then(buf => new Promise(res => {
      if (!buf) { res(false); return; }
      try {
        const a = ac(); stop();
        const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = gain || 1; s.connect(g); g.connect(MASTER);
        let done = false; const end = () => { if (done) return; done = true; if (cur === s) cur = null; res(true); };
        s.onended = end; cur = s; s.start(); setTimeout(end, buf.duration * 1000 + 400);
      } catch (e) { res(false); }
    }));
  }
  function stop() { try { if (cur) { cur.onended = null; cur.stop(); } } catch (e) { /* ignore */ } cur = null; }
  function preload() { NAMES.concat(['in', 'hold', 'out']).forEach(k => load(k)); }
  /* one shared chooser (Male / Female) used everywhere; every voice-bearing screen reads the same S.cfg.voiceSet */
  function bind(sel) {
    if (!sel) return; sel.innerHTML = Object.keys(SETS).map(k => '<option value="' + k + '"' + (setId() === k ? ' selected' : '') + '>' + SETS[k] + '</option>').join('');
    sel.onchange = () => { S.cfg.voiceSet = sel.value; save(); document.querySelectorAll('select.vcSel').forEach(x => { if (x !== sel) x.value = sel.value; }); play('d3'); };
  }
  return { bind: bind, play: play, stop: stop, preload: preload, names: NAMES, sets: SETS, setId: setId };
})();
