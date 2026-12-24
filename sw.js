/* LearningSpace: alle Dateien einer Fassung zusammen speichern, danach ohne Internet. Erzeugt von tools/lernraum-web.py */
const FASSUNG='learningspace-4d04d386d620',DATEIEN=["index.html", "manifest.webmanifest", "symbol-180.png", "symbol-192.png", "schrift.js", "touch.js", "stoffe.js", "babylon.js", "sterne4d.js", "raum.js", "cockpit.js", "offizierin.js", "sitz.js", "crew.js", "planeten.js", "gegner.js", "himmel.js", "flug.js", "system.js", "planetnah.js", "welt.js", "offizierin2.js", "sternbilder.js", "sternenraum.js", "exoplaneten.js", "sonnensystem.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(FASSUNG).then(c=>c.addAll(DATEIEN.map(d=>new Request(d,{cache:'reload'})))).then(()=>self.skipWaiting())));
/* nur eigene alte Fassungen löschen, die Adresse github.io teilen sich mehrere Seiten */
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(K=>Promise.all(K.filter(k=>k.startsWith('learningspace-')&&k!==FASSUNG).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(self.registration.scope))return;
 e.respondWith(caches.open(FASSUNG).then(c=>c.match(e.request.mode==='navigate'?'index.html':e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)))});
