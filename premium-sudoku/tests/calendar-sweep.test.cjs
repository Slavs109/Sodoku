'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../app/src/main/assets/challenges.js'),E=require('../app/src/main/assets/engine.js');
// Independent ordinary row/column/box scan, reverse-CELL MRV search, no shared masks or solver.
function independentlyUnique(input){
 const a=input.slice();let count=0;
 function rec(){
  let selected=-1,choices;
  for(let i=80;i>=0;i--)if(!a[i]){
   const r=Math.floor(i/9),c=i%9,br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3,seen=new Set();
   for(let k=0;k<9;k++){seen.add(a[9*r+k]);seen.add(a[9*k+c]);seen.add(a[9*(br+Math.floor(k/3))+bc+k%3]);}
   const p=[1,2,3,4,5,6,7,8,9].filter(v=>!seen.has(v));
   if(!p.length)return;
   if(!choices||p.length<choices.length){selected=i;choices=p;if(p.length===1)break;}
  }
  if(selected<0){count++;return;}
  for(const v of choices){a[selected]=v;rec();a[selected]=0;if(count>=2)return;}
 }
 rec();return count===1;
}
test('365 UTC days and all intersecting weekly periods generate 418 distinct uniquely solvable strategy-rated Classic puzzles',()=>{
 const input=Date.parse('2026-01-01T00:00:00Z'),keys=new Set(),boards=new Set();
 for(let i=0;i<365;i++){
  const date=new Date(input+i*86400000);
  for(const kind of ['daily','weekly']){
   const d=C.current(kind,date);if(keys.has(d.id))continue;keys.add(d.id);
   const a=C.puzzle(d),b=C.puzzle(d);assert.deepEqual(a,b);
   const rating=E.analyze(a.puzzle);assert.ok(rating.solved);assert.equal(rating.difficulty,d.difficulty);
   assert.ok(E.validBoard(a.puzzle));assert.ok(E.isComplete(a.solution));
   assert.ok(a.puzzle.every((v,j)=>!v||v===a.solution[j]));
   assert.ok(independentlyUnique(a.puzzle),d.id);
   assert.ok(C.matches({...a,mode:kind,challengeKey:d.key}),d.id);
   boards.add(a.puzzle.join(''));
  }
 }
 assert.equal(keys.size,418);assert.equal(boards.size,418);
 console.log('Independent calendar sweep: 365 daily + 53 weekly = 418 distinct uniquely solvable boards.');
});
