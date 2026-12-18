const version='orta-avrupa-2027-v5';
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const c=await caches.open(version);
 await c.addAll(['index.html','tour.css','tour.js','guide.js','extras.js','wc.json','leaflet.js','leaflet.css'].map(f=>new Request(f,{cache:'reload'})));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('orta-avrupa-2027-')&&k!==version)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(!url.href.startsWith(self.registration.scope)||event.request.method!=='GET')return;
 event.respondWith((async()=>{
  const c=await caches.open(version);
  return await c.match(event.request.mode==='navigate'?'index.html':event.request,{ignoreSearch:true})||fetch(event.request);
 })());
});
