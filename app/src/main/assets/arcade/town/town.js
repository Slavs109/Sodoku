(()=>{
const P=window.PuzzleProgress,$=id=>document.getElementById(id),q=new URLSearchParams(location.search),es=q.get('lang')==='es',tr=(en,sp)=>es?sp:en,L=es?'es':'en';document.documentElement.lang=L;
const views={profile:['Player','Jugador'],house:['House','Casa'],garden:['Garden','Jardín'],pets:['Pets','Mascotas'],campaign:['Campaign','Campaña'],events:['Events','Eventos']};let view=Object.hasOwn(views,q.get('view'))?q.get('view'):'profile';
const gameNames={sudoku:['Classic Sudoku','Sudoku clásico'],killer:['Killer Sudoku','Sudoku asesino'],mini:['Mini Sudoku','Mini sudoku'],giant:['Giant Sudoku','Sudoku gigante'],samurai:['Samurai Sudoku','Sudoku samurái'],nonograms:['Nonograms','Nonogramas'],'2048':['2048','2048'],kakuro:['Kakuro','Kakuro'],kenken:['KenKen','KenKen'],numbermatch:['Number Match','Parejas numéricas'],solitaire:['Solitaire','Solitario'],mahjong:['Mahjong','Mahjong'],flow:['Flow','Conexiones'],block:['Block','Bloques'],sliding:['Sliding','Deslizante'],chess:['Chess','Ajedrez'],wordsearch:['Word Search','Sopa de letras'],checkers:['Checkers','Damas'],crosswords:['Crosswords','Crucigramas'],holdem:["Texas Hold’em","Texas Hold’em"],minesweeper:['Minesweeper','Buscaminas'],blackjack:['Blackjack','Blackjack'],pinball:['Pinball','Pinball']};
const translations={character:['Explorador','Caballero','Erudito','Artista','Inventor','Guardabosques'],outfit:['Clásico','Escarlata','Bosque','Cielo','Oro','Real'],pet:['Corgi','Gato','Conejo','Zorro','Búho','Dragón'],wall:['Crema','Rosa','Menta','Lila','Azul','Oro'],floor:['Roble','Pizarra','Terracota','Mosaico','Mármol','Marfil'],roof:['Terracota','Salvia','Índigo','Oro','Ciruela','Cobre'],furniture:['Escritorio','Estantería','Sofá','Arcade','Chimenea','Piano'],plant:['Margaritas','Lavanda','Tulipanes','Girasoles','Rosas','Bonsái'],garden:['Sendero','Estanque','Fuente','Cenador','Banco','Huerto']};
const labels={character:['Character','Personaje'],outfit:['Outfit','Atuendo'],pet:['Pet','Mascota'],wall:['Wallpaper','Paredes'],floor:['Floor','Piso'],roof:['Roof','Tejado'],furniture:['Furniture','Mueble'],plant:['Plants','Plantas'],garden:['Garden feature','Detalle del jardín']};
const descriptions={profile:['Create a paper avatar, explore the wardrobe and manage your saved profiles.','Crea tu avatar, explora el vestuario y guarda tus perfiles.'],house:['Turn your paper home into a personal arcade.','Convierte tu casa en un arcade personal.'],garden:['Design a tranquil garden to celebrate your victories.','Diseña un jardín tranquilo para celebrar tus victorias.'],pets:['Adopt a companion and build a friendship every day.','Adopta una mascota y forja una amistad cada día.'],campaign:['Play every game freely. Win to advance your campaigns and collect trophies.','Juega libremente. Gana para avanzar y conseguir trofeos.'],events:['One daily challenge, weekly offline tournaments and seasonal celebrations.','Un desafío diario, torneos semanales sin conexión y celebraciones de temporada.']};
const E=(tag,txt,cls)=>{let e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e};
const section=(heading)=>{let e=E('section',undefined,'section');e.append(E('h2',heading));$('main').append(e);return e};
function button(t,f,cls=''){let b=E('button',t,cls);b.type='button';b.onclick=()=>{try{f()}catch(err){notice(tr('Could not save that change.','No se pudo guardar el cambio.')+' '+err.message)}};return b}
function notice(s){$('notice').textContent=s;clearTimeout(notice.timer);notice.timer=setTimeout(()=>$('notice').textContent='',4000)}
function launch(g,seed){window.parent.postMessage({type:'puzzle-launch',game:g==='sudoku'?'classic':g,...(Number.isInteger(seed)?{seed}: {})},'*')}
function profileChanged(id){window.parent.postMessage({type:'puzzle-profile',profile:id},'*');render()}
function stat(v,t){let e=E('div',undefined,'stat');e.append(E('b',v),E('span',t));return e}
const ribbons=['','♥','✿','★','♛'];
const medals={first:['First victory','Primera victoria'],five:['Five victories','Cinco victorias'],ten:['Ten victories','Diez victorias'],all:['Town champion','Campeón del pueblo'],pet:['Pet friendship','Amistad animal'],home:['Decorated home','Casa decorada'],daily:['Daily challenger','Desafiante diario'],champion:['Tournament medal','Medalla de torneo']};
const key=(p,k)=>'puzzle.town.'+p.id+'.'+k;
function ribbon(p){
 const value=Number(localStorage.getItem(key(p,'pin')));
 return Number.isInteger(value)&&value>=0&&value<=p.wins&&value<ribbons.length?value:0;
}
function wardrobe(p,top){
 let row=E('div',undefined,'row');
 top.append(E('h3',tr('Lapel pins','Insignias')),row);
 ribbons.forEach((mark,i)=>{
  const b=button((mark||tr('None','Ninguna'))+(i>p.wins?' · '+i+' '+tr('wins','victorias'):''),()=>{
   localStorage.setItem(key(p,'pin'),String(i));render();
  });
  b.setAttribute('aria-pressed',String(i===ribbon(p)));
  b.disabled=i>p.wins;row.append(b);
 });
 const emotes=E('div',undefined,'row');
 top.append(E('h3',tr('Emotes','Gestos')),emotes);
 for(const [mark,en,sp] of [['♥','Love','Amor'],['☀','Joy','Alegría'],['!','Surprise','Sorpresa']]){
   emotes.append(button(mark+' '+tr(en,sp),()=>{
     const bubble=top.querySelector('.bubble');
     bubble.textContent=mark;
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!document.documentElement.classList.contains('calm')){
       bubble.getAnimations().forEach(a=>a.cancel());
       bubble.animate([{transform:'scale(.6)'},{transform:'scale(1.2)'},{transform:'scale(1)'}],{duration:340});
     }
   }));
 }
}
function gallery(p){
 const shelf=section(tr('Trophy shelf','Estante de trofeos'));
 const display=E('div',undefined,'display');
 const row=E('div',undefined,'choices');
 shelf.append(display,row);
 const trophies=P.trophies(p).filter(t=>t.earned);
 const current=trophies.find(t=>t.id===localStorage.getItem(key(p,'cup')))||trophies[0];
 display.textContent=current?'🏆 '+tr(...medals[current.id]):tr('Win a game to display a trophy','Gana una partida para exhibir un trofeo');
 for(const t of trophies){
   const b=button(tr(...medals[t.id]),()=>{localStorage.setItem(key(p,'cup'),t.id);render()});
   b.setAttribute('aria-pressed',String(current===t));row.append(b);
 }
 const cabinets=section(tr('Arcade collection','Colección arcade')),grid=E('div',undefined,'choices');
 cabinets.append(E('p',tr('Win each game to collect its machine. Tap to play again.','Gana cada juego para coleccionar su máquina. Toca para volver a jugar.')),grid);
 for(const [i,g] of P.GAMES.entries()){
   if(!p.game[g]?.wins)continue;
   const b=button('',()=>launch(g),'cabinet'),screen=E('span',tr(...gameNames[g]));
   b.style.setProperty('--shell',['#a55045','#437d72','#625086','#3f6992'][i%4]);
   b.append(screen,E('small','●  • •'));grid.append(b);
 }
}
function scene(p,kind){let e=E('div',undefined,'scene'+(kind==='garden'?' garden':''));e.setAttribute('aria-label',tr('Customization preview','Vista previa'));if(kind==='profile'||kind==='pets'){let avatar=E('div',undefined,'avatar'),hat=E('div',['✦','♜','✎','✿','⚙','◆'][p.look.character],'hat');avatar.style.setProperty('--outfit',['#577b69','#a34e4e','#457946','#507eb2','#b59444','#654188'][p.look.outfit]);const pin=E('div',ribbons[ribbon(p)],'pin');
avatar.append(pin,hat,E('div',undefined,'head'),E('div',undefined,'body'),E('div',undefined,'boots'));const pet=button('',()=>{if(kind==='profile'){view='pets';render();scrollTo(0,0)}else interact('pet')},'pet');
const type=p.look.pet;
PaperArt.add(avatar,PaperArt.characters[p.look.character],'visitor');
PaperArt.add(pet,PaperArt.pets[type],'companion');
pet.setAttribute('aria-label',kind==='profile'?tr('Visit companion','Visitar mascota'):tr('Pet companion','Acariciar mascota'));
pet.style.setProperty('--fur',['#e09253','#a49989','#f6eddd','#d86632','#aa7952','#69ac92'][type]);
pet.dataset.type=type;
pet.append(E('i',undefined,'ears'),E('i',undefined,'muzzle'));
e.append(avatar,pet,E('span',kind==='profile'?'☺':['♥','✦','☀','◆','☾','♨'][type],'bubble'))}else{let iso=E('div',undefined,'iso');iso.style.setProperty('--wall',['#f8deb2','#f5bec0','#c5e5ce','#ddd0e9','#b9d5e9','#f1d088'][p.look.wall]);iso.style.setProperty('--floor',['#cfaa79','#98a4a4','#b57451','#d0bc9c','#d7dbd4','#e8dab7'][p.look.floor]);iso.style.setProperty('--roof',['#bf7653','#78977a','#6f7ca7','#d2b45b','#957391','#b98158'][p.look.roof]);iso.append(E('div',undefined,'floor'),E('div',undefined,'wall'),E('div',undefined,'roof'),E('div',kind==='garden'?['🌼','🪻','🌷','🌻','🌹','🌳'][p.look.plant]+['🪨','💧','⛲','🏛','🪑','🍎'][p.look.garden]:['🪑','📚','🛋','🎮','🔥','🎹'][p.look.furniture],'prop'));e.append(iso);PaperArt.add(e,kind==='garden'?'cherry_tree':'oak','yard-tree')}return e}
const traits=[['Loyal','Leal','walk'],['Curious','Curioso','play'],['Gentle','Dulce','pet'],['Daring','Audaz','walk'],['Quiet','Tranquilo','feed'],['Mischievous','Travieso','play']];
const actions=[['feed','Feed','Alimentar'],['play','Play','Jugar'],['pet','Pet','Acariciar'],['walk','Walk','Pasear']];
function interact(a){
 if(!P.interactPet(a))return notice(tr('Your pet needs a rest until tomorrow.','Tu mascota necesita descansar hasta mañana.'));
 render();
 const p=P.active(),favorite=traits[p.look.pet][2]===a;
 document.querySelector('.bubble').textContent=favorite?'♥♥':{feed:'🍎',play:'⚽',pet:'♥',walk:'🐾'}[a];
 notice((favorite?tr('Favorite! ','¡Favorito! '):'')+tr('Friendship +10','Amistad +10'));
}
function swatch(k,i){
 const colors={outfit:['#577b69','#a34e4e','#457946','#507eb2','#b59444','#654188'],wall:['#f8deb2','#f5bec0','#c5e5ce','#ddd0e9','#b9d5e9','#f1d088'],floor:['#cfaa79','#98a4a4','#b57451','#d0bc9c','#d7dbd4','#e8dab7'],roof:['#bf7653','#78977a','#6f7ca7','#d2b45b','#957391','#b98158']};
 const icons={character:['✦','♜','✎','✿','⚙','◆'],pet:['🐕','🐈','🐇','🦊','🦉','🐉'],plant:['🌼','🪻','🌷','🌻','🌹','🌳'],furniture:furnitureArt,garden:gardenArt};
 const sample=E('span',icons[k]?.[i],'swatch');
 const art=k==='character'?PaperArt.characters:k==='pet'?PaperArt.pets:null;
 if(art)PaperArt.add(sample,art[i],'sample-art');
 sample.style.background=colors[k]?.[i]||'#eddbac';
 sample.style.color='#4b4436';
 sample.setAttribute('aria-hidden','true');
 return sample;
}
function choices(k,p){let s=section(tr(...labels[k])),grid=E('div',undefined,'choices');P.catalog[k].forEach((name,i)=>{let own=p.owned[k].includes(i),selected=p.look[k]===i,b=button('',()=>{if(P.equip(k,i)){render();notice(tr('Equipped!','¡Equipado!'))}else notice(tr('Earn more coins by completing games.','Gana más monedas completando juegos.'))},'choice');b.setAttribute('aria-pressed',String(selected));b.append(swatch(k,i),E('strong',es?translations[k][i]:name),E('small',selected?tr('Equipped','Equipado'):own?tr('Owned','Tuyo'):P.price(i)+' '+tr('coins','monedas')));grid.append(b)});s.append(grid)}
const furnitureArt=['🪑','📚','🛋','🎮','🔥','🎹'],gardenArt=['🪨','💧','⛲','🏛','🪑','🍎'];
function decorGrid(p,k){let cat=k==='house'?'furniture':'garden',art=k==='house'?furnitureArt:gardenArt,s=section(tr('Arrange your space','Organiza tu espacio')),grid=E('div',undefined,'placement-grid');
 s.append(E('p',tr('Choose a decoration, then tap any tile to place it. Choose Clear to remove an item.','Elige una decoración, luego toca una casilla para colocarla. Elige Borrar para quitar un objeto.')));
 let selection=p.look[cat];const select=E('select');select.setAttribute('aria-label',tr('Decoration to place','Decoración para colocar'));for(let i of p.owned[cat]){let op=E('option',es?translations[cat][i]:P.catalog[cat][i]);op.value=String(i);select.append(op)}let empty=E('option',tr('Clear tile','Borrar casilla'));empty.value='-1';select.append(empty);select.value=String(selection);select.onchange=()=>{selection=Number(select.value)};s.append(select);
 const drag=button('',()=>select.focus(),'stamp');
 function preview(){drag.textContent=selection<0?'×':art[selection];drag.setAttribute('aria-label',tr('Drag to place','Arrastra para colocar')+' · '+select.selectedOptions[0].textContent)}
 select.addEventListener('change',preview);preview();
 s.append(E('p',tr('Or drag this stamp onto a tile.','También puedes arrastrar este sello a una casilla.')),drag);
 let pointer=null,target=null;
 function hover(b){target?.classList.remove('drop');target=b;target?.classList.add('drop')}
 drag.onpointerdown=e=>{
   if(pointer!==null||e.button!==0)return;
   pointer=e.pointerId;drag.setPointerCapture(pointer);
 };
 drag.onpointermove=e=>{
   if(e.pointerId!==pointer)return;

   const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('.placement-tile');
   hover(grid.contains(tile)?tile:null);
 };
 drag.onpointerup=e=>{
   if(e.pointerId!==pointer)return;
   drag.onpointermove(e);
   target?.click();hover(null);pointer=null;
 };
 drag.onlostpointercapture=()=>{hover(null);pointer=null};
 const destinations=k==='house'?['sudoku','crosswords','solitaire','pinball','chess','flow']:['sliding','flow','numbermatch','mahjong','checkers','block'];
 const use=button('',()=>{
   const id=destinations[selection];
   if(id)launch(id);
 },'wide');
 function updateUse(){
   use.hidden=selection<0;
   const id=destinations[selection];
   if(id)use.textContent=art[selection]+' · '+tr(...gameNames[id]);
 }
 select.addEventListener('change',updateUse);updateUse();
 function tiles(){grid.replaceChildren(...P.placement(P.active(),k).map((item,i)=>{let b=button(item<0?'+':art[item],()=>{if(P.place(k,i,selection)){tiles();notice(tr('Layout saved','Diseño guardado'))}},'placement-tile');b.setAttribute('aria-label',tr('Tile','Casilla')+' '+(i+1)+': '+(item<0?tr('Empty','Vacía'):es?translations[cat][item]:P.catalog[cat][item]));return b}))}
 tiles();s.append(grid,use);
}
function profiles(p){const s=section(tr('Your profiles','Tus perfiles'));P.profileList().forEach(x=>{const b=button(x.name+' · '+tr('Level','Nivel')+' '+x.level,()=>profileChanged(P.setProfile(x.id)),'wide');b.setAttribute('aria-pressed',String(x.active));s.append(b,E('div',undefined,'row'))});let name=E('input');name.maxLength=40;name.placeholder=tr('New profile name','Nombre de perfil');name.setAttribute('aria-label',name.placeholder);s.append(name,button(tr('Create profile','Crear perfil'),()=>{if(!name.value.trim())return notice(tr('Choose a name.','Elige un nombre.'));profileChanged(P.createProfile(name.value))},'wide primary'));let b=section(tr('Backup and restore','Copia y restauración'));b.append(E('p',tr('Export all profiles and supported local game saves. Import replaces progression and matching save entries. Keep a copy before restoring.','Exporta todos los perfiles y partidas compatibles. Importar reemplaza el progreso y las partidas coincidentes. Conserva una copia antes de restaurar.')));let area=E('textarea');area.setAttribute('aria-label',tr('Backup JSON','Copia JSON'));b.append(area,button(tr('Export backup','Exportar copia'),()=>{area.value=P.exportBackup();area.focus();area.select();notice(tr('Backup ready to copy.','Copia lista para copiar.'))},'wide'),button(tr('Import backup','Importar copia'),()=>{if(!confirm(tr('Restore this backup and replace matching saves?','¿Restaurar esta copia y reemplazar partidas coincidentes?')))return;const p=P.importBackup(area.value);profileChanged(p.id);notice(tr('Backup restored.','Copia restaurada.'))},'wide'));let top=section(tr('Your avatar','Tu avatar'));top.append(scene(p,'profile'));wardrobe(p,top);choices('character',p);choices('outfit',p)}
function progress(value,max){let e=E('div',undefined,'progress'),fill=E('span');fill.style.width=(Math.min(1,value/Math.max(1,max))*100)+'%';e.setAttribute('role','progressbar');e.setAttribute('aria-valuenow',Math.min(value,max));e.setAttribute('aria-valuemin','0');e.setAttribute('aria-valuemax',max);e.append(fill);return e}
function campaign(p){let s=section(tr('Town campaign','Campaña del pueblo')),goal=P.campaignGoal(p);s.append(E('p',p.wins+' '+tr('completed games','juegos completados')+' · '+tr('Chapter','Capítulo')+' '+goal.chapter),progress(goal.position,P.GAMES.length),E('h3',tr('Next stage','Siguiente etapa')+' '+goal.stage+' · '+tr(...gameNames[goal.game])),button(tr('Continue journey','Continuar aventura'),()=>launch(goal.game,goal.seed),'primary wide'));let g=section(tr('Game campaigns','Campañas individuales'));for(const id of P.GAMES){let wins=p.game[id]?.wins||0,row=E('div',undefined,'section');row.append(E('h3',tr(...gameNames[id])),E('p',tr('Stage','Etapa')+' '+(Math.floor(wins/5)+1)+' · '+wins+' '+tr('wins','victorias')),progress(wins%5,5),button(tr('Play','Jugar'),()=>launch(id),'wide'));g.append(row)}let t=section(tr('Trophy room','Sala de trofeos')),names=medals;P.trophies(p).forEach(x=>t.append(E('p',(x.earned?'🏆 ':'🔒 ')+tr(...names[x.id]))))}
function events(p){let e=P.calendar(p),s=section(tr('Daily challenge','Desafío diario'));s.append(E('h3',tr(...gameNames[e.dailyGame])),E('p',e.day+' · '+ (e.daily.claimed?tr('Reward earned','Recompensa ganada'):tr('Complete for 30 bonus coins','Completa para ganar 30 monedas extra'))),button(tr('Play today','Jugar hoy'),()=>launch(e.dailyGame,e.dailySeed),'primary wide'));let w=section(tr('Weekly offline tournament','Torneo semanal sin conexión'));w.append(E('h3',tr(...gameNames[e.weeklyGame])),E('p',tr('Compete against simulated local rivals. Your score grows by completing rounds.','Compite contra rivales locales simulados. Tu puntuación sube al completar partidas.')));let ranks=E('div',undefined,'ranks');e.board.forEach((b,i)=>{let row=E('div',undefined,b.bot?'':'me');row.append(E('span',(i+1)+'. '+b.name+(b.bot?' · CPU':'')),E('span',b.score));ranks.append(row)});w.append(ranks,button(tr('Play tournament game','Jugar torneo'),()=>launch(e.weeklyGame,e.weeklySeed),'primary wide'));let claim=button(e.weekly.claimed?tr('Medal claimed','Medalla obtenida'):tr('Claim top 3 reward','Cobrar premio del podio'),()=>{if(P.claimWeekly()){render();notice(tr('Tournament reward earned!','¡Premio obtenido!'))}},'wide');claim.disabled=e.weekly.claimed||e.rank>3||!e.weekly.score;w.append(claim);let season=section(tr('Seasonal celebration','Fiesta de temporada'));season.append(E('h3',tr(...[['Winter Lanterns','Faroles de invierno'],['Spring Bloom','Floración de primavera'],['Summer Fair','Feria de verano'],['Autumn Harvest','Cosecha de otoño']][e.season])),E('p',tr('Complete three seasonal challenges for a 90-coin reward. Your local calendar sets the challenge.','Completa tres desafíos de temporada y gana 90 monedas. Tu calendario local determina el desafío.')),E('h3',tr(...gameNames[e.seasonGame])),progress(e.seasonWins,3),E('p',Math.min(3,e.seasonWins)+'/3'),button(tr('Play seasonal challenge','Jugar desafío de temporada'),()=>launch(e.seasonGame,e.seasonSeed+e.seasonWins),'primary wide'))}
function render(){const p=P.active();$('eyebrow').textContent=tr('Paper Town · Puzzle Arcade','Pueblo de papel · Arcade');$('title').textContent=tr(...views[view]);$('subtitle').textContent=tr(...descriptions[view]);$('stats').replaceChildren();$('stats').className='stats';$('stats').append(stat(p.level,tr('Level','Nivel')),stat(p.xp,'XP'),stat(p.coins,tr('Coins','Monedas')));$('nav').replaceChildren();for(let [id,labels]of Object.entries(views)){let b=button(tr(...labels),()=>{view=id;render()});b.setAttribute('aria-pressed',String(view===id));$('nav').append(b)}$('main').replaceChildren();if(view==='profile')profiles(p);else if(view==='house'||view==='garden'){let s=section(tr('Live preview','Vista previa'));s.append(scene(p,view));decorGrid(p,view);if(view==='house')gallery(p);for(let k of view==='house'?['wall','floor','roof','furniture']:['plant','garden'])choices(k,p)}else if(view==='pets'){let s=section(tr('Companion','Compañero'));s.append(scene(p,'pets'),E('p',tr('Friendship level','Nivel de amistad')+' '+p.petLevel),progress(p.petXP%50,50));let row=E('div',undefined,'choices');const [en,sp,favorite]=traits[p.look.pet];s.append(E('p',tr(en,sp)+' · '+p.petXP+' XP'));actions.forEach(([a,n,m])=>row.append(button((favorite===a?'♥ ':'')+tr(n,m),()=>interact(a))));s.append(row);choices('pet',p)}else if(view==='campaign')campaign(p);else events(p)}
window.addEventListener('storage',event=>{if(event.key==='puzzle.progression.v1')render()});render();
})();
