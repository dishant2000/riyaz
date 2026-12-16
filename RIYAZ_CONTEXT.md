# Riyaz Trainer — Agent Context File
*Use this to onboard a new Claude agent when continuing this project. LAST UPDATED: v235 · 16 Dec 2026*

---

## Project Identity

**Riyaz Trainer** — Indian classical singing practice PWA  
**Live URL:** https://dishant2000.github.io/riyaz/  
**Local dev:** http://localhost:8000 (run `python -m http.server 8000` from app dir)  
**App path on D: drive:** `D:\cluade-projects\riyaz-trainer\app\`  
**GitHub repo:** `dishant2000/riyaz` — branch `main` deploys to GitHub Pages  
**Branch for LAYA feature (not merged):** `laya-tool`

---

## Standing Rules (NEVER break these)

1. **Deploy to D: drive after every change** — use `device_commit_files` with `/mnt/user-data/outputs/`
2. **Push to GitHub only when user says "publish"** — `git push origin main` from repo root
3. **Calm, zen UX** — minimal text, no clutter, no emojis in UI
4. **Everything left-aligned**
5. **Test on phone (390×844) and desktop**
6. **Service worker version** — bump `riyaz-vNNN` in `sw.js` on every deploy to trigger UPDATE APP banner
7. **APP_VER** in `core.js` shown in ABOUT — keep in sync with sw.js version

---

## Current Version

**v235 · 16 Dec 2026**  
`sw.js`: `const V='riyaz-v235';`  
`core.js`: `const APP_VER = 'v235 · 16 Dec 2026';`  
**Logo (v215, final — replaces the v214 speaker):** ORBIT KNOB, flat line art, no text in the icon: a knurled rotary knob (ring + 40 fine ticks + accent pointer at 12 o'clock) with an orbit ellipse (rotated -20°, passes behind the knob at the top and in front at the bottom) and an accent moon on the orbit; 4 corner screw dots. Dark: bg #121215, lines #ECE9E3, muted #3A3A42, accent #7A8CFF. Light: bg #F3F0E9, lines #18171B, muted #CFC9BE, accent #FF5A36. `icon.svg` + all PNGs = dark; `icon-light.svg` = light. Header has both imgs (`.ic-dk` / `.ic-lt`); `applyTheme()` measures the `.logo` text colour and adds `.logo-lt` when it is dark, which swaps to the light icon.  
**App name (v213): SURLOK** ("world of notes": music as a universe + its library). **Logo (v214, final):** flat, minimal, no gradients: a speaker driver seen from the front (thick rubber surround, mesh over the cone, cone rings = orbits with a small moon, accent-blue planet as the dust cap), 4 corner screws, ONE knob centred at the bottom with an accent pointer. Colours: bg #121215, rim #2C2C33, cone #16161B, lines #ECE9E3, accent #7A8CFF. Icon and wordmark are separate: wordmark = Teko 600 "SURLOK" in ONE colour (header text colour, white on dark) — never two-tone. Teko ships in `fonts/teko-600.woff2` (in sw FILES), styled by `.logo span.logo-word` at the end of style.css. Files: `icon.svg`, `icon-192/512.png`, `icon-maskable-512.png` (80% safe zone, full-bleed), `apple-touch-icon.png`, cache-busted `?v=3`. Header markup `<span class="logo-word">SURLOK</span>`, title, manifest name/short_name, media-session title, README. **Internal ids were NOT renamed** (localStorage `riyaz-trainer-v1`, IndexedDB `riyaz`, sw cache `riyaz-vNNN`, Drive backup names, repo name) so nobody loses data. The word "riyaz" meaning practice stays in the UI.  
**Default theme (v212): SOFT BENTO + AURORA** (`theme: 'soft~violet~dark'`, `mode: 'dark'`; settings `v: 10`). load() moves anyone still on an old default (`soft~led~dark` or v210's `paper~gold~light`) to it once; index.html pre-paint and ui.js fallbacks use it too.

### Two copies of the code — keep them identical
Git tracks the **repo root** (`D:\cluade-projects\riyaz-trainer\*.js`) — that is what GitHub Pages serves.
`app\` is the local dev copy (`serve.bat` serves it). After every change, write the file to BOTH places.
(v205 found `app\tools.js` stale vs root — fixed by copying root → app.)

---

## Architecture

```
app/
  index.html       — loads all scripts in order
  core.js          — global state (S, STAGES, SW, TEND, TIPS), save/load, APP_VER
  audio.js         — WebAudio: drone, pluck, tone(), semiFreq(), saFreq(), ac()
  style.css        — all styles, single file
  sw.js            — service worker, FILES array, version key
  tools.js         — TOOLS.breath, TOOLS.stable, TOOLS.sovt (inline in tools.js)
  alankar.js       — TOOLS.alankar
  ear.js           — TOOLS.ear (5 modes: FIND, PHRASE, RESOLVE, SING, POCKET)
  song.js          — TOOLS.song
  guide.js         — TOOLS.guide
  learn.js         — TOOLS.learn (NEW in v194) — 5 tabs
  ui.js            — renders stages, calls TOOLS[st.id](box)
  ...many more
