const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),W=require('../web/work.js'),H=require('../web/task-history.js');
const K=require('../web/calendar.js'),B=require('../web/backup.js'),R=require('../web/project-report.js');
const Alerts=require('../web/deadline-alerts.js');
const day='2028-02-29';
function example(){
  const state=C.initial();
  for(const [project,due,done] of [
    ['İçerik','2028-02-28',false],['ICERIK',day,true],['İçerik',day,false],['','2028-03-01',false],
    ['Second','2028-03-07',false],['Second','2028-03-08',false],['Second','2028-02-27',true],
    ['Second','2027-12-31',false],['Second','',true]
  ]){
    state.tasks.push({id:state.nextId++,title:'Private task '+state.nextId,done,work:{project,due,started:false}});
  }
  state.tasks.push({id:state.nextId++,title:'Legacy',done:false});
  state.reminders.push({id:state.nextId++,title:'Reminder',at:1234});
  return state;
}
const ids=rows=>rows.map(t=>t.id);
test('Monday-first calendar with the correct weekday and full weeks across leap centuries',()=>{
  for(const [start,offset,days] of [['2021-02-01',0,28],['2028-02-29',1,29],['2023-01-31',6,31],
    ['2000-02-12',1,29],['2100-02-05',0,28],['2026-12-15',1,31]]){
    const month=K.month(start);
    a.equal(month.length%7,0);a.equal(month.findIndex(Boolean),offset);
    a.equal(month.filter(Boolean).length,days);a.equal(month.filter(Boolean).at(-1),start.slice(0,8)+days);
  }
});
test('Month navigation clamps the date instead of overflowing and stops at the date input limits',()=>{
  a.equal(K.changeMonth('2028-01-31',1),day);
  a.equal(K.changeMonth('2027-03-31',-1),'2027-02-28');
  a.equal(K.changeMonth('2026-12-15',1),'2027-01-15');
  a.equal(K.changeMonth('1000-01-01',-1),null);
  a.equal(K.changeMonth('9999-12-31',1),null);
  a.equal(K.shift('1000-01-01',-1),null);a.equal(K.shift('9999-12-31',1),null);
  for(const invalid of ['2028-02-30','2027-02-29','9999-13-10','2026-3-1',null,{}]){
    a.throws(()=>K.month(invalid),/date/);
  }
  a.throws(()=>K.shift(day,0.5),/offset/);a.throws(()=>K.changeMonth(day,2),/offset/);
});
test('Device calendar dates and keyboard steps stay aligned across clock changes',()=>{
  for(const [y,m,d] of [[2026,3,8],[2026,3,29],[2026,10,25],[2026,11,1],[2028,2,29],[2028,12,31]]){
    const now=new Date(y,m-1,d,23,59);
    a.equal(K.shift(W.day(now),1),W.day(new Date(y,m-1,d+1,0,1)));
    a.equal(K.shift(W.day(now),-7),W.day(new Date(y,m-1,d-7,0,1)));
  }
});
test('Open groups do not overlap. The seven-day range excludes today and includes day seven',()=>{
  const s=example(),before=structuredClone(s),agenda=K.agenda(s,day);
  a.deepEqual(ids(agenda.late),[8,1]);a.deepEqual(ids(agenda.today),[3]);
  a.deepEqual(ids(agenda.soon),[4,5]);a.deepEqual(ids(agenda.undated),[10]);
  a.deepEqual(ids(agenda.byDate.get(day)),[3,2]);
  a.deepEqual(ids(agenda.byDate.get('2028-02-27')),[7]);
  a.equal(agenda.byDate.has(''),false);a.deepEqual(s,before);
  a.deepEqual(ids(K.agenda(s,day,'icerik').today),[3]);
  a.deepEqual(ids(K.agenda(s,day,'').soon),[4]);
  a.equal(K.agenda(s,day,'missing').byDate.size,0);
  a.throws(()=>K.agenda({...s,nextId:1},day),/invalid/);
});
test('Work board, report, calendar and backup agree when the local day changes',()=>{
  const state=example(),empty=C.initial();
  const s=B.preview(empty,B.encode(state,0,'work'),'work').apply(empty);
  for(const today of ['2028-02-28',day,'2028-03-01','9999-12-31']){
    const report=R.build(s,today);
    for(const row of [{key:null,...report.summary},...report.rows]){
      const calendar=K.agenda(s,today,row.key);
      const {counts}=W.board(s,{today,project:row.key});
      a.equal(calendar.late.length,counts.late);a.equal(calendar.today.length,counts.today);
      a.equal(calendar.undated.length,row.undated);
      a.equal([...calendar.byDate.values()].flat().length,s.tasks.filter(t=>t.work?.due&&
        (row.key===null||C.titleKey(t.work.project)===row.key)).length);
    }
  }
});
test('Rescheduling, undo, deletion and restoring one task leave existing alarms alone',()=>{
  const s=example(),base=H.configure(s,true).apply(s);
  const plan=W.plan(base,{id:3,title:s.tasks[2].title,project:'İçerik',due:'2028-03-02',status:'doing'});
  a.equal(K.agenda(base,day).today.length,1);
  const moved=plan.apply(base);
  a.equal(K.agenda(moved,day).today.length,0);a.deepEqual(ids(K.agenda(moved,day).soon),[4,3,5]);
  const removed=W.remove(moved,3).apply(moved);
  a.deepEqual(ids(K.agenda(removed,day).soon),[4,5]);
  const restored=H.undo(removed,removed.revision).apply(removed);
  const original=H.undo(restored,moved.revision).apply(restored);
  a.deepEqual(K.agenda(original,day),K.agenda(base,day));a.deepEqual(original.reminders,s.reminders);
});

