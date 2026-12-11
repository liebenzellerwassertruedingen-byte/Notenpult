{
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- Speicher (IndexedDB mit Ersatz im Arbeitsspeicher) ---------- */
const mem=new Map(); let dbp=null;
function db(){ if(dbp) return dbp; dbp=new Promise(res=>{ try{ const r=indexedDB.open('notenpult',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>res(r.result); r.onerror=()=>res(null);}catch(e){res(null)} }); return dbp; }
async function get(k){ const d=await db(); if(!d) return mem.get(k); return new Promise(res=>{ try{const q=d.transaction('kv').objectStore('kv').get(k); q.onsuccess=()=>res(q.result); q.onerror=()=>res(mem.get(k));}catch(e){res(mem.get(k))} }); }
async function put(k,v){ mem.set(k,v); const d=await db(); if(!d) return; return new Promise(res=>{ try{const t=d.transaction('kv','readwrite'); t.objectStore('kv').put(v,k); t.oncomplete=()=>res(); t.onerror=()=>res();}catch(e){res()} }); }
const ls={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

/* ---------- Dialog ---------- */
function ask(text,btns=[['OK',true]]){ return new Promise(res=>{ $('#mText').textContent=text; $('#mBtns').innerHTML=''; btns.forEach(([l,v,cls])=>{const b=document.createElement('button'); b.textContent=l; if(cls) b.className=cls; b.onclick=()=>{$('#modal').classList.add('hide');res(v)}; $('#mBtns').append(b)}); $('#modal').classList.remove('hide'); }); }

/* ---------- Bildschirme ---------- */
function show(id){ ['home','ct','pult'].forEach(s=>$('#'+s).classList.toggle('hide',s!==id)); if(id==='home') renderRecent(); }
$$('[data-home]').forEach(b=>b.onclick=()=>show('home'));

/* ---------- Demo-Lieder (gemeinfreie Texte) ---------- */
const DEMO=[
{id:'d1',title:'Großer Gott, wir loben dich',sub:'Tonart G · 3/4',cho:`{title: Großer Gott, wir loben dich}
{subtitle: Text: Ignaz Franz, 1771 · Melodie: Wien, um 1776}
{key: G}
{start_of_verse: Strophe 1}
[G]Großer Gott, wir [D]loben [G]dich;
[G]Herr, wir [C]preisen [G]dei[D]ne [G]Stärke.
[G]Vor dir neigt die [D]Erde [G]sich
[G]und be[C]wundert [G]dei[D]ne [G]Werke.
[D]Wie du warst vor [G]aller [D]Zeit,
[G]so bleibst [C]du in [G]E[D]wig[G]keit.
{end_of_verse}
{start_of_verse: Strophe 2}
[G]Alles, was dich [D]preisen [G]kann,
[G]Cheru[C]bim und [G]Se[D]ra[G]phinen,
[G]stimmen dir ein [D]Loblied [G]an;
[G]alle [C]Engel, [G]die dir [D]die[G]nen,
[D]rufen dir stets [G]ohne [D]Ruh
[G]„Heilig, [C]heilig, [G]hei[D]lig“ [G]zu.
{end_of_verse}`},
{id:'d2',title:'Lobe den Herren',sub:'Tonart F',cho:`{title: Lobe den Herren}
{subtitle: Text: Joachim Neander, 1680}
{key: F}
{comment: Intro 2 Takte, dann gemeinsam}
{start_of_verse: Strophe 1}
[F]Lobe den Herren, den [C]mächtigen [F]König der [C]Ehren;
[F]meine ge[Dm]liebete [Gm]Seele, das [C]ist mein Be[F]gehren.
[F]Kommet zu[C]hauf,
[Dm]Psalter und [Am]Harfe, wacht [Bb]auf,
[F]lasset den [Bb]Lobgesang [C]hö[F]ren.
{end_of_verse}
{start_of_chorus: Zwischenspiel}
[F] [Bb] [F] [C]  (2x)
{end_of_chorus}
{start_of_verse: Strophe 2}
[F]Lobe den Herren, der [C]alles so [F]herrlich re[C]gieret,
[F]der dich auf [Dm]Adelers [Gm]Fittichen [C]sicher ge[F]führet,
[F]der dich er[C]hält,
[Dm]wie es dir [Am]selber ge[Bb]fällt;
[F]hast du nicht [Bb]dieses ver[C]spü[F]ret?
{end_of_verse}`},
{id:'d3',title:'Amazing Grace',sub:'Key D · 3/4',cho:`{title: Amazing Grace}
{subtitle: John Newton, 1779}
{key: D}
{start_of_verse: Verse 1}
A[D]mazing grace, how [G]sweet the [D]sound
that saved a wretch like [A]me.
I [D]once was lost, but [G]now am [D]found,
was [Bm]blind, but [A]now I [D]see.
{end_of_verse}
{start_of_verse: Verse 2}
'Twas [D]grace that taught my [G]heart to [D]fear,
and grace my fears re[A]lieved;
how [D]precious did that [G]grace ap[D]pear
the [Bm]hour I [A]first be[D]lieved.
{end_of_verse}
{comment: Schluss: letzte Zeile wiederholen, ritardando}`}];

/* ---------- ChordPro ---------- */
function choHtml(src){
  const out=[]; let title='',meta=[],sec=null,body=[];
  const open=(cls,lbl)=>{ sec={cls,lbl,lines:[]}; };
  const close=()=>{ if(sec){ body.push(`<div class="sec ${sec.cls}">${sec.lbl?`<div class="lbl">${esc(sec.lbl)}</div>`:''}${sec.lines.join('')}</div>`); sec=null; } };
  const line=html=>{ if(!sec) open('',''); sec.lines.push(html); };
  for(const raw of src.replace(/\r/g,'').split('\n')){
    const l=raw.replace(/\s+$/,'');
    const d=l.match(/^\{\s*([a-z_]+)\s*(?::\s*(.*?))?\s*\}$/i);
    if(d){ const k=d[1].toLowerCase(), v=d[2]||'';
      if(k==='title'||k==='t') title=v;
      else if(['subtitle','st','artist','composer','key','tempo','time','capo','copyright','ccli'].includes(k)) meta.push((k==='key'?'Tonart ':k==='tempo'?'Tempo ':k==='capo'?'Capo ':k==='time'?'Takt ':'')+v);
      else if(/^(soc|start_of_chorus)$/.test(k)){ close(); open('chorus',v||'Refrain'); }
      else if(/^(sov|start_of_verse|sob|start_of_bridge|start_of_part)$/.test(k)){ close(); open('',v||(k.includes('b')&&k!=='start_of_verse'?'Bridge':'')); }
      else if(/^(eoc|end_of_chorus|eov|end_of_verse|eob|end_of_bridge|end_of_part)$/.test(k)) close();
      else if(/^(c|comment|ci|comment_italic|cb|comment_box|chorus)$/.test(k)) line(`<div class="ln"><span class="cm">${esc(v||'Refrain')}</span></div>`);
      continue; }
    if(l.startsWith('#')) continue;
    if(!l.trim()){ close(); continue; }
    if(!l.includes('[')){ line(`<div class="ln">${esc(l)}</div>`); continue; }
    const parts=l.split(/(\[[^\]]*\])/); let html='',ch='';
    parts.forEach((p,k)=>{ if(/^\[.*\]$/.test(p)){ if(ch) html+=`<span class="seg"><span class="ch">${esc(ch)}</span> </span>`; ch=p.slice(1,-1); }
      else if(p||ch){ const mid=/\S$/.test(p)&&/^\S/.test(parts.slice(k+1).find(x=>x&&!/^\[/.test(x))||''); html+=`<span class="seg${mid?' mid':''}"><span class="ch">${esc(ch)}&nbsp;</span><span class="ly">${esc(p)||'&nbsp;'}</span></span>`; ch=''; } });
    if(ch) html+=`<span class="seg"><span class="ch">${esc(ch)}</span> </span>`;
    line(`<div class="ln">${html}</div>`);
  }
  close();
  return `<h3>${esc(title)}</h3>${meta.length?`<div class="meta">${esc(meta.join(' · '))}</div>`:''}<div class="body">${body.join('')}</div>`;
}

/* ---------- PDF (pdf.js nur bei Bedarf laden) ---------- */
let pdfLib=null;
function loadPdfJs(){ if(pdfLib) return pdfLib; pdfLib=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src='vendor/pdf.min.js';
  s.onload=()=>{ const L=window['pdfjs-dist/build/pdf']; L.GlobalWorkerOptions.workerSrc='vendor/pdf.worker.min.js'; res(L); };
  s.onerror=()=>{pdfLib=null;rej(new Error('PDF-Anzeige konnte nicht geladen werden (keine Internetverbindung?).'))}; document.head.append(s); }); return pdfLib; }

/* ---------- ChurchTools ---------- */
/* Login-Token: nur verschlüsselt gespeichert (AES-GCM). Der Schlüssel ist ein nicht exportierbarer
   WebCrypto-Schlüssel in IndexedDB: Er kann nicht ausgelesen, nur auf diesem Gerät in dieser App benutzt werden.
   Der Token steht nie in einer Adresse (URL), nie im localStorage und wird nur an die eingetragene ChurchTools-Adresse geschickt. */
let TOKEN='';
const ct={ get base(){return (ls.get('ct.url','')||'').replace(/\/+$/,'')}, get token(){return TOKEN} };
async function secKey(){ let k=await get('sec:key'); if(!k){ k=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']); await put('sec:key',k); } return k; }
async function setToken(t){ TOKEN=t||''; if(!TOKEN){ await put('sec:token',null); return; }
  try{ const iv=crypto.getRandomValues(new Uint8Array(12)); const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},await secKey(),new TextEncoder().encode(TOKEN)); await put('sec:token',{iv,data}); }catch(e){ /* ohne Verschlüsselung nichts speichern: Token gilt nur bis zum Schließen */ } }
async function loadToken(){ try{ const old=localStorage.getItem('ct.token'); if(old){ localStorage.removeItem('ct.token'); const t=JSON.parse(old); if(t) await setToken(t); return; } }catch(e){}
  try{ const r=await get('sec:token'); if(r&&r.data){ TOKEN=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv},await secKey(),r.data)); } }catch(e){ TOKEN=''; } }
