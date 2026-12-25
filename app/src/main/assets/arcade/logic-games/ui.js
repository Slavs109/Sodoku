(()=>{'use strict';
const G=LogicGames,$=id=>document.getElementById(id),params=new URLSearchParams(location.search);
const game=['flow','block','sliding','minesweeper','wordsearch'].includes(params.get('game'))?params.get('game'):'flow',es=params.get('lang')==='es',t=(en,sp)=>es?sp:en,profile=(params.get('profile')||'default').slice(0,100),challenge=params.has('seed')&&/^\d{1,10}$/.test(params.get('seed'))?Number(params.get('seed'))>>>0:null,key='puzzle.arcade.logic.v1.'+encodeURIComponent(profile)+'.'+game+(game==='wordsearch'?'.'+(es?'es':'en'):'')+(challenge===null?'':'.seed-'+challenge);
document.documentElement.lang=es?'es':'en';
const meta={
 flow:[t('Flow Garden','Jardín de conexiones'),t('Join matching symbols with paths. Fill every square without crossing a path. Tap an endpoint or an existing path to edit it.','Une símbolos iguales. Llena todas las casillas sin cruzar caminos. Toca un extremo o un camino para editarlo.')],
 block:[t('Block Atelier','Taller de bloques'),t('Choose a paper shape, then tap its top-left placement. Complete rows or columns to clear them before space runs out.','Elige una figura y toca su esquina superior izquierda. Completa filas o columnas antes de quedarte sin espacio.')],
 sliding:[t('Sliding Tiles','Fichas deslizantes'),t('Tap a numbered tile next to the empty square. Arrange the numbers in order, leaving the last square empty.','Toca una ficha junto al hueco. Ordena los números y deja vacía la última casilla.')],
 minesweeper:[t('Mine Meadow','Campo de minas'),t('Reveal safe squares. Numbers count neighboring mines. Use Flag mode to mark suspected mines; the first reveal is safe.','Descubre casillas seguras. Los números cuentan minas vecinas. Usa el modo bandera; la primera casilla es segura.')],
 wordsearch:[t('Word Grove','Bosque de palabras'),t('Tap the first and last letters of a hidden word in a straight line. Words can be diagonal or backward.','Toca la primera y última letra de una palabra en línea recta. Pueden estar en diagonal o al revés.')]
};
$('title').textContent=meta[game][0];document.title=meta[game][0];$('instructions').textContent=meta[game][1];$('kicker').textContent=t('PAPER TOWN · PUZZLE LAB','PUEBLO DE PAPEL · LABORATORIO');$('difficultyLabel').textContent=t('Difficulty','Dificultad');$('bestLabel').textContent=t('Best','Récord');
$('new').textContent=t('New puzzle','Nuevo reto');$('undo').textContent=t('Undo','Deshacer');$('hint').textContent=t('Hint','Pista');$('flag').textContent=t('Flag mode','Modo bandera');$('flag').hidden=game!=='minesweeper';
$('board').setAttribute('aria-label',t('Puzzle board','Tablero del reto'));
[t('Easy','Fácil'),t('Medium','Medio'),t('Hard','Difícil')].forEach((name,i)=>{let opt=document.createElement('option');opt.value=i;opt.textContent=name;$('difficulty').append(opt);});
let dragSuppress=false,dragStart=-1,dragLast=-1,dragging=false;
let difficulty=0,state=null,undo=[],best=0,selected=0,flag=false,first=-1,notice='',hintCell=-1,suggestedWord='',rewarded=false;
function validState(v){
 const grid=a=>Array.isArray(a)&&a.length===v.n*v.n,arr=a=>Array.isArray(a),inside=a=>arr(a)&&a.every(i=>Number.isInteger(i)&&i>=0&&i<v.n*v.n);
 if(game==='flow')return arr(v.solution)&&arr(v.ends)&&arr(v.paths)&&v.solution.length===v.n&&v.paths.length===v.n&&v.ends.length===v.n&&v.solution.every(inside)&&v.paths.every(inside)&&v.ends.every(a=>inside(a)&&a.length===2);
 if(game==='sliding')return grid(v.board)&&new Set(v.board).size===v.board.length&&inside(v.board)&&inside(v.trail);
 if(game==='block')return grid(v.board)&&v.board.every(i=>Number.isInteger(i)&&i>=0&&i<=5)&&arr(v.tray)&&v.tray.length===3&&v.tray.every(x=>x===null||Number.isInteger(x)&&G.SHAPES[x]);
 if(game==='minesweeper')return (v.mines===null||inside(v.mines))&&inside(v.flags)&&inside(v.opened);
 if(game==='wordsearch')return grid(v.board)&&v.board.every(x=>typeof x==='string'&&x.length===1)&&arr(v.words)&&v.words.every(w=>w&&typeof w.word==='string'&&inside(w.cells))&&arr(v.found)&&inside(v.marks);
 return false;
}
function load(){try{let v=JSON.parse(localStorage.getItem(key)||'null');if(v&&v.state&&Number.isInteger(v.state.n)&&v.state.n>=3&&v.state.n<=12&&validState(v.state)&&Number.isInteger(v.difficulty)&&v.difficulty>=0&&v.difficulty<=2){state=v.state;difficulty=v.difficulty;best=Number(v.best)||0;rewarded=!!v.rewarded;
 if(Array.isArray(v.history))undo=v.history.slice(-10).filter(h=>h&&h.n===state.n&&validState(h)).map(h=>JSON.stringify(h));}}catch{}}
function save(){try{localStorage.setItem(key,JSON.stringify({state,difficulty,best,rewarded,history:undo.slice(-10).map(h=>JSON.parse(h))}));}catch{}}
function fresh(){let seed=challenge===null?(Date.now()^Math.floor(Math.random()*4294967295))>>>0:challenge;
 if(game==='flow')state=G.newFlow([5,6,7][difficulty],seed);
 if(game==='block')state=G.newBlock([8,9,10][difficulty],seed,[8,12,16][difficulty]);
 if(game==='sliding')state=G.newSliding([3,4,5][difficulty],seed,[15,35,65][difficulty]);
 if(game==='minesweeper')state=G.newMines([6,8,10][difficulty],seed,[6,10,18][difficulty]);
 if(game==='wordsearch')state=G.newWords([7,9,10][difficulty],seed,[5,7,9][difficulty],es?'es':'en');
 undo=[];selected=0;first=-1;hintCell=-1;suggestedWord='';notice='';rewarded=false;save();
}
load();if(!state)fresh();if(game==='block')selected=state.tray.findIndex(x=>x!==null);$('difficulty').value=difficulty;
const colors=['#b35d45','#36765f','#4d7198','#905a9f','#a97929','#536c33','#b05279','#2d7780'],symbols=['●','◆','▲','■','★','✿','⬟','✦'];
function score(){if(game==='block')return state.score;if(game==='minesweeper')return state.opened.length*10;if(game==='wordsearch')return state.found.length*25;if(game==='flow')return state.paths.filter((p,k)=>p.length>1&&state.ends[k].includes(p.at(-1))).length*30;if(game==='sliding')return state.won?Math.max(10,500-state.moves*2):0;return 0;}
function render(){
 const s=state,b=$('board');b.style.setProperty('--n',s.n);b.replaceChildren();
 let stats=game==='block'?t('Lines','Líneas'):game==='minesweeper'?t('Flags left','Banderas libres'):game==='wordsearch'?t('Words','Palabras'):game==='flow'?t('Squares','Casillas'):t('Moves','Movimientos');
 let val=game==='block'?s.lines+'/'+s.target:game==='minesweeper'?s.count-s.flags.length:game==='wordsearch'?s.found.length+'/'+s.words.length:game==='flow'?new Set(s.paths.flat()).size+'/'+s.n*s.n:s.moves;
 $('statLabel').textContent=stats;$('stat').textContent=val;$('best').textContent=best;
 $('undo').disabled=!undo.length||s.won||game==='minesweeper'&&s.lost;
 $('hint').disabled=s.won||s.lost;$('flag').setAttribute('aria-pressed',String(flag));
 for(let i=0;i<s.n*s.n;i++){
 let cell=document.createElement('button');cell.className='cell';cell.id='cell-'+i;cell.dataset.cell=i;let label=t('Row ','Fila ')+(Math.floor(i/s.n)+1)+t(', column ', ', columna ')+(i%s.n+1);
 if(game==='flow'){let end=s.ends.findIndex(p=>p.includes(i)),path=s.paths.findIndex(p=>p.includes(i)),k=end>=0?end:path;
 if(k>=0){cell.classList.add('flow');cell.style.setProperty('--pipe',colors[k]);cell.textContent=symbols[k];if(end<0)cell.classList.add('path');let chain=s.paths[k],at=chain.indexOf(i);if(at>=0){for(const neighbor of [chain[at-1],chain[at+1]]){if(neighbor===undefined)continue;let delta=neighbor-i,dir=delta===1?'east':delta===-1?'west':delta===s.n?'south':'north';let link=document.createElement('span');link.className='pipe-link '+dir;link.setAttribute('aria-hidden','true');cell.append(link);}}label+=(end>=0?t(', endpoint ', ', extremo '):t(', path ', ', camino '))+(k+1);if(s.active===k&&s.paths[k].at(-1)===i)cell.classList.add('selected');}}
 if(game==='sliding'){let v=s.board[i];cell.classList.add(v?'tile':'blank');cell.textContent=v||'';label+=v?', '+v:t(', empty',', vacía');}
 if(game==='minesweeper'){if(s.lost&&s.mines.includes(i)){cell.textContent='✹';cell.classList.add('mine');label+=t(', mine',', mina');}else if(s.flags.includes(i)){cell.textContent='⚑';cell.classList.add('flagged');label+=t(', flagged',', marcada');}else if(s.opened.includes(i)){cell.classList.add('open');let n=G.mineCount(s,i);cell.textContent=n||'';label+=', '+n;}else label+=t(', hidden',', oculta');}
 if(game==='block'){let v=s.board[i];if(v){cell.classList.add('filled');cell.style.setProperty('--pipe',colors[v-1]);label+=t(', filled',', llena');}else label+=t(', empty',', vacía');}
 if(game==='wordsearch'){cell.textContent=s.board[i];label+=', '+s.board[i];if(s.marks.includes(i))cell.classList.add('marked');if(first===i)cell.classList.add('selected');}
 if(hintCell===i)cell.classList.add('place');cell.setAttribute('aria-label',label);cell.disabled=s.won||s.lost;cell.onclick=()=>{if(!dragSuppress)act(i);};b.append(cell);
 }
 $('tray').hidden=game!=='block';if(game==='block'){$('tray').replaceChildren();s.tray.forEach((shape,k)=>{if(shape===null)return;let q=document.createElement('button');q.id='shape-'+k;q.setAttribute('aria-label',t('Shape ','Figura ')+(k+1));q.setAttribute('aria-pressed',String(k===selected));let icon=document.createElement('span');icon.className='shape';icon.setAttribute('aria-hidden','true');G.range(16).forEach(i=>{let c=document.createElement('span');if(G.SHAPES[shape].some(([x,y])=>x===i%4&&y===Math.floor(i/4)))c.className='on';icon.append(c);});q.append(icon);q.onclick=()=>{selected=k;hintCell=-1;render();};$('tray').append(q);});}
 $('words').hidden=game!=='wordsearch';if(game==='wordsearch'){$('words').replaceChildren();s.words.forEach(w=>{let p=document.createElement('span');p.textContent=w.word;if(s.found.includes(w.word))p.className='found';if(suggestedWord===w.word)p.classList.add('suggested');$('words').append(p);});}
 document.body.classList.toggle('won',s.won);$('status').textContent=s.won?t('Beautiful work! Puzzle complete.','¡Excelente! Reto completado.'):s.lost?(game==='minesweeper'?t('A mine! Try a new field.','¡Una mina! Prueba un campo nuevo.'):t('No shapes fit. Start a fresh board!','No caben más figuras. ¡Empieza otro tablero!')):notice;
}
function project(s){
 return G.range(s.n*s.n).map(i=>{
   if(game==='flow'){const k=s.ends.findIndex((p,j)=>p.includes(i)||s.paths[j].includes(i));return symbols[k]||''}
   if(game==='minesweeper')return s.flags.includes(i)?'⚑':s.opened.includes(i)?String(G.mineCount(s,i)):s.trigger===i?'✹':'·';
   if(game==='wordsearch')return s.marks.includes(i)?s.board[i].toLowerCase():s.board[i];
   return s.board[i]||'';
 });
}
window.PuzzleMoments?.replay(()=>({frames:[...undo.map(h=>JSON.parse(h)),state],cols:state.n,project}));
function finish(animate=false){best=Math.max(best,score());if(state.won&&!rewarded){rewarded=true;save();if(parent!==window)parent.postMessage({type:'puzzle-complete',game,score:score()},'*');}save();render();
 if(!animate||!undo.length||!window.PuzzleMoments?.canMove())return;
 const previous=JSON.parse(undo.at(-1)),before=project(previous);
 if(game==='sliding'){
   const dest=previous.board.indexOf(0),origin=state.board.indexOf(0);
   if(dest!==origin)$('cell-'+dest).animate([{transform:'translate('+(origin%state.n-dest%state.n)*100+'%,'+(Math.floor(origin/state.n)-Math.floor(dest/state.n))*100+'%)'},{transform:'translate(0,0)'}],{duration:140,easing:'ease-out'});
 }else{
   let seq=0;
   project(state).forEach((v,i)=>{if(v!==before[i])PuzzleMoments.pop($('cell-'+i),seq++)});
 }
}
function remember(){undo.push(JSON.stringify(state));if(undo.length>80)undo.shift();}
function act(i){if(state.won||state.lost)return;hintCell=-1;suggestedWord='';notice='';if(game==='wordsearch'&&first===-1){first=i;render();return;}remember();let ok=false;
 if(game==='flow')ok=G.flowTap(state,i);
 if(game==='sliding')ok=G.moveSliding(state,i);
 if(game==='minesweeper')ok=G.minesTap(state,i,flag);
 if(game==='block'){ok=G.placeBlock(state,selected,i);if(state.tray[selected]===null)selected=state.tray.findIndex(x=>x!==null);}
 if(game==='wordsearch'){ok=G.selectWord(state,first,i);first=-1;}
 if(!ok){state=JSON.parse(undo.pop());notice=game==='wordsearch'?t('That line is not an unfound word.','Esa línea no es una palabra pendiente.'):t('Try another square.','Prueba otra casilla.');}
 finish(ok);}
 $('new').onclick=()=>{fresh();render();};$('difficulty').onchange=()=>{difficulty=Number($('difficulty').value);fresh();render();};
 $('undo').onclick=()=>{if(!undo.length||state.won)return;state=JSON.parse(undo.pop());first=-1;selected=state.tray?.findIndex(x=>x!==null)??0;notice=t('Move undone.','Movimiento deshecho.');finish();};
 $('flag').onclick=()=>{flag=!flag;notice=flag?t('Tap a square to place or remove a flag.','Toca una casilla para poner o quitar una bandera.'):'';render();};
 $('hint').onclick=()=>{
 if(game==='minesweeper'){
   const s=state;
   const hidden=i=>!s.opened.includes(i)&&!s.flags.includes(i);
   flag=false;
   if(!s.mines){
     hintCell=G.range(s.n*s.n).find(hidden);
     notice=t('Your first reveal is safe.','Tu primera casilla es segura.');
   }else{
     const anchor=s.opened.find(i=>{
       const near=G.around(i,s.n);
       return near.some(hidden)&&near.filter(k=>s.flags.includes(k)).length===G.mineCount(s,i)&&near.filter(k=>s.flags.includes(k)).every(k=>s.mines.includes(k));
     });
     if(anchor!==undefined){
       hintCell=G.around(anchor,s.n).find(hidden);
       notice=t('All mines around the number at ','Todas las minas junto al número en ')+(1+Math.floor(anchor/s.n))+', '+(1+anchor%s.n)+t(' are flagged. Try the highlighted square.',' tienen bandera. Prueba la casilla resaltada.');
     }else{
       hintCell=G.range(s.n*s.n).find(i=>hidden(i)&&!s.mines.includes(i));
       if(hintCell===undefined){hintCell=s.flags.find(i=>!s.mines.includes(i));flag=true}
       notice=flag?t('Remove this misplaced flag.','Quita esta bandera incorrecta.'):t('A safe square is highlighted.','Se resalta una casilla segura.');
     }
   }
   render();return;
 }
 remember();if(game==='flow'){G.flowHint(state);notice=t('One path has been solved.','Se resolvió un camino.');}
 else if(game==='sliding'){G.slidingHint(state);notice=t('One move closer to the starting solution.','Un movimiento hacia la solución inicial.');}
 else if(game==='block'){let m,top=-1;
 for(const move of G.blockMoves(state)){
   const copy={...state,board:state.board.slice(),tray:state.tray.slice()};
   G.placeBlock(copy,...move);
   const value=copy.lost?-1:copy.score;
   if(!m||value>top){top=value;m=move}
 }if(m){[selected,hintCell]=m;notice=t('Try the highlighted shape and square.','Prueba la figura y casilla resaltadas.');}undo.pop();}
 else if(game==='wordsearch'){let w=state.words.find(w=>!state.found.includes(w.word));if(w){suggestedWord=w.word;hintCell=w.cells[0];notice=t('Look for the highlighted word here.','Busca aquí la palabra resaltada.');}undo.pop();}finish();};
render();
})();
