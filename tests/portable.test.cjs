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
const secret='archive-only-271',target='target-only-271';
const check=(name,fn)=>test('C03 portable '+name,fn);
let cache;
async function fixture(){
 if(!cache){
  const e=setup(),s=e.open();await save(s);
  cache={file:await s.backup(pw,secret),raw:e.m.get(s.key)};
 }
 return cache;
}
async function restored(){
 const e=setup(),s=e.open(),{file}=await fixture();
 const merge=async()=>s.confirm(await s.restore(file,secret),true,pw);
 await merge();return {...e,s,file,merge};
}
check('portable ciphertext only, fresh export and wrong local password',async()=>{
 const {file,raw}=await fixture(),e=setup(),s=e.open();e.m.set(s.key,raw);await s.recall(pw);
 a.ok(file.startsWith('jc1.v1.'));for(const v of [pw,secret,d.task,d.reminder])a.ok(!file.includes(v));
 a.notEqual(file,await s.backup(pw,secret));await a.rejects(s.backup(target,secret));a.equal(e.m.get(s.key),raw);
});
check('restore on empty destination with a different password',async()=>{
 const e=setup(),s=e.open(),{file}=await fixture(),r=await s.restore(file,secret);
 a.equal(r.changes[0].type,'add');a.equal(e.m.size,0);
 await s.confirm(r,true,target);await a.rejects(e.open().recall(pw));a.deepEqual(await e.open().recall(target),d);
});
check('reject wrong backup password',async()=>{const e=setup();await a.rejects(e.open().restore((await fixture()).file,pw));a.equal(e.m.size,0)});
check('profile isolation',async()=>{const e=setup();await a.rejects(e.open('work').restore((await fixture()).file,secret));a.equal(e.m.size,0)});
check('tampered truncated oversized and local payload denied',async()=>{
 const {file,raw}=await fixture(),e=setup(),s=e.open();
 for(const v of [file.slice(0,40)+(file[40]==='A'?'B':'A')+file.slice(41),file.slice(0,-3),'jc1.v1.'+'a'.repeat(128000),'jc1.'+raw.slice(3),'',null])await a.rejects(s.restore(v,secret));
 a.equal(e.m.size,0);
});
check('approval, cancellation and single-use ticket',async()=>{
 const e=setup(),s=e.open(),{file}=await fixture(),t=await s.restore(file,secret);
 await a.rejects(s.confirm({...t},true,pw));await a.rejects(s.confirm(t,false,pw));await a.rejects(s.confirm(t,true,pw));
 const u=await s.restore(file,secret);s.cancel();await a.rejects(s.confirm(u,true,pw));a.equal(e.m.size,0);
});
check('permission revoked during save',async()=>{
 const e=setup(),s=e.open(),r=await s.restore((await fixture()).file,secret);
 const run=s.confirm(r,true,pw);e.revoke();await a.rejects(run);a.equal(e.m.size,0);
});
check('same id divergent notes preserve both and repeat is a no-op',async()=>{
 const {s,m,file,merge,open}=await restored();await save(s,{...d,note:'Local'});
 const t=await s.restore(file,secret);a.equal(t.changes[0].type,'conflict');a.equal(t.changes[0].local.note,'Local');
 await s.confirm(t,true,pw);const raw=m.get(s.key);await merge();a.equal(m.get(s.key),raw);
 const q=open();await q.recall(pw);a.deepEqual(q.state().items.map(r=>r.note),['Local',d.note]);
});
check('divergent reminder preserves both schedules',async()=>{
 const {s,file,advance}=await restored();await save(s,{...d,at:5000});
 const t=await s.restore(file,secret);a.equal(t.changes[0].type,'conflict');await s.confirm(t,true,pw);
 advance(3000);a.equal(await s.due(),d.reminder);advance(5000);a.equal(await s.due(),d.reminder);a.equal(await s.due(),null);
});
check('previously shown alarm and still pending alarm round trip',async()=>{
 const {s,advance}=await restored();s.select(-1);await save(s,{...d,at:4000,reminder:'Two'});
 advance(3000);a.equal(await s.due(),d.reminder);const file=await s.backup(pw,secret);
 const e=setup(),q=e.open();await q.confirm(await q.restore(file,secret),true,target);e.advance(4000);
 a.equal(await q.due(),'Two');await q.recall(target);a.equal(await q.due(),null);
});
check('stale preview when receipt changes',async()=>{
 const {s,file,advance}=await restored();const t=await s.restore(file,secret);advance(3000);await s.due();await a.rejects(s.confirm(t,true,pw));
});
check('two tabs competing import only one winner',async()=>{
 const e=setup(),s=e.open(),q=e.open(),{file}=await fixture();
 const t=await s.restore(file,secret),u=await q.restore(file,secret);
 const results=await Promise.allSettled([s.confirm(t,true,pw),q.confirm(u,true,pw)]);
 a.equal(results.filter(x=>x.status==='fulfilled').length,1);a.deepEqual(await e.open().recall(pw),d);
});
check('quota leaves old encrypted bytes unchanged',async()=>{
 const {s,m,local,file}=await restored();await save(s,{...d,note:'Local'});
 const raw=m.get(s.key);local.setItem=()=>{throw Error('quota')};await a.rejects(s.confirm(await s.restore(file,secret),true,pw));
 a.equal(m.get(s.key),raw);
});
check('acknowledgement loss never retries',async()=>{
 const e=setup(),s=e.open(),r=await s.restore((await fixture()).file,secret),put=e.local.setItem;let n=0;
 e.local.setItem=(k,v)=>{n++;put(k,v);throw Error('ack')};
 await a.rejects(s.confirm(r,true,pw));await a.rejects(s.confirm(r,true,pw));a.equal(n,1);a.deepEqual(await e.open().recall(pw),d);
});
check('wrong destination password cannot overwrite',async()=>{
 const {s,m,file}=await restored();await save(s,{...d,note:'Local'});const raw=m.get(s.key);
 await a.rejects(s.confirm(await s.restore(file,secret),true,target));a.equal(m.get(s.key),raw);
});
check('same title independent records preserved',async()=>{
 const e=setup(),s=e.open();await save(s,{...d,note:'Independent'});const {file}=await fixture();
 const t=await s.restore(file,secret);a.equal(t.changes[0].type,'conflict');await s.confirm(t,true,pw);a.equal(s.state().items.length,2);
});
