/* Hallownest scenery: area-wise layered silhouettes, lights and particles behind the app, with gentle parallax for depth.
   Only active while the HALLOWNEST style is selected. Pure SVG/CSS, regenerated on resize, seeded so each area always looks the same. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  let scene = null, curKey = '', rz = 0, sy = 0, px = 0, py = 0, raf = 0;
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const areaOf = () => { const t = document.documentElement.getAttribute('data-theme') || ''; const a = t.split('~'); return a[0] === 'hollow' ? a[1] : null; };

  /* ---------- shape builders (return svg markup) ---------- */
  const P = d => '<path d="' + d + '"/>';
  function stalactites(W, H, r, maxLen, step) {
    let d = 'M0 0', x = 0;
    while (x < W) { const w = step * (.5 + r()), l = maxLen * (.25 + r() * .75); d += ' L' + (x + w * .5).toFixed(0) + ' ' + l.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + (r() * 14).toFixed(0); x += w; }
    return P(d + ' L' + W + ' 0Z');
  }
  function floor(W, H, r, h, bump) {
    let d = 'M0 ' + H, x = 0;
    d += ' L0 ' + (H - h).toFixed(0);
    while (x < W) { const w = 40 + r() * 90; d += ' Q' + (x + w / 2).toFixed(0) + ' ' + (H - h - bump * r()).toFixed(0) + ' ' + (x + w).toFixed(0) + ' ' + (H - h + (r() - .5) * bump * .6).toFixed(0); x += w; }
    return P(d + ' L' + W + ' ' + H + 'Z');
  }
  function spikesUp(W, H, r, maxLen, step) {
    let d = 'M0 ' + H, x = 0;
    while (x < W) { const w = step * (.5 + r()), l = maxLen * (.2 + r() * .8); d += ' L' + (x + w * .5).toFixed(0) + ' ' + (H - l).toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + (H - r() * 10).toFixed(0); x += w; }
    return P(d + ' L' + W + ' ' + H + 'Z');
  }
  function cliffs(W, H, r) {
    let l = 'M0 0', y = 0;
    while (y < H) { y += 40 + r() * 80; l += ' L' + (W * (.08 + r() * .14)).toFixed(0) + ' ' + y.toFixed(0); }
    let rr = 'M' + W + ' 0'; y = 0;
    while (y < H) { y += 40 + r() * 80; rr += ' L' + (W * (.86 - r() * .14)).toFixed(0) + ' ' + y.toFixed(0); }
    return P(l + ' L0 ' + H + 'Z') + P(rr + ' L' + W + ' ' + H + 'Z');
  }
  function pillars(W, H, r, n, arch) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = (i + .3 + r() * .4) * W / n, w = 16 + r() * 26, top = H * (.12 + r() * .35);
      s += '<rect x="' + (x - w / 2).toFixed(0) + '" y="' + top.toFixed(0) + '" width="' + w.toFixed(0) + '" height="' + (H - top).toFixed(0) + '"/>';
      if (arch) s += P('M' + (x - w / 2 - 6) + ' ' + top + ' L' + x + ' ' + (top - 30 - r() * 50) + ' L' + (x + w / 2 + 6) + ' ' + top + 'Z');
      else s += '<rect x="' + (x - w / 2 - 6).toFixed(0) + '" y="' + (top - 8).toFixed(0) + '" width="' + (w + 12).toFixed(0) + '" height="10"/>';
    }
    return s;
  }
  function spires(W, H, r) {
    let s = '', x = -20;
    while (x < W) { const w = 30 + r() * 60, t = H * (.35 + r() * .35); s += P('M' + x.toFixed(0) + ' ' + H + ' L' + x.toFixed(0) + ' ' + t.toFixed(0) + ' L' + (x + w / 2).toFixed(0) + ' ' + (t - 40 - r() * 90).toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + t.toFixed(0) + ' L' + (x + w).toFixed(0) + ' ' + H + 'Z'); if (r() < .5) s += '<circle cx="' + (x + w / 2).toFixed(0) + '" cy="' + (t + 30).toFixed(0) + '" r="' + (6 + r() * 6).toFixed(0) + '" class="hk-win"/>'; x += w + r() * 30; }
    return s;
  }
  function vines(W, H, r, n, leaf) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, len = H * (.15 + r() * .45), sw = (r() - .5) * 60;
      s += '<path class="hk-line" d="M' + x.toFixed(0) + ' -5 C' + (x + sw).toFixed(0) + ' ' + (len * .35).toFixed(0) + ' ' + (x - sw).toFixed(0) + ' ' + (len * .7).toFixed(0) + ' ' + (x + sw * .4).toFixed(0) + ' ' + len.toFixed(0) + '"/>';
      if (leaf) for (let k = 1; k < 6; k++) { const t = k / 6, lx = x + Math.sin(t * 3) * sw * .5, ly = len * t; s += '<ellipse cx="' + (lx + (k % 2 ? 7 : -7)).toFixed(0) + '" cy="' + ly.toFixed(0) + '" rx="' + (5 + r() * 6).toFixed(0) + '" ry="' + (2.5 + r() * 3).toFixed(0) + '" transform="rotate(' + (k % 2 ? 30 : -30) + ' ' + lx.toFixed(0) + ' ' + ly.toFixed(0) + ')"/>'; }
    }
    return s;
  }
  function crystals(W, H, r, n, fromTop) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, base = fromTop ? 0 : H, k = 2 + Math.floor(r() * 4);
      for (let j = 0; j < k; j++) {
        const w = 8 + r() * 18, l = 40 + r() * 150, a = (r() - .5) * 50, dir = fromTop ? 1 : -1;
        s += '<path class="hk-cry" transform="rotate(' + a.toFixed(0) + ' ' + x.toFixed(0) + ' ' + base + ')" d="M' + (x - w / 2).toFixed(0) + ' ' + base + ' L' + x.toFixed(0) + ' ' + (base + dir * l).toFixed(0) + ' L' + (x + w / 2).toFixed(0) + ' ' + base + 'Z"/>';
      }
    }
    return s;
  }
  function mushrooms(W, H, r, n, big) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = r() * W, h = (big ? 120 : 50) + r() * (big ? 220 : 90), cw = h * (.35 + r() * .3), st = 6 + r() * 10;
      s += '<rect x="' + (x - st / 2).toFixed(0) + '" y="' + (H - h).toFixed(0) + '" width="' + st.toFixed(0) + '" height="' + h.toFixed(0) + '"/>';
      s += P('M' + (x - cw).toFixed(0) + ' ' + (H - h + 6).toFixed(0) + ' Q' + x.toFixed(0) + ' ' + (H - h - cw * 1.1).toFixed(0) + ' ' + (x + cw).toFixed(0) + ' ' + (H - h + 6).toFixed(0) + 'Z');
    }
    return s;
  }
  function hexes(W, H, r) {
    let s = '';
    const R = 26, w = R * Math.sqrt(3);
    for (let y = 0, row = 0; y < H + R; y += R * 1.5, row++) for (let x = (row % 2 ? w / 2 : 0) - w; x < W + w; x += w) {
      if (r() < .55) continue;
      let d = '';
      for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; d += (k ? 'L' : 'M') + (x + R * .92 * Math.cos(a)).toFixed(0) + ' ' + (y + R * .92 * Math.sin(a)).toFixed(0); }
      s += '<path class="hk-line" d="' + d + 'Z"/>';
    }
    return s;
  }
  function webs(W, H, r) {
    let s = '';
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(([cx, cy], i) => {
      if (i > 1 && r() < .4) return;
      const R = Math.min(W, H) * (.35 + r() * .2), n = 7;
      for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * Math.PI / 2 + (i === 1 ? Math.PI / 2 : i === 2 ? -Math.PI / 2 : i === 3 ? Math.PI : 0); s += '<path class="hk-line" d="M' + cx + ' ' + cy + ' L' + (cx + R * Math.cos(a)).toFixed(0) + ' ' + (cy + R * Math.sin(a)).toFixed(0) + '"/>'; }
      for (let ring = 1; ring < 6; ring++) { let d = ''; for (let k = 0; k < n; k++) { const a = (k / (n - 1)) * Math.PI / 2 + (i === 1 ? Math.PI / 2 : i === 2 ? -Math.PI / 2 : i === 3 ? Math.PI : 0), rr = R * ring / 6 * (.9 + r() * .2); d += (k ? 'L' : 'M') + (cx + rr * Math.cos(a)).toFixed(0) + ' ' + (cy + rr * Math.sin(a)).toFixed(0); } s += '<path class="hk-line" d="' + d + '"/>'; }
    });
    return s;
  }
  function blobs(W, H, r, n) {
    let s = '';
    for (let i = 0; i < n; i++) { const x = r() * W, y = H * (.55 + r() * .45), rr = 8 + r() * 36; s += '<circle class="hk-blob" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + rr.toFixed(0) + '"/>'; }
    return s;
  }
  function pipes(W, H, r) {
    let s = '';
    for (let i = 0; i < 4; i++) {
      const y = H * (.15 + i * .22 + r() * .06), t = 14 + r() * 14;
      s += '<rect x="-10" y="' + y.toFixed(0) + '" width="' + (W + 20) + '" height="' + t.toFixed(0) + '" rx="' + (t / 2).toFixed(0) + '"/>';
      for (let x = r() * 120; x < W; x += 140 + r() * 120) s += '<rect x="' + x.toFixed(0) + '" y="' + (y - 5).toFixed(0) + '" width="12" height="' + (t + 10).toFixed(0) + '" rx="2"/>';
    }
    return s;
  }
  function dunes(W, H, r) {
    let d = 'M0 ' + H + ' L0 ' + (H * .72).toFixed(0), x = 0;
    while (x < W) { const w = 120 + r() * 200; d += ' Q' + (x + w / 2).toFixed(0) + ' ' + (H * (.58 + r() * .1)).toFixed(0) + ' ' + (x + w).toFixed(0) + ' ' + (H * (.7 + r() * .06)).toFixed(0); x += w; }
    return P(d + ' L' + W + ' ' + H + 'Z');
  }
  function lamps(W, H, r, n) {
    let s = '';
    for (let i = 0; i < n; i++) { const x = (i + .5) * W / n + (r() - .5) * 40, y = H * (.25 + r() * .45); s += '<circle class="hk-lamp" cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" r="' + (3 + r() * 3).toFixed(1) + '"/>'; }
    return s;
  }

  /* ---------- per-area recipes: far layer, mid layer, lights, particle kind ---------- */
  const AREAS = {
    soul: (W, H, r) => ({ far: cliffs(W, H, r), mid: stalactites(W, H, r, H * .16, 46) + floor(W, H, r, H * .06, 50), lights: lamps(W, H, r, 2), fx: 'wind' }),
    greenpath: (W, H, r) => ({ far: stalactites(W, H, r, H * .22, 60) + vines(W, H, r, 7, 0), mid: vines(W, H, r, 9, 1) + floor(W, H, r, H * .07, 40), lights: lamps(W, H, r, 3), fx: 'spore' }),
    city: (W, H, r) => ({ far: spires(W, H, r), mid: pillars(W, H, r, Math.max(3, Math.round(W / 180)), 1), lights: '', fx: 'rain' }),
    crystal: (W, H, r) => ({ far: crystals(W, H, r, 7, 1) + crystals(W, H, r, 6, 0), mid: crystals(W, H, r, 8, 0) + stalactites(W, H, r, H * .1, 40), lights: '', fx: 'glint' }),
    fungal: (W, H, r) => ({ far: mushrooms(W, H, r, 7, 1), mid: mushrooms(W, H, r, 10, 0) + floor(W, H, r, H * .05, 30), lights: '', fx: 'spore' }),
    hive: (W, H, r) => ({ far: hexes(W, H, r), mid: stalactites(W, H, r, H * .14, 30) + floor(W, H, r, H * .05, 26), lights: lamps(W, H, r, 3), fx: 'mote' }),
    infected: (W, H, r) => ({ far: stalactites(W, H, r, H * .2, 50), mid: blobs(W, H, r, 14) + floor(W, H, r, H * .05, 40), lights: '', fx: 'blob' }),
    deepnest: (W, H, r) => ({ far: webs(W, H, r), mid: stalactites(W, H, r, H * .2, 26) + spikesUp(W, H, r, H * .12, 26), lights: '', fx: 'mote' }),
    gardens: (W, H, r) => ({ far: vines(W, H, r, 10, 1), mid: spikesUp(W, H, r, H * .09, 20) + vines(W, H, r, 5, 1), lights: '', fx: 'petal' }),
    waterways: (W, H, r) => ({ far: pipes(W, H, r), mid: floor(W, H, r, H * .08, 20), lights: '', fx: 'bubble' }),
    edge: (W, H, r) => ({ far: dunes(W, H, r), mid: spikesUp(W, H, r, H * .3, 70), lights: '', fx: 'ash' }),
    palace: (W, H, r) => ({ far: pillars(W, H, r, Math.max(3, Math.round(W / 160)), 1), mid: spikesUp(W, H, r, H * .1, 18) + stalactites(W, H, r, H * .08, 18), lights: lamps(W, H, r, 4), fx: 'glint' }),
    basin: (W, H, r) => ({ far: pillars(W, H, r, Math.max(3, Math.round(W / 200)), 0), mid: floor(W, H, r, H * .06, 24), lights: lamps(W, H, r, 4), fx: 'mote' }),
    graphite: (W, H, r) => ({ far: stalactites(W, H, r, H * .18, 60), mid: floor(W, H, r, H * .06, 40), lights: '', fx: 'mote' })
  };

  function svg(cls, inner, W, H) { return '<svg class="' + cls + '" xmlns="' + NS + '" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" preserveAspectRatio="none" aria-hidden="true">' + inner + '</svg>'; }
  function particles(kind, n) {
    let s = '';
    const R = rng(97 + kind.length);
    for (let i = 0; i < n; i++) s += '<i style="left:' + (R() * 100).toFixed(1) + '%;top:' + (R() * 100).toFixed(1) + '%;animation-delay:-' + (R() * 14).toFixed(1) + 's;animation-duration:' + (8 + R() * 10).toFixed(1) + 's;--s:' + (.5 + R()).toFixed(2) + '"></i>';
    return '<div class="hk-fx hk-' + kind + '">' + s + '</div>';
  }

  function build() {
    const area = areaOf();
    if (!area) { if (scene) { scene.remove(); scene = null; curKey = ''; } return; }
    const W = Math.round(window.innerWidth * 1.08), H = Math.round(window.innerHeight * 1.12), key = area + W + 'x' + H;
    if (scene && key === curKey) return;
    curKey = key;
    const fn = AREAS[area] || AREAS.graphite, seed = [...area].reduce((a, c) => a + c.charCodeAt(0) * 31, 7);
    const parts = fn(W, H, rng(seed));
    if (!scene) { scene = document.createElement('div'); scene.id = 'hkScene'; scene.setAttribute('aria-hidden', 'true'); document.body.prepend(scene); }
    scene.innerHTML = '<div class="hk-l hk-far">' + svg('', parts.far, W, H) + '</div>' +
      '<div class="hk-l hk-glow">' + svg('', parts.lights, W, H) + '</div>' +
      '<div class="hk-l hk-mid">' + svg('', parts.mid, W, H) + '</div>' +
      (reduce() ? '' : particles(parts.fx, window.innerWidth < 600 ? 22 : 40));
    scene.dataset.area = area;
    tick();
  }
  function tick() {
    raf = 0;
    if (!scene) return;
    const f = scene.children[0], g = scene.children[1], m = scene.children[2];
    const h = Math.max(1, document.documentElement.scrollHeight - window.innerHeight), t = Math.min(1, sy / h);
    if (f) f.style.transform = 'translate3d(' + (px * -6).toFixed(1) + 'px,' + (-t * 2.5 + py * -4).toFixed(1) + '%,0)';
    if (g) g.style.transform = 'translate3d(' + (px * -9).toFixed(1) + 'px,' + (-t * 4 + py * -6).toFixed(1) + '%,0)';
    if (m) m.style.transform = 'translate3d(' + (px * -16).toFixed(1) + 'px,' + (-t * 7 + py * -10).toFixed(1) + '%,0)';
  }
  const ask = () => { if (!raf && scene && !reduce()) raf = requestAnimationFrame(tick); };
  window.addEventListener('scroll', () => { sy = window.scrollY || 0; ask(); }, { passive: true });
  window.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; px = e.clientX / window.innerWidth - .5; py = e.clientY / window.innerHeight - .5; ask(); }, { passive: true });
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(build, 250); });
  window.addEventListener('themechange', () => setTimeout(build, 0));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else setTimeout(build, 0);
  window.hkScene = build;
})();
