const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),W=require('../web/work.js'),H=require('../web/task-history.js');
const B=require('../web/backup.js');
const start=(s=C.initial())=>H.configure(s,true).apply(s);
const tick=1700000000000;
function command(state,kind,opts={}){
  const result=H.command(state,C.preview(state,{kind,...opts}),'home',tick);
  a.equal(result.kind,'saved');
  return result.state;
}
const add=(s,name)=>command(s,'add',{title:name});
const values={title:'Teklif',project:'Web',due:'2028-02-29',status:'doing'};
const board=(s,opts={})=>W.plan(s,{...values,...opts}).apply(s);
const revert=(s,rev=s.workHistory.at(-1).revision)=>H.undo(s,rev).apply(s,tick+1000);
test('Tracking is opt-in, plans are inert and legacy tasks are not copied when enabling',()=>{
  const s=board(add(C.initial(),'Other'));
  a.equal(H.inspect(s),'off');a.ok(!Object.hasOwn(s,'workHistory'));
  const plan=H.configure(s,true);
  a.throws(()=>H.configure(s,'yes'),/invalid/);
  a.throws(()=>H.configure(s,false),/same/);
  a.ok(!Object.hasOwn(s,'workHistory'));
  const next=plan.apply(s);
  a.deepEqual(next.tasks,s.tasks);a.deepEqual(next.workHistory,[]);
  a.throws(()=>plan.apply(next),/stale/);
  a.throws(()=>H.configure(next,true),/same/);
  a.equal(H.inspect(next),'on');
});
test('Board changes reverse all task fields without rolling back other tasks or alarms',()=>{
  const first=board(start()),before=structuredClone(first);
  const changed=board(first,{id:1,title:'Yeni teklif',project:'Video',due:'',status:'done'});
  const rev=changed.revision;
  const withAlarm=command(changed,'remind',{seconds:120,title:'Sunum'});
  const latest=add(withAlarm,'Bağımsız'),snapshot=structuredClone(latest);
  const plan=H.undo(latest,rev);
  a.deepEqual(latest,snapshot);a.deepEqual(first,before);
  const out=plan.apply(latest,tick);
  a.deepEqual(out.tasks,[first.tasks[0],latest.tasks[1]]);
  a.deepEqual(out.reminders,latest.reminders);a.equal(out.nextId,latest.nextId);
  a.equal(out.revision,latest.revision+1);a.equal(out.workHistory[1].undoneAt,tick);
  a.equal(out.workHistory.length,3);a.equal(out.workHistory[1].source,'board');
  a.throws(()=>plan.apply(out),/stale/);a.throws(()=>H.undo(out,rev),/stale/);
});
test('Reverted creation never recycles an ID or schedules an old reminder',()=>{
  const created=add(start(),'Koşu'),undone=revert(created);
  a.equal(undone.tasks.length,0);a.equal(undone.nextId,2);
  a.deepEqual(undone.reminders,[]);
  const next=add(undone,'Koşu');a.equal(next.tasks[0].id,2);
  a.throws(()=>H.undo(next,created.revision),/stale/);
});
test('Home changes and board changes share one per-task order, undo proceeds newest first',()=>{
  const original=board(start()),renamed=command(original,'rename',{id:1,title:'Site'});
  const done=command(renamed,'done',{id:1}),open=command(done,'reopen',{id:1});
  a.throws(()=>H.undo(open,renamed.revision),/newer/);
  a.throws(()=>H.undo(open,original.revision),/newer/);
  a.equal(open.workHistory.at(-1).source,'home');
  const one=revert(open);
  a.deepEqual(one.tasks,done.tasks);
  const two=revert(one,done.revision);
  a.deepEqual(two.tasks,renamed.tasks);
  const three=revert(two,renamed.revision);
  a.deepEqual(three.tasks,original.tasks);
  a.deepEqual(revert(three,original.revision).tasks,[]);
});
test('Deleting from either screen preserves the original ID, order, project and day on restore',()=>{
  const s=add(board(add(start(),'Başlangıç')),'Son');
  const plan=W.remove(s,2);
  const a1=plan.apply(s),a2=command(s,'remove',{id:2});
  a.equal(a1.workHistory.at(-1).source,'board');a.equal(a2.workHistory.at(-1).source,'home');
  for(const state of [a1,a2]){
    a.deepEqual(state.tasks.map(t=>t.id),[1,3]);
    a.deepEqual(revert(state).tasks,s.tasks);a.equal(revert(state).nextId,s.nextId);
    a.throws(()=>plan.apply(state),/stale/);
  }
  a.throws(()=>W.remove(s,99),/stale/);
  const off=W.remove(board(C.initial()),1).apply(board(C.initial()));
  a.ok(!Object.hasOwn(off,'workHistory'));
});
test('Restores and renames stop on a normalized title clash until the conflict is resolved',()=>{
  const s=add(start(),'İçerik');
  for(const state of [command(s,'remove',{id:1}),command(s,'rename',{id:1,title:'Sunum'})]){
    const entry=state.revision;
    const conflict=add(state,'ICERIK');
    a.throws(()=>H.undo(conflict,entry),/duplicate/);
    const resolved=command(conflict,'rename',{id:2,title:'İkinci'});
    a.equal(revert(resolved,entry).tasks[0].title,'İçerik');
  }
});
test('Stale or externally changed data never gets overwritten, even with the same revision',()=>{
  const s=board(start()),restore=H.undo(s,s.revision),disable=H.configure(s,false);
  const next=structuredClone(s);
  next.tasks[0].work.project='Başka';
  a.throws(()=>restore.apply(next),/stale/);
  a.throws(()=>disable.apply(next),/stale/);
  a.throws(()=>H.undo(next,s.revision),/stale/);
  const removed=W.remove(s,1).apply(s);
  removed.reminders.push({id:1,title:'Test',at:tick});
  a.ok(C.valid(removed));a.throws(()=>H.undo(removed,removed.revision),/stale/);
  a.throws(()=>H.undo(s,-1),/stale/);
});
test('Only the latest 50 actions survive reload, even if timestamps are identical',()=>{
  let s=start();
  for(let i=1;i<=60;i++)s=add(s,'Task '+i);
  const loaded=JSON.parse(JSON.stringify(s));
  a.equal(H.limit,50);a.equal(loaded.workHistory.length,50);
  a.equal(loaded.workHistory[0].revision,12);
  a.equal(loaded.workHistory[49].revision,61);
  a.throws(()=>H.undo(loaded,11),/stale/);
  a.equal(revert(loaded,12).tasks.length,59);
  a.equal(loaded.tasks.length,60);
});
test('JSON backups and reminders never include retained task content or undo records',()=>{
  const s=add(start(),'Deleted title');
  const removed=command(s,'remove',{id:1});
  const alarm=command(removed,'remind',{title:'Alarm only',seconds:5});
  const dismissed=command(alarm,'dismiss',{id:2});
  a.deepEqual(dismissed.workHistory,removed.workHistory);
  a.doesNotMatch(JSON.stringify(alarm.workHistory),/Alarm only/);
  for(const state of [alarm,board(alarm)]){
    const bytes=B.encode(state,tick,'work');
    a.doesNotMatch(bytes,/Deleted title|workHistory|undoneAt/);
    const restored=B.preview(C.initial(),bytes,'work').apply(C.initial());
    a.equal(H.inspect(restored),'off');
    const withLog=B.preview(start(),bytes,'work').apply(start());
    a.deepEqual(withLog.workHistory,[]);
  }
});
test('Disabling tracking erases only history. Bulk clear also forgets the retained data',()=>{
  const s=command(board(start()),'remind',{title:'Alarm',seconds:10});
  const next=H.configure(s,false).apply(s);
  a.deepEqual(s.tasks,next.tasks);a.deepEqual(s.reminders,next.reminders);
  a.ok(!Object.hasOwn(next,'workHistory'));
  a.deepEqual(start(next).workHistory,[]);
  const cleared=command(s,'clear');
  a.equal(cleared.nextId,s.nextId);a.deepEqual(cleared.tasks,[]);a.deepEqual(cleared.reminders,[]);
  a.doesNotMatch(JSON.stringify(cleared),/Web|Teklif|Alarm|workHistory/);
});
test('Damaged history blocks undo and new tracking until explicit reset, leaving tasks intact',()=>{
  const s=board(start()),entry=s.workHistory[0];
  for(const broken of [true,null,{},[null],[entry,entry],[{...entry,unknown:0}],[{...entry,at:'1'}],
    [{...entry,after:{...entry.after,extra:'hidden'}}],[{...entry,revision:0}],[{...entry,undoneAt:-1}],
    [{...entry,source:'unknown'}],[{...entry,after:null}],[{...entry,after:{...entry.after,work:{}}}]]){
    const damaged={...s,workHistory:broken};
    a.equal(H.inspect(damaged),'damaged');
    a.throws(()=>H.undo(damaged,s.revision),/history/);
    a.throws(()=>add(damaged,'Blocked'),/history/);
    const reset=H.configure(damaged,false).apply(damaged);
    a.equal(H.inspect(reset),'off');a.deepEqual(reset.tasks,s.tasks);
  }
});
