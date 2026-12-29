/* Premium Sudoku — original studio Classic engine. Pure JS, no dependencies.
 * Adaptation of the studio's prior bit-mask/MRV solver approach; new validation,
 * logical deduction, strategy rating and reproducible generator.
 * Scope: Classic 9x9. No claim to support unimplemented constraints/variants.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Engine=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const FULL=511,N=81;
const indices=Array.from({length:N},(_,i)=>i);
const rOf=i=>Math.floor(i/9),cOf=i=>i%9,bOf=i=>Math.floor(rOf(i)/3)*3+Math.floor(cOf(i)/3);
const units=[...Array.from({length:9},(_,r)=>Array.from({length:9},(_,c)=>r*9+c)),...Array.from({length:9},(_,c)=>Array.from({length:9},(_,r)=>r*9+c)),...Array.from({length:9},(_,b)=>Array.from({length:9},(_,k)=>(Math.floor(b/3)*3+Math.floor(k/3))*9+(b%3)*3+k%3))];
const memberships=indices.map(i=>[rOf(i),9+cOf(i),18+bOf(i)]);
const peers=indices.map(i=>[...new Set(memberships[i].flatMap(u=>units[u]))].filter(j=>j!==i));
const peerSet=peers.map(p=>new Set(p));
const countBits=m=>{let n=0;while(m){m&=m-1;n++}return n;};
const bit=v=>1<<(v-1);
const digits=m=>{const a=[];for(let v=1;v<=9;v++)if(m&bit(v))a.push(v);return a};
const shape=board=>Array.isArray(board)&&board.length===81&&indices.every(i=>Number.isInteger(board[i])&&board[i]>=0&&board[i]<=9);
function masks(board) {
 if(!shape(board))return null;
 const rows=Array(27).fill(0);
 for(const i of indices){const v=board[i];if(v===0)continue;const m=bit(v);for(const u of memberships[i]){if(rows[u]&m)return null;rows[u]|=m;}}
 return rows;
}
function validBoard(board){return masks(board)!==null}
function isComplete(board){return validBoard(board)&&board.every(v=>v!==0)}
function candidates(board,index){if(!Number.isInteger(index)||index<0||index>=81)return [];const used=masks(board);if(!used||board[index])return [];return digits(FULL&~memberships[index].reduce((m,u)=>m|used[u],0))}
function hash(s){let h=2166136261;for(const ch of String(s)){h=Math.imul(h^ch.charCodeAt(0),16777619)}return h>>>0}
function seeded(seed){let a=typeof seed==='number'&&Number.isFinite(seed)?seed>>>0:hash(seed);return ()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(xs,rng){for(let i=xs.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]]}return xs}
function countSolutions(board,limit=2,budget=300000,rng=null){
 const used=masks(board);
 if(!used)return {count:0,aborted:false,solution:null,nodes:0};
 if(!Number.isInteger(limit)||limit<1||limit>20||!Number.isInteger(budget)||budget<1)throw new RangeError('invalid solve limit or budget');
 const a=board.slice();let count=0,solution=null,nodes=0,aborted=false;
 const cand=i=>FULL&~(used[memberships[i][0]]|used[memberships[i][1]]|used[memberships[i][2]]);
 function rec(){
  if(++nodes>budget){aborted=true;return}
  let best=-1,bestMask=0,bestCount=10;
  for(const i of indices){if(a[i])continue;const m=cand(i),n=countBits(m);if(!n)return;
   if(n<bestCount){best=i;bestMask=m;bestCount=n;if(n===1)break}}
  if(best<0){count++;if(solution===null)solution=a.slice();return}
  const choices=digits(bestMask);if(rng)shuffle(choices,rng);
  for(const v of choices){const b=bit(v);a[best]=v;for(const u of memberships[best])used[u]|=b;
   rec();for(const u of memberships[best])used[u]&=~b;a[best]=0;if(count>=limit||aborted)return}
 }
 rec();return {count,aborted,solution,nodes};
}
const levels=['beginner','easy','medium','hard'];
const rank={'naked-single':0,'hidden-single':1,'pointing':2,'claiming':2,'naked-pair':2,'hidden-pair':2,'naked-triple':3,'hidden-triple':3,'x-wing':3,'xy-wing':3,'swordfish':3};
const labels={
 'naked-single':['Naked single','Single desnudo'],'hidden-single':['Hidden single','Single oculto'],
 'pointing':['Pointing candidates','Candidatos apuntadores'],'claiming':['Box-line reduction','Reducción bloque-línea'],
 'naked-pair':['Naked pair','Par desnudo'],'hidden-pair':['Hidden pair','Par oculto'],
 'naked-triple':['Naked triple','Trío desnudo'],'hidden-triple':['Hidden triple','Trío oculto'],
 'x-wing':['X-Wing','X-Wing'],'xy-wing':['XY-Wing','XY-Wing'],'swordfish':['Swordfish','Swordfish']
};
const loc=i=>['r'+(rOf(i)+1)+'c'+(cOf(i)+1),'f'+(rOf(i)+1)+'c'+(cOf(i)+1)];
const unitName=u=>u<9?['row '+(u+1),'fila '+(u+1)]:u<18?['column '+(u-8),'columna '+(u-8)]:['box '+(u-17),'bloque '+(u-17)];
const sortedUnique=a=>[...new Set(a)].sort((x,y)=>x-y);
function placeStep(i,v,t,why,cells){
 return {kind:'place',index:i,value:v,technique:t,techniqueLabel:{en:labels[t][0],es:labels[t][1]},rationale:{en:why[0],es:why[1]},cells:sortedUnique(cells),eliminations:[]};
}
function eliminateStep(t,cells,changes,why){
 const map=new Map();for(const {index,values} of changes){if(values.length)map.set(index,sortedUnique([...(map.get(index)||[]),...values]))}
 const eliminations=[...map].sort((a,b)=>a[0]-b[0]).map(([index,values])=>({index,values}));
 if(!eliminations.length)return null;
 return {kind:'eliminate',index:eliminations[0].index,value:eliminations[0].values[0],technique:t,techniqueLabel:{en:labels[t][0],es:labels[t][1]},rationale:{en:why[0],es:why[1]},cells:sortedUnique(cells),eliminations};
}
function combos(list,k,fn,start=0,prefix=[]){
 if(!k)return fn(prefix)||null;
 for(let j=start;j<=list.length-k;j++){const result=combos(list,k-1,fn,j+1,[...prefix,list[j]]);if(result)return result;}return null;
}
function initial(board){
 const used=masks(board);if(!used)return null;
 return {board:board.slice(),cm:indices.map(i=>board[i]?0:FULL&~memberships[i].reduce((m,u)=>m|used[u],0))};
}
function next(state) {
 const {board:a,cm:m}=state;
 if(!validBoard(a)||indices.some(i=>!a[i]&&!m[i]))return null;
 // Every returned step is a deduction from current legal candidates, not an answer reveal.
 for(const i of indices)if(!a[i]&&countBits(m[i])===1){
   const v=digits(m[i])[0],at=loc(i);
   return placeStep(i,v,'naked-single',[at[0]+' has only one legal candidate: '+v+'.',at[1]+' tiene un único candidato legal: '+v+'.'],[i,...peers[i].filter(j=>a[j])]);
 }
 for(let u=0;u<27;u++){
   const cells=units[u];
   for(let v=1;v<=9;v++){const d=bit(v),spots=cells.filter(i=>!a[i]&&(m[i]&d));if(spots.length!==1)continue;
    if(cells.some(i=>a[i]===v))continue;
    const i=spots[0],at=loc(i),nm=unitName(u);return placeStep(i,v,'hidden-single',[v+' can only go in '+at[0]+' within '+nm[0]+'.',v+' solo puede ir en '+at[1]+' dentro de '+nm[1]+'.'],cells);}
 }
 // Pointing (box to row/column) and claiming (row/column to box).
 for(let b=0;b<9;b++)for(let v=1;v<=9;v++){
   const d=bit(v),spot=units[18+b].filter(i=>m[i]&d);
   if(spot.length<2)continue;
   for(const axis of [rOf,cOf]){
    if(!spot.every(i=>axis(i)===axis(spot[0])))continue;
    const u=(axis===rOf?0:9)+axis(spot[0]),nm=unitName(u);
    const changes=units[u].filter(i=>bOf(i)!==b&&(m[i]&d)).map(index=>({index,values:[v]}));
    const st=eliminateStep('pointing',spot,changes,['All '+v+' candidates in box '+(b+1)+' share '+nm[0]+'. Remove '+v+' outside the box in that line.','Todos los candidatos '+v+' del bloque '+(b+1)+' están en la '+nm[1]+'. Elimina '+v+' fuera del bloque en esa línea.']);if(st)return st;
   }
 }
 for(let u=0;u<18;u++)for(let v=1;v<=9;v++){
   const d=bit(v),spot=units[u].filter(i=>m[i]&d);if(spot.length<2||!spot.every(i=>bOf(i)===bOf(spot[0])))continue;
   const b=bOf(spot[0]),nm=unitName(u);
   const changes=units[18+b].filter(i=>!units[u].includes(i)&&(m[i]&d)).map(index=>({index,values:[v]}));
   const st=eliminateStep('claiming',spot,changes,['All '+v+' candidates in '+nm[0]+' are in box '+(b+1)+'. Remove '+v+' from the rest of that box.','Todos los candidatos '+v+' de la '+nm[1]+' están en el bloque '+(b+1)+'. Elimina '+v+' del resto del bloque.']);if(st)return st;
 }
 for(const k of [2,3]){
  for(let u=0;u<27;u++){
   const cells=units[u],nm=unitName(u),small=cells.filter(i=>!a[i]&&countBits(m[i])>=2&&countBits(m[i])<=k);
   let st=combos(small,k,set=>{
    const union=set.reduce((z,i)=>z|m[i],0);if(countBits(union)!==k)return null;
    const ds=digits(union),chg=cells.filter(i=>!set.includes(i)&&(m[i]&union)).map(index=>({index,values:digits(m[index]&union)}));
    return eliminateStep(k===2?'naked-pair':'naked-triple',set,chg,[k+' cells in '+nm[0]+' share only '+ds.join(', ')+'. Those digits cannot occur elsewhere in this unit.','Hay '+k+' celdas en '+nm[1]+' que comparten solo '+ds.join(', ')+'. Esos números no pueden estar en otras celdas de la unidad.']);
   });if(st)return st;
   const ds=digits(FULL).filter(v=>{const spots=cells.filter(i=>m[i]&bit(v));return spots.length>=2&&spots.length<=k});
   st=combos(ds,k,set=>{
    const union=set.reduce((z,v)=>z|bit(v),0),spots=cells.filter(i=>m[i]&union);if(spots.length!==k)return null;
    const chg=spots.filter(index=>m[index]&~union).map(index=>({index,values:digits(m[index]&~union)}));
    return eliminateStep(k===2?'hidden-pair':'hidden-triple',spots,chg,[set.join(', ')+' only occur in '+k+' cells of '+nm[0]+'. Remove other candidates from those cells.',set.join(', ')+' solo aparecen en '+k+' celdas de '+nm[1]+'. Elimina los otros candidatos de esas celdas.']);
   });if(st)return st;
  }
 }
 // Fish on rows and columns; a cover of k cross-lines for k base lines locks the digit.
 for(const k of [2,3])for(const byRow of [true,false])for(let v=1;v<=9;v++){
   const d=bit(v),base=byRow?rOf:cOf,cross=byRow?cOf:rOf,offset=byRow?0:9;
   const lines=Array.from({length:9},(_,u)=>({u,spots:units[offset+u].filter(i=>m[i]&d)})).filter(o=>o.spots.length>=2&&o.spots.length<=k);
   const st=combos(lines,k,ls=>{
    const cells=ls.flatMap(o=>o.spots),cover=sortedUnique(cells.map(cross));if(cover.length!==k)return null;
    const bases=ls.map(o=>o.u),chg=indices.filter(i=>!bases.includes(base(i))&&cover.includes(cross(i))&&(m[i]&d)).map(index=>({index,values:[v]}));
    const t=k===2?'x-wing':'swordfish';return eliminateStep(t,cells,chg,[labels[t][0]+': '+v+' in '+k+' '+(byRow?'rows':'columns')+' occupies exactly '+k+' shared cross-lines. Remove '+v+' from other cells on those cross-lines.',labels[t][1]+': '+v+' en '+k+' '+(byRow?'filas':'columnas')+' ocupa exactamente '+k+' líneas cruzadas. Elimina '+v+' de las demás celdas de esas líneas.']);
   });if(st)return st;
 }
 // XY-wing: two bivalue peers of a bivalue pivot share the same non-pivot digit.
 const two=indices.filter(i=>countBits(m[i])===2);
 for(const p of two){
   const wings=two.filter(w=>w!==p&&peerSet[p].has(w)&&countBits(m[w]&m[p])===1);
   const st=combos(wings,2,([a,b])=>{
    const pa=m[a]&m[p],pb=m[b]&m[p],z=m[a]&m[b]&~m[p];
    if(pa===pb||countBits(z)!==1)return null;
    const v=digits(z)[0],chg=peers[a].filter(i=>i!==p&&i!==b&&peerSet[b].has(i)&&(m[i]&z)).map(index=>({index,values:[v]}));
    return eliminateStep('xy-wing',[p,a,b],chg,['XY-Wing: regardless of the pivot choice, one wing must take '+v+'. Remove it from cells seeing both wings.','XY-Wing: el pivote obliga a que una de las alas tome '+v+'. Elimínalo de las celdas comunes a ambas alas.']);
   });if(st)return st;
 }
 return null;
}
function applyStep(state,s){
 if(s.kind==='place'){
   if(state.board[s.index]||!(state.cm[s.index]&bit(s.value)))return false;
   state.board[s.index]=s.value;state.cm[s.index]=0;for(const p of peers[s.index])state.cm[p]&=~bit(s.value);
 }else{
   for(const e of s.eliminations)for(const v of e.values)state.cm[e.index]&=~bit(v);
 }
 return !indices.some(i=>!state.board[i]&&!state.cm[i])&&validBoard(state.board);
}
function analyze(board,includeSteps=false){
 const state=initial(board),techniques={},steps=[];let maxRank=0,maxTechnique='naked-single',valid=!!state,stepCount=0,placements=0,eliminated=0;
 if(state){for(let n=0;n<729&&!isComplete(state.board);n++){const s=next(state);if(!s)break;
   ++stepCount;techniques[s.technique]=(techniques[s.technique]||0)+1;
   if(rank[s.technique]>maxRank){maxRank=rank[s.technique];maxTechnique=s.technique;}
   if(s.kind==='place')placements++;else eliminated+=s.eliminations.reduce((n,e)=>n+e.values.length,0);
   if(includeSteps)steps.push(s);
   if(!applyStep(state,s)){valid=false;break;}
 }}
 const solved=!!(valid&&state&&isComplete(state.board));
 const out={valid,solved,difficulty:solved?levels[maxRank]:'unrated',stepCount,placements,eliminated,techniques,maxTechnique:stepCount?maxTechnique:null,solution:solved?state.board.slice():null};
 out.steps=includeSteps?steps:stepCount;return out;
}
// Replay a deterministic prefix of verified eliminations on the same board.
 // Manual pencil notes are never used as logical constraints.
function eliminationState(board,depth){
 if(!Number.isInteger(depth)||depth<0||depth>729)return null;
 const s=initial(board);if(!s)return null;
 for(let n=0;n<depth;n++){const h=next(s);if(!h||h.kind!=='eliminate'||!applyStep(s,h))return null;}
 return s;
}
function hint(board,depth=0){const s=eliminationState(board,depth);if(!s)return null;const consistency=countSolutions(board,1,90000);return !consistency.aborted&&consistency.count>0?next(s):null}
function logicalCandidates(board,depth=0){const s=eliminationState(board,depth);return s?s.cm.slice():null}
// Generate from randomized exact solution (MRV), then remove clues only after
// proving uniqueness. Clue count is a search heuristic, never a rating.
function randomSolution(rng){return countSolutions(Array(81).fill(0),1,300000,rng).solution}
const TARGET={beginner:38,easy:50,medium:55,hard:59};
function attempt(level,rng){
 const solution=randomSolution(rng);if(!solution)return null;
 const puzzle=solution.slice();let removed=0,best=null;
 for(const i of shuffle(indices.slice(),rng)){
   const before=puzzle[i];puzzle[i]=0;
   const res=countSolutions(puzzle,2,90000);
   if(res.aborted||res.count!==1){puzzle[i]=before;continue;}
   removed++;
   // Analyze only after a meaningful number of clues has been removed; stop
   // when the requested strategy is observed, never substitute a blank target.
   const start=level==='beginner'?TARGET[level]:level==='easy'?39:level==='medium'?44:48;
   if(removed>=start){
    const analysis=analyze(puzzle);
    if(analysis.solved&&analysis.difficulty===level){
      best={puzzle:puzzle.slice(),solution:solution.slice(),analysis};
      if(removed>=TARGET[level])return best;
    }
    if(!analysis.solved&&removed>=54)break;
   }
 }
 return best;
}
function generate(level='easy',seed=0){
 if(!levels.includes(level))throw new RangeError('Unsupported Classic difficulty: '+level);
 const normalized=typeof seed==='number'&&Number.isFinite(seed)?seed>>>0:hash(seed);
 const rng=seeded(normalized);
 let chosen=null;
 for(let a=0;a<6&&!chosen;a++)chosen=attempt(level,rng);
 // Deterministic fallback seed families are independently found and source
 // generated, not imported puzzles. If still unavailable fail explicitly,
 // rather than silently giving an incorrectly labelled puzzle.
 if(!chosen){
   // This library-free seed was independently found by the same generator.
   // A Sudoku automorphism retains exact uniqueness while providing a new
   // seeded arrangement; we also recheck the order-sensitive logical rating.
   const families={beginner:[7,17,42,123],easy:[42,7,1,99],medium:[4,12,14,16,19,22,23,26],hard:[2,17,18,21,25,36,55,57]}[level];
   const fallback=families[normalized%families.length];
   const rng2=seeded(fallback);
   let base=null;for(let i=0;i<6&&!base;i++)base=attempt(level,rng2);
   if(base){
     for(let t=0;t<24&&!chosen;t++){
       const groups=()=>shuffle([0,1,2],rng).flatMap(g=>shuffle([0,1,2],rng).map(i=>g*3+i));
       const rr=groups(),cc=groups(),dd=[0,...shuffle([1,2,3,4,5,6,7,8,9],rng)];
       const flip=rng()<.5;
       const transform=arr=>indices.map(i=>dd[arr[flip?cc[cOf(i)]*9+rr[rOf(i)]:rr[rOf(i)]*9+cc[cOf(i)]]]);
       const puzzle=transform(base.puzzle),solution=transform(base.solution),analysis=analyze(puzzle);
       if(analysis.solved&&analysis.difficulty===level)chosen={puzzle,solution,analysis};
     }
     if(!chosen)chosen=base;
   }
 }
 if(!chosen)throw new Error('Could not generate a verified '+level+' puzzle within the search budget');
 // Always recheck independent exact uniqueness and strategy classification.
 const proof=countSolutions(chosen.puzzle,2,300000);
 if(proof.aborted||proof.count!==1||!chosen.analysis.solved||chosen.analysis.difficulty!==level||proof.solution.join('')!==chosen.solution.join(''))throw new Error('Puzzle verification failed');
 return {puzzle:chosen.puzzle,solution:chosen.solution,difficulty:level,seed:normalized,analysis:chosen.analysis};
}
return Object.freeze({levels:Object.freeze(levels),hash,seeded,validBoard,isComplete,candidates,countSolutions,hint,logicalCandidates,analyze,generate,units:Object.freeze(units.map(u=>Object.freeze(u.slice())))});
});
