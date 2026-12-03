/* TABLA: real bols (samples/tabla.js, Tabla pack by msarkar, CC Sampling+ 1.0) tuned to your SA; synthesized bols are the fallback while samples load. */
function tablaVoice(kind, t, vol) {
  const a = ac(), sa = saFreq(); let f = sa; while (f > 260) f /= 2; while (f < 110) f *= 2;
  const fb = Math.max(62, Math.min(110, sa * 0.6)); // bayan (bass drum) pitch
  const out = MASTER, v = vol == null ? 1 : vol;
  const env = (g, peak, dec, att) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + (att || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, t + dec); };
  const noise = (dur, fc, q, peak) => {
    const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = fc; bp.Q.value = q;
    g.gain.value = peak * v; s.connect(bp); bp.connect(g); g.connect(out); s.start(t);
  };
  const ring = (freq, dec, peak, ratios) => { // dayan: harmonic ring tuned to Sa
    (ratios || [1, 2, 3, 4.2]).forEach((r, i) => {
      const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = freq * r;
      env(g, peak * v / (1 + i * 1.3), dec / (1 + i * 0.5)); o.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.05);
    });
  };
  const bayan = (dec, peak, bend) => {
    const o = a.createOscillator(), g = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sine';
    o.frequency.setValueAtTime(fb * (bend ? 1.9 : 1.35), t); o.frequency.exponentialRampToValueAtTime(fb, t + 0.09);
    if (bend) o.frequency.exponentialRampToValueAtTime(fb * 1.5, t + dec * 0.9);
    lp.type = 'lowpass'; lp.frequency.value = 600; env(g, peak * v, dec, 0.004); o.connect(lp); lp.connect(g); g.connect(out); o.start(t); o.stop(t + dec + 0.05);
    const o2 = a.createOscillator(), g2 = a.createGain(); o2.type = 'triangle'; o2.frequency.value = fb * 2.02; env(g2, 0.25 * peak * v, dec * 0.35); o2.connect(g2); g2.connect(out); o2.start(t); o2.stop(t + dec);
  };
  switch (kind) {
    case 'na': ring(f, 0.32, 0.5); noise(0.012, 3500, 1.2, 0.2); break;                 // Na / Ta / Ti / Te (rim, crisp)
    case 'ti': ring(f * 1.0, 0.16, 0.38); noise(0.008, 4200, 1.2, 0.18); break;          // short ti/ra/ki
    case 'tin': ring(f, 0.55, 0.55, [1, 2, 3]); noise(0.01, 3000, 1.2, 0.16); break;     // Tin / Dhin top
    case 'tun': ring(f, 0.9, 0.6, [1, 2, 3]); break;                                    // Tu: open ring
    case 'ge': bayan(0.5, 0.75, true); break;                                           // Ge / Ghe: open bass with bend
    case 'ka': bayan(0.12, 0.28, false); noise(0.05, 500, 0.9, 0.35); break;            // Ka / Ke: closed slap
    case 'dha': ring(f, 0.4, 0.45); bayan(0.5, 0.7, true); noise(0.012, 3500, 1.2, 0.15); break;
    case 'dhin': ring(f, 0.6, 0.5, [1, 2, 3]); bayan(0.55, 0.7, true); break;
    case 'dhi': ring(f, 0.3, 0.42); bayan(0.3, 0.55, true); break;
    case 'kat': noise(0.05, 500, 0.9, 0.3); ring(f, 0.14, 0.35); break;
    default: break;
  }
}
const BOL = { Dha: 'dha', Dhin: 'dhin', Dhi: 'dhi', Tin: 'tin', Na: 'na', Ta: 'na', Ti: 'ti', Ra: 'ti', Ki: 'ti', Te: 'na', Tu: 'tun', Ge: 'ge', Ghe: 'ge', Ka: 'ka', Ke: 'ka', Kat: 'kat', '-': null };
/* each matra = array of bols (split evenly). sam = matra 1. khali = [matra numbers] (open hand), tali = clap */
const TAALS = {
  teental: { name: 'TEENTAAL · 16', khali: [9], tali: [1, 5, 13], m: ['Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Dhin', 'Dhin', 'Dha', 'Dha', 'Tin', 'Tin', 'Na', 'Na', 'Dhin', 'Dhin', 'Dha'] },
  kaherwa: { name: 'KEHERWA · 8', khali: [5], tali: [1], m: ['Dha', 'Ge', 'Na', 'Ti', 'Na', 'Ka', 'Dhi', 'Na'] },
  dadra: { name: 'DADRA · 6', khali: [4], tali: [1], m: ['Dha', 'Dhi', 'Na', 'Dha', 'Tu', 'Na'] },
  rupak: { name: 'RUPAK · 7', khali: [1], tali: [4, 6], m: ['Tin', 'Tin', 'Na', 'Dhi', 'Na', 'Dhi', 'Na'] },
  jhaptal: { name: 'JHAPTAL · 10', khali: [6], tali: [1, 3, 8], m: ['Dhi', 'Na', 'Dhi', 'Dhi', 'Na', 'Ti', 'Na', 'Dhi', 'Dhi', 'Na'] },
  ektal: { name: 'EKTAAL · 12', khali: [3, 7], tali: [1, 5, 9, 11], m: [['Dhin'], ['Dhin'], [['Dha', 'Ge']], [['Ti', 'Ra', 'Ki', 'Ta']], ['Tu'], ['Na'], ['Kat'], ['Ta'], [['Dha', 'Ge']], [['Ti', 'Ra', 'Ki', 'Ta']], ['Dhin'], ['Na']] }
};
// normalise: every matra becomes a flat array of bol tokens; compound ['Dha','Ge'] plays together-as-two-halves
Object.keys(TAALS).forEach(k => {
  const T = TAALS[k]; T.cells = T.m.map(x => { if (typeof x === 'string') return [x]; return x.map(y => Array.isArray(y) ? y : y).reduce((acc, y) => acc.concat(y), []); });
});
const TB = { st: 0, buf: {} }, TB_F0 = 262.6; // sample dayan fundamental (Hz)
const TB_MAP = { Dha: ['Dha', 1, 1], Dhin: ['Dhin', 1, 1], Dhi: ['Dhin', 1, 0.8, 0.32], Tin: ['Tin', 1, 1], Na: ['Na', 1, 1], Ta: ['Ta', 1, 1], Ti: ['Te', 1, 0.9], Ra: ['Re', 1, 0.9], Te: ['Te', 1, 1], Ki: ['Ke', 0, 1], Ke: ['Ke', 0, 1], Ka: ['Ke', 0, 1], Kat: ['Ke', 0, 1], Tu: ['Tu', 1, 0.85], Ge: ['Ge', 0, 0.9], Ghe: ['Ge', 0, 0.9] };
function tablaLoad() {
  if (TB.st) return; TB.st = 1;
  const s = document.createElement('script'); s.src = 'samples/tabla.js';
  s.onload = () => { const a = ac(); Promise.all(Object.keys(window.TABLA_SAMPLES || {}).map(k => b64bufA(window.TABLA_SAMPLES[k]).then(ab => a.decodeAudioData(ab)).then(b => { TB.buf[k] = b; }).catch(() => {}))).then(() => { TB.st = 2; }); };
  s.onerror = () => { TB.st = 0; }; document.head.appendChild(s);
}
function tablaPlay(bol, t, vol, maxd) { // maxd: let the bol ring at most this long (keeps fast tempos clean)
  tablaLoad();
  const m = TB_MAP[bol], b = m && TB.buf[m[0]];
  if (b) {
    const a = ac(); let r = 1;
    if (m[1]) { let f = saFreq(); r = f / TB_F0; while (r > 1.414) r /= 2; while (r < 0.707) r *= 2; }
    const src = a.createBufferSource(), g = a.createGain(); src.buffer = b; src.playbackRate.value = r;
    const lv = (vol == null ? 1 : vol) * m[2] * 0.9; g.gain.setValueAtTime(lv, t);
    if (m[3]) { g.gain.setValueAtTime(lv, t + m[3] * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + m[3]); }
    let ed = m[3] || 0;
    if (maxd && maxd > 0 && (!ed || maxd < ed)) { ed = Math.max(0.07, maxd); g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(lv, t); g.gain.setValueAtTime(lv, t + ed * 0.4); g.gain.linearRampToValueAtTime(0.0001, t + ed); }
    /* fast tempo: the previous bol is damped smoothly when the next one lands (no pile-up, no click) */
    const pv = TB.prev; if (pv && maxd && maxd < 0.6 && t > pv.t) { try { pv.g.gain.cancelScheduledValues(t); pv.g.gain.setTargetAtTime(0, t, 0.02); pv.src.stop(t + 0.15); } catch (e) { /* ignore */ } }
    TB.prev = { g, src, t };
    src.connect(g); g.connect(MASTER); src.start(t); if (ed) src.stop(t + ed + 0.02);
    return;
  }
  const k = BOL[bol]; if (k) tablaVoice(k, t, vol);
}

/* matra display: X = sam, 0 = khali, number = tali/other */
function taalVis() {
  tablaLoad();
  const box = document.getElementById('taalVis'); if (!box) return;
  const T = TAALS[S.cfg.metro.taal];
  if (!T) { box.hidden = true; box.innerHTML = ''; return; }
  box.hidden = false;
  box.innerHTML = T.cells.map((c, i) => {
    const n = i + 1, tag = n === 1 ? 'X' : T.khali.includes(n) ? '0' : T.tali.includes(n) ? String(T.tali.indexOf(n) + 1) : '';
    return '<span class="tm' + (n === 1 ? ' sam' : '') + (T.khali.includes(n) ? ' kh' : '') + '" data-m="' + i + '"><b>' + n + '</b><i>' + c.join(' ') + '</i><u>' + tag + '</u></span>';
  }).join('');
}
function taalMark(m) {
  const box = document.getElementById('taalVis'); if (!box || box.hidden) return;
  box.querySelectorAll('.tm.now').forEach(e => e.classList.remove('now'));
  const e = box.querySelector('[data-m="' + m + '"]'); if (e) e.classList.add('now');
}
