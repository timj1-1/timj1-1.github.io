/* Modèle et calculs : dépenses, scénarios, projection mois par mois, faisabilité */
'use strict';
/* ---------- modèle ---------- */
const depTotal=c=>Object.values(c.cats).reduce((a,b)=>a+b,0);
/* L'objectif du matelas suit les dépenses : X mois de dépenses, arrondi à 10 €. */
function syncCible(c){c.cible=Math.round((c.cibleMois||3)*depTotal(c)/10)*10;return c}
const ENV=[['voyages','Voyages et week-ends','--c-env1','voyages'],['trains','Trains vers le Sud','--c-env2','train'],['speciaux','Mois spéciaux','--c-env3','speciaux'],['equipement','Équipement et imprévus','--c-env5','bag']];
const envTotal=c=>ENV.reduce((a,[k])=>a+(c.pots[k]||0),0);
const envOf=k=>ENV.find(e=>e[0]===k)||ENV[0],envName=k=>envOf(k)[1];
const allocated=c=>Object.values(c.pots).reduce((a,b)=>a+b,0);
const capacity=c=>c.salaire+c.apl-depTotal(c);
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
/* ---- Après l'alternance : APL, prime d'activité et impôt estimés selon le salaire net de CDI ----
   Barèmes 2026, personne seule sans enfant. Ce sont des ordres de grandeur, à vérifier sur caf.fr et impots.gouv.fr. */
/* impôt sur le revenu par mois (prélèvement à la source) : net imposable ≈ net + 3,7 % (CSG et CRDS non déductibles),
   abattement de 10 %, barème des revenus 2025, décote des célibataires */
function impotEst(net){
 const r=Math.max(0,net)*12*1.037*0.9;
 const T=[[11600,0],[29579,0.11],[84577,0.30],[181917,0.41],[Infinity,0.45]];
 let b=0,lo=0;T.forEach(([hi,t])=>{if(r>lo)b+=(Math.min(r,hi)-lo)*t;lo=hi});
 if(b<1982)b=Math.max(0,b-(897-0.4525*b));
 return Math.round(b/12);
}
/* prime d'activité : montant forfaitaire + 61 % des revenus d'activité + bonification − ressources (forfait logement si APL) */
function primeEst(net,apl){
 const MF=638.28,FL=76.59,bon=net<=709.18?0:net>=1658.76?240.63:240.63*(net-709.18)/(1658.76-709.18);
 const v=MF+0.61*net+bon-Math.max(MF,net+(apl>0?FL:0));
 return v<15?0:Math.round(v);
}
/* APL : baisse d'environ 30 % de la hausse des revenus imposables. Le salaire d'un apprenti n'est pas imposable
   jusqu'au SMIC annuel (21 876 € en 2026), donc presque tout le salaire de CDI compte comme une hausse. */
const SMIC_AN=21876;
const imposableAlt=c=>Math.max(0,c.salaire*12*1.037-SMIC_AN)*0.9/12;
const aplEst=(c,net)=>Math.max(0,Math.round(c.apl-0.3*Math.max(0,net*1.037*0.9-imposableAlt(c))));
const aplApresOf=c=>c.aplApres??aplEst(c,c.salaireApres);
const primeApresOf=c=>c.primeOn&&c.primeApres?c.primeApresM??primeEst(c.salaireApres,aplApresOf(c)):0;
const impotOf=c=>c.impotApres??impotEst(c.salaireApres);
const mereAt=(c,ym)=>ym<=c.mereFin?c.mere:0;
const aplAt=(c,ym)=>ym<=c.finAlt?c.apl:aplApresOf(c);
const primeAt=(c,ym)=>c.primeOn&&ym>=c.primeDebut?(ym<=c.finAlt?c.prime:primeApresOf(c)):0;
const impotAt=(c,ym)=>ym<=c.finAlt?0:impotOf(c);
/* ce qui reste vraiment pour vivre et épargner : salaire, aides, aide familiale, moins l'impôt */
const revenuAt=(c,ym)=>salaryAt(c,ym)+aplAt(c,ym)+mereAt(c,ym)+primeAt(c,ym)-impotAt(c,ym);
/* Règle de la moitié (règle 6), calculée sur ce qui reste après aides et impôt : la moitié d'une hausse va à ton
   train de vie, l'autre à l'épargne ; une baisse est prise en entier sur l'épargne. */
