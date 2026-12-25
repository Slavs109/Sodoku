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
  if(game instanceof Chess960)return choose960(game,level,random);
  const gen=search(game,level,random);
  let next=gen.next();while(!next.done)next=gen.next();return next.value;
}
function chooseMoveAsync(game,level='normal',{signal,random=Math.random}={}){
  const gen=game instanceof Chess960?search960(game,level,random):search(game,level,random);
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
// FIDE Chess960: opposite-colour bishops, king between rooks. Normal move
// legality is delegated to the BSD chess.js engine with its orthodox castling
// disabled. Castling is represented as king-to-rook (UCI Chess960).
function backRank(index){
 let n=Math.floor(Number(index));if(!Number.isInteger(n)||n<0||n>959)throw Error('Invalid Chess960 index');
 const a=Array(8).fill('');a[(n%4)*2+1]='b';n=Math.floor(n/4);a[(n%4)*2]='b';n=Math.floor(n/4);
 let free=()=>a.map((x,i)=>x?-1:i).filter(i=>i>=0);a[free()[n%6]]='q';n=Math.floor(n/6);
 const combinations=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)combinations.push([i,j]);
 const f=free(),[i,j]=combinations[n];a[f[i]]='n';a[f[j]]='n';const rest=free();a[rest[0]]='r';a[rest[1]]='k';a[rest[2]]='r';return a.join('');
}
const files='abcdefgh',opposite=c=>c==='w'?'b':'w';
function interval(a,b){return files.slice(Math.min(files.indexOf(a),files.indexOf(b)),Math.max(files.indexOf(a),files.indexOf(b))+1).split('')}
function rightsFromRank(rank){let r=[];for(let i=0;i<8;i++)if(rank[i]==='r')r.push(files[i]);return {w:r.map(f=>f+'1'),b:r.map(f=>f+'8')}}
class Chess960 {
 constructor(seed=518,fen=null,rights=null){
  this.seed=seed;const rank=backRank(seed);
  this.g=new Chess(fen||rank+'/pppppppp/8/8/8/8/PPPPPPPP/'+rank.toUpperCase()+' w - - 0 1');
  this.rights=rights?JSON.parse(JSON.stringify(rights)):rightsFromRank(rank);
  this.initialFen=this.g.fen();this.initialRights=JSON.parse(JSON.stringify(this.rights));this.stack=[];this.positions=[this.positionKey()];
 }
 positionKey(){return this.g.fen().split(' ').slice(0,4).join(' ')+' '+this.rights.w.join('')+'/'+this.rights.b.join('')}
 fen(){return this.g.fen()}
 turn(){return this.g.turn()}
 board(){return this.g.board()}
 get(sq){return this.g.get(sq)}
 inCheck(){return this.g.inCheck()}
 castleMoves(square){
  const c=this.turn(),rank=c==='w'?'1':'8',enemy=opposite(c),king=this.board().flat().find(p=>p?.color===c&&p.type==='k');
  if(!king||king.square[1]!==rank||square&&square!==king.square||this.inCheck())return [];
  const start=king.square;
  const result=[];
  for(const rook of this.rights[c]){
   if(this.get(rook)?.type!=='r'||this.get(rook)?.color!==c)continue;
   const kingSide=rook[0]>start[0],end=(kingSide?'g':'c')+rank,re=(kingSide?'f':'d')+rank;
   const route=new Set([...interval(start[0],end[0]),...interval(rook[0],re[0])]);
   if([...route].some(f=>f+rank!==start&&f+rank!==rook&&this.get(f+rank)))continue;
   // King may pass through the original rook square. Keep the rook in place
   // except when the king occupies it; verify final attack after rook relocation.
   let safe=true;
   for(const f of interval(start[0],end[0])){
    const sq=f+rank,probe=new Chess(this.fen());probe.remove(start);
    if(sq===rook)probe.remove(rook);
    if(sq===end){probe.remove(rook);if(re!==sq)probe.put({type:'r',color:c},re)}
    if(!probe.put({type:'k',color:c},sq)||probe.isAttacked(sq,enemy)){safe=false;break}
   }
   if(safe)result.push({color:c,from:start,to:rook,piece:'k',flags:kingSide?'k':'q',san:kingSide?'O-O':'O-O-O',castle:true,kingTo:end,rookTo:re,before:this.fen()});
  }
  return result;
 }
 moves(opts={}){const normal=this.g.moves({...opts,verbose:true}),all=[...normal,...this.castleMoves(opts.square)];return opts.verbose?all:all.map(m=>m.san)}
 move(input){
  const choices=this.moves({verbose:true});
  const m=typeof input==='string'?choices.find(x=>x.san===input||x.from+x.to+(x.promotion||'')===input):choices.find(x=>x.from===input.from&&x.to===input.to&&x.promotion===input.promotion);
  if(!m)throw Error('Illegal move');
  const before=this.fen(),rights=JSON.parse(JSON.stringify(this.rights));
  const c=this.turn(),enemy=opposite(c);
  if(m.castle){
   const parts=before.split(' '),probe=new Chess(before);probe.remove(m.from);probe.remove(m.to);probe.put({type:'k',color:c},m.kingTo);probe.put({type:'r',color:c},m.rookTo);
   this.g=new Chess([probe.fen().split(' ')[0],enemy,'-','-',Number(parts[4])+1,Number(parts[5])+(c==='b'?1:0)].join(' '));
  }else this.g.move(m);
  if(m.piece==='k')this.rights[c]=[];
  else if(m.piece==='r')this.rights[c]=this.rights[c].filter(s=>s!==m.from);
  if(m.captured==='r')this.rights[enemy]=this.rights[enemy].filter(s=>s!==m.to);
  const played={...m,before,after:this.fen()};this.stack.push({played,before,rights});this.positions.push(this.positionKey());return played;
 }
 undo(){const s=this.stack.pop();if(!s)return null;this.g=new Chess(s.before);this.rights=s.rights;this.positions.pop();return s.played}
 history(opts={}){return this.stack.map(s=>opts.verbose?s.played:s.played.san)}
 isCheckmate(){return this.inCheck()&&!this.moves().length}
 isStalemate(){return !this.inCheck()&&!this.moves().length}
 isInsufficientMaterial(){return this.g.isInsufficientMaterial()}
 isThreefoldRepetition(){const key=this.positionKey();return this.positions.filter(x=>x===key).length>=3}
 isDrawByFiftyMoves(){return this.g.isDrawByFiftyMoves()}
 isGameOver(){return this.isCheckmate()||this.isStalemate()||this.isInsufficientMaterial()||this.isThreefoldRepetition()||this.isDrawByFiftyMoves()}
}
function restoreVariant(moves,variant='classic',seed=518,fen){
 if(variant==='classic'&&!fen)return restore(moves);
 const factory=()=>variant==='960'?new Chess960(seed):new Chess(fen);
 let game=factory();if(!Array.isArray(moves)||moves.length>4096)return game;
 try{for(const move of moves)game.move(move);return game;}catch{return factory();}
}
function* search960(game,level='normal',random=Math.random){
 if(game.isGameOver())return null;const moves=game.moves({verbose:true});if(!moves.length)return null;
 if(level==='easy'&&random()<.65)return moves[Math.floor(random()*moves.length)];
 // Work on a private copy, retaining repetition history and rights.
 const g=new Chess960(game.seed,game.initialFen,game.initialRights);for(const m of game.history())g.move(m);let best=-Infinity,choice=moves[0],deadline=time()+((OPPONENTS[level]||OPPONENTS.normal).ms||350);
 for(const m of moves){g.move(m);let value=g.isCheckmate()?100000:(m.captured?VALUES[m.captured]:0)+(m.castle?80:0)+(m.promotion?800:0)+(g.inCheck()?40:0);
  const center=7-Math.abs(3.5-files.indexOf(m.to[0]))-Math.abs(4.5-Number(m.to[1]));
  value+=(m.piece==='n'||m.piece==='p')?center*(level==='expert'?9:4):0;
  if(level!=='easy'&&value<100000){const replies=g.moves({verbose:true});const threat=Math.max(0,...replies.map(x=>x.captured?VALUES[x.captured]:0));
   value-=threat*(level==='normal'?.65:1);
   if(level==='expert'){
    // Consider immediate mating threats and the most dangerous captures;
    // keep mobile search bounded by inspecting at most 3 ordered replies.
    for(const reply of sortMoves(replies).slice(0,3)){g.move(reply);
     if(g.isCheckmate())value-=10000;
     else if(reply.captured)value+=Math.max(0,...g.moves({verbose:true}).filter(x=>x.to===reply.to&&x.captured).map(x=>VALUES[x.captured]))*.15;
     g.undo();
    }
   }
  }
  g.undo();if(value>best){best=value;choice=m}yield;if(time()>=deadline)break;
 }return choice;
}
function choose960(game,level,random){const gen=search960(game,level,random);let n;do{n=gen.next()}while(!n.done);return n.value}
const CHALLENGES=Object.freeze([
 {name:'Back-rank mate',es:'Mate de última fila',fen:'6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1'},
 {name:'Queen and king',es:'Dama y rey',fen:'7k/8/5KQ1/8/8/8/8/8 w - - 0 1'},
 {name:'Rook and king',es:'Torre y rey',fen:'7k/5K2/8/8/8/8/8/6R1 w - - 0 1'}
]);
function adaptiveLevel(wins,losses){const n=Math.max(0,Number(wins)||0)-Math.max(0,Number(losses)||0);return n>=5?'expert':n>=2?'tactical':n<0?'easy':'normal'}

const api={Chess,Chess960,backRank,restore,restoreVariant,status,chooseMove,chooseMoveAsync,OPPONENTS,CHALLENGES,adaptiveLevel};
if(typeof module==='object'&&module.exports)module.exports=api;else root.ArcadeChess=api;
})(typeof globalThis==='object'?globalThis:this);
