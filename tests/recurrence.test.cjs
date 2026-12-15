'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const C=require('../web/commands.js'),R=require('../web/recurrence.js'),H=require('../web/task-history.js');
const B=require('../web/backup.js'),S=require('../web/spaces.js'),K=require('../web/calendar.js');
const now=new Date('2028-01-30T09:00:00').getTime();
const input={title:'İçerik',project:'Atölye',frequency:'daily',start:'2028-01-30',end:'2028-02-01'};
const plan=(extra={},s=C.initial(),space=null)=>R.plan(s,{...input,...extra},{now,space});
const dates=p=>p.rows.map(r=>r.due);
test('Daily preview is immutable, has inclusive endpoints and uses independent Work tasks',()=>{
  const s=C.initial(),p=plan({},s);
  a.deepEqual(dates(p),['2028-01-30','2028-01-31','2028-02-01']);
  a.throws(()=>{p.rows[0].title='overwrite'},TypeError);
  a.throws(()=>p.rows.pop(),TypeError);
  const next=p.apply(s,now);
  a.deepEqual(s,C.initial());
  a.equal(next.reminders.length,0);
  a.equal(next.tasks[2].title,'İçerik · 2028-02-01');
  a.deepEqual(next.tasks[2].work,{project:'Atölye',due:'2028-02-01',started:false});
  a.equal(K.agenda(next,'2028-01-31').today.length,1);
  a.equal(H.inspect(next),'off');
});
test('Sunday and Monday are ISO weekdays, duplicate choices and empty weeks are safe',()=>{
  const p=plan({frequency:'weekly',weekdays:[1,7,1],end:'2028-02-07'});
  a.deepEqual(dates(p),['2028-01-30','2028-01-31','2028-02-06','2028-02-07']);
  const q=plan({frequency:'weekly',weekdays:[6]});
  a.deepEqual(q.rows,[]);a.throws(()=>q.apply(C.initial(),now),/empty/);
  for(const weekdays of [[],[8],[1.5],['1'],[0],null,new Array(2)])
    a.throws(()=>plan({frequency:'weekly',weekdays}),/days/);
});
test('Monthly schedules retain their original anchor after February in both year types',()=>{
  for(const [year,last] of [[2028,'29'],[2029,'28'],[2100,'28'],[2400,'29']]){
    const p=plan({start:year+'-01-31',end:year+'-05-30',frequency:'monthly'});
    a.deepEqual(dates(p),['01-31','02-'+last,'03-31','04-30'].map(d=>year+'-'+d));
  }
  a.deepEqual(dates(plan({frequency:'monthly',start:'9999-11-30',end:'9999-12-31'})),['9999-11-30','9999-12-30']);
});
test('Past days are counted and skipped. An elapsed reminder leaves today’s task intact',()=>{
  const p=plan({start:'2028-01-28',time:'09:00'});
  a.equal(p.past,2);a.equal(p.elapsed,1);a.equal(p.count,2);a.equal(p.rows[0].at,null);
  const s=p.apply(C.initial(),now);
  a.equal(s.tasks.length,3);a.equal(s.nextId,6);a.equal(C.valid(s),true);
  a.equal(s.reminders[0].at,Date.parse('2028-01-31T09:00:00'));
  const old=plan({start:'2027-12-15',end:'2028-01-29'});
  a.equal(old.past,46);a.equal(old.rows.length,0);
});
test('Approval expires on revision, content, local date, clock reversal or alarm rollover',()=>{
  const s=C.initial(),p=plan({time:'09:01'},s);
  for(const stamp of [now-1,now+60000,now+86400000,NaN])a.throws(()=>p.apply(s,stamp),/stale/);
  a.throws(()=>plan().apply(s,now+86400000),/stale/);
  a.throws(()=>p.apply({...s,revision:1},now),/stale/);
  a.throws(()=>p.apply({...s,workHistory:[]},now),/stale/);
  const next=p.apply(s,now+59999);
  a.throws(()=>p.apply(next,now+59999),/stale/);
  a.deepEqual(s,C.initial());
});
test('Replanning keeps completed tasks and reminders, even with case or project changes',()=>{
  const s=plan({time:'10:00'}).apply(C.initial(),now);
  s.tasks[0].done=true;
  const copy=structuredClone(s);
  const p=plan({title:'icerik',project:'Elsewhere',time:'12:00',end:'2028-02-02'},s);
  a.equal(p.existing,3);a.equal(p.count,1);
  const next=p.apply(s,now);
  a.equal(next.tasks.length,4);a.equal(next.tasks[0].done,true);
  a.deepEqual(next.reminders.slice(0,3),copy.reminders);a.deepEqual(s,copy);
  a.equal(plan({time:'10:00'},next).rows.length,0);
});
test('Undo removes just the chosen task. Its surviving reminder is never duplicated',()=>{
  const s={...C.initial(),workHistory:[]};
  const next=plan({time:'11:30'},s).apply(s,now);
  a.equal(H.inspect(next),'on');a.equal(next.workHistory.length,3);
  const undo=H.undo(next,2).apply(next,now);
  a.equal(undo.tasks.length,2);a.deepEqual(undo.reminders,next.reminders);
  const p=plan({time:'15:00',project:'atolye'},undo);
  a.equal(p.retained,1);a.equal(p.count,0);a.equal(p.project,'Atölye');
  const done=p.apply(undo,now);
  a.equal(done.tasks.length,3);a.deepEqual(done.reminders,next.reminders);
});
test('A full batch reports displaced history, accepts 50 new tasks and refuses silent truncation',()=>{
  const s=plan({},{...C.initial(),workHistory:[]}).apply({...C.initial(),workHistory:[]},now);
  const p=plan({title:'Plan',end:'2028-03-19'},s);
  a.equal(p.removed,3);a.equal(p.rows.length,50);
  const result=p.apply(s,now);
  a.equal(result.workHistory.length,50);a.equal(result.tasks.length,53);a.equal(H.inspect(result),'on');
  a.throws(()=>plan({title:'Plan',end:'2028-03-20'},s),/limit/);
  a.equal(s.workHistory.length,3);
});
test('Invalid dates, large ranges, malformed text, storage and unsafe integers fail before approval',()=>{
  for(const extra of [{start:'2028-02-30'},{end:'2027-01-01'},{frequency:'forever'},{start:null},
    {start:'2028-01-31',end:'2029-01-31',frequency:'monthly'}])a.throws(()=>plan(extra),/range/);
  a.equal(plan({start:'2028-01-31',end:'2029-01-30',frequency:'monthly'}).rows.length,12);
  for(const title of [null,'  ','a'.repeat(88),'x\ny','\u0308'])a.throws(()=>plan({title}),/title/);
  a.equal(plan({title:'a'.repeat(87)}).rows[0].title.length,100);
  for(const time of ['24:00','12:60','2:30',null,5])a.throws(()=>plan({time}),/time/);
  a.throws(()=>plan({project:'x'.repeat(61)}),/project/);
  for(const extra of [{workHistory:[{}]},{revision:Number.MAX_SAFE_INTEGER},{nextId:Number.MAX_SAFE_INTEGER}])
    a.throws(()=>plan({},{...C.initial(),...extra}),/invalid/);
});
test('An added task and alarm must both fit the item and UTF-8 backup budgets',()=>{
  const tasks=Array.from({length:4999},(_,i)=>({id:i+1,title:'Example '+i,done:false}));
  const s={...C.initial(),tasks,nextId:5000};
  a.equal(plan({end:input.start},s).rows.length,1);
  a.throws(()=>plan({end:input.start,time:'15:00'},s),/large/);
  const large=tasks.slice(0,4600).map(t=>({...t,title:'日'.repeat(91)+t.id,
    work:{project:'文'.repeat(56),due:input.start,started:false}}));
  a.throws(()=>plan({},{...s,tasks:large}),/large/);
  a.equal(tasks.length,4999);a.equal(s.revision,0);
});
test('v3 and v4 backups stay compatible, isolate named areas and preserve duplicate protection',()=>{
  for(const space of [null,S.create('Studio')]){
    const s=plan({time:'11:30'},C.initial(),space).apply(C.initial(),now);
    const text=B.encode(s,now,'work',space);
    a.equal(JSON.parse(text).version,space?4:3);
    const blank=C.initial(),restored=B.preview(blank,text,'work',space).apply(blank);
    a.equal(B.encode(restored,now,'work',space),text);
    a.equal(plan({time:'11:30'},restored,space).rows.length,0);
    a.throws(()=>B.preview(blank,text,'work',S.create('Studio')),/workspace$/);
    a.throws(()=>B.preview(blank,text,'personal'),/profile/);
  }
});
test('Local clock in New York rejects the spring gap and chooses the earlier autumn instant',()=>{
  const code="process.env.TZ='America/New_York';const R=require("+JSON.stringify(require.resolve('../web/recurrence.js'))+");"+
    "const s={revision:0,nextId:1,tasks:[],reminders:[]};"+
    "const at=(day,time)=>R.plan(s,{title:'Test',project:'',frequency:'daily',start:day,end:day,time},{now:1}).rows[0].at;"+
    "require('node:assert/strict').throws(()=>at('2028-03-12','02:30'),/gap/);"+
    "console.log(new Date(at('2028-11-05','01:30')).toISOString());";
  const result=execFileSync(process.execPath,['-e',code],{env:{...process.env,TZ:'America/New_York'},encoding:'utf8'});
  a.equal(result.trim(),'2028-11-05T05:30:00.000Z');
});
test('Practice build contains only local assets and can run from a single file',async()=>{
  const {buildWork,buildRepeat}=await import('../checks/build-pilot.mjs');
  const html=await buildRepeat();
  a.equal(html.replace('<body data-demo="repeat">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/sessionStorage|localStorage|<script src=|getUserMedia|fetch\(|innerHTML|requestPermission/);
});
