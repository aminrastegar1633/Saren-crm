const C='saren-v11',F=['./','index.html','style.css','app.js','manifest.webmanifest','icon-192.png','icon-512.png','logo.png','font.ttf'];
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'}))))));
self.addEventListener('fetch',e=>e.request.method==='GET'&&e.request.url.startsWith(self.location.origin)&&e.respondWith(fetch(e.request).catch(()=>caches.match(e.request,{ignoreSearch:true}))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n!==C).map(n=>caches.delete(n))))));
