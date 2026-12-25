/* Données par défaut, état S, fusion et nettoyage des données enregistrées */
'use strict';
/* ---------- données par défaut ---------- */
const CATS=[['logement','Logement'],['alim','Courses'],['loisirs','Restos, bars et sorties'],['sante','Santé'],['abo','Abonnements'],['transport','Transport'],['achats','Achats et shopping'],['divers','Divers'],['banque','Banque']];
const DEF={
 salaire:1600,apl:0,mere:0,mereFin:'2028-10',prime:0,primeDebut:'2027-03',primeOn:false,
 cats:{logement:700,alim:300,loisirs:150,sante:50,abo:40,transport:50,achats:60,divers:30,banque:5},
 pots:{matelas:100,pea:0,voyages:50,trains:30,speciaux:40,equipement:0},
 cfgV:4,cibleMois:3,cible:4750,debutPlan:'2027-01',soldeMatelas:0,soldeLivret:0,soldePea:0,
 demenagement:'2027-03',depot:1500,locapass:true,rendement:4,inflation:2.8,jourPaie:0,jourRappel:1,entree:'2026-11',finAlt:'2028-10',salaireApres:1700,primeApres:true,
 /* après l'alternance : APL, prime d'activité et impôt par mois ; null = estimés selon le salaire de CDI */
 aplApres:null,primeApresM:null,impotApres:null,
 /* revenu complémentaire */
 sideOn:false,sideAmt:100,sideDebut:'2027-03',
 sources:[{nom:'Revenu à côté',montant:100,debut:'2027-03',fin:''}],
 /* scénario changement de salaire */
 salOn:false,salDate:'2029-01',salMontant:2200,salPart:50,
 maisonSeul:false,
 /* projet enfant (coût total par mois selon l'âge, ta part) */
 enfantOn:false,enfantDate:'2032-06',enfantPart:50,enfantNaissance:0,enfantAides:false,
 enfantCouts:{b0:500,b3:400,b6:445,b12:546},
 /* projet maison à deux */
 maisonOn:false,maisonDate:'2032-03',maisonPrix:200000,maisonPart:50,maisonApport:10,maisonNotaire:7.5,maisonGarantie:1.5,
 maisonTaux:3.9,maisonDuree:25,maisonAssur:0.30,maisonTaxe:1100,maisonEntretien:1,
 /* épargne salariale (PEE) comptée dans l'apport : solde aujourd'hui et versements par an */
 maisonPee:false,peeSolde:0,peeAn:0,
 /* intérêts du LEP (taux affiché, avant inflation) */
 lepTaux:2.5,
 /* revenus réguliers ajoutés par toi, comptés dans le plan (vers le matelas, comme l'aide familiale) */
 revenus:[],
 /* scénarios : hausse de loyer, voiture, perte d'emploi */
 loyerOn:false,loyerDate:'2027-03',loyerHausse:150,
 voitureOn:false,voitureDate:'2029-01',voiturePrix:8000,voitureMois:200,
 chomOn:false,chomDate:'2029-01',chomMois:6,chomTaux:70,
 /* dépenses moyen terme (voyages, cadeaux, trains) : datées, payées par une enveloppe du Livret A */
 depMT:[],
 /* scénarios : 2e enfant, mariage ou PACS, investissement locatif */
 enfant2On:false,enfant2Date:'2035-06',
 mariageOn:false,mariageDate:'2030-06',mariageCout:20000,mariagePart:50,
 locOn:false,locDate:'2035-01',locPrix:120000,locApport:10,locNotaire:7.5,locTaux:3.9,locDuree:20,locAssur:0.3,locLoyer:600,locCharges:30,
 /* titres-restaurant par mois (pour info : réservés à la nourriture, hors budget et épargne) */
 titres:0,
 /* jour du mois des virements d'épargne, 0 = le jour de la paie */
 jourVirement:0,
 /* dépenses uniques prises sur l'épargne d'un mois : {ym,montant,nom} */
 ponctuel:[],
 /* infos personnelles (employeur, banque, ville...) : jamais dans le code, seulement dans les données de l'utilisateur */
 perso:{}
};
const N=24;
const ENV_KEYS=['voyages','trains','speciaux','equipement'];
const clone=o=>JSON.parse(JSON.stringify(o));
const UI_KEY='suivi-ui';
const saveUI=()=>{try{localStorage.setItem(UI_KEY,JSON.stringify({infl:S.infl,ltM:S.ltM,ltY:S.ltY}))}catch(e){}};
const PERSO_DEF={employeur:'ton employeur',aideDe:'ta famille',banque:'ta banque',courtier:'ton courtier',ville:'',participation:'',conseiller:''};
const perso=k=>{const p=(typeof S!=='undefined'&&S.cfg&&S.cfg.perso)||{};return typeof p[k]==='string'&&p[k]?p[k]:PERSO_DEF[k]};
/* types d'actions du parcours, dans l'ordre d'affichage */
const TYPES={docs:'Documents à envoyer',banque:'Nouvelle banque',abos:'Abonnements',aides:'Aides',epargne:'Épargne',transport:'Transport',sante:'Santé',logement:'Logement',impots:'Impôts',travail:'Travail et carrière',projets:'Projets de vie',autre:'Autres'};
/* démarches et événements personnels, dans les données (perso.demarches, perso.events) */
const persoDem=()=>{const d=S.cfg&&S.cfg.perso&&S.cfg.perso.demarches;return Array.isArray(d)?d:[]};
/* démarches et infos génériques retirées par la personne */
const masque=k=>{const m=S.cfg&&S.cfg.perso&&S.cfg.perso.masquer;return Array.isArray(m)&&m.includes(k)};
const persoEv=()=>{const d=S.cfg&&S.cfg.perso&&S.cfg.perso.events;return Array.isArray(d)?d:[]};
const given=()=>{const g=S.cfg&&S.cfg.perso&&S.cfg.perso.given;return Array.isArray(g)?g:[]};
const S={horizon:24,cfg:clone(DEF),bal:[],todo:{},free:{},view:'accueil',extra:0,showR:true,infl:true,phase2:false,ltM:null,ltY:10,draws:{}};

