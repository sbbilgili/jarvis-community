const test=require('node:test'),a=require('node:assert/strict');
const T=require('../web/transfer.js'),C=require('../web/collection.js'),crypto=require('node:crypto').webcrypto;
const pw='synthetic-270-example',d={task:'Kıyı',note:'A\nB',reminder:'İlk',at:3000};
function setup(){
 let now=1000,enabled=true;
 const m=new Map(),local={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const locks={request:async(k,opts,fn)=>(fn||opts)()};
 function open(profile='personal',mod=C){return mod.create({local,locks,crypto,fresh:()=>enabled,profile,clock:()=>now})}
 return {local,m,open,advance:t=>now=t,revoke:()=>enabled=false};
}
const save=(s,data=d)=>s.confirm(s.preview('save',data),true,pw);
async function seed(){
 const e=setup(),old=e.open('personal',T);await save(old);
 const s=e.open();a.deepEqual(await s.recall(pw),d);a.equal(s.state().old,true);
 return {...e,s,old,raw:e.m.get(s.key)};
}
test('C03 list legacy read-only and explicit approval',async()=>{
 const {s,m,raw}=await seed();a.throws(()=>s.preview('save',d));a.throws(()=>s.preview('forget'));
 const ticket=s.preview('migrate');await a.rejects(s.confirm(ticket,false,pw));
 await a.rejects(s.confirm(ticket,true,pw));a.equal(m.get(s.key),raw);
});
test('C03 list migration preserves fields and fired receipt',async()=>{
 const {s,old,advance,open}=await seed();advance(4000);a.equal(await old.due(),d.reminder);
 await s.confirm(s.preview('migrate'),true,pw);const next=open();
 a.deepEqual(await next.recall(pw),d);a.equal(next.state().old,false);a.equal(await next.due(),null);
});
test('C03 list interrupted migration preserves original bytes',async()=>{
 const {s,m,raw,old,local}=await seed();local.setItem=()=>{throw Error('quota')};
 await a.rejects(s.confirm(s.preview('migrate'),true,pw));a.equal(m.get(s.key),raw);a.deepEqual(await old.recall(pw),d);
});
test('C03 list wrong password cannot migrate',async()=>{
 const {s,m,raw}=await seed();await a.rejects(s.confirm(s.preview('migrate'),true,pw+'x'));a.equal(m.get(s.key),raw);
});
test('C03 list revocation while staging',async()=>{
 const e=setup(),s=e.open(),p=save(s);e.revoke();await a.rejects(p);a.equal(e.m.size,0);
});
test('C03 list unknown write never replayed',async()=>{
 const e=setup(),s=e.open(),put=e.local.setItem;let writes=0;
 e.local.setItem=(k,v)=>{writes++;put(k,v);throw Error('ack')};
 const t=s.preview('save',d);await a.rejects(s.confirm(t,true,pw));await a.rejects(s.confirm(t,true,pw));a.equal(writes,1);
 a.deepEqual(await e.open().recall(pw),d);
});
test('C03 list competing tabs cannot overwrite newer revision',async()=>{
 const e=setup(),s=e.open(),p=e.open();await save(s);await p.recall(pw);
 const t=p.preview('forget');s.select(-1);await save(s,{...d,task:'Other'});
 await a.rejects(p.confirm(t,true,pw));await p.recall(pw);a.equal(p.state().items.length,2);
});
test('C03 list matching times, two tabs, stable receipts after edit',async()=>{
 const e=setup(),s=e.open(),q=e.open();await save(s);s.select(-1);await save(s,{...d,reminder:'Second'});
 await q.recall(pw);e.advance(3000);
 a.deepEqual((await Promise.all([s.due(),q.due()])).filter(Boolean),['İlk\nSecond']);
 s.select(0);await save(s,{...d,note:'Changed'});a.equal(await s.due(),null);
 await q.recall(pw);a.equal(await q.due(),null);
});
test('C03 list selected deletion preserves sibling and profile isolation',async()=>{
 const e=setup(),s=e.open(),w=e.open('work');await save(s);await save(w,{...d,task:'Work'});
 s.select(-1);await save(s,{...d,task:'Other'});s.select(0);await s.confirm(s.preview('forget'),true,pw);
 a.equal((await s.recall(pw)).task,'Other');a.equal((await w.recall(pw)).task,'Work');
 e.m.set(w.key,e.m.get(s.key));await a.rejects(w.recall(pw));a.equal(w.state().items.length,0);
});
test('C03 list wrong save password preserves encrypted data',async()=>{
 const e=setup(),s=e.open();await save(s);const raw=e.m.get(s.key);s.select(-1);
 await a.rejects(s.confirm(s.preview('save',d),true,pw+'x'));a.equal(e.m.get(s.key),raw);a.ok(!raw.includes(d.task));
});
test('C03 list stale selection rejects earlier ticket',async()=>{
 const s=setup().open();await save(s);const t=s.preview('forget');s.select(-1);await a.rejects(s.confirm(t,true,pw));
});
test('C03 list multi-chunk unicode survives reopen',async()=>{
 const s=setup().open(),data={...d,note:'📍'.repeat(250)};
 for(let i=0;i<8;i++){s.select(-1);await save(s,{...data,task:String(i)})}
 await s.recall(pw);a.equal(s.state().items.length,8);a.ok(s.state().items.every(r=>r.note===data.note));
});
