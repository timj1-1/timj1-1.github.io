/* Outils DOM : h(), SVG, icônes, cartes, navigation interne */
'use strict';
/* ---------- outils DOM ---------- */
function h(tag,attrs,...kids){
 const e=document.createElement(tag);
 if(attrs)for(const [k,v] of Object.entries(attrs)){
  if(v==null||v===false)continue;
  if(k==='class')e.className=v;
  else if(k==='text')e.textContent=v;
  else if(k==='style')e.setAttribute('style',v);
  else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);
  else if(k!=='for'&&k!=='list'&&!k.includes('-')&&k in e)e[k]=v;
  else e.setAttribute(k,v===true?'':v);
 }
 for(const c of kids.flat()){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}
 return e;
}
const NS='http://www.w3.org/2000/svg';
function sv(tag,attrs){const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs||{}))e.setAttribute(k,v);return e}
function svText(attrs,txt){const t=sv('text',attrs);t.textContent=txt;return t}
const go=v=>{location.hash='#'+v};
function goTo(v,anchor){
 S.anchor=anchor||null;
 if(location.hash.slice(1)===v)show(v);else location.hash='#'+v;
}
function scrollToAnchor(){
 const id=S.anchor;S.anchor=null;if(!id)return;
 setTimeout(()=>{const el=$(id);if(!el)return;el.scrollIntoView({behavior:'smooth',block:'start'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')},80);
}
function card(cls,...kids){return h('div',{class:'card '+(cls||'')},...kids)}
function cardId(id,cls,...kids){const e=card(cls,...kids);e.id=id;return e}
const more=(txt,v,a)=>h('button',{class:'more',type:'button',onclick:()=>goTo(v,a),text:txt})
const ICONS={
 matelas:'<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/>',
 shield:'<path d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
 pea:'<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
 chart:'<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-6"/>',
 voyages:'<path d="M2 16l20-8-7 13-3-6z"/><path d="M12 15l3-3"/>',
 speciaux:'<path d="M20 12v9H4v-9"/><path d="M2 7h20v5H2z"/><path d="M12 21V7"/><path d="M12 7c-2-4-6-4-6-1.5S10 7 12 7zm0 0c2-4 6-4 6-1.5S14 7 12 7z"/>',
 livret:'<path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><path d="M16 14h.01"/>',
 flow:'<path d="M3 7h13"/><path d="M13 4l3 3-3 3"/><path d="M21 17H8"/><path d="M11 14l-3 3 3 3"/>',
 check:'<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>',
 tick:'<path d="M5 12l5 5 9-10"/>',
 flag:'<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
 bulb:'<path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z"/>',
 home:'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
 calendar:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>',
 calnext:'<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/><path d="M10 13l3 2-3 2"/>',
 clipboard:'<rect x="5" y="4" width="14" height="18" rx="2"/><path d="M9 2h6v4H9z"/><path d="M9 12h6M9 16h4"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 bank:'<path d="M3 10h18L12 4z"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 21h18"/>',
 repeat:'<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
 train:'<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l-2-4M15 21l2-4"/>',
 euro:'<path d="M17 6a7 7 0 1 0 0 12"/><path d="M4 10h9M4 14h9"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c2 .8 3.4 2.6 4 5.2"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
 heart:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
 health:'<path d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11z"/><path d="M12 9v6M9 12h6"/>',
 coins:'<ellipse cx="9" cy="7" rx="6" ry="3"/><path d="M3 7v4c0 1.7 2.7 3 6 3s6-1.3 6-3V7"/><path d="M9 14v3c0 1.7 2.7 3 6 3s6-1.3 6-3v-4c0-1.7-2.7-3-6-3"/>',
 door:'<path d="M4 21h16"/><path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17"/><path d="M14.5 12h.01"/>',
 key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14 9l2 2"/>',
 truck:'<path d="M3 6h11v10H3z"/><path d="M14 9h4l3 3v4h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
 briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
 percent:'<path d="M19 5 5 19"/><circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
 cart:'<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h11.5l2-8H6.2"/>',
 utensils:'<path d="M7 2v20M4 2v6a3 3 0 0 0 6 0V2"/><path d="M17 22V2c-2.5 1.5-3.5 4-3.5 7v5h3.5"/>',
 film:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
 refresh:'<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
 car:'<path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/><path d="M5 12h14"/>',
 bag:'<path d="M6 7h12l1 14H5z"/><path d="M9 7a3 3 0 0 1 6 0"/>',
 dots:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',
 card:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
 info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
 alert:'<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
 up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
 sparkle:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.8 2.2L22 20l-2.2.8L19 23l-.8-2.2L16 20l2.2-.8z"/>',
 pin:'<circle cx="12" cy="10" r="3"/><path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>',
 lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
 wallet:'<path d="M3 7a2 2 0 0 1 2-2h12v4"/><path d="M3 7v11a2 2 0 0 0 2 2h15V9H5a2 2 0 0 1-2-2z"/><path d="M16 14h.01"/>',
 chev:'<path d="M6 9l6 6 6-6"/>',
 mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
 minus:'<path d="M5 12h14"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 equal:'<path d="M5 9h14M5 15h14"/>'
};
function icon(k){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.innerHTML=ICONS[k]||ICONS.info;return s}
function badge(k,col,cls){const b=h('span',{class:'badge'+(cls?' '+cls:'')},icon(k));b.style.setProperty('--bc','var('+(col||'--accent')+')');return b}
const CHI=[
 ['Matelas de sécurité','shield','--c-matelas'],['Où va ton argent','flow','--accent'],['Avant le démarrage','flag','--accent'],['À faire en','check','--accent'],
 ['Tes pots','wallet','--c-voyages'],['Ta prévision','chart','--accent'],['Et si','zap','--c-speciaux'],['À long terme','home','--c-pea'],['Les étapes','flag','--c-matelas'],
 ['Ta progression','target','--accent'],['Ton parcours','flag','--accent'],['Ce mois-ci','calendar','--accent'],['Leviers','zap','--c-side'],['Le mois prochain','calnext','--c-pea'],['Démarches','clipboard','--accent'],
 ['Le trajet','flow','--accent'],["Les chiffres de l'accueil",'info','--accent'],['Les règles','bulb','--accent-2'],['Si un mois dérape','alert','--c-speciaux'],
 ['Quand ta situation change','briefcase','--c-pea'],['Pourquoi ces comptes','bank','--c-matelas']
];
function chead(title,right,ico,col){
 if(!ico){const f=CHI.find(x=>title.startsWith(x[0]));if(f){ico=f[1];col=f[2]}}
 return h('div',{class:'chead'},h('div',{class:'ctitle'},ico?badge(ico,col):null,h('h3',{text:title})),right||null);
}

