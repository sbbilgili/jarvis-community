'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const P=require('../web/workload.js'),C=require('../web/commands.js'),H=require('../web/task-history.js');
const B=require('../web/backup.js'),R=require('../web/recurrence.js');
const today='2028-02-29',stamp=new Date(2028,1,29,12).valueOf(),next='2028-03-01';
const area={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const task=(id,due,project='Site',done=false)=>({id,done,title:'Task '+id,work:{project,due,started:id===1}});
const seed=()=>({revision:7,nextId:12,tasks:[
  task(1,today),task(2,today,'Film'),task(3,today,'site'),task(4,today,'Film',true),
  task(5,next),task(6,'2028-02-28','Film'),{id:7,title:'  Untitled  ',done:false},
  task(8,'2028-03-06'),task(9,'2028-03-07'),task(10,'2028-02-27','Film',true)],
  reminders:[{id:11,title:'Reminder',at:stamp}],
  workNotes:[{id:3,text:'Private note',priority:'high',requires:6},
    {id:1,text:'',priority:'low',requires:4},{id:5,text:'',priority:'normal',requires:3}],
  workChecklists:[{id:1,items:[{title:'Private step',done:false}]}]});
const ids=rows=>rows.map(r=>r.id);
const plan=(s,id=3,date=next,opts={})=>P.plan(s,id,date,{today,...opts});
const copy=s=>JSON.parse(JSON.stringify(s));

test('Seven inclusive dates count each open parent once, in due, priority and ID order',()=>{
  const state=seed(),prior=copy(state),r=P.analyze(state,{today});
  a.deepEqual(r.days.map(d=>d.count),[3,1,0,0,0,0,1]);
  a.deepEqual(ids(r.week),[3,2,1,5,8]);a.equal(r.busyDays,0);a.deepEqual(r.busy,[]);
  a.deepEqual(ids(r.late),[6]);a.deepEqual(ids(r.undated),[7]);
  a.deepEqual(ids(r.waiting),[3,5]);a.equal(r.week[2].previous,null);
  a.doesNotMatch(JSON.stringify(r),/Private|Reminder/);
  r.week[0].previous.title='Edited';a.deepEqual(state,prior);
});
test('Threshold is strict and busy days are distinct from affected tasks',()=>{
  const r=P.analyze(seed(),{today,limit:2});
  a.equal(r.busyDays,1);a.equal(r.days[0].excess,1);a.deepEqual(ids(r.busy),[3,2,1]);
  a.equal(P.analyze(seed(),{today,limit:20}).busyDays,0);
});
test('Filtered projects still resolve open prerequisites in this workspace',()=>{
  const s=seed(),r=P.analyze(s,{today,project:C.titleKey('Site')});
  a.deepEqual(ids(r.week),[3,1,5,8]);a.deepEqual(r.late,[]);
  a.equal(r.week[0].previous.id,6);a.equal(r.week[0].previous.project,'Film');
  a.deepEqual(ids(P.analyze(s,{today,project:''}).undated),[7]);
  s.tasks[5].done=true;
  a.deepEqual(ids(P.analyze(s,{today}).waiting),[5]);
});
test('Changing period never redefines today or hides undated, overdue and linked work',()=>{
  const r=P.analyze(seed(),{today,start:'2028-03-07'});
  a.deepEqual(ids(r.week),[9]);a.deepEqual(ids(r.waiting),[3,5]);
  a.deepEqual(ids(r.late),[6]);a.deepEqual(ids(r.undated),[7]);
  a.equal(P.analyze(seed(),{today,start:'2028-02-28'}).week[0].late,true);
});
test('Calendar math handles year boundaries, clock changes, empty lists and the last valid day',()=>{
  for(const [start,last] of [['2028-12-28','2029-01-03'],['2028-03-10','2028-03-16'],['1000-01-01','1000-01-07']]){
    const days=P.analyze(C.initial(),{today,start}).days;
    a.equal(days.length,7);a.equal(days[6].date,last);a.ok(days.every(d=>!d.count));
  }
  a.equal(P.analyze(C.initial(),{today,start:'9999-12-31'}).days.length,1);
});
test('Invalid dates, filters, limits, IDs, stale tasks and unchanged proposals cannot write',()=>{
  const s=seed();
  for(const limit of [0,21,NaN,'2',1.2]){
    a.throws(()=>P.analyze(s,{today,limit}),/limit/);a.throws(()=>plan(s,1,next,{limit}),/limit/);
  }
  for(const opts of [{today:'2027-02-29'},{start:'2028-02-31'},{project:42}])a.throws(()=>P.analyze(s,opts),/invalid/);
  for(const id of [0,4,10,11,'1',undefined])a.throws(()=>plan(s,id??null),/stale/);
  for(const due of ['','2027-02-29','2028-2-1',null])a.throws(()=>plan(s,1,due),/date/);
  a.throws(()=>plan(s,3,today),/same/);a.throws(()=>plan({...s,revision:Number.MAX_SAFE_INTEGER}),/invalid/);
  a.deepEqual(s,seed());
});
test('Review shows all-project counts and both dependency directions without rescheduling other tasks',()=>{
  const s=seed(),p=plan(s,3,'2028-03-06',{limit:1});
  a.equal(p.sourceCount,3);a.equal(p.targetCount,1);a.ok(p.overLimit);
  a.equal(p.previous.id,6);a.equal(p.earlierDependents,1);a.equal(p.late,false);
  a.throws(()=>{p.due=today},TypeError);a.throws(()=>{p.previous.title='X'},TypeError);
  a.ok(plan(s,3,'2028-02-28').late);a.deepEqual(s,seed());
  const expected=seed();expected.tasks[2].work.due=p.due;expected.revision++;
  a.deepEqual(p.apply(s,stamp),expected);a.deepEqual(s,seed());
});
test('Date only preserves legacy spelling and started state without opting into history',()=>{
  const s=seed(),p=plan(s,7);a.equal(p.tracked,false);a.equal(p.from,'');a.equal(p.sourceCount,0);
  const dated=p.apply(s,stamp);
  a.deepEqual(dated.tasks[6],{...s.tasks[6],work:{project:'',due:next,started:false}});
  a.ok(!Object.hasOwn(dated,'workHistory'));a.ok(plan(s,1).apply(s,stamp).tasks[0].work.started);
  a.equal(plan(s).apply(s,stamp).tasks[2].work.project,'site');
});
test('Opt-in history undoes a date and restores a task with no original work metadata',()=>{
  const s={...seed(),workHistory:[],workStepHistory:[]};
  for(const id of [1,7]){
    const dated=plan(s,id).apply(copy(s),stamp);
    a.equal(dated.workHistory.length,1);a.equal(dated.workHistory[0].source,'board');
    const back=H.undo(dated,dated.revision).apply(dated,stamp);
    a.deepEqual(back.tasks,s.tasks);a.deepEqual(back.workStepHistory,[]);
    a.deepEqual(back.workChecklists,s.workChecklists);a.deepEqual(back.workNotes,s.workNotes);
  }
});
test('A changed snapshot, duplicate confirmation or local midnight invalidates review',()=>{
  const s=seed(),p=plan(s),dated=p.apply(s,stamp),changed=copy(s);
  changed.workNotes[0].text='Other';
  for(const state of [dated,changed,{...s,revision:8}])a.throws(()=>p.apply(state,stamp),/stale/);
  a.throws(()=>p.apply(s,new Date(2028,2,1,0).valueOf()),/stale/);
  a.throws(()=>p.apply(s,NaN),/stale/);a.deepEqual(s,seed());
});
test('History damage still allows read-only analysis and prevents new entries',()=>{
  for(const damage of [{workHistory:[{}]},{workStepHistory:[]}]){
    const s={...seed(),...damage};a.equal(P.analyze(s,{today}).week.length,5);
    a.throws(()=>plan(s),/history/);
  }
  const invalid=seed();invalid.workNotes[0].requires=5;
  a.throws(()=>P.analyze(invalid),/invalid/);a.throws(()=>plan(invalid),/invalid/);
});
test('Bounded history signals eviction and recurring reminders retain their original schedule',()=>{
  let s={...C.initial(),workHistory:[]};
  s=R.plan(s,{title:'Rounds',project:'Site',frequency:'daily',start:next,end:'2028-03-02',time:'12:00'},{now:stamp}).apply(s,stamp);
  const moved=plan(s,1,today).apply(s,stamp);
  a.deepEqual(moved.workBatches,s.workBatches);a.deepEqual(moved.reminders,s.reminders);
  s=moved;
  while(s.workHistory.length<H.limit){
    const p=plan(s,1,s.tasks[0].work.due===today?next:today);
    a.equal(p.evicts,false);s=p.apply(s,stamp);
  }
  const p=plan(s,1,'2028-03-05');a.equal(p.evicts,true);
  const latest=p.apply(s,stamp);
  a.equal(latest.workHistory.length,H.limit);a.equal(latest.workHistory[0].revision,s.workHistory[1].revision);
});
test('Backup preflight protects limits and workspace identity without introducing a format',()=>{
  const s={...seed(),workHistory:[]},dated=plan(s,1,next,{space:area}).apply(s,stamp);
  const raw=B.encode(dated,stamp,'work',area);
  a.equal(JSON.parse(raw).version,6);a.doesNotMatch(raw,/History|threshold|sourceCount/);
  a.doesNotThrow(()=>B.preview(C.initial(),raw,'work',area));
  a.throws(()=>B.preview(C.initial(),raw,'work',null),/workspace/);
  a.throws(()=>plan(s,1,next,{space:{name:'Bad'}}),/workspace/);
  const large={...C.initial(),nextId:5002,tasks:Array.from({length:5001},(_,i)=>task(i+1,''))};
  a.throws(()=>plan(large,1),/large/);
});
test('Portable workload shares the Work board and cannot request storage, APIs or microphone',async()=>{
  const {buildWork,buildWorkload}=await import('../checks/build-pilot.mjs');
  const html=await buildWorkload();
  a.ok(html.includes('<body data-start="workload">'));
  a.ok(html.replace('<body data-start="workload">','<body>')===await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/localStorage|sessionStorage|getUserMedia|fetch\(|innerHTML|<script src=/);
});
