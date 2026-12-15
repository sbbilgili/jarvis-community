'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),B=require('../web/backup.js'),L=require('../web/checklists.js');
const W=require('../web/work.js'),H=require('../web/task-history.js'),N=require('../web/task-notes.js');
const R=require('../web/recurrence.js'),G=require('../web/batches.js'),Report=require('../web/project-report.js');
const area={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const now=Date.parse('2028-01-30T09:00:00');
const task=(id,title)=>({id,title,done:false});
const step=(title,done=false)=>({title,done});
const items=()=>[step('Ölçüyü doğrula',true),step('Check <em>draft</em>')];
const seed=()=>({revision:8,nextId:21,workHistory:[],tasks:[task(14,'First'),task(3,'Second'),task(9,'Third')],
  reminders:[{id:7,at:now,title:'Call'}]});
const save=(s,id=14,rows=items())=>L.plan(s,id,rows).apply(s);
const encode=(s,space=null)=>B.encode(s,now,'work',space);
const run=(s,cmd)=>H.command(s,C.preview(s,cmd),'home',now).state;
const linked=s=>N.plan(s,3,{text:'Private annotation',priority:'high',requires:14}).apply(s);

test('The reviewed copy is immutable, allocation-free for task IDs and independent of the input',()=>{
  const s=seed(),rows=items(),draft=L.plan(s,14,rows);
  a.deepEqual(s,seed());a.equal(draft.before,null);
  rows[0].title='edit';rows.reverse();
  a.throws(()=>{draft.after[0].done=false},TypeError);
  a.throws(()=>draft.after.push(step('later')),TypeError);
  const out=draft.apply(structuredClone(s));
  a.deepEqual(out,{...s,revision:9,workChecklists:[{id:14,items:items()}]});
  a.deepEqual(L.progress(out.workChecklists[0].items),{done:1,total:2});
  a.equal(out.nextId,21);
  a.throws(()=>draft.apply(out),/stale/);
  a.throws(()=>L.plan(out,14,items()),/same/);
  a.throws(()=>L.plan(out,7,items()),/stale/);
});
test('Every completed subtask leaves the parent open. Parent undo does not undo or copy a checklist',()=>{
  const done=items().map(item=>({...item,done:true}));
  const s=save(seed(),14,done);
  a.equal(s.tasks[0].done,false);
  const changed=run(s,{kind:'done',id:14});
  const edited=save(changed,14,items().reverse());
  a.equal(edited.tasks[0].done,true);
  const back=H.undo(edited,changed.revision).apply(edited);
  a.equal(back.tasks[0].done,false);
  a.deepEqual(back.workChecklists,edited.workChecklists);
  a.doesNotMatch(JSON.stringify(back.workHistory),/Ölçüyü|<em>|workChecklists/);
  a.doesNotMatch(Report.csv(Report.build(back)),/Ölçüyü|<em>/);
  a.deepEqual(Report.build(back),Report.build(seed()));
});
test('Renaming, updating notes, disabling history and removing one checklist preserve independent fields',()=>{
  const s=save(save(seed()),9,[step('Other')]);
  const named=run(linked(s),{kind:'rename',id:14,title:'Revision'});
  const clean=H.configure(named,false).apply(named);
  a.deepEqual(clean.workChecklists,s.workChecklists);
  const out=save(clean,14,null);
  a.deepEqual(out.workChecklists,[{id:9,items:[step('Other')]}]);
  a.deepEqual(out.workNotes,named.workNotes);a.equal(out.tasks[0].title,'Revision');
  a.throws(()=>W.remove(out,14),/linked/);
  a.throws(()=>L.plan(out,14,null),/same/);
  a.throws(()=>L.plan(out,9,[]),/length/);
  a.ok(!Object.hasOwn(save(out,9,null),'workChecklists'));
});
test('Invalid rows, unexpected keys, control characters and Turkish duplicates are rejected',()=>{
  const s=seed();
  for(const bad of [[],{},[null],[{}],[step('x','true')],[{...step('x'),id:12}],new Array(2),[step(1)],
    [step('')],[step(' leading')],[step('x\n')],[step('a\u202eb')],[step('\u200b')],[step('\ud800')],
    [step('a'.repeat(101))],[step('İŞ PLANI'),step('is  plani')],Array.from({length:31},(_,i)=>step('A'+i))]){
    a.throws(()=>L.plan(s,14,bad));
    a.equal(C.valid({...s,workChecklists:[{id:14,items:bad}]}),false);
  }
  const valid=Array.from({length:L.limit},(_,i)=>step(String(i).padStart(100,'x')));
  a.ok(C.valid(save(s,14,valid)));
  a.equal(L.limit,30);
  a.equal(C.checklistError([step('🚀'.repeat(50))]),'');
});
test('Missing and duplicate owners, alarm references and corrupted history fail closed',()=>{
  const s=seed(),r={id:14,items:items()};
  for(const bad of [[],null,{},[null],[r,r],[{...r,id:7}],[{...r,id:18}],[{...r,id:'14'}],[{...r,extra:0}]]){
    const broken={...s,workChecklists:bad};
    a.equal(C.valid(broken),false);a.throws(()=>encode(broken),/invalid/);
    a.throws(()=>L.plan(broken,14,items()),/invalid/);
  }
  a.throws(()=>L.plan({...s,workHistory:[null]},14,items()),/invalid/);
  a.throws(()=>L.plan({...s,revision:Number.MAX_SAFE_INTEGER},14,items()),/invalid/);
});
test('Stale review cannot overwrite a change in another tab, including one with the same revision',()=>{
  const s=save(seed()),plan=L.plan(s,14,items().reverse());
  const other=structuredClone(s);other.workChecklists[0].items[0].done=false;
  a.throws(()=>plan.apply(other),/stale/);
  a.throws(()=>plan.apply(linked(s)),/stale/);
  a.throws(()=>plan.apply({...s,reminders:[]}),/stale/);
  a.deepEqual(plan.apply(s).workChecklists[0].items,items().reverse());
});
test('Direct removal, history undo and bulk plan undo protect the task until reviewed checklist removal',()=>{
  const s=R.plan({...C.initial(),workHistory:[]},{title:'Review',project:'Studio',frequency:'daily',
    start:'2028-01-31',end:'2028-02-02',time:''},{now}).apply({...C.initial(),workHistory:[]},now);
  const out=save(s,1);
  a.equal(C.preview(out,{kind:'remove',id:1}).code,'linked');
  a.throws(()=>W.remove(out,1),/linked/);
  a.throws(()=>H.undo(out,1),/linked/);
  a.deepEqual(G.list(out)[0].rows.map(r=>r.eligible),[false,true,true]);
  a.throws(()=>G.plan(out,1,[1,3]),/selection/);
  const undo=G.plan(out,1,[2]).apply(out);
  a.deepEqual(undo.workChecklists,out.workChecklists);
  const free=save(undo,1,null);
  a.ok(!W.remove(free,1).apply(free).tasks.some(t=>t.id===1));
  const cleared=run(out,{kind:'clear'});
  a.ok(!cleared.workChecklists&&!cleared.workHistory&&!cleared.workBatches);
  a.deepEqual(cleared.tasks,[]);
});
test('v6 remaps IDs with and without notes. Both Work scopes support exact replay',()=>{
  for(const s of [save(seed()),linked(save(seed()))]){
    for(const space of [null,area]){
      const raw=encode(s,space),obj=JSON.parse(raw);
      a.equal(obj.version,6);a.deepEqual(obj.space,space);a.deepEqual(obj.checklists,[{id:1,items:items()}]);
      a.equal(Object.hasOwn(obj,'notes'),!!s.workNotes);
      a.ok(!raw.includes('workHistory'));
      const empty={...C.initial(),nextId:71,tasks:[task(1,'Existing')]};
      const review=B.preview(empty,raw,'work',space),out=review.apply(empty);
      a.equal(review.counts.checklists,1);
      a.deepEqual(out.workChecklists,[{id:71,items:items()}]);
      if(s.workNotes)a.equal(out.workNotes[0].requires,71);
      a.equal(B.preview(out,raw,'work',space).apply(out),out);
      if(space)a.equal(encode(B.recover(raw).state,space),raw);
      else a.throws(()=>B.recover(raw),/workspace/);
    }
  }
});
test('Personal and wrong workspace files are rejected. An invalid checklist cannot be partially imported',()=>{
  const s=save(seed()),raw=encode(s,area),obj=JSON.parse(raw);
  a.throws(()=>B.encode(s),/profile/);
  a.throws(()=>B.preview(C.initial(),raw,'personal'),/profile/);
  for(const wrong of [null,{...area,name:'Different'},{...area,id:'92eb8b83-d6cf-4589-9a7c-289e5846f5b4'}]){
    a.throws(()=>B.compare(C.initial(),raw,'work',wrong),/workspace/);
  }
  for(const patch of [{version:5},{notes:[]},{checklists:undefined},{space:undefined},{checklists:[]},
    {checklists:[{id:4,items:items()}]},{checklists:[{id:1,items:[step('a'),step('A')]}]},
    {checklists:[...obj.checklists,...obj.checklists]}]){
    const invalid=JSON.stringify({...obj,...patch});
    a.throws(()=>B.compare(C.initial(),invalid,'work',area),/invalid/);
    a.throws(()=>B.recover(invalid),/invalid/);
  }
});
test('Equal progress cannot conceal a title, order or checkbox conflict. Comparisons omit all step titles',()=>{
  const s=save(seed());
  for(const rows of [items().reverse(),[step('Different',true),items()[1]],items().map(r=>step(r.title,!r.done))]){
    const r=B.compare(s,encode(save(seed(),14,rows)),'work');
    a.equal(r.counts.conflict,1);a.deepEqual(r.rows[0].changes,['checklist']);
    a.equal(r.rows[0].before.checklist,'1/2');a.equal(r.rows[0].after.checklist,'1/2');
    a.doesNotMatch(JSON.stringify(r),/Ölçüyü|Different|<em>/);
    a.throws(()=>r.review(),/collision/);a.throws(()=>r.reviewIndependent(),/selection/);
  }
});
test('Partial recovery protects the linked component and remaps only the independent checklist',()=>{
  const incoming=save(linked(save(seed())),9,[step('Publish',true)]);
  const local={...C.initial(),nextId:50,tasks:[task(4,'First')]};
  const report=B.compare(local,encode(incoming),'work');
  a.equal(report.counts.conflict,2);a.equal(report.counts.add,1);
  const plan=report.reviewIndependent(),next=plan.apply(local);
  a.deepEqual(next.tasks,[...local.tasks,task(50,'Third')]);
  a.deepEqual(next.workChecklists,[{id:50,items:[step('Publish',true)]}]);
  a.ok(!next.workNotes);a.deepEqual(next.reminders,[]);a.equal(plan.counts.checklists,1);
  a.equal(B.compare(next,encode(incoming),'work').counts.add,0);
});
test('An unannotated source never erases a local list. Removing the final list restores the old format',()=>{
  const s=save(seed());
  for(const space of [null,area]){
    const old=encode(seed(),space);
    a.equal(encode(save(s,14,null),space),old);
    a.equal(B.preview(s,old,'work',space).apply(s),s);
    a.equal(encode(save(linked(s),14,null),space),encode(linked(seed()),space));
  }
});
test('The v6 UTF-8 export limit is checked before saving and before named-area recovery',()=>{
  const base=Array.from({length:420},(_,i)=>task(i+1,'Task '+i));
  const rows=Array.from({length:30},(_,i)=>step(String(i).padStart(100,'x')));
  const checklists=base.map(({id})=>({id,items:rows}));
  const raw=JSON.stringify({...JSON.parse(encode(save(seed()),area)),tasks:base.map(({title,done})=>({title,done})),checklists});
  a.ok(Buffer.byteLength(raw)<B.maxBytes);
  a.ok(Buffer.byteLength(JSON.stringify(JSON.parse(raw),null,2))>B.maxBytes);
  a.throws(()=>B.recover(raw),/large/);
  a.throws(()=>B.preview(C.initial(),raw,'work',area),/large/);
  const s={...C.initial(),tasks:base,workChecklists:checklists.slice(1),nextId:421};
  a.throws(()=>L.plan(s,1,rows),/large/);
});
test('The portable example uses the same Work board, with no storage, microphone or remote calls',async()=>{
  const {buildSteps,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildSteps();
  a.equal(html.replace('<body data-demo="steps">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission|<script src=/);
});
