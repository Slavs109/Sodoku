(()=>{'use strict';
const E=VariantSudoku,$=id=>document.getElementById(id),param=new URLSearchParams(location.search);
const game=['killer','mini','giant','samurai'].includes(param.get('game'))?param.get('game'):'mini',lang=param.get('lang')==='es'?'es':'en',es=lang==='es',t=(en,sp)=>es?sp:en,profile=(param.get('profile')||'default').slice(0,80);
document.documentElement.lang=lang;
const challenge=/^\d{1,10}$/.test(param.get('seed')||'')?Number(param.get('seed'))>>>0:null,key='puzzle-arcade-variant-v1:'+encodeURIComponent(profile)+':'+game+(challenge===null?'':':challenge:'+challenge), titles={killer:t('Killer Sudoku','Sudoku asesino'),mini:t('Mini Sudoku','Sudoku mini'),giant:t('Giant Sudoku','Sudoku gigante'),samurai:t('Samurai Sudoku','Sudoku samurái')};
const rule=game==='killer'?t('Fill rows, columns and boxes. Each colored cage totals its small number, without repeats.','Completa filas, columnas y bloques. Cada jaula de color suma su número pequeño, sin repetir.'):game==='samurai'?t('Five connected Sudoku grids. Overlapping cells are shared; switch boards to work comfortably.','Cinco tableros conectados. Las celdas superpuestas son compartidas; cambia de tablero para jugar.'):t('Use every symbol once in each row, column and outlined box.','Usa cada símbolo una vez en cada fila, columna y bloque marcado.');
const names=['district','difficulty-label','size-caption','new','daily','mistake-label','notes','erase','undo','hint','explain'];
const labels=[t('PAPER TOWN • SUDOKU HALL','PUEBLO DE PAPEL • SALÓN SUDOKU'),t('Difficulty','Dificultad'),t('Grid','Cuadrícula'),t('New puzzle','Nuevo juego'),t('Daily','Diario'),t('Flag errors','Marcar errores'),t('Notes','Notas'),t('Erase','Borrar'),t('Undo','Deshacer'),t('Hint','Pista'),t('Explain','Explicar')];
names.forEach((n,i)=>$(n).textContent=labels[i]);$('title').textContent=titles[game];document.title=titles[game];$('rules').textContent=rule;
[...$('difficulty').options].forEach((o,i)=>o.textContent=[t('Easy','Fácil'),t('Medium','Medio'),t('Hard','Difícil')][i]);$('size-label').hidden=game!=='mini';$('zoom').hidden=game!=='giant';$('zoom').textContent=t('Large grid','Cuadrícula grande');$('zoom').onclick=()=>{const active=$('paper').classList.toggle('zoomed');$('zoom').setAttribute('aria-pressed',String(active));$('zoom').textContent=active?t('Fit grid','Ajustar cuadrícula'):t('Large grid','Cuadrícula grande')};
let g, values=[],pencils=[],selected=-1,history=[],notes=false,mistakes=0,hints=0,finished=false,boardIdx=0,busy=false;
const symbol=v=>v>9?String.fromCharCode(55+v):String(v), msg=s=>$('status').textContent=s;
function store(){if(!g)return;try{localStorage.setItem(key,JSON.stringify({seed:g.seed,size:g.size,level:g.level,history:history.slice(-6),values,pencils,selected,mistakes,hints,finished,boardIdx,flag:$('mistake-mode').checked}))}catch(e){msg(t('Storage unavailable; this session will not save.','Almacenamiento no disponible; esta sesión no se guardará.'))}}
function validArray(a,len,fn){return Array.isArray(a)&&a.length===len&&a.every(fn)}
function setup(seed,restore){
 busy=true;$('paper').classList.add('busy');$('new').disabled=$('daily').disabled=true;msg(t('Preparing your puzzle…','Preparando tu sudoku…'));
 setTimeout(()=>{
   let size=restore&&[4,6].includes(restore.size)?restore.size:Number($('size').value),level=restore&&E.levels.includes(restore.level)?restore.level:$('difficulty').value;
   g=E.generate(game,size,level,seed);let len=g.puzzle.length,n=g.L.n;
   values=g.puzzle.slice();pencils=Array.from({length:len},()=>[]);mistakes=0;hints=0;finished=false;selected=-1;boardIdx=game==='samurai'?2:0;history=[];
   if(restore&&validArray(restore.values,len,(v,i)=>Number.isInteger(v)&&v>=0&&v<=n&&(!g.puzzle[i]||v===g.puzzle[i]))&&g.puzzle.every((v,i)=>!v||restore.values[i]===v)){
     values=restore.values.slice();
     if(Array.isArray(restore.history))history=restore.history.slice(-6).filter(h=>h&&!h.finished&&Number.isInteger(h.hints)&&Number.isInteger(h.mistakes)&&
       validArray(h.values,len,(v,i)=>Number.isInteger(v)&&v>=0&&v<=n&&(!g.puzzle[i]||v===g.puzzle[i]))&&
       validArray(h.pencils,len,a=>Array.isArray(a)&&a.length<=n&&a.every(v=>Number.isInteger(v)&&v>0&&v<=n)));
     if(validArray(restore.pencils,len,a=>Array.isArray(a)&&a.every(v=>Number.isInteger(v)&&v>0&&v<=n)))pencils=restore.pencils.map(a=>[...new Set(a)]);
     mistakes=Math.max(0,Number(restore.mistakes)||0);hints=Math.max(0,Number(restore.hints)||0);finished=g.L.active.every(i=>values[i]===g.solution[i]);selected=g.L.active.includes(restore.selected)?restore.selected:-1;
     if(Number.isInteger(restore.boardIdx)&&g.L.boards[restore.boardIdx])boardIdx=restore.boardIdx;$('mistake-mode').checked=restore.flag!==false;
   }
   $('difficulty').value=level;$('size').value=String(size);$('paper').classList.remove('busy');$('new').disabled=$('daily').disabled=false;busy=false;
   if(!g.L.boardCells[boardIdx].includes(selected))selected=g.L.boardCells[boardIdx].find(i=>!g.puzzle[i])??-1;
   build();msg(finished?t('Puzzle complete!','¡Sudoku completado!'):t('Select a square, then a number.','Selecciona una casilla y un número.'));store();
 },40);
}
function snapshot(){history.push({values:values.slice(),pencils:pencils.map(a=>a.slice()),mistakes,hints,finished});if(history.length>80)history.shift()}
PuzzleMoments.replay(()=>g?{frames:[...history,{values,pencils}],cols:g.L.stride,project:s=>s.values.map((v,i)=>v?symbol(v):s.pencils[i].length?'✎':'')}:{frames:[]});
function choose(i){selected=i;draw()}
function build(){
 const board=$('board');board.style.setProperty('--n',g.L.n);board.className=game;
 $('boards').hidden=game!=='samurai';$('boards').replaceChildren();
 if(game==='samurai')g.L.boards.forEach((_,j)=>{let b=document.createElement('button');b.textContent=[t('NW','NO'),t('NE','NE'),t('Center','Centro'),t('SW','SO'),t('SE','SE')][j];b.setAttribute('aria-pressed',String(j===boardIdx));b.onclick=()=>{boardIdx=j;if(!g.L.boardCells[j].includes(selected))selected=g.L.boardCells[j].find(i=>!g.puzzle[i])??-1;build();store()};$('boards').append(b)});
 board.replaceChildren();
 let cageMap=new Map();g.cages.forEach((c,k)=>c.cells.forEach(i=>cageMap.set(i,{c,k})));
 g.L.boardCells[boardIdx].forEach((i,k)=>{
   const b=document.createElement('button'),r=Math.floor(k/g.L.n),c=k%g.L.n;b.type='button';b.className='cell';b.dataset.cell=String(i);b.setAttribute('role','gridcell');b.onclick=()=>choose(i);
   if((c+1)%g.L.w===0&&c!==g.L.n-1)b.classList.add('box-right');if((r+1)%g.L.h===0&&r!==g.L.n-1)b.classList.add('box-bottom');
   const entry=cageMap.get(i);
   if(entry){b.classList.add('cage');b.style.setProperty('--cage',['#e8e3cb','#f3dfc5','#dcecd4','#e5dce9','#f0eac0'][entry.k%5]);const cs=entry.c.cells,st=g.L.stride;
     for(const [side,j] of [['Top',i-st],['Right',c===g.L.n-1?-1:i+1],['Bottom',i+st],['Left',c===0?-1:i-1]])if(!cs.includes(j))b.style['border'+side]='1px dashed #8c795d';
     if(i===cs[0]){const badge=document.createElement('span');badge.className='sum';badge.textContent=entry.c.sum;b.append(badge)}}
   const digit=document.createElement('span');digit.className='digit';b.append(digit);board.append(b);
 });
 const keys=$('keys');keys.style.setProperty('--keycols',g.L.n>9?8:Math.min(g.L.n,9));keys.replaceChildren();for(let v=1;v<=g.L.n;v++){const b=document.createElement('button');b.textContent=symbol(v);b.setAttribute('aria-label',t('Enter ','Ingresar ')+symbol(v));b.onclick=()=>enter(v);keys.append(b)}draw();
}
function draw(){
 const peer=selected>=0?new Set(g.L.membership[selected].flatMap(k=>g.L.units[k])):new Set();
 for(const b of $('board').children){
   const i=Number(b.dataset.cell),v=values[i],given=!!g.puzzle[i],note=!v&&pencils[i].length;
   b.classList.toggle('matching',!!v&&v===values[selected]&&i!==selected);b.classList.toggle('given',given);b.classList.toggle('selected',selected===i);b.classList.toggle('peer',peer.has(i));b.classList.toggle('wrong',$('mistake-mode').checked&&v>0&&v!==g.solution[i]);b.classList.toggle('notes',!!note);
   const digit=b.querySelector('.digit'),label=v?symbol(v):pencils[i].map(symbol).join(' ');
   if(digit.textContent!==label)digit.textContent=label;b.setAttribute('aria-selected',String(selected===i));b.setAttribute('aria-label',t('Row ','Fila ')+(Math.floor(i/g.L.stride)+1)+t(', column ', ', columna ')+(i%g.L.stride+1)+(given?t(', given ', ', fija '):t(', ', ', '))+(v?symbol(v):note?t('notes ','notas ')+pencils[i].map(symbol).join(','):t('blank','vacía'))+(b.querySelector('.sum')?t(', cage sum ',', suma ')+b.querySelector('.sum').textContent:''));
 }
 $('progress').textContent=t('Filled: ','Completado: ')+g.L.active.filter(i=>values[i]).length+'/'+g.L.active.length;$('mistakes').textContent=t('Errors: ','Errores: ')+mistakes;
 $('notes').setAttribute('aria-pressed',String(notes));$('undo').disabled=!history.length||finished;store();
}
function enter(v){if(busy||finished||selected<0||g.puzzle[selected])return;snapshot();
 if(notes&&v){if(!values[selected]){const a=pencils[selected];pencils[selected]=a.includes(v)?a.filter(x=>x!==v):a.concat(v).sort((a,b)=>a-b)}else{history.pop();msg(t('Erase the value before adding notes.','Borra el valor antes de agregar notas.'));return}}
 else{values[selected]=v;pencils[selected]=[];if(v&&v!==g.solution[selected]){mistakes++;msg($('mistake-mode').checked?t('This digit conflicts with the solution.','Este símbolo no coincide con la solución.'):'')}else if(v){const peers=new Set(g.L.membership[selected].flatMap(k=>g.L.units[k]));peers.forEach(i=>pencils[i]=pencils[i].filter(x=>x!==v));msg('')}}
 if(g.L.active.every(i=>values[i]===g.solution[i])){finished=true;msg(t('Puzzle complete! Well done!','¡Sudoku completado! ¡Muy bien!'));parent.postMessage({type:'puzzle-complete',game,score:Math.max(10,g.L.active.length*10-mistakes*10-hints*20)},'*')}
 draw();
 PuzzleMoments.pop($('board').querySelector('[data-cell="'+selected+'"] .digit'),0,$('mistake-mode').checked&&!!v&&!notes&&v!==g.solution[selected]);
}
function getHint(explain){if(busy||finished||selected<0||g.puzzle[selected]){msg(t('Choose a non-given square to get a hint.','Elige una casilla no fija para recibir una pista.'));return}
 const v=g.solution[selected], opts=E.options(g,values,selected);
 if(explain){msg(opts.length===1&&opts[0]===v?t('Only ','Solo ')+symbol(v)+t(' fits the row, column, box and cage constraints.',' cabe por las reglas de fila, columna, bloque y jaula.'):t('The unique puzzle solution places ','La solución única coloca ')+symbol(v)+t(' here. Current locally possible symbols: ',' aquí. Símbolos permitidos localmente: ')+opts.map(symbol).join(', '));return}
 hints++;let old=notes;notes=false;enter(v);notes=old;draw();
}
$('new').onclick=()=>setup((Math.random()*0x100000000)>>>0);$('daily').onclick=()=>{let d=new Date(),s=[d.getFullYear(),d.getMonth()+1,d.getDate(),game,$('size').value,$('difficulty').value].join('/'),hash=0;for(const c of s)hash=(Math.imul(hash,31)+c.charCodeAt(0))|0;setup(hash)};
$('notes').onclick=()=>{notes=!notes;draw()};$('erase').onclick=()=>enter(0);$('undo').onclick=()=>{const a=history.pop();if(a&&!finished){({values,pencils,mistakes,hints,finished}=a);draw();msg(t('Move undone.','Movimiento deshecho.'))}};$('hint').onclick=()=>getHint(false);$('explain').onclick=()=>getHint(true);$('mistake-mode').onchange=()=>{if(g)draw()};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]')||busy||!g||['INPUT','SELECT'].includes(document.activeElement.tagName))return;const v=e.key.toLowerCase()==='g'?16:parseInt(e.key,16);if((/^[1-9a-g]$/i.test(e.key))&&v>=1&&v<=g.L.n)enter(v);if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();enter(0)};const dirs={ArrowLeft:-1,ArrowRight:1,ArrowUp:-g.L.n,ArrowDown:g.L.n};if(e.key in dirs&&selected>=0){e.preventDefault();const cells=g.L.boardCells[boardIdx],j=cells.indexOf(selected)+dirs[e.key];if(cells[j]!==undefined){choose(cells[j]);$('board').querySelector('[data-cell="'+selected+'"]').focus()}}});
let restore=null;try{restore=JSON.parse(localStorage.getItem(key))}catch(e){}setup(restore&&Number.isInteger(restore.seed)?restore.seed:challenge===null?(Math.random()*0x100000000)>>>0:challenge,restore);
})();
