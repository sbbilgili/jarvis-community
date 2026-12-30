const test=require('node:test'),a=require('node:assert/strict'),F=require('../web/backup-flow.js');
async function setup(slot='A'){
 const current=F.seed(slot),head={A:F.seed('A').profile,B:F.seed('B').profile,slot,epoch:0,[slot]:current.profile};
 const x={head,current,catalog:[]},b=await F.create(x);
 x.catalog.push(b.meta);
 const y={...x,current:F.simulate(x)},keys=current.tasks.slice(2).map(t=>t.id);
 return {x,y,b,keys,id:b.meta.id,s:F.session()};
}
for(const k of ['A','B']){
 for(const n of [1,2])test(k+' restore '+n,async()=>{
   const {x,y,b,id,keys,s}=await setup(k),selected=keys.slice(0,n);
   const rows=await F.compare(y,id,b.raw);
   a.deepEqual(rows.map(r=>r.kind),['edited','same','deleted','deleted']);
   const p=await s.preview(y,id,b.raw,selected);
   p.tasks[0].note.text='changed';
   const next=s.commit(y,id,b.raw,selected,p.ticket,true);
   a.deepEqual(next.tasks,[...y.current.tasks,...x.current.tasks.slice(2,2+n)]);
   a.equal(new Set(next.tasks.map(t=>t.id)).size,2+n);
   a.equal(next.history.filter(h=>h.action==='restore').length,n);
   a.equal(s.commit(y,id,b.raw,selected,p.ticket,true),null);
   await a.rejects(s.preview({...y,current:next},id,b.raw,selected));
   const newer=await F.create({...y,current:next});
   a.notEqual(newer.meta.id,id);
   a.equal((await F.compare({...y,current:next},id,b.raw)).filter(t=>t.kind==='deleted').length,2-n);
 });
 test(k+' rejects other profile and wrong backup ID',async()=>{
   const {y,b,id}=await setup(k),other=await setup(k==='A'?'B':'A');
   await a.rejects(F.compare(y,id,other.b.raw));
   await a.rejects(F.compare(y,other.id,b.raw));
   await a.rejects(F.compare({...y,catalog:[other.b.meta]},other.id,other.b.raw));
 });
}
for(const mode of ['truncated','changed text','wrong owner','duplicate','broken link','changed time','history','digest'])test(mode,async()=>{
 const {y,b,id}=await setup(),d=JSON.parse(b.raw);
 const snapshot=structuredClone(y.current);
 if(mode==='changed text')d.tasks[2].note.text='wrong';
 if(mode==='wrong owner')d.profile=crypto.randomUUID();
 if(mode==='duplicate')d.tasks.push(d.tasks[1]);
 if(mode==='broken link')d.tasks[2].note.taskId=d.tasks[0].id;
 if(mode==='changed time')d.tasks[2].reminder.at++;
 if(mode==='history')d.history.push({});
 if(mode==='digest')y.catalog[0].digest='0'.repeat(64);
 await a.rejects(F.compare(y,id,mode==='truncated'?b.raw.slice(0,-1):JSON.stringify(d)));
 a.deepEqual(snapshot,y.current);
});
for(const mode of ['cancel','no permission','data edit','backup swap','selection edit','changed profile epoch','restart'])test(mode,async()=>{
 const {y,b,id,keys,s}=await setup(),p=await s.preview(y,id,b.raw,keys);
 if(mode==='cancel')s.cancel();
 if(mode==='data edit')y.current.tasks[0].note.text='updated';
 if(mode==='backup swap')b.raw+=' ';
 if(mode==='selection edit')keys.pop();
 if(mode==='changed profile epoch')y.head.epoch+=2;
 a.equal((mode==='restart'?F.session():s).commit(y,id,b.raw,keys,p.ticket,mode!=='no permission'),null);
});
test('no empty, repeated or edited target',async()=>{
 const {y,id,b,s,keys}=await setup();
 for(const ids of [[],[keys[0],keys[0]],[y.current.tasks[0].id],[crypto.randomUUID()]])await a.rejects(s.preview(y,id,b.raw,ids));
});
test('cancel during digest check',async()=>{
 const {y,id,b,s,keys}=await setup();
 const pending=s.preview(y,id,b.raw,keys);s.cancel();await a.rejects(pending);
});
