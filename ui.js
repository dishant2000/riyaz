'use strict';
/* ============ shell: tabs, dock, runner, Today, Data, generic stage page ============ */
const TOOLS = {}, PAGES = {};
let TAB = '', cleanup = null;
const main = $('#main');

let _tt = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(_tt); _tt = setTimeout(() => { t.hidden = true; }, 2800); }
function pulseMetro() { const b = $('#metBtn'); if (!b) return; b.classList.add('pulse'); setTimeout(() => b.classList.remove('pulse'), 90); }

/* ---------- tabs ---------- */
const TABS = [{ id: 'today', label: 'TODAY' }].concat(STAGES.map(s => ({ id: s.id, label: s.n + ' ' + s.short }))).concat([{ id: 'notes', label: 'NOTES' }, { id: 'guide', label: 'GUIDE' }, { id: 'tips', label: 'TIPS' }, { id: 'settings', label: 'SETTINGS' }]);
function buildTabs() {
  $('#tabs').innerHTML = TABS.map(t => '<button data-t="' + t.id + '" data-noic>' + ic(t.id) + '<span class="lb">' + esc(t.label.replace(/^\d\s/, '')) + '</span></button>').join('');
  $('#tabs').insertAdjacentHTML('beforeend', '<button data-act="tracks" data-noic class="nav-extra">' + ic('tracks') + '<span class="lb">BACKING TRACKS</span></button>');
  $('#tabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) { setTab(b.dataset.t); navClose(); return; } if (e.target.closest('[data-act=tracks]')) { navClose(); const t = $('#trkBtn'); if (t) t.click(); } };
  $('#menuBtn').onclick = () => (document.body.classList.contains('nav-open') ? navClose() : navOpen());
  $('#navScrim').onclick = navClose;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') navClose(); });
}
function navOpen() { document.body.classList.add('nav-open'); $('#navScrim').hidden = false; $('#menuBtn').setAttribute('aria-expanded', 'true'); }
function navClose() { document.body.classList.remove('nav-open'); $('#navScrim').hidden = true; $('#menuBtn').setAttribute('aria-expanded', 'false'); }
/* long reading pages: every box becomes a closed fold (one heading per line), the person opens only what they need */
function foldBoxes(root) {
  root.querySelectorAll(':scope>section.box:not(.hero)').forEach((b, i) => {
    let h = b.querySelector(':scope>h2,:scope>h3'), nested = false; if (!h) { h = b.querySelector('h3,h2'); nested = true; } if (!h) return;
    const d = document.createElement('details'); d.className = 'box fold'; const sm = document.createElement('summary'); sm.innerHTML = '<b>' + h.innerHTML + '</b>';
    if (nested) h.classList.add('fold-nh'); else h.remove(); const w = document.createElement('div'); while (b.firstChild) w.appendChild(b.firstChild); d.appendChild(sm); d.appendChild(w); b.replaceWith(d);
  });
}
function setTab(id, push) {
  if (id === 'data') id = 'settings';
  if (!PAGES[id]) id = 'today';
  stageTimerStop(true);
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  if (window.ToolSheet) ToolSheet.clear();
  TAB = id;
  if (push !== false && location.hash.slice(1) !== id) location.hash = id;
  if (window.trackView) trackView('/' + id);
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === id));
  { const t = TABS.find(x => x.id === id), pt = $('#pageTitle'); if (pt && t) pt.textContent = t.label.replace(/^\d\s/, ''); }
  main.innerHTML = ''; main.classList.remove('stagepg');
  try { cleanup = PAGES[id](main) || null; } catch (e) { console.error(e); main.innerHTML = '<section class="box"><h2>ERROR</h2><pre>' + esc(e.stack || e) + '</pre></section>'; }
  pageHero(id);
  if (id === 'tips' || id === 'guide') foldBoxes(main);
  if (window.sfxNav) sfxNav();
  if (window.fxCount) fxCount(main);
  window.scrollTo(0, 0);
  main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); clearTimeout(window._enT); window._enT = setTimeout(() => main.classList.remove('enter'), 650);
  volSync();
}

/* % readout next to every volume slider (values live in S.cfg, so they sync with the rest) */
const VOLR = '#droneVol,#sfVol,#trVol,#metVol,#instVol';
function volSync() {
  document.querySelectorAll(VOLR).forEach(r => {
    if (!r._vb) { const o = document.createElement('output'); o.className = 'vol-pct'; r._vb = o; r.after(o); }
    const mn = +r.min || 0, mx = +r.max || 1, pct = ((+r.value - mn) / (mx - mn)) * 100;
    r._vb.textContent = Math.round(pct) + '%'; r.style.setProperty('--vp', pct.toFixed(1) + '%');
  });
}
document.addEventListener('input', e => { if (e.target && e.target._vb) volSync(); });

/* hero banner for pages that start with a plain box (same look as TODAY) */
const HERO_INFO = {
  notes: ['YOUR PRACTICE LOG', 'Three notebooks: RIYAZ (after each stage), SONG (per piece), MY NOTES (free).'],
  look: ['MAKE IT YOURS', 'Pick a style, a colour and fonts. It applies instantly and is remembered on this device.'],
  settings: ['PREFERENCES & DATA', 'Appearance, sync, backups and resets in one place.'],
  tips: ['VOICE CARE', null], data: ['PREFERENCES & DATA', null]
};
function pageHero(id) {
  const inf = HERO_INFO[id]; if (!inf) return;
  const f = main.querySelector(':scope>section.box'); if (!f) return;
  if (f.classList.contains('hero')) { if (!f.querySelector('.kicker')) f.insertAdjacentHTML('afterbegin', '<div class="kicker">' + inf[0] + '</div>'); return; }
  const h = f.querySelector(':scope>h2'); if (!h) return;
  const hero = document.createElement('section'); hero.className = 'box hero';
  hero.innerHTML = '<div class="kicker">' + inf[0] + '</div>'; hero.appendChild(h);
  if (inf[1]) hero.insertAdjacentHTML('beforeend', '<p class="hint">' + inf[1] + '</p>');
  f.parentNode.insertBefore(hero, f);
  const q = f.querySelector(':scope>p.mut'); if (q && /Pick a look|Two choices/.test(q.textContent)) q.remove();
  if (!f.children.length) f.remove();
}

