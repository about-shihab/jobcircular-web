const CACHE='jobcircular-v4';
const BASE='https://fearyourcreatorndonotwasteothersright.blogspot.com';
const ASSETS=['./','index.html','manifest.json','icons/icon-192.png','icons/badge-72.png'];

self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));self.skipWaiting()});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==CACHE&&x!=='state').map(x=>caches.delete(x)))));
  self.clients.claim();
});
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||!r.url.startsWith(self.location.origin))return;
  e.respondWith(fetch(r).then(res=>{const c=res.clone();caches.open(CACHE).then(x=>x.put(r,c));return res}).catch(()=>caches.match(r)));
});

/* Background check (Chrome periodic background sync, installed PWA) */
async function getState(){const c=await caches.open('state');const r=await c.match('last');return r?+(await r.text()):0}
async function setState(v){const c=await caches.open('state');await c.put('last',new Response(String(v)))}
async function check(){
  try{
    const d=await (await fetch(BASE+'/feeds/posts/default?alt=json&max-results=10')).json();
    const ps=(d.feed.entry||[]).map(e=>({t:e.title.$t,u:(e.link.find(l=>l.rel==='alternate')||{}).href,p:Date.parse(e.published.$t)}));
    const last=await getState(),newest=Math.max(0,...ps.map(p=>p.p));
    if(last)for(const p of ps.filter(p=>p.p>last).slice(0,3))
      await self.registration.showNotification(p.t,{body:'নতুন বিজ্ঞপ্তি',icon:'icons/icon-192.png',badge:'icons/badge-72.png',data:{url:p.u},tag:p.u});
    if(newest>last)await setState(newest);
  }catch{}
}
self.addEventListener('periodicsync',e=>{if(e.tag==='check-circulars')e.waitUntil(check())});

/* Optional: standard Web Push payloads */
self.addEventListener('push',e=>{
  let p={};try{p=e.data?e.data.json():{}}catch{}
  const n=p.notification||{},d=p.data||{};
  e.waitUntil(self.registration.showNotification(n.title||d.title||'জব সার্কুলার বিডি',{body:n.body||d.body||'নতুন বিজ্ঞপ্তি',icon:'icons/icon-192.png',badge:'icons/badge-72.png',data:{url:d.url||'./'}}));
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{
    const w=ws[0];
    if(w){w.focus();w.postMessage({type:'OPEN',url});return}
    return clients.openWindow('./?u='+encodeURIComponent(url));
  }));
});
