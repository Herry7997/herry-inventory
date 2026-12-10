const CACHE_NAME = 'petronas-shop-herry-v1';
const APP_SHELL = ['./','./index.html','./manifest.webmanifest','./icons/icon-192.png','./icons/icon-512.png','./icons/apple-touch-icon.png'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE_NAME);
  await cache.addAll(APP_SHELL);
  self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)));
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req=event.request;
  if(req.method!=='GET') return;
  const url=new URL(req.url);
  // Never cache Supabase authentication, database, RPC, or user data.
  if(url.hostname.endsWith('.supabase.co') || /\/(rest|auth|functions)\/v1\//.test(url.pathname)) return;
  // Cache the Supabase JS library after a successful online load only.
  if(url.hostname==='cdn.jsdelivr.net' && url.pathname.includes('/supabase-js/')) {
    event.respondWith((async()=>{
      const c=await caches.open(CACHE_NAME), hit=await c.match(req);
      if(hit) return hit;
      try { const r=await fetch(req); if(r.ok || r.type==='opaque') c.put(req,r.clone()); return r; }
      catch(e){ return new Response('Required library is unavailable offline.',{status:503}); }
    })()); return;
  }
  if(url.origin===self.location.origin) event.respondWith((async()=>{
    try { const r=await fetch(req); if(r.ok) (await caches.open(CACHE_NAME)).put(req,r.clone()); return r; }
    catch(e){ return (await caches.match(req)) || (req.mode==='navigate' ? caches.match('./index.html') : Response.error()); }
  })());
});
