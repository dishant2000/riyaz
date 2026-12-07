/* Hallownest: area-wise pixel textures (sprite-style tiles), drawn once per area on a tiny canvas and used as CSS backgrounds.
   No animation, no per-frame work: one small image per area, cached. Only active while the HALLOWNEST style is selected. */
(function () {
  const cache = {};
  const rng = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const areaOf = () => { const t = document.documentElement.getAttribute('data-theme') || ''; const a = t.split('~'); return a[0] === 'hollow' ? a[1] : null; };
  const ctx2 = document.createElement('canvas').getContext('2d');
  function rgb(c) { ctx2.fillStyle = '#000'; ctx2.fillStyle = c; const x = ctx2.fillStyle; if (x[0] === '#') return [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)); return (x.match(/[\d.]+/g) || [0, 0, 0]).slice(0, 3).map(Number); }
  const mix = (a, b, k) => a.map((v, i) => Math.round(v * (1 - k) + b[i] * k));
  const css = a => 'rgb(' + a.join(',') + ')';

  /* recipe per area: block pattern + decoration */
  const AREA = {
    soul: ['brick', 'chip'], greenpath: ['rock', 'moss'], city: ['brick', 'drip'], crystal: ['rock', 'crystal'],
    fungal: ['rock', 'spot'], hive: ['hex', 'none'], infected: ['brick', 'blob'], deepnest: ['rock', 'web'],
    gardens: ['brick', 'thorn'], waterways: ['tile', 'drip'], edge: ['sand', 'chip'], palace: ['brick', 'chip'],
    basin: ['tile', 'chip'], graphite: ['brick', 'chip']
  };

  /* draw a 32x32 tile. base = surface colour, dk = mortar/shadow, hl = highlight, acc = area accent */
  function tile(kind, deco, base, dk, hl, acc, acc2, seed) {
    const S = 32, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), r = rng(seed), px = (x, y, col) => { g.fillStyle = col; g.fillRect(((x % S) + S) % S, ((y % S) + S) % S, 1, 1); };
    g.fillStyle = css(base); g.fillRect(0, 0, S, S);
    /* grain: dithered light/dark pixels */
    for (let i = 0; i < 150; i++) px(r() * S | 0, r() * S | 0, css(mix(base, r() < .5 ? dk : hl, .25 + r() * .2)));
    if (kind === 'brick' || kind === 'tile') {
      const bh = kind === 'tile' ? 16 : 8, bw = kind === 'tile' ? 16 : 16;
      for (let y = 0; y < S; y += bh) {
        const off = kind === 'brick' && (y / bh) % 2 ? bw / 2 : 0;
        for (let x = 0; x < S; x++) px(x, y, css(dk));
        for (let x = 0; x < S; x++) px(x, y + 1, css(mix(base, hl, .35)));
        for (let x = off; x < S + off; x += bw) for (let yy = 0; yy < bh; yy++) { px(x, y + yy, css(dk)); px(x + 1, y + yy + 1, css(mix(base, hl, .25))); }
        for (let x = 0; x < S; x++) px(x, y + bh - 1, css(mix(base, dk, .45)));
      }
    } else if (kind === 'rock') {
      /* irregular stones: random cracks */
      for (let k = 0; k < 7; k++) { let x = r() * S | 0, y = r() * S | 0; const len = 5 + r() * 9 | 0; for (let i = 0; i < len; i++) { px(x, y, css(dk)); px(x, y - 1, css(mix(base, hl, .3))); x += r() < .6 ? 1 : 0; y += r() < .5 ? 1 : (r() < .5 ? -1 : 0); } }
    } else if (kind === 'hex') {
      const pts = [[0, 4], [8, 0], [16, 4], [16, 12], [8, 16], [0, 12]];
      for (let oy = 0; oy < S; oy += 16) for (let ox = (oy / 16) % 2 ? 8 : 0; ox < S + 8; ox += 16) for (let i = 0; i < 6; i++) { const [a, b] = pts[i], [c2, d] = pts[(i + 1) % 6]; const n = Math.max(Math.abs(c2 - a), Math.abs(d - b)); for (let t = 0; t <= n; t++) px(ox + Math.round(a + (c2 - a) * t / n) - 8, oy + Math.round(b + (d - b) * t / n) - 4, css(dk)); }
      for (let i = 0; i < 6; i++) px(r() * S | 0, r() * S | 0, css(mix(base, acc, .5)));
    } else if (kind === 'sand') {
      for (let i = 0; i < 160; i++) px(r() * S | 0, r() * S | 0, css(mix(base, r() < .5 ? hl : dk, .4)));
      for (let y = 6; y < S; y += 11) for (let x = 0; x < S; x++) if (Math.sin((x + y) * .5) > .6) px(x, y + (x % 3 === 0 ? 1 : 0), css(mix(base, dk, .35)));
    }
    /* area decoration */
    const A = css(acc), A2 = css(acc2), Ad = css(mix(acc, dk, .45));
    if (deco === 'moss') for (let x = 0; x < S; x++) { const h = r() * 3 | 0; for (let y = 0; y <= h; y++) px(x, (x > 15 ? 8 : 0) + y + 1, y === h ? A : Ad); if (r() < .12) px(x, 18 + (r() * 6 | 0), A); }
    if (deco === 'crystal') for (let k = 0; k < 2; k++) { const x = 4 + r() * 24 | 0, y = 6 + r() * 20 | 0; for (let i = 0; i < 6; i++) { px(x, y - i, i < 2 ? A2 : A); px(x + 1, y - i + 1, Ad); } px(x - 1, y - 2, A); px(x + 2, y - 3, A2); }
    if (deco === 'blob') for (let k = 0; k < 3; k++) { const x = r() * S | 0, y = r() * S | 0, rr = 1 + (r() * 2 | 0); for (let dx = -rr; dx <= rr; dx++) for (let dy = -rr; dy <= rr; dy++) if (dx * dx + dy * dy <= rr * rr) px(x + dx, y + dy, (dx + dy < 0) ? A2 : A); }
    if (deco === 'web') { for (let i = 0; i < S; i += 2) { px(i, i, css(mix(base, hl, .55))); px(S - i, i, css(mix(base, hl, .4))); } }
    if (deco === 'drip') for (let k = 0; k < 4; k++) { const x = r() * S | 0, y = r() * S | 0, l = 2 + r() * 5 | 0; for (let i = 0; i < l; i++) px(x, y + i, i === l - 1 ? A2 : css(mix(base, acc, .35))); }
    if (deco === 'spot') for (let k = 0; k < 5; k++) { const x = r() * S | 0, y = r() * S | 0; px(x, y, A); px(x + 1, y, A); px(x, y + 1, Ad); px(x + 1, y + 1, Ad); }
    if (deco === 'thorn') for (let k = 0; k < 3; k++) { let x = r() * S | 0, y = r() * S | 0; for (let i = 0; i < 7; i++) { px(x, y, css(dk)); if (i % 3 === 1) px(x + 1, y - 1, A); x++; y += r() < .5 ? 1 : 0; } }
    if (deco === 'chip') for (let k = 0; k < 4; k++) { const x = r() * S | 0, y = r() * S | 0; px(x, y, css(mix(base, hl, .6))); px(x + 1, y, css(mix(base, acc, .3))); }
    return c.toDataURL('image/png');
  }

  function apply() {
    const root = document.documentElement, area = areaOf();
    if (!area) { ['--tile', '--wall', '--tile-hd'].forEach(k => root.style.removeProperty(k)); return; }
    const cs = getComputedStyle(root), get = k => rgb(cs.getPropertyValue(k).trim() || '#222');
    const paper = get('--paper'), bg = get('--bg'), hot = get('--hot'), hot2 = get('--hot2'), ink = get('--ink');
    const key = area + paper + bg + hot;
    if (!cache[key]) {
      const [kind, deco] = AREA[area] || AREA.graphite, seed = [...area].reduce((a, c) => a + c.charCodeAt(0) * 31, 11);
      const black = [0, 0, 0];
      cache[key] = {
        tile: tile(kind, deco, mix(paper, hot, .05), mix(paper, black, .55), mix(paper, ink, .22), mix(hot, paper, .25), hot2, seed),
        wall: tile(kind, deco, mix(bg, hot, .06), mix(bg, black, .6), mix(bg, ink, .16), mix(hot, bg, .45), mix(hot2, bg, .3), seed + 5),
        hd: tile(kind, 'none', mix(paper, black, .25), mix(paper, black, .7), mix(paper, ink, .18), hot, hot2, seed + 9)
      };
    }
    root.style.setProperty('--tile', 'url(' + cache[key].tile + ')');
    root.style.setProperty('--wall', 'url(' + cache[key].wall + ')');
    root.style.setProperty('--tile-hd', 'url(' + cache[key].hd + ')');
  }
  window.addEventListener('themechange', () => setTimeout(apply, 0));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', apply); else setTimeout(apply, 0);
  window.hkTiles = apply;
})();
