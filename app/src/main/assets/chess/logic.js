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
// Search on a private snapshot: a yielding search never changes the active board.
// chess.js 1.4.0 is vendored; its compact move API avoids SAN formatting at
// every search node. Position counts are updated exactly as move()/undo().
const OPPONENTS=Object.freeze({
  easy:Object.freeze({name:'Apprentice',description:'Beginner · approachable play',depth:1,nodes:180,ms:120,quiescence:0}),
  normal:Object.freeze({name:'Strategist',description:'Casual · balanced development',depth:2,nodes:1300,ms:350,quiescence:1}),
  tactical:Object.freeze({name:'Duelist',description:'Tactical · active attacking play',depth:3,nodes:3300,ms:700,quiescence:2}),
  expert:Object.freeze({name:'Grand Sorcerer',description:'Advanced · deeper calculation',depth:4,nodes:7000,ms:1250,quiescence:2})
});
const INF=200000,MATE=100000;
const time=()=>typeof performance!=='undefined'?performance.now():Date.now();
function cloneGame(game){
  const history=game.history({verbose:true});
  const copy=new Chess(history.length?history[0].before:game.fen());
  for(const m of history)copy.move(m);
  return copy;
}
function draw(game){return game.isDrawByFiftyMoves()||game.isThreefoldRepetition()||game.isInsufficientMaterial();}
function square(n){return String.fromCharCode(97+(n&7))+String(8-(n>>4));}
function rawMoves(game){return game._moves();}
function play(game,move){game._makeMove(move);game._incPositionCount();}
function unplay(game){const hash=game._hash;game._undoMove();game._decPositionCount(hash);}
function evaluate(game,profile){
  let score=0,remaining=0;const bishops={w:0,b:0};
  const pieces=game.board().flat().filter(Boolean);
  for(const p of pieces)if(p.type!=='p'&&p.type!=='k')remaining+=VALUES[p.type];
  for(const p of pieces){
    const col=p.square.charCodeAt(0)-97, rank=Number(p.square[1])-1;
    const advance=p.color==='w'?rank:7-rank;
    const center=7-Math.abs(3.5-col)-Math.abs(3.5-rank);
    let value=VALUES[p.type];
    if(p.type==='p')value+=advance*7+center*3;
    if(p.type==='n')value+=center*11-(advance===0?14:0);
    if(p.type==='b'){value+=center*5+(advance===0?-12:0);bishops[p.color]++;}
    if(p.type==='r')value+=advance===6?18:0;
    if(p.type==='q')value+=center*(profile===OPPONENTS.tactical?6:2);
    if(p.type==='k')value+=remaining<1800?center*10:-center*7+((col===2||col===6)&&advance===0?24:0);
    score+=(p.color==='w'?1:-1)*value;
  }
  score+=(bishops.w===2?24:0)-(bishops.b===2?24:0);
  return game.turn()==='w'?score:-score;
}
function priority(move){
  return (move.captured?10000+VALUES[move.captured]*10-VALUES[move.piece]:0)+(move.promotion?9000+VALUES[move.promotion]:0);
}
function sortMoves(moves){return moves.sort((a,b)=>priority(b)-priority(a));}
function* search(game,level,random){
  const profile=OPPONENTS[level]||OPPONENTS.normal;
  if(game.isGameOver())return null;
  const publicMoves=game.moves({verbose:true});
  if(!publicMoves.length)return null;
  if(level==='easy'&&random()<0.62)return publicMoves[Math.min(publicMoves.length-1,Math.floor(random()*publicMoves.length))];
  const g=cloneGame(game);
  let rootMoves=sortMoves(rawMoves(g));
  const lookup=m=>publicMoves.find(p=>p.from===square(m.from)&&p.to===square(m.to)&&p.promotion===m.promotion);
  let answer=rootMoves[0],nodes=0,deadline=time()+profile.ms;
  const stop={};
  function* checkpoint(){
    if(++nodes>profile.nodes||time()>=deadline)throw stop;
    if((nodes&15)===0)yield;
  }
  function* negamax(depth,alpha,beta,ply,qDepth){
    yield* checkpoint();
    let moves=rawMoves(g),inCheck=g.inCheck();
    if(!moves.length)return inCheck?-MATE+ply:0;
    if(draw(g))return 0;
    if(depth<=0){
      let value=evaluate(g,profile);
      if(qDepth<=0)return value;
      if(!inCheck){
        if(value>=beta)return value;
        if(value>alpha)alpha=value;
        moves=moves.filter(m=>m.captured||m.promotion);
        if(!moves.length)return value;
      }
      let best=inCheck?-INF:value;
      for(const m of sortMoves(moves)){
        play(g,m);
        let score;
        try{score=-(yield* negamax(0,-beta,-alpha,ply+1,qDepth-1));}finally{unplay(g);}
        if(score>best)best=score;
        if(score>alpha)alpha=score;
        if(alpha>=beta)break;
      }
      return best;
    }
    let best=-INF;
    for(const m of sortMoves(moves)){
      play(g,m);
      let score;
      try{score=-(yield* negamax(depth-1,-beta,-alpha,ply+1,qDepth));}finally{unplay(g);}
      if(score>best)best=score;
      if(score>alpha)alpha=score;
      if(alpha>=beta)break;
    }
    return best;
  }
  // Inspect all immediate mates before spending the remaining search budget.
  for(const m of rootMoves){
    play(g,m);let mate;
    try{mate=g.inCheck()&&!rawMoves(g).length;}finally{unplay(g);}
    if(mate)return lookup(m);
  }
  for(let depth=1;depth<=profile.depth;depth++){
    let best=-INF,top=rootMoves[0],scores=[];
    try{
      for(const m of rootMoves){
        play(g,m);
        let score;
        try{score=-(yield* negamax(depth-1,-INF,-best,1,profile.quiescence));}finally{unplay(g);}
        scores.push({m,score});
        if(score>best){best=score;top=m;}
      }
      answer=top;
      rootMoves=scores.sort((a,b)=>b.score-a.score).map(x=>x.m);
      if(best>MATE-100)break;
    }catch(e){if(e!==stop)throw e;break;}
  }
  return lookup(answer)||publicMoves[0];
}
function chooseMove(game,level='normal',random=Math.random){
  const gen=search(game,level,random);
  let next=gen.next();while(!next.done)next=gen.next();return next.value;
}
function chooseMoveAsync(game,level='normal',{signal,random=Math.random}={}){
  const gen=search(game,level,random);
  return new Promise((resolve,reject)=>{
    const run=()=>{
      if(signal?.aborted){gen.return();resolve(null);return;}
      try{
        const until=time()+10;
        let n;
        do{n=gen.next();if(n.done){resolve(signal?.aborted?null:n.value);return;}}while(time()<until);
        setTimeout(run,0);
      }catch(e){reject(e);}
    };
    run();
  });
}
const api={Chess,restore,status,chooseMove,chooseMoveAsync,OPPONENTS};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcadeChess=api;
})(typeof globalThis==='object'?globalThis:this);