/* ---------- themes ---------- */
const STYLES = [
  { id: 'brutal', name: 'BRUTALISM', desc: 'Thick borders, hard shadows, loud colour.', dark: 'both' },
  { id: 'glass', name: 'LIQUID GLASS', desc: 'Frosted glass over slowly drifting colour (Apple-style).', dark: 'dark' },
  { id: 'soft', name: 'SOFT · BENTO', desc: 'Clean, rounded cards with soft shadows (modern app look).', dark: 'both' },
  { id: 'terminal', name: 'TERMINAL', desc: 'Retro monospace on black with a glow.', dark: 'dark' },
  { id: 'paper', name: 'PAPER', desc: 'Warm serif notebook feel.', dark: 'light' },
  { id: 'studio', name: 'STUDIO \u00B7 RACK', desc: 'Classic recording-studio hardware: faceplates, screws, LED meters, lit push-buttons (compressor / limiter look).', dark: 'dark' },
  { id: 'minimal', name: 'MINIMAL', desc: 'Less, but better: warm greys, lots of space, flat surfaces, one quiet accent (pair it with SEPIA).', dark: 'both' },
  { id: 'vice', name: 'GTA 6 \u00B7 VICE', desc: 'Night-city dark with a violet-pink-orange gradient, pill buttons, heavy tight headings (PortWatch VI look).', dark: 'dark' }
];
/* shared colour palettes: id, name, hue, accent, accent2, blue, dark-by-default */
const PALS = [
  ['cream', 'CREAM', 45, '#ff5f93', '#ffe08a', '#4757e0'], ['sakura', 'SAKURA', 340, '#ff6397', '#ffd1e3', '#9a4fd0'],
  ['sunset', 'SUNSET', 14, '#ff6b5e', '#ffc857', '#8a3fa8'], ['peach', 'PEACH', 20, '#ff7a59', '#ffe0d3', '#e8603f'],
  ['gold', 'GOLD', 42, '#f5b301', '#ffe08a', '#b07a00'], ['crimson', 'CRIMSON', 355, '#e5484d', '#ffb4a2', '#b4262b'],
  ['sage', 'SAGE', 140, '#4fae78', '#d3e7aa', '#4d7a9c'], ['mint', 'MINT', 160, '#1fb386', '#cdeedf', '#128a68'],
  ['green', 'MATRIX', 135, '#39ff88', '#1fae52', '#4de3ff'], ['forest', 'FOREST', 150, '#ffb36b', '#c6e46a', '#7fd6bd', 1],
  ['ocean', 'OCEAN', 190, '#12a8c9', '#ffe08a', '#0277bd'], ['sky', 'SKY', 215, '#4f93f0', '#ffe39a', '#3d5fc0'],
  ['midnight', 'MIDNIGHT', 225, '#7aa2ff', '#ffd166', '#8fd8ff', 1], ['violet', 'AURORA', 255, '#7a8cff', '#ff8ad8', '#5ee0ff', 1],
  ['lavender', 'LAVENDER', 265, '#9a78ee', '#ffe08a', '#6a5bd0'], ['night', 'NIGHT', 35, '#ff7fa1', '#e8c24a', '#8fa2ff', 1],
  ['amber', 'AMBER VU', 38, '#ffb02e', '#ff7a1a', '#7ad1ff', 1], ['teal', 'NEVE TEAL', 175, '#2ee6c8', '#9bf0a8', '#6fb8ff', 1], ['led', 'LED RED', 5, '#ff4b3a', '#ffb02e', '#7ad1ff', 1],
  ['gta', 'VICE CITY', 330, '#ff2e7e', '#ff8a3d', '#7a5cff', 1], ['graphite', 'GRAPHITE', 220, '#8791a8', '#d5d9e3', '#3a4252', 0, 1],
  ['sepia', 'SEPIA', 28, '#8B5E3C', '#d9c3a8', '#8B5E3C']
];
/* hand-tuned originals, kept where they exist: LEG[style][palette] = css theme id */
const LEG = {
  brutal: { cream: 'cream', sage: 'sage', sky: 'sky', lavender: 'lavender', sakura: 'sakura', sunset: 'sunset', ocean: 'ocean', night: 'night', forest: 'forest', midnight: 'midnight' },
  glass: { violet: 'aurora', sunset: 'glass-sunset', ocean: 'glass-ocean', graphite: 'glass-mono' },
  soft: { sky: 'soft-cloud', peach: 'soft-peach', mint: 'soft-mint', lavender: 'soft-lilac', midnight: 'soft-ink' },
  terminal: { green: 'terminal', gold: 'terminal-amber', ocean: 'terminal-cyan' },
  paper: { cream: 'paper' },
  vice: {},
  minimal: {}
};
const LEG_DARK = { night: 1, forest: 1, midnight: 1, 'soft-ink': 1 };
const palOf = id => PALS.find(p => p[0] === id) || PALS[0];
const styleOf = id => STYLES.find(s => s.id === id) || STYLES[0];
function resolveTheme(style, pal, mode) {
  const st = styleOf(style), p = palOf(pal);
  let m = st.dark === 'dark' ? 'dark' : st.dark === 'light' ? 'light' : (mode === 'light' || mode === 'dark' ? mode : (p[6] ? 'dark' : 'light'));
  const lg = (LEG[st.id] || {})[p[0]];
  if (lg) { const ld = st.dark === 'dark' || LEG_DARK[lg] ? 'dark' : 'light'; if (ld === m) return lg; }
  return st.id + '~' + p[0] + '~' + m;
}
function parseTheme(id) {
  if (id && id.indexOf('~') > 0) { const a = id.split('~'); if (STYLES.some(s => s.id === a[0]) && PALS.some(p => p[0] === a[1])) return { style: a[0], pal: a[1], mode: a[2] || 'light' }; }
  for (const s in LEG) for (const p in LEG[s]) if (LEG[s][p] === id) return { style: s, pal: p, mode: (s === 'glass' || s === 'terminal' || LEG_DARK[id]) ? 'dark' : 'light' };
  return { style: 'brutal', pal: 'cream', mode: 'light' };
}
const validTheme = id => !!id && (id.indexOf('~') > 0 ? (a => STYLES.some(x => x.id === a[0]) && PALS.some(x => x[0] === a[1]))(id.split('~')) : Object.keys(LEG).some(k => Object.values(LEG[k]).includes(id)));
const themeStyle = id => parseTheme(id).style;
const THEMES = [].concat.apply([], Object.keys(LEG).map(s => Object.values(LEG[s]).map(id => [id, s])));
function hsl(h, s, l, a) { return 'hsl(' + Math.round(h) + ' ' + Math.round(s) + '% ' + Math.round(l) + '%' + (a != null ? ' / ' + a : '') + ')'; }
function themeVars(style, pal, mode) {
  let p = palOf(pal), h = p[2], mono = p[7], hot = p[3], hot2 = p[4], blue = p[5], dk = mode === 'dark', sat = mono ? 6 : 1;
  const v = { '--hot': hot, '--hot2': hot2, '--blue': blue, '--heat': hot };
  const ink = (l, s) => hsl(h, mono ? 8 : s, l);
  if (style === 'glass') {
    Object.assign(v, { '--bg': hsl(h, mono ? 6 : 55, 6), '--paper': hsl(h, mono ? 6 : 40, 14), '--b1': hsl(h, 90, 55, .5), '--b2': hsl(h + 40, 85, 55, .38), '--b3': hsl(h - 45, 85, 55, .32), '--b4': hsl(h + 90, 80, 60, .26), '--on-hot': hsl(h, 50, 8) });
    if (mono) { v['--hot'] = '#e8ecf5'; v['--hot2'] = '#cfd6e6'; v['--blue'] = '#b9c4dc'; v['--on-hot'] = '#111'; v['--heat'] = '#c9d1e3'; }
  } else if (style === 'terminal') {
    const tc = mono ? 'hsl(0 0% 80%)' : hsl(h, 100, 70);
    Object.assign(v, { '--bg': hsl(h, mono ? 0 : 60, 3), '--paper': hsl(h, mono ? 0 : 50, 6), '--ink': tc, '--on': hsl(h, mono ? 0 : 60, 3), '--hot': mono ? '#eee' : hsl(h, 100, 55), '--hot2': mono ? '#aaa' : hsl(h, 90, 40), '--blue': mono ? '#ccc' : hsl(h, 100, 80), '--mut': hsl(h, mono ? 0 : 45, 45), '--line': hsl(h, mono ? 0 : 100, 70, .4), '--grid': hsl(h, mono ? 0 : 100, 70, .04), '--glow': hsl(h, mono ? 0 : 100, 55, .28), '--soft': 'rgba(0,0,0,.4)' });
    v['--heat'] = v['--hot'];
  } else if (style === 'studio') {
    Object.assign(v, { '--bg': hsl(h, mono ? 0 : 8, 6), '--paper': hsl(h, mono ? 0 : 7, 15), '--ink': hsl(40, 14, 90), '--on': hsl(h, 8, 8), '--on-hot': '#160c00', '--mut': hsl(40, 8, 60), '--line': 'rgba(0,0,0,.65)', '--soft': 'rgba(0,0,0,.45)', '--grid': 'rgba(255,255,255,.02)', '--ok': '#3ddc84', '--bad': '#ff4b3a' });
    if (mono) { v['--hot'] = '#f0f0ee'; v['--hot2'] = '#bdbdb8'; v['--blue'] = '#9fa4ad'; v['--on-hot'] = '#111'; }
  } else if (style === 'vice') {
    const gta = pal === 'gta';
    Object.assign(v, { '--bg': gta ? '#0b0c12' : hsl(h, 28, 6.5), '--paper': gta ? '#12131c' : hsl(h, 24, 10), '--ink': gta ? '#eceef3' : hsl(h, 20, 93), '--on': gta ? '#0b0c12' : hsl(h, 28, 6.5), '--on-hot': '#fff', '--mut': gta ? '#9297a7' : hsl(h, 10, 62), '--line': gta ? '#262838' : hsl(h, 20, 20), '--soft': gta ? '#161722' : hsl(h, 22, 12), '--grid': 'rgba(255,255,255,.03)', '--grad': 'linear-gradient(90deg,' + blue + ' 0%,' + hot + ' 55%,' + hot2 + ' 100%)' });
    if (mono) { v['--hot'] = '#e8ecf5'; v['--on-hot'] = '#111'; v['--blue'] = '#9aa3b8'; v['--hot2'] = '#cfd6e6'; v['--grad'] = 'linear-gradient(90deg,#9aa3b8,#e8ecf5)'; }
  } else if (style === 'minimal') {
    /* MINIMAL: fixed warm neutrals (no pure #fff / #000), only the accent comes from the colour; SEPIA is the native pair */
    const sep = pal === 'sepia', acc = sep ? (dk ? '#C49A6C' : '#8B5E3C') : mono ? (dk ? '#B9BFCB' : '#454C5A') : hot, sys = 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif';
    if (mono) {   /* GRAPHITE: cool, neutral greys instead of warm paper */
      if (dk) Object.assign(v, { '--bg': '#121214', '--paper': '#1B1B1E', '--ink': '#E6E6E9', '--on': '#121214', '--mut': '#8A8A91', '--line': '#2C2C31', '--soft': 'transparent', '--grid': 'transparent' });
      else Object.assign(v, { '--bg': '#F3F3F1', '--paper': '#EAEAE7', '--ink': '#232327', '--on': '#F3F3F1', '--mut': '#7F7F86', '--line': '#D3D3CF', '--soft': 'transparent', '--grid': 'transparent' });
    } else if (dk) Object.assign(v, { '--bg': '#141210', '--paper': '#1E1B18', '--ink': '#E8E2D8', '--on': '#141210', '--mut': '#8A8279', '--line': '#2E2A26', '--soft': 'transparent', '--grid': 'transparent' });
    else Object.assign(v, { '--bg': '#F5F1EA', '--paper': '#EDE7DC', '--ink': '#2B2724', '--on': '#F5F1EA', '--mut': '#8A8279', '--line': '#D6CEC1', '--soft': 'transparent', '--grid': 'transparent' });
    Object.assign(v, { '--hot': acc, '--heat': acc, '--blue': acc, '--hot2': 'color-mix(in srgb,' + acc + ' 16%,' + v['--paper'] + ')', '--head': sys, '--body': sys });
  } else if (style === 'soft') {
    if (mono) { v['--hot'] = v['--heat'] = dk ? '#A9B0BC' : '#3F4552'; hot = v['--hot']; }
    if (dk) Object.assign(v, { '--bg': hsl(h, mono ? 5 : 22, 7), '--paper': hsl(h, mono ? 5 : 20, 12), '--ink': hsl(h, mono ? 5 : 40, 93), '--on': hsl(h, 22, 7), '--on-hot': hsl(h, 22, 7), '--hot2': hsl(h, 30, 22), '--blue': hot, '--mut': hsl(h, 12, 66), '--soft': 'rgba(0,0,0,.35)', '--line': 'rgba(255,255,255,.14)', '--grid': 'rgba(255,255,255,.03)' });
    else Object.assign(v, { '--bg': hsl(h, mono ? 6 : 50, 94), '--paper': '#fff', '--ink': ink(16, 38), '--on': '#fff', '--hot2': hsl(h, mono ? 6 : 85, 91), '--blue': blue, '--mut': hsl(h, 14, 40) });
  } else if (style === 'paper') {
    const extraWarm = (pal === 'amber' || pal === 'gold' || pal === 'night' || pal === 'peach');
    Object.assign(v, { '--head': 'Georgia,"Times New Roman",serif', '--body': 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', '--bg': extraWarm ? '#d1c0a2' : '#d9ccb4', '--paper': extraWarm ? '#e2d3b8' : '#e8dec8', '--ink': '#2b241d', '--on': '#efe6d4', '--on-hot': '#f7f0e2', '--hot': hsl(h, 46, 40), '--hot2': '#d8c8aa', '--blue': '#365f85', '--mut': '#685b4d', '--soft': 'rgba(43,36,29,.08)', '--line': 'rgba(43,36,29,.18)', '--grid': 'rgba(43,36,29,.025)' });
    v['--heat'] = v['--hot'];
  } else if (dk) {
    Object.assign(v, { '--bg': hsl(h, mono ? 5 : 30, 9), '--paper': hsl(h, mono ? 5 : 25, 14), '--ink': hsl(h, mono ? 5 : 30, 90), '--on': hsl(h, 30, 9), '--mut': hsl(h, 14, 66), '--grid': 'rgba(255,255,255,.03)', '--soft': 'rgba(0,0,0,.35)', '--line': 'rgba(255,255,255,.3)' });
  } else {
    Object.assign(v, { '--bg': hsl(h, mono ? 6 : 42, 90), '--paper': hsl(h, mono ? 6 : 60, 98), '--ink': ink(18, 35), '--on': hsl(h, 60, 98), '--mut': hsl(h, 14, 38), '--grid': 'rgba(0,0,0,.04)', '--soft': 'rgba(0,0,0,.14)', '--line': 'rgba(0,0,0,.35)' });
  }
  return v;
}
const themeOptions = () => STYLES.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('');
const palsFor = style => PALS;
const palOptions = style => palsFor(style).map(p => '<option value="' + p[0] + '">' + p[1] + '</option>').join('');
/* text that sits on the accent colour (START button, hero) is always readable: pick dark or white ink by contrast and tint the hero gradient end to match */
const _cv = document.createElement('canvas').getContext('2d');
function _rgb(c) { try { _cv.fillStyle = '#000'; _cv.fillStyle = c; const x = _cv.fillStyle; if (x[0] === '#') return [1, 3, 5].map(i => parseInt(x.substr(i, 2), 16)); const m = x.match(/[\d.]+/g); return m.slice(0, 3).map(Number); } catch (e) { return [128, 128, 128]; } }
const _lum = a => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(a[0]) + .7152 * f(a[1]) + .0722 * f(a[2]); };
const _cr = (a, b) => { const x = _lum(a), y = _lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
function readableOnHot(v) {
  const hot = _rgb(v['--hot']), dark = [20, 17, 10], white = [255, 255, 255];
  const mix = (a, b, k) => a.map((x, i) => Math.round(x * (1 - k) + b[i] * k));
  const endLight = mix(hot, white, .3), endDark = mix(hot, [0, 0, 0], .15);
  const dk = _cr(dark, hot), wh = _cr(white, hot);
  if (dk >= wh) { v['--on-hot'] = 'rgb(20,17,10)'; v['--on-hot-inv'] = '#fff'; v['--hot-end'] = 'rgb(' + endLight.join(',') + ')'; } else { v['--on-hot'] = '#fff'; v['--on-hot-inv'] = 'rgb(20,17,10)'; v['--hot-end'] = 'rgb(' + endDark.join(',') + ')'; }
}
let _tv = [];
function applyTheme(t) {
  if (t === 'gta') { t = 'vice~gta~dark'; S.cfg.theme = t; }
  if (/^hollow~/.test(t || '')) { t = 'soft~violet~dark'; S.cfg.theme = t; }
  if (!validTheme(t)) t = 'soft~violet~dark';
  const r = document.documentElement, q = parseTheme(t);
  _tv.forEach(k => r.style.removeProperty(k)); _tv = [];
  if (t.indexOf('~') > 0) { const v = themeVars(q.style, q.pal, q.mode); readableOnHot(v); for (const k in v) { r.style.setProperty(k, v[k]); _tv.push(k); } }
  r.style.removeProperty('background');   /* pre-paint colour from index.html: the theme's --bg takes over now */
  r.setAttribute('data-theme', t); r.setAttribute('data-style', q.style === 'minimal' ? 'soft' : q.style);
  if (q.style === 'minimal') r.setAttribute('data-min', ''); else r.removeAttribute('data-min');
  if (t.indexOf('~') < 0) { const hv = getComputedStyle(r).getPropertyValue('--hot').trim(); if (hv) { const v = { '--hot': hv }; readableOnHot(v); delete v['--hot']; for (const k in v) { r.style.setProperty(k, v[k]); _tv.push(k); } } }
  if (q.style === 'studio' && !document.getElementById('studio-font')) { const l = document.createElement('link'); l.id = 'studio-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@500;600;700&family=Barlow:wght@400;500;600&family=Share+Tech+Mono&display=swap'; document.head.appendChild(l); }
  if (q.style === 'vice' && !document.getElementById('vice-font')) { const l = document.createElement('link'); l.id = 'vice-font'; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,600;0,800;0,900;1,800;1,900&family=Inter+Tight:wght@600;800;900&family=Inter:wght@400;500;600;700&display=swap'; document.head.appendChild(l); }
  const cs = getComputedStyle(r), bg = cs.getPropertyValue('--bg').trim();
  const m = document.querySelector('meta[name="theme-color"]'); if (m && bg) m.setAttribute('content', bg);
  let dark = q.mode === 'dark';
  if (dark) r.setAttribute('data-dark', ''); else r.removeAttribute('data-dark');
  try { const lg = document.querySelector('.logo'); if (lg) { const m = getComputedStyle(lg).color.match(/\d+(\.\d+)?/g) || [255, 255, 255]; const lum = (0.299 * m[0] + 0.587 * m[1] + 0.114 * m[2]) / 255; lg.classList.toggle('logo-lt', lum < 0.5); } } catch (e) { /* ignore */ }   /* dark header text = light page: show the light logo */
  try { window.dispatchEvent(new Event('themechange')); } catch (e) { /* ignore */ }
}
/* two-level theme choice: STYLE, COLOUR, LIGHT/DARK. Used by dock, settings and the themes page. */
function setTheme(style, pal, mode) {
  const c = S.cfg, cur = parseTheme(c.theme); if (style === 'minimal' && cur.style !== 'minimal' && (!pal || pal === cur.pal)) pal = 'sepia';
  style = style || cur.style; pal = pal || cur.pal;
  if (!palsFor(style).some(p => p[0] === pal)) pal = 'cream';
  if (!(mode === 'light' || mode === 'dark')) mode = 'auto';
  c.mode = mode; const id = resolveTheme(style, pal, mode);
  c.theme = id; applyTheme(id); save(); themeSync();
}
function themeSync() {
  const q = parseTheme(S.cfg.theme), st = styleOf(q.style);
  document.querySelectorAll('.thStyle').forEach(s => { s.value = q.style; });
  document.querySelectorAll('.thPal').forEach(s => { if (s.dataset.sty !== q.style) { s.innerHTML = palOptions(q.style); s.dataset.sty = q.style; } s.value = q.pal; });
  document.querySelectorAll('.thMode').forEach(s => { s.value = st.dark === 'both' ? q.mode : st.dark; s.disabled = st.dark !== 'both'; });
  document.querySelectorAll('.tcard[data-pal]').forEach(b => b.classList.toggle('on', b.dataset.pal === q.pal));
  document.querySelectorAll('.stychip').forEach(b => b.classList.toggle('on', b.dataset.sty === q.style));
}
function themeBind(root) {
  const g = c => root.querySelector(c), sS = g('.thStyle'), sP = g('.thPal'), sM = g('.thMode');
  const cur = () => [sS ? sS.value : parseTheme(S.cfg.theme).style, sP ? sP.value : parseTheme(S.cfg.theme).pal];
  if (sM) sM.innerHTML = '<option value="light">LIGHT</option><option value="dark">DARK</option>';
  if (sS) { sS.innerHTML = themeOptions(); sS.onchange = () => setTheme(sS.value, cur()[1], sM ? sM.value : S.cfg.mode); }
  if (sP) { sP.innerHTML = palOptions(parseTheme(S.cfg.theme).style); sP.dataset.sty = parseTheme(S.cfg.theme).style; sP.onchange = () => setTheme(cur()[0], sP.value, 'auto'); }
  if (sM) sM.onchange = () => setTheme(cur()[0], cur()[1], sM.value);
}

/* ---------- dock ---------- */
function buildDock() {
  const sel = $('#saSel');
  for (let m = 41; m <= 72; m++) { const o = document.createElement('option'); o.value = m; o.textContent = midiName(m) + ' · ' + midiHz(m).toFixed(0) + 'Hz'; sel.appendChild(o); }
  sel.value = S.cfg.sa;
  sel.onchange = () => { S.cfg.sa = +sel.value; save(); if (DR.on) droneStart(); };
  $('#droneBtn').onclick = () => { if (DR.on) droneStop(); else droneStart(); };
  const v = $('#droneVol'); v.value = S.cfg.drone.vol;
  v.oninput = () => { S.cfg.drone.vol = +v.value; if (DR.gain) DR.gain.gain.setTargetAtTime(volCurve(S.cfg.drone.vol, 0.5) * 0.45, ac().currentTime, 0.03); save(); };
  setTimeout(volSync, 0);
  const tn = $('#droneTune'); tn.value = S.cfg.drone.tune;
  tn.onchange = () => { S.cfg.drone.tune = tn.value; save(); if (DR.on) droneStart(); };
  $('#metBtn').onclick = () => { if (MT.on) metStop(); else metStart(); };
  const mvl = $('#metVol'); mvl.value = S.cfg.metro.vol == null ? 0.7 : S.cfg.metro.vol; mvl.oninput = () => { S.cfg.metro.vol = +mvl.value; save(); };
  const b = $('#metBpm'); b.value = S.cfg.metro.bpm;
  b.oninput = () => { const v = +b.value; if (v >= 30 && v <= 300) { S.cfg.metro.bpm = Math.round(v); const ab = document.getElementById('a-bpm'); if (ab) { ab.value = Math.min(240, S.cfg.metro.bpm); const av = document.getElementById('a-bpmv'); if (av) av.textContent = S.cfg.metro.bpm; } } };
  b.onchange = () => { S.cfg.metro.bpm = clamp(+b.value || 80, 30, 300); b.value = S.cfg.metro.bpm; save(); };
  const tl = $('#metTaal'); tl.value = S.cfg.metro.taal || 'click';
  tl.onchange = () => { S.cfg.metro.taal = tl.value; save(); taalVis(); if (MT.on) metStart(); };
  taalVis();
  const su = $('#metSub'); su.value = S.cfg.metro.sub;
  su.onchange = () => { S.cfg.metro.sub = su.value; save(); if (MT.on) metStart(); };
  themeBind($('#dockAdv')); themeSync();
  /* audio panel: group headers get their icons; the "more" part remembers whether it was open */
  document.querySelectorAll('#dockAdv [data-dgic]').forEach(n => { n.innerHTML = ic(n.dataset.dgic); });
  { const mo = $('#dgMore'); if (mo) { mo.open = !!(S.cfg && S.cfg.dockMore); mo.addEventListener('toggle', () => { S.cfg.dockMore = mo.open; save(); }); } }
  $('#runbar').onclick = e => {
    const b2 = e.target.closest('[data-r]'); if (!b2) return;
    const a = b2.dataset.r;
    if (a === 'more') { const rb = $('#runbar'); rb.dataset.more = rb.dataset.more === '1' ? '0' : '1'; drawRunbar(); } else if (a === 'voice') { S.cfg.runVoice = S.cfg.runVoice === false; save(); drawRunbar(); toast('Voice ' + (S.cfg.runVoice === false ? 'off' : 'on')); } else if (a === 'pause') runPause(); else if (a === 'plus') runPlus(); else if (a === 'skip') runFinish(false); else if (a === 'skipx') { runFinish(false, true); toast('Skipped. That time was not counted.'); } else if (a === 'stop') runStop(); else if (a === 'finall') runFinishAll(); else if (a === 'add1') runAdd(1); else if (a === 'add2') runAdd(2); else if (a === 'add5') runAdd(5); else if (a === 'addc') runAddAsk(); else if (a === 'markfin') { sessMarkDone(); Run.fin = null; drawRunbar(); toast('Session marked finished'); if (TAB === 'today') setTab('today', false); } else if (a === 'close') { Run.fin = null; drawRunbar(); } else if (a === 'again') { Run.fin = null; drawRunbar(); runStart(); } else if (a === 'cont') { Run.fin = null; drawRunbar(); runStart(true); } else if (a === 'next') runFinish(true); else if (a === 'ext1') runExtend(1); else if (a === 'ext2') runExtend(2); else if (a === 'ext5') runExtend(5);
  };
  /* language: HINGLISH (default) / ENGLISH. Same control in the top bar and in Settings; reloads so every section re-renders */
  const langSet = v => { S.cfg.lang = v === 'en' ? 'en' : 'hi'; try { TOUR.setLang(S.cfg.lang === 'en' ? 1 : 0); } catch (x) { /* ignore */ } save(); toast(S.cfg.lang === 'en' ? 'Switching to English...' : 'Hinglish me badal rahe hain...'); setTimeout(() => location.reload(), 350); };
  document.addEventListener('change', e => { if (e.target.classList && e.target.classList.contains('langSel')) langSet(e.target.value); });
  const langInit = () => document.querySelectorAll('.langSel').forEach(s => { s.value = S.cfg.lang === 'en' ? 'en' : 'hi'; });
  langInit(); window.langInit = langInit;
  if (!['harmonium', 'warmpiano', 'softpiano', 'piano', 'epiano', 'warmpad', 'strings', 'vibes', 'synth'].includes(S.cfg.inst)) { S.cfg.inst = 'harmonium'; save(); }
  { const dr = S.cfg.drone; if (dr.amb && !['reedorgan', 'warm', 'choir'].includes(dr.amb)) { dr.amb = ''; dr.real = true; save(); } else if (!dr.amb && !dr.real && !dr.useFile) { dr.real = true; save(); } }
  const inst = $('#instSel'); inst.value = S.cfg.inst || 'harmonium';
  const loadNow = (preview) => {
    if (S.cfg.inst === 'synth') { instStatus('SYNTH'); if (preview) refTone(0, 1); return; }
    instStatus('LOADING...'); ac();
    loadInst(S.cfg.inst).then(ok => { instStatus(ok ? 'READY' : 'LOAD FAIL → SYNTH'); if (ok && preview) refTone(0, 1.3); });
  };
  inst.onchange = () => { S.cfg.inst = inst.value; save(); loadNow(true); };
  // sample loading (276KB+) waits until the app is idle, so first paint and boot stay fast
  const idle = window.requestIdleCallback || (f => setTimeout(f, 1200));
  let _il = false; const loadOnce = () => { if (_il) return; _il = true; loadNow(false); };
  idle(() => setTimeout(loadOnce, 600), { timeout: 5000 });
  ['pointerdown', 'keydown'].forEach(ev => addEventListener(ev, () => setTimeout(loadOnce, 0), { once: true, passive: true }));
  const tps = $('#tpSrc'); const tpCur = () => (S.cfg.drone.useFile && S.cfg.drone.file) ? 'file' : (S.cfg.drone.amb ? 'amb:' + S.cfg.drone.amb : (S.cfg.drone.real ? 'real' : 'synth')); tps.value = tpCur();
  tps.onchange = () => {
    if (tps.value === 'file' && !TP.buf) { toast('Pehle LOAD FILE se apna tanpura audio chuno'); tps.value = S.cfg.drone.real ? 'real' : 'synth'; return; }
    S.cfg.drone.useFile = tps.value === 'file'; S.cfg.drone.amb = tps.value.indexOf('amb:') === 0 ? tps.value.slice(4) : ''; S.cfg.drone.real = tps.value === 'real'; save(); if (DR.on) droneStart();
  };
  $('#tpFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { await tanpuraLoad(f); S.cfg.drone.useFile = true; S.cfg.drone.real = false; S.cfg.drone.file = f.name; save(); tps.value = 'file'; toast('Tanpura file: ' + f.name + '. Upar SA ko file ki key se match karo.'); if (DR.on) droneStart(); }
    catch (err) { toast('Ye file nahi chali: ' + (err.message || err)); }
    e.target.value = '';
  };
  if (S.cfg.drone.useFile) tanpuraRestore().then(ok => { if (!ok) { S.cfg.drone.useFile = false; tps.value = S.cfg.drone.real ? 'real' : 'synth'; } });
  const applyMin = () => { const m = !!S.cfg.dockMin; $('#dock').classList.toggle('min', m); const b = $('#dockMin'); b.innerHTML = ic(m ? 'down' : 'up', 'solo'); b.setAttribute('aria-expanded', m ? 'false' : 'true'); };
  $('#dockMin').onclick = () => { S.cfg.dockMin = !S.cfg.dockMin; save(); applyMin(); };
  applyMin();
  $('#dockTog').onclick = () => { const o = $('#dock').classList.toggle('open'); $('#dockTog').setAttribute('aria-expanded', o ? 'true' : 'false'); };
  /* tapping the dimmed page behind the open sound panel closes it */
  document.addEventListener('click', e => { const d = $('#dock'); if (d && d.classList.contains('open') && !e.target.closest('#dock') && !e.target.closest('.ts-sheet,.ts-back,#infoPop,#toast')) { d.classList.remove('open'); $('#dockTog').setAttribute('aria-expanded', 'false'); e.preventDefault(); e.stopPropagation(); } }, true);
  syncDock();
}
function syncDock() {
  const d = $('#droneBtn'); if (!d) return;
  d.textContent = 'TANPURA ' + (DR.on ? 'ON' : 'OFF'); d.classList.toggle('on', DR.on);
  const m = $('#metBtn'); m.textContent = 'METRO ' + (MT.on ? 'ON' : 'OFF'); m.classList.toggle('on', MT.on);
}

/* ---------- 30-min runner ---------- */
/* soft spoken cue (one calm voice) so you never need to look at the screen */
function softSay(text) {
  try {
    const ss = window.speechSynthesis; if (!ss || S.cfg.runVoice === false) return;
    const vs = ss.getVoices() || [], lg = v => (v.lang || '').replace('_', '-'), want = (S.ear && S.ear.pocket && S.ear.pocket.voice) || '';
    const pv = vs.find(v => v.name === want) || vs.find(v => /^en-IN/i.test(lg(v))) || vs.find(v => /^hi/i.test(lg(v))) || vs.find(v => /^en/i.test(lg(v))) || null;
    const u = new SpeechSynthesisUtterance(text); if (pv) { u.voice = pv; u.lang = lg(pv); } else u.lang = 'en-IN';
    u.rate = 0.82; u.volume = 0.75; u.pitch = 0.95; ss.cancel(); ss.speak(u);
  } catch (e) { /* ignore */ }
}
const Run = { on: false, ask: false, askAt: 0, paused: false, list: [], i: 0, end: 0, left: 0, planned: 0, iv: null, wl: null };
const runLeft = () => (Run.paused ? Run.left : Run.end - Date.now());
/* last sitting of today that has something in it (so it can be continued instead of starting a new one) */
function sessLast() {
  const d = S.days[dkey()]; if (!d) return null;
  const l = sessList(d).filter(x => (Object.keys(x.secs || {}).length || Object.keys(x.notes || {}).some(k => hasNote(x.notes[k]))));
  /* the session you were last in (if it is not finished), otherwise the newest unfinished one */
  const cur = l.find(x => x.id === d.cur); if (cur && !cur.complete) return cur;
  const lastOne = l.length ? l[l.length - 1] : null; return lastOne && !lastOne.complete ? lastOne : null;
}
function sessTag(se) {
  const m = Math.round(Object.keys(se.secs || {}).reduce((a, k) => a + (se.secs[k] || 0), 0) / 60);
  return (se.name || new Date(se.t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }).toUpperCase()) + (m ? ' \u00B7 ' + m + ' MIN' : '');
}
function runStart(cont) {
  if (Run.on) { toast('Riyaz already chal raha hai'); return; }
  const list = S.cfg.routine.filter(r => r.on && r.min > 0 && stageById(r.id)).map(r => ({ id: r.id, min: r.min }));
  if (!list.length) { toast('Routine me kuch ON karo aur minutes daalo'); return; }
  ac();
  /* cont: true = the paused session, a session id = reopen that one (even if it was marked finished) */
  let from = 0;
  { const d = D(), l = sessList(d), c = l.find(x => x.id === d.cur) || l[l.length - 1]; const lastS = typeof cont === 'string' ? l.find(x => x.id === cont) : cont === true ? sessLast() : null; const empty = c && !Object.keys(c.secs).length && !Object.keys(c.notes).some(k => hasNote(c.notes[k]));
    if (lastS) { d.cur = lastS.id; lastS.complete = false; save();
      /* pick up at the first stage that has not had its planned time yet */
      const k = list.findIndex(it => !(lastS.passed || {})[it.id] && ((lastS.secs || {})[it.id] || 0) < it.min * 60 - 20); from = k < 0 ? 0 : k; }
    else if (empty) d.cur = c.id; else sessNew(d); }
  Object.assign(Run, { on: true, ask: false, paused: false, list: list, i: 0 });
  Run.iv = setInterval(() => runTick(), 250);
  try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { Run.wl = w; }).catch(() => { }); } catch (e) { /* ignore */ }
  Run.i = from; Run.paused = true; Run.left = 0; drawRunbar();
  if (from) toast('Continuing from ' + stageById(list[from].id).short);
  CountIn(() => { Run.paused = false; runStage(from); });
}
function runStage(i) {
  Run.i = i; const it = Run.list[i];
  Run.planned = it.min * 60; Run.end = Date.now() + Run.planned * 1000; Run.paused = false; Run.ask = false; Run.left = Run.planned * 1000;
  Run.half = false; Run.tk = 99;
  Chime.play('start');
  drawRunbar(); if (!(window.Zen && Zen.open)) setTab(it.id);
}
function runTick() {
  if (!Run.on) return;
  const left = runLeft();
  if (left <= 0 && !Run.paused) {
    if (!Run.ask) { Run.ask = true; Run.askAt = Date.now(); stopRunTools(); Chime.play('end'); drawRunbar(); }
    else if (Date.now() - Run.askAt > 20000) { Run.askAt = Date.now(); Chime.play('half'); }   // gentle reminder every 20s
    return;
  }
  if (!Run.paused) {
    if (!Run.half && Run.planned >= 120 && left <= Run.planned * 500) { Run.half = true; Chime.play('half'); }
    const ls = Math.ceil(left / 1000); if (ls <= 3 && ls >= 1 && ls < Run.tk) { Run.tk = ls; Chime.play('tick'); }
  }
  const t = $('#runT'); if (t) t.textContent = fmt(Math.ceil(left / 1000));
  const el = $('#rbEl'); if (el) el.textContent = fmt(Math.max(0, Math.round(Run.planned - Math.max(0, left) / 1000)));
  const b = $('#runBar'); const pc = clamp(100 - left / (Run.planned * 10), 0, 100); if (b) b.style.width = pc + '%';
}
function runPause() {
  if (!Run.on || Run.ask) return;
  if (Run.paused) { Run.end = Date.now() + Run.left; Run.paused = false; } else { Run.left = Run.end - Date.now(); Run.paused = true; }
  drawRunbar();
}
function runExtend(n) { if (!Run.on) return; Run.ask = false; Run.paused = false; Run.end = Date.now() + n * 60000; Run.planned += n * 60; drawRunbar(); toast('+' + n + ' min added'); }
function runAdd(n) { if (!Run.on || !(n > 0)) return; if (Run.ask) { runExtend(n); return; } if (Run.paused) Run.left += n * 60000; else Run.end += n * 60000; Run.planned += n * 60; runTick(); toast('+' + n + ' min'); }
function runAddAsk() { uiPrompt('Add how many minutes?', '10').then(v => { const n = Math.round(+v); if (n > 0 && n <= 120) runAdd(n); else if (v != null) toast('Enter 1 to 120 minutes'); }); }
function runPlus() { if (!Run.on) return; if (Run.ask) { runExtend(1); return; } if (Run.paused) Run.left += 60000; else Run.end += 60000; Run.planned += 60; runTick(); }
function runFinish(completed, discard) {
  if (!Run.on) return;
  const it = Run.list[Run.i];
  const spent = Run.planned - Math.max(0, runLeft()) / 1000;   // always the time really spent: finishing early counts only what you did
  if (!discard) logSecs(it.id, spent);
  { const se = sessCur(D()); se.passed = se.passed || {}; se.passed[it.id] = 1; }  /* this stage is behind us in this session (done or skipped) */
  if (completed) { D().done[it.id] = true; save(); } else save();
  if (Run.i + 1 < Run.list.length) runStage(Run.i + 1); else runEnd(true);
}
/* end the whole session now and mark it finished, so Today does not offer CONTINUE for it */
function runFinishAll() { if (!Run.on) return; const it = Run.list[Run.i]; logSecs(it.id, Run.planned - Math.max(0, runLeft()) / 1000); runEnd(true, true); }
function sessMarkDone() { try { const d = D(), l = sessList(d), c = l.find(x => x.id === d.cur) || l[l.length - 1]; if (c) { c.complete = true; save(); } } catch (e) { /* ignore */ } }
function runStop() { if (!Run.on) return; const it = Run.list[Run.i]; logSecs(it.id, Run.planned - Math.max(0, runLeft()) / 1000); runEnd(false); }
/* the breath pacer / alankar / tones stop when a stage ends, so the note popup never lands on top of a running tool */
function stopRunTools() {
  try { const b = document.getElementById('bs'); if (b && /STOP/i.test(b.textContent)) b.click(); } catch (e) { /* ignore */ }
  try { const a = document.getElementById('a-play'); if (a && /STOP|PAUSE/i.test(a.textContent)) a.click(); } catch (e) { /* ignore */ }
  try { if (typeof killVoices === 'function') killVoices(); } catch (e) { /* ignore */ }
}
function runEnd(finished, early) {
  const lastSt = Run.list[Run.i] ? stageById(Run.list[Run.i].id).short : '';
  Run.fin = { done: !!finished, early: !!early, at: Date.now(), stage: lastSt, n: Run.i + (finished ? 1 : 0) };
  Run.on = false; clearInterval(Run.iv); stopRunTools();
  if (finished) sessMarkDone();
  try { if (Run.wl) Run.wl.release(); } catch (e) { /* ignore */ } Run.wl = null;
  drawRunbar();
  if (finished) { Chime.play('done'); toast(early ? 'Session finished. Time saved.' : 'RIYAZ COMPLETE. Shabaash! Ab notes likh lo.'); } else toast('Paused. CONTINUE from Today any time.');
  if (TAB === 'today' || TAB === 'settings') setTab(TAB, false);
  if (!(window.Zen && Zen.open)) setTimeout(() => { if (typeof NoteSheet !== 'undefined' && NoteSheet.end) NoteSheet.end(); }, finished ? 1800 : 400);
}
function zenLine() {
  let z = document.getElementById('zenLine');
  if (!z) { z = document.createElement('div'); z.id = 'zenLine'; z.setAttribute('aria-hidden', 'true'); z.innerHTML = '<i></i>'; document.body.appendChild(z); }
  z.hidden = !Run.on; z.classList.toggle('paused', !!Run.paused); z.classList.toggle('ask', !!Run.ask);
  return z;
}
function zenSync() { /* one shared 14 s breath, phase-locked to the elapsed time of the running stage */
  const el = Run.on ? (Run.planned * 1000 - Math.max(0, runLeft())) / 1000 : 0;
  document.documentElement.style.setProperty('--zp', (-(el % 14)).toFixed(2) + 's');
}
/* the bar grows and shrinks smoothly instead of pushing the page down in one jump */
function drawRunbar() {
  const r = $('#runbar'); if (!r) return;
  const was = r.hidden ? 0 : r.getBoundingClientRect().height;
  drawRunbarNow();
  const reduce = document.documentElement.getAttribute('data-motion') === 'off' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const willHide = r.hidden; if (willHide && !was) return;
  if (willHide) r.hidden = false;
  r.style.height = ''; const now = willHide ? 0 : r.getBoundingClientRect().height;
  if (reduce || Math.abs(now - was) < 2) { if (willHide) r.hidden = true; return; }
  const pad = v => { r.style.paddingTop = r.style.paddingBottom = v; r.style.borderTopWidth = v === '' ? '' : '0px'; };
  clearTimeout(r._at); r.style.overflow = 'hidden'; r.style.transition = 'none'; r.style.boxSizing = 'border-box'; r.style.height = was + 'px'; if (!was) pad('0px');
  void r.offsetHeight; r.style.transition = 'height .3s cubic-bezier(.2,.7,.2,1), padding .3s cubic-bezier(.2,.7,.2,1), opacity .3s'; r.style.height = now + 'px'; if (!was) pad(''); if (!now) pad('0px');
  r._at = setTimeout(() => { r.style.transition = ''; r.style.height = ''; r.style.overflow = ''; r.style.boxSizing = ''; pad(''); if (willHide) { r.hidden = true; } }, 320);
}
function drawRunbarNow() {
  zenSync(); zenLine();
  const r = $('#runbar');
  if (!Run.on) {
    r.classList.remove('ask', 'paused');
    if (!Run.fin) { r.hidden = true; r.innerHTML = ''; r.classList.remove('ended'); return; }
    r.hidden = false; r.classList.add('ended');
    const F = Run.fin;
    r.innerHTML = '<div class="rb-main"><span class="tag inv">RIYAZ</span><b class="rb-name">' + (F.done ? (F.early ? 'SESSION FINISHED \u2713' : 'COMPLETE \u2713 Shabaash!') : 'STOPPED' + (F.stage ? ' at ' + esc(F.stage) : '')) + '</b>' +
      '<span class="rb-sum">' + (F.done ? 'Time saved. Ab notes likh lo.' : 'Time saved. CONTINUE later from Today, or mark it finished.') + '</span>' +
      (F.done ? '' : '<button class="btn sm" data-r="markfin" data-noic>MARK FINISHED \u2713</button>') +
      (F.done ? '<button class="btn sm hot" data-r="again" data-noic>START AGAIN \u25B6</button>' : '<button class="btn sm hot" data-r="cont" data-noic>CONTINUE \u25B6</button>') + '<button class="btn sm rb-close" data-r="close" data-noic aria-label="Close this bar">\u2715</button></div>';
    return;
  }
  r.classList.remove('ended'); Run.fin = null;
  const it = Run.list[Run.i], st = stageById(it.id), nx = Run.list[Run.i + 1], nxs = nx ? stageById(nx.id).short : '';
  r.hidden = false; r.classList.toggle('ask', !!Run.ask); r.classList.toggle('paused', !!Run.paused);
  const open = r.dataset.more === '1';
  if (Run.ask) {
    r.innerHTML = '<div class="rb-ask"><div class="rb-ah">' + ic('check') + '<b>' + esc(st.short) + ' done</b><small>Time up</small></div>' +
      '<div class="rb-arow"><button class="btn hot rb-go2" data-r="next" data-noic>' + (nx ? 'NEXT: ' + esc(nxs) + ' ' + ic('next') : 'FINISH ' + ic('check')) + '</button>' +
      '<div class="rb-more2" role="group" aria-label="More time">' + ic('timer') + '<button class="btn sm" data-r="ext1">+1</button><button class="btn sm" data-r="ext2">+2</button><button class="btn sm" data-r="ext5">+5</button><button class="btn sm" data-r="addc" aria-label="Custom minutes">+ \u2026</button></div>' +
      (nx ? '<button class="btn sm rb-fin2" data-r="finall" data-noic>Finish session</button>' : '') + '</div></div>';
  } else {
    r.innerHTML = '<div class="rb-main"><button class="rb-pp" data-r="pause" data-noic aria-label="' + (Run.paused ? 'Resume' : 'Pause') + '">' + (Run.paused ? '\u25B6' : '\u275A\u275A') + '</button>' +
      '<div class="rb-c"><b class="rb-name">' + esc(st.short) + '</b><small>' + (Run.i + 1) + '/' + Run.list.length + (nx ? ' \u00B7 ' + esc(nxs) + ' next' : '') + '</small></div>' +
      '<span id="runT" class="rb-time">' + fmt(Math.max(0, Math.ceil(runLeft() / 1000))) + '</span><button class="rb-done" data-r="next" data-noic title="This stage is done. Go to the next one">' + (nx ? 'NEXT \u2192' : 'FINISH \u2713') + '</button><button class="rb-more" data-r="more" data-noic aria-label="More">\u22EF</button></div>' +
      (open ? '<div class="rb-menu">' +
        '<div class="rb-add" role="group" aria-label="Add time">' + ic('timer') + '<button class="btn sm" data-r="add1" data-noic>+1</button><button class="btn sm" data-r="add2" data-noic>+2</button><button class="btn sm" data-r="add5" data-noic>+5</button><button class="btn sm" data-r="addc" data-noic aria-label="Custom minutes">+ \u2026</button><small>min</small></div>' +
        (nx ? '<button class="btn" data-r="skip" data-noic title="Go to ' + esc(nxs) + '. The time you spent on ' + esc(st.short) + ' is kept.">' + ic('next') + '<b>Skip, keep <span id="rbEl">' + fmt(Math.round((Run.planned * 1000 - Math.max(0, runLeft())) / 1000)) + '</span></b></button>' +
          '<button class="btn" data-r="skipx" data-noic title="Go to ' + esc(nxs) + ' and do not count this stage\u2019s time">' + ic('x') + '<b>Skip, don\u2019t count</b></button>' : '') +
        '<button class="btn" data-r="finall" data-noic title="End today\u2019s session here. Time is saved.">' + ic('check') + '<b>Finish session</b></button>' +
        '<button class="btn" data-r="stop" data-noic title="Stop now and CONTINUE later from Today">' + ic('pause') + '<b>Stop for now</b></button></div>' : '') +
      '<div class="rb-bar"><i id="runBar"></i></div>';
  }
  runTick();
}

