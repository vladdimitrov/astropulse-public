// Explicit opt-in; cache only the generic fallback and its style. No personal data.
const CACHE='astropulse-offline-v1';
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(['/offline.html','/style.css'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('astropulse-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{const r=event.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==self.location.origin)return;
 if(r.mode==='navigate')event.respondWith(fetch(r).catch(()=>caches.match('/offline.html')));
 else if(u.pathname==='/style.css')event.respondWith(fetch(r).catch(()=>caches.match('/style.css')));
});
