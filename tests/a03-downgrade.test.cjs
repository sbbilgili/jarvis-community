const test=require('node:test'),a=require('node:assert/strict'),crypto=require('node:crypto').webcrypto;
const V=require('../web/versions.js'),C=require('../web/collection.js'),R=require('../web/recovery.js');
const t=(n,f)=>test('A03 downgrade '+n,f),pw='test-personal-only',work='test-work-only',profile='personal',k=V.key(profile),w=V.key('work');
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
const alarm=(id,origin,at=1000,reminder='alert',fired=false)=>({id,origin,data:{at,reminder},fired});
const first=alarm('a'),copy=alarm('b','a');
for(const v of [270,271,272,273,274])t('rc.'+v+' unsafe pending pair',()=>a.throws(()=>V.checkAlarms(v,[first,copy]),/duplicate-alarm/));
t('partial delivery blocks replay either order',()=>{
 for(const pair of [[{...first,fired:true},copy],[copy,{...first,fired:true}]])a.throws(()=>V.checkAlarms(274,pair),/duplicate-alarm/);
});
t('already delivered pair',()=>V.checkAlarms(274,[first,copy].map(r=>({...r,fired:true}))));
t('independent identical alarms',()=>V.checkAlarms(274,[first,alarm('b')]));
t('rescheduled or renamed alerts',()=>V.checkAlarms(274,[first,alarm('b','a',2000),alarm('c','a',1000,'other')]));
t('unrelated notes without alarms',()=>V.checkAlarms(274,[alarm('a',null,null),alarm('b','a',null)]));
t('aware readers preserve pending copies',()=>{for(const v of [275,276])V.checkAlarms(v,[first,copy])});
let cached;
const inspect=e=>e.s.preview(profile,pw);
const restore=async e=>e.s.confirm(await inspect(e),true,[0],pw);
async function fixture(){
 if(!cached){
  const e=options(new Map()),p=e.open(),m=V.create({...e,latest:276});
  await save(p,sample('Survey','source',1000));await save(e.open('work'),sample('Work'),work);
  await m.commit(await m.preview(275,()=>1),true,()=>true);
  await save(p,sample('Survey','edit',1000));await restore(e);
  cached=new Map(e.map);
 }
 return options(new Map(cached));
}
const reopen=async e=>{const p=e.open();await p.recall(pw);return p};
const manager=e=>V.create({...e,latest:276});
const plan=(m,target)=>m.preview(target,r=>V.probe({crypto,JarvisCollection:C},target,r,r.profile===profile?pw:work));
t('blocked preview leaves both profiles and archive untouched',async()=>{
 const e=await fixture(),m=manager(e),old=new Map(e.map);
 await a.rejects(plan(m,274),/duplicate-alarm/);a.deepEqual(e.map,old);a.equal(e.calls(),0);
});
t('delivery then old reader succeeds without replay',async()=>{
 const e=await fixture(),p=await reopen(e);e.time(1000);a.equal(await p.due(),'alarm');
 const m=manager(e);await m.commit(await plan(m,274),true,()=>true);a.equal(await (await reopen(e)).due(),null);
});
t('rotated copy receipt across two edits and restart',async()=>{
 const e=await fixture(),p=await reopen(e);e.time(1000);await p.due();p.select(1);
 for(const at of [2000,3000]){
  await save(p,sample('Survey','later',at));const q=await reopen(e);
  a.equal((await inspect(e)).changes[0].type,'retained');await a.rejects(restore(e));e.time(at);
  a.equal(await q.due(),'alarm');a.equal(await q.due(),null);
 }
});
t('deletion and new preview require explicit choice',async()=>{
 const e=await fixture(),p=await reopen(e);p.select(1);await p.confirm(p.preview('forget'),true,pw);
 const before=new Map(e.map),r=await inspect(e);a.equal(r.changes[0].type,'conflict');
 await a.rejects(e.s.confirm(r,true,[],pw));a.deepEqual(e.map,before);
 await restore(e);await a.rejects(restore(e));a.equal((await reopen(e)).state().items.length,2);
});
t('reschedule undo restart switch and preservation',async()=>{
 const e=await fixture(),p=await reopen(e),src=options(new Map()).open();await save(src,sample('From file'));
 await p.confirm(await p.restore(await src.backup(pw,work),work),true,pw);
 p.select(1);await save(p,sample('Survey','later',2000));a.equal((await inspect(e)).changes[0].type,'retained');
 const m=manager(e);await m.commit(await plan(m,274),true,()=>true);
 const q=await reopen(e);await q.confirm(q.undo(),true,pw);
 const r=await reopen(e);a.deepEqual(r.state().items.map(v=>v.at),[1000,2000]);
 for(const at of [1000,2000]){e.time(at);a.equal(await r.due(),'alarm');a.equal(await r.due(),null)}
});
t('deletion survives undo and rollback',async()=>{
 const e=await fixture(),p=await reopen(e),src=options(new Map()).open();await save(src,sample('Imported'));
 await p.confirm(await p.restore(await src.backup(pw,work),work),true,pw);
 p.select(1);await p.confirm(p.preview('forget'),true,pw);
 const r=await inspect(e);a.equal(r.changes[0].type,'conflict');e.s.cancel();
 await p.confirm(p.undo(),true,pw);const m=manager(e);await m.commit(await plan(m,274),true,()=>true);
 a.deepEqual((await reopen(e)).state().items.map(v=>v.note),['edit']);
});
t('receipt mutation invalidates old release approval',async()=>{
 const e=await fixture(),m=manager(e),p=await reopen(e);e.time(1000);await p.due();
 const ticket=await plan(m,274);e.map.delete(k+'.seen');await a.rejects(m.commit(ticket,true,()=>true),/changed/);a.equal(m.active(),275);
});