/* ---------- TODAY ---------- */
PAGES.today = el => {
  const k = dkey();
  el.innerHTML =
    '<section class="box hero today-hero"><div class="hero-top"><div class="kicker">' + new Date().toLocaleDateString('en-IN', { weekday: 'long' }).toUpperCase() + '</div><button class="hero-link" id="guideLnk" type="button" data-noic>? HOW IT WORKS</button></div>' +
    '<h2>RIYAZ</h2><div class="stats" id="stats"></div>' +
    '<div class="row go-row"><button class="btn hot big" id="goBtn">START \u25B6</button><button class="btn" id="zenBtn" type="button">ZEN MODE</button><button class="btn" id="contBtn" type="button" hidden></button><button class="btn sm cont-x" id="contX" type="button" hidden title="This session is finished: stop offering CONTINUE" aria-label="Mark the paused session finished">Mark it finished \u2713</button><span id="goInfo" class="tag"></span></div><div class="sess-list" id="sessToday"></div></section>' +
    '<details class="box fold" id="planD"><summary><b>PLAN</b> <span id="planSum" class="mut"></span></summary><div id="plan"></div></details>' +
    '<section class="box lrn-today" id="learnSpot" hidden></section>' +
    '<details class="box fold" id="progD" open><summary><b>PROGRESS</b> <span id="progSum" class="mut"></span></summary><div id="prog" class="prog"></div></details>' +
    '<details class="box fold" id="heatD" open><summary><b>CALENDAR</b></summary><div id="heat"></div><div class="day-card" id="dayCard"></div></details>';

  function drawStats() {
    let wk = 0; const d = new Date();
    for (let i = 0; i < 7; i++) { wk += daySecs(dkey(d)); d.setDate(d.getDate() - 1); }
    $('#stats').innerHTML = '<div><b>' + streak() + '</b><span>STREAK</span></div><div><b>' + Math.round(daySecs(k) / 60) + '</b><span>MIN TODAY</span></div><div><b>' + Math.round(wk / 60) + '</b><span>THIS WEEK</span></div>';
    const tot = S.cfg.routine.filter(r => r.on).reduce((a, r) => a + (+r.min || 0), 0);
    $('#goInfo').textContent = tot + ' MIN'; const ps = $('#planSum'); if (ps) ps.textContent = '\u00B7 ' + tot + ' min \u00B7 ' + S.cfg.routine.filter(r => r.on && r.min > 0).length + ' stages';
  }
  function fit(T) {
    const it = S.cfg.routine.filter(r => r.on && r.min > 0); const sum = it.reduce((a, r) => a + r.min, 0); if (!sum) return;
    it.forEach(r => { r.min = Math.max(1, Math.round(r.min * T / sum)); });
    let diff = T - it.reduce((a, r) => a + r.min, 0);
    const big = it.slice().sort((a, b) => b.min - a.min)[0];
    if (big) big.min = Math.max(1, big.min + diff);
  }
  function drawPlan() {
    const R = S.cfg.routine, total = R.filter(r => r.on).reduce((a, r) => a + (+r.min || 0), 0);
    const pre = [[30, '30 min'], [20, '20 min'], [10, '10 min light']];
    const upIc = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M3 10.5L8 5l5 5.5z"/></svg>';
    const dnIc = '<svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M3 5.5L8 11l5-5.5z"/></svg>';
    $('#plan').innerHTML =
      '<div class="pl-bar"><div class="pl-pres" role="group" aria-label="Time presets"><span class="pl-lbl">PRESETS</span>' +
      pre.map(p => '<button type="button" class="chip' + (total === p[0] ? ' on' : '') + '" data-fit="' + p[0] + '" data-noic>' + p[1] + '</button>').join('') +
      '</div><button type="button" class="btn sm" data-reset="1" data-noic>RESET</button></div>' +
      '<div class="pl-list">' + R.filter(r => stageById(r.id)).map((r, i) => {
        const st = stageById(r.id);
        return '<div class="pl-row' + (r.on ? '' : ' off') + '">' +
          '<button type="button" class="pl-drag" data-drag="' + i + '" data-noic aria-label="Drag to reorder ' + esc(st.short) + '" title="Drag to reorder"><svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true"><circle cx="5" cy="3.5" r="1.2"/><circle cx="11" cy="3.5" r="1.2"/><circle cx="5" cy="8" r="1.2"/><circle cx="11" cy="8" r="1.2"/><circle cx="5" cy="12.5" r="1.2"/><circle cx="11" cy="12.5" r="1.2"/></svg></button>' +
          '<label class="pl-chk"><input type="checkbox" aria-label="Include ' + esc(st.short) + ' in the routine" data-on="' + r.id + '" ' + (r.on ? 'checked' : '') + '></label>' +
          '<a class="pl-name" href="#' + r.id + '" title="Open ' + esc(st.short) + '"><span class="pl-ic">' + ic(r.id) + '</span><b>' + esc(st.short) + '</b><span class="pl-go" aria-hidden="true">\u203A</span></a>' +
          '<div class="pl-ctl">' +
          '<span class="stp pl-stp"><input type="number" min="0" max="120" value="' + r.min + '" data-min="' + r.id + '" aria-label="' + esc(st.short) + ' minutes"><i>MIN</i><button type="button" class="btn sm pl-arr" data-m="' + r.id + '" data-d="-1" data-noic aria-label="One minute less">' + dnIc + '</button><button type="button" class="btn sm pl-arr" data-m="' + r.id + '" data-d="1" data-noic aria-label="One minute more">' + upIc + '</button></span>' +
          '</div></div>';
      }).join('') + '</div>';
    drawStats();
  }
  const hm2 = t => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
  const seMin = se => Math.round(Object.values(se.secs || {}).reduce((a, b) => a + b, 0) / 60);
  function sessRows(key, edit, go) {
    const x = S.days[key], L = x ? sessList(x).filter(se => Object.keys(se.secs || {}).length) : [];
    return L.map((se, i) => '<div class="sr' + (go ? ' sr-tap' : '') + '"' + (go ? ' role="button" tabindex="0" data-sedit="' + se.id + '" title="Edit this session"' : '') + '><span class="sr-t">' + hm2(se.t) + '</span><b>' + esc(se.name || 'Session ' + (i + 1)) + '</b><span class="sr-m">' + seMin(se) + ' min</span>' +
      '<span class="sr-s">' + Object.keys(se.secs).filter(id => se.secs[id] > 0 && stageById(id)).map(id => esc(stageById(id).short)).join(' \u00B7 ') + '</span>' + (go && key === dkey() && !Run.on ? '<button class="btn sm sr-go" data-cont="' + se.id + '" data-noic title="Continue this session" aria-label="Continue this session">' + (se.complete ? '\u21BA' : '\u25B6') + '</button>' : '') + '</div>').join('') || '<div class="sr none">Nothing yet today. Press START.</div>';
  }
  function drawStatus() {
    const h = $('#sessToday');
    h.innerHTML = '<div class="sr-h"><b>TODAY\u2019S RIYAZ</b><button class="btn sm" data-sess="1" data-noic>' + '+ ADD' + '</button></div>' + sessRows(k, false, true);
  }
  /* PROGRESS: last 7 days vs goal, week-over-week, stage balance, mood */
  let pgWk = 0, pgSel = '';
  function drawProg() {
    const goal = Math.max(5, S.cfg.routine.filter(r => r.on).reduce((a, r) => a + (+r.min || 0), 0)), td = new Date(); td.setHours(0, 0, 0, 0);
    const day = n => { const d = new Date(td); d.setDate(d.getDate() - n); return d; };
    const wk = [], per = {}; let thisW = 0, lastW = 0, act = 0, rs = 0, rn = 0;
    for (let i = 6; i >= 0; i--) { const d = day(i), key = dkey(d), m = Math.round(daySecs(key) / 60); wk.push({ d: d, key: key, m: m }); thisW += m; if (dayActive(key)) act++; }
    for (let i = 7; i < 14; i++) lastW += Math.round(daySecs(dkey(day(i))) / 60);
    for (let i = 0; i < 14; i++) { const x = S.days[dkey(day(i))]; if (!x) continue; sessList(x).forEach(se => { Object.keys(se.secs || {}).forEach(id => { if (i < 7) per[id] = (per[id] || 0) + se.secs[id]; }); Object.values(se.notes || {}).forEach(n => { if (n && n.rating) { rs += n.rating; rn++; } }); }); }
    let best = 0, run = 0; Object.keys(S.days).sort().forEach(key => { if (dayActive(key)) { run++; best = Math.max(best, run); } else run = 0; });
    const mx = Math.max(goal, ...wk.map(w => w.m)), dl = lastW ? Math.round((thisW - lastW) * 100 / lastW) : null;
    const pm = Math.max(1, ...Object.values(per));
    /* Digital-Wellbeing style: one week of bars, tap a bar to see that day */
    const ps = $('#progSum'); if (ps) ps.textContent = '\u00B7 ' + thisW + ' min this week';
    const dayStages = key => { const o = {}, x = S.days[key]; if (x) sessList(x).forEach(se => Object.keys(se.secs || {}).forEach(id => { if (stageById(id)) o[id] = (o[id] || 0) + se.secs[id]; })); return o; };
    const bars = []; for (let i = 6; i >= 0; i--) { const d = day(i + pgWk * 7), key = dkey(d); bars.push({ d: d, key: key, m: Math.round(daySecs(key) / 60) }); }
    if (!bars.some(x => x.key === pgSel)) pgSel = bars[bars.length - 1].key;
    const bTop = Math.max(goal, ...bars.map(x => x.m), 1) * 1.08, cur = bars.find(x => x.key === pgSel), ds = dayStages(pgSel), dsm = Math.max(1, ...Object.values(ds));
    const wkTot = bars.reduce((a2, x) => a2 + x.m, 0), lbl = x => x.key === dkey(td) ? 'Today' : x.d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    const range = bars[0].d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' \u2013 ' + bars[6].d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const chart = '<div class="pgb-head"><div><b class="pgb-big">' + cur.m + '<small> min</small></b><span class="mut">' + lbl(cur) + (cur.m >= goal ? ' \u00B7 goal reached \u2713' : ' \u00B7 goal ' + goal + ' min') + '</span></div>' +
      '<div class="pgb-nav"><button class="btn sm" data-pgw="1" data-noic aria-label="Previous week">\u2039</button><span class="mut">' + range + '</span><button class="btn sm" data-pgw="-1" data-noic aria-label="Next week"' + (pgWk ? '' : ' disabled') + '>\u203A</button></div></div>' +
      '<div class="pgb" role="group" aria-label="Minutes per day"><i class="pgb-goal" style="bottom:calc(22px + 148px * ' + (goal / bTop).toFixed(3) + ')"><span>' + goal + '</span></i>' +
      bars.map(x => '<button class="pgb-c' + (x.key === pgSel ? ' on' : '') + (x.m >= goal ? ' ok' : '') + '" data-pgd="' + x.key + '" data-noic aria-label="' + lbl(x) + ': ' + x.m + ' minutes"><span class="pgb-v">' + (x.m || '') + '</span><i style="height:' + (x.m / bTop * 100).toFixed(1) + '%"></i><em>' + (x.key === dkey(td) ? 'Today' : x.d.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 3)) + '</em></button>').join('') + '</div>' +
      (Object.keys(ds).length ? '<div class="pg-st pgb-st">' + Object.keys(ds).sort((a2, b2) => ds[b2] - ds[a2]).map(id => '<div><span>' + esc(stageById(id).short) + '</span><i style="width:' + (ds[id] / dsm * 100) + '%"></i><em>' + Math.max(1, Math.round(ds[id] / 60)) + 'm</em></div>').join('') + '</div>' : '<p class="mut pgb-none">No practice on this day.</p>');
    $('#prog').innerHTML = chart +
      '<div class="pg-k"><div><b>' + thisW + '</b><span>MIN</span></div><div><b>' + act + '/7</b><span>DAYS</span></div><div><b>' + (dl == null ? '\u2014' : (dl > 0 ? '+' : '') + dl + '%') + '</b><span>VS LAST WEEK</span></div><div><b>' + best + '</b><span>BEST STREAK</span></div><div><b>' + (rn ? (rs / rn).toFixed(1) : '\u2014') + '</b><span>AVG FEEL</span></div></div>' +
      '';
    $('#prog').onclick = e => { const d = e.target.closest('[data-pgd]'); if (d) { pgSel = d.dataset.pgd; drawProg(); return; } const w = e.target.closest('[data-pgw]'); if (w && !w.disabled) { pgWk = Math.max(0, pgWk + +w.dataset.pgw); pgSel = ''; drawProg(); } };
  }
  let sel = k;
  function drawDay() {
    const x = S.days[sel], c = $('#dayCard'); if (!c) return;
    const nts = []; if (x) sessList(x).forEach(se => Object.keys(se.notes || {}).forEach(id => { const n = se.notes[id]; if (hasNote(n) && stageById(id)) nts.push('<div class="dn"><b>' + esc(stageById(id).short) + (n.rating ? ' \u00B7 ' + '\u2605'.repeat(n.rating) : '') + '</b> ' + esc([n.feel, n.improve, n.next].filter(Boolean).join(' \u2014 ')) + '</div>'); }));
    c.innerHTML = '<div class="sr-h"><b>' + new Date(sel + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase() + (sel === k ? ' \u00B7 TODAY' : '') + '</b><button class="btn sm hot" data-edit="1" data-noic>\u270E EDIT / ADD</button></div>' + sessRows(sel) + nts.join('');
  }
  let hm = 0; /* pages (screens of weeks) back from now */
  /* GitHub-style year grid: one column per week, one row per weekday; tap a day to see it */
  function drawHeat() {
    const hh = $('#heat'), today = new Date(); today.setHours(0, 0, 0, 0);
    const cs = getComputedStyle(hh);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const rawW = hh.clientWidth || (hh.parentElement && hh.parentElement.clientWidth) || 340;
    const innerW = Math.max(190, rawW - padX);
    const W = Math.max(12, Math.min(53, Math.floor((innerW - 27) / 15)));
    const endW = new Date(today); endW.setDate(endW.getDate() + (6 - (today.getDay() + 6) % 7) - hm * W * 7); /* Sunday that closes the last column */
    const start = new Date(endW); start.setDate(start.getDate() - W * 7 + 1);
    const cells = [], mons = [], cap = hm === 0 ? today : endW; let tm = 0, days = 0, lastMon = -1, lastW = -9;
    for (let w = 0; w < W; w++) {
      const wStart = new Date(start); wStart.setDate(start.getDate() + w * 7);
      const wSun = new Date(start); wSun.setDate(start.getDate() + w * 7 + 6);
      const wEnd = wSun > cap ? cap : wSun;
      if (wEnd >= wStart) {
        const cm = w === 0 ? wStart.getMonth() : wEnd.getMonth();
        if (cm !== lastMon && (w === 0 || w - lastW >= 2)) {
          const md = new Date(cm === wStart.getMonth() ? wStart : wEnd);
          mons.push('<span' + (w === W - 1 ? ' class="end"' : '') + ' style="grid-column:' + (w + 1) + '">' + md.toLocaleDateString('en-IN', { month: 'short' }) + '</span>');
          lastMon = cm; lastW = w;
        }
      }
      for (let r = 0; r < 7; r++) {
        const d = new Date(start); d.setDate(start.getDate() + w * 7 + r); const key = dkey(d), fut = d > today;
        const m = Math.round(daySecs(key) / 60), on = !fut && dayActive(key); if (on) { days++; tm += m; }
        const lv = !on ? 0 : m >= 25 ? 4 : m >= 15 ? 3 : m >= 5 ? 2 : 1;
        cells.push('<i ' + (fut ? '' : 'role="button" tabindex="0" data-k="' + key + '" ') + 'class="gh l' + lv + (fut ? ' fut' : '') + (key === k ? ' now' : '') + (key === sel ? ' sel' : '') + '" title="' + d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) + ' \u00B7 ' + (on ? m + ' min' : 'no riyaz') + '"></i>');
      }
    }
    const rng = start.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ' \u2013 ' + (endW > today ? 'today' : endW.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }));
    hh.innerHTML = '<div class="cal-h"><button class="btn sm" data-mo="1" data-noic aria-label="Earlier">\u2039</button><b>' + rng + '</b><button class="btn sm" data-mo="-1" data-noic aria-label="Later"' + (hm === 0 ? ' disabled' : '') + '>\u203A</button></div>' +
      '<div class="ghw"><div class="ghd-col" aria-hidden="true"><div class="ghd-top"></div><div class="ghd"><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span><span></span></div></div>' +
      '<div class="ghs"><div class="ghm" style="grid-template-columns:repeat(' + W + ',12px)">' + mons.join('') + '</div><div class="ghg" style="grid-template-columns:repeat(' + W + ',12px)">' + cells.join('') + '</div></div></div>' +
      '<div class="cal-s"><span>' + days + (days === 1 ? ' day' : ' days') + ' \u00B7 ' + tm + ' min</span><span class="ghl">Less <i class="gh l0"></i><i class="gh l1"></i><i class="gh l2"></i><i class="gh l3"></i><i class="gh l4"></i> More</span></div>';
    const sc = hh.querySelector('.ghs'); if (sc) sc.scrollLeft = sc.scrollWidth;
    hh.onclick = e => { const mo = e.target.closest('[data-mo]'); if (mo && !mo.disabled) { hm = Math.max(0, hm + +mo.dataset.mo); drawHeat(); return; } const c = e.target.closest('[data-k]'); if (c) { sel = c.dataset.k; hh.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); c.classList.add('sel'); drawDay(); } };
    hh.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const c = e.target.closest('[data-k]'); if (c) { e.preventDefault(); c.click(); } } };
  }
  function dayEdit(key) { DaySheet.open(key); }
  const plan = $('#plan');
  plan.onclick = e => {
    const R = S.cfg.routine; let b;
    if ((b = e.target.closest('[data-m]'))) { const r = R.find(x => x.id === b.dataset.m); r.min = clamp(r.min + (+b.dataset.d), 0, 120); }
    else if ((b = e.target.closest('[data-fit]'))) fit(+b.dataset.fit);
    else if ((b = e.target.closest('[data-reset]'))) { uiAsk('Reset the routine planner to the 30-minute default?', { ok: 'RESET', danger: 1 }).then(y => { if (y) { S.cfg.routine = STAGES.filter(s => s.id !== 'learn').map(s => ({ id: s.id, on: s.id !== 'ear', min: s.min })); save(); drawPlan(); } }); return; }
    else return;
    save(); drawPlan();
  };
  plan.onkeydown = e => {
    const h = e.target.closest('.pl-drag'); if (!h || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    const R = S.cfg.routine, i = +h.dataset.drag, j = i + (e.key === 'ArrowDown' ? 1 : -1);
    if (j < 0 || j >= R.length) return;
    e.preventDefault(); const t = R[i]; R[i] = R[j]; R[j] = t; save(); drawPlan();
    const nh = plan.querySelector('.pl-drag[data-drag="' + j + '"]'); if (nh) nh.focus();
  };
  let plDrag = null;
  plan.addEventListener('pointerdown', e => {
    const h = e.target.closest('.pl-drag'); if (!h || e.button > 0) return;
    const row = h.closest('.pl-row'), list = plan.querySelector('.pl-list'); if (!row || !list) return;
    e.preventDefault();
    const rows = Array.from(list.querySelectorAll('.pl-row')), from = rows.indexOf(row); if (from < 0) return;
    const rects = rows.map(r => r.getBoundingClientRect()), step = rects.length > 1 ? (rects[1].top - rects[0].top) : rects[0].height;
    plDrag = { h, row, rows, from, to: from, y0: e.clientY, rects, step, id: e.pointerId };
    list.classList.add('sorting'); row.classList.add('dragging');
    try { h.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  });
  plan.addEventListener('pointermove', e => {
    if (!plDrag || e.pointerId !== plDrag.id) return;
    const dy = e.clientY - plDrag.y0;
    plDrag.row.style.transform = 'translateY(' + dy + 'px)';
    const cy = plDrag.rects[plDrag.from].top + plDrag.rects[plDrag.from].height / 2 + dy;
    let to = plDrag.from;
    for (let i = 0; i < plDrag.rects.length; i++) {
      const mid = plDrag.rects[i].top + plDrag.rects[i].height / 2;
      if (i < plDrag.from && cy < mid) { to = i; break; }
      if (i > plDrag.from && cy > mid) to = i;
    }
    plDrag.to = to;
    plDrag.rows.forEach((r, i) => {
      if (i === plDrag.from) return;
      let sh = 0;
      if (plDrag.from < to && i > plDrag.from && i <= to) sh = -plDrag.step;
      else if (plDrag.from > to && i >= to && i < plDrag.from) sh = plDrag.step;
      r.style.transform = sh ? 'translateY(' + sh + 'px)' : '';
    });
  });
  const endPlDrag = e => {
    if (!plDrag || (e.pointerId != null && e.pointerId !== plDrag.id)) return;
    const d = plDrag; plDrag = null;
    try { d.h.releasePointerCapture(d.id); } catch (err) { /* ignore */ }
    const list = plan.querySelector('.pl-list'); if (list) list.classList.remove('sorting');
    d.rows.forEach(r => { r.classList.remove('dragging'); r.style.transform = ''; });
    if (d.to !== d.from) {
      const R = S.cfg.routine, [it] = R.splice(d.from, 1); R.splice(d.to, 0, it);
      save(); drawPlan();
    }
  };
  plan.addEventListener('pointerup', endPlDrag);
  plan.addEventListener('pointercancel', endPlDrag);
  plan.onchange = e => {
    const R = S.cfg.routine; let c;
    if ((c = e.target.closest('[data-on]'))) R.find(x => x.id === c.dataset.on).on = c.checked;
    else if ((c = e.target.closest('[data-min]'))) R.find(x => x.id === c.dataset.min).min = clamp(+c.value || 0, 0, 120);
    else return;
    save(); drawPlan();
  };
  $('#guideLnk').onclick = () => setTab('guide');
  $('#sessToday').onclick = e => { const g = e.target.closest('[data-cont]'); if (g) { runStart(g.dataset.cont); return; } const se = e.target.closest('[data-sedit]'); if (se) { DaySheet.open(k, null, se.dataset.sedit); return; } if (e.target.closest('[data-sess]')) DaySheet.add(k); };
  $('#sessToday').onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-sedit]')) { e.preventDefault(); e.target.click(); } };
  $('#dayCard').onclick = e => { if (e.target.closest('[data-edit]')) DaySheet.open(sel); };
  $('#goBtn').onclick = () => runStart();
  { const sl = false && sessLast(), cb = $('#contBtn'); if (sl && cb) { /* CONTINUE next to START switched off: continue from the session row (\u25B6) instead */ cb.hidden = false; cb.textContent = 'CONTINUE \u00B7 ' + sessTag(sl); cb.onclick = () => runStart(true); const cx = $('#contX'); if (cx) { cx.hidden = false; cx.onclick = () => { sl.complete = true; save(); toast('Session marked finished'); setTab('today', false); }; } } }
  let learnOff = 0;
  function drawLearnSpot() {
    const ls = $('#learnSpot'); if (!ls || !window.LearnDaily) return;
    const item = LearnDaily.pick(learnOff);
    if (!item) { ls.hidden = true; return; }
    ls.hidden = false;
    ls.innerHTML =
      '<div class="lrn-td-top"><span class="kicker">CONCEPT TO KNOW · ' + esc(item.tabName) + '</span>' +
      '<button type="button" class="btn sm" id="lrnNext" data-noic aria-label="Another concept">\u21BB NEXT</button></div>' +
      '<h3 class="lrn-td-title">' + esc(item.title) + '</h3>' +
      '<p class="lrn-td-sum">' + esc(item.summary) + '</p>' +
      (item.why ? '<p class="lrn-td-why">' + esc(item.why) + '</p>' : '') +
      '<div class="lrn-td-act"><button type="button" class="btn sm hot" id="lrnOpen" data-noic>OPEN IN LEARN \u203A</button></div>';
    $('#lrnNext', ls).onclick = e => { e.stopPropagation(); learnOff++; drawLearnSpot(); };
    $('#lrnOpen', ls).onclick = e => { e.stopPropagation(); LearnDaily.jump(item.tab, item.cardId); };
    ls.onclick = () => LearnDaily.jump(item.tab, item.cardId);
  }
  drawStats(); drawPlan(); drawStatus(); drawLearnSpot(); drawProg(); drawHeat(); drawDay();
};

