'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const E=require('../../app/src/main/assets/engine.js'),A=require('../../app/src/main/assets/academy.js');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const p=await context.newPage();const checks=[],errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const check=(name,value)=>{assert.ok(value,name);checks.push(name)};
 const url='file://'+path.resolve('app/src/main/assets/index.html');const stored=()=>p.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)));
 const game=()=>stored().then(s=>s.profiles[s.active].game);
 const actual=async(name)=>{await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(150);fs.mkdirSync('evidence',{recursive:true});await p.screenshot({path:'evidence/'+name+'.png',fullPage:false})};
 const openCustom=async()=>{await p.locator('#new-home').tap();await p.getByRole('button',{name:'Compose a puzzle',exact:true}).tap()};
 const paste=async(raw)=>{if(!await p.getByRole('textbox',{name:'Paste a grid'}).isVisible())await p.locator('.composer-import summary').tap();await p.getByRole('textbox',{name:'Paste a grid'}).fill(raw);await p.getByRole('button',{name:'Apply pasted grid',exact:true}).tap()};
 await p.goto(url);await p.locator('#new-home').tap();await p.getByRole('button',{name:'Beginner',exact:true}).tap();await p.waitForSelector('#game-view:not([hidden])');
 await p.locator('#home-link').tap();const prior=await stored();
 await openCustom();check('81 editable custom cells',await p.locator('[data-custom-cell]').count()===81);
 await p.locator('[data-custom-cell="0"]').tap();await p.locator('[data-custom-number="5"]').tap();check('touch composer edits real first cell',(await p.locator('[data-custom-cell="0"]').innerText())==='5');
 await p.locator('[data-custom-cell="0"]').focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('6');check('keyboard entry advances selected square',(await p.locator('[data-custom-cell="1"]').innerText())==='6');
 await paste('0'.repeat(80));check('invalid paste explained',(await p.locator('.composer-status').innerText()).includes('received: 80'));
 check('invalid pasted length preserves draft',(await p.locator('[data-custom-cell="0"]').innerText())==='5');
 await paste('0'.repeat(81));await p.getByRole('button',{name:'Verify puzzle',exact:true}).tap();await p.waitForFunction(()=>document.querySelector('.composer-status').textContent.includes('more than one'));
 check('multiple solution rejected',await p.getByRole('button',{name:'Start verified puzzle'}).isDisabled());
 check('invalid draft preserves active prior exact store',JSON.stringify(await stored())===JSON.stringify(prior));
 const selected=E.generate('beginner',98);const raw=selected.puzzle.join('').replace(/0/g,'.').match(/.{9}/g).join('\n');
 await paste(raw);await p.getByRole('button',{name:'Verify puzzle',exact:true}).tap();await p.waitForFunction(()=>document.querySelector('.composer-status').textContent.includes('Unique solution verified'));
 check('unique imported board verified',await p.getByRole('button',{name:'Start verified puzzle'}).isEnabled());
 check('verification did not replace before commit',JSON.stringify(await stored())===JSON.stringify(prior));
 await paste('0'.repeat(80));check('invalid paste after a valid proof disables stale Start',await p.getByRole('button',{name:'Start verified puzzle'}).isDisabled());
 await paste(raw);await p.getByRole('button',{name:'Verify puzzle'}).tap();await p.waitForFunction(()=>document.querySelector('.composer-status').textContent.includes('Unique solution verified'));

 check('portrait sticky title and close fully visible',await p.evaluate(()=>{const m=document.querySelector('dialog').getBoundingClientRect(),t=document.querySelector('#modal-title').getBoundingClientRect(),x=document.querySelector('#modal-close').getBoundingClientRect();return t.top>=m.top-1&&t.bottom<=m.bottom&&x.top>=m.top-1&&x.bottom<=t.bottom+3}));
 await actual('09-custom-editor');
 for(const [width,height] of [[320,568],[780,330]]){
  await p.setViewportSize({width,height});
  check('composer no horizontal clipping '+width,await p.evaluate(()=>{const m=document.querySelector('dialog').getBoundingClientRect();return ['.mini-board','.composer-keypad','.composer-actions'].every(s=>{const b=document.querySelector(s).getBoundingClientRect();return b.left>=m.left&&b.right<=m.right})}));
  if(width>height){check('landscape composer digits fit cell',await p.evaluate(()=>{const b=document.querySelector('.composer-cell');return parseFloat(getComputedStyle(b).fontSize)<b.getBoundingClientRect().height*.92}));check('landscape board keypad and Start fully inside visible dialog',await p.evaluate(()=>{const m=document.querySelector('dialog').getBoundingClientRect();return ['.mini-board','.composer-keypad','.composer-actions','#modal-close'].every(s=>{const b=document.querySelector(s).getBoundingClientRect();return b.top>=m.top&&b.bottom<=m.bottom+1})}));}

 }
 await actual('09-custom-editor-landscape');await p.setViewportSize({width:390,height:844});
 // Fail the primary write to ensure real UI never changes the active game on error.
 await p.evaluate(()=>{window.savedSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===RoyalState.KEY)throw new Error('quota fixture');return savedSet.call(this,k,v)}});
 await p.getByRole('button',{name:'Start verified puzzle'}).tap();
 check('failed start remains in custom modal',await p.getByRole('heading',{name:'Compose a puzzle'}).isVisible());
 check('failed start keeps stored active game',JSON.stringify(await stored())===JSON.stringify(prior));
 check('failure is explicitly shown',(await p.locator('#toast').innerText()).includes('Storage unavailable'));
 await p.evaluate(()=>{Storage.prototype.setItem=savedSet});
 await p.getByRole('button',{name:'Start verified puzzle'}).tap();await p.waitForSelector('#game-view:not([hidden])');
 check('custom board actually playable with own label',(await p.locator('#difficulty-label').innerText())==='Custom · Beginner');
 let g=await game();check('custom proof saved exact inputs',g.source==='custom'&&g.puzzle.join('')===selected.puzzle.join(''));
 for(let i=0;i<81;i++)if(!g.puzzle[i]){await p.locator('[data-cell="'+i+'"]').tap();await p.locator('[data-number="'+g.solution[i]+'"]').tap()}
 check('real custom win screen appears',await p.getByRole('heading',{name:'Puzzle mastered'}).isVisible());
 let now=await stored();check('custom win recorded separately',now.profiles.p1.stats.completed===prior.profiles.p1.stats.completed&&now.profiles.p1.stats.custom.completed===1);
 await p.locator('#modal').getByRole('button',{name:'Back to study',exact:true}).tap();await openCustom();
 const unrated='050402007004063000000070000400601000500800000010000008003090005080004090109000602';
 await paste(unrated);await p.getByRole('button',{name:'Verify puzzle',exact:true}).tap();await p.waitForFunction(()=>document.querySelector('.composer-status').textContent.includes('Unrated'));
 check('proved unique but unsupported logic correctly Unrated',(await p.locator('.composer-status').innerText()).includes('cannot fully rate'));
 await p.getByRole('button',{name:'Start verified puzzle'}).tap();await p.waitForSelector('#game-view:not([hidden])');
 check('Unrated custom game playable',(await p.locator('#difficulty-label').innerText())==='Custom · Unrated');
 await p.locator('#home-link').tap();await p.reload();await p.locator('#resume-home').tap();
 check('custom game survives reload',(await game()).puzzle.join('')===unrated&&(await game()).source==='custom');
 await p.locator('#home-link').tap();const saved=await stored();
 await p.locator('#academy-home').tap();check('all 16 real Academy lessons visible',await p.locator('[data-lesson]').count()===16);await p.locator('[data-lesson=naked-single]').tap();
 check('actual Academy example grid',await p.locator('[data-academy-cell]').count()===81);
 const lesson=A.lesson('naked-single','en'),wrong=lesson.options.find(o=>!A.check(lesson.id,o.id).correct),right=lesson.options.find(o=>A.check(lesson.id,o.id).correct);
 await p.locator('[data-academy-option="'+wrong.id+'"]').tap();
 check('wrong answer has truthful retry feedback',(await p.locator('.academy-feedback').innerText()).includes('Try again'));
 check('wrong answer does not modify saved game or mastery',JSON.stringify(await stored())===JSON.stringify(saved));
 await p.locator('[data-academy-option="'+right.id+'"]').tap();check('actual correct answer records mastery',(await stored()).profiles.p1.academy.includes('naked-single'));
 check('practice leaves game and custom stats byte-identical',JSON.stringify((await stored()).profiles.p1.game)===JSON.stringify(saved.profiles.p1.game)&&JSON.stringify((await stored()).profiles.p1.stats)===JSON.stringify(saved.profiles.p1.stats));
 await p.getByRole('button',{name:'All lessons'}).tap();await p.locator('[data-lesson=long-xy-chain]').tap();
 check('advanced lesson includes numbered proof markers',await p.locator('.academy-cell[data-proof]').count()>=7);
 await actual('10-advanced-academy');
 const adv=A.lesson('long-xy-chain','en'),solved=adv.options.find(o=>A.check(adv.id,o.id).correct);
 await p.locator('[data-academy-option="'+solved.id+'"]').tap();
 check('advanced lesson actual correct answer persists',(await stored()).profiles.p1.academy.includes('long-xy-chain'));
 await p.locator('#modal-close').tap();await p.reload();await p.locator('#academy-home').tap();
 check('academy mastery retained after actual reload',(await p.locator('.academy-progress').innerText()).includes('2/16'));
 await p.locator('#modal-close').tap();await p.locator('#settings-link').tap();await p.locator('#language-select').selectOption('es');await p.getByRole('button',{name:'Continuar',exact:true}).tap();await p.locator('#academy-home').tap();
 check('Academy Spanish locale',await p.getByRole('heading',{name:'Academia Real'}).isVisible());
 await p.locator('[data-lesson=naked-single]').tap();check('Spanish lesson prompt',await p.getByText('¿Cuál es la colocación obligatoria entre estas opciones?').isVisible());
 // landscape and compact portrait read-only lesson layout
 for(const [width,height] of [[320,568],[780,330]]){await p.setViewportSize({width,height});const ok=await p.evaluate(()=>{const b=document.querySelector('.academy-board').getBoundingClientRect();const m=document.querySelector('dialog').getBoundingClientRect();return b.left>=m.left&&b.right<=m.right&&document.documentElement.scrollWidth<=innerWidth});check('Academy board no horizontal clipping '+width,ok);if(width>height){check('landscape Academy proof board and close visible',await p.evaluate(()=>{const b=document.querySelector('.academy-board').getBoundingClientRect(),m=document.querySelector('dialog').getBoundingClientRect(),c=document.querySelector('#modal-close').getBoundingClientRect();return b.top>=m.top&&b.bottom<=m.bottom+1&&c.top>=m.top&&c.bottom<=m.bottom+1}));check('landscape Academy notes fit their cells',await p.evaluate(()=>{const n=document.querySelector('.academy-board .cell-notes');return !n||parseFloat(getComputedStyle(n).fontSize)*3<=n.closest('.cell').getBoundingClientRect().height}));await actual('10-academy-landscape')}}
 check('no browser errors',errors.length===0);fs.writeFileSync('evidence/custom-academy-browser-results.json',JSON.stringify({checks,errors},null,2));console.log('Custom and Academy browser',checks.length,'assertions passed');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
