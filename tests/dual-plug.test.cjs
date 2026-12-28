'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createPlugPair}=require('../web/sensor-hub.js');
const sample=r=>assert.equal(r.deliver(r.capture()),'accepted');
function pair(i){
  const h=createPlugPair(),a=()=>h.view().meters[i],b=()=>h.view().meters[1-i];
  const target=a().target,left=h.grant(target,true),right=h.grant(b().target,true);
  sample(left);sample(right);
  return {h,a,b,left,right,target};
}
test('same name never resolves by itself or across hubs',()=>{
  const h=createPlugPair(),[a,b]=h.view().meters.map(m=>m.target);
  assert.equal(a.name,b.name);assert.notEqual(a.room,b.room);
  for(const t of [null,a.name,a.id,{...a},{...a,room:b.room},createPlugPair().view().meters[0].target]){
    assert.equal(h.grant(t,true),null);
    assert.equal(h.revoke(t),false);assert.equal(h.link(t,false),false);
    assert.equal(h.simulateReset(t),false);
  }
  assert.equal(h.view().sends,0);
});
for(const i of [0,1]){
  test('P'+(i+1)+' requires its own explicit read consent',()=>{
    const h=createPlugPair(),[a,b]=h.view().meters.map(m=>m.target);
    for(const x of [undefined,1,false,'yes',{}])assert.equal(h.grant([a,b][i],x),null);
    const r=h.grant([a,b][i],true);sample(r);
    assert.equal(h.grant([a,b][i],true),null);
    const peer=h.view().meters[1-i];
    assert.equal(peer.sample,null);assert.equal(peer.enabled,false);
    assert.deepEqual(Object.keys(r).sort(),['capture','deliver']);
    for(const key of ['write','toggle','on','off','switch','power','send'])assert.equal(h[key],undefined);
  });
  test('P'+(i+1)+' rejects crossed, relabeled, forged and duplicate samples',()=>{
    const {h,a,b,left,right}=pair(i);
    h.advance(1000);
    const before=h.view(),pkt=left.capture();
    assert.equal(right.deliver(pkt),'buffer');
    assert.equal(right.deliver({...pkt,id:b().target.id}),'buffer');
    assert.equal(left.deliver({...pkt,value:{watts:0,mWh:0}}),'buffer');
    assert.deepEqual(h.view(),before);
    assert.equal(left.deliver(pkt),'accepted');
    assert.equal(left.deliver(pkt),'duplicate');
    sample(right);
    assert.deepEqual(h.view().meters.map(m=>m.sample.value),[{watts:360,mWh:1250100},{watts:720,mWh:2750200}]);
    assert.equal(a().count,2);
  });
  for(const mode of ['revoke','disconnect','reset']){
    test(`P${i+1} ${mode} isolates permissions, counters and stale handles`,()=>{
      const {h,a,b,left,right,target}=pair(i);
      const old=left.capture(),prior=a().sample.value.mWh,peer=b();
      if(mode==='revoke')assert.ok(h.revoke(target));
      if(mode==='reset')assert.ok(h.simulateReset(target));
      if(mode==='disconnect'){
        assert.ok(h.link(target,false));
        assert.equal(h.grant(a().target,true),null);
        assert.equal(h.link(target,true),false);
        assert.ok(h.link(a().target,true));
      }
      assert.deepEqual(b(),peer);
      assert.equal(a().sample,null);assert.equal(a().count,0);
      assert.equal(a().enabled,false);assert.equal(left.capture(),null);
      assert.equal(h.grant(target,true),null);
      assert.equal(h.grant(a().target,false),null);
      const fresh=h.grant(a().target,true);
      assert.equal(h.revoke(target),false);
      assert.equal(h.simulateReset(target),false);
      for(let n=0;n<100;n++){
        assert.equal(left.deliver(old),'denied');
        assert.equal(fresh.deliver(old),'buffer');
        assert.equal(right.deliver(old),'buffer');
      }
      sample(fresh);
      assert.equal(a().sample.value.mWh,mode==='reset'?0:prior);
      h.advance(1000);sample(right);sample(fresh);
      assert.equal(b().count,2);
      assert.equal(b().sample.value.mWh,peer.sample.value.mWh+(i?100:200));
      assert.equal(a().sample.value.mWh,(mode==='reset'?0:prior)+(i?200:100));
      assert.equal(h.view().sends,0);
    });
  }
  test(`P${i+1} stays hidden through 100 link cycles while peer keeps sampling`,()=>{
    const {h,a,b,left,right}=pair(i);
    for(let n=0;n<100;n++){
      h.link(a().target,false);h.advance(1000);sample(right);h.link(a().target,true);
      assert.equal(a().sample,null);assert.equal(left.capture(),null);
    }
    assert.equal(b().count,101);assert.equal(h.view().sends,0);
  });
}
test('restart revokes both independent grants and rejects prior packets',()=>{
  const {h,a,b,left,right}=pair(0);
  const prior=[left.capture(),right.capture()];
  h.restart();
  for(const meter of [a(),b()]){
    assert.equal(meter.sample,null);
    const fresh=h.grant(meter.target,true);
    for(const p of prior)assert.equal(fresh.deliver(p),'buffer');
  }
  assert.equal(h.view().sends,0);
});