/* ---------- generic stage page ---------- */
function exBlock(box, st) {
  const list = S.ex[st.id], d = D();
  const tot = list.reduce((a, e) => a + (+e.min || 0), 0);
  const missEx = st.ex.filter(d0 => !list.some(e => e.name === d0.name));
  box.innerHTML = '<div class="fc-hd"><h3>EXERCISES <span class="tag">' + tot + ' MIN</span></h3><button class="btn sm" id="exEd" data-noic>\u270E EDIT</button></div><ul class="chk">' + list.map(e =>
    '<li><label><input type="checkbox" data-ex="' + e.id + '" ' + (d.ex[e.id] ? 'checked' : '') + '><span><b>' + esc(e.name) + '</b> ' + (e.min ? '<em>' + e.min + ' MIN</em>' : '') + '<br><small>' + esc(e.desc || '') + '</small></span></label><button class="x" data-del="' + e.id + '" title="delete">✕</button></li>').join('') +
    '</ul><details><summary class="btn sm">+ ADD EXERCISE</summary><div class="form"><input id="exN" placeholder="NAME"><input id="exM" type="number" min="0" placeholder="MIN"><input id="exD" placeholder="HOW TO DO IT"><button class="btn hot" id="exAdd">ADD</button></div></details>' +
    (missEx.length ? '<details class="restore"><summary class="btn sm">↺ RESTORE REMOVED (' + missEx.length + ')</summary><ul class="chk">' + missEx.map((e, i) => '<li><span><b>' + esc(e.name) + '</b> ' + (e.min ? '<em>' + e.min + ' MIN</em>' : '') + '<br><small>' + esc(e.desc || '') + '</small></span><button class="btn sm" data-rs="' + i + '">+ RESTORE</button></li>').join('') + '</ul><button class="btn sm" id="exRestAll">RESTORE ALL</button></details>' : '') +
    '<button class="link" id="exReset">reset everything to defaults (items you added will be removed)</button>';
  box.onchange = e => { const c = e.target.closest('[data-ex]'); if (c) { D().ex[c.dataset.ex] = c.checked; save(); } };
  box.onclick = e => {
    if (e.target.closest('#exEd')) { ExEdit.open(st.id, () => exBlock(box, st)); return; }
    const del = e.target.closest('[data-del]');
    if (del) { uiAsk('Remove this exercise?', { ok: 'REMOVE', danger: 1 }).then(y => { if (y) { S.ex[st.id] = S.ex[st.id].filter(x => x.id !== del.dataset.del); save(); exBlock(box, st); } }); return; }
    const rs = e.target.closest('[data-rs]');
    if (rs) { S.ex[st.id].push(Object.assign({ id: uid() }, missEx[+rs.dataset.rs])); save(); exBlock(box, st); toast('Exercise wapas aa gaya'); return; }
    if (e.target.id === 'exRestAll') { missEx.forEach(m => S.ex[st.id].push(Object.assign({ id: uid() }, m))); save(); exBlock(box, st); toast('Sab wapas aa gaye'); return; }
    if (e.target.id === 'exAdd') {
      const n = $('#exN', box).value.trim(); if (!n) { toast('Naam likho'); return; }
      S.ex[st.id].push({ id: uid(), name: n, min: +$('#exM', box).value || 0, desc: $('#exD', box).value.trim() }); save(); exBlock(box, st); return;
    }
    if (e.target.id === 'exReset') uiAsk('Reset exercises to the defaults? Ones you added will be removed.', { ok: 'RESET', danger: 1 }).then(y => { if (y) { S.ex[st.id] = copyEx(st); save(); exBlock(box, st); } });
  };
}
function focusBlock(box, st) {
  const list = S.focus[st.id];
  const missF = st.focus.filter(t => !list.includes(t));
  const ed = !!box._ed;
  box.classList.toggle('fc-editing', ed);
  box.innerHTML = '<div class="fc-hd"><h3>KEEP IN MIND</h3><button class="btn sm" id="fcEd" data-noic>' + (ed ? '\u2713 DONE' : '\u270E EDIT') + '</button></div><ul class="focus">' + list.map((t, i) => '<li><span>' + esc(t) + '</span>' + (ed ? '<button class="x" data-fd="' + i + '" aria-label="Remove">\u2715</button>' : '') + '</li>').join('') +
    '</ul>' + (ed ? '<div class="form"><input id="fcT" placeholder="WRITE A NEW POINT"><button class="btn hot" id="fcAdd" data-noic>ADD</button></div>' +
    (missF.length ? '<details class="restore"><summary class="btn sm">\u21BA RESTORE REMOVED (' + missF.length + ')</summary><ul class="focus">' + missF.map((t, i) => '<li><span>' + esc(t) + '</span><button class="btn sm" data-fr="' + i + '">+ RESTORE</button></li>').join('') + '</ul><button class="btn sm" id="fcRestAll">RESTORE ALL</button></details>' : '') +
    '<button class="link" id="fcReset">reset to defaults (items you added will be removed)</button>' : '<p class="mut fc-more">More on voice care: <a href="#tips">TIPS tab</a></p>');
  const add = () => { const v = $('#fcT', box).value.trim(); if (!v) return; S.focus[st.id].push(v); save(); focusBlock(box, st); };
  box.onclick = e => {
    const d = e.target.closest('[data-fd]');
    if (d) { S.focus[st.id].splice(+d.dataset.fd, 1); save(); focusBlock(box, st); return; }
    const fr = e.target.closest('[data-fr]');
    if (fr) { S.focus[st.id].push(missF[+fr.dataset.fr]); save(); focusBlock(box, st); return; }
    if (e.target.id === 'fcRestAll') { missF.forEach(t => S.focus[st.id].push(t)); save(); focusBlock(box, st); return; }
    if (e.target.id === 'fcEd') { box._ed = !box._ed; focusBlock(box, st); return; }
    if (e.target.id === 'fcAdd') add();
    if (e.target.id === 'fcReset') uiAsk('Reset these points to the defaults? Ones you added will be removed.', { ok: 'RESET', danger: 1 }).then(y => { if (y) { S.focus[st.id] = st.focus.slice(); save(); focusBlock(box, st); } });
  };
  if ($('#fcT', box)) $('#fcT', box).onkeydown = e => { if (e.key === 'Enter') add(); };
}
function noteBlock(box, st) {
  const d = D(); const list = sessList(d); const se = sessCur(d); const si = list.indexOf(se); const n = sessNote(st.id, d);
  const past = Object.keys(S.days).sort().reverse().filter(k => k !== dkey()).map(k => ({ k: k, n: S.days[k].notes && S.days[k].notes[st.id] })).filter(x => x.n && (x.n.feel || x.n.improve || x.n.next)).slice(0, 10);
  box.innerHTML = '<h3>NOTES · ' + dkey() + '</h3>' +
    '<label class="fld">HOW DID IT FEEL?<textarea data-n="feel" rows="3" placeholder="How did this stage feel today...">' + esc(n.feel) + '</textarea></label>' +
    '<label class="fld">WHAT IMPROVED / WHAT DID YOU CATCH?<textarea data-n="improve" rows="3" placeholder="What felt better than before...">' + esc(n.improve) + '</textarea></label>' +
    '<label class="fld">FOR TOMORROW (NEXT FOCUS)<textarea data-n="next" rows="2" placeholder="What to fix first tomorrow...">' + esc(n.next) + '</textarea></label>' +
    '<div class="row"><b>SESSION RATING</b>' + [1, 2, 3, 4, 5].map(i => '<button class="btn sm ' + (n.rating === i ? 'on' : '') + '" data-rate="' + i + '">' + i + '</button>').join('') + '</div>' +
    '<details><summary class="btn sm">PICHLE NOTES (' + past.length + ')</summary>' + (past.length ? past.map(p => '<div class="past"><b>' + p.k + '</b> ' + (p.n.rating ? '[' + p.n.rating + '/5]' : '') +
      (p.n.feel ? '<div>FEEL: ' + esc(p.n.feel) + '</div>' : '') + (p.n.improve ? '<div>IMPROVE: ' + esc(p.n.improve) + '</div>' : '') + (p.n.next ? '<div>NEXT: ' + esc(p.n.next) + '</div>' : '') + '</div>').join('') : '<p class="mut">No earlier notes yet.</p>') + '</details>';
  box.oninput = e => { const t = e.target.closest('[data-n]'); if (t) { n[t.dataset.n] = t.value; sessSync(d); save(); } };
  box.onclick = e => {
    const sb = e.target.closest('[data-sess]');
    if (sb) { if (sb.dataset.sess === 'new') { sessNew(d); toast('New session started'); } else d.cur = sb.dataset.sess; save(); noteBlock(box, st); return; }
    const b = e.target.closest('[data-rate]'); if (!b) return; n.rating = n.rating === +b.dataset.rate ? 0 : +b.dataset.rate; sessSync(d); save(); noteBlock(box, st);
  };
}
const StageTimer = { id: null, iv: null, at: 0 };
function stageTimerStop(silent) {
  if (!StageTimer.iv) return;
  clearInterval(StageTimer.iv); StageTimer.iv = null;
  const s = Math.floor((Date.now() - StageTimer.at) / 1000);
  const id = StageTimer.id;
  StageTimer.id = null; StageTimer.at = 0;
  if (s > 0 && id) logSecs(id, s);
  const btn = $('#stTimerBtn'), hd = $('#hdLog');
  if (btn) { btn.innerHTML = ic('timer') + '<span>TIMER</span>'; btn.classList.remove('on'); }
  if (hd && id) hd.textContent = fmt(D().secs[id] || 0);
  if (!silent && s >= 5) toast('+' + fmt(s) + ' saved to Today');
}
window.addEventListener('beforeunload', () => stageTimerStop(true));

