'use strict';
const APP_VER = 'v225 · 11 Dec 2026';
/* ============ helpers ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const fmt = s => { s = Math.max(0, Math.round(s)); return pad(Math.floor(s / 60)) + ':' + pad(s % 60); };
const rnd = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const uid = () => Math.random().toString(36).slice(2, 8);
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const midiName = m => NOTE_NAMES[m % 12] + (Math.floor(m / 12) - 1);
const midiHz = m => 440 * Math.pow(2, (m - 69) / 12);

/* ============ swara data (index = semitone from Sa) ============ */
const SW = [
  { s: 0, n: 'Sa', k: 'stable', feel: 'STABLE · home. No pull at all, complete rest.' },
  { s: 1, n: 'Re♭', k: 'komal', feel: 'KOMAL RE · dark, heavy, tense (the colour of Bhairav / Todi).' },
  { s: 2, n: 'Re', k: 'pull', feel: 'PULLING · wants to fall to Sa or rise to Ga.' },
  { s: 3, n: 'Ga♭', k: 'komal', feel: 'KOMAL GA · sad, minor feel (Kafi / Bhairavi).' },
  { s: 4, n: 'Ga', k: 'restful', feel: 'RESTFUL · sweet, a light pause. Semi-stable.' },
  { s: 5, n: 'Ma', k: 'pull', feel: 'PULLING · hangs between Ga and Pa, wants to move on.' },
  { s: 6, n: 'Ma♯', k: 'tivra', feel: 'TIVRA MA · bright, restless, pushes toward Pa (Kalyan).' },
  { s: 7, n: 'Pa', k: 'stable', feel: 'STABLE · the second anchor. Open and steady.' },
  { s: 8, n: 'Dha♭', k: 'komal', feel: 'KOMAL DHA · heavy, aching (Bhairav / Bhairavi).' },
  { s: 9, n: 'Dha', k: 'pull', feel: 'PULLING · wants to fall to Pa.' },
  { s: 10, n: 'Ni♭', k: 'komal', feel: 'KOMAL NI · soft, open, a little bluesy.' },
  { s: 11, n: 'Ni', k: 'pull', feel: "PULLING · desperate to resolve to Sa' (leading tone)." }
];
// unstable swara -> where it wants to resolve (semitone)
const TEND = {
  1:  { to: 0,  txt: "Re♭ → Sa",        grp: 'komal', feel: 'Yearning, dark grief — like falling into shadow', raag: 'Bhairav, Todi, Marwa' },
  2:  { to: 0,  txt: "Re → Sa (ya Ga)", grp: 'pull',  feel: 'Restless, wants to settle — neither here nor there', raag: 'Bilawal, Yaman, Bhimpalasi' },
  3:  { to: 4,  txt: "Ga♭ → Ga",        grp: 'komal', feel: 'Tender sadness, longing — the minor third ache', raag: 'Kafi, Bhairavi, Darbari' },
  5:  { to: 4,  txt: "Ma → Ga (ya Pa)", grp: 'pull',  feel: 'Suspended, floating — needs to land somewhere', raag: 'Bilawal, Bhairavi, most raags' },
  6:  { to: 7,  txt: "Ma♯ → Pa",        grp: 'tivra', feel: 'Bright, urgent, electric — sharp push toward Pa', raag: 'Yaman, Kalyan, Yaman Kalyan' },
  8:  { to: 7,  txt: "Dha♭ → Pa",       grp: 'komal', feel: 'Heavy, aching, bowed — sinks back to Pa', raag: 'Bhairav, Bhairavi, Darbari Kanada' },
  9:  { to: 7,  txt: "Dha → Pa",        grp: 'pull',  feel: 'Smooth pull downward — gravity toward Pa', raag: 'Bilawal, Yaman, Khamaj' },
  10: { to: 12, txt: "Ni♭ → Sa'",       grp: 'komal', feel: 'Open, wistful — a gentle lean toward home', raag: 'Khamaj, Bhairavi, Kafi' },
  11: { to: 12, txt: "Ni → Sa'",        grp: 'pull',  feel: 'Intense pull — the classic leading tone, must resolve up', raag: 'Bilawal, Yaman, Bhairav' }
};
// name of any semitone (negative = mandra '.', >=12 = taar "'")
const swName = s => { const r = Math.round(s); const p = ((r % 12) + 12) % 12; return SW[p].n + (r < 0 ? '.' : r >= 12 ? "'" : ''); };

