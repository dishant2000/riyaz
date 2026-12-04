'use strict';
/* ============ TOOL SHEET: complex settings live in a side sheet ============
   ToolSheet.mount(box, node, {title, label, sum}) turns an existing block of controls (still inside `box`, so ids keep working)
   into a bottom/side sheet and adds a small gear button + one-line summary above the tool. */
window.ToolSheet = {
  mount(box, node, o) {
    o = o || {};
    node.classList.add('ts-sheet'); node.hidden = true;
    const head = document.createElement('div'); head.className = 'ts-h';
    head.innerHTML = '<b>' + (o.title || 'SETTINGS') + '</b><button type="button" class="btn sm hot" data-noic data-tsx>DONE</button>';
    node.insertBefore(head, node.firstChild);
    const back = document.createElement('div'); back.className = 'ts-back'; back.hidden = true;
    const bar = document.createElement('div'); bar.className = 'ts-bar';
    bar.innerHTML = '<button type="button" class="btn sm" data-noic data-tso aria-haspopup="dialog">⚙ ' + (o.label || 'SETTINGS') + '</button><span class="ts-sum"></span>';
    box.insertBefore(bar, box.firstChild); box.insertBefore(back, bar.nextSibling);
    const sum = () => { const s = bar.querySelector('.ts-sum'); if (s && o.sum) { try { s.textContent = o.sum(); } catch (e) { /* ignore */ } } };
    const open = () => { sum(); node.hidden = false; back.hidden = false; void node.offsetWidth; node.classList.add('on'); back.classList.add('on'); };
    const close = () => { node.classList.remove('on'); back.classList.remove('on'); setTimeout(() => { if (!node.classList.contains('on')) { node.hidden = true; back.hidden = true; } }, 220); sum(); };
    bar.querySelector('[data-tso]').onclick = open; back.onclick = close; head.querySelector('[data-tsx]').onclick = close;
    node.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
    sum(); return { open: open, close: close, sum: sum };
  }
};
