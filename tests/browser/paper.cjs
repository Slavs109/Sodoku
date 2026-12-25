const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:375,height:800},hasTouch:true,isMobile:true});
  p.setDefaultTimeout(6000);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.TEST_ORIGIN||require('url').pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
  await p.locator('#chess-open').tap();
  const verify=async(selector,count)=>{
   await p.waitForFunction(([s,n])=>document.querySelectorAll(s).length===n&&[...document.querySelectorAll(s)].every(i=>i.naturalWidth>0),[selector,count]);
  };
  await verify('.district-cutout',7);
  await verify('.host-cutout',1);
  await p.waitForTimeout(350);await p.screenshot({path:'/tmp/art-hub.png'});
  await p.locator('.arcade-options summary').tap();
  const toggle=p.getByRole('button',{name:/Classic artwork/});
  await toggle.tap();
  assert.equal(await p.locator('.district-cutout').count(),0);
  assert.equal(await p.locator('.paper-building svg:visible').count(),7);
  await toggle.tap();await verify('.district-cutout',7);
  await p.locator('.arcade-options summary').tap();
  await p.locator('#arcade-list-toggle').tap();
  await p.locator('.game-cutout').evaluateAll(imgs=>imgs.forEach(i=>i.loading='eager'));
  await verify('.game-cutout',23);
  await p.waitForTimeout(350);await p.screenshot({path:'/tmp/art-list.png'});
  await p.getByRole('button',{name:'Pets',exact:true}).tap();
  const f=p.frameLocator('#arcade-frame');
  await f.locator('.avatar.illustrated').waitFor();
  await f.locator('.pet.illustrated').tap();
  await f.locator('.scene').screenshot({path:'/tmp/art-profile.png'});
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
