'use strict';
/* ============ EXERCISE EDITOR: one calm popup to edit, add, remove and restore a stage's exercises ============
   ExEdit.open(stageId, onDone) */
window.ExEdit = {
  open(sid, onDone, pick) {
    const st = STAGES.find(s => s.id === sid); if (!st) return;
    const sv = sid === 'sovt', list = () => S.ex[sid], open = { id: null };
    const back = document.createElement('div'); back.className = 'ts-back';
    const node = document.createElement('div'); node.className = 'ts-sheet exe'; node.setAttribute('role', 'dialog'); node.setAttribute('aria-modal', 'true'); node.setAttribute('aria-label', 'Edit exercises');
    document.body.appendChild(back); document.body.appendChild(node);
    if (window.ToolSheet) ToolSheet.live.push(node, back);
    const secOf = e => e.sec || Math.round((+e.min || 0.5) * 60);
    const missing = () => st.ex.filter(d0 => !list().some(e => e.name === d0.name));
    function draw() {
      const miss = missing();
      node.innerHTML = '<div class="ts-h"><b>' + (pick ? esc(st.short) + ' EXERCISES' : 'EXERCISES · ' + esc(st.short)) + '</b><button type="button" class="btn sm hot x-done" data-noic data-x="done" aria-label="Done" title="Done">' + ic('check') + '</button></div>' +
        (pick ? '<p class="mut exe-sub">Tick the exercises for today\u2019s practice. Tap \u270E to change one.</p>' : '') + '<div class="exe-list">' + list().map(e => {
          const on = open.id === e.id;
          return '<div class="exe-it' + (on ? ' on' : '') + '"><div class="exe-top">' + (pick ? '<label class="exe-ck" aria-label="Include today"><input type="checkbox" data-pk="' + e.id + '"' + (pick.has(e.id) ? ' checked' : '') + '></label>' : '') + '<button type="button" class="exe-hd" data-noic data-x="tg" data-id="' + e.id + '"><b>' + esc(e.name) + '</b><small>' + secOf(e) + 's</small><span aria-hidden="true">' + (on ? '✕' : '✎') + '</span></button></div>' +
            (on ? form(e) : '') + '</div>';
        }).join('') + '</div>' +
        '<button type="button" class="btn hot" data-noic data-x="add">+ ADD EXERCISE</button>' + (pick ? '<button type="button" class="btn sm" data-noic data-x="sug">\u21BA SUGGESTED FOR TODAY</button>' : '') +
        (miss.length ? '<button type="button" class="btn sm" data-noic data-x="rest">↺ RESTORE REMOVED (' + miss.length + ')</button>' : '');
    }
    const form = e => '<div class="exe-f"><label>NAME<input type="text" data-f="name" value="' + esc(e.name) + '" maxlength="60"></label>' +
      '<label>SECONDS<input type="number" data-f="sec" min="5" max="600" value="' + secOf(e) + '"></label>' +
      '<label>HOW TO DO IT<textarea data-f="how" rows="4" maxlength="500">' + esc((sv ? e.how : e.desc) || '') + '</textarea></label>' +
      (sv ? '<label>TIP (optional)<textarea data-f="tip" rows="2" maxlength="300">' + esc(e.tip || '') + '</textarea></label>' : '') +
      '<div class="exe-a"><button type="button" class="btn sm" data-noic data-x="del" data-id="' + e.id + '">REMOVE</button></div></div>';
    const close = () => { node.classList.remove('on'); back.classList.remove('on'); setTimeout(() => { node.remove(); back.remove(); if (onDone) onDone(); }, 220); };
    node.addEventListener('change', ev => { const k = ev.target.dataset && ev.target.dataset.pk; if (k && pick) pick.toggle(k, ev.target.checked); });
    node.addEventListener('input', ev => {
      const f = ev.target.dataset && ev.target.dataset.f, e = list().find(x => x.id === open.id); if (!f || !e) return;
      let v = ev.target.value;
      if (f === 'sec') { v = Math.max(5, Math.min(600, +v || 30)); e.sec = v; e.min = Math.round(v / 6) / 10; }
      else if (f === 'name') e.name = v;
      else if (f === 'how') { if (sv) e.how = v; else e.desc = v; if (sv && !e.desc) e.desc = v.split('.')[0]; }
      else if (f === 'tip') e.tip = v;
      save();
      if (f === 'name') { const s = node.querySelector('.exe-it.on .exe-hd b'); if (s) s.textContent = v; } if (f === 'sec') { const s = node.querySelector('.exe-it.on .exe-hd small'); if (s) s.textContent = e.sec + 's'; }
    });
    node.addEventListener('click', ev => {
      const b = ev.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x;
      if (x === 'done') { close(); return; }
      if (x === 'tg') { open.id = open.id === b.dataset.id ? null : b.dataset.id; draw(); return; }
      if (x === 'add') { const e = { id: uid(), name: 'New exercise', min: 0.5, sec: 30, desc: 'Describe it', how: 'Describe how to do it' }; if (!sv) delete e.how; list().push(e); save(); open.id = e.id; draw(); const n = node.querySelector('[data-f=name]'); if (n) { n.focus(); n.select(); } return; }
      if (x === 'sug' && pick) { pick.reset(); draw(); return; }
      if (x === 'rest') { missing().forEach(m => list().push(Object.assign({ id: uid() }, m))); save(); draw(); return; }
      if (x === 'del') { const e = list().find(y => y.id === b.dataset.id); uiAsk('Remove "' + (e ? e.name : '') + '"?', { ok: 'REMOVE', danger: 1 }).then(y => { if (y) { S.ex[sid] = list().filter(z => z.id !== b.dataset.id); if (sv && S.days) Object.keys(S.days).forEach(k => { const d = S.days[k]; if (Array.isArray(d.sovtPick)) d.sovtPick = d.sovtPick.filter(i => i !== b.dataset.id); }); open.id = null; save(); draw(); } }); }
    });
    back.onclick = close; node.addEventListener('keydown', ev => { if (ev.key === 'Escape') close(); });
    draw(); void node.offsetWidth; node.classList.add('on'); back.classList.add('on');
  }
};
