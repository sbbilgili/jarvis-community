const test=require('node:test'),a=require('node:assert/strict'),F=require('../web/backup-flow.js');
async function setup(slot='A'){
 const current=F.seed(slot),head={A:F.seed('A').profile,B:F.seed('B').profile,slot,epoch:0,[slot]:current.profile};
 const x={head,current,catalog:[]},b=await F.create(x);
 x.catalog.push(b.meta);
 const y={...x,current:F.simulate(x)},keys=current.tasks.slice(2).map(t=>t.id);
 return {x,y,b,keys,id:b.meta.id,s:F.session()};
}
for(const slot of ['A','B']){
 test(slot+' quota fits only first record and consumes consent',async()=>{
   const {x,y,b,id,keys,s}=await setup(slot),before=structuredClone(y);
   const p=await s.preview(y,id,b.raw,keys,'quota');
   a.throws(()=>s.commit(y,id,b.raw,keys,p.ticket,true,'quota'),{name:'QuotaExceededError'});
   a.deepEqual(y,before);a.equal(s.commit(y,id,b.raw,keys,p.ticket,true),null);
   const fresh=await s.preview(y,id,b.raw,keys);
   const next=s.commit(y,id,b.raw,keys,fresh.ticket,true);
   a.deepEqual(next.tasks,[...y.current.tasks,...x.current.tasks.slice(2)]);
 });
 test(slot+' partial, reordered, or modified candidate rejected',async()=>{
   const {y,b,id,keys,s}=await setup(slot);
   const p=await s.preview(y,id,b.raw,keys),next=s.commit(y,id,b.raw,keys,p.ticket,true);
   for(const mutate of [v=>v.tasks.pop(),v=>v.tasks.reverse(),v=>v.tasks[0].note.text='changed',v=>v.tasks[2].reminder.at++,v=>v.history.pop()]){
     const v=structuredClone(next);mutate(v);
     a.throws(()=>F.batch(y.current,v,b.raw,keys));
   }
 });
 test(slot+' exact quota boundary',async()=>{
   const {y,b,id,keys,s}=await setup(slot);
   const p=await s.preview(y,id,b.raw,keys),next=s.commit(y,id,b.raw,keys,p.ticket,true);
   const size=F.byteSize(next);
   a.throws(()=>F.batch(y.current,next,b.raw,keys,size-1),{name:'QuotaExceededError'});
   a.deepEqual(F.batch(y.current,next,b.raw,keys,size),next);
 });
 test(slot+' changing fault mode invalidates approval',async()=>{
   const {y,b,id,keys,s}=await setup(slot);
   const p=await s.preview(y,id,b.raw,keys,'interrupt');
   a.equal(s.commit(y,id,b.raw,keys,p.ticket,true,'normal'),null);
   a.equal(s.commit(y,id,b.raw,keys,p.ticket,true,'interrupt'),null);
   await a.rejects(s.preview(y,id,b.raw,keys,'unknown'));
 });
}