function stagePage(el, st) {
  const isLearn = st.id === 'learn';
  if (isLearn) {
    el.innerHTML = '<section class="box" id="toolBox"></section>';
    const tb = $('#toolBox'); tb.innerHTML = '<h3>LEARN</h3><p class="mut" style="margin:-4px 0 10px">Notes, chords, functions, progressions, rhythm &amp; music history</p><div id="toolIn"></div>';
    el.classList.add('stagepg');
    const fn = TOOLS[st.id];
    return fn ? fn($('#toolIn')) : null;
  }
  const d = D(); const r = S.cfg.routine.find(x => x.id === st.id);
  const riyazCount = STAGES.filter(s => s.id !== 'learn').length;
  let wk = 0; { const t0 = new Date(); for (let i = 0; i < 7; i++) { const x = new Date(t0); x.setDate(t0.getDate() - i); const dd = S.days[dkey(x)]; if (dd && dd.secs) wk += (dd.secs[st.id] || 0); } wk = Math.round(wk / 60); }
  el.innerHTML =
    '<section class="box hero head' + (S.cfg.miniHero ? ' mini' : '') + '" id="stHero">' +
      '<div class="hd-top"><div class="kicker">STEP ' + st.n + ' / ' + riyazCount + '</div><button type="button" class="btn sm hd-mini-btn" id="hdMini" data-noic title="Minimize / Expand">' + (S.cfg.miniHero ? '\u25BE' : '\u25B4') + '</button></div>' +
      '<h2>' + esc(st.short) + '</h2>' +
      '<div class="stats"><div><b>' + (r && r.on ? r.min : 0) + '</b><span>PLAN MIN</span></div><div><b id="hdLog">' + fmt(d.secs[st.id] || 0) + '</b><span>TODAY</span></div></div>' +
      '<div class="row"><button class="btn hot" id="doneBtn"></button><button class="btn" id="stTimerBtn" type="button" data-noic>' + ic('timer') + '<span>TIMER</span></button><button class="btn sm" id="stTimerRst" type="button" data-noic title="Reset today timer"' + ((d.secs[st.id] || 0) > 0 ? '' : ' hidden') + '>' + ic('sync') + '<span>RESET</span></button><button class="btn sm" id="stTimerOpt" type="button" data-noic title="Quick add or save to session">' + ic('settings') + '<span>LOG</span></button></div>' +
      (st.id === 'breath' && window.BreathAnatomy ? '<div class="row"><button class="btn sm" id="stAnat" type="button" data-noic>' + ic('learn') + '<span>SEE IT INSIDE: BREATH ANATOMY</span></button></div>' : '') +
    '</section>' +
    '<section class="box" id="toolBox"></section>' +
    (st.id === 'sovt' || st.id === 'song' ? '' : '<section class="ex-fold" id="exBox"><button class="ex-open" id="exOpen" aria-expanded="false" data-noic></button><div class="box" id="exIn" hidden></div></section>');
  { const ab = $('#stAnat', el); if (ab) ab.addEventListener('click', () => { if (window.BreathAnatomy) BreathAnatomy.pending = 'singer'; setTab('learn'); }); }
  { const eb = $('#exBox', el); if (eb) {   // your exercises for this stage: hidden until you open them
    const ob = $('#exOpen', eb), inn = $('#exIn', eb), n = (S.ex[st.id] || []).length;
    const lbl = () => { ob.textContent = 'Exercises \u00B7 ' + (S.ex[st.id] || []).length + (inn.hidden ? '  \u25B8' : '  \u25BE'); ob.setAttribute('aria-expanded', inn.hidden ? 'false' : 'true'); };
    ob.onclick = () => { inn.hidden = !inn.hidden; if (!inn.hidden) exBlock(inn, st); lbl(); }; lbl(); void n;
  } }
  const db = $('#doneBtn');
  const paint = () => { const x = !!D().done[st.id]; db.textContent = x ? '✔ AAJ HO GAYA' : '○ MARK DONE'; db.classList.toggle('on', x); };
  db.onclick = () => { const dd = D(); dd.done[st.id] = !dd.done[st.id]; save(); paint(); if (dd.done[st.id]) { db.classList.remove('pop'); void db.offsetWidth; db.classList.add('pop'); if (window.fxCelebrate) fxCelebrate(db); toast('Shabash! ' + st.short + ' done \u2714'); } };
  paint();
  const stb = $('#stTimerBtn'), stOpt = $('#stTimerOpt'), stRst = $('#stTimerRst'), hdMini = $('#hdMini'), stHero = $('#stHero');
  if (hdMini && stHero) hdMini.onclick = () => {
    S.cfg.miniHero = !S.cfg.miniHero; save();
    stHero.classList.toggle('mini', !!S.cfg.miniHero);
    hdMini.textContent = S.cfg.miniHero ? '\u25BE' : '\u25B4';
  };
  const syncRst = () => { if (stRst) stRst.hidden = !(StageTimer.iv && StageTimer.id === st.id) && !(D().secs[st.id] > 0); };
  if (stb) {
    if (Run.on) { stb.disabled = true; stb.textContent = 'IN ROUTINE'; }
    stb.onclick = () => {
      if (Run.on) return;
      if (StageTimer.iv && StageTimer.id === st.id) { stageTimerStop(false); syncRst(); return; }
      stageTimerStop(true);
      StageTimer.id = st.id; StageTimer.at = Date.now();
      stb.innerHTML = ic('stop') + '<span>STOP</span>'; stb.classList.add('on');
      syncRst();
      StageTimer.iv = setInterval(() => {
        if (!StageTimer.iv || StageTimer.id !== st.id) return;
        const elap = Math.floor((Date.now() - StageTimer.at) / 1000);
        if (elap >= 10) { logSecs(st.id, elap); StageTimer.at = Date.now(); }
        const hd = $('#hdLog');
        if (hd) hd.textContent = fmt((D().secs[st.id] || 0) + Math.floor((Date.now() - StageTimer.at) / 1000));
      }, 1000);
    };
  }
  if (stRst) stRst.onclick = async () => {
    if (!(await uiAsk('Reset today\'s timer for ' + st.short + ' to 00:00?', { ok: 'RESET', danger: 1 }))) return;
    if (StageTimer.iv && StageTimer.id === st.id) { clearInterval(StageTimer.iv); StageTimer.iv = null; StageTimer.id = null; StageTimer.at = 0; if (stb) { stb.innerHTML = ic('timer') + '<span>TIMER</span>'; stb.classList.remove('on'); } }
    const dd = D(); dd.secs[st.id] = 0;
    sessList(dd).forEach(se => { if (se.secs && se.secs[st.id]) se.secs[st.id] = 0; });
    save();
    const hd = $('#hdLog'); if (hd) hd.textContent = fmt(0);
    syncRst();
    toast('Timer reset');
  };
  function openSaveTimingModal(st) {
    if (StageTimer.iv && StageTimer.id === st.id) stageTimerStop(true);
    const todayKey = dkey();
    const bk = document.createElement('div'); bk.className = 'dlg-back'; bk.id = 'ssDlg';
    let selDate = todayKey, selMode = (sessCur(D()) || {}).id || '__new__';
    const renderModal = () => {
      const fromDay = D(), fromSe = sessCur(fromDay);
      const amt = (fromSe && fromSe.secs && fromSe.secs[st.id]) || 0;
      const totToday = fromDay.secs[st.id] || 0;
      const targetDay = D(selDate), list = sessList(targetDay);
      if (selMode !== '__new__' && !list.some(x => x.id === selMode)) selMode = list.length ? list[list.length - 1].id : '__new__';
      bk.innerHTML = '<div class="box dlg" role="dialog" aria-modal="true" style="max-width:420px;width:92vw;text-align:left">' +
        '<h3>' + esc(st.short) + ' · ' + fmt(totToday) + ' TODAY</h3>' +
        '<div class="row" style="gap:6px;margin:8px 0"><span class="mut" style="font-size:11px;text-transform:uppercase;letter-spacing:.05em">Quick Add:</span>' +
          '<button type="button" class="btn sm" data-qadd="60" data-noic>+1m</button>' +
          '<button type="button" class="btn sm" data-qadd="300" data-noic>+5m</button>' +
          '<button type="button" class="btn sm" data-qadd="600" data-noic>+10m</button>' +
        '</div>' +
        (amt > 0 ? '<label class="fld">SAVE TO DAY<input type="date" id="ssDate" value="' + esc(selDate) + '" max="' + esc(todayKey) + '"></label>' +
          '<div class="fld" style="margin-top:8px"><span>SAVE TO SESSION (' + fmt(amt) + ')</span><div id="ssList" style="display:flex;flex-direction:column;gap:6px;margin-top:4px">' +
            list.map((se, i) => {
              const m = Math.round(Object.values(se.secs || {}).reduce((a, v) => a + (v || 0), 0) / 60);
              const cur = se.id === selMode;
              return '<button type="button" class="btn sm ' + (cur ? 'hot' : '') + '" data-ssid="' + esc(se.id) + '" data-noic style="justify-content:space-between;text-align:left">' +
                '<span>' + esc(sessLabel(se, i)) + (se.id === fromSe.id && selDate === todayKey ? ' (Current)' : '') + '</span>' +
                '<small>' + m + ' min' + (se.complete ? ' · ✔' : '') + '</small></button>';
            }).join('') +
            '<button type="button" class="btn sm ' + (selMode === '__new__' ? 'hot' : '') + '" data-ssid="__new__" data-noic style="justify-content:flex-start">+ Create New Session</button>' +
          '</div></div>' +
          (selMode === '__new__' ? '<label class="fld" style="margin-top:8px">SESSION NAME (optional)<input type="text" id="ssName" placeholder="e.g. Morning Riyaz" maxlength="60"></label>' : '')
          : '<p class="mut" style="margin:6px 0">Start the timer or tap +1m / +5m / +10m above to log time to a session.</p>') +
        '<div class="row dlg-btns" style="margin-top:12px;justify-content:space-between;flex-wrap:wrap">' +
          (totToday > 0 ? '<button type="button" class="btn sm danger" id="ssRst" data-noic>\u21BA Reset Today</button>' : '<span></span>') +
          '<div class="row" style="gap:6px">' +
            (amt > 0 ? '<button type="button" class="btn hot" id="ssOk" data-noic>SAVE SESSION</button>' : '') +
            '<button type="button" class="btn" id="ssNo" data-noic>CLOSE</button>' +
          '</div>' +
        '</div>' +
      '</div>';
      bk.querySelectorAll('[data-qadd]').forEach(b => {
        b.onclick = () => {
          logSecs(st.id, +b.dataset.qadd);
          const hd = $('#hdLog'); if (hd) hd.textContent = fmt(D().secs[st.id] || 0);
          syncRst();
          renderModal();
        };
      });
      const dt = $('#ssDate', bk);
      if (dt) dt.onchange = () => { if (dt.value) { selDate = dt.value; selMode = '__pick__'; renderModal(); } };
      bk.querySelectorAll('[data-ssid]').forEach(b => {
        b.onclick = () => { selMode = b.dataset.ssid; renderModal(); };
      });
      $('#ssNo', bk).onclick = close;
      const rstB = $('#ssRst', bk);
      if (rstB) rstB.onclick = async () => {
        if (!(await uiAsk('Reset today\'s timer for ' + st.short + ' to 00:00?', { ok: 'RESET', danger: 1 }))) return;
        const dd = D(); dd.secs[st.id] = 0;
        sessList(dd).forEach(se => { if (se.secs && se.secs[st.id]) se.secs[st.id] = 0; });
        save();
        const hd = $('#hdLog'); if (hd) hd.textContent = fmt(0);
        toast('Timer reset');
        syncRst();
        renderModal();
      };
      const okB = $('#ssOk', bk);
      if (okB) okB.onclick = () => {
        const tDay = D(selDate);
        let tSe = null, tLabel = '';
        if (selMode === '__new__') {
          const nm = ($('#ssName', bk) && $('#ssName', bk).value || '').trim();
          tSe = sessNew(tDay, nm);
          tLabel = sessLabel(tSe, sessList(tDay).length - 1);
        } else {
          const tList = sessList(tDay), idx = tList.findIndex(x => x.id === selMode);
          tSe = idx >= 0 ? tList[idx] : sessNew(tDay, '');
          tLabel = sessLabel(tSe, Math.max(0, idx));
        }
        if (tSe.id !== fromSe.id || selDate !== todayKey) {
          fromSe.secs[st.id] = 0;
          sessSync(fromDay);
          tSe.secs[st.id] = (tSe.secs[st.id] || 0) + amt;
        }
        tSe.complete = true;
        sessSync(tDay);
        save();
        const hd = $('#hdLog'); if (hd) hd.textContent = fmt(D().secs[st.id] || 0);
        syncRst();
        close();
        toast('Saved ' + fmt(amt) + ' to ' + tLabel + (selDate !== todayKey ? ' (' + selDate + ')' : '') + ' \u2714');
      };
    };
    const close = () => { document.removeEventListener('keydown', onKey, true); bk.classList.add('out'); setTimeout(() => bk.remove(), 170); };
    const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
    document.addEventListener('keydown', onKey, true);
    bk.onclick = e => { if (e.target === bk) close(); };
    document.body.appendChild(bk);
    renderModal();
  }
  if (stOpt) stOpt.onclick = () => openSaveTimingModal(st);
  const tb = $('#toolBox'); tb.innerHTML = '<h3>TOOL</h3><div id="toolIn"></div>';
  el.classList.add('stagepg');
  const fn = TOOLS[st.id];
  return fn ? fn($('#toolIn')) : null;
}
STAGES.forEach(st => { PAGES[st.id] = el => stagePage(el, st); });

