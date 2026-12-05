'use strict';
/* ============ BACKING TRACKS: saved YouTube links, player in the top bar ============ */
const TK = { p: null, api: false, state: -1, open: false, man: false };
function ytId(u) {
  u = String(u || '').trim();
  const m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/|v\/))([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(u) ? u : null;
}
function tkAPI() {
  return new Promise((res, rej) => {
    if (window.YT && YT.Player) return res();
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { if (prev) prev(); res(); };
    if (!TK.api) { TK.api = true; const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { TK.api = false; rej(new Error('YouTube load nahi hua (internet check karo)')); }; document.head.appendChild(s); }
  });
}
const tkT = () => S.tracks;
/* briefly lower the backing track so a timer chime is heard, then bring it back */
window.tkVol = v => Math.min(100, Math.round(80 * volCurve(v / 100, 0.8)));
window.tkDuck = function (ms) { try { if (!TK.p || TK.state !== 1) return; clearTimeout(TK._dk); TK.p.setVolume(Math.round(tkVol(tkT().vol) * 0.3)); TK._dk = setTimeout(() => { try { TK.p.setVolume(tkVol(tkT().vol)); } catch (e) { /* ignore */ } }, ms); } catch (e) { /* ignore */ } };
const tkPer = () => Math.max(3, Math.min(50, +(S.cfg.tkPer) || 6));
function tkRow(x) {
  const T = tkT();
  return '<li class="' + (x.i === T.cur ? 'cur' : '') + '" style="--i:' + Math.min(x.i % tkPer(), 8) + '"><button class="tl" data-noic data-i="' + x.i + '"><span class="tl-i">' + (x.i === T.cur && TK.state === 1 ? '<span class="eq sm" aria-hidden="true"><i></i><i></i><i></i></span>' : '\u266B') + '</span><span class="tt">' + esc(x.t.title) + '</span></button><button class="x" data-noic data-ren="' + x.i + '" title="rename">\u270E</button><button class="x" data-noic data-del="' + x.i + '" title="remove">\u2715</button></li>';
}
function tkEdit(i) {
  const T = tkT(), it = T.list[i]; if (!it) return;
  return uiForm('Edit track', [{ k: 'title', label: 'NAME', value: it.title }, { k: 'url', label: 'YOUTUBE LINK', value: 'https://youtu.be/' + it.vid, mode: 'url' }]).then(v => {
    if (!v) return;
    const vid = ytId(v.url), title = (v.title || '').trim();
    if (!vid) { toast('Ye YouTube link nahi lag raha. youtu.be, watch?v= ya shorts link paste karo.'); return; }
    if (!title) { toast('Name khali nahi ho sakta'); return; }
    if (T.list.some((x, j) => j !== i && x.vid === vid)) { toast('Ye link doosre track mein pehle se hai'); return; }
    const changed = vid !== it.vid; it.title = title; it.vid = vid; save();
    if (changed && T.cur === i && TK.p) { try { TK.p.cueVideoById(vid); } catch (x) { /* ignore */ } }
    tkRender(); toast('Track update ho gaya');
  });
}
function tkListClick(e) {
  const p = e.target.closest('[data-i]'), d = e.target.closest('[data-del]'), rn = e.target.closest('[data-ren]');
  if (rn) tkEdit(+rn.dataset.ren);
  else if (p) tkPlayIdx(+p.dataset.i, true);
  else if (d) {
    const T = tkT(), i = +d.dataset.del;
    uiAsk('Remove \u201C' + T.list[i].title + '\u201D from your tracks?', { ok: 'REMOVE', danger: 1 }).then(y => { if (!y) return; T.list.splice(i, 1); if (T.cur >= T.list.length) T.cur = Math.max(0, T.list.length - 1); save(); tkRender(); });
  }
}
function tkFit() { /* sit the sheet exactly on top of the mini player, whatever the theme/phone */
  const m = document.getElementById('tkMini'), s = document.getElementById('tkSheet'); if (!m || !s || !m.offsetHeight) return;
  s.style.bottom = Math.max(0, Math.round((parseFloat(getComputedStyle(m).bottom) || 0) + m.offsetHeight - 1)) + 'px';
  s.style.maxHeight = Math.max(220, Math.min(window.innerHeight * 0.8, window.innerHeight - parseFloat(s.style.bottom) - 8)) + 'px';
}
window.addEventListener('resize', () => tkFit());
function tkRender() {
  const T = tkT(), c = T.list[T.cur], box = $('#tracks'); if (!box) return;
  const title = c ? c.title : 'No track yet. Use ADD to save a YouTube link.';
  $('#trTitle').textContent = title; $('#trTitle2').textContent = c ? c.title : 'Backing tracks';
  $('#trLoop').textContent = '↻ ' + ({ off: 'OFF', one: 'ONE', all: 'ALL' }[T.loop] || 'OFF');
  $('#trLoop').classList.toggle('on', T.loop !== 'off');
  const pp = TK.state === 1 ? '\u275A\u275A' : '\u25B6';
  $('#trPlay').textContent = pp; $('#trPlay2').textContent = pp;
  box.classList.toggle('playing', TK.state === 1);
  /* the cover of the current track (YouTube thumbnail) instead of a generic note */
  { const art = $('#tkArt'); if (art) { const u = c ? 'url("https://i.ytimg.com/vi/' + encodeURIComponent(c.vid) + '/mqdefault.jpg")' : ''; if (art.dataset.u !== u) { art.dataset.u = u; art.style.backgroundImage = u; } art.classList.toggle('has', !!c); } }
  $('#trState').textContent = TK.state === 1 ? 'PLAYING' : TK.state === 3 ? 'LOADING' : c ? 'PAUSED' : 'NOTHING SAVED';
  $('#trRate').value = String(T.rate); $('#trVol').value = T.vol; if (window.volSync) volSync();
  $('#trHint').textContent = location.protocol.startsWith('http') ? '' : 'YouTube blocks playback when the app is opened from a file. Double-click serve.bat in the folder (opens localhost:8000) or use the GitHub Pages link.';
  $('#trManage').hidden = !TK.man; $('#trMan').textContent = TK.man ? '\u2715 CLOSE' : '+ ADD';
  const q = ($('#trSearch').value || '').trim().toLowerCase();
  const rows = T.list.map((t, i) => ({ t: t, i: i })).filter(x => !q || x.t.title.toLowerCase().includes(q));
  const per = tkPer(), pages = Math.max(1, Math.ceil(rows.length / per));
  if (TK.page == null || TK.page < 0) TK.page = 0; if (TK.page >= pages) TK.page = pages - 1;
  const shown = rows.slice(TK.page * per, TK.page * per + per);
  $('#trList').innerHTML = rows.length ? shown.map(tkRow).join('') : '<li class="mut">' + (T.list.length ? 'Koi match nahi.' : 'Abhi koi saved track nahi.') + '</li>';
  const pg = $('#trPager'); pg.hidden = pages < 2;
  if (pages > 1) pg.innerHTML = '<button class="btn sm" data-pg="-1" data-noic ' + (TK.page ? '' : 'disabled') + ' aria-label="Previous page">\u2039 PREV</button><span>' + (TK.page + 1) + ' / ' + pages + ' <i>(' + rows.length + ' tracks)</i></span><button class="btn sm" data-pg="1" data-noic ' + (TK.page < pages - 1 ? '' : 'disabled') + ' aria-label="Next page">NEXT \u203A</button>';
  if (window.tkSettingsRefresh) tkSettingsRefresh();
  const has = (T.list.length > 0 && !TK.dismissed) || TK.open;
  box.classList.toggle('open', !!TK.open); box.classList.toggle('has', has); document.body.classList.toggle('has-mini', has);
  $('#trkBtn').classList.toggle('on', !!TK.open);
  requestAnimationFrame(tkFit);
}
async function tkPlayIdx(i, user) {
  const T = tkT(); if (!T.list.length) return; TK.dismissed = false;
  T.cur = ((i % T.list.length) + T.list.length) % T.list.length; if (!($('#trSearch').value || '').trim()) TK.page = Math.floor(T.cur / tkPer()); save(); tkRender();
  if (TK.ab) { TK.ab.a = TK.ab.b = null; const e = $('#trABt'); if (e) e.textContent = ''; $('#trA').classList.remove('on'); $('#trB').classList.remove('on'); }
  if (!location.protocol.startsWith('http')) { toast('Tracks sirf online link (https) pe bajte hain'); return; }
  try { await tkAPI(); } catch (e) { toast(e.message); return; }
  const vid = T.list[T.cur].vid;
  if (!TK.p) {
    TK.p = new YT.Player('ytp', {
      width: '160', height: '90', videoId: vid,
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, origin: location.origin },
      events: {
        onReady: e => { e.target.setVolume(tkVol(T.vol)); try { e.target.setPlaybackRate(T.rate); } catch (x) { /* ignore */ } if (user) e.target.playVideo(); },
        onStateChange: tkState,
        onError: e => toast('YouTube error ' + e.data + '. Is video ka embed allowed nahi ho sakta. Koi aur link try karo.')
      }
    });
  } else { TK.p.loadVideoById(vid); }
}
function tkState(e) {
  TK.state = e.data;
  if (e.data === 1) { try { TK.p.setPlaybackRate(tkT().rate); } catch (x) { /* ignore */ } }
  if (e.data === 0) {
    const T = tkT();
    if (T.loop === 'one') { TK.p.seekTo(0); TK.p.playVideo(); }
    else if (T.loop === 'all') tkPlayIdx(T.cur + 1, true);
  }
  tkRender();
}
function tkToggle() {
  const p = TK.p; TK.dismissed = false;
  if (!p) { tkPlayIdx(tkT().cur, true); return; }
  if (TK.state === 1) p.pauseVideo(); else p.playVideo();
}
const TK_TITLES = {};
async function tkTitle(vid) {
  if (TK_TITLES[vid]) return TK_TITLES[vid];
  const u = encodeURIComponent('https://www.youtube.com/watch?v=' + vid);
  const tries = [
    ['https://www.youtube.com/oembed?format=json&url=', j => j.title],
    ['https://noembed.com/embed?url=', j => j.title],
    ['https://yt.lemnoslife.com/noKey/videos?part=snippet&id=' + vid + '&x=', j => j.items && j.items[0] && j.items[0].snippet && j.items[0].snippet.title],
    ['https://api.allorigins.win/raw?url=' + encodeURIComponent('https://www.youtube.com/oembed?format=json&url=') , j => j.title]
  ];
  for (const t of tries) {
    try {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(t[0] + u, { signal: ctl.signal }); clearTimeout(to);
      if (r.ok) { const j = await r.json(); const ti = j && t[1](j); if (ti) { TK_TITLES[vid] = ti; return ti; } }
    } catch (e) { /* try next */ }
  }
  // last resort: ask the YouTube player itself (no CORS involved)
  try {
    await tkAPI();
    const ti = await new Promise(res => {
      const box = document.createElement('div'); box.style.cssText = 'position:fixed;left:-9999px;width:200px;height:120px'; const inner = document.createElement('div'); box.appendChild(inner); document.body.appendChild(box);
      let p, done = false; const fin = v => { if (done) return; done = true; try { p.destroy(); } catch (e) { /* ignore */ } box.remove(); res(v || ''); };
      const to = setTimeout(() => fin(''), 8000);
      p = new YT.Player(inner, { videoId: vid, playerVars: { controls: 0 }, events: {
        onReady: () => { let n = 0; const iv = setInterval(() => { const d = p.getVideoData && p.getVideoData(); if (d && d.title) { clearInterval(iv); clearTimeout(to); fin(d.title); } else if (++n > 30) { clearInterval(iv); fin(''); } }, 250); },
        onError: () => { clearTimeout(to); fin(''); } } });
    });
    if (ti) { TK_TITLES[vid] = ti; return ti; }
  } catch (e) { /* ignore */ }
  return '';
}
let tkTyped = false, tkLastVid = null;
const TK_PH = 'Name (auto-filled from the link, editable)';
async function tkPrefill() {
  const url = $('#trUrl'), nm = $('#trName'), vid = ytId(url.value);
  if (!vid) { if (!url.value.trim()) { nm.value = ''; tkTyped = false; tkLastVid = null; nm.placeholder = TK_PH; } return; }
  if (vid === tkLastVid) return;
  tkLastVid = vid; tkTyped = false; nm.value = ''; nm.placeholder = 'Fetching title...';
  const title = await tkTitle(vid);
  if (tkLastVid !== vid) return;
  if (title && !tkTyped) nm.value = title;
  if (!title) tkLastVid = null; // allow retry on next paste/edit
  nm.placeholder = title ? 'Name (editable)' : 'Title nahi mila (net/adblock?). Apna naam likh do ya link dobara paste karo.';
}
async function tkAdd() {
  const url = $('#trUrl'), nm = $('#trName'), vid = ytId(url.value);
  if (!vid) { toast('Ye YouTube link nahi lag raha. youtu.be, watch?v= ya shorts link paste karo.'); return; }
  const T = tkT();
  if (T.list.some(t => t.vid === vid)) { toast('Ye track pehle se saved hai'); return; }
  let title = nm.value.trim();
  if (!title) title = await tkTitle(vid);
  T.list.push({ vid: vid, title: title || 'Track ' + (T.list.length + 1), t: Date.now() });
  if (T.list.length === 1) T.cur = 0;
  url.value = ''; nm.value = ''; tkTyped = false; tkLastVid = null; nm.placeholder = TK_PH; save(); tkRender(); toast('Track save ho gaya');
}
function initTracks() {
  const box = $('#tracks');
  box.innerHTML =
    '<div class="tk-scrim" id="tkScrim"></div>' +
    '<div class="tk-sheet" id="tkSheet"><div class="tk-grab"></div><div class="tk-head"><b>BACKING TRACKS</b><span class="tk-hd-r"><button class="btn sm" id="tkStop" aria-label="Stop and hide player" data-noic title="Stop playback and hide the player">\u25A0 STOP &amp; HIDE</button><button class="btn sm" id="tkClose" aria-label="Close" data-noic>\u25BE</button></span></div><div class="tk-body">' +
    '<div class="tr-main"><div class="ytbox"><div id="ytp"></div></div><div class="tr-side">' +
    '<div class="tr-now"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span id="trState">PAUSED</span></div>' +
    '<b id="trTitle" class="tr-title"></b>' +
    '<div class="tr-seek"><span id="trCur">0:00</span><input id="trPos" type="range" min="0" max="1000" value="0" title="Seek"><span id="trDur">0:00</span></div>' +
    '<div class="tr-transport"><button class="btn sm" id="trBack" title="Back 10 sec" data-noic>\u221210</button><button class="btn sm" id="trPrev" title="Previous" data-noic>\u23EE</button><button class="btn hot" id="trPlay" title="Play / Pause" data-noic>\u25B6</button><button class="btn sm" id="trNext" title="Next" data-noic>\u23ED</button><button class="btn sm" id="trFwd" title="Forward 10 sec" data-noic>+10</button></div>' +
    '<div class="tr-chips"><button class="btn sm" id="trLoop" title="Loop: OFF / ONE (this video) / ALL (whole list)" data-noic>\u21BB OFF</button>' +
    '<select id="trRate" title="Speed"><option value="0.5">0.5x</option><option value="0.75">0.75x</option><option value="1">1x</option><option value="1.25">1.25x</option></select>' +
    '<button class="btn sm" id="trA" title="Set loop start here" data-noic>A</button><button class="btn sm" id="trB" title="Set loop end here (A-B repeat)" data-noic>B</button><button class="btn sm" id="trAB" title="Clear A-B" data-noic>A-B \u2715</button>' +
    '<button class="btn sm" id="trBig" title="Bigger / smaller video" data-noic>\u2922 VIDEO</button>' +
    '<label class="tr-vol" title="Volume">VOL <input id="trVol" type="range" min="0" max="100"></label></div>' +
    '<div id="trABt" class="mut tr-abt"></div><div class="mut" id="trHint"></div></div></div>' +
    '<div class="tk-lib"><div class="tk-libhead"><input id="trSearch" type="search" placeholder="Search saved tracks..." autocomplete="off"><button class="btn sm hot" id="trMan" data-noic>+ ADD</button></div>' +
    '<div id="trManage" class="tr-manage" hidden><div class="form"><input id="trUrl" placeholder="Paste a YouTube link" inputmode="url"><input id="trName" placeholder="Name (auto-filled from the link, editable)"><button class="btn hot" id="trAdd">ADD</button></div></div>' +
    '<ul id="trList" class="tr-list"></ul><div id="trPager" class="tk-pager" hidden></div></div></div></div>' +
    '<div class="tk-mini" id="tkMini"><i class="tk-prog"><b id="tkProg"></b></i><button class="tk-open" id="tkOpen" data-noic aria-label="Open tracks"><span class="tk-art" id="tkArt"><span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span></span><span id="trTitle2" class="tk-t"></span></button>' +
    '<button class="btn sm" id="trPrev2" aria-label="Previous" data-noic>\u23EE</button><button class="btn hot sm" id="trPlay2" aria-label="Play / Pause" data-noic>\u25B6</button><button class="btn sm" id="trNext2" aria-label="Next" data-noic>\u23ED</button><button class="btn sm tk-x" id="trHide" aria-label="Stop and hide player" title="Stop and hide" data-noic>\u2715</button></div>';
  const setOpen = o => { if (o) TK.dismissed = false; TK.open = o; if (o && !tkT().list.length) TK.man = true; if (o && !($('#trSearch').value || '').trim()) TK.page = Math.floor(tkT().cur / tkPer()); if (o) { box.classList.add('fresh'); clearTimeout(TK.ft); TK.ft = setTimeout(() => box.classList.remove('fresh'), 900); } tkRender(); };
  $('#tkScrim').onclick = () => setOpen(false);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && TK.open) setOpen(false); });
  $('#trkBtn').onclick = () => setOpen(!TK.open);
  $('#tkOpen').onclick = () => setOpen(!TK.open);
  $('#tkClose').onclick = () => setOpen(false);
  const hideAll = () => { try { if (TK.p && TK.state === 1) TK.p.pauseVideo(); } catch (x) { /* ignore */ } TK.dismissed = true; TK.open = false; tkRender(); toast('Player hidden. Open it again from TRACKS.'); };
  $('#trHide').onclick = hideAll; $('#tkStop').onclick = hideAll;
  $('#trPlay2').onclick = () => tkToggle();
  $('#trNext2').onclick = () => tkPlayIdx(tkT().cur + 1, true);
  $('#trPrev2').onclick = () => tkPlayIdx(tkT().cur - 1, true);
  $('#trSearch').oninput = () => { TK.page = 0; tkRender(); };
  const fmt = s => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let dragging = false;
  const pos = $('#trPos');
  pos.oninput = () => { dragging = true; try { const d = TK.p.getDuration(); $('#trCur').textContent = fmt(pos.value / 1000 * d); } catch (x) { /* ignore */ } };
  pos.onchange = () => { try { const d = TK.p.getDuration(); TK.p.seekTo(pos.value / 1000 * d, true); } catch (x) { /* ignore */ } dragging = false; };
  const jump = dt => { try { TK.p.seekTo(Math.max(0, TK.p.getCurrentTime() + dt), true); } catch (x) { /* ignore */ } };
  $('#trBack').onclick = () => jump(-10); $('#trFwd').onclick = () => jump(10);
  const ab = TK.ab = { a: null, b: null };
  const abTxt = () => { $('#trABt').textContent = ab.a != null ? 'A ' + fmt(ab.a) + (ab.b != null ? ' → B ' + fmt(ab.b) + ' (repeat)' : '') : ''; $('#trA').classList.toggle('on', ab.a != null); $('#trB').classList.toggle('on', ab.b != null); };
  $('#trA').onclick = () => { try { ab.a = TK.p.getCurrentTime(); if (ab.b != null && ab.b <= ab.a) ab.b = null; abTxt(); } catch (x) { /* ignore */ } };
  $('#trB').onclick = () => { try { const t = TK.p.getCurrentTime(); if (ab.a == null) ab.a = 0; if (t > ab.a + 1) { ab.b = t; abTxt(); } } catch (x) { /* ignore */ } };
  $('#trAB').onclick = () => { ab.a = ab.b = null; abTxt(); };
  const bigApply = () => { box.classList.toggle('big', !!tkT().big); };
  $('#trBig').onclick = () => { tkT().big = !tkT().big; save(); bigApply(); };
  bigApply();
  setInterval(() => {
    if (!TK.p || !TK.p.getCurrentTime) return;
    try {
      const t = TK.p.getCurrentTime(), d = TK.p.getDuration();
      if (ab.a != null && ab.b != null && TK.state === 1 && t >= ab.b) { TK.p.seekTo(ab.a, true); return; }
      if (d) $('#tkProg').style.width = (t / d * 100) + '%';
      if (!dragging && d) { pos.value = Math.round(t / d * 1000); $('#trCur').textContent = fmt(t); }
      $('#trDur').textContent = fmt(d);
    } catch (x) { /* ignore */ }
  }, 400);
  $('#trPlay').onclick = tkToggle;
  $('#trNext').onclick = () => tkPlayIdx(tkT().cur + 1, true);
  $('#trPrev').onclick = () => tkPlayIdx(tkT().cur - 1, true);
  $('#trLoop').onclick = () => { const T = tkT(); T.loop = { off: 'one', one: 'all', all: 'off' }[T.loop] || 'one'; save(); tkRender(); };
  $('#trRate').onchange = e => { const T = tkT(); T.rate = +e.target.value; save(); try { if (TK.p) TK.p.setPlaybackRate(T.rate); } catch (x) { /* ignore */ } };
  $('#trVol').oninput = e => { const T = tkT(); T.vol = +e.target.value; save(); try { if (TK.p) TK.p.setVolume(tkVol(T.vol)); } catch (x) { /* ignore */ } };
  $('#trMan').onclick = () => { TK.man = !TK.man; tkRender(); };
  $('#trAdd').onclick = tkAdd;
  $('#trUrl').onkeydown = e => { if (e.key === 'Enter') tkAdd(); };
  $('#trUrl').oninput = tkPrefill;
  $('#trUrl').onpaste = () => setTimeout(tkPrefill, 0);
  $('#trUrl').onchange = tkPrefill;
  $('#trName').oninput = () => { tkTyped = true; };
  $('#trName').onkeydown = e => { if (e.key === 'Enter') tkAdd(); };
  $('#trList').onclick = tkListClick;
  $('#trPager').onclick = e => { const b = e.target.closest('[data-pg]'); if (b && !b.disabled) { TK.page += +b.dataset.pg; tkRender(); } };
  /* swipe down on the handle / header closes the sheet (phone) */
  (function () {
    const sh = $('#tkSheet'); let y0 = null, dy = 0;
    const zone = e => e.target.closest('.tk-grab,.tk-head') && !e.target.closest('button');
    sh.addEventListener('touchstart', e => { if (zone(e)) { y0 = e.touches[0].clientY; dy = 0; sh.style.transition = 'none'; sh.classList.add('pull'); } }, { passive: true });
    sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = 'translateY(' + dy + 'px)'; }, { passive: true });
    const end = () => { if (y0 == null) return; const close = dy > 70; y0 = null; sh.classList.remove('pull'); sh.style.transition = ''; sh.style.transform = ''; if (close) setOpen(false); };
    sh.addEventListener('touchend', end); sh.addEventListener('touchcancel', end);
  })();
  tkRender();
}
initTracks();
