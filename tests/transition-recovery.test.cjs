const test=require('node:test'),a=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const V=require('../web/versions.js'),C=require('../web/collection.js'),R=require('../web/recovery.js');
const t=(n,f)=>test('A03 recovery '+n,f),pw='test-personal-only',work='test-work-only',profile='personal',k=V.key(profile),w=V.key('work');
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
async function seed(){
 if(!source){
  const e=options(new Map()),p=e.open(),q=e.open('work');
  await save(p,sample('Local','Old'));p.select(-1);await save(p,sample('Gone','abc',1000));await save(q,sample('Work'),work);
  e.time(1000);await p.due();
  const manager=V.create({...e,latest:274});
  await manager.commit(await manager.preview(273,r=>r.profile===profile?2:1),true,()=>true);
  source=new Map(e.map);
 }
 return options(new Map(source));
}
const preview=s=>s.preview(profile,pw);
const confirm=(s,r,sel)=>s.confirm(r,true,sel,pw);
async function changed(){
 const e=await seed(),p=e.open();await p.recall(pw);
 await save(p,sample('Local','Edited'));p.select(1);await p.confirm(p.preview('forget'),true,pw);
 p.select(-1);await save(p,sample('Later'));return e;
}
t('metadata never includes protected content',async()=>{
 const e=await seed(),m=R.metadata(e.map.get(V.slot));a.equal(m.from,274);a.equal(m.to,273);a.ok(!JSON.stringify(m).includes('Old'));
 a.deepEqual(m.profiles.map(r=>r.kind),['list','list']);
});
t('read-only preview and no implicit duplicates',async()=>{
 const {s,calls}=await seed(),r=await preview(s);a.deepEqual(r.changes.map(c=>c.type),['same','same']);
 await a.rejects(confirm(s,r,[0]));a.equal(calls(),0);
});
t('wrong password or profile',async()=>{
 const {s,calls}=await seed();await a.rejects(s.preview(profile,work));await a.rejects(s.preview('work',pw));await a.rejects(s.preview('admin',pw));a.equal(calls(),0);
});
t('only selected conflict copied, additions and deletions retained',async()=>{
 const e=await changed(),r=await preview(e.s),other=e.map.get(w);
 a.deepEqual(r.changes.map(c=>c.type),['conflict','missing']);await confirm(e.s,r,[0]);
 const p=e.open();await p.recall(pw);a.deepEqual(p.state().items,[sample('Local','Edited'),sample('Later'),sample('Local','Old')]);
 a.equal(e.map.get(w),other);a.equal((await preview(e.s)).changes[0].type,'same');
});
t('explicitly recovered deletion keeps fired receipt',async()=>{
 const e=await changed();await confirm(e.s,await preview(e.s),[1]);const p=e.open();await p.recall(pw);e.time(2000);
 a.equal(p.state().items[2].task,'Gone');a.equal(await p.due(),null);
});
t('empty destination requires selection and expiry',async()=>{
 const e=await seed();e.map.delete(k);const r=await preview(e.s);e.time(60000);await a.rejects(confirm(e.s,r,[0]));a.ok(!e.map.has(k));
});
t('erase only one archive profile without touching selector or live data',async()=>{
 const e=await seed(),j=JSON.parse(e.map.get(V.slot)),p=e.map.get(k),q=e.map.get(w);
 await confirm(e.s,await e.s.preview(profile,pw,'erase'),[]);
 const after=JSON.parse(e.map.get(V.slot));a.deepEqual(after.backup[1],j.backup[1]);a.equal(after.backup[0].raw,null);a.equal(after.backup[0].seen,null);a.equal(after.active,j.active);
 a.equal(e.map.get(k),p);a.equal(e.map.get(w),q);await a.rejects(preview(e.s));a.equal((await e.s.preview('work',work)).changes[0].data.task,'Work');
});
t('denied erase, stale approval and wrong ticket',async()=>{
 const {s,calls}=await seed(),r=await s.preview(profile,pw,'erase');await a.rejects(s.confirm(r,false,[]));await a.rejects(confirm(s,r,[]));
 const u=await s.preview(profile,pw,'erase');await a.rejects(confirm(s,{...u},[]));a.equal(calls(),0);
});
t('cancel and revocation prevent writes',async()=>{
 const e=await seed();e.map.delete(k);const r=await preview(e.s);e.s.cancel();await a.rejects(confirm(e.s,r,[1]));
 const run=confirm(e.s,await preview(e.s),[0]);e.revoke();await a.rejects(run);a.equal(e.calls(),0);
});
t('broken ciphertext or swapped scope denied',async()=>{
 const {s,map}=await seed(),j=JSON.parse(map.get(V.slot));j.backup[0].raw=j.backup[1].raw;map.set(V.slot,JSON.stringify(j));
 await a.rejects(preview(s));j.backup[0].raw='m2.v1.short';map.set(V.slot,JSON.stringify(j));await a.rejects(s.preview(profile,pw,'erase'));
 j.backup.reverse();a.throws(()=>R.metadata(JSON.stringify(j)));
});
t('quota preserves previous bytes',async()=>{
 const e=await seed();e.map.delete(k);const old=new Map(e.map);e.local.setItem=()=>{throw Error('quota')};
 await a.rejects(confirm(e.s,await preview(e.s),[0]));a.deepEqual(e.map,old);
});
t('lost acknowledgement does not repeat erase',async()=>{
 const e=await seed(),put=e.local.setItem;e.local.setItem=(...args)=>{put(...args);throw Error('ack')};
 const t=await e.s.preview(profile,pw,'erase');await confirm(e.s,t,[]);await a.rejects(confirm(e.s,t,[]));a.equal(e.calls(),1);
});
t('two simultaneous erase tickets only one write',async()=>{
 const e=await seed(),q=e.service(),t=await e.s.preview(profile,pw,'erase'),u=await q.preview(profile,pw,'erase');
 const out=await Promise.allSettled([confirm(e.s,t,[]),confirm(q,u,[])]);a.equal(out.filter(v=>v.status==='fulfilled').length,1);a.equal(e.calls(),1);
});
t('live receipt invalidates stale approval',async()=>{
 const e=await seed(),r=await e.s.preview(profile,pw,'erase');e.map.delete(k+'.seen');await a.rejects(confirm(e.s,r,[]));a.equal(e.calls(),0);
});
t('replaced journal invalidates pending restore',async()=>{
 const e=await seed();e.map.delete(k);const r=await preview(e.s);e.map.delete(V.slot);await a.rejects(confirm(e.s,r,[0]));a.equal(e.calls(),0);
});
t('live checkpoint remains usable after selective recovery',async()=>{
 const e=await seed();e.map.delete(k);const p=e.open();await save(p,sample('Keep'));
 const src=options(new Map()).open();await save(src,sample('From file'));
 await p.confirm(await p.restore(await src.backup(pw,work),work),true,pw);
 await confirm(e.s,await preview(e.s),[0]);const q=e.open();await q.recall(pw);a.ok(q.state().canUndo);
 await q.confirm(q.undo(),true,pw);a.deepEqual(q.state().items.map(r=>r.task),['Keep','Local']);
});
t('full recovery restores archived undo into empty profile',async()=>{
 const e=await seed(),s=e.open(),src=options(new Map()).open();await s.recall(pw);await save(src,sample('Third'));
 await s.confirm(await s.restore(await src.backup(pw,work),work),true,pw);
 const manager=V.create({...e,latest:274});await manager.commit(await manager.preview(274,()=>1),true,()=>true);
 e.map.delete(k);e.map.delete(k+'.seen');await confirm(e.s,await preview(e.s),[0,1,2]);
 const p=e.open();await p.recall(pw);a.ok(p.state().canUndo);await p.confirm(p.undo(),true,pw);a.equal(p.state().items.length,2);
});
t('incompatible old release cannot silently flatten undo or alerts',async()=>{
 const e=await seed(),j=JSON.parse(e.map.get(V.slot));j.active=270;e.map.set(V.slot,JSON.stringify(j));e.map.delete(k);
 await a.rejects(confirm(e.s,await preview(e.s),[1]),/incompatible/);a.ok(!e.map.has(k));
});
