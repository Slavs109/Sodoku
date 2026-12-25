const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('app/src/main/assets/index.html','utf8');
const between=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
const helper=between('function hash','const rowOf');
const generator=between('function shuffle','/* ---------- save / restore');
const api=Function('let rand=Math.random,difficulty,solution,puzzle;'+helper+generator+';return {generate:(level,seed)=>{generate(level,seeded(seed));return {solution,puzzle}},countSolutions,solve,hash};')();
const target={easy:38,medium:47,hard:53,expert:56,master:58};
function valid(a){
  const units=[];
  for(let i=0;i<9;i++){
    units.push(Array.from({length:9},(_,k)=>a[i*9+k]),Array.from({length:9},(_,k)=>a[k*9+i]),Array.from({length:9},(_,k)=>a[((i/3|0)*3+(k/3|0))*9+(i%3*3)+k%3]));
  }
  return units.every(x=>x.slice().sort().join('')==='123456789');
}
for(const level of Object.keys(target)){
  test(level+' puzzles are valid and uniquely solvable',()=>{
    for(let seed of [7,42,123,20261223]){
      const {solution,puzzle}=api.generate(level,seed);
      assert.equal(solution.length,81);
      assert.ok(valid(solution));
      assert.ok(puzzle.every((v,i)=>v===0||v===solution[i]));
      assert.equal(api.countSolutions(puzzle.slice()),1);
      const blank=puzzle.filter(v=>!v).length;
      assert.ok(blank>=target[level]-7&&blank<=target[level]);
      const solved=puzzle.slice();
      assert.ok(api.solve(solved));
      assert.deepEqual(solved,solution);
    }
  });
}
test('daily seed regenerates exact puzzle',()=>{
  const seed=api.hash('sudoku-daily-2026-12-23');
  assert.deepEqual(api.generate('easy',seed),api.generate('easy',seed));
});
test('invalid inputs and givens cannot be altered; wrong number and notes are handled',()=>{
  const result=Function(`
    let solution=Array(81).fill(1), puzzle=Array(81).fill(0), values=puzzle.slice(), pencils=Array.from({length:81},()=>new Set), selected=0, paused=false,done=false,notesMode=false,mistakes=0,hints=3,history=[],settings={autoclear:true,limit:true},cells=Array(81).fill({}),message=()=>{},buzz=()=>{},draw=()=>{},animate=()=>{},celebrateUnits=()=>{},checkWin=()=>{},peers=()=>[];
    ${between('function snapshot','function celebrateUnits')}
    ${between('function enter','function autoNotes')}
    puzzle[0]=1;values[0]=1;enter(2);const preserved=values[0];
    selected=1;enter(10);const refused=values[1];enter(2);const wrong=[values[1],mistakes];enter(1);const correct=values[1];
    selected=2;notesMode=true;enter(3);const noted=pencils[2].has(3);enter(3);
    return {preserved,refused,wrong,correct,noted,toggled:!pencils[2].has(3)};
  `)();
  assert.deepEqual(result,{preserved:1,refused:0,wrong:[2,1],correct:1,noted:true,toggled:true});
});
test('classic save roundtrip and malformed saves are handled',()=>{
  const result=Function(`
    const LEVELS=['easy','medium','hard','expert','master'], db={}, save=(k,v)=>db[k]=JSON.parse(JSON.stringify(v)), $=()=>({}),closeOverlays=()=>{},showPause=()=>{},message=()=>{},draw=()=>{},intro=()=>{};
    let solution=Array(81).fill(1),puzzle=Array(81).fill(0),values=puzzle.slice(),pencils=Array.from({length:81},()=>new Set),selected=2,mistakes=1,hints=2,seconds=73,notesMode=true,done=false,won=false,paused=true,difficulty='hard',gameMode='classic',dailyDate='',history=[],challengeSeed=null;
    values[1]=1;pencils[2].add(3);
    ${between('function store','/* ---------- stats')}
    store();const saved=JSON.parse(JSON.stringify(db['sudoku-save']));values=[];pencils=[];mistakes=0;
    const ok=applyState(saved), roundtrip=[values[1],pencils[2].has(3),mistakes,hints,seconds,paused,difficulty];
    const bad=applyState({...saved,values:[]});
    const sanitized=applyState({...saved,pencils:[],selected:999});challengeSeed=42;values[2]=7;store();const separate=db['sudoku-challenge-42'].values[2]===7&&db['sudoku-save'].values[2]===0;
    return {ok,roundtrip,bad,sanitized,selected,separate};
  `)();
  assert.deepEqual(result,{ok:true,roundtrip:[1,true,1,2,73,true,'hard'],bad:false,sanitized:true,selected:-1,separate:true});
});
