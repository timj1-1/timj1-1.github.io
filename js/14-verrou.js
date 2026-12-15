/* Verrouillage de l'app par un code à 4 chiffres (sur cet appareil).
   Protection légère contre un regard indiscret : ce n'est pas un chiffrement des données. */
'use strict';
const LOCK_AFTER=60*1000;
const lockUI={entry:'',mode:'unlock',first:'',done:null,fails:0};
function lockDots(){document.querySelectorAll('#lock-dots i').forEach((d,i)=>d.classList.toggle('on',i<lockUI.entry.length))}
function lockMsg(t){$('lock-msg').textContent=t}
function lockShake(){const d=$('lock-dots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake')}
function showLock(mode,done){
 lockUI.mode=mode;lockUI.entry='';lockUI.first='';lockUI.done=done||null;
 lockMsg(mode==='set'?'Choisis un code à 4 chiffres':'Entre ton code');
 $('lock-forgot').hidden=mode!=='unlock';
 document.documentElement.classList.add('locked');lockDots();syncCancel();
}
function hideLock(){document.documentElement.classList.remove('locked');lockUI.entry='';lockDots()}
async function lockDigit(d){
 if(lockUI.entry.length>=4)return;
 lockUI.entry+=d;lockDots();
 if(lockUI.entry.length<4)return;
 const e=lockUI.entry;
 if(lockUI.mode==='unlock'){
  const s=pinStored();
  if(!s||await pinHash(e,s.salt)===s.hash){lockUI.fails=0;hideLock();return}
  lockUI.fails++;lockShake();lockMsg(lockUI.fails>=5?'Code incorrect. Attends quelques secondes.':'Code incorrect');
  setTimeout(()=>{lockUI.entry='';lockDots()},lockUI.fails>=5?5000:300);
 }else if(!lockUI.first){lockUI.first=e;lockUI.entry='';lockMsg('Entre-le une deuxième fois');setTimeout(lockDots,150)}
 else if(lockUI.first===e){await setPin(e);hideLock();if(lockUI.done)lockUI.done(true)}
 else{lockShake();lockUI.first='';lockMsg('Les deux codes sont différents. Recommence.');setTimeout(()=>{lockUI.entry='';lockDots()},300)}
}
function lockBack(){lockUI.entry=lockUI.entry.slice(0,-1);lockDots()}
(function buildPad(){
 const pad=$('lock-pad');
 ['1','2','3','4','5','6','7','8','9'].forEach(n=>pad.append(h('button',{type:'button',text:n,onclick:()=>lockDigit(n)})));
 pad.append(h('button',{type:'button',class:'ghost',text:'Annuler',onclick:()=>{if(lockUI.mode==='set'){hideLock();if(lockUI.done)lockUI.done(false)}}}),
  h('button',{type:'button',text:'0',onclick:()=>lockDigit('0')}),
  h('button',{type:'button',class:'ghost','aria-label':'Effacer',text:'⌫',onclick:lockBack}));
 document.addEventListener('keydown',e=>{if(!document.documentElement.classList.contains('locked'))return;if(/^\d$/.test(e.key))lockDigit(e.key);else if(e.key==='Backspace')lockBack();else if(e.key==='Escape'&&lockUI.mode==='set'){hideLock();if(lockUI.done)lockUI.done(false)}});
 $('lock-forgot').addEventListener('click',()=>{lockMsg(forgotText())});
})();
function forgotText(){return fbOn()?"Le code ne se récupère pas. Efface les données du site dans les réglages du navigateur, puis reconnecte-toi avec Google : tes données reviennent.":"Le code ne se récupère pas. Efface les données du site dans les réglages du navigateur, puis réimporte ta dernière sauvegarde."}
/* le bouton Annuler n'a de sens qu'en création de code */
function syncCancel(){const b=$('lock-pad').children[9];if(b)b.style.visibility=lockUI.mode==='set'?'visible':'hidden'}
/* au démarrage, et quand on revient dans l'app après plus d'une minute */
if(pinStored())showLock('unlock');
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='hidden')hiddenAt=Date.now();
 else if(pinStored()&&hiddenAt&&Date.now()-hiddenAt>LOCK_AFTER&&lockUI.mode!=='set'){showLock('unlock')}
});
