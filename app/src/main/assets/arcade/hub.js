(()=>{
const $=id=>document.getElementById(id),sudoku=$('sudoku-screen'),menu=$('arcade-menu'),frameView=$('arcade-frame-view'),frame=$('arcade-frame');
const games={blackjack:['Blackjack','cards/blackjack.html'],holdem:['Texas Hold’em','cards/holdem.html'],nonograms:['Nonograms','puzzles/nonograms.html'],pinball:['Pinball','pinball/pinball.html']};
const banner=menu.querySelector('.arcade-banner'),list=menu.querySelector('.arcade-list');
menu.querySelector('h1').textContent='Puzzle Arcade';
banner.querySelector('h2').textContent='Welcome to Paper Town';
banner.querySelector('p').textContent='Choose a building or browse the games. Offline, free, no ads.';
const town=document.createElement('div');town.className='paper-town';town.setAttribute('aria-label','Arcade buildings');
const groups=[['Sudoku Hall','▦','sudoku','#df9b69'],['Puzzle Lab','◆','nonograms','#77b5b0'],['Board Games','♞','chess','#a996d3'],['Card Hall','♠','blackjack','#e4bd68'],['Pinball Arcade','●','pinball','#dc8c9d']];
for(const [name,symbol,id,color] of groups){const b=document.createElement('button');b.type='button';b.className='paper-building';b.style.setProperty('--paper',color);b.setAttribute('aria-label',name);const roof=document.createElement('span');roof.className='paper-roof';roof.setAttribute('aria-hidden','true');const face=document.createElement('span');face.className='paper-face';face.textContent=symbol;face.setAttribute('aria-hidden','true');const label=document.createElement('strong');label.textContent=name;b.append(roof,face,label);b.onclick=()=>id==='sudoku'?back():play(id);town.append(b);}
const toggle=document.createElement('button');toggle.type='button';toggle.className='btn';toggle.textContent='Browse game list';toggle.setAttribute('aria-pressed','false');toggle.onclick=()=>{const show=toggle.getAttribute('aria-pressed')!=='true';toggle.setAttribute('aria-pressed',String(show));town.hidden=show;list.hidden=!show;toggle.textContent=show?'Explore Paper Town':'Browse game list';};list.hidden=true;banner.after(toggle,town);
function open(){
 document.body.classList.add('playing-chess');sudoku.hidden=true;menu.hidden=false;frameView.hidden=true;frame.removeAttribute('src');$('chess-screen').hidden=true;
}
function back(){
 frame.removeAttribute('src');menu.hidden=true;frameView.hidden=true;$('chess-screen').hidden=true;sudoku.hidden=false;document.body.classList.remove('playing-chess');
}
function play(id){
 if(id==='chess'){window.ArcadeChessUI.open();return;}
 const [title,path]=games[id];menu.hidden=true;frameView.hidden=false;$('arcade-frame-title').textContent=title;frame.title=title;frame.src='arcade/'+path;
}
$('chess-open').onclick=open;$('arcade-back').onclick=back;$('arcade-frame-back').onclick=open;menu.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>play(b.dataset.play));
const prior=window.sudokuNavigate;
window.sudokuNavigate=()=>{
 if(!$('chess-promote').hidden){$('chess-promote-cancel').click();return true;}
 if(!$('chess-new-dialog').hidden){$('chess-new-cancel').click();return true;}
 if(!$('chess-screen').hidden){window.ArcadeChessUI.close();return true;}
 if(!frameView.hidden){open();return true;}
 if(!menu.hidden){back();return true;}
 return typeof prior==='function'&&prior()===true;
};
window.ArcadeHub={open};
})();
