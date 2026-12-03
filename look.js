'use strict';
/* ============ LOOK: themes gallery, fonts, text size, motion ============ */
ICONS.look = '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 2-.8 2-1.8 0-.6-.3-1-.6-1.4-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>';
TABS.splice(TABS.findIndex(t => t.id === 'settings'), 0, { id: 'look', label: 'THEMES & FONTS' });
const FONTS = [
  ['theme', 'Theme default', null, null],
  ['system', 'System UI', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif', null],
  ['helv', 'Helvetica Neue', '"Helvetica Neue",Helvetica,Arial,"Liberation Sans",sans-serif', null],
  ['inter', 'Inter', '"Inter",system-ui,sans-serif', 'Inter:wght@400;600;800'],
  ['dm', 'DM Sans', '"DM Sans",system-ui,sans-serif', 'DM+Sans:wght@400;600;800'],
  ['poppins', 'Poppins (round, friendly)', '"Poppins",system-ui,sans-serif', 'Poppins:wght@400;600;800'],
  ['nunito', 'Nunito (soft)', '"Nunito",system-ui,sans-serif', 'Nunito:wght@400;600;800'],
  ['space', 'Space Grotesk (techy)', '"Space Grotesk",system-ui,sans-serif', 'Space+Grotesk:wght@400;600;700'],
  ['atkinson', 'Atkinson Hyperlegible (easy to read)', '"Atkinson Hyperlegible",system-ui,sans-serif', 'Atkinson+Hyperlegible:wght@400;700'],
  ['playfair', 'Playfair Display (elegant serif)', '"Playfair Display",Georgia,serif', 'Playfair+Display:wght@400;700;800'],
  ['merri', 'Merriweather (book serif)', '"Merriweather",Georgia,serif', 'Merriweather:wght@400;700'],
  ['georgia', 'Georgia (system serif)', 'Georgia,"Times New Roman",serif', null],
  ['jb', 'JetBrains Mono', '"JetBrains Mono",ui-monospace,Consolas,monospace', 'JetBrains+Mono:wght@400;700'],
  ['caveat', 'Caveat (handwritten)', '"Caveat","Segoe Script",cursive', 'Caveat:wght@500;700'],
  ['black', 'Arial Black (bold)', '"Arial Black","Helvetica Neue",Arial,sans-serif', null]
];
const LOOK_SIZES = [[0.9, 'S'], [1, 'M'], [1.1, 'L'], [1.25, 'XL']];
const LOOK_MOTION = [['off', 'Off'], ['subtle', 'Subtle'], ['lively', 'Lively']];
const LOOK_PREV = { gta: 'linear-gradient(180deg,#1a0b2e,#661a5c)' };
const lookDef = () => ({ head: 'theme', body: 'theme', size: 1, motion: 'subtle' });
function lookFont(id) { return FONTS.find(f => f[0] === id) || FONTS[0]; }
function lookLoad(f) {
  if (!f[3] || document.getElementById('lf-' + f[0])) return;
  const l = document.createElement('link'); l.id = 'lf-' + f[0]; l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f[3] + '&display=swap'; document.head.appendChild(l);
}
function applyLook() {
  const L = Object.assign(lookDef(), S.cfg.look || {}), r = document.documentElement;
  [['head', '--head'], ['body', '--body']].forEach(x => {
    const f = lookFont(L[x[0]]);
    if (f[2]) { lookLoad(f); r.style.setProperty(x[1], f[2] + ',"Noto Sans Devanagari",sans-serif'); } else r.style.removeProperty(x[1]);
  });
  const m = document.getElementById('main'); if (m) m.style.zoom = L.size === 1 ? '' : L.size;
  r.dataset.motion = L.motion;
}
function themeColors(id) {
  const r = document.documentElement, pt = r.getAttribute('data-theme'), ps = r.getAttribute('data-style'); r.setAttribute('data-theme', id); r.setAttribute('data-style', themeStyle(id));
  const cs = getComputedStyle(r), g = k => cs.getPropertyValue(k).trim();
  const c = { bg: g('--bg'), paper: g('--paper'), ink: g('--ink'), hot: g('--hot'), b1: g('--b1'), b2: g('--b2'), b3: g('--b3') };
  if (pt) r.setAttribute('data-theme', pt); else r.removeAttribute('data-theme');
  if (ps) r.setAttribute('data-style', ps); else r.removeAttribute('data-style');
  return c;
}
PAGES.look = el => {
  S.cfg.look = Object.assign(lookDef(), S.cfg.look || {});
  const L = S.cfg.look, opt = (list, cur, fmt) => list.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + esc(fmt ? fmt(x) : x[1]) + '</option>').join('');
  const card = (t, st) => {
    const c = themeColors(t[0]);
    const bgp = st.id === 'glass' ? 'radial-gradient(90px 70px at 20% 20%,' + c.b1 + ',transparent),radial-gradient(90px 70px at 85% 30%,' + c.b2 + ',transparent),radial-gradient(90px 70px at 60% 100%,' + c.b3 + ',transparent),' + c.bg : (LOOK_PREV[t[0]] || c.bg);
    return '<button class="tcard sty-' + st.id + ((S.cfg.theme || 'cream') === t[0] ? ' on' : '') + '" data-th="' + t[0] + '" data-noic><div class="tprev" style="background:' + bgp + '"><div class="pc" style="background:' + (st.id === 'glass' ? 'rgba(255,255,255,.16)' : c.paper) + ';color:' + c.ink + '">Aa Sa Re Ga</div><span class="pill" style="background:' + c.hot + '">START</span></div><div class="tname">' + esc(t[1]) + '</div></button>';
  };
  const cards = STYLES.map(st => '<section class="box"><h3>' + esc(st.name) + '</h3><p class="mut">' + esc(st.desc) + '</p><div class="tgal">' + st.themes.map(t => card(t, st)).join('') + '</div></section>').join('');
  el.innerHTML =
    '<section class="box"><h2>THEMES &amp; FONTS</h2><p class="mut">Pick a look. It applies instantly and is remembered on this device.</p></section>' +
    '<div id="lkTh">' + cards + '</div>' +
    '<section class="box"><h3>FONTS</h3><div class="ctl">' +
    '<label>HEADINGS<select id="lkHead">' + opt(FONTS, L.head) + '</select></label>' +
    '<label>TEXT<select id="lkBody">' + opt(FONTS, L.body) + '</select></label></div>' +
    '<div class="lkprev" id="lkPrev"><h3>Sa Re Ga Ma Pa Dha Ni Sa’</h3><p>Riyaz roz karo, thoda hi sahi. Slow start, steady pitch, relaxed throat. सा रे ग म प ध नि सा</p></div>' +
    '<p class="mut">Some fonts load from Google Fonts, so they need internet the first time. Without it the app falls back to a similar system font.</p></section>' +
    '<section class="box"><h3>TEXT SIZE &amp; MOTION</h3><div class="ctl">' +
    '<label>TEXT SIZE (page content)<select id="lkSize">' + opt(LOOK_SIZES, L.size, x => x[1] + ' · ' + Math.round(x[0] * 100) + '%') + '</select></label>' +
    '<label>MOTION<select id="lkMot">' + opt(LOOK_MOTION, L.motion) + '</select></label></div>' +
    '<p class="mut">Motion = page fade-in, button feel, and the slow drifting wallpaper in AURORA. Turn it off if it distracts you or drains battery.</p>' +
    '<div class="row"><button class="btn danger" id="lkReset" data-noic>RESET FONTS, SIZE &amp; MOTION</button></div></section>';
  const prev = () => { const p = $('#lkPrev', el), h = lookFont(L.head), b = lookFont(L.body); p.querySelector('h3').style.fontFamily = h[2] || ''; p.querySelector('p').style.fontFamily = b[2] || ''; };
  const set = () => { save(); applyLook(); prev(); };
  $('#lkTh', el).onclick = e => {
    const b = e.target.closest('[data-th]'); if (!b) return;
    S.cfg.theme = b.dataset.th; applyTheme(S.cfg.theme); save();
    $$('.tcard', el).forEach(x => x.classList.toggle('on', x === b)); const d = $('#themeSel'); if (d) d.value = S.cfg.theme;
  };
  $('#lkHead', el).onchange = e => { L.head = e.target.value; set(); };
  $('#lkBody', el).onchange = e => { L.body = e.target.value; set(); };
  $('#lkSize', el).onchange = e => { L.size = +e.target.value; set(); };
  $('#lkMot', el).onchange = e => { L.motion = e.target.value; set(); };
  $('#lkReset', el).onclick = () => { S.cfg.look = lookDef(); save(); applyLook(); setTab('look', false); toast('Fonts, size and motion reset.'); };
  prev();
};
