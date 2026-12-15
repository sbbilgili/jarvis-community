'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const C=require('../web/commands.js'),N=require('../web/task-notes.js'),W=require('../web/work.js');
const B=require('../web/backup.js'),H=require('../web/task-history.js'),G=require('../web/batches.js');
const R=require('../web/recurrence.js'),Report=require('../web/project-report.js');
const area={id:'cb376a7c-94b1-45b8-91e9-af5f021c501f',name:'Studio'};
const now=Date.parse('2028-01-30T09:00:00');
const seed=()=>({revision:10,nextId:17,tasks:[
  {id:8,title:'Görüşme',done:false,work:{project:'Site',started:false,due:'2028-01-31'}},
  {id:14,title:'Design',done:false},{id:5,title:'Draft',done:true}
],reminders:[{id:9,title:'Meeting',at:now}],workHistory:[]});
const input={text:'Ölçüyü kontrol et\n<em>Test</em>',priority:'high',requires:14};
const update=(s,id=8,row=input)=>N.plan(s,id,row).apply(s);
const run=(s,cmd)=>H.command(s,C.preview(s,cmd),'home',now).state;
const encode=(s,space=null)=>B.encode(s,now,'work',space);
test('A reviewed note references task IDs and leaves history, tasks and reminders unchanged',()=>{
  const s=seed(),before=structuredClone(s),draft={...input};
  const p=N.plan(s,8,draft,area);
  draft.text='Changed';a.throws(()=>p.item.text='Changed',TypeError);
  a.deepEqual(s,before);
  const next=p.apply(structuredClone(s));
  a.deepEqual(next,{...s,revision:11,workNotes:[{id:8,...input}]});
  a.throws(()=>p.apply(next),/stale/);
  a.throws(()=>p.apply({...s,reminders:[]}),/stale/);
  a.throws(()=>N.plan(next,8,input),/same/);
  a.throws(()=>N.plan(next,99,input),/stale/);
  a.throws(()=>N.plan({...s,workHistory:[null]},8,input),/invalid/);
  a.throws(()=>N.plan({...s,revision:Number.MAX_SAFE_INTEGER},8,input),/invalid/);
});
test('Search handles Turkish spelling, accents, IDs, priorities and incoming references',()=>{
  const i=N.index(update(seed()));
  a.deepEqual(i.search('olcuyu   KONTROL','high').map(t=>t.id),[8]);
  a.equal(i.search('GÖRÜŞME','low').length,0);
  a.equal(i.search('#14','normal')[0].title,'Design');
  a.equal(i.search('design')[0].id,14);
  a.deepEqual(i.incoming.get(14),[8]);
  a.equal(i.notes.get(8).text,input.text);
});
test('Validation rejects empty implicit clears, invalid characters, bad references and noncanonical records',()=>{
  const s=seed(),row={id:8,...input};
  for(const invalid of [null,[],[row,row],[{...row,id:9}],[{...row,extra:1}],[{...row,text:' trim '}],[{...row,id:'8'}]]){
    a.ok(!C.valid({...s,workNotes:invalid}));
  }
  for(const text of ['a'.repeat(501),null,'a\tb','a\u202eb','a\udc00b','a\u0000b']){
    a.throws(()=>N.plan(s,8,{...input,text}),/note/);
  }
  for(const requires of [8,9,17,0,3.1,'14',false,undefined]){
    a.throws(()=>N.plan(s,8,{...input,requires}),/note/);
  }
  a.throws(()=>N.plan(s,8,{...input,priority:'urgent'}),/note/);
  a.throws(()=>N.plan(s,8,{text:' ',priority:'normal',requires:null}),/note/);
  a.equal(update(s,8,{...input,text:'🚀'.repeat(250)}).workNotes[0].text.length,500);
  a.ok(C.valid(update(s,8,{text:'',priority:'low',requires:null})));
  a.ok(C.valid(update(s,8,{text:'',priority:'normal',requires:14})));
});
test('Long acyclic chains and shared targets work, loops fail without recursive traversal',()=>{
  const s=update(update(seed()),14,{...input,requires:5});
  a.throws(()=>N.plan(s,5,{...input,requires:8}),/cycle/);
  a.ok(C.valid(update(s,8,{...input,requires:5})));
  const tasks=Array.from({length:5000},(_,i)=>({id:i+1,title:String(i),done:false}));
  const rows=tasks.map(({id})=>({id,...input,requires:id<5000?id+1:null}));
  a.ok(C.validNotes(tasks,rows));
  rows.at(-1).requires=2;a.ok(!C.validNotes(tasks,rows));
});
test('A link survives edits and status undo. Neither endpoint can be removed until unlinked',()=>{
  const s=update(seed());
  for(const id of [8,14]){
    a.equal(C.preview(s,{kind:'remove',id}).code,'linked');
    a.throws(()=>W.remove(s,id),/linked/);
    const draft=C.preview({...seed(),revision:s.revision},{kind:'remove',id});
    a.equal(C.apply(s,draft).kind,'error');
  }
  const renamed=run(s,{kind:'rename',id:14,title:'Artwork'});
  const done=run(renamed,{kind:'done',id:14});
  a.ok(N.index(done).tasks.get(14).done);
  const restored=H.undo(done,done.revision).apply(done);
  a.deepEqual(restored.workNotes,s.workNotes);a.equal(restored.tasks[1].title,'Artwork');
  a.ok(!N.index(restored).tasks.get(14).done);
  const clean=update(restored,8,null);
  a.ok(!Object.hasOwn(clean,'workNotes'));
  a.equal(W.remove(clean,14).apply(clean).tasks.length,2);
  const cleared=run(s,{kind:'clear'});
  a.ok(!cleared.workNotes&&!cleared.workHistory&&!cleared.tasks.length&&!cleared.reminders.length);
});
test('Selective plan undo and history protect both endpoints and keep unrelated dates reversible',()=>{
  const schedule=R.plan({...C.initial(),workHistory:[]},{title:'Review',project:'Studio',frequency:'daily',
    start:'2028-01-31',end:'2028-02-02',time:''},{now});
  const s=update(schedule.apply({...C.initial(),workHistory:[]},now),1,{...input,requires:2});
  a.deepEqual(G.list(s)[0].rows.map(r=>r.eligible),[false,false,true]);
  for(const id of [1,2]){
    a.throws(()=>H.undo(s,id),/linked/);
    a.throws(()=>G.plan(s,1,[id,3]),/selection/);
  }
  const after=G.plan(s,1,[3]).apply(s);
  a.deepEqual(after.workNotes,s.workNotes);
  a.equal(after.tasks.length,2);
  a.deepEqual(H.configure(s,false).apply(s).workNotes,s.workNotes);
  a.ok(!JSON.stringify(s.workHistory).includes('Ölçüyü'));
  a.ok(!Report.csv(Report.build(s)).includes('Ölçüyü'));
});
test('Work v5 restores non-sequential IDs into another list and replay is idempotent',()=>{
  const s=update(seed()),raw=encode(s),obj=JSON.parse(raw);
  a.equal(obj.version,5);a.equal(obj.space,null);
  a.deepEqual(obj.notes,[{...input,id:1,requires:2}]);
  a.ok(!raw.includes('workHistory'));
  const start=run({...C.initial(),nextId:31},{kind:'add',title:'Existing'});
  const p=B.preview(start,raw,'work');
  a.deepEqual(p.counts,{tasks:3,reminders:1,skipped:0,notes:1});
  const out=p.apply(start);
  a.deepEqual(out.workNotes,[{...input,id:32,requires:33}]);
  a.equal(out.reminders[0].id,35);
  a.equal(B.preview(out,raw,'work').apply(out),out);
  a.throws(()=>p.apply(out),/stale/);
  a.throws(()=>B.preview(C.initial(),raw,'personal'),/profile/);
  a.throws(()=>B.preview(C.initial(),raw,'work',area),/workspace/);
  a.throws(()=>B.recover(raw),/workspace/);
  a.throws(()=>B.encode(s),/profile/);
});
test('v5 named workspace recovery validates name, ID, complete shape and graph',()=>{
  const raw=encode(update(seed()),area),obj=JSON.parse(raw);
  const restored=B.recover(raw);
  a.equal(encode(restored.state,area),raw);
  a.deepEqual(restored.space,area);
  for(const other of [null,{...area,name:'Other'},{...area,id:'00000000-0000-4000-8000-000000000000'}]){
    a.throws(()=>B.preview(C.initial(),raw,'work',other),/workspace/);
  }
  for(const bad of [{notes:[]},{notes:undefined},{space:undefined},{notes:[{...obj.notes[0],id:4}]},
    {notes:[{...obj.notes[0],requires:4}]},{version:4},{tasks:[...obj.tasks,...obj.tasks]},
    {notes:[...obj.notes,{...obj.notes[0],id:2,requires:1}]}]){
    a.throws(()=>B.recover(JSON.stringify({...obj,...bad})),/invalid/);
  }
});
test('Conflicting or partially matching links abort imports. Unrelated matches are skipped safely',()=>{
  const s=update(seed()),raw=encode(s);
  for(const title of ['GORUSME','Design']){
    const before=run(C.initial(),{kind:'add',title});
    a.throws(()=>B.preview(before,raw,'work'),/collision/);
    a.equal(before.tasks.length,1);
  }
  a.throws(()=>B.preview(update(s,8,{...input,text:'Different'}),raw,'work'),/collision/);
  a.throws(()=>B.preview(run(s,{kind:'done',id:14}),raw,'work'),/collision/);
  const partial=run(C.initial(),{kind:'add',title:'Draft'});
  const out=B.preview(partial,raw,'work').apply(partial);
  a.deepEqual(out.workNotes,[{...input,id:2,requires:3}]);
});
test('Existing exports retain v1 through v4 and merging a legacy file preserves current annotations',()=>{
  const s=seed(),annotated=update(s);
  a.equal(JSON.parse(B.encode(C.initial())).version,1);
  a.equal(JSON.parse(encode(C.initial())).version,2);
  a.equal(JSON.parse(encode(update(annotated,8,null))).version,3);
  a.equal(JSON.parse(encode(s,area)).version,4);
  for(const space of [null,area]){
    const replay=B.preview(annotated,encode(s,space),'work',space);
    a.equal(replay.apply(annotated),annotated);
    a.deepEqual(replay.counts,{tasks:0,reminders:0,skipped:4});
  }
});
test('A note must fit the actual UTF-8 backup budget',()=>{
  const tasks=Array.from({length:1400},(_,i)=>({id:i+1,title:String(i),done:false}));
  const workNotes=tasks.slice(1).map(({id})=>({id,text:'界'.repeat(500),priority:'high',requires:null}));
  const s={...C.initial(),tasks,workNotes,nextId:1401};
  a.throws(()=>N.plan(s,1,{...input,requires:null}),/large/);
  a.ok(C.valid(update(s,2,null)));
});
test('A compact v5 file that would exceed the next export budget cannot create a workspace',()=>{
  const tasks=Array.from({length:3300},(_,i)=>({title:'Task '+i,done:false}));
  const notes=tasks.map((_,i)=>({id:i+1,text:'x'.repeat(500),priority:'normal',requires:null}));
  const raw=JSON.stringify({...JSON.parse(encode(update(seed()),area)),tasks,notes,reminders:[]});
  a.ok(Buffer.byteLength(raw)<B.maxBytes);
  a.throws(()=>B.preview(C.initial(),raw,'work',area),/large/);
  a.throws(()=>B.recover(raw),/large/);
});
test('Standalone notes demo is the same local board with no storage, network or speech calls',async()=>{
  const {buildNotes,buildWork}=await import('../checks/build-pilot.mjs');
  const html=await buildNotes();
  a.equal(html.replace('<body data-demo="notes">','<body>'),await buildWork());
  a.match(html,/connect-src 'none'/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission|<script src=/);
});
