'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../app/src/main/assets/academy.js');
const E=require('../app/src/main/assets/engine.js');
const indices=Array.from({length:81},(_,i)=>i),digits=[1,2,3,4,5,6,7,8,9];
const sees=(i,j)=>i!==j&&(Math.floor(i/9)===Math.floor(j/9)||i%9===j%9||(Math.floor(i/27)===Math.floor(j/27)&&Math.floor((i%9)/3)===Math.floor((j%9)/3)));
const bit=v=>1<<(v-1);
const scanCandidates=(board,i)=>board[i]?[]:digits.filter(v=>!indices.some(j=>board[j]===v&&sees(i,j)));
const legal=b=>Array.isArray(b)&&b.length===81&&indices.every(i=>Number.isInteger(b[i])&&b[i]>=0&&b[i]<=9&&(!b[i]||!indices.some(j=>sees(i,j)&&b[i]===b[j])));
// Independent exact oracle, direct peer scans and reverse-order MRV, not the game engine.
function oracle(input){
 assert.ok(legal(input));
 const a=input.slice();let solution=null,count=0;
 function rec(){
  let pick=-1,choices=null;
  for(let i=80;i>=0;i--)if(!a[i]){const c=scanCandidates(a,i);if(!c.length)return;if(!choices||c.length<choices.length){pick=i;choices=c;if(c.length===1)break;}}
  if(pick<0){count++;if(!solution)solution=a.slice();return}
  for(const v of choices){a[pick]=v;rec();a[pick]=0;if(count>=2)return}
 }
 rec();return {count,solution};
}
const ids=['naked-single','hidden-single','pointing','claiming','naked-pair','hidden-pair','naked-triple','hidden-triple','x-wing','swordfish','xy-wing','xyz-wing','color-trap','color-wrap','xy-chain','long-xy-chain'];
test('Academy exposes exactly sixteen implemented Classic techniques with EN/ES lessons',()=>{
 assert.deepEqual(A.list().map(x=>x.id),ids);
 for(const lang of ['en','es'])for(const entry of A.list(lang)){
   assert.ok(entry.title&&entry.summary.length>80);assert.ok(E.levels.includes(entry.level));
   const lesson=A.lesson(entry.id,lang);assert.equal(lesson.id,entry.id);assert.equal(lesson.options.length,4);
   assert.ok(lesson.question);assert.equal(lesson.answerCount,1);assert.ok(lesson.markers.length);
   assert.equal(new Set(lesson.options.map(o=>o.id)).size,4);
 }
 for(const unsupported of ['unique-rectangles','unique-rectangle','aic','generalized-aic','unknown','constructor','__proto__']){assert.equal(A.lesson(unsupported),null);assert.equal(A.check(unsupported,'0:1'),null);assert.equal(A.fixture(unsupported),null)}
});
for(const id of ids)test(id+': exact original proof replay, independent unique solution, and four mathematically checked choices',()=>{
 const f=A.fixture(id),lesson=A.lesson(id,'en'),es=A.lesson(id,'es');
 const exact=oracle(f.puzzle),now=oracle(f.board);
 assert.equal(exact.count,1);assert.equal(now.count,1);assert.deepEqual(now.solution,exact.solution);
 const solution=exact.solution;assert.equal(f.step.technique,id);
 assert.ok(f.puzzle.every((v,i)=>!v||f.board[i]===v));assert.ok(f.board.every((v,i)=>!v||v===solution[i]));
 assert.ok(legal(f.board));assert.deepEqual(lesson.board,f.board);
 // Independently reconstruct board and candidate sets at the exact origin trace step.
 const trace=E.analyze(f.puzzle,true);
 assert.ok(trace.solved);assert.equal(trace.steps[f.stepNo].technique,id);
 const board=f.puzzle.slice(),notes=indices.map(i=>scanCandidates(board,i).reduce((m,v)=>m|bit(v),0));let depth=0;
 for(const s of trace.steps.slice(0,f.stepNo)){
  if(s.kind==='place'){assert.equal(s.value,solution[s.index]);assert.ok(notes[s.index]&bit(s.value));board[s.index]=s.value;notes[s.index]=0;for(const i of indices)if(sees(i,s.index))notes[i]&=~bit(s.value);depth=0;}
  else{for(const e of s.eliminations)for(const v of e.values){assert.notEqual(v,solution[e.index]);assert.ok(notes[e.index]&bit(v));notes[e.index]&=~bit(v)}depth++;}
 }
 assert.deepEqual(board,f.board);assert.deepEqual(notes,lesson.notes);assert.equal(depth,f.depth);
 assert.deepEqual(E.hint(f.board,f.depth),f.step);assert.deepEqual(trace.steps[f.stepNo],f.step);
 assert.ok(indices.every(i=>board[i]===0?!!(notes[i]&bit(solution[i])):notes[i]===0));
 if(f.step.kind==='place')assert.equal(f.step.value,solution[f.step.index]);
 else for(const e of f.step.eliminations)for(const v of e.values){assert.notEqual(v,solution[e.index]);assert.ok(notes[e.index]&bit(v));}
 let correct=0;
 for(const opt of lesson.options){
  assert.equal(f.board[opt.index],0);assert.ok(notes[opt.index]&bit(opt.value));
  assert.match(opt.label,/Row [1-9], column [1-9]/);
  assert.match(es.options.find(x=>x.id===opt.id).label,/Fila [1-9], columna [1-9]/);
  const expected=lesson.kind==='place'?solution[opt.index]===opt.value:solution[opt.index]!==opt.value;
  const answer=A.check(id,opt.id,'en'),spanish=A.check(id,opt.id,'es');
  assert.equal(answer.correct,expected);assert.equal(spanish.correct,expected);
  if(answer.correct){correct++;assert.equal(opt.index,f.step.index);assert.equal(opt.value,f.step.value);assert.match(answer.message,/Correct/);assert.match(spanish.message,/Correcto/);assert.notEqual(answer.explanation,lesson.explanation);}
  else {assert.match(answer.message,/Try again/);assert.match(spanish.message,/Inténtalo de nuevo/);assert.equal(answer.explanation,lesson.explanation);}
 }
 assert.equal(correct,1);assert.equal(A.check(id,'invalid').correct,false);
 assert.deepEqual(A.lesson(id,'en'),lesson,'retry leaves fixture unchanged');
});
test('Defensive copying: mutating displayed boards, proof, options, markers or lists cannot alter next attempt',()=>{
 const id='long-xy-chain';const original=A.lesson(id);const altered=A.lesson(id);
 altered.board.fill(9);altered.notes.fill(0);altered.markers.length=0;altered.options[0].id='corrupt';altered.proof.path.length=0;
 const f=A.fixture(id);f.board.fill(9);f.step.cells.length=0;A.list()[0].id='corrupt';
 assert.deepEqual(A.lesson(id),original);assert.equal(A.list()[0].id,'naked-single');
 assert.equal(A.check(id,'corrupt').correct,false);
});