```

### Key Global State

```js
S.cfg.sa          // Sa MIDI note (default 60 = C4)
S.alank           // alankar state: { loop, groups, hi, lo, bpm, ... }
S.ear             // ear training state: { set, mode, stats, ms, ... }
saFreq()          // Hz of current Sa
semiFreq(n)       // Hz of Sa + n semitones
tone(freq, t, dur, vol)  // play a soft synth note
ac()              // get AudioContext
```

### TOOLS Pattern

```js
TOOLS.myTool = box => {
  // render into box.innerHTML
  // return cleanup fn: () => { /* stop timers, audio */ }
};
```

### STAGES Array (core.js)

Each stage has: `{ id, n, short, name, min, goal, ex[], focus[] }`  
Stages in order: breath(1), stable(2), sovt(3), alankar(4), ear(5), song(6), learn(7)  
ui.js calls: `TOOLS[stage.id](box)` — so naming must match exactly.

---

## Key Data Structures

### SW array (12 swaras, index = semitone from Sa)
```js
SW[0]  = { s:0,  n:'Sa',   k:'stable',  feel:'...' }
SW[1]  = { s:1,  n:'Re♭',  k:'komal',   feel:'...' }
// etc up to SW[11]
```

### TEND object (unstable note resolution map)
```js
TEND = {
  1: { to:0, txt:"Re♭ → Sa", grp:'komal', feel:'...', raag:'...' },
  2: { to:0, txt:"Re → Sa (ya Ga)", grp:'pull', feel:'...', raag:'...' },
  3: { to:4, txt:"Ga♭ → Ga", grp:'komal', feel:'...', raag:'...' },
  5: { to:4, txt:"Ma → Ga (ya Pa)", grp:'pull', feel:'...', raag:'...' },
  6: { to:7, txt:"Ma♯ → Pa", grp:'tivra', feel:'...', raag:'...' },
  8: { to:7, txt:"Dha♭ → Pa", grp:'komal', feel:'...', raag:'...' },
  9: { to:7, txt:"Dha → Pa", grp:'pull', feel:'...', raag:'...' },
  10:{ to:12,txt:"Ni♭ → Sa'", grp:'komal', feel:'...', raag:'...' },
  11:{ to:12,txt:"Ni → Sa'", grp:'pull', feel:'...', raag:'...' }
}
```

---

## LEARN Section (v196)

**File:** `learn.js` — PURE THEORY ONLY. No exercise targets, no routine, no "how to practice".  
**9 tabs (v208):** NOTES · CHORDS · FUNCTIONS · PROGRESSIONS · RHYTHM · GENRES · VOCAL · ELEMENTS · ANATOMY (indices 0–8, never renumber). **v212: shown in order `LRN_ORDER = [8,0,1,…,7]` (ANATOMY first) and LEARN opens on ANATOMY (`let tab = 8`).**  
**ANATOMY v209 changes:** UI is 5 tabs (Move parts · Sounds · Teacher · Crack · All parts); the stage (drawing + SING + pitch) is `position:sticky` so on phones it stays on screen while scrolling sliders (container query < 880px: one column, svg max 33vh, Graph/folds mini view hidden behind a 'Graph' chip). Info card lives at top of the side column (scroll-margin = sticky stage height). **TA ↔ CT:** new parts `ta` (thyroarytenoid) + `ct` (cricothyroid); drawing has cricoid ring, CT muscle, TA band under the fold, arytenoid, and the thyroid (`#vaThy`) tilts forward by `-9°×thick` around the cricothyroid joint (TP=[236,336]), stretching the fold. 'Crack' tab: glides from -3 to +14 semis — crack (TA holds then flips at +8.5 with a pitch blip), strain (TA dragged up: larynx↑, pressed), smooth mix (thickness smoothstep) — with a live TA/CT tug bar and status text. **Language:** own English/Hinglish switch (`rz_va_lang` in localStorage; default Hinglish when app lang is 'hi'). Strings: `HG` dict (short UI), `PH` (parts), `CUE_HG`, `HTML_HG/EN`, `HL` (hear lines). Root has `data-notr`; lang.js `fix()` now skips any element/text inside `[data-notr]`. **Sound:** highs cleaned (formant amps [1,.85,.42,.22,.11], wider upper bandwidths, tilt floor 0.6, twang peak 5 dB, high-shelf -4 dB @2.6k + lowpass 3.6k, breath noise band-passed @1.2k).  
**ANATOMY tab (v208) = new file `anatomy.js`** (loaded before learn.js; in sw.js FILES). `window.VocalAnatomy.mount(el)` returns a stop fn; learn.js mounts it into `#lrnAnatomy` in `draw()` when tab===8 and calls the stop fn on every redraw/tab switch and on unmount (`anatStop`). Self-contained: injects its own CSS (`#va-css`, classes `va-*`, uses theme vars, container query stacks layout under 880px). Content: SVG side view of head (parts: nasal, hard palate, velum, tongue, pharynx, epiglottis, twanger/AES, vocal folds, larynx, trachea, lips, jaw; tap = info card with Hindi name, sound effect, how to feel it, teacher cue), vocal-tract interior shading + resonance glows + airflow animation, vocal folds top-view animation, formant curve + live FFT canvas, sliders (source: fold thickness, closure, breath; filter: larynx, soft palate, tongue front/back + height, jaw, lips, twang), pitch slider (swara names), 5 vowels, 10 sound textures, 10 'Decode your teacher' ✗/✓ A/B cues, all-parts list. Synth = source–filter: PeriodicWave buzz (spectral tilt from folds) + breath noise → 5 parallel bandpass formants + nasal formant/notch + 3 kHz twang peak → MASTER (bypasses NOTEBUS 3.4k lowpass). `acoustics(state)` maps sliders → formants; `levelEst()` evens out loudness (tuned offline with node-web-audio-api: all presets within ~±2 dB except breathy, which is softer on purpose).  
**Music-as-a-language philosophy (v206, from user discussion + Victor Wooten's *The Music Lesson*):** Music is a language, learned by ingesting/jamming with experts, not drilling. Notes are 1 of 10 elements (Notes, Articulation, Technique, Feel, Dynamics, Rhythm, Tone, Phrasing, Space, Listening) — could be hundreds. No wrong notes: every out note is a half step from an in note; wrong→right = tension/release (beautiful, not bad); "massaging" notes; random-note practice. Data: `NO_WRONG` (fold `#lrnNoWrong` at top of NOTES tab, with `data-vseq` demos) and `ELEM_PANELS` (ELEMENTS tab, idx 7; the 10-element panel has `elems:1`, rows `#lrn-el-N` + status pills type `elem`, also fed into LearnDaily). Shared row renderer `lrnRow(it,id,fb)` + `panelListHtml(src,emptyMsg)` (VOCAL uses it too).  
**Demo buttons (v207):** a row item can have `seq` (one button) or `demos:[{seq,lbl,dur,step}]` (several). `seq` steps may be chords written `'0+1'` (notes sound together; volume auto-scaled by 1/√n). `dur` = note length in s (default 0.48), `step` = ms between steps (default 420). Rendered by `demoBtn()` as `data-vseq/data-vdur/data-vstep`; played by `playSeq(steps, btn, dur, stepMs)`.  
**Book chapters ingested so far:** Measure 2 Notes (v206 → NO_WRONG), Measure 3 Articulation/Duration (v207 → NO_WRONG 'Wrong octave, not wrong note' + ELEMENTS panel 'Articulation: The Life of a Note'). Next: Measure 4 Technique. Always paraphrase, never copy the book's text.  
**CHORD LAB is its own sidebar page since v205** — `learn.js` exposes `mountLearn(box, soloLab)`; `TOOLS.learn = mountLearn(box,false)`, `TOOLS.chordlab = mountLearn(box,true)`, and it splices `{id:'chordlab', label:'CHORD LAB'}` into `TABS` right after `learn` + defines `PAGES.chordlab`. Tab indices: RHYTHM=4, GENRES=5, VOCAL=6 (LearnDaily deep links use these). Lab has BPM input (30–240, ±10, `labMs = 60000/bpm`), Legato/Staccato toggle (`labArt`), extended custom intervals (Oct, 11, #11, 13) + presets `13th`, `All 7`, chips show swara names.  
*(Notes below about CHORD LAB as "tab 4" are pre-v205 history.)*

- **Kid-friendly WHAT / WHY intro card** (`.lrn-intro`) at top of every tab + emoji-free 3-state status pills (`New` / `Learning` / `Got it`, backward-compatible with old `lrn_feel_*` values).
- **NOTES** — grouped: Home & Anchor / Gentle Pulls / Soft-Sad (Komal) / Bright Lift (Tivra) with Octave switcher (`Lower · Mandra / Middle · Madhya / Upper · Taar`), Play button, and common ragas.
- **CHORDS** — split into **Core Chords (6)** upfront + **Colour & Jazz Chords (11)** inside collapsible `<details class="lrn-more">`, showing Whole/Half step (`W` / `H`) jumps + stack intervals (`M3 + m3`) + formula (`R · M3 · P5`).
- **FUNCTIONS** — 6 story roles (`Home`, `Out for a Walk`, `Cliffhanger`, `Parallel / Borrowed`, `Secondary Dominants`, `Deceptive & Loop Turns`), Indian/key parallels, and multiple playable demo pills (`.lrn-demo-btn`) with accurate `getChordIv` voicings.
- **PROGRESSIONS** — live chord-pill highlighting during playback + plain-English "Why it works".
- **CHORD LAB (`tab 4`)** — starts with a clean 4-slot empty bar grid (`.lrn-lab-slots`, expandable up to 8 via `+ Add bar`); clicking a filled slot auditions that chord while `×` removes only that slot, `↩ Undo` / `Clear` sit in the header, and `LAB_NEXT` highlights `Good next` chord pads below (`LAB_PALETTE` in `Home / Move / Tension / Plot Twist`). Includes `LAB_PRESETS` moods, live emotional journey arc (`labArc`), Loop + Slow/Medium/Fast speed, synced with `S.cfg.inst`.
- **RHYTHM** — 19 patterns with Category filter chips (`All / Hindustani / Carnatic / Western / Grooves`), WebAudio lookahead scheduler (`rhySched` on `AC.currentTime`), live BPM slider (`40–360`) + `±10` + presets (`60/90/120/180/240/300`), clap/count guide, accurate Sam (`2000Hz`/`0.62`), Tali (`1400Hz`/`0.42`), Khali (`800Hz`/`0.14`, hollow `.khali` dot), and normal beats (`800Hz`/`0.24`).
- **Playback & Sound** — `tone(freq, t, dur, vol, instOver)` in `audio.js` supports `warmpiano` (layered `BUF.piano` + `BUF.warmpad`), `softpiano` (`BUF.piano` with 900Hz felt lowpass), `warmpad`, `strings`, `vibes`, `epiano`, `harmonium`, etc., plus `killVoices(fade)` for smooth legato transitions. Audio Settings (`#instSel` in `index.html` & `ui.js`) exposes these warm instruments and `LEARN` (`learn.js`) syncs two-way with `S.cfg.inst`, awaits `loadInst()` before playback, adds a soft bass-octave root (`playVoiced`) + 80ms crossfade release, and shows a live `Scale (Sa)` banner (`.lrn-scale-note`) with `⚙ Sound & Scale` shortcut across `LEARN` pitch tabs (`NOTES`, `CHORDS`, `FUNCTIONS`, `PROGRESSIONS`, `CHORD LAB`) and `EAR TRAINING` (`#earGoAudio`).
- **Hinglish & English (`app/lang.js`)** — `lang.js` is now bidirectional: `lang === 'en'` runs `EN` (Hinglish → English), while `lang === 'hi'` runs `HI_EXACT` + `HI` + `RX_HI` (English → Hinglish across `LEARN`, `CHORD LAB`, `EAR` octave/scale labels, and `TODAY` concept spotlight).
- **GENRES** — 8 genres with clickable **Era Timeline** (`.lrn-tl`) at top + History, What, Why, How, Feel, and Listen inside each collapsible genre card.
- **Search (`#lrnSearch`)** — live multi-word search (updating `#lrnList` without losing focus) on `CHORDS`, `PROGRESSIONS`, `RHYTHM`, and `GENRES`.
- **TODAY Spotlight (`LearnDaily`)** — `PAGES.today` renders `#learnSpot` (`CONCEPT TO KNOW`) with 1 rotating concept + `↻ NEXT` + `OPEN IN LEARN ›` deep-linking via `LearnDaily.jump(tab, cardId)` into that exact tab & card. `#exBox` hidden on `learn` stage.

---

## Audio Notes

### Default Sa
`sa: 50` in `defaults()` = MIDI 50 = D3 = 146.8 Hz. This IS the correct code default. User's browser may have a different saved Sa from their localStorage — that's expected behavior, not a bug.

### Drone (tanpura)
- `tanpuraRealStart()` — plays looped recording, re-pitched per key
- EQ: dual highshelf cut at 2800Hz (-9dB) and 6000Hz (-6dB) — removes harshness

### Pluck (alankar note playback)
- `pluck(semi, t)` — lowpass starts at `f*5`, ramps to `f*2.0` over 2.5s + highshelf -9dB at 3500Hz

### Tone (ear training / learn)
- `tone(freq, t, dur, vol)` — soft synth, sine + harmonics, lowpass filtered

---

## Alankar Tool (key details)

- State: `S.alank = { loop, groups, hi, lo, bpm, dir, pat, ... }`
- Migration at top of TOOLS.alankar: `if (A.loop == null) A.loop = true; if (!A.groups) A.groups = 3;`
- ROUNDS selector (1-5 octave groups) added
- Notation scroll: `.al-not-wrap` with custom JS scroll thumb (`.al-scroll-thumb`) — 24px wide fader-style
- `#a-not` must keep `touch-action:none` — drag on notes plays them

---

## Ear Training Tool (key details)

- 5 modes: FIND / PHRASE / RESOLVE / SING / POCKET
- Multi-octave selector (`E.octMode`: `1 Octave`, `2 Octaves Mid+High`, `2 Octaves Low+Mid`, `3 Octaves Low·Mid·High`) in FIND & PHRASE (backward-compatible with `E.octave`)
- RESOLVE section shows all 9 unstable swaras grouped by PULLING / KOMAL / TIVRA
- Each resolve card shows: play buttons, feel text, raag associations
- CSS: `.rs-card`, `.rs-feel`, `.rs-feel-txt`, `.rs-raag`

---

## Common Gotchas

1. **sw.js FILES array** — add new `.js` files here or they won't cache offline
2. **index.html** — add `<script src="newfile.js?v=NNN">` in correct order (after `tools.js`, before `tracks.js`)
3. **device_commit_files path** — use `/mnt/user-data/outputs/` NOT `/mnt/user-data/uploads/`
4. **device_commit_files needs mtimeMs** — stage device file first to get mtimeMs, then commit with `expectedMtimeMs`
5. **`#a-not` div** — never add `flex-wrap:nowrap` or `overflow-x:auto` here — breaks drag-to-play
6. **git push** — only when user explicitly says "publish". Use `git push origin main` from repo dir.
7. **GitHub Pages delay** — 2-3 min after push. Use `gh run list` to check CI status.
8. **serve.bat** — must cd into `app\` subfolder, NOT repo root (fixed in prior session)
9. **laya-tool branch** — has extra stage id `'laya'` in some saved routines. `ui.js` now filters unknown stages via `stageById(r.id)` before `.map()` to avoid TypeError
10. **LEARN section** — pure music theory only. No exercise targets, no routine integration.

---

## Git Workflow

```bash
# Working copy is at:
D:\cluade-projects\riyaz-trainer\

# After user says "publish":
cd D:\cluade-projects\riyaz-trainer
git add -A
git commit -m "vNNN: description"
git push origin main
```

---

## CSS Architecture Notes

- Single `style.css` file, ~3600+ lines
- CSS variables: `--ink`, `--paper`, `--hot` (#e05 red-pink), `--line` (border color)
- Themes: `html[data-style]` — soft / brutal / terminal / vice
- Mobile-first, breakpoints at 720px and 380px
- `.seg` = horizontal tab/button strip (flex, overflow-x:auto, no scrollbar)
- `.btn.on` = active/selected state
- `.chip.sel` = selected chip, `.chip.off` = unselected

---

## Session History Summary

| Version | Key Change |
|---------|-----------|
| v183 | UI contrast fixes |
| v185-188 | Alankar chip strip scroll (resolved: kept original wrap behavior) |
| v188 | Fixed #a-not drag-to-play (reverted flex-nowrap) |
| v189-190 | Custom scroll thumb for notation |
| v191 | Drone EQ — pluck + tanpura highshelf cuts |
| v192 | Ear training RESOLVE — komal/tivra notes with feel + raag |
| v193 | TEND expanded to all 9 unstable notes |
| v194 | LEARN section (learn.js) — 5 tabs; icons.js: 'learn' book icon added; serve.bat fix; app\ folder populated; ui.js TypeError fix for laya-tool branch routine |
| v195 | LEARN: +RHYTHM tab (19 patterns, animated beat grid); Genres → collapsible details; feel rating bars on all cards; pure theory (no exercises) |
| v197 | icons.js LEARN sidebar icon + cache-bust |
| v198 | Alankar random length, Ear Pocket Phrase + Swaras/Off + Repeat, per-stage Timer |
| v199 | Per-stage timer +5m and reset |
| v200 | Clean LOG popup (day/session picker), adaptive hero contrast |
| v201 | Pocket mode Octave range (Single Note + Phrase) |
| v202 | Android background crackle fix + Pocket Pause/Countdown |
| v203 | Unified stroke SVG icons (Timer, Pocket, Chord Lab) |
| v204 | LEARN → VOCAL tab (warmups, diagnosis, patterns, distortion, remedies, videos) |
| v205 | CHORD LAB as own sidebar page (BPM, Legato/Staccato, 11/13 ext.); SONG big upgrade (Thaat/Scale, Mandra/Madhya, Sing View/Edit, Word/Letter+Notes layouts, transition symbols, Focus mode, shortcuts + help, MIDI input snap-to-scale, import/export); click-free audio envelopes + 3.4kHz NOTEBUS lowpass; MIDI smooth note-off (`window.onMidiNote` hook); stage hero minimize (`S.cfg.miniHero`); warmer soft theme; Google token persisted (`rz_gauth`), no reconnect modal on reload (dismissable thin bar only); app\tools.js synced to root |
| v218 | ANATOMY phone fixes: Crack glide buttons were hidden under the sticky drawing (taps hit the graph) — switching panes now scrolls the tabs to just below the drawing (`revealBelowStage(el, always)`), Crack controls come before the explanation, glide chips use short labels on phones (`.gl-s` Crack/Strain/Mix) in one row, pane tabs wrap instead of side-scrolling. Folds view: ▲FRONT / ▼BACK labels (AAGE/PEECHE). ⓘ buttons (`data-help`) on the folds view and the resonance graph open simple-language explainers (`HELP` en/hg) in the card box. Tested with real-coordinate taps on iPhone SE, iPhone 13, Pixel 7 and desktop |
| v219 | Cloudflare Web Analytics added (free, cookieless; dashboard in the owner's Cloudflare account, site `dishant2000.github.io`, token in `index.html`). The beacon loads only when `location.hostname==='dishant2000.github.io'`, so localhost isn't counted — **update that check if the app moves to a custom domain**. `sw.js` no longer intercepts `cloudflareinsights.com` requests |
| v220 | GoatCounter added next to Cloudflare for per-tab stats (account `surlok.goatcounter.com`). `window.trackView(path)` (defined early in `<head>`, queues until `count.js` loads, live host only) is called from `setTab()` (`/today`, `/learn`, …) and from LEARN sub-tab clicks (`/learn/chords`, …). `sw.js` skips cloudflareinsights / goatcounter / gc.zgo.at |
| v221 | ANATOMY **Practice** pane (2nd tab): `PRACTICE` in `anatomy.js` = 9 exercises (straw, lip trill, tongue trill, hum→aa, V/Z, stable note, siren, yawn, cry) + 8 styles (Indian classical, opera, pop, rock belt, rock grit, jazz/R&B, folk, nasal). Each = preset `s` (optional `s2` second step / `glide`), `parts` to highlight, what/why/watch/from text with `hg` Hinglish. Card auto-lists sliders moved vs `DEF`. Deep links: set `VocalAnatomy.pending = id` then open ANATOMY (mount reads it). Linked from LEARN → VOCAL items and GENRES (`anat:[ids]` → `anatBtns()`), and SOVT stage cards (`sovtAnat(name)` in tools.js → ANATOMY button). CSS `#va-css` v13 |
| v222 | Practice no longer auto-plays: tapping an item only moves the drawing + shows the card; the card's `#vaPrGo` ▶ START / ■ STOP plays it (kept in sync by `setSing`). Deep links also open silent. New **Vocal fry** exercise: `fry` param (0–1) in `DEF`/`KEYS`; `makeVoice` gates the buzz with a jittered ~15–45 Hz pulse train (`amG`, `fryLfo`, `jit1/2`) + makeup ×(1+1.9·fry). **Lungs drawn** (schematic, left of the neck, dashed air path to the trachea, breathe/flow animation while singing, `Lungs` label) so Show: Lungs highlights something. CSS `#va-css` v15 |
| v223 | **ANATOMY → BREATH** half. LEARN ANATOMY now has a VOICE \| BREATH switch (`anat-mode`, `rz_anat_mode`; `window.AnatomyMode(mode, pattern)` while mounted). New `breath.js` (`window.BreathAnatomy`, `pending` = pattern id): animated torso front + side SVG driven by state {vol, dia, rib, up, belly, abs, press}; patterns = timelines of segments (`build`, `evalAt`): singer / quiet / pulses ✓, collapse / clavicular / push ✗, and one-shot No-support demos dGood / dCollapse / dSqueeze (Sa then Pa, captions). Pressure meter with steady zone + lung-volume bar; optional sound via `VocalAnatomy.makeVoice` (loud and pitch follow pressure, breathy when low, pressed in squeeze). Panes: Patterns, No support, How to breathe, Muscles (tap → highlights `data-m`), Myths, Research (sources: Watson & Hixon 1985, Salomoni 2016, Sundberg 1992, Leanderson & Sundberg 1988, Herbst 2015, LD/SCM 2012, VoiceScience, NATS). Lungs removed from the VOICE drawing; Lungs card and Practice items link to BREATH (`data-gobreath`). BREATH stage page has a SEE IT INSIDE button (`#stAnat`). CSS `#br-css` v3 |
| v224 | Fixes: phone reveal scrolled to the wrong place (it used the sticky stage's pre-scroll position); `revealBelowStage` (anatomy) and `revealBelow` (breath) now use the pinned position = computed `top` + `offsetHeight`. Siren in Practice: the card has its own live TA ↔ CT bar + status (`.va-tug` / `.va-gst` are updated everywhere), and during any glide the leading muscle (TA/CT) lights up in the drawing. Vocal fry: folds top view shows slow, uneven pops. Stable note highlights larynx (lungs is no longer drawn). All 18 Practice items checked in a screenshot grid |
| v225 | LEARN → ELEMENTS reorganised as the book guide: jump bar (`.lrn-jump`, `data-ejump` → opens that panel only and scrolls under the header; panels carry `data-pi`, `short`, `book`), item counts in each summary. New panels: **No Wrong Notes** (Measure Two = `NO_WRONG` + lost & found / happy accident / change the past / overused right notes / notes are alive / the player not the notes / tanpura exercise) and **The Mounds: Spirit & Beauty** (end of Measure Three: zoom out, footprints, key = big mound, why before where, stop hunting (the "Why?" trick), prepare then let go, Sa two ways, tune your ear, tracks as sheet music, window into a person, spirit, play unwatched, beauty felt not proved, Coleridge + Keats, a place you choose). Footprints / tune-your-ear / groove-before-key moved from Articulation into Mounds. **Bug fix (whole app):** English-mode lang rule `" tha" → " "` cut words like that/than ("like that" showed as "like t"); now a whole-word regex in `RX` |
| v226 | New theme style **MINIMAL** (`STYLES` id `minimal`, light + dark) and colour **SEPIA** (`PALS` `sepia`). `themeVars('minimal')` uses fixed warm neutrals (light: bg #F5F1EA, cards #EDE7DC, lines #D6CEC1, muted #8A8279, text #2B2724; dark: #141210 / #1E1B18 / #2E2A26 / #8A8279 / #E8E2D8), accent only from the colour (sepia #8B5E3C light, #C49A6C dark), system sans fonts. `applyTheme` sets `data-style="soft"` (reuses SOFT structure) plus `data-min`; CSS `html[data-min] …` flattens it: no shadows/gradients/blur, hairline borders, more padding, greyscale buttons (primary = ink), accent only for active state, links, highlights, selection. Switching INTO minimal auto-picks SEPIA. Pre-paint script in index.html sets `data-min` + background early. Not the default theme |
| v227 | MINIMAL polish: sidebar active button no longer floods with accent on hover (beats soft's `nav#tabs button.on:hover`), all borders forced to 1px warm hairlines (`html[data-min] *{border-width:1px}` + `--line` colour except active), calmer type (weights 400/500/600, tight tracking), stage header buttons (TIMER / LOG / SEE IT INSIDE, `.hero.head .btn:not(.hot)`) are outlines. Checked 14 pages light + dark |
| v228 | Fix: the pre-paint inline `background` on `<html>` (index.html, minimal only) stayed after switching light/dark and showed as a wrong-coloured band below short pages; `applyTheme` now removes it. GRAPHITE improved: MINIMAL+graphite uses cool neutral greys (light #F3F3F1/#EAEAE7/#D3D3CF/#232327, dark #121214/#1B1B1E/#2C2C31/#E6E6E9) with accent #454C5A light / #B9BFCB dark; SOFT+graphite accent #3F4552 light / #A9B0BC dark (was a muddy blue-grey). Text boxes: all `select` get padding-right 30px; MINIMAL inputs/selects 9px 12px, min-height 40px, textarea 12px 14px, stat tiles 12px 14px |
| v229 | EAR TRAINING → new **INTERVALS** mode (2nd tab, after FIND). FIND stays the functional / scale-degree mode (feel of each swara against Sa); INTERVALS trains the feel of the distance itself from any start note. `IV` table (1–12 semitones): short name, full name, Sa reference (Sa → komal Re …), family (open / sweet / step / reach) for answer grouping, feel text, up/down song hooks. Levels `ILEVELS` (P4 P5 8ve → + 3rds → + 2nds & 6ths → all 12), custom interval chips, direction up / down / together / mixed (`E.idir`), start note any (random root −7..+7, top ≤ Sa') or always Sa (`E.iroot`), auto-next, SLOW replay. Wrong answer plays the right interval then yours from the same note. Stats `E.istats`, best streak `E.ibest`. FEEL GUIDE details: 12 cards with ▲ ▼ ≡ from Sa. Swara NOTES picker is hidden in this mode |
| v230 | POCKET mode gets a third type **INTERVAL** (`E.pocket.type = 'int'`): plays an interval from `E.iset` / `E.idir` / `E.iroot` (shared with the INTERVALS tab), waits `gap` seconds, shows `m3 · Minor 3rd · Sa → komal Ga`, speaks it (`pkSayInt`: `E.pocket.ians` = `name` → English name via an English voice, `sargam` → "Sa se Ga" in Devanagari with a Hindi voice / Latin otherwise, `off`), optional SAY UP / DOWN (`E.pocket.idirSay`), then replays the interval once and continues. Interval settings fieldset: level, direction, start note. REPEAT replays the last interval. Fix: Ear Training reopens on INTERVALS after reload (mode whitelist) |
| v231 | Ear Training fixes: after a wrong answer (FIND and INTERVALS) the question no longer feels stuck: with AUTO-NEXT the next one comes after the compare playback (FIND 3.8 s, INTERVALS 5.6–5.8 s); tapping an answer while locked shows a toast and pulses ▶ NEXT; question-scoped timers (`qLater` / `qClear`) are cancelled by a new question, mode change or unmount, so an old compare sound can't cut off the new question. Interval hooks: per-interval **YOUR SONG** field in the FEEL GUIDE (`E.ihooks`), shown in answers and Pocket; M2 up also lists Jana Gana Mana. No Bollywood list was added because no reliable source for exact opening intervals was found |
| v232 | Pocket INTERVAL fixes: sargam answer follows the direction (down: 'सा से नीचे कोमल धा', octave down = 'मंद्र सा' not 'तार सा'; together: 'सा और गा'); screen shows the notes actually played (`swLbl`: .Pa = mandra, Sa' = taar) plus the Sa-based equivalent (`ivSaTxt`); question prompt shows at once with the direction (▲ Upar / ▼ Neeche / ≡ Saath); PAUSE → RESUME replays the same interval (`pk.cur`); name mode lists only English voices; a bit more time after the replay. New direction **▲▼ UP + DOWN** (`updown`, random up or down, no harmonic) in INTERVALS and Pocket; MIXED is now 'MIXED (all 3)'. SAY UP / DOWN now works in both answer modes (name: 'Down. perfect fifth'; sargam: 'सा से ऊपर पा'). New Pocket option REPLAY AFTER ANSWER (`E.pocket.irep`, default on) |
| v233 | LEARN → ELEMENTS: new book panel **Technique: The Hand-Drill & The Warning** (The Music Lesson, Measure Four), 23 items: fire hand-drill scene, both hands, technique you can forget, policeman's line, concentrate vs not concentrate, brain as radio, practise not concentrating (exercise), close your eyes and listen (flashy technique), focus briefly then let go, coordination = convincing, 'know don't believe', 'if I could already do it' exercise with a voice-safety note, and the end-of-chapter warning in 3 parts (two narrow roads, black hole of the mind, put out both fires). Jump chip 'Technique' |
| v234 | ANATOMY → new tab **Belt & squeeze** (`pane 'squeeze'`, `SQ_DEMO` + `SQ_TXT` en/hg, `sqHtml`, `sqPlay`, `goPane`): what constriction is, the 'free, not low' larynx note for belting, A/B sound demos (✗ squeezed belt, ✗ larynx forced down, ✓ free belt, ✓ speech call) plus strain/mix glides, 7 reasons, signs, 8 fixes, 7 exercises in order (silent laugh, 'nay' twang, call then sing, open vowel, 60% belt, find your ceiling, record) with ▶ demos, precautions (stop on pain, ENT if hoarse ~2 weeks). Belt and grit Practice cards link to it (`data-gopane`). CSS `#va-css` v17 |
| v235 | ANATOMY + BREATH: **▴ Hide drawing / ▾ Show drawing** button on the sticky stage (`#vaMin`, `#bMin`). Collapsed = slim sticky bar (VOICE: SING + pitch; BREATH: phase, caption, START/sound/phrase), so the text below is easy to read on phones. Shared setting `localStorage rz_anat_mini`, kept across reloads and both modes. CSS `#va-css` v18, `#br-css` v4 |
| v217 | Phone side-menu title is now icon + Teko "SURLOK" (`nav#tabs::before`, light icon on light themes). ANATOMY on phones: labels 18px with leader lines measured from real text width (`layoutView()`), drawing up to 31vh (26vh on short screens), Labels OFF = zoom on the head (viewBox 112 36 286 372). Sound fixes from a full offline test: head voice no longer louder than chest (makeup × (1-0.3·thick)); lip rounding lowers F2 less (0.2) and 'oo' preset tfb 0.12 so /u/ F2 ≈ 660–730 Hz. Tested: every slider moves the sound the right way, vowels match adult reference formants, nasal = +17 dB @200–330 Hz and −9 dB @800–1100 Hz, no clipping in 40 extreme combos (peak ≤ 0.72); every control clicked on phone + desktop with no errors |
| v216 | Phones: header shows the Surlok icon (30px, no wordmark, no chip) right before the page title (rule at the end of style.css overrides the old `.logo{display:none}`) |
| v215 | Logo switched to the ORBIT KNOB (dark + light versions); header picks the light/dark icon from the header text colour |
| v214 | SURLOK logo try: meshed speaker driver + orbit rings + one centred knob (flat, minimal); white Teko wordmark in the header (font bundled) |
| v213 | Renamed to SURLOK + new ringed-planet logo (all icon sizes, header, title, manifest); internal storage ids unchanged |
| v212 | ANATOMY is the first LEARN tab and opens by default (display order only); default theme SOFT BENTO + AURORA (settings v10 migration); ANATOMY sticky drawing sits below the fixed app header (measured), compact on phones (27vh / 23vh on short screens, slim graph), two columns from 560px up |
| v211 | ANATOMY: Graph (folds + formant view) is ON by default at every screen size; the chip still hides it |
| v210 | PAPER + GOLD theme is the new default (settings v9 migration from soft~led~dark; pre-paint + fallbacks updated). ANATOMY: Graph chip is a real toggle at every width (default on when section ≥ 880px wide, off on phones); drawing max 50vh in narrow desktop columns, 33vh on phones |
| v209 | ANATOMY: TA/CT muscles + thyroid tilt + Crack tab (crack / strain / mix glides, TA↔CT bar, practice tips); English/Hinglish switch for the whole section (lang.js skips `[data-notr]`); mobile-first layout (sticky drawing, 5 tabs, Graph toggle); cleaner highs |
| v208 | LEARN → new ANATOMY tab (anatomy.js): interactive vocal anatomy with real-time formant voice synth, animated tract/folds/airflow, formant spectrum, sliders for every part, vowels, sound textures, Decode-your-teacher A/B cues, parts glossary with Hindi names |
| v207 | LEARN: Wooten Measure 3 (Articulation/Duration). NOTES → 'Wrong octave, not wrong note' (side-by-side clash vs octave vs inside B♭m9 chord demos). ELEMENTS → new panel 'Articulation: The Life of a Note' (same notes different life, note's life, sharp attack = short note, length decides feel with 3/4 bass demos, give notes air, breathe with the music, listen to what you dislike, notes are footprints, tune your ear to one thing, groove before key). playSeq now supports chords + custom note length/step |
| v206 | LEARN: NOTES → "No Wrong Notes" fold (half-step rule, ~58%, tension→release, massaging, random-note practice, 4 audio demos); new ELEMENTS tab (Music Is a Language, The 10 Elements with analogies + status pills, Notes Are Just One Part); elements in TODAY spotlight; Hinglish headings in lang.js |
| v196 | LEARN UX overhaul for beginners/kids: WHAT/WHY intro cards, Core vs Colour chords split, Play on Functions, Rhythm category+BPM controls, Genre Era Timeline + History/What/Why/How, emoji-free status pills, TODAY spotlight card (`#learnSpot`) redirecting to exact Learn card |

---

*File updated: 10 Dec 2026 by Claude Opus 5.5*  
*Session: https://claude.ai/code/session_015UokCSsWKMfkSc9mFrmxZS*
