/* ============ MIDI KEYBOARD (Web MIDI): Yamaha PSR / any class-compliant USB-MIDI keyboard ============
   - key press plays the app's instrument (optional)
   - in EAR TRAINING a key press answers the question (swara = key relative to your SA)
   - SET SA FROM KEY: press a key and it becomes your SA                                              */
const MIDI = { acc: null, inputs: [], port: null, held: {}, setSa: false, last: null };
function midiSupported() { return !!navigator.requestMIDIAccess; }
async function midiConnect() {
  if (!midiSupported()) throw new Error('This browser has no Web MIDI. Use Chrome or Edge (desktop or Android).');
  MIDI.acc = await navigator.requestMIDIAccess({ sysex: false });
  MIDI.acc.onstatechange = () => { midiScan(); if (typeof midiRefresh === 'function') midiRefresh(); };
  midiScan();
}
function midiScan() {
  if (!MIDI.acc) return;
  MIDI.inputs = []; MIDI.acc.inputs.forEach(i => MIDI.inputs.push(i));
  MIDI.inputs.forEach(i => { i.onmidimessage = null; });
  let p = MIDI.inputs.find(i => i.id === S.cfg.midi.id && i.state === 'connected') || MIDI.inputs.find(i => /yamaha|psr|usb/i.test(i.name || '') && i.state === 'connected') || MIDI.inputs.find(i => i.state === 'connected');
  MIDI.port = p || null;
  if (p) { p.onmidimessage = midiMsg; S.cfg.midi.id = p.id; }
  midiPill();
}
function midiPill() {
  let el = document.getElementById('midiPill');
  if (!MIDI.port) { if (el) el.hidden = true; return; }
  if (!el) { el = document.createElement('div'); el.id = 'midiPill'; document.body.appendChild(el); }
  el.hidden = false;
  const l = MIDI.last;
  el.innerHTML = '<b>MIDI</b> ' + esc((MIDI.port.name || 'keyboard').slice(0, 22)) + (MIDI.setSa ? ' · <u>press a key = new SA</u>' : l ? ' · <u>' + esc(midiName(l) + ' · ' + swName(((l - S.cfg.sa) % 12 + 12) % 12)) + '</u>' : '');
}
function midiMsg(e) {
  const d = e.data, cmd = d[0] & 0xf0, n = d[1], v = d[2];
  if (cmd === 0x90 && v > 0) midiOn(n, v);
  else if (cmd === 0x80 || (cmd === 0x90 && v === 0)) midiOff(n);
}
function midiOn(n, vel) {
  MIDI.last = n;
  if (MIDI.setSa) {
    MIDI.setSa = false;
    if (n >= 41 && n <= 72) {
      S.cfg.sa = n; save(); const sel = document.getElementById('saSel'); if (sel) sel.value = n;
      if (typeof DR !== 'undefined' && DR.on) droneStart();
      toast('SA set to ' + midiName(n));
    } else toast('Pick a key between F2 and C5 for SA');
    midiPill(); if (typeof midiRefresh === 'function') midiRefresh(); return;
  }
  if (S.cfg.midi.sound) {
    const a = ac(); try { if (MIDI.held[n]) midiOff(n); MIDI.held[n] = tone(midiHz(n), a.currentTime + 0.005, 8, 0.25 * Math.max(0.3, vel / 127)); } catch (er) { /* ignore */ }
  }
  if (S.cfg.midi.answer) midiAnswer(n);
  if (typeof window.onMidiNote === 'function') window.onMidiNote(n, vel);
  midiPill();
}
function midiOff(n) {
  const v = MIDI.held[n]; delete MIDI.held[n]; if (!v || !AC) return;
  const t = AC.currentTime + 0.004, p = v.g.gain;
  try {
    if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t);
    else { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); }
    p.linearRampToValueAtTime(0, t + 0.045);
    v.o1.stop(t + 0.06); v.o2 && v.o2.stop && v.o2.stop(t + 0.06); v.o3 && v.o3.stop && v.o3.stop(t + 0.06);
  } catch (er) { /* ignore */ }
}
/* EAR TRAINING: a key (relative to SA) presses the matching swara chip */
function midiAnswer(n) {
  if (typeof TAB === 'undefined' || TAB !== 'ear') return;
  const semi = ((n - S.cfg.sa) % 12 + 12) % 12;
  const b = document.querySelector('#f-ans [data-a="' + semi + '"]') || document.querySelector('#p-ans [data-a="' + semi + '"]');
  if (b && !b.disabled) b.click();
}

