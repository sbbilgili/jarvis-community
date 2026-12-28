'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {create}=require('../web/hub-monitor.js');
const expected=['Açık · %60','Açık · %80','22,5 °C','Hareket var','15 lx','360 W · 1,250000 kWh','720 W · 2,750000 kWh'];
const quiet=fixture=>assert.deepEqual(fixture.diagnostics(),{sends:0,effects:0,pending:false});
test('no actuator, raw source, or sample on startup',()=>{
  const {panel,fixture}=create();
  assert.deepEqual(Object.keys(panel).sort(),['grant','refresh','revoke','stop','view']);
  assert.equal(panel.view().length,7);
  for(const row of panel.view()){
    assert.equal(row.enabled,false);assert.equal(row.value,null);
    assert.ok(Object.isFrozen(row)&&Object.isFrozen(row.target));
    assert.equal(panel.refresh(row.target),false);
    for(const consent of [1,false,undefined,'yes',{}])assert.equal(panel.grant(row.target,consent),false);
    assert.equal(panel.grant({...row.target},true),false);
    assert.equal(panel.grant(row.target.name,true),false);
  }
  assert.equal(panel.grant(create().panel.view()[0].target,true),false);
  quiet(fixture);
});
for(const [i,label] of ['A','B','T1','M1','L1','P1','P2'].entries()){
  test(label+' independent read and purge even for retained rows',()=>{
    const {panel,fixture}=create(),initial=panel.view(),t=initial[i].target;
    assert.equal(t.id,label);
    assert.ok(panel.grant(t,true));
    assert.equal(panel.grant(t,true),false);
    const allowed=panel.view()[i];
    assert.equal(initial[i].value,null);
    assert.deepEqual(panel.view().map(r=>r.value),expected.map((v,j)=>i===j?v:null));
    assert.equal(allowed.value,expected[i]);
    assert.ok(panel.revoke(t));assert.equal(allowed.value,null);
    assert.equal(panel.refresh(t),false);
    assert.equal(panel.grant(t,true),false);
    assert.ok(panel.grant(panel.view()[i].target,true));
    assert.equal(allowed.value,null);
    assert.equal(panel.revoke(t),false);
    assert.equal(panel.view()[i].value,expected[i]);
    quiet(fixture);
  });
  test(label+' loss and reconnect retire only the selected target',()=>{
    const {panel,fixture}=create();
    panel.view().forEach(r=>assert.ok(panel.grant(r.target,true)));
    const old=panel.view()[i];
    assert.ok(fixture.link(old.target,false));
    assert.equal(old.value,null);
    const off=panel.view()[i];
    assert.equal(off.online,false);assert.equal(off.enabled,false);
    assert.equal(panel.grant(off.target,true),false);
    assert.equal(fixture.link(old.target,true),false);
    assert.ok(fixture.link(off.target,true));
    assert.equal(panel.refresh(off.target),false);
    assert.deepEqual(panel.view().map(r=>r.value),expected.map((v,j)=>i===j?null:v));
    assert.equal(panel.view()[i].enabled,false);
    assert.ok(panel.grant(panel.view()[i].target,true));
    assert.deepEqual(panel.view().map(r=>r.value),expected);
    quiet(fixture);
  });
}
test('no polling after expiry, manual refresh limited to current permissions',()=>{
  const {panel,fixture}=create();
  panel.view().forEach(r=>panel.grant(r.target,true));
  const rows=panel.view();
  fixture.advance(4999);assert.deepEqual(rows.map(r=>r.value),expected);
  fixture.advance(1);assert.ok(rows.every(r=>r.value===null));
  fixture.advance(60000);assert.ok(panel.view().every(r=>r.value===null));
  panel.revoke(rows[5].target);
  for(const r of rows)assert.equal(panel.refresh(r.target),r.target.id!=='P1');
  assert.equal(panel.view()[5].value,null);
  assert.equal(panel.view()[6].value,'720 W · 2,763000 kWh');
  quiet(fixture);
});
test('100 grant cycles and stop leave no values or command side effects',()=>{
  const {panel,fixture}=create();
  for(let n=0;n<100;n++){
    panel.view().forEach(r=>panel.grant(r.target,true));
    const rows=panel.view();
    fixture.advance(1000);rows.forEach(r=>panel.refresh(r.target));
    panel.stop();
    for(const r of rows){
      assert.equal(r.value,null);
      assert.equal(panel.refresh(r.target),false);
    }
    assert.ok(panel.view().every(r=>!r.enabled&&r.value===null));
    quiet(fixture);
  }
});
test('no inventory until a profile is explicitly selected',()=>{
  const {panel,profiles,fixture}=create(null);
  for(const id of [null,'HOME','other',{},1]){
    assert.equal(profiles.select(id),false);
    assert.deepEqual(panel.view(),[]);
  }
  assert.equal(panel.grant({},true),false);
  assert.equal(fixture.deliver({}),false);
  assert.equal(profiles.select('work'),true);
  assert.equal(profiles.select('work'),false);
  assert.deepEqual(panel.view().map(r=>r.target.id),['W-A','W-T','W-P']);
  quiet(fixture);
});
for(const name of ['home','work']){
  for(const event of ['switch','restart','return']){
    test(name+' / '+event+' retires all device metadata, sessions and delayed packets',()=>{
      const {panel,fixture,profiles}=create(name);
      const other=name==='home'?'work':'home';
      const ids=panel.view().map(r=>r.target.id);
      for(const r of panel.view())assert.ok(panel.grant(r.target,true));
      const old=panel.view(),packets=old.map(r=>fixture.queue(r.target));
      assert.ok(packets.every(p=>p&&JSON.stringify(p)==='{}'));
      if(event==='restart'){
        profiles.restart();assert.deepEqual(panel.view(),[]);
        assert.equal(profiles.current(),null);
        assert.ok(profiles.select(name));
      }else{
        profiles.select(other);
        assert.ok(panel.view().every(r=>!ids.includes(r.target.id)));
        if(event==='return')profiles.select(name);
      }
      assert.ok(panel.view().every(r=>!r.enabled&&r.value===null));
      for(const row of panel.view())assert.ok(panel.grant(row.target,true));
      const before=JSON.stringify(panel.view());
      for(const [i,r] of old.entries()){
        assert.equal(r.value,null);assert.equal(r.enabled,false);assert.equal(r.online,false);
        assert.deepEqual({...r.target},{id:null,name:null,zone:null});
        assert.equal(panel.grant(r.target,true),false);
        assert.equal(panel.refresh(r.target),false);
        assert.equal(panel.revoke(r.target),false);
        assert.equal(fixture.link(r.target,false),false);
        assert.equal(fixture.queue(r.target),null);
        assert.equal(fixture.deliver(packets[i]),false);
      }
      assert.equal(JSON.stringify(panel.view()),before);
      quiet(fixture);
    });
  }
  for(const kind of ['lamp','sensor','plug']){
    test(name+' / '+kind+' delayed read is scoped, expires and cannot replay',()=>{
      const {panel,fixture}=create(name);
      const row=panel.view()[kind==='lamp'?0:kind==='sensor'?(name==='home'?2:1):(name==='home'?5:2)];
      const t=row.target;
      assert.equal(fixture.queue(t),null);
      assert.ok(panel.grant(t,true));
      const first=fixture.queue(t),latest=fixture.queue(t);
      assert.equal(fixture.deliver(first),false);
      assert.equal(fixture.deliver({...latest}),false);
      fixture.advance(4999);assert.ok(fixture.deliver(latest));
      assert.equal(fixture.deliver(latest),false);
      fixture.advance(1);assert.equal(panel.view().find(r=>r.target===t).value,null);
      const stale=fixture.queue(t);fixture.advance(5000);
      assert.equal(fixture.deliver(stale),false);
      const queued=fixture.queue(t);panel.revoke(t);
      assert.equal(fixture.deliver(queued),false);
      quiet(fixture);
    });
  }
}
test('100 rapid switches and restarts leave neither readings nor grants',()=>{
  const {profiles,panel,fixture}=create(null);
  for(let i=0;i<100;i++){
    profiles.select(i%2?'home':'work');
    const rows=panel.view();
    assert.ok(rows.every(r=>!r.enabled&&r.value===null));
    const t=rows[0].target;
    panel.grant(t,true);const ticket=fixture.queue(t);
    quiet(fixture);
    if(i%3===0)profiles.restart();else profiles.select(i%2?'work':'home');
    assert.equal(fixture.deliver(ticket),false);
    assert.equal(t.id,null);
    assert.ok(panel.view().every(r=>!r.enabled&&r.value===null));
  }
});
