'use strict';
/* ============ TOOL SETTINGS: glanceable chips + one calm dialog ============
   ToolSheet.mount(box, node, {title, label, chips:[{t:()=>text, f:'fieldId'}]})
   The page shows only a row of chips with the CURRENT settings (scale, pattern, tempo ...). Tap a chip, or the gear, and the full
   settings open in one dialog (bottom sheet on a phone, centred card on a big screen) with that field focused. Same everywhere. */
window.ToolSheet = {
  live: [],
  clear() { this.live.forEach(n => { if (n.parentNode === document.body) n.remove(); }); this.live = []; },
  mount(box, node, o) {
    o = o || {}; const chips = o.chips || [];
    node.classList.add('ts-sheet'); node.hidden = true; node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true'); node.setAttribute('aria-label', o.title || 'Settings');
    const head = document.createElement('div'); head.className = 'ts-h';
    head.innerHTML = '<b>' + (o.title || 'SETTINGS') + '</b><button type="button" class="btn sm hot x-done" data-noic data-tsx aria-label="Done" title="Done">' + ic('check') + '</button>';
    node.insertBefore(head, node.firstChild);
    const back = document.createElement('div'); back.className = 'ts-back'; back.hidden = true;
    const bar = document.createElement('div'); bar.className = 'ts-bar';
    bar.innerHTML = '<button type="button" class="ts-gear" data-noic data-tso aria-haspopup="dialog" aria-label="Open settings">⚙</button><div class="ts-chips">' + chips.map((c, i) => '<button type="button" class="chip ts-chip" data-noic data-ci="' + i + '"></button>').join('') + '</div>';
    box.insertBefore(bar, box.firstChild); const home = document.createComment('ts'); box.insertBefore(home, bar.nextSibling);
    /* the dialog lives on <body> while open (a fixed box inside a transformed panel would be clipped / covered); events are forwarded to the tool's own handlers */
    ['click', 'change', 'input'].forEach(t => node.addEventListener(t, e => { if (!box.contains(e.target)) { const h = box['on' + t]; if (typeof h === 'function') h.call(box, e); } }));
    this.live.push(node, back);
    const sum = () => chips.forEach((c, i) => { const b = bar.querySelector('[data-ci="' + i + '"]'); if (b) { try { b.textContent = c.t(); } catch (e) { /* ignore */ } } });
    const open = f => { sum(); if (node.parentNode !== document.body) { document.body.appendChild(back); document.body.appendChild(node); } node.hidden = false; back.hidden = false; void node.offsetWidth; node.classList.add('on'); back.classList.add('on'); if (f) { const el = document.getElementById(f); if (el) setTimeout(() => { try { el.scrollIntoView({ block: 'center' }); el.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }, 120); } };
    const close = () => { node.classList.remove('on'); back.classList.remove('on'); setTimeout(() => { if (!node.classList.contains('on')) { node.hidden = true; back.hidden = true; if (home.parentNode) { home.parentNode.insertBefore(node, home); home.parentNode.insertBefore(back, home); } } }, 220); sum(); };
    bar.onclick = e => { const c = e.target.closest('[data-ci]'); if (c) { const ch = chips[+c.dataset.ci]; if (ch.fn) ch.fn(); else open(ch.f); return; } if (e.target.closest('[data-tso]')) open(); };
    back.onclick = close; head.querySelector('[data-tsx]').onclick = close;
    node.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    node.addEventListener('change', () => setTimeout(sum, 0)); node.addEventListener('input', () => setTimeout(sum, 0));
    sum(); return { open: open, close: close, sum: sum };
  }
};
