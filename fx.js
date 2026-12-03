/* micro-interactions: ripple on press, confetti burst on completion, count-up numbers. All respect Motion setting + reduced-motion. */
(function () {
  const lvl = () => { const m = document.documentElement.dataset.motion || 'subtle'; return (window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches) ? 'off' : m; };
  window.fxLevel = lvl;
  document.addEventListener('pointerdown', e => {
    if (lvl() === 'off') return;
    const b = e.target.closest && e.target.closest('.btn,nav#tabs button,.dock-row>button,.stychip,.tcard'); if (!b || b.disabled || b.matches('.btn.big,.hero .btn.hot,#goBtn,#doneBtn,#a-play,#toolBox .row>.btn.hot:first-child')) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height) * 2.2, sp = document.createElement('span');
    sp.className = 'fx-rip'; sp.style.cssText = 'width:' + s + 'px;height:' + s + 'px;left:' + (e.clientX - r.left - s / 2) + 'px;top:' + (e.clientY - r.top - s / 2) + 'px';
    const cs = getComputedStyle(b); if (cs.position === 'static') b.style.position = 'relative';
    b.classList.add('fx-host'); b.appendChild(sp); setTimeout(() => sp.remove(), 650);
  }, { passive: true });
  /* confetti: small burst of theme-coloured bits from an element */
  window.fxCelebrate = function (el, big) {
    if (lvl() === 'off' || !el) return;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(document.documentElement);
    const cols = ['--hot', '--hot2', '--blue', '--ink'].map(k => cs.getPropertyValue(k).trim()).filter(Boolean);
    const n = lvl() === 'lively' || big ? 26 : 14, box = document.createElement('div'); box.className = 'fx-burst';
    box.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px';
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i'), a = Math.random() * Math.PI * 2, d = 50 + Math.random() * (big ? 120 : 80);
      p.style.cssText = '--x:' + Math.cos(a) * d + 'px;--y:' + (Math.sin(a) * d - 30) + 'px;--r:' + (Math.random() * 540 - 270) + 'deg;background:' + cols[i % cols.length] + ';animation-delay:' + Math.random() * 60 + 'ms;' + (i % 3 === 0 ? 'border-radius:50%' : '');
      box.appendChild(p);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 1100);
  };
  /* count up the big numbers in hero stat tiles */
  window.fxCount = function (root) {
    if (lvl() === 'off') return;
    (root || document).querySelectorAll('.hero .stats b').forEach(b => {
      const t = b.textContent.trim(); if (!/^\d+$/.test(t) || +t === 0) return;
      const to = +t, t0 = performance.now(), dur = 600; b.textContent = '0';
      const f = now => { const k = Math.min(1, (now - t0) / dur); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); else b.textContent = to; };
      requestAnimationFrame(f);
    });
  };
})();
