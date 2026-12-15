'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const C=require('../web/commands'),P=require('../web/workload'),R=require('../web/recurrence');
const K=require('../web/calendar'),G=require('../web/batches'),B=require('../web/backup');
const today='2028-02-28',day=i=>K.shift(today,i);
const at=(i,time='10:00:00')=>Date.parse(day(i)+'T'+time);
const now=at(0,'09:00:00');
const task=(id,i,project='Private',done=false)=>({id,title:'Hidden '+id,done,
  work:{project,started:id%2===0,due:i===null?'':day(i)}});
const reminder=(id,i,time)=>({id,title:'Secret '+id,at:at(i,time)});
const seed=()=>({...C.initial(),nextId:11,tasks:[
  task(1,1),task(2,1,'Lab'),task(3,1,'Other'),task(4,1,'Lab',true),task(5,null),task(6,2),task(7,2)],
  reminders:[reminder(8,2,'10:00:59.999'),reminder(9,2,'10:00:00'),reminder(10,1,'10:01:00')],
  workNotes:[{id:1,text:'Do not expose',priority:'high',requires:null}],
  workChecklists:[{id:1,items:[{title:'Child',done:false}]}],workHistory:[]});
const input={title:'Review',project:'Lab',start:today,end:day(3),frequency:'daily',time:'10:00'};
const plan=(s,fields={})=>R.plan(s,{...input,...fields},{now});
const check=(s=seed(),fields={},limit)=>P.previewPlan(s,plan(s,fields).rows,limit);

