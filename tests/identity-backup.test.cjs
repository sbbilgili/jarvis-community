const test=require('node:test'),a=require('node:assert/strict');
const L=require('../web/identity-backup.js'),B=require('../web/backup.js');
const sample=()=>{const f=L.fixture();return {...f,old:JSON.parse(f.past),key:f.current.history[0].ids[0]}};
test('same title, new identity, shuffled positions and renamed task',()=>{
 const {old,current,key}=sample();
 old.tasks[0].title='Önceki ad';old.tasks.reverse();current.tasks.reverse();
 const d=L.compare(current,L.encode(old));
 a.deepEqual(d.rows.map(r=>r.kind),['deleted','edited']);
 a.equal(d.rows[0].task.id,key);
 a.equal(L.session().preview(current,L.encode(old),current.tasks[0].id),null);
});
test('round trip preserves stable IDs, renamed local content and both child links',()=>{
 const {current,past,key,old}=sample(),s=L.session(),p=s.preview(current,past,key);
 p.task.note.text='değiştirildi';
 const result=s.commit(current,past,p.ticket,true);
 a.deepEqual(result.tasks.slice(0,2),current.tasks);
 a.deepEqual(result.tasks[2],old.tasks[1]);
 a.equal(result.tasks[2].note.taskId,key);a.equal(result.tasks[2].reminder.taskId,key);
 a.deepEqual(result.history.map(e=>e.action),['delete','restore']);
 const reopened=L.read(L.encode(result),current.profile).state;
 a.deepEqual(reopened,result);a.equal(s.preview(reopened,past,key),null);
 a.equal(L.compare(reopened,past).rows[1].kind,'same');
 a.equal(new Set(result.tasks.flatMap(t=>[t.id,t.note.id,t.reminder.id])).size,9);
});
test('second deletion remains recorded and old ticket cannot revive a task',()=>{
 const {current,past,key}=sample(),s=L.session(),p=s.preview(current,past,key);
 const n=s.commit(current,past,p.ticket,true),r=L.remove(n,key);
 a.deepEqual(r.history.map(e=>e.action),['delete','restore','delete']);
 a.equal(s.commit(r,past,p.ticket,true),null);
 a.doesNotMatch(L.encode(r),/Batı girişi/);
 a.deepEqual(r.tasks,current.tasks);
});
test('absence alone is neither a deletion nor permission',()=>{
 const {current,past,key}=sample();current.history=[];
 a.equal(L.compare(current,past).rows[1].kind,'unknown');
 a.equal(L.session().preview(current,past,key),null);
});
test('cancel, changed local edit, old source or restart prevents writes',()=>{
 const {current,past,key,legacy}=sample(),s=L.session(),before=structuredClone(current);
 const review=()=>s.preview(current,past,key).ticket;
 const t=review();s.cancel();a.equal(s.commit(current,past,t,true),null);
 a.equal(s.commit(current,legacy,review(),true),null);
 a.equal(L.session().commit(current,past,review(),true),null);
 for(const flag of [false,'true',1,null])a.equal(s.commit(current,past,review(),flag),null);
 a.deepEqual(current,before);const x=review();current.tasks[0].done=true;
 a.equal(s.commit(current,past,x,true),null);
});
test('cross-profile and cross-snapshot link replacement blocked',()=>{
 const {current,old}=sample();a.throws(()=>L.compare(current,sample().past));
 old.tasks[1].note.id=crypto.randomUUID();
 a.throws(()=>L.compare(current,L.encode(old)));
});
for(const [reason,mutate] of Object.entries({
 'duplicate task':s=>s.tasks.push(s.tasks[0]),
 'duplicate child':s=>s.tasks[0].note.id=s.tasks[1].note.id,
 'missing ID':s=>delete s.tasks[0].id,
 'wrong note owner':s=>s.tasks[0].note.taskId=s.tasks[1].id,
 'wrong reminder owner':s=>s.tasks[0].reminder.taskId=s.tasks[1].id,
 'orphan reminder':s=>delete s.tasks[1].reminder,
 'invalid timestamp':s=>s.tasks[1].reminder.at=-1,
 'tombstone collision':s=>s.history[0].ids[2]=s.tasks[0].reminder.id,
 'unmatched restore':s=>s.history[0].action='restore',
 'future deletion':s=>s.history[0].revision=200,
 'double deletion':s=>s.history.push({...s.history[0],revision:3}),
 'unknown field':s=>s.tasks[0].code='demo'
}))test('reject '+reason,()=>{
 const {current}=sample();mutate(current);
 a.throws(()=>L.read(JSON.stringify(current),current.profile));
});
for(let v=1;v<=6;v++)test('legacy v'+v+' cannot offer automatic matching',()=>{
 const {current,key}=sample();
 const state={revision:1,nextId:3,tasks:[{id:1,title:'Saha kontrolü',done:false}],reminders:[{id:2,title:'Kontrol',at:1000}]};
 if(v===3)state.tasks[0].work={started:false,project:'',due:''};
 if(v>=5)state.workNotes=[{id:1,text:'Eski not',priority:'normal',requires:null}];
 if(v===6)state.workChecklists=[{id:1,items:[{title:'İş',done:false}]}];
 const raw=B.encode(state,1000,v===1?'personal':'work',v===4?{id:current.profile,name:'Atlas'}:null);
 a.deepEqual(L.compare(current,raw),{kind:'legacy',version:v,unresolved:2});
 a.equal(L.session().preview(current,raw,key),null);
});
test('two ambiguous legacy names stay unlinked, invalid input fails closed',()=>{
 const {current,legacy}=sample();
 a.equal(L.compare(current,legacy).unresolved,3);
 for(const raw of ['{','{}',legacy.replace('"version": 2','"version": 99')])a.throws(()=>L.compare(current,raw));
});
