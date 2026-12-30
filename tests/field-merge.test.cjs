const test=require('node:test'),a=require('node:assert/strict'),F=require('../web/field-merge.js');
const target=(d,b)=>d[b].tasks.find(t=>t.id===d.key);
for(const reverse of [false,true])for(const mode of ['split','note','reminder','both','same']){
 test(mode+' / reversed '+reverse,()=>{
   const d=F.fixture(mode);if(reverse)[d.A,d.B]=[d.B,d.A];
   const s=F.session(),initial=structuredClone(d),rows=F.compare(d);
   const conflicts=rows.filter(r=>r.source==='conflict').map(r=>r.field);
   a.deepEqual(conflicts,mode==='both'?['note','reminder']:['note','reminder'].includes(mode)?[mode]:[]);
   if(conflicts.length)a.equal(s.preview(d),null);
   for(let mask=0;mask<2**conflicts.length;mask++){
     const picks=Object.fromEntries(conflicts.map((k,i)=>[k,mask&(1<<i)?'B':'A']));
     const p=s.preview(d,picks);a.deepEqual(d,initial);
     const result=s.commit(d,p.ticket,true),state=result.result.state;
     const t=state.tasks.find(t=>t.id===d.key);
     a.deepEqual(t.note,target(d,picks.note||(reverse?'B':'A')).note);
     a.deepEqual(t.reminder,target(d,picks.reminder||(reverse?'A':'B')).reminder);
     a.deepEqual(t,p.task);a.equal(t.note.taskId,d.key);a.equal(t.reminder.taskId,d.key);
     a.equal(state.tasks.length,2);a.deepEqual(state.tasks[0],d.base.tasks[0]);
     a.deepEqual(state.history,d.base.history);a.deepEqual(result.A,d.A);a.deepEqual(result.B,d.B);
     const restored=F.read(JSON.stringify(result));
     a.deepEqual(restored,result);a.equal(s.preview(restored,picks),null);
     a.equal(s.commit(restored,p.ticket,true),null);
   }
 });
}
test('explicit choices for each conflict only',()=>{
 const s=F.session(),d=F.fixture('both');
 for(const x of [{note:'A'},{reminder:'B'},{note:'C',reminder:'B'},{note:'A',reminder:'B',other:'A'}])a.equal(s.preview(d,x),null);
});
test('cancel, new choice, restart, double submit and stale peer',()=>{
 const s=F.session(),d=F.fixture('note'),x=s.preview(d,{note:'A'});
 s.cancel();a.equal(s.commit(d,x.ticket,true),null);
 const y=s.preview(d,{note:'A'}),z=s.preview(d,{note:'B'});
 a.equal(s.commit(d,y.ticket,true),null);a.equal(F.session().commit(d,z.ticket,true),null);
 const peer=F.session(),q=peer.preview(d,{note:'A'});
 const saved=s.commit(d,z.ticket,true);
 a.equal(s.commit(d,z.ticket,true),null);a.equal(peer.commit(saved,q.ticket,true),null);
});
test('no implicit approval or mutable preview injection',()=>{
 const s=F.session(),d=F.fixture();
 for(const flag of [false,null,1,'yes'])a.equal(s.commit(d,s.preview(d).ticket,flag),null);
 const p=s.preview(d);p.task.note.text='forged';
 const saved=s.commit(d,p.ticket,true);
 a.equal(saved.result.state.tasks[1].note.text,'Doğu girişi');
 saved.result.state.tasks[1].note.text='altered';a.throws(()=>F.read(JSON.stringify(saved)));
});
test('source change invalidates permission even at unchanged revision',()=>{
 const s=F.session(),d=F.fixture(),p=s.preview(d);
 target(d,'A').note.text='Yeni';a.equal(s.commit(d,p.ticket,true),null);a.equal(d.result,null);
});
test('one unchanged field, then no changes',()=>{
 const d=F.fixture(),s=F.session();
 target(d,'A').note.text=target(d,'base').note.text;
 a.deepEqual(s.preview(d).task.note,target(d,'base').note);
 target(d,'B').reminder.at=target(d,'base').reminder.at;a.equal(s.preview(d),null);
});
for(const [reason,mutate] of Object.entries({
 'different profile':d=>d.A.profile=crypto.randomUUID(),
 'different note':d=>target(d,'A').note.id=crypto.randomUUID(),
 'different reminder':d=>target(d,'B').reminder.id=crypto.randomUUID(),
 'unrelated change':d=>d.A.tasks[0].done=true,
 'changed history':d=>d.B.history=[],
 'wrong owner':d=>target(d,'A').note.taskId=d.A.tasks[0].id,
 'stale version':d=>d.B.revision=d.base.revision,
 'missing task':d=>d.A.tasks.pop()
}))test('reject '+reason,()=>{const d=F.fixture();mutate(d);a.throws(()=>F.compare(d))});
