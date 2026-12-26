// Foyer Mazouz : fonctionne aussi sans réseau (l'appli s'ouvre, la liste de courses reste utilisable)
const C="foyer-mazouz-v14";
const CORE=["./","index.html","ecriture.woff2","manifest.webmanifest","icon-192.png","icon-512.png","badge-96.png","apple-touch-icon.png",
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
self.addEventListener("push",function(e){
  var d={};try{d=e.data.json()}catch(_){}
  var t=d.title||"Foyer Mazouz",b=d.body||"",u=!!d.urgent;
  e.waitUntil(Promise.all([
    self.registration.showNotification(t,{body:b,icon:"icon-192.png",badge:"badge-96.png",silent:false,timestamp:Date.now(),
      vibrate:u?[400,150,400,150,400]:[250,120,250],requireInteraction:u,tag:"fm-"+Date.now(),renotify:true}),
    // appli ouverte : elle joue un petit son et affiche une fenêtre si c'est important
    self.clients.matchAll({type:"window",includeUncontrolled:true}).then(function(l){l.forEach(function(c){c.postMessage({type:"push",title:t,body:b,urgent:u})})})
  ]));
});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(function(l){return l.length?l[0].focus():clients.openWindow("./")}))});
