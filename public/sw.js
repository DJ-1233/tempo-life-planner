const CACHE="tempo-assets-1";
const assets=["/mountains.webp","/geist.woff2","/tempo-192.png","/tempo-512.png"];
self.addEventListener("install",event=>event.waitUntil(self.skipWaiting()));
self.addEventListener("activate",event=>event.waitUntil(self.clients.claim()));
self.addEventListener("fetch",event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=="GET"||url.origin!==self.location.origin||!assets.includes(url.pathname)) return;
  event.respondWith(caches.open(CACHE).then(async cache=>{
    const hit=await cache.match(event.request);
    if(hit) return hit;
    const response=await fetch(event.request);
    if(response.ok&&!response.redirected&&/^(image|font)\//.test(response.headers.get("content-type")||"")) await cache.put(event.request,response.clone());
    return response;
  }));
});
