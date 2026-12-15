'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const C=require('../web/commands'),W=require('../web/work'),H=require('../web/task-history');
const B=require('../web/backup'),R=require('../web/recurrence'),G=require('../web/batches');
const T=require('../web/task-reminders');
const today='2028-02-28',date='2028-02-29',at=(d,t)=>Date.parse(d+'T'+t+':00');
const now=at(today,'09:00'),target=at(date,'10:00');
const space={id:'cb376a7c-94b1-45b8-91e9-af5f021c501f',name:'Studio'};
function seed(reminders=[]){
  return {revision:8,nextId:12+reminders.length,workHistory:[],
    tasks:[{id:10,title:'İş gözden geçir',done:false,work:{project:'Studio',started:true,due:date}},
      {id:11,title:'Second',done:false}],
    reminders:reminders.map(([title,at],i)=>({title,at,id:12+i}))};
}
const plan=(s,id=10,time='10:00',day=date,opts={})=>T.plan(s,id,{date:day,time},{now,...opts});

test('Review one saved task by ID, then add only a standard independent reminder',()=>{
  const s=seed(),before=structuredClone(s),q=plan(s);
  a.deepEqual(s,before);a.equal(q.id,10);a.equal(q.title,s.tasks[0].title);a.equal(q.at,target);
  a.equal(q.conflicts,0);a.equal(q.duplicate,false);a.deepEqual(q.suggestions,[]);
  a.throws(()=>q.at=now,TypeError);a.throws(()=>q.suggestions.push('10:10'),TypeError);
  const next=q.apply(structuredClone(s),now+1);
  a.deepEqual(next,{...s,revision:9,nextId:13,reminders:[{id:12,title:s.tasks[0].title,at:target}]});
  a.deepEqual(s,before);a.equal(H.inspect(next),'on');a.throws(()=>q.apply(next,now+1),/stale/);
  const changed=W.plan(next,{title:'Revised',project:'',status:'done',due:'',id:10}).apply(next);
  a.deepEqual(W.remove(changed,10).apply(changed).reminders,next.reminders);
});
test('Recover a skipped date without creating tasks or claiming it in the old plan receipt',()=>{
  const s={...C.initial(),workHistory:[]},input={title:'Visit',project:'',start:today,end:date,time:'10:00',frequency:'daily'};
  const batch=R.plan(s,input,{now}).withReminder(date,false,now).apply(s,now);
  a.equal(R.plan(batch,input,{now}).count,0);
  const task=batch.tasks[1],next=plan(batch,task.id).apply(batch,now);
  a.deepEqual(next.workBatches,batch.workBatches);a.deepEqual(next.workHistory,batch.workHistory);
  const [group]=G.list(next);
  a.deepEqual(group.rows.map(r=>r.alarm),[2,null]);
  const undo=G.plan(next,group.first,[1,3],true).apply(next,now);
  a.deepEqual(undo.tasks,[]);a.deepEqual(undo.reminders,[{id:4,title:task.title,at:target}]);
});
test('No guessing by title, including tasks without a deadline and IDs from other lists',()=>{
  const s=seed([['Reserved',target]]);
  for(const id of [1,'10',null,12,0,NaN,{},[10]])a.throws(()=>plan(s,id),/task/);
  s.tasks[0].done=true;a.throws(()=>plan(s),/task/);
  delete s.workHistory;
  const q=plan(s,11);a.equal(q.title,'Second');a.equal(q.afterDue,false);
  const next=q.apply(s,now);a.equal(next.tasks[1].work,undefined);a.equal(H.inspect(next),'off');
});
test('Duplicate within the same minute blocks approval even with seconds, accents or extra spaces',()=>{
  const s=seed([['  IS   gozden  GECIR ',target+59999],['Different',target+1]]);
  const q=plan(s);a.equal(q.duplicate,true);a.equal(q.conflicts,2);
  a.deepEqual(q.suggestions,['10:15','09:45','10:30']);
  a.throws(()=>q.apply(s,now),/duplicate/);a.equal(s.reminders.length,2);
  const revised=plan(s,10,q.suggestions[0]);
  a.equal(revised.duplicate,false);a.equal(revised.conflicts,0);
  a.deepEqual(revised.apply(s,now).reminders.slice(0,2),s.reminders);
});
test('Other reminders in the same minute warn, nearby options stay on the selected day',()=>{
  const s=seed([['Busy',target],['Busy',target+900000],['Busy',target-900000]]);
  const q=plan(s);a.equal(q.conflicts,1);a.deepEqual(q.suggestions,['10:30','09:30','10:45']);
  a.equal(q.apply(s,now).reminders.length,4);
  for(const [time,expected] of [['00:00',['00:15','00:30','00:45']],['23:59',['23:44','23:29','23:14']]]){
    a.deepEqual(plan(seed([['Busy',at(date,time)]]),10,time).suggestions,expected);
  }
  const full=seed(Array.from({length:17},(_,i)=>['Slot',target+(i-8)*900000]));
  a.deepEqual(plan(full).suggestions,[]);
  a.deepEqual(plan(seed([['Busy',now+60000]]),10,'09:01',today).suggestions,['09:16','09:31','09:46']);
});
test('Matching future names are advisory only, sorted and separate from exact-minute checks',()=>{
  const s=seed([['Second',target+60000],['SECOND',now-1],['Second',target-1],['Other',target]]);
  const q=plan(s,11);a.equal(q.duplicate,false);a.deepEqual(q.matching,[target-1,target+60000]);
  a.throws(()=>q.matching.reverse(),TypeError);
  a.equal(q.apply(s,now).reminders.length,5);
});
test('Closed dates and dates after the deadline warn without editing the calendar or task',()=>{
  const s=seed(),day='2028-03-01';
  s.workCalendar={week:[1,2,3,4,5,6,7],closed:[day]};
  const q=plan(s,10,'12:15',day);a.equal(q.afterDue,true);a.equal(q.closed,true);
  a.equal(plan(s).afterDue,false);a.equal(plan(s).closed,false);
  a.deepEqual(q.apply(s,now).workCalendar,s.workCalendar);
  s.workCalendar={week:[],closed:[]};a.equal(plan(s).closed,null);
});
test('Reject malformed wall times, dates and clocks, including the current minute',()=>{
  const s=seed();
  for(const time of ['9:00','12:60','24:00','00:00:00','10:00Z','',1,null,{},['10:00']])
    a.throws(()=>plan(s,10,time),/time/);
  for(const day of ['2028-02-30','2027-02-29','2028-1-01','',date+'Z',null,[date]])
    a.throws(()=>plan(s,10,'11:00',day),/date/);
  for(const stamp of [NaN,null,Infinity,Number.MAX_SAFE_INTEGER,-1])
    a.throws(()=>plan(s,10,'10:00',date,{now:stamp}),/invalid/);
  for(const time of ['08:59','09:00'])a.throws(()=>plan(s,10,time,today),/past/);
});
test('Clock changes, midnight rollover, elapsed targets and invalid stamps retire the preview',()=>{
  const s=seed(),q=plan(s);
  for(const stamp of [now-1,NaN,Infinity,at(date,'00:00'),target])a.throws(()=>q.apply(s,stamp),/stale/);
  const near=plan(s,10,'09:01',today);
  a.equal(near.apply(s,now+59999).reminders.length,1);a.throws(()=>near.apply(s,now+60000),/stale/);
});
test('A second tab, rename, removal, completion, changed calendar or unrelated change requires new review',()=>{
  const s=seed(),q=plan(s);
  for(const mutate of [x=>x.tasks[0].done=true,x=>x.tasks.shift(),x=>x.tasks[0].title='Changed',
    x=>x.tasks[1].title='New',x=>x.revision++,x=>x.workCalendar={week:[1],closed:[]},
    x=>x.reminders.push({id:x.nextId++,title:'New',at:target})]){
    const latest=structuredClone(s);mutate(latest);
    const copy=structuredClone(latest);a.throws(()=>q.apply(latest,now),/stale/);a.deepEqual(latest,copy);
  }
});
test('Respect backup capacity, safe IDs and corrupted history before offering approval',()=>{
  for(const s of [{...seed(),nextId:Number.MAX_SAFE_INTEGER},{...seed(),revision:Number.MAX_SAFE_INTEGER},
    {...seed(),workHistory:[{}]},{...seed(),reminders:[{}]}])a.throws(()=>plan(s),/invalid/);
  const full=seed(Array.from({length:4998},()=>['Existing',target+60000]));
  a.ok(B.encode(full,now,'work'));a.throws(()=>plan(full),/large/);
  a.throws(()=>plan(seed(),10,'10:00',date,{space:{...space,id:'bad'}}),/workspace/);
});
test('Preserve notes and lists through scoped backup, reject another area, reimport once',()=>{
  const s=seed();s.workNotes=[{id:10,text:'Note',priority:'normal',requires:11}];
  s.workChecklists=[{id:10,items:[{title:'Review',done:false}]}];
  const next=plan(s,10,'10:00',date,{space}).apply(s,now);
  const text=B.encode(next,now,'work',space);
  a.equal(JSON.parse(text).version,6);
  a.throws(()=>B.preview(C.initial(),text,'personal'),/profile/);
  a.throws(()=>B.preview(C.initial(),text,'work',{...space,name:'Other'}),/workspace/);
  const restored=B.preview(C.initial(),text,'work',space).apply(C.initial());
  a.equal(B.encode(restored,now,'work',space),text);
  a.deepEqual(B.preview(restored,text,'work',space).apply(restored),restored);
});
test('Reject a DST gap, preserve the first occurrence at fall-back and recheck the zone on apply',()=>{
  const code="const a=require('node:assert/strict'),T=require("+JSON.stringify(require.resolve('../web/task-reminders'))+");"+
    "const s="+JSON.stringify(seed())+",now=Date.parse('2028-03-10T08:00:00');"+
    "a.throws(()=>T.plan(s,10,{date:'2028-03-12',time:'02:15'},{now}),/gap/);"+
    "const q=T.plan(s,10,{date:'2028-11-05',time:'01:30'},{now});"+
    "a.equal(q.at,Date.parse('2028-11-05T01:30:00-04:00'));"+
    "process.env.TZ='America/Chicago';a.throws(()=>q.apply(s,now),/stale/);";
  execFileSync(process.execPath,['-e',code],{env:{...process.env,TZ:'America/New_York'}});
});
