/* Persistance : base data/users/<id>, localStorage, synchro */
'use strict';
/* ---------- persistance ---------- */
const LS='suivi-budget-v1';
let col=null;
function setStatus(s){
 const el=$('status');el.dataset.s=s;
 el.textContent={db:'Synchronisé',out:'Non connecté',local:'Enregistré sur cet appareil',err:"Erreur d'enregistrement",slow:'Connexion lente',load:'Chargement'}[s]||'';
}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify({cfg:S.cfg,bal:S.bal,todo:S.todo,free:S.free}))}catch(e){}}
function loadLocal(){
 try{
  const o=JSON.parse(localStorage.getItem(LS)||'null');if(!o)return;
  S.cfg=mergeCfg(o.cfg);S.bal=cleanBal(o.bal);
  S.todo=o.todo&&typeof o.todo==='object'?o.todo:{};S.free=o.free&&typeof o.free==='object'?o.free:{};
 }catch(e){}
}
const chains={},pending={};
/* Tant qu'une écriture locale n'est pas confirmée (plus un court délai), la synchro ne doit pas la remplacer
   par une ancienne version : sinon une case décochée ou un scénario désactivé reviendrait tout seul. */
const hold=id=>{pending[id]=(pending[id]||0)+1};
const release=id=>setTimeout(()=>{pending[id]=Math.max(0,(pending[id]||0)-1)},1500);
/* Firestore refuse certaines formes de données (listes dans des listes, valeurs vides) :
   dans le compte Google, les réglages sont donc enregistrés en texte JSON (cfgJson). */
const cfgDoc=()=>fbAuth?{cfgJson:JSON.stringify(S.cfg),updated:Date.now()}:{cfg:clone(S.cfg),updated:Date.now()};
let writeErrShown=false;
function put(id,obj){
 if(!col||fbAuth)saveLocal();
 if(!col)return;
 hold(id);
 chains[id]=(chains[id]||Promise.resolve()).then(()=>col.doc(id).set(obj)).then(()=>{setStatus('db');writeErrShown=false},e=>{setStatus('err');
  if(fbAuth&&!writeErrShown){writeErrShown=true;notify("Tes changements n'ont pas pu être enregistrés dans ton compte ("+((e&&e.code)||(e&&e.message)||'erreur')+"). Ils restent sur cet appareil.",true)}}).then(()=>release(id));
}
let cfgT=null;
function flushCfg(){if(cfgT){clearTimeout(cfgT);cfgT=null;put('cfg',cfgDoc());release('cfg')}}
function saveCfg(){if(!col||fbAuth)saveLocal();if(!col)return;if(!cfgT)hold('cfg');clearTimeout(cfgT);cfgT=setTimeout(flushCfg,350)}
window.addEventListener('pagehide',flushCfg);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flushCfg()});
function applyDocs(docs){
 const bal=[],todo={};let free={},cfg=null;
 docs.forEach(d=>{
  const id=d.id,x=d.data();if(!x)return;
  if(id==='cfg'){if(typeof x.cfgJson==='string'){try{cfg=JSON.parse(x.cfgJson)}catch(e){}}else cfg=x.cfg}
  else if(id==='free')free=Object.assign({},x.done||{});
  else if(id.startsWith('bal_'))bal.push(Object.assign({date:id.slice(4)},x));
  else if(id.startsWith('todo_'))todo[x.ym||id.slice(5)]=Object.assign({},x.done||{});
 });
 const busy=id=>(pending[id]||0)>0;
 /* on garde la version locale de tout ce qui est en cours d'écriture */
 Object.keys(S.todo).forEach(ym=>{if(busy('todo_'+ym))todo[ym]=S.todo[ym]});
 const keepBal=S.bal.filter(b=>busy('bal_'+b.date)),balOk=bal.filter(b=>!busy('bal_'+(b.date)));
 S.bal=cleanBal(balOk.concat(keepBal));S.todo=todo;
 if(!busy('free'))S.free=free;
 /* on ne remplace l'objet que s'il a changé : les boutons affichés gardent une référence vers lui */
 /* compte sans réglages enregistrés (ancien envoi refusé) : on garde ceux de l'appareil et on les y envoie */
 if(cfg===null&&fbAuth&&hasLocal()){if(!busy('cfg'))put('cfg',cfgDoc());return}
 if(!busy('cfg')){const nc=mergeCfg(cfg);if(JSON.stringify(nc)!==JSON.stringify(S.cfg))S.cfg=nc}
}
async function initStore(){
 const timer=setTimeout(()=>setStatus('slow'),10000);
 const fallback=()=>{clearTimeout(timer);if(fbOn()){initFirebase();return}col=null;loadLocal();setStatus('local');renderAll()};
 try{
  if(typeof claude==='undefined'||!claude||!claude.use)throw new Error('absent');
  const [db,user]=await Promise.all([claude.use('db'),claude.use('user')]);
  if(!db||!user)throw new Error('absent');
  const id=await user.id();
  if(!id)throw new Error('absent');
  col=db.collection('data/users/'+id);
  col.onSnapshot(snap=>{
   if(snap.empty&&snap.metadata&&snap.metadata.fromCache)return;
   clearTimeout(timer);
   const before=JSON.stringify([S.cfg,S.bal,S.todo,S.free]);
   applyDocs(snap.docs);
   if(!snap.metadata||!snap.metadata.fromCache)setStatus('db');
   if(JSON.stringify([S.cfg,S.bal,S.todo,S.free])!==before)scheduleRender();
  },()=>fallback());
 }catch(e){fallback()}
}
let deferred=false;
const typing=()=>{const a=document.activeElement;return a&&a.tagName==='INPUT'&&a.type!=='checkbox'&&a.type!=='range'};
function scheduleRender(){if(typing()||$('bal-dlg').open){deferred=true;return}renderAll()}
document.addEventListener('focusout',()=>{if(deferred)setTimeout(()=>{if(deferred&&!typing()&&!$('bal-dlg').open){deferred=false;renderAll()}},0)});


