'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const T=require('../web/task-reminders'),R=require('../web/recurrence'),B=require('../web/backup');
const C=require('../web/commands'),G=require('../web/batches');
const today='2028-02-28',date='2028-02-29';
const at=(day,time)=>Date.parse(day+'T'+time);
const now=at(today,'09:00'),original=at(date,'10:00:25.679'),target=at(date,'11:00');
const space={id:'cb376a7c-94b1-45b8-91e9-af5f021c501f',name:'Studio'};
const seed=()=>({revision:4,nextId:10,tasks:[{id:2,title:'Review',done:false}],workHistory:[],
  reminders:[{id:8,title:'Review',at:original},{id:3,title:'Review',at:original+3600000*2}]});
const move=(s,time='11:00',day=date,opts={})=>T.move(s,8,{time,date:day},{now,...opts});
test('Reschedule by reminder ID. Keep order, other matching titles, tasks, next ID and history intact',()=>{
  const s=seed(),copy=structuredClone(s),p=move(s);
  a.equal(p.previous,original);a.equal(p.at,target);a.equal(p.id,8);a.equal(p.title,'Review');
  a.deepEqual(p.matching,[s.reminders[1].at]);a.equal(p.conflicts,0);
  a.throws(()=>p.at=now,TypeError);a.throws(()=>p.suggestions.push('11:50'),TypeError);
  const next=p.apply(structuredClone(s),now);
  copy.revision++;copy.reminders[0].at=target;a.deepEqual(next,copy);a.deepEqual(s,seed());
  a.throws(()=>p.apply(next,now),/stale/);
});
test('A second reviewed change restores the exact original milliseconds and consumes no IDs',()=>{
  const s=seed(),p=move(s),next=p.apply(s,now);
  const undo=p.undo(JSON.parse(JSON.stringify(next)),now+1);
  a.equal(undo.at,original);a.equal(undo.previous,target);a.equal(undo.undo,undefined);
  a.equal(next.reminders[0].at,target);a.throws(()=>undo.apply(next,now),/stale/);
  const back=undo.apply(next,now+2);
  a.deepEqual(back,{...s,revision:s.revision+2});a.throws(()=>undo.apply(back,now+2),/stale/);
});
test('Ignore the selected reminder, block normalized duplicate minutes and retain other conflicts',()=>{
  const s=seed();s.reminders[1]={id:3,title:' RÉVIEW ',at:target+59999};
  const q=move(s);a.equal(q.conflicts,1);a.ok(q.duplicate);a.equal(q.undo,undefined);
  a.throws(()=>q.apply(s,now),/duplicate/);
  s.reminders[1].title='Other';
  const p=move(s);a.equal(p.duplicate,false);a.equal(p.conflicts,1);
  a.deepEqual(p.suggestions,['11:15','10:45','11:30']);
  a.equal(p.apply(s,now).reminders[1].at,target+59999);
  s.reminders[1].at=original+900000;
  a.deepEqual(move(s,'10:15').suggestions,['10:30','10:45','09:45']);
});
test('Never guess a reminder by task ID, title or string. Reject a no-op even with original seconds',()=>{
  const s=seed();
  for(const id of [2,10,'8','Review',null,[8],{},NaN])a.throws(()=>T.move(s,id,{date,time:'11:00'},{now}),/reminder/);
  a.throws(()=>move(s,'10:00'),/same/);
  for(const t of ['24:00','1:00','11:00:25','',false,[]])a.throws(()=>move(s,t),/time/);
  for(const day of ['2028-02-30','2028-02-2',null,[]])a.throws(()=>move(s,'10:00',day),/date/);
  a.throws(()=>move(s,'09:00',today),/past/);
});
test('An overdue reminder may move forward but cannot be restored into the past',()=>{
  const s=seed();s.reminders[0].at=now-1;
  const p=move(s);a.equal(p.undo,undefined);a.equal(p.apply(s,now).reminders[0].at,target);
  s.reminders[0].at=now+1000;
  const q=move(s),next=q.apply(s,now),undo=q.undo(next,now);
  a.throws(()=>q.undo(next,now+1000),/stale/);a.throws(()=>undo.apply(next,now+1000),/stale/);
});
test('Do not silently recreate original duplicates or assume title ownership',()=>{
  const s=seed();s.reminders[1].at=original+1000;
  const p=move(s);a.equal(p.undo,undefined);a.equal(p.duplicate,false);
  s.reminders[1].title='Different';
  const q=move(s),next=q.apply(s,now);
  const undo=q.undo(next,now);a.equal(undo.conflicts,1);
  a.deepEqual(undo.apply(next,now).reminders,s.reminders);
});
test('Reject in-place mutations, another writer, clock rollback, midnight and expiry',()=>{
  const s=seed(),p=move(s),next=p.apply(s,now),undo=p.undo(next,now);
  for(const change of [x=>x.reminders.reverse(),x=>x.tasks[0].done=true,x=>x.revision++,
    x=>x.reminders[0].title='Other',x=>x.reminders[1].at++,x=>x.reminders.shift()]){
    const old=structuredClone(s),modified=structuredClone(next);change(old);change(modified);
    a.throws(()=>p.apply(old,now),/stale/);a.throws(()=>p.undo(modified,now),/stale/);
    a.throws(()=>undo.apply(modified,now),/stale/);
  }
  for(const stamp of [now-1,NaN,at(date,'00:00'),target])a.throws(()=>p.apply(s,stamp),/stale/);
  const soon=move(s,'09:01',today);a.throws(()=>soon.apply(s,now+60000),/stale/);
});
test('Closed-day warnings and backup validation survive the same workspace round trip',()=>{
  const s=seed();s.workCalendar={week:[1,2,3,4,5,6,7],closed:[date]};
  s.workNotes=[{id:2,text:'Test',priority:'high',requires:null}];
  s.workChecklists=[{id:2,items:[{title:'Step',done:false}]}];
  const p=move(s,'11:00',date,{space});a.equal(p.closed,true);a.equal(p.afterDue,false);
  const next=p.apply(s,now),text=B.encode(next,now,'work',space);
  a.equal(JSON.parse(text).version,6);
  a.equal(B.encode(B.recover(text).state,now,'work',space),text);
  a.throws(()=>B.preview(C.initial(),text,'work',null),/workspace/);
  a.throws(()=>move(s,'11:00',date,{space:{...space,id:'bad'}}),/workspace/);
  a.throws(()=>move({...s,workHistory:[{}]}),/invalid/);
  a.throws(()=>move({...s,revision:Number.MAX_SAFE_INTEGER}),/invalid/);
});
test('At capacity a move still uses one slot, and no new ID is needed',()=>{
  const s=seed();s.nextId=Number.MAX_SAFE_INTEGER;
  for(let i=0;i<4997;i++)s.reminders.push({id:12+i,title:'Old',at:now-1});
  const p=move(s);a.equal(p.apply(s,now).reminders.length,4999);
  s.reminders.push({id:8000,title:'Extra',at:now});a.throws(()=>move(s),/large/);
});
test('Undoing a recurring batch keeps a moved alarm. Exact restoration recovers the original match',()=>{
  const s={...C.initial(),workHistory:[]};
  const batch=R.plan(s,{title:'Visit',project:'',start:today,end:date,time:'10:00',frequency:'daily'},{now}).apply(s,now);
  const p=T.move(batch,4,{date,time:'11:00'},{now}),moved=p.apply(batch,now);
  a.deepEqual(moved.workBatches,batch.workBatches);
  const undoGroup=x=>G.plan(x,G.list(x)[0].first,[1,3],true).apply(x,now);
  a.deepEqual(undoGroup(moved).reminders,[{id:4,title:'Visit · '+date,at:target}]);
  const restored=p.undo(moved,now).apply(moved,now);
  a.deepEqual(undoGroup(restored).reminders,[]);
});
test('Reject nonexistent times, recheck time zone and restore the second instant of a repeated hour',()=>{
  const js="const a=require('node:assert/strict'),T=require("+JSON.stringify(require.resolve('../web/task-reminders'))+");"+
    "const s="+JSON.stringify(seed())+",now=Date.parse('2028-03-10T08:00:00');"+
    "s.reminders[0].at=Date.parse('2028-11-05T01:30:04.111-05:00');"+
    "a.throws(()=>T.move(s,8,{date:'2028-03-12',time:'02:30'},{now}),/gap/);"+
    "const p=T.move(s,8,{date:'2028-11-05',time:'03:30'},{now}),n=p.apply(s,now);"+
    "const u=p.undo(n,now);a.deepEqual(u.apply(n,now).reminders,s.reminders);"+
    "process.env.TZ='America/Chicago';a.throws(()=>p.apply(s,now),/stale/);a.throws(()=>u.apply(n,now),/stale/);";
  execFileSync(process.execPath,['-e',js],{env:{...process.env,TZ:'America/New_York'}});
});
