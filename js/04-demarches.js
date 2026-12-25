/* Démarches, infos et événements du parcours */
'use strict';
/* ---------- démarches et événements ---------- */
const FREE=[
 {k:'lep',type:'epargne',due:c=>c.debutPlan+'-15',ic:'bank',col:'--c-matelas',g:'now',get txt(){return "Ouvrir le LEP chez "+perso('banque')},sub:"Le compte du matelas. Demande-le une fois ton compte ouvert, avec ton dernier avis d'imposition."},
 {k:'pea',type:'epargne',due:c=>c.debutPlan+'-'+daysIn(c.debutPlan),ic:'pea',col:'--c-pea',g:'now',get txt(){return "Ouvrir le PEA chez "+perso('courtier')},sub:"Avec un premier versement (50 € suffisent) : le délai de 5 ans démarre dès ce jour-là."},
 {k:'transfert',type:'epargne',due:c=>c.debutPlan+'-'+daysIn(c.debutPlan),ic:'flow',col:'--c-matelas',g:'now',txt:"Virer ce qui reste sur ton Livret A vers le LEP",sub:"Dès que le LEP est ouvert, après les dépenses de Noël. Les enveloppes du Livret A repartent de zéro en janvier."},
 {k:'cartejeune',type:'transport',ic:'train',col:'--c-trains',g:'now',txt:"Prendre la Carte Avantage Jeune SNCF (49 € par an)",get sub(){return "-30 % sur les TGV INOUI et Intercités et des prix plafonnés, jusqu'à la veille de tes 28 ans. Avec 3 ou 4 allers-retours par an"+(perso('ville')?' vers '+perso('ville'):'')+", elle est vite remboursée."},gain:"-30 % sur tes trains"},
 {k:'virements',type:'epargne',due:c=>c.debutPlan+'-'+daysIn(c.debutPlan),ic:'repeat',col:'--accent',g:'now',txt:"Programmer les virements automatiques le jour de la paie",get sub(){return "Depuis ton compte chez "+perso('banque')+" vers le LEP et le Livret A, et un virement vers "+perso('courtier')+"."}},
 {k:'navigo',type:'transport',ic:'train',col:'--c-voyages',g:'now',txt:"Faire rembourser la moitié du Navigo ou du Vélib'",sub:"L'employeur doit prendre en charge 50 % de l'abonnement. Demande aux RH. Les vélos et trottinettes en libre-service privés ne sont en général pas remboursés, Vélib' l'est : compare.",gain:"50 % de l'abonnement"},
 {k:'prime',type:'aides',due:c=>c.debutPlan+'-'+daysIn(c.debutPlan),ic:'euro',col:'--c-prime',g:'now',txt:"Simuler puis demander la prime d'activité sur caf.fr",get gain(){return S.cfg.prime>0?"environ "+money0(S.cfg.prime)+" par mois":"selon le simulateur"}},
 {k:'rh',type:'travail',ic:'users',col:'--c-pea',g:'now',txt:"Demander aux RH s'il existe un abondement sur le PEE",sub:"Et le règlement du PEE. S'il y en a un, on l'ajoute au plan."},
 {k:'mutuelle',type:'abos',ic:'heart',col:'--c-speciaux',g:'now',txt:"Vérifier que tu ne paies pas deux mutuelles",get sub(){return "Celle de "+perso('employeur')+" couvre peut-être déjà ce que tu paies ailleurs."}},
 {k:'impots',type:'impots',due:c=>impotsAn(c)+'-05-31',ic:'clipboard',col:'--c-matelas',g:'later',get txt(){return "Faire ta déclaration de revenus "+(impotsAn(S.cfg)-1)+" seul, sur impots.gouv.fr"},sub:"Sans être rattaché au foyer de tes parents : c'est ton propre avis d'imposition qui te garde le droit au LEP."},
 {k:'matelas_cdi',type:'epargne',due:c=>{const m=ymAdd(c.finAlt,-6);return m+'-'+daysIn(m)},ic:'shield',col:'--c-matelas',g:'later',txt:"Remonter le matelas à 4 ou 5 mois si le CDI n'est pas signé",sub:"6 mois avant la fin de l'alternance : change « mois de matelas » dans Réglages."},
 {k:'etf',type:'epargne',ic:'pea',col:'--c-pea',g:'later',txt:"Choisir l'ETF du PEA avec le conseiller",get sub(){return "Quand le matelas est plein : un ETF World éligible PEA, autour de 0,20 % de frais, en versements programmés chez "+perso('courtier')+"."}},
 {k:'preavis',type:'logement',due:c=>ymAdd(c.demenagement,-1)+'-15',ic:'mail',col:'--accent',g:'move',txt:"Donner le préavis du logement actuel",sub:c=>"Un mois en zone tendue : à envoyer vers la mi-"+MONTHS[ymParts(ymAdd(c.demenagement,-1))[1]-1]+"."},
 {k:'visale',type:'logement',due:c=>ymAdd(c.demenagement,-1)+'-01',ic:'shield',col:'--c-matelas',g:'move',txt:"Demander la garantie Visale avant de chercher le logement",sub:"Action Logement, gratuite : elle remplace un garant auprès du propriétaire. Fais-la avant les visites pour la joindre à ton dossier.",gain:"un garant gratuit"},
 {k:'locapass',type:'logement',ic:'key',col:'--c-matelas',g:'move',txt:"Demander l'Avance Loca-Pass dès le bail signé",sub:"Prêt à 0 % pour le dépôt de garantie, remboursé en 25 mois.",gain:"jusqu'à 1 200 € avancés"},
 {k:'caf',type:'aides',due:c=>c.demenagement+'-28',ic:'home',col:'--c-voyages',g:'move',txt:"Déclarer la nouvelle adresse à la CAF",sub:"Pour garder l'APL sans interruption."}
];
/* première année où faire la déclaration de revenus : celle du début du plan */
const impotsAn=c=>Number(c.debutPlan.slice(0,4));
/* démarches propres à l'utilisateur (dans ses données) : remplacent une démarche du même nom, sinon s'ajoutent */
function freeAll(){
 const P=persoDem();const G=FREE.filter(f=>!masque(f.k)&&!P.some(x=>x.pre&&x.k===f.k));if(!P.length)return G;
 const keys=new Set(P.map(x=>x.k));
 return P.filter(x=>x.pre).concat(G.map(f=>keys.has(f.k)?P.find(x=>x.k===f.k):f),P.filter(x=>!x.pre&&!G.some(f=>f.k===x.k)));
}
const infoAll=()=>INFO.filter(x=>!masque(x.k));
/* type d'une démarche : le sien, sinon celui de la démarche générique de même clé, sinon d'après son groupe */
const typeOf=x=>TYPES[x.type]?x.type:(FREE.find(f=>f.k===x.k)||{}).type||({banque:'banque',docs:'docs'})[x.g]||'autre';
/* ordre chronologique, les démarches sans date à la fin */
const byDue=(L,c)=>L.map(x=>[dueOf(x,c)||'9999',x]).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0).map(p=>p[1]);
/* actions restantes, rangées par mois (« date ») ou par type : [{t,items}] */
function actionGroups(c,mode){
 const L=byDue(freeAll().filter(x=>!S.free[x.k]).map(x=>Object.assign({store:'free'},x)),c),G=[];
 if(mode==='type')Object.keys(TYPES).forEach(k=>{const items=L.filter(x=>typeOf(x)===k);if(items.length)G.push({t:TYPES[k],items})});
 else L.forEach(x=>{const d=dueOf(x,c),t=!d?'Sans date':d<todayISO()?'En retard':cap1(ymLabel(d.slice(0,7)));
  if(!G.length||G[G.length-1].t!==t)G.push({t,items:[]});G[G.length-1].items.push(x)});
 return G;
}
const freeItem=k=>freeAll().find(f=>f.k===k);
const dueOf=(it,c)=>typeof it.due==='function'?it.due(c):it.due||null;
/* « Déjà fourni » : liste personnelle, dans les données (perso.given), voir given() */
const INFO=[
 {k:'i_paie',ic:'calendar',col:'--accent',txt:'Ton jour de paie',sub:'Pour dater les virements automatiques et les rappels du mois.'},
 {k:'i_livret',ic:'wallet',col:'--c-voyages',txt:'Ton solde du Livret A après Noël',sub:'À saisir début janvier dans « Mes soldes » : le LEP recevra ce solde, sauf l\'argent de tes projets.'},
 {k:'i_docs',ic:'mail',col:'--c-speciaux',txt:'Documents à envoyer au conseiller',sub:'Les opérations de ton compte ce mois-ci, tes deux derniers bulletins de paie et le solde de tous tes comptes : c\'est ce qu\'il faut pour refaire le budget.'},
 {k:'i_logement',ic:'home',col:'--c-pea',txt:'Le nouveau logement',sub:'Loyer, charges, dépôt exact, vide ou meublé, et la nouvelle APL.'},
 {k:'i_rh',ic:'users',col:'--c-pea',txt:"La réponse des RH sur l'abondement",sub:'Et le règlement du PEE.'},
 {k:'i_projets',ic:'flag',col:'--c-trains',txt:'Tes projets chiffrés',sub:'Voyages prévus (budget et date), apport visé pour la maison : j\'en ferai des objectifs datés.'}
].map(x=>Object.assign({store:'free'},x));
const subOf=(it,c)=>typeof it.sub==='function'?it.sub(c):it.sub;

