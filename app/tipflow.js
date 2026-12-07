'use strict';
/* ============ TIP FLOW: the "keep in mind" points come to you while a timer runs ============
   Global timer (RIYAZ run)  -> the KEEP IN MIND points of the current stage, one by one.
   Sub timer (an SOVT exercise) -> that exercise's own TIP first, then the stage points.
   A quiet card slides in above the bottom edge, stays a few seconds, fades away. Tap = next tip, x = hide this one.
   Settings: S.cfg.tipFlow = { on:true, every:25 } (seconds between tips). Pauses with the timer. */
window.TipFlow = { sub: null };
(function () {
  const cfg = () => Object.assign({ on: true, every: 25 }, (S.cfg && S.cfg.tipFlow) || {});
  let el = null, ctx = '', idx = 0, nextAt = 0, hideAt = 0, cur = '';
  function build() {
    if (el) return el;
    el = document.createElement('div'); el.id = 'tipPop'; el.className = 'tipPop'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="tp-ic" aria-hidden="true">✦</span><div class="tp-b"><small class="tp-k"></small><div class="tp-t"></div></div><button class="tp-n" type="button" data-noic aria-label="Next tip">›</button><button class="tp-x" type="button" data-noic aria-label="Hide this tip">✕</button>';
    document.body.appendChild(el);
    el.querySelector('.tp-x').onclick = e => { e.stopPropagation(); hide(); };
    el.onclick = () => { if (ctx) show(true); };
    return el;
  }
  function list() {
    const sub = TipFlow.sub;
    if (sub && !sub.paused) { const st = (typeof S !== 'undefined' && S.focus && S.focus.sovt) || []; return { key: 'sub:' + sub.id, name: 'THIS EXERCISE', items: (sub.tips || []).filter(Boolean).concat(st) }; }
    if (sub && sub.paused) return null;
    if (typeof Run !== 'undefined' && Run.on && !Run.paused && !Run.ask && Run.list && Run.list[Run.i]) {
      const id = Run.list[Run.i].id, st = (S.focus && S.focus[id]) || [], s = typeof stageById === 'function' ? stageById(id) : null;
      return { key: 'run:' + id + ':' + Run.i, name: s ? 'KEEP IN MIND · ' + s.short : 'KEEP IN MIND', items: st };
    }
    return null;
  }
  function hide() { if (el) { el.classList.remove('on'); setTimeout(() => { if (el && !el.classList.contains('on')) el.hidden = true; }, 350); } hideAt = 0; }
  function show(manual, L0) {
    const L = L0 || list(); if (!L || !L.items.length) { hide(); return; }
    build(); const now = Date.now();
    if (manual) idx++; 
    const t = L.items[idx % L.items.length]; cur = t;
    el.querySelector('.tp-k').textContent = L.name + '  ' + ((idx % L.items.length) + 1) + '/' + L.items.length;
    el.querySelector('.tp-t').textContent = t;
    const tk = document.getElementById('tkMini'); el.style.setProperty('--tkh', (tk && tk.offsetHeight ? tk.offsetHeight : 0) + 'px');
    el.hidden = false; void el.offsetWidth; el.classList.add('on');
    const len = Math.max(manual ? 9000 : 6000, Math.min(16000, 3500 + t.length * 60)); hideAt = now + len; nextAt = now + Math.max(len + 3000, cfg().every * 1000);
    if (!manual) idx++;
  }
  setInterval(() => {
    const c = cfg(); const L = c.on ? list() : null; const now = Date.now();
    if (!L) { if (hideAt && now >= hideAt) hide(); if (ctx && !hideAt) ctx = ''; return; }
    if (L.key !== ctx) { ctx = L.key; idx = 0; nextAt = now + 3500; hide(); return; }
    if (hideAt && now >= hideAt) hide();
    if (now >= nextAt && L.items.length) show(false);
  }, 1000);
  /* manual tip: the TIP button works everywhere (timer running or not) */
  function pageList() {
    const L = list(); if (L) return L;
    const id = typeof TAB !== 'undefined' ? TAB : '', st = typeof stageById === 'function' ? stageById(id) : null;
    const items = st ? ((S.focus && S.focus[id]) || []).filter(Boolean) : [];
    return items.length ? { key: 'page:' + id, name: 'TIP \u00b7 ' + st.short, items: items } : null;
  }
  window.TipFlow.show = () => { const L = pageList(); if (!L) { if (typeof toast === 'function') toast('No tip here'); return; } if (ctx !== L.key) { ctx = L.key; idx = -1; } show(true, L); };
  const fab = document.createElement('button'); fab.id = 'tipFab'; fab.type = 'button'; fab.setAttribute('data-noic', ''); fab.setAttribute('aria-label', 'Show a tip'); fab.textContent = '\u2726 TIP'; fab.hidden = true;
  document.addEventListener('DOMContentLoaded', () => document.body.appendChild(fab)); if (document.body) document.body.appendChild(fab);
  fab.onclick = () => window.TipFlow.show();
  setInterval(() => { const L = pageList(); fab.hidden = !L; const tk = document.getElementById('runbar'), h = tk && !tk.hidden ? tk.offsetHeight : 0; fab.style.setProperty('--rbh', h + 'px'); }, 800);
})();
