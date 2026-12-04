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
    if (window.SFX) SFX.play('success');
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
    const sk = typeof TAB !== 'undefined' ? TAB : ''; fxCount._s = fxCount._s || {}; if (fxCount._s[sk]) return; fxCount._s[sk] = 1; /* count up only on the first visit */
    (root || document).querySelectorAll('.hero .stats b').forEach(b => {
      const t = b.textContent.trim(); if (!/^\d+$/.test(t) || +t === 0) return;
      const to = +t, t0 = performance.now(), dur = 600; b.textContent = '0';
      const f = now => { const k = Math.min(1, (now - t0) / dur); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(f); else b.textContent = to; };
      requestAnimationFrame(f);
    });
  };
})();

/* themed replacements for confirm() / prompt() */
(function () {
  function dlg(build) {
    return new Promise(res => {
      const bk = document.createElement('div'); bk.className = 'dlg-back'; bk.id = 'uiDlg';
      bk.innerHTML = '<div class="box dlg" role="alertdialog" aria-modal="true">' + build.html + '<div class="row dlg-btns"><button class="btn ' + (build.danger ? 'danger' : 'hot') + '" id="uiOk" data-noic></button><button class="btn" id="uiNo" data-noic>CANCEL</button></div></div>';
      document.body.appendChild(bk);
      const ok = bk.querySelector('#uiOk'); ok.textContent = build.ok || 'OK';
      const inp = bk.querySelector('input'), prev = document.activeElement;
      const col = () => build.collect ? build.collect(bk) : inp ? inp.value : true;
      let done = false;
      const close = v => { if (done) return; done = true; document.removeEventListener('keydown', key, true); bk.classList.add('out'); setTimeout(() => bk.remove(), 170); try { if (prev && prev.focus) prev.focus(); } catch (e) { /* ignore */ } res(v); };
      const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(build.cancelVal); } else if (e.key === 'Enter' && (!e.target.matches || !e.target.matches('#uiNo'))) { e.preventDefault(); e.stopPropagation(); close(col()); } };
      document.addEventListener('keydown', key, true);
      bk.onclick = e => { if (e.target === bk) close(build.cancelVal); };
      bk.querySelector('#uiNo').onclick = () => close(build.cancelVal);
      ok.onclick = () => close(col());
      setTimeout(() => { (inp || bk.querySelector('#uiNo')).focus(); if (inp) inp.select(); }, 30);
    });
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.uiAsk = (msg, o) => { o = o || {}; return dlg({ html: '<h3>' + esc(o.title || (o.danger ? 'ARE YOU SURE?' : 'CONFIRM')) + '</h3><p>' + esc(msg) + '</p>', ok: o.ok, danger: o.danger, cancelVal: false }); };
  /* several text fields in one dialog: fields = [{k, label, value, ph}] -> resolves {k: value} or null */
  window.uiForm = (title, fields, o) => { o = o || {}; return dlg({ html: '<h3>' + esc(title) + '</h3>' + fields.map(x => '<label class="fld">' + esc(x.label) + '<input type="text" data-k="' + x.k + '" value="' + esc(x.value || '') + '" placeholder="' + esc(x.ph || '') + '" maxlength="200"' + (x.mode ? ' inputmode="' + x.mode + '"' : '') + '></label>').join(''), ok: o.ok || 'SAVE', cancelVal: null, collect: bk => { const r = {}; bk.querySelectorAll('input[data-k]').forEach(i => { r[i.dataset.k] = i.value; }); return r; } }); };
  window.uiPrompt = (msg, def, o) => { o = o || {}; return dlg({ html: '<h3>' + esc(msg) + '</h3><label class="fld"><input type="text" value="' + esc(def || '') + '" maxlength="120"></label>', ok: o.ok || 'SAVE', cancelVal: null }); };
})();
/* primary buttons only animate while their action is running (STOP / PAUSE state) */
(function () {
  const SEL = '.btn.big,.hero .btn.hot,#goBtn,#a-play,#toolBox .row>.btn.hot:first-child', RUN = /STOP|PAUSE|\u25A0|\u275A/i;
  let q = 0;
  const scan = () => { q = 0; document.querySelectorAll(SEL).forEach(b => { const on = RUN.test(b.textContent || ''); if (on !== b.hasAttribute('data-run')) b.toggleAttribute('data-run', on); }); };
  const kick = () => { if (!q) q = requestAnimationFrame(scan); };
  new MutationObserver(kick).observe(document.body || document.documentElement, { subtree: true, childList: true, characterData: true });
  kick();
})();