/* ---------- TIPS ---------- */
/* editable tips: S.tips[key] = personal copy of the list (key = 'all' or a stage id) */
function tipsOf(key) { if (!Array.isArray(S.tips[key])) S.tips[key] = (TIPS[key] || []).slice(); return S.tips[key]; }
function tipsEditor(box, key, title) {
  const list = tipsOf(key), miss = (TIPS[key] || []).filter(t => !list.includes(t));
  box.innerHTML = (title ? '<h3>' + title + '</h3>' : '') + '<ul class="focus tips">' + list.map((t, i) => '<li><span>' + esc(t) + '</span><button class="x" data-td="' + i + '" aria-label="remove" data-noic>✕</button></li>').join('') + '</ul>' +
    '<div class="form"><input data-tn placeholder="WRITE YOUR OWN TIP"><button class="btn hot" data-ta>ADD</button></div>' +
    (miss.length ? '<details class="restore"><summary class="btn sm">↺ RESTORE REMOVED (' + miss.length + ')</summary><ul class="focus">' + miss.map((t, i) => '<li><span>' + esc(t) + '</span><button class="btn sm" data-tr="' + i + '" data-noic>+ RESTORE</button></li>').join('') + '</ul><button class="btn sm" data-tra data-noic>RESTORE ALL</button></details>' : '');
  const redraw = () => tipsEditor(box, key, title);
  const add = () => { const i = box.querySelector('[data-tn]'), v = i.value.trim(); if (!v) return; list.push(v); save(); redraw(); };
  box.onclick = e => {
    const d = e.target.closest('[data-td]'), r = e.target.closest('[data-tr]');
    if (d) { list.splice(+d.dataset.td, 1); save(); redraw(); }
    else if (r) { list.push(miss[+r.dataset.tr]); save(); redraw(); }
    else if (e.target.closest('[data-tra]')) { miss.forEach(t => list.push(t)); save(); redraw(); }
    else if (e.target.closest('[data-ta]')) add();
  };
  box.onkeydown = e => { if (e.key === 'Enter' && e.target.matches('[data-tn]')) add(); };
}
function tipBlock(box, st) {
  tipsEditor(box, st.id, 'TIPS & DHYAAN RAKHNE WALI BAATEIN');
  box.insertAdjacentHTML('beforeend', '<p class="mut">More tips in the <a href="#tips">TIPS tab</a>.</p>');
}
PAGES.tips = el => {
  el.innerHTML = '<section class="box hero"><h2>TIPS</h2><p>Har section me kin cheezo ka dhyaan rakhna hai. Ye general vocal care aur practice ki sahi aadatein hain. Kuch bhi dard ya lagataar hoarseness ho to voice doctor se mil lo.</p></section>' +
    '<section class="box"><div data-tk="all" data-title="SABKE LIYE (VOICE CARE)"></div></section>' +
    STAGES.map(st => '<section class="box"><div data-tk="' + st.id + '" data-title="' + st.n + ' · ' + esc(st.short) + '"></div><a class="btn sm" href="#' + st.id + '">OPEN ' + esc(st.short) + '</a></section>').join('') +
    '<section class="box"><h3>SOURCES</h3><ul>' + TIP_SOURCES.map(s => '<li><a href="' + s[1] + '" target="_blank" rel="noopener">' + esc(s[0]) + '</a></li>').join('') + '</ul><p class="mut">SOVT ki straw size aur dosage wali baatein in sources se hain. Baaki practice tips general vocal-hygiene aur riyaz ke tareeke par based hain.</p></section>';
  el.querySelectorAll('[data-tk]').forEach(b => tipsEditor(b, b.dataset.tk, b.dataset.title));
};

