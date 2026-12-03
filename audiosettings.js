'use strict';
/* ============ SETTINGS: sub-menu (tabs) + AUDIO section (mic, output, MIDI, noise clean-up) ============ */
(function () {
  const base = PAGES.settings;
  const GROUPS = [['look', 'LOOK'], ['audio', 'AUDIO'], ['data', 'DATA & SYNC'], ['reset', 'RESET'], ['about', 'ABOUT']];
  const groupOf = t => /^APPEARANCE/.test(t) ? 'look' : /^(MIDI KEYBOARD|MIC INPUT|SPEAKER|OUTPUT|BACKING TRACKS)/.test(t) ? 'audio' : /^(RESTORE|CLEAR YOUR DATA)/.test(t) ? 'reset' : /^(CREDITS|APP VERSION)/.test(t) ? 'about' : 'data';
  const NS = [['0', 'OFF (raw mic)'], ['1', 'LIGHT (browser noise reduction + rumble filter)'], ['2', 'STRONG (light + noise gate for pitch)']];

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
      '<p class="mut">The TRACKS panel shows your saved tracks a page at a time. Choose how many per page, and see the whole list here.</p>' +
      '<label class="fld">TRACKS PER PAGE<select id="tkPer"><option>4</option><option>6</option><option>8</option><option>12</option><option>20</option></select></label>' +
      '<div class="mut" id="tkCount"></div><ul class="tr-list tk-all" id="tkAll"></ul></section>';
    const midi = el.querySelector('#midiBox');
    (midi || el.lastElementChild).insertAdjacentHTML(midi ? 'beforebegin' : 'afterend', audio + tks);
    const boxes = [...el.children].filter(c => c.classList.contains('box') && c !== hero);
    boxes.forEach(b => { const hs = [...b.querySelectorAll('h2,h3')].map(h => h.textContent.trim().toUpperCase()); b.dataset.grp = b.id === 'auBox' || b.id === 'auOutBox' || b.id === 'tkSetBox' ? 'audio' : (hs.map(groupOf).find(g => g !== 'data') || 'data'); });
    const nav = document.createElement('div'); nav.className = 'setnav'; nav.id = 'setNav';
    nav.innerHTML = GROUPS.map(g => '<button class="chip" data-g="' + g[0] + '" data-noic>' + g[1] + '</button>').join('');
    if (hero) hero.insertAdjacentElement('afterend', nav); else el.insertAdjacentElement('afterbegin', nav);
    let cur = S.cfg.setTab && GROUPS.some(g => g[0] === S.cfg.setTab) ? S.cfg.setTab : 'look';
    const show = g => { cur = g; S.cfg.setTab = g; save(); nav.querySelectorAll('.chip').forEach(c => c.classList.toggle('on', c.dataset.g === g)); boxes.forEach(b => { b.hidden = b.dataset.grp !== g; }); };
    nav.onclick = e => { const b = e.target.closest('[data-g]'); if (b) { show(b.dataset.g); window.scrollTo(0, 0); } };
    show(cur);

    /* ---- backing tracks: page size + full list ---- */
    { const per = el.querySelector('#tkPer'), all = el.querySelector('#tkAll'), cnt = el.querySelector('#tkCount');
      const cur = String(Math.max(3, Math.min(50, +S.cfg.tkPer || 6))); if (![...per.options].some(o => o.value === cur)) per.add(new Option(cur, cur)); per.value = cur;
      per.onchange = () => { S.cfg.tkPer = +per.value; save(); if (window.tkRender) { TK.page = 0; tkRender(); } };
      const draw = () => { if (!document.body.contains(all)) { window.tkSettingsRefresh = null; return; } const L = tkT().list; cnt.textContent = L.length + ' saved track' + (L.length === 1 ? '' : 's') + '.'; all.innerHTML = L.length ? L.map((t, i) => tkRow({ t: t, i: i })).join('') : '<li class="mut">No saved tracks yet. Open TRACKS and press + ADD.</li>'; };
      all.onclick = tkListClick; window.tkSettingsRefresh = draw; draw(); }

    /* ---- wiring ---- */
    const $$ = s => el.querySelector(s), U = AU();
    const msg = t => { $$('#auMsg').textContent = t; };
    const md = navigator.mediaDevices;
    const lists = async () => {
      let devs = []; try { devs = md && md.enumerateDevices ? await md.enumerateDevices() : []; } catch (e) { /* ignore */ }
      const mk = (kind, sel, none) => {
        const ds = devs.filter(d => d.kind === kind), s = $$(sel); if (!s) return;
        s.innerHTML = '<option value="">' + none + '</option>' + ds.map((d, i) => '<option value="' + esc(d.deviceId) + '">' + esc(d.label || (kind === 'audioinput' ? 'Microphone ' : 'Speaker ') + (i + 1)) + '</option>').join('');
        const want = kind === 'audioinput' ? U.inDev : U.outDev; s.value = ds.some(d => d.deviceId === want) ? want : '';
      };
      mk('audioinput', '#auIn', 'System default'); mk('audiooutput', '#auOut', 'System default');
      const nameless = devs.length && devs.every(d => !d.label); $$('#auNames').hidden = !nameless;
    };
    $$('#auNames').onclick = async () => { try { const s = await md.getUserMedia({ audio: true }); s.getTracks().forEach(t => t.stop()); } catch (e) { msg('Mic permission needed to show names.'); } lists(); };
    if (md && md.addEventListener) { const dc = () => lists(); md.addEventListener('devicechange', dc); const obs = new MutationObserver(() => { if (!document.body.contains(el)) { md.removeEventListener('devicechange', dc); obs.disconnect(); stopTest(); } }); obs.observe(document.body, { childList: true, subtree: true }); }
    lists();
    $$('#auIn').onchange = e => { U.inDev = e.target.value; save(); if (Mic.stream) { micOff(); } if (testing) startTest(); toast('Mic changed'); };
    const hints = ['Raw signal. Best only in a very quiet room.', 'Recommended. Cuts background hiss and low rumble, keeps your voice natural.', 'Also ignores very quiet sounds (fans, traffic) so the pitch meter stays steady. Run MEASURE ROOM NOISE once.'];
    $$('#auNs').value = String(U.ns); const hint = () => { $$('#auNsHint').textContent = hints[U.ns] || ''; $$('#auGate').style.left = Math.min(100, (Math.max(U.gate || 0, 0.012) / 0.08) * 100) + '%'; $$('#auGate').hidden = U.ns < 2; };
    hint();
    $$('#auNs').onchange = async e => { U.ns = +e.target.value; save(); hint(); if (Mic.on || Mic.stream) { const was = testing; micOff(); if (was) await startTest(); } };
    const outOk = !!(window.AudioContext && AudioContext.prototype.setSinkId);
    $$('#auOut').disabled = !outOk; $$('#auOutHint').textContent = outOk ? 'Choose speakers or Bluetooth headphones. YouTube backing tracks follow the system output.' : 'This browser cannot choose an output device. Use the system volume / Bluetooth menu instead (Chrome and Edge on desktop and Android can).';
    $$('#auOut').onchange = e => { U.outDev = e.target.value; save(); if (AC) applySink(); else ac(); setTimeout(() => refTone(0, 1.0), 150); };
    $$('#auSpk').onclick = () => { ac(); refTone(0, 1.4); setTimeout(() => refTone(7, 1.2), 450); };

    /* mic test + room-noise measurement */
    let testing = false, timer = 0, sub = null;
    const stopTest = () => { testing = false; clearInterval(timer); timer = 0; if (sub) { Mic.subs.delete(sub); sub = null; } if (el.isConnected && $$('#auTest')) { $$('#auTest').textContent = '▶ TEST MIC'; } if (!Mic.keep) micOff(); };
    let lastNote = '';
    async function startTest() {
      const ok = await micOn(); if (!ok) return false; testing = true; $$('#auTest').textContent = '■ STOP';
      sub = (st, f) => { lastNote = st == null ? '' : f.toFixed(1) + ' Hz'; };
      Mic.subs.add(sub);
      timer = setInterval(() => { const l = Math.min(1, (Mic.level || 0) / 0.08); $$('#auBar').style.width = (l * 100) + '%'; msg(lastNote ? 'Hearing: ' + lastNote : (Mic.level > 0.004 ? 'Sound detected, no clear pitch.' : 'Quiet.')); }, 80);
      return true;
    }
    $$('#auTest').onclick = async () => { if (testing) { stopTest(); $$('#auBar').style.width = '0'; msg('Stopped.'); } else await startTest(); };
    $$('#auCal').onclick = async () => {
      if (testing) stopTest(); const ok = await micOn(); if (!ok) return; msg('Stay silent for 3 seconds...'); const v = [];
      const t0 = performance.now(); const iv = setInterval(() => { v.push(Mic.level || 0); $$('#auBar').style.width = Math.min(100, (Mic.level || 0) / 0.08 * 100) + '%'; }, 40);
      await new Promise(r => setTimeout(r, 3000)); clearInterval(iv); micOff(); $$('#auBar').style.width = '0';
      v.sort((a, b) => a - b); const p90 = v[Math.floor(v.length * 0.9)] || 0; U.gate = Math.max(0.006, Math.min(0.05, p90 * 2.2)); save(); hint();
      msg('Room noise level saved' + (U.ns < 2 ? '. Choose STRONG to use it.' : '. Active now.'));
    };
    return clean;
  };
})();
