/* Mode hors ligne : les fichiers de l'app sont gardés en cache.
   On sert le cache tout de suite puis on le met à jour en arrière-plan : une nouvelle version
   publiée arrive à l'ouverture suivante. Changer VERSION force un nouveau cache complet. */
const VERSION='v1';
const CACHE='optifi-'+VERSION;
const FILES=['./','index.html','css/styles.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png','icons/icon-32.png',
 'js/01-base.js','js/02-donnees.js','js/03-calculs.js','js/04-demarches.js','js/05-dom.js','js/06-stockage.js','js/07-accueil.js',
 'js/08-projection.js','js/09-moyen-terme.js','js/10-courbe.js','js/11-actions-conseils.js','js/12-reglages.js','js/13-app.js','js/14-verrou.js',
 'vendor/firebase/firebase-app-compat.js','vendor/firebase/firebase-auth-compat.js','vendor/firebase/firebase-firestore-compat.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('optifi-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url),same=url.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
 if(!same&&!font)return;
 if(same&&url.pathname.includes('/__/'))return; /* pages de connexion Firebase : jamais de cache */
 e.respondWith(caches.open(CACHE).then(async c=>{
  const hit=await c.match(req,{ignoreSearch:same});
  const net=fetch(req).then(r=>{if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}).catch(()=>null);
  if(hit){e.waitUntil(net);return hit}
  const r=await net;if(r)return r;
  if(req.mode==='navigate'){const idx=await c.match('index.html');if(idx)return idx}
  return Response.error();
 }));
});