/* ============ stage definitions (from the PPT) ============ */
const STAGES = [
  {
    id: 'breath', n: 1, short: 'BREATH', name: 'Breathing & Pranayama', min: 5,
    goal: 'Breath awareness, comfort and coordination',
    ex: [
      { name: 'Anulom Vilom', min: 2, desc: 'Gentle alternate-nostril breathing. Relaxed, controlled airflow.' },
      { name: 'Kapalbhati (optional)', min: 1, desc: 'Only if familiar and appropriate. Never force the breath.' },
      { name: 'Vocal breathing', min: 2, desc: 'Silent inhalation; sustained S/F exhalation; gentle rhythmic pulses.' }
    ],
    focus: [
      'Kandhe dheele rakho. Saans neeche (belly / lower ribs) tak jaaye, chest upar na uthe.',
      'Inhale silent ho. Awaaz ya jhatka nahi.',
      'Exhale patla aur barabar (even). Beech me toot na jaaye.',
      'Kapalbhati sirf tab jab comfortable ho. Chakkar aaye to turant ruko.',
      'Jaw aur gala relaxed. Chehra dheela.'
    ]
  },
  {
    id: 'stable', n: 2, short: 'STABLE NOTE', name: 'Hold Your Sur', min: 5,
    goal: 'Stable, repeatable pitch and vocal production',
    ex: [
      { name: 'Establish Sa', min: 1, desc: 'Set Sa with the tanpura or a keyboard.' },
      { name: 'Sustain with eyes closed', min: 1, desc: 'Hold the note with your eyes closed.' },
      { name: 'Listen for pitch drift and wobble', min: 1, desc: 'Is the note drifting up or down? Any unwanted wobble?' },
      { name: 'Adjust jaw opening, vowel, breath texture', min: 1, desc: 'Try changing jaw, vowel (aa / oo) and breath texture.' },
      { name: 'Find the most effortless stable sound', min: 1, desc: 'Find the stable sound that takes the least effort.' }
    ],
    focus: [
      'Sa pe pitch drift sunna: upar ya neeche khisakta hai?',
      'Aankhein band. Drone aur teri awaaz ka "beat" (wobble) khatam hona chahiye.',
      'Jaw dheela, jeebh neeche. Vowel "aa" ya "oo" try karo.',
      'Awaaz zor se nahi. Easy awaaz jo dobara repeat ho sake.',
      'Start se end tak tone ek jaisi rahe.'
    ]
  },
  {
    id: 'sovt', n: 3, short: 'SOVT', name: 'SOVT & Resonance', min: 5,
    goal: 'Easier, more resonant voice. Compare BEFORE vs AFTER.',
    ex: [
      { name: '1 · Straw bubbles in water', min: 0.5, sec: 45, desc: 'Even bubbles through a straw in water.', how: 'Fill a cup with 2-3 cm of water and put the straw in (not touching the bottom). Blow even bubbles with a gentle breath. Belly softly in, cheeks and jaw relaxed.', tip: 'Bubbles even and continuous. Not too strong, not stop-start.' },
      { name: '2 · Straw "oo" on Sa', min: 0.5, sec: 30, ref: 0, desc: '"oo" on Sa while making bubbles.', how: 'Voice Sa while making bubbles. Keep a tight lip seal on the straw so no air leaks through the nose. Feel the vibration around cheeks and lips.', tip: 'Light voice. No squeeze in the throat, buzz forward (lips / face).' },
      { name: '3 · Straw siren (glides)', min: 0.5, sec: 45, glide: 'a', desc: 'Low to high and back, smooth.', how: 'Glide on "oo" through the straw from low to high pitch, then back down. Use the glide button to hear the reference and follow it.', tip: 'No jerks or cracks in the middle. If the voice breaks, shrink the range.' },
      { name: '4 · Straw volume swell', min: 0.5, sec: 30, ref: 0, desc: 'Soft to loud to soft.', how: 'Start very softly on Sa, slowly get louder, then back to soft. Support the breath from the belly.', tip: 'No strain in the neck. Bubbles can grow bigger, but stay in control.' },
      { name: '5 · Lip trill on Sa', min: 0.5, sec: 30, ref: 0, desc: 'Lip buzz (brrr) on Sa.', how: 'Keep the lips loose and voice Sa with a "brrr". You may support the lips lightly with a finger near the cheeks.', tip: 'If the trill breaks, even out the breath pressure. Do not force it.' },
      { name: '6 · Lip trill glide', min: 0.5, sec: 45, glide: 'b', desc: 'Sa → Sa\' → Sa on a lip trill.', how: 'Glide the full octave on a lip trill: Sa to Sa\' and back. Stay in a comfortable range.', tip: 'Do not tighten the throat going up. Keep the voice light at the top too.' },
      { name: '7 · Tongue trill (rolled R)', min: 0.5, sec: 30, ref: 0, desc: 'Tongue trill (rrr).', how: 'Place the tongue just behind the upper teeth, roll "rrr" and hold on Sa. If it will not roll, do a lip trill or straw instead. Never force it.', tip: 'Tongue and jaw both loose. Do not tense the tongue root (near the throat).' },
      { name: '8 · Humming "mm" → "aa"', min: 0.5, sec: 40, ref: 0, desc: 'From hum to an open vowel.', how: 'Close the lips lightly and hum "mmm" on Sa, feeling the buzz in nose and face. Then open to "aa" without losing the buzz.', tip: 'Keep the same forward buzz on "aa". Throat open, jaw loose.' },
      { name: '9 · Voiced fricatives V / Z / ZH', min: 0.5, sec: 40, ref: 0, desc: 'VVV, ZZZ, ZhZhZh on Sa.', how: 'Hold "vvv" (teeth on lip), then "zzz", then "zhzhzh" on Sa with voice. Air and voice should run together.', tip: 'Stay voiced. Not just an airy sss, there must be a buzz too.' },
      { name: '10 · Alankar on straw / lip trill', min: 0.5, sec: 60, ref: 0, desc: 'Sa Re Ga Re Sa on a straw or trill.', how: 'Keep the tanpura on. Sing a simple alankar (Sa Re Ga Re Sa, Sa Re Ga Ma Pa Ma Ga Re Sa) on a straw or lip trill. Slow first, then a little faster. You can also use the generator in the ALANKAR tab.', tip: 'Every swara clear and in tune, and the buzz must not break in between. This links SOVT to real singing.' }
    ],
    focus: [
      'Straw / lip trill me airflow steady. Lips aur gaal relaxed.',
      'Pitch glide smooth ho. Koi jhatka ya crack nahi.',
      'Gale me squeeze nahi. Effort kam, vibration (lips / chehre me buzz) zyada.',
      'BEFORE vs AFTER compare: stability, tone, effort.',
      'Straw pe lips ka seal tight, naak se hawa na nikle.',
      'Dard, sookhapan ya chakkar ho to ruko, paani piyo.'
    ]
  },
  {
    id: 'alankar', n: 4, short: 'ALANKAR', name: 'Alankars & Beats', min: 10,
    goal: 'Pitch accuracy + creativity + rhythmic independence',
    ex: [
      { name: 'Ascending alankars', min: 3, desc: '1 2 3 | 2 3 4 | 3 4 5 → Sa Re Ga | Re Ga Ma | Ga Ma Pa' },
      { name: 'Reverse alankars', min: 3, desc: '3 2 1 | 4 3 2 | 5 4 3 → Ga Re Sa | Ma Ga Re | Pa Ma Ga' },
      { name: 'Add the beat', min: 4, desc: 'Tanpura for pitch, metronome for rhythm. Clap every / alternate beat. Double / halve subdivisions. Triplets and new patterns.' }
    ],
    focus: [
      'Pehle slow, phir tempo badhao. Accuracy > speed.',
      'Har note ko Sa se distance se pehchano, sirf naam se nahi.',
      'Tanpura ke saath note "lock" hona chahiye.',
      'Note ka start beat pe ho. Clap karte hue gao.',
      'Unstable notes (Re, Ma, Dha, Ni) pe khaas dhyan. Resolve hone ki tendency feel karo.'
    ]
  },
  {
    id: 'ear', n: 5, short: 'EAR TRAINING', name: 'Ear Training', min: 5,
    goal: 'Recognise the feel of every swara. Catch fast phrases and sing without hearing first.',
    ex: [
      { name: 'Find the Sur', min: 2, desc: 'Listen to a note and name the swara (with the drone).' },
      { name: 'Fast phrases', min: 2, desc: '3-note phrases. Raise the speed gradually.' },
      { name: 'Sing the Sur', min: 1, desc: 'Hear the name, sing it without hearing the note, then check.' }
    ],
    focus: [
      'Pehle "feel": stable (Sa Pa Ga) ya pulling (Re Ma Dha Ni)?',
      'Note sunke andar gao (audiate), phir bahar gao.',
      'Interval Sa se feel karo. Drone hamesha chalu.',
      'Fast phrase me har note nahi. Pehle shape (upar / neeche), phir detail.',
      '90% sahi ho tabhi speed badhao.'
    ]
  },
  {
    id: 'song', n: 6, short: 'SONG', name: 'Song / Swaramalika of the Week', min: 5,
    goal: 'One piece, seven days. Listen → sing → record → refine.',
    ex: [
      { name: 'Piece of the week', min: 5, desc: 'Day 1 listen · 2 sing & record · 3 review · 4 correct & re-record · 5 refine · 6 expression · 7 final recording.' }
    ],
    focus: [
      'Pehle sunna, phir swara nikalna, phir gaana.',
      'Recording sunke apni galtiyan khud note karo.',
      'Saans ki jagah pehle se mark karo.',
      'Last 2 din expression: dynamics, meend, bhaav.'
    ]
  },
  {
    id: 'learn', n: 7, short: 'LEARN', name: 'Music Theory', min: 0,
    goal: 'Note feel, chords, functions, progressions and genres — the grammar of music',
    ex: [
      { name: 'Note Feel & Resolution', min: 0, desc: 'Every swara\'s emotional colour and where it wants to resolve.' },
      { name: 'Chords', min: 0, desc: 'Triads, 7ths, 9ths — hear and feel each type.' },
      { name: 'Chord Functions', min: 0, desc: 'Tonic, subdominant, dominant, secondary dominant.' },
      { name: 'Progressions', min: 0, desc: 'Common patterns across genres — hear them in context.' },
      { name: 'Genres', min: 0, desc: 'Hindustani, Carnatic, Blues, Jazz, Pop, Rock, Folk, Funk.' }
    ],
    focus: []
  }
];
const stageById = id => STAGES.find(s => s.id === id);

