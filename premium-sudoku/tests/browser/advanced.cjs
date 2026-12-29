'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const E=require('../../app/src/main/assets/engine.js'),S=require('../../app/src/main/assets/state.js'),bank=require('../../app/src/main/assets/advanced-bank.js');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const assertions=[],errors=[];function check(n,v){assert.ok(v,n);assertions.push(n)}
 const url='file://'+path.resolve('app/src/main/assets/index.html');fs.mkdirSync('evidence',{recursive:true});
 const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await p.goto(url);await p.locator('#new-home').tap();
 check('seven accessible difficulty selections',await p.locator('.level-row[data-level]').count()===7);
 check('all new levels have distinct descriptions',await p.locator('[data-level=grandmaster]').innerText()!==await p.locator('[data-level=master]').innerText());
 await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:'evidence/07-seven-tier-selection.png',fullPage:true});
 for(const [level,label] of [['expert','Expert'],['master','Master'],['grandmaster','Grandmaster']]){
  await p.getByRole('button',{name:label,exact:true}).tap();await p.waitForSelector('#game-view:not([hidden])');
  check(level+' real playable grid',await p.locator('.cell').count()===81);
  check(level+' displayed exact rating',(await p.locator('#difficulty-label').innerText())===label);
  check(level+' exact persisted unique puzzle',await p.evaluate(l=>{const g=JSON.parse(localStorage.getItem(RoyalState.KEY)).profiles.p1.game;const a=Engine.analyze(g.puzzle);return g.difficulty===l&&a.difficulty===l&&Engine.countSolutions(g.puzzle,2).count===1},level));
  await p.locator('#home-link').tap();
  if(level!=='grandmaster')await p.locator('#new-home').tap();
 }
 await p.locator('#settings-link').tap();await p.locator('#language-select').selectOption('es');await p.getByRole('button',{name:'Continuar',exact:true}).tap();
 await p.locator('#new-home').tap();check('advanced Spanish selections',await p.getByRole('button',{name:'Gran maestro',exact:true}).isVisible()&&await p.getByRole('button',{name:'Experto',exact:true}).isVisible());
 await c.close();
 // Real-solver fixture: starting board derived from a verified base; actual UI
 // drives consecutive hints including presentational proof labels before save.
 for(const kind of ['color','long-xy-chain']){
  const level=kind==='color'?'expert':'grandmaster';
  const entry=bank[level].find(e=>E.analyze([...e[1]].map(Number),true).steps.some(s=>kind==='color'?s.technique.startsWith('color-'):s.technique===kind));
  const store=S.createStore();store.profiles.p1.game=S.createGame({puzzle:[...entry[1]].map(Number),solution:[...entry[2]].map(Number),difficulty:level,seed:entry[0]});
  const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:1});
  const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(payload=>{if(!localStorage.getItem('seeded-advanced-fixture')){localStorage.setItem('royal-study-v1',payload);localStorage.setItem('seeded-advanced-fixture','1')}},JSON.stringify(store));
  await page.goto(url);await page.locator('#resume-home').tap();
  let shown=false;
  for(let i=0;i<170;i++){
    let g=await page.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)).profiles.p1.game);
    if(g.done)break;
    const hint=E.hint(g.values,g.hintDepth||0);assert.ok(hint,'actual logical hint progression in '+kind);
    await page.locator('#hint').tap();
    if((kind==='color'&&hint.technique.startsWith('color-'))||hint.technique===kind){
      const markers=page.locator('.cell[data-proof]');check(kind+' proof markers visible',await markers.count()>1);
      const labels=await markers.evaluateAll(xs=>xs.map(x=>({marker:x.dataset.proof,label:x.getAttribute('aria-label')})));
      check(kind+' proof has accessible non-color labels',labels.every(x=>x.label.includes(kind==='color'?'Linked group':'Chain step')));
      if(kind==='color')check('both groups distinguished',new Set(labels.map(x=>x.marker)).size===2);
      else check('ordered chain markers 7–10',labels.length>=7&&labels.length<=10&&new Set(labels.map(x=>x.marker)).size===labels.length);
      check(kind+' proof disclosure present',await page.getByText('Show proof',{exact:true}).isVisible());
      await page.locator('#coach-proof summary').tap();
      check(kind+' proof shows exact linked steps',await page.locator('#coach-proof li').count()===(hint.proof.links?.length||hint.proof.colors.length));
      await page.locator('#coach-proof summary').tap();
      await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:'evidence/08-'+kind+'-proof.png',fullPage:true});
      await page.locator('.cell[data-cell="'+hint.index+'"]').tap();
      check(kind+' selecting another cell clears stale Apply',!await page.locator('#apply-hint').isVisible());
      await page.locator('#hint').tap();
      await page.locator('#apply-hint').tap();
      let after=await page.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)).profiles.p1.game);
      check(kind+' applied persists verified elimination depth',after.hintDepth===(g.hintDepth||0)+1&&after.hints===g.hints+1);
      await page.reload();await page.locator('#resume-home').tap();
      let again=await page.evaluate(()=>JSON.parse(localStorage.getItem(RoyalState.KEY)).profiles.p1.game);
      check(kind+' survives real reload',again.hintDepth===after.hintDepth&&again.values.join('')===after.values.join(''));
      check(kind+' next proof is not repeated',JSON.stringify(E.hint(again.values,again.hintDepth))!==JSON.stringify(hint));shown=true;break;
    }
    await page.locator('#apply-hint').tap();
  }
  check(kind+' reached via actual repeated UI tutoring',shown);
  await ctx.close();
 }
 check('no browser errors',errors.length===0);
 fs.writeFileSync('evidence/advanced-browser-results.json',JSON.stringify({assertions,errors},null,2));
 console.log('Advanced browser',assertions.length,'assertions passed');await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