const trainDeVie=c=>Math.max(0,revenuAt(c,ymAdd(c.finAlt,1))-revenuAt(c,c.finAlt))/2;
/* ce que le CDI ajoute chaque mois à l'épargne, par rapport au salaire et à l'APL de l'alternance (prime et aide familiale à part) */
const bonusApres=c=>c.salaireApres+aplApresOf(c)-impotOf(c)-c.salaire-c.apl-trainDeVie(c);
/* variation de ce qui reste quand le salaire de CDI passe de s0 à s1 : impôt, prime et APL suivent */
function netDelta(c,s1,s0){
 const a0=aplEst(c,s0),a1=aplEst(c,s1),pr=c.primeOn&&c.primeApres?primeEst(s1,a1)-primeEst(s0,a0):0;
 return s1-s0+(a1-a0)+pr-(impotEst(s1)-impotEst(s0));
}
/* salaire au moment de l'achat de la maison, changement de salaire compris : sert au taux d'endettement */
const salMaison=c=>c.salOn&&c.maisonDate>=c.salDate?c.salMontant:salaryAt(c,c.maisonDate);
function salDelta(c,ym){if(!c.salOn||ym<c.salDate)return 0;const d=ym>c.finAlt?netDelta(c,c.salMontant,c.salaireApres):c.salMontant-salaryAt(c,ym);return d>=0?d*c.salPart/100:d}
const extraIn=(c,ym)=>revPerso(c,ym)+side(c,ym)+salDelta(c,ym)+mereAt(c,ym)+primeAt(c,ym)+(ym>c.finAlt?bonusApres(c):0);
/* dépenses uniques du mois, prises sur ce qui devait partir vers le matelas */
const onceAt=(c,ym)=>(c.ponctuel||[]).reduce((a,x)=>a+(x.ym===ym?x.montant:0),0);
const lpCostAt=(c,ym)=>{if(!c.locapass)return 0;const k=monthsBetween(c.demenagement,ym);return k>=3&&k<28?Math.min(c.depot,1200)/25:0};
const refYm=()=>{const n=ymNow();return n<S.cfg.debutPlan?S.cfg.debutPlan:n};

/* ---- Projet enfant : coût mensuel (ta part) selon l'âge, et dépense de naissance ---- */
/* d : date d'arrivée (le 2e enfant passe la sienne, sans recopier tous les réglages) */
function enfantMois(c,ym,on=c.enfantOn,d=c.enfantDate){
 if(!on||ym<d)return 0;
 const age=monthsBetween(d,ym)/12,k=c.enfantCouts;
 const tot=age<3?k.b0:age<6?k.b3:age<12?k.b6:k.b12;
 return tot*c.enfantPart/100;
}
/* « Enfant à 32 ans » si l'année de naissance est connue, sinon « Enfant en 2032 » */
const enfantAge=c=>c.enfantNaissance>1900?ymParts(c.enfantDate)[0]-c.enfantNaissance:null;
const enfantTitre=(c,pre)=>{const a=enfantAge(c);return pre+(a!==null?' à '+a+' ans':' en '+ymParts(c.enfantDate)[0])};
const ENFANT_NAISSANCE=2000,PRIME_NAISSANCE=1093;
function enfantPonctuel(c,ym,on=c.enfantOn,d=c.enfantDate){
 if(!on||ym!==d)return 0;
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
 return M.moisPart-c.cats.logement+aplAt(c,ym);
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
 return sal*(1-c.chomTaux/100)+primeAt(c,ym);
}
/* intérêts du LEP comptés en euros d'aujourd'hui : taux du LEP moins l'inflation */
const lepReel=c=>(1+(c.lepTaux||0)/100)/(1+(c.inflation??2)/100)-1;
/* Bouton « après inflation » de la Projection : coché (par défaut), tout est en euros d'aujourd'hui et les taux sont
   diminués de l'inflation ; décoché, on prend les taux affichés (PEA avant inflation, LEP à son taux). */
