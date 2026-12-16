/* BREATH anatomy (LEARN → ANATOMY → BREATH)
   Animated torso (front view + side view), breath patterns (good and faulty), a breath-pressure meter,
   a "No support" demo (like the voice Crack tab), and research-based content in English / Hinglish.
   The drawing is a teaching model: movements are exaggerated so they are visible; the facts come from the studies in SRC. */
(function () {
  'use strict';
  const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, k) => a + (b - a) * k;
  const ease = { io: k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, lin: k => k, out: k => 1 - Math.pow(1 - k, 3), in: k => k * k * k };
  let LANG = 'en';
  try { LANG = localStorage.getItem('rz_va_lang') || ((typeof S !== 'undefined' && S.cfg && S.cfg.lang === 'hi') ? 'hg' : 'en'); } catch (e) { }
  const L = o => o == null ? '' : typeof o === 'string' ? o : (LANG === 'hg' && o.hg != null ? o.hg : o.en);

  /* ---------- state of the body: 0..1 values ---------- */
  /* vol = air in lungs · dia = diaphragm contraction (down & flat) · rib = lower ribs widened · up = shoulders / upper chest lifted
     belly = belly wall out (+) / in (−) · abs = abdominal muscles working · press = breath pressure under the vocal folds */
  const KEYS = ['vol', 'dia', 'rib', 'up', 'belly', 'abs', 'press'];
  const REST = { vol: 0.38, dia: 0, rib: 0.15, up: 0, belly: 0, abs: 0.12, press: 0 };
  const FULL = { vol: 0.88, dia: 1, rib: 1, up: 0, belly: 0.85, abs: 0, press: 0 };

  /* phases */
  const PH = {
    in: { en: 'BREATHE IN', hg: 'SAANS ANDAR' }, set: { en: 'SET', hg: 'SET' }, sing: { en: 'SING', hg: 'GAAO' },
    out: { en: 'RELEASE', hg: 'CHHODO' }, rest: { en: 'OUT', hg: 'BAHAR' }, pulse: { en: 'PULSE', hg: 'PULSE' }
  };

  /* ---------- breath patterns ----------
     seg: { ph, d (s), to: {state}, e: ease, pf(k): pressure curve (optional), snd: voice on, v(k,st): voice tweaks, cap: caption } */
  const PAT = {
    singer: {
      lbl: { en: 'Singer\'s breath', hg: 'Singer ki saans' }, good: 1, loop: 1,
      segs: X => [
        { ph: 'in', d: 2.4, to: FULL, e: 'io' },
        { ph: 'set', d: 0.6, to: { belly: 0.62, abs: 0.35 }, e: 'io', pf: k => 0.48 * ease.out(k) },
        { ph: 'sing', d: X, to: { vol: 0.3, dia: 0, rib: 0.72, belly: -0.12, abs: 0.85 }, e: 'lin', pf: k => 0.5 + 0.012 * Math.sin(k * 40), snd: 1 },
        { ph: 'out', d: 1.2, to: REST, e: 'io', pf: k => 0.5 * (1 - ease.out(Math.min(1, k * 3))) }
      ],
      what: { en: 'Low and wide in: the diaphragm flattens, the lower ribs widen at the sides and back, the belly releases. Shoulders stay still. Just before singing the belly firms a little. Then the ribs stay open while the belly comes in slowly.', hg: 'Neeche aur chauda andar: diaphragm chapta hota hai, neeche ki pasliyaan side aur peeche se failti hain, pet dheela chhoot-ta hai. Kandhe nahi hilte. Gaane se theek pehle pet thoda sa set hota hai. Phir pasliyaan khuli rehti hain aur pet dheere-dheere andar aata hai.' },
      why: { en: 'The pressure meter stays flat inside the green zone the whole phrase. Steady pressure = steady pitch, steady tone, and air left over at the end.', hg: 'Poore phrase mein pressure meter seedha green zone mein rehta hai. Sthir pressure = sthir sur, sthir tone, aur end mein saans bachi rehti hai.' }
    },
    quiet: {
      lbl: { en: 'Resting breath', hg: 'Aaram ki saans' }, good: 1, loop: 1,
      segs: () => [
        { ph: 'in', d: 1.8, to: { vol: 0.52, dia: 0.45, rib: 0.3, belly: 0.35, abs: 0, press: 0 }, e: 'io' },
        { ph: 'rest', d: 2.8, to: REST, e: 'io', pf: k => 0.08 * Math.sin(Math.PI * k) }
      ],
      what: { en: 'Normal breathing at rest. Small diaphragm movement, a little belly movement. Breathing out is passive: the diaphragm simply relaxes and the lungs spring back.', hg: 'Aaram ki normal saans. Diaphragm thoda sa hilta hai, pet bhi thoda. Saans bahar apne aap jaati hai: diaphragm dheela hota hai aur phephde wapas sikud jaate hain.' },
      why: { en: 'Compare it with the singer\'s breath: singing needs a bigger, longer and controlled out-breath, so other muscles have to join in.', hg: 'Singer ki saans se compare karo: gaane mein badi, lambi aur control waali bahar ki saans chahiye, isliye aur muscles ko bhi kaam karna padta hai.' }
    },
    pulses: {
      lbl: { en: 'Pulses (sh-sh-sh)', hg: 'Pulses (sh-sh-sh)' }, good: 1, loop: 1,
      segs: () => {
        const a = [{ ph: 'in', d: 2, to: { vol: 0.78, dia: 0.9, rib: 0.95, up: 0, belly: 0.72, abs: 0, press: 0 }, e: 'io' }];
        for (let i = 0; i < 8; i++) {
          const v = 0.74 - i * 0.045, b = 0.62 - i * 0.07;
          a.push({ ph: 'pulse', d: 0.17, to: { vol: v, belly: b - 0.12, abs: 0.95, dia: 0.85 - i * 0.08 }, e: 'out', pf: k => 0.55 * Math.sin(Math.PI * Math.min(1, k * 1.2)), snd: 1, v: () => ({ clos: 0.5 }) });
          a.push({ ph: 'pulse', d: 0.33, to: { belly: b, abs: 0.3 }, e: 'io', pf: () => 0 });
        }
        a.push({ ph: 'out', d: 1.2, to: REST, e: 'io' });
        return a;
      },
      what: { en: 'Short "sh", "ss" or "ha" pulses. Each one is a small, quick inward kick of the belly wall, then it releases. Ribs stay open.', hg: 'Chhote "sh", "ss" ya "ha" pulses. Har ek mein pet ki deewar ek chhota, tez andar ka jhatka deti hai, phir dheeli. Pasliyaan khuli rehti hain.' },
      why: { en: 'Trains quick, small, precise pressure changes from the body instead of the throat: the base for staccato, accents and clean onsets. Part of your BREATH stage ("gentle rhythmic pulses").', hg: 'Gale ki jagah body se tez, chhote aur sahi pressure badlaav sikhata hai: staccato, accent aur saaf shuruaat ki neev. Tumhare BREATH stage ka hissa ("gentle rhythmic pulses").' }
    },
    collapse: {
      lbl: { en: 'Collapse', hg: 'Collapse' }, good: 0, loop: 1,
      segs: X => [
        { ph: 'in', d: 2.4, to: FULL, e: 'io' },
        { ph: 'sing', d: 0.7, to: { vol: 0.6, rib: 0.12, belly: 0.5, abs: 0.25 }, e: 'out', pf: k => 0.5 + 0.45 * ease.out(k), snd: 1, cap: { en: 'Ribs drop all at once: pressure spikes, too loud and a bit sharp', hg: 'Pasliyaan ek saath girti hain: pressure uchhalta hai, zyada loud aur thoda upar' } },
        { ph: 'sing', d: Math.max(3, X * 0.45), to: { vol: 0.12, dia: 0, rib: 0, belly: -0.2, abs: 0.6 }, e: 'lin', pf: k => 0.05 + 0.9 * Math.pow(1 - k, 1.6), snd: 1, v: (k, p) => ({ clos: p < 0.3 ? lerp(0.25, 0.55, p / 0.3) : 0.55 }), cap: { en: 'Pressure falls away: pitch sags flat, tone goes thin and breathy, then the air runs out', hg: 'Pressure girta jaata hai: sur neeche (flat), tone patla aur breathy, phir saans khatam' } },
        { ph: 'out', d: 1.2, to: REST, e: 'out', cap: { en: 'Out of air early: a gasp for the next breath', hg: 'Saans jaldi khatam: agli saans ke liye haanfna' } }
      ],
      what: { en: 'Big breath, then the chest drops the moment singing starts. Nothing brakes the elastic recoil of the lungs and ribs.', hg: 'Badi saans, phir gaana shuru hote hi seena gir jaata hai. Phephdon aur pasliyon ke elastic wapas sikudne ko koi nahi rokta.' },
      why: { en: 'Pressure first spikes, then falls away (watch the meter). Pitch and loudness follow it, so the start is loud and the end is flat, weak and short.', hg: 'Pressure pehle uchhalta hai, phir girta jaata hai (meter dekho). Sur aur loudness uske peeche chalte hain, isliye shuruaat loud aur end flat, kamzor aur chhota.' }
    },
    clavicular: {
      lbl: { en: 'Shoulder breath', hg: 'Kandhe waali saans' }, good: 0, loop: 1,
      segs: () => [
        { ph: 'in', d: 1.0, to: { vol: 0.6, dia: 0.2, rib: 0.22, up: 1, belly: -0.15, abs: 0.2, press: 0 }, e: 'out' },
        { ph: 'sing', d: 4, to: { vol: 0.28, dia: 0, rib: 0.08, up: 0, belly: 0, abs: 0.35 }, e: 'lin', pf: k => 0.58 - 0.3 * k + 0.05 * Math.sin(k * 34), snd: 1, v: () => ({ lar: 0.72, clos: 0.72 }) },
        { ph: 'out', d: 1, to: REST, e: 'io' }
      ],
      what: { en: 'A quick, noisy gasp: shoulders and upper chest lift, the belly pulls in, the diaphragm barely moves. Neck muscles do work they are only meant for in emergencies.', hg: 'Tez, aawaaz waali haanf: kandhe aur upar ka seena uthta hai, pet andar khinchta hai, diaphragm mushkil se hilta hai. Gardan ki muscles wo kaam karti hain jo sirf emergency ke liye hai.' },
      why: { en: 'Less air for more effort, tension right next to the larynx, and pressure that wobbles and fades. Common when nervous or rushed.', hg: 'Zyada mehnat mein kam hawa, larynx ke theek paas tension, aur hilta-girta pressure. Ghabrahat ya jaldi mein aam.' }
    },
    push: {
      lbl: { en: 'Squeeze / push', hg: 'Dabaana / dhakka' }, good: 0, loop: 1,
      segs: X => [
        { ph: 'in', d: 2.4, to: FULL, e: 'io' },
        { ph: 'set', d: 0.4, to: { abs: 0.7, belly: 0.4 }, e: 'io', pf: k => 0.6 * k },
        { ph: 'sing', d: Math.max(3.5, X * 0.6), to: { vol: 0.45, rib: 0.5, belly: -0.45, abs: 1 }, e: 'lin', pf: k => 0.6 + 0.38 * Math.min(1, k * 3), snd: 1, v: () => ({ clos: 1, lar: 0.86, twang: 0.3 }) },
        { ph: 'out', d: 1.2, to: REST, e: 'io' }
      ],
      what: { en: 'The belly is clamped hard and everything is squeezed at once. Far more pressure than the note needs.', hg: 'Pet ko zor se jakda jaata hai aur sab ek saath dabta hai. Sur ki zaroorat se kahin zyada pressure.' },
      why: { en: 'The pressure shoots above the green zone. To hold it back the throat squeezes too: pressed, tight, often sharp, and tiring. "Support" is managing pressure, not adding it.', hg: 'Pressure green zone ke upar chala jaata hai. Use rokne ke liye gala bhi dabta hai: pressed, tight, aksar sur upar, aur thakaane waala. "Support" pressure ko sambhaalna hai, badhaana nahi.' }
    },
    /* --- "No support" demos (one shot): the same phrase, Sa held then up to Pa --- */
    dGood: {
      lbl: { en: 'With support', hg: 'Support ke saath' }, good: 1, demo: 1,
      segs: () => [
        { ph: 'in', d: 2.2, to: FULL, e: 'io', cap: { en: 'Low, wide breath', hg: 'Neeche, chaudi saans' } },
        { ph: 'set', d: 0.5, to: { belly: 0.62, abs: 0.35 }, e: 'io', pf: k => 0.48 * ease.out(k) },
        { ph: 'sing', d: 3, to: { vol: 0.6, dia: 0.4, rib: 0.85, belly: 0.25, abs: 0.6 }, e: 'lin', pf: () => 0.5, snd: 1, pitch: 0, cap: { en: 'Ribs stay open, belly comes in slowly: steady pressure, steady Sa', hg: 'Pasliyaan khuli, pet dheere andar: sthir pressure, sthir Sa' } },
        { ph: 'sing', d: 3, to: { vol: 0.32, dia: 0, rib: 0.7, belly: -0.1, abs: 0.85 }, e: 'lin', pf: k => 0.5 + 0.08 * ease.io(Math.min(1, k * 4)), snd: 1, pitch: 7, cap: { en: 'Higher note: a little more pressure, added smoothly from the body. In tune', hg: 'Upar ka sur: thoda zyada pressure, body se smooth. Sur sahi' } },
        { ph: 'out', d: 1.2, to: REST, e: 'io', cap: { en: 'Air still left: a calm next breath', hg: 'Saans abhi bachi hai: aaraam se agli saans' } }
      ]
    },
    dCollapse: {
      lbl: { en: 'No support', hg: 'Bina support' }, good: 0, demo: 1,
      segs: () => [
        { ph: 'in', d: 2.2, to: FULL, e: 'io', cap: { en: 'Same breath in', hg: 'Wahi saans andar' } },
        { ph: 'sing', d: 0.7, to: { vol: 0.6, rib: 0.12, belly: 0.5, abs: 0.25 }, e: 'out', pf: k => 0.5 + 0.42 * ease.out(k), snd: 1, pitch: 0, cap: { en: 'Chest drops at once: pressure spikes, loud and a bit sharp', hg: 'Seena ek dum girta hai: pressure uchhalta hai, loud aur thoda upar' } },
        { ph: 'sing', d: 2.3, to: { vol: 0.32, rib: 0.04, belly: 0.05, abs: 0.4 }, e: 'lin', pf: k => 0.92 - 0.55 * k, snd: 1, pitch: 0, cap: { en: 'Pressure falling: Sa sags flat, tone thins', hg: 'Pressure gir raha: Sa neeche khisakta hai, tone patla' } },
        { ph: 'sing', d: 2, to: { vol: 0.1, rib: 0, belly: -0.2, abs: 0.55 }, e: 'lin', pf: k => 0.37 - 0.32 * k, snd: 1, pitch: 7, v: (k, p) => ({ clos: lerp(0.5, 0.2, k), thick: k > 0.35 ? 1 : 0.35 }), cap: { en: 'Pa needs MORE pressure but there is none left: flat, breathy, flips into falsetto', hg: 'Pa ko ZYADA pressure chahiye par bacha hi nahi: flat, breathy, falsetto mein palat jaata hai' } },
        { ph: 'out', d: 1.2, to: REST, e: 'out', cap: { en: 'Out of air: gasp', hg: 'Saans khatam: haanfna' } }
      ]
    },
    dSqueeze: {
      lbl: { en: 'Throat takes over', hg: 'Gala sambhaalta hai' }, good: 0, demo: 1,
      segs: () => [
        { ph: 'in', d: 2.2, to: FULL, e: 'io', cap: { en: 'Same breath in', hg: 'Wahi saans andar' } },
        { ph: 'set', d: 0.4, to: { abs: 0.75, belly: 0.4 }, e: 'io', pf: k => 0.62 * k },
        { ph: 'sing', d: 3, to: { vol: 0.62, rib: 0.55, belly: -0.2, abs: 1 }, e: 'lin', pf: () => 0.88, snd: 1, pitch: 0, v: () => ({ clos: 0.95, lar: 0.78 }), cap: { en: 'Belly clamped: far too much pressure. The throat squeezes to hold it back', hg: 'Pet jakda hua: bahut zyada pressure. Use rokne ke liye gala dabta hai' } },
        { ph: 'sing', d: 3, to: { vol: 0.4, rib: 0.4, belly: -0.45, abs: 1 }, e: 'lin', pf: () => 0.98, snd: 1, pitch: 7, v: () => ({ clos: 1, lar: 0.95, twang: 0.35 }), cap: { en: 'Pa forced from the throat: pressed, tight, sharp. Tires the voice fast', hg: 'Pa gale se zabardasti: pressed, tight, sur upar. Awaaz jaldi thakti hai' } },
        { ph: 'out', d: 1.2, to: REST, e: 'io', cap: { en: 'Neck and throat feel worked', hg: 'Gardan aur gala thaka hua lagta hai' } }
      ]
    }
  };
  const LOOPS = ['singer', 'quiet', 'pulses', 'collapse', 'clavicular', 'push'];

  /* ---------- muscles / parts (tap to highlight) ---------- */
  const MUS = [
    { id: 'dia', name: { en: 'Diaphragm', hg: 'Diaphragm (mahapraacheera)' },
      what: { en: 'A dome-shaped sheet of muscle under the lungs: the main breathing-IN muscle. When it contracts it flattens and moves down, so the lungs fill and the belly and lower ribs are pushed out.', hg: 'Phephdon ke neeche gumbad jaisi muscle ki chaadar: saans ANDAR lene ki main muscle. Sikudne par ye chapti hoke neeche jaati hai, phephde bharte hain aur pet aur neeche ki pasliyaan bahar dhakeli jaati hain.' },
      sing: { en: 'While you sing (breathing out) it relaxes and rises. It cannot push air out, and you cannot feel or steer it directly. Some small braking early in a phrase happens by itself.', hg: 'Gaate waqt (saans bahar) ye dheela hoke upar jaata hai. Ye hawa bahar nahi dhakel sakta, aur ise seedha mehsoos ya control nahi kar sakte. Phrase ki shuruaat mein thoda brake apne aap lagta hai.' } },
    { id: 'ribs', name: { en: 'Rib cage & intercostals', hg: 'Pasliyaan & intercostals' },
      what: { en: 'Small muscles between the ribs. The outer ones lift and widen the ribs on the in-breath, like lifting a bucket handle, mostly at the lower sides and back.', hg: 'Pasliyon ke beech ki chhoti muscles. Bahar waali saans andar lete waqt pasliyon ko uthaati aur failaati hain, jaise baalti ka handle uthana, zyada-tar neeche ki side aur peeche.' },
      sing: { en: 'In trained singers the rib cage is the pressure regulator. Keeping it open slows the collapse so the pressure stays steady.', hg: 'Trained singers mein rib cage pressure ka regulator hai. Ise khula rakhne se girna dheema hota hai aur pressure sthir rehta hai.' } },
    { id: 'abs', name: { en: 'Abdominal wall', hg: 'Pet ki deewar (abs)' },
      what: { en: 'Transversus, obliques and rectus. They let go on the in-breath so the diaphragm can move down.', hg: 'Transversus, obliques aur rectus. Saans andar lete waqt ye dheele hote hain taaki diaphragm neeche ja sake.' },
      sing: { en: 'Trained singers draw the belly in a little just before and while singing. This sets the diaphragm and ribs in a good working shape, and when the lungs get below about 40% full, the abs become the main engine pushing air out.', hg: 'Trained singers gaane se theek pehle aur gaate waqt pet ko thoda andar lete hain. Isse diaphragm aur pasliyaan sahi shape mein set hote hain, aur jab phephde lagbhag 40% se kam bhare hon, tab abs hi hawa bahar bhejne ka main engine bante hain.' } },
    { id: 'lat', name: { en: 'Back (latissimus dorsi)', hg: 'Peeth (latissimus dorsi)' },
      what: { en: 'The broad back muscle that wraps around to the lower ribs.', hg: 'Peeth ki chaudi muscle jo neeche ki pasliyon tak lipti hai.' },
      sing: { en: 'Measured in classical singers: it works during supported singing to keep the chest expanded. That is the "wide in the back" feeling.', hg: 'Classical singers mein naapa gaya: supported singing mein ye seena faila rakhne ka kaam karti hai. Wahi "peeth mein chaudaai" waala feel.' } },
    { id: 'recoil', name: { en: 'Lungs & elastic recoil', hg: 'Phephde & elastic recoil' },
      what: { en: 'Lungs have no muscle. They and the rib cage behave like a stretched balloon: the fuller they are, the harder they spring back.', hg: 'Phephdon mein muscle nahi hoti. Wo aur rib cage khinche hue gubbaare jaise hain: jitna bhare, utna zor se wapas sikudte hain.' },
      sing: { en: 'After a big breath the recoil alone could make more pressure than singing needs, so you brake it. Below about 40% full the recoil turns around and you have to push gently instead.', hg: 'Badi saans ke baad sirf recoil hi gaane ki zaroorat se zyada pressure bana sakta hai, isliye use brake karte ho. Lagbhag 40% se neeche recoil ulta ho jaata hai aur tab halka sa dhakelna padta hai.' } },
    { id: 'acc', name: { en: 'Neck & shoulder helpers', hg: 'Gardan & kandhe ke helpers' },
      what: { en: 'Sternocleidomastoid and upper-chest muscles. They join only for a maximal or very fast breath.', hg: 'Sternocleidomastoid aur upar ke seene ki muscles. Ye sirf poori ya bahut tez saans mein judti hain.' },
      sing: { en: 'Using them for every breath is shoulder (clavicular) breathing: little air, tension right next to the larynx.', hg: 'Har saans mein inka use = kandhe waali (clavicular) saans: kam hawa, larynx ke theek paas tension.' } }
  ];

  /* ---------- how to breathe ---------- */
  const HOW = [
    { en: '<b>Stand tall, stay loose.</b> Chest comfortably up, shoulders low and soft, neck long, knees unlocked.', hg: '<b>Seedhe khade, dheele raho.</b> Seena aaraam se upar, kandhe neeche aur dheele, gardan lambi, ghutne lock nahi.' },
    { en: '<b>Breathe in silently</b> through the nose or an open mouth. A noisy gasp means the throat is narrowing.', hg: '<b>Bina aawaaz saans lo</b>, naak se ya khule muh se. Aawaaz waali haanf matlab gala sankara ho raha hai.' },
    { en: '<b>Low and wide.</b> Feel the lower ribs widen at the sides and back and the belly let go outward. Shoulders and upper chest stay quiet.', hg: '<b>Neeche aur chauda.</b> Neeche ki pasliyaan side aur peeche se failti mehsoos karo, pet bahar dheela chhoote. Kandhe aur upar ka seena shaant.' },
    { en: '<b>Take what the phrase needs.</b> Short phrase, medium breath; long phrase, fuller breath. Overfilling makes the recoil too strong and tightens the throat.', hg: '<b>Phrase jitni saans lo.</b> Chhota phrase, beech ki saans; lamba phrase, bhari saans. Zyada bharne se recoil bahut tez aur gala tight.' },
    { en: '<b>Set, don\'t hold.</b> A tiny moment where the ribs stay open and the belly firms gently, with the throat open, then start the note.', hg: '<b>Set karo, roko mat.</b> Ek chhota pal jahan pasliyaan khuli aur pet halka set ho, gala khula, phir sur shuru.' },
    { en: '<b>Sing on a steady out-breath.</b> Keep the ribs open as long as is comfortable and let the belly come in slowly and evenly.', hg: '<b>Sthir bahar ki saans par gaao.</b> Pasliyaan jitni der aaraam se ho khuli rakho, pet dheere aur barabar andar aaye.' },
    { en: '<b>Higher or louder? A little more from the body.</b> Higher and louder notes need more pressure: add it from the torso, never by squeezing the throat.', hg: '<b>Upar ya zor se? Body se thoda zyada.</b> Upar aur loud suron ko zyada pressure chahiye: dhad se do, gala daba ke kabhi nahi.' },
    { en: '<b>Release.</b> Let belly and ribs go. The next breath drops in by itself.', hg: '<b>Chhodo.</b> Pet aur pasliyaan dheele. Agli saans apne aap aati hai.' }
  ];
  const CHECKS = [
    { en: 'Hands on the lower side ribs: they widen on the in-breath and stay out early in the phrase.', hg: 'Haath neeche ki side pasliyon par: saans andar par failti hain aur phrase ki shuruaat mein bahar rehti hain.' },
    { en: 'Mirror: the shoulders must not rise when you breathe in.', hg: 'Sheesha: saans lete waqt kandhe nahi uthne chahiye.' },
    { en: 'Lie on your back with a book on your belly: it rises on the in-breath and sinks slowly on a long "sss".', hg: 'Peeth ke bal let ke pet par kitaab rakho: saans andar par upar, lambi "sss" par dheere neeche.' },
    { en: 'Long "sss" or "fff": aim for an even hiss that doesn\'t wobble, not just the longest time.', hg: 'Lambi "sss" ya "fff": sabse lamba time nahi, barabar na hilne waali sss ka target rakho.' }
  ];
  const MYTHS = [
    { m: { en: '"Sing from your diaphragm"', hg: '"Diaphragm se gaao"' }, f: { en: 'The diaphragm is a breathing-in muscle and relaxes while you sing. The phrase usually means "breathe low, not with the shoulders".', hg: 'Diaphragm saans andar lene ki muscle hai aur gaate waqt dheela hota hai. Is baat ka matlab aksar hota hai "neeche saans lo, kandhe se nahi".' } },
    { m: { en: '"More air = more support"', hg: '"Zyada hawa = zyada support"' }, f: { en: 'More air means more recoil pressure to control. Take what the phrase needs.', hg: 'Zyada hawa matlab zyada recoil pressure sambhaalna. Phrase jitni saans lo.' } },
    { m: { en: '"Support = squeeze the belly / push"', hg: '"Support = pet dabao / dhakka do"' }, f: { en: 'Support is managing the out-breath. Pushing adds pressure, and the throat squeezes back.', hg: 'Support bahar ki saans ko sambhaalna hai. Dhakka pressure badhata hai, aur gala wapas dabta hai.' } },
    { m: { en: '"Keep the belly pushed out the whole time"', hg: '"Pet poore time bahar rakho"' }, f: { en: 'Measurements show trained singers draw the belly in slightly before and during singing while the ribs stay open.', hg: 'Naap se dikha ki trained singers gaane se pehle aur gaate waqt pet ko thoda andar lete hain, pasliyaan khuli rehti hain.' } },
    { m: { en: '"I know how I breathe"', hg: '"Mujhe pata hai main kaise saans leta hoon"' }, f: { en: 'In a classic study, singers\' descriptions of their breathing barely matched what was measured. Check with hands and a mirror.', hg: 'Ek classic study mein singers ka apni saans ka varnan naap se mushkil se mila. Haath aur sheeshe se check karo.' } }
  ];
  const NOSUP = [
    { en: '<b>Flat at the end of phrases.</b> Pitch follows pressure: as it sags, the note sags.', hg: '<b>Phrase ke end mein flat.</b> Sur pressure ke peeche chalta hai: wo gira to sur gira.' },
    { en: '<b>Weak, breathy, fading tone.</b> Too little pressure to keep the folds vibrating fully.', hg: '<b>Kamzor, breathy, dhalti tone.</b> Tantu poori tarah kaampne ke liye pressure kam.' },
    { en: '<b>Running out of air</b>, gasping, phrases getting shorter.', hg: '<b>Saans khatam</b>, haanfna, phrase chhote hote jaana.' },
    { en: '<b>Cracks on high notes.</b> Higher notes need more pressure; with none left the voice flips or breaks.', hg: '<b>Upar ke suron par crack.</b> Upar ke sur ko zyada pressure chahiye; bacha na ho to awaaz palat-ti ya toot-ti hai.' },
    { en: '<b>The throat takes over.</b> It squeezes to make up for the body: pressed sound, larynx rising, tired and hoarse voice.', hg: '<b>Gala kaam sambhaal leta hai.</b> Body ki kami ke liye dabta hai: pressed awaaz, larynx upar, thaki aur bhaari awaaz.' },
    { en: '<b>Wobbly, unsteady notes.</b> Uneven pressure shows up as an uneven sound.', hg: '<b>Hilte, asthir sur.</b> Asamaan pressure asamaan awaaz banta hai.' }
  ];
  const SRC = [
    ['Watson & Hixon (1985). Respiratory kinematics in classical (opera) singers. J Speech Hear Res.', 'https://pubmed.ncbi.nlm.nih.gov/3157022'],
    ['Salomoni et al. (2016). Breathing and singing: objective characterization of breathing patterns in classical singers. PLOS ONE.', 'https://journals.plos.org/plosone/article?id=10.1371%2Fjournal.pone.0155084'],
    ['Sundberg (1992). Breathing behavior during singing. KTH STL-QPSR.', 'https://www.speech.kth.se/qpsr/1992/1992_33_1_049-064.pdf'],
    ['Leanderson & Sundberg (1988). Breathing for singing. Journal of Voice.', 'https://www.sciencedirect.com/science/article/abs/pii/S0892199788800511'],
    ['Herbst et al. (2015). Glottal adduction and subglottal pressure in singing. Journal of Voice.', 'https://www.sciencedirect.com/science/article/abs/pii/S0892199714001647'],
    ['Activity patterns in latissimus dorsi and sternocleidomastoid in classical singers (2012). Journal of Voice.', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3355505'],
    ['Lung volumes in singing (Thomasson & Sundberg 1997; Hoit et al. 1996), VoiceScience summary.', 'https://www.voicescience.org/lexicon/lung-capacity/'],
    ['Breath support: what it is and the diaphragm myth. VoiceScience.', 'https://www.voicescience.org/lexicon/breath-support/'],
    ['Dispelling vocal myths: "Sing from your diaphragm!" NATS.', 'https://nats.org/cgi/page.cgi/vocapedia/_vocapedia.html/Anatomy_Physiology/Dispelling_Vocal_Myths_Part_1_Sing_From_Your_Diaphragm_']
  ];
  const UI = {
    intro: { en: '<b>Breath is the power for your voice.</b> The folds make the buzz, but only if air pressure from below drives them. Pick a breath pattern and press START: watch the diaphragm, ribs and belly, and the pressure meter.', hg: '<b>Saans tumhari awaaz ki power hai.</b> Tantu buzz banate hain, par tabhi jab neeche se hawa ka pressure unhe chalaaye. Ek saans pattern chuno aur START dabao: diaphragm, pasliyaan, pet aur pressure meter dekho.' },
    minShow: { en: '▾ Show drawing', hg: '▾ Drawing dikhao' }, minHide: { en: '▴ Hide drawing', hg: '▴ Drawing chhupao' },
    meter: { en: 'Breath pressure under the vocal folds', hg: 'Swar-tantu ke neeche saans ka pressure' },
    zone: { en: 'steady zone', hg: 'sthir zone' },
    air: { en: 'Air in lungs', hg: 'Phephdon mein hawa' },
    front: { en: 'Front', hg: 'Saamne se' }, side: { en: 'Side', hg: 'Side se' },
    tabs: [['pat', { en: 'Patterns', hg: 'Patterns' }], ['nos', { en: 'No support', hg: 'Bina support' }], ['how', { en: 'How to breathe', hg: 'Kaise saans lein' }], ['mus', { en: 'Muscles', hg: 'Muscles' }], ['myth', { en: 'Myths', hg: 'Galat-fehmiyaan' }], ['src', { en: 'Research', hg: 'Research' }]],
    good: { en: 'GOOD PATTERNS', hg: 'SAHI PATTERNS' }, bad: { en: 'COMMON MISTAKES', hg: 'AAM GALTIYAAN' },
    tapPat: { en: 'Tap a pattern to see it, then ▶ START to watch it move (and hear what it does to a sung "aa").', hg: 'Pattern tap karo, phir ▶ SHURU dabao: hilta dekho (aur suno ki gaaye hue "aa" par kya asar hota hai).' },
    start: { en: '▶ START', hg: '▶ SHURU' }, stop: { en: '■ STOP', hg: '■ RUKO' }, sound: { en: 'Sound', hg: 'Awaaz' },
    phrase: { en: 'Phrase length', hg: 'Phrase ki lambaai' },
    what: { en: 'What happens', hg: 'Kya hota hai' }, why: { en: 'Result', hg: 'Nateeja' },
    nosIntro: { en: 'The same phrase (hold Sa, then up to Pa) sung three ways. Watch the pressure meter and listen. Like the Crack demo, but the problem starts below the throat.', hg: 'Ek hi phrase (Sa pe ruko, phir Pa tak) teen tarah se. Pressure meter dekho aur suno. Crack demo jaisa, par problem gale ke neeche se shuru hoti hai.' },
    nosHead: { en: 'WHAT LACK OF SUPPORT DOES', hg: 'SUPPORT NA HO TO KYA HOTA HAI' },
    nosPress: { en: 'Press a demo to hear it.', hg: 'Sunne ke liye ek demo dabao.' },
    howHead: { en: 'STEP BY STEP', hg: 'STEP BY STEP' }, chkHead: { en: 'CHECK YOURSELF', hg: 'KHUD CHECK KARO' },
    practise: { en: 'Practise it: open the BREATH stage', hg: 'Practice karo: BREATH stage kholo' },
    musTap: { en: 'Tap a muscle to light it up in the drawing.', hg: 'Muscle tap karo, drawing mein chamkegi.' },
    inSing: { en: 'While singing:', hg: 'Gaate waqt:' },
    note: { en: 'The drawing is a simplified teaching model: movements are made bigger so you can see them. The facts come from the studies listed here.', hg: 'Drawing ek seedha teaching model hai: hil-chal bada karke dikhaya hai taaki dikhe. Facts neeche ki studies se hain.' },
    low: { en: 'too low', hg: 'bahut kam' }, high: { en: 'too high', hg: 'bahut zyada' }, ok: { en: 'steady', hg: 'sthir' },
    lbl: { dia: { en: 'Diaphragm', hg: 'Diaphragm' }, lungs: { en: 'Lungs', hg: 'Phephde' }, ribs: { en: 'Ribs', hg: 'Pasliyaan' }, abs: { en: 'Abs', hg: 'Pet (abs)' }, sh: { en: 'Shoulders', hg: 'Kandhe' } }
  };

  /* ---------- pattern timeline ---------- */
  function build(id, X) {
    const P = PAT[id], segs = P.segs(X), out = []; let t = 0, from = Object.assign({}, REST);
    segs.forEach(sg => { const to = Object.assign({}, from, sg.to); if (sg.pf) to.press = sg.pf(1); out.push(Object.assign({}, sg, { t0: t, from, to })); t += sg.d; from = to; });
    return { segs: out, T: t };
  }
  function evalAt(tl, t) {
    let sg = tl.segs[tl.segs.length - 1];
    for (const x of tl.segs) { if (t < x.t0 + x.d) { sg = x; break; } }
    const k = clamp((t - sg.t0) / sg.d, 0, 1), e = ease[sg.e || 'io'](k), st = {};
    KEYS.forEach(key => { st[key] = lerp(sg.from[key], sg.to[key], e); });
    st.press = sg.pf ? sg.pf(k) : lerp(sg.from.press || 0, sg.to.press || 0, e);
    return { st, sg, k };
  }

  /* ---------- drawing ---------- */
  const CX = 180;
  function ribGeo(st, i) {
    const y = 128 + i * 23 - st.up * (6 - i) / 6 * 12;
    const hw = 40 + i * 8 + st.rib * (i / 6) * 14 + st.up * (1 - i / 6) * 5;
    return { y, hw };
  }
  function cr(pts, closed) {   /* Catmull-Rom → cubic bezier path */
    const p = closed ? [pts[pts.length - 1]].concat(pts, [pts[0], pts[1]]) : [pts[0]].concat(pts, [pts[pts.length - 1]]);
    let d = 'M' + pts[0][0].toFixed(1) + ',' + pts[0][1].toFixed(1);
    for (let i = 1; i < p.length - 2; i++) {
      const p0 = p[i - 1], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2];
      d += 'C' + (p1[0] + (p2[0] - p0[0]) / 6).toFixed(1) + ',' + (p1[1] + (p2[1] - p0[1]) / 6).toFixed(1) + ' ' + (p2[0] - (p3[0] - p1[0]) / 6).toFixed(1) + ',' + (p2[1] - (p3[1] - p1[1]) / 6).toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1);
    }
    return d + (closed ? 'Z' : '');
  }
  function frontSvg() {
    return '<svg class="br-svg" viewBox="0 0 360 430" role="img" aria-label="Torso, front view: lungs, ribs, diaphragm and belly">' +
      '<path class="br-skin" id="bSkin"/>' +
      '<path class="br-abs" id="bAbs" data-m="abs"/>' +
      '<ellipse class="br-visc" id="bVisc"/>' +
      '<path class="br-lat" id="bLatL" data-m="lat"/><path class="br-lat" id="bLatR" data-m="lat"/>' +
      '<path class="br-lung" id="bLungL" data-m="recoil"/><path class="br-lung" id="bLungR" data-m="recoil"/>' +
      '<path class="br-heart" id="bHeart"/>' +
      '<g id="bRibs" class="br-ribs" data-m="ribs"></g>' +
      '<rect class="br-stern" id="bStern" x="' + (CX - 6) + '" width="12" rx="4"/>' +
      '<path class="br-dia" id="bDia" data-m="dia"/>' +
      '<path class="br-acc" id="bAccL" data-m="acc"/><path class="br-acc" id="bAccR" data-m="acc"/>' +
      '<path class="br-clav" id="bClav"/>' +
      '<rect class="br-neck" x="' + (CX - 17) + '" y="14" width="34" height="58" rx="10"/>' +
      '<path class="br-trach" id="bTrach"/>' +
      '<g id="bAir"><circle r="2.6"/><circle r="2.6"/><circle r="2.6"/><circle r="2.6"/></g>' +
      '<g class="br-lbls">' +
        '<text id="tLungs" x="22" y="160">' + E(L(UI.lbl.lungs)) + '</text><line id="lLungs"/>' +
        '<text id="tRibs" x="300" y="152" text-anchor="end">' + E(L(UI.lbl.ribs)) + '</text>' +
        '<text id="tDia" x="22" y="246">' + E(L(UI.lbl.dia)) + '</text><line id="lDia"/>' +
        '<text id="tAbs" x="22" y="352">' + E(L(UI.lbl.abs)) + '</text><line id="lAbs"/>' +
        '<text id="tSh" x="352" y="84" text-anchor="end">' + E(L(UI.lbl.sh)) + '</text>' +
      '</g>' +
      '<g class="br-arrows" id="bArr"></g>' +
    '</svg>';
  }
  function sideSvg() {
    return '<svg class="br-side" viewBox="0 0 150 230" role="img" aria-label="Torso, side view">' +
      '<path class="br-skin" id="sBody"/>' +
      '<path class="br-lung" id="sLung"/>' +
      '<path class="br-dia" id="sDia"/>' +
      '<path class="br-abs" id="sAbs"/>' +
      '<text x="6" y="224" class="br-cap">◀ ' + E(L({ en: 'front', hg: 'aage' })) + '</text><text x="144" y="224" text-anchor="end" class="br-cap">' + E(L({ en: 'back', hg: 'peeche' })) + ' ▶</text>' +
    '</svg>';
  }
  function meterSvg() {
    return '<svg class="br-meter" viewBox="0 0 300 74" preserveAspectRatio="none" aria-label="Breath pressure meter">' +
      '<rect class="br-zone" x="0" y="26" width="300" height="16"/>' +
      '<polyline class="br-trace" id="mTrace" points=""/>' +
      '<polyline class="br-live" id="mLive" points=""/>' +
      '<circle class="br-dot" id="mDot" r="3.6"/>' +
    '</svg>';
  }

  /* ---------- CSS ---------- */
  const CSS = `
.br{display:flex;flex-direction:column;gap:12px;container-type:inline-size}
.br-head{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}
.br-intro{flex:1 1 300px;font-size:12.5px;line-height:1.5;padding:9px 12px;border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--ink) 3%,var(--paper))}
.br-intro b{color:var(--hot)}
.br-lang{display:inline-flex;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:99px;overflow:hidden;flex:none}
.br-lang button{border:0;background:transparent;color:var(--ink);font:inherit;font-size:12px;font-weight:750;padding:7px 12px;cursor:pointer}
.br-lang button.on{background:var(--hot);color:var(--on-hot,#fff)}
.br-top{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}
.br-minb{margin-left:auto;white-space:nowrap}
.br.mini .br-views,.br.mini .br-mrow{display:none!important}
.br-stage{position:sticky;top:var(--br-top,0px);z-index:3;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:14px;border:1px solid var(--line,rgba(128,128,128,.22));background:var(--paper)}
.br-views{display:grid;grid-template-columns:minmax(0,2.3fr) minmax(0,1fr);gap:8px;align-items:end}
.br-views figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:2px}
.br-views figcaption{font-size:10.5px;font-weight:700;letter-spacing:.06em;color:var(--mut);text-transform:uppercase}
.br-svg{width:100%;height:auto;max-height:52vh;display:block}
.br-side{width:100%;height:auto;max-height:36vh;display:block}
.br-skin{fill:color-mix(in srgb,#8a6a5c 26%,var(--paper));stroke:color-mix(in srgb,var(--ink) 30%,transparent);stroke-width:1.2}
.br-neck{fill:color-mix(in srgb,#8a6a5c 26%,var(--paper));stroke:color-mix(in srgb,var(--ink) 30%,transparent);stroke-width:1.2}
.br-lung{fill:color-mix(in srgb,#d98a8a 50%,var(--paper));stroke:color-mix(in srgb,#b0605f 70%,transparent);stroke-width:1.2}
.br-heart{fill:color-mix(in srgb,#9c3b3b 45%,var(--paper));opacity:.75}
.br-ribs path{fill:none;stroke:color-mix(in srgb,var(--ink) 62%,var(--paper));stroke-width:3.2;stroke-linecap:round;opacity:.85}
.br-stern{fill:color-mix(in srgb,var(--ink) 55%,var(--paper));opacity:.85}
.br-clav{fill:none;stroke:color-mix(in srgb,var(--ink) 62%,var(--paper));stroke-width:3.6;stroke-linecap:round}
.br-dia{fill:none;stroke:#c2453f;stroke-width:5;stroke-linecap:round}
.br-abs{fill:#c2453f;stroke:none}
.br-visc{fill:color-mix(in srgb,#c9a27a 35%,var(--paper));opacity:.45}
.br-lat{fill:none;stroke:color-mix(in srgb,#7d5fb0 60%,transparent);stroke-width:7;stroke-linecap:round;opacity:.0}
.br-acc{fill:none;stroke:#e0893a;stroke-width:4;stroke-linecap:round;opacity:0}
.br-trach{fill:none;stroke:color-mix(in srgb,#5a7fb5 85%,var(--paper));stroke-width:7;stroke-linecap:round;stroke-linejoin:round}
#bAir circle{fill:#fff;opacity:0}
.br-lbls text{font:650 12.5px system-ui,sans-serif;fill:var(--ink)}
.br-lbls line{stroke:color-mix(in srgb,var(--ink) 40%,transparent);stroke-width:.8}
.br-arrows path{fill:none;stroke:var(--hot);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.br-cap{font:650 10px system-ui,sans-serif;fill:var(--mut)}
.br-svg [data-m],.br-side [data-m]{cursor:pointer}
.br-svg .br-sel{filter:drop-shadow(0 0 5px var(--hot))}
.br-svg .br-lat.br-sel{opacity:.85 !important}
.br-svg .br-acc.br-sel{opacity:1 !important}
.br-svg .br-ribs.br-sel path{stroke:var(--hot)}
.br-svg .br-lung.br-sel{stroke:var(--hot);stroke-width:2.4}
.br-phase{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.br-phase b{font-size:15px;letter-spacing:.06em;color:var(--hot)}
.br-phase span{font-size:12px;color:var(--mut);font-weight:700}
.br-mrow{display:flex;gap:8px;align-items:stretch}
.br-mwrap{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}
.br-mlbl{display:flex;justify-content:space-between;font-size:10.5px;font-weight:750;color:var(--mut);letter-spacing:.04em}
.br-mlbl em{font-style:normal}
.br-mlbl .ok{color:#3f9b5c}.br-mlbl .bad{color:#c2453f}
.br-meter{width:100%;height:62px;border-radius:8px;background:color-mix(in srgb,var(--ink) 5%,var(--paper));border:1px solid var(--line,rgba(128,128,128,.22))}
.br-zone{fill:#3f9b5c;opacity:.16}
.br-trace{fill:none;stroke:color-mix(in srgb,var(--ink) 30%,transparent);stroke-width:1.4;stroke-dasharray:3 3;vector-effect:non-scaling-stroke}
.br-live{fill:none;stroke:var(--hot);stroke-width:2.2;vector-effect:non-scaling-stroke}
.br-dot{fill:var(--hot)}
.br-vol{width:22px;border-radius:8px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--ink) 5%,var(--paper));position:relative;overflow:hidden;flex:none}
.br-vol i{position:absolute;left:0;right:0;bottom:0;background:color-mix(in srgb,#5a7fb5 70%,transparent);transition:height .08s linear}
.br-ctl{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.br-go{display:inline-flex;align-items:center;gap:6px;padding:8px 16px;border-radius:99px;border:1px solid var(--hot);background:var(--hot);color:var(--on-hot,#fff);font:inherit;font-weight:800;font-size:13px;letter-spacing:.04em;cursor:pointer}
.br.run .br-go{background:transparent;color:var(--hot)}
.br-chip{border:1px solid var(--line,rgba(128,128,128,.3));background:transparent;color:var(--ink);font:inherit;font-size:12px;font-weight:700;padding:6px 11px;border-radius:99px;cursor:pointer}
.br-chip.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.br-chip.bad{border-color:color-mix(in srgb,#c2453f 55%,transparent)}
.br-chip.bad.on{background:#c2453f;border-color:#c2453f;color:#fff}
.br-cap2{font-size:12.5px;font-weight:750;line-height:1.4}
.br-cap2:empty{display:none}
.br-cap2.bad{color:#c2453f}.br-cap2.good{color:#3f9b5c}
.br-side-col{display:flex;flex-direction:column;gap:10px;min-width:0}
.br-tabs{display:flex;gap:6px;flex-wrap:wrap}
.br-tabs button{border:1px solid var(--line,rgba(128,128,128,.28));background:transparent;color:var(--ink);font:inherit;font-size:12px;font-weight:750;padding:7px 12px;border-radius:99px;cursor:pointer}
.br-tabs button.on{background:var(--ink);color:var(--paper);border-color:var(--ink)}
.br-pane{display:none;flex-direction:column;gap:10px;border-radius:12px;border:1px solid var(--line,rgba(128,128,128,.22));background:color-mix(in srgb,var(--ink) 3%,var(--paper));padding:10px;font-size:12.5px;line-height:1.5}
.br-pane.on{display:flex}
.br-gh{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:var(--mut)}
.br-row{display:flex;gap:6px;flex-wrap:wrap}
.br-card{border-radius:10px;border:1px solid var(--hot);background:color-mix(in srgb,var(--hot) 6%,var(--paper));padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.br-card.bad{border-color:#c2453f;background:color-mix(in srgb,#c2453f 6%,var(--paper))}
.br .br-card h4{margin:0;font-size:14px}
.br-card p{margin:0}
.br-card p b{color:var(--hot);margin-right:4px}
.br-card.bad p b{color:#c2453f}
.br-pane ol,.br-pane ul{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:5px}
.br-pane li b{color:var(--hot)}
.br-mus{border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.22));background:var(--paper);padding:8px 10px;display:flex;flex-direction:column;gap:4px;cursor:pointer;text-align:left;font:inherit;color:inherit}
.br-mus.on{border-color:var(--hot);background:color-mix(in srgb,var(--hot) 6%,var(--paper))}
.br-mus b{font-size:13px}
.br-mus small{font-size:12px;line-height:1.45;color:color-mix(in srgb,var(--ink) 85%,transparent)}
.br-mus .sg{display:none}
.br-mus.on .sg{display:block}
.br-mus .sg i{font-style:normal;font-weight:750;color:var(--hot)}
.br-myth{border-radius:10px;border:1px solid var(--line,rgba(128,128,128,.22));background:var(--paper);padding:8px 10px}
.br-myth b{display:block;color:#c2453f;font-size:13px}
.br-myth b::before{content:'✗ '}
.br-myth span::before{content:'✓ ';color:#3f9b5c;font-weight:800}
.br-src a{color:var(--hot);word-break:break-word}
.br-note{font-size:11px;color:var(--mut);line-height:1.4}
.br-link{border:1px solid var(--hot);background:transparent;color:var(--hot);font:inherit;font-size:12px;font-weight:750;padding:7px 12px;border-radius:99px;cursor:pointer;align-self:flex-start}
@container (max-width:700px){
  .br-top{grid-template-columns:1fr}
  .br-stage{box-shadow:0 6px 14px -8px rgba(0,0,0,.35);padding:7px;gap:6px}
  .br-svg{max-height:27vh}
  .br-side{max-height:19vh}
  .br-intro{font-size:12px;padding:8px 10px}
  .br-meter{height:46px}
  .br-lbls text{font-size:15px}
  .br-plbl{display:none}
  .br-go{padding:7px 13px;font-size:12px}
  .br-chip{padding:6px 10px}
}
@media (max-height:700px){.br-svg{max-height:23vh}.br-side{max-height:16vh}}
`;
  function injectCss() {
    const old = document.getElementById('br-css'); if (old && old.dataset.v === '4') return;
    if (old) old.remove();
    const st = document.createElement('style'); st.id = 'br-css'; st.dataset.v = '4'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ---------- mount ---------- */
  function mount(el) {
    injectCss();
    let pat = 'singer', X = 10, running = false, soundOn = true, t = 0, last = 0, raf = 0, alive = true, voice = null, pane = 'pat', sel = null;
    let tl = build(pat, X), demoDone = false, histPts = [];
    let root, Q;
    if (window.BreathAnatomy && window.BreathAnatomy.pending) {
      const p = window.BreathAnatomy.pending; window.BreathAnatomy.pending = null;
      if (PAT[p]) { pat = p; tl = build(pat, X); if (PAT[p].demo) pane = 'nos'; }
    }
    const hz = p => (typeof semiFreq === 'function' ? semiFreq(p) : 155.56 * Math.pow(2, p / 12));

    function patCard() {
      const P = PAT[pat]; if (!P || P.demo) return '';
      return '<div class="br-card' + (P.good ? '' : ' bad') + '"><h4>' + (P.good ? '✓ ' : '✗ ') + E(L(P.lbl)) + '</h4>' +
        '<p><b>' + E(L(UI.what)) + '</b>' + E(L(P.what)) + '</p><p><b>' + E(L(UI.why)) + '</b>' + E(L(P.why)) + '</p></div>';
    }
    function html() {
      const chip = id => '<button type="button" class="br-chip' + (PAT[id].good ? '' : ' bad') + (pat === id ? ' on' : '') + '" data-pat="' + id + '" data-noic>' + E(L(PAT[id].lbl)) + '</button>';
      const mini = (() => { try { return localStorage.getItem('rz_anat_mini') === '1'; } catch (x) { return false; } })();
      return '<div class="br' + (mini ? ' mini' : '') + (running ? ' run' : '') + '" data-notr>' +
        '<div class="br-head"><div class="br-intro">' + L(UI.intro) + '</div>' +
          '<div class="br-lang" role="group" aria-label="Language"><button type="button" data-lang="en" class="' + (LANG === 'en' ? 'on' : '') + '" data-noic>English</button><button type="button" data-lang="hg" class="' + (LANG === 'hg' ? 'on' : '') + '" data-noic>Hinglish</button></div></div>' +
        '<div class="br-top">' +
          '<div class="br-stage">' +
            '<div class="br-views"><figure>' + frontSvg() + '<figcaption>' + E(L(UI.front)) + '</figcaption></figure><figure>' + sideSvg() + '<figcaption>' + E(L(UI.side)) + '</figcaption></figure></div>' +
            '<div class="br-phase"><b id="bPh">' + E(L(PH.rest)) + '</b><span id="bPat">' + E(L(PAT[pat].lbl)) + '</span></div>' +
            '<div class="br-mrow"><div class="br-mwrap"><div class="br-mlbl"><span>' + E(L(UI.meter)) + '</span><em id="bZone"></em></div>' + meterSvg() + '</div>' +
              '<div class="br-vol" title="' + E(L(UI.air)) + '" aria-label="' + E(L(UI.air)) + '"><i id="bVol"></i></div></div>' +
            '<div class="br-cap2" id="bCap"></div>' +
            '<div class="br-ctl"><button type="button" class="br-go" id="bGo" data-noic>' + E(L(running ? UI.stop : UI.start)) + '</button>' +
              '<button type="button" class="br-chip' + (soundOn ? ' on' : '') + '" id="bSnd" data-noic>' + E(L(UI.sound)) + '</button>' +
              '<span class="br-note br-plbl" style="margin-left:4px">' + E(L(UI.phrase)) + '</span>' + [6, 10, 15].map(s => '<button type="button" class="br-chip' + (X === s ? ' on' : '') + '" data-x="' + s + '" data-noic>' + s + 's</button>').join('') +
              '<button type="button" class="br-chip br-minb" id="bMin" aria-expanded="' + !mini + '" data-noic>' + E(L(mini ? UI.minShow : UI.minHide)) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="br-side-col">' +
            '<div class="br-tabs" role="tablist">' + UI.tabs.map(([id, t]) => '<button type="button" role="tab" data-pane="' + id + '" class="' + (pane === id ? 'on' : '') + '" data-noic>' + E(L(t)) + '</button>').join('') + '</div>' +
            /* patterns */
            '<div class="br-pane' + (pane === 'pat' ? ' on' : '') + '" data-p="pat">' +
              '<div class="br-note">' + E(L(UI.tapPat)) + '</div>' +
              '<div class="br-gh">' + E(L(UI.good)) + '</div><div class="br-row">' + ['singer', 'quiet', 'pulses'].map(chip).join('') + '</div>' +
              '<div class="br-gh">' + E(L(UI.bad)) + '</div><div class="br-row">' + ['collapse', 'clavicular', 'push'].map(chip).join('') + '</div>' +
              '<div id="bCard">' + patCard() + '</div>' +
            '</div>' +
            /* no support */
            '<div class="br-pane' + (pane === 'nos' ? ' on' : '') + '" data-p="nos">' +
              '<div>' + E(L(UI.nosIntro)) + '</div>' +
              '<div class="br-row">' + ['dGood', 'dCollapse', 'dSqueeze'].map(chip).join('') + '</div>' +
              '<div class="br-gh">' + E(L(UI.nosHead)) + '</div><ul>' + NOSUP.map(x => '<li>' + L(x) + '</li>').join('') + '</ul>' +
            '</div>' +
            /* how */
            '<div class="br-pane' + (pane === 'how' ? ' on' : '') + '" data-p="how">' +
              '<div class="br-gh">' + E(L(UI.howHead)) + '</div><ol>' + HOW.map(x => '<li>' + L(x) + '</li>').join('') + '</ol>' +
              '<div class="br-gh">' + E(L(UI.chkHead)) + '</div><ul>' + CHECKS.map(x => '<li>' + E(L(x)) + '</li>').join('') + '</ul>' +
              (typeof setTab === 'function' ? '<button type="button" class="br-link" data-stage="breath" data-noic>' + E(L(UI.practise)) + ' →</button>' : '') +
            '</div>' +
            /* muscles */
            '<div class="br-pane' + (pane === 'mus' ? ' on' : '') + '" data-p="mus">' +
              '<div class="br-note">' + E(L(UI.musTap)) + '</div>' +
              MUS.map(m => '<button type="button" class="br-mus' + (sel === m.id ? ' on' : '') + '" data-mus="' + m.id + '" data-noic><b>' + E(L(m.name)) + '</b><small>' + E(L(m.what)) + '</small><small class="sg"><i>' + E(L(UI.inSing)) + '</i> ' + E(L(m.sing)) + '</small></button>').join('') +
            '</div>' +
            /* myths */
            '<div class="br-pane' + (pane === 'myth' ? ' on' : '') + '" data-p="myth">' +
              MYTHS.map(x => '<div class="br-myth"><b>' + E(L(x.m)) + '</b><span>' + E(L(x.f)) + '</span></div>').join('') +
            '</div>' +
            /* research */
            '<div class="br-pane br-src' + (pane === 'src' ? ' on' : '') + '" data-p="src">' +
              '<ul>' + SRC.map(([t, u]) => '<li><a href="' + E(u) + '" target="_blank" rel="noopener">' + E(t) + '</a></li>').join('') + '</ul>' +
              '<div class="br-note">' + E(L(UI.note)) + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    function render() {
      el.innerHTML = html();
      root = el.querySelector('.br'); Q = s => root.querySelector(s);
      root.addEventListener('click', onClick);
      stickTop(); drawTrace(); tick(performance.now(), true);
    }
    function stickTop() {
      const d = document.getElementById('dock');
      let top = 0;
      if (d) { const cs = getComputedStyle(d); if (cs.position === 'sticky' || cs.position === 'fixed') top = d.offsetHeight; }
      root.style.setProperty('--br-top', top + 'px');
    }

    /* ---- sound ---- */
    function ensureVoice() {
      if (voice) return voice;
      const VA = window.VocalAnatomy, a = typeof ac === 'function' ? ac() : null;
      if (!VA || !VA.makeVoice || !a) return null;
      try { if (a.state === 'suspended') a.resume(); } catch (e) { }
      voice = VA.makeVoice(a, typeof MASTER !== 'undefined' && MASTER ? MASTER : a.destination, hz);
      return voice;
    }
    let voiceOn = false;
    function voiceTick(r) {
      const want = running && soundOn && r.sg.snd && r.st.press > 0.04;
      if (!want) { if (voice && voiceOn) { voice.gate(false); voiceOn = false; } return; }
      const v = ensureVoice(); if (!v) return;
      const VA = window.VocalAnatomy, p = r.st.press;
      const pitch = (r.sg.pitch || 0) + (p - 0.5) * 1.1;                /* pitch follows pressure (Sundberg) */
      const s = Object.assign({}, VA.DEF, { vib: false, tfb: 0.3, tht: 0.1, jaw: 0.75, lips: 0.5, clos: 0.58, thick: 0.35, lar: 0.45, twang: 0.12, pitch, loud: clamp(0.15 + 0.8 * p, 0, 1) });
      if (p < 0.3) s.clos = lerp(0.2, 0.58, p / 0.3);                     /* too little pressure → breathy */
      if (r.sg.v) Object.assign(s, r.sg.v(r.k, p));
      v.set(s, false);
      if (!voiceOn) { v.set(s, true); v.gate(true, 0.04); voiceOn = true; }
    }

    /* ---- meter trace (whole cycle) ---- */
    const PY = p => (70 - clamp(p, 0, 1.05) * 62).toFixed(1);     /* 0 → y70, 0.5 → y39 (zone 26–42), 1 → y8 */
    function drawTrace() {
      const n = 150, pts = [];
      for (let i = 0; i <= n; i++) { const tt = tl.T * i / n; pts.push((300 * i / n).toFixed(1) + ',' + PY(evalAt(tl, tt).st.press)); }
      const tr = Q('#mTrace'); if (tr) tr.setAttribute('points', pts.join(' '));
      histPts = []; const lv = Q('#mLive'); if (lv) lv.setAttribute('points', '');
    }

    /* ---- geometry ---- */
    function drawBody(st) {
      const g = i => ribGeo(st, i), r6 = g(6), r0 = g(0);
      const sy = -18 * st.up;
      /* skin outline */
      const side3 = g(3).hw + 22, side6 = r6.hw + 13, waist = r6.hw + 3 + st.belly * 8;
      const pts = [[CX - 20, 64], [CX - 58, 80 + sy * 0.5], [CX - 118, 96 + sy], [CX - 132, 114 + sy * 0.8], [CX - 116, 140], [CX - side3, 190], [CX - side6, 268], [CX - waist, 322], [CX - 102, 388], [CX - 98, 430],
        [CX + 98, 430], [CX + 102, 388], [CX + waist, 322], [CX + side6, 268], [CX + side3, 190], [CX + 116, 140], [CX + 132, 114 + sy * 0.8], [CX + 118, 96 + sy], [CX + 58, 80 + sy * 0.5], [CX + 20, 64]];
      Q('#bSkin').setAttribute('d', cr(pts, true));
      /* ribs */
      let rd = '';
      for (let i = 0; i < 7; i++) { const { y, hw } = g(i); rd += '<path d="M' + (CX - hw).toFixed(1) + ',' + (y + 18).toFixed(1) + ' Q' + (CX - hw * 0.55).toFixed(1) + ',' + (y - 6).toFixed(1) + ' ' + (CX - 7) + ',' + y.toFixed(1) + ' M' + (CX + 7) + ',' + y.toFixed(1) + ' Q' + (CX + hw * 0.55).toFixed(1) + ',' + (y - 6).toFixed(1) + ' ' + (CX + hw).toFixed(1) + ',' + (y + 18).toFixed(1) + '"/>'; }
      const mb = r6.y + 26;   /* costal margin */
      rd += '<path d="M' + (CX - r6.hw).toFixed(1) + ',' + mb.toFixed(1) + ' Q' + (CX - 30) + ',' + (r6.y + 2).toFixed(1) + ' ' + CX + ',' + (g(4).y + 6).toFixed(1) + ' Q' + (CX + 30) + ',' + (r6.y + 2).toFixed(1) + ' ' + (CX + r6.hw).toFixed(1) + ',' + mb.toFixed(1) + '"/>';
      Q('#bRibs').innerHTML = rd;
      const sb = Q('#bStern'); sb.setAttribute('y', (r0.y - 8).toFixed(1)); sb.setAttribute('height', (g(4).y + 8 - r0.y).toFixed(1));
      /* diaphragm: two domes, flatter and lower when contracted */
      const dTop = 212 + st.dia * 46, side = mb + 2;
      Q('#bDia').setAttribute('d', 'M' + (CX - r6.hw + 2).toFixed(1) + ',' + side.toFixed(1) + ' C' + (CX - r6.hw + 4).toFixed(1) + ',' + (dTop - 4).toFixed(1) + ' ' + (CX - 44) + ',' + (dTop - 12).toFixed(1) + ' ' + CX + ',' + (dTop + 10).toFixed(1) + ' C' + (CX + 44) + ',' + (dTop - 12).toFixed(1) + ' ' + (CX + r6.hw - 4).toFixed(1) + ',' + (dTop - 4).toFixed(1) + ' ' + (CX + r6.hw - 2).toFixed(1) + ',' + side.toFixed(1));
      const dia = Q('#bDia'); dia.style.stroke = 'color-mix(in srgb,#c2453f ' + Math.round(40 + 60 * st.dia) + '%,var(--paper))'; dia.style.strokeWidth = (3.5 + 2.5 * st.dia).toFixed(1);
      /* lungs sit on the diaphragm */
      const ap = 98 - st.up * 8, sw = st.vol * 5;
      const lung = s => {
        const o = (x) => CX + s * x;
        return cr([[o(22), ap + 6], [o(36), ap - 4], [o(g(1).hw - 4 + sw), g(1).y + 10], [o(g(3).hw - 4 + sw), g(3).y + 10], [o(r6.hw - 7 + sw), side - 10], [o(r6.hw * 0.6), dTop - 4], [o(26), dTop + 4], [o(18), 196], [o(16), 140]], true);
      };
      Q('#bLungL').setAttribute('d', lung(-1)); Q('#bLungR').setAttribute('d', lung(1));
      Q('#bHeart').setAttribute('d', 'M' + (CX - 6) + ',' + (dTop - 46).toFixed(1) + ' C' + (CX - 40) + ',' + (dTop - 40).toFixed(1) + ' ' + (CX - 30) + ',' + (dTop + 4).toFixed(1) + ' ' + (CX + 2) + ',' + (dTop + 6).toFixed(1) + ' C' + (CX + 20) + ',' + (dTop) + ' ' + (CX + 22) + ',' + (dTop - 30).toFixed(1) + ' ' + (CX + 6) + ',' + (dTop - 46).toFixed(1) + 'Z');
      /* belly: organs pushed down by the diaphragm, wall in/out */
      const v = Q('#bVisc'); v.setAttribute('cx', CX); v.setAttribute('cy', (side + 50 + st.dia * 12).toFixed(1)); v.setAttribute('rx', (r6.hw - 26 + st.belly * 7).toFixed(1)); v.setAttribute('ry', (34 - st.dia * 3).toFixed(1));
      const ab = Q('#bAbs');
      ab.setAttribute('d', cr([[CX - r6.hw + 16, mb + 6], [CX - r6.hw + 4 - st.belly * 7, 330], [CX - 74, 392], [CX, 404], [CX + 74, 392], [CX + r6.hw - 4 + st.belly * 7, 330], [CX + r6.hw - 16, mb + 6], [CX, g(5).y + 34]], true));
      ab.style.opacity = (0.05 + 0.3 * st.abs).toFixed(2);
      /* back muscle (lats) and neck helpers (only visible when selected / working) */
      Q('#bLatL').setAttribute('d', 'M' + (CX - 118) + ',' + (126 + sy * 0.6).toFixed(1) + ' Q' + (CX - r6.hw - 22).toFixed(1) + ',220 ' + (CX - r6.hw - 4).toFixed(1) + ',' + (mb + 20).toFixed(1));
      Q('#bLatR').setAttribute('d', 'M' + (CX + 118) + ',' + (126 + sy * 0.6).toFixed(1) + ' Q' + (CX + r6.hw + 22).toFixed(1) + ',220 ' + (CX + r6.hw + 4).toFixed(1) + ',' + (mb + 20).toFixed(1));
      Q('#bAccL').setAttribute('d', 'M' + (CX - 12) + ',24 L' + (CX - 30) + ',' + (88 + sy * 0.6).toFixed(1));
      Q('#bAccR').setAttribute('d', 'M' + (CX + 12) + ',24 L' + (CX + 30) + ',' + (88 + sy * 0.6).toFixed(1));
      const accOp = clamp(st.up * 1.1, 0, 1); Q('#bAccL').style.opacity = accOp; Q('#bAccR').style.opacity = accOp;
      Q('#bClav').setAttribute('d', 'M' + (CX - 10) + ',' + (88 + sy * 0.6).toFixed(1) + ' Q' + (CX - 50) + ',' + (80 + sy * 0.7).toFixed(1) + ' ' + (CX - 104) + ',' + (96 + sy).toFixed(1) + ' M' + (CX + 10) + ',' + (88 + sy * 0.6).toFixed(1) + ' Q' + (CX + 50) + ',' + (80 + sy * 0.7).toFixed(1) + ' ' + (CX + 104) + ',' + (96 + sy).toFixed(1));
      /* windpipe */
      Q('#bTrach').setAttribute('d', 'M' + CX + ',20 L' + CX + ',' + (ap + 40).toFixed(1) + ' L' + (CX - 26) + ',' + (ap + 62).toFixed(1) + ' M' + CX + ',' + (ap + 40).toFixed(1) + ' L' + (CX + 26) + ',' + (ap + 62).toFixed(1));
      /* labels with leader lines */
      const ll = (id, x1, y1, x2, y2) => { const l = Q(id); l.setAttribute('x1', x1); l.setAttribute('y1', y1); l.setAttribute('x2', x2.toFixed(1)); l.setAttribute('y2', y2.toFixed(1)); };
      ll('#lLungs', 66, 156, CX - g(2).hw + 12, g(2).y + 8);
      ll('#lDia', 88, 242, CX - r6.hw + 10, side - 10);
      ll('#lAbs', 50, 348, CX - r6.hw + 12, 350);
      Q('#tSh').setAttribute('y', (78 + sy).toFixed(1));
      /* arrows show the main movement of this moment */
      Q('#bArr').innerHTML = arrowsFor(st);
    }
    let lastSt = null, arrowDir = 0;
    function arrowsFor(st) {
      if (!lastSt || !running) return '';
      const dv = st.vol - lastSt.vol, out = [];
      const r6 = ribGeo(st, 6);
      if (Math.abs(dv) > 0.0006) arrowDir = dv > 0 ? 1 : -1;
      if (!arrowDir) return '';
      const a = (x1, y1, x2, y2) => { const ang = Math.atan2(y2 - y1, x2 - x1), h = 6; return '<path d="M' + x1.toFixed(1) + ',' + y1.toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' M' + (x2 - h * Math.cos(ang - 0.5)).toFixed(1) + ',' + (y2 - h * Math.sin(ang - 0.5)).toFixed(1) + ' L' + x2.toFixed(1) + ',' + y2.toFixed(1) + ' L' + (x2 - h * Math.cos(ang + 0.5)).toFixed(1) + ',' + (y2 - h * Math.sin(ang + 0.5)).toFixed(1) + '"/>'; };
      const ribMove = st.rib - lastSt.rib, upMove = st.up - lastSt.up, diaMove = st.dia - lastSt.dia;
      if (Math.abs(ribMove) > 0.0006) { const s = ribMove > 0 ? 1 : -1, y = ribGeo(st, 5).y + 10; out.push(a(CX + r6.hw + 4 - s * 8, y, CX + r6.hw + 4 + s * 10, y), a(CX - r6.hw - 4 + s * 8, y, CX - r6.hw - 4 - s * 10, y)); }
      if (Math.abs(diaMove) > 0.0006) { const s = diaMove > 0 ? 1 : -1, y = 212 + st.dia * 46; out.push(a(CX + 60, y - s * 10, CX + 60, y + s * 10)); }
      if (Math.abs(upMove) > 0.001) { const s = upMove > 0 ? -1 : 1, y = 80 - 18 * st.up; out.push(a(CX + 122, y - s * 8, CX + 122, y + s * 8), a(CX - 122, y - s * 8, CX - 122, y + s * 8)); }
      return out.join('');
    }
    function drawSide(st) {
      const sy = -9 * st.up, chest = 52 - st.rib * 5 - st.up * 6, belly = 56 - st.belly * 15;
      Q('#sBody').setAttribute('d', cr([[76, 6], [74, 26], [66, 44 + sy * 0.6], [chest + 2, 66 + sy * 0.4], [chest, 92], [chest + 2, 120], [belly, 158], [60, 192], [68, 222], [120, 222], [124, 196], [118, 160], [122, 110], [120, 66 + sy * 0.4], [108, 40 + sy], [98, 24], [98, 6]], true));
      const dTop = 92 + st.dia * 22;
      Q('#sDia').setAttribute('d', 'M' + (chest + 6).toFixed(1) + ',126 C' + (chest + 14).toFixed(1) + ',' + (dTop - 6).toFixed(1) + ' 96,' + (dTop - 8).toFixed(1) + ' 114,' + (142 - st.dia * 4).toFixed(1));
      Q('#sLung').setAttribute('d', cr([[84, 54 + sy * 0.5], [chest + 10, 74], [chest + 10, 112], [chest + 14, 122], [92, dTop - 2], [112, 128], [112, 80], [100, 58 + sy * 0.5]], true));
      const a = Q('#sAbs'); a.setAttribute('d', 'M' + (chest + 4).toFixed(1) + ',128 Q' + (belly - 2).toFixed(1) + ',156 ' + 64 + ',194'); a.style.fill = 'none'; a.style.stroke = '#c2453f'; a.style.strokeWidth = (2 + 4 * st.abs).toFixed(1); a.style.opacity = (0.25 + 0.7 * st.abs).toFixed(2);
      const d = Q('#sDia'); d.style.stroke = 'color-mix(in srgb,#c2453f ' + Math.round(40 + 60 * st.dia) + '%,var(--paper))';
    }
    function drawAir(st, r) {
      const cs = Q('#bAir').children, dir = r && r.sg ? (r.sg.ph === 'in' ? 1 : (r.st.press > 0.04 || r.sg.ph === 'out' || r.sg.ph === 'rest') ? -1 : 0) : 0;
      const now = performance.now() / 1000;
      for (let i = 0; i < cs.length; i++) {
        const ph = ((now * 0.9 + i / cs.length) % 1), y = dir > 0 ? 24 + ph * 100 : 124 - ph * 100;
        cs[i].setAttribute('cx', CX); cs[i].setAttribute('cy', y.toFixed(1)); cs[i].style.opacity = running && dir ? (0.85 * Math.sin(Math.PI * ph)).toFixed(2) : 0;
      }
    }

    /* ---- frame ---- */
    function frame(now) { if (!alive) return; tick(now, false); raf = requestAnimationFrame(frame); }
    function tick(now, still) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      if (running && !still) {
        t += dt;
        if (t >= tl.T) {
          if (PAT[pat].demo) { t = tl.T - 0.0001; running = false; demoDone = true; root.classList.remove('run'); Q('#bGo').textContent = L(UI.start); }
          else { t = t % tl.T; histPts = []; }
        }
      }
      const r = evalAt(tl, running || demoDone ? t : 0);
      const st = running || demoDone ? r.st : Object.assign({}, REST);
      drawBody(st); drawSide(st); drawAir(st, running ? r : null);
      lastSt = st;
      /* phase + caption */
      Q('#bPh').textContent = running ? L(PH[r.sg.ph]) + (r.sg.ph === 'sing' && PAT[pat].demo ? (r.sg.pitch ? ' · Pa' : ' · Sa') : '') + ' · ' + Math.max(0, Math.ceil(r.sg.t0 + r.sg.d - t)) : L(PH.rest);
      const cap = Q('#bCap');
      if (running && r.sg.cap) { cap.textContent = L(r.sg.cap); cap.className = 'br-cap2 ' + (PAT[pat].good ? 'good' : 'bad'); }
      else if (!running && !demoDone) { cap.textContent = PAT[pat].demo ? L(UI.nosPress) : ''; cap.className = 'br-cap2'; }
      /* meter */
      const x = (300 * (running || demoDone ? t : 0) / tl.T);
      const dot = Q('#mDot'); dot.setAttribute('cx', x.toFixed(1)); dot.setAttribute('cy', PY(st.press));
      if (running) { histPts.push(x.toFixed(1) + ',' + PY(st.press)); if (histPts.length > 500) histPts.shift(); Q('#mLive').setAttribute('points', histPts.join(' ')); }
      const z = Q('#bZone'), p = st.press;
      if (running && r.sg.snd) { const k = p < 0.4 ? 'low' : p > 0.62 ? 'high' : 'ok'; z.textContent = L(UI[k]); z.className = k === 'ok' ? 'ok' : 'bad'; }
      else { z.textContent = L(UI.zone) + ' ▬'; z.className = 'ok'; }
      Q('#bVol').style.height = Math.round(clamp(st.vol, 0, 1) * 100) + '%';
      voiceTick(r);
    }

    /* ---- actions ---- */
    function setRun(v) {
      running = v; root.classList.toggle('run', v); Q('#bGo').textContent = L(v ? UI.stop : UI.start);
      if (v) { if (demoDone || t >= tl.T) t = 0; demoDone = false; histPts = []; if (soundOn) ensureVoice(); }
      else if (voice && voiceOn) { voice.gate(false); voiceOn = false; }
    }
    function choosePat(id) {
      setRun(false); pat = id; tl = build(pat, X); t = 0; demoDone = false;
      root.querySelectorAll('[data-pat]').forEach(b => b.classList.toggle('on', b.dataset.pat === id));
      Q('#bPat').textContent = L(PAT[id].lbl);
      const c = Q('#bCard'); if (c && !PAT[id].demo) c.innerHTML = patCard();
      drawTrace();
      if (root.offsetWidth < 700) { const tabs = Q('.br-tabs'); if (tabs) revealBelow(tabs); }
    }
    function revealBelow(elm) {
      try {
        const stg = Q('.br-stage'), sb = (parseFloat(getComputedStyle(stg).top) || 0) + stg.offsetHeight, r = elm.getBoundingClientRect();
        if (r.top < sb + 4 || r.top > innerHeight - 80) window.scrollBy({ top: r.top - sb - 8, behavior: 'smooth' });
      } catch (e) { }
    }
    function selMus(id) {
      sel = sel === id ? null : id;
      root.querySelectorAll('[data-mus]').forEach(b => b.classList.toggle('on', b.dataset.mus === sel));
      root.querySelectorAll('.br-svg [data-m]').forEach(n => n.classList.toggle('br-sel', n.dataset.m === sel));
    }
    function onClick(e) {
      const b = e.target.closest('button,[data-m]'); if (!b || !root.contains(b)) return;
      if (b.dataset.lang) { if (b.dataset.lang !== LANG) { LANG = b.dataset.lang; try { localStorage.setItem('rz_va_lang', LANG); } catch (x) { } setRun(false); render(); } return; }
      if (b.id === 'bMin') { const m = !root.classList.contains('mini'); root.classList.toggle('mini', m); try { localStorage.setItem('rz_anat_mini', m ? '1' : '0'); } catch (x) { } b.textContent = L(m ? UI.minShow : UI.minHide); b.setAttribute('aria-expanded', String(!m)); return; }
      if (b.id === 'bGo') { if (running) setRun(false); else setRun(true); return; }
      if (b.id === 'bSnd') { soundOn = !soundOn; b.classList.toggle('on', soundOn); if (!soundOn && voice && voiceOn) { voice.gate(false); voiceOn = false; } return; }
      if (b.dataset.x) { X = +b.dataset.x; root.querySelectorAll('[data-x]').forEach(c => c.classList.toggle('on', c === b)); const wasRun = running; setRun(false); tl = build(pat, X); t = 0; drawTrace(); if (wasRun) setRun(true); return; }
      if (b.dataset.pane) { pane = b.dataset.pane; root.querySelectorAll('[data-pane]').forEach(x => x.classList.toggle('on', x === b)); root.querySelectorAll('.br-pane').forEach(p => p.classList.toggle('on', p.dataset.p === pane)); if (root.offsetWidth < 700) revealBelow(Q('.br-tabs')); return; }
      if (b.dataset.pat) { choosePat(b.dataset.pat); return; }
      if (b.dataset.mus) { selMus(b.dataset.mus); return; }
      if (b.dataset.m) { const m = b.dataset.m; pane = 'mus'; root.querySelectorAll('[data-pane]').forEach(x => x.classList.toggle('on', x.dataset.pane === 'mus')); root.querySelectorAll('.br-pane').forEach(p => p.classList.toggle('on', p.dataset.p === 'mus')); if (sel !== m) selMus(m); const card = Q('[data-mus="' + m + '"]'); if (card && root.offsetWidth < 700) revealBelow(card); return; }
      if (b.dataset.stage) { setRun(false); if (typeof setTab === 'function') setTab(b.dataset.stage); }
    }
    function onResize() { if (root) stickTop(); }
    window.addEventListener('resize', onResize);
    render();
    raf = requestAnimationFrame(frame);
    return function stop() {
      if (!alive) return;
      alive = false; cancelAnimationFrame(raf); window.removeEventListener('resize', onResize);
      if (voice) { voice.dispose(); voice = null; }
    };
  }

  window.BreathAnatomy = { mount, PAT, MUS, build, evalAt, pending: null };
})();