/* ---------- fichiers : téléchargement (rappels .ics, sauvegarde) ---------- */
/* Dans claude.ai on passe par l'outil de téléchargement ; ailleurs (app installée) par un lien de téléchargement,
   ou par la feuille de partage sur iPhone pour la sauvegarde (Enregistrer dans Fichiers, AirDrop). */
const isIOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
async function saveFile(filename,text,mime,share){
 let dl=null;try{dl=window.claude&&await window.claude.use('downloads')}catch(e){}
 if(dl){try{await dl.save({filename,data:text});return 'ok'}catch(e){return e&&e.code==='declined'?'declined':'err'}}
 try{
  if(share&&isIOS()&&typeof File!=='undefined'&&navigator.canShare){
   const f=new File([text],filename,{type:mime});
   if(navigator.canShare({files:[f]})){try{await navigator.share({files:[f],title:filename});return 'ok'}catch(e){return e&&e.name==='AbortError'?'declined':'err'}}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:mime}));a.download=filename;a.rel='noopener';
  document.body.append(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000);return 'ok';
 }catch(e){return 'err'}
}

/* ---------- sauvegarde complète dans un fichier ---------- */
const BK_KEY='suivi-derniere-sauvegarde';
const lastBackup=()=>{try{return localStorage.getItem(BK_KEY)||''}catch(e){return ''}};
async function exportBackup(msg){
 const o={app:'suivi-budget',v:1,exported:new Date().toISOString(),data:{cfg:S.cfg,bal:S.bal,todo:S.todo,free:S.free}};
 const r=await saveFile('epargne-sauvegarde-'+todayISO()+'.json',JSON.stringify(o,null,1),'application/json',true);
 if(r==='ok'){try{localStorage.setItem(BK_KEY,todayISO())}catch(e){}msg.textContent='Sauvegarde créée. Garde-la dans Fichiers (iCloud) ou envoie-la sur ton autre appareil.'}
 else if(r==='err')msg.textContent="La sauvegarde n'a pas pu être enregistrée.";
 return r;
}
function readBackup(file){
 return new Promise(res=>{
  const fr=new FileReader();
  fr.onload=()=>{try{const o=JSON.parse(fr.result);
   /* fichier de plan : refusé par une app trop ancienne, qui n'en appliquerait qu'une partie */
   if(o&&o.app==='suivi-budget'&&o.plan&&typeof o.plan==='object')return res(o.minVersion>APP_V?{old:true}:{ajout:o.plan});
   if(o&&o.app==='suivi-budget'&&o.ajout&&typeof o.ajout==='object')return res({ajout:o.ajout});const d=o&&o.app==='suivi-budget'&&o.data;res(d&&d.cfg&&typeof d.cfg==='object'?{when:o.exported||'',d}:null)}catch(e){res(null)}};
  fr.onerror=()=>res(null);fr.readAsText(file);
 });
}
function applyBackup(d){
 S.cfg=mergeCfg(d.cfg);S.bal=cleanBal(Array.isArray(d.bal)?d.bal:[]);
 S.todo=d.todo&&typeof d.todo==='object'?d.todo:{};S.free=d.free&&typeof d.free==='object'?d.free:{};
 if(!col){saveLocal();return}
 put('cfg',cfgDoc());put('free',{done:Object.assign({},S.free)});
 S.bal.forEach(b=>put('bal_'+b.date,b));Object.keys(S.todo).forEach(ym=>put('todo_'+ym,{ym,done:Object.assign({},S.todo[ym])}));
}
/* Demande au navigateur de ne pas effacer les données de l'app quand il manque de place. */
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}catch(e){}

