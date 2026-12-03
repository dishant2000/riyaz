'use strict';
/* ============ WALKTHROUGH: short coach-mark tour (Hinglish default, English optional) ============ */
const TOUR = (function () {
  const T = [
    { tab: 'today', h: ['Namaste! 🙏', 'Welcome!'], t: ['Ye app roz ka 30-minute riyaz chalata hai: 6 stages, har ek ka apna timer. Sirf 1 minute ka tour hai.', 'This app runs your daily 30-minute riyaz: 6 stages, each with its own timer. This tour takes about a minute.'] },
    { tab: 'today', sel: '#droneBtn', h: ['TANPURA', 'TANPURA'], t: ['Pehle yahan tap karke tanpura chalu karo. Ye apne aap start nahi hota. Headphones laga lo.', 'Tap here first to start the tanpura. It does not start on its own. Put on headphones.'] },
    { tab: 'today', sel: '#metBtn', h: ['METRONOME', 'METRONOME'], t: ['Rhythm ke liye click ya tabla. Speed (BPM) aur taal AUDIO button ke andar milte hain.', 'Click or tabla for rhythm. Speed (BPM) and taal are inside the AUDIO button.'] },
    { tab: 'today', sel: '#dockTog', h: ['AUDIO & LOOK', 'AUDIO & LOOK'], t: ['Yahan SA (apni awaaz ke hisaab se), tanpura volume, instrument aur theme badalte hain. Sa wahi jo aaram se gaa sako.', 'Change SA (to suit your voice), tanpura volume, instrument and theme here. Pick the Sa you can sing comfortably.'] },
    { tab: 'today', sel: '#goBtn', h: ['START RIYAZ', 'START RIYAZ'], t: ['Roz bas yahi dabana hai. Timer saare stages ek ke baad ek chalata hai, aur stage badalne par chime bajti hai.', 'This is the one button for every day. The timer runs all stages one after another and chimes when a stage changes.'] },
    { tab: 'today', sel: '#plan', h: ['ROUTINE PLANNER', 'ROUTINE PLANNER'], t: ['Kaun se stages ON hain aur kitne minute, yahan se badlo. Mann nahi hai to LIGHT DAY (10 min) dabao, streak bachi rahegi.', 'Choose which stages are ON and for how long. Not in the mood? Press LIGHT DAY (10 min) and keep your streak.'] },
    { tab: 'today', sel: '#heat', h: ['STREAK & HEATMAP', 'STREAK & HEATMAP'], t: ['Pichle 5 hafte ka record. Gehra rang = zyada minute. Kisi din par tap karke bhoola hua riyaz edit kar sakte ho.', 'Your last 5 weeks. Darker colour = more minutes. Tap a day to edit it if you forgot to log.'] },
    { tab: 'breath', sel: '#toolBox', h: ['STAGE TOOLS', 'STAGE TOOLS'], t: ['Har stage ka apna tool hai: breath pacer, live pitch meter, SOVT list, alankar, ear training, song plan. Menu (☰) se stages ke beech jao.', 'Every stage has its own tool: breath pacer, live pitch meter, SOVT list, alankars, ear training, song plan. Use the menu (☰) to move between stages.'] },
    { tab: 'breath', sel: '#doneBtn', h: ['MARK DONE', 'MARK DONE'], t: ['Stage khatam hone par tick karo. Timer chalane par ye apne aap ho jaata hai.', 'Tick a stage when you finish it. It happens automatically when you use the timer.'] },
    { tab: 'breath', sel: '#noteBox', h: ['NOTES', 'NOTES'], t: ['Har stage ke neeche ek line likho ki kaisa laga. Yahi se progress dikhta hai, aur sab notes NOTES tab mein ek jagah milte hain.', 'Write one line under each stage about how it felt. That is how you see progress, and all notes appear together in the NOTES tab.'] },
    { tab: 'today', sel: '#trkBtn', h: ['BACKING TRACKS', 'BACKING TRACKS'], t: ['YouTube ke backing tracks save karke saath mein gaa sakte ho. Mini player ke ✕ se band karo.', 'Save YouTube backing tracks and sing along. Close the mini player with its ✕.'] },
    { tab: 'look', h: ['THEMES, FONTS & SOUND', 'THEMES, FONTS & SOUND'], t: ['Yahan style, colour, font aur UI sounds apni pasand ke karo. Studio Rack default hai.', 'Pick style, colour, fonts and UI sounds here. Studio Rack is the default.'] },
    { tab: 'settings', h: ['BACKUP', 'BACKUP'], t: ['Data sirf is browser mein rehta hai. Kabhi-kabhi EXPORT BACKUP kar lo. Phone aur laptop ka data milana ho to export-import ya optional Google sync.', 'Your data lives only in this browser. EXPORT a backup now and then. To move data between phone and laptop use export/import or optional Google sync.'] },
    { tab: 'today', h: ['Ho gaya! 🎉', 'All set! 🎉'], t: ['Ab bas START RIYAZ dabao. Ye tour kabhi bhi GUIDE page se dobara chala sakte ho.', 'Now just press START RIYAZ. You can replay this tour any time from the GUIDE page.'] }
  ];
  let i = 0, on = false, root = null;
  const cfg = () => { if (!S.cfg.tour || typeof S.cfg.tour !== 'object') S.cfg.tour = { lang: 0, seen: false }; return S.cfg.tour; };
  const L = () => (cfg().lang === 1 ? 1 : 0);
  const vis = e => e && e.getClientRects().length && e.offsetParent !== null;

  function build() {
    root = document.createElement('div'); root.id = 'tour'; root.innerHTML = '<div class="tr-spot" hidden></div><div class="tr-card box dlg" role="dialog" aria-live="polite"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a; if (a === 'next') go(i + 1); else if (a === 'back') go(i - 1); else if (a === 'skip') end(); else if (a === 'lang') { cfg().lang = L() ? 0 : 1; save(); show(); } });
    document.addEventListener('keydown', key);
    window.addEventListener('resize', place);
  }
  function key(e) { if (!on) return; if (e.key === 'Escape') end(); else if (e.key === 'ArrowRight' || e.key === 'Enter') { if (e.target.closest && e.target.closest('#tour')) return; go(i + 1); } else if (e.key === 'ArrowLeft') go(i - 1); }
  function go(n) { if (n < 0) return; if (n >= T.length) return end(true); i = n; const s = T[i]; if (s.tab && TAB !== s.tab && typeof setTab === 'function') { try { setTab(s.tab, false); } catch (e) { /* ignore */ } } setTimeout(show, 260); }
  function show() {
    if (!on) return; const s = T[i], l = L(), card = root.querySelector('.tr-card'), spot = root.querySelector('.tr-spot');
    const el = s.sel ? document.querySelector(s.sel) : null; const ok = vis(el);
    const dots = T.map((_, k) => '<i' + (k === i ? ' class="on"' : '') + '></i>').join('');
    card.innerHTML = '<div class="tr-top"><span class="tr-n">' + (i + 1) + ' / ' + T.length + '</span><button class="btn sm" data-a="lang" data-noic>' + (l ? 'HINGLISH' : 'ENGLISH') + '</button></div>' +
      '<h3>' + s.h[l] + '</h3><p>' + s.t[l] + '</p><div class="tr-dots">' + dots + '</div>' +
      '<div class="tr-btns"><button class="btn sm" data-a="skip" data-noic>' + (l ? 'SKIP' : 'SKIP') + '</button><span class="sp"></span>' +
      (i ? '<button class="btn" data-a="back" data-noic>← ' + (l ? 'BACK' : 'BACK') + '</button>' : '') +
      '<button class="btn hot" data-a="next" data-noic>' + (i === T.length - 1 ? (l ? 'FINISH ✓' : 'FINISH ✓') : (l ? 'NEXT →' : 'NEXT →')) + '</button></div>';
    if (ok) { try { el.scrollIntoView({ block: 'center', behavior: 'instant' }); } catch (e) { el.scrollIntoView(); } }
    spot.hidden = !ok; root.classList.toggle('center', !ok);
    root._el = ok ? el : null; setTimeout(place, 60); place();
    const nb = card.querySelector('[data-a=next]'); if (nb) nb.focus({ preventScroll: true });
  }
  function place() {
    if (!on || !root) return; const spot = root.querySelector('.tr-spot'), card = root.querySelector('.tr-card'), el = root._el;
    const vw = innerWidth, vh = innerHeight;
    if (!el || !vis(el)) { spot.hidden = true; card.style.top = ''; card.style.bottom = ''; card.style.left = ''; return; }
    const r = el.getBoundingClientRect(), p = 6; spot.hidden = false;
    spot.style.left = (r.left - p) + 'px'; spot.style.top = (r.top - p) + 'px'; spot.style.width = (r.width + p * 2) + 'px'; spot.style.height = (r.height + p * 2) + 'px';
    const ch = card.offsetHeight || 220, cw = Math.min(card.offsetWidth || 340, vw - 24);
    const below = r.bottom + 14 + ch <= vh - 8, above = r.top - 14 - ch >= 8;
    let top = below ? r.bottom + 14 : above ? r.top - 14 - ch : (vh - ch - 12);
    if (!below && !above) { /* target is tall: dock the card at the bottom */ top = vh - ch - 12; }
    let left = Math.max(12, Math.min(vw - cw - 12, r.left + r.width / 2 - cw / 2));
    card.style.top = top + 'px'; card.style.bottom = 'auto'; card.style.left = left + 'px';
  }
  function start(n) { if (!root) build(); on = true; document.body.classList.add('touring'); root.hidden = false; i = n || 0; go(i); }
  function end(done) { on = false; if (root) root.hidden = true; document.body.classList.remove('touring'); cfg().seen = true; save(); if (done && window.toast) toast(L() ? 'Tour complete. Happy riyaz!' : 'Tour complete. Happy riyaz!'); if (TAB !== 'today' && typeof setTab === 'function') setTab('today', false); }
  function offer() {
    if (cfg().seen) return; if (Object.keys(S.days || {}).length) { cfg().seen = true; save(); return; }
    setTimeout(() => { if (typeof uiAsk !== 'function') return; uiAsk('Chhota sa tour chahiye? 1 minute mein app samajh aa jaayega. (Short tour of the app, about a minute.)', { title: 'QUICK TOUR?', ok: 'START TOUR' }).then(y => { cfg().seen = true; save(); if (y) start(0); }); }, 1200);
  }
  return { start: start, end: end, offer: offer, lang: L, setLang: v => { cfg().lang = v ? 1 : 0; save(); } };
})();
