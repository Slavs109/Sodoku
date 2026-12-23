const test=require('node:test'),assert=require('node:assert/strict');
const {Chess,restore,chooseMove,chooseMoveAsync,OPPONENTS}=require('../app/src/main/assets/chess/logic.js');
test('four distinct bounded opponents return legal moves for either color without mutating history',()=>{
  assert.deepEqual(Object.keys(OPPONENTS),['easy','normal','tactical','expert']);
  const g=restore(['e4','e5','Nf3','Nc6']);
  const start=g.fen(),history=g.history();
  for(const level of Object.keys(OPPONENTS)){
    const m=chooseMove(g,level,()=>.9);
    assert.ok(g.moves().includes(m.san));
    assert.equal(g.fen(),start);assert.deepEqual(g.history(),history);
  }
  g.move('Bb5');const black=g.fen();
  for(const level of ['normal','tactical','expert']){
    const m=chooseMove(g,level);assert.equal(m.color,'b');assert.ok(g.moves().includes(m.san));assert.equal(g.fen(),black);
  }
});
test('stronger profiles select checkmate and free tactical captures',()=>{
  for(const level of ['normal','tactical','expert']){
    const g=restore(['f3','e5','g4']);g.move(chooseMove(g,level));assert.ok(g.isCheckmate());
    const tactical=new Chess('4k3/8/8/8/3q4/8/3R4/4K3 w - - 0 1');
    assert.equal(chooseMove(tactical,level).san,'Rxd4');
  }
});
test('terminal positions yield no opponent move including repetition and fifty-move rule',()=>{
  const games=[restore(['f3','e5','g4','Qh4#']),restore(['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8']),new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1'),new Chess('7k/8/8/8/8/8/8/K6R w - - 100 51')];
  for(const g of games)assert.equal(chooseMove(g,'expert'),null);
});
test('asynchronous search yields, preserves live position, and honors cancellation',async()=>{
  const g=restore(['e4','e5','Nf3','Nc6']);const before=g.fen(),history=g.history();
  let yielded=false;setTimeout(()=>{yielded=true},0);
  const m=await chooseMoveAsync(g,'expert');assert.ok(yielded);assert.ok(g.moves().includes(m.san));assert.equal(g.fen(),before);assert.deepEqual(g.history(),history);
  const cancel=new AbortController();
  const pending=chooseMoveAsync(g,'expert',{signal:cancel.signal});cancel.abort();
  assert.equal(await pending,null);assert.equal(g.fen(),before);assert.deepEqual(g.history(),history);
});
