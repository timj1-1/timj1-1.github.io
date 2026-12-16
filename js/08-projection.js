/* Onglet Projection : rendu, scénarios, cartes sans emploi / maison / enfant */
'use strict';
/* ---------- Projection ---------- */
function renderProjection(){
 const el=$('v-projection'),c=S.cfg,b=current();
 el.replaceChildren();
 el.append(h('div',{class:'vhead'},h('h2',{text:'Projection'}),h('p',{text:'Comment ton épargne évolue selon l\'horizon choisi, et ce que changent tes projets.'})));
 const g=h('div',{class:'grid'});

 /* graphique */
 const box=h('div',{class:'chart'}),sum=h('p',{class:'sub',style:'margin-top:12px'}),bilan=h('div',{class:'bilan'});
 const HZ=[[6,'6 mois'],[12,'1 an'],[24,'2 ans'],[36,'3 ans'],[60,'5 ans'],[120,'10 ans'],[180,'15 ans'],[240,'20 ans']];
 const hb=HZ.map(([n,t])=>{const b2=h('button',{type:'button','aria-pressed':String(S.horizon===n),text:t});b2.addEventListener('click',()=>{S.horizon=n;hb.forEach((x,i)=>x.setAttribute('aria-pressed',String(HZ[i][0]===n)));drawProjection(box,sum,bilan)});return b2});
 const hseg=h('div',{class:'seg hz',role:'group','aria-label':'Horizon de la prévision'},hb);
 const sw=h('input',{type:'checkbox',checked:S.infl,id:'sw-r'});
 sw.addEventListener('change',()=>{S.infl=sw.checked;saveUI();renderAll()});
 g.append(cardId('courbe','c12',
  chead('Ta prévision',c.rendement>0?h('label',{class:'switch',for:'sw-r'},sw,'Après inflation · rendement '+pct1(rendUse(c))+' %'):null),
  scenChips(),hseg,sum,box,
  h('div',{class:'lg-line'},
   h('span',null,h('i',{style:'background:var(--c-matelas)'}),'Matelas'),
   h('span',null,h('i',{style:'background:var(--c-pea)'}),S.showR&&c.rendement>0?'PEA avec rendement (hypothèse) : ton plan':'PEA, sommes versées : ton plan'),
   S.showR&&c.rendement>0?h('span',null,h('i',{style:'background:repeating-linear-gradient(90deg,var(--muted) 0 4px,transparent 4px 8px)'}),'Ce que tu as versé, sans rendement'):null,
   h('span',null,'○ tes soldes réels'),
   h('span',null,h('i',{style:'background:repeating-linear-gradient(90deg,var(--faint) 0 3px,transparent 3px 6px)'}),'Pointillés : ce qui fait bouger la courbe. Touche-la pour le détail du mois'),
   (()=>{const ks=activeScen(c);if(!ks.length)return null;const o=scenOverlay(c,ks);return h('span',null,h('i',{class:o.dash?'dash':'',style:o.dash?'background:repeating-linear-gradient(90deg,var(--ink) 0 5px,transparent 5px 8px)!important':'background:var('+o.col+')'}),o.name+(o.dash?' (combinés)':''))})()
  ),
  (S.whyEl=h('div',{class:'why-wrap'})),
  h('div',{style:'margin-top:16px'},bilan)
 ));
 g.append(mtCard(c));
 S.draws.projection=()=>{drawProjection(box,sum,bilan);if(S.drawMT)S.drawMT()};

 /* projets de vie */
 if(c.maisonOn)g.append(maisonCard(c));
 if(c.enfantOn)g.append(enfantCard(c));
 if(c.chomOn)g.append(chomCard(c));
 if(c.locOn)g.append(locCard(c));
 /* et si */
 const P0=forecast(c);
 const out=h('div',{class:'result'}),val=h('b');
 const rng=h('input',{type:'range',class:'range',min:'0',max:'300',step:'10',value:String(S.extra),'aria-label':'Épargne supplémentaire par mois'});
 const paint=()=>{
  const P1=forecast(c,S.extra);
  val.textContent='+'+money0(S.extra)+' / mois';
  let gain='';
  if(P0.reach&&P1.reach){const d=monthsBetween(P1.reach,P0.reach);gain=d>0?d+' mois plus tôt':S.extra>0?'même mois':''}
  const e0=P0.rows[P0.rows.length-1].pea,e1=P1.rows[P1.rows.length-1].pea;
  out.replaceChildren(
   h('div',{class:'res'},h('span',{text:'Matelas complet'}),h('b',{text:P1.already?'déjà':P1.reach?ymLabel(P1.reach):'après 24 mois'}),gain?h('em',{text:gain}):null),
   h('div',{class:'res'},h('span',{text:'PEA en '+ymShort(P1.rows[P1.rows.length-1].ym)}),h('b',{text:money0(e1)}),S.extra>0?h('em',{text:'+'+money0(e1-e0)}):null)
  );
 };
 rng.addEventListener('input',()=>{S.extra=Number(rng.value);paint();drawProjection(box,sum,bilan)});
 paint();
 const etsi=h('div',{class:'lev-a'},h('div',{class:'group-t',style:'margin-top:6px',text:'Épargner plus sur ton budget'}),h('p',{class:'muted',style:'font-size:13.5px',text:"En baissant une catégorie dans Bankin'. La courbe se met à jour."}),h('div',{class:'rangeval'},h('span',{class:'muted',text:'En plus chaque mois'}),val),rng,out);
 S.etsi=etsi;

 g.append(sideCard(c,S.etsi));
 /* long terme */
 const P=forecast(c),dflt=Math.round(afterFull(P)/10)*10;
 if(S.ltM==null)S.ltM=clamp(dflt,50,1000);
 const mV=h('b'),yV=h('b'),bars=h('div',{class:'hbars'}),ltNote=h('p',{class:'hint',style:'margin-top:12px'});
 const mR=h('input',{type:'range',class:'range',min:'50',max:'1000',step:'10',value:String(S.ltM),'aria-label':'Versement mensuel sur le PEA'});
 const yR=h('input',{type:'range',class:'range',min:'5',max:'25',step:'1',value:String(S.ltY),'aria-label':"Nombre d'années"});
 const paintLT=()=>{
  const r=Math.pow(1+rendUse(c)/100,1/12)-1,n=S.ltY*12;let v=0;for(let i=0;i<n;i++)v=v*(1+r)+S.ltM;
  const verse=S.ltM*n,mx=Math.max(v,verse);
  mV.textContent=money0(S.ltM)+' / mois';yV.textContent=S.ltY+' ans';
  const gains=Math.max(0,v-verse);
  bars.replaceChildren(
   h('div',null,h('div',{class:'hb-l'},h('span',{text:'Tu auras versé'}),h('b',{text:money0(verse)})),h('div',{class:'hb'},h('i',{style:'width:'+(verse/mx*100)+'%;background:var(--c-dep)'}))),
   h('div',null,h('div',{class:'hb-l'},h('span',{text:'Valeur possible à '+rendTxt(c)}),h('b',{text:money0(v)})),h('div',{class:'hb'},h('i',{style:'width:'+(v/mx*100)+'%;background:linear-gradient(90deg,var(--c-matelas),var(--c-pea))'}))),
   h('p',{class:'hint',text:'Dont '+money0(gains)+' de gains, avec les intérêts composés : chaque mois, les gains déjà obtenus rapportent à leur tour.'})
  );
  ltNote.textContent='Une hypothèse, pas une promesse : les marchés montent et baissent, surtout sur quelques années. Par défaut, '+money0(dflt)+' par mois : ce qui partira au PEA une fois le matelas complet.';
 };
 mR.addEventListener('input',()=>{S.ltM=Number(mR.value);paintLT()});mR.addEventListener('change',saveUI);
 yR.addEventListener('input',()=>{S.ltY=Number(yR.value);paintLT()});yR.addEventListener('change',saveUI);
 paintLT();
 g.append(cardId('long-terme','c12',chead('À long terme : ton PEA'),h('p',{class:'sub',text:'Ce que pourrait devenir le PEA si tu continues sur la durée.'}),
  h('div',{class:'rangeval'},h('span',{class:'muted',text:'Versement mensuel'}),mV),mR,
  h('div',{class:'rangeval'},h('span',{class:'muted',text:'Durée'}),yV),yR,bars,ltNote));
 el.append(g);
 if(S.view==='projection')requestAnimationFrame(S.draws.projection);
}
const HZS=[6,12,24,36,60,120,180,240];
function hzFor(c,key){const need=key==='enfant'?monthsBetween(c.debutPlan,c.enfantDate)+72:key==='maison'?monthsBetween(c.debutPlan,c.maisonDate)+48:key==='salaire'?monthsBetween(c.debutPlan,c.salDate)+60:key==='loyer'?monthsBetween(c.debutPlan,c.loyerDate)+36:key==='voiture'?monthsBetween(c.debutPlan,c.voitureDate)+36:key==='chomage'?monthsBetween(c.debutPlan,c.chomDate)+c.chomMois+24:key==='enfant2'?monthsBetween(c.debutPlan,c.enfant2Date)+72:key==='mariage'?monthsBetween(c.debutPlan,c.mariageDate)+24:key==='locatif'?monthsBetween(c.debutPlan,c.locDate)+60:60;return HZS.find(h=>h>=need)||240}
function showScen(c,key){const hz=hzFor(c,key);if(S.horizon<hz){S.horizon=hz;S.hzNote='Horizon passé à '+(hz<12?hz+' mois':hz/12+' ans')+' pour voir l\'effet de « '+scenName(c,key)+' ».'}}
function scenChips(){
 const c=S.cfg;
 const chip=(key,ic,lab,col)=>{const on=key==='sideOn'?c.sideOn&&sideTotal(c)>0:c[key];
  const b=h('button',{type:'button',class:'schip'+(on?' on':''),'aria-pressed':String(!!on)},badge(ic,col,'xs'),lab);
  b.style.setProperty('--sc','var('+col+')');
  b.addEventListener('click',()=>{const cc=S.cfg,now=key==='sideOn'?cc.sideOn&&sideTotal(cc)>0:cc[key];if(key==='sideOn'&&!now&&!(sideTotal(cc)>0))cc.sources=[{nom:'Revenu à côté',montant:100,debut:ymAdd(refYm(),2),fin:''}];cc[key]=!now;if(!now)showScen(cc,SCEN.find(x=>x[1]===key)[0]);syncCible(cc);saveCfg();renderAll()});return b};
 return h('div',null,h('div',{class:'scen'},h('span',{class:'scen-l',text:'Projets :'}),
  chip('enfantOn','user',enfantTitre(c,'Enfant'),'--c-enfant'),
  chip('maisonOn','home',c.maisonSeul?'Maison seul':'Maison à deux','--c-maison'),
  chip('sideOn','up','Revenus en plus'+(sideTotal(c)>0?' (+'+money0(sideTotal(c))+')':''),'--c-side'),
  chip('salOn','briefcase','Salaire à '+money0(c.salMontant)+' ('+ymShort(c.salDate)+')','--c-sal2'),
  chip('loyerOn','key','Loyer +'+money0(c.loyerHausse),'--c-voyages'),
  chip('voitureOn','car','Voiture','--c-env1'),
  chip('chomOn','alert','Sans emploi '+c.chomMois+' mois','--c-env4'),
  chip('enfant2On','users','2e enfant ('+ymShort(c.enfant2Date)+')','--c-enfant2'),
  chip('mariageOn','heart','Mariage ou PACS','--c-mariage'),
  chip('locOn','bank','Investissement locatif','--c-loc')),
  h('p',{class:'hint scen-h',text:'Coche un ou plusieurs projets : une courbe montre leur effet combiné, à comparer à ton plan (zone violette). Seule ton épargne est comptée.'}));
}
/* le test du matelas : combien la période sans emploi coûte, et jusqu'où il descend */
function chomCard(c){
 const P=forecast(c,0,Math.max(24,monthsBetween(c.debutPlan,c.chomDate)+c.chomMois+24),['chomage']);
 const rs=P.rows.filter(r=>chomActif(c,r.ym)),perte=rs.reduce((a,r)=>a+chomPerte(c,r.ym),0);
 const after=P.rows.filter(r=>r.ym>=c.chomDate),low=after.reduce((a,r)=>r.matelas<a.matelas?r:a,after[0]||P.rows[0]),last=rs[rs.length-1];
 const back=last?P.rows.find(r=>r.ym>last.ym&&r.matelas>=r.cible-0.5):null,ok=low.matelas>=-0.5;
 const D=[
  ['alert','Revenus en moins',money0(chomPerte(c,c.chomDate))+' / mois','Allocation de '+c.chomTaux+' % de ton salaire net'+(c.primeOn?', et plus de prime d\'activité':'')+'.'],
  ['clock','Au total',money0(perte),'Sur '+c.chomMois+' mois, à partir de '+ymLabel(c.chomDate)+'.'],
  ['matelas','Matelas au plus bas',money0(Math.max(0,low.matelas)),'En '+ymLabel(low.ym)+(ok?'.':' : il ne suffit pas.')],
  ['refresh','Matelas reconstitué',back?ymLabel(back.ym):'pas dans l\'horizon',back?'Il faut '+monthsBetween(last.ym,back.ym)+' mois après la reprise.':'']
 ];
 return cardId('chom-card','c12',chead('Ton matelas face à '+c.chomMois+' mois sans emploi',h('span',{class:'pill '+(ok?'ok':'warn'),text:ok?'Le matelas tient':'Le matelas ne suffit pas'}),'alert','--c-env4'),
  h('p',{class:'sub',text:ok?'Ton matelas absorbe la baisse de revenus sans toucher au PEA ni au Livret A.':'Le matelas serait vide avant la fin : vise plus de mois de dépenses (Réglages, Matelas) ou garde une marge sur le Livret A.'}),
  h('div',{class:'defs'},D.map(([ic,a,v,t])=>h('div',{class:'def'},h('b',null,badge(ic,'--c-env4','xs'),a),h('div',{class:'v',style:'color:var(--c-env4)',text:v}),h('p',{text:t})))));
}
function maisonCard(c){
 const M=maison(c),P=forecast(c,0,Math.max(24,monthsBetween(c.debutPlan,c.maisonDate)+2),['maison']),A=P.apport;
 const effort=M.creditPart/Math.max(1,salMaison(c))*100,peaAge=monthsBetween(peaOuvert(c),c.maisonDate);
 const ok=A&&A.fromMat<0.5;
 const D=[
  ['home','Prix du bien',money0(M.prix),c.maisonSeul?'Tu achètes seul : tu portes 100 % du prix, de l\'apport et du crédit.':'Ta part : '+money0(M.prix*M.part)+' ('+Math.round(M.part*100)+' %).'],
  ['clipboard','Frais de notaire',money0(M.notaire),String(c.maisonNotaire).replace('.',',')+' % du prix, dans l\'ancien. Environ 2 à 3 % dans le neuf.'],
  ['wallet','Apport à réunir',money0(M.apportPart)+' pour toi','Total '+money0(M.apportTotal)+' : '+c.maisonApport+' % du prix, les frais de notaire et la garantie du prêt ('+money0(M.garantie)+').'],
  ['bank','Prêt',money0(M.pret),c.maisonDuree+' ans à '+String(c.maisonTaux).replace('.',',')+' %, hors assurance. Coût total du crédit : '+money0(M.coutCredit)+'.'],
  ['repeat','Crédit + assurance',money0(M.creditPart)+' / mois',c.maisonSeul?'Tout pour toi.':'Ta part. Total du couple : '+money0(M.mens+M.assur)+' par mois.'],
  ['euro','Logement par mois',money0(M.moisPart)+' pour toi','Crédit, assurance, taxe foncière ('+money0(c.maisonTaxe)+' par an) et entretien ('+c.maisonEntretien+' % du prix par an).'],
  ['flow','Par rapport à aujourd\'hui',(maisonDelta(c,c.maisonDate)>=0?'+':'−')+money0(Math.abs(maisonDelta(c,c.maisonDate)))+' / mois','Contre '+money0(c.cats.logement)+' de loyer, et l\'APL ('+money0(aplAt(c,c.maisonDate))+') qui disparaît quand tu deviens propriétaire.'],
  ['percent','Taux d\'endettement',Math.round(effort)+' %','Ta part du crédit sur un salaire de '+money0(salMaison(c))+'. Les banques demandent 35 % maximum, assurance comprise.']
 ];
 return cardId('maison-card','c12',chead(c.maisonSeul?'Ta maison, seul':'Ta maison à deux',h('span',{class:'pill '+(ok?'ok':'warn'),text:ok?(A.fromPee>0.5?'Apport couvert par ton PEE et ton PEA':'Apport couvert par ton PEA'):'Il manque '+money0(A?A.fromMat:M.apportPart)+' sur le PEA'}),'home','--c-pea'),
  h('p',{class:'sub',text:'Achat prévu en '+ymLabel(c.maisonDate)+'. '+(A?(A.fromPee>0.5?'Ton PEE (épargne salariale, débloquée pour l\'achat de ta résidence principale) paie d\'abord '+money0(A.fromPee)+'. ':'')+'Ton PEA vaudra environ '+money0(A.peaAvant)+' (sommes versées) : '+(ok?'il couvre '+(A.fromPee>0.5?'le reste.':'ton apport.'):'l\'app prend le reste sur le matelas, qu\'il faudra reconstituer.'):'')}),
  h('div',{class:'defs'},D.map(([ic,a,v,t])=>h('div',{class:'def'},h('b',null,badge(ic,'--c-pea','xs'),a),h('div',{class:'v',style:'color:var(--c-pea)',text:v}),h('p',{text:t})))),
  h('ul',{class:'plain',style:'margin-top:14px'},
   h('li',null,h('span',{text:peaAge>=60?'Ton PEA aura '+Math.floor(peaAge/12)+' ans : tu retires l\'apport sans impôt sur les gains, seuls les prélèvements sociaux restent dus.':'Ton PEA n\'aura que '+Math.floor(peaAge/12)+' ans : un retrait avant 5 ans clôture le PEA et les gains sont imposés. Mieux vaut acheter après '+ymLabel(ymAdd(peaOuvert(c),60))+'.'})),
   h('li',null,h('span',{text:(()=>{const both=!c.maisonSeul&&c.maisonPart===50,ch=both?' chacun':'',s35=salPour35(c),p35=prixPour35(c,salMaison(c));
    return effort<=35?'Ton taux d\'endettement passe sous la barre des 35 % : le dossier est finançable sur ce point. Marge : un bien jusqu\'à environ '+money0(p35)+' avec '+money0(salMaison(c))+' net'+ch+'.'
     :'Ton taux d\'endettement dépasse 35 %. Pour ce bien à '+money0(M.prix)+', il faut environ '+money0(s35)+' net par mois'+ch+' (au lieu de '+money0(salMaison(c))+'). Avec '+money0(salMaison(c))+' net'+ch+', vise plutôt un bien d\'environ '+money0(p35)+'.'+(both?' Hypothèse : vous gagnez autant et payez chacun la moitié.':'')})()})),
   h('li',null,h('span',{text:'Dans les 2 ans avant l\'achat, l\'app met ton apport à l\'abri petit à petit : environ '+money0(Math.max(0,M.apportPart-(A&&A.fromPee||0))/24)+' par mois vendus du PEA vers un livret (Livret A, LDDS). Un krach juste avant l\'achat ne peut plus te priver de ton apport. Cette part ne rapporte plus rien dans la projection.'})),
   h('li',null,h('span',{text:'Après l\'achat, l\'objectif du matelas suit tes nouvelles dépenses. Propriétaire, vise plutôt 6 mois de dépenses (Réglages, Matelas) : la chaudière ou la toiture ne préviennent pas.'})),
   h('li',null,h('span',{text:'Pas compté : le prêt à taux zéro (PTZ), possible selon le bien et la zone, qui réduirait la mensualité. '+(c.maisonSeul?'Hypothèse : tu achètes et rembourses seul.':'Hypothèse : tout est partagé selon ta part avec ton ou ta partenaire.')}))
  ));
}
function enfantCard(c){
 const k=c.enfantCouts,pt=c.enfantPart/100;
 const band=[['0 à 2 ans',k.b0,'couches, matériel, garde après aide de la CAF'],['3 à 5 ans',k.b3,'école maternelle, périscolaire'],['6 à 11 ans',k.b6,'école, activités, vacances'],['12 à 17 ans',k.b12,'collège, lycée, loisirs, téléphone']];
 const mx=Math.max(...band.map(b=>b[1]));
 const once=(ENFANT_NAISSANCE-(c.enfantAides?PRIME_NAISSANCE:0))*pt;
 return cardId('enfant-card','c12',chead(enfantTitre(c,'Ton enfant'),h('span',{class:'pill acc',text:ymLabel(c.enfantDate)}),'user','--c-speciaux'),
  h('p',{class:'sub',text:'Coût moyen d\'un enfant en France selon son âge, pour le foyer, et ta part ('+c.enfantPart+' %). Tu peux ajuster chaque montant dans Réglages.'}),
  h('div',{class:'hbars'},band.map(([a,v,t])=>h('div',null,h('div',{class:'hb-l'},h('span',null,h('b',{text:a}),' · '+t),h('b',{text:money0(v*pt)+' / mois pour toi'})),h('div',{class:'hb'},h('i',{style:'width:'+(v/mx*100)+'%;background:var(--c-speciaux)'}))))),
  h('ul',{class:'plain',style:'margin-top:14px'},
   h('li',null,h('span',{text:'À la naissance : environ '+money0(ENFANT_NAISSANCE)+' de matériel (poussette, lit, siège auto), soit '+money0(once)+' pour toi'+(c.enfantAides?', prime de naissance déduite.':'.')})),
   h('li',null,h('span',{text:'Aides : pas d\'allocations familiales pour un seul enfant. La prime de naissance (1 093 €) dépend des revenus du couple'+(c.enfantAides?' : elle est comptée.':' : elle n\'est pas comptée, active-la dans Réglages si vous y avez droit.')})),
   h('li',null,h('span',{text:'Le matelas monte avec tes dépenses. Avant l\'arrivée, vise 4 à 6 mois de dépenses : un congé ou un imprévu coûte plus cher avec un enfant.'})),
   h('li',null,h('span',{text:'Ces montants sont des moyennes : le mode de garde fait varier la facture du simple au double les 3 premières années.'}))
  ));
}
const SIDE_IDEAS=[
 ['briefcase','Missions freelance dans ton domaine','Malt, Comet, ton réseau LinkedIn. Vérifie d\'abord ton contrat d\'apprentissage (clause d\'exclusivité) et parles-en à ton employeur.'],
 ['bag','Revendre ce que tu n\'utilises plus','Vêtements, électronique, meubles : sur Leboncoin ou Vinted.'],
 ['users','Tests utilisateurs et études rémunérées','Quelques dizaines d\'euros par session, depuis chez toi.'],
 ['coins','Parrainages et cashback','Banques en ligne, courtiers, cartes de cashback : ponctuel mais sans effort.'],
 ['clock','Petits jobs du week-end','Baby-sitting, garde d\'animaux, aide aux devoirs.']
];