/* ---------- code d'accès (empreinte du code, sur cet appareil ; l'écran de verrouillage est dans 14-verrou.js) ---------- */
const PIN_KEY='optifi-pin';
const pinStored=()=>{try{return JSON.parse(localStorage.getItem(PIN_KEY)||'null')}catch(e){return null}};
async function pinHash(pin,salt){
 const data=new TextEncoder().encode(salt+':'+pin);
 if(window.crypto&&crypto.subtle){const b=await crypto.subtle.digest('SHA-256',data);return Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('')}
 let h=0;for(const x of data)h=(h*31+x)>>>0;return 'x'+h.toString(16);
}
async function setPin(pin){const salt=Math.random().toString(36).slice(2);localStorage.setItem(PIN_KEY,JSON.stringify({salt,hash:await pinHash(pin,salt)}))}
function clearPin(){try{localStorage.removeItem(PIN_KEY)}catch(e){}}

/* ---------- Firebase : connexion Google et synchro entre appareils (app installée, hors claude.ai) ----------
   Mêmes documents que dans claude.ai (cfg, free, bal_<date>, todo_<mois>), rangés dans users/<uid>/data.
   La clé ci-dessous est publique par nature : ce sont les règles de sécurité de Firestore qui protègent les données. */
/* authDomain = l'adresse de l'app : les pages de connexion (/__/auth/) sont copiées sur le site au déploiement,
   pour que la connexion Google marche aussi dans l'app installée sur iPhone. */
