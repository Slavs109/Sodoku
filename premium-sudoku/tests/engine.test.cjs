'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../app/src/main/assets/engine.js');
const I=Array.from({length:81},(_,i)=>i);
function validIndependent(a,complete=false){
 if(!Array.isArray(a)||a.length!==81||I.some(i=>!Number.isInteger(a[i])||a[i]<0||a[i]>9||complete&&a[i]===0))return false;
 for(let k=0;k<9;k++){
  for(const u of [Array.from({length:9},(_,j)=>9*k+j),Array.from({length:9},(_,j)=>9*j+k),Array.from({length:9},(_,j)=>(Math.floor(k/3)*3+Math.floor(j/3))*9+3*(k%3)+j%3)]){
   const nums=u.map(i=>a[i]).filter(Boolean);if(new Set(nums).size!==nums.length)return false;
  }
 }return true;
}
// Different exact solver implementation: direct row/col/box set scans, MRV
// tie-break from reverse cell order. No shared engine code, masks or units.
function independentOracle(input,limit=2){
 if(!validIndependent(input))return 0;
 const a=input.slice();let result=0;
 function rec(){
   let index=-1,choices;
   for(let i=80;i>=0;i--)if(!a[i]){
     const r=Math.floor(i/9),c=i%9,br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3,seen=new Set();
     for(let k=0;k<9;k++){seen.add(a[9*r+k]);seen.add(a[9*k+c]);seen.add(a[9*(br+Math.floor(k/3))+bc+k%3]);}
     const p=[1,2,3,4,5,6,7,8,9].filter(v=>!seen.has(v));if(!p.length)return;
     if(!choices||p.length<choices.length){index=i;choices=p;if(p.length===1)break}
   }
   if(index<0){result++;return}
   for(const v of choices){a[index]=v;rec();a[index]=0;if(result>=limit)return;}
 }
 rec();return result;
}
const seeds=[0,1,2,3,4,5,7,17,42,99,123,255,999,10000,20261229,0xffffffff];
for(const level of E.levels){
 test(level+': deterministic generation, strategy classification, independent exact uniqueness and truthful deductions across '+seeds.length+' seeds',()=>{
   const seen=new Set();
   for(const seed of seeds){
     const g=E.generate(level,seed);assert.equal(g.difficulty,level);
     assert.equal(g.seed,seed>>>0);assert.ok(validIndependent(g.solution,true));assert.ok(validIndependent(g.puzzle));
     assert.ok(g.puzzle.some(v=>!v));assert.ok(g.puzzle.every((v,i)=>v===0||v===g.solution[i]));
     assert.equal(independentOracle(g.puzzle),1);
     const proof=E.countSolutions(g.puzzle,2);assert.equal(proof.aborted,false);assert.equal(proof.count,1);assert.deepEqual(proof.solution,g.solution);
     const rating=E.analyze(g.puzzle,true);assert.equal(rating.solved,true);assert.equal(rating.difficulty,level);assert.deepEqual(rating.solution,g.solution);
     // Every deduction has the expected known unique-solution relation, valid cells and bilingual rationale.
     for(const step of rating.steps){
       assert.ok(step.rationale.en.length>10&&step.rationale.es.length>10);assert.ok(step.cells.every(i=>Number.isInteger(i)&&i>=0&&i<81));
       if(step.kind==='place')assert.equal(step.value,g.solution[step.index],step.technique+' placement correctness');
       else for(const e of step.eliminations)for(const v of e.values)assert.notEqual(v,g.solution[e.index],step.technique+' elimination correctness');
     }
     const h=E.hint(g.puzzle);assert.ok(h);assert.deepEqual(h,rating.steps[0]);assert.deepEqual(g,E.generate(level,seed));
     seen.add(g.puzzle.join(''));
   }
   assert.equal(seen.size,seeds.length,'different seeds produce different puzzles in fixture');
 });
}
test('strict full-grid and malformed-input validation; no false uniqueness',()=>{
 const g=E.generate('beginner',8);
 assert.equal(E.validBoard(g.solution),true);assert.equal(E.isComplete(g.solution),true);assert.equal(E.hint(g.solution),null);
 const invalid=g.solution.slice();invalid[0]=invalid[1];
 for(const b of [invalid,g.puzzle.slice(0,80),[...g.puzzle,0],Array(81),g.puzzle.map((v,i)=>i===0?10:v),g.puzzle.map((v,i)=>i===0?'1':v),g.puzzle.map((v,i)=>i===0?NaN:v),g.puzzle.map((v,i)=>i===0?-1:v),null,{},'0'.repeat(81)]){
  assert.equal(E.validBoard(b),false);assert.equal(E.isComplete(b),false);assert.equal(E.countSolutions(b).count,0);assert.equal(E.hint(b),null);
  assert.equal(E.analyze(b).solved,false);assert.deepEqual(E.candidates(b,0),[]);
 }
});
test('contradiction despite no duplicate givens; multiple solutions; explicit budget abort',()=>{
 const dead=Array(81).fill(0);for(let i=0;i<8;i++)dead[i]=i+1;dead[17]=9;
 assert.ok(E.validBoard(dead));assert.equal(independentOracle(dead),0);assert.equal(E.countSolutions(dead).count,0);assert.deepEqual(E.candidates(dead,8),[]);assert.equal(E.hint(dead),null);
 const empty=Array(81).fill(0);const p=E.countSolutions(empty);assert.equal(p.count,2);assert.equal(p.aborted,false);
 const aborted=E.countSolutions(empty,2,1);assert.equal(aborted.aborted,true);assert.equal(aborted.count,0);
 assert.throws(()=>E.countSolutions(empty,0));assert.throws(()=>E.generate('master',7),/Unsupported/);
 assert.deepEqual(E.candidates(empty,0),[1,2,3,4,5,6,7,8,9]);
 assert.deepEqual(E.candidates(empty,-1),[]);assert.deepEqual(E.candidates(empty,1.5),[]);
 assert.deepEqual(empty,Array(81).fill(0),'solver and hint do not mutate input');
});
test('naked single rationale proves candidate; user-invalid board never exposes stored solution',()=>{
 const g=E.generate('beginner',31);const solved=g.solution.slice(),i=40;solved[i]=0;
 assert.deepEqual(E.candidates(solved,i),[g.solution[i]]);const h=E.hint(solved);
 assert.equal(h.kind,'place');assert.equal(h.technique,'naked-single');assert.equal(h.index,i);assert.equal(h.value,g.solution[i]);assert.match(h.rationale.en,/only one legal candidate/);
 solved[0]=solved[1];assert.equal(E.hint(solved),null);
});
test('seed string hashing is deterministic and explicit analysis rating differs by technique',()=>{
 const a=E.generate('medium','daily-2026-12-29');const b=E.generate('medium','daily-2026-12-29');assert.deepEqual(a,b);assert.equal(a.seed,E.hash('daily-2026-12-29'));
 assert.ok(['pointing','claiming','naked-pair','hidden-pair'].includes(a.analysis.maxTechnique));
 assert.notEqual(a.analysis.difficulty,'easy');
});
