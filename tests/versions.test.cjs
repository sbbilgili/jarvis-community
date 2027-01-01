const V=require('../web/versions.js'),a=require('node:assert/strict'),test=require('node:test');
const check=(name,fn)=>test('A03 version '+name,fn);
const k=V.key('personal'),w=V.key('work'),yes=()=>true,read=r=>r.raw?1:0;
function setup(){
 const map=new Map([[k,'m3.example'],[k+'.seen','["example"]'],[w,'m2.v1.test']]);
 let now=0,enabled=true,writes=0;
 const local={getItem:key=>map.get(key)??null,setItem(key,v){writes++;map.set(key,v)}};
 const locks={request:async(name,fn)=>fn()};
 const open=()=>V.create({local,locks,fresh:()=>enabled,clock:()=>now});
 return {map,local,locks,open,s:open(),time:v=>now=v,disable:()=>enabled=false,count:()=>writes};
}
check('format matrix',()=>{
 for(const [kind,min] of [['single',269],['list',270],['undo',272],['empty',269]])
  for(const n of [269,270,271,272,273])a.equal(V.supports(n,kind),n>=min);
 a.throws(()=>V.format('v9.bad'));a.throws(()=>V.format('m3.'+'x'.repeat(256010)));
});
check('separate preview and explicit approval',async()=>{
 const {s,count}=setup(),t=await s.preview(272,read);a.equal(count(),0);a.equal(t.items[0].kind,'undo');
 a.ok(!JSON.stringify(t).includes('example'));await a.rejects(s.commit(t,1,yes));await a.rejects(s.commit(t,true,yes));a.equal(count(),0);
});
check('unchanged encrypted profiles and receipts round trip',async()=>{
 const {s,map,count}=setup(),source=[...map];
 for(const n of [272,273]){
  await s.commit(await s.preview(n,read),true,yes);a.equal(s.active(),n);
  const journal=JSON.parse(map.get(V.slot));
  for(const [key,v] of source)a.equal(map.get(key),v);
  a.equal(journal.backup[0].raw,map.get(k));a.equal(journal.backup[0].seen,map.get(k+'.seen'));a.equal(journal.backup[1].raw,map.get(w));
 }
 a.equal(count(),2);
});
check('active undo and incompatible target blocked',async()=>{
 const {s,count}=setup();for(const n of [268,269,270,271,273,274])await a.rejects(s.preview(n,read));a.equal(count(),0);
});
check('wrong password or failed reader never stages',async()=>{
 const {s,count}=setup();await a.rejects(s.preview(272,()=>{throw Error('unlock')}));await a.rejects(s.preview(272,()=>0));a.equal(count(),0);
});
check('unknown data and damaged receipt refused',async()=>{
 const {map,s,count}=setup();map.set(w,'?');await a.rejects(s.preview(272,read));map.delete(w);map.set(k+'.seen','[oops');await a.rejects(s.preview(272,read));a.equal(count(),0);
});
check('expired and backwards time',async()=>{
 for(const delta of [-1,60000]){const {s,time,count}=setup(),t=await s.preview(272,read);time(delta);await a.rejects(s.commit(t,true,yes));a.equal(count(),0)}
});
check('cancel or revoke between phases',async()=>{
 for(const action of ['cancel','disable']){const e=setup(),t=await e.s.preview(272,read);if(action==='cancel')e.s.cancel();else e.disable();await a.rejects(e.s.commit(t,true,yes));a.equal(e.count(),0)}
});
check('target load failure keeps current',async()=>{
 const {s,count}=setup();await a.rejects(s.commit(await s.preview(272,read),true,()=>false));a.equal(s.active(),273);a.equal(count(),0);
});
check('quota retains previous selection and checkpoint',async()=>{
 const {s,local,map}=setup();await s.commit(await s.preview(272,read),true,yes);const prior=[...map];
 local.setItem=()=>{throw Error('quota')};await a.rejects(s.commit(await s.preview(273,read),true,yes));a.deepEqual([...map],prior);a.equal(s.active(),272);
});
check('lost acknowledgement reads back without retry',async()=>{
 const {s,local,count}=setup(),put=local.setItem;local.setItem=(...args)=>{put(...args);throw Error('lost')};
 await s.commit(await s.preview(272,read),true,yes);a.equal(count(),1);a.equal(s.active(),272);
});
check('two stale approvals produce one switch',async()=>{
 const {s,open,count}=setup(),q=open(),t=await s.preview(272,read),u=await q.preview(272,read);
 const outcomes=await Promise.allSettled([s.commit(t,true,yes),q.commit(u,true,yes)]);
 a.equal(outcomes.filter(r=>r.status==='fulfilled').length,1);a.equal(count(),1);
});
check('new edits or alarm receipt invalidate preview',async()=>{
 for(const field of [w,k,k+'.seen']){const {s,map,count}=setup(),t=await s.preview(272,read);map.delete(field);await a.rejects(s.commit(t,true,yes));a.equal(count(),0)}
});
check('interruption while waiting for profile lock',async()=>{
 const {s,locks,count}=setup(),t=await s.preview(272,read);
 locks.request=async(name,fn)=>{if(name.endsWith('work.memory.task-context'))s.cancel();return fn()};
 await a.rejects(s.commit(t,true,yes));a.equal(count(),0);
});
check('changes after rollback survive upgrade',async()=>{
 const {s,map}=setup();await s.commit(await s.preview(272,read),true,yes);
 map.set(w,'m2.v1.later');await s.commit(await s.preview(273,read),true,yes);
 a.equal(map.get(w),'m2.v1.later');a.equal(JSON.parse(map.get(V.slot)).backup[1].raw,'m2.v1.later');
});
check('malformed journal cannot select arbitrary release',async()=>{
 const {map,s,count}=setup();map.set(V.slot,'{"schema":1,"active":777,"previous":273}');a.throws(()=>s.active());await a.rejects(s.preview(272,read));a.equal(count(),0);
});
