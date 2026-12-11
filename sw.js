// Notenpult: App-Dateien und PDF-Anzeige offline vorhalten. ChurchTools-Anfragen gehen immer ins Netz.
const C='notenpult-v4';
const SHELL=['./','index.html','app.js','manifest.webmanifest','icon-180.png','icon-512.png','vendor/pdf.min.js','vendor/pdf.worker.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;
  // Nur eigene App-Dateien. Anfragen an ChurchTools (mit Token) werden nie zwischengespeichert.
  if(u.origin!==location.origin) return;
  // Netz zuerst (damit Updates ankommen), sonst Cache
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok){const cp=r.clone(); caches.open(C).then(c=>c.put(e.request,cp));} return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
