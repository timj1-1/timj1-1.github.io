/* Onglet Réglages : champs, sections, équation */
'use strict';
/* ---------- Réglages ---------- */
let fid=0;
function flabel(label,ico,col){return h('span',{class:'fl'},ico?badge(ico,col,'xs'):null,label)}
function rateForm(c,...fl){
 const f=h('div',{class:'form'},...fl),ins=[...f.querySelectorAll('input')];
 const sync=()=>{const v=[S.cfg.rendement,nominalOf(S.cfg),S.cfg.inflation??2];ins.forEach((x,i)=>{if(Number(x.value)!==v[i])x.value=String(v[i])})};
 ins.forEach(x=>x.addEventListener('change',sync));
 return f;
}
function numField(label,get,set,unit,ico,col){
 const id='f'+(++fid);
 const inp=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',id,value:String(get())});
 inp.addEventListener('change',()=>{const v=Number(inp.value);if(inp.value===''||!isFinite(v)||v<0){inp.value=String(get());return}set(v);onCfg()});
 return h('label',{class:'fld',for:id},flabel(label,ico,col),h('span',{class:'inp'},inp,h('span',{class:'u',text:unit||'€'})));
}
/* champ vide = valeur estimée par l'app (null), affichée en indication */
function autoField(label,key,est,ico,col){
 const id='f'+(++fid),c=S.cfg;
 const inp=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',id,value:c[key]===null?'':String(c[key]),placeholder:String(est())});
 inp.addEventListener('change',()=>{const v=Number(inp.value);if(inp.value.trim()===''){S.cfg[key]=null}else if(!isFinite(v)||v<0){inp.value=S.cfg[key]===null?'':String(S.cfg[key]);return}else S.cfg[key]=v;onCfg()});
 return h('label',{class:'fld',for:id},flabel(label,ico,col),h('span',{class:'inp'},inp,h('span',{class:'u',text:'€'})),h('small',{class:'muted',text:c[key]===null?'Estimé selon ton salaire : '+money0(est()):'Ta valeur. Vide le champ pour revenir à l\'estimation ('+money0(est())+').'}));
}
function textField(label,get,set,ph,max){
 const id='f'+(++fid);
 const inp=h('input',{type:'text',id,value:get(),placeholder:ph||'',maxLength:max||60,autocomplete:'off'});
 inp.addEventListener('change',()=>{set(inp.value.trim());onCfg()});
 return h('label',{class:'fld wide',for:id},flabel(label,'pin','--muted'),inp);
}
function setPerso(k,v){const c=S.cfg;c.perso=Object.assign({},c.perso||{});if(v)c.perso[k]=v;else delete c.perso[k]}
function monthField(label,get,set,ico,col){
 const id='f'+(++fid);
 const inp=h('input',{type:'month',id,value:get(),placeholder:'AAAA-MM'});
 inp.addEventListener('change',()=>{if(validYm(inp.value)){set(inp.value);onCfg()}else inp.value=get()});
 return h('label',{class:'fld wide',for:id},flabel(label,ico||'calendar',col||'--muted'),inp);
}
function switchField(label,get,set){
 const id='f'+(++fid),inp=h('input',{type:'checkbox',id,checked:get()});
 inp.addEventListener('change',()=>{set(inp.checked);onCfg()});
 return h('label',{class:'switch',for:id},inp,label);
}
function catRow(k,n,ico){
 const c=S.cfg,id='f'+(++fid);
 const inp=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',id,value:String(c.cats[k])});
 inp.addEventListener('change',()=>{const v=Number(inp.value);if(inp.value===''||!isFinite(v)||v<0){inp.value=String(c.cats[k]);return}c.cats[k]=v;onCfg()});
 return h('div',{class:'crow'},badge(ico,'--c-speciaux','sm'),h('label',{class:'nm',for:id,text:n}),h('span',{class:'inp'},inp,h('span',{class:'u',text:'€'})));
}
const CAT_IC={logement:'home',alim:'utensils',loisirs:'film',sante:'health',abo:'refresh',transport:'car',achats:'bag',divers:'dots',banque:'card'};
function capPill(){
 const c=S.cfg,cap=capacity(c),al=allocated(c),d=r2(cap-al);
 const cls=Math.abs(d)<0.5?'ok':d<0?'bad':'warn';
 const txt=Math.abs(d)<0.5?'Tout est réparti':d<0?money0(-d)+' répartis en trop':money0(d)+' pas encore répartis';
 return h('span',{class:'pill '+cls,'data-cap':'1',text:txt});
}
const SUMS={
 compte:()=>S.user?'Connecté : '+(S.user.email||S.user.name):'Non connecté, données sur cet appareil seulement',
 contexte:()=>'Un résumé de tes finances pour tes autres apps',
 code:()=>pinStored()?'Code demandé à l\'ouverture':'Pas de code',
 profil:()=>[perso('employeur'),perso('banque'),perso('courtier')].join(', '),
 apparence:()=>({auto:'Comme ton appareil',light:'Claire',dark:'Sombre'})[themeNow()],
 sauvegarde:()=>{const d=lastBackup();return d?'Dernière sauvegarde le '+dateLabel(d):'Aucune sauvegarde pour l\'instant'},
 revenus:c=>money0(c.salaire)+' de salaire, '+money0(c.apl)+' d\'APL, '+money0(c.mere)+' de '+perso('aideDe')+(c.primeOn?', prime '+money0(c.prime):'')+((c.revenus||[]).some(x=>x.montant>0)?', '+c.revenus.filter(x=>x.montant>0).map(x=>x.nom.toLowerCase()+' '+money0(x.montant)).join(', '):''),
 virements:c=>money0(allocated(c))+' par mois : '+money0(c.pots.matelas)+' matelas, '+money0(c.pots.pea)+' PEA, '+money0(envTotal(c))+' Livret A',
 depenses:c=>money0(depTotal(c))+' par mois, dont '+money0(c.cats.logement)+' de logement',
 matelas:c=>'Objectif '+money0(c.cible)+' ('+c.cibleMois+' mois de dépenses), départ en '+ymLabel(c.debutPlan),
 demenagement:c=>ymLabel(c.demenagement)+', dépôt de '+money0(c.depot)+(c.locapass?', avec Loca-Pass':''),
 apres:c=>'Fin en '+ymLabel(c.finAlt)+', puis '+money0(c.salaireApres)+' net, '+money0(revenuAt(c,ymAdd(c.finAlt,1)))+' après aides et impôt',
 projets:c=>[c.enfantOn?'Enfant en '+ymLabel(c.enfantDate):'Pas d\'enfant prévu',c.maisonOn?(c.maisonSeul?'maison seul':'maison à deux')+' en '+ymLabel(c.maisonDate):'pas d\'achat prévu',c.salOn?'salaire à '+money0(c.salMontant)+' en '+ymLabel(c.salDate):'',c.loyerOn?'loyer +'+money0(c.loyerHausse):'',c.voitureOn?'voiture en '+ymLabel(c.voitureDate):'',c.chomOn?c.chomMois+' mois sans emploi':'',c.enfant2On?'2e enfant en '+ymLabel(c.enfant2Date):'',c.mariageOn?'mariage en '+ymLabel(c.mariageDate):'',c.locOn?'locatif en '+ymLabel(c.locDate):''].filter(Boolean).join(', '),
 depmt:c=>{const l=c.depMT||[];if(!l.length)return 'Aucune dépense prévue pour l\'instant';const r0=refYm();let t=0;for(let k=0;k<12;k++)t+=depMTAt(c,ymAdd(r0,k));return l.length+' dépense'+(l.length>1?'s':'')+' prévue'+(l.length>1?'s':'')+', '+money0(t)+' sur les 12 prochains mois'},
 cote:c=>(c.sources||[]).length?(c.sources.length+' source'+(c.sources.length>1?'s':'')+' : +'+money0(sideTotal(c))+' par mois'+(c.sideOn?'':' (scénario désactivé)')):'Aucune pour l\'instant',
 rappels:c=>'Chaque mois le '+c.jourRappel+', à 9 h',
 infos:c=>{const n=infoAll().filter(x=>!isDone(x)).length;return n?n+' info'+(n>1?'s':'')+' à me donner':'Tout est fourni'},
 hypo:c=>'PEA : '+pct1(c.rendement)+' % après inflation, '+pct1(nominalOf(c))+' % avant'
};
function refreshSums(){
 document.querySelectorAll('#v-reglages [data-sum]').forEach(e=>{e.textContent=SUMS[e.dataset.sum](S.cfg)});
 document.querySelectorAll('#v-reglages [data-cap]').forEach(p=>{const n=capPill();p.className=n.className;p.textContent=n.textContent});
 const eq=$('reg-eq');if(eq)eq.replaceWith(equation());
 document.querySelectorAll('#v-reglages [data-sum-dep]').forEach(e=>{e.textContent=money(depTotal(S.cfg))});
}
function onCfg(){syncCible(S.cfg);saveCfg();renderAll('reglages');refreshSums()}
if(!S.secOpen){try{S.secOpen=JSON.parse(localStorage.getItem('suivi-sec')||'{}')||{}}catch(e){S.secOpen={}}}
function section(key,title,ico,col,right,...body){
 const d=h('details',{class:'card sec c12',id:'sec-'+key});
 if(S.secOpen[key])d.open=true;
 d.addEventListener('toggle',()=>{S.secOpen[key]=d.open;try{localStorage.setItem('suivi-sec',JSON.stringify(S.secOpen))}catch(e){}});
 d.append(h('summary',null,badge(ico,col,'lg'),h('div',{class:'st'},h('h3',{text:title}),h('span',{'data-sum':key,text:SUMS[key](S.cfg)})),right||null,h('span',{class:'chev'},icon('chev'))),h('div',{class:'body'},...body));
 return d;
}
function equation(){
 const c=S.cfg,ry=refYm(),F=forecast(c),full=isFull(c,ry,F),fl=monthFlows(c,ry,full),dep=(fl.items.find(i=>i.k==='dep')||{v:0}).v;
 const op=k=>h('span',{class:'eqop'+(k==='equal'?' eqeq':'')},icon(k));
 /* quand le mois a plus que les dépenses habituelles, on dit quoi, sinon le total ne colle pas avec « Dépenses prévues » */
 const lp=lpCostAt(baseCfg(c),ry),plus=(c.ponctuel||[]).filter(u=>u.ym===ry&&u.montant>0).map(u=>money0(u.montant)+(u.nom?' '+u.nom:' de dépense unique'));
 if(lp>0.5)plus.push(money0(lp)+' de Loca-Pass');
 const detail=plus.length?money0(dep-onceAt(c,ry)-lp)+' habituels + '+plus.join(' + '):'';
 const x=[];
 if(c.primeOn&&c.prime>0&&ry<c.primeDebut)x.push(h('span',{class:'pill acc'},'+ '+money0(c.prime)+' de prime dès '+ymLabel(c.primeDebut)));
 if(fl.libre>0.5)x.push(h('span',{class:'pill warn'},money0(fl.libre)+' pas encore répartis'));
 if(c.titres>0)x.push(h('span',{class:'pill'},'+ '+money0(c.titres)+' de titres-restaurant'));
 const src='Salaire + APL'+(ry<=c.mereFin&&c.mere>0?' + '+perso('aideDe'):'')+(c.primeOn&&ry>=c.primeDebut?' + prime':'');
 return h('div',{class:'card c12',id:'reg-eq'},
  chead('Ton mois en un coup d\'œil',null,'euro','--accent'),
  h('p',{class:'sub',text:'En '+ymLabel(ry)+' : ce qui rentre, moins ce que tu dépenses, donne ce que tu vires vers l\'épargne.'}),
  h('div',{class:'eq'},
   h('div',{class:'eqb'},badge('euro','--c-sal'),h('div',null,h('span',{text:src}),h('b',{text:money0(fl.revenus)}))),
   op('minus'),
   h('div',{class:'eqb'},badge('cart','--c-speciaux'),h('div',null,h('span',{text:'Dépenses'}),h('b',{text:money0(dep)}),detail?h('small',{class:'hint',text:detail}):null)),
   op('equal'),
   h('div',{class:'eqb eqres'},badge('repeat'),h('div',null,h('span',{text:onceAt(c,ry)>0.5?'À virer en '+ymLabel(ry):'À virer chaque mois'}),h('b',{text:money0(fl.epargne)})))
  ),
  x.length?h('div',{class:'eqx'},x):null
 );
}
function renderReglages(){
 const el=$('v-reglages'),c=S.cfg;
 el.replaceChildren();
 el.append(h('div',{class:'vhead'},h('h2',{text:'Réglages'}),h('p',{text:'Les hypothèses du plan, rangées par thème. Ouvre une section pour la modifier : tout se met à jour aussitôt.'})));
 const g=h('div',{class:'grid'});
 g.append(equation());
 g.append(section('revenus','Revenus','euro','--c-sal',null,
  h('div',{class:'form'},
   numField('Salaire net',()=>c.salaire,v=>{c.salaire=v},null,'briefcase','--c-sal'),
   numField('APL',()=>c.apl,v=>{c.apl=v},null,'home','--c-sal'),
   numField('Aide de '+perso('aideDe'),()=>c.mere,v=>{c.mere=v},null,'user','--c-mere'),
   numField("Prime d'activité",()=>c.prime,v=>{c.prime=v},null,'sparkle','--c-prime'),
   numField('Titres-restaurant (hors budget)',()=>c.titres,v=>{c.titres=v},null,'utensils','--c-speciaux'),
   monthField("Dernier mois de l'aide de "+perso('aideDe'),()=>c.mereFin,v=>{c.mereFin=v}),
   monthField("Premier mois de la prime d'activité",()=>c.primeDebut,v=>{c.primeDebut=v})
  ),
  h('div',{style:'margin-top:14px'},switchField("Compter la prime d'activité à partir de "+ymLabel(c.primeDebut),()=>c.primeOn,v=>{c.primeOn=v})),
  revenusEditor()
 ));
 g.append(section('virements','Virements du mois','repeat','--accent',null,
  h('div',{style:'display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px'},h('p',{class:'sub',style:'margin:0',text:'Ce qui part vers chaque pot chaque mois.'}),capPill()),
  h('div',{class:'form'},
   numField('Matelas (LEP)',()=>c.pots.matelas,v=>{c.pots.matelas=v},null,'shield','--c-matelas'),
   numField('PEA',()=>c.pots.pea,v=>{c.pots.pea=v},null,'pea','--c-pea'),
  ),
  h('div',{class:'subh'},badge('wallet','--c-env1','xs'),'Enveloppes du Livret A'),
  h('div',{class:'form'},ENV.map(([k,n,col,ic])=>numField(n,()=>c.pots[k],v=>{c.pots[k]=v},null,ic,col))),
  h('p',{class:'hint',style:'margin-top:10px',text:"Trains : environ 2 allers-retours l'été à 80-90 € et un à Noël, soit 300 à 400 € par an."}),
  h('div',{class:'subh'},badge('calendar','--accent','xs'),'Quand'),
  h('div',{class:'form'},numField('Jour de paie (0 si tu ne sais pas encore)',()=>c.jourPaie,v=>{c.jourPaie=Math.min(31,Math.round(v))},'du mois','calendar','--accent'),
   numField('Jour des virements (0 : le jour de paie)',()=>c.jourVirement,v=>{c.jourVirement=Math.min(31,Math.round(v))},'du mois','repeat','--accent')),
  h('p',{class:'hint',style:'margin-top:10px',text:"Il sert à dater tes virements dans « Ton épargne du mois »."})
 ));
 g.append(section('depmt','Dépenses moyen terme','wallet','--c-env1',null,
  h('p',{class:'sub',text:'Tes voyages, cadeaux et trains prévus, avec le budget que tu imagines et le mois où ça tombe. Ils apparaissent dans la Projection, partie moyen terme.'}),
  depMTEditor()
 ));
 g.append(section('depenses','Dépenses prévues','cart','--c-speciaux',null,
  h('p',{class:'sub',text:'Sert uniquement à calculer ce qui reste pour épargner. Le suivi des dépenses se fait dans l\'appli de ta banque.'}),
  h('div',{class:'rows'},CATS.map(([k,n])=>catRow(k,n,CAT_IC[k]))),
  h('div',{class:'total'},h('span',{class:'muted',text:'Total des dépenses'}),h('b',{'data-sum-dep':'1',text:money(depTotal(c))}))
 ));
 g.append(section('matelas','Matelas et départ du plan','shield','--c-matelas',null,
  h('p',{class:'sub',text:"L'objectif suit tes dépenses : "+c.cibleMois+' mois × '+money0(depTotal(c))+' = '+money0(c.cible)+". Si ton loyer ou tes charges augmentent, il augmente tout seul. 3 mois suffisent en CDI ; vise 6 mois avec un crédit immobilier, des enfants ou en indépendant. Au-delà de 10 000 € (plafond du LEP), le reste va sur le Livret A."}),
  h('div',{class:'form'},
   monthField('Premier mois du plan',()=>c.debutPlan,v=>{c.debutPlan=v},'flag','--accent'),
   numField('Objectif du matelas',()=>c.cibleMois,v=>{c.cibleMois=Math.max(1,Math.min(24,Math.round(v)))},'mois','target','--c-matelas'),
   numField('Matelas au départ',()=>c.soldeMatelas,v=>{c.soldeMatelas=v},null,'shield','--c-matelas'),
   numField('PEA au départ',()=>c.soldePea,v=>{c.soldePea=v},null,'pea','--c-pea'),
   numField('Livret A au départ',()=>c.soldeLivret,v=>{c.soldeLivret=v},null,'wallet','--c-voyages')
  )
 ));
 g.append(section('demenagement','Déménagement','truck','--c-pea',null,
  h('p',{class:'sub',text:"L'Avance Loca-Pass couvre jusqu'à 1 200 € du dépôt et se rembourse en 25 mois, à partir du 3e mois."}),
  h('div',{class:'form'},
   numField('Dépôt de garantie',()=>c.depot,v=>{c.depot=v},null,'key','--c-pea'),
   monthField('Mois du déménagement',()=>c.demenagement,v=>{c.demenagement=v},'truck','--c-pea')
  ),
  h('div',{style:'margin-top:14px'},switchField("Utiliser l'Avance Loca-Pass",()=>c.locapass,v=>{c.locapass=v}))
 ));
 g.append(section('apres',"Après l'alternance",'briefcase','--c-sal',null,
  h('p',{class:'sub',text:"L'aide de "+perso('aideDe')+" s'arrête, l'APL et la prime d'activité baissent, et tu commences à payer l'impôt : ton salaire d'apprenti n'est pas imposable, celui du CDI l'est. La règle de la moitié se calcule sur ce qui reste vraiment : si ça monte, la moitié de la hausse va à l'épargne ; si ça baisse, c'est l'épargne qui baisse."}),
  h('div',{class:'form'},
   numField("Salaire net en CDI",()=>c.salaireApres,v=>{c.salaireApres=v},null,'briefcase','--c-sal'),
   monthField("Fin de l'alternance",()=>c.finAlt,v=>{c.finAlt=v},'flag','--c-sal'),
   monthField('Arrivée chez '+perso('employeur'),()=>c.entree,v=>{c.entree=v},'calendar','--muted')
  ),
  h('div',{class:'subh'},badge('euro','--c-sal','xs'),'Aides et impôt par mois, après l\'alternance'),
  h('div',{class:'form'},
   autoField('APL',"aplApres",()=>aplEst(S.cfg,S.cfg.salaireApres),'home','--c-apl'),
   c.primeOn&&c.primeApres?autoField("Prime d'activité","primeApresM",()=>primeEst(S.cfg.salaireApres,aplApresOf(S.cfg)),'sparkle','--c-prime'):null,
   autoField('Impôt sur le revenu',"impotApres",()=>impotEst(S.cfg.salaireApres),'clipboard','--muted')
  ),
  h('p',{class:'hint',style:'margin-top:8px',text:(()=>{const a=revenuAt(c,c.finAlt),b=revenuAt(c,ymAdd(c.finAlt,1));return 'Ce qui reste chaque mois : '+money0(a)+' en '+ymLabel(c.finAlt)+', puis '+money0(b)+' en CDI ('+(b>=a?'+':'−')+money0(Math.abs(b-a))+'). Estimations 2026 pour une personne seule sans enfant : vérifie l\'APL et la prime sur caf.fr, l\'impôt sur impots.gouv.fr (taux de prélèvement), puis saisis tes montants.'})()}),
  h('div',{style:'margin-top:14px'},switchField("Garder la prime d'activité après l'alternance",()=>c.primeApres,v=>{c.primeApres=v}))
 ));
 g.append(section('projets','Projets de vie','flag','--c-speciaux',null,
  h('p',{class:'sub',text:'Des scénarios indépendants : active ceux que tu veux, ils se combinent. Tu peux aussi les basculer depuis la Projection.'}),
  h('div',{class:'subh proj first'},badge('user','--c-speciaux','sm'),'Un enfant'),
  switchField('Prévoir un enfant',()=>c.enfantOn,v=>{c.enfantOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Ton année de naissance',()=>c.enfantNaissance,v=>{c.enfantNaissance=Math.round(v)},' ','user','--c-speciaux'),
   numField('Ta part des dépenses',()=>c.enfantPart,v=>{c.enfantPart=Math.min(100,v)},'%','users','--c-speciaux'),
   numField('Coût 0 à 2 ans (foyer)',()=>c.enfantCouts.b0,v=>{c.enfantCouts.b0=v},'€/mois','user','--c-speciaux'),
   numField('Coût 3 à 5 ans',()=>c.enfantCouts.b3,v=>{c.enfantCouts.b3=v},'€/mois','user','--c-speciaux'),
   numField('Coût 6 à 11 ans',()=>c.enfantCouts.b6,v=>{c.enfantCouts.b6=v},'€/mois','user','--c-speciaux'),
   numField('Coût 12 à 17 ans',()=>c.enfantCouts.b12,v=>{c.enfantCouts.b12=v},'€/mois','user','--c-speciaux'),
   monthField("Arrivée de l'enfant",()=>c.enfantDate,v=>{c.enfantDate=v},'calendar','--c-speciaux')
  ),
  h('div',{style:'margin-top:12px'},switchField('Compter la prime de naissance (1 093 €, selon vos revenus)',()=>c.enfantAides,v=>{c.enfantAides=v})),
  h('div',{class:'subh proj'},badge('home','--c-pea','sm'),'Une maison'),
  switchField('Prévoir l\'achat',()=>c.maisonOn,v=>{c.maisonOn=v}),
  (()=>{const b1=h('button',{type:'button','aria-pressed':String(!!c.maisonSeul),text:'Seul'}),b2=h('button',{type:'button','aria-pressed':String(!c.maisonSeul),text:'En couple'});
   const set=v=>{S.cfg.maisonSeul=v;syncCible(S.cfg);saveCfg();renderAll();renderReglages()};b1.addEventListener('click',()=>set(true));b2.addEventListener('click',()=>set(false));
   return h('div',{style:'display:flex;align-items:center;gap:10px;margin-top:12px;flex-wrap:wrap'},h('span',{class:'muted',style:'font-size:13px;font-weight:600',text:'Tu achètes :'}),h('div',{class:'seg'},b1,b2))})(),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Prix du bien',()=>c.maisonPrix,v=>{c.maisonPrix=v},null,'home','--c-pea'),
   c.maisonSeul?null:numField('Ta part (en couple)',()=>c.maisonPart,v=>{c.maisonPart=Math.min(100,v)},'%','users','--c-pea'),
   numField('Apport (hors frais)',()=>c.maisonApport,v=>{c.maisonApport=Math.min(100,v)},'%','wallet','--c-pea'),
   numField('Frais de notaire',()=>c.maisonNotaire,v=>{c.maisonNotaire=Math.min(20,v)},'%','clipboard','--c-pea'),
   numField('Taux du prêt',()=>c.maisonTaux,v=>{c.maisonTaux=Math.min(15,v)},'%','percent','--c-pea'),
   numField('Durée du prêt',()=>c.maisonDuree,v=>{c.maisonDuree=Math.max(5,Math.min(30,Math.round(v)))},'ans','clock','--c-pea'),
   numField('Assurance emprunteur',()=>c.maisonAssur,v=>{c.maisonAssur=Math.min(3,v)},'%/an','shield','--c-pea'),
   numField('Taxe foncière',()=>c.maisonTaxe,v=>{c.maisonTaxe=v},'€/an','bank','--c-pea'),
   numField('Entretien',()=>c.maisonEntretien,v=>{c.maisonEntretien=Math.min(10,v)},'%/an','refresh','--c-pea'),
   monthField("Mois de l'achat",()=>c.maisonDate,v=>{c.maisonDate=v},'calendar','--c-pea')
  ),
  h('div',{style:'margin-top:12px'},switchField('Compter mon PEE (épargne salariale) dans l\'apport',()=>c.maisonPee,v=>{c.maisonPee=v})),
  c.maisonPee?h('div',{class:'form',style:'margin-top:12px'},
   numField('PEE aujourd\'hui',()=>c.peeSolde,v=>{c.peeSolde=v},null,'wallet','--c-pea'),
   numField('Versé sur le PEE par an',()=>c.peeAn,v=>{c.peeAn=v},'€/an','repeat','--c-pea')):null,
  c.maisonPee?h('p',{class:'hint',style:'margin-top:8px',text:'Participation et intéressement placés sur le PEE. Il grossit au même rendement que le PEA et paie l\'apport en premier : l\'achat de la résidence principale permet de le débloquer avant 5 ans.'}):null,
  h('p',{class:'hint',style:'margin-top:10px',text:'Valeurs par défaut : taux moyen sur 25 ans en décembre 2026, frais de notaire de l\'ancien, taxe foncière moyenne en France, 1 % du prix par an pour l\'entretien. Garantie du prêt : 1,5 % du montant emprunté.'}),
  h('div',{class:'subh proj'},badge('briefcase','--c-sal2','sm'),'Un changement de salaire'),
  switchField('Prévoir un changement de salaire',()=>c.salOn,v=>{c.salOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Nouveau salaire net',()=>c.salMontant,v=>{c.salMontant=v},null,'briefcase','--c-sal2'),
   numField('Part de la hausse épargnée',()=>c.salPart,v=>{c.salPart=Math.min(100,v)},'%','percent','--c-sal2'),
   monthField('À partir de',()=>c.salDate,v=>{c.salDate=v},'calendar','--c-sal2')
  ),
  h('p',{class:'hint',style:'margin-top:10px',text:'Une hausse : la part choisie va à l\'épargne (la règle conseille la moitié). Une baisse : elle est retirée en entier de ton épargne. Un salaire plus élevé peut réduire la prime d\'activité et l\'APL, non compté ici.'}),
  h('div',{class:'subh proj'},badge('key','--c-voyages','sm'),'Une hausse de loyer'),
  switchField('Prévoir une hausse de loyer',()=>c.loyerOn,v=>{c.loyerOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Loyer en plus',()=>c.loyerHausse,v=>{c.loyerHausse=v},'€/mois','key','--c-voyages'),
   monthField('À partir de',()=>c.loyerDate,v=>{c.loyerDate=v},'calendar','--c-voyages')),
  h('p',{class:'hint',style:'margin-top:10px',text:'Par exemple un appartement plus grand au déménagement. L\'APL peut changer aussi, non compté ici. Le surcoût s\'arrête si tu achètes la maison.'}),
  h('div',{class:'subh proj'},badge('car','--c-env1','sm'),'Une voiture'),
  switchField('Prévoir une voiture',()=>c.voitureOn,v=>{c.voitureOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Prix d\'achat',()=>c.voiturePrix,v=>{c.voiturePrix=v},null,'car','--c-env1'),
   numField('Coût par mois',()=>c.voitureMois,v=>{c.voitureMois=v},'€/mois','repeat','--c-env1'),
   monthField('Achat en',()=>c.voitureDate,v=>{c.voitureDate=v},'calendar','--c-env1')),
  h('p',{class:'hint',style:'margin-top:10px',text:'Le prix sort du matelas le mois de l\'achat. Le coût mensuel regroupe assurance (chère les premières années de permis), carburant, entretien, contrôle technique et stationnement.'}),
  h('div',{class:'subh proj'},badge('alert','--c-env4','sm'),'Une perte d\'emploi'),
  switchField('Tester une période sans emploi',()=>c.chomOn,v=>{c.chomOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Durée',()=>c.chomMois,v=>{c.chomMois=Math.max(1,Math.min(24,Math.round(v)))},'mois','clock','--c-env4'),
   numField('Allocation (part du salaire net)',()=>c.chomTaux,v=>{c.chomTaux=Math.min(100,v)},'%','percent','--c-env4'),
   monthField('À partir de',()=>c.chomDate,v=>{c.chomDate=v},'calendar','--c-env4')),
  h('p',{class:'hint',style:'margin-top:10px',text:'L\'allocation chômage (ARE) vaut en général 65 à 75 % du salaire net. Mets 0 % pour une démission sans droits. La prime d\'activité s\'arrête pendant cette période. C\'est le vrai test de ton matelas.'}),
  h('div',{class:'subh proj'},badge('users','--c-enfant2','sm'),'Un 2e enfant'),
  switchField('Prévoir un 2e enfant',()=>c.enfant2On,v=>{c.enfant2On=v}),
  h('div',{class:'form',style:'margin-top:12px'},monthField('Arrivée du 2e enfant',()=>c.enfant2Date,v=>{c.enfant2Date=v},'calendar','--c-enfant2')),
  h('p',{class:'hint',style:'margin-top:10px',text:'Mêmes coûts par âge et même part que pour le premier enfant (réglés plus haut), et même matériel à la naissance. Avec deux enfants, les allocations familiales arrivent : 152,25 € par mois pour le foyer depuis avril 2026 (sous 79 980 € de revenus), ta part est déduite. Elles s\'arrêtent quand l\'aîné a 20 ans.'}),
  h('div',{class:'subh proj'},badge('heart','--c-mariage','sm'),'Un mariage ou un PACS'),
  switchField('Prévoir un mariage ou un PACS',()=>c.mariageOn,v=>{c.mariageOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Coût total (pour le couple)',()=>c.mariageCout,v=>{c.mariageCout=v},null,'heart','--c-mariage'),
   numField('Ta part',()=>c.mariagePart,v=>{c.mariagePart=Math.min(100,v)},'%','users','--c-mariage'),
   monthField('Date',()=>c.mariageDate,v=>{c.mariageDate=v},'calendar','--c-mariage')),
  h('p',{class:'hint',style:'margin-top:10px',text:'Un mariage coûte près de 20 000 € en moyenne en France en 2026. Un PACS est presque gratuit : mets seulement le budget de la fête. Ta part sort du PEA, le manque éventuel du matelas.'}),
  h('div',{class:'subh proj'},badge('bank','--c-loc','sm'),'Un investissement locatif'),
  switchField('Prévoir un investissement locatif',()=>c.locOn,v=>{c.locOn=v}),
  h('div',{class:'form',style:'margin-top:12px'},
   numField('Prix du bien',()=>c.locPrix,v=>{c.locPrix=v},null,'bank','--c-loc'),
   numField('Apport (hors frais)',()=>c.locApport,v=>{c.locApport=Math.min(100,v)},'%','wallet','--c-loc'),
   numField('Frais de notaire',()=>c.locNotaire,v=>{c.locNotaire=Math.min(20,v)},'%','clipboard','--c-loc'),
   numField('Taux du prêt',()=>c.locTaux,v=>{c.locTaux=Math.min(15,v)},'%','percent','--c-loc'),
   numField('Durée du prêt',()=>c.locDuree,v=>{c.locDuree=Math.max(5,Math.min(30,Math.round(v)))},'ans','clock','--c-loc'),
   numField('Assurance emprunteur',()=>c.locAssur,v=>{c.locAssur=Math.min(3,v)},'%/an','shield','--c-loc'),
   numField('Loyer perçu',()=>c.locLoyer,v=>{c.locLoyer=v},'€/mois','key','--c-loc'),
   numField('Charges et impôts',()=>c.locCharges,v=>{c.locCharges=Math.min(100,v)},'% du loyer','percent','--c-loc'),
   monthField("Mois de l'achat",()=>c.locDate,v=>{c.locDate=v},'calendar','--c-loc')),
  h('p',{class:'hint',style:'margin-top:10px',text:'Tu achètes seul pour louer. Charges : taxe foncière, copropriété, assurance, gestion, mois sans locataire et impôts sur les loyers, en général 25 à 35 % du loyer. L\'apport et les frais sortent du PEA. Le crédit et le loyer commencent le mois suivant l\'achat.'})
 ));
 g.append(section('cote','Revenus en plus','up','--c-side',null,
  h('p',{class:'sub',text:'Tes sources de revenus en plus du salaire. Elles forment le scénario « Revenus en plus » de la Projection.'}),
  sourcesEditor()
 ));
 g.append(section('hypo','Hypothèse de rendement','percent','--c-pea',null,
  h('p',{class:'sub',text:'Sert aux courbes « avec rendement » du PEA. Change l\'un des deux taux : l\'autre suit, selon l\'inflation estimée.'}),
  rateForm(c,
   numField('Après inflation (utilisé par l\'app)',()=>c.rendement,v=>{c.rendement=Math.min(15,Math.round(v*10)/10)},'%','pea','--c-pea'),
   numField('Avant inflation (le chiffre affiché partout)',()=>nominalOf(c),v=>{c.rendement=realFrom(v,c.inflation??2)},'%','chart','--c-pea'),
   numField('Inflation estimée par an',()=>c.inflation??2,v=>{c.inflation=Math.min(20,Math.round(v*10)/10)},'%','up','--muted')),
  h('div',{class:'form',style:'margin-top:12px'},numField('Taux du LEP (ton matelas)',()=>c.lepTaux,v=>{c.lepTaux=Math.min(10,Math.round(v*100)/100)},'%','matelas','--c-matelas')),
  h('p',{class:'hint',style:'margin-top:8px',text:'2,5 % depuis le 1er août 2026, revu chaque 1er février et 1er août. Comme tout est en euros d\'aujourd\'hui, l\'app compte ce qu\'il rapporte au-delà de l\'inflation : environ '+pct1(lepReel(c)*100)+' % par an. Le Livret A n\'est pas compté.'}),
  h('div',{class:'defs',style:'margin-top:12px'},
   h('div',{class:'def'},h('b',{text:'Pourquoi l\'app utilise le taux après inflation'}),h('p',{style:'margin-top:6px',text:'Ton salaire, ton loyer et tes dépenses restent fixes dans la projection : tout est compté en euros d\'aujourd\'hui. Le rendement doit l\'être aussi, sinon l\'épargne grossirait avec l\'inflation mais pas les dépenses.'})),
   h('div',{class:'def'},h('b',{text:'Repères pour un ETF World'}),h('p',{style:'margin-top:6px',text:'MSCI World depuis 1970 : environ 8,4 % par an en euros avant inflation, soit environ 5 % après. Pour une projection, 4 % après inflation est plus prudent (frais de l\'ETF, marchés chers aujourd\'hui). Des moyennes passées, pas une promesse : la pire baisse a été de 54 % (2007-2009).'})))
 ));
 g.append(section('rappels','Rappels','calendar','--accent',null,
  h('p',{class:'sub',text:"Une page web ne peut pas t'envoyer de notification quand elle est fermée. Le plus fiable : un rappel qui revient chaque mois dans l'agenda de ton téléphone. L'accueil te signale aussi quand tes soldes ne sont pas à jour."}),
  h('div',{class:'form'},numField('Jour du rappel (1 à 28)',()=>c.jourRappel,v=>{c.jourRappel=Math.min(28,Math.max(1,Math.round(v)))},'du mois','calendar','--accent')),
  h('div',{class:'rem-btns'},
   h('a',{class:'btn primary small',href:gcalUrl(c),target:'_blank',rel:'noopener',text:'Ajouter à Google Agenda'}),
   h('button',{class:'btn small',type:'button',onclick:()=>{saveIcs(c,$('rem-msg'))},text:'Télécharger le rappel (iPhone, Outlook)'})),
  h('p',{class:'hint',id:'rem-msg',style:'margin-top:8px'}),
  h('p',{class:'hint',style:'margin-top:10px',text:"Le rappel sonne à 9 h, chaque mois. Choisis un jour après ta paie, quand les virements sont passés."})
 ));
 if(fbOn())g.append(section('compte','Compte et synchronisation','users','--accent',null,
  h('p',{class:'sub',text:S.user?"Tes données sont enregistrées dans ton compte et se synchronisent entre ton téléphone et ton ordinateur, même après un passage hors ligne.":"Connecte-toi avec Google pour retrouver tes données sur tous tes appareils. Sans connexion, elles restent seulement sur cet appareil."}),
  h('div',{class:'rem-btns'},S.user?h('button',{type:'button',class:'btn small',text:'Se déconnecter',onclick:signOutFb}):h('button',{type:'button',class:'btn primary small',text:'Se connecter avec Google',onclick:()=>{signIn()}})),
  S.authErr?h('p',{class:'hint',style:'margin-top:8px;color:var(--bad)',text:S.authErr}):null
 ));
 g.append(section('profil','Profil','user','--accent',null,
  h('p',{class:'sub',text:"Ces noms servent seulement à personnaliser les textes de l'app. Ils restent sur ton appareil, comme le reste de tes données."}),
  h('div',{class:'form'},
   textField('Employeur',()=>(c.perso||{}).employeur||'',v=>{setPerso('employeur',v)},PERSO_DEF.employeur),
   textField('Aide versée par (ex. tes parents)',()=>(c.perso||{}).aideDe||'',v=>{setPerso('aideDe',v)},PERSO_DEF.aideDe),
   textField('Banque (LEP, Livret A)',()=>(c.perso||{}).banque||'',v=>{setPerso('banque',v)},PERSO_DEF.banque),
   textField('Courtier du PEA',()=>(c.perso||{}).courtier||'',v=>{setPerso('courtier',v)},PERSO_DEF.courtier),
   textField('Ville de tes trajets en train',()=>(c.perso||{}).ville||'',v=>{setPerso('ville',v)},'ex. Lyon'),
   monthField('Mois du choix de la participation',()=>(c.perso||{}).participation||'',v=>{setPerso('participation',v)}),
   textField('Lien vers ton conseiller (bouton de l\'Accueil)',()=>(c.perso||{}).conseiller||'',v=>{setPerso('conseiller',/^https:\/\//.test(v)?v:'')},'https://…',300)
  )
 ));
 g.append(section('contexte','Partager mon contexte','users','--accent',null,
  h('p',{class:'sub',text:"OptiFi ne s'occupe que de tes finances. Tes autres apps ou conseillers (carrière, projet de vie, vie perso) ont besoin du résumé : revenus, épargne, taux d'épargne, projets datés et prochaines échéances. Ce fichier le leur donne, sans tes soldes détaillés ni ton historique."}),
  contexteBox()
 ));
 g.append(section('apparence','Apparence','sparkle','--accent',null,
  h('p',{class:'sub',text:'Ce choix vaut pour cet appareil. « Automatique » suit le réglage clair ou sombre du système.'}),
  segOf([['auto','Automatique'],['light','Clair'],['dark','Sombre']],themeNow(),'Apparence de l\'application',v=>{setTheme(v);refreshSums()})
 ));
 g.append(section('code',"Code d'accès",'lock','--accent',null,
  h('p',{class:'sub',text:"Un code à 4 chiffres demandé à l'ouverture de l'app, et quand tu y reviens après plus d'une minute. Il protège d'un regard indiscret, sur cet appareil seulement."}),
  pinBox()
 ));
 g.append(section('sauvegarde','Sauvegarde de mes données','shield','--c-matelas',null,
  h('p',{class:'sub',text:window.claude||S.user?"Tes données sont enregistrées dans "+(window.claude?"claude.ai":"ton compte")+". Tu peux aussi en garder une copie dans un fichier, ou la reprendre dans l'app installée.":"Tes données restent uniquement sur cet appareil. Fais une sauvegarde de temps en temps (et avant de changer de téléphone) : elle sert aussi à passer tes données de ton téléphone à ton ordinateur."}),
  backupBox(),
  h('p',{class:'hint',text:'OptiFi, version '+APP_V+'.'})
 ));
 el.append(g);
}
function backupBox(){
 const msg=h('p',{class:'hint',style:'margin-top:8px','aria-live':'polite'}),confirmZone=h('div');
 const inp=h('input',{type:'file',accept:'.json,application/json',style:'display:none',onchange:async()=>{
  const f=inp.files&&inp.files[0];inp.value='';confirmZone.replaceChildren();if(!f)return;
  const b=await readBackup(f);
  if(!b){msg.textContent="Ce fichier n'est pas une sauvegarde de l'app.";return}
  if(b.old){msg.textContent='Cette page utilise une ancienne version d\'OptiFi (v'+APP_V+'). Ferme tous les onglets OptiFi, rouvre l\'app, puis importe de nouveau le fichier.';return}
  if(b.ajout){const nd=Array.isArray(b.ajout.demarches)?b.ajout.demarches.length:0,ne=Array.isArray(b.ajout.events)?b.ajout.events.length:0,rm=b.ajout.retirer,pb=b.ajout.perso&&b.ajout.perso.banque;
   msg.textContent="Fichier d'ajout : "+nd+' démarche'+(nd>1?'s':'')+(ne?' et '+ne+' événement'+(ne>1?'s':''):'')+". "+(rm?"Les démarches qui n'ont plus cours sont retirées"+(pb?' et ta banque devient '+pb:'')+". "+(b.ajout.cfg?'Ton budget et ton solde de départ prennent les nouveaux montants. Tes relevés de soldes':'Tes montants, tes soldes')+" et tes cases cochées ne changent pas.":"Ils s'ajoutent à tes données sans rien effacer ; une démarche qui existe déjà est mise à jour.");
   confirmZone.append(h('div',{class:'rem-btns',style:'margin-top:8px'},
    h('button',{type:'button',class:'btn primary small',text:'Ajouter à mon parcours',onclick:()=>{const r=applyAjout(b.ajout);renderAll();show('reglages');const m=$('bk-msg');if(m)m.textContent=r.dem+' démarche'+(r.dem>1?'s':'')+' ajoutée'+(r.dem>1?'s':'')+(r.ret?', '+r.ret+' retirée'+(r.ret>1?'s':''):'')+' : retrouve-les dans Parcours.'}}),
    h('button',{type:'button',class:'btn small',text:'Annuler',onclick:()=>{confirmZone.replaceChildren();msg.textContent=''}})));
   return}
  const nb=(b.d.bal||[]).length,when=b.when?dateLabel(b.when.slice(0,10)):'date inconnue';
  msg.textContent='Sauvegarde du '+when+' : '+nb+' relevé'+(nb>1?'s':'')+' de soldes. Elle remplacera toutes les données de cet appareil.';
  confirmZone.append(h('div',{class:'rem-btns',style:'margin-top:8px'},
   h('button',{type:'button',class:'btn primary small',text:'Remplacer par cette sauvegarde',onclick:()=>{applyBackup(b.d);renderAll();show('reglages');const m=$('bk-msg');if(m)m.textContent='Sauvegarde importée.'}}),
   h('button',{type:'button',class:'btn small',text:'Annuler',onclick:()=>{confirmZone.replaceChildren();msg.textContent=''}})));
 }});
 msg.id='bk-msg';
 return h('div',null,
  h('div',{class:'rem-btns'},
   h('button',{type:'button',class:'btn primary small',text:'Exporter une sauvegarde',onclick:async()=>{const r=await exportBackup(msg);if(r==='ok'){const s=document.querySelector('[data-sum="sauvegarde"]');if(s)s.textContent=SUMS.sauvegarde()}}}),
   h('button',{type:'button',class:'btn small',text:'Importer une sauvegarde',onclick:()=>inp.click()})),
  inp,msg,confirmZone);
}
function pinBox(){
 const box=h('div',{class:'rem-btns'}),msg=h('p',{class:'hint',style:'margin-top:8px','aria-live':'polite'});
 const after=t=>ok=>{draw();if(ok)msg.textContent=t;const s=document.querySelector('[data-sum="code"]');if(s)s.textContent=SUMS.code()};
 function draw(){
  box.replaceChildren();
  if(pinStored())box.append(
   h('button',{type:'button',class:'btn small',text:'Changer le code',onclick:()=>showLock('set',after('Nouveau code enregistré.'))}),
   h('button',{type:'button',class:'btn small',text:'Supprimer le code',onclick:()=>{clearPin();after('Code supprimé.')(true)}}));
  else box.append(h('button',{type:'button',class:'btn primary small',text:'Créer un code',onclick:()=>showLock('set',after('Code enregistré.'))}));
 }
 draw();
 return h('div',null,box,msg);
}

/* ---------- Contexte partagé : résumé lisible par une autre app ou un autre conseiller ---------- */
function contexte(c){
 const ry=refYm(),t0=tauxAt(c,ry),ap=ymAdd(c.finAlt,1),t1=tauxAt(c,ap),b=current(),r=n=>Math.round(n);
 const proj=activeScen(c).map(k=>{const d=(DATE_KEYS.find(x=>x[0]===k)||[])[1];return {nom:scenName(c,k),date:d?c[d]:k==='salaire'?c.salDate:null}});
 const ech=calItems(c,forecast(c)).filter(x=>x.date&&x.date>=todayISO()&&!calDone(x)).slice(0,12).map(x=>({date:x.date,quoi:x.txt}));
 return {app:'optifi',type:'contexte-finances',v:1,date:todayISO(),
  profil:{employeur:perso('employeur'),ville:perso('ville')||null,finAlternance:c.finAlt},
  aujourdhui:{mois:ry,revenus:r(t0.rev),depensesCourantes:r(t0.dep+t0.lpc),livretA:r(t0.env),epargneLongue:r(t0.lt),tauxEpargne:Math.round(t0.taux*100)},
  apresAlternance:{mois:ap,salaireNet:c.salaireApres,apl:r(aplApresOf(c)),primeActivite:r(primeApresOf(c)),impot:r(impotOf(c)),revenus:r(t1.rev),epargneLongue:r(t1.lt),tauxEpargne:Math.round(t1.taux*100)},
  epargne:{matelas:r(b.matelas),objectifMatelas:c.cible,pea:r(b.pea),livretA:r(b.livret)},
  projets:proj,
  depensesMoyenTerme:(c.depMT||[]).map(x=>({nom:x.nom,montant:x.montant,mois:x.mois,frequence:freqTxt(x)||'une fois'})),
  prochainesEcheances:ech,
  hypotheses:{rendementApresInflation:c.rendement,inflation:c.inflation,lep:c.lepTaux}};
}
function contexteBox(){
 const msg=h('p',{class:'hint',style:'margin-top:8px','aria-live':'polite'}),txt=()=>JSON.stringify(contexte(S.cfg),null,1);
 return h('div',null,h('div',{class:'rem-btns'},
   h('button',{type:'button',class:'btn primary small',text:'Copier le résumé',onclick:async()=>{try{await navigator.clipboard.writeText(txt());msg.textContent='Résumé copié : colle-le dans ton autre app ou ta conversation.'}catch(e){msg.textContent="La copie n'a pas marché : télécharge le fichier."}}}),
   h('button',{type:'button',class:'btn small',text:'Télécharger le fichier',onclick:async()=>{const r=await saveFile('optifi-contexte-'+todayISO()+'.json',txt(),'application/json',true);msg.textContent=r==='ok'?'Fichier créé.':r==='err'?"Le fichier n'a pas pu être créé.":''}})),
  h('p',{class:'hint',text:'Pour ton agenda : Parcours, « Ajouter tous les rappels au calendrier », envoie tes échéances dans Google Agenda ou Calendrier.'}),msg);
}
