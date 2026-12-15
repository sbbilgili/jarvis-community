const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),W=require('../web/work.js'),B=require('../web/backup.js');
const input={title:'Tasarım',project:'İçerik',due:'2028-02-29',status:'doing'};
const create=(s=C.initial(),opts={})=>W.plan(s,{...input,...opts}).apply(s);
const cmd=(s,c)=>C.apply(s,C.preview(s,c),1000).state;
const plain=()=>cmd(C.initial(),{kind:'add',title:'Görev'});
test('Adding a project to a command task preserves IDs, alarms and approval boundaries',()=>{
  const s=cmd(plain(),{kind:'remind',title:'Mola',seconds:30}), copy=structuredClone(s);
  const draft=W.plan(s,{...input,id:1,title:'Görev'});
  a.deepEqual(s,copy);
  a.ok(Object.isFrozen(draft.item.work));
  const next=draft.apply(s);
  a.deepEqual(next.reminders,s.reminders);a.equal(next.nextId,s.nextId);
  a.equal(next.tasks.length,1);a.equal(W.status(next.tasks[0]),'doing');
  a.equal(next.revision,s.revision+1);a.deepEqual(s,copy);
  a.throws(()=>draft.apply(next),/stale/);
});
test('A reviewed change cannot replace another version with the same revision',()=>{
  const s=create(),draft=W.plan(s,{...input,id:1,status:'done'});
  const other=structuredClone(s);other.tasks[0].work.due='';
  a.throws(()=>draft.apply(other),/stale/);
  a.throws(()=>W.plan(s,{...input,id:99}),/stale/);
  a.throws(()=>W.plan(s,{...input,id:1}),/same/);
  a.throws(()=>W.plan(s,{...input,id:null}),/stale/);
  const pending=C.preview(s,{kind:'remove',id:1});
  a.equal(C.apply(draft.apply(s),pending).code,'stale');
});
test('Command rename, completion, reopen, remove and clear use the same record as the board',()=>{
  const s=create(),renamed=cmd(s,{kind:'rename',id:1,title:'Prova'});
  const closed=cmd(renamed,{kind:'done',id:1});
  a.equal(W.status(closed.tasks[0]),'done');
  a.equal(W.timing(closed.tasks[0],'2028-03-01'),'');
  const reopened=cmd(closed,{kind:'reopen',id:1});
  a.equal(W.status(reopened.tasks[0]),'doing');
  a.deepEqual(reopened.tasks[0].work,s.tasks[0].work);
  a.equal(reopened.tasks[0].title,'Prova');
  for(const kind of ['remove','clear'])a.equal(W.projects(cmd(reopened,{kind,id:1}).tasks).size,0);
});
test('Done on the board updates the command flag. Reopening restores the previous active lane',()=>{
  const s=create(),closed=create(s,{id:1,status:'done'});
  a.equal(closed.tasks[0].done,true);
  a.equal(W.status(cmd(closed,{kind:'reopen',id:1}).tasks[0]),'doing');
  const waiting=create(closed,{id:1,status:'todo',due:'',project:''});
  a.equal(waiting.tasks[0].done,false);a.equal(W.status(waiting.tasks[0]),'todo');
  a.equal(W.projects(waiting.tasks).size,0);
});
test('Day keys use local calendar fields and dates are strict, including leap centuries',()=>{
  a.equal(W.day(new Date(2026,0,1,0,1)),'2026-01-01');
  a.equal(W.day(new Date(2026,11,31,23,59)),'2026-12-31');
  for(const v of ['2028-02-29','2000-02-29','2026-12-31'])a.ok(C.validDate(v));
  for(const due of ['2027-02-29','2100-02-29','2026-02-30','2026-1-20','2026-04-31',
    '2026-00-10','2026-01-02Z','2026-01-02T00:00:00Z',1,null,{},undefined]){
    a.throws(()=>create(C.initial(),{due}),/details/);
  }
});
test('Project and title validation reject invalid or duplicate tasks across projects',()=>{
  const s=create();
  a.throws(()=>create(s,{title:' TASARIM ',project:'Different'}),/duplicate/);
  for(const title of ['','a'.repeat(101),'a\nb'])a.throws(()=>create(C.initial(),{title}),/title/);
  for(const project of [null,1,{},'x'.repeat(61),'a\tb'])a.throws(()=>create(C.initial(),{project}),/details/);
  a.throws(()=>create(C.initial(),{status:'archived'}),/invalid/);
  a.throws(()=>create({...s,nextId:Number.MAX_SAFE_INTEGER},{title:'X'}),/invalid/);
});
test('Scoped counts exclude finished deadlines, sort undated last and respect the local day',()=>{
  let s=plain();
  s=create(s);s=create(s,{title:'İkinci',project:'ICERIK',due:'2028-02-28'});
  s=create(s,{title:'Üçüncü',status:'done',due:'2028-02-05'});
  s=create(s,{title:'Dört',project:'Site',status:'todo',due:'2028-03-01'});
  const today='2028-02-29',before=structuredClone(s);
  a.deepEqual([...W.projects(s.tasks).values()],['İçerik','Site']);
  a.deepEqual(W.board(s,{today}).counts,{all:5,open:4,today:1,late:1});
  a.deepEqual(W.board(s,{today,project:'icerik'}).counts,{all:3,open:2,today:1,late:1});
  a.deepEqual(W.board(s,{today,project:''}).counts,{all:1,open:1,today:0,late:0});
  a.deepEqual(W.board(s,{today}).lanes.todo.map(t=>t.id),[5,1]);
  a.deepEqual(W.board(s,{today}).lanes.doing.map(t=>t.id),[3,2]);
  for(const [when,ids] of [['today',[2]],['open',[5,1,3,2]],['late',[3]]]){
    a.deepEqual(Object.values(W.board(s,{today,when}).lanes).flat().map(t=>t.id),ids);
  }
  a.equal(W.board(s,{today:'2028-03-01'}).counts.late,2);
  a.deepEqual(s,before);
});
test('Mixed Work v3 backups restore details, exclude extra keys, isolate Personal and never silently overwrite',()=>{
  const s=create(plain());
  s.tasks[0].notes='irrelevant';
  const text=B.encode(s,0,'work');
  a.equal(JSON.parse(text).version,3);a.doesNotMatch(text,/irrelevant/);
  a.throws(()=>B.encode(s,0,'personal'),/profile/);
  a.throws(()=>B.preview(C.initial(),text,'personal'),/profile/);
  const plan=B.preview(C.initial(),text,'work');
  plan.tasks[1].work.project='Tampered preview';
  const next=plan.apply(C.initial());
  a.deepEqual(next.tasks[1],s.tasks[1]);
  a.equal(B.preview(next,text,'work').apply(next),next);
  const local=create(C.initial(),{project:'Other'}),merge=B.preview(local,text,'work');
  a.equal(merge.counts.skipped,1);
  a.equal(merge.apply(local).tasks[0].work.project,'Other');
});
test('Plain v1 and v2 still open and cannot carry hidden board details',()=>{
  for(const [profile,version] of [['personal',1],['work',2]]){
    const encoded=B.encode(plain(),1,profile),obj=JSON.parse(encoded);
    a.equal(obj.version,version);
    a.deepEqual(B.preview(C.initial(),encoded,profile).apply(C.initial()),plain());
    obj.tasks[0].work=create().tasks[0].work;
    a.throws(()=>B.preview(C.initial(),JSON.stringify(obj),profile),/invalid/);
  }
});
test('Reject malformed work details before import or editing in either panel',()=>{
  const backup=B.encode(create(),0,'work'),w=create().tasks[0].work;
  for(const work of [null,[],{},false,{...w,started:1},{...w,project:'  '},{...w,unknown:1},
    {...w,due:'2025-02-29'},JSON.parse('{"__proto__":{},"due":"","started":false}')]){
    const obj=JSON.parse(backup);obj.tasks[0].work=work;
    a.throws(()=>B.preview(C.initial(),JSON.stringify(obj),'work'),/invalid/);
    const s=plain();s.tasks[0].work=work;
    a.equal(C.valid(s),false);
    a.throws(()=>W.plan(s,input),/invalid/);
    a.equal(C.preview(s,{kind:'clear'}).code,'invalid');
  }
});
test('Work pages deny microphone and API connections, and the standalone demo is self-contained',async()=>{
  const {makeServer}=await import('../server.mjs'),{buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildWork();
  a.match(html,/connect-src 'none'/);a.match(html,/MIT License/);
  a.doesNotMatch(html,/localStorage|sessionStorage|fetch\(|getUserMedia|<script src=/);
  a.equal(html,await buildWork());
  const server=makeServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  try{
    for(const path of ['work.html','work-demo.html','work.css','work.js','work-page.js','work-demo.js','work-panel.js','reminder-times.js','task-reminders.js','task-reminder-panel.js','work-calendar.js','work-calendar-panel.js','workload.js','workload-panel.js','workload.css']){
      const result=await fetch('http://127.0.0.1:'+server.address().port+'/'+path);
      a.equal(result.status,200);await result.text();
      if(path.endsWith('html')){
        a.match(result.headers.get('content-security-policy'),/connect-src 'none'/);
        a.match(result.headers.get('permissions-policy'),/microphone=\(\)/);
      }
    }
  }finally{server.close()}
});
