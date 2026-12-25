/* Outils de base : formats (€, %), dates et mois */
'use strict';
/* numéro de version : à monter avec VERSION dans sw.js et ?v= dans index.html */
const APP_V=13;
/* apparence choisie sur cet appareil : 'auto' suit le système, sinon 'light' ou 'dark' */
const THEME_KEY='optifi-theme';
function themeNow(){let v=null;try{v=localStorage.getItem(THEME_KEY)}catch(e){}return v==='light'||v==='dark'?v:'auto'}
function setTheme(v){const d=document.documentElement;if(v==='light'||v==='dark')d.dataset.theme=v;else delete d.dataset.theme;try{localStorage.setItem(THEME_KEY,v)}catch(e){}}
setTheme(themeNow());
const $=id=>document.getElementById(id);
const MONTHS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const MS=['janv.','févr.','mars','avr.','mai','juin','juil.','août','sept.','oct.','nov.','déc.'];
const NF0=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',maximumFractionDigits:0});
const NF2=new Intl.NumberFormat('fr-FR',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2});
const money=n=>{n=Number(n)||0;return Math.abs(n-Math.round(n))<0.005?NF0.format(Math.round(n)):NF2.format(n)};
const money0=n=>NF0.format(Math.round(Number(n)||0));
const r2=n=>Math.round(n*100)/100;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
const pct=x=>Math.round(x*100)+' %';

/* ---------- dates ---------- */
const todayISO=()=>new Date().toLocaleDateString('sv-SE');
const ymNow=()=>todayISO().slice(0,7);
const ymParts=ym=>ym.split('-').map(Number);
function ymAdd(ym,n){const p=ymParts(ym),t=p[0]*12+(p[1]-1)+n;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')}
function monthsBetween(a,b){const x=ymParts(a),y=ymParts(b);return (y[0]-x[0])*12+(y[1]-x[1])}
const ymLabel=ym=>{const p=ymParts(ym);return MONTHS[p[1]-1]+' '+p[0]};
const ymShort=ym=>{const p=ymParts(ym);return MS[p[1]-1]+' '+String(p[0]).slice(2)};
const daysIn=ym=>{const p=ymParts(ym);return new Date(p[0],p[1],0).getDate()};
const validYm=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const validDate=s=>typeof s==='string'&&/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s);
const dateLabel=iso=>{const p=iso.split('-').map(Number);return p[2]+' '+MS[p[1]-1]+' '+p[0]};
function inMonths(ym){const k=monthsBetween(ymNow(),ym);return k<=0?'ce mois-ci':k===1?'le mois prochain':'dans '+k+' mois'}

