(()=>{
const $=id=>document.getElementById(id),sudoku=$('sudoku-screen'),menu=$('arcade-menu'),frameView=$('arcade-frame-view'),frame=$('arcade-frame');
const games={blackjack:['Blackjack','cards/blackjack.html'],holdem:['Texas Hold’em','cards/holdem.html'],nonograms:['Nonograms','puzzles/nonograms.html'],minesweeper:['Minesweeper','puzzles/minesweeper.html'],pinball:['Pinball','pinball/pinball.html']};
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
