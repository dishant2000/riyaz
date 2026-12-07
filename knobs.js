/* MASTER volume: a textured 3D knob (small one in the top bar on desktop/tablet, a bigger one in the settings panel on phones).
   SOUND VOL is a normal slider. 70% = the loudness the app always had. */
(function () {
  const DEF = 0.7;
  const get = k => { const v = S.cfg[k]; return v == null ? DEF : v; };
  window.applyVols = function () {
    if (OUTVOL && AC) OUTVOL.gain.setTargetAtTime(volCurve(get('masterVol'), DEF), AC.currentTime, 0.02);
    if (NOTEBUS) NOTEBUS.gain.value = volCurve(get('instVol'), DEF);
  };
  const sl = document.getElementById('instVol');
  if (sl) { sl.value = get('instVol'); sl.addEventListener('input', () => { S.cfg.instVol = +sl.value; applyVols(); save(); }); }
  const all = [];
  const TIP = 'MASTER volume for everything: tanpura, notes, metronome and tabla. 70% is normal. Drag the knob left/right, scroll, or use the arrow keys. Double-click resets.';
  function mk(host, mode) {
    const A = 135;
    const el = document.createElement('div'); el.className = 'k3w ' + (mode === 'top' ? 'k3top' : 'k3full'); el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', 'Master volume'); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 100);
    el.title = 'MASTER volume – drag left/right, scroll or arrow keys. Double-click = reset.';
    el.innerHTML = '<div class="k3"><div class="k3face"></div><div class="k3rot"><i></i></div></div><div class="k3txt"><b>MASTER</b><output></output></div>';
    const ib = document.createElement('button'); ib.type = 'button'; ib.className = 'info-i k3i'; ib.setAttribute('data-noic', ''); ib.dataset.t = TIP; ib.setAttribute('aria-label', 'What is this?'); ib.textContent = 'i';
    ['pointerdown', 'dblclick'].forEach(t => ib.addEventListener(t, e => e.stopPropagation())); el.appendChild(ib);
    host.appendChild(el);
    const draw = () => { const v = get('masterVol'); el.querySelector('.k3rot').style.transform = 'rotate(' + (-A + 2 * A * v) + 'deg)'; el.querySelector('output').textContent = Math.round(v * 100) + '%'; el.setAttribute('aria-valuenow', Math.round(v * 100)); };
    const set = v => { S.cfg.masterVol = Math.max(0, Math.min(1, Math.round(v * 100) / 100)); applyVols(); save(); all.forEach(d => d()); if (window.VolHUD) VolHUD.show('MASTER', S.cfg.masterVol, false, el); };
    let x0 = 0, y0 = 0, v0 = 0, drag = false;
    el.addEventListener('pointerdown', e => { if (e.target.closest('.info-i')) return; drag = true; x0 = e.clientX; y0 = e.clientY; v0 = get('masterVol'); el.setPointerCapture(e.pointerId); el.classList.add('grab'); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (drag) set(v0 + ((e.clientX - x0) + (y0 - e.clientY)) / 190); });
    const up = () => { drag = false; el.classList.remove('grab'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); set(get('masterVol') + (e.deltaY < 0 ? 0.03 : -0.03)); }, { passive: false });
    el.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowUp' || k === 'ArrowRight') { set(get('masterVol') + 0.02); e.preventDefault(); } else if (k === 'ArrowDown' || k === 'ArrowLeft') { set(get('masterVol') - 0.02); e.preventDefault(); } else if (k === 'Home') set(0); else if (k === 'End') set(1); });
    el.addEventListener('dblclick', () => set(DEF));
    all.push(draw); draw();
  }
  const host = document.getElementById('knobMaster'); if (host) mk(host, 'full');
  const dk = document.querySelector('.dock-row'), tog = document.getElementById('dockTog');
  if (dk && tog) { const w = document.createElement('div'); w.className = 'knob-top'; dk.insertBefore(w, tog); mk(w, 'top'); }
})();

/* VOLUME HUD: every volume change shows a small level pill and plays a tiny blip whose pitch follows the level, so you hear and see how far up/down you went */
window.VolHUD = (function () {
  let el, t = 0, lastBlip = 0, lastPct = -1;
  const mk = () => { el = document.createElement('div'); el.id = 'volHud'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.innerHTML = '<b></b><output></output><span class="vh-tip"></span>'; document.body.appendChild(el); };
  function blip(v) { try { if (!AC || AC.state !== 'running' || !MASTER) return; const n = AC.currentTime, o = AC.createOscillator(), g = AC.createGain(); o.type = 'sine'; o.frequency.value = 330 * Math.pow(2, v * 1.2); g.gain.setValueAtTime(0.0001, n); g.gain.linearRampToValueAtTime(0.16, n + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, n + 0.12); o.connect(g); g.connect(MASTER); o.start(n); o.stop(n + 0.14); } catch (e) { /* ignore */ } }
  /* a compact pill that sits above the slider/knob, or flips cleanly below top-bar controls */
  function place(a, v) {
    const W = window.innerWidth; let x = W / 2, top = window.innerHeight - 100, bot = top;
    if (a && a.getBoundingClientRect) {
      const r = a.getBoundingClientRect(); top = r.top; bot = r.bottom;
      if (a.tagName === 'INPUT' && a.type === 'range') { const pad = 10; x = r.left + pad + v * Math.max(0, r.width - 2 * pad); }
      else { const k = a.querySelector && a.querySelector('.k3'); const kr = k ? k.getBoundingClientRect() : r; x = kr.left + kr.width / 2; top = kr.top; bot = kr.bottom; }
    }
    const down = top < 56, hw = Math.max(42, (el.offsetWidth || 92) / 2), cx = Math.max(hw + 8, Math.min(W - hw - 8, x));
    const maxTip = Math.max(0, hw - 14), tip = Math.max(-maxTip, Math.min(maxTip, x - cx));
    el.classList.toggle('flip', down);
    el.style.left = cx + 'px'; el.style.top = (down ? (bot + 8) : Math.max(8, top - 8)) + 'px'; el.style.setProperty('--tip', tip + 'px');
  }
  function show(label, v, quiet, anchor) {
    if (!el) mk(); const pct = Math.round(v * 100);
    el.querySelector('b').textContent = label; el.querySelector('output').textContent = pct + '%';
    place(anchor || null, v);
    el.classList.toggle('lo', pct === 0); el.classList.toggle('mid', pct >= 65 && pct <= 75); el.classList.add('on'); clearTimeout(t); t = setTimeout(() => el.classList.remove('on'), 1000);
    const now = performance.now(); if (!quiet && now - lastBlip > 140 && pct !== lastPct) { lastBlip = now; blip(v); } lastPct = pct;
  }
  return { show: show };
})();
(function () {
  const L = { droneVol: 'DRONE', metVol: 'METRO', instVol: 'SOUND', sfVol: 'EFFECTS', trVol: 'TRACK' };
  document.addEventListener('input', e => { const t = e.target; if (!t || !t.id || !L[t.id]) return; const mx = +t.max || 1, v = (+t.value) / mx; VolHUD.show(L[t.id], v, t.id === 'trVol', t); });
})();
