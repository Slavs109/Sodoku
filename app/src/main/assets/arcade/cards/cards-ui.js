(function(){'use strict';
const E=window.CardEngine,$=id=>document.getElementById(id),mode=document.body.dataset.game,profile=new URLSearchParams(location.search).get('profile')||'default',key='arcade-'+mode+'-v1'+(profile==='default'?'':':'+profile);
let data={balance:1000,stacks:[500,500],dealer:1,bet:20,style:'classic',back:'navy',game:null,rounds:0,opponent:'bot',bjTurn:0,bjBanks:[1000,1000]};
try{let raw=JSON.parse(localStorage.getItem(key));if(raw&&Number.isFinite(raw.balance))data=Object.assign(data,raw)}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
// Effects never determine game timing or input availability; rules remain synchronous.
const local=()=>data.opponent==='local';
const es=new URLSearchParams(location.search).get('lang')==='es',tr=(en,sp)=>es?sp:en;
let revealActor=-1;
data.played??=data.rounds;
data.personality??='adaptive';
data.behavior??=0;
data.log??=[];
function record(action){
 const player=mode==='holdem'?data.game.actor:data.bjTurn;
 data.log.push((player+1)+' · '+action);
 if(!local()&&mode==='holdem'&&player===0)data.behavior=.85*data.behavior+.15*(action==='fold'?-1:['raise','bet'].includes(action)?1:0);
}
function personality(){
 if(data.personality!=='adaptive')return data.personality;
 return data.behavior<-.10?'bold':data.behavior>.17?'careful':'balanced';
}

const opponentField=document.createElement('label'),opponentSelect=document.createElement('select');opponentSelect.id='card-opponent';opponentSelect.setAttribute('aria-label','Card opponent');opponentField.textContent='Players';
for(const [value,label] of [['bot',mode==='blackjack'?'Solo dealer':'Computer opponent'],['local',mode==='blackjack'?'Two-player score challenge':'Two players (same device)']]){const option=document.createElement('option');option.value=value;option.textContent=label;opponentSelect.append(option)}
opponentSelect.value=data.opponent;opponentSelect.onchange=()=>{if(data.game?.phase==='play'){opponentSelect.value=data.opponent;return}data.opponent=opponentSelect.value;revealActor=-1;reset()};opponentField.append(opponentSelect);document.querySelector('.settings').prepend(opponentField);
const settings=document.querySelector('.settings');
const personalityLabel=document.createElement('label'),botStyle=document.createElement('select');
personalityLabel.textContent=tr('Rival','Rival');
for(const [id,name] of [['adaptive',tr('Adaptive','Adaptativo')],['bold',tr('Bluffer','Farolero')],['careful',tr('Patient','Paciente')],['balanced',tr('Balanced','Equilibrado')]])botStyle.add(new Option(name,id));
botStyle.value=data.personality;
botStyle.onchange=()=>{data.personality=botStyle.value;save();render()};
personalityLabel.append(botStyle);opponentField.after(personalityLabel);
const capLabel=document.createElement('label'),capSelect=document.createElement('select');
capLabel.textContent=tr('Raises per street','Subidas por ronda');
for(const n of [1,2,3])capSelect.add(new Option(n,n));
capSelect.value=data.raiseCap||3;
capSelect.onchange=()=>{data.raiseCap=Number(capSelect.value);save()};
capLabel.append(capSelect);personalityLabel.after(capLabel);
const hint=document.createElement('button'),history=document.createElement('details'),summary=document.createElement('summary'),moves=document.createElement('p');
history.append(summary,moves);settings.prepend(hint,history);
const actionNames={hit:'Pedir',stand:'Plantarse',double:'Doblar',split:'Dividir',bet:'Apostar',raise:'Subir',fold:'Retirarse',check:'Pasar',call:'Igualar'};
function actionText(a){return es?actionNames[a]:a}
hint.onclick=()=>{
 const s=data.game;
 if(!s||s.phase!=='play'||(mode==='holdem'&&local()&&revealActor!==s.actor))return;
 const a=mode==='blackjack'?E.hintBJ(s):E.botHE(s,()=>.35);
 text('message',tr('Suggestion','Sugerencia')+' · '+actionText(a));
};
const jade=new Option('','jade'),sunset=new Option('','sunset');
$('style').add(jade);$('back').add(sunset);
function updateSettings(){
 const s=data.game;
 personalityLabel.hidden=local()||mode!=='holdem';
 capLabel.hidden=!local()||mode!=='holdem';
 capSelect.disabled=s?.phase==='play';
 botStyle.disabled=s?.phase==='play';
 hint.textContent=tr('Hint','Pista');hint.disabled=s?.phase!=='play'||mode==='holdem'&&(local()?revealActor!==s.actor:s.actor!==0);
 summary.textContent=tr('Actions','Acciones')+' · '+data.log.length;
 moves.textContent=data.log.map(entry=>entry.replace(/[a-z]+$/,actionText)).join('  /  ');
 for(const [o,name,n] of [[jade,tr('Jade','Jade'),3],[sunset,tr('Sunset','Ocaso'),5]]){
   o.disabled=data.played<n;
   o.text=name+(o.disabled?' · '+data.played+'/'+n:' ★');
 }
}
const pass=document.createElement('section');pass.className='pass-curtain';pass.hidden=true;const passText=document.createElement('strong'),passButton=document.createElement('button');passButton.textContent='Reveal my cards';pass.append(passText,passButton);document.querySelector('main').append(pass);
passButton.onclick=()=>{revealActor=data.game?.actor??-1;render()};
const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
const cardMeta=new WeakMap(),textEffects=new WeakMap();
let dealEpoch=0,interactive=false,stagger=0;
function text(id,v){
 let el=$(id);v=String(v);
 if(el.textContent===v)return;
 if(el.classList.contains('chips'))el.dataset.stack=parseInt(v)>=200?'large':parseInt(v)>0?'small':'none';
 const previous=el.textContent;
 el.textContent=v;
 if(!interactive||!previous||(motion?.matches||document.documentElement?.classList.contains('calm')||localStorage.getItem('puzzle-arcade-motion')==='off')||!el.animate)return;
 let frames=null;
 if(['balance','botBalance','pot','stake'].includes(id))frames=[{transform:'scale(1)',filter:'brightness(1)'},{transform:'scale(1.12)',filter:'brightness(1.35)'},{transform:'scale(1)',filter:'brightness(1)'}];
 else if(['message','rounds','street','dealerTotal'].includes(id))frames=[{opacity:.6,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}];
 if(frames){textEffects.get(el)?.cancel();textEffects.set(el,el.animate(frames,{duration:260,easing:'ease-out'}));}
}
const suits={S:'♠',H:'♥',D:'♦',C:'♣'},faces={11:'J',12:'Q',13:'K',14:'A'};
function cEl(c,hide=false,placeholder=false){let d=document.createElement('div');d.className='card';if(placeholder){d.classList.add('placeholder');d.setAttribute('aria-label','Empty card slot');return d}if(hide){d.classList.add('back');d.dataset.back=data.back;d.setAttribute('aria-label','Face down card');d.textContent='◆';return d}d.dataset.style=data.style;if(c.suit==='D'||c.suit==='H')d.classList.add('red');let r=faces[c.rank]||c.rank;d.setAttribute('aria-label',r+' '+suits[c.suit]);for(let [cl,v] of [['rank',r+suits[c.suit]],['suit',suits[c.suit]],['reverse',r+suits[c.suit]]]){let i=document.createElement('span');i.className=cl;i.textContent=v;d.append(i)}return d}
function row(el,cards,hideSecond=false,slots=0,hideAll=false){
 const count=Math.max(cards.length,slots);
 for(let i=0;i<count;i++){
  const c=cards[i],placeholder=!c,hide=!!c&&(hideAll||(hideSecond&&i>0));
  const identity=c?c.rank+'|'+c.suit:null;
  const previous=el.children[i],old=previous&&cardMeta.get(previous);
  const sameCard=old&&old.identity===identity&&(placeholder||old.epoch===dealEpoch);
  if(sameCard&&old.hide===hide){
   // Styling changes do not redeal or replay the animation.
   if(c){if(hide)previous.dataset.back=data.back;else previous.dataset.style=data.style;}
   continue;
  }
  const next=cEl(c,hide,placeholder);
  cardMeta.set(next,{identity,hide,epoch:dealEpoch});
  if(c&&interactive&&!(motion?.matches||document.documentElement?.classList.contains('calm')||localStorage.getItem('puzzle-arcade-motion')==='off')){
   const reveal=sameCard&&old.hide&&!hide;
   next.classList.add(reveal?'card-reveal':'card-arrive');
   next.style.setProperty('--card-delay',Math.min(stagger++,6)*55+'ms');
   if(reveal)next.dataset.revealBack=data.back;
   next.addEventListener('animationend',e=>{if(e.target===next){next.classList.remove('card-reveal','card-arrive');delete next.dataset.revealBack;next.style.removeProperty('--card-delay')}},{once:true});
  }
  if(previous)previous.replaceWith(next);else el.append(next);
 }
 while(el.children.length>count)el.lastElementChild.remove();
}
function reset(){if(data.game?.phase==='play')return;data.balance=1000;data.bjTurn=0;data.bjBanks=[1000,1000];data.stacks=[500,500];data.game=null;data.log=[];data.rounds=0;data.bet=20;save();render()}
$('style').value=data.style;$('back').value=data.back;
$('style').onchange=e=>{data.style=e.target.value;save();render()};$('back').onchange=e=>{data.back=e.target.value;save();render()};$('reset').onclick=reset;
function nextTurn(){return local()&&data.game?.phase==='done'?1-data.bjTurn:data.bjTurn}
function available(){return local()?data.bjBanks[nextTurn()]:data.balance}
function bjDeal(){if(data.game?.phase==='play')return;if(data.bet>available()||data.bet<2)return;if(local()){data.bjTurn=nextTurn();data.balance=data.bjBanks[data.bjTurn];}data.log=[];dealEpoch++;data.game=E.startBJ(data.balance,data.bet);updateBJ()}
function updateBJ(){data.balance=data.game.balance;if(local())data.bjBanks[data.bjTurn]=data.balance;if(data.game.phase==='done'){data.rounds++;data.played++;if(data.game.hands?.some(h=>['Win','Blackjack'].includes(h.result)))parent.postMessage({type:'puzzle-complete',game:mode,score:100,eventId:key+'-'+data.rounds+'-'+data.game.hands.map(h=>h.cards.map(c=>c.rank+c.suit).join('')).join('')},'*');}save();render(true)}
function bjAct(a){if(!data.game||!E.bjLegal(data.game).includes(a))return;record(a);E.bjAct(data.game,a);updateBJ()}
function renderBJ(){let s=data.game,play=s?.phase==='play';if(local())text('rounds','Player '+(nextTurn()+1)+' · '+data.bjBanks[0]+' / '+data.bjBanks[1]+' chips');text('balance',available()+' chips');text('stake',data.bet+' chips');if(!local())text('rounds',data.rounds+(data.rounds===1?' round':' rounds'));text('message',s?.message||'Set your practice stake, then deal.');$('deal').disabled=!!play||available()<data.bet;$('less').disabled=!!play||data.bet<=2;$('more').disabled=!!play||data.bet+2>available();$('reset').disabled=!!play;let legal=s?E.bjLegal(s):[];['hit','stand','double','split'].forEach(a=>$(a).disabled=!legal.includes(a));row($('dealer'),s?.dealer||[],!!play,2);text('dealerTotal',s?(play?'Showing '+E.total([s.dealer[0]]).value:'Total '+E.total(s.dealer).value):'Dealer stands on 17');let hands=$('hands'),current=s?.hands||[{cards:[],bet:0}];hands.classList.toggle('two',current.length>1);
 for(let [i,h] of current.entries()){
  let block=hands.children[i];
  if(!block){block=document.createElement('div');const title=document.createElement('h2'),cards=document.createElement('div');cards.className='cards';block.append(title,cards);hands.append(block)}
  block.className='hand'+(play&&s.active===i?' active':'');
  const title=(s?.hands.length>1?'Hand '+(i+1):'Your hand')+(h.cards.length?' · '+E.total(h.cards).value:'')+(h.result?' · '+h.result:'');
  if(block.firstElementChild.textContent!==title)block.firstElementChild.textContent=title;
  row(block.lastElementChild,h.cards,false,2);
 }
 while(hands.children.length>current.length)hands.lastElementChild.remove();}
function runBot(){let s=data.game;if(local()||!s||s.phase!=='play'||s.actor!==1)return;let count=0;while(s.phase==='play'&&s.actor===1&&count++<8){const action=E.botHE(s,Math.random,personality());record(action);E.actHE(s,action);}syncHE()}
function syncHE(){data.stacks=data.game.stack.slice();if(data.game.phase==='done'){data.rounds++;data.played++;if(data.game.result===0)parent.postMessage({type:'puzzle-complete',game:mode,score:100,eventId:key+'-'+data.rounds+'-'+data.game.hole[0].map(c=>c.rank+c.suit).join('')},'*');}save();render(true)}
function heDeal(){if(data.game?.phase==='play'||data.stacks.some(x=>x<10))return;data.dealer=1-data.dealer;data.log=[];dealEpoch++;revealActor=-1;data.startStack=data.stacks[0];data.game=E.startHE(data.stacks,data.dealer);if(local())data.game.raiseCap=data.raiseCap||3;syncHE();runBot()}
function heAct(a){let s=data.game;if(!s||(!local()&&s.actor!==0)||(local()&&revealActor!==s.actor)||!E.legalHE(s).includes(a))return;record(a);E.actHE(s,a);if(local())revealActor=-1;syncHE();runBot()}
function renderHE(){
 const label1=local()?tr('Player 1','Jugador 1'):tr('You','Tú'),label2=local()?tr('Player 2','Jugador 2'):'Bot';
 for(const [selector,label] of [['.stack-row span:first-child',label1],['.stack-row span:last-child',label2],['.table > div:first-child h2',label2],['.table > div:last-child h2',local()?label1:tr('Your hand','Tu mano')]]){
  document.querySelector(selector).firstChild.nodeValue=label+' ';
 }
 let s=data.game,play=s?.phase==='play';text('balance',data.stacks[0]+' chips');text('botBalance',data.stacks[1]+' chips');text('rounds',data.rounds+(data.rounds===1?' hand':' hands'));text('message',s?s.message+(play?(s.actor===0?' · Your turn':''):''):'Heads-up limit poker · Start a new hand');text('pot',(s?.pot||0)+' chips');text('street',s?E.STREETS[s.street]:'Ready');text('dealerLabel',s?(s.dealer===0?'You are dealer':'Bot is dealer'):'Blinds 5 / 10');$('deal').disabled=!!play||data.stacks.some(x=>x<10);$('reset').disabled=!!play;let a=play&&(local()?revealActor===s.actor:s.actor===0)?E.legalHE(s):[];['fold','check','call','bet','raise'].forEach(x=>$(x).disabled=!a.includes(x));text('call','Call'+(a.includes('call')?' '+(Math.max(...s.wager)-s.wager[s.actor]):''));text('bet','Bet'+(a.includes('bet')?' '+(s.street>=2?20:10):''));text('raise','Raise'+(a.includes('raise')?' '+(s.street>=2?20:10):''));row($('board'),s?.board||[],false,5);row($('player'),s?.hole[0]||[],false,2,!!s&&local()&&(s.phase==='play'?revealActor!==0:s.street!==4));row($('bot'),s?.hole[1]||[],false,2,!!s&&(local()?(s.phase==='play'?revealActor!==1:s.street!==4):(s.phase!=='done'||s.street!==4)));text('youRank',s&&s.board.length>=3&&(!local()||s.phase==='done'&&s.street===4||revealActor===0)?E.TYPES[E.best([...s.hole[0],...s.board])[0]]:'');text('botRank',s?.ranks?E.TYPES[s.ranks[1][0]]:'');pass.hidden=!local()||!play||revealActor===s.actor;if(!pass.hidden)passText.textContent='Pass device to Player '+(s.actor+1);if(local()){text('message',play?'Player '+(s.actor+1)+' to act':s?(s.result===-1?'Split pot':'Player '+(s.result+1)+' wins'):'Two-player practice');text('dealerLabel',s?'Player '+(s.dealer+1)+' is dealer':'Blinds 5 / 10')}}
function render(effects=false){updateSettings();opponentSelect.disabled=data.game?.phase==='play';interactive=effects;stagger=0;try{if(mode==='blackjack')renderBJ();else renderHE()}finally{interactive=false}}
if(mode==='blackjack'){$('deal').onclick=bjDeal;for(let a of ['hit','stand','double','split'])$(a).onclick=()=>bjAct(a);$('less').onclick=()=>{data.bet=Math.max(2,data.bet-2);save();render(true)};$('more').onclick=()=>{data.bet=Math.min(available(),data.bet+2);save();render(true)}}else{$('deal').onclick=heDeal;for(let a of ['fold','check','call','bet','raise'])$(a).onclick=()=>heAct(a)}
try{render();if(mode==='holdem')runBot()}catch(e){data.game=null;save();render()}
})();
