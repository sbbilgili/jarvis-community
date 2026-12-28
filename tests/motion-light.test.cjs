const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/motion-light.js');
function pending(){
  const h=create();
  assert.equal(h.measure(true),'denied');
  assert.equal(h.grant(),true);
  assert.ok(h.grantLight());
  h.illuminate(15);
  assert.equal(h.measure(true),'pending');
  const {proposal,sends,level}=h.view();
  assert.ok(Object.isFrozen(proposal));
  assert.equal(sends,0);
  assert.equal(level,60);
  return [h,proposal];
}
test('one explicit approval changes only lamp A once at 4999 ms',()=>{
  const [h,p]=pending();
  h.advance(4999);
  assert.equal(h.decide(p,true),true);
  assert.equal(h.decide(p,true),false);
  const {level,other,sends,reason}=h.view();
  assert.deepEqual([level,other,sends,reason],[70,80,1,'done']);
});
for(const [name,stop] of Object.entries({
  expiry:h=>h.advance(5000),
  stale:h=>h.measure(true,5000),
  duplicate:h=>h.measure(true,0,true),
  continued:h=>h.measure(true),
  clear:h=>h.measure(false),
  cancel:(h,p)=>h.decide(p,false),
  revoked:h=>{h.revoke();h.grant();},
  offline:h=>{h.link(false);assert.equal(h.grant(),false);h.link(true);assert.equal(h.view().enabled,false);h.grant();},
  manual:h=>h.takeover(60),
  invalid:h=>h.measure('on')
})){
  test('M1 invalidates delayed approval after '+name,()=>{
    const [h,p]=pending();
    stop(h,p);
    assert.equal(h.view().proposal,null);
    assert.equal(h.decide(p,true),false);
    assert.equal(h.view().sends,0);
    assert.equal(h.view().level,60);
    assert.equal(h.view().other,80);
  });
}
test('stale, copied and foreign tickets cannot approve the next event',()=>{
  const [h,old]=pending(),[,foreign]=pending();
  h.measure(true);
  for(let i=0;i<100;i++)assert.equal(h.measure(true),'repeat');
  h.measure(false);h.measure(true);
  const next=h.view().proposal;
  for(const p of [old,foreign,{...next},null])assert.equal(h.decide(p,true),false);
  assert.equal(h.view().sends,0);
  assert.equal(h.decide(next,true),true);
});
test('no truthy substitute for explicit approval',()=>{
  for(const value of [1,'yes',undefined,{},false]){
    const [h,p]=pending();
    assert.equal(h.decide(p,value),false);
    assert.equal(h.decide(p,true),false);
    assert.equal(h.view().sends,0);
  }
});
test('manual brightness survives reconnect and renewed motion permission',()=>{
  const [h,p]=pending();
  h.takeover(35);
  h.link(false);h.link(true);h.grant();h.grantLight();h.illuminate(0);
  h.measure(false);h.measure(true);
  assert.equal(h.decide(p,true),false);
  assert.equal(h.view().proposal,null);
  assert.equal(h.view().level,35);
  assert.equal(h.view().sends,0);
});
