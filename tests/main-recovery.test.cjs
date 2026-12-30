const test=require('node:test'),a=require('node:assert/strict');
const C=require('../web/commands.js'),F=require('../web/field-merge.js'),I=require('../web/merge-interrupt.js');
const {project}=require('../web/main-recovery.js');
function scenario(pair){
 const d=F.fixture('both'),s=F.session(),p=s.preview(d,{note:pair[0],reminder:pair[1]});
 const seed=I.change(undefined,undefined,'seed',JSON.stringify(d));
 const interrupted=I.change(seed,seed,'begin');
 const saved=I.change(interrupted,interrupted,'finish',JSON.stringify(s.commit(d,p.ticket,true)));
 return {d,seed,interrupted,saved};
}
for(const pair of ['AB','BA','AA','BB'])test('main panel preserves identities '+pair,()=>{
 const {d,seed,interrupted,saved}=scenario(pair);
 const first=project(seed),last=project(saved);
 a.equal(first.phase,'pending');a.equal(last.phase,'saved');
 a.equal(project(interrupted).phase,'interrupted');
 a.deepEqual(project(interrupted).state,first.state);
 a.deepEqual(first.links,last.links);
 a.deepEqual(first.state.tasks,last.state.tasks);
 a.ok(C.valid(last.state));
 const {tasks,workNotes,reminders}=last.state;
 a.deepEqual([tasks.length,workNotes.length,reminders.length],[2,2,2]);
 for(const t of d.base.tasks){
   const match=v=>v.tasks.find(x=>x.id===t.id);
   const note=workNotes.find(x=>last.links.get(x.id).task===t.id);
   const r=reminders.find(x=>last.links.get(x.id).task===t.id);
   a.equal(note.text,match(d[pair[0]]).note.text);
   a.equal(r.at,match(d[pair[1]]).reminder.at);
   a.equal(last.links.get(note.id).note,t.note.id);
   a.equal(last.links.get(r.id).reminder,t.reminder.id);
 }
 a.deepEqual(project(JSON.parse(JSON.stringify(saved))),last);
});
for(const [name,mutate] of [
 ['wrong note owner',d=>d.base.tasks[0].note.taskId=d.key],
 ['duplicate reminder',d=>d.result.state.tasks[0].reminder=d.result.state.tasks[1].reminder],
 ['wrong profile',d=>d.A.profile=d.key],
 ['extra task',d=>d.result.state.tasks.push(d.base.tasks[1])],
 ['modified history',d=>d.result.state.history=[]],
 ['changed decision',d=>d.result.picks.note='B']
])test('main panel rejects '+name,()=>{
 const {saved}=scenario('AB'),d=JSON.parse(saved.raw);
 mutate(d);a.throws(()=>project({...saved,raw:JSON.stringify(d)}));
});
