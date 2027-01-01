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
const check=(name,fn)=>test('A03 undo '+name,fn);
const base={task:'Local',note:'Before',reminder:'',at:null};
let file,merged,empty;
async function archive(){
 if(!file){const s=setup().open();await save(s);file=await s.backup(pw,secret)}
 return file;
}
async function load(blank=false){
 const e=setup(),s=e.open();
 const raw=blank?empty:merged;
 if(raw){e.m.set(s.key,raw);await s.recall(pw)}
 else{
  if(!blank)await save(s,base);
  await s.confirm(await s.restore(await archive(),secret),true,pw);
  if(blank)empty=e.m.get(s.key);else merged=e.m.get(s.key);
 }
 return {...e,s};
}
const undo=s=>s.confirm(s.undo(),true,pw);
check('encrypted preimage survives reload and consumes once',async()=>{
 const {s,m,open}=await load(),raw=m.get(s.key);
 a.ok(raw.startsWith('m3.'));for(const v of [base.note,d.task,pw])a.ok(!raw.includes(v));
 const q=open();await q.recall(pw);a.ok(q.state().canUndo);a.deepEqual(q.undo().changes.map(x=>x.type),['keep','remove']);
 await undo(q);a.deepEqual(await open().recall(pw),base);a.throws(()=>q.undo());
});
check('empty destination still requires correct password',async()=>{
 const {s,m}=await load(true),raw=m.get(s.key);
 await a.rejects(s.confirm(s.undo(),true,target));a.equal(m.get(s.key),raw);
 await undo(s);a.equal(m.size,0);a.equal(s.state().canUndo,false);
});
check('later addition and local edit survive undo',async()=>{
 const {s,open}=await load();s.select(0);await save(s,{...base,note:'Edited'});
 s.select(-1);await save(s,{...base,note:'Added'});
 const q=open();await q.recall(pw);await undo(q);
 a.deepEqual(q.state().items.map(x=>x.note),['Edited','Added']);
});
check('edited imported note stays after reopen',async()=>{
 const {s,open}=await load();s.select(1);await save(s,{...d,note:'New'});
 const q=open();await q.recall(pw);await undo(q);a.equal(q.state().items[1].note,'New');
});
check('rescheduled import stays and fires once',async()=>{
 const {s,advance}=await load(true);await save(s,{...d,at:5000});await undo(s);
 advance(4000);a.equal(await s.due(),null);advance(5000);a.equal(await s.due(),d.reminder);a.equal(await s.due(),null);
});
check('intentional deletion is never resurrected',async()=>{
 const {s,m}=await load();s.select(0);await s.confirm(s.preview('forget'),true,pw);await undo(s);a.equal(m.size,0);
});
check('no-op restore keeps undo and exported copy omits history',async()=>{
 const {s,m}=await load(),before=m.get(s.key);await s.confirm(await s.restore(file,secret),true,pw);a.equal(m.get(s.key),before);
 const f=await s.backup(pw,secret),q=setup().open();await q.confirm(await q.restore(f,secret),true,target);
 a.deepEqual(q.undo().changes.map(c=>c.type),['remove','remove']);a.ok(s.state().canUndo);
});
check('latest changed merge replaces previous point only',async()=>{
 const {s}=await load();const q=setup().open();await save(q,{...base,task:'Third'});
 const f=await q.backup(pw,secret);await s.confirm(await s.restore(f,secret),true,pw);
 await undo(s);a.deepEqual(s.state().items,[base,d]);a.throws(()=>s.undo());
});
check('approval, cancellation and revocation',async()=>{
 const {s,m,revoke}=await load(),raw=m.get(s.key),t=s.undo();
 await a.rejects(s.confirm({...t},true,pw));await a.rejects(s.confirm(t,false,pw));
 const u=s.undo();s.cancel();await a.rejects(s.confirm(u,true,pw));
 const run=undo(s);revoke();await a.rejects(run);a.equal(m.get(s.key),raw);
});
check('profile mismatch and checkpoint tamper fail closed',async()=>{
 const {s,m,open}=await load(),w=open('work'),raw=m.get(s.key);m.set(w.key,raw);await a.rejects(w.recall(pw));
 m.set(s.key,raw.slice(0,15)+(raw[15]==='A'?'B':'A')+raw.slice(16));await a.rejects(open().recall(pw));a.throws(()=>s.undo());
});
check('quota leaves undo point available',async()=>{
 const {s,m,open,local}=await load(),raw=m.get(s.key);local.setItem=()=>{throw Error('quota')};
 await a.rejects(undo(s));a.equal(m.get(s.key),raw);const q=open();await q.recall(pw);a.ok(q.state().canUndo);
});
check('ack loss never automatically retries',async()=>{
 const {s,open,local}=await load(),put=local.setItem,t=s.undo();let count=0;
 local.setItem=(k,v)=>{count++;put(k,v);throw Error('ack')};
 await a.rejects(s.confirm(t,true,pw));await a.rejects(s.confirm(t,true,pw));a.equal(count,1);a.deepEqual(await open().recall(pw),base);
});
check('stale tab cannot discard newer edit',async()=>{
 const {s,open}=await load(),q=open(),t=s.undo();await q.recall(pw);q.select(1);await save(q,{...d,note:'Late'});
 await a.rejects(s.confirm(t,true,pw));a.equal(q.state().items[1].note,'Late');
});
check('receipt invalidates stale approval',async()=>{
 const {s,advance}=await load();const t=s.undo();advance(3000);await s.due();await a.rejects(s.confirm(t,true,pw));a.ok(s.state().canUndo);
});
check('receipt-only merge restores prior pending reminder',async()=>{
 const e=setup(),s=e.open();await save(s);const raw=e.m.get(s.key);e.advance(3000);await s.due();const f=await s.backup(pw,secret);
 const b=setup(),q=b.open();b.m.set(q.key,raw);await q.recall(pw);
 await q.confirm(await q.restore(f,secret),true,pw);a.equal(q.undo().changes[0].type,'pending');
 await undo(q);b.advance(3000);a.equal(await q.due(),d.reminder);a.equal(await q.due(),null);
});
check('locally delivered retained reminder never replays',async()=>{
 const {s,advance,open}=await load();s.select(0);await save(s,{...d,reminder:'Later',at:4000});advance(4000);
 a.ok((await s.due()).includes('Later'));await undo(s);const q=open();await q.recall(pw);a.equal(await q.due(),null);
});
