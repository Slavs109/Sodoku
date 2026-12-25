const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try{
  const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await p.goto(process.env.TEST_ORIGIN||require('url').pathToFileURL(require('path').resolve('app/src/main/assets/index.html')).href);
  await p.locator('#chess-open').tap();
  for(const route of ['town','pinball']){
   if(route==='pinball'){
    await p.evaluate(()=>ArcadeHub.play('pinball'));
    const frame=p.frameLocator('#arcade-frame');
    await frame.locator('#launch').tap();
   }
   const times=await p.evaluate(()=>new Promise(resolve=>{
    const t=[];
    function frame(now){
     t.push(now);
     if(t.length<121)requestAnimationFrame(frame);
     else resolve(t.slice(1).map((v,i)=>v-t[i]).sort((a,b)=>a-b));
    }
    requestAnimationFrame(frame);
   }));
   console.log(route,{median:times[59],p95:times[113],over33ms:times.filter(t=>t>33.34).length});
   assert(times[113]<150,'Severe sustained stalls during '+route);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
