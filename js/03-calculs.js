/* Modèle et calculs : dépenses, scénarios, projection mois par mois, faisabilité */
'use strict';
/* ---------- modèle ---------- */
const depTotal=c=>Object.values(c.cats).reduce((a,b)=>a+b,0);
/* L'objectif du matelas suit les dépenses : X mois de dépenses, arrondi à 10 €. */
function syncCible(c){c.cible=Math.round((c.cibleMois||3)*depTotal(c)/10)*10;return c}
const ENV=[['voyages','Voyages et week-ends','--c-env1','voyages'],['trains','Trains vers le Sud','--c-env2','train'],['speciaux','Mois spéciaux','--c-env3','speciaux']];
const envTotal=c=>ENV.reduce((a,[k])=>a+(c.pots[k]||0),0);
const envOf=k=>ENV.find(e=>e[0]===k)||ENV[0],envName=k=>envOf(k)[1];
const allocated=c=>Object.values(c.pots).reduce((a,b)=>a+b,0);
const capacity=c=>c.salaire+c.apl-depTotal(c);
/* Après l'alternance : la moitié de la hausse de salaire part en épargne (règle 6), une baisse est retirée en entier. */
const bonusApres=c=>{const d=c.salaireApres-c.salaire;return d>=0?d/2:d};
/* revenus complémentaires : somme des sources actives ce mois-là */
const srcActive=(x,ym)=>ym>=x.debut&&(!x.fin||ym<=x.fin);
const side=(c,ym)=>c.sideOn?(c.sources||[]).reduce((a,x)=>a+(srcActive(x,ym)?x.montant:0),0):0;
const sideTotal=c=>(c.sources||[]).reduce((a,x)=>a+(x.montant||0),0);
const revPerso=(c,ym)=>(c.revenus||[]).reduce((a,x)=>a+(srcActive(x,ym)?x.montant||0:0),0);
/* changement de salaire : la part choisie d'une hausse va à l'épargne, une baisse est retirée en entier */
const pct1=v=>String(Math.round(v*10)/10).replace('.',',');
const nominalOf=c=>Math.round(((1+(c.rendement||0)/100)*(1+(c.inflation??2)/100)-1)*1000)/10;
const realFrom=(nom,inf)=>Math.max(0,Math.min(15,Math.round(((1+nom/100)/(1+inf/100)-1)*1000)/10));
const salaryAt=(c,ym)=>ym<=c.finAlt?c.salaire:c.salaireApres;
/* salaire au moment de l'achat de la maison, changement de salaire compris : sert au taux d'endettement */
const salMaison=c=>c.salOn&&c.maisonDate>=c.salDate?c.salMontant:salaryAt(c,c.maisonDate);
function salDelta(c,ym){if(!c.salOn||ym<c.salDate)return 0;const d=c.salMontant-salaryAt(c,ym);return d>=0?d*c.salPart/100:d}
const extraIn=(c,ym)=>revPerso(c,ym)+side(c,ym)+salDelta(c,ym)+(ym<=c.mereFin?c.mere:0)+(c.primeOn&&ym>=c.primeDebut&&(ym<=c.finAlt||c.primeApres)?c.prime:0)+(ym>c.finAlt?bonusApres(c):0);
const lpCostAt=(c,ym)=>{if(!c.locapass)return 0;const k=monthsBetween(c.demenagement,ym);return k>=3&&k<28?Math.min(c.depot,1200)/25:0};
const refYm=()=>{const n=ymNow();return n<S.cfg.debutPlan?S.cfg.debutPlan:n};

