const CACHE='SilkRunner-v9';
const FILES=['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('SilkRunner-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  e.respondWith(netFetch(e.request).then(res=>{const copy=res.clone();caches.open(CACHE).then(c=>c.put(e.request,copy));return res;})
    .catch(()=>caches.match(e.request).then(hit=>hit||caches.match('./index.html'))));
});
function netFetch(req){
  const url=new URL(req.url);
  if(url.origin!==location.origin)return fetch(req);
  url.searchParams.set('v',Date.now());
  return fetch(url,{cache:'no-store'});
}
