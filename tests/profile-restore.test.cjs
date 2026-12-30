'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const L=require('../web/profile-restore-lab.js'),B=require('../web/backup.js');
function apply(m,id){
 const s=m.session(),base=m.initial(id);s.select(id,id,id);
 return s.commit(base,s.preview(base).ticket,true).row;
}
for(const id of ['A','B']){
 const other=id==='A'?'B':'A';
 test(id+' same workspace name and IDs cannot cross-import',async()=>{
   const m=await L.create('g'),s=m.session(),row=m.initial(id),before=structuredClone(row);
   const left=L.fixture(id),right=L.fixture(other);
   a.equal(left.space.name,right.space.name);a.notEqual(left.space.id,right.space.id);
   a.throws(()=>B.compare(row.state,right.file,'work',left.space),/workspace/);
   for(const [file,proof] of [[other,id],[other,other],[id,other]]){
     s.select(id,file,proof);const p=s.preview(row);
     a.ok(!p.ticket&&!p.items);a.equal(s.commit(row,p.ticket,true).kind,'denied');
   }
   a.deepEqual(row,before);
 });
 test(id+' complete contents and task links stay separate after both restores',async()=>{
   const m=await L.create('g'),data=apply(m,id),f=L.fixture(id);
   const {tasks,workNotes,reminders}=data.state;
   for(const [key,n] of [['tasks',3],['workNotes',3],['reminders',4]]){
     a.deepEqual(data.state[key],[f.local[key][0],{...f.incoming[key][0],id:n}]);
   }
   a.equal(tasks[1].id,workNotes[1].id);a.equal(reminders[1].at,apply(m,other).state.reminders[1].at);
   const s=m.session();s.select(id,id,id);
   a.deepEqual(s.preview(data),{kind:'already'});
   a.equal(s.preview(apply(m,other)).kind,'wrong-file');
 });
 test(id+' old approval cannot survive profile, backup or proof switch and return',async()=>{
   const m=await L.create('g'),s=m.session(),row=m.initial(id);
   for(const choice of [[other,other,other],[id,other,id],[id,id,other]]){
     s.select(id,id,id);const p=s.preview(row);
     s.select(...choice);s.select(id,id,id);
     a.equal(s.commit(row,p.ticket,true).kind,'denied');
   }
 });
 test(id+' proof swapped in full or one field only cannot authorize repair',async()=>{
   const m=await L.create('g'),s=m.session(),row=apply(m,id),wrong=apply(m,other);
   row.receipt=null;s.select(id,id,id);
   for(const proof of [wrong.proof,undefined,...['backup','generation','panel'].map(k=>({...row.proof,[k]:wrong.proof[k]}))]){
     const changed={...row,proof},p=s.preview(row);
     a.equal(s.commit(changed,p.ticket,true).kind,'stale');
     a.deepEqual(s.preview(changed),{kind:'wrong-proof'});
   }
   const p=s.preview(row);s.select(other,other,other);s.select(id,id,id);
   a.equal(s.commit(row,p.ticket,true).kind,'denied');
   a.deepEqual(s.commit(row,s.preview(row).ticket,true).row,apply(m,id));
 });
 test(id+' cancel, restart, revocation and duplicate submit',async()=>{
   const m=await L.create('g'),s=m.session(),r=m.initial(id);
   s.select(id,id,id);const p=s.preview(r);
   s.cancel();a.equal(s.commit(r,p.ticket,true).kind,'denied');
   const q=s.preview(r),fresh=m.session();fresh.select(id,id,id);
   a.equal(fresh.commit(r,q.ticket,true).kind,'denied');
   for(const bad of [0,1,'true',false,undefined])a.equal(s.commit(r,q.ticket,bad).kind,'denied');
   const saved=s.commit(r,q.ticket,true).row;
   a.equal(s.commit(r,q.ticket,true).kind,'denied');a.equal(saved.writes,1);
 });
 test(id+' stale edit and rival panel cannot overwrite saved workspace',async()=>{
   const m=await L.create('g'),x=m.session(),y=m.session(),r=m.initial(id);
   x.select(id,id,id);y.select(id,id,id);
   const p=x.preview(r),q=y.preview(r),saved=x.commit(r,p.ticket,true).row;
   a.equal(y.commit(saved,q.ticket,true).kind,'stale');
   const t=x.preview(r);r.state.workNotes[0].text='Yeni not';r.state.revision++;
   a.equal(x.commit(r,t.ticket,true).kind,'stale');a.equal(r.state.workNotes[0].text,'Yeni not');
 });
}
