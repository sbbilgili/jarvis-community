'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const C=require('../web/commands'),R=require('../web/recurrence'),Load=require('../web/workload');
const Groups=require('../web/batches'),Backup=require('../web/backup'),Spaces=require('../web/spaces');
const first='2028-02-28',middle='2028-02-29',last='2028-03-01';
const at=(day,time='10:00')=>Date.parse(day+'T'+time+':00');
const now=at(first,'08:00');
const rule={title:'Review',project:'Studio',start:first,end:last,frequency:'daily',time:'10:00'};
function seed(times=[]){
  return {...C.initial(),workHistory:[],nextId:times.length+1,
    reminders:times.map((at,i)=>({id:i+1,title:'Existing '+i,at}))};
}
const plan=(s,fields={},stamp=now)=>R.plan(s,{...rule,...fields},{now:stamp});
const omit=(p,due=middle)=>p.withReminder(due,false,now);

test('An occupied date with no alternatives can keep the task without creating a duplicate reminder',()=>{
  const s=seed(Array.from({length:17},(_,i)=>at(middle,'08:00')+i*900000+59999));
  const original=structuredClone(s),p=plan(s),q=omit(p);
  a.deepEqual(p.suggestions(middle),[]);a.equal(p.count,3);a.equal(q.count,2);
  a.equal(Load.previewPlan(s,p.rows).collisionDays,1);a.equal(Load.previewPlan(s,q.rows).collisionDays,0);
  a.deepEqual(q.rows[1],{...p.rows[1],at:null});
  const next=q.apply(s,now);
  a.deepEqual(next.reminders.slice(0,17),s.reminders);
  a.deepEqual(next.reminders.slice(17).map(r=>r.at),[at(first),at(last)]);
  a.deepEqual(next.tasks.map(t=>t.work.due),[first,middle,last]);
  a.deepEqual(s,original);a.equal(p.apply(s,now).reminders.length,20);
});
test('The opt-out is local to an immutable draft, including nonconflicting dates',()=>{
  const s=seed(),p=plan(s),q=omit(omit(p,last),first);
  a.deepEqual(q.skippedReminders,[first,last]);a.deepEqual(p.skippedReminders,[]);
  a.throws(()=>q.skippedReminders.pop(),TypeError);a.throws(()=>q.rows[0].at=now,TypeError);
  a.equal(q.rows[1],p.rows[1]);a.equal(q.count,1);
  a.deepEqual(q.withReminder(last,true,now).withReminder(first,true,now).apply(s,now),p.apply(s,now));
  a.equal(plan(s).count,3);
});
test('Omitting a reminder leaves deadline counts and overload warnings intact',()=>{
  const s=seed([at(middle)]);s.tasks.push({id:s.nextId++,title:'Other',done:false,work:{project:'Other',due:middle,started:false}});
  const p=plan(s),q=omit(p),load=Load.previewPlan(s,q.rows,1);
  a.equal(load.overDays,1);a.equal(load.collisionDays,0);
  a.deepEqual(load.days[1],{due:middle,before:1,after:2,excess:1,conflicts:0});
});
test('Bulk suggestions and resets cannot silently enable an omitted date',()=>{
  const s=seed([at(first),at(middle),at(last)]),p=omit(plan(s));
  a.equal(p.suggestedCount,2);a.deepEqual(p.suggestions(middle),[]);
  a.throws(()=>p.withTime(middle,'10:15',now),/choice/);
  const q=p.withSuggestions(now);a.equal(q.count,2);
  a.deepEqual(q.timeChanges.map(t=>t.due),[first,last]);a.equal(q.rows[1].at,null);
  const reset=q.restoreTimes(now);a.deepEqual(reset.rows,p.rows);
  const restored=reset.withReminder(middle,true,now);a.equal(restored.suggestedCount,3);
  a.equal(Load.previewPlan(s,restored.rows).collisionDays,3);
});
test('Restore the specific manual choice even after other active times have been reset',()=>{
  const s=seed([at(first),at(middle),at(last)]);
  const manual=plan(s).withTime(middle,'09:45',now),p=omit(manual).withSuggestions(now);
  a.deepEqual(p.timeChanges.map(x=>x.due),[first,last]);
  a.throws(()=>p.withTime(middle,'10:00',now),/choice/);
  const q=p.restoreTimes(now).withReminder(middle,true,now);
  a.deepEqual(q.timeChanges,manual.timeChanges);a.deepEqual(q.apply(s,now),manual.apply(s,now));
});
test('Never create a reminder for an elapsed, absent, retained, duplicate or excluded date',()=>{
  const s=seed([at(first)]);s.reminders[0].title='Review · '+middle;
  const closed={...seed(),workCalendar:{week:[1,2,3,4,5,6,7],closed:[middle]}};
  const occupied={...seed(),nextId:2,tasks:[{id:1,title:'Review · '+middle,done:false}]};
  for(const p of [plan(s),plan(seed(),{time:''}),plan(seed(),{},at(middle)),plan(occupied),plan(closed,{skipClosed:true})]){
    for(const enabled of [true,false])a.throws(()=>p.withReminder(middle,enabled,at(middle)),/choice/);
    a.deepEqual(p.skippedReminders,[]);
  }
  a.equal(plan(s).retained,1);
});
test('Validate day, boolean and transition even for repeated or malformed requests',()=>{
  const p=plan(seed()),q=omit(p);
  for(const value of [true,0,1,null,undefined,'false',{},[]])a.throws(()=>p.withReminder(middle,value,now),/choice/);
  for(const day of ['2028-02-30','__proto__',{},[middle],null,1])a.throws(()=>p.withReminder(day,false,now),/choice/);
  a.throws(()=>omit(q),/choice/);
});
test('Restore requires the exact future minute, even for a previously selected suggestion',()=>{
  const s=seed([at(first)]),p=plan(s).withTime(first,'09:45',now),q=omit(p,first);
  const edge=at(first,'09:45');
  a.throws(()=>p.withReminder(first,false,edge),/stale/);
  a.throws(()=>q.withReminder(first,true,edge),/stale/);
  a.equal(q.withReminder(first,true,edge-1).rows[0].at,edge);
  a.equal(q.apply(s,at(first,'11:00')).tasks.length,3);
  a.throws(()=>omit(plan(s),first).withReminder(first,true,at(first)),/stale/);
});
test('Keep stale clock, competing tab, calendar and replay checks when every reminder is off',()=>{
  const s=seed(),q=plan(s,{end:first}).withReminder(first,false,now+1);
  for(const stamp of [now,NaN,at(middle)])a.throws(()=>q.apply(s,stamp),/stale/);
  a.throws(()=>q.apply({...s,workCalendar:{week:[1],closed:[]}},now+1),/stale/);
  a.throws(()=>q.apply(seed([at(first)]),now+1),/stale/);
  const next=q.apply(s,now+1);
  a.throws(()=>q.apply(next,now+1),/stale/);
  a.equal(next.tasks.length,1);a.deepEqual(next.reminders,[]);a.equal(plan(next).existing,1);
});
test('Omitted slots consume no IDs and partial undo cannot remove a neighboring reminder',()=>{
  const s=seed([at(middle)]),p=omit(plan(s)),next=p.apply(s,now);
  a.deepEqual(next.tasks.map(t=>t.id),[2,4,5]);a.deepEqual(next.reminders.map(r=>r.id),[1,3,6]);
  a.equal(next.nextId,7);a.deepEqual(next.workBatches[0].times,[at(first),null,at(last)]);
  const [g]=Groups.list(JSON.parse(JSON.stringify(next)));
  a.deepEqual(g.rows.map(r=>r.alarm),[3,null,6]);
  const undo=Groups.plan(next,g.first,[4],true);a.equal(undo.alarmCount,0);
  const part=undo.apply(next,now);a.deepEqual(part.reminders,next.reminders);
  const rest=Groups.plan(part,g.first,[2,5],true).apply(part,now);
  a.deepEqual(rest.reminders,s.reminders);a.deepEqual(rest.tasks,[]);
});
test('All 50 dates can be task-only and undoable with or without saved history',()=>{
  for(const history of [false,true]){
    const s=seed([at(middle)]);if(!history)delete s.workHistory;
    let p=plan(s,{end:'2028-04-17'});
    for(const row of p.rows)p=omit(p,row.due);
    a.equal(p.count,0);a.equal(p.skippedReminders.length,50);
    const saved=p.apply(s,now),receipt=Groups.recent(saved,p.rows),[g]=Groups.list(saved,receipt);
    a.equal(saved.tasks.length,50);a.equal(saved.nextId,s.nextId+50);a.deepEqual(saved.reminders,s.reminders);
    const undo=Groups.plan(saved,g.first,g.rows.map(r=>r.id),true,receipt);
    a.equal(undo.alarmCount,0);a.deepEqual(undo.apply(saved,now).tasks,[]);
  }
});
test('Backups keep the task, exclude omitted alarms and draft choices, and reject another scope',()=>{
  const s=seed([at(middle)]),space=Spaces.create('Studio');
  const p=omit(R.plan(s,rule,{now,space})),saved=p.apply(s,now),file=Backup.encode(saved,now,'work',space);
  a.doesNotMatch(file,/skippedReminders|withReminder|timeChanges/);
  const empty=C.initial(),output=Backup.preview(empty,file,'work',space).apply(empty);
  a.deepEqual(output.reminders.map(r=>r.title),['Existing 0','Review · '+first,'Review · '+last]);
  a.equal(output.tasks[1].work.due,middle);a.equal(Backup.preview(output,file,'work',space).apply(output),output);
  a.throws(()=>Backup.preview(empty,file,'work',Spaces.create('Other')),/workspace/);
});
test('A monthly rule keeps its anchor and one-off closure when only the alarm is skipped',()=>{
  const s={...seed(),workCalendar:{week:[1,2,3,4,5,6,7],closed:['2028-04-30']}};
  const p=plan(s,{frequency:'monthly',start:'2028-03-31',end:'2028-05-31'});
  const q=omit(p,'2028-04-30'),out=q.apply(s,now);
  a.deepEqual(q.closed,p.closed);a.equal(q.closed.length,1);
  a.deepEqual(out.tasks.map(x=>x.work.due),['2028-03-31','2028-04-30','2028-05-31']);
  a.deepEqual(out.reminders.map(r=>r.at),[at('2028-03-31'),at('2028-05-31')]);
  a.deepEqual(out.workCalendar,s.workCalendar);
});
test('The summary still distinguishes intentionally skipped, retained and elapsed reminders',()=>{
  const s=seed([at(middle)]);s.reminders[0].title='Review · '+middle;
  const stamp=at(first),p=plan(s,{},stamp),q=p.withReminder(last,false,stamp);
  a.deepEqual([q.elapsed,q.retained,q.count],[1,1,0]);a.deepEqual(q.skippedReminders,[last]);
  a.deepEqual(q.rows.map(r=>r.at),[null,null,null]);
  a.deepEqual(q.apply(s,stamp).reminders,s.reminders);
});
test('A changed time zone cannot silently shift the restored local time',()=>{
  const {execFileSync}=require('node:child_process');
  execFileSync(process.execPath,['-e',`
    const a=require('node:assert/strict'),R=require(${JSON.stringify(require.resolve('../web/recurrence'))});
    const now=Date.parse('2028-02-28T12:00Z');
    const p=R.plan({revision:0,nextId:1,tasks:[],reminders:[]},${JSON.stringify({...rule,start:middle,end:middle})},{now});
    const q=p.withReminder('${middle}',false,now);
    process.env.TZ='Asia/Kathmandu';
    a.throws(()=>q.withReminder('${middle}',true,now),/stale/);
  `],{env:{...process.env,TZ:'Europe/Istanbul'}});
});
