// Notenpult: App-Dateien und PDF-Anzeige offline vorhalten. ChurchTools-Anfragen gehen immer ins Netz.
const C='notenpult-v1';
const SHELL=['./','index.html','manifest.webmanifest','icon-180.png','icon-512.png',
 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>Promise.all(SHELL.map(u=>c.add(u).catch(()=>{})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))));self.clients.claim();});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;
  const own=u.origin===location.origin, lib=u.host==='cdnjs.cloudflare.com'||u.host.endsWith('fonts.googleapis.com')||u.host.endsWith('fonts.gstatic.com');
  if(!own&&!lib) return;
  // Netz zuerst (damit Updates ankommen), sonst Cache
  e.respondWith(fetch(e.request).then(r=>{ if(r.ok||r.type==='opaque'){const cp=r.clone(); caches.open(C).then(c=>c.put(e.request,cp));} return r; }).catch(()=>caches.match(e.request,{ignoreSearch:own})));
});
