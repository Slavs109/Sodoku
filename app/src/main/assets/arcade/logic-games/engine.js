/* Original Puzzle Arcade logic engines; no external runtime dependencies. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LogicGames=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const range=n=>Array.from({length:n},(_,i)=>i);
function random(seed){let x=seed>>>0||1;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
function shuffle(a,r){a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function neighbors(i,n){return [i-n,i+n,i%n>0?i-1:-1,i%n<n-1?i+1:-1].filter(x=>x>=0&&x<n*n);}
function around(i,n){const a=[];for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){let row=Math.floor(i/n)+y,col=i%n+x;if((x||y)&&row>=0&&col>=0&&row<n&&col<n)a.push(row*n+col);}return a;}
function newFlow(n,seed){
 let r=random(seed),walk=range(n*n).map(i=>Math.floor(i/n)*n+(Math.floor(i/n)%2?n-1-i%n:i%n));
 // Hamiltonian-path backbite moves retain all cells and adjacency but change topology.
 for(let j=0;j<60*n;j++){if(r()<.5)walk.reverse();let options=neighbors(walk[0],n).filter(v=>v!==walk[1]);let k=walk.indexOf(pick(options,r));if(k>=2)walk=walk.slice(0,k).reverse().concat(walk.slice(k));}
 let count=n,parts=[],cursor=0;for(let p=0;p<count;p++){let remain=n*n-cursor,left=count-p,length=left===1?remain:Math.max(3,Math.min(remain-(left-1)*3,Math.floor(remain/left)+Math.floor(r()*5)-2));parts.push(walk.slice(cursor,cursor+length));cursor+=length;}
 return {n,seed,solution:parts,ends:parts.map(p=>[p[0],p[p.length-1]]),paths:parts.map(()=>[]),active:-1,moves:0,won:false};
}
function flowTap(s,i){
 if(s.won)return false;
 let end=s.ends.findIndex(p=>p.includes(i));let own=s.paths.findIndex(p=>p.includes(i));let a=s.active;
 if(a>=0){let p=s.paths[a],tail=p[p.length-1];
  if(p.includes(i)){p.splice(p.indexOf(i)+1);return true;}
  if(neighbors(tail,s.n).includes(i)&&(end===-1||end===a)&&(own===-1||own===a)){
   p.push(i);s.moves++;if(end===a)s.active=-1;s.won=flowWon(s);return true;
  }
 }
 if(end>=0){s.paths[end]=[i];s.active=end;return true;}
 if(own>=0){s.paths[own].splice(s.paths[own].indexOf(i)+1);s.active=own;return true;}return false;
}
function flowWon(s){return s.paths.every((p,k)=>p.length>1&&s.ends[k].includes(p[0])&&s.ends[k].includes(p.at(-1))&&p[0]!==p.at(-1)&&p.every((v,i)=>!i||neighbors(p[i-1],s.n).includes(v)))&&new Set(s.paths.flat()).size===s.n*s.n&&s.paths.flat().length===s.n*s.n;}
function flowHint(s){if(s.won)return false;let a=s.solution.findIndex((p,k)=>s.paths[k].join(',')!==p.join(',')&&s.paths[k].join(',')!==p.slice().reverse().join(','));if(a<0)return false;let p=s.solution[a];s.paths=s.paths.map((v,k)=>k===a?p.slice():v.some(i=>p.includes(i))?[]:v);s.active=-1;s.won=flowWon(s);return true;}
function newSliding(n,seed,steps){let r=random(seed),board=range(n*n).map(i=>(i+1)%(n*n)),trail=[],blank=n*n-1;for(let i=0;i<steps;i++){let opts=neighbors(blank,n).filter(x=>x!==trail.at(-1));let pos=pick(opts,r);trail.push(blank);[board[blank],board[pos]]=[board[pos],board[blank]];blank=pos;}let s={n,seed,board,trail,moves:0,won:false};if(slidingWon(s))moveSliding(s,neighbors(blank,n)[0]);return s;}
function slidingWon(s){return s.board.every((x,i)=>x===(i+1)%s.board.length);}
function moveSliding(s,i){if(s.won)return false;let z=s.board.indexOf(0);if(!neighbors(z,s.n).includes(i))return false;if(s.trail.at(-1)===i)s.trail.pop();else s.trail.push(z);[s.board[z],s.board[i]]=[s.board[i],s.board[z]];s.moves++;s.won=slidingWon(s);return true;}
function slidingHint(s){return moveSliding(s,s.trail.at(-1));}
function newMines(n,seed,count){return {n,seed,count,mines:null,opened:[],flags:[],moves:0,won:false,lost:false};}
function minesTap(s,i,flag=false){if(s.won||s.lost||i<0||i>=s.n*s.n||s.opened.includes(i))return false;if(flag){if(s.flags.includes(i))s.flags=s.flags.filter(x=>x!==i);else if(s.flags.length<s.count)s.flags.push(i);else return false;return true;}if(s.flags.includes(i))return false;
 if(!s.mines){let blocked=new Set([i,...around(i,s.n)]);s.mines=shuffle(range(s.n*s.n).filter(v=>!blocked.has(v)),random(s.seed)).slice(0,s.count);}
 s.moves++;if(s.mines.includes(i)){s.lost=true;s.trigger=i;return true;}
 let queue=[i],seen=new Set(s.opened);while(queue.length){let p=queue.pop();if(seen.has(p)||s.flags.includes(p)||s.mines.includes(p))continue;seen.add(p);if(!mineCount(s,p))queue.push(...around(p,s.n));}s.opened=[...seen];s.won=s.opened.length===s.n*s.n-s.count;return true;
}
function mineCount(s,i){return around(i,s.n).filter(x=>s.mines?.includes(x)).length;}
const SHAPES=[[[0,0]],[[0,0],[1,0]],[[0,0],[0,1]],[[0,0],[1,0],[2,0]],[[0,0],[0,1],[0,2]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[0,1],[1,1]],[[0,0],[1,0],[1,1]],[[0,0],[1,0],[2,0],[0,1],[0,2]],[[0,0],[1,0],[2,0],[3,0]],[[0,0],[0,1],[0,2],[0,3]],[[0,0],[1,0],[2,0],[1,1]]];
function refill(s){let r=random(s.seed+s.batch++*7919);return range(3).map(()=>Math.floor(r()*SHAPES.length));}
function newBlock(n,seed,target){let s={n,seed,target,board:range(n*n).map(()=>0),batch:0,lines:0,score:0,moves:0,won:false,lost:false};s.tray=refill(s);return s;}
function footprint(s,shape,i){if(!Number.isInteger(i)||i<0||i>=s.n*s.n||!SHAPES[shape])return null;let row=Math.floor(i/s.n),col=i%s.n;let p=SHAPES[shape].map(([x,y])=>[col+x,row+y]);if(p.some(([x,y])=>x>=s.n||y>=s.n))return null;return p.map(([x,y])=>y*s.n+x);}
function canBlock(s,shape,i){let p=footprint(s,shape,i);return !!p&&p.every(x=>!s.board[x]);}
function blockMoves(s){return s.tray.flatMap((shape,k)=>shape===null?[]:range(s.n*s.n).filter(i=>canBlock(s,shape,i)).map(i=>[k,i]));}
function placeBlock(s,k,i){let shape=s.tray[k];if(s.won||s.lost||shape==null||!canBlock(s,shape,i))return false;let p=footprint(s,shape,i);p.forEach(v=>s.board[v]=1+(shape%5));s.score+=p.length;s.moves++;s.tray[k]=null;let clear=new Set(),lines=0;for(let j=0;j<s.n;j++){let row=range(s.n).map(x=>j*s.n+x),col=range(s.n).map(x=>x*s.n+j);for(let group of [row,col])if(group.every(v=>s.board[v])){group.forEach(v=>clear.add(v));lines++;}}clear.forEach(v=>s.board[v]=0);s.lines+=lines;s.score+=lines*20;if(s.tray.every(x=>x===null))s.tray=refill(s);s.won=s.lines>=s.target;s.lost=!s.won&&!blockMoves(s).length;return true;}
const WORDS={en:['PAPER','MEADOW','RIVER','FOREST','OWL','FOX','MAPLE','GARDEN','CLOUD','ACORN','OTTER','MOSS','FROG','BLOOM','FINCH','PINE','DEER','BERRY','LILY','PETAL','LEAF','DAWN','BIRCH','MINT','FERN','STAR'],es:['PAPEL','PRADO','RIO','BOSQUE','BUHO','ZORRO','ARCE','JARDIN','NUBE','BELLOTA','NUTRIA','MUSGO','RANA','FLOR','PINZON','PINO','CIERVO','BAYA','LIRIO','PETALO','HOJA','ALBA','ABEDUL','MENTA','HELECHO','ASTRO']};
const DIRS=[[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
function wordLine(a,b,n){let x=a%n,y=Math.floor(a/n),dx=b%n-x,dy=Math.floor(b/n)-y;if(dx&&dy&&Math.abs(dx)!==Math.abs(dy))return [];let len=Math.max(Math.abs(dx),Math.abs(dy))+1;return range(len).map(i=>(y+i*Math.sign(dy))*n+x+i*Math.sign(dx));}
function newWords(n,seed,count,lang){let r=random(seed),board=range(n*n).map(()=>''),words=[];for(let word of shuffle(WORDS[lang]||WORDS.en,r)){if(words.length>=count)break;let choices=[];for(let p=0;p<n*n;p++)for(let [dx,dy] of DIRS){let x=p%n,y=Math.floor(p/n),endx=x+dx*(word.length-1),endy=y+dy*(word.length-1);if(endx<0||endy<0||endx>=n||endy>=n)continue;let cells=wordLine(p,endy*n+endx,n);if(cells.every((v,k)=>!board[v]||board[v]===word[k]))choices.push(cells);}
 if(choices.length){let cells=pick(choices,r);cells.forEach((v,k)=>board[v]=word[k]);words.push({word,cells});}}
 board=board.map(v=>v||pick('ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),r));return {n,seed,lang,board,words,found:[],marks:[],moves:0,won:false};}
function selectWord(s,a,b){if(s.won)return false;let cells=wordLine(a,b,s.n),w=cells.map(i=>s.board[i]).join(''),rev=w.split('').reverse().join('');let match=s.words.find(x=>!s.found.includes(x.word)&&(x.word===w||x.word===rev));s.moves++;if(!match)return false;s.found.push(match.word);s.marks.push(...cells);s.won=s.found.length===s.words.length;return true;}
return {range,random,neighbors,around,newFlow,flowTap,flowWon,flowHint,newSliding,slidingWon,moveSliding,slidingHint,newMines,minesTap,mineCount,SHAPES,newBlock,footprint,canBlock,blockMoves,placeBlock,newWords,selectWord,wordLine};
});
