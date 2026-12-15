'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),H=require('../web/task-history.js'),W=require('../web/work.js');
const B=require('../web/batches.js'),R=require('../web/recurrence.js'),Backup=require('../web/backup.js');
const now=Date.parse('2028-01-30T09:00:00');
const input={title:'İçerik',project:'Atölye',frequency:'daily',start:'2028-01-31',end:'2028-02-02',time:'11:30'};
const tracked=()=>({...C.initial(),workHistory:[]});
const create=(state=tracked(),details={})=>R.plan(state,{...input,...details},{now}).apply(state,now);
const copy=s=>JSON.parse(JSON.stringify(s));
const change=(state,kind,id,title)=>H.command(state,C.preview(state,{kind,id,title}),'home',now+1).state;
test('Only explicit multi-date approvals have group identity, including approvals in the same millisecond',()=>{
  const one=create(tracked(),{end:input.start});
  a.deepEqual(B.list(one),[]);
  const first=create(),both=create(first,{title:'Design'});
  a.equal(B.list(both).length,2);
  a.deepEqual(B.list(copy(both)).map(g=>g.first),[4,1]);
  const legacy=copy(both);delete legacy.workBatches;
  a.deepEqual(B.list(legacy),[]);
  a.throws(()=>B.plan(legacy,1,[1]),/selection/);
  a.throws(()=>B.plan(both,1,[1,7]),/selection/);
  a.throws(()=>B.plan(both,1,[2]),/selection/);
  a.throws(()=>B.plan(both,1,[1,1]),/selection/);
  a.throws(()=>B.plan(both,1,[]),/selection/);
  a.throws(()=>B.plan(both,1,[1],1),/selection/);
});
test('An approval can undo a subset once. Remaining tasks and all independent reminders survive by default',()=>{
  const s=create(),snapshot=copy(s),ids=[1,5];
  const p=B.plan(s,1,ids);
  ids.push(3);
  a.equal(p.alarmCount,0);
  a.throws(()=>{p.rows[0].id=3},TypeError);
  const out=p.apply(copy(s),now+1);
  a.deepEqual(s,snapshot);
  a.deepEqual(out.tasks,[s.tasks[1]]);
  a.deepEqual(out.reminders,s.reminders);
  a.equal(out.revision,s.revision+1);a.equal(out.nextId,s.nextId);
  a.equal(H.inspect(out),'on');
  a.deepEqual(out.workHistory.map(e=>e.undoneAt),[now+1,null,now+1]);
  a.throws(()=>H.undo(out,1),/stale/);
  a.throws(()=>p.apply(out),/stale/);
  const last=B.plan(out,1,[3],true).apply(out,now+2);
  a.deepEqual(last.tasks,[]);a.deepEqual(B.list(last),[]);
  a.deepEqual(last.reminders.map(r=>r.id),[2,6]);
});
test('Done, edited, moved and removed tasks cannot be included even if other dates are eligible',()=>{
  let s=create(tracked(),{end:'2028-02-04'});
  s=change(s,'done',1);
  s=change(s,'rename',3,'Edited');
  s=W.plan(s,{id:5,title:s.tasks[2].title,project:'Elsewhere',due:'2028-03-01',status:'doing'}).apply(s);
  s=change(s,'remove',7);
  a.deepEqual(B.list(s)[0].rows.map(r=>r.eligible),[false,false,false,false,true]);
  for(const id of [1,3,5,7])a.throws(()=>B.plan(s,1,[id,9],true),/selection/);
  const done=B.plan(s,1,[9],true).apply(s);
  a.deepEqual(done.tasks,s.tasks.slice(0,-1));a.deepEqual(done.reminders,s.reminders.slice(0,-1));
});
test('Undo never adopts a pre-existing, moved, renamed, dismissed or replaced reminder',()=>{
  const s=create();
  const prior=H.undo(s,1).apply(s,now+1);
  const removed=H.undo(prior,2).apply(prior,now+2);
  const again=create(removed);
  const g=B.list(again)[0];
  a.deepEqual(g.rows.map(r=>r.alarm),[null,null]);
  a.deepEqual(B.plan(again,g.first,g.rows.map(r=>r.id),true).apply(again).reminders,s.reminders);
  const edited=copy(s);
  edited.reminders[0].at++;edited.reminders[1].title='Keep';edited.reminders[2].id=edited.nextId++;
  const p=B.plan(edited,1,[1,3,5],true);
  a.equal(p.alarmCount,0);a.deepEqual(p.apply(edited).reminders,edited.reminders);
  const dismissed=change(s,'dismiss',2);
  a.equal(B.plan(dismissed,1,[1],true).alarmCount,0);
});
test('A change in a second tab invalidates the full review including reminders, history and clock fields',()=>{
  const s=create(),p=B.plan(s,1,[1,3,5],true);
  for(const mutate of [x=>x.revision++,x=>x.tasks[2].done=true,x=>x.reminders[1].at++,
    x=>x.workHistory[0].undoneAt=now,x=>x.workBatches[0].times[0]++]) {
    const next=copy(s);mutate(next);const snapshot=copy(next);
    a.throws(()=>p.apply(next),/stale/);a.deepEqual(next,snapshot);
  }
  a.throws(()=>p.apply(s,NaN),/stale/);
  a.throws(()=>B.plan({...s,revision:Number.MAX_SAFE_INTEGER},1,[1]),/selection/);
});
test('History off keeps an immediate receipt in this page only. It expires on any later revision',()=>{
  const s=C.initial(),plan=R.plan(s,input,{now}),out=plan.apply(s,now);
  const receipt=B.recent(out,plan.rows);
  a.deepEqual(B.list(out),[]);a.deepEqual(B.list(out,copy(receipt)),[]);
  a.equal(B.list(out,receipt).length,1);
  a.equal(Object.hasOwn(out,'workBatches'),false);
  a.equal(Object.hasOwn(out,'workHistory'),false);
  const next=B.plan(out,out.revision,[1,3,5],true,receipt).apply(out);
  a.deepEqual(next.tasks,[]);a.deepEqual(next.reminders,[]);a.equal(H.inspect(next),'off');
  a.deepEqual(B.list(change(out,'done',1),receipt),[]);
  a.deepEqual(B.list(next,receipt),[]);
});
test('History retention drops the whole link after the first creation leaves the 50 entries',()=>{
  const s=create(tracked(),{end:'2028-03-20',time:''});
  a.equal(s.tasks.length,50);a.equal(B.list(s).length,1);
  const undone=B.plan(s,1,s.tasks.map(t=>t.id)).apply(s,now+5);
  a.equal(undone.tasks.length,0);a.equal(H.inspect(undone),'on');
  const later=change(s,'add',undefined,'Unrelated');
  a.equal(later.tasks.length,51);a.deepEqual(B.list(later),[]);
  a.equal(Object.hasOwn(later,'workBatches'),false);
  a.equal(H.inspect(later),'on');
});
test('No fabricated links from matching names, broken history or malformed ranges',()=>{
  const original=create();
  for(const mutate of [s=>s.workBatches=null,s=>s.workBatches[0].first=2,s=>s.workBatches[0].stamp++,
    s=>s.workBatches[0].id++,s=>s.workBatches[0].times[0]=null,s=>s.workBatches.push(s.workBatches[0]),
    s=>s.workHistory[0].source='home',s=>s.workHistory[1].at++,s=>s.workHistory[0].extra=true]){
    const s=copy(original);mutate(s);
    a.deepEqual(B.list(s),[]);a.throws(()=>B.plan(s,1,[1]),/selection/);
  }
  const changed=copy(original);changed.tasks[0].work.due='2028-12-24';
  a.throws(()=>B.plan(changed,1,[1]),/selection/);
});
test('Old and named workspace backups retain data but never carry an undo capability',()=>{
  const s=create();
  for(const space of [null,{name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'}]){
    const file=Backup.encode(s,now,'work',space);
    a.doesNotMatch(file,/workHistory|workBatches|undoneAt/);
    const blank=C.initial(),restored=Backup.preview(blank,file,'work',space).apply(blank);
    a.deepEqual(B.list(restored),[]);
    a.equal(Backup.encode(restored,now,'work',space),file);
  }
  for(const reset of [H.configure(s,false).apply(s),change(s,'clear')]){
    a.equal(Object.hasOwn(reset,'workBatches'),false);a.equal(H.inspect(reset),'off');
  }
});
test('Batch practice embeds the shared modules under a self-contained policy',async()=>{
  const {buildWork,buildBatch}=await import('../checks/build-pilot.mjs');
  const html=await buildBatch();
  a.equal(html.replace('<body data-demo="batch">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|<script src=|requestPermission/);
});
