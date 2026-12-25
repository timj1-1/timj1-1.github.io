/* Listes à cocher, petits graphiques, onglet Accueil, frise, rappels agenda, courbe de l'accueil */
'use strict';
/* ---------- listes à cocher ---------- */
function isDone(it,ym){return it.store==='free'?(!!S.free[it.k]||(it.k==='i_paie'&&S.cfg.jourPaie>0)):!!(S.todo[ym]&&S.todo[ym][it.k])}
function setDone(it,ym,on){
 if(it.store==='free'){S.free=Object.assign({},S.free,{[it.k]:on});put('free',{done:Object.assign({},S.free)})}
 else{S.todo=Object.assign({},S.todo,{[ym]:Object.assign({},S.todo[ym]||{},{[it.k]:on})});put('todo_'+ym,{ym,done:Object.assign({},S.todo[ym])})}
}
function checklist(scope,items,ym){
 return h('div',null,items.map(it=>{
  const id='ck-'+scope+'-'+it.store+'-'+it.k,on=isDone(it,ym),sub=subOf(it,S.cfg);
  const cb=h('input',{type:'checkbox',id,checked:on});
  const row=h('label',{class:'check'+(on?' done':''),for:id},cb,it.ic?badge(it.ic,it.col,'sm'):null,h('span',{class:'ct'},h('span',{class:'tt',text:it.txt}),sub?h('span',{class:'ts',text:sub}):null,(()=>{const d=it.store==='free'&&typeof dueOf==='function'?dueOf(it,S.cfg):null;if(!d&&!it.gain)return null;const late=d&&!on&&d<todayISO(),[y,m,j]=d?d.split('-').map(Number):[];return h('span',{class:'tags'},d?h('span',{class:'tag due'+(late?' late':'')},(late?'En retard : avant le ':'Avant le ')+(j===1?'1er':j)+' '+MONTHS[m-1]+(String(y)!==todayISO().slice(0,4)?' '+y:'')):null,it.gain?h('span',{class:'tag',text:it.gain}):null)})()));
  cb.addEventListener('change',()=>{setDone(it,ym,cb.checked);renderAll();const n=$(id);if(n)n.focus({preventScroll:true})});
  return row;
 }));
}

