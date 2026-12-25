const test=require('node:test'),a=require('node:assert/strict');
const P=require('../app/src/main/assets/arcade/pinball/pinball-engine.js');
const C=require('../app/src/main/assets/arcade/cards/card-engine.js');
test('pinball checkpoints recover paused, preserve star progress through drain, reject corrupt saves',()=>{
 const s=P.newGame(0,'castle');P.launch(s);s.pressed[1]=true;
 s.lit[0]=true;s.combo=1;P.drain(s);P.launch(s);P.advance(s,.05);
 const c=P.checkpoint(s),r=P.recover(700,'castle',c);
 a.equal(r.phase,'paused');a.equal(r.combo,1);a.deepEqual(r.ball,s.ball);
 a.deepEqual(r.pressed,[false,false]);P.pause(r);a.equal(r.phase,'playing');
 c.ball.x=Infinity;a.equal(P.recover(0,'castle',c).phase,'ready');
 a.equal(P.checkpoint(P.newGame()),null);
});
test('pinball successive bumper hits multiply, draining resets multiplier',()=>{
 const s=P.newGame();P.launch(s);
 for(const x of [102,238]){Object.assign(s.ball,{x,y:96,vx:0,vy:300});P.advance(s,.05)}
 a.equal(s.chain,2);a.equal(s.score,300);P.drain(s);a.equal(s.chain,0);
});
test('poker personalities use only public cards and acting hand',()=>{
 const s=C.startHE();
 s.hole[0]=[{rank:2,suit:'C'},{rank:3,suit:'S'}];
 a.equal(C.botHE(s,()=>.05,'bold'),'raise');
 a.equal(C.botHE(s,()=>.05,'careful'),'fold');
 s.hole[1]=[];s.deck=[];a.equal(C.botHE(s,()=>.05,'bold'),'raise');
});
test('blackjack suggestions ignore hole card, respect available stake',()=>{
 const s=C.startBJ(40,20,[7,8,10,8].map(rank=>({rank,suit:'S'})));
 a.equal(C.hintBJ(s),'split');s.balance=0;s.dealer[1]=null;a.equal(C.hintBJ(s),'hit');
});
test('custom local poker raise limits reset on the flop',()=>{
 const s=C.startHE();s.raiseCap=1;C.actHE(s,'raise');a.deepEqual(C.legalHE(s),['fold','call']);
 C.actHE(s,'call');a.equal(s.street,1);a.ok(C.legalHE(s).includes('bet'));
});
