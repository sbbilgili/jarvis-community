'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),W=require('../web/work.js'),B=require('../web/backup.js');
const H=require('../web/task-history.js'),L=require('../web/checklists.js'),R=require('../web/project-report.js');
const day='2028-02-29';
const space={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const task=(id,project,done=false,due='')=>({id,title:'Hidden '+id,done,work:{project,due,started:false}});
const list=(id,n,done)=>({id,items:Array.from({length:n},(_,i)=>({title:'Private step '+i,done:i<done}))});
const sample=()=>({revision:9,nextId:100,tasks:[
  task(11,'Şehir',true,'2028-01-01'),task(15,'SEHIR',false,day),task(22,'Studio',false,'2028-02-27'),
  {id:31,title:'Legacy',done:true},task(32,'Projesiz'),task(50,'Studio',true)],
  workChecklists:[list(31,2,0),list(15,1,1),list(11,4,1),list(22,3,0)],
  workNotes:[{id:11,requires:15,text:'Confidential',priority:'high'}],
  reminders:[{id:93,title:'Meeting reminder',at:1900000000000}]});
const report=s=>R.buildWithSteps(s,day);
const byKey=(r,key)=>r.rows.find(row=>row.key===key);
const zero={total:0,done:0,remaining:0,lists:0,pendingTasks:0,closedPending:0};

test('Task-only report, CSV, project ordering and all input fields remain unchanged',()=>{
  const s=sample(),before=structuredClone(s),full=report(s),plain=R.build(s,day);
  const strip=({steps,...row})=>row;
  a.deepEqual({...full,summary:strip(full.summary),rows:full.rows.map(strip)},plain);
  a.equal(Object.hasOwn(plain.summary,'steps'),false);
  for(const lang of ['tr','en'])a.equal(R.csv(full,lang),R.csv(plain,lang));
  a.deepEqual(s,before);
});
test('Every step counts equally, regardless of list size or parent status',()=>{
  const r=report(sample());
  a.deepEqual(r.summary.steps,{total:10,done:2,remaining:8,lists:4,pendingTasks:3,closedPending:2});
  a.equal(R.percentage(r.summary,'en'),'50%');
  a.equal(R.percentage(r.summary.steps,'en'),'20%');
  a.deepEqual(byKey(r,'sehir').steps,{total:5,done:2,remaining:3,lists:2,pendingTasks:1,closedPending:1});
  a.equal(R.percentage(byKey(r,'sehir').steps,'tr'),'%40');
  for(const field of Object.keys(zero))a.equal(r.summary.steps[field],r.rows.reduce((n,row)=>n+row.steps[field],0));
});
test('Empty, unassigned, untracked and zero-complete projects stay distinct',()=>{
  const r=report(sample());
  a.equal(byKey(r,'').steps.closedPending,1);
  a.deepEqual(byKey(r,'projesiz').steps,zero);
  a.equal(R.percentage(byKey(r,'projesiz').steps,'en'),'—');
  a.equal(R.percentage(byKey(r,'studio').steps,'en'),'0%');
  a.deepEqual(report(C.initial()).summary.steps,zero);
  const s=sample();delete s.workChecklists;
  a.deepEqual(report(s).summary.steps,zero);
  a.equal(W.board(s,{when:'remaining'}).counts.remaining,0);
});
test('Pending filter includes finished owners and excludes open tasks with no steps left',()=>{
  const s=sample();
  for(const when of ['2028-02-28',day,'2028-03-01']){
    const r=R.buildWithSteps(s,when);
    for(const row of [{key:null,...r.summary},...r.rows]){
      const {counts,lanes}=W.board(s,{today:when,project:row.key,when:'remaining'});
      a.equal(counts.remaining,row.steps.pendingTasks);
      a.equal(lanes.done.length,row.steps.closedPending);
      a.equal(Object.values(lanes).flat().length,counts.remaining);
      a.equal(counts.all,row.total);a.equal(counts.today,row.today);a.equal(counts.late,row.late);
      a.equal(counts.open,row.open);
    }
  }
  a.deepEqual(W.board(s,{when:'remaining',project:'sehir'}).lanes.done.map(t=>t.id),[11]);
  a.deepEqual(W.board(s,{when:'remaining',project:''}).lanes.done.map(t=>t.id),[31]);
  a.equal(W.board(s,{when:'remaining'}).lanes.todo[0].id,22);
});
test('Reassignment, parent undo and step changes are reflected without cached totals',()=>{
  const s=H.configure(sample(),true).apply(sample());
  const moved=W.plan(s,{id:11,project:'Studio',title:'Hidden 11',status:'doing',due:day}).apply(s);
  a.equal(byKey(report(moved),'studio').steps.total,7);
  a.equal(byKey(report(moved),'sehir').steps.total,1);
  a.equal(report(moved).summary.steps.closedPending,1);
  const edited=L.plan(moved,11,list(11,4,4).items).apply(moved);
  const undo=H.undo(edited,moved.revision).apply(edited);
  a.equal(byKey(report(undo),'sehir').steps.done,5);
  a.equal(report(undo).summary.steps.pendingTasks,2);
  const removed=L.plan(undo,11,null).apply(undo);
  a.equal(report(removed).summary.steps.total,6);
  a.equal(report(removed).summary.total,s.tasks.length);
});
test('Changing checklist order or private text never puts those values into aggregates',()=>{
  const s=sample(),before=report(s);
  s.workChecklists[0].items.reverse();
  s.workChecklists[1].items[0].title='=Private()';
  s.workNotes[0].text='New note';
  const r=report(s);
  a.deepEqual(r,before);
  const hidden=/Private|Hidden|Confidential|Meeting reminder|Legacy|New note|workChecklists|workNotes/;
  a.doesNotMatch(JSON.stringify(r),hidden);
  for(const lang of ['tr','en'])a.doesNotMatch(R.csv(r,lang,{includeSteps:true}),hidden);
});
test('An explicit export appends seven localized columns and leaves untracked rates blank',()=>{
  const full=report(sample());
  for(const [lang,sep,header] of [['tr',';','Toplam adım'],['en',',','Total steps']]){
    const raw=R.csv(full,lang,{includeSteps:true});
    const split=text=>text.trimEnd().slice(1).split('\r\n').map(row=>row.slice(1,-1).split('"'+sep+'"'));
    a.equal(raw.charCodeAt(0),0xfeff);
    const rows=split(raw),legacy=split(R.csv(full,lang));
    a.equal(rows.length,legacy.length);a.ok(rows[0].includes(header));
    rows.forEach((row,i)=>{
      a.equal(row.length,21);a.deepEqual(row.slice(0,14),legacy[i]);
    });
    a.deepEqual(rows.find(row=>row[2]==='Projesiz').slice(-7),['0','0','0','0','','0','0']);
    a.deepEqual(rows.find(row=>row[2]==='Şehir').slice(-7),['2','5','2','3','40','1','1']);
    a.equal(rows.find(row=>row[2]==='Studio')[18],'0');
  }
  a.throws(()=>R.csv(full,'en',{includeSteps:'false'}),/steps/);
  a.throws(()=>R.csv(R.build(sample(),day),'en',{includeSteps:true}),/steps/);
});
test('Localized fractions, quoted delimiters and formula guards survive detailed export',()=>{
  const s=sample();s.tasks[2].work.project='＋12, "A";B';
  s.workChecklists[3].items[0].done=true;
  for(const lang of ['tr','en']){
    const raw=R.csv(report(s),lang,{includeSteps:true});
    a.ok(raw.includes('"\'＋12, ""A"";B"'));
    a.ok(raw.includes(lang==='tr'?'"33,3333"':'"33.3333"'));
  }
});
test('Backup v6, reassigned IDs, replay and workspace identity preserve step reports',()=>{
  const s=sample(),expected=report(s);
  for(const scope of [null,space]){
    const raw=B.encode(s,0,'work',scope),empty={...C.initial(),nextId:150};
    const restored=B.preview(empty,raw,'work',scope).apply(empty);
    a.deepEqual(report(restored),expected);
    a.equal(B.preview(restored,raw,'work',scope).apply(restored),restored);
    a.throws(()=>B.preview(empty,raw,'work',scope?null:space),/workspace/);
    if(scope)a.deepEqual(report(B.recover(raw).state),expected);
    a.equal(B.encode(s,0,'work',scope),raw);
  }
});
test('Damaged lists cannot produce a misleading percentage or a partial filter',()=>{
  for(const change of [s=>s.workChecklists.push(list(11,1,1)),s=>s.workChecklists[0].id=93,
    s=>s.workChecklists[1].items[0].done=1,s=>s.workChecklists[1].items=[]]){
    const s=sample();change(s);
    a.throws(()=>report(s),/invalid/);a.throws(()=>W.board(s,{when:'remaining'}),/invalid/);
  }
  a.throws(()=>R.buildWithSteps(sample(),'2027-02-29'),/invalid/);
});
test('One remaining step in a large project never rounds to 100 percent',()=>{
  const s={...C.initial(),nextId:101,tasks:[],workChecklists:[]};
  for(let i=1;i<=100;i++){
    s.tasks.push(task(i,'Example',true));s.workChecklists.push(list(i,30,i===1?29:30));
  }
  const r=report(s);
  a.equal(R.percentage(r.summary.steps,'en'),'>99.9%');
  a.equal(r.summary.steps.closedPending,1);
  a.equal(r.summary.steps.remaining,1);
  a.equal(W.board(s,{when:'remaining'}).lanes.done.length,1);
});
