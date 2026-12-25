const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/chess/logic.js'),P=require('../app/src/main/assets/arcade/pinball/pinball-engine.js');
test('all 960 start positions unique with opposite bishops and king between rooks',()=>{
 const ranks=Array.from({length:960},(_,i)=>C.backRank(i));assert.equal(new Set(ranks).size,960);assert.equal(ranks[518],'rnbqkbnr');
 for(const r of ranks){assert.equal([...r].filter(x=>x==='b').length,2);assert.notEqual(r.indexOf('b')%2,r.lastIndexOf('b')%2);assert(r.indexOf('r')<r.indexOf('k')&&r.indexOf('k')<r.lastIndexOf('r'))}
});
test('960 castling uses king-to-rook even if king already on destination or king/rook swap',()=>{
 for(const [fen,rights,from,to] of [['4k3/8/8/8/8/8/8/R5KR w - - 0 1',{w:['a1','h1'],b:[]},'g1','h1'],['4k3/8/8/8/8/8/8/R4KR1 w - - 0 1',{w:['a1','g1'],b:[]},'f1','g1'],['4k3/8/8/8/8/8/8/1R1K3R w - - 0 1',{w:['b1','h1'],b:[]},'d1','h1']]){
  const g=new C.Chess960(518,fen,rights);const m=g.moves({square:from,verbose:true}).find(x=>x.to===to);assert(m?.castle);g.move(m);assert.equal(g.get('g1').type,'k');assert.equal(g.get('f1').type,'r');assert.deepEqual(g.rights.w,[]);g.undo();assert.equal(g.fen(),fen);assert.deepEqual(g.rights,rights);
 }
 const g=new C.Chess960(518,'4k3/8/8/8/8/8/8/1R1K3R w - - 0 1',{w:['b1','h1'],b:[]});g.move('O-O-O');assert.equal(g.get('c1').type,'k');assert.equal(g.get('d1').type,'r');
});
test('960 castle rejection for path attack, final rook uncovering attack, and blocker',()=>{
 for(const fen of ['4kr2/8/8/8/8/8/8/R3K2R w - - 0 1','r3k3/8/8/8/8/8/8/rRK4R w - - 0 1','4k3/8/8/8/8/8/8/R3KB1R w - - 0 1']){
 const g=new C.Chess960(518,fen,fen.includes('rRK')?{w:['b1','h1'],b:[]}:{w:['a1','h1'],b:[]});
 assert(!g.moves({verbose:true}).some(m=>m.castle&&m.san===(fen.includes('rRK')?'O-O-O':'O-O')));
 }
});
test('960 move history restores regular moves and legal AI does not mutate',()=>{
 const g=new C.Chess960(0);const move=g.moves({verbose:true})[0];g.move(move);const h=C.restoreVariant(g.history(),'960',0);assert.equal(g.fen(),h.fen());const m=C.chooseMove(g,'normal',()=>.9);assert(g.moves().includes(m.san));assert.equal(g.fen(),h.fen());
});
test('all challenge positions have a mate in one; adaptive skill reflects accumulated outcomes',()=>{
 for(const c of C.CHALLENGES){const g=new C.Chess(c.fen);assert(g.moves().some(m=>m.endsWith('#')))}
 assert.equal(C.adaptiveLevel(0,2),'easy');assert.equal(C.adaptiveLevel(2,0),'tactical');assert.equal(C.adaptiveLevel(5,0),'expert')
});
test('ten pinball tables unlock by best score, have unique layout and gravity, retain original table',()=>{
 assert.equal(P.TABLES.length,10);assert.deepEqual(P.unlocks(0),['starfall']);assert.equal(P.unlocks(3800).length,10);assert.equal(new Set(P.TABLES.map(t=>JSON.stringify(t.bumpers))).size,10);assert.deepEqual(P.TABLES[0].bumpers,P.BUMPERS);
 for(const t of P.TABLES){const s=P.newGame(0,t.id);assert.equal(s.table.id,t.id);assert(P.launch(s));for(let i=0;i<120;i++)P.advance(s,1/60);assert(Number.isFinite(s.ball.x));assert(Number.isFinite(s.ball.y));assert(s.best>=s.score);}
});
