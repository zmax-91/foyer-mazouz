self.addEventListener("fetch",function(){});
self.addEventListener("push",function(e){var d={};try{d=e.data.json()}catch(_){}e.waitUntil(self.registration.showNotification(d.title||"Foyer Mazouz",{body:d.body||"",icon:"icon-192.png",badge:"icon-192.png"}))});
self.addEventListener("notificationclick",function(e){e.notification.close();e.waitUntil(clients.matchAll({type:"window"}).then(function(l){return l.length?l[0].focus():clients.openWindow("./")}))});
