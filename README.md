# Riyaz Trainer

Roz ke 30 min ke vocal riyaz ke liye web app: breathing, stable note, SOVT (10 exercises), alankar generator, ear training, song of the week. Koi install ya build nahi chahiye.

## Features
- 30 min ka guided timer (stage by stage), streak aur notes
- Tanpura (synth ya apni audio file), metronome, harmonium / grand piano / e-piano sounds
- Live pitch meter (mic), recording, ear training with accuracy stats
- Backing tracks: YouTube links save karo, play / pause / next / previous / loop / speed
- Optional Google Drive sync (data aur tracks), manual SYNC NOW button
- 6 themes (cream, sage, sky, lavender, night, GTA 6 vice sunset), phone friendly, offline (PWA)

## Chalane ke tareeke
- **Online (best):** GitHub Pages link kholo (Settings → Pages → Branch `main` / root). Backing tracks aur Drive sync sirf online link pe chalte hain.
- **Offline:** repo download karo aur `index.html` double-click karo (YouTube tracks aur Drive sync ke bina baaki sab chalta hai).
- **Phone / PC pe install:** link Chrome me kholo → "Install app".

## Data
Sab data browser ke localStorage me rehta hai. DATA & SYNC tab se backup export karo ya Google Drive sync on karo.

## Sound credits
- Grand piano: Splendid Grand Piano (public domain) via sfzinstruments / danigb/samples
- E-piano: Yamaha CP80 samples by Greg Sullivan, CC BY 3.0
- Harmonium: donyaquick on Freesound (330410), CC BY 3.0 (as listed by nbrosowsky/tonejs-instruments)


## Backing tracks (YouTube) need http
Opening index.html via file:// makes YouTube refuse embeds (error 153). Double-click `serve.bat` (needs Python or Node) to run at http://localhost:8000, or use the GitHub Pages URL.
