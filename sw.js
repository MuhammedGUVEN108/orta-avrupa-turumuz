'use strict';
const prefix='orta-avrupa-2027-';
const version=prefix+'v6';
const files=['index.html','tour.css','tour.js','guide.js','extras.js','wc.json','leaflet.js','leaflet.css'];
const root=self.registration.scope;
const asset=path=>new URL(path,root).href;
const fetchNew=async path=>{
 const abort=new AbortController();
 const timer=setTimeout(()=>abort.abort(),9000);
 try{
  const url=new URL(asset(path));
  url.searchParams.set('release',version);
  const response=await fetch(url,{cache:'no-store',signal:abort.signal});
  if(!response.ok||response.redirected)throw Error('Asset unavailable');
  return response;
 }finally{clearTimeout(timer)}
};
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version);
 await Promise.all(files.map(async path=>cache.put(asset(path),await fetchNew(path))));
 await self.skipWaiting();
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const previous=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==version);
 // Versions 1–5 did not listen for controllerchange.
 const legacy=previous.some(k=>/^orta-avrupa-2027-v[1-5]$/.test(k))
  ?await self.clients.matchAll({type:'window',includeUncontrolled:true}):[];
 await self.clients.claim();
 await Promise.all(previous.map(k=>caches.delete(k)));
 // The navigation needs this worker to finish activation first.
 legacy.forEach(client=>{
  const url=new URL(client.url);
  if(![root,asset('index.html')].includes(url.origin+url.pathname))return;
  url.searchParams.delete('v');
  client.navigate(url.href).catch(()=>{});
 });
})()));
self.addEventListener('fetch',event=>{
 const url=new URL(event.request.url);
 if(!url.href.startsWith(root)||event.request.method!=='GET')return;
 const path=url.pathname.slice(new URL(root).pathname.length)||'index.html';
 if(!files.includes(path))return;
 const key=asset(path);
 const cache=caches.open(version);
 // Refresh online, keeping the last usable response for offline or slow connections.
 const fresh=fetchNew(path);
 event.waitUntil(fresh.then(async response=>(await cache).put(key,response.clone())).catch(()=>{}));
 event.respondWith((async()=>{
  const stored=await (await cache).match(key);
  if(!stored)return fresh;
  return Promise.race([fresh.catch(()=>stored),new Promise(resolve=>setTimeout(()=>resolve(stored),2200))]);
 })());
});
