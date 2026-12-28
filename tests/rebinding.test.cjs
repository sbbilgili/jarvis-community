const test=require('node:test');
const assert=require('node:assert/strict');
const {createRebinding:create}=require('../web/motion-light.js');
function pair(h){
  const s=h.view().scope;
  assert.ok(h.verify(h.inspect(),s.bulb,s.id,true));
  assert.equal(h.view().state.proposal,null);
  const m=h.grant(s,s.motion),l=h.grant(s,s.light);
  return {s,m,l};
}
function pending(h){
  const {s,m,l}=pair(h),motion=m.capture(true),light=l.capture(12);
  assert.equal(l.deliver(light),'dark');
  assert.equal(m.deliver(motion),'pending');
  return {s,m,l,motion,light,p:h.view().state.proposal};
}
for(const op of ['move','replace']){
  test(op+' clears identity, grants, pending packets, proposal and prior receiver',()=>{
    const h=create(),old=pending(h);
    const queued=old.m.capture(true);
    h.change(op);
    const {scope,verified,state}=h.view();
    assert.equal(verified,false);
    assert.equal(state,null);
    assert.equal(scope.name,old.s.name);
    assert.equal(scope.bulb===old.s.bulb,op==='move');
    assert.equal(scope.id===old.s.id,op==='replace');
    assert.equal(h.grant(scope,scope.motion),null);
    assert.equal(h.decide(old.p,old.s,true),false);
    assert.equal(old.m.capture(true),null);
    const fresh=pair(h);
    assert.equal(h.grant(old.s,old.s.motion),null);
    assert.equal(old.m.deliver(queued),'denied');
    assert.equal(fresh.m.deliver(queued),'denied');
    assert.equal(fresh.l.deliver(old.light),'denied');
    assert.equal(fresh.l.deliver({...old.light}),'denied');
    assert.equal(h.revoke(old.l),false);
    assert.equal(h.view().state.proposal,null);
    assert.equal(h.view().sends,0);
  });
  test(op+' invalidates outstanding identity checks and previous identity tuples',()=>{
    const h=create(),old=h.view().scope,q=h.inspect();
    h.change(op);
    const s=h.view().scope;
    assert.equal(h.verify(q,s.bulb,s.id,true),false);
    assert.equal(h.verify(h.inspect(),old.bulb,old.id,true),false);
    assert.equal(h.verify(h.inspect(),s.name,s.id,true),false);
    assert.equal(h.view().verified,false);
  });
  test(op+' fresh readings and one matching approval change the intended lamp once',()=>{
    const h=create(),old=pending(h);
    h.change(op);
    const {s,p}=pending(h);
    assert.equal(h.decide(old.p,s,true),false);
    assert.equal(h.decide({...p},s,true),false);
    assert.equal(h.view().sends,0);
    assert.ok(h.decide(p,s,true));
    assert.equal(h.decide(p,s,true),false);
    assert.equal(h.view().sends,1);
    assert.equal(h.view().level,s.goal);
    assert.equal(h.view().other,80);
  });
  test(op+' rejects old binding even with fresh approval object',()=>{
    const h=create(),old=pending(h);
    h.change(op);
    const {s,p}=pending(h);
    assert.equal(h.decide(p,old.s,true),false);
    assert.equal(h.decide(p,s,true),false);
    assert.equal(h.view().sends,0);
  });
  test(op+' refuses implicit consent and expired events',()=>{
    for(const consent of [undefined,1,'yes',false,true]){
      const h=create();h.change(op);
      const {s,p}=pending(h);
      if(consent===true)h.advance(5000);
      assert.equal(h.decide(p,s,consent),false);
      assert.equal(h.view().sends,0);
    }
  });
}
test('returning to original room cannot resurrect same serial or verification',()=>{
  const h=create(),old=pending(h);
  h.change('move');h.change('move');
  const s=h.view().scope;
  assert.equal(old.s.bulb,s.bulb);
  assert.equal(old.s.id,s.id);
  assert.notEqual(old.s.generation,s.generation);
  assert.ok(h.verify(h.inspect(),s.bulb,s.id,true));
  assert.equal(h.grant(old.s,s.motion),null);
  assert.equal(h.decide(old.p,s,true),false);
});
test('identity check expires, is single-use, requires explicit consent and rejects copies',()=>{
  const h=create(),s=h.view().scope;
  let q=h.inspect();
  assert.equal(h.verify({...q},s.bulb,s.id,true),false);
  h.advance(15000);
  assert.equal(h.verify(q,s.bulb,s.id,true),false);
  q=h.inspect();
  assert.equal(h.verify(q,s.bulb,s.id,1),false);
  assert.equal(h.verify(q,s.bulb,s.id,true),false);
  q=h.inspect();h.advance(14999);
  assert.ok(h.verify(q,s.bulb,s.id,true));
  assert.equal(h.verify(q,s.bulb,s.id,true),false);
  assert.equal(h.view().sends,0);
});
test('same-name replacement does not inherit manual state, move preserves it',()=>{
  const h=create(),old=pending(h);
  h.takeover(35);h.change('move');
  assert.equal(h.view().level,35);
  assert.equal(h.view().manual,true);
  const s=h.view().scope;
  assert.ok(h.verify(h.inspect(),s.bulb,s.id,true));
  assert.equal(h.grant(s,s.light),null);
  h.change('replace');
  assert.equal(h.view().level,60);
  assert.equal(h.view().verified,false);
  assert.equal(h.decide(old.p,s,true),false);
  assert.equal(h.view().sends,0);
});
test('revocation blocks callbacks and expired or duplicate buffered measurements',()=>{
  const h=create(),{m,l}=pair(h);
  const delayed=l.capture(10);
  h.advance(5000);
  assert.equal(l.deliver(delayed),'stale');
  const valid=l.capture(10);l.deliver(valid);
  m.deliver(m.capture(true));
  assert.ok(h.view().state.proposal);
  assert.equal(l.deliver(valid),'duplicate');
  assert.equal(h.view().state.proposal,null);
  h.revoke(l);
  assert.equal(l.deliver(valid),'denied');
  assert.equal(h.view().sends,0);
});
test('100 alternating moves and replacements reject old packets, receipts and grants',()=>{
  const h=create();
  for(let i=0;i<100;i++){
    const old=pending(h);
    h.change(i%2?'move':'replace');
    assert.equal(old.l.deliver(old.light),'denied');
    assert.equal(h.decide(old.p,old.s,true),false);
    assert.equal(h.view().sends,0);
  }
});
