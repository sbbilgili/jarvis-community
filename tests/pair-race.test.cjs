const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/pair-race.js');
const confirm=(c,r)=>c.confirm(r,'SIM-1','ground',true);
function prepare(c,s){
  const m=c.grant(s,'M1'),l=c.grant(s,'L1');
  const packet=l.capture(15);
  assert.equal(l.deliver(packet),'dark');
  assert.equal(m.deliver(m.capture(true)),'pending');
  const p=c.preview(s);
  assert.ok(p);
  return {p,m,l,packet};
}
for(const [a,b] of [['desktop','mobile'],['mobile','desktop']]){
  test(a+' wins only once when both clients are waiting',async()=>{
    const h=create(),x=h[a],y=h[b];
    const r=y.begin(),q=x.begin();
    assert.equal(h.view().pending.length,2);
    const [s,other]=await Promise.all([()=>confirm(x,q),()=>confirm(y,r)].map(f=>Promise.resolve().then(f)));
    assert.ok(s);assert.equal(other,null);assert.equal(h.view().owner,a);
    assert.equal(y.begin(),null);
    assert.equal(confirm(x,q),null);
    assert.equal(y.grant(s,'L1'),null);
    const {p,m}=prepare(x,s);
    assert.equal(y.preview(s),null);
    assert.equal(y.release(s),false);
    assert.equal(y.revoke(s,m),false);
    assert.equal(y.decide(s,p,true),false);
    assert.equal(x.decide({...s},p,true),false);
    assert.equal(h.view().sends,0);
    const outcomes=await Promise.all(Array.from({length:100},()=>Promise.resolve().then(()=>x.decide(s,p,true))));
    assert.equal(outcomes.filter(Boolean).length,1);
    assert.deepEqual([h.view().sends,h.view().effects,h.view().level],[1,1,70]);
  });
  test(a+' hands off without granting pending requests or old sensor data',()=>{
    const h=create(),x=h[a],y=h[b],late=y.begin(),s=confirm(x,x.begin()),old=prepare(x,s);
    assert.ok(x.release(s));
    assert.equal(confirm(y,late),null);
    const fresh=confirm(y,y.begin());
    assert.equal(old.m.capture(true),null);
    assert.equal(old.l.deliver(old.packet),'denied');
    assert.equal(x.decide(s,old.p,true),false);
    const next=prepare(y,fresh);
    assert.equal(next.l.deliver(old.packet),'denied');
    assert.equal(y.decide(fresh,old.p,true),false);
    assert.ok(y.decide(fresh,next.p,true));
    assert.equal(h.view().sends,1);
  });
  test(a+' session cannot revive when the same client pairs again',()=>{
    const h=create(),c=h[a],s=confirm(c,c.begin()),old=prepare(c,s);
    h.restart();
    const fresh=confirm(c,c.begin()),next=prepare(c,fresh);
    assert.equal(c.release(s),false);
    assert.equal(c.grant(s,'M1'),null);
    assert.equal(c.decide(s,next.p,true),false);
    assert.equal(c.decide(fresh,old.p,true),false);
    assert.ok(c.decide(fresh,next.p,true));
    h.restart();
    assert.equal(h.view().owner,null);
    assert.equal(h.view().effects,1);
    assert.equal(c.decide(fresh,next.p,true),false);
  });
  test(a+' manual change before approval wins even at identical brightness',()=>{
    for(const level of [35,60]){
      const h=create(),c=h[a],s=confirm(c,c.begin()),{p}=prepare(c,s);
      assert.ok(h.takeover(level));
      h.restart();
      assert.equal(c.decide(s,p,true),false);
      assert.equal(h[b].begin(),null);
      assert.equal(h.view().level,level);
      assert.equal(h.view().sends,0);
    }
  });
}
test('delayed, copied, foreign, ambiguous and denied requests fail closed',()=>{
  const h=create(),d=h.desktop,m=h.mobile;
  const q=d.begin();
  assert.equal(confirm(m,q),null);assert.equal(confirm(d,{...q}),null);
  const fresh=d.begin();assert.equal(confirm(d,q),null);
  h.advance(15000);assert.equal(confirm(d,fresh),null);
  for(const args of [['SIM-2','ground',true],['SIM-1','upper',true],['Masa lambası','ground',true],['SIM-1','ground',1],['SIM-1','ground',false]]){
    const r=d.begin();
    assert.equal(d.confirm(r,...args),null);assert.equal(confirm(d,r),null);
  }
  assert.equal(h.view().owner,null);
  assert.equal(h.view().sends,0);
});
test('restart or takeover during competition cancels both requests',()=>{
  for(const stop of [h=>h.restart(),h=>h.takeover(40)]){
    const h=create(),d=h.desktop,m=h.mobile,q=d.begin(),r=m.begin();
    stop(h);
    assert.equal(confirm(d,q),null);assert.equal(confirm(m,r),null);
    assert.deepEqual(h.view().pending,[]);
    assert.equal(h.view().owner,null);
  }
});
test('expiry, revoked read permission and lack of consent prevent command',()=>{
  for(const mode of ['time','revoke','cancel','implicit']){
    const h=create(),d=h.desktop,s=confirm(d,d.begin()),{p,l}=prepare(d,s);
    if(mode==='time')h.advance(5000);
    if(mode==='revoke')d.revoke(s,l);
    assert.equal(d.decide(s,p,mode==='implicit'?1:mode!=='cancel'),false);
    assert.equal(d.decide(s,p,true),false);
    assert.equal(h.view().effects,0);
  }
});
test('manual adjustment after a successful command survives replay and restart',()=>{
  const h=create(),d=h.desktop,s=confirm(d,d.begin()),{p}=prepare(d,s);
  assert.ok(d.decide(s,p,true));h.takeover(35);h.restart();
  assert.equal(d.decide(s,p,true),false);
  assert.equal(h.view().level,35);
  assert.equal(h.view().effects,1);
  assert.equal(h.view().sends,1);
});
test('100 alternating competitions give exactly 50 wins per client and zero sends',()=>{
  const h=create(),wins={desktop:0,mobile:0};
  for(let i=0;i<100;i++){
    const [x,y]=i%2?[h.desktop,h.mobile]:[h.mobile,h.desktop];
    const q=x.begin(),r=y.begin(),s=confirm(x,q);
    assert.equal(confirm(y,r),null);wins[s.name]++;
    assert.ok(x.release(s));assert.equal(confirm(y,r),null);
  }
  assert.deepEqual(wins,{desktop:50,mobile:50});
  assert.equal(h.view().sends,0);
});