test('All open parent deadlines in the workspace count once, even outside the draft project',()=>{
  const result=check();
  a.equal(result.limit,3);a.equal(result.overDays,1);a.equal(result.collisionDays,1);
  a.deepEqual(result.days.map(d=>[d.before,d.after,d.excess,d.conflicts]),[
    [0,1,0,0],[3,4,1,0],[2,3,0,2],[0,1,0,0]]);
  a.deepEqual(result.days.map(d=>d.due),[0,1,2,3].map(day));
});
test('Reaching a limit is allowed. A day already busy reports the entire projected excess',()=>{
  const s=seed(),p=plan(s);
  for(let n=1;n<=20;n++){
    const result=P.previewPlan(s,p.rows,n);
    a.equal(result.overDays,Number(n<4)+Number(n<3));
    a.equal(result.days[1].excess,Math.max(0,4-n));
    a.equal(result.collisionDays,1);
  }
  a.equal(P.previewPlan(s,p.rows).limit,3);
});
test('Multiple existing reminders in a minute count as one affected date and ignore adjacent minutes',()=>{
  const s=seed();
  s.reminders.push(reminder(11,1,'09:59:59.999'),reminder(12,1,'10:00:01'));s.nextId=13;
  const result=check(s);a.equal(result.collisionDays,2);a.equal(result.overDays,1);
  a.equal(result.days[1].conflicts,1);a.equal(result.days[1].excess,1);
  a.equal(result.days[2].conflicts,2);
});
test('Only future reminders that will be created can conflict',()=>{
  const s=seed();
  a.equal(check(s,{time:''}).collisionDays,0);
  s.reminders.push(reminder(11,0,'08:30:10'));s.nextId=12;
  a.equal(check(s,{time:'08:30'}).days[0].conflicts,0);
  s.reminders[1].title='Review · '+day(2);
  const p=plan(s);a.equal(p.retained,1);
  a.equal(P.previewPlan(s,p.rows).days[2].conflicts,0);
});
test('A repeated local clock reading after daylight saving ends is a different instant',()=>{
  const src="const P=require("+JSON.stringify(require.resolve('../web/workload'))+");"+
    "const t=Date.parse('2028-11-05T01:30:00-04:00');"+
    "const state={revision:0,nextId:3,tasks:[],reminders:[{id:1,title:'Earlier',at:t+25000},{id:2,title:'Later',at:t+3600000}]};"+
    "console.log(P.previewPlan(state,[{due:'2028-11-05',at:t}]).days[0].conflicts);";
  a.equal(execFileSync(process.execPath,['-e',src],{env:{...process.env,TZ:'America/New_York'},encoding:'utf8'}).trim(),'1');
});
test('Preview discards past, duplicate and skipped dates before checking workload',()=>{
  const s=seed();s.tasks[1].title='Review · '+day(1);
  s.workCalendar={week:[1,2,3,4,5,6,7],closed:[day(2)]};
  const fields={start:day(-1),skipClosed:true},p=plan(s,fields);
  a.equal(p.past,1);a.equal(p.existing,1);a.equal(p.closed.length,1);
  const r=P.previewPlan(s,p.rows);a.equal(r.overDays,0);a.equal(r.collisionDays,0);
  a.deepEqual(r.days.map(x=>x.due),[today,day(3)]);
  a.equal(check(s,{skipClosed:false}).collisionDays,1);
});
test('Entirely excluded schedules produce no phantom warnings and cannot be approved',()=>{
  const s=seed();s.workCalendar={week:[6],closed:[]};
  const p=plan(s,{skipClosed:true});
  a.deepEqual(P.previewPlan(s,p.rows),{limit:3,days:[],overDays:0,collisionDays:0});
  a.throws(()=>p.apply(s,now),/empty/);
});
test('Projected counts match the live workload after explicit approval across a leap day',()=>{
  const s=seed(),p=plan(s),forecast=P.previewPlan(s,p.rows);
  const next=p.apply(s,now),actual=P.analyze(next,{today});
  for(const d of forecast.days){
    const saved=actual.days.find(x=>x.date===d.due);
    a.equal(d.after,saved.count);a.equal(d.excess,saved.excess);
  }
  a.equal(next.reminders.length,s.reminders.length+4);
  a.equal(next.tasks.length,s.tasks.length+4);
});
test('Monthly and distant dates stay in scope outside the seven-day workload view',()=>{
  const s=seed(),p=plan(s,{frequency:'monthly',end:'2028-12-31'});
  s.tasks.push({id:11,title:'Far',done:false,work:{project:'Site',due:'2028-12-28',started:false}});s.nextId=12;
  const forecast=check(s,{frequency:'monthly',end:'2028-12-31'},1);
  a.equal(forecast.days.length,11);a.equal(forecast.days.at(-1).after,2);
  a.throws(()=>p.apply(s,now),/stale/);
});
test('New reminders or changes to an open deadline invalidate the original review',()=>{
  const s=seed(),p=plan(s);
  for(const mutate of [x=>x.tasks[1].done=true,x=>x.reminders[0].at=at(2,'09:30:00'),
    x=>x.tasks[1].work.due=today,x=>x.workCalendar={week:[1],closed:[]}]){
    const changed=structuredClone(s);mutate(changed);
    a.throws(()=>p.apply(changed,now),/stale/);
  }
  a.throws(()=>p.apply(s,at(0)),/stale/);
});
test('Counts are isolated, immutable and contain no names, notes, reminder text or raw timestamps',()=>{
  const s=seed(),before=structuredClone(s),p=plan(s),rows=structuredClone(p.rows);
  const r=P.previewPlan(s,p.rows);
  a.throws(()=>r.days.pop(),TypeError);a.throws(()=>{r.days[0].after=90},TypeError);
  a.throws(()=>{r.limit=20},TypeError);
  a.doesNotMatch(JSON.stringify(r),/Private|Lab|Review|Hidden|Child|Secret|expose|Other|\d{11}/);
  a.deepEqual(s,before);a.deepEqual(p.rows,rows);
  const other=check(C.initial());a.ok(other.days.every(d=>!d.before&&!d.conflicts));
});
test('Threshold changes cannot alter approved tasks, alarms, history or the exported file',()=>{
  const s=seed(),p=plan(s),ref=p.apply(s,now);
  for(const limit of [1,20,3]){
    P.previewPlan(s,p.rows,limit);
    const next=p.apply(s,now);
    a.deepEqual(next,ref);a.equal(B.encode(next,now,'work'),B.encode(ref,now,'work'));
    a.doesNotMatch(JSON.stringify(next),/overDays|conflicts|collisionDays|excess/);
  }
});
test('A batch rollback preserves pre-existing reminders including same-minute collisions',()=>{
  const s=seed(),p=plan(s);P.previewPlan(s,p.rows);
  const next=p.apply(s,now),[g]=G.list(next);
  const restored=G.plan(next,g.first,g.rows.map(r=>r.id),true).apply(next,now);
  a.deepEqual(restored.tasks,s.tasks);a.deepEqual(restored.reminders,s.reminders);
  a.deepEqual(check(restored),check(s));
});
test('Invalid thresholds, dates, times, duplicate or unordered retained rows are refused',()=>{
  const s=seed(),rows=plan(s).rows,first=rows[0];
  for(const limit of [0,-1,21,NaN,3.1,'3',true,null])a.throws(()=>P.previewPlan(s,rows,limit),/limit/);
  for(const bad of [null,{},[null],Array(1),[first,first],[rows[1],first],[{due:'2028-02-31',at:null}]])
    a.throws(()=>P.previewPlan(s,bad),/invalid|date/);
  for(const stamp of [0,NaN,undefined,true,'12',1.1,at(1),8640000000000000])
    a.throws(()=>P.previewPlan(s,[{due:today,at:stamp}]),/time/);
  a.throws(()=>P.previewPlan({...s,tasks:[{}]},rows),/invalid/);
});
test('A large workspace is counted in full across 50 new dates',()=>{
  const tasks=Array.from({length:4900},(_,i)=>task(i+1,i%10));
  const s={...C.initial(),tasks,nextId:4901},p=plan(s,{end:'2028-04-17',time:''});
  const r=P.previewPlan(s,p.rows,20);
  a.equal(r.days.length,50);a.equal(r.overDays,10);
  a.equal(r.days[0].after,491);a.equal(r.days.at(-1).after,1);
});
test('Standalone capacity exercise uses the same local panel and ships without network access',async()=>{
  const {buildCapacity,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildCapacity();
  a.equal(html.replace('<body data-demo="capacity">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);a.match(html,/repeatImpact/);a.match(html,/repeatLimit/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission/);
});
