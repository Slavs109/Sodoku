'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../app/src/main/assets/engine.js'),C=require('../app/src/main/assets/custom.js'),S=require('../app/src/main/assets/state.js'),A=require('../app/src/main/assets/academy.js');
const unrated='050402007004063000000070000400601000500800000010000008003090005080004090109000602';
const unratedSolution='956412387874563129231978456498651273562837914317249568723196845685324791149785632';
const board=[...unrated].map(Number),seeded=E.generate('medium',252);
const cells=[...Array(81).keys()];
const peer=(a,b)=>a!==b&&(a%9===b%9||Math.floor(a/9)===Math.floor(b/9)||Math.floor(a/27)===Math.floor(b/27)&&Math.floor((a%9)/3)===Math.floor((b%9)/3));
function exact(input,limit=2){const a=input.slice();let count=0,solution=null;function dfs(){let i=-1,choices;for(const k of cells.slice().reverse())if(!a[k]){const av=[1,2,3,4,5,6,7,8,9].filter(v=>!cells.some(j=>a[j]===v&&peer(k,j)));if(!av.length)return;if(!choices||av.length<choices.length){i=k;choices=av;if(av.length===1)break}}if(i<0){count++;solution=a.slice();return}for(const v of choices){a[i]=v;dfs();a[i]=0;if(count>=limit)return}}dfs();return {count,solution}}
const memory=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
test('strict custom grammar accepts documented 81 symbols only, including CRLF, whitespace and dots',()=>{
 const raw=seeded.puzzle.join('');assert.deepEqual(C.parseGrid(raw).board,seeded.puzzle);
 const pretty=raw.replace(/0/g,'.').match(/.{9}/g).map((r,i)=>i%2?' '+r+'\t':r).join('\r\n');
 assert.deepEqual(C.parseGrid(pretty).board,seeded.puzzle);
 for(const x of [raw.slice(1),raw+'0'])assert.equal(C.parseGrid(x).error,'length');
 for(const x of ['\0'+raw,raw+'\u200b','\uFEFF'+raw,'\u202E'+raw,'９'+raw.slice(1),'١'+raw.slice(1),raw.slice(0,40)+','+raw.slice(41),raw+';alert(1)'])assert.equal(C.parseGrid(x).error,'characters');
 assert.equal(C.parseGrid(' '.repeat(4097)).error,'format');
 assert.equal(C.fromBoard(Array(81)).ok,false);
});
test('custom import rejects contradictions, multiple solutions, filled grids and proof-budget exhaustion',()=>{
 const duplicate=seeded.solution.slice();duplicate[0]=duplicate[1];duplicate[80]=0;
 assert.equal(C.fromBoard(duplicate).error,'conflict');
 const dead=Array(81).fill(0);for(let i=0;i<8;i++)dead[i]=i+1;dead[17]=9;assert.ok(E.validBoard(dead));assert.equal(C.fromBoard(dead).error,'impossible');
 assert.equal(C.fromBoard(Array(81).fill(0)).error,'multiple');
 assert.equal(C.fromBoard(seeded.solution).error,'filled');
 assert.equal(C.fromBoard(seeded.puzzle,1).error,'budget');
 // Choose an original hard fixture for which first solution appears before uniqueness exhaustion.
 const first=E.countSolutions(board,1,300000);const stopped=E.countSolutions(board,2,first.nodes);
 assert.equal(stopped.count,1);assert.equal(stopped.aborted,true);assert.equal(C.fromBoard(board,first.nodes).error,'budget');
});
test('rated and unrated original custom boards exactly validated without fabricating a difficulty',()=>{
 const r=C.inspect(seeded.puzzle.join(''));assert.ok(r.ok);assert.equal(r.difficulty,'medium');assert.equal(exact(r.puzzle).count,1);assert.deepEqual(exact(r.puzzle).solution,r.solution);
 const u=C.inspect(unrated);assert.ok(u.ok);assert.equal(u.difficulty,'unrated');assert.equal(exact(board).count,1);assert.equal(exact(board).solution.join(''),unratedSolution);
 const s=S.createStore();const p=S.current(s);p.game=S.createCustomGame(u);
 assert.equal(p.game.source,'custom');assert.equal(p.game.difficulty,'unrated');
 for(const mutate of [g=>g.source='generated',g=>delete g.source,g=>g.difficulty='grandmaster',g=>g.solution[0]=0]){
  const clone=JSON.parse(JSON.stringify(s));mutate(clone.profiles.p1.game);assert.equal(S.validateStore(clone),null);
 }
});
test('custom progress, undo, save and backup preserved; wins stay in separate custom records',()=>{
 const store=S.createStore(),p=S.current(store),db=memory(),custom=C.inspect(unrated);p.game=S.createCustomGame(custom);
 const g=p.game;g.elapsed=37;g.selected=g.puzzle.indexOf(0);g.notesMode=true;assert.ok(S.edit(g,4,p.settings));assert.ok(S.undo(g));assert.ok(S.redo(g));assert.ok(S.save(db,store));assert.deepEqual(S.load(db).store,store);assert.deepEqual(S.importBackup(S.exportBackup(store)),store);
 for(let i=0;i<81;i++)if(!g.puzzle[i]){g.selected=i;assert.ok(S.edit(g,g.solution[i],p.settings,true))}
 assert.equal(S.outcome(g,p.settings),'win');assert.ok(S.finish(p,'win'));assert.equal(p.stats.completed,0);assert.equal(Object.keys(p.stats.records).length,0);assert.equal(p.stats.custom.completed,1);assert.equal(p.stats.custom.seconds,37);assert.equal(p.stats.custom.best,37);assert.ok(!S.finish(p,'win'));assert.ok(S.save(db,store));
 const old=S.current(S.createStore());assert.equal(old.stats.custom,undefined);
});
test('custom candidate persistence failure does not overwrite previous active game, generated records or profiles',()=>{
 const live=S.createStore(),p=S.current(live),db=memory();p.game=S.createGame(seeded);assert.ok(S.newProfile(live,'Test'));live.active='p1';assert.ok(S.save(db,live));const raw=db.getItem(S.KEY);
 const candidate=JSON.parse(JSON.stringify(live));S.current(candidate).game=S.createCustomGame(C.inspect(unrated));
 const fault={getItem:db.getItem,removeItem:db.removeItem,setItem(k,v){if(k===S.KEY)throw Error('quota');db.setItem(k,v)}};
 assert.equal(S.save(fault,candidate),false);assert.equal(db.getItem(S.KEY),raw);assert.equal(live.profiles.p1.game.source,undefined);assert.equal(live.profiles.p2.name,'Test');
 assert.ok(S.save(db,candidate));assert.equal(S.load(db).store.profiles.p1.game.source,'custom');assert.equal(S.load(db).store.profiles.p2.name,'Test');
});
test('Academy mastery extension saves per-profile without altering game, timer, or generated/custom stats',()=>{
 const store=S.createStore(),p=S.current(store),db=memory();p.game=S.createGame(seeded);p.game.elapsed=5;const original=JSON.stringify(p.game),stats=JSON.stringify(p.stats);
 const lesson=A.list('en')[0];assert.ok(S.recordLesson(store,lesson.id));assert.ok(!S.recordLesson(store,lesson.id));assert.ok(!S.recordLesson(store,'unknown'));assert.equal(JSON.stringify(p.game),original);assert.equal(JSON.stringify(p.stats),stats);
 assert.ok(S.save(db,store));const loaded=S.load(db).store;assert.deepEqual(loaded.profiles.p1.academy,[lesson.id]);
 assert.ok(S.newProfile(loaded,'Student'));assert.equal(S.current(loaded).academy,undefined);assert.equal(loaded.profiles.p1.academy.length,1);
});