/* ---------- DATA ---------- */
PAGES.data = el => {
  el.innerHTML =
    '<section class="box"><h3>DATA & BACKUP</h3><p class="mut">Everything is saved in this browser\u2019s localStorage. Clearing browser data will erase it, so <b>EXPORT</b> a backup once in a while.</p>' +
    '<p class="mut"><b>Phone \u2194 laptop without any account:</b> EXPORT on one device, send the .json file to yourself (WhatsApp / email / Drive), then IMPORT it on the other device. Nothing is uploaded anywhere.</p>' +
    '<div class="row"><button class="btn hot" id="exp">EXPORT BACKUP (.json)</button><label class="btn">IMPORT BACKUP<input type="file" id="imp" accept=".json" hidden></label></div></section>' +
    '<section class="box"><h3>LEKHA JOKHA · NOTES LOG</h3><div id="log"></div></section>';
  $('#exp').onclick = () => download('riyaz-backup-' + dkey() + '.json', JSON.stringify(S, null, 1));
  $('#imp').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => { try { const o = JSON.parse(rd.result); localStorage.setItem(KEY, JSON.stringify(merge(defaults(), o))); location.reload(); } catch (err) { toast('File galat hai: ' + err.message); } };
    rd.readAsText(f);
  };
  const _w = $("#wipe"); if (_w) _w.onclick = async () => { if (await uiAsk('Delete EVERYTHING? This cannot be undone.', { ok: 'CONTINUE', danger: 1 }) && await uiAsk('Really sure? Did you EXPORT a backup first?', { ok: 'DELETE ALL', danger: 1 })) { window.__noUnloadSave = true; localStorage.removeItem(KEY); location.reload(); } };
  const keys = Object.keys(S.days).sort().reverse().filter(k => daySecs(k) || Object.values(S.days[k].notes || {}).some(n => n && (n.feel || n.improve || n.next))).slice(0, 40);
  $('#log').innerHTML = keys.length ? keys.map(k => {
    const x = S.days[k];
    const parts = Object.keys(x.notes || {}).filter(id => stageById(id) && x.notes[id] && (x.notes[id].feel || x.notes[id].improve || x.notes[id].next)).map(id => {
      const n = x.notes[id];
      return '<div class="past"><b>' + esc(stageById(id).short) + '</b> ' + (n.rating ? '[' + n.rating + '/5]' : '') +
        (n.feel ? '<div>FEEL: ' + esc(n.feel) + '</div>' : '') + (n.improve ? '<div>IMPROVE: ' + esc(n.improve) + '</div>' : '') + (n.next ? '<div>NEXT: ' + esc(n.next) + '</div>' : '') + '</div>';
    }).join('');
    return '<div class="logday"><h4>' + k + ' · ' + Math.round(daySecs(k) / 60) + ' MIN</h4>' + parts + '</div>';
  }).join('') : '<p class="mut">Nothing yet. Do your first riyaz and write some notes.</p>';
};

/* ---------- boot ---------- */
function boot() {
  applyTheme(S.cfg.theme); if (typeof applyLook === 'function') applyLook();
  document.documentElement.classList.remove('pre-dark'); document.body.classList.add('ready');
  buildDock(); buildTabs();
  window.addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id && id !== TAB) setTab(id, false); });
  setTab(location.hash.slice(1) || 'today', false);
  if (window.TOUR) TOUR.offer();
}