/* ============ TIPS (har section ke liye) ============ */
const TIPS = {
  all: [
    'Riyaz se pehle halka warm-up, aur baad me cool-down. SOVT (straw, lip trill, hum) warm-up aur cool-down dono me kaam aata hai.',
    'Roz thoda (20-30 min) 2 ghante ek din se behtar hai. Regular rehna sabse zaroori hai.',
    'Paani ghoont ghoont ke piyo, poore din. Bahut thanda paani ya zyada chai / coffee riyaz se pehle avoid karo.',
    'Gala saaf karne (khakharna) ki aadat mat daalo. Uski jagah paani ka ek ghoont ya halka hum.',
    'Dard, jalan, awaaz bhaari ya phat jaye to ruko. Zabardasti mat gao. Hoarseness kuch hafte tak na jaye to ENT / voice doctor ko dikhao.',
    'Posture: seedhe baitho ya khade ho, kandhe dheele, gardan lambi, jaw aur jeebh dheele.',
    'Neend, aaram aur raat ko bahut der se bhaari khana, dono awaaz par asar daalte hain.',
    'Apni awaaz ki comfortable range me Sa chuno. Bahut ooncha Sa rakhoge to gala kasega.',
    'Hafte me ek baar riyaz record karo aur purani recording se compare karo. Improvement wahin dikhta hai.',
    'Headphones lagao jab tanpura aur mic dono chal rahe ho, warna pitch detection bigad jata hai.',
    'Har session ke baad notes likho: kya feel hua, kya improve hua, kal kya theek karna hai.'
  ],
  breath: [
    'Saans neeche (pet aur neeche ki pasliyon) tak jaye. Chest aur kandhe upar na uthein.',
    'Inhale silent aur dheela. Awaaz ya jhatka aaye to kandhe ya gala tight hai.',
    'Exhale patla aur barabar. Shuruaat me zyada hawa kharch mat karo.',
    'Kapalbhati sirf tab jab aadat ho aur tabiyat theek ho. Chakkar aaye to turant ruko. BP, hernia ya pregnancy ho to pehle doctor se poocho.',
    'Anulom vilom me zor se saans mat kheencho. Dheere aur barabar.',
    'Pet bhara ho to pranayama mat karo. Khali pet ya halke khane ke baad karo.'
  ],
  stable: [
    'Tanpura ke saath Sa lagao aur aankhein band karke suno ki tumhari awaaz aur tanpura ke beech "beat" (wobble) to nahi.',
    'Note ko dhakka maar ke shuru mat karo. Dheere aur saaf shuru karo, aur end tak ek jaisa rakho.',
    '"aa" ya "oo" vowel try karo. Jis vowel me sabse kam mehnat lage wahi pakdo.',
    'Drift sunna seekho: pitch dheere dheere neeche ya upar to nahi ja raha? Aksar saans kam hone par neeche girta hai.',
    'Awaaz zor se nahi, repeat ho sake aisi chahiye. Aaj ka stable sur kal bhi utna hi easy lagna chahiye.',
    'Jaw ko bahut chaudha ya bahut tight mat rakho. Seedha, aaram wala khula.'
  ],
  sovt: [
    'SOVT ka matlab hai muh ko aadha band karke gaana (straw, lip trill, hum, V/Z). Isse awaaz ka pressure gale ke upar kam padta hai aur awaaz aasan ho sakti hai.',
    'Straw me tight lip seal zaroori hai. Seal dheela hoga to hawa leak hogi aur fayda kam hoga.',
    'Naak se hawa na nikle. Naak se leak ho to resistance gadbad ho jata hai.',
    'Paani wali straw me shuruaat me paani ki gehrai kam rakho (1-3 cm). Gehrai badhne se resistance badhta hai.',
    'Patli straw (lagbhag 3.5 mm) research me sabse consistent pressure deti hai. Bahut chaudi straw se resistance kam ho sakta hai.',
    'Awaaz halki aur aaram wali rakho. SOVT me zor se gaane ki zaroorat nahi.',
    'NHS ke mutabik lagbhag 5 minute, din me 3-5 baar kaam karta hai. Warm-up, cool-down ya awaaz "reset" karne ke liye bhi use karo.',
    'Lagataar kai second hum ya trill karte hue chakkar aaye to ruko. Zyada saans bahar nikalne se aisa ho sakta hai.',
    'Straw hata ke bhi wahi forward buzz aur khula gala banaye rakho. Yehi asli maqsad hai.',
    'Straw ya cup roz saaf rakho. Sirf apna use karo.',
    'Sa ke retest se BEFORE vs AFTER compare karo: stability, tone aur effort me kitna farak aaya.'
  ],
  alankar: [
    'Pehle slow, phir tempo badhao. Accuracy speed se pehle.',
    'Tanpura ke saath har swara "lock" hona chahiye. Beech me tanpura band karke mat practice karo.',
    'Beat pe note shuru karo. Clap ya metronome ka saath do.',
    'Re, Ma, Dha, Ni (jo unstable lagte hain) pe zyada dhyan do aur unki resolve hone ki tendency feel karo.',
    'Alankar ke beech me saans ki jagah pehle se tay karo. Phrase ke beech me saans mat toddo.',
    'Rhythm badalte raho (double, triplet, syncopated). Pitch pakki hone ke baad hi rhythm aur dynamics ke saath khelo.',
    'Dynamics (p, mp, mf, f) me bhi sur nahi hilna chahiye. Halki awaaz me aksar sur neeche chala jata hai.'
  ],
  ear: [
    'Pehle "feel" pehchano: stable (Sa Pa Ga) ya pulling (Re Ma Dha Ni). Phir naam pakdo.',
    'Tanpura hamesha chalu rakho. Note ko Sa ke relation me sunna hai, akele me nahi.',
    'Note suno, andar gao (audiate), phir bahar gao. Kaan aur awaaz saath train hote hain.',
    'Fast phrase me har note ki jagah pehle shape pehchano (upar, neeche, ek jagah rukta hua), phir detail.',
    'Speed tabhi badhao jab lagbhag 90% sahi aa raha ho. Warna dheere ya chhote phrases pe wapas aao.',
    'Roz thoda karo (5-10 min). Kam time par roz, lamba kabhi kabhi se behtar.',
    'Galat jawab ke baad sahi note aur apna jawab dono suno. Fark sunna hi training hai.'
  ],
  song: [
    'Pehle gaana ya swaramalika kai baar suno, phir swara nikalo, phir gao.',
    'Pehle slow tempo me, tanpura ke saath gao. Tez tabhi jab swara pakke ho.',
    'Apni recording sunke galtiyan khud note karo (pitch, saans, rhythm).',
    'Saans ki jagah pehle se mark kar lo.',
    'Aakhri 2 din expression pe dhyan do: dynamics, meend, bhaav.',
    'Ek hafte me ek hi piece. Alag alag gaane ek saath mat uthao.'
  ]
};
const TIP_SOURCES = [
  ['NHS (Cambridge University Hospitals): Semi-occluded vocal tract exercises', 'https://cuh.nhs.uk/patient-information/semi-occluded-vocal-tract-exercises'],
  ['PubMed Central: Oral pressures in semi-occluded vocal tract gestures (straw sizes)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4970513']
];