test('no baseline consumption, staggered grants count only measured intervals',()=>{
  const h=createPlugPair(),[one,two]=h.view().meters;
  const summary=()=>h.view().summary;
  h.advance(3600000);
  assert.deepEqual(summary(),{entries:[],totalMWh:0});
  const p=h.grant(one.target,true);
  assert.deepEqual(summary().entries,[]);
  sample(p);assert.equal(summary().totalMWh,0);
  h.advance(2000);sample(p);
  const q=h.grant(two.target,true);sample(q);
  assert.equal(summary().totalMWh,200);
  h.advance(1000);sample(p);sample(q);
  assert.deepEqual(summary(),{entries:[{id:'P1',ms:3000,mWh:300,gaps:0},
    {id:'P2',ms:1000,mWh:200,gaps:0}],totalMWh:500});
  const copy=summary();copy.entries[0].mWh=999;
  assert.equal(summary().entries[0].mWh,300);
  h.restart();assert.deepEqual(summary(),{entries:[],totalMWh:0});
});
for(const i of [0,1]){
  const rate=i?200:100,peer=300-rate;
  for(const mode of ['revoke','disconnect','reset']){
    test(`session P${i+1} / ${mode} removes only that contribution and never bridges the gap`,()=>{
      const {h,a,b,left,right,target}=pair(i);
      const summary=()=>h.view().summary;
      h.advance(2000);sample(left);sample(right);
      assert.equal(summary().totalMWh,600);
      const old=left.capture();
      if(mode==='reset')h.simulateReset(target);
      if(mode==='disconnect')h.link(target,false);
      if(mode==='revoke')h.revoke(target);
      assert.deepEqual(summary(),{entries:[{id:b().target.id,ms:2000,mWh:2*peer,gaps:0}],totalMWh:2*peer});
      for(let j=0;j<10;j++){h.advance(1000);sample(right);}
      if(mode==='disconnect')h.link(a().target,true);
      assert.equal(h.grant(a().target,false),null);
      assert.equal(summary().totalMWh,12*peer);
      const fresh=h.grant(a().target,true);
      assert.equal(fresh.deliver(old),'buffer');
      sample(fresh);assert.equal(summary().totalMWh,12*peer);
      h.advance(1000);sample(fresh);sample(right);
      assert.equal(summary().totalMWh,13*peer+rate);
      assert.equal(summary().entries[i].ms,1000);
      h.revoke(a().target);h.revoke(b().target);
      assert.deepEqual(summary(),{entries:[],totalMWh:0});
      assert.equal(h.view().sends,0);
    });
  }
  test(`P${i+1} missing and expired intervals cannot inflate accumulated energy`,()=>{
    const {h,left}=pair(i),row=()=>h.view().summary.entries[i];
    h.advance(1000);sample(left);
    left.capture();h.advance(2000);sample(left);
    h.advance(5000);sample(left);
    h.advance(3600000);sample(left);
    assert.deepEqual(row(),{id:'P'+(i+1),ms:1000,mWh:rate,gaps:3});
    h.advance(1000);sample(left);
    assert.equal(row().ms,2000);assert.equal(row().mWh,2*rate);
  });
  test(`P${i+1} repeated and crossed deliveries count once using capture time`,()=>{
    const {h,left,right}=pair(i);
    h.advance(1000);const p=left.capture();h.advance(500);
    assert.equal(right.deliver(p),'buffer');
    assert.equal(left.deliver(p),'accepted');
    for(let n=0;n<100;n++)assert.equal(left.deliver(p),'duplicate');
    const r=h.view().summary;
    assert.equal(r.totalMWh,rate);assert.equal(r.entries[i].ms,1000);
  });
}

