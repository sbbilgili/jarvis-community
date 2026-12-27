'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const create=()=>require('../web/wake-request.js');
function setup(language='tr',respond,profile='A'){
  const calls=[];
  let time=10;
  const session=create()({language,profile,now:()=>time,respond:(body,signal)=>{
    calls.push(body);
    return respond?respond(signal):'ok';
  }});
  const wake=()=>session.begin()({text:'Jarvis',final:true});
  const prepare=()=>{wake();return session.preview('  Test  ')};
  return {session,calls,wake,prepare,tick:ms=>time+=ms};
}
for(const lang of ['tr','en']){
  test('Idle, partial, rejected and final wake alone stay local '+lang,async()=>{
    const {session:s,calls,wake,tick}=setup(lang);
    tick(600000);
    a.equal(s.preview('Test'),null);
    const input=s.begin();
    input({text:'Jarvis',final:false});
    a.equal(s.preview('Test'),null);
    input({text:'Jarvis send',final:true});
    a.equal(s.preview('Test'),null);
    wake();
    a.ok(s.preview('approved'));
    await new Promise(resolve=>setImmediate(resolve));
    a.equal(calls.length,0);
  });
  test('One explicit approval sends only the reviewed question '+lang,async()=>{
    const {session:s,calls,prepare}=setup(lang);
    const ticket=prepare();
    a.equal(ticket.question,'Test');
    a.ok(Object.isFrozen(ticket));
    const results=await Promise.all([s.confirm(ticket,true),s.confirm(ticket,true)]);
    a.deepEqual(results.map(r=>r.status),['ok','blocked']);
    a.deepEqual(calls,[{question:'Test',language:lang}]);
    a.equal(s.preview('again'),null);
  });
}
test('Rejection, missing consent, voice text and copied tickets cannot approve',async()=>{
  for(const value of [false,undefined,'true','approved',1,{approved:true}]){
    const {session:s,prepare,calls}=setup(),ticket=prepare();
    await s.confirm(ticket,value);
    await s.confirm(ticket,true);
    a.equal(calls.length,0);
  }
  const {session:s,prepare,calls}=setup(),ticket=prepare();
  await s.confirm({...ticket},true);
  a.equal(calls.length,0);
});
test('Editing the request invalidates the first ticket even after reverting',async()=>{
  const {session:s,prepare,calls}=setup(),first=prepare();
  s.preview('changed');
  const last=s.preview('Test');
  await s.confirm(first,true);
  a.equal(calls.length,0);
  await s.confirm(last,true);
  a.equal(calls.length,1);
});
test('A blocked edit never leaves an old ticket usable',async()=>{
  for(const raw of ['',null,'x'.repeat(1001)]){
    const {session:s,prepare,calls}=setup(),ticket=prepare();
    a.equal(s.preview(raw),null);
    await s.confirm(ticket,true);
    a.equal(calls.length,0);
  }
});
test('Another profile or session cannot consume this preview',async()=>{
  const origin=setup(),ticket=origin.prepare();
  for(const profile of ['A','B']){
    const {session:s,calls,prepare}=setup('tr',null,profile);
    prepare();await s.confirm(ticket,true);a.equal(calls.length,0);
  }
});
test('Deadline starts at wake, editing never extends it and clock faults block',async()=>{
  for(const delta of [1,-30000,NaN]){
    const {session:s,calls,tick,wake}=setup();
    wake();tick(29999);const ticket=s.preview('Test');a.ok(ticket);
    tick(delta);await s.confirm(ticket,true);a.equal(calls.length,0);
  }
});
test('Cancel and fresh wake suppress late recognition and previous approval',async()=>{
  const {session:s,calls,prepare}=setup();
  const receive=s.begin();s.cancel();receive({text:'Jarvis',final:true});
  a.equal(s.preview('Test'),null);
  const ticket=prepare();s.begin();await s.confirm(ticket,true);
  a.equal(calls.length,0);
});
test('Cancel aborts a pending reply and late text stays hidden',async()=>{
  let done,signal;
  const {session:s,calls,prepare}=setup('tr',sig=>{signal=sig;return new Promise(r=>done=r)});
  const result=s.confirm(prepare(),true);s.cancel();a.ok(signal.aborted);done('late');
  a.deepEqual(await result,{status:'stale'});a.equal(calls.length,1);
});
test('Provider failure never retries or restores approval',async()=>{
  const {session:s,calls,prepare}=setup('en',()=>{throw Error('fake')});
  const ticket=prepare();
  a.deepEqual(await s.confirm(ticket,true),{status:'error'});
  await s.confirm(ticket,true);a.equal(calls.length,1);
});

for(const lang of ['tr','en']){
  test('Wake request: off revokes review and cannot rearm from repeated finals '+lang,async()=>{
    const {session,calls,prepare}=setup(lang);
    const old=prepare();
    session.setEnabled(false);
    a.equal((await session.confirm(old,true)).status,'blocked');
    const blocked=session.begin();
    blocked({text:'Jarvis',final:true});
    a.equal(session.preview('Test'),null);
    session.setEnabled(true);
    const send=session.begin();
    blocked({text:'Jarvis',final:true});
    a.equal(session.preview('Test'),null);
    for(const text of ['Jarvis Jarvis',lang==='tr'?'Jarvis dedi':'I said Jarvis','Jarvis, delete']){
      const attempt=session.begin();
      attempt({text,final:true});attempt({text:'Jarvis',final:true});
      a.equal(session.preview('Test'),null);
    }
    const current=session.begin();
    send({text:'Jarvis',final:true});
    a.equal(session.preview('Test'),null);
    current({text:'Jarvis',final:true});
    const review=session.preview('Test');
    a.ok(review);a.equal(calls.length,0);
    a.equal((await session.confirm(review,true)).status,'ok');
    current({text:'Jarvis',final:true});
    a.equal(session.preview('Test'),null);
    a.equal(calls.length,1);
  });
  test('Wake request: switch off aborts the pending reply and ignores late completion '+lang,async()=>{
    let release,signal;
    const {session,prepare,calls}=setup(lang,s=>{signal=s;return new Promise(r=>release=r)});
    const answer=session.confirm(prepare(),true);
    session.setEnabled(false);
    a.ok(signal.aborted);
    session.setEnabled(true);
    const next=prepare();
    release('late');
    a.equal((await answer).status,'stale');
    a.equal((await session.confirm(next,false)).status,'blocked');
    a.equal(calls.length,1);
  });
}
