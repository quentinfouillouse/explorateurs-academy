const CACHE='ea-v74411-1';const SHELL=['./','./index.html','./academy.css?v=74411','./academy.js?v=74411','./data-management.js?v=74411','./missions.js?v=74411','./universal-sheets.js?v=74411','./profiles.js?v=74411','./badges.js?v=74411','./qr-login.js?v=74411','./data.js?v=74411','./grid.js?v=74411','./scanner.js?v=74411','./manifest.webmanifest','./pwa.js?v=74411','./icon-192.png','./icon-512.png'];const LIBS=["https://docs.opencv.org/4.10.0/opencv.js", "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js", "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const target=await caches.open(CACHE);
 for(const k of await caches.keys()){
  if(!/^ea-v(?:61|62|70|71|72|721|722|723|724|725|740|741|7411|742|743|7440|74401|7441|74411)-/.test(k)||k===CACHE)continue;
  // Preserve already downloaded scanner libraries; never copy obsolete app shell files.
  try{
   const previous=await caches.open(k);
   for(const request of await previous.keys()){
    const u=new URL(request.url);
    if(LIBS.includes(request.url)||(u.origin==='https://docs.opencv.org'&&u.pathname.endsWith('.wasm'))){
     if(!await target.match(request)){const cached=await previous.match(request);if(cached)await target.put(request,cached);}
    }
   }
   await caches.delete(k);
  }catch(err){console.warn('Ancien cache conservé :',err);}
 }
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);if(u.origin!==self.location.origin&&!LIBS.includes(r.url)&&!(u.origin==='https://docs.opencv.org'&&u.pathname.endsWith('.wasm')))return;e.respondWith((async()=>{const c=await caches.open(CACHE);const hit=await c.match(r);if(hit&&u.origin!==self.location.origin)return hit;try{const res=await fetch(r);if(res.ok||res.type==='opaque')await c.put(r,res.clone());return res}catch(err){if(hit)return hit;if(r.mode==='navigate'){const page=await c.match('./index.html');if(page)return page}throw err}})())});
self.addEventListener('message',e=>{if(e.data!=='prepare')return;const port=e.ports[0];e.waitUntil((async()=>{const c=await caches.open(CACHE);const results=await Promise.all(LIBS.map(async url=>{try{const r=await fetch(url,{mode:'cors'});if(!r.ok)throw Error('HTTP '+r.status);await c.put(url,r);return true}catch(err){return false}}));port.postMessage(results)})())});