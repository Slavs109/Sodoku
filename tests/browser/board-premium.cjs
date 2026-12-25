const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 p.setDefaultTimeout(4000);
 const base=process.env.ARCADE_URL||require('url').pathToFileURL(require('path').resolve('app/src/main/assets')).href;
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(base+'/arcade/cards/holdem.html');
 await p.selectOption('#card-opponent','local');
 await p.getByLabel('Raises per street').selectOption('1');
 await p.tap('#deal');await p.tap('.pass-curtain button');await p.tap('#raise');await p.tap('.pass-curtain button');
 assert(await p.isDisabled('#raise'));
 await p.screenshot({path:'/tmp/premium-poker.png'});
 await p.goto(base+'/arcade/pinball/pinball.html');
 await p.tap('#launch');await p.waitForTimeout(350);await p.tap('#pause');await p.reload();
 assert(await p.isVisible('#overlay'));await p.tap('#overlay-action');assert(await p.isHidden('#overlay'));
 await p.screenshot({path:'/tmp/premium-pinball.png'});
 await p.goto(base+'/index.html');await p.tap('#chess-open');await p.tap('#arcade-list-toggle');await p.tap('[data-play=chess]');
 for(const sq of ['f2','f3','e7','e5','g2','g4','d8','h4'])await p.tap('#chess-grid [data-square='+sq+']');
 await p.selectOption('#chess-theme','orchid');await p.screenshot({path:'/tmp/premium-chess.png'});
 assert.deepEqual(errors,[]);
 console.log('Pass-and-play raise cap, pinball recovery and chess theme unlock passed');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
