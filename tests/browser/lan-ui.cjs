const assert=require('node:assert/strict'),{chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),bin=process.env.CHROMIUM_MODULE?require(process.env.CHROMIUM_MODULE):null;
(async()=>{const b=await chromium.launch({headless:true,...(bin?{executablePath:await bin.executablePath(),args:bin.args}:process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});const ctx=await b.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true});
await ctx.addInitScript(()=>{
 const e=[];let role=null;
 window.addEventListener('storage',x=>{if(x.key!=='mock-lan'||!x.newValue)return;const y=JSON.parse(x.newValue);if(role==='host'&&y.type==='join'){e.push('READY');send({type:'ready'})}else if(role==='guest'&&y.type==='ready')e.push('READY');else if(y.type==='packet'&&y.role!==role)e.push('MOVE:'+y.payload)});
 const send=m=>localStorage.setItem('mock-lan',JSON.stringify({...m,t:Math.random()}));
 window.PuzzleNative={paired:()=>JSON.stringify([["mock","Test phone"]]),radio(id,pin){if(id)this.join(id,pin);else this.host();return true},address:()=> '192.168.1.2',host:()=>{role='host';e.push('WAIT:123456');return '123456'},join:()=>{role='guest';send({type:'join'})},send:p=>{send({type:'packet',role,payload:p});return true},poll:()=>e.shift()||'',stop:()=>{role=null}};
});
const url=process.env.TEST_ORIGIN?process.env.TEST_ORIGIN+'arcade/lan/index.html':require('url').pathToFileURL(require('path').resolve('app/src/main/assets/arcade/lan/index.html')).href;
for(const radio of [false,true])for(const game of ["chess","checkers"]){
 const h=await ctx.newPage(),g=await ctx.newPage(),errors=[];for(const p of [h,g])p.on('pageerror',e=>errors.push(e.message));await h.goto(url);await g.goto(url);
 if(radio)for(const p of [h,g])await p.getByText(/Bluetooth · paired phones/).tap();
 await h.locator('#game').selectOption(game);await h.locator('#host').tap();await h.getByText(/Waiting for opponent/).waitFor();if(!radio)await g.locator('#address').fill('192.168.1.2');await g.locator('#code').fill('123456');await g.locator('#join').tap();
 await h.getByText('Your turn',{exact:true}).waitFor();await g.getByText('Opponent’s turn',{exact:true}).waitFor();
 if(game==='chess'){await h.getByRole('button',{name:'e2 piece',exact:true}).tap();await h.getByRole('button',{name:'e4 empty',exact:true}).tap();await g.getByRole('button',{name:'e4 piece',exact:true}).waitFor();await g.getByText('Your turn',{exact:true}).waitFor();await g.getByRole('button',{name:'e7 piece',exact:true}).tap();await g.getByRole('button',{name:'e5 empty',exact:true}).tap();await h.getByRole('button',{name:'e5 piece',exact:true}).waitFor();}
 else{let from=await h.locator('#grid button').filter({hasText:'●'}).all();let success=false;for(const cell of from){await cell.tap();const target=h.locator('#grid .legal').first();if(await target.count()){let n=await target.getAttribute('aria-label');await target.tap();await g.getByRole('button',{name:n.replace('empty','piece'),exact:true}).waitFor();success=true;break}}assert(success);}
 assert.deepEqual(errors,[]);await h.screenshot({path:'/tmp/puzzle-lan-'+game+'.png'});await h.close();await g.close();console.log(game+(radio?" Bluetooth":" LAN")+' two browser players passed');
}await b.close()})().catch(e=>{console.error(e);process.exit(1)})
