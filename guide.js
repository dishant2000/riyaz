'use strict';
/* ============ GUIDE: simple daily-habit instructions ============ */
PAGES.guide = el => {
  const step = (n, t, d) => '<li class="gstep"><span class="gn">' + n + '</span><div><b>' + t + '</b><p>' + d + '</p></div></li>';
  el.innerHTML =
    '<section class="box hero"><div class="kicker">START HERE</div><h2>ROZ KA RIYAZ, 3 STEP ME</h2>' +
    '<ol class="gsteps">' +
    step(1, 'TODAY tab kholo → START RIYAZ dabao', 'Headphones lagao. Tanpura apne aap nahi chalta, upar TANPURA button dabao. Bas.') +
    step(2, 'Timer follow karo aur gao', 'Har stage ka timer chalta hai aur stage badalte hi beep aata hai. Screen pe jo exercise dikhe wahi karo. Zyada sochna nahi hai.') +
    step(3, 'Khatam hone par 1 line likho', 'Har stage ke neeche NOTES me "kya feel hua" likho. Bas ek line kaafi hai. Isi se improvement dikhta hai.') +
    '</ol></section>' +

    '<section class="box"><h3>HABIT BANANE KE 5 SIMPLE RULES</h3><ul class="focus tips">' +
    ['Roz ek hi time: jaise chai se pehle ya raat ko khana khane ke baad. Time fix hoga to dimaag sochega nahi.',
     'Kam se kam wala din: mann na ho to LIGHT DAY (10 min) dabao. Streak tootna nahi chahiye, perfect hona zaroori nahi.',
     'Streak dekho: TODAY tab pe DAY STREAK aur heatmap dikhta hai. Khali dabba dekh ke bura lagta hai, wahi kaam karta hai.',
     'Pehle 7 din sirf routine follow karo. Settings mat badlo, naye exercise mat jodo.',
     'Hafte me ek baar (jaise Sunday) pichle notes padho aur ek recording sunke compare karo.'
    ].map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><h3>HAR TAB KYA KARTA HAI</h3><ul class="focus tips">' +
    [['TODAY', 'Aaj ka plan, START RIYAZ, streak, minutes badalna.'],
     ['1 BREATH', 'Saans ka pacer aur ek saans me kitna lamba gaa sakte ho.'],
     ['2 STABLE NOTE', 'Sa hold karo, live meter dikhata hai sur kitna sthir hai.'],
     ['3 SOVT', '10 straw / trill / hum exercises. Roz 4 suggest hote hain (★ AAJ).'],
     ['4 ALANKAR', 'Random alankar, rhythm aur dynamics ke saath. SURPRISE ME dabao aur gao.'],
     ['5 EAR TRAINING', 'Icebreaker: swara pehchano, fast phrases, resolve drill. 30 min ke routine me default OFF hai. Chahiye to TODAY ke planner me tick kar do ya is tab me alag se practice karo.'],
     ['6 SONG', 'Hafte ka ek gaana ya swaramalika, 7 din ka plan aur recording.'],
     ['GUIDE / TIPS', 'Ye page aur voice care ke tips.'],
     ['DATA & SYNC', 'Backup, aur optional Google Drive sync (phone aur laptop dono pe same data).']
    ].map(x => '<li><span><b>' + esc(x[0]) + '</b> → ' + esc(x[1]) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><h3>AUDIO BAR (UPAR)</h3><ul class="focus tips">' +
    ['TANPURA aur METRO: ek tap me on / off. Phone pe baaki settings "⚙ AUDIO" ke andar hain.',
     'SA: apni awaaz ke hisaab se chuno. Aaraam se gaa sako wahi sahi hai. Pata na ho to D ya D# se shuru karo (kam awaaz) ya F se (aam awaaz), gala kasne lage to neeche karo.',
     'SOUND: harmonium, grand piano, e-piano ya synth. Jo sunne me aasan lage wahi rakho.',
     'THEME: cream, sage, sky, lavender, night ya GTA 6 vice sunset. Jo aankhon ko aaram de wahi rakho.',
     'TANPURA FILE: apna tanpura audio load kar sakte ho. Phir SA ko us file ki key se match karo.',
     '♫ TRACKS: apne YouTube backing tracks ka link save karo. Kisi bhi tab me play, pause, agla, pichla, loop aur speed chal jati hai. Drive sync on ho to tracks bhi sync hote hain.'
    ].map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><h3>PEHLA HAFTA (SUGGESTED)</h3><ul class="focus tips">' +
    ['Din 1-2: sirf TODAY se START RIYAZ. Kuch aur mat chhedo.',
     'Din 3-4: Stable note ka meter dekho. Wobble kam karne pe dhyan do.',
     'Din 5-6: Ear training me Level 1 (Sa Ga Pa) 90% sahi karo, phir Level 2.',
     'Din 7: SONG tab me ek chhota gaana chuno, notes dekho aur ek recording lo.'
    ].map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><h3>PHONE ME USE KARNA</h3><ul class="focus tips">' +
    ['Chrome me link kholo → menu → "Install app" / "Add to Home screen". Phir ye app ki tarah khulega.',
     'Mic wale tools (meter, Sing the Sur, recording) ke liye mic permission do.',
     'Headphones zaroor lagao, warna tanpura mic me aa jata hai aur sur galat padha jata hai.',
     'Timer chalte waqt screen on rakhna padta hai. Phone ko side me rakh ke gao.',
     'Phone aur laptop dono pe same data chahiye to DATA & SYNC me Google Drive connect karo.'
    ].map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><h3>ATAK JAO TO</h3><ul class="focus tips">' +
    ['Awaaz nahi nikal rahi / bhaari hai: SOVT se shuru karo, zor mat lagao.',
     'Sur nahi pakad paa rahe: tanpura volume badhao aur SA ko apni range me neeche karo.',
     'Ear training mushkil: Level 1 me wapas jao aur sirf 3 swara pe chalo.',
     'Mann nahi: LIGHT DAY dabao aur sirf 10 min karo.'
    ].map(x => '<li><span>' + esc(x) + '</span></li>').join('') + '</ul></section>' +

    '<section class="box"><a class="btn hot big" href="#today">TODAY PE JAO →</a></section>';
};
