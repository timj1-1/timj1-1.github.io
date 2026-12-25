/* Frise des événements et grande courbe de la Projection */
'use strict';
function timeline(c,P,withTasks){
 const ev=events(c,P),now=ymNow(),ul=h('ul',{class:'tl'+(withTasks?' tl-full':'')});let marked=false;
 const nowLi=()=>h('li',{class:'nowm'},h('span',{class:'bul'},icon('pin')),h('div',{class:'m',text:"aujourd'hui"}),h('div',{class:'x',text:'Tu es ici'}));
 ev.forEach(e=>{
  if(!marked&&e.ym>=now){ul.append(nowLi());marked=true}
  const k=KIND[e.kind],T=withTasks&&e.tasks?byDue(e.tasks.map(t=>Object.assign({store:'free'},freeItem(t)||INFO.find(x=>x.k===t))).filter(x=>x.k),c):[];
  const dn=T.filter(t=>isDone(t,now)).length,allDone=T.length&&dn===T.length;
  const pill=T.length?(allDone?'Fait':'À faire · '+dn+' / '+T.length):k[0];
  const li=h('li',{class:(e.ym<now&&(!T.length||allDone))?'past':''},h('span',{class:'bul'},icon(allDone?'tick':k[2])),
   h('div',{class:'m'},h('span',{text:ymLabel(e.ym)}),h('span',{class:'pill',style:'padding:1px 8px;font-size:11px',text:pill})),
   h('div',{class:'x',text:e.txt}),
   T.length?h('div',{class:'tl-tasks'},checklist('tl',T,now)):null,
   withTasks&&e.kind==='action'&&e.ym>=now&&!allDone?(()=>{const m=h('small',{class:'hint',style:'display:block;margin-top:4px'});return h('div',{class:'tl-rem'},
    h('button',{type:'button',class:'btn small',text:'Rappel iPhone / calendrier',onclick:()=>saveEvIcs([e],'rappel-'+e.ym+'.ics',m)}),
    h('a',{class:'btn small',href:evGcal(e),target:'_blank',rel:'noopener',text:'Google Agenda'}),m)})():null);
  li.style.setProperty('--kc','var('+(allDone?'--ok':k[1])+')');
  ul.append(li);
 });
 if(!marked)ul.append(nowLi());
 return ul;
}
/* Ce qui change le mois i sur la courbe de ton plan (matelas + PEA) */
function curveWhy(c,P,i){
 const r=P.rows[i],ym=r.ym,pv=i>0?P.rows[i-1]:null,out=[];
 if(ym===c.demenagement&&P.avance>0)out.push('Déménagement : '+money0(P.avance)+' de dépôt de garantie pris sur le matelas');
 if(r.depMat>0.5)out.push((c.depMT||[]).filter(x=>depOcc(x,ym)).map(x=>x.nom+' ('+money0(x.montant)+')').join(', ')+' : l\'enveloppe ne suffit pas, '+money0(r.depMat)+' pris sur le matelas');
 if(c.primeOn&&c.prime>0&&ym===c.primeDebut)out.push('Prime d\'activité : +'+money0(c.prime)+' par mois');
 if(c.mere>0&&ym===ymAdd(c.mereFin,1))out.push('Fin de l\'aide de '+perso('aideDe')+' : −'+money0(c.mere)+' par mois');
 if(ym===ymAdd(c.finAlt,1)){const d=revenuAt(c,ym)-revenuAt(c,c.finAlt);out.push('Salaire de CDI à '+money0(c.salaireApres)+', aides et impôt compris : '+(d>=0?'+':'−')+money0(Math.abs(d))+' par mois de revenus'+(d>0.5?', dont la moitié épargnée':', pris sur l\'épargne'))}
 if(P.lp>0){const k=monthsBetween(c.demenagement,ym);if(k===3)out.push('Remboursement du Loca-Pass : −'+money0(P.rep)+' par mois pendant 25 mois');if(k===28)out.push('Loca-Pass remboursé : +'+money0(P.rep)+' par mois')}
 (c.revenus||[]).forEach(x=>{if(!(x.montant>0))return;if(x.debut===ym)out.push((x.nom||'Revenu')+' : +'+money0(x.montant)+' par mois');if(x.fin&&ymAdd(x.fin,1)===ym)out.push('Fin de « '+(x.nom||'revenu')+' » : −'+money0(x.montant)+' par mois')});
 if(P.reach===ym)out.push('Matelas complet : le surplus part au PEA');
 if(pv&&Math.abs(r.cible-pv.cible)>0.5)out.push('Objectif du matelas : '+money0(r.cible));
 return out;
}
function drawProjection(box,sumEl,bilanEl){
 if(!box||!box.isConnected||!box.clientWidth)return;
 const c=S.cfg,P=forecast(c,S.extra,S.horizon),rows=P.rows,n=rows.length,st=P.start,showR=S.showR&&c.rendement>0;
 const ks=activeScen(c),OV=ks.length?[scenOverlay(c,ks)]:[];
 OV.forEach(o=>{o.P=forecast(c,S.extra,S.horizon,o.keys);o.f=feasLong(c,o.keys,S.extra);o.val=r=>r.matelas+(showR?r.peaR:r.pea);o.vc=o.val});
 S.lastOV=OV;
 const W=Math.floor(box.clientWidth),narrow=W<520,H=narrow?250:320,m={l:44,r:12,t:30,b:28};
 let maxV=Math.max(c.cible,...rows.map(r=>r.cible),st.matelas+st.pea,...rows.map(r=>r.matelas+(showR?Math.max(r.pea,r.peaR):r.pea)));
 S.bal.forEach(b=>{maxV=Math.max(maxV,b.matelas+b.pea)});
 OV.forEach(o=>o.P.rows.forEach(r=>{maxV=Math.max(maxV,o.vc(r))}));
 let minV=0;OV.forEach(o=>o.P.rows.forEach(r=>{minV=Math.min(minV,o.vc(r))}));
 maxV*=1.06;
 const step=niceStep(maxV),top=Math.ceil(maxV/step)*step;
 const bot=minV<0?-Math.ceil(-minV/step)*step:0;
 const X=i=>m.l+(W-m.l-m.r)*((i+1)/n),Y=v=>H-m.b-(H-m.t-m.b)*((clamp(v,bot,top)-bot)/(top-bot));
 const svg=sv('svg',{viewBox:'0 0 '+W+' '+H,width:W,height:H,role:'img','aria-label':'Projection du matelas et du PEA sur '+n+' mois'});
 const defs=sv('defs');svg.append(defs);
 const grad=(id,col,a,b2)=>{const gg=sv('linearGradient',{id,x1:'0',y1:'0',x2:'0',y2:'1'});gg.append(sv('stop',{offset:'0%',style:'stop-color:var('+col+');stop-opacity:'+a}),sv('stop',{offset:'100%',style:'stop-color:var('+col+');stop-opacity:'+b2}));defs.append(gg)};
 grad('gp-m','--c-matelas',.45,.06);grad('gp-p','--c-pea',.42,.08);
 for(let v=bot;v<=top+0.1;v+=step){svg.append(sv('line',{x1:m.l,x2:W-m.r,y1:Y(v),y2:Y(v),class:'g'}));svg.append(svText({x:m.l-8,y:Y(v)+4,'text-anchor':'end',class:'t'},kfmt(v)))}
 const every=n<=6?1:n<=12?(narrow?3:2):n<=24?(narrow?6:3):n<=36?(narrow?12:6):n<=60?12:n<=120?(narrow?24:12):(narrow?48:24);
 {let lastX=-1e9;for(let i=every-1;i<n;i+=every){const edge=X(i)>W-m.r-24,x=edge?W-m.r-20:X(i);if(x-lastX<56)continue;lastX=x;svg.append(svText({x:edge?W-m.r:X(i),y:H-8,'text-anchor':edge?'end':'middle',class:'t'},ymShort(rows[i].ym)))}}
 const mP=[[X(-1),st.matelas],...rows.map((r,i)=>[X(i),r.matelas])];
 const tP=[[X(-1),st.matelas+st.pea],...rows.map((r,i)=>[X(i),r.matelas+(showR?r.peaR:r.pea)])];
 const line=p=>p.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' ');
 const area=(up,lo)=>line(up)+' '+lo.slice().reverse().map(q=>'L'+q[0].toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' ')+' Z';
 svg.append(sv('path',{d:area(tP,mP),fill:'url(#gp-p)'}));
 svg.append(sv('path',{d:area(mP,mP.map(q=>[q[0],0])),fill:'url(#gp-m)'}));
 if(showR){const vP=[[X(-1),st.matelas+st.pea],...rows.map((r,i)=>[X(i),r.matelas+r.pea])];svg.append(sv('path',{d:line(vP),fill:'none','stroke-width':1.6,'stroke-dasharray':'4 4',style:'stroke:var(--muted);opacity:.8'}))}
 svg.append(sv('path',{d:line(tP),fill:'none','stroke-width':2.5,'stroke-linejoin':'round',style:'stroke:var(--c-pea)'}));
 svg.append(sv('path',{d:line(mP),fill:'none','stroke-width':2.5,'stroke-linejoin':'round',style:'stroke:var(--c-matelas)'}));
 {let d='M'+X(-1)+' '+Y(rows[0].cible);rows.forEach((r,i)=>{d+=' L'+X(i-1)+' '+Y(r.cible)+' L'+X(i)+' '+Y(r.cible)});svg.append(sv('path',{d,fill:'none','stroke-width':1.5,'stroke-dasharray':'2 4',style:'stroke:var(--c-matelas)'}))}
 svg.append(svText({x:narrow?W-m.r:m.l+6,y:Y(c.cible)-7,'text-anchor':narrow?'end':'start',class:'tt'},'Cible '+money0(c.cible)));
 const mi=monthsBetween(st.ym,c.demenagement);
 if(mi>=0&&mi<n){svg.append(sv('line',{x1:X(mi),x2:X(mi),y1:m.t-6,y2:H-m.b,'stroke-dasharray':'2 4',style:'stroke:var(--faint)'}));if(!(narrow&&n>=60))svg.append(svText({x:clamp(X(mi),m.l+46,W-m.r-46),y:m.t-12,'text-anchor':'middle',class:'t'},'Déménagement'))}
 {const mk=[];const fi=monthsBetween(st.ym,c.finAlt);if(fi>=0&&fi<n-1)mk.push([fi,"Fin de l'alternance",'--faint']);
  if(c.maisonOn){const k=monthsBetween(st.ym,c.maisonDate);if(k>=0&&k<n)mk.push([k,'Maison','--c-pea'])}
  if(c.enfantOn){const k=monthsBetween(st.ym,c.enfantDate);if(k>=0&&k<n)mk.push([k,'Enfant','--c-speciaux'])}
  if(c.voitureOn){const k=monthsBetween(st.ym,c.voitureDate);if(k>=0&&k<n)mk.push([k,'Voiture','--c-env1'])}
  if(c.primeOn&&c.prime>0){const k=monthsBetween(st.ym,c.primeDebut);if(k>0&&k<n)mk.push([k,'Prime','--c-prime'])}
  {const seen={};rows.forEach((r,i)=>{if(r.depMat<=0.5)return;const lab=(c.depMT||[]).filter(x=>depOcc(x,r.ym)).map(x=>x.nom).join(' + ')||'Dépense';mk.push([i,lab,'--c-env1',n>36&&seen[lab]]);seen[lab]=1})}
  if(c.chomOn){const k=monthsBetween(st.ym,c.chomDate);if(k>=0&&k<n)mk.push([k,'Sans emploi','--c-env4'])}
  if(c.enfant2On){const k=monthsBetween(st.ym,c.enfant2Date);if(k>=0&&k<n)mk.push([k,'2e enfant','--c-enfant2'])}
  if(c.mariageOn){const k=monthsBetween(st.ym,c.mariageDate);if(k>=0&&k<n)mk.push([k,'Mariage','--c-mariage'])}
  if(c.locOn){const k=monthsBetween(st.ym,c.locDate);if(k>=0&&k<n)mk.push([k,'Locatif','--c-loc'])}
  mk.sort((a,b)=>a[0]-b[0]);const RX=[mi>=0&&mi<n&&!(narrow&&n>=60)?clamp(X(mi),m.l+46,W-m.r-46)+44:-1e9,-1e9,-1e9];
  mk.forEach(([k,lab,col,nl])=>{const fx=X(k);if(nl){svg.append(sv('line',{x1:fx,x2:fx,y1:H-m.b-12,y2:H-m.b,'stroke-width':2,'stroke-linecap':'round',style:'stroke:var('+col+')'}));return}if(narrow&&n>=60&&col==='--faint'){svg.append(sv('line',{x1:fx,x2:fx,y1:m.t-6,y2:H-m.b,'stroke-dasharray':'2 4',style:'stroke:var(--faint)'}));return}const tx=clamp(fx,m.l+50,W-m.r-50),wd=lab.length*6.6+10;let row=RX.findIndex(e=>tx-wd/2>e);if(row<0)row=RX.indexOf(Math.min(...RX));RX[row]=tx+wd/2;
   svg.append(sv('line',{x1:fx,x2:fx,y1:m.t-6,y2:H-m.b,'stroke-dasharray':'2 4',style:'stroke:var('+col+')'}));
   if(!(narrow&&n>=60&&col==='--faint'))svg.append(svText({x:tx,y:[m.t-12,m.t+6,m.t+24][row],'text-anchor':'middle',class:col==='--faint'?'t':'tt',style:col==='--faint'?'':'fill:var('+col+')'},lab))});}
 if(P.reachIdx>=0){
  const rx=X(P.reachIdx),ry=Y(rows[P.reachIdx].cible);
  svg.append(sv('circle',{cx:rx,cy:ry,r:6,'stroke-width':3,style:'fill:var(--c-matelas);stroke:var(--surface)'}));
  const lbl=(narrow&&n>=36?'Complet : ':'Matelas complet : ')+ymShort(P.reach),lw=lbl.length*6.6;
  svg.append(svText({x:clamp(rx,m.l+lw/2,W-m.r-lw/2),y:ry+22,'text-anchor':'middle',class:'tt'},lbl));
 }
 const last=rows[n-1];
 if(!OV.length)svg.append(svText({x:W-m.r,y:Y(last.matelas+(showR?last.peaR:last.pea))-10,'text-anchor':'end',class:'tt'},'Total '+money0(last.matelas+(showR?last.peaR:last.pea))));
 /* courbes des scénarios */
 const planV=last.matelas+(showR?last.peaR:last.pea),ends=OV.length?[{y:Y(planV),t:'Plan '+money0(planV),col:'--c-pea'}]:[];
 OV.forEach(o=>{
  const pts=[[X(-1),o.P.start.matelas+o.P.start.pea],...o.P.rows.map((r,i)=>[X(i),o.vc(r)])];
  const dd=pts.map((q,i)=>(i?'L':'M')+q[0].toFixed(1)+' '+Y(q[1]).toFixed(1)).join(' ');
  svg.append(sv('path',{d:dd,fill:'none','stroke-width':3,'stroke-dasharray':o.dash?'7 4':'','stroke-linejoin':'round',style:'stroke:var('+o.col+')'}));
  /* sous zéro : la même courbe en rouge, seulement sur la partie négative */
  if(pts.some(q=>q[1]<0)){const cid='neg-'+(++fid);const cp=sv('clipPath',{id:cid});cp.append(sv('rect',{x:0,y:Y(0),width:W,height:H}));defs.append(cp);
   svg.append(sv('path',{d:dd,fill:'none','stroke-width':3.5,'stroke-linejoin':'round','clip-path':'url(#'+cid+')',style:'stroke:var(--bad)'}));
   svg.append(sv('line',{x1:m.l,x2:W-m.r,y1:Y(0),y2:Y(0),'stroke-width':1.2,style:'stroke:var(--bad);opacity:.5'}))}
  ends.push({y:Y(o.vc(o.P.rows[n-1])),t:money0(o.vc(o.P.rows[n-1])),col:o.col});
 });
 ends.sort((a,b)=>a.y-b.y);for(let i=1;i<ends.length;i++)if(ends[i].y-ends[i-1].y<15)ends[i].y=ends[i-1].y+15;
 ends.forEach(e=>svg.append(svText({x:W-m.r,y:e.y-6,'text-anchor':'end',class:'tt',style:'fill:var('+e.col+')'},e.t)));
 /* déficit : bande rouge sous la courbe, mois par mois */
 const shortIn=o=>Math.max(0,...o.P.rows.map(r=>r.short||0));
 const worst=OV.filter(o=>shortIn(o)>0.5).sort((a,b)=>shortIn(b)-shortIn(a))[0];
 if(worst){const wMax=shortIn(worst);
  worst.P.rows.forEach((r,i)=>{if(r.short>0.5)svg.append(sv('rect',{x:X(i-1),y:H-m.b-8,width:Math.max(1,X(i)-X(i-1)),height:8,style:'fill:var(--bad);opacity:'+(0.35+0.65*Math.min(1,r.short/wMax))}))});
  const fi=worst.P.rows.findIndex(r=>r.short>0.5);
  svg.append(svText({x:clamp(X(fi),m.l+80,W-m.r-80),y:H-m.b-14,'text-anchor':'middle',class:'tt',style:'fill:var(--bad)'},'Déficit : jusqu\'à −'+money0(wMax)+' / mois'));
 }
 S.bal.forEach(bl=>{
  const k=monthsBetween(st.ym,bl.date.slice(0,7));if(k<0||k>=n)return;
  const x=X(k-1)+(X(k)-X(k-1))*(Number(bl.date.slice(8,10))/daysIn(bl.date.slice(0,7)));
  svg.append(sv('circle',{cx:x,cy:Y(bl.matelas),r:5,'stroke-width':2.5,style:'fill:var(--surface);stroke:var(--c-matelas)'}));
  if(bl.pea>0)svg.append(sv('circle',{cx:x,cy:Y(bl.matelas+bl.pea),r:5,'stroke-width':2.5,style:'fill:var(--surface);stroke:var(--c-pea)'}));
 });
 /* survol */
 const guide=sv('line',{y1:m.t,y2:H-m.b,'stroke-width':1,style:'stroke:var(--muted);opacity:0'});
 const d1=sv('circle',{r:5,'stroke-width':2.5,style:'fill:var(--c-matelas);stroke:var(--surface);opacity:0'});
 const d2=sv('circle',{r:5,'stroke-width':2.5,style:'fill:var(--c-pea);stroke:var(--surface);opacity:0'});
 const ov=sv('rect',{x:m.l,y:0,width:W-m.l-m.r,height:H,fill:'transparent'});
 svg.append(guide,d1,d2,ov);
 const tip=h('div',{class:'tip',hidden:true});
 const showAt=ev=>{
  const rect=svg.getBoundingClientRect(),sx=W/rect.width,x=(ev.clientX-rect.left)*sx;
  const i=clamp(Math.round((x-m.l)/((W-m.l-m.r)/n)-1),0,n-1),r=rows[i],xi=X(i);
  guide.setAttribute('x1',xi);guide.setAttribute('x2',xi);guide.style.opacity='.35';
  d1.setAttribute('cx',xi);d1.setAttribute('cy',Y(r.matelas));d1.style.opacity='1';
  d2.setAttribute('cx',xi);d2.setAttribute('cy',Y(r.matelas+r.pea));d2.style.opacity='1';
  const sw=(col,kind)=>{const e=sv('svg',{viewBox:'0 0 30 14',width:30,height:14,class:'swc','aria-hidden':'true'}),c='var('+col+')';
   if(kind==='area')e.append(sv('path',{d:'M1 13 L1 8 C8 8,11 3,17 4 S25 3,29 2 L29 13 Z',style:'fill:'+c+';opacity:.3'}),sv('path',{d:'M1 8 C8 8,11 3,17 4 S25 3,29 2',fill:'none',style:'stroke:'+c+';stroke-width:2.5;stroke-linecap:round'}));
   else e.append(sv('path',{d:'M1 11 C8 11,11 4,17 5 S25 3,29 3',fill:'none',style:'stroke:'+c+';stroke-width:3.2;stroke-linecap:round'+(kind==='dash'?';stroke-dasharray:5 4':'')}));
   return e};
  const row=(a,b2,col,kind,strong)=>h('div',null,h('span',{class:'lab'},sw(col,kind),a),h('strong',{style:strong?'color:var('+col+')':'',text:b2}));
  const tot=r.matelas+(showR?r.peaR:r.pea);const it=[[r.matelas,row('Matelas',money0(r.matelas),'--c-matelas')],[r.matelas+(tot-r.matelas)/2,row(showR?'PEA avec rendement':'PEA versé',money0(tot-r.matelas),'--c-pea','area')],[tot+0.01,row(OV.length?'Ton plan':'Total',money0(tot),'--c-pea')]];
  if(showR)it.push([r.matelas+r.pea-0.01,row('Total versé, sans rendement',money0(r.matelas+r.pea),'--muted','dash')]);
  OV.forEach(o=>{const rr=o.P.rows[i];it.push([o.vc(rr),row(o.name,money0(o.vc(rr))+(rr.short>0.5?' (−'+money0(rr.short)+'/mois)':''),o.col,o.dash?'dash':'',true)])});
  it.sort((a,b)=>b[0]-a[0]);
  const why=curveWhy(c,P,i);
  if(r.dep>0.5&&r.depMat<=0.5)why.push((c.depMT||[]).filter(x=>depOcc(x,r.ym)).map(x=>x.nom+' ('+money0(x.montant)+')').join(', ')+' : payé par le Livret A, la courbe ne bouge pas');
  tip.replaceChildren(h('b',{style:'text-transform:none',text:cap1(ymLabel(r.ym))+(OV.length&&showR?' · avec rendement':'')}),...it.map(x=>x[1]),why.length?h('div',{class:'tip-why'},...why.map(t=>h('p',{text:t}))):null);
  tip.hidden=false;
  const px=xi/sx,tw=tip.offsetWidth||180;
  tip.style.left=clamp(px+14+tw>rect.width?px-14-tw:px+14,0,Math.max(0,rect.width-tw))+'px';
 };
 const hide=()=>{tip.hidden=true;guide.style.opacity='0';d1.style.opacity='0';d2.style.opacity='0'};
 ov.addEventListener('pointermove',showAt);ov.addEventListener('pointerdown',showAt);ov.addEventListener('pointerleave',hide);
 box.replaceChildren(svg,tip);
 const hzT=n<12?n+' mois':n===12?'1 an':(n/12)+' ans';
 if(sumEl){
  let t='Dans '+hzT+', fin '+ymLabel(last.ym)+', si tu suis le plan. ';
  t+=P.already?'Le matelas est déjà complet.':P.reach?'Le matelas est complet en '+ymLabel(P.reach)+'.':'Le matelas n\'est pas encore complet à cette date.';
  if(S.extra>0)t+=' Scénario : +'+money0(S.extra)+' par mois.';
  if(S.hzNote){t+=' '+S.hzNote;S.hzNote=null}
  sumEl.textContent=t;
 }
 if(S.whyEl&&S.whyEl.isConnected){
  const ev=[];rows.forEach((r,i)=>curveWhy(c,P,i).forEach(t=>ev.push([r.ym,t])));
  /* les dépenses qui reviennent chaque année : une seule ligne */
  const key=t=>t.replace(/[\d\s ]+€/g,'#'),grp=[];
  ev.forEach(([ym,t])=>{const g=grp.find(x=>x.k===key(t)&&x.t.split(' : ')[0]===t.split(' : ')[0]);if(g&&/pris sur le matelas/.test(t)){g.yms.push(ym);g.last=t}else grp.push({k:key(t),t,yms:[ym]})});
  const open=S.whyOpen;
  const d=h('details',{class:'why-list'},h('summary',null,'Ce qui fait bouger ta courbe ('+grp.length+')'),
   h('ul',{class:'plain'},grp.map(g=>h('li',null,h('span',null,h('b',{text:g.yms.length>1?cap1(ymLabel(g.yms[0]))+', puis chaque année jusqu\'en '+ymLabel(g.yms[g.yms.length-1]):cap1(ymLabel(g.yms[0]))}),' · '+(g.yms.length>1?g.t+(g.last!==g.t?' (ensuite '+g.last.split('pris sur le matelas')[0].split(', ').pop().trim()+' chaque fois)':''):g.t))))));
  if(open)d.open=true;d.addEventListener('toggle',()=>{S.whyOpen=d.open});
  S.whyEl.replaceChildren(grp.length?d:'');
 }
 if(bilanEl){
  const tot=last.matelas+last.pea,totR=last.matelas+last.peaR,livVerse=envTotal(c)*n;
  const tile=(lab,val,col,sub)=>h('div',{class:'bt',style:'--bc:var('+col+')'},h('span',{text:lab}),h('b',{text:money0(val)}),sub?h('em',{text:sub}):null);
  bilanEl.replaceChildren(
   h('div',{class:'bt main'},h('span',{text:'Total mis de côté'}),h('b',{text:money0(showR?totR:tot)}),h('em',{text:showR?'matelas + PEA, avec '+rendTxt(c)+(avecInfl()?', en euros d\'aujourd\'hui':''):'matelas + PEA, sans rendement'})),
   tile('Matelas',last.matelas,'--c-matelas',last.matelas>=c.cible-0.5?'complet':'en cours'),
   tile('PEA versé',last.pea,'--c-pea',showR?'≈ '+money0(last.peaR)+' avec rendement':null),
   (c.depMT||[]).length?tile('Livret A',last.livret,'--c-voyages','après tes dépenses prévues ('+money0(P.rows.reduce((a,r)=>a+r.dep,0))+')'):tile('Livret A versé',livVerse,'--c-voyages','pour tes 3 enveloppes')
  );
  if(OV.length){
   const bt=last.matelas+(showR?last.peaR:last.pea);
   bilanEl.append(h('div',{class:'vers'},
    h('div',{class:'vers-h'},badge('flag','--accent','xs'),h('b',{text:'Tes scénarios dans '+hzT+(showR?', avec '+rendTxt(c):', sommes versées')})),
    h('div',{class:'vers-l'},OV.map(o=>{const v=o.val(o.P.rows[n-1]),d=v-bt;
     return h('div',{class:'scmp'},
      h('div',{class:'scmp-p'},h('span',{class:'muted',text:'Projets cochés :'}),o.keys.map(k=>{const col=SCEN.find(x=>x[0]===k)[2];return h('span',{class:'pill',style:'background:color-mix(in srgb,var('+col+') 16%,transparent);color:var('+col+');font-weight:700',text:scenName(c,k)})}),h('span',{class:'pill '+(o.f.ok?'ok':'bad'),text:o.f.ok?'Finançable':'Pas finançable tel quel'})),
      h('div',{class:'scmp-n'},
       h('div',null,h('span',{text:'Ton plan actuel'}),h('b',{text:money0(bt)})),
       h('div',null,h('span',{text:'Avec ces projets'}),h('b',{style:'color:var('+(v<0?'--bad':o.col)+')',text:(v<0?'−':'')+money0(Math.abs(v))})),
       h('div',null,h('span',{text:'Écart'}),h('b',{style:'color:var('+(d<0?'--bad':'--ok')+')',text:(d>=0?'+':'−')+money0(Math.abs(d))}))),
      h('p',{class:'hint',style:'margin:6px 0 0',text:'Matelas + PEA en '+ymLabel(o.P.rows[n-1].ym)+(showR?', avec rendement':', sommes versées')+'. '+(v<0?'Un montant négatif veut dire que tu serais à découvert de cette somme : les projets coûtent plus que ce que tu peux mettre de côté.':'')}));}))
   ));
   OV.filter(o=>!o.f.ok).forEach(o=>{const L=levers(c,o.keys);bilanEl.append(h('div',{class:'deficit'},badge('alert','--bad','sm'),h('div',{style:'flex:1;min-width:0'},
    h('b',{text:o.name+' : '+(o.f.maxShort>0?'déficit jusqu\'à −'+money0(o.f.maxShort)+' par mois':'à revoir')}),o.f.msgs.map(t=>h('p',{text:t})),
    h('div',{class:'lev-h',text:'Tes leviers, du plus simple au plus exigeant. Un seul suffit :'}),
    h('div',{class:'levers'},L.map((l,i)=>h('div',{class:'lever'},badge(l.ic,l.col,'xs'),h('div',null,
     h('b',null,(i+1)+'. '+l.t,l.tag?h('span',{class:'pill ok lev-tag',text:l.tag}):null),h('span',{text:l.s}),l.fx?h('em',{class:'lev-fx',text:l.fx}):null)))))))});
   OV.filter(o=>o.f.ok).forEach(o=>{});
  }
  const notes=[];
  const pAlt=P.rows.find(r=>r.ym===c.finAlt),pPost=P.rows[P.rows.length-1];
  if(last.ym>c.finAlt)notes.push("Après "+ymLabel(c.finAlt)+" : salaire de "+money0(c.salaireApres)+", plus d'aide de "+perso('aideDe')+", APL et prime d'activité réduites, impôt sur le revenu ("+money0(impotOf(c))+" par mois).")
  if(false&&P.apport)notes.push('Achat de la maison en '+ymLabel(P.apport.ym)+' : '+money0(P.apport.need)+" d'apport pour toi, pris sur le PEA"+(P.apport.fromMat>0.5?' ('+money0(P.apport.fromPea)+') et le matelas ('+money0(P.apport.fromMat)+')':'')+'.');
  if(false&&P.deficit)notes.push('Attention : à partir de '+ymLabel(P.deficit.ym)+', il manque environ '+money0(P.deficit.v)+' par mois. Le matelas finance la différence.');
  notes.push(avecInfl()?"Intérêts du LEP comptés après inflation. Livret A sans intérêts.":"Sans déduire l'inflation : PEA à "+pct1(nominalOf(c))+" % et LEP à "+pct1(c.lepTaux)+" %, mais salaire et dépenses restent aux prix d'aujourd'hui, donc les montants paraissent plus gros qu'ils ne le seront vraiment. Livret A sans intérêts.");
  bilanEl.append(h('p',{class:'hint bnote',text:notes.join(' ')}));
 }
}