/* ---- Projet enfant : coût mensuel (ta part) selon l'âge, et dépense de naissance ---- */
function enfantMois(c,ym){
 if(!c.enfantOn||ym<c.enfantDate)return 0;
 const age=monthsBetween(c.enfantDate,ym)/12,k=c.enfantCouts;
 const tot=age<3?k.b0:age<6?k.b3:age<12?k.b6:k.b12;
 return tot*c.enfantPart/100;
}
const ENFANT_NAISSANCE=2000,PRIME_NAISSANCE=1093;
function enfantPonctuel(c,ym){
 if(!c.enfantOn||ym!==c.enfantDate)return 0;
 return (ENFANT_NAISSANCE-(c.enfantAides?PRIME_NAISSANCE:0))*c.enfantPart/100;
}
/* ---- Projet maison : prêt, frais, coût mensuel de propriétaire (ta part) ---- */
function maison(c){
 const prix=c.maisonPrix,part=c.maisonSeul?1:c.maisonPart/100;
 const notaire=prix*c.maisonNotaire/100,apportBien=prix*c.maisonApport/100;
 const pret=Math.max(0,prix-apportBien),garantie=pret*c.maisonGarantie/100;
 const n=c.maisonDuree*12,t=c.maisonTaux/100/12;
 const mens=pret===0?0:t===0?pret/n:pret*t/(1-Math.pow(1+t,-n));
 const assur=pret*c.maisonAssur/100/12,taxe=c.maisonTaxe/12,entretien=prix*c.maisonEntretien/100/12;
 const apportTotal=apportBien+notaire+garantie;
 const moisTotal=mens+assur+taxe+entretien;
 return {prix,part,notaire,apportBien,pret,garantie,mens,assur,taxe,entretien,apportTotal,moisTotal,
  apportPart:apportTotal*part,moisPart:moisTotal*part,creditPart:(mens+assur)*part,
  coutCredit:mens*n-pret+assur*n,fin:ymAdd(c.maisonDate,n)};
}
/* surcoût mensuel du logement après l'achat : ta part de propriétaire, moins le loyer, plus l'APL perdue */
function maisonDelta(c,ym){
 if(!c.maisonOn||ym<c.maisonDate)return 0;
 const M=maison(c);
 return M.moisPart-c.cats.logement+c.apl;
}
/* ---- Hausse de loyer (s'arrête si tu achètes la maison), voiture, perte d'emploi ---- */
const loyerMois=(c,ym)=>c.loyerOn&&ym>=c.loyerDate&&!(c.maisonOn&&ym>=c.maisonDate)?c.loyerHausse:0;
const voitureMois=(c,ym)=>c.voitureOn&&ym>=c.voitureDate?c.voitureMois:0;
const voiturePonctuel=(c,ym)=>c.voitureOn&&ym===c.voitureDate?c.voiturePrix:0;
/* sans emploi : l'allocation remplace une part du salaire net, la prime d'activité s'arrête */
const chomActif=(c,ym)=>c.chomOn&&ym>=c.chomDate&&monthsBetween(c.chomDate,ym)<c.chomMois;
function chomPerte(c,ym){
 if(!chomActif(c,ym))return 0;
 const sal=c.salOn&&ym>=c.salDate?c.salMontant:salaryAt(c,ym);
 const prime=c.primeOn&&ym>=c.primeDebut&&(ym<=c.finAlt||c.primeApres)?c.prime:0;
 return sal*(1-c.chomTaux/100)+prime;
}
/* intérêts du LEP comptés en euros d'aujourd'hui : taux du LEP moins l'inflation */
const lepReel=c=>(1+(c.lepTaux||0)/100)/(1+(c.inflation??2)/100)-1;
/* ---- Dépenses moyen terme : une fois, ou chaque année le même mois, payées par une enveloppe du Livret A ---- */
const depOcc=(x,ym)=>x.montant>0&&(x.mois===ym||(x.annuel&&ym>x.mois&&ym.slice(5)===x.mois.slice(5)));
const depMTAt=(c,ym,env)=>(c.depMT||[]).reduce((a,x)=>a+((!env||x.env===env)&&depOcc(x,ym)?x.montant:0),0);
/* le solde du Livret A réparti entre les enveloppes, au prorata des virements */
function envSplit(c,total){const t=envTotal(c),o={};ENV.forEach(([k])=>{o[k]=t>0?total*(c.pots[k]||0)/t:total/ENV.length});return o}
/* ---- 2e enfant : mêmes coûts par âge et même part que le premier, allocations familiales dès 2 enfants ---- */
const enfant2Cfg=c=>Object.assign({},c,{enfantOn:!!c.enfant2On,enfantDate:c.enfant2Date});
const ALLOC_2=152.25;
const allocFam=(c,ym)=>c.enfant2On&&c.enfantOn&&ym>=c.enfant2Date&&monthsBetween(c.enfantDate,ym)<240?ALLOC_2*c.enfantPart/100:0;
const enfantsMois=(c,ym)=>enfantMois(c,ym)+enfantMois(enfant2Cfg(c),ym)-allocFam(c,ym);
const enfantsPonctuel=(c,ym)=>enfantPonctuel(c,ym)+enfantPonctuel(enfant2Cfg(c),ym);
/* ---- Mariage ou PACS : ta part du coût, payée par le PEA puis le matelas ---- */
const mariageOut=(c,ym)=>c.mariageOn&&ym===c.mariageDate?c.mariageCout*c.mariagePart/100:0;
/* ---- Investissement locatif : prêt, loyer perçu moins les charges ---- */
function locatif(c){
 const prix=c.locPrix,apportBien=prix*c.locApport/100,notaire=prix*c.locNotaire/100;
 const pret=Math.max(0,prix-apportBien),garantie=pret*c.maisonGarantie/100;
 const n=c.locDuree*12,t=c.locTaux/100/12;
 const mens=pret===0?0:t===0?pret/n:pret*t/(1-Math.pow(1+t,-n));
 const assur=pret*c.locAssur/100/12,loyerNet=c.locLoyer*(1-c.locCharges/100);
 return {prix,apportBien,notaire,pret,garantie,mens,assur,n,loyerNet,apportTotal:apportBien+notaire+garantie,cash:loyerNet-mens-assur,coutCredit:mens*n-pret+assur*n,fin:ymAdd(c.locDate,n)};
}
/* ce que le locatif te coûte chaque mois (négatif : il te rapporte), à partir du mois qui suit l'achat */
const locMois=(c,ym)=>{if(!c.locOn)return 0;const k=monthsBetween(c.locDate,ym);if(k<1)return 0;const L=locatif(c);return k<=L.n?-L.cash:-L.loyerNet};
const locOut=(c,ym)=>c.locOn&&ym===c.locDate?locatif(c).apportTotal:0;
/* taux d'endettement à une date : crédits / (salaire + 70 % des loyers perçus), comme les banques */
const salAt=(c,ym)=>c.salOn&&ym>=c.salDate?c.salMontant:salaryAt(c,ym);
function endettement(c,ym){let cr=0,rev=salAt(c,ym);if(c.maisonOn&&c.maisonDate<=ym)cr+=maison(c).creditPart;if(c.locOn&&c.locDate<=ym){const L=locatif(c);cr+=L.mens+L.assur;rev+=0.7*c.locLoyer}return {eff:cr/Math.max(1,rev)*100,cr,rev}}
/* dépenses mensuelles du moment, pour l'objectif du matelas */
function depensesAt(c,ym){
 const M=c.maisonOn&&ym>=c.maisonDate?maison(c):null;
 return depTotal(c)+enfantsMois(c,ym)+(M?M.moisPart-c.cats.logement:0)+loyerMois(c,ym)+voitureMois(c,ym)+Math.max(0,locMois(c,ym));
}
const cibleAt=(c,ym)=>Math.round((c.cibleMois||3)*depensesAt(c,ym)/10)*10;
const peaOuvert=c=>c.debutPlan;

