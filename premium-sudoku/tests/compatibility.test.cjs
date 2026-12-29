'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const E=require('../app/src/main/assets/engine.js'),S=require('../app/src/main/assets/state.js'),fixtures=require('./legacy-code3-fixtures.json');
test('64 code3 original difficulty and seed pairs retain byte-identical puzzles and solutions',()=>{
 for(const f of fixtures.list){const g=E.generate(f.level,f.seed);assert.equal(g.puzzle.join(''),f.puzzle);assert.equal(g.solution.join(''),f.solution);assert.deepEqual(g.analysis.techniques,f.techniques);}
});
test('exact code3 advanced-in-progress save and verified hint prefix remains valid without migration',()=>{
 const stored=JSON.parse(JSON.stringify(fixtures.store)),v=S.validateStore(stored);
 assert.ok(v);const g=v.profiles.p1.game;assert.ok(g.hintDepth>0);assert.deepEqual(E.hint(g.values,g.hintDepth),fixtures.expected);
 const db=new Map(),storage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
 assert.ok(S.save(storage,v));assert.deepEqual(S.load(storage).store,v);
 assert.ok(S.applyDeduction(g,fixtures.expected,v.profiles.p1.settings));
});