/* ============ state ============ */
const KEY = 'riyaz-trainer-v1';
function defaults() {
  return {
    v: 4,
    cfg: {
      sa: 50, inst: 'harmonium', theme: 'soft~violet~dark', mode: 'dark', drone: { vol: 0.5, tune: 'Pa', useFile: false, file: '', real: true }, lf: { on: false, auto: true, last: 0 }, look: { head: 'theme', body: 'theme', size: 1, motion: 'subtle' }, sync: { clientId: '', auto: false, consented: false, last: 0, lastRemote: 0 }, metro: { bpm: 80, sub: '1', bar: 4, taal: 'click' }, midi: { sound: true, answer: true, id: '' }, inv: false,
      routine: STAGES.filter(s => s.id !== 'learn').map(s => ({ id: s.id, on: s.id !== 'ear', min: s.min }))
    },
    ex: {}, focus: {}, days: {}, best: { breath: 0 },
    alank: { thaat: 'bilawal', lo: 0, hi: 7, pat: '1 2 3', patLen: 0, dir: 'both', rhythm: 'even', dyn: 'flat', rest: '0', bpm: 80, click: true, loop: true, gap: 1, auto: false, hold: true, groups: 3, saved: [] },
    ear: { set: [0, 2, 4, 5, 7, 9, 11], stats: {}, sing: { c: 0, t: 0 }, ms: 700, len: 3, adapt: true, hist: [], octave: false, auto: true, mode: 'find', startSa: false },
    song: { cur: null, items: {} },
    tips: {}, quick: [], tracks: { list: [], cur: 0, loop: 'off', vol: 80, rate: 1 }
  };
}
function merge(a, b) {
  if (b === undefined || b === null) return a;
  const isO = v => v && typeof v === 'object' && !Array.isArray(v);
  if (!isO(a) || !isO(b)) return b;
  const o = Object.assign({}, a);
  for (const k in b) o[k] = (k in a && isO(a[k]) && isO(b[k])) ? merge(a[k], b[k]) : b[k];
  return o;
}
function copyEx(st) { return st.ex.map(e => Object.assign({ id: uid() }, e)); }
function load() {
  let j = null;
  try { j = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { j = null; }
  const s = merge(defaults(), j || {});
  if (j && (j.v || 1) < 2) { delete s.ex.sovt; delete s.focus.sovt; }
  if (j && (j.v || 1) < 3) { const er = s.cfg.routine.find(x => x.id === 'ear'); if (er) er.on = false; }
  if (j && (j.v || 1) < 4) { // texts switched to English: refresh default exercise wording (matched by name)
    STAGES.forEach(st => (s.ex[st.id] || []).forEach(e => { const d0 = st.ex.find(x => x.name === e.name); if (d0) { e.desc = d0.desc; if (d0.how) e.how = d0.how; if (d0.tip) e.tip = d0.tip; } }));
  }
  if (s.cfg.inv) { s.cfg.theme = 'night'; s.cfg.inv = false; }
  if (!j || (j.v || 1) < 5) { s.cfg.theme = 'studio~gold~dark'; s.cfg.mode = 'dark'; }   // v5: STUDIO rack is the new default look
  if (j && (j.v || 1) < 6 && s.cfg.theme === 'studio~amber~dark') s.cfg.theme = 'studio~gold~dark';   // v6: STUDIO + GOLD is the default
  if (!j || ((j.v || 1) < 8 && (s.cfg.theme === 'studio~gold~dark' || s.cfg.theme === 'soft-ink'))) { s.cfg.theme = 'soft~led~dark'; s.cfg.mode = 'dark'; }   // v8: BENTO + LED RED Dark is the default look
  if (!j || ((j.v || 1) < 10 && (s.cfg.theme === 'soft~led~dark' || s.cfg.theme === 'paper~gold~light'))) { s.cfg.theme = 'soft~violet~dark'; s.cfg.mode = 'dark'; }   // v10: SOFT BENTO + AURORA (dark) is the default look
  s.v = 10;
  STAGES.forEach(st => {
    if (!Array.isArray(s.ex[st.id])) s.ex[st.id] = copyEx(st);
    if (!Array.isArray(s.focus[st.id])) s.focus[st.id] = st.focus.slice();
    if (st.id !== 'learn' && !s.cfg.routine.some(r => r.id === st.id)) s.cfg.routine.push({ id: st.id, on: st.id !== 'ear', min: st.min });
  });
  s.cfg.routine = s.cfg.routine.filter(r => r.id !== 'learn');
  return s;
}
/* perceptual volume: below the 'normal' setting the gain falls ~2.2 power so the first half of every slider is audible (a linear gain feels dead until ~50%) */
window.volCurve = (v, ref) => { const r = Math.max(0, v / (ref || 0.7)); return r >= 1 ? r : Math.pow(r, 2.2); };
let S = load();
if (S.cfg && S.cfg.lang == null) S.cfg.lang = 'en'; /* English by default (Hinglish stays one tap away in Settings) */
if (S.cfg && (!S.cfg.tour || typeof S.cfg.tour !== 'object')) S.cfg.tour = { lang: S.cfg.lang === 'en' ? 1 : 0, seen: false };
let _sv = 0;
function save() {
  S.updated = Date.now();
  clearTimeout(_sv);
  _sv = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { console.warn('save failed', e); } if (typeof syncAfterSave === 'function') syncAfterSave(); }, 250);
}
window.addEventListener('beforeunload', () => { if (window.__noUnloadSave) return; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } });

