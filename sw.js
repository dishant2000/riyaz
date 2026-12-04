const V='riyaz-v86';
const FILES=['./','index.html','style.css','core.js','icons.js','info.js','notes.js','midi.js','localfile.js','look.js','fx.js','sfx.js','tour.js','audiosettings.js','lang.js','side.js','knobs.js','tipflow.js','notesheet.js','daysheet.js','config.js','audio.js','tabla.js','ui.js','tools.js','alankar.js','ear.js','song.js','guide.js','tracks.js','sync.js','icon.svg','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png','manifest.webmanifest'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{caches.open(V).then(c=>c.addAll(['samples/tanpura.js','samples/tabla.js'])).catch(()=>{});e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// network first (updates aaye to turant mile), offline me cache
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{const c=r.clone();caches.open(V).then(x=>x.put(e.request,c));return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
