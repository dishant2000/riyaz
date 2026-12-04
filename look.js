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
  if (id.indexOf('~') > 0) { const q = parseTheme(id), v = themeVars(q.style, q.pal, q.mode); return { bg: v['--bg'], paper: v['--paper'], ink: v['--ink'], hot: v['--hot'], b1: v['--b1'], b2: v['--b2'], b3: v['--b3'], dark: q.mode === 'dark' }; }
  const r = document.documentElement, pt = r.getAttribute('data-theme'), ps = r.getAttribute('data-style'), saved = _tv.map(k => [k, r.style.getPropertyValue(k)]);
  _tv.forEach(k => r.style.removeProperty(k)); r.setAttribute('data-theme', id); r.setAttribute('data-style', themeStyle(id));
  const cs = getComputedStyle(r), g = k => cs.getPropertyValue(k).trim();
  const c = { bg: g('--bg'), paper: g('--paper'), ink: g('--ink'), hot: g('--hot'), b1: g('--b1'), b2: g('--b2'), b3: g('--b3') };
  if (pt) r.setAttribute('data-theme', pt); else r.removeAttribute('data-theme');
  if (ps) r.setAttribute('data-style', ps); else r.removeAttribute('data-style');
  saved.forEach(x => r.style.setProperty(x[0], x[1]));
  return c;
}
PAGES.look = el => {
  S.cfg.look = Object.assign(lookDef(), S.cfg.look || {});
  const L = S.cfg.look, opt = (list, cur, fmt) => list.map(x => '<option value="' + x[0] + '"' + (String(x[0]) === String(cur) ? ' selected' : '') + '>' + esc(fmt ? fmt(x) : x[1]) + '</option>').join('');
  const gallery = () => {
    const q = parseTheme(S.cfg.theme), st = styleOf(q.style), md = S.cfg.mode || 'auto';
    return palsFor(st.id).map(p => {
      const id = resolveTheme(st.id, p[0], md), c = themeColors(id);
      const bgp = st.id === 'glass' ? 'radial-gradient(90px 70px at 20% 20%,' + c.b1 + ',transparent),radial-gradient(90px 70px at 85% 30%,' + c.b2 + ',transparent),radial-gradient(90px 70px at 60% 100%,' + c.b3 + ',transparent),' + c.bg : (LOOK_PREV[id] || c.bg);
      return '<button class="tcard sty-' + st.id + (q.pal === p[0] ? ' on' : '') + '" data-pal="' + p[0] + '" data-noic><div class="tprev" style="background:' + bgp + '"><div class="pc" style="background:' + (st.id === 'glass' ? 'rgba(255,255,255,.16)' : c.paper) + ';color:' + c.ink + '">Aa Sa Re Ga</div><span class="pill" style="background:' + c.hot + '">START</span></div><div class="tname">' + esc(p[1]) + '</div></button>';
    }).join('');
  };
  el.innerHTML =
    '<section class="box"><h2>THEMES &amp; FONTS</h2><p class="mut">Two choices: a <b>STYLE</b> (how things are shaped) and a <b>COLOUR</b> (any colour works with any style). Applies instantly and is remembered on this device.</p>' +
    '<h3>1 \u00B7 STYLE</h3><div class="stychips">' + STYLES.map(s => '<button class="stychip" data-sty="' + s.id + '" data-noic><b>' + esc(s.name) + '</b><small>' + esc(s.desc) + '</small></button>').join('') + '</div>' +
    '<div class="throw"><label class="fld">MODE<select class="thMode"></select></label><span class="mut" id="lkModeNote"></span></div>' +
    '<h3>2 \u00B7 COLOUR</h3><div class="tgal" id="lkTh">' + gallery() + '</div></section>' +
    '<section class="box"><h3>FONTS</h3><div class="ctl">' +
    '<label>HEADINGS<select id="lkHead">' + opt(FONTS, L.head) + '</select></label>' +
    '<label>TEXT<select id="lkBody">' + opt(FONTS, L.body) + '</select></label></div>' +
    '<div class="lkprev" id="lkPrev"><h3>Sa Re Ga Ma Pa Dha Ni Sa\u2019</h3><p>Riyaz roz karo, thoda hi sahi. Slow start, steady pitch, relaxed throat. \u0938\u093E \u0930\u0947 \u0917 \u092E \u092A \u0927 \u0928\u093F \u0938\u093E</p></div>' +
    '<p class="mut">Some fonts load from Google Fonts, so they need internet the first time. Without it the app falls back to a similar system font.</p></section>' +
    '<section class="box"><h3>SOUND</h3><div class="ctl">' +
    '<label>UI SOUNDS<select id="sfMode"><option value="soft">Subtle (taps + chimes)</option><option value="full">Full (adds swooshes)</option><option value="off">Off</option></select></label>' +
    '<label class="volrow"><span class="vt">VOLUME</span><input type="range" id="sfVol" min="0" max="1" step="0.01"></label>' +
    '<label>SOUND PACK<select id="sfPack"><option value="auto">Auto (follows style)</option>' + Object.keys(SFX.packs).map(k => '<option value="' + k + '">' + SFX.packs[k] + '</option>').join('') + '</select></label></div>' +
    '<div class="row"><button class="btn" id="sfTest" data-noic>TEST TAP</button><button class="btn hot" id="sfTest2" data-noic>TEST SUCCESS</button></div>' +
    '<p class="mut">Sounds are synthesised on your device (free, offline). Taps get quieter while tanpura or metronome plays.</p></section>' +
    '<section class="box"><h3>TEXT SIZE &amp; MOTION</h3><div class="ctl">' +
    '<label>TEXT SIZE (page content)<select id="lkSize">' + opt(LOOK_SIZES, L.size, x => x[1] + ' \u00B7 ' + Math.round(x[0] * 100) + '%') + '</select></label>' +
    '<label>MOTION<select id="lkMot">' + opt(LOOK_MOTION, L.motion) + '</select></label></div>' +
    '<p class="mut">Motion = page fade-in, button feel, and the slow drifting wallpaper in LIQUID GLASS. Turn it off if it distracts you or drains battery.</p>' +
    '<div class="row"><button class="btn danger" id="lkReset" data-noic>RESET FONTS, SIZE &amp; MOTION</button></div></section>';
  const prev = () => { const p = $('#lkPrev', el), h = lookFont(L.head), b = lookFont(L.body); p.querySelector('h3').style.fontFamily = h[2] || ''; p.querySelector('p').style.fontFamily = b[2] || ''; };
  const set = () => { save(); applyLook(); prev(); };
  themeBind(el); themeSync();
  const note = () => { const n = $('#lkModeNote', el); if (n) n.textContent = styleOf(parseTheme(S.cfg.theme).style).dark === 'both' ? '' : 'This style has one fixed mode.'; };
  note();
  el.querySelector('.stychips').onclick = e => { const b = e.target.closest('[data-sty]'); if (!b) return; setTheme(b.dataset.sty, parseTheme(S.cfg.theme).pal, S.cfg.mode); $('#lkTh', el).innerHTML = gallery(); note(); themeSync(); };
  $('#lkTh', el).onclick = e => { const b = e.target.closest('[data-pal]'); if (!b) return; setTheme(parseTheme(S.cfg.theme).style, b.dataset.pal, S.cfg.mode); themeSync(); };
  el.querySelector('.thMode').addEventListener('change', () => { $('#lkTh', el).innerHTML = gallery(); themeSync(); });
  $('#lkHead', el).onchange = e => { L.head = e.target.value; set(); };
  $('#lkBody', el).onchange = e => { L.body = e.target.value; set(); };
  $('#lkSize', el).onchange = e => { L.size = +e.target.value; set(); };
  const SF = () => (S.cfg.sfx = Object.assign({ mode: 'soft', vol: 0.55, pack: 'auto' }, S.cfg.sfx || {}));
  $('#sfMode', el).value = SF().mode; $('#sfVol', el).value = SF().vol; $('#sfPack', el).value = SF().pack;
  $('#sfMode', el).onchange = e => { SF().mode = e.target.value; save(); SFX.play('on'); };
  $('#sfVol', el).onchange = e => { SF().vol = +e.target.value; save(); SFX.play('tap'); };
  $('#sfPack', el).onchange = e => { SF().pack = e.target.value; save(); SFX.play('hot'); };
  $('#sfTest', el).onclick = () => SFX.play('tap');
  $('#sfTest2', el).onclick = () => SFX.play('success');
  $('#lkMot', el).onchange = e => { L.motion = e.target.value; set(); };
  $('#lkReset', el).onclick = () => { S.cfg.look = lookDef(); save(); applyLook(); setTab('look', false); toast('Fonts, size and motion reset.'); };
  prev();
};