/* Simule mois par mois. Tout ce qui va au matelas (virement, aide, prime) le remplit jusqu'à la cible,
   le surplus part dans le PEA. Le dépôt non couvert par le Loca-Pass sort du matelas, le remboursement aussi. */
function project(c,o){
 o=o||{};
 const st=o.start||{ym:c.debutPlan,matelas:c.soldeMatelas,pea:c.soldePea,livret:c.soldeLivret};
 const n=o.n||N,extra=o.extra||0;
 const lp=c.locapass?Math.min(c.depot,1200):0,avance=Math.max(0,c.depot-lp),rep=lp/25;
 const r=Math.pow(1+(c.rendement||0)/100,1/12)-1;
 const M=c.maisonOn?maison(c):null;
 const rl=lepReel(c)/12;
 let m=st.matelas,p=st.pea,pr=st.pea,l=st.livret,reach=null,reachIdx=-1,deficit=null,apport=null,secR=0,intCum=0;
 const already=m>=cibleAt(c,st.ym)-0.005,rows=[],bigs=[],eb=envSplit(c,st.livret);
 for(let i=0;i<n;i++){
  const ym=ymAdd(st.ym,i),cible=cibleAt(c,ym);
  const int=m>0?m*rl:0;intCum+=int;
  const inflow=c.pots.matelas+extra+extraIn(c,ym)+int;
  let cost=0;
  if(ym===c.demenagement)cost+=avance;
  if(lp>0){const k=monthsBetween(c.demenagement,ym);if(k>=3&&k<28)cost+=rep}
  const scen=enfantsMois(c,ym)+enfantsPonctuel(c,ym)+maisonDelta(c,ym)+loyerMois(c,ym)+voitureMois(c,ym)+voiturePonctuel(c,ym)+chomPerte(c,ym)+locMois(c,ym);
  cost+=scen;
  const net=inflow-cost,m0=m,p0=p;let pe=c.pots.pea;
  /* déficit structurel : ce qui manque chaque mois, hors dépenses ponctuelles (dépôt, naissance) */
  const oneOff=(ym===c.demenagement?avance:0)+enfantsPonctuel(c,ym)+voiturePonctuel(c,ym)+chomPerte(c,ym),short=Math.max(0,-(net+oneOff+c.pots.pea));
  /* si l'objectif baisse (dépenses en baisse), le surplus du matelas part au PEA */
  if(m>cible+0.005){pe+=m-cible;m=cible}
  if(short>0.5&&deficit===null)deficit={ym,v:short};
  if(m>=cible-0.005){if(net>=0)pe+=net;else m+=net}
  else{const need=cible-m;if(net<=need)m+=net;else{m=cible;pe+=net-need}}
  /* dépenses moyen terme : chaque enveloppe paie les siennes, ce qui manque est pris sur le matelas */
  let depMat=0;const dep=depMTAt(c,ym);
  ENV.forEach(([k])=>{eb[k]+=(c.pots[k]||0)-depMTAt(c,ym,k);if(eb[k]<0){depMat-=eb[k];eb[k]=0}});
  m-=depMat;
  if(!already&&reach===null&&m>=cible-0.005){reach=ym;reachIdx=i}
  /* les 24 mois avant l'achat, l'apport est mis à l'abri petit à petit (vendu du PEA vers un livret) : cette part ne rapporte plus */
  if(M){const k=monthsBetween(ym,c.maisonDate);if(k>=1&&k<=24)secR=Math.min(Math.max(pr,0),Math.max(secR,M.apportPart*(25-k)/24))}
  p+=pe;pr=(pr-secR)*(1+r)+secR+pe;l=ENV.reduce((a,[k])=>a+eb[k],0);
  /* achat : l'apport sort du PEA, le reste éventuel du matelas */
  let out=0,manque=0;
  if(M&&ym===c.maisonDate){
   const need=M.apportPart,fromP=Math.min(Math.max(p,0),need);
   p-=fromP;pr=Math.max(0,pr-need);secR=0;manque=need-fromP;m-=manque;out=need;
   apport={ym,need,fromPea:fromP,fromMat:manque,peaAvant:p0+pe};
  }
  /* mariage, apport du locatif : sortent du PEA, le manque éventuel du matelas */
  let big=0,bigMat=0;
  [['mariage',mariageOut(c,ym)],['locatif',locOut(c,ym)]].forEach(([kind,need])=>{if(need<=0)return;
   const fromP=Math.min(Math.max(p,0),need),pv=p;p-=fromP;pr=Math.max(0,pr-need);m-=need-fromP;big+=need;bigMat+=need-fromP;
   bigs.push({ym,kind,need,fromPea:fromP,fromMat:need-fromP,peaAvant:pv})});
  rows.push({ym,matelas:m,pea:p,peaR:pr,livret:l,toPea:pe-(out-manque),toMat:m-m0,toLiv:envTotal(c),cible,scen,apport:out,short,int,intCum,secR,dep,depMat,big,bigMat,env:Object.assign({},eb)});
 }
 return {rows,reach,reachIdx,already,avance,lp,rep,start:st,deficit,apport,bigs,envStart:envSplit(c,st.livret)};
}
const latestBal=()=>S.bal.length?S.bal[S.bal.length-1]:null;
function current(){
 const b=latestBal(),c=S.cfg;
 if(b)return Object.assign({real:true},b);
 return {real:false,date:null,matelas:c.soldeMatelas,pea:c.soldePea,livret:c.soldeLivret};
}
/* Prévision recalée sur le dernier solde saisi. */
function scenOverlay(c,ks){return ks.length===1?{keys:ks,name:scenName(c,ks[0]),col:SCEN.find(x=>x[0]===ks[0])[2]}:{keys:ks,name:ks.map(k=>scenName(c,k).replace(/ \(\+.*\)$/,'')).join(' + '),col:'--ink',dash:true}}
const SCEN=[['enfant','enfantOn','--c-enfant'],['maison','maisonOn','--c-maison'],['side','sideOn','--c-side'],['salaire','salOn','--c-sal2'],['loyer','loyerOn','--c-voyages'],['voiture','voitureOn','--c-env1'],['chomage','chomOn','--c-env4'],['enfant2','enfant2On','--c-enfant2'],['mariage','mariageOn','--c-mariage'],['locatif','locOn','--c-loc']];
const scenName=(c,k)=>k==='enfant2'?'2e enfant':k==='mariage'?'Mariage':k==='locatif'?'Locatif':k==='enfant'?'Enfant à '+(ymParts(c.enfantDate)[0]-c.enfantNaissance)+' ans':k==='maison'?(c.maisonSeul?'Maison seul':'Maison à deux'):k==='salaire'?'Salaire à '+money0(c.salMontant)+' dès '+ymShort(c.salDate):k==='loyer'?'Loyer +'+money0(c.loyerHausse):k==='voiture'?'Voiture':k==='chomage'?'Sans emploi '+c.chomMois+' mois':'Revenus en plus (+'+money0(sideTotal(c))+')';
function scenCfg(c,keys){return Object.assign({},c,{enfantOn:keys.includes('enfant'),maisonOn:keys.includes('maison'),sideOn:keys.includes('side')&&sideTotal(c)>0,salOn:keys.includes('salaire'),loyerOn:keys.includes('loyer'),voitureOn:keys.includes('voiture'),chomOn:keys.includes('chomage'),enfant2On:keys.includes('enfant2'),mariageOn:keys.includes('mariage'),locOn:keys.includes('locatif')})}
const baseCfg=c=>scenCfg(c,[]);
const activeScen=c=>SCEN.filter(([k,f])=>c[f]&&(k!=='side'||sideTotal(c)>0)).map(x=>x[0]);
/* Faisabilité d'un scénario : déficit mensuel, matelas épuisé, endettement, apport */
/* Ce qui change le mois où le déficit commence */
function deficitWhy(c,ym){
 const pv=ymAdd(ym,-1),out=[];
 const e0=enfantMois(c,pv),e1=enfantMois(c,ym);
 if(e1>e0+0.5){const age=Math.round(monthsBetween(c.enfantDate,ym)/12);out.push(e0===0?'ton enfant arrive, il te coûte environ '+money0(e1)+' par mois':'ton enfant a '+age+' ans : sa part passe de '+money0(e0)+' à '+money0(e1)+' par mois ('+(age>=12?'collège, lycée, loisirs, téléphone':age>=6?'école et activités':'école maternelle')+')')}
 const x0=extraIn(c,pv),x1=extraIn(c,ym);
 if(x1<x0-0.5){const t=[];if(pv<=c.mereFin&&ym>c.mereFin)t.push('l\'aide de '+perso('aideDe')+' s\'arrête');if(c.primeOn&&pv<=c.finAlt&&ym>c.finAlt&&!c.primeApres)t.push('la prime d\'activité s\'arrête');out.push((t.join(' et ')||'tes revenus baissent')+' : '+money0(x0-x1)+' de moins par mois')}
 const m0=maisonDelta(c,pv),m1=maisonDelta(c,ym);
 if(m1>m0+0.5)out.push('l\'achat de la maison fait monter ton logement de '+money0(m1-m0)+' par mois');
 {const c2=enfant2Cfg(c),f0=enfantMois(c2,pv),f1=enfantMois(c2,ym);if(f1>f0+0.5)out.push(f0===0?'ton 2e enfant arrive, il te coûte environ '+money0(f1-allocFam(c,ym))+' par mois'+(allocFam(c,ym)>0?', allocations familiales déduites':''):'ton 2e enfant grandit : sa part passe de '+money0(f0)+' à '+money0(f1)+' par mois')}
 if(locMois(c,ym)>locMois(c,pv)+0.5)out.push('ton investissement locatif te coûte '+money0(locMois(c,ym))+' par mois (crédit et charges, moins le loyer perçu)');
 if(loyerMois(c,ym)>loyerMois(c,pv)+0.5)out.push('ton loyer augmente de '+money0(c.loyerHausse)+' par mois');
 if(voitureMois(c,ym)>voitureMois(c,pv)+0.5)out.push('ta voiture coûte '+money0(c.voitureMois)+' par mois');
 return out.length?out.join(', et ')+'.':'';
}
function feasibility(c,keys,P){
 const cc=scenCfg(c,keys),msgs=[];let maxShort=0,first=null,neg=null;
 P.rows.forEach(r=>{if(r.short>0.5){if(!first)first=r.ym;maxShort=Math.max(maxShort,r.short)}if(r.matelas<-0.5&&!neg)neg=r.ym});
 if(first)msgs.push('À partir de '+ymLabel(first)+', tes dépenses dépassent tes rentrées : il manque jusqu\'à '+money0(maxShort)+' par mois. Avec tes revenus actuels, ce n\'est pas tenable sans hausse de salaire, revenu en plus ou baisse des dépenses.');
 if(first){const why=deficitWhy(cc,first);if(why)msgs.push('Pourquoi à ce moment-là : '+why)}
 if(neg)msgs.push('Ton matelas serait épuisé en '+ymLabel(neg)+'.');
 if(cc.locOn){const E=endettement(cc,cc.locDate);if(E.eff>35)msgs.push('Investissement locatif : taux d\'endettement de '+Math.round(E.eff)+' % à l\'achat, au-dessus des 35 % : la banque refuserait probablement le prêt.')}
 (P.bigs||[]).forEach(b=>{if(b.fromMat>0.5)msgs.push((b.kind==='mariage'?'Mariage':'Apport du locatif')+' : il manque '+money0(b.fromMat)+' sur le PEA en '+ymLabel(b.ym)+', pris sur le matelas.')});
 if(cc.maisonOn){const M=maison(cc),eff=endettement(cc,cc.maisonDate).eff;
  if(eff>35)msgs.push('Taux d\'endettement de '+Math.round(eff)+' % : au-dessus des 35 % exigés par les banques, le prêt serait probablement refusé.');
  if(P.apport&&P.apport.fromMat>0.5)msgs.push('Apport : il manque '+money0(P.apport.fromMat)+' sur le PEA en '+ymLabel(P.apport.ym)+', pris sur le matelas.');}
 return {ok:msgs.length===0,msgs,maxShort,first};
}
const HZ_FEAS=240;
/* Faisabilité jugée sur 20 ans, quel que soit l'horizon affiché */
function feasLong(c,keys,extra){const P=forecast(c,extra||0,HZ_FEAS,keys);return feasibility(c,keys,P)}
function bsearch(lo,hi,okFn,step){if(!okFn(hi))return null;if(okFn(lo))return lo;for(let i=0;i<30&&hi-lo>step;i++){const mid=(lo+hi)/2;if(okFn(mid))hi=mid;else lo=mid}return Math.ceil(hi/step)*step}
function levers(c,keys){
 const out=[],ok=(cc,x)=>feasLong(cc,keys,x).ok;
 const ex=bsearch(0,3000,x=>ok(c,x),10);
 if(ex!==null)out.push({ic:'up',col:'--c-side',t:'Mettre de côté '+money0(ex)+' de plus par mois, dès maintenant',s:"Avec un revenu à côté, ou en baissant un budget Bankin' de ce montant."});
 const sal=bsearch(c.salaireApres,c.salaireApres+5000,v=>ok(Object.assign({},c,{salaireApres:v}),0),10);
 if(sal!==null&&sal>c.salaireApres)out.push({ic:'briefcase',col:'--c-sal',t:'Viser '+money0(sal)+' net par mois après l\'alternance',s:'Au lieu de '+money0(c.salaireApres)+'. Tu en épargnes la moitié de la hausse, comme le veut la règle 6.'});
 if(keys.includes('maison')){
  /* prix maximal finançable : on cherche la limite entre faisable et non faisable */
  let lo=20000,hi=c.maisonPrix;
  if(ok(Object.assign({},c,{maisonPrix:lo}),0)){for(let i=0;i<30&&hi-lo>1000;i++){const mid=(lo+hi)/2;if(ok(Object.assign({},c,{maisonPrix:mid}),0))lo=mid;else hi=mid}
   out.push({ic:'home',col:'--c-maison',t:'Ou viser un bien d\'environ '+money0(Math.floor(lo/1000)*1000)+' au lieu de '+money0(c.maisonPrix),s:'Même apport en pourcentage, même prêt, même date.'})}
  for(let k=3;k<=120;k+=3){const d=ymAdd(c.maisonDate,k);if(ok(Object.assign({},c,{maisonDate:d}),0)){out.push({ic:'calendar',col:'--c-maison',t:'Ou décaler l\'achat à '+ymLabel(d),s:'Ton PEA a le temps de réunir l\'apport.'});break}}
 }
 if(!out.length)out.push({ic:'alert',col:'--bad',t:'Hors de portée avec ces hypothèses',s:'Même avec 3 000 € de plus par mois. Revois le projet dans Réglages.'});
 return out;
}
function forecast(c,extra,horizon,keys){
 c=scenCfg(c,keys||[]);
 const b=latestBal();
 if(!b)return project(c,{extra,n:horizon||N});
 const bym=b.date.slice(0,7),ym=bym<c.debutPlan?c.debutPlan:ymAdd(bym,1);
 const n=horizon||Math.max(12,monthsBetween(ym,ymAdd(c.debutPlan,N-1))+1);
 return project(c,{extra,n,start:{ym,matelas:b.matelas,pea:b.pea,livret:b.livret}});
}
function planAt(P,c,iso){
 const ym=iso.slice(0,7),k=monthsBetween(c.debutPlan,ym);
 if(k<0)return c.soldeMatelas;
 if(k>=P.rows.length)return P.rows[P.rows.length-1].matelas;
 const prev=k===0?c.soldeMatelas:P.rows[k-1].matelas,cur=P.rows[k].matelas;
 return prev+(cur-prev)*(Number(iso.slice(8,10))/daysIn(ym));
}
function isFull(c,ym,F){
 c=baseCfg(c);
 if(current().matelas>=cibleAt(c,ym)-0.005)return true;
 F=F||forecast(c);
 return F.already||(F.reach!==null&&ym>F.reach);
}
const afterFull=P=>{if(P.reachIdx>=0&&P.reachIdx+1<P.rows.length)return P.rows[P.reachIdx+1].toPea;const c=S.cfg;return c.pots.pea+c.pots.matelas+c.mere+(c.primeOn?c.prime:0)};
function monthFlows(c,ym,full){
 c=baseCfg(c);
 const lpc=lpCostAt(c,ym),dep=depTotal(c)+lpc,xin=extraIn(c,ym),libre=capacity(c)-allocated(c);
 const toM=full?0:c.pots.matelas+xin-lpc,toP=c.pots.pea+(full?c.pots.matelas+xin-lpc:0);
 const items=[
  {k:'dep',n:lpc>0.5?"Dépenses et Loca-Pass":"Dépenses (Bankin')",v:dep,col:'--c-dep'},
  {k:'matelas',n:'Matelas',v:toM,col:'--c-matelas'},
  {k:'pea',n:'PEA',v:toP,col:'--c-pea'},
  ...ENV.map(([k,n,col])=>({k,n,v:c.pots[k],col}))
 ];
 if(libre>0.5)items.push({k:'libre',n:'Non réparti',v:libre,col:'--faint'});
 return {items:items.filter(i=>i.v>0),revenus:c.salaire+c.apl+xin,epargne:toM+toP+envTotal(c),longTerme:toM+toP,env:envTotal(c),libre};
}