function monthTasks(ym){
 const c=S.cfg;
 if(ym<c.debutPlan){
  return {pre:true,items:byDue(persoDem().filter(x=>x.pre).map(x=>x.k).concat(['lep','pea','transfert','virements','cartejeune','prime']).map(freeItem).filter(Boolean).map(f=>Object.assign({store:'free'},f)),c)};
 }
 const F=forecast(c),full=isFull(c,ym,F),dest=full?'le PEA':'le LEP',t=[];
 const tot=allocated(c);
 if(ym===ymAdd(c.demenagement,-1))t.push(Object.assign({store:'free'},freeItem('preavis')));
 if(ym===c.demenagement){
  const P=forecast(c);
  t.push(Object.assign({store:'free'},freeItem('locapass')));
  if(P.avance>0)t.push({k:'depot',ic:'key',col:'--c-matelas',store:'month',txt:'Payer le reste du dépôt ('+money(P.avance)+') avec le matelas',sub:"C'est prévu dans le plan, tu le reconstitues ensuite."});
  t.push(Object.assign({store:'free'},freeItem('caf')));
 }
 if(ym.slice(5)==='12')t.push({k:'dec',ic:'speciaux',col:'--c-speciaux',store:'month',txt:'Payer les dépenses de fêtes avec le pot Mois spéciaux',sub:'Pas avec le matelas.'});
 t.push({k:'point',ic:'clock',col:'--c-pea',store:'month',txt:'Faire le point de 5 minutes',sub:"Mettre à jour tes soldes ici, jeter un œil à tes dépenses dans l'appli de ta banque."});
 return {pre:false,items:t};
}
function events(c,P){
 const ev=[],add=(ym,txt,kind,o)=>ev.push(Object.assign({ym,txt,kind},o||{}));
 add(ymAdd(c.debutPlan,-1),'Mise en place : ouvrir les comptes, programmer les virements','action',{tasks:freeAll().filter(f=>f.g==='now').map(f=>f.k)});
 persoEv().forEach(e=>add(e.ym,e.txt,e.kind,{tasks:e.tasks,day:e.day,s:e.s,ic:e.ic}));
 /* une démarche « virements » personnelle porte sa propre date */
 if(!persoDem().some(x=>x.k==='virements'))add(c.debutPlan,'Premiers virements automatiques le jour de la paie','money',{s:'Premiers virements',ic:'repeat'});
 add(ymAdd(c.entree,3),"3 mois d'ancienneté : droit à la participation de "+perso('employeur'),'info');
 /* veille : revérifier les taux et la conjoncture, chaque année aux mêmes dates */
 {const now=ymNow(),y0=Number(now.slice(0,4)),fin=ymAdd(now,24),V=[
  ['01',"Veille de janvier : saisir tes soldes réels, vérifier les frais du PEA et tes aides (mesdroitssociaux.gouv.fr). Dans l'app : Mes soldes, puis Réglages, Revenus"],
  ['02',"Veille des taux : le LEP et le Livret A changent au 1er février. Demande la mise à jour à Claude (fil conseiller), puis change le taux du LEP dans Réglages, Hypothèse de rendement"],
  ['08',"Veille des taux : le LEP et le Livret A changent au 1er août. Demande la mise à jour à Claude (fil conseiller), puis change le taux du LEP dans Réglages, Hypothèse de rendement"],
  ['09',"Veille de septembre : plafonds de revenus du LEP et barème de l'impôt. Vérifie avec Claude (fil conseiller) que tu as toujours droit au LEP"]];
  for(let y=y0;y<=y0+2;y++)V.forEach(([mm,t])=>{const ym=y+'-'+mm;if(ym>=now&&ym<=fin)add(ym,ym==='2027-02'?t.replace('changent au 1er février','changent au 1er février (LEP prévu à 3,1 % au moins, contre 2,5 % aujourd\'hui)'):t,'action',{s:'Veille',ic:'search'})})}
 add(impotsAn(c)+'-05',"Déclaration de revenus "+(impotsAn(c)-1)+" : la faire seul, sans rattachement à tes parents, pour garder le LEP",'action',{tasks:['impots'],s:'Impôts',ic:'clipboard'});
 add(impotsAn(c)+'-08',"Avis d'imposition reçu (vers août) : en envoyer une copie à Claude (fil conseiller), il confirme ton droit au LEP",'action',{ic:'mail'});
 add(ymAdd(c.finAlt,-6),"Fin de l'alternance dans 6 mois : si le CDI n'est pas signé, remonte le matelas à 4 ou 5 mois",'action',{tasks:['matelas_cdi']});
 if(perso('participation'))add(perso('participation'),"Participation de "+perso('employeur')+" : tu as 15 jours pour choisir après l'annonce du montant. Conseil : tout placer sur le PEE (sans impôt sur le revenu, débloquable pour acheter ta résidence principale). Sans réponse, la moitié part sur le PER collectif",'action',{s:'Participation',ic:'coins'});
 add(ymAdd(c.demenagement,-2),'Demander la garantie Visale (Action Logement, gratuite) avant de chercher le logement','action',{tasks:['visale']});
 add(ymAdd(c.demenagement,-1),'Donner le préavis du logement actuel (mi-mois)','action',{tasks:['preavis']});
 /* une démarche « prime » personnelle porte sa propre date : pas de rappels génériques en plus */
 if(c.primeOn&&!persoDem().some(x=>x.k==='prime')){add(c.debutPlan,"Prime d'activité : refaire le simulateur sur caf.fr et faire la demande dès qu'un montant s'affiche. Elle n'est versée qu'à partir du mois de la demande",'action',{tasks:['prime']});
  add(ymAdd(c.debutPlan,1),"Prime d'activité : relance, si la demande n'est pas encore faite, fais-la ce mois-ci pour ne pas perdre un mois de plus",'action',{tasks:['prime']})}
 add(c.demenagement,'Déménagement : dépôt de '+money(c.depot)+(P.lp>0?', Avance Loca-Pass de '+money(P.lp)+', '+money(P.avance)+' pris sur le matelas':'')+'. Déclarer l\'adresse à la CAF','action',{tasks:['locapass','caf'],s:'Déménagement',ic:'truck'});
 if(c.primeOn)add(c.primeDebut,"Prime d'activité attendue : +"+money(c.prime)+' par mois vers le matelas','money',{s:"Prime d'activité",ic:'euro'});
 if(P.lp>0)add(ymAdd(c.demenagement,3),'Début du remboursement Loca-Pass : '+money(r2(P.rep))+' par mois pendant 25 mois','info');
 if(P.reach)add(P.reach,'Matelas de '+money(c.cible)+' complet. Tout bascule vers le PEA, environ '+money0(afterFull(P))+' par mois','goal',{s:'Matelas complet',ic:'shield',tasks:['etf']});
 const nowY=ymParts(ymNow())[0];
 [nowY,nowY+1].map(y=>y+'-12').filter(d=>d>=ymNow()&&d>=c.debutPlan).slice(0,1).forEach(d=>add(d,'Décembre : les fêtes se paient avec le pot Mois spéciaux','info'));
 [nowY,nowY+1].forEach(y=>{const a=y+'-03',b=y+'-10';if(a>=ymNow())add(a,"Réserver les trains de l'été"+(perso('ville')?' vers '+perso('ville'):'')+" dès l'ouverture des ventes",'action');if(b>=ymNow())add(b,'Réserver le train de Noël tôt : c\'est là qu\'il coûte le moins','action')});
 add(ymAdd(peaOuvert(c),60),'Ton PEA a 5 ans : tu peux retirer sans impôt sur les gains (seuls les prélèvements sociaux restent)','goal',{s:'PEA a 5 ans',ic:'pea'});
 if(c.maisonOn){const M=maison(c);add(c.maisonDate,'Achat de la maison'+(c.maisonSeul?', seul':' à deux')+' : '+money0(M.apportPart)+' d\'apport pour toi, puis environ '+money0(M.moisPart)+' par mois de logement (ta part)','money',{s:'Achat maison',ic:'home'})}
 if(c.enfantOn)add(c.enfantDate,'Arrivée de ton enfant'+(enfantAge(c)!==null?' (tu as '+enfantAge(c)+' ans)':'')+' : environ '+money0(enfantMois(c,c.enfantDate))+' par mois pour toi les premières années','info',{s:'Enfant',ic:'user'});
 {const ks=activeScen(c);if(ks.length){const PS=forecast(c,0,240,ks),f=feasibility(c,ks,PS);if(f.first)add(f.first,'Déficit avec '+ks.map(k=>scenName(c,k).toLowerCase()).join(' + ')+' : il manque jusqu\'à '+money0(f.maxShort)+' par mois','alert',{s:'Déficit',ic:'alert'})}}
 if(c.sideOn)(c.sources||[]).forEach(x=>{if(x.montant>0){add(x.debut,(x.nom||'Revenu en plus')+' : +'+money0(x.montant)+' par mois vers ton épargne','money');if(x.fin)add(ymAdd(x.fin,1),'Fin de « '+(x.nom||'revenu en plus')+' »','info')}});
 if(c.salOn){const d=c.salMontant-salaryAt(c,c.salDate);add(c.salDate,'Nouveau salaire : '+money0(c.salMontant)+' net'+(d>0?', dont '+money0(d*c.salPart/100)+' de plus épargnés chaque mois':d<0?', soit '+money0(-d)+' de moins par mois':''),'money',{s:'Nouveau salaire',ic:'briefcase'})}
 if(c.loyerOn)add(c.loyerDate,'Loyer en hausse : +'+money0(c.loyerHausse)+' par mois','money',{s:'Loyer en hausse',ic:'key'});
 if(c.voitureOn)add(c.voitureDate,'Achat de la voiture : '+money0(c.voiturePrix)+' pris sur le matelas, puis '+money0(c.voitureMois)+' par mois (assurance, carburant, entretien)','money',{s:'Voiture',ic:'car'});
 if(c.enfant2On)add(c.enfant2Date,'Arrivée de ton 2e enfant : environ '+money0(enfantMois(enfant2Cfg(c),c.enfant2Date))+' par mois pour toi'+(c.enfantOn?', moins '+money0(allocFam(c,c.enfant2Date))+' d\'allocations familiales (ta part)':''),'info',{s:'2e enfant',ic:'users'});
 if(c.mariageOn)add(c.mariageDate,'Mariage ou PACS : '+money0(mariageOut(c,c.mariageDate))+' pour toi, pris sur le PEA','money',{s:'Mariage',ic:'heart'});
 if(c.locOn){const L=locatif(c);add(c.locDate,'Investissement locatif : '+money0(L.apportTotal)+' d\'apport pris sur le PEA, puis '+(L.cash>=0?'+'+money0(L.cash)+' par mois de loyer net':money0(-L.cash)+' par mois à ta charge (crédit et charges moins le loyer)'),'money',{s:'Locatif',ic:'bank'})}
 {const r0=refYm();(c.depMT||[]).forEach(x=>{for(let k=0;k<12;k++){const ym=ymAdd(r0,k);if(depOcc(x,ym))add(ym,(x.nom||'Dépense prévue')+' : '+money0(x.montant)+' pris sur l\'enveloppe '+envName(x.env),'money',{s:x.nom||'Dépense',ic:'wallet'})}})}
 if(c.chomOn)add(c.chomDate,'Sans emploi pendant '+c.chomMois+' mois : environ '+money0(chomPerte(c,c.chomDate))+' de moins par mois, pris sur le matelas','alert',{s:'Sans emploi',ic:'alert'});
 add(c.mereFin,"Fin de l'alternance et de l'aide de "+perso('aideDe')+". On refait le plan avec le nouveau salaire",'info',{s:"Fin de l'alternance",ic:'briefcase'});
 if(P.lp>0&&ymAdd(c.demenagement,27)<=ymAdd(c.debutPlan,N+6))add(ymAdd(c.demenagement,27),'Avance Loca-Pass entièrement remboursée','goal');
 return ev.sort((a,b)=>a.ym<b.ym?-1:a.ym>b.ym?1:0);
}
const KIND={alert:['Attention','--bad','alert'],action:['À faire','--accent','clipboard'],money:['Argent','--c-pea','euro'],goal:['Objectif','--c-matelas','flag'],info:['Info','--faint','info']};


