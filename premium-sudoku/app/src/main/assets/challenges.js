/* Original local period/challenge rules. UTC prevents locale/DST divergence.
 * No external clock, anti-cheat or online tournament claim. */
(function(root,factory){if(typeof module==='object')module.exports=factory(require('./engine.js'));else root.RoyalChallenges=factory(root.Engine)})(globalThis,E=>{
'use strict';
const KINDS=Object.freeze(['daily','weekly']);
const MODES=Object.freeze(['timed','relaxation','hardcore',...KINDS]);
const LIMITS=Object.freeze({beginner:300,easy:420,medium:600,hard:900,expert:1200,master:1500,grandmaster:1800});
const validDay=s=>typeof s==='string'&&/^20[0-9]{2}-[0-9]{2}-[0-9]{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
function day(now=Date.now()){
 const d=new Date(now);if(!Number.isFinite(d.getTime()))return null;
 const key=d.toISOString().slice(0,10);return validDay(key)?key:null;
}
function week(dayKey){
 if(!validDay(dayKey))return null;const d=new Date(dayKey+'T00:00:00Z');
 d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return day(d);
}
function describe(kind,key){
 if(!KINDS.includes(kind)||!validDay(key)||(kind==='weekly'&&week(key)!==key))return null;
 return {kind,key,id:kind+':'+key,difficulty:kind==='daily'?'medium':'hard',seed:E.hash('ROYAL-STUDY:PERIOD:1:'+kind+':'+key)};
}
function current(kind,now=Date.now()){
 const today=day(now);return today&&describe(kind,kind==='weekly'?week(today):today);
}
const generated=new Map();
function puzzle(descriptor){
 const d=describe(descriptor?.kind,descriptor?.key);if(!d)return null;
 if(!generated.has(d.id)){
  const g=E.generate(d.difficulty,d.seed);
  if(generated.size>=32)generated.delete(generated.keys().next().value);
  generated.set(d.id,{puzzle:g.puzzle.slice(),solution:g.solution.slice(),difficulty:g.difficulty,seed:g.seed});
 }
 const g=generated.get(d.id);return {...g,puzzle:g.puzzle.slice(),solution:g.solution.slice()};
}
function matches(game){
 const d=describe(game?.mode,game?.challengeKey);if(!d||game.seed!==d.seed||game.difficulty!==d.difficulty)return false;
 try{const expected=puzzle(d);return game.puzzle.join('')===expected.puzzle.join('')&&game.solution.join('')===expected.solution.join('')}catch{return false}
}
return Object.freeze({KINDS,MODES,LIMITS,validDay,day,week,describe,current,puzzle,matches});
});
