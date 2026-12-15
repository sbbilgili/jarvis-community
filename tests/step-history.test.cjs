'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),H=require('../web/task-history.js'),W=require('../web/work.js');
const L=require('../web/checklists.js'),B=require('../web/backup.js'),R=require('../web/project-report.js');
const G=require('../web/batches.js'),Repeat=require('../web/recurrence.js');
const stamp=Date.parse('2028-01-30T09:00:00Z');
const area={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const seed=()=>({...C.initial(),nextId:8,revision:3,tasks:[
  {id:2,title:'First',done:false},{id:4,title:'Second',done:true}],reminders:[{id:6,title:'Alarm',at:stamp}]});
const tasks=s=>H.configure(s,true).apply(s);
const enable=s=>H.configureSteps(s,true).apply(s);
const active=()=>enable(tasks(seed()));
const step=(title,done=false)=>({title,done});
const sample=()=>[step('İlk',true),step('Private <i>draft</i>')];
const edit=(s,id=2,items=sample())=>L.plan(s,id,items).apply(s,stamp);
const list=(s,id=2)=>s.workChecklists?.find(row=>row.id===id)?.items;
const undo=(s,id=2)=>L.undo(s,id,s.workStepHistory.findLast(e=>e.id===id).revision).apply(s);
const copy=s=>JSON.parse(JSON.stringify(s));

test('Task history alone never opts existing users into storing step titles',()=>{
  const initial=seed(),s=tasks(initial);
  a.throws(()=>H.configureSteps(initial,true),/history/);
  a.throws(()=>H.configureSteps(s,1),/invalid/);
  a.throws(()=>H.configureSteps(s,false),/same/);
  for(const original of [initial,s]){
    const cleared=edit(edit(original),2,null);
    a.ok(!Object.hasOwn(cleared,'workStepHistory'));
    a.doesNotMatch(JSON.stringify(cleared),/Private/);
    a.throws(()=>L.undo(cleared,2,cleared.revision),/history/);
  }
  const previous=edit(s),on=enable(previous);
  a.deepEqual(on.workStepHistory,[]);a.deepEqual(on.workHistory,[]);
  a.throws(()=>H.configureSteps(on,true),/same/);
  a.throws(()=>L.undo(on,2,previous.revision),/stale/);
});
test('Preview is immutable and snapshots are detached from inputs, live steps and parent history',()=>{
  const s=active(),before=copy(s),data=sample();
  const plan=L.plan(s,2,data);
  data[0].title='Changed';
  a.throws(()=>{plan.after[0].done=false},TypeError);
  const next=plan.apply(s,stamp);
  a.deepEqual(s,before);
  a.deepEqual(next.workStepHistory,[{id:2,at:stamp,revision:s.revision+1,before:null,after:sample()}]);
  a.deepEqual(next.workHistory,[]);a.equal(next.nextId,s.nextId);
  list(next)[0].title='Different';
  a.deepEqual(next.workStepHistory[0].after,sample());
  a.equal(H.inspect(next),'damaged');
  a.throws(()=>plan.apply(s,-1),/history/);
});
test('Undo restores deleted, reordered, renamed and checked steps, then removes a created list',()=>{
  const first=edit(active());
  const second=edit(first,2,[step('Renamed',true),step('İlk')]);
  const third=edit(second,2,null);
  const plan=L.undo(third,2,third.revision);
  a.equal(plan.before,null);a.deepEqual(plan.after,list(second));
  a.throws(()=>{plan.after.pop()},TypeError);
  const back=plan.apply(copy(third));
  a.deepEqual(list(back),list(second));a.equal(back.workStepHistory.length,2);
  a.throws(()=>plan.apply(back),/stale/);
  const old=undo(back),empty=undo(old);
  a.deepEqual(list(old),sample());a.deepEqual(empty.workStepHistory,[]);
  a.ok(!Object.hasOwn(empty,'workChecklists'));a.deepEqual(empty.tasks,first.tasks);
  a.deepEqual(empty.reminders,first.reminders);a.equal(empty.nextId,first.nextId);
  a.equal(empty.revision,third.revision+3);
  a.throws(()=>L.undo(empty,2,first.revision),/stale/);
});
test('Only the newest edit per parent is reversible and unrelated lists survive',()=>{
  const first=edit(active()),second=edit(first,4,[step('Other')]);
  const latest=edit(second,2,sample().reverse());
  a.throws(()=>L.undo(latest,2,first.revision),/stale/);
  a.throws(()=>L.undo(latest,4,latest.revision),/stale/);
  const other=undo(latest,4);
  a.deepEqual(list(other),list(latest));a.equal(list(other,4),undefined);
  a.equal(other.tasks[1].done,true);
  a.deepEqual(undo(other).workChecklists,first.workChecklists);
});
test('Parent changes and step reversals preserve notes, calendar status, history and live reports',()=>{
  const start=edit({...active(),workNotes:[{id:2,text:'Keep',priority:'low',requires:4}]});
  const done=W.plan(start,{id:2,title:'Revised',project:'Site',status:'done',due:'2028-02-01'}).apply(start);
  const all=edit(done,2,sample().map(x=>({...x,done:true})));
  a.equal(R.buildWithSteps(all).summary.steps.remaining,0);
  const back=undo(all);
  a.deepEqual(back.tasks,done.tasks);a.deepEqual(back.workNotes,start.workNotes);
  a.deepEqual(back.workHistory,done.workHistory);
  a.equal(R.buildWithSteps(back).summary.steps.closedPending,1);
  const parent=H.undo(back,done.revision).apply(back,stamp);
  a.deepEqual(parent.tasks,start.tasks);a.deepEqual(list(parent),sample());
  a.equal(R.buildWithSteps(parent).summary.steps.closedPending,0);
});
test('A stale step review or settings preview cannot overwrite other work, even at equal revision',()=>{
  const s=edit(active()),before=copy(s);
  const plans=[L.undo(s,2,s.revision),H.configureSteps(s,false),L.plan(s,2,null)];
  for(const p of plans){
    a.throws(()=>p.apply(edit(s,4)),/stale/);
    const changed=copy(s);changed.tasks[1].done=false;
    a.throws(()=>p.apply(changed),/stale/);
    const deleted=copy(s);delete deleted.workStepHistory;
    a.throws(()=>p.apply(deleted),/stale/);
  }
  a.deepEqual(s,before);
});
test('Twenty workspace entries are bounded independently of fifty parent changes and signal eviction',()=>{
  let s=active();
  for(let i=0;i<51;i++)s=W.plan(s,{id:2,title:'Revision '+i,status:'todo',project:'',due:''}).apply(s);
  const parents=copy(s.workHistory);
  for(let i=0;i<23;i++){
    const p=L.plan(s,i%2?4:2,[step('Change '+i)]);
    a.equal(p.evicts,i>=20);
    s=p.apply(s,stamp);
  }
  a.equal(s.workStepHistory.length,20);a.equal(s.workHistory.length,50);
  a.deepEqual(s.workHistory,parents);a.equal(s.workStepHistory[0].after[0].title,'Change 3');
  for(let i=22;i>=3;i--)s=undo(s,i%2?4:2);
  a.equal(list(s)[0].title,'Change 2');a.equal(list(s,4)[0].title,'Change 1');
  a.deepEqual(s.workStepHistory,[]);
});
test('Invalid chains fail closed and step-only erasure preserves a valid parent timeline',()=>{
  const s=edit(edit(active()),2,[step('New')]);
  for(const breakLog of [
    log=>log[0].id=6,log=>log[0].at=-1,log=>log[0].revision=log[1].revision,
    log=>log[1].revision++,log=>log[0].extra=42,log=>log[0].before=[],
    log=>log[0].after[0].title='Mismatch',log=>log[1].after[0].done=1,
    log=>log[0].before=log[0].after,log=>log[1].after=null,
    log=>log[1].before=[step('A'),step('a')],log=>log.push(null),
    log=>log.push(...Array(20).fill(log[0]))
  ]){
    const bad=copy(s);breakLog(bad.workStepHistory);
    a.equal(H.inspect(bad),'damaged');
    a.throws(()=>L.undo(bad,2,s.revision));a.throws(()=>L.plan(bad,2,null));
    const clean=H.configureSteps(bad,false).apply(bad);
    a.equal(H.inspect(clean),'on');a.deepEqual(clean.workChecklists,s.workChecklists);
    a.deepEqual(clean.workHistory,s.workHistory);
    a.ok(!Object.hasOwn(clean,'workStepHistory'));
  }
  const orphan=copy(s);delete orphan.workHistory;
  a.equal(H.inspect(orphan),'damaged');
  a.equal(H.inspect(H.configure(orphan,false).apply(orphan)),'off');
});
test('Both erasure controls and bulk clear forget snapshots, without creating hidden copies',()=>{
  const s=edit(edit(edit(active()),2,null),4,[step('Kept')]);
  const stepOff=H.configureSteps(s,false).apply(s),allOff=H.configure(s,false).apply(s);
  for(const clean of [stepOff,allOff]){
    a.deepEqual(list(clean,4),[step('Kept')]);a.deepEqual(clean.reminders,s.reminders);
    a.doesNotMatch(JSON.stringify(clean),/Private|workStepHistory/);
  }
  a.equal(H.inspect(stepOff),'on');a.equal(H.inspect(allOff),'off');
  const clear=H.command(s,C.preview(s,{kind:'clear'})).state;
  a.equal(H.inspect(clear),'off');a.doesNotMatch(JSON.stringify(clear),/Kept|Private|workStepHistory/);
});
test('Task removal on Home and the board discards only the deleted owner’s step history',()=>{
  const s=edit(edit(edit(active()),2,null),4,[step('Keep')]);
  const fromHome=H.command(s,C.preview(s,{kind:'remove',id:2})).state;
  for(const out of [fromHome,W.remove(s,2).apply(s)]){
    a.equal(H.inspect(out),'on');a.doesNotMatch(JSON.stringify(out),/Private/);
    a.equal(out.workStepHistory.length,1);a.equal(out.workStepHistory[0].id,4);
    const restored=H.undo(out,out.revision).apply(out);
    a.equal(list(restored),undefined);a.deepEqual(restored.workStepHistory,out.workStepHistory);
  }
});
test('Undoing parent creation or a selected plan drops its removed checklist history',()=>{
  const s=enable(tasks(C.initial()));
  const planned=Repeat.plan(s,{title:'Check',project:'',frequency:'daily',start:'2028-01-31',end:'2028-02-02',time:''},{now:stamp}).apply(s,stamp);
  const removed=edit(edit(planned,1),1,null);
  const after=edit(removed,2,[step('Keep')]);
  const first=planned.workHistory[0].revision;
  for(const out of [H.undo(after,first).apply(after),G.plan(after,first,[1]).apply(after)]){
    a.equal(H.inspect(out),'on');a.doesNotMatch(JSON.stringify(out),/Private/);
    a.deepEqual(list(out),[step('Keep')]);
    a.equal(out.workStepHistory.length,1);
  }
});
test('Deleted titles, opt-in and undo entries stay out of old and v6 backups, reports and both CSV formats',()=>{
  const s=edit(edit(active()),2,null);
  for(const state of [s,edit(s,4,[step('Current')])]){
    const report=R.buildWithSteps(state);
    const hidden=/Private|workStepHistory|workHistory|İlk/;
    a.doesNotMatch(JSON.stringify(report),hidden);
    a.doesNotMatch(R.csv(report,'tr',{includeSteps:true}),hidden);
    a.doesNotMatch(R.csv(report,'en'),hidden);
    for(const space of [null,area]){
      const raw=B.encode(state,stamp,'work',space),empty=C.initial();
      a.doesNotMatch(raw,hidden);
      a.equal(JSON.parse(raw).version,state.workChecklists?6:space?4:2);
      const restored=B.preview(empty,raw,'work',space).apply(empty);
      a.equal(H.inspect(restored),'off');
      a.deepEqual(restored.workChecklists?.[0]?.items,list(state,4));
      if(space)a.equal(H.inspect(B.recover(raw).state),'off');
      a.equal(B.preview(state,raw,'work',space).apply(state),state);
    }
  }
});
test('Restoring a previously removed list cannot exceed the current workspace export limit',()=>{
  const s=edit(edit(active()),2,null);
  const rows=Array.from({length:30},(_,i)=>step(String(i).padStart(100,'x')));
  const extra=Array.from({length:420},(_,i)=>({id:i+8,title:'T'+i,done:false}));
  const full={...s,nextId:500,tasks:s.tasks.concat(extra),workChecklists:extra.map(t=>({id:t.id,items:rows}))};
  a.throws(()=>L.undo(full,2,full.revision,area),/large/);
  a.equal(full.workStepHistory.length,2);
});
test('The self-contained undo sample uses only the shared in-memory board',async()=>{
  const {buildStepHistory,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildStepHistory();
  a.equal(html.replace('<body data-demo="step-history">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission|<script src=/);
});
