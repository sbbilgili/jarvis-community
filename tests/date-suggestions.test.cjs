'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const P=require('../web/workload.js'),H=require('../web/task-history.js'),B=require('../web/backup.js');
const C=require('../web/commands.js'),K=require('../web/calendar.js');
const today='2028-02-28',stamp=new Date(2028,1,28,12).valueOf(); // Monday
const date=i=>K.shift(today,i);
const make=(id,due,project='Studio',done=false)=>({id,title:'Task '+id,done,work:{project,due,started:id===1}});
const note=(id,requires=null,priority='normal')=>({id,requires,priority,text:'Confidential note'});
function data(tasks,notes=[]){
  const s={revision:3,nextId:Math.max(0,...tasks.map(t=>t.id))+1,tasks,reminders:[]};
  if(notes.length)s.workNotes=notes;
  return s;
}
const options=(state,opts={})=>P.suggest(state,1,{today,...opts});
const dates=result=>result.options.map(o=>o.date);
const sample=()=>data([make(1,date(2)),make(2,today,'Other'),make(3,today),make(4,date(1))],[note(1)]);
const copy=s=>JSON.parse(JSON.stringify(s));

test('Advice is deterministic, immutable, detached from titles and never includes an apply method',()=>{
  const s=sample();s.workHistory=[];s.workChecklists=[{id:1,items:[{title:'Private step',done:false}]}];
  const before=copy(s),r=options(s);
  a.deepEqual(options(s),r);a.equal(r.reason,null);a.equal(r.end,date(13));
  a.equal(r.options.length,3);a.equal(r.apply,undefined);
  a.throws(()=>r.options.pop(),TypeError);a.throws(()=>{r.options[0].count=22},TypeError);
  a.throws(()=>{r.after='x'},TypeError);
  a.doesNotMatch(JSON.stringify(r),/Confidential|Private|Studio|Task |Other/);
  a.deepEqual(s,before);
});
test('High priority takes earliest eligible dates, even when a later day is empty',()=>{
  const s=sample();s.workNotes[0].priority='high';
  const r=options(s);a.equal(r.priority,'high');
  a.deepEqual(dates(r),[today,date(1),date(3)]);
  a.deepEqual(r.options.map(o=>o.count),[2,1,0]);
  a.deepEqual(r.options.map(o=>o.later),[false,false,true]);
});
test('Normal priority avoids delay first, then prefers lower counts and earlier ties',()=>{
  const s=sample();a.deepEqual(dates(options(s)),[date(1),today,date(3)]);
  delete s.workNotes;a.deepEqual(dates(options(s)),[date(1),today,date(3)]);
  s.tasks.reverse();a.deepEqual(dates(options(s)),[date(1),today,date(3)]);
});
test('Low priority favors quieter dates and identifies a delay explicitly',()=>{
  const s=sample();s.workNotes[0].priority='low';
  const r=options(s);a.deepEqual(dates(r),[date(3),date(4),date(5)]);
  a.ok(r.options.every(o=>o.later&&o.count===0));
});
test('Global daily counts include other projects, ignore completed tasks and allow exactly the threshold',()=>{
  const s=sample();s.tasks.push(make(5,date(1),'Elsewhere',true));s.nextId++;
  const r=options(s,{limit:2});
  a.equal(r.limit,2);a.deepEqual(r.options[0],{date:date(1),count:1,later:false});
  a.ok(!dates(r).includes(today));a.ok(!dates(r).includes(date(2)));
  for(const o of r.options){
    const p=P.plan(s,1,o.date,{today,limit:r.limit});
    a.equal(p.targetCount,o.count);a.equal(p.overLimit,false);
  }
});
test('A cross-project predecessor and the earliest open dependent bound the available days',()=>{
  const s=data([make(1,today),make(2,date(1),'A'),make(3,date(7)),make(4,date(4),'B'),make(5,date(2),'C',true)],
    [note(1,2),note(3,1),note(5,1),note(4,1)]);
  const r=options(s);a.equal(r.after,date(1));a.equal(r.before,date(4));
  a.deepEqual(dates(r),[date(2),date(3)]);
  s.workNotes.reverse();a.deepEqual(options(s),r);
  s.tasks[1].done=true;a.equal(options(s).after,'');
  a.deepEqual(dates(options(s)),[date(1),date(2),date(3)]);
});
test('Missing dates on open links suppress advice, while unrelated undated tasks do not',()=>{
  const s=data([make(1,today),make(2,''),make(3,''),make(4,'')],[note(1,2),note(3,1)]);
  a.equal(options(s).reason,'missing');a.equal(options(s).missing,2);a.deepEqual(dates(options(s)),[]);
  s.tasks[1].done=true;a.equal(options(s).missing,1);
  s.tasks[2].done=true;a.equal(options(s).reason,null);
  a.equal(options(s).missing,0);
});
test('Impossible boundaries, existing date only and full days have different explanations',()=>{
  const s=data([make(1,date(1)),make(2,today),make(3,date(1))],[note(1,2),note(3,1)]);
  a.equal(options(s).reason,'links');
  s.tasks[2].work.due=date(2);a.equal(options(s).reason,'current');
  const busy=data([make(1,''),...Array.from({length:14},(_,i)=>make(i+2,date(i)))]);
  a.equal(options(busy,{limit:1}).reason,'full');
  busy.tasks.pop();a.deepEqual(dates(options(busy,{limit:1})),[date(13)]);
  a.ok(!dates(options(busy,{limit:1})).includes(date(14)));
});
test('Weekdays can be selected explicitly and weekend-only windows are explained',()=>{
  const s=data([make(1,''),make(2,date(4)),make(3,date(7))],[note(1,2),note(3,1)]);
  a.deepEqual(dates(options(s)),[date(5),date(6)]);
  const r=options(s,{weekdaysOnly:true});
  a.equal(r.reason,'weekend');a.deepEqual(r.options,[]);
  s.tasks[2].work.due=date(8);
  a.deepEqual(dates(options(s,{weekdaysOnly:true})),[date(7)]);
});
test('Legacy undated and overdue tasks use today, including leap days, DST and December rollover',()=>{
  const s=data([{id:1,title:'Undated',done:false}]);
  a.deepEqual(dates(options(s)),['2028-02-28','2028-02-29','2028-03-01']);
  a.ok(options(s).options.every(o=>!o.later));
  s.tasks[0].work={due:'2027-01-01',project:'',started:false};
  for(const [start,last] of [['2028-03-10','2028-03-14'],['2028-12-29','2029-01-02']]){
    const r=options(s,{today:start,weekdaysOnly:true});a.equal(r.options[2].date,last);
    a.ok(r.options.every(o=>o.later));
  }
});
test('Advice truncates the window at the last representable day',()=>{
  const s=data([make(1,'')]);
  const r=options(s,{today:'9999-12-30'});
  a.equal(r.end,'9999-12-31');a.deepEqual(dates(r),['9999-12-30','9999-12-31']);
  s.tasks[0].work.due=r.end;a.equal(options(s,{today:r.end}).reason,'current');
});
test('Malformed states, completed tasks, damaged history and invalid preferences fail closed',()=>{
  const s=sample();
  for(const limit of [0,21,'3',0.5,NaN])a.throws(()=>options(s,{limit}),/limit/);
  for(const weekdaysOnly of [null,0,'yes'])a.throws(()=>options(s,{weekdaysOnly}),/invalid/);
  a.throws(()=>options(s,{today:'2027-02-29'}),/invalid/);
  a.throws(()=>options({...s,workHistory:[{}]}),/history/);
  a.throws(()=>P.suggest(s,'1',{today}),/stale/);
  a.throws(()=>P.suggest(s,12,{today}),/stale/);
  s.tasks[0].done=true;a.throws(()=>options(s),/stale/);
  s.workNotes[0].requires=1;a.throws(()=>options(s),/invalid/);
});
test('Advice creates no history, reminders or backup changes until a separate, current review is applied',()=>{
  const s=sample();s.workHistory=[];s.workStepHistory=[];
  s.reminders.push({id:s.nextId++,title:'Appointment',at:stamp+100000});
  const before=B.encode(s,stamp,'work'),r=options(s);
  const p=P.plan(s,1,r.options[0].date,{today});
  a.equal(B.encode(s,stamp,'work'),before);a.deepEqual(s.workHistory,[]);
  const stale=copy(s);stale.tasks[1].work.due=date(1);
  a.throws(()=>p.apply(stale,stamp),/stale/);
  a.throws(()=>p.apply(s,new Date(2028,1,29,0).valueOf()),/stale/);
  const moved=p.apply(s,stamp);a.equal(moved.workHistory.length,1);
  a.deepEqual(moved.tasks.slice(1),s.tasks.slice(1));a.deepEqual(moved.reminders,s.reminders);
  a.deepEqual(moved.workNotes,s.workNotes);a.ok(C.valid(moved));
  const undo=H.undo(moved,moved.revision).apply(moved,stamp);
  a.deepEqual(JSON.parse(B.encode(undo,stamp,'work')),JSON.parse(before));
  a.throws(()=>p.apply(moved,stamp),/stale/);
});
test('A 5000-task workspace evaluates fan-out without exposing unrelated data',()=>{
  const tasks=Array.from({length:5000},(_,i)=>make(i+1,i===0?'':date(7)));
  const s=data(tasks,tasks.slice(1).map(t=>note(t.id,1)));
  const r=options(s);
  a.equal(r.before,date(7));a.deepEqual(dates(r),[today,date(1),date(2)]);
  a.ok(JSON.stringify(r).length<500);
});
test('Completed predecessors break the chain and only direct open links affect the bounds',()=>{
  const s=data([make(1,today),make(2,date(2),'Site',true),make(3,'')],[note(1,2),note(2,3)]);
  a.deepEqual(dates(options(s)),[date(1),date(2),date(3)]);
  s.tasks[1].done=false;
  a.deepEqual(dates(options(s)),[date(3),date(4),date(5)]);
});
test('Manual review remains available when strict suggestions find no date',()=>{
  const s=data([make(1,''),make(2,''),make(3,today)],[note(1,2),note(3,1)]);
  a.equal(options(s).reason,'missing');
  const plan=P.plan(s,1,date(1),{today});
  a.equal(plan.previous.id,2);a.equal(plan.earlierDependents,1);a.equal(s.tasks[0].work.due,'');
});
