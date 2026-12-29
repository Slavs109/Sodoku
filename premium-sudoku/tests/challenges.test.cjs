'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../app/src/main/assets/engine.js'),C=require('../app/src/main/assets/challenges.js'),S=require('../app/src/main/assets/state.js');
const clone=x=>JSON.parse(JSON.stringify(x)),day=s=>Date.parse(s+'T00:00:00Z');
const date='2026-12-29',monday='2026-12-28',now=day(date);
function fresh(){const s=S.createStore();return [s,S.current(s)]}
function memory(){let m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
function fill(p){const g=p.game;for(let i=0;i<81;i++)if(!g.puzzle[i]&&g.values[i]!==g.solution[i]){g.selected=i;g.notesMode=false;assert.ok(S.edit(g,g.solution[i],p.settings))}}
function complete(p){fill(p);assert.equal(S.outcome(p.game,p.settings),'win');assert.ok(S.finish(p,'win'));assert.ok(p.game.done&&p.game.won)}
test('UTC day, Monday week, leap date, strict parsing, seed stability and puzzle copies',()=>{
 assert.equal(C.day(Date.parse('2026-12-28T23:59:59.999Z')),'2026-12-28');assert.equal(C.day(now),date);assert.equal(C.week(date),monday);
 assert.equal(C.week('2027-01-03'),monday);assert.equal(C.week('2027-01-04'),'2027-01-04');assert.equal(C.week('2024-02-29'),'2024-02-26');
 for(const s of ['2025-02-29','2026-02-30','2026-4-01','2026-13-01','2026-12-31Z',null])assert.equal(C.validDay(s),false);
 assert.equal(C.describe('weekly',date),null);assert.equal(C.current('daily',NaN),null);
 const d=C.current('daily',now),w=C.current('weekly',now);
 assert.equal(d.key,date);assert.equal(w.key,monday);assert.notEqual(d.seed,w.seed);
 assert.equal(d.difficulty,'medium');assert.equal(w.difficulty,'hard');assert.equal(C.current('weekly',now+2*864e5).seed,w.seed);
 const g=C.puzzle(d);assert.equal(E.countSolutions(g.puzzle).count,1);assert.equal(E.analyze(g.puzzle).difficulty,'medium');
 const mutated=C.puzzle(d);mutated.puzzle.fill(0);assert.deepEqual(C.puzzle(d),g);
 assert.equal(E.analyze(C.puzzle(w).puzzle).difficulty,'hard');
});
test('daily and weekly persist across switching, rollover, reload, backup and profiles',()=>{
 const [s,p]=fresh(),db=memory();assert.ok(S.openChallenge(p,'daily',now).ok);
 const first=p.game;first.notesMode=true;first.selected=first.puzzle.indexOf(0);assert.ok(S.edit(first,5,p.settings));first.notesMode=false;S.tick(first,93);
 assert.ok(S.save(db,s));assert.deepEqual(S.load(db).store,s);
 assert.ok(S.openChallenge(p,'weekly',now).ok);
 assert.equal(p.challengeBook.pending['daily:'+date].elapsed,93);assert.deepEqual(p.challengeBook.pending['daily:'+date].notes,first.notes);
 assert.ok(S.switchGame(p,S.createGame(E.generate('beginner',36))));assert.equal(Object.keys(p.challengeBook.pending).length,2);
 const tomorrow=now+864e5;assert.ok(S.openChallenge(p,'daily',tomorrow).ok);const newer=p.game.challengeKey;
 assert.notEqual(newer,date);assert.ok(S.openChallenge(p,'daily',tomorrow,date).resumed);
 assert.deepEqual(p.game,first);assert.ok(p.challengeBook.pending['daily:'+newer]);
 assert.ok(S.save(db,s));assert.deepEqual(S.importBackup(S.exportBackup(s)),s);
 const other=clone(s);assert.ok(S.newProfile(other,'Other'));assert.equal(S.current(other).challengeBook,undefined);
 assert.ok(S.openChallenge(S.current(other),'daily',now).ok);assert.deepEqual(S.current(other).game.puzzle,first.puzzle);
 assert.deepEqual(S.current(other).game.notes,Array(81).fill(0));
});
test('first challenge completion credited once, baseline stats isolated, old pending can finish after rollback',()=>{
 const [s,p]=fresh();assert.ok(S.openChallenge(p,'daily',now).ok);S.tick(p.game,21);complete(p);
 assert.equal(p.stats.completed,0);assert.equal(p.challengeBook.wins['daily:'+date].elapsed,21);assert.equal(S.finish(p,'win'),false);
 assert.equal(S.openChallenge(p,'daily',now).error,'completed');
 assert.ok(S.openChallenge(p,'weekly',now).ok);S.tick(p.game,11);
 assert.ok(S.openChallenge(p,'daily',now+864e5).ok);
 assert.equal(S.challengeOverview(p,now-864e5).rollback,true);
 assert.equal(S.openChallenge(p,'daily',now-864e5).error,'clock');
 assert.ok(S.openChallenge(p,'weekly',now-864e5,monday).resumed);
 assert.equal(p.game.elapsed,11);complete(p);assert.equal(p.challengeBook.wins['weekly:'+monday].elapsed,11);
 assert.ok(S.validateStore(s));assert.ok(!S.openChallenge(p,'daily',now-864e5,date).ok);
});
test('archived pending capacity preserves every previously stored board, retries rejected without mutation',()=>{
 const [s,p]=fresh();for(let n=0;n<9;n++)assert.ok(S.openChallenge(p,'daily',now+n*864e5).ok);
 const before=clone(p);assert.equal(Object.keys(p.challengeBook.pending).length,8);assert.equal(S.openChallenge(p,'daily',now+9*864e5).error,'capacity');assert.deepEqual(p,before);
 assert.equal(S.switchGame(p,S.createGame(E.generate('easy',1))),false);assert.deepEqual(p,before);
 assert.ok(S.openChallenge(p,'daily',now+9*864e5,date).resumed);complete(p);assert.equal(S.openChallenge(p,'daily',now+9*864e5).ok,true);assert.ok(S.validateStore(s));
});
test('rolling 1600 exact wins preserves totals, best and duplicate lock, grandfathered active completion fits',()=>{
 const [s,p]=fresh();assert.ok(S.openChallenge(p,'daily',now).ok);
 const past=day('2021-01-01');for(let i=0;i<1600;i++){const key=C.day(past+i*864e5);p.challengeBook.wins['daily:'+key]={elapsed:10+i,mistakes:1,hints:0}}
 assert.ok(S.validateStore(s));complete(p);
 assert.equal(Object.keys(p.challengeBook.wins).length,1600);assert.equal(p.challengeBook.archived.daily.completed,1);
 assert.equal(p.challengeBook.archived.daily.best,10);assert.equal(p.challengeBook.archived.daily.seconds,10);
 assert.equal(p.challengeBook.archived.daily.through,'2021-01-01');assert.equal(p.challengeBook.wins['daily:'+date].elapsed,0);
 assert.ok(S.validateStore(s));assert.ok(S.openChallenge(p,'daily',now+864e5).ok);complete(p);
 assert.equal(p.challengeBook.archived.daily.completed,2);assert.equal(p.challengeBook.archived.daily.best,10);assert.equal(p.challengeBook.archived.daily.seconds,21);
 assert.equal(S.openChallenge(p,'daily',past).error,'clock');assert.equal(S.openChallenge(p,'daily',now+864e5,'2021-01-01').error,'expired');assert.deepEqual(S.importBackup(S.exportBackup(s)),s);
});
test('timer persists subsecond active time, mode rules override settings, expiry blocks placement and records failure',()=>{
 const [s,p]=fresh(),g=S.createModeGame('timed',E.generate('beginner',8));assert.ok(S.switchGame(p,g));p.settings.timer=false;p.settings.mistakeLimit=true;
 const r=S.policy(g,p.settings);assert.equal(r.timer,true);assert.equal(r.limit,null);assert.equal(r.timeLimit,300);
 assert.ok(S.tickMs(g,750));assert.equal(g.elapsed,0);assert.equal(g.activeMs,750);
 const restored=S.importBackup(S.exportBackup(s));assert.equal(S.current(restored).game.activeMs,750);
 assert.ok(S.tickMs(g,750));assert.equal(g.elapsed,1);assert.equal(g.activeMs,1500);
 S.tickMs(g,298500);assert.equal(g.elapsed,300);assert.equal(S.outcome(g,p.settings),'lose');
 g.selected=g.puzzle.indexOf(0);assert.equal(S.edit(g,g.solution[g.selected],p.settings),false);assert.equal(S.undo(g),false);assert.equal(S.applyDeduction(g,E.hint(g.values),p.settings),false);
 assert.ok(S.finish(p,'lose'));assert.equal(p.modeStats.timed.failed,1);assert.equal(p.modeStats.timed.completed,0);assert.equal(p.stats.completed,0);assert.ok(S.validateStore(s));
 const timed2=S.createModeGame('timed',E.generate('beginner',9));assert.ok(S.switchGame(p,timed2));S.tickMs(timed2,1500);complete(p);
 assert.equal(p.modeStats.timed.completed,1);assert.equal(p.modeStats.timed.best,1);assert.equal(p.modeStats.timed.failed,1);
});
test('relaxation and hardcore rules are enforced at state level with independent mode records',()=>{
 const [s,p]=fresh();p.settings.timer=true;p.settings.mistakeLimit=true;
 let g=S.createModeGame('relaxation',E.generate('beginner',22));assert.ok(S.switchGame(p,g));
 assert.equal(S.policy(g,p.settings).timer,false);assert.equal(S.policy(g,p.settings).limit,null);
 g.selected=g.puzzle.indexOf(0);const wrong=g.solution[g.selected]===1?2:1;
 for(let k=0;k<4;k++){assert.ok(S.edit(g,wrong,p.settings));assert.ok(S.erase(g,p.settings))}
 assert.equal(g.mistakes,4);assert.equal(S.outcome(g,p.settings),null);complete(p);assert.equal(p.modeStats.relaxation.completed,1);
 g=S.createModeGame('hardcore',E.generate('beginner',23));assert.ok(S.switchGame(p,g));
 assert.equal(S.autoNotes(g),false);assert.equal(S.applyDeduction(g,E.hint(g.values),p.settings),false);
 g.selected=g.puzzle.indexOf(0);g.notesMode=true;assert.ok(S.edit(g,6,p.settings));assert.equal(S.undo(g),false);assert.equal(S.redo(g),false);
 g.notesMode=false;assert.ok(S.edit(g,g.solution[g.selected]===1?2:1,p.settings));assert.equal(S.outcome(g,p.settings),'lose');assert.equal(S.erase(g,p.settings),false);assert.ok(S.finish(p,'lose'));
 assert.equal(p.modeStats.hardcore.failed,1);assert.equal(p.stats.completed,0);assert.ok(S.validateStore(s));
 g=S.createModeGame('hardcore',E.generate('beginner',24));assert.ok(S.switchGame(p,g));complete(p);assert.equal(p.modeStats.hardcore.completed,1);
 assert.deepEqual(S.importBackup(S.exportBackup(s)),s);
});
test('wrong challenge seed/board/date, duplicated pending and inconsistent timed fields rejected; old save exact',()=>{
 const [s,p]=fresh();p.game=S.createGame(E.generate('beginner',5));const before=clone(s);assert.deepEqual(S.validateStore(s),before);
 assert.ok(S.openChallenge(p,'daily',now).ok);
 for(const tamper of [s=>s.profiles.p1.game.seed++,s=>s.profiles.p1.game.challengeKey='2026-12-30',s=>s.profiles.p1.challengeBook.pending['daily:'+date]=clone(s.profiles.p1.game),s=>s.profiles.p1.challengeBook.highwater='2026-12-28',s=>s.profiles.p1.challengeBook.wins['daily:'+date]={elapsed:5,mistakes:0,hints:0}]){
  const v=clone(s);tamper(v);assert.equal(S.validateStore(v),null);
 }
 assert.ok(S.switchGame(p,S.createModeGame('timed',E.generate('beginner',10))));
 const changed=clone(s);changed.profiles.p1.game.activeMs=2000;assert.equal(S.validateStore(changed),null);
 const corrupted=clone(s);corrupted.profiles.p1.challengeBook.pending['daily:'+date].seed++;assert.equal(S.validateStore(corrupted),null);
});
test('large valid archived backup roundtrip exceeds former 3MB cap without silently dropping histories',()=>{
 const [s,p]=fresh();
 for(let i=0;i<9;i++){assert.ok(S.openChallenge(p,'daily',now+i*864e5).ok);p.game.notesMode=true;for(let n=0;n<100;n++)assert.ok(S.edit(p.game,1,p.settings));p.game.notesMode=false}
 for(let i=2;i<=12;i++){const id='p'+i.toString(36);s.profiles[id]={...clone(p),id,name:'Profile '+i}}
 assert.ok(S.validateStore(s));const raw=S.exportBackup(s);assert.ok(raw.length>3e6);assert.deepEqual(S.importBackup(raw),s);
});