/* ---------- Parcours : toutes les actions, par date ou par type ---------- */
const TRI_KEY='optifi-actions-tri';
function actionsCard(c){
 if(!S.tri){let v=null;try{v=localStorage.getItem(TRI_KEY)}catch(e){}S.tri=v==='type'?'type':'date'}
 const body=h('div'),M=[['date','Par date'],['type','Par type']];
 const B=M.map(([k,t])=>h('button',{type:'button','aria-pressed':String(S.tri===k),text:t,onclick:()=>{S.tri=k;try{localStorage.setItem(TRI_KEY,k)}catch(e){}B.forEach((b,i)=>b.setAttribute('aria-pressed',String(M[i][0]===k)));draw()}}));
 const draw=()=>{
  const G=actionGroups(c,S.tri),done=byDue(freeAll().filter(x=>S.free[x.k]).map(x=>Object.assign({store:'free'},x)),c);
  /* groupes repliables : les deux premiers ouverts, puis comme la personne les laisse */
  S.grp=S.grp||{};
  body.replaceChildren(...G.map((g,i)=>{const d=h('details',{class:'act-g'},h('summary',{class:'group-t',text:g.t+' ('+g.items.length+')'}),checklist('act',g.items,ymNow()));
   d.open=g.t in S.grp?S.grp[g.t]:i<2;d.querySelector('summary').addEventListener('click',()=>{S.grp[g.t]=!d.open});return d}));
  if(!G.length)body.append(h('p',{class:'muted',text:'Tout est fait.'}));
  if(done.length){const d=h('details',{class:'why-list'},h('summary',{text:'Déjà fait ('+done.length+')'}),checklist('act',done,ymNow()));d.open=!!S.faitOpen;d.addEventListener('toggle',()=>{S.faitOpen=d.open});body.append(d)}
 };
 draw();
 return cardId('actions-liste','c12',chead('Tes actions',h('div',{class:'seg',role:'group','aria-label':'Trier les actions'},B),'clipboard','--accent'),body);
}

