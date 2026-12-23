const test=require('node:test'),assert=require('node:assert/strict');
const {models,materials}=require('../app/src/main/assets/chess/army-models.js');
test('Blender model pack has six complete independent rigid-part rigs with valid nondegenerate material triangles',()=>{
 assert.deepEqual(Object.keys(models).sort(),['b','k','n','p','q','r']);
 for(const m of Object.values(models)){
  assert.deepEqual(m.parts.map(p=>p.name).sort(),['head','leftArm','leftLeg','rightArm','rightLeg','torso']);
  let vertices=m.parts.flatMap(p=>p.vertices);assert.equal(Math.min(...vertices.map(v=>v[2])),0);
  assert.ok(m.height>1&&m.height<2);
  for(const p of m.parts){
   assert.ok(p.pivot.length===3&&p.pivot.every(Number.isFinite));
   assert.ok(p.vertices.every(v=>v.length===3&&v.every(Number.isFinite)));
   for(const f of p.faces){
    assert.equal(f.length,4);assert.ok(f.every(Number.isInteger));assert.ok(f[3]>=0&&f[3]<materials.length);
    assert.ok(f.slice(0,3).every(i=>i>=0&&i<p.vertices.length));
    const [a,b,c]=f.slice(0,3).map(i=>p.vertices[i]);const u=b.map((x,i)=>x-a[i]),v=c.map((x,i)=>x-a[i]);
    assert.ok(Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])>1e-9);
   }
  }
 }
});
