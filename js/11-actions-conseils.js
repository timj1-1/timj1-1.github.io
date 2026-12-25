/* Onglets Actions et Conseils (dont Sankey) */
'use strict';
/* ---------- Actions ---------- */
function renderActions(){
 const el=$('v-actions'),c=S.cfg,P=project(baseCfg(c)),J=journey(c);
 el.replaceChildren();
 const FA=freeAll(),doneF=FA.filter(f=>S.free[f.k]).length,nm=J.major[0];
 el.append(h('div',{class:'vhead'},h('h2',{text:'Ton parcours'}),h('p',{text:'Ce qui arrive, mois par mois, avec les démarches à faire au bon moment. Coche-les au fur et à mesure.'})));
 const g=h('div',{class:'grid'});
 g.append(card('c12',
  chead('Ta progression'),
  h('div',{class:'pg'},
   h('div',{class:'pg-i'},h('span',{text:'Démarches faites'}),h('b',{text:doneF+' / '+FA.length}),h('div',{class:'bar'},h('i',{style:'width:'+(doneF/FA.length*100)+'%'}))),
   nm?h('div',{class:'pg-i'},h('span',{text:'Prochain jalon'}),h('b',{text:nm.s}),h('small',{text:cap1(ymLabel(nm.ym))+', '+inMonths(nm.ym)})):null
  ),
  (()=>{const L=remEvents(c,P);if(!L.length)return null;const m=h('small',{class:'hint',style:'display:block;margin-top:6px'});
   return h('div',{style:'margin-top:12px'},h('p',{class:'sub',text:L.length+' démarche'+(L.length>1?'s':'')+' à venir. Un seul fichier les ajoute toutes à ton calendrier, avec une alerte le jour même.'}),
    h('button',{type:'button',class:'btn primary small',text:'Ajouter tous les rappels au calendrier',onclick:()=>saveEvIcs(L,'rappels-parcours.ics',m)}),m)})()));
 g.append(actionsCard(c));
 g.append(section('infos','Infos à me donner','search','--c-trains',null,
  h('p',{class:'sub',text:'Pour rendre le plan plus juste. Coche une info quand tu me l\'as donnée dans la conversation.'}),
  given().length?h('div',{class:'group-t',text:'Déjà fourni'}):null,given().length?h('div',{class:'eqx',style:'margin:4px 0 12px'},given().map(([ic,t])=>h('span',{class:'pill ok',style:'gap:6px'},icon('tick'),t))):null,
  h('div',{class:'group-t',text:'À fournir'}),checklist('info',infoAll(),ymNow())
 ));
 {const V=parcoursView(c,P);g.append(cardId('etapes','c12',chead('Ton parcours',V.seg),h('p',{class:'sub',text:'Échéances, moments importants et démarches, calculés à partir de tes réglages : si tu changes une date ou un montant, tout se recale.'}),V.body))}
 el.append(g);
}

