/* Original, offline Classic Sudoku Academy. All examples are sampled from
 * the studio's seeded / original advanced bank solver traces, not downloaded.
 * Training is isolated from live game, timer, save and progression objects. */
(function(root,factory){
 const E=typeof module==='object'&&module.exports?require('./engine.js'):root.Engine;
 const api=factory(E);if(typeof module==='object'&&module.exports)module.exports=api;else root.Academy=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(E){
'use strict';
const definitions=[
 ['naked-single','beginner','Naked single','Candidato único',
  'Check the row, column and box. When eight numbers are ruled out, the one remaining candidate must fill the cell.',
  'Comprueba la fila, la columna y el bloque. Si se descartan ocho números, el candidato restante debe ocupar la casilla.'],
 ['hidden-single','easy','Hidden single','Único oculto',
  'Look for one digit in a whole unit. If only one empty cell can contain it, that cell must contain the digit, even if it lists other candidates.',
  'Busca un número en toda una unidad. Si solo una casilla vacía lo admite, esa casilla debe contenerlo, aunque tenga otros candidatos.'],
 ['pointing','medium','Pointing candidates','Candidatos apuntadores',
  'When every occurrence of a candidate in a box lies on one row or column, the digit must be placed within that box on that line. Erase the digit outside the box on the same line.',
  'Si todas las apariciones de un candidato en un bloque están en una sola fila o columna, el número debe estar dentro del bloque en esa línea. Bórralo fuera del bloque en esa misma línea.'],
 ['claiming','medium','Box-line reduction','Reducción bloque-línea',
  'When all candidate positions on a row or column lie inside one box, that box must receive the digit on that line. Remove it from the other cells of the box.',
  'Si todas las posiciones de un candidato en una fila o columna están en un mismo bloque, ese bloque necesita el número en dicha línea. Elimínalo de las otras casillas del bloque.'],
 ['naked-pair','medium','Naked pair','Par desnudo',
  'Two cells in a unit share only two possible digits. Those digits are reserved for those two cells, so no other cell in the unit can contain either digit.',
  'Dos casillas de una unidad comparten solo dos números posibles. Esos números quedan reservados para ambas casillas y no pueden aparecer en las demás.'],
 ['hidden-pair','medium','Hidden pair','Par oculto',
  'Find two digits that appear in exactly two cells of a unit. Both cells must use those two digits, so remove any other candidates from them.',
  'Busca dos números que aparecen en exactamente dos casillas de una unidad. Ambas necesitan esos dos números; elimina sus otros candidatos.'],
 ['naked-triple','hard','Naked triple','Trío desnudo',
  'Three cells within a unit collectively have exactly three possible digits. They reserve those three digits, even when not every cell lists all three.',
  'Tres casillas de una unidad tienen en conjunto exactamente tres números posibles. Reservan los tres, aunque no todas las casillas los incluyan.'],
 ['hidden-triple','hard','Hidden triple','Trío oculto',
  'Three digits occur only in three cells of a unit. Those three cells must take those digits in some order. Remove every other candidate from these cells.',
  'Tres números solo aparecen en tres casillas de una unidad. Esas casillas deben contenerlos en algún orden. Elimina cualquier otro candidato de las tres.'],
 ['x-wing','hard','X-Wing','X-Wing',
  'A digit is confined to the same two columns in two rows (or the transposed pattern). One occurrence must use each column; eliminate that digit from other cells in those columns.',
  'Un número está limitado a las mismas dos columnas de dos filas (o al patrón transpuesto). Debe aparecer una vez en cada columna; elimínalo de las demás casillas de esas columnas.'],
 ['swordfish','hard','Swordfish','Swordfish',
  'A candidate in three rows occurs across exactly three columns in total, or vice versa. Three required placements occupy those cross-lines, so remove that candidate elsewhere on them.',
  'Un candidato en tres filas aparece en exactamente tres columnas en total, o viceversa. Las tres ubicaciones necesarias ocupan esas líneas cruzadas; elimina ese candidato en las demás casillas de ellas.'],
 ['xy-wing','hard','XY-Wing','XY-Wing',
  'A two-candidate pivot XY sees two wings XZ and YZ. Whichever value fills the pivot, one wing must contain Z; any cell seeing both wings cannot contain Z.',
  'Un pivote XY de dos candidatos ve dos alas XZ y YZ. Sin importar el valor del pivote, un ala debe contener Z; una casilla que ve ambas alas no puede contener Z.'],
 ['xyz-wing','expert','XYZ-Wing','XYZ-Wing',
  'A three-candidate pivot XYZ sees two wings XZ and YZ. At least one of these three cells must contain Z. Remove Z only from cells seeing all three.',
  'Un pivote XYZ de tres candidatos ve dos alas XZ y YZ. Al menos una de estas tres casillas debe contener Z. Elimina Z solo de casillas que ven las tres.'],
 ['color-trap','expert','Simple coloring: trap','Coloreo simple: trampa',
  'Alternating linked candidates for a digit produce two groups A and B. A cell outside the chain that sees a candidate from both groups cannot hold that digit.',
  'Los candidatos enlazados de un número se alternan en dos grupos A y B. Una casilla fuera de la cadena que ve un candidato de ambos grupos no puede contener ese número.'],
 ['color-wrap','expert','Simple coloring: contradiction','Coloreo simple: contradicción',
  'One color of a conjugate chain must be true. If two candidates of the same color see each other, that color cannot be true; remove that digit from every cell of the contradictory color.',
  'Un color de una cadena conjugada debe ser verdadero. Si dos candidatos del mismo color se ven, ese color no puede ser verdadero; elimina el número de todas las casillas del color contradictorio.'],
 ['xy-chain','master','Short XY-Chain','Cadena XY corta',
  'Follow the ordered bivalue cells. Assuming the endpoint digit false in the first cell forces alternating partner digits until the same digit is true in the last cell. A cell seeing both ends cannot contain it.',
  'Sigue las casillas bivalentes en orden. Suponer falso el número del extremo inicial fuerza los otros candidatos hasta que el mismo número es verdadero en el extremo final. Una casilla que ve ambos extremos no lo admite.'],
 ['long-xy-chain','grandmaster','Extended XY-Chain','Cadena XY extendida',
  'Use the same alternating bivalue implication with seven to ten linked cells. Check each link, then remove the shared endpoint digit only from cells seeing both ends.',
  'Aplica la misma implicación bivalente alternante con siete a diez casillas enlazadas. Comprueba cada enlace y elimina el número común de los extremos solo de casillas que ven ambos.']
];
// [origin identifier, original unique puzzle, displayed partial board,
//  verified consecutive elimination depth, original trace-step index]
const fixtures=
{
  "naked-single": [
    "expert bank 6",
    "050128400000704060000000800807902100600007000030806000308000605210000047009070008",
    "050128400000704060000000800807902100600007000030806000308000605210000047009070008",
    0,
    0
  ],
  "hidden-single": [
    "expert bank 6",
    "050128400000704060000000800807902100600007000030806000308000605210000047009070008",
    "050128400000704060000000800847902100600007000030806000378000605215000047469070008",
    0,
    5
  ],
  "pointing": [
    "expert bank 6",
    "050128400000704060000000800807902100600007000030806000308000605210000047009070008",
    "056128400083704060024060800847902106690007080530806700378000605215680047469070008",
    0,
    18
  ],
  "claiming": [
    "expert bank 38",
    "000000090600004000000806350007000600003067901086103040000240803000050004701030009",
    "000000496600004018004806350007080630003067981086103040060241873000759164741638529",
    0,
    20
  ],
  "color-wrap": [
    "expert bank 45",
    "030002001007801004001050000359048000704000060000300000003520010005070203490003600",
    "538462791967831524241759836359648172704205360026307005073520010005970203492183657",
    0,
    36
  ],
  "naked-pair": [
    "expert bank 52",
    "930800021700006000001000908060400005008000060020070000050018004004200000000000300",
    "935847621782196003641000978160480035008000060023670009056018094004200000000004300",
    0,
    21
  ],
  "hidden-pair": [
    "expert bank 43",
    "000400005000083000068000007900302408704060200000000090030000051500000900000600080",
    "000406805005083609068529107916352478754968213823040596632894751580230964000605382",
    0,
    38
  ],
  "xy-wing": [
    "expert bank 247",
    "000730000507010604800005009049000580000000401135000020000000000270000390900260040",
    "490730000527918634803005009049000583082359401135000920300097000270000390900263040",
    0,
    18
  ],
  "xyz-wing": [
    "expert bank 147",
    "904000650570080009020609080050067003000138700090000000000000004040700030009820000",
    "984070650576480309020659487050967243462138795090040168010090804040710930039824500",
    0,
    32
  ],
  "swordfish": [
    "expert bank 47",
    "800900060054680009760000004080006001000020900000140608300069020006000080070208000",
    "800974562254680009769002804480096251600825940592140608348069120926400080175238496",
    0,
    34
  ],
  "x-wing": [
    "expert bank 169",
    "936000070874000015250000009020009400009504100000700000000000540098051000005002900",
    "936185274874290015251000009127009450689524137543710092002900540098051720005002900",
    0,
    26
  ],
  "color-trap": [
    "expert bank 129",
    "072600000000700006000002051060109080409000000000400000300000002900001075600278003",
    "572610008190785006806902751760109084409800007200407009307590002920301075600278003",
    0,
    23
  ],
  "hidden-triple": [
    "grandmaster bank 4833",
    "008720090100006007600000030900203000500800070030004001000000009001400520050007048",
    "348720090100006007600000030900203000500800070030004001400002719001400520250007048",
    2,
    9
  ],
  "naked-triple": [
    "expert bank 316",
    "080210600200009008000500040000030089608000001097004300000007000000600920062800000",
    "080213690200409008000508240020736589638952471597184362040327806800640920062890004",
    1,
    30
  ],
  "xy-chain": [
    "master bank 42",
    "807000001405090200000000348029000600070004050008060700004730900000901000900080020",
    "867003591435198276291000348029000604076004059048069702604732905702901063903080027",
    0,
    34
  ],
  "long-xy-chain": [
    "grandmaster bank 3655",
    "305080020000000040007029630030000004960003010000070302600031290089004003003000000",
    "305086720006307040007029630730000904960043017001978362604031290089004103003090406",
    1,
    21
  ]
};
const chooseLang=lang=>lang==='es'?'es':'en';
const decode=s=>[...s].map(Number);
const bit=v=>1<<(v-1);
const clone=value=>JSON.parse(JSON.stringify(value));
const index=Object.fromEntries(definitions.map(x=>[x[0],x]));
const cached=new Map();
function coordinates(i,lang){return lang==='es'?'Fila '+(Math.floor(i/9)+1)+', columna '+(i%9+1):'Row '+(Math.floor(i/9)+1)+', column '+(i%9+1)}
function localizedRationale(s,lang){return (s.rationale[lang]||s.rationale.en).replace(/\b[rf]([1-9])c([1-9])\b/gi,(_,r,c)=>(lang==='es'?'fila ':'row ')+r+', '+(lang==='es'?'columna ':'column ')+c)}
function raw(id){
 if(!Object.prototype.hasOwnProperty.call(index,id))return null;
 if(cached.has(id))return cached.get(id);
 const [source,puzzleText,boardText,depth,stepNo]=fixtures[id];
 const board=decode(boardText),puzzle=decode(puzzleText),hint=E.hint(board,depth),notes=E.logicalCandidates(board,depth),solution=E.countSolutions(board,2,300000);
 if(!hint||hint.technique!==id||!notes||solution.aborted||solution.count!==1)throw new Error('Academy fixture verification failed: '+id);
 if(hint.kind==='place'&&solution.solution[hint.index]!==hint.value)throw new Error('Academy placement verification failed');
 if(hint.kind==='eliminate'&&hint.eliminations.some(e=>e.values.some(v=>v===solution.solution[e.index])))throw new Error('Academy elimination verification failed');
 const correct={index:hint.index,value:hint.value},distractors=[];
 // For an elimination, all decoys are true solution values still present as
 // candidates. For placement, all decoys are legal but false candidates.
 // This guarantees wrong answers are mathematically wrong, not alternative
 // valid deductions omitted from the highlighted technique.
 const cells=[hint.index,...Array.from({length:81},(_,i)=>i).filter(i=>i!==hint.index)];
 for(const i of cells){if(board[i])continue;for(let v=1;v<=9;v++){
  if(!(notes[i]&bit(v)))continue;
  if(hint.kind==='place'?v!==solution.solution[i]:v===solution.solution[i]){
   distractors.push({index:i,value:v});if(distractors.length===3)break;
  }
 }if(distractors.length===3)break;}
 if(distractors.length!==3)throw new Error('Academy lacks adequate decoys: '+id);
 const options=[correct,...distractors].map(x=>({...x,id:x.index+':'+x.value}));
 // Stable per-lesson scramble—no predictable position pattern.
 const rng=E.seeded('academy:'+id);for(let i=3;i>0;i--){const j=Math.floor(rng()*(i+1));[options[i],options[j]]=[options[j],options[i]]}
 const data={source,puzzle,board,depth,stepNo,hint,notes,solution:solution.solution,options,correctId:correct.index+':'+correct.value};
 cached.set(id,data);return data;
}
function list(lang='en'){
 lang=chooseLang(lang);
 return definitions.map(([id,level,titleEn,titleEs,en,es])=>({id,title:lang==='es'?titleEs:titleEn,summary:lang==='es'?es:en,kind:id==='naked-single'||id==='hidden-single'?'place':'eliminate',level}));
}
function lesson(id,lang='en'){
 lang=chooseLang(lang);const f=raw(id);if(!f)return null;
 const item=list(lang).find(x=>x.id===id),kind=f.hint.kind;
 const question=lang==='es'?(kind==='place'?'¿Cuál es la colocación obligatoria entre estas opciones?':'¿Cuál de estas eliminaciones está demostrada por el patrón marcado?'):(kind==='place'?'Which of these placements is forced?':'Which candidate removal is proved by the highlighted pattern?');
 const options=f.options.map(o=>({...o,label:lang==='es'?(kind==='place'?'Coloca ':'Elimina ')+o.value+' · '+coordinates(o.index,lang):(kind==='place'?'Place ':'Remove ')+o.value+' · '+coordinates(o.index,lang)}));
 return clone({...item,question,explanation:item.summary,board:f.board,notes:f.notes,markers:f.hint.cells,proof:f.hint.proof||null,options,answerCount:1,depth:f.depth,depthNote:f.depth?(lang==='es'?'Las notas ya incluyen '+f.depth+' deducciones válidas anteriores.':'Candidate notes already include '+f.depth+' prior valid deductions.'):''});
}
function check(id,optionId,lang='en'){
 lang=chooseLang(lang);const d=raw(id);if(!d)return null;
 const option=d.options.find(o=>o.id===optionId);
 const correct=!!option&&option.id===d.correctId;
 const message=correct?(lang==='es'?'¡Correcto! La deducción está demostrada.':'Correct! The deduction is proved.'):(lang==='es'?'Inténtalo de nuevo. Revisa las marcas y los candidatos.':'Try again. Review the marked cells and candidates.');
 // Wrong response uses general lesson rule, not answer reveal.
 const explanation=correct?localizedRationale(d.hint,lang):list(lang).find(x=>x.id===id).summary;
 return {correct,message,explanation};
}
// Public read-only fixture provenance allows deterministic independent QA.
function fixture(id){const d=raw(id);return d?clone({source:d.source,puzzle:d.puzzle,board:d.board,depth:d.depth,stepNo:d.stepNo,step:d.hint}):null}
return Object.freeze({list,lesson,check,fixture});
});
