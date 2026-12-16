'use strict';
/* ============ 7 · LEARN — Friendly Music Theory & History ============ */
(function () {
  const LRN_TABS = ['NOTES', 'CHORDS', 'FUNCTIONS', 'PROGRESSIONS', 'RHYTHM', 'GENRES', 'VOCAL', 'ELEMENTS', 'ANATOMY'];
  /* display order only: tab indices stay fixed (deep links + LearnDaily use them) */
  const LRN_ORDER = [8, 0, 1, 2, 3, 4, 5, 6, 7];
  const LAB_INTRO = { what: 'Tap chords by how they FEEL to build your own chord story.', why: 'You do not need to memorise rules — hear the mood shift step by step as you experiment.' };

  const INTRO = [
    { what: 'Music uses 12 notes (swaras) in a loop. Sa is always Home.', why: 'Some notes feel completely rested at Home, while others pull gently back toward Sa like a magnet.' },
    { what: 'A chord is 3 or more notes played together (measured in W = Whole steps, H = Half steps).', why: 'Mixing notes is like mixing colours — it turns one note into a mood: happy, sad, tense, or dreamy.' },
    { what: 'Chords play story roles: staying Home, going for a Walk, or a Cliffhanger.', why: 'Once you hear these 3 roles, you can guess where almost any song wants to go next.' },
    { what: 'A progression is a repeating path of chords.', why: 'Millions of songs — from Bollywood and Pop to Blues and Jazz — reuse these exact same paths.' },
    { what: 'Rhythm slices time into an even pulse grouped around Beat 1 (Sam).', why: 'Feel where Beat 1 lands and you lock in with any tabla player or drummer instantly.' },
    { what: 'Every style of music grew out of a real place, time, and human story.', why: 'Knowing the era and "secret trick" of each genre makes listening way deeper.' },
    { what: 'Daily vocal routine, register diagnosis, arpeggio patterns, technique videos & throat care.', why: 'Smart warmups, hydration & pacing unlock high notes and distortion safely without straining.' },
    { what: 'Music is a language. Notes are only 1 of its 10 elements, and you could list a hundred more.', why: 'Most theory teaches only notes. Groove, feel and expression live in the other nine, and you pick them up the way you picked up speaking.' },
    { what: 'An interactive side view of your voice: larynx, vocal folds, soft palate, tongue, jaw, lips. Move each part and hear it.', why: 'Teacher cues like "lift the palate" or "open the throat" make sense once you can see and hear what the part does.' }
  ];

  /* ---- NOTES tab: "No Wrong Notes" (from our Wooten / Music Lesson discussion) ---- */
  const NO_WRONG = [
    { t:'Right more than half the time', d:'A major scale (Bilawal) uses 7 of the 12 notes. Land on a random note and you are "in" about 58% of the time (a pentatonic uses 5 of 12, about 42%).' },
    { t:'Never more than a half step away', d:'Every "out" note sits right next to an "in" note. Step one half step up or down and you are home again. You cannot really be lost.', seq:[1,0], seqLbl:'Hear Re♭ → Sa' },
    { t:'Wrong → right is beautiful', d:'An out note creates tension, and stepping to an in note releases it. That pull is the same idea as RESOLVE in Ear Training. Played with confidence, it sounds intentional, not like a mistake.', seq:[0,4,7,6,7], seqLbl:'Hear tension → release' },
    { t:'Massaging the note', note:'Wooten', d:'Go out → in, out → in, again and again. The "wrong" note slowly starts to sound right, because the ear learns where it is heading. It is a way to fix a mistake after it already happened.', seq:[3,4,3,4,3,4], seqLbl:'Hear massaging' },
    { t:'Every note is usable', note:'Wooten', d:'With groove, tone and feel behind it, even a plain chromatic run through all 12 notes sounds musical. How you play a note matters more than which note it is.', seq:[0,1,2,3,4,5,6,7,8,9,10,11,12], seqLbl:'Hear all 12' },
    { t:'Wrong octave, not wrong note', note:'Wooten', d:'Sa and komal Re played together, side by side, clash. Move Sa up an octave and the same two notes become a soft major 7th. Or leave them where they are and add other notes around them, and the clash sounds rich. The notes never changed, only their place and their company. The rule says a half step clashes, but context decides.', demos:[
      { seq:['0+1'], lbl:'Side by side', dur:1.6, step:1800 },
      { seq:['1+12'], lbl:'Sa up an octave', dur:1.6, step:1800 },
      { seq:['-2+0+1+5+8'], lbl:'Inside a chord', dur:1.8, step:2000 }
    ]},
    { t:'Listen to the note', note:'Wooten', d:'Each note has its own pull against Sa, and the same note says something different when the chord or raag changes. Let the note tell you where it wants to go instead of forcing it.' },
    { t:'Random note practice', note:'Wooten', d:'With the tanpura on, jump to any swara with no sargam pattern and sing it cleanly and confidently. It is harder than it sounds, because habits keep pulling you into patterns. It rehearses mistakes, so real ones stop scaring you. If a note feels out, slide a half step and settle. A kid playing air guitar never plays a wrong note.' }
  ];

  /* ---- ELEMENTS tab: music as a language + the 10 elements ---- */
  const ELEM_PANELS = [
    { open:0, short:'Language', title:'Music Is a Language', sub:'Learn it the way you learned to speak', items:[
      { t:'Ingest, do not just study', d:'Nobody learns their mother tongue from a grammar book. You heard fluent speakers all day and it sank in. Music works the same way: listen a lot to people who already speak it well.' },
      { t:'Jam with experts from day one', d:'A baby talks with fluent adults from the start, and nobody stops them to correct every word. Play and sing along with recordings, the tanpura and better musicians, even as a beginner.' },
      { t:'Mistakes are part of talking', d:'Nobody says every word perfectly. A note you did not plan is not a failure. Keep the conversation going.' },
      { t:'Theory comes later', d:'Grammar is useful once you can already talk. Music theory is the same: helpful, but not a gate you must pass before you are allowed to play.' },
      { t:'Where this comes from', note:'Book', d:'Victor Wooten, "The Music Lesson" (2006), and his talk "Music as a Language".' }
    ]},
    { open:1, short:'10 Elements', elems:1, title:'The 10 Elements', sub:'Music = talking · one analogy each', items:[
      { t:'1 · Notes', d:'What you play: which swaras, in which order. In speech these are the words. Right notes alone are like right words with no expression yet.' },
      { t:'2 · Articulation', d:'How each note starts and ends, and how long it lasts (duration): legato (joined, smooth), staccato (short, separate), accents, slides and bends, open vs closed tabla strokes. In speech this is pronunciation. More in "Articulation: The Life of a Note" below.' },
      { t:'3 · Technique', d:'Physical control: breath, posture, fingers, and the speed and accuracy that riyaz builds. In speech this is control of your tongue. It is a tool, not the goal.' },
      { t:'4 · Feel', d:'The emotional vibe and body sense: relaxed, urgent, laid-back, pushing. Slightly behind the beat feels chill, slightly ahead feels energetic. In speech this is your mood. Mostly learned by listening and playing.' },
      { t:'5 · Dynamics', d:'How loud or soft: p (soft), f (loud), crescendo (growing louder), diminuendo (fading). In speech this is volume, from whispering a secret to stressing a point. Without dynamics music sounds flat.' },
      { t:'6 · Rhythm', d:'When notes come and how long they last. In speech this is speed and pauses. Rhythm is the skeleton, groove is its life. Fun link: halve 440 Hz again and again and you reach beats per minute, so rhythm is pitch slowed down.' },
      { t:'7 · Tone', d:'The colour of your sound: warm, bright, dark, breathy, gritty. Same note, different sound. In speech this is voice texture: one "hello" and you know Amitabh from Arijit.' },
      { t:'8 · Phrasing', d:'Tying notes into sentences: where it starts, peaks, breathes and ends. In speech this is making sentences and pausing in the right place. Any element can be phrased, not only notes: dynamics, tone, rhythm too.' },
      { t:'9 · Space', d:'What you do NOT play: rests, silence, gaps. It gives the listener a breath and makes the next note land harder. In speech this is the pause before a punchline. What you leave out matters as much as what you play.' },
      { t:'10 · Listening', d:'The most important one. Hear yourself (tone, timing, dynamics), hear others (react and give space in a jugalbandi), and listen to lots of music, because feel, tone and phrasing come from there. In speech: a good talker also listens.' }
    ]},
    { open:0, short:'No Wrong Notes', book:1, title:'No Wrong Notes', sub:'The Music Lesson · Measure Two (Notes)', items: NO_WRONG.concat([
      { t:'Lost and found', d:'Michael quotes the old hymn "Amazing Grace": "I once was lost, but now am found; was blind, but now I see." In the hymn a lost person is brought home. A "wrong" note is never really lost either: one half step and you are home. The real problem is the fear, not the note.' },
      { t:'The happy accident', d:'Listen before you judge. The note you landed on by accident may sound better than the one you meant to play. Some of the best phrases started as mistakes that someone chose to keep.' },
      { t:'You can change the past', d:'A mistake has already happened, but what it means is decided by your next note. Repeat it on purpose and resolve it, and the "error" becomes an idea. The same is true outside music.' },
      { t:'Right notes can sound wrong', d:'Use one "right" note too much and it gets boring or even annoying. A note is not right or wrong by itself. How and when you use it decides.' },
      { t:'Notes are alive', d:'Players who only know theory spend their time telling notes where to go. Each note already has a direction it wants to move in. Listen to it instead of ordering it around.' },
      { t:'The player, not the notes', d:'At the end of the chapter Michael plays every note on the bass, all 12, up and down, and none of them sound bad. Victor admits it is because Michael is playing them. The notes were the same; the confidence, listening and intention behind them made the difference. That is the whole lesson.' },
      { t:'Try it on the tanpura', note:'Exercise', d:'Put on Sa. Sing any random note, then slide a half step up or down to the nearest note of the raag. Repeat the same move 3 or 4 times. Notice how the "wrong" note slowly starts to sound like tension you chose, not a mistake. That pull is meend.', seq:[1,0,1,0,1,0], seqLbl:'Hear out → in' }
    ]) },
    { open:0, short:'Articulation', book:1, title:'Articulation: The Life of a Note', sub:'The Music Lesson · Measure Three', items:[
      { t:'Same notes, different life', d:'Play the same notes short and sharp, then long and joined. The pitch did not change, yet they feel like different notes, sometimes even a different pitch. How a note starts, how long it lasts and how it ends changes how the ear hears it.', demos:[
        { seq:[0,4,7,4,0], lbl:'Short & sharp', dur:0.14, step:330 },
        { seq:[0,4,7,4,0], lbl:'Long & joined', dur:0.95, step:640 }
      ]},
      { t:'Every note has a life', d:'Each note has a beginning (the attack), a middle (how it is held) and an end (how it is released). Listen for all three. If you listen closely, a whole world lives inside one note.' },
      { t:'Sharp attack, short note', d:'A loose rule, not a law: the sharper the attack, the shorter the note tends to be, and a soft start usually goes with a longer note. Staccato sargam is a light push and let go. Aalaap is a soft start and a long hold.' },
      { t:'Length decides the feel', d:'In a slow 3/4 song the bass held each note almost a full bar but cut it just before the next downbeat. A little shorter and the song bounces, a little longer and it drags. Same notes, same rhythm, different feel.', demos:[
        { seq:[-12,-5,-7,-5], lbl:'Short: bouncy', dur:0.3, step:900 },
        { seq:[-12,-5,-7,-5], lbl:'Cut before the beat', dur:0.8, step:900 },
        { seq:[-12,-5,-7,-5], lbl:'Full: heavier', dur:1.15, step:900 }
      ]},
      { t:'Give your notes air', d:'Many players attack hard and fast and never let a note ring. Notes are alive and need to breathe. The song tells you how much air each one needs.' },
      { t:'Breathe with the music', note:'Exercise', d:'Put on a song and take one breath with each note the bass or singer plays. Then sing along and breathe with your own notes: a longer note means a longer breath. Do it at least twice. It starts to feel like meditation, and you end up learning the song without trying.', demos:[
        { seq:[0,2,4,2,0], lbl:'Breathe along', dur:2.4, step:2800 }
      ]},
      { t:'Listen to what you dislike', d:'"I hate this genre" says more about how you listen than about the music. Pick a style you find boring and follow only one thing, like where each note ends. You will hear skill you missed, and you may even start to enjoy it.' }
    ]},
    { open:0, short:'The Mounds', book:1, title:'The Mounds: Spirit & Beauty', sub:'The Music Lesson · end of Measure Three', items:[
      { t:'The scene', note:'Story', d:'Michael takes Victor up a hill above a river. On the other side are old Native American mounds: one big mound about 20 feet high with 13 smaller ones around it. From the hill they look like little bumps. Michael says: those are notes.' },
      { t:'Zoom out first', d:'From far away you see all the mounds as one shape, the way you can get a feel for a whole song or raag before the details. Then you walk closer to read each note. Listen to the whole first, then zoom in.' },
      { t:'Notes are footprints', d:'Every step leaves a track and every note leaves a piece of you. A good tracker can read an animal\'s speed, direction and mood from its tracks. A good listener can read a player the same way.' },
      { t:'The key is the big mound', d:'Standing on the big mound, you see the small ones placed in a horseshoe around it. They are there to support it. A key or raag works like that: the other notes exist to point at Sa and make it feel like home.', seq:[0,2,0,-1,0,4,2,0], seqLbl:'Hear notes circling Sa' },
      { t:'Groove before key: why before where', d:'Before the mounds were placed, the builders needed a reason. The reason (why) is the groove; the placement (where) is the key. In music, know why you are playing, the feeling and the purpose, before you choose the notes.' },
      { t:'Stop hunting, start receiving', d:'Victor tries hard to find the answer and gets nothing. Michael says he hunts for answers the same way he hunts for notes, and tells him to let go of the need to be in charge. Then he tricks him: "Tomorrow we build a mound like this in your back yard." Victor blurts out "Why?" and that one word was the answer. He still did not see it, because he expected something cleverer. Letting go of control means dropping your picture of what the answer should look like, so you can notice it when it shows up.' },
      { t:'Prepare, then let go', d:'Letting go is not doing nothing. Do the riyaz, the theory and the breath work. Then, while you sing, stop searching and start listening. Squeezing for a high note tightens the throat; forcing yourself to be in tune makes the voice stiff. Listening to the tanpura lets the voice settle by itself.' },
      { t:'Sa two ways', note:'Exercise', d:'With the tanpura on, first sing Sa three times while trying hard to hit it perfectly. Notice your body. Then close your eyes, take two slow breaths, just listen, and let the voice drift onto Sa when it wants to. Three times. Compare which one locked in faster and which felt lighter. Most people find the second one.' },
      { t:'Tune your ear to one thing', d:'Michael parts the grass to show one deer track. Once Victor knows what to look for, tracks appear all over the mound, the way every blue thing in a room jumps out once you think "blue". Ears work the same way: listen to a song once for only the bass, once for only the note endings, once for only the breaths.' },
      { t:'Tracks are sheet music', d:'Michael lays a stick next to each hoof print: the print becomes the note head, the stick the stem, and the ground becomes sheet music. Groups of four prints mean the deer was running, groups of two mean walking, like four or two notes in a bar. A sharp, clean print means a short, quick step. The edges even show where the deer was about to turn, the way articulation shows a player\'s intention.' },
      { t:'Music is a window into a person', d:'You can often hear when a player is sad, happy or nervous. Like tracks, notes carry the state of whoever made them. When you sing, your state is in the sound too.' },
      { t:'Spirit: felt but not seen', d:'There is no food or water on top of the mound, and animals do not like being out in the open, yet the deer keep coming. Something draws them that we cannot see. What we sense but cannot see is called spirit. Music is the same: you cannot see it, yet everyone feels it. "Spiritual" here does not mean religion. It means the real thing you can only feel.' },
      { t:'Play without being watched', d:'Michael takes off his boots and runs around the mound on all fours like an animal, happy as a puppy in snow. Victor wants to join but is too embarrassed and walks. Being self-conscious blocks you from the part of music that is play.' },
      { t:'Beauty is felt, not proved', d:'Victor asks for proof that the place is spiritual. Michael answers that proof is only someone\'s point of view; what matters is what you learned. Victor saw beauty from four views: from the hill, standing on the mound, in the tracks, and with his eyes closed. The feeling was the same every time, so how can it be wrong? Nobody can measure or touch beauty itself, only things that carry it. It lives in you, and you put it into whatever you choose. Music works the same way: it is not in the notes on paper but in the player and the listener.' },
      { t:'Many become one', d:'Michael quotes two old writers. Coleridge: "The beautiful is that in which the many, still seen as many, become one." Like 13 mounds and one big one forming one place, or many separate notes that keep their own colour and still become one song or raag. And Keats: "Beauty is truth, truth beauty." An honest note is a beautiful note.' },
      { t:'A place you choose', d:'Michael never says the mound is more spiritual than anywhere else. It is spiritual because people chose to see it that way. Your riyaz corner, your tanpura and your Sa become special the same way: by how you treat them.' },
      { t:'In one line', note:'Summary', d:'Every note is a footprint of who you are. Know why you sing before what you sing, stop hunting and listen, and remember that the beauty is not in the notes but in you.' },
      { t:'Where this comes from', note:'Book', d:'Victor Wooten, "The Music Lesson" (2006), end of Measure Three (Articulation/Duration). Retold here in our own words.' }
    ]},
    { open:0, short:'Technique', book:1, title:'Technique: The Hand-Drill & The Warning', sub:'The Music Lesson · Measure Four', items:[
      { t:'The scene', note:'Story', d:'Michael kneels by a cedar board, spins a stick between his palms and has a glowing coal in under a minute, then blows a pile of dry grass into flame right in his hands. Victor asks if it is magic. Michael says yes: it is called technique. Without proper technique, nothing happens.' },
      { t:'Technique sets the other elements free', d:'You can know every note and have great ideas, but without enough technique you cannot get them out, and you just frustrate yourself. Your technique can be unusual; it only has to be good enough to let you use groove, dynamics, tone and phrasing whenever you want.' },
      { t:'Use both hands equally', d:'Victor\'s fire stick wobbles because he favours his stronger hand. Most musicians do the same without noticing, and it quietly limits them. For a singer the "weaker hand" is the weak part of the voice: head voice, the low range, soft singing, one vowel. Give it the same attention as your favourite part.' },
      { t:'Good enough to forget it', d:'The goal is technique so solid that you forget it, and then even forget the instrument. When you talk, tongue, lips, breath and vocal folds are all working, but you never think about them. For a singer this is literal: the voice is the talking instrument. Aim to sing the way you speak.' },
      { t:'You learned to talk without a woodshed', d:'Nobody locked you in a room for three hours a day to learn speaking. A baby babbles, gets frustrated, slowly gains control, feels the joy of being understood and wants more. Michael suggests musicians learn more from that natural process than from grinding alone.' },
      { t:'The policeman\'s straight line', d:'Walk a straight line in front of a policeman and you wobble, because you start concentrating on doing it "right". Walking never needed concentration. Trying too hard to sing perfectly works the same way: the body tightens and you lose balance. Michael calls it being locked in the jail of your own mind.' },
      { t:'Two tools: focus and open', d:'Concentrating is like a magnifying glass: it squeezes the sun to one hot point, great for pushing one idea through. Not concentrating opens the mind so information can come in. You need both, like yin and yang. If you do not want to concentrate every time you sing, you should not concentrate every second of your riyaz either.' },
      { t:'The brain is a radio', d:'Michael says the brain mostly receives and discovers rather than creates, like a radio that picks music out of the air. But a radio that played every station at once would be noise. Opening up to everything without control leads to chaos. Being open still needs tuning.' },
      { t:'Practise not concentrating', note:'Exercise', d:'First learn the movement with full focus. Then repeat it while your attention is elsewhere: sing an alankar while walking, cooking or with the TV on, or run Ear Training POCKET mode while you do something else. If it still comes out right when you are not watching it, it is really yours.' },
      { t:'Close your eyes and listen', d:'Michael juggles three sticks while drumming on the car. It looks amazing; with eyes closed the rhythm is shaky. A great show can make anyone sound good. Flashy technique can make the audience watch instead of listen, and worse, make the musician stop listening. Record your harkats and runs and judge them by ear only.' },
      { t:'Tools, not trophies', d:'Michael\'s techniques come from wanting to make with his hands what he already hears in his head, never from wanting to look flashy. Being proud of a technique for its own sake is like being proud you can curl your tongue in loops. Fine, but if the goal is music, maybe reprioritise. Build a solid base before the fireworks.' },
      { t:'Focus briefly, then let go', d:'Michael\'s method: focus on a new technique only long enough to understand the most efficient movement. Then pull your attention back to the music and let the technique go. It usually develops quickly by itself. If not, give it a little more attention. He never forgets that the real agenda is to make music.' },
      { t:'Old, not new', d:'Victor finds a bass technique hard because he thinks of it as new. Michael says it is old: guitarists have used it for decades. A murki, a meend or a taan is not your private mountain either. Singers have done it for centuries. Thinking "new and hard" is another cell in the mind\'s jail.' },
      { t:'Coordination is convincing', d:'If you practised something all day for a week you could do it. What changed? Not your muscles, mostly your coordination. Michael asks: is coordination anything more than convincing your mind and body that they already know what to do? Then convince yourself first, before you start, and much of the practice may not be needed.' },
      { t:'Know, do not just believe', d:'You cannot fool yourself. Half-heartedly saying "I can do this" does nothing. It has to be honest, from every level of you. Michael\'s line: do not practise believing, practise knowing.' },
      { t:'If I could already do it, how would it sound?', note:'Exercise', d:'Before a new phrase, ask: what would this sound like if I could already sing it? Hear it clearly inside, then sing it as that person. For the voice, imagine an easy, free sound, not a louder one. If the throat squeezes or it hurts, stop. That is forcing, not knowing.' },
      { t:'Skipping steps', d:'Acting as if you already can may let you skip steps. Michael admits it may be less thorough, but the better you use your mind, the more you carry with you. The safety net is listening: as long as you keep listening, skipped steps do not hurt you.' },
      { t:'The warning, part 1: two narrow roads', note:'Warning', d:'Right at the end Michael gets very close and almost whispers. Good technique matters in music and in life, but learning techniques is not enough. You must consciously choose a road, and both the good one and the bad one are narrow, so U-turns are hard. Whatever you repeat becomes fixed. Five hundred repetitions of a squeezed high note make the squeeze a habit, and undoing a habit is harder than learning it right.' },
      { t:'The warning, part 2: the black hole of the mind', note:'Warning', d:'He has just taught that the mind can convince the body of anything. The warning is that this power works both ways. The same mind can convince you "I will never manage", or fool you that you are ready when you are not. Many people have fallen into the black hole of the mind and never returned: overthinking, obsession, ego, living in your head instead of in the music. That is why technique needs intention (why you are doing it) and attention (where your focus is).' },
      { t:'The warning, part 3: put out both fires', note:'Warning', d:'As he drives off, Michael says: put out the fire on the ground and the one in your head. The grass really is burning. Fire was the example all chapter: useful when controlled, destructive when left alone. The fire in the head is Victor\'s frustration from a moment ago, when he shouted and banged the car, and also the excitement of "my mind can do anything". Put it out by bringing attention back to the music.' },
      { t:'Why it feels unfinished', d:'The chapter ends with Victor himself wondering: it sounded like a warning, but a warning of what? The author leaves it open on purpose so you think about it yourself. If it confused you, that is exactly the feeling it was written to leave.' },
      { t:'In one line', note:'Summary', d:'Technique is the hand-drill, music is the fire: focus on a technique just long enough to learn it, then go back to the music. Choose your habits carefully because they stick, and keep the mind\'s fire under control.' },
      { t:'Where this comes from', note:'Book', d:'Victor Wooten, "The Music Lesson" (2006), Measure Four (Technique). Retold here in our own words.' }
    ]},
    { open:0, short:'Notes = 1 of 10', title:'Notes Are Just One Part', sub:'Why "music theory" is mostly note theory', items:[
      { t:'Music theory = note theory', d:'Scales, chords, keys, modes, thaats and harmony all live inside the Notes element. That is 1 out of 10.' },
      { t:'12 notes = 12 words', d:'Trying to say everything with notes alone is like speaking a language with only 12 words. You run out fast. The variety comes from the other nine elements.' },
      { t:'Groove lives elsewhere', d:'Groove is built from rhythm, feel, dynamics, articulation and space, not from which note you pick.' },
      { t:'Music without notes still exists', d:'A tabla theka or a clapping pattern is music with no melody at all. Notes without the other elements sound like a computer.' },
      { t:'The list is not fixed', d:'Ten is just a handy number. You could split music into a hundred elements. The point is to think wider than notes, and to stop being afraid of them.' }
    ]}
  ];

  const CHORDS = [
    { core:1, name:'Major Triad',      sym:'M',       iv:[0,4,7],            how:'2W + (W+H) · Major 3rd + minor 3rd (M3 + m3)',        ivTxt:'Formula: R · M3 · P5',                      feel:'Bright, sunny, complete — sounds like arriving home.',                 sw:'Sa Ga Pa' },
    { core:1, name:'Minor Triad',      sym:'m',       iv:[0,3,7],            how:'(W+H) + 2W · minor 3rd + Major 3rd (m3 + M3)',        ivTxt:'Formula: R · m3 · P5',                      feel:'Softly sad, thoughtful, rainy-day calm.',                              sw:'Sa Ga♭ Pa' },
    { core:1, name:'Sus2',             sym:'sus2',    iv:[0,2,7],            how:'1W + (2W+H) · Major 2nd + Perfect 4th (M2 + P4)',     ivTxt:'Formula: R · M2 · P5',                      feel:'Open, airy, curious — like holding a breath before speaking.',         sw:'Sa Re Pa' },
    { core:1, name:'Sus4',             sym:'sus4',    iv:[0,5,7],            how:'(2W+H) + 1W · Perfect 4th + Major 2nd (P4 + M2)',     ivTxt:'Formula: R · P4 · P5',                      feel:'Suspended in mid-air — wants to drop smoothly back to Major.',         sw:'Sa Ma Pa' },
    { core:1, name:'Dominant 7th',     sym:'7',       iv:[0,4,7,10],         how:'2W + (W+H) + (W+H) · M3 + m3 + m3 (Major + flat 7th)',ivTxt:'Formula: R · M3 · P5 · m7',                 feel:'Urgent cliffhanger! Pulls hard back to Home.',                         sw:'Sa Ga Pa Ni♭' },
    { core:1, name:'Major 7th',        sym:'maj7',    iv:[0,4,7,11],         how:'2W + (W+H) + 2W · M3 + m3 + M3 (Major + natural 7th)',ivTxt:'Formula: R · M3 · P5 · M7',                 feel:'Dreamy, sunset-warm, cozy lo-fi feel.',                                sw:'Sa Ga Pa Ni' },
    { core:0, name:'Diminished Triad', sym:'dim',     iv:[0,3,6],            how:'(W+H) + (W+H) · two minor 3rds (m3 + m3)',            ivTxt:'Formula: R · m3 · d5',                      feel:'Tense, spooky — classic movie suspense.',                              sw:'Sa Ga♭ Pa♭' },
    { core:0, name:'Augmented Triad',  sym:'aug',     iv:[0,4,8],            how:'2W + 2W · two Major 3rds (M3 + M3)',                  ivTxt:'Formula: R · M3 · A5',                      feel:'Floating, spacey, mysterious — never quite lands.',                    sw:'Sa Ga Pa♯' },
    { core:0, name:'Minor 7th',        sym:'m7',      iv:[0,3,7,10],         how:'(W+H) + 2W + (W+H) · m3 + M3 + m3 (Minor + flat 7th)',ivTxt:'Formula: R · m3 · P5 · m7',                 feel:'Smooth, mellow sadness — R&B and jazz favourite.',                     sw:'Sa Ga♭ Pa Ni♭' },
    { core:0, name:'Diminished 7th',   sym:'dim7',    iv:[0,3,6,9],          how:'(W+H) + (W+H) + (W+H) · three minor 3rds (m3+m3+m3)', ivTxt:'Formula: R · m3 · d5 · bb7',                feel:'Maximum drama — silent-film villain or big plot twist.',               sw:'Sa Ga♭ Pa♭ Dha♭' },
    { core:0, name:'Half-Diminished',  sym:'m7♭5',    iv:[0,3,6,10],         how:'(W+H) + (W+H) + 2W · m3 + m3 + M3 (Dim + flat 7th)',  ivTxt:'Formula: R · m3 · d5 · m7',                 feel:'Bittersweet, moody — softer suspense than dim7.',                      sw:'Sa Ga♭ Pa♭ Ni♭' },
    { core:0, name:'Add9',             sym:'add9',    iv:[0,4,7,14],         how:'2W + (W+H) + (3W+H) · Major triad + Major 9th',       ivTxt:'Formula: R · M3 · P5 · M9',                 feel:'Sparkly and fresh — acoustic pop shimmer.',                            sw:'Sa Ga Pa Re\'' },
    { core:0, name:'Dominant 9th',     sym:'9',       iv:[0,4,7,10,14],      how:'2W + (W+H) + (W+H) + 2W · M3 + m3 + m3 + M3',         ivTxt:'Formula: R · M3 · P5 · m7 · M9',            feel:'Funky, soulful tension — James Brown groove.',                         sw:'Sa Ga Pa Ni♭ Re\'' },
    { core:0, name:'Minor 9th',        sym:'m9',      iv:[0,3,7,10,14],      how:'(W+H) + 2W + (W+H) + 2W · m3 + M3 + m3 + M3',         ivTxt:'Formula: R · m3 · P5 · m7 · M9',            feel:'Deep, velvety late-night mood.',                                       sw:'Sa Ga♭ Pa Ni♭ Re\'' },
    { core:0, name:'Major 9th',        sym:'maj9',    iv:[0,4,7,11,14],      how:'2W + (W+H) + 2W + (W+H) · M3 + m3 + M3 + m3',         ivTxt:'Formula: R · M3 · P5 · M7 · M9',            feel:'Wide, peaceful luxury — floating on clouds.',                          sw:'Sa Ga Pa Ni Re\'' },
    { core:0, name:'Dominant 11th',    sym:'11',      iv:[0,4,7,10,14,17],   how:'Dom 9th + (W+H) · adds Perfect 11th on top',          ivTxt:'Formula: R · M3 · P5 · m7 · M9 · P11',      feel:'Thick, hazy atmosphere — neo-soul wall of sound.',                     sw:'Sa Ga Pa Ni♭ Re\' Ma\'' },
    { core:0, name:'Dominant 13th',    sym:'13',      iv:[0,4,7,10,14,17,21],how:'Dom 11th + 2W · adds Major 13th on top',              ivTxt:'Formula: R · M3 · P5 · m7 · M9 · P11 · M13',feel:'Rich jazz big-band finale chord.',                                     sw:'Sa Ga Pa Ni♭ Re\' Ma\' Dha\'' }
  ];

  const FUNS = [
    { name:'Home (Tonic)', role:'I · vi · iii', demo:['I'],
      feel:'Your bedroom. Safe, calm, zero tension — where a song rests.',
      chords:'I · vi · iii',
      why:'Songs end here because your ear finally feels settled. vi (Am) and iii (Em) share 2 notes with I (C), so they act as softer twin Homes.',
      parallel:'Indian parallel: Like landing back on Sa at the end of a taan or melody.',
      demos:[
        { l:'I (Pure Home)', c:['I'] },
        { l:'I → vi (Sunny to Twin Home)', c:['I','vi'] },
        { l:'I → iii (Soft Home)', c:['I','iii'] }
      ] },
    { name:'Out for a Walk (Subdominant)', role:'IV · ii', demo:['I','IV','I'],
      feel:'Stepping outside the house. Curious and warm, no urgent rush.',
      chords:'IV · ii',
      why:'IV (F) and its minor twin ii (Dm) move the story away from Home and act as a launchpad toward V.',
      parallel:'Indian parallel: Like pausing gently on Ma (or Dha) before turning home.',
      demos:[
        { l:'I → IV → I ("Amen" walk home)', c:['I','IV','I'] },
        { l:'I → ii → V → I (ii launches V)', c:['I','ii','V','I'] }
      ] },
    { name:'Cliffhanger (Dominant)', role:'V · V7 · vii°', demo:['I','V7','I'],
      feel:'Standing on one foot! Maximum tension — begs to fall back Home.',
      chords:'V · V7 · vii°',
      why:'Inside V7 (G7), two notes (B and F) clash softly and pull like magnets straight to C and E inside Home (I).',
      parallel:'Indian parallel: Like holding Ni right below Sa\' — you can almost hear Sa waiting.',
      demos:[
        { l:'I → V → I (Classic turn)', c:['I','V','I'] },
        { l:'I → V7 → I (Stronger 7th pull)', c:['I','V7','I'] },
        { l:'I → vii° → I (Pure tritone pull)', c:['I','vii°','I'] }
      ] },
    { name:'Parallel / Borrowed Chords', role:'bVII · bVI · iv', demo:['I','bVII','bVI','I'],
      feel:'Opening a secret door into the darker or heroic twin of your key.',
      chords:'bVII · bVI · bIII · iv',
      why:'In C Major (Bilawal), you temporarily borrow chords from C Minor (Asavari: Bb, Ab, Eb, Fm) — same Sa, instant movie drama!',
      parallel:'Key link: Parallel Major & Minor share the exact same root note (C = Sa).',
      demos:[
        { l:'I → bVII → I (Rock anthem)', c:['I','bVII','I'] },
        { l:'I → bVI → bVII → I (Heroic fanfare)', c:['I','bVI','bVII','I'] },
        { l:'I → IV → iv → I (Bittersweet minor iv)', c:['I','IV','iv','I'] },
        { l:'I → bIII → IV → I (Bluesy lift)', c:['I','bIII','IV','I'] }
      ] },
    { name:'Secondary Dominants (Mini-Magnet)', role:'V/x', demo:['I','II7','V','I'],
      feel:'Putting a spotlight on ANY chord — making the next chord feel like Home for a second.',
      chords:'V/V · V/ii · V/IV · V/vi',
      why:'Normally D in C major is Dm. Turn it into D7 (V/V) and it pulls hard to G, just like G7 pulls to C!',
      parallel:'Shortcut: Take any target chord, go up 5 steps (Pa) from it, and play a Major 7th chord.',
      demos:[
        { l:'V/V: C → D7 → G', c:['I','II7','V'] },
        { l:'V/ii: C → A7 → Dm', c:['I','VI7','ii'] },
        { l:'V/IV: C → C7 → F', c:['I','I7','IV'] },
        { l:'V/vi: C → E7 → Am', c:['I','III7','vi'] }
      ] },
    { name:'Deceptive & Loop Turns', role:'V → vi', demo:['I','V','vi','IV'],
      feel:'Faking out the listener — promising Home, then stepping sideways to keep the song alive.',
      chords:'V → vi · iii → vi → ii → V',
      why:'When V goes to vi instead of I, your ear stays surprised so the chorus can keep going.',
      parallel:'Used in: Pop choruses, anime/film themes, and jazz turnarounds.',
      demos:[
        { l:'I → V → vi (Deceptive surprise)', c:['I','V','vi'] },
        { l:'iii → vi → ii → V → I (Chain of 5ths)', c:['iii','vi','ii','V','I'] }
      ] }
  ];

  const PROGS = [
    { name:'I – IV – V – I',           genre:'Blues · Rock · Folk',
      feel:'Classic, satisfying full circle — Home, Walk, Cliffhanger, Home.',
      chords:['I','IV','V','I'],
      why:'Uses all 3 main story roles in order. Easy to sing over.' },
    { name:'I – V – vi – IV',           genre:'Pop · Bollywood',
      feel:'Bright, emotional, unstoppable loop — never feels stale.',
      chords:['I','V','vi','IV'],
      why:'Hits Home, Cliffhanger, Sad Twist, and Walk — the backbone of hundreds of hits.' },
    { name:'ii – V – I',                genre:'Jazz',
      feel:'Smooth, classy, grown-up turn home.',
      chords:['iim7','V7','Imaj7'],
      why:'Walk (ii) sets up Cliffhanger (V7) which melts into dreamy Home (maj7).' },
    { name:'12-Bar Blues',              genre:'Blues · Rock',
      feel:'Earthy, endless highway groove.',
      chords:['I7','I7','I7','I7','IV7','IV7','I7','I7','V7','IV7','I7','V7'],
      why:'Breaks the rule by giving even Home a bluesy 7th edge.' },
    { name:'I – vi – IV – V',           genre:'50s Pop · Classics',
      feel:'Nostalgic, sweet sing-along.',
      chords:['I','vi','IV','V'],
      why:'Steps from sunny I into gentle minor vi before climbing home.' },
    { name:'i – bVII – bVI – bVII',     genre:'Rock · Epic',
      feel:'Heroic, driving minor march.',
      chords:['i','bVII','bVI','bVII'],
      why:'Uses borrowed major chords to sound bold instead of helpless.' },
    { name:'i – bVII – bVI – V',        genre:'Flamenco · Dramatic',
      feel:'Stepping down a staircase into intense tension.',
      chords:['i','bVII','bVI','V'],
      why:'Called the Andalusian cadence — huge in Spanish and film music.' },
    { name:'I – IV – I – V',            genre:'Gospel · Folk',
      feel:'Warm, reassuring, communal.',
      chords:['I','IV','I','V'],
      why:'IV → I is the gentle "Amen" sound — softer than V → I.' },
    { name:'I – III7 – IV – iv',        genre:'Soul · Pop',
      feel:'Sweet memory with a sudden bittersweet sting.',
      chords:['I','III7','IV','iv'],
      why:'Flipping major IV to minor iv makes the heart drop right before returning Home.' }
  ];

  const LAB_PALETTE = [
    { open:1, grp:'Simple Triads (In-Scale · I → vii°)', items:[
      { sym:'I',    feel:'Sunny Home',    qual:'Major', fn:'Tonic (T)',           desc:'Major · Tonic (T)' },
      { sym:'ii',   feel:'Soft Walk',     qual:'Minor', fn:'SD Parallel (SDp)',   desc:'Minor · Subdom. Parallel (SDp)' },
      { sym:'iii',  feel:'Bittersweet',   qual:'Minor', fn:'Tonic Counter (Tc)',  desc:'Minor · Tonic Counter (Tc)' },
      { sym:'IV',   feel:'Warm Walk',     qual:'Major', fn:'Subdominant (SD)',    desc:'Major · Subdominant (SD)' },
      { sym:'V',    feel:'Bold Push',     qual:'Major', fn:'Dominant (D)',        desc:'Major · Dominant (D)' },
      { sym:'vi',   feel:'Sad Home',      qual:'Minor', fn:'Tonic Parallel (Tp)', desc:'Minor · Tonic Parallel (Tp)' },
      { sym:'vii°', feel:'Spooky Pull',   qual:'Dim',   fn:'Dominant (D)',        desc:'Dim · Dominant (D)' }
    ]},
    { open:0, grp:'Complex & Colour Chords (7ths · Sus · Add9)', items:[
      { sym:'Imaj7',    feel:'Dreamy Home',   qual:'Maj7',  fn:'Tonic (T)',           desc:'Maj7 · Tonic (T)' },
      { sym:'iim7',     feel:'Smooth Walk',   qual:'m7',    fn:'SD Parallel (SDp)',   desc:'m7 · Subdom. Parallel (SDp)' },
      { sym:'iiim7',    feel:'Velvet Shade',  qual:'m7',    fn:'Tonic Counter (Tc)',  desc:'m7 · Tonic Counter (Tc)' },
      { sym:'IVmaj7',   feel:'Sunset Lift',   qual:'Maj7',  fn:'Subdominant (SD)',    desc:'Maj7 · Subdominant (SD)' },
      { sym:'V7',       feel:'Urgent Pull',   qual:'Dom7',  fn:'Dominant (D7)',       desc:'Dom7 · Dominant (D7)' },
      { sym:'vim7',     feel:'Mellow Sad',    qual:'m7',    fn:'Tonic Parallel (Tp)', desc:'m7 · Tonic Parallel (Tp)' },
      { sym:'viim7♭5',  feel:'Moody Pull',    qual:'m7♭5',  fn:'Dominant (D)',        desc:'Half-Dim · Dominant (D)' },
      { sym:'Isus2',    feel:'Airy Breath',   qual:'Sus2',  fn:'Tonic (T)',           desc:'Sus2 · Tonic (T)' },
      { sym:'Isus4',    feel:'Held Breath',   qual:'Sus4',  fn:'Dominant (D)',        desc:'Sus4 · Dominant susp.' },
      { sym:'Iadd9',    feel:'Sparkly Home',  qual:'Add9',  fn:'Tonic (T)',           desc:'Add9 · Tonic (T)' },
      { sym:'Vsus4',    feel:'Floating Push', qual:'Sus4',  fn:'Dominant (D)',        desc:'Sus4 · Dominant (D)' }
    ]},
    { open:0, grp:'Borrowed & Secondary Dominants (Out-of-Scale)', items:[
      { sym:'i',    feel:'Minor Home',    qual:'Minor', fn:'Borrowed (t)',      desc:'Minor · Parallel Tonic (t)' },
      { sym:'bII',  feel:'Exotic Tension',qual:'Major', fn:'Borrowed (bII)',    desc:'Major · Borrowed (bII)' },
      { sym:'bIII', feel:'Bluesy Grit',   qual:'Major', fn:'Borrowed (tP)',     desc:'Major · Borrowed (tP)' },
      { sym:'iv',   feel:'Heartbreak',    qual:'Minor', fn:'Borrowed (sd)',     desc:'Minor · Parallel Subdom. (sd)' },
      { sym:'v',    feel:'Dark Turn',     qual:'Minor', fn:'Borrowed (d)',      desc:'Minor · Borrowed (d)' },
      { sym:'bVI',  feel:'Epic Drama',    qual:'Major', fn:'Borrowed (sP)',     desc:'Major · Borrowed (sP)' },
      { sym:'bVII', feel:'Heroic Lift',   qual:'Major', fn:'Borrowed (bVII)',   desc:'Major · Borrowed (bVII)' },
      { sym:'I7',   feel:'Pull to IV',    qual:'Dom7',  fn:'Sec. Dominant',     desc:'Dom7 · Sec. Dom (V/IV)' },
      { sym:'II7',  feel:'Spotlight V',   qual:'Dom7',  fn:'Sec. Dominant',     desc:'Dom7 · Sec. Dom (V/V)' },
      { sym:'III7', feel:'Pull to vi',    qual:'Dom7',  fn:'Sec. Dominant',     desc:'Dom7 · Sec. Dom (V/vi)' },
      { sym:'VI7',  feel:'Pull to ii',    qual:'Dom7',  fn:'Sec. Dominant',     desc:'Dom7 · Sec. Dom (V/ii)' },
      { sym:'VII7', feel:'Pull to iii',   qual:'Dom7',  fn:'Sec. Dominant',     desc:'Dom7 · Sec. Dom (V/iii)' }
    ]}
  ];
  const LAB_PRESETS = [
    { name:'Happy Pop',  seq:['I','V','vi','IV'] },
    { name:'Sad Rain',   seq:['vi','IV','I','V'] },
    { name:'Epic Hero',  seq:['I','bVI','bVII','I'] },
    { name:'Lo-Fi Chill',seq:['Imaj7','iii','ii','V'] },
    { name:'Heartbreak', seq:['I','IV','iv','I'] },
    { name:'Mystery',    seq:['I','Isus2','bVI','V7'] }
  ];

  const RHYTHMS = [
    { cat:'Hindustani', name:'Teentaal',     beats:16, pattern:[4,4,4,4], labels:['X · Dha Dhin Dhin Dha','2 · Dha Dhin Dhin Dha','0 · Dha Tin Tin Ta','3 · Ta Dhin Dhin Dha'], feel:'King of Hindustani rhythm — balanced 4+4+4+4 loop. Sam (X) on 1, Khali (0) on 9.', count:'Clap (1) · Clap (5) · Wave (9) · Clap (13)', sam:0, accents:[4,12], khalis:[8], vibhag:[0,4,8,12] },
    { cat:'Hindustani', name:'Ektaal',       beats:12, pattern:[2,2,2,2,2,2], labels:['X · Dhin Dhin','0 · Dhage Trkt','2 · Tin Na','0 · Kat Ta','3 · Dhage Trkt','4 · Dhin Na'], feel:'12 beats in 6 pairs. Slow, spacious, meditative khyal tala.', count:'Clap (1) · Wave (3) · Clap (5) · Wave (7) · Clap (9, 11)', sam:0, accents:[4,8,10], khalis:[2,6], vibhag:[0,2,4,6,8,10] },
    { cat:'Hindustani', name:'Rupak',        beats:7,  pattern:[3,2,2], labels:['0 · Tin Tin Na','2 · Dhin Na','3 · Dhin Na'], feel:'Unusual 7-beat sway: starts on an empty Wave (Khali) on Beat 1, then Claps on 4 and 6.', count:'Wave (1-2-3) · Clap (4-5) · Clap (6-7)', sam:-1, accents:[3,5], khalis:[0], vibhag:[0,3,5] },
    { cat:'Hindustani', name:'Jhaptaal',     beats:10, pattern:[2,3,2,3], labels:['X · Dhin Na','2 · Dhin Dhin Na','0 · Tin Na','3 · Dhin Dhin Na'], feel:'10 beats alternating 2+3+2+3. Khali (wave) falls gently on Beat 6.', count:'Clap (1) · Clap (3) · Wave (6) · Clap (8)', sam:0, accents:[2,7], khalis:[5], vibhag:[0,2,5,7] },
    { cat:'Hindustani', name:'Keherwa',      beats:8,  pattern:[4,4], labels:['X · Dha Ge Na Ti','0 · Na Ke Dhin Na'], feel:'8 beats — bouncy groove of bhajans, ghazals, and folk. Wave on Beat 5.', count:'Clap (1-2-3-4) · Wave (5-6-7-8)', sam:0, accents:[], khalis:[4], vibhag:[0,4] },
    { cat:'Hindustani', name:'Dadra',        beats:6,  pattern:[3,3], labels:['X · Dha Dhin Na','0 · Dha Tin Na'], feel:'Light 6-beat sway (3+3) — graceful waltz-like Indian pulse.', count:'Clap (1-2-3) · Wave (4-5-6)', sam:0, accents:[], khalis:[3], vibhag:[0,3] },
    { cat:'Carnatic',   name:'Adi Tala',     beats:8,  pattern:[4,2,2], labels:['1 2 3 4','5 6','7 8'], feel:'Most common South Indian 8-beat cycle.', count:'Clap+3 fingers · Clap-Wave · Clap-Wave', sam:0, accents:[4,6], khalis:[5,7], vibhag:[0,4,6] },
    { cat:'Carnatic',   name:'Rupaka Tala',  beats:6,  pattern:[2,4], labels:['0 · 1 2','X · 3 4 5 6'], feel:'Crisp 6-beat cycle — wave first, then 4-beat clap group.', count:'Wave (1-2) · Clap (3-4-5-6)', sam:-1, accents:[2], khalis:[0], vibhag:[0,2] },
    { cat:'Carnatic',   name:'Misra Chapu',  beats:7,  pattern:[3,2,2], labels:['1 2 3','4 5','6 7'], feel:'Rolling, dance-like 7 beats (3+2+2).', count:'ta-ki-ta · ta-ka · ta-ka', sam:0, accents:[3,5], khalis:[], vibhag:[0,3,5] },
    { cat:'Carnatic',   name:'Khanda Chapu', beats:5,  pattern:[2,3], labels:['1 2','3 4 5'], feel:'Quick, energetic 5-beat pulse (2+3).', count:'ta-ka · ta-ki-ta', sam:0, accents:[2], khalis:[], vibhag:[0,2] },
    { cat:'Western',    name:'4/4 Straight', beats:4,  pattern:[1,1,1,1], labels:['1','2 (back)','3','4 (back)'], feel:'The heartbeat of Pop, Rock, and Hip-Hop. Strong 1, snare snaps on 2 and 4.', count:'ONE · two · three · four (accent 2 & 4)', sam:0, accents:[1,3], khalis:[], vibhag:[0,1,2,3] },
    { cat:'Western',    name:'3/4 Waltz',    beats:3,  pattern:[1,1,1], labels:['1','2','3'], feel:'Spinning ballroom sway — strong 1, light 2-3.', count:'ONE two three', sam:0, accents:[], khalis:[], vibhag:[0,1,2] },
    { cat:'Western',    name:'6/8 Lilting',  beats:6,  pattern:[3,3], labels:['1 2 3','4 5 6'], feel:'Two big swings divided into 3s — swaying ballad feel.', count:'ONE-two-three FOUR-five-six', sam:0, accents:[3], khalis:[], vibhag:[0,3] },
    { cat:'Western',    name:'5/4 Odd',      beats:5,  pattern:[3,2], labels:['1 2 3','4 5'], feel:'Cool, slightly off-balance detective groove (Take Five / Mission Impossible).', count:'ONE-2-3 FOUR-5', sam:0, accents:[3], khalis:[], vibhag:[0,3] },
    { cat:'Western',    name:'7/8 Fast',     beats:7,  pattern:[3,2,2], labels:['1 2 3','4 5','6 7'], feel:'High-energy asymmetrical Balkan/prog groove.', count:'1-2-3 · 1-2 · 1-2', sam:0, accents:[3,5], khalis:[], vibhag:[0,3,5] },
    { cat:'Grooves',    name:'Tresillo (3+3+2)', beats:8, pattern:[3,3,2], labels:['1 . .','4 . .','7 .'], feel:'3 hits stretched unevenly over 8 steps — instant Latin & Pop bounce.', count:'ONE-2-3 FOUR-5-6 SEVEN-8', sam:0, accents:[3,6], khalis:[], vibhag:[0,3,6] },
    { cat:'Grooves',    name:'Son Clave',    beats:8,  pattern:[3,3,2], labels:['1 . .','4 . .','7 .'], feel:'The backbone of Salsa & Afro-Cuban dance music.', count:'3-side + 2-side', sam:0, accents:[3,6], khalis:[], vibhag:[0,3,6] },
    { cat:'Grooves',    name:'Rumba 16',     beats:16, pattern:[3,3,3,3,2,2], labels:['1 2 3','4 5 6','7 8 9','10 11 12','13 14','15 16'], feel:'Long 16-step hypnotic dance pulse.', count:'3+3+3+3+2+2', sam:0, accents:[3,6,9,12,14], khalis:[], vibhag:[0,3,6,9,12,14] },
    { cat:'Grooves',    name:'Additive 5+7', beats:12, pattern:[5,7], labels:['1 2 3 4 5','6 7 8 9 10 11 12'], feel:'12 beats split unevenly as 5 + 7 — hypnotic folk & fusion pulse.', count:'5 + 7', sam:0, accents:[5], khalis:[], vibhag:[0,5] }
  ];

  const VOCAL_PANELS = [
    { open:1, title:'Daily Vocal Flow & Warmup / Cooldown', sub:'Morning to night pacing', items:[
      { t:'1 · Wake Up & Hydrate', d:'Drink 300–500 ml water right after waking up.' },
      { t:'2 · Breathing Warmups', d:'Gentle breath control & rib expansion before any sound.', url:'https://youtu.be/lNhnpCsoGdQ?si=Q71mGySY6BdG2MBI', lbl:'Watch Warmup' },
      { t:'3 · Humming + Sirens with Tanpura', d:'Pick your comfortable key (C, A, A#, D...) and hum smoothly, then add gentle vocal sirens.', url:'https://youtu.be/gvgFhc3znTk?si=EZIp0_OitM3owzXk', lbl:'Tanpura Track', anat:['hum', 'siren'] },
      { t:'4 · Rest Window', d:'Give 2–3 hours of quiet / silence before heavy singing.' },
      { t:'5 · Higher Songs Warmup', d:'Use before singing high-range songs in noon / afternoon / evening.', url:'https://youtu.be/z_EYyWesCKQ?si=tbItYjbhDMkt1g5p', lbl:'High-Range Warmup' },
      { t:'6 · Sing / Scream Pacing', d:'1–2 min singing/screaming → 5 min break + hydration + silence → repeat. Extend only if zero pain & complete comfort.' },
      { t:'7 · Vocal Cooldowns', d:'Always wind down after heavy singing so cords reset smoothly.', url:'https://youtu.be/nS8OWDWD0MA?si=U2jh4giciGsuiReX', lbl:'Watch Cooldown', anat:['straw', 'liptrill'] }
    ]},
    { open:0, title:'Voice Diagnosis & Register Check', sub:'Check readiness before pushing', items:[
      { t:'Soft Hum Readiness Test', d:'Hum low to high (skipping a few notes) at the lowest volume possible. If it breaks or disappears at a spot, your voice is not prepared yet and needs rest.', anat:['hum'] },
      { t:'Register Test', d:'Echo effect — test smooth connection across chest, mix, and head.', anat:['siren'] },
      { t:'Approaches When Going Higher', d:'Use Yawning (open throat / relaxed larynx) or Crying (clean edge / cord closure) to ease upper notes.', anat:['yawn', 'cry'] }
    ]},
    { open:0, title:'Vocal Patterns & Mixed Voice', sub:'Playable exercises + guide', items:[
      { t:'Pattern 1 · 1–3–5–8–5–3–1', d:'Lip rolls / Humming (3 segments across your range), Mums, Googs, and Lip rolls with sirens.', seq:[0,4,7,12,7,4,0], seqLbl:'Hear Pattern 1', anat:['liptrill', 'hum'] },
      { t:'Pattern 2 · 1–3–5–8–8–8–8–5–3–1', d:'Top-note sustain on Mums, Googs, Nae, Buh, Boop.', seq:[0,4,7,12,12,12,12,7,4,0], seqLbl:'Hear Pattern 2' },
      { t:'Mixed Voice Exercise', d:'Only do the exercise till 6 min 15 sec of the video.', note:'Till 6:15', url:'https://youtu.be/POy09B_r-34?si=qJoal3fwooVWEYPQ', lbl:'Mixed Voice (0:00–6:15)', anat:['siren', 'cry'] }
    ]},
    { open:0, title:'Techniques & Style Library', sub:'6 curated YouTube lessons', items:[
      { t:'Riffs & Runs', d:'Full agility & run-building playlist.', url:'https://youtube.com/playlist?list=PLjumkJUG-60JprRB-mAee6T25PUhtoJ-9&si=D0HIgyLggqsiYKw8', lbl:'Open Playlist' },
      { t:'3rd Octave Power Development', d:'Building strength & resonance in upper octaves.', url:'https://youtu.be/9FaINJ7OzRY?si=daqfTqcU1mKNPTKp', lbl:'Watch Lesson' },
      { t:'Vibrato', d:'Free, natural pitch oscillation.', url:'https://youtu.be/6pcwq2usV7Y?si=ubVdZFGap2ET3Rkc', lbl:'Watch Lesson', anat:['opera', 'jazz'] },
      { t:'Yodeling', d:'Clean register flip & agility.', url:'https://youtu.be/icVNYjXa2XA?si=S3Pl-cqxKigsunv2', lbl:'Watch Lesson' },
      { t:'Staccato', d:'Crisp, bouncy onset control.', url:'https://youtu.be/razzBeBLDG4?si=rXZhGmvxyk_9ap8S', lbl:'Watch Lesson' },
      { t:'Belting', d:'Strong, healthy chest-mix projection.', url:'https://youtu.be/PVjiKRfKpPI?si=xih-bpQCRGtArmXz', lbl:'Watch Lesson', anat:['belt'] }
    ]},
    { open:0, title:'Distortion Methods (Low Effort)', sub:'4 methods + placement cues', items:[
      { t:'Method 1 · Creek Warmup', d:'Creek warmup with gentle slides (best in the morning).', anat:['fry', 'grit'] },
      { t:'Method 2 · Creek + Air', d:'Add air to creek — chase a low-volume gurgling sensation.' },
      { t:'Method 3 · Bridge Break', d:'Break the vocal bridge and lead smoothly into creek + air.' },
      { t:'Method 4 · Clean Break', d:'Break a clean note and lead into creek + air.' },
      { t:'Vowel Modification & Fallback', d:'Once slight distortion engages, amplify with Ya-Ya-Ya or Ou-Ou. If creek feels stuck, chase a Dog Growl sensation and lead with a low-mid bark.' },
      { t:'Support & Recovery Rules', d:'Stay slightly nasal (forward placement), keep solid breath support, and avoid heavy clean singing on distortion days.', anat:['grit', 'nasal'] }
    ]},
    { open:0, title:'Throat Remedies & Care', sub:'Hydration & soothing recovery', items:[
      { t:'Daily Hydration', d:'Water (room temp) & warm water throughout the day.' },
      { t:'Steam & Soothing Drinks', d:'Steam inhalation · Warm water with honey · Warm water with ginger (or green tea with ginger).' },
      { t:'Warm Salt Water Gargle', d:'Only if voice feels hoarse or throat hurts — gargle 6–7 times throughout the day.' }
    ]}
  ];

  const GENRES = [
    { name:'Hindustani Classical', anat:['classical'], era:'1200s–Present', place:'North India',
      feel:'Deeply meditative, improvised live — music as quiet spiritual focus.',
      history:'Grew from ancient Samaveda chants and temple Dhrupad, then blended with Persian courts (Amir Khusrau) into expressive Khyal and Thumri.',
      what:'Instead of chord changes, one note (Sa) stays constant on tanpura while a singer paints a Raag.',
      why:'Removing chord changes lets your ear notice tiny micro-bends (meend) and exact emotional shades of each swara.',
      how:'10 Thaats · Raag rules (Aaroh/Avaroh/Pakad) · Tabla cycles like Teentaal (16) & Ektaal (12) · Time-of-day moods.',
      listen:'Bhimsen Joshi · Rashid Khan · Hariprasad Chaurasia · Ravi Shankar' },
    { name:'Carnatic Classical', anat:['classical'], era:'1500s–Present', place:'South India',
      feel:'Sparkling, devotional, rhythm-rich precision.',
      history:'Codified in the 16th century by Purandara Dasa ("father of Carnatic music") and shaped by the Trinity (Tyagaraja, Dikshitar, Syama Sastri).',
      what:'72 parent Melakarta scales give hundreds of Ragas sung with fast, wave-like ornaments (gamakas).',
      why:'Built around composed devotional songs (kritis) plus rapid-fire rhythmic math with Mridangam.',
      how:'72 Melakarta scales · Gamakas on almost every note · Adi Tala (8 beats) · Kalpana swara improvisation.',
      listen:'M.S. Subbulakshmi · T.M. Krishna · L. Subramaniam · Ranjani-Gayatri' },
    { name:'Blues', era:'1890s', place:'American South (Mississippi Delta)',
      feel:'Raw, honest storytelling — turning struggle into a soulful groove.',
      history:'Born from African-American work songs, field hollers, and spirituals after emancipation. Musicians bent guitar strings to match vocal cries.',
      what:'The 12-Bar loop (I7–IV7–V7) plus "blue notes" (slightly bent ♭Ga, ♯Ma, ♭Ni).',
      why:'Almost all Rock, Jazz, R&B, and modern Pop grew straight out of the Blues.',
      how:'Call-and-response lines · Shuffle triplet swing · Bent notes between piano keys.',
      listen:'Robert Johnson · Muddy Waters · B.B. King · Stevie Ray Vaughan' },
    { name:'Jazz', anat:['jazz'], era:'1910s–1920s', place:'New Orleans → NYC',
      feel:'Playful, conversational, full of surprises — musicians talking live in real time.',
      history:'Started in New Orleans where African rhythms, Blues feeling, and brass marching bands collided, then evolved into Swing, Bebop, and Fusion.',
      what:'Swing feel + rich 7th/9th/13th chords + the ii–V–I turnaround.',
      why:'Treats a melody like a jumping-off point — players invent brand-new solos on the spot.',
      how:'Swung 8th notes · Walking upright bass · ii–V–I loops · Extended chords.',
      listen:'Miles Davis · John Coltrane · Ella Fitzgerald · Bill Evans' },
    { name:'Rock', anat:['belt', 'grit'], era:'1950s', place:'USA & UK',
      feel:'Loud, electric, physical — built to shake a room.',
      history:'Fused energetic Blues and Country with electric amplifiers (Chuck Berry, Elvis), then exploded with Beatles, Hendrix, and Led Zeppelin.',
      what:'Heavy backbeat (beats 2 & 4) + Power Chords (Sa + Pa only) on distorted electric guitar.',
      why:'Leaving out the 3rd (Ga) in power chords prevents muddy sound when guitar distortion is cranked high.',
      how:'Minor pentatonic riffs · Borrowed bVII / bVI chords · Quiet verse → loud chorus.',
      listen:'Jimi Hendrix · Led Zeppelin · Queen · Nirvana' },
    { name:'Pop', anat:['pop'], era:'1950s–Today', place:'Global',
      feel:'Catchy, bright, instant emotion — made for everyone to sing along.',
      history:'Grew from 1950s radio singles and Motown hit factories into modern studio production where hooks and rhythm rule.',
      what:'Simple 4-chord loops (I–V–vi–IV) + unforgettable vocal melody (the hook).',
      why:'Simple harmony leaves space for crystal-clear lyrics, big choruses, and earworm melodies.',
      how:'4/4 beat · Verse / Chorus / Bridge · Tresillo grooves · Clean Major/Minor keys.',
      listen:'Michael Jackson · The Beatles · Taylor Swift · The Weeknd' },
    { name:'Funk', era:'1960s', place:'USA (James Brown)',
      feel:'Pocket-tight, bouncy, impossible not to nod your head to.',
      history:'James Brown stripped back R&B in the mid-1960s and told his band: treat EVERY instrument — guitar, horns, bass — like a drum.',
      what:'Everything locks hard onto "THE ONE" (Beat 1) with tight 16th-note syncopation.',
      why:'What you DON\'T play (silence and ghost notes) creates the bounce.',
      how:'Dominant 9th chords · Slap bass · Staccato guitar scratches · Heavy Beat 1.',
      listen:'James Brown · Stevie Wonder · Prince · Vulfpeck' },
    { name:'Folk / Country', anat:['folk', 'nasal'], era:'Traditional–Today', place:'Worldwide',
      feel:'Warm, acoustic, story-first — songs passed around campfires and towns.',
      history:'Community storytelling music from rural regions — passed down by ear long before recordings existed.',
      what:'Acoustic guitar/voice upfront with simple I–IV–V chords.',
      why:'Lyrics come first; music stays simple so anyone can join in.',
      how:'3/4 Waltz or straight 4/4 · Open acoustic chords · Clear singable melodies.',
      listen:'Bob Dylan · Johnny Cash · Joni Mitchell · Kabir Cafe' }
  ];

  /* ---- shared status store (backward-compatible with old emoji values) ---- */
  const FEEL_OPTS = [
    { v:'new', l:'New' },
    { v:'learning', l:'Learning' },
    { v:'got', l:'Got it' }
  ];
  const FEEL_MAP = { '💡':'got', '🎯':'got', '🌱':'learning', '🔁':'learning', new:'new', learning:'learning', got:'got' };
  const feelKey = (type, idx) => 'lrn_feel_' + type + '_' + idx;
  function getFeel(type, idx) {
    try { const v = localStorage.getItem(feelKey(type, idx)) || ''; return FEEL_MAP[v] || ''; } catch (e) { return ''; }
  }
  function setFeel(type, idx, val) {
    try { if (val) localStorage.setItem(feelKey(type, idx), val); else localStorage.removeItem(feelKey(type, idx)); } catch (e) {}
  }
  function feelBar(type, idx) {
    const cur = getFeel(type, idx);
    return '<div class="lrn-feel-bar" data-ftype="' + esc(type) + '" data-fidx="' + idx + '">' +
      '<span class="lrn-feel-lbl">Status</span>' +
      FEEL_OPTS.map(o => '<button type="button" class="lrn-feel-opt' + (cur === o.v ? ' on' : '') + '" data-fv="' + o.v + '">' + o.l + '</button>').join('') +
    '</div>';
  }

  /* ---- Today concept picker + deep-link ---- */
  function allConcepts() {
    const out = [];
    if (typeof SW !== 'undefined') {
      [0,4,7,2,5,9,1,3,6,8,10,11].forEach(s => {
        if (!SW[s]) return;
        const tend = typeof TEND !== 'undefined' ? TEND[s] : null;
        out.push({ tab: 0, tabName: 'NOTES', type: 'note', idx: s, cardId: 'lrn-note-' + s,
          title: SW[s].n + (tend ? ' (' + tend.txt + ')' : ' (Home)'),
          summary: SW[s].feel || '', why: (tend && tend.raag) ? 'Hear it in: ' + tend.raag : 'Anchor note — everything else measures from here.' });
      });
    }
    CHORDS.slice(0, 6).forEach((c, i) => out.push({
      tab: 1, tabName: 'CHORDS', type: 'chord', idx: i, cardId: 'lrn-chord-' + i,
      title: c.name + ' (' + c.sym + ')', summary: c.feel, why: 'Built from: ' + c.how + ' (' + c.sw + ')'
    }));
    FUNS.forEach((f, i) => out.push({
      tab: 2, tabName: 'FUNCTIONS', type: 'fun', idx: i, cardId: 'lrn-fun-' + i,
      title: f.name, summary: f.feel, why: f.why
    }));
    PROGS.slice(0, 5).forEach((p, i) => out.push({
      tab: 3, tabName: 'PROGRESSIONS', type: 'prog', idx: i, cardId: 'lrn-prog-' + i,
      title: p.name + ' (' + p.genre + ')', summary: p.feel, why: p.why
    }));
    RHYTHMS.slice(0, 8).forEach((r, i) => out.push({
      tab: 4, tabName: 'RHYTHM', type: 'rhy', idx: i, cardId: 'lrn-rhy-' + i,
      title: r.name + ' · ' + r.beats + ' beats', summary: r.feel, why: 'Count: ' + r.count
    }));
    GENRES.forEach((g, i) => out.push({
      tab: 5, tabName: 'GENRES', type: 'genre', idx: i, cardId: 'gen-' + i,
      title: g.name + ' (' + g.era + ')', summary: g.feel, why: g.history
    }));
    const el = ELEM_PANELS.find(p => p.elems);
    if (el) el.items.forEach((it, i) => out.push({
      tab: 7, tabName: 'ELEMENTS', type: 'elem', idx: i, cardId: 'lrn-el-' + i,
      title: it.t.replace(/^\d+\s·\s/, '') + ' (Element ' + (i + 1) + ' of 10)', summary: it.d, why: 'Music is a language: notes are only one of its parts.'
    }));
    return out;
  }
  window.LearnDaily = {
    pick(offset) {
      const all = allConcepts(); if (!all.length) return null;
      const unlearned = all.filter(c => getFeel(c.type, c.idx) !== 'got');
      const pool = unlearned.length ? unlearned : all;
      const doy = Math.floor((new Date(dkey() + 'T00:00:00') - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
      return pool[(doy + (offset || 0)) % pool.length];
    },
    jump(tabIdx, cardId) {
      window._learnTarget = { tab: tabIdx, cardId: cardId };
      if (typeof setTab === 'function') setTab('learn');
    }
  };

  /* ---- main tool ---- */
  function mountLearn(box, soloLab) {
    let alive = true;
    const timers = [];
    const later = (fn, ms) => { timers.push(setTimeout(() => { if (alive) fn(); }, ms)); };

    let tab = 8;   /* ANATOMY opens first */
    let q = '';
    let noteOct = 0;
    let chordOct = (() => { try { const v = localStorage.getItem('lrn_coct'); return v == null ? -1 : (+v || 0); } catch (e) { return -1; } })();
    let notStyle = (() => { try { return localStorage.getItem('lrn_not') || 'jazz'; } catch (e) { return 'jazz'; } })();
    let showGuide = false;
    let showAudio = false;
    let labSeq = [];
    let labTarget = 0;
    let labHist = [];
    let labLoop = false;
    let labMs = 1100;
    let labArt = 'legato';
    let genMood = 'any';
    let genGenre = 'any';
    let genLen = 4;
    let labOpen = { 0: true, 1: false, 2: false };
    let custOpen = false;
    let custRoot = 0;
    let custIvs = [];
    const customMap = {};
    let lrnInst = (typeof S !== 'undefined' && S.cfg && S.cfg.inst) ? S.cfg.inst : 'warmpiano';
    let rhyCat = 'All';
    let rhyBpm = 90;
    let playing = null;
    let rhythmTimer = null;
    let rhythmPlaying = false;
    let rhyNext = 0, rhyBeat = 0, rhyDots = [], rhyCur = null;

    const PROG_SEMI = { I:0, i:0, II:2, ii:2, III:4, iii:4, IV:5, iv:5, V:7, v:7, VI:9, vi:9, VII:11, vii:11, bII:1, bii:1, bIII:3, biii:3, '#IV':6, '#iv':6, bV:6, bVI:8, bvi:8, bVII:10, bvii:10 };
    function getChordIv(sym) {
      if (customMap[sym]) return customMap[sym].ivs.slice();
      const m = String(sym).match(/^(#?[b]?[IViv]+)(.*)$/);
      if (!m) return [0, 4, 7];
      const deg = m[1], suf = m[2] || '';
      const root = PROG_SEMI[deg]; if (root == null) return [0, 4, 7];
      const isHalfDim = /m7♭5|ø/.test(suf), isDim7 = /dim7/.test(suf), isDim = !isHalfDim && /°|dim/.test(suf);
      const isAug = /aug|\+/.test(suf), isSus2 = suf.indexOf('sus2') >= 0, isSus4 = suf.indexOf('sus4') >= 0;
      const isMin = !isHalfDim && !isDim && !isAug && !isSus2 && !isSus4 && deg === deg.toLowerCase();
      const triad = isSus2 ? [0, 2, 7] : isSus4 ? [0, 5, 7] : (isHalfDim || isDim || isDim7) ? [0, 3, 6] : isAug ? [0, 4, 8] : isMin ? [0, 3, 7] : [0, 4, 7];
      const base = triad.map(x => root + x);
      if (suf.indexOf('add9') >= 0) return [...base, root + 14];
      if (suf.indexOf('maj9') >= 0) return [...base, root + 11, root + 14];
      if (suf.indexOf('m9') >= 0 || suf === '9') return [...base, root + 10, root + 14];
      if (suf.indexOf('maj7') >= 0) return [...base, root + 11];
      if (isDim7) return [...base, root + 9];
      if (isHalfDim || suf.indexOf('7') >= 0) return [...base, root + 10];
      return base;
    }

    const setOn = btn => {
      if (!btn) return;
      btn.classList.add('on');
      const svg = btn.querySelector('svg');
      if (svg) { const tmp = document.createElement('span'); tmp.innerHTML = ic('stop'); svg.replaceWith(tmp.firstChild); }
      else btn.innerHTML = ic('stop');
    };

    function stopPlay() {
      while (timers.length) clearTimeout(timers.pop());
      if (playing) { try { playing.stop(); } catch (e) {} playing = null; }
      if (rhythmTimer) { clearInterval(rhythmTimer); rhythmTimer = null; }
      rhythmPlaying = false;
      if (typeof killVoices === 'function') killVoices();
      box.querySelectorAll('.lrn-play.on,.lrn-rhythm-play.on,.lrn-demo-btn.on').forEach(b => {
        b.classList.remove('on');
        const svg = b.querySelector('svg'); if (svg) { const tmp = document.createElement('span'); tmp.innerHTML = ic('play'); svg.replaceWith(tmp.firstChild); }
      });
      box.querySelectorAll('.lrn-chord-pill.active').forEach(p => p.classList.remove('active'));
      box.querySelectorAll('.lrn-beat-dot.active').forEach(d => d.classList.remove('active'));
    }

    const LRN_INSTS = [
      { id:'warmpiano', l:'Warm Piano+Pad' },
      { id:'warmpad',   l:'Warm Pad' },
      { id:'softpiano', l:'Soft Piano' },
      { id:'epiano',    l:'E-Piano' },
      { id:'strings',   l:'Strings' },
      { id:'harmonium', l:'Harmonium' }
    ];
    const curInst = () => (typeof S !== 'undefined' && S.cfg && S.cfg.inst) ? S.cfg.inst : lrnInst;
    function ensureInst(id) {
      const k = id || curInst();
      return typeof loadInst === 'function' ? loadInst(k) : Promise.resolve(true);
    }
    ensureInst(curInst());
    function syncInstChips() {
      const c = curInst(), ib = box.querySelector('.lrn-inst');
      if (!ib) return;
      ib.querySelectorAll('[data-linst]').forEach(x => x.classList.toggle('on', x.dataset.linst === c));
      const tag = box.querySelector('#lrnInstTag');
      if (tag) {
        const lbl = (typeof INST !== 'undefined' && INST[c] && INST[c].label) ? INST[c].label : c.toUpperCase();
        tag.textContent = lbl;
      }
    }
    function setGlobalInst(id) {
      lrnInst = id;
      if (typeof S !== 'undefined' && S.cfg) { S.cfg.inst = id; if (typeof save === 'function') save(); }
      const sel = document.getElementById('instSel');
      if (sel && sel.value !== id) sel.value = id;
      ensureInst(id).then(ok => { if (typeof instStatus === 'function') instStatus(id === 'synth' ? 'SYNTH' : ok ? 'READY' : 'LOAD FAIL → SYNTH'); });
      syncInstChips();
    }
    function saLabel() {
      const sa = (typeof S !== 'undefined' && S.cfg && S.cfg.sa != null) ? S.cfg.sa : 50;
      const nm = typeof midiName === 'function' ? midiName(sa) : ('MIDI ' + sa);
      const hz = typeof midiHz === 'function' ? Math.round(midiHz(sa)) + 'Hz' : '';
      return nm + (hz ? ' · ' + hz : '');
    }
    function openAudioBar() {
      const dk = document.getElementById('dock'), tg = document.getElementById('dockTog');
      const isOpen = (dk && dk.classList.contains('open')) || document.body.classList.contains('sbr');
      if (!isOpen && tg) tg.click();
      const sa = document.getElementById('saSel');
      if (sa) setTimeout(() => { try { sa.focus({ preventScroll: false }); } catch (e) {} }, 120);
    }
    function fmtSym(sym) {
      if (notStyle !== 'jazz' || !sym) return sym;
      return String(sym).replace(/^(#?[b]?)([iv]+)(.*)$/i, (all, acc, deg, rest) => {
        const isLower = deg === deg.toLowerCase();
        const up = acc + deg.toUpperCase();
        let r = rest || '';
        if (isLower) {
          if (/^°|^dim|^ø|m7♭5/.test(r)) r = r.replace(/^m7♭5/, '-7♭5');
          else if (/^m(?!aj)/.test(r)) r = r.replace(/^m/, '-');
          else r = '-' + r;
        } else {
          r = r.replace(/maj(?=\d)/g, 'Δ');
        }
        return up + r;
      });
    }
    const fmtTxt = txt => notStyle !== 'jazz' ? txt : String(txt).replace(/\b(#?[b]?[IViv]+(?:m7♭5|maj\d+|dim\d+|add\d+|sus\d+|°|m\d*|7|9)?)/g, t => fmtSym(t));
    function instBar() {
      const c = curInst();
      const cLbl = (typeof INST !== 'undefined' && INST[c] && INST[c].label) ? INST[c].label : c.toUpperCase();
      const hasAudio = soloLab || tab < 4 || tab === 6;
      const cocts = [[-1, 'Lower · Left Hand'], [0, 'Middle'], [1, 'Upper']];
      const nots = [['jazz', 'Jazz (II- · Δ7)'], ['roman', 'Standard (ii · m7)']];
      const coctLbl = chordOct < 0 ? 'Left Hand' : chordOct > 0 ? 'Upper' : 'Middle';
      return '<div class="lrn-util">' +
          (hasAudio ? '<button type="button" class="lrn-util-pill' + (showAudio ? ' on' : '') + '" id="lrnAudioTog" data-noic>Sa: <b id="lrnSaLbl">' + esc(saLabel()) + '</b> · <span id="lrnInstTag">' + esc(cLbl) + '</span>' + (soloLab || tab > 0 ? ' · <span id="lrnCoctTag">' + coctLbl + '</span>' : '') + ' ▾</button>' : '') +
          '<button type="button" class="lrn-util-pill' + (showGuide ? ' on' : '') + '" id="lrnGuideTog" data-noic>? What &amp; Why</button>' +
        '</div>' +
        (hasAudio && showAudio ? '<div class="lrn-audio-pop">' +
          '<div class="lrn-inst" role="group" aria-label="Chord sound (synced with Audio Settings)">' +
            '<span>Sound</span>' +
            LRN_INSTS.map(x => '<button type="button" class="chip' + (c === x.id ? ' on' : '') + '" data-linst="' + x.id + '" data-noic>' + x.l + '</button>').join('') +
          '</div>' +
          '<div class="lrn-inst" role="group" aria-label="Chord octave">' +
            '<span>Chord Octave</span>' +
            cocts.map(o => '<button type="button" class="chip' + (chordOct === o[0] ? ' on' : '') + '" data-coct="' + o[0] + '" data-noic>' + o[1] + '</button>').join('') +
          '</div>' +
          '<div class="lrn-inst" role="group" aria-label="Chord notation">' +
            '<span>Notation</span>' +
            nots.map(n => '<button type="button" class="chip' + (notStyle === n[0] ? ' on' : '') + '" data-lnot="' + n[0] + '" data-noic>' + n[1] + '</button>').join('') +
          '</div>' +
          '<div class="lrn-scale-note">' +
            '<span>Scale (Sa) &amp; Sound follow Audio Settings</span>' +
            '<button type="button" class="btn sm lrn-sa-btn" id="lrnGoAudio" data-noic>' + ic('settings') + '<span>Audio Settings</span></button>' +
          '</div>' +
        '</div>' : '') +
        (showGuide ? introBox(tab) : '');
    }

    function playVoiced(ivs, t, dur, baseVol, instId) {
      const v = (baseVol * 0.84) / Math.sqrt(Math.max(1, ivs.length));
      const shift = chordOct * 12;
      const bassGain = chordOct < 0 ? 0.3 : 0.38;
      if (ivs.length >= 3) tone(semiFreq((ivs[0] % 12) + shift - 12), t, dur, v * bassGain, instId);
      ivs.forEach((iv, idx) => tone(semiFreq(iv + shift), t + idx * 0.022, Math.max(0.18, dur - idx * 0.022), v, instId));
    }

    async function playChord(ivs, btn) {
      stopPlay();
      setOn(btn);
      const instId = curInst();
      await ensureInst(instId);
      if (!alive || !btn.classList.contains('on')) return;
      const a = ac ? ac() : null; if (!a) { stopPlay(); return; }
      const t = a.currentTime + 0.03, dur = 2.7;
      playVoiced(ivs, t, dur, 0.25, instId);
      playing = { stop: () => { if (typeof killVoices === 'function') killVoices(0.06); } };
      later(() => { stopPlay(); }, (dur + 0.25) * 1000);
    }

    async function playProg(chords, btn, cardEl) {
      stopPlay();
      setOn(btn);
      const instId = curInst();
      await ensureInst(instId);
      if (!alive || !btn.classList.contains('on')) return;
      const a = ac ? ac() : null; if (!a) { stopPlay(); return; }
      const beatMs = 1200, dur = 1.36;
      const pills = cardEl ? [...cardEl.querySelectorAll('.lrn-chord-pill')] : [];
      playing = { stop: () => { if (typeof killVoices === 'function') killVoices(0.08); } };
      chords.forEach((sym, ci) => {
        later(() => {
          if (!alive || !playing) return;
          const t = a.currentTime + 0.025, iv = getChordIv(sym);
          playVoiced(iv, t, dur, 0.22, curInst());
          pills.forEach((p, pi) => p.classList.toggle('active', pi === ci));
        }, ci * beatMs);
      });
      later(() => { stopPlay(); }, chords.length * beatMs + 220);
    }

    function rhySched() {
      if (!alive || !rhythmPlaying || !rhyCur) return;
      const a = ac ? ac() : null; if (!a) return;
      const r = rhyCur, step = 60 / rhyBpm;
      if (rhyNext < a.currentTime - 0.15) rhyNext = a.currentTime + 0.02;
      const ahead = document.hidden ? 1.2 : 0.12;
      while (rhyNext < a.currentTime + ahead) {
        const b = rhyBeat;
        const isSam = b === r.sam, isAccent = r.accents.includes(b), isKhali = (r.khalis || []).includes(b);
        const vol = isSam ? 0.62 : isAccent ? 0.42 : isKhali ? 0.14 : 0.24;
        const freq = isSam ? 2000 : isAccent ? 1400 : 800;
        if (typeof click === 'function') click(rhyNext, freq, vol);
        else tone(semiFreq(isSam ? 0 : isAccent ? 7 : 4), rhyNext, 0.08, vol);
        const ms = Math.max(0, (rhyNext - a.currentTime) * 1000);
        later(() => { if (rhythmPlaying) rhyDots.forEach((d, i) => d.classList.toggle('active', i === b)); }, ms);
        rhyNext += step;
        rhyBeat = (rhyBeat + 1) % r.beats;
      }
    }
    function playRhythm(r, btn, cardEl) {
      stopPlay();
      const a = ac ? ac() : null; if (!a) return;
      rhythmPlaying = true;
      rhyCur = r;
      rhyBeat = 0;
      rhyNext = a.currentTime + 0.03;
      rhyDots = cardEl ? [...cardEl.querySelectorAll('.lrn-beat-dot')] : [];
      setOn(btn);
      rhySched();
      rhythmTimer = setInterval(rhySched, 25);
      playing = { stop: () => { rhyCur = null; rhyDots = []; } };
    }
    function setRhyBpm(v) {
      rhyBpm = Math.max(40, Math.min(360, Math.round(+v) || 90));
      const bv = box.querySelector('#lrnBpmVal'), sl = box.querySelector('#lrnBpmSl');
      if (bv) bv.textContent = rhyBpm;
      if (sl) sl.value = rhyBpm;
      box.querySelectorAll('[data-rbpm]').forEach(b => b.classList.toggle('on', +b.dataset.rbpm === rhyBpm));
    }

    function introBox(i) {
      const x = soloLab ? LAB_INTRO : INTRO[i]; if (!x) return '';
      return '<div class="lrn-intro"><div class="lrn-in-w"><b>WHAT</b><span>' + esc(x.what) + '</span></div><div class="lrn-in-w"><b>WHY</b><span>' + esc(x.why) + '</span></div></div>';
    }

    function notesListHtml() {
      const groups = [
        ['HOME & ANCHOR NOTES (Restful)', [0, 4, 7]],
        ['GENTLE PULLS (Shuddha)', [2, 5, 9, 11]],
        ['SOFT / SAD COLOURS (Komal)', [1, 3, 8, 10]],
        ['BRIGHT LIFT (Tivra)', [6]]
      ];
      let html = '';
      groups.forEach(([gname, semis]) => {
        const notes = semis.filter(s => typeof SW !== 'undefined' && SW[s]);
        if (!notes.length) return;
        html += '<div class="lrn-grp"><div class="lrn-grp-hd">' + esc(gname) + '</div>';
        notes.forEach(s => {
          const sw = SW[s], tend = typeof TEND !== 'undefined' ? TEND[s] : null;
          const resolveText = tend ? (tend.txt.split('→')[1] || '').trim() : '';
          const nm = (noteOct < 0 ? '.' : '') + sw.n + (noteOct > 0 ? '\'' : '');
          const semi = s + noteOct * 12;
          html += '<div class="lrn-card" id="lrn-note-' + s + '">' +
            '<div class="lrn-card-row">' +
              '<button class="lrn-play" data-semi="' + semi + '" data-noic aria-label="Play ' + esc(nm) + '">' + ic('play') + '</button>' +
              '<div class="lrn-card-name">' +
                '<span class="lrn-swara">' + esc(nm) + '</span>' +
                (sw.sym ? '<span class="lrn-sym">' + esc(sw.sym) + '</span>' : '') +
                (resolveText ? '<span class="lrn-resolve">→ ' + esc(resolveText) + '</span>' : '<span class="lrn-resolve">Home / anchor</span>') +
              '</div>' +
            '</div>' +
            '<div class="lrn-feel">' + esc(sw.feel || '') + '</div>' +
            (tend && tend.raag ? '<div class="lrn-raag">Common in: ' + esc(tend.raag) + '</div>' : '') +
            feelBar('note', s) +
          '</div>';
        });
        html += '</div>';
      });
      return html;
    }

    function renderNotes() {
      const octs = [[-1, 'Lower · Mandra'], [0, 'Middle · Madhya'], [1, 'Upper · Taar']];
      return '<div class="lrn-inst" role="group" aria-label="Octave range"><span>Octave</span>' +
        octs.map(o => '<button type="button" class="chip' + (noteOct === o[0] ? ' on' : '') + '" data-noct="' + o[0] + '" data-noic>' + o[1] + '</button>').join('') +
        '</div>' +
        '<details class="lrn-more lrn-voc-fold" id="lrnNoWrong"><summary><b>NO WRONG NOTES</b><span>You are never more than a half step from a right note</span></summary>' +
          '<div class="lrn-voc-list">' + NO_WRONG.map(it => lrnRow(it)).join('') + '</div>' +
        '</details>' +
        '<div class="lrn-sec" id="lrnList">' + notesListHtml() + '</div>';
    }

    function chordCard(c, i) {
      return '<div class="lrn-card" id="lrn-chord-' + i + '">' +
        '<div class="lrn-card-row">' +
          '<button class="lrn-play" data-chord="' + i + '" data-noic aria-label="Play ' + esc(c.name) + '">' + ic('play') + '</button>' +
          '<div class="lrn-card-name">' +
            '<span class="lrn-swara">' + esc(c.name) + '</span>' +
            '<span class="lrn-sym">' + esc(c.sym) + '</span>' +
          '</div>' +
          '<span class="lrn-swaras">' + esc(c.sw) + '</span>' +
        '</div>' +
        '<div class="lrn-feel">' + esc(c.feel) + '</div>' +
        '<div class="lrn-hint"><b>How:</b> ' + esc(c.how) + (c.ivTxt ? '<br><span class="lrn-sym">' + esc(c.ivTxt) + '</span>' : '') + '</div>' +
        feelBar('chord', i) +
      '</div>';
    }

    const matchQ = txt => {
      const s = q.trim().toLowerCase(); if (!s) return true;
      const hay = txt.toLowerCase();
      return s.split(/\s+/).every(w => hay.includes(w));
    };
    const searchBar = ph =>
      '<div class="lrn-srch"><input type="search" id="lrnSearch" value="' + esc(q) + '" placeholder="' + esc(ph) + '" autocomplete="off" aria-label="' + esc(ph) + '"><button type="button" class="lrn-clr" id="lrnClr" data-noic aria-label="Clear search"' + (q ? '' : ' hidden') + '>\u2715</button></div>';

    function chordListHtml() {
      if (q.trim()) {
        const hits = CHORDS.map((c, i) => ({ c, i })).filter(({ c }) => matchQ([c.name, c.sym, c.how, c.ivTxt, c.feel, c.sw].join(' ')));
        return hits.length ? hits.map(x => chordCard(x.c, x.i)).join('') : '<p class="mut">No chords match "' + esc(q.trim()) + '".</p>';
      }
      const core = CHORDS.map((c, i) => ({ c, i })).filter(x => x.c.core);
      const extra = CHORDS.map((c, i) => ({ c, i })).filter(x => !x.c.core);
      return '<div class="lrn-grp"><div class="lrn-grp-hd">CORE CHORDS · START HERE (6)</div>' + core.map(x => chordCard(x.c, x.i)).join('') + '</div>' +
        '<details class="lrn-more" id="lrnMoreChords"><summary><b>COLOUR &amp; JAZZ CHORDS (' + extra.length + ')</b><span>7ths, 9ths, 11ths, 13ths</span></summary><div class="lrn-grp">' +
        extra.map(x => chordCard(x.c, x.i)).join('') + '</div></details>';
    }

    function renderChords() {
      return searchBar('Search chords (major, sus, 7th, sad...)') + '<div class="lrn-sec" id="lrnList">' + chordListHtml() + '</div>';
    }

    function renderFunctions() {
      return '<div class="lrn-sec">' + FUNS.map((f, fi) =>
        '<div class="lrn-card" id="lrn-fun-' + fi + '">' +
          '<div class="lrn-card-row">' +
            '<button class="lrn-play" data-fun="' + fi + '" data-noic aria-label="Hear ' + esc(f.name) + '">' + ic('play') + '</button>' +
            '<div class="lrn-card-name"><span class="lrn-swara">' + esc(f.name) + '</span><span class="lrn-sym">' + esc(fmtTxt(f.role)) + '</span></div>' +
          '</div>' +
          '<div class="lrn-feel">' + esc(f.feel) + '</div>' +
          '<div class="lrn-hint"><b>Why:</b> ' + esc(f.why) + '</div>' +
          (f.parallel ? '<div class="lrn-par">' + esc(f.parallel) + '</div>' : '') +
          (f.demos ? '<div class="lrn-demos"><span class="lrn-demos-lbl">Hear examples</span><div class="lrn-demo-row">' +
            f.demos.map((d, di) => '<button type="button" class="lrn-demo-btn" data-fdemo="' + fi + ':' + di + '" data-noic>' + ic('play') + '<span>' + esc(fmtTxt(d.l)) + '</span></button>').join('') +
          '</div></div>' : '') +
          feelBar('fun', fi) +
        '</div>'
      ).join('') + '</div>';
    }

    function progListHtml() {
      const hits = PROGS.map((p, i) => ({ p, i })).filter(({ p }) => matchQ([p.name, p.genre, p.feel, p.why, p.chords.join(' ')].join(' ')));
      return hits.length ? hits.map(({ p, i }) =>
        '<div class="lrn-card" id="lrn-prog-' + i + '">' +
          '<div class="lrn-card-row">' +
            '<button class="lrn-play" data-prog="' + i + '" data-noic aria-label="Play ' + esc(p.name) + '">' + ic('play') + '</button>' +
            '<div class="lrn-card-name"><span class="lrn-swara">' + esc(fmtTxt(p.name)) + '</span></div>' +
            '<span class="lrn-genre-tag">' + esc(p.genre) + '</span>' +
          '</div>' +
          '<div class="lrn-feel">' + esc(p.feel) + '</div>' +
          '<div class="lrn-chord-strip">' + p.chords.map(c => '<span class="lrn-chord-pill">' + esc(fmtSym(c)) + '</span>').join('') + '</div>' +
          '<div class="lrn-hint"><b>Why it works:</b> ' + esc(p.why) + '</div>' +
          feelBar('prog', i) +
        '</div>'
      ).join('') : '<p class="mut">No progressions match "' + esc(q.trim()) + '".</p>';
    }

    function renderProgressions() {
      return searchBar('Search progressions (jazz, blues, pop, loop...)') + '<div class="lrn-sec" id="lrnList">' + progListHtml() + '</div>';
    }

    function beatGrid(r) {
      let html = '<div class="lrn-beat-grid">', pos = 0;
      r.vibhag.forEach((vstart, vi) => {
        const vend = vi + 1 < r.vibhag.length ? r.vibhag[vi + 1] : r.beats;
        const count = vend - vstart;
        html += '<div class="lrn-vibhag">';
        for (let i = 0; i < count; i++) {
          const b = pos + i, isSam = b === r.sam, isKh = (r.khalis || []).includes(b), isAcc = r.accents.includes(b);
          html += '<span class="lrn-beat-dot' + (isSam ? ' sam' : isKh ? ' khali' : isAcc ? ' strong' : '') + '" data-beat="' + b + '"></span>';
        }
        html += '</div>';
        pos += count;
      });
      return html + '</div>';
    }

    function rhyListHtml() {
      const list = RHYTHMS.map((r, i) => ({ r, i }))
        .filter(x => rhyCat === 'All' || x.r.cat === rhyCat)
        .filter(({ r }) => matchQ([r.name, r.cat, r.beats + ' beats', r.feel, r.count, r.labels.join(' '), r.pattern.join('+')].join(' ')));
      return list.length ? list.map(({ r, i }) =>
        '<div class="lrn-card" id="lrn-rhy-' + i + '">' +
          '<div class="lrn-card-row">' +
            '<button class="lrn-rhythm-play" data-rhy="' + i + '" data-noic aria-label="Play ' + esc(r.name) + '">' + ic('play') + '</button>' +
            '<div class="lrn-card-name"><span class="lrn-swara">' + esc(r.name) + '</span><span class="lrn-sym">' + esc(r.beats) + ' beats</span></div>' +
            '<span class="lrn-genre-tag">' + esc(r.cat) + ' · ' + esc(r.pattern.join('+')) + '</span>' +
          '</div>' +
          '<div class="lrn-feel">' + esc(r.feel) + '</div>' +
          '<div class="lrn-hint"><b>Count:</b> ' + esc(r.count) + '</div>' +
          beatGrid(r) +
          '<div class="lrn-rhythm-labels">' + r.vibhag.map((_, vi) => '<span class="lrn-vib-label">' + esc(r.labels[vi] || '') + '</span>').join('') + '</div>' +
          feelBar('rhy', i) +
        '</div>'
      ).join('') : '<p class="mut">No rhythms match "' + esc(q.trim()) + '".</p>';
    }

    function renderRhythm() {
      const cats = ['All', 'Hindustani', 'Carnatic', 'Western', 'Grooves'];
      return searchBar('Search rhythms (teentaal, 7 beats, clave, ghazal...)') +
        '<div class="lrn-rhy-ctl">' +
          '<div class="lrn-filt">' + cats.map(c => '<button type="button" class="chip' + (rhyCat === c ? ' on' : '') + '" data-rcat="' + c + '" data-noic>' + c + '</button>').join('') + '</div>' +
          '<div class="lrn-spd">' +
            '<div class="lrn-spd-hd"><span>Tempo <b id="lrnBpmVal">' + rhyBpm + '</b> BPM</span><div class="lrn-spd-pre">' + [60, 90, 120, 180, 240, 300].map(sp => '<button type="button" class="chip' + (rhyBpm === sp ? ' on' : '') + '" data-rbpm="' + sp + '" data-noic>' + sp + '</button>').join('') + '</div></div>' +
            '<div class="lrn-spd-row"><button type="button" class="chip" data-rbpm-d="-10" data-noic>\u221210</button><input type="range" id="lrnBpmSl" min="40" max="360" step="1" value="' + rhyBpm + '" aria-label="Rhythm tempo BPM"><button type="button" class="chip" data-rbpm-d="10" data-noic>+10</button></div>' +
          '</div>' +
        '</div>' +
        '<div class="lrn-sec" id="lrnList">' + rhyListHtml() + '</div>';
    }

    function genreListHtml() {
      const openAll = !!q.trim();
      const hits = GENRES.map((g, gi) => ({ g, gi })).filter(({ g }) => matchQ([g.name, g.era, g.place, g.feel, g.history, g.what, g.why, g.how, g.listen].join(' ')));
      return hits.length ? hits.map(({ g, gi }) =>
        '<details class="lrn-genre-details" id="gen-' + gi + '"' + (openAll ? ' open' : '') + '>' +
          '<summary class="lrn-genre-sum">' +
            '<span class="lrn-era">' + esc(g.era) + '</span>' +
            '<span class="lrn-swara">' + esc(g.name) + '</span>' +
            '<span class="lrn-genre-feel-preview">' + esc(g.place) + '</span>' +
          '</summary>' +
          '<div class="lrn-genre-body">' +
            '<div class="lrn-feel">' + esc(g.feel) + '</div>' +
            '<div class="lrn-genre-row"><span class="lrn-genre-label">History</span><span>' + esc(g.history) + '</span></div>' +
            '<div class="lrn-genre-row"><span class="lrn-genre-label">What</span><span>' + esc(g.what) + '</span></div>' +
            '<div class="lrn-genre-row"><span class="lrn-genre-label">Why</span><span>' + esc(g.why) + '</span></div>' +
            '<div class="lrn-genre-row"><span class="lrn-genre-label">How</span><span>' + esc(g.how) + '</span></div>' +
            '<div class="lrn-genre-row"><span class="lrn-genre-label">Listen</span><span>' + esc(g.listen) + '</span></div>' +
            (g.anat ? '<div class="lrn-vact">' + anatBtns(g.anat) + '</div>' : '') +
            feelBar('genre', gi) +
          '</div>' +
        '</details>'
      ).join('') : '<p class="mut">No genres match "' + esc(q.trim()) + '".</p>';
    }

    const labMeta = sym => {
      if (customMap[sym]) return customMap[sym];
      for (const g of LAB_PALETTE) { const f = g.items.find(x => x.sym === sym); if (f) return f; }
      return { sym: sym, feel: sym, qual: '', fn: '', desc: '' };
    };
    const CUST_ROOTS = ['I','bII','II','bIII','III','IV','#IV','V','bVI','VI','bVII','VII'];
    const CUST_IVS = [
      { iv:0, l:'R' }, { iv:1, l:'m2' }, { iv:2, l:'M2' }, { iv:3, l:'m3' }, { iv:4, l:'M3' },
      { iv:5, l:'P4' }, { iv:6, l:'d5' }, { iv:7, l:'P5' }, { iv:8, l:'m6' }, { iv:9, l:'M6' },
      { iv:10, l:'m7' }, { iv:11, l:'M7' }, { iv:12, l:'Oct' }, { iv:14, l:'9' }, { iv:17, l:'11' }, { iv:18, l:'#11' }, { iv:21, l:'13' }
    ];
    const CUST_SHAPES = [
      { l:'Major', ivs:[0,4,7] }, { l:'Minor', ivs:[0,3,7] }, { l:'Sus2', ivs:[0,2,7] }, { l:'Sus4', ivs:[0,5,7] },
      { l:'Dim', ivs:[0,3,6] }, { l:'Aug', ivs:[0,4,8] }, { l:'Maj7', ivs:[0,4,7,11] }, { l:'m7', ivs:[0,3,7,10] },
      { l:'7', ivs:[0,4,7,10] }, { l:'m7♭5', ivs:[0,3,6,10] }, { l:'add9', ivs:[0,4,7,14] }, { l:'9', ivs:[0,4,7,10,14] },
      { l:'13th', ivs:[0,4,7,10,14,21] }, { l:'All 7', ivs:[0,2,4,5,7,9,11] }
    ];
    const IN_SCALE_PC = new Set([0, 2, 4, 5, 7, 9, 11]);
    function detectCustomChord(rootSemi, ivs) {
      if (!ivs || !ivs.length) return null;
      const sorted = [...new Set(ivs)].sort((a, b) => a - b);
      const key = sorted.join(',');
      const SHAPES = {
        '0':          ['',      'Single Note',   'Pure root tone'],
        '0,7':        ['5',     'Power 5th',     'Open, strong, rock energy'],
        '0,4,7':      ['',      'Major',         'Bright, sunny, complete'],
        '0,3,7':      ['',      'Minor',         'Softly sad, thoughtful'],
        '0,2,7':      ['sus2',  'Sus2',          'Airy, open, curious'],
        '0,5,7':      ['sus4',  'Sus4',          'Suspended, wants to resolve'],
        '0,3,6':      ['°',     'Diminished',    'Tense, spooky suspense'],
        '0,4,8':      ['aug',   'Augmented',     'Dreamy, floating mystery'],
        '0,4,7,11':   ['maj7',  'Major 7th',     'Sunset warm, dreamy lo-fi'],
        '0,3,7,10':   ['m7',    'Minor 7th',     'Smooth, mellow R&B/jazz'],
        '0,4,7,10':   ['7',     'Dominant 7th',  'Urgent pull, bluesy/tense'],
        '0,3,6,10':   ['m7♭5',  'Half-Dim',      'Bittersweet jazz tension'],
        '0,3,6,9':    ['dim7',  'Dim 7th',       'Maximum dramatic pull'],
        '0,4,7,14':   ['add9',  'Add9',          'Sparkly, fresh shimmer'],
        '0,3,7,14':   ['m(add9)','Minor add9',   'Deep, aching beauty'],
        '0,4,7,10,14':['9',     'Dom 9th',       'Soulful, funky groove'],
        '0,3,7,10,14':['m9',    'Minor 9th',     'Velvety late-night mood'],
        '0,4,7,11,14':['maj9',  'Major 9th',     'Peaceful, wide luxury'],
        '0,2,4,5,7,9,11':['7n', 'All 7 Notes',   'Full 7-note scale cluster']
      };
      const degUp = CUST_ROOTS[rootSemi % 12] || 'I';
      const degLo = degUp.toLowerCase();
      let hit = SHAPES[key];
      let suf = '', qual = 'Custom', feel = 'Custom voicing';
      if (hit) { suf = hit[0]; qual = hit[1]; feel = hit[2]; }
      else {
        const has3 = sorted.includes(4), hasm3 = sorted.includes(3), has7 = sorted.includes(10), hasM7 = sorted.includes(11), has9 = sorted.includes(14), has13 = sorted.includes(21);
        qual = sorted.length >= 6 ? sorted.length + '-Note' : has3 ? (has7 ? 'Dom' : hasM7 ? 'Maj7+' : 'Major+') : hasm3 ? 'Minor+' : 'Custom';
        suf = (hasm3 ? 'm' : '') + (has13 ? '13' : hasM7 ? 'maj7' : has7 ? '7' : '') + (has9 && !has13 ? 'add9' : '') + '*';
        feel = sorted.length <= 2 ? 'Open interval' : 'Rich custom colour';
      }
      const isMinorType = (key === '0,3,7' || key === '0,3,7,10' || key === '0,3,7,14' || key === '0,3,7,10,14' || key === '0,3,6' || key === '0,3,6,10' || key === '0,3,6,9' || /^Minor/.test(qual));
      const sym = (isMinorType ? degLo : degUp) + suf;
      const preset = (() => { for (const g of LAB_PALETTE) { const f = g.items.find(x => x.sym === sym); if (f) return f; } return null; })();
      if (preset) return Object.assign({}, preset, { ivs: sorted.map(x => rootSemi + x) });
      const notesInScale = sorted.every(iv => IN_SCALE_PC.has((rootSemi + iv) % 12));
      const isSecDom = (qual === 'Dominant 7th' || qual === 'Dom 9th') && [0, 2, 4, 9, 11].includes(rootSemi % 12);
      const fnMap = { 0:'Tonic (T)', 2:'SD Parallel (SDp)', 4:'Tonic Counter (Tc)', 5:'Subdominant (SD)', 7:'Dominant (D)', 9:'Tonic Parallel (Tp)', 11:'Dominant (D)' };
      const fn = isSecDom ? 'Sec. Dominant' : !notesInScale ? 'Borrowed' : (fnMap[rootSemi % 12] || 'Tonic (T)');
      return {
        sym: sym,
        feel: feel,
        qual: qual,
        fn: fn,
        desc: qual + ' · ' + fn,
        ivs: sorted.map(x => rootSemi + x)
      };
    }
    const bassStep = (fromSym, toSym) => {
      if (!fromSym || !toSym) return '';
      const r1 = getChordIv(fromSym)[0], r2 = getChordIv(toSym)[0];
      if (r1 == null || r2 == null) return '';
      let d = (r2 - r1) % 12;
      if (d > 6) d -= 12;
      if (d < -6) d += 12;
      if (d === 0) return 'Same root';
      const names = { 1:'Half ↑', '-1':'Half ↓', 2:'Whole ↑', '-2':'Whole ↓', 3:'m3 ↑', '-3':'m3 ↓', 4:'M3 ↑', '-4':'M3 ↓', 5:'4th ↑', '-5':'4th ↓', 6:'Tritone', '-6':'Tritone' };
      return (d > 0 ? '+' + d : String(d)) + ' · ' + (names[d] || '');
    };
    function labArc(seq) {
      if (!seq.length) return 'Tap chords below to start building your own progression.';
      const metas = seq.map(labMeta);
      const roles = metas.map((m, i) => (m.fn || m.qual || fmtSym(seq[i])) + ' (' + fmtSym(seq[i]) + ')');
      const steps = [];
      for (let i = 1; i < seq.length; i++) { const st = bassStep(seq[i - 1], seq[i]); if (st) steps.push(st); }
      const startHome = ['I', 'Imaj7', 'vi', 'iii'].includes(seq[0]);
      const last = seq[seq.length - 1];
      const endsHome = ['I', 'Imaj7', 'vi'].includes(last);
      const hasBorrowed = metas.some(m => /^Borrowed/.test(m.fn || ''));
      const hasSecDom = metas.some(m => m.fn === 'Sec. Dominant');
      const hasDom = metas.some(m => /^Dominant/.test(m.fn || ''));
      let story = (startHome ? 'Starts grounded at Tonic (Home)' : 'Opens away from Home');
      if (hasBorrowed) story += ', uses Borrowed chords from Parallel Minor';
      if (hasSecDom) story += ', adds a Secondary Dominant spotlight';
      else if (hasDom) story += ', builds Dominant tension';
      story += endsHome ? ', and resolves back to Tonic.' : ', and stays open for looping!';
      return '<b>Roles:</b> ' + esc(roles.join(' → ')) +
        (steps.length ? '<br><b>Bass steps:</b> <span class="lrn-sym">' + esc(steps.join(' · ')) + '</span>' : '') +
        '<br><span class="lrn-sym">' + esc(story) + '</span>';
    }
    const LAB_NEXT = {
      I:['IV','V','vi','bVII'], Imaj7:['ii','IV','V7','vi'], vi:['IV','ii','V','I'], iii:['vi','IV','ii'],
      IV:['V','I','iv','ii'], ii:['V','V7','I'], iv:['I','V','bVI'], Isus2:['IV','V','I'],
      V:['I','vi','IV'], V7:['I','vi','Imaj7'], Isus4:['I','V'], 'vii°':['I','vi'],
      bVII:['I','bVI','IV'], bVI:['bVII','V','I'], bIII:['IV','bVII','I'], II7:['V','V7']
    };
    const chordSwaras = sym => {
      if (typeof SW === 'undefined') return '';
      return getChordIv(sym).slice(0, 4).map(s => { const n = ((s % 12) + 12) % 12; return SW[n] ? SW[n].n : ''; }).filter(Boolean).join(' · ');
    };
    function labPushHist() { labHist.push(labSeq.slice()); if (labHist.length > 15) labHist.shift(); }
    function labSlotCount() { return Math.min(8, Math.max(4, labSeq.length)); }
    function labNextEmpty() {
      const n = labSlotCount();
      for (let i = 0; i < n; i++) if (!labSeq[i]) return i;
      return labSeq.length < 8 ? labSeq.length : -1;
    }
    function generateProg(mood, genre, len) {
      const n = Math.max(4, Math.min(8, +len || 4));
      const GENRE_POOLS = {
        any:       ['I','ii','iii','IV','V','vi','Imaj7','V7','bVII','bVI','iv'],
        pop:       ['I','V','vi','IV','ii','iv','Isus4','Iadd9'],
        jazz:      ['Imaj7','iim7','iiim7','IVmaj7','V7','vim7','II7','VI7','III7'],
        rock:      ['I','bVII','bVI','IV','V','i','bIII'],
        blues:     ['I7','IV7','V7','I','bIII','iv']
      };
      const MOOD_POOLS = {
        any:       ['I','ii','iii','IV','V','vi','V7','bVII','bVI'],
        happy:     ['I','IV','V','vi','Iadd9','Imaj7','ii'],
        sad:       ['vi','IV','I','V','iv','ii','i','bVI'],
        epic:      ['i','bVI','bVII','I','bIII','V','IV'],
        lofi:      ['Imaj7','iim7','iiim7','IVmaj7','vim7','V7','iv'],
        dark:      ['i','bII','iv','V7','vii°','bVI','v']
      };
      const gPool = GENRE_POOLS[genre] || GENRE_POOLS.any;
      const mPool = MOOD_POOLS[mood] || MOOD_POOLS.any;
      const inter = gPool.filter(x => mPool.includes(x));
      const pool = inter.length >= 3 ? inter : [...new Set([...mPool, ...gPool])];
      const starts = {
        happy: ['I','Iadd9','Imaj7'], sad: ['vi','i','vim7'], epic: ['i','I','vi'],
        lofi: ['Imaj7','iim7','vim7'], dark: ['i','bVI'], any: [genre === 'jazz' ? 'iim7' : genre === 'blues' ? 'I7' : 'I', 'vi', 'IV']
      };
      const startOpts = (starts[mood] || starts.any).filter(x => pool.includes(x));
      const pick = arr => arr[Math.floor(Math.random() * arr.length)];
      const seq = [startOpts.length ? pick(startOpts) : pick(pool)];
      const TRANS = {
        I:['IV','V','vi','ii','bVII','Iadd9'], Iadd9:['IV','V','vi','Isus4'], Imaj7:['iim7','IVmaj7','vim7','iiim7','V7'],
        ii:['V','V7','IV','vi'], iim7:['V7','iiim7','IVmaj7','II7'], iii:['vi','IV','ii'], iiim7:['vim7','iim7','III7'],
        IV:['V','I','iv','ii','V7'], IVmaj7:['V7','iiim7','Imaj7','iim7'], iv:['I','i','V','bVI'],
        V:['I','vi','IV','Imaj7'], V7:['I','Imaj7','vi','vim7'], Isus4:['I','V'], 'vii°':['I','i','vi'],
        vi:['IV','ii','V','I','bVI'], vim7:['iim7','IVmaj7','V7','II7'],
        i:['bVI','bVII','iv','bIII','V7','bII'], bII:['V7','i','V'], bIII:['bVII','IV','bVI','i'],
        bVI:['bVII','V','V7','I','i'], bVII:['I','i','bVI','IV'], v:['bVI','iv','i'],
        I7:['IV','IV7','V7'], II7:['V','V7','iim7'], III7:['vi','vim7','IV'], VI7:['ii','iim7','V7'], VII7:['iii','iiim7'], IV7:['I7','V7','I']
      };
      const endings = pool.filter(x => ['V','V7','IV','bVII','I','Imaj7','i','vi'].includes(x));
      for (let i = 1; i < n; i++) {
        const prev = seq[i - 1];
        let cands = (TRANS[prev] || pool).filter(x => pool.includes(x) && (genre === 'blues' || x !== prev));
        if (i === n - 1) {
          const fin = cands.filter(x => endings.includes(x));
          if (fin.length) cands = fin;
        }
        if (!cands.length) cands = pool.filter(x => x !== prev);
        seq.push(pick(cands.length ? cands : pool));
      }
      return seq;
    }
    function labBoardHtml() {
      const slots = labSlotCount();
      const act = labTarget >= 0 && labTarget < slots ? labTarget : labNextEmpty();
      let grid = '';
      for (let i = 0; i < slots; i++) {
        const s = labSeq[i];
        if (s) {
          const m = labMeta(s);
          const prevSym = i > 0 ? labSeq[i - 1] : '';
          const stepTxt = prevSym ? bassStep(prevSym, s) : '';
          grid += '<div class="lrn-slot filled">' +
            '<button type="button" class="lrn-slot-body lrn-chord-pill lrn-lab-pill" data-lhear="' + i + '" data-noic title="Tap to hear chord">' +
              '<span class="lrn-slot-num">' + (i + 1) + '</span>' +
              '<b>' + esc(fmtSym(s)) + '</b>' +
              '<small>' + esc(m.feel) + '</small>' +
              (m.desc ? '<span class="lrn-slot-fn">' + esc(m.desc) + '</span>' : '') +
              '<span class="lrn-slot-sw">' + esc(chordSwaras(s)) + '</span>' +
              (stepTxt ? '<span class="lrn-slot-step">\u21B3 ' + esc(stepTxt) + '</span>' : '') +
            '</button>' +
            '<button type="button" class="lrn-slot-rm" data-lrm="' + i + '" data-noic aria-label="Remove slot ' + (i + 1) + '" title="Remove">\u2715</button>' +
          '</div>';
        } else {
          grid += '<button type="button" class="lrn-slot empty' + (act === i ? ' target' : '') + '" data-lslot="' + i + '" data-noic>' +
            '<span class="lrn-slot-num">' + (i + 1) + '</span>' +
            '<span class="lrn-slot-plus">+</span>' +
            '<small>Tap chord</small>' +
          '</button>';
        }
      }
      if (slots < 8 && labSeq.filter(Boolean).length === slots) {
        grid += '<button type="button" class="lrn-slot empty add" data-laddslot="1" data-noic><span class="lrn-slot-plus">+</span><small>Add bar</small></button>';
      }
      const filled = labSeq.filter(Boolean);
      return '<div class="lrn-lab-top">' +
        '<div class="lrn-lab-hd"><span class="kicker">YOUR PROGRESSION (' + filled.length + '/8)</span>' +
          '<div class="lrn-lab-mini">' +
            '<button type="button" class="btn sm" id="lrnLabUndo" data-noic' + (labHist.length ? '' : ' disabled') + '>' + ic('prev') + '<span>Undo</span></button>' +
            '<button type="button" class="btn sm" id="lrnLabClr" data-noic' + (filled.length ? '' : ' disabled') + '>Clear</button>' +
          '</div>' +
        '</div>' +
        '<div class="lrn-lab-pre"><span>Try a mood:</span>' +
          LAB_PRESETS.map((p, i) => '<button type="button" class="chip" data-lpre="' + i + '" data-noic>' + esc(p.name) + '</button>').join('') +
        '</div>' +
        '<div class="lrn-lab-gen">' +
          '<span class="lrn-gen-lbl">Generate</span>' +
          '<select id="lrnGenMood" class="lrn-gen-sel" aria-label="Mood">' +
            '<option value="any"' + (genMood==='any'?' selected':'') + '>Mood: Any</option>' +
            '<option value="happy"' + (genMood==='happy'?' selected':'') + '>Happy / Bright</option>' +
            '<option value="sad"' + (genMood==='sad'?' selected':'') + '>Sad / Emotional</option>' +
            '<option value="epic"' + (genMood==='epic'?' selected':'') + '>Epic / Heroic</option>' +
            '<option value="lofi"' + (genMood==='lofi'?' selected':'') + '>Dreamy / Lo-Fi</option>' +
            '<option value="dark"' + (genMood==='dark'?' selected':'') + '>Dark / Tense</option>' +
          '</select>' +
          '<select id="lrnGenGenre" class="lrn-gen-sel" aria-label="Genre">' +
            '<option value="any"' + (genGenre==='any'?' selected':'') + '>Genre: Any</option>' +
            '<option value="pop"' + (genGenre==='pop'?' selected':'') + '>Pop / Bollywood</option>' +
            '<option value="jazz"' + (genGenre==='jazz'?' selected':'') + '>Jazz / Lo-Fi</option>' +
            '<option value="rock"' + (genGenre==='rock'?' selected':'') + '>Rock / Epic</option>' +
            '<option value="blues"' + (genGenre==='blues'?' selected':'') + '>Blues / Soul</option>' +
          '</select>' +
          '<select id="lrnGenLen" class="lrn-gen-sel" aria-label="Length">' +
            '<option value="4"' + (genLen===4?' selected':'') + '>4 bars</option>' +
            '<option value="6"' + (genLen===6?' selected':'') + '>6 bars</option>' +
            '<option value="8"' + (genLen===8?' selected':'') + '>8 bars</option>' +
          '</select>' +
          '<button type="button" class="btn sm hot" id="lrnGenBtn" data-noic>' + ic('dice') + '<span>Randomize &amp; Play</span></button>' +
        '</div>' +
        '<div class="lrn-lab-slots">' + grid + '</div>' +
        '<div class="lrn-hint lrn-lab-arc">' + labArc(filled) + '</div>' +
        '<div class="lrn-lab-act">' +
          '<button type="button" class="btn sm hot lrn-play" id="lrnLabPlay" data-lplay="1" data-noic' + (filled.length ? '' : ' disabled') + '>' + ic('play') + '<span>PLAY (' + filled.length + ')</span></button>' +
          '<button type="button" class="chip' + (labLoop ? ' on' : '') + '" id="lrnLabLoop" data-noic>Loop</button>' +
          '<span class="sg-bpm-ctl" title="Tempo (BPM)"><button type="button" class="btn sm" data-lbpm="-10" data-noic>−</button><input type="number" id="lrnLabBpm" min="30" max="240" step="5" value="' + Math.max(30, Math.min(240, Math.round(60000 / labMs))) + '" aria-label="Chord Lab Tempo BPM"><span class="sg-bpm-u">BPM</span><button type="button" class="btn sm" data-lbpm="10" data-noic>+</button></span>' +
          '<button type="button" class="chip' + (labArt === 'legato' ? ' on' : '') + '" id="lrnLabArt" data-noic title="Toggle Legato / Staccato chord switching">' + (labArt === 'legato' ? 'Legato' : 'Staccato') + '</button>' +
        '</div>' +
      '</div>';
    }
    function labCustomHtml() {
      const det = detectCustomChord(custRoot, custIvs);
      const rootSw = (typeof SW !== 'undefined' && SW[custRoot]) ? SW[custRoot].n : '';
      const swTxt = det ? det.ivs.map(s => { const n = ((s % 12) + 12) % 12; return (typeof SW !== 'undefined' && SW[n]) ? SW[n].n : ''; }).filter(Boolean).join(' · ') : '';
      return '<details class="lrn-more lrn-cust-box" id="lrnCustBox"' + (custOpen ? ' open' : '') + '>' +
        '<summary><b>+ CUSTOM CHORD CREATOR</b><span>Build any chord freely</span></summary>' +
        '<div class="lrn-cust-in">' +
          '<div class="lrn-cust-lbl">1 · Root in your Scale (' + esc(CUST_ROOTS[custRoot]) + (rootSw ? ' · ' + esc(rootSw) : '') + ')</div>' +
          '<div class="lrn-cust-row">' + CUST_ROOTS.map((r, ri) => '<button type="button" class="chip' + (custRoot === ri ? ' on' : '') + '" data-croot="' + ri + '" data-noic>' + esc(r) + '</button>').join('') + '</div>' +
          '<div class="lrn-cust-lbl">2 · Quick Shape or Tap Any Intervals</div>' +
          '<div class="lrn-cust-row">' + CUST_SHAPES.map((sh, si) => {
            const on = custIvs.length && [...new Set(custIvs)].sort((a,b)=>a-b).join(',') === sh.ivs.join(',');
            return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-cshape="' + si + '" data-noic>' + esc(sh.l) + '</button>';
          }).join('') + '</div>' +
          '<div class="lrn-cust-row">' + CUST_IVS.map(x => {
            const sn = ((custRoot + x.iv) % 12 + 12) % 12;
            const sw = (typeof SW !== 'undefined' && SW[sn]) ? SW[sn].n : '';
            return '<button type="button" class="chip' + (custIvs.includes(x.iv) ? ' on' : '') + '" data-civ="' + x.iv + '" data-noic title="' + esc((sw ? sw + ' · ' : '') + x.l) + '">' + (sw ? esc(sw) + ' <small style="opacity:.65">' + esc(x.l) + '</small>' : esc(x.l)) + '</button>';
          }).join('') + '</div>' +
          (det ? '<div class="lrn-cust-prev">' +
            '<div class="lrn-cust-meta"><b>' + esc(fmtSym(det.sym)) + '</b><span class="lrn-slot-fn">' + esc(det.desc) + '</span><span>' + esc(det.feel) + '</span>' + (swTxt ? '<span class="lrn-sym">' + esc(swTxt) + '</span>' : '') + '</div>' +
            '<div class="lrn-cust-act"><button type="button" class="btn sm" id="lrnCustHear" data-noic>' + ic('play') + '<span>Hear</span></button><button type="button" class="btn sm hot" id="lrnCustAdd" data-noic>' + ic('plus') + '<span>Add to Progression</span></button><button type="button" class="btn sm" id="lrnCustClr" data-noic>Clear</button></div>' +
          '</div>' : '<div class="lrn-cust-empty mut">Empty — pick a root &amp; shape or intervals above to see notation &amp; feel.</div>') +
        '</div>' +
      '</details>';
    }
    function labPadGridHtml() {
      const filled = labSeq.filter(Boolean);
      const last = filled.length ? filled[filled.length - 1] : null;
      const sugs = last && LAB_NEXT[last] ? LAB_NEXT[last] : [];
      return labCustomHtml() + LAB_PALETTE.map((g, gi) =>
        '<details class="lrn-more lrn-pad-fold" data-lgrp="' + gi + '"' + (labOpen[gi] ? ' open' : '') + '>' +
          '<summary><b>' + esc(g.grp) + '</b><span>' + g.items.length + ' chords</span></summary>' +
          '<div class="lrn-lab-grid">' +
            g.items.map(it => {
              const isNext = sugs.includes(it.sym);
              return '<button type="button" class="lrn-lab-pad' + (isNext ? ' next' : '') + '" data-ladd="' + esc(it.sym) + '" data-noic>' +
                '<div class="lrn-pad-top"><b>' + esc(fmtSym(it.sym)) + ' · ' + esc(it.feel) + '</b>' + (isNext ? '<span class="lrn-next-tag">Good next</span>' : '') + '</div>' +
                '<span class="lrn-sym">' + esc(it.desc) + '</span>' +
              '</button>';
            }).join('') +
          '</div>' +
        '</details>'
      ).join('');
    }
    function renderLab() {
      return '<div class="lrn-sec">' +
        '<div id="lrnLabBoard">' + labBoardHtml() + '</div>' +
        '<div id="lrnLabPads">' + labPadGridHtml() + '</div>' +
      '</div>';
    }
    async function playLab(btn) {
      const seq = labSeq.filter(Boolean);
      if (!seq.length) return;
      stopPlay();
      setOn(btn);
      await ensureInst(curInst());
      if (!alive || !btn.classList.contains('on')) return;
      const a = ac ? ac() : null; if (!a) { stopPlay(); return; }
      const pills = [...box.querySelectorAll('.lrn-lab-pill')];
      playing = { stop: () => { if (typeof killVoices === 'function') killVoices(0.08); } };
      const runCycle = () => {
        if (!alive || !playing) return;
        const chordDur = labArt === 'legato' ? (labMs / 1000) * 1.15 : Math.max(0.24, (labMs / 1000) * 0.58);
        seq.forEach((sym, ci) => {
          later(() => {
            if (!alive || !playing) return;
            const t = a.currentTime + 0.025, iv = getChordIv(sym);
            playVoiced(iv, t, chordDur, 0.22, curInst());
            pills.forEach((p, pi) => p.classList.toggle('active', pi === ci));
          }, ci * labMs);
        });
        later(() => {
          if (!alive || !playing) return;
          if (labLoop) runCycle(); else stopPlay();
        }, seq.length * labMs + 120);
      };
      runCycle();
    }

    function renderGenres() {
      const timeline = '<div class="lrn-tl-wrap"><div class="lrn-grp-hd">TIMELINE · TAP AN ERA TO JUMP</div><div class="lrn-tl">' +
        GENRES.map((g, gi) => '<button type="button" class="lrn-tl-item" data-gjump="gen-' + gi + '" data-noic><b>' + esc(g.era.split('–')[0]) + '</b><span>' + esc(g.name.split(' ')[0]) + '</span></button>').join('') +
      '</div></div>';
      return searchBar('Search genres, eras, artists...') + timeline + '<div class="lrn-sec" id="lrnList">' + genreListHtml() + '</div>';
    }

    /* steps: array of arrays (one array = notes sounding together); dur = note length (s); stepMs = gap between steps */
    async function playSeq(steps, btn, dur, stepMs) {
      dur = dur || 0.48; stepMs = stepMs || 420;
      stopPlay();
      setOn(btn);
      const instId = curInst();
      await ensureInst(instId);
      if (!alive || !btn.classList.contains('on')) return;
      const a = ac ? ac() : null; if (!a) { stopPlay(); return; }
      playing = { stop: () => { if (typeof killVoices === 'function') killVoices(0.06); } };
      steps.forEach((step, i) => {
        later(() => {
          if (!alive || !playing) return;
          const t = a.currentTime + 0.02, vol = 0.22 / Math.sqrt(step.length);
          step.forEach(s => tone(semiFreq(s), t, dur, vol, instId));
        }, i * stepMs);
      });
      later(() => { stopPlay(); }, (steps.length - 1) * stepMs + dur * 1000 + 320);
    }
    function demoBtn(seq, lbl, dur, step) {
      return '<button type="button" class="lrn-demo-btn" data-vseq="' + esc(seq.join(',')) + '"' +
        (dur ? ' data-vdur="' + dur + '"' : '') + (step ? ' data-vstep="' + step + '"' : '') +
        ' data-noic>' + ic('play') + '<span>' + esc(lbl || 'Hear Pattern') + '</span></button>';
    }
    /* open ANATOMY → Practice with this exercise/style */
    function anatBtns(ids) {
      if (!ids || !ids.length || !window.VocalAnatomy || !VocalAnatomy.PRAC) return '';
      return ids.filter(id => VocalAnatomy.PRAC[id]).map(id => '<button type="button" class="lrn-yt lrn-anat" data-anat="' + id + '" data-noic>' + ic('learn') + '<span>Anatomy: ' + esc(VocalAnatomy.label(id)) + '</span></button>').join('');
    }
    function lrnRow(it, id, fb) {
      return '<div class="lrn-vrow"' + (id ? ' id="' + id + '"' : '') + '>' +
        '<div class="lrn-vtop"><b>' + esc(it.t) + '</b>' + (it.note ? '<span class="lrn-era">' + esc(it.note) + '</span>' : '') + '</div>' +
        '<div class="lrn-feel">' + esc(it.d) + '</div>' +
        (it.url || it.seq || it.demos || it.anat ? '<div class="lrn-vact">' +
          (it.seq ? demoBtn(it.seq, it.seqLbl) : '') +
          (it.demos ? it.demos.map(d => demoBtn(d.seq, d.lbl, d.dur, d.step)).join('') : '') +
          anatBtns(it.anat) +
          (it.url ? '<a class="lrn-yt" href="' + esc(it.url) + '" target="_blank" rel="noopener">' + ic('tracks') + '<span>' + esc(it.lbl || 'Watch Video') + '</span></a>' : '') +
        '</div>' : '') +
        (fb || '') +
      '</div>';
    }
    function panelListHtml(src, emptyMsg) {
      const openAll = !!q.trim();
      const panels = src.map((p, pi) => {
        const items = p.items.map((it, ii) => ({ it, ii })).filter(({ it }) => matchQ([p.title, p.sub, it.t, it.d, it.note || ''].join(' ')));
        return { p, pi, items };
      }).filter(x => x.items.length);
      if (!panels.length) return '<p class="mut">' + esc(emptyMsg) + ' "' + esc(q.trim()) + '".</p>';
      return panels.map(({ p, pi, items }) =>
        '<details class="lrn-more lrn-voc-fold" data-pi="' + pi + '"' + ((openAll || p.open) ? ' open' : '') + '>' +
          '<summary><b>' + esc(p.title) + '</b><span>' + esc(p.sub) + ' · ' + items.length + '</span></summary>' +
          '<div class="lrn-voc-list">' +
            items.map(({ it, ii }) => p.elems ? lrnRow(it, 'lrn-el-' + ii, feelBar('elem', ii)) : lrnRow(it)).join('') +
          '</div>' +
        '</details>'
      ).join('');
    }
    function vocalListHtml() { return panelListHtml(VOCAL_PANELS, 'No vocal notes match'); }
    function renderVocal() {
      return searchBar('Search vocal warmups, vibrato, belting, distortion, pattern...') + '<div class="lrn-sec" id="lrnList">' + vocalListHtml() + '</div>';
    }
    function elemListHtml() { return panelListHtml(ELEM_PANELS, 'Nothing matches'); }
    function renderElements() {
      return searchBar('Search elements, the book, mounds, beauty...') +
        '<div class="lrn-jump" role="navigation" aria-label="Jump to a section">' + ELEM_PANELS.map((p, i) => '<button type="button" class="chip" data-ejump="' + i + '" data-noic>' + (p.book ? ic('learn') : '') + '<span>' + esc(p.short || p.title) + '</span></button>').join('') + '</div>' +
        '<div class="lrn-sec" id="lrnList">' + elemListHtml() + '</div>';
    }

    /* ANATOMY has two halves: VOICE (throat & mouth) and BREATH (lungs, ribs, diaphragm) */
    let anatMode = (() => { try { return localStorage.getItem('rz_anat_mode') === 'breath' ? 'breath' : 'voice'; } catch (e) { return 'voice'; } })();
    function renderAnatomy() {
      const b = (m, t, sub) => '<button type="button" class="anat-m' + (anatMode === m ? ' on' : '') + '" data-am="' + m + '" role="tab" data-noic><b>' + t + '</b><span>' + sub + '</span></button>';
      return '<div class="anat-mode" role="tablist">' + b('voice', 'VOICE', 'throat · mouth · folds') + b('breath', 'BREATH', 'lungs · ribs · diaphragm') + '</div>' +
        '<div class="lrn-sec" id="lrnAnatomy">' + (window.VocalAnatomy ? '' : '<p class="mut">Anatomy module did not load. Reload the app.</p>') + '</div>';
    }
    function mountAnat() {
      if (anatStop) { try { anatStop(); } catch (e) { } anatStop = null; }
      const ael = box.querySelector('#lrnAnatomy'); if (!ael) return;
      box.querySelectorAll('[data-am]').forEach(x => x.classList.toggle('on', x.dataset.am === anatMode));
      if (anatMode === 'breath' && window.BreathAnatomy) anatStop = window.BreathAnatomy.mount(ael);
      else if (window.VocalAnatomy) anatStop = window.VocalAnatomy.mount(ael);
    }
    function setAnatMode(m, pat) {
      if (m === 'breath' && pat && window.BreathAnatomy) BreathAnatomy.pending = pat;
      anatMode = m === 'breath' ? 'breath' : 'voice';
      try { localStorage.setItem('rz_anat_mode', anatMode); } catch (e) { }
      if (window.trackView) trackView('/learn/anatomy/' + anatMode);
      mountAnat();
      const mb = box.querySelector('.anat-mode'); if (mb) try { mb.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { }
    }
    let anatStop = null;
    function draw() {
      const renderers = [renderNotes, renderChords, renderFunctions, renderProgressions, renderRhythm, renderGenres, renderVocal, renderElements, renderAnatomy];
      if (anatStop) { try { anatStop(); } catch (e) { } anatStop = null; }
      box.innerHTML = (soloLab ? '' :
        '<div class="lrn-tabs" id="lrn-tabs" role="tablist">' +
          LRN_ORDER.map(i => '<button type="button" class="lrn-tab' + (i === tab ? ' on' : '') + '" data-tab="' + i + '" role="tab" data-noic>' + LRN_TABS[i] + '</button>').join('') +
        '</div>') +
        instBar() +
        '<div id="lrn-body">' + (soloLab ? renderLab() : renderers[tab]()) + '</div>';
      bindEvents();
      window.AnatomyMode = null;
      if (!soloLab && tab === 8 && window.VocalAnatomy) {
        if (window.VocalAnatomy.pending) anatMode = 'voice';
        else if (window.BreathAnatomy && window.BreathAnatomy.pending) anatMode = 'breath';
        window.AnatomyMode = setAnatMode;
        mountAnat();
      }
    }

    function focusCard(cardId) {
      if (!cardId) return;
      const el = document.getElementById(cardId);
      if (!el) return;
      const det = el.closest('details'); if (det) det.open = true;
      if (el.tagName === 'DETAILS') el.open = true;
      setTimeout(() => {
        try { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { el.scrollIntoView(); }
        el.classList.add('lrn-focus');
        setTimeout(() => el.classList.remove('lrn-focus'), 1800);
      }, 60);
    }

    function refreshList() {
      const lst = box.querySelector('#lrnList'); if (!lst) return;
      stopPlay();
      if (tab === 0) lst.innerHTML = notesListHtml();
      else if (tab === 1) lst.innerHTML = chordListHtml();
      else if (tab === 3) lst.innerHTML = progListHtml();
      else if (tab === 4) lst.innerHTML = rhyListHtml();
      else if (tab === 5) lst.innerHTML = genreListHtml();
      else if (tab === 6) lst.innerHTML = vocalListHtml();
      else if (tab === 7) lst.innerHTML = elemListHtml();
    }

    function bindEvents() {
      const seg = box.querySelector('#lrn-tabs');
      if (seg) seg.addEventListener('click', e => {
        const btn = e.target.closest('[data-tab]');
        if (!btn) return;
        tab = +btn.dataset.tab;
        if (window.trackView) trackView('/learn/' + String(LRN_TABS[tab]).toLowerCase());
        q = '';
        stopPlay();
        draw();
      });
      const atog = box.querySelector('#lrnAudioTog');
      if (atog) atog.addEventListener('click', () => { showAudio = !showAudio; draw(); });
      const gtog = box.querySelector('#lrnGuideTog');
      if (gtog) gtog.addEventListener('click', () => { showGuide = !showGuide; draw(); });
      const pop = box.querySelector('.lrn-audio-pop');
      if (pop) pop.addEventListener('click', e => {
        const b = e.target.closest('[data-linst]');
        if (b) { setGlobalInst(b.dataset.linst); return; }
        const co = e.target.closest('[data-coct]');
        if (co) {
          chordOct = +co.dataset.coct;
          try { localStorage.setItem('lrn_coct', String(chordOct)); } catch (x) {}
          pop.querySelectorAll('[data-coct]').forEach(x => x.classList.toggle('on', +x.dataset.coct === chordOct));
          const ct = box.querySelector('#lrnCoctTag');
          if (ct) ct.textContent = chordOct < 0 ? 'Left Hand' : chordOct > 0 ? 'Upper' : 'Middle';
          return;
        }
        const ln = e.target.closest('[data-lnot]');
        if (ln) {
          notStyle = ln.dataset.lnot;
          try { localStorage.setItem('lrn_not', notStyle); } catch (x) {}
          draw();
        }
      });
      const ga = box.querySelector('#lrnGoAudio');
      if (ga) ga.addEventListener('click', openAudioBar);

      const body = box.querySelector('#lrn-body');
      if (!body) return;

      const sr = body.querySelector('#lrnSearch'), cl = body.querySelector('#lrnClr');
      if (sr) sr.addEventListener('input', () => { q = sr.value; if (cl) cl.hidden = !q; refreshList(); });
      if (cl) cl.addEventListener('click', () => { q = ''; if (sr) { sr.value = ''; sr.focus(); } cl.hidden = true; refreshList(); });
      const bsl = body.querySelector('#lrnBpmSl');
      if (bsl) bsl.addEventListener('input', () => setRhyBpm(bsl.value));

      const updateLabBoard = () => {
        const b = body.querySelector('#lrnLabBoard'); if (b) b.innerHTML = labBoardHtml();
        const p = body.querySelector('#lrnLabPads'); if (p) p.innerHTML = labPadGridHtml();
      };
      const updateCustBox = () => {
        const cb = body.querySelector('#lrnCustBox'); if (cb) { const tmp = document.createElement('div'); tmp.innerHTML = labCustomHtml(); cb.replaceWith(tmp.firstChild); }
      };

      body.addEventListener('input', e => {
        if (e.target && e.target.id === 'lrnLabBpm') {
          const b = Math.max(30, Math.min(240, Math.round(+e.target.value) || 55));
          labMs = Math.round(60000 / b);
        }
      });
      body.addEventListener('toggle', e => {
        const d = e.target;
        if (d.id === 'lrnCustBox') custOpen = d.open;
        else if (d.dataset && d.dataset.lgrp != null) labOpen[+d.dataset.lgrp] = d.open;
      }, true);

      body.addEventListener('change', e => {
        if (e.target.id === 'lrnGenMood') genMood = e.target.value;
        else if (e.target.id === 'lrnGenGenre') genGenre = e.target.value;
        else if (e.target.id === 'lrnGenLen') genLen = +e.target.value || 4;
      });

      body.addEventListener('click', e => {
        const ej = e.target.closest('[data-ejump]');
        if (ej) {
          const d = box.querySelector('#lrnList details[data-pi="' + ej.dataset.ejump + '"]');
          if (!d) { q = ''; draw(); return; }
          box.querySelectorAll('#lrnList details[data-pi]').forEach(x => { if (x !== d) x.open = false; });
          d.open = true;
          const dock = document.getElementById('dock'), off = dock ? dock.offsetHeight + 8 : 8;
          window.scrollTo({ top: Math.max(0, d.getBoundingClientRect().top + scrollY - off), behavior: 'smooth' });
          return;
        }
        const am = e.target.closest('[data-am]');
        if (am) { if (am.dataset.am !== anatMode) setAnatMode(am.dataset.am); return; }
        const an = e.target.closest('[data-anat]');
        if (an && window.VocalAnatomy) {
          VocalAnatomy.pending = an.dataset.anat;
          stopPlay(); q = ''; tab = 8;
          if (window.trackView) trackView('/learn/anatomy');
          draw();
          try { box.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (x) { }
          return;
        }
        if (e.target.closest('#lrnGenBtn')) {
          stopPlay();
          labPushHist();
          labSeq = generateProg(genMood, genGenre, genLen);
          labTarget = labNextEmpty();
          updateLabBoard();
          const pb = body.querySelector('#lrnLabPlay');
          if (pb) playLab(pb);
          return;
        }
        const cr = e.target.closest('[data-croot]');
        if (cr) { custRoot = +cr.dataset.croot; updateCustBox(); return; }
        const csh = e.target.closest('[data-cshape]');
        if (csh) { const sh = CUST_SHAPES[+csh.dataset.cshape]; if (sh) { custIvs = sh.ivs.slice(); updateCustBox(); } return; }
        const civ = e.target.closest('[data-civ]');
        if (civ) {
          const v = +civ.dataset.civ, ix = custIvs.indexOf(v);
          if (ix >= 0) custIvs.splice(ix, 1); else custIvs.push(v);
          updateCustBox();
          return;
        }
        if (e.target.closest('#lrnCustClr')) { custIvs = []; updateCustBox(); return; }
        if (e.target.closest('#lrnCustHear')) {
          const det = detectCustomChord(custRoot, custIvs); if (!det) return;
          stopPlay();
          const instId = curInst();
          ensureInst(instId).then(() => { if (alive) { const a = ac ? ac() : null; if (a) playVoiced(det.ivs, a.currentTime + 0.02, 1.8, 0.25, instId); } });
          return;
        }
        if (e.target.closest('#lrnCustAdd')) {
          const det = detectCustomChord(custRoot, custIvs); if (!det) return;
          customMap[det.sym] = det;
          stopPlay();
          const instId = curInst();
          ensureInst(instId).then(() => { if (alive) { const a = ac ? ac() : null; if (a) playVoiced(det.ivs, a.currentTime + 0.02, 1.5, 0.25, instId); } });
          const idx = (labTarget >= 0 && labTarget < 8 && !labSeq[labTarget]) ? labTarget : labNextEmpty();
          if (idx >= 0 && idx < 8) {
            labPushHist();
            labSeq[idx] = det.sym;
            labTarget = labNextEmpty();
            updateLabBoard();
          } else toast('Max 8 chords — tap × on any slot to remove');
          return;
        }
        const ladd = e.target.closest('[data-ladd]');
        if (ladd) {
          const sym = ladd.dataset.ladd;
          stopPlay();
          const instId = curInst();
          ensureInst(instId).then(() => {
            if (!alive) return;
            const a = ac ? ac() : null;
            if (a) playVoiced(getChordIv(sym), a.currentTime + 0.02, 1.5, 0.25, instId);
          });
          const idx = (labTarget >= 0 && labTarget < 8 && !labSeq[labTarget]) ? labTarget : labNextEmpty();
          if (idx >= 0 && idx < 8) {
            labPushHist();
            labSeq[idx] = sym;
            labTarget = labNextEmpty();
            updateLabBoard();
          } else toast('Max 8 chords — tap × on any slot to remove');
          return;
        }
        const lhear = e.target.closest('[data-lhear]');
        if (lhear) {
          const sym = labSeq[+lhear.dataset.lhear]; if (!sym) return;
          stopPlay();
          const instId = curInst();
          lhear.classList.add('active');
          ensureInst(instId).then(() => {
            if (!alive) return;
            const a = ac ? ac() : null;
            if (a) playVoiced(getChordIv(sym), a.currentTime + 0.02, 1.6, 0.25, instId);
          });
          later(() => lhear.classList.remove('active'), 1500);
          return;
        }
        const lslot = e.target.closest('[data-lslot]');
        if (lslot) { labTarget = +lslot.dataset.lslot; updateLabBoard(); return; }
        if (e.target.closest('[data-laddslot]')) {
          if (labSeq.length < 8) { labPushHist(); labTarget = labSeq.length; labSeq.push(''); updateLabBoard(); }
          return;
        }
        const lrm = e.target.closest('[data-lrm]');
        if (lrm) {
          stopPlay();
          labPushHist();
          const idx = +lrm.dataset.lrm;
          if (labSeq.length > 4) labSeq.splice(idx, 1); else labSeq[idx] = '';
          labTarget = idx;
          updateLabBoard();
          return;
        }
        const lpre = e.target.closest('[data-lpre]');
        if (lpre) { const p = LAB_PRESETS[+lpre.dataset.lpre]; if (p) { labPushHist(); labSeq = p.seq.slice(); labTarget = labNextEmpty(); updateLabBoard(); const pb = body.querySelector('#lrnLabPlay'); if (pb) playLab(pb); } return; }
        if (e.target.closest('#lrnLabPlay')) { const pb = body.querySelector('#lrnLabPlay'); if (pb.classList.contains('on')) stopPlay(); else playLab(pb); return; }
        if (e.target.closest('#lrnLabLoop')) { labLoop = !labLoop; const lb = body.querySelector('#lrnLabLoop'); if (lb) lb.classList.toggle('on', labLoop); return; }
        const lb = e.target.closest('[data-lbpm]');
        if (lb) {
          const cur = Math.max(30, Math.min(240, Math.round(60000 / labMs)));
          const nxt = Math.max(30, Math.min(240, cur + (+lb.dataset.lbpm)));
          labMs = Math.round(60000 / nxt);
          const inp = body.querySelector('#lrnLabBpm'); if (inp) inp.value = nxt;
          return;
        }
        if (e.target.closest('#lrnLabArt')) { labArt = labArt === 'legato' ? 'staccato' : 'legato'; const ab = body.querySelector('#lrnLabArt'); if (ab) { ab.textContent = labArt === 'legato' ? 'Legato' : 'Staccato'; ab.classList.toggle('on', labArt === 'legato'); } return; }
        if (e.target.closest('#lrnLabUndo')) { if (labHist.length) { stopPlay(); labSeq = labHist.pop(); labTarget = labNextEmpty(); updateLabBoard(); } return; }
        if (e.target.closest('#lrnLabClr')) { stopPlay(); labPushHist(); labSeq = []; labTarget = 0; updateLabBoard(); return; }

        const no = e.target.closest('[data-noct]');
        if (no) { noteOct = +no.dataset.noct; body.querySelectorAll('[data-noct]').forEach(b => b.classList.toggle('on', +b.dataset.noct === noteOct)); refreshList(); return; }
        const rc = e.target.closest('[data-rcat]');
        if (rc) { rhyCat = rc.dataset.rcat; stopPlay(); draw(); return; }
        const rs = e.target.closest('[data-rbpm]');
        if (rs) { setRhyBpm(+rs.dataset.rbpm); return; }
        const rd = e.target.closest('[data-rbpm-d]');
        if (rd) { setRhyBpm(rhyBpm + (+rd.dataset.rbpmD)); return; }
        const gj = e.target.closest('[data-gjump]');
        if (gj) { focusCard(gj.dataset.gjump); return; }

        const vs = e.target.closest('[data-vseq]');
        if (vs) {
          if (vs.classList.contains('on')) { stopPlay(); return; }
          const steps = vs.dataset.vseq.split(',').map(s => s.split('+').map(Number)).filter(st => st.every(n => !isNaN(n)));
          if (steps.length) playSeq(steps, vs, +vs.dataset.vdur || 0, +vs.dataset.vstep || 0);
          return;
        }
        const fd = e.target.closest('[data-fdemo]');
        if (fd) {
          if (fd.classList.contains('on')) { stopPlay(); return; }
          const [fi, di] = fd.dataset.fdemo.split(':').map(Number);
          const d = FUNS[fi] && FUNS[fi].demos && FUNS[fi].demos[di];
          if (d) playProg(d.c, fd, fd.closest('.lrn-card'));
          return;
        }

        const pb = e.target.closest('.lrn-play');
        if (pb) {
          if (pb.classList.contains('on')) { stopPlay(); return; }
          if (pb.dataset.semi != null) {
            stopPlay(); setOn(pb);
            const semi = +pb.dataset.semi, instId = curInst();
            ensureInst(instId).then(() => {
              if (!alive || !pb.classList.contains('on')) return;
              tone(semiFreq(semi), ac().currentTime + 0.03, 2.8, 0.22, instId);
            });
            playing = { stop: () => { if (typeof killVoices === 'function') killVoices(0.06); } };
            later(() => { stopPlay(); }, 2950);
          } else if (pb.dataset.chord != null) {
            const c = CHORDS[+pb.dataset.chord]; if (c) playChord(c.iv, pb);
          } else if (pb.dataset.fun != null) {
            const f = FUNS[+pb.dataset.fun]; if (f) playProg(f.demo, pb, pb.closest('.lrn-card'));
          } else if (pb.dataset.prog != null) {
            const p = PROGS[+pb.dataset.prog]; if (p) playProg(p.chords, pb, pb.closest('.lrn-card'));
          }
          return;
        }

        const rb = e.target.closest('.lrn-rhythm-play');
        if (rb) {
          if (rb.classList.contains('on')) { stopPlay(); return; }
          const r = RHYTHMS[+rb.dataset.rhy];
          if (r) playRhythm(r, rb, rb.closest('.lrn-card'));
          return;
        }

        const fb = e.target.closest('.lrn-feel-opt');
        if (fb) {
          const bar = fb.closest('.lrn-feel-bar'); if (!bar) return;
          const type = bar.dataset.ftype, idx = +bar.dataset.fidx, v = fb.dataset.fv;
          const newVal = getFeel(type, idx) === v ? '' : v;
          setFeel(type, idx, newVal);
          bar.querySelectorAll('.lrn-feel-opt').forEach(b => b.classList.toggle('on', b.dataset.fv === newVal));
        }
      });
    }

    const onSaChg = e => {
      if (!e.target) return;
      if (e.target.id === 'saSel') { const el = box.querySelector('#lrnSaLbl'); if (el) el.textContent = saLabel(); }
      if (e.target.id === 'instSel') syncInstChips();
    };
    document.addEventListener('change', onSaChg);

    if (window._learnTarget && !soloLab) {
      const jt = window._learnTarget; window._learnTarget = null;
      tab = jt.tab || 0;
      draw();
      focusCard(jt.cardId);
    } else {
      draw();
    }

    return () => {
      alive = false;
      if (window.AnatomyMode === setAnatMode) window.AnatomyMode = null;
      if (anatStop) { try { anatStop(); } catch (e) { } anatStop = null; }
      document.removeEventListener('change', onSaChg);
      timers.forEach(clearTimeout);
      stopPlay();
    };
  }
  TOOLS.learn = box => mountLearn(box, false);
  TOOLS.chordlab = box => mountLearn(box, true);
  if (typeof ICONS !== 'undefined') ICONS.chordlab = '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M8 4v10M12 4v10M16 4v10M3 14h18"/>';
  if (typeof TABS !== 'undefined' && typeof PAGES !== 'undefined') {
    const lIdx = TABS.findIndex(t => t.id === 'learn');
    const nIdx = TABS.findIndex(t => t.id === 'notes');
    const insAt = lIdx >= 0 ? lIdx + 1 : (nIdx >= 0 ? nIdx : TABS.length);
    TABS.splice(insAt, 0, { id: 'chordlab', label: 'CHORD LAB' });
    PAGES.chordlab = el => {
      el.innerHTML = '<div class="box"><div id="clabBox"></div></div>';
      return TOOLS.chordlab(document.getElementById('clabBox'));
    };
  }
})();