/* ---------- calendrier : démarches datées, événements et dates qui reviennent ---------- */
/* Un élément : {date:'AAAA-MM-JJ', exact (jour précis ou seulement le mois), kind, txt, ic, col, task (démarche à cocher), tasks (démarches sans date), rec (revient chaque mois)} */
function calItems(c,P){
 const L=[],dated=new Set();
 freeAll().forEach(f=>{const d=dueOf(f,c);if(d){dated.add(f.k);L.push({date:d,exact:true,kind:'due',txt:f.txt,ic:f.ic,col:f.col,task:Object.assign({store:'free'},f)})}});
 events(c,P).forEach(e=>{
  const ks=e.tasks||[];
  if(ks.length&&ks.every(k=>dated.has(k)))return; /* déjà là, une ligne par échéance */
  const tasks=ks.filter(k=>!dated.has(k)).map(k=>Object.assign({store:'free'},freeItem(k)||INFO.find(x=>x.k===k))).filter(x=>x.k);
  const day=e.day||(/mi-mois/.test(e.txt)?e.ym+'-15':null);
  L.push({date:day||e.ym+'-01',exact:!!day,kind:e.kind,txt:e.txt,ic:e.ic||KIND[e.kind][2],col:KIND[e.kind][1],tasks,ev:e});
 });
 return L.sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:(b.kind==='due')-(a.kind==='due'));
}
/* les dates qui reviennent chaque mois : paie et mise à jour des soldes */
function calRecurring(c,ym){
 const r=[],dd=d=>ym+'-'+String(Math.min(d,daysIn(ym))).padStart(2,'0');
 if(c.jourPaie>0)r.push({date:dd(c.jourPaie),exact:true,rec:true,kind:'money',txt:'Jour de paie'+(ym>=c.debutPlan&&!c.jourVirement?' : les virements automatiques partent':''),ic:'briefcase',col:'--c-pea'});
 if(ym>c.debutPlan&&c.jourVirement>0)r.push({date:dd(c.jourVirement),exact:true,rec:true,kind:'money',txt:"Virements d'épargne du mois",ic:'repeat',col:'--accent'});
 if(ym>=c.debutPlan&&c.jourRappel>0)r.push({date:dd(c.jourRappel),exact:true,rec:true,kind:'action',txt:'Mettre à jour tes soldes (5 minutes)',ic:'clock',col:'--c-matelas'});
 return r;
}
const calMonth=(c,P,ym,all)=>(all||calItems(c,P)).filter(x=>x.date.slice(0,7)===ym).concat(calRecurring(c,ym)).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
/* fait ? une échéance quand sa démarche est cochée, un événement quand toutes ses démarches le sont */
const calDone=x=>x.task?!!S.free[x.task.k]:!!(x.tasks&&x.tasks.length&&x.tasks.every(t=>isDone(t,ymNow())));
/* les prochaines choses à ne pas rater : échéances en retard d'abord, puis tout ce qui arrive (hors info et dates qui reviennent) */
function calNext(c,P,n){
 const t=todayISO(),now=ymNow();
 return calItems(c,P).filter(x=>!calDone(x)&&x.kind!=='info'&&(x.kind==='due'?true:x.exact?x.date>=t:x.date.slice(0,7)>=now)).sort((a,b)=>{
  const la=a.kind==='due'&&a.date<t,lb=b.kind==='due'&&b.date<t;if(la!==lb)return la?-1:1;
  const fin=now+'-'+daysIn(now),da=a.exact||a.date.slice(0,7)>now?a.date:fin,db=b.exact||b.date.slice(0,7)>now?b.date:fin;return da<db?-1:da>db?1:0}).slice(0,n);
}
function calWhen(x){
 const t=todayISO();
 if(!x.exact)return x.date.slice(0,7)===ymNow()?'ce mois-ci':'en '+ymLabel(x.date.slice(0,7));
 const d=Math.round((new Date(x.date+'T00:00:00')-new Date(t+'T00:00:00'))/864e5);
 return d<0?'en retard de '+(-d)+' jour'+(d<-1?'s':''):d===0?"aujourd'hui":d===1?'demain':d<14?'dans '+d+' jours':d<60?'dans '+Math.round(d/7)+' semaines':'dans '+Math.round(d/30.4)+' mois';
}
