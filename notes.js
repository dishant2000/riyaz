/* GLOBAL NOTES: every note from every stage in one place + quick notes */
PAGES.notes = el => {
  let flt = 'all', q = '';
  const stg = id => STAGES.find(s => s.id === id);
  const entries = () => {
    const out = [];
    Object.keys(S.days).forEach(k => {
      const nn = S.days[k].notes || {};
      Object.keys(nn).forEach(id => { const n = nn[id]; if (stg(id) && n && (n.feel || n.improve || n.next)) out.push({ k: k, id: id, n: n, t: new Date(k).getTime() || 0 }); });
    });
    (S.quick || []).forEach(x => out.push({ k: new Date(x.t).toISOString().slice(0, 10), id: x.stage || 'quick', quick: x, t: x.t }));
    return out.sort((a, b) => b.k.localeCompare(a.k) || b.t - a.t);
  };
  const focus = () => {
    const rows = STAGES.map(s => {
      const e = entries().find(x => x.id === s.id && x.n && x.n.next);
      return e ? '<a class="nfocus" href="#' + s.id + '">' + ic(s.id) + '<span><b>' + esc(s.short) + '</b><i>' + esc(e.n.next) + '</i><u>' + e.k + '</u></span></a>' : '';
    }).join('');
    return rows ? '<div class="nfocus-grid">' + rows + '</div>' : '<p class="mut">Jab stage ke NOTES me "kal kya theek karna hai" likhoge, wo yahan focus ban kar dikhega.</p>';
  };
  const draw = () => {
    const all = entries();
    const list = all.filter(e => (flt === 'all' || e.id === flt) &&
      (!q || JSON.stringify(e.n || e.quick).toLowerCase().includes(q)));
    const byDay = {}; list.forEach(e => (byDay[e.k] = byDay[e.k] || []).push(e));
    $('#nList', el).innerHTML = list.length ? Object.keys(byDay).sort().reverse().map(k =>
      '<div class="logday"><h4>' + k + '</h4>' + byDay[k].map(e => {
        if (e.quick) return '<div class="past nq">' + ic('notes') + '<div><b>' + (stg(e.id) ? esc(stg(e.id).short) : 'QUICK') + '</b> ' + esc(e.quick.text) + '</div><button class="btn sm" data-qd="' + e.quick.id + '" aria-label="delete" data-noic>' + ic('x') + '</button></div>';
        const n = e.n;
        return '<a class="past nlink" href="#' + e.id + '">' + ic(e.id) + '<div><b>' + esc(stg(e.id).short) + '</b> ' + (n.rating ? '<span class="stars">' + '★'.repeat(n.rating) + '</span>' : '') +
          (n.feel ? '<div><em>FEEL</em> ' + esc(n.feel) + '</div>' : '') + (n.improve ? '<div><em>IMPROVE</em> ' + esc(n.improve) + '</div>' : '') + (n.next ? '<div><em>NEXT</em> ' + esc(n.next) + '</div>' : '') + '</div></a>';
      }).join('') + '</div>').join('') : '<p class="mut">Koi note nahi mila.</p>';
  };
  el.innerHTML = '<section class="box"><h2>NOTES</h2><p class="hint">Saare stages ke notes ek jagah. Kisi note pe tap karo to wo stage khulega.</p>' +
    '<h3>ABHI KA FOCUS</h3><div id="nFocus"></div></section>' +
    '<section class="box"><h3>QUICK NOTE</h3><div class="qn"><select id="qnSt"><option value="quick">GENERAL</option>' + STAGES.map(s => '<option value="' + s.id + '">' + esc(s.short) + '</option>').join('') + '</select>' +
    '<input id="qnTx" type="text" placeholder="Abhi kya notice kiya? Ek line likho..." maxlength="300"><button class="btn hot" id="qnAdd" data-noic>' + ic('plus') + '<span class="lb">ADD</span></button></div></section>' +
    '<section class="box"><div class="nfilters" id="nFlt"></div><input id="nSearch" type="search" placeholder="Search notes..."><div id="nList"></div></section>';
  $('#nFocus', el).innerHTML = focus();
  const chips = [['all', 'ALL']].concat(STAGES.map(s => [s.id, s.short])).concat([['quick', 'QUICK']]);
  const drawChips = () => { $('#nFlt', el).innerHTML = chips.map(c => '<button class="chip' + (flt === c[0] ? ' on' : '') + '" data-f="' + c[0] + '" data-noic>' + (c[0] !== 'all' && c[0] !== 'quick' ? ic(c[0]) : '') + '<span class="lb">' + esc(c[1]) + '</span></button>').join(''); };
  drawChips(); draw();
  $('#nFlt', el).onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; flt = b.dataset.f; drawChips(); draw(); };
  $('#nSearch', el).oninput = e => { q = e.target.value.trim().toLowerCase(); draw(); };
  const add = () => {
    const tx = $('#qnTx', el).value.trim(); if (!tx) return;
    (S.quick = S.quick || []).unshift({ id: 'q' + Date.now().toString(36), t: Date.now(), stage: $('#qnSt', el).value, text: tx });
    save(); $('#qnTx', el).value = ''; $('#nFocus', el).innerHTML = focus(); draw(); toast('Note save ho gaya');
  };
  $('#qnAdd', el).onclick = add; $('#qnTx', el).onkeydown = e => { if (e.key === 'Enter') add(); };
  $('#nList', el).onclick = e => { const b = e.target.closest('[data-qd]'); if (!b) return; S.quick = S.quick.filter(x => x.id !== b.dataset.qd); save(); draw(); };
};