function normUrl(u){ u=(u||'').trim(); if(!u) return ''; if(!/^[a-z]+:\/\//i.test(u)) u='https://'+u; try{ const x=new URL(u); if(x.protocol!=='https:'&&!/^(localhost|127\.0\.0\.1)$/.test(x.hostname)) return ''; return x.origin; }catch(e){ return ''; } }
function corsHelp(){ return `ChurchTools ist erreichbar, erlaubt dieser App aber noch keinen Zugriff.\n\nEin ChurchTools-Admin muss einmalig unter Systemeinstellungen → Integrationen → Cross-Origin Resource Sharing diese Adresse eintragen:\n${location.origin}\n\nDanach funktioniert die Anmeldung mit dem Login-Token.`; }
async function ctFetch(path,{method='GET',body,auth=true,cred=false}={}){
  if(!ct.base) throw new Error('Keine ChurchTools-Adresse eingetragen.');
  const h={Accept:'application/json'}; if(body) h['Content-Type']='application/json'; if(auth&&ct.token) h.Authorization='Login '+ct.token;
  let r; try{ r=await fetch(ct.base+'/api'+path,{method,headers:h,body:body?JSON.stringify(body):undefined,credentials:cred?'include':'omit',referrerPolicy:'no-referrer',cache:'no-store'}); }
  catch(e){ let reach=false; try{ await fetch(ct.base+'/api/info',{mode:'no-cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer'}); reach=true; }catch(e2){}
    throw new Error(reach?corsHelp():`Die Adresse ${ct.base} ist nicht erreichbar.\n\nBitte prüfe, ob die Adresse stimmt (so wie in der Adresszeile, wenn du ChurchTools im Browser öffnest, z. B. https://eure-gemeinde.church.tools) und ob das iPad Internet hat.`); }
  let j=null; try{ j=await r.json(); }catch(e){}
  if(!r.ok){ const m=j&&(j.message||j.translatedMessage||(j.errors&&j.errors[0]&&j.errors[0].message)); const e=new Error((r.status===401||r.status===403?'Keine Berechtigung oder nicht angemeldet. ':'Fehler '+r.status+'. ')+(m||'')); e.status=r.status; throw e; }
  return j;
}
function ctMsg(t,err){ $('#ctMsg').innerHTML=t?`<div class="msg ${err?'err':''}">${esc(t)}</div>`:''; }
async function ctLogin(){
  const url=normUrl($('#ctUrl').value); if(!url) return ctMsg('Bitte die Adresse eurer ChurchTools-Seite eintragen (muss mit https:// beginnen).',true);
  ls.set('ct.url',url); ctMsg('Anmelden …');
  try{
    const r=await ctFetch('/login',{method:'POST',auth:false,cred:true,body:{username:$('#ctUser').value.trim(),password:$('#ctPass').value,rememberMe:false}});
    const pid=r&&r.data&&r.data.personId; if(!pid) throw new Error('Anmeldung fehlgeschlagen.');
    let tok=null; try{ const t=await ctFetch('/persons/'+pid+'/logintoken',{auth:false,cred:true}); tok=t&&t.data; }catch(e){}
    $('#ctPass').value='';
    if(!tok) return ctMsg('Die Anmeldung hat geklappt, aber das iPad hat die Sitzung nicht behalten (Safari blockiert Cookies fremder Seiten).\nBitte stattdessen mit Login-Token verbinden (unten aufklappen).',true);
    await setToken(tok); ctMsg(''); ctOpen();
  }catch(e){ $('#ctPass').value=''; ctMsg(e.message,true); }
}
async function ctTokenConnect(){ const url=normUrl($('#ctUrl').value); if(!url) return ctMsg('Bitte die Adresse eurer ChurchTools-Seite eintragen (muss mit https:// beginnen).',true); const t=$('#ctToken').value.trim(); if(!t) return ctMsg('Bitte Token eintragen.',true); ls.set('ct.url',url); $('#ctToken').value=''; await setToken(t); ctOpen(); }
let evFrom=0;
function ymd(d){ return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'); }
async function ctOpen(){
  show('ct'); ctMsg(''); $('#ctUrl').value=ct.base;
  if(!ct.base||!ct.token){ $('#ctSetup').classList.remove('hide'); $('#ctEvents').classList.add('hide'); return; }
  $('#ctSetup').classList.add('hide'); $('#ctEvents').classList.remove('hide'); $('#ctWho').textContent='Verbinde mit '+ct.base+' …';
  try{ const w=await ctFetch('/whoami'); const p=w.data||{}; $('#ctWho').textContent=`Angemeldet als ${[p.firstName,p.lastName].filter(Boolean).join(' ')||'Benutzer'} bei ${ct.base.replace(/^https?:\/\//,'')}`; }
  catch(e){ $('#ctWho').textContent=''; ctMsg(e.message,true); if(e.status===401){ await setToken(''); $('#ctSetup').classList.remove('hide'); $('#ctEvents').classList.add('hide'); } return; }
  loadEvents();
}
async function loadEvents(){
  const a=new Date(); a.setDate(a.getDate()-3+evFrom*28); const b=new Date(a); b.setDate(b.getDate()+31);
  $('#evList').innerHTML='<p class="hint">Lade Termine …</p>';
  try{ const r=await ctFetch(`/events?from=${ymd(a)}&to=${ymd(b)}`); const ev=(r.data||[]).sort((x,y)=>String(x.startDate).localeCompare(String(y.startDate)));
    $('#evList').innerHTML=ev.length?ev.map(e=>{ const d=new Date(e.startDate); return `<button class="row" data-ev="${esc(e.id)}"><span class="when">${esc(d.toLocaleDateString('de-DE',{weekday:'short',day:'2-digit',month:'2-digit'}))}<br><small>${esc(d.toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'}))}</small></span><span class="t"><b>${esc(e.name||e.title||'Termin')}</b><small>${esc((e.calendar&&(e.calendar.title||e.calendar.name))||'')}</small></span><span>›</span></button>`; }).join(''):`<p class="hint">Keine Termine zwischen ${a.toLocaleDateString('de-DE')} und ${b.toLocaleDateString('de-DE')}.</p>`;
    $$('#evList [data-ev]').forEach(b=>b.onclick=()=>loadAgenda(b.dataset.ev, b.querySelector('b').textContent, b.querySelector('.when').textContent));
  }catch(e){ $('#evList').innerHTML=''; ctMsg(e.message,true); }
}
const fileKind=n=>{ n=(n||'').toLowerCase(); if(/\.pdf(\?|$)/.test(n)) return 'pdf'; if(/\.(png|jpe?g|gif|webp)(\?|$)/.test(n)) return 'img'; if(/\.(cho|chopro|chordpro|crd|pro|txt)(\?|$)/.test(n)) return 'cho'; return 'other'; };
const rank={pdf:0,cho:1,img:2,other:9};
async function loadAgenda(id,name,when){
  ctMsg('Lade Ablauf …');
  try{
    let ag; try{ ag=await ctFetch(`/events/${id}/agenda`); }catch(e){ if(e.status===404) return ctMsg('Für diesen Termin gibt es noch keinen Ablauf.',true); throw e; }
    const items=((ag.data&&ag.data.items)||[]).filter(i=>i.song&&i.song.songId).sort((a,b)=>(a.position??0)-(b.position??0));
    if(!items.length) return ctMsg('Im Ablauf sind keine Lieder eingetragen.',true);
    const songs=[];
    for(const [n,it] of items.entries()){
      ctMsg(`Lade Lied ${n+1} von ${items.length} …`);
      const s=it.song; let arr=null;
      try{ const sr=await ctFetch(`/songs/${s.songId}?include[]=arrangements`); const as=(sr.data&&sr.data.arrangements)||[]; arr=as.find(a=>String(a.id)===String(s.arrangementId))||as.find(a=>a.isDefault)||as[0]; }catch(e){}
      const files=((arr&&arr.files)||[]).map(f=>({name:f.name||f.filename||'Datei',url:f.fileUrl||f.url,kind:fileKind(f.name||f.fileUrl)})).filter(f=>f.url&&f.kind!=='other').sort((a,b)=>rank[a.kind]-rank[b.kind]);
      songs.push({ink:`ct:${s.songId}:${arr?arr.id:s.arrangementId||''}`,title:s.title||it.title||'Lied',sub:[arr&&arr.name||s.arrangement,(arr&&arr.key)||s.key?'Tonart '+((arr&&arr.key)||s.key):'',(arr&&arr.tempo)||s.bpm?((arr&&arr.tempo)||s.bpm)+' bpm':''].filter(Boolean).join(' · '),files,sel:0});
    }
    const set={id:'ct:'+id,title:name,when,src:'ct',songs,saved:Date.now()};
    ctMsg('Speichere Noten fürs Offline-Spielen …');
    let miss=0; for(const s of songs) for(const f of s.files.slice(0,1)) { try{ await fileBlob(f); }catch(e){ miss++; } }
    await saveSet(set); ctMsg(miss?`${miss} Datei(en) konnten nicht geladen werden. Sie werden beim Öffnen erneut versucht.`:'');
    openSet(set);
  }catch(e){ ctMsg(e.message,true); }
}
async function fileBlob(f){
  if(f.blobKey){ const b=await get(f.blobKey); if(b) return b; throw new Error('Datei fehlt auf diesem Gerät.'); }
  const key='file:'+f.url; const c=await get(key); if(c) return c;
  const url=new URL(f.url,ct.base||location.href).href; let r;
  const same=new URL(url).origin===ct.base; if(new URL(url).protocol!=='https:'&&!same) throw new Error('Unsichere Datei-Adresse wird nicht geladen.');
  try{ r=await fetch(url,{headers:same&&ct.token?{Authorization:'Login '+ct.token}:{},credentials:'omit',referrerPolicy:'no-referrer'}); }
  catch(e){ throw new Error('Datei konnte nicht geladen werden (Verbindung blockiert).'); }
  if(!r.ok) throw new Error('Datei konnte nicht geladen werden ('+r.status+').');
  const b=await r.blob(); await put(key,b); return b;
}

/* ---------- Abläufe speichern ---------- */
async function saveSet(s){ await put('set:'+s.id,s); const ids=ls.get('sets',[]).filter(x=>x!==s.id); ids.unshift(s.id); ls.set('sets',ids.slice(0,12)); }
async function renderRecent(){
  const ids=ls.get('sets',[]); const sets=(await Promise.all(ids.map(i=>get('set:'+i)))).filter(Boolean);
  $('#recentEmpty').classList.toggle('hide',sets.length>0);
  $('#recent').innerHTML=sets.map(s=>`<button class="row" data-set="${esc(s.id)}"><span class="when">${esc(s.when||'')}</span><span class="t"><b>${esc(s.title)}</b><small>${s.songs.length} Lieder · ${s.src==='ct'?'ChurchTools':s.src==='demo'?'Beispiel':'Eigene Dateien'}</small></span><span>›</span></button>`).join('');
  $$('#recent [data-set]').forEach(b=>b.onclick=async()=>openSet(await get('set:'+b.dataset.set)));
  $('#ctState').textContent=ct.token?'Verbunden mit '+ct.base.replace(/^https?:\/\//,''):'Gottesdienst wählen und Lieder laden';
}

/* ---------- Pult ---------- */
const P={set:null,si:0,pi:0,cache:new Map(),draw:false,tool:'pen',color:'#e0262b',pen:false,hist:[]};
async function openSet(set){ if(!set) return; P.set=set; P.cache.clear(); const pos=ls.get('pos:'+set.id,{si:0,pi:0}); P.si=Math.min(pos.si,set.songs.length-1); P.pi=pos.pi; show('pult'); fillDrawer(); await render(); }
const song=()=>P.set.songs[P.si];
async function loadSong(i){
  if(P.cache.has(i)) return P.cache.get(i);
  const s=P.set.songs[i]; const p=(async()=>{
    if(s.cho) return {kind:'cho',n:1,html:choHtml(s.cho)};
    const f=s.files[s.sel||0]; if(!f) return {kind:'none',n:1};
    const b=await fileBlob(f);
    if(f.kind==='pdf'){ const L=await loadPdfJs(); const doc=await L.getDocument({data:new Uint8Array(await b.arrayBuffer()),isEvalSupported:false,enableXfa:false}).promise; return {kind:'pdf',n:doc.numPages,doc}; }
    if(f.kind==='img') return {kind:'img',n:1,url:URL.createObjectURL(b)};
    return {kind:'cho',n:1,html:choHtml(await b.text())};
  })().catch(e=>({kind:'err',n:1,msg:e.message}));
  P.cache.set(i,p); return p;
}
let renderNo=0;
async function render(){
  finishEdit(); const my=++renderNo; const s=song(); const L=await loadSong(P.si); if(my!==renderNo) return;
  P.pi=Math.max(0,Math.min(P.pi,L.n-1)); ls.set('pos:'+P.set.id,{si:P.si,pi:P.pi});
  $('#iTitle').textContent=s.title; $('#iPos').textContent=`Lied ${P.si+1}/${P.set.songs.length}`+(L.n>1?` · Seite ${P.pi+1}/${L.n}`:'')+(s.sub?' · '+s.sub:'');
  const st=$('#stage'), W=st.clientWidth, H=st.clientHeight, pad=6;
  let ar=W/H, pg=null;
  if(L.kind==='pdf'){ pg=await L.doc.getPage(P.pi+1); const v=pg.getViewport({scale:1}); ar=v.width/v.height; }
  if(L.kind==='img'){ ar=await new Promise(r=>{const im=new Image(); im.onload=()=>r(im.naturalWidth/im.naturalHeight); im.onerror=()=>r(W/H); im.src=L.url;}); }
  let w=W-2*pad, h=w/ar; if(h>H-2*pad){ h=H-2*pad; w=h*ar; }
  const el=document.createElement('div'); el.className='page'; Object.assign(el.style,{width:w+'px',height:h+'px',left:(W-w)/2+'px',top:(H-h)/2+'px'});
  if(L.kind==='pdf'){ const c=document.createElement('canvas'), dpr=Math.min(window.devicePixelRatio||1,3), v=pg.getViewport({scale:w/pg.getViewport({scale:1}).width*dpr}); c.width=v.width; c.height=v.height; el.append(c); await pg.render({canvasContext:c.getContext('2d'),viewport:v}).promise; }
  else if(L.kind==='img'){ const im=document.createElement('img'); im.src=L.url; el.append(im); }
  else if(L.kind==='cho'){ const d=document.createElement('div'); d.className='chord'; d.innerHTML=L.html; el.append(d); }
  else { const d=document.createElement('div'); d.className='chord'; d.innerHTML=`<h3>${esc(s.title)}</h3><div class="meta">${esc(s.sub||'')}</div><div class="body"><p>${L.kind==='err'?esc(L.msg):'Für dieses Lied ist keine Noten-Datei (PDF, Bild oder ChordPro) hinterlegt.'}</p><p>Notizen kannst du trotzdem machen.</p></div>`; el.append(d); }
  const ink=document.createElement('canvas'); ink.className='ink'; const live=document.createElement('canvas'); live.className='live'; const txt=document.createElement('div'); txt.className='txt'; el.append(ink,live,txt);
  if(my!==renderNo) return;
  $$('#stage .page').forEach(x=>x.remove()); st.prepend(el);
  if(L.kind==='cho'||L.kind==='none'||L.kind==='err'){ fitText(el.querySelector('.chord'),w>h*1.15); el.querySelectorAll('.seg.mid').forEach(x=>x.classList.toggle('hy',x.firstChild.offsetWidth>x.lastChild.offsetWidth+4)); }
  sizeInk(); await drawInk();
  const last=P.pi===L.n-1, nx=P.set.songs[P.si+1];
  $('#next').classList.toggle('hide',!last); $('#next').textContent=nx?'Weiter: '+nx.title:'Ende des Ablaufs';
  $$('.sg').forEach((b,i)=>b.classList.toggle('cur',i===P.si));
  if(P.set.songs[P.si+1]) loadSong(P.si+1);
}
function fitText(d,wide){ const b=d.querySelector('.body'); const lns=[...d.querySelectorAll('.ln')];
  const tryFit=(cols,nowrap,minF)=>{ b.style.columnCount=cols; lns.forEach(l=>l.style.whiteSpace=nowrap?'pre':'pre-wrap'); let f=Math.min(34,d.clientWidth/16);
    const ok=()=>{ d.style.fontSize=f+'px'; if(d.scrollHeight>d.clientHeight+1) return false; if(!nowrap) return true; const cw=(b.clientWidth-(cols-1)*parseFloat(getComputedStyle(b).columnGap||0))/cols; return lns.every(l=>l.scrollWidth<=cw+1); };
    while(!ok()&&f>minF) f-=1; return ok()?f:0; };
  const f1=tryFit(1,true,14), f2=wide?tryFit(2,true,14):0;
  if(f1||f2){ tryFit(f2>f1+1?2:1,true,Math.max(f1,f2)); return; }
  tryFit(wide?2:1,false,9); }

/* Blättern */
async function go(dir){
  const L=await loadSong(P.si);
  if(dir>0){ if(P.pi<L.n-1) P.pi++; else if(P.si<P.set.songs.length-1){ P.si++; P.pi=0; } else return flash(dir,true); }
  else { if(P.pi>0) P.pi--; else if(P.si>0){ P.si--; P.pi=(await loadSong(P.si)).n-1; } else return flash(dir,true); }
  flash(dir); render();
}
function flash(dir,end){ const f=$('#flash'); f.style.left=dir>0?'auto':'14px'; f.style.right=dir>0?'14px':'auto'; f.style.background=end?'#ff4d4d55':'#ff7a1a55'; f.style.opacity=1; clearTimeout(f._t); f._t=setTimeout(()=>f.style.opacity=0,220); }
function jump(i){ P.si=i; P.pi=0; closeDrawer(); render(); }

/* Notizen: Striche (Stift, Marker) und Textfelder, gespeichert pro Lied/Datei/Seite */
const inkKey=()=>{ const s=song(); const f=s.files&&s.files[s.sel||0]; return 'ink:'+s.ink+'|'+(f?f.name:'')+'|'+P.pi; };
let strokes=[], curKey='', R=null, editing=null;
const L$=()=>({ink:$('#stage .ink'),live:$('#stage .live'),txt:$('#stage .txt')});
function sizeInk(){ const dpr=window.devicePixelRatio||1; for(const c of [L$().ink,L$().live]) if(c){ c.width=c.clientWidth*dpr; c.height=c.clientHeight*dpr; } }
async function drawInk(){ curKey=inkKey(); strokes=(await get(curKey))||[]; paint(); }
function drawStroke(g,s,W,H){ g.save(); g.lineCap='round'; g.lineJoin='round'; g.strokeStyle=s.c; g.lineWidth=s.w*W; if(s.t==='hl'){ g.globalAlpha=.35; g.globalCompositeOperation='multiply'; g.lineCap='butt'; }
  const p=s.p; g.beginPath(); g.moveTo(p[0][0]*W,p[0][1]*H); if(p.length===1) g.lineTo(p[0][0]*W+.1,p[0][1]*H);
  for(let i=1;i<p.length-1;i++){ const mx=(p[i][0]+p[i+1][0])/2*W, my=(p[i][1]+p[i+1][1])/2*H; g.quadraticCurveTo(p[i][0]*W,p[i][1]*H,mx,my); }
  if(p.length>1) g.lineTo(p[p.length-1][0]*W,p[p.length-1][1]*H); g.stroke(); g.restore(); }
function paint(){ const c=L$().ink; if(!c) return; const g=c.getContext('2d'); g.clearRect(0,0,c.width,c.height); for(const s of strokes) if(s.t!=='text') drawStroke(g,s,c.width,c.height); renderTexts(); }
/* Beim Schreiben wird nur der aktuelle Strich auf einer eigenen Ebene neu gezeichnet: bleibt schnell, egal wie viele Notizen schon da sind */
let liveReq=0;
function paintLive(s){ if(liveReq) return; liveReq=requestAnimationFrame(()=>{ liveReq=0; const c=L$().live; if(!c) return; const g=c.getContext('2d'); g.clearRect(0,0,c.width,c.height); if(s&&s.p) drawStroke(g,s,c.width,c.height); }); }
function commitLive(s){ cancelAnimationFrame(liveReq); liveReq=0; const c=L$().live, m=L$().ink; if(c) c.getContext('2d').clearRect(0,0,c.width,c.height); if(m) drawStroke(m.getContext('2d'),s,m.width,m.height); }
function renderTexts(){ const t=L$().txt; if(!t) return; t.querySelectorAll('.tn:not(.edit)').forEach(x=>x.remove()); const pw=t.clientWidth;
  strokes.forEach((s,i)=>{ if(s.t!=='text'||s===(editing&&editing.orig)) return; const d=document.createElement('div'); d.className='tn'; d.dataset.i=i; d.textContent=s.s;
    Object.assign(d.style,{left:s.x*100+'%',top:s.y*100+'%',fontSize:s.z*pw+'px',color:s.c}); t.append(d); }); }
function saveInk(){ put(curKey,strokes); }
function pushHist(){ P.hist.push({k:curKey,s:strokes.slice()}); if(P.hist.length>60) P.hist.shift(); }
async function undo(){ finishEdit(); const h=P.hist.pop(); if(!h) return; if(h.k===curKey){ strokes=h.s; paint(); } await put(h.k,h.s); }
function updMode(){ st.classList.toggle('textmode',P.draw&&P.tool==='text'); }
function setDraw(on){ if(!on) finishEdit(); P.draw=on; $('#bPen').classList.toggle('on',on); $('#tools').classList.toggle('hide',!on); updMode(); }
/* Textfelder */
function editText(orig,x,y){ finishEdit(); const t=L$().txt; if(!t) return; const s=orig||{t:'text',x,y,s:'',c:P.color,z:.026};
  const d=document.createElement('div'); d.className='tn edit'; d.contentEditable='plaintext-only'; if(d.contentEditable!=='plaintext-only') d.contentEditable='true';
  d.textContent=s.s; Object.assign(d.style,{left:s.x*100+'%',top:s.y*100+'%',fontSize:s.z*t.clientWidth+'px',color:s.c});
  d.setAttribute('aria-label','Notiztext'); d.spellcheck=false; t.append(d); editing={orig,s,el:d,key:curKey}; renderTexts(); d.focus();
  try{ const r=document.createRange(); r.selectNodeContents(d); r.collapse(false); const sel=getSelection(); sel.removeAllRanges(); sel.addRange(r); }catch(e){}
  d.addEventListener('blur',()=>setTimeout(finishEdit,0)); }
function finishEdit(){ if(!editing) return; const E=editing; editing=null; const txt=E.el.innerText.replace(/\n+$/,'').trim(); E.el.remove();
  if(E.key!==curKey) return;
  if((E.orig?E.orig.s:'')!==txt){ pushHist(); const i=E.orig?strokes.indexOf(E.orig):-1;
    if(!txt){ if(i>=0) strokes.splice(i,1); } else { const n={...E.s,s:txt}; if(i>=0) strokes[i]=n; else strokes.push(n); } saveInk(); }
  renderTexts(); }

/* Eingabe auf der Bühne */
const st=$('#stage'); let g=null;
function rel(e){ return [(e.clientX-R.left)/R.width,(e.clientY-R.top)/R.height]; }
/* Safari wartet sonst nach jedem Absetzen kurz, ob ein Doppeltipp/Zoom kommt: das blockiert das Weiterschreiben */
const noTouchDefault=e=>{ if(e.target.closest('#tools,.edit')) return; e.preventDefault(); };
st.addEventListener('touchstart',noTouchDefault,{passive:false}); st.addEventListener('touchmove',noTouchDefault,{passive:false});
st.addEventListener('pointerdown',e=>{
  if(e.target.closest('#tools')) return;
  if(e.target.closest('.edit')) return;
  if(e.pointerType==='pen') P.pen=true;
  if(editing){ finishEdit(); g={dead:true,id:e.pointerId}; return; }
  const c=L$().ink; R=c&&c.getBoundingClientRect();
  const inside=R&&e.clientX>=R.left&&e.clientX<=R.right&&e.clientY>=R.top&&e.clientY<=R.bottom;
  const canDraw=e.pointerType==='pen'||(P.draw&&!P.pen);
  const tool=P.draw?P.tool:'pen';
  try{ st.setPointerCapture(e.pointerId); }catch(x){}
  if(canDraw&&inside){ const q=rel(e);
    if(tool==='text'){ const tn=e.target.closest('.tn'); g=tn?{tx:strokes[+tn.dataset.i],el:tn,x:e.clientX,y:e.clientY,id:e.pointerId}:{tnew:q,id:e.pointerId}; return; }
    pushHist();
    if(tool==='er'){ g={er:true,id:e.pointerId}; erase(q,e); }
    else { const s={t:tool,c:tool==='hl'?'#ffd400':P.color,w:tool==='hl'?.022:(e.pointerType==='pen'?.0028:.004),p:[q]}; strokes.push(s); g={s,id:e.pointerId}; paintLive(s); }
    return; }
  if(e.pointerType==='touch'&&g&&!g.s&&!g.er&&g.id!==e.pointerId) { g.multi=true; return; }
  g={x:e.clientX,y:e.clientY,t:Date.now(),id:e.pointerId};
});
function erase(q,e){ const n=strokes.length; const hit=e&&[...document.querySelectorAll('#stage .tn:not(.edit)')].find(x=>{ const r=x.getBoundingClientRect(); return e.clientX>=r.left-6&&e.clientX<=r.right+6&&e.clientY>=r.top-6&&e.clientY<=r.bottom+6; });
  const hs=hit?strokes[+hit.dataset.i]:null;
  strokes=strokes.filter(s=>s!==hs&&!(s.p&&s.p.some(p=>Math.hypot(p[0]-q[0],p[1]-q[1])<.02))); if(strokes.length!==n) paint(); }
st.addEventListener('pointermove',e=>{ if(!g||g.id!==e.pointerId) return;
  if(g.s){ const evs=e.getCoalescedEvents?e.getCoalescedEvents():[e]; for(const ev of (evs.length?evs:[e])) g.s.p.push(rel(ev).map(v=>Math.round(v*10000)/10000)); paintLive(g.s); }
  else if(g.er) erase(rel(e),e);
  else if(g.tx){ const dx=(e.clientX-g.x)/R.width, dy=(e.clientY-g.y)/R.height; if(Math.hypot(e.clientX-g.x,e.clientY-g.y)>6) g.moved=true;
    if(g.moved){ g.el.style.left=(g.tx.x+dx)*100+'%'; g.el.style.top=(g.tx.y+dy)*100+'%'; g.nx=g.tx.x+dx; g.ny=g.tx.y+dy; } } });
function up(e){ if(!g||g.id!==e.pointerId) return; const G=g; g=null;
  if(G.dead) return;
  if(G.s){ commitLive(G.s); saveInk(); return; }
  if(G.er){ saveInk(); return; }
  if(G.tx){ if(G.moved){ pushHist(); const i=strokes.indexOf(G.tx); strokes[i]={...G.tx,x:Math.max(0,Math.min(.97,G.nx)),y:Math.max(0,Math.min(.97,G.ny))}; saveInk(); renderTexts(); } else editText(G.tx); return; }
  if(G.tnew){ editText(null,G.tnew[0],G.tnew[1]); return; }
  if(G.multi) return;
  const dx=e.clientX-G.x, dy=e.clientY-G.y, dt=Date.now()-G.t;
  if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.3) return go(dx<0?1:-1);
  if(Math.abs(dy)>60&&Math.abs(dy)>Math.abs(dx)*1.3) return go(dy<0?1:-1);
  if(Math.hypot(dx,dy)<14&&dt<600){ const r=st.getBoundingClientRect(), x=(e.clientX-r.left)/r.width;
    if(x<.34) go(-1); else if(x>.66) go(1); else $('#pult').classList.toggle('full'); }
}
st.addEventListener('pointerup',up); st.addEventListener('pointercancel',e=>{ if(g&&g.id===e.pointerId){ if(g.s){ commitLive(g.s); saveInk(); } else if(g.er) saveInk(); g=null; } });
document.addEventListener('gesturestart',e=>e.preventDefault());

/* Tastatur und Bluetooth-Fußpedal (senden Pfeil- oder Bild-Tasten) */
document.addEventListener('keydown',e=>{
  if($('#pult').classList.contains('hide')||e.target.matches('input,select,textarea')||e.target.isContentEditable) return;
  const k=e.key;
  if(['ArrowRight','ArrowDown','PageDown',' ','Enter'].includes(k)){ e.preventDefault(); go(1); }
  else if(['ArrowLeft','ArrowUp','PageUp','Backspace'].includes(k)){ e.preventDefault(); go(-1); }
  else if(k==='Escape'){ setDraw(false); closeDrawer(); }
});

/* Leiste, Werkzeuge, Schublade */
$('#bHome').onclick=()=>{ setDraw(false); show('home'); };
$('#bPen').onclick=()=>setDraw(!P.draw);
$('#tDone').onclick=()=>setDraw(false);
$('#bFull').onclick=()=>$('#pult').classList.toggle('full');
$$('#tools [data-tool]').forEach(b=>b.onclick=()=>{ finishEdit(); P.tool=b.dataset.tool; $$('#tools [data-tool]').forEach(x=>x.classList.toggle('on',x===b)); updMode(); });
$$('#tools [data-c]').forEach(b=>b.onclick=()=>{ P.color=b.dataset.c; if(editing){ editing.s={...editing.s,c:P.color}; editing.el.style.color=P.color; editing.el.focus(); } if(P.tool==='hl'||P.tool==='er'){P.tool='pen'; $$('#tools [data-tool]').forEach(x=>x.classList.toggle('on',x.dataset.tool==='pen')); updMode();} $$('#tools [data-c]').forEach(x=>x.classList.toggle('on',x===b)); });
$('#tUndo').onclick=undo;
$('#tClear').onclick=async()=>{ finishEdit(); if(!strokes.length) return; if(await ask('Alle Notizen auf dieser Seite löschen?',[['Abbrechen',false],['Löschen',true,'pri']])){ pushHist(); strokes=[]; paint(); saveInk(); } };
function openDrawer(){ $('#drawer').classList.add('open'); $('#scrim').classList.remove('hide'); }
function closeDrawer(){ $('#drawer').classList.remove('open'); $('#scrim').classList.add('hide'); }
$('#bList').onclick=openDrawer; $('#dClose').onclick=closeDrawer; $('#scrim').onclick=closeDrawer;
function fillDrawer(){ const s=P.set; $('#dTitle').textContent=s.title; $('#dSub').textContent=(s.when?s.when+' · ':'')+s.songs.length+' Lieder';
  $('#dReload').classList.toggle('hide',s.src!=='ct');
  $('#dlist').innerHTML=s.songs.map((x,i)=>`<div class="sg" data-i="${i}" role="button" tabindex="0"><span class="n">${i+1}</span><span style="flex:1"><b>${esc(x.title)}</b><small>${esc(x.sub||'')}${!x.cho&&!(x.files||[]).length?' · keine Noten-Datei':''}</small>${(x.files||[]).length>1?`<select data-f="${i}" aria-label="Datei wählen">${x.files.map((f,j)=>`<option value="${j}" ${j===(x.sel||0)?'selected':''}>${esc(f.name)}</option>`).join('')}</select>`:''}</span></div>`).join('');
  $$('#dlist .sg').forEach(b=>b.onclick=e=>{ if(e.target.closest('select')) return; jump(+b.dataset.i); });
  $$('#dlist select').forEach(sel=>sel.onchange=async()=>{ const i=+sel.dataset.f; s.songs[i].sel=+sel.value; P.cache.delete(i); await saveSet(s); if(i===P.si) render(); });
}
$('#dReload').onclick=async()=>{ closeDrawer(); const id=P.set.id.slice(3); for(const s of P.set.songs) for(const f of s.files||[]) await put('file:'+f.url,undefined); show('ct'); loadAgenda(id,P.set.title,P.set.when); };
let rt; addEventListener('resize',()=>{ clearTimeout(rt); rt=setTimeout(()=>{ if(!$('#pult').classList.contains('hide')) render(); },150); });

/* Start-Buttons */
$('#goDemo').onclick=async()=>{ const set={id:'demo',title:'Beispiel-Gottesdienst',when:'Demo',src:'demo',songs:DEMO.map(d=>({ink:'demo:'+d.id,title:d.title,sub:d.sub,cho:d.cho,files:[]})),saved:Date.now()}; await saveSet(set); openSet(set); };
let framed=false; try{ framed=window.top!==window.self; }catch(e){ framed=true; }
$('#goCt').onclick=()=>framed?ask('In dieser Vorschau kann die App nicht mit ChurchTools sprechen (aus Sicherheitsgründen gesperrt).\n\nProbier hier den Beispiel-Ablauf oder eigene PDFs aus. Sobald die App unter einer eigenen Adresse läuft, funktioniert ChurchTools.'):ctOpen();
$('#ctLogin').onclick=ctLogin; $('#ctTokenBtn').onclick=ctTokenConnect;
$('#ctPass').addEventListener('keydown',e=>{ if(e.key==='Enter') ctLogin(); });
$('#ctPrev').onclick=()=>{ evFrom--; loadEvents(); }; $('#ctNext').onclick=()=>{ evFrom++; loadEvents(); };
$('#ctLogout').onclick=async()=>{ await setToken(''); ctOpen(); };
$('#goLocal').onclick=()=>$('#fileIn').click();
$('#fileIn').onchange=async e=>{ const fs=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,'de',{numeric:true})); if(!fs.length) return; const id='local:'+Date.now(); const songs=[];
  for(const f of fs){ const k='blob:'+id+':'+f.name; await put(k,f); const kind=fileKind(f.name)!=='other'?fileKind(f.name):(f.type==='application/pdf'?'pdf':f.type.startsWith('image/')?'img':'cho');
    songs.push({ink:'local:'+f.name,title:f.name.replace(/\.[^.]+$/,'').replace(/^\d+[\s._-]+/,''),sub:'',files:[{name:f.name,kind,blobKey:k}],sel:0}); }
  const d=new Date(); const set={id,title:'Eigene Dateien',when:d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit'}),src:'local',songs,saved:Date.now()}; await saveSet(set); e.target.value=''; openSet(set); };

try{ if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{}); }catch(e){}
loadToken().then(renderRecent);
}
