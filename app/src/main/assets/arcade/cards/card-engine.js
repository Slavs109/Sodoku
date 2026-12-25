(function(root){'use strict';
function deck(rng=Math.random){let d=[];for(let suit of ['S','H','D','C'])for(let rank=2;rank<=14;rank++)d.push({rank,suit});for(let i=d.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[d[i],d[j]]=[d[j],d[i]];}return d}
function draw(d){if(!d.length)throw Error('Deck exhausted');return d.pop()}
function total(cards){let value=0,aces=0;for(let c of cards){value+=c.rank===14?11:Math.min(c.rank,10);if(c.rank===14)aces++;}let soft=aces;while(value>21&&soft){value-=10;soft--;}return {value,soft:soft>0}}
function blackjack(s){return s.length===2&&total(s).value===21}
function startBJ(balance,bet,d=deck()){if(!Number.isSafeInteger(bet)||bet<2||bet%2||bet>balance)throw Error('Invalid stake');let p=[draw(d)],dealer=[draw(d)];p.push(draw(d));dealer.push(draw(d));let s={deck:d,dealer,hands:[{cards:p,bet,done:false,split:false}],active:0,balance:balance-bet,phase:'play',message:'Your move'};if(blackjack(p)||blackjack(dealer))finishBJ(s);return s}
function finishBJ(s){const dv=total(s.dealer).value;let natural=blackjack(s.dealer);if(!natural&&s.hands.some(h=>total(h.cards).value<=21&&!(blackjack(h.cards)&&!h.split))){while(total(s.dealer).value<17)s.dealer.push(draw(s.deck));}
let value=total(s.dealer).value;let msgs=[];for(let h of s.hands){let v=total(h.cards).value,payout=0;if(v>21)h.result='Bust';else if(!h.split&&blackjack(h.cards)){if(natural){h.result='Push';payout=h.bet}else{h.result='Blackjack';payout=h.bet*2.5}}else if(natural)h.result='Dealer blackjack';else if(value>21||v>value){h.result='Win';payout=h.bet*2}else if(v===value){h.result='Push';payout=h.bet}else h.result='Dealer wins';s.balance+=payout;msgs.push(h.result);h.done=true;}
s.phase='done';s.message=msgs.join(' · ');return s}
function bjLegal(s){if(s.phase!=='play')return [];let h=s.hands[s.active],a=['hit','stand'];if(h.cards.length===2&&s.balance>=h.bet)a.push('double');if(s.hands.length===1&&h.cards.length===2&&h.cards[0].rank===h.cards[1].rank&&s.balance>=h.bet)a.push('split');return a}
function nextBJ(s){if(!s.hands[s.active].done)return s;let i=s.hands.findIndex(h=>!h.done);if(i<0)return finishBJ(s);s.active=i;return s}
function bjAct(s,a){if(!bjLegal(s).includes(a))return s;let h=s.hands[s.active];if(a==='hit'){h.cards.push(draw(s.deck));h.done=total(h.cards).value>=21;}if(a==='stand')h.done=true;if(a==='double'){s.balance-=h.bet;h.bet*=2;h.cards.push(draw(s.deck));h.done=true;}if(a==='split'){s.balance-=h.bet;let c=h.cards.pop();let ace=c.rank===14;h.cards.push(draw(s.deck));h.split=true;h.done=ace||total(h.cards).value===21;s.hands.push({cards:[c,draw(s.deck)],bet:h.bet,split:true,done:ace});if(total(s.hands[1].cards).value===21)s.hands[1].done=true;}return nextBJ(s)}
const TYPES=['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'];
function compare(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)-(b[i]||0)}return 0}
function rank5(cards){let ranks=cards.map(c=>c.rank).sort((a,b)=>b-a),f=cards.every(c=>c.suit===cards[0].suit),u=[...new Set(ranks)],st=u.length===5&&(u[0]-u[4]===4?u[0]:u.join(',')==='14,5,4,3,2'?5:0);let counts=ranks.reduce((m,r)=>(m[r]=(m[r]||0)+1,m),{}),g=Object.keys(counts).map(Number).sort((a,b)=>counts[b]-counts[a]||b-a);if(f&&st)return [8,st];if(counts[g[0]]===4)return [7,g[0],g[1]];if(counts[g[0]]===3&&counts[g[1]]===2)return [6,g[0],g[1]];if(f)return [5,...ranks];if(st)return [4,st];if(counts[g[0]]===3)return [3,...g];if(counts[g[0]]===2&&counts[g[1]]===2)return [2,...g];if(counts[g[0]]===2)return [1,...g];return [0,...ranks]}
function best(cards){if(cards.length<5)throw Error('Need five cards');let b=[-1];for(let i=0;i<cards.length-4;i++)for(let j=i+1;j<cards.length-3;j++)for(let k=j+1;k<cards.length-2;k++)for(let l=k+1;l<cards.length-1;l++)for(let m=l+1;m<cards.length;m++){let r=rank5([cards[i],cards[j],cards[k],cards[l],cards[m]]);if(compare(r,b)>0)b=r}return b}
const STREETS=['Pre-flop','Flop','Turn','River','Showdown'];
function post(s,i,n){n=Math.min(n,s.stack[i]);s.stack[i]-=n;s.wager[i]+=n;s.pot+=n}
function startHE(stacks=[500,500],dealer=0,d=deck()){if(stacks.some(x=>x<10))throw Error('Not enough chips');let hole=[[],[]];for(let r=0;r<2;r++)for(let i=0;i<2;i++)hole[i].push(draw(d));let s={deck:d,stack:stacks.slice(),hole,board:[],dealer,street:0,phase:'play',actor:dealer,pot:0,wager:[0,0],acted:[false,false],raises:0,message:'Blinds posted'};post(s,dealer,5);post(s,1-dealer,10);return s}
function maxWager(s,i){return Math.min(s.wager[i]+s.stack[i],s.wager[1-i]+s.stack[1-i])}
function legalHE(s){if(s.phase!=='play')return [];let i=s.actor,j=1-i,c=Math.max(...s.wager)-s.wager[i],bet=s.street>=2?20:10,m=maxWager(s,i);let a=c?['fold','call']:['check'];if(s.raises<([1,2,3].includes(s.raiseCap)?s.raiseCap:3)&&m>=Math.max(...s.wager)+bet&&s.stack[i]>=c+bet)a.push(c||Math.max(...s.wager)>0?'raise':'bet');return a}
function award(s,winner,msg){if(winner===-1){s.stack[0]+=Math.floor(s.pot/2)+(s.pot%2&&s.dealer===1?1:0);s.stack[1]+=Math.floor(s.pot/2)+(s.pot%2&&s.dealer===0?1:0);}else s.stack[winner]+=s.pot;s.result=winner;s.awarded=s.pot;s.pot=0;s.phase='done';s.message=msg;return s}
function advanceHE(s){if(s.street===3){let r=s.hole.map(h=>best([...h,...s.board])),c=compare(r[0],r[1]);s.ranks=r;s.street=4;return award(s,c===0?-1:c>0?0:1,c===0?'Split pot':(c>0?'You win':'Bot wins')+' · '+TYPES[r[c>0?0:1][0]])}s.street++;draw(s.deck);for(let n=0;n<(s.street===1?3:1);n++)s.board.push(draw(s.deck));s.wager=[0,0];s.acted=[false,false];s.raises=0;s.actor=1-s.dealer;if(s.stack.some(x=>x===0))return advanceHE(s);s.message=STREETS[s.street];return s}
function actHE(s,a){if(!legalHE(s).includes(a))return s;let i=s.actor,j=1-i,c=Math.max(...s.wager)-s.wager[i];if(a==='fold')return award(s,j,i===0?'You folded':'Bot folded · You win');if(a==='call'){let n=Math.min(c,s.stack[i]);post(s,i,n);if(s.wager[i]<s.wager[j]){let refund=s.wager[j]-s.wager[i];s.wager[j]-=refund;s.pot-=refund;s.stack[j]+=refund}}if(a==='bet'||a==='raise'){post(s,i,c+(s.street>=2?20:10));s.acted[j]=false;s.raises++}s.acted[i]=true;if(s.wager[0]===s.wager[1]&&(s.acted.every(Boolean)||s.stack.some(x=>x===0)))return advanceHE(s);s.actor=j;s.message=(i===0?'You':'Bot')+' '+(a==='raise'?'raised':a==='bet'?'bet':a+'ed');return s}
// Decisions use only the acting player's cards and public information.
function botHE(s,rng=Math.random,style='balanced'){
 const a=legalHE(s);
 if(!a.length)return;
 const h=s.hole[s.actor],pair=h[0].rank===h[1].rank;
 const strength=s.board.length?best([...h,...s.board])[0]/8:(pair?.65:Math.max(h[0].rank,h[1].rank)/25);
 const r=rng(),bold=style==='bold',careful=style==='careful';
 const pressure=bold?.78:careful?.28:.45;
 const threshold=bold?.10:careful?.37:.20;
 const push=a.includes('raise')?'raise':a.includes('bet')?'bet':null;
 if(push&&(strength>=threshold&&r<pressure||bold&&r<.12))return push;
 if(a.includes('call'))return strength<.15&&r<(careful?.64:bold?.1:.23)?'fold':'call';
 return 'check';
}
function hintBJ(s){
 const legal=bjLegal(s);
 if(!legal.length)return;
 const hand=s.hands[s.active].cards,{soft,value}=total(hand),up=s.dealer[0].rank===14?11:Math.min(10,s.dealer[0].rank);
 if(legal.includes('split')&&[8,14].includes(hand[0].rank))return 'split';
 if(soft){
  if(legal.includes('double')&&value>=13&&value<=18&&up<=6&&up>=(value>=17?3:value>=15?4:5))return 'double';
  return value>=19||value===18&&up<=8?'stand':'hit';
 }
 if(legal.includes('double')&&(value===11&&up<11||value===10&&up<=9||value===9&&up>=3&&up<=6))return 'double';
 return value>=17||value>=13&&up<=6||value===12&&up>=4&&up<=6?'stand':'hit';
}
const api={hintBJ,deck,total,blackjack,startBJ,bjAct,bjLegal,rank5,best,compare,TYPES,STREETS,startHE,actHE,legalHE,botHE};if(typeof module==='object'&&module.exports)module.exports=api;else root.CardEngine=api;
})(typeof globalThis==='object'?globalThis:this);
