'use strict';
/* ============ VOCAL ANATOMY · interactive vocal tract + formant voice synth ============
   LEARN → ANATOMY tab. Source–filter model:
   SOURCE  = vocal folds (pitch, thick/thin, breathy/pressed) → harmonic buzz + breath noise
   FILTER  = vocal tract (larynx height, soft palate, tongue, jaw, lips, twang) → formant resonances
   Public: window.VocalAnatomy = { mount(el) → stop(), acoustics, makeVoice, DEF } */
(function () {
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* all controls 0..1 except pitch (semitones from Sa) and vib (bool)
     lar 0 low → 1 high · vel 0 lowered (nasal) → 1 raised · tfb 0 back → 1 front · tht 0 low → 1 high
     jaw 0 closed → 1 open · lips 0 rounded → 1 spread · thick 0 thick/chest → 1 thin/head
     clos 0 breathy → 1 pressed · twang 0 → 1 · loud 0 → 1 */
  const DEF = { lar: 0.45, vel: 1, tfb: 0.35, tht: 0.3, jaw: 0.55, lips: 0.45, thick: 0.35, clos: 0.55, twang: 0.1, loud: 0.6, pitch: 0, vib: true };
  const KEYS = ['lar', 'vel', 'tfb', 'tht', 'jaw', 'lips', 'thick', 'clos', 'twang', 'loud', 'pitch'];

  /* ---------- acoustics: controls → formants + source settings ---------- */
  function acoustics(s) {
    const open = clamp(s.jaw * 0.62 + (1 - s.tht) * 0.38, 0, 1);
    const fr = s.tfb;
    const round = Math.max(0, 0.5 - s.lips) * 2, spread = Math.max(0, s.lips - 0.5) * 2;
    const scale = (0.86 + 0.28 * s.lar) * (1 - 0.07 * round + 0.05 * spread);
    let F = [240 + 620 * open, 720 + 1550 * fr - 180 * open * fr, 2350 + 450 * fr, 3300 + 150 * fr, 3950];
    F[1] *= 1 - 0.2 * round; F[2] *= 1 - 0.1 * round;
    F = F.map(f => f * scale);
    F[1] = Math.max(F[1], F[0] + 200);
    const nasal = clamp(1 - s.vel, 0, 1);
    const breath = Math.max(0, 0.55 - s.clos) / 0.55;
    const press = Math.max(0, s.clos - 0.55) / 0.45;
    const bwMul = 1 + 0.7 * breath;
    const BW = [70, 95, 170, 260, 330].map(b => b * bwMul);
    BW[0] *= 1 + 0.8 * nasal;
    const ring = clamp(0.6 * s.twang + 0.22 * (1 - s.lar) * s.clos, 0, 1);
    const A = [1, 0.85, 0.42, 0.22, 0.11];
    A[0] *= 1 - 0.45 * nasal;
    for (let i = 2; i < 5; i++) A[i] *= 1 + 0.75 * ring;
    const tilt = clamp(0.8 + 0.5 * s.thick + 0.9 * breath - 0.22 * press - 0.15 * s.loud, 0.6, 2.2);
    const noise = 0.01 + 0.45 * breath * breath + 0.025 * s.thick;
    return { F, BW, A, tilt, noise, nasal, ring, breath, press, open, round, spread };
  }
  /* rough output level of the filter bank for a given f0 (power sum over harmonics), used to even out loudness */
  function levelEst(a, f0, twang) {
    let p = 0, norm = 0;
    for (let n = 1; n <= 48; n++) {
      const f = n * f0; if (f > 6000) break;
      const h = 1 / Math.pow(n, a.tilt); norm += h * h;
      let g = 0;
      for (let i = 0; i < 5; i++) { const Q = a.F[i] / a.BW[i], r = f / a.F[i] - a.F[i] / f; g += a.A[i] / Math.sqrt(1 + Q * Q * r * r); }
      if (f < 600) g += 0.07;
      if (twang > 0) { const r = (f - 3000) / 900; g *= 1 + 1.0 * twang / (1 + r * r); }
      p += h * h * g * g;
    }
    return Math.sqrt(p / Math.max(norm, 1e-9)) + 0.3 * a.noise;
  }

  /* ---------- the voice: Web Audio graph (works in AudioContext and OfflineAudioContext) ---------- */
  function makeVoice(ctx, dest, hzOf) {
    hzOf = hzOf || (p => 155.56 * Math.pow(2, p / 12));
    const osc = ctx.createOscillator();
    const vibLfo = ctx.createOscillator(); vibLfo.frequency.value = 5.3;
    const vibG = ctx.createGain(); vibG.gain.value = 0;
    vibLfo.connect(vibG); vibG.connect(osc.detune);
    const srcG = ctx.createGain(); osc.connect(srcG);
    const len = Math.floor(ctx.sampleRate * 2), nb = ctx.createBuffer(1, len, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const nHp = ctx.createBiquadFilter(); nHp.type = 'bandpass'; nHp.frequency.value = 1200; nHp.Q.value = 0.4;
    const nG = ctx.createGain(); nG.gain.value = 0;
    noise.connect(nHp); nHp.connect(nG);
    const tract = ctx.createGain();
    const bands = [0, 1, 2, 3, 4].map(() => {
      const f = ctx.createBiquadFilter(); f.type = 'bandpass';
      const g = ctx.createGain(); srcG.connect(f); nG.connect(f); f.connect(g); g.connect(tract);
      return { f, g };
    });
    const bodyF = ctx.createBiquadFilter(); bodyF.type = 'lowpass'; bodyF.frequency.value = 380;
    const bodyG = ctx.createGain(); bodyG.gain.value = 0.07; srcG.connect(bodyF); bodyF.connect(bodyG); bodyG.connect(tract);
    const nasF = ctx.createBiquadFilter(); nasF.type = 'bandpass'; nasF.frequency.value = 260; nasF.Q.value = 3;
    const nasG = ctx.createGain(); nasG.gain.value = 0; srcG.connect(nasF); nasF.connect(nasG); nasG.connect(tract);
    const notch = ctx.createBiquadFilter(); notch.type = 'peaking'; notch.frequency.value = 950; notch.Q.value = 2; notch.gain.value = 0;
    const twP = ctx.createBiquadFilter(); twP.type = 'peaking'; twP.frequency.value = 3000; twP.Q.value = 1.3; twP.gain.value = 0;
    const mk = ctx.createGain(); mk.gain.value = 1;
    const out = ctx.createGain(); out.gain.value = 0;
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 3600; soft.Q.value = 0.5;
    const shelf = ctx.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 2600; shelf.gain.value = -4;
    tract.connect(notch); notch.connect(twP); twP.connect(shelf); shelf.connect(soft); soft.connect(mk); mk.connect(out); out.connect(dest);
    let an = null;
    try { an = ctx.createAnalyser(); an.fftSize = 2048; an.smoothingTimeConstant = 0.6; out.connect(an); } catch (e) { an = null; }
    let lastTilt = -1, on = false, started = false;
    function wave(tilt) {
      const N = 48, re = new Float32Array(N + 1), im = new Float32Array(N + 1);
      for (let n = 1; n <= N; n++) im[n] = 1 / Math.pow(n, tilt);
      osc.setPeriodicWave(ctx.createPeriodicWave(re, im));
      lastTilt = tilt;
    }
    function set(s, immediate) {
      const a = acoustics(s), t = ctx.currentTime, tc = immediate ? 0.001 : 0.06;
      const st = (p, v) => { if (immediate) p.value = v; else p.setTargetAtTime(v, t, tc); };
      if (Math.abs(a.tilt - lastTilt) > 0.03) wave(a.tilt);
      st(osc.frequency, hzOf(s.pitch));
      st(vibG.gain, s.vib ? 32 : 0);
      bands.forEach((b, i) => { st(b.f.frequency, a.F[i]); st(b.f.Q, a.F[i] / a.BW[i]); st(b.g.gain, a.A[i]); });
      st(nG.gain, a.noise);
      st(nasG.gain, a.nasal * 0.4);
      st(notch.gain, -11 * a.nasal);
      st(twP.gain, 5 * s.twang);
      /* makeup: keeps loudness roughly even across settings (tuned offline) */
      const mkv = clamp(1.5 / levelEst(a, hzOf(s.pitch), s.twang) * Math.pow(0.86 / a.tilt, 0.8), 0.5, 40) * (0.55 + 0.6 * s.loud) * (1 - 0.3 * s.thick);   /* thin folds (head voice) are lighter, not louder */
      st(mk.gain, mkv);
    }
    function start() { if (started) return; started = true; const t = ctx.currentTime; osc.start(t); noise.start(t); vibLfo.start(t); }
    function gate(v, att) {
      start();
      const t = ctx.currentTime; on = v;
      out.gain.cancelScheduledValues(t);
      out.gain.setValueAtTime(out.gain.value, t);
      if (v) out.gain.setTargetAtTime(0.32, t, att || 0.05); else out.gain.setTargetAtTime(0, t, 0.06);
    }
    function dispose() {
      gate(false);
      setTimeout(() => { try { osc.stop(); noise.stop(); vibLfo.stop(); } catch (e) { } try { out.disconnect(); } catch (e) { } }, 500);
    }
    return { set, gate, dispose, analyser: an, out, isOn: () => on };
  }

  /* ---------- content ---------- */
  const PARTS = [
    { id: 'lungs', name: 'Lungs & breath support', hi: 'Phephde / saans', ctrl: 'loud',
      what: 'The power source. Air pressure from the lungs, managed by the diaphragm, ribs and belly muscles, pushes air up through the vocal folds.',
      sound: 'Steady pressure gives a louder, more stable tone. Too much pressure forces the folds and sounds pushed.',
      feel: 'Hands on your belly and lower ribs: they widen as you breathe in and release slowly and steadily as you sing.',
      cue: '"Saans neeche se lo", "support karo" = steady breath pressure, not a tight throat.' },
    { id: 'trachea', name: 'Trachea (windpipe)', hi: 'Shwas-nali', ctrl: null,
      what: 'The tube that carries air from the lungs up to the larynx.',
      sound: 'It only carries air, but the buzz you feel in your chest on low notes is vibration spreading down through here and your ribs.',
      feel: 'Sing a low, relaxed "huh" and put a hand on your upper chest.', cue: '"Chest mein feel karo" = low, thick-fold singing you can feel here.' },
    { id: 'larynx', name: 'Larynx (voice box)', hi: 'Kanth / swar-yantra', ctrl: 'lar',
      what: 'A box of cartilage on top of the windpipe. The bump at the front is the Adam\'s apple (thyroid cartilage). It holds the vocal folds and can move up and down.',
      sound: 'Lower larynx = longer tube = darker, rounder, more "classical" tone. Higher larynx = shorter tube = brighter and thinner. Too high sounds pinched and strained; forced too low sounds swallowed and woofy.',
      feel: 'Touch your Adam\'s apple and swallow: it jumps up. Start a gentle yawn: it drops. For most singing it should stay free and fairly steady, near neutral.',
      cue: '"Larynx mat uthao", "gala mat chadhao" = do not let it ride up on high notes.' },
    { id: 'folds', name: 'Vocal folds (vocal cords)', hi: 'Swar-tantu', ctrl: 'thick',
      what: 'Two small folds of muscle and tissue inside the larynx. Air makes them vibrate hundreds of times per second, and that buzz becomes your voice. The gap between them is the glottis.',
      sound: 'Pitch is how fast they vibrate. Thick, short folds = chest voice (full, speech-like). Thin, stretched folds = head voice (light, flute-like). How firmly they close decides breathy, clear or pressed.',
      feel: 'Hum lightly and feel the buzz in your throat. Say "uh-oh" to feel them close and open.',
      cue: '"Chest se gaao / head mein jao" = thick vs thin folds. "Awaaz mein hawa hai" = they are not closing enough.' },
    { id: 'ta', name: 'Thyroarytenoid (TA) muscle', hi: 'TA · chest wali muscle', ctrl: 'thick',
      what: 'The muscle inside each vocal fold (its inner part is called the vocalis). It runs from the inside front of the thyroid cartilage back to the arytenoids.',
      sound: 'When TA works it makes the folds shorter and thicker, so they vibrate with more of their depth: chest voice, full and strong. It cannot take you very high on its own, and holding on to it too long while going up leads to strain or a crack.',
      feel: 'Say a firm, low "hey!" as if calling someone across the room. That solid, buzzy chest feeling is TA leading.',
      cue: '"Chest voice", "full voice", "chest ko upar mat kheencho" = how much TA is in charge.' },
    { id: 'ct', name: 'Cricothyroid (CT) muscle', hi: 'CT · pitch badhane wali muscle', ctrl: 'thick',
      what: 'A small muscle on the front of the larynx, between the thyroid cartilage and the cricoid ring below it. When it contracts it tilts the thyroid forward and down, like closing a visor.',
      sound: 'That tilt stretches the folds longer and thinner, which raises pitch and leads into head voice and falsetto. It is the main "pitch up" muscle. Going up, CT should take over from TA gradually.',
      feel: 'Put a fingertip in the small dip just below your Adam\'s apple. Slide from a low hum up to a high "whee": the dip narrows as CT tilts the cartilage.',
      cue: '"Head voice", "upar halka rakho", "stretch karo" = CT taking over.' },
    { id: 'aes', name: 'Twanger (aryepiglottic sphincter)', hi: 'Twang wala hissa', ctrl: 'twang',
      what: 'A ring of tissue just above the vocal folds that can narrow, like squeezing the neck of a funnel. Singers call the result "twang".',
      sound: 'Narrowing it creates a strong ring around 2 to 4 kHz, where the ear is most sensitive. The voice sounds bright, focused and louder without extra pushing. Too much sounds bratty.',
      feel: 'Imitate a duck quack, a crying baby or a cackling witch ("nya nya nya"). That edgy ring is the twanger narrowing.',
      cue: '"Awaaz aage laao", "mask mein gaao", "ring chahiye" usually means more twang, not more nose.' },
    { id: 'epi', name: 'Epiglottis', hi: 'Upjihvika', ctrl: null,
      what: 'A leaf-shaped flap above the larynx that folds down over the windpipe when you swallow, so food does not go into the lungs.',
      sound: 'It does not make sound itself. It sits at the top of the voice box, right where the twang area begins.',
      feel: 'Every swallow uses it.', cue: 'Teachers rarely mention it directly.' },
    { id: 'pharynx', name: 'Pharynx (throat tube)', hi: 'Gala / grasni', ctrl: 'tfb',
      what: 'The tube behind the tongue, running from the larynx up to the back of the nose. It is your biggest adjustable resonance space.',
      sound: 'A wide pharynx (larynx relaxed low, tongue root forward, soft palate up) sounds warm, round and open. A narrow one (tongue pulled back, larynx high) sounds tight, thin or choked.',
      feel: 'The start of a yawn widens it. Pulling your tongue back as if swallowing squeezes it.',
      cue: '"Gala kholo", "open throat" = widen this tube, without forcing the larynx down.' },
    { id: 'velum', name: 'Soft palate (velum) & uvula', hi: 'Komal taalu', ctrl: 'vel',
      what: 'The soft, movable back part of the roof of your mouth, ending in the little uvula. It works like a door between the mouth and the nose.',
      sound: 'Raised = door closed: the sound comes out of the mouth, clearer, with more space at the back. Lowered = door open: part of the sound goes into the nose and turns nasal or "honky". It has to lower for m, n and ng.',
      feel: 'Say "ng" (as in sing): palate down. Now say "ah" like the start of a yawn: palate up. Breathe in through a yawn and feel the cool spot at the back of your mouth.',
      cue: '"Palate uthao", "andar yawn feel karo", "naak se mat gaao" = raise this.' },
    { id: 'hard', name: 'Hard palate', hi: 'Kathor taalu', ctrl: null,
      what: 'The bony front part of the roof of the mouth. It does not move.',
      sound: 'The tongue shapes vowels against it. For "ee" the tongue comes very close to it.',
      feel: 'Slide your tongue tip back from your teeth: the ridge, then the hard palate, then it turns soft.', cue: '' },
    { id: 'nasal', name: 'Nasal cavity & sinuses ("mask")', hi: 'Naasika guha', ctrl: 'vel',
      what: 'The air spaces inside your nose and face, above the hard palate.',
      sound: 'Sound only flows in when the soft palate is lowered, adding a nasal colour. Singers often feel buzz in the face ("mask") when the voice is bright and ringing even with the palate up. That buzz is mostly twang and forward resonance, not air going through the nose.',
      feel: 'Hum "mm": strong buzz on lips and nose. Pinch your nose while singing "ah": if the sound changes, sound was leaking into the nose.',
      cue: '"Mask mein rakho" = buzzy forward ring. "Naak se gaa rahe ho" = soft palate too low.' },
    { id: 'tongue', name: 'Tongue', hi: 'Jeebh', ctrl: 'tht',
      what: 'A big muscle. The tip and blade shape words. The back and root sit right above the larynx and in front of the throat.',
      sound: 'Its height and front/back position create the vowels by resizing the mouth and throat spaces. A root pulled back squeezes the throat and darkens or chokes the tone, and root tension tugs on the larynx.',
      feel: 'Rest the tip behind your lower front teeth. Press gently under your chin with a thumb while singing: it should stay soft.',
      cue: '"Jeebh dheeli rakho", "jeebh aage" = release the tongue root.' },
    { id: 'jaw', name: 'Jaw (mandible)', hi: 'Jabda', ctrl: 'jaw',
      what: 'The lower jaw, hinged just in front of your ears.',
      sound: 'More opening = bigger mouth space = higher first resonance (F1): brighter, louder vowels, which high notes need. A clenched jaw makes everything small and tight.',
      feel: 'Fingers in front of your ears, then open: feel the hinge. Let it drop down and slightly back without forcing.',
      cue: '"Muh kholo", "jabda dheela chhodo" = let it hang open.' },
    { id: 'lips', name: 'Lips', hi: 'Honth', ctrl: 'lips',
      what: 'The end of the tube, like the bell of a trumpet.',
      sound: 'Rounding makes the tube longer and lowers the resonances: darker and warmer (oo, o). Spreading makes it shorter and raises them: brighter and thinner (smile, ee).',
      feel: 'Sing "ee", then slowly round into "oo" without moving your tongue: hear it darken.',
      cue: '"Vowel round karo", "itna smile mat karo" = less spread, more rounded.' }
  ];
  const PART = {}; PARTS.forEach(p => { PART[p.id] = p; });

  const CTRLS = [
    { k: 'thick', grp: 'src', name: 'Vocal folds (TA ↔ CT)', lo: 'Thick · TA (chest)', hi: 'Thin · CT (head)', part: 'ta' },
    { k: 'clos', grp: 'src', name: 'Fold closure', lo: 'Breathy', hi: 'Pressed', part: 'folds' },
    { k: 'loud', grp: 'src', name: 'Breath pressure', lo: 'Soft', hi: 'Strong', part: 'lungs' },
    { k: 'lar', grp: 'flt', name: 'Larynx', lo: 'Low', hi: 'High', part: 'larynx' },
    { k: 'vel', grp: 'flt', name: 'Soft palate', lo: 'Lowered · nasal', hi: 'Raised', part: 'velum' },
    { k: 'tfb', grp: 'flt', name: 'Tongue', lo: 'Back', hi: 'Front', part: 'tongue' },
    { k: 'tht', grp: 'flt', name: 'Tongue height', lo: 'Low', hi: 'High', part: 'tongue' },
    { k: 'jaw', grp: 'flt', name: 'Jaw', lo: 'Closed', hi: 'Open', part: 'jaw' },
    { k: 'lips', grp: 'flt', name: 'Lips', lo: 'Rounded', hi: 'Spread', part: 'lips' },
    { k: 'twang', grp: 'flt', name: 'Twang', lo: 'Off', hi: 'Full', part: 'aes' }
  ];

  const VOWELS = [
    { id: 'aa', lbl: 'aa', s: { tfb: 0.3, tht: 0.1, jaw: 0.8, lips: 0.5 } },
    { id: 'e', lbl: 'e', s: { tfb: 0.8, tht: 0.6, jaw: 0.4, lips: 0.6 } },
    { id: 'ee', lbl: 'ee', s: { tfb: 1, tht: 1, jaw: 0.15, lips: 0.75 } },
    { id: 'o', lbl: 'o', s: { tfb: 0.15, tht: 0.45, jaw: 0.45, lips: 0.2 } },
    { id: 'oo', lbl: 'oo', s: { tfb: 0.12, tht: 0.85, jaw: 0.15, lips: 0 } }
  ];

  const TEXTURES = [
    { lbl: 'Neutral', s: {}, txt: 'A relaxed, speech-like starting point. Everything near the middle.' },
    { lbl: 'Open & classical', s: { lar: 0.15, vel: 1, tfb: 0.25, tht: 0.2, jaw: 0.6, lips: 0.35, thick: 0.4, clos: 0.6, twang: 0.15 }, txt: 'Larynx relaxed low, soft palate up, wide throat, slightly rounded lips. Long tube, round and warm.' },
    { lbl: 'Bright twang', s: { lar: 0.6, twang: 1, clos: 0.72, lips: 0.7, tfb: 0.6, tht: 0.35, jaw: 0.5 }, txt: 'Twanger narrowed, lips a bit spread. A strong 3 kHz ring that cuts through a mix without shouting.' },
    { lbl: 'Nasal', s: { vel: 0 }, txt: 'Only the soft palate changed: it dropped, so sound leaks into the nose. Honky and muffled.' },
    { lbl: 'Breathy', s: { clos: 0.08, thick: 0.6, loud: 0.35 }, txt: 'Folds not fully closing, so air escapes with the tone. Soft and intimate, but it tires the voice if overused.' },
    { lbl: 'Pressed', s: { clos: 1, lar: 0.92, twang: 0.35, loud: 0.85, tfb: 0.2 }, txt: 'Folds squeezed hard and larynx riding high. Harsh and effortful. Hear it so you can avoid it.', warn: 1 },
    { lbl: 'Chest voice', s: { thick: 0, clos: 0.65, pitch: 0 }, txt: 'Thick folds, TA leading. Full, speech-like and strong in the lower range.' },
    { lbl: 'Head voice', s: { thick: 1, clos: 0.5, pitch: 9, loud: 0.5 }, txt: 'Thin, stretched folds at a higher pitch, CT leading. Light and flute-like.' },
    { lbl: 'Swallowed', s: { lar: 0, tfb: 0, tht: 0.5, lips: 0.1, jaw: 0.2, twang: 0 }, txt: 'Larynx pushed down, tongue pulled back, lips over-rounded. Dark and woofy. A common mistake when chasing "open throat".', warn: 1 },
    { lbl: 'Smile', s: { lips: 1, lar: 0.6, tfb: 0.6 }, txt: 'Spread lips and a slightly higher larynx. Bright and thin, the classic "pop smile" sound.' }
  ];

  const CUES = [
    { cue: '"Gala kholo" · open your throat', part: 'pharynx',
      a: { lbl: 'Tight throat', s: { lar: 0.85, tfb: 0.1, tht: 0.45, jaw: 0.2, clos: 0.85 } },
      b: { lbl: 'Open throat', s: { lar: 0.25, tfb: 0.35, tht: 0.2, jaw: 0.6, vel: 1, clos: 0.55 } },
      why: 'An open throat means a wide pharynx: larynx relaxed (not shoved down), tongue root forward, soft palate up. The tight version has the larynx high and the tongue pulled back, so the tube is short and narrow.' },
    { cue: '"Palate uthao" · lift the soft palate', part: 'velum',
      a: { lbl: 'Palate down', s: { vel: 0 } }, b: { lbl: 'Palate up', s: { vel: 1 } },
      why: 'Only one thing changes between these two. With the palate down, sound leaks into the nose. The "inner yawn" feeling lifts it and closes that door.' },
    { cue: '"Naak se mat gaao" · stop singing through your nose', part: 'nasal',
      a: { lbl: 'Nasal', s: { vel: 0.1, twang: 0 } }, b: { lbl: 'Forward, not nasal', s: { vel: 1, twang: 0.7 } },
      why: 'Brightness and nasality get confused. The first is the soft palate dropping. The second keeps the palate up and adds twang, which gives the forward "mask" buzz without the honk.' },
    { cue: '"Larynx neeche rakho" · don\'t let the larynx rise', part: 'larynx',
      a: { lbl: 'High larynx', s: { lar: 1 } }, b: { lbl: 'Neutral larynx', s: { lar: 0.35 } },
      why: 'A larynx that rides up shortens the tube, so the tone gets thin and pinched, especially on high notes. Neutral, not forced down, is the target.' },
    { cue: '"Awaaz aage laao" · bring the sound forward', part: 'aes',
      a: { lbl: 'Dull', s: { twang: 0, lar: 0.3, tfb: 0.2 } }, b: { lbl: 'Forward', s: { twang: 0.9, tfb: 0.55 } },
      why: '"Forward" or "in the mask" is mostly twang: the twanger narrows and boosts the 2 to 4 kHz ring. The sound does not literally move, it just gains energy where the ear is sharpest.' },
    { cue: '"Jabda dheela" · drop the jaw', part: 'jaw',
      a: { lbl: 'Clenched', s: { jaw: 0.08 } }, b: { lbl: 'Dropped', s: { jaw: 0.75 } },
      why: 'Opening the jaw raises F1, the first resonance. Vowels get bigger and brighter, and high notes need that space.' },
    { cue: '"Hawa mat milao" · too breathy', part: 'folds',
      a: { lbl: 'Breathy', s: { clos: 0.05 } }, b: { lbl: 'Clear', s: { clos: 0.6 } },
      why: 'With weak closure the folds leak air, so you hear hiss and fewer harmonics. Clear tone comes from firm but easy closure, not more push.' },
    { cue: '"Gala mat dabao" · don\'t squeeze', part: 'folds',
      a: { lbl: 'Squeezed', s: { clos: 1, lar: 0.9, tfb: 0.2 } }, b: { lbl: 'Easy', s: { clos: 0.58, lar: 0.45 } },
      why: 'Pressed folds plus a rising larynx sound harsh and wear the voice out. Easy closure keeps the clarity without the strain.' },
    { cue: '"Chest se / head mein" · chest vs head voice', part: 'folds',
      a: { lbl: 'Chest', s: { thick: 0, pitch: 0 } }, b: { lbl: 'Head', s: { thick: 1, pitch: 7, loud: 0.5 } },
      why: 'Registers are mostly about fold thickness. Thick folds give the full chest sound; thin, stretched folds give the lighter head sound.' },
    { cue: '"Vowel round karo" · tall, round vowel', part: 'lips',
      a: { lbl: 'Wide / spread', s: { lips: 0.95, jaw: 0.3 } }, b: { lbl: 'Tall / round', s: { lips: 0.2, jaw: 0.6 } },
      why: 'Spread lips and a small jaw make the tube short and wide: bright and thin. Rounding plus a dropped jaw lengthens it: warmer and fuller.' }
  ];

  const SWN = ['Sa', 'komal Re', 'Re', 'komal Ga', 'Ga', 'Ma', 'tivra Ma', 'Pa', 'komal Dha', 'Dha', 'komal Ni', 'Ni'];
  const swName = p => { const o = Math.floor(p / 12), n = SWN[((p % 12) + 12) % 12]; return n + (o < 0 ? ' (low)' : o > 0 ? ' (high)' : ''); };

  /* ---------- geometry ---------- */
  const OX = 40;   /* whole head shifted right to leave room for left labels */
  function rot(p, c, deg) { const a = deg * Math.PI / 180, x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)]; }
  function cr(pts, closed) {
    const n = pts.length, P = i => pts[closed ? (i + n) % n : clamp(i, 0, n - 1)], f = v => v.toFixed(1);
    let d = 'M' + f(pts[0][0]) + ',' + f(pts[0][1]);
    const last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += 'C' + f(c1[0]) + ',' + f(c1[1]) + ' ' + f(c2[0]) + ',' + f(c2[1]) + ' ' + f(p2[0]) + ',' + f(p2[1]);
    }
    return d + (closed ? 'Z' : '');
  }
  const sh = pts => pts.map(p => [p[0] + OX, p[1]]);
  const PIVOT = [262, 168];

  function geom(s) {
    const ly = lerp(20, -20, s.lar);
    const jd = -s.jaw * 12;
    const round = Math.max(0, 0.5 - s.lips) * 2, spread = Math.max(0, s.lips - 0.5) * 2;
    const lipX = -7 * round + 4 * spread;
    const R = p => rot(p, PIVOT, jd);
    const outline = [
      [205, 24], [160, 32], [130, 60], [122, 95], [116, 118], [104, 138], [91, 156], [97, 164], [108, 168],
      [102 + lipX, 178], [101 + lipX, 185], [117, 189.5],
      R([101 + lipX, 190]), R([103 + lipX, 201]), R([108, 213]), R([103, 228]), R([112, 244]), R([140, 254]), R([166, 262]),
      [174, 284 + ly * 0.3], [168, 306 + ly], [176, 322 + ly], [180, 360], [182, 424],
      [292, 424], [288, 330], [298, 250], [322, 200], [338, 140], [330, 80], [290, 36], [250, 22]
    ];
    const fr = s.tfb, ht = s.tht;
    const tip = R([118, 195 - 3 * ht]);
    const peak = rot([lerp(203, 150, fr), lerp(207, 175, ht)], PIVOT, jd * 0.7);
    const root = [lerp(238, 220, fr), 262 + ly * 0.45];
    const blade = R([lerp(tip[0], peak[0], 0.45) + 2, lerp(195, 180, ht * fr)]);
    const post = [lerp(peak[0], root[0], 0.6) + 5, lerp(peak[1], root[1], 0.42)];
    const tongue = [tip, blade, peak, post, root, [root[0] - 16, root[1] + 12], R([176, 240]), R([136, 216])];
    const velTip = [lerp(224, 241, s.vel), lerp(200, 152, s.vel)];
    const velMid = [lerp(216, 226, s.vel), lerp(186, 160, s.vel)];
    const pharW = clamp((248 - root[0]) / 28, 0, 1);
    const tilt = -9 * s.thick, TP = [236, 336];            /* CT tilts the thyroid forward/down around the cricothyroid joint */
    const Ff = rot([199, 316], TP, tilt), Bf = [233, 316];   /* fold front attaches to the thyroid, back to the arytenoid */
    return { ly, jd, outline, tongue, root, peak, velTip, velMid, pharW, R, lipX, tilt, TP, Ff, Bf };
  }

  /* ---------- language: English / Hinglish (own switch; lang.js skips this section via data-notr) ---------- */
  let LANG = 'en';
  try { LANG = localStorage.getItem('rz_va_lang') || ((typeof S !== 'undefined' && S.cfg && S.cfg.lang === 'hi') ? 'hg' : 'en'); } catch (e) { }
  const HG = {
    /* ui */
    '▶ SING': '▶ GAAO', '■ STOP': '■ RUKO', 'Pitch': 'Sur', 'Vibrato': 'Vibrato', 'Labels': 'Naam', 'Graph': 'Graph', 'Reset': 'Reset',
    'Move parts': 'Hisse hilao', 'Sounds': 'Awaaz ke rang', 'Teacher': 'Teacher', 'Crack': 'Crack', 'All parts': 'Saare hisse',
    'Vocal folds from above (slowed way down)': 'Swar-tantu upar se (bahut slow karke)',
    'Resonance peaks (formants). F1 ≈ jaw & tongue height · F2 ≈ tongue front/back · ring ≈ twang': 'Resonance ki chotiyaan (formants). F1 ≈ jabda & jeebh ki oonchaai · F2 ≈ jeebh aage/peeche · ring ≈ twang',
    'VOWELS': 'VOWELS (SWAR)', 'SOURCE · VOCAL FOLDS': 'SOURCE · SWAR-TANTU', 'FILTER · THROAT, MOUTH, NOSE': 'FILTER · GALA, MUH, NAAK',
    'Tap a texture: the parts jump to that setting and it sings. Watch which sliders move.': 'Koi rang tap karo: hisse us setting pe chale jaate hain aur gaana shuru. Dekho kaunse sliders hile.',
    'Back to neutral.': 'Wapas neutral pe.',
    'Tap ✗ then ✓ and listen to the difference. "Which part?" shows the part in the drawing.': 'Pehle ✗ phir ✓ tap karo aur farak suno. "Kaunsa hissa?" drawing mein wo hissa dikhata hai.',
    'Which part?': 'Kaunsa hissa?', 'what is this?': 'ye kya hai?',
    'Tap a name (or any part of the drawing) to learn what it is and what it does to your sound.': 'Kisi naam pe (ya drawing ke kisi hisse pe) tap karo, jaano wo kya hai aur awaaz pe kya karta hai.',
    'The synth is a simplified model of a voice (a buzz shaped by five resonances), built to make each change easy to hear. A real voice is richer, but every change goes the same direction.': 'Ye synth awaaz ka ek saada model hai (ek buzz jise paanch resonance shape karti hain), taaki har badlaav aasaani se sunai de. Asli awaaz isse bhari hoti hai, par har badlaav ki disha wahi hai.',
    'Sound:': 'Awaaz:', 'Feel it:': 'Mehsoos karo:', 'Teacher says:': 'Teacher kehte hain:', 'Slider:': 'Slider:',
    'You are hearing:': 'Abhi sun rahe ho:', 'an in-between vowel': 'beech ka koi vowel', 'on': 'sur',
    'Everything near neutral. Move one slider at a time and hear one change.': 'Sab kuch neutral ke paas. Ek-ek slider hilao aur ek-ek badlaav suno.',
    'front': 'aage', 'FRONT': 'AAGE', 'BACK': 'PEECHE',
    /* svg labels */
    'Nasal cavity': 'Naak ki guha', 'Hard palate': 'Kathor taalu', 'Soft palate': 'Komal taalu', 'Tongue': 'Jeebh', 'Pharynx': 'Gala (pharynx)',
    'Epiglottis': 'Epiglottis', 'Twanger': 'Twanger', 'Vocal folds': 'Swar-tantu', 'Larynx': 'Larynx (kanth)', 'Trachea': 'Shwas-nali',
    'Lips': 'Honth', 'Jaw': 'Jabda', 'TA muscle': 'TA muscle', 'CT muscle': 'CT muscle',
    /* controls */
    'Vocal folds (TA ↔ CT)': 'Swar-tantu (TA ↔ CT)', 'Thick · TA (chest)': 'Mote · TA (chest)', 'Thin · CT (head)': 'Patle · CT (head)',
    'Fold closure': 'Folds ka band hona', 'Breathy': 'Hawa wali', 'Pressed': 'Dabi hui', 'Breath pressure': 'Saans ka zor', 'Soft': 'Halka', 'Strong': 'Tez',
    'Low': 'Neeche', 'High': 'Upar', 'Lowered · nasal': 'Neeche · nasal', 'Raised': 'Upar', 'Back': 'Peeche', 'Front': 'Aage',
    'Tongue height': 'Jeebh ki oonchaai', 'Closed': 'Band', 'Open': 'Khula', 'Rounded': 'Gol', 'Spread': 'Phaile', 'Twang': 'Twang', 'Off': 'Band', 'Full': 'Poora',
    /* textures */
    'Neutral': 'Neutral', 'Open & classical': 'Khula & classical', 'Bright twang': 'Bright twang', 'Nasal': 'Nasal',
    'Chest voice': 'Chest voice', 'Head voice': 'Head voice', 'Swallowed': 'Nigli hui', 'Smile': 'Smile',
    'A relaxed, speech-like starting point. Everything near the middle.': 'Dheela, bolne jaisa shuruaati point. Sab kuch beech mein.',
    'Larynx relaxed low, soft palate up, wide throat, slightly rounded lips. Long tube, round and warm.': 'Larynx dheela neeche, soft palate upar, chauda gala, honth thode gol. Lambi nali, gol aur garam awaaz.',
    'Twanger narrowed, lips a bit spread. A strong 3 kHz ring that cuts through a mix without shouting.': 'Twanger sikuda hua, honth thode phaile. 3 kHz ki tez ring jo bina chillaaye mix mein se nikal jaati hai.',
    'Only the soft palate changed: it dropped, so sound leaks into the nose. Honky and muffled.': 'Sirf soft palate badla: wo neeche aaya, to awaaz naak mein leak hoti hai. Honky aur dabi hui.',
    'Folds not fully closing, so air escapes with the tone. Soft and intimate, but it tires the voice if overused.': 'Folds poore band nahi ho rahe, to sur ke saath hawa nikalti hai. Naram aur personal, par zyada use karo to awaaz thakti hai.',
    'Folds squeezed hard and larynx riding high. Harsh and effortful. Hear it so you can avoid it.': 'Folds zor se dabe aur larynx upar chadha hua. Kathor aur mehnat wali awaaz. Suno taaki isse bach sako.',
    'Thick folds, TA leading. Full, speech-like and strong in the lower range.': 'Mote folds, TA lead kar raha. Neeche ke range mein bhari, bolne jaisi aur mazboot.',
    'Thin, stretched folds at a higher pitch, CT leading. Light and flute-like.': 'Patle, khinche folds, oonchi pitch pe, CT lead kar raha. Halki aur bansuri jaisi.',
    'Larynx pushed down, tongue pulled back, lips over-rounded. Dark and woofy. A common mistake when chasing "open throat".': 'Larynx neeche dabaya, jeebh peeche khinchi, honth zyada gol. Dark aur woofy. "Open throat" ke chakkar mein ye galti aam hai.',
    'Spread lips and a slightly higher larynx. Bright and thin, the classic "pop smile" sound.': 'Phaile honth aur thoda uncha larynx. Bright aur patli, classic "pop smile" sound.',
    /* cue buttons */
    'Tight throat': 'Tight gala', 'Open throat': 'Khula gala', 'Palate down': 'Palate neeche', 'Palate up': 'Palate upar', 'Forward, not nasal': 'Aage, par nasal nahi',
    'High larynx': 'Uncha larynx', 'Neutral larynx': 'Neutral larynx', 'Dull': 'Dabi', 'Forward': 'Aage', 'Clenched': 'Bheencha', 'Dropped': 'Neeche gira',
    'Clear': 'Saaf', 'Squeezed': 'Dabaya', 'Easy': 'Aaram se', 'Chest': 'Chest', 'Head': 'Head', 'Wide / spread': 'Chauda / phaila', 'Tall / round': 'Lamba / gol',
    /* TA ↔ CT */
    'TA ↔ CT · WHY THE VOICE CRACKS': 'TA ↔ CT · AWAAZ CRACK KYUN HOTI HAI',
    'Crack (TA lets go)': 'Crack (TA ne chhoda)', 'Strain (chest pulled up)': 'Strain (chest upar kheencha)', 'Smooth mix': 'Smooth mix',
    'TA · chest': 'TA · chest', 'CT · head': 'CT · head',
    'Press a glide to hear a slide from low to high.': 'Glide dabao aur neeche se upar tak slide suno.',
    'TA leading (chest)': 'TA lead kar raha hai (chest)',
    'TA holding on… CT pulling harder': 'TA pakde hue hai… CT aur zor se kheench raha hai',
    'CRACK! TA let go and CT took over in one jump': 'CRACK! TA ne chhoda aur CT ne ek jhatke mein control le liya',
    'CT leading (head / falsetto)': 'CT lead kar raha hai (head / falsetto)',
    'TA dragged too high: larynx rising, folds pressed (strain)': 'TA ko bahut upar kheencha: larynx chadh raha hai, folds dabe hue (strain)',
    'Hand-over: TA easing off, CT taking more (mix)': 'Haath badal rahe hain: TA dheela, CT zyada le raha hai (mix)',
    'Practice through the break': 'Break ke aar-paar practice',
    'Slide on "ng" or a lip trill from low to high, lightly. The small, easy sound lets CT take over without TA fighting.': '"ng" ya lip trill pe neeche se upar halka slide karo. Chhoti, aasaan awaaz mein CT bina TA se lade control le leta hai.',
    'Get a little quieter as you approach the break instead of pushing harder.': 'Break ke paas aate hue zor badhaane ki jagah thoda dheema gaao.',
    'Let the vowel narrow slightly through the break (aa → uh, ee → ih).': 'Break ke dauraan vowel ko thoda patla hone do (aa → uh, ee → ih).',
    'Keep the larynx steady: in the drawing it should not shoot up.': 'Larynx steady rakho: drawing mein wo upar nahi bhaagna chahiye.',
    'A crack is not a failure. It shows exactly where the hand-over needs practice.': 'Crack haar nahi hai. Wo theek-theek batata hai ki haath badalne ki practice kahan chahiye.'
  };
  const HTML_HG = {
    intro: '<b>Tumhari awaaz = ek buzz + ek nali.</b> Swar-tantu buzz banate hain (<b>source</b>). Gala, muh aur naak use shape karte hain (<b>filter</b>). <b>GAAO</b> dabao, slider hilao, aur suno kya badla. Drawing ke kisi bhi hisse pe tap karo, uska naam aur kaam jaanne ke liye.',
    tacT: 'Pitch aur register do muscles ki kheenchataani se aate hain. <b>TA</b> (thyroarytenoid) folds ko chhota aur mota karta hai: chest voice. <b>CT</b> (cricothyroid) thyroid cartilage ko aage jhukaata hai aur folds ko khinchta hai: oonchi pitch, head voice. Upar jaate waqt CT ko dheere-dheere control lena chahiye. Agar TA zyada der pakde rahe aur phir achaanak chhod de, to awaaz palat jaati hai: yahi <b>crack</b> (break) hai. Agar TA ko zabardasti poora upar tak kheencho, to larynx chadhta hai aur gala sikudta hai: <b>strain</b>. Target hai aaram se haath badalna, jise <b>mix</b> kehte hain. Glide chalate waqt drawing mein larynx ko jhukte dekho.'
  };
  const HTML_EN = {
    intro: '<b>Your voice = a buzz + a tube.</b> The vocal folds make the buzz (the <b>source</b>). The throat, mouth and nose shape it (the <b>filter</b>). Press <b>SING</b>, move a slider and hear what changes. Tap any part of the drawing to learn its name and job.',
    tacT: 'Pitch and register come from two muscles pulling against each other. <b>TA</b> (thyroarytenoid) shortens and thickens the folds: chest voice. <b>CT</b> (cricothyroid) tilts the thyroid cartilage forward and stretches the folds: higher pitch, head voice. Going up, CT should take over little by little. If TA holds on too long and then suddenly lets go, the voice flips: that is the <b>crack</b> (the "break"). If you drag TA all the way up instead, the larynx rises and the throat squeezes: <b>strain</b>. The goal is a smooth hand-over, often called <b>mix</b>. Watch the larynx tilt in the drawing during a glide.'
  };
  const PH = {
    lungs: { name: 'Phephde aur saans ka support', what: 'Ye power source hai. Phephdon ki hawa ka pressure (jise diaphragm, pasliyaan aur pet ki muscles sambhalti hain) hawa ko swar-tantu ke beech se upar dhakelta hai.', sound: 'Steady pressure = tez aur stable awaaz. Zarurat se zyada pressure folds ko dabata hai aur awaaz dhakeli hui lagti hai.', feel: 'Haath pet aur neeche ki pasliyon pe rakho: saans lete waqt ye phailti hain, aur gaate waqt dheere-dheere, ek jaisi raftaar se wapas aati hain.', cue: '"Saans neeche se lo", "support karo" = hawa ka steady pressure, gala tight karna nahi.' },
    trachea: { name: 'Trachea (shwas-nali)', what: 'Wo nali jo phephdon se hawa larynx tak le jaati hai.', sound: 'Ye sirf hawa le jaati hai. Neeche ke suron pe seene mein jo vibration mehsoos hota hai, wo yahan se aur pasliyon tak phailta hai.', feel: 'Ek dheela, neecha "huh" gaao aur haath upar ke seene pe rakho.', cue: '"Chest mein feel karo" = neeche ke, mote folds wale sur jo yahan mehsoos hote hain.' },
    larynx: { name: 'Larynx (kanth / voice box)', what: 'Shwas-nali ke upar cartilage ka ek dabba. Aage ka ubhaar Adam\'s apple hai (thyroid cartilage). Iske andar swar-tantu hote hain, aur ye upar-neeche hil sakta hai.', sound: 'Neecha larynx = lambi nali = dark, gol, "classical" awaaz. Uncha larynx = chhoti nali = bright, patli awaaz. Bahut upar ho to awaaz dabi aur khinchi lagti hai; zabardasti bahut neeche dabao to nigli hui lagti hai.', feel: 'Adam\'s apple chhuo aur thook nigalo: ye upar uchhalta hai. Halki ubaasi (yawn) shuru karo: ye neeche aata hai. Gaate waqt ise free aur kaafi steady, beech mein rehna chahiye.', cue: '"Larynx mat uthao", "gala mat chadhao" = upar ke suron pe ise chadhne mat do.' },
    folds: { name: 'Swar-tantu (vocal folds / cords)', what: 'Larynx ke andar muscle aur tissue ki do chhoti pattiyan. Hawa inhe ek second mein saikdon baar kampaati hai, aur wahi buzz tumhari awaaz banti hai. Dono ke beech ki jagah ko glottis kehte hain.', sound: 'Pitch = ye kitni tezi se kaanpte hain. Mote, chhote folds = chest voice (bhari, bolne jaisi). Patle, khinche folds = head voice (halki, bansuri jaisi). Kitni mazbooti se band hote hain, usse awaaz breathy, saaf ya dabi hui banti hai.', feel: 'Halka sa hum karo aur gale pe buzz mehsoos karo. "uh-oh" bolo: folds band hote aur khulte mehsoos honge.', cue: '"Chest se gaao / head mein jao" = mote vs patle folds. "Awaaz mein hawa hai" = folds poore band nahi ho rahe.' },
    ta: { name: 'Thyroarytenoid (TA) muscle', what: 'Har swar-tantu ke andar wali muscle (iske andar ke hisse ko vocalis kehte hain). Ye thyroid cartilage ke aage ke andar se peeche arytenoids tak jaati hai.', sound: 'TA kaam kare to folds chhote aur mote hote hain aur apni poori gehraai se kaanpte hain: chest voice, bhari aur mazboot. Akele ye bahut upar nahi le ja sakti, aur upar jaate waqt ise zyada der pakde rakho to strain ya crack aata hai.', feel: 'Kamre ke us paar kisi ko bulaane jaisa ek mazboot, neecha "hey!" bolo. Wo thos, buzz wala chest feel TA ka hai.', cue: '"Chest voice", "full voice", "chest ko upar mat kheencho" = TA kitna control mein hai.' },
    ct: { name: 'Cricothyroid (CT) muscle', what: 'Larynx ke aage ek chhoti muscle, thyroid cartilage aur uske neeche ke cricoid ring ke beech. Ye sikudti hai to thyroid aage-neeche jhukta hai, jaise helmet ka visor band ho.', sound: 'Wo jhukaav folds ko lamba aur patla khinchta hai, jisse pitch badhti hai aur awaaz head voice aur falsetto ki taraf jaati hai. Pitch badhaane wali main muscle yahi hai. Upar jaate waqt CT ko dheere-dheere TA se control lena chahiye.', feel: 'Adam\'s apple ke theek neeche ke chhote gaddhe pe ungli rakho. Neeche ke hum se upar ke "whee" tak slide karo: CT cartilage jhukaata hai to wo gaddha chhota hota hai.', cue: '"Head voice", "upar halka rakho", "stretch karo" = CT control le raha hai.' },
    aes: { name: 'Twanger (aryepiglottic sphincter)', what: 'Swar-tantu ke theek upar tissue ka ek chhalla jo sikud sakta hai, jaise funnel ki gardan dabaana. Singers iske nateeje ko "twang" kehte hain.', sound: 'Ise sikodne se 2 se 4 kHz ke aas-paas tez ring banti hai, jahan kaan sabse sensitive hai. Awaaz bina zyada zor ke bright, focused aur tez lagti hai. Zyada ho jaaye to chidchidi lagti hai.', feel: 'Batakh ki "quack", rote bachche ki awaaz, ya chudail ki hansi ("nya nya nya") ki nakal karo. Wo dhaar wali ring twanger se aati hai.', cue: '"Awaaz aage laao", "mask mein gaao", "ring chahiye" ka matlab zyada-tar twang hai, naak nahi.' },
    epi: { name: 'Epiglottis', what: 'Larynx ke upar patte jaisa dhakkan jo nigalte waqt shwas-nali pe jhuk jaata hai, taaki khaana phephdon mein na jaaye.', sound: 'Ye khud awaaz nahi banata. Ye voice box ke upar wahin baitha hai jahan se twang wala hissa shuru hota hai.', feel: 'Har baar nigalne pe ye kaam karta hai.', cue: 'Teachers iska seedha zikr kam karte hain.' },
    pharynx: { name: 'Pharynx (gale ki nali)', what: 'Jeebh ke peeche ki nali, larynx se naak ke peeche tak. Ye tumhari sabse badi adjustable resonance space hai.', sound: 'Chaudi pharynx (larynx dheela neeche, jeebh ki jad aage, soft palate upar) = garam, gol, khuli awaaz. Patli pharynx (jeebh peeche khinchi, larynx upar) = tight, patli, ghuti hui awaaz.', feel: 'Ubaasi ki shuruaat ise chauda karti hai. Jeebh ko nigalne jaisa peeche kheencho to ye sikudti hai.', cue: '"Gala kholo", "open throat" = is nali ko chauda karo, larynx ko zabardasti neeche dabaaye bina.' },
    velum: { name: 'Soft palate (komal taalu) & uvula', what: 'Muh ki chhat ka naram, hilne wala peeche ka hissa, jiske aakhir mein chhota sa kauwa (uvula) latakta hai. Ye muh aur naak ke beech darwaaze jaisa hai.', sound: 'Upar = darwaaza band: awaaz muh se nikalti hai, saaf, peeche zyada jagah ke saath. Neeche = darwaaza khula: kuch awaaz naak mein jaati hai aur nasal ya "honky" ho jaati hai. m, n aur ng ke liye ise neeche aana hi padta hai.', feel: '"ng" bolo (jaise "sing" mein): palate neeche. Ab ubaasi ki shuruaat jaisa "aah" bolo: palate upar. Ubaasi lete hue saans andar lo aur muh ke peeche thandi jagah mehsoos karo.', cue: '"Palate uthao", "andar yawn feel karo", "naak se mat gaao" = ise upar uthao.' },
    hard: { name: 'Hard palate (kathor taalu)', what: 'Muh ki chhat ka aage wala haddi ka hissa. Ye hilta nahi.', sound: 'Jeebh iske saath milke vowels banati hai. "ee" mein jeebh iske bahut paas aa jaati hai.', feel: 'Jeebh ki nok daanton se peeche sarkao: pehle ubhaar, phir hard palate, phir wo naram ho jaata hai.', cue: '' },
    nasal: { name: 'Naak ki guha & sinus ("mask")', what: 'Naak aur chehre ke andar ki hawa wali jagahein, hard palate ke upar.', sound: 'Awaaz yahan tabhi jaati hai jab soft palate neeche ho, tab nasal rang aata hai. Bright, ringing awaaz mein singers ko chehre mein ("mask") buzz mehsoos hota hai, palate upar hone pe bhi. Wo buzz zyada-tar twang aur aage ki resonance hai, naak se hawa jaana nahi.', feel: '"mm" hum karo: honth aur naak pe tez buzz. "aah" gaate hue naak dabao: agar awaaz badli, to awaaz naak mein leak ho rahi thi.', cue: '"Mask mein rakho" = aage ki buzz wali ring. "Naak se gaa rahe ho" = soft palate bahut neeche.' },
    tongue: { name: 'Jeebh', what: 'Ek badi muscle. Nok aur blade shabd banate hain. Peeche ka hissa aur jad (root) seedhe larynx ke upar aur gale ke saamne hote hain.', sound: 'Iski oonchaai aur aage-peeche ki position muh aur gale ki jagah badal ke vowels banati hai. Jad peeche khinche to gala sikudta hai aur awaaz dark ya ghuti hui hoti hai, aur jad ka tension larynx ko kheenchta hai.', feel: 'Nok ko neeche ke aage ke daanton ke peeche tikao. Gaate waqt angoothe se thodi ke neeche halka dabao: wo naram rehna chahiye.', cue: '"Jeebh dheeli rakho", "jeebh aage" = jeebh ki jad dheeli chhodo.' },
    jaw: { name: 'Jabda (mandible)', what: 'Neeche ka jabda, jiska joint kaan ke theek aage hai.', sound: 'Zyada khulna = muh mein zyada jagah = pehli resonance (F1) upar: vowels bright aur tez, jo upar ke suron ko chahiye. Bheencha jabda sab kuch chhota aur tight kar deta hai.', feel: 'Ungliyan kaan ke aage rakho aur muh kholo: joint mehsoos hoga. Ise bina zor ke neeche aur thoda peeche girne do.', cue: '"Muh kholo", "jabda dheela chhodo" = ise latakne do.' },
    lips: { name: 'Honth', what: 'Nali ka aakhri sira, jaise trumpet ka munh.', sound: 'Gol karne se nali lambi hoti hai aur resonance neeche: dark aur garam (oo, o). Phailaane se nali chhoti aur resonance upar: bright aur patli (smile, ee).', feel: '"ee" gaao, phir jeebh hilaaye bina dheere-dheere "oo" mein honth gol karo: awaaz dark hoti sunai degi.', cue: '"Vowel round karo", "itna smile mat karo" = kam phailaav, zyada gol.' }
  };
  const CUE_HG = [
    'Khule gale ka matlab hai chaudi pharynx: larynx dheela (zabardasti neeche nahi), jeebh ki jad aage, soft palate upar. Tight version mein larynx upar aur jeebh peeche khinchi hai, to nali chhoti aur patli ho jaati hai.',
    'In dono mein sirf ek cheez badalti hai. Palate neeche ho to awaaz naak mein leak hoti hai. "Andar ki ubaasi" wala feel ise upar uthata hai aur wo darwaaza band karta hai.',
    'Brightness aur nasality mein log confuse hote hain. Pehla soft palate ka neeche aana hai. Doosra palate upar rakhta hai aur twang jodta hai, jisse bina honk ke aage wala "mask" buzz milta hai.',
    'Upar chadhta larynx nali ko chhota karta hai, to awaaz patli aur dabi hui ho jaati hai, khaaskar upar ke suron pe. Target neutral hai, zabardasti neeche nahi.',
    '"Aage" ya "mask mein" zyada-tar twang hai: twanger sikudta hai aur 2 se 4 kHz ki ring badhti hai. Awaaz sach mein kahin nahi jaati, bas wahan energy badhti hai jahan kaan sabse tez hai.',
    'Jabda kholne se F1 (pehli resonance) upar jaati hai. Vowels bade aur bright hote hain, aur upar ke suron ko wo jagah chahiye.',
    'Folds kamzori se band hon to hawa leak hoti hai: hawa ki seeti aur kam harmonics. Saaf awaaz mazboot par aasaan closure se aati hai, zyada dhakelne se nahi.',
    'Dabe folds aur upar chadhta larynx kathor sunai dete hain aur awaaz ko thaka dete hain. Aasaan closure saafi rakhta hai, bina strain ke.',
    'Register zyada-tar folds ki motaai ka khel hai. Mote folds (TA) = bhari chest sound; patle, khinche folds (CT) = halka head sound. Beech ka haath badalna "Crack" tab mein suno.',
    'Phaile honth aur chhota jabda nali ko chhota aur chauda karte hain: bright aur patla. Gol honth aur gira jabda use lamba karte hain: garam aur bhara.'
  ];
  const HELP = {
    spec: { en: ['The resonance graph, in simple words', [
        'Your voice is not one note. It is a buzz made of many notes stacked on top of each other (harmonics).',
        'Your mouth and throat make some of those notes louder and some softer. The curve shows which ones get louder.',
        'Each hill is a resonance (a "formant"). Left side = low and deep, right side = high and bright.',
        '<b>F1</b>, the first hill, follows the jaw and tongue height: open the jaw and F1 moves right.',
        '<b>F2</b>, the second hill, follows the tongue going front or back: "ee" pushes it far right, "oo" pulls it left.',
        'A hill around 3k is the "ring" (twang). A bigger hill there means the voice cuts through.',
        'While you sing, the grey bars are the real sound coming out.',
        '<b>Try it:</b> press SING, tap "aa" then "ee" and watch F2 jump to the right.']],
      hg: ['Resonance graph, aasaan bhasha mein', [
        'Tumhari awaaz ek akela sur nahi hai. Ye ek buzz hai jisme kai sur ek ke upar ek hote hain (harmonics).',
        'Muh aur gala inme se kuch suron ko tez aur kuch ko dheema karte hain. Ye curve dikhata hai ki kaunse tez hue.',
        'Har pahaadi ek resonance hai ("formant"). Baayan hissa = neecha aur gehra, daayan = uncha aur chamakdaar.',
        '<b>F1</b>, pehli pahaadi, jabde aur jeebh ki oonchaai ke saath chalti hai: jabda kholo to F1 daayein jaati hai.',
        '<b>F2</b>, doosri pahaadi, jeebh ke aage-peeche hone se chalti hai: "ee" use bahut daayein le jaata hai, "oo" baayein.',
        '3k ke paas ki pahaadi "ring" (twang) hai. Wahan badi pahaadi = awaaz mix mein se nikal jaati hai.',
        'Gaate waqt grey bars asli nikalti hui awaaz hain.',
        '<b>Try karo:</b> GAAO dabao, phir "aa" aur "ee" tap karo, aur F2 ko daayein koodte dekho.']] },
    folds: { en: ['Vocal folds from above', [
        'Imagine a tiny camera looking straight down your throat at the vocal folds.',
        '<b>Top = FRONT</b> (the Adam\'s apple side). <b>Bottom = BACK</b> (towards your neck and spine), where the two blue dots (arytenoids) sit.',
        'When you sing, the two white folds open and close hundreds of times a second. Here it is slowed way down so you can see it.',
        '<b>Breathy:</b> a gap stays open at the back. <b>Pressed:</b> the folds stay shut longer. <b>Head voice (thin):</b> the folds look longer and thinner.']],
      hg: ['Swar-tantu upar se', [
        'Socho ek chhota camera seedha gale ke andar neeche swar-tantu ko dekh raha hai.',
        '<b>Upar = AAGE</b> (Adam\'s apple ki taraf). <b>Neeche = PEECHE</b> (gardan aur reedh ki taraf), jahan do neele gole (arytenoids) hain.',
        'Gaate waqt do safed folds ek second mein saikdon baar khulte-band hote hain. Yahan bahut slow karke dikhaya hai taaki dikh sake.',
        '<b>Breathy:</b> peeche ek gap khula rehta hai. <b>Pressed:</b> folds zyada der band rehte hain. <b>Head voice (patle):</b> folds lambe aur patle dikhte hain.']] }
  };
  const T = s => (LANG === 'hg' && HG[s] != null) ? HG[s] : s;
  const PT = (p, k) => (LANG === 'hg' && PH[p.id] && PH[p.id][k] != null) ? PH[p.id][k] : p[k];
  const HT = k => (LANG === 'hg' ? HTML_HG : HTML_EN)[k];
  /* hear-panel lines: [english, hinglish] */
  const HL = {
    larLo: ['<b>Larynx low</b> → longer tube → darker, rounder tone', '<b>Larynx neeche</b> → lambi nali → dark, gol awaaz'],
    larLoX: [' (pushed this far it sounds swallowed)', ' (itna neeche dabaya to nigli hui lagti hai)'],
    larHi: ['<b>Larynx high</b> → shorter tube → brighter, thinner', '<b>Larynx upar</b> → chhoti nali → bright, patli'],
    larHiX: [', starting to sound pinched', ', dabi-dabi si hone lagi'],
    nasal: ['<b>Soft palate lowered</b> → sound leaks into the nose → nasal, honky', '<b>Soft palate neeche</b> → awaaz naak mein leak → nasal, honky'],
    twang: ['<b>Twang on</b> → strong 2–4 kHz ring → cuts through, "forward"', '<b>Twang on</b> → 2–4 kHz ki tez ring → mix mein se nikalti hai, "aage"'],
    breathy: ['<b>Folds not closing fully</b> → air in the tone → breathy, soft', '<b>Folds poore band nahi</b> → sur mein hawa → breathy, naram'],
    pressed: ['<b>Folds pressed</b> → harsh, effortful edge', '<b>Folds dabe hue</b> → kathor, mehnat wali dhaar'],
    thick: ['<b>Thick folds (TA leading)</b> → chest voice: full and speech-like', '<b>Mote folds (TA lead kar raha)</b> → chest voice: bhari, bolne jaisi'],
    thin: ['<b>Thin folds (CT leading)</b> → head voice: light and flute-like', '<b>Patle folds (CT lead kar raha)</b> → head voice: halki, bansuri jaisi'],
    round: ['<b>Lips rounded</b> → longer tube → darker, warmer', '<b>Honth gol</b> → lambi nali → dark, garam'],
    spread: ['<b>Lips spread</b> → shorter tube → brighter', '<b>Honth phaile</b> → chhoti nali → bright'],
    jaw: ['<b>Jaw nearly closed</b> → small mouth space → muffled, quiet', '<b>Jabda lagbhag band</b> → muh mein kam jagah → dabi, dheemi'],
    tback: ['<b>Tongue pulled back</b> → narrower throat, darker', '<b>Jeebh peeche khinchi</b> → patla gala, dark']
  };
  const H = k => HL[k][LANG === 'hg' ? 1 : 0];
  const TIPS = ['Slide on "ng" or a lip trill from low to high, lightly. The small, easy sound lets CT take over without TA fighting.', 'Get a little quieter as you approach the break instead of pushing harder.', 'Let the vowel narrow slightly through the break (aa → uh, ee → ih).', 'Keep the larynx steady: in the drawing it should not shoot up.', 'A crack is not a failure. It shows exactly where the hand-over needs practice.'];

  /* ---------- CSS (injected once) ---------- */
  const CSS = `
.va{display:flex;flex-direction:column;gap:10px;text-align:left;container-type:inline-size}
.va-head{display:flex;gap:8px;align-items:flex-start;justify-content:space-between}
.va-intro{flex:1;font-size:12.5px;line-height:1.5;color:var(--ink);padding:9px 11px;border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--hot) 6%,var(--paper))}
.va-intro b{color:var(--hot)}
.va-lang{display:flex;border:1px solid var(--line,rgba(128,128,128,.28));border-radius:99px;overflow:hidden;flex:none}
.va-lang button{border:0;background:transparent;color:var(--ink);font:inherit;font-size:11.5px;font-weight:700;padding:6px 10px;cursor:pointer}
.va-lang button.on{background:var(--hot);color:var(--on-hot,#fff)}
.va-top{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:12px;align-items:start}
.va-stage{border-radius:12px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--ink) 3%,var(--paper));padding:8px;display:flex;flex-direction:column;gap:7px;position:sticky;top:6px;z-index:3}
.va-svg{width:100%;height:auto;display:block;touch-action:manipulation}
.va-svg .va-skin{fill:color-mix(in srgb,#e9b98f 30%,var(--paper));stroke:color-mix(in srgb,var(--ink) 45%,transparent);stroke-width:1.4}
.va-svg .va-bone{fill:none;stroke:color-mix(in srgb,var(--ink) 38%,var(--paper));stroke-width:5;stroke-linecap:round}
.va-svg .va-spine rect{fill:color-mix(in srgb,var(--ink) 9%,var(--paper));stroke:color-mix(in srgb,var(--ink) 16%,transparent);stroke-width:.8}
.va-svg .va-wall{fill:none;stroke:color-mix(in srgb,#c96a72 70%,var(--ink));stroke-width:2;stroke-linecap:round}
.va-svg .va-tis{fill:color-mix(in srgb,#e0727c 62%,var(--paper));stroke:color-mix(in srgb,#b8505a 80%,var(--ink));stroke-width:1.2}
.va-svg .va-cart{fill:color-mix(in srgb,#8fb0dc 45%,var(--paper));stroke:color-mix(in srgb,#5a7fb5 85%,var(--ink));stroke-width:1.2}
.va-svg .va-mus{fill:color-mix(in srgb,#c2453f 72%,var(--paper));stroke:color-mix(in srgb,#8e2f33 80%,var(--ink));stroke-width:.8;transition:opacity .15s}
.va-svg .va-fold{stroke:color-mix(in srgb,#f3f0e8 70%,var(--ink));stroke-width:4;stroke-linecap:round}
.va-svg .va-nasal{fill:color-mix(in srgb,var(--ink) 7%,var(--paper));stroke:color-mix(in srgb,var(--ink) 25%,transparent);stroke-width:1}
.va-svg .va-tract{fill:color-mix(in srgb,#6a2c34 26%,var(--paper));stroke:none}
.va-svg .va-lip{fill:none;stroke:color-mix(in srgb,#c85d68 80%,var(--paper));stroke-width:3.2;stroke-linecap:round}
.va-svg .va-teeth{fill:#f7f4ec;stroke:color-mix(in srgb,var(--ink) 35%,transparent);stroke-width:.8}
.va-svg .va-glow{fill:var(--hot);pointer-events:none;transition:opacity .25s}
.va-svg .va-glow.b{fill:var(--blue,#4a8fe0)}
.va-svg .va-air{fill:none;stroke:var(--hot);stroke-width:2.2;stroke-dasharray:3 9;stroke-linecap:round;opacity:0;pointer-events:none}
.va.sing .va-svg .va-air{opacity:.85;animation:va-flow .7s linear infinite}
.va.sing .va-svg .va-air.n{animation-duration:.9s}
@keyframes va-flow{to{stroke-dashoffset:-24}}
.va-svg [data-part]{cursor:pointer}
.va-svg .va-sel{filter:drop-shadow(0 0 4px var(--hot))}
.va-svg .va-sel.va-tis,.va-svg .va-sel.va-cart,.va-svg .va-sel.va-nasal,.va-svg .va-sel.va-mus{stroke:var(--hot);stroke-width:2.4}
.va-svg .va-lbl text{font:600 13px system-ui,sans-serif;fill:var(--ink)}
.va-svg .va-lbl line{stroke:color-mix(in srgb,var(--ink) 35%,transparent);stroke-width:.8}
.va-svg .va-lbl circle{fill:var(--hot)}
.va-svg .va-lbl g.on text{fill:var(--hot)}
.va-svg.nolbl .va-lbl{display:none}
.va-svg.va-phone .va-lbl text{font-size:18px}
.va-svg.va-phone .va-lbl circle{r:3.4px}
.va-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.va-sing{display:inline-flex;align-items:center;gap:7px;padding:8px 16px;border-radius:99px;border:1px solid var(--hot);background:var(--hot);color:var(--on-hot,#fff);font:inherit;font-weight:800;font-size:13px;letter-spacing:.04em;cursor:pointer;flex:none}
.va.sing .va-sing{background:transparent;color:var(--hot)}
.va-chip{padding:5px 11px;border-radius:99px;border:1px solid var(--line,rgba(128,128,128,.28));background:color-mix(in srgb,var(--ink) 4%,var(--paper));color:var(--ink);font:inherit;font-size:11.5px;font-weight:650;cursor:pointer}
.va-chip.on{background:var(--hot);border-color:var(--hot);color:var(--on-hot,#fff)}
.va-chip.warn{border-style:dashed}
.va-pitch{flex:1;min-width:80px;accent-color:var(--hot)}
.va-mini{display:grid;grid-template-columns:110px minmax(0,1fr);gap:8px;align-items:stretch}
.va-mini figure{position:relative;margin:0;border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.2));background:color-mix(in srgb,var(--ink) 4%,var(--paper));padding:4px;display:flex;flex-direction:column;align-items:center}
.va-mini figcaption{font-size:9.5px;color:var(--mut);text-align:center;line-height:1.25;padding:2px}
.va-mini canvas{width:100%;height:96px;display:block}
.va-folds{width:100%;height:auto}
.va-folds .gl{fill:#2a1416}
.va-folds .fd{fill:color-mix(in srgb,#f3efe6 80%,var(--paper));stroke:#c98d93;stroke-width:1}
.va-folds .ar{fill:color-mix(in srgb,#8fb0dc 55%,var(--paper))}
.va-folds .fb{font:800 10px system-ui,sans-serif;fill:var(--ink);letter-spacing:.06em}
.va-i{position:absolute;top:4px;right:4px;z-index:2;width:22px;height:22px;border-radius:50%;border:1.5px solid var(--hot);background:var(--paper);color:var(--hot);font:800 12px/1 Georgia,serif;font-style:italic;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}
.va-i[data-help=folds]{top:-8px;right:-8px;width:20px;height:20px;font-size:11px}
.va-i:hover,.va-i.on{background:var(--hot);color:var(--on-hot,#fff)}
.va-card ul{margin:2px 0 0;padding-left:18px}
.va-card li{margin:2px 0}
.va-folds .rim{fill:color-mix(in srgb,#e0727c 55%,var(--paper))}
.va-side{display:flex;flex-direction:column;gap:10px;min-width:0}
.va-tabs{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.va-tabs::-webkit-scrollbar{display:none}
.va-tabs button{flex:none;border:1px solid var(--line,rgba(128,128,128,.28));background:transparent;color:var(--ink);font:inherit;font-size:12px;font-weight:750;padding:7px 12px;border-radius:99px;cursor:pointer;white-space:nowrap}
.va-tabs button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.va-pane{display:none;flex-direction:column;gap:10px;border-radius:12px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--ink) 3%,var(--paper));padding:10px}
.va-pane.on{display:flex}
.va-hear{font-size:12px;line-height:1.45;padding:8px 10px;border-radius:9px;background:color-mix(in srgb,var(--hot) 6%,var(--paper));border:1px solid var(--line,rgba(128,128,128,.2))}
.va-hear b{color:var(--hot)}
.va-hear ul{margin:4px 0 0;padding-left:16px}
.va-gh{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:var(--mut);display:flex;justify-content:space-between;gap:6px}
.va-ctl{display:flex;flex-direction:column;gap:1px}
.va-ctl-top{display:flex;justify-content:space-between;align-items:baseline;gap:6px}
.va-ctl-top b{font-size:12.5px}
.va-ctl-top button{border:0;background:none;color:var(--hot);font:inherit;font-size:11px;font-weight:700;cursor:pointer;padding:0}
.va-ctl input[type=range]{width:100%;accent-color:var(--hot);margin:3px 0;height:22px}
.va-ends{display:flex;justify-content:space-between;font-size:10.5px;color:var(--mut)}
.va-card{border-radius:10px;border:1px solid var(--hot);background:color-mix(in srgb,var(--hot) 7%,var(--paper));padding:10px 12px;font-size:12.5px;line-height:1.5;display:flex;flex-direction:column;gap:5px}
.va-card h4{margin:0;font-size:14px;padding-right:30px}
.va-card h4 small{font-weight:600;color:var(--mut);font-size:11.5px;margin-left:6px}
.va-card p{margin:0}
.va-card p b{color:var(--hot);font-weight:750}
.va-card{position:relative}
.va-card .x{position:absolute;top:6px;right:6px}
.va-cue{border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.22));background:var(--paper);padding:9px 10px;display:flex;flex-direction:column;gap:6px}
.va-cue b{font-size:13px}
.va-cue p{margin:0;font-size:12px;line-height:1.45;color:color-mix(in srgb,var(--ink) 85%,transparent)}
.va-ab{display:flex;gap:6px;flex-wrap:wrap}
.va-ab .va-chip[data-ab=a]::before{content:'✗ ';opacity:.7}
.va-ab .va-chip[data-ab=b]::before{content:'✓ ';opacity:.9}
.va-parts{display:grid;grid-template-columns:repeat(auto-fill,minmax(145px,1fr));gap:6px}
.va-parts .va-chip{text-align:left;border-radius:9px;padding:7px 9px}
.va-parts .va-chip small{display:block;font-weight:500;color:var(--mut);font-size:10.5px}
.va-parts .va-chip.on small{color:inherit;opacity:.85}
.va-note{font-size:11px;color:var(--mut);line-height:1.4}
.va-txt{font-size:12.5px;line-height:1.5}
.va-txt b{color:var(--hot)}
.va-tug{display:flex;height:22px;border-radius:99px;overflow:hidden;border:1px solid var(--line,rgba(128,128,128,.28));font-size:10.5px;font-weight:800;color:#fff}
.va-tug span{display:flex;align-items:center;padding:0 8px;white-space:nowrap;overflow:hidden;transition:flex-basis .08s linear}
.va-tug .ta{background:#c2453f}
.va-tug .ct{background:#5a7fb5;justify-content:flex-end}
.va-gst{font-size:12.5px;font-weight:750;min-height:1.5em}
.va-gst.crack{color:var(--hot);animation:va-shake .35s}
@keyframes va-shake{20%{transform:translateX(-4px)}40%{transform:translateX(4px)}60%{transform:translateX(-3px)}80%{transform:translateX(2px)}}
.va-tips{margin:0;padding-left:18px;font-size:12px;line-height:1.5}
.va .gl-s{display:none}
.va:not(.graph) .va-mini{display:none}
@media (max-width:780px){.va-top{grid-template-columns:1fr}}
@container (max-width:560px){
  .va-top{grid-template-columns:1fr}
  .va .va-stage{top:0;box-shadow:0 6px 14px -8px rgba(0,0,0,.35);background:var(--paper);gap:6px}
  .va .va-svg{max-height:36vh;width:auto;max-width:100%;margin:0 auto}
  .va .va-intro{font-size:12px;padding:8px 10px}
  .va .va-tabs{flex-wrap:wrap;overflow:visible;gap:5px}
  .va .va-glides{flex-wrap:nowrap}
  .va .va-glides .va-chip{flex:1;text-align:center;padding:8px 6px}
  .va .gl-l{display:none}
  .va .gl-s{display:inline}
  .va .va-tabs button{padding:7px 11px;font-size:12px}
}
@media (max-width:780px){
  .va .va-svg{max-height:31vh}
  .va .va-stage{padding:6px;gap:5px}
  .va .va-stage .va-row{gap:5px}
  .va .va-stage .va-chip{padding:4px 9px;font-size:11px}
  .va .va-sing{padding:6px 13px;font-size:12px}
  .va .va-mini{grid-template-columns:86px minmax(0,1fr);gap:6px}
  .va .va-folds .fb{font-size:13px}
  .va .va-mini figure{padding:2px}
  .va .va-mini canvas{height:54px}
  .va .va-mini figcaption{display:none}
}
@media (max-width:780px) and (max-height:700px){.va .va-svg{max-height:26vh}.va .va-mini canvas{height:44px}}
`;
  function injectCss() {
    const old = document.getElementById('va-css'); if (old && old.dataset.v === '12') return;
    if (old) old.remove();
    const st = document.createElement('style'); st.id = 'va-css'; st.dataset.v = '12'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ---------- static SVG skeleton ---------- */
  function svgHtml() {
    const spine = [];
    for (let y = 150; y < 420; y += 30) spine.push('<rect x="' + (262 + OX) + '" y="' + y + '" width="30" height="24" rx="5"/>');
    const LB = [
      ['nasal', 'Nasal cavity', 418, 104], ['hard', 'Hard palate', 418, 136], ['velum', 'Soft palate', 418, 166],
      ['tongue', 'Tongue', 418, 198], ['pharynx', 'Pharynx', 418, 230], ['epi', 'Epiglottis', 418, 262],
      ['aes', 'Twanger', 418, 292], ['folds', 'Vocal folds', 418, 320], ['larynx', 'Larynx', 418, 350], ['trachea', 'Trachea', 418, 396],
      ['lips', 'Lips', 6, 186], ['jaw', 'Jaw', 6, 256], ['ta', 'TA muscle', 6, 312], ['ct', 'CT muscle', 6, 346]
    ];
    const X = v => v + OX;
    return '<svg class="va-svg" viewBox="0 0 548 424" role="img" aria-label="Side view of the head and throat">' +
      '<path class="va-skin" id="vaOutline"/>' +
      '<path id="vaMouth" fill="color-mix(in srgb,#5a242b 70%,var(--paper))"/>' +
      '<g class="va-spine">' + spine.join('') + '</g>' +
      '<ellipse cx="' + X(142) + '" cy="108" rx="7" ry="3" fill="color-mix(in srgb,var(--ink) 55%,transparent)"/>' +
      '<path d="M' + X(318) + ',138 c10,-6 14,8 8,18 c-4,8 -10,6 -10,14" fill="none" stroke="color-mix(in srgb,var(--ink) 30%,transparent)" stroke-width="1.6"/>' +
      '<path class="va-nasal" data-part="nasal" d="' + cr(sh([[112, 150], [126, 128], [170, 120], [222, 128], [244, 146], [212, 158], [160, 162], [120, 166]]), true) + '"/>' +
      '<path class="va-tract" id="vaTract"/>' +
      '<path class="va-glow b" id="vaGNasal" d="' + cr(sh([[116, 150], [128, 132], [170, 125], [220, 132], [240, 147], [210, 155], [160, 159], [122, 162]]), true) + '" opacity="0"/>' +
      '<ellipse class="va-glow" id="vaGMask" cx="' + X(112) + '" cy="150" rx="26" ry="22" opacity="0" style="filter:blur(6px)"/>' +
      '<path class="va-glow" id="vaGPhar" opacity="0"/>' +
      '<ellipse class="va-glow" id="vaGOral" opacity="0"/>' +
      '<path class="va-wall" data-part="pharynx" d="M' + X(246) + ',132 C' + X(253) + ',180 ' + X(253) + ',262 ' + X(250) + ',340 L' + X(250) + ',424"/>' +
      '<path class="va-bone" data-part="hard" d="M' + X(114) + ',179 C' + X(140) + ',167 ' + X(182) + ',165 ' + X(211) + ',168"/>' +
      '<path class="va-tis" id="vaVel" data-part="velum"/>' +
      '<path class="va-teeth" d="M' + X(109) + ',180 l6,-1 l1,10 l-5,1 z"/>' +
      '<path class="va-teeth" id="vaLowT"/>' +
      '<path class="va-lip" id="vaLipU" data-part="lips"/><path class="va-lip" id="vaLipL" data-part="lips"/>' +
      '<g id="vaLar">' +
        '<rect class="va-cart" data-part="trachea" x="' + X(198) + '" y="350" width="38" height="110" rx="6"/>' +
        '<path d="' + [364, 380, 396, 412].map(y => 'M' + X(199) + ',' + y + ' h36').join(' ') + '" stroke="color-mix(in srgb,#5a7fb5 60%,transparent)" stroke-width="1.2"/>' +
        '<path class="va-cart" data-part="larynx" d="M' + X(192) + ',339 L' + X(239) + ',335 L' + X(241) + ',353 L' + X(199) + ',356 C' + X(194) + ',352 ' + X(191) + ',346 ' + X(192) + ',339 Z"/>' +
        '<path class="va-mus" id="vaCT" data-part="ct"/>' +
        '<g id="vaThy"><path class="va-cart" data-part="larynx" d="M' + X(184) + ',292 L' + X(220) + ',288 L' + X(236) + ',300 L' + X(238) + ',334 L' + X(190) + ',336 C' + X(186) + ',322 ' + X(180) + ',306 ' + X(184) + ',292 Z"/></g>' +
        '<path class="va-cart" data-part="larynx" d="M' + X(229) + ',306 L' + X(240) + ',319 L' + X(227) + ',320 Z"/>' +
        '<path class="va-tis" data-part="epi" d="M' + X(229) + ',292 C' + X(226) + ',278 ' + X(231) + ',264 ' + X(239) + ',258 C' + X(240) + ',270 ' + X(237) + ',284 ' + X(233) + ',294 Z"/>' +
        '<g data-part="aes"><path id="vaAesL" class="va-tis"/><path id="vaAesR" class="va-tis"/></g>' +
        '<path class="va-mus" id="vaTA" data-part="ta"/>' +
        '<line class="va-fold" id="vaFold" data-part="folds"/>' +
        '<ellipse cx="' + X(204) + '" cy="276" rx="12" ry="3.5" class="va-cart" opacity=".8"/>' +
      '</g>' +
      '<path class="va-tis" id="vaTongue" data-part="tongue"/>' +
      '<path class="va-air" id="vaAir"/>' +
      '<path class="va-air n" id="vaAirN"/>' +
      '<g class="va-lbl">' + LB.map(([id, t, x, y]) => {
        const tt = T(t), x1 = x < 100 ? x + tt.length * 6.7 + 4 : x - 6;
        return '<g data-part="' + id + '" data-lb="' + id + '"><line x1="' + x1.toFixed(0) + '" y1="' + (y - 4) + '"/><circle r="2.4"/><text x="' + x + '" data-x0="' + x + '" y="' + y + '">' + E(tt) + '</text></g>';
      }).join('') +
      '</g>' +
    '</svg>';
  }
  /* anchor point on each part for its label leader line */
  function anchors(g) {
    const ly = g.ly;
    return {
      nasal: [200, 140], hard: [180, 168], velum: g.velMid, tongue: [g.peak[0] + 4, g.peak[1] + 10], pharynx: [g.root[0] + (248 - g.root[0]) / 2, 236],
      epi: [236, 266 + ly], aes: [232, 304 + ly], folds: [g.Bf[0] - 2, 316 + ly], larynx: [237, 326 + ly], trachea: [236, 396],
      lips: g.R([104, 196]).map((v, i) => i ? v - 4 : v), jaw: g.R([118, 246]),
      ta: [(g.Ff[0] + g.Bf[0]) / 2 - 4, (g.Ff[1] + g.Bf[1]) / 2 + 3 + ly], ct: [198, 345 + ly]
    };
  }
  function foldsHtml() {
    return '<svg class="va-folds" viewBox="0 -8 120 140" aria-label="Vocal folds seen from above">' +
      '<ellipse class="rim" cx="60" cy="62" rx="44" ry="50"/>' +
      '<path class="gl" id="vaGl"/><path class="fd" id="vaFL"/><path class="fd" id="vaFR"/>' +
      '<circle class="ar" id="vaArL" r="7"/><circle class="ar" id="vaArR" r="7"/>' +
      '<text class="fb" x="60" y="5" text-anchor="middle">▲ ' + E(T('FRONT')) + '</text>' +
      '<text class="fb" x="60" y="128" text-anchor="middle">▼ ' + E(T('BACK')) + '</text>' +
    '</svg>';
  }

  /* ---------- mount ---------- */
  function mount(el) {
    injectCss();
    let st = Object.assign({}, DEF), sel = null, voice = null, singing = false, alive = true, raf = 0, tween = 0, labels = true, graph = true, pane = 'move';
    let root, Q, svg, cv, cx, glideMode = null;
    const hz = p => (typeof semiFreq === 'function' ? semiFreq(p) : 155.56 * Math.pow(2, p / 12));
    const ctrlHtml = c => '<div class="va-ctl"><div class="va-ctl-top"><b>' + E(T(c.name)) + '</b><button type="button" data-info="' + c.part + '" data-noic>' + E(T('what is this?')) + '</button></div>' +
      '<input type="range" min="0" max="1" step="0.01" data-k="' + c.k + '" aria-label="' + E(T(c.name)) + '">' +
      '<div class="va-ends"><span>' + E(T(c.lo)) + '</span><span>' + E(T(c.hi)) + '</span></div></div>';
    const TABS_ = [['move', 'Move parts'], ['sounds', 'Sounds'], ['teacher', 'Teacher'], ['crack', 'Crack'], ['parts', 'All parts']];

    function build() {
      el.innerHTML = '<div class="va' + (singing ? ' sing' : '') + (graph ? ' graph' : '') + '" data-notr>' +
        '<div class="va-head"><div class="va-intro">' + HT('intro') + '</div>' +
          '<div class="va-lang" role="group" aria-label="Language"><button type="button" data-lang="en" class="' + (LANG === 'en' ? 'on' : '') + '" data-noic>English</button><button type="button" data-lang="hg" class="' + (LANG === 'hg' ? 'on' : '') + '" data-noic>Hinglish</button></div></div>' +
        '<div class="va-top">' +
          '<div class="va-stage">' + svgHtml() +
            '<div class="va-row"><button type="button" class="va-sing" id="vaSing" data-noic>' + E(T(singing ? '■ STOP' : '▶ SING')) + '</button>' +
              '<input type="range" class="va-pitch" min="-7" max="14" step="1" id="vaPitch" aria-label="' + E(T('Pitch')) + '"><b id="vaPitchL" style="font-size:12px;min-width:64px">Sa</b></div>' +
            '<div class="va-row"><button type="button" class="va-chip' + (st.vib ? ' on' : '') + '" id="vaVib" data-noic>' + E(T('Vibrato')) + '</button><button type="button" class="va-chip' + (labels ? ' on' : '') + '" id="vaLbls" data-noic>' + E(T('Labels')) + '</button><button type="button" class="va-chip' + (graph ? ' on' : '') + '" id="vaGraph" data-noic>' + E(T('Graph')) + '</button><button type="button" class="va-chip" id="vaReset" data-noic>' + E(T('Reset')) + '</button></div>' +
            '<div class="va-mini"><figure><button type="button" class="va-i" data-help="folds" aria-label="What is this?" data-noic>i</button>' + foldsHtml() + '<figcaption>' + E(T('Vocal folds from above (slowed way down)')) + '</figcaption></figure>' +
              '<figure><button type="button" class="va-i" data-help="spec" aria-label="What is this graph?" data-noic>i</button><canvas id="vaSpec" width="600" height="192"></canvas><figcaption>' + E(T('Resonance peaks (formants). F1 ≈ jaw & tongue height · F2 ≈ tongue front/back · ring ≈ twang')) + '</figcaption></figure></div>' +
          '</div>' +
          '<div class="va-side">' +
            '<div id="vaCardBox"></div>' +
            '<div class="va-tabs" role="tablist">' + TABS_.map(([id, t]) => '<button type="button" role="tab" data-pane="' + id + '" class="' + (pane === id ? 'on' : '') + '" data-noic>' + E(T(t)) + '</button>').join('') + '</div>' +
            /* MOVE */
            '<div class="va-pane' + (pane === 'move' ? ' on' : '') + '" data-p="move">' +
              '<div class="va-hear" id="vaHear"></div>' +
              '<div class="va-gh"><span>' + E(T('VOWELS')) + '</span></div><div class="va-row">' + VOWELS.map((v, i) => '<button type="button" class="va-chip" data-vow="' + i + '" data-noic>' + E(v.lbl) + '</button>').join('') + '</div>' +
              '<div class="va-gh"><span>' + E(T('SOURCE · VOCAL FOLDS')) + '</span></div>' + CTRLS.filter(c => c.grp === 'src').map(ctrlHtml).join('') +
              '<div class="va-gh"><span>' + E(T('FILTER · THROAT, MOUTH, NOSE')) + '</span></div>' + CTRLS.filter(c => c.grp === 'flt').map(ctrlHtml).join('') +
            '</div>' +
            /* SOUNDS */
            '<div class="va-pane' + (pane === 'sounds' ? ' on' : '') + '" data-p="sounds">' +
              '<div class="va-note">' + E(T('Tap a texture: the parts jump to that setting and it sings. Watch which sliders move.')) + '</div>' +
              '<div class="va-row">' + TEXTURES.map((t, i) => '<button type="button" class="va-chip' + (t.warn ? ' warn' : '') + '" data-tex="' + i + '" data-noic>' + E(T(t.lbl)) + '</button>').join('') + '</div>' +
              '<div class="va-txt" id="vaTexTxt"></div>' +
            '</div>' +
            /* TEACHER */
            '<div class="va-pane' + (pane === 'teacher' ? ' on' : '') + '" data-p="teacher">' +
              '<div class="va-note">' + E(T('Tap ✗ then ✓ and listen to the difference. "Which part?" shows the part in the drawing.')) + '</div>' +
              CUES.map((c, i) => '<div class="va-cue"><b>' + E(c.cue) + '</b><div class="va-ab"><button type="button" class="va-chip" data-cue="' + i + '" data-ab="a" data-noic>' + E(T(c.a.lbl)) + '</button><button type="button" class="va-chip" data-cue="' + i + '" data-ab="b" data-noic>' + E(T(c.b.lbl)) + '</button><button type="button" class="va-chip" data-info="' + c.part + '" data-noic>' + E(T('Which part?')) + '</button></div><p>' + E(LANG === 'hg' ? CUE_HG[i] : c.why) + '</p></div>').join('') +
            '</div>' +
            /* CRACK */
            '<div class="va-pane' + (pane === 'crack' ? ' on' : '') + '" data-p="crack">' +
              '<div class="va-gh"><span>' + E(T('TA ↔ CT · WHY THE VOICE CRACKS')) + '</span></div>' +
              '<div class="va-row va-glides">' + [['crack', 'Crack (TA lets go)', 'Crack', ' warn'], ['strain', 'Strain (chest pulled up)', 'Strain', ' warn'], ['mix', 'Smooth mix', 'Mix', '']].map(([g, lng, sht, w]) => '<button type="button" class="va-chip' + w + '" data-glide="' + g + '" data-noic><span class="gl-l">' + E(T(lng)) + '</span><span class="gl-s">' + E(T(sht)) + '</span></button>').join('') + '</div>' +
              '<div class="va-tug" id="vaTug"><span class="ta">' + E(T('TA · chest')) + '</span><span class="ct">' + E(T('CT · head')) + '</span></div>' +
              '<div class="va-gst" id="vaGst">' + E(T('Press a glide to hear a slide from low to high.')) + '</div>' +
              '<div class="va-txt">' + HT('tacT') + '</div>' +
              '<div class="va-row"><button type="button" class="va-chip" data-info="ta" data-noic>TA</button><button type="button" class="va-chip" data-info="ct" data-noic>CT</button></div>' +
              '<div class="va-gh"><span>' + E(T('Practice through the break')) + '</span></div>' +
              '<ul class="va-tips">' + TIPS.map(t => '<li>' + E(T(t)) + '</li>').join('') + '</ul>' +
            '</div>' +
            /* PARTS */
            '<div class="va-pane' + (pane === 'parts' ? ' on' : '') + '" data-p="parts">' +
              '<div class="va-note">' + E(T('Tap a name (or any part of the drawing) to learn what it is and what it does to your sound.')) + '</div>' +
              '<div class="va-parts">' + PARTS.map(p => '<button type="button" class="va-chip" data-info="' + p.id + '" data-noic>' + E(PT(p, 'name')) + '<small>' + E(p.hi) + '</small></button>').join('') + '</div>' +
              '<div class="va-note">' + E(T('The synth is a simplified model of a voice (a buzz shaped by five resonances), built to make each change easy to hear. A real voice is richer, but every change goes the same direction.')) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
      root = el.querySelector('.va'); Q = s => root.querySelector(s);
      svg = Q('.va-svg'); cv = Q('#vaSpec'); cx = cv.getContext ? cv.getContext('2d') : null;
      svg.classList.toggle('nolbl', !labels); layoutView();
      stickTop(); setTimeout(stickTop, 400);
      root.addEventListener('input', onInput);
      root.addEventListener('click', onClick);
      syncCtrls(); update(true);
      if (sel) showCard(sel, true);
    }

    /* when the drawing is stuck on top (one-column / phones), bring an element up to just below it instead of hiding it underneath */
    function revealBelowStage(elm, always) {
      try {
        const stg = Q('.va-stage'); if (!elm || !stg || root.offsetWidth >= 560) return;
        const below = stg.getBoundingClientRect().bottom + 6, r = elm.getBoundingClientRect();
        if (always || r.top < below || r.top > innerHeight - 120) window.scrollBy({ top: r.top - below, behavior: 'smooth' });
      } catch (e) { }
    }
    /* phones: bigger label text (leader lines re-measured from the real text width); labels off = zoom on the head */
    function layoutView() {
      if (!root || !svg) return;
      const phone = root.offsetWidth < 560;
      svg.classList.toggle('va-phone', phone);
      svg.setAttribute('viewBox', phone && !labels ? '112 36 286 372' : '0 0 548 424');
      if (!labels) return;
      svg.querySelectorAll('[data-lb]').forEach(g => {
        const tx = g.querySelector('text'), ln = g.querySelector('line'), left = +tx.getAttribute('data-x0') < 100;
        if (!tx.hasAttribute('data-x0')) return;
        if (!left) tx.setAttribute('x', phone ? 404 : 418);
        let w = 0; try { w = tx.getComputedTextLength(); } catch (e) { w = 0; }
        const x = +tx.getAttribute('x');
        ln.setAttribute('x1', (left ? x + w + 4 : x - 6).toFixed(0));
      });
    }
    /* keep the sticky drawing just below a fixed app header (phones), not underneath it */
    function stickTop() {
      if (!root) return;
      const stg = Q('.va-stage'); if (!stg) return;
      let scroller = stg.parentElement;
      while (scroller && scroller !== document.body) { const c = getComputedStyle(scroller); if (/(auto|scroll)/.test(c.overflowY) && scroller.scrollHeight > scroller.clientHeight) break; scroller = scroller.parentElement; }
      if (scroller === document.body) scroller = null;
      let head = 0;
      [2, 10].forEach(y => (document.elementsFromPoint ? document.elementsFromPoint(innerWidth / 2, y) : []).forEach(e => {
        for (let n = e; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
          if (root.contains(n) || n.contains(root)) break;
          const ps = getComputedStyle(n).position;
          if (ps === 'fixed' || ps === 'sticky') { const b = n.getBoundingClientRect(); if (b.top <= 2 && b.bottom < 160) head = Math.max(head, b.bottom); break; }
        }
      }));
      const sTop = scroller ? scroller.getBoundingClientRect().top : 0;
      const off = Math.max(0, Math.round(head - sTop));
      const narrow = root.offsetWidth < 560;
      stg.style.top = (off + (narrow ? 0 : 6)) + 'px';
    }
    const onResize = () => { stickTop(); layoutView(); };
    window.addEventListener('resize', onResize);
    /* ---- drawing ---- */
    function drawTract() {
      const g = geom(st), A = acoustics(st), ly = g.ly;
      Q('#vaOutline').setAttribute('d', cr(sh(g.outline), true));
      Q('#vaTongue').setAttribute('d', cr(sh(g.tongue), true));
      const vt = g.velTip, vm = g.velMid;
      Q('#vaVel').setAttribute('d', cr(sh([[208, 165], [vm[0] + 2, vm[1] - 4], [vt[0] + 3, vt[1] - 1], [vt[0], vt[1] + 4], [vm[0] - 4, vm[1] + 4], [206, 172]]), true));
      const lt = [g.R([110, 198]), g.R([116, 198]), g.R([115, 189]), g.R([111, 189])];
      const F1 = p => p[0].toFixed(1) + ',' + p[1].toFixed(1);
      Q('#vaLowT').setAttribute('d', 'M' + sh(lt).map(F1).join(' L') + 'Z');
      const lx = g.lipX, tg = g.tongue, wallTop = Math.max(vt[1] + 4, 146);
      Q('#vaTract').setAttribute('d', cr(sh([[101.5 + lx, 186.5], [114, 181], [140, 172.5], [182, 169.5], [207, 171.5], [vm[0] - 3, vm[1] + 5], [vt[0] + 1, vt[1] + 6], [247, wallTop], [250, 230], [249, 290 + ly], [236, 296 + ly], tg[4], tg[3], tg[2], tg[1], tg[0], g.R([104, 191]), g.R([101.5 + lx, 190.5])]), true));
      Q('#vaMouth').setAttribute('d', 'M' + sh([[101.5 + lx, 186], [117, 189.2], g.R([117, 190]), g.R([101.5 + lx, 190.5])]).map(F1).join(' L') + 'Z');
      Q('#vaLipU').setAttribute('d', cr(sh([[103 + lx, 175], [100.5 + lx, 181], [101.5 + lx, 186], [108, 188]]), false));
      Q('#vaLipL').setAttribute('d', cr(sh([g.R([108, 191]), g.R([101 + lx, 191]), g.R([101.5 + lx, 197]), g.R([104 + lx, 202])]), false));
      Q('#vaLar').setAttribute('transform', 'translate(0 ' + ly.toFixed(1) + ')');
      /* TA / CT */
      Q('#vaThy').setAttribute('transform', 'rotate(' + g.tilt.toFixed(2) + ' ' + (g.TP[0] + OX) + ' ' + g.TP[1] + ')');
      const Ff = g.Ff, Bf = g.Bf, th = lerp(7, 2.4, st.thick), fd = Q('#vaFold');
      fd.setAttribute('x1', (Ff[0] + OX).toFixed(1)); fd.setAttribute('y1', Ff[1].toFixed(1)); fd.setAttribute('x2', (Bf[0] + OX).toFixed(1)); fd.setAttribute('y2', Bf[1].toFixed(1));
      Q('#vaTA').setAttribute('d', 'M' + sh([Ff, Bf, [Bf[0], Bf[1] + th], [Ff[0] + 3, Ff[1] + th]]).map(F1).join(' L') + 'Z');
      Q('#vaTA').setAttribute('opacity', (0.4 + 0.6 * (1 - st.thick)).toFixed(2));
      const ca = rot([188, 328], g.TP, g.tilt), cb = rot([201, 333], g.TP, g.tilt);
      Q('#vaCT').setAttribute('d', 'M' + sh([ca, cb, [207, 341], [196, 343]]).map(F1).join(' L') + 'Z');
      Q('#vaCT').setAttribute('opacity', (0.3 + 0.7 * st.thick).toFixed(2));
      const nw = 6 - 5 * st.twang;
      Q('#vaAesL').setAttribute('d', 'M' + (200 + OX) + ',302 q' + (8 - nw) + ',-6 ' + (14 - nw) + ',0 q-6,5 -14,4z');
      Q('#vaAesR').setAttribute('d', 'M' + (234 + OX) + ',302 q-' + (8 - nw) + ',-6 -' + (14 - nw) + ',0 q6,5 14,4z');
      /* resonance glows */
      const top = [g.velTip[0] + 4, g.velTip[1] + 6];
      Q('#vaGPhar').setAttribute('d', cr(sh([top, [247, top[1] + 4], [249, 292 + ly], [234, 294 + ly], [g.root[0] + 3, g.root[1] - 6], [g.root[0] + 2, (top[1] + g.root[1]) / 2]]), true));
      Q('#vaGPhar').setAttribute('opacity', (0.1 + 0.42 * g.pharW * (1.1 - 0.5 * st.lar)).toFixed(2));
      const oc = [lerp(g.peak[0], 160, 0.4), lerp(g.peak[1], 172, 0.55) - 2], og = Q('#vaGOral');
      og.setAttribute('cx', (oc[0] + OX).toFixed(1)); og.setAttribute('cy', oc[1].toFixed(1));
      og.setAttribute('rx', (22 + 16 * A.open).toFixed(1)); og.setAttribute('ry', (5 + 9 * A.open).toFixed(1));
      og.setAttribute('opacity', (0.12 + 0.4 * A.open).toFixed(2));
      Q('#vaGNasal').setAttribute('opacity', (0.05 + 0.6 * A.nasal).toFixed(2));
      Q('#vaGMask').setAttribute('opacity', (0.5 * A.ring).toFixed(2));
      /* airflow */
      const pm = [(g.root[0] + 248) / 2, 250];
      Q('#vaAir').setAttribute('d', cr(sh([[216, 314 + ly], [226, 296 + ly], pm, [238, 200], [226, 182], [190, 178], [150, 184], [96, 190]]), false));
      Q('#vaAirN').setAttribute('d', A.nasal > 0.15 ? cr(sh([[238, 200], [236, 168], [220, 146], [170, 140], [120, 156], [100, 164]]), false) : '');
      /* labels */
      const an = anchors(g);
      root.querySelectorAll('[data-lb]').forEach(n => {
        const id = n.dataset.lb, p = an[id]; if (!p) return;
        const ln = n.querySelector('line'), c = n.querySelector('circle');
        ln.setAttribute('x2', (p[0] + OX).toFixed(1)); ln.setAttribute('y2', p[1].toFixed(1));
        c.setAttribute('cx', (p[0] + OX).toFixed(1)); c.setAttribute('cy', p[1].toFixed(1));
        n.classList.toggle('on', id === sel);
      });
      svg.querySelectorAll('[data-part]').forEach(n => { if (!n.dataset.lb) n.classList.toggle('va-sel', n.dataset.part === sel || (sel === 'folds' && n.id === 'vaTA')); });
      /* TA ↔ CT bar */
      const tug = Q('#vaTug'); if (tug) { const ta = Math.round(100 * (1 - st.thick)); tug.children[0].style.flexBasis = clamp(ta, 6, 94) + '%'; tug.children[1].style.flexBasis = clamp(100 - ta, 6, 94) + '%'; }
    }
    function nearestVowel() {
      let best = null, bd = 9;
      VOWELS.forEach(v => { const d = Math.hypot(v.s.tfb - st.tfb, v.s.tht - st.tht, (v.s.jaw - st.jaw) * 0.8, (v.s.lips - st.lips) * 0.6); if (d < bd) { bd = d; best = v; } });
      return bd < 0.45 ? best : null;
    }
    function hearText() {
      const A = acoustics(st), L = [];
      if (st.lar < 0.28) L.push(H('larLo') + (st.lar < 0.08 ? H('larLoX') : ''));
      else if (st.lar > 0.72) L.push(H('larHi') + (st.lar > 0.88 ? H('larHiX') : ''));
      if (A.nasal > 0.4) L.push(H('nasal'));
      if (st.twang > 0.45) L.push(H('twang'));
      if (st.clos < 0.28) L.push(H('breathy')); else if (st.clos > 0.85) L.push(H('pressed'));
      if (st.thick < 0.25) L.push(H('thick')); else if (st.thick > 0.75) L.push(H('thin'));
      if (A.round > 0.5) L.push(H('round')); else if (A.spread > 0.6) L.push(H('spread'));
      if (st.jaw < 0.18) L.push(H('jaw'));
      if (st.tfb < 0.12 && st.tht < 0.6) L.push(H('tback'));
      const v = nearestVowel();
      return '<div><b>' + E(T('You are hearing:')) + '</b> ' + (v ? 'vowel "' + E(v.lbl) + '"' : E(T('an in-between vowel'))) + ' · ' + E(swName(Math.round(st.pitch))) +
        ' · F1 ' + Math.round(A.F[0]) + ' Hz · F2 ' + Math.round(A.F[1]) + ' Hz</div>' +
        (L.length ? '<ul>' + L.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '<div class="va-note">' + E(T('Everything near neutral. Move one slider at a time and hear one change.')) + '</div>');
    }
    function syncCtrls() {
      root.querySelectorAll('input[data-k]').forEach(i => { i.value = st[i.dataset.k]; });
      Q('#vaPitch').value = Math.round(st.pitch); Q('#vaPitchL').textContent = swName(Math.round(st.pitch));
      Q('#vaVib').classList.toggle('on', !!st.vib);
      const v = nearestVowel();
      root.querySelectorAll('[data-vow]').forEach(b => b.classList.toggle('on', !!v && VOWELS[+b.dataset.vow] === v));
    }
    function update(immediate) {
      drawTract();
      const h = Q('#vaHear'); if (h) h.innerHTML = hearText();
      if (voice) voice.set(st, immediate);
    }
    /* ---- folds inset + spectrum loop ---- */
    let ph = 0, lastT = 0;
    function frame(t) {
      if (!alive) return;
      if (!el.isConnected) { stop(); return; }
      const dt = lastT ? Math.min(0.05, (t - lastT) / 1000) : 0.016; lastT = t;
      if (root && Q('.va-mini').offsetParent !== null) { drawFolds(dt); drawSpec(); }
      raf = requestAnimationFrame(frame);
    }
    function drawFolds(dt) {
      const A = acoustics(st);
      const len = lerp(66, 78, st.thick), w = lerp(15, 8, st.thick), ax = 60, ay = 20, py = ay + len;
      let gap;
      if (singing) {
        ph += dt * lerp(3.2, 6, clamp((st.pitch + 7) / 21, 0, 1)) * Math.PI * 2;
        const s = Math.sin(ph), openShape = Math.max(0, s) * (1 - 0.55 * A.press) + Math.max(0, -s) * 0.05;
        gap = 1.2 + 10 * A.breath + openShape * lerp(9, 5, st.thick) * (1 - 0.4 * A.press);
      } else gap = 15;
      const L = [[ax - 1, ay], [ax - gap - 1, py], [ax - gap - w - 5, py - 4], [ax - 16, ay + 6]];
      const R = [[ax + 1, ay], [ax + gap + 1, py], [ax + gap + w + 5, py - 4], [ax + 16, ay + 6]];
      const P = a => 'M' + a.map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' L') + 'Z';
      Q('#vaFL').setAttribute('d', P(L)); Q('#vaFR').setAttribute('d', P(R));
      Q('#vaGl').setAttribute('d', P([[ax, ay], [ax - gap - 2, py + 1], [ax + gap + 2, py + 1]]));
      Q('#vaArL').setAttribute('cx', (ax - gap - w / 2 - 3).toFixed(1)); Q('#vaArL').setAttribute('cy', (py + 6).toFixed(1));
      Q('#vaArR').setAttribute('cx', (ax + gap + w / 2 + 3).toFixed(1)); Q('#vaArR').setAttribute('cy', (py + 6).toFixed(1));
    }
    const FMAX = 5000;
    function drawSpec() {
      if (!cx) return;
      const W = cv.width, Hh = cv.height, A = acoustics(st), css = getComputedStyle(root);
      const hot = css.getPropertyValue('--hot').trim() || '#e05a3a', ink = css.getPropertyValue('--ink').trim() || '#222', mut = css.getPropertyValue('--mut').trim() || '#888';
      cx.clearRect(0, 0, W, Hh);
      const xOf = f => f / FMAX * W;
      cx.beginPath();
      for (let x = 0; x <= W; x += 3) {
        const f = x / W * FMAX; let m = 0.08 * Math.exp(-f / 600);
        for (let i = 0; i < 5; i++) { const d = (f - A.F[i]) / (A.BW[i] * 0.9); m += A.A[i] / (1 + d * d); }
        if (A.nasal > 0.05) { const d = (f - 950) / 160; m *= 1 - 0.7 * A.nasal / (1 + d * d); const dn = (f - 260) / 60; m += 0.4 * A.nasal / (1 + dn * dn); }
        if (st.twang > 0.02) { const d = (f - 3000) / 900; m *= 1 + 1.0 * st.twang / (1 + d * d); }
        m *= 1 / (1 + Math.pow(f / 3600, 2));
        const y = Hh - 14 - clamp(Math.log10(1 + 9 * m) * (Hh - 24), 0, Hh - 16);
        x ? cx.lineTo(x, y) : cx.moveTo(x, y);
      }
      cx.strokeStyle = hot; cx.lineWidth = 3; cx.globalAlpha = 0.9; cx.stroke(); cx.globalAlpha = 1;
      if (singing && voice && voice.analyser) {
        const an = voice.analyser, n = an.frequencyBinCount, d = new Uint8Array(n); an.getByteFrequencyData(d);
        const bw = an.context.sampleRate / 2 / n;
        cx.fillStyle = ink; cx.globalAlpha = 0.28;
        for (let i = 1; i < n; i++) { const f = i * bw; if (f > FMAX) break; const h = d[i] / 255 * (Hh - 18); cx.fillRect(xOf(f), Hh - 14 - h, Math.max(1, xOf(bw)), h); }
        cx.globalAlpha = 1;
      }
      cx.font = '600 18px system-ui,sans-serif'; cx.textAlign = 'center';
      ['F1', 'F2', 'F3'].forEach((t, i) => { const x = xOf(A.F[i]); cx.fillStyle = ink; cx.globalAlpha = 0.55; cx.fillRect(x - 1, 4, 2, Hh - 18); cx.globalAlpha = 1; cx.fillText(t, clamp(x, 14, W - 14), 20); });
      cx.fillStyle = mut; cx.font = '500 15px system-ui,sans-serif';
      [0, 1000, 2000, 3000, 4000].forEach(f => { cx.textAlign = f ? 'center' : 'left'; cx.fillText(f ? (f / 1000) + 'k' : '0 Hz', xOf(f) + (f ? 0 : 2), Hh - 1); });
    }

    /* ---- audio ---- */
    function ensureVoice() {
      if (voice) return voice;
      const a = typeof ac === 'function' ? ac() : null; if (!a) return null;
      try { if (a.state === 'suspended') a.resume(); } catch (e) { }
      voice = makeVoice(a, typeof MASTER !== 'undefined' && MASTER ? MASTER : a.destination, hz);
      voice.set(st, true);
      return voice;
    }
    function setSing(v) {
      if (v === singing) return;
      const vc = v ? ensureVoice() : voice; if (v && !vc) return;
      singing = v; root.classList.toggle('sing', v);
      Q('#vaSing').textContent = T(v ? '■ STOP' : '▶ SING');
      if (vc) { if (v) vc.set(st, true); vc.gate(v); }
      if (!v) stopGlide();
    }
    /* ---- tween to presets ---- */
    function goTo(target, sing) {
      stopGlide();
      const from = Object.assign({}, st), to = Object.assign({}, st, target), t0 = performance.now(), D = 380;
      if (target.vib != null) st.vib = target.vib;
      cancelAnimationFrame(tween);
      const step = now => {
        if (!alive) return;
        const k = clamp((now - t0) / D, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        KEYS.forEach(key => { st[key] = key === 'pitch' ? Math.round(lerp(from[key], to[key], e)) : lerp(from[key], to[key], e); });
        update(false); syncCtrls();
        if (k < 1) tween = requestAnimationFrame(step);
      };
      tween = requestAnimationFrame(step);
      if (sing) setSing(true);
    }
    /* ---- TA ↔ CT glides ---- */
    function setGst(txt, crack) { const g = Q('#vaGst'); if (!g) return; g.textContent = T(txt); g.classList.remove('crack'); if (crack) { void g.offsetWidth; g.classList.add('crack'); } }
    function stopGlide() { if (glideMode) { glideMode = null; cancelAnimationFrame(tween); root.querySelectorAll('[data-glide]').forEach(b => b.classList.remove('on')); } }
    function glide(mode) {
      stopGlide(); cancelAnimationFrame(tween);
      Object.assign(st, DEF, { vib: false, tfb: 0.3, tht: 0.25, jaw: 0.6 });
      setSing(true);
      glideMode = mode;
      root.querySelectorAll('[data-glide]').forEach(b => b.classList.toggle('on', b.dataset.glide === mode));
      const P0 = -3, P1 = 14, BRK = 8.5, D = 4200, t0 = performance.now();
      let stage = '', cracked = false;
      const say = (k, c) => { if (k !== stage) { stage = k; setGst(k, c); } };
      const step = now => {
        if (!alive || glideMode !== mode) return;
        const k = clamp((now - t0) / D, 0, 1), p = lerp(P0, P1, k);
        let imm = false;
        if (mode === 'crack') {
          if (p < BRK) {
            Object.assign(st, { pitch: p, thick: 0.03, clos: 0.68, loud: lerp(0.6, 0.85, k), lar: lerp(0.45, 0.62, clamp(k * 1.6, 0, 1)) });
            say(p < BRK - 2.5 ? 'TA leading (chest)' : 'TA holding on… CT pulling harder');
          } else if (p < BRK + 0.45) {
            Object.assign(st, { pitch: p + 1.8, thick: 1, clos: 0.35, loud: 0.3, lar: 0.5 }); imm = true;
            if (!cracked) { cracked = true; say('CRACK! TA let go and CT took over in one jump', true); }
          } else {
            Object.assign(st, { pitch: p, thick: 1, clos: 0.48, loud: 0.5, lar: 0.5 }); if (!stage.startsWith('CT')) imm = true;
            if (now - t0 > (BRK + 1.6 - P0) / (P1 - P0) * D) say('CT leading (head / falsetto)');
          }
        } else if (mode === 'strain') {
          Object.assign(st, { pitch: p, thick: 0, clos: lerp(0.62, 1, k), loud: lerp(0.6, 1, k), lar: lerp(0.45, 1, k), twang: lerp(0.1, 0.4, k), tfb: lerp(0.3, 0.12, k) });
          say(p < 5 ? 'TA leading (chest)' : 'TA dragged too high: larynx rising, folds pressed (strain)');
        } else {
          const m = clamp((p - 1) / 11, 0, 1), sm = m * m * (3 - 2 * m);
          Object.assign(st, { pitch: p, thick: sm, clos: 0.56, loud: lerp(0.6, 0.5, k), lar: 0.45 });
          say(m <= 0.02 ? 'TA leading (chest)' : m < 0.95 ? 'Hand-over: TA easing off, CT taking more (mix)' : 'CT leading (head / falsetto)');
        }
        update(imm); syncCtrls();
        if (k < 1) tween = requestAnimationFrame(step);
        else { glideMode = null; root.querySelectorAll('[data-glide]').forEach(b => b.classList.remove('on')); }
      };
      tween = requestAnimationFrame(step);
    }
    let helpOpen = null;
    function showHelp(key) {
      helpOpen = key; root.querySelectorAll('[data-help]').forEach(b => b.classList.toggle('on', b.dataset.help === key));
      const box = Q('#vaCardBox'); if (!key) { box.innerHTML = ''; return; }
      sel = null; drawTract();
      const h = HELP[key][LANG === 'hg' ? 'hg' : 'en'];
      box.innerHTML = '<div class="va-card"><button type="button" class="va-chip x" data-close data-noic>✕</button><h4>' + E(h[0]) + '</h4><ul>' + h[1].map(x => '<li>' + x + '</li>').join('') + '</ul></div>';
      if (root.offsetWidth < 560) revealBelowStage(box); else try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { }
    }
    function showCard(id, quiet) {
      sel = id; helpOpen = null; root.querySelectorAll('[data-help]').forEach(b => b.classList.remove('on')); const p = PART[id], box = Q('#vaCardBox');
      if (!p) { box.innerHTML = ''; drawTract(); root.querySelectorAll('.va-parts [data-info]').forEach(b => b.classList.remove('on')); return; }
      const ctl = CTRLS.find(c => c.k === p.ctrl);
      box.innerHTML = '<div class="va-card"><button type="button" class="va-chip x" data-close data-noic>✕</button>' +
        '<h4>' + E(PT(p, 'name')) + '<small>' + E(p.hi) + '</small></h4>' +
        '<p>' + E(PT(p, 'what')) + '</p><p><b>' + E(T('Sound:')) + '</b> ' + E(PT(p, 'sound')) + '</p><p><b>' + E(T('Feel it:')) + '</b> ' + E(PT(p, 'feel')) + '</p>' +
        (PT(p, 'cue') ? '<p><b>' + E(T('Teacher says:')) + '</b> ' + E(PT(p, 'cue')) + '</p>' : '') +
        (ctl ? '<p class="va-note">' + E(T('Slider:')) + ' ' + E(T(ctl.name)) + '</p>' : '') + '</div>';
      root.querySelectorAll('.va-parts [data-info]').forEach(b => b.classList.toggle('on', b.dataset.info === id));
      drawTract();
      if (!quiet) { if (root.offsetWidth < 560) revealBelowStage(box); else try { box.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } catch (e) { } }
    }

    /* ---- events ---- */
    function onInput(e) {
      const k = e.target.dataset.k;
      if (k) { stopGlide(); cancelAnimationFrame(tween); st[k] = +e.target.value; update(false); syncCtrls(); return; }
      if (e.target.id === 'vaPitch') { stopGlide(); cancelAnimationFrame(tween); st.pitch = +e.target.value; update(false); syncCtrls(); }
    }
    function onClick(e) {
      const t = e.target.closest('button,[data-part]'); if (!t || !root.contains(t)) return;
      if (t.dataset.lang) { if (t.dataset.lang !== LANG) { LANG = t.dataset.lang; try { localStorage.setItem('rz_va_lang', LANG); } catch (x) { } stopGlide(); build(); } return; }
      if (t.dataset.pane) { pane = t.dataset.pane; root.querySelectorAll('[data-pane]').forEach(b => b.classList.toggle('on', b === t)); root.querySelectorAll('.va-pane').forEach(p => p.classList.toggle('on', p.dataset.p === pane)); revealBelowStage(Q('.va-tabs'), true); return; }
      if (t.id === 'vaSing') { setSing(!singing); return; }
      if (t.id === 'vaVib') { st.vib = !st.vib; update(false); syncCtrls(); return; }
      if (t.id === 'vaLbls') { labels = !labels; svg.classList.toggle('nolbl', !labels); t.classList.toggle('on', labels); layoutView(); return; }
      if (t.id === 'vaGraph') { graph = !graph; root.classList.toggle('graph', graph); t.classList.toggle('on', graph); return; }
      if (t.id === 'vaReset') { goTo(Object.assign({}, DEF)); showCard(null); const tx = Q('#vaTexTxt'); if (tx) tx.textContent = T('Back to neutral.'); return; }
      if (t.hasAttribute('data-close')) { helpOpen = null; root.querySelectorAll('[data-help]').forEach(b => b.classList.remove('on')); showCard(null); return; }
      if (t.dataset.glide) { if (glideMode === t.dataset.glide) { stopGlide(); return; } glide(t.dataset.glide); return; }
      if (t.dataset.vow != null) { goTo(VOWELS[+t.dataset.vow].s, true); return; }
      if (t.dataset.tex != null) {
        const x = TEXTURES[+t.dataset.tex]; goTo(Object.assign({}, DEF, x.s), true);
        Q('#vaTexTxt').textContent = T(x.txt);
        root.querySelectorAll('[data-tex]').forEach(b => b.classList.toggle('on', b === t));
        return;
      }
      if (t.dataset.cue != null) {
        const c = CUES[+t.dataset.cue], side = c[t.dataset.ab];
        goTo(Object.assign({}, DEF, side.s), true);
        root.querySelectorAll('[data-cue]').forEach(b => b.classList.toggle('on', b === t));
        sel = c.part; drawTract();
        return;
      }
      if (t.dataset.help) { showHelp(t.dataset.help === helpOpen ? null : t.dataset.help); return; }
      if (t.dataset.info) { showCard(t.dataset.info === sel && t.closest('.va-parts') ? null : t.dataset.info); return; }
      if (t.dataset.part) { showCard(t.dataset.part === sel ? null : t.dataset.part); }
    }

    function stop() {
      if (!alive) return;
      alive = false; glideMode = null; cancelAnimationFrame(raf); cancelAnimationFrame(tween); window.removeEventListener('resize', onResize);
      if (voice) { voice.dispose(); voice = null; }
    }
    build();
    raf = requestAnimationFrame(frame);
    return stop;
  }

  window.VocalAnatomy = { mount, acoustics, levelEst, makeVoice, DEF, TEXTURES, CUES, VOWELS, PARTS, HG, PH };
})();