/* ---------- Parcours : bascule Frise / Calendrier ---------- */
const PV_KEY='suivi-parcours-vue';
function parcoursView(c,P){
 if(!S.pVue){let v=null;try{v=localStorage.getItem(PV_KEY)}catch(e){}S.pVue=v==='frise'?'frise':'cal'}
 const body=h('div'),B=[['cal','Calendrier'],['frise','Frise']].map(([k,t])=>h('button',{type:'button','aria-pressed':String(S.pVue===k),text:t,onclick:()=>set(k)}));
 const set=k=>{S.pVue=k;try{localStorage.setItem(PV_KEY,k)}catch(e){}B.forEach((b,i)=>b.setAttribute('aria-pressed',String(['cal','frise'][i]===k)));draw()};
 const draw=()=>body.replaceChildren(S.pVue==='cal'?calendarView(c,P):timeline(c,P,true));
 draw();
 return {seg:h('div',{class:'seg',role:'group','aria-label':'Affichage du parcours'},B),body};
}
/* grille du mois (lun. → dim.), points de couleur par jour, puis la liste du mois ou du jour choisi */
const WD=['L','M','M','J','V','S','D'],WDL=['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'];
function calendarView(c,P){
 const all=calItems(c,P),t=todayISO();
 if(!S.calYm)S.calYm=ymNow();
 if(S.calDay&&S.calDay.slice(0,7)!==S.calYm)S.calDay=null;
 const ym=S.calYm,items=calMonth(c,P,ym,all),[y,m]=ymParts(ym),nd=daysIn(ym),off=(new Date(y,m-1,1).getDay()+6)%7;
 const wrap=h('div',{class:'cal'});
 const redraw=()=>{const n=calendarView(c,P);wrap.replaceWith(n)};
 const move=k=>{S.calYm=ymAdd(S.calYm,k);S.calDay=null;redraw()};
 const nb=all.filter(x=>x.kind==='due'&&!calDone(x)&&x.date<t).length;
 /* en-tête : mois, flèches, retour à aujourd'hui */
 wrap.append(h('div',{class:'cal-h'},
  h('button',{type:'button',class:'cal-nav','aria-label':'Mois précédent',onclick:()=>move(-1)},icon('chev')),
  h('div',{class:'cal-t'},h('b',{text:cap1(ymLabel(ym))}),ym!==ymNow()?h('button',{type:'button',class:'link',text:"Revenir à aujourd'hui",onclick:()=>{S.calYm=ymNow();S.calDay=null;redraw()}}):h('span',{text:nb?nb+' échéance'+(nb>1?'s':'')+' en retard':'Ce mois-ci'})),
  h('button',{type:'button',class:'cal-nav nx','aria-label':'Mois suivant',onclick:()=>move(1)},icon('chev'))));
 /* grille */
 const grid=h('div',{class:'cal-g',role:'grid','aria-label':'Calendrier de '+ymLabel(ym)});
 WD.forEach((d,i)=>grid.append(h('div',{class:'cal-wd','aria-hidden':'true',title:WDL[i],text:d})));
 for(let i=0;i<off;i++)grid.append(h('div',{class:'cal-x'}));
 const byDay={};items.filter(x=>x.exact).forEach(x=>{(byDay[x.date]=byDay[x.date]||[]).push(x)});
 for(let d=1;d<=nd;d++){
  const iso=ym+'-'+String(d).padStart(2,'0'),L=byDay[iso]||[],due=L.filter(x=>x.kind==='due'),open=due.filter(x=>!calDone(x));
  const cls=['cal-d'];if(iso===t)cls.push('today');if(iso===S.calDay)cls.push('sel');if(iso<t)cls.push('past');
  if(open.length)cls.push(iso<t?'late':'due');else if(due.length)cls.push('done');
  const lab=d+' '+MONTHS[m-1]+(L.length?' : '+L.length+' élément'+(L.length>1?'s':''):'')+(open.length?', dont '+open.length+' échéance'+(open.length>1?'s':'')+(iso<t?' en retard':''):'');
  const b=h('button',{type:'button',class:cls.join(' '),'aria-label':lab,'aria-pressed':String(iso===S.calDay),onclick:()=>{S.calDay=S.calDay===iso?null:iso;redraw()}},
   h('span',{class:'n',text:d}),
   L.length?h('span',{class:'dots'},L.slice(0,3).map(x=>{const s=h('i');s.style.background='var('+(calDone(x)?'--faint':x.col)+')';return s})):null);
  grid.append(b);
 }
 /* glisser à gauche ou à droite pour changer de mois (mobile) */
 let x0=null,y0=null;
 grid.addEventListener('touchstart',e=>{const p=e.touches[0];x0=p.clientX;y0=p.clientY},{passive:true});
 grid.addEventListener('touchend',e=>{if(x0==null)return;const p=e.changedTouches[0],dx=p.clientX-x0,dy=p.clientY-y0;x0=null;if(Math.abs(dx)>50&&Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1)},{passive:true});
 wrap.append(grid);
 wrap.append(h('div',{class:'cal-leg','aria-hidden':'true'},
  h('span',null,h('i',{class:'sq due'}),'Échéance'),h('span',null,h('i',{class:'sq late'}),'En retard'),h('span',null,h('i',{class:'dt',style:'background:var(--c-pea)'}),'Argent'),h('span',null,h('i',{class:'dt',style:'background:var(--c-matelas)'}),'Rappel')));
 /* liste du mois ou du jour */
 const sel=S.calDay,list=sel?items.filter(x=>x.exact&&x.date===sel):items;
 const dl=sel?(()=>{const dd=new Date(sel+'T00:00:00');return cap1(WDL[(dd.getDay()+6)%7])+' '+(dd.getDate()===1?'1er':dd.getDate())+' '+MONTHS[m-1]})():'En '+ymLabel(ym);
 const head=h('div',{class:'cal-lh'},h('b',{text:dl}),sel?h('button',{type:'button',class:'link',text:'Tout le mois',onclick:()=>{S.calDay=null;redraw()}}):null);
 const ul=h('div',{class:'cal-l'});
 if(!list.length)ul.append(h('p',{class:'muted',style:'padding:10px 0;font-size:14px',text:sel?'Rien de prévu ce jour-là.':'Rien de prévu ce mois-ci.'}));
 const mo=list.filter(x=>!x.exact),dy=list.filter(x=>x.exact);
 if(mo.length&&!sel)ul.append(h('div',{class:'group-t',text:'Dans le mois'}));
 mo.forEach(x=>ul.append(calRow(x,t)));
 if(dy.length&&mo.length&&!sel)ul.append(h('div',{class:'group-t',text:'Jour par jour'}));
 dy.forEach(x=>ul.append(calRow(x,t)));
 /* rappels du mois vers l'iPhone */
 const R=items.filter(x=>!x.rec&&!calDone(x)&&x.kind!=='info'&&(x.exact?x.date>=t:x.date.slice(0,7)>=ymNow())).map(x=>({ym:x.date.slice(0,7),txt:x.txt,kind:'action',day:x.exact?x.date:null}));
 const msg=h('small',{class:'hint',style:'display:block;margin-top:6px'});
 wrap.append(head,ul,R.length?h('div',{style:'margin-top:12px'},h('button',{type:'button',class:'btn small',text:'Ajouter les '+R.length+' rappel'+(R.length>1?'s':'')+' de '+MONTHS[m-1]+' à mon calendrier',onclick:()=>saveEvIcs(R,'rappels-'+ym+'.ics',msg)}),msg):null);
 return wrap;
}
function calRow(x,t){
 const done=calDone(x),late=x.kind==='due'&&!done&&x.date<t,dd=Number(x.date.slice(8));
 const wd=x.exact?WDL[(new Date(x.date+'T00:00:00').getDay()+6)%7].slice(0,3)+'.':'';
 const tag=x.kind==='due'?(done?h('span',{class:'tag',text:'Fait'}):h('span',{class:'tag due'+(late?' late':''),text:late?'En retard':'Échéance'})):x.rec?h('span',{class:'tag rec',text:'Chaque mois'}):null;
 let lead;
 if(x.task){const id='ck-cal-'+x.task.k;const cb=h('input',{type:'checkbox',id,checked:done,'aria-label':'Fait : '+x.txt});
  cb.addEventListener('change',()=>{setDone(x.task,ymNow(),cb.checked);renderAll();const n=$(id);if(n)n.focus({preventScroll:true})});lead=cb}
 else lead=badge(done?'tick':x.ic,done?'--ok':x.col,'sm');
 const row=h(x.task?'label':'div',{class:'cal-r'+(done?' done':'')+(late?' late':''),for:x.task?'ck-cal-'+x.task.k:null},
  h('div',{class:'cal-dt'},x.exact?[h('b',{text:dd}),h('span',{text:wd})]:h('span',{text:'mois'})),
  h('div',{class:'cal-c'},h('div',{class:'cal-tx'},lead,h('span',{class:'tt',text:x.txt})),tag?h('div',{class:'tags'},tag):null,
   x.tasks&&x.tasks.length?h('div',{class:'tl-tasks'},checklist('cal',x.tasks,ymNow())):null));
 row.style.setProperty('--kc','var('+(done?'--ok':late?'--bad':x.col)+')');
 return row;
}
