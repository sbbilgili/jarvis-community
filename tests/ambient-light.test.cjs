const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/motion-light.js');
function ready(){
  const h=create();
  assert.ok(h.grant());assert.ok(h.grantLight());
  return h;
}
function pending(){
  const h=ready();
  h.illuminate(30);h.measure(true);
  const p=h.view().proposal;
  assert.equal(p.lightSource,'L1');
  assert.equal(p.lux,30);
  return [h,p];
}
test('motion and light read access are independent and never send commands',()=>{
  const h=create();
  assert.equal(h.illuminate(0),'denied');
  h.grant();h.measure(true);
  assert.equal(h.view().proposal,null);
  h.grantLight();h.illuminate(0);
  assert.equal(h.view().proposal,null);
  h.revoke();
  assert.equal(h.view().lux,0);
  assert.equal(h.measure(true),'denied');
  assert.equal(h.view().sends,0);
});
test('boundary and invalid values fail closed outside 0–30 lx',()=>{
  for(const value of [0,1,29.99,30,30.01,31,150,200000,200001,-1,null,NaN,Infinity,'15',false]){
    const h=ready();
    h.illuminate(value);h.measure(true);
    assert.equal(!!h.view().proposal,Number.isFinite(value)&&value>=0&&value<=30,String(value));
    assert.equal(h.view().sends,0);
  }
});
test('100 crossings cannot re-open an invalidated suggestion',()=>{
  const [h,p]=pending();
  for(let i=0;i<100;i++){
    h.illuminate(i%2?29:31);
    assert.equal(h.view().proposal,null);
    assert.equal(h.decide(p,true),false);
  }
  assert.equal(h.view().sends,0);
  h.measure(false);h.measure(true);
  assert.equal(h.decide(p,true),false);
  assert.equal(h.decide(h.view().proposal,true),true);
  assert.equal(h.view().sends,1);
});
test('bright first blocks a later dark sample in the same motion episode',()=>{
  const h=ready();
  h.illuminate(80);h.measure(true);h.illuminate(10);
  assert.equal(h.view().proposal,null);
  assert.equal(h.view().sends,0);
});
for(const first of ['motion','light']){
  test(first+' first: oldest sample expires at five seconds despite later dark updates',()=>{
    const h=ready();
    const motion=()=>h.measure(true),light=()=>h.illuminate(15);
    (first==='motion'?motion:light)();
    h.advance(4999);
    (first==='motion'?light:motion)();
    const p=h.view().proposal;
    assert.ok(p);
    h.illuminate(12);
    assert.equal(h.view().proposal,p);
    h.advance(1);
    assert.equal(h.view().proposal,null);
    assert.equal(h.decide(p,true),false);
    assert.equal(h.view().sends,0);
  });
}
for(const [why,interrupt] of Object.entries({
  bright:h=>h.illuminate(31),
  stale:h=>h.illuminate(10,5000),
  duplicate:h=>h.illuminate(0,0,true),
  invalid:h=>h.illuminate(-1),
  lightRevoked:h=>{h.revokeLight();assert.equal(h.view().lux,null);h.grantLight();h.illuminate(5);},
  motionRevoked:h=>{h.revoke();h.grant();h.illuminate(5);},
  reconnect:h=>{h.link(false);h.link(true);assert.ok(!h.view().lightEnabled&&!h.view().enabled);}
})){
  test('pending permission expires on '+why,()=>{
    const [h,p]=pending();interrupt(h);
    assert.equal(h.view().proposal,null);
    assert.equal(h.decide(p,true),false);
    assert.equal(h.view().level,60);
    assert.equal(h.view().sends,0);
  });
}
test('no approval when fresh light arrives after motion expired',()=>{
  const h=ready();
  h.measure(true);h.advance(5000);h.illuminate(1);
  assert.equal(h.view().proposal,null);
  assert.equal(h.view().sends,0);
});
