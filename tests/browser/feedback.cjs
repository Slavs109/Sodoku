const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:360,height:720},hasTouch:true,isMobile:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
   window.clips=[];
   const AudioType=window.Audio;
   window.Audio=function(src){const a=new AudioType(src);clips.push(a);return a};
  });
  await p.goto(process.env.TEST_ORIGIN||require('url').pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
  await p.locator('#chess-open').tap();
  await p.locator('.arcade-options summary').tap();
  for(const name of ['Music','Effects','Reduce motion','Large labels'])await p.locator('.arcade-options button').filter({hasText:name}).tap();
  assert(await p.locator('html.calm.large').count());
  await p.evaluate(()=>{for(let i=0;i<25;i++)PuzzleProgress.award('chess',300,'test-one')});
  await p.locator('.paper-reward').waitFor();
  assert.equal(await p.evaluate(()=>PuzzleProgress.mastery('chess').wins),1);
  await p.waitForFunction(()=>clips.length===3&&clips.every(a=>a.readyState>=2));
  await p.setViewportSize({width:720,height:360});
  await p.getByRole('button',{name:'Browse game list'}).tap();
  await p.locator('[data-play="chess"]').getByText(/Best 300/).waitFor();
  await p.reload();
  assert(await p.locator('html.calm.large').count());
  await p.setViewportSize({width:360,height:720});
  await p.locator('#chess-open').tap();
  await p.locator('.arcade-options summary').tap();
  await p.locator('.arcade-options button').filter({hasText:'Music'}).tap();
  assert(await p.evaluate(()=>clips.find(a=>a.src.endsWith('town.ogg')).paused));
  assert.deepEqual(errors,[]);
  console.log('Audio decoding, toggles, rapid awards, portrait/landscape, reload passed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
