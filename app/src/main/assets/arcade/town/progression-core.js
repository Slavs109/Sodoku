/* Original Puzzle Arcade progression module; no dependencies. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory;else root.PuzzleProgress=factory(root.localStorage,()=>new Date(),()=>root.dispatchEvent(new CustomEvent('puzzle-progress')))})(typeof globalThis!=='undefined'?globalThis:this,function createProgress(storage,now=()=>new Date(),notify=()=>{}){
const KEY='puzzle.progression.v1', GAMES=['sudoku','killer','mini','giant','samurai','nonograms','2048','kakuro','kenken','numbermatch','solitaire','mahjong','flow','block','sliding','chess','wordsearch','checkers','crosswords','holdem','minesweeper','blackjack','pinball'];
const catalog={character:['Explorer','Knight','Scholar','Artist','Inventor','Ranger'],outfit:['Classic','Scarlet','Forest','Sky','Gold','Royal'],pet:['Corgi','Cat','Rabbit','Fox','Owl','Dragon'],wall:['Cream','Rose','Mint','Lilac','Blue','Gold'],floor:['Oak','Slate','Terracotta','Mosaic','Marble','Ivory'],roof:['Terracotta','Sage','Indigo','Gold','Plum','Copper'],furniture:['Desk','Bookcase','Sofa','Arcade cabinet','Fireplace','Piano'],plant:['Daisies','Lavender','Tulips','Sunflowers','Roses','Bonsai'],garden:['Stone path','Pond','Fountain','Gazebo','Bench','Orchard']};
const keys=Object.keys(catalog), price=i=>i===0?0:i*60, clone=x=>JSON.parse(JSON.stringify(x)), integer=(v,cap=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=cap;
const idIs=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(id), dateKey=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const weekKey=d=>{let n=new Date(d.getFullYear(),d.getMonth(),d.getDate());n.setDate(n.getDate()-((n.getDay()+6)%7));return dateKey(n)};
const hash=s=>{let h=2166136261;for(const c of s){h=Math.imul(h^c.charCodeAt(0),16777619)}return h>>>0};
const level=xp=>Math.floor((Math.sqrt(1+xp/25)-1)/2)+1;
function blank(id,name){return{id,name,xp:0,coins:100,wins:0,game:{},owned:Object.fromEntries(keys.map(k=>[k,[0]])),look:Object.fromEntries(keys.map(k=>[k,0])),petXP:0,lastPet:'',petActions:0,history:{},daily:{},weekly:{},seasonal:{},journey:0,placement:{house:[0,-1,-1,-1,-1,-1],garden:[0,-1,-1,-1,-1,-1]}}}
function fresh(){return{v:1,current:'default',profiles:[blank('default','Player')]}}
function validRecent(a){
 return a===undefined||Array.isArray(a)&&a.length<=20&&a.every(x=>integer(x,1000000));
}
function mastery(game){
 const g=active().game[game==='classic'?'sudoku':game];
 const recent=g?.recent||[], wins=g?.wins||0;
 return {wins,best:g?.best||0,rank:Math.floor(Math.sqrt(wins)),next:(Math.floor(Math.sqrt(wins))+1)**2,
   recent,average:recent.length?Math.round(recent.reduce((a,b)=>a+b,0)/recent.length):0};
}
function profileValid(p){
 if(!p||!idIs(p.id)||typeof p.name!=='string'||p.name.length<1||p.name.length>40||!['xp','coins','wins','petXP','petActions'].every(k=>integer(p[k]))||typeof p.lastPet!=='string'||p.lastPet.length>10)return false;
 if(p.journey!==undefined&&!integer(p.journey))return false;
 if(p.placement!==undefined&&(!p.placement||!['house','garden'].every(k=>Array.isArray(p.placement[k])&&p.placement[k].length===6&&p.placement[k].every(i=>i===-1||integer(i,catalog[k==='house'?'furniture':'garden'].length-1)&&p.owned[k==='house'?'furniture':'garden'].includes(i)))))return false;
 if(p.seasonal!==undefined&&(!p.seasonal||!Object.entries(p.seasonal).every(([k,v])=>/^\d{4}-Q[1-4]$/.test(k)&&integer(v))))return false;
 if(!p.game||!p.history||!p.daily||!p.weekly||!p.owned||!p.look)return false;
 if(!Object.keys(p.game).every(g=>GAMES.includes(g)&&integer(p.game[g]?.wins)&&integer(p.game[g]?.best)&&validRecent(p.game[g].recent)))return false;
 if(!keys.every(k=>Array.isArray(p.owned[k])&&p.owned[k].every(i=>integer(i,catalog[k].length-1))&&p.owned[k].includes(0)&&p.owned[k].includes(p.look[k])))return false;
 if(!Object.keys(p.history).every(k=>idIs(k)&&p.history[k]===true))return false;
 return [p.daily,p.weekly].every(o=>Object.keys(o).every(k=>/^\d{4}-\d\d-\d\d$/.test(k)&&o[k]&&integer(o[k].score)&&typeof o[k].claimed==='boolean'));
}
function validate(s){return !!(s&&s.v===1&&Array.isArray(s.profiles)&&s.profiles.length>=1&&s.profiles.length<=100&&s.profiles.every(profileValid)&&new Set(s.profiles.map(p=>p.id)).size===s.profiles.length&&s.profiles.some(p=>p.id===s.current))}
function read(){try{let s=JSON.parse(storage.getItem(KEY));if(validate(s))return s}catch{}return fresh()}
function write(d){if(!validate(d))throw new Error('Invalid progression');storage.setItem(KEY,JSON.stringify(d));notify();return d}
function mutate(fn){const d=read(),p=d.profiles.find(p=>p.id===d.current),r=fn(p,d);write(d);return r}
function active(){const d=read(),p=d.profiles.find(p=>p.id===d.current);return {...p,level:level(p.xp),petLevel:Math.floor(p.petXP/50)+1}}
function profileList(){const d=read();return d.profiles.map(p=>({id:p.id,name:p.name,level:level(p.xp),active:d.current===p.id}))}
function createProfile(name){name=String(name??'').trim().slice(0,40);if(!name)throw new Error('Name required');return mutate((p,d)=>{if(d.profiles.length>=100)throw new Error('Profile storage limit');let id='p-'+now().getTime().toString(36)+'-'+Math.random().toString(36).slice(2,9);d.profiles.push(blank(id,name));d.current=id;return id})}
function setProfile(id){return mutate((p,d)=>{if(!d.profiles.some(p=>p.id===id))throw new Error('Unknown profile');d.current=id;return id})}
function calendar(p=active()){const d=now(),day=dateKey(d),week=weekKey(d),dailyGame=GAMES[hash(day)%GAMES.length],weeklyGame=GAMES[hash(week+'weekly')%GAMES.length],season=Math.floor(d.getMonth()/3),daily=p.daily[day]||{score:0,claimed:false},weekly=p.weekly[week]||{score:0,claimed:false},bots=['Milo','Pip','Ada','Luna'].map((name,i)=>({name,score:20+hash(week+name)%180,bot:true}));const board=[{name:p.name,score:weekly.score,bot:false},...bots].sort((a,b)=>b.score-a.score);const seasonKey=d.getFullYear()+'-Q'+(season+1),seasonGame=GAMES[hash(seasonKey+'seasonal')%GAMES.length],seasonWins=p.seasonal?.[seasonKey]||0;return{day,week,dailyGame,weeklyGame,daily,weekly,season,seasonKey,seasonGame,seasonWins,dailySeed:hash(day),weeklySeed:hash(week),seasonSeed:hash(seasonKey),board,rank:board.findIndex(x=>!x.bot)+1}}
function award(game,score=0,eventId){if(game==='classic')game='sudoku';if(!GAMES.includes(game)||!Number.isFinite(score)||score<0)throw new Error('Invalid game result');score=Math.min(1000000,Math.floor(score));return mutate(p=>{let id=eventId?String(eventId).replace(/[^a-zA-Z0-9_-]/g,'_').slice(0,64):null;if(id&&p.history[id])return{duplicate:true};if(id){p.history[id]=true;const hs=Object.keys(p.history);if(hs.length>1000)delete p.history[hs[0]]}const xp=25+Math.min(75,Math.floor(score/50)),coins=10+Math.min(40,Math.floor(score/100));p.xp=Math.min(Number.MAX_SAFE_INTEGER,p.xp+xp);p.coins=Math.min(Number.MAX_SAFE_INTEGER,p.coins+coins);p.wins++;let g=p.game[game]||(p.game[game]={wins:0,best:0});g.recent=[score,...(g.recent||[])].slice(0,20);g.wins++;g.best=Math.max(g.best,score);const e=calendar(p);let dailyBonus=0;if(game===e.dailyGame){const dr=p.daily[e.day]||(p.daily[e.day]={score:0,claimed:false});dr.score=Math.max(dr.score,score,1);if(!dr.claimed){dr.claimed=true;dailyBonus=30;p.coins+=dailyBonus;p.xp+=20}}if(game===e.weeklyGame){let wr=p.weekly[e.week]||(p.weekly[e.week]={score:0,claimed:false});wr.score+=Math.max(1,xp)}let seasonalBonus=0;if(game===e.seasonGame){p.seasonal??={};p.seasonal[e.seasonKey]=e.seasonWins+1;if(p.seasonal[e.seasonKey]===3){seasonalBonus=90;p.coins+=90;p.xp+=50}}
 const goal=campaignGoal(p);if(goal.game===game){p.journey=(p.journey||0)+1;if(p.journey%GAMES.length===0){p.coins+=150;p.xp+=100}}
 return{xp,coins:coins+dailyBonus+seasonalBonus,level:level(p.xp)}})}
function claimWeekly(){return mutate(p=>{const e=calendar(p);if(e.weekly.claimed||e.rank>3||e.weekly.score===0)return false;p.weekly[e.week].claimed=true;p.coins+=100-20*(e.rank-1);p.xp+=50;return true})}
function equip(k,i){i=Number(i);if(!keys.includes(k)||!integer(i,catalog[k].length-1))throw new Error('Unknown item');return mutate(p=>{if(!p.owned[k].includes(i)){if(p.coins<price(i))return false;p.coins-=price(i);p.owned[k].push(i)}p.look[k]=i;return true})}
function interactPet(action){if(!['feed','play','pet','walk'].includes(action))throw new Error('Unknown pet interaction');return mutate(p=>{const d=dateKey(now());if(p.lastPet!==d){p.lastPet=d;p.petActions=0}if(p.petActions>=8)return false;p.petActions++;p.petXP+=10;return true})}
function campaignGoal(p=active()){const n=p.journey||0,lap=Math.floor(n/GAMES.length),game=GAMES[(n+lap*7)%GAMES.length];return{game,stage:n+1,chapter:lap+1,seed:hash('journey-'+n),position:n%GAMES.length}}
function placement(p=active(),k='house'){return (p.placement?.[k]||[0,-1,-1,-1,-1,-1]).slice()}
function place(k,slot,item){slot=Number(slot);item=Number(item);const cat=k==='house'?'furniture':k==='garden'?'garden':null;if(!cat||!integer(slot,5)||!(item===-1||integer(item,catalog[cat].length-1)))throw new Error('Invalid decoration');return mutate(p=>{if(item!==-1&&!p.owned[cat].includes(item))return false;p.placement??={house:[0,-1,-1,-1,-1,-1],garden:[0,-1,-1,-1,-1,-1]};p.placement[k][slot]=item;return true})}
function trophies(p=active()){return[{id:'first',earned:p.wins>=1},{id:'five',earned:p.wins>=5},{id:'ten',earned:p.wins>=10},{id:'all',earned:GAMES.every(g=>p.game[g]?.wins)},{id:'pet',earned:p.petXP>=100},{id:'home',earned:keys.filter(k=>p.look[k]>0).length>=5},{id:'daily',earned:Object.values(p.daily).some(x=>x.claimed)},{id:'champion',earned:Object.values(p.weekly).some(x=>x.claimed)}]}
function backupKey(k){return /^(paper-table-|arcade[.-]|puzzle[.-]|sudoku[._-]|sdk[._-]|su[._-]|pa[._-])/.test(k)&&k!==KEY&&k.length<200}
function exportBackup(){const d=read(),saves={};for(let i=0;i<storage.length;i++){let k=storage.key(i);if(k&&backupKey(k))saves[k]=storage.getItem(k)}return JSON.stringify({format:'PuzzleArcadeBackup',version:1,progression:d,saves},null,2)}
function importBackup(raw){if(typeof raw!=='string'||raw.length>5000000)throw new Error('Invalid backup size');const b=JSON.parse(raw);if(!b||b.format!=='PuzzleArcadeBackup'||b.version!==1||!validate(b.progression)||!b.saves||typeof b.saves!=='object'||Array.isArray(b.saves)||!Object.entries(b.saves).every(([k,v])=>backupKey(k)&&typeof v==='string'&&v.length<1500000))throw new Error('Invalid backup');const previous=read(),touched={};try{for(const [k,v]of Object.entries(b.saves)){touched[k]=storage.getItem(k);storage.setItem(k,v)}write(b.progression)}catch(e){for(const [k,v]of Object.entries(touched)){try{if(v===null)storage.removeItem(k);else storage.setItem(k,v)}catch{}}try{storage.setItem(KEY,JSON.stringify(previous))}catch{}throw e}return active()}
return {mastery,GAMES,catalog,price,campaignGoal,placement,place,active,profileList,createProfile,setProfile,calendar,award,claimWeekly,equip,interactPet,trophies,exportBackup,importBackup,level};
});
