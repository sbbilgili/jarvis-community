'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),A=require('../web/work-calendar.js');
const K=require('../web/calendar.js'),P=require('../web/workload.js'),B=require('../web/backup.js');
const H=require('../web/task-history.js'),W=require('../web/work.js');
const today='2028-02-28',day=i=>K.shift(today,i),stamp=new Date(2028,1,28,12).valueOf();
const area={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const other={...area,id:'cb376a7c-94b1-45b8-91e9-af5f021c502e'};
const task=(id,due,done=false,project='Task project')=>({id,title:'Private '+id,done,work:{due,project,started:id===1}});
const base=()=>({revision:2,nextId:7,tasks:[task(1,''),task(2,today),task(3,day(1),false,'Offsite'),task(4,day(1),true),task(5,day(17))],
  reminders:[{id:6,title:'Alarm',at:stamp}],workHistory:[],workStepHistory:[],
  workNotes:[{id:2,requires:null,priority:'high',text:'Body'}],
  workChecklists:[{id:2,items:[{title:'Secret',done:false}]}]});
const prefs=()=>({week:[1,3,4,5,6],closed:[today,day(17)]});
const copy=s=>JSON.parse(JSON.stringify(s));
const save=(s=base(),v=prefs())=>A.plan(s,v).apply(s);
const suggest=(s,opts={})=>P.suggest(s,1,{today,...opts});
const dates=r=>r.options.map(o=>o.date);

test('Missing preferences preserve all seven days, including a Sunday in a legacy workspace',()=>{
  const s=C.initial();a.equal(A.read(s),A.defaults);
  for(let i=0;i<7;i++)a.equal(A.isClosed(A.defaults,day(i)),false);
  a.deepEqual(P.analyze(base(),{today}).closed,[]);
  a.throws(()=>A.plan(s,A.defaults),/same/);a.deepEqual(s,C.initial());
});
test('ISO weekdays, year boundaries and leap-day exceptions are interpreted as calendar dates',()=>{
  const cal={week:[2,7],closed:['2028-02-29']};
  for(const [date,closed] of [['2028-02-29',true],['2028-03-05',false],['2028-03-12',false],
    ['2028-03-14',false],['2028-12-31',false],['2029-01-01',true]])a.equal(A.isClosed(cal,date),closed,date);
  a.throws(()=>A.isClosed(cal,'2029-02-29'),/calendar/);
});
test('Review snapshots are detached and immutable. Committing changes preferences and revision only',()=>{
  const s=base(),v=prefs(),p=A.plan(s,v);
  a.equal(p.affected,3);a.equal(p.before,A.defaults);
  v.week.pop();v.closed[0]='2030-01-01';a.deepEqual(p.after,prefs());
  a.throws(()=>p.after.week.pop(),TypeError);a.throws(()=>{p.after.closed[0]=today},TypeError);
  a.deepEqual(s,base());const next=p.apply(copy(s));
  a.deepEqual(next,{...s,revision:3,workCalendar:prefs()});
  a.throws(()=>A.plan(next,prefs()),/same/);a.deepEqual(s,base());
});
test('Reset drops only calendar settings and task history stays available',()=>{
  const s=save(),moved=P.plan(s,2,day(3),{today}).apply(s,stamp);
  const reset=save(moved,A.defaults);
  a.equal(Object.hasOwn(reset,'workCalendar'),false);a.equal(reset.workHistory.length,1);
  const old=H.undo(reset,moved.revision).apply(reset,stamp);
  a.deepEqual(old.tasks,base().tasks);a.equal(A.read(old),A.defaults);
});
test('Same revision edits, replay, invalid revision and damaged history cannot pass review',()=>{
  const s=base(),p=A.plan(s,prefs()),changed=copy(s);
  changed.tasks[0].title='Other';
  for(const next of [changed,{...s,workCalendar:prefs()},p.apply(s),{...s,revision:9}])a.throws(()=>p.apply(next),/stale/);
  a.throws(()=>A.plan({...s,revision:Number.MAX_SAFE_INTEGER},prefs()),/invalid/);
  a.throws(()=>A.plan({...s,workHistory:[{}]},prefs()),/history/);
});
test('Invalid days, unsorted duplicates, sparse arrays and unknown keys are rejected',()=>{
  for(const week of [[],[1,1],[7,6],[0],[8],[1.1],['1'],[null],Array(2),true,null])
    a.throws(()=>save(base(),{week,closed:[]}),/calendar/);
  for(const closed of [false,'',Array(3),[today,today],[day(1),today],['2027-02-29'],['2028-01-01T00:00:00Z'],[3]])
    a.throws(()=>save(base(),{week:[1],closed}),/calendar/);
  for(const v of [null,{week:[1]},[],{...prefs(),token:'no'},JSON.parse('{"week":[2],"closed":[],"__proto__":{}}')])
    a.throws(()=>save(base(),v),/calendar/);
});
test('Up to 366 unique closures fit a settings backup and cannot be silently truncated',()=>{
  const closed=Array.from({length:366},(_,i)=>new Date(Date.UTC(2028,0,i+1)).toISOString().slice(0,10));
  const s=save(base(),{week:[1],closed}),file=A.encode(s,area);
  a.ok(Buffer.byteLength(file)<A.maxBytes);a.deepEqual(A.decode(file,area).closed,closed);
  a.throws(()=>save(base(),{week:[1],closed:[...closed,'2029-01-01']}),/calendar/);
});
test('Unreadable preferences leave tasks visible, suppress advice and require an explicit repair',()=>{
  const s={...base(),workCalendar:{week:[0],closed:[]}};
  a.ok(C.valid(s));a.equal(A.read(s),null);
  a.throws(()=>suggest(s),/calendar/);a.throws(()=>A.encode(s),/calendar/);
  a.equal(P.analyze(s,{today}).week.length,2);a.equal(W.board(s,{today}).counts.open,4);
  const repair=A.plan(s,A.defaults);a.equal(repair.before,null);a.equal(A.read(s),null);
  a.deepEqual(repair.apply(s),{...base(),revision:3});
});
test('Closed-day filter spans all dates and respects project scope without counting completed work',()=>{
  const s=save(),all=P.analyze(s,{today});
  a.deepEqual(all.closed.map(row=>row.id),[2,3,5]);
  a.deepEqual(P.analyze(s,{today,project:'offsite'}).closed.map(row=>row.id),[3]);
  a.deepEqual(all.days.map(x=>x.count),[1,1,0,0,0,0,0]);
  a.deepEqual(P.analyze(s,{today,start:day(7)}).closed,all.closed);
});
test('Suggestions intersect working days, closures and optional weekday filter',()=>{
  const s=save(base(),{week:[1,2,6,7],closed:[day(1),day(6)]});
  a.deepEqual(dates(suggest(s)),[day(5),day(7),day(8)]);
  a.deepEqual(dates(suggest(s,{weekdaysOnly:true})),[day(7),day(8),today]);
  const weekends=save(base(),{week:[6,7],closed:[]});
  a.equal(suggest(weekends,{weekdaysOnly:true}).reason,'weekend');
  a.equal(suggest(weekends).options[0].date,day(5));
});
test('A fully closed window is distinguished from a full workload and a missing linked date',()=>{
  const s=save(base(),{week:[1],closed:[today,day(7)]});
  a.equal(suggest(s).reason,'closed');a.deepEqual(suggest(s).options,[]);
  s.workNotes.push({id:1,requires:2,priority:'normal',text:''});
  s.tasks[1].work.due='';a.equal(suggest(s).reason,'missing');
  const limited=save(base(),{week:[1],closed:[day(7)]});
  a.equal(suggest(limited,{limit:1}).reason,'full');
});
test('A closure cannot relax predecessor or dependent bounds or move other tasks',()=>{
  const s=save(base(),{week:[1,2,3,4,5,6,7],closed:[day(2),day(3)]});
  s.tasks[4].work.due=day(4);
  s.workNotes.push({id:1,requires:3,text:'',priority:'high'},{id:5,requires:1,text:'',priority:'normal'});
  a.equal(suggest(s).reason,'closed');
  const unblocked=save(s,{week:[1,2,3,4,5],closed:[day(3)]});
  a.deepEqual(dates(suggest(unblocked)),[day(2)]);a.deepEqual(s.tasks,unblocked.tasks);
});
test('Manual scheduling on a closed day remains a separate review and old previews become stale',()=>{
  const s=base(),p=P.plan(s,1,today,{today}),updated=save(s);
  a.throws(()=>p.apply(updated,stamp),/stale/);
  const moved=P.plan(updated,1,today,{today}).apply(updated,stamp);
  a.equal(moved.tasks[0].work.due,today);a.deepEqual(moved.workCalendar,prefs());
  a.deepEqual(moved.reminders,s.reminders);a.equal(moved.workHistory.length,1);
});
test('Settings file omits task, history, reminder, note, name and project content',()=>{
  const s=save(),file=A.encode(s,area);
  a.doesNotMatch(file,/Studio|Private|Task project|Offsite|Alarm|Body|Secret|History|revision/);
  a.deepEqual(JSON.parse(file),{format:'jarvis-community-work-calendar',version:1,workspace:area.id,calendar:prefs()});
  a.deepEqual(A.decode(file,area),prefs());a.deepEqual(A.decode(A.encode(base())),A.defaults);
});
test('Named and default backups enforce scope and never accept a task file',()=>{
  const s=save(),raw=A.encode(s,area),main=A.encode(s);
  for(const wrong of [null,other,{name:'Bad'}])a.throws(()=>A.decode(raw,wrong),/workspace/);
  a.throws(()=>A.decode(main,area),/workspace/);
  a.throws(()=>A.encode(s,{}),/workspace/);
  a.throws(()=>A.decode(B.encode(s,stamp,'work',area),area),/file/);
  a.throws(()=>B.preview(C.initial(),raw,'work',area));
});
test('Corrupt files, extra data and oversized UTF-8 input are rejected before application',async()=>{
  const file=JSON.parse(A.encode(save()));
  for(const fake of [{...file,format:'unknown'},{...file,version:2},{...file,tasks:[]},{...file,calendar:{...prefs(),x:0}},null])
    a.throws(()=>A.decode(JSON.stringify(fake)));
  a.throws(()=>A.decode('{'),/file/);a.throws(()=>A.decode('ü'.repeat(4100)),/size/);
  await a.rejects(A.fromFile(new Blob([new Uint8Array([255])])));await a.rejects(A.fromFile(new Blob([])),/size/);
  await a.rejects(A.fromFile({size:1,arrayBuffer:async()=>new ArrayBuffer(2)}),/size/);
  await a.rejects(A.fromFile({size:8193,arrayBuffer:()=>a.fail('read')}),/size/);
  a.deepEqual(await A.fromFile(new Blob([JSON.stringify(file)])),prefs());
});
test('Task backups keep v6, retain existing target preferences and never transfer calendars',()=>{
  const s=save(),text=B.encode(s,stamp,'work',area);
  a.equal(JSON.parse(text).version,6);a.doesNotMatch(text,/workCalendar|closed|week/);
  a.equal(B.encode(base(),stamp,'work',area),text);
  const recovered=B.recover(text).state;a.equal(A.read(recovered),A.defaults);
  const target=save(C.initial(),{week:[3],closed:[]});
  const loaded=B.preview(target,text,'work',area).apply(target);
  a.deepEqual(A.read(loaded),A.read(target));a.equal(loaded.tasks.length,5);
  const restored=save(loaded,A.decode(A.encode(s,area),area));a.deepEqual(A.read(restored),prefs());
  a.deepEqual(restored.tasks,loaded.tasks);
});
test('Task commands and clearing tasks leave the workspace calendar untouched',()=>{
  const s=save(),clear=C.preview(s,{kind:'clear'});
  const next=H.command(s,clear,'home',stamp).state;
  a.equal(next.tasks.length,0);a.equal(next.reminders.length,0);a.deepEqual(A.read(next),prefs());
  const added=C.apply(next,C.preview(next,{kind:'add',title:'A'}),stamp).state;
  a.deepEqual(A.read(added),prefs());
});
