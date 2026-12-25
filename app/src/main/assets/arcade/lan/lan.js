(()=>{
'use strict';
const $=id=>document.getElementById(id),lang=new URLSearchParams(location.search).get('lang'),es=lang==='es',T=(a,b)=>es?b:a,B=window.PuzzleNative,P=window.LanProtocol;
let session=null,state=null,selected=null,promotion=null,side=1,connected=false,announced=false;
if(es){document.documentElement.lang='es';for(const e of document.querySelectorAll('[data-es]')){const t=[...e.childNodes].find(n=>n.nodeType===3&&n.textContent.trim());if(t)t.textContent=e.dataset.es;} $('game').options[0].textContent='Ajedrez';$('game').options[1].textContent='Damas';}
const status=(a,b=a)=>$('status').textContent=T(a,b); const chess=()=>session?.game==='chess';
function disableSetup(disabled){for(const e of $('setup').querySelectorAll('button,input,select'))e.disabled=disabled;$('stop').hidden=!disabled;}
function stop(){if(B)B.stop();session=state=selected=promotion=null;connected=false;announced=false;$('match').hidden=true;$('setup').hidden=false;$('promote').hidden=true;disableSetup(false);status('Disconnected','Desconectado')}
function setupMatch(){state=chess()?new ChessRules.Chess():TableGames.checkers();selected=null;promotion=null;side=session.role==='host'?1:-1;announced=false;$('setup').hidden=true;$('match').hidden=false;$('title').textContent=chess()?T('Chess','Ajedrez'):T('Checkers','Damas');render();}
function isOver(){return chess()?state.isGameOver():state.winner!==null}
function turn(){return chess()?(state.turn()==='w'?1:-1):state.turn}
function legal(){if(selected===null)return [];return chess()?state.moves({square:selected,verbose:true}):TableGames.options(state.board,state.turn,state.forced).filter(x=>x.from===selected)}
const glyph={w:{p:'♙',r:'♖',n:'♘',b:'♗',q:'♕',k:'♔'},b:{p:'♟',r:'♜',n:'♞',b:'♝',q:'♛',k:'♚'}};
function render(){
 if(!state)return;const grid=$('grid');grid.replaceChildren();const myTurn=turn()===side&&!isOver(),opts=legal();
 let turnText=isOver()?T('Game finished','Partida terminada'):myTurn?T('Your turn','Tu turno'):T('Opponent’s turn','Turno del oponente');$('turn').textContent=turnText;
 for(let row=0;row<8;row++)for(let col=0;col<8;col++){
  const r=side===1?row:7-row,c=side===1?col:7-col,index=r*8+c,key=chess()?'abcdefgh'[c]+(8-r):index,piece=chess()?state.get(key):state.board[index];
  const b=document.createElement('button');b.type='button';b.className=((r+c)%2?'dark ':'')+(selected===key?'chosen ':'')+(opts.some(x=>x.to===key)?'legal ':'');
  if(chess()&&piece){b.textContent=glyph[piece.color][piece.type];if(piece.color==='w')b.classList.add('white')}
  if(!chess()&&piece){b.textContent=Math.abs(piece)===2?'◉':'●';b.classList.add(piece>0?'red':'white')}
  b.setAttribute('aria-label',String(key)+(piece?' '+T('piece','pieza'):' '+T('empty','vacía')));b.onclick=()=>choose(key);b.disabled=!myTurn||!!promotion;grid.append(b);
 }
 if(isOver()&&!announced){announced=true;let won=chess()?state.isCheckmate()&&turn()!==side:state.winner===side;status(won?'You won!':'Match finished',won?'¡Ganaste!':'Partida terminada')}
}
function apply(move){
 try{if(chess()){
   if(typeof move.from!=='string'||typeof move.to!=='string'||!(/^[a-h][1-8]$/.test(move.from)&&/^[a-h][1-8]$/.test(move.to)))return false;
   return !!state.move({from:move.from,to:move.to,promotion:['q','r','b','n'].includes(move.promotion)?move.promotion:'q'});
 }else return Number.isInteger(move.from)&&Number.isInteger(move.to)&&TableGames.checkMove(state,move.from,move.to);
 }catch{return false}
}
function local(move){
 if(!connected||turn()!==side||isOver())return;
 let msg=P.message(session,'move',move);if(!msg||!B.send(JSON.stringify(msg))){status('Connection lost. Disconnect to restart.','Conexión perdida. Desconecta para reiniciar.');return;}
 if(!apply(move)){stop();status('Local move failed validation','Jugada inválida');return}
 P.sent(session);selected=promotion=null;$('promote').hidden=true;render()
}
function choose(k){
 if(!state||!connected||isOver()||turn()!==side)return;
 const moves=legal().filter(x=>x.to===k);if(moves.length){
  if(chess()&&moves.some(x=>x.promotion)){promotion=moves;$('promote').hidden=false;$('promote').replaceChildren();for(const m of moves){const b=document.createElement('button');b.textContent=glyph[state.turn()][m.promotion];b.setAttribute('aria-label','Promote '+m.promotion);b.onclick=()=>local({from:m.from,to:m.to,promotion:m.promotion});$('promote').append(b)}render();return;}
  const m=moves[0];local({from:m.from,to:m.to});return;
 }
 if(chess()?state.get(k)?.color===state.turn():state.board[k]*side>0&&(state.forced===null||state.forced===k))selected=k;else selected=null;render()
}
function error(message){stop();status(message)}
function poll(){if(!B||!session)return;let raw;let count=0;while((raw=B.poll())&&count++<64){
 if(raw.startsWith('WAIT:')){let code=raw.slice(5);status('Host '+(bluetooth?'Bluetooth':B.address())+': '+code+' · Waiting for opponent','Anfitrión '+(bluetooth?'Bluetooth':B.address())+': '+code+' · Esperando rival')}
 else if(raw==='READY'){connected=true;status('Connected','Conectado');if(session.role==='host'){let m=P.message(session,'start');if(!B.send(JSON.stringify(m))){error('Cannot start');return}setupMatch()}}
 else if(raw.startsWith('MOVE:')){try{const m=JSON.parse(raw.slice(5)),before=session.ready;let accepted=P.receive(session,m,mv=>state&&!isOver()&&turn()!==side&&apply(mv));if(!accepted){error(T('Invalid or out-of-order peer move','Jugada inválida o fuera de orden'));return}if(!before)setupMatch();else{selected=null;render()}}catch{error('Invalid peer data');return}}
 else if(raw==='CLOSED'||raw.startsWith('ERROR:')){error(raw==='CLOSED'?T('Opponent disconnected','Rival desconectado'):raw.slice(6));return}
}}
if(!B){disableSetup(true);$('stop').hidden=true;status('Local multiplayer requires the Android app.','El modo local requiere la aplicación Android.');return;}
let bluetooth=false;
if(B.paired&&B.radio){
 const scan=document.createElement('button'),devices=document.createElement('select');
 scan.textContent=T('Bluetooth · paired phones','Bluetooth · teléfonos vinculados');
 devices.setAttribute('aria-label',scan.textContent);
 devices.hidden=true;
 $('setup').prepend(scan,devices);
 scan.onclick=()=>{
   if(bluetooth){
     bluetooth=false;devices.hidden=true;
     $('address').parentElement.hidden=false;scan.textContent=devices.getAttribute('aria-label');
     status('Wi-Fi','Wi-Fi');return;
   }
   const list=JSON.parse(B.paired());
   if(!list.length){status('Allow Bluetooth, pair phones in Settings, then retry.','Permite Bluetooth, vincula los teléfonos en Ajustes e inténtalo de nuevo.');return}
   devices.replaceChildren(...list.map(([id,name])=>new Option(name||id,id)));
   devices.hidden=false;bluetooth=true;$('address').parentElement.hidden=true;
   scan.textContent=T('Switch to Wi-Fi','Cambiar a Wi-Fi');
   status('Host or choose the host phone and enter its code.','Crea una partida o elige el anfitrión e introduce su código.');
 };
 function connect(host){
   const code=$('code').value.trim();
   if(!host&&!/^\d{6}$/.test(code)){status('Enter six digits','Introduce seis dígitos');return}
   if(!B.radio(host?'':devices.value,code)){status('Check Bluetooth permissions','Revisa los permisos de Bluetooth');return}
   session=P.create(host?'host':'guest',host?$('game').value:null);
   disableSetup(true);status('Connecting…','Conectando…');
 }
 $('host').addEventListener('click',e=>{if(bluetooth){e.stopImmediatePropagation();connect(true)}});
 $('join').addEventListener('click',e=>{if(bluetooth){e.stopImmediatePropagation();connect(false)}});
}
$('host').onclick=()=>{const address=B.address();if(!address){status('Connect to a local Wi-Fi first.','Conéctate a una red Wi-Fi.');return}session=P.create('host',$('game').value);disableSetup(true);B.host(address);status('Starting host…','Iniciando anfitrión…')};
$('join').onclick=()=>{session=P.create('guest',null);disableSetup(true);B.join($('address').value.trim(),$('code').value.trim());status('Connecting…','Conectando…')};
$('stop').onclick=stop;setInterval(poll,130);window.addEventListener('pagehide',()=>B.stop());
})();
