const test=require('node:test'),a=require('node:assert/strict');
const F=require('../web/conflict-lab.js'),L=require('../web/identity-backup.js');
for(const reverse of [false,true]){
 for(const choice of ['edit','delete']){
   test('stable identities, history and replay / '+reverse+' '+choice,()=>{
     const data=F.fixture(reverse),s=F.session(),before=structuredClone(data);
     const {editor,after,del}=F.compare(data);a.equal(editor,reverse?'B':'A');
     const plan=s.preview(data,choice);plan.state.tasks.length=0;
     a.deepEqual(data,before);const saved=s.commit(data,plan.ticket,true);
     a.deepEqual(data,before);
     const back=F.read(JSON.stringify(saved)),active=back.result.state;
     a.deepEqual(back.left,data.left);a.deepEqual(back.right,data.right);
     a.deepEqual(F.compare(back).after,after);
     a.deepEqual(active.history.slice(0,del.history.length),del.history);
     a.deepEqual(active.tasks[0],data.base.tasks[0]);
     a.equal(active.tasks.length,choice==='edit'?2:1);
     a.equal(active.history.length,del.history.length+Number(choice==='edit'));
     a.equal(active.history.at(-1).action,choice==='edit'?'restore':'delete');
     a.deepEqual(active.history.at(-1).ids,[after.id,after.note.id,after.reminder.id]);
     if(choice==='edit')a.deepEqual(active.tasks[1],after);
     else a.doesNotMatch(L.encode(active),/Doğu girişi/);
     a.equal(s.commit(saved,plan.ticket,true),null);
     a.equal(F.session().preview(back,choice),null);
   });
 }
}
test('no automatic choice, cancellation, replacement and new session',()=>{
 const d=F.fixture(),s=F.session();
 for(const x of [null,'','both',true])a.equal(s.preview(d,x),null);
 const p=s.preview(d,'edit');s.cancel();a.equal(s.commit(d,p.ticket,true),null);
 const x=s.preview(d,'edit'),y=s.preview(d,'delete');
 a.equal(s.commit(d,x.ticket,true),null);a.equal(F.session().commit(d,y.ticket,true),null);
 for(const v of [false,1,'true',null])a.equal(s.commit(d,s.preview(d,'edit').ticket,v),null);
 a.equal(d.result,null);
});
test('rival approvals cannot change the chosen resolution',()=>{
 const d=F.fixture(),x=F.session(),y=F.session();
 const p=x.preview(d,'edit'),q=y.preview(d,'delete'),saved=x.commit(d,p.ticket,true);
 a.equal(y.commit(saved,q.ticket,true),null);a.equal(saved.result.choice,'edit');
});
test('later edits invalidate approval even without revision change',()=>{
 const d=F.fixture(),s=F.session(),p=s.preview(d,'delete');
 d.left.tasks[0].note.text='Son düzenleme';a.equal(s.commit(d,p.ticket,true),null);
 a.equal(d.result,null);a.equal(d.left.tasks[0].note.text,'Son düzenleme');
});
for(const [key,change] of Object.entries({
 'wrong profile':d=>d.left.profile=crypto.randomUUID(),
 'absent without deletion':d=>d.right.history.pop(),
 'wrong note ID':d=>d.left.tasks[0].note.id=crypto.randomUUID(),
 'wrong reminder owner':d=>d.left.tasks[0].reminder.taskId=d.left.tasks[1].id,
 'foreign deletion':d=>d.right.history.at(-1).ids[0]=crypto.randomUUID(),
 'unrelated change':d=>d.left.tasks[1].title='Başka görev',
 'old revision':d=>d.left.revision=d.base.revision,
 'lost history':d=>d.right.history.shift(),
 'no edit':d=>d.left.tasks[0]=structuredClone(d.base.tasks[1])
}))test('block '+key,()=>{const d=F.fixture();change(d);a.throws(()=>F.session().preview(d,'edit'))});
test('changed decision after serialization fails closed',()=>{
 const d=F.fixture(),s=F.session(),saved=s.commit(d,s.preview(d,'edit').ticket,true);
 saved.result.choice='delete';a.throws(()=>F.read(JSON.stringify(saved)));
});