/* ---------- petits graphiques ---------- */
function ring(p){
 const r=50,C=2*Math.PI*r,v=clamp(p,0,100);
 const s=sv('svg',{viewBox:'0 0 128 128',class:'ring',role:'img','aria-label':'Matelas rempli à '+Math.round(v)+' %'});
 const d=sv('defs'),g=sv('linearGradient',{id:'ring-g',x1:'0',y1:'0',x2:'1',y2:'1'});
 g.append(sv('stop',{offset:'0%',style:'stop-color:var(--c-matelas)'}),sv('stop',{offset:'100%',style:'stop-color:var(--c-pea)'}));
 d.append(g);s.append(d);
 s.append(sv('circle',{cx:64,cy:64,r,fill:'none','stroke-width':13,style:'stroke:var(--surface-2)'}));
 if(v>0)s.append(sv('circle',{cx:64,cy:64,r,fill:'none',stroke:'url(#ring-g)','stroke-width':13,'stroke-linecap':'round','stroke-dasharray':(C*v/100).toFixed(1)+' '+C.toFixed(1),transform:'rotate(-90 64 64)'}));
 s.append(svText({x:64,y:66,'text-anchor':'middle',class:'pc'},Math.round(v)+' %'),svText({x:64,y:84,'text-anchor':'middle',class:'pl'},'rempli'));
 return s;
}
function spark(F){
 const st=F.start,vals=[st.matelas+st.pea,...F.rows.map(r=>r.matelas+r.pea)],max=Math.max(...vals,1)*1.1;
 const pts=vals.map((v,i)=>[i/(vals.length-1)*300,100-Math.max(0,v)/max*94]);
 const line=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)).join(' ');
 const s=sv('svg',{viewBox:'0 0 300 100',preserveAspectRatio:'none','aria-hidden':'true'});
 const d=sv('defs'),g=sv('linearGradient',{id:'spark-g',x1:'0',y1:'0',x2:'0',y2:'1'});
 g.append(sv('stop',{offset:'0%','stop-color':'#fff','stop-opacity':'.42'}),sv('stop',{offset:'100%','stop-color':'#fff','stop-opacity':'0'}));
 d.append(g);s.append(d);
 s.append(sv('path',{d:line+' L300 100 L0 100 Z',fill:'url(#spark-g)'}));
 s.append(sv('path',{d:line,fill:'none',stroke:'#fff','stroke-width':'2.5','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}));
 return s;
}
function niceStep(maxV){const a=[250,500,1000,2000,2500,5000,10000,20000,25000,50000];for(const s of a)if(Math.ceil(maxV/s)<=5)return s;return 100000}
const kfmt=v=>v===0?'0':Math.abs(v)>=1000?(v/1000).toLocaleString('fr-FR',{maximumFractionDigits:1}).replace('-','−')+' k€':String(v).replace('-','−')+' €';

/* ---------- Accueil ---------- */
/* ---------- épargne du mois : combien virer, vers quoi, quand ---------- */
function savingsPlan(c,ym){
 const b=baseCfg(c),F=forecast(c),full=isFull(c,ym,F),row=F.rows.find(r=>r.ym===ym);
 const D=full?{n:'le PEA',ic:'pea',col:'--c-pea'}:{n:'le LEP',ic:'shield',col:'--c-matelas'};
 const pay=c.jourVirement>0?'le '+c.jourVirement+' du mois':c.jourPaie>0?'le '+c.jourPaie:'le jour de paie',auto=!!S.free.virements;
 const how=(auto?'Virement automatique':'À programmer chez '+perso('banque'))+', '+pay;
 const L=[],add=(k,amt,o)=>{amt=Math.round(amt);if(amt>0)L.push(Object.assign({k,amt},o))};
 const bonus=ym>b.finAlt?bonusApres(b):0;
 const lpCost=lpCostAt(b,ym);
 /* si le Loca-Pass ou une dépense unique dépasse la part du salaire, le reste est pris sur l'aide familiale puis la prime */
 const once=onceAt(b,ym);let sal=b.pots.matelas+bonus-lpCost-once,mere=mereAt(b,ym),prime=primeAt(b,ym);
 if(sal<0){const p=Math.min(mere,-sal);mere-=p;sal+=p}
 if(sal<0){const p=Math.min(prime,-sal);prime-=p;sal=0}
 add('v_sal',sal,{ic:D.ic,col:D.col,txt:'Du salaire vers '+D.n,sub:how+(bonus>0.5?' (dont '+money0(bonus)+' venus du CDI)':'')+(lpCost>0.5?' (après '+money0(lpCost)+' de Loca-Pass)':'')});
 add('v_pea',b.pots.pea,{ic:'pea',col:'--c-pea',txt:'Du salaire vers le PEA',sub:how});
 const SH={voyages:'voyages',trains:'trains',speciaux:'mois spéciaux',equipement:'équipement'};
 add('v_liv',envTotal(b),{ic:'wallet',col:'--c-env1',txt:'Du salaire vers le Livret A',sub:how+' : '+ENV.filter(([k])=>b.pots[k]>0).map(([k,n])=>(SH[k]||n)+' '+money0(b.pots[k])).join(', ')});
 add('v_mere',mere,{ic:'user',col:'--c-mere',txt:'De '+perso('aideDe')+' vers '+D.n,sub:"Dès que l'argent arrive, en fin de mois"});
 add('v_prime',prime,{ic:'euro',col:'--c-prime',txt:"De la prime d'activité vers "+D.n,sub:"Dès qu'elle arrive"});
 const notes=[];
 if(once>0.5)notes.push(cap1(ymLabel(ym))+' : '+money0(once)+' de moins vers '+D.n+' ('+b.ponctuel.filter(x=>x.ym===ym).map(x=>x.nom).join(', ')+'). Le mois suivant revient au montant normal.');
 if(lpCost>0.5)notes.push('Le remboursement du Loca-Pass ('+money0(lpCost)+' par mois, prélevé à part) vient en plus de tes dépenses : je l\'ai déjà retiré de ton virement du salaire.');
 if(b.primeOn&&ym<b.primeDebut&&b.prime>0)notes.push("La prime d'activité ("+money0(b.prime)+') s\'ajoutera dès '+ymLabel(b.primeDebut)+', vers '+D.n+'.');
 if(!full&&F.reach===ym&&row){const tot=b.pots.matelas+extraIn(b,ym)-lpCost,m=Math.max(0,Math.round(row.toMat)),pp=Math.round(tot-m);if(pp>0)notes.push('Ce mois-ci ton matelas se complète : '+money0(m)+' vont au LEP, et les '+money0(pp)+' restants au PEA.')}
 if(!full&&F.reach&&F.reach>ym)notes.push('Matelas complet en '+ymLabel(F.reach)+' : à partir de là, ces virements vont au PEA.');
 const total=L.reduce((a,l)=>a+l.amt,0),env=L.filter(l=>l.k==='v_liv').reduce((a,l)=>a+l.amt,0);
 return {L,total,env,long:total-env,notes,full,dep:depTotal(c)};
}
function balStatus(){
 const c=S.cfg,b=latestBal(),now=ymNow(),today=Number(todayISO().slice(8));
 if(now<c.debutPlan)return {due:false,txt:b?'Soldes au '+dateLabel(b.date):'Soldes de départ, à mettre à jour quand le plan démarre'};
 if(!b)return {due:today>=c.jourRappel,txt:"Tu n'as pas encore saisi de solde réel"};
 return {due:b.date.slice(0,7)<now&&today>=c.jourRappel,txt:'Dernière mise à jour le '+dateLabel(b.date)};
}
function flowBlock(c,ym){
 const F=forecast(c),full=isFull(c,ym,F),fl=monthFlows(c,ym,full);
 const flow=h('div',{class:'flow',role:'img','aria-label':'Répartition des revenus du mois : '+fl.items.map(i=>i.n+' '+money0(i.v)).join(', ')});
 const envK=ENV.map(e=>e[0]),main=fl.items.filter(i=>!envK.includes(i.k)),envs=fl.items.filter(i=>envK.includes(i.k));
 const segs=[],SHORT={dep:'Dépenses'};
 const segOf=i=>{const lab=h('span',{class:'fl-in'},h('b',{text:SHORT[i.k]||i.n}),h('span',{text:money0(i.v)}));const s2=h('i',{class:(i.k==='dep'||i.k==='libre')?'lt':'',style:'flex:'+i.v+' 1 0;background:var('+i.col+')',title:i.n+' : '+money(i.v)},lab);segs.push([s2,lab]);return s2};
 main.filter(i=>i.k!=='libre').forEach(i=>flow.append(segOf(i)));
 if(envs.length)flow.append(h('span',{class:'flow-grp',style:'flex:'+fl.env+' 1 0',title:'Livret A : '+money(fl.env)},envs.map(i=>h('i',{style:'flex:'+i.v+' 1 0;background:var('+i.col+')',title:i.n+' : '+money(i.v)}))));
 main.filter(i=>i.k==='libre').forEach(i=>flow.append(segOf(i)));
 const pc=v=>(fl.revenus>0?Math.round(v/fl.revenus*100):0)+' %',depV=(fl.items.find(i=>i.k==='dep')||{v:0}).v;
 const pcItem=(lab,v,col)=>h('div',{class:'pc-i'},h('i',{class:'dot',style:'background:var('+col+')'}),h('span',{text:lab}),h('b',{text:pc(v)}));
 const fitFlow=()=>{if(!flow.isConnected||!flow.clientWidth)return;segs.forEach(([s2,lab])=>{s2.classList.toggle('nolab',lab.offsetWidth>s2.clientWidth)})};
 if(S.flowRO)S.flowRO.disconnect();
 if(typeof ResizeObserver!=='undefined'){S.flowRO=new ResizeObserver(()=>fitFlow());S.flowRO.observe(flow)}else requestAnimationFrame(fitFlow);
 return h('div',{class:'mc-flow'},
  h('div',{class:'group-t',text:'Sur '+money0(fl.revenus)+' de revenus en '+ymLabel(ym)}),
  flow,
  h('div',{class:'pcts'},pcItem('Dépenses',depV,'--c-dep'),pcItem('Épargne',fl.longTerme,full?'--c-pea':'--c-matelas'),envs.length?pcItem('Projets (Livret A)',fl.env,'--c-env1'):null,fl.libre>0.5?pcItem('Non réparti',fl.libre,'--faint'):null),
  fl.libre<-0.5?h('p',{class:'pill bad',style:'margin-top:10px',text:'Tes virements prévus dépassent de '+money0(-fl.libre)+' ce qui reste après tes dépenses ('+money0(capacity(S.cfg))+') : ce mois-ci, ton compte courant finirait à −'+money0(-fl.libre)+'. Baisse un virement ou un budget dans Réglages.'}):null);
}
function monthCard(){
 const c=S.cfg,now=ymNow(),pre=now<c.debutPlan,ym=pre?c.debutPlan:now,sp=savingsPlan(c,ym),mois=MONTHS[ymParts(ym)[1]-1];
 const vItems=sp.L.map(l=>Object.assign({store:'month'},l)),tasks=monthTasks(now).items.filter(it=>it.k!=='point'),bs=balStatus();
 const all=pre?tasks.map(t=>[t,now]):vItems.map(t=>[t,ym]).concat(tasks.map(t=>[t,now]));
 const doneN=all.filter(([it,y])=>isDone(it,y)).length;
 const vrow=it=>{
  const on=!pre&&isDone(it,ym),id='ck-acc-sv-'+it.k;
  const body=[badge(it.ic,it.col,'sm'),h('span',{class:'ct'},h('span',{class:'tt',text:it.txt}),h('span',{class:'ts',text:it.sub})),h('span',{class:'amt',text:money0(it.amt)})];
  if(pre){const fait=isDone(it,ym);if(fait)body[1]=h('span',{class:'ct'},h('span',{class:'tt',text:it.txt}),h('span',{class:'ts',text:'Déjà fait'}));return h('div',{class:'check sv-row static'+(fait?' done':'')},...body)}
  const cb=h('input',{type:'checkbox',id,checked:on});
  cb.addEventListener('change',()=>{setDone(it,ym,cb.checked);renderAll();const n=$(id);if(n)n.focus({preventScroll:true})});
  return h('label',{class:'check sv-row'+(on?' done':''),for:id},cb,...body);
 };
 const notes=sp.notes.filter(t=>!t.startsWith('Matelas complet en'));
 const totBox=h('div',{class:'sv-top'},h('div',{class:'sv-tot'},money0(sp.total),h('small',null,(pre?(onceAt(c,ym)>0.5?'à virer en ':'à virer chaque mois, dès ')+ymLabel(ym):'à virer en '+mois)+' : '+money0(sp.long)+' d\'épargne et '+money0(sp.env)+' de projets')));
 const body=pre?[
  h('div',{class:'group-t',style:'margin-top:4px',text:'À faire maintenant'}),checklist('acc',tasks,now),
  h('div',{class:'mc-sep'}),
  h('div',{class:'group-t',text:onceAt(c,ym)>0.5?'Le premier mois':'Puis chaque mois'}),totBox,h('div',null,vItems.map(vrow))
 ]:[
  totBox,h('div',null,vItems.map(vrow)),
  tasks.length?h('div',{class:'group-t',text:'Aussi ce mois-ci'}):null,tasks.length?checklist('acc',tasks,now):null
 ];
 return cardId('mois','c12',
  chead(pre?'Avant '+MONTHS[ymParts(c.debutPlan)[1]-1]+' : mettre en place':'Ce mois-ci : '+mois,h('span',{class:'pill '+(doneN===all.length&&all.length?'ok':'acc'),text:doneN+' / '+all.length+(pre?' faits':' cochés')}),pre?'flag':'calendar','--accent'),
  ...body,
  ...notes.map(t=>h('p',{class:'sv-note',text:t})),
  h('p',{class:'sv-note',text:'Le reste du compte courant ('+money0(sp.dep)+' de dépenses prévues) est fait pour vivre.'}),
  flowBlock(c,ym),
  h('div',{class:'sv-bal'},h('div',{class:'tx'},h('b',{text:bs.due?'Tes soldes sont à mettre à jour':'Tes soldes'}),h('span',{class:'muted',text:bs.txt})),h('button',{class:'btn small'+(bs.due?' primary':''),type:'button',onclick:openBal,text:'Mettre à jour mes soldes'})),
  more('Comprendre le trajet de ton argent','conseils','flux')
 );
}
/* ---------- frise du parcours (accueil) ---------- */
function journey(c){
 const F=forecast(c),now=ymNow(),b=current(),start=c.debutPlan;
 const full0=b.matelas>=c.cible-0.005||F.already,reach=full0?null:F.reach;
 const phase=now<start?0:(full0||(reach&&now>reach))?2:1;
 const major=events(c,project(baseCfg(c))).filter(e=>e.s&&e.ym>=now).slice(0,4);
 return {F,now,b,start,full0,reach,phase,major};
}
function frise(c){
 const J=journey(c),{now,start,reach,phase}=J,sp=savingsPlan(c,refYm());
 const today=new Date(todayISO()+'T00:00:00'),d0=Math.round((new Date(start+'-01T00:00:00')-today)/864e5);
 const dayF=Math.min(1,(Number(todayISO().slice(8))-1)/30);
 const FL=[2,3,4];let frac;
 if(phase===0)frac=0.25+dayF*0.5;
 else if(phase===1){const tot=reach?monthsBetween(start,reach)+1:12;frac=clamp((monthsBetween(start,now)+dayF)/tot,0.02,0.98)}
 else frac=clamp((reach?monthsBetween(reach,now):monthsBetween(start,now))/60+0.05,0.05,0.95);
 const pos=(FL.slice(0,phase).reduce((a,x)=>a+x,0)+FL[phase]*frac)/9*100;
 const until=d0<=13?d0+' jour'+(d0>1?'s':''):d0<45?Math.round(d0/7)+' semaines':Math.round(d0/30)+' mois';
 const pctM=c.cible>0?Math.round(Math.min(1,J.b.matelas/c.cible)*100):0;
 const head=phase===0?'Mise en place : le plan démarre dans '+until:phase===1?'Phase 1 : tu remplis le matelas ('+pctM+' %)':'Phase 2 : matelas plein, tu fais grandir ton PEA';
 const sub=phase===0?'Puis phase 1 : remplir le matelas, de '+ymLabel(start)+(reach?' à '+ymLabel(reach):'')+'.':phase===1?(reach?'Matelas complet en '+ymLabel(reach)+'. Ensuite, tout part vers le PEA.':'Le matelas se remplit chaque mois.'):'Chaque mois, '+money0(sp.long)+' partent au PEA.';
 const SEG=[['Mise en place','déc.'],['Phase 1 · matelas',''],['Phase 2 · PEA','']];
 const segLab=[ymShort(ymAdd(start,-1)),ymShort(start)+(reach?' → '+ymShort(reach):''),reach?'dès '+ymShort(ymAdd(reach,1)):J.full0?'en cours':'ensuite'];
 const mk=h('div',{class:'jr-now'+(pos<10?' l':pos>90?' r':''),style:'left:'+pos.toFixed(1)+'%'},h('span',{text:"Aujourd'hui"}));
 const nm=J.major[0],mt=J.reach&&phase<2?monthsBetween(now,J.reach):null;
 const tile=(lab,val,go)=>h('button',{class:'kpi',type:'button',onclick:go},h('b',{text:val}),h('span',{text:lab}));
 return h('div',{class:'jr'},
  h('div',{class:'jr-h',text:head}),h('div',{class:'jr-s',text:sub}),
  h('div',{class:'jr-track'},mk,h('div',{class:'jr-bar'},FL.map((f,i)=>h('i',{class:i<phase?'done':i===phase?'cur':'',style:'flex:'+f}))),
   h('div',{class:'jr-lab'},FL.map((f,i)=>h('div',{style:'flex:'+f},h('b',{text:SEG[i][0]}),h('span',{text:segLab[i]}))))),
  J.major.length?h('div',{class:'jr-ms'},J.major.map(e=>h('button',{type:'button',class:'jr-m',onclick:()=>goTo('actions','etapes')},icon(e.ic||'flag'),h('em',{text:ymShort(e.ym)}),e.s))):null,
  h('div',{class:'kpis'},
   tile('Matelas complet',phase===2||J.full0?'Complet':mt!==null?(mt<=0?'ce mois-ci':'dans '+mt+' mois'):'plus tard',()=>goTo('projection','courbe')),
   nm?tile(nm.s,inMonths(nm.ym),()=>goTo('actions','etapes')):tile('Prochain jalon','aucun',()=>goTo('actions','etapes')),
   tile('à virer chaque mois',money0(sp.total),()=>goTo('accueil','mois')))
 );
}
/* ---------- rappel mensuel dans l'agenda ---------- */
/* adresse de l'app dans les rappels : celle de la page installée, sinon celle de claude.ai */
const APP_URL=window.claude||!/^https?:$/.test(location.protocol)?'https://claude.ai/artifact/4gVUhxFSyyVrVRdyDphCeP':location.origin+location.pathname;
function nextRappel(day){const t=new Date(todayISO()+'T00:00:00');let y=t.getFullYear(),m=t.getMonth();if(t.getDate()>day){m++;if(m>11){m=0;y++}}return new Date(y,m,day)}
const ymdC=d=>d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0');
function gcalUrl(c){
 const d=nextRappel(c.jourRappel),e=encodeURIComponent;
 return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+e("Mettre à jour mes soldes d'épargne")+'&details='+e("Ouvre l'app, mets à jour tes soldes et vérifie tes virements du mois. "+APP_URL)+'&dates='+ymdC(d)+'T090000/'+ymdC(d)+'T091500&recur='+e('RRULE:FREQ=MONTHLY;BYMONTHDAY='+c.jourRappel)+'&ctz=Europe/Paris';
}
async function saveIcs(c,msg){
 const d=nextRappel(c.jourRappel),stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Suivi epargne//FR','CALSCALE:GREGORIAN','BEGIN:VEVENT','UID:suivi-epargne-rappel-mensuel','DTSTAMP:'+stamp,'DTSTART:'+ymdC(d)+'T090000','DTEND:'+ymdC(d)+'T091500','RRULE:FREQ=MONTHLY;BYMONTHDAY='+c.jourRappel,"SUMMARY:Mettre à jour mes soldes d'épargne","DESCRIPTION:Ouvre l'app et mets à jour tes soldes.\\n"+APP_URL,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Mettre à jour mes soldes','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'];
 const r=await saveFile('rappel-epargne.ics',L.join('\r\n'),'text/calendar');
 msg.textContent=r==='ok'?"Fichier enregistré : ouvre-le pour l'ajouter à ton calendrier.":r==='declined'?'':"L'enregistrement a échoué, utilise plutôt Google Agenda.";
}

/* ---------- rappels pour les démarches à venir ---------- */
/* Les démarches sont rangées par mois : on place le rappel le 1er (le 15 pour « mi-mois »), jamais dans le passé. */
function evDay(e){if(e.day){const t=todayISO();return e.day<t?t:e.day}let d=e.ym+(/mi-mois/.test(e.txt)?'-15':'-01');const t=todayISO();return d<t?t:d}
const remEvents=(c,P)=>events(c,P).filter(e=>e.kind==='action'&&e.ym>=ymNow()&&!(e.tasks&&e.tasks.length&&e.tasks.every(t=>S.free[t])));
const evTitle=e=>e.txt.split(/[:.]/)[0].trim().slice(0,80);
function evGcal(e){const d=evDay(e).replace(/-/g,''),e2=encodeURIComponent;return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+e2(evTitle(e))+'&details='+e2(e.txt+' '+APP_URL)+'&dates='+d+'T090000/'+d+'T093000&ctz=Europe/Paris'}
async function saveEvIcs(list,filename,msg){
 const stamp=new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',esc=t=>String(t).replace(/[\\,;]/g,m=>'\\'+m);
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Suivi epargne//FR','CALSCALE:GREGORIAN'];
 list.forEach((e,i)=>{const d=evDay(e).replace(/-/g,'');L.push('BEGIN:VEVENT','UID:suivi-epargne-'+e.ym+'-'+i+'@suivi','DTSTAMP:'+stamp,'DTSTART:'+d+'T090000','DTEND:'+d+'T093000','SUMMARY:'+esc(evTitle(e)),'DESCRIPTION:'+esc(e.txt+' '+APP_URL),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+esc(evTitle(e)),'TRIGGER:PT0S','END:VALARM','END:VEVENT')});
 L.push('END:VCALENDAR');
 const r=await saveFile(filename,L.join('\r\n'),'text/calendar');
 msg.textContent=r==='ok'?"Fichier enregistré : ouvre-le pour l'ajouter à ton calendrier (sur iPhone, il crée un événement avec alerte).":r==='declined'?'':"L'enregistrement a échoué, utilise plutôt Google Agenda.";
}

function renderAccueil(){
 const el=$('v-accueil'),c=S.cfg,F=forecast(c),b=current(),now=ymNow(),ry=refYm(),full=isFull(c,ry,F);
 const total=b.matelas+b.pea+b.livret,showR=S.showR&&c.rendement>0;
 el.replaceChildren();
 const g=h('div',{class:'grid'});
 g.append(card('hero c12',
  h('div',{style:'position:relative;z-index:1'},
   h('div',{class:'eyebrow',text:'Épargne totale'}),
   h('div',{class:'hero-num',text:money(total)}),
   h('div',{class:'hero-sub',text:b.real?'Soldes au '+dateLabel(b.date)+'.':(now<c.debutPlan?'Ton épargne au départ du plan. Mets à jour tes soldes quand il démarre.':'Solde de départ. Mets à jour tes soldes pour suivre tes progrès.')}),
   (()=>{const L=forecast(c,0,120),lr=L.rows[L.rows.length-1],gR=c.rendement>0?Math.max(0,lr.peaR-lr.pea):0,gL=lr.intCum||0,t=[];
    if(gR>=1)t.push(h('span',null,h('b',{text:'+'+money0(gR)}),' de rendement du PEA'));
    if(Math.abs(gL)>=1)t.push(h('span',null,h('b',{text:(gL>=0?'+':'−')+money0(Math.abs(gL))}),' d\'intérêts du LEP'));
    return t.length?h('button',{type:'button',class:'hero-gain',onclick:()=>goTo('projection','courbe')},h('span',null,'En 10 ans, ton argent travaille pour toi : ',...t.flatMap((x,i)=>i?[' et ',x]:[x]),', en plus de ce que tu verses')):null})()
  ),
  (()=>{const FH=forecast(c,0,heroHz()),lr=FH.rows[FH.rows.length-1],v=r=>r.matelas+(showR?r.peaR:r.pea);const heroBox=h('div',{class:'hc-box'});S.draws.accueil=()=>drawHero(heroBox,FH,showR);
   const seg=h('div',{class:'hc-seg',role:'group','aria-label':'Durée de la courbe'},HERO_HZ.map(([nm,t])=>h('button',{type:'button','aria-pressed':String(heroHz()===nm),text:t,onclick:()=>{try{localStorage.setItem('suivi-hero-hz',String(nm))}catch(e){}S.heroHz=nm;renderAccueil()}})));
   return h('div',{class:'hero-chart hc-wrap'},
    h('div',{class:'hc-top'},h('span',null,h('b',{style:'font-size:14px;text-align:left;display:inline',text:'Matelas + PEA dans '+HERO_HZ.find(x=>x[0]===heroHz())[2]}),h('br'),showR?'Avec '+rendTxt(c)+', comme la Projection':'Sommes versées, comme la Projection'),seg),
    h('button',{class:'hc-btn',type:'button',onclick:()=>goTo('projection','courbe'),'aria-label':'Matelas et PEA : '+money0(v(lr))+' prévus en '+ymLabel(lr.ym)+'. Voir la projection'},heroBox,h('span',{class:'hc-go',style:'display:block;text-align:right;margin-top:2px',text:'Voir le détail'})));})(),
  frise(c)
 ));
 {const A=aVenir(c);if(A)g.append(A)}
 {const K=consCard();if(K)g.append(K)}
 g.append(monthCard());
 g.append(tauxCard(c));
 g.append(card('c12',chead('Tes pots',h('button',{class:'link',type:'button',onclick:openBal,text:'Mettre à jour mes soldes'})),h('p',{class:'sub',text:b.real?'Soldes au '+dateLabel(b.date)+'.':'Soldes de départ.'}),potsGrid(b,c,true)));
 const tip=tipOfMonth(c,now,full);
 g.append(card('tip-card c12',h('div',{class:'eyebrow',text:'Conseil du moment'}),h('p',{style:'font-weight:700;margin-top:6px',text:tip[0]}),h('p',{class:'muted',style:'margin-top:4px;font-size:13.5px',text:tip[1]})));
 el.append(g);
 if(S.view==='accueil')requestAnimationFrame(S.draws.accueil);
}
/* ---------- À venir : les 3 prochaines échéances ou moments importants ---------- */
function aVenir(c){
 const P=project(baseCfg(c)),L=calNext(c,P,3),t=todayISO();
 if(!L.length)return null;
 const open=x=>{S.pVue='cal';try{localStorage.setItem(PV_KEY,'cal')}catch(e){}S.calYm=x.date<t&&!x.exact?ymNow():x.date.slice(0,7);S.calDay=x.exact?x.date:null;renderActions();goTo('actions','etapes')};
 return cardId('avenir','c12',chead('À venir',h('button',{class:'link',type:'button',text:'Voir le calendrier',onclick:()=>{S.pVue='cal';try{localStorage.setItem(PV_KEY,'cal')}catch(e){}S.calYm=ymNow();S.calDay=null;renderActions();goTo('actions','etapes')}}),'calendar','--accent'),
  h('div',{class:'av'},L.map(x=>{const late=x.kind==='due'&&x.date<t,[,m,d]=x.date.split('-').map(Number);
   const b=h('button',{type:'button',class:'av-i'+(late?' late':''),onclick:()=>open(x)},
    h('span',{class:'av-d'+(x.exact?'':' m')},x.exact?[h('b',{text:d}),h('span',{text:MS[m-1]})]:[h('b',{text:MS[m-1]}),h('span',{text:x.date.slice(0,4)})]),
    h('span',{class:'av-c'},h('span',{class:'av-t',text:x.txt}),h('span',{class:'av-w'+(late?' late':''),text:(x.kind==='due'?(late?'':'Échéance, '):'')+calWhen(x)})),
    icon('chev'));
   b.style.setProperty('--kc','var('+(late?'--bad':x.col)+')');return b})));
}
/* graphique de l'accueil : échelle en euros, mois, point de départ et d'arrivée chiffrés */
const HERO_HZ=[[12,'1 an','1 an'],[24,'2 ans','2 ans'],[60,'5 ans','5 ans'],[120,'10 ans','10 ans'],[240,'20 ans','20 ans']];
function heroHz(){if(!S.heroHz){let v=24;try{v=Number(localStorage.getItem('suivi-hero-hz'))||24}catch(e){}S.heroHz=HERO_HZ.some(x=>x[0]===v)?v:24}return S.heroHz}
function drawHero(box,F,showR){
 if(!box||!box.isConnected||!box.clientWidth)return;
 const W=Math.floor(box.clientWidth),H=158,m={l:42,r:14,t:22,b:22};
 const st=F.start,rows=F.rows,n=rows.length,vals=[st.matelas+st.pea,...rows.map(r=>r.matelas+(showR?r.peaR:r.pea))];
 const maxV=Math.max(...vals,1)*1.12,step=niceStep(maxV*0.8),top=Math.ceil(maxV/step)*step;
 const X=i=>m.l+(W-m.l-m.r)*(i/(vals.length-1)),Y=v=>H-m.b-(H-m.t-m.b)*(Math.max(0,v)/top);
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Matelas et PEA : '+money0(vals[0])+' au départ, '+money0(vals[vals.length-1])+' en '+ymLabel(rows[n-1].ym)});
 const d=sv('defs'),g=sv('linearGradient',{id:'spark-g',x1:'0',y1:'0',x2:'0',y2:'1'});
 g.append(sv('stop',{offset:'0%','stop-color':'#fff','stop-opacity':'.38'}),sv('stop',{offset:'100%','stop-color':'#fff','stop-opacity':'0'}));d.append(g);svg.append(d);
 const T=(a,t)=>{const e=svText(a,t);e.setAttribute('fill','rgba(255,255,255,.78)');e.setAttribute('font-size','11');e.setAttribute('font-family','inherit');return e};
 for(let v=0;v<=top+0.1;v+=step){svg.append(sv('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),stroke:'rgba(255,255,255,.18)','stroke-width':1}));svg.append(T({x:m.l-6,y:Y(v)+4,'text-anchor':'end'},kfmt(v)))}
 const lab=[[0,ymShort(st.ym)],[Math.round((vals.length-1)/2),ymShort(rows[Math.round((vals.length-1)/2)-1].ym)],[vals.length-1,ymShort(rows[n-1].ym)]];
 lab.forEach(([i,t],j)=>svg.append(T({x:X(i),y:H-6,'text-anchor':j===0?'start':j===2?'end':'middle'},t)));
 const line=vals.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' ');
 svg.append(sv('path',{d:line+' L'+X(vals.length-1)+' '+Y(0)+' L'+X(0)+' '+Y(0)+' Z',fill:'url(#spark-g)'}));
 svg.append(sv('path',{d:line,fill:'none',stroke:'#fff','stroke-width':2.5,'stroke-linejoin':'round'}));
 [[0,'start'],[vals.length-1,'end']].forEach(([i,a])=>{svg.append(sv('circle',{cx:X(i),cy:Y(vals[i]),r:4.5,fill:'#fff'}));
  const t=svText({x:a==='start'?X(i)+8:X(i)-8,y:Y(vals[i])-9,'text-anchor':a},money0(vals[i]));t.setAttribute('fill','#fff');t.setAttribute('font-weight','800');t.setAttribute('font-size','13');svg.append(t)});
 box.replaceChildren(svg);
}
function tipOfMonth(c,ym,full){
 if(ym<c.debutPlan)return ym.slice(5)==='12'?['Prépare janvier dès maintenant','Le plan démarre en janvier. Dès que le LEP est ouvert, vires-y ton matelas et garde l\'argent de tes projets sur le Livret A.']:['Mets le plan en place une fois pour toutes','Ouvre le LEP et le PEA, programme tes virements. Ensuite, le plan tourne tout seul.'];
 if(ym===ymAdd(c.demenagement,-1)||ym===c.demenagement)return ['Le déménagement est prévu dans le plan','Le reste du dépôt sort du matelas, c\'est normal. Garde les virements automatiques actifs.'];
 if(ym.slice(5)==='12')return ['Décembre coûte plus cher, et c\'est prévu','Paie les fêtes et le train de Noël avec les enveloppes Mois spéciaux et Trains. Le matelas ne bouge pas.'];
 if(full)return ['Matelas complet : change la destination','Redirige le virement du matelas et l\'aide de '+perso('aideDe')+' vers le PEA, et laisse le LEP tel quel.'];
 const T=[
  ['Épargne d\'abord, dépense ensuite','Fais tes virements dès que l\'argent du mois est arrivé. Ce qui reste sur le compte courant, tu peux le dépenser sereinement.'],
  ['Le matelas, c\'est pour les vraies urgences','Une panne, un problème de santé, une perte de revenu. Pas un voyage ni des soldes.'],
  ['Une baisse du PEA ne se vend pas','Tu continues les versements. Sur 10 ans et plus, les baisses passagères comptent peu.'],
  ['Une hausse de revenu ? La moitié en épargne','Avant de t\'habituer au nouveau niveau de vie, augmente tes virements.']
 ];
 return T[ymParts(ym)[1]%T.length];
}
const POTS=[
 {k:'matelas',n:'Matelas',col:'--c-matelas',get acc(){return 'LEP chez '+perso('banque')},role:"Les urgences, rien d'autre.",to:'comptes'},
 {k:'pea',n:'PEA',col:'--c-pea',get acc(){return cap1(perso('courtier'))+', ETF monde'},role:'Le long terme : ton patrimoine, ta liberté plus tard.',to:'comptes'},
 {k:'livret',n:'Livret A',col:'--c-env1',acc:ENV.length+' enveloppes',role:'Les dépenses prévues dans l\'année : voyages, trains, décembre, équipement.',to:'comptes'}
];
function potsGrid(b,c,compact){
 const ry=refYm(),F=forecast(c),full=isFull(c,ry,F),sp=savingsPlan(c,ry),pre=!b.real&&ymNow()<c.debutPlan;
 const toMat=full?0:sp.total-sp.env-c.pots.pea,toPea=full?sp.total-sp.env:c.pots.pea,peaFrom=F.reach?ymAdd(F.reach,1):null;
 return h('div',{class:'pots'+(compact?' compact':'')},POTS.map(p=>{
  const opened=p.k==='matelas'?S.free.lep:p.k==='pea'?S.free.pea:true;
  let mline,aline=p.acc+(opened?'':', à ouvrir');
  if(p.k==='matelas'){mline=full?'Complet':'+'+money0(toMat)+' par mois';if(!full&&F.reach)aline+=' · complet en '+ymShort(F.reach);if(pre)aline='En attente sur ton Livret A, à virer sur le LEP en '+MONTHS[ymParts(c.debutPlan)[1]-1]}
  else if(p.k==='pea')mline=toPea>0.5?'+'+money0(toPea)+' par mois':peaFrom?'Versements dès '+ymShort(peaFrom):'Versements après le matelas';
  else{mline='+'+money0(envTotal(c))+' par mois';if(pre)aline='Repart de zéro en '+MONTHS[ymParts(c.debutPlan)[1]-1]+' : '+ENV.length+' enveloppes'}
  let extra=null;
  if(p.k==='matelas')extra=h('div',{class:'bar'},h('i',{style:'width:'+clamp(c.cible>0?b.matelas/c.cible*100:0,0,100)+'%'}));
  if(p.k==='livret'){
   const tot=envTotal(c)||1;
   extra=h('div',null,
    h('div',{class:'split'},ENV.map(([k,,col])=>c.pots[k]>0?h('i',{style:'flex:'+c.pots[k]/tot+';background:var('+col+')'}):null)),
    h('div',{class:'split-l'},ENV.map(([k,n,col])=>h('span',null,h('i',{class:'dot',style:'background:var('+col+')'}),n+' ~'+money0(b.livret*c.pots[k]/tot)))));
  }
  const el=h('button',{type:'button',class:'pot',onclick:()=>goTo('conseils',p.to),'aria-label':p.n+' : '+money(b[p.k])+'. Voir à quoi sert ce compte'},
   h('div',{class:'pot-h'},h('span',{class:'ic'},icon(p.k)),h('span',{text:p.n})),
   h('div',{class:'pot-v',text:money(b[p.k])}),
   h('div',{class:'pot-m',text:mline}),
   compact?null:h('div',{class:'pot-r',text:p.role}),
   h('div',{class:'pot-a',text:aline}),
   extra
  );
  el.style.setProperty('--pc','var('+p.col+')');
  return el;
 }));
}


/* ---------- Taux d'épargne : aujourd'hui et après l'alternance (règle de la moitié, aides et impôt compris) ---------- */
function tauxCard(c){
 const ry=refYm(),cols=[[ry,'Aujourd\'hui',cap1(ymLabel(ry))]];
 if(c.primeOn&&c.prime>0&&ry<c.primeDebut&&c.primeDebut<=c.finAlt)cols.push([c.primeDebut,'Avec la prime',cap1(ymLabel(c.primeDebut))]);
 const ap=ymAdd(c.finAlt,1);if(ap>ry)cols.push([ap,'Après l\'alternance',cap1(ymLabel(ap))+', '+money0(c.salaireApres)+' net']);
 const T=cols.map(([ym,t,s])=>Object.assign({t,s},tauxAt(c,ym)));
 const li=(a,v)=>h('li',null,h('span',{text:a}),h('b',{text:v}));
 const last=T[T.length-1],first=T[0];
 return cardId('taux','c12',chead('Ton taux d\'épargne',h('span',{class:'pill '+(Math.round(last.taux*100)>=20?'ok':'warn'),text:Math.round(last.taux*100)>=20?(T.length>1?'Au moins 20 % après l\'alternance':'Au moins 20 %'):'Sous les 20 % après l\'alternance'}),'percent','--accent'),
  h('p',{class:'sub',text:'Ce qui te reste chaque mois après tes dépenses courantes, et la part de tes revenus que tu mets de côté (Livret A compris). La référence courante est 20 %.'}),
  h('div',{class:'taux'},T.map(x=>h('div',{class:'taux-col'},h('h4',{text:x.t}),h('small',{class:'muted',text:x.s}),
   h('div',{class:'big',style:'color:var('+(Math.round(x.taux*100)>=20?'--ok':'--warn')+')',text:pct(x.taux)}),
   h('ul',null,li('Revenus'+(x.impot>0.5?' après impôt':''),money0(x.rev)),li('Dépenses courantes'+(x.lpc>0.5?' et Loca-Pass':''),money0(x.dep+x.lpc)),li('Il te reste',money0(x.reste)),li('Projets du Livret A',money0(x.env)),li('Épargne longue',money0(x.lt)))))),
  ap>ry?h('p',{class:'hint',style:'margin-top:10px',text:(()=>{const d=revenuAt(c,ap)-revenuAt(c,c.finAlt);
   return 'Après l\'alternance : '+money0(c.salaireApres)+' de salaire, '+money0(aplApresOf(c))+' d\'APL, '+money0(primeApresOf(c))+' de prime et '+money0(impotOf(c))+' d\'impôt par mois'+(c.aplApres===null||c.impotApres===null||(c.primeApres&&c.primeApresM===null)?' (estimés, à corriger dans Réglages)':'')+'. '+(d>0.5?'Par rapport à ta fin d\'alternance, tes revenus montent de '+money0(d)+' : la moitié va à ton train de vie, l\'autre à l\'épargne.':'Par rapport à ta fin d\'alternance ('+money0(revenuAt(c,c.finAlt))+'), tes revenus baissent de '+money0(-d)+' : c\'est ton épargne qui baisse d\'autant, pas ton train de vie.')})()}):null);
}