function D(k) { k = k || dkey(); return S.days[k] || (S.days[k] = { done: {}, secs: {}, ex: {}, notes: {}, chk: {}, sovt: null }); }
const daySecs = k => { const x = S.days[k]; return x ? Object.values(x.secs).reduce((a, b) => a + b, 0) : 0; };
function dayActive(k) { const x = S.days[k]; if (!x) return false; return Object.values(x.done).some(Boolean) || daySecs(k) >= 60; }
function streak() {
  let n = 0; const d = new Date();
  if (!dayActive(dkey(d))) d.setDate(d.getDate() - 1);
  while (dayActive(dkey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
/* ---- Riyaz sessions: a day can hold several sittings. d.sessions=[{id,t,name,secs:{},notes:{stage:{feel,improve,next,rating}}}], d.cur=id.
   d.notes stays as the merged "latest per stage" view so older readers keep working. ---- */
const hasNote = n => !!(n && (n.feel || n.improve || n.next || n.rating));
function sessList(d) {
  d = d || D();
  if (!d.sessions) {
    d.sessions = [];
    const any = Object.keys(d.notes || {}).some(k => hasNote(d.notes[k])) || Object.keys(d.secs || {}).length;
    if (any) { const id = 's' + Date.now().toString(36); d.sessions.push({ id: id, t: Date.now(), name: '', secs: Object.assign({}, d.secs || {}), notes: JSON.parse(JSON.stringify(d.notes || {})) }); d.cur = id; }
  }
  return d.sessions;
}
function sessNew(d, name) {
  d = d || D(); sessList(d);
  const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4);
  d.sessions.push({ id: id, t: Date.now(), name: name || '', secs: {}, notes: {} }); d.cur = id; save(); return d.sessions[d.sessions.length - 1];
}
function sessCur(d) {
  d = d || D(); const l = sessList(d);
  return l.find(x => x.id === d.cur) || l[l.length - 1] || sessNew(d);
}
function sessSync(d) {
  d = d || D(); const nn = {};
  sessList(d).forEach(se => Object.keys(se.notes || {}).forEach(k => { if (hasNote(se.notes[k])) nn[k] = Object.assign({ feel: '', improve: '', next: '', rating: 0 }, se.notes[k]); }));
  d.notes = nn;
  const ss = {}; d.sessions.forEach(se => Object.keys(se.secs || {}).forEach(k => { if (se.secs[k] > 0) ss[k] = (ss[k] || 0) + se.secs[k]; }));
  d.secs = ss;
}
function sessNote(id, d) { const se = sessCur(d); return se.notes[id] || (se.notes[id] = { feel: '', improve: '', next: '', rating: 0 }); }
const sessLabel = (se, i) => se.name || ('Session ' + (i + 1));
function logSecs(id, s) {
  const d = D(); s = Math.max(0, Math.round(s)); d.secs[id] = (d.secs[id] || 0) + s;
  if (s) { let se = sessCur(d); if (se.complete) se = sessNew(d); se.secs[id] = (se.secs[id] || 0) + s; }
  save();
}
function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: type || 'application/json' }));
  a.download = name; document.body.appendChild(a); a.click(); a.remove();
}

