const test=require('node:test'),assert=require('node:assert/strict'),E=require('../app/src/main/assets/arcade/sudoku-variants/engine.js');
for(const [game,size,n,active] of [['mini',4,4,16],['mini',6,6,36],['killer',9,9,81],['giant',16,16,256],['samurai',9,9,369]]){
 test(game+' '+size+' generated solution is valid and unique',()=>{
   for(const seed of [17,42]){
     const g=E.generate(game,size,'medium',seed);assert.equal(g.L.n,n);assert.equal(g.L.active.length,active);
     assert.ok(g.L.units.every(u=>new Set(u.map(i=>g.solution[i])).size===n&&u.every(i=>g.solution[i]>=1&&g.solution[i]<=n)));
     assert.ok(g.L.active.some(i=>!g.puzzle[i]));assert.ok(g.L.active.every(i=>!g.puzzle[i]||g.puzzle[i]===g.solution[i]));
     let result=E.solver(g.L,g.cages,g.puzzle,2,100000);assert.equal(result.aborted,false);assert.equal(result.count,1);assert.deepEqual(result.solution,g.solution);
     if(game==='killer'){assert.equal(new Set(g.cages.flatMap(c=>c.cells)).size,81);assert.equal(g.cages.flatMap(c=>c.cells).length,81);for(const c of g.cages){assert.equal(c.sum,c.cells.reduce((s,i)=>s+g.solution[i],0));assert.equal(new Set(c.cells.map(i=>g.solution[i])).size,c.cells.length)}}
   }
 });
}
test('samurai shared overlap belongs to two Sudoku boards and enforces both',()=>{
 const g=E.generate('samurai',9,'easy',43),i=6*21+6;assert.equal(g.L.boardCells.filter(c=>c.includes(i)).length,2);assert.equal(g.L.membership[i].length,6);
 let values=g.solution.slice();values[i]=0;assert.deepEqual(E.options(g,values,i),[g.solution[i]]);
});
test('daily seed deterministic and invalid duplicate rejected',()=>{
 const g=E.generate('mini',6,'hard',411);assert.deepEqual(E.generate('mini',6,'hard',411),g);
 let b=g.solution.slice();b[0]=b[1];assert.equal(E.solver(g.L,[],b).count,0);
});
