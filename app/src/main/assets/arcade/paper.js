// Original owner-supplied Medieval Paper Craft 1.0.0 cutouts.
window.PaperArt=(()=>{
 const base=new URL('paper/',document.currentScript.src);
 const districts={sudoku:'castle',numbers:'windmill',logic:'forge',table:'barracks',words:'house',cards:'tavern',pinball:'war_tent'};
 const cards={
  classic:'king',killer:'axe',mini:'chicks',giant:'orc',samurai:'crossed_swords',
  nonograms:'banner','2048':'gold_bars',kakuro:'potion_blue',kenken:'potion_green',
  numbermatch:'chickens',solitaire:'queen',mahjong:'runestone',flow:'water_slash',
  block:'logs',sliding:'bridge',chess:'knight',wordsearch:'wizard',checkers:'shield',
  crosswords:'elder',holdem:'money_bag',minesweeper:'pickaxe',blackjack:'merchant',pinball:'lightning'
 };
 const characters=['adventurer','knight','elder','market_woman','blacksmith','archer'];
 const pets={0:'corgi',1:'cat',5:'dragon'};
 function add(host,name,style){
  if(!name||localStorage.getItem('puzzle-arcade-art')==='classic')return;
  const img=new Image();
  if(document.getElementById('arcade-menu')?.hidden&&style!=='reward-cutout')return;
  if(style==='game-cutout')img.loading='lazy';
  img.alt='';img.draggable=false;img.className=style;
  img.onload=()=>host.classList.add('illustrated');
  img.onerror=()=>img.remove();
  img.src=new URL(name+'.png',base).href;
  host.prepend(img);
 }
 return {add,districts,cards,characters,pets};
})();
