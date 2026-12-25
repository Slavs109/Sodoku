const assert = require('node:assert/strict');
const {chromium} = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const {pathToFileURL} = require('node:url');
(async()=>{
 const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
 try {
 const page = await browser.newPage({viewport:{width:360,height:800}});
 page.on('pageerror',console.error);page.setDefaultTimeout(4000);const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto((process.env.TOWN_URL || pathToFileURL('app/src/main/assets/arcade/town/index.html'))+'?view=pets');
 await page.locator('.pet').click();
 assert.equal(await page.evaluate(()=>PuzzleProgress.active().petXP),10);
 await page.locator('.scene').screenshot({path:'/tmp/paper-pet.png'});
 await page.evaluate(()=>PuzzleProgress.award('chess',40));
 await page.locator('#nav button').nth(1).click();
 await page.locator('.stamp').scrollIntoViewIfNeeded();
 await page.locator('.stamp').dragTo(page.locator('.placement-tile').nth(4));
 assert.equal(await page.evaluate(()=>PuzzleProgress.active().placement.house[4]),0);
 await page.reload();
 await page.locator('#nav button').nth(1).click();
 assert.equal(await page.locator('.cabinet').count(),1);
 assert.match(await page.locator('.display').textContent(),/First victory/);
 await page.locator('#nav button').first().click();
 await page.getByRole('button',{name:'♥',exact:true}).click();
 assert.equal(await page.locator('.pin').textContent(),'♥');
 await page.evaluate(()=>PuzzleProgress.createProfile('Pip'));
 await page.reload();
 await page.locator('#nav button').first().click();
 assert.equal(await page.locator('.pin').textContent(),'');
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})();
