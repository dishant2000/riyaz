/* desktop / tablet sidebars: left = sections, right = audio + look settings. Both collapse. Phones keep the old drawer. */
(function () {
  const body = document.body, dock = $('#dock'), adv = $('#dockAdv'), runbar = $('#runbar');
  const hL = document.createElement('button'), hR = document.createElement('button');
  hL.id = 'sbHL'; hR.id = 'sbHR'; hL.className = hR.className = 'sbh'; hL.setAttribute('data-noic', ''); hR.setAttribute('data-noic', '');
  hL.title = 'Sections panel'; hR.title = 'Settings panel'; hL.setAttribute('aria-label', 'Toggle sections panel'); hR.setAttribute('aria-label', 'Toggle settings panel');
  body.appendChild(hL); body.appendChild(hR);
  const mq = () => innerWidth >= 721, push = () => innerWidth >= 1000;
  const st = { l: null, r: null }; /* null = default */
  const cfg = () => (S.cfg.sb = S.cfg.sb || {});
  const isOn = side => { if (!mq()) return false; if (!push()) return !!st['o' + side]; const c = cfg(); return c[side] === undefined ? (side === 'l' ? true : innerWidth >= 1280) : !!c[side]; };
  function apply() {
    const sb = mq(); body.classList.toggle('sb', sb);
    if (sb) { if (adv.parentNode !== body) body.appendChild(adv); } else if (adv.parentNode !== dock) dock.insertBefore(adv, runbar);
    const p = push(), L = isOn('l'), R = isOn('r');
    body.classList.toggle('sbp', sb && p); body.classList.toggle('sbl', sb && L); body.classList.toggle('sbr', sb && R);
    document.documentElement.style.setProperty('--dh', dock.offsetHeight + 'px');
    hL.textContent = L ? '‹' : '›'; hR.textContent = R ? '›' : '‹';
    $('#menuBtn').setAttribute('aria-expanded', sb ? String(L) : $('#menuBtn').getAttribute('aria-expanded'));
    $('#dockTog').setAttribute('aria-expanded', sb ? String(R) : $('#dockTog').getAttribute('aria-expanded'));
  }
  function toggle(side) {
    if (!mq()) return false;
    if (push()) { const c = cfg(); c[side] = !isOn(side); save(); }
    else { const v = !st['o' + side]; st.ol = st.or = false; st['o' + side] = v; }
    apply(); return true;
  }
  hL.onclick = () => toggle('l'); hR.onclick = () => toggle('r');
  /* header buttons: on big screens they drive the sidebars, on phones they keep their old job */
  $('#menuBtn').addEventListener('click', e => { if (mq()) { e.stopImmediatePropagation(); toggle('l'); } }, true);
  $('#dockTog').addEventListener('click', e => { if (mq()) { e.stopImmediatePropagation(); toggle('r'); } }, true);
  /* tablet overlay mode: tapping the page or choosing a section closes the panel */
  document.addEventListener('click', e => {
    if (!mq() || push() || !(st.ol || st.or)) return;
    if (e.target.closest('#tabs button')) { st.ol = false; apply(); return; }
    if (e.target.closest('#tabs,#dockAdv,.sbh,#menuBtn,#dockTog,.dlg,#toast')) return;
    st.ol = st.or = false; apply();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && mq() && !push() && (st.ol || st.or)) { st.ol = st.or = false; apply(); } });
  addEventListener('resize', apply);
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--dh', dock.offsetHeight + 'px')).observe(dock);
  apply();
})();
