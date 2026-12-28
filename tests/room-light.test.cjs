const test=require('node:test');
const assert=require('node:assert/strict');
const {createRooms}=require('../web/motion-light.js');
const levels=h=>h.view().lamps.map(b=>b.level);
function pending(h,id){
  assert.ok(h.select(id));
  const {selected:r}=h.view(),m=h.grant(r.motion),l=h.grant(r.light);
  assert.equal(l(10),'dark');
  assert.equal(m(true),'pending');
  const p=h.view().state.proposal;
  assert.deepEqual([p.room,p.source,p.lightSource,p.target],[id,r.motion,r.light,r.bulb]);
  return {p,m,l};
}
test('ambiguous and unknown names never select a target or keep an old permission',()=>{
  const h=createRooms();
  assert.equal(h.view().lamps[0].room,h.view().lamps[1].room);
  for(const id of ['Çalışma odası','A','Üst kat',null,{},'unknown']){
    const {p,m}=pending(h,'ground');
    assert.equal(h.select(id),false);
    assert.equal(h.grant('M1'),null);
    assert.equal(m(true),'denied');
    assert.equal(h.decide(p,'A',true),false);
    assert.equal(h.view().selected,null);
  }
  assert.equal(h.view().sends,0);
});
for(const [id,other,target,wrong,n,expected] of [
  ['ground','upper','A','B',2,[70,80]],['upper','ground','B','A',1,[60,90]]
]){
  test(id+' never mixes motion and light across rooms',()=>{
    const h=createRooms();
    const old=pending(h,other);
    h.select(id);
    assert.equal(h.grant('L'+n),null);
    assert.equal(h.grant('M'+n),null);
    const {selected:r}=h.view();
    const m=h.grant(r.motion),l=h.grant(r.light);
    m(true);
    assert.equal(old.l(5),'denied');
    assert.equal(h.view().state.proposal,null);
    m(false);l(5);
    assert.equal(old.m(true),'denied');
    assert.equal(h.view().state.proposal,null);
    assert.equal(h.view().sends,0);
  });
  test(id+' only exact consent and fixed target can change one bulb once',()=>{
    const h=createRooms(),{p}=pending(h,id);
    assert.equal(h.decide({...p,target:wrong},wrong,true),false);
    assert.deepEqual(levels(h),[60,80]);
    assert.ok(h.decide(p,target,true));
    assert.equal(h.decide(p,target,true),false);
    assert.deepEqual(levels(h),expected);
    assert.equal(h.view().sends,1);
  });
  test(id+' wrong target or missing consent consumes the matching preview',()=>{
    const h=createRooms();
    for(const [t,c] of [[wrong,true],[target,false],[target,'yes'],[target,undefined],['Çalışma odası',true]]){
      const {p}=pending(h,id);
      assert.equal(h.decide(p,t,c),false);
      assert.equal(h.decide(p,target,true),false);
    }
    assert.equal(h.view().sends,0);
    assert.deepEqual(levels(h),[60,80]);
  });
  test(id+' stale callbacks and tickets after returning to same room',()=>{
    const h=createRooms(),old=pending(h,id);
    const away=pending(h,other),fresh=pending(h,id);
    assert.equal(old.m(false),'denied');
    assert.equal(old.l(100),'denied');
    assert.equal(h.decide(old.p,target,true),false);
    assert.equal(h.decide(away.p,wrong,true),false);
    assert.equal(h.view().sends,0);
    assert.ok(h.decide(fresh.p,target,true));
  });
  test(id+' manual override survives leave and return',()=>{
    const h=createRooms(),{p}=pending(h,id);
    assert.ok(h.takeover(target,35));
    assert.equal(h.decide(p,target,true),false);
    h.select(other);h.select(id);
    const {selected:r}=h.view();
    h.grant(r.light)(10);h.grant(r.motion)(true);
    assert.equal(h.view().state.proposal,null);
    assert.equal(h.view().state.level,35);
    assert.equal(h.view().sends,0);
  });
  test(id+' same-level manual change cancels and unrelated override is preserved',()=>{
    const h=createRooms(),{p}=pending(h,id);
    h.takeover(target,p.from);
    assert.equal(h.decide(p,target,true),false);
    const next=pending(h,other);
    h.takeover(target,25);
    assert.ok(h.decide(next.p,wrong,true));
    assert.equal(h.view().state.other,25);
  });
  test(id+' expiry, revocation and link interruption invalidate the approval',()=>{
    const h=createRooms();
    for(const stop of [p=>h.revoke(p.source),p=>h.revoke(p.lightSource),()=>h.advance(5000),()=>{h.link(false);h.link(true);}]){
      const {p}=pending(h,id);
      stop(p);
      assert.equal(h.decide(p,target,true),false);
    }
    assert.equal(h.view().sends,0);
  });
}
test('100 switches reject all late readings and approvals without affecting either lamp',()=>{
  const h=createRooms();
  for(let i=0;i<100;i++){
    const {p,m,l}=pending(h,i%2?'ground':'upper');
    h.select(i%2?'upper':'ground');
    assert.equal(m(true),'denied');assert.equal(l(0),'denied');
    assert.equal(h.decide(p,p.target,true),false);
  }
  assert.equal(h.view().sends,0);
  assert.deepEqual(levels(h),[60,80]);
});
