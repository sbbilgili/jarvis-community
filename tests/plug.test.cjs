'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/sensor-hub.js');
const value={watts:360,mWh:1250000};
function setup(){
  const h=create(),r=h.grant('plug',true),first=r.capture({seq:1,value});
  assert.equal(r(first),'accepted');
  return {h,r,first};
}
test('meter needs its own strict consent and has no actuator',()=>{
  const h=create();
  for(const x of [false,undefined,'yes',1,{}])assert.equal(h.grant('plug',x),null);
  assert.equal(create('upper').grant('plug',true),null);
  assert.ok(h.grant('motion'));
  assert.equal(h.view().readings.plug.sample,null);
  const r=h.grant('plug',true);
  assert.equal(h.grant('plug',true),null);
  for(const name of ['on','off','power','switch','toggle','send','command','write']){
    assert.equal(h[name],undefined);assert.equal(r[name],undefined);
    assert.equal(h.grant(name,true),null);
  }
  assert.equal(h.view().sends,0);
});
test('power and energy are atomic, immutable and never summed twice',()=>{
  const {h,r,first}=setup();
  h.advance(1000);
  const next={watts:0,mWh:1250100},packet=r.capture({seq:2,value:next});
  next.mWh=0;
  assert.equal(r(packet),'accepted');
  assert.ok(Object.isFrozen(packet.value));
  for(let i=0;i<100;i++)assert.equal(r(packet),'duplicate');
  assert.equal(r(first),'order');
  assert.deepEqual(h.view().readings.plug.sample.value,{watts:0,mWh:1250100});
  assert.equal(h.view().readings.plug.count,2);
  assert.equal(h.view().sends,0);
});
for(const [label,patch,reason] of [
  ['negative power',{value:{...value,watts:-1}},'invalid'],
  ['overflow power',{value:{...value,watts:3601}},'invalid'],
  ['non-finite power',{value:{...value,watts:NaN}},'invalid'],
  ['string',{value:{...value,watts:'360'}},'invalid'],
  ['negative energy',{value:{...value,mWh:-1}},'invalid'],
  ['fractional mWh',{value:{...value,mWh:1.5}},'invalid'],
  ['missing pair',{value:null},'invalid'],
  ['unsafe meter',{value:{...value,mWh:Infinity}},'invalid'],
  ['backwards',{value:{...value,mWh:1249999}},'energy'],
  ['impossible jump',{value:{...value,mWh:1251001}},'energy'],
  ['wrong unit',{unit:'kW'},'unit'],['other plug',{source:'P2'},'source'],
  ['old',{age:5000},'stale'],['clock drift',{offset:1},'skew'],
  ['duplicate',{seq:1},'duplicate'],['invalid sequence',{seq:0},'invalid']
]){
  test('reject '+label+' without consuming the next reading',()=>{
    const {h,r}=setup();h.advance(1000);
    const before=h.view();
    assert.equal(r(r.capture({seq:2,value,...patch})),reason);
    assert.deepEqual(h.view(),before);
    assert.equal(r(r.capture({seq:2,value:{watts:3600,mWh:1251000}})),'accepted');
  });
}
test('five second boundary hides expired sample and drops delayed capture',()=>{
  const {h,r}=setup(),pending=r.capture({seq:2,value});
  h.advance(4999);assert.ok(h.view().readings.plug.sample);
  h.advance(1);assert.equal(r(pending),'stale');
  assert.equal(h.view().readings.plug.sample,null);
});
for(const stop of ['revoke','restart','disconnect']){
  test(stop+' stops all meter updates including queued and copied samples',()=>{
    const {h,r}=setup(),pending=r.capture({seq:2,value});
    if(stop==='restart')h.restart();
    if(stop==='revoke')h.revoke('plug');
    if(stop==='disconnect'){h.link(false);h.link(true);}
    assert.equal(r.capture({seq:3,value}),null);
    assert.deepEqual(h.view().readings.plug,{enabled:false,count:0,expired:false,sample:null});
    const fresh=h.grant('plug',true);
    for(let i=0;i<100;i++){
      assert.equal(r(pending),'denied');
      assert.equal(fresh(pending),'buffer');
      assert.equal(fresh({...pending}),'buffer');
    }
    assert.equal(h.view().readings.plug.sample,null);
    assert.equal(fresh(fresh.capture({seq:1,value})),'accepted');
    assert.equal(h.view().sends,0);
  });
}
test('revoke during capture cannot publish data',()=>{
  const {h,r}=setup();
  assert.equal(r.capture({seq:2,value:{get watts(){h.revoke('plug');return 3;},mWh:1}}),null);
  assert.equal(h.view().readings.plug.sample,null);
});
