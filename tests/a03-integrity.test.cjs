const test=require('node:test'),a=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const V=require('../web/versions.js'),C=require('../web/collection.js'),R=require('../web/recovery.js');
const t=(n,f)=>test('A03 integrity '+n,f),pw='test-personal-only',work='test-work-only',profile='personal',k=V.key(profile),w=V.key('work');
const sample=(task,note='',at=null)=>({task,note,at,reminder:at?'alarm':''});
const save=(s,data,pass=pw)=>s.confirm(s.preview('save',data),true,pass);
const options=(map)=>{
 let n=0,time=0,active=true;
 const local={getItem:key=>map.get(key)??null,setItem:(key,v)=>{n++;map.set(key,v)},removeItem:key=>map.delete(key)};
 const locks={request:async(k,fn)=>fn()};
 const opts={local,crypto,locks,clock:()=>time,fresh:()=>active};
 const open=(p=profile)=>C.create({...opts,profile:p});
 const service=()=>R.create(opts);
 return {local,locks,map,open,service,s:service(),calls:()=>n,time:x=>time=x,revoke:()=>active=false};
};
let source;
async function archive(e,target=275){
 const m=V.create({...e,latest:275});
 if(m.active()===target)await m.commit(await m.preview(274,()=>1),true,()=>true);
 await m.commit(await m.preview(target,()=>1),true,()=>true);
}
async function seed(){
 if(!source){
  const e=options(new Map());
  await save(e.open(),sample('Task','before',1000));
  await save(e.open('work'),sample('Work'),work);
  await archive(e);source=new Map(e.map);
 }
 return options(new Map(source));
}
function alter(e,change){
 const j=JSON.parse(e.map.get(V.slot));change(j,j.backup[0]);e.map.set(V.slot,JSON.stringify(j));
}
async function broken(){
 const e=await seed();alter(e,(_,r)=>r.raw='m2.v1.bad');return e;
}
const clean=(e,pass=pw)=>e.s.preview(profile,pass,'clean');
const commit=(e,r)=>e.s.confirm(r,true,[],pw);
t('checksum and profile isolation',async()=>{
 const e=await seed(),j=JSON.parse(e.map.get(V.slot));a.equal(j.integrity[0],await V.fingerprint(j.backup[0]));
 a.notEqual(j.integrity[0],j.integrity[1]);a.equal(e.calls(),0);
});
t('healthy ciphertext never accepts cleanup',async()=>{
 const e=await seed();await a.rejects(clean(e),/unconfirmed/);await a.rejects(e.s.preview(profile,work));a.equal(e.calls(),0);
});
t('changed but plausible ciphertext is quarantined',async()=>{
 const e=await seed();alter(e,(_,r)=>r.raw=r.raw.slice(0,18)+(r.raw[18]==='A'?'B':'A')+r.raw.slice(19));
 await a.rejects(e.s.preview(profile,pw),/damaged/);a.equal((await clean(e)).reason,'checksum');a.equal(e.calls(),0);
});
t('receipt changed outside the backup',async()=>{
 const e=await seed();alter(e,(_,r)=>r.seen='["other"]');a.equal((await clean(e)).reason,'checksum');
});
t('legacy backup format damage with verified destination',async()=>{
 const e=await broken();alter(e,j=>delete j.integrity);
 a.equal((await clean(e)).reason,'format');a.equal(e.calls(),0);
});
t('legacy unlock failure cannot authorize deletion',async()=>{
 const e=await seed();alter(e,j=>delete j.integrity);await a.rejects(e.s.preview(profile,work));await a.rejects(clean(e));a.equal(e.calls(),0);
});
t('current profile password required',async()=>{
 const e=await broken();await a.rejects(clean(e,work));e.map.delete(k);await a.rejects(clean(e));a.equal(e.calls(),0);
});
t('cleanup is scoped and leaves other encrypted profile readable',async()=>{
 const e=await broken(),old=new Map(e.map),r=await clean(e);a.equal(r.changes.length,0);
 await commit(e,r);const j=JSON.parse(e.map.get(V.slot));a.equal(j.backup[0].raw,null);a.equal(j.backup[0].seen,null);
 a.deepEqual(j.backup[1],JSON.parse(old.get(V.slot)).backup[1]);a.equal(j.active,275);
 for(const key of [k,w,k+'.seen',w+'.seen'])a.equal(e.map.get(key),old.get(key));
 a.equal((await e.s.preview('work',work)).changes[0].type,'same');a.equal(e.calls(),1);
});
t('cancellation and expiry preserve damaged evidence',async()=>{
 const e=await broken(),r=await clean(e);e.s.cancel();await a.rejects(commit(e,r));
 const r2=await clean(e);e.time(60000);await a.rejects(commit(e,r2));a.equal(e.calls(),0);
});
t('cleanup quota does not partially clear',async()=>{
 const e=await broken(),r=await clean(e),old=new Map(e.map);e.local.setItem=()=>{throw Error('quota')};
 await a.rejects(commit(e,r),/quota/);a.deepEqual(e.map,old);
});
t('two cleanup tabs one atomic mutation',async()=>{
 const e=await broken(),q=e.service(),r=await clean(e),u=await q.preview(profile,pw,'clean');
 const out=await Promise.allSettled([commit(e,r),q.confirm(u,true,[],pw)]);
 a.equal(out.filter(v=>v.status==='fulfilled').length,1);a.equal(e.calls(),1);
});
t('untrusted profile order blocks cleanup',async()=>{
 const e=await broken();alter(e,j=>j.backup.reverse());await a.rejects(clean(e));a.equal(e.calls(),0);
});
t('live change prevents stale cleanup',async()=>{
 const e=await broken(),r=await clean(e);e.map.set(k+'.seen','[]');await a.rejects(commit(e,r));a.equal(e.calls(),0);
});
async function conflict(){
 const e=await seed(),p=e.open();await p.recall(pw);await save(p,sample('Task','edited',1000));return e;
}
const recover=async e=>e.s.confirm(await e.s.preview(profile,pw),true,[0],pw);
t('second restore and subsequent edit do not multiply conflict copies',async()=>{
 const e=await conflict();await recover(e);const before=e.calls();await a.rejects(recover(e));a.equal(e.calls(),before);
 const p=e.open();await p.recall(pw);p.select(1);await save(p,sample('Task','later',1000));
 a.equal((await e.s.preview(profile,pw)).changes[0].type,'retained');await a.rejects(recover(e));
 const q=e.open();await q.recall(pw);a.deepEqual(q.state().items.map(x=>x.note),['edited','later']);
});
t('one alert per lineage and independent same-time alarm with undo',async()=>{
 const e=await conflict(),p=e.open(),src=options(new Map()).open();await p.recall(pw);
 await save(src,sample('Independent','',1000));
 await p.confirm(await p.restore(await src.backup(pw,work),work),true,pw);
 await recover(e);await a.rejects(recover(e));const q=e.open();await q.recall(pw);
 a.equal(q.state().items.length,3);a.ok(q.state().canUndo);e.time(1000);
 a.equal(await q.due(),'alarm\nalarm');a.equal(await q.due(),null);
 await q.confirm(q.undo(),true,pw);a.deepEqual(q.state().items.map(x=>x.note),['edited','before']);
 const z=e.open();await z.recall(pw);a.equal(await z.due(),null);
});
t('changed archive while staging causes no live write',async()=>{
 const e=await conflict(),r=await e.s.preview(profile,pw),before=e.calls();
 const pending=e.s.confirm(r,true,[0],pw);alter(e,(_,r)=>r.raw='bad');await a.rejects(pending);a.equal(e.calls(),before);
});
