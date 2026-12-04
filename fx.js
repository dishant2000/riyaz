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

/* keyboard DONE: an accessory bar docked right on top of the keyboard (like the native iOS one), with a DONE key at its end.
   It only appears when the on-screen keyboard is really open, never covers the field being typed in (the field is scrolled above it),
   and tapping DONE closes the keyboard with a soft chime, a tiny haptic tick and a check pop. */
(function () {
  const TXT = 'textarea,input:not([type]),input[type=text],input[type=search],input[type=url],input[type=email]';
  let bar = null, cur = null, hideT = 0;
  const vv = window.visualViewport;
  const kbH = () => vv ? Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)) : 0;
  const kbOpen = () => { if (!vv) return false; return (window.innerHeight - vv.height) > 120 || (window.matchMedia && matchMedia('(pointer:coarse)').matches && vv.height < screen.height * 0.72 && vv.height < window.innerHeight + 1 && (screen.height - vv.height) > 160); };
  const place = () => { if (!bar) return; bar.style.bottom = kbH() + 'px'; };
  const reveal = () => { if (!cur || !bar) return; const r = cur.getBoundingClientRect(), top = (vv ? vv.offsetTop : 0), vis = (vv ? vv.height : window.innerHeight) - 48; if (r.bottom > top + vis || r.top < top + 56) cur.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const make = () => {
    bar = document.createElement('div'); bar.id = 'kbDone'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Keyboard');
    bar.innerHTML = '<span class="kb-h">Everything is saved as you type</span><button type="button" data-noic aria-label="Done typing, close keyboard"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><span>DONE</span></button>';
    bar.addEventListener('pointerdown', e => e.preventDefault());
    bar.querySelector('button').addEventListener('click', () => {
      const t = cur; bar.classList.add('pop');
      try { if (window.SFX) SFX.play('success'); } catch (e) { /* ignore */ }
      try { navigator.vibrate && navigator.vibrate(14); } catch (e) { /* ignore */ }
      if (t) t.blur();
      setTimeout(hide, 240);
    });
    document.body.appendChild(bar);
  };
  const show = t => { clearTimeout(hideT); cur = t; if (!bar) make(); bar.classList.remove('pop'); place(); document.documentElement.classList.add('kb-on'); bar.classList.add('on'); setTimeout(reveal, 320); };
  const hide = () => { if (bar) bar.classList.remove('on', 'pop'); document.documentElement.classList.remove('kb-on'); cur = null; };
  const sync = () => { if (!cur) return; if (kbOpen()) { if (!bar || !bar.classList.contains('on')) show(cur); else { place(); } } else if (bar) { bar.classList.remove('on'); document.documentElement.classList.remove('kb-on'); } };
  document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches(TXT) && !t.readOnly && !t.disabled) { cur = t; clearTimeout(hideT); setTimeout(sync, 120); setTimeout(sync, 450); } });
  document.addEventListener('focusout', e => { if (cur === e.target) hideT = setTimeout(() => { if (!document.activeElement || !document.activeElement.matches || !document.activeElement.matches(TXT)) hide(); }, 120); });
  document.addEventListener('keydown', e => { const t = e.target; if (e.key === 'Enter' && t && t.matches && t.matches('input:not([type]),input[type=text],input[type=search]')) t.blur(); });
  if (vv) { vv.addEventListener('resize', sync); vv.addEventListener('scroll', place); }
})();
