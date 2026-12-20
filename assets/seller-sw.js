/* Service worker لتطبيق البيع السريع — قشرة قابلة للتثبيت وفتح دون اتصال.
   لا يُخزّن استجابات Supabase (بيانات حيّة)؛ يخزّن ملفات القشرة فقط. */
const CACHE='benamor-seller-v1';
const SHELL=['seller.html','seller.webmanifest','logo-benamor.jpeg'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET') return;                 /* لا تمسّ طلبات POST/الـRPC */
  if(u.hostname.indexOf('supabase.co')>=0) return;     /* بيانات حيّة: مرورٌ مباشر للشبكة */
  e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(resp=>{
    try{ if(resp.ok && (u.pathname.endsWith('seller.html')||u.pathname.endsWith('.webmanifest')||u.pathname.endsWith('.jpeg'))){ const cp=resp.clone(); caches.open(CACHE).then(c=>c.put(e.request,cp)); } }catch(_e){}
    return resp;
  }).catch(()=>caches.match('seller.html'))));
});