const avecInfl=()=>typeof S==='undefined'||S.infl!==false;
const rendUse=c=>avecInfl()?(c.rendement||0):nominalOf(c);
const lepUse=c=>avecInfl()?lepReel(c):(c.lepTaux||0)/100;
const rendTxt=c=>pct1(rendUse(c))+' % par an'+(avecInfl()?' après inflation':', sans déduire l\'inflation');
/* ---- Dépenses moyen terme : une fois, ou chaque année le même mois, payées par une enveloppe du Livret A ---- */
/* fréquence en mois : 0 une fois, 12 chaque année, 24 tous les 2 ans (annuel : ancien format) */
const freqOf=x=>x.freq||(x.annuel?12:0);
const FREQ=[[0,'Une fois'],[12,'Chaque année'],[24,'Tous les 2 ans']];
const freqTxt=x=>{const f=freqOf(x);return f===12?'chaque année':f===24?'tous les 2 ans':''};
const depOcc=(x,ym)=>{if(!(x.montant>0))return false;if(x.mois===ym)return true;const f=freqOf(x);return f>0&&ym>x.mois&&monthsBetween(x.mois,ym)%f===0};
/* ---- Contrôle des enveloppes : prévu sur un an (une fois : si elle tombe dans les 12 mois ; tous les 2 ans : la moitié),
   montant conseillé = prévu / 12 + 10 % ; Équipement et imprévus reçoit ce qui reste de l'ancien total ---- */
