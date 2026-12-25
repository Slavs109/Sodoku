/* Original studio module; generalized Sudoku units and sum constraints. */
((root,factory)=>{if(typeof module==='object')module.exports=factory();else root.VariantSudoku=factory()})(globalThis,()=>{
const levels=['easy','medium','hard'];
const range=n=>Array.from({length:n},(_,i)=>i);
function seeded(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(a,rng){for(let i=a.length-1;i>0;i--){let j=rng()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function layout(game,size=4){
 const n=game==='giant'?16:game==='mini'?(size===6?6:4):9, h=n===6?2:Math.sqrt(n), w=n/h, stride=game==='samurai'?21:n;
 const boards=game==='samurai'?[[0,0],[0,12],[6,6],[12,0],[12,12]]:[[0,0]];
 const units=[],boardCells=boards.map(([r,c])=>range(n*n).map(k=>(r+Math.floor(k/n))*stride+c+k%n)),active=[...new Set(boardCells.flat())].sort((a,b)=>a-b);
 for(const cells of boardCells)for(let i=0;i<n;i++){
   units.push(range(n).map(j=>cells[i*n+j]),range(n).map(j=>cells[j*n+i]),range(n).map(j=>cells[(Math.floor(i/(n/w))*h+Math.floor(j/w))*n+(i%(n/w))*w+j%w]));
 }
 const membership=range(stride*stride).map(()=>[]);
 units.forEach((u,j)=>u.forEach(i=>membership[i].push(j)));
 return {n,h,w,stride,boards,boardCells,units,active,membership};
}
function solutionFor(L,rng){
 const {n,h,w,boardCells,stride}=L, out=Array(stride*stride).fill(0);
 const order=boardCells.length===5?[2,0,1,3,4]:[0];
 for(const idx of order){
   const cells=boardCells[idx], rows=shuffle(range(n/h),rng).flatMap(b=>shuffle(range(h),rng).map(r=>b*h+r)),cols=shuffle(range(n/w),rng).flatMap(b=>shuffle(range(w),rng).map(c=>b*w+c));
   const pattern=range(n*n).map(k=>(rows[Math.floor(k/n)]*w+Math.floor(rows[Math.floor(k/n)]/h)+cols[k%n])%n);
   const perm=Array(n).fill(0);
   for(let j=0;j<cells.length;j++)if(out[cells[j]])perm[pattern[j]]=out[cells[j]];
   const rest=shuffle(range(n).map(i=>i+1).filter(v=>!perm.includes(v)),rng);
   for(let j=0;j<n;j++)if(!perm[j])perm[j]=rest.pop();
   cells.forEach((i,j)=>out[i]=perm[pattern[j]]);
 }
 return out;
}
function makeCages(L,solution,rng){
 const available=new Set(L.active),cages=[];
 const neigh=i=>[i>=L.stride?i-L.stride:-1,i+L.stride,i%L.stride?i-1:-1,i%L.stride===L.stride-1?-1:i+1];
 while(available.size){
   const i=shuffle([...available],rng)[0], cells=[i], digits=new Set([solution[i]]);available.delete(i);
   const target=2+(rng()*3|0);
   while(cells.length<target){
      const next=shuffle([...new Set(cells.flatMap(neigh))].filter(j=>available.has(j)&&!digits.has(solution[j])),rng)[0];
      if(next===undefined)break;cells.push(next);digits.add(solution[next]);available.delete(next);
   }
   cages.push({cells:cells.sort((a,b)=>a-b),sum:cells.reduce((s,j)=>s+solution[j],0)});
 }
 return cages;
}
function solver(L,cages,input,limit=2,budget=30000){
 const a=input.slice(), masks=L.units.map(()=>0),full=(1<<L.n)-1,cageOf=Array(a.length).fill(-1),cs=cages.map(c=>({sum:c.sum,left:c.cells.length,mask:0}));
 cages.forEach((c,k)=>c.cells.forEach(i=>cageOf[i]=k));
 function put(i,v){const b=1<<(v-1),c=cs[cageOf[i]];if(L.membership[i].some(k=>masks[k]&b)||c&&(c.mask&b))return false;
 L.membership[i].forEach(k=>masks[k]|=b);if(c){c.mask|=b;c.sum-=v;c.left--;}a[i]=v;return true}
 function remove(i,v){const b=1<<(v-1),c=cs[cageOf[i]];L.membership[i].forEach(k=>masks[k]&=~b);if(c){c.mask&=~b;c.sum+=v;c.left++;}a[i]=0}
 const feasible=(c,v)=>{const rem=c.left-1,s=c.sum-v;if(rem===0)return s===0;let lo=0,hi=0,k=0;for(let d=1;d<=L.n&&k<rem;d++)if(d!==v&&!(c.mask&(1<<(d-1)))){lo+=d;k++}if(k<rem)return false;k=0;for(let d=L.n;d>=1&&k<rem;d--)if(d!==v&&!(c.mask&(1<<(d-1)))){hi+=d;k++}return s>=lo&&s<=hi};
 for(const i of L.active)if(a[i]){const v=a[i],c=cs[cageOf[i]];if(v<1||v>L.n||!Number.isInteger(v)||c&&!feasible(c,v)||!put(i,v))return {count:0,aborted:false};}
 function candidates(i){let m=full;L.membership[i].forEach(k=>m&=~masks[k]);const c=cs[cageOf[i]];if(c)m&=~c.mask;const options=[];for(let v=1;v<=L.n;v++)if((m&(1<<(v-1)))&&(!c||feasible(c,v)))options.push(v);return options}
 let count=0,nodes=0,aborted=false,first;
 function rec(){
   if(++nodes>budget){aborted=true;return}
   let best=-1,opts=null;for(const i of L.active)if(!a[i]){const p=candidates(i);if(!p.length)return;if(!opts||p.length<opts.length){best=i;opts=p;if(p.length===1)break}}
   if(best===-1){if(cs.every(c=>c.sum===0)){count++;if(!first)first=a.slice()}return}
   for(const v of opts){put(best,v);rec();remove(best,v);if(count>=limit||aborted)return}
 }
 rec();return {count,aborted,solution:first};
}
function generate(game,size,level,seed){
 const L=layout(game,size),rng=seeded(seed),solution=solutionFor(L,rng),cages=game==='killer'?makeCages(L,solution,rng):[],puzzle=solution.slice();
 const fraction={easy:.43,medium:.54,hard:.64}[level]||.43;
 const target=Math.floor(L.active.length*(game==='killer'?Math.min(.9,fraction+.20):fraction));
 let removed=0;for(const i of shuffle(L.active.slice(),rng)){
   if(removed>=target)break;
   const v=puzzle[i];puzzle[i]=0;const result=solver(L,cages,puzzle,2,game==='killer'?7000:2500);
   if(result.count===1&&!result.aborted)removed++;else puzzle[i]=v;
 }
 return {L,solution,puzzle,cages,seed,level,game,size};
}
function options(g,values,i){
 const used=new Set(g.L.membership[i].flatMap(k=>g.L.units[k]).filter(j=>j!==i).map(j=>values[j]).filter(Boolean));
 const c=g.cages.find(c=>c.cells.includes(i)); if(c)c.cells.filter(j=>j!==i&&values[j]).forEach(j=>used.add(values[j]));
 return range(g.L.n).map(j=>j+1).filter(v=>!used.has(v)&&(!c||c.cells.reduce((s,j)=>s+(j===i?v:values[j]),0)<=c.sum));
}
return {layout,solutionFor,generate,solver,options,seeded,levels};
});
