const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/sensor-hub.js');
for(const [key,id,unit,value,invalid] of [
  ['temperature','T1','°C',0,[-41,86,NaN,Infinity,'20',null,false]],
  ['motion','M1','bool',false,[0,1,null,'false',{},[]]]
]){
  const packet={id,unit,value,seq:1,at:10000};
  test(key+' rejects invalid packets without poisoning the sequence',()=>{
    const hub=create(),send=hub.grant(key);
    assert.equal(hub.grant(key),null);
    for(const v of invalid)assert.equal(send({...packet,value:v,seq:99}),'invalid');
    for(const bad of [null,[],{}])assert.notEqual(send(bad),'accepted');
    for(const bad of [{seq:0},{seq:1.1},{seq:2**53},{at:-1},{at:NaN},{at:10001},{unit:'F'},{id:'other'}])
      assert.notEqual(send({...packet,...bad}),'accepted');
    assert.equal(send(packet),'accepted');
    assert.equal(hub.view().readings[key].sample.value,value);
  });
  test(key+' duplicate, conflicting, delayed and reordered readings',()=>{
    const h=create(),send=h.grant(key);
    h.advance(100);
    const fresh={...packet,seq:3,at:10100};
    assert.equal(send(fresh),'accepted');
    const before=h.view();
    assert.equal(send({...fresh,value:key==='motion'?true:30}),'duplicate');
    assert.equal(send(packet),'order');
    assert.equal(send({...packet,seq:4}),'order');
    assert.equal(send({...packet,seq:4,at:9999}),'stale');
    assert.deepEqual(h.view(),before);
    h.advance(4999);
    assert.equal(h.view().readings[key].sample.seq,3);
    h.advance(1);
    assert.equal(send({...fresh,seq:4}),'stale');
    assert.equal(h.view().readings[key].sample,null);
    assert.equal(send({...fresh,at:h.view().now}),'duplicate');
  });
  test(key+' revocation cuts off pending callbacks and clears readings across grants and restart',()=>{
    const h=create(),old=h.grant(key);
    old(packet);
    assert.equal(h.revoke(key),true);
    assert.equal(old(packet),'denied');
    assert.deepEqual(h.view().readings[key],{enabled:false,count:0,expired:false,sample:null});
    const next=h.grant(key);
    assert.equal(old({...packet,seq:2}),'denied');
    assert.equal(next(packet),'accepted');
    h.restart();
    assert.equal(h.view().boot,2);
    assert.equal(next(packet),'denied');
    assert.equal(h.view().readings[key].enabled,false);
    assert.equal(h.view().sends,0);
  });
}
test('independent channels and zero scene commands under sustained motion and heat',()=>{
  const h=create(),t=h.grant('temperature'),m=h.grant('motion');
  assert.equal(h.grant('unknown'),null);
  assert.equal(h.advance(-1),false);
  assert.equal(t({id:'M1',unit:'bool',value:true,at:10000,seq:1}),'source');
  for(let seq=1;seq<=1000;seq++){
    h.advance(1);
    const at=h.view().now;
    if(seq===501)h.revoke('temperature');
    assert.equal(t({id:'T1',unit:'°C',value:85,at,seq}),seq<=500?'accepted':'denied');
    assert.equal(m({id:'M1',unit:'bool',value:true,at,seq,action:'on'}),'accepted');
    assert.equal(h.view().sends,0);
  }
  assert.equal(h.view().readings.motion.count,1000);
  assert.equal(h.view().readings.temperature.sample,null);
});

for(const [key,value] of [['temperature',22],['motion',true]]){
  test(key+' reconnect rejects buffered packets even within the same millisecond',()=>{
    const h=create(),old=h.grant(key),queued=old.capture({seq:99,value});
    assert.ok(h.link(false));
    assert.equal(h.grant(key),null);
    assert.equal(old.capture({seq:1,value}),null);
    assert.equal(old(queued),'denied');
    assert.ok(h.link(true));
    assert.equal(h.link(true),false);
    assert.equal(h.view().readings[key].enabled,false);
    const send=h.grant(key);
    assert.equal(old(queued),'denied');
    assert.equal(send(queued),'buffer');
    assert.equal(send({...queued,at:h.view().now}),'buffer');
    const first=send.capture({value,seq:1});
    assert.equal(send(first),'accepted');
    assert.equal(send(first),'duplicate');
    assert.equal(send(send.capture({value,seq:1})),'duplicate');
    assert.equal(h.view().readings[key].count,1);
    assert.equal(h.view().sends,0);
  });
  test(key+' acquisition skew cannot be hidden by delayed delivery',()=>{
    const h=create();
    h.link(false);h.link(true);
    const send=h.grant(key);
    const fast=send.capture({seq:99,value,offset:2000});
    const normal=send.capture({seq:1,value});
    h.advance(2000);
    assert.equal(send(fast),'skew');
    assert.equal(send(normal),'accepted');
    const before=h.view();
    assert.equal(send(send.capture({value,seq:99,age:5000})),'stale');
    assert.deepEqual(h.view(),before);
    for(const offset of [-2000,-1,1,2000]){
      assert.equal(send(send.capture({seq:99,value,offset})),'skew');
    }
    const expired=send.capture({value,seq:2});
    h.advance(5000);
    assert.equal(send(expired),'stale');
    assert.equal(send(send.capture({value,seq:2})),'accepted');
    assert.equal(h.view().readings[key].count,2);
    assert.equal(h.view().sends,0);
  });
}
test('revoked motion never resumes over 100 link flaps and offline restarts',()=>{
  const h=create(),motion=h.grant('motion'),packet=motion.capture({seq:1,value:true});
  h.revoke('motion');
  let send=h.grant('temperature');
  for(let i=0;i<100;i++){
    const old=send.capture({seq:2,value:25});
    h.link(false);
    if(i%10===0)h.restart();
    assert.equal(h.view().online,false);
    assert.equal(h.grant('motion'),null);
    h.link(true);
    assert.equal(motion(packet),'denied');
    assert.equal(h.view().readings.motion.enabled,false);
    assert.equal(h.view().readings.temperature.enabled,false);
    send=h.grant('temperature');
    assert.equal(send(old),'buffer');
    assert.equal(send(send.capture({seq:1,value:25})),'accepted');
    assert.equal(h.view().sends,0);
  }
});
