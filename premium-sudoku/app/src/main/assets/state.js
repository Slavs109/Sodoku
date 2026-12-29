/* Standalone original Royal Study state and backup. No network or Arcade key access. */
(function(root,factory){if(typeof module==='object') module.exports=factory(require('./engine.js'),require('./challenges.js'));else root.RoyalState=factory(root.Engine,root.RoyalChallenges)})(globalThis,(E,C)=>{
'use strict';
const KEY='royal-study-v1',BACKUP=KEY+'-previous',VERSION=1,MAX_HISTORY=100,MAX_BACKUP_RAW=24e6;
const defaults=()=>({lang:'en',noteClear:true,mistakeLimit:false,timer:true,reduced:false,contrast:false,large:false,sound:true,music:.13,ambience:.12,effects:.5});
const emptyStats=()=>({completed:0,seconds:0,best:null,mistakes:0,hints:0,records:{}});
function createStore(){return {version:VERSION,active:'p1',profiles:{p1:{id:'p1',name:'Scholar',settings:defaults(),stats:emptyStats(),game:null}}}}
const array81=a=>Array.isArray(a)&&a.length===81&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=9);
const notes81=a=>Array.isArray(a)&&a.length===81&&a.every(x=>Number.isInteger(x)&&x>=0&&x<=511);
const uint=(x,max=1e9)=>Number.isInteger(x)&&x>=0&&x<=max;
const verifiedPuzzles=new Map(),customGrades=new Map();
const customStatDefaults=()=>({completed:0,seconds:0,best:null,mistakes:0,hints:0});
const MAX_PENDING=8,MAX_WINS=1600;
const lessonIds=new Set(['naked-single','hidden-single','pointing','claiming','naked-pair','hidden-pair','naked-triple','hidden-triple','x-wing','swordfish','xy-wing','xyz-wing','color-trap','color-wrap','xy-chain','long-xy-chain']);
function validPuzzle(p,s){
 if(!array81(p)||!array81(s)||s.includes(0)||!E.validBoard(s)||!E.validBoard(p)||!p.every((v,i)=>!v||v===s[i]))return false;
 const key=p.join('')+':'+s.join('');
 if(verifiedPuzzles.has(key))return true;
 const r=E.countSolutions(p,2);
 if(!r.aborted&&r.count===1&&r.solution.every((v,i)=>v===s[i])){
  if(verifiedPuzzles.size>=32)verifiedPuzzles.delete(verifiedPuzzles.keys().next().value);
  verifiedPuzzles.set(key,true);return true;
 }
 return false;
}
function customGrade(p,s){
 const key=p.join('')+':'+s.join('');
 if(customGrades.has(key))return customGrades.get(key);
 const a=E.analyze(p);
 const grade=!a.valid?null:a.solved&&a.solution.join('')===s.join('')?a.difficulty:a.solved?null:'unrated';
 if(customGrades.size>=32)customGrades.delete(customGrades.keys().next().value);
 customGrades.set(key,grade);return grade;
}
const validDepth=(v,board)=>v===undefined||(uint(v,729)&&(v===0||E.logicalCandidates(board,v)!==null));
function validGame(g,deep=true){
 if(!g||!array81(g.puzzle)||!array81(g.solution)||!array81(g.values)||!notes81(g.notes))return false;
 if(!(g.source===undefined||g.source==='custom')||(!E.levels.includes(g.difficulty)&&!(g.source==='custom'&&g.difficulty==='unrated'))||!uint(g.seed,4294967295)||!uint(g.elapsed,31536000)||!uint(g.mistakes)||!uint(g.hints))return false;
 if(g.mode!==undefined){
  if(!C.MODES.includes(g.mode)||g.source!==undefined)return false;
  if(C.KINDS.includes(g.mode)){if(!C.describe(g.mode,g.challengeKey)||(deep&&!C.matches(g)))return false}
  else if(g.challengeKey!==undefined)return false;
  if(g.mode==='hardcore'&&(g.hints!==0||(g.hintDepth||0)!==0||g.mistakes>1))return false;
  if(g.mode==='timed'&&(!uint(g.activeMs,C.LIMITS[g.difficulty]*1000)||g.elapsed!==Math.floor(g.activeMs/1000)))return false;
  if(g.mode!=='timed'&&g.activeMs!==undefined)return false;
 }else if(g.challengeKey!==undefined||g.activeMs!==undefined)return false;
 if(!validDepth(g.hintDepth,g.values))return false;
 if(!g.puzzle.every((v,i)=>!v||v===g.values[i])||!g.notes.every((n,i)=>!g.values[i]||n===0))return false;
 if(![-1,...Array.from({length:81},(_,i)=>i)].includes(g.selected)||typeof g.notesMode!=='boolean'||typeof g.done!=='boolean'||typeof g.won!=='boolean')return false;
 if(g.won!==g.values.every((v,i)=>v===g.solution[i])||g.won&&!g.done)return false;
 if(g.mode!==undefined){
  const end=outcome(g,{});
  if(g.done?(end!==(g.won?'win':'lose')):end!==null)return false;
 }
 if(!Array.isArray(g.undo)||!Array.isArray(g.redo)||g.undo.length>MAX_HISTORY||g.redo.length>MAX_HISTORY)return false;
 const snapOk=s=>s&&array81(s.values)&&notes81(s.notes)&&g.puzzle.every((v,i)=>!v||v===s.values[i])&&s.notes.every((n,i)=>!s.values[i]||n===0)&&uint(s.mistakes)&&uint(s.hints)&&validDepth(s.hintDepth,s.values);
 if(!g.undo.every(snapOk)||!g.redo.every(snapOk))return false;
 return !deep||(validPuzzle(g.puzzle,g.solution)&&g.puzzle.includes(0)&&(g.source!=='custom'||customGrade(g.puzzle,g.solution)===g.difficulty));
}
function validCustomStats(s){
 if(!s||!uint(s.completed)||!uint(s.seconds)||!uint(s.mistakes)||!uint(s.hints)||!(s.best===null||uint(s.best)))return false;
 if(s.completed===0)return s.best===null&&s.seconds===0&&s.mistakes===0&&s.hints===0;
 return s.best!==null&&s.best<=Math.floor(s.seconds/s.completed);
}
function validStats(s){
 if(!s||!uint(s.completed)||!uint(s.seconds)||!uint(s.mistakes)||!uint(s.hints)||!(s.best===null||uint(s.best))||!s.records||Object.getPrototypeOf(s.records)!==Object.prototype||!Object.keys(s.records).every(x=>E.levels.includes(x)&&s.records[x]&&uint(s.records[x].completed)&&uint(s.records[x].seconds)))return false;
 if(s.custom!==undefined&&!validCustomStats(s.custom))return false;
 const rows=Object.values(s.records);
 if(rows.reduce((n,r)=>n+r.completed,0)!==s.completed||rows.reduce((n,r)=>n+r.seconds,0)!==s.seconds)return false;
 if(s.completed===0)return s.best===null&&s.seconds===0&&s.mistakes===0&&s.hints===0;
 return s.best!==null&&s.best<=Math.floor(s.seconds/s.completed);
}
function safeSettings(raw){const v=defaults();if(raw&&typeof raw==='object'){for(const k of Object.keys(v)){if(typeof v[k]==='boolean'&&typeof raw[k]==='boolean')v[k]=raw[k];if(typeof v[k]==='number'&&Number.isFinite(raw[k]))v[k]=Math.max(0,Math.min(1,raw[k]));}if(raw.lang==='es')v.lang='es';}return v}
function validateStore(v,deep=true){
 if(!v||v.version!==VERSION||typeof v.active!=='string'||!v.profiles||Array.isArray(v.profiles)||Object.getPrototypeOf(v.profiles)!==Object.prototype)return null;
 const ids=Object.keys(v.profiles);if(!ids.length||ids.length>12||!ids.includes(v.active))return null;
 const profiles={};for(const id of ids){if(!/^p[0-9a-z]{1,20}$/.test(id))return null;const x=v.profiles[id];if(!x||x.id!==id||typeof x.name!=='string'||x.name.trim().length<1||x.name.length>28||!validStats(x.stats))return null;
 if(x.game!==null&&!validGame(x.game,deep))return null;
 profiles[id]={id,name:x.name,settings:safeSettings(x.settings),stats:x.stats,game:x.game};
 if(x.challengeBook!==undefined){if(!validBook(x.challengeBook,x.game,deep))return null;profiles[id].challengeBook=x.challengeBook}
 else if(x.game&&C.KINDS.includes(x.game.mode))return null;
 if(x.modeStats!==undefined){if(!validModeStats(x.modeStats))return null;profiles[id].modeStats=x.modeStats}
 if(x.academy!==undefined){
  if(!Array.isArray(x.academy)||x.academy.length>lessonIds.size||new Set(x.academy).size!==x.academy.length||!x.academy.every(id=>lessonIds.has(id)))return null;
  profiles[id].academy=x.academy.slice();
 }}
 return {version:VERSION,active:v.active,profiles};
}
function current(store){return store.profiles[store.active]}
function parse(s){try{return validateStore(JSON.parse(s));}catch{return null}}
function load(storage){
 let a=null,b=null,primary=null,backup=null,unavailable=false;
 try{primary=storage.getItem(KEY);a=parse(primary);if(!a){backup=storage.getItem(BACKUP);b=parse(backup);}}catch{unavailable=true}
 return {store:a||b||createStore(),recovered:!a&&!!b,damaged:!a&&!b&&(primary!==null||backup!==null),unavailable};
}
function rawRecovery(storage){
 try{return JSON.stringify({format:'ROYAL-STUDY-RECOVERY-RAW',primary:storage.getItem(KEY),previous:storage.getItem(BACKUP)})}catch{return ''}
}
function save(storage,store){
 try{
  if(!validateStore(store))return false;
  const serialized=JSON.stringify(store),old=storage.getItem(KEY),previous=storage.getItem(BACKUP);
  const oldValid=!!parse(old),previousValid=!!parse(previous);
  // Even an unchanged valid primary must repair a missing/damaged fallback.
  if(old===serialized){if(!previousValid)storage.setItem(BACKUP,serialized);return true;}
  const seedFallback=!oldValid&&!previousValid;
  if(oldValid&&previous!==old)storage.setItem(BACKUP,old);
  else if(seedFallback)storage.setItem(BACKUP,serialized);
  try{storage.setItem(KEY,serialized)}catch(error){
   // On failed initial/explicit restore, keep original unreadable bytes if possible.
   if(seedFallback){try{if(previous===null)storage.removeItem(BACKUP);else storage.setItem(BACKUP,previous)}catch{}}
   return false;
  }
  return true;
 }catch{return false}
}
function exportBackup(store){if(!validateStore(store))throw new Error('invalid store');const payload=JSON.stringify(store);const raw=JSON.stringify({format:'ROYAL-STUDY',version:1,checksum:E.hash(payload).toString(16),payload});if(raw.length>MAX_BACKUP_RAW)throw new Error('backup exceeds supported archive size');return raw}
function importBackup(raw){try{if(typeof raw!=='string'||raw.length>MAX_BACKUP_RAW)return null;const wrap=JSON.parse(raw);if(wrap.format!=='ROYAL-STUDY'||wrap.version!==1||typeof wrap.payload!=='string'||E.hash(wrap.payload).toString(16)!==wrap.checksum)return null;return validateStore(JSON.parse(wrap.payload));}catch{return null}}
function newProfile(store,name){name=String(name).trim().slice(0,28);if(!name||Object.keys(store.profiles).length>=12)return false;let i=1;while(store.profiles['p'+i.toString(36)])i++;const id='p'+i.toString(36);store.profiles[id]={id,name,settings:defaults(),stats:emptyStats(),game:null};store.active=id;return true}
function gameFrom(g){return {puzzle:g.puzzle.slice(),solution:g.solution.slice(),values:g.puzzle.slice(),notes:Array(81).fill(0),selected:g.puzzle.indexOf(0),difficulty:g.difficulty,seed:g.seed>>>0,elapsed:0,mistakes:0,hints:0,hintDepth:0,notesMode:false,undo:[],redo:[],done:false,won:false}}
const blankBook=()=>({highwater:null,pending:{},wins:{}});
const blankArchive=()=>({completed:0,seconds:0,best:null,mistakes:0,hints:0,through:null});
const modeTotals=()=>({completed:0,failed:0,seconds:0,best:null,mistakes:0,hints:0});
const plainObject=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
function validModeStats(s){
 if(!plainObject(s)||Object.keys(s).some(k=>!['timed','relaxation','hardcore'].includes(k)))return false;
 return Object.entries(s).every(([k,r])=>validCustomStats(r)&&uint(r.failed)&&(k!=='hardcore'||r.hints===0));
}
function descriptorId(id){
 if(typeof id!=='string')return null;const [kind,key,extra]=id.split(':');return extra===undefined?C.describe(kind,key):null;
}
function validBook(book,active,deep){
 if(!plainObject(book)||!(book.highwater===null||C.validDay(book.highwater))||!plainObject(book.pending)||!plainObject(book.wins))return false;
 const pending=Object.entries(book.pending),wins=Object.entries(book.wins);
 if(pending.length>MAX_PENDING||wins.length>MAX_WINS)return false;
 if(book.archived!==undefined){
  if(!plainObject(book.archived)||Object.keys(book.archived).some(k=>!C.KINDS.includes(k)))return false;
  for(const [kind,r] of Object.entries(book.archived)){
   if(!validCustomStats(r)||!r.completed||!C.describe(kind,r.through)||!book.highwater||r.through>book.highwater)return false;
  }
 }
 const all=[...pending,...wins];
 if(all.length&&book.highwater===null)return false;
 const keyAllowed=d=>d&&d.key<=book.highwater;
 for(const [id,g] of pending){
  const d=descriptorId(id);if(!keyAllowed(d)||Object.prototype.hasOwnProperty.call(book.wins,id)||!validGame(g,deep)||g.done||g.mode!==d.kind||g.challengeKey!==d.key)return false;
 }
 for(const [id,r] of wins){
  const d=descriptorId(id);if(!keyAllowed(d)||!plainObject(r)||!uint(r.elapsed,31536000)||!uint(r.mistakes)||!uint(r.hints))return false;
 }
 if(active&&C.KINDS.includes(active.mode)){
  const d=C.describe(active.mode,active.challengeKey),win=book.wins[d?.id];
  if(!keyAllowed(d)||Object.prototype.hasOwnProperty.call(book.pending,d.id)||active.won!==!!win)return false;
  if(win&&(win.elapsed!==active.elapsed||win.mistakes!==active.mistakes||win.hints!==active.hints))return false;
 }
 return true;
}
const copy=x=>JSON.parse(JSON.stringify(x));
function bookOf(p){return p.challengeBook||blankBook()}
function challengeOverview(p,now=Date.now()){
 const b=bookOf(p),today=C.day(now),rollback=!today||!!b.highwater&&today<b.highwater;
 const active=p.game&&C.KINDS.includes(p.game.mode)&&!p.game.done?p.game:null;
 const pending=Object.entries(b.pending).map(([id,g])=>({id,kind:g.mode,key:g.challengeKey,elapsed:g.elapsed}));
 if(active)pending.push({id:active.mode+':'+active.challengeKey,kind:active.mode,key:active.challengeKey,elapsed:active.elapsed,active:true});
 return {today,rollback,highwater:b.highwater,pending:pending.sort((a,b)=>b.key.localeCompare(a.key)),current:C.KINDS.map(kind=>{const d=C.current(kind,now);return d&&{...d,win:b.wins[d.id]||null,inProgress:pending.some(x=>x.id===d.id)}}).filter(Boolean),atCapacity:!!active&&Object.keys(b.pending).length>=MAX_PENDING,archiveLimit:MAX_WINS};
}
// The UI operates on a cloned profile/store; state is mutated only after the
// destination puzzle is valid and archive capacity has been checked.
function switchGame(p,next){
 if(!validGame(next)||next.done)return false;
 const old=p.game,b=bookOf(p),nextId=C.KINDS.includes(next.mode)?next.mode+':'+next.challengeKey:null;
 const oldId=old&&C.KINDS.includes(old.mode)&&!old.done?old.mode+':'+old.challengeKey:null;
 if(nextId&&Object.prototype.hasOwnProperty.call(b.wins,nextId))return false;
 if(nextId&&!b.highwater)return false;
 if(nextId===oldId&&nextId)return true;
 const nextPending=nextId&&b.pending[nextId];
 if(oldId&&Object.keys(b.pending).length-(nextPending?1:0)>=MAX_PENDING)return false;
 if(oldId||nextId){
  const updated={...b,pending:{...b.pending},wins:{...b.wins}};
  if(nextId)delete updated.pending[nextId];
  if(oldId)updated.pending[oldId]=copy(old);
  if(!validBook(updated,next,true))return false;
  p.challengeBook=updated;
 }
 p.game=next;return true;
}
function openChallenge(p,kind,now=Date.now(),resumeKey=null){
 const b=bookOf(p),today=C.day(now),d=resumeKey===null?C.current(kind,now):C.describe(kind,resumeKey);
 if(!d)return {ok:false,error:'clock'};
 if(p.game&&!p.game.done&&p.game.mode===kind&&p.game.challengeKey===d.key)return {ok:true,resumed:true};
 if(b.pending[d.id])return switchGame(p,copy(b.pending[d.id]))?{ok:true,resumed:true}:{ok:false,error:'capacity'};
 if(resumeKey!==null&&C.current(kind,now)?.id!==d.id)return {ok:false,error:'expired'};
 if(!today||b.highwater&&today<b.highwater)return {ok:false,error:'clock'};
 if(b.wins[d.id])return {ok:false,error:'completed'};
 if(b.archived?.[kind]?.through&&d.key<=b.archived[kind].through)return {ok:false,error:'expired'};
 let next;try{next={...createGame(C.puzzle(d)),mode:kind,challengeKey:d.key}}catch{return {ok:false,error:'generation'}};
 const changed={...p,challengeBook:{...b,highwater:today,pending:{...b.pending},wins:{...b.wins}}};
 if(!switchGame(changed,next))return {ok:false,error:'capacity'};
 p.game=changed.game;p.challengeBook=changed.challengeBook;return {ok:true,resumed:false};
}
function createModeGame(mode,g){
 if(!['timed','relaxation','hardcore'].includes(mode))throw new Error('invalid mode');
 return {...createGame(g),mode,...(mode==='timed'?{activeMs:0}:{})};
}
function policy(g,settings={}){
 const mode=g?.mode;
 return {timer:mode==='timed'?true:mode==='relaxation'?false:!!settings.timer,
 limit:mode==='hardcore'?1:mode?null:(settings.mistakeLimit?3:null),
 hints:mode!=='hardcore',undo:mode!=='hardcore',timeLimit:mode==='timed'?C.LIMITS[g.difficulty]:null};
}
function tick(g,seconds){
 if(!g||g.done||!uint(seconds,31536000))return false;
 if(g.mode==='timed')return tickMs(g,seconds*1000);g.elapsed=Math.min(31536000,g.elapsed+seconds);return true;
}
function tickMs(g,ms){
 if(!g||g.done||g.mode!=='timed'||!uint(ms,31536000000))return false;
 g.activeMs=Math.min(policy(g).timeLimit*1000,g.activeMs+ms);g.elapsed=Math.floor(g.activeMs/1000);return true;
}
function createGame(g){if(!validPuzzle(g.puzzle,g.solution)||!g.puzzle.includes(0)||!E.levels.includes(g.difficulty))throw new Error('invalid generated puzzle');return gameFrom(g)}
function createCustomGame(g){
 if(!g||!validPuzzle(g.puzzle,g.solution)||!g.puzzle.includes(0)||customGrade(g.puzzle,g.solution)!==g.difficulty)throw new Error('invalid custom puzzle');
 return {...gameFrom({...g,seed:E.hash(g.puzzle.join(''))}),source:'custom'};
}
function recordLesson(store,lesson){
 if(!lessonIds.has(lesson))return false;
 const p=current(store);const old=p.academy||[];
 if(old.includes(lesson))return false;
 p.academy=[...old,lesson];return true;
}
const bit=v=>1<<(v-1);
function snapshot(g){return {values:g.values.slice(),notes:g.notes.slice(),mistakes:g.mistakes,hints:g.hints,hintDepth:g.hintDepth||0}}
function record(g){g.undo.push(snapshot(g));if(g.undo.length>MAX_HISTORY)g.undo.shift();g.redo=[]}
function restore(g,s){g.values=s.values.slice();g.notes=s.notes.slice();g.hintDepth=s.hintDepth||0}
function undo(g){if(!g||g.done||!policy(g).undo||(g.mode&&outcome(g,{}))||!g.undo.length)return false;g.redo.push(snapshot(g));if(g.redo.length>MAX_HISTORY)g.redo.shift();restore(g,g.undo.pop());return true}
function redo(g){if(!g||g.done||!policy(g).undo||(g.mode&&outcome(g,{}))||!g.redo.length)return false;g.undo.push(snapshot(g));restore(g,g.redo.pop());return true}
function peers(i,j){return i!==j&&(i/9|0)===(j/9|0)||i!==j&&i%9===j%9||i!==j&&Math.floor(i/27)===Math.floor(j/27)&&Math.floor(i%9/3)===Math.floor(j%9/3)}
function edit(g,v,settings,forcePlace=false){
 const i=g?.selected;
 if(!g||g.done||(g.mode&&outcome(g,settings))||!Number.isInteger(v)||v<0||v>9||i<0||i>80||g.puzzle[i])return false;
 if(!forcePlace&&g.notesMode&&v>0){if(g.values[i])return false;record(g);g.notes[i]^=bit(v);return true;}
 if(g.values[i]===v&&g.notes[i]===0)return false;
 record(g);g.values[i]=v;g.notes[i]=0;g.hintDepth=0;
 if(v&&v!==g.solution[i])g.mistakes++;
 if(v&&settings.noteClear)for(let j=0;j<81;j++)if(peers(i,j))g.notes[j]&=~bit(v);
 return true;
}
function autoNotes(g){if(!g||g.done||!policy(g).hints||(g.mode&&outcome(g,{})))return false;const masks=E.logicalCandidates(g.values,g.hintDepth||0);if(!masks)return false;record(g);g.notes=masks;return true}
function erase(g,s){return edit(g,0,s,true)}
function outcome(g,s){const rules=policy(g,s);
 if(rules.timeLimit!==null&&g.elapsed>=rules.timeLimit)return 'lose';
 if(g.values.every((v,i)=>v===g.solution[i]))return 'win';
 if(rules.limit!==null&&g.mistakes>=rules.limit)return 'lose';return null}
function finish(p,result){const g=p.game;if(!g||g.done||!['win','lose'].includes(result)||outcome(g,p.settings)!==result)return false;if(C.KINDS.includes(g.mode)){
  const d=C.describe(g.mode,g.challengeKey),b=bookOf(p);
  if(result!=='win'||!d||!b.highwater||b.wins[d.id])return false;
  const wins={...b.wins,[d.id]:{elapsed:g.elapsed,mistakes:g.mistakes,hints:g.hints}},updated={...b,wins,...(b.archived?{archived:{...b.archived}}:{})};
  while(Object.keys(wins).length>MAX_WINS){
   const oldest=Object.keys(wins).filter(id=>id!==d.id).sort((a,b)=>a.split(':')[1].localeCompare(b.split(':')[1])||a.localeCompare(b))[0];
   const drop=descriptorId(oldest),r=wins[oldest];if(!drop)return false;
   const archived=updated.archived||(updated.archived={...b.archived});
   // A fresh object avoids mutating the caller's previously stored aggregate.
   const agg={...(archived[drop.kind]||blankArchive())};agg.completed++;agg.seconds+=r.elapsed;agg.mistakes+=r.mistakes;agg.hints+=r.hints;
   agg.best=agg.best===null?r.elapsed:Math.min(agg.best,r.elapsed);agg.through=agg.through===null||drop.key>agg.through?drop.key:agg.through;
   archived[drop.kind]=agg;delete wins[oldest];
  }
  p.challengeBook=updated;
  g.done=true;g.won=true;return true;
 }
 if(g.mode){
  const totals=p.modeStats||(p.modeStats={});const s=totals[g.mode]||(totals[g.mode]=modeTotals());
  g.done=true;g.won=result==='win';
  if(!g.won){s.failed++;return true}
  s.completed++;s.seconds+=g.elapsed;s.best=s.best===null?g.elapsed:Math.min(s.best,g.elapsed);s.mistakes+=g.mistakes;s.hints+=g.hints;return true;
 }
 g.done=true;g.won=result==='win';if(g.won){
 const s=g.source==='custom'?(p.stats.custom||(p.stats.custom=customStatDefaults())):p.stats;
 s.completed++;s.seconds+=g.elapsed;s.best=s.best===null?g.elapsed:Math.min(s.best,g.elapsed);s.mistakes+=g.mistakes;s.hints+=g.hints;
 if(g.source!=='custom'){const old=s.records[g.difficulty]||(s.records[g.difficulty]={completed:0,seconds:0});old.completed++;old.seconds+=g.elapsed;}
 }return true}
function applyDeduction(g,h,s){
 if(!g||g.done||!h||!policy(g).hints||(g.mode&&outcome(g,s)))return false;
 const expected=E.hint(g.values,g.hintDepth||0);
 if(!expected||JSON.stringify(expected)!==JSON.stringify(h))return false;
 if(h.kind==='place'&&h.value===g.solution[h.index]&&!g.values[h.index]){
  g.selected=h.index;if(!edit(g,h.value,s,true))return false;g.hints++;return true;
 }
 if(h.kind==='eliminate'){
  const masks=E.logicalCandidates(g.values,(g.hintDepth||0)+1);
  if(!masks)return false;
  record(g);
  for(const o of h.eliminations)g.notes[o.index]=g.notes[o.index]?g.notes[o.index]&masks[o.index]:masks[o.index];
  g.hintDepth=(g.hintDepth||0)+1;g.hints++;return true;
 }
 return false;
}
return {KEY,BACKUP,createStore,load,rawRecovery,save,current,newProfile,validateStore,validGame,exportBackup,importBackup,createGame,createCustomGame,createModeGame,challengeOverview,openChallenge,switchGame,policy,tick,tickMs,recordLesson,edit,undo,redo,erase,autoNotes,outcome,finish,applyDeduction,peers,bit}
});