function harness(permission='default'){
  const f={allowed:true,date:day,state:example(),shown:[],requests:0,closed:0};
  class Fake {
    static permission=permission;
    static async requestPermission(){f.requests++;return Fake.permission='granted'}
    constructor(title,opts){f.shown.push({title,opts});f.last=this}
    close(){f.closed++}
  }
  f.Fake=Fake;
  f.create=(provider,lang='tr')=>Alerts.create({provider,lang,allowed:()=>f.allowed,read:()=>f.state,day:()=>f.date});
  f.alerts=f.create(Fake);
  return f;
}
test('A permission grant alone cannot start alerts. Opt-in gives at most one generic alert per day on this page',async()=>{
  for(const permission of ['default','granted']){
    const f=harness(permission),x=f.alerts;
    x.sync();a.equal(x.mode,'off');a.equal(f.requests,0);a.equal(f.shown.length,0);
    await x.enable();x.sync();await x.enable();
    a.equal(f.requests,permission==='granted'?0:1);a.equal(f.shown.length,1);
    a.doesNotMatch(JSON.stringify(f.shown),/Private task|İçerik|Second|Reminder|2028-/);
    x.stop();a.equal(f.closed,1);await x.enable();a.equal(f.shown.length,1);
    f.date='2028-03-01';x.sync();x.sync();a.equal(f.shown.length,2);
    f.allowed=false;x.sync();a.equal(x.mode,'off');a.equal(f.closed,2);
  }
});
test('An open due task activates the alert. Done, future and undated tasks do not',async()=>{
  const f=harness(),x=f.create(f.Fake,'en');
  f.state.tasks=f.state.tasks.filter(t=>t.done||!t.work?.due||t.work.due>day);
  await x.enable();a.equal(f.shown.length,0);
  f.date='2028-03-01';x.sync();a.equal(f.shown.length,1);
  a.match(f.shown[0].opts.body,/due today/);
  f.state.tasks.find(t=>t.id===4).done=true;x.sync();a.equal(f.closed,1);
});
test('Unavailable, denied or revoked permission and read-only mode all fail closed',async()=>{
  const f=harness('denied'),missing=f.create(null);
  await missing.enable();a.equal(missing.mode,'unavailable');
  await f.alerts.enable();a.equal(f.alerts.mode,'blocked');a.equal(f.requests,0);
  f.Fake.permission='default';f.allowed=false;await f.alerts.enable();a.equal(f.requests,0);
  f.allowed=true;await f.alerts.enable();a.equal(f.shown.length,1);
  f.Fake.permission='denied';f.date='2028-03-01';f.alerts.sync();a.equal(f.alerts.mode,'blocked');
  a.equal(f.shown.length,1);a.equal(f.closed,1);
});
test('An unanswered prompt may be cancelled. A late grant cannot restore a cancelled or retired page',async()=>{
  for(const stale of ['cancel','retire']){
    const f=harness();let answer;
    f.Fake.requestPermission=()=>new Promise(resolve=>{answer=resolve});
    const pending=f.alerts.enable();
    a.equal(f.alerts.mode,'pending');
    if(stale==='cancel')f.alerts.stop();else f.allowed=false;
    f.Fake.permission='granted';answer('granted');await pending;
    a.equal(f.alerts.mode,'off');a.equal(f.shown.length,0);
  }
});
test('Provider failures are visible without changing any Work data',async()=>{
  const f=harness('granted'),before=structuredClone(f.state);
  class Broken extends f.Fake {constructor(){throw Error('not supported')}}
  const broken=f.create(Broken);await broken.enable();a.equal(broken.mode,'failed');
  await f.alerts.enable();f.last.onerror();a.equal(f.alerts.mode,'failed');
  a.deepEqual(f.state,before);
});
test('The standalone calendar can never request browser permission or read saved data',async()=>{
  const {buildWork,buildCalendar}=await import('../checks/build-pilot.mjs');
  const html=await buildCalendar();
  a.equal(html.replace('<body data-start="calendar">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);a.match(html,/MIT License/);
  a.doesNotMatch(html,/requestPermission|window\.Notification|localStorage|sessionStorage|fetch\(|getUserMedia|innerHTML|<script src=/);
});
