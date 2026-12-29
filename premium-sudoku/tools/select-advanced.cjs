'use strict';
const fs=require('node:fs'),E=require('../app/src/main/assets/engine.js');
const records=fs.readdirSync('.').filter(x=>/^advanced-corpus-\d+\.json$/.test(x)).sort().flatMap(f=>JSON.parse(fs.readFileSync(f,'utf8')));
function occupiedSignature(p){
 const a=[...p].map(x=>x!=='0'?1:0),group=xs=>[0,1,2].map(i=>xs.slice(3*i,3*i+3).sort((a,b)=>a-b).join('')).sort().join(',');
 const rows=[...Array(9).keys()].map(r=>a.slice(9*r,9*r+9).reduce((s,x)=>s+x,0));
 const cols=[...Array(9).keys()].map(c=>a.filter((x,i)=>i%9===c).reduce((s,x)=>s+x,0));
 const boxes=[...Array(9).keys()].map(b=>a.filter((x,i)=>Math.floor(i/27)*3+Math.floor(i%9/3)===b).reduce((s,x)=>s+x,0));
 const boxColumns=[...Array(9).keys()].map(i=>boxes[(i%3)*3+Math.floor(i/3)]);
 const normal=[group(rows),group(cols),group(boxes),group(boxColumns)].join('/');
 const transposed=[group(cols),group(rows),group(boxColumns),group(boxes)].join('/');
 return [normal,transposed].sort()[0];
}
const bank={},metrics={sourceSeeds:18200,totalCandidateRecords:records.length,ratings:{}};
for(const level of ['expert','master','grandmaster']){
 const all=records.filter(r=>r.rating===level).sort((a,b)=>a.seed-b.seed);
 const chosen=[],distinct=new Set(),rank=['expert','master','grandmaster'].indexOf(level)+4;
 for(const r of all){
  const key=occupiedSignature(r.puzzle);if(distinct.has(key))continue;
  const p=[...r.puzzle].map(Number),a=E.analyze(p),exact=E.countSolutions(p,2);
  if(!a.solved||a.difficulty!==level||E.analyze(p,false,rank-1).solved||exact.count!==1||exact.aborted||exact.solution.join('')!==r.solution)continue;
  distinct.add(key);chosen.push([r.seed,r.puzzle,r.solution]);
  if(chosen.length===128)break;
 }
 if(chosen.length!==128)throw new Error('Insufficient verified distinct patterns '+level+' '+chosen.length);
 bank[level]=chosen;
 metrics.ratings[level]={discovered:all.length,selected:chosen.length,distinctInvariantPatterns:distinct.size,seedRange:[chosen[0][0],chosen.at(-1)[0]]};
}
fs.writeFileSync('app/src/main/assets/advanced-bank.js',
 '/* Original seeded studio corpus. 128 independently distinguishable clue patterns per tier. Generated via tools/mine-advanced.cjs and tools/select-advanced.cjs. No external puzzles. */\n'+
 '(function(root,factory){const data=factory();if(typeof module==="object"&&module.exports)module.exports=data;else root.AdvancedBank=data;})'+
 '(typeof globalThis!=="undefined"?globalThis:this,function(){return Object.freeze('+JSON.stringify(bank)+');});\n');
fs.writeFileSync('advanced-corpus-metrics.json',JSON.stringify(metrics,null,2));
console.log(JSON.stringify(metrics,null,2));
