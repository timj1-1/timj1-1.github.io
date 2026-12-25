/* Saisie des soldes, navigation entre onglets, démarrage */
'use strict';
/* ---------- soldes ---------- */
const dlg=$('bal-dlg');
function openBal(){
 const b=current();
 ['matelas','pea','livret'].forEach(k=>{$('bal-'+k).value=String(r2(b[k]))});
 const d=$('bal-date');d.value=todayISO();d.max=todayISO();
 $('bal-msg').textContent='';
 const hist=$('bal-hist');hist.replaceChildren();
 if(S.bal.length){
  hist.append(h('div',{class:'eyebrow',style:'margin-bottom:6px',text:'Derniers relevés'}),h('table',null,
   h('thead',null,h('tr',null,h('th',{text:'Date'}),h('th',{text:'Matelas'}),h('th',{text:'PEA'}),h('th',{text:'Livret A'}))),
   h('tbody',null,S.bal.slice(-6).reverse().map(x=>h('tr',null,h('td',{text:dateLabel(x.date)}),h('td',{text:money0(x.matelas)}),h('td',{text:money0(x.pea)}),h('td',{text:money0(x.livret)}))))));
 }
 if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');
 setTimeout(()=>$('bal-matelas').focus(),30);
}
function closeBal(){if(dlg.close)dlg.close();else dlg.removeAttribute('open');if(deferred){deferred=false;renderAll()}}
$('open-bal').addEventListener('click',openBal);
$('acct-btn').addEventListener('click',()=>{signIn()});
$('bal-x').addEventListener('click',closeBal);
$('bal-cancel').addEventListener('click',closeBal);
dlg.addEventListener('close',()=>{if(deferred){deferred=false;renderAll()}});
$('bal-form').addEventListener('submit',e=>{
 e.preventDefault();
 const o={date:$('bal-date').value};let ok=validDate(o.date)&&o.date<=todayISO();
 ['matelas','pea','livret'].forEach(k=>{const raw=$('bal-'+k).value,v=Number(raw);if(raw===''||!isFinite(v)||v<0)ok=false;else o[k]=r2(v)});
 if(!ok){$('bal-msg').textContent='Vérifie les montants et la date (pas dans le futur).';return}
 S.bal=cleanBal(S.bal.filter(x=>x.date!==o.date).concat([o]));
 put('bal_'+o.date,o);
 closeBal();renderAll();
});

/* ---------- navigation ---------- */
const VIEWS=['accueil','projection','actions','conseils','reglages'];
const RENDER={accueil:renderAccueil,projection:renderProjection,actions:renderActions,conseils:renderConseils,reglages:renderReglages};
function renderAll(skip){
 const c=S.cfg,now=ymNow();
 $('tagline').textContent=now<c.debutPlan?'Démarrage en '+ymLabel(c.debutPlan):'Plan lancé en '+ymLabel(c.debutPlan);
 S.dirty=S.dirty||{};
 VIEWS.forEach(v=>{if(v===skip)return;if(v===S.view)RENDER[v]();else S.dirty[v]=true});
}
function show(v){
 if(!VIEWS.includes(v))v='accueil';
 S.view=v;
 if(S.dirty&&S.dirty[v]){S.dirty[v]=false;RENDER[v]()}
 VIEWS.forEach(x=>{$('v-'+x).hidden=x!==v});
 document.querySelectorAll('.nav a').forEach(a=>{if(a.dataset.v===v)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
 if(S.draws[v])requestAnimationFrame(S.draws[v]);
 window.scrollTo(0,0);
 scrollToAnchor();
}
window.addEventListener('hashchange',()=>show(location.hash.slice(1)));
if(typeof ResizeObserver!=='undefined'){
 let lastW=0;
 new ResizeObserver(es=>{const w=Math.floor(es[0].contentRect.width);if(w&&Math.abs(w-lastW)>2){lastW=w;const f=S.draws[S.view];if(f)requestAnimationFrame(f)}}).observe(document.body);
}

/* ---------- démarrage ---------- */
if(location.protocol==='file:')window.__t={S,APP_V,readBackup,envCheck,tauxAt,impotEst,primeEst,aplEst,bonusApres,revenuAt,trainDeVie,salDelta,netDelta,applyAjout,actionGroups,contexte,aplApresOf,primeApresOf,impotOf,depOcc,depMTAt,envSplit,enfantsMois,enfantsPonctuel,allocFam,mariageOut,locatif,locMois,locOut,endettement,mtObjectifs,mergeCfg,revPerso,loyerMois,voitureMois,voiturePonctuel,chomPerte,chomActif,lepReel,remEvents,evDay,project,forecast,feasLong,feasibility,monthFlows,capacity,allocated,depTotal,envTotal,extraIn,isFull,current,events,afterFull,planAt,enfantMois,enfantPonctuel,maisonDelta,maison,cibleAt,savingsPlan,balStatus,renderAll};
renderAll();
show(location.hash.slice(1));
initStore();
/* app installable : mode hors ligne (pas dans claude.ai ni en local) */
if('serviceWorker' in navigator&&location.protocol==='https:'&&!window.claude)window.addEventListener('load',()=>{navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update();
 /* app restée ouverte : on cherche une nouvelle version à chaque retour dessus */
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')r.update().catch(()=>{})})}).catch(()=>{})});
/* une nouvelle version vient de prendre la main : on recharge une fois pour l'utiliser tout de suite */
if('serviceWorker' in navigator&&navigator.serviceWorker.controller){let rl=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(rl)return;rl=true;location.reload()})}
