const test=require('node:test'), assert=require('node:assert/strict');
const E=require('../app/src/main/assets/engine.js'),S=require('../app/src/main/assets/state.js');
function fresh(seed=42){const store=S.createStore(),p=S.current(store);p.game=S.createGame(E.generate('beginner',seed));return {store,p,g:p.game}}
function memory(){const m=new Map();return {getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,v)}}
test('separate profiles, strict automatic saves and exact notes/timer/undo round trip',()=>{let {store,p,g}=fresh(),db=memory();g.selected=g.puzzle.indexOf(0);g.notesMode=true;assert.ok(S.edit(g,3,p.settings));g.elapsed=42;assert.ok(S.save(db,store));let a=S.load(db).store;assert.deepEqual(S.current(a).game,g);assert.ok(S.newProfile(store,'Ada'));assert.equal(S.current(store).game,null);assert.equal(store.profiles.p1.game.elapsed,42);assert.ok(S.save(db,store));assert.equal(S.load(db).store.active,store.active);});
test('givens immutable; notes, undo, redo; errors count as actual attempts even after undo',()=>{let {p,g}=fresh();g.selected=g.puzzle.findIndex(Boolean);const given=g.values[g.selected];assert.equal(S.edit(g,given===9?8:9,p.settings),false);assert.equal(g.values[g.selected],given);g.selected=g.puzzle.indexOf(0);g.notesMode=true;assert.ok(S.edit(g,9,p.settings));assert.equal(g.notes[g.selected],256);assert.ok(S.undo(g));assert.equal(g.notes[g.selected],0);assert.ok(S.redo(g));assert.equal(g.notes[g.selected],256);g.notesMode=false;let wrong=g.solution[g.selected]===9?8:9;assert.ok(S.edit(g,wrong,p.settings));assert.equal(g.mistakes,1);assert.ok(S.undo(g));assert.equal(g.mistakes,1);assert.ok(S.redo(g));assert.equal(g.mistakes,1);assert.ok(S.erase(g,p.settings));assert.equal(g.values[g.selected],0);});
test('candidate notes calculated, auto clear only peer digits, and actual deduction',()=>{let {p,g}=fresh();assert.ok(S.autoNotes(g));for(let i=0;i<81;i++)if(!g.values[i])assert.equal(g.notes[i],E.candidates(g.values,i).reduce((m,v)=>m|S.bit(v),0));let h=E.hint(g.values);assert.ok(h);assert.ok(S.applyDeduction(g,h,p.settings));assert.equal(g.hints,1);assert.ok(S.undo(g));assert.equal(g.hints,1)});
test('checksummed backup rejects tampering and invalid puzzle; corrupt primary recovers previous exact save',()=>{let {store,g}=fresh(),db=memory();const first=JSON.stringify(store);assert.ok(S.save(db,store));g.elapsed=31;assert.ok(S.save(db,store));db.setItem(S.KEY,'{bad');let loaded=S.load(db);assert.ok(loaded.recovered);assert.deepEqual(JSON.parse(first),loaded.store);assert.ok(S.save(db,loaded.store));assert.ok(!S.load(db).recovered);let backup=S.exportBackup(store);assert.deepEqual(S.importBackup(backup),store);let raw=JSON.parse(backup);raw.payload=raw.payload.replace('"elapsed":31','"elapsed":33');assert.equal(S.importBackup(JSON.stringify(raw)),null);let broken=JSON.parse(JSON.stringify(store));broken.profiles.p1.game.solution[0]=0;assert.equal(S.validateStore(broken),null)});
test('statistics only count a real unique solution win once; three-mistake failure',()=>{let {p,g}=fresh();for(let i=0;i<81;i++){if(!g.puzzle[i]){g.selected=i;S.edit(g,g.solution[i],p.settings)}}g.elapsed=82;assert.equal(S.outcome(g,p.settings),'win');assert.ok(S.finish(p,'win'));assert.equal(p.stats.completed,1);assert.equal(p.stats.best,82);assert.equal(S.finish(p,'win'),false);let second=fresh(8);second.p.settings.mistakeLimit=true;second.g.mistakes=3;assert.equal(S.outcome(second.g,second.p.settings),'lose');assert.ok(S.finish(second.p,'lose'));assert.equal(second.p.stats.completed,0)});

