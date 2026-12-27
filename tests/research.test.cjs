const test=require('node:test'),assert=require('node:assert/strict');
const {create,examples}=require('../web/research.js');
const [time,place,conflict]=examples;
test('Research requires identity, explicit approval and an unchanged live review',async()=>{
  const r=create();
  const first=r.preview(time),second=r.preview(place);
  for(const stale of [null,first,{...second}])assert.equal((await r.confirm(stale,true)).status,'stale');
  assert.equal((await r.confirm(second,'yes')).status,'denied');
  assert.equal((await r.confirm(second,true)).status,'stale');
  const third=r.preview(time);r.cancel();
  assert.equal((await r.confirm(third,true)).status,'stale');
  assert.equal(r.count(),0);
});
test('Only the exact query reaches the provider once. Never include implicit context',async()=>{
  const seen=[];
  const r=create({tasks:['local'],memory:'local',documents:['local'],history:['local'],respond(body){
    seen.push(body);return ['program','duyuru'];
  }});
  assert.equal(r.preview({query:time,history:[]}),null);
  const ticket=r.preview('  '+time+'  ');
  const [a,b]=await Promise.all([r.confirm(ticket,true),r.confirm(ticket,true)]);
  assert.equal(b.status,'stale');assert.equal(r.count(),1);
  assert.deepEqual(seen,[{query:ticket.query}]);assert.deepEqual(Reflect.ownKeys(seen[0]),['query']);
  assert.ok(Object.isFrozen(seen[0]));assert.equal(a.answer,'10.30');
  assert.deepEqual(a.sources.map(s=>s.line),[2,2]);
  for(const s of a.sources)assert.equal(s.text.split('\n')[s.line-1],s.quote);
});
test('Cancellation before dispatch prevents every call',async()=>{
  let calls=0;
  const r=create({respond(){calls++}});
  const pending=r.confirm(r.preview(time),true);r.cancel();
  assert.equal((await pending).status,'cancelled');
  assert.equal(calls,0);assert.equal(r.count(),0);
});
test('In-flight cancellation aborts and drops late data without retry or overwriting the next request',async()=>{
  let finish,signal;
  const r=create({respond({query},s){
    if(query===place)return ['program'];
    signal=s;return new Promise(resolve=>{finish=resolve});
  }});
  const pending=r.confirm(r.preview(time),true);
  await Promise.resolve();r.cancel();assert.ok(signal.aborted);
  assert.deepEqual(await pending,{status:'cancelled'});
  finish(['program']);await Promise.resolve();
  assert.equal(r.count(),1);
  const next=await r.confirm(r.preview(place),true);
  assert.equal(next.answer,'Mavi Salon');assert.equal(r.count(),2);
});
test('Expired approval, backwards clock and late responses fail closed',async()=>{
  let t=100;
  const r=create({now:()=>t,respond(){t+=3000;return ['program']}});
  for(const delta of [30000,-1]){
    const ticket=r.preview(time);t+=delta;
    assert.equal((await r.confirm(ticket,true)).status,'expired');
  }
  assert.equal(r.count(),0);
  assert.deepEqual(await r.confirm(r.preview(time),true),{status:'timeout'});
  assert.equal(r.count(),1);
});
test('Contradictions have two quotes, no single answer. Unknown queries have no source',async()=>{
  const r=create({respond:()=>['program','eski']});
  const reply=await r.confirm(r.preview(conflict),true);
  assert.equal(reply.status,'conflict');assert.equal(reply.answer,undefined);
  assert.deepEqual(reply.sources.map(s=>s.quote),['Başlangıç saati: 10.30','Başlangıç saati: 09.00']);
  assert.deepEqual(await r.confirm(r.preview('Başka konu'),true),{status:'missing'});
});
test('No arbitrary source, embedded action, error detail or provider retry',async()=>{
  for(const ids of [['program','program'],['https://example.invalid/'],['program',{action:'save'}],null]){
    const r=create({respond:()=>ids});
    assert.deepEqual(await r.confirm(r.preview(time),true),{status:'invalid'});
  }
  const r=create({respond(){throw Error('private')}});
  assert.deepEqual(await r.confirm(r.preview(time),true),{status:'error'});
  assert.equal(r.count(),1);
});
test('Unsafe text and invalid queries invalidate older permission',async()=>{
  const r=create();
  for(const q of ['',' ','\u202efoo','x\nfoo','x'.repeat(181),null]){
    const old=r.preview(time);
    assert.equal(r.preview(q),null);
    assert.equal((await r.confirm(old,true)).status,'stale');
  }
  assert.equal(r.count(),0);
});
test('Portable research page excludes network, local profile, execution and persistence APIs',async()=>{
  const html=await (await import('../checks/build-pilot.mjs')).buildResearch();
  assert.match(html,/connect-src 'none'/);assert.match(html,/form-action 'none'/);
  assert.doesNotMatch(html,/localStorage|sessionStorage|indexedDB|JarvisCommands|JarvisChat|FileReader|\.innerHTML|\beval\(|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon|<script src=/i);
});
