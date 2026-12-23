(function(root){
'use strict';
const {Chess}=typeof module==='object'&&module.exports?require('./vendor.js'):root.ChessRules;
const VALUES={p:100,n:320,b:330,r:500,q:900,k:0};
function restore(moves){
  const game=new Chess();
  if(!Array.isArray(moves)||moves.length>4096)return game;
  try{for(const move of moves){if(typeof move!=='string'||move.length>12)throw Error('Invalid move');game.move(move,{strict:true});}return game;}catch(e){return new Chess();}
}
function status(game){
  if(game.isCheckmate())return (game.turn()==='w'?'Black':'White')+' wins by checkmate';
  if(game.isStalemate())return 'Draw by stalemate';
  if(game.isInsufficientMaterial())return 'Draw: insufficient material';
  if(game.isThreefoldRepetition())return 'Draw by repetition';
  if(game.isDrawByFiftyMoves())return 'Draw: fifty-move rule';
  return (game.turn()==='w'?'White':'Black')+' to move'+(game.inCheck()?' · Check':'');
}
function evaluate(game,side){
  if(game.isCheckmate())return game.turn()===side?-100000:100000;
  if(game.isDraw())return 0;
  let score=0;
  for(const row of game.board())for(const p of row)if(p){
    const col=p.square.charCodeAt(0)-97, rank=Number(p.square[1])-1;
    const central=(3.5-Math.abs(3.5-col))+(3.5-Math.abs(3.5-rank));
    const activity=p.type==='n'||p.type==='b'?central*6:p.type==='p'?central*3:0;
    score+=(p.color===side?1:-1)*(VALUES[p.type]+activity);
  }
  return score;
}
function chooseMove(game,level='normal',random=Math.random){
  const ms=game.moves({verbose:true});if(!ms.length||game.isGameOver())return null;
  if(level==='easy')return ms[Math.min(ms.length-1,Math.floor(random()*ms.length))];
  const side=game.turn();let best=-Infinity,answer=ms[0];
  // One full reply ahead; alpha cutoffs for inferior moves. No engine service.
  for(const m of ms){
    game.move(m);
    let value=evaluate(game,side);
    if(!game.isGameOver()){
      value=Infinity;
      for(const reply of game.moves({verbose:false})){
        game.move(reply);value=Math.min(value,evaluate(game,side));game.undo();
        if(value<=best)break;
      }
    }
    game.undo();
    if(value>best){best=value;answer=m;}
    if(best>=100000)break;
  }
  return answer;
}
const api={Chess,restore,status,chooseMove};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcadeChess=api;
})(typeof globalThis==='object'?globalThis:this);