try{const u=JSON.parse(localStorage.getItem(UI_KEY)||'{}');if(typeof u.infl==='boolean')S.infl=u.infl;if(u.ltM>=50&&u.ltM<=1000)S.ltM=Math.round(u.ltM/10)*10;if(u.ltY>=5&&u.ltY<=25)S.ltY=Math.round(u.ltY)}catch(e){}
function mergeCfg(raw){
 const c=clone(DEF);
 if(!raw||typeof raw!=='object')return c;
 const num=(v,max)=>typeof v==='number'&&isFinite(v)&&v>=0&&v<=max;
 ['salaire','apl','mere','prime','soldeMatelas','soldeLivret','soldePea','depot'].forEach(k=>{if(num(raw[k],1e7))c[k]=raw[k]});
 if(!num(raw.soldeLivret,1e7)&&(num(raw.soldeVoyages,1e7)||num(raw.soldeSpeciaux,1e7)))c.soldeLivret=(raw.soldeVoyages||0)+(raw.soldeSpeciaux||0);
 if(num(raw.rendement,15))c.rendement=raw.rendement;
 if(num(raw.inflation,20))c.inflation=raw.inflation;
 /* v4 : l'inflation par défaut passe de 2 % à 2,8 % (prévision de décembre 2026) */
 if(!(raw.cfgV>=4)&&raw.inflation===2)c.inflation=2.8;
 ['aplApres','primeApresM','impotApres'].forEach(k=>{if(num(raw[k],1e5))c[k]=raw[k]});
 if(Number.isInteger(raw.jourPaie)&&raw.jourPaie>=0&&raw.jourPaie<=31)c.jourPaie=raw.jourPaie;
 if(Number.isInteger(raw.jourRappel)&&raw.jourRappel>=1&&raw.jourRappel<=28)c.jourRappel=raw.jourRappel;
 if(num(raw.salaireApres,1e6))c.salaireApres=raw.salaireApres;
 if(typeof raw.primeApres==='boolean')c.primeApres=raw.primeApres;
 ['mereFin','primeDebut','debutPlan','demenagement','entree','finAlt'].forEach(k=>{if(validYm(raw[k]))c[k]=raw[k]});
 ['primeOn','locapass','sideOn','enfantOn','enfantAides','maisonOn','salOn','maisonSeul','loyerOn','voitureOn','chomOn','enfant2On','mariageOn','locOn','maisonPee'].forEach(k=>{if(typeof raw[k]==='boolean')c[k]=raw[k]});
 ['sideDebut','enfantDate','maisonDate','salDate','loyerDate','voitureDate','chomDate','enfant2Date','mariageDate','locDate'].forEach(k=>{if(validYm(raw[k]))c[k]=raw[k]});
 [['sideAmt',1e5],['salMontant',1e6],['salPart',100],['enfantPart',100],['enfantNaissance',2100],['maisonPrix',5e6],['maisonPart',100],['maisonApport',100],['maisonNotaire',20],['maisonGarantie',10],['maisonTaux',15],['maisonDuree',30],['maisonAssur',3],['maisonTaxe',1e5],['maisonEntretien',10],['lepTaux',10],['loyerHausse',1e5],['voiturePrix',1e6],['voitureMois',1e5],['chomMois',24],['chomTaux',100],['mariageCout',1e6],['mariagePart',100],['locPrix',5e6],['locApport',100],['locNotaire',20],['locTaux',15],['locDuree',30],['locAssur',3],['locLoyer',1e5],['locCharges',100],['peeSolde',1e7],['peeAn',1e6]].forEach(([k,mx])=>{if(num(raw[k],mx))c[k]=raw[k]});
 if(Number.isInteger(raw.jourVirement)&&raw.jourVirement>=0&&raw.jourVirement<=31)c.jourVirement=raw.jourVirement;
 if(num(raw.titres,1e4))c.titres=raw.titres;
 if(Array.isArray(raw.ponctuel))c.ponctuel=raw.ponctuel.filter(x=>x&&validYm(x.ym)&&num(x.montant,1e6)).slice(0,20).map(x=>({ym:x.ym,montant:x.montant,nom:typeof x.nom==='string'?x.nom.slice(0,40):'Dépense unique'}));
 if(Array.isArray(raw.depMT))c.depMT=raw.depMT.filter(x=>x&&typeof x==='object'&&validYm(x.mois)).slice(0,40).map(x=>({nom:typeof x.nom==='string'?x.nom.slice(0,40):'Dépense',montant:num(x.montant,1e6)?x.montant:0,mois:x.mois,env:ENV_KEYS.includes(x.env)?x.env:'voyages',freq:[0,12,24].includes(x.freq)?x.freq:x.annuel===true?12:0}));
 if(Array.isArray(raw.revenus))c.revenus=raw.revenus.filter(x=>x&&typeof x==='object').slice(0,12).map(x=>({nom:typeof x.nom==='string'?x.nom.slice(0,40):'Revenu',montant:num(x.montant,1e5)?x.montant:0,debut:validYm(x.debut)?x.debut:'2027-01',fin:validYm(x.fin)?x.fin:''}));
 if(Array.isArray(raw.sources))c.sources=raw.sources.filter(x=>x&&typeof x==='object').slice(0,12).map(x=>({nom:typeof x.nom==='string'?x.nom.slice(0,40):'Revenu',montant:num(x.montant,1e5)?x.montant:0,debut:validYm(x.debut)?x.debut:'2027-03',fin:validYm(x.fin)?x.fin:''}));
 else if(num(raw.sideAmt,1e5))c.sources=[{nom:'Revenu à côté',montant:raw.sideAmt,debut:validYm(raw.sideDebut)?raw.sideDebut:'2027-03',fin:''}];
 if(raw.enfantCouts)Object.keys(c.enfantCouts).forEach(k=>{if(num(raw.enfantCouts[k],1e5))c.enfantCouts[k]=raw.enfantCouts[k]});
 if(raw.cats)Object.keys(c.cats).forEach(k=>{if(num(raw.cats[k],1e6))c.cats[k]=raw.cats[k]});
 if(raw.cfgV>=2&&raw.pots){Object.keys(c.pots).forEach(k=>{if(num(raw.pots[k],1e6))c.pots[k]=raw.pots[k]});
  /* v3 : l'enveloppe Plaisir est supprimée (déjà dans le budget de dépenses), son montant revient au matelas */
  if(raw.cfgV===2&&num(raw.pots.envies,1e6))c.pots.matelas+=raw.pots.envies;}
 if(raw.cfgV>=2&&num(raw.cibleMois,24))c.cibleMois=raw.cibleMois;
 if(raw.perso&&typeof raw.perso==='object'){const p={};Object.keys(PERSO_DEF).forEach(k=>{if(typeof raw.perso[k]==='string')p[k]=raw.perso[k].slice(0,k==='conseiller'?300:60)});
  if(p.conseiller&&!/^https:\/\//.test(p.conseiller))delete p.conseiller;
  if(p.participation&&!validYm(p.participation))delete p.participation;
  if(Array.isArray(raw.perso.given))p.given=raw.perso.given.filter(x=>Array.isArray(x)&&typeof x[0]==='string'&&typeof x[1]==='string').slice(0,20).map(x=>[x[0].slice(0,20),x[1].slice(0,120)]);
  const str=(v,n)=>typeof v==='string'?v.slice(0,n):undefined,day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)?v:undefined;
  if(Array.isArray(raw.perso.demarches))p.demarches=raw.perso.demarches.filter(x=>x&&typeof x.k==='string'&&typeof x.txt==='string').slice(0,80).map(x=>{
   const o={k:x.k.slice(0,30),txt:x.txt.slice(0,200),ic:str(x.ic,20)||'clipboard',col:/^--[a-z0-9-]+$/.test(x.col||'')?x.col:'--accent',g:str(x.g,12)||'now'};
   if(str(x.sub,400))o.sub=x.sub.slice(0,400);if(str(x.gain,80))o.gain=x.gain.slice(0,80);if(day(x.due))o.due=x.due;if(x.pre===true)o.pre=true;if(typeof x.type==='string'&&Object.hasOwn(TYPES,x.type))o.type=x.type;return o});
  if(Array.isArray(raw.perso.events))p.events=raw.perso.events.filter(x=>x&&validYm(x.ym)&&typeof x.txt==='string'&&['alert','action','money','goal','info'].includes(x.kind)).slice(0,80).map(x=>{
   const o={ym:x.ym,txt:x.txt.slice(0,300),kind:x.kind};
   if(Array.isArray(x.tasks))o.tasks=x.tasks.filter(t=>typeof t==='string').slice(0,12).map(t=>t.slice(0,30));if(day(x.day))o.day=x.day;if(str(x.s,40))o.s=x.s.slice(0,40);if(str(x.ic,20))o.ic=x.ic.slice(0,20);return o});
  if(Array.isArray(raw.perso.masquer))p.masquer=raw.perso.masquer.filter(k=>typeof k==='string').slice(0,40).map(k=>k.slice(0,30));
  c.perso=p}
 syncCible(c);
 return c;
}
function cleanBal(arr){
 if(!Array.isArray(arr))return [];
 const n=v=>typeof v==='number'&&isFinite(v)?v:0;
 return arr.filter(b=>b&&validDate(b.date)&&typeof b.matelas==='number').map(b=>({date:b.date,matelas:n(b.matelas),pea:n(b.pea),livret:typeof b.livret==='number'&&isFinite(b.livret)?b.livret:n(b.voyages)+n(b.speciaux)})).sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
}

