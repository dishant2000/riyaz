/* Tooltips + small "i" buttons that explain controls across the app */
const INFO_LABEL = [
  [/^SA$/, 'SA (shadja) is your home note. Pick the pitch that suits your voice; the tanpura, pitch meter, ear training and every swara are measured from it.'],
  [/^VOL$/, 'Volume of the tanpura drone.'],
  [/^TAAR$/, 'First string of the tanpura: Pa (most ragas) or Ma (ragas without a pure Pa).'],
  [/^SOUND VOL$/, 'Volume of the instrument notes only (reference notes, keyboard, alankar). 70% is normal. MASTER knob controls everything.'],
  [/^METRO VOL$/, 'Volume of the metronome click or tabla. 70% is the normal loudness; go higher for louder, 0% is silent.'],
  [/^LANGUAGE$/, 'Hinglish or pure English for the whole app. The page reloads once when you change it.'],
  [/^STYLE$/, 'Overall look of the app: Studio, Brutal, Glass, Soft, Terminal, Paper or Vice. Changes shapes, borders and fonts.'],
  [/^COLOUR$/, 'Colour palette inside the chosen style.'],
  [/^MODE$/, 'Dark or light mode.'],
  [/^BPM$/, 'Tempo for the metronome and the alankar generator. For a taal, this is the speed of one matra.'],
  [/^TAAL$/, 'CLICK is a plain metronome. A taal plays a tabla theka (Teentaal, Keherwa...), tuned to your SA. The boxes show sam (X), khali (0) and tali.'],
  [/^BEAT$/, 'Subdivision of each metronome beat: half-time, double, triplet or quad. Only used with CLICK.'],
  [/^SOUND$/, 'The instrument used for reference notes and alankar playback: harmonium, grand piano, e-piano or synth.'],
  [/^TANPURA$/, 'Which tanpura sound to use: the real tanpura loop, the synth, or your own audio file.'],
  [/^THEME$/, 'Colour theme of the app. Pick whatever is easiest on your eyes.'],
  [/^THAAT/, 'The scale the alankar is built on. Each thaat has its own set of komal / tivra swaras.'],
  [/^FROM$/, 'Lowest note the alankar may use. (0) is SA; negative numbers go into the lower octave.'],
  [/^TO$/, 'Highest note the alankar may use. Keep it inside your comfortable range.'],
  [/^PATTERN( \(|$)/, 'Numbers are scale degrees counted from the start note (1 = start note). "1 2 3" means Sa Re Ga, then it shifts up one note and repeats: Re Ga Ma, and so on.'],
  [/^PATTERN LIBRARY/, 'Ready-made patterns. Pick one to fill the PATTERN box.'],
  [/^DIRECTION$/, 'ASCENDING climbs the scale; REVERSE plays each group backwards (3 2 1 | 4 3 2 ...) while climbing; DESCENDING comes down the scale; UP + DOWN does both.'],
  [/^RHYTHM$/, 'How long each note lasts. MIX picks a different rhythm for every group, which is great for surprise practice.'],
  [/^DYNAMICS$/, 'Loudness shape: p (soft), mp, mf, f (loud). The generator can swell and fade across the phrase. Sing it, do not just play it.'],
  [/^REST AFTER GROUP/, 'A short silence after each group of notes. Use it to breathe and to hear the next start note in your head.'],
  [/^TEMPO/, 'Speed of the alankar. This is the same tempo as the top-bar BPM. Start slow and add 10 BPM only when it is clean.'],
  [/^INPUT DEVICE/, 'The MIDI keyboard to listen to. It is picked automatically when one is found.'],
  [/^AUTO-NEXT/, 'After a correct answer the next question starts by itself.'],
  [/^RANDOM OCTAVE/, 'The note may sound an octave up or down, to train recognising swaras in any register.']
];
const INFO_BTN = [
  [/^START RIYAZ/, 'Starts the timer and walks you through every ON stage with a beep when the stage changes.'],
  [/^FIT TO 30/, 'Scales the minutes of the ON stages so the whole routine is about 30 minutes.'],
  [/^FIT TO 20/, 'Scales the minutes of the ON stages so the whole routine is about 20 minutes.'],
  [/^LIGHT DAY/, 'A 10-minute version of the routine for days with no energy. Keeps your streak alive.'],
  [/^MARK DONE/, 'Tick this stage as done for today (counts toward your streak).'],
  [/^PLAY SA|^PLAY /, 'Plays the reference note so you can match it.'],
  [/^REF /, 'Plays the reference note on the selected instrument.'],
  [/GLIDE/, 'Plays a smooth reference glide to follow with your voice.'],
  [/START MIC/, 'Turns on the microphone for the live pitch meter. Use headphones so the tanpura does not leak in.'],
  [/^NEXT NOTE/, 'Plays a new random note. Name its swara by feel, then tap the answer.'],
  [/FIND THE SUR/, 'Hear a note with the drone and name the swara.'],
  [/FAST PHRASE/, 'Hear a short fast phrase and tap its notes in order. Speed adapts to how you do.'],
  [/RESOLVE DRILL/, 'Unstable swaras (Re, Ma, Dha, Ni) want to fall to a stable one. Train that pull.'],
  [/SING THE SUR/, 'You see a swara name, sing it without hearing it first, then check against the mic.'],
  [/SURPRISE/, 'Builds a completely new random alankar (pattern, direction, rhythm, dynamics, rest) and plays it.'],
  [/RANDOM PATTERN/, 'Makes a new random pattern. It also picks a random direction unless KEEP MY DIRECTION is ticked.'],
  [/SHOW NOTATION/, 'Shows the alankar as notes without playing it.'],
  [/^SAVE/, 'Saves this alankar setup to the SAVED list so you can load it again.'],
  [/CONNECT GOOGLE/, 'Signs in to Google Drive (private app-data area only) so your data can sync between devices.'],
  [/SYNC NOW/, 'Merges the data on this device with Drive, keeping the days and notes from both.'],
  [/^UPLOAD/, 'Replaces the Drive copy with this device’s data.'],
  [/^DOWNLOAD/, 'Replaces this device’s data with the Drive copy.'],
  [/DISCONNECT/, 'Signs out of Drive sync on this device.'],
  [/EXPORT/, 'Downloads all your data as a backup file.'],
  [/^TANPURA (ON|OFF)/, 'Starts or stops the tanpura drone.'],
  [/^METRO (ON|OFF)/, 'Starts or stops the metronome (or the selected tabla taal).'],
  [/^TRACKS/, 'Opens the backing-track player (saved YouTube links).'],
  [/RESTORE ALL/, 'Brings back every default item you removed. Items you added stay.'],
  [/RESTORE REMOVED/, 'Shows the default items you removed so you can bring them back.'],
  [/SET SA FROM A KEY/, 'Press this, then press a key on your MIDI keyboard: that key becomes your SA.'],
  [/CONNECT KEYBOARD/, 'Asks the browser for MIDI access so your keyboard can talk to the app.']
];
const INFO_HEAD = [
  [/^TODAY.S STATUS/, 'Your streak and minutes at a glance.'],
  [/^ROUTINE PLANNER/, 'Choose which stages run in the timer, their order and minutes.'],
  [/^EXERCISES/, 'The exercises of this stage. Tick them off, remove ones you do not want, add your own. Removed defaults can be restored.'],
  [/^KEEP IN MIND/, 'Short reminders to hold in your head while practising this stage.'],
  [/^NOTES/, 'Write how it felt, what improved and what to fix next. The NOTES tab collects all of them.'],
  [/^CURRENT FOCUS/, 'The latest “for tomorrow” note of each stage.'],
  [/^QUICK NOTE/, 'A fast one-line note, tagged to a stage or kept general.'],
  [/^APPEARANCE/, 'How the app looks.'],
  [/^MIDI KEYBOARD/, 'Use a USB-MIDI keyboard to play notes, answer ear training and set SA.'],
  [/^PATTERN$|^1 · PATTERN/, 'Which notes and in what order.'],
  [/^2 · FEEL/, 'Rhythm, loudness and gaps: how the pattern is phrased.'],
  [/^3 · PLAYBACK/, 'Tempo, beats and looping.'],
  [/^BEFORE/, 'Do the same short test before and after the exercise to hear the difference.'],
  [/^10 SOVT/, 'Semi-occluded vocal tract exercises: straw, lip trill, hum. They make the voice easier and more resonant.'],
  [/^ONE-BREATH/, 'See how long you can keep singing the whole cycle on one breath.']
];
function infoDecorate(root) {
  root.querySelectorAll('button,.btn,summary').forEach(b => {
    if (b.title || b.classList.contains('info-i')) return;
    const t = (b.textContent || '').trim().toUpperCase().replace(/^[^A-Z0-9]+/, ''); if (!t) return;
    for (const r of INFO_BTN) if (r[0].test(t)) { b.title = r[1]; break; }
  });
  root.querySelectorAll('label,h2,h3,h4,legend').forEach(el => {
    if (el.dataset.inf) return;
    if (el.matches('.chkl') || el.closest('#tracks') || el.closest('.past') || el.closest('#nList')) return;
    el.dataset.inf = '1';
    let tx = ''; for (const n of el.childNodes) { if (n.nodeType === 3 && n.textContent.trim()) { tx = n.textContent.trim(); break; } if (n.nodeType === 1 && /^(B|SPAN|STRONG)$/.test(n.tagName) && n.textContent.trim() && !n.classList.contains('ic')) { tx = n.textContent.trim(); break; } }
    tx = tx.toUpperCase().replace(/^[^A-Z0-9]+/, ''); if (!tx) return;
    const rules = el.tagName === 'LABEL' ? INFO_LABEL : INFO_HEAD;
    for (const r of rules) {
      if (r[0].test(tx)) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'info-i'; b.setAttribute('data-noic', ''); b.dataset.t = r[1]; b.setAttribute('aria-label', 'What is this?'); b.textContent = 'i';
        if (el.tagName === 'LABEL') el.insertBefore(b, el.firstChild && el.firstChild.nextSibling ? el.firstChild.nextSibling : null); else el.appendChild(b);
        el.title = el.title || r[1];
        break;
      }
    }
  });
}
(function () {
  const pop = document.createElement('div'); pop.id = 'infoPop'; pop.hidden = true; pop.setAttribute('role', 'tooltip'); document.body.appendChild(pop);
  let cur = null;
  let ht = 0;
  const hide = () => { pop.hidden = true; cur = null; clearTimeout(ht); };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.info-i');
    if (!b) { if (!e.target.closest('#infoPop')) hide(); return; }
    e.preventDefault(); e.stopPropagation();
    if (cur === b) { hide(); return; }
    cur = b; pop.textContent = b.dataset.t; pop.hidden = false; clearTimeout(ht); ht = setTimeout(hide, Math.min(12000, 3500 + b.dataset.t.length * 45));
    const r = b.getBoundingClientRect(), pw = Math.min(300, window.innerWidth - 20);
    pop.style.width = pw + 'px';
    let x = Math.min(Math.max(10, r.left + r.width / 2 - pw / 2), window.innerWidth - pw - 10), y = r.bottom + 8;
    pop.style.left = x + 'px'; pop.style.top = y + 'px';
    const ph = pop.offsetHeight; if (y + ph > window.innerHeight - 10) pop.style.top = Math.max(10, r.top - ph - 8) + 'px';
  }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', hide, true);
})();
