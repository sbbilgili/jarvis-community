const {test}=require('node:test');
const a=require('node:assert/strict');
const B=require('../web/backup.js');
const C=require('../web/commands.js');
const sample=()=>({
  revision:7,nextId:20,
  tasks:[{id:4,title:'Ölçü 📐',done:true},{id:5,title:'Görüşme',done:false}],
  reminders:[{id:7,title:'Prova',at:1000},{id:8,title:'Prova',at:2100000000000}]
});
const json=(state=sample())=>B.encode(state,1760000000000);
const removeIds=rows=>rows.map(({id,...other})=>other);

test('A round trip preserves Turkish titles, completion and absolute alarm times',()=>{
  const src=sample(),base=C.initial(),plan=B.preview(base,json(src));
  a.deepEqual(plan.counts,{tasks:2,reminders:2,skipped:0});
  a.deepEqual(base,C.initial());
  const next=plan.apply(base);
  a.equal(C.valid(next),true);a.equal(next.revision,1);
  a.deepEqual(removeIds(next.tasks),removeIds(src.tasks));
  a.deepEqual(removeIds(next.reminders),removeIds(src.reminders));
  a.deepEqual(src,sample());
});
test('Only allowlisted fields are exported. Old internal IDs and unrelated data are omitted',()=>{
  const state=sample();state.sessionInfo='omit-me';state.tasks[0].notes='omit-me';
  const text=json(state),obj=JSON.parse(text);
  a.doesNotMatch(text,/omit-me|"id"|revision|nextId/);
  a.equal(obj.createdAt,new Date(1760000000000).toISOString());
  a.deepEqual(Object.keys(obj).sort(),['createdAt','format','reminders','tasks','version']);
});
test('New IDs never collide with old IDs and existing status wins',()=>{
  const current=sample();current.tasks[0].done=false;current.tasks[0].title='ÖLÇÜ 📐';
  const src=sample();src.tasks.push({id:9,title:'Yeni',done:false});
  src.reminders[1].at+=1000;
  const before=structuredClone(current),plan=B.preview(current,json(src));
  a.deepEqual(plan.counts,{tasks:1,reminders:1,skipped:3});
  const next=plan.apply(current);
  a.deepEqual(next.tasks.slice(0,2),before.tasks);
  a.deepEqual(next.reminders.slice(0,2),before.reminders);
  a.equal(next.tasks[2].id,20);a.equal(next.reminders[2].id,21);
  a.equal(next.nextId,22);a.equal(next.revision,8);
  a.deepEqual(current,before);
});
test('Importing twice is a no-op. No operation can replay a stale preview',()=>{
  const plan=B.preview(C.initial(),json()),next=plan.apply(C.initial());
  a.throws(()=>plan.apply(next),/stale/);
  const repeat=B.preview(next,json());
  a.deepEqual(repeat.counts,{tasks:0,reminders:0,skipped:4});
  a.equal(repeat.apply(next),next);
});
test('A change with the same revision also invalidates an open preview',()=>{
  const current=sample(),plan=B.preview(current,json());
  current.tasks[0].title='Changed elsewhere';
  a.throws(()=>plan.apply(current),/stale/);
});
test('A blank backup cannot clear existing data',()=>{
  const current=sample(),plan=B.preview(current,json(C.initial()));
  a.equal(plan.apply(current),current);a.deepEqual(current,sample());
});
test('Equal reminders in the source keep their multiplicity without growing on replay',()=>{
  const src=sample();src.reminders[1].at=1000;
  const first=B.preview(C.initial(),json(src)).apply(C.initial());
  a.equal(first.reminders.length,2);
  a.equal(B.preview(first,json(src)).apply(first),first);
});
test('Any malformed item rejects the entire file without editing the local list',()=>{
  const local=sample();
  for(const change of [
    v=>v.version=22,v=>v.format='unrelated',v=>v.createdAt='yesterday',
    v=>v.tasks.push(null),v=>v.tasks[0].title='x'.repeat(101),v=>v.tasks[1].title='  ',
    v=>v.tasks[0].title='bad\nname',v=>v.tasks[1].done='true',
    v=>v.tasks[0].extra='no',v=>v.reminders[0].at=-1,v=>v.reminders[0].at=8.64e15,
    v=>v.reminders[0].at=3.5,v=>v.reminders[0].title=[],v=>v.reminders={},
    v=>v.secret='other',v=>v.tasks=Array(5001).fill({title:'Task',done:true})
  ]){
    const file=JSON.parse(json());change(file);
    a.throws(()=>B.preview(local,JSON.stringify(file)));
    a.deepEqual(local,sample());
  }
});
test('Oversized, invalid UTF-8, malformed and unrelated files fail closed',async()=>{
  let read=false;
  await a.rejects(B.readFile({size:B.maxBytes+1,arrayBuffer:()=>{read=true}}),/large/);
  a.equal(read,false);
  await a.rejects(B.readFile(new Blob([new Uint8Array([0xff])])),/invalid/);
  for(const raw of ['','{','null','[]','{}',JSON.stringify(sample()),'a'.repeat(B.maxBytes+1)]) {
    a.throws(()=>B.preview(C.initial(),raw));
  }
  a.equal(await B.readFile(new Blob([json()])),json());
});
test('Corrupt local state and ID overflow cannot produce a replacement',()=>{
  a.throws(()=>B.encode({tasks:[]}));
  a.throws(()=>B.preview({tasks:[]},json()));
  const nearLimit={...C.initial(),nextId:Number.MAX_SAFE_INTEGER};
  a.throws(()=>B.preview(nearLimit,json()));
});
