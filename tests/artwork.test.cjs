const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto'),vm=require('node:vm');
test('All pack illustrations are local, mapped and identical to the owner originals',()=>{
 const dir='app/src/main/assets/arcade/paper/';
 const context={window:{},document:{currentScript:{src:'file:///android_asset/arcade/paper.js'}},URL};
 vm.runInNewContext(fs.readFileSync(dir+'../paper.js','utf8'),context);
 const {districts,cards,characters,pets}=context.window.PaperArt;
 assert.equal(new Set(Object.values(districts)).size,7);
 assert.equal(new Set(Object.values(cards)).size,23);
 const names=new Set([...Object.values(districts),...Object.values(cards),...characters,...Object.values(pets),'hearts','sparkles','cherry_tree','oak']);
 const rows=fs.readFileSync('GAME_ASSETS.csv','utf8').split('\n').filter(l=>l.includes(','+dir));
 assert.equal(rows.length,names.size);
 for(const n of names){
  const file=dir+n+'.png';
  const row=rows.find(l=>l.includes(','+file+','));
  assert(row,file);
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex'),row.split(',')[4]);
 }
});
