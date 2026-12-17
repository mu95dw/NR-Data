/* NR Data service worker: network first, cache fallback (works offline after first visit) */
const CACHE='nrdata-cache-v1';
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.add(new Request('./',{cache:'reload'}))).catch(()=>{}));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  e.respondWith((async()=>{
    try{
      const res=await fetch(req,{cache:'no-store'});
      if(res&&res.ok){const c=await caches.open(CACHE);c.put(req.mode==='navigate'?'./':req,res.clone()).catch(()=>{});}
      return res;
    }catch(err){
      const c=await caches.open(CACHE);
      const hit=await c.match(req,{ignoreSearch:true})||(req.mode==='navigate'?await c.match('./'):null);
      if(hit)return hit;
      throw err;
    }
  })());
});
