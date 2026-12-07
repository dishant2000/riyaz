'use strict';
/* ============ LAYA — Taal Wheel + Layakari ============ */
TOOLS.laya = box => {
  let alive = true, rafId = null, tickId = null;
  let running = false, curMatra = -1, startTime = 0, matraMs = 0;

  /* ── state ── */
  const L = S.laya || (S.laya = { taal: 'teentaal', bpm: 60, lay: 1 });
  if (!L.taal) L.taal = 'teentaal';
  if (!L.bpm) L.bpm = 60;
  if (!L.lay) L.lay = 1;

  const TAAL_LIST = [
    { id: 'teentaal', name: 'Teentaal', beats: 16, vibhag: [4, 4, 4, 4], khali: [8], bols: ['Dha','Dhin','Dhin','Dha','Dha','Dhin','Dhin','Dha','Dha','Tin','Tin','Na','Na','Dhin','Dhin','Dha'] },
    { id: 'kaherwa',  name: 'Keherwa',  beats: 8,  vibhag: [4, 4],       khali: [4], bols: ['Dha','Ge','Na','Ti','Na','Ka','Dhi','Na'] },
    { id: 'dadra',    name: 'Dadra',    beats: 6,  vibhag: [3, 3],       khali: [3], bols: ['Dha','Dhi','Na','Dha','Tu','Na'] },
    { id: 'rupak',    name: 'Rupak',    beats: 7,  vibhag: [3, 2, 2],    khali: [0], bols: ['Tin','Tin','Na','Dhi','Na','Dhi','Na'] },
    { id: 'jhaptal',  name: 'Jhaptal', beats: 10, vibhag: [2, 3, 2, 3], khali: [5], bols: ['Dhi','Na','Dhi','Dhi','Na','Ti','Na','Dhi','Dhi','Na'] },
    { id: 'ektal',    name: 'Ektaal',  beats: 12, vibhag: [2,2,2,2,2,2], khali:[2,6], bols: ['Dhin','Dhin','Dha','Ge','Ti','Ra','Tu','Na','Kat','Ta','Dha','Ge'] },
  ];
  const LAY_LIST = [
    { v: 1, label: 'SAMAN', sub: '1× — ek matra = ek beat' },
    { v: 2, label: 'DUGUN', sub: '2× — do matras per beat' },
    { v: 3, label: 'TIGUN', sub: '3× — teen matras per beat' },
    { v: 4, label: 'CHAUGUN', sub: '4× — chaar matras per beat' },
  ];

  const curTaal = () => TAAL_LIST.find(t => t.id === L.taal) || TAAL_LIST[0];

  /* ── audio: simple click via WebAudio ── */
  function click(isSam, isTali, isKhali) {
    try {
      const a = ac(); if (!a) return;
      const o = a.createOscillator(), g = a.createGain();
      o.connect(g); g.connect(a.destination);
      const freq = isSam ? 880 : isKhali ? 330 : isTali ? 660 : 440;
      const vol = isSam ? 0.7 : isKhali ? 0.25 : isTali ? 0.5 : 0.35;
      o.frequency.value = freq;
      g.gain.setValueAtTime(vol, a.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 0.08);
      o.start(a.currentTime); o.stop(a.currentTime + 0.1);
    } catch(e) {}
  }

  /* ── render ── */
  box.innerHTML =
    /* taal selector */
    '<div class="ly-row"><div class="ly-taals" id="ly-taals" role="group" aria-label="Taal"></div></div>' +
    /* wheel */
    '<div class="ly-wheel-wrap"><canvas class="ly-wheel" id="ly-cv" width="320" height="320" aria-label="Taal cycle"></canvas></div>' +
    /* bol strip */
    '<div class="ly-bols" id="ly-bols" aria-live="polite"></div>' +
    /* BPM */
    '<div class="ly-ctrl">' +
      '<label class="ly-bpm-label"><span>TEMPO</span><b id="ly-bpmv">' + L.bpm + '</b><small>BPM</small>' +
        '<input type="range" id="ly-bpm" min="20" max="200" value="' + L.bpm + '" aria-label="Tempo"></label>' +
    '</div>' +
    /* layakari */
    '<div class="ly-lay-h">LAYAKARI</div>' +
    '<div class="ly-lays" id="ly-lays" role="group" aria-label="Layakari"></div>' +
    '<p class="ly-lay-hint mut" id="ly-lay-hint"></p>' +
    /* subdivison dots */
    '<div class="ly-dots-wrap"><div class="ly-dots" id="ly-dots"></div></div>' +
    /* play button */
    '<div class="ly-play-row"><button class="btn hot big" id="ly-play" data-noic>▶ START</button></div>';

  const cv = box.querySelector('#ly-cv');
  const ctx2 = cv.getContext('2d');

  /* ── draw taal buttons ── */
  function drawTaalBtns() {
    box.querySelector('#ly-taals').innerHTML = TAAL_LIST.map(t =>
      '<button class="chip' + (L.taal === t.id ? ' sel' : '') + '" data-tl="' + t.id + '" data-noic>' +
      esc(t.name) + ' <small>' + t.beats + '</small></button>'
    ).join('');
  }

  /* ── draw layakari buttons ── */
  function drawLayBtns() {
    box.querySelector('#ly-lays').innerHTML = LAY_LIST.map(l =>
      '<button class="chip' + (L.lay === l.v ? ' sel' : '') + '" data-lay="' + l.v + '" data-noic>' + l.label + '</button>'
    ).join('');
    const cur = LAY_LIST.find(l => l.v === L.lay);
    box.querySelector('#ly-lay-hint').textContent = cur ? cur.sub : '';
  }

  /* ── draw subdivision dots ── */
  function drawDots(activeSub) {
    const t = curTaal(), n = t.beats * L.lay;
    const dots = box.querySelector('#ly-dots');
    let html = '';
    for (let i = 0; i < n; i++) {
      const isMatra = i % L.lay === 0;
      const matraIdx = Math.floor(i / L.lay);
      const isSam = matraIdx === 0 && i === 0;
      const isKhali = t.khali.includes(matraIdx);
      const isActive = i === activeSub;
      const cls = ['ly-dot',
        isSam ? 'sam' : '',
        isKhali && isMatra ? 'khali' : '',
        isMatra && !isSam && !isKhali ? 'tali' : '',
        isActive ? 'active' : ''
      ].filter(Boolean).join(' ');
      html += '<span class="' + cls + '"></span>';
    }
    dots.innerHTML = html;
  }

  /* ── draw wheel ── */
  function drawWheel(activeMatra) {
    const T = curTaal();
    const N = T.beats;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const size = Math.min(cv.clientWidth || 280, 280);
    cv.width = size * dpr; cv.height = size * dpr;
    cv.style.width = size + 'px'; cv.style.height = size + 'px';
    const g = ctx2;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cs = getComputedStyle(document.documentElement);
    const ink = cs.getPropertyValue('--ink').trim() || '#000';
    const paper = cs.getPropertyValue('--paper').trim() || '#fff';
    const hot = cs.getPropertyValue('--hot').trim() || '#ff2e93';
    const mut = cs.getPropertyValue('--mut').trim() || '#888';

    const cx = size / 2, cy = size / 2, R = size / 2 - 18, r2 = R - 22;
    g.clearRect(0, 0, size, size);

    /* ring */
    g.beginPath(); g.arc(cx, cy, R + 8, 0, Math.PI * 2);
    g.strokeStyle = ink; g.lineWidth = 2; g.stroke();

    /* vibhag arcs */
    let vStart = 0;
    T.vibhag.forEach((vLen, vi) => {
      const a1 = (vStart / N) * Math.PI * 2 - Math.PI / 2;
      const a2 = ((vStart + vLen) / N) * Math.PI * 2 - Math.PI / 2;
      const isKhaliVib = T.khali.some(k => k >= vStart && k < vStart + vLen);
      g.beginPath(); g.arc(cx, cy, R + 2, a1, a2);
      g.strokeStyle = isKhaliVib ? mut : ink; g.lineWidth = isKhaliVib ? 2 : 4; g.stroke();
      vStart += vLen;
    });

    /* dots for each matra */
    for (let i = 0; i < N; i++) {
      const ang = (i / N) * Math.PI * 2 - Math.PI / 2;
      const dx = cx + R * Math.cos(ang), dy = cy + R * Math.sin(ang);
      const isSam = i === 0;
      const isKhali = T.khali.includes(i);
      const isActive = i === activeMatra;

      const dotR = isSam ? 9 : 6;
      g.beginPath(); g.arc(dx, dy, dotR, 0, Math.PI * 2);
      if (isActive) {
        g.fillStyle = hot; g.fill();
        g.strokeStyle = ink; g.lineWidth = 2; g.stroke();
      } else if (isSam) {
        g.fillStyle = ink; g.fill();
      } else if (isKhali) {
        g.fillStyle = paper; g.fill();
        g.strokeStyle = mut; g.lineWidth = 2; g.stroke();
      } else {
        g.fillStyle = paper; g.fill();
        g.strokeStyle = ink; g.lineWidth = 2; g.stroke();
      }

      /* sam label */
      if (isSam) {
        g.fillStyle = hot; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lx = cx + (R + 14) * Math.cos(ang), ly = cy + (R + 14) * Math.sin(ang);
        g.fillText('SAM', lx, ly);
      }
    }

    /* needle */
    if (activeMatra >= 0) {
      const ang = (activeMatra / N) * Math.PI * 2 - Math.PI / 2;
      g.beginPath();
      g.moveTo(cx, cy);
      g.lineTo(cx + r2 * 0.85 * Math.cos(ang), cy + r2 * 0.85 * Math.sin(ang));
      g.strokeStyle = hot; g.lineWidth = 3; g.lineCap = 'round'; g.stroke();
      /* center dot */
      g.beginPath(); g.arc(cx, cy, 5, 0, Math.PI * 2);
      g.fillStyle = ink; g.fill();
    }
  }

  /* ── draw bol strip ── */
  function drawBols(activeMatra) {
    const T = curTaal();
    box.querySelector('#ly-bols').innerHTML = T.bols.map((b, i) => {
      const isSam = i === 0, isKhali = T.khali.includes(i), isActive = i === activeMatra;
      return '<span class="ly-bol' +
        (isSam ? ' sam' : '') +
        (isKhali ? ' khali' : '') +
        (isActive ? ' active' : '') + '">' + esc(b) + '</span>';
    }).join('');
  }

  /* ── tick logic ── */
  function tick() {
    if (!running || !alive) return;
    const T = curTaal();
    const totalSubs = T.beats * L.lay;
    const subMs = matraMs / L.lay;
    const elapsed = performance.now() - startTime;
    const subIdx = Math.floor(elapsed / subMs) % totalSubs;
    const matraIdx = Math.floor(subIdx / L.lay);

    if (matraIdx !== curMatra) {
      curMatra = matraIdx;
      const isSam = matraIdx === 0;
      const isKhali = T.khali.includes(matraIdx);
      const isTali = !isSam && !isKhali;
      click(isSam, isTali, isKhali);
      drawBols(matraIdx);
    }

    drawWheel(curMatra);
    drawDots(subIdx);
    rafId = requestAnimationFrame(tick);
  }

  function start() {
    running = true; curMatra = -1;
    matraMs = 60000 / L.bpm;
    startTime = performance.now();
    box.querySelector('#ly-play').textContent = '⏹ STOP';
    box.querySelector('#ly-play').classList.add('on');
    tick();
  }

  function stop() {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    curMatra = -1;
    box.querySelector('#ly-play').textContent = '▶ START';
    box.querySelector('#ly-play').classList.remove('on');
    drawWheel(-1); drawBols(-1); drawDots(-1);
  }

  /* ── initial draw ── */
  drawTaalBtns(); drawLayBtns(); drawWheel(-1); drawBols(-1); drawDots(-1);

  /* ── events ── */
  box.addEventListener('click', e => {
    const tl = e.target.closest('[data-tl]');
    if (tl) { L.taal = tl.dataset.tl; save(); if (running) { stop(); start(); } drawTaalBtns(); drawWheel(-1); drawBols(-1); drawDots(-1); return; }

    const ly = e.target.closest('[data-lay]');
    if (ly) { L.lay = +ly.dataset.lay; save(); drawLayBtns(); drawDots(running ? -1 : -1); return; }

    const pl = e.target.closest('#ly-play');
    if (pl) { running ? stop() : start(); return; }
  });

  box.querySelector('#ly-bpm').addEventListener('input', function() {
    L.bpm = +this.value;
    box.querySelector('#ly-bpmv').textContent = L.bpm;
    matraMs = 60000 / L.bpm;
    save();
  });

  /* resize: redraw wheel */
  const ro = new ResizeObserver(() => { if (!running) drawWheel(-1); });
  ro.observe(cv);

  /* cleanup */
  box._destroy = () => { alive = false; stop(); ro.disconnect(); };
};