function envCheck(c,r0){
 r0=r0||refYm();
 const prevu={};ENV.forEach(([k])=>{prevu[k]=0});
 (c.depMT||[]).forEach(x=>{if(!(x.montant>0)||!(x.env in prevu))return;const f=freqOf(x);
  if(f)prevu[x.env]+=x.montant*12/f;else{const k=monthsBetween(r0,x.mois);if(k>=0&&k<12)prevu[x.env]+=x.montant}});
 const rows=ENV.map(([k,n])=>{const verse=(c.pots[k]||0)*12,cons=k==='equipement'?null:Math.ceil(prevu[k]/12*1.1);
  return {k,n,verse,prevu:prevu[k],cons,manque:Math.max(0,prevu[k]-verse)}});
 const tot=envTotal(c),somme=rows.reduce((a,r)=>a+(r.cons||0),0),eq=rows.find(r=>r.k==='equipement');
 eq.cons=Math.max(0,tot-somme,Math.ceil(eq.prevu/12*1.1));
 const nouveau=somme+eq.cons;
 return {rows,tot,nouveau,diff:nouveau-tot,manque:rows.filter(r=>r.manque>0.5)};
}
const depMTAt=(c,ym,env)=>(c.depMT||[]).reduce((a,x)=>a+((!env||x.env===env)&&depOcc(x,ym)?x.montant:0),0);
/* le solde du Livret A réparti entre les enveloppes, au prorata des virements */
function envSplit(c,total){const t=envTotal(c),o={};ENV.forEach(([k])=>{o[k]=t>0?total*(c.pots[k]||0)/t:total/ENV.length});return o}
/* ---- 2e enfant : mêmes coûts par âge et même part que le premier, allocations familiales dès 2 enfants ---- */
const enfant2Cfg=c=>Object.assign({},c,{enfantOn:!!c.enfant2On,enfantDate:c.enfant2Date});
const ALLOC_2=152.25;
const allocFam=(c,ym)=>c.enfant2On&&c.enfantOn&&ym>=c.enfant2Date&&monthsBetween(c.enfantDate,ym)<240?ALLOC_2*c.enfantPart/100:0;
const enfantsMois=(c,ym)=>enfantMois(c,ym)+enfantMois(c,ym,!!c.enfant2On,c.enfant2Date)-allocFam(c,ym);
const enfantsPonctuel=(c,ym)=>enfantPonctuel(c,ym)+enfantPonctuel(c,ym,!!c.enfant2On,c.enfant2Date);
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
 const r=Math.pow(1+rendUse(c)/100,1/12)-1;
 const M=c.maisonOn?maison(c):null;
 const rl=lepUse(c)/12;
 let pee=M&&c.maisonPee?c.peeSolde||0:0,m=st.matelas,p=st.pea,pr=st.pea,l=st.livret,reach=null,reachIdx=-1,deficit=null,apport=null,secR=0,intCum=0;
 const already=m>=cibleAt(c,st.ym)-0.005,rows=[],bigs=[],eb=envSplit(c,st.livret);
 for(let i=0;i<n;i++){
  const ym=ymAdd(st.ym,i),cible=cibleAt(c,ym);
  const int=m>0?m*rl:0;intCum+=int;
  const inflow=c.pots.matelas+extra+extraIn(c,ym)+int;
  const once=onceAt(c,ym);let cost=once;
  if(ym===c.demenagement)cost+=avance;
  if(lp>0){const k=monthsBetween(c.demenagement,ym);if(k>=3&&k<28)cost+=rep}
  const scen=enfantsMois(c,ym)+enfantsPonctuel(c,ym)+maisonDelta(c,ym)+loyerMois(c,ym)+voitureMois(c,ym)+voiturePonctuel(c,ym)+chomPerte(c,ym)+locMois(c,ym);
  cost+=scen;
  const net=inflow-cost,m0=m,p0=p;let pe=c.pots.pea;
  /* déficit structurel : ce qui manque chaque mois, hors dépenses ponctuelles (dépôt, naissance) */
  const oneOff=once+(ym===c.demenagement?avance:0)+enfantsPonctuel(c,ym)+voiturePonctuel(c,ym)+chomPerte(c,ym),short=Math.max(0,-(net+oneOff+c.pots.pea));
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
  /* le PEE (si compté) grossit au même rendement, avec les versements de l'année, et paie l'apport en premier */
  if(M&&c.maisonPee&&ym<=c.maisonDate)pee=pee*(1+r)+(c.peeAn||0)/12;
  if(M){const k=monthsBetween(ym,c.maisonDate);if(k>=1&&k<=24)secR=Math.min(Math.max(pr,0),Math.max(secR,Math.max(0,M.apportPart-pee)*(25-k)/24))}
  p+=pe;pr=(pr-secR)*(1+r)+secR+pe;l=ENV.reduce((a,[k])=>a+eb[k],0);
  /* achat : l'apport sort du PEA, le reste éventuel du matelas */
  let out=0,manque=0;
  if(M&&ym===c.maisonDate){
   const need=M.apportPart,fromE=Math.min(pee,need),need2=need-fromE,fromP=Math.min(Math.max(p,0),need2);
   pee-=fromE;p-=fromP;pr=Math.max(0,pr-need2);secR=0;manque=need2-fromP;m-=manque;out=need2;
   apport={ym,need,fromPee:fromE,fromPea:fromP,fromMat:manque,peaAvant:p0+pe};
  }
  /* mariage, apport du locatif : sortent du PEA, le manque éventuel du matelas */
  let big=0,bigMat=0;
  [['mariage',mariageOut(c,ym)],['locatif',locOut(c,ym)]].forEach(([kind,need])=>{if(need<=0)return;
   const fromP=Math.min(Math.max(p,0),need),pv=p;p-=fromP;pr=Math.max(0,pr-need);m-=need-fromP;big+=need;bigMat+=need-fromP;
   bigs.push({ym,kind,need,fromPea:fromP,fromMat:need-fromP,peaAvant:pv})});
  rows.push({ym,matelas:m,pea:p,peaR:pr,livret:l,toPea:pe-(out-manque),toMat:m-m0,toLiv:envTotal(c),cible,scen,apport:out,short,int,intCum,secR,dep,depMat,big,bigMat,pee,env:Object.assign({},eb)});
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
const scenName=(c,k)=>k==='enfant2'?'2e enfant':k==='mariage'?'Mariage':k==='locatif'?'Locatif':k==='enfant'?enfantTitre(c,'Enfant'):k==='maison'?(c.maisonSeul?'Maison seul':'Maison à deux'):k==='salaire'?'Salaire à '+money0(c.salMontant)+' dès '+ymShort(c.salDate):k==='loyer'?'Loyer +'+money0(c.loyerHausse):k==='voiture'?'Voiture':k==='chomage'?'Sans emploi '+c.chomMois+' mois':'Revenus en plus (+'+money0(sideTotal(c))+')';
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
 if(x1<x0-0.5){const t=[];if(pv<=c.mereFin&&ym>c.mereFin)t.push('l\'aide de '+perso('aideDe')+' s\'arrête');if(pv<=c.finAlt&&ym>c.finAlt){if(c.primeOn&&!c.primeApres)t.push('la prime d\'activité s\'arrête');if(impotOf(c)>0)t.push('l\'impôt sur le revenu commence');if(aplApresOf(c)<c.apl)t.push('l\'APL baisse')}out.push((t.join(' et ')||'tes revenus baissent')+' : '+money0(x0-x1)+' de moins par mois')}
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
/* ---- Leviers : chaque levier suffit seul à rendre le projet finançable. Classés du plus simple au plus exigeant ---- */
const DATE_KEYS=[['maison','maisonDate','la maison'],['enfant','enfantDate','l\'enfant'],['enfant2','enfant2Date','le 2e enfant'],['mariage','mariageDate','le mariage'],['locatif','locDate','le locatif'],['voiture','voitureDate','la voiture']];
const FLEX_CATS=['loisirs','achats','alim','divers','abo'];
/* où trouver x € par mois dans les budgets souples, sans couper plus d'un tiers d'une catégorie */
function budgetCuts(c,x){
 const out=[];let left=x;
 FLEX_CATS.map(k=>[k,c.cats[k]||0]).sort((a,b)=>b[1]-a[1]).forEach(([k,v])=>{if(left<5)return;const cut=Math.min(left,Math.floor(v/3/5)*5);if(cut>=5){out.push([k,v,cut]);left-=cut}});
 return {out,left:Math.max(0,left)};
}
const catName=k=>(CATS.find(x=>x[0]===k)||[k,k])[1];
const duree=k=>k<12?k+' mois':k%12===0?(k/12)+(k===12?' an':' ans'):Math.floor(k/12)+' an'+(k>=24?'s':'')+' et '+(k%12)+' mois';
/* ce que change le levier, en chiffres : endettement, mensualité, matelas au plus bas */
function levEffect(c,keys,x){
 const cc=scenCfg(c,keys),P=forecast(c,x||0,HZ_FEAS,keys),t=[];
 if(cc.maisonOn){const M=maison(cc);t.push('endettement à '+Math.round(endettement(cc,cc.maisonDate).eff)+' %, crédit de '+money0(M.creditPart)+' par mois pour toi');
  if(P.apport)t.push('apport de '+money0(P.apport.need)+' couvert par ton PEA')}
 if(cc.locOn)t.push('endettement du locatif à '+Math.round(endettement(cc,cc.locDate).eff)+' %');
 const from=P.rows.findIndex(r=>r.short>0.5||r.scen>0.5),rs=from>0?P.rows.slice(from):P.rows;
 const low=rs.reduce((a,r)=>r.matelas<a.matelas?r:a,rs[0]);
 if(!cc.maisonOn||t.length<2)t.push('aucun mois dans le rouge, ton matelas ne descend pas sous '+money0(Math.max(0,low.matelas))+(low.ym!==P.rows[0].ym?' ('+ymShort(low.ym)+')':''));
 return 'Effet : '+t.join(', ')+'.';
}
/* salaire net mensuel à partir duquel l'endettement passe sous 35 % */
const salPour35=c=>Math.ceil(maison(c).creditPart/0.35/10)*10;
/* prix maximal pour rester à 35 % d'endettement avec un salaire donné : le crédit est proportionnel au prix */
const prixPour35=(c,sal)=>{const cp=maison(Object.assign({},c,{maisonPrix:100000})).creditPart;return cp>0?Math.floor(0.35*sal/cp*100000/1000)*1000:0};
function levers(c,keys){
 const out=[],ok=(cc,x)=>feasLong(cc,keys,x||0).ok,with_=o=>Object.assign({},c,o);
 const cc=scenCfg(c,keys),both=cc.maisonOn&&!cc.maisonSeul&&cc.maisonPart===50;
 /* 1. une dépense moyen terme en moins : la plus petite qui suffit */
 (c.depMT||[]).map((x,i)=>({x,i,tot:freqOf(x)?x.montant*240/freqOf(x):x.montant})).filter(o=>o.x.montant>0).sort((a,b)=>a.tot-b.tot).some(({x,i})=>{
  const c2=with_({depMT:c.depMT.filter((_,j)=>j!==i)});if(!ok(c2))return false;
  out.push({ic:'minus',col:'--c-speciaux',e:1,t:'Renoncer à « '+x.nom+' » ('+money0(x.montant)+(freqOf(x)?' '+freqTxt(x):' en '+ymLabel(x.mois))+')',s:'Dans Projection, carte Moyen terme. C\'est la plus petite dépense prévue dont l\'absence suffit.',fx:levEffect(c2,keys)});return true});
 /* 2. virer vers le matelas une partie des enveloppes du Livret A */
 const et=envTotal(c);
 if(et>0){const v=bsearch(0,et,x=>{const p=Object.assign({},c.pots);ENV.forEach(([k])=>{p[k]=(c.pots[k]||0)*(1-x/et)});p.matelas=c.pots.matelas+x;return ok(with_({pots:p}))},10);
  if(v!==null&&v>0&&v<=et){const p=Object.assign({},c.pots);ENV.forEach(([k])=>{p[k]=(c.pots[k]||0)*(1-v/et)});p.matelas=c.pots.matelas+v;
   out.push({ic:'flow',col:'--c-matelas',e:2+v/et*2,t:'Verser '+money0(v)+' de moins par mois sur le Livret A, et autant sur le matelas',s:'Tes enveloppes passent de '+money0(et)+' à '+money0(et-v)+' par mois (Réglages, Virements) : moins de voyages et de trains, mais pas de nouvelle dépense.',fx:levEffect(with_({pots:p}),keys)})}}
 /* 3. mettre de côté plus chaque mois, en disant où le prendre */
 const ex=bsearch(0,3000,x=>ok(c,x),10);
 if(ex!==null&&ex>0){const B=budgetCuts(c,ex);
  out.push({ic:'up',col:'--c-side',e:2+ex/60,t:'Mettre de côté '+money0(ex)+' de plus par mois, dès maintenant',
   s:(B.out.length?'Par exemple '+B.out.map(([k,v,cut])=>catName(k)+' '+money0(v)+' → '+money0(v-cut)).join(', '):'')+(B.left>0?(B.out.length?', et ':'')+money0(B.left)+' de revenu à côté (missions, revente)':'')+'.',fx:levEffect(c,keys,ex)})}
 /* 4. décaler le projet : plus de temps pour réunir l'apport, ou un salaire plus haut à la date */
 DATE_KEYS.filter(([k])=>keys.includes(k)).forEach(([k,f,nom])=>{
  const at=d=>with_({[f]:ymAdd(c[f],Math.round(d/3)*3)}),d=bsearch(3,120,x=>ok(at(x)),3);
  if(d!==null){const c2=at(d);out.push({ic:'calendar',col:'--c-maison',e:2.5+d/12,t:'Décaler '+nom+' de '+duree(d)+', à '+ymLabel(c2[f]),s:k==='maison'?'Ton PEA a le temps de réunir l\'apport.':'Le temps de remplir le matelas et le PEA avant.',fx:levEffect(c2,keys)})}});
 /* 5. un bien moins cher */
 if(cc.maisonOn){let lo=20000,hi=c.maisonPrix;
  if(ok(with_({maisonPrix:lo}))){for(let i=0;i<30&&hi-lo>100;i++){const mid=(lo+hi)/2;if(ok(with_({maisonPrix:mid})))lo=mid;else hi=mid}
   const px=Math.floor(lo/1000)*1000;
   out.push({ic:'home',col:'--c-maison',e:3+(1-px/c.maisonPrix)*4,t:'Viser un bien d\'environ '+money0(px)+' au lieu de '+money0(c.maisonPrix),s:'Avec tes revenus prévus, même date, même apport en pourcentage. '+money0(c.maisonPrix-px)+' de moins.',fx:levEffect(with_({maisonPrix:px}),keys)})}}
 /* 6. un salaire plus haut : celui du changement de salaire s'il est coché, sinon celui d'après l'alternance */
 const sk=keys.includes('salaire')?'salMontant':'salaireApres',s0=c[sk];
 const sal=bsearch(s0,s0+5000,v=>ok(with_({[sk]:v})),10);
 if(sal!==null&&sal>s0){
  const s35=cc.maisonOn?salPour35(cc):0;
  out.push({ic:'briefcase',col:'--c-sal',e:3+(sal-s0)/400,t:'Viser '+money0(sal)+' net par mois'+(both?' chacun':'')+(sk==='salMontant'?' dès '+ymLabel(c.salDate):' après l\'alternance'),
   s:'Au lieu de '+money0(s0)+' (+'+money0(sal-s0)+', soit +'+Math.round((sal/s0-1)*100)+' %).'+(cc.maisonOn?(s35>=sal-10?' C\'est le seuil des 35 % d\'endettement que demandent les banques.':' Pour la banque seule, '+money0(s35)+(both?' chacun':'')+' suffiraient (35 % d\'endettement) ; le reste sert à tenir ton budget.'):'')+(both?' Hypothèse : ta ou ton partenaire gagne autant et paie la moitié.':''),fx:levEffect(with_({[sk]:sal}),keys)});
  /* 7. un mélange : un salaire à mi-chemin et le prix qui va avec */
  if(cc.maisonOn){const mid=Math.round((s0+sal)/2/50)*50;let lo=20000,hi=c.maisonPrix;const c3=with_({[sk]:mid});
   if(mid>s0&&mid<sal&&ok(Object.assign({},c3,{maisonPrix:lo}))){for(let i=0;i<30&&hi-lo>100;i++){const m2=(lo+hi)/2;if(ok(Object.assign({},c3,{maisonPrix:m2})))lo=m2;else hi=m2}
    const px=Math.floor(lo/1000)*1000;
    if(px>=c.maisonPrix*0.6)out.push({ic:'sparkle',col:'--accent',e:4+(sal-s0)/400,t:'Un mélange : '+money0(mid)+' net'+(both?' chacun':'')+' et un bien à '+money0(px),s:'Moitié du chemin sur le salaire, le reste sur le prix.',fx:levEffect(Object.assign({},c3,{maisonPrix:px}),keys)})}}
 }
 out.sort((a,b)=>a.e-b.e);
 const top=out.slice(0,5);
 if(top.length)top[0].tag='Le plus simple';
 if(!top.length)top.push({ic:'alert',col:'--bad',t:'Hors de portée avec ces hypothèses',s:'Même avec 3 000 € de plus par mois. Revois le projet dans Réglages.'});
 return top;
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
 const lpc=lpCostAt(c,ym)+onceAt(c,ym),dep=depTotal(c)+lpc,xin=extraIn(c,ym),libre=capacity(c)-allocated(c);
 const toM=full?0:c.pots.matelas+xin-lpc,toP=c.pots.pea+(full?c.pots.matelas+xin-lpc:0);
 const items=[
  {k:'dep',n:onceAt(c,ym)>0.5?'Dépenses du mois':lpc>0.5?"Dépenses et Loca-Pass":"Dépenses (Bankin')",v:dep,col:'--c-dep'},
  {k:'matelas',n:'Matelas',v:toM,col:'--c-matelas'},
  {k:'pea',n:'PEA',v:toP,col:'--c-pea'},
  ...ENV.map(([k,n,col])=>({k,n,v:c.pots[k],col}))
 ];
 if(libre>0.5)items.push({k:'libre',n:'Non réparti',v:libre,col:'--faint'});
 return {items:items.filter(i=>i.v>0),revenus:c.salaire+c.apl+xin,epargne:toM+toP+envTotal(c),longTerme:toM+toP,env:envTotal(c),libre};
}
/* Taux d'épargne d'un mois : ce qui rentre (aides comprises, impôt déduit), dépenses courantes (avec la moitié de
   la hausse après l'alternance), puis ce qui reste : projets du Livret A et épargne longue (matelas ou PEA). */
function tauxAt(c,ym){
 c=baseCfg(c);
 const lpc=lpCostAt(c,ym),rev=revenuAt(c,ym)+revPerso(c,ym)+side(c,ym),dep=depTotal(c)+(ym>c.finAlt?trainDeVie(c):0);
 const env=envTotal(c),lt=c.pots.matelas+c.pots.pea+extraIn(c,ym)-lpc;
 return {ym,rev,dep,lpc,reste:rev-dep-lpc,env,lt,impot:impotAt(c,ym),taux:rev>0?(env+lt)/rev:0};
}

