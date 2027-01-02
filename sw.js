// v46: network-first so home-screen bookmark never sticks on old version.
const C='family-one-v46';
const CORE=['.','index.html','styles.css?v=46','app.js?v=46','manifest.webmanifest','icon-180.png','icon-192.png','icon-512.png','version.json'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;
 const u=new URL(e.request.url);
 if(u.origin!==location.origin)return;
 const netFirst=e.request.mode==='navigate'||e.request.destination==='document'
  ||/\/(index\.html|app\.js|styles\.css|version\.json|sw\.js)$/.test(u.pathname);
 if(netFirst){e.respondWith(fetch(e.request,{cache:'no-store'}).then(r=>{
   if(r&&r.ok){const c=r.clone();caches.open(C).then(x=>x.put(e.request,c))}return r})
  .catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));return}
 e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(res=>{
   if(res&&res.ok){const c=res.clone();caches.open(C).then(x=>x.put(e.request,c))}return res})))});
