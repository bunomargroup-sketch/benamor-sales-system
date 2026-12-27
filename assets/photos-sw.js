/* Service worker لتطبيق صور المنتجات.
   HTML/manifest: الشبكة أولاً (أحدث نسخة عند الاتصال، والكاش احتياط عند الانقطاع).
   الشعار: الكاش أولاً. بيانات/تخزين Supabase: لا تُخزَّن إطلاقاً (تمرّ مباشرة للشبكة). */
const CACHE='benamor-photos-v1';
const SHELL=['photos.html','photos.webmanifest','logo-benamor.jpeg'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL).catch(()=>{})).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;                 /* لا تمسّ POST/PATCH/الرفع */
  if(u.hostname.indexOf('supabase.co')>=0) return;     /* بيانات وصور حيّة: شبكة مباشرة */
  const isShell = e.request.mode==='navigate' || u.pathname.endsWith('photos.html') || u.pathname.endsWith('.webmanifest');
  if(isShell){
    e.respondWith(fetch(e.request).then(resp=>{ try{ const cp=resp.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); }catch(_e){} return resp; })
      .catch(()=>caches.match(e.request).then(r=>r||caches.match('photos.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