test('shallow-valid damaged primary never replaces a deep-valid backup after recovery',()=>{
 const {store,g}=fresh(23),db=memory();assert.ok(S.save(db,store));const original=db.getItem(S.KEY);
 g.elapsed=30;assert.ok(S.save(db,store));const corrupt=JSON.parse(db.getItem(S.KEY));corrupt.profiles.p1.game.solution[0]=0;
 db.setItem(S.KEY,JSON.stringify(corrupt));const recovered=S.load(db);assert.ok(recovered.recovered);assert.ok(S.save(db,recovered.store));
 assert.equal(db.getItem(S.BACKUP),original);db.setItem(S.KEY,'{bad again');const twice=S.load(db);assert.ok(twice.recovered);assert.equal(twice.store.profiles.p1.game.elapsed,0);
});
test('failed durable write never reports success and retains previous verified save',()=>{
 const {store,g}=fresh(99),db=memory();assert.ok(S.save(db,store));const before=db.getItem(S.KEY);
 g.elapsed=24;const fault={getItem:db.getItem,setItem(k,v){if(k===S.KEY)throw new Error('quota');db.setItem(k,v)}};
 assert.equal(S.save(fault,store),false);assert.equal(db.getItem(S.KEY),before);assert.equal(db.getItem(S.BACKUP),before);
 const bad=JSON.parse(JSON.stringify(store));bad.profiles.p1.game.solution[0]=0;
 assert.equal(S.save(db,bad),false);assert.equal(db.getItem(S.KEY),before);
});
test('finish rejects fabricated results; restore rejects inconsistent statistics',()=>{
 const {store,p}=fresh(83);assert.equal(S.finish(p,'win'),false);assert.equal(S.finish(p,'lose'),false);assert.equal(p.stats.completed,0);assert.equal(p.game.done,false);
 const tampered=JSON.parse(JSON.stringify(store));tampered.profiles.p1.stats.completed=100;
 assert.equal(S.validateStore(tampered),null);
});

test('Hard tutor replays verified elimination steps and completes real puzzles without repeating dead hints',()=>{
 for(const seed of [2,17,25,55]){
  const store=S.createStore(),p=S.current(store),g=S.createGame(E.generate('hard',seed));p.game=g;let eliminated=0;
  for(let step=0;step<729&&!S.outcome(g,p.settings);step++){
   const h=E.hint(g.values,g.hintDepth||0);assert.ok(h,'verified next step seed '+seed);
   if(h.kind==='eliminate'){
    eliminated++;const before=g.hintDepth||0;assert.ok(S.applyDeduction(g,h,p.settings));assert.equal(g.hintDepth,before+1);
    assert.notDeepEqual(E.hint(g.values,g.hintDepth),h);
    const db=memory();assert.ok(S.save(db,store));const r=S.load(db).store.profiles.p1.game;assert.equal(r.hintDepth,g.hintDepth);
    assert.deepEqual(E.hint(r.values,r.hintDepth),E.hint(g.values,g.hintDepth));
    assert.ok(S.undo(g));assert.equal(g.hintDepth,before);assert.ok(S.redo(g));assert.equal(g.hintDepth,before+1);
   }else assert.ok(S.applyDeduction(g,h,p.settings));
  }
  assert.ok(eliminated>0);assert.equal(S.outcome(g,p.settings),'win');assert.ok(S.finish(p,'win'));
 }
});

test('both unreadable saves are detected without mutating stored originals',()=>{
 const db=memory();db.setItem(S.KEY,'{invalid primary');db.setItem(S.BACKUP,'{"version":0}');
 const r=S.load(db);assert.equal(r.damaged,true);assert.equal(r.recovered,false);
 assert.deepEqual(JSON.parse(S.rawRecovery(db)),{format:'ROYAL-STUDY-RECOVERY-RAW',primary:'{invalid primary',previous:'{"version":0}'});
 assert.equal(db.getItem(S.KEY),'{invalid primary');assert.equal(db.getItem(S.BACKUP),'{"version":0}');
 assert.equal(S.load(memory()).damaged,false);
});

test('duplicate unchanged autosaves retain the previous distinct verified revision',()=>{
 const {store,g}=fresh(9),db=memory();assert.ok(S.save(db,store));const first=db.getItem(S.KEY);
 g.elapsed=10;assert.ok(S.save(db,store));assert.ok(S.save(db,store));assert.equal(db.getItem(S.BACKUP),first);
});

test('explicit restore after both damaged copies seeds a verified fallback immediately; unchanged save repairs damaged fallback',()=>{
 const {store,g}=fresh(19),db=memory();db.setItem(S.KEY,'{damaged');db.setItem(S.BACKUP,'{damaged previous');
 assert.ok(S.save(db,store));const stored=db.getItem(S.KEY);assert.equal(db.getItem(S.BACKUP),stored);
 db.setItem(S.KEY,'{damaged again');assert.equal(S.load(db).recovered,true);
 assert.deepEqual(S.load(db).store,store);
 db.setItem(S.KEY,stored);db.setItem(S.BACKUP,'{bad fallback');assert.ok(S.save(db,store));assert.equal(db.getItem(S.BACKUP),stored);
});
test('failed explicit restore from damaged copies retains primary and previous raw bytes',()=>{
 const {store}=fresh(11),db=memory();db.setItem(S.KEY,'{bad primary');db.setItem(S.BACKUP,'{bad backup');
 const fault={getItem:db.getItem,setItem(k,v){if(k===S.KEY)throw new Error('quota');db.setItem(k,v)}};
 assert.equal(S.save(fault,store),false);assert.equal(db.getItem(S.KEY),'{bad primary');assert.equal(db.getItem(S.BACKUP),'{bad backup');
});