/* tiny, safe markdown for notes: **bold**, _italic_ / *italic*, `code`, [text](https://link), - / * lists, line breaks */
function mdLite(src) {
  const e = String(src || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const inl = t => t.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])[_*]([^_*\n]+)[_*](?=[\s).,!?]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  const out = []; let list = null;
  e.split('\n').forEach(line => {
    const ck = line.match(/^\s*(?:[-*]\s+)?\[([ xX])\]\s*(.*)$/), m = line.match(/^\s*[-*\u2022]\s+(.*)$/);
    if ((ck && !ck[2].trim()) || (m && !m[1].trim())) return;
    if (ck || m) { list = list || []; list.push(ck ? '<li class="ck"><span class="mdck' + (ck[1] !== ' ' ? ' on' : '') + '"></span>' + inl(ck[2]) + '</li>' : '<li>' + inl(m[1]) + '</li>'); }
    else { if (list) { out.push('<ul>' + list.join('') + '</ul>'); list = null; } if (line.trim()) out.push(inl(line)); }
  });
  if (list) out.push('<ul>' + list.join('') + '</ul>');
  return out.join('<br>').replace(/<br>(<ul>)/g, '$1').replace(/(<\/ul>)<br>/g, '$1');
}

/* prevent background page scroll on mobile while any modal, sheet, drawer or mobile audio dock is open */
(function () {
  let sy = 0, sx = 0;
  const hasModal = () => document.querySelector('.dlg-back:not(.out), .ts-sheet.on:not([hidden]), body.nav-open, body.touring') || (window.innerWidth <= 720 && document.querySelector('#dock.open'));
  const canScroll = (el, dy, dx) => {
    for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (p.classList && (p.classList.contains('dlg-back') || p.classList.contains('ts-back'))) break;
      const cs = getComputedStyle(p);
      if (Math.abs(dy) >= Math.abs(dx) && /(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) {
        if ((dy > 0 && p.scrollTop > 0) || (dy < 0 && p.scrollTop + p.clientHeight < p.scrollHeight - 1)) return true;
      }
      if (Math.abs(dx) > Math.abs(dy) && /(auto|scroll)/.test(cs.overflowX) && p.scrollWidth > p.clientWidth + 1) {
        if ((dx > 0 && p.scrollLeft > 0) || (dx < 0 && p.scrollLeft + p.clientWidth < p.scrollWidth - 1)) return true;
      }
    }
    return false;
  };
  document.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    sy = e.touches[0].clientY; sx = e.touches[0].clientX;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (e.touches.length !== 1 || !hasModal()) return;
    if (e.target.closest && e.target.closest('input[type="range"]')) return;
    const dy = e.touches[0].clientY - sy, dx = e.touches[0].clientX - sx;
    if (!canScroll(e.target, dy, dx)) e.preventDefault();
  }, { passive: false });
})();