const FB_CONFIG={
 apiKey:'AIzaSyCli6jOMPqFog8xVUn-RUcY0yAjweqoSEY',
 authDomain:location.hostname==='timj1-1.github.io'?'timj1-1.github.io':'optifi-f6679.firebaseapp.com',
 projectId:'optifi-f6679',
 storageBucket:'optifi-f6679.firebasestorage.app',
 messagingSenderId:'213097605936',
 appId:'1:213097605936:web:0f7781d1b789197cb3f6f5'
};
let fbAuth=null,fbUnsub=null;
const fbOn=()=>!window.claude&&/^https?:$/.test(location.protocol)&&!!FB_CONFIG&&typeof firebase!=='undefined';
const standalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const hasLocal=()=>{try{return !!localStorage.getItem(LS)}catch(e){return false}};
function authMsg(e){
 const c=e&&e.code||'';
 if(/popup-closed|cancelled-popup|user-cancelled/.test(c))return '';
 if(/network/.test(c))return 'Pas de connexion internet : réessaie plus tard.';
 if(/unauthorized-domain/.test(c))return "Cette adresse n'est pas autorisée dans Firebase.";
 return 'La connexion a échoué ('+(c||'erreur inconnue')+').';
}
function initFirebase(){
 loadLocal();setStatus('out');renderAll();
 firebase.initializeApp(FB_CONFIG);
 fbAuth=firebase.auth();
 const db=firebase.firestore();
 try{db.settings({ignoreUndefinedProperties:true,merge:true})}catch(e){}
 try{db.enablePersistence({synchronizeTabs:true}).catch(()=>{})}catch(e){}
 fbAuth.getRedirectResult().then(r=>{if(r&&r.user)notify('Connecté : '+(r.user.email||''))}).catch(e=>{S.authErr=authMsg(e)||'La connexion a échoué.';notify(S.authErr,true);renderAccount()});
 fbAuth.onAuthStateChanged(user=>{
  if(fbUnsub){fbUnsub();fbUnsub=null}
  S.user=user?{email:user.email||'',name:user.displayName||''}:null;
  if(!user){col=null;setStatus('out');renderAccount();return}
  S.authErr='';setStatus('load');
  col=db.collection('users/'+user.uid+'/data');
  let seeded=false;
  fbUnsub=col.onSnapshot(snap=>{
   const fromCache=!!(snap.metadata&&snap.metadata.fromCache);
   if(snap.empty&&fromCache)return;
   /* premier passage sur un compte vide : on y envoie ce qui est déjà sur cet appareil */
   if(snap.empty&&!seeded){seeded=true;if(hasLocal())applyBackup({cfg:S.cfg,bal:S.bal,todo:S.todo,free:S.free});setStatus('db');return}
   seeded=true;
   const before=JSON.stringify([S.cfg,S.bal,S.todo,S.free]);
   applyDocs(snap.docs);saveLocal();
   if(!fromCache)setStatus('db');
   if(JSON.stringify([S.cfg,S.bal,S.todo,S.free])!==before)scheduleRender();
  },e=>{
   setStatus('err');
   /* compte Google non autorisé par les règles de sécurité : on le dit clairement et on le déconnecte */
   if(e&&e.code==='permission-denied'){S.authErr="Ce compte Google ("+(user.email||'')+") n'a pas accès à OptiFi. Reconnecte-toi avec le bon compte.";notify(S.authErr,true);fbAuth.signOut()}
  });
  renderAccount();
 });
}
/* Connexion par redirection (la page part chez Google puis revient) : plus fiable que la fenêtre popup,
   qui est souvent bloquée ou ratée, surtout sur iPhone et dans l'app installée. */
let signing=false;
async function signIn(){
 if(!fbAuth||signing)return;
 signing=true;S.authErr='';
 const btn=$('acct-btn'),old=btn.textContent;btn.disabled=true;btn.textContent='Connexion…';
 notify('Ouverture de la page Google…');
 const p=new firebase.auth.GoogleAuthProvider();p.setCustomParameters({prompt:'select_account'});
 try{await fbAuth.signInWithRedirect(p)}
 catch(e){S.authErr=authMsg(e)||'La connexion a échoué.';notify(S.authErr,true);renderAccount();signing=false;btn.disabled=false;btn.textContent=old}
}
/* petit message visible quel que soit l'onglet */
let toastT=null;
function notify(t,bad){
 let el=$('toast');
 if(!el){el=h('div',{id:'toast',class:'toast',role:'status','aria-live':'polite'});document.body.append(el)}
 el.textContent=t;el.classList.toggle('bad',!!bad);el.classList.add('on');
 clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('on'),bad?8000:5000);
}
function signOutFb(){if(fbAuth)fbAuth.signOut()}
/* bouton « Se connecter » de l'en-tête, et section Compte des Réglages si elle est affichée */
function renderAccount(){
 const b=$('acct-btn');if(b)b.hidden=!(fbOn()&&!S.user);
 if(S.view==='reglages'&&typeof renderReglages==='function')renderReglages();else if(S.dirty)S.dirty.reglages=true;
}

