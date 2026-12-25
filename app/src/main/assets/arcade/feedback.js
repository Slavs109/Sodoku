// Shared by the shell and each offline game document.
(()=>{
'use strict';
const root=document.documentElement;
const pref=k=>localStorage.getItem('puzzle-arcade-'+k);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const style=document.createElement('style');
style.textContent=`
.calm *,.calm *::after,.calm *::before{animation-duration:.001ms!important;animation-delay:0s!important;animation-iteration-count:1!important;transition:none!important;scroll-behavior:auto!important}
button:focus-visible,[tabindex]:focus-visible{outline:3px solid #0286ce!important;outline-offset:-3px}
html:not(.calm) button:not(:disabled):active{scale:.96}
html.large :is(button,label,p,small,select){font-size:max(1rem,1em)}
`;
document.head.append(style);
let slow=false;
function apply(){
 root.classList.toggle('calm',slow||pref('graphics')==='low'||pref('motion')==='off'||reduced.matches);
 root.classList.toggle('large',pref('text')==='large');
}
apply();
reduced.addEventListener?.('change',apply);
window.addEventListener('arcade-options',apply);
window.addEventListener('storage',apply);
// Sample a bounded window during interaction. Ignore interruptions and hidden tabs.
let sampled=false;
function sample(){
 if(sampled||root.classList.contains('calm'))return;
 sampled=true;
 let last=0,count=0,misses=0;
 function tick(now){
   if(document.hidden){sampled=false;return}
   const dt=now-last;
   if(last&&dt<150){count++;if(dt>26)misses++}
   last=now;
   if(count<90)requestAnimationFrame(tick);
   else if(misses>24){slow=true;apply()}
 }
 requestAnimationFrame(tick);
}
const base=new URL('audio/',document.currentScript.src);
const clip=name=>new Audio(new URL(name+'.ogg',base).href);
let tap;
document.addEventListener('pointerup',e=>{
 sample();
 if(!e.target.closest('button:not(:disabled),[role=button]'))return;
 if(pref('haptics')!=='off'&&!e.target.closest('#sudoku-screen'))navigator.vibrate?.(8);
 if(pref('effects')==='on'){
   tap??=clip('tap');tap.currentTime=0;tap.play().catch(()=>{});
 }
},{passive:true});
// Android maps directional controllers to arrow keys and center to Enter.
document.addEventListener('keydown',e=>{
 if(e.defaultPrevented||!/^Arrow/.test(e.key)||e.target.closest('input,select,textarea,[contenteditable]'))return;
 if(window===top&&!document.querySelector('#arcade-menu:not([hidden])'))return;
 if(window!==top&&!location.pathname.includes('/town/'))return;
 const buttons=[...document.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
 const i=buttons.indexOf(document.activeElement);
 const next=i<0?0:i+(/Left|Up/.test(e.key)?-1:1);
 if(buttons[next]){e.preventDefault();buttons[next].focus()}
});
if(window!==top||!document.getElementById('arcade-menu'))return;
let music,win;
function soundtrack(){
 if(document.hidden||pref('music')!=='on'){music?.pause();return}
 music??=clip('town');music.loop=true;
 const hub=!document.getElementById('arcade-menu').hidden;
 music.volume=hub ? .45 : .22;
 music.playbackRate=hub?1:.88;
 if(music.paused)music.play().catch(()=>{});
}
document.addEventListener('click',soundtrack);
document.addEventListener('visibilitychange',soundtrack);
window.addEventListener('arcade-options',soundtrack);
window.addEventListener('arcade-win',()=>{
 if(pref('effects')==='on'){win??=clip('win');win.currentTime=0;win.play().catch(()=>{})}
});
})();
