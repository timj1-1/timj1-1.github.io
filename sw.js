/* Mode hors ligne. Réseau d'abord : quand il y a internet, on prend toujours la dernière version publiée
   (et on la garde en cache) ; sans internet, on sert la copie en cache. */
const VERSION='v12';
const CACHE='optifi-'+VERSION;
const FILES=['./','index.html','css/styles.css','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/icon-180.png','icons/icon-32.png',
 'js/01-base.js','js/02-donnees.js','js/03-calculs.js','js/04-demarches.js','js/05-dom.js','js/06-stockage.js','js/07-accueil.js',
 'js/08-projection.js','js/09-moyen-terme.js','js/10-courbe.js','js/11-actions-conseils.js','js/12-reglages.js','js/13-app.js','js/14-verrou.js',
 'vendor/firebase/firebase-app-compat.js','vendor/firebase/firebase-auth-compat.js','vendor/firebase/firebase-firestore-compat.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>(k.startsWith('optifi-')||k.startsWith('epargne-'))&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
const timeout=(p,ms)=>Promise.race([p,new Promise((_,rej)=>setTimeout(()=>rej(new Error('timeout')),ms))]);
self.addEventListener('fetch',e=>{
 const req=e.request;if(req.method!=='GET')return;
 const url=new URL(req.url),same=url.origin===location.origin,font=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
 if(!same&&!font)return;
 if(same&&url.pathname.includes('/__/'))return; /* pages de connexion Firebase : jamais de cache */
 if(font){e.respondWith(caches.open(CACHE).then(async c=>{const hit=await c.match(req);if(hit)return hit;const r=await fetch(req);if(r&&(r.ok||r.type==='opaque'))c.put(req,r.clone());return r}));return}
 e.respondWith(caches.open(CACHE).then(async c=>{
  try{
   const r=await timeout(fetch(req.url,{cache:'no-cache',credentials:'same-origin'}),5000);
   if(r&&r.ok){c.put(url.origin+url.pathname,r.clone());return r}
   throw new Error('http '+r.status);
  }catch(err){
   const hit=await c.match(url.origin+url.pathname)||await c.match(req,{ignoreSearch:true});
   if(hit)return hit;
   if(req.mode==='navigate'){const idx=await c.match('index.html')||await c.match('./');if(idx)return idx}
   return Response.error();
  }
 }));
});
