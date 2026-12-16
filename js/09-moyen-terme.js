/* Sélecteur de mois, dépenses moyen terme, objectifs datés, locatif, revenus, compléments */
'use strict';
/* ---- Sélecteur de mois court : « juil. » + « 2027 » ---- */
const MOIS_C=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
function monthPick(val,set,opt,lab){
 const y0=Math.min(2024,val?Number(val.slice(0,4)):2024),y1=2060,mm=val?val.slice(5):'',yy=val?val.slice(0,4):'';
 const ms=h('select',{'aria-label':(lab||'Date')+' : mois'},opt?h('option',{value:'',text:'—'}):null,...MOIS_C.map((t,i)=>{const v=String(i+1).padStart(2,'0');return h('option',{value:v,text:t,selected:v===mm})}));
 const ys=h('select',{'aria-label':(lab||'Date')+' : année'},opt?h('option',{value:'',text:'—'}):null);
 for(let y=y0;y<=y1;y++)ys.append(h('option',{value:String(y),text:String(y),selected:String(y)===yy}));
 if(!val){ms.value='';ys.value=''}
 const ch=()=>{if(ms.value&&ys.value){set(ys.value+'-'+ms.value);return}
  if(opt&&!ms.value&&!ys.value){set('');return}
  if(!opt||(ms.value||ys.value)){/* compléter la partie manquante */if(!ms.value)ms.value='01';if(!ys.value)ys.value=refYm().slice(0,4);set(ys.value+'-'+ms.value)}};
 ms.addEventListener('change',ch);ys.addEventListener('change',ch);
 return h('span',{class:'mpick'},ms,ys);
}
const mpField=(label,val,set,opt,ic,col)=>h('div',{class:'fld'},flabel(label,ic,col),monthPick(val,set,opt,label));
/* ---- Dépenses moyen terme : l'éditeur (Réglages) ---- */
const DEP_IDEAS=[['Cadeaux de Noël',300,'12','speciaux',true],['Saint-Valentin',60,'02','speciaux',true],['Train vers le Sud, juin',85,'06','trains',true],['Train vers le Sud, août',85,'08','trains',true],['Train de Noël',90,'12','trains',true],['Voyage',800,null,'voyages',false]];
function depMTEditor(){
 const c=S.cfg,wrap=h('div',{class:'srcs'}),r0=refYm();
 const commit=()=>{saveCfg();renderAll();renderReglages()};
 const L=()=>S.cfg.depMT||(S.cfg.depMT=[]);
 const nextM=mm=>{const y=Number(r0.slice(0,4)),d=y+'-'+mm;return d>=r0?d:(y+1)+'-'+mm};
 (c.depMT||[]).forEach((x,i)=>{
  const nm=h('input',{type:'text',value:x.nom,maxLength:40,'aria-label':'Nom de la dépense'});
  const mt=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',value:String(x.montant),'aria-label':'Budget'});
  const ev=h('select',{'aria-label':'Enveloppe qui paie'},ENV.map(([k,n])=>h('option',{value:k,text:n,selected:x.env===k})));
  const an=h('select',{'aria-label':'Fréquence'},FREQ.map(([f,t])=>h('option',{value:String(f),text:t,selected:freqOf(x)===f})));
  nm.addEventListener('change',()=>{L()[i].nom=nm.value.trim().slice(0,40)||'Dépense';commit()});
  mt.addEventListener('change',()=>{const v=Number(mt.value);if(!isFinite(v)||v<0){mt.value=String(L()[i].montant);return}L()[i].montant=v;commit()});
  ev.addEventListener('change',()=>{L()[i].env=ev.value;commit()});
  an.addEventListener('change',()=>{const o=L()[i];o.freq=Number(an.value);delete o.annuel;commit()});
  const del=h('button',{type:'button',class:'icon-btn del','aria-label':'Supprimer cette dépense',text:'×'});
  del.addEventListener('click',()=>{L().splice(i,1);commit()});
  wrap.append(h('div',{class:'src dep'},
   h('label',{class:'fld'},flabel('Dépense',envOf(x.env)[3],depCol(c,x)),nm),
   h('label',{class:'fld'},flabel('Budget'),h('span',{class:'inp'},mt,h('span',{class:'u',text:'€'}))),
   mpField(freqOf(x)?'Mois (1re fois)':'Mois',x.mois,v=>{L()[i].mois=v;commit()}),
   h('label',{class:'fld'},flabel('Payée par'),ev),
   h('label',{class:'fld'},flabel('Revient'),an),del));
 });
 const ideas=DEP_IDEAS.filter(([n])=>!(c.depMT||[]).some(x=>x.nom===n));
 wrap.append(h('div',{class:'src-add'},
  h('button',{type:'button',class:'btn small',text:'+ Ajouter une dépense',onclick:()=>{L().push({nom:'Nouvelle dépense',montant:0,mois:ymAdd(r0,2),env:'voyages',freq:0});commit()}}),
  ...ideas.map(([n,v,mm,env,an])=>h('button',{type:'button',class:'sugg',text:'+ '+n,onclick:()=>{L().push({nom:n,montant:v,mois:mm?nextM(mm):ymAdd(r0,6),env,freq:an?12:0});commit()}}))));
 wrap.append(h('p',{class:'hint',text:'Les boutons en pointillés ajoutent un exemple avec un budget indicatif : change-le pour le tien. « Chaque année » répète la dépense le même mois tous les ans (Noël, Saint-Valentin, trains de l\'été), « Tous les 2 ans » un an sur deux (un grand voyage). L\'enveloppe Équipement et imprévus sert au matériel, à l\'ordinateur, au téléphone : ce qui n\'est pas daté. Chaque dépense est payée par son enveloppe du Livret A ; s\'il n\'y a pas assez, l\'app prend le reste sur le matelas.'}));
 return wrap;
}
/* ---- Contrôle des enveloppes : versé sur un an contre dépenses prévues, montant conseillé, bouton pour l'appliquer ---- */
function envCheckBox(c){
 const E=envCheck(c),same=E.rows.every(r=>Math.abs((c.pots[r.k]||0)-r.cons)<0.5),msg=h('p',{class:'hint','aria-live':'polite'});
 const rows=E.rows.map(r=>{const e=envOf(r.k),cur=c.pots[r.k]||0;
  return h('tr',null,h('th',{scope:'row'},h('span',{class:'fl'},badge(e[3],e[2],'xs'),r.n)),h('td',{text:money0(r.verse)}),h('td',{text:r.k==='equipement'&&r.prevu<0.5?'—':money0(r.prevu)}),
   h('td',null,h('b',{text:money0(r.cons)}),Math.abs(cur-r.cons)>=0.5?h('small',{class:'muted',text:' au lieu de '+money0(cur)}):null))});
 const apply=()=>{const p=Object.assign({},S.cfg.pots);E.rows.forEach(r=>{p[r.k]=r.cons});if(E.diff>0)p.matelas=Math.max(0,p.matelas-E.diff);S.cfg.pots=p;saveCfg();renderAll();
  const m=document.querySelector('#moyen-terme .envchk-msg');if(m)m.textContent='Montants appliqués : vérifie tes virements automatiques à la banque.'};
 return h('div',null,
  h('p',{class:'sub',text:E.manque.length?'Pas assez versé pour '+E.manque.map(r=>r.n.toLowerCase()).join(', ')+' : '+money0(E.manque.reduce((a,r)=>a+r.manque,0))+' de dépenses prévues en trop sur un an.':'Chaque enveloppe reçoit au moins ce que tu as prévu de dépenser sur un an.'}),
  h('div',{class:'tbl-wrap'},h('table',{class:'envchk'},h('thead',null,h('tr',null,h('th',{text:'Enveloppe'}),h('th',{text:'Versé sur un an'}),h('th',{text:'Prévu sur un an'}),h('th',{text:'Conseillé par mois'}))),h('tbody',null,rows))),
  h('p',{class:'hint',text:'Conseillé : les dépenses prévues sur un an, divisées par 12, plus 10 % de marge. Une dépense tous les 2 ans compte pour moitié. Ce qui reste de tes '+money0(E.tot)+' par mois va à Équipement et imprévus : le matériel, l\'ordinateur, le téléphone, pour ne pas toucher au matelas.'+(E.diff>0.5?' Il faut '+money0(E.diff)+' de plus par mois : le bouton les prend sur le virement du matelas.':'')}),
  same?null:h('div',{class:'rem-btns',style:'margin-top:8px'},h('button',{type:'button',class:'btn primary small',text:'Appliquer ces montants',onclick:apply})),
  h('p',{class:'hint envchk-msg','aria-live':'polite'}));
}
/* ---- Moyen terme : les dépenses prévues, le Livret A, les objectifs datés ---- */
const depCol=(c,x)=>'--c-d'+(Math.max(0,(c.depMT||[]).indexOf(x))%8);
function mtFold(key,title,n,...body){
 let open=false;try{open=localStorage.getItem('suivi-mtf-'+key)==='1'}catch(e){}
 const d=h('details',{class:'mt-fold',open},h('summary',null,h('span',null,title+' ',h('span',{class:'n',text:'('+n+')'}))),...body);
 d.addEventListener('toggle',()=>{try{localStorage.setItem('suivi-mtf-'+key,d.open?'1':'0')}catch(e){}});
 return d;
}
function amtInput(x){
 const inp=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',value:String(x.montant),'aria-label':'Budget de '+x.nom});
 inp.addEventListener('change',()=>{const v=Number(inp.value);if(!isFinite(v)||v<0){inp.value=String(x.montant);return}
  x.montant=v;saveCfg();const y=window.scrollY;renderAll();requestAnimationFrame(()=>window.scrollTo(0,y))});
 return h('label',{class:'obj-amt',title:'Modifier le budget'},inp,h('span',{text:'€'}));
}
function mtHz(){if(!S.mtHz){let v=12;try{v=Number(localStorage.getItem('suivi-mt-hz'))||12}catch(e){}S.mtHz=v===24?24:12}return S.mtHz}
function mtObjectifs(c,P,hz){
 const rows=P.rows.slice(0,hz),occ=[],now=Object.assign({},P.envStart),bal=Object.assign({},P.envStart);
 rows.forEach((r,i)=>{
  ENV.forEach(([k])=>{bal[k]+=c.pots[k]||0});
  (c.depMT||[]).forEach(x=>{if(!depOcc(x,r.ym))return;const k=x.env,a=x.montant;
   const cov=Math.min(a,Math.max(0,bal[k])),nw=Math.min(cov,Math.max(0,now[k]));now[k]-=nw;bal[k]=Math.max(0,bal[k]-a);
   occ.push({x,ym:r.ym,i,a,cov,now:nw,manque:a-cov})});
 });
 return occ;
}
function objRow(ic,col,nom,sub,a,nowV,cov,txt,opt){
 const pc=v=>Math.max(0,Math.min(100,v/Math.max(1,a)*100));
 return h('div',{class:'obj'},
  h('div',{class:'obj-h'},badge(ic,col,'sm'),h('div',{class:'nm'},nom,h('small',{text:sub})),opt&&opt.amt?opt.amt:h('b',{text:money0(a)})),
  h('div',{class:'ob',role:'img','aria-label':Math.round(pc(cov))+' % couvert à temps, dont '+Math.round(pc(nowV))+' % déjà de côté'},
   h('i',{style:'width:'+pc(nowV)+'%;background:var('+col+')'}),h('i',{style:'width:'+(pc(cov)-pc(nowV))+'%;background:var('+col+');opacity:.38'})),
  h('p',{text:txt}));
}
function mtCard(c){
 const hz=mtHz(),P=forecast(c,0,Math.max(hz,24)),rows=P.rows.slice(0,hz),occ=mtObjectifs(c,P,hz);
 const tot=occ.reduce((a,o)=>a+o.a,0),manque=occ.reduce((a,o)=>a+o.manque,0),last=rows[rows.length-1];
 const box=h('div',{class:'chart'});
 const segB=[[12,'12 mois'],[24,'24 mois']].map(([n,t])=>h('button',{type:'button','aria-pressed':String(hz===n),text:t,onclick:()=>{try{localStorage.setItem('suivi-mt-hz',String(n))}catch(e){}S.mtHz=n;const old=$('moyen-terme');if(old){old.replaceWith(mtCard(S.cfg));requestAnimationFrame(()=>S.drawMT&&S.drawMT())}}}));
 const edit=()=>{S.secOpen.depmt=true;goTo('reglages','sec-depmt')};
 const kids=[chead('Moyen terme : tes dépenses prévues',occ.length?h('span',{class:'pill '+(manque>0.5?'warn':'ok'),text:manque>0.5?'Il manque '+money0(manque):'Tes enveloppes suffisent'}):null,'wallet','--c-env1'),
  h('p',{class:'sub',text:'Voyages, cadeaux, trains : les grosses dépenses des '+hz+' prochains mois, payées par les enveloppes du Livret A. La courbe montre ce qu\'il reste sur le Livret A après chaque dépense.'}),
  h('div',{class:'seg hz',role:'group','aria-label':'Durée du moyen terme'},segB)];
 if(!(c.depMT||[]).length){
  kids.push(h('div',{class:'mt-empty'},h('p',{class:'muted',style:'margin:0;font-size:14px',text:'Aucune dépense prévue pour l\'instant. Ajoute tes voyages, Noël, la Saint-Valentin, les trains vers le Sud, avec le budget que tu imagines et le mois où ça tombe.'}),h('button',{type:'button',class:'btn small',text:'Ajouter mes dépenses',onclick:edit})));
 }
 kids.push(h('p',{class:'sub',style:'margin-top:12px',text:occ.length?money0(tot)+' de dépenses prévues d\'ici '+ymLabel(last.ym)+', pour '+money0(envTotal(c)*hz)+' versés sur tes enveloppes. Livret A en '+ymLabel(last.ym)+' : environ '+money0(last.livret)+'.':'Sans dépense prévue, le Livret A grossit de '+money0(envTotal(c))+' par mois : environ '+money0(last.livret)+' en '+ymLabel(last.ym)+'.'}));
 kids.push(box,h('div',{class:'lg-line'},(c.depMT||[]).filter(x=>rows.some(r=>depOcc(x,r.ym))).map(x=>h('span',null,h('i',{style:'background:var('+depCol(c,x)+')'}),x.nom)),h('span',null,h('i',{style:'background:var(--accent)'}),'Livret A'),rows.some(r=>r.depMat>0.5)?h('span',null,h('i',{style:'background:var(--bad);width:8px;height:8px;border-radius:50%'}),'Enveloppe vide : pris sur le matelas'):null));
 if(occ.length){
  kids.push(mtFold('obj','Tes objectifs datés',occ.length,h('div',{class:'objs'},occ.map(o=>{const e=envOf(o.x.env),mois=o.i+1;
   const txt=o.manque<0.5?(o.now>=o.a-0.5?'Déjà de côté sur l\'enveloppe '+e[1]+'.':'Prêt à temps : '+(o.now>0.5?money0(o.now)+' déjà de côté, le reste':'tout')+' arrive avec tes virements vers l\'enveloppe '+e[1]+'.'):'Il manquera '+money0(o.manque)+', pris sur le matelas. Pour l\'éviter, ajoute environ '+money0(Math.ceil(o.manque/mois))+' par mois à l\'enveloppe '+e[1]+'.';
   return objRow(e[3],depCol(c,o.x),o.x.nom,ymLabel(o.ym)+(freqOf(o.x)?' · '+freqTxt(o.x):'')+' · '+e[1],o.a,o.now,o.cov,txt,{amt:amtInput(o.x)})}))));
 }
 if((c.depMT||[]).length)kids.push(mtFold('env','Tes enveloppes : versé et prévu',ENV.length,envCheckBox(c)));
 /* gros projets : apport de la maison, mariage, locatif */
 const ks=activeScen(c),big=ks.filter(k=>['maison','mariage','locatif'].includes(k));
 if(big.length){
  const far=[c.maisonOn?c.maisonDate:null,c.mariageOn?c.mariageDate:null,c.locOn?c.locDate:null].filter(Boolean).sort().pop();
  const PF=forecast(c,0,Math.max(12,monthsBetween(P.start.ym,far)+2),ks),its=[];
  if(c.maisonOn&&PF.apport)its.push({ym:PF.apport.ym,need:PF.apport.need-(PF.apport.fromPee||0),fromPea:PF.apport.fromPea,nom:'Apport de la maison',ic:'home',col:'--c-pea'});
  (PF.bigs||[]).forEach(b=>its.push({ym:b.ym,need:b.need,fromPea:b.fromPea,nom:b.kind==='mariage'?'Mariage ou PACS':'Apport du locatif',ic:b.kind==='mariage'?'heart':'bank',col:b.kind==='mariage'?'--c-mariage':'--c-loc'}));
  its.sort((a,b)=>a.ym<b.ym?-1:1);
  let peaNow=Math.max(0,current().pea);
  if(its.length){
   kids.push(mtFold('big','Tes gros projets, payés par le PEA',its.length,h('div',{class:'objs'},its.map(o=>{const nw=Math.min(o.need,peaNow);peaNow-=nw;const man=o.need-o.fromPea;
    return objRow(o.ic,o.col,o.nom,ymLabel(o.ym)+' · avec les projets cochés',o.need,nw,o.fromPea,man<0.5?(nw>0.5?money0(nw)+' déjà sur ton PEA, ':'')+'le PEA couvre tout à temps (sommes versées, sans compter le rendement).':'Il manquera '+money0(man)+' sur le PEA à cette date, pris sur le matelas.')}))));}
 }
 kids.push(h('div',{style:'margin-top:14px'},h('button',{type:'button',class:'more',text:'Modifier mes dépenses prévues',onclick:edit})));
 S.drawMT=()=>drawMT(box,c,P,hz);
 return cardId('moyen-terme','c12',...kids);
}
function drawMT(box,c,P,n){
 if(!box||!box.isConnected||!box.clientWidth)return;
 const rows=P.rows.slice(0,n),W=Math.floor(box.clientWidth),narrow=W<520,H=narrow?210:250,m={l:44,r:12,t:20,b:28};
 const DL=c.depMT||[],deps=rows.map(r=>DL.map(x=>depOcc(x,r.ym)?x.montant:0));
 let maxV=Math.max(250,P.start.livret,...rows.map(r=>r.livret),...deps.map(d=>d.reduce((a,b)=>a+b,0)))*1.12;
 const step=niceStep(maxV),top=Math.ceil(maxV/step)*step;
 const bw=(W-m.l-m.r)/n,X=i=>m.l+bw*(i+0.5),Y=v=>H-m.b-(H-m.t-m.b)*(clamp(v,0,top)/top);
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Dépenses prévues et solde du Livret A sur '+n+' mois'});
 for(let v=0;v<=top+0.1;v+=step){svg.append(sv('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),class:'g'}));svg.append(svText({x:m.l-8,y:Y(v)+4,'text-anchor':'end',class:'t'},kfmt(v)))}
 const every=n<=12?(narrow?3:1):(narrow?6:3);
 rows.forEach((r,i)=>{if(i%every===0)svg.append(svText({x:X(i),y:H-8,'text-anchor':'middle',class:'t'},ymShort(r.ym)))});
 deps.forEach((d,i)=>{let y0=0;const tot=d.reduce((a,b)=>a+b,0);d.forEach((v,j)=>{if(v<=0)return;const y1=Y(y0+v),y2=Y(y0);svg.append(sv('rect',{x:X(i)-bw*0.3,y:y1,width:bw*0.6,height:Math.max(1,y2-y1),rx:3,style:'fill:var('+depCol(c,DL[j])+');opacity:.9'}));y0+=v});
  if(tot>0&&bw>30)svg.append(svText({x:X(i),y:Y(tot)-6,'text-anchor':'middle',class:'tt'},kfmt(tot)))});
 const pts=[[m.l,P.start.livret],...rows.map((r,i)=>[X(i),r.livret])];
 svg.append(sv('path',{d:pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' '),fill:'none','stroke-width':2.5,'stroke-linejoin':'round',style:'stroke:var(--accent)'}));
 rows.forEach((r,i)=>{if(r.depMat>0.5)svg.append(sv('circle',{cx:X(i),cy:Y(0)-4,r:4,style:'fill:var(--bad)'}))});
 /* toucher ou survoler : le détail du mois */
 const guide=sv('line',{y1:m.t,y2:H-m.b,'stroke-width':1,style:'stroke:var(--muted);opacity:0'}),dot=sv('circle',{r:5,'stroke-width':2.5,style:'fill:var(--accent);stroke:var(--surface);opacity:0'});
 const ov=sv('rect',{x:m.l,y:0,width:W-m.l-m.r,height:H,fill:'transparent'});svg.append(guide,dot,ov);
 const tip=h('div',{class:'tip',hidden:true});
 const showAt=ev=>{const rect=svg.getBoundingClientRect(),sx=W/rect.width,x=(ev.clientX-rect.left)*sx,i=clamp(Math.floor((x-m.l)/bw),0,n-1),r=rows[i],xi=X(i);
  guide.setAttribute('x1',xi);guide.setAttribute('x2',xi);guide.style.opacity='.35';dot.setAttribute('cx',xi);dot.setAttribute('cy',Y(r.livret));dot.style.opacity='1';
  const its=(c.depMT||[]).filter(x=>depOcc(x,r.ym));
  const line=(a,b2,col)=>h('div',null,h('span',{class:'lab'},col?h('i',{class:'sw',style:'--sc:var('+col+')'}):null,a),h('strong',{text:b2}));
  tip.replaceChildren(h('b',{style:'text-transform:none',text:cap1(ymLabel(r.ym))}),
   ...its.map(x=>line(x.nom,'−'+money0(x.montant),depCol(c,x))),
   its.length?null:h('div',null,h('span',{class:'lab',text:'Aucune dépense prévue'})),
   line('Versé sur les enveloppes','+'+money0(envTotal(c))),
   line('Livret A en fin de mois',money0(r.livret),'--accent'),
   h('div',{class:'tip-why'},...ENV.map(([k,nm])=>h('p',{text:nm+' : '+money0(r.env[k])})),r.depMat>0.5?h('p',{style:'color:var(--bad)',text:'Enveloppe vide : '+money0(r.depMat)+' pris sur le matelas'}):null));
  tip.hidden=false;const px=xi/sx,tw=tip.offsetWidth||180;tip.style.left=clamp(px+14+tw>rect.width?px-14-tw:px+14,0,Math.max(0,rect.width-tw))+'px'};
 const hide=()=>{tip.hidden=true;guide.style.opacity='0';dot.style.opacity='0'};
 ov.addEventListener('pointermove',showAt);ov.addEventListener('pointerdown',showAt);ov.addEventListener('pointerleave',hide);
 box.replaceChildren(svg,tip);
}
function locCard(c){
 const L=locatif(c),E=endettement(c,c.locDate),P=forecast(c,0,Math.max(24,monthsBetween(c.debutPlan,c.locDate)+2),['locatif']),B=(P.bigs||[]).find(b=>b.kind==='locatif'),ok=!!B&&B.fromMat<0.5;
 const D=[
  ['bank','Prix du bien',money0(L.prix),'Frais de notaire : '+money0(L.notaire)+'.'],
  ['wallet','Apport à réunir',money0(L.apportTotal),c.locApport+' % du prix, les frais de notaire et la garantie du prêt ('+money0(L.garantie)+').'],
  ['repeat','Crédit + assurance',money0(L.mens+L.assur)+' / mois','Prêt de '+money0(L.pret)+' sur '+c.locDuree+' ans à '+pct1(c.locTaux)+' %. Coût du crédit : '+money0(L.coutCredit)+'.'],
  ['key','Loyer net',money0(L.loyerNet)+' / mois','Loyer de '+money0(c.locLoyer)+' moins '+c.locCharges+' % de charges, mois sans locataire et impôts.'],
  ['flow','Chaque mois pour toi',(L.cash>=0?'+':'−')+money0(Math.abs(L.cash)),L.cash>=0?'Le loyer paie le crédit, et il te reste ce montant.':'Ce que tu ajoutes chaque mois pour payer le crédit : ton effort d\'épargne.'],
  ['percent','Taux d\'endettement',Math.round(E.eff)+' %','Tes crédits sur ton salaire plus 70 % du loyer, comme le calculent les banques. 35 % maximum.']
 ];
 return cardId('loc-card','c12',chead('Ton investissement locatif',h('span',{class:'pill '+(ok?'ok':'warn'),text:ok?'Apport couvert par ton PEA':'Il manque '+money0(B?B.fromMat:L.apportTotal)+' sur le PEA'}),'bank','--c-loc'),
  h('p',{class:'sub',text:'Achat prévu en '+ymLabel(c.locDate)+'. '+(B?'Ton PEA vaudra environ '+money0(B.peaAvant)+' (sommes versées) juste avant.':'')}),
  h('div',{class:'defs'},D.map(([ic,a,v,t])=>h('div',{class:'def'},h('b',null,badge(ic,'--c-loc','xs'),a),h('div',{class:'v',style:'color:var(--c-loc)',text:v}),h('p',{text:t})))),
  h('ul',{class:'plain',style:'margin-top:14px'},
   h('li',null,h('span',{text:'Au bout de '+c.locDuree+' ans, le crédit est fini : le loyer net, '+money0(L.loyerNet)+' par mois, devient un revenu en plus.'})),
   h('li',null,h('span',{text:E.eff<=35?'Ton taux d\'endettement reste sous 35 % : finançable sur ce point.':'Ton taux d\'endettement dépasse 35 % : il faut un salaire plus haut, un bien moins cher ou un loyer plus élevé.'})),
   h('li',null,h('span',{text:'Pas compté : l\'évolution du prix du bien, la revente, et le statut fiscal (LMNP, micro-foncier) qui change l\'impôt sur les loyers. Les '+c.locCharges+' % de charges en tiennent compte en gros.'}))));
}
function revenusEditor(){
 const c=S.cfg,wrap=h('div',{class:'srcs',style:'margin-top:16px'});
 const commit=()=>{syncCible(S.cfg);saveCfg();renderAll();renderReglages()};
 wrap.append(h('div',{class:'subh'},badge('plus','--c-sal','xs'),'Autres revenus réguliers'));
 (c.revenus||[]).forEach((x,i)=>{
  const nm=h('input',{type:'text',value:x.nom,maxLength:40,'aria-label':'Nom du revenu'});
  const mt=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',value:String(x.montant),'aria-label':'Montant net par mois'});
  nm.addEventListener('change',()=>{S.cfg.revenus[i].nom=nm.value.trim().slice(0,40)||'Revenu';commit()});
  mt.addEventListener('change',()=>{const v=Number(mt.value);if(!isFinite(v)||v<0){mt.value=String(S.cfg.revenus[i].montant);return}S.cfg.revenus[i].montant=v;commit()});
  const del=h('button',{type:'button',class:'icon-btn del','aria-label':'Supprimer ce revenu',text:'×'});
  del.addEventListener('click',()=>{S.cfg.revenus.splice(i,1);commit()});
  wrap.append(h('div',{class:'src'},
   h('label',{class:'fld'},flabel('Nom','euro','--c-sal'),nm),
   h('label',{class:'fld'},flabel('Net par mois'),h('span',{class:'inp'},mt,h('span',{class:'u',text:'€'}))),
   mpField('Début',x.debut,v=>{S.cfg.revenus[i].debut=v;commit()}),
   mpField('Fin (facultatif)',x.fin||'',v=>{S.cfg.revenus[i].fin=v;commit()},true),del));
 });
 wrap.append(h('div',{class:'src-add'},h('button',{type:'button',class:'btn small',text:'+ Ajouter un revenu',onclick:()=>{S.cfg.revenus=(S.cfg.revenus||[]).concat([{nom:'Nouveau revenu',montant:0,debut:refYm(),fin:''}]);commit()}})));
 wrap.append(h('p',{class:'hint',style:'margin-top:8px',text:'Un revenu sûr et régulier (aide, pension, loyer perçu…) : il compte dans ton plan et part vers le matelas, puis le PEA. Pour un revenu incertain, utilise plutôt « Revenus en plus » dans les projets.'}));
 return wrap;
}
function sourcesEditor(){
 const c=S.cfg,wrap=h('div',{class:'srcs'});
 const commit=()=>{const cc=S.cfg;cc.sideOn=sideTotal(cc)>0;syncCible(cc);saveCfg();renderAll()};
 (c.sources||[]).forEach((x,i)=>{
  const nm=h('input',{type:'text',value:x.nom,maxLength:40,'aria-label':'Nom de la source'});
  const mt=h('input',{type:'number',inputMode:'decimal',min:'0',step:'any',value:String(x.montant),'aria-label':'Montant net par mois'});
  nm.addEventListener('change',()=>{S.cfg.sources[i].nom=nm.value.trim().slice(0,40)||'Revenu';commit()});
  mt.addEventListener('change',()=>{const v=Number(mt.value);if(!isFinite(v)||v<0){mt.value=String(S.cfg.sources[i].montant);return}S.cfg.sources[i].montant=v;commit()});
  const del=h('button',{type:'button',class:'icon-btn del','aria-label':'Supprimer cette source',text:'×'});
  del.addEventListener('click',()=>{S.cfg.sources.splice(i,1);commit()});
  wrap.append(h('div',{class:'src'},
   h('label',{class:'fld'},flabel('Source','up','--c-side'),nm),
   h('label',{class:'fld'},flabel('Net par mois'),h('span',{class:'inp'},mt,h('span',{class:'u',text:'€'}))),
   mpField('Début',x.debut,v=>{S.cfg.sources[i].debut=v;commit()}),
   mpField('Fin (facultatif)',x.fin||'',v=>{S.cfg.sources[i].fin=v;commit()},true),del));
 });
 const add=a=>{S.cfg.sources=(S.cfg.sources||[]).concat([{nom:'Revenu à côté',montant:a,debut:ymAdd(refYm(),1),fin:''}]);S.cfg.sideOn=true;showScen(S.cfg,'side');commit()};
 wrap.append(h('div',{class:'src-add'},h('span',{class:'muted',style:'font-size:13px;font-weight:600',text:'Ajouter une source :'}),
  [50,100,150,200,300].map(a=>h('button',{type:'button',class:'btn small',onclick:()=>add(a),text:'+'+a+' €'}))));
 return wrap;
}
function sideCard(c,top){
 const base=project(baseCfg(c),{n:120}),bl=base.rows[119],bv=bl.matelas+bl.peaR;
 const tot=sideTotal(c),withS=tot>0?project(scenCfg(c,['side']),{n:120}).rows[119]:null,gain=withS?withS.matelas+withS.peaR-bv:0;
 const one=a=>{const l=project(scenCfg(Object.assign({},c,{sources:[{nom:'x',montant:a,debut:ymAdd(refYm(),1),fin:''}]}),['side']),{n:120}).rows[119];return l.matelas+l.peaR-bv};
 const AM=[50,100,150,200,300],vals=AM.map(a=>[a,one(a)]),mx=Math.max(...vals.map(v=>v[1]),1);
 const res=tot>0?h('div',{class:'side-res'},
   h('div',null,h('span',{text:'Dans 10 ans, sans revenus en plus'}),h('b',{text:money0(bv)})),
   h('div',{class:'arrow'},icon('up')),
   h('div',{class:'on'},h('span',{text:'Avec tes sources (+'+money0(tot)+' par mois)'}),h('b',{text:money0(bv+gain)}),h('em',{text:'+'+money0(gain)})),
   h('button',{class:'more',type:'button',style:'margin:0',onclick:()=>{if(!S.cfg.sideOn){S.cfg.sideOn=true;saveCfg()}showScen(S.cfg,'side');goTo('projection','courbe');renderAll()},text:'Voir la courbe'}))
  :h('p',{class:'muted',style:'font-size:13.5px;margin-bottom:12px',text:'Ajoute une source : la courbe orange s\'ajoute à ta prévision, plus haut, et le gain s\'affiche ici.'});
 return cardId('side-card','c12',chead('Leviers pour aller plus vite',c.sideOn&&tot>0?h('span',{class:'pill ok',text:'+'+money0(tot)+' / mois'}):null,'zap','--c-side'),
  h('p',{class:'sub',text:'Deux façons d\'épargner plus : dépenser un peu moins, ou gagner un peu plus.'}),
  top||null,
  h('div',{class:'group-t',style:'margin-top:18px',text:'Revenus en plus'}),
  h('p',{class:'muted',style:'font-size:13.5px;margin-bottom:10px',text:'Freelance, revente, petits jobs… Tout part à l\'épargne. C\'est un scénario : ton plan ne change pas.'}),
  sourcesEditor(),res,
  h('div',{class:'group-t',style:'margin-top:16px',text:'Ce que rapporte une source seule en 10 ans, avec '+rendTxt(c)}),
  h('div',{class:'hbars',style:'margin-top:6px'},vals.map(([a,v])=>h('div',null,h('div',{class:'hb-l'},h('span',{text:'+'+a+' € par mois'}),h('b',{text:'+'+money0(v)})),h('div',{class:'hb'},h('i',{style:'width:'+(v/mx*100)+'%;background:var(--c-side)'}))))),
  h('div',{class:'group-t',style:'margin-top:18px',text:'Des idées adaptées à ton profil'}),
  h('div',{class:'defs'},SIDE_IDEAS.map(([ic,a,t])=>h('div',{class:'def'},h('b',null,badge(ic,'--c-side','xs'),a),h('p',{style:'margin-top:6px',text:t})))),
  h('p',{class:'hint',style:'margin-top:12px',text:'Indique des montants nets. En micro-entreprise, des cotisations sont prélevées sur ce que tu factures. Un revenu en plus peut aussi réduire ta prime d\'activité et ton APL : vérifie sur caf.fr.'})
 );
}
