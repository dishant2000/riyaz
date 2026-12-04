'use strict';
/* ============ GUIDE: simple daily-habit instructions ============ */
PAGES.guide = el => {
  const step = (n, t, d) => '<li class="gstep"><span class="gn">' + n + '</span><div><b>' + t + '</b><p>' + d + '</p></div></li>';
  const list = (arr, cls) => '<ul class="focus ' + (cls || '') + '">' + arr.map(x => '<li><span>' + (Array.isArray(x) ? '<b>' + esc(x[0]) + '</b> → ' + esc(x[1]) : esc(x)) + '</span></li>').join('') + '</ul>';
  el.innerHTML =
    '<section class="box hero"><div class="kicker">START HERE</div><h2>DAILY RIYAZ IN 3 STEPS</h2>' +
    '<ol class="gsteps">' +
    step(1, 'Open the TODAY tab → press START RIYAZ', 'Put on headphones. The tanpura does not start by itself: press the TANPURA button in the top bar. That is all.') +
    step(2, 'Follow the timer and sing', 'Each stage has its own timer and a beep when the stage changes. Just do the exercise shown on screen. Do not overthink it.') +
    step(3, 'Note how it felt', 'When a stage ends, a small sheet asks how it felt. One tap is enough. Past sittings live in the NOTES tab and the calendar on TODAY.') +
    '</ol><div class="row"><button class="btn hot big" id="tourGo" data-noic>\u25B6 START TOUR (1 min)</button><button class="btn" id="tourLang" data-noic></button></div>' +
    '<p class="mut">A short guided tour of the app. Default language is Hinglish.</p></section>' +

    '<section class="box"><h3>5 SIMPLE RULES TO BUILD THE HABIT</h3>' + list([
      'Same time every day, for example before your tea or after dinner. A fixed time means your brain stops negotiating.',
      'Minimum-effort day: if you do not feel like it, press LIGHT DAY (10 min). Keep the streak alive; being perfect is not required.',
      'Watch the streak: the TODAY tab shows DAY STREAK and a heatmap. Seeing an empty box feels bad, and that is what makes it work.',
      'For the first 7 days only follow the routine. Do not change settings or add new exercises.',
      'Once a week (say Sunday) read your old notes in the NOTES tab and compare two recordings.'
    ], 'tips') + '</section>' +

    '<section class="box"><h3>WHAT EACH TAB DOES</h3>' + list([
      ['TODAY', 'Today\'s plan, START RIYAZ, streak, changing minutes.'],
      ['1 BREATH', 'Breath pacer and a stopwatch for how long you can sing in one breath.'],
      ['2 STABLE NOTE', 'Hold Sa; the live meter shows how steady your pitch is.'],
      ['3 SOVT', '10 straw / trill / hum exercises. 4 are suggested each day (★ TODAY).'],
      ['4 ALANKAR', 'Random alankars with rhythm and dynamics. Press SURPRISE ME and sing.'],
      ['5 EAR TRAINING', 'Icebreaker: name the swara, fast phrases, resolve drill. It is OFF by default in the 30-minute routine; tick it in the TODAY planner or practise it separately here.'],
      ['6 SONG', 'One song or swaramalika at a time. Your own steps, swaras and recordings.'],
      ['NOTES', 'Every note from every stage in one place, with search, filters and a quick-note box.'],
      ['GUIDE / TIPS', 'This page, plus voice-care tips (you can edit, add and restore tips).'],
      ['SETTINGS', 'Backup, resetting exercises / points / tips, and optional Google Drive sync (same data on phone and laptop).']
    ]) + '</section>' +

    '<section class="box"><h3>THE TOP BAR AND BOTTOM PLAYER</h3>' + list([
      'TANPURA and METRO: one tap to switch on / off. On a phone the other settings are inside the settings button. Use the arrow button to minimize the top bar.',
      'TAAL: pick a tabla taal (Teentaal, Keherwa, Dadra, Rupak, Jhaptal, Ektaal) instead of a plain click. BPM is the speed of one matra, and the boxes show sam, khali and tali. The tabla is tuned to your SA.',
      'SA: pick it to suit your voice, from F up to C5. Whatever you can sing comfortably is right. If unsure, start from D or D# (lower voice) or F (average voice) and go lower if your throat tightens.',
      'SOUND: harmonium, grand piano, e-piano or synth. Keep whichever is easiest to hear.',
      'THEME: cream, sage, sky, lavender, night or GTA 6 vice sunset. Pick what is easy on your eyes.',
      'TANPURA: the real tanpura loop is the default. You can switch to the synth, or load your own tanpura file and match SA to its key.',
      'Bottom player: save YouTube backing tracks and play them from any tab. Tap the bar to open the full player with seek, -10 / +10, A-B repeat, loop, speed, volume and a search box. Tracks sync through Drive if sync is on.'
    ], 'tips') + '</section>' +

    '<section class="box"><h3>FIRST WEEK (SUGGESTED)</h3>' + list([
      'Days 1-2: only START RIYAZ from TODAY. Do not touch anything else.',
      'Days 3-4: watch the Stable Note meter. Focus on reducing wobble.',
      'Days 5-6: in Ear Training get Level 1 (Sa Ga Pa) to 90% correct, then Level 2.',
      'Day 7: pick a short song in the SONG tab, read the notes and make one recording.'
    ], 'tips') + '</section>' +

    '<section class="box"><h3>USING IT ON A PHONE</h3>' + list([
      'Open the link in Chrome → menu → "Install app" / "Add to Home screen". It then opens like an app.',
      'Allow the microphone for the mic tools (meter, Sing the Sur, recording).',
      'Always use headphones, otherwise the tanpura leaks into the mic and the pitch is read wrongly.',
      'The screen has to stay on while the timer runs. Put the phone down beside you and sing.',
      'To have the same data on phone and laptop, connect Google Drive in SETTINGS.',
      'YouTube backing tracks only play from an http(s) link, not from a local file.'
    ], 'tips') + '</section>' +

    '<section class="box"><h3>IF YOU GET STUCK</h3>' + list([
      'Voice will not come out / feels heavy: start with SOVT and do not force it.',
      'Cannot catch the pitch: raise the tanpura volume and lower SA into your range.',
      'Ear training feels hard: go back to Level 1 and use only 3 swaras.',
      'No motivation: press LIGHT DAY and do just 10 minutes.'
    ], 'tips') + '</section>' +

    '<section class="box"><a class="btn hot big" href="#today">GO TO TODAY →</a></section>';
  const lg = $('#tourLang', el), lab = () => { lg.textContent = TOUR.lang() ? 'LANGUAGE: ENGLISH' : 'LANGUAGE: HINGLISH'; };
  lab(); lg.onclick = () => { TOUR.setLang(TOUR.lang() ? 0 : 1); lab(); };
  $('#tourGo', el).onclick = () => TOUR.start(0);
};