/* Fichier d'ajout {app:'suivi-budget',ajout:{demarches,events,retirer,perso}} : ajoute des démarches et des événements personnels
   (une démarche de même clé est remplacée), sans toucher au reste des données. Validé comme le reste par mergeCfg.
   Facultatif : retirer:{demarches:[clés],events:[morceaux de texte]} enlève ce qui n'a plus cours, perso:{banque:…} met à jour un champ du profil,
   types:{clé:type} range par type des démarches déjà présentes,
   cfg:{salaire,cats,pots,…} change le budget (AJOUT_CFG), enveloppes:{total,defaut} ne remplace la répartition que si son total est différent,
   faits:{mois:[clés]} coche des virements du mois déjà faits. */
const AJOUT_CFG=['salaire','apl','mere','prime','primeDebut','primeOn','titres','ponctuel','jourVirement','soldeMatelas'];
function applyAjout(a){
 const cur=S.cfg.perso||{},chk=mergeCfg({perso:Object.assign({},a.perso,{demarches:Array.isArray(a.demarches)?a.demarches:[],events:Array.isArray(a.events)?a.events:[]})}).perso;
 const rm=a.retirer||{},lst=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x):[],rk=lst(rm.demarches),rt=lst(rm.events);
 const nd=chk.demarches||[],ne=chk.events||[],od0=cur.demarches||[],od=od0.filter(x=>!rk.includes(x.k)),oe=(cur.events||[]).filter(e=>!rt.some(t=>e.txt.includes(t)));
 const dem=od.filter(x=>!nd.some(y=>y.k===x.k)).concat(nd),ev=oe.concat(ne.filter(e=>!oe.some(x=>x.ym===e.ym&&x.txt===e.txt)));
 const ty=a.types||{};dem.forEach((x,i)=>{const t=Object.hasOwn(ty,x.k)&&ty[x.k];if(typeof t==='string'&&Object.hasOwn(TYPES,t))dem[i]=Object.assign({},x,{type:t})});
 S.cfg.perso=Object.assign({},cur,chk,{demarches:dem.slice(0,80),events:ev.slice(0,80)});
 const mk=(cur.masquer||[]).concat(rk.filter(k=>FREE.concat(INFO).some(f=>f.k===k))).filter((k,i,L)=>L.indexOf(k)===i&&!nd.some(y=>y.k===k));
 if(mk.length)S.cfg.perso.masquer=mk;else delete S.cfg.perso.masquer;
 if(a.cfg&&typeof a.cfg==='object'){
  const c=S.cfg,raw=clone(c);AJOUT_CFG.forEach(k=>{if(k in a.cfg)raw[k]=a.cfg[k]});
  Object.assign(raw.cats,a.cfg.cats);Object.assign(raw.pots,a.cfg.pots);
  if(a.enveloppes&&Math.abs(envTotal(raw)-a.enveloppes.total)>0.5)Object.assign(raw.pots,a.enveloppes.defaut);
  const n=mergeCfg(raw);AJOUT_CFG.concat('cats','pots','cible').forEach(k=>{c[k]=n[k]});
 }
 if(a.faits&&typeof a.faits==='object')Object.keys(a.faits).filter(validYm).forEach(ym=>lst(a.faits[ym]).forEach(k=>setDone({k,store:'month'},ym,true)));
 saveCfg();
 return {dem:nd.length,ev:ne.length,ret:od0.length-od.length};
}
