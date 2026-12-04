/* Hallownest: a static painted world behind the app (area silhouettes + lights, no motion) and hand-drawn, area-wise frames for every box: ornate corners, a platform top (moss, crystals, thorns...) and things hanging below (vines, drips, webs). Everything is drawn once per area as SVG and cached.
   Only active while the HALLOWNEST style is selected. */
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

  /* ---------- colour helpers ---------- */
  const _c = document.createElement('canvas').getContext('2d');
  function rgb(c) { _c.fillStyle = '#000'; _c.fillStyle = c; const x = _c.fillStyle; if (x[0] === '#') return [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)); return (x.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); }
  const mix = (a, b, k) => a.map((v, i) => Math.round(v * (1 - k) + b[i] * k));
  const hx = a => '#' + a.map(v => ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2)).join('');
  const url = s => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
  const SV = (w, h, inner) => '<svg xmlns="' + NS + '" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' + inner + '</svg>';
  const f = n => n.toFixed(1);

  /* which ornament family each area uses: [corner, top edge, hanging edge] */
  const DECO = {
    soul: ['rock', 'cliff', 'stal'], greenpath: ['moss', 'moss', 'vine'], city: ['spire', 'crenel', 'drip'], crystal: ['crystal', 'crystal', 'shard'],
    fungal: ['rock', 'shroom', 'spore'], hive: ['hex', 'comb', 'honey'], infected: ['blob', 'blob', 'ooze'], deepnest: ['thorn', 'thorn', 'web'],
    gardens: ['thorn', 'rose', 'vine'], waterways: ['rivet', 'pipe', 'drip'], edge: ['rock', 'dune', 'stal'], palace: ['filigree', 'palace', 'spike'],
    basin: ['rock', 'cliff', 'stal'], graphite: ['rock', 'cliff', 'stal']
  };

  /* corner ornament for the top-left corner (0..30), mirrored to the other three */
  function corner(kind, C, r) {
    let s = '';
    const rock = '<path d="M0 0L24 0L27 5L21 9L15 10L10 16L9 23L4 27L0 26Z" fill="' + C.dark + '"/><path d="M2 2L22 2M2 2L2 22" stroke="' + C.stoneHi + '" stroke-width="1.4" fill="none"/>';
    if (kind === 'rock') s = rock + '<path d="M6 6L13 5L15 9L10 12L6 11Z" fill="' + C.stone + '"/>';
    if (kind === 'moss') { s = rock; for (let i = 0; i < 9; i++) { const a = -20 + r() * 110, x = 4 + r() * 14, y = 4 + r() * 14; s += '<ellipse cx="' + f(x) + '" cy="' + f(y) + '" rx="' + f(4 + r() * 4) + '" ry="' + f(1.8 + r() * 1.6) + '" transform="rotate(' + f(a) + ' ' + f(x) + ' ' + f(y) + ')" fill="' + (i % 3 ? C.hot : C.leaf) + '"/>'; } s += '<path d="M3 20q4 -3 3 -9M9 25q2 -4 6 -6M20 4q-3 2 -9 2" stroke="' + C.hot + '" stroke-width="1.2" fill="none"/>'; }
    if (kind === 'filigree') s = '<path d="M3 28C3 12 12 3 28 3" stroke="' + C.dark + '" stroke-width="5" fill="none"/><path d="M3 28C3 12 12 3 28 3" stroke="' + C.pale + '" stroke-width="1.6" fill="none"/><path d="M9 24c-5 -6 1 -14 8 -10c4 3 1 8 -3 6" stroke="' + C.pale + '" stroke-width="1.3" fill="none"/><path d="M24 9c-6 -5 -14 1 -10 8c3 4 8 1 6 -3" stroke="' + C.pale + '" stroke-width="1.3" fill="none"/><path d="M6 2L9 6L6 10L3 6Z" fill="' + C.hot2 + '"/>';
    if (kind === 'crystal') { s = rock; [[16, 16, -2, 0, 7, 12], [16, 16, 0, -2, 12, 7], [14, 14, 0, 4, 5, 9], [14, 14, 4, 0, 9, 5]].forEach(([x, y, a, b, c, d]) => { s += '<path d="M' + x + ' ' + y + 'L' + a + ' ' + b + 'L' + c + ' ' + d + 'Z" fill="' + C.hotDk + '" stroke="' + C.hot + '" stroke-width="1"/>'; }); s += '<path d="M15 15L3 1" stroke="' + C.hot2 + '" stroke-width=".8"/>'; }
    if (kind === 'thorn') { s = rock; [[4, 18, -6, 26, 2], [12, 8, 6, -4, 4], [20, 4, 30, -4, 3], [2, 10, -8, 6, 3]].forEach(([x, y, tx, ty, w]) => { s += '<path d="M' + (x - w) + ' ' + y + 'Q' + x + ' ' + (y - 2) + ' ' + Math.max(0, tx + 8) + ' ' + Math.max(0, ty + 6) + 'Q' + (x + 1) + ' ' + (y + 2) + ' ' + (x + w) + ' ' + (y + 3) + 'Z" fill="' + C.dark + '" stroke="' + C.hotDk + '" stroke-width=".8"/>'; }); }
    if (kind === 'hex') { s = rock; [[9, 9], [19, 15], [9, 21]].forEach(([x, y]) => { let d = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k; d += (k ? 'L' : 'M') + f(x + 5.5 * Math.cos(a)) + ' ' + f(y + 5.5 * Math.sin(a)); } s += '<path d="' + d + 'Z" fill="' + C.hotDk + '" stroke="' + C.hot2 + '" stroke-width="1"/>'; }); }
    if (kind === 'spire') s = rock + '<path d="M9 22L13 4L17 22Z" fill="' + C.dark + '" stroke="' + C.stoneHi + '" stroke-width="1"/><path d="M13 1L15.5 4.5L13 8L10.5 4.5Z" fill="' + C.hot + '"/><path d="M4 26C4 14 9 10 13 10C17 10 22 14 22 26" stroke="' + C.stoneHi + '" stroke-width="1" fill="none"/>';
    if (kind === 'blob') { s = rock; for (let i = 0; i < 5; i++) { const x = 4 + r() * 16, y = 4 + r() * 16, rr = 2 + r() * 4; s += '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rr) + '" fill="' + C.hot + '"/><circle cx="' + f(x - rr * .3) + '" cy="' + f(y - rr * .3) + '" r="' + f(rr * .35) + '" fill="' + C.hot2 + '"/>'; } }
    if (kind === 'rivet') s = '<path d="M0 0H28V8H8V28H0Z" fill="' + C.dark + '"/><circle cx="12" cy="12" r="6" fill="' + C.stone + '" stroke="' + C.dark + '" stroke-width="2"/><circle cx="12" cy="12" r="2" fill="' + C.hot + '"/>';
    return s;
  }
  function frame(kind, C, r) {
    const o = corner(kind, C, r);
    const s = '<rect x="4" y="4" width="88" height="88" fill="none" stroke="' + C.dark + '" stroke-width="8"/>' +
      '<rect x="4.5" y="4.5" width="87" height="87" fill="none" stroke="' + C.stone + '" stroke-width="2"/>' +
      '<rect x="11" y="11" width="74" height="74" fill="none" stroke="' + C.hot + '" stroke-opacity=".5" stroke-width="1"/>' +
      o + '<g transform="matrix(-1 0 0 1 96 0)">' + o + '</g><g transform="matrix(1 0 0 -1 0 96)">' + o + '</g><g transform="matrix(-1 0 0 -1 96 96)">' + o + '</g>';
    return SV(96, 96, s);
  }

  /* the edge on top of a box: what grows / stands on the platform. 120 wide, repeats; baseline at y=H-3 */
  function topEdge(kind, C, r) {
    const W = 120, H = 30, B = H - 3;
    let s = '';
    const band = (amp, col, per) => { let d = 'M0 ' + H + 'L0 ' + B; for (let x = 0; x <= W; x += 4) d += 'L' + x + ' ' + f(B - amp * (.5 + .5 * Math.sin(x / W * Math.PI * 2 * per)) - 1); return '<path d="' + d + 'L' + W + ' ' + H + 'Z" fill="' + col + '"/>'; };
    const both = (fn) => { const a = fn(0); return a + '<g transform="translate(' + W + ' 0)">' + fn(-1) + '</g><g transform="translate(-' + W + ' 0)">' + fn(1) + '</g>'; };
    if (kind === 'moss') { s += band(4, C.leaf, 3) + band(2, C.hot, 5); s += both(() => { let g = ''; const R = rng(41); for (let i = 0; i < 16; i++) { const x = R() * W, h = 5 + R() * 13, b = (R() - .5) * 8; g += '<path d="M' + f(x) + ' ' + (B - 1) + 'q' + f(b / 2) + ' ' + f(-h / 2) + ' ' + f(b) + ' ' + f(-h) + '" stroke="' + (i % 3 ? C.hot : C.hot2) + '" stroke-width="1.4" fill="none" stroke-linecap="round"/>'; if (i % 4 === 0) g += '<ellipse cx="' + f(x + b) + '" cy="' + f(B - h) + '" rx="3" ry="1.6" fill="' + C.hot + '" transform="rotate(-25 ' + f(x + b) + ' ' + f(B - h) + ')"/>'; } return g; }); }
    if (kind === 'cliff') { s += band(5, C.dark, 2) + band(2, C.stone, 4); s += both(() => { let g = ''; const R = rng(43); for (let i = 0; i < 9; i++) { const x = R() * W, h = 3 + R() * 7; g += '<path d="M' + f(x) + ' ' + (B - 3) + 'l' + f(1.5) + ' ' + f(-h) + 'l' + f(1.5) + ' ' + f(h) + 'Z" fill="' + C.hot + '" opacity=".7"/>'; } return g; }); }
    if (kind === 'crystal') { s += band(3, C.dark, 2); s += both(() => { let g = ''; const R = rng(47); for (let c = 0; c < 3; c++) { const x0 = 12 + c * 40 + R() * 14; for (let k = 0; k < 3; k++) { const w = 4 + R() * 5, h = 9 + R() * 17, a = (R() - .5) * 40; g += '<g transform="rotate(' + f(a) + ' ' + f(x0) + ' ' + B + ')"><path d="M' + f(x0 - w / 2) + ' ' + B + 'L' + f(x0) + ' ' + f(B - h) + 'L' + f(x0 + w / 2) + ' ' + B + 'Z" fill="' + C.hotDk + '" stroke="' + C.hot + '" stroke-width="1"/><path d="M' + f(x0) + ' ' + f(B - h + 2) + 'L' + f(x0 - w / 4) + ' ' + (B - 2) + '" stroke="' + C.hot2 + '" stroke-width=".8"/></g>'; } } return g; }); }
    if (kind === 'shroom') { s += band(3, C.dark, 2); s += both(() => { let g = ''; const R = rng(53); for (let i = 0; i < 4; i++) { const x = 10 + i * 30 + R() * 10, h = 7 + R() * 12, cw = 5 + R() * 6; g += '<rect x="' + f(x - 1.5) + '" y="' + f(B - h) + '" width="3" height="' + f(h) + '" fill="' + C.stoneHi + '"/><path d="M' + f(x - cw) + ' ' + f(B - h + 2) + 'Q' + f(x) + ' ' + f(B - h - cw * 1.2) + ' ' + f(x + cw) + ' ' + f(B - h + 2) + 'Z" fill="' + C.hot + '"/><circle cx="' + f(x - cw / 3) + '" cy="' + f(B - h - 1) + '" r="1.2" fill="' + C.hot2 + '"/>'; } return g; }); }
    if (kind === 'comb') { s += band(2, C.dark, 2); for (let x = -6; x < W + 12; x += 12) { const y = B - 5 - ((x / 12) % 2 ? 5 : 0); let d = ''; for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; d += (k ? 'L' : 'M') + f(x + 6.5 * Math.cos(a)) + ' ' + f(y + 6.5 * Math.sin(a)); } s += '<path d="' + d + 'Z" fill="' + C.hotDk + '" stroke="' + C.hot + '" stroke-width="1"/>'; } }
    if (kind === 'blob') { s += band(3, C.dark, 2); s += both(() => { let g = ''; const R = rng(59); for (let i = 0; i < 8; i++) { const x = R() * W, rr = 2.5 + R() * 5; g += '<circle cx="' + f(x) + '" cy="' + f(B - rr + 1) + '" r="' + f(rr) + '" fill="' + C.hot + '"/><circle cx="' + f(x - rr * .3) + '" cy="' + f(B - rr * 1.3 + 1) + '" r="' + f(rr * .3) + '" fill="' + C.hot2 + '"/>'; } return g; }); }
    if (kind === 'thorn') { s += band(3, C.dark, 3); s += both(() => { let g = ''; const R = rng(61); for (let i = 0; i < 10; i++) { const x = R() * W, h = 6 + R() * 16, lean = (R() - .5) * 12; g += '<path d="M' + f(x - 3) + ' ' + B + 'Q' + f(x + lean / 3) + ' ' + f(B - h / 2) + ' ' + f(x + lean) + ' ' + f(B - h) + 'Q' + f(x + lean / 2 + 1) + ' ' + f(B - h / 2) + ' ' + f(x + 3) + ' ' + B + 'Z" fill="' + C.dark + '" stroke="' + C.hotDk + '" stroke-width=".8"/>'; } return g; }); }
    if (kind === 'rose') { s += band(2, C.dark, 2); let d = 'M0 ' + (B - 4); for (let x = 0; x <= W; x += 4) d += 'L' + x + ' ' + f(B - 4 - 4 * Math.sin(x / W * Math.PI * 4)); s += '<path d="' + d + '" stroke="' + C.dark + '" stroke-width="2.4" fill="none"/>'; for (let x = 6; x < W; x += 15) { const y = B - 4 - 4 * Math.sin(x / W * Math.PI * 4); s += '<path d="M' + x + ' ' + f(y) + 'l3 -5l1 5Z" fill="' + C.dark + '"/>'; } [20, 60, 100].forEach(x => { const y = B - 4 - 4 * Math.sin(x / W * Math.PI * 4); for (let k = 0; k < 5; k++) { const a = k * 72 * Math.PI / 180; s += '<circle cx="' + f(x + 3 * Math.cos(a)) + '" cy="' + f(y - 4 + 3 * Math.sin(a)) + '" r="2.4" fill="' + C.hot + '"/>'; } s += '<circle cx="' + x + '" cy="' + f(y - 4) + '" r="1.6" fill="' + C.hot2 + '"/>'; }); }
    if (kind === 'crenel') { for (let x = 0; x < W; x += 20) s += '<path d="M' + x + ' ' + B + 'V' + (B - 9) + 'H' + (x + 12) + 'V' + B + 'Z" fill="' + C.dark + '" stroke="' + C.stoneHi + '" stroke-width="1"/>'; s += '<path d="M58 ' + (B - 9) + 'L62 ' + (B - 24) + 'L66 ' + (B - 9) + 'Z" fill="' + C.dark + '" stroke="' + C.stoneHi + '" stroke-width="1"/><path d="M62 ' + (B - 28) + 'l2.5 3.5l-2.5 3.5l-2.5 -3.5Z" fill="' + C.hot + '"/>' + '<rect x="0" y="' + (B - 1) + '" width="' + W + '" height="4" fill="' + C.dark + '"/>'; }
    if (kind === 'pipe') s += '<rect x="0" y="' + (B - 9) + '" width="' + W + '" height="10" fill="' + C.stone + '" stroke="' + C.dark + '" stroke-width="2"/><path d="M0 ' + (B - 6) + 'H' + W + '" stroke="' + C.stoneHi + '" stroke-width="1"/>' + [10, 70].map(x => '<rect x="' + x + '" y="' + (B - 12) + '" width="8" height="16" fill="' + C.dark + '"/><circle cx="' + (x + 4) + '" cy="' + (B - 4) + '" r="1.5" fill="' + C.hot + '"/>').join('');
    if (kind === 'dune') s += band(7, C.pale, 1) + band(3, C.stone, 3);
    if (kind === 'palace') { s += '<rect x="0" y="' + (B - 2) + '" width="' + W + '" height="5" fill="' + C.dark + '"/><path d="M0 ' + (B - 2) + 'H' + W + '" stroke="' + C.pale + '" stroke-width="1.2"/>'; for (let x = 4; x < W; x += 8) { const h = (x / 8) % 3 === 1 ? 18 : 9; s += '<path d="M' + (x - 2) + ' ' + (B - 2) + 'L' + x + ' ' + (B - 2 - h) + 'L' + (x + 2) + ' ' + (B - 2) + 'Z" fill="' + C.pale + '"/>'; } [28, 88].forEach(x => { s += '<path d="M' + (x - 12) + ' ' + (B - 3) + 'c0 -8 8 -9 12 -4c4 -5 12 -4 12 4" stroke="' + C.hot2 + '" stroke-width="1.3" fill="none"/>'; }); }
    return SV(W, H, s);
  }

  /* what hangs under a box. 120 wide, starts at y=0 */
  function botEdge(kind, C, r) {
    const W = 120, H = 26;
    let s = '';
    const R = rng(71);
    if (kind === 'vine') for (let i = 0; i < 9; i++) { const x = 4 + R() * 112, l = 6 + R() * 18, b = (R() - .5) * 6; s += '<path d="M' + f(x) + ' 0q' + f(b) + ' ' + f(l / 2) + ' 0 ' + f(l) + '" stroke="' + (i % 2 ? C.leaf : C.hot) + '" stroke-width="1.4" fill="none"/>'; for (let k = 1; k < 3; k++) s += '<ellipse cx="' + f(x + (k % 2 ? 2 : -2)) + '" cy="' + f(l * k / 3) + '" rx="2.6" ry="1.3" fill="' + C.hot + '" transform="rotate(' + (k % 2 ? 30 : -30) + ' ' + f(x) + ' ' + f(l * k / 3) + ')"/>'; }
    if (kind === 'stal') for (let x = 2; x < W; x += 6 + R() * 8) { const w = 3 + R() * 5, l = 3 + R() * 12; s += '<path d="M' + f(x) + ' 0L' + f(x + w / 2) + ' ' + f(l) + 'L' + f(x + w) + ' 0Z" fill="' + C.dark + '"/>'; }
    if (kind === 'drip' || kind === 'honey' || kind === 'ooze') { const col = kind === 'drip' ? C.hot2 : kind === 'honey' ? C.hot : C.hot; for (let i = 0; i < 6; i++) { const x = 6 + R() * 108, l = 4 + R() * 14, w = kind === 'drip' ? 1.2 : 2.4; s += '<path d="M' + f(x - w) + ' 0L' + f(x - w * .5) + ' ' + f(l) + 'L' + f(x + w * .5) + ' ' + f(l) + 'L' + f(x + w) + ' 0Z" fill="' + col + '" opacity="' + (kind === 'drip' ? .7 : .9) + '"/><circle cx="' + f(x) + '" cy="' + f(l + w * .6) + '" r="' + f(w * 1.1) + '" fill="' + col + '"/>'; } }
    if (kind === 'shard') for (let i = 0; i < 6; i++) { const x = 6 + R() * 108, w = 3 + R() * 4, l = 5 + R() * 13; s += '<path d="M' + f(x - w / 2) + ' 0L' + f(x) + ' ' + f(l) + 'L' + f(x + w / 2) + ' 0Z" fill="' + C.hotDk + '" stroke="' + C.hot + '" stroke-width=".8"/>'; }
    if (kind === 'web') { for (let i = 0; i < 7; i++) { const x = 6 + R() * 108, l = 8 + R() * 16; s += '<path d="M' + f(x) + ' 0V' + f(l) + '" stroke="' + C.pale + '" stroke-opacity=".45" stroke-width=".8"/><circle cx="' + f(x) + '" cy="' + f(l) + '" r="1.4" fill="' + C.pale + '" fill-opacity=".6"/>'; } s += '<path d="M10 0Q30 10 50 0M64 0Q84 12 104 0" stroke="' + C.pale + '" stroke-opacity=".35" stroke-width=".8" fill="none"/>'; }
    if (kind === 'spike') for (let x = 3; x < W; x += 8) { const l = (x / 8 | 0) % 3 === 1 ? 12 : 6; s += '<path d="M' + (x - 1.6) + ' 0L' + x + ' ' + l + 'L' + (x + 1.6) + ' 0Z" fill="' + C.pale + '"/>'; }
    if (kind === 'spore') for (let i = 0; i < 6; i++) { const x = 6 + R() * 108, l = 6 + R() * 14; s += '<path d="M' + f(x) + ' 0V' + f(l) + '" stroke="' + C.stoneHi + '" stroke-width="1"/><circle cx="' + f(x) + '" cy="' + f(l + 2) + '" r="2" fill="' + C.hot + '"/>'; }
    return SV(W, H, s);
  }


  /* one 9-slice image per area for top-level boxes: rim + corner ornaments + the platform top (above the box) + the hanging edge (below).
     Drawn into the border image so it paints outside the box (details elements clip their children, but never their own border image). */
  const PS = 14, PT = 44, PB = 30, PBW = 12;
  function platform(ck, tk, bk, C) {
    const W = 2 * (PS + PBW) + 120, H = (PT + PBW) + 40 + (PB + PBW), x1 = PS, y1 = PT, x2 = W - PS, y2 = H - PB;
    const r = rng(29);
    const strip = topEdge(tk, C, r).replace(/^<svg[^>]*>|<\/svg>$/g, ''), hang = botEdge(bk, C, r).replace(/^<svg[^>]*>|<\/svg>$/g, '');
    let s = '';
    for (let k = -1; k <= 1; k++) { const x0 = PS + PBW + k * 120; s += '<g transform="translate(' + x0 + ' ' + (H - PB) + ')">' + hang + '</g>'; }
    s += '<rect x="' + (x1 + 3) + '" y="' + (y1 + 3) + '" width="' + (x2 - x1 - 6) + '" height="' + (y2 - y1 - 6) + '" fill="none" stroke="' + C.dark + '" stroke-width="6"/>' +
      '<rect x="' + (x1 + .5) + '" y="' + (y1 + .5) + '" width="' + (x2 - x1 - 1) + '" height="' + (y2 - y1 - 1) + '" fill="none" stroke="' + C.stone + '" stroke-width="1.4"/>' +
      '<rect x="' + (x1 + 8.5) + '" y="' + (y1 + 8.5) + '" width="' + (x2 - x1 - 17) + '" height="' + (y2 - y1 - 17) + '" fill="none" stroke="' + C.hot + '" stroke-opacity=".55" stroke-width="1"/>';
    for (let k = -1; k <= 1; k++) { const x0 = PS + PBW + k * 120; s += '<g transform="translate(' + x0 + ' ' + (PT - 26) + ')">' + strip + '</g>'; }
    const o = '<g transform="scale(.62)">' + corner(ck, C, rng(5)) + '</g>';
    s += '<g transform="translate(' + (x1 - 5) + ' ' + (y1 - 5) + ')">' + o + '</g>' +
      '<g transform="translate(' + (x2 + 5) + ' ' + (y1 - 5) + ') scale(-1 1)">' + o + '</g>' +
      '<g transform="translate(' + (x1 - 5) + ' ' + (y2 + 5) + ') scale(1 -1)">' + o + '</g>' +
      '<g transform="translate(' + (x2 + 5) + ' ' + (y2 + 5) + ') scale(-1 -1)">' + o + '</g>';
    return SV(W, H, s);
  }

  /* menu pointer (like the game's menu flourish) and a vine divider */
  function fleur(C) { return SV(40, 14, '<path d="M2 7H22" stroke="' + C.hot + '" stroke-width="1.2"/><path d="M22 7c4 -6 10 -6 12 -2c1 3 -2 5 -4 3" stroke="' + C.hot + '" stroke-width="1.3" fill="none"/><path d="M22 7c4 6 10 6 12 2c1 -3 -2 -5 -4 -3" stroke="' + C.hot + '" stroke-width="1.3" fill="none"/><path d="M36 7l3 -3l3 3l-3 3Z" fill="' + C.hot2 + '" transform="translate(-4 0)"/><circle cx="2" cy="7" r="1.6" fill="' + C.hot + '"/>'); }
  function vine(C) { let d = 'M0 6'; for (let x = 0; x <= 120; x += 4) d += 'L' + x + ' ' + f(6 - 3 * Math.sin(x / 120 * Math.PI * 4)); let t = ''; for (let x = 10; x < 120; x += 20) t += '<path d="M' + x + ' ' + f(6 - 3 * Math.sin(x / 120 * Math.PI * 4)) + 'l2 -5l1.5 5Z" fill="' + C.hotDk + '"/>'; return SV(120, 12, '<path d="' + d + '" stroke="' + C.hotDk + '" stroke-width="1.4" fill="none"/>' + t); }

  function decorate(area) {
    const root = document.documentElement, cs = getComputedStyle(root), get = k => rgb(cs.getPropertyValue(k).trim() || '#333');
    const bg = get('--bg'), paper = get('--paper'), ink = get('--ink'), hot = get('--hot'), hot2 = get('--hot2'), K = [0, 0, 0];
    const C = { dark: hx(mix(bg, K, .55)), stone: hx(mix(paper, ink, .2)), stoneHi: hx(mix(paper, ink, .38)), hot: hx(hot), hot2: hx(hot2), hotDk: hx(mix(hot, K, .55)), leaf: hx(mix(hot, K, .45)), pale: hx(mix(ink, hot2, .25)) };
    const [ck, tk, bk] = DECO[area] || DECO.graphite, r = rng(13 + area.length * 7);
    const set = (k, v) => root.style.setProperty(k, v);
    set('--hk-frame', url(frame(ck, C, r)));
    set('--hk-plat', url(platform(ck, tk, bk, C)));
    set('--hk-fleur', url(fleur(C)));
    set('--hk-vine', url(vine(C)));
  }

  function build() {
    const area = areaOf(), root = document.documentElement;
    if (!area) { if (scene) { scene.remove(); scene = null; curKey = ''; } ['--hk-frame', '--hk-plat', '--hk-fleur', '--hk-vine'].forEach(k => root.style.removeProperty(k)); return; }
    decorate(area);
    const W = window.innerWidth, H = window.innerHeight, key = area + W + 'x' + H;
    if (scene && key === curKey) return;
    curKey = key;
    const fn = AREAS[area] || AREAS.graphite, seed = [...area].reduce((a, c) => a + c.charCodeAt(0) * 31, 7);
    const parts = fn(W, H, rng(seed));
    if (!scene) { scene = document.createElement('div'); scene.id = 'hkScene'; scene.setAttribute('aria-hidden', 'true'); document.body.prepend(scene); }
    scene.innerHTML = '<div class="hk-l hk-far">' + svg('', parts.far, W, H) + '</div><div class="hk-l hk-glow">' + svg('', parts.lights, W, H) + '</div><div class="hk-l hk-mid">' + svg('', parts.mid, W, H) + '</div>';
  }
  window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(build, 300); });
  window.addEventListener('themechange', () => setTimeout(build, 0));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else setTimeout(build, 0);
  window.hkScene = build;
})();
