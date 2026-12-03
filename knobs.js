/* round volume knobs: MASTER (everything) and SOUND (keyboard / instrument notes). 70% = the loudness the app always had. */
(function () {
  const DEF = 0.7, ARC = 84.8, C = 113.1;
  const get = k => { const v = S.cfg[k]; return v == null ? DEF : v; };
  window.applyVols = function () {
    if (MASTER) MASTER.gain.value = 0.9 * get('masterVol') / DEF;
    if (NOTEBUS) NOTEBUS.gain.value = get('instVol') / DEF;
  };
  const inst = [];
  function mk(host, key, label) {
    const el = document.createElement('div'); el.className = 'knob'; el.tabIndex = 0; el.setAttribute('role', 'slider'); el.setAttribute('aria-label', label); el.setAttribute('aria-valuemin', 0); el.setAttribute('aria-valuemax', 100);
    el.title = label + ' – drag up/down, scroll or use arrow keys. Double-click = reset.';
    el.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="kt" cx="24" cy="24" r="18" stroke-dasharray="' + ARC + ' ' + C + '"/><circle class="kv" cx="24" cy="24" r="18"/><g class="kg"><line class="ki" x1="24" y1="24" x2="24" y2="9"/></g></svg><span class="kl">' + label + '</span><output></output>';
    host.appendChild(el);
    const tip = key === 'instVol' ? 'Volume of the instrument notes (reference notes, keyboard, alankar). 70% is normal. Drag the knob up/down, scroll, or use the arrow keys. Double-click resets.' : 'MASTER volume for everything: tanpura, notes, metronome and tabla. 70% is normal. Drag up/down, scroll, or use the arrow keys. Double-click resets.';
    const ib = document.createElement('button'); ib.type = 'button'; ib.className = 'info-i'; ib.setAttribute('data-noic', ''); ib.dataset.t = tip; ib.setAttribute('aria-label', 'What is this?'); ib.textContent = 'i';
    ib.addEventListener('pointerdown', e => e.stopPropagation()); ib.addEventListener('dblclick', e => e.stopPropagation()); el.appendChild(ib);
    const draw = () => { const v = get(key); el.querySelector('.kv').setAttribute('stroke-dasharray', (ARC * v) + ' ' + C); el.querySelector('.kg').setAttribute('transform', 'rotate(' + (-135 + 270 * v) + ' 24 24)'); el.querySelector('output').textContent = Math.round(v * 100) + '%'; el.setAttribute('aria-valuenow', Math.round(v * 100)); };
    const set = v => { S.cfg[key] = Math.max(0, Math.min(1, Math.round(v * 100) / 100)); applyVols(); save(); inst.forEach(i => i.draw()); };
    let y0 = 0, v0 = 0, drag = false;
    el.addEventListener('pointerdown', e => { drag = true; y0 = e.clientY; v0 = get(key); el.setPointerCapture(e.pointerId); e.preventDefault(); });
    el.addEventListener('pointermove', e => { if (drag) set(v0 + (y0 - e.clientY) / 140); });
    const up = () => { drag = false; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => { e.preventDefault(); set(get(key) + (e.deltaY < 0 ? 0.03 : -0.03)); }, { passive: false });
    el.addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowUp' || k === 'ArrowRight') { set(get(key) + 0.02); e.preventDefault(); } else if (k === 'ArrowDown' || k === 'ArrowLeft') { set(get(key) - 0.02); e.preventDefault(); } else if (k === 'Home') set(0); else if (k === 'End') set(1); });
    el.addEventListener('dblclick', () => set(DEF));
    inst.push({ draw }); draw(); return el;
  }
  const row = document.getElementById('knobSound'), dk = document.querySelector('.dock-row'), tog = document.getElementById('dockTog');
  const adv = document.getElementById('dockAdv');
  if (row) mk(row, 'instVol', 'SOUND');
  if (row) { const mm = mk(row, 'masterVol', 'MASTER'); mm.classList.add('k-m2'); }
  if (dk && tog) { const w = document.createElement('div'); w.className = 'knob-top'; dk.insertBefore(w, tog); mk(w, 'masterVol', 'MASTER'); }
})();
