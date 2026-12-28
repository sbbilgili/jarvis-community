const test=require('node:test');
const assert=require('node:assert/strict');
const {createRebinding:create}=require('../web/motion-light.js');
function verify(h){
  const s=h.view().scope;
  assert.equal(h.verify(h.inspect(s.bulb),s.bulb,s.id,true),true);
  return s;
}
function prepare(h){
  const s=verify(h),m=h.grant(s,s.motion),l=h.grant(s,s.light);
  const light=l.capture(10),motion=m.capture(true);
  assert.equal(l.deliver(light),'dark');
  assert.equal(m.deliver(motion),'pending');
  return {s,m,l,light,motion,p:h.view().state.proposal};
}
function empty(h){
  const v=h.view();
  assert.equal(v.verified,false);
  assert.equal(v.checking,false);
  assert.equal(v.state,null);
  assert.equal(h.grant(v.scope,v.scope.motion),null);
  assert.equal(h.grant(v.scope,v.scope.light),null);
}
test('partial pairing cannot finish after restart, even for the same serial',()=>{
  const first=create();first.change('replace');
  const s=first.view().scope,q=first.inspect(s.bulb);
  assert.ok(first.view().checking);
  const h=first.restart();
  empty(h);
  assert.equal(first.restart(),null);
  assert.equal(first.verify(q,s.bulb,s.id,true),null);
  assert.equal(h.verify(q,s.bulb,s.id,true),false);
  assert.equal(h.view().sends,0);
});
test('same visible name and room never select by name, order, retired ID or omission',()=>{
  const first=create();first.change('replace');
  const h=first.restart(),[a,b]=h.view().devices;
  assert.equal(a.name,b.name);assert.equal(a.zone,b.zone);
  assert.notEqual(a.id,b.id);
  for(const id of [undefined,a.id,a.name,a.zone,0,'SIM-3',null]){
    assert.equal(h.inspect(id),null);
    empty(h);
  }
  assert.equal(h.verify(h.inspect(b.id),a.id,'ground',true),false);
  assert.equal(h.verify(h.inspect(b.id),b.id,'upper',true),false);
  assert.equal(h.verify(h.inspect(b.id),b.id,'ground',false),false);
  empty(h);
});
test('a failed target selection cancels a pending identity check',()=>{
  const first=create();first.change('replace');
  const h=first.restart(),q=h.inspect('SIM-2');
  assert.equal(h.inspect('SIM-1'),null);
  assert.equal(h.verify(q,'SIM-2','ground',true),false);
});
for(const phase of ['verified','motion','light','both','sample','pending','revoked']){
  test('restart at '+phase+' clears all capabilities and cached samples',()=>{
    const first=create();first.change('replace');
    const old=verify(first);
    const m=['verified','light'].includes(phase)?null:first.grant(old,old.motion);
    const l=['verified','motion'].includes(phase)?null:first.grant(old,old.light);
    const motion=m?.capture(true),light=l?.capture(10);
    if(['sample','pending','revoked'].includes(phase))l.deliver(light);
    if(['pending','revoked'].includes(phase))m.deliver(motion);
    const p=first.view().state.proposal;
    if(phase==='revoked')first.revoke(l);
    const h=first.restart();
    empty(h);
    assert.equal(first.decide(p,old,true),null);
    const s=verify(h);
    assert.equal(h.grant(old,old.motion),null);
    const freshM=h.grant(s,s.motion),freshL=h.grant(s,s.light);
    if(m){assert.equal(m.capture(true),null);assert.equal(m.deliver(motion),'denied');}
    if(l){assert.equal(l.capture(10),null);assert.equal(l.deliver(light),'denied');}
    assert.equal(freshM.deliver(motion),'denied');
    assert.equal(freshL.deliver(light),'denied');
    assert.equal(h.decide(p,s,true),false);
    assert.equal(h.view().state.proposal,null);
    assert.equal(h.view().sends,0);
  });
}
test('same-name replacement requires fresh confirmation, then exactly one effect survives reboot',()=>{
  let h=create();
  const old=prepare(h);
  h.change('replace');const partial=h.inspect('SIM-2');
  h=h.restart();
  const fresh=prepare(h);
  assert.equal(h.verify(partial,'SIM-2','ground',true),false);
  assert.equal(h.decide(old.p,old.s,true),false);
  assert.equal(h.decide({...fresh.p},fresh.s,true),false);
  assert.equal(h.view().sends,0);
  assert.equal(h.decide(fresh.p,fresh.s,true),true);
  for(let i=0;i<10;i++){
    assert.equal(h.decide(fresh.p,fresh.s,true),false);
    h=h.restart();
    empty(h);
    assert.equal(h.view().sends,1);
    assert.deepEqual(h.view().devices.map(d=>[d.id,d.effects,d.level]),[['SIM-1',0,60],['SIM-2',1,70]]);
  }
});
test('implicit, expired or mismatched command consent never sends',()=>{
  for(const choice of [false,undefined,1,'yes','expired','wrong']){
    const h=create().restart(),{p,s}=prepare(h);
    if(choice==='expired')h.advance(5000);
    const other=choice==='wrong'?{...s}:s;
    assert.equal(h.decide(p,other,['expired','wrong'].includes(choice)?true:choice),false);
    assert.equal(h.decide(p,s,true),false);
    assert.equal(h.view().sends,0);
  }
});
test('manual state and moved location survive restart without permissions',()=>{
  const h=create();h.change('move');h.takeover(35);
  const next=h.restart();
  empty(next);
  assert.equal(next.view().manual,true);
  assert.equal(next.view().level,35);
  assert.equal(next.view().scope.id,'upper');
  const s=verify(next);
  assert.equal(next.grant(s,s.light),null);
  assert.equal(next.grant(s,s.motion),null);
  assert.equal(next.view().sends,0);
});
test('100 interrupted identity checks alternating moves and replacements stay inert',()=>{
  let h=create();
  for(let i=0;i<100;i++){
    h.change(i%2?'move':'replace');
    const s=h.view().scope,q=h.inspect(s.bulb);
    assert.ok(q);
    h=h.restart();
    assert.equal(h.verify(q,s.bulb,s.id,true),false);
    empty(h);
    assert.equal(h.view().sends,0);
  }
  assert.equal(h.view().boot,101);
});
