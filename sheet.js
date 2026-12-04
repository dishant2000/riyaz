'use strict';
/* ============ TOOL SHEET: complex settings live in a side panel ============
   ToolSheet.mount(box, node, {title, label, sum}) moves an existing block of controls out of the page:
   - desktop / tablet (right sidebar available): into the top of the right sidebar (#dockAdv), above the audio settings
   - phone: into a bottom sheet opened by a gear button
   Events that bubble to `box` are forwarded, so the tool's own handlers keep working. ToolSheet.clear() runs when you leave the page. */
window.ToolSheet = {
  clear() { document.querySelectorAll('.ts-side').forEach(n => n.remove()); },
  mount(box, node, o) {
    o = o || {}; this.clear();
    const fwd = () => ['click', 'change', 'input'].forEach(t => node.addEventListener(t, e => { if (!box.contains(e.target)) { const h = box['on' + t]; if (typeof h === 'function') h.call(box, e); } }));
    const adv = document.getElementById('dockAdv');
    if (innerWidth >= 721 && document.body.classList.contains('sb') && adv) {
      const sec = document.createElement('section'); sec.className = 'ts-side'; sec.innerHTML = '<h4>' + (o.title || 'SETTINGS') + '</h4>';
      node.classList.remove('ts-sheet'); node.classList.add('ts-in'); node.hidden = false; sec.appendChild(node); adv.insertBefore(sec, adv.firstChild); fwd();
      const bar = document.createElement('div'); bar.className = 'ts-bar ts-deskbar';
      bar.innerHTML = '<button type="button" class="btn sm" data-noic>⚙ ' + (o.label || 'SETTINGS') + '</button><span class="ts-sum"></span>';
      box.insertBefore(bar, box.firstChild);
      const sum = () => { const s = bar.querySelector('.ts-sum'); if (s && o.sum) { try { s.textContent = o.sum(); } catch (e) { /* ignore */ } } };
      bar.querySelector('button').onclick = () => { if (!document.body.classList.contains('sbr')) { const h = document.getElementById('sbHR'); if (h) h.click(); } sec.scrollIntoView({ block: 'start' }); };
      node.addEventListener('change', () => setTimeout(sum, 0)); node.addEventListener('input', () => setTimeout(sum, 0)); sum();
      return { open: () => bar.querySelector('button').click(), close() { }, sum: sum };
    }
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
