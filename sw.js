const cacheName='sisyphus-wheel-'+new URL(self.registration.scope).pathname+'-v5';
const assets=['./','./index.html','./style.css','./app.js','./manifest.webmanifest','./wheel-icon.svg','./icon-192.png','./icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const prefix=cacheName.slice(0,-2);
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET'||!event.request.url.startsWith(self.registration.scope))return;
  event.respondWith((async()=>{const c=await caches.open(cacheName);return await c.match(event.request,{ignoreSearch:true})||(event.request.mode==='navigate'?await c.match('./index.html'):null)||fetch(event.request);})());
});
