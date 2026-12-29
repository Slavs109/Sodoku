const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const errors=[],assertions=[];const check=(n,v)=>{assert.ok(v,n);assertions.push(n)};
 const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 const root=path.resolve('app/src/main/assets/index.html');const url='file://'+root;
 fs.mkdirSync('evidence',{recursive:true});
 const ss=async n=>{await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(280);await page.screenshot({path:'evidence/'+n+'.png',fullPage:true})};
 await page.goto(url);await page.waitForSelector('#new-home');
 check('Engine and state available',await page.evaluate(()=>!!window.Engine&&!!window.RoyalState));
 await ss('01-home-portrait');
 await page.locator('#new-home').tap();check('dialog accessible name',await page.getByRole('dialog',{name:'Choose your challenge'}).isVisible());await page.getByRole('button',{name:'Beginner',exact:true}).tap();
 await page.waitForSelector('#game-view:not([hidden])');await page.waitForFunction(()=>JSON.parse(localStorage.getItem('royal-study-v1')).profiles.p1.game);
 check('81 real playable grid cells',await page.locator('.cell').count()===81);check('nine accessible rows',await page.getByRole('grid',{name:'Sudoku grid'}).getByRole('row').count()===9);
 check('all supported levels strategy-rated',await page.evaluate(()=>Engine.levels.length===4));
 const game=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('royal-study-v1')).profiles.p1.game);
 let g=await game(),idx=g.puzzle.indexOf(0),given=g.puzzle.findIndex(n=>n>0);
 await ss('02-board-portrait');
 await page.locator('.cell[data-cell="'+given+'"]').tap();await page.locator('[data-number="1"]').tap();check('given immutable',(await game()).values[given]===g.puzzle[given]);
 await page.locator('.cell[data-cell="'+idx+'"]').tap();await page.locator('#notes').tap();await page.locator('[data-number="2"]').tap();check('manual pencil note',(await game()).notes[idx]===2);
 await page.locator('#undo').tap();check('undo pencil note',(await game()).notes[idx]===0);await page.locator('#redo').tap();check('redo pencil note',(await game()).notes[idx]===2);
 await page.locator('#notes').tap();await page.locator('#hint').tap();check('logical hint shown',await page.locator('#apply-hint').isVisible());check('hint uses words not encoded coordinates',/row [1-9], column [1-9]/i.test(await page.locator('#coach-text').innerText()));await ss('03-explained-hint');await page.locator('#apply-hint').tap();check('deduction applied',(await game()).hints===1);
 await page.locator('#pause').tap();check('pause visible',await page.getByRole('heading',{name:'Game paused'}).isVisible());await page.getByRole('button',{name:'Resume',exact:true}).tap();
 await page.locator('#settings-link').tap();await page.locator('#language-select').selectOption('es');check('Spanish visible',await page.getByRole('heading',{name:'Ajustes'}).isVisible());await ss('04-settings-es');await page.getByRole('button',{name:'Continuar',exact:true}).tap();
 check('Spanish control label',(await page.locator('#notes').innerText()).trim()==='Notas');check('Spanish grid ARIA',await page.getByRole('grid',{name:'Tablero de sudoku'}).isVisible());check('Spanish cell coordinates',(await page.locator('.cell').first().getAttribute('aria-label')).startsWith('fila 1, columna 1'));
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(400);await ss('05-landscape-es');
 let bounds=await page.evaluate(()=>{let b=document.querySelector('#board').getBoundingClientRect(),n=document.querySelector('#numbers').getBoundingClientRect();return {board:[b.x,b.y,b.right,b.bottom],numbers:[n.x,n.y,n.right,n.bottom],vw:innerWidth,vh:innerHeight,scroll:document.documentElement.scrollHeight,cell:document.querySelector('.cell').getBoundingClientRect().width,autoNotes:document.querySelector('#auto-notes').getBoundingClientRect().height,pause:document.querySelector('#pause').getBoundingClientRect().height,hint:document.querySelector('#hint').getBoundingClientRect().height}});
 check('landscape board visible horizontally',bounds.board[0]>=0&&bounds.board[2]<=bounds.vw);
 check('landscape keypad visible horizontally',bounds.numbers[0]>=0&&bounds.numbers[2]<=bounds.vw);
 check('landscape board and keypad within visible height',bounds.board[3]<=bounds.vh&&bounds.numbers[3]<=bounds.vh);
 check('landscape cell size 32px or above',bounds.cell>=32);
 check('44px touch targets',bounds.autoNotes>=44&&bounds.pause>=44&&bounds.hint>=44);
 // Verify region separators survive selected and conflict/highlight classes.
 check('region rule persists on selected cells',await page.evaluate(()=>{const c=document.querySelector('.cell.vborder');const b=getComputedStyle(c).borderRightWidth;c.classList.add('active','conflict','hint-source');const a=getComputedStyle(c).borderRightWidth;c.classList.remove('active','conflict','hint-source');return b==='2px'&&a===b}));
 // Small viewport: grid and controls remain within page width even if vertical scrolling is necessary.
 const viewportChecks=[];
 for(const size of [{width:320,height:568},{width:360,height:640},{width:667,height:375},{width:1024,height:768}]){
  await page.setViewportSize(size);await page.waitForTimeout(160);
  const d=await page.evaluate(()=>{const b=document.querySelector('#board').getBoundingClientRect(),n=document.querySelector('#numbers').getBoundingClientRect(),cell=document.querySelector('.cell').getBoundingClientRect();return {vw:innerWidth,vh:innerHeight,b:[b.left,b.right],n:[n.left,n.right],cell:cell.width,scrollX:document.documentElement.scrollWidth}});viewportChecks.push(d);check('no horizontal clipping '+size.width+'x'+size.height,d.b[0]>=0&&d.b[1]<=d.vw&&d.n[0]>=0&&d.n[1]<=d.vw&&d.scrollX<=d.vw)
 }
 await page.setViewportSize({width:844,height:390});
 await page.locator('#settings-link').tap();const sizeBefore=await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.cell')).fontSize));await page.locator('#set-large').check();const sizeAfter=await page.evaluate(()=>parseFloat(getComputedStyle(document.querySelector('.cell')).fontSize));check('larger text grows grid digits',sizeAfter>sizeBefore);await page.locator('#set-large').uncheck();await page.getByRole('button',{name:'Continuar',exact:true}).tap();
 let before=await game();await page.reload();await page.locator('#resume-home').tap();let after=await game();check('automatic resume retains values',JSON.stringify(before.values)===JSON.stringify(after.values));check('automatic resume retains notes',JSON.stringify(before.notes)===JSON.stringify(after.notes));
 await page.locator('#settings-link').tap();await page.locator('#language-select').selectOption('en');await page.getByRole('button',{name:'Resume',exact:true}).tap();
 await page.setViewportSize({width:390,height:844});
 // Solve actual game by selecting cells and entering proved solution digits; validates UI win pipeline.
 g=await game();for(let i=0;i<81;i++)if(!g.puzzle[i]&&g.values[i]!==g.solution[i]){await page.locator('[data-cell="'+i+'"]').tap();await page.locator('[data-number="'+g.solution[i]+'"]').tap()}
 check('win screen actual',await page.getByRole('heading',{name:'Puzzle mastered'}).isVisible());check('statistics recorded once',await page.evaluate(()=>JSON.parse(localStorage.getItem('royal-study-v1')).profiles.p1.stats.completed===1));await ss('06-victory-portrait');
 await page.locator('#modal').getByRole('button',{name:'Back to study',exact:true}).tap();await page.locator('#profile-link').tap();await page.getByRole('textbox',{name:'Enter name'}).fill('Ada');await page.getByRole('button',{name:'Add profile'}).tap();check('separate profiles',await page.evaluate(()=>{let x=JSON.parse(localStorage.getItem('royal-study-v1'));return Object.keys(x.profiles).length===2&&x.active==='p2'&&x.profiles.p1.stats.completed===1&&!x.profiles.p2.game}));
 // Actual restore UI and simulated quota failure (no fake success and no live-state mutation).
 const original=await page.evaluate(()=>localStorage.getItem(RoyalState.KEY));
 const alternate=await page.evaluate(()=>{const a=JSON.parse(localStorage.getItem(RoyalState.KEY));a.profiles.p2.name='Restored Scholar';return RoyalState.exportBackup(a)});
 await page.locator('#settings-link').tap();await page.getByRole('button',{name:'Export / restore backup'}).tap();
 await page.getByRole('textbox',{name:'Save backup'}).fill(alternate);await page.getByRole('button',{name:'Validate & restore'}).tap();
 await page.evaluate(()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===RoyalState.KEY)throw new Error('quota fixture');return originalSet.call(this,k,v)}});
 await page.getByRole('button',{name:'Validate & restore'}).tap();
 check('failed backup write stays on confirmation',await page.getByRole('dialog').isVisible());
 check('failed backup write preserves exact primary',await page.evaluate(()=>localStorage.getItem(RoyalState.KEY))===original);
 check('failed restore does not change displayed profile',(await page.locator('#profile-name').innerText())==='Ada');
 check('restore write failure is explicitly shown',(await page.locator('#toast').innerText()).includes('Storage unavailable'));
 await page.evaluate(()=>{Storage.prototype.setItem=originalSet});
 await page.getByRole('button',{name:'Validate & restore'}).tap();
 check('verified restore changes profile after durable write',(await page.locator('#profile-name').innerText())==='Restored Scholar');
 check('restored profile actually persisted',await page.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)).profiles.p2.name==='Restored Scholar'));
 // When neither copy can validate, loading never overwrites original bytes.
 const damagedContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const damagedPage=await damagedContext.newPage();
 await damagedPage.addInitScript(()=>{localStorage.setItem('royal-study-v1','{damaged-primary');localStorage.setItem('royal-study-v1-previous','{damaged-previous')});
 await damagedPage.goto(url);await damagedPage.getByRole('heading',{name:'Saved progress needs recovery'}).waitFor();
 check('both corrupted saves open recovery dialog',await damagedPage.getByRole('heading',{name:'Saved progress needs recovery'}).isVisible());
 const raw=JSON.parse(await damagedPage.getByRole('textbox',{name:'Copy original recovery data'}).inputValue());
 check('original bytes available for recovery',raw.primary==='{damaged-primary'&&raw.previous==='{damaged-previous');
 await damagedPage.evaluate(()=>window.RoyalStudy.background());
 check('background autosave does not replace corrupted originals',await damagedPage.evaluate(()=>localStorage.getItem(RoyalState.KEY)==='{damaged-primary'&&localStorage.getItem(RoyalState.BACKUP)==='{damaged-previous'));
 await damagedContext.close();
 check('no JavaScript or browser console errors',errors.length===0);
 fs.writeFileSync('evidence/browser-results.json',JSON.stringify({assertions,errors,bounds,viewportChecks},null,2));console.log('Browser master:',assertions.length,'assertions passed',JSON.stringify(bounds));await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
