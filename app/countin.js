'use strict';
/* ============ COUNT-IN: 3 · 2 · 1 before a timer starts ============
   A calm full-screen cue so you can stand, breathe and be ready. Soft tick each second, tap anywhere to skip. Off in Settings -> Count-in. */
window.CountIn = function (cb, n) {
  const cfg = S.cfg || {}; n = n == null ? (cfg.countIn == null ? 3 : +cfg.countIn) : n;
  if (!n || n < 1) { cb(); return; }
  const old = document.getElementById('cdOver'); if (old) old.remove();
  const o = document.createElement('div'); o.id = 'cdOver'; o.setAttribute('role', 'status'); o.setAttribute('aria-live', 'assertive');
  o.innerHTML = '<div class="cd-n" id="cdN"></div><div class="cd-s">tap to skip</div>';
  document.body.appendChild(o); let i = n, done = false, iv = 0;
  const fin = () => { if (done) return; done = true; clearInterval(iv); o.classList.add('out'); setTimeout(() => o.remove(), 220); cb(); };
  const step = () => { if (i < 1) { fin(); return; } const e = document.getElementById('cdN'); if (e) { e.textContent = i; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } try { if (window.Chime) Chime.play('tick'); } catch (x) { /* ignore */ } i--; };
  o.onclick = fin; step(); iv = setInterval(step, 1000);
};
