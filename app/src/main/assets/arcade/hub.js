(()=>{
'use strict';
const $=id=>document.getElementById(id),sudoku=$('sudoku-screen'),menu=$('arcade-menu'),frameView=$('arcade-frame-view'),frame=$('arcade-frame');
const language=()=>localStorage.getItem('puzzle-arcade-language')==='es'?'es':'en',tr=(a,b)=>language()==='es'?b:a,profile=()=>window.PuzzleProgress?.active()?.id||'default';
const games=[
['classic','Classic Sudoku','Sudoku clásico','▦','sudoku',null],['killer','Killer Sudoku','Sudoku Killer','Σ','sudoku','sudoku-variants/index.html'],['mini','Mini Sudoku','Sudoku Mini','▣','sudoku','sudoku-variants/index.html'],['giant','Giant Sudoku','Sudoku Gigante','▩','sudoku','sudoku-variants/index.html'],['samurai','Samurai Sudoku','Sudoku Samurái','✚','sudoku','sudoku-variants/index.html'],
['nonograms','Nonograms','Nonogramas','▧','logic','puzzles/nonograms.html'],['2048','2048','2048','2⁴','numbers','number-games/index.html'],['kakuro','Kakuro','Kakuro','∑','numbers','number-games/index.html'],['kenken','KenKen-style','Cálculo KenKen','×','numbers','number-games/index.html'],['numbermatch','Number Match','Parejas numéricas','9','numbers','number-games/index.html'],['solitaire','Solitaire','Solitario','♦','cards','table-games/index.html'],['mahjong','Mahjong Solitaire','Solitario Mahjong','◈','table','table-games/index.html'],['flow','Flow','Flujo','◉','logic','logic-games/index.html'],['block','Block Puzzle','Bloques','▨','logic','logic-games/index.html'],['sliding','Sliding Puzzle','Rompecabezas deslizante','▥','logic','logic-games/index.html'],['chess','Chess','Ajedrez','♞','table',null],['wordsearch','Word Search','Sopa de letras','ABC','words','logic-games/index.html'],['checkers','Checkers','Damas','●','table','table-games/index.html'],['crosswords','Crosswords','Crucigramas','✜','words','table-games/index.html'],['holdem','Texas Hold’em','Texas Hold’em','♠','cards','cards/holdem.html'],['minesweeper','Minesweeper','Buscaminas','✹','logic','logic-games/index.html'],['blackjack','Blackjack','Blackjack','♥','cards','cards/blackjack.html'],['pinball','Pinball','Pinball','✦','pinball','pinball/pinball.html']
];
const groups=[
['sudoku','Sudoku Hall','Salón Sudoku','#ca704f','▦'],['numbers','Number Lab','Laboratorio','#e3ad4d','Σ'],['logic','Puzzle Workshop','Taller de puzles','#63a894','◆'],['table','Board Game Club','Club de mesa','#9985bf','♞'],['words','Word Library','Biblioteca','#659cb1','Aa'],['cards','Card Hall','Salón de cartas','#c98482','♠'],['pinball','Pinball Pier','Muelle Pinball','#636db0','✦']
];
const townViews=[['profile','Profiles','Perfiles','☺'],['house','My House','Mi casa','⌂'],['garden','Garden','Jardín','✿'],['pets','Pets','Mascotas','♧'],['campaign','Journey','Aventura','★'],['events','Events','Eventos','♜']];
const banner=menu.querySelector('.arcade-banner'),list=menu.querySelector('.arcade-list');
const toolbar=document.createElement('div');toolbar.className='paper-toolbar';
const toggle=document.createElement('button');toggle.type='button';toggle.className='btn';toggle.id='arcade-list-toggle';
const lng=document.createElement('button');lng.type='button';lng.className='btn';lng.id='arcade-language';lng.onclick=()=>{localStorage.setItem('puzzle-arcade-language',language()==='en'?'es':'en');location.replace(location.pathname+'?arcade=1')};
const haptics=document.createElement("button");haptics.type="button";haptics.className="btn";haptics.id="arcade-haptics";const setHaptics=()=>{let on=localStorage.getItem("puzzle-arcade-haptics")!=="off";haptics.textContent=on?tr("Haptics on","Vibración sí"):tr("Haptics off","Vibración no");haptics.setAttribute("aria-pressed",String(on))};haptics.onclick=()=>{localStorage.setItem("puzzle-arcade-haptics",localStorage.getItem("puzzle-arcade-haptics")==="off"?"on":"off");setHaptics()};setHaptics();toolbar.append(toggle,lng,haptics);
const filters=document.createElement('nav');filters.className='paper-filters';filters.setAttribute('aria-label','Game categories');const town=document.createElement('div');town.className='paper-town';town.setAttribute('aria-label','Arcade buildings');
const utility=document.createElement('div');utility.className='paper-utility';
const player=document.createElement('div');player.className='paper-player';player.setAttribute('aria-live','polite');
banner.after(player,toolbar,town,filters,list,utility);
let mode=localStorage.getItem('puzzle-arcade-menu')==='list'?'list':'town',filter=null,active=null;
const settings=document.createElement('details');
settings.className='arcade-options';
const summary=document.createElement('summary');
summary.textContent=tr('Sound, motion & display','Sonido, movimiento y pantalla');
settings.append(summary);
toolbar.after(settings);
for(const [key,en,es,on,off] of [
 ['art','Classic artwork','Arte clásico','classic','paper'],
 ['music','Music','Música','on','off'],['effects','Effects','Efectos','on','off'],
 ['motion','Reduce motion','Reducir movimiento','off','auto'],
 ['graphics','Low graphics','Gráficos sencillos','low','auto'],
 ['text','Large labels','Texto grande','large','auto']
]){
 const button=document.createElement('button'),name='puzzle-arcade-'+key;
 function refresh(){
   const selected=localStorage.getItem(name)===on;
   button.textContent=(selected?'✓ ':'○ ')+tr(en,es);
   button.setAttribute('aria-pressed',String(selected));
 }
 button.onclick=()=>{
   localStorage.setItem(name,localStorage.getItem(name)===on?off:on);
   if(key==='art')draw();
   refresh();window.dispatchEvent(new Event('arcade-options'));
 };
 refresh();settings.append(button);
}
const hud=frameView.querySelector('.arcade-frame-bar span');
const toast=document.createElement('aside');
toast.className='paper-reward';toast.hidden=true;toast.setAttribute('role','status');
document.body.append(toast);
let previous=window.PuzzleProgress.active(),hideTimer,counter;
window.addEventListener('puzzle-progress',()=>{
 const p=window.PuzzleProgress.active(),old=previous;previous=p;
 if(old.id!==p.id||p.wins<=old.wins)return;
 const game=Object.keys(p.game).find(k=>p.game[k].wins>(old.game[k]?.wins||0));
 const record=window.PuzzleProgress.mastery(game);
 const trophy=window.PuzzleProgress.trophies(p).some((t,i)=>t.earned&&!window.PuzzleProgress.trophies(old)[i].earned);
 const icon=games.find(g=>g[0]===(game==='sudoku'?'classic':game))?.[3]||'★';
 const label=trophy?tr('New trophy','Nuevo trofeo'):tr('Mastery','Dominio')+' '+record.rank;
 if(active)hud.textContent='★ '+p.xp;
 clearTimeout(hideTimer);cancelAnimationFrame(counter);
 toast.replaceChildren();toast.hidden=false;
 const title=document.createElement('strong'),score=document.createElement('span');
 title.textContent=icon+'  '+label;toast.append(title,score);PaperArt.add(title,trophy?'sparkles':'hearts','reward-cutout');
 const start=performance.now(),calm=document.documentElement.classList.contains('calm');
 function count(now){
   const t=calm?1:Math.min(1,(now-start)/450);
   score.textContent=' +'+Math.round((p.xp-old.xp)*t)+' XP   ◉ +'+Math.round((p.coins-old.coins)*t);
   if(t<1)counter=requestAnimationFrame(count);
 }
 count(start);
 if(!calm){
   toast.animate([{transform:'translateY(-60px)',opacity:0},{transform:'translateY(5px)'},{transform:'none',opacity:1}],320);
   for(let i=0;i<10;i++){
     const star=document.createElement('i');star.textContent=i%2?'✦':'◆';toast.append(star);
     star.animate([{transform:'translate(0,0)'},{transform:'translate('+(i-4.5)*32+'px,'+(40+i%3*24)+'px) rotate(150deg)',opacity:0}],{duration:700,fill:'forwards'});
   }
 }
 window.dispatchEvent(new Event('arcade-win'));
 hideTimer=setTimeout(()=>{toast.hidden=true},2300);
});
frame.addEventListener('load',()=>{if(active)frameView.removeAttribute('aria-busy')});
function building(g,i){
 const [id,en,es,color,symbol]=g,b=document.createElement('button');b.type='button';b.className='paper-building';b.style.setProperty('--paper',color);b.setAttribute('aria-label',tr(en,es));b.dataset.group=id;
 const count=games.filter(x=>x[4]===id).length;
 b.innerHTML='<svg aria-hidden="true" viewBox="0 0 180 124"><ellipse cx="90" cy="103" rx="67" ry="13" fill="#486449" opacity=".22"/><path d="M18 95 89 61l73 33-73 27z" fill="#b9c397" stroke="#82936c" stroke-width="2"/><path d="M48 46 94 24l49 25v45L94 116 48 92z" fill="var(--paper)" stroke="#493d36" stroke-width="2.5"/><path d="M94 70l49-21v45l-49 22z" fill="#000" opacity=".16"/><path d="M38 49 85 9l68 38-59 33z" fill="var(--paper)" stroke="#493d36" stroke-width="2.5"/><path d="M85 9l68 38-59 33z" fill="#000" opacity=".20"/><path d="M38 49l56 31v5L38 55z" fill="#000" opacity=".22"/><path d="M69 68 87 78v33l-18-9z" fill="#51453a" stroke="#3d352f" stroke-width="1.5"/><path d="M105 79 122 72v19l-17 7z" fill="#f9e7b3" stroke="#493d36" stroke-width="2"/><path d="M128 68 136 64v17l-8 5z" fill="#f9e7b3" stroke="#493d36" stroke-width="1.5"/><path d="M20 85V65" stroke="#6a543c" stroke-width="3"/><path d="M7 70 20 47 33 70 26 76 12 76z" fill="#599669" stroke="#426a46" stroke-width="2"/><path d="M153 98v-15m-7 6 7-10 8 10" stroke="#4d885c" stroke-width="3" stroke-linecap="round"/><circle cx="79" cy="48" r="15" fill="#fff0cd" stroke="#634534" stroke-width="2"/><text x="79" y="53" text-anchor="middle" font-size="16" font-weight="bold" fill="#513d33">'+symbol+'</text></svg><strong></strong><small></small>';

 const accents={
 sudoku:'<path d="M49 53l45 26v5L49 59z" fill="#f2e0bc"/><path d="M54 59l39 23m-39-14 39 23" stroke="#9c5941" stroke-width="1.2"/>',
 numbers:'<path d="M103 19v-9l13 7v13" fill="#b8863c" stroke="#493d36" stroke-width="2"/><path d="M102 19l15 8" stroke="#493d36" stroke-width="2"/><circle cx="116" cy="84" r="9" fill="#fff2c3" stroke="#493d36" stroke-width="2"/><path d="m111 84 10 0m-5-5v10" stroke="#7d6637" stroke-width="2"/>',
 logic:'<path d="M47 56l-7 8 38 22 8-8z" fill="#e9bb75" stroke="#493d36" stroke-width="2"/><path d="M45 68v19m34 0v20" stroke="#493d36" stroke-width="2.5"/><path d="M46 73l31 18" stroke="#8e5c38" stroke-width="2"/>',
 table:'<path d="M42 54v25l-9-5V51l9 4m103-8v36l11-6V41z" fill="#8570aa" stroke="#493d36" stroke-width="2"/><path d="M35 48v-7l4-3 4 5 4-3v12m104-9v-8l4-3 4 4 4-3v9" fill="#a995d1" stroke="#493d36" stroke-width="2"/>',
 words:'<path d="M46 56l48 28v26L46 82z" fill="#d0c8a7" stroke="#493d36" stroke-width="1.5"/><path d="M53 61v25m13-17v25m14-17v26m13-18v26" stroke="#8b836c" stroke-width="5"/><path d="M56 62v25m13-17v25m14-17v26" stroke="#f8ebcf" stroke-width="3"/>',
 cards:'<path d="M45 62l48 28-6 10-49-28z" fill="#fbedd3" stroke="#493d36" stroke-width="2"/><path d="M49 65l8 5-5 9-9-5m19-1 8 5-5 8-9-5m19-1 8 5-5 8-9-5" fill="#b66f72"/>',
 pinball:'<path d="M39 51l46-42 68 38-59 33z" fill="none" stroke="#c6dcf0" stroke-width="3" stroke-dasharray="5 6"/><path d="M105 82l16-7v15l-16 7z" fill="#f3c98e"/><path d="m111 84 7-3m-4-2v8" stroke="#8d5f3e" stroke-width="1.4"/>'
 };
 PaperArt.add(b,PaperArt.districts[id],'district-cutout');
 const svg=b.querySelector('svg');svg.insertAdjacentHTML('beforeend',accents[id]||'');
 b.querySelector('strong').textContent=tr(en,es);b.querySelector('small').textContent=count+' '+tr('games','juegos');b.onclick=()=>{filter=id;draw()};return b;
}
function card(g){
 const [id,en,es,icon,cat,path]=g,b=document.createElement('button');b.className='arcade-card';b.type='button';b.dataset.play=id;
 // Keep historical English accessibility identifiers in English mode.
 const english=id==='chess'?'chess':id==='nonograms'?'nonograms':id==='pinball'?'pinball':id==='holdem'?"Texas Hold'em":en;
 b.setAttribute('aria-label',tr('Play '+english,'Jugar '+es));const v=document.createElement('span');v.className='game-icon';v.setAttribute('aria-hidden','true');v.textContent=icon;PaperArt.add(v,PaperArt.cards[id],'game-cutout');let label=document.createElement('strong');label.textContent=tr(en,es);let detail=document.createElement('small');detail.textContent=id==='chess'?tr('2D + Army 3D','2D + Ejército 3D'):id==='blackjack'||id==='holdem'?tr('Virtual chips','Fichas virtuales'):(groups.find(x=>x[0]===cat)||[])[language()==='es'?2:1];const stats=window.PuzzleProgress.mastery(id);
 if(stats.wins){
   detail.textContent='★ '+stats.rank+' · '+stats.wins+'/'+stats.next+' '+tr('wins','victorias')+' · '+tr('Best','Récord')+' '+stats.best+' · '+tr('Avg','Media')+' '+stats.average;
   b.setAttribute('aria-description',detail.textContent);
 }
 b.append(v,label,detail);b.onclick=()=>play(id);return b;
}
function townCard(v){let b=document.createElement('button');b.className='paper-utility-btn';b.type='button';b.innerHTML='<span aria-hidden="true"></span><strong></strong>';b.firstChild.textContent=v[3];b.lastChild.textContent=tr(v[1],v[2]);b.onclick=()=>openTown(v[0],tr(v[1],v[2]));return b;}
function draw(){
 const p=window.PuzzleProgress?.active();menu.querySelector('h1').textContent=tr('Puzzle Arcade','Arcade de puzles');banner.querySelector('h2').textContent=tr('Welcome to Paper Town','Te damos la bienvenida a Pueblo de Papel');banner.querySelector('p').textContent=tr('23 games. One little town. All yours.','23 juegos. Un pequeño pueblo. Todo tuyo.');
 player.textContent=['🧭','🛡','📚','🎨','⚙','🏹'][p.look.character]+' '+(p?.name||tr('Player','Jugador'))+'  ·  ★ '+(p?.xp||0)+' XP  ·  ◉ '+(p?.coins||0)+' '+tr('coins','monedas');
 banner.querySelector('img')?.remove();
 banner.classList.remove('illustrated');
 PaperArt.add(banner,PaperArt.characters[p.look.character],'host-cutout');
 toggle.textContent=filter?(mode==='list'?tr('All games','Todos los juegos'):tr('All buildings','Todos los edificios')):mode==='town'?tr('Browse game list','Lista de juegos'):tr('Explore Paper Town','Explorar el pueblo');toggle.setAttribute('aria-pressed',String(!filter&&mode==='list'));
 lng.textContent=language()==='en'?'Español':'English';town.hidden=!!filter||mode==='list';list.hidden=!filter&&mode==='town';filters.hidden=list.hidden;filters.setAttribute('aria-label',tr('Game categories','Categorías'));
 town.replaceChildren(...groups.map(building));const ordered=['chess','blackjack','holdem','nonograms','pinball','classic'];let all=filter?games.filter(g=>g[4]===filter):[...ordered.map(id=>games.find(g=>g[0]===id)),...games.filter(g=>!ordered.includes(g[0]))];
 list.replaceChildren(...all.map(card));
 const labels={sudoku:['Sudoku','Sudoku'],numbers:['Number','Números'],logic:['Logic','Lógica'],table:['Board','Mesa'],words:['Word','Palabras'],cards:['Cards','Cartas'],pinball:['Pinball','Pinball']};
 const categoryButton=(g)=>{const b=document.createElement('button');b.type='button';b.className='paper-filter';const id=g?.[0]||null;b.dataset.category=id||'all';b.textContent=id?tr(...labels[id]):tr('All','Todos');b.setAttribute('aria-label',id?tr('Filter: '+g[1],'Filtrar: '+g[2]):tr('Filter: All games','Filtrar: Todos los juegos'));b.setAttribute('aria-pressed',String(filter===id));b.onclick=()=>{filter=id;if(!id)mode='list';draw();menu.scrollTop=0};return b};
 filters.replaceChildren(categoryButton(null),...groups.map(categoryButton));
 utility.replaceChildren(...townViews.map(townCard));const multi=townCard(['lan','Local multiplayer','Multijugador local','⇄']);multi.onclick=()=>openFrame('lan/index.html','lan',tr('Local multiplayer','Multijugador local'));utility.append(multi);
}
toggle.onclick=()=>{if(filter)filter=null;else mode=mode==='town'?'list':'town';localStorage.setItem('puzzle-arcade-menu',mode);draw()};
function stopFrame(){if(active==='lan')try{window.PuzzleNative?.stop()}catch{}active=null;frame.removeAttribute('src');frameView.hidden=true;try{window.PuzzleNative?.orientation('portrait')}catch{}}
function open(){document.body.classList.add('playing-chess');sudoku.hidden=true;menu.hidden=false;stopFrame();$('chess-screen').hidden=true;draw();menu.scrollTop=0}
function back(){stopFrame();menu.hidden=true;$('chess-screen').hidden=true;sudoku.hidden=false;document.body.classList.remove('playing-chess')}
function openFrame(path,id,title,seed,view){
 frameView.setAttribute('aria-busy','true');
 hud.textContent='★ '+window.PuzzleProgress.active().xp;
 active=id;menu.hidden=true;frameView.hidden=false;$('arcade-frame-title').textContent=title;frame.title=title;
 const params=new URLSearchParams({game:id,lang:language(),profile:profile()});if(Number.isInteger(seed))params.set('seed',String(seed>>>0));if(view)params.set('view',view);frame.src='arcade/'+path+'?'+params;
 try{window.PuzzleNative?.orientation(id==='pinball'||id==='blackjack'||id==='holdem'?'portrait':'sensor')}catch{}
}
function openTown(view,title){openFrame('town/index.html','town',title,undefined,view)}
function play(id,seed){
 const g=games.find(x=>x[0]===id);if(!g)return;
 if(id==='classic'){back();if(Number.isInteger(seed))window.PuzzleClassicChallenge?.(seed);else window.PuzzleClassicReturn?.();return}
 if(id==='chess'){active=id;window.ArcadeChessUI.open();return;}
 openFrame(g[5],id,tr(g[1],g[2]),seed);
}
$('chess-open').onclick=open;$('arcade-back').onclick=back;$('arcade-frame-back').onclick=open;
window.addEventListener('message',ev=>{
 if(ev.source!==frame.contentWindow||!active||typeof ev.data!=='object'||!ev.data)return;
 const d=ev.data;
 if(d.type==='puzzle-complete'&&d.game===active&&games.some(g=>g[0]===d.game)&&Number.isFinite(d.score)&&d.score>=0){window.PuzzleProgress?.award(d.game,Math.min(d.score,100000),d.eventId);}
 if(active==='town'&&d.type==='puzzle-launch'&&games.some(g=>g[0]===d.game))play(d.game,d.seed);
 if(active==='town'&&d.type==='puzzle-profile'&&typeof d.profile==='string')location.replace(location.pathname+'?arcade=1');
});
window.addEventListener('puzzle-progress',()=>{if(!menu.hidden)draw()});
const prior=window.sudokuNavigate;
window.sudokuNavigate=()=>{
 if(!$('chess-promote').hidden){$('chess-promote-cancel').click();return true;}
 if(!$('chess-new-dialog').hidden){$('chess-new-cancel').click();return true;}
 if(!$('chess-screen').hidden){window.ArcadeChessUI.close();return true;}
 if(!frameView.hidden){open();return true;}
 if(!menu.hidden){if(filter){filter=null;draw();return true}back();return true;}
 return typeof prior==='function'&&prior()===true;
};
window.ArcadeHub={open,play,gameIds:games.map(g=>g[0]),language,profile};
draw();if(new URLSearchParams(location.search).get('arcade')==='1')open();
})();
