const test=require('node:test');
const assert=require('node:assert/strict');
const {pair}=require('../web/restore-session.js');
const {valid}=require('../web/commands.js');
function pending(p){return p.queue(p.preview().ticket,true)}
function once(h,expected){
  h.restart();
  assert.equal(h.writes(),1);
  assert.deepEqual(h.read(),expected);
  assert.ok(valid(h.read()));
  for(const p of [h.A,h.B])assert.equal(p.preview().ticket,null);
  assert.equal(h.read().tasks.filter(x=>x.title==='Kroki kontrolü').length,1);
  assert.equal(h.read().workNotes.filter(x=>x.text==='Ölçeği doğrula').length,1);
  assert.equal(h.read().reminders.filter(x=>x.title==='Ara kontrol').length,1);
}
for(const first of ['A','B']){
  const other=first==='A'?'B':'A';
  for(const lost of [false,true])test(first+' first, both approved before delivery, lost='+lost,async()=>{
    const h=pair(),p=h[first],q=h[other],plan=p.preview();
    const x=p.queue(plan.ticket,true),y=pending(q);
    assert.equal(h.writes(),0);
    const result=await Promise.all([Promise.resolve().then(()=>x(lost)),Promise.resolve().then(()=>y())]);
    assert.deepEqual(result,[lost?'unknown':'saved','already']);
    assert.equal(h.receipt().name,first);
    assert.equal(h.read().revision,7);
    assert.equal(h.read().reminders.length,3);
    if(lost){assert.equal(p.read(),null);assert.equal(p.preview().error,'offline')}
    once(h,plan.next);
    assert.equal(x(),'denied');assert.equal(y(),'denied');once(h,plan.next);
  });
  test(first+' disconnect before commit, no transfer',()=>{
    const h=pair(),p=h[first],q=h[other],plan=p.preview(),x=p.queue(plan.ticket,true);
    p.disconnect();p.reconnect();assert.equal(x(),'denied');
    assert.equal(q.confirm(plan.ticket,true),'denied');
    assert.equal(h.writes(),0);assert.equal(pending(q)(),'saved');once(h,plan.next);
  });
  test(first+' competing edit blocks both old approvals, new review retains edit',()=>{
    const h=pair(),x=pending(h[first]),y=pending(h[other]);
    h[other].edit();const before=h.read();
    assert.equal(x(),'stale');assert.equal(y(),'stale');
    assert.deepEqual(h.read(),before);assert.equal(h.writes(),0);
    const p=h[first],plan=p.preview();
    assert.equal(p.confirm(plan.ticket,true),'saved');once(h,plan.next);
    assert.deepEqual(h.read().workNotes[0],before.workNotes[0]);
    assert.deepEqual(h.read().reminders,before.reminders);
  });
  test(first+' edit after commit then delayed request across restart',()=>{
    const h=pair(),x=pending(h[first]),y=pending(h[other]);
    assert.equal(x(true),'unknown');h[other].edit();
    const edited=h.read();assert.match(edited.workNotes[0].text,/güney/);
    h.restart();assert.equal(y(),'denied');assert.equal(x(),'denied');
    once(h,edited);assert.equal(edited.revision,8);
  });
}
test('restart with both approvals pending, stale requests cannot consume new permission',()=>{
  const h=pair(),base=h.read(),x=pending(h.A),y=pending(h.B);
  h.restart();const n=pending(h.B);
  assert.equal(x(),'denied');assert.equal(y(),'denied');
  assert.deepEqual(h.read(),base);assert.equal(h.writes(),0);assert.equal(n(),'saved');
});
test('cancel, double click and quota failure leave no queued retry',()=>{
  const h=pair(),base=h.read(),t=h.A.preview().ticket;
  assert.equal(h.B.confirm(t,true),'denied');
  const x=h.A.queue(t,true),z=h.A.queue(t,true),y=pending(h.B);
  h.A.cancel();h.B.quota(true);
  assert.equal(x(),'denied');assert.equal(y(),'full');
  h.A.quota(false);assert.equal(z(),'denied');assert.equal(y(),'denied');
  h.restart();assert.deepEqual(h.read(),base);assert.equal(h.writes(),0);
});
