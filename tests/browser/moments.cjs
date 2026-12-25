const assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
  const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(2500);
  for(const [directory,games] of Object.entries({
   'logic-games':['flow','sliding','wordsearch','minesweeper','block'],
   'number-games':['2048','kakuro','kenken','numbermatch'],
   'sudoku-variants':['mini','giant','killer','samurai'],
   'table-games':['solitaire','checkers','crosswords','mahjong'],
   puzzles:['nonograms']
  }))for(const game of games){
   const url=pathToFileURL('app/src/main/assets/arcade/'+directory+'/'+(game==='nonograms'?'nonograms':'index')+'.html');
   await p.goto((process.env.TEST_ORIGIN?process.env.TEST_ORIGIN+url.pathname.split('/assets/').pop():url)+'?game='+game+'&lang=es&seed=25');
   if(directory==='sudoku-variants')await p.waitForSelector('.cell');
   await p.tap('#hint');
   if(game==='minesweeper'){await p.tap('.place');await p.tap('#hint');await p.tap('.place');assert.equal(await p.locator('.mine').count(),0)}
   if(game==='2048')await p.keyboard.press('ArrowUp');
   if(game==='nonograms')await p.tap('.cell');
   if(['minesweeper','2048','mini','nonograms'].includes(game)){
    await p.reload();
    if(game==='mini')await p.waitForSelector('.cell');
    assert.equal(await p.isDisabled('#undo'),false,game);
   }
   await p.tap('#replay');
   await p.waitForSelector('dialog[open]');
   assert.ok(await p.locator('dialog span').count()>0,game);
   if(!await p.locator('dialog button').first().isDisabled())await p.locator('dialog button').first().tap();
   await p.locator('dialog button').last().tap();
   assert.deepEqual(errors,[],game);
   console.log(game,'passed');
  }
 } finally {await b.close()}
})();
