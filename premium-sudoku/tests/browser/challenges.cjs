'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:360,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const p=await context.newPage(),assertions=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const check=(label,value)=>{assert.ok(value,label);assertions.push(label)};
 const actual=async(name)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(120);fs.mkdirSync('evidence',{recursive:true});await p.screenshot({path:'evidence/'+name+'.png',fullPage:false})};
 const date='2026-12-29',daily='daily:'+date,weekly='weekly:2026-12-28';
 const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)));
 const profile=async()=>{const s=await stored();return s.profiles[s.active]};
 const game=async()=>(await profile()).game;
 const menu=async()=>{await p.locator('#challenge-home').tap();await p.waitForSelector('#modal[data-kind="challenges"]')};
 const start=async(id)=>{await p.locator('[data-challenge-id="'+id+'"]').tap();await p.waitForSelector('#game-view:not([hidden])');await p.waitForSelector('#modal:not([open])',{state:'attached'})};
 const openMode=async(mode)=>{await menu();await p.locator('[data-mode="'+mode+'"]').tap();await p.locator('[data-level="beginner"]').tap();await p.waitForSelector('#game-view:not([hidden])');await p.waitForSelector('#modal:not([open])',{state:'attached'});check(mode+' started as real game',(await game()).mode===mode)};
 const goHome=async()=>{await p.locator('#home-link').tap();await p.waitForSelector('#home-view:not([hidden])')};
 const assertViewport=async(label)=>{
  const b=await p.evaluate(()=>{const g=document.querySelector('#board').getBoundingClientRect(),k=document.querySelector('#numbers').getBoundingClientRect(),tile=document.querySelector('.number-tile').getBoundingClientRect();return {board:[g.left,g.top,g.right,g.bottom],keypad:[k.left,k.top,k.right,k.bottom],tileHeight:tile.height,w:innerWidth,h:innerHeight,scrollWidth:document.documentElement.scrollWidth}});
  check(label+' no horizontal game overflow',b.board[0]>=0&&b.board[2]<=b.w&&b.keypad[0]>=0&&b.keypad[2]<=b.w&&b.scrollWidth<=b.w);
  if(b.w>b.h){check(label+' board and keypad fit simultaneously',b.board[3]<=b.h&&b.keypad[3]<=b.h);check(label+' keypad height 44+',b.tileHeight>=44)}
  return b;
 };
 await p.clock.install({time:new Date('2026-12-29T12:00:00Z')});await p.goto('file://'+path.resolve('app/src/main/assets/index.html'));
 check('mode entry present in initial home viewport',await p.locator('#challenge-home').isVisible());await actual('challenge-01-home-en');
 await menu();check('UTC weekly Monday explicit',(await p.locator('#modal-content').textContent()).includes('Monday'));check('daily mode label/date/difficulty card',(await p.locator('[data-challenge-kind="daily"]').innerText()).includes(date));await actual('challenge-02-ledger-en');
 await start(daily);check('daily actual deterministic period/key',(await game()).challengeKey===date&&(await game()).seed===await p.evaluate(()=>RoyalChallenges.current('daily').seed));check('daily header retains exact key',(await p.locator('#difficulty-label').innerText()).includes(date));
 let g=await game();const cell=g.puzzle.indexOf(0);await p.locator('.cell[data-cell="'+cell+'"]').tap();await p.locator('#notes').tap();await p.locator('[data-number="4"]').tap();await p.locator('#notes').tap();check('real daily notes changed',(await game()).notes[cell]===8);
 await p.setViewportSize({width:780,height:330});await p.waitForTimeout(180);const landscape=await assertViewport('780×330 daily');await actual('challenge-03-daily-landscape');
 await p.setViewportSize({width:360,height:780});await p.waitForTimeout(160);await goHome();check('continue home identifies period',(await p.locator('#resume-label').innerText()).includes(date));await menu();await start(weekly);check('weekly actual hard puzzle',(await game()).mode==='weekly'&&(await game()).difficulty==='hard');
 check('daily suspended notes exact',(await profile()).challengeBook.pending[daily].notes[cell]===8);
 await goHome();await menu();await start(daily);check('daily resume restores notes',(await game()).notes[cell]===8);
 await goHome();await p.reload();check('continue retains dated daily across reload',(await p.locator('#resume-label').innerText()).includes(date));
 await p.locator('#resume-home').tap();check('active daily still resumed',(await game()).mode==='daily');
 await goHome();await p.clock.setSystemTime(new Date('2026-12-30T00:00:01Z'));await menu();
 check('rollover exposes new daily without discarding old',await p.locator('[data-challenge-id="daily:2026-12-30"]').isVisible()&&await p.locator('[data-challenge-id="'+daily+'"]').isVisible());
 await start('daily:2026-12-30');check('new daily saved previous',(await profile()).challengeBook.pending[daily].notes[cell]===8);
 await goHome();await p.clock.setSystemTime(new Date('2026-12-29T14:00:00Z'));await menu();
 check('rollback visible warning',await p.locator('.challenge-alert').isVisible());check('rollback allows saved resume',await p.locator('[data-challenge-id="'+daily+'"]').isEnabled());
 await start(daily);check('rollback resumes exact older attempt',(await game()).challengeKey===date);g=await game();
 // Actual board taps + keyboard entry solve every empty cell; no store mutation.
 for(let i=0;i<81;i++)if(!g.puzzle[i]&&g.values[i]!==g.solution[i]){await p.locator('.cell[data-cell="'+i+'"]').tap();await p.keyboard.press(String(g.solution[i]))}
 check('actual daily win dialog',await p.getByRole('heading',{name:'Puzzle mastered'}).isVisible());
 check('one dated daily record, classic count isolated',(await profile()).challengeBook.wins[daily]&&(await profile()).stats.completed===0);
 await p.getByRole('dialog').getByRole('button',{name:'Back to study',exact:true}).tap();await menu();
 check('completed current period has no replay start',await p.locator('[data-challenge-kind="daily"] .challenge-status').innerText()==='✓ Completed · '+(await p.locator('[data-challenge-kind="daily"] .challenge-status').innerText()).split(' · ')[1]&&await p.locator('[data-challenge-id="'+daily+'"]').count()===0);
 await p.locator('#modal-close').tap();
 await openMode('timed');check('time attack shows 05:00 remaining',(await p.locator('#timer-label').innerText())==='TIME LEFT'&&/^0[45]:/.test(await p.locator('#timer').innerText()));await actual('challenge-04-timed');
 await p.clock.runFor(650);await p.locator('#pause').tap();let t=(await game()).activeMs;check('subsecond active time recorded',t>0);await p.clock.fastForward(2100);check('paused countdown stable',(await game()).activeMs===t);
 await p.getByRole('button',{name:'Resume',exact:true}).tap();await p.clock.runFor(700);await p.locator('#pause').tap();check('active fractions accumulate across pause',(await game()).activeMs>=t+600);
 await p.getByRole('button',{name:'Resume',exact:true}).tap();await p.clock.fastForward(300000);await p.waitForSelector('#modal[data-kind="result"]');
 check('time expiry produces real failure dialog',await p.getByRole('heading',{name:'Time is up'}).isVisible());check('timed loss separately recorded',(await profile()).modeStats.timed.failed===1);await actual('challenge-05-timed-expiry');
 await p.getByRole('dialog').getByRole('button',{name:'Back to study',exact:true}).tap();
 await openMode('relaxation');check('relaxation has no timer and allows hints',(await p.locator('#timer-label').innerText())==='NO TIMER'&&(await p.locator('#timer').innerText())==='—'&&await p.locator('#hint').isEnabled());
 await p.locator('#settings-link').tap();await p.locator('#set-mistakeLimit').check();await p.getByRole('button',{name:'Resume',exact:true}).tap();
 g=await game();const i=g.puzzle.indexOf(0),wrong=Array.from({length:9},(_,k)=>k+1).find(v=>v!==g.solution[i]&&g.values.filter(x=>x===v).length<9);await p.locator('.cell[data-cell="'+i+'"]').tap();
 for(let j=0;j<4;j++){await p.locator('[data-number="'+wrong+'"]').tap();await p.locator('#erase').tap()}
 check('relaxation ignores global three-error limit',(await game()).mistakes===4&&!(await game()).done);await actual('challenge-06-relax');
 await goHome();await openMode('hardcore');check('hardcore disables hint and auto notes/undo/redo',await p.locator('#hint').isDisabled()&&await p.locator('#auto-notes').isDisabled()&&await p.locator('#undo').isDisabled()&&await p.locator('#redo').isDisabled());check('hardcore one mistake shown',(await p.locator('#mistake-count').innerText())==='0/1');
 g=await game();const h=g.puzzle.indexOf(0);await p.locator('.cell[data-cell="'+h+'"]').tap();await p.locator('#notes').tap();const available=Array.from({length:9},(_,k)=>k+1).filter(v=>g.values.filter(x=>x===v).length<9),noteDigit=available[0];await p.locator('[data-number="'+noteDigit+'"]').tap();check('hardcore manual pencil notes available',(await game()).notes[h]===(1<<(noteDigit-1)));await p.locator('#notes').tap();await p.locator('[data-number="'+available.find(v=>v!==g.solution[h])+'"]').tap();
 check('hardcore wrong actual input ends game',await p.getByRole('heading',{name:'A single mistake'}).isVisible());check('hardcore failed record isolated',(await profile()).modeStats.hardcore.failed===1);await actual('challenge-07-hardcore');
 await p.getByRole('dialog').getByRole('button',{name:'Back to study',exact:true}).tap();
 await p.locator('#stats-home').tap();check('challenge/mode record screen present',(await p.locator('#modal-content').innerText()).includes('Challenge records')&&(await p.locator('#modal-content').innerText()).includes('Mode records'));await actual('challenge-08-records');
 await p.locator('#modal-close').tap();await p.locator('#settings-link').tap();await p.locator('#language-select').selectOption('es');await p.getByRole('button',{name:'Continuar',exact:true}).tap();
 await p.setViewportSize({width:780,height:330});await p.waitForTimeout(150);await menu();const body=await p.locator('#modal-content').innerText();check('Spanish dated challenges + rules',body.includes('Desafío diario')&&body.includes('Desafío semanal')&&body.includes('lunes')&&body.includes('Contrarreloj')&&body.includes('Relajación')&&body.includes('Extremo'));check('Spanish ledger no horizontal overflow',await p.evaluate(()=>{const m=document.querySelector('#modal');return m.scrollWidth<=Math.ceil(m.clientWidth)+1}));await actual('challenge-09-ledger-es-landscape');
 check('no console or page errors',errors.length===0);fs.writeFileSync('evidence/challenge-browser-results.json',JSON.stringify({assertions,errors,landscape},null,2));await browser.close();console.log('Challenge browser:',assertions.length,'assertions passed',JSON.stringify(landscape));
})().catch(e=>{console.error(e);process.exit(1)});