/* ---- settings section ---- */
let midiRefresh = null;
(function () {
  const base = PAGES.settings;
  PAGES.settings = el => {
    const clean = base(el);
    const first = el.querySelector('.box');
    const html = '<section class="box" id="midiBox"><h3>MIDI KEYBOARD</h3>' +
      '<p class="mut">Connect a USB-MIDI keyboard (e.g. Yamaha PSR / YPT series) to play notes, answer ear-training questions with the keys, and set SA from a key. Works in Chrome / Edge.</p>' +
      '<div class="row"><button class="btn hot" id="mdConn" data-noic>CONNECT KEYBOARD</button><button class="btn sm" id="mdSa" data-noic>SET SA FROM A KEY</button></div>' +
      '<label class="fld">INPUT DEVICE<select id="mdDev"></select></label>' +
      '<label class="chkl"><input type="checkbox" id="mdSound"> Play the app sound when I press a key (turn off if you only want the keyboard’s own speaker)</label>' +
      '<label class="chkl"><input type="checkbox" id="mdAns"> Use keys as answers in EAR TRAINING (key relative to your SA)</label>' +
      '<div class="info" id="mdMsg"></div>' +
      '<details><summary class="btn sm" data-noic>SETUP / TROUBLESHOOTING</summary><ol class="steps">' +
      '<li>Connect the keyboard’s USB TO HOST port to the computer with a USB cable and switch the keyboard on.</li>' +
      '<li><b>Windows:</b> install the <a href="https://europe.yamaha.com/en/support/updates/yamaha-steinberg-usb-driver-win-kbd.html" target="_blank" rel="noopener">Yamaha Steinberg USB Driver</a> (from your model’s Downloads page on yamaha.com), then restart the browser. <b>Mac, Android, iOS:</b> no driver needed. See Yamaha’s <a href="https://manual.yamaha.com/mi/common/computer/en/computer_en_rm_y0_04.htm" target="_blank" rel="noopener">computer connection guide</a>.</li>' +
      '<li>Open this app in <b>Chrome or Edge</b> (Firefox and Safari do not support Web MIDI), from https or localhost, then press CONNECT KEYBOARD and click <b>Allow</b>.</li>' +
      '<li>Close any other program that is using the keyboard (DAWs, Yamaha tools). Only one program can hold the MIDI port on Windows.</li>' +
      '<li>If keys do nothing, check the keyboard’s MIDI / Local Control settings and try another USB port or cable (some cables are charge-only).</li>' +
      '<li>Playing the keyboard’s own sound and the app’s sound together doubles notes. Untick the app sound above if you want only one.</li></ol></details></section>';
    if (first) first.insertAdjacentHTML('afterend', html); else el.insertAdjacentHTML('afterbegin', html);
    const msg = t => { el.querySelector('#mdMsg').textContent = t; };
    midiRefresh = () => {
      const dev = el.querySelector('#mdDev'); if (!dev) return;
      dev.innerHTML = MIDI.inputs.length ? MIDI.inputs.map(i => '<option value="' + esc(i.id) + '"' + (MIDI.port && MIDI.port.id === i.id ? ' selected' : '') + '>' + esc(i.name || i.id) + (i.state !== 'connected' ? ' (disconnected)' : '') + '</option>').join('') : '<option value="">— none yet —</option>';
      msg(MIDI.port ? 'Connected: ' + (MIDI.port.name || 'keyboard') + '. Press a key.' : MIDI.acc ? 'No MIDI keyboard found. Check the cable and driver.' : (midiSupported() ? 'Not connected yet.' : 'This browser has no Web MIDI. Use Chrome or Edge.'));
    };
    el.querySelector('#mdSound').checked = !!S.cfg.midi.sound; el.querySelector('#mdAns').checked = !!S.cfg.midi.answer;
    el.querySelector('#mdSound').onchange = e => { S.cfg.midi.sound = e.target.checked; save(); };
    el.querySelector('#mdAns').onchange = e => { S.cfg.midi.answer = e.target.checked; save(); };
    el.querySelector('#mdDev').onchange = e => { S.cfg.midi.id = e.target.value; save(); midiScan(); midiRefresh(); };
    el.querySelector('#mdConn').onclick = async () => { try { msg('Asking the browser for MIDI access...'); await midiConnect(); midiRefresh(); } catch (er) { msg(er.message || String(er)); } };
    el.querySelector('#mdSa').onclick = () => { if (!MIDI.port) { msg('Connect the keyboard first.'); return; } MIDI.setSa = true; midiPill(); msg('Now press the key you want as SA.'); };
    midiRefresh();
    // auto-reconnect silently if permission was granted earlier
    if (!MIDI.acc && midiSupported() && navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'midi' }).then(p => { if (p.state === 'granted') midiConnect().then(() => midiRefresh()).catch(() => { }); }).catch(() => { });
    return clean;
  };
  // reconnect at startup if already allowed
  if (midiSupported() && navigator.permissions && navigator.permissions.query) navigator.permissions.query({ name: 'midi' }).then(p => { if (p.state === 'granted') midiConnect().catch(() => { }); }).catch(() => { });
})();
