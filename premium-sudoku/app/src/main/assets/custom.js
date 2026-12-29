/* Original Studio custom Classic Sudoku: strict intake and exact proof. */
(function(root,factory){if(typeof module==='object')module.exports=factory(require('./engine.js'));else root.RoyalCustom=factory(root.Engine)})(globalThis,E=>{
'use strict';
const MAX_RAW=4096,MAX_BUDGET=300000;
const fail=(error,extra={})=>({ok:false,error,...extra});
function parseGrid(raw){
 if(typeof raw!=='string'||raw.length>MAX_RAW)return fail('format');
 // Deliberately accept only the displayed ASCII grammar; hidden/confusable
 // characters, punctuation and JavaScript are rejected rather than ignored.
 if(!/^[0-9. \t\r\n]*$/.test(raw))return fail('characters');
 const bits=raw.replace(/[ \t\r\n]/g,'');
 if(bits.length!==81)return fail('length',{count:bits.length});
 return {ok:true,board:[...bits].map(c=>c==='.'?0:Number(c))};
}
function fromBoard(board,budget=MAX_BUDGET){
 if(!Array.isArray(board)||board.length!==81||!board.every(v=>Number.isInteger(v)&&v>=0&&v<=9))return fail('format');
 if(!board.includes(0))return fail('filled');
 if(!E.validBoard(board))return fail('conflict');
 if(!Number.isInteger(budget)||budget<1||budget>MAX_BUDGET)return fail('budget');
 const proof=E.countSolutions(board,2,budget);
 if(proof.aborted)return fail('budget');
 if(proof.count===0)return fail('impossible');
 if(proof.count!==1||!Array.isArray(proof.solution))return fail('multiple');
 const a=E.analyze(board);
 if(!a.valid||(a.solved&&a.solution.join('')!==proof.solution.join('')))return fail('verification');
 return {ok:true,puzzle:board.slice(),solution:proof.solution.slice(),difficulty:a.solved?a.difficulty:'unrated',seed:E.hash(board.join('')),proofNodes:proof.nodes,analysis:a};
}
function inspect(raw,budget=MAX_BUDGET){const p=parseGrid(raw);return p.ok?fromBoard(p.board,budget):p}
return Object.freeze({parseGrid,fromBoard,inspect,MAX_RAW});
});