function thresholds(limits=[200,800]){
  const h=createPlugPair(),meter=i=>h.view().meters[i];
  const streams=limits.map((limit,i)=>h.grant(meter(i).target,true,limit));
  streams.forEach(sample);
  const tick=(ms=1000)=>{h.advance(ms);streams.forEach(sample);};
  return {h,meter,streams,tick};
}
test('independent strict limits, immutable first crossing and no reissue',()=>{
  const {h,meter,streams,tick}=thresholds();
  tick();tick();
  assert.equal(meter(0).warning,null);assert.equal(meter(1).warning,null);
  tick();
  const first=meter(0).warning;
  assert.ok(Object.isFrozen(first));
  assert.deepEqual(first,{id:'P1',limitMWh:200,measuredMWh:300,at:13000});
  tick();assert.equal(meter(1).warning,null);
  tick();const second=meter(1).warning;
  assert.deepEqual(second,{id:'P2',limitMWh:800,measuredMWh:1000,at:15000});
  for(let n=0;n<100;n++){
    tick();assert.equal(meter(0).warning,first);assert.equal(meter(1).warning,second);
  }
  assert.equal(h.grant(meter(0).target,true,1),null);
  assert.equal(meter(0).limitMWh,200);
  assert.deepEqual(Object.keys(streams[0]).sort(),['capture','deliver']);
  assert.equal(h.view().sends,0);
});
test('limits must be positive, integral mWh with explicit read permission',()=>{
  const h=createPlugPair(),{target}=h.view().meters[0];
  for(const bad of [0,-1,1.2,Infinity,NaN,null,'500',true,Number.MAX_SAFE_INTEGER+1]){
    assert.equal(h.grant(target,true,bad),null);
  }
  assert.equal(h.grant(target,false,200),null);
  assert.equal(h.view().meters[0].limitMWh,null);
  assert.equal(h.view().meters[0].warning,null);
});
for(const i of [0,1]){
  const rate=i?200:100;
  test(`P${i+1} gaps, crossed packets and retries cannot cause a false warning`,()=>{
    const {h,meter,streams,tick}=thresholds([100,200]);
    tick();const r=streams[i],other=streams[1-i];
    const packet=r.capture();
    assert.equal(other.deliver(packet),'buffer');
    tick();tick(5000);tick(3600000);
    assert.equal(meter(i).warning,null);
    assert.equal(h.view().summary.entries[i].mWh,rate);
    const atLimit=r.capture();
    assert.equal(r.deliver(atLimit),'accepted');
    for(let n=0;n<100;n++)assert.equal(r.deliver(atLimit),'duplicate');
    assert.equal(meter(i).warning,null);
    tick();assert.equal(meter(i).warning.measuredMWh,2*rate);
  });
  for(const mode of ['disconnect','reset','revoke']){
    for(const crossed of [false,true]){
      test(`P${i+1} ${mode} / previously warned ${crossed} invalidates pending events`,()=>{
        const limits=[1,1];limits[i]=rate;
        const {h,meter,streams,tick}=thresholds(limits);
        tick();if(crossed)tick();
        assert.equal(!!meter(i).warning,crossed);
        const peer=meter(1-i).warning;
        assert.ok(peer);
        h.advance(1000);const queued=streams[i].capture(),target=meter(i).target;
        if(mode==='disconnect'){h.link(target,false);h.link(meter(i).target,true);}
        if(mode==='reset')h.simulateReset(target);
        if(mode==='revoke')h.revoke(target);
        assert.equal(meter(i).warning,null);assert.equal(meter(i).limitMWh,null);
        assert.equal(streams[i].deliver(queued),'denied');
        assert.equal(meter(1-i).warning,peer);
        h.advance(60000);
        const fresh=h.grant(meter(i).target,true,rate);
        assert.equal(fresh.deliver(queued),'buffer');sample(fresh);
        h.advance(1000);sample(fresh);assert.equal(meter(i).warning,null);
        h.advance(1000);sample(fresh);
        assert.equal(meter(i).warning.measuredMWh,rate*2);
        assert.equal(meter(1-i).warning,peer);
        h.restart();
        assert.equal(meter(0).warning,null);assert.equal(meter(1).warning,null);
        assert.equal(h.view().sends,0);
      });
    }
  }
}
