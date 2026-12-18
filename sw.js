// Foyer Mazouz : fonctionne aussi sans réseau (l'appli s'ouvre, la liste de courses reste utilisable)
const C="foyer-mazouz-v6";
const CORE=["./","index.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js"];
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all(CORE.map(u=>c.add(u).catch(()=>{})))))});
self.addEventListener("activate",e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=="GET"||u.hostname.endsWith("supabase.co"))return;           // les données passent toujours en direct
  const page=r.mode==="navigate"||u.pathname.endsWith(".html")||u.pathname.endsWith("/");
  if(page){ // réseau d'abord (pour avoir les mises à jour), sinon la copie
    e.respondWith(fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res}).catch(()=>caches.match(r).then(x=>x||caches.match("index.html"))));
  }else{    // icônes, bibliothèque, polices : la copie d'abord
    e.respondWith(caches.match(r).then(x=>x||fetch(r).then(res=>{if(res.ok||res.type==="opaque"){const cp=res.clone();caches.open(C).then(c=>c.put(r,cp))}return res})));
  }
});
self.addEventListener("push",function(e){var d={};try{d=e.data.json()}catch(_){}e.waitUntil(self.registration.showNotification(d.title||"Foyer Mazouz",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png",vibrate:d.urgent?[300,150,300,150,300]:[200],requireInteraction:!!d.urgent,tag:d.urgent?"rappel-"+Date.now():undefined}))});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(function(l){return l.length?l[0].focus():clients.openWindow("./")}))});