/* ---------- Conseils ---------- */
function renderConseils(){
 const el=$('v-conseils'),c=S.cfg;
 el.replaceChildren();
 el.append(h('div',{class:'vhead'},h('h2',{text:'Comprendre et bien faire'}),h('p',{text:'Comment fonctionne ton plan, pourquoi ces comptes, et les quelques règles qui le font marcher.'})));
 const g=h('div',{class:'grid'});

 const box=h('div',{class:'chart',style:'min-height:430px'});
 const b1=h('button',{type:'button','aria-pressed':String(!S.phase2),text:"Jusqu'au matelas complet"}),b2=h('button',{type:'button','aria-pressed':String(S.phase2),text:'Ensuite'});
 const setP=v=>{S.phase2=v;b1.setAttribute('aria-pressed',String(!v));b2.setAttribute('aria-pressed',String(v));drawSankey(box)};
 b1.addEventListener('click',()=>setP(false));b2.addEventListener('click',()=>setP(true));
 g.append(cardId('flux','c12',chead('Le trajet de ton argent chaque mois',h('div',{class:'seg'},b1,b2)),
  h('p',{class:'sub',text:"À gauche ce qui rentre, à droite où ça va. Tant que le matelas n'est pas plein, tout ce qui va à l'épargne le remplit. Ensuite, ces mêmes montants partent au PEA."}),box));
 S.draws.conseils=()=>drawSankey(box);
 {
  const F=forecast(c),P=F,b=current(),ry=refYm(),full=isFull(c,ry,F),fl=monthFlows(c,ry,full);
  const lr=F.rows[F.rows.length-1];
  const sp=savingsPlan(c,ry),J=journey(c),showR=S.showR&&c.rendement>0;
  const D=[
   ['wallet','Épargne totale',money0(b.matelas+b.pea+b.livret),"La somme de tes comptes d'épargne : LEP, PEA et Livret A. Elle change quand tu mets à jour tes soldes."],
   ['repeat',onceAt(c,ry)>0.5?'À virer en '+ymLabel(ry):'À virer chaque mois',money0(sp.total),"Tout ce qui quitte ton compte courant vers l'épargne en "+ymLabel(ry)+" : "+money0(sp.long)+" vers le matelas ou le PEA, "+money0(sp.env)+" vers les projets du Livret A. C'est le même chiffre partout dans l'app."],
   ['percent','Part de tes revenus',pct(fl.revenus>0?sp.total/fl.revenus:0),"Sur "+money0(fl.revenus)+" de revenus : "+pct(fl.revenus>0?sp.long/fl.revenus:0)+" d'épargne et "+pct(fl.revenus>0?sp.env/fl.revenus:0)+" de projets."],
   ['shield','Matelas complet',P.already?'Déjà':P.reach?cap1(ymLabel(F.reach||P.reach)):'Après 24 mois',"Le mois où le LEP atteint "+money0(c.cible)+", soit "+c.cibleMois+" mois de dépenses. Recalculé à chaque mise à jour de tes soldes."],
   ['flow','Ta phase',J.phase===0?'Mise en place':J.phase===1?'Phase 1':'Phase 2',"Mise en place : ouvrir les comptes. Phase 1 : tout ce qui va à l'épargne remplit le matelas. Phase 2, une fois plein : ces mêmes montants partent au PEA."],
   ['chart','Matelas + PEA en '+ymShort(lr.ym),money0(lr.matelas+(showR?lr.peaR:lr.pea)),showR?"Avec "+rendTxt(c)+", comme dans la Projection.":"En comptant seulement ce que tu verses, comme dans la Projection."]
  ];
  g.append(cardId('chiffres','c12',chead("Les chiffres de l'accueil"),h('p',{class:'sub',text:'Ce que veut dire chaque chiffre, avec tes montants actuels.'}),
   h('div',{class:'defs'},D.map(([ic,a,v,t])=>h('div',{class:'def'},h('b',null,badge(ic,'--accent','xs'),a),h('div',{class:'v',text:v}),h('p',{text:t}))))));
 }

 g.append(cardId('regles','c7',chead('Les règles à suivre'),h('p',{class:'sub',text:'Peu de règles, mais tenues dans la durée.'}),
  h('ol',{class:'rules'},[
   ['repeat',"Tu épargnes d'abord, tu dépenses ensuite","Les virements partent dès que l'argent du mois est arrivé, avant les dépenses."],
   ['shield',"Le matelas sert aux vraies urgences","Perte de revenu, santé, réparation indispensable. Un voyage ou des soldes n'en sont pas."],
   ['refresh',"Si tu puises dans le matelas, tu le reconstitues d'abord","Le PEA attend que le matelas soit de nouveau plein."],
   ['lock',"Une baisse du PEA ne se vend pas","Tu continues les versements comme prévu. Tu achètes simplement moins cher ce mois-là."],
   ['speciaux',"Les dépassements se rattrapent avec le Livret A","D'abord l'enveloppe Mois spéciaux, puis Voyages. Jamais avec le matelas."],
   ['up',"Chaque hausse de revenu : la moitié en épargne","Prime, CDI, augmentation : augmente tes virements avant de t'habituer au nouveau niveau de vie."],
   ['clock',"5 minutes par mois","Mettre à jour tes soldes ici. Le détail des dépenses reste dans l'appli de ta banque."]
  ].map(([ic,a,b])=>h('li',null,badge(ic,'--accent','sm'),h('div',null,h('b',{text:a}),h('span',{text:b})))))));

 const st=h('div',{class:'stack c5'});
 st.append(card('',chead('Si un mois dérape'),h('p',{class:'sub',text:'Ça arrivera, et ce n\'est pas grave.'}),h('ol',{class:'steps'},
  [['search','--c-speciaux',"Repère la catégorie qui dépasse dans l'appli de ta banque."],['speciaux','--c-env3',"Couvre le dépassement avec l'enveloppe Mois spéciaux."],['voyages','--c-voyages',"Si ça ne suffit pas, réduis le pot Voyages ce mois-là."],['lock','--c-matelas','Garde les virements du matelas et du PEA tels quels.']].map(([ic,col,b])=>h('li',null,badge(ic,col,'xs'),h('span',{text:b}))))));
 st.append(card('',chead('Quand ta situation change'),h('ul',{class:'plain'},
  h('li',null,h('span',{text:"CDI ou nouveau salaire : mets à jour les Réglages, puis augmente les virements avec la moitié de la hausse."})),
  h('li',null,h('span',{text:"Plus de charges (loyer plus cher, voiture, enfants) : mets à jour tes budgets, l'objectif du matelas suit tout seul."})),
  h('li',null,h('span',{text:"Abondement confirmé par les RH : on ajoute le PEE au plan, c'est de l'argent offert."})),
  h('li',null,h('span',{text:"Participation reçue : réponds dans les 15 jours sur Natixis. Sans réponse, la moitié part sur le PER Collectif, bloqué jusqu'à la retraite."}))
 )));
 g.append(st);

 const accts=[
  {n:'LEP',ic:'shield',col:'--c-matelas',rate:'2,5 % net',t:["Pour le matelas. Disponible à tout moment, sans impôt, plafond de 10 000 €.","Réservé aux revenus modestes. Ton salaire d'apprenti est exonéré d'impôt, tu devrais y avoir droit avec ton avis d'imposition."]},
  {n:'Livret A',ic:'wallet',col:'--c-env1',rate:'1,7 % net',t:["Pour tes 4 enveloppes : voyages et week-ends, trains vers le Sud, mois spéciaux, équipement et imprévus. De l'argent prévu pour être dépensé dans l'année.","Un seul Livret A pour tout ça, l'app estime la part de chaque enveloppe."]},
  {n:'PEA',ic:'pea',col:'--c-pea',rate:'Long terme',t:["Pour ton apport immobilier, dans plus de 10 ans. Investi sur un ETF monde : ça monte et ça baisse à court terme.","Après 5 ans, les gains ne sont plus soumis à l'impôt sur le revenu, seuls les prélèvements sociaux restent dus. "+(perso('courtier')==='Trade Republic'?"Trade Republic : pas de frais de garde, plan d'investissement gratuit.":"Choisis un courtier sans frais de garde, avec un plan d'investissement gratuit.")]},
  {n:'PEE '+(perso('employeur')===PERSO_DEF.employeur?'de ton entreprise':perso('employeur')),ic:'lock',col:'--c-speciaux',rate:'Pas de versement',t:["Sans abondement, verser sur le PEE n'apporte rien de plus que le PEA, et l'argent est bloqué 5 ans.","La participation, elle, est un bonus : tu choisis où elle va quand elle arrive."]}
 ];
 g.append(cardId('comptes','c12',chead('Pourquoi ces comptes'),h('p',{class:'sub',text:'Taux en vigueur en décembre 2026, ils peuvent changer.'}),h('div',{class:'accounts'},accts.map(a=>{const e=h('div',{class:'acct'},h('h4',null,badge(a.ic,a.col,'sm'),a.n),h('div',{class:'rate',text:a.rate}),a.t.map(x=>h('p',{text:x})));e.style.setProperty('--pc','var('+a.col+')');return e}))));
 el.append(g);
 if(S.view==='conseils')requestAnimationFrame(S.draws.conseils);
}
function drawSankey(box){
 if(!box||!box.isConnected||!box.clientWidth)return;
 const c=S.cfg,phase2=S.phase2,W=Math.floor(box.clientWidth),H=440,nodeW=10,pad=14,minH=34,top=6,avail=H-top*2;
 const F=forecast(c),ry=refYm(),reach=F.reach;
 const ym=phase2?(reach&&ymAdd(reach,1)>ry?ymAdd(reach,1):ry):(isFull(c,ry,F)?c.debutPlan:ry);
 const src=[{k:'sal',n:'Salaire',v:c.salaire,col:'--c-sal'}];
 if(c.apl>0)src.push({k:'apl',n:'APL',v:c.apl,col:'--c-apl'});
 if(c.mere>0&&ym<=c.mereFin)src.push({k:'mere',n:cap1(perso('aideDe')),v:c.mere,col:'--c-mere'});
 if(c.primeOn&&c.prime>0&&ym>=c.primeDebut&&ym<=c.finAlt)src.push({k:'prime',n:"Prime d'activité",v:c.prime,col:'--c-prime'});
 (c.revenus||[]).forEach((x,i)=>{if(x.montant>0&&srcActive(x,ym))src.push({k:'rev'+i,n:x.nom,v:x.montant,col:'--c-rev'})});
 const L={};const add=(s,t,v)=>{if(v>0.5){const key=s+'>'+t;L[key]=(L[key]||0)+v}};
 const lpc=lpCostAt(c,ym),once=phase2?0:onceAt(c,ym);
 const dA=Math.min(c.apl,depTotal(c));add('apl','dep',dA);
 let rem=c.salaire+c.apl-dA;const d=Math.min(depTotal(c)-dA,rem);add('sal','dep',d);rem-=d;
 /* Loca-Pass et dépense unique : pris sur la part du salaire prévue pour le matelas, puis sur l'aide familiale et la prime */
 let mat=c.pots.matelas;
 [['lp',lpc],['once',once]].forEach(([t,v])=>{const a=Math.min(v,mat);add('sal',t,a);mat-=a;rem-=a;v-=a;
  src.filter(s=>s.k!=='sal'&&s.k!=='apl').forEach(s=>{const b=Math.min(v,s.v);add(s.k,t,b);s.v-=b;v-=b})});
 ['matelas','pea',...ENV.map(e=>e[0])].forEach(k=>{const v=Math.max(0,Math.min(k==='matelas'?mat:c.pots[k],rem));add('sal',phase2&&k==='matelas'?'pea':k,v);rem-=v});
 add('sal','libre',rem);
 src.filter(s=>s.k!=='sal'&&s.k!=='apl').forEach(s=>add(s.k,phase2?'pea':'matelas',s.v));
 const links=Object.entries(L).map(([k,v])=>{const [s,t]=k.split('>');return {s,t,v}});
 const TG=[{k:'dep',n:'Dépenses',col:'--c-dep'},{k:'lp',n:'Loca-Pass',col:'--faint'},{k:'once',n:'Dépense unique',col:'--c-speciaux'},{k:'matelas',n:'Matelas (LEP)',col:'--c-matelas'},{k:'pea',n:'PEA',col:'--c-pea'},...ENV.map(([k,n,col])=>({k,n:n==='Voyages et week-ends'?'Voyages':n==='Trains vers le Sud'?'Trains':n,col})),{k:'libre',n:'Non réparti',col:'--faint'}];
 const sum=(arr,f)=>arr.reduce((a,l)=>a+(f(l)?l.v:0),0);
 const left=src.map(s=>Object.assign({},s,{v:sum(links,l=>l.s===s.k)})).filter(s=>s.v>0.5);
 const right=TG.map(t=>Object.assign({},t,{v:sum(links,l=>l.t===t.k)})).filter(t=>t.v>0.5);
 const total=left.reduce((a,s)=>a+s.v,0);
 const layout=nodes=>{
  const gap=nodes.reduce((a,nd)=>a+(nd.gap||0),0);
  const tot=k=>nodes.reduce((a,nd)=>a+Math.max(minH,nd.v*k),0)+pad*(nodes.length-1)+gap;
  let lo=0,hi=avail/Math.max(1,nodes.reduce((a,nd)=>a+nd.v,0));
  for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(tot(mid)<=avail)lo=mid;else hi=mid}
  let y=top;nodes.forEach(nd=>{y+=nd.gap||0;nd.h=Math.max(minH,nd.v*lo);nd.y=y;y+=nd.h+pad});
  const off=(avail-(y-pad-top))/2;nodes.forEach(nd=>{nd.y+=off;nd.cur=nd.y});
 };
 {const fe=right.find(nd=>ENV.some(e=>e[0]===nd.k));if(fe)fe.gap=20;}
 layout(left);layout(right);
 const li=Object.fromEntries(left.map((x,i)=>[x.k,i])),ri=Object.fromEntries(right.map((x,i)=>[x.k,i]));
 links.slice().sort((a,b)=>li[a.s]-li[b.s]||ri[a.t]-ri[b.t]).forEach(l=>{const nd=left[li[l.s]];l.h0=nd.h*l.v/nd.v;l.y0=nd.cur;nd.cur+=l.h0});
 links.slice().sort((a,b)=>ri[a.t]-ri[b.t]||li[a.s]-li[b.s]).forEach(l=>{const nd=right[ri[l.t]];l.h1=nd.h*l.v/nd.v;l.y1=nd.cur;nd.cur+=l.h1});
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':"Flux de l'argent du mois, des revenus vers les dépenses et les pots"});
 const x0=nodeW,x1=W-nodeW,xm=(x0+x1)/2;
 links.forEach(l=>{
  const t=TG.find(x=>x.k===l.t);
  const p='M'+x0+' '+l.y0+' C'+xm+' '+l.y0+','+xm+' '+l.y1+','+x1+' '+l.y1+' L'+x1+' '+(l.y1+l.h1)+' C'+xm+' '+(l.y1+l.h1)+','+xm+' '+(l.y0+l.h0)+','+x0+' '+(l.y0+l.h0)+' Z';
  const path=sv('path',{d:p,style:'fill:var('+t.col+');opacity:.3'});
  const ti=sv('title');ti.textContent=(left[li[l.s]].n)+' vers '+t.n+' : '+money0(l.v);path.append(ti);
  svg.append(path);
 });
 const label=(nd,x,anchor)=>{
  svg.append(svText({x,y:nd.y+nd.h/2-2,'text-anchor':anchor,class:'tt'},nd.n));
  const t2=svText({x,y:nd.y+nd.h/2+13,'text-anchor':anchor,class:'t',style:'paint-order:stroke;stroke:var(--surface);stroke-width:4px;stroke-linejoin:round'},money0(nd.v)+' · '+Math.round(nd.v/total*100)+' %');
  svg.append(t2);
 };
 left.forEach(nd=>{svg.append(sv('rect',{x:0,y:nd.y,width:nodeW,height:nd.h,rx:4,style:'fill:var('+nd.col+')'}));label(nd,nodeW+8,'start')});
 const envNodes=right.filter(nd=>ENV.some(e=>e[0]===nd.k));
 if(envNodes.length){
  const y0=Math.min(...envNodes.map(n2=>n2.y))-8,y1=Math.max(...envNodes.map(n2=>n2.y+n2.h))+8,bw=Math.min(170,W*0.42);
  svg.append(sv('rect',{x:W-bw,y:y0,width:bw,height:y1-y0,rx:12,'stroke-width':1.5,'stroke-dasharray':'4 4',style:'fill:var(--c-env1);fill-opacity:.06;stroke:var(--c-env1)'}));
  const et=envNodes.reduce((a,n2)=>a+n2.v,0);
  svg.append(svText({x:W-bw+10,y:y0-6,class:'tt',style:'fill:var(--c-env1)'},'Livret A · '+money0(et)));
 }
 right.forEach(nd=>{svg.append(sv('rect',{x:W-nodeW,y:nd.y,width:nodeW,height:nd.h,rx:4,style:'fill:var('+nd.col+')'}));label(nd,W-nodeW-8,'end')});
 const sumT=links.filter(l=>l.t!=='dep'&&l.t!=='lp'&&l.t!=='once'&&l.t!=='libre').reduce((a,l)=>a+l.v,0);
 box.replaceChildren(h('p',{class:'sk-cap',text:cap1(ymLabel(ym))+' : '+money0(sumT)+' virés vers l\'épargne, comme sur l\'accueil.'}),svg);
}


/* Bouton du conseiller : petit bloc sur l'Accueil, si une adresse est réglée dans Réglages, Profil */
function consCard(){
 const url=perso('conseiller');if(!/^https:\/\//.test(url))return null;
 return h('div',{class:'card c12 cons-fab',id:'conseiller'},badge('users','--accent','lg'),
  h('p',null,h('b',{text:'Une question d\'argent ?'}),'Ton conseiller connaît ton plan.'),
  h('a',{class:'btn primary cons-go',href:url,target:'_blank',rel:'noopener'},'Parler à mon conseiller financier'));
}
