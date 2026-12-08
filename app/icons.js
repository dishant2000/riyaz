/* Icons: one consistent stroke set used everywhere (tabs, dock, buttons, headings) */
const ICONS = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  breath: '<path d="M3 8h10a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h6"/>',
  stable: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  sovt: '<path d="M12 3s6 6.2 6 10.5A6 6 0 0 1 6 13.5C6 9.2 12 3 12 3z"/>',
  alankar: '<path d="M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4"/><path d="M18 4l3 3-3 3M18 14l3 3-3 3"/>',
  ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-3 4-3 7a2.5 2.5 0 0 1-5 0"/><path d="M10 9a2 2 0 0 1 4 0"/>',
  song: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  guide: '<path d="M2 5h6a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2z"/><path d="M22 5h-6a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h7z"/>',
  tips: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  notes: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  learn: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
  data: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9.5a4.2 4.2 0 0 1-.5 8.5z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1"/>',
  drone: '<path d="M2 12c2-6 4-6 6 0s4 6 6 0 4-6 6 0"/>',
  metro: '<path d="M8 21h8l-2.5-16h-3z"/><path d="M12 14l5-8"/>',
  tracks: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1"/><rect x="17" y="14" width="4" height="6" rx="1"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  loop: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sync: '<path d="M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  down: '<path d="M12 5v14M5 12l7 7 7-7"/>',
  next: '<path d="M5 4l10 8-10 8zM19 5v14"/>',
  prev: '<path d="M19 4L9 12l10 8zM5 5v14"/>',
  download: '<path d="M12 4v11M7 11l5 5 5-5M4 20h16"/>',
  upload: '<path d="M12 16V5M7 9l5-5 5 5M4 20h16"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
  glide: '<path d="M3 18c6 0 6-12 18-12"/>',
  google: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  focus: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  wipe: '<path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  rec: '<circle cx="12" cy="12" r="6"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>',
  heart: '<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'
};
function ic(n, extra) {
  const p = ICONS[n]; if (!p) return '';
  return '<svg class="ic' + (extra ? ' ' + extra : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
}
/* text -> icon rules for buttons / headings that are built in many places.
   Matching is on the visible label (upper-cased); first rule wins. */
const IC_RULES = [
  [/^(TANPURA)/, 'drone'], [/^METRO/, 'metro'], [/TRACKS/, 'tracks'], [/AUDIO/, 'settings'],
  [/MARK DONE|^DONE/, 'check'], [/START RIYAZ|^START\b|TIMER/, 'play'], [/NEXT NOTE|^NEXT$/, 'next'],
  [/^PLAY|^▶$|^REPEAT/, 'play'], [/^STOP$|SILENCE|^PAUSE/, 'stop'], [/START MIC|MIC\b/, 'mic'],
  [/RANDOM|GENERATE/, 'dice'], [/SURPRISE/, 'bolt'], [/GLIDE/, 'glide'], [/^REF\b|^♪/, 'song'],
  [/^↻|LOOP/, 'loop'], [/SAVE|^☆/, 'star'], [/SYNC NOW/, 'sync'], [/UPLOAD/, 'upload'], [/DOWNLOAD|EXPORT/, 'download'],
  [/CONNECT GOOGLE/, 'google'], [/DISCONNECT|RESET|WIPE|DELETE/, 'wipe'],
  [/^FIT TO|LIGHT DAY/, 'timer'], [/^\+/, 'plus'], [/^−$|^-$/, 'minus'], [/^✕$|^×$/, 'x'], [/^▲$/, 'up'], [/^▼$/, 'down'],
  [/^❚❚$/, 'pause'], [/^⏭$/, 'next'], [/^⏮$/, 'prev'], [/^○$/, 'check'], [/^✎$/, 'edit'], [/^ADD\b/, 'plus'],
  [/FIND THE SUR|FAST PHRASE|RESOLVE DRILL|SING THE SUR/, 'ear']
];
const IC_HEAD = [
  [/^TODAY\u2019S RIYAZ|^TODAY/, 'today'], [/BREATH|PRANAYAMA/, 'breath'], [/STABLE|HOLD YOUR/, 'stable'], [/SOVT/, 'sovt'],
  [/ALANKAR/, 'alankar'], [/EAR TRAINING/, 'ear'], [/SONG|SWARAMALA/, 'song'], [/^NOTES|NOTES LOG|LEKHA/, 'notes'],
  [/TIPS|SOURCES/, 'tips'], [/KEEP IN MIND/, 'tips'], [/THEMES|FONTS/, 'look'], [/^SETTINGS|DATA &|GOOGLE DRIVE|CREDITS|CLEAR|APPEARANCE|CUSTOMI/, 'settings'], [/GUIDE|HABIT|ROZ KA|PEHLA HAFTA|HAR TAB|PHONE ME|ATAK/, 'guide'],
  [/ROUTINE/, 'timer'], [/EXERCISES/, 'list'], [/STATUS|PICHLE 5/, 'flag'], [/AUDIO BAR/, 'settings'], [/MUSIC THEORY|LEARN/, 'learn']
];
function icDecorate(root) {
  (root || document).querySelectorAll('button,.btn,h2,h3,summary').forEach(el => {
    if (el.dataset.noic !== undefined) return;
    const f = el.firstElementChild; if (f && f.classList && f.classList.contains('ic')) return;
    if (el.closest('[data-noic]')) return;
    let raw = (el.textContent || '').trim(); if (!raw) return;
    const solo = /^(?:❚❚|[▶⏭⏮✕▲▼○✎+−×-])$/u.test(raw);
    const label = (solo ? raw : raw.replace(/^[▶■♫⚙⚡🎲🎤⬆⬇⇅]\s*/u, '').replace(/\s*[▶■]$/u, '')).toUpperCase();
    const rules = /^H[23]$|^SUMMARY$/.test(el.tagName) ? IC_HEAD : IC_RULES;
    let name = null;
    if (el.id === 'droneBtn') name = 'drone'; else if (el.id === 'metBtn') name = 'metro'; else if (el.id === 'trkBtn') name = 'tracks'; else if (el.id === 'dockTog') name = 'settings';
    else for (const r of rules) { if (r[0].test(label)) { name = r[1]; break; } }
    if (!name || !ICONS[name]) return;
    // drop a leading/trailing decorative glyph that the icon replaces
    const nodes = [...el.childNodes].filter(n => n.nodeType === 3);
    if (nodes.length) {
      const a = nodes[0], b = nodes[nodes.length - 1];
      a.textContent = a.textContent.replace(/^\s*(?:❚❚|[▶■♫⚙⚡🎲🎤⬆⬇⇅↻☆♪~⏭⏮✕▲▼○✎+−×❚])\s*/u, '');
      b.textContent = b.textContent.replace(/\s*(?:[▶■]|❚❚)\s*$/u, '');
    }
    const only = !(el.textContent || '').trim();
    const w = document.createElement('span'); w.innerHTML = ic(name, only ? 'solo' : '');
    el.insertBefore(w.firstChild, el.firstChild);
    el.classList.add('has-ic');
    if (only && !el.getAttribute('aria-label')) el.setAttribute('aria-label', raw);
    if (nodes.length && (el.textContent || '').trim()) { /* wrap label so it can be hidden on phones */
      nodes.forEach(n => { if (n.textContent.trim()) { const s = document.createElement('span'); s.className = 'lb'; n.replaceWith(s); s.textContent = n.textContent; } });
    }
  });
}
(function () {
  let q = 0; const run = () => { q = 0; try { icDecorate(document.body); if (typeof infoDecorate === 'function') infoDecorate(document.body); } catch (e) { /* ignore */ } };
  const obs = new MutationObserver(() => { if (!q) q = requestAnimationFrame(run); });
  const start = () => { run(); obs.observe(document.body, { childList: true, subtree: true, characterData: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
