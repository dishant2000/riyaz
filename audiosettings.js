'use strict';
/* ============ SETTINGS: sub-menu (tabs) + AUDIO section (mic, output, MIDI, noise clean-up) ============ */
(function () {
  const base = PAGES.settings;
  const GROUPS = [['look', 'LOOK'], ['audio', 'AUDIO'], ['tracks', 'TRACKS'], ['data', 'DATA'], ['reset', 'RESET'], ['about', 'ABOUT']];
  const GIC = { look: 'eye', audio: 'mic', tracks: 'tracks', data: 'data', reset: 'wipe', about: 'help' };
  const groupOf = t => /^APPEARANCE/.test(t) ? 'look' : /^(MIDI KEYBOARD|MIC INPUT|SPEAKER|OUTPUT)/.test(t) ? 'audio' : /^BACKING TRACKS/.test(t) ? 'tracks' : /^(RESTORE|RESET|CLEAR YOUR DATA)/.test(t) ? 'reset' : /^(CREDITS|APP VERSION)/.test(t) ? 'about' : 'data';
  const NS = [['0', 'OFF (raw mic)'], ['1', 'LIGHT (cuts rumble and hiss)'], ['2', 'STRONG (light + ignores quiet background)']];

  PAGES.settings = el => {
    const clean = base(el);
    const hero = el.querySelector('.hero') || [...el.children].find(c => c.classList.contains('box') && c.querySelector('h2'));
    const audio = '<section class="box" id="auBox"><h3>MIC INPUT</h3>' +
      '<p class="mut">Used by the Stable Note meter, Ear training and the recorder. Headphones keep the tanpura out of the mic.</p>' +
      '<label class="fld">MICROPHONE<select id="auIn"></select></label>' +
      '<div class="row"><button class="btn sm" id="auNames" data-noic>SHOW DEVICE NAMES</button></div>' +
      '<label class="fld">NOISE CLEAN-UP<select id="auNs">' + NS.map(n => '<option value="' + n[0] + '">' + n[1] + '</option>').join('') + '</select></label>' +
      '<p class="mut" id="auNsHint"></p>' +
      '<div class="row"><button class="btn hot" id="auTest" data-noic>▶ TEST MIC</button><button class="btn" id="auCal" data-noic>MEASURE ROOM NOISE</button></div>' +
      '<div class="au-meter" id="auMeter" aria-hidden="true"><i id="auBar"></i><b id="auGate"></b></div><div class="info" id="auMsg">Press TEST MIC and sing a note.</div></section>' +
      '<section class="box" id="auOutBox"><h3>OUTPUT</h3>' +
      '<label class="fld">PLAY APP SOUND THROUGH<select id="auOut"></select></label>' +
      '<p class="mut" id="auOutHint"></p>' +
      '<div class="row"><button class="btn" id="auSpk" data-noic>▶ TEST SOUND</button></div></section>';
    const tks = '<section class="box" id="tkSetBox"><h3>BACKING TRACKS</h3>' +
      '<p class="mut">Your saved YouTube tracks. Search, sort, edit the name or the link, play or remove.</p>' +
      '<div class="tkt-add"><input type="text" id="tkSUrl" placeholder="Paste a YouTube link" inputmode="url" autocomplete="off" aria-label="YouTube link"><input type="text" id="tkSName" placeholder="Name (optional, filled from the link)" autocomplete="off" aria-label="Track name"><button class="btn hot" id="tkSAdd" data-noic>+ ADD TRACK</button></div>' +
      '<div class="tkt-bar"><input type="search" id="tkQ" placeholder="Search tracks..." autocomplete="off"><select id="tkFilt" aria-label="Filter"><option value="all">All tracks</option><option value="new">Added last 7 days</option><option value="cur">Now playing</option></select><select id="tkSort" aria-label="Sort"><option value="added">Order added</option><option value="az">Name A-Z</option><option value="za">Name Z-A</option><option value="new">Newest first</option></select></div>' +
      '<div class="tkt-wrap"><table class="tk-tbl"><thead><tr><th class="n">#</th><th>TRACK</th><th class="a">ACTIONS</th></tr></thead><tbody id="tkTb"></tbody></table></div>' +
      '<div class="tk-pager" id="tkTPg"></div>' +
      '<div class="tkt-set"><label class="fld">ROWS PER PAGE (this table)<select id="tkRows"><option>5</option><option>10</option><option>20</option><option>50</option></select></label>' +
      '<label class="fld">TRACKS PER PAGE (TRACKS panel)<select id="tkPer"><option>4</option><option>6</option><option>8</option><option>12</option><option>20</option></select></label></div></section>';
    const midi = el.querySelector('#midiBox');
    (midi || el.lastElementChild).insertAdjacentHTML(midi ? 'beforebegin' : 'afterend', audio + tks);
    const boxes = [...el.children].filter(c => c.classList.contains('box') && c !== hero);
    boxes.forEach(b => { const hs = [...b.querySelectorAll('h2,h3')].map(h => h.textContent.trim().toUpperCase()); b.dataset.grp = b.id === 'tkSetBox' ? 'tracks' : b.id === 'auBox' || b.id === 'auOutBox' ? 'audio' : (hs.map(groupOf).find(g => g !== 'data') || 'data'); });
    const nav = document.createElement('div'); nav.className = 'setnav'; nav.id = 'setNav';
    nav.innerHTML = GROUPS.map(g => '<button class="chip" data-g="' + g[0] + '" data-noic aria-label="' + g[1] + '">' + ic(GIC[g[0]]) + '<span class="lb">' + g[1] + '</span></button>').join('');
    if (hero) hero.insertAdjacentElement('afterend', nav); else el.insertAdjacentElement('afterbegin', nav);
    let cur = S.cfg.setTab && GROUPS.some(g => g[0] === S.cfg.setTab) ? S.cfg.setTab : 'look';
    const show = g => { cur = g; S.cfg.setTab = g; save(); nav.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.g === g)); boxes.forEach(b => { b.hidden = b.dataset.grp !== g; }); };
    nav.onclick = e => { const b = e.target.closest('[data-g]'); if (b) { show(b.dataset.g); window.scrollTo(0, 0); } };
    show(cur);

    /* ---- backing tracks table: search, filter, sort, pagination ---- */
    {
      const Q = el.querySelector('#tkQ'), FL = el.querySelector('#tkFilt'), SO = el.querySelector('#tkSort'), TB = el.querySelector('#tkTb'), PG = el.querySelector('#tkTPg'), RW = el.querySelector('#tkRows'), PP = el.querySelector('#tkPer');
      const opt = (sel, v) => { v = String(v); if (![...sel.options].some(o => o.value === v || o.text === v)) sel.add(new Option(v, v)); sel.value = v; };
      opt(RW, S.cfg.tkRows || 10); opt(PP, Math.max(3, Math.min(50, +S.cfg.tkPer || 6)));
      let page = 0;
      RW.onchange = () => { S.cfg.tkRows = +RW.value; save(); page = 0; draw(); };
      PP.onchange = () => { S.cfg.tkPer = +PP.value; save(); if (window.tkRender) { TK.page = 0; tkRender(); } };
      [Q, FL, SO].forEach(x => { x.oninput = x.onchange = () => { page = 0; draw(); }; });
      const e2 = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      function draw() {
        if (!document.body.contains(TB)) { window.tkSettingsRefresh = null; return; }
        const T = tkT(), q = Q.value.trim().toLowerCase(), wk = Date.now() - 7 * 864e5;
        let rows = T.list.map((t, i) => ({ t: t, i: i })).filter(x => (!q || x.t.title.toLowerCase().includes(q) || x.t.vid.toLowerCase().includes(q)) && (FL.value === 'all' || (FL.value === 'new' ? (x.t.t || 0) >= wk : x.i === T.cur)));
        const so = SO.value; if (so === 'az') rows.sort((a, b) => a.t.title.localeCompare(b.t.title)); else if (so === 'za') rows.sort((a, b) => b.t.title.localeCompare(a.t.title)); else if (so === 'new') rows.sort((a, b) => (b.t.t || 0) - (a.t.t || 0) || b.i - a.i);
        const per = +RW.value || 10, pages = Math.max(1, Math.ceil(rows.length / per)); if (page >= pages) page = pages - 1; if (page < 0) page = 0;
        TB.innerHTML = rows.length ? rows.slice(page * per, page * per + per).map(x => '<tr class="' + (x.i === T.cur ? 'cur' : '') + '"><td class="n">' + (x.i + 1) + '</td><td class="t"><b>' + e2(x.t.title) + '</b><a class="u" href="https://youtu.be/' + e2(x.t.vid) + '" target="_blank" rel="noopener">youtu.be/' + e2(x.t.vid) + '</a></td><td class="a"><button class="btn sm" data-noic data-i="' + x.i + '" title="Play" aria-label="Play">\u25B6</button><button class="btn sm" data-noic data-ren="' + x.i + '" title="Edit name / link" aria-label="Edit">\u270E</button><button class="btn sm danger" data-noic data-del="' + x.i + '" title="Remove" aria-label="Remove">\u2715</button></td></tr>').join('') : '<tr><td colspan="3" class="mut">' + (T.list.length ? 'No tracks match.' : 'No saved tracks yet. Open TRACKS and press + ADD.') + '</td></tr>';
        PG.innerHTML = '<button class="btn sm" data-p="-1" data-noic ' + (page ? '' : 'disabled') + '>\u2039 PREV</button><span>' + (rows.length ? (page * per + 1) + '\u2013' + Math.min(rows.length, page * per + per) + ' of ' + rows.length : '0 tracks') + '</span><button class="btn sm" data-p="1" data-noic ' + (page < pages - 1 ? '' : 'disabled') + '>NEXT \u203A</button>';
      }
      {
        const U = el.querySelector('#tkSUrl'), N = el.querySelector('#tkSName'), B = el.querySelector('#tkSAdd');
        const add = async () => {
          const vid = typeof ytId === 'function' ? ytId(U.value) : null;
          if (!vid) { toast('That does not look like a YouTube link. Paste a youtu.be, watch?v= or shorts link.'); return; }
          const T = tkT(); if (T.list.some(t => t.vid === vid)) { toast('Already saved.'); return; }
          B.disabled = true; let title = N.value.trim(); if (!title && typeof tkTitle === 'function') { try { title = await tkTitle(vid); } catch (x) { title = ''; } }
          T.list.push({ vid: vid, title: title || 'Track ' + (T.list.length + 1), t: Date.now() }); if (T.list.length === 1) T.cur = 0;
          U.value = ''; N.value = ''; B.disabled = false; save(); if (window.tkRender) tkRender(); page = 0; draw(); toast('Track added.');
        };
        B.onclick = add;[U, N].forEach(x => { x.onkeydown = e => { if (e.key === 'Enter') add(); }; });
      }
      PG.onclick = e => { const b = e.target.closest('[data-p]'); if (b && !b.disabled) { page += +b.dataset.p; draw(); } };
      TB.onclick = tkListClick; window.tkSettingsRefresh = draw; draw();
    }

    /* ---- wiring ---- */
    const $$ = s => el.querySelector(s), U = AU();
    const msg = t => { $$('#auMsg').textContent = t; };
    const md = navigator.mediaDevices;
    const lists = async () => {
      let devs = []; try { devs = md && md.enumerateDevices ? await md.enumerateDevices() : []; } catch (e) { /* ignore */ }
      const mk = (kind, sel, none) => { /* none: label for the system-default choice */
        const all = devs.filter(d => d.kind === kind), def = all.find(d => d.deviceId === 'default'), ds = all.filter(d => d.deviceId !== 'default' && d.deviceId !== 'communications'), s = $$(sel); if (!s) return;
        if (def && def.label) none = none + ' (' + def.label.replace(/^Default\s*-\s*/i, '') + ')';
        s.innerHTML = '<option value="">' + none + '</option>' + ds.map((d, i) => '<option value="' + esc(d.deviceId) + '">' + esc(d.label || (kind === 'audioinput' ? 'Microphone ' : 'Speaker ') + (i + 1)) + '</option>').join('');
        const want = kind === 'audioinput' ? U.inDev : U.outDev; s.value = ds.some(d => d.deviceId === want) ? want : ''; if (kind === 'audioinput' && want && !ds.some(d => d.deviceId === want) && ds.length) { const o = document.createElement('option'); o.value = want; o.textContent = 'Saved mic (not connected now)'; s.appendChild(o); s.value = want; }
      };
      mk('audioinput', '#auIn', 'System default'); mk('audiooutput', '#auOut', 'System default');
      const nameless = devs.length && devs.every(d => !d.label); const an = $$('#auNames'); if (an) an.hidden = !nameless;
    };
    $$('#auNames').onclick = async () => { try { const s = await md.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch (e) { msg('Mic permission needed to show names.'); } lists(); };
    if (md && md.addEventListener) { const dc = () => lists(); md.addEventListener('devicechange', dc); const obs = new MutationObserver(() => { if (!document.body.contains(el)) { md.removeEventListener('devicechange', dc); obs.disconnect(); stopTest(); } }); obs.observe(document.body, { childList: true, subtree: true }); }
    lists();
    $$('#auIn').onchange = async e => { U.inDev = e.target.value; save(); const was = testing; if (was) stopTest(); if (Mic.stream) micOff(); if (was) await startTest(); toast('Mic changed'); };
    const hints = ['Raw signal. Best in a quiet room.', 'Recommended. Cuts low rumble and high hiss. Long held notes are never faded out.', 'Also ignores quiet background sounds (fans, traffic) so the meter stays steady. Run MEASURE ROOM NOISE once, in silence.'];
    $$('#auNs').value = String(U.ns); const hint = () => { $$('#auNsHint').textContent = hints[U.ns] || ''; $$('#auGate').style.left = Math.min(100, (Math.max(U.gate || 0, 0.012) / 0.08) * 100) + '%'; $$('#auGate').hidden = U.ns < 2; };
    hint();
    $$('#auNs').onchange = async e => { U.ns = +e.target.value; save(); hint(); const was = testing; if (was) stopTest(); if (Mic.on || Mic.stream) micOff(); if (was) await startTest(); };
    const outOk = !!(window.AudioContext && AudioContext.prototype.setSinkId);
    $$('#auOut').disabled = !outOk; $$('#auOutHint').textContent = outOk ? 'Choose speakers or Bluetooth headphones. YouTube backing tracks follow the system output.' : 'This browser cannot choose an output device. Use the system volume / Bluetooth menu instead (Chrome and Edge on desktop and Android can).';
    $$('#auOut').onchange = e => { U.outDev = e.target.value; save(); if (AC) applySink(); else ac(); setTimeout(() => refTone(0, 1.0), 150); };
    $$('#auSpk').onclick = () => { ac(); refTone(0, 1.4); setTimeout(() => refTone(7, 1.2), 450); };

    /* mic test + room-noise measurement */
    let testing = false, timer = 0, sub = null;
    const stopTest = () => { testing = false; clearInterval(timer); timer = 0; if (sub) { Mic.subs.delete(sub); sub = null; } if (el.isConnected && $$('#auTest')) { $$('#auTest').textContent = '▶ TEST MIC'; } if (!Mic.keep) micOff(); };
    let lastNote = '';
    async function startTest() {
      if (testing) stopTest(); const ok = await micOn(); if (!ok) return false; lists(); testing = true; $$('#auTest').textContent = '■ STOP';
      sub = (st, f) => { lastNote = st == null ? '' : f.toFixed(1) + ' Hz'; };
      Mic.subs.add(sub);
      const using = Mic.label ? ' \u00B7 using ' + Mic.label : ''; timer = setInterval(() => { const l = Math.min(1, Math.sqrt((Mic.level || 0) / 0.08)); $$('#auBar').style.width = (l * 100) + '%'; msg((lastNote ? 'Hearing ' + lastNote : (Mic.level > 0.003 ? 'Sound, no clear pitch' : 'Quiet')) + using); }, 80);
      return true;
    }
    $$('#auTest').onclick = async () => { if (testing) { stopTest(); $$('#auBar').style.width = '0'; msg('Stopped.'); } else await startTest(); };
    $$('#auCal').onclick = async () => {
      if (testing) stopTest(); const ok = await micOn(); if (!ok) return; msg('Stay silent for 3 seconds...'); const v = [];
      const t0 = performance.now(); const iv = setInterval(() => { v.push(Mic.level || 0); $$('#auBar').style.width = Math.min(100, (Mic.level || 0) / 0.08 * 100) + '%'; }, 40);
      await new Promise(r => setTimeout(r, 3000)); clearInterval(iv); micOff(); $$('#auBar').style.width = '0';
      v.sort((a, b) => a - b); const p90 = v[Math.floor(v.length * 0.9)] || 0; U.gate = Math.max(0.003, Math.min(0.02, p90 * 1.8)); save(); hint();
      msg('Room noise level saved' + (U.ns < 2 ? '. Choose STRONG to use it.' : '. Active now.'));
    };
    return clean;
  };
})();
