/* Haptic touch feedback. No synthesized audio or network resources. */
(()=>{'use strict';if(!navigator.vibrate)return;
const pref=()=>{try{return localStorage.getItem('puzzle-arcade-haptics')!=='off'}catch{return true}};
document.addEventListener('pointerup',e=>{if(pref()&&e.target.closest('button:not(:disabled),[role=button]')&&!e.target.closest('#sudoku-screen'))try{navigator.vibrate(8)}catch{}},{passive:true});
})();
