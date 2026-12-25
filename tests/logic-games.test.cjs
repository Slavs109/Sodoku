'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../app/src/main/assets/arcade/logic-games/engine.js');
test('Flow generated paths partition and solve every board across seeds and sizes',()=>{
 for(let n of [5,6,7])for(let seed=1;seed<=80;seed++){let s=G.newFlow(n,seed);assert.equal(s.solution.flat().length,n*n);assert.equal(new Set(s.solution.flat()).size,n*n);for(let p of s.solution)for(let i=1;i<p.length;i++)assert.ok(G.neighbors(p[i-1],n).includes(p[i]));for(let p of s.solution)for(let v of p)assert.ok(G.flowTap(s,v));assert.ok(s.won);}
});
test('Flow disallows crossing other paths and hint produces complete board',()=>{
 let s=G.newFlow(5,44),first=s.solution[0];G.flowTap(s,first[0]);assert.equal(G.flowTap(s,first.find(i=>!G.neighbors(first[0],s.n).includes(i)&&i!==first[0])),false);for(let i=0;i<s.solution.length;i++)assert.ok(G.flowHint(s));assert.ok(s.won);
});
test('Sliding shuffle is reachable, hints reverse legal route, save roundtrip',()=>{
 for(let n of [3,4,5])for(let seed=1;seed<=40;seed++){let s=G.newSliding(n,seed,45);assert.ok(!s.won);assert.equal(new Set(s.board).size,n*n);s=JSON.parse(JSON.stringify(s));let limit=s.trail.length;for(let i=0;i<limit&&!s.won;i++)assert.ok(G.slidingHint(s));assert.ok(s.won);}
});
test('Sliding rejects nonadjacent tiles',()=>{let s=G.newSliding(3,3,18);let z=s.board.indexOf(0);assert.ok(!G.moveSliding(s,G.range(9).find(i=>i!==z&&!G.neighbors(z,3).includes(i))));});
test('Minesweeper safe first reveal, accurate counts, flags and win',()=>{
 for(let seed=1;seed<=50;seed++){let s=G.newMines(8,seed,10);G.minesTap(s,0,true);assert.equal(G.minesTap(s,0),false);G.minesTap(s,0,true);assert.ok(G.minesTap(s,0));assert.equal(s.mines.length,10);assert.ok(!s.mines.some(v=>[0,...G.around(0,8)].includes(v)));for(let i=0;i<64;i++)if(!s.mines.includes(i)&&!s.opened.includes(i))G.minesTap(s,i);assert.ok(s.won);assert.equal(s.opened.length,54);}
});
test('Minesweeper loses on mine and stops input',()=>{let s=G.newMines(8,12,10);G.minesTap(s,0);assert.ok(G.minesTap(s,s.mines[0]));assert.ok(s.lost);assert.ok(!G.minesTap(s,7));});
test('Block placement rejects overlap and clears crossing row/column simultaneously',()=>{
 let s=G.newBlock(8,12,3);s.tray=[0,1,2];for(let j=1;j<8;j++){s.board[j]=1;s.board[j*8]=1;}assert.equal(G.placeBlock(s,0,1),false);assert.ok(G.placeBlock(s,0,0));assert.equal(s.lines,2);assert.ok(!s.board.some(Boolean));assert.equal(s.score,41);
});
test('Block legal moves reject wraparound and report loss',()=>{let s=G.newBlock(8,45,5);s.tray=[1,1,1];assert.equal(G.canBlock(s,1,7),false);s.board.fill(1);s.board[0]=s.board[1]=0;assert.deepEqual(G.blockMoves(s),[[0,0],[1,0],[2,0]]);});
test('Word Search placements in all difficulty sizes, both languages are genuine and selectable',()=>{
 for(let lang of ['en','es'])for(let [n,count] of [[7,5],[9,7],[10,9]])for(let seed=1;seed<=50;seed++){let s=G.newWords(n,seed,count,lang);assert.equal(s.words.length,count);for(let w of s.words){assert.equal(w.cells.map(i=>s.board[i]).join(''),w.word);assert.ok(G.selectWord(s,w.cells.at(-1),w.cells[0]));}assert.ok(s.won);}
});
test('Word Search rejects bent line and duplicate selection',()=>{let s=G.newWords(9,3,7,'en'),w=s.words[0];assert.deepEqual(G.wordLine(0,11,9),[]);assert.ok(G.selectWord(s,w.cells[0],w.cells.at(-1)));assert.ok(!G.selectWord(s,w.cells[0],w.cells.at(-1)));});
test('Logic game actual UI scripts: bilingual entry, play, completion message, restore and profile isolation',()=>{
 const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
 const ui=fs.readFileSync(path.join(__dirname,'../app/src/main/assets/arcade/logic-games/ui.js'),'utf8');
 const ids=['title','instructions','kicker','difficultyLabel','bestLabel','new','undo','hint','flag','board','difficulty','statLabel','stat','best','tray','words','status'];
 const map=new Map(),messages=[];
 class Element{
  constructor(){this.children=[];this.attrs={};this.className='';this.dataset={};this.style={setProperty(){}};this.classList={add:c=>{this.className+=' '+c;},toggle:(c,b)=>{if(b)this.className+=' '+c;}};}
  addEventListener(){} setAttribute(k,v){this.attrs[k]=v;} append(...e){this.children.push(...e);}replaceChildren(){this.children=[];}
 }
 function open(game,profile='alpha'){let els=Object.fromEntries(ids.map(id=>[id,new Element()]));
  let document={documentElement:{},body:new Element(),getElementById:id=>els[id],createElement:()=>new Element()};
  let context={document,window:{addEventListener(){}},parent:{postMessage:m=>messages.push(m)},location:{search:'?game='+game+'&lang=es&profile='+profile},URLSearchParams,localStorage:{getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v)},LogicGames:G,Math,Date,console};
  vm.runInNewContext(ui,context);
  const key='puzzle.arcade.logic.v1.'+profile+'.'+game+(game==='wordsearch'?'.es':'');
  return {els,document,get:()=>JSON.parse(map.get(key)),tap:i=>els.board.children[i].onclick()};
 }
 for(let game of ['flow','sliding','block','minesweeper','wordsearch']){
  let p=open(game),s=p.get().state;assert.equal(p.document.documentElement.lang,'es');assert.equal(p.els.board.children.length,s.n*s.n);
  if(game==='flow')for(let chain of s.solution)for(let i of chain)p.tap(i);
  if(game==='sliding')for(let i=0;i<s.trail.length&&!p.get().state.won;i++)p.els.hint.onclick();
  if(game==='block'){let [k,i]=G.blockMoves(s)[0];p.els.tray.children[k].onclick();p.tap(i);assert.equal(p.get().state.moves,1);}
  if(game==='minesweeper'){p.els.flag.onclick();p.tap(0);assert.deepEqual(p.get().state.flags,[0]);p.tap(0);p.els.flag.onclick();p.tap(0);let v=p.get().state;assert.ok(v.opened.length);for(let i=0;i<v.n*v.n;i++)if(!v.mines.includes(i)&&!p.get().state.opened.includes(i))p.tap(i);}
  if(game==='wordsearch')for(let w of s.words){p.tap(w.cells[0]);p.tap(w.cells.at(-1));}
  if(game!=='block'){assert.ok(p.get().state.won);assert.equal(messages.filter(m=>m.game===game).length,1);}
  let old=p.get();assert.deepEqual(open(game).get(),old);assert.equal(messages.filter(m=>m.game===game).length,game==='block'?0:1);
  let q=open(game,'beta');assert.equal(q.get().state.moves,0);assert.deepEqual(p.get(),old);
 }
});
test('Block reaches genuine line target and stops further moves',()=>{let s=G.newBlock(8,7,1);s.tray=[0,1,2];for(let i=1;i<8;i++)s.board[i]=1;assert.ok(G.placeBlock(s,0,0));assert.ok(s.won);assert.equal(s.lines,1);assert.ok(!G.placeBlock(s,1,0));});
test('Block ends a stalled board with no legal placement',()=>{let s=G.newBlock(8,11,20);s.board=s.board.map((_,i)=>(i%8+Math.floor(i/8))%2);s.tray=[0,1,2];assert.ok(G.placeBlock(s,0,0));assert.ok(s.lost);assert.equal(G.blockMoves(s).length,0);});
