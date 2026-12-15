'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const C=require('../web/commands'),R=require('../web/recurrence'),S=require('../web/schedule');
const A=require('../web/work-calendar'),B=require('../web/backup'),G=require('../web/batches');
const H=require('../web/task-history'),K=require('../web/calendar');
const monday='2028-01-31',day=i=>K.shift(monday,i),now=Date.parse(monday+'T09:00:00');
const calendar=()=>({week:[1,2,3,4,5,6],closed:[day(2)]});
const base=()=>({...C.initial(),workCalendar:calendar(),workHistory:[]});
const input={title:'İş',project:'Lab',start:monday,end:day(6),frequency:'daily',time:'10:00'};
const plan=(s=base(),extra={})=>R.plan(s,{...input,skipClosed:true,...extra},{now});
const due=p=>p.rows.map(r=>r.due);
const dates=indices=>indices.map(day);
const stored=(s,p)=>p.apply(s,now);

test('Default plans flag closed dates while retaining all ordinary tasks and reminders',()=>{
  const s=base(),p=R.plan(s,input,{now});
  a.equal(p.skipClosed,false);a.equal(p.calendarAvailable,true);
  a.deepEqual(p.closed,[{due:day(2),reason:'date'},{due:day(6),reason:'weekly'}]);
  a.deepEqual(due(p),dates([0,1,2,3,4,5,6]));a.equal(p.count,7);
  a.equal(stored(s,p).reminders.length,7);
});
test('No calendar is all-open and the opt-in flag never becomes workspace data',()=>{
  const s=C.initial(),p=plan(s);
  a.deepEqual(p.closed,[]);a.equal(p.rows.length,7);
  const next=stored(s,p);
  a.deepEqual(next,stored(s,R.plan(s,input,{now})));
  a.equal(Object.hasOwn(next,'workCalendar'),false);a.doesNotMatch(JSON.stringify(next),/skipClosed/);
});
test('Skipped days consume no ID, alarm, history record or slot in the saved batch',()=>{
  const s=base(),p=plan(s);a.deepEqual(due(p),dates([0,1,3,4,5]));
  const next=stored(s,p);a.equal(next.nextId,11);a.equal(next.revision,5);
  a.equal(next.workHistory.length,5);a.equal(next.workBatches[0].times.length,5);
  a.deepEqual(next.tasks.map(t=>t.id),[1,3,5,7,9]);
  a.deepEqual(next.reminders.map(r=>r.at),due(p).map(d=>Date.parse(d+'T10:00:00')));
  a.equal(H.inspect(next),'on');a.deepEqual(s,base());
});
test('The closed date list is immutable and retained snapshots reject concurrent changes',()=>{
  const s=base(),p=plan(s);
  a.throws(()=>p.closed.pop(),TypeError);a.throws(()=>{p.closed[0].due=monday},TypeError);
  a.throws(()=>{p.skipClosed=false},TypeError);
  const changed=structuredClone(s);changed.workCalendar.closed=[];
  a.throws(()=>stored(changed,p),/stale/);
  a.throws(()=>stored(A.plan(s,A.defaults).apply(s),p),/stale/);
  a.throws(()=>stored(stored(s,p),p),/stale/);
});
test('A special closure on a weekly day off has one reason and never shifts the end',()=>{
  const s=base();s.workCalendar.closed.push(day(6));
  const p=plan(s,{frequency:'weekly',weekdays:[1,7,7]});
  a.deepEqual(due(p),[monday]);a.deepEqual(p.closed,[{due:day(6),reason:'date'}]);
  const next=stored(s,p);a.deepEqual(G.list(next),[]);a.equal(next.reminders.length,1);
});
test('Completed duplicate titles and past dates take precedence over closure counts',()=>{
  const s=base();s.workCalendar.closed.unshift(day(-1));
  s.tasks=[{id:1,title:'İş · '+day(2),done:true}];s.nextId=2;
  const p=plan(s,{start:day(-1)});
  a.equal(p.existing,1);a.equal(p.past,1);a.equal(p.closed.length,1);
  a.equal(p.count,5);a.equal(stored(s,p).tasks[0].done,true);
  const replay=plan(stored(s,p));a.equal(replay.existing,6);a.deepEqual(replay.rows,[]);
});
test('Entirely closed dates and a one-date draft cannot produce an empty write',()=>{
  const s=base();
  for(const p of [plan(s,{frequency:'weekly',weekdays:[3,7]}),plan(s,{start:day(2),end:day(2)})]){
    a.equal(p.rows.length,0);a.equal(p.count,0);a.ok(p.closed.length>0);
    a.throws(()=>stored(s,p),/empty/);
  }
  a.deepEqual(s,base());
});
test('Monthly rules retain their original anchor across a skipped leap day',()=>{
  const s=base();s.workCalendar.closed=['2028-02-29'];
  const p=plan(s,{frequency:'monthly',end:'2028-05-31'});
  a.deepEqual(due(p),[monday,'2028-03-31','2028-05-31']);
  a.deepEqual(p.closed.map(r=>r.due),['2028-02-29','2028-04-30']);
});
test('The 50-task budget applies after filtering. A 366-day range is still the maximum',()=>{
  const s=base();s.workCalendar={week:[1,2,3,4,5,6,7],closed:[day(2)]};
  const p=plan(s,{end:'2028-03-21'});a.equal(p.rows.length,50);
  a.equal(stored(s,p).reminders.length,50);a.throws(()=>plan(s,{end:'2028-03-22'}),/limit/);
  s.workCalendar.closed=Array.from({length:366},(_,i)=>new Date(Date.parse(monday)+i*86400000).toISOString().slice(0,10));
  const all=plan(s,{end:'2029-01-30'});a.equal(all.closed.length,366);a.equal(all.rows.length,0);
  a.throws(()=>plan(s,{end:'2029-01-31'}),/range/);
});
test('Damaged settings stop filtering and unfiltered plans report the missing check',()=>{
  for(const invalid of [null,{},false,{week:[],closed:[]},{week:[7],closed:['2028-02-30']}]){
    const s={...base(),workCalendar:invalid};
    a.throws(()=>plan(s),/calendar/);
    const p=plan(s,{skipClosed:false});a.equal(p.calendarAvailable,false);a.equal(p.rows.length,7);
  }
  for(const skipClosed of [null,1,0,{},'false','true'])a.throws(()=>plan(base(),{skipClosed}),/policy/);
});
test('Closed reminder times are not constructed inside a daylight saving gap',()=>{
  const code="const R=require("+JSON.stringify(require.resolve('../web/recurrence'))+");"+
    "const s={revision:0,tasks:[],reminders:[],nextId:1,workCalendar:{week:[1,2,3,4,5,6],closed:[]}};"+
    "const input={title:'DST',project:'',start:'2028-03-11',end:'2028-03-13',frequency:'daily',time:'02:30'};"+
    "const a=require('node:assert/strict');a.throws(()=>R.plan(s,input,{now:1}),/gap/);"+
    "a.equal(R.plan(s,{...input,skipClosed:true},{now:1}).count,2);";
  execFileSync(process.execPath,['-e',code],{env:{...process.env,TZ:'America/New_York'}});
});
test('An existing alarm on a skipped date survives planning and selective batch rollback',()=>{
  const s=base();s.reminders=[{id:1,title:'İş · '+day(2),at:now+1000}];s.nextId=2;
  const p=plan(s),next=stored(s,p),g=G.list(next)[0];
  a.equal(p.retained,0);a.equal(g.rows.length,5);
  const undo=G.plan(next,g.first,g.rows.map(r=>r.id),true);
  a.equal(undo.alarmCount,5);const restored=undo.apply(next,now);
  a.deepEqual(restored.tasks,[]);a.deepEqual(restored.reminders,s.reminders);
  a.deepEqual(restored.workCalendar,s.workCalendar);
});
test('Temporary undo also refers only to the accepted dates when history is off',()=>{
  const s=base();delete s.workHistory;
  const p=plan(s),next=stored(s,p),receipt=G.recent(next,p.rows);
  const [group]=G.list(next,receipt);
  a.deepEqual(group.rows.map(r=>r.due),due(p));
  const undo=G.plan(next,group.first,group.rows.map(r=>r.id),false,receipt).apply(next,now);
  a.equal(undo.tasks.length,0);a.equal(undo.reminders.length,5);
});
test('Workspace-specific rules stay outside task backups and never change another workspace',()=>{
  const s=base(),other=base();other.workCalendar={week:[7],closed:[]};
  const area={name:'Lab',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
  const next=R.plan(s,{...input,skipClosed:true},{now,space:area}).apply(s,now);
  const before=A.encode(s,area),backup=B.encode(next,now,'work',area);
  a.equal(A.encode(next,area),before);a.doesNotMatch(backup,/workCalendar|skipClosed|weekly/);
  a.deepEqual(due(plan(other)),[day(6)]);a.equal(other.tasks.length,0);
  const recovered=B.recover(backup);
  a.equal(recovered.state.tasks.length,5);a.equal(recovered.state.reminders.length,5);
  a.deepEqual(A.decode(before,recovered.space),s.workCalendar);
});
test('Explicit Turkish and English suffixes retain accents, weekday choices and timing',()=>{
  const tr=S.parse('Jarvis, Her pazartesi, çarşamba ve cuma saat 10:00 İç iş, Çizim. KAPALI GÜNLERİ ATLA.',monday);
  const en=S.parse('Every Monday, Wednesday and Friday at 10am İç iş, Çizim, skip closed days',monday);
  a.deepEqual(tr,en);a.equal(tr.title,'İç iş, Çizim');a.equal(tr.skipClosed,true);
  a.deepEqual(due(R.plan(base(),{...tr,project:''},{now})),dates([0,4,7,9,11]));
  a.equal(S.parse('Yarın Teslim; kapali gunleri atla!',monday).skipClosed,true);
});
test('Durations are applied before skipping. Matching words inside other titles stay intact',()=>{
  const d=S.parse('Every day Audit for 2 weeks. Skip closed days.',monday);
  a.equal(d.title,'Audit');a.equal(d.end,day(13));a.equal(d.skipClosed,true);
  const legacy=S.parse('Her gün Kapalı günleri kontrol et',monday);
  a.equal(legacy.title,'Kapalı günleri kontrol et');a.equal(Object.hasOwn(legacy,'skipClosed'),false);
  a.equal(S.parse('Every day Report! ',monday).title,'Report!');
});
test('Ambiguous or duplicate skip instructions and invalid clocks cannot silently alter the draft',()=>{
  for(const phrase of ['Today Check. Skip closed days. Skip closed days','Her gün Kapalı günleri atla',
    'Every day Do not skip closed days','Today Review skip closed days','Tomorrow Test, skip closed days at 3pm',
    'Yarın saat 30:00 Rapor. Kapalı günleri atla.'])a.throws(()=>S.parse(phrase,monday),/time|ambiguous|title/);
});
test('Offline workday demo loads the calendar before recurrence without external resources',async()=>{
  const {buildWorkdays,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildWorkdays();
  a.equal(html.replace('<body data-demo="workdays">','<body>'),await buildWork());
  a.ok(html.indexOf('root.JarvisWorkCalendar=build')<html.indexOf('root.JarvisRecurrence=build'));
  a.match(html,/connect-src 'none'/);a.match(html,/repeatSkipClosed/);
  a.doesNotMatch(html,/sessionStorage|localStorage|<script src=|getUserMedia|fetch\(|innerHTML|requestPermission/);
});
