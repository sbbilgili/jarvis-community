'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const C=require('../web/commands'),R=require('../web/recurrence'),Load=require('../web/workload');
const Groups=require('../web/batches'),Backup=require('../web/backup'),Spaces=require('../web/spaces');
const d1='2028-02-28',d2='2028-02-29',d3='2028-03-01';
const at=(day,time='10:00')=>Date.parse(day+'T'+time+':00');
const now=at(d1,'08:00');
const rule={title:'Review',project:'Studio',start:d1,end:d3,frequency:'daily',time:'10:00'};
function seed(times=[at(d1)+59999,at(d2),at(d2,'10:15'),at(d3)]){
  return {...C.initial(),workHistory:[],nextId:times.length+1,
    reminders:times.map((at,i)=>({id:i+1,title:'Private '+i,at}))};
}
const plan=(s,fields={})=>R.plan(s,{...rule,...fields},{now});

test('Fill only remaining conflicts and compare all changes in calendar order',()=>{
  const s=seed(),old=structuredClone(s),p=plan(s),manual=p.withTime(d3,'10:30',now);
  a.equal(p.suggestedCount,3);a.equal(manual.suggestedCount,2);
  const draft=manual.withSuggestions(now);
  a.deepEqual(draft.timeChanges,[
    {due:d1,from:'10:00',to:'10:15'},{due:d2,from:'10:00',to:'09:45'},{due:d3,from:'10:00',to:'10:30'}]);
  a.equal(draft.rows[2],manual.rows[2]);a.equal(draft.suggestedCount,0);
  a.deepEqual(s,old);a.deepEqual(p.changes,{});a.deepEqual(manual.changes,{[d3]:'10:30'});
  a.equal(Load.previewPlan(s,draft.rows).collisionDays,0);
  a.deepEqual(draft.apply(s,now),manual.withTime(d1,'10:15',now).withTime(d2,'09:45',now).apply(s,now));
});
test('Comparison rows are immutable and disclose only the date and the two times',()=>{
  const q=plan(seed()).withSuggestions(now);
  a.throws(()=>q.timeChanges.pop(),TypeError);a.throws(()=>q.timeChanges[0].to='12:30',TypeError);
  a.doesNotMatch(JSON.stringify(q.timeChanges),/Private|Studio|Review/);
  a.equal(q.rows[0].at,at(d1,'10:15'));
});
test('Restoring any date updates the comparison, restoring all reproduces the original approval',()=>{
  const s=seed(),p=plan(s),q=p.withSuggestions(now),r=q.withTime(d2,'10:00',now);
  a.deepEqual(r.timeChanges.map(x=>x.due),[d1,d3]);a.equal(r.suggestedCount,1);
  a.deepEqual(r.withSuggestions(now).rows,q.rows);
  const reset=r.restoreTimes(now+1);
  a.deepEqual(reset.timeChanges,[]);a.deepEqual(reset.changes,{});a.equal(reset.suggestedCount,3);
  a.deepEqual(reset.apply(s,now+1),p.apply(s,now+1));a.throws(()=>reset.apply(s,now),/stale/);
});
test('No available option leaves an explicit conflict alongside the changed dates',()=>{
  const busy=Array.from({length:17},(_,i)=>at(d2,'08:00')+i*900000);
  const s=seed([at(d1),...busy,at(d3)]),p=plan(s),q=p.withSuggestions(now);
  a.equal(p.suggestedCount,2);a.equal(q.suggestedCount,0);
  a.equal(q.rows[1],p.rows[1]);a.equal(Load.previewPlan(s,q.rows).collisionDays,1);
  a.deepEqual(q.apply(s,now).reminders.slice(0,s.reminders.length),s.reminders);
  a.throws(()=>q.withSuggestions(now),/choice/);
});
test('No changes for a blank clock, a free hour, retained reminders or omitted dates',()=>{
  const s=seed();s.reminders[0].title='Review · '+d1;
  s.workCalendar={week:[1,2,3,4,5,6,7],closed:[d2]};
  s.tasks.push({id:s.nextId++,title:'Review · '+d3,done:false});
  for(const p of [plan(s,{skipClosed:true}),plan(seed(),{time:''}),plan(seed([])),plan(seed(),{time:'12:00'})]){
    a.equal(p.suggestedCount,0);a.deepEqual(p.timeChanges,[]);
    a.throws(()=>p.withSuggestions(now),/choice/);a.throws(()=>p.restoreTimes(now),/choice/);
  }
});
test('One expired suggestion rejects the whole selection without replacing it silently',()=>{
  const s=seed([at(d1),at(d1,'10:15'),at(d2)]),p=plan(s),edge=at(d1,'09:45');
  a.equal(p.suggestedCount,2);a.throws(()=>p.withSuggestions(edge),/stale/);
  a.deepEqual(p.changes,{});a.equal(p.rows[1].at,at(d2));
  const q=p.withSuggestions(edge-1);
  a.throws(()=>q.apply(s,edge),/stale/);a.throws(()=>q.restoreTimes(edge),/stale/);
});
test('An elapsed original time cannot be restored even while the later date choice is valid',()=>{
  const s=seed(),q=plan(s).withSuggestions(now);
  a.throws(()=>q.restoreTimes(at(d1)),/stale/);a.equal(q.apply(s,at(d1)).tasks.length,3);
});
test('Reject invalid clocks, backwards time, rollover, and changed storage before approval',()=>{
  const s=seed(),p=plan(s),q=p.withSuggestions(now+1);
  for(const stamp of [NaN,'1',null,at(d2,'08:00'),now-1]){
    a.throws(()=>p.withSuggestions(stamp),/stale/);a.throws(()=>q.restoreTimes(stamp),/stale/);
  }
  a.throws(()=>q.apply({...s,revision:s.revision+1},now+1),/stale/);
  a.throws(()=>q.apply(seed([at(d1,'10:15')]),now+1),/stale/);
  a.throws(()=>q.apply({...s,workCalendar:{week:[1],closed:[]}},now+1),/stale/);
});
test('Up to 50 changed dates can be confirmed and undone with or without persistent history',()=>{
  const times=Array.from({length:50},(_,i)=>new Date(2028,1,28+i,10).getTime());
  for(const history of [true,false]){
    const s=seed(times);if(!history)delete s.workHistory;
    const q=plan(s,{end:'2028-04-17'}).withSuggestions(now),saved=q.apply(s,now);
    a.equal(q.timeChanges.length,50);a.equal(saved.nextId,s.nextId+100);
    a.deepEqual(saved.reminders.slice(50).map(r=>r.at),times.map(t=>t+900000));
    const receipt=Groups.recent(saved,q.rows),[g]=Groups.list(saved,receipt);
    const undone=Groups.plan(saved,g.first,g.rows.map(r=>r.id),true,receipt).apply(saved,now);
    a.deepEqual(undone.tasks,[]);a.deepEqual(undone.reminders,s.reminders);
  }
});
test('Named workspace backups contain only committed data and reject a different workspace',()=>{
  const s=seed(),space=Spaces.create('Studio'),p=R.plan(s,rule,{now,space});
  const next=p.withSuggestions(now).apply(s,now),raw=Backup.encode(next,now,'work',space);
  a.doesNotMatch(raw,/timeChanges|suggestedCount|withSuggestions|restoreTimes/);
  const blank=C.initial(),restored=Backup.preview(blank,raw,'work',space).apply(blank);
  a.deepEqual(restored.reminders.map(r=>r.at),next.reminders.map(r=>r.at));
  a.throws(()=>Backup.preview(blank,raw,'work',Spaces.create('Field')),/workspace/);
});
test('The portable multi-date sample uses the shared board and no storage, network or device APIs',async()=>{
  const {buildTimes,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildTimes();
  a.equal(html.replace('<body data-demo="times">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);a.match(html,/repeatTimeChanges/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission/);
});
