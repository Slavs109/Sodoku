'use strict';
const fs=require('node:fs'), E=require('../app/src/main/assets/engine.js');
const start=Number(process.argv[2]||0), count=Number(process.argv[3]||200);
function shuffled(a,rng){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const counts={},results=[],t0=Date.now();
for(let seed=start;seed<start+count;seed++){
 const rng=E.seeded(seed);
 const solution=E.countSolutions(Array(81).fill(0),1,300000,rng).solution;
 let puzzle=solution.slice(),removed=0;
 const ratings=new Set();
 for(const i of shuffled([...Array(81).keys()],rng)){
  const before=puzzle[i];puzzle[i]=0;
  const exact=E.countSolutions(puzzle,2,90000);
  if(exact.aborted||exact.count!==1){puzzle[i]=before;continue}
  removed++;
  if(removed<48)continue;
  const a=E.analyze(puzzle);
  if(a.solved&&['expert','master','grandmaster'].includes(a.difficulty)&&!ratings.has(a.difficulty)){
   ratings.add(a.difficulty);counts[a.difficulty]=(counts[a.difficulty]||0)+1;
   const record={seed,puzzle:puzzle.join(''),solution:solution.join(''),rating:a.difficulty,techniques:a.techniques,removed};
   results.push(record);console.log(JSON.stringify(record));
  }
 }
 if((seed-start+1)%50===0)console.error('seed',seed,counts,'elapsed',Date.now()-t0);
}
console.error('FINAL',counts,'elapsed',Date.now()-t0);
fs.writeFileSync('advanced-corpus-'+start+'.json',JSON.stringify(results,null,2));
