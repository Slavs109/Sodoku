(()=>{
'use strict';
const $=id=>document.getElementById(id), api=window.ArcadeChess;
const KEY='arcade-chess-v1';
const names={p:'pawn',n:'knight',b:'bishop',r:'rook',q:'queen',k:'king'};
const classic={
 p:'<circle cx="24" cy="13" r="7"/><path d="M20 20h8l2 13 6 4v4H12v-4l6-4z"/><path class="ch-detail" d="M17 35h14"/>',
 n:'<path d="M13 39h25v-5l-4-3V20l-4-8-7-5-2 5-8 8-3 7 7 4 8-7-1 7-9 4z"/><path class="ch-detail" d="m19 19 2-2m-4 15 11 2"/>',
 b:'<path d="M24 6c-3 4-10 10-10 16 0 5 4 8 7 9l-4 5-5 2v3h24v-3l-5-2-4-5c4-1 7-4 7-9 0-6-7-12-10-16z"/><path class="ch-detail" d="m27 14-7 9m-3 12h14"/>',
 r:'<path d="M11 8h6v6h4V8h6v6h4V8h6v13l-5 4v8l4 4v4H12v-4l4-4v-8l-5-4z"/><path class="ch-detail" d="M15 21h18m-17 11h16"/>',
 q:'<path d="m8 14 9 7 7-12 7 12 9-7-6 17 2 6v4H12v-4l2-6z"/><circle cx="8" cy="12" r="3"/><circle cx="24" cy="7" r="3"/><circle cx="40" cy="12" r="3"/><path class="ch-detail" d="M15 32h18"/>',
 k:'<path d="M21 5h6v6h6v5h-6v4c8-6 15 2 10 9l-5 5 4 3v4H12v-4l4-3-5-5c-5-7 2-15 10-9v-4h-6v-5h6z"/><path class="ch-detail" d="M16 34h16"/>'
};
const modern={
 p:'<circle cx="24" cy="14" r="8"/><path d="M14 39 17 26h14l3 13z"/>',
 n:'<polygon points="9,39 14,29 23,21 15,24 10,19 24,7 35,13 38,39"/><circle class="ch-detail" cx="24" cy="15" r="1"/>',
 b:'<polygon points="24,5 36,20 29,30 36,39 12,39 19,30 12,20"/><path class="ch-detail" d="m27 12-6 10"/>',
 r:'<polygon points="10,8 18,8 18,16 22,16 22,8 26,8 26,16 30,16 30,8 38,8 38,25 32,25 35,39 13,39 16,25 10,25"/>',
 q:'<polygon points="6,13 17,23 24,6 31,23 42,13 35,39 13,39"/><path class="ch-detail" d="M13 31h22"/>',
 k:'<polygon points="21,5 27,5 27,12 34,12 34,18 27,18 27,23 38,29 35,39 13,39 10,29 21,23 21,18 14,18 14,12 21,12"/>'
};
function svg(p,style=state.pieces){
 const content=style==='monogram'?'<circle cx="24" cy="24" r="19"/><text x="24" y="32" class="ch-letter">'+p.type.toUpperCase()+'</text>':(style==='modern'?modern:classic)[p.type];
 return '<svg class="ch-piece '+(p.color==='w'?'white':'black')+'" viewBox="0 0 48 48" aria-hidden="true">'+content+'</svg>';
}
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}}
const PROFILE_NAMES={easy:'Apprentice',normal:'Strategist',tactical:'Duelist',expert:'Grand Sorcerer'};
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
const v=load(),state={pieces:['classic','modern','monogram'].includes(v.pieces)?v.pieces:'classic',board:['wood','marble','slate','emerald'].includes(v.board)?v.board:'wood',mode:v.mode==='cpu'?'cpu':'local',level:Object.prototype.hasOwnProperty.call(PROFILE_NAMES,v.level)?v.level:'normal',side:v.side==='b'?'b':'w',view:(v.view==='wizard'||v.view==='army')?'army':'classic',motion:v.motion!==false,flip:v.flip===true};
let game=api.restore(v.moves),selected=null,suggestion=null,pending=null,active=false,task=0,thinking=false,searchController=null,wizard=null;
function onCpuTurn(){return state.mode==='cpu'&&game.turn()!==state.side}
function disposeWizard(){if(wizard){wizard.destroy();wizard=null}}
function fallbackArmy(){disposeWizard();state.view='classic';save();$('chess-grid').hidden=false;$('chess-wizard').hidden=true;$('chess-motion-label').hidden=true;$('chess-2d').setAttribute('aria-pressed','true');$('chess-3d').setAttribute('aria-pressed','false');$('chess-pieces').disabled=false;$('chess-wizard-note').hidden=false;$('chess-wizard-note').textContent='Army 3D couldn’t render. Classic 2D active. Tap Army 3D to retry.';}
function save(){try{localStorage.setItem(KEY,JSON.stringify({...state,moves:game.history()}))}catch{}}
function render(animation=null){
  const grid=$('chess-grid');grid.dataset.board=state.board;grid.replaceChildren();
  const options=selected?game.moves({square:selected,verbose:true}):[],allowed=new Set(options.map(m=>m.to)),last=game.history({verbose:true}).slice(-1)[0];
  const files=state.flip?'hgfedcba':'abcdefgh',ranks=state.flip?'12345678':'87654321';
  for(let ri=0;ri<8;ri++)for(let fi=0;fi<8;fi++){
    const sq=files[fi]+ranks[ri],p=game.get(sq),b=document.createElement('button');b.type='button';
    b.className='ch-square'+((ri+fi)%2?' dark':'')+(selected===sq?' selected':'')+(allowed.has(sq)?' legal':'')+(p?' occupied':'')+((last&&(last.from===sq||last.to===sq))||(suggestion&&(suggestion.from===sq||suggestion.to===sq))?' last':'')+(p?.type==='k'&&p.color===game.turn()&&game.inCheck()?' check':'');
    b.dataset.square=sq;b.setAttribute('aria-label',sq+' '+(p?(p.color==='w'?'White ':'Black ')+names[p.type]:'empty'));b.setAttribute('aria-pressed',String(selected===sq));
    if(p)b.innerHTML=svg(p);if(fi===0)b.insertAdjacentHTML('beforeend','<span class="ch-coord ch-rank" aria-hidden="true">'+ranks[ri]+'</span>');if(ri===7)b.insertAdjacentHTML('beforeend','<span class="ch-coord ch-file" aria-hidden="true">'+files[fi]+'</span>');
    b.onclick=()=>click(sq);grid.append(b);
  }
  const viewing=state.view==='army';grid.hidden=viewing;
  $('chess-wizard').hidden=!viewing;$('chess-motion-label').hidden=!viewing;
  $('chess-2d').setAttribute('aria-pressed',String(!viewing));$('chess-3d').setAttribute('aria-pressed',String(viewing));
  $('chess-motion').checked=state.motion;$('chess-pieces').disabled=viewing;
  $('chess-wizard-note').hidden=true;
  if(viewing&&active){
    try{
      if(!wizard)wizard=window.WizardChess3D.create($('chess-wizard'),{onSquare:click,onError:fallbackArmy});
      if(!wizard)throw Error('3D renderer unavailable');
      const capture=game.history({verbose:true}).filter(m=>m.captured).slice(-1)[0];let check=null;if(game.inCheck()){for(const row of game.board())for(const p of row)if(p&&p.type==='k'&&p.color===game.turn())check=p.square;}
      if(wizard.render({board:game.board(),flipped:state.flip,selected,legal:[...allowed],last:suggestion||last,check,theme:state.board,battle:capture?capture.from+' captures '+capture.to:null,animate:state.motion&&!reduceMotion.matches,animation:state.motion&&!reduceMotion.matches?animation:null})===false)throw Error('3D renderer unavailable');
    }catch(e){fallbackArmy();}
  }else disposeWizard();
  $('chess-status').textContent=thinking?'Computer thinking…':api.status(game);
  $('chess-mode').textContent=state.mode==='cpu'?'vs '+PROFILE_NAMES[state.level]:'Two players';
  $('chess-pieces').value=state.pieces;$('chess-theme').value=state.board;
  $('chess-undo').disabled=state.mode==='cpu'?!game.history({verbose:true}).some(m=>m.color===state.side):!game.history().length;
  $('chess-hint').disabled=thinking||game.isGameOver();
  const moves=game.history(),pairs=[];for(let i=0;i<moves.length;i+=2)pairs.push((i/2+1)+'. '+moves[i]+(moves[i+1]?' '+moves[i+1]:''));
  const historyEl=$('chess-history');
  historyEl.textContent=(suggestion?'Suggestion: '+suggestion.san+' · ':'')+(pairs.join('   ')||'No moves yet');
  // Android WebView exposes the accessible name rather than this node's text.
  historyEl.setAttribute('aria-label','Move history: '+historyEl.textContent);
  historyEl.scrollTop=historyEl.scrollHeight;
}
function cancelCPU(){task++;if(searchController)searchController.abort();searchController=null;thinking=false}
function schedule(){
 if(!active||!onCpuTurn()||game.isGameOver()||thinking)return;
 const token=++task;thinking=true;searchController=new AbortController();const signal=searchController.signal;
 render();setTimeout(async()=>{
  if(token!==task||!active||signal.aborted)return;
  let move=null;
  try{
    move=typeof api.chooseMoveAsync==='function'?await api.chooseMoveAsync(game,state.level,{signal}):api.chooseMove(game,state.level);
  }catch(e){
    if(token===task&&!signal.aborted)move=game.moves({verbose:true})[0]||null;
  }
  if(token!==task||!active||signal.aborted)return;
  thinking=false;searchController=null;selected=null;suggestion=null;
  let played=null;if(move&&onCpuTurn()&&!game.isGameOver())played=game.move(move);
  save();render(played);
 },state.view==='army'&&state.motion&&!reduceMotion.matches?1450:120);
}
function apply(move){const played=game.move(move);selected=null;suggestion=null;pending=null;$('chess-promote').hidden=true;save();render(played);schedule()}
function click(sq){
 if(!active||thinking||game.isGameOver()||onCpuTurn()||(state.view==='army'&&wizard?.isAnimating?.()))return;
 if(selected===sq){selected=null;render();return}
 if(selected){
   const possible=game.moves({square:selected,verbose:true}).filter(m=>m.to===sq);
   if(possible.length){
     if(possible.some(m=>m.promotion)){
       pending=possible;$('chess-promote-options').replaceChildren();
       for(const m of possible){const b=document.createElement('button');b.type='button';b.innerHTML=svg({type:m.promotion,color:game.turn()})+names[m.promotion];b.setAttribute('aria-label','Promote to '+names[m.promotion]);b.onclick=()=>apply(m);$('chess-promote-options').append(b)}
       $('chess-promote').hidden=false;return;
     }
     apply(possible[0]);return;
   }
 }
 selected=game.get(sq)?.color===game.turn()?sq:null;suggestion=null;render();
}
function closeDialogs(){$('chess-new-dialog').hidden=true;$('chess-promote').hidden=true;pending=null}
function open(){
 $('arcade-menu').hidden=true;$('sudoku-screen').hidden=true;$('chess-screen').hidden=false;document.body.classList.add('playing-chess');active=true;render();schedule();
}
function close(){
 cancelCPU();active=false;disposeWizard();closeDialogs();selected=null;suggestion=null;save();$('chess-screen').hidden=true;window.ArcadeHub.open();
}
$('chess-back').onclick=close;
$('chess-2d').onclick=()=>{state.view='classic';save();render()};
$('chess-3d').onclick=()=>{state.view='army';save();render()};
$('chess-motion').onchange=e=>{state.motion=e.target.checked;save();render()};
$('chess-pieces').onchange=e=>{state.pieces=e.target.value;save();render()};
$('chess-theme').onchange=e=>{state.board=e.target.value;save();render()};
$('chess-flip').onclick=()=>{state.flip=!state.flip;save();render()};
$('chess-undo').onclick=()=>{
 cancelCPU();if(game.history().length){if(state.mode!=='cpu'||game.history({verbose:true}).some(m=>m.color===state.side)){game.undo();if(state.mode==='cpu')while(game.history().length&&game.turn()!==state.side)game.undo()}}
 selected=null;suggestion=null;save();render();schedule();
};
$('chess-hint').onclick=()=>{if(!thinking&&!game.isGameOver()){suggestion=api.chooseMove(game,'normal');selected=suggestion?.from||null;render()}};
function updateOpponentFields(mode){$('chess-level-label').hidden=mode!=='cpu';$('chess-side-label').hidden=mode!=='cpu'}
$('chess-new').onclick=()=>{$('chess-opponent').value=state.mode;$('chess-level').value=state.level;$('chess-side').value=state.side;updateOpponentFields(state.mode);$('chess-new-dialog').hidden=false};
$('chess-opponent').onchange=e=>updateOpponentFields(e.target.value);
$('chess-new-cancel').onclick=()=>{$('chess-new-dialog').hidden=true};
$('chess-new-start').onclick=()=>{cancelCPU();state.mode=$('chess-opponent').value;state.level=$('chess-level').value;state.side=$('chess-side').value;if(state.mode==='cpu')state.flip=state.side==='b';disposeWizard();game=new api.Chess();selected=null;suggestion=null;closeDialogs();save();render();schedule()};
$('chess-promote-cancel').onclick=()=>{$('chess-promote').hidden=true;pending=null};
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelCPU();save()}else if(active){render();schedule()}});
window.ArcadeChessUI={open,close};
})();

