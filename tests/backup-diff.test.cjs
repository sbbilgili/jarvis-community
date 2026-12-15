'use strict';
const {test}=require('node:test');
const a=require('node:assert/strict');
const B=require('../web/backup.js'),C=require('../web/commands.js');
const area={name:'Studio',id:'cb376a7c-94b1-45b8-91e9-af5f021c501f'};
const now=Date.parse('2028-01-30T09:00:00Z');
const task=(id,title,done=false)=>({id,title,done});
const note=(id,requires=null,text='fixture',priority='normal')=>({id,requires,text,priority});
const file=(state,space=null)=>B.encode(state,now,'work',space);
function seed(){
  return {revision:2,nextId:12,tasks:[task(8,'Taslak'),task(10,'Aynı')],workHistory:[],
    workNotes:[note(8,null,'LOCAL BODY')],reminders:[{id:5,title:'Toplantı',at:now}]};
}
function fixture(){
  return {revision:7,nextId:40,tasks:[task(2,'Teslim'),task(6,'Taslak'),task(3,'Kontrol'),task(9,'Onay'),
    task(14,'Çekim'),task(16,'Yayın'),task(17,'Aynı'),task(20,'Afiş')],
    workNotes:[note(2,9),note(6,3,'FILE BODY'),note(9,6),note(16,14,'Desc','high')],
    reminders:[{id:22,title:'Toplantı',at:now},{id:23,title:'Toplantı',at:now}]};
}
test('Comparison identifies changed fields without revealing either note, history or internal IDs',()=>{
  const s=seed(),original=structuredClone(s),src=fixture();
  const result=B.compare(s,file(src),'work');
  a.deepEqual(result.counts,{conflict:4,same:2,keep:1,add:3});
  a.deepEqual(result.rows[1].changes,['requires','text']);
  a.equal(result.rows[1].after.requires,'Kontrol');
  a.equal(result.rows[1].before.hasText,true);
  a.equal(result.rows[0].reason,'connected');
  a.doesNotMatch(JSON.stringify(result),/LOCAL BODY|FILE BODY|Desc|fixture|workHistory|"id":/);
  a.throws(()=>result.rows[0].status='add',TypeError);
  a.throws(()=>result.rows[0].after.title='fake',TypeError);
  a.throws(()=>result.counts.conflict=0,TypeError);
  a.deepEqual(s,original);
});
test('Full restore still rejects a mixed chain. Explicit recovery preserves other complete components and omits alarms',()=>{
  const s=seed(),raw=file(fixture()),report=B.compare(s,raw,'work');
  a.throws(()=>report.review(),/collision/);
  a.throws(()=>B.preview(s,raw,'work'),/collision/);
  const plan=report.reviewIndependent();
  a.deepEqual(plan.counts,{tasks:3,reminders:0,notes:1,skipped:7});
  const out=plan.apply(s);
  a.equal(out.revision,3);a.equal(out.nextId,15);
  a.deepEqual(out.tasks,[...s.tasks,task(12,'Çekim'),task(13,'Yayın'),task(14,'Afiş')]);
  a.deepEqual(out.workNotes,[...s.workNotes,note(13,12,'Desc','high')]);
  a.deepEqual(out.workHistory,s.workHistory);
  a.deepEqual(out.reminders,s.reminders);
  a.equal(B.compare(out,raw,'work').counts.add,0);
  a.throws(()=>B.compare(out,raw,'work').reviewIndependent(),/selection/);
  a.equal(B.preview(out,file(out),'work').apply(out),out);
  a.deepEqual(s,seed());
});
test('A conflict in a shared predecessor quarantines both branches and all descendants in either task order',()=>{
  const source=fixture();
  source.workNotes.push(note(20,3));
  for(const reverse of [false,true]){
    if(reverse){source.tasks.reverse();source.workNotes.reverse()}
    const result=B.compare(seed(),file(source),'work');
    a.equal(result.counts.conflict,5);
    a.deepEqual(result.reviewIndependent().tasks.map(t=>t.title).sort(),['Yayın','Çekim']);
  }
});
test('A note-only collision, priority change, or changed completed predecessor is visible and blocks replay',()=>{
  const s=seed();s.workNotes[0].requires=10;
  for(const [key,change] of [['text',v=>v.workNotes[0].text='diff'],['priority',v=>v.workNotes[0].priority='low'],
      ['done',v=>v.tasks[1].done=true],['title',v=>v.tasks[1].title='AYNI']]){
    const incoming=structuredClone(s);change(incoming);
    const r=B.compare(s,file(incoming),'work');
    a.equal(r.counts.conflict,2);
    a.ok(r.rows.some(row=>row.changes.includes(key)));
    a.throws(()=>r.review(),/collision/);
    a.throws(()=>r.reviewIndependent(),/selection/);
  }
});
test('Stale data invalidates partial recovery even if the revision did not advance',()=>{
  const s=seed(),report=B.compare(s,file(fixture()),'work');
  s.workNotes[0].text='Something else';
  const plan=report.reviewIndependent();
  a.throws(()=>plan.apply(s),/stale/);
  a.throws(()=>plan.apply({...seed(),revision:99}),/stale/);
  plan.tasks[0].title='Outside';
  const returned=plan.apply(seed());
  returned.tasks[2].title='Mutated';returned.workNotes[1].text='Mutated';
  a.equal(report.reviewIndependent().apply(seed()).tasks[2].title,'Çekim');
  a.equal(plan.apply(seed()).workNotes[1].text,'Desc');
});
test('No comparison or partial action is exposed for wrong scope or broken note references',()=>{
  const raw=file(fixture(),area),s=seed();
  for(const bad of [null,{...area,name:'Other'},{...area,id:'92eb8b83-d6cf-4589-9a7c-289e5846f5b4'}]){
    a.throws(()=>B.compare(s,raw,'work',bad),/workspace/);
  }
  a.throws(()=>B.compare(s,raw,'personal'),/profile/);
  const bad=JSON.parse(raw);bad.notes[0].requires=9999;
  a.throws(()=>B.compare(s,JSON.stringify(bad),'work',area),/invalid/);
  const out=B.compare(s,raw,'work',area).reviewIndependent().apply(s);
  a.equal(B.recover(file(out,area)).state.workNotes.length,2);
});
test('Legacy v1/v2 normalized duplicates and v3/v4 metadata preserve the local task and reminder multiplicity',()=>{
  for(const version of [1,2,3,4]){
    const s=seed();delete s.workNotes;delete s.workHistory;
    const src={...s,tasks:[task(4,' TASLAK ',true),task(7,'Yeni')],reminders:[...s.reminders,{...s.reminders[0],id:6}]};
    if(version<3)src.tasks.push(task(9,'yeni'));
    else src.tasks[0].work={project:'Site',due:'2028-02-29',started:true};
    const profile=version===1?'personal':'work',space=version===4?area:null;
    const raw=B.encode(src,now,profile,space),r=B.compare(s,raw,profile,space);
    a.equal(r.version,version);a.equal(r.counts.keep,version<3?2:1);a.equal(r.counts.add,2);
    a.equal(r.counts.same,1);a.equal(r.counts.conflict,0);
    a.throws(()=>r.reviewIndependent(),/selection/);
    if(version>=3)a.deepEqual(r.rows[0].changes,['title','done','project','due','started']);
    else a.equal(r.rows[2].reason,'duplicate');
    const out=r.review().apply(s);
    a.equal(out.reminders.length,2);a.deepEqual(out.tasks[0],s.tasks[0]);
    a.equal(B.compare(out,raw,profile,space).counts.add,0);
  }
});
test('Partial review respects the combined limit, ambiguous local titles and invalid IDs',()=>{
  const s=seed(),raw=file(fixture());
  const crowded={...s,nextId:6000,reminders:Array.from({length:4998},(_,i)=>({id:i+20,title:'Tick',at:now}))};
  a.throws(()=>B.compare(crowded,raw,'work').reviewIndependent(),/large/);
  a.throws(()=>B.compare({...s,tasks:[...s.tasks,task(9,'TASLAK')]},raw,'work'),/collision/);
  a.throws(()=>B.compare({...s,nextId:Number.MAX_SAFE_INTEGER},raw,'work').reviewIndependent(),/invalid/);
});
test('Many linked tasks can be compared in one pass without recursive traversal',()=>{
  const tasks=Array.from({length:5000},(_,i)=>task(i+1,'Row '+i));
  const workNotes=tasks.slice(1).map((t,i)=>note(t.id,i+1));
  const raw=file({...C.initial(),tasks,nextId:5001,workNotes});
  const result=B.compare({...C.initial(),tasks:[task(7,'Row 0')],nextId:8},raw,'work');
  a.equal(result.counts.conflict,5000);a.equal(result.counts.add,0);
  a.throws(()=>result.reviewIndependent(),/selection/);
});
test('The comparison example is an isolated bundle using the shared implementation',async()=>{
  const {buildComparison}=await import('../checks/build-pilot.mjs');
  const html=await buildComparison();
  a.match(html,/connect-src 'none'/);
  a.match(html,/JarvisBackupDiff/);
  a.doesNotMatch(html,/sessionStorage|localStorage|fetch\(|getUserMedia|innerHTML|requestPermission|<script src=|<input/);
  const {Script}=require('node:vm');
  for(const [,source] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Script(source);
});
test('No reminder can bypass an unresolved task chain through a manual selection',()=>{
  const r=B.compare(seed(),file(fixture()),'work');
  a.equal(r.optionalCount,0);
  a.throws(()=>r.reviewSelected(),/collision/);
  a.throws(()=>r.reviewSelected([r.rows.at(-1)]),/selection/);
  a.equal(r.reviewIndependent().counts.reminders,0);
});
