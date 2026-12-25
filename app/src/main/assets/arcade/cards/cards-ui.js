(function(){'use strict';
const E=window.CardEngine,$=id=>document.getElementById(id),mode=document.body.dataset.game,profile=new URLSearchParams(location.search).get('profile')||'default',key='arcade-'+mode+'-v1'+(profile==='default'?'':':'+profile);
let data={balance:1000,stacks:[500,500],dealer:1,bet:20,style:'classic',back:'navy',game:null,rounds:0,opponent:'bot',bjTurn:0,bjBanks:[1000,1000]};
try{let raw=JSON.parse(localStorage.getItem(key));if(raw&&Number.isFinite(raw.balance))data=Object.assign(data,raw)}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(data))}catch{}}
// Effects never determine game timing or input availability; rules remain synchronous.
const local=()=>data.opponent==='local';
let revealActor=-1;
const opponentField=document.createElement('label'),opponentSelect=document.createElement('select');opponentSelect.id='card-opponent';opponentSelect.setAttribute('aria-label','Card opponent');opponentField.textContent='Players';
for(const [value,label] of [['bot',mode==='blackjack'?'Solo dealer':'Computer opponent'],['local',mode==='blackjack'?'Two-player score challenge':'Two players (same device)']]){const option=document.createElement('option');option.value=value;option.textContent=label;opponentSelect.append(option)}
opponentSelect.value=data.opponent;opponentSelect.onchange=()=>{if(data.game?.phase==='play'){opponentSelect.value=data.opponent;return}data.opponent=opponentSelect.value;revealActor=-1;reset()};opponentField.append(opponentSelect);document.querySelector('.settings').prepend(opponentField);
const pass=document.createElement('section');pass.className='pass-curtain';pass.hidden=true;const passText=document.createElement('strong'),passButton=document.createElement('button');passButton.textContent='Reveal my cards';pass.append(passText,passButton);document.querySelector('main').append(pass);
passButton.onclick=()=>{revealActor=data.game?.actor??-1;render()};
const motion=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
const cardMeta=new WeakMap(),textEffects=new WeakMap();
let dealEpoch=0,interactive=false,stagger=0;
function text(id,v){
 let el=$(id);v=String(v);
 if(el.textContent===v)return;
 const previous=el.textContent;
 el.textContent=v;
 if(!interactive||!previous||motion?.matches||!el.animate)return;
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
  if(c&&interactive&&!motion?.matches){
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
function reset(){if(data.game?.phase==='play')return;data.balance=1000;data.bjTurn=0;data.bjBanks=[1000,1000];data.stacks=[500,500];data.game=null;data.rounds=0;data.bet=20;save();render()}
$('style').value=data.style;$('back').value=data.back;
$('style').onchange=e=>{data.style=e.target.value;save();render()};$('back').onchange=e=>{data.back=e.target.value;save();render()};$('reset').onclick=reset;
function bjDeal(){if(data.game?.phase==='play')return;if(local()){if(data.game?.phase==='done'){data.bjTurn=1-data.bjTurn;}data.balance=data.bjBanks[data.bjTurn];}if(data.bet>data.balance||data.bet<2)return;dealEpoch++;data.game=E.startBJ(data.balance,data.bet);updateBJ()}
function updateBJ(){data.balance=data.game.balance;if(local())data.bjBanks[data.bjTurn]=data.balance;if(data.game.phase==='done'){data.rounds++;if(data.game.hands?.some(h=>['Win','Blackjack'].includes(h.result)))parent.postMessage({type:'puzzle-complete',game:mode,score:100,eventId:key+'-'+data.rounds+'-'+data.game.hands.map(h=>h.cards.map(c=>c.rank+c.suit).join('')).join('')},'*');}save();render(true)}
function bjAct(a){if(!data.game||!E.bjLegal(data.game).includes(a))return;E.bjAct(data.game,a);updateBJ()}
function renderBJ(){let s=data.game,play=s?.phase==='play';if(local())text('rounds','Player '+(data.bjTurn+1)+' · '+data.bjBanks[0]+' / '+data.bjBanks[1]+' chips');text('balance',data.balance+' chips');text('stake',data.bet+' chips');if(!local())text('rounds',data.rounds+(data.rounds===1?' round':' rounds'));text('message',s?.message||'Set your practice stake, then deal.');$('deal').disabled=!!play||data.balance<data.bet;$('less').disabled=!!play||data.bet<=2;$('more').disabled=!!play||data.bet+2>data.balance;$('reset').disabled=!!play;let legal=s?E.bjLegal(s):[];['hit','stand','double','split'].forEach(a=>$(a).disabled=!legal.includes(a));row($('dealer'),s?.dealer||[],!!play,2);text('dealerTotal',s?(play?'Showing '+E.total([s.dealer[0]]).value:'Total '+E.total(s.dealer).value):'Dealer stands on 17');let hands=$('hands'),current=s?.hands||[{cards:[],bet:0}];hands.classList.toggle('two',current.length>1);
 for(let [i,h] of current.entries()){
  let block=hands.children[i];
  if(!block){block=document.createElement('div');const title=document.createElement('h2'),cards=document.createElement('div');cards.className='cards';block.append(title,cards);hands.append(block)}
  block.className='hand'+(play&&s.active===i?' active':'');
  const title=(s?.hands.length>1?'Hand '+(i+1):'Your hand')+(h.cards.length?' · '+E.total(h.cards).value:'')+(h.result?' · '+h.result:'');
  if(block.firstElementChild.textContent!==title)block.firstElementChild.textContent=title;
  row(block.lastElementChild,h.cards,false,2);
 }
 while(hands.children.length>current.length)hands.lastElementChild.remove();}
function runBot(){let s=data.game;if(local()||!s||s.phase!=='play'||s.actor!==1)return;let count=0;while(s.phase==='play'&&s.actor===1&&count++<8){E.actHE(s,E.botHE(s));}syncHE()}
function syncHE(){data.stacks=data.game.stack.slice();if(data.game.phase==='done'){data.rounds++;if(data.game.result===0)parent.postMessage({type:'puzzle-complete',game:mode,score:100,eventId:key+'-'+data.rounds+'-'+data.game.hole[0].map(c=>c.rank+c.suit).join('')},'*');}save();render(true)}
function heDeal(){if(data.game?.phase==='play'||data.stacks.some(x=>x<10))return;data.dealer=1-data.dealer;dealEpoch++;revealActor=-1;data.startStack=data.stacks[0];data.game=E.startHE(data.stacks,data.dealer);syncHE();runBot()}
function heAct(a){let s=data.game;if(!s||(!local()&&s.actor!==0)||(local()&&revealActor!==s.actor)||!E.legalHE(s).includes(a))return;E.actHE(s,a);if(local())revealActor=-1;syncHE();runBot()}
function renderHE(){let s=data.game,play=s?.phase==='play';text('balance',data.stacks[0]+' chips');text('botBalance',data.stacks[1]+' chips');text('rounds',data.rounds+(data.rounds===1?' hand':' hands'));text('message',s?s.message+(play?(s.actor===0?' · Your turn':''):''):'Heads-up limit poker · Start a new hand');text('pot',(s?.pot||0)+' chips');text('street',s?E.STREETS[s.street]:'Ready');text('dealerLabel',s?(s.dealer===0?'You are dealer':'Bot is dealer'):'Blinds 5 / 10');$('deal').disabled=!!play||data.stacks.some(x=>x<10);$('reset').disabled=!!play;let a=play&&(local()?revealActor===s.actor:s.actor===0)?E.legalHE(s):[];['fold','check','call','bet','raise'].forEach(x=>$(x).disabled=!a.includes(x));text('call','Call'+(a.includes('call')?' '+(Math.max(...s.wager)-s.wager[0]):''));text('bet','Bet'+(a.includes('bet')?' '+(s.street>=2?20:10):''));text('raise','Raise'+(a.includes('raise')?' '+(s.street>=2?20:10):''));row($('board'),s?.board||[],false,5);row($('player'),s?.hole[0]||[],false,2,!!s&&local()&&(s.phase==='play'?revealActor!==0:s.street!==4));row($('bot'),s?.hole[1]||[],false,2,!!s&&(local()?(s.phase==='play'?revealActor!==1:s.street!==4):(s.phase!=='done'||s.street!==4)));text('youRank',s&&s.board.length>=3&&(!local()||s.phase==='done'&&s.street===4||revealActor===0)?E.TYPES[E.best([...s.hole[0],...s.board])[0]]:'');text('botRank',s?.ranks?E.TYPES[s.ranks[1][0]]:'');pass.hidden=!local()||!play||revealActor===s.actor;if(!pass.hidden)passText.textContent='Pass device to Player '+(s.actor+1);if(local()){text('message',play?'Player '+(s.actor+1)+' to act':s?(s.result===-1?'Split pot':'Player '+(s.result+1)+' wins'):'Two-player practice');text('dealerLabel',s?'Player '+(s.dealer+1)+' is dealer':'Blinds 5 / 10')}}
function render(effects=false){opponentSelect.disabled=data.game?.phase==='play';interactive=effects;stagger=0;try{if(mode==='blackjack')renderBJ();else renderHE()}finally{interactive=false}}
if(mode==='blackjack'){$('deal').onclick=bjDeal;for(let a of ['hit','stand','double','split'])$(a).onclick=()=>bjAct(a);$('less').onclick=()=>{data.bet=Math.max(2,data.bet-2);save();render(true)};$('more').onclick=()=>{data.bet=Math.min(data.balance,data.bet+2);save();render(true)}}else{$('deal').onclick=heDeal;for(let a of ['fold','check','call','bet','raise'])$(a).onclick=()=>heAct(a)}
try{render();if(mode==='holdem')runBot()}catch(e){data.game=null;save();render()}
})();
