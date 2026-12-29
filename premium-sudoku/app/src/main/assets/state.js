/* Standalone original Royal Study state and backup. No network or Arcade key access. */
(function(root,factory){if(typeof module==='object') module.exports=factory(require('./engine.js'));else root.RoyalState=factory(root.Engine)})(globalThis,E=>{
'use strict';
const KEY='royal-study-v1',BACKUP=KEY+'-previous',VERSION=1,MAX_HISTORY=100;
const defaults=()=>({lang:'en',noteClear:true,mistakeLimit:false,timer:true,reduced:false,contrast:false,large:false,sound:true,music:.13,ambience:.12,effects:.5});
const emptyStats=()=>({completed:0,seconds:0,best:null,mistakes:0,hints:0,records:{}});
function createStore(){return {version:VERSION,active:'p1',profiles:{p1:{id:'p1',name:'Scholar',settings:defaults(),stats:emptyStats(),game:null}}}}
const array81=a=>Array.isArray(a)&&a.length===81&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=9);
const notes81=a=>Array.isArray(a)&&a.length===81&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=511);
const uint=(x,max=1e9)=>Number.isInteger(x)&&x>=0&&x<=max;
function validPuzzle(p,s){
 if(!array81(p)||!array81(s)||s.includes(0)||!E.validBoard(s)||!E.validBoard(p)||!p.every((v,i)=>!v||v===s[i]))return false;
 const r=E.countSolutions(p,2);
 return !r.aborted&&r.count===1&&r.solution.every((v,i)=>v===s[i]);
}
function validGame(g,deep=true){
 if(!g||!array81(g.puzzle)||!array81(g.solution)||!array81(g.values)||!notes81(g.notes))return false;
 if(!E.levels.includes(g.difficulty)||!uint(g.seed,4294967295)||!uint(g.elapsed,31536000)||!uint(g.mistakes)||!uint(g.hints))return false;
 if(!g.puzzle.every((v,i)=>!v||v===g.values[i])||!g.notes.every((n,i)=>!g.values[i]||n===0))return false;
 if(![-1,...Array.from({length:81},(_,i)=>i)].includes(g.selected)||typeof g.notesMode!=='boolean'||typeof g.done!=='boolean'||typeof g.won!=='boolean')return false;
 if(g.won!==g.values.every((v,i)=>v===g.solution[i])||g.won&&!g.done)return false;
 if(!Array.isArray(g.undo)||!Array.isArray(g.redo)||g.undo.length>MAX_HISTORY||g.redo.length>MAX_HISTORY)return false;
 const snapOk=s=>s&&array81(s.values)&&notes81(s.notes)&&g.puzzle.every((v,i)=>!v||v===s.values[i])&&s.notes.every((n,i)=>!s.values[i]||n===0)&&uint(s.mistakes)&&uint(s.hints);
 if(!g.undo.every(snapOk)||!g.redo.every(snapOk))return false;
 return !deep||validPuzzle(g.puzzle,g.solution);
}
function validStats(s){return s&&uint(s.completed)&&uint(s.seconds)&&uint(s.mistakes)&&uint(s.hints)&&(s.best===null||uint(s.best))&&s.records&&typeof s.records==='object'&&Object.keys(s.records).every(x=>E.levels.includes(x)&&s.records[x]&&uint(s.records[x].completed)&&uint(s.records[x].seconds))}
function safeSettings(raw){const v=defaults();if(raw&&typeof raw==='object'){for(const k of Object.keys(v)){if(typeof v[k]==='boolean'&&typeof raw[k]==='boolean')v[k]=raw[k];if(typeof v[k]==='number'&&Number.isFinite(raw[k]))v[k]=Math.max(0,Math.min(1,raw[k]));}if(raw.lang==='es')v.lang='es';}return v}
function validateStore(v,deep=true){
 if(!v||v.version!==VERSION||typeof v.active!=='string'||!v.profiles||Array.isArray(v.profiles)||Object.getPrototypeOf(v.profiles)!==Object.prototype)return null;
 const ids=Object.keys(v.profiles);if(!ids.length||ids.length>12||!ids.includes(v.active))return null;
 const profiles={};for(const id of ids){if(!/^p[0-9a-z]{1,20}$/.test(id))return null;const x=v.profiles[id];if(!x||x.id!==id||typeof x.name!=='string'||x.name.trim().length<1||x.name.length>28||!validStats(x.stats))return null;
 if(x.game!==null&&!validGame(x.game,deep))return null;
 profiles[id]={id,name:x.name,settings:safeSettings(x.settings),stats:x.stats,game:x.game};}
 return {version:VERSION,active:v.active,profiles};
}
function current(store){return store.profiles[store.active]}
function parse(s){try{return validateStore(JSON.parse(s));}catch{return null}}
function load(storage){let a=null,b=null;try{a=parse(storage.getItem(KEY));if(!a)b=parse(storage.getItem(BACKUP));}catch{}return {store:a||b||createStore(),recovered:!a&&!!b}}
function save(storage,store){try{if(!validateStore(store,false))return false;const old=storage.getItem(KEY);let oldValid=false;try{oldValid=!!(old&&validateStore(JSON.parse(old),false));}catch{}if(oldValid)storage.setItem(BACKUP,old);storage.setItem(KEY,JSON.stringify(store));return true}catch{return false}}
function exportBackup(store){if(!validateStore(store,false))throw new Error('invalid store');const payload=JSON.stringify(store);return JSON.stringify({format:'ROYAL-STUDY',version:1,checksum:E.hash(payload).toString(16),payload})}
function importBackup(raw){try{if(typeof raw!=='string'||raw.length>3e6)return null;const wrap=JSON.parse(raw);if(wrap.format!=='ROYAL-STUDY'||wrap.version!==1||typeof wrap.payload!=='string'||E.hash(wrap.payload).toString(16)!==wrap.checksum)return null;return validateStore(JSON.parse(wrap.payload));}catch{return null}}
function newProfile(store,name){name=String(name).trim().slice(0,28);if(!name||Object.keys(store.profiles).length>=12)return false;let i=1;while(store.profiles['p'+i.toString(36)])i++;const id='p'+i.toString(36);store.profiles[id]={id,name,settings:defaults(),stats:emptyStats(),game:null};store.active=id;return true}
function createGame(g){if(!validPuzzle(g.puzzle,g.solution)||!E.levels.includes(g.difficulty))throw new Error('invalid generated puzzle');return {puzzle:g.puzzle.slice(),solution:g.solution.slice(),values:g.puzzle.slice(),notes:Array(81).fill(0),selected:g.puzzle.indexOf(0),difficulty:g.difficulty,seed:g.seed>>>0,elapsed:0,mistakes:0,hints:0,notesMode:false,undo:[],redo:[],done:false,won:false}}
const bit=v=>1<<(v-1);
function snapshot(g){return {values:g.values.slice(),notes:g.notes.slice(),mistakes:g.mistakes,hints:g.hints}}
function record(g){g.undo.push(snapshot(g));if(g.undo.length>MAX_HISTORY)g.undo.shift();g.redo=[]}
function restore(g,s){g.values=s.values.slice();g.notes=s.notes.slice()}
function undo(g){if(!g||g.done||!g.undo.length)return false;g.redo.push(snapshot(g));if(g.redo.length>MAX_HISTORY)g.redo.shift();restore(g,g.undo.pop());return true}
function redo(g){if(!g||g.done||!g.redo.length)return false;g.undo.push(snapshot(g));restore(g,g.redo.pop());return true}
function peers(i,j){return i!==j&&(i/9|0)===(j/9|0)||i!==j&&i%9===j%9||i!==j&&Math.floor(i/27)===Math.floor(j/27)&&Math.floor(i%9/3)===Math.floor(j%9/3)}
function edit(g,v,settings,forcePlace=false){
 const i=g?.selected;
 if(!g||g.done||!Number.isInteger(v)||v<0||v>9||i<0||i>80||g.puzzle[i])return false;
 if(!forcePlace&&g.notesMode&&v>0){if(g.values[i])return false;record(g);g.notes[i]^=bit(v);return true;}
 if(g.values[i]===v&&g.notes[i]===0)return false;
 record(g);g.values[i]=v;g.notes[i]=0;
 if(v&&v!==g.solution[i])g.mistakes++;
 if(v&&settings.noteClear)for(let j=0;j<81;j++)if(peers(i,j))g.notes[j]&=~bit(v);
 return true;
}
function autoNotes(g){if(!g||g.done)return false;record(g);g.notes=g.values.map((v,i)=>v?0:E.candidates(g.values,i).reduce((m,x)=>m|bit(x),0));return true}
function erase(g,s){return edit(g,0,s,true)}
function outcome(g,s){if(g.values.every((v,i)=>v===g.solution[i]))return 'win';if(s.mistakeLimit&&g.mistakes>=3)return 'lose';return null}
function finish(p,result){const g=p.game;if(!g||g.done||!['win','lose'].includes(result))return false;g.done=true;g.won=result==='win';if(g.won){const s=p.stats;s.completed++;s.seconds+=g.elapsed;s.best=s.best===null?g.elapsed:Math.min(s.best,g.elapsed);s.mistakes+=g.mistakes;s.hints+=g.hints;const old=s.records[g.difficulty]||(s.records[g.difficulty]={completed:0,seconds:0});old.completed++;old.seconds+=g.elapsed;}return true}
function applyDeduction(g,h,s){if(!g||g.done||!h)return false;
 if(h.kind==='place'&&Number.isInteger(h.index)&&h.value===g.solution[h.index]&&!g.values[h.index]){g.selected=h.index;if(!edit(g,h.value,s,true))return false;g.hints++;return true}
 if(h.kind==='eliminate'&&Array.isArray(h.eliminations)){let change=false;const snapshotNotes=g.notes.slice();for(const o of h.eliminations){if(!Number.isInteger(o.index)||o.index<0||o.index>=81||g.values[o.index]||!Array.isArray(o.values))continue;let old=snapshotNotes[o.index]||E.candidates(g.values,o.index).reduce((m,x)=>m|bit(x),0);let next=old;for(const v of o.values)if(Number.isInteger(v)&&v>=1&&v<=9&&v!==g.solution[o.index])next&=~bit(v);if(next!==old){snapshotNotes[o.index]=next;change=true}}if(change){record(g);g.notes=snapshotNotes;g.hints++;return true}}
 return false;
}
return {KEY,BACKUP,createStore,load,save,current,newProfile,validateStore,validGame,exportBackup,importBackup,createGame,edit,undo,redo,erase,autoNotes,outcome,finish,applyDeduction,peers,bit}
});
