'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const C=require('../web/commands'),R=require('../web/recurrence'),P=require('../web/workload');
const B=require('../web/backup'),G=require('../web/batches'),S=require('../web/spaces');
const first='2028-02-28',second='2028-02-29',last='2028-03-01';
const at=(day,time)=>Date.parse(day+'T'+time+':00');
const now=at(first,'08:00');
const input={title:'Check',project:'Design',start:first,end:last,frequency:'daily',time:'10:00'};
function seed(...times){
  return {...C.initial(),workHistory:[],nextId:times.length+1,
    reminders:times.map((t,i)=>({id:i+1,title:'Private '+i,at:t}))};
}
const base=()=>seed(at(second,'10:00')+25000);
const plan=(s=base(),fields={},stamp=now)=>R.plan(s,{...input,...fields},{now:stamp});
const choose=p=>p.withTime(second,'10:15',now);

test('Suggest the three nearest free wall times, later first on a tie',()=>{
  const p=plan();
  a.deepEqual(p.suggestions(second),['10:15','09:45','10:30']);
  a.deepEqual(p.suggestions(first),[]);a.deepEqual(p.suggestions(last),[]);
  a.ok(Object.isFrozen(p.suggestions(second)));
  a.throws(()=>p.suggestions(second).pop(),TypeError);
});
test('A minute stays occupied through its last millisecond, even across projects',()=>{
  const p=plan(seed(at(second,'10:00')+59999,at(second,'10:15')+59999,
    at(second,'09:45'),at(second,'10:30')-1,at(first,'10:30')));
  a.deepEqual(p.suggestions(second),['10:30','09:30','10:45']);
});
test('Preserve the original minute offset and never cross midnight',()=>{
  for(const [time,want] of [['00:02',['00:17','00:32','00:47']],['23:59',['23:44','23:29','23:14']]]){
    const p=plan(seed(at(second,time)),{time});
    a.deepEqual(p.suggestions(second),want);
    a.equal(p.withTime(second,want[0],now).rows[1].at,at(second,want[0]));
  }
});
test('Do not offer an elapsed target, including the current minute',()=>{
  const p=plan(seed(at(first,'10:00')),{},at(first,'09:45'));
  a.deepEqual(p.suggestions(first),['10:15','10:30','10:45']);
  a.throws(()=>p.withTime(first,'09:45',at(first,'09:45')),/choice/);
});
test('Never search beyond two hours or pretend there is an available minute',()=>{
  const all=Array.from({length:17},(_,i)=>at(second,'08:00')+i*900000);
  a.deepEqual(plan(seed(...all)).suggestions(second),[]);
  a.deepEqual(plan(seed(...all.slice(1))).suggestions(second),['08:00']);
  a.throws(()=>plan(seed(...all)).withTime(second,'12:15',now),/choice/);
});
test('An unchanged approval still allows the original same-minute reminder',()=>{
  const s=base(),p=plan(s),next=p.apply(s,now);
  a.equal(next.reminders[0].at,at(second,'10:00')+25000);
  a.equal(next.reminders[2].at,at(second,'10:00'));
  a.deepEqual(p.changes,{});
});
test('Only the chosen date changes, even across a leap day, without mutating the source',()=>{
  const s=base(),old=structuredClone(s),p=plan(s),q=choose(p);
  a.deepEqual(s,old);a.ok(Object.isFrozen(q.changes)&&Object.isFrozen(q.rows[1]));
  a.equal(q.rows[0],p.rows[0]);a.equal(q.rows[2],p.rows[2]);
  a.equal(p.rows[1].at,at(second,'10:00'));a.equal(q.rows[1].at,at(second,'10:15'));
  a.deepEqual(q.changes,{[second]:'10:15'});
  a.deepEqual(q.apply(s,now).tasks,p.apply(s,now).tasks);
  a.equal(P.previewPlan(s,p.rows).collisionDays,1);a.equal(P.previewPlan(s,q.rows).collisionDays,0);
});
test('Independent choices survive restoring just one date and going back to the original',()=>{
  const s=seed(at(first,'10:00'),at(second,'10:00'));
  const p=plan(s),q=choose(p).withTime(first,'09:45',now);
  const r=q.withTime(second,'10:00',now);
  a.equal(P.previewPlan(s,q.rows).collisionDays,0);a.equal(P.previewPlan(s,r.rows).collisionDays,1);
  a.deepEqual(r.changes,{[first]:'09:45'});
  a.deepEqual(r.withTime(first,'10:00',now).apply(s,now),p.apply(s,now));
});
test('Reject unlisted dates, manual values, invalid types and redundant choices',()=>{
  const p=plan();
  for(const due of [first,last,'2028-02-30','__proto__',null,{}])
    a.throws(()=>p.withTime(due,'10:15',now),/choice/);
  for(const value of ['10:00','10:16','09:30',null,{},true,615])
    a.throws(()=>p.withTime(second,value,now),/choice/);
  a.throws(()=>choose(choose(p)),/choice/);
});
test('Existing title, past time, no time, duplicate task and skipped dates cannot be retimed',()=>{
  const s=base();s.reminders[0].title='Check · '+second;
  const closed={...base(),workCalendar:{week:[1,2,3,4,5,6,7],closed:[second]}};
  const duplicate={...base(),nextId:3,tasks:[{id:2,title:'Check · '+second,done:false}]};
  for(const p of [plan(s),plan(base(),{},at(second,'10:00')),plan(base(),{time:''}),
    plan(duplicate),plan(closed,{skipClosed:true})]){
    a.deepEqual(p.suggestions(second),[]);
    a.throws(()=>choose(p),/choice/);
  }
  a.equal(choose(plan(closed)).closed.length,1);
});
test('One-off plan changes only its new alarm and never edits the existing reminder',()=>{
  const s=base(),p=plan(s,{start:second,end:second});
  const next=choose(p).apply(s,now);
  a.equal(next.tasks.length,1);a.equal(next.reminders.length,2);
  a.deepEqual(next.reminders[0],s.reminders[0]);a.equal(next.reminders[1].at,at(second,'10:15'));
  a.equal(plan(next).existing,1);
});
test('Re-check clock and snapshot freshness after selecting a new time',()=>{
  const s=base(),p=plan(s),q=p.withTime(second,'10:15',now+5);
  a.throws(()=>q.apply(s,now),/stale/);
  a.throws(()=>q.apply(s,at(second,'08:00')),/stale/);
  a.throws(()=>q.apply({...s,revision:s.revision+1},now+6),/stale/);
  a.throws(()=>q.apply(seed(at(second,'10:15')),now+6),/stale/);
  a.throws(()=>q.apply({...s,workCalendar:{week:[1],closed:[]}},now+6),/stale/);
});
test('A proposed time can expire between preview, selection and final approval',()=>{
  const s=seed(at(first,'10:00')),p=plan(s),deadline=at(first,'09:45');
  a.throws(()=>p.withTime(first,'09:45',deadline),/stale/);
  const q=p.withTime(first,'09:45',deadline-1);
  a.throws(()=>q.apply(s,deadline),/stale/);a.equal(q.apply(s,deadline-1).tasks.length,3);
  a.throws(()=>p.withTime(first,'10:15',at(first,'10:00')),/stale/);
});
test('Saved batch undo pairs the selected minute with its own task only',()=>{
  const s=base(),p=choose(plan(s)),next=p.apply(s,now),[group]=G.list(next);
  a.deepEqual(next.workBatches[0].times,p.rows.map(r=>r.at));
  const item=group.rows[1];
  const undone=G.plan(next,group.first,[item.id],true).apply(next,now);
  a.deepEqual(undone.reminders,[s.reminders[0],next.reminders[1],next.reminders[3]]);
  a.equal(undone.tasks.length,2);
});
test('Immediate rollback without history preserves all pre-existing reminders',()=>{
  const s=base();delete s.workHistory;
  const p=choose(plan(s)),next=p.apply(s,now),receipt=G.recent(next,p.rows),[g]=G.list(next,receipt);
  const restored=G.plan(next,g.first,g.rows.map(r=>r.id),true,receipt).apply(next,now);
  a.deepEqual(restored.tasks,s.tasks);a.deepEqual(restored.reminders,s.reminders);
});
test('Named backups retain chosen times but never store draft options or preferences',()=>{
  const s=base(),space=S.create('Studio'),p=choose(R.plan(s,input,{space,now})),next=p.apply(s,now);
  const raw=B.encode(next,now,'work',space),empty=C.initial();
  a.doesNotMatch(raw,/suggestions|changes|withTime/);
  const restored=B.preview(empty,raw,'work',space).apply(empty);
  a.deepEqual(restored.reminders.map(r=>r.at),next.reminders.map(r=>r.at));
  a.throws(()=>B.preview(empty,raw,'work',S.create('Other')),/workspace/);
  a.deepEqual(plan(empty).suggestions(second),[]);
});
test('All 50 dates can be adjusted without using extra slots or changing history length',()=>{
  const times=Array.from({length:50},(_,i)=>new Date(2028,1,28+i,10).getTime());
  const s=seed(...times);
  let p=plan(s,{end:'2028-04-17'});
  for(const row of p.rows)p=p.withTime(row.due,'09:45',now);
  const result=p.apply(s,now);
  a.equal(Object.keys(p.changes).length,50);
  a.equal(result.workHistory.length,50);a.equal(result.reminders.length,100);
  a.deepEqual(result.reminders.slice(50).map(r=>r.at),times.map(t=>t-900000));
});
function inNewYork(code){
  const setup="const R=require("+JSON.stringify(require.resolve('../web/recurrence'))+");"+
    "const s={revision:0,nextId:2,tasks:[],reminders:[{id:1,title:'Call',at:stamp}]};"+
    "const p=R.plan(s,{title:'Plan',project:'',frequency:'daily',time,start:day,end:day},{now:1});";
  const run=code.replace('/*build*/',setup);
  return JSON.parse(execFileSync(process.execPath,['-e',run],{encoding:'utf8',env:{...process.env,TZ:'America/New_York'}}));
}
test('Suggested times never roll across a daylight saving gap',()=>{
  const result=inNewYork("const day='2028-03-12',time='01:45',stamp=Date.parse(day+'T01:45:00');"+
    "/*build*/console.log(JSON.stringify(p.suggestions(day)))");
  a.deepEqual(result,['01:30','01:15','01:00']);
});
test('Only the matching occurrence of a repeated fall minute blocks a suggestion',()=>{
  const result=inNewYork("const day='2028-11-05',time='01:30',stamp=Date.parse(day+'T01:30:00-04:00');"+
    "/*build*/const at=p.withTime(day,'01:45',1).rows[0].at;"+
    "s.reminders[0].at=stamp+3600000;const q=R.plan(s,{title:'Plan',project:'',frequency:'daily',time,start:day,end:day},{now:1});"+
    "console.log(JSON.stringify([new Date(at).toISOString(),q.suggestions(day)]))");
  a.deepEqual(result,['2028-11-05T05:45:00.000Z',[]]);
});
test('The existing offline workload example includes time choices with no storage or network',async()=>{
  const {buildCapacity}=await import('../checks/build-pilot.mjs');
  const html=await buildCapacity();
  a.match(html,/time-choice/);a.match(html,/time-reset/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission/);
});
